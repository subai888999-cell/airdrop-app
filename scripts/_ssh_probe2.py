#!/usr/bin/env python
# -*- coding: utf-8 -*-
import socket
import paramiko

HOST = '172.237.150.161'
PWD = 'HBCG4sExzu2WFGimACnE'

# 1. 先看 SSH banner
print('[1] SSH banner:')
try:
    s = socket.create_connection((HOST, 22), timeout=8)
    s.settimeout(5)
    banner = s.recv(512).decode('utf-8', 'replace').strip()
    print('    ' + banner)
    s.close()
except Exception as e:
    print('    fail:', e)

# 2. 询问认证方式
print('[2] auth methods:')
try:
    t = paramiko.Transport((HOST, 22))
    t.start_client(timeout=10)
    try:
        t.auth_none('Administrator')
        print('    none auth OK (unusual)')
    except paramiko.BadAuthenticationType as e:
        print('    allowed:', ', '.join(e.allowed_types))
    except Exception as e:
        print('    ', type(e).__name__, e)
    t.close()
except Exception as e:
    print('    fail:', e)

# 3. 尝试用户名
print('[3] try passwords:')
for u in ['Administrator', 'root', 'ubuntu', 'admin']:
    c = paramiko.SSHClient()
    c.set_missing_host_key_policy(paramiko.AutoAddPolicy())
    try:
        c.connect(HOST, port=22, username=u, password=PWD,
                  timeout=12, banner_timeout=12, auth_timeout=12,
                  look_for_keys=False, allow_agent=False)
        _, out, _ = c.exec_command('whoami; uname -a')
        print('    OK user=' + u)
        print('    ' + out.read().decode('utf-8', 'replace').strip().replace('\n', ' | '))
        c.close()
        break
    except paramiko.AuthenticationException:
        print('    FAIL user=' + u + ' (auth rejected)')
    except Exception as e:
        print('    ERR user=' + u + ' ' + type(e).__name__)
    finally:
        try:
            c.close()
        except Exception:
            pass
