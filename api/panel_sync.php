<?php
/**
 * AirNova ISP — Upstream ISP Panel <-> Local FreeRADIUS 2-Way Sync Bridge
 * Works WITH or WITHOUT upstream API key via the AirNova Chrome Extension
 * (requires user to be logged in to isp.tes.com.pk / partner.nationalbroadband.pk in Google Chrome).
 *
 * GET  /api/panel_sync.php                          -> Recent panel_sync_logs
 * GET  /api/panel_sync.php?mode=status              -> Live Chrome login status + logs + outbound queue
 * GET  /api/panel_sync.php?mode=pending_outbound    -> Chrome Extension polls pending RADIUS -> Panel tasks
 * POST /api/panel_sync.php { action: 'heartbeat', provider, logged_in, tab_url }
 * POST /api/panel_sync.php { action: 'sync_event', provider, event, username, ... }
 * POST /api/panel_sync.php { action: 'sync_batch', provider, rows: [...] }
 * POST /api/panel_sync.php { action: 'queue_outbound', provider, event, username, ... }
 * POST /api/panel_sync.php { action: 'complete_outbound', id, status, detail }
 */
declare(strict_types=1);

// CORS headers so local Chrome Extension can call http://127.0.0.1:8080/api/panel_sync.php
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, X-Panel-Secret');
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') {
    http_response_code(204);
    exit;
}

require_once __DIR__ . '/bootstrap.php';

$pdo = db();
$drv = $pdo->getAttribute(PDO::ATTR_DRIVER_NAME);

