<?php
/**
 * AirNova Fiber — Customer Self-Care Mobile App API
 * Connects directly to the Ubuntu server's live portal_shared_state + MySQL RADIUS (customers / radacct)
 * Supports:
 *  - POST ?action=login       (RADIUS PPPoE Username & Password login)
 *  - GET  ?action=profile     (Live package, expiry, data usage, ONT signal, Dual-Band 2.4GHz/5GHz WiFi)
 *  - POST ?action=update_wifi (1-Click Dual-Band 2.4GHz + 5GHz SSID & Password update + WhatsApp confirmation)
 *  - POST ?action=logout
 */
declare(strict_types=1);
require_once __DIR__ . '/bootstrap.php';

$pdo    = db();
$driver = $pdo->getAttribute(PDO::ATTR_DRIVER_NAME);
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$body   = ($method === 'POST') ? read_json_body() : [];
$action = (string)($_GET['action'] ?? ($body['action'] ?? 'profile'));

function ensure_shared_state_table(PDO $pdo, string $driver): void {
    if ($driver === 'sqlite') {
        $pdo->exec('CREATE TABLE IF NOT EXISTS portal_shared_state (id INTEGER PRIMARY KEY, rev INTEGER NOT NULL DEFAULT 0, state_json TEXT NOT NULL, updated_by TEXT DEFAULT "", updated_at TEXT DEFAULT CURRENT_TIMESTAMP)');
    } else {
        $pdo->exec('CREATE TABLE IF NOT EXISTS portal_shared_state (id INT PRIMARY KEY, rev BIGINT NOT NULL DEFAULT 0, state_json LONGTEXT NOT NULL, updated_by VARCHAR(80) DEFAULT "", updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4');
    }
}

function load_shared_state(PDO $pdo, string $driver): array {
    ensure_shared_state_table($pdo, $driver);
    $st = $pdo->query('SELECT rev, state_json FROM portal_shared_state WHERE id = 1');
    $row = $st ? $st->fetch() : false;
    if (!$row || empty($row['state_json'])) return ['rev' => 0, 'state' => []];
    $dec = json_decode((string)$row['state_json'], true);
    return ['rev' => (int)$row['rev'], 'state' => is_array($dec) ? $dec : []];
}

function save_shared_state(PDO $pdo, string $driver, array $state, string $actor): int {
    ensure_shared_state_table($pdo, $driver);
    $st = $pdo->query('SELECT rev FROM portal_shared_state WHERE id = 1');
    $row = $st ? $st->fetch() : false;
    $newRev = $row ? ((int)$row['rev'] + 1) : 1;
    $json = json_encode($state, JSON_UNESCAPED_UNICODE);
    if ($row) {
        $upd = $pdo->prepare('UPDATE portal_shared_state SET rev = ?, state_json = ?, updated_by = ?, updated_at = CURRENT_TIMESTAMP WHERE id = 1');
        $upd->execute([$newRev, $json, $actor]);
    } else {
        $ins = $pdo->prepare('INSERT INTO portal_shared_state (id, rev, state_json, updated_by) VALUES (1, ?, ?, ?)');
        $ins->execute([$newRev, $json, $actor]);
    }
    return $newRev;
}

