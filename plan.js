// Cabina: «Tu vuelo de hoy» sin pantalla. Escoge el campo y el clima, revisa la carga, arma lo que
// dice la torre y junta los errores del vuelo con la lección que toca. Se prueba con node --test tests/
(function (root) {
'use strict';
const N = root.Nucleo || (typeof require !== 'undefined' ? require('./nucleo.js') : null);
// los tres campos del Valle de México donde vuela la aviación chica y que Vuela tiene dibujados
const CAMPOS = {
  MMTO: { n: 'Toluca', elev: 8466, pistas: [['15', 156.8], ['33', 336.8]], com: '118.00' },
  MMPB: { n: 'Puebla', elev: 7361, pistas: [['17', 177.8], ['35', 357.8]], com: '118.20' },
  MMCB: { n: 'Cuernavaca', elev: 4277, pistas: [['03', 31], ['21', 211]], com: '118.35' },
};
const IDS = Object.keys(CAMPOS), IND = 'XBABC';
const numDia = (d) => Math.floor(Date.parse(d + 'T12:00:00Z') / 864e5);
const orden = (d) => { const k = numDia(d) % 3; return IDS.map((_, i) => IDS[(k + i) % 3]); };
// el reporte más nuevo de cada campo, si no tiene más de 3 horas
function reportes(lista, ahora = Date.now()) {
  const o = {};
  for (const x of lista || []) {
    if (!x || !x.rawOb) continue;
    const m = N.parseMetar(x.rawOb), at = x.obsTime ? x.obsTime * 1000 : N.metarMs(m.time, ahora);
    if (!CAMPOS[m.icao] || m.nil || !at || ahora - at > 3 * 36e5 || m.cat === '—' || m.wspd == null) continue;
    if (!o[m.icao] || at > o[m.icao].at) o[m.icao] = { m, at };
  }
  return o;
}
// ---------- pista ----------
function pista(ic, m, rw) {
  const [id, hdg] = CAMPOS[ic].pistas.find((p) => p[0] === rw), otra = CAMPOS[ic].pistas.find((p) => p[0] !== rw)[0];
  if (m.wdir === 'VRB' || m.wdir == null || (m.wspd || 0) < 3) return { id, otra, hdg, frente: 0, cruzado: 0, lado: 0, k: 'calma' };
  const c = N.compPista(m.wdir, m.wspd, hdg);
  return { id, otra, hdg, frente: c.frente, cruzado: Math.abs(c.cruzado), lado: Math.sign(c.cruzado), k: c.frente >= 0 ? 'bien' : c.frente > -2.5 ? 'igual' : 'cola' };
}
const mejorPista = (ic, m) => CAMPOS[ic].pistas.map(([id]) => pista(ic, m, id)).sort((a, b) => b.frente - a.frente)[0];

// ---------- carga ----------
// Cessna 172S, manual de operación, sección 6. Peso vacío de ejemplo, el mismo de la página de peso y balance.
const VACIO = [1680, 39.7], MAXIMO = 2550, BRAZO = { del: 37, tras: 73, eq: 95, gal: 48 };
const limAdelante = (w) => w <= 1950 ? 35 : 35 + (w - 1950) / 600 * 6;
const QUEMA = 10, RODAJE = 1.4, RESERVA = 0.5; // gal/h, gal, horas
const MISIONES = [
  { t: 'Van tú y tu instructor.', del: 360, tras: 0, eq: 20, h: 1.5, op: [15, 35, 53] },
  { t: 'Van tú, tu instructor y atrás un amigo de 180 libras.', del: 360, tras: 180, eq: 30, h: 1.5, op: [15, 30, 53] },
  { t: 'Van cuatro personas, sin equipaje.', del: 340, tras: 330, eq: 0, h: 1, op: [10, 25, 53] },
  { t: 'Van tú y tu instructor, con 110 libras de equipaje atrás.', del: 350, tras: 0, eq: 110, h: 2, op: [20, 35, 53] },
  { t: 'Vas con tu instructor y una persona de 210 libras atrás.', del: 380, tras: 210, eq: 40, h: 1, op: [10, 28, 53] },
];
const mision = (d) => MISIONES[numDia(d) % MISIONES.length];
const necesita = (mi) => mi.h * QUEMA + RESERVA * QUEMA + RODAJE;
function carga(mi, gal) {
  const pc = (g) => { const it = [VACIO, [mi.del, BRAZO.del], [mi.tras, BRAZO.tras], [mi.eq, BRAZO.eq], [g * 6, BRAZO.gal]], w = it.reduce((a, x) => a + x[0], 0); return { w, cg: it.reduce((a, x) => a + x[0] * x[1], 0) / w }; };
  const a = pc(gal), b = pc(Math.max(0, gal - mi.h * QUEMA - RODAJE)), nec = necesita(mi);
  const mal = (x) => x.cg < limAdelante(x.w) ? 'adelante' : x.cg > 47.3 ? 'atrás' : '';
  const k = gal < nec ? 'falta' : a.w > MAXIMO ? 'sobrepeso' : mal(a) || mal(b) ? 'cg' : 'bien';
  return { gal, k, w: a.w, cg: a.cg, w2: b.w, cg2: b.cg, nec, lado: mal(a) || mal(b), masa: a.w * 0.45359237 };
}

// ---------- torre ----------
const grados = (m) => m.wdir === 'VRB' ? 'variable' : String(m.wdir === 0 ? 360 : m.wdir).padStart(3, '0') + ' grados';
const viento = (m) => (m.wspd || 0) < 1 ? 'viento en calma' : `viento ${grados(m)} ${m.wspd} ${m.wspd === 1 ? 'nudo' : 'nudos'}${m.wgst ? `, ráfagas de ${m.wgst}` : ''}`;
const alt4 = (inhg) => (inhg ?? 29.92).toFixed(2);
// un altímetro parecido pero mal: se le cambian de lugar los dos últimos números
const altMal = (inhg) => { const s = alt4(inhg), t = s.slice(0, 3) + s[4] + s[3]; return t === s ? (inhg + 0.1).toFixed(2) : t; };
function torre(ic, m, rw, d) {
  const { otra } = pista(ic, m, rw), c = CAMPOS[ic].n, v = viento(m), a = alt4(m.inhg), L = [];
  L.push({ id: 'rodaje', atc: `${IND}, Torre ${c}, ruede al punto de espera de la pista ${rw}, ${v}, altímetro ${a}.`,
    ok: [`Ruedo al punto de espera de la pista ${rw}`, `altímetro ${a}`, IND], mal: [`altímetro ${altMal(m.inhg)}`, `pista ${otra}`, v],
    por: 'La pista y el altímetro se repiten completos. El viento es información: no se repite.' });
  if (numDia(d) % 2) L.push({ id: 'espere', atc: `${IND}, pista ${rw}, alinee y espere.`,
    ok: [`Pista ${rw}`, 'alineo y espero', IND], mal: ['autorizado a despegar', `pista ${otra}`, 'recibido'],
    por: '«Alinee y espere» te deja entrar a la pista, no despegar. Falta otra autorización.' });
  else L.push({ id: 'corto', atc: `${IND}, mantenga corto de la pista ${rw}, tráfico en final.`,
    ok: [`Mantengo corto de la pista ${rw}`, IND], mal: ['entro a la pista', `corto de la pista ${otra}`, 'recibido'],
    por: 'Mantener corto siempre se repite con la pista. «Recibido» no basta.' });
  L.push({ id: 'despegue', atc: `${IND}, ${v}, pista ${rw}, autorizado a despegar, notifique viento en cola.`,
    ok: [`Pista ${rw}`, 'autorizado a despegar', 'notificaré viento en cola', IND], mal: ['autorizado a aterrizar', `pista ${otra}`, v],
    por: 'Se repiten la pista, la autorización y lo que te pidieron avisar.' });
  return L;
}
// la primera correcta; Vuela las revuelve
function enVuelo(ic, m, rw) {
  const { otra } = pista(ic, m, rw), c = CAMPOS[ic].n, v = viento(m);
  return [
    { id: 'aviso', q: 'Te pidieron avisar. ¿Dónde vas?', op: [`Torre ${c}, ${IND}, viento en cola pista ${rw}`, `Torre ${c}, ${IND}, en base pista ${rw}`, `Torre ${c}, ${IND}, en final pista ${rw}`], por: 'Vas paralelo a la pista y en sentido contrario: eso es viento en cola.' },
    { id: 'aterriza', q: `${IND}, pista ${rw}, ${v}, autorizado a aterrizar.`, op: [`Pista ${rw}, autorizado a aterrizar, ${IND}`, `Recibido, ${IND}`, `Pista ${otra}, autorizado a aterrizar, ${IND}`], por: `La autorización se repite con la pista: «Pista ${rw}, autorizado a aterrizar, ${IND}».` },
  ];
}
// la primera pieza puede ir donde sea; el indicativo, al final
const colacion = (sel, it) => sel.length === it.ok.length && it.ok.every((x) => sel.includes(x)) && sel[sel.length - 1] === IND;

// ---------- repaso ----------
// clave del error -> [título, lección, vuelo para practicarlo]
const REPASO = {
  clima: ['Decidir si sales', 'reg-2', ''], pista: ['Escoger la pista por el viento', 'met-3', ''],
  falta: ['Combustible con reserva', 'nav-2', ''], sobrepeso: ['Peso máximo', 'ope-0', ''], cg: ['Centro de gravedad', 'ope-0', ''],
  radio: ['Repetir lo que dice la torre', 'tel-1', ''], aviso: ['Saber en qué tramo vas', 'atc-1', 'cir'], aterriza: ['Repetir la autorización de aterrizar', 'tel-1', ''],
  contacto: ['Tocar suave', 'tec-1', 'mex'], eje: ['Mantenerte al centro de la pista', 'tec-1', 'mex'], toque: ['Tocar en la zona de toque', 'tec-1', 'mex'], velocidad: ['Velocidad al tocar', 'tec-1', 'mex'], rebotes: ['No rebotar', 'tec-1', 'mex'],
  circuito: ['Altura en el circuito', 'atc-1', 'cir'], final: ['Velocidad en final', 'tec-1', 'cir'], aros: ['Los tramos del circuito', 'atc-1', 'cir'], roto: ['Terminar el vuelo entero', 'tec-1', 'cir'], fuera: ['Llegar a la pista', 'tec-1', 'cir'],
};
const VALE = { clima: 12, pista: 8, carga: 10, radio: 10, aire: 10 };
// h = lo guardado del día. Da la calificación, los renglones de la lista y los errores de más a menos grave.
function repaso(h) {
  const R = [], F = []; let n = 0; const pon = (k, t, bien, pts, max, d) => { n += pts; R.push({ k, t, bien, d }); if (!bien) F.push({ k, d, p: max - pts, t: REPASO[k][0], l: REPASO[k][1], v: REPASO[k][2] }); };
  const c = h.clima || {}; pon('clima', 'Salir o no salir', !!c.bien, c.bien ? VALE.clima : 0, VALE.clima, c.d); pon('pista', 'Pista', !!c.pbien, c.pbien ? VALE.pista : 0, VALE.pista, c.pd);
  const g = h.carga || {}; pon(g.k && g.k !== 'bien' ? g.k : 'sobrepeso', 'Carga', g.k === 'bien', g.k === 'bien' ? VALE.carga : 0, VALE.carga, g.d);
  const rs = h.radio || [], ok = rs.filter((x) => x.bien).length; pon('radio', 'Radio en tierra', rs.length > 0 && ok === rs.length, rs.length ? VALE.radio * ok / rs.length : 0, VALE.radio, rs.length ? `${ok} de ${rs.length} bien repetidas` : '');
  const V = h.vuelo; if (V) {
    for (const id of ['aviso', 'aterriza']) { const a = (V.radio || []).find((x) => x.id === id), b = !!(a && a.bien); pon(id, id === 'aviso' ? 'Avisar viento en cola' : 'Autorización para aterrizar', b, b ? VALE.aire / 2 : 0, VALE.aire / 2, a ? a.d : 'No contestaste'); }
    n += (V.n || 0) / 2;
    for (const i of V.items || []) { const b = i.menos < 4; R.push({ k: i.k, t: i.t, bien: b, d: i.d, v: i.v }); if (!b && REPASO[i.k]) F.push({ k: i.k, d: `${i.d}${i.v ? ': ' + i.v : ''}`, p: i.menos / 2, t: REPASO[i.k][0], l: REPASO[i.k][1], v: REPASO[i.k][2] }); }
    if (V.mal) F.push({ k: V.mal, d: V.d || '', p: 50, t: REPASO[V.mal][0], l: REPASO[V.mal][1], v: REPASO[V.mal][2] });
  }
  // con viento cruzado de verdad, salirse del centro se repasa en esa lección
  if (h.plan && CAMPOS[h.plan.ic]) { const x = pista(h.plan.ic, h.plan.m, h.plan.rw); if (x.cruzado >= 6) for (const f of F) if (f.k === 'eje' || f.k === 'fuera') { f.l = 'tec-3'; f.v = 'cru'; } }
  F.sort((a, b) => b.p - a.p); return { n: Math.round(n), filas: R, fallas: F };
}
const P = { CAMPOS, IND, orden, numDia, reportes, pista, mejorPista, MISIONES, mision, carga, necesita, limAdelante, viento, torre, enVuelo, colacion, REPASO, repaso, QUEMA, RODAJE };
if (typeof module !== 'undefined' && module.exports) module.exports = P; else root.Plan = P;
})(typeof self !== 'undefined' ? self : this);
