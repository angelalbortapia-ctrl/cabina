import test from 'node:test'; import assert from 'node:assert/strict';
import { papi } from '../vuela/js/noche.js';
import { faroles } from '../vuela/js/faroles.js';
const p = { e0: 0, n0: 0, ue: 0, un: 1, elev: 2000 };
test('el PAPI cambia de rojo a blanco alrededor de 3 grados', () => { const en = (g) => papi(p, -5000, 0, 2000 + 5300 * Math.tan(g * Math.PI / 180)).bl; assert.deepEqual([2, 2.7, 3, 3.3, 4].map(en), [0, 1, 2, 3, 4]); });
test('los faroles caen sobre la calle y no pasan del tope', () => { const px = new Uint8Array(262144); for (let i = 0; i < 512; i++) px[256 * 512 + i] = 200; const L = faroles(px, 5000); assert.ok(L.length > 100 && L.length < 120, String(L.length)); assert.ok(L.every(([, y]) => Math.abs(y - 256.5) < .01)); assert.equal(faroles(px, 30).length, 30); });
