<?php
/**
 * AirNova ISP — Customer Recharge (RS.) + Wallet Deduction + FreeRADIUS + IPTV Sync
 */
declare(strict_types=1);
require_once __DIR__ . '/iptv_sync.php';

$user = require_auth(['super_admin', 'dealer', 'sub_dealer']);
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    json_response(['ok' => false, 'error' => 'POST required'], 405);
}

$body = read_json_body();
$customerId = (int)($body['customer_id'] ?? 0);
$packageCode = trim($body['package_code'] ?? '');
$cashPaid = max(0.0, (float)($body['cash_paid'] ?? 0));
$payMethod = $body['payment_method'] ?? 'Cash';
$expirySlot = $body['expiry_slot'] ?? 'Afternoon';
$syncIptv = array_key_exists('sync_iptv', $body) ? (bool)$body['sync_iptv'] : true;

$pdo = db();
$pdo->beginTransaction();

try {
    $st = $pdo->prepare('SELECT * FROM customers WHERE id = ? FOR UPDATE');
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
    if (!$pkg) throw new RuntimeException('Invalid package');

    // Lock reseller wallet row
    $rst = $pdo->prepare('SELECT * FROM resellers WHERE id = ? FOR UPDATE');
    $rst->execute([$user['id']]);
    $actor = $rst->fetch();

    $wholesaleCost = (float)$pkg['dealer_rate'];
    if ($actor['role'] !== 'super_admin' && ((float)$actor['wallet_balance'] + (float)$actor['credit_limit']) < $wholesaleCost) {
        throw new RuntimeException('Insufficient wallet balance (need Rs. ' . number_format($wholesaleCost, 0) . ')');
    }

    $newWallet = (float)$actor['wallet_balance'] - $wholesaleCost;
    if ($actor['role'] !== 'super_admin') {
        $pdo->prepare('UPDATE resellers SET wallet_balance = ? WHERE id = ?')->execute([$newWallet, $actor['id']]);
        $pdo->prepare(
            'INSERT INTO reseller_wallet_ledger (reseller_id, txn_type, category, ref_code, description, amount, balance_after)
             VALUES (?, "DEBIT", "Package Renewal", ?, ?, ?, ?)'
        )->execute([
            $actor['id'],
            'REN-' . random_int(10000, 99999),
            "Renewed {$cust['username']} ({$pkg['profile_code']})",
            $wholesaleCost,
            $newWallet,
        ]);
    }

    $expDateYmd = date('Y-m-d', strtotime('+' . (int)$pkg['validity_days'] . ' days'));
    $expirationAt = build_expiry_datetime($expDateYmd, $expirySlot);

    $custRate = (float)$pkg['customer_rate'];
    $newCustBal = (float)$cust['balance'] - $custRate;

    $pdo->prepare(
        'INSERT INTO customer_ledger (customer_id, recorded_by, description, debit, credit, balance_after, payment_method)
         VALUES (?, ?, ?, ?, 0, ?, "System")'
    )->execute([$customerId, $actor['id'], "Monthly Recharge ({$pkg['profile_code']})", $custRate, $newCustBal]);

    if ($cashPaid > 0) {
        $newCustBal += $cashPaid;
        $pdo->prepare(
            'INSERT INTO customer_ledger (customer_id, recorded_by, description, debit, credit, balance_after, payment_method)
             VALUES (?, ?, ?, 0, ?, ?, ?)'
        )->execute([$customerId, $actor['id'], "{$payMethod} Payment Received", $cashPaid, $newCustBal, $payMethod]);
    }

    $pdo->prepare(
        'UPDATE customers
         SET package_id = ?, scheduled_package_id = NULL, profile_status = "ACTIVE",
             balance = ?, expiration_at = ?, expiry_slot = ?, last_renewed_at = NOW(), last_renewed_by = ?
         WHERE id = ?'
    )->execute([$pkg['id'], $newCustBal, $expirationAt, $expirySlot, $actor['id'], $customerId]);

    // Sync FreeRADIUS SQL
    sync_freeradius_user($cust['username'], $cust['pppoe_password'], $pkg['profile_code'], $expirationAt, 'ACTIVE', $cust['mac_address']);

    $pdo->commit();

    // Sync IPTV outside transaction so external HTTP latency never locks MySQL rows
    $iptvResult = null;
    if ($syncIptv && (int)$pkg['iptv_bundled'] === 1) {
        $iptvResult = dispatch_iptv_sync($customerId, 'RENEW');
    }

    log_activity($actor, 'Recharge', "Recharged {$cust['username']} on {$pkg['profile_code']} till {$expirationAt}", $customerId);

    json_response([
        'ok'             => true,
        'expiration_at'  => $expirationAt,
        'wallet_balance' => $newWallet,
        'customer_bal'   => $newCustBal,
        'iptv_sync'      => $iptvResult,
    ]);
} catch (Throwable $e) {
    if ($pdo->inTransaction()) $pdo->rollBack();
    json_response(['ok' => false, 'error' => $e->getMessage()], 400);
}
