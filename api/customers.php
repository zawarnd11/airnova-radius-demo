<?php
/**
 * AirNova ISP — Customers CRUD, Filtering, Bulk Activate/Inactivate & CSV Export
 */
declare(strict_types=1);
require_once __DIR__ . '/iptv_sync.php';

$user = require_auth(['super_admin', 'dealer', 'sub_dealer']);
$pdo = db();
$scopeIds = visible_reseller_ids($user);
$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    $reportType = $_GET['report_type'] ?? 'All Customers';
    $pkgCode    = $_GET['package'] ?? 'All';
    $search     = trim($_GET['q'] ?? '');

    $clauses = ['1=1'];
    $params = [];
    if ($scopeIds !== null) {
        $in = implode(',', array_fill(0, count($scopeIds), '?'));
        $clauses[] = "c.reseller_id IN ($in)";
        $params = array_merge($params, $scopeIds);
    }
    if ($reportType === 'Active') $clauses[] = "c.profile_status = 'ACTIVE'";
    elseif ($reportType === 'Expired') $clauses[] = "c.profile_status = 'EXPIRED'";
    elseif ($reportType === 'Registered') $clauses[] = "c.profile_status = 'REGISTERED'";
    elseif ($reportType === 'Disabled') $clauses[] = "c.profile_status = 'DISABLED'";
    elseif ($reportType === 'Online') $clauses[] = "EXISTS (SELECT 1 FROM radacct ra WHERE ra.username = c.username AND ra.acctstoptime IS NULL)";
    elseif ($reportType === 'Offline') $clauses[] = "NOT EXISTS (SELECT 1 FROM radacct ra WHERE ra.username = c.username AND ra.acctstoptime IS NULL)";
    elseif ($reportType === 'Expiring Soon') $clauses[] = "c.profile_status = 'ACTIVE' AND c.expiration_at BETWEEN NOW() AND DATE_ADD(NOW(), INTERVAL 3 DAY)";

    if ($pkgCode !== 'All' && $pkgCode !== '') {
        $clauses[] = 'p.profile_code = ?';
        $params[] = $pkgCode;
    }
    if ($search !== '') {
        $clauses[] = '(c.username LIKE ? OR c.full_name LIKE ? OR c.mobile LIKE ? OR c.cnic LIKE ?)';
        $like = '%' . $search . '%';
        array_push($params, $like, $like, $like, $like);
    }

    $sql = "
      SELECT c.*, p.profile_code AS package_code, sp.profile_code AS scheduled_package_code,
             r.business_name AS reseller_name, n.nasname AS nas_ip, n.shortname AS nas_name,
             s.iptv_username, s.bouquet_name AS iptv_plan, s.max_screens AS iptv_screens, s.status AS iptv_status,
             (SELECT framedipaddress FROM radacct ra WHERE ra.username = c.username AND ra.acctstoptime IS NULL ORDER BY radacctid DESC LIMIT 1) AS active_ip
      FROM customers c
      LEFT JOIN packages p ON p.id = c.package_id
      LEFT JOIN packages sp ON sp.id = c.scheduled_package_id
      LEFT JOIN resellers r ON r.id = c.reseller_id
      LEFT JOIN nas n ON n.id = c.nas_id
      LEFT JOIN iptv_subscriptions s ON s.customer_id = c.id
      WHERE " . implode(' AND ', $clauses) . "
      ORDER BY c.id DESC
      LIMIT 500
    ";
    $st = $pdo->prepare($sql);
    $st->execute($params);
    $rows = $st->fetchAll();

    if (($_GET['format'] ?? '') === 'csv') {
        header('Content-Type: text/csv; charset=utf-8');
        header('Content-Disposition: attachment; filename="airnova_customers.csv"');
        $out = fopen('php://output', 'w');
        fputcsv($out, ['Username','Name','Balance','Network','Status','Package','Expiry','IPTV','Address','City','Mobile','CNIC']);
        foreach ($rows as $r) {
            fputcsv($out, [
                $r['username'], $r['full_name'], $r['balance'],
                $r['active_ip'] ? 'Online' : 'Offline', $r['profile_status'],
                $r['package_code'] ?? '', $r['expiration_at'] ?? '', $r['iptv_status'] ?? 'NONE',
                $r['address'] ?? '', $r['city'] ?? '', $r['mobile'], $r['cnic'] ?? ''
            ]);
        }
        fclose($out);
        exit;
    }

    json_response(['ok' => true, 'customers' => $rows]);
}

