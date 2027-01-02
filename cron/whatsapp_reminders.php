<?php
// AirNova ISP — Ubuntu Daily Cron Job: WhatsApp Expiry Reminders
// Sends customizable WhatsApp reminders 7 days, 3 days, 1 day before expiry & on Expiry Day.
// Pending (REGISTERED) customers are NEVER messaged for expiry.
// Crontab: 0 10 * * * www-data /usr/bin/php /var/www/airnova-radius/cron/whatsapp_reminders.php >> /var/log/airnova_wa_cron.log 2>&1
declare(strict_types=1);
if (PHP_SAPI !== 'cli') {
    http_response_code(403);
    exit("CLI only\n");
}

require_once __DIR__ . '/../api/bootstrap.php';

$pdo = db();
$gatewayUrl = rtrim(getenv('AIRNOVA_WA_GATEWAY') ?: 'http://127.0.0.1:3099', '/') . '/send';
$sessionId = getenv('AIRNOVA_WA_SESSION') ?: 'superadmin';

$templates = [
    7 => "السلام علیکم {name}، آپ کا انٹرنیٹ پیکج ({package}) 7 دن بعد ({expiry}) کو ایکسپائر ہو جائے گا۔ برائے مہربانی وقت پر رینیو کروا لیں۔ شکریہ! — AirNova ISP",
    3 => "یاد دہانی: محترم {name} ({username})، آپ کا انٹرنیٹ پیکج ({package}) صرف 3 دن بعد ({expiry}) کو ایکسپائر ہونے والا ہے۔ برائے مہربانی ریچارج کروائیں۔ — AirNova ISP",
    1 => "ضروری اطلاع: محترم {name} ({username})، آپ کا انٹرنیٹ پیکج کل ({expiry}) کو ایکسپائر ہو جائے گا! سروس بند ہونے سے بچنے کے لیے فوری رینیو کروائیں۔ — AirNova ISP",
    0 => "السلام علیکم {name} ({username})، آپ کا انٹرنیٹ پیکج آج ({expiry}) کو ایکسپائر ہو گیا ہے۔ انٹرنیٹ دوبارہ بحال کروانے کے لیے اپنے ڈیلر سے رابطہ کریں۔ — AirNova ISP",
];

// Load saved templates/config from system_kv if present
try {
    $row = $pdo->query("SELECT v FROM system_kv WHERE k = 'wa_automation' LIMIT 1")->fetch();
    if ($row && !empty($row['v'])) {
        $cfg = json_decode($row['v'], true);
        if (is_array($cfg)) {
            if (isset($cfg['enabled']) && !$cfg['enabled']) {
                echo "[" . date('Y-m-d H:i:s') . "] WhatsApp automation disabled.\n";
                exit(0);
            }
            if (!empty($cfg['gatewayUrl'])) $gatewayUrl = $cfg['gatewayUrl'];
            if (!empty($cfg['sessionId'])) $sessionId = $cfg['sessionId'];
            if (!empty($cfg['templates']['d7'])) $templates[7] = $cfg['templates']['d7'];
            if (!empty($cfg['templates']['d3'])) $templates[3] = $cfg['templates']['d3'];
            if (!empty($cfg['templates']['d1'])) $templates[1] = $cfg['templates']['d1'];
            if (!empty($cfg['templates']['expired'])) $templates[0] = $cfg['templates']['expired'];
        }
    }
} catch (Throwable $e) {
    // Table may not exist yet; proceed with defaults
}

$st = $pdo->query(
    "SELECT c.id, c.username, c.full_name, c.mobile, c.expiration_at, c.profile_status, p.profile_code AS pkg_code
     FROM customers c
     LEFT JOIN packages p ON p.id = c.package_id
     WHERE c.profile_status IN ('ACTIVE', 'EXPIRED')
       AND c.expiration_at IS NOT NULL
       AND c.mobile IS NOT NULL AND c.mobile <> ''"
);

$today = new DateTimeImmutable('today');
$sent = 0;

foreach ($st->fetchAll() as $c) {
    try {
        $exp = new DateTimeImmutable(substr((string)$c['expiration_at'], 0, 10));
    } catch (Throwable $e) {
        continue;
    }
    $diffDays = (int)$today->diff($exp)->format('%r%a');
    if (!in_array($diffDays, [7, 3, 1, 0], true)) continue;

    $ltr = static fn($v) => "\u{202A}\u{200E}" . trim((string)$v) . "\u{200E}\u{202C}";
    $rawPhone = !empty($cfg['supportPhone']) ? $cfg['supportPhone'] : '03009058945';
    $supportPhone = preg_replace('/[^\d+]+/', '', (string)$rawPhone) ?: '03009058945';
    $msg = str_replace(
        ['{name}', '{username}', '{package}', '{expiry}', '{brand}', '{support_phone}'],
        [$c['full_name'] ?: $c['username'], $ltr($c['username']), $ltr($c['pkg_code'] ?: 'Fiber Internet'), $ltr($c['expiration_at']), 'AirNova ISP', $ltr($supportPhone)],
        $templates[$diffDays]
    );

    $ch = curl_init($gatewayUrl);
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_POST => true,
        CURLOPT_TIMEOUT => 20,
        CURLOPT_HTTPHEADER => ['Content-Type: application/json'],
        CURLOPT_POSTFIELDS => json_encode([
            'sessionId' => $sessionId,
            'phone' => $c['mobile'],
            'message' => $msg,
        ]),
    ]);
    $res = curl_exec($ch);
    $code = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);

    if ($res !== false && $code >= 200 && $code < 300) {
        $sent++;
        log_activity(null, 'WhatsApp Reminder', "Sent {$diffDays}d expiry reminder to {$c['username']} ({$c['mobile']})", (int)$c['id']);
    }
}

echo sprintf("[%s] whatsapp_reminders sent %d message(s)\n", date('Y-m-d H:i:s'), $sent);
