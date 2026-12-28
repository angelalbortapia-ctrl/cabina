import test from 'node:test'; import assert from 'node:assert/strict'; import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
test('el instructor aterriza suave y sin volver a subir, con y sin viento', () => {
  const L = execFileSync('node', [fileURLToPath(new URL('../traspaso/pruebas/aterriza.mjs', import.meta.url))]).toString().trim().split('\n').slice(0, -1).map((l) => l.match(/^(\w+) (\S+) (\S+) (\S+) baja (\S+) sube (\S+) en (\S+) kt (\S+) ?(.*)$/));
  assert.equal(L.length, 36); for (const [t, , , , ra, baja, sube, en, , roto] of L) { assert.equal(roto, '', t); assert.ok(+baja < (+ra ? 480 : t.startsWith('737') ? 340 : 230), t); assert.ok(+sube < (+ra ? 2 : .8) && +en > 50 && +en < 900, t); }
});
