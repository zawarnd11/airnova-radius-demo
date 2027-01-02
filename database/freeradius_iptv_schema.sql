-- ============================================================================
-- AirNova ISP — FreeRADIUS 3.x + 3-Tier Reseller Billing + IPTV Sync Schema
-- Target OS : Ubuntu 22.04 / 24.04 LTS (MariaDB 10.6+ / MySQL 8.0+)
-- ============================================================================

CREATE DATABASE IF NOT EXISTS airnova_radius CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE airnova_radius;

-- ----------------------------------------------------------------------------
-- 1. FREERADIUS 3.x CORE TABLES (PPPoE / Hotspot / CoA / Accounting)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS nas (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nasname VARCHAR(128) NOT NULL,
  shortname VARCHAR(32) NOT NULL,
  type VARCHAR(30) DEFAULT 'other',
  ports INT DEFAULT 3799,
  secret VARCHAR(60) NOT NULL,
  server VARCHAR(64) DEFAULT NULL,
  community VARCHAR(50) DEFAULT NULL,
  description VARCHAR(200) DEFAULT 'MikroTik / Huawei BNG',
  INDEX idx_nasname (nasname)
);

CREATE TABLE IF NOT EXISTS radcheck (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(64) NOT NULL DEFAULT '',
  attribute VARCHAR(64) NOT NULL DEFAULT '',
  op CHAR(2) NOT NULL DEFAULT ':=',
  value VARCHAR(253) NOT NULL DEFAULT '',
  INDEX idx_radcheck_user (username(32))
);

CREATE TABLE IF NOT EXISTS radreply (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(64) NOT NULL DEFAULT '',
  attribute VARCHAR(64) NOT NULL DEFAULT '',
  op CHAR(2) NOT NULL DEFAULT '=',
  value VARCHAR(253) NOT NULL DEFAULT '',
  INDEX idx_radreply_user (username(32))
);

CREATE TABLE IF NOT EXISTS radgroupcheck (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  groupname VARCHAR(64) NOT NULL DEFAULT '',
  attribute VARCHAR(64) NOT NULL DEFAULT '',
  op CHAR(2) NOT NULL DEFAULT ':=',
  value VARCHAR(253) NOT NULL DEFAULT '',
  INDEX idx_radgroupcheck (groupname(32))
);

CREATE TABLE IF NOT EXISTS radgroupreply (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  groupname VARCHAR(64) NOT NULL DEFAULT '',
  attribute VARCHAR(64) NOT NULL DEFAULT '',
  op CHAR(2) NOT NULL DEFAULT '=',
  value VARCHAR(253) NOT NULL DEFAULT '',
  INDEX idx_radgroupreply (groupname(32))
);

CREATE TABLE IF NOT EXISTS radusergroup (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(64) NOT NULL DEFAULT '',
  groupname VARCHAR(64) NOT NULL DEFAULT '',
  priority INT NOT NULL DEFAULT 1,
  INDEX idx_radusergroup (username(32))
);

CREATE TABLE IF NOT EXISTS radacct (
  radacctid BIGINT(21) AUTO_INCREMENT PRIMARY KEY,
  acctsessionid VARCHAR(64) NOT NULL DEFAULT '',
  acctuniqueid VARCHAR(32) NOT NULL DEFAULT '',
  username VARCHAR(64) NOT NULL DEFAULT '',
  groupname VARCHAR(64) NOT NULL DEFAULT '',
  realm VARCHAR(64) DEFAULT '',
  nasipaddress VARCHAR(15) NOT NULL DEFAULT '',
  nasportid VARCHAR(32) DEFAULT NULL,
  nasporttype VARCHAR(32) DEFAULT NULL,
  acctstarttime DATETIME NULL DEFAULT NULL,
  acctupdatetime DATETIME NULL DEFAULT NULL,
  acctstoptime DATETIME NULL DEFAULT NULL,
  acctinterval INT(12) DEFAULT NULL,
  acctsessiontime INT(12) UNSIGNED DEFAULT NULL,
  acctauthentic VARCHAR(32) DEFAULT NULL,
  connectinfo_start VARCHAR(128) DEFAULT NULL,
  connectinfo_stop VARCHAR(128) DEFAULT NULL,
  acctinputoctets BIGINT(20) DEFAULT NULL,
  acctoutputoctets BIGINT(20) DEFAULT NULL,
  calledstationid VARCHAR(50) NOT NULL DEFAULT '',
  callingstationid VARCHAR(50) NOT NULL DEFAULT '',
  acctterminatecause VARCHAR(32) NOT NULL DEFAULT '',
  servicetype VARCHAR(32) DEFAULT NULL,
  framedprotocol VARCHAR(32) DEFAULT NULL,
  framedipaddress VARCHAR(15) NOT NULL DEFAULT '',
  framedipv6address VARCHAR(45) NOT NULL DEFAULT '',
  framedipv6prefix VARCHAR(45) NOT NULL DEFAULT '',
  framedinterfaceid VARCHAR(44) NOT NULL DEFAULT '',
  delegatedipv6prefix VARCHAR(45) NOT NULL DEFAULT '',
  class VARCHAR(64) DEFAULT NULL,
  UNIQUE KEY acctuniqueid (acctuniqueid),
  INDEX idx_radacct_user (username),
  INDEX idx_radacct_active (acctstoptime)
);