// Auto-create sync tables (SQLite & MySQL compatible)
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
        $pdo->exec("
            CREATE TABLE IF NOT EXISTS panel_extension_status (
                provider TEXT PRIMARY KEY,
                logged_in INTEGER DEFAULT 0,
                tab_url TEXT DEFAULT '',
                last_seen TEXT DEFAULT CURRENT_TIMESTAMP
            )
        ");
        $pdo->exec("
            CREATE TABLE IF NOT EXISTS panel_outbound_queue (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                provider TEXT NOT NULL,
                event_type TEXT NOT NULL,
                username TEXT NOT NULL,
                password TEXT DEFAULT '',
                package_code TEXT DEFAULT '',
                expires_at TEXT DEFAULT '',
                status TEXT DEFAULT 'PENDING',
                detail TEXT DEFAULT '',
                created_at TEXT DEFAULT CURRENT_TIMESTAMP,
                updated_at TEXT DEFAULT CURRENT_TIMESTAMP
            )
        ");
        $pdo->exec("
            CREATE TABLE IF NOT EXISTS panel_synced_users (
                username TEXT PRIMARY KEY,
                provider TEXT NOT NULL,
                full_name TEXT DEFAULT '',
                mobile TEXT DEFAULT '',
                password TEXT DEFAULT '',
                package_code TEXT DEFAULT '',
                profile_status TEXT DEFAULT 'ACTIVE',
                expires_at TEXT DEFAULT '',
                updated_at TEXT DEFAULT CURRENT_TIMESTAMP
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
        $pdo->exec("
            CREATE TABLE IF NOT EXISTS panel_extension_status (
                provider VARCHAR(120) PRIMARY KEY,
                logged_in TINYINT(1) DEFAULT 0,
                tab_url VARCHAR(255) DEFAULT '',
                last_seen DATETIME DEFAULT CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
        ");
        $pdo->exec("
            CREATE TABLE IF NOT EXISTS panel_outbound_queue (
                id INT AUTO_INCREMENT PRIMARY KEY,
                provider VARCHAR(120) NOT NULL,
                event_type VARCHAR(32) NOT NULL,
                username VARCHAR(80) NOT NULL,
                password VARCHAR(120) DEFAULT '',
                package_code VARCHAR(80) DEFAULT '',
                expires_at VARCHAR(40) DEFAULT '',
                status VARCHAR(24) DEFAULT 'PENDING',
                detail TEXT,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
        ");
        $pdo->exec("
            CREATE TABLE IF NOT EXISTS panel_synced_users (
                username VARCHAR(80) PRIMARY KEY,
                provider VARCHAR(120) NOT NULL,
                full_name VARCHAR(160) DEFAULT '',
                mobile VARCHAR(40) DEFAULT '',
                password VARCHAR(120) DEFAULT '',
                package_code VARCHAR(80) DEFAULT '',
                profile_status VARCHAR(32) DEFAULT 'ACTIVE',
                expires_at VARCHAR(40) DEFAULT '',
                updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
        ");
    }
} catch (Throwable $e) {
    // Ignore if already exists
}

// Auth: either active portal session OR valid X-Panel-Secret (used by Chrome Extension)
$user = current_user();
$method = $_SERVER['REQUEST_METHOD'];
$body = ($method === 'POST') ? read_json_body() : [];

if (!$user) {
    $expectedSecret = $CONFIG['panel_sync_secret'] ?? 'airnova-panel-sync-2026';
    $givenSecret = $_SERVER['HTTP_X_PANEL_SECRET'] ?? ($_GET['secret'] ?? ($body['secret'] ?? ''));
    if ($givenSecret !== '' && hash_equals($expectedSecret, (string)$givenSecret)) {
        $user = ['id' => 1, 'username' => 'chrome_extension', 'role' => 'super_admin'];
    } else {
        json_response(['ok' => false, 'error' => 'Unauthorized (login or valid X-Panel-Secret required)'], 401);
    }
}

function sync_user_to_radius(PDO $pdo, array $item): array {
    $drv      = $pdo->getAttribute(PDO::ATTR_DRIVER_NAME);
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

    // 1) Sync FreeRADIUS radcheck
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
    } catch (Throwable $e) {}

    // 2) Sync radusergroup
    if ($pkg !== '') {
        try {
            $pdo->prepare('DELETE FROM radusergroup WHERE username = ?')->execute([$u]);
            $pdo->prepare('INSERT INTO radusergroup (username, groupname, priority) VALUES (?, ?, 1)')->execute([$u, $pkg]);
            $radiusActions[] = "radusergroup:{$pkg}";
        } catch (Throwable $e) {}
    }

    // 3) Sync radreply
    if ($framedIp !== '' && $framedIp !== '-') {
        try {
            $pdo->prepare("DELETE FROM radreply WHERE username = ? AND attribute = 'Framed-IP-Address'")->execute([$u]);
            $pdo->prepare("INSERT INTO radreply (username, attribute, op, value) VALUES (?, 'Framed-IP-Address', ':=', ?)")->execute([$u, $framedIp]);
            $radiusActions[] = "StaticIP:{$framedIp}";
        } catch (Throwable $e) {}
    }

    // 4) Upsert customers table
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
    } catch (Throwable $e) {}

    // 5) Upsert panel_synced_users so Portal UI auto-pulls synced users live
    try {
        if ($drv === 'sqlite') {
            $pdo->prepare('INSERT INTO panel_synced_users (username, provider, full_name, mobile, password, package_code, profile_status, expires_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(username) DO UPDATE SET provider = excluded.provider, full_name = COALESCE(NULLIF(excluded.full_name, ""), panel_synced_users.full_name), mobile = COALESCE(NULLIF(excluded.mobile, ""), panel_synced_users.mobile), password = COALESCE(NULLIF(excluded.password, ""), panel_synced_users.password), package_code = COALESCE(NULLIF(excluded.package_code, ""), panel_synced_users.package_code), profile_status = excluded.profile_status, expires_at = COALESCE(NULLIF(excluded.expires_at, ""), panel_synced_users.expires_at), updated_at = excluded.updated_at')
                ->execute([$u, $provider, $fullName, $mobile, $pass, $pkg, $profileStatus, $expiry, $nowTs]);
        } else {
            $pdo->prepare('INSERT INTO panel_synced_users (username, provider, full_name, mobile, password, package_code, profile_status, expires_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE provider = VALUES(provider), full_name = IF(VALUES(full_name)!="", VALUES(full_name), full_name), mobile = IF(VALUES(mobile)!="", VALUES(mobile), mobile), password = IF(VALUES(password)!="", VALUES(password), password), package_code = IF(VALUES(package_code)!="", VALUES(package_code), package_code), profile_status = VALUES(profile_status), expires_at = IF(VALUES(expires_at)!="", VALUES(expires_at), expires_at), updated_at = VALUES(updated_at)')
                ->execute([$u, $provider, $fullName, $mobile, $pass, $pkg, $profileStatus, $expiry, $nowTs]);
        }
    } catch (Throwable $e) {}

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
    $mode = $_GET['mode'] ?? 'logs';

    if ($mode === 'pending_outbound') {
        $provider = trim((string)($_GET['provider'] ?? ''));
        if ($provider !== '') {
            $st = $pdo->prepare("SELECT * FROM panel_outbound_queue WHERE status = 'PENDING' AND provider = ? ORDER BY id ASC LIMIT 20");
            $st->execute([$provider]);
            $tasks = $st->fetchAll();
        } else {
            $tasks = $pdo->query("SELECT * FROM panel_outbound_queue WHERE status = 'PENDING' ORDER BY id ASC LIMIT 20")->fetchAll();
        }
        json_response(['ok' => true, 'tasks' => $tasks]);
    }

    if ($mode === 'status') {
        $ext = $pdo->query('SELECT * FROM panel_extension_status ORDER BY last_seen DESC')->fetchAll();
        $now = time();
        foreach ($ext as &$e) {
            $seenTs = strtotime((string)($e['last_seen'] ?? ''));
            $e['online'] = ($seenTs && ($now - $seenTs) <= 60);
            $e['logged_in'] = (bool)$e['logged_in'] && $e['online'];
        }
        $logs = $pdo->query('SELECT * FROM panel_sync_logs ORDER BY id DESC LIMIT 50')->fetchAll();
        $outbound = $pdo->query('SELECT * FROM panel_outbound_queue ORDER BY id DESC LIMIT 30')->fetchAll();
        $syncedUsers = $pdo->query('SELECT * FROM panel_synced_users ORDER BY updated_at DESC LIMIT 500')->fetchAll();
        json_response(['ok' => true, 'extension_status' => $ext, 'logs' => $logs, 'outbound' => $outbound, 'synced_users' => $syncedUsers]);
    }

    $logs = $pdo->query('SELECT * FROM panel_sync_logs ORDER BY id DESC LIMIT 100')->fetchAll();
    json_response(['ok' => true, 'logs' => $logs]);
}

if ($method === 'POST') {
    $action = $body['action'] ?? 'sync_event';

    if ($action === 'heartbeat') {
        $provider = trim((string)($body['provider'] ?? ''));
        if ($provider === '') json_response(['ok' => false, 'error' => 'provider required'], 422);
        $loggedIn = !empty($body['logged_in']) ? 1 : 0;
        $tabUrl = trim((string)($body['tab_url'] ?? ''));
        $nowTs = date('Y-m-d H:i:s');
        if ($drv === 'sqlite') {
            $pdo->prepare('INSERT INTO panel_extension_status (provider, logged_in, tab_url, last_seen) VALUES (?, ?, ?, ?) ON CONFLICT(provider) DO UPDATE SET logged_in = excluded.logged_in, tab_url = excluded.tab_url, last_seen = excluded.last_seen')
                ->execute([$provider, $loggedIn, $tabUrl, $nowTs]);
        } else {
            $pdo->prepare('INSERT INTO panel_extension_status (provider, logged_in, tab_url, last_seen) VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE logged_in = VALUES(logged_in), tab_url = VALUES(tab_url), last_seen = VALUES(last_seen)')
                ->execute([$provider, $loggedIn, $tabUrl, $nowTs]);
        }
        json_response(['ok' => true, 'provider' => $provider, 'logged_in' => (bool)$loggedIn, 'time' => $nowTs]);
    }

    if ($action === 'queue_outbound') {
        $provider = trim((string)($body['provider'] ?? 'Transworld Home (TES)'));
        $event    = strtoupper(trim((string)($body['event'] ?? 'ACTIVATE')));
        $u        = trim((string)($body['username'] ?? ''));
        if ($u === '') json_response(['ok' => false, 'error' => 'username required'], 422);
        $nowTs = date('Y-m-d H:i:s');
        $pdo->prepare('INSERT INTO panel_outbound_queue (provider, event_type, username, password, package_code, expires_at, status, detail, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
            ->execute([
                $provider, $event, $u,
                trim((string)($body['password'] ?? '')),
                trim((string)($body['package_code'] ?? '')),
                trim((string)($body['expires_at'] ?? '')),
                'PENDING',
                'Waiting for logged-in Chrome tab...',
                $nowTs, $nowTs
            ]);
        json_response(['ok' => true, 'id' => (int)$pdo->lastInsertId(), 'status' => 'PENDING']);
    }

    if ($action === 'complete_outbound') {
        $id = (int)($body['id'] ?? 0);
        if ($id <= 0) json_response(['ok' => false, 'error' => 'valid id required'], 422);
        $st = strtoupper(trim((string)($body['status'] ?? 'DONE')));
        $detail = trim((string)($body['detail'] ?? ''));
        $nowTs = date('Y-m-d H:i:s');
        $pdo->prepare('UPDATE panel_outbound_queue SET status = ?, detail = ?, updated_at = ? WHERE id = ?')
            ->execute([$st, $detail, $nowTs, $id]);
        json_response(['ok' => true, 'id' => $id, 'status' => $st]);
    }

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
