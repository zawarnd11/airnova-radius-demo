#!/usr/bin/env bash
# ============================================================================
# AirNova ISP — Zero-Downtime Ubuntu Live Sync from GitHub (main)
# - Pulls updated web/PHP/JS/CSS files automatically every 30 seconds.
# - NEVER restarts FreeRADIUS, MariaDB, or Nginx (0% customer disconnect!).
# - Preserves /etc/airnova/env.php, database backups, and WhatsApp sessions.
# ============================================================================
set -euo pipefail

APP_DIR="/var/www/airnova-radius"
BRANCH="main"
LOG_FILE="/var/log/airnova_live_sync.log"

cd "${APP_DIR}" || exit 0
if [[ ! -d ".git" ]]; then
  exit 0
fi

git fetch origin "${BRANCH}" --quiet || exit 0
LOCAL_SHA="$(git rev-parse HEAD)"
REMOTE_SHA="$(git rev-parse "origin/${BRANCH}")"

if [[ "${LOCAL_SHA}" == "${REMOTE_SHA}" ]]; then
  exit 0
fi

WA_CHANGED="$(git diff --name-only "${LOCAL_SHA}" "${REMOTE_SHA}" -- whatsapp-gateway/ || true)"

git reset --hard "origin/${BRANCH}" --quiet

# Always keep symlink to protected production config outside git
if [[ -f /etc/airnova/env.php ]]; then
  ln -sf /etc/airnova/env.php "${APP_DIR}/config/env.php"
fi

chown -R www-data:www-data "${APP_DIR}"

# Only restart WhatsApp gateway if whatsapp-gateway/ code changed (never touches FreeRADIUS!)
if [[ -n "${WA_CHANGED}" ]] && [[ -d "${APP_DIR}/whatsapp-gateway" ]]; then
  (cd "${APP_DIR}/whatsapp-gateway" && npm install --omit=dev --silent || true)
  systemctl restart airnova-whatsapp || true
fi

echo "[$(date '+%Y-%m-%d %H:%M:%S')] Synced ${LOCAL_SHA:0:7} -> ${REMOTE_SHA:0:7} (0 customer downtime)" >> "${LOG_FILE}"
