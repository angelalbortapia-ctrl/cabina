// Pruebas de la lógica de aviación de Cabina. Correr: node --test tests/
const test = require('node:test');
const assert = require('node:assert/strict');
const N = require('../nucleo.js');

const T = (s) => Date.parse(s);

test('hora local de CDMX y Zulu salen del mismo instante UTC', () => {
  const ms = T('2026-12-20T23:18:00Z'); // 5:18 p.m. en CDMX (UTC-6)
  assert.equal(N.hora(ms), '5:18 p.m.');
  assert.equal(N.hora24(ms), '17:18');
  assert.equal(N.zulu(ms), '2318Z');
  assert.equal(N.hora(T('2026-12-20T14:18:00Z')), '8:18 a.m.');
});

test('marca de día: hoy no lleva marca, ayer sí, cruzando medianoche local', () => {
  const now = T('2026-12-20T14:00:00Z'); // 8:00 a.m. CDMX
  assert.equal(N.dia(T('2026-12-20T13:00:00Z'), now), '');
  assert.equal(N.dia(T('2026-12-19T23:18:00Z'), now), 'ayer');   // 5:18 p.m. del 19
  assert.equal(N.dia(T('2026-12-20T05:30:00Z'), now), 'ayer');   // 11:30 p.m. del 19 en CDMX aunque ya sea 20 en UTC
  assert.equal(N.dia(T('2026-12-21T07:00:00Z'), now), 'mañana');
  const c = N.cuando(T('2026-12-19T23:18:00Z'), { now });
  assert.equal(c.txt, '5:18 p.m. ayer');
  assert.equal(c.sub, '2318Z');
});

test('el error del MEX–ACA: el despegue de ayer no se toma como el de hoy', () => {
  const now = T('2026-12-20T14:00:00Z');
  // ayer despegó a las 5:18 p.m. (23:18Z), aterrizó; hoy reaparece ya en el aire a las 7:40 a.m. sin punto en tierra
  const serie = [
    { t: T('2026-12-19T23:10:00Z'), a: 0, gnd: true },
    { t: T('2026-12-19T23:18:00Z'), a: 7600, gnd: false },
    { t: T('2026-12-19T23:50:00Z'), a: 18000, gnd: false },
    { t: T('2026-12-20T00:20:00Z'), a: 0, gnd: true },
    { t: T('2026-12-20T13:40:00Z'), a: 17000, gnd: false },
    { t: T('2026-12-20T13:59:00Z'), a: 12000, gnd: false },
  ];
  assert.equal(N.despegue(serie, { now, elevFt: 7316, totalNm: 166 }), null);
});

test('despegue real: tierra y luego aire en el mismo tramo', () => {
  const now = T('2026-12-20T14:00:00Z');
  const serie = [
    { t: T('2026-12-20T13:20:00Z'), a: 0, gnd: true },
    { t: T('2026-12-20T13:22:00Z'), a: 7500, gnd: false },
    { t: T('2026-12-20T13:40:00Z'), a: 21000, gnd: false },
  ];
  assert.equal(N.despegue(serie, { now, elevFt: 7316, totalNm: 166 }), T('2026-12-20T13:22:00Z'));
});

test('despegue sin punto en tierra solo si empieza bajo sobre el aeropuerto', () => {
  const now = T('2026-12-20T14:00:00Z');
  const bajo = [{ t: T('2026-12-20T13:30:00Z'), a: 8800, gnd: false }, { t: T('2026-12-20T13:35:00Z'), a: 14000, gnd: false }];
  const alto = [{ t: T('2026-12-20T13:30:00Z'), a: 25000, gnd: false }, { t: T('2026-12-20T13:35:00Z'), a: 25000, gnd: false }];
  assert.equal(N.despegue(bajo, { now, elevFt: 7316 }), T('2026-12-20T13:30:00Z'));
  assert.equal(N.despegue(alto, { now, elevFt: 7316 }), null);
});

test('un vuelo que todavía está en tierra no tiene despegue', () => {
  const now = T('2026-12-20T14:00:00Z');
  assert.equal(N.despegue([{ t: now - 60000, a: 0, gnd: true }], { now }), null);
});

test('despegue de hace demasiado para la distancia se descarta', () => {
  const now = T('2026-12-20T14:00:00Z');
  const serie = [{ t: now - 6 * 3600e3, a: 0, gnd: true }];
  for (let k = 1; k <= 19; k++) serie.push({ t: now - 6 * 3600e3 + k * 18 * 60000, a: 8000 + k * 1000, gnd: false });
  assert.equal(N.despegue(serie, { now, totalNm: 166 }), null); // 166 NM no toman 6 h
  assert.ok(N.despegue(serie, { now, totalNm: 2000 }));      // 2,000 NM sí
});