function find_customer_record(PDO $pdo, array $sharedState, string $username): ?array {
    $uLower = strtolower(trim($username));
    if ($uLower === '') return null;

    // 1. Check live portal_shared_state.customers first
    $list = $sharedState['customers'] ?? [];
    if (is_array($list)) {
        foreach ($list as $c) {
            if (strtolower(trim((string)($c['username'] ?? ''))) === $uLower) {
                return [
                    'source'        => 'portal',
                    'id'            => $c['id'] ?? null,
                    'username'      => (string)($c['username'] ?? ''),
                    'password'      => (string)($c['password'] ?? ''),
                    'name'          => (string)($c['name'] ?? $c['username'] ?? 'Customer'),
                    'mobile'        => (string)($c['mobile'] ?? ''),
                    'address'       => (string)($c['address'] ?? ''),
                    'city'          => (string)($c['city'] ?? ''),
                    'pkg'           => (string)($c['pkg'] ?? ''),
                    'expiry'        => (string)($c['expiry'] ?? ''),
                    'profileStatus' => strtoupper((string)($c['profileStatus'] ?? 'ACTIVE')),
                    'networkStatus' => (string)($c['networkStatus'] ?? 'Offline'),
                    'panelName'     => (string)($c['panelName'] ?? 'Local RADIUS'),
                    'sessions'      => is_array($c['sessions'] ?? null) ? $c['sessions'] : [],
                ];
            }
        }
    }

    // 2. Fallback to MySQL/SQLite customers table (if created directly in DB)
    try {
        $st = $pdo->prepare('SELECT c.*, p.profile_code, p.name AS pkg_name FROM customers c LEFT JOIN packages p ON p.id = c.package_id WHERE LOWER(c.username) = ? LIMIT 1');
        $st->execute([$uLower]);
        $row = $st->fetch();
        if ($row) {
            return [
                'source'        => 'db',
                'id'            => $row['id'],
                'username'      => (string)$row['username'],
                'password'      => (string)($row['pppoe_password'] ?? $row['password'] ?? ''),
                'name'          => (string)($row['full_name'] ?: $row['username']),
                'mobile'        => (string)($row['mobile'] ?? ''),
                'address'       => (string)($row['address'] ?? ''),
                'city'          => (string)($row['city'] ?? ''),
                'pkg'           => (string)($row['pkg_name'] ?: $row['profile_code'] ?: ''),
                'expiry'        => (string)($row['expiration_at'] ?? ''),
                'profileStatus' => strtoupper((string)($row['profile_status'] ?? 'ACTIVE')),
                'networkStatus' => !empty($row['is_online']) ? 'Online' : 'Offline',
                'panelName'     => 'Local RADIUS',
                'sessions'      => [],
            ];
        }
    } catch (Throwable $e) {
        // Table may differ; ignore
    }
    return null;
}

function compute_usage_gb(PDO $pdo, array $cust): array {
    $downGb = 0.0;
    $upGb   = 0.0;
    $isOnline = (strtolower($cust['networkStatus'] ?? '') === 'online');

    // Try real FreeRADIUS radacct table (current month)
    try {
        $st = $pdo->prepare('SELECT COALESCE(SUM(acctoutputoctets),0) AS dl, COALESCE(SUM(acctinputoctets),0) AS ul, SUM(CASE WHEN acctstoptime IS NULL THEN 1 ELSE 0 END) AS active_sess FROM radacct WHERE LOWER(username) = ?');
        $st->execute([strtolower($cust['username'])]);
        $r = $st->fetch();
        if ($r && ((float)$r['dl'] > 0 || (float)$r['ul'] > 0)) {
            $downGb = round(((float)$r['dl']) / 1073741824, 2);
            $upGb   = round(((float)$r['ul']) / 1073741824, 2);
            if ((int)($r['active_sess'] ?? 0) > 0) $isOnline = true;
        }
    } catch (Throwable $e) {
        // radacct may not exist yet
    }

    // Fallback: sum customer sessions from portal_shared_state if radacct has 0
    if ($downGb == 0.0 && $upGb == 0.0 && !empty($cust['sessions'])) {
        foreach ($cust['sessions'] as $s) {
            $d = (float)preg_replace('/[^0-9.]/', '', (string)($s['downGb'] ?? '0'));
            $u = (float)preg_replace('/[^0-9.]/', '', (string)($s['upGb'] ?? '0'));
            $downGb += $d;
            $upGb   += $u;
        }
        $downGb = round($downGb, 2);
        $upGb   = round($upGb, 2);
    }

    return [
        'downloadGb' => $downGb,
        'uploadGb'   => $upGb,
        'totalGb'    => round($downGb + $upGb, 2),
        'isOnline'   => $isOnline,
    ];
}

