#!/bin/bash
# emg.sh puerto vuelo seg azar 'pieza,pieza…' [hastaSeg para foto] : falla, hace la lista tocando piezas y sigue volando
python3 - "$@" > /tmp/M$1.json <<'P'
import sys,json
_,p,v,seg,az,pz=sys.argv[:6]
js='''window.__quieto=1;window.__sinDibujo=1;window.__azar=%s;V.mem.avion='c';V.mem.hora=0;V.luz();V.mem.ins=0;V.mem.cor=0;V.mem.vivo=0;const v=V.VUELOS.find(x=>x.id=="%s");V.empieza(v);{let i=0;while(V.estado!='vuelo'&&i++<60)await new Promise(r=>setTimeout(r,250));}const L=[],PZ=%s,o=V.av.o,KT=.5144;let g='',n=0,tp=0,uh='';const t0=performance.now();V.pil.toma();
for(let t=0;t<%s&&V.estado=='vuelo';t+=.05){const D=V.donde(),q=V.av.o,p=D.p;
 if(V.lista.id&&n<PZ.length&&t>tp){const z=PZ[n++];tp=t+1.6;if(z=='gasF')V.av.ctl.gas=1;else if(z=='tren')V.av.ctl.tren=0;else if(z=='fl0')V.av.ctl.flaps=0;else if(z=='mez0')V.sis.mueve('mez',0);else if(z=='mez1')V.sis.mueve('mez',1);else if(z[0]=='=')V.sis.mueve(z.slice(1).split(':')[0],+z.split(':')[1]);else V.acciona({id:z});L.push(Math.round(t)+' toca '+z+' -> '+document.querySelector('#lista .cab .num').textContent)}
 const va=v.solo?121:(V.S.lum?100:68);
 if(!V.av.ctl.motor&&!v.solo){const r=Math.atan2(p.e0+p.ue*500-V.av.pos[1],p.n0+p.un*500-V.av.pos[0]);const al=q.agl;V.pil.rumbo(al>60?r:q.track,.4);if(al<9)V.pil.nariz(.10);else V.pil.nariz(Math.max(-.22,Math.min(.1,(q.ias-va*KT)*.02-.03)));V.pil.pp=0;if(q.tierra){V.av.ctl.freno=.6;V.pil.py=0}}
 else if(v.solo||v.id=='e-vacio'){ if(v.solo){let rr=p.rumbo;if(q.agl>375||V.S.reg){V.S.reg=1;const s=(V.av.pos[1]-p.e0)*p.ue+(V.av.pos[0]-p.n0)*p.un,al=(V.av.pos[1]-p.e0)*p.un-(V.av.pos[0]-p.n0)*p.ue,c=Math.cos(q.track-p.rumbo);if(c>.2&&s<-600)V.S.fin=1;if(V.S.fin){V.pil.mueve(.05,D);window.__fi=1}else rr=p.rumbo+(Math.abs(al)>1800?0:.0)+(c<0?-1.2:0)}if(!V.S.fin){V.pil.rumbo(rr,.3);V.pil.nariz(Math.max(-.05,Math.min(.18,(q.ias-121*KT)*.02+.07)));V.pil.pp=Math.max(-1,Math.min(1,-(q.bola||0)*1.6+(V.pil.I2=(V.pil.I2||0)*.999-(q.bola||0)*.02)))}}else V.pil.mueve(.05,D)}
 else V.pil.mueve(.05,D);
 V.man.px=V.pil.px;V.man.py=V.pil.py;V.man.pie=V.pil.pp;V.vive(.05,t);
 const G=document.getElementById('guia').textContent,H=G.replace(/[0-9.,]+/g,'#');if(H!==uh&&L.length<46){uh=H;L.push(Math.round(t)+' ['+Math.round(q.ias/KT)+'kt '+Math.round(q.agl)+'m] '+G)}
 if(performance.now()-t0>42000){L.push('CORTA '+t);break}}
window.__sinDibujo=0;window.__quieto=0;return [V.estado,V.av.roto,V.S.cau||'',document.getElementById('finHoja').innerText.replace(/\\n+/g,' ').slice(0,800),L]'''%(az,v,json.dumps([x for x in pz.split(',') if x]),seg)
print(json.dumps(dict(w=390,h=844,ini='',n=0,js=js)))
P
curl -s -m 170 localhost:$1 -d @/tmp/M$1.json | python3 -c "
import sys,json;d=json.load(sys.stdin);r=d.get('r');print('==',*sys.argv[1:],d.get('x',''),d['L'])
if r: print(r[0],r[1],r[2],r[3]);print('\n'.join(r[4]))" $1 $2
