// Cabina: lógica de aviación sin pantalla. Todo lo que calcula horas, valida datos,
// decodifica el METAR o resuelve viento y pistas vive aquí, para poder probarlo
// con `node --test tests/` sin abrir el navegador.
// Regla de tiempos: adentro todo es UTC en milisegundos (epoch). Solo se formatea al final.
(function (root) {
'use strict';
const TZ = 'America/Mexico_City';
const rad = (d) => d * Math.PI / 180, deg = (r) => r * 180 / Math.PI;
const norm360 = (h) => ((h % 360) + 360) % 360;
const adiff = (a, b) => { const d = norm360(a - b); return d > 180 ? d - 360 : d; };
function distNm(a, b, c, d) { const p1 = rad(a), p2 = rad(c), dp = rad(c - a), dl = rad(d - b); const h = Math.sin(dp / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) ** 2; return 3440.065 * 2 * Math.asin(Math.min(1, Math.sqrt(h))); }
function bearing(a, b, c, d) { const y = Math.sin(rad(d - b)) * Math.cos(rad(c)); const x = Math.cos(rad(a)) * Math.sin(rad(c)) - Math.sin(rad(a)) * Math.cos(rad(c)) * Math.cos(rad(d - b)); return norm360(deg(Math.atan2(y, x))); }

// ---------------- horas ----------------
const DTF = {};
const dtf = (tz, o) => { const k = tz + JSON.stringify(o); return DTF[k] || (DTF[k] = new Intl.DateTimeFormat('es-MX', Object.assign({ timeZone: tz }, o))); };
const okMs = (ms) => typeof ms === 'number' && isFinite(ms) && ms > 946684800000 && ms < 4102444800000; // 2000 a 2100
// "5:18 p.m." en la hora de CDMX (o la zona que se pida)
function hora(ms, tz = TZ) {
  if (!okMs(ms)) return '—';
  return dtf(tz, { hour: 'numeric', minute: '2-digit', hour12: true }).format(ms).replace(/\s+/g, ' ').replace(/a\.?\s?m\.?/i, 'a.m.').replace(/p\.?\s?m\.?/i, 'p.m.');
}
// "17:18" en 24 h
function hora24(ms, tz = TZ) {
  if (!okMs(ms)) return '—';
  const p = dtf(tz, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(ms);
  const g = (t) => (p.find((x) => x.type === t) || {}).value || '00';
  return `${g('hour').padStart(2, '0')}:${g('minute')}`;
}
// "23:18Z"
function zulu(ms) {
  if (!okMs(ms)) return '—';
  const d = new Date(ms);
  return String(d.getUTCHours()).padStart(2, '0') + String(d.getUTCMinutes()).padStart(2, '0') + 'Z';
}
// número de día local (para comparar "hoy" contra "ayer" sin depender de la zona del teléfono)
function diaN(ms, tz = TZ) {
  const p = dtf(tz, { year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(ms);
  const g = (t) => +(p.find((x) => x.type === t) || {}).value;
  return Math.round(Date.UTC(g('year'), g('month') - 1, g('day')) / 864e5);
}
// '' si es hoy, 'ayer', 'mañana' o '14 dic'
function dia(ms, now = Date.now(), tz = TZ) {
  if (!okMs(ms)) return '';
  const d = diaN(ms, tz) - diaN(now, tz);
  if (d === 0) return '';
  if (d === -1) return 'ayer';
  if (d === 1) return 'mañana';
  return dtf(tz, { day: 'numeric', month: 'short' }).format(ms).replace('.', '');
}
// La forma que usa toda la app: hora local, marca de día si no es hoy y la hora Zulu.
// modo: 'local' | 'zulu' | 'ambas'
function cuando(ms, o = {}) {
  const now = o.now ?? Date.now(), modo = o.modo || 'ambas', tz = o.tz || TZ;
  if (!okMs(ms)) return { txt: '—', l: '—', z: '—', d: '' };
  const l = o.h24 ? hora24(ms, tz) : hora(ms, tz), z = zulu(ms), d = dia(ms, now, tz);
  const main = modo === 'zulu' ? z : l;
  const txt = main + (d ? ' ' + d : '');
  return { txt, l, z, d, sub: modo === 'ambas' ? z : '' };
}
// duración "1 h 05 min" / "42 min"
function duracion(min) {
  if (min == null || !isFinite(min) || min < 0) return '—';
  const m = Math.round(min);
  return m >= 60 ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')} min` : `${m} min`;
}

// ---------------- edad del dato ----------------
// límites en segundos: [hasta aquí está fresco, hasta aquí está viejo; después caducó]
const LIM = {
  adsb: [15, 60],          // posición de un avión
  metar: [75 * 60, 150 * 60], // un METAR sale cada hora
  taf: [7 * 3600, 13 * 3600],
  viento: [3 * 3600, 7 * 3600], // modelo de Open-Meteo
  notam: [30 * 60, 6 * 3600],
  radar: [12, 45],         // la última lectura de la red ADS-B
  lluvia: [15 * 60, 40 * 60],
  sigmet: [15 * 60, 60 * 60],
};
function frescura(edadS, tipo) {
  if (edadS == null || !isFinite(edadS)) return 'sin';
  const l = LIM[tipo] || [60, 600];
  return edadS <= l[0] ? 'ok' : edadS <= l[1] ? 'viejo' : 'caduco';
}
function edadTxt(edadS) {
  if (edadS == null || !isFinite(edadS)) return 'sin dato';
  const s = Math.max(0, Math.round(edadS));
  if (s < 60) return `hace ${s} s`;
  const m = Math.round(s / 60);
  if (m < 60) return `hace ${m} min`;
  const h = Math.floor(m / 60), r = m % 60;
  if (h < 24) return r && h < 6 ? `hace ${h} h ${String(r).padStart(2, '0')}` : `hace ${h} h`;
  return `hace ${Math.round(h / 24)} d`;
}

// ---------------- sanidad de los datos ADS-B ----------------
// Devuelve el avión con los campos imposibles en null y una lista de lo que se quitó.
function limpia(p) {
  const out = Object.assign({}, p), malos = [];
  const bad = (k) => { if (out[k] != null) malos.push(k); out[k] = null; };
  if (!(typeof out.lat === 'number' && Math.abs(out.lat) <= 90)) bad('lat');
  if (!(typeof out.lon === 'number' && Math.abs(out.lon) <= 180)) bad('lon');
  if (out.alt !== 'g' && out.alt != null && !(out.alt >= -1500 && out.alt <= 60000)) bad('alt');
  if (out.gs != null && !(out.gs >= 0 && out.gs <= (out.alt === 'g' ? 120 : 760))) bad('gs');
  if (out.vs != null && !(Math.abs(out.vs) <= 8000)) bad('vs');
  if (out.trk != null && !(out.trk >= 0 && out.trk <= 360)) bad('trk');
  if (out.ias != null && !(out.ias > 0 && out.ias <= 450)) bad('ias');
  if (out.mach != null && !(out.mach > 0 && out.mach <= 0.99)) bad('mach');
  out.malos = malos;
  return out;
}
// Un pico de velocidad vertical que no cuadra con lo que cambió la altitud entre dos lecturas.
function vsCreible(vs, prev, cur) {
  if (vs == null) return null;
  if (Math.abs(vs) > 8000) return null;
  if (prev && cur && typeof prev.alt === 'number' && typeof cur.alt === 'number' && cur.t - prev.t >= 8000) {
    const real = (cur.alt - prev.alt) / ((cur.t - prev.t) / 60000);
    if (Math.abs(vs) > 3000 && Math.abs(vs - real) > 2500) return null;
  }
  return vs;
}

// ---------------- despegue, llegada y duración ----------------
// serie: [{t (ms), a (ft o 0), gnd (bool)}] ordenada por tiempo, de varias fuentes.
// Corta en tramos por tierra o por huecos largos y solo mira el tramo actual,
// para no tomar el despegue de ayer de un avión que hoy vuelve a volar.
function tramoActual(serie, o = {}) {
  const gap = (o.huecoMin ?? 25) * 60000;
  const s = (serie || []).filter((x) => x && okMs(x.t)).sort((a, b) => a.t - b.t);
  if (!s.length) return { pts: [], previo: null };
  let ini = 0, previo = null;
  for (let i = 1; i < s.length; i++) {
    if (s[i].t - s[i - 1].t > gap) { ini = i; previo = { tipo: 'hueco', t: s[i - 1].t }; }
    else if (s[i - 1].gnd && !s[i].gnd) { ini = i; previo = { tipo: 'tierra', t: s[i - 1].t }; }
  }
  return { pts: s.slice(ini), previo };
}
function despegue(serie, o = {}) {
  const now = o.now ?? Date.now();
  const elev = o.elevFt ?? null;
  const { pts, previo } = tramoActual(serie, o);
  if (!pts.length || pts[pts.length - 1].gnd) return null;
  const p0 = pts[0];
  let t = null;
  if (previo && previo.tipo === 'tierra') t = p0.t;
  else {
    // sin un punto en tierra: solo vale si el tramo empieza bajo (recién despegado)
    const bajo = elev != null ? p0.a - elev < 2500 : p0.a < 3000;
    if (bajo) t = p0.t;
  }
  if (t == null) return null;
  if (t > now + 60000) return null;
  const h = (now - t) / 3600e3;
  if (h > (o.maxH ?? 18)) return null;
  // si sabemos la distancia de la ruta, un vuelo no puede llevar más tiempo que el razonable
  if (o.totalNm) { const lim = o.totalNm / 120 + 1.5; if (h > lim) return null; }
  return t;
}
// minutos a destino con lo que falta y la velocidad sobre el suelo
function etaMin(faltaNm, gs) {
  if (faltaNm == null || !isFinite(faltaNm) || faltaNm < 0) return null;
  if (!gs || gs < 60) return null;
  const m = faltaNm / gs * 60;
  return m > 20 * 60 ? null : m;
}
// Revisa que salida y llegada tengan sentido para la ruta. Nunca imprime algo absurdo.
function revisaVuelo({ tko, llega, totalNm }) {
  const r = { tko, llega, ok: true, por: [] };
  if (tko != null && llega != null) {
    if (llega <= tko) { r.ok = false; r.por.push('llega antes de despegar'); }
    const min = (llega - tko) / 60000;
    if (totalNm) {
      const max = totalNm / 110 * 60 + 75; // muy lento + esperas
      const minimo = totalNm / 560 * 60;  // más rápido que esto no vuela nada comercial
      if (min > max) { r.ok = false; r.por.push(`duración de ${Math.round(min)} min para ${Math.round(totalNm)} NM`); }
      if (min < minimo - 5) { r.ok = false; r.por.push('demasiado rápido para la distancia'); }
    }
    if (min > 20 * 60) { r.ok = false; r.por.push('más de 20 h'); }
  }
  if (!r.ok) r.tko = null; // el despegue es lo que suele venir mal (tramo viejo)
  return r;
}

// ---------------- viento ----------------
// wdir: de dónde viene el viento (grados verdaderos). Devuelve TAS, rumbo de nariz y componentes.
function triangulo(trk, gs, wdir, wspd) {
  if ([trk, gs, wdir, wspd].some((v) => v == null || !isFinite(v))) return null;
  const tw = rad(wdir + 180); // hacia dónde sopla
  const wx = wspd * Math.sin(tw), wy = wspd * Math.cos(tw);
  const gx = gs * Math.sin(rad(trk)), gy = gs * Math.cos(rad(trk));
  const ax = gx - wx, ay = gy - wy;
  const tas = Math.hypot(ax, ay);
  const hdg = norm360(deg(Math.atan2(ax, ay)));
  const rel = rad(wdir - trk);
  return { tas, hdg, wca: adiff(hdg, trk), frente: wspd * Math.cos(rel), cruzado: wspd * Math.sin(rel) };
}
// componentes sobre una pista (rumbo de la cabecera)
function compPista(wdir, wspd, hdg) {
  const d = rad(wdir - hdg);
  return { frente: wspd * Math.cos(d), cruzado: wspd * Math.sin(d) };
}
// presión relativa en atmósfera estándar
const sigmaP = (ft) => ft <= 36089 ? (1 - 6.8756e-6 * ft) ** 5.2559 : 0.22336 * Math.exp(-4.806e-5 * (ft - 36089));
const isaC = (ft) => ft <= 36089 ? 15 - 1.98 * ft / 1000 : -56.5;
// velocidad indicada aproximada a partir de la verdadera (sin compresibilidad: bien hasta ~Mach 0.5, aceptable arriba)
function iasDeTas(tas, ft, tempC) {
  if (tas == null || ft == null) return null;
  const T = (tempC ?? isaC(ft)) + 273.15;
  const sigma = sigmaP(Math.max(0, ft)) * 288.15 / T;
  return tas * Math.sqrt(sigma);
}
// altitud presión y densidad (fórmulas de manual)
function densAlt(elev, inhg, T) {
  if (elev == null || inhg == null || T == null) return null;
  const pa = elev + (29.92 - inhg) * 1000, isa = 15 - 2 * pa / 1000, da = pa + 120 * (T - isa);
  return { pa: Math.round(pa), isa: +isa.toFixed(1), da: Math.round(da) };
}

// ---------------- METAR ----------------
// el descriptor va después del fenómeno («niebla en bancos», «lluvia engelante»), salvo chubascos y tormenta
const WX = { MI: 'baja', BC: 'en bancos', PR: 'parcial', DR: 'levantado', BL: 'soplado', SH: 'chubascos', TS: 'tormenta', FZ: 'engelante', DZ: 'llovizna', RA: 'lluvia', SN: 'nieve', SG: 'cinarra', IC: 'cristales de hielo', PL: 'hielo granulado', GR: 'granizo', GS: 'granizo pequeño', UP: 'precipitación desconocida', BR: 'neblina', FG: 'niebla', FU: 'humo', VA: 'ceniza volcánica', DU: 'polvo', SA: 'arena', HZ: 'calima', PY: 'rocío', PO: 'remolinos de polvo', SQ: 'turbonada', FC: 'nube embudo', SS: 'tormenta de arena', DS: 'tormenta de polvo' };
function wxTxt(sig, desc, fen) {
  const cs = (fen.match(/../g) || []), n = cs.map((c) => WX[c] || c).join(' y '), d = WX[desc] || '';
  // baja y levantado concuerdan con el fenómeno
  const fem = /^(FG|VA|SA|SN|HZ|BR)$/.test(cs[0] || ''), adj = desc === 'DR' ? (fem ? 'levantada a baja altura' : 'levantado a baja altura') : desc === 'BL' ? (fem ? 'levantada por el viento' : 'levantado por el viento') : desc === 'MI' ? (fem ? 'baja' : 'bajo') : d;
  let s = desc === 'TS' ? 'tormenta' + (n ? ' con ' + n : '') : desc === 'SH' ? 'chubascos' + (n ? ' de ' + n : '') : [n, adj].filter(Boolean).join(' ');
  if (sig === '-') s += ' ligera'; if (sig === '+') s += ' fuerte'; if (sig === 'VC') s += ' en las cercanías';
  return s.charAt(0).toUpperCase() + s.slice(1);
}
function frac(s) { if (s.includes('/')) { const [a, b] = s.split('/'); return +a / +b; } return +s; }
function parseMetar(raw) {
  const t = String(raw || '').trim().replace(/\s+/g, ' ').replace(/=$/, '').split(' ');
  const m = { raw: String(raw || '').trim(), clouds: [], wx: [], wxr: [] };
  let i = 0, w;
  while (/^(METAR|SPECI|COR|AMD)$/.test(t[i])) i++;
  m.icao = t[i++];
  if (/^\d{6}Z$/.test(t[i])) m.time = t[i++];
  while (/^(AUTO|COR|NIL)$/.test(t[i])) { if (t[i] === 'NIL') m.nil = true; i++; }
  if (t[i] && (w = t[i].match(/^(\d{3}|VRB)(\d{2,3})(?:G(\d{2,3}))?(KT|MPS)$/))) { m.wdir = w[1] === 'VRB' ? 'VRB' : +w[1]; m.wspd = +w[2]; m.wgst = w[3] ? +w[3] : null; if (w[4] === 'MPS') { m.wspd = Math.round(m.wspd * 1.944); if (m.wgst) m.wgst = Math.round(m.wgst * 1.944); } i++; }
  else if (/^\/{3,5}(G\/\/)?(KT|MPS)$/.test(t[i] || '')) i++; // la estación no midió el viento
  if (t[i] && (w = t[i].match(/^(\d{3})V(\d{3})$/))) { m.wvar = [+w[1], +w[2]]; i++; }
  if (t[i] === 'CAVOK') { m.cavok = true; m.vis = 6.2; i++; }
  else if (t[i] && /^\d$/.test(t[i]) && /^\d\/\d+SM$/.test(t[i + 1] || '')) { m.vis = +t[i] + frac(t[i + 1].replace('SM', '')); i += 2; }
  else if (t[i] && (w = t[i].match(/^(P|M)?(\d+(?:\/\d+)?)SM$/))) { m.vis = frac(w[2]); m.visPlus = w[1] === 'P'; i++; }
  else if (t[i] && /^\d{4}(NDV)?$/.test(t[i])) { const v = +t[i].slice(0, 4); m.vis = v >= 9999 ? 6.2 : v / 1609.34; m.visM = v; i++; }
  else if (/^\/{2,4}(SM)?$/.test(t[i] || '')) i++;
  while (t[i] && /^R\d{2}/.test(t[i])) i++;
  for (; i < t.length; i++) {
    const x = t[i];
    if (x === 'RMK') { m.rmk = t.slice(i + 1).join(' '); break; }
    // de aquí en adelante es pronóstico de las próximas 2 horas, no lo que hay ahora
    if (/^(TEMPO|BECMG|NOSIG|INTER|PROB\d\d)$/.test(x)) { const k = t.indexOf('RMK', i); m.trend = t.slice(i, k < 0 ? undefined : k).join(' '); if (k > 0) m.rmk = t.slice(k + 1).join(' '); break; }
    if ((w = x.match(/^(FEW|SCT|BKN|OVC|VV)(\d{3}|\/\/\/)(CB|TCU)?$/))) { m.clouds.push({ c: w[1], b: w[2] === '///' ? null : +w[2] * 100, t: w[3] || '' }); continue; }
    if (/^(SKC|CLR|NSC|NCD)$/.test(x)) { m.clear = true; continue; }
    if ((w = x.match(/^(M?\d{2})\/(M?\d{2})?$/))) { m.temp = +w[1].replace('M', '-') || 0; if (w[2]) m.dew = +w[2].replace('M', '-') || 0; continue; }
    if ((w = x.match(/^A(\d{4})$/))) { m.inhg = +w[1] / 100; m.hpa = Math.round(m.inhg * 33.8639); continue; }
    if ((w = x.match(/^Q(\d{4})$/))) { m.hpa = +w[1]; m.inhg = +(m.hpa / 33.8639).toFixed(2); continue; }
    if ((w = x.match(/^(\+|-|VC)?((?:MI|BC|PR|DR|BL|SH|TS|FZ)?)((?:DZ|RA|SN|SG|IC|PL|GR|GS|UP|BR|FG|FU|VA|DU|SA|HZ|PY|PO|SQ|FC|SS|DS)*)$/)) && (w[2] || w[3])) {
      m.wx.push(wxTxt(w[1], w[2], w[3])); m.wxr.push(x); continue;
    }
  }
  const ceil = m.clouds.filter((c) => /BKN|OVC|VV/.test(c.c) && c.b != null).map((c) => c.b);
  m.ceil = ceil.length ? Math.min(...ceil) : null;
  // sin visibilidad ni nubes no hay con qué clasificar: antes salía VFR
  m.cat = m.vis == null && !m.clouds.length && !m.clear ? '—' : categoria(m.ceil, m.vis);
  return m;
}
function categoria(ceil, vis) {
  const v = vis ?? 10, c = ceil ?? 99999;
  return c < 500 || v < 1 ? 'LIFR' : c < 1000 || v < 3 ? 'IFR' : c <= 3000 || v <= 5 ? 'MVFR' : 'VFR';
}
const CAT_N = { VFR: 0, MVFR: 1, IFR: 2, LIFR: 3 };
// 'peor' | 'mejor' | null
function cambioCat(antes, ahora) {
  if (CAT_N[antes] == null || CAT_N[ahora] == null) return null;
  if (!(antes in CAT_N) || !(ahora in CAT_N) || antes === ahora) return null;
  return CAT_N[ahora] > CAT_N[antes] ? 'peor' : 'mejor';
}
// hora del METAR (grupo ddhhmmZ) como epoch, cerca de "now"
function metarMs(time, now = Date.now()) {
  const w = String(time || '').match(/^(\d{2})(\d{2})(\d{2})Z$/); if (!w) return null;
  const d = new Date(now);
  let x = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), +w[1], +w[2], +w[3]);
  if (x > now + 864e5) x = Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - 1, +w[1], +w[2], +w[3]);
  if (x < now - 25 * 864e5) x = Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, +w[1], +w[2], +w[3]);
  return x;
}

// ---------------- pistas ----------------
// apt con el formato de aeropuertos.js: w = [le, he, largo, ancho, sup, luz, leLat, leLon, heLat, heLon, leHdg, ...]
function cabeceras(a) {
  const out = [];
  for (const w of a.w || []) {
    if (w[6] == null || w[8] == null) continue;
    const h0 = w[10] != null ? w[10] : bearing(w[6], w[7], w[8], w[9]);
    out.push({ rw: w[0], la: w[6], lo: w[7], hdg: norm360(h0), largo: w[2] || 0 });
    out.push({ rw: w[1], la: w[8], lo: w[9], hdg: norm360(h0 + 180), largo: w[2] || 0 });
  }
  return out;
}
// pista con más viento de frente; calma si el viento es flojo
function pistaPorViento(a, wdir, wspd) {
  const cs = cabeceras(a);
  if (!cs.length) return null;
  if (wdir === 'VRB' || wdir == null || (wspd || 0) < 3) return { calma: true };
  let best = null;
  for (const c of cs) {
    const k = compPista(wdir, wspd, c.hdg);
    if (!best || k.frente > best.frente + 0.5 || (Math.abs(k.frente - best.frente) <= 0.5 && c.largo > best.largo)) best = { rw: c.rw, frente: k.frente, cruzado: Math.abs(k.cruzado), largo: c.largo };
  }
  return best;
}
// ¿va en final a alguna pista? Devuelve la mejor coincidencia con su desvío sobre una senda de 3°.
function aproximacion(p, apts, o = {}) {
  if (!p || p.alt === 'g' || p.alt == null || !p.gs || p.gs < 60) return null;
  if (p.vs != null && p.vs > 400) return null;
  let best = null;
  for (const a of apts || []) {
    if (Math.abs(a.la - p.lat) > 0.35 || Math.abs(a.lo - p.lon) > 0.4) continue;
    for (const c of cabeceras(a)) {
      const d = distNm(c.la, c.lo, p.lat, p.lon); if (d > (o.maxNm ?? 15) || d < 0.15) continue;
      const dev = adiff(bearing(c.la, c.lo, p.lat, p.lon), (c.hdg + 180) % 360);
      if (Math.abs(dev) > 9) continue;
      const tk = Math.abs(adiff(p.trk || 0, c.hdg)); if (tk > 40) continue;
      const elev = a.e ?? 0;
      const alt = p.altg != null ? p.altg - 25 : p.alt;
      const h = alt - elev; if (h > 6000 || h < -300) continue;
      const dft = d * 6076.12;
      const ideal = 50 + dft * Math.tan(rad(3));
      const gsDeg = deg(Math.atan2(h - 50, dft)) - 3;
      const sc = Math.abs(dev) + tk / 6;
      if (!best || sc < best.sc) best = { sc, a, rwy: c.rw, hdg: c.hdg, d, loc: -dev, gs: gsDeg, h, ideal, diff: h - ideal, baro: p.altg == null };
    }
  }
  return best;
}
// pistas en uso detectadas por los aviones en final (las que tienen al menos `min` aviones)
function pistasActivas(planes, apt, min = 1) {
  const n = {};
  for (const p of planes) { const r = aproximacion(p, [apt]); if (r) n[r.rwy] = (n[r.rwy] || 0) + 1; }
  return Object.entries(n).filter(([, k]) => k >= min).sort((a, b) => b[1] - a[1]).map(([rw, k]) => ({ rw, n: k }));
}
// dirección del flujo: '05' o '23' para MMMX (primer número de la pista)
const flujo = (rw) => String(rw || '').replace(/[LRC]$/, '');

// ---------------- rutas ----------------
// ¿la ruta del número de vuelo cuadra con dónde va el avión? (números reciclados, chárter, desvíos)
// suma (pos→origen + pos→destino) contra origen→destino: arriba de 1.35× en crucero, no cuadra.
function rutaCreible(p, o, d) {
  if (!p || !o || !d || o.la == null || d.la == null || p.lat == null) return { ok: true, por: 'sin datos para validar' };
  const total = distNm(o.la, o.lo, d.la, d.lo);
  const a = distNm(o.la, o.lo, p.lat, p.lon), b = distNm(p.lat, p.lon, d.la, d.lo);
  const r = total > 1 ? (a + b) / total : 1;
  const cerca = a < 40 || b < 40; // en salida o llegada el avión puede ir para cualquier lado
  if (!cerca && total > 60 && r > 1.35) return { ok: false, r, por: `su posición queda fuera del corredor (${r.toFixed(2)}×)` };
  if (!cerca && p.trk != null && p.alt !== 'g' && p.gs > 120) {
    const dev = Math.abs(adiff(p.trk, bearing(p.lat, p.lon, d.la, d.lo)));
    if (dev > 120 && b > 150) return { ok: false, r, dev, por: `vuela en sentido contrario al destino (${Math.round(dev)}°)` };
  }
  return { ok: true, r, a, b, total };
}
// círculo máximo con puntos según la distancia y cortado en ±180°: devuelve una lista de tramos [[lon,lat],...]
function circuloMaximo(la1, lo1, la2, lo2) {
  const dNm = distNm(la1, lo1, la2, lo2);
  const n = Math.max(16, Math.min(120, Math.round(dNm / 30)));
  const p1 = rad(la1), l1 = rad(lo1), p2 = rad(la2), l2 = rad(lo2);
  const dd = 2 * Math.asin(Math.sqrt(Math.sin((p2 - p1) / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin((l2 - l1) / 2) ** 2));
  const pts = [];
  if (!dd) return [[[lo1, la1], [lo2, la2]]];
  for (let i = 0; i <= n; i++) {
    const f = i / n, A = Math.sin((1 - f) * dd) / Math.sin(dd), B = Math.sin(f * dd) / Math.sin(dd);
    const x = A * Math.cos(p1) * Math.cos(l1) + B * Math.cos(p2) * Math.cos(l2), y = A * Math.cos(p1) * Math.sin(l1) + B * Math.cos(p2) * Math.sin(l2), z = A * Math.sin(p1) + B * Math.sin(p2);
    pts.push([deg(Math.atan2(y, x)), deg(Math.atan2(z, Math.hypot(x, y)))]);
  }
  const out = [[pts[0]]];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    if (Math.abs(b[0] - a[0]) > 180) { // cruza el antimeridiano: cortar en ±180 con la latitud interpolada
      const s = a[0] > 0 ? 1 : -1, bx = b[0] + 360 * s, f = (180 * s - a[0]) / (bx - a[0]), lat = a[1] + (b[1] - a[1]) * f;
      out[out.length - 1].push([180 * s, lat]); out.push([[-180 * s, lat], b]);
    } else out[out.length - 1].push(b);
  }
  return out;
}
// inicio de descenso: 3 NM por cada 1,000 ft a perder, +1 NM por cada 10 kt de viento de cola
function tod(altFt, elevFt, colaKt = 0) {
  if (altFt == null) return null;
  const perder = altFt - (elevFt || 0);
  if (perder < 3000) return 0;
  return perder / 1000 * 3 + Math.max(0, colaKt) / 10;
}
// minutos a destino con un perfil de 3 tramos (ascenso, crucero, descenso) en vez de distancia/velocidad instantánea
function eta3(p, faltaNm, elevDestFt = 0, colaKt = 0) {
  if (faltaNm == null || !isFinite(faltaNm)) return null;
  if (p.alt === 'g') return null;
  const alt = p.alt || 0;
  const gs = p.gs || 0;
  const subiendo = (p.vs || 0) > 600 && alt < 24000;
  // en ascenso la velocidad de ahora es baja: se usa una velocidad de crucero típica para el tramo restante
  const crucero = subiendo ? Math.max(gs, Math.min(460, faltaNm > 250 ? 440 : 330)) : gs;
  if (crucero < 60) return null;
  const desc = Math.min(faltaNm, tod(alt, elevDestFt, colaKt) || 0);
  const tCruc = (faltaNm - desc) / crucero * 60;
  const tDesc = desc / Math.max(180, crucero * 0.72) * 60; // en descenso baja la velocidad
  const aprox = faltaNm > 8 ? 4 : 1; // vectores y final
  const m = tCruc + tDesc + aprox;
  return m > 20 * 60 ? null : m;
}
// Douglas–Peucker sobre [lon, lat, ...]: tolerancia en NM, conserva curvas y quita puntos de línea recta
function simplifica(pts, tolNm = 0.15) {
  if (!pts || pts.length < 3) return pts || [];
  const k = 60 * Math.cos(rad(pts[0][1] || 0));
  const dseg = (p, a, b) => { const ax = a[0] * k, ay = a[1] * 60, bx = b[0] * k - ax, by = b[1] * 60 - ay, px = p[0] * k - ax, py = p[1] * 60 - ay; const l = bx * bx + by * by; const t = l ? Math.max(0, Math.min(1, (px * bx + py * by) / l)) : 0; return Math.hypot(px - t * bx, py - t * by); };
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
  const st = [[0, pts.length - 1]];
  while (st.length) {
    const [i, j] = st.pop(); let m = -1, md = 0;
    for (let x = i + 1; x < j; x++) { const d = dseg(pts[x], pts[i], pts[j]); if (d > md) { md = d; m = x; } }
    if (md > tolNm && m > 0) { keep[m] = 1; st.push([i, m], [m, j]); }
  }
  return pts.filter((_, i) => keep[i]);
}
// posible desvío o espera: desviación sostenida > 35° del rumbo al destino por más de 3 min, lejos de salida y llegada
function desvio(muestras, now = Date.now()) {
  const w = (muestras || []).filter((m) => now - m.t <= 6 * 60000);
  if (w.length < 3) return null;
  const desde = w.findIndex((m) => m.dev > 35 && !m.cerca);
  if (desde < 0) return null;
  const tramo = w.slice(desde);
  if (tramo.some((m) => m.dev <= 35 || m.cerca)) return null;
  if (tramo[tramo.length - 1].t - tramo[0].t < 3 * 60000) return null;
  const giros = tramo.reduce((s, m, i) => i ? s + Math.abs(adiff(m.trk, tramo[i - 1].trk)) : 0, 0);
  return { tipo: giros > 300 ? 'espera' : 'desvio', min: (tramo[tramo.length - 1].t - tramo[0].t) / 60000 };
}

// ---------------- NOTAM ----------------
// Se queda solo con lo que cambia una decisión: pistas, ayudas a la navegación y cierres.
function notamClase(txt) {
  const t = ' ' + String(txt || '').toUpperCase().replace(/\s+/g, ' ') + ' ';
  const e = (t.match(/\bE\)\s*(.*?)(?:\s[FG]\)|$)/) || [])[1] || t;
  const q = (t.match(/\bQ\)\s*\S+\/Q([A-Z]{2})/) || [])[1] || '';
  if (/^(MR|MA|MD|MT|MU|MW|MY)$/.test(q) || /\b(RWY|RUNWAY|PISTA)\b/.test(e)) return 'pista';
  if (/^(I[CDGLMOSTUY]|N[ABCDFLMNOTVX]|LP|LV|LX|LA|LB|LI|LR|LS|LT)$/.test(q) || /\b(ILS|LOC|LLZ|GP|GLIDE ?PATH|VOR|DVOR|DME|NDB|TACAN|PAPI|VASIS|ALS|APCH LGT|RNAV|RNP|GNSS|GPS)\b/.test(e)) return 'ayuda';
  if (/^(FA|FF)$/.test(q) || /\b(AD|AERODROME|AIRPORT|AEROPUERTO)\b.{0,30}\b(CLSD|CLOSED|CERRADO)\b/.test(e) || /\bAD CLSD\b/.test(e)) return 'cierre';
  if (/\b(CLSD|CLOSED)\b/.test(e) && /\b(AIRSPACE|TMA|CTR|ATZ|FIR)\b/.test(e)) return 'cierre';
  return null;
}
function notamFiltra(list) {
  const out = [];
  for (const n of list || []) { const c = notamClase(n.txt); if (c) out.push(Object.assign({ clase: c }, n)); }
  const ord = { cierre: 0, pista: 1, ayuda: 2 };
  return out.sort((a, b) => ord[a.clase] - ord[b.clase]);
}

