// El viento contra los cerros: sube por la ladera que le da de frente, baja del otro lado y ahí revuelve.
// La forma sale del terreno real y de tu viento; los números son un modelo sencillo, no un pronóstico.
// Lo que se cuida es lo que avisa el manual AIM de la FAA (7-6-7): del lado contrario al viento las bajadas pueden ganarle al avión.
const cl = (x, a, b) => Math.min(b, Math.max(a, x)), KT = .514444;
export class Montana {
  constructor(altura) { this.alt = altura; this.limpia(); }
  limpia() { this.w = this.t = 0; this.w1 = this.t1 = 0; this.k = 0; this.lee = 0; }
  // n, e, h: dónde vas; vn, ve: hacia dónde va el viento a tu altura
  calcula(n, e, h, vn, ve) {
    const V = Math.hypot(vn, ve); if (V < 3.2) return { w: 0, t: 0, lee: 0 }; const a = vn / V, b = ve / V, H = this.alt, aqui = H(n, e), agl = Math.max(0, h - aqui);
    if (agl > 3200) return { w: 0, t: 0, lee: 0 };
    const pen = cl((H(n + a * 450, e + b * 450) - H(n - a * 450, e - b * 450)) / 900, -.45, .45); let w = V * pen * 1.8 * Math.exp(-agl / 1300) * cl(agl / 80, 0, 1), lee = 0;
    for (let i = 1; i <= 5; i++) { const d = i * 850, c = H(n - a * d, e - b * d), s = cl((c - aqui - 160) / 500, 0, 1) * cl((c + 750 - h) / 700, 0, 1) * (1 - (i - 1) * .13); if (s > lee) lee = s; }
    w -= V * .34 * lee * cl(agl / 60, 0, 1); return { w: cl(w, -8, 6.5), t: lee * cl(V / (15 * KT), 0, 1.6) * .75, lee };
  }
  paso(p, vn, ve, dt) { this.k -= dt; if (this.k <= 0) { this.k = .2; const r = this.calcula(p[0], p[1], -p[2], vn, ve); this.w1 = r.w; this.t1 = r.t; this.lee = r.lee; } const f = 1 - Math.exp(-dt / 1.6); this.w += (this.w1 - this.w) * f; this.t += (this.t1 - this.t) * f; return this.w; }
}