CREATE TABLE IF NOT EXISTS radpostauth (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(64) NOT NULL DEFAULT '',
  pass VARCHAR(64) NOT NULL DEFAULT '',
  reply VARCHAR(32) NOT NULL DEFAULT '',
  callingstationid VARCHAR(50) NOT NULL DEFAULT '',
  nasipaddress VARCHAR(45) NOT NULL DEFAULT '',
  reason VARCHAR(160) NOT NULL DEFAULT '',
  class VARCHAR(64) DEFAULT NULL,
  authdate TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  INDEX idx_postauth_user (username),
  INDEX idx_postauth_reply (reply)
);

-- ----------------------------------------------------------------------------
-- 2. MULTI-TIER RESELLER / DEALER / SUB-DEALER & HRM TABLES
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS resellers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  parent_id INT NULL,
  role ENUM('super_admin','dealer','sub_dealer') NOT NULL DEFAULT 'dealer',
  username VARCHAR(64) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  business_name VARCHAR(120) NOT NULL,
  contact_name VARCHAR(120) NULL,
  phone VARCHAR(30) NULL,
  area VARCHAR(120) NULL,
  city VARCHAR(60) NULL,
  wallet_balance DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  credit_limit DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  margin_percent DECIMAL(5,2) NOT NULL DEFAULT 10.00,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (parent_id) REFERENCES resellers(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS hrm_staff (
  id INT AUTO_INCREMENT PRIMARY KEY,
  reseller_id INT NOT NULL,
  full_name VARCHAR(120) NOT NULL,
  role ENUM('Recovery Officer','FTTH Technician','Billing Operator','Support') NOT NULL,
  phone VARCHAR(30) NOT NULL,
  assigned_area VARCHAR(120) NULL,
  collections_today DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (reseller_id) REFERENCES resellers(id) ON DELETE CASCADE
);

-- ----------------------------------------------------------------------------
-- 3. PACKAGES & INTERNET + IPTV BUNDLES
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS packages (
  id INT AUTO_INCREMENT PRIMARY KEY,
  profile_code VARCHAR(64) NOT NULL UNIQUE,
  title VARCHAR(120) NOT NULL,
  down_mbps INT NOT NULL,
  up_mbps INT NOT NULL,
  mikrotik_rate_limit VARCHAR(64) NOT NULL,
  validity_days INT NOT NULL DEFAULT 30,
  dealer_rate DECIMAL(10,2) NOT NULL,
  customer_rate DECIMAL(10,2) NOT NULL,
  iptv_bundled TINYINT(1) NOT NULL DEFAULT 0,
  iptv_bouquet_id VARCHAR(64) NULL,
  iptv_bouquet_name VARCHAR(120) NULL,
  iptv_max_screens TINYINT UNSIGNED NOT NULL DEFAULT 0,
  is_active TINYINT(1) NOT NULL DEFAULT 1
);

-- ----------------------------------------------------------------------------
-- 4. SUBSCRIBERS (CUSTOMERS), SCHEDULED PACKAGE CHANGE & PTA CNIC KYC
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS customers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  reseller_id INT NOT NULL,
  username VARCHAR(64) NOT NULL UNIQUE,
  pppoe_password VARCHAR(64) NOT NULL,
  full_name VARCHAR(120) NOT NULL,
  cnic VARCHAR(20) NULL,
  mobile VARCHAR(30) NOT NULL,
  email VARCHAR(120) NULL,
  address TEXT NULL,
  city VARCHAR(60) NULL,
  connection_type ENUM('Radius PPPoE','Hotspot','IPoE') NOT NULL DEFAULT 'Radius PPPoE',
  nas_id INT NULL,
  package_id INT NULL,
  scheduled_package_id INT NULL,                 -- For "Next Billing Date" Change Package!
  profile_status ENUM('REGISTERED','ACTIVE','EXPIRED','DISABLED') NOT NULL DEFAULT 'REGISTERED',
  balance DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  mac_address VARCHAR(32) NULL,
  expiration_at DATETIME NULL,
  expiry_slot ENUM('Morning','Afternoon','Evening','Midnight') NOT NULL DEFAULT 'Afternoon',
  last_renewed_at DATETIME NULL,
  last_renewed_by INT NULL,
  cnic_front_url VARCHAR(255) NULL,
  cnic_back_url VARCHAR(255) NULL,
  cnic_verified TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (reseller_id) REFERENCES resellers(id),
  FOREIGN KEY (nas_id) REFERENCES nas(id) ON DELETE SET NULL,
  FOREIGN KEY (package_id) REFERENCES packages(id) ON DELETE SET NULL,
  FOREIGN KEY (scheduled_package_id) REFERENCES packages(id) ON DELETE SET NULL,
  INDEX idx_cust_status (profile_status),
  INDEX idx_cust_expiry (expiration_at)
);

