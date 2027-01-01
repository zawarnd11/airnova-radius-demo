#!/usr/bin/env bash
# ============================================================================
# AirNova ISP — 1-Command Live Auto-Sync Repair / Enabler for Existing Ubuntu
# Run once on your Ubuntu server:
#   curl -sSL https://raw.githubusercontent.com/zawarnd11/airnova-radius-demo/main/ubuntu/enable_live_sync.sh | sudo bash
# ============================================================================
set -euo pipefail

if [[ $EUID -ne 0 ]]; then
  echo "Please run as root (sudo bash)"
  exit 1
fi

APP_DIR="/var/www/airnova-radius"
REPO_RAW="https://raw.githubusercontent.com/zawarnd11/airnova-radius-demo/main"

echo "[1/4] Updating live_sync_ubuntu.sh..."
mkdir -p "${APP_DIR}/ubuntu"
curl -fsSL "${REPO_RAW}/ubuntu/live_sync_ubuntu.sh" -o "${APP_DIR}/ubuntu/live_sync_ubuntu.sh"
chmod +x "${APP_DIR}/ubuntu/live_sync_ubuntu.sh"

echo "[2/4] Installing systemd boot + 30s live-sync services..."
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

echo "[3/4] Pulling latest GitHub updates right now (0% customer downtime)..."
/usr/bin/bash "${APP_DIR}/ubuntu/live_sync_ubuntu.sh"

echo "[4/4] Status check:"
echo "  Current Commit : $(git -C "${APP_DIR}" -c safe.directory="${APP_DIR}" log --oneline -1)"
echo "  Version File   : $(grep -E '"version"|"build"' "${APP_DIR}/version.json" 2>/dev/null | tr '\n' ' ')"
echo "  Sync Timer     : $(systemctl is-active airnova-live-sync.timer)"
echo "  Boot Auto-Sync : $(systemctl is-enabled airnova-live-sync-boot.service)"
echo ""
echo "DONE! Ab agar Ubuntu server band/offline bhi ho aur start ho, ya har 30s me,"
echo "saare updates automatic pull honge aur users ko 'What's New -> Update Now' dikhega!"
