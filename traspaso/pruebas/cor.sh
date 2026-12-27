#!/bin/bash
# cor.sh puerto vuelo seg 'js que mete el error; t=segundo, o=av.o' : vuela el piloto de la casa por tus mandos y lista lo que dice el instructor en vivo
python3 - "$@" > /tmp/K$1.json <<'P'
import sys,json,os
_,p,v,seg=sys.argv[:4]; mal=sys.argv[4] if len(sys.argv)>4 else ''
js='''window.__quieto=1;window.__sinDibujo=1;window.__azar=.8;V.mem.avion='%s';if(V.mem.avion=='k'){await V.traeRey();V.ponAv('k')}V.mem.hora=0;V.mem.ins=0;V.mem.cor=2;V.mem.vivo=0;while(!V.vida.listo)await new Promise(r=>setTimeout(r,200));V.empieza(V.VUELOS.find(x=>x.id=="%s"));await new Promise(r=>setTimeout(r,300));V.pil.toma();const L=[],D0=V.cor.di;V.cor.di=(t,u)=>{const q=V.av.o;L.push([Math.round(tt),t,Math.round(q.ias/.5144)+'kt',Math.round(q.vs/.3048*60)+'fpm',Math.round(q.agl)+'m'].join(' | '));D0(t,u)};let tt=0;const t0=performance.now();
for(let t=0;t<%s&&V.estado=='vuelo';t+=.05){tt=t;const o=V.av.o;V.pil.mueve(.05,V.donde());V.man.px=V.pil.px;V.man.py=V.pil.py;V.man.pie=V.pil.pp;%s;V.vive(.05,t);if(V.radio.abierta)document.querySelector('#radio button')?.click();if(performance.now()-t0>40000){L.push('CORTA '+t);break}}
V.cor.di=D0;window.__sinDibujo=0;window.__quieto=0;return [V.estado,V.av.roto,document.getElementById('finHoja').innerText.replace(/\\n+/g,' ').slice(0,700),L]'''%(os.environ.get('AV','c'),v,seg,mal)
print(json.dumps(dict(w=390,h=844,ini='',n=0,js=js)))
P
curl -s -m 170 localhost:$1 -d @/tmp/K$1.json | python3 -c "
import sys,json;d=json.load(sys.stdin);r=d.get('r');print('==',*sys.argv[1:],d.get('x',''),d['L'])
if r: print(r[0],r[1],r[2]);print('\n'.join(r[3]))" $1 $2
