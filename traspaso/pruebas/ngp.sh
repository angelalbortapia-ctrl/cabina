#!/bin/bash
# ngp.sh salida lat lon dist alto rumbo [w h] : motor nuevo (9021), un lugar visto desde la cámara de fotos
python3 - "$@" > /tmp/ngp.json <<'P'
import sys,json
o,la,lo,D,al,ru=sys.argv[1:7]; w,h=(sys.argv[7:9]+[800,500])[:2]
print(json.dumps(dict(w=int(w),h=int(h),out=o,n=10,dt=.01,js=f"""V.mem.hora=0;V.mem.ins=0;if(V.S.vz!='z'){{V.empieza(V.VUELOS.find(x=>x.id=='ciudad'));V.S.vz='z'}}document.getElementById('vuelo').style.opacity=0;const n=({la}-19.4)*111194.9,e=({lo}+99.1)*104883,av=V.av,r={ru}*Math.PI/180;av.pon({{n:n-Math.cos(r)*{D},e:e-Math.sin(r)*{D},alt:V.mundo.altura(n,e)+{al},rumbo:r,vel:48,cab:-.02,gas:.6}});V.S.camF=true;V.vista(1);V.S.pausa=0;V.vive(.05,900);V.vista(1);V.S.pausa=1;for(let i=0;i<220;i++){{V.mundo.far.mueve(V.av.pos[1],V.av.pos[0]);await new Promise(r=>setTimeout(r,20))}}return [!!V.mot,V.av.o.agl]""")))
P
curl -s -m 170 localhost:9021 -d @/tmp/ngp.json; echo
