<?php
/**
 * AirNova ISP — 3-Tier Settings API (Super Admin | Dealer | Sub-Dealer)
 */
declare(strict_types=1);
require_once __DIR__ . '/bootstrap.php';

$user = require_auth(['super_admin', 'dealer', 'sub_dealer']);
$pdo = db();
$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    $scope = $_GET['scope'] ?? $user['role'];
    if ($scope === 'super_admin' && $user['role'] !== 'super_admin') {
        json_response(['ok' => false, 'error' => 'Super Admin access required'], 403);
    }
    if ($scope === 'dealer' && $user['role'] === 'sub_dealer') {
        json_response(['ok' => false, 'error' => 'Dealer access required'], 403);
    }

    $ownerId = ($scope === 'super_admin') ? 0 : (int)($_GET['owner_id'] ?? $user['id']);
    $st = $pdo->prepare('SELECT section, settings_json, updated_at FROM system_settings WHERE scope = ? AND owner_id = ?');
    $st->execute([$scope, $ownerId]);
    $out = [];
    foreach ($st->fetchAll() as $r) {
        $out[$r['section']] = json_decode($r['settings_json'], true);
    }
    json_response(['ok' => true, 'scope' => $scope, 'owner_id' => $ownerId, 'settings' => $out]);
}

if ($method === 'POST') {
    $body    = read_json_body();
    $scope   = $body['scope'] ?? $user['role'];
    $section = preg_replace('/[^a-z0-9_]/', '', strtolower((string)($body['section'] ?? 'general')));
    $data    = $body['settings'] ?? [];

    if (!in_array($scope, ['super_admin', 'dealer', 'sub_dealer'], true) || !is_array($data)) {
        json_response(['ok' => false, 'error' => 'Invalid scope or settings payload'], 422);
    }
    if ($scope === 'super_admin' && $user['role'] !== 'super_admin') {
        json_response(['ok' => false, 'error' => 'Only Super Admin can update Super Admin settings'], 403);
    }
    if ($scope === 'dealer' && $user['role'] === 'sub_dealer') {
        json_response(['ok' => false, 'error' => 'Sub-Dealers cannot edit Dealer settings'], 403);
    }

    $ownerId = ($scope === 'super_admin') ? 0 : (int)($body['owner_id'] ?? $user['id']);
    $st = $pdo->prepare(
        'INSERT INTO system_settings (scope, owner_id, section, settings_json)
         VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE settings_json = VALUES(settings_json), updated_at = NOW()'
    );
    $st->execute([$scope, $ownerId, $section, json_encode($data, JSON_UNESCAPED_UNICODE)]);

    log_activity($user, 'Settings', "Updated {$scope} settings ({$section})");
    json_response(['ok' => true, 'scope' => $scope, 'section' => $section]);
}
