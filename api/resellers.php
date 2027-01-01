<?php
/**
 * AirNova ISP — Resellers (Dealer / Sub-Dealer), Wallet Transfers, Deposits & HRM Staff API
 */
declare(strict_types=1);
require_once __DIR__ . '/bootstrap.php';

$user = require_auth(['super_admin', 'dealer', 'sub_dealer']);
$pdo = db();
$method = $_SERVER['REQUEST_METHOD'];

// Ensure plain_password column exists so Super Admin / Dealer can view passwords via Show button
(function (PDO $pdo): void {
    try {
        $drv = $pdo->getAttribute(PDO::ATTR_DRIVER_NAME);
        if ($drv === 'sqlite') {
            $cols = array_column($pdo->query('PRAGMA table_info(resellers)')->fetchAll(), 'name');
            if (!in_array('plain_password', $cols, true)) {
                $pdo->exec('ALTER TABLE resellers ADD COLUMN plain_password TEXT DEFAULT NULL');
            }
        } else {
            $chk = $pdo->query("SHOW COLUMNS FROM resellers LIKE 'plain_password'")->fetch();
            if (!$chk) {
                $pdo->exec('ALTER TABLE resellers ADD COLUMN plain_password VARCHAR(120) DEFAULT NULL AFTER password_hash');
            }
        }
    } catch (Throwable $e) {
        // Ignore if already migrated
    }
})($pdo);

