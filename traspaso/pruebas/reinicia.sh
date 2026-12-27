#!/bin/bash
# reinicia.sh [puertos] : reinicia los navegadores de prueba que abrió este mismo guion (guarda su número de proceso)
cd "$(dirname "$(readlink -f "$0")")"; curl -s -o /dev/null -m 2 localhost:8126/version.json || (cd ../..; setsid nohup python3 -m http.server 8126 >/tmp/web.log 2>&1 &)
for p in ${@:-9001 9002}; do [ -f /tmp/dev$p.pid ] && kill -9 -- -$(cat /tmp/dev$p.pid) 2>/dev/null; setsid nohup node dev.js $p >/tmp/dev$p.log 2>&1 & echo $! > /tmp/dev$p.pid; done; sleep 3
for p in ${@:-9001 9002}; do for i in $(seq 40); do curl -s -o /dev/null -m 60 localhost:$p -d "{\"js\":\"return 1\",\"n\":0}" && break; sleep 1; done; done
