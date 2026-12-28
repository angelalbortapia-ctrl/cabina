const { test } = require('node:test'), assert = require('node:assert');
const vk = (k) => k, o = (x) => ({ ias: 65 * .514444, gs: 33, track: 0, rumbo: 0, alt: 1000, ...x }), p = { id1: '05L', e0: 0, n0: 5000, ue: 0, un: 1, L: 3900, elev: 700 };
test('los números dicen lo que quieres llevar', async () => {
  const { meta, pide } = await import('../vuela/js/hud.js'), m = meta({ aros: [{ e: 3000, n: 3000, h: 1300, ok: false, vel: 80 }], pos: [0, 0], o: o(), vk, ini: null, p: null });
  assert.ok(Math.abs(m.rel - Math.PI / 4) < 1e-9 && m.v === 80); const q = pide(m, o()); assert.match(q.r[0], /45° ▶/); assert.match(q.v[0], /▲ a 80/); assert.match(q.h[0], /▲ a/);
  const f = meta({ aros: [], pos: [0, 0], o: o({ alt: 700 + 5260 * .0524 + 1.2 }), vk, p }); assert.equal(f.v, 65); assert.deepEqual(pide(f, o({ alt: 700 + 5260 * .0524 + 1.2 })).h, ['bien', 'bien']); assert.ok(Math.abs(f.rel) < .01);
  assert.equal(meta({ aros: [], pos: [0, 0], o: o(), vk, p: null }), null);
});
