#!/bin/bash
# ngm.sh salida mision 'js: deja q={n,e,h}' dist alto [w h] : motor nuevo, lo que se ve de una misión
python3 - "$@" > /tmp/ngm.json <<'P'
import sys,json
o,m,q,D,al=sys.argv[1:6]; w,h=(sys.argv[6:8]+[800,500])[:2]
print(json.dumps(dict(w=int(w),h=int(h),out=o,n=10,dt=.05,js=f"""V.mem.hora=0;V.mem.ins=0;window.__azar=.41;window.__sinDibujo=1;const v=V.VUELOS.find(x=>x.id=='{m}');V.empieza(v);{{let i=0;while(V.estado!='vuelo'&&i++<60)await new Promise(r=>setTimeout(r,250));}}document.getElementById('vuelo').style.opacity=0;let q;{q};const av=V.av,r=.6;av.pon({{n:q.n-Math.cos(r)*{D},e:q.e-Math.sin(r)*{D},alt:q.h+{al},rumbo:r,vel:48,cab:-.02,gas:.6}});window.__sinDibujo=0;V.S.camF=true;V.vista(1);for(let i=0;i<3;i++)V.vive(.05,900+i);V.vista(1);V.S.pausa=1;for(let i=0;i<220;i++){{V.mundo.far.mueve(V.av.pos[1],V.av.pos[0]);await new Promise(r=>setTimeout(r,20))}}V.S.pausa=0;V.av.ctl.gas=.7;{sys.argv[8] if len(sys.argv)>8 else ''};return [!!V.mot,V.av.o.agl]""")))
P
curl -s -m 170 localhost:9021 -d @/tmp/ngm.json; echo
