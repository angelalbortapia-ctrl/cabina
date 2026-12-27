// Corre la app en el simulador y sigue un guion: "t:tecla" o "t=foto.png" separados por espacio (t en segundos).
const fs = require('fs'), path = require('path'), { spawn } = require('child_process'), http = require('http');
const B = require('./node_modules/brs-node/bin/brs.node.js'), { createCanvas, ImageData } = require('canvas');
const P = +(process.env.PUERTO || 8099), dir = process.env.SALIDA || __dirname + '/fotos'; fs.mkdirSync(dir, { recursive: true });
const app = fs.mkdtempSync('/tmp/roku-'); fs.cpSync(path.join(__dirname, '../../app'), app, { recursive: true });
const L = `http://127.0.0.1:${P}`; fs.writeFileSync(app + '/source/fuentes.brs', `function fuentes() as object
 return { trafico: [ { n: "airplanes.live", u: "${L}/trafico?{la}{lo}{r}", h: "${L}/hex?h={hex}" }, { n: "adsb.fi", u: "${L}/trafico?b{la}{lo}{r}", h: "${L}/hex?h={hex}" } ], clima: "${L}/wx", cabina: "${L}/cabina", rpc: "${L}/rpc/", clave: "", web: "https://angelalbortapia-ctrl.github.io/cabina/" }
end function`);
if (process.env.PROT) fs.writeFileSync(app + '/source/main.brs', fs.readFileSync(app + '/source/main.brs', 'utf8').replace('abre("app")', 'abre("protector")'));
if (process.env.RAPIDO) { const f = app + '/components/Escena.brs'; fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace('m.quieto > 60', 'm.quieto > 4').replace('m.enVista > 75', 'm.enVista > 6').replace('m.enVista > 24', 'm.enVista > 5')); }
const G = process.argv[2].split(' ').map((x) => { const m = x.match(/^([\d.]+)([:=!])(.+)$/); return { t: +m[1], k: m[2], v: m[3] }; });
const KEYS = { back: 0, up: 2, down: 3, left: 4, right: 5, OK: 6, info: 10, play: 13 };
(async () => {
  const m = spawn('node', ['mock.js'], { env: { ...process.env, PUERTO: P }, stdio: 'inherit' }); await new Promise((r) => setTimeout(r, 500));
  const reg = new Map(Object.entries(JSON.parse(process.env.REG || '{}')).map(([k, v]) => ['34c6fceca75e456f25e7e99531e2425c6c1de443.cabina.' + k, v]));
  const zipA = fs.readFileSync('./node_modules/brs-node/assets/common.zip');
  const dev = { displayMode: '1080p', developerId: '34c6fceca75e456f25e7e99531e2425c6c1de443', registry: reg, assets: zipA.buffer.slice(zipA.byteOffset, zipA.byteOffset + zipA.length), extensions: new Map([['brs-scenegraph', 'brs-sg.node.js']]), timeZone: 'America/Mexico_City', maxFps: 6, timeZoneOffset: 360, entryPoint: true, ...(process.env.DEV ? JSON.parse(process.env.DEV) : {}) };
  const pay = await B.createPayloadFromFiles([], dev, new Map(), app); pay.extensions = ['brs-scenegraph'];
  const sb = new SharedArrayBuffer(4 * (B.DataBufferIndex + B.DataBufferSize)), sa = new Int32Array(sb); sa.fill(-1); const tecla = (c, mod) => { let i = 0; while (i < 4 && Atomics.load(sa, 30 + i * 3) >= 0) i++; i *= 3; Atomics.store(sa, 29 + i, 40); Atomics.store(sa, 31 + i, mod); Atomics.store(sa, 30 + i, c + mod); };
  let ult = null, nf = 0;
  B.subscribeHost('yo', (e, d) => { if (e === 'frame') { ult = d; nf++; } else if (!/debug|component|registry|graphics|rendezvous|channel/.test(e) && !/^video|^audio/.test(d) && !(e==='message' && typeof d!=='string')) process.stdout.write(`[${e}] ${typeof d === 'string' ? d : JSON.stringify(d)}\n`); });
  const t0 = Date.now();
  const fin = B.executeApp(pay, { sharedBuffer: sb }).then((r) => { console.log('salió', r?.exitReason); }).catch((e) => console.log('ERR', e));
  for (const g of G) { const w = g.t * 1000 - (Date.now() - t0); if (w > 0) await new Promise((r) => setTimeout(r, w));
    if (g.k === ':') { const c = KEYS[g.v]; tecla(c, 0); await new Promise((r) => setTimeout(r, +(process.env.MANTEN || 80))); tecla(c, 100); }
    else if (g.k === '!') await new Promise((r) => { const q = http.request(L + '/manda', { method: 'POST' }, (x) => { x.resume(); x.on('end', r); }); q.end(g.v); });
    else if (ult) { const c = createCanvas(ult.width, ult.height); c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(ult.data), ult.width, ult.height), 0, 0); fs.writeFileSync(path.join(dir, g.v), c.toBuffer('image/png')); console.log('foto', g.v, ult.width + 'x' + ult.height, 'cuadros', nf); } else console.log('sin cuadro'); }
  try { http.get(L + '/log', (x) => { let s = ''; x.on('data', (c) => s += c); x.on('end', () => { const c = {}; for (const y of JSON.parse(s)) { const k = y.split('?')[0]; c[k] = (c[k] || 0) + 1; } console.log(JSON.stringify(c)); m.kill(); process.exit(0); }); }); } catch { m.kill(); process.exit(0); }
})();
