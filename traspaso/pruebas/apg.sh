#!/bin/bash
# apg.sh PUERTO [w h]: reinicia y abre
cd "$(dirname "$(readlink -f "$0")")"; [ -f /tmp/apg$1.pid ] && kill -9 -- -$(cat /tmp/apg$1.pid) 2>/dev/null; sleep .5
setsid nohup node apg.js $1 ${2:-640} ${3:-296} > /tmp/apg$1.log 2>&1 & echo $! > /tmp/apg$1.pid; sleep 3; curl -s -m 100 localhost:$1 -d '{"recarga":1}'; echo
