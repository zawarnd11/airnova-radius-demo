<?php
/**
 * AirNova ISP — Super Admin NAS (FreeRADIUS clients) & Packages + IPTV Bundles API
 */
declare(strict_types=1);
require_once __DIR__ . '/bootstrap.php';

$method = $_SERVER['REQUEST_METHOD'];
$pdo = db();

if ($method === 'GET') {
    require_auth(['super_admin', 'dealer', 'sub_dealer']);
    $nas = $pdo->query('SELECT id, nasname, shortname, type, ports, description FROM nas ORDER BY id ASC')->fetchAll();
    $pkgs = $pdo->query('SELECT * FROM packages WHERE is_active = 1 ORDER BY down_mbps ASC')->fetchAll();
    json_response(['ok' => true, 'nas' => $nas, 'packages' => $pkgs]);
}

if ($method === 'POST') {
    $user = require_auth(['super_admin']);
    $body = read_json_body();
    $entity = $body['entity'] ?? '';

    if ($entity === 'nas') {
        $action = trim($body['action'] ?? 'create');

        if ($action === 'update') {
            $id = (int)($body['id'] ?? 0);
            $ip = trim($body['nasname'] ?? '');
            $short = trim($body['shortname'] ?? '');
            $type = trim($body['type'] ?? 'other');
            $secret = trim($body['secret'] ?? 'airnova_radius_secret');
            $port = (int)($body['ports'] ?? 3799);
            $desc = trim($body['description'] ?? 'MikroTik PPPoE');
            if ($id <= 0 || !$ip || !$short) {
                json_response(['ok' => false, 'error' => 'id, nasname and shortname required'], 422);
            }
            $stmt = $pdo->prepare('UPDATE nas SET nasname = ?, shortname = ?, type = ?, ports = ?, secret = ?, description = ? WHERE id = ?');
            $stmt->execute([$ip, $short, $type, $port, $secret, $desc, $id]);
            log_activity($user, 'NAS Routers', "Updated NAS router #{$id} {$short} ({$ip})");
            json_response(['ok' => true, 'updated' => $stmt->rowCount()]);
        }

        if ($action === 'delete') {
            $id = (int)($body['id'] ?? 0);
            if ($id <= 0) {
                json_response(['ok' => false, 'error' => 'Valid NAS id required'], 422);
            }
            $existing = $pdo->prepare('SELECT shortname, nasname FROM nas WHERE id = ?');
            $existing->execute([$id]);
            $row = $existing->fetch();
            $stmt = $pdo->prepare('DELETE FROM nas WHERE id = ?');
            $stmt->execute([$id]);
            $label = $row ? "{$row['shortname']} ({$row['nasname']})" : "#{$id}";
            log_activity($user, 'NAS Routers', "Deleted NAS router {$label}");
            json_response(['ok' => true, 'deleted' => $stmt->rowCount()]);
        }

        $ip = trim($body['nasname'] ?? '');
        $short = trim($body['shortname'] ?? '');
        $type = trim($body['type'] ?? 'other');
        $secret = trim($body['secret'] ?? 'airnova_radius_secret');
        $port = (int)($body['ports'] ?? 3799);
        $desc = trim($body['description'] ?? 'MikroTik PPPoE');
        if (!$ip || !$short) json_response(['ok' => false, 'error' => 'nasname and shortname required'], 422);

        $existing = $pdo->prepare('SELECT id FROM nas WHERE nasname = ? LIMIT 1');
        $existing->execute([$ip]);
        $row = $existing->fetch();
        if ($row) {
            $pdo->prepare('UPDATE nas SET shortname = ?, type = ?, ports = ?, secret = ?, description = ? WHERE id = ?')
                ->execute([$short, $type, $port, $secret, $desc, (int)$row['id']]);
            log_activity($user, 'NAS Routers', "Updated NAS router {$short} ({$ip})");
            json_response(['ok' => true, 'id' => (int)$row['id'], 'updated' => 1], 200);
        }
        $pdo->prepare('INSERT INTO nas (nasname, shortname, type, ports, secret, description) VALUES (?, ?, ?, ?, ?, ?)')
            ->execute([$ip, $short, $type, $port, $secret, $desc]);
        log_activity($user, 'NAS Routers', "Added NAS router {$short} ({$ip})");
        json_response(['ok' => true, 'id' => (int)$pdo->lastInsertId()], 201);
    }

    if ($entity === 'package') {
        $code = trim($body['profile_code'] ?? '');
        $title = trim($body['title'] ?? $code);
        $down = (int)($body['down_mbps'] ?? 15);
        $up = (int)($body['up_mbps'] ?? max(1, (int)round($down / 2)));
        $rateLimit = trim($body['mikrotik_rate_limit'] ?? "{$up}M/{$down}M");
        $days = (int)($body['validity_days'] ?? 30);
        $dRate = (float)($body['dealer_rate'] ?? 1500);
        $cRate = (float)($body['customer_rate'] ?? 2000);
        $iptvBundled = !empty($body['iptv_bundled']) ? 1 : 0;
        $bqId = trim($body['iptv_bouquet_id'] ?? '') ?: null;
        $bqName = trim($body['iptv_bouquet_name'] ?? '') ?: null;
        $screens = (int)($body['iptv_max_screens'] ?? ($iptvBundled ? 2 : 0));

        if (!$code) json_response(['ok' => false, 'error' => 'profile_code required'], 422);

        $pdo->prepare(
            'INSERT INTO packages (profile_code, title, down_mbps, up_mbps, mikrotik_rate_limit, validity_days, dealer_rate, customer_rate, iptv_bundled, iptv_bouquet_id, iptv_bouquet_name, iptv_max_screens)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
        )->execute([$code, $title, $down, $up, $rateLimit, $days, $dRate, $cRate, $iptvBundled, $bqId, $bqName, $screens]);

        // Sync bandwidth limit to FreeRADIUS radgroupreply
        $pdo->prepare("DELETE FROM radgroupreply WHERE groupname = ? AND attribute = 'Mikrotik-Rate-Limit'")->execute([$code]);
        $pdo->prepare("INSERT INTO radgroupreply (groupname, attribute, op, value) VALUES (?, 'Mikrotik-Rate-Limit', '=', ?)")
            ->execute([$code, $rateLimit]);

        // MikroTik NAS IP Pool handling: if blank or 'MikroTik NAS Pool', remove Framed-Pool so MikroTik uses its own /ppp profile pool
        $framedPool = trim((string)($body['ip_pool'] ?? ''));
        $pdo->prepare("DELETE FROM radgroupreply WHERE groupname = ? AND attribute = 'Framed-Pool'")->execute([$code]);
        if ($framedPool !== '' && strcasecmp($framedPool, 'MikroTik NAS Pool') !== 0 && strcasecmp($framedPool, 'NAS Auto') !== 0) {
            $pdo->prepare("INSERT INTO radgroupreply (groupname, attribute, op, value) VALUES (?, 'Framed-Pool', '=', ?)")
                ->execute([$code, $framedPool]);
        }

        log_activity($user, 'Packages', "Created package {$code} ({$rateLimit})");
        json_response(['ok' => true, 'id' => (int)$pdo->lastInsertId()], 201);
    }

    json_response(['ok' => false, 'error' => 'Invalid entity'], 400);
}
