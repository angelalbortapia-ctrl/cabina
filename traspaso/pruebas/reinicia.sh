#!/bin/bash
# reinicia los navegadores de prueba que yo mismo abrí
pkill -9 -x chromium; for p in $(pgrep -f "^node dev.js"); do kill -9 $p; done; sleep 1; cd /home/user/pw; for p in 9001 9002 9003; do setsid nohup node dev.js $p >/tmp/dev$p.log 2>&1 & done; sleep 3
