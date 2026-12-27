#!/bin/bash
# apg.sh PUERTO [w h]: reinicia y abre
cd /home/user/pw; pkill -f "apg.js $1 "; sleep 1.5; pkill -9 -f "apg.js $1 "; sleep .3; (setsid node apg.js $1 ${2:-640} ${3:-296} > apg$1.log 2>&1 &); sleep 3; curl -s -m 50 localhost:$1 -d '{"recarga":1}'; echo
