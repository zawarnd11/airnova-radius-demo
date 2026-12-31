#!/usr/bin/env bash
# ============================================================================
# AirNova ISP — Ubuntu 22.04 / 24.04 LTS Production Auto-Installer
# Installs: Nginx, PHP-FPM (+ MySQL/cURL), MariaDB, FreeRADIUS 3.x + SQL,
#           radclient (CoA/PoD), Schema + Seed, and Auto-Expire Cron Jobs.
# Usage: sudo bash ubuntu/install_ubuntu.sh
# ============================================================================
set -euo pipefail

if [[ $EUID -ne 0 ]]; then
  echo "Please run as root: sudo bash ubuntu/install_ubuntu.sh"
  exit 1
fi

APP_DIR="/var/www/airnova-radius"
SRC_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DB_NAME="airnova_radius"
DB_USER="airnova_rad"
DB_PASS="$(openssl rand -hex 14)"

echo "================================================================"
echo "  AirNova ISP — RADIUS + IPTV (PHP 8 + FreeRADIUS 3) Installer"
echo "================================================================"

echo "[1/6] Installing Nginx, PHP-FPM, MariaDB & FreeRADIUS 3..."
apt-get update -y
DEBIAN_FRONTEND=noninteractive apt-get install -y \
  nginx php-fpm php-mysql php-curl php-mbstring php-json php-cli \
  mariadb-server freeradius freeradius-mysql freeradius-utils curl unzip

PHP_SOCK="$(find /run/php /var/run/php -maxdepth 1 -name 'php*-fpm.sock' 2>/dev/null | head -n 1 || true)"
if [[ -z "$PHP_SOCK" ]]; then
  PHP_VER="$(php -r 'echo PHP_MAJOR_VERSION.".".PHP_MINOR_VERSION;')"
  systemctl enable --now "php${PHP_VER}-fpm"
  PHP_SOCK="/run/php/php${PHP_VER}-fpm.sock"
fi

echo "[2/6] Configuring MariaDB database & importing schema..."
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

mysql -u root "${DB_NAME}" < "${SRC_DIR}/database/freeradius_iptv_schema.sql"
mysql -u root "${DB_NAME}" < "${SRC_DIR}/database/seed_default_admin.sql"

echo "[3/6] Deploying PHP portal to ${APP_DIR}..."
mkdir -p "${APP_DIR}"
cp -r "${SRC_DIR}/." "${APP_DIR}/"
rm -rf "${APP_DIR}/.git"

cat > "${APP_DIR}/config/env.php" <<PHP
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

chown -R www-data:www-data "${APP_DIR}"
chmod 640 "${APP_DIR}/config/env.php"

echo "[4/6] Linking FreeRADIUS 3 SQL module..."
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
systemctl restart freeradius || true

echo "[5/6] Configuring Nginx..."
sed "s|unix:/run/php/php-fpm.sock|unix:${PHP_SOCK}|g" "${APP_DIR}/ubuntu/nginx-airnova.conf" > /etc/nginx/sites-available/airnova-radius
ln -sf /etc/nginx/sites-available/airnova-radius /etc/nginx/sites-enabled/airnova-radius
rm -f /etc/nginx/sites-enabled/default
nginx -t && systemctl reload nginx

echo "[6/6] Installing Ubuntu Cron Jobs (Auto-Expire & Scheduled Packages)..."
cat > /etc/cron.d/airnova-radius <<CRON
*/5 * * * * www-data /usr/bin/php ${APP_DIR}/cron/auto_expire.php >> /var/log/airnova_cron.log 2>&1
*/15 * * * * www-data /usr/bin/php ${APP_DIR}/cron/apply_scheduled_packages.php >> /var/log/airnova_cron.log 2>&1
CRON
chmod 644 /etc/cron.d/airnova-radius

SERVER_IP="$(hostname -I | awk '{print $1}')"
echo ""
echo "================================================================"
echo "  AirNova ISP RADIUS + IPTV Installed Successfully!"
echo "================================================================"
echo "  Portal URL     : http://${SERVER_IP}/login.php"
echo "  Super Admin    : superadmin / Admin@123  (CHANGE IMMEDIATELY!)"
echo "  Dealer         : dealer1    / Admin@123"
echo "  Sub-Dealer     : tarnol_net / Admin@123"
echo "  MySQL DB       : ${DB_NAME}  (User: ${DB_USER})"
echo "  Config File    : ${APP_DIR}/config/env.php"
echo "================================================================"
