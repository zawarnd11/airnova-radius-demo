<?php
/**
 * AirNova ISP — Shared Portal State Sync API (Desktop <-> Mobile Real-Time Sync)
 * Keeps customers, OLTs, ONUs, NAS/MikroTik routers, packages, panels & settings
 * identical across Desktop, Mobile, and all logged-in devices.
 */
declare(strict_types=1);
require_once __DIR__ . '/bootstrap.php';

$user   = require_auth(['super_admin', 'dealer', 'sub_dealer']);
$pdo    = db();
$driver = $pdo->getAttribute(PDO::ATTR_DRIVER_NAME);
$method = $_SERVER['REQUEST_METHOD'];

// Ensure shared state table exists (works on both MySQL and SQLite)
if ($driver === 'sqlite') {
    $pdo->exec('
        CREATE TABLE IF NOT EXISTS portal_shared_state (
            id INTEGER PRIMARY KEY,
            rev INTEGER NOT NULL DEFAULT 0,
            state_json TEXT NOT NULL,
            updated_by TEXT DEFAULT "",
            updated_at TEXT DEFAULT CURRENT_TIMESTAMP
        )
    ');
} else {
    $pdo->exec('
        CREATE TABLE IF NOT EXISTS portal_shared_state (
            id INT PRIMARY KEY,
            rev BIGINT NOT NULL DEFAULT 0,
            state_json LONGTEXT NOT NULL,
            updated_by VARCHAR(80) DEFAULT "",
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    ');
}

if ($method === 'GET') {
    $st = $pdo->query('SELECT rev, state_json, updated_by, updated_at FROM portal_shared_state WHERE id = 1');
    $row = $st ? $st->fetch() : false;
    if (!$row) {
        json_response(['ok' => true, 'rev' => 0, 'state' => null]);
    }
    $decoded = json_decode((string)$row['state_json'], true);
    json_response([
        'ok'         => true,
        'rev'        => (int)$row['rev'],
        'updated_by' => (string)($row['updated_by'] ?? ''),
        'updated_at' => (string)($row['updated_at'] ?? ''),
        'state'      => is_array($decoded) ? $decoded : null,
    ]);
}

if ($method === 'POST') {
    $body = read_json_body();
    $statePayload = $body['state'] ?? null;
    if (!is_array($statePayload)) {
        json_response(['ok' => false, 'error' => 'Invalid state payload'], 422);
    }

    $json = json_encode($statePayload, JSON_UNESCAPED_UNICODE);
    if ($json === false) {
        json_response(['ok' => false, 'error' => 'Failed to encode state JSON'], 422);
    }

    $actor = (string)($user['username'] ?? $user['role'] ?? 'portal');
    $st = $pdo->query('SELECT rev FROM portal_shared_state WHERE id = 1');
    $row = $st ? $st->fetch() : false;
    $newRev = $row ? ((int)$row['rev'] + 1) : 1;

    if ($row) {
        $upd = $pdo->prepare('UPDATE portal_shared_state SET rev = ?, state_json = ?, updated_by = ?, updated_at = CURRENT_TIMESTAMP WHERE id = 1');
        $upd->execute([$newRev, $json, $actor]);
    } else {
        $ins = $pdo->prepare('INSERT INTO portal_shared_state (id, rev, state_json, updated_by) VALUES (1, ?, ?, ?)');
        $ins->execute([$newRev, $json, $actor]);
    }

    json_response(['ok' => true, 'rev' => $newRev]);
}

json_response(['ok' => false, 'error' => 'Method not allowed'], 405);