// ---------------- mirar al cielo ----------------
const PUNTOS16 = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSO', 'SO', 'OSO', 'O', 'ONO', 'NO', 'NNO'];
const punto16 = (h) => PUNTOS16[Math.round(norm360(h) / 22.5) % 16];
// desde un punto en tierra: rumbo, elevación sobre el horizonte y cuándo pasa más cerca
function mirar(ref, p, o = {}) {
  if (!ref || !p || p.lat == null || p.lon == null) return null;
  const dNm = distNm(ref.lat, ref.lon, p.lat, p.lon);
  const az = bearing(ref.lat, ref.lon, p.lat, p.lon);
  const alt = p.alt === 'g' ? 0 : (p.altg ?? p.alt ?? 0);
  const h = alt - (ref.elevFt ?? 0);
  const dft = Math.max(1, dNm * 6076.12);
  const curv = dft * dft / (2 * 20902231) * 0.75; // curvatura con refracción estándar (radio efectivo 4/3), igual que geocielo.js
  const el = deg(Math.atan2(h - curv, dft));
  // paso más cercano en plano local
  let cpa = null;
  if (p.gs > 30 && p.trk != null && p.alt !== 'g') {
    const kx = 60 * Math.cos(rad(ref.lat));
    const rx = (p.lon - ref.lon) * kx, ry = (p.lat - ref.lat) * 60;
    const vx = p.gs * Math.sin(rad(p.trk)) / 60, vy = p.gs * Math.cos(rad(p.trk)) / 60; // NM por minuto
    const vv = vx * vx + vy * vy;
    const t = -(rx * vx + ry * vy) / vv;
    if (t > 0 && t < (o.maxMin ?? 30)) {
      const cx = rx + vx * t, cy = ry + vy * t;
      cpa = { min: t, nm: Math.hypot(cx, cy), az: norm360(deg(Math.atan2(cx, cy))) };
      const dft2 = Math.max(1, cpa.nm * 6076.12);
      cpa.el = deg(Math.atan2(h - dft2 * dft2 / (2 * 20902231) * 0.75, dft2));
    }
  }
  return { dNm, az, punto: punto16(az), el, visible: el > 0, acercandose: cpa != null, cpa };
}

