#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""尝试多种用户名组合"""
import paramiko
import time

HOST = '172.237.150.161'
PWD = 'HBCG4sExzu2WFGimACnE'

USERS = ['Administrator', 'administrator', 'root', 'admin', 'ubuntu', 'debian', 'centos', 'ec2-user', 'opc', 'azureuser']

for u in USERS:
    c = paramiko.SSHClient()
    c.set_missing_host_key_policy(paramiko.AutoAddPolicy())
    try:
        c.connect(HOST, port=22, username=u, password=PWD,
                  timeout=12, banner_timeout=12, auth_timeout=12,
                  look_for_keys=False, allow_agent=False)
        stdin, stdout, stderr = c.exec_command('whoami; uname -a')
        out = stdout.read().decode('utf-8', 'replace').strip()
        print(f'  ✓ 成功: {u}')
        print('    ' + out.replace('\n', '\n    '))
        c.close()
        break
    except paramiko.AuthenticationException:
        print(f'  ✗ {u} 密码错误')
    except Exception as e:
        print(f'  ? {u} {type(e).__name__}: {e}')
        time.sleep(1)
    finally:
        try:
            c.close()
        except Exception:
            pass
else:
    print('\n  所有用户名都失败')
