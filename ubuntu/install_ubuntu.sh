#!/usr/bin/env bash
# ============================================================================
# AirNova ISP — Ubuntu 22.04 / 24.04 LTS 1-Command Production Installer
# Installs:
#   - Nginx, PHP-FPM (+ MySQL/SQLite/cURL), MariaDB, FreeRADIUS 3 + SQL
#   - GitHub Zero-Downtime Live Auto-Sync (updates portal every 30s without
#     touching FreeRADIUS / MariaDB -> 0% customer disconnect!)
#   - Multi-Session WhatsApp QR Gateway (Node.js Baileys on 127.0.0.1:3099)
#   - Auto-Expire, Scheduled Packages, & Daily 03:00 AM Email Backup Cron
#
# 1-Command Easy Install (run on fresh Ubuntu VPS):
#   curl -sSL https://raw.githubusercontent.com/zawarnd11/airnova-radius-demo/main/ubuntu/install_ubuntu.sh | sudo bash
# ============================================================================
set -euo pipefail

if [[ $EUID -ne 0 ]]; then
  echo "Please run as root: sudo bash install_ubuntu.sh"
  exit 1
fi

REPO_URL="${AIRNOVA_REPO_URL:-https://github.com/zawarnd11/airnova-radius-demo.git}"
APP_DIR="/var/www/airnova-radius"
ETC_DIR="/etc/airnova"
DB_NAME="airnova_radius"
DB_USER="airnova_rad"
DB_PASS="$(openssl rand -hex 14)"

echo "================================================================"
echo "  AirNova ISP — Ubuntu 1-Command Production Installer"
echo "  (RADIUS + IPTV + OLT + Live GitHub Sync + WhatsApp QR Gateway)"
echo "================================================================"

echo "[1/8] Installing Nginx, PHP-FPM, MariaDB, FreeRADIUS 3, Git & Node.js..."
apt-get update -y
DEBIAN_FRONTEND=noninteractive apt-get install -y \
  nginx php-fpm php-mysql php-sqlite3 php-curl php-mbstring php-json php-cli \
  mariadb-server freeradius freeradius-mysql freeradius-utils git curl unzip ca-certificates gnupg

# Install Node.js 20 LTS for WhatsApp QR Gateway (if missing or < 18)
if ! command -v node >/dev/null 2>&1 || [[ "$(node -v | tr -d 'v' | cut -d. -f1)" -lt 18 ]]; then
  curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
  DEBIAN_FRONTEND=noninteractive apt-get install -y nodejs
fi

PHP_SOCK="$(find /run/php /var/run/php -maxdepth 1 -name 'php*-fpm.sock' 2>/dev/null | head -n 1 || true)"
if [[ -z "$PHP_SOCK" ]]; then
  PHP_VER="$(php -r 'echo PHP_MAJOR_VERSION.".".PHP_MINOR_VERSION;')"
  systemctl enable --now "php${PHP_VER}-fpm"
  PHP_SOCK="/run/php/php${PHP_VER}-fpm.sock"
fi

echo "[2/8] Cloning AirNova Portal from GitHub to ${APP_DIR}..."
if [[ -d "${APP_DIR}/.git" ]]; then
  (cd "${APP_DIR}" && git fetch origin main && git reset --hard origin/main)
else
  rm -rf "${APP_DIR}"
  git clone --branch main "${REPO_URL}" "${APP_DIR}"
fi
git config --global --add safe.directory "${APP_DIR}" || true

