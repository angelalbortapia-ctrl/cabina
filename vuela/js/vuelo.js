// Modelo de vuelo propio de una Cessna 172S: cuerpo rígido con 6 grados de libertad,
// derivadas de estabilidad de libro (Roskam, McCormick), hélice por teoría del disco y
// tren con resorte. Los números del manual que cumple están en pruebas/manual.mjs.
export const KT = 0.514444, FT = 0.3048, D2R = Math.PI / 180, G = 9.80665;
const cl = (x, a, b) => (x < a ? a : x > b ? b : x), CERO = [0, 0, 0], LISO = [0, 1, 0]; // piso: roce de más, cuánto agarra la llanta y qué tan alto es el bache (m)
const suave = (a, b, x) => { const t = cl((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

export const C172 = {
  heli: [.52, .76, .91], fre: .31, S: 16.17, b: 11.0, c: 1.49, D: 1.93, Ix: 1285, Iy: 1825, Iz: 2667, vacio: 767, maximo: 1157,
  tren: [
    { n: 'nariz', r: [1.27, 0, 1.18], k: 40000, c: 4200, gira: 1 },
    { n: 'izq', r: [-0.42, -1.27, 1.21], k: 46000, c: 4600, freno: 1 },
    { n: 'der', r: [-0.42, 1.27, 1.21], k: 46000, c: 4600, freno: 1 },
  ],
  // aerodinámica: pérdida, sustentación, resistencia y momentos (por radián)
  alto: 1.13, tFlap: 7, aS: [16.2, 3.6], CLa: 5.05, CL0: [.27, .72], k: .0555, CLq: 3.9, CLde: .36, CD: [.0368, .012, .041], CDt: 0, CDb: .17, CY: [-.31, .187], Cl: [-.089, -.47, .09, .17, .195, .0147, .0012], Cm: [.028, -.93, -16.5, 1.16, -.02, -.20], Cn: [.068, -.03, -.105, -.009, .066, .0075, 30], ang: [26, 21, 17, 17], act: [4, 14], vm: [31.5, 27.5], duro: 4.3, hAla: .85, roce: .022, vira: .30, vMin: 25, TIRAS: null, vA: 41, lim: [.19, .21, .62, .16], comp: [.010, .16],
  golpes: [['hélice', [2.05, 0, 0.80]], ['cola', [-5.0, 0, 0.1]], ['ala izquierda', [0.1, -5.5, -0.95]], ['ala derecha', [0.1, 5.5, -0.95]], ['panza', [0.2, 0, 0.62]]],
};
// El ala en diez pedazos, cinco por lado: dónde va cada uno (m desde el centro), cuánta ala es y cuánto está torcido.
// La 172 tiene la punta 3 grados más abajo que la raíz, por eso la pérdida empieza junto al fuselaje.
const TIRAS = [[.8, 1.6, 1.5], [2.05, 1.47, .75], [3.15, 1.35, 0], [4.2, 1.22, -.75], [5.1, .85, -1.5]].flatMap(([y, a, t]) => [[-y, a, t * D2R], [y, a, t * D2R]]); { const s = TIRAS.reduce((q, t) => q + t[1], 0); for (const t of TIRAS) t[1] /= s; }
// aire en calma y estándar; el juego la reemplaza por la de cada vuelo
C172.TIRAS = TIRAS; C172.vk = (k) => k; C172.fl = [0, 1 / 3, 2 / 3, 1]; C172.flN = ['0°', '10°', '20°', '30°'];
// El King Air B200GT: peso, medidas y límites de la hoja de datos de EASA IM.A.277 (5,670 kg, 28.15 m2, 850 caballos por motor);
// los coeficientes son de libro para un bimotor así, ajustados a sus velocidades de pérdida (99 y 76 nudos) y a su subida.
const alaK = [[.55, 1.15], [1.6, 1.1], [2.7, 1.1], [3.8, 1.0], [4.9, .92], [6.1, .85], [7.4, .72]], TIK = alaK.flatMap(([y, a], i) => [[-y, a, (1.0 - i * .42) * D2R], [y, a, (1.0 - i * .42) * D2R]]); { const s = TIK.reduce((q, t) => q + t[1], 0); for (const t of TIK) t[1] /= s; }
export const B200 = {
  rey: true, heli: [.55, .82, .87], fre: .20, S: 28.15, b: 16.61, c: 1.78, D: 2.36, Ix: 18500, Iy: 24500, Iz: 40500, vacio: 4000, maximo: 5670, masa: 5200, yM: 2.61,
  tren: [{ n: 'nariz', r: [4.105, 0, 1.75], k: 95000, c: 8200, gira: 1 }, { n: 'izq', r: [-.455, -2.61, 1.75], k: 390000, c: 30000, freno: 1 }, { n: 'der', r: [-.455, 2.61, 1.75], k: 390000, c: 30000, freno: 1 }],
  alto: 1.692, tFlap: 11, aS: [12.6, 1.6], CLa: 5.35, CL0: [.20, .78], k: .0408, CLq: 6, CLde: .32, CD: [.0245, .022, .045], CDt: .021, CDb: .25, CY: [-.62, .20], Cl: [-.10, -.52, .10, .18, .155, .012, .0008], Cm: [.030, -1.55, -27, 1.75, -.015, -.22], Cn: [.115, -.03, -.17, -.010, .092, .0030, 60], ang: [17, 15, 20, 20], act: [6, 22], vm: [61, 49], duro: 4.0, hAla: .55, roce: .020, vira: .24, vMin: 40, TIRAS: TIK, vA: 66, lim: [.115, .13, .40, .30], comp: [.0070, .13],
  golpes: [['hélice', [3.0, 2.61, 1.28]], ['hélice', [3.0, -2.61, 1.28]], ['cola', [-7.3, 0, .15]], ['ala izquierda', [-.2, -8.28, -.25]], ['ala derecha', [-.2, 8.28, -.25]], ['panza', [0, 0, .82]], ['nariz', [4.3, 0, .35]]],
};
// de las velocidades de la Cessna a las que tocan aquí: rotar 95, final 110, subir 125, crucero bajo 150 a 180
const VK = [[0, 0], [44, 84], [47, 88], [53, 91], [55, 95], [58, 100], [62, 108], [65, 110], [70, 116], [74, 125], [78, 140], [80, 150], [90, 180], [160, 262]]; B200.vk = (k) => { let i = 1; while (i < VK.length - 1 && k > VK[i][0]) i++; const [a, b] = VK[i - 1], [c, d] = VK[i]; return Math.round(b + (k - a) / (c - a) * (d - b)); };
B200.fl = [0, .4, 1]; B200.flN = ['0°', '14°', '35°']; B200.vf = [200, 157]; B200.vtr = [182, 164]; B200.vmo = 260; B200.id = 'k'; C172.id = 'c'; C172.vf = [110, 85, 85]; C172.vmo = 163;
// El 737 MAX 8: pesos y combustible de la hoja de datos de EASA IM.A.120 (82,645 kg al despegar, 69,308 al aterrizar, 25,817 litros);
// alturas al piso, del manual de Boeing para aeropuertos (D6-38A004). Coeficientes de libro para un ala así, ajustados a sus velocidades
// de final y despegue. Los límites de flaps y tren son los que se usan en línea: la hoja de EASA manda al manual de vuelo, que no es público.
const alaM = [[1.0, .95], [2.8, 1.25], [4.8, 1.12], [7.0, 1.0], [9.4, .86], [11.8, .72], [14.0, .58], [16.4, .44]], TIM = alaM.flatMap(([y, a], i) => [[-y, a, (1.2 - i * .40) * D2R], [y, a, (1.2 - i * .40) * D2R]]); { const s = TIM.reduce((q, t) => q + t[1], 0); for (const t of TIM) t[1] /= s; }
export const B738 = {
  id: 'm', rey: true, max: true, heli: [.5, .5, .5], fre: .22, S: 127, b: 35.92, c: 3.96, D: 1.76, Ix: 1.24e6, Iy: 3.42e6, Iz: 4.5e6, vacio: 45070, maximo: 82645, masa: 62000, yM: 4.83, F0: 130400,
  tren: [{ n: 'nariz', r: [14.35, 0, 3.34], k: 4.4e5, c: 5e4, gira: 1 }, { n: 'izq', r: [-1.25, -2.86, 3.35], k: 1.9e6, c: 2.4e5, freno: 1 }, { n: 'der', r: [-1.25, 2.86, 3.35], k: 1.9e6, c: 2.4e5, freno: 1 }],
  alto: 3.20, tFlap: 22, agarre: 48, mano: [4.6, 5.2, 1.0, 2.2, 3.2, 4.2], aS: [13.2, -1.0], CLa: 5.3, CL0: [.20, .87], k: .0385, CLq: 6, CLde: .38, CD: [.0190, .018, .032], CDt: .018, CDb: .3, CDa: .042, CY: [-.80, .22], Cl: [-.12, -.46, .11, .17, .125, .012, 0], Cm: [.030, -1.45, -42, 2.1, -.020, -.24], Cn: [.155, -.03, -.24, -.008, .105, 0, 60], ang: [20, 15, 20, 22], act: [8, 32], vm: [92, 70], duro: 3.8, hAla: 1.0, roce: .015, vira: .28, vMin: 60, TIRAS: TIM, vA: 82, lim: [.060, .070, .26, .42], comp: [.0050, .10], Mcr: .70,
  golpes: [['motor', [3.2, 4.83, 2.62]], ['motor', [3.2, -4.83, 2.62]], ['cola', [-15.8, 0, .55]], ['ala izquierda', [-4.8, -17.7, .2]], ['ala derecha', [-4.8, 17.7, .2]], ['panza', [0, 0, 1.75]], ['nariz', [17.6, 0, .9]]],
  fl: [0, .45, .7, 1], flN: ['0°', '5°', '15°', '30°'], vf: [250, 200, 175], vtr: [270, 235], vmo: 340,
};
const VKM = [[0, 0], [44, 118], [47, 128], [53, 138], [55, 142], [58, 145], [62, 142], [65, 143], [70, 152], [74, 165], [78, 210], [80, 215], [90, 245], [100, 270], [160, 330]]; B738.vk = (k) => { let i = 1; while (i < VKM.length - 1 && k > VKM[i][0]) i++; const [a, b] = VKM[i - 1], [c, d] = VKM[i]; return Math.round(b + (k - a) / (c - a) * (d - b)); };
export const AVION = { c: C172, k: B200, m: B738 };
export function atmosfera(alt, elev = 0, tC = 15, qnh = 1013.25) {
  const p = qnh * 100 * Math.pow(Math.max(0.2, 1 - 0.0065 * alt / 288.15), 5.25588);
  const T = tC + 273.15 + 0.0065 * (elev - alt);
  return { p, T, rho: p / (287.053 * T) };
}

export class Avion {
  constructor(aire = {}, A = C172) { this.A = A;
    this.aire = { suelo: () => 0, atm: (h) => atmosfera(h), viento: () => [0, 0, 0], ...aire };
    this.masa = 1080; this.pos = [0, 0, 0]; this.v = [0, 0, 0]; this.q = [1, 0, 0, 0]; this.w = [0, 0, 0];
    this.ctl = { cabeceo: 0, alabeo: 0, timon: 0, comp: 0, gas: 0, flaps: 0, freno: 0, park: false, motor: true };
    this.flap = 0; this.rpm = 700; this.roto = null; this.golpe = null; this.o = { ias: 0, tas: 0, alt: 0, agl: 0, vs: 0, rumbo: 0, cab: 0, ala: 0, gs: 0, track: 0, alfa: 0, beta: 0, g: 1, tierra: true, rpm: 700, hp: 0, bola: 0, giro: 0, perdida: 0, aviso: 0, rueda: 0 };
    this.t = 0; this.tAire = 0; this.mezcla = 1; this.caida = 0; this.marcha = 0; this.pisa = [0, 0, 0]; this.toques = []; this.facil = false; this.s = new Float64Array(20); this.tren = 1; this.eng = [this.turbina(), this.turbina()];
  }
  turbina() { return { on: true, n1: .62, tq: 0, itt: 560, np: 1050, hp: 0, T: 0, gph: 0, pOil: 105, tOil: 65 }; }
  // cambia de avión: mismas cuentas, otros números
  avion(A) { this.A = A; this.masa = A.masa || 1080; this.pon({}); }
  pon({ n = 0, e = 0, alt = null, rumbo = 0, vel = 0, cab = 0, gas = 0, real = 0 }) {
    const g = this.aire.suelo(n, e), tierra = alt === null;
    const rey = this.A.rey; if (this.A.max && !tierra && !real) { vel *= (vel < 50 ? 2.05 : 1.95) / Math.sqrt(this.aire.atm(alt).rho / 1.225); gas *= .62; } else if (rey && !tierra && !real) { vel *= vel < 50 ? 1.42 : 1.6; gas *= vel < 75 ? .55 : .62; } this.pos = [n, e, -(tierra ? g + this.A.alto : alt)]; this.ctl.tren = this.tren = rey && vel > (this.A.max ? 115 : 75) ? 0 : 1; for (const q of this.eng) Object.assign(q, this.turbina(), { n1: .62 + .38 * gas, tq: gas, np: Math.max(1050, tierra ? 1050 : 1700), ...(this.A.max ? { n1: .62 + .40 * Math.pow(gas, .62), np: 21 + 77 * Math.pow(gas, .53), itt: 470 + 430 * Math.pow(gas, 1.08), pOil: 45 } : {}) });
    const a = tierra ? 0.004 : cab, cy = Math.cos(rumbo / 2), sy = Math.sin(rumbo / 2), cp = Math.cos(a / 2), sp = Math.sin(a / 2);
    this.q = [cy * cp, -sy * sp, cy * sp, sy * cp];
    this.v = [vel * Math.cos(rumbo), vel * Math.sin(rumbo), 0]; this.w = [0, 0, 0];
    Object.assign(this.ctl, { cabeceo: 0, alabeo: 0, timon: 0, comp: 0, gas, paso: 1, flaps: 0, freno: 0, park: tierra, motor: true });
    this.flap = 0; this.rpm = 700 + gas * 1700; this.roto = null; this.golpe = null; this.t = 0; this.tAire = 0; this.o.tierra = tierra; this.pisa = tierra ? [1, 1, 1] : [0, 0, 0]; this.toques = []; this.s.fill(0); this.gota = 0; this.aero = 0;
  }
  /** deja el avión ya equilibrado en el aire: a esa velocidad indicada (m/s), subiendo o bajando gam radianes. Sin esto arrancaba dando brincos */
  asienta(ias, gam = 0, gas = null) { const A = this.A, c = this.ctl, D = 1e-4, ru = Math.atan2(this.v[1], this.v[0]), alt = -this.pos[2], sue = this.aire.suelo, vie = this.aire.viento, gir = this.aire.giro; this.aire.suelo = () => alt - 3000; this.aire.viento = () => [0, 0, 0]; this.aire.giro = null;
    const V = ias / Math.sqrt(this.aire.atm(alt).rho / 1.225), p0 = [...this.pos], cg = Math.cos(gam), sg = Math.sin(gam), x = [.05, 0, gas ?? .4], t0 = this.t, toq = this.toques; Object.assign(c, { cabeceo: 0, alabeo: 0, timon: 0, park: false, freno: 0 }); this.roto = null; this.golpe = null;
    const pon = () => { const [a, e, g] = x, th = a + gam, cy = Math.cos(ru / 2), sy = Math.sin(ru / 2), cp = Math.cos(th / 2), sp = Math.sin(th / 2); this.q = [cy * cp, -sy * sp, cy * sp, sy * cp]; this.v = [V * cg * Math.cos(ru), V * cg * Math.sin(ru), -V * sg]; this.w = [0, 0, 0]; this.pos = [...p0]; c.comp = e; c.gas = g; this.s.fill(0);
      if (A.max) for (const q of this.eng) { const n = Math.pow(g, .62); q.n1 = .62 + .40 * n; q.np = 21 + 77 * Math.pow(n, .85); q.itt = 470 + 430 * g; q.pOil = 45; } else if (A.rey) { const rho = this.aire.atm(alt).rho; for (const q of this.eng) { q.n1 = .62 + .40 * Math.pow(g, .7) / (.86 + .14 * cl(Math.pow(rho / 1.225 / .60, .85), .2, 1)); q.np = 1700; } } else this.rpm = Math.min(2720, 620 + (1720 + 6.1 * V) * Math.pow(g, .62) * (.9 + .1 * this.aire.atm(alt).rho / 1.225)); };
    const mide = () => { pon(); const v0 = [...this.v]; this.paso(D); const ax = (this.v[0] - v0[0]) / D * Math.cos(ru) + (this.v[1] - v0[1]) / D * Math.sin(ru), az = (this.v[2] - v0[2]) / D; return [ax * cg - az * sg, -ax * sg - az * cg, this.w[1] / D]; };
    const N = gas == null ? 3 : 2; for (let k = 0; k < 14; k++) { const f = mide(), H = [.002, .004, .01], J = []; if (N === 2) f.shift(); for (let j = 0; j < N; j++) { x[j] += H[j]; const q = mide(); if (N === 2) q.shift(); x[j] -= H[j]; J.push(q.map((y, i) => (y - f[i]) / H[j])); }
      const M = f.map((y, i) => [...J.map((c2) => c2[i]), -y]); for (let i = 0; i < N; i++) { let m = i; for (let j = i + 1; j < N; j++) if (Math.abs(M[j][i]) > Math.abs(M[m][i])) m = j; [M[i], M[m]] = [M[m], M[i]]; if (Math.abs(M[i][i]) < 1e-9) continue; for (let j = 0; j < N; j++) if (j !== i) { const z = M[j][i] / M[i][i]; for (let l = i; l <= N; l++) M[j][l] -= z * M[i][l]; } }
      const T = [.08, .3, .25]; for (let i = 0; i < N; i++) x[i] += cl(M[i][N] / (M[i][i] || 1e9), -T[i], T[i]); x[0] = cl(x[0], -.12, .24); x[1] = cl(x[1], -.9, .9); x[2] = cl(x[2], 0, 1); }
    mide(); pon(); this.aire.suelo = sue; this.aire.viento = vie; this.aire.giro = gir; this.t = t0; this.toques = toq; this.golpe = null; this.roto = null; return x; }
  // dos turbinas PT6: el gas pide potencia, el generador tarda en acelerar y el gobernador cuida las vueltas de la hélice
  turbinas(dt, u, rho, sig, V) { const A = this.A, c = this.ctl, o = this.o, AD = Math.PI * A.D * A.D / 4; let T = 0, hp = 0, Ty = 0; c.motor = this.eng.some((q) => q.on);
    this.eng.forEach((q, i) => { const vivo = q.on && !this.roto, rev = vivo && o.tierra && c.gas < .02 && c.freno > .15 && u > 8, pide = vivo ? c.gas * this.mezcla : 0, tope = cl(Math.pow(sig / .60, .85), .2, 1);
      q.n1 += ((vivo ? .62 + .40 * Math.pow(pide, .7) / (.86 + .14 * tope) : Math.max(cl(u / 900, 0, .12), q.arr ? .17 : 0)) - q.n1) * Math.min(1, dt * (vivo ? q.n1 < .55 ? .42 : 1.15 : .5)); const po = vivo ? cl((q.n1 - .62) / .40, 0, 1) : 0; q.hp = 850 * Math.pow(po, 1.43) * tope * (this.mezcla ?? 1) + (vivo ? 38 : 0);
      const obj = 1050 + 950 * cl((c.paso ?? 1), 0, 1), np = vivo ? Math.min(obj, (q.n1 < .55 ? q.n1 * 1500 : 1020) + q.hp * 3.1 + Math.max(0, u - 25) * 16) : cl(u * 1.2, 0, 90); q.np += (np - q.np) * Math.min(1, dt * 1.6); q.tq = q.hp * 5252 / Math.max(700, q.np); q.itt += ((vivo ? 560 + (q.n1 < .5 ? 330 : 0) + 205 * Math.pow(q.hp / 850 / tope, .9) + (1 - sig) * 70 : 60) - q.itt) * Math.min(1, dt * (vivo ? .9 : .12)); q.gph = vivo ? 16 + q.hp * .0685 : 0; q.pOil += ((vivo ? 80 + q.n1 * 40 : 0) - q.pOil) * Math.min(1, dt * .5);
      const P = Math.max(0, q.hp - 30) * 745.7, H = A.heli, eta = H[0] + (H[1] - H[0]) * cl(u / 65, 0, 1) + (H[2] - H[1]) * cl((u - 65) / 75, 0, 1); let t = 0; if (P > 0 && !rev) { t = P * eta / Math.max(20, u); for (let j = 0; j < 6; j++) t = P * eta / (.5 * Math.max(u, 0) + Math.sqrt(.25 * u * u + t / (2 * rho * AD)) + .6); }
      const qd = .5 * rho * u * u * AD; if (rev) t = -Math.min(5200, 900 + qd * 1.1); else if (!vivo) t = -qd * (q.np < 200 ? .012 : .10); else t -= qd * .085 * (1 - pide) ** 2 * suave(30, 60, u); q.T = t; T += t; hp += q.hp; Ty += (i ? -1 : 1) * t * A.yM; });
    return [T, hp, Ty]; }
  // dos turbofán LEAP: del ralentí a despegue tardan unos seis segundos; con la altura y la velocidad empujan menos
  abanicos(dt, u, rho, sig, V) { const A = this.A, c = this.ctl, o = this.o, M = V / 340 / Math.sqrt(Math.max(.6, 1 - .0000226 * (o.alt || 0))); let T = 0, hp = 0, Ty = 0; c.motor = this.eng.some((q) => q.on);
    this.eng.forEach((q, i) => { const vivo = q.on && !this.roto, rev = vivo && o.tierra && c.gas < .02 && c.freno > .15 && u > 26, pide = vivo ? rev ? .55 : c.gas * (this.mezcla ?? 1) : 0, n = vivo ? .62 + .40 * Math.pow(pide, .62) : Math.max(cl(u / 700, 0, .16), q.arr ? .26 : 0);
      q.n1 += cl((n - q.n1) * 1.5, -.085, q.n1 < .70 ? .045 : .11) * dt * (vivo ? 1 : 1.2); const po = cl((q.n1 - .62) / .40, 0, 1), e = Math.pow(po, 1.75); q.np += ((vivo ? 21 + 77 * Math.pow(po, .85) : q.n1 * 30) - q.np) * Math.min(1, dt * 3); /* np: N1, el abanico, en por ciento */
      const F = A.F0 * Math.pow(sig, .82) * Math.max(.3, 1 - 1.0 * M + .5 * M * M); q.T = vivo ? F * (.045 * (1 - 1.6 * M) + .955 * e) : -.5 * rho * u * u * .16; if (rev) q.T = -F * .30 * po; q.rev = rev ? 1 : 0; q.hp = vivo ? 850 * e : 0; q.tq = q.np;
      q.itt += ((vivo ? 470 + (q.n1 < .55 ? 260 : 0) + 430 * e + (1 - sig) * 90 : 40) - q.itt) * Math.min(1, dt * (vivo ? .8 : .1)); q.gph = vivo ? 95 + Math.max(0, q.T) / 4.448 * (.33 + .30 * M) / 6.7 : 0; q.pOil += ((vivo ? 24 + 34 * q.n1 : 0) - q.pOil) * Math.min(1, dt * .5);
      T += q.T; hp += q.hp; Ty += (i ? -1 : 1) * q.T * A.yM; }); return [T, hp, Ty]; }
  paso(dt) {
    const A = this.A, c = this.ctl, o = this.o, q = this.q, w = this.w, pos = this.pos, v = this.v;
    this.t += dt;
    const alt = -pos[2], sue = this.aire.suelo(pos[0], pos[1]), atm = this.aire.atm(alt), rho = atm.rho, sig = rho / 1.225;
    const [qw, qx, qy, qz] = q;
    // matriz cuerpo -> tierra (norte, este, abajo)
    const R = [1 - 2 * (qy * qy + qz * qz), 2 * (qx * qy - qw * qz), 2 * (qx * qz + qw * qy), 2 * (qx * qy + qw * qz), 1 - 2 * (qx * qx + qz * qz), 2 * (qy * qz - qw * qx), 2 * (qx * qz - qw * qy), 2 * (qy * qz + qw * qx), 1 - 2 * (qx * qx + qy * qy)];
    const vi = this.aire.viento(pos, dt), an = v[0] - vi[0], ae = v[1] - vi[1], ad = v[2] - vi[2];
    const u = R[0] * an + R[3] * ae + R[6] * ad, vy = R[1] * an + R[4] * ae + R[7] * ad, wz = R[2] * an + R[5] * ae + R[8] * ad;
    const V = Math.max(1, Math.hypot(u, vy, wz)), alfa = Math.atan2(wz, Math.max(u, 0.5)), beta = Math.asin(cl(vy / V, -1, 1));
    const qS = 0.5 * rho * V * V * A.S, act = suave(A.act[0], A.act[1], V);
    // flaps: 7 segundos de recorrido completo
    this.flap += cl(c.flaps - this.flap, -dt / A.tFlap, dt / A.tFlap); const f = this.flap; if (A.rey) this.tren = cl(this.tren + ((c.tren ?? 1) - this.tren > 0 ? 1 : -1) * dt / (A.max ? 9 : 6), 0, 1);
    let T = 0, hp = 0, Ty = 0; if (A.rey) { [T, hp, Ty] = A.max ? this.abanicos(dt, u, rho, sig, V) : this.turbinas(dt, u, rho, sig, V); if (A.max) { const p = 1 - (c.paso ?? 1), fr = o.tierra && o.gs > 20 && c.gas < .05 && this.t > 2 ? 1 : p; this.aero = (this.aero || 0) + cl(fr - (this.aero || 0), -dt * .7, dt * .9); } } else {
    // motor y hélice
    const lapso = Math.max(0.05, sig - (1 - sig) / 7.55) * this.mezcla, vivo = c.motor && !this.roto;
    const gas = 0.06 + 0.94 * Math.pow(c.gas, 0.85);
    /* sin gas y volando, el aire empuja la hélice: no baja a las 620 de estar parado */ const propias = 620 + (1720 + 6.1 * Math.max(0, u)) * Math.pow(c.gas, 0.62) * (0.9 + 0.1 * sig), rpmObj = vivo ? Math.max(o.tierra ? 0 : 560 + 11 * Math.max(0, u), propias) : Math.min(1100, 17 * Math.max(0, u));
    // un solo magneto baja las vueltas; la marcha la gira despacio antes de prender
    this.rpm += (Math.max(this.marcha ? 190 : 0, Math.min(2720, rpmObj) - this.caida) - this.rpm) * Math.min(1, dt * 2.2);
    hp = vivo ? 180 * cl(Math.min(this.rpm, propias) / 2700, 0, 1.01) * lapso * gas : 0; const P = hp * 745.7;
    const areaD = Math.PI * A.D * A.D / 4, H = A.heli, eta = H[0] + (H[1] - H[0]) * cl(u / 38, 0, 1) + (H[2] - H[1]) * cl((u - 38) / 24, 0, 1) - 0.16 * cl((u - 60.5) / 8, 0, 1); // la hélice de paso fijo casi no jala parada; rinde en crucero
    if (P > 0) { T = P * eta / Math.max(12, u); for (let i = 0; i < 6; i++) T = P * eta / (0.5 * Math.max(u, 0) + Math.sqrt(0.25 * u * u + T / (2 * rho * areaD)) + 0.6); }
    if (!vivo) T = -0.5 * rho * u * u * 0.27; else T -= 0.5 * rho * u * u * 0.17 * (1 - c.gas) * suave(20, 35, u);
    }
    // alas
    const gi = this.aire.giro?.(V) || CERO, ph = (w[0] - gi[0]) * A.b / (2 * V), qh = (w[1] - gi[1]) * A.c / (2 * V), rh = (w[2] - gi[2]) * A.b / (2 * V);
    const altoAla = Math.max(0.5, alt - sue + A.hAla), hb = altoAla / A.b, suelo = (16 * hb) ** 2 / (1 + (16 * hb) ** 2);
    const duros = cl((A.vA / Math.max(20, V * Math.sqrt(sig))) ** 2, .22, 1), elev = c.cabeceo * duros + c.comp, /* rápido, la palanca pesa: la misma mano mueve menos la superficie */ de = elev > 0 ? elev * A.ang[0] * D2R : elev * A.ang[1] * D2R; // + = jalar
    const da = c.alabeo * duros * A.ang[2] * D2R, dr = c.timon * A.ang[3] * D2R;
    const ae0 = A.max ? this.aero || 0 : 0, aS = (A.aS[0] - A.aS[1] * f) * D2R, CLa = A.CLa, CL0 = A.CL0[0] + A.CL0[1] * f - ae0 * (o.tierra ? .62 : .16);
    const lin = CL0 + CLa * alfa, k = A.k * suelo, fa = this.facil; let sep = 0, CLala = lin, B = 0, X = 0, Z = 0, Lx = 0, Nz = 0;
    if (fa) { sep = suave(aS - 1.2 * D2R, aS + 5.5 * D2R, alfa) + suave(-14 * D2R, -20 * D2R, alfa); CLala = lin * (1 - sep) + 1.05 * Math.sin(2 * alfa) * sep; }
    else { // cada pedazo de ala siente su propio aire: el que baja se topa el viento más de frente y se cae primero
      const s = this.s, TI = A.TIRAS; for (let i = 0; i < TI.length; i++) { const [y, ar, tw] = TI[i], ui = Math.max(3, u - w[2] * y), wi = wz + w[0] * y * 0.75, ab = Math.atan2(wi, ui), ai = ab + tw, al = Math.abs(y) > A.b * .236 ? (y > 0 ? -da : da) : 0, si = aS - 0.22 * Math.max(0, al);
        // ya despegado, el aire no se vuelve a pegar hasta que bajas la nariz unos 4 grados más
        const va = Math.max(suave(si - 1.0 * D2R, si + 6 * D2R, ai), s[i] > 0.5 ? suave(si - 5.5 * D2R, si - 2.5 * D2R, ai) : 0, suave(-14 * D2R, -20 * D2R, ai)); s[i] += (va - s[i]) * Math.min(1, dt * (va > s[i] ? 8 : 4)); const h = s[i]; sep += ar * h;
        const l0 = CL0 + CLa * ab + 1.55 * al, sa = Math.sin(ai), lp = 1.9 * sa * Math.cos(ai) + 0.42 * Math.exp(-(((ai - 0.33) / 0.2) ** 2)) * Math.sign(ai), cL = l0 * (1 - h) + lp * h, cD = (0.012 + k * l0 * l0) * (1 - h) + (0.06 + 1.9 * sa * sa) * h, q2 = Math.min(3, (ui * ui + wi * wi) / (V * V)) * ar, c1 = Math.cos(ab), s1 = Math.sin(ab), x1 = (cL * s1 - cD * c1) * q2, z1 = (-cL * c1 - cD * s1) * q2; X += x1; Z += z1; Lx += y / A.b * z1; Nz -= 1.9 * y / A.b * x1; }
      B = suave(0.02, 0.22, sep); CLala *= 1 - B; }
    const CL = (CLala + A.CLq * qh - A.CLde * de) * act;
    const CD = A.CD[0] + A.CDt * this.tren + ae0 * (A.CDa || 0) * (o.tierra ? 1.7 : 1) - 0.012 * B + A.CD[1] * f + A.CD[2] * f * f + k * (fa ? CLala * CLala * (1 - sep) : lin * lin * (1 - B)) + (fa ? sep * (0.12 + 1.6 * Math.sin(alfa) ** 2) : 0) + A.CDb * beta * beta + (A.Mcr ? 20 * Math.max(0, V / Math.sqrt(401.8 * atm.T) - A.Mcr) ** 4 : 0);   // cerca del sonido el aire frena de golpe
    const CY = A.CY[0] * beta + A.CY[1] * dr;
    if (fa) this.gota = (this.gota || 0) + (sep * (Math.sin(this.t * 1.7) * 0.05 + beta * 0.6 + rh * 0.9) - (this.gota || 0)) * Math.min(1, dt * 5); else this.gota = 0;
    const estela = A.max ? 1 : 1 + 0.55 * cl(T / (qS / A.S * Math.PI * A.D * A.D / 4 * (A.rey ? 2 : 1) + 60), 0, 2) * 0.35;                  // la cola vive en el soplo de la hélice
    const Cl = (A.Cl[0] * beta + A.Cl[1] * (fa ? 1 - 0.8 * sep : 1 - 0.93 * B) * ph + (A.Cl[2] * (1 - B) + A.Cl[3] * CLala) * rh + A.Cl[4] * da * (fa ? 1 - 0.7 * sep : 1 - B) + A.Cl[5] * dr + this.gota) * act - A.Cl[6] * c.gas * act;
    const Cm = (A.Cm[0] + A.Cm[1] * alfa + A.Cm[2] * qh + A.Cm[3] * de * estela + A.Cm[4] * f + A.Cm[5] * sep + (this.dx ? (o.CL || 0) * this.dx / A.c : 0)) * act;
    const Cn = (A.Cn[0] * beta + A.Cn[1] * (1 - B) * ph + A.Cn[2] * (1 - 0.6 * B) * rh + A.Cn[3] * da * (1 - B) * (0.4 + CLala) + A.Cn[4] * dr * estela - A.Cn[5] * c.gas * cl(A.Cn[6] / V, 0, 1.6)) * act;
    // viento relativo -> ejes del cuerpo
    const ca = Math.cos(alfa), sa = Math.sin(alfa), L = CL * qS, Dg = CD * qS;
    let Fx = T - Dg * ca + L * sa, Fy = CY * qS, Fz = -Dg * sa - L * ca;
    let Mx = Cl * qS * A.b, My = Cm * qS * A.c, Mz = Cn * qS * A.b + Ty;
    if (B > 0) { const q = qS * act * B; Fx += X * q; Fz += Z * q; Mx += Lx * q * A.b; Mz += Nz * q * A.b; }
    // tren
    const alto = alt - sue; let N3 = 0, tierra = false, rueda = 0;
    if (alto < 6 + A.alto) {
      const rumbo = Math.atan2(R[3], R[0]), ch = Math.cos(rumbo), sh = Math.sin(rumbo);
      const [pR, pF, pB] = this.aire.piso?.(pos[0], pos[1]) || LISO; let ig = -1; for (const g of A.tren) { ig++; if (this.tren < .97) break;
        const [x, y, z] = g.r, pn = R[0] * x + R[1] * y + R[2] * z, pe = R[3] * x + R[4] * y + R[5] * z, pd = R[6] * x + R[7] * y + R[8] * z;
        const hund = pos[2] + pd + this.aire.suelo(pos[0] + pn, pos[1] + pe) + (pB ? pB * (Math.sin((pos[0] + pn) * 2.1 + (pos[1] + pe) * 1.3) + .6 * Math.sin((pos[0] + pn) * 5.3 - (pos[1] + pe) * 3.7)) : 0);
        if (hund <= 0) { this.pisa[ig] = 0; continue; }
        tierra = true;
        const wx = w[1] * z - w[2] * y, wy = w[2] * x - w[0] * z, wzz = w[0] * y - w[1] * x;
        const vn = v[0] + R[0] * wx + R[1] * wy + R[2] * wzz, ve = v[1] + R[3] * wx + R[4] * wy + R[5] * wzz, vd = v[2] + R[6] * wx + R[7] * wy + R[8] * wzz;
        const N = Math.max(0, g.k * hund + g.c * vd); N3 += N;
        const dir = g.gira ? c.timon * A.vira * cl(1.15 - o.gs / (A.rey ? 60 : 45), 0.12, 1) : 0, cd = Math.cos(dir), sd = Math.sin(dir);
        const lx = (vn * ch + ve * sh) * cd + (-vn * sh + ve * ch) * sd, ly = -(vn * ch + ve * sh) * sd + (-vn * sh + ve * ch) * cd;
        rueda = Math.max(rueda, Math.abs(lx)); if (!this.pisa[ig]) { this.pisa[ig] = 1; if (this.tAire > .15 && Math.abs(lx) > 9 && this.toques.length < 8) this.toques.push({ i: ig, v: Math.abs(lx), baja: vd, n: pos[0] + pn, e: pos[1] + pe }); }
        const mu = A.roce + pR + (g.freno ? (Math.abs(lx) < 1.5 ? .62 : A.fre) * pF * Math.max(c.freno, c.park ? 1 : 0) : 0);
        const fx = -cl(lx * 9000 * (A.agarre || (A.rey ? 4 : 1)), -mu * N, mu * N), fy = -cl(ly * 5200 * (A.agarre || (A.rey ? 4 : 1)), -0.75 * pF * N, 0.75 * pF * N);
        const hx = fx * cd - fy * sd, hy = fx * sd + fy * cd, fn = hx * ch - hy * sh, fe = hx * sh + hy * ch, fd = -N;
        const bx = R[0] * fn + R[3] * fe + R[6] * fd, by = R[1] * fn + R[4] * fe + R[7] * fd, bz = R[2] * fn + R[5] * fe + R[8] * fd;
        Fx += bx; Fy += by; Fz += bz; Mx += y * bz - z * by; My += z * bx - x * bz; Mz += x * by - y * bx;
      }
      if (!this.roto) for (const [n, r] of A.golpes) {
        const pn = R[0] * r[0] + R[1] * r[1] + R[2] * r[2], pe = R[3] * r[0] + R[4] * r[1] + R[5] * r[2], pd = R[6] * r[0] + R[7] * r[1] + R[8] * r[2];
        if (pos[2] + pd + this.aire.suelo(pos[0] + pn, pos[1] + pe) > 0.02) { this.roto = 'Pegó ' + (n.startsWith('ala') || n === 'cola' || n === 'hélice' || n === 'panza' || n === 'nariz' ? 'la ' : n === 'motor' ? 'el ' : '') + n; if (n.startsWith('ala')) this.roto = 'Pegó el ' + n; }
      }
    }
    if (tierra && !o.tierra) { this.golpe = { fpm: v[2] / FT * 60, aire: this.tAire, n: pos[0], e: pos[1], ias: o.ias, cab: o.cab, ala: o.ala }; if (v[2] > A.duro && !this.roto) this.roto = 'Aterrizaje demasiado duro'; }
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
    o.bola = cl(-ay / G * 6, -1.2, 1.2); o.giro = w[2] * Math.cos(o.ala) + w[1] * Math.sin(o.ala); o.perdida = sep; o.tren = this.tren; if (A.rey) { const kn = A.max ? 20 : 1; this.rpm = o.rpm = (this.eng[0].np + this.eng[1].np) / 2 * kn; o.rpms = [this.eng[0].np * kn, this.eng[1].np * kn]; o.aero = this.aero || 0; o.max = !!A.max; o.motores = this.eng; } else o.rpms = o.motores = null; o.aviso = tierra || o.ias < 12 ? 0 : suave(aS - 5 * D2R, aS - 3.2 * D2R, alfa); o.rueda = rueda; o.R = R; o.rho = rho; o.oat = atm.T - 273.15; o.CL = CL;
  }
}

// Las manos de apoyo: con el pulgar suelto mantiene cabeceo y alabeo, pone el pie en el timón y compensa.
const MANO = [3.4, .75, 1.1, .42, 1.5, 2]; // cuánto corrige por cada radián y por cada giro: un avión pesado contesta más lento y necesita más freno
export class Apoyo {
  constructor(av) { this.av = av; this.on = true; this.cab = 0; this.ala = 0; this.iT = 0; this.iE = 0; this.iA = 0; }
  reinicia() { this.vt = null; this.ve = 0; this.iT = 0; this.iE = this.av.o.tierra ? 0 : cl(this.av.ctl.comp, -.9, .9); this.iA = 0; this.rq = this.rp = 0; this.fl = this.av.ctl.flaps; this.cab = this.av.o.cab; this.ala = this.av.o.ala; this.libreP = false; }
  // px, py: pulgar (-1..1, py + = jalar); pie: timón a mano. mano: lo mueve una persona, no el instructor ni el piloto automático
  mueve(dt, px, py, pie, mano) {
    const a = this.av, o = a.o, c = a.ctl, w = a.w, fr = cl((o.ias - 18) / 28, .35, 1); let rx = 0, ry = 0; // rx, ry: el giro que pide la mano, para que el avión arranque luego luego
    if (o.tierra) {
      c.alabeo = cl(px * (this.ped ? 0.6 : this.on ? 0.2 : 0.5) - (this.on ? 2.5 * o.ala + 0.6 * w[0] : 0), -1, 1); const lib = this.on ? Math.max(0, o.cab - (a.A.max ? .085 : .13)) * 14 + Math.max(0, w[1]) * (a.A.max ? 7 : a.A.rey ? 5.5 : 2.2) : 0; /* al pesado se le pega la cola: gira despacio y se detiene antes */ c.cabeceo = cl(Math.max(py, this.on ? c.freno * 0.6 : -1) - lib, -1, 1); c.comp += (0.06 - c.comp) * Math.min(1, dt); c.timon = cl((this.ped ? pie : pie || px) * 0.95, -1, 1); this.reinicia(); return;
    }
    if (!this.on) { c.cabeceo = py; c.alabeo = px; c.timon = pie; return; }
    // con el teléfono inclinado la nariz obedece a cuánto lo inclinas, no a cuánto tiempo: derecho es volar nivelado
    if (this.dirY != null) {
      const gam = Math.asin(cl(o.vs / Math.max(20, o.tas), -0.5, 0.5)), niv = cl((o.cab - gam) / Math.max(0.6, Math.cos(o.ala)), -0.09, 0.085); this.nv = this.nv == null ? niv : this.nv + (niv - this.nv) * Math.min(1, dt * 0.9);
      const y = this.dirY, li = a.A.lim, vm = a.flap > 0.3 && a.A.rey || a.flap > 0.5 ? a.A.vm[1] : a.A.vm[0]; let q = this.nv + y * (y > 0 ? 0.17 : 0.24); if (y > -0.2 && o.agl > 15 && o.ias < vm + 2 && !this.libre) q -= cl((vm + 2 - o.ias) * 0.022, 0, 0.16);
      this.cab += cl(q - this.cab, -(li[1] + .07) * dt, (li[0] + .06) * dt);
    } else {
      this.nv = null;
      const li = a.A.lim, qy = Math.abs(py) > .03 ? mano ? py * li[py > 0 ? 0 : 1] * fr * cl(1.25 * a.A.vA / Math.max(20, o.ias), .45, 1) : py * .22 * (py > 0 ? 1 : 1.1) : 0; this.rq = mano ? (this.rq || 0) + (qy - (this.rq || 0)) * Math.min(1, dt / li[3]) : qy; ry = this.rq; /* un avión pesado no contesta de golpe: el giro se va armando */ if (Math.abs(ry) > .002) this.cab = cl(this.cab + ry * dt, -0.42, 0.42);
      this.cab += cl(o.cab - (this.ve || 0) - this.cab, -0.12, 0.12) * Math.min(1, dt * (Math.abs(py) > 0.03 ? 1.4 : 0.12));
    }
    // al soltar se queda donde va, sin seguirse de largo
    if (mano) { const sx = Math.abs(px) > .03, sy = Math.abs(py) > .03; if (this.sx && !sx && this.dir == null) this.ala = o.ala + w[0] * .16; if (this.sy && !sy && this.dirY == null) this.cab = o.cab - (this.ve || 0) + w[1] * .22; this.sx = sx; this.sy = sy; }
    if (this.dir != null) this.ala += cl(this.dir * 0.56 - this.ala, -1.3 * dt, 1.3 * dt);
    else if (Math.abs(px) > 0.03) { const tope = mano ? 1.05 : .72; rx = px * (mano ? a.A.lim[2] * fr : 0.5); if (this.ala * px > 0) rx *= cl((tope - Math.abs(this.ala)) / .3, 0, 1); if (mano) { this.rp = (this.rp || 0) + (rx - (this.rp || 0)) * Math.min(1, dt / a.A.lim[3]); rx = this.rp; } this.ala = cl(this.ala + rx * dt, -tope, tope); } else if (Math.abs(this.rp || 0) > .01 && mano) { this.rp *= Math.exp(-dt / a.A.lim[3] * 1.4); rx = this.rp; }
    else if (Math.abs(this.ala) < (this.ped ? 0.012 : 0.07)) this.ala *= Math.exp(-dt * 1.5);
    // no deja jalar hasta la pérdida: la nariz cede cuando suena la bocina
    if (!this.libre && (o.aviso > 0.4 || o.perdida > 0.1)) this.cab = Math.min(this.cab, o.cab - 0.05);
    if (this.dirY == null && Math.abs(py) <= 0.03) this.cab += (cl(this.cab, -0.055, 0.17) - this.cab) * Math.min(1, dt * 0.5);
    // suelto, la nariz sigue a la velocidad como en un avión compensado: si pierdes nudos baja un poco, si ganas sube
    let ve = 0; if (mano && this.dirY == null && !this.libre) { if (Math.abs(py) > .03 || this.vt == null || o.agl < 40 || a.t < 1.5) this.vt = o.ias; else { const df = c.flaps - (this.fl ?? c.flaps); if (df) this.vt *= 1 - .20 * df; const K = a.A.comp; ve = cl((o.ias - this.vt) * K[0], -K[1], K[1] * .8); } this.fl = c.flaps; this.ve = (this.ve || 0) + (ve - (this.ve || 0)) * Math.min(1, dt * 1.1); } else { this.vt = null; this.ve = 0; }
    if (!mano) rx = ry = 0; else ry += 9.81 / Math.max(a.A.vMin, o.tas) * Math.sin(o.ala) * Math.tan(cl(o.ala, -1.1, 1.1)); /* en el viraje la nariz tiene que ir girando */ const MA = a.A.mano || MANO, ep = this.cab + (this.ve || 0) - o.cab; this.iE = cl(this.iE + MA[2] * ep * dt, -0.9, 0.9);
    c.comp = this.iE; c.cabeceo = cl(MA[0] * ep - MA[1] * (w[1] - ry), -1, 1);
    const ea = this.ala - o.ala; this.iA = cl(this.iA + 0.35 * ea * dt, -0.3, 0.3); c.alabeo = cl(MA[5] * ea - MA[3] * (w[0] - rx) + rx * (a.A.rey ? .55 : .42) + this.iA, -1, 1);
    const wz = 9.81 / Math.max(a.A.vMin, o.tas) * Math.sin(o.ala) * Math.cos(o.cab); const be = o.beta + (this.ped ? pie * 0.21 : 0); // con pedales, el pie pide cuánto atravesar el avión
    this.iT = cl(this.iT + 0.7 * be * dt, -0.9, 0.9); c.timon = cl(pie * (this.ped ? 0.5 : 1) + 0.42 * c.alabeo + 1.6 * be + this.iT - MA[4] * (w[2] - (this.ped && pie ? 0 : wz)), -1, 1);
    // con el ala despegada el alerón la tira más: lo suelta, frena el giro con el pie y, si no jalas, baja la nariz
    const pe = a.facil ? 0 : suave(0.12, 0.4, o.perdida); if (pe > 0) { c.alabeo *= 1 - 0.95 * pe; c.timon = cl(c.timon * (1 - pe) + pe * (pie - (this.libre ? 1.1 : 2.6) * w[2]), -1, 1); this.iA *= 1 - pe * dt * 4; this.iT *= 1 - pe * dt * 4; if (py < 0.05) { this.iE = Math.min(this.iE, this.iE * (1 - 3 * pe * dt)); c.comp = this.iE * (1 - pe); c.cabeceo = Math.min(c.cabeceo, 0.1 - 0.5 * pe); this.cab = Math.min(this.cab, o.cab); } }
  }
}
