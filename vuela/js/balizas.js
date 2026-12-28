// Lo que hay parado en las orillas de cada pista: luces de borde, umbral y final, la fila de aproximación con sus postes y las cajas del PAPI.
// Son los mismos lugares que prenden de noche en faroles.js y en luzPapi. El tamaño de cada pieza va a ojo.
import * as T from '../lib187/three.module.min.js';
const co = (h) => new T.Color(h), AM = co('#e0a21a'), VI = co('#eef2f4'), VE = co('#2f9a5c'), RO = co('#b8271c'), GR = co('#8f9599'), NA = co('#d8571b'), BL = co('#eceae4'), CE = co('#a8a49a'), OS = co('#24272a');
/** pone en la pila las piezas de una pista. marco y piso son los de aeropuerto.js */
export function balizas(pila, p, marco, piso) {
  const W = p.ancho / 2 + 1.5, n = Math.round(p.L / 60), en = (s, t) => [p.e0 + p.ue * s + p.un * t, p.n0 + p.un * s - p.ue * t], m = (s, t) => { const [e, q] = en(s, t); return marco(e, q, p.rumbo, piso(e, q)); };
  const luz = (s, t, c) => { const f = m(s, t); pila.caja(f, -.24, .24, 0, .05, -.24, .24, CE).caja(f, -.05, .05, .05, .28, -.05, .05, AM, 't').caja(f, -.13, .13, .28, .36, -.13, .13, AM).caja(f, -.10, .10, .36, .52, -.10, .10, c); };
  for (let i = 0; i <= n; i++) for (const l of [-1, 1]) luz(i / n * p.L, W * l, VI);
  for (let t = -W; t <= W + .1; t += W / 5) { luz(-1.5, t, VE); luz(p.L + 1.5, t, RO); }
  // aproximación: barra de focos sobre postes; la de 300 m lleva los brazos
  for (const [s0, d] of [[0, -1], [p.L, 1]]) for (let i = 1; i <= 7; i++) { const f = m(s0 + d * 60 * i, 0), h = .5 + i * .16, br = i === 5 ? 10.6 : 2; pila.caja(f, -br, br, h, h + .12, -.06, .06, NA); for (let x = -br + .3; x < br; x += br > 3 ? 3.3 : 1.7) pila.caja(f, x - .06, x + .06, -.3, h, -.06, .06, i % 2 ? NA : BL, 't');
    for (const x of i === 5 ? [-10, -9, -8, -7, -6, -1.4, 0, 1.4, 6, 7, 8, 9, 10] : [-1.4, 0, 1.4]) pila.caja(f, x - .13, x + .13, h + .12, h + .38, -.12, .14, OS).caja(f, x - .10, x + .10, h + .15, h + .35, d * .13 - .03, d * .13 + .03, VI); }
  // PAPI: cuatro cajas sobre losa, a la izquierda de quien llega
  for (let i = 0; i < 4; i++) { const f = m(300, -(p.ancho / 2 + 14 + i * 9)); pila.caja(f, -1.1, 1.1, 0, .08, -1.1, 1.1, CE); for (const x of [-.55, .55]) for (const z of [-.5, .5]) pila.caja(f, x - .05, x + .05, .08, .55, z - .05, z + .05, AM, 't'); pila.caja(f, -.75, .75, .55, 1.12, -.75, .75, NA).caja(f, -.62, .62, .66, 1.0, -.79, -.75, OS); for (const x of [-.32, .32]) pila.caja(f, x - .16, x + .16, .70, .96, -.82, -.78, VI); }
}