test('ETA con velocidad sobre el suelo y límites', () => {
  assert.equal(Math.round(N.etaMin(100, 300)), 20);
  assert.equal(N.etaMin(100, 40), null);
  assert.equal(N.etaMin(null, 300), null);
  assert.equal(N.etaMin(9000, 61), null); // más de 20 h
});

test('revisión del vuelo: llegada antes del despegue o duración absurda', () => {
  const tko = T('2026-12-19T23:18:00Z'), llega = T('2026-12-20T14:18:00Z');
  const r = N.revisaVuelo({ tko, llega, totalNm: 166 });
  assert.equal(r.ok, false);
  assert.equal(r.tko, null);
  assert.equal(N.revisaVuelo({ tko: llega, llega: tko }).ok, false);
  assert.equal(N.revisaVuelo({ tko: T('2026-12-20T13:22:00Z'), llega: T('2026-12-20T14:05:00Z'), totalNm: 166 }).ok, true);
});

test('sanidad ADS-B: picos imposibles se quitan', () => {
  const p = N.limpia({ lat: 19.4, lon: -99.1, alt: 12000, gs: 280, vs: 21000, trk: 50 });
  assert.equal(p.vs, null);
  assert.deepEqual(p.malos, ['vs']);
  assert.equal(N.limpia({ lat: 19.4, lon: -99.1, alt: 95000 }).alt, null);
  assert.equal(N.limpia({ lat: 19.4, lon: -99.1, alt: 'g', gs: 300 }).gs, null);
  assert.equal(N.limpia({ lat: 19.4, lon: -99.1, alt: 'g', gs: 12 }).gs, 12);
  // vs que no cuadra con el cambio real de altitud
  assert.equal(N.vsCreible(6000, { t: 0, alt: 10000 }, { t: 60000, alt: 10200 }), null);
  assert.equal(N.vsCreible(1800, { t: 0, alt: 10000 }, { t: 60000, alt: 11800 }), 1800);
});

test('triángulo de viento: TAS, rumbo de nariz y componentes', () => {
  // vuela al norte a 200 kt sobre el suelo con 20 kt de frente (viento del norte)
  const a = N.triangulo(0, 200, 360, 20);
  assert.equal(Math.round(a.tas), 220);
  assert.equal(Math.round(a.frente), 20);
  assert.equal(Math.round(Math.abs(a.wca)), 0);
  // viento cruzado de la derecha: la nariz apunta a la derecha del rumbo
  const b = N.triangulo(0, 100, 90, 20);
  assert.ok(b.hdg > 0 && b.hdg < 20, String(b.hdg));
  assert.equal(Math.round(b.cruzado), 20);
});

test('IAS desde TAS: a nivel del mar casi igual, en altura menor', () => {
  assert.equal(Math.round(N.iasDeTas(200, 0)), 200);
  const ias = N.iasDeTas(450, 35000);
  assert.ok(ias > 250 && ias < 280, String(ias));
});

test('altitud densidad (fórmula de manual) en MMMX', () => {
  const d = N.densAlt(7316, 30.18, 25);
  assert.equal(d.pa, 7056);
  assert.ok(d.da > 9500 && d.da < 10500, String(d.da));
});

test('METAR: viento, visibilidad, nubes, QNH y categoría', () => {
  const m = N.parseMetar('METAR MMMX 201342Z 05008KT 7SM BKN008 OVC020 12/10 A3022 RMK 8/570');
  assert.equal(m.icao, 'MMMX');
  assert.equal(m.wdir, 50); assert.equal(m.wspd, 8);
  assert.equal(m.vis, 7);
  assert.equal(m.ceil, 800);
  assert.equal(m.cat, 'IFR');
  assert.equal(m.inhg, 30.22); assert.equal(m.hpa, 1023);
  const c = N.parseMetar('MMUN 201400Z 09012G22KT CAVOK 28/22 Q1015');
  assert.equal(c.cavok, true); assert.equal(c.wgst, 22); assert.equal(c.cat, 'VFR'); assert.equal(c.hpa, 1015);
  const l = N.parseMetar('MMTO 201345Z 00000KT 0400 FG VV001 06/06 A3025');
  assert.equal(l.cat, 'LIFR'); assert.equal(l.wspd, 0); assert.ok(l.wx[0].startsWith('Niebla'));
});