// ---------------- alertas ----------------
const SQ = { '7500': 'Interferencia ilícita', '7600': 'Falla de radio', '7700': 'Emergencia general' };
const RAROS = { A388: 'Airbus A380', A124: 'Antonov An-124', A225: 'Antonov An-225', B748: 'Boeing 747-8', B744: 'Boeing 747-400', B74F: 'Boeing 747 carguero', B74S: 'Boeing 747SP', B52: 'B-52', C17: 'Boeing C-17', C5M: 'C-5 Galaxy', A400: 'Airbus A400M', IL76: 'Ilyushin Il-76', AN12: 'Antonov An-12', CONC: 'Concorde', BLCF: 'Boeing Dreamlifter', A3ST: 'Airbus Beluga', A337: 'Airbus BelugaXL', A35K: 'Airbus A350-1000', B779: 'Boeing 777-9' };
function alertasDe(p) {
  const out = [];
  if (SQ[p.sq]) out.push({ k: 'sq' + p.sq, t: `${SQ[p.sq]} (${p.sq})`, nivel: 'rojo' });
  if (RAROS[p.t]) out.push({ k: 'raro', t: RAROS[p.t], nivel: 'info' });
  return out;
}

// fase del vuelo a partir de altitud, régimen vertical y distancia al destino
function fase(p, o = {}) {
  const elev = o.elevFt || 0, vs = p.vs, gs = p.gs;
  if (p.alt === 'g' || (gs != null && gs < 45 && (p.alt == null || p.alt - elev < 300))) return { k: 'tierra', txt: 'En tierra', ph: 'tierra' };
  const agl = typeof p.alt === 'number' ? p.alt - elev : null;
  if (vs != null && vs >= 300) return agl != null && agl < 3000 ? { k: 'despegue', txt: 'Despegando', ph: 'sube' } : { k: 'sube', txt: 'Subiendo', ph: 'sube' };
  if (vs != null && vs <= -300) return (o.faltaNm != null && o.faltaNm < 30) || (agl != null && agl < 4000) ? { k: 'aproximacion', txt: 'En aproximación', ph: 'baja' } : { k: 'baja', txt: 'Bajando', ph: 'baja' };
  return { k: 'crucero', txt: agl != null && agl < 4000 ? 'Nivelado bajo' : 'En crucero', ph: 'crucero' };
}

