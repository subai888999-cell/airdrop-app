#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""新服务器部署：安装 Node.js 20 + 创建用户目录"""
import paramiko
import sys

HOST = '172.237.150.161'
USER = 'root'
PWD = 'HBCG4sExzu2WFGimACnE'


def sh(cmd, timeout=600, show=True):
    c = paramiko.SSHClient()
    c.set_missing_host_key_policy(paramiko.AutoAddPolicy())
    c.connect(HOST, 22, USER, PWD, timeout=25, banner_timeout=25, auth_timeout=25,
              look_for_keys=False, allow_agent=False)
    stdin, stdout, stderr = c.exec_command(cmd, timeout=timeout)
    out = stdout.read().decode('utf-8', 'replace')
    err = stderr.read().decode('utf-8', 'replace')
    code = stdout.channel.recv_exit_status()
    c.close()
    if show:
        if out.strip():
            print(out.rstrip())
        if err.strip():
            print('[stderr]', err.rstrip()[:800])
    return code, out, err


print('=== 1. 安装 Node.js 20 ===')
code, out, _ = sh('''
if command -v node >/dev/null 2>&1; then
  echo "已安装: $(node -v)"; exit 0
fi
cd /tmp
ARCH=$(uname -m)
if [ "$ARCH" = "x86_64" ]; then NARCH=x64; else NARCH=arm64; fi
VER=v20.18.1
curl -fsSL --retry 3 -o node.tar.xz "https://nodejs.org/dist/${VER}/node-${VER}-linux-${NARCH}.tar.xz" || echo DOWNLOAD_FAIL
if [ -f node.tar.xz ]; then
  tar -xJf node.tar.xz -C /usr/local --strip-components=1 --exclude='*/CHANGELOG.md' --exclude='*/LICENSE' --exclude='*/README.md'
  rm -f node.tar.xz
  echo "node $(node -v) / npm $(npm -v)"
else
  echo "下载失败"
fi
''', timeout=300)
if 'node v' not in out:
    print('!! Node 安装可能失败')

print('\n=== 2. 创建用户与目录 ===')
sh('''
id airdrop >/dev/null 2>&1 || useradd -r -m -s /usr/sbin/nologin airdrop
mkdir -p /opt/airdrop/data /opt/airdrop/public /opt/airdrop/lib
chown -R airdrop:airdrop /opt/airdrop
echo "user: $(id airdrop)"
ls -ld /opt/airdrop
''')

print('\n=== 3. 环境确认 ===')
sh('node -v; npm -v; echo "---"; ls -la /opt/airdrop')
