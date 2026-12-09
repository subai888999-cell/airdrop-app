#!/bin/bash
# ============================================================
#  Airdrop App - server-side setup (isolated install)
#  - dedicated user: airdrop   (no shell, cannot read other projects)
#  - dedicated dir : /opt/airdrop
#  - dedicated port: 5178 (127.0.0.1 only by default)
#  - dedicated unit: airdrop.service
#  Does NOT touch: pm2 apps, BT panel vhosts, other node processes
# ============================================================
set -e

APP_DIR=/opt/airdrop
APP_USER=airdrop
SVC=airdrop.service
PORT=${PORT:-5178}
ADMIN_KEY=${ADMIN_KEY:-}
TARBALL=${TARBALL:-/tmp/airdrop.tar.gz}

echo "=============================================="
echo " Airdrop App install"
echo " dir=$APP_DIR  user=$APP_USER  port=$PORT"
echo "=============================================="

# ---------- 0. sanity ----------
if [ ! -f "$TARBALL" ]; then echo "[FAIL] tarball not found: $TARBALL"; exit 1; fi
if ss -ltn | grep -q ":$PORT "; then echo "[FAIL] port $PORT already in use"; exit 1; fi
NODE_BIN=$(command -v node)
if [ -z "$NODE_BIN" ]; then echo "[FAIL] node not found"; exit 1; fi
echo "[ok] node: $($NODE_BIN -v) at $NODE_BIN"
echo "[ok] port $PORT is free"

# ---------- 1. user ----------
if id -u $APP_USER >/dev/null 2>&1; then
  echo "[ok] user $APP_USER exists"
else
  useradd -r -s /usr/sbin/nologin -d $APP_DIR $APP_USER
  echo "[ok] user $APP_USER created"
fi

# ---------- 2. dir ----------
mkdir -p $APP_DIR/data
tar -xzf "$TARBALL" -C $APP_DIR
echo "[ok] code extracted to $APP_DIR"

# ---------- 3. deps ----------
cd $APP_DIR
if [ -f package-lock.json ]; then
  npm ci --omit=dev --no-audit --no-fund >/tmp/npm-install.log 2>&1 || npm install --omit=dev --no-audit --no-fund >>/tmp/npm-install.log 2>&1
else
  npm install --omit=dev --no-audit --no-fund >/tmp/npm-install.log 2>&1
fi
if [ ! -d node_modules/bcryptjs ]; then
  echo "[WARN] bcryptjs missing, check /tmp/npm-install.log"
  tail -5 /tmp/npm-install.log
else
  echo "[ok] bcryptjs installed"
fi

chown -R $APP_USER:$APP_USER $APP_DIR
chmod 750 $APP_DIR

# ---------- 4. admin key ----------
if [ -z "$ADMIN_KEY" ]; then
  ADMIN_KEY=$(head -c 18 /dev/urandom | base64 | tr -dc 'A-Za-z0-9' | head -c 20)
fi
echo "$ADMIN_KEY" > $APP_DIR/.admin_key
chown $APP_USER:$APP_USER $APP_DIR/.admin_key
chmod 600 $APP_DIR/.admin_key

# ---------- 5. systemd ----------
cat > /etc/systemd/system/$SVC <<UNIT
[Unit]
Description=Airdrop App (isolated)
After=network.target

[Service]
Type=simple
User=$APP_USER
Group=$APP_USER
WorkingDirectory=$APP_DIR
ExecStart=$NODE_BIN server.js
Restart=always
RestartSec=3
Environment=PORT=$PORT
Environment=HOST=0.0.0.0
Environment=ADMIN_KEY=$ADMIN_KEY
Environment=NODE_ENV=production
StandardOutput=journal
StandardError=journal
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=full
ProtectHome=true

[Install]
WantedBy=multi-user.target
UNIT

systemctl daemon-reload
systemctl enable $SVC >/dev/null 2>&1
systemctl restart $SVC
sleep 3

# ---------- 6. firewall ----------
if ufw status 2>/dev/null | grep -q "Status: active"; then
  ufw allow $PORT/tcp >/dev/null 2>&1 && echo "[ok] ufw allowed $PORT/tcp"
fi

# ---------- 7. health ----------
if systemctl is-active --quiet $SVC && curl -fsS "http://127.0.0.1:$PORT/api/bootstrap" >/dev/null 2>&1; then
  echo "[ok] service active and responding"
else
  echo "[FAIL] health check failed"
  systemctl status $SVC --no-pager -l | tail -20
  journalctl -u $SVC -n 30 --no-pager
  exit 1
fi

echo ""
echo "=============================================="
echo " DONE"
echo " local  : http://127.0.0.1:$PORT/"
echo " public : http://$(curl -s -4 ifconfig.me 2>/dev/null || echo YOUR_IP):$PORT/"
echo " admin  : /admin   key = $ADMIN_KEY"
echo "=============================================="
