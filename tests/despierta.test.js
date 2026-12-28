import test from 'node:test'; import assert from 'node:assert/strict';
import { Despierta } from '../vuela/js/despierta.js';
const arma = (falla = 0) => {
  const oye = {}, on = (n, f) => (oye[n] ||= []).push(f), m = { quiere: false, pedidos: 0, falla, lazo: null };
  const nav = { wakeLock: { request: async () => { m.pedidos++; if (m.falla) { m.falla--; throw Object.assign(new Error('no'), { name: 'NotAllowedError' }); } return m.lazo = { released: false, async release() { this.released = true; } }; } } };
  const doc = { hidden: false, addEventListener: on }, win = { addEventListener: on, setInterval: () => 0 };
  m.d = new Despierta(() => m.quiere, nav, doc, win); m.doc = doc; m.suena = async (n) => { for (const f of oye[n] || []) f(); await new Promise((r) => setImmediate(r)); }; return m;
};
test('se prende al volar y se suelta al terminar', async () => { const m = arma(); await m.suena('pointerup'); assert.equal(m.pedidos, 0); m.quiere = true; await m.suena('pointerup'); assert.ok(m.d.prendida); await m.suena('pointerup'); assert.equal(m.pedidos, 1); m.quiere = false; await m.suena('pointerup'); assert.ok(!m.d.prendida && m.lazo.released); });
test('la vuelve a pedir si iOS la soltó al salir de la app', async () => { const m = arma(); m.quiere = true; await m.suena('pointerup'); m.doc.hidden = true; m.lazo.released = true; await m.suena('visibilitychange'); assert.equal(m.pedidos, 1); m.doc.hidden = false; await m.suena('visibilitychange'); assert.ok(m.d.prendida); });
test('si al regresar la niega, el siguiente toque la consigue', async () => { const m = arma(1); m.quiere = true; await m.suena('visibilitychange'); assert.ok(!m.d.prendida); assert.equal(m.d.falla, 'NotAllowedError'); await m.suena('pointerup'); assert.ok(m.d.prendida); });
test('en un teléfono sin permiso no truena', async () => { const d = new Despierta(() => true, {}, { addEventListener() { } }, { addEventListener() { }, setInterval() { } }); await d.revisa(); assert.ok(!d.prendida); });
