#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""上传项目文件到新服务器并安装依赖"""
import os
import sys
import tarfile
import time
import paramiko

HOST = '172.237.150.161'
USER = 'root'
PWD = 'HBCG4sExzu2WFGimACnE'
LOCAL = r'D:\空投APP制作'
TARBALL = os.path.join(os.environ.get('TEMP', '.'), 'airdrop-deploy.tar.gz')

INCLUDE = ['server.js', 'package.json', 'lib', 'public', 'data/db.json']

print('=== 1. 本地打包 ===')
with tarfile.open(TARBALL, 'w:gz') as tar:
    for item in INCLUDE:
        full = os.path.join(LOCAL, item)
        if os.path.exists(full):
            tar.add(full, arcname=item)
            print('  + ' + item)
        else:
            print('  ! 跳过（不存在）: ' + item)
size = os.path.getsize(TARBALL)
print(f'  包大小: {size / 1024 / 1024:.2f} MB')

print('\n=== 2. 上传 ===')
c = paramiko.SSHClient()
c.set_missing_host_key_policy(paramiko.AutoAddPolicy())
c.connect(HOST, 22, USER, PWD, timeout=25, banner_timeout=25, auth_timeout=25,
          look_for_keys=False, allow_agent=False)
sftp = c.open_sftp()
t0 = time.time()
sftp.put(TARBALL, '/tmp/airdrop.tar.gz')
print(f'  上传完成，用时 {time.time() - t0:.1f}s')
sftp.close()

print('\n=== 3. 解包 ===')
cmd = '''
cd /opt/airdrop
tar -xzf /tmp/airdrop.tar.gz
chown -R airdrop:airdrop /opt/airdrop
echo "--- 目录 ---"
ls -la /opt/airdrop
echo "--- data ---"
ls -la /opt/airdrop/data
'''
stdin, stdout, stderr = c.exec_command(cmd, timeout=120)
print(stdout.read().decode('utf-8', 'replace'))
err = stderr.read().decode('utf-8', 'replace')
if err.strip():
    print('[stderr]', err[:500])

print('=== 4. 安装依赖 ===')
cmd2 = '''
cd /opt/airdrop
npm install --omit=dev --no-audit --no-fund 2>&1 | tail -5
echo "--- 检查 ---"
ls node_modules 2>/dev/null | head -5 || echo "无 node_modules"
node -e "require('bcryptjs'); console.log('bcryptjs OK')" 2>&1
'''
stdin, stdout, stderr = c.exec_command(cmd2, timeout=300)
print(stdout.read().decode('utf-8', 'replace'))
err = stderr.read().decode('utf-8', 'replace')
if err.strip():
    print('[stderr]', err[:500])

c.close()
print('\n完成')
