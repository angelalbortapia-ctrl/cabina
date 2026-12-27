const test = require('node:test'), as = require('node:assert');
const cerca = (a, b, d = .5) => as.ok(Math.abs(a - b) < d, `${a} no es ${b}`);
test('inclinar: el teléfono acostado de los dos lados da el mismo mando', async () => {
  const { arriba, postura } = await import('../vuela/js/inclina.js'); const D = Math.PI / 180;
  // de la postura (ladeo, cabeceo) a lo que manda el sensor, y de regreso
  for (const lado of [1, -1]) for (const [la, ca] of [[0, 40], [20, 40], [-30, 60], [10, 15]]) { const y = Math.sin(la * D) * lado, x = Math.cos(la * D) * Math.sin(ca * D) * lado, z = Math.cos(la * D) * Math.cos(ca * D), u = arriba(Math.asin(y) / D, Math.atan2(-x, z) / D); cerca(u[0], x, .01); cerca(u[1], y, .01); const p = postura(u, 90 * lado); cerca(p.la, la); cerca(p.ca, ca); }
});
test('inclinar: con el teléfono parado también', async () => { const { arriba, postura } = await import('../vuela/js/inclina.js'); const D = Math.PI / 180; for (const [la, ca] of [[0, 45], [20, 45], [-25, 70]]) { const x = -Math.sin(la * D), y = Math.cos(la * D) * Math.sin(ca * D), z = Math.cos(la * D) * Math.cos(ca * D), p = postura(arriba(Math.asin(y) / D, Math.atan2(-x, z) / D), 0); cerca(p.la, la); cerca(p.ca, ca); } });
test('inclinar: parado de frente se nota como volteado de lado', async () => { const { arriba, postura } = await import('../vuela/js/inclina.js'); as.ok(Math.abs(postura(arriba(80, 0), 90).la) > 58); });
