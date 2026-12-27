// El iPhone es el volante: lo ladeas y el avión se ladea; acercas la orilla de arriba y la nariz sube.
// Se trabaja con la dirección de «arriba» que da el sensor, así no importa si lo tienes parado o casi acostado.
const cl = (x, a, b) => Math.min(b, Math.max(a, x)), D = Math.PI / 180, r2d = 180 / Math.PI;
// grados que hay que inclinar para pedir todo el mando: [a los lados, hacia ti]
export const SENS = [['Suave', 38, 27], ['Normal', 28, 20], ['Rápida', 20, 14]];
export const hayInclina = () => typeof DeviceOrientationEvent !== 'undefined' && navigator.maxTouchPoints > 0;
// «arriba» visto desde el aparato: x a la derecha, y hacia la bocina, z saliendo de la pantalla
export const arriba = (beta, gamma) => [-Math.cos(beta * D) * Math.sin(gamma * D), Math.sin(beta * D), Math.cos(beta * D) * Math.cos(gamma * D)];
// ladeo y cabeceo de la pantalla cuando lo de arriba del dibujo queda a «a» grados del aparato
export function postura(u, a) { const s = Math.sin(a * D), c = Math.cos(a * D), r = u[0] * c - u[1] * s, v = u[0] * s + u[1] * c; return { la: Math.asin(cl(-r, -1, 1)) * r2d, ca: Math.atan2(v, u[2]) * r2d, v }; }
const curva = (x, muerta) => { const m = Math.abs(x); return m < muerta ? 0 : Math.sign(x) * Math.min(1, (m - muerta) / (1 - muerta)) ** 1.25; };
export class Inclina {
  // k: { mem }. La pantalla puede ir parada o acostada: el centro se toma de nuevo cada vez que gira
  constructor(k) { this.k = k; this.on = false; this.u = null; this.px = this.py = 0; this.base = null; this.quieto = 0; this.mal = 0; this.rev = 1; this._f = (e) => { if (e.beta == null || e.gamma == null) return; const n = arriba(e.beta, e.gamma), u = this.u; this.llego = true; if (!u) this.u = n; else for (let i = 0; i < 3; i++) u[i] += (n[i] - u[i]) * .38; }; }
  // 'si', 'no' (dijo que no), 'toca' (hace falta un toque) o 'nada' (este aparato no manda datos)
  async activa() { if (this.on) return 'si'; if (!hayInclina()) return 'nada'; const E = DeviceOrientationEvent; if (E.requestPermission) { let r; try { r = await E.requestPermission(); } catch { return 'toca'; } if (r !== 'granted') return 'no'; } addEventListener('deviceorientation', this._f); this.on = true; this.llego = false; this.base = null; for (let i = 0; i < 12 && !this.llego; i++) await new Promise((f) => setTimeout(f, 100)); if (!this.llego) { this.apaga(); return 'nada'; } return 'si'; }
  apaga() { removeEventListener('deviceorientation', this._f); this.on = false; this.px = this.py = 0; this.u = null; }
  angulo() { const w = typeof window.orientation === 'number' ? window.orientation : screen.orientation?.angle ?? 0; return (w > 180 ? w - 360 : w) * this.rev; }
  recentra() { this.base = null; this.quieto = 0; this.uc = this.ul = undefined; }
  // lo que tengas ahora pasa a ser el centro
  centra() { if (!this.u) return; const p = postura(this.u, this.angulo()); this.base = { la: cl(p.la, -14, 14), ca: p.ca }; }
  // falta acostarlo
  get parado() { return this.on && this.u ? Math.abs(this.la0 || 0) > 58 : false; }
  mueve(dt) { if (!this.on || !this.u) { this.px = this.py = 0; return; } const an = this.angulo(), p = postura(this.u, an); this.la0 = p.la; if (an !== this.an) { this.an = an; this.recentra(); }
    // si el navegador cuenta el ángulo al revés, se corrige solo
    if (Math.abs(an) === 90 && p.v < -.34 && Math.abs(p.la) < 45) { if ((this.mal += dt) > .45) { this.mal = 0; this.rev = -this.rev; this.recentra(); } } else this.mal = 0;
    if (Math.abs(p.la) > 58) { this.px = this.py = 0; return; }
    if (!this.base) { this.px = this.py = 0; const d = Math.abs(p.ca - (this.uc ?? p.ca)) + Math.abs(p.la - (this.ul ?? p.la)); this.uc = p.ca; this.ul = p.la; this.quieto = d < 40 * dt ? this.quieto + dt : 0; if (this.quieto > .35 && Math.abs(p.la) < 30) this.centra(); return; }
    const [, L, C] = SENS[this.k.mem.sens ?? 1], s = this.k.mem.invierte ? -1 : 1; let c = p.ca - this.base.ca; if (c > 180) c -= 360; if (c < -180) c += 360; this.px = curva((p.la - this.base.la) / L, .05); this.py = curva(c * s / C, .10); }
}
