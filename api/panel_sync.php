<?php
/**
 * AirNova ISP — Upstream ISP Panel <-> Local FreeRADIUS Sync Bridge
 * Supports Pakistan ISP Panels (Transworld isp.tes.com.pk, National Broadband, Nayatel, StormFiber, PTCL)
 *
 * Actions:
 *   GET  /api/panel_sync.php                    -> List recent panel_sync_logs
 *   POST /api/panel_sync.php { action: 'sync_event', provider, event, username, password, ... }
 *   POST /api/panel_sync.php { action: 'sync_batch', provider, rows: [ ... ] }
 *
 * External Webhook Auth:
 *   Either logged-in portal session OR header `X-Panel-Secret: <secret>` (default: airnova-panel-sync-2026)
 */
declare(strict_types=1);
require_once __DIR__ . '/bootstrap.php';

$pdo = db();
$drv = $pdo->getAttribute(PDO::ATTR_DRIVER_NAME);

// Auto-create panel_sync_logs table (SQLite & MySQL compatible)
try {
    if ($drv === 'sqlite') {
        $pdo->exec("
            CREATE TABLE IF NOT EXISTS panel_sync_logs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                provider TEXT NOT NULL,
                event_type TEXT NOT NULL,
                username TEXT NOT NULL,
                package_code TEXT DEFAULT '',
                radius_action TEXT DEFAULT '',
                status TEXT DEFAULT 'SUCCESS',
                detail TEXT DEFAULT '',
                created_at TEXT DEFAULT CURRENT_TIMESTAMP
            )
        ");
    } else {
        $pdo->exec("
            CREATE TABLE IF NOT EXISTS panel_sync_logs (
                id INT AUTO_INCREMENT PRIMARY KEY,
                provider VARCHAR(120) NOT NULL,
                event_type VARCHAR(32) NOT NULL,
                username VARCHAR(80) NOT NULL,
                package_code VARCHAR(80) DEFAULT '',
                radius_action VARCHAR(160) DEFAULT '',
                status VARCHAR(24) DEFAULT 'SUCCESS',
                detail TEXT,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
        ");
    }
} catch (Throwable $e) {
    // Ignore if already exists
}

// Auth: either active portal session OR valid X-Panel-Secret webhook token
$user = current_user();
$method = $_SERVER['REQUEST_METHOD'];
$body = ($method === 'POST') ? read_json_body() : [];

if (!$user) {
    $expectedSecret = $CONFIG['panel_sync_secret'] ?? 'airnova-panel-sync-2026';
    $givenSecret = $_SERVER['HTTP_X_PANEL_SECRET'] ?? ($body['secret'] ?? '');
    if ($givenSecret !== '' && hash_equals($expectedSecret, (string)$givenSecret)) {
        $user = ['id' => 1, 'username' => 'panel_webhook', 'role' => 'super_admin'];
    } else {
        json_response(['ok' => false, 'error' => 'Unauthorized (login or valid X-Panel-Secret required)'], 401);
    }
}

function sync_user_to_radius(PDO $pdo, array $item): array {
    $provider = trim((string)($item['provider'] ?? 'Transworld Home (TES)'));
    $event    = strtoupper(trim((string)($item['event'] ?? 'ACTIVATE')));
    $u        = trim((string)($item['username'] ?? ''));
    $pass     = trim((string)($item['password'] ?? ''));
    $fullName = trim((string)($item['full_name'] ?? $u));
    $mobile   = trim((string)($item['mobile'] ?? ''));
    $pkg      = trim((string)($item['package_code'] ?? ''));
    $expiry   = trim((string)($item['expires_at'] ?? ''));
    $framedIp = trim((string)($item['framed_ip'] ?? ''));
    $nowTs    = date('Y-m-d H:i:s');

    if ($u === '') {
        return ['ok' => false, 'error' => 'username required'];
    }

    $profileStatus = match ($event) {
        'CREATE'             => ($pkg !== '' ? 'ACTIVE' : 'REGISTERED'),
        'ACTIVATE', 'RENEW', 'PKG_CHANGE' => 'ACTIVE',
        'EXPIRE'             => 'EXPIRED',
        'DISABLE', 'SUSPEND' => 'DISABLED',
        default              => 'ACTIVE',
    };

    $radiusActions = [];

    // 1) Sync FreeRADIUS radcheck (Cleartext-Password, Expiration, Auth-Type := Reject)
    try {
        if ($pass !== '') {
            $pdo->prepare("DELETE FROM radcheck WHERE username = ? AND attribute = 'Cleartext-Password'")->execute([$u]);
            $pdo->prepare("INSERT INTO radcheck (username, attribute, op, value) VALUES (?, 'Cleartext-Password', ':=', ?)")->execute([$u, $pass]);
            $radiusActions[] = 'radcheck:Password';
        }
        if ($profileStatus === 'EXPIRED' || $profileStatus === 'DISABLED') {
            $pdo->prepare("DELETE FROM radcheck WHERE username = ? AND attribute = 'Auth-Type'")->execute([$u]);
            $pdo->prepare("INSERT INTO radcheck (username, attribute, op, value) VALUES (?, 'Auth-Type', ':=', 'Reject')")->execute([$u]);
            $radiusActions[] = 'radcheck:Auth-Type:=Reject';
        } else {
            $pdo->prepare("DELETE FROM radcheck WHERE username = ? AND attribute = 'Auth-Type'")->execute([$u]);
            $radiusActions[] = 'radcheck:Allow';
        }
        if ($expiry !== '') {
            $ts = strtotime($expiry);
            if ($ts) {
                $radExp = date('d M Y H:i:s', $ts);
                $pdo->prepare("DELETE FROM radcheck WHERE username = ? AND attribute = 'Expiration'")->execute([$u]);
                $pdo->prepare("INSERT INTO radcheck (username, attribute, op, value) VALUES (?, 'Expiration', ':=', ?)")->execute([$u, $radExp]);
                $radiusActions[] = "Expiration:{$radExp}";
            }
        }
    } catch (Throwable $e) {
        // radcheck table optional in minimal setups
    }

    // 2) Sync radusergroup (Package profile)
    if ($pkg !== '') {
        try {
            $pdo->prepare('DELETE FROM radusergroup WHERE username = ?')->execute([$u]);
            $pdo->prepare('INSERT INTO radusergroup (username, groupname, priority) VALUES (?, ?, 1)')->execute([$u, $pkg]);
            $radiusActions[] = "radusergroup:{$pkg}";
        } catch (Throwable $e) {}
    }

    // 3) Sync radreply (Static IP if provided)
    if ($framedIp !== '' && $framedIp !== '-') {
        try {
            $pdo->prepare("DELETE FROM radreply WHERE username = ? AND attribute = 'Framed-IP-Address'")->execute([$u]);
            $pdo->prepare("INSERT INTO radreply (username, attribute, op, value) VALUES (?, 'Framed-IP-Address', ':=', ?)")->execute([$u, $framedIp]);
            $radiusActions[] = "StaticIP:{$framedIp}";
        } catch (Throwable $e) {}
    }

    // 4) Upsert customers table if present
    try {
        $chk = $pdo->prepare('SELECT id FROM customers WHERE LOWER(username) = LOWER(?) LIMIT 1');
        $chk->execute([$u]);
        $row = $chk->fetch();
        if ($row) {
            $pdo->prepare('UPDATE customers SET profile_status = ?, expiration_at = COALESCE(NULLIF(?, ""), expiration_at), pppoe_password = COALESCE(NULLIF(?, ""), pppoe_password) WHERE id = ?')
                ->execute([$profileStatus, $expiry, $pass, $row['id']]);
        } else {
            $pdo->prepare('INSERT INTO customers (reseller_id, username, pppoe_password, full_name, mobile, profile_status, expiration_at) VALUES (1, ?, ?, ?, ?, ?, ?)')
                ->execute([$u, $pass ?: 'user1234', $fullName, $mobile, $profileStatus, $expiry ?: null]);
        }
    } catch (Throwable $e) {
        // Ignore if schema differs
    }

    $actSummary = implode(' | ', $radiusActions) ?: 'RADIUS Synced';
    $detail = "{$provider} -> {$event} ({$profileStatus})" . ($pkg ? " [{$pkg}]" : '');
    $pdo->prepare('INSERT INTO panel_sync_logs (provider, event_type, username, package_code, radius_action, status, detail, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
        ->execute([$provider, $event, $u, $pkg, $actSummary, 'SUCCESS', $detail, $nowTs]);

    return [
        'ok' => true,
        'username' => $u,
        'event' => $event,
        'profile_status' => $profileStatus,
        'radius_action' => $actSummary,
        'time' => $nowTs,
    ];
}

if ($method === 'GET') {
    $logs = $pdo->query('SELECT * FROM panel_sync_logs ORDER BY id DESC LIMIT 100')->fetchAll();
    json_response(['ok' => true, 'logs' => $logs]);
}

if ($method === 'POST') {
    $action = $body['action'] ?? 'sync_event';

    if ($action === 'sync_event') {
        $res = sync_user_to_radius($pdo, $body);
        if (!$res['ok']) json_response($res, 422);
        log_activity($user, 'Panel Sync', "{$res['event']} {$res['username']} -> {$res['radius_action']}");
        json_response($res);
    }

    if ($action === 'sync_batch') {
        $provider = trim((string)($body['provider'] ?? 'Transworld Home (TES)'));
        $rows = is_array($body['rows'] ?? null) ? $body['rows'] : [];
        if (!$rows) json_response(['ok' => false, 'error' => 'rows array required'], 422);
        $synced = 0;
        $results = [];
        foreach ($rows as $r) {
            if (!is_array($r)) continue;
            $r['provider'] = $r['provider'] ?? $provider;
            $out = sync_user_to_radius($pdo, $r);
            if ($out['ok']) $synced++;
            $results[] = $out;
        }
        log_activity($user, 'Panel Sync', "Batch synced {$synced}/" . count($rows) . " users from {$provider}");
        json_response(['ok' => true, 'synced' => $synced, 'total' => count($rows), 'results' => $results]);
    }

    json_response(['ok' => false, 'error' => 'Invalid action'], 400);
}
