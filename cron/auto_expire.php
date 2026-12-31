<?php
// AirNova ISP — Ubuntu Cron Job: Auto-Expire Overdue RADIUS + IPTV Customers
// Crontab: */5 * * * * /usr/bin/php /var/www/airnova-radius/cron/auto_expire.php >> /var/log/airnova_cron.log 2>&1
declare(strict_types=1);
if (PHP_SAPI !== 'cli') {
    http_response_code(403);
    exit("CLI only\n");
}

require_once __DIR__ . '/../api/iptv_sync.php';

$pdo = db();
$st = $pdo->query(
    "SELECT c.*, n.nasname, n.secret AS nas_secret, n.ports AS coa_port
     FROM customers c
     LEFT JOIN nas n ON n.id = c.nas_id
     WHERE c.profile_status = 'ACTIVE'
       AND c.scheduled_package_id IS NULL
       AND c.expiration_at IS NOT NULL
       AND c.expiration_at <= NOW()"
);

$rows = $st->fetchAll();
$count = 0;

foreach ($rows as $c) {
    $cid = (int)$c['id'];
    $pdo->prepare("UPDATE customers SET profile_status = 'EXPIRED' WHERE id = ?")->execute([$cid]);
    sync_freeradius_user($c['username'], $c['pppoe_password'], '', $c['expiration_at'], 'EXPIRED', $c['mac_address']);

    if (!empty($c['nasname'])) {
        send_radius_disconnect($c['username'], $c['nasname'], (string)$c['nas_secret'], (int)($c['coa_port'] ?: 3799));
    }

    dispatch_iptv_sync($cid, 'EXPIRE');
    log_activity(null, 'Auto-Expire Cron', "Expired {$c['username']} in RADIUS, sent CoA disconnect & suspended IPTV", $cid);
    $count++;
}

echo sprintf("[%s] auto_expire processed %d account(s)\n", date('Y-m-d H:i:s'), $count);
