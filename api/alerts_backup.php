<?php
/**
 * AirNova ISP — Fault Alerts (WhatsApp + Email) & Daily Email Backup API
 * Works on Windows PC (SQLite) & Ubuntu Production (MySQL + Cron).
 * CLI Cron usage:
 *   php /var/www/airnova/api/alerts_backup.php --daily-backup
 */

$isCli = (php_sapi_name() === 'cli');
if (!$isCli) {
    header('Content-Type: application/json; charset=utf-8');
}

require_once __DIR__ . '/bootstrap.php';

function ab_json($arr, $code = 200) {
    global $isCli;
    if ($isCli) {
        echo json_encode($arr, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE) . PHP_EOL;
        exit(0);
    }
    http_response_code($code);
    echo json_encode($arr, JSON_UNESCAPED_UNICODE);
    exit;
}

function ab_ensure_tables(PDO $pdo, $driver) {
    if ($driver === 'sqlite') {
        $pdo->exec("CREATE TABLE IF NOT EXISTS system_kv (
            k TEXT PRIMARY KEY,
            v TEXT NOT NULL,
            updated_at TEXT DEFAULT CURRENT_TIMESTAMP
        )");
        $pdo->exec("CREATE TABLE IF NOT EXISTS alert_logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            detail TEXT DEFAULT '',
            channel TEXT DEFAULT 'WhatsApp + Email',
            status TEXT DEFAULT 'Logged',
            ok INTEGER DEFAULT 1,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        )");
        $pdo->exec("CREATE TABLE IF NOT EXISTS backup_logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            filename TEXT NOT NULL,
            size_label TEXT DEFAULT '',
            email_to TEXT DEFAULT '',
            status TEXT DEFAULT 'Created',
            ok INTEGER DEFAULT 1,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        )");
    } else {
        $pdo->exec("CREATE TABLE IF NOT EXISTS system_kv (
            k VARCHAR(120) PRIMARY KEY,
            v LONGTEXT NOT NULL,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
        $pdo->exec("CREATE TABLE IF NOT EXISTS alert_logs (
            id INT AUTO_INCREMENT PRIMARY KEY,
            title VARCHAR(255) NOT NULL,
            detail TEXT,
            channel VARCHAR(64) DEFAULT 'WhatsApp + Email',
            status VARCHAR(120) DEFAULT 'Logged',
            ok TINYINT(1) DEFAULT 1,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
        $pdo->exec("CREATE TABLE IF NOT EXISTS backup_logs (
            id INT AUTO_INCREMENT PRIMARY KEY,
            filename VARCHAR(255) NOT NULL,
            size_label VARCHAR(64) DEFAULT '',
            email_to VARCHAR(255) DEFAULT '',
            status VARCHAR(120) DEFAULT 'Created',
            ok TINYINT(1) DEFAULT 1,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
    }
}

function ab_get_config(PDO $pdo) {
    $st = $pdo->prepare("SELECT v FROM system_kv WHERE k = 'alerts_backup_config' LIMIT 1");
    $st->execute();
    $row = $st->fetch(PDO::FETCH_ASSOC);
    if ($row && !empty($row['v'])) {
        $d = json_decode($row['v'], true);
        if (is_array($d)) return $d;
    }
    return [
        'waEnabled' => true,
        'emailEnabled' => true,
        'waNumbers' => '',
        'waGatewayUrl' => '',
        'waApiKey' => '',
        'alertEmails' => '',
        'fromEmail' => 'alerts@airnova.pk',
        'backupEnabled' => true,
        'backupTime' => '03:00',
        'backupEmail' => 'admin@airnova.pk'
    ];
}

function ab_save_config(PDO $pdo, $driver, array $cfg) {
    $json = json_encode($cfg, JSON_UNESCAPED_UNICODE);
    if ($driver === 'sqlite') {
        $st = $pdo->prepare("INSERT OR REPLACE INTO system_kv (k, v, updated_at) VALUES ('alerts_backup_config', ?, datetime('now'))");
        $st->execute([$json]);
    } else {
        $st = $pdo->prepare("INSERT INTO system_kv (k, v) VALUES ('alerts_backup_config', ?) ON DUPLICATE KEY UPDATE v = VALUES(v)");
        $st->execute([$json]);
    }
}

function ab_send_whatsapp($url, $apiKey, $numbersCsv, $message) {
    $url = trim((string)$url) ?: 'http://127.0.0.1:3099/send';
    $nums = array_filter(array_map('trim', explode(',', (string)$numbersCsv)));
    if (empty($nums)) {
        return ['sent' => false, 'detail' => 'WhatsApp number configured nahi (logged locally)'];
    }
    $okCount = 0;
    foreach ($nums as $num) {
        $payload = json_encode(['sessionId' => 'superadmin', 'to' => $num, 'phone' => $num, 'message' => $message, 'text' => $message]);
        $headers = "Content-Type: application/json\r\n";
        if ($apiKey) $headers .= "Authorization: Bearer {$apiKey}\r\n";
        $ctx = stream_context_create([
            'http' => [
                'method' => 'POST',
                'header' => $headers,
                'content' => $payload,
                'timeout' => 4,
                'ignore_errors' => true
            ]
        ]);
        $res = @file_get_contents($url, false, $ctx);
        if ($res !== false) $okCount++;
    }
    return ['sent' => $okCount > 0, 'detail' => $okCount > 0 ? "WhatsApp dispatched ({$okCount}/" . count($nums) . ")" : "WhatsApp gateway unreachable (alert logged)"];
}

function ab_send_email($toCsv, $fromEmail, $subject, $bodyText, $attachmentPath = null, $attachmentName = null) {
    $to = trim((string)$toCsv);
    $from = trim((string)$fromEmail) ?: 'noreply@airnova.pk';
    if (!$to) {
        return ['sent' => false, 'detail' => 'Recipient email configured nahi'];
    }
    if ($attachmentPath && is_file($attachmentPath)) {
        $boundary = 'AIRNOVA_' . md5((string)microtime(true));
        $headers = "From: AirNova ISP <{$from}>\r\n";
        $headers .= "MIME-Version: 1.0\r\n";
        $headers .= "Content-Type: multipart/mixed; boundary=\"{$boundary}\"\r\n";
        $fname = $attachmentName ?: basename($attachmentPath);
        $fileData = chunk_split(base64_encode(file_get_contents($attachmentPath)));
        $msg = "--{$boundary}\r\n";
        $msg .= "Content-Type: text/plain; charset=UTF-8\r\n\r\n";
        $msg .= $bodyText . "\r\n\r\n";
        $msg .= "--{$boundary}\r\n";
        $msg .= "Content-Type: application/octet-stream; name=\"{$fname}\"\r\n";
        $msg .= "Content-Disposition: attachment; filename=\"{$fname}\"\r\n";
        $msg .= "Content-Transfer-Encoding: base64\r\n\r\n";
        $msg .= $fileData . "\r\n";
        $msg .= "--{$boundary}--";
        $ok = @mail($to, $subject, $msg, $headers);
    } else {
        $headers = "From: AirNova ISP <{$from}>\r\nContent-Type: text/plain; charset=UTF-8\r\n";
        $ok = @mail($to, $subject, $bodyText, $headers);
    }
    return ['sent' => (bool)$ok, 'detail' => $ok ? "Email sent to {$to}" : "Saved locally (configure SMTP/sendmail on server to deliver to {$to})"];
}

function ab_run_backup(PDO $pdo, array $cfg, $clientSnapshot = null) {
    $dir = __DIR__ . '/../database/backups';
    if (!is_dir($dir)) @mkdir($dir, 0775, true);
    $ts = date('Ymd_His');
    $filename = "airnova_backup_{$ts}.json";
    $fullPath = $dir . '/' . $filename;

    $dump = [
        'generated_at' => date('Y-m-d H:i:s'),
        'app' => 'AirNova ISP RADIUS + IPTV Portal',
        'tables' => []
    ];
    if (is_array($clientSnapshot)) {
        $dump['portal_snapshot'] = $clientSnapshot;
    }
    foreach (['resellers', 'customers', 'panel_synced_users', 'panel_sync_logs', 'radcheck', 'radusergroup'] as $tbl) {
        try {
            $rows = $pdo->query("SELECT * FROM {$tbl}")->fetchAll(PDO::FETCH_ASSOC);
            $dump['tables'][$tbl] = $rows;
        } catch (Throwable $e) {
            // table may not exist yet
        }
    }
    $bytes = file_put_contents($fullPath, json_encode($dump, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));
    $sizeLabel = $bytes !== false ? (round($bytes / 1024, 1) . ' KB') : '0 KB';

    $emailTo = trim((string)($cfg['backupEmail'] ?? 'admin@airnova.pk'));
    $fromEmail = trim((string)($cfg['fromEmail'] ?? 'alerts@airnova.pk'));
    $mailRes = ab_send_email(
        $emailTo,
        $fromEmail,
        "[AirNova ISP] Daily Database & RADIUS Backup ({$ts})",
        "Assalam-o-Alaikum,\n\nAapka AirNova ISP Daily Backup tayar hai.\nFile: {$filename}\nSize: {$sizeLabel}\nGenerated At: " . date('Y-m-d H:i:s') . "\n\nAttached backup file safe rakhein.",
        $fullPath,
        $filename
    );

    $status = $mailRes['sent'] ? "Emailed + Saved" : "Backup Saved ({$sizeLabel})";
    $st = $pdo->prepare("INSERT INTO backup_logs (filename, size_label, email_to, status, ok) VALUES (?, ?, ?, ?, ?)");
    $st->execute([$filename, $sizeLabel, $emailTo, $status, 1]);

    return [
        'ok' => true,
        'filename' => $filename,
        'size' => $sizeLabel,
        'email' => $emailTo,
        'emailed' => $mailRes['sent'],
        'status' => $status,
        'detail' => $mailRes['detail']
    ];
}

try {
    $pdo = db();
    $driver = $pdo->getAttribute(PDO::ATTR_DRIVER_NAME);
    ab_ensure_tables($pdo, $driver);

    if ($isCli) {
        $args = $argv ?? [];
        $cfg = ab_get_config($pdo);
        if (in_array('--daily-backup', $args, true)) {
            ab_json(ab_run_backup($pdo, $cfg, null));
        }
        ab_json(['ok' => true, 'usage' => 'php api/alerts_backup.php --daily-backup']);
    }

    $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
    $action = $_GET['action'] ?? '';

    if ($method === 'GET') {
        if ($action === 'download_backup' && !empty($_GET['file'])) {
            $safe = basename((string)$_GET['file']);
            $path = __DIR__ . '/../database/backups/' . $safe;
            if (!is_file($path)) ab_json(['ok' => false, 'error' => 'Backup file not found'], 404);
            header('Content-Type: application/json');
            header('Content-Disposition: attachment; filename="' . $safe . '"');
            readfile($path);
            exit;
        }
        $cfg = ab_get_config($pdo);
        $aLogs = $pdo->query("SELECT * FROM alert_logs ORDER BY id DESC LIMIT 20")->fetchAll(PDO::FETCH_ASSOC);
        $bLogs = $pdo->query("SELECT * FROM backup_logs ORDER BY id DESC LIMIT 20")->fetchAll(PDO::FETCH_ASSOC);
        ab_json(['ok' => true, 'config' => $cfg, 'alert_logs' => $aLogs, 'backup_logs' => $bLogs]);
    }

    $raw = file_get_contents('php://input');
    $body = json_decode($raw ?: '{}', true);
    if (!is_array($body)) $body = [];
    $act = $body['action'] ?? $action;

    if ($act === 'save_config') {
        $cfg = is_array($body['config'] ?? null) ? $body['config'] : [];
        ab_save_config($pdo, $driver, $cfg);
        ab_json(['ok' => true, 'message' => 'Alerts & Daily Backup config saved to database']);
    }

    if ($act === 'send_alert') {
        $cfg = is_array($body['config'] ?? null) ? $body['config'] : ab_get_config($pdo);
        $title = trim((string)($body['title'] ?? 'Network / OLT Fault Warning'));
        $detail = trim((string)($body['detail'] ?? ''));
        $channel = trim((string)($body['channel'] ?? 'both'));
        $msg = "[AirNova ISP WARNING] {$title}\n{$detail}\nTime: " . date('Y-m-d H:i:s');

        $results = [];
        $chLabel = [];
        if (($channel === 'both' || $channel === 'whatsapp') && !empty($cfg['waEnabled'])) {
            $chLabel[] = 'WhatsApp';
            $results['whatsapp'] = ab_send_whatsapp($cfg['waGatewayUrl'] ?? '', $cfg['waApiKey'] ?? '', $cfg['waNumbers'] ?? '', $msg);
        }
        if (($channel === 'both' || $channel === 'email') && !empty($cfg['emailEnabled'])) {
            $chLabel[] = 'Email';
            $results['email'] = ab_send_email($cfg['alertEmails'] ?? '', $cfg['fromEmail'] ?? 'alerts@airnova.pk', "[AirNova WARNING] {$title}", $msg);
        }
        $chStr = empty($chLabel) ? ucfirst($channel) : implode(' + ', $chLabel);
        $anySent = (!empty($results['whatsapp']['sent']) || !empty($results['email']['sent']));
        $status = $anySent ? 'Dispatched' : 'Logged (Gateway/SMTP Pending)';

        $st = $pdo->prepare("INSERT INTO alert_logs (title, detail, channel, status, ok) VALUES (?, ?, ?, ?, ?)");
        $st->execute([$title, $detail, $chStr, $status, 1]);

        ab_json(['ok' => true, 'channel' => $chStr, 'status' => $status, 'results' => $results]);
    }

    if ($act === 'run_backup') {
        $cfg = is_array($body['config'] ?? null) ? $body['config'] : ab_get_config($pdo);
        $snap = is_array($body['snapshot'] ?? null) ? $body['snapshot'] : null;
        ab_json(ab_run_backup($pdo, $cfg, $snap));
    }

    ab_json(['ok' => false, 'error' => 'Unknown action'], 400);
} catch (Throwable $e) {
    ab_json(['ok' => false, 'error' => $e->getMessage()], 500);
}
