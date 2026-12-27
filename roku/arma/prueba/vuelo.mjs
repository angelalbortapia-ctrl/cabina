import { EnTele } from '../../../vuela/js/entele.js'; import fs from 'fs';
import { aGeo } from '../../../vuela/js/mundo.js';
const g0 = aGeo(0, 0), k = aGeo(1000, 1000), KX = 1000 / (k.lo - g0.lo), KY = 1000 / (k.la - g0.la), L = (la, lo) => [(lo - g0.lo) * KX, (la - g0.la) * KY];
const [e0, n0] = L(19.3506, -99.5745), [e1, n1] = L(19.3215, -99.5592), len = Math.hypot(e1 - e0, n1 - n0), ue = (e1 - e0) / len, un = (n1 - n0) / len;
const p = { e0, n0, e1, n1, ue, un, L: len, elev: 2580, id1: '15', nom: 'Toluca' }, P = (s, t) => [e0 + ue * s - un * -t, n0 + un * s + ue * -t];
const W = [[300, 0, 0], [1500, 0, 0], [5500, 0, 300], [7500, -2500, 420], [0, -3200, 440], [-6500, -2800, 420], [-8000, -300, 400], [-6000, 40, 330], [300, 0, 0], [900, 0, 0]];
let H = []; for (let i = 1; i < W.length; i++) { const a = W[i - 1], b = W[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(d / 50); for (let j = 0; j < n; j++) { const f = j / n, s = f * f * (3 - 2 * f); H.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * (i > 6 ? f : s)]); } }
global.localStorage = { getItem: () => '{"llave":"x"}' }; let u; const t = new EnTele(async (d) => { u = d.p_v; return { ok: 1, encendida: true }; }), O = [];
const dame = (i) => { const q = H[i], r = H[Math.min(i + 1, H.length - 1)], [e, n] = P(q[0], q[1]), [f, m] = P(r[0], r[1]); return { avion: process.argv[2] || 'c', t: 'Vuelo completo en Toluca', mat: 'XB-VLA', av: { pos: [n, e, 0], o: { alt: 2580 + q[2] + Math.sin(i / 5) * 6 * (q[2] > 9), gs: 50, ias: 44, vs: (r[2] - q[2]), track: Math.atan2(f - e, m - n), agl: q[2] } }, aros: [[5500, 0], [7500, -2500], [0, -3200], [-6500, -2800], [-6000, 40]].map(([s, d]) => { const [e, n] = P(s, d); return { e, n, ok: s === 5500 }; }), p }; };
for (let i = 0; i < H.length - 1; i++) { t.paso(1, () => dame(i)); await null; await null; await null; if (u && i % 2 === 0) O.push(structuredClone(u)); }
t.fin({ t: 'Aterrizaje en Toluca', n: 88, m: [['Toque', '', '142 pies/min'], ['Zona de toque', '', '237 m'], ['Centro de la pista', '', '1.2 m'], ['Velocidad', '', '62 kt']] }, { ...dame(H.length - 2), toque: p }); O.push(u);
fs.writeFileSync('vuelo.json', JSON.stringify(O)); console.log(O.length, JSON.stringify(u).length);
