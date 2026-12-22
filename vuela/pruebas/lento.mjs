import { Avion, Apoyo, KT, D2R, atmosfera } from '../js/vuelo.js';
const DT=1/120;for(const [k,f,g] of [[65,1,.45],[65,0,.3],[100,0,.75],[62,.33,0]]){const a=new Avion({suelo:()=>1000,atm:h=>atmosfera(h,2230,18),viento:()=>[0,0,0]});a.pon({alt:3000,vel:k*KT/.85,cab:.02,gas:g});a.ctl.flaps=a.flap=f;const m=new Apoyo(a);a.paso(DT);m.reinicia();
 let bm=0,fin=0;const c=(s,x,y=0)=>{for(let t=0;t<s;t+=DT){m.mueve(DT,x,y,0);a.paso(DT);bm=Math.max(bm,Math.abs(a.o.beta/D2R));fin=Math.abs(a.o.beta/D2R)}};
 c(8,0);const r=[];for(const q of [1,-1,1,-1]){bm=0;c(1.2,q);c(.8,0);r.push(bm.toFixed(1)+'/'+(a.o.ala/D2R).toFixed(0))}c(6,0);bm=0;c(6,0);console.log(k,'kt flaps',f,'beta máx/alabeo',r.join(' '),'| quieto beta',bm.toFixed(2),'ias',(a.o.ias/KT).toFixed(0))}
