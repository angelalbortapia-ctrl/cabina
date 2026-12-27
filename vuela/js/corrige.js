// El instructor en vivo: mira cómo vuelas y te lo dice corto, como en la cabina. Avisa si el error dura,
// se calla si ya lo estás arreglando, y guarda qué te corrige más para empezar por ahí en el siguiente vuelo.
const cl = (x, a, b) => Math.min(b, Math.max(a, x)), lado = (v, a = 'izquierda', b = 'derecha') => v < 0 ? a : b;
/** qué está mal en este instante. x: k nudos, vs m/s, agl m, ala °, s y t en la pista, ang ° de la senda, dt deriva m/s, fase, vk, gas, flap, motor... */
export function mira(x) { const L = [], vk = x.vk, e = (id, m, u, a, b) => m > 0 && L.push({ id, m, u, a, b });
  if (x.fase === 'carrera') { e('eje', Math.abs(x.t) - 5, 2, `Al centro. Más a la ${lado(-x.t)}.`, `Te sales. A la ${lado(-x.t)}, suave.`); e('jala', (x.k - vk(62)) / 5, 2, 'Ya jala.', 'Jala, el avión ya vuela.'); return L; }
  if (x.fase === 'frena') { e('eje', Math.abs(x.t) - 7, 2, `Regresa al centro. A la ${lado(-x.t)}.`, `A la ${lado(-x.t)}, suave.`); return L; }
  if (x.fase === 'redondeo') { if (x.motor) e('gasT', (x.gas - .22) * 3, 2, 'Quita el gas.', 'Todo el gas afuera.'); e('duro', (-x.vs - 2) / 1, 3, 'Jala un poquito.', 'Jala más, suave.'); e('flota', (x.vs - .5) / 1, 2, 'No jales tanto. Déjala.', 'Suelta tantito y deja que se siente.'); e('alas', (Math.abs(x.ala) - 8) / 8, 3, 'Alas parejas.', 'Empareja las alas.'); return L; }
  // en el aire
  const baja = x.motor && !(x.fase === 'final' && x.ang > 3.4) ? 'Baja la nariz y mete potencia.' : 'Baja la nariz.';
  if (x.fase === 'final') { e('lento', (vk(56) - x.k) / 5, 3, `Vas lento. ${baja}`, baja); if (x.s > -5200) e('rapido', (x.k - vk(77)) / 9, 1, 'Vas rápido. Levanta tantito la nariz.', x.motor && x.gas > .1 ? 'Sigues rápido. Quita potencia.' : 'Sigues rápido. Nariz arriba.');
    if (x.rey && !x.tren && x.s > -7400) e('tren', 2, 3, 'Baja el tren.', 'El tren. Bájalo ya.');
    if (x.motor) { if (x.agl < 300 && x.ang < 4.5) e('hunde', (-x.vs - 5.4) / 1.5, 3, 'Bajas muy rápido. Mete potencia.', 'Más potencia.'); if (x.s < -350) { if (x.vs < -.9 || x.agl < 40) e('bajo', (2.45 - x.ang) / .4, 2, x.ang < 1.9 ? 'Vas muy bajo. Potencia ya.' : 'Vas bajo. Mete potencia.', 'Sigues bajo. Más potencia y deja de bajar.'); if (x.ang > 5.6 && x.s > -1300 && x.agl > 45) e('alAire', 2, 3, 'Muy alto para llegar. Al aire, gas a fondo.', 'Al aire. Gas a fondo.'); else if (!(x.gas < .08 && x.vs < -3)) e('alto', (x.ang - 3.55) / .6, 1, x.ang > 4.4 ? 'Vas muy alto. Quita potencia.' : 'Vas alto. Quita un poco de potencia.', x.gas > .06 ? 'Sigues alto. Quita todo el gas.' : 'Sigues alto. Mete más flaps.'); } }
    if (x.s < -250) { const q = x.t + x.dt * 7, m = (Math.abs(q) - 14 + x.s * .022) / 25; if (Math.abs(x.dr) < 40) e('lado', m, 1, `Más a la ${lado(-q)}.`, `Todavía. Otro poco a la ${lado(-q)}.`); }
    if (x.motor && x.s > -2300 && x.flap < .9 && x.k < vk(82) && x.ang > 2.3) e('flaps', 1, 1, 'Mete los flaps.', 'Te faltan flaps.'); if (x.agl < 150) e('alas', (Math.abs(x.ala) - 22) / 10, 3, 'Menos alabeo.', 'Empareja las alas.'); return L; }
  if (x.fase === 'sube') { if (x.agl > 9) e('lento', (vk(65) - x.k) / 6, 3, 'Baja la nariz. Te falta velocidad.', 'Más abajo la nariz.'); e('rapido', (x.k - vk(92)) / 9, 1, 'Te sobra velocidad. Sube la nariz.', 'Más arriba la nariz.'); if (x.agl < 150) e('alas', (Math.abs(x.ala) - 18) / 10, 2, 'Alas parejas hasta subir más.', 'Empareja las alas.'); }
  else e('lento', (vk(x.flap > .2 ? 57 : 62) - x.k) / 6, 3, x.motor ? 'Vas lento. Nariz abajo y potencia.' : 'Vas lento. Nariz abajo.', 'Nariz abajo.');
  e('alabeo', (Math.abs(x.ala) - (x.libre ? 50 : 37)) / 8, 2, 'Menos alabeo.', 'Endereza un poco.');
  if (x.dr != null) { const va = Math.sign(x.dr) * x.ala; if (Math.abs(x.dr) > 22 && va < 9) e('rumbo', (Math.abs(x.dr) - 22) / 20, 1, `Vira a la ${lado(x.dr)}.`, `Más alabeo a la ${lado(x.dr)}.`); if (Math.abs(x.dr) < 90) { e('sube', x.vs < 1.2 && x.fase !== 'sube' ? (x.dh - 70) / 60 : 0, 1, 'Vas bajo. Sube.', 'Sigues bajo. Gas y nariz arriba.'); e('baja', x.vs > -1.2 ? (-x.dh - 70) / 60 : 0, 1, 'Vas alto. Baja.', 'Sigues alto. Quita gas.'); } }
  return L; }
