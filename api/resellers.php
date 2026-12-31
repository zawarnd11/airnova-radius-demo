<?php
/**
 * AirNova ISP — Resellers (Dealer / Sub-Dealer), Wallet Transfers, Deposits & HRM Staff API
 */
declare(strict_types=1);
require_once __DIR__ . '/bootstrap.php';

$user = require_auth(['super_admin', 'dealer', 'sub_dealer']);
$pdo = db();
$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    $type = $_GET['type'] ?? 'sub_dealers';

    if ($type === 'super_admins') {
        if ($user['role'] !== 'super_admin') json_response(['ok' => false, 'error' => 'Super Admin only'], 403);
        $rows = $pdo->query("SELECT id, role, username, business_name, area, city, is_active, created_at FROM resellers WHERE role = 'super_admin' ORDER BY id")->fetchAll();
        json_response(['ok' => true, 'super_admins' => $rows]);
    }

    if ($type === 'dealers') {
        if ($user['role'] !== 'super_admin') json_response(['ok' => false, 'error' => 'Super Admin only'], 403);
        $rows = $pdo->query("SELECT id, parent_id, role, username, business_name, area, city, wallet_balance, credit_limit, margin_percent, is_active FROM resellers WHERE role = 'dealer' ORDER BY id")->fetchAll();
        json_response(['ok' => true, 'dealers' => $rows]);
    }

    if ($type === 'sub_dealers') {
        if ($user['role'] === 'super_admin') {
            $rows = $pdo->query("SELECT id, parent_id, role, username, business_name, area, city, wallet_balance, credit_limit, margin_percent, is_active FROM resellers WHERE role IN ('dealer','sub_dealer') ORDER BY role, id")->fetchAll();
        } else {
            $st = $pdo->prepare("SELECT id, parent_id, role, username, business_name, area, city, wallet_balance, credit_limit, margin_percent, is_active FROM resellers WHERE parent_id = ? ORDER BY id");
            $st->execute([$user['id']]);
            $rows = $st->fetchAll();
        }
        json_response(['ok' => true, 'resellers' => $rows]);
    }

    if ($type === 'hrm') {
        $st = $pdo->prepare('SELECT * FROM hrm_staff WHERE reseller_id = ? ORDER BY id DESC');
        $st->execute([$user['id']]);
        json_response(['ok' => true, 'staff' => $st->fetchAll()]);
    }

    if ($type === 'ledger') {
        $st = $pdo->prepare('SELECT * FROM reseller_wallet_ledger WHERE reseller_id = ? ORDER BY id DESC LIMIT 150');
        $st->execute([$user['id']]);
        json_response(['ok' => true, 'ledger' => $st->fetchAll()]);
    }

    if ($type === 'logs') {
        if ($user['role'] === 'super_admin') {
            $rows = $pdo->query('SELECT * FROM activity_logs ORDER BY id DESC LIMIT 200')->fetchAll();
        } else {
            $st = $pdo->prepare('SELECT * FROM activity_logs WHERE actor_reseller_id = ? ORDER BY id DESC LIMIT 150');
            $st->execute([$user['id']]);
            $rows = $st->fetchAll();
        }
        json_response(['ok' => true, 'logs' => $rows]);
    }

    json_response(['ok' => false, 'error' => 'Invalid type'], 400);
}

