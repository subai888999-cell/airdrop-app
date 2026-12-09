#!/bin/bash
echo "--- existing node processes (before vs now) ---"
ps aux | grep "[n]ode" | grep -v "/opt/airdrop" | awk '{print "  " $11 " " $12}' | head -8

echo ""
echo "--- my service ---"
printf "  airdrop.service: %s\n" "$(systemctl is-active airdrop.service)"
ps aux | grep "[/]opt/airdrop" | awk '{printf "  pid=%s mem=%s%% cpu=%s%%\n", $2, $4, $3}'

echo ""
echo "--- existing sites still up ---"
printf "  bddc888 (3000) -> %s\n" "$(curl -s -o /dev/null -w '%{http_code}' --max-time 5 http://127.0.0.1:3000/)"
printf "  avatar  (3001) -> %s\n" "$(curl -s -o /dev/null -w '%{http_code}' --max-time 5 http://127.0.0.1:3001/)"
printf "  nginx   (80)   -> %s\n" "$(curl -s -o /dev/null -w '%{http_code}' --max-time 5 -H 'Host: bddc888.com' http://127.0.0.1/)"

echo ""
echo "--- nginx config untouched ---"
nginx -t 2>&1 | sed 's/^/  /'

echo ""
echo "--- resources ---"
free -h | grep Mem | sed 's/^/  /'
echo "  disk: $(df -h / | tail -1 | awk '{print $4 " free"}')"
echo "  my dir: $(du -sh /opt/airdrop 2>/dev/null | cut -f1)"

echo ""
echo "--- files I created (all removable) ---"
echo "  /opt/airdrop/"
echo "  /etc/systemd/system/airdrop.service"
echo "  ufw rule: $(ufw status | grep 5178 | head -1)"