// punto a cierta distancia y rumbo verdadero (esfera), para conos de final
function destino(la, lo, rumbo, nm) {
  const d = nm / 3440.065, b = rad(rumbo), p1 = rad(la), l1 = rad(lo);
  const p2 = Math.asin(Math.sin(p1) * Math.cos(d) + Math.cos(p1) * Math.sin(d) * Math.cos(b));
  const l2 = l1 + Math.atan2(Math.sin(b) * Math.sin(d) * Math.cos(p1), Math.cos(d) - Math.sin(p1) * Math.sin(p2));
  return [((deg(l2) + 540) % 360) - 180, deg(p2)];
}
// cono de aproximación final: desde la cabecera hacia afuera, nm de largo y ±ang grados
function conoFinal(c, nm = 10, ang = 3) {
  const atras = norm360(c.hdg + 180), t = [c.lo, c.la];
  return { poly: [t, destino(c.la, c.lo, atras - ang, nm), destino(c.la, c.lo, atras + ang, nm), t], eje: [t, destino(c.la, c.lo, atras, nm)] };
}

// respaldo: lo del archivo se suma a lo que ya hay; en lo que choca se queda lo de este teléfono
function juntaBitacora(actual, resp, max = 3000) {
  const arr = (x) => (Array.isArray(x) ? x : []).filter((r) => r && typeof r === 'object' && r.t > 0 && r.hex);
  const vistos = new Set(), clave = (r) => r.id || r.hex + '-' + r.t;
  return [...arr(actual), ...arr(resp)].filter((r) => !vistos.has(clave(r)) && vistos.add(clave(r))).sort((a, b) => b.t - a.t).slice(0, max);
}
function juntaEscuela(actual, resp) {
  const o = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {}), a = o(actual), b = o(resp), z = { ...b, ...a };
  for (const k of ['read', 'cards', 'quiz', 'wrong']) z[k] = { ...o(b[k]), ...o(a[k]) };
  const ya = new Set(); z.exams = [...(a.exams || []), ...(b.exams || [])].filter((e) => { const k = JSON.stringify(e); return !ya.has(k) && ya.add(k); });
  z.days = [...new Set([...(b.days || []), ...(a.days || [])])].sort();
  return z;
}

const N = { TZ, rad, deg, norm360, adiff, distNm, bearing,
  hora, hora24, zulu, dia, cuando, duracion, okMs,
  LIM, frescura, edadTxt,
  limpia, vsCreible, tramoActual, despegue, etaMin, revisaVuelo,
  triangulo, compPista, iasDeTas, isaC, densAlt,
  parseMetar, categoria, cambioCat, metarMs,
  cabeceras, pistaPorViento, aproximacion, pistasActivas, flujo,
  notamClase, notamFiltra,
  punto16, mirar, SQ, RAROS, alertasDe,
  rutaCreible, circuloMaximo, tod, eta3, simplifica, desvio, fase, destino, conoFinal,
  juntaBitacora, juntaEscuela };
if (typeof module !== 'undefined' && module.exports) module.exports = N;
else root.Nucleo = N;
})(typeof self !== 'undefined' ? self : this);
