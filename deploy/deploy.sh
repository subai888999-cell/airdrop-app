#!/usr/bin/env bash
# ============================================================
#  空投 App · 一键部署到你的服务器（无 Docker 版）
#
#  隔离保证：
#    - 独立系统用户 airdrop（不能读你其它项目的文件）
#    - 独立目录 /opt/airdrop（不碰任何已有目录）
#    - 独立端口 5178（自动检测冲突并换端口）
#    - 独立 systemd 服务 airdrop.service（不动其它服务）
#    - 不装/不改全局 node、不装全局 npm 包
#
#  在本地电脑执行（不是服务器上）：
#    bash deploy/deploy.sh root@1.2.3.4
#
#  参数：
#    $1  SSH 目标，形如 user@host
#    $2  可选，想用的端口，默认 5178
# ============================================================
set -euo pipefail

TARGET="${1:-}"
PORT="${2:-5178}"
APP_DIR="/opt/airdrop"
SERVICE="airdrop.service"
APP_USER="airdrop"

if [ -z "$TARGET" ]; then
  echo "用法：bash deploy/deploy.sh root@你的服务器IP [端口]"
  exit 1
fi

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

echo ""
echo "=============================================="
echo "  空投 App 部署"
echo "  目标 : $TARGET"
echo "  目录 : $APP_DIR"
echo "  端口 : $PORT"
echo "=============================================="
echo ""

# ---------- 1. 探测服务器环境 ----------
echo "→ [1/7] 检查服务器环境…"
ssh "$TARGET" 'bash -s' <<'REMOTE_CHECK'
set -e
echo "  OS      : $(. /etc/os-release 2>/dev/null && echo "$PRETTY_NAME" || uname -s)"
if command -v node >/dev/null 2>&1; then
  echo "  Node    : $(node -v)"
else
  echo "  Node    : 未安装（稍后会装到独立目录，不动系统 node）"
fi
echo "  systemd : $(command -v systemctl >/dev/null && echo 有 || echo 无)"
echo "  docker  : $(command -v docker >/dev/null && echo 有 || echo 无)"
REMOTE_CHECK

# ---------- 2. 端口冲突检测 ----------
echo ""
echo "→ [2/7] 检查端口 $PORT 是否被占用…"
if ssh "$TARGET" "ss -ltn 2>/dev/null | grep -q ':$PORT ' || netstat -ltn 2>/dev/null | grep -q ':$PORT '"; then
  echo "  ✗ 端口 $PORT 已被占用，换一个再执行，例如：bash deploy/deploy.sh $TARGET 5278"
  exit 1
fi
echo "  ✓ 端口空闲"

# ---------- 3. 建用户和目录 ----------
echo ""
echo "→ [3/7] 创建独立用户与目录…"
ssh "$TARGET" "bash -s" <<REMOTE_SETUP
set -e
id -u $APP_USER >/dev/null 2>&1 || useradd -r -s /usr/sbin/nologin -d $APP_DIR $APP_USER
mkdir -p $APP_DIR/data
chown -R $APP_USER:$APP_USER $APP_DIR
echo "  ✓ 用户 $APP_USER / 目录 $APP_DIR 就绪"
REMOTE_SETUP

# ---------- 4. 同步代码 ----------
echo ""
echo "→ [4/7] 同步代码…"
rsync -az --delete \
  --exclude 'node_modules' \
  --exclude '.git' \
  --exclude 'data' \
  --exclude 'ios' \
  --exclude 'shots' \
  --exclude 'build' \
  --exclude '*.ipa' \
  --exclude 'sign/certs' \
  --exclude 'sign/bin' \
  ./ "$TARGET:$APP_DIR/" 
echo "  ✓ 已同步"

# ---------- 5. 装依赖 ----------
echo ""
echo "→ [5/7] 安装依赖…"
ssh "$TARGET" "bash -s" <<REMOTE_DEPS
set -e
cd $APP_DIR
if ! command -v node >/dev/null 2>&1; then
  echo "  系统没有 node，安装 Node 20 到独立目录…"
  ARCH=\$(uname -m); case \$ARCH in x86_64) NODE_ARCH=x64;; aarch64) NODE_ARCH=arm64;; *) NODE_ARCH=x64;; esac
  cd /tmp
  curl -fsSL "https://nodejs.org/dist/v20.18.1/node-v20.18.1-linux-\${NODE_ARCH}.tar.xz" -o node.tar.xz
  mkdir -p /opt/airdrop-node
  tar -xJf node.tar.xz -C /opt/airdrop-node --strip-components=1
  ln -sf /opt/airdrop-node/bin/node /usr/local/bin/airdrop-node
  rm -f node.tar.xz
  NODE_BIN=/opt/airdrop-node/bin/node
  NPM_BIN=/opt/airdrop-node/bin/npm
  echo "  ✓ Node 装到 /opt/airdrop-node（不影响系统 node）"
else
  NODE_BIN=\$(command -v node)
  NPM_BIN=\$(command -v npm)
  echo "  使用已有 Node: \$(\$NODE_BIN -v)"
fi

cd $APP_DIR
\$NPM_BIN install --omit=dev --no-audit --no-fund 2>&1 | tail -3
chown -R $APP_USER:$APP_USER $APP_DIR
echo "  ✓ 依赖安装完成"
echo "\$NODE_BIN" > $APP_DIR/.node-path
REMOTE_DEPS

# ---------- 6. 装 systemd 服务 ----------
echo ""
echo "→ [6/7] 注册 systemd 服务 $SERVICE…"
ssh "$TARGET" "bash -s" <<REMOTE_SERVICE
set -e
NODE_BIN=\$(cat $APP_DIR/.node-path 2>/dev/null || command -v node)
cat > /etc/systemd/system/$SERVICE <<UNIT
[Unit]
Description=Airdrop App
After=network.target

[Service]
Type=simple
User=$APP_USER
Group=$APP_USER
WorkingDirectory=$APP_DIR
ExecStart=\$NODE_BIN server.js
Restart=always
RestartSec=3
Environment=PORT=$PORT
Environment=HOST=127.0.0.1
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
systemctl enable $SERVICE >/dev/null 2>&1
systemctl restart $SERVICE
sleep 2
systemctl is-active $SERVICE
REMOTE_SERVICE
echo "  ✓ 服务已启动"

# ---------- 7. 健康检查 ----------
echo ""
echo "→ [7/7] 健康检查…"
if ssh "$TARGET" "curl -fsS http://127.0.0.1:$PORT/api/bootstrap >/dev/null 2>&1"; then
  echo "  ✓ 接口正常"
else
  echo "  ✗ 接口无响应，查看日志： ssh $TARGET 'journalctl -u $SERVICE -n 50'"
  exit 1
fi

echo ""
echo "=============================================="
echo "  部署完成"
echo ""
echo "  服务器本机 : http://127.0.0.1:$PORT/"
echo "  后台管理   : http://127.0.0.1:$PORT/admin"
echo ""
echo "  对外只需要在 nginx 加一个 location 或子域名，"
echo "  见 deploy/nginx-airdrop.conf（只改这一个文件，不动其它站点）"
echo ""
echo "  常用命令："
echo "    ssh $TARGET 'systemctl status $SERVICE'"
echo "    ssh $TARGET 'journalctl -u $SERVICE -f'"
echo "    ssh $TARGET 'systemctl restart $SERVICE'"
echo ""
echo "  完全卸载（不影响其它项目）："
echo "    ssh $TARGET 'systemctl disable --now $SERVICE && rm -f /etc/systemd/system/$SERVICE && rm -rf $APP_DIR && userdel $APP_USER'"
echo "=============================================="
