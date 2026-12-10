#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""配置 systemd 服务并启动"""
import paramiko

HOST = '172.237.150.161'
USER = 'root'
PWD = 'HBCG4sExzu2WFGimACnE'
ADMIN_KEY = 'Hb9xQm4tVz7Kp2Lw8sRn3Dyf'   # 新服务器专用口令

UNIT = '''[Unit]
Description=Airdrop Info App
After=network.target

[Service]
Type=simple
User=airdrop
Group=airdrop
WorkingDirectory=/opt/airdrop
ExecStart=/usr/local/bin/node /opt/airdrop/server.js
Restart=always
RestartSec=3
Environment=NODE_ENV=production
Environment=PORT=5178
Environment=ADMIN_KEY=%s

# 安全加固
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=full
ProtectHome=true
ReadWritePaths=/opt/airdrop/data

StandardOutput=journal
StandardError=journal
SyslogIdentifier=airdrop

[Install]
WantedBy=multi-user.target
''' % ADMIN_KEY


def sh(cmd, timeout=180):
    c = paramiko.SSHClient()
    c.set_missing_host_key_policy(paramiko.AutoAddPolicy())
    c.connect(HOST, 22, USER, PWD, timeout=25, banner_timeout=25, auth_timeout=25,
              look_for_keys=False, allow_agent=False)
    stdin, stdout, stderr = c.exec_command(cmd, timeout=timeout)
    out = stdout.read().decode('utf-8', 'replace')
    err = stderr.read().decode('utf-8', 'replace')
    code = stdout.channel.recv_exit_status()
    c.close()
    return code, out, err


print('=== 1. 写入 systemd 服务 ===')
c = paramiko.SSHClient()
c.set_missing_host_key_policy(paramiko.AutoAddPolicy())
c.connect(HOST, 22, USER, PWD, timeout=25, banner_timeout=25, auth_timeout=25,
          look_for_keys=False, allow_agent=False)
sftp = c.open_sftp()
with sftp.file('/etc/systemd/system/airdrop.service', 'w') as f:
    f.write(UNIT)
sftp.close()
c.close()
print('  已写入 /etc/systemd/system/airdrop.service')

print('\n=== 2. 启动服务 ===')
code, out, err = sh('''
systemctl daemon-reload
systemctl enable airdrop >/dev/null 2>&1
systemctl restart airdrop
sleep 3
systemctl is-active airdrop
echo "--- 状态 ---"
systemctl status airdrop --no-pager -l | head -12
''', timeout=120)
print(out)
if err.strip():
    print('[stderr]', err[:400])

print('\n=== 3. 本机验证 ===')
code, out, err = sh('''
sleep 1
curl -s -o /dev/null -w "首页 %{http_code}\\n" http://127.0.0.1:5178/
curl -s http://127.0.0.1:5178/api/bootstrap | head -c 200; echo
echo "--- 端口 ---"
ss -tlnp | grep 5178
''')
print(out)

print('\n=== 4. 防火墙 ===')
code, out, err = sh('''
if command -v ufw >/dev/null 2>&1; then
  ufw status | head -3
  ufw allow 5178/tcp comment 'airdrop' >/dev/null 2>&1 && echo "ufw 已放行 5178"
fi
iptables -L INPUT -n 2>/dev/null | head -5 || echo "无 iptables 规则"
''')
print(out)
