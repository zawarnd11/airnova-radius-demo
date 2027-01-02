<?php
/**
 * AirNova ISP — WhatsApp Gateway PHP Bridge
 * Proxies QR connect, status, disconnect, and send requests to the local Ubuntu
 * Node.js WhatsApp Gateway (http://127.0.0.1:3099). Gracefully reports demo mode
 * when running on Windows PC without the Ubuntu gateway.
 */
require_once __DIR__ . '/bootstrap.php';

header('Content-Type: application/json; charset=utf-8');

$gatewayBase = rtrim(getenv('AIRNOVA_WA_GATEWAY') ?: 'http://127.0.0.1:3099', '/');
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$body = [];
if ($method === 'POST') {
    $raw = file_get_contents('php://input');
    $decoded = json_decode($raw ?: '{}', true);
    if (is_array($decoded)) $body = $decoded;
}

$action = $_GET['action'] ?? ($body['action'] ?? 'status');
$sessionId = preg_replace('/[^a-zA-Z0-9_-]/', '_', (string)($_GET['session'] ?? ($body['sessionId'] ?? 'superadmin'))) ?: 'superadmin';

function wa_http_call(string $url, string $method = 'GET', ?array $payload = null): array {
    $ch = curl_init($url);
    $opts = [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_CONNECTTIMEOUT => 4,
        CURLOPT_TIMEOUT => 25,
        CURLOPT_HTTPHEADER => ['Content-Type: application/json'],
    ];
    if ($method === 'POST') {
        $opts[CURLOPT_POST] = true;
        $opts[CURLOPT_POSTFIELDS] = json_encode($payload ?? []);
    }
    curl_setopt_array($ch, $opts);
    $resp = curl_exec($ch);
    $code = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $err = curl_error($ch);
    curl_close($ch);
    if ($resp === false || $code === 0) {
        return ['reachable' => false, 'error' => $err ?: 'Gateway offline'];
    }
    $data = json_decode($resp, true);
    return ['reachable' => true, 'code' => $code, 'data' => is_array($data) ? $data : ['raw' => $resp]];
}

if ($action === 'health') {
    $r = wa_http_call("{$gatewayBase}/health");
    if (!$r['reachable']) {
        echo json_encode(['ok' => false, 'mode' => 'demo', 'error' => 'Ubuntu WhatsApp Gateway not running on 127.0.0.1:3099']);
        exit;
    }
    echo json_encode($r['data']);
    exit;
}

if ($action === 'status') {
    $r = wa_http_call("{$gatewayBase}/status/{$sessionId}");
    if (!$r['reachable']) {
        echo json_encode(['ok' => true, 'mode' => 'demo', 'sessionId' => $sessionId, 'status' => 'demo_offline', 'qrDataUrl' => null]);
        exit;
    }
    echo json_encode($r['data']);
    exit;
}

if ($action === 'connect') {
    $r = wa_http_call("{$gatewayBase}/connect/{$sessionId}", 'POST', []);
    if (!$r['reachable']) {
        echo json_encode(['ok' => false, 'mode' => 'demo', 'error' => 'Ubuntu WhatsApp Gateway offline. Run install_ubuntu.sh on Ubuntu server.']);
        exit;
    }
    echo json_encode($r['data']);
    exit;
}

if ($action === 'disconnect') {
    $r = wa_http_call("{$gatewayBase}/disconnect/{$sessionId}", 'POST', []);
    if (!$r['reachable']) {
        echo json_encode(['ok' => true, 'mode' => 'demo', 'status' => 'disconnected']);
        exit;
    }
    echo json_encode($r['data']);
    exit;
}

if ($action === 'send') {
    $phone = trim((string)($body['phone'] ?? ''));
    $msg = trim((string)($body['message'] ?? ''));
    if ($phone === '' || $msg === '') {
        http_response_code(422);
        echo json_encode(['ok' => false, 'error' => 'phone and message are required']);
        exit;
    }
    $r = wa_http_call("{$gatewayBase}/send", 'POST', [
        'sessionId' => $sessionId,
        'phone' => $phone,
        'message' => $msg,
    ]);
    if (!$r['reachable']) {
        echo json_encode(['ok' => false, 'mode' => 'demo', 'error' => 'WhatsApp Gateway offline (127.0.0.1:3099)']);
        exit;
    }
    http_response_code($r['code'] >= 400 ? $r['code'] : 200);
    echo json_encode($r['data']);
    exit;
}

http_response_code(400);
echo json_encode(['ok' => false, 'error' => 'Unknown action']);
