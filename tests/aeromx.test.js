const { test } = require('node:test'), assert = require('node:assert');
globalThis.document ??= { createElement: () => ({ getContext: () => ({}) }) };
test('los aeropuertos de fuera no se enciman', async () => {
  const { AEROMX } = await import('../vuela/js/aeromx.js'), { Aeropuerto } = await import('../vuela/js/aeropuerto.js');
  const A = new Aeropuerto({ add() {} }, { aero: {} }); A.D = {};
  for (const ic in AEROMX) { A.mx(AEROMX[ic]); const d = A.D[ic]; assert.ok(d.P.length > 4, ic); const en = ([x, y, l, w, , h], e, n, m) => { const a = e - x, b = n - y; return Math.abs(a * Math.sin(h) + b * Math.cos(h)) < w / 2 + m && Math.abs(a * Math.cos(h) - b * Math.sin(h)) < l / 2 + m; };
    for (const [i, q] of d.P.entries()) { for (const t of [...d.ter, ...d.han]) assert.ok(!en(t, q[0], q[1], 6), ic + ': avión en edificio'); for (const r of d.P.slice(i + 1)) assert.ok(Math.hypot(q[0] - r[0], q[1] - r[1]) > 36, ic + ': aviones encimados'); for (const p of AEROMX[ic].P) { const a = q[0] - p.e0, b = q[1] - p.n0, s = a * p.ue + b * p.un; assert.ok(s < 0 || s > p.L || Math.abs(a * p.un - b * p.ue) > 100, ic + ': avión en la pista'); } }
    const a = AEROMX[ic], p = a.P[0], t = a.torre, e = p.e0 + p.ue * t[0] + p.un * t[1], n = p.n0 + p.un * t[0] - p.ue * t[1]; for (const q of [...d.ter, ...d.han]) assert.ok(!en(q, e, n, 5), ic + ': torre en edificio'); }
});
