// La luz de adentro de la cabina. modelo/luz.py dejó en cada punto cuánta luz de afuera le llega y de qué lado (con rebotes);
// aquí se junta con el cielo, el suelo y el sol de este momento, vistos desde el avión: por eso cambia al virar.
export const GANA = 2.6;
/** L: {uL0, uLx, uLy, uLz} con r g b. i: giro del mundo al avión (cuaternión). cie, sue: brillo del cielo y del suelo; sol: fuerza del sol; d: hacia el sol */
export function ponLuz(L, i, cie, sue, sol, d, k = GANA) {
  const gira = (v) => { const { x, y, z, w } = i, a = 2 * (y * v.z - z * v.y), b = 2 * (z * v.x - x * v.z), c = 2 * (x * v.y - y * v.x); return [v.x + w * a + y * c - z * b, v.y + w * b + z * a - x * c, v.z + w * c + x * b - y * a]; };
  const u = gira({ x: 0, y: 1, z: 0 }), s = gira(d), so = .55 / 12.566 * (d.y > -.02 ? 1 : 0), e = [L.uLx.value, L.uLy.value, L.uLz.value], n = (c, j) => c.isColor || c.r != null ? [c.r, c.g, c.b][j] : [c.x, c.y, c.z][j], pon = (v, a) => v.set(a[0], a[1], a[2]);
  const q = [0, 1, 2].map((j) => [n(cie, j) * k, n(sue, j) * k, n(sol, j) * so * k]);
  pon(L.uL0.value, q.map(([c, g, h]) => (c + g) / 2 + h)); for (let a = 0; a < 3; a++) pon(e[a], q.map(([c, g, h]) => u[a] * (c - g) * .75 + 3 * h * s[a]));
}
