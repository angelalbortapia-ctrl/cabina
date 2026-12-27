#!/bin/bash
# tarj.sh salida avion mision hora 'js: pone el avión (q, av)' 'px,py,pz,mx,my,mz,fov' : foto de tarjeta con el motor nuevo
python3 - "$@" > /tmp/tarj.json <<'P'
import sys,json
o,a,m,ho,q,cam=sys.argv[1:7]
print(json.dumps(dict(w=960,h=600,out=o,n=14,dt=.03,js=f"""window.__cam=null;V.mem.avion='{a}';if('{a}'=='k')await V.traeRey();V.ponAv('{a}');V.mem.hora={ho};V.luz();V.mem.ins=0;V.mem.cor=0;window.__azar=.41;window.__sinDibujo=1;const v=V.VUELOS.find(x=>x.id=='{m}');V.empieza(v);{{let i=0;while(V.estado!='vuelo'&&i++<60)await new Promise(r=>setTimeout(r,250));}}document.getElementById('vuelo').style.opacity=0;const av=V.av;{q};for(let i=0;i<8;i++)V.vive(.05,900+i*.05);window.__sinDibujo=0;V.S.camF=null;V.vista(0);window.__cam=[{cam}];V.S.pausa=1;V.vive(.01,901);for(let i=0;i<260;i++){{V.mundo.far.mueve(V.av.pos[1],V.av.pos[0]);await new Promise(r=>setTimeout(r,20))}}V.S.pausa=0;return [!!V.mot,V.av.o.agl]""")))
P
curl -s -m 170 localhost:9021 -d @/tmp/tarj.json; echo
