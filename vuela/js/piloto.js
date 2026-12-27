// El instructor sabe volar: mueve los mismos mandos que tú (palanca, gas, flaps y pedales), nada de trampas.
// Con él se muestra la maniobra, se recupera el avión cuando algo sale mal y se prueban los vuelos.
const KT = .514444, cl = (x, a, b) => Math.min(b, Math.max(a, x)), dif = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
export class Piloto {
  constructor(av) { this.av = av; this.px = this.py = this.pp = 0; this.I = 0; }
  toma() { this.I = 0; this.suelto = 0; }
  rumbo(r, mx = .42) { const o = this.av.o; this.px = cl((cl(dif(r, o.track) * 1.1, -mx, mx) - o.ala) * 2.2, -1, 1); }
  nariz(c) { this.py = cl((c - this.av.o.cab) * 7, -1, 1); }
  // c = { p: pista, aros, toque, cru, sin: motor apagado }; devuelve en qué parte va
  mueve(dt, c) { const av = this.av, o = av.o, x = av.ctl, p = c.p; this.pp = 0; const k = c.aros.findIndex((a) => !a.ok); let s = 0, t = 0; if (p) { const a = av.pos[1] - p.e0, b = av.pos[0] - p.n0; s = a * p.ue + b * p.un; t = a * p.un - b * p.ue; }
    if (o.tierra) { if (c.toque || k > 0 || k < 0) { x.gas = 0; x.freno = o.gs > 1 ? .6 : 0; this.py = 0; this.px = c.cru ? .6 : p ? cl(-t * .05 + dif(p.rumbo, o.rumbo) * 3, -1, 1) : 0; if (c.cru) this.pp = cl(dif(p.rumbo, o.rumbo) * 3 - t * .04, -1, 1); return 'frena'; }
      x.gas = Math.min(1, x.gas + dt * .7); x.park = false; x.freno = 0; this.px = p ? cl(-t * .04 + dif(p.rumbo, o.rumbo) * 3, -1, 1) : 0; if (o.ias > 55 * KT) { this.py = .95; if (p) this.pp = cl(-t * .10 + dif(p.rumbo, o.rumbo) * 6 + .02, -1, 1); } else this.py = 0; return o.ias > 53 * KT ? 'rota' : 'carrera'; }
    if (o.agl < 22 && k === 0 && c.aros[0].sube !== false && x.gas > .9) { this.rumbo(p ? p.rumbo + cl(-t * .01, -.3, .3) : o.rumbo, .22); this.nariz(o.ias < 66 * KT ? .165 : .13); if (p) this.pp = cl(dif(p.rumbo, o.rumbo) * 6, -.8, .8); return 'sube'; }
    if (k >= 0) { const a = c.aros[k], D = Math.hypot(a.e - av.pos[1], a.n - av.pos[0]), va = a.vel ?? 74, sube = a.h > o.alt + (a.crucero ? 25 : -10) && a.sube !== false; let br = Math.atan2(a.e - av.pos[1], a.n - av.pos[0]);
      const vs = cl((a.h - o.alt) / Math.max(4, D / Math.max(20, o.gs)), -3.5, 4); this.rumbo(br, .42);
      if (a.sube !== false && sube) { x.gas = 1; this.nariz(cl((o.ias - (a.crucero ? 78 : va) * KT) * .02 + .06, -.12, .2)); } else if (a.crucero) { x.gas = cl(.72 + (a.h - o.alt) * .002, .45, 1); this.nariz(cl(.02 + (a.h - o.alt) * .002 - o.vs * .025, -.10, .14)); } else { this.nariz(cl((o.ias - va * KT) * .02 + .06, -.12, .2)); x.gas = cl(.5 + (vs - o.vs) * .14, 0, 1); }
      x.flaps = (a.fl ?? 0) / 30; return a.fase || (k < 1 ? 'sube' : 'ruta'); }
    if (c.per) { if (c.per.f === 1) { this.px = cl(-o.ala * 2.4, -1, 1); x.gas = Math.min(1, x.gas + dt * 1.2); this.nariz(o.ias < 60 * KT ? -.09 : .06); return 'recupera'; } x.gas = Math.max(0, x.gas - dt * .4); this.px = cl(-o.ala * 2, -1, 1); this.py = cl(-o.vs * .35 + .25, 0, 1); return o.aviso > .3 ? 'bocina' : 'frenando'; }
    if (!p) { this.rumbo(o.track); this.nariz(.05); x.gas = .65; return 'ruta'; }
    if (c.cru) return this._cruzado(o, x, p, s, t);
    x.flaps = 1; const h = o.alt - 1.1 - p.elev; this.rumbo(p.rumbo + cl(-t * .0035, -.5, .5)); if (h < 16 && s < -40 - h * 6) { x.gas = cl(.72 + (16 - h) * .03, 0, 1); this.nariz(cl(.03 - o.vs * .04, -.02, .11)); return 'final'; }
    const hf = cl(-o.vs * 2.6, 6, 11), va = 65 + cl((o.ias - o.gs) / KT - 4, 0, 18) * .4; if (h < hf) { x.gas = Math.max(0, x.gas - dt * (o.vs < -2 ? .25 : 1)); this.nariz(cl(.02 + (hf - h) * .010 + cl(-o.vs - 1, 0, 3) * .035, 0, .14)); return 'redondeo'; }
    const er = h - (-s + 380) * .0524, vs = -o.gs * .0524 - er * .09; this.nariz(cl((o.ias - va * KT) * .012, -.12, .08)); x.gas = cl(.45 + (vs - o.vs) * .12, 0, 1); return 'final'; }
  _cruzado(o, x, p, s, t) { const av = this.av, h = o.alt - 1.1 - p.elev, vl = av.v[1] * p.un - av.v[0] * p.ue, al = cl((cl(-t * .12, -6, 6) - vl) * .05, -.25, .25); if (h < 24) this.pp = cl(dif(p.rumbo, o.rumbo) * 4 + (this.I += dif(p.rumbo, o.rumbo) * .06), -1, 1); this.px = cl((al - o.ala) * 2.4, -1, 1); if (h < 6) { x.gas = 0; this.nariz(cl(.02 + (6 - h) * .012, 0, .11)); return 'redondeoX'; } const er = h - (-s + 250) * .0524, vs = -o.gs * .0524 - er * .06; this.nariz(cl((o.ias - 65 * KT) * .012, -.12, .08)); x.gas = cl(.42 + (vs - o.vs) * .12, 0, 1); return h < 24 ? 'endereza' : 'cangrejo'; }
  // alas niveladas, 75 nudos y subiendo: lo primero después de cualquier susto
  salva(dt, motor, alto) { const o = this.av.o, x = this.av.ctl; this.px = cl(-o.ala * 2.4, -1, 1); this.pp = 0; if (motor) { x.gas = 1; this.nariz(o.perdida > .1 || o.ias < 58 * KT ? -.02 : cl((o.ias - 76 * KT) * .02 + .06, -.05, alto ? .20 : .15)); } else this.nariz(cl((o.ias - 68 * KT) * .015 - .02, -.14, .05)); }
}
