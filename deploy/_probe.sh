#!/bin/bash
echo "=== SYSTEM ==="
. /etc/os-release 2>/dev/null && echo "OS: $PRETTY_NAME"
echo "Kernel: $(uname -r)"
echo "CPU cores: $(nproc)"
free -h | grep -E "Mem|Swap"
df -h / | tail -1

echo ""
echo "=== RUNTIMES ==="
for c in node npm docker nginx git curl rsync; do
  p=$(command -v $c 2>/dev/null)
  printf "  %-8s %s\n" "$c" "${p:-NOT INSTALLED}"
done
echo "  node version: $(node -v 2>/dev/null)"

echo ""
echo "=== LISTENING PORTS ==="
ss -ltn | tail -n +2 | awk '{print "  " $4}'

echo ""
echo "=== PORT 5178 ==="
if ss -ltn | grep -q ':5178 '; then echo "  OCCUPIED"; else echo "  FREE"; fi

echo ""
echo "=== /opt ==="
ls -1 /opt 2>/dev/null | sed 's/^/  /' || echo "  (empty)"

echo ""
echo "=== RUNNING SERVICES ==="
systemctl list-units --type=service --state=running --no-pager --no-legend 2>/dev/null | awk '{print "  " $1}' | head -20

echo ""
echo "=== NGINX CONFIG ==="
nginx -T 2>/dev/null | grep -E "server_name|listen |proxy_pass|root " | sed 's/^/  /' | head -25

echo ""
echo "=== WEB ROOTS ==="
for d in /var/www /usr/share/nginx/html /home /srv; do
  if [ -d "$d" ]; then
    echo "  $d:"
    ls -1 "$d" 2>/dev/null | head -5 | sed 's/^/    /'
  fi
done

echo ""
echo "=== OTHER NODE PROCESSES ==="
ps aux | grep -E "[n]ode" | awk '{print "  "$11" "$12" "$13}' | head -10
