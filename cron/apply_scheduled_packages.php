<?php
// AirNova ISP — Ubuntu Cron Job: Apply "Next Billing Date" Scheduled Package Changes
// Crontab: */15 * * * * /usr/bin/php /var/www/airnova-radius/cron/apply_scheduled_packages.php >> /var/log/airnova_cron.log 2>&1
declare(strict_types=1);
if (PHP_SAPI !== 'cli') {
    http_response_code(403);
    exit("CLI only\n");
}

require_once __DIR__ . '/../api/iptv_sync.php';

$pdo = db();
$rows = $pdo->query(
    "SELECT c.*, p.id AS new_pkg_id, p.profile_code AS new_pkg_code, p.validity_days,
            p.dealer_rate, p.customer_rate, p.iptv_bundled,
            n.nasname, n.secret AS nas_secret, n.ports AS coa_port
     FROM customers c
     INNER JOIN packages p ON p.id = c.scheduled_package_id
     LEFT JOIN nas n ON n.id = c.nas_id
     WHERE c.scheduled_package_id IS NOT NULL
       AND c.expiration_at IS NOT NULL
       AND c.expiration_at <= NOW()"
)->fetchAll();

$applied = 0;
foreach ($rows as $c) {
    $cid = (int)$c['id'];
    $pdo->beginTransaction();
    try {
        $rst = $pdo->prepare('SELECT * FROM resellers WHERE id = ? FOR UPDATE');
        $rst->execute([(int)$c['reseller_id']]);
        $reseller = $rst->fetch();
        $cost = (float)$c['dealer_rate'];

        if (!$reseller || ($reseller['role'] !== 'super_admin' && ((float)$reseller['wallet_balance'] + (float)$reseller['credit_limit']) < $cost)) {
            $pdo->rollBack();
            log_activity(null, 'Scheduled Package', "Skipped {$c['username']} -> {$c['new_pkg_code']} (insufficient reseller balance)", $cid);
            continue;
        }

        if ($reseller['role'] !== 'super_admin') {
            $newWallet = (float)$reseller['wallet_balance'] - $cost;
            $pdo->prepare('UPDATE resellers SET wallet_balance = ? WHERE id = ?')->execute([$newWallet, $reseller['id']]);
            $pdo->prepare('INSERT INTO reseller_wallet_ledger (reseller_id, txn_type, category, ref_code, description, amount, balance_after) VALUES (?, "DEBIT", "Scheduled Package", ?, ?, ?, ?)')
                ->execute([$reseller['id'], 'SCH-' . random_int(10000, 99999), "Auto-switched {$c['username']} -> {$c['new_pkg_code']}", $cost, $newWallet]);
        }

        $expYmd = date('Y-m-d', strtotime('+' . (int)$c['validity_days'] . ' days'));
        $newExp = build_expiry_datetime($expYmd, (string)($c['expiry_slot'] ?: 'Afternoon'));
        $newBal = (float)$c['balance'] - (float)$c['customer_rate'];

        $pdo->prepare('INSERT INTO customer_ledger (customer_id, description, debit, credit, balance_after, payment_method) VALUES (?, ?, ?, 0, ?, "System")')
            ->execute([$cid, "Scheduled Package Switch ({$c['new_pkg_code']})", (float)$c['customer_rate'], $newBal]);

        $pdo->prepare(
            'UPDATE customers
             SET package_id = ?, scheduled_package_id = NULL, profile_status = "ACTIVE",
                 balance = ?, expiration_at = ?, last_renewed_at = NOW()
             WHERE id = ?'
        )->execute([(int)$c['new_pkg_id'], $newBal, $newExp, $cid]);

        sync_freeradius_user($c['username'], $c['pppoe_password'], $c['new_pkg_code'], $newExp, 'ACTIVE', $c['mac_address']);
        $pdo->commit();

        if (!empty($c['nasname'])) {
            send_radius_disconnect($c['username'], $c['nasname'], (string)$c['nas_secret'], (int)($c['coa_port'] ?: 3799));
        }
        dispatch_iptv_sync($cid, 'PKG_CHANGE');
        log_activity(null, 'Scheduled Package', "Applied scheduled package {$c['new_pkg_code']} for {$c['username']} till {$newExp}", $cid);
        $applied++;
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) $pdo->rollBack();
    }
}

echo sprintf("[%s] apply_scheduled_packages applied %d change(s)\n", date('Y-m-d H:i:s'), $applied);