-- ----------------------------------------------------------------------------
-- 5. IPTV SUBSCRIPTIONS & SYNC QUEUE
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS iptv_subscriptions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  customer_id INT NOT NULL UNIQUE,
  iptv_external_id VARCHAR(120) NULL,
  iptv_username VARCHAR(64) NOT NULL UNIQUE,
  iptv_password VARCHAR(64) NOT NULL,
  bouquet_id VARCHAR(64) NULL,
  bouquet_name VARCHAR(120) NULL,
  max_screens TINYINT UNSIGNED NOT NULL DEFAULT 1,
  status ENUM('PENDING','ACTIVE','EXPIRED','DISABLED','UNLINKED') NOT NULL DEFAULT 'PENDING',
  expires_at DATETIME NULL,
  last_synced_at DATETIME NULL,
  FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS iptv_sync_queue (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  customer_id INT NULL,
  event_type ENUM('CREATE','RENEW','PKG_CHANGE','EXPIRE','DISABLE','PASS_SYNC','UNLINK','PING') NOT NULL,
  payload_json JSON NOT NULL,
  sync_status ENUM('QUEUED','SUCCESS','FAILED') NOT NULL DEFAULT 'QUEUED',
  attempts TINYINT UNSIGNED NOT NULL DEFAULT 0,
  last_error TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  processed_at DATETIME NULL,
  FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE SET NULL
);

-- ----------------------------------------------------------------------------
-- 6. 3-TIER SETTINGS STORAGE (Super Admin / Dealer / Sub-Dealer)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS system_settings (
  id INT AUTO_INCREMENT PRIMARY KEY,
  scope ENUM('super_admin','dealer','sub_dealer') NOT NULL,
  owner_id INT NOT NULL DEFAULT 0,               -- 0 for global super_admin, reseller.id for dealer/sub_dealer
  section VARCHAR(40) NOT NULL,
  settings_json JSON NOT NULL,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_scope_owner_section (scope, owner_id, section)
);

-- ----------------------------------------------------------------------------
-- 7. LEDGERS & AUDIT LOGS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS reseller_wallet_ledger (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  reseller_id INT NOT NULL,
  txn_type ENUM('CREDIT','DEBIT') NOT NULL,
  category VARCHAR(60) NOT NULL,
  ref_code VARCHAR(40) NOT NULL,
  description VARCHAR(255) NOT NULL,
  amount DECIMAL(12,2) NOT NULL,
  balance_after DECIMAL(12,2) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (reseller_id) REFERENCES resellers(id)
);

CREATE TABLE IF NOT EXISTS customer_ledger (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  customer_id INT NOT NULL,
  recorded_by INT NULL,
  description VARCHAR(255) NOT NULL,
  debit DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  credit DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  balance_after DECIMAL(12,2) NOT NULL,
  payment_method ENUM('Cash','JazzCash','EasyPaisa','Bank Transfer','System') DEFAULT 'System',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS activity_logs (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  actor_reseller_id INT NULL,
  actor_name VARCHAR(120) NOT NULL DEFAULT 'System',
  customer_id INT NULL,
  module VARCHAR(50) NOT NULL,
  action TEXT NOT NULL,
  ip_address VARCHAR(45) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_act_created (created_at)
);
