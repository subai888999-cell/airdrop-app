# 部署到你的服务器

三种方式，按"对现有项目的影响"从低到高排。

---

## 隔离保证（三种方式都成立）

| 项目 | 做法 |
|---|---|
| 进程 | 独立 systemd 服务 `airdrop.service` / 独立容器 `airdrop-app`，不共享任何进程 |
| 用户 | 专用系统用户 `airdrop`，没有 shell，读不到你其它项目的目录 |
| 目录 | 只在 `/opt/airdrop` 里写，不碰 `/var/www`、`/home/xxx` 等已有路径 |
| 端口 | 默认 5178，**只绑 127.0.0.1**，公网访问不到；部署脚本会先检测端口冲突，冲突直接退出 |
| 依赖 | 不装全局 npm 包；系统没有 Node 时，装到 `/opt/airdrop-node`，**不动系统 node** |
| 配置 | nginx 只加一个独立 `conf.d/airdrop.conf` 文件，或在你现有 server 块里加一个 `location`，其它配置零改动 |
| 数据 | 全部在 `/opt/airdrop/data/db.json`，独立文件 |

**卸载是一行命令，删干净不留尾巴**（见文末）。

---

## 方式 A · 一键脚本（推荐，没有 Docker 也能用）

在**你自己的电脑上**执行：

```bash
bash deploy/deploy.sh root@你的服务器IP
```

脚本会依次做 7 件事，每一步都会打印结果：

1. 探测服务器环境（OS / Node / systemd / Docker）
2. **检测端口 5178 是否被占用**，被占用就直接退出
3. 创建 `airdrop` 用户和 `/opt/airdrop` 目录
4. rsync 同步代码（自动排除 `node_modules`、`ios/`、`data/`、证书）
5. 装依赖（系统没 Node 就装到 `/opt/airdrop-node`，不污染系统）
6. 注册并启动 systemd 服务
7. 健康检查

跑完访问 `http://服务器IP:5178/` 验证一下，然后看下一步配 nginx。

**换端口**：

```bash
bash deploy/deploy.sh root@1.2.3.4 5278
```

---

## 方式 B · Docker（服务器已有 Docker 时最干净）

```bash
ssh root@你的服务器

mkdir -p /opt/airdrop && cd /opt/airdrop
# 把项目传上去（或用 git clone）

cd deploy
cp .env.example .env
vi .env                    # 改端口和后台口令
docker compose up -d --build

docker compose logs -f     # 看日志
```

容器特点：

- 只映射 `127.0.0.1:5178`，外网访问不到
- 独立 bridge 网络 `airdrop-net`，和你其它容器不通
- 数据卷挂在 `/opt/airdrop/deploy/data`，重建容器不丢
- 日志限制 10MB × 3 份，不会把磁盘写满
- 非 root 运行 + healthcheck

---

## 方式 C · 手动（完全可控，适合你已有 Node 环境）

```bash
ssh root@你的服务器

useradd -r -s /usr/sbin/nologin -d /opt/airdrop airdrop
mkdir -p /opt/airdrop/data

# 本地同步
rsync -az --exclude node_modules --exclude ios --exclude data ./ root@IP:/opt/airdrop/

ssh root@IP
cd /opt/airdrop
npm install --omit=dev
chown -R airdrop:airdrop /opt/airdrop
```

然后写 `/etc/systemd/system/airdrop.service`：

```ini
[Unit]
Description=Airdrop App
After=network.target

[Service]
Type=simple
User=airdrop
WorkingDirectory=/opt/airdrop
ExecStart=/usr/bin/node server.js
Restart=always
RestartSec=3
Environment=PORT=5178
Environment=HOST=127.0.0.1
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=full
ProtectHome=true

[Install]
WantedBy=multi-user.target
```

```bash
systemctl daemon-reload
systemctl enable --now airdrop
systemctl status airdrop
```

---

## 对外暴露（nginx）

服务默认只监听 `127.0.0.1`，公网访问不到，必须经 nginx。两种接法见 [`nginx-airdrop.conf`](nginx-airdrop.conf)：

**方案 A · 子域名（推荐）**
新建 `/etc/nginx/conf.d/airdrop.conf`，`server_name airdrop.你的域名.com`，然后 `certbot --nginx -d airdrop.你的域名.com`。完全不碰你现有的 server 块。

**方案 B · 子路径**
在你现有 server 块里**加一个 `location /airdrop/`**，其它一行不动。

改完先 `nginx -t` 测配置（不会影响线上），没问题再 `nginx -s reload`（平滑重载，其它站点不中断）。

---

## 部署后要做的事

1. **改后台口令**：`.env` 里 `AIRDROP_ADMIN_KEY`，或 systemd 的 `Environment=ADMIN_KEY=xxx`
2. **App 里改服务器地址**：iOS「我的 → 设置 → 服务器」填你的域名
3. **数据备份**：`/opt/airdrop/data/db.json` 拷走就行
4. **UDID 收集**：`/udid.mobileconfig` 要求 https，装完 nginx + 证书才能用

---

## 常用运维命令

```bash
ssh root@IP 'systemctl status airdrop'        # 状态
ssh root@IP 'journalctl -u airdrop -f'        # 实时日志
ssh root@IP 'systemctl restart airdrop'       # 重启
ssh root@IP 'journalctl -u airdrop -n 100'    # 最近 100 行

# 更新代码
bash deploy/deploy.sh root@IP                 # 重跑一遍即可

# Docker 版
docker compose restart
docker compose down && docker compose up -d --build
```

## 彻底卸载（不留痕迹）

```bash
# 方式 A / C
ssh root@IP 'systemctl disable --now airdrop && rm -f /etc/systemd/system/airdrop.service && systemctl daemon-reload && rm -rf /opt/airdrop && userdel airdrop && rm -rf /opt/airdrop-node'

# 方式 B
cd /opt/airdrop/deploy && docker compose down -v && docker rmi airdrop-app:latest && rm -rf /opt/airdrop
```

删完和你没部署过一样，其它项目完全不受影响。
