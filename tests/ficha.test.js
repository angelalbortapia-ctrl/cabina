import test from 'node:test'; import assert from 'node:assert/strict'; import { ficha } from '../traspaso/pruebas/ficha.mjs';
test('los dos aviones cumplen su ficha: subida, crucero, despegue, frenada, planeo y pérdida', () => { for (const q of ficha()) assert.ok(!q.mal, `${q.n} ${q.q}: ${q.v} contra ${q.f} ${q.u}`); });
