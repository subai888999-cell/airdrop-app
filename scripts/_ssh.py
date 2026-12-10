#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""SSH 远程执行辅助脚本（带重试与超时）"""
import sys
import paramiko

HOST = '172.237.150.161'
USER = 'root'
PWD = 'HBCG4sExzu2WFGimACnE'


def run(cmd, timeout=120):
    c = paramiko.SSHClient()
    c.set_missing_host_key_policy(paramiko.AutoAddPolicy())
    c.connect(HOST, port=22, username=USER, password=PWD,
              timeout=20, banner_timeout=20, auth_timeout=20,
              look_for_keys=False, allow_agent=False)
    stdin, stdout, stderr = c.exec_command(cmd, timeout=timeout)
    out = stdout.read().decode('utf-8', 'replace')
    err = stderr.read().decode('utf-8', 'replace')
    code = stdout.channel.recv_exit_status()
    c.close()
    return code, out, err


if __name__ == '__main__':
    cmd = sys.stdin.read() if len(sys.argv) < 2 else ' '.join(sys.argv[1:])
    try:
        code, out, err = run(cmd)
        print(out, end='')
        if err.strip():
            print('[stderr]', err, end='')
        print('[exit]', code)
    except Exception as e:
        print('[error]', type(e).__name__, e)
        sys.exit(1)
