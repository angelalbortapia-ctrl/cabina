#!/bin/bash
# todos.sh [c|k] : el instructor vuela solo cada vuelo que tiene aros o pista; dice cómo terminó. Antes: reinicia.sh 9001
cd "$(dirname "$(readlink -f "$0")")"; A=${1:-c}
IDS=$(./jj.sh 9001 640 300 - "return __v.VUELOS.map(v=>v.id).join(' ')" | python3 -c "import json,sys;print(json.load(sys.stdin)['r'])")
for id in $IDS; do case $id in x-*) continue;; esac; ./jj.sh 9001 640 300 - "window.__sinDibujo=1;window.__azar=.41;$([ $A = k ] && echo 'await V.traeRey();')V.ponAv('$A');V.mem.avion='$A';V.mem.ins=0;V.mem.hora=0;const v=V.VUELOS.find(x=>x.id=='$id');V.empieza(v);for(let i=0;i<60&&V.estado!='vuelo';i++)await new Promise(r=>setTimeout(r,200));V.ins.modo='demo';V.pil.toma();let t=0;const t0=performance.now();for(;V.estado=='vuelo'&&performance.now()-t0<60000&&t<2500;t+=.05){V.vive(.05,t);if(V.radio.abierta)document.querySelector('#radio button')?.click();if(Math.round(t*20)%400==0)await new Promise(r=>setTimeout(r,0))}window.__sinDibujo=0;return ['$id',V.estado,t|0,V.av.roto||'',document.getElementById('finHoja').innerText.replace(/\\n+/g,' ').slice(0,90)].join(' | ')" | python3 -c "
import json,sys
d=json.load(sys.stdin); print(d.get('r') or d.get('x','')[:200], d['L'] or '')"; done