if ($method === 'POST') {
    $body = read_json_body();
    $action = $body['action'] ?? '';

    if ($action === 'transfer_balance') {
        if ($user['role'] === 'sub_dealer') json_response(['ok' => false, 'error' => 'Sub-Dealers cannot transfer balance'], 403);
        $targetId = (int)($body['target_reseller_id'] ?? 0);
        $amount = (float)($body['amount'] ?? 0);
        if ($targetId <= 0 || $amount <= 0) json_response(['ok' => false, 'error' => 'Valid target_reseller_id and positive amount required'], 422);

        $pdo->beginTransaction();
        try {
            $src = $pdo->prepare('SELECT * FROM resellers WHERE id = ? FOR UPDATE');
            $src->execute([$user['id']]);
            $sender = $src->fetch();

            $dst = $pdo->prepare('SELECT * FROM resellers WHERE id = ? FOR UPDATE');
            $dst->execute([$targetId]);
            $receiver = $dst->fetch();
            if (!$receiver) throw new RuntimeException('Target reseller not found');

            if ($sender['role'] !== 'super_admin' && (float)$sender['wallet_balance'] < $amount) {
                throw new RuntimeException('Insufficient wallet balance');
            }

            $ref = 'TRF-' . random_int(10000, 99999);
            $newSenderBal = (float)$sender['wallet_balance'] - $amount;
            $newRecvBal   = (float)$receiver['wallet_balance'] + $amount;

            if ($sender['role'] !== 'super_admin') {
                $pdo->prepare('UPDATE resellers SET wallet_balance = ? WHERE id = ?')->execute([$newSenderBal, $sender['id']]);
                $pdo->prepare('INSERT INTO reseller_wallet_ledger (reseller_id, txn_type, category, ref_code, description, amount, balance_after) VALUES (?, "DEBIT", "Balance Transfer", ?, ?, ?, ?)')
                    ->execute([$sender['id'], $ref, "Transferred to {$receiver['business_name']}", $amount, $newSenderBal]);
            }

            $pdo->prepare('UPDATE resellers SET wallet_balance = ? WHERE id = ?')->execute([$newRecvBal, $receiver['id']]);
            $pdo->prepare('INSERT INTO reseller_wallet_ledger (reseller_id, txn_type, category, ref_code, description, amount, balance_after) VALUES (?, "CREDIT", "Balance Received", ?, ?, ?, ?)')
                ->execute([$receiver['id'], $ref, "Received from {$sender['business_name']}", $amount, $newRecvBal]);

            $pdo->commit();
            log_activity($sender, 'Accounting', "Transferred Rs. {$amount} to {$receiver['business_name']} ({$ref})");
            json_response(['ok' => true, 'sender_balance' => $newSenderBal, 'receiver_balance' => $newRecvBal]);
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) $pdo->rollBack();
            json_response(['ok' => false, 'error' => $e->getMessage()], 400);
        }
    }

    if ($action === 'create_sub_dealer' || $action === 'create_account') {
        if ($user['role'] === 'sub_dealer') json_response(['ok' => false, 'error' => 'Forbidden'], 403);
        $u = trim($body['username'] ?? '');
        $pass = (string)($body['password'] ?? 'Dealer@123');
        $biz = trim($body['business_name'] ?? '');
        $reqRole = trim($body['role'] ?? 'sub_dealer');
        if ($user['role'] === 'super_admin' && in_array($reqRole, ['super_admin', 'dealer', 'sub_dealer'], true)) {
            $role = $reqRole;
        } else {
            $role = 'sub_dealer';
        }
        $parentId = ($role === 'super_admin') ? null : ((int)($body['parent_id'] ?? $user['id']));
        if (!$u || !$biz || strlen($pass) < 4) json_response(['ok' => false, 'error' => 'username, business_name and password (min 4 chars) required'], 422);

        $pdo->prepare('INSERT INTO resellers (parent_id, role, username, password_hash, business_name, area, city, wallet_balance, margin_percent, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
            ->execute([$parentId, $role, $u, password_hash($pass, PASSWORD_BCRYPT), $biz, trim($body['area'] ?? ''), trim($body['city'] ?? ''), (float)($body['wallet_balance'] ?? 0), (float)($body['margin_percent'] ?? 10), isset($body['is_active']) ? (int)$body['is_active'] : 1]);
        log_activity($user, 'Accounts', "Created {$role} {$biz} ({$u})");
        json_response(['ok' => true, 'id' => (int)$pdo->lastInsertId()], 201);
    }

    if ($action === 'update_account') {
        if ($user['role'] === 'sub_dealer') json_response(['ok' => false, 'error' => 'Forbidden'], 403);
        $id = (int)($body['id'] ?? 0);
        if ($id <= 0) json_response(['ok' => false, 'error' => 'Valid account id required'], 422);

        $st = $pdo->prepare('SELECT * FROM resellers WHERE id = ?');
        $st->execute([$id]);
        $target = $st->fetch();
        if (!$target) json_response(['ok' => false, 'error' => 'Account not found'], 404);
        if ($user['role'] !== 'super_admin' && (int)$target['parent_id'] !== (int)$user['id']) {
            json_response(['ok' => false, 'error' => 'Forbidden: not your sub-dealer'], 403);
        }

        $u = trim($body['username'] ?? $target['username']);
        $biz = trim($body['business_name'] ?? $target['business_name']);
        $area = trim($body['area'] ?? (string)$target['area']);
        $city = trim($body['city'] ?? (string)$target['city']);
        $margin = isset($body['margin_percent']) ? (float)$body['margin_percent'] : (float)$target['margin_percent'];
        $active = isset($body['is_active']) ? (int)$body['is_active'] : (int)$target['is_active'];

        $pdo->prepare('UPDATE resellers SET username = ?, business_name = ?, area = ?, city = ?, margin_percent = ?, is_active = ? WHERE id = ?')
            ->execute([$u, $biz, $area, $city, $margin, $active, $id]);
        log_activity($user, 'Accounts', "Updated {$target['role']} {$biz} ({$u})");
        json_response(['ok' => true]);
    }

    if ($action === 'change_password') {
        if ($user['role'] === 'sub_dealer') json_response(['ok' => false, 'error' => 'Forbidden'], 403);
        $id = (int)($body['id'] ?? 0);
        $newPass = (string)($body['password'] ?? '');
        if ($id <= 0 || strlen($newPass) < 4) json_response(['ok' => false, 'error' => 'Valid id and password (min 4 chars) required'], 422);

        $st = $pdo->prepare('SELECT * FROM resellers WHERE id = ?');
        $st->execute([$id]);
        $target = $st->fetch();
        if (!$target) json_response(['ok' => false, 'error' => 'Account not found'], 404);
        if ($user['role'] !== 'super_admin' && (int)$target['parent_id'] !== (int)$user['id']) {
            json_response(['ok' => false, 'error' => 'Forbidden'], 403);
        }

        $pdo->prepare('UPDATE resellers SET password_hash = ? WHERE id = ?')
            ->execute([password_hash($newPass, PASSWORD_BCRYPT), $id]);
        log_activity($user, 'Accounts', "Changed password for {$target['role']} {$target['username']}");
        json_response(['ok' => true]);
    }

    if ($action === 'delete_account') {
        if ($user['role'] === 'sub_dealer') json_response(['ok' => false, 'error' => 'Forbidden'], 403);
        $id = (int)($body['id'] ?? 0);
        if ($id <= 0) json_response(['ok' => false, 'error' => 'Valid account id required'], 422);
        if ($id === (int)$user['id']) json_response(['ok' => false, 'error' => 'Cannot delete your own logged-in account'], 422);

        $st = $pdo->prepare('SELECT * FROM resellers WHERE id = ?');
        $st->execute([$id]);
        $target = $st->fetch();
        if (!$target) json_response(['ok' => false, 'error' => 'Account not found'], 404);
        if ($user['role'] !== 'super_admin' && (int)$target['parent_id'] !== (int)$user['id']) {
            json_response(['ok' => false, 'error' => 'Forbidden'], 403);
        }
        if ($target['role'] === 'super_admin') {
            $cnt = (int)$pdo->query("SELECT COUNT(*) FROM resellers WHERE role = 'super_admin'")->fetchColumn();
            if ($cnt <= 1) json_response(['ok' => false, 'error' => 'Cannot delete the last Super Admin account'], 422);
        }

        $pdo->prepare('DELETE FROM resellers WHERE id = ?')->execute([$id]);
        log_activity($user, 'Accounts', "Deleted {$target['role']} {$target['business_name']} ({$target['username']})");
        json_response(['ok' => true]);
    }

    if ($action === 'add_staff') {
        if ($user['role'] === 'sub_dealer') json_response(['ok' => false, 'error' => 'Forbidden'], 403);
        $pdo->prepare('INSERT INTO hrm_staff (reseller_id, full_name, role, phone, assigned_area) VALUES (?, ?, ?, ?, ?)')
            ->execute([$user['id'], trim($body['full_name'] ?? ''), $body['role'] ?? 'Recovery Officer', trim($body['phone'] ?? ''), trim($body['assigned_area'] ?? '')]);
        log_activity($user, 'HRM', 'Added staff member ' . trim($body['full_name'] ?? ''));
        json_response(['ok' => true, 'id' => (int)$pdo->lastInsertId()], 201);
    }

    json_response(['ok' => false, 'error' => 'Unsupported action'], 400);
}