test('METAR corregido, sin reporte y sin viento medido', () => {
  const c = N.parseMetar('METAR COR MMUN 211450Z 09012KT 3SM BR BKN008 24/23 A2998');
  assert.equal(c.icao, 'MMUN'); assert.equal(c.wspd, 12); assert.equal(c.vis, 3); assert.equal(c.cat, 'IFR');
  const n = N.parseMetar('METAR MMAA 211450Z NIL');
  assert.equal(n.nil, true); assert.equal(n.cat, '—');
  const v = N.parseMetar('MMMX 211450Z /////KT 2SM BR SCT030 05/05 A3035');
  assert.equal(v.wspd, undefined); assert.equal(v.vis, 2); assert.equal(v.cat, 'IFR');
});

test('la tendencia del METAR no cuenta como el tiempo de ahora', () => {
  const m = N.parseMetar('KSAT 211451Z 15010KT 10SM SCT040 22/15 A3001 TEMPO 2118/2122 1SM TSRA BKN010CB RMK AO2');
  assert.equal(m.cat, 'VFR'); assert.equal(m.wx.length, 0); assert.equal(m.ceil, null);
  assert.ok(m.trend.startsWith('TEMPO')); assert.equal(m.rmk, 'AO2');
});

test('fenómenos en español que se entienden', () => {
  const w = (x) => N.parseMetar(`MMTO 211450Z 00000KT 1/4SM ${x} VV001 M00/M01 A3041`).wx[0];
  assert.equal(w('MIFG'), 'Niebla baja'); assert.equal(w('BCFG'), 'Niebla en bancos'); assert.equal(w('VCSH'), 'Chubascos en las cercanías');
  assert.equal(w('-FZRA'), 'Lluvia engelante ligera'); assert.equal(w('+TSRA'), 'Tormenta con lluvia fuerte'); assert.equal(w('-SHRA'), 'Chubascos de lluvia ligera');
  assert.equal(w('VCTS'), 'Tormenta en las cercanías'); assert.equal(w('BLDU'), 'Polvo levantado por el viento');
  assert.ok(Object.is(N.parseMetar('MMTO 211450Z 00000KT 10SM SKC M00/M01 A3041').temp, 0));
});

test('cambio de categoría VFR a IFR', () => {
  assert.equal(N.cambioCat('VFR', 'IFR'), 'peor');
  assert.equal(N.cambioCat('LIFR', 'MVFR'), 'mejor');
  assert.equal(N.cambioCat('VFR', 'VFR'), null);
});

test('hora del METAR cruzando fin de mes', () => {
  const now = T('2027-01-01T00:30:00Z');
  assert.equal(N.metarMs('312345Z', now), T('2026-12-31T23:45:00Z'));
  assert.equal(N.metarMs('010010Z', now), T('2027-01-01T00:10:00Z'));
});

const MMMX = { i: 'MMMX', la: 19.43582, lo: -99.07033, e: 7316, w: [['05L', '23R', 12966, 148, 'ASP', 1, 19.4276, -99.0905, 19.4457, -99.0582, 59.4], ['05R', '23L', 12795, 148, 'ASP', 1, 19.427, -99.0858, 19.4449, -99.0539, 59.4]] };

test('pista por viento en MMMX', () => {
  assert.equal(N.flujo(N.pistaPorViento(MMMX, 50, 10).rw), '05');
  assert.equal(N.flujo(N.pistaPorViento(MMMX, 230, 10).rw), '23');
  assert.equal(N.pistaPorViento(MMMX, 'VRB', 3).calma, true);
});

test('aproximación: un avión en final a 05L se detecta, uno cruzando no', () => {
  // 5 NM antes de la cabecera 05L, sobre la prolongación, a unos 1,600 ft sobre el aeropuerto
  const fin = { lat: 19.4276 - 5 / 60 * Math.cos(59.4 * Math.PI / 180), lon: -99.0905 - 5 / 60 * Math.sin(59.4 * Math.PI / 180) / Math.cos(19.43 * Math.PI / 180), alt: 7316 + 1640, gs: 140, trk: 59, vs: -700 };
  const r = N.aproximacion(fin, [MMMX]);
  assert.ok(r, 'debe detectar final');
  assert.equal(N.flujo(r.rwy), '05');
  assert.ok(Math.abs(r.diff) < 200, String(r.diff));
  const cruce = Object.assign({}, fin, { trk: 150 });
  assert.equal(N.aproximacion(cruce, [MMMX]), null);
  const subiendo = Object.assign({}, fin, { vs: 1500 });
  assert.equal(N.aproximacion(subiendo, [MMMX]), null);
});

