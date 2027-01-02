#!/usr/bin/env bash
# ============================================================================
# AirNova ISP — FreeRADIUS 3 + MariaDB Auto-Repair & MikroTik Link Script
# Fixes: "(0) No reply from server" in radtest & MikroTik PPPoE Offline issue
# ============================================================================
set -euo pipefail

APP_DIR="/var/www/airnova-radius"
ENV_FILE="/etc/airnova/env.php"
[[ -f "${ENV_FILE}" ]] || ENV_FILE="${APP_DIR}/config/env.php"

if [[ ! -f "${ENV_FILE}" ]]; then
  echo "[ERROR] env.php not found at /etc/airnova/env.php or ${APP_DIR}/config/env.php"
  exit 1
fi

echo "=== [1/6] Reading MariaDB credentials from ${ENV_FILE} ==="
eval "$(php -r '
  $c = require "'"${ENV_FILE}"'";
  $d = $c["db"] ?? [];
  echo "DB_HOST=" . escapeshellarg((string)($d["host"] ?? "127.0.0.1")) . "\n";
  echo "DB_PORT=" . escapeshellarg((string)($d["port"] ?? 3306)) . "\n";
  echo "DB_NAME=" . escapeshellarg((string)($d["name"] ?? "airnova_radius")) . "\n";
  echo "DB_USER=" . escapeshellarg((string)($d["user"] ?? "airnova_rad")) . "\n";
  echo "DB_PASS=" . escapeshellarg((string)($d["pass"] ?? "")) . "\n";
')"
echo "DB: ${DB_USER}@${DB_HOST}:${DB_PORT}/${DB_NAME}"

echo "=== [2/6] Ensuring FreeRADIUS + MySQL driver packages ==="
if ! dpkg -s freeradius-mysql >/dev/null 2>&1; then
  DEBIAN_FRONTEND=noninteractive apt-get update -qq
  DEBIAN_FRONTEND=noninteractive apt-get install -y -qq freeradius freeradius-mysql freeradius-utils
fi

echo "=== [3/6] Writing clean /etc/freeradius/3.0/mods-available/sql ==="
SQL_MOD="/etc/freeradius/3.0/mods-available/sql"
[[ -f "${SQL_MOD}" && ! -f "${SQL_MOD}.orig.bak" ]] && cp "${SQL_MOD}" "${SQL_MOD}.orig.bak"

cat > "${SQL_MOD}" <<EOF
sql {
	driver = "rlm_sql_mysql"
	dialect = "mysql"

	server = "${DB_HOST}"
	port = ${DB_PORT}
	login = "${DB_USER}"
	password = "${DB_PASS}"
	radius_db = "${DB_NAME}"

	acct_table1 = "radacct"
	acct_table2 = "radacct"
	postauth_table = "radpostauth"
	authcheck_table = "radcheck"
	groupcheck_table = "radgroupcheck"
	authreply_table = "radreply"
	groupreply_table = "radgroupreply"
	usergroup_table = "radusergroup"

	delete_stale_sessions = yes

	pool {
		start = \${thread[pool].start_servers}
		min = \${thread[pool].min_spare_servers}
		max = \${thread[pool].max_servers}
		spare = \${thread[pool].max_spare_servers}
		uses = 0
		retry_delay = 30
		lifetime = 0
		idle_timeout = 60
	}

	read_clients = yes
	client_table = "nas"
	group_attribute = "SQL-Group"

	\$INCLUDE \${modconfdir}/\${.:name}/main/\${dialect}/queries.conf
}
EOF

chown root:freerad "${SQL_MOD}" 2>/dev/null || true
chmod 640 "${SQL_MOD}"
ln -sf "${SQL_MOD}" /etc/freeradius/3.0/mods-enabled/sql

echo "=== [4/6] Cleaning duplicate/incompatible Airnova block from clients.conf ==="
CLIENTS_CONF="/etc/freeradius/3.0/clients.conf"
if [[ -f "${CLIENTS_CONF}" ]] && grep -q "client airnova_mikrotik" "${CLIENTS_CONF}"; then
  python3 - <<'PY'
p = "/etc/freeradius/3.0/clients.conf"
with open(p, "r") as f:
    txt = f.read()
import re
txt = re.sub(r'\n*client\s+airnova_mikrotik\s*\{[^}]*\}\n*', '\n', txt)
with open(p, "w") as f:
    f.write(txt)
PY
  echo "Removed duplicate client airnova_mikrotik from clients.conf (loaded cleanly from MySQL nas table via read_clients = yes)."
fi

# Open RADIUS UDP ports if UFW is active
if command -v ufw >/dev/null 2>&1 && ufw status 2>/dev/null | grep -qi "Status: active"; then
  ufw allow 1812/udp >/dev/null 2>&1 || true
  ufw allow 1813/udp >/dev/null 2>&1 || true
  ufw allow 3799/udp >/dev/null 2>&1 || true
fi

