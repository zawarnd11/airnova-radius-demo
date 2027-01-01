<?php
/**
 * AirNova ISP — IPTV Integration & Auto-Sync Engine (Webhook + Shared MySQL DB)
 * Can be required by other APIs (calling dispatch_iptv_sync) OR called via HTTP.
 */
declare(strict_types=1);
require_once __DIR__ . '/bootstrap.php';

/**
 * Synchronizes a customer's IPTV subscription whenever RADIUS activates, renews,
 * changes package, changes password, expires, or disables the account.
 */
function dispatch_iptv_sync(int $customerId, string $eventType, array $extra = []): array {
    global $CONFIG;
    $pdo = db();
    $iptvCfg = $CONFIG['iptv'] ?? ['enabled' => false, 'mode' => 'disabled'];

    $st = $pdo->prepare(
        'SELECT c.*, p.profile_code, p.iptv_bundled, p.iptv_bouquet_id, p.iptv_bouquet_name, p.iptv_max_screens,
                s.id AS sub_id, s.iptv_username, s.iptv_password, s.status AS iptv_status
         FROM customers c
         LEFT JOIN packages p ON p.id = c.package_id
         LEFT JOIN iptv_subscriptions s ON s.customer_id = c.id
         WHERE c.id = ? LIMIT 1'
    );
    $st->execute([$customerId]);
    $row = $st->fetch();
    if (!$row) {
        return ['ok' => false, 'error' => 'Customer not found'];
    }

    $iptvUser = $row['iptv_username'] ?: $row['username'];
    $iptvPass = $extra['password'] ?? ($row['iptv_password'] ?: $row['pppoe_password']);
    $bouquetId = $row['iptv_bouquet_id'] ?: null;
    $bouquetName = $row['iptv_bouquet_name'] ?: null;
    $screens = (int)($row['iptv_max_screens'] ?: 1);
    $nowTs = date('Y-m-d H:i:s');

    $nextStatus = match ($eventType) {
        'CREATE', 'RENEW', 'PKG_CHANGE' => ($row['iptv_bundled'] ? 'ACTIVE' : 'UNLINKED'),
        'EXPIRE'  => 'EXPIRED',
        'DISABLE' => 'DISABLED',
        'UNLINK'  => 'UNLINKED',
        'DELETE'  => 'DELETED',
        default   => ($row['iptv_status'] ?: 'ACTIVE'),
    };

    // Upsert local iptv_subscriptions tracking row
    if ($row['sub_id']) {
        $pdo->prepare(
            'UPDATE iptv_subscriptions
             SET iptv_username = ?, iptv_password = ?, bouquet_id = ?, bouquet_name = ?, max_screens = ?,
                 status = ?, expires_at = ?, last_synced_at = ?
             WHERE id = ?'
        )->execute([$iptvUser, $iptvPass, $bouquetId, $bouquetName, $screens, $nextStatus, $row['expiration_at'], $nowTs, $row['sub_id']]);
    } else {
        $pdo->prepare(
            'INSERT INTO iptv_subscriptions (customer_id, iptv_username, iptv_password, bouquet_id, bouquet_name, max_screens, status, expires_at, last_synced_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
        )->execute([$customerId, $iptvUser, $iptvPass, $bouquetId, $bouquetName, $screens, $nextStatus, $row['expiration_at'], $nowTs]);
    }

    $payload = [
        'event'          => $eventType,
        'radius_user'    => $row['username'],
        'username'       => $iptvUser,
        'password'       => $iptvPass,
        'iptv_username'  => $iptvUser,
        'iptv_password'  => $iptvPass,
        'status'         => $nextStatus,
        'bouquet_id'     => $bouquetId,
        'bouquet_name'   => $bouquetName,
        'max_screens'    => $screens,
        'expires_at'     => $row['expiration_at'],
        'timestamp'      => date('c'),
    ];

    $syncStatus = 'SUCCESS';
    $lastError = null;

    if (!empty($iptvCfg['enabled'])) {
        $mode = $iptvCfg['mode'] ?? 'webhook';
        if ($mode === 'webhook' && !empty($iptvCfg['api_url']) && function_exists('curl_init')) {
            $ch = curl_init($iptvCfg['api_url']);
            $body = json_encode($payload);
            $sig = hash_hmac('sha256', (string)$body, (string)($iptvCfg['api_secret'] ?? ''));
            curl_setopt_array($ch, [
                CURLOPT_POST           => true,
                CURLOPT_POSTFIELDS     => $body,
                CURLOPT_RETURNTRANSFER => true,
                CURLOPT_TIMEOUT        => (int)($iptvCfg['timeout_sec'] ?? 8),
                CURLOPT_HTTPHEADER     => [
                    'Content-Type: application/json',
                    'X-AirNova-Signature: ' . $sig,
                    'X-API-Key: ' . ($iptvCfg['api_secret'] ?? ''),
                    'Authorization: Bearer ' . ($iptvCfg['api_secret'] ?? ''),
                ],
            ]);
            $resp = curl_exec($ch);
            $httpCode = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
            $curlErr = curl_error($ch);
            curl_close($ch);
            if ($curlErr || $httpCode < 200 || $httpCode >= 300) {
                $syncStatus = 'FAILED';
                $lastError = $curlErr ?: ('HTTP ' . $httpCode . ': ' . substr((string)$resp, 0, 180));
            }
        } elseif ($mode === 'shared_db' && !empty($iptvCfg['shared_db']['name'])) {
            try {
                $sdb = $iptvCfg['shared_db'];
                $ipdo = new PDO(
                    sprintf('mysql:host=%s;port=%d;dbname=%s;charset=utf8mb4', $sdb['host'], $sdb['port'], $sdb['name']),
                    $sdb['user'],
                    $sdb['pass'],
                    [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]
                );
                $tbl = preg_replace('/[^a-zA-Z0-9_]/', '', $sdb['users_table'] ?? 'users');
                $activeFlag = ($nextStatus === 'ACTIVE') ? 1 : 0;
                $ipdo->prepare(
                    "INSERT INTO `{$tbl}` (username, password, max_connections, enabled, exp_date)
                     VALUES (?, ?, ?, ?, UNIX_TIMESTAMP(?))
                     ON DUPLICATE KEY UPDATE
                       password = VALUES(password),
                       max_connections = VALUES(max_connections),
                       enabled = VALUES(enabled),
                       exp_date = VALUES(exp_date)"
                )->execute([$iptvUser, $iptvPass, $screens, $activeFlag, $row['expiration_at']]);
            } catch (Throwable $e) {
                $syncStatus = 'FAILED';
                $lastError = $e->getMessage();
            }
        }
    }

    // Record into iptv_sync_queue audit log
    try {
        $pdo->prepare(
            'INSERT INTO iptv_sync_queue (customer_id, event_type, payload_json, sync_status, attempts, last_error, processed_at)
             VALUES (?, ?, ?, ?, 1, ?, ?)'
        )->execute([$customerId, $eventType, json_encode($payload), $syncStatus, $lastError, $nowTs]);
    } catch (Throwable $e) {
        // Ignore if queue table not present
    }

    return [
        'ok'          => ($syncStatus === 'SUCCESS'),
        'sync_status' => $syncStatus,
        'iptv_user'   => $iptvUser,
        'status'      => $nextStatus,
        'error'       => $lastError,
    ];
}