test('NOTAM: se quedan pistas, ayudas y cierres; plataformas no', () => {
  assert.equal(N.notamClase('Q) MMFR/QMRLC/IV/NBO/A/000/999 E) RWY 05L/23R CLSD'), 'pista');
  assert.equal(N.notamClase('E) ILS RWY 05R U/S'), 'pista');
  assert.equal(N.notamClase('Q) MMFR/QICAS/I/NBO/A E) LOC 05R U/S'), 'ayuda');
  assert.equal(N.notamClase('E) VOR MEX OUT OF SERVICE'), 'ayuda');
  assert.equal(N.notamClase('E) ACFT STANDS 01 AND 20 CENTRAL APN CLSD'), null);
  assert.equal(N.notamClase('E) AD CLSD DUE TO VOLCANIC ASH'), 'cierre');
  const f = N.notamFiltra([{ txt: 'E) APN 3 CLSD' }, { txt: 'E) VOR MEX U/S' }, { txt: 'E) AD CLSD' }]);
  assert.deepEqual(f.map((x) => x.clase), ['cierre', 'ayuda']);
});

test('mirar al cielo: rumbo, elevación y paso más cercano', () => {
  const casa = { lat: 19.40, lon: -99.15, elevFt: 7400 };
  // avión 10 NM al este, volando al oeste hacia la casa a 240 kt, 10,000 ft sobre el suelo
  const p = { lat: 19.40, lon: -99.15 + 10 / 60 / Math.cos(19.4 * Math.PI / 180), alt: 17400, gs: 240, trk: 270 };
  const m = N.mirar(casa, p);
  assert.equal(m.punto, 'E');
  assert.ok(m.el > 8 && m.el < 10, String(m.el));
  assert.ok(m.cpa && Math.abs(m.cpa.min - 2.5) < 0.1, JSON.stringify(m.cpa));
  assert.ok(m.cpa.nm < 0.2);
  const alejandose = N.mirar(casa, Object.assign({}, p, { trk: 90 }));
  assert.equal(alejandose.cpa, null);
});

test('edad del dato: fresco, viejo y caducado por tipo', () => {
  assert.equal(N.frescura(4, 'adsb'), 'ok');
  assert.equal(N.frescura(40, 'adsb'), 'viejo');
  assert.equal(N.frescura(300, 'adsb'), 'caduco');
  assert.equal(N.frescura(18 * 60, 'metar'), 'ok');
  assert.equal(N.frescura(100 * 60, 'metar'), 'viejo');
  assert.equal(N.frescura(4 * 3600, 'metar'), 'caduco');
  assert.equal(N.edadTxt(4), 'hace 4 s');
  assert.equal(N.edadTxt(18 * 60), 'hace 18 min');
});

test('alertas: squawk de emergencia y tipos raros', () => {
  assert.equal(N.alertasDe({ sq: '7700', t: 'B738' })[0].k, 'sq7700');
  assert.equal(N.alertasDe({ sq: '1200', t: 'A388' })[0].k, 'raro');
  assert.equal(N.alertasDe({ sq: '1200', t: 'B738' }).length, 0);
});

