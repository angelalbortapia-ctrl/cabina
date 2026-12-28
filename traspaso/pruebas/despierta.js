// despierta.js : la pantalla se queda prendida al volar, en un navegador de verdad con el permiso simulado
const lanza=require('./chr');(async()=>{const b=await lanza(),c=await b.newContext({viewport:{width:844,height:390},isMobile:true,hasTouch:true,serviceWorkers:'block'}),p=await c.newPage();p.setDefaultTimeout(90000);let mal=0;const di=(t,ok)=>{if(!ok)mal++;console.log(ok?'ok ':'MAL',t)};
await p.addInitScript(`window.__pruebas=1;window.__quieto=1;window.__L=[];Object.defineProperty(navigator,'wakeLock',{value:{request:async()=>{const l={released:false,async release(){this.released=true}};__L.push(l);return l}}});localStorage.setItem('cabina-vuela',JSON.stringify({motor:0,inc:0}))`);
await p.goto('http://localhost:8126/vuela/?listo');await p.waitForFunction('window.__listo');const on=()=>p.evaluate(()=>__L.filter(l=>!l.released).length),t=async()=>{await p.touchscreen.tap(400,120);await p.waitForTimeout(150)};
await p.evaluate(()=>{window.__sinDibujo=1;document.getElementById('carga').hidden=true});await p.waitForTimeout(300);di('en el menú se puede apagar',await on()===0);
await p.evaluate(()=>{__v.empieza(__v.VUELOS.find(x=>x.id=='ciudad'))});await t();di('volando no se apaga',await on()===1);
await p.evaluate(()=>{for(const l of __L)l.released=true});await t();di('si iOS la suelta, se vuelve a pedir',await on()===1);
await p.evaluate(()=>{__v.S.pausa=1});await p.waitForTimeout(5400);di('en pausa se suelta sola',await on()===0);
await p.evaluate(()=>{__v.S.pausa=0});await t();di('al seguir se prende',await on()===1);
await b.close();process.exit(mal?1:0)})()
