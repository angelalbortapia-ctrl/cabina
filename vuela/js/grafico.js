// El puente entre Vuela y el motor nuevo (motor/motor.js: cielo, nubes y terreno de Tailfin sobre WebGPU).
// Aquí se decide el clima, la calidad y cuándo regresar al motor de siempre.
import * as T from '../lib187/three.webgpu.min.js';
const cl = (x, a, b) => Math.min(b, Math.max(a, x));
// puntos por pixel, casas [radio, parte, torres], árboles cerca y lejos, nubes
const NIV = [{ dpr: 1, c: [1500, .25, 6500], a: 0, l: 0, n: 0 }, { dpr: 1.35, c: [2400, .45, 9000], a: .3, l: 0, n: 1 }, { dpr: 1.65, c: [4000, .8, 13000], a: .8, l: .8, n: 2 }, { dpr: 2, c: [5600, 1, 17000], a: 1, l: 1, n: 3 }];
export class Grafico {
  static async abre(k) { const g = new Grafico(k); await g._abre(); return g; }
  constructor(k) { this.k = k; this.chico = Math.min(screen.width, screen.height) < 700; this.niv = this.inicial = this.chico ? 2 : 3; this.malos = this.bien = 0; this.sol = new T.Vector3(); this.v = new T.Vector3(); this.p0 = null; this.fija = 0; }
  async _abre() { const c = this.lz = document.createElement('canvas'); c.id = 'lienzoG'; this.k.lienzo.before(c); const { crea } = await import('../motor/motor.js'); let tarde; const lim = new Promise((_, no) => { tarde = setTimeout(() => no(new Error('tardó en abrir')), 15000); });
    try { this.m = await Promise.race([crea({ lienzo: c, mundo: this.k.mundo, chico: this.chico, alPerder: () => this.k.cae('se cerró a medio vuelo') }), lim]); } catch (e) { c.remove(); throw e; } finally { clearTimeout(tarde); } }
  // lo que Vuela coloca alrededor de la cámara pasa tal cual al motor nuevo
  arma({ E1, E2, agua }) { this.E2 = E2; this.agua = agua; this.m.cerca.add(E1, E2); }
  quita({ E1, E2 }) { this.m.ves.deshaz(); this.m.cerca.remove(E1, E2); E2.visible = true; this.m.dispone(); this.lz.remove(); }
  nivel(n) { this.niv = cl(n, 0, 3); const q = NIV[this.niv]; this.m.presupuesto(q.n); this.m.casas.calidad(...q.c); this.m.bosque.calidad(q.a); this.m.lejos.calidad(q.l); }
  // el mundo va con los puntos de su nivel; el avión y el tablero siempre finos, que son letras
  puntos() { return Math.min(devicePixelRatio || 1, NIV[this.niv].dpr); } finos() { return Math.min(devicePixelRatio || 1, this.niv ? 2 : 1.6); }
  mide(W, H, esc) { this.m.mide(W, H, this.puntos() * esc, this.finos()); }
  // cada 45 cuadros se ve cuánto tardan. Cuenta el de en medio, no el promedio: un tirón suelto al bajar fotos no debe bajar la calidad
  cuenta(dt) { (this.L ||= []).push(dt); }
  vigila() { const L = (this.L || []).sort((a, b) => a - b), m = L[Math.floor(L.length * .6)] || 0; this.L = []; if (this.fija > 0) { this.fija--; return; } const pon = (n) => { this.nivel(n); this.mide(innerWidth, innerHeight, 1); this.fija = 2; this.malos = this.bien = 0; };
    // en ahorro de batería el iPhone se queda clavado en 30 por segundo: bajar la calidad ahí no sirve
    const cl30 = Math.abs(m - .0333) < .0012; if (cl30 && this.de30 === this.niv + 1) { this.lim = .045; this.de30 = null; pon(this.niv + 1); return; } if (m > (this.lim || .0245)) { this.de30 = cl30 && !this.lim ? this.niv : null; this.bien = 0; if (this.niv > (m > .036 ? 0 : 1)) { if (this.subio) this.techo = this.niv - 1; pon(this.niv - 1); } else if (m > .058 && ++this.malos > 5) this.k.cae('iba lento'); } else { this.malos = 0; if (m < (this.lim ? .036 : .0176) && this.niv < Math.min(this.inicial, this.techo ?? 9) && ++this.bien > 24) { this.subio = 1; pon(this.niv + 1); } } }
  clima() { const c = this.k.clima(), vis = this.k.mundo.u.uVis.value, v = this.k.viento(), ll = c.llueve > .05; let cual = 'golden-cumulus', cubre = c.solo ? .12 : c.cubre == null ? .42 : cl(.12 + c.cubre * .8, .1, .92); if (ll || c.gris > .5) { cual = 'overcast-rain'; cubre = .85; } if (c.cubre === 0) cual = 'sky-clear'; return { cual, cubre, base: ll ? 1250 : 1500, bruma: cl(90000 / vis, 1, 14), viento: [v[1] + 3, -v[0] + 2] }; }
  /** pide revisar el suelo dentro de un momento: al empezar un vuelo y al cambiar de mapa */
  revisa(n = 50) { this.rv = n; this.mal2 = 0; }
  _revisa() { const q = this.m.suelo(); this.visto = q; if (q < 0 || q > .01 || (this.agl > 12 && !this.m.fallas.length)) { this.mal2 = 0; return; } if (++this.mal2 < 2) { this.rv = 60; return; } if (!window.__pruebas) this.k.cae('no dibujó el suelo' + (this.m.fallas[0] ? ': ' + this.m.fallas[0] : '')); }
  dibuja({ dt, ahora, cabina, E2, q, avion, agl = 99 }) { this.agl = agl; const { C, cam, mundo } = this.k, u = mundo.u; this.E2.visible = E2; const p = [C.e + avion.x, C.u + avion.y, C.n - avion.z], a = this.p0; this.p0 = p; const v = a && dt > .001 && Math.hypot(p[0] - a[0], p[2] - a[2]) < 60 ? [(p[2] - a[2]) / dt, (p[0] - a[0]) / dt, -(p[1] - a[1]) / dt] : [0, 0, 0]; if (a && Math.hypot(p[0] - a[0], p[2] - a[2]) > 400) this.m.corta();
    if (this.agua) this.agua.vi.visible = this.agua.li.visible = false; this.m.ves.uC.value.copy(this.k.repC());
    this.m.cuadro({ C, cam, cerca: cabina ? .1 : cl(C.agl * .04, .25, 1.2), dt, t: ahora, sol: this.sol.copy(this.k.sol()), avion, v, q, cabina, avi: E2 ? this.E2 : null, clima: this.clima(), noche: u.uNoche.value, faro: u.uFaro.value, faroD: u.uFaroD.value, vis: u.uVis.value, luz: this.k.luz }); if (this.rv > 0 && --this.rv === 0) this._revisa(); const f = !!mundo.fuera && u.uVC.value.z > 0; if (f !== this.fu) { this.fu = f; this.revisa(40); } }
  // dibuja escondido hasta que estén la foto de abajo y los programas de la tarjeta
  async calienta(cuadro) { const t0 = performance.now(); for (let i = 0; i < 40; i++) { cuadro(); await new Promise((r) => setTimeout(r, 40)); if (i > 4 && !this.m.te.faltan || performance.now() - t0 > (window.__pruebas ? 3000 : 9000)) break; } }
}