function calc_days_left(string $expiry): ?int {
    $exp = trim($expiry);
    if ($exp === '' || $exp === '-') return null;
    $ts = strtotime($exp);
    if ($ts === false) return null;
    return (int)ceil(($ts - time()) / 86400);
}

function send_wa_confirmation(array $sharedState, string $phone, string $message): bool {
    $phone = trim($phone);
    if ($phone === '') return false;
    $wa = $sharedState['waAutomation'] ?? [];
    $sessionId = (string)($wa['sessionId'] ?? 'superadmin');
    $gatewayBase = rtrim(getenv('AIRNOVA_WA_GATEWAY') ?: 'http://127.0.0.1:3099', '/');
    $ch = curl_init("{$gatewayBase}/send");
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_POST           => true,
        CURLOPT_CONNECTTIMEOUT => 2,
        CURLOPT_TIMEOUT        => 8,
        CURLOPT_HTTPHEADER     => ['Content-Type: application/json'],
        CURLOPT_POSTFIELDS     => json_encode([
            'sessionId' => $sessionId,
            'phone'     => $phone,
            'message'   => $message,
        ], JSON_UNESCAPED_UNICODE),
    ]);
    $resp = curl_exec($ch);
    $code = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);
    if ($resp === false || $code >= 400) return false;
    $dec = json_decode($resp, true);
    return !empty($dec['ok']) && !empty($dec['sent']);
}

// ---------------- PUBLIC CONFIG (brand & support phone for login screen) ----------------
if ($action === 'config') {
    $loaded = load_shared_state($pdo, $driver);
    $st = $loaded['state'];
    $brand = $st['brand']['name'] ?? 'AirNova Fiber';
    $support = trim((string)($st['customerAppHelpline'] ?? ($sharedState['customerAppHelpline'] ?? ''))) ?: '0300-9058945';
    json_response([
        'ok'           => true,
        'brandName'    => $brand,
        'supportPhone' => $support,
        'loggedIn'     => !empty($_SESSION['airnova_customer']['username']),
    ]);
}

// ---------------- LOGIN ----------------
if ($action === 'login' && $method === 'POST') {
    $username = trim((string)($body['username'] ?? ''));
    $password = (string)($body['password'] ?? '');
    if ($username === '' || $password === '') {
        json_response(['ok' => false, 'error' => 'برائے مہربانی یوزرنیم اور پاسورڈ دونوں درج کریں'], 422);
    }

    $loaded = load_shared_state($pdo, $driver);
    $cust = find_customer_record($pdo, $loaded['state'], $username);
    if (!$cust) {
        json_response(['ok' => false, 'error' => 'یوزرنیم درست نہیں ملا — برائے مہربانی اپنا RADIUS یوزرنیم چیک کریں'], 401);
    }

    // Verify password (plain PPPoE password match)
    if ($cust['password'] !== '' && !hash_equals($cust['password'], $password)) {
        json_response(['ok' => false, 'error' => 'پاسورڈ غلط ہے — دوبارہ کوشش کریں'], 401);
    }

    $_SESSION['airnova_customer'] = [
        'username' => $cust['username'],
        'name'     => $cust['name'],
        'login_at' => date('Y-m-d H:i:s'),
    ];
    json_response(['ok' => true, 'username' => $cust['username'], 'name' => $cust['name']]);
}

// ---------------- LOGOUT ----------------
if ($action === 'logout') {
    unset($_SESSION['airnova_customer']);
    json_response(['ok' => true]);
}

// ---------------- AUTH REQUIRED BELOW ----------------
$sessCust = $_SESSION['airnova_customer'] ?? null;
if (!$sessCust || empty($sessCust['username'])) {
    json_response(['ok' => false, 'error' => 'Unauthorized — please login first'], 401);
}

$loaded = load_shared_state($pdo, $driver);
$sharedState = $loaded['state'];
$cust = find_customer_record($pdo, $sharedState, (string)$sessCust['username']);
if (!$cust) {
    unset($_SESSION['airnova_customer']);
    json_response(['ok' => false, 'error' => 'Customer account not found'], 404);
}