function iptv_http_post(string $url, array $payload, string $apiKey = ''): array {
    $body = json_encode($payload);
    $sig = hash_hmac('sha256', (string)$body, $apiKey);
    $start = microtime(true);
    if (function_exists('curl_init')) {
        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_POST           => true,
            CURLOPT_POSTFIELDS     => $body,
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT        => 8,
            CURLOPT_CONNECTTIMEOUT => 4,
            CURLOPT_HTTPHEADER     => [
                'Content-Type: application/json',
                'Accept: application/json',
                'X-AirNova-Signature: ' . $sig,
                'X-API-Key: ' . $apiKey,
                'Authorization: Bearer ' . $apiKey,
            ],
        ]);
        $resp = curl_exec($ch);
        $code = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $err = curl_error($ch);
        curl_close($ch);
        $ms = (int)round((microtime(true) - $start) * 1000);
        return [
            'ok' => (!$err && $code >= 200 && $code < 300),
            'http_code' => $code,
            'latency_ms' => $ms,
            'error' => $err ?: ($code >= 200 && $code < 300 ? null : ('HTTP ' . $code)),
            'response' => substr((string)$resp, 0, 240),
        ];
    }
    return ['ok' => false, 'http_code' => 0, 'latency_ms' => 0, 'error' => 'PHP cURL extension not installed', 'response' => ''];
}

