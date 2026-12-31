-- ============================================================================
-- AirNova ISP — FreeRADIUS 3.x + Multi-Tier Reseller Billing + IPTV Sync Schema
-- Compatible with MySQL 8.0+ / MariaDB 10.6+
-- ============================================================================

CREATE DATABASE IF NOT EXISTS airnova_radius CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE airnova_radius;

-- ----------------------------------------------------------------------------
-- 1. STANDARD FREERADIUS 3.x CORE TABLES (PPPoE / Hotspot / CoA / Accounting)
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
  description VARCHAR(200) DEFAULT 'MikroTik / BNG NAS',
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
  radacctid BIGINT AUTO_INCREMENT PRIMARY KEY,
  acctsessionid VARCHAR(64) NOT NULL DEFAULT '',
  acctuniqueid VARCHAR(32) NOT NULL DEFAULT '',
  username VARCHAR(64) NOT NULL DEFAULT '',
  nasipaddress VARCHAR(15) NOT NULL DEFAULT '',
  acctstarttime DATETIME NULL DEFAULT NULL,
  acctupdatetime DATETIME NULL DEFAULT NULL,
  acctstoptime DATETIME NULL DEFAULT NULL,
  acctsessiontime INT UNSIGNED DEFAULT NULL,
  acctinputoctets BIGINT DEFAULT NULL,
  acctoutputoctets BIGINT DEFAULT NULL,
  calledstationid VARCHAR(50) NOT NULL DEFAULT '',
  callingstationid VARCHAR(50) NOT NULL DEFAULT '',
  acctterminatecause VARCHAR(32) NOT NULL DEFAULT '',
  framedipaddress VARCHAR(15) NOT NULL DEFAULT '',
  UNIQUE KEY acctuniqueid (acctuniqueid),
  INDEX idx_radacct_user (username),
  INDEX idx_radacct_active (acctstoptime)
);

CREATE TABLE IF NOT EXISTS radpostauth (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(64) NOT NULL DEFAULT '',
  pass VARCHAR(64) NOT NULL DEFAULT '',
  reply VARCHAR(32) NOT NULL DEFAULT '',
  authdate TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  INDEX idx_postauth_user (username)
);

-- ----------------------------------------------------------------------------
-- 2. MULTI-TIER RESELLER / DEALER / HRM HIERARCHY
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS resellers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  parent_id INT NULL,
  role ENUM('super_admin','master_dealer','dealer','sub_dealer') NOT NULL DEFAULT 'dealer',
  username VARCHAR(64) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  business_name VARCHAR(120) NOT NULL,
  brand_logo_url VARCHAR(255) NULL,
  area VARCHAR(120) NULL,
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
  role ENUM('recovery_officer','technician','billing_operator','support') NOT NULL,
  phone VARCHAR(30) NOT NULL,
  assigned_area VARCHAR(120) NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (reseller_id) REFERENCES resellers(id) ON DELETE CASCADE
);

-- ----------------------------------------------------------------------------
-- 3. PACKAGES & INTERNET + IPTV BUNDLE MAPPING
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS packages (
  id INT AUTO_INCREMENT PRIMARY KEY,
  profile_code VARCHAR(64) NOT NULL UNIQUE,      -- Matches radgroupreply.groupname
  title VARCHAR(120) NOT NULL,
  down_mbps INT NOT NULL,
  up_mbps INT NOT NULL,
  mikrotik_rate_limit VARCHAR(64) NOT NULL,      -- e.g. '15M/8M'
  validity_days INT NOT NULL DEFAULT 30,
  dealer_rate DECIMAL(10,2) NOT NULL,
  customer_rate DECIMAL(10,2) NOT NULL,
  iptv_bundled TINYINT(1) NOT NULL DEFAULT 0,
  iptv_bouquet_id VARCHAR(64) NULL,              -- External IPTV package/bouquet ID
  iptv_bouquet_name VARCHAR(120) NULL,
  iptv_max_screens TINYINT UNSIGNED NOT NULL DEFAULT 0,
  is_active TINYINT(1) NOT NULL DEFAULT 1
);

-- ----------------------------------------------------------------------------
-- 4. SUBSCRIBERS (CUSTOMERS) & PTA CNIC KYC
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS customers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  reseller_id INT NOT NULL,
  username VARCHAR(64) NOT NULL UNIQUE,          -- Matches radcheck.username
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
  profile_status ENUM('REGISTERED','ACTIVE','EXPIRED','DISABLED') NOT NULL DEFAULT 'REGISTERED',
  balance DECIMAL(12,2) NOT NULL DEFAULT 0.00,   -- Negative = customer owes dealer
  mac_address VARCHAR(32) NULL,
  expiration_at DATETIME NULL,                   -- Standard Pakistan ISP 12:00 PM expiry
  last_renewed_at DATETIME NULL,
  last_renewed_by INT NULL,
  cnic_front_url VARCHAR(255) NULL,
  cnic_back_url VARCHAR(255) NULL,
  cnic_verified TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (reseller_id) REFERENCES resellers(id),
  FOREIGN KEY (nas_id) REFERENCES nas(id) ON DELETE SET NULL,
  FOREIGN KEY (package_id) REFERENCES packages(id) ON DELETE SET NULL,
  INDEX idx_cust_status (profile_status),
  INDEX idx_cust_expiry (expiration_at)
);

-- ----------------------------------------------------------------------------
-- 5. IPTV LINKED SUBSCRIPTIONS & AUTO-SYNC WEBHOOK QUEUE
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS iptv_subscriptions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  customer_id INT NOT NULL UNIQUE,
  iptv_external_id VARCHAR(120) NULL,            -- ID inside your IPTV system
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
  customer_id INT NOT NULL,
  event_type ENUM('CREATE','RENEW','EXPIRE','DISABLE','PASS_SYNC','UNLINK') NOT NULL,
  payload_json JSON NOT NULL,
  sync_status ENUM('QUEUED','SUCCESS','FAILED') NOT NULL DEFAULT 'QUEUED',
  attempts TINYINT UNSIGNED NOT NULL DEFAULT 0,
  last_error TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  processed_at DATETIME NULL,
  FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
);

-- ----------------------------------------------------------------------------
-- 6. LEDGERS (DEALER WALLET + CUSTOMER LEDGER) & AUDIT LOGS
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
  customer_id INT NULL,
  module VARCHAR(50) NOT NULL,
  action TEXT NOT NULL,
  ip_address VARCHAR(45) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_act_created (created_at)
);
