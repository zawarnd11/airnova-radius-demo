<?php
/**
 * AirNova ISP — FreeRADIUS Diagnostics & Control (Clear MAC, CoA Disconnect, Invalid Logins, Live Sessions, Distribution)
 */
declare(strict_types=1);
require_once __DIR__ . '/bootstrap.php';

$user = require_auth(['super_admin', 'dealer', 'sub_dealer']);
$pdo = db();
$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    $type = $_GET['type'] ?? 'online';

    if ($type === 'invalid_logins') {
        $rows = $pdo->query("SELECT id, username, nasipaddress, callingstationid, reply, reason, authdate FROM radpostauth WHERE reply = 'Access-Reject' ORDER BY id DESC LIMIT 200")->fetchAll();
        json_response(['ok' => true, 'invalid_logins' => $rows]);
    }

    if ($type === 'connections') {
        $rows = $pdo->query(
            "SELECT ra.username, c.full_name, p.profile_code, ra.nasipaddress, ra.framedipaddress,
                    ra.callingstationid AS mac, ra.acctstarttime, ra.acctinputoctets, ra.acctoutputoctets
             FROM radacct ra
             LEFT JOIN customers c ON c.username = ra.username
             LEFT JOIN packages p ON p.id = c.package_id
             WHERE ra.acctstoptime IS NULL
             ORDER BY ra.acctstarttime DESC LIMIT 300"
        )->fetchAll();
        json_response(['ok' => true, 'connections' => $rows]);
    }

    if ($type === 'distribution') {
        $rows = $pdo->query(
            "SELECT p.profile_code, p.title, p.iptv_bouquet_name,
                    COUNT(c.id) AS total_users,
                    SUM(c.profile_status = 'ACTIVE') AS active_users,
                    SUM(c.profile_status = 'EXPIRED') AS expired_users,
                    SUM(CASE WHEN c.profile_status = 'ACTIVE' THEN p.customer_rate ELSE 0 END) AS est_revenue
             FROM packages p
             LEFT JOIN customers c ON c.package_id = p.id
             GROUP BY p.id
             ORDER BY total_users DESC"
        )->fetchAll();
        json_response(['ok' => true, 'distribution' => $rows]);
    }

    json_response(['ok' => false, 'error' => 'Invalid query type'], 400);
}

if ($method === 'POST') {
    $body = read_json_body();
    $action = $body['action'] ?? '';
    $cid = (int)($body['customer_id'] ?? 0);

    $st = $pdo->prepare('SELECT c.*, p.profile_code, n.nasname, n.secret AS nas_secret, n.ports AS coa_port FROM customers c LEFT JOIN packages p ON p.id=c.package_id LEFT JOIN nas n ON n.id=c.nas_id WHERE c.id=?');
    $st->execute([$cid]);
    $c = $st->fetch();
    if (!$c) json_response(['ok' => false, 'error' => 'Customer not found'], 404);

    if ($action === 'clear_mac') {
        $pdo->prepare('UPDATE customers SET mac_address = NULL WHERE id = ?')->execute([$cid]);
        $pdo->prepare("DELETE FROM radcheck WHERE username = ? AND attribute = 'Calling-Station-Id'")->execute([$c['username']]);
        log_activity($user, 'RADIUS', "Cleared MAC binding for {$c['username']}", $cid);
        json_response(['ok' => true, 'message' => 'MAC cleared']);
    }

    if ($action === 'disconnect') {
        if (empty($c['nasname'])) json_response(['ok' => false, 'error' => 'Customer has no assigned NAS'], 400);
        $res = send_radius_disconnect($c['username'], $c['nasname'], (string)$c['nas_secret'], (int)($c['coa_port'] ?: 3799));
        log_activity($user, 'RADIUS CoA', "Disconnect CoA sent for {$c['username']} on {$c['nasname']}", $cid);
        json_response(['ok' => true, 'coa' => $res]);
    }

    json_response(['ok' => false, 'error' => 'Unknown RADIUS action'], 400);
}