if ($method === 'POST') {
    $body = read_json_body();
    $action = $body['action'] ?? 'create';

    if ($action === 'create') {
        $username = trim($body['username'] ?? '');
        $password = trim($body['password'] ?? '');
        $fullName = trim($body['full_name'] ?? '');
        $mobile   = trim($body['mobile'] ?? '');
        if (!$username || !$password || !$fullName || !$mobile) {
            json_response(['ok' => false, 'error' => 'username, password, full_name, and mobile are required'], 422);
        }

        $resellerId = (int)($body['reseller_id'] ?? $user['id']);
        $nasId = !empty($body['nas_id']) ? (int)$body['nas_id'] : null;

        $st = $pdo->prepare(
            'INSERT INTO customers (reseller_id, username, pppoe_password, full_name, cnic, mobile, email, address, city, nas_id, profile_status)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, "REGISTERED")'
        );
        $st->execute([
            $resellerId, $username, $password, $fullName,
            trim($body['cnic'] ?? ''), $mobile, trim($body['email'] ?? ''),
            trim($body['address'] ?? ''), trim($body['city'] ?? ''), $nasId,
        ]);
        $cid = (int)$pdo->lastInsertId();
        sync_freeradius_user($username, $password, '', null, 'REGISTERED');
        log_activity($user, 'Customer', "Created customer {$username}", $cid);
        json_response(['ok' => true, 'customer_id' => $cid], 201);
    }

    if ($action === 'bulk_status') {
        $ids = array_map('intval', (array)($body['ids'] ?? []));
        $status = ($body['status'] ?? '') === 'ACTIVE' ? 'ACTIVE' : 'DISABLED';
        if (!$ids) json_response(['ok' => false, 'error' => 'No customer IDs provided'], 422);

        $updated = 0;
        foreach ($ids as $cid) {
            $st = $pdo->prepare('SELECT c.*, p.profile_code, n.nasname, n.secret, n.ports FROM customers c LEFT JOIN packages p ON p.id=c.package_id LEFT JOIN nas n ON n.id=c.nas_id WHERE c.id=?');
            $st->execute([$cid]);
            $c = $st->fetch();
            if (!$c) continue;
            if ($scopeIds !== null && !in_array((int)$c['reseller_id'], $scopeIds, true)) continue;

            $pdo->prepare('UPDATE customers SET profile_status = ? WHERE id = ?')->execute([$status, $cid]);
            sync_freeradius_user($c['username'], $c['pppoe_password'], (string)$c['profile_code'], $c['expiration_at'], $status, $c['mac_address']);
            if ($status === 'DISABLED' && !empty($c['nasname'])) {
                send_radius_disconnect($c['username'], $c['nasname'], (string)$c['secret'], (int)($c['ports'] ?: 3799));
            }
            dispatch_iptv_sync($cid, $status === 'ACTIVE' ? 'RENEW' : 'DISABLE');
            $updated++;
        }
        log_activity($user, 'Bulk Operations', "Bulk updated {$updated} customers to {$status}");
        json_response(['ok' => true, 'updated' => $updated]);
    }

    if ($action === 'change_password') {
        $cid = (int)($body['customer_id'] ?? 0);
        $newPass = trim($body['password'] ?? '');
        $syncIptv = !empty($body['sync_iptv']);
        if (!$cid || strlen($newPass) < 4) json_response(['ok' => false, 'error' => 'Password must be at least 4 characters'], 422);

        $st = $pdo->prepare('SELECT c.*, p.profile_code FROM customers c LEFT JOIN packages p ON p.id=c.package_id WHERE c.id=?');
        $st->execute([$cid]);
        $c = $st->fetch();
        if (!$c) json_response(['ok' => false, 'error' => 'Customer not found'], 404);

        $pdo->prepare('UPDATE customers SET pppoe_password = ? WHERE id = ?')->execute([$newPass, $cid]);
        sync_freeradius_user($c['username'], $newPass, (string)$c['profile_code'], $c['expiration_at'], $c['profile_status'], $c['mac_address']);
        if ($syncIptv) dispatch_iptv_sync($cid, 'PASS_SYNC', ['password' => $newPass]);
        log_activity($user, 'Customer', "Updated password for {$c['username']}", $cid);
        json_response(['ok' => true]);
    }

    json_response(['ok' => false, 'error' => 'Unsupported action'], 400);
}
