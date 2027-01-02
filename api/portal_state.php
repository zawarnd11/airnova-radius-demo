<?php
/**
 * AirNova ISP — Shared Portal State Sync API + Live FreeRADIUS SQL Bridge
 * 1. Keeps customers, OLTs, ONUs, NAS/MikroTik routers, packages, panels & settings
 *    identical across Desktop, Mobile, and all logged-in devices.
 * 2. Automatically syncs customers, packages & NAS routers into real FreeRADIUS
 *    MySQL tables (radcheck, radusergroup, radgroupreply, nas) on every save.
 * 3. Overlays real-time Online status, Framed-IP & MAC from FreeRADIUS radacct on GET.
 */
declare(strict_types=1);
require_once __DIR__ . '/bootstrap.php';

function ensure_portal_state_table(PDO $pdo, string $driver): void {
    if ($driver === 'sqlite') {
        $pdo->exec('
            CREATE TABLE IF NOT EXISTS portal_shared_state (
                id INTEGER PRIMARY KEY,
                rev INTEGER NOT NULL DEFAULT 0,
                state_json TEXT NOT NULL,
                updated_by TEXT DEFAULT "",
                updated_at TEXT DEFAULT CURRENT_TIMESTAMP
            )
        ');
    } else {
        $pdo->exec('
            CREATE TABLE IF NOT EXISTS portal_shared_state (
                id INT PRIMARY KEY,
                rev BIGINT NOT NULL DEFAULT 0,
                state_json LONGTEXT NOT NULL,
                updated_by VARCHAR(80) DEFAULT "",
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
        ');
    }
}

/**
 * Sync portal_shared_state (packages, customers, nasList) into real FreeRADIUS SQL tables
 * so MikroTik PPPoE / Hotspot routers authenticate directly against live portal users.
 */
function sync_state_to_freeradius(PDO $pdo, array $state): array {
    $stats = ['packages' => 0, 'customers' => 0, 'nas' => 0];
    try {
        // 1. Sync Packages -> radgroupreply (Mikrotik-Rate-Limit + optional Framed-Pool)
        $pkgs = is_array($state['packages'] ?? null) ? $state['packages'] : [];
        $delGrp = $pdo->prepare("DELETE FROM radgroupreply WHERE groupname = ? AND attribute IN ('Mikrotik-Rate-Limit','Framed-Pool')");
        $insGrp = $pdo->prepare("INSERT INTO radgroupreply (groupname, attribute, op, value) VALUES (?, ?, '=', ?)");
        foreach ($pkgs as $p) {
            $code = trim((string)($p['code'] ?? ''));
            if ($code === '') continue;
            $down = max(1, (int)($p['downMbps'] ?? 10));
            $up   = max(1, (int)($p['upMbps'] ?? $down));
            $rate = "{$up}M/{$down}M";
            $delGrp->execute([$code]);
            $insGrp->execute([$code, 'Mikrotik-Rate-Limit', $rate]);
            $pool = trim((string)($p['ipPool'] ?? ''));
            if ($pool !== '' && strcasecmp($pool, 'MikroTik NAS Pool') !== 0 && strcasecmp($pool, 'NAS Auto') !== 0) {
                $insGrp->execute([$code, 'Framed-Pool', $pool]);
            }
            $stats['packages']++;
        }

        // 2. Sync Customers -> radcheck + radusergroup
        $custs = is_array($state['customers'] ?? null) ? $state['customers'] : [];
        $delChk = $pdo->prepare("DELETE FROM radcheck WHERE username = ?");
        $insChk = $pdo->prepare("INSERT INTO radcheck (username, attribute, op, value) VALUES (?, ?, ?, ?)");
        $delUg  = $pdo->prepare("DELETE FROM radusergroup WHERE username = ?");
        $insUg  = $pdo->prepare("INSERT INTO radusergroup (username, groupname, priority) VALUES (?, ?, 1)");

        foreach ($custs as $c) {
            $u = trim((string)($c['username'] ?? ''));
            if ($u === '') continue;
            $pass   = (string)($c['password'] ?? '');
            $status = strtoupper(trim((string)($c['profileStatus'] ?? 'ACTIVE')));
            $pkg    = trim((string)($c['pkg'] ?? ''));
            $expiry = trim((string)($c['expiry'] ?? ''));
            $mac    = trim((string)($c['mac'] ?? ''));

            $delChk->execute([$u]);
            $delUg->execute([$u]);

            if ($pass !== '') {
                $insChk->execute([$u, 'Cleartext-Password', ':=', $pass]);
            }

            if ($status === 'ACTIVE') {
                if ($expiry !== '' && $expiry !== '-') {
                    $ts = strtotime($expiry);
                    if ($ts !== false) {
                        $insChk->execute([$u, 'Expiration', ':=', date('d M Y H:i:s', $ts)]);
                    }
                }
                if ($mac !== '' && strcasecmp($mac, 'Not Bound') !== 0 && $mac !== '-') {
                    $insChk->execute([$u, 'Calling-Station-Id', '==', $mac]);
                }
                if ($pkg !== '') {
                    $insUg->execute([$u, $pkg]);
                }
            } else {
                // REGISTERED (Pending), EXPIRED, or DISABLED -> reject login
                $insChk->execute([$u, 'Auth-Type', ':=', 'Reject']);
            }
            $stats['customers']++;
        }

        // 3. Sync NAS Routers -> nas table
        $nasList = is_array($state['nasList'] ?? null) ? $state['nasList'] : [];
        $findNas = $pdo->prepare("SELECT id FROM nas WHERE nasname = ? LIMIT 1");
        $updNas  = $pdo->prepare("UPDATE nas SET shortname = ?, type = 'other', ports = ?, secret = ?, description = ? WHERE id = ?");
        $insNas  = $pdo->prepare("INSERT INTO nas (nasname, shortname, type, ports, secret, description) VALUES (?, ?, 'other', ?, ?, ?)");
        foreach ($nasList as $n) {
            $ip = trim((string)($n['ip'] ?? ''));
            if ($ip === '') continue;
            $short  = trim((string)($n['name'] ?? 'NAS')) ?: 'NAS';
            $secret = trim((string)($n['secret'] ?? '123456')) ?: '123456';
            $ports  = (int)($n['coaPort'] ?? 3799) ?: 3799;
            $desc   = trim((string)($n['vendor'] ?? 'MikroTik RouterOS'));
            $findNas->execute([$ip]);
            $row = $findNas->fetch();
            if ($row) {
                $updNas->execute([$short, $ports, $secret, $desc, (int)$row['id']]);
            } else {
                $insNas->execute([$ip, $short, $ports, $secret, $desc]);
            }
            $stats['nas']++;
        }
    } catch (Throwable $e) {
        $stats['error'] = $e->getMessage();
    }
    return $stats;
}

/**
 * Overlay real-time Online status, Framed-IP & MAC from FreeRADIUS radacct table.
 */
function overlay_live_radacct(PDO $pdo, array $state): array {
    $liveSessions = [];
    try {
        $st = $pdo->query("
            SELECT LOWER(username) AS u, framedipaddress, callingstationid, acctstarttime, acctinputoctets, acctoutputoctets
            FROM radacct
            WHERE acctstoptime IS NULL
            ORDER BY radacctid DESC
        ");
        if ($st) {
            foreach ($st->fetchAll() as $r) {
                $u = (string)($r['u'] ?? '');
                if ($u !== '' && !isset($liveSessions[$u])) {
                    $liveSessions[$u] = $r;
                }
            }
        }
    } catch (Throwable $e) {
        return ['state' => $state, 'onlineCount' => 0];
    }

    $onlineCount = 0;
    if (isset($state['customers']) && is_array($state['customers'])) {
        foreach ($state['customers'] as &$c) {
            $u = strtolower(trim((string)($c['username'] ?? '')));
            if ($u !== '' && isset($liveSessions[$u])) {
                $s = $liveSessions[$u];
                $c['networkStatus'] = 'Online';
                if (!empty($s['framedipaddress'])) $c['framedIp'] = (string)$s['framedipaddress'];
                if (!empty($s['callingstationid'])) $c['mac'] = (string)$s['callingstationid'];
                $onlineCount++;
            } else {
                $c['networkStatus'] = 'Offline';
            }
        }
        unset($c);
    }
    return ['state' => $state, 'onlineCount' => $onlineCount];
}

// Allow CLI sync invocation from ubuntu/live_sync_ubuntu.sh
if (PHP_SAPI === 'cli' && in_array('--sync-radius', $argv ?? [], true)) {
    $pdo = db();
    $driver = $pdo->getAttribute(PDO::ATTR_DRIVER_NAME);
    ensure_portal_state_table($pdo, $driver);
    $row = $pdo->query('SELECT state_json FROM portal_shared_state WHERE id = 1')->fetch();
    if ($row && !empty($row['state_json'])) {
        $dec = json_decode((string)$row['state_json'], true);
        if (is_array($dec)) {
            $res = sync_state_to_freeradius($pdo, $dec);
            echo json_encode(['ok' => true, 'synced' => $res]) . "\n";
        }
    }
    exit(0);
}

$user   = require_auth(['super_admin', 'dealer', 'sub_dealer']);
$pdo    = db();
$driver = $pdo->getAttribute(PDO::ATTR_DRIVER_NAME);
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

ensure_portal_state_table($pdo, $driver);

if ($method === 'GET') {
    $st = $pdo->query('SELECT rev, state_json, updated_by, updated_at FROM portal_shared_state WHERE id = 1');
    $row = $st ? $st->fetch() : false;
    if (!$row) {
        json_response(['ok' => true, 'rev' => 0, 'onlineCount' => 0, 'state' => null]);
    }
    $decoded = json_decode((string)$row['state_json'], true);
    if (!is_array($decoded)) {
        json_response(['ok' => true, 'rev' => (int)$row['rev'], 'onlineCount' => 0, 'state' => null]);
    }
    $overlaid = overlay_live_radacct($pdo, $decoded);
    json_response([
        'ok'          => true,
        'rev'         => (int)$row['rev'],
        'onlineCount' => $overlaid['onlineCount'],
        'updated_by'  => (string)($row['updated_by'] ?? ''),
        'updated_at'  => (string)($row['updated_at'] ?? ''),
        'state'       => $overlaid['state'],
    ]);
}

if ($method === 'POST') {
    $body = read_json_body();
    $statePayload = $body['state'] ?? null;
    if (!is_array($statePayload)) {
        json_response(['ok' => false, 'error' => 'Invalid state payload'], 422);
    }

    $json = json_encode($statePayload, JSON_UNESCAPED_UNICODE);
    if ($json === false) {
        json_response(['ok' => false, 'error' => 'Failed to encode state JSON'], 422);
    }

    $actor = (string)($user['username'] ?? $user['role'] ?? 'portal');
    $st = $pdo->query('SELECT rev FROM portal_shared_state WHERE id = 1');
    $row = $st ? $st->fetch() : false;
    $newRev = $row ? ((int)$row['rev'] + 1) : 1;

    if ($row) {
        $upd = $pdo->prepare('UPDATE portal_shared_state SET rev = ?, state_json = ?, updated_by = ?, updated_at = CURRENT_TIMESTAMP WHERE id = 1');
        $upd->execute([$newRev, $json, $actor]);
    } else {
        $ins = $pdo->prepare('INSERT INTO portal_shared_state (id, rev, state_json, updated_by) VALUES (1, ?, ?, ?)');
        $ins->execute([$newRev, $json, $actor]);
    }

    // Immediately sync all customers, packages & NAS routers into real FreeRADIUS SQL tables
    $radiusSync = sync_state_to_freeradius($pdo, $statePayload);

    json_response(['ok' => true, 'rev' => $newRev, 'radiusSync' => $radiusSync]);
}

json_response(['ok' => false, 'error' => 'Method not allowed'], 405);