const MEX = { la: 19.436, lo: -99.072 }, ACA = { la: 16.757, lo: -99.753 }, CUN = { la: 21.036, lo: -86.877 };
test('ruta: un número de vuelo reciclado que no cuadra con la posición se rechaza', () => {
  // dice MEX–ACA pero va sobre Monterrey hacia el norte
  const p = { lat: 25.7, lon: -100.3, alt: 35000, gs: 450, trk: 0 };
  assert.equal(N.rutaCreible(p, MEX, ACA).ok, false);
  // a mitad de camino MEX–CUN
  const q = { lat: 20.3, lon: -93, alt: 37000, gs: 460, trk: 80 };
  assert.equal(N.rutaCreible(q, MEX, CUN).ok, true);
  // saliendo de MEX, aunque vire para otro lado, todavía no se juzga
  assert.equal(N.rutaCreible({ lat: 19.5, lon: -99.0, alt: 9000, gs: 200, trk: 20 }, MEX, ACA).ok, true);
});
test('gran círculo: puntos según distancia y corte limpio en el antimeridiano', () => {
  const corto = N.circuloMaximo(MEX.la, MEX.lo, 19.337, -99.566); // MEX–TLC
  assert.equal(corto.length, 1); assert.equal(corto[0].length, 17);
  const asia = N.circuloMaximo(MEX.la, MEX.lo, 35.55, 139.78); // MEX–HND
  assert.equal(asia.length, 2);
  for (const seg of asia) for (let i = 1; i < seg.length; i++) assert.ok(Math.abs(seg[i][0] - seg[i - 1][0]) < 180);
  assert.equal(Math.abs(asia[0][asia[0].length - 1][0]), 180);
});
test('inicio de descenso (TOD): 3 NM por mil pies más viento de cola', () => {
  assert.equal(N.tod(36000, 16), 107.952);
  assert.equal(N.tod(36000, 16, 30), 110.952);
  assert.equal(N.tod(9000, 7316), 0);
});
test('ETA de tres tramos: recién despegado no da horas absurdas', () => {
  // saliendo de MEX a ACA subiendo a 180 kt sobre el suelo con 150 NM por delante
  const m = N.eta3({ alt: 11000, gs: 180, vs: 2500 }, 150, 16);
  assert.ok(m > 25 && m < 45, String(m));
  // en crucero a 450 kt con 300 NM
  const c = N.eta3({ alt: 36000, gs: 450, vs: 0 }, 300, 16);
  assert.ok(c > 40 && c < 55, String(c));
  assert.equal(N.eta3({ alt: 'g', gs: 10 }, 100), null);
});
test('Douglas–Peucker: quita puntos en línea recta y conserva el viraje', () => {
  const pts = []; for (let i = 0; i <= 50; i++) pts.push([-99 + i * 0.01, 19]); pts.push([-98.5, 19.2]);
  const s2 = N.simplifica(pts, 0.1);
  assert.equal(s2.length, 3);
});
test('desvío o espera: solo si es sostenido más de 3 minutos', () => {
  const now = 1e12, m = (k, dev, trk) => ({ t: now - k * 60000, dev, trk, cerca: false });
  assert.equal(N.desvio([m(2, 50, 90), m(1, 50, 90), m(0, 50, 90)], now), null);
  assert.equal(N.desvio([m(5, 50, 90), m(3, 55, 95), m(1, 60, 100), m(0, 50, 90)], now).tipo, 'desvio');
  assert.equal(N.desvio([m(5, 50, 0), m(4, 120, 180), m(3, 60, 0), m(2, 130, 180), m(1, 60, 0), m(0, 120, 180)], now).tipo, 'espera');
});

test('fase del vuelo', () => {
  assert.equal(N.fase({ alt: 'g', gs: 10 }).k, 'tierra');
  assert.equal(N.fase({ alt: 8500, vs: 1800, gs: 160 }, { elevFt: 7316 }).k, 'despegue');
  assert.equal(N.fase({ alt: 24000, vs: 1500, gs: 380 }).k, 'sube');
  assert.equal(N.fase({ alt: 36000, vs: 0, gs: 460 }).txt, 'En crucero');
  assert.equal(N.fase({ alt: 9800, vs: -900, gs: 170 }, { elevFt: 7316, faltaNm: 12 }).k, 'aproximacion');
  assert.equal(N.fase({ alt: 30000, vs: -1500, gs: 430 }, { faltaNm: 120 }).ph, 'baja');
});

test('cono de final de la 05L de MMMX apunta al suroeste y mide 10 NM', () => {
  const c = { la: 19.4269, lo: -99.0895, hdg: 59.4 };
  const k = N.conoFinal(c, 10, 3);
  const fin = k.eje[1];
  assert.ok(fin[1] < c.la && fin[0] < c.lo);
  assert.ok(Math.abs(N.distNm(c.la, c.lo, fin[1], fin[0]) - 10) < 0.01);
  assert.ok(Math.abs(N.bearing(c.la, c.lo, fin[1], fin[0]) - 239.4) < 0.1);
});

test('restaurar un respaldo viejo suma y no borra lo nuevo', () => {
  const v = (id, t) => ({ id, t, hex: 'a' + id });
  const j = N.juntaBitacora([v('n2', 50), v('n1', 40), v('v1', 10)], [v('v1', 10), v('v0', 5), null, { id: 'x' }]);
  assert.deepEqual(j.map((x) => x.id), ['n2', 'n1', 'v1', 'v0']);
  assert.deepEqual(N.juntaBitacora([], 'roto'), []);
  const e = N.juntaEscuela({ read: { a: 1 }, exams: [{ t: 2, p: 90 }], days: ['2026-12-21'], icao: 'MMUN' }, { read: { b: 1 }, exams: [{ t: 1, p: 60 }, { t: 2, p: 90 }], days: ['2026-12-20', '2026-12-21'], icao: 'MMMX' });
  assert.deepEqual(e.read, { b: 1, a: 1 }); assert.equal(e.exams.length, 2); assert.deepEqual(e.days, ['2026-12-20', '2026-12-21']); assert.equal(e.icao, 'MMUN');
});
