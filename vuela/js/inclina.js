// El iPhone es el volante: lo ladeas y el avión se ladea; acercas la orilla de arriba y la nariz sube.
// Se trabaja con la dirección de «arriba» que da el sensor (la gravedad), así que no se va corriendo con el tiempo
// y no importa si lo tienes parado, acostado o boca abajo. El cero lo pone él con «Listo» o «Centrar»; nunca se pone solo.
const cl = (x, a, b) => Math.min(b, Math.max(a, x)), D = Math.PI / 180, r2d = 180 / Math.PI;
// grados que hay que inclinar para pedir todo el mando: [a los lados, hacia ti]
export const SENS = [[46, 32], [37, 26], [30, 21], [23, 16], [17, 12]];
// grados alrededor del cero que no mueven nada: [a los lados, hacia ti]
export const QUIETA = [[1.5, 1.5], [3, 3], [5.5, 5.5]];
export const hayInclina = () => typeof DeviceOrientationEvent !== 'undefined' && navigator.maxTouchPoints > 0;
// «arriba» visto desde el aparato: x a la derecha, y hacia la bocina, z saliendo de la pantalla
export const arriba = (beta, gamma) => [-Math.cos(beta * D) * Math.sin(gamma * D), Math.sin(beta * D), Math.cos(beta * D) * Math.cos(gamma * D)];
// ladeo y cabeceo de la pantalla cuando lo de arriba del dibujo queda a «a» grados del aparato
export function postura(u, a) { const s = Math.sin(a * D), c = Math.cos(a * D), r = u[0] * c - u[1] * s, v = u[0] * s + u[1] * c; return { la: Math.asin(cl(-r, -1, 1)) * r2d, ca: Math.atan2(v, u[2]) * r2d, v }; }
// fuera de la zona quieta arranca desde cero, sin brinco, y al principio va más suave
const curva = (g, quieta, todo) => { const m = Math.abs(g); return m < quieta ? 0 : Math.sign(g) * Math.min(1, (m - quieta) / Math.max(2, todo - quieta)) ** 1.25; };
const vuelta = (x) => x > 180 ? x - 360 : x < -180 ? x + 360 : x;
export class Inclina {
  constructor(k) { this.k = k; this.on = false; this.u = null; this.px = this.py = 0; this.base = null; this.rev = 1; this.lad = 0; this.sua = 1;
    // el temblor de la mano se filtra; un movimiento de verdad pasa casi directo
    this._f = (e) => { if (e.beta == null || e.gamma == null) return; const n = arriba(e.beta, e.gamma), u = this.u; this.llego = true; if (!u) { this.u = n; return; } const d = Math.hypot(n[0] - u[0], n[1] - u[1], n[2] - u[2]), k = cl(.10 + d * 5, .10, .6); for (let i = 0; i < 3; i++) u[i] += (n[i] - u[i]) * k; }; }
  // 'si', 'no' (dijo que no), 'toca' (hace falta un toque) o 'nada' (este aparato no manda datos)
  async activa() { if (this.on) return 'si'; if (!hayInclina()) return 'nada'; const E = DeviceOrientationEvent; if (E.requestPermission) { let r; try { r = await E.requestPermission(); } catch { return 'toca'; } if (r !== 'granted') return 'no'; } addEventListener('deviceorientation', this._f); this.on = true; this.llego = false; this.base = null; for (let i = 0; i < 12 && !this.llego; i++) await new Promise((f) => setTimeout(f, 100)); if (!this.llego) { this.apaga(); return 'nada'; } return 'si'; }
  apaga() { removeEventListener('deviceorientation', this._f); this.on = false; this.px = this.py = 0; this.u = null; this.base = null; }
  angulo() { const w = typeof window.orientation === 'number' ? window.orientation : screen.orientation?.angle ?? 0; return (w > 180 ? w - 360 : w) * this.rev; }
  postura() { return this.u ? postura(this.u, this.angulo()) : null; }
  // lo que tengas ahora pasa a ser el centro. Si el navegador cuenta el giro de la pantalla al revés, se corrige aquí, nunca a medio vuelo
  centra() { if (!this.u) return false; let p = this.postura(); if (Math.abs(this.angulo()) === 90 && this.u[2] > .25 && p.v < -.3) { this.rev = -this.rev; p = this.postura(); } this.base = { la: cl(p.la, -25, 25), ca: p.ca }; this.an = this.angulo(); this.px = this.py = 0; this.lad = 0; this.sua = 0; return true; }
  // ¿lo sigues agarrando más o menos como cuando lo centraste?
  get igual() { const p = this.postura(), b = this.base; return !!p && !!b && this.an === this.angulo() && Math.abs(vuelta(p.ca - b.ca)) < 9 && Math.abs(p.la - b.la) < 9; }
  // con el giro de pantalla bloqueado se queda volteado de lado
  get parado() { return this.lad > 1.2; }
  mueve(dt) { if (!this.on || !this.u) { this.px = this.py = 0; return; } const p = this.postura(), an = this.angulo();
    // la pantalla se volteó: el cero de los lados es el horizonte y conserva cómo lo tenías acostado; entra poco a poco
    if (this.base && an !== this.an) { this.an = an; this.base = { la: 0, ca: this.base.ca }; this.sua = -.5; }
    this.lad = Math.abs(p.la) > 65 ? this.lad + dt : 0; this.p = p; if (!this.base || this.parado) { this.px = this.py = 0; return; }
    this.sua = Math.min(1, this.sua + dt * 2); const f = Math.max(0, this.sua), m = this.k.mem, [L, C] = SENS[m.sensi ?? 2], [ql, qc] = QUIETA[m.quieta ?? 1], a = p.la - this.base.la, c = vuelta(p.ca - this.base.ca);
    // al ladearlo como volante el cabeceo se mueve solito unos grados: la zona quieta crece con el ladeo
    this.px = curva(a, ql, L) * f; this.py = curva(c * (m.invierte ? -1 : 1), qc + Math.abs(a) * .12, C + Math.abs(a) * .12) * f; }
}
