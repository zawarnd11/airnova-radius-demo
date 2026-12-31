<?php
/**
 * AirNova ISP — Change Package API (Immediate Change | Next Billing Date | Custom Date)
 * Updates MySQL + FreeRADIUS radusergroup/Expiration + sends CoA Disconnect + syncs IPTV.
 */
declare(strict_types=1);
require_once __DIR__ . '/iptv_sync.php';

$user = require_auth(['super_admin', 'dealer', 'sub_dealer']);
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    json_response(['ok' => false, 'error' => 'POST required'], 405);
}

$body        = read_json_body();
$customerId  = (int)($body['customer_id'] ?? 0);
$packageCode = trim($body['package_code'] ?? '');
$action      = trim($body['action'] ?? '');       // 'Immediate Change' | 'Next Billing Date' | 'Custom Date'
$expirySlot  = trim($body['expiry_time'] ?? 'Afternoon');
$customDate  = trim($body['custom_date'] ?? '');

if (!$customerId || !$packageCode || !in_array($action, ['Immediate Change', 'Next Billing Date', 'Custom Date'], true)) {
    json_response(['ok' => false, 'error' => 'customer_id, package_code, and valid action are required'], 422);
}

$pdo = db();
$pdo->beginTransaction();

try {
    $st = $pdo->prepare('SELECT c.*, n.nasname, n.secret AS nas_secret, n.ports AS coa_port FROM customers c LEFT JOIN nas n ON n.id = c.nas_id WHERE c.id = ? FOR UPDATE');
    $st->execute([$customerId]);
    $cust = $st->fetch();
    if (!$cust) throw new RuntimeException('Customer not found');

    $scopeIds = visible_reseller_ids($user);
    if ($scopeIds !== null && !in_array((int)$cust['reseller_id'], $scopeIds, true)) {
        throw new RuntimeException('Customer outside your reseller scope');
    }

    $pst = $pdo->prepare('SELECT * FROM packages WHERE profile_code = ? AND is_active = 1 LIMIT 1');
    $pst->execute([$packageCode]);
    $pkg = $pst->fetch();
    if (!$pkg) throw new RuntimeException('Target package not found');

    // Case 1: Schedule for Next Billing Date (applied automatically by cron/apply_scheduled_packages.php)
    if ($action === 'Next Billing Date') {
        $pdo->prepare('UPDATE customers SET scheduled_package_id = ? WHERE id = ?')->execute([$pkg['id'], $customerId]);
        $pdo->commit();
        log_activity($user, 'Change Package', "Scheduled {$cust['username']} -> {$pkg['profile_code']} on Next Billing Date", $customerId);
        json_response(['ok' => true, 'mode' => 'scheduled', 'scheduled_package' => $pkg['profile_code']]);
    }

    // Case 2 & 3: Immediate Change or Custom Date
    if ($action === 'Custom Date') {
        if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $customDate)) {
            throw new RuntimeException('Valid YYYY-MM-DD custom_date is required');
        }
        $expirationAt = build_expiry_datetime($customDate, $expirySlot);
    } else {
        $ymd = date('Y-m-d', strtotime('+' . (int)$pkg['validity_days'] . ' days'));
        $expirationAt = build_expiry_datetime($ymd, $expirySlot);
    }

    $rst = $pdo->prepare('SELECT * FROM resellers WHERE id = ? FOR UPDATE');
    $rst->execute([$user['id']]);
    $actor = $rst->fetch();

    $cost = (float)$pkg['dealer_rate'];
    if ($actor['role'] !== 'super_admin' && ((float)$actor['wallet_balance'] + (float)$actor['credit_limit']) < $cost) {
        throw new RuntimeException('Insufficient wallet balance (need Rs. ' . number_format($cost, 0) . ')');
    }

    $newWallet = (float)$actor['wallet_balance'] - $cost;
    if ($actor['role'] !== 'super_admin') {
        $pdo->prepare('UPDATE resellers SET wallet_balance = ? WHERE id = ?')->execute([$newWallet, $actor['id']]);
        $pdo->prepare(
            'INSERT INTO reseller_wallet_ledger (reseller_id, txn_type, category, ref_code, description, amount, balance_after)
             VALUES (?, "DEBIT", "Change Package", ?, ?, ?, ?)'
        )->execute([$actor['id'], 'PKG-' . random_int(10000, 99999), "{$cust['username']} -> {$pkg['profile_code']} ({$action})", $cost, $newWallet]);
    }

    $newCustBal = (float)$cust['balance'] - (float)$pkg['customer_rate'];
    $pdo->prepare(
        'INSERT INTO customer_ledger (customer_id, recorded_by, description, debit, credit, balance_after, payment_method)
         VALUES (?, ?, ?, ?, 0, ?, "System")'
    )->execute([$customerId, $actor['id'], "Change Package -> {$pkg['profile_code']} ({$action})", (float)$pkg['customer_rate'], $newCustBal]);

    $pdo->prepare(
        'UPDATE customers
         SET package_id = ?, scheduled_package_id = NULL, profile_status = "ACTIVE",
             balance = ?, expiration_at = ?, expiry_slot = ?, last_renewed_at = NOW(), last_renewed_by = ?
         WHERE id = ?'
    )->execute([$pkg['id'], $newCustBal, $expirationAt, $expirySlot, $actor['id'], $customerId]);

    sync_freeradius_user($cust['username'], $cust['pppoe_password'], $pkg['profile_code'], $expirationAt, 'ACTIVE', $cust['mac_address']);
    $pdo->commit();

    // Disconnect active session so MikroTik/BNG applies new bandwidth profile immediately
    $coa = null;
    if (!empty($cust['nasname'])) {
        $coa = send_radius_disconnect($cust['username'], $cust['nasname'], (string)$cust['nas_secret'], (int)($cust['coa_port'] ?: 3799));
    }

    $iptv = dispatch_iptv_sync($customerId, 'PKG_CHANGE');
    log_activity($actor, 'Change Package', "Changed {$cust['username']} -> {$pkg['profile_code']} ({$action}, Expiry: {$expirationAt})", $customerId);

    json_response([
        'ok'            => true,
        'action'        => $action,
        'package'       => $pkg['profile_code'],
        'expiration_at' => $expirationAt,
        'coa'           => $coa,
        'iptv_sync'     => $iptv,
    ]);
} catch (Throwable $e) {
    if ($pdo->inTransaction()) $pdo->rollBack();
    json_response(['ok' => false, 'error' => $e->getMessage()], 400);
}
