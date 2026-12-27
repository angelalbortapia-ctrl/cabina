#!/bin/bash
# reyv.sh puerto vuelo [seg] : el piloto de la casa vuela esa misión en el King Air
python3 - "$@" > /tmp/R$1.json <<'P'
import sys,json
_,p,v=sys.argv[:3]; seg=sys.argv[3] if len(sys.argv)>3 else '900'
js='''window.__quieto=1;window.__sinDibujo=1;window.__azar=.41;V.mem.avion='c';V.mem.hora=0;V.mem.ins=0;V.mem.vivo=1;V.clima={temp:13,hpa:1027,wdir:200,wspd:9,vis:10,cubre:.55,nub:'x',tie:''};V.empieza(V.VUELOS.find(x=>x.id=="%s"));V.ins.modo='demo';V.pil.toma();const L=[],o=V.av.o;let mx=0,t=0,t0=performance.now();
for(;t<%s&&V.estado=='vuelo';t+=.05){V.vive(.05,t);V.pil.toma0;const q=V.av.o;if(V.radio.abierta)document.querySelector('#radio button')?.click();if(Math.round(t*20)%%400==0)L.push([Math.round(t),Math.round(q.ias/.5144),Math.round(q.alt/.3048),Math.round(q.agl/.3048),+(V.av.ctl.gas).toFixed(2),+(V.av.tren).toFixed(1),+(V.av.flap).toFixed(1),+(q.vs/.3048*60).toFixed(0),V.aros.findIndex(a=>!a.ok)].join('/'));if(performance.now()-t0>38000){L.push('CORTA');break}}
window.__sinDibujo=0;window.__quieto=0;return [V.estado,Math.round(t),V.av.roto,document.getElementById('finHoja').innerText.slice(0,420),L]'''%(v,seg)
print(json.dumps(dict(w=390,h=844,ini='',n=0,js=js)))
P
curl -s -m 170 localhost:$1 -d @/tmp/R$1.json; echo
