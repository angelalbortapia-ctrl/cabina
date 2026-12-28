const { test } = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const D = JSON.parse(fs.readFileSync(path.join(__dirname, '../vuela/datos/campo.json'))), P = JSON.parse(fs.readFileSync(path.join(__dirname, '../modelo/pistas.json')));
const dentro = (e, n, [x, y, l, w, h], m = 0) => { const a = e - x, b = n - y; return Math.abs(a * Math.sin(h) + b * Math.cos(h)) < w / 2 + m && Math.abs(a * Math.cos(h) - b * Math.sin(h)) < l / 2 + m; };
const lejos = (p, e, n) => { const a = e - p.e0, b = n - p.n0, s = a * p.ue + b * p.un; return s < -60 || s > p.L + 60 ? 999 : Math.abs(a * p.un - b * p.ue); };
for (const ic in D) test('aeropuerto ' + ic, () => {
  const d = D[ic], pis = P.filter((p) => p.ic === ic); assert.ok(d.rayas.length > 10 && d.han.length); assert.equal(d.dobles.length, d.letreros.length);
  for (const [e, n] of d.P) { assert.ok(pis.every((p) => lejos(p, e, n) > 70), 'avión parado junto a la pista'); for (const [x, y, l, w, , h] of [...d.ter, ...d.han]) assert.ok(!dentro(e, n, [x, y, l, w, h]), 'avión dentro de un edificio'); }
  for (const [x, y, l, w, , h] of [...d.ter, ...d.han]) for (const a of [-.5, 0, .5]) for (const b of [-.5, 0, .5]) { const e = x + Math.cos(h) * l * a + Math.sin(h) * w * b, n = y - Math.sin(h) * l * a + Math.cos(h) * w * b; assert.ok(pis.every((p) => lejos(p, e, n) > 60), 'edificio sobre la pista'); }
  for (const p of d.pas) assert.ok(d.P[p[3]]);
});
