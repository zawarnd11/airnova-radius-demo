<?php
// AirNova ISP — Ubuntu Cron Job:
// 1. Auto-Expire overdue ACTIVE customers -> EXPIRED
// 2. Auto-Disable EXPIRED customers exactly 3 days (72h) after expiry -> DISABLED
// 3. Pending (REGISTERED) customers are NEVER touched and stay strictly in Pending.
// Crontab: */5 * * * * /usr/bin/php /var/www/airnova-radius/cron/auto_expire.php >> /var/log/airnova_cron.log 2>&1
declare(strict_types=1);
if (PHP_SAPI !== 'cli') {
    http_response_code(403);
    exit("CLI only\n");
}

require_once __DIR__ . '/../api/iptv_sync.php';

$pdo = db();
$driver = (string)$pdo->getAttribute(PDO::ATTR_DRIVER_NAME);
$nowExpr = $driver === 'sqlite' ? "datetime('now')" : "NOW()";
$threeDaysAgoExpr = $driver === 'sqlite' ? "datetime('now', '-3 days')" : "DATE_SUB(NOW(), INTERVAL 3 DAY)";

// Step 1: ACTIVE -> EXPIRED when expiration_at <= NOW()
$st = $pdo->query(
    "SELECT c.*, n.nasname, n.secret AS nas_secret, n.ports AS coa_port
     FROM customers c
     LEFT JOIN nas n ON n.id = c.nas_id
     WHERE c.profile_status = 'ACTIVE'
       AND c.scheduled_package_id IS NULL
       AND c.expiration_at IS NOT NULL
       AND c.expiration_at <= {$nowExpr}"
);

$expiredCount = 0;
foreach ($st->fetchAll() as $c) {
    $cid = (int)$c['id'];
    $pdo->prepare("UPDATE customers SET profile_status = 'EXPIRED' WHERE id = ?")->execute([$cid]);
    sync_freeradius_user($c['username'], $c['pppoe_password'], '', $c['expiration_at'], 'EXPIRED', $c['mac_address']);

    if (!empty($c['nasname'])) {
        send_radius_disconnect($c['username'], $c['nasname'], (string)$c['nas_secret'], (int)($c['coa_port'] ?: 3799));
    }

    dispatch_iptv_sync($cid, 'EXPIRE');
    log_activity(null, 'Auto-Expire Cron', "Expired {$c['username']} in RADIUS, sent CoA disconnect & suspended IPTV", $cid);
    $expiredCount++;
}

// Step 2: EXPIRED -> DISABLED exactly 3 days (72h) after expiration_at
$stDis = $pdo->query(
    "SELECT c.*, n.nasname, n.secret AS nas_secret, n.ports AS coa_port
     FROM customers c
     LEFT JOIN nas n ON n.id = c.nas_id
     WHERE c.profile_status = 'EXPIRED'
       AND c.expiration_at IS NOT NULL
       AND c.expiration_at <= {$threeDaysAgoExpr}"
);

$disabledCount = 0;
foreach ($stDis->fetchAll() as $c) {
    $cid = (int)$c['id'];
    $pdo->prepare("UPDATE customers SET profile_status = 'DISABLED' WHERE id = ?")->execute([$cid]);
    sync_freeradius_user($c['username'], $c['pppoe_password'], '', $c['expiration_at'], 'DISABLED', $c['mac_address']);

    if (!empty($c['nasname'])) {
        send_radius_disconnect($c['username'], $c['nasname'], (string)$c['nas_secret'], (int)($c['coa_port'] ?: 3799));
    }

    dispatch_iptv_sync($cid, 'DISABLE');
    log_activity(null, 'Auto-Disable Cron', "Auto-shifted {$c['username']} from EXPIRED to DISABLED (3 days after expiry)", $cid);
    $disabledCount++;
}

echo sprintf("[%s] auto_expire: %d expired, %d auto-disabled (3d post-expiry)\n", date('Y-m-d H:i:s'), $expiredCount, $disabledCount);
