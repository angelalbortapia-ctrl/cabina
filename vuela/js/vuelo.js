// Modelo de vuelo propio de una Cessna 172S: cuerpo rígido con 6 grados de libertad,
// derivadas de estabilidad de libro (Roskam, McCormick), hélice por teoría del disco y
// tren con resorte. Los números del manual que cumple están en pruebas/manual.mjs.
export const KT = 0.514444, FT = 0.3048, D2R = Math.PI / 180, G = 9.80665;
const cl = (x, a, b) => (x < a ? a : x > b ? b : x);
const suave = (a, b, x) => { const t = cl((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

export const C172 = {
  S: 16.17, b: 11.0, c: 1.49, D: 1.93, Ix: 1285, Iy: 1825, Iz: 2667, vacio: 767, maximo: 1157,
  tren: [
    { n: 'nariz', r: [1.27, 0, 1.18], k: 40000, c: 4200, gira: 1 },
    { n: 'izq', r: [-0.42, -1.27, 1.21], k: 46000, c: 4600, freno: 1 },
    { n: 'der', r: [-0.42, 1.27, 1.21], k: 46000, c: 4600, freno: 1 },
  ],
  golpes: [['hélice', [2.05, 0, 0.80]], ['cola', [-5.0, 0, 0.1]], ['ala izquierda', [0.1, -5.5, -0.95]], ['ala derecha', [0.1, 5.5, -0.95]], ['panza', [0.2, 0, 0.62]]],
};
// El ala en diez pedazos, cinco por lado: dónde va cada uno (m desde el centro), cuánta ala es y cuánto está torcido.
// La 172 tiene la punta 3 grados más abajo que la raíz, por eso la pérdida empieza junto al fuselaje.
const TIRAS = [[.8, 1.6, 1.5], [2.05, 1.47, .75], [3.15, 1.35, 0], [4.2, 1.22, -.75], [5.1, .85, -1.5]].flatMap(([y, a, t]) => [[-y, a, t * D2R], [y, a, t * D2R]]); { const s = TIRAS.reduce((q, t) => q + t[1], 0); for (const t of TIRAS) t[1] /= s; }
// aire en calma y estándar; el juego la reemplaza por la de cada vuelo
export function atmosfera(alt, elev = 0, tC = 15, qnh = 1013.25) {
  const p = qnh * 100 * Math.pow(Math.max(0.2, 1 - 0.0065 * alt / 288.15), 5.25588);
  const T = tC + 273.15 + 0.0065 * (elev - alt);
  return { p, T, rho: p / (287.053 * T) };
}

export class Avion {
  constructor(aire = {}) {
    this.aire = { suelo: () => 0, atm: (h) => atmosfera(h), viento: () => [0, 0, 0], ...aire };
    this.masa = 1080; this.pos = [0, 0, 0]; this.v = [0, 0, 0]; this.q = [1, 0, 0, 0]; this.w = [0, 0, 0];
    this.ctl = { cabeceo: 0, alabeo: 0, timon: 0, comp: 0, gas: 0, flaps: 0, freno: 0, park: false, motor: true };
    this.flap = 0; this.rpm = 700; this.roto = null; this.golpe = null; this.o = { ias: 0, tas: 0, alt: 0, agl: 0, vs: 0, rumbo: 0, cab: 0, ala: 0, gs: 0, track: 0, alfa: 0, beta: 0, g: 1, tierra: true, rpm: 700, hp: 0, bola: 0, giro: 0, perdida: 0, aviso: 0, rueda: 0 };
    this.t = 0; this.tAire = 0; this.mezcla = 1; this.caida = 0; this.marcha = 0; this.pisa = [0, 0, 0]; this.toques = []; this.facil = false; this.s = new Float64Array(10);
  }
  pon({ n = 0, e = 0, alt = null, rumbo = 0, vel = 0, cab = 0, gas = 0 }) {
    const g = this.aire.suelo(n, e), tierra = alt === null;
    this.pos = [n, e, -(tierra ? g + 1.13 : alt)];
    const a = tierra ? 0.004 : cab, cy = Math.cos(rumbo / 2), sy = Math.sin(rumbo / 2), cp = Math.cos(a / 2), sp = Math.sin(a / 2);
    this.q = [cy * cp, -sy * sp, cy * sp, sy * cp];
    this.v = [vel * Math.cos(rumbo), vel * Math.sin(rumbo), 0]; this.w = [0, 0, 0];
    Object.assign(this.ctl, { cabeceo: 0, alabeo: 0, timon: 0, comp: 0, gas, flaps: 0, freno: 0, park: tierra, motor: true });
    this.flap = 0; this.rpm = 700 + gas * 1700; this.roto = null; this.golpe = null; this.t = 0; this.tAire = 0; this.o.tierra = tierra; this.pisa = tierra ? [1, 1, 1] : [0, 0, 0]; this.toques = []; this.s.fill(0); this.gota = 0;
  }
  paso(dt) {
    const A = C172, c = this.ctl, o = this.o, q = this.q, w = this.w, pos = this.pos, v = this.v;
    this.t += dt;
    const alt = -pos[2], sue = this.aire.suelo(pos[0], pos[1]), atm = this.aire.atm(alt), rho = atm.rho, sig = rho / 1.225;
    const [qw, qx, qy, qz] = q;
    // matriz cuerpo -> tierra (norte, este, abajo)
    const R = [1 - 2 * (qy * qy + qz * qz), 2 * (qx * qy - qw * qz), 2 * (qx * qz + qw * qy), 2 * (qx * qy + qw * qz), 1 - 2 * (qx * qx + qz * qz), 2 * (qy * qz - qw * qx), 2 * (qx * qz - qw * qy), 2 * (qy * qz + qw * qx), 1 - 2 * (qx * qx + qy * qy)];
    const vi = this.aire.viento(pos, dt), an = v[0] - vi[0], ae = v[1] - vi[1], ad = v[2] - vi[2];
    const u = R[0] * an + R[3] * ae + R[6] * ad, vy = R[1] * an + R[4] * ae + R[7] * ad, wz = R[2] * an + R[5] * ae + R[8] * ad;
    const V = Math.max(1, Math.hypot(u, vy, wz)), alfa = Math.atan2(wz, Math.max(u, 0.5)), beta = Math.asin(cl(vy / V, -1, 1));
    const qS = 0.5 * rho * V * V * A.S, act = suave(4, 14, V);
    // flaps: 7 segundos de recorrido completo
    this.flap += cl(c.flaps - this.flap, -dt / 7, dt / 7); const f = this.flap;
    // motor y hélice
    const lapso = Math.max(0.05, sig - (1 - sig) / 7.55) * this.mezcla, vivo = c.motor && !this.roto;
    const gas = 0.06 + 0.94 * Math.pow(c.gas, 0.85);
    const rpmObj = vivo ? 620 + (1720 + 6.1 * Math.max(0, u)) * Math.pow(c.gas, 0.62) * (0.9 + 0.1 * sig) : Math.min(1100, 17 * Math.max(0, u));
    // un solo magneto baja las vueltas; la marcha la gira despacio antes de prender
    this.rpm += (Math.max(this.marcha ? 190 : 0, Math.min(2720, rpmObj) - this.caida) - this.rpm) * Math.min(1, dt * 2.2);
    const hp = vivo ? 180 * cl(this.rpm / 2700, 0, 1.01) * lapso * gas : 0, P = hp * 745.7;
    const areaD = Math.PI * A.D * A.D / 4, eta = 0.665 + 0.175 * cl(u / 48, 0, 1) - 0.05 * cl((u - 58) / 20, 0, 1);
    let T = 0;
    if (P > 0) { T = P * eta / Math.max(12, u); for (let i = 0; i < 6; i++) T = P * eta / (0.5 * Math.max(u, 0) + Math.sqrt(0.25 * u * u + T / (2 * rho * areaD)) + 0.6); }
    if (!vivo) T = -0.5 * rho * u * u * 0.21; else T -= 0.5 * rho * u * u * 0.075 * (1 - c.gas) * suave(20, 35, u);
    // alas
    const ph = w[0] * A.b / (2 * V), qh = w[1] * A.c / (2 * V), rh = w[2] * A.b / (2 * V);
    const altoAla = Math.max(0.5, alt - sue + 0.85), hb = altoAla / A.b, suelo = (16 * hb) ** 2 / (1 + (16 * hb) ** 2);
    const elev = c.cabeceo + c.comp, de = elev > 0 ? elev * 26 * D2R : elev * 21 * D2R; // + = jalar
    const da = c.alabeo * 17 * D2R, dr = c.timon * 17 * D2R;
    const aS = (16.2 - 3.6 * f) * D2R, CLa = 5.05, CL0 = 0.27 + 0.72 * f;
    const lin = CL0 + CLa * alfa, k = 0.0555 * suelo, fa = this.facil; let sep = 0, CLala = lin, B = 0, X = 0, Z = 0, Lx = 0, Nz = 0;
    if (fa) { sep = suave(aS - 1.2 * D2R, aS + 5.5 * D2R, alfa) + suave(-14 * D2R, -20 * D2R, alfa); CLala = lin * (1 - sep) + 1.05 * Math.sin(2 * alfa) * sep; }
    else { // cada pedazo de ala siente su propio aire: el que baja se topa el viento más de frente y se cae primero
      const s = this.s; for (let i = 0; i < 10; i++) { const [y, ar, tw] = TIRAS[i], ui = Math.max(3, u - w[2] * y), wi = wz + w[0] * y * 0.75, ab = Math.atan2(wi, ui), ai = ab + tw, al = Math.abs(y) > 2.6 ? (y > 0 ? -da : da) : 0, si = aS - 0.22 * Math.max(0, al);
        // ya despegado, el aire no se vuelve a pegar hasta que bajas la nariz unos 4 grados más
        const va = Math.max(suave(si - 1.0 * D2R, si + 6 * D2R, ai), s[i] > 0.5 ? suave(si - 5.5 * D2R, si - 2.5 * D2R, ai) : 0, suave(-14 * D2R, -20 * D2R, ai)); s[i] += (va - s[i]) * Math.min(1, dt * (va > s[i] ? 8 : 4)); const h = s[i]; sep += ar * h;
        const l0 = CL0 + CLa * ab + 1.55 * al, sa = Math.sin(ai), lp = 1.9 * sa * Math.cos(ai) + 0.42 * Math.exp(-(((ai - 0.33) / 0.2) ** 2)) * Math.sign(ai), cL = l0 * (1 - h) + lp * h, cD = (0.012 + k * l0 * l0) * (1 - h) + (0.06 + 1.9 * sa * sa) * h, q2 = Math.min(3, (ui * ui + wi * wi) / (V * V)) * ar, c1 = Math.cos(ab), s1 = Math.sin(ab), x1 = (cL * s1 - cD * c1) * q2, z1 = (-cL * c1 - cD * s1) * q2; X += x1; Z += z1; Lx += y / A.b * z1; Nz -= 1.9 * y / A.b * x1; }
      B = suave(0.02, 0.22, sep); CLala *= 1 - B; }
    const CL = (CLala + 3.9 * qh - 0.36 * de) * act;
    const CD = 0.0335 - 0.012 * B + 0.012 * f + 0.041 * f * f + k * (fa ? CLala * CLala * (1 - sep) : lin * lin * (1 - B)) + (fa ? sep * (0.12 + 1.6 * Math.sin(alfa) ** 2) : 0) + 0.17 * beta * beta;
    const CY = -0.31 * beta + 0.187 * dr;
    if (fa) this.gota = (this.gota || 0) + (sep * (Math.sin(this.t * 1.7) * 0.05 + beta * 0.6 + rh * 0.9) - (this.gota || 0)) * Math.min(1, dt * 5); else this.gota = 0;
    const estela = 1 + 0.55 * cl(T / (qS / A.S * areaD + 60), 0, 2) * 0.35;                  // la cola vive en el soplo de la hélice
    const Cl = (-0.089 * beta - 0.47 * (fa ? 1 - 0.8 * sep : 1 - 0.93 * B) * ph + (0.09 * (1 - B) + 0.17 * CLala) * rh + 0.165 * da * (fa ? 1 - 0.7 * sep : 1 - B) + 0.0147 * dr + this.gota) * act - 0.0012 * c.gas * act;
    const Cm = (0.028 - 0.93 * alfa - 16.5 * qh + 1.16 * de * estela - 0.02 * f - 0.20 * sep) * act;
    const Cn = (0.068 * beta - 0.03 * (1 - B) * ph - 0.105 * (1 - 0.6 * B) * rh - 0.009 * da * (1 - B) * (0.4 + CLala) + 0.066 * dr * estela - 0.0075 * c.gas * cl(30 / V, 0, 1.6)) * act;
    // viento relativo -> ejes del cuerpo
    const ca = Math.cos(alfa), sa = Math.sin(alfa), L = CL * qS, Dg = CD * qS;
    let Fx = T - Dg * ca + L * sa, Fy = CY * qS, Fz = -Dg * sa - L * ca;
    let Mx = Cl * qS * A.b, My = Cm * qS * A.c, Mz = Cn * qS * A.b;
    if (B > 0) { const q = qS * act * B; Fx += X * q; Fz += Z * q; Mx += Lx * q * A.b; Mz += Nz * q * A.b; }
    // tren
    const alto = alt - sue; let N3 = 0, tierra = false, rueda = 0;
    if (alto < 6) {
      const rumbo = Math.atan2(R[3], R[0]), ch = Math.cos(rumbo), sh = Math.sin(rumbo);
      let ig = -1; for (const g of A.tren) { ig++;
        const [x, y, z] = g.r, pn = R[0] * x + R[1] * y + R[2] * z, pe = R[3] * x + R[4] * y + R[5] * z, pd = R[6] * x + R[7] * y + R[8] * z;
        const hund = pos[2] + pd + this.aire.suelo(pos[0] + pn, pos[1] + pe);
        if (hund <= 0) { this.pisa[ig] = 0; continue; }
        tierra = true;
        const wx = w[1] * z - w[2] * y, wy = w[2] * x - w[0] * z, wzz = w[0] * y - w[1] * x;
        const vn = v[0] + R[0] * wx + R[1] * wy + R[2] * wzz, ve = v[1] + R[3] * wx + R[4] * wy + R[5] * wzz, vd = v[2] + R[6] * wx + R[7] * wy + R[8] * wzz;
        const N = Math.max(0, g.k * hund + g.c * vd); N3 += N;
        const dir = g.gira ? c.timon * 0.30 * cl(1.15 - o.gs / 45, 0.12, 1) : 0, cd = Math.cos(dir), sd = Math.sin(dir);
        const lx = (vn * ch + ve * sh) * cd + (-vn * sh + ve * ch) * sd, ly = -(vn * ch + ve * sh) * sd + (-vn * sh + ve * ch) * cd;
        rueda = Math.max(rueda, Math.abs(lx)); if (!this.pisa[ig]) { this.pisa[ig] = 1; if (this.tAire > .15 && Math.abs(lx) > 9 && this.toques.length < 8) this.toques.push({ i: ig, v: Math.abs(lx), baja: vd, n: pos[0] + pn, e: pos[1] + pe }); }
        const mu = 0.022 + (g.freno ? 0.42 * Math.max(c.freno, c.park ? 1 : 0) : 0);
        const fx = -cl(lx * 9000, -mu * N, mu * N), fy = -cl(ly * 5200, -0.75 * N, 0.75 * N);
        const hx = fx * cd - fy * sd, hy = fx * sd + fy * cd, fn = hx * ch - hy * sh, fe = hx * sh + hy * ch, fd = -N;
        const bx = R[0] * fn + R[3] * fe + R[6] * fd, by = R[1] * fn + R[4] * fe + R[7] * fd, bz = R[2] * fn + R[5] * fe + R[8] * fd;
        Fx += bx; Fy += by; Fz += bz; Mx += y * bz - z * by; My += z * bx - x * bz; Mz += x * by - y * bx;
      }
      if (!this.roto) for (const [n, r] of A.golpes) {
        const pn = R[0] * r[0] + R[1] * r[1] + R[2] * r[2], pe = R[3] * r[0] + R[4] * r[1] + R[5] * r[2], pd = R[6] * r[0] + R[7] * r[1] + R[8] * r[2];
        if (pos[2] + pd + this.aire.suelo(pos[0] + pn, pos[1] + pe) > 0.02) { this.roto = 'Pegó ' + (n.startsWith('ala') || n === 'cola' || n === 'hélice' || n === 'panza' ? 'la ' : '') + n; if (n.startsWith('ala')) this.roto = 'Pegó el ' + n; }
      }
    }
    if (tierra && !o.tierra) { this.golpe = { fpm: v[2] / FT * 60, aire: this.tAire, n: pos[0], e: pos[1], ias: o.ias, cab: o.cab, ala: o.ala }; if (v[2] > 4.3 && !this.roto) this.roto = 'Aterrizaje demasiado duro'; }
    this.tAire = tierra ? 0 : this.tAire + dt;
    if (this.roto && alto < 3) { const s = Math.exp(-dt * 1.6); v[0] *= s; v[1] *= s; if (v[2] > 0 && alto < 1) v[2] = 0; w[0] *= s; w[1] *= s; w[2] *= s; }
    // integra
    const m = this.masa, ax = Fx / m, ay = Fy / m, az = Fz / m;
    v[0] += (R[0] * ax + R[1] * ay + R[2] * az) * dt; v[1] += (R[3] * ax + R[4] * ay + R[5] * az) * dt; v[2] += (R[6] * ax + R[7] * ay + R[8] * az + G) * dt;
    pos[0] += v[0] * dt; pos[1] += v[1] * dt; pos[2] += v[2] * dt;
    const piso = -(this.aire.suelo(pos[0], pos[1]) + 0.35); if (pos[2] > piso) { pos[2] = piso; if (v[2] > 0) { if (!this.roto && v[2] > 3) this.roto = 'Tocó el terreno'; v[2] = 0; } }
    w[0] += (Mx + (A.Iy - A.Iz) * w[1] * w[2]) / A.Ix * dt; w[1] += (My + (A.Iz - A.Ix) * w[0] * w[2]) / A.Iy * dt; w[2] += (Mz + (A.Ix - A.Iy) * w[0] * w[1]) / A.Iz * dt;
    for (let i = 0; i < 3; i++) w[i] = cl(w[i], -4, 4);
    q[0] += 0.5 * dt * (-qx * w[0] - qy * w[1] - qz * w[2]); q[1] += 0.5 * dt * (qw * w[0] + qy * w[2] - qz * w[1]); q[2] += 0.5 * dt * (qw * w[1] - qx * w[2] + qz * w[0]); q[3] += 0.5 * dt * (qw * w[2] + qx * w[1] - qy * w[0]);
    const nq = 1 / Math.hypot(...q); for (let i = 0; i < 4; i++) q[i] *= nq;
    // salidas
    o.tas = V; o.ias = V * Math.sqrt(sig) * act; o.alt = -pos[2]; o.agl = -pos[2] - sue; o.vs = -v[2]; o.gs = Math.hypot(v[0], v[1]);
    o.rumbo = (Math.atan2(R[3], R[0]) + 2 * Math.PI) % (2 * Math.PI); o.cab = Math.asin(cl(-R[6], -1, 1)); o.ala = Math.atan2(R[7], R[8]);
    o.track = o.gs > 1 ? (Math.atan2(v[1], v[0]) + 2 * Math.PI) % (2 * Math.PI) : o.rumbo; o.alfa = alfa; o.beta = beta * act; o.g = -az / G; o.tierra = tierra; o.rpm = this.rpm; o.hp = hp; o.empuje = T;
    o.bola = cl(-ay / G * 6, -1.2, 1.2); o.giro = w[2] * Math.cos(o.ala) + w[1] * Math.sin(o.ala); o.perdida = sep; o.aviso = tierra || o.ias < 12 ? 0 : suave(aS - 5 * D2R, aS - 3.2 * D2R, alfa); o.rueda = rueda; o.R = R; o.rho = rho; o.oat = atm.T - 273.15; o.CL = CL;
  }
}

// Las manos de apoyo: con el pulgar suelto mantiene cabeceo y alabeo, pone el pie en el timón y compensa.
export class Apoyo {
  constructor(av) { this.av = av; this.on = true; this.cab = 0; this.ala = 0; this.iT = 0; this.iE = 0; this.iA = 0; }
  reinicia() { this.iT = 0; this.iE = 0; this.iA = 0; this.cab = this.av.o.cab; this.ala = this.av.o.ala; this.libreP = false; }
  // px, py: pulgar (-1..1, py + = jalar); pie: timón a mano
  mueve(dt, px, py, pie) {
    const a = this.av, o = a.o, c = a.ctl, w = a.w;
    if (o.tierra) {
      c.alabeo = cl(px * (this.ped ? 0.6 : this.on ? 0.2 : 0.5) - (this.on ? 2.5 * o.ala + 0.6 * w[0] : 0), -1, 1); const lib = this.on ? Math.max(0, o.cab - 0.13) * 14 + Math.max(0, w[1]) * 1.6 : 0; c.cabeceo = cl(Math.max(py, this.on ? c.freno * 0.6 : -1) - lib, -1, 1); c.comp += (0.06 - c.comp) * Math.min(1, dt); c.timon = cl((this.ped ? pie : pie || px) * 0.95, -1, 1); this.reinicia(); return;
    }
    if (!this.on) { c.cabeceo = py; c.alabeo = px; c.timon = pie; return; }
    // con el teléfono inclinado la nariz obedece a cuánto lo inclinas, no a cuánto tiempo: derecho es volar nivelado
    if (this.dirY != null) {
      const gam = Math.asin(cl(o.vs / Math.max(20, o.tas), -0.5, 0.5)), niv = cl((o.cab - gam) / Math.max(0.6, Math.cos(o.ala)), -0.09, 0.085); this.nv = this.nv == null ? niv : this.nv + (niv - this.nv) * Math.min(1, dt * 0.9);
      const y = this.dirY, vm = a.flap > 0.5 ? 27.5 : 31.5; let q = this.nv + y * (y > 0 ? 0.17 : 0.24); if (y > -0.2 && o.agl > 15 && o.ias < vm + 2 && !this.libre) q -= cl((vm + 2 - o.ias) * 0.022, 0, 0.16);
      this.cab += cl(q - this.cab, -0.42 * dt, 0.38 * dt);
    } else {
      this.nv = null;
      if (Math.abs(py) > 0.03) this.cab = cl(this.cab + py * 0.22 * dt * (py > 0 ? 1 : 1.1), -0.42, 0.42);
      this.cab += cl(o.cab - this.cab, -0.12, 0.12) * Math.min(1, dt * (Math.abs(py) > 0.03 ? 1.4 : 0.12));
    }
    if (this.dir != null) this.ala += cl(this.dir * 0.56 - this.ala, -1.3 * dt, 1.3 * dt);
    else if (Math.abs(px) > 0.03) this.ala = cl(this.ala + px * 0.5 * dt, -0.72, 0.72);
    else if (Math.abs(this.ala) < (this.ped ? 0.012 : 0.07)) this.ala *= Math.exp(-dt * 1.5);
    // no deja jalar hasta la pérdida: la nariz cede cuando suena la bocina
    if (!this.libre && (o.aviso > 0.4 || o.perdida > 0.1)) this.cab = Math.min(this.cab, o.cab - 0.05);
    if (this.dirY == null && Math.abs(py) <= 0.03) this.cab += (cl(this.cab, -0.055, 0.17) - this.cab) * Math.min(1, dt * 0.5);
    const ep = this.cab - o.cab; this.iE = cl(this.iE + 1.1 * ep * dt, -0.9, 0.9);
    c.comp = this.iE; c.cabeceo = cl(3.4 * ep - 0.75 * w[1], -1, 1);
    const ea = this.ala - o.ala; this.iA = cl(this.iA + 0.35 * ea * dt, -0.3, 0.3); c.alabeo = cl(2.0 * ea - 0.42 * w[0] + this.iA, -1, 1);
    const wz = 9.81 / Math.max(25, o.tas) * Math.sin(o.ala) * Math.cos(o.cab); const be = o.beta + (this.ped ? pie * 0.21 : 0); // con pedales, el pie pide cuánto atravesar el avión
    this.iT = cl(this.iT + 0.7 * be * dt, -0.9, 0.9); c.timon = cl(pie * (this.ped ? 0.5 : 1) + 0.42 * c.alabeo + 1.6 * be + this.iT - 1.5 * (w[2] - (this.ped && pie ? 0 : wz)), -1, 1);
    // con el ala despegada el alerón la tira más: lo suelta, frena el giro con el pie y, si no jalas, baja la nariz
    const pe = a.facil ? 0 : suave(0.12, 0.4, o.perdida); if (pe > 0) { c.alabeo *= 1 - 0.95 * pe; c.timon = cl(c.timon * (1 - pe) + pe * (pie - (this.libre ? 1.1 : 2.6) * w[2]), -1, 1); this.iA *= 1 - pe * dt * 4; this.iT *= 1 - pe * dt * 4; if (py < 0.05) { this.iE = Math.min(this.iE, this.iE * (1 - 3 * pe * dt)); c.comp = this.iE * (1 - pe); c.cabeceo = Math.min(c.cabeceo, 0.1 - 0.5 * pe); this.cab = Math.min(this.cab, o.cab); } }
  }
}