export const NOMBRE = { alto: 'Venías alto en final', bajo: 'Venías bajo en final', lento: 'Se te caía la velocidad', rapido: 'Se te iba la velocidad', lado: 'Te cargabas a un lado', eje: 'Te salías del centro de la pista', hunde: 'Bajabas muy rápido', duro: 'Te faltó jalar al final', flota: 'Jalaste de más al final', gasT: 'Dejaste gas al aterrizar', flaps: 'Se te olvidaban los flaps', tren: 'Se te olvidó el tren', alas: 'Alas chuecas cerca del suelo', alabeo: 'Mucho alabeo', rumbo: 'Tardabas en virar', sube: 'Te quedabas bajo en la ruta', baja: 'Te ibas alto en la ruta', jala: 'Tardaste en despegar', alAire: 'Llegaste demasiado alto' };
const ANTES = { alto: 'La otra vez venías alto. Hoy quita potencia antes.', bajo: 'La otra vez venías bajo. Hoy mete potencia en cuanto veas tres rojas.', lento: 'La otra vez se te caía la velocidad. Voltea a verla más seguido.', rapido: 'La otra vez venías rápido. Hoy cuida la nariz.', lado: 'La otra vez te cargabas a un lado. Corrige poquito y antes.', duro: 'La otra vez tocaste duro. Hoy jala poquito antes de tocar.', flota: 'La otra vez jalaste de más. Hoy deja que se siente sola.', flaps: 'La otra vez se te pasaron los flaps. Acuérdate.', hunde: 'La otra vez bajabas muy rápido. Hoy usa la potencia.' };
const BIEN = ['Eso.', 'Ahí está.', 'Así mero.', 'Bien.'];
export class Corrige {
  // di(texto, urgente) lo dice; mem guarda lo que más te corrige
  constructor({ di, mem }) { this.di = di; this.mem = mem; this.limpia(); }
  limpia() { this.e = {}; this.g = 0; this.t = 0; this.L = []; this.ult = null; this.nb = 0; this.tb = -99; this.bien = this.mb = 0; }
  /** lo que más falla en tus últimos vuelos, si ya es costumbre */
  peor(L = Object.keys(ANTES)) { return Object.entries(this.mem.err || {}).filter(([k, v]) => v >= 1.4 && L.includes(k)).sort((a, b) => b[1] - a[1])[0]?.[0] || null; }
  saluda() { const p = this.peor(); if (p) { this.di(ANTES[p], 0); this.g = 6; } }
  paso(dt, x) { this.t += dt; this.g -= dt; const E = mira(x), ya = new Set();
    for (const q of E) { ya.add(q.id); const a = this.e[q.id] ||= { d: 0, n: 0, m: q.m, c: 0 }; a.d += dt; a.c -= dt; const v = (q.m - a.m) / dt; a.m = q.m; a.v = a.v == null ? 0 : a.v + (v - a.v) * Math.min(1, dt * 1.5); q.x = a; }
    for (const k in this.e) if (!ya.has(k)) { const a = this.e[k]; a.d = Math.max(0, a.d - dt * 3); a.c -= dt; a.v = null; }
    // lo último que te dije ya quedó
    if (this.ult && !ya.has(this.ult.id)) { this.ult.o = (this.ult.o || 0) + dt; if (this.ult.o > 1.2) { if (this.t - this.ult.t < 14 && this.t - this.tb > 16 && !E.length) { this.di(BIEN[this.nb++ % 4], 0); this.tb = this.t; this.g = 2.5; } this.ult = null; } }
    E.sort((a, b) => b.u - a.u || b.m - a.m); for (const q of E) { const a = q.x; if (a.c > 0 || a.d < (q.u > 2 ? .7 : q.u > 1 ? 1.3 : 2.2)) continue; if (this.g > (q.u > 2 ? 2.2 : 0) && this.t > 1) continue; if (a.v < -.09 && q.m < 1.6) continue; // ya lo estás arreglando
      const tx = a.n && this.t - a.t < 30 && !(/^(Más a|Vira|Al centro)/.test(q.a) && a.a !== q.a) ? q.b : q.a; a.a = q.a; this.di(tx, q.u > 2); a.n++; a.t = this.t; a.c = (q.u > 2 ? 5 : 9) + Math.min(4, a.n - 1) * 4; this.g = 4.2; this.ult = { id: q.id, t: this.t }; this.L.push({ id: q.id, t: this.t, d: tx }); break; }
    if (!E.length) { this.bien += dt; if (this.bien > 26 && x.fase === 'final' && x.agl > 40 && this.g < 0 && this.t - this.tb > 60 && this.mb++ < 2) { this.di('Vas muy bien. Así mantenla.', 0); this.tb = this.t; this.g = 4; } } else this.bien = 0; }
  /** al terminar: qué te corregí más, y queda guardado para la próxima */
  cierra() { const c = {}; for (const { id } of this.L) c[id] = (c[id] || 0) + 1; const M = this.mem.err ||= {}; for (const k of new Set([...Object.keys(M), ...Object.keys(c)])) { M[k] = +((M[k] || 0) * .6 + (c[k] || 0)).toFixed(2); if (M[k] < .2) delete M[k]; } const o = Object.entries(c).sort((a, b) => b[1] - a[1]); return o.length ? { n: this.L.length, peor: o[0][0], x: NOMBRE[o[0][0]], v: o[0][1] } : null; }
}
