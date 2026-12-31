-- ============================================================================
-- AirNova ISP — Initial Seed Data (Default Accounts, Packages, NAS & Settings)
-- Default Demo Password for all 3 accounts below: Admin@123
-- IMPORTANT: Change passwords immediately after first Ubuntu deployment!
-- ============================================================================
USE airnova_radius;

-- Password hash generated with PHP password_hash('Admin@123', PASSWORD_BCRYPT)
INSERT IGNORE INTO resellers (id, parent_id, role, username, password_hash, business_name, contact_name, phone, area, city, wallet_balance, credit_limit, margin_percent)
VALUES
  (1, NULL, 'super_admin', 'superadmin', '$2y$10$7UmBOwQLA8dKqiKlkyJk5.Pwi.t5qnfVDNjrfo3x1ybjaBYWSXG8a', 'AirNova ISP Master', 'ISP Super Admin', '051-111-247-668', 'Head Office', 'Islamabad', 500000.00, 0.00, 0.00),
  (2, 1,    'dealer',      'dealer1',    '$2y$10$7UmBOwQLA8dKqiKlkyJk5.Pwi.t5qnfVDNjrfo3x1ybjaBYWSXG8a', 'AirNova Islamabad Franchise', 'AirNova Main Dealer', '0300-5551234', 'Tarnol, Islamabad', 'Islamabad', 26482.00, 10000.00, 15.00),
  (3, 2,    'sub_dealer',  'tarnol_net', '$2y$10$7UmBOwQLA8dKqiKlkyJk5.Pwi.t5qnfVDNjrfo3x1ybjaBYWSXG8a', 'Tarnol Fiber Point', 'Tarnol Manager', '0312-4449988', 'Tarnol, Islamabad', 'Islamabad', 14200.00, 5000.00, 10.00);

INSERT IGNORE INTO nas (id, nasname, shortname, type, ports, secret, description) VALUES
  (1, '45.249.11.243', 'HW-ISB-09', 'other', 3799, 'airnova_radius_secret', 'Huawei BNG ME60'),
  (2, '103.255.4.12',  'MT-RWP-01', 'other', 3799, 'airnova_radius_secret', 'MikroTik CCR2216'),
  (3, '103.255.4.28',  'MT-TRN-02', 'other', 3799, 'airnova_radius_secret', 'MikroTik CCR1036');

INSERT IGNORE INTO packages (id, profile_code, title, down_mbps, up_mbps, mikrotik_rate_limit, validity_days, dealer_rate, customer_rate, iptv_bundled, iptv_bouquet_id, iptv_bouquet_name, iptv_max_screens) VALUES
  (1, 'DIS-12Mb-True',  '12 Mbps Fiber + IPTV Basic', 12, 6,  '6M/12M',  30, 1350.00, 1800.00, 1, 'BQ_BASIC',  'AirNova TV Basic (120 CH)',       1),
  (2, 'DIS-15Mb-True',  '15 Mbps Fiber + IPTV HD',    15, 8,  '8M/15M',  30, 1650.00, 2200.00, 1, 'BQ_STD_HD', 'AirNova TV Standard HD (280 CH)', 2),
  (3, 'DIS-25Mb-Pro',   '25 Mbps Pro + Sports IPTV',  25, 15, '15M/25M', 30, 2300.00, 3000.00, 1, 'BQ_SPORTS', 'AirNova Sports & Movies HD',      2),
  (4, 'DIS-50Mb-Ultra', '50 Mbps Ultra + 4K IPTV',    50, 25, '25M/50M', 30, 3400.00, 4500.00, 1, 'BQ_4K',     'AirNova Ultimate 4K (4 Screens)', 4),
  (5, 'NET-20Mb-Only',  '20 Mbps Internet Only',      20, 10, '10M/20M', 30, 1800.00, 2400.00, 0, NULL,        NULL,                              0);

-- FreeRADIUS Group Speed Profiles (MikroTik-Rate-Limit)
INSERT IGNORE INTO radgroupreply (groupname, attribute, op, value) VALUES
  ('DIS-12Mb-True',  'Mikrotik-Rate-Limit', '=', '6M/12M'),
  ('DIS-15Mb-True',  'Mikrotik-Rate-Limit', '=', '8M/15M'),
  ('DIS-25Mb-Pro',   'Mikrotik-Rate-Limit', '=', '15M/25M'),
  ('DIS-50Mb-Ultra', 'Mikrotik-Rate-Limit', '=', '25M/50M'),
  ('NET-20Mb-Only',  'Mikrotik-Rate-Limit', '=', '10M/20M');
