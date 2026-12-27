#!/bin/bash
# ng.sh salida w h vuelo seg vista cuadros : motor nuevo (9021), de noche, sin letreros si UI=0
python3 - "$@" > /tmp/ng1.json <<'P'
import sys,json,os
o,w,h,v,s,vi=sys.argv[1:7]
print(json.dumps(dict(w=int(w),h=int(h),js="document.getElementById('vuelo').style.opacity=%s;window.__sinDibujo=1;window.__azar=.8;V.mem.avion='%s';if(V.mem.avion=='k')await V.traeRey();V.mem.hora=%s;V.mem.ins=0;V.empieza(V.VUELOS.find(x=>x.id=='%s'));V.ins.modo='demo';V.pil.toma();for(let t=0;t<%s&&V.estado=='vuelo';t+=.05){V.vive(.05,t);if(V.radio.abierta)document.querySelector('#radio button')?.click()}window.__sinDibujo=0;V.ins.modo=null;V.ins.tn=0;V.vista(%s);V.S.pausa=1;%s;for(let i=0;i<150;i++){V.mundo.far.mueve(V.av.pos[1],V.av.pos[0]);await new Promise(r=>setTimeout(r,20))}return [V.av.o.agl,V.estado]"%(os.environ.get('UI','1'),os.environ.get('AV','c'),os.environ.get('HO','4'),v,s,vi,os.environ.get('JS','')))))
P
curl -s -m 170 localhost:9021 -d @/tmp/ng1.json; echo "{\"out\":\"$1\",\"n\":${7:-7},\"dt\":0.01}" > /tmp/ng2.json; echo
