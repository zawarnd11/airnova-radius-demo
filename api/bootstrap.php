<?php
/**
 * AirNova ISP — Core PHP Bootstrap (PDO DB, Auth/RBAC, FreeRADIUS & Audit Helpers)
 */
declare(strict_types=1);

if (session_status() === PHP_SESSION_NONE) {
    session_set_cookie_params([
        'httponly' => true,
        'samesite' => 'Lax',
        'secure'   => (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off'),
    ]);
    session_start();
}

$hasProdEnv = file_exists(__DIR__ . '/../config/env.php');
$envFile = $hasProdEnv ? (__DIR__ . '/../config/env.php') : (__DIR__ . '/../config/env.example.php');
$CONFIG = require $envFile;
if (!$hasProdEnv) {
    $CONFIG['db']['driver'] = 'sqlite';
    $CONFIG['db']['sqlite_path'] = __DIR__ . '/../database/airnova_pc.sqlite';
}
date_default_timezone_set($CONFIG['timezone'] ?? 'Asia/Karachi');

function db(): PDO {
    static $pdo = null;
    global $CONFIG;
    if ($pdo === null) {
        $d = $CONFIG['db'];
        $driver = $d['driver'] ?? 'mysql';
        if ($driver === 'sqlite') {
            $path = $d['sqlite_path'] ?? (__DIR__ . '/../database/airnova_pc.sqlite');
            $dir = dirname($path);
            if (!is_dir($dir)) mkdir($dir, 0775, true);
            $pdo = new PDO('sqlite:' . $path, null, null, [
                PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            ]);
            require_once __DIR__ . '/../database/init_sqlite.php';
            init_sqlite_schema($pdo);
        } else {
            $dsn = sprintf('mysql:host=%s;port=%d;dbname=%s;charset=utf8mb4', $d['host'], $d['port'], $d['name']);
            $pdo = new PDO($dsn, $d['user'], $d['pass'], [
                PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES   => false,
            ]);
        }
    }
    return $pdo;
}

function json_response(array $data, int $code = 200): void {
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

function read_json_body(): array {
    $raw = file_get_contents('php://input');
    if (!$raw) return $_POST;
    $decoded = json_decode($raw, true);
    return is_array($decoded) ? $decoded : $_POST;
}

function current_user(): ?array {
    if (empty($_SESSION['reseller_id'])) return null;
    static $cached = null;
    if ($cached === null) {
        $st = db()->prepare('SELECT id, parent_id, role, username, business_name, contact_name, phone, area, city, wallet_balance, credit_limit, margin_percent, is_active FROM resellers WHERE id = ? LIMIT 1');
        $st->execute([$_SESSION['reseller_id']]);
        $row = $st->fetch();
        if (!$row || !(int)$row['is_active']) return null;
        $cached = $row;
    }
    return $cached;
}

function require_auth(?array $allowedRoles = null): array {
    $u = current_user();
    if (!$u) {
        json_response(['ok' => false, 'error' => 'Unauthorized — please sign in'], 401);
    }
    if ($allowedRoles !== null && !in_array($u['role'], $allowedRoles, true)) {
        json_response(['ok' => false, 'error' => 'Forbidden for your role (' . $u['role'] . ')'], 403);
    }
    return $u;
}

/**
 * Returns reseller IDs visible to the logged-in user (3-tier RBAC scoping):
 * - super_admin -> null (all resellers)
 * - dealer      -> [dealer_id, ...child sub_dealer_ids]
 * - sub_dealer  -> [sub_dealer_id]
 */
function visible_reseller_ids(array $user): ?array {
    if ($user['role'] === 'super_admin') return null;
    if ($user['role'] === 'sub_dealer') return [(int)$user['id']];
    $st = db()->prepare('SELECT id FROM resellers WHERE parent_id = ?');
    $st->execute([$user['id']]);
    $ids = array_map('intval', array_column($st->fetchAll(), 'id'));
    $ids[] = (int)$user['id'];
    return array_values(array_unique($ids));
}

function log_activity(?array $actor, string $module, string $action, ?int $customerId = null): void {
    $st = db()->prepare('INSERT INTO activity_logs (actor_reseller_id, actor_name, customer_id, module, action, ip_address) VALUES (?, ?, ?, ?, ?, ?)');
    $st->execute([
        $actor ? (int)$actor['id'] : null,
        $actor ? ($actor['business_name'] ?: $actor['username']) : 'System Cron',
        $customerId,
        $module,
        $action,
        $_SERVER['REMOTE_ADDR'] ?? '127.0.0.1',
    ]);
}

/**
 * Syncs a customer's credentials, package group, MAC & expiry into FreeRADIUS 3.x SQL tables.
 */
function sync_freeradius_user(string $username, string $password, string $profileCode, ?string $expirationAt, string $status, ?string $mac = null): void {
    $pdo = db();

    // Clear existing check/group records for clean upsert
    $pdo->prepare('DELETE FROM radcheck WHERE username = ?')->execute([$username]);
    $pdo->prepare('DELETE FROM radusergroup WHERE username = ?')->execute([$username]);

    if ($status !== 'ACTIVE') {
        // Reject login if EXPIRED / DISABLED / REGISTERED
        $pdo->prepare("INSERT INTO radcheck (username, attribute, op, value) VALUES (?, 'Auth-Type', ':=', 'Reject')")
            ->execute([$username]);
        return;
    }

    // 1. Cleartext-Password
    $pdo->prepare("INSERT INTO radcheck (username, attribute, op, value) VALUES (?, 'Cleartext-Password', ':=', ?)")
        ->execute([$username, $password]);

    // 2. Simultaneous-Use := 1
    $pdo->prepare("INSERT INTO radcheck (username, attribute, op, value) VALUES (?, 'Simultaneous-Use', ':=', '1')")
        ->execute([$username]);

    // 3. Expiration attribute (FreeRADIUS format: "24 Jan 2027 12:00:00")
    if ($expirationAt) {
        $radExp = date('d M Y H:i:s', strtotime($expirationAt));
        $pdo->prepare("INSERT INTO radcheck (username, attribute, op, value) VALUES (?, 'Expiration', ':=', ?)")
            ->execute([$username, $radExp]);
    }

    // 4. Optional MAC Binding (Calling-Station-Id)
    if ($mac && $mac !== 'Not Bound') {
        $pdo->prepare("INSERT INTO radcheck (username, attribute, op, value) VALUES (?, 'Calling-Station-Id', '==', ?)")
            ->execute([$username, $mac]);
    }

    // 5. Assign bandwidth package profile
    if ($profileCode) {
        $pdo->prepare('INSERT INTO radusergroup (username, groupname, priority) VALUES (?, ?, 1)')
            ->execute([$username, $profileCode]);
    }
}

/**
 * Sends RADIUS Packet-of-Disconnect (PoD / CoA) to MikroTik/Huawei NAS via radclient.
 */
function send_radius_disconnect(string $username, string $nasIp, string $nasSecret, int $coaPort = 3799): array {
    global $CONFIG;
    $bin = $CONFIG['radius']['radclient_bin'] ?? '/usr/bin/radclient';
    if (!is_executable($bin)) {
        return ['sent' => false, 'detail' => 'radclient not installed yet (runs on Ubuntu production server)'];
    }
    $payload = sprintf("User-Name = \"%s\"\n", str_replace('"', '', $username));
    $cmd = sprintf('%s -x %s:%d disconnect %s 2>&1', escapeshellcmd($bin), escapeshellarg($nasIp), $coaPort, escapeshellarg($nasSecret));
    $desc = [0 => ['pipe', 'r'], 1 => ['pipe', 'w'], 2 => ['pipe', 'w']];
    $proc = proc_open($cmd, $desc, $pipes);
    if (!is_resource($proc)) {
        return ['sent' => false, 'detail' => 'Failed to invoke radclient'];
    }
    fwrite($pipes[0], $payload);
    fclose($pipes[0]);
    $out = stream_get_contents($pipes[1]);
    fclose($pipes[1]);
    fclose($pipes[2]);
    $code = proc_close($proc);
    return ['sent' => ($code === 0), 'exit_code' => $code, 'output' => trim($out)];
}

/**
 * Computes exact expiration DATETIME from slot ('Morning'|'Afternoon'|'Evening'|'Midnight').
 */
function build_expiry_datetime(string $dateYmd, string $slot = 'Afternoon'): string {
    $map = [
        'Morning'   => '09:00:00',
        'Afternoon' => '12:00:00',
        'Evening'   => '18:00:00',
        'Midnight'  => '00:00:00',
    ];
    return $dateYmd . ' ' . ($map[$slot] ?? '12:00:00');
}
