#!/bin/bash
# mis.sh puerto mision azar seg : la vuela un piloto de prueba que busca el blanco y usa el botón
python3 - "$@" > /tmp/m$1.json <<'P'
import sys,json
_,p,v,az,seg=sys.argv[:5]
js='''window.__quieto=1;window.__sinDibujo=1;window.__azar=%s;V.mem.avion='c';V.mem.hora=0;V.luz();V.mem.ins=0;V.mem.cor=0;V.mem.vivo=0;const v=V.VUELOS.find(x=>x.id=="%s");V.empieza(v);{let i=0;while(V.estado!='vuelo'&&i++<60)await new Promise(r=>setTimeout(r,250));}
const L=[],B=document.getElementById('accion'),KT=.5144;let uh='',tp=0,minA=1e9,gm=1;const t0=performance.now();V.pil.toma();
for(let t=0;t<%s&&V.estado=='vuelo';t+=.05){const o=V.av.o,s=V.S,P=V.pil;let q=null,agl=170;minA=Math.min(minA,t>3?o.agl:1e9);gm=Math.max(gm,o.g);
 if(v.id=='m-corazon'){const D=V.donde(),p=D.p,d=Math.hypot(p.n0-V.av.pos[0],p.e0-V.av.pos[1]);if(d<9000||s.fi){s.fi=1;P.mueve(.05,D)}else{const x=(d-1000)>9000?{n:p.n0-p.un*8000,e:p.e0-p.ue*8000}:{n:p.n0,e:p.e0};P.rumbo(Math.atan2(x.e-V.av.pos[1],x.n-V.av.pos[0]),.35);const h=p.elev+Math.max(520,(d-1500)*.065);const vz=Math.max(-9,Math.min(4,(h-o.alt)*.08));P.nariz(Math.max(-.12,Math.min(.15,(P.I3=(P.I3||.02)+(vz-o.vs)*.0006)+(vz-o.vs)*.012)));V.av.ctl.gas=o.ias/KT>(d>16000?195:140)?.25:.75}}
 else{ if(v.id=='m-nevado'){q=v.q;agl=s.fase?150:420}else if(v.id=='m-medicinas'){q=v.L[Math.min(s.i,2)];agl=150}else{q=v.L[Math.min(s.i,3)];agl=390}
  if(v.id=='m-nevado'&&!s.pt){const c={n:-32468,e:-69012},w=Math.atan2(q.e-c.e,q.n-c.n)+Math.PI/2,z={n:q.n+Math.cos(w)*2600+Math.cos(w-1.57)*350,e:q.e+Math.sin(w)*2600+Math.sin(w-1.57)*350};if(Math.hypot(z.n-V.av.pos[0],z.e-V.av.pos[1])<300)s.pt=1;q=z;agl=200}
  const dn=q.n-V.av.pos[0],de=q.e-V.av.pos[1],d=Math.hypot(dn,de),r=Math.atan2(de,dn),g=Math.atan2(Math.sin(r-o.track),Math.cos(r-o.track));
  if(s.al&&d>(v.id=='m-nevado'?1500:1700))s.al=0;if(d<420&&Math.abs(g)>1)s.al=1;
  P.rumbo(s.al?o.track:r,.4);let sb=0;for(let i=1;i<9;i++)sb=Math.max(sb,V.mundo.altura(V.av.pos[0]+V.av.v[0]*i*4,V.av.pos[1]+V.av.v[1]*i*4)+ (d<900?agl:agl+30));if(v.id=='m-nevado')sb=Math.max(sb-(s.fase?60:250),v.q.h+(s.pt?165:260));const vz=Math.max(-5,Math.min(3.5,(sb-o.alt)*.09));P.nariz(Math.max(-.12,Math.min(.16,(P.I3=(P.I3||.03)+(vz-o.vs)*.0004)+(vz-o.vs)*.014)));V.av.ctl.gas=Math.max(.3,Math.min(1,.72+(62*KT*1.15-o.ias)*.06+(vz>1?.25:0)));
  if(!B.hidden&&!B.disabled&&t>tp){const ad=(await import('/vuela/js/misiones.js')).adelanta(o.agl,V.av.v[0],V.av.v[1],V.K.vto());let ya=0;if(v.id=='m-fotos')ya=d<1250&&d>700&&Math.abs(g)<.12;else if(v.id=='m-nevado'&&!s.fase)ya=d<1800&&v.ve();else ya=Math.abs(g)<.5&&(ad>0?d<ad+15&&d>ad-90:d<40);if(ya){tp=t+3;if(v.id=='m-fotos'){window.__sinDibujo=0;V.K.camFoto(true);V.vive(.001,t);}L.push(Math.round(t)+' BOTON '+B.textContent+' d='+Math.round(d)+' agl='+Math.round(o.agl));B.click();if(v.id=='m-fotos'){V.vive(.001,t);window.__sinDibujo=1}}}}
 V.man.px=P.px;V.man.py=P.py;V.man.pie=P.pp;V.vive(.05,t);
 const G=document.getElementById('guia').textContent,H=G.replace(/[0-9.,:]+/g,'#');if(H!==uh&&L.length<40){uh=H;L.push(Math.round(t)+' ['+Math.round(o.ias/KT)+'kt '+Math.round(o.agl)+'m] '+G)}
 if(performance.now()-t0>43000){L.push('CORTA '+t);break}}
window.__sinDibujo=0;window.__quieto=0;return [V.estado,V.av.roto,Math.round(minA)+'m '+gm.toFixed(2)+'g',document.getElementById('finHoja').innerText.replace(/\\n+/g,' ').slice(0,700),L]'''%(az,v,seg)
print(json.dumps(dict(w=390,h=844,ini='',n=0,js=js)))
P
curl -s -m 170 localhost:$1 -d @/tmp/m$1.json | python3 -c "
import sys,json;d=json.load(sys.stdin);r=d.get('r');print('==',*sys.argv[1:],d.get('x',''),d['L'])
if r: print(r[0],r[1],r[2],r[3]);print('\n'.join(r[4]))" $1 $2
