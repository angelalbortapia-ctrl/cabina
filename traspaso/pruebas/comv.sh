#!/bin/bash
# comv.sh puerto c|k [seg] : el instructor vuela el vuelo completo
python3 - "$@" > /tmp/C$1.json <<'P'
import sys,json
a=sys.argv[2]; seg=sys.argv[3] if len(sys.argv)>3 else '900'
js='''window.__quieto=1;window.__sinDibujo=1;%s V.mem.hora=0;V.mem.ins=0;while(!V.vida.listo)await new Promise(r=>setTimeout(r,200));V.empieza(V.VUELOS.find(x=>x.id=="com"));await new Promise(r=>setTimeout(r,300));V.ins.modo='demo';V.pil.toma();const L=[],Q=[];let t=0,t0=performance.now(),f=-1,g='';
for(;t<%s&&V.estado=='vuelo';t+=.05){V.vive(.05,t);const q=V.av.o,p=V.av.pos;V.vida.mueve({e:p[1],n:p[0],u:-p[2],agl:q.agl},.05,t,{e:p[1],n:p[0],agl:q.agl},[0,0],0,null);if(!0&&V.radio.espera)document.querySelector('#radio button[data-ok]')?.click();const S=V.S||{};if(S.f!==f){f=S.f;L.push('F'+f+'@'+Math.round(t))}const G=document.getElementById('guia').textContent.replace(/[0-9,.]+/g,'#');if(G!==g){g=G;if(Q.length<60)Q.push(Math.round(t)+' '+document.getElementById('guia').textContent)}if(Math.round(t*20)%%400==0)L.push([Math.round(t),Math.round(q.gs/.5144),Math.round(q.agl/.3048),+(V.av.ctl.gas).toFixed(2),Math.round(S.u||0),V.aros.findIndex(a=>!a.ok)].join('/'));if(performance.now()-t0>45000){L.push('CORTA');break}}
window.__sinDibujo=0;window.__quieto=0;return [V.estado,Math.round(t),V.av.roto,document.getElementById('finHoja').innerText.slice(0,900),L.join(' '),Q]'''%("await V.traeRey();V.ponAv('k');V.mem.avion='k';" if a=='k' else "V.mem.avion='c';",seg)
print(json.dumps(dict(w=390,h=844,ini='',n=0,js=js)))
P
curl -s -m 170 localhost:$1 -d @/tmp/C$1.json | python3 -c "
import sys,json;d=json.load(sys.stdin);r=d.get('r');print(d.get('x',''),d['L']);
if r: print(r[0],r[1],r[2]);print(r[3]);print(r[4]);print('\n'.join(r[5]))"