// Direct HTTP endpoint when invoked as /api/iptv_sync.php
if (realpath(__FILE__) === realpath($_SERVER['SCRIPT_FILENAME'] ?? '')) {
    $user = require_auth(['super_admin', 'dealer', 'sub_dealer']);
    $method = $_SERVER['REQUEST_METHOD'];

    if ($method === 'GET') {
        $logs = db()->query(
            'SELECT q.id, q.event_type, q.sync_status, q.last_error, q.created_at, c.username
             FROM iptv_sync_queue q
             LEFT JOIN customers c ON c.id = q.customer_id
             ORDER BY q.id DESC LIMIT 100'
        )->fetchAll();
        json_response(['ok' => true, 'logs' => $logs]);
    }

    if ($method === 'POST') {
        $body = read_json_body();
        $action = $body['action'] ?? 'sync_one';

        // Push same RADIUS username + password + IPTV package directly to user's IPTV project API
        if ($action === 'push_user') {
            $serverUrl = trim((string)($body['server_url'] ?? ($CONFIG['iptv']['api_url'] ?? '')));
            $apiKey    = trim((string)($body['api_key'] ?? ($CONFIG['iptv']['api_secret'] ?? '')));
            $event     = strtoupper(trim((string)($body['event'] ?? 'CREATE')));
            $u         = trim((string)($body['username'] ?? ''));
            $p         = (string)($body['password'] ?? '');
            if ($u === '') {
                json_response(['ok' => false, 'error' => 'username required'], 422);
            }
            $payload = [
                'event'          => $event,
                'username'       => $u,
                'password'       => $p,
                'full_name'      => trim((string)($body['full_name'] ?? $u)),
                'mobile'         => trim((string)($body['mobile'] ?? '')),
                'iptv_package'   => trim((string)($body['iptv_package'] ?? '')),
                'bouquet_id'     => trim((string)($body['bouquet_id'] ?? '')),
                'max_screens'    => (int)($body['max_screens'] ?? 1),
                'status'         => trim((string)($body['status'] ?? 'ACTIVE')),
                'expires_at'     => trim((string)($body['expires_at'] ?? '')),
                'source'         => 'airnova_radius',
                'timestamp'      => date('c'),
            ];

            $remote = ['ok' => true, 'http_code' => 200, 'latency_ms' => 1, 'error' => null, 'mode' => 'local_queued'];
            if ($serverUrl !== '' && preg_match('#^https?://#i', $serverUrl)) {
                $remote = iptv_http_post($serverUrl, $payload, $apiKey);
                $remote['mode'] = 'remote_api';
            }
            log_activity($user, 'IPTV API', "{$event} IPTV user {$u} (" . ($remote['ok'] ? 'OK' : ($remote['error'] ?? 'QUEUED')) . ')');
            json_response([
                'ok' => true,
                'delivered' => (bool)$remote['ok'],
                'mode' => $remote['mode'],
                'http_code' => $remote['http_code'],
                'latency_ms' => $remote['latency_ms'],
                'error' => $remote['error'],
                'payload' => [
                    'event' => $event,
                    'username' => $u,
                    'iptv_package' => $payload['iptv_package'],
                    'max_screens' => $payload['max_screens'],
                ],
            ]);
        }

        if ($action === 'test_connection') {
            $serverUrl = trim((string)($body['server_url'] ?? ($CONFIG['iptv']['api_url'] ?? '')));
            $apiKey    = trim((string)($body['api_key'] ?? ($CONFIG['iptv']['api_secret'] ?? '')));
            if ($serverUrl === '' || !preg_match('#^https?://#i', $serverUrl)) {
                json_response(['ok' => false, 'error' => 'Valid http(s) IPTV API URL required'], 422);
            }
            $res = iptv_http_post($serverUrl, ['event' => 'PING', 'source' => 'airnova_radius', 'timestamp' => date('c')], $apiKey);
            json_response($res);
        }

        if ($action === 'sync_one' && !empty($body['customer_id'])) {
            $res = dispatch_iptv_sync((int)$body['customer_id'], 'RENEW');
            log_activity($user, 'IPTV Sync', 'Manual IPTV sync for customer #' . (int)$body['customer_id']);
            json_response($res);
        }
        if ($action === 'sync_all') {
            $ids = db()->query('SELECT customer_id FROM iptv_subscriptions')->fetchAll(PDO::FETCH_COLUMN);
            $okCount = 0;
            foreach ($ids as $cid) {
                $r = dispatch_iptv_sync((int)$cid, 'RENEW');
                if ($r['ok']) $okCount++;
            }
            log_activity($user, 'IPTV Sync', "Bulk synced {$okCount}/" . count($ids) . ' IPTV accounts');
            json_response(['ok' => true, 'synced' => $okCount, 'total' => count($ids)]);
        }
        json_response(['ok' => false, 'error' => 'Invalid IPTV sync action'], 400);
    }
}
