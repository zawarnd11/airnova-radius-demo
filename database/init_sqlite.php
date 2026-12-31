<?php
/**
 * AirNova ISP — Automatic Zero-Config SQLite Initializer for Windows PC Local Testing
 * Automatically creates tables & seeds demo Super Admin / Dealer / Sub-Dealer on first run.
 */
declare(strict_types=1);

function init_sqlite_schema(PDO $pdo): void {
    $pdo->exec("
        CREATE TABLE IF NOT EXISTS nas (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            nasname TEXT NOT NULL,
            shortname TEXT NOT NULL,
            type TEXT DEFAULT 'other',
            ports INTEGER DEFAULT 3799,
            secret TEXT NOT NULL,
            description TEXT DEFAULT 'MikroTik / Huawei BNG'
        );
        CREATE TABLE IF NOT EXISTS radcheck (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT NOT NULL,
            attribute TEXT NOT NULL,
            op TEXT DEFAULT ':=',
            value TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS radusergroup (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT NOT NULL,
            groupname TEXT NOT NULL,
            priority INTEGER DEFAULT 1
        );
        CREATE TABLE IF NOT EXISTS radgroupreply (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            groupname TEXT NOT NULL,
            attribute TEXT NOT NULL,
            op TEXT DEFAULT '=',
            value TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS radacct (
            radacctid INTEGER PRIMARY KEY AUTOINCREMENT,
            acctsessionid TEXT NOT NULL,
            acctuniqueid TEXT NOT NULL UNIQUE,
            username TEXT NOT NULL,
            nasipaddress TEXT NOT NULL,
            acctstarttime TEXT NULL,
            acctstoptime TEXT NULL,
            acctsessiontime INTEGER NULL,
            acctinputoctets INTEGER NULL,
            acctoutputoctets INTEGER NULL,
            callingstationid TEXT DEFAULT '',
            acctterminatecause TEXT DEFAULT '',
            framedipaddress TEXT DEFAULT ''
        );
        CREATE TABLE IF NOT EXISTS radpostauth (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT NOT NULL,
            pass TEXT DEFAULT '',
            reply TEXT NOT NULL,
            callingstationid TEXT DEFAULT '',
            nasipaddress TEXT DEFAULT '',
            reason TEXT DEFAULT '',
            authdate TEXT DEFAULT CURRENT_TIMESTAMP
        );
        CREATE TABLE IF NOT EXISTS resellers (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            parent_id INTEGER NULL,
            role TEXT NOT NULL DEFAULT 'dealer',
            username TEXT NOT NULL UNIQUE,
            password_hash TEXT NOT NULL,
            business_name TEXT NOT NULL,
            contact_name TEXT NULL,
            phone TEXT NULL,
            area TEXT NULL,
            city TEXT NULL,
            wallet_balance REAL NOT NULL DEFAULT 0,
            credit_limit REAL NOT NULL DEFAULT 0,
            margin_percent REAL NOT NULL DEFAULT 10,
            is_active INTEGER NOT NULL DEFAULT 1,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        );
        CREATE TABLE IF NOT EXISTS hrm_staff (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            reseller_id INTEGER NOT NULL,
            full_name TEXT NOT NULL,
            role TEXT NOT NULL,
            phone TEXT NOT NULL,
            assigned_area TEXT NULL,
            collections_today REAL DEFAULT 0,
            is_active INTEGER DEFAULT 1,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        );
        CREATE TABLE IF NOT EXISTS packages (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            profile_code TEXT NOT NULL UNIQUE,
            title TEXT NOT NULL,
            down_mbps INTEGER NOT NULL,
            up_mbps INTEGER NOT NULL,
            mikrotik_rate_limit TEXT NOT NULL,
            validity_days INTEGER DEFAULT 30,
            dealer_rate REAL NOT NULL,
            customer_rate REAL NOT NULL,
            iptv_bundled INTEGER DEFAULT 0,
            iptv_bouquet_id TEXT NULL,
            iptv_bouquet_name TEXT NULL,
            iptv_max_screens INTEGER DEFAULT 0,
            is_active INTEGER DEFAULT 1
        );
        CREATE TABLE IF NOT EXISTS customers (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            reseller_id INTEGER NOT NULL,
            username TEXT NOT NULL UNIQUE,
            pppoe_password TEXT NOT NULL,
            full_name TEXT NOT NULL,
            cnic TEXT NULL,
            mobile TEXT NOT NULL,
            email TEXT NULL,
            address TEXT NULL,
            city TEXT NULL,
            connection_type TEXT DEFAULT 'Radius PPPoE',
            nas_id INTEGER NULL,
            package_id INTEGER NULL,
            scheduled_package_id INTEGER NULL,
            profile_status TEXT DEFAULT 'REGISTERED',
            balance REAL DEFAULT 0,
            mac_address TEXT NULL,
            expiration_at TEXT NULL,
            expiry_slot TEXT DEFAULT 'Afternoon',
            last_renewed_at TEXT NULL,
            last_renewed_by INTEGER NULL,
            cnic_verified INTEGER DEFAULT 0,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        );
        CREATE TABLE IF NOT EXISTS iptv_subscriptions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            customer_id INTEGER NOT NULL UNIQUE,
            iptv_external_id TEXT NULL,
            iptv_username TEXT NOT NULL UNIQUE,
            iptv_password TEXT NOT NULL,
            bouquet_id TEXT NULL,
            bouquet_name TEXT NULL,
            max_screens INTEGER DEFAULT 1,
            status TEXT DEFAULT 'PENDING',
            expires_at TEXT NULL,
            last_synced_at TEXT NULL
        );
        CREATE TABLE IF NOT EXISTS iptv_sync_queue (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            customer_id INTEGER NULL,
            event_type TEXT NOT NULL,
            payload_json TEXT NOT NULL,
            sync_status TEXT DEFAULT 'QUEUED',
            attempts INTEGER DEFAULT 0,
            last_error TEXT NULL,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP,
            processed_at TEXT NULL
        );
        CREATE TABLE IF NOT EXISTS system_settings (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            scope TEXT NOT NULL,
            owner_id INTEGER NOT NULL DEFAULT 0,
            section TEXT NOT NULL,
            settings_json TEXT NOT NULL,
            updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
            UNIQUE(scope, owner_id, section)
        );
        CREATE TABLE IF NOT EXISTS reseller_wallet_ledger (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            reseller_id INTEGER NOT NULL,
            txn_type TEXT NOT NULL,
            category TEXT NOT NULL,
            ref_code TEXT NOT NULL,
            description TEXT NOT NULL,
            amount REAL NOT NULL,
            balance_after REAL NOT NULL,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        );
        CREATE TABLE IF NOT EXISTS customer_ledger (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            customer_id INTEGER NOT NULL,
            recorded_by INTEGER NULL,
            description TEXT NOT NULL,
            debit REAL DEFAULT 0,
            credit REAL DEFAULT 0,
            balance_after REAL NOT NULL,
            payment_method TEXT DEFAULT 'System',
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        );
        CREATE TABLE IF NOT EXISTS activity_logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            actor_reseller_id INTEGER NULL,
            actor_name TEXT DEFAULT 'System',
            customer_id INTEGER NULL,
            module TEXT NOT NULL,
            action TEXT NOT NULL,
            ip_address TEXT NULL,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        );
    ");

    // Seed default 3-tier accounts if empty (Password: Admin@123)
    $count = (int)$pdo->query('SELECT COUNT(*) FROM resellers')->fetchColumn();
    if ($count === 0) {
        $hash = password_hash('Admin@123', PASSWORD_BCRYPT);
        $ins = $pdo->prepare('INSERT INTO resellers (id, parent_id, role, username, password_hash, business_name, contact_name, phone, area, city, wallet_balance, credit_limit, margin_percent) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
        $ins->execute([1, null, 'super_admin', 'superadmin', $hash, 'AirNova ISP Master', 'ISP Super Admin', '051-111-247-668', 'Head Office', 'Islamabad', 500000, 0, 0]);
        $ins->execute([2, 1, 'dealer', 'dealer1', $hash, 'AirNova Islamabad Franchise', 'AirNova Main Dealer', '0300-5551234', 'Tarnol, Islamabad', 'Islamabad', 26482, 10000, 15]);
        $ins->execute([3, 2, 'sub_dealer', 'tarnol_net', $hash, 'Tarnol Fiber Point', 'Tarnol Manager', '0312-4449988', 'Tarnol, Islamabad', 'Islamabad', 14200, 5000, 10]);

        $pdo->exec("
            INSERT INTO nas (id, nasname, shortname, ports, secret, description) VALUES
            (1, '45.249.11.243', 'HW-ISB-09', 3799, 'airnova_radius_secret', 'Huawei BNG ME60'),
            (2, '103.255.4.12',  'MT-RWP-01', 3799, 'airnova_radius_secret', 'MikroTik CCR2216'),
            (3, '103.255.4.28',  'MT-TRN-02', 3799, 'airnova_radius_secret', 'MikroTik CCR1036');

            INSERT INTO packages (id, profile_code, title, down_mbps, up_mbps, mikrotik_rate_limit, validity_days, dealer_rate, customer_rate, iptv_bundled, iptv_bouquet_id, iptv_bouquet_name, iptv_max_screens) VALUES
            (1, 'DIS-12Mb-True',  '12 Mbps Fiber + IPTV Basic', 12, 6,  '6M/12M',  30, 1350, 1800, 1, 'BQ_BASIC',  'AirNova TV Basic (120 CH)',       1),
            (2, 'DIS-15Mb-True',  '15 Mbps Fiber + IPTV HD',    15, 8,  '8M/15M',  30, 1650, 2200, 1, 'BQ_STD_HD', 'AirNova TV Standard HD (280 CH)', 2),
            (3, 'DIS-25Mb-Pro',   '25 Mbps Pro + Sports IPTV',  25, 15, '15M/25M', 30, 2300, 3000, 1, 'BQ_SPORTS', 'AirNova Sports & Movies HD',      2),
            (4, 'DIS-50Mb-Ultra', '50 Mbps Ultra + 4K IPTV',    50, 25, '25M/50M', 30, 3400, 4500, 1, 'BQ_4K',     'AirNova Ultimate 4K (4 Screens)', 4),
            (5, 'NET-20Mb-Only',  '20 Mbps Internet Only',      20, 10, '10M/20M', 30, 1800, 2400, 0, NULL,        NULL,                              0);

            INSERT INTO customers (id, reseller_id, username, pppoe_password, full_name, cnic, mobile, email, address, city, nas_id, package_id, profile_status, balance, mac_address, expiration_at, cnic_verified) VALUES
            (1, 3, 'hamza_3011', 'demo1234', 'Hamza Raza', '37405-0001101-1', '0300-0001101', 'hamza@airnova.pk', 'Sector G-13/2, Street 14', 'Islamabad', 1, 1, 'ACTIVE', -1539, 'A4:2B:8C:11:4F:09', '2027-01-24 12:00:00', 1),
            (2, 2, 'bilal_4022', 'demo5678', 'Bilal Ahmed', '37405-0002202-3', '0311-0002202', 'bilal@airnova.pk', 'Commercial Market, Block B', 'Rawalpindi', 2, 2, 'ACTIVE', -1183, 'D8:47:32:90:AA:12', '2027-01-02 12:00:00', 1),
            (3, 3, 'usman_5033', 'user2026', 'Usman Farooq', '37405-0003303-5', '0321-0003303', 'usman@airnova.pk', 'Main GT Road, Tarnol', 'Islamabad', 1, NULL, 'REGISTERED', 0, NULL, NULL, 0);
        ");
    }
}