if ($method === 'GET') {
    $type = $_GET['type'] ?? 'sub_dealers';

    if ($type === 'all_accounts') {
        $sqlBase = "SELECT r.id, r.parent_id, r.role, r.username, r.password_hash, r.plain_password, r.business_name, r.contact_name, r.phone, r.area, r.city, r.wallet_balance, r.credit_limit, r.margin_percent, r.is_active, r.created_at,
                           p.business_name AS parent_name,
                           (SELECT COUNT(*) FROM customers c WHERE c.reseller_id = r.id) AS customer_count,
                           (SELECT COUNT(*) FROM customers c WHERE c.reseller_id = r.id AND c.profile_status = 'ACTIVE') AS active_count
                    FROM resellers r
                    LEFT JOIN resellers p ON p.id = r.parent_id";

        $superAdmins = [];
        $dealers = [];
        $subDealers = [];

        if ($user['role'] === 'super_admin') {
            $superAdmins = $pdo->query("$sqlBase WHERE r.role = 'super_admin' ORDER BY r.id ASC")->fetchAll();
            $dealers     = $pdo->query("$sqlBase WHERE r.role = 'dealer' ORDER BY r.id ASC")->fetchAll();
            $subDealers  = $pdo->query("$sqlBase WHERE r.role = 'sub_dealer' ORDER BY r.id ASC")->fetchAll();
        } elseif ($user['role'] === 'dealer') {
            $stD = $pdo->prepare("$sqlBase WHERE r.id = ?");
            $stD->execute([$user['id']]);
            $dealers = $stD->fetchAll();

            $stS = $pdo->prepare("$sqlBase WHERE r.role = 'sub_dealer' AND r.parent_id = ? ORDER BY r.id ASC");
            $stS->execute([$user['id']]);
            $subDealers = $stS->fetchAll();
        } else {
            $stS = $pdo->prepare("$sqlBase WHERE r.id = ?");
            $stS->execute([$user['id']]);
            $subDealers = $stS->fetchAll();
        }

        $formatRows = function (array $rows): array {
            foreach ($rows as &$row) {
                $plain = (string)($row['plain_password'] ?? '');
                if ($plain === '' && !empty($row['password_hash']) && password_verify('Admin@123', (string)$row['password_hash'])) {
                    $plain = 'Admin@123';
                }
                $row['plain_password'] = $plain;
                unset($row['password_hash']);
            }
            return $rows;
        };

        json_response([
            'ok' => true,
            'current_user_id' => (int)$user['id'],
            'super_admins' => $formatRows($superAdmins),
            'dealers' => $formatRows($dealers),
            'sub_dealers' => $formatRows($subDealers),
        ]);
    }

    if ($type === 'super_admins') {
        if ($user['role'] !== 'super_admin') json_response(['ok' => false, 'error' => 'Super Admin only'], 403);
        $rows = $pdo->query("SELECT id, role, username, business_name, contact_name, phone, area, city, is_active, created_at FROM resellers WHERE role = 'super_admin' ORDER BY id")->fetchAll();
        json_response(['ok' => true, 'super_admins' => $rows]);
    }

    if ($type === 'dealers') {
        if ($user['role'] !== 'super_admin') json_response(['ok' => false, 'error' => 'Super Admin only'], 403);
        $rows = $pdo->query("SELECT id, parent_id, role, username, business_name, contact_name, phone, area, city, wallet_balance, credit_limit, margin_percent, is_active FROM resellers WHERE role = 'dealer' ORDER BY id")->fetchAll();
        json_response(['ok' => true, 'dealers' => $rows]);
    }

    if ($type === 'sub_dealers') {
        if ($user['role'] === 'super_admin') {
            $rows = $pdo->query("SELECT id, parent_id, role, username, business_name, contact_name, phone, area, city, wallet_balance, credit_limit, margin_percent, is_active FROM resellers WHERE role IN ('dealer','sub_dealer') ORDER BY role, id")->fetchAll();
        } else {
            $st = $pdo->prepare("SELECT id, parent_id, role, username, business_name, contact_name, phone, area, city, wallet_balance, credit_limit, margin_percent, is_active FROM resellers WHERE parent_id = ? ORDER BY id");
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
    $forUpdate = ($pdo->getAttribute(PDO::ATTR_DRIVER_NAME) === 'mysql') ? ' FOR UPDATE' : '';

    if ($action === 'transfer_balance') {
        if ($user['role'] === 'sub_dealer') json_response(['ok' => false, 'error' => 'Sub-Dealers cannot transfer balance'], 403);
        $targetId = (int)($body['target_reseller_id'] ?? 0);
        $amount = (float)($body['amount'] ?? 0);
        if ($targetId <= 0 || $amount <= 0) json_response(['ok' => false, 'error' => 'Valid target_reseller_id and positive amount required'], 422);

        $pdo->beginTransaction();
        try {
            $src = $pdo->prepare("SELECT * FROM resellers WHERE id = ?{$forUpdate}");
            $src->execute([$user['id']]);
            $sender = $src->fetch();

            $dst = $pdo->prepare("SELECT * FROM resellers WHERE id = ?{$forUpdate}");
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

    if ($action === 'topup_dealer') {
        if ($user['role'] !== 'super_admin') json_response(['ok' => false, 'error' => 'Super Admin only'], 403);
        $targetId = (int)($body['id'] ?? 0);
        $amount = (float)($body['amount'] ?? 0);
        $note = trim($body['note'] ?? 'Super Admin Wallet Credit');
        if ($targetId <= 0 || $amount <= 0) json_response(['ok' => false, 'error' => 'Valid dealer id and positive amount required'], 422);

        $st = $pdo->prepare('SELECT * FROM resellers WHERE id = ?');
        $st->execute([$targetId]);
        $target = $st->fetch();
        if (!$target) json_response(['ok' => false, 'error' => 'Dealer not found'], 404);

        $newBal = (float)$target['wallet_balance'] + $amount;
        $ref = 'CRD-' . random_int(10000, 99999);
        $pdo->prepare('UPDATE resellers SET wallet_balance = ? WHERE id = ?')->execute([$newBal, $targetId]);
        $pdo->prepare('INSERT INTO reseller_wallet_ledger (reseller_id, txn_type, category, ref_code, description, amount, balance_after) VALUES (?, "CREDIT", "Admin Credit", ?, ?, ?, ?)')
            ->execute([$targetId, $ref, $note, $amount, $newBal]);
        log_activity($user, 'Dealer', "Credited Rs. {$amount} to {$target['business_name']} ({$ref})");
        json_response(['ok' => true, 'wallet_balance' => $newBal]);
    }

    if ($action === 'create_sub_dealer' || $action === 'create_account') {
        if ($user['role'] === 'sub_dealer') json_response(['ok' => false, 'error' => 'Forbidden'], 403);
        $u = trim($body['username'] ?? '');
        $pass = (string)($body['password'] ?? '');
        $biz = trim($body['business_name'] ?? '');
        $reqRole = trim($body['role'] ?? 'sub_dealer');
        if ($user['role'] === 'super_admin' && in_array($reqRole, ['super_admin', 'dealer', 'sub_dealer'], true)) {
            $role = $reqRole;
        } else {
            $role = 'sub_dealer';
        }
        if (!$u || !$biz || strlen($pass) < 4) {
            json_response(['ok' => false, 'error' => 'Username, business name and password (min 4 chars) are required'], 422);
        }

        $dup = $pdo->prepare('SELECT id FROM resellers WHERE LOWER(username) = LOWER(?) LIMIT 1');
        $dup->execute([$u]);
        if ($dup->fetch()) {
            json_response(['ok' => false, 'error' => "Username '{$u}' already exists in database"], 409);
        }

        $parentId = null;
        if ($role === 'dealer') {
            $parentId = (int)$user['id'];
        } elseif ($role === 'sub_dealer') {
            if (!empty($body['parent_id'])) {
                $parentId = (int)$body['parent_id'];
            } elseif (!empty($body['parent_dealer_name'])) {
                $ps = $pdo->prepare("SELECT id FROM resellers WHERE business_name = ? AND role = 'dealer' LIMIT 1");
                $ps->execute([trim($body['parent_dealer_name'])]);
                $prow = $ps->fetch();
                $parentId = $prow ? (int)$prow['id'] : (int)$user['id'];
            } else {
                $parentId = (int)$user['id'];
            }
        }

        $pdo->prepare('INSERT INTO resellers (parent_id, role, username, password_hash, plain_password, business_name, contact_name, phone, area, city, wallet_balance, margin_percent, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
            ->execute([
                $parentId,
                $role,
                $u,
                password_hash($pass, PASSWORD_BCRYPT),
                $pass,
                $biz,
                trim($body['contact_name'] ?? ''),
                trim($body['phone'] ?? ''),
                trim($body['area'] ?? ''),
                trim($body['city'] ?? ''),
                (float)($body['wallet_balance'] ?? 0),
                (float)($body['margin_percent'] ?? 10),
                isset($body['is_active']) ? (int)$body['is_active'] : 1,
            ]);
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

        $isSelf = ((int)$target['id'] === (int)$user['id']);
        $isChild = ((int)$target['parent_id'] === (int)$user['id']);
        if ($user['role'] !== 'super_admin' && !$isSelf && !$isChild) {
            json_response(['ok' => false, 'error' => 'Forbidden: you can only edit your own account or your sub-dealers'], 403);
        }

        $u = trim($body['username'] ?? $target['username']);
        if (!$u) json_response(['ok' => false, 'error' => 'Username cannot be empty'], 422);

        $dup = $pdo->prepare('SELECT id FROM resellers WHERE LOWER(username) = LOWER(?) AND id != ? LIMIT 1');
        $dup->execute([$u, $id]);
        if ($dup->fetch()) {
            json_response(['ok' => false, 'error' => "Username '{$u}' is already used by another account"], 409);
        }

        $biz     = trim($body['business_name'] ?? $target['business_name']);
        $contact = isset($body['contact_name']) ? trim((string)$body['contact_name']) : (string)$target['contact_name'];
        $phone   = isset($body['phone']) ? trim((string)$body['phone']) : (string)$target['phone'];
        $area    = isset($body['area']) ? trim((string)$body['area']) : (string)$target['area'];
        $city    = isset($body['city']) ? trim((string)$body['city']) : (string)$target['city'];
        $wallet  = ($user['role'] === 'super_admin' && isset($body['wallet_balance']))
                   ? (float)$body['wallet_balance']
                   : (float)$target['wallet_balance'];
        $margin  = (($user['role'] === 'super_admin' || $isChild) && isset($body['margin_percent']))
                   ? (float)$body['margin_percent']
                   : (float)$target['margin_percent'];
        $active  = (!$isSelf && isset($body['is_active'])) ? (int)$body['is_active'] : (int)$target['is_active'];

        $parentId = $target['parent_id'];
        if ($user['role'] === 'super_admin' && $target['role'] === 'sub_dealer') {
            if (!empty($body['parent_id'])) {
                $parentId = (int)$body['parent_id'];
            } elseif (!empty($body['parent_dealer_name'])) {
                $ps = $pdo->prepare("SELECT id FROM resellers WHERE business_name = ? AND role = 'dealer' LIMIT 1");
                $ps->execute([trim($body['parent_dealer_name'])]);
                $prow = $ps->fetch();
                if ($prow) $parentId = (int)$prow['id'];
            }
        }

        $newPass = (string)($body['password'] ?? '');
        if ($newPass !== '') {
            if (strlen($newPass) < 4) json_response(['ok' => false, 'error' => 'Password must be at least 4 characters'], 422);
            $pdo->prepare('UPDATE resellers SET parent_id = ?, username = ?, password_hash = ?, plain_password = ?, business_name = ?, contact_name = ?, phone = ?, area = ?, city = ?, wallet_balance = ?, margin_percent = ?, is_active = ? WHERE id = ?')
                ->execute([$parentId, $u, password_hash($newPass, PASSWORD_BCRYPT), $newPass, $biz, $contact, $phone, $area, $city, $wallet, $margin, $active, $id]);
        } else {
            $pdo->prepare('UPDATE resellers SET parent_id = ?, username = ?, business_name = ?, contact_name = ?, phone = ?, area = ?, city = ?, wallet_balance = ?, margin_percent = ?, is_active = ? WHERE id = ?')
                ->execute([$parentId, $u, $biz, $contact, $phone, $area, $city, $wallet, $margin, $active, $id]);
        }

        log_activity($user, 'Accounts', "Updated {$target['role']} {$biz} ({$u})" . ($newPass !== '' ? ' + password' : ''));
        json_response(['ok' => true]);
    }

    if ($action === 'change_password') {
        $id = (int)($body['id'] ?? 0);
        $newPass = (string)($body['password'] ?? '');
        if ($id <= 0 || strlen($newPass) < 4) json_response(['ok' => false, 'error' => 'Valid id and password (min 4 chars) required'], 422);

        $st = $pdo->prepare('SELECT * FROM resellers WHERE id = ?');
        $st->execute([$id]);
        $target = $st->fetch();
        if (!$target) json_response(['ok' => false, 'error' => 'Account not found'], 404);

        $isSelf = ((int)$target['id'] === (int)$user['id']);
        $isChild = ((int)$target['parent_id'] === (int)$user['id']);
        if ($user['role'] !== 'super_admin' && !$isSelf && !$isChild) {
            json_response(['ok' => false, 'error' => 'Forbidden'], 403);
        }

        $pdo->prepare('UPDATE resellers SET password_hash = ?, plain_password = ? WHERE id = ?')
            ->execute([password_hash($newPass, PASSWORD_BCRYPT), $newPass, $id]);
        log_activity($user, 'Accounts', "Changed password for {$target['role']} {$target['username']}");
        json_response(['ok' => true]);
    }

    if ($action === 'delete_account') {
        if ($user['role'] === 'sub_dealer') json_response(['ok' => false, 'error' => 'Forbidden'], 403);
        $id = (int)($body['id'] ?? 0);
        if ($id <= 0) json_response(['ok' => false, 'error' => 'Valid account id required'], 422);
        if ($id === (int)$user['id']) json_response(['ok' => false, 'error' => 'Cannot delete your own currently logged-in account'], 422);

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
