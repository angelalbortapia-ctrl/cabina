// De Los Cabos al AICM: el viaje largo, de mar a mil trescientos metros más arriba de donde la mayoría aprende a volar.
// Pista y frecuencias de Los Cabos: OurAirports (dominio público). La ruta es mía, no es una aerovía publicada.
const KT = .514444, FT = .3048, MN = 1852, D2R = Math.PI / 180, cl = (x, a, b) => Math.min(b, Math.max(a, x)), nf = (n) => Math.round(n).toLocaleString('es-MX');
// [nombre, lat, lon, altitud en pies, velocidad de mando en nudos de Cessna, lo que ves]
export const CABOS = [
  ['El arco', 22.86, -109.62, 9000, 78, 'Atrás se quedan Los Cabos y la sierra de la Laguna. Ahora puro mar hasta Nayarit.'],
  ['Mar adentro', 22.42, -108.35, 21000, 78],
  ['Islas Marías', 21.95, -106.60, 24000, 78, 'A la izquierda, las Islas Marías. Llevas media hora sobre el agua.'],
  ['Tepic', 21.42, -104.90, 24000, 78, 'Ya es tierra: la costa de Nayarit. A la derecha, Bahía de Banderas y Puerto Vallarta.'],
  ['Guadalajara', 20.72, -103.30, 24000, 78, 'Guadalajara abajo. El agua grande al sur es el lago de Chapala.'],
  ['Morelia', 20.08, -101.30, 24000, 78, 'El lago de Cuitzeo y Morelia. Ya casi toca bajar.'],
  ['Empieza la bajada', 19.86, -100.62, 24000, 78],
  ['Atlacomulco', 19.62, -99.93, 16500, 78, 'El Nevado de Toluca, a la derecha. Es la cuarta montaña más alta del país.'],
  ['Valle de Toluca', 19.355, -99.53, 13800, 74],
];
export function largos(K) { const { av, radio } = K, S = () => K.S;
  return [{ id: 'r-cab', t: 'De Los Cabos al AICM', solo: 'k', ruta: 1, largo: 1, pista: null, com: '118.90', d: '690 millas en King Air. Despegas junto al mar, cruzas a 24,000 pies y llegas a la ciudad entre los cerros. Con el piloto automático son unos 12 minutos.',
    de: 'Los Cabos', origen() { const p = K.pistas().find((q) => q.ic === 'MMSD'); return K.enPista(p, 70); },
    pon() { const p0 = this.sal = K.pistas().find((p) => p.ic === 'MMSD'), a = K.enPista(p0, 70), s = S(); this.p = K.pistas().find((p) => p.ic === 'MMMX' && p.id1 === '05R'); this.com = '118.90'; K.mundo.mexico(a.e, a.n); av.pon({ n: a.n, e: a.e, rumbo: p0.rumbo }); K.T0(3300); K.aire([p0.elev, 24, 1014]); K.alza(1.1); K.viento(170, 8); K.turb(.18); s.dec = []; s.min = 9e9; s.oro = 0;
      const W = CABOS.map(([nom, la, lo, h, vel, ve]) => ({ nom, ...K.aLocal(la, lo), h: h * FT, vel, ve })); W.unshift({ nom: 'La salida', ...K.enPista(p0, p0.L + 5200), h: 2600 * FT, vel: 74 });
      W.forEach((w, i) => { const z = W[Math.min(W.length - 1, i + 1)], y = W[Math.max(0, i - 1)]; Object.assign(K.aro(w.n, w.e, w.h, Math.atan2(z.e - y.e, z.n - y.n), i > 1 ? 420 : 260), { crucero: 1, nom: w.nom, vel: w.vel, ve: w.ve }); });
      const p = this.p; for (const [d, r, v, f, nom] of [[13.5, 420, 72, 0, 'Entrada a la final'], [8, 260, 70, 0, 'Final larga'], [3.4, 170, 66, 10], [1.5, 100, 65, 20]]) { const q = K.enPista(p, -d * MN); Object.assign(K.aro(q.n, q.e, p.elev + d * MN * .0524 + 14, p.rumbo, r), { vel: v, fl: f, sube: false, fase: 'entra', nom, fin: nom ? 0 : 1 }); } },
    guia(o) { const L = K.aros(), i = L.findIndex((a) => !a.ok), k = o.ias / KT, s = S(), vk = av.A.vk; if (o.tierra) { if (s.toque) return o.gs > 8 ? 'Palanca al centro, frena suave.' : ''; return k < vk(53) ? (o.gs < 2 && av.ctl.gas < .3 ? 'Los Cabos, pista 16. Gas <em>hasta arriba</em>; el mar queda enfrente.' : `Vas a <em>${nf(k)}</em>. A ${vk(55)} jala suave.`) : '<em>Jala suave.</em>'; }
      if (i < 0 || L[i].fin) return K.guiaFinal(o, this.p); const a = L[i], d = Math.hypot(a.e - av.pos[1], a.n - av.pos[0]) / MN, dh = (a.h - o.alt) / FT, h = Math.abs(dh) < 300 ? 'Altura buena.' : dh > 0 ? `Sube a <em>${nf(Math.round(a.h / FT / 100) * 100)}</em> pies.` : `Baja a <em>${nf(Math.round(a.h / FT / 100) * 100)}</em> pies.`, u = L[L.length - 1], falta = Math.hypot(u.e - av.pos[1], u.n - av.pos[0]) / MN; return `<em>${a.nom || 'Final'}</em>, a ${nf(d)} millas. ${h}${o.agl > 300 && !K.enAP() ? ' Prende <em>AP</em> y el viaje se adelanta solo.' : d < 60 ? '' : ` Faltan ${nf(falta)} millas para el AICM.`}`; },
    cada(dt, o) { const s = S(), L = K.aros(), i = L.findIndex((a) => !a.ok), ult = i < 0 ? L[L.length - 1] : L[i - 1]; if (!o.tierra && i > 1 && i < L.length - 3) s.min = Math.min(s.min, o.agl); K.turb(o.agl > 4000 ? .10 : o.alt > 2600 && o.agl < 2500 ? .5 : .2); if (radio.abierta || o.tierra) return;
      // conforme subes al altiplano, el aire de la tabla pasa de costa a ciudad
      if (ult && ult.ve && !ult.dicho) { ult.dicho = 1; K.dice(`<b>${ult.nom}.</b> ${ult.ve}`, 8); }
      if (ult?.nom === 'Morelia' && !s.baja) { s.baja = 1; K.ap(false); radio.pregunta({ id: 'baja', de: 'PLANEA LA BAJADA', com: '', q: 'Vas a 24,000 pies y hay que cruzar a 13,000 antes de la final. ¿Con cuántas millas de anticipación bajas?', op: ['Unas 33: 3 millas por cada 1,000 pies', 'Unas 10, y bajo rápido', 'Hasta que vea la pista'], por: 'La cuenta es 3 millas por cada 1,000 pies: 11 mil pies son 33 millas. Así bajas con calma, sin pasarte de velocidad y sin quedarte alto entre los cerros.' }, (r) => { s.dec.push(r); K.luego(1, () => K.dice('Prende <em>AP</em> otra vez cuando quieras.', 5)); }); }
      if (L[i]?.nom === 'Entrada a la final' && !s.lle) { s.lle = 1; K.ap(false); this.com = '118.55'; K.dice('<b>Es tuyo.</b> Pista 05 derecha, enfrente y abajo. Santa Fe queda debajo de la final. Baja la velocidad a 125 nudos y saca el tren.', 10); } },
    extra(x) { const s = S(), b = s.dec.filter((d) => d.bien).length; if (s.dec.length) x('La bajada', b ? 'Bien planeada' : 'Son 3 millas por cada 1,000 pies', b ? 'Bien' : 'A la próxima', b ? 0 : 8, 'decisiones'); if (s.min < 9e8) x('Lo más cerca de un cerro', s.min > 280 ? 'Con margen' : 'Muy justo: quieres 1,000 pies', `${nf(s.min / FT / 10)}0 pies`, K.pun(300 - s.min, 0, 220, 14), 'cerro'); } }];
}
