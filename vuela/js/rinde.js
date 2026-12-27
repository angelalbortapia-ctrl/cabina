// Cuánto rinde la 172 con el peso y el aire de hoy: despega el mismo modelo de vuelo, sin dibujarlo.
import { Avion, KT, FT, D2R, atmosfera } from './vuelo.js';
const DT = 1 / 120, cl = (x, a, b) => Math.min(b, Math.max(a, x));
// elev en pies, temp en °C, hpa, masa en kg, frente = nudos de viento de frente
export function rinde({ elev, temp = 15, hpa = 1013, masa = 1080, frente = 0 }) {
  const el = elev * FT, a = new Avion({ suelo: () => el, atm: (h) => atmosfera(h, el, temp, hpa), viento: () => [-frente * KT, 0, 0] }); a.masa = masa; a.pon({}); a.ctl.park = false; a.ctl.gas = 1;
  let iE = 0, iA = 0, iT = 0, I = .08, roll = null, x0 = 0, h0 = 0, t0 = 0;
  for (let t = 0; t < 200; t += DT) {
    const o = a.o, c = a.ctl, w = a.w, k = o.ias / KT, h = o.rumbo > Math.PI ? o.rumbo - 2 * Math.PI : o.rumbo;
    if (o.tierra) { c.timon = cl(-6 * h - .05 * a.pos[1] - 1.5 * w[2], -1, 1); c.cabeceo = k > 54 ? cl(4 * (8 * D2R - o.cab) - w[1] + .15, -1, 1) : 0; c.alabeo = 0; }
    else { const e = o.ias - 74 * KT; I = cl(I + .004 * e * DT, -.1, .3); const ep = cl(I + .014 * e, -.1, .25) - o.cab; iE = cl(iE + 1.2 * ep * DT, -1, 1); c.cabeceo = cl(4 * ep - .9 * w[1] + iE, -1, 1); const ea = -o.ala; iA = cl(iA + .4 * ea * DT, -.4, .4); c.alabeo = cl(2 * ea - .45 * w[0] + iA, -1, 1); iT = cl(iT + 1.8 * o.beta * DT, -.8, .8); c.timon = cl(2.2 * o.beta + iT, -1, 1); }
    a.paso(DT); if (a.roto) break;
    if (roll === null && !a.o.tierra && a.o.agl > 1.8) { roll = a.pos[0]; }
    if (roll !== null && !t0 && t > 0 && a.o.agl > 30) { t0 = t; x0 = a.pos[0]; h0 = a.o.alt; }
    if (t0 && t - t0 > 45) { const vs = (a.o.alt - h0) / (t - t0); return { roll, fpm: vs / FT * 60, grad: (a.o.alt - h0) / (a.pos[0] - x0), libra: x0 }; }
  }
  return { roll: roll ?? 2500, fpm: 100, grad: .02, libra: 4000 };
}
// la carrera más corta: flaps 10 y nariz arriba a 51 nudos, como la pide el manual; metros hasta que se va al aire y hasta librar 15 m
export function corta({ elev, temp = 15, hpa = 1013, masa = 1080, dx = 0 }) {
  const el = elev * FT, a = new Avion({ suelo: () => el, atm: (h) => atmosfera(h, el, temp, hpa) }); a.masa = masa; a.dx = dx; a.pon({}); a.ctl.park = false; a.ctl.gas = 1; a.ctl.flaps = a.flap = 1 / 3; let iE = 0, iA = 0, iT = 0, roll = null;
  for (let t = 0; t < 110; t += DT) { const o = a.o, c = a.ctl, w = a.w, k = o.ias / KT, h = o.rumbo > Math.PI ? o.rumbo - 2 * Math.PI : o.rumbo;
    if (o.tierra) { c.timon = cl(-6 * h - .05 * a.pos[1] - 1.5 * w[2], -1, 1); c.cabeceo = k > 51 ? cl(4 * (8 * D2R - o.cab) - w[1] + .15, -1, 1) : 0; c.alabeo = 0; } else { const ep = cl(8 * D2R - (56 - k) * .004, .02, .16) - o.cab; iE = cl(iE + 1.2 * ep * DT, -1, 1); c.cabeceo = cl(4 * ep - .9 * w[1] + iE, -1, 1); iA = cl(iA - .4 * o.ala * DT, -.4, .4); c.alabeo = cl(-2 * o.ala - .45 * w[0] + iA, -1, 1); iT = cl(iT + 1.8 * o.beta * DT, -.8, .8); c.timon = cl(2.2 * o.beta + iT, -1, 1); }
    a.paso(DT); if (a.roto) break; if (roll === null && !a.o.tierra && a.o.agl > 1.5) roll = a.pos[0]; if (a.o.agl > 16.4) return { roll, libra: a.pos[0] }; }
  return { roll: roll ?? null, libra: null };
}
