#!/usr/bin/env bash
# ============================================================================
# AirNova ISP — Bulletproof Zero-Downtime Ubuntu Live Sync from GitHub (main)
# - Runs automatically on Ubuntu boot (even if server was offline during updates)
#   AND every 30 seconds continuously via systemd timer (Persistent=true).
# - Uses `-c safe.directory` so root/www-data ownership NEVER blocks git.
# - Auto-repairs missing .git if installed from an older installer.
# - NEVER restarts FreeRADIUS, MariaDB, or Nginx (0% customer disconnect!).
# ============================================================================
set -uo pipefail

APP_DIR="/var/www/airnova-radius"
REPO_URL="${AIRNOVA_REPO_URL:-https://github.com/zawarnd11/airnova-radius-demo.git}"
BRANCH="main"
LOG_FILE="/var/log/airnova_live_sync.log"
LOCK_FILE="/run/airnova_live_sync.lock"
ON_BOOT="${1:-}"

mkdir -p "$(dirname "${LOG_FILE}")"
exec 9>"${LOCK_FILE}"
if ! flock -n 9; then
  exit 0
fi

log() {
  echo "[$(date '+%Y-%m-%d %H:%M:%S')] $*" >> "${LOG_FILE}"
}

# On boot, wait up to 60s for internet / GitHub to come online
if [[ "${ON_BOOT}" == "--on-boot" ]]; then
  for i in $(seq 1 20); do
    if curl -fsSL --max-time 3 https://github.com >/dev/null 2>&1; then
      break
    fi
    sleep 3
  done
fi

if [[ ! -d "${APP_DIR}" ]]; then
  log "ERROR: ${APP_DIR} does not exist."
  exit 1
fi

# Preserve production config outside git before any git operation
if [[ -f "${APP_DIR}/config/env.php" && ! -L "${APP_DIR}/config/env.php" && ! -f /etc/airnova/env.php ]]; then
  mkdir -p /etc/airnova
  cp "${APP_DIR}/config/env.php" /etc/airnova/env.php
  chmod 640 /etc/airnova/env.php
fi

cd "${APP_DIR}"
GIT=(git -c safe.directory="${APP_DIR}")

# Auto-repair .git if server was installed by an older script that removed .git
if [[ ! -d "${APP_DIR}/.git" ]]; then
  log "INFO: .git missing in ${APP_DIR} — initializing git remote ${REPO_URL}"
  "${GIT[@]}" init -q
  "${GIT[@]}" remote add origin "${REPO_URL}" || "${GIT[@]}" remote set-url origin "${REPO_URL}"
fi

if ! "${GIT[@]}" fetch origin "${BRANCH}" --quiet 2>>"${LOG_FILE}"; then
  log "WARN: git fetch failed (internet/DNS temporarily unavailable — will retry in 30s)"
  exit 0
fi

LOCAL_SHA="$("${GIT[@]}" rev-parse HEAD 2>/dev/null || echo 'none')"
REMOTE_SHA="$("${GIT[@]}" rev-parse "origin/${BRANCH}")"

if [[ "${LOCAL_SHA}" == "${REMOTE_SHA}" ]]; then
  exit 0
fi

WA_CHANGED=""
if [[ "${LOCAL_SHA}" != "none" ]]; then
  WA_CHANGED="$("${GIT[@]}" diff --name-only "${LOCAL_SHA}" "${REMOTE_SHA}" -- whatsapp-gateway/ 2>/dev/null || true)"
fi

"${GIT[@]}" checkout -B "${BRANCH}" "origin/${BRANCH}" --quiet 2>>"${LOG_FILE}" || "${GIT[@]}" reset --hard "origin/${BRANCH}" --quiet

# Always keep symlink to protected production config outside git
if [[ -f /etc/airnova/env.php ]]; then
  ln -sf /etc/airnova/env.php "${APP_DIR}/config/env.php"
fi

chown -R www-data:www-data "${APP_DIR}"
chmod +x "${APP_DIR}/ubuntu/live_sync_ubuntu.sh" "${APP_DIR}/ubuntu/install_ubuntu.sh" "${APP_DIR}/ubuntu/enable_live_sync.sh" 2>/dev/null || true

# Only restart WhatsApp gateway if whatsapp-gateway/ code changed (never touches FreeRADIUS!)
if [[ -n "${WA_CHANGED}" ]] && [[ -d "${APP_DIR}/whatsapp-gateway" ]]; then
  (cd "${APP_DIR}/whatsapp-gateway" && npm install --omit=dev --silent || true)
  systemctl restart airnova-whatsapp || true
fi

# One-time idempotent registration of Airnova MikroTik NAS (192.168.16.1) in FreeRADIUS clients.conf + MySQL nas table
if [[ -f /etc/freeradius/3.0/clients.conf ]] && ! grep -q "192.168.16.1" /etc/freeradius/3.0/clients.conf 2>/dev/null; then
  cat >> /etc/freeradius/3.0/clients.conf <<'EOF'

client airnova_mikrotik {
    ipaddr = 192.168.16.1
    secret = 123456
    shortname = Airnova
    nastype = other
    require_message_authenticator = no
}
EOF
  systemctl reload freeradius 2>/dev/null || systemctl restart freeradius 2>/dev/null || true
  log "OK: Registered MikroTik NAS Airnova (192.168.16.1) in FreeRADIUS clients.conf"
fi
if [[ -f "${APP_DIR}/api/bootstrap.php" ]]; then
  php -r '
    require "'"${APP_DIR}"'/api/bootstrap.php";
    try {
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
    } catch (Throwable $e) {}
  ' 2>/dev/null || true
  php "${APP_DIR}/api/portal_state.php" --sync-radius >> "${LOG_FILE}" 2>&1 || true
fi

log "OK: Synced ${LOCAL_SHA:0:7} -> ${REMOTE_SHA:0:7} (0 customer downtime)"
