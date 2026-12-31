<?php
/**
 * AirNova ISP — Dashboard KPI Statistics & On-Demand Payment/Sales Reports
 */
declare(strict_types=1);
require_once __DIR__ . '/bootstrap.php';

$user = require_auth(['super_admin', 'dealer', 'sub_dealer']);
$pdo = db();
$scopeIds = visible_reseller_ids($user);
$where = '';
$params = [];
if ($scopeIds !== null) {
    $in = implode(',', array_fill(0, count($scopeIds), '?'));
    $where = "WHERE c.reseller_id IN ($in)";
    $params = $scopeIds;
}

$report = $_GET['report'] ?? 'stats';

if ($report === 'stats') {
    $sql = "
      SELECT
        COUNT(*) AS total,
        SUM(c.profile_status = 'ACTIVE') AS active,
        SUM(c.profile_status = 'EXPIRED') AS expired,
        SUM(c.profile_status = 'REGISTERED') AS pending,
        SUM(c.profile_status = 'DISABLED') AS disabled,
        SUM(c.profile_status = 'ACTIVE' AND c.expiration_at BETWEEN NOW() AND DATE_ADD(NOW(), INTERVAL 3 DAY)) AS expiring_soon,
        (SELECT COUNT(DISTINCT ra.username)
         FROM radacct ra
         INNER JOIN customers c2 ON c2.username = ra.username
         WHERE ra.acctstoptime IS NULL " . ($scopeIds !== null ? "AND c2.reseller_id IN (" . implode(',', array_fill(0, count($scopeIds), '?')) . ")" : "") . "
        ) AS online_count
      FROM customers c
      $where
    ";
    $execParams = $scopeIds !== null ? array_merge($scopeIds, $params) : [];
    $st = $pdo->prepare($sql);
    $st->execute($execParams);
    $row = $st->fetch() ?: [];

    $total = (int)($row['total'] ?? 0);
    $online = (int)($row['online_count'] ?? 0);

    $iptvActive = (int)$pdo->query("SELECT COUNT(*) FROM iptv_subscriptions WHERE status = 'ACTIVE'")->fetchColumn();

    json_response([
        'ok' => true,
        'wallet_balance' => (float)$user['wallet_balance'],
        'stats' => [
            'total'         => $total,
            'active'        => (int)($row['active'] ?? 0),
            'online'        => $online,
            'offline'       => max(0, $total - $online),
            'expired'       => (int)($row['expired'] ?? 0),
            'expiring_soon' => (int)($row['expiring_soon'] ?? 0),
            'pending'       => (int)($row['pending'] ?? 0),
            'disabled'      => (int)($row['disabled'] ?? 0),
            'iptv_active'   => $iptvActive,
        ],
    ]);
}

if ($report === 'financials') {
    $joinScope = $scopeIds !== null ? "INNER JOIN customers c ON c.id = cl.customer_id WHERE c.reseller_id IN (" . implode(',', array_fill(0, count($scopeIds), '?')) . ") AND" : "WHERE";
    $st = $pdo->prepare("
      SELECT
        COALESCE(SUM(CASE WHEN DATE(cl.created_at) = CURDATE() THEN cl.credit ELSE 0 END), 0) AS pay_today,
        COALESCE(SUM(CASE WHEN YEARWEEK(cl.created_at, 1) = YEARWEEK(CURDATE(), 1) THEN cl.credit ELSE 0 END), 0) AS pay_week,
        COALESCE(SUM(CASE WHEN YEAR(cl.created_at) = YEAR(CURDATE()) AND MONTH(cl.created_at) = MONTH(CURDATE()) THEN cl.credit ELSE 0 END), 0) AS pay_month,
        COALESCE(SUM(CASE WHEN DATE(cl.created_at) = CURDATE() THEN cl.debit ELSE 0 END), 0) AS sale_today,
        COALESCE(SUM(CASE WHEN YEARWEEK(cl.created_at, 1) = YEARWEEK(CURDATE(), 1) THEN cl.debit ELSE 0 END), 0) AS sale_week,
        COALESCE(SUM(CASE WHEN YEAR(cl.created_at) = YEAR(CURDATE()) AND MONTH(cl.created_at) = MONTH(CURDATE()) THEN cl.debit ELSE 0 END), 0) AS sale_month
      FROM customer_ledger cl
      $joinScope 1=1
    ");
    $st->execute($params);
    json_response(['ok' => true, 'financials' => $st->fetch()]);
}

json_response(['ok' => false, 'error' => 'Unknown report type'], 400);