echo "[3/8] Configuring MariaDB database & importing schema..."
systemctl enable --now mariadb
mysql -u root <<SQL
CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER IF NOT EXISTS '${DB_USER}'@'localhost' IDENTIFIED BY '${DB_PASS}';
CREATE USER IF NOT EXISTS '${DB_USER}'@'127.0.0.1' IDENTIFIED BY '${DB_PASS}';
ALTER USER '${DB_USER}'@'localhost' IDENTIFIED BY '${DB_PASS}';
ALTER USER '${DB_USER}'@'127.0.0.1' IDENTIFIED BY '${DB_PASS}';
GRANT ALL PRIVILEGES ON \`${DB_NAME}\`.* TO '${DB_USER}'@'localhost';
GRANT ALL PRIVILEGES ON \`${DB_NAME}\`.* TO '${DB_USER}'@'127.0.0.1';
FLUSH PRIVILEGES;
SQL

mysql -u root "${DB_NAME}" < "${APP_DIR}/database/freeradius_iptv_schema.sql"
mysql -u root "${DB_NAME}" < "${APP_DIR}/database/seed_default_admin.sql" || true

echo "[4/8] Creating protected config at ${ETC_DIR}/env.php (safe during live-sync)..."
mkdir -p "${ETC_DIR}" "${APP_DIR}/database/backups" "${APP_DIR}/whatsapp-gateway/sessions"
if [[ ! -f "${ETC_DIR}/env.php" ]]; then
cat > "${ETC_DIR}/env.php" <<PHP
<?php
return [
    'app_name' => 'AirNova ISP',
    'app_env'  => 'production',
    'timezone' => 'Asia/Karachi',
    'db' => [
        'driver' => 'mysql',
        'host' => '127.0.0.1',
        'port' => 3306,
        'name' => '${DB_NAME}',
        'user' => '${DB_USER}',
        'pass' => '${DB_PASS}',
    ],
    'radius' => [
        'radclient_bin' => '/usr/bin/radclient',
        'default_coa_port' => 3799,
        'expired_pool' => 'expired_walled_garden',
    ],
    'whatsapp' => [
        'gateway_url' => 'http://127.0.0.1:3099',
    ],
    'iptv' => [
        'enabled' => true,
        'mode' => 'webhook',
        'api_url' => 'https://iptv.airnova.pk:8443/api/v2/radius-sync',
        'api_secret' => 'CHANGE_ME_IPTV_API_SECRET',
        'timeout_sec' => 8,
        'shared_db' => [
            'host' => '127.0.0.1',
            'port' => 3306,
            'name' => 'airnova_iptv',
            'user' => 'iptv_user',
            'pass' => 'CHANGE_ME',
            'users_table' => 'users',
        ],
    ],
];
PHP
fi
ln -sf "${ETC_DIR}/env.php" "${APP_DIR}/config/env.php"
chown -R www-data:www-data "${APP_DIR}" "${ETC_DIR}"
chmod 640 "${ETC_DIR}/env.php"

echo "[5/8] Linking FreeRADIUS 3 SQL module..."
ln -sf /etc/freeradius/3.0/mods-available/sql /etc/freeradius/3.0/mods-enabled/sql
SQL_MOD="/etc/freeradius/3.0/mods-available/sql"
if [[ -f "$SQL_MOD" ]]; then
  sed -i 's/driver = "rlm_sql_null"/driver = "rlm_sql_mysql"/' "$SQL_MOD"
  sed -i 's/dialect = "sqlite"/dialect = "mysql"/' "$SQL_MOD"
  sed -i "s/#\s*server = \"localhost\"/server = \"127.0.0.1\"/" "$SQL_MOD"
  sed -i "s/#\s*login = \"radius\"/login = \"${DB_USER}\"/" "$SQL_MOD"
  sed -i "s/#\s*password = \"radpass\"/password = \"${DB_PASS}\"/" "$SQL_MOD"
  sed -i "s/radius_db = \"radius\"/radius_db = \"${DB_NAME}\"/" "$SQL_MOD"
  sed -i 's/#\s*read_clients = yes/read_clients = yes/' "$SQL_MOD"
fi
systemctl enable --now freeradius || true
systemctl restart freeradius || true

echo "[6/8] Installing & starting WhatsApp QR Gateway (airnova-whatsapp.service)..."
(cd "${APP_DIR}/whatsapp-gateway" && npm install --omit=dev)
chown -R www-data:www-data "${APP_DIR}/whatsapp-gateway"
cat > /etc/systemd/system/airnova-whatsapp.service <<UNIT
[Unit]
Description=AirNova ISP Multi-Session WhatsApp QR Gateway
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=www-data
WorkingDirectory=${APP_DIR}/whatsapp-gateway
Environment=WA_PORT=3099
Environment=WA_HOST=127.0.0.1
Environment=WA_SESSIONS_DIR=/var/lib/airnova-whatsapp-sessions
ExecStartPre=/bin/mkdir -p /var/lib/airnova-whatsapp-sessions
ExecStart=/usr/bin/node ${APP_DIR}/whatsapp-gateway/server.js
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
UNIT
mkdir -p /var/lib/airnova-whatsapp-sessions
chown -R www-data:www-data /var/lib/airnova-whatsapp-sessions
systemctl daemon-reload
systemctl enable --now airnova-whatsapp

echo "[7/8] Configuring Nginx strictly on Port 80 & Zero-Downtime GitHub Live Auto-Sync..."
# Free Port 80 if Apache2 is preinstalled on Ubuntu
if systemctl is-active --quiet apache2 2>/dev/null; then
  systemctl stop apache2 || true
  systemctl disable apache2 || true
fi
sed "s|unix:/run/php/php-fpm.sock|unix:${PHP_SOCK}|g" "${APP_DIR}/ubuntu/nginx-airnova.conf" > /etc/nginx/sites-available/airnova-radius
ln -sf /etc/nginx/sites-available/airnova-radius /etc/nginx/sites-enabled/airnova-radius
rm -f /etc/nginx/sites-enabled/default
nginx -t && systemctl enable --now nginx && systemctl reload nginx

# Open Port 80 (HTTP) + RADIUS UDP ports (1812, 1813, 3799) if UFW firewall is active
if command -v ufw >/dev/null 2>&1 && ufw status | grep -qi "Status: active"; then
  ufw allow 80/tcp || true
  ufw allow 1812/udp || true
  ufw allow 1813/udp || true
  ufw allow 3799/udp || true
fi

chmod +x "${APP_DIR}/ubuntu/live_sync_ubuntu.sh" "${APP_DIR}/ubuntu/enable_live_sync.sh"
cat > /etc/systemd/system/airnova-live-sync.service <<UNIT
[Unit]
Description=AirNova ISP Zero-Downtime GitHub Live Sync
After=network-online.target
Wants=network-online.target

[Service]
Type=oneshot
ExecStart=/usr/bin/bash ${APP_DIR}/ubuntu/live_sync_ubuntu.sh
UNIT

cat > /etc/systemd/system/airnova-live-sync-boot.service <<UNIT
[Unit]
Description=AirNova ISP Auto-Sync Immediately on Server Boot
After=network-online.target
Wants=network-online.target

[Service]
Type=oneshot
ExecStart=/usr/bin/bash ${APP_DIR}/ubuntu/live_sync_ubuntu.sh --on-boot

[Install]
WantedBy=multi-user.target
UNIT

cat > /etc/systemd/system/airnova-live-sync.timer <<TIMER
[Unit]
Description=Run AirNova Zero-Downtime GitHub Live Sync every 30s

[Timer]
OnBootSec=15s
OnUnitActiveSec=30s
Persistent=true
Unit=airnova-live-sync.service

[Install]
WantedBy=timers.target
TIMER

systemctl daemon-reload
systemctl enable airnova-live-sync-boot.service
systemctl enable --now airnova-live-sync.timer

echo "[8/8] Installing Cron Jobs (Auto-Expire, Scheduled Packages, WhatsApp Reminders, Daily Email Backup)..."
cat > /etc/cron.d/airnova-radius <<CRON
*/5 * * * * www-data /usr/bin/php ${APP_DIR}/cron/auto_expire.php >> /var/log/airnova_cron.log 2>&1
*/15 * * * * www-data /usr/bin/php ${APP_DIR}/cron/apply_scheduled_packages.php >> /var/log/airnova_cron.log 2>&1
0 10 * * * www-data /usr/bin/php ${APP_DIR}/cron/whatsapp_reminders.php >> /var/log/airnova_wa_cron.log 2>&1
0 3 * * * www-data /usr/bin/php ${APP_DIR}/api/alerts_backup.php --daily-backup >> /var/log/airnova_backup.log 2>&1
CRON
chmod 644 /etc/cron.d/airnova-radius

SERVER_IP="$(hostname -I | awk '{print $1}')"
echo ""
echo "================================================================"
echo "  AirNova ISP Installed Successfully on Ubuntu (Port 80 Only)!"
echo "================================================================"
echo "  Portal URL       : http://${SERVER_IP}/"
echo "  Login Page       : http://${SERVER_IP}/login.php"
echo "  Web Port         : 80 (HTTP only; WhatsApp API proxied via /wa-api/)"
echo "  RADIUS Ports     : UDP 1812 (Auth), 1813 (Acct), 3799 (CoA)"
echo "  Super Admin      : superadmin / Admin@123  (CHANGE IMMEDIATELY!)"
echo "  Live Auto-Sync   : ACTIVE (every 30s from GitHub main, 0% downtime)"
echo "  Daily Backup     : 03:00 AM daily -> /var/log/airnova_backup.log"
echo "  Protected Config : ${ETC_DIR}/env.php"
echo "================================================================"