// Find linked ONU / ONT if present
$linkedOnu = null;
$linkedOnuIdx = -1;
$onus = is_array($sharedState['onus'] ?? null) ? $sharedState['onus'] : [];
foreach ($onus as $idx => $o) {
    if (strtolower(trim((string)($o['customerUser'] ?? ''))) === strtolower($cust['username'])) {
        $linkedOnu = $o;
        $linkedOnuIdx = $idx;
        break;
    }
}

// ---------------- PROFILE & LIVE USAGE ----------------
if ($action === 'profile') {
    $usage = compute_usage_gb($pdo, $cust);
    $daysLeft = calc_days_left($cust['expiry']);
    $brand = $sharedState['brand']['name'] ?? 'AirNova Fiber';
    $support = trim((string)($sharedState['customerAppHelpline'] ?? '')) ?: '0300-9058945';

    // Default WiFi values from linked ONU or customer record
    $defaultSsid24 = $cust['username'] . '_WiFi';
    $defaultSsid5  = $cust['username'] . '_5G';
    $wifi24 = [
        'ssid'     => (string)($linkedOnu['wifi24']['ssid'] ?? $linkedOnu['ssid24'] ?? $defaultSsid24),
        'password' => (string)($linkedOnu['wifi24']['password'] ?? $linkedOnu['wifiPassword'] ?? '12345678'),
        'channel'  => (string)($linkedOnu['wifi24']['channel'] ?? 'Auto (PK Ch 1-13)'),
        'enabled'  => isset($linkedOnu['wifi24']['enabled']) ? (bool)$linkedOnu['wifi24']['enabled'] : true,
    ];
    $wifi5 = [
        'ssid'     => (string)($linkedOnu['wifi5']['ssid'] ?? $linkedOnu['ssid5'] ?? $defaultSsid5),
        'password' => (string)($linkedOnu['wifi5']['password'] ?? $wifi24['password']),
        'channel'  => (string)($linkedOnu['wifi5']['channel'] ?? 'Auto (PK 5GHz)'),
        'enabled'  => isset($linkedOnu['wifi5']['enabled']) ? (bool)$linkedOnu['wifi5']['enabled'] : true,
    ];
    $dualBandSync = isset($linkedOnu['dualBandSync']) ? (bool)$linkedOnu['dualBandSync'] : true;
    $connectedDevices = is_array($linkedOnu['connectedDevices'] ?? null) ? count($linkedOnu['connectedDevices']) : 0;

    // Look up package volume limit if configured
    $pkgLimitGb = 0;
    foreach (($sharedState['packages'] ?? []) as $p) {
        if (strcasecmp((string)($p['code'] ?? ''), $cust['pkg']) === 0 || strcasecmp((string)($p['name'] ?? ''), $cust['pkg']) === 0) {
            $pkgLimitGb = (float)($p['dataLimitGb'] ?? $p['usageLimitGb'] ?? 0);
            break;
        }
    }

    json_response([
        'ok'           => true,
        'brandName'    => $brand,
        'supportPhone' => $support,
        'customer'     => [
            'name'          => $cust['name'],
            'username'      => $cust['username'],
            'mobile'        => $cust['mobile'],
            'pkg'           => $cust['pkg'] ?: 'No Active Package',
            'expiry'        => $cust['expiry'] ?: 'N/A',
            'daysLeft'      => $daysLeft,
            'profileStatus' => $cust['profileStatus'],
            'isOnline'      => $usage['isOnline'],
            'panelName'     => $cust['panelName'],
        ],
        'usage' => [
            'downloadGb' => $usage['downloadGb'],
            'uploadGb'   => $usage['uploadGb'],
            'totalGb'    => $usage['totalGb'],
            'limitGb'    => $pkgLimitGb,
        ],
        'router' => [
            'linked'           => $linkedOnu !== null,
            'model'            => (string)($linkedOnu['model'] ?? 'Dual-Band ONT / Router'),
            'serial'           => (string)($linkedOnu['serial'] ?? 'Auto-Synced via RADIUS'),
            'olt'              => (string)($linkedOnu['olt'] ?? 'RADIUS Core'),
            'rxDbm'            => isset($linkedOnu['rxDbm']) ? (float)$linkedOnu['rxDbm'] : null,
            'connectedDevices' => $connectedDevices,
            'dualBandSync'     => $dualBandSync,
            'wifi24'           => $wifi24,
            'wifi5'            => $wifi5,
            'lastWifiUpdated'  => (string)($linkedOnu['lastWifiUpdated'] ?? ''),
        ],
    ]);
}

