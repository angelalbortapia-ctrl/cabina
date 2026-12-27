// Pruebas de «Tu vuelo de hoy». Correr: node --test tests/
const test = require('node:test');
const assert = require('node:assert/strict');
const N = require('../nucleo.js');
const P = require('../plan.js');
const fs = require('node:fs'), path = require('node:path');
const AHORA = Date.parse('2026-12-27T02:30:00Z');

test('toma el reporte más nuevo y tira los viejos o sin datos', () => {
  const r = P.reportes([{ rawOb: 'METAR MMTO 270141Z 01002KT 10SM SKC 14/03 A3044' }, { rawOb: 'METAR MMTO 270215Z 09004KT 10SM SKC 11/07 A3046' }, { rawOb: 'METAR MMPB 262240Z 09004KT 10SM SKC 11/07 A3046' }, { rawOb: 'METAR MMCB 270140Z NIL' }, { rawOb: 'METAR MMMX 270140Z 36012KT 10SM SKC 17/06 A3039' }], AHORA);
  assert.deepEqual(Object.keys(r), ['MMTO']); assert.equal(r.MMTO.m.wdir, 90);
});
test('los tres campos se turnan', () => { assert.equal(new Set(['2026-12-27', '2026-12-28', '2026-12-29'].map((d) => P.orden(d)[0])).size, 3); });
test('la pista buena es la que tiene el viento de frente', () => {
  const m = N.parseMetar('METAR MMTO 270215Z 16012KT 10SM SKC 11/07 A3046');
  assert.equal(P.mejorPista('MMTO', m).id, '15'); assert.equal(P.pista('MMTO', m, '33').k, 'cola'); assert.equal(P.pista('MMTO', m, '15').k, 'bien');
  assert.equal(P.pista('MMTO', N.parseMetar('METAR MMTO 270215Z VRB02KT 10SM SKC 11/07 A3046'), '33').k, 'calma');
});
test('las pistas coinciden con la base de aeropuertos', () => {
  global.window = {}; eval(fs.readFileSync(path.join(__dirname, '../aeropuertos.js'), 'utf8'));
  for (const [ic, c] of Object.entries(P.CAMPOS)) { const a = global.window.AEROP.find((x) => x.i === ic); assert.equal(a.e, c.elev); for (const h of N.cabeceras(a)) assert.ok(Math.abs(c.pistas.find((p) => p[0] === h.rw)[1] - h.hdg) < 0.1); }
});
test('cada misión: una opción se queda corta, por lo menos una sirve', () => {
  const vistos = new Set();
  for (const mi of P.MISIONES) { const k = mi.op.map((g) => P.carga(mi, g)); k.forEach((x) => vistos.add(x.k)); assert.equal(k[0].k, 'falta', mi.t); assert.ok(k.some((x) => x.k === 'bien'), mi.t + JSON.stringify(k.map((x) => [x.k, x.w, x.cg]))); }
  assert.ok(vistos.has('sobrepeso'));
});
test('la cuenta de combustible y peso', () => { const c = P.carga(P.MISIONES[2], 53); assert.equal(Math.round(c.w), 2668); assert.equal(c.k, 'sobrepeso'); assert.equal(P.necesita(P.MISIONES[0]).toFixed(1), '21.4'); });
test('torre: ninguna pieza mala es igual a una buena y el indicativo va al final', () => {
  for (const d of ['2026-12-27', '2026-12-28']) for (const raw of ['16012G22KT', '00000KT', 'VRB02KT', '36001KT']) for (const [ic, c] of Object.entries(P.CAMPOS)) for (const [rw] of c.pistas) {
    const m = N.parseMetar(`METAR ${ic} 270215Z ${raw} 10SM SKC 11/07 A3033`);
    for (const it of P.torre(ic, m, rw, d)) { assert.equal(it.ok[it.ok.length - 1], P.IND); assert.equal(new Set([...it.ok, ...it.mal]).size, it.ok.length + it.mal.length); assert.ok(P.colacion(it.ok, it)); assert.ok(!P.colacion([...it.ok].reverse(), it)); }
    for (const q of P.enVuelo(ic, m, rw)) assert.equal(new Set(q.op).size, 3);
  }
});
test('las lecciones que recomienda existen', () => {
  global.window = {}; eval(fs.readFileSync(path.join(__dirname, '../school.js'), 'utf8'));
  for (const [k, [, l]] of Object.entries(P.REPASO)) { const [m, i] = l.split('-'); assert.ok(global.window.ESCUELA.materias.find((x) => x.id === m)?.lecciones[+i], k + ' ' + l); }
});
test('repaso: vuelo perfecto 100, y lo más grave va primero', () => {
  const b = { clima: { bien: 1, pbien: 1 }, carga: { k: 'bien' }, radio: [{ bien: 1 }], vuelo: { n: 100, radio: [{ id: 'aviso', bien: 1 }, { id: 'aterriza', bien: 1 }], items: [] } };
  assert.equal(P.repaso(b).n, 100); assert.equal(P.repaso(b).fallas.length, 0);
  const x = P.repaso({ ...b, clima: { bien: 0, pbien: 1 }, vuelo: { ...b.vuelo, n: 80, items: [{ k: 'contacto', t: 'Contacto', d: 'Duro', v: '400 pies/min', menos: 20 }] } });
  assert.equal(x.fallas[0].k, 'clima'); assert.equal(x.fallas[1].k, 'contacto'); assert.equal(x.n, 78);
});
test('con 6 nudos cruzados o más, salirse del centro manda a viento cruzado', () => {
  const h = { clima: { bien: 1, pbien: 1 }, carga: { k: 'bien' }, radio: [{ bien: 1 }], plan: { ic: 'MMPB', rw: '17', m: { wdir: 270, wspd: 10 } }, vuelo: { n: 80, radio: [], items: [{ k: 'eje', t: 'Eje', d: 'A un lado', v: '14 m', menos: 14 }] } };
  assert.equal(P.repaso(h).fallas.find((x) => x.k === 'eje').v, 'cru'); h.plan.m.wspd = 3; assert.equal(P.repaso(h).fallas.find((x) => x.k === 'eje').v, 'mex');
});
test('cada vuelo que pide la escuela existe en Vuela', () => {
  const app = fs.readFileSync(path.join(__dirname, '../vuela/js/app.js'), 'utf8'), esc = fs.readFileSync(path.join(__dirname, '../escuela.js'), 'utf8');
  const ids = [...app.matchAll(/id: '(\w+)', t: '/g)].map((x) => x[1]), M = global.window.ESCUELA.materias;
  const pide = [...esc.matchAll(/'(\w{3}-\d)': \['(\w+)', '/g)]; assert.equal(pide.length, 6);
  for (const [, l, v] of pide) { assert.ok(ids.includes(v), v); const [m, i] = l.split('-'); assert.ok(M.find((x) => x.id === m).lecciones[+i], l); }
  for (const x of Object.values(P.REPASO)) if (x[2]) assert.ok(ids.includes(x[2]), x[2]);
});