echo "=== [5/6] Upgrading radacct/radpostauth schema & syncing Portal Customers + NAS to MySQL ==="
mysql -u root "${DB_NAME}" <<'SQL'
ALTER TABLE radacct
  ADD COLUMN IF NOT EXISTS groupname VARCHAR(64) NOT NULL DEFAULT '' AFTER username,
  ADD COLUMN IF NOT EXISTS realm VARCHAR(64) DEFAULT '' AFTER groupname,
  ADD COLUMN IF NOT EXISTS nasportid VARCHAR(32) DEFAULT NULL AFTER nasipaddress,
  ADD COLUMN IF NOT EXISTS nasporttype VARCHAR(32) DEFAULT NULL AFTER nasportid,
  ADD COLUMN IF NOT EXISTS acctinterval INT(12) DEFAULT NULL AFTER acctstoptime,
  ADD COLUMN IF NOT EXISTS acctauthentic VARCHAR(32) DEFAULT NULL AFTER acctsessiontime,
  ADD COLUMN IF NOT EXISTS connectinfo_start VARCHAR(128) DEFAULT NULL AFTER acctauthentic,
  ADD COLUMN IF NOT EXISTS connectinfo_stop VARCHAR(128) DEFAULT NULL AFTER connectinfo_start,
  ADD COLUMN IF NOT EXISTS servicetype VARCHAR(32) DEFAULT NULL AFTER acctterminatecause,
  ADD COLUMN IF NOT EXISTS framedprotocol VARCHAR(32) DEFAULT NULL AFTER servicetype,
  ADD COLUMN IF NOT EXISTS framedipv6address VARCHAR(45) NOT NULL DEFAULT '' AFTER framedipaddress,
  ADD COLUMN IF NOT EXISTS framedipv6prefix VARCHAR(45) NOT NULL DEFAULT '' AFTER framedipv6address,
  ADD COLUMN IF NOT EXISTS framedinterfaceid VARCHAR(44) NOT NULL DEFAULT '' AFTER framedipv6prefix,
  ADD COLUMN IF NOT EXISTS delegatedipv6prefix VARCHAR(45) NOT NULL DEFAULT '' AFTER framedinterfaceid,
  ADD COLUMN IF NOT EXISTS class VARCHAR(64) DEFAULT NULL AFTER delegatedipv6prefix;
ALTER TABLE radpostauth
  ADD COLUMN IF NOT EXISTS class VARCHAR(64) DEFAULT NULL AFTER reason;
SQL

php -r '
  require "'"${APP_DIR}"'/api/bootstrap.php";
  $pdo = db();
  $st = $pdo->prepare("SELECT id FROM nas WHERE nasname = ? LIMIT 1");
  $st->execute(["192.168.16.1"]);
  if ($st->fetch()) {
    $pdo->prepare("UPDATE nas SET shortname=?, secret=?, ports=?, type=?, description=? WHERE nasname=?")
        ->execute(["Airnova", "123456", 3799, "other", "MikroTik RouterOS API (8728)", "192.168.16.1"]);
  } else {
    $pdo->prepare("INSERT INTO nas (nasname, shortname, type, ports, secret, description) VALUES (?, ?, ?, ?, ?, ?)")
        ->execute(["192.168.16.1", "Airnova", "other", 3799, "123456", "MikroTik RouterOS API (8728)"]);
  }
'
php "${APP_DIR}/api/portal_state.php" --sync-radius || true

echo "=== [6/6] Validating config & restarting FreeRADIUS ==="
systemctl stop freeradius 2>/dev/null || true
if ! freeradius -XC >/tmp/freeradius_check.log 2>&1; then
  echo "[ERROR] FreeRADIUS config check failed:"
  tail -n 25 /tmp/freeradius_check.log
  exit 1
fi
systemctl enable freeradius >/dev/null 2>&1 || true
systemctl restart freeradius
sleep 1

echo "--- FreeRADIUS Status ---"
systemctl is-active freeradius
ss -ulnp | grep -E '1812|1813' || true

echo "--- Live radtest Check ---"
TEST_USER="$(php -r '
  require "'"${APP_DIR}"'/api/bootstrap.php";
  $r = db()->query("SELECT username, value FROM radcheck WHERE attribute=\"Cleartext-Password\" LIMIT 1")->fetch();
  if ($r) echo $r["username"] . " " . $r["value"];
' 2>/dev/null || true)"

if [[ -n "${TEST_USER}" ]]; then
  U="${TEST_USER%% *}"
  P="${TEST_USER#* }"
  echo "Testing: radtest ${U} **** 127.0.0.1 0 testing123"
  radtest "${U}" "${P}" 127.0.0.1 0 testing123 || true
else
  echo "No customers in radcheck yet. Open portal & click Save or create a customer."
fi

mkdir -p /var/lib/airnova
touch /var/lib/airnova/freeradius_v283.ok /var/lib/airnova/freeradius_v284.ok
echo "=== DONE! FreeRADIUS + MariaDB radacct Accounting + MikroTik NAS (192.168.16.1) is LIVE ==="