// ---------------- 1-CLICK DUAL-BAND WIFI UPDATE ----------------
if ($action === 'update_wifi' && $method === 'POST') {
    $dualBandSync = !isset($body['dualBandSync']) || (bool)$body['dualBandSync'];
    $add5gSuffix  = !empty($body['add5gSuffix']);
    $ssid24       = trim((string)($body['ssid24'] ?? ''));
    $pass24       = trim((string)($body['pass24'] ?? ''));
    $ssid5        = trim((string)($body['ssid5'] ?? ''));
    $pass5        = trim((string)($body['pass5'] ?? ''));

    if ($ssid24 === '' || strlen($ssid24) < 2 || strlen($ssid24) > 32) {
        json_response(['ok' => false, 'error' => 'وائی فائی کا نام (SSID) کم از کم 2 اور زیادہ سے زیادہ 32 حروف کا ہونا چاہیے'], 422);
    }
    if (strlen($pass24) < 8 || strlen($pass24) > 63) {
        json_response(['ok' => false, 'error' => 'وائی فائی پاسورڈ کم از کم 8 حروف کا ہونا ضروری ہے'], 422);
    }

    if ($dualBandSync) {
        // 1-Click Dual-Band Sync: apply to BOTH 2.4 GHz and 5 GHz together!
        $ssid5 = $add5gSuffix ? (substr($ssid24, 0, 29) . '_5G') : $ssid24;
        $pass5 = $pass24;
    } else {
        if ($ssid5 === '' || strlen($ssid5) < 2 || strlen($ssid5) > 32) {
            json_response(['ok' => false, 'error' => '5 GHz وائی فائی نام کم از کم 2 حروف کا ہونا چاہیے'], 422);
        }
        if (strlen($pass5) < 8 || strlen($pass5) > 63) {
            json_response(['ok' => false, 'error' => '5 GHz وائی فائی پاسورڈ کم از کم 8 حروف کا ہونا ضروری ہے'], 422);
        }
    }

    $now = date('d-M-Y H:i');
    if (!isset($sharedState['onus']) || !is_array($sharedState['onus'])) {
        $sharedState['onus'] = [];
    }

    if ($linkedOnuIdx >= 0) {
        $sharedState['onus'][$linkedOnuIdx]['dualBandSync'] = $dualBandSync;
        $sharedState['onus'][$linkedOnuIdx]['ssid24'] = $ssid24;
        $sharedState['onus'][$linkedOnuIdx]['ssid5']  = $ssid5;
        $sharedState['onus'][$linkedOnuIdx]['wifiPassword'] = $pass24;
        $sharedState['onus'][$linkedOnuIdx]['wifi24'] = array_merge(
            is_array($sharedState['onus'][$linkedOnuIdx]['wifi24'] ?? null) ? $sharedState['onus'][$linkedOnuIdx]['wifi24'] : [],
            ['ssid' => $ssid24, 'password' => $pass24, 'enabled' => true]
        );
        $sharedState['onus'][$linkedOnuIdx]['wifi5'] = array_merge(
            is_array($sharedState['onus'][$linkedOnuIdx]['wifi5'] ?? null) ? $sharedState['onus'][$linkedOnuIdx]['wifi5'] : [],
            ['ssid' => $ssid5, 'password' => $pass5, 'enabled' => true]
        );
        $sharedState['onus'][$linkedOnuIdx]['lastWifiUpdated'] = $now;
        $sharedState['onus'][$linkedOnuIdx]['pendingRouterPush'] = true;
    } else {
        // Create a managed ONT/Router profile linked to this RADIUS customer so Admin Portal & TR-069/OLT sync picks it up
        $sharedState['onus'][] = [
            'id'              => 'ONU-APP-' . time(),
            'serial'          => 'RADIUS-' . strtoupper(preg_replace('/[^A-Z0-9]/i', '', $cust['username'])),
            'customerUser'    => $cust['username'],
            'customerName'    => $cust['name'],
            'olt'             => 'RADIUS Core',
            'ponPort'         => 'Auto',
            'onuIndex'        => count($sharedState['onus']) + 1,
            'vlan'            => 100,
            'rxDbm'           => -19.0,
            'txDbm'           => 2.0,
            'distanceM'       => 0,
            'status'          => 'Online',
            'model'           => 'Dual-Band ONT / Router',
            'description'     => $cust['username'],
            'dualBandSync'    => $dualBandSync,
            'ssid24'          => $ssid24,
            'ssid5'           => $ssid5,
            'wifiPassword'    => $pass24,
            'wifi24'          => ['ssid' => $ssid24, 'password' => $pass24, 'channel' => 'Auto', 'enabled' => true],
            'wifi5'           => ['ssid' => $ssid5, 'password' => $pass5, 'channel' => 'Auto', 'enabled' => true],
            'lastWifiUpdated' => $now,
            'pendingRouterPush' => true,
        ];
    }

    // Log in portal activity logs so Super Admin / Dealer sees customer WiFi updates live
    if (!isset($sharedState['activityLogs']) || !is_array($sharedState['activityLogs'])) {
        $sharedState['activityLogs'] = [];
    }
    array_unshift($sharedState['activityLogs'], [
        'time'   => $now,
        'actor'  => $cust['username'] . ' (Customer App)',
        'module' => 'Dual-Band WiFi',
        'action' => $dualBandSync
            ? "Updated Dual-Band WiFi (2.4GHz: {$ssid24} & 5GHz: {$ssid5}) via Customer App"
            : "Updated 2.4GHz ({$ssid24}) & 5GHz ({$ssid5}) WiFi via Customer App",
        'ip'     => $_SERVER['REMOTE_ADDR'] ?? '',
    ]);
    if (count($sharedState['activityLogs']) > 200) {
        $sharedState['activityLogs'] = array_slice($sharedState['activityLogs'], 0, 200);
    }

    save_shared_state($pdo, $driver, $sharedState, 'customer:' . $cust['username']);

    // Send optional Urdu WhatsApp confirmation to customer's mobile
    $waSent = false;
    if (!empty($cust['mobile'])) {
        $brand = $sharedState['brand']['name'] ?? 'AirNova Fiber';
        $ltr = static fn($v) => "\u{2066}\u{200E}" . $v . "\u{200E}\u{2069}";
        $waMsg = "السلام علیکم {$cust['name']}!\nآپ کے راؤٹر کا ڈول بینڈ وائی فائی کامیابی سے تبدیل کر دیا گیا ہے۔\n\n"
            . "📶 2.4 GHz نام: " . $ltr($ssid24) . "\n"
            . "🔑 2.4 GHz پاسورڈ: " . $ltr($pass24) . "\n"
            . "📶 5 GHz نام: " . $ltr($ssid5) . "\n"
            . "🔑 5 GHz پاسورڈ: " . $ltr($pass5) . "\n\n"
            . "اب اپنے فون کو نئے پاسورڈ سے کنیکٹ کریں۔ — {$brand}";
        $waSent = send_wa_confirmation($sharedState, $cust['mobile'], $waMsg);
    }

    json_response([
        'ok'               => true,
        'dualBandSync'     => $dualBandSync,
        'wifi24'           => ['ssid' => $ssid24, 'password' => $pass24],
        'wifi5'            => ['ssid' => $ssid5, 'password' => $pass5],
        'appliedBands'     => ['2.4 GHz', '5 GHz'],
        'whatsappNotified' => $waSent,
        'updatedAt'        => $now,
    ]);
}

json_response(['ok' => false, 'error' => 'Invalid action'], 400);
