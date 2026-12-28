// toca.js : el asiento con toques reales, sin atajos de prueba. Parado y acostado, con y sin inclinar
const lanza=require('./chr');(async()=>{const b=await lanza();let mal=0;const di=(t,ok,x='')=>{if(!ok)mal++;console.log(ok?'ok ':'MAL',t,x)};
for(const [w,h] of [[390,844],[844,390],[375,667],[667,375]])for(const inc of [0,1]){const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:1,isMobile:true,hasTouch:true,serviceWorkers:'block',locale:'es-MX'});const p=await c.newPage();p.setDefaultTimeout(60000);p.on('pageerror',e=>di('error de página',false,e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
await p.addInitScript(`window.__pruebas=1;window.__quieto=1;localStorage.setItem('cabina-vuela',JSON.stringify({motor:0,inc:${inc},cam:null}))`);await p.goto('http://localhost:8126/vuela/?listo');await p.waitForFunction('window.__listo');
await p.evaluate(()=>{document.getElementById('carga').hidden=true;__v.empieza(__v.VUELOS.find(x=>x.id=='ciudad'));__v.vista(1);window.__sinDibujo=1;for(let i=0;i<5;i++)__v.vive(.05,i)});
const N=`${w}x${h} inc${inc}`,centro=async s=>{const q=await p.locator(s).boundingBox();return q&&[q.x+q.width/2,q.y+q.height/2]},toca=async s=>{const q=await centro(s);if(!q)return false;await p.touchscreen.tap(...q);await p.waitForTimeout(120);return true};
const cam=()=>p.evaluate(()=>JSON.stringify(__v.mem.cam)),ab=()=>p.evaluate(()=>!document.getElementById('asiento').hidden);
if(!await p.locator('#bAsi').isVisible())await toca('#bMas');await toca('#bAsi');di(N+' abre',await ab());
for(const i of [0,1,2]){await toca(`#asiento [data-p="${i}"]`);di(N+' posición '+i,!!await cam()&&await cam()!=='null',await cam())}
for(const n of ['z','h','d','i']){const a=await cam(),q=await p.locator(`#asiento input[data-n=${n}]`).boundingBox();if(q){await p.touchscreen.tap(q.x+q.width*.88,q.y+q.height/2);await p.waitForTimeout(80)}di(N+' raya '+n,await cam()!==a)}
await toca('#asiento .listo');di(N+' Listo',!await ab()&&await p.evaluate(()=>!__v.S.pausa));
await toca('#bAsi');await toca('#bAsi');di(N+' el botón también cierra',!await ab()&&await p.evaluate(()=>!__v.S.pausa));
const bx=await p.evaluate(()=>{const r=[...document.querySelectorAll('.lado .redondo')].filter(e=>e.offsetParent).map(e=>e.getBoundingClientRect());return [Math.min(...r.map(q=>q.left)),Math.max(...r.map(q=>q.right))]});di(N+' botones en pantalla',bx[0]>=0&&bx[1]<=w,bx.map(Math.round));await c.close()}
await b.close();console.log(mal?mal+' fallas':'todo bien');process.exit(mal?1:0)})()
