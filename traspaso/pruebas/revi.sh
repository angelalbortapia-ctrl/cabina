#!/bin/bash
# revi.sh puerto w h c|k mal(1/0) : las 8 vistas de la revisión en una hoja, ./r{puerto}.png
cd "$(dirname "$(readlink -f "$0")")"; for i in $5; do timeout 58 ./jj.sh $1 $2 $3 rv$1_$i "V.mem.hora=0;V.luz();V.portada();$([ $4 = k ] && echo "await V.escoge('k');")V.rev.k.azar=(()=>{let n=0;const s=[.99,...[0,1,2,3,4,5,6,7].map(x=>(x+.1)/8)];return()=>s[n++%s.length]})();const R=V.rev;R.abre();const L=R.P;for(let j=0;j<8;j++)if(!R.mal.has(j)&&j==$i){R.mal.add(j)}
if(L[$i].mal&&!R.g[L[$i].id]){R.k.azar=null;let c=0;while(!(R.mal.has($i)&&R.g[L[$i].id])&&c++<400)R.abre()}R.i=$i;R.muestra();return L[$i].id" >/dev/null; done
