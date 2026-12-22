// Cabina · cielo.js: espacios aéreos, lluvia, SIGMET, NOTAM, planeador VFR, repetición del cielo, tablero de MEX e ILS en vivo
(() => {
'use strict';
const C = window.Cabina;
const { esc, $, api, prefs, savePrefs, store } = C;
const rad = (d) => d * Math.PI / 180, deg = (r) => r * 180 / Math.PI;
const APT = window.AEROP || [];
const aptOf = (i) => APT.find((a) => a.i === i);
const dist = (a, b, c, d) => C.distNm(a, b, c, d);
const brg = (a, b, c, d) => C.bearing(a, b, c, d);
const adiff = (a, b) => ((a - b + 540) % 360) - 180; // diferencia con signo, -180..180
const n0 = (v, d = 0) => C.fmt(v, d);
const hm = (t) => window.Nucleo.hora24(t); // tablero y repetición en 24 h, hora de CDMX
const before = (map) => (map.getLayer('rwy') ? 'rwy' : undefined);
const empty = { type: 'FeatureCollection', features: [] };

// ================= CAPAS: espacios aéreos, lluvia y SIGMET =================
let espacios = null;
const FIRN = { MMEX: 'Centro México', MMFR: 'FIR México', MMID: 'Centro Mérida', MMTY: 'Centro Monterrey', MMZT: 'Centro Mazatlán' };
async function air(on) {
  const map = C.map(); if (!map || !C.ready()) return;
  const ids = ['air-tma', 'air-tma-line', 'air-fir', 'air-lbl'];
  if (!on) { for (const l of ids) if (map.getLayer(l)) map.setLayoutProperty(l, 'visibility', 'none'); return; }
  if (!espacios) {
    try {
      const j = await (await fetch('espacios.json')).json();
      for (const f of j.features) { const p = f.properties; p.lb = p.k === 'fir' ? (FIRN[p.id] || 'FIR ' + p.id) : 'TMA ' + String(p.n || p.id).replace(/\s*TMA$/i, ''); }
      espacios = j;
    } catch { C.toast('No se cargaron los espacios aéreos', 'Revisa tu conexión e intenta otra vez.', 'var(--orange)'); return; }
  }
  if (!map.getSource('air')) map.addSource('air', { type: 'geojson', data: espacios, attribution: 'Espacios aéreos: límites de VATSIM (comunidad, CC BY-SA), aproximados' });
  if (!map.getLayer('air-tma')) {
    const b = before(map);
    map.addLayer({ id: 'air-tma', type: 'fill', source: 'air', filter: ['==', ['get', 'k'], 'tma'], paint: { 'fill-color': '#5865f2', 'fill-opacity': 0.07 } }, b);
    map.addLayer({ id: 'air-tma-line', type: 'line', source: 'air', filter: ['==', ['get', 'k'], 'tma'], paint: { 'line-color': '#4450c8', 'line-opacity': 0.75, 'line-width': ['interpolate', ['linear'], ['zoom'], 4, 0.8, 9, 1.6] } }, b);
    map.addLayer({ id: 'air-fir', type: 'line', source: 'air', filter: ['==', ['get', 'k'], 'fir'], paint: { 'line-color': '#1B2330', 'line-opacity': 0.6, 'line-width': 1.4, 'line-dasharray': [5, 3] } }, b);
    map.addLayer({ id: 'air-lbl', type: 'symbol', source: 'air', minzoom: 5, filter: ['any', ['==', ['get', 'k'], 'tma'], ['<', ['zoom'], 7]], layout: { 'text-field': ['get', 'lb'], 'text-font': ['Noto Sans Bold'], 'text-size': ['match', ['get', 'k'], 'fir', 12, 10.5], 'text-letter-spacing': 0.06, 'text-transform': 'uppercase', 'text-optional': true }, paint: { 'text-color': ['match', ['get', 'k'], 'fir', '#1B2330', '#3a45b5'], 'text-opacity': 0.8, 'text-halo-color': 'rgba(255,255,255,.9)', 'text-halo-width': 1.4 } });
  }
  for (const l of ids) map.setLayoutProperty(l, 'visibility', 'visible');
}

// --- radar de lluvia (RainViewer) ---
let rv = null, rIdx = -1, rPlay = null, rLoaded = 0;
function rainIds(map) { return (map.getStyle().layers || []).map((l) => l.id).filter((id) => id.startsWith('rain-')); }
function rainClear(map) {
  clearInterval(rPlay); rPlay = null;
  for (const id of rainIds(map)) map.removeLayer(id);
  for (const id of Object.keys(map.getStyle().sources || {})) if (id.startsWith('rain-')) map.removeSource(id);
}
function rainLayer(i) {
  const map = C.map(), f = rv.frames[i], id = 'rain-' + f.time;
  if (!map.getSource(id)) map.addSource(id, { type: 'raster', tiles: [rv.host + f.path + '/256/{z}/{x}/{y}/2/1_1.png'], tileSize: 256, maxzoom: 7, attribution: 'Lluvia: <a href="https://www.rainviewer.com" target="_blank">RainViewer</a>' });
  if (!map.getLayer(id)) map.addLayer({ id, type: 'raster', source: id, paint: { 'raster-opacity': 0, 'raster-opacity-transition': { duration: 0, delay: 0 }, 'raster-fade-duration': 0 } }, before(map));
  return id;
}
function rainShow(i) {
  const map = C.map(); if (!rv || !map) return;
  rIdx = i; rainLayer(i);
  for (const [j, f] of rv.frames.entries()) { const id = 'rain-' + f.time; if (map.getLayer(id)) map.setPaintProperty(id, 'raster-opacity', j === i ? 0.72 : 0); }
  rainBar();
}
function rainBar() {
  const b = $('#rainbar'); if (!rv) { b.hidden = true; return; }
  const f = rv.frames[rIdx], n = rv.frames.length, ago = Math.round((Date.now() / 1000 - f.time) / 60);
  b.hidden = false;
  b.innerHTML = `<button class="rb-play" data-rain="play" aria-label="${rPlay ? 'Pausar' : 'Ver los últimos 2 horas'}"><svg><use href="#${rPlay ? 'i-pause' : 'i-play'}"/></svg></button>
    <div class="rb-mid"><b>Lluvia · ${hm(f.time * 1000)}</b><small>${ago <= 12 ? 'Lo más reciente' : 'hace ' + (ago < 60 ? ago + ' min' : (ago / 60).toFixed(1).replace('.0', '') + ' h')} · RainViewer</small>
    <input type="range" min="0" max="${n - 1}" value="${rIdx}" data-rain="seek" aria-label="Hora del radar"></div>
    <div class="rb-key" aria-hidden="true"><i></i><span>débil</span><span>fuerte</span></div>`;
}
async function rain(on) {
  const map = C.map(); if (!map || !C.ready()) return;
  rainClear(map);
  if (!on) { rv = null; $('#rainbar').hidden = true; return; }
  try {
    const j = await (await fetch('https://api.rainviewer.com/public/weather-maps.json', { cache: 'no-store' })).json();
    const frames = (j.radar?.past || []).slice(-13);
    if (!frames.length) throw new Error('sin cuadros');
    rv = { host: j.host, frames }; rLoaded = Date.now();
    rainShow(frames.length - 1);
  } catch { rv = null; $('#rainbar').hidden = true; C.toast('El radar de lluvia no respondió', 'Intenta en unos minutos.', 'var(--orange)'); }
}
function rainToggle() {
  if (!rv) return;
  if (rPlay) { clearInterval(rPlay); rPlay = null; rainBar(); return; }
  for (let i = 0; i < rv.frames.length; i++) rainLayer(i); // precarga
  let i = rIdx >= rv.frames.length - 1 ? 0 : rIdx;
  rPlay = setInterval(() => { i = (i + 1) % rv.frames.length; rainShow(i); if (i === rv.frames.length - 1) { clearInterval(rPlay); rPlay = null; rainBar(); } }, 650);
  rainBar();
}
document.addEventListener('click', (e) => { if (e.target.closest('[data-rain="play"]')) rainToggle(); });
document.addEventListener('input', (e) => { if (e.target.matches('[data-rain="seek"]')) { if (rPlay) { clearInterval(rPlay); rPlay = null; } rainShow(+e.target.value); } });
setInterval(() => { if (!document.hidden && prefs.rain && rv && !rPlay && Date.now() - rLoaded > 10 * 60e3) rain(true); }, 60e3);

// --- SIGMET ---
const HZ = {
  TS: ['Tormentas', '#e8590c'], CONVECTIVE: ['Tormentas', '#e8590c'], TSGR: ['Tormentas con granizo', '#e8590c'],
  TURB: ['Turbulencia', '#7048e8'], ICE: ['Engelamiento', '#1B2330'], VA: ['Ceniza volcánica', '#495057'], ASH: ['Ceniza volcánica', '#495057'],
  MTW: ['Ondas de montaña', '#2b8a3e'], TC: ['Ciclón tropical', '#c4262b'], IFR: ['Visibilidad baja', '#8e8e93'], MTN: ['Montañas cubiertas', '#8e8e93'],
  DS: ['Tormenta de polvo', '#a0781e'], SS: ['Tormenta de arena', '#a0781e'], RDOACT: ['Nube radiactiva', '#c4262b'],
};
const hz = (h) => HZ[String(h || '').toUpperCase().replace(/\s+/g, '')] || HZ[String(h || '').toUpperCase().split(/\s/)[0]] || [String(h || 'Fenómeno'), '#e8590c'];
const QL = { OCNL: 'Ocasionales', FRQ: 'Frecuentes', EMBD: 'Embebidas en nubes', OBSC: 'Ocultas por bruma o nubes', SQL: 'En línea', ISOL: 'Aisladas', SEV: 'Severa', MOD: 'Moderada' };
let sig = null, sigT = null;
async function sigmet(on) {
  const map = C.map(); if (!map || !C.ready()) return;
  clearTimeout(sigT);
  const ids = ['sig-fill', 'sig-line', 'sig-lbl'];
  if (!on) { for (const l of ids) if (map.getLayer(l)) map.setLayoutProperty(l, 'visibility', 'none'); return; }
  try { sig = await api({ a: 'sigmet' }); } catch { sig = sig || { list: [] }; }
  const feats = (sig.list || []).map((s, i) => {
    const c = s.c.slice(); const a = c[0], z = c[c.length - 1]; if (a[0] !== z[0] || a[1] !== z[1]) c.push(a);
    const [t, col] = hz(s.h);
    return { type: 'Feature', properties: { i, lb: t, col }, geometry: { type: 'Polygon', coordinates: [c] } };
  });
  const data = { type: 'FeatureCollection', features: feats };
  if (map.getSource('sig')) map.getSource('sig').setData(data);
  else map.addSource('sig', { type: 'geojson', data, attribution: 'SIGMET: aviationweather.gov (NOAA)' });
  if (!map.getLayer('sig-fill')) {
    const b = before(map);
    map.addLayer({ id: 'sig-fill', type: 'fill', source: 'sig', paint: { 'fill-color': ['get', 'col'], 'fill-opacity': 0.14 } }, b);
    map.addLayer({ id: 'sig-line', type: 'line', source: 'sig', paint: { 'line-color': ['get', 'col'], 'line-width': 1.8, 'line-opacity': 0.9 } }, b);
    map.addLayer({ id: 'sig-lbl', type: 'symbol', source: 'sig', layout: { 'text-field': ['concat', 'SIGMET · ', ['get', 'lb']], 'text-font': ['Noto Sans Bold'], 'text-size': 11, 'text-optional': true }, paint: { 'text-color': ['get', 'col'], 'text-halo-color': '#fff', 'text-halo-width': 1.6 } });
    map.on('click', 'sig-fill', (e) => {
      if (C.frozen) return;
      const hit = map.queryRenderedFeatures([[e.point.x - 14, e.point.y - 14], [e.point.x + 14, e.point.y + 14]], { layers: ['ac', 'apt-dot', 'apt-lbl'] });
      if (hit.length) return;
      const f = e.features?.[0]; if (f) setTimeout(() => sigModal(f.properties.i), 30);
    });
  }
  for (const l of ids) map.setLayoutProperty(l, 'visibility', 'visible');
  sigHint();
  sigT = setTimeout(() => prefs.sigmet && sigmet(true), 10 * 60e3);
}
function sigHint() {
  const h = $('#o-cielo-hint'); if (!h) return;
  const n = sig?.list?.length;
  h.textContent = (prefs.sigmet ? (n ? `Hay ${n} SIGMET vigente${n > 1 ? 's' : ''} sobre México y alrededores. Toca uno en el mapa para leerlo. ` : sig ? 'No hay SIGMET vigentes sobre México ahora. ' : '') : '') + 'El radar de lluvia solo cubre en México la zona de CDMX, Guadalajara, Los Cabos, la península de Yucatán y la frontera norte.';
}
const fl = (v) => v == null ? null : v >= 18000 ? 'FL' + String(Math.round(v / 100)).padStart(3, '0') : n0(v) + ' ft';
function sigModal(i) {
  const s = sig?.list?.[i]; if (!s) return;
  const [t, col] = hz(s.h);
  const q = String(s.q || '').split(/\s+/).map((x) => QL[x] || x).filter(Boolean).join(' · ');
  const alt = s.b != null || s.t != null ? `${s.b ? fl(s.b) : 'superficie'} a ${s.t ? fl(s.t) : '—'}` : '';
  const vig = s.from && s.to ? `${hm(s.from * 1000)} a ${hm(s.to * 1000)}` : s.to ? 'hasta las ' + hm(s.to * 1000) : '';
  const mov = s.dir ? `Hacia ${({ N: 'el norte', NE: 'el noreste', E: 'el este', SE: 'el sureste', S: 'el sur', SW: 'el suroeste', W: 'el oeste', NW: 'el noroeste' })[s.dir] || s.dir}${s.spd ? ' a ' + s.spd + ' kt' : ''}` : (/STNR/.test(s.raw) ? 'Estacionario' : '');
  C.setOverlay('modal');
  C.modal(`<div class="mh"><h3><span class="sigdot" style="background:${col}"></span>${esc(t)}</h3><button class="link" data-x>Cerrar</button></div>
    <p class="muted" style="margin:0 0 12px">SIGMET de ${esc(s.fir || 'región de información de vuelo')}. Es un aviso oficial de clima peligroso para todos los aviones.</p>
    <div class="card kv">${q ? `<div><span>Cómo se presenta</span><b>${esc(q)}</b></div>` : ''}${alt ? `<div><span>Altura</span><b>${esc(alt)}</b></div>` : ''}${vig ? `<div><span>Vigencia (tu hora)</span><b>${esc(vig)}</b></div>` : ''}${mov ? `<div><span>Movimiento</span><b>${esc(mov)}</b></div>` : ''}</div>
    <h3 class="sec">Texto original</h3><div class="card"><code class="raw">${esc(s.raw)}</code></div>
    <p class="foot" style="margin:12px 4px 0">Fuente: aviationweather.gov (NOAA). Para aprender; no sirve para planear un vuelo real.</p>`);
}

function layers() { if (prefs.air) air(true); if (prefs.rain) rain(true); if (prefs.sigmet) sigmet(true); if (plan.geo) drawPlan(); }
for (const [id, k, fn] of [['o-rain', 'rain', rain], ['o-sigmet', 'sigmet', sigmet], ['o-air', 'air', air]]) {
  const el = $('#' + id); if (!el) continue;
  el.checked = !!prefs[k];
  el.addEventListener('change', () => { prefs[k] = el.checked; savePrefs(); fn(el.checked); sigHint(); });
}

// ================= NOTAM por aeropuerto =================
const notams = {};
const NK = { RWY: 'Pista', TWY: 'Rodaje', APRON: 'Plataforma', AD: 'Aeródromo', NAV: 'Radioayuda', COM: 'Comunicaciones', SVC: 'Servicios', OBST: 'Obstáculo', AIRSPACE: 'Espacio aéreo', SECURITY: 'Seguridad', ODP: 'Salidas', SID: 'Salidas', STAR: 'Llegadas', CHART: 'Cartas', DATA: 'Datos', IAP: 'Aproximación', VFP: 'Visual', ROUTE: 'Ruta', SPECIAL: 'Especial', CONSTRUCTION: 'Obras' };
function nkey(n) {
  const k = String(n.k || '').toUpperCase(); if (NK[k]) return NK[k];
  const m = String(n.txt).match(/\bQ[A-Z]{4}\b/); const q = m ? m[0].slice(1, 3) : '';
  return ({ MR: 'Pista', MX: 'Rodaje', MN: 'Plataforma', FA: 'Aeródromo', IC: 'ILS', IS: 'ILS', IG: 'Senda ILS', IL: 'Localizador', NV: 'VOR', ND: 'DME', NB: 'NDB', LR: 'Luces de pista', LP: 'PAPI', OB: 'Obstáculo', OL: 'Luz de obstáculo', RT: 'Zona restringida', RR: 'Zona restringida', RD: 'Zona peligrosa', RP: 'Zona prohibida', WM: 'Actividad militar', WU: 'Drones', WP: 'Paracaidismo', CA: 'Comunicaciones', AF: 'Información de vuelo', PI: 'Aproximación', PD: 'Salidas', PA: 'Llegadas' })[q] || 'Aviso';
}
function nDate(s) { const m = String(s || '').match(/(\d{2})\/(\d{2})\/(\d{4}) (\d{2})(\d{2})/); if (!m) return s || ''; const d = new Date(Date.UTC(+m[3], +m[1] - 1, +m[2], +m[4], +m[5])); return d.toLocaleDateString('es-MX', { day: 'numeric', month: 'short', timeZone: window.Nucleo.TZ }) + ' ' + hm(+d) + ' (' + window.Nucleo.zulu(+d) + ')'; }
function nMs(s) { const m = String(s || '').match(/(\d{2})\/(\d{2})\/(\d{4}) (\d{2})(\d{2})/); return m ? Date.UTC(+m[3], +m[1] - 1, +m[2], +m[4], +m[5]) : null; }
function nsum(t) { const m = String(t).match(/\bE\)\s*([\s\S]*?)(?:\s[FG]\)\s|$)/); const x = (m ? m[1] : String(t).replace(/^![A-Z0-9]+\s+\S+\s+/, '')).replace(/\s+/g, ' ').trim(); return x.length > 90 ? x.slice(0, 89) + '…' : x; }
function notamHtml(icao) {
  const n = notams[icao];
  if (!n || (!n.loading && Date.now() - n.t > 20 * 60e3)) {
    notams[icao] = { loading: true, t: Date.now() };
    api({ a: 'notam', icao }).then((d) => { notams[icao] = { ...d, t: Date.now() }; }).catch(() => { notams[icao] = { ok: false, list: [], t: Date.now() }; })
      .finally(() => { if (location.hash === '#atis-' + icao.toLowerCase() || location.hash === '#atis-' + icao) window.Atis?.show(location.hash.slice(1)); });
  }
  const s = notams[icao];
  const off = `<a class="link" href="https://notams.aim.faa.gov/notamSearch/" target="_blank" rel="noopener">búsqueda de NOTAM de la FAA</a>`;
  let inner;
  if (s.loading) inner = `<div class="card"><p class="muted">Buscando NOTAM vigentes…</p></div>`;
  else if (!s.ok) inner = `<div class="card"><p class="muted">No pude traer los NOTAM ahora. En México la fuente oficial es SENEAM; también puedes buscarlos en la ${off}.</p></div>`;
  else if (!s.list.length) inner = `<div class="card"><p class="muted">No aparecen NOTAM de ${esc(icao)} en la base de la FAA. Eso no garantiza que no haya: la fuente oficial en México es SENEAM.</p></div>`;
  else {
    // fuera los vencidos; arriba solo lo que cambia una decisión (pistas, radioayudas, cierres)
    const vig = s.list.filter((x) => { const t = nMs(x.to); return !t || t > Date.now(); });
    const imp = window.Nucleo.notamFiltra(vig), otros = vig.filter((x) => !window.Nucleo.notamClase(x.txt));
    const CL = { pista: 'Pista', ayuda: 'Radioayuda', cierre: 'Cierre' };
    const item = (x) => `<details class="item notam"><summary><span class="nk">${esc(x.clase ? CL[x.clase] : nkey(x))}</span><span class="t"><b>${esc(nsum(x.txt))}</b><small><span class="mono">${esc(x.id)}</span>${x.from ? ' · ' + esc(nDate(x.from)) : ''}${x.to && !/PERM/i.test(x.to) ? ' → ' + esc(nDate(x.to)) : /PERM/i.test(x.to) ? ' · permanente' : ''}</small></span></summary><code class="raw">${esc(x.txt)}</code></details>`;
    inner = `${imp.length ? `<div class="group notams">${imp.map(item).join('')}</div>` : `<div class="card"><p class="muted">Ningún NOTAM vigente de pistas, radioayudas o cierres.</p></div>`}
      ${otros.length ? `<details class="nore"><summary>Otros ${otros.length} avisos (plataformas, obras, servicios)</summary><div class="group notams">${otros.slice(0, 60).map(item).join('')}</div></details>` : ''}`;
  }
  const nImp = s.ok && s.list ? window.Nucleo.notamFiltra(s.list.filter((x) => { const t = nMs(x.to); return !t || t > Date.now(); })).length : 0;
  return `<h3 class="sec">NOTAM${s.ok && s.list?.length ? ` <span class="pill">${nImp} importantes</span>` : ''}${s.at ? ` <span class="fresh ${window.Nucleo.frescura((Date.now() - s.at) / 1000, 'notam')}">${esc(window.Nucleo.edadTxt((Date.now() - s.at) / 1000))}</span>` : ''}</h3>${inner}
    <p class="foot" style="margin-top:6px">Avisos a pilotos (obras, radioayudas fuera de servicio, pistas cerradas) tomados de la base pública de la FAA, que recibe los de México. Para estudiar; antes de un vuelo real consulta SENEAM.</p>`;
}
document.addEventListener('click', (e) => { const b = e.target.closest('[data-notam-more]'); if (b) { const s = notams[b.dataset.notamMore]; if (s) { s.open = true; window.Atis?.show(location.hash.slice(1)); } } });

// ================= PLANEADOR VFR =================
const AVIONES = { C152: { n: 'Cessna 152', tas: 95, burn: 6 }, C172: { n: 'Cessna 172', tas: 110, burn: 8.5 }, PA28: { n: 'Piper PA-28', tas: 115, burn: 9 }, SR22: { n: 'Cirrus SR22', tas: 170, burn: 16 } };
const plan = Object.assign({ o: 'MMMX', d: 'MMQT', ac: 'C172', tas: 110, burn: 8.5, alt: 10500, res: 45, varE: '' }, store.get('plan', {}));
plan.geo = null;
const LEVELS = [[850, 4800], [800, 6400], [750, 8100], [700, 9900], [650, 11800], [600, 13800], [550, 16000]];
let planWx = null, planTurno = 0;
const aptOpts = (sel) => APT.slice().sort((a, b) => (a.i < b.i ? -1 : 1)).map((a) => `<option value="${a.i}"${a.i === sel ? ' selected' : ''}>${esc(a.i)} · ${esc(C.apt.ciudad(a) || C.apt.nombre(a))}</option>`).join('');
function planPage() {
  const box = $('#esc'); if (!box) return;
  box.innerHTML = `<a class="back" href="#escuela"><svg><use href="#i-back"/></svg>Escuela</a>
  <div class="pagehead"><h1>Planeador VFR</h1></div>
  <p class="lead">Elige de dónde a dónde y aparecen el curso, la corrección por el viento real de hoy a tu altitud, el tiempo y el combustible, como en tu bitácora de navegación.</p>
  <div class="tool">
   <div class="fields" style="grid-template-columns:minmax(0,1fr) minmax(0,1fr)"><label>Salida<select class="inp" data-p="o">${aptOpts(plan.o)}</select></label><label>Llegada<select class="inp" data-p="d">${aptOpts(plan.d)}</select></label></div>
   <div class="seg" style="margin:4px 0 12px">${Object.entries(AVIONES).map(([k, v]) => `<button data-pac="${k}" class="${plan.ac === k ? 'on' : ''}">${v.n.replace('Cessna ', 'C').replace('Piper ', '').replace('Cirrus ', '')}</button>`).join('')}</div>
   <div class="fields">${pf('tas', 'TAS (kt)', plan.tas)}${pf('burn', 'Consumo (gal/h)', plan.burn)}${pf('alt', 'Altitud (ft)', plan.alt)}</div>
   <div class="fields">${pf('res', 'Reserva (min)', plan.res)}${pf('varE', 'Variación (E +)', plan.varE)}<label>&nbsp;<button class="btn gray" data-pswap style="margin:0;padding:10px 0">Invertir</button></label></div>
   <div id="planout"><p class="muted">Calculando…</p></div>
  </div>`;
  planCalc(true);
}
const pf = (k, l, v) => `<label>${l}<input class="inp" data-p="${k}" type="text" inputmode="decimal" value="${esc(v)}"></label>`;
function levelFor(ft) { let best = LEVELS[0]; for (const L of LEVELS) if (Math.abs(L[1] - ft) < Math.abs(best[1] - ft)) best = L; return best[0]; }
async function planWind(a, b) {
  const lv = levelFor(+plan.alt || 9500);
  const key = `${a.i}-${b.i}-${lv}`;
  if (planWx && planWx.key === key && Date.now() - planWx.t < 30 * 60e3) return planWx;
  const pts = [[a.la, a.lo], [(a.la + b.la) / 2, (a.lo + b.lo) / 2], [b.la, b.lo]];
  const u = `https://api.open-meteo.com/v1/forecast?latitude=${pts.map((p) => p[0].toFixed(3)).join(',')}&longitude=${pts.map((p) => p[1].toFixed(3)).join(',')}&hourly=wind_speed_${lv}hPa,wind_direction_${lv}hPa,temperature_${lv}hPa&wind_speed_unit=kn&forecast_hours=4&timezone=GMT`;
  const j = await (await fetch(u)).json();
  const arr = Array.isArray(j) ? j : [j];
  let ux = 0, uy = 0, tt = 0, k = 0;
  for (const r of arr) {
    const h = r.hourly; if (!h) continue;
    const now = Date.now(); let i = h.time.findIndex((t) => Date.parse(t + 'Z') > now - 3600e3); if (i < 0) i = 0;
    const s = h[`wind_speed_${lv}hPa`][i], d = h[`wind_direction_${lv}hPa`][i], T = h[`temperature_${lv}hPa`][i];
    if (s == null || d == null) continue;
    ux += s * Math.sin(rad(d)); uy += s * Math.cos(rad(d)); tt += T ?? 0; k++;
  }
  if (!k) throw new Error('sin viento');
  const spd = Math.hypot(ux, uy) / k, dir = (deg(Math.atan2(ux, uy)) + 360) % 360;
  planWx = { key, t: Date.now(), dir: Math.round(dir), spd: Math.round(spd), temp: Math.round(tt / k), lv };
  return planWx;
}
async function planCalc(fetchWind) {
  store.set('plan', { ...plan, geo: undefined });
  const out = $('#planout'); if (!out) return;
  const a = aptOf(plan.o), b = aptOf(plan.d);
  if (!a || !b || a.i === b.i) { out.innerHTML = '<p class="muted">Elige dos aeropuertos distintos.</p>'; return; }
  const D = dist(a.la, a.lo, b.la, b.lo), TC = brg(a.la, a.lo, b.la, b.lo);
  let w = planWx && planWx.key?.startsWith(a.i + '-' + b.i + '-') ? planWx : null;
  if (fetchWind || !w) {
    const turno = ++planTurno;
    try { w = await planWind(a, b); } catch { w = null; }
    if (turno !== planTurno) return; // mientras llegaba el viento elegiste otra ruta: manda la última
  }
  const tas = +plan.tas || 0, burn = +plan.burn || 0, res = +plan.res || 0, escrita = String(plan.varE ?? '').trim() !== '' && isFinite(+plan.varE), varE = escrita ? +plan.varE : a.v != null && b.v != null ? +((a.v + b.v) / 2).toFixed(1) : null;
  if (tas < 40) { out.innerHTML = '<p class="muted">Escribe una TAS de al menos 40 kt.</p>'; return; }
  const ws = w ? w.spd : 0, wd = w ? w.dir : 0;
  const x = ws * Math.sin(rad(wd - TC)) / tas;
  if (Math.abs(x) >= 1) { out.innerHTML = '<p class="muted">El viento es más rápido que el avión de lado: con esa TAS no hay corrección posible.</p>'; return; }
  const WCA = deg(Math.asin(x)), TH = (TC + WCA + 360) % 360, GS = tas * Math.cos(rad(WCA)) - ws * Math.cos(rad(wd - TC));
  if (GS < 20) { out.innerHTML = '<p class="muted">Con ese viento de frente casi no avanzas: cambia de altitud o de avión.</p>'; return; }
  const ete = D / GS * 60, fuel = burn * ete / 60, fres = burn * res / 60;
  const MH = varE == null ? null : (TH - varE + 360) % 360;
  // la regla de altitudes va con la derrota magnética (OACI Anexo 2, apéndice 3), no con el rumbo corregido por viento
  const MC = varE == null ? null : (Math.round(TC - varE) + 360) % 360, east = (MC ?? Math.round(TC) % 360) < 180;
  const top = Math.max(a.e || 0, b.e || 0);
  const z3 = (v) => String(Math.round(v) % 360 || 360).padStart(3, '0') + '°';
  const mm = (m) => m >= 60 ? `${Math.floor(m / 60)} h ${String(Math.round(m % 60)).padStart(2, '0')} min` : Math.round(m) + ' min';
  out.innerHTML = `
   <div class="navlog">
    <div><span>Curso verdadero</span><b>${z3(TC)}</b></div>
    <div><span>Corrección de viento</span><b>${WCA >= 0 ? '+' : '−'}${Math.abs(WCA).toFixed(0)}°</b></div>
    <div><span>Rumbo ${MH == null ? 'verdadero' : 'magnético'}</span><b class="hl">${z3(MH ?? TH)}</b></div>
    <div><span>Velocidad sobre el terreno</span><b>${Math.round(GS)} kt</b></div>
    <div><span>Distancia</span><b>${n0(D)} NM</b></div>
    <div><span>Tiempo en ruta</span><b>${mm(ete)}</b></div>
    <div><span>Combustible del tramo</span><b>${n0(fuel, 1)} gal</b></div>
    <div><span>Con ${res} min de reserva</span><b class="hl">${n0(fuel + fres, 1)} gal</b></div>
   </div>
   ${planSvg(TC, TH, wd, ws)}
   <div class="card"><p class="muted" style="margin:0">${w ? `Viento a ${n0(w.lv)} hPa (unos ${n0(LEVELS.find((L) => L[0] === w.lv)[1])} ft), promedio de salida, mitad y llegada para la próxima hora: <b>${z3(wd)} a ${ws} kt</b>, ${w.temp} °C. Modelo de Open-Meteo, no es un pronóstico oficial.` : 'No pude traer el viento de Open-Meteo; el cálculo va sin viento.'}</p>
   <p class="muted" style="margin:8px 0 0">${MH == null ? 'El rumbo sale verdadero: réstale la variación este de tu carta o escríbela arriba. ' : escrita ? '' : `Variación de ${Math.abs(varE)}° ${varE < 0 ? 'oeste' : 'este'}, promedio de los dos aeropuertos; si tu carta dice otra, escríbela arriba. `}Con derrota ${MC == null ? 'verdadera' : 'magnética'} de ${z3(MC ?? TC)} te toca altitud de miles ${east ? 'impares' : 'pares'} + 500 ft (por ejemplo ${east ? '9,500 u 11,500' : '10,500 o 12,500'}). ${top > 6000 ? `Ojo: ${top === (a.e || 0) ? a.i : b.i} está a ${n0(top)} ft; revisa el rendimiento del avión con altitud densidad alta.` : ''}</p></div>
   <button class="btn" data-pmap>Ver la ruta en el radar</button>
   <p class="foot" style="margin:12px 4px 0">Ruta directa de gran círculo, sin puntos de control ni terreno. Para practicar el cálculo; para volar de verdad usa las cartas y el clima oficiales.</p>`;
}
function planSvg(TC, TH, wd, ws) {
  const cx = 90, cy = 90, R = 66;
  const P = (a, r) => [cx + r * Math.sin(rad(a)), cy - r * Math.cos(rad(a))];
  const tk = Array.from({ length: 36 }, (_, i) => { const a = i * 10, [x1, y1] = P(a, R), [x2, y2] = P(a, i % 3 ? R - 5 : R - 9); return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"/>`; }).join('');
  const lb = ['N', 'E', 'S', 'O'].map((t, i) => { const [x, y] = P(i * 90, R - 18); return `<text x="${x.toFixed(1)}" y="${(y + 4).toFixed(1)}">${t}</text>`; }).join('');
  const arr = (a, col, w, len) => { const [x, y] = P(a, len); return `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" style="stroke:${col}" stroke-width="${w}" stroke-linecap="round"/>`; };
  const [wx, wy] = P(wd, R + 4), [wx2, wy2] = P(wd, R - 20);
  return `<div class="card plansvg"><svg viewBox="0 0 180 180" role="img" aria-label="Rosa de rumbos con el curso, el rumbo y el viento"><circle style="fill:var(--bg);stroke:var(--line)" cx="${cx}" cy="${cy}" r="${R}"/><g style="stroke:var(--ink3)" stroke-width="1">${tk}</g><g class="rl">${lb}</g>
   ${arr(TC, 'var(--ink3)', 2, R - 12)}${arr(TH, 'var(--acc)', 3.4, R - 6)}${ws ? `<line x1="${wx.toFixed(1)}" y1="${wy.toFixed(1)}" x2="${wx2.toFixed(1)}" y2="${wy2.toFixed(1)}" stroke="#e8590c" stroke-width="3" stroke-linecap="round" marker-end="url(#pw)"/>` : ''}
   <defs><marker id="pw" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#e8590c"/></marker></defs><circle style="fill:var(--ink)" cx="${cx}" cy="${cy}" r="3.5"/></svg>
   <div class="plk"><span><i style="background:#8a93a6"></i>Curso</span><span><i style="background:#1a6dff"></i>Rumbo</span><span><i style="background:#e8590c"></i>Viento</span></div></div>`;
}
function drawPlan() {
  const map = C.map(); if (!map || !C.ready() || !plan.geo) return;
  if (map.getSource('plan')) map.getSource('plan').setData(plan.geo);
  else map.addSource('plan', { type: 'geojson', data: plan.geo });
  if (!map.getLayer('plan')) {
    map.addLayer({ id: 'plan', type: 'line', source: 'plan', filter: ['==', '$type', 'LineString'], layout: { 'line-cap': 'round' }, paint: { 'line-color': '#e8590c', 'line-width': 3, 'line-dasharray': [2, 1.5], 'line-opacity': 0.9 } });
    map.addLayer({ id: 'plan-lbl', type: 'symbol', source: 'plan', filter: ['==', '$type', 'Point'], layout: { 'text-field': ['get', 't'], 'text-font': ['Noto Sans Bold'], 'text-size': 12, 'text-offset': [0, -1.4], 'text-allow-overlap': true }, paint: { 'text-color': '#e8930c', 'text-halo-color': '#fff', 'text-halo-width': 2 } });
  }
}
document.addEventListener('change', (e) => { const s = e.target.closest('#esc select[data-p]'); if (s) { plan[s.dataset.p] = s.value; planWx = null; planCalc(true); } });
document.addEventListener('input', (e) => {
  const i = e.target.closest('#esc input[data-p]'); if (!i) return;
  plan[i.dataset.p] = i.value.replace(',', '.');
  clearTimeout(planCalc._t); planCalc._t = setTimeout(() => planCalc(i.dataset.p === 'alt'), i.dataset.p === 'alt' ? 700 : 150);
});
document.addEventListener('click', (e) => {
  if (!e.target.closest('#esc')) return;
  const ac = e.target.closest('[data-pac]');
  if (ac) { const v = AVIONES[ac.dataset.pac]; Object.assign(plan, { ac: ac.dataset.pac, tas: v.tas, burn: v.burn }); planPage(); return; }
  if (e.target.closest('[data-pswap]')) { [plan.o, plan.d] = [plan.d, plan.o]; planWx = null; planPage(); return; }
  if (e.target.closest('[data-pmap]')) {
    const a = aptOf(plan.o), b = aptOf(plan.d); if (!a || !b) return;
    const line = []; for (let k = 0; k <= 32; k++) line.push([a.lo + (b.lo - a.lo) * k / 32, a.la + (b.la - a.la) * k / 32]);
    plan.geo = { type: 'FeatureCollection', features: [{ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: line } }, { type: 'Feature', properties: { t: a.i }, geometry: { type: 'Point', coordinates: [a.lo, a.la] } }, { type: 'Feature', properties: { t: b.i }, geometry: { type: 'Point', coordinates: [b.lo, b.la] } }] };
    location.hash = '#radar';
    setTimeout(() => { drawPlan(); const m = C.map(); if (m && C.ready()) m.fitBounds([[Math.min(a.lo, b.lo), Math.min(a.la, b.la)], [Math.max(a.lo, b.lo), Math.max(a.la, b.la)]], { padding: 80, duration: 900, maxZoom: 9 }); }, 150);
  }
});

// ================= ILS EN VIVO =================
// senda ideal de 3° y línea central extendida de la pista; no es la señal ILS real
function ilsFor(p, only) { return window.Nucleo.aproximacion(p, only ? [aptOf(only)].filter(Boolean) : APT); } // misma geometría que ATIS y avisos
function ilsTxt(r) {
  const v = Math.abs(r.diff) < 100 || Math.abs(r.gs) < 0.18 ? 'centrado en la senda' : r.diff > 0 ? `${n0(Math.abs(r.diff), 0)} ft arriba de la senda` : `${n0(Math.abs(r.diff), 0)} ft abajo de la senda`;
  const lat = Math.abs(r.loc) < 0.4 ? 'alineado con la pista' : `${Math.abs(r.loc).toFixed(1)}° a la ${r.loc > 0 ? 'derecha' : 'izquierda'} de la línea central`;
  return { v, lat, kind: Math.abs(r.diff) < 100 || Math.abs(r.gs) < 0.18 ? 'ok' : r.diff > 0 ? 'alto' : 'bajo' };
}
function ilsSvg(r, size = 132) {
  const s = size, c = s / 2, k = (s / 2 - 14) / 2; // 2 puntos a cada lado
  const lx = c + Math.max(-2.3, Math.min(2.3, -r.loc / 1.25)) * k; // aguja del localizador: indica hacia dónde corregir
  const gy = c + Math.max(-2.3, Math.min(2.3, r.gs / 0.35)) * k; // senda: avión alto = aguja abajo
  const dots = [-2, -1, 1, 2].map((i) => `<circle cx="${c + i * k}" cy="${c}" r="2.6"/><circle cx="${c}" cy="${c + i * k}" r="2.6"/>`).join('');
  return `<svg class="ils-ind" viewBox="0 0 ${s} ${s}" width="${s}" height="${s}" aria-hidden="true"><rect x="1" y="1" width="${s - 2}" height="${s - 2}" rx="${s / 2 - 1}" fill="#0f1b33"/><g style="stroke:var(--bg)" fill="none" stroke-width="1.4" opacity=".85">${dots}</g><rect x="${c - 9}" y="${c - 1.5}" width="18" height="3" fill="#ffb020"/><line x1="${lx.toFixed(1)}" y1="14" x2="${lx.toFixed(1)}" y2="${s - 14}" stroke="#3ee07a" stroke-width="3" stroke-linecap="round"/><line x1="14" y1="${gy.toFixed(1)}" x2="${s - 14}" y2="${gy.toFixed(1)}" stroke="#3ee07a" stroke-width="3" stroke-linecap="round"/></svg>`;
}
function ilsCard(p) {
  const r = ilsFor(p); if (!r) return '';
  const t = ilsTxt(r);
  return `<h3 class="sec">Aproximación en vivo</h3><div class="card ils"><div class="ils-row">${ilsSvg(r)}<div class="ils-t"><span class="ilsk ${t.kind}">${t.kind === 'ok' ? 'Centrado' : t.kind === 'alto' ? 'Va alto' : 'Va bajo'}</span>
    <b>Final a la pista ${esc(r.rwy)} de ${esc(r.a.i)}</b><p>A ${n0(r.d, 1)} NM, ${t.v} y ${t.lat}.</p><small>Altura ${n0(r.h)} ft sobre la pista · la senda pide ${n0(r.ideal)} ft</small></div></div>
    <p class="foot" style="margin:10px 0 0">Comparado con una senda de 3° y la línea central de la pista, calculadas con su posición ADS-B${r.baro ? ' y su altitud barométrica (puede variar unos cientos de pies)' : ' y su altitud GPS'}. No es la señal ILS real.</p></div>`;
}

// ================= TABLERO DE LLEGADAS Y SALIDAS DE MEX =================
const MEX = { i: 'MMMX', la: 19.4363, lo: -99.0721 };
const B = { tab: 'arr', data: null, routes: {}, t: null, last: {}, busy: false, at: 0 };
async function boardLoad() {
  if (B.busy) return; B.busy = true;
  try {
    const d = await api({ a: 'near', lat: MEX.la, lon: MEX.lo, r: 250 });
    B.data = d; B.at = Date.now();
    const need = [];
    for (const x of d.ac || []) { const cs = x[1]; if (/^[A-Z]{3}\d/.test(cs) && !(cs in B.routes)) need.push({ callsign: cs, lat: x[2], lng: x[3] }); }
    for (let i = 0; i < need.length && i < 240; i += 60) {
      const r = await api({ a: 'routes' }, { planes: need.slice(i, i + 60) }).catch(() => ({}));
      for (const [cs, v] of Object.entries(r.routes || {})) B.routes[cs] = v;
    }
  } catch { B.err = true; } finally { B.busy = false; }
  if (!$('#modal').hidden && $('#board')) boardPaint();
}
const city = (ap) => { if (!ap) return '—'; const a = aptOf(ap.i); const c = a ? C.apt.ciudad(a) : (ap.c || ap.n || ap.i); return String(c || ap.i).replace(/^Ciudad de /, '').slice(0, 20); };
function boardRows() {
  const arr = [], dep = [], fin = [];
  const now = Date.now();
  for (const x of B.data?.ac || []) {
    const [hex, cs, lat, lon, alt, gs, trk, vs, t, r, , , , , , , altg] = x;
    const rt = B.routes[cs]; if (!rt || !rt.ok || !rt.ap?.length) continue;
    const o = rt.ap[0], dd = rt.ap[rt.ap.length - 1];
    const dM = dist(MEX.la, MEX.lo, lat, lon);
    const p = { hex, cs, lat, lon, alt, gs, trk, vs, t, r, altg };
    if (dd.i === 'MMMX' && o.i !== 'MMMX') {
      if (alt === 'g') { if (dM < 3) arr.push({ p, cs, from: o, eta: now, st: 'Aterrizó', k: 'ok' }); continue; }
      const sp = Math.max(gs || 0, dM < 30 ? 140 : 250);
      const eta = now + (dM / sp * 60 * (dM < 40 ? 1.2 : 1.08) + (dM > 40 ? 6 : 2)) * 60e3;
      const st = dM < 8 && alt < 9500 ? 'Aterrizando' : dM < 35 && alt < 13000 ? 'En aproximación' : 'En vuelo';
      const tot = o.la != null ? dist(o.la, o.lo, MEX.la, MEX.lo) : null;
      arr.push({ p, cs, from: o, eta, st, k: st === 'En vuelo' ? '' : 'go', pct: tot ? Math.max(0, Math.min(100, (1 - dM / tot) * 100)) : null });
      const il = ilsFor({ ...p, alt: alt === 'g' ? 'g' : alt }, 'MMMX'); if (il) fin.push({ p, cs, from: o, il });
    } else if (o.i === 'MMMX' && dd.i !== 'MMMX') {
      if (alt === 'g') { if (dM < 3) dep.push({ p, cs, to: dd, sort: -1, st: gs > 6 ? 'Rodando' : 'En plataforma', k: gs > 6 ? 'go' : '' }); continue; }
      if (dM > 220) continue;
      const mins = dM / Math.max(gs || 200, 140) * 60 * 1.1 + 2;
      const tot = dd.la != null ? dist(MEX.la, MEX.lo, dd.la, dd.lo) : null;
      dep.push({ p, cs, to: dd, sort: mins, tko: now - mins * 60e3, st: dM < 12 ? 'Despegando' : 'Despegó', k: 'ok', pct: tot ? Math.max(0, Math.min(100, dM / tot * 100)) : null });
    }
  }
  arr.sort((a, b) => a.eta - b.eta); dep.sort((a, b) => a.sort - b.sort); fin.sort((a, b) => a.il.d - b.il.d);
  return { arr, dep, fin };
}
const flap = (txt, key) => { const prev = B.last[key]; B.last[key] = txt; return `<span class="fl${prev != null && prev !== txt ? ' flip' : ''}">${esc(txt)}</span>`; };
function boardPaint() {
  const box = $('#board'); if (!box) return;
  const { arr, dep, fin } = boardRows();
  const tabs = [['arr', 'Llegadas', arr.length], ['dep', 'Salidas', dep.length], ['fin', 'Finales ILS', fin.length]];
  let body;
  if (!B.data) body = `<div class="brd-empty">${B.err ? 'No llegaron datos del radar. Intenta en un momento.' : 'Leyendo el radar de MEX…'}</div>`;
  else if (B.tab === 'fin') body = fin.length ? `<div class="fin">${fin.map((f) => { const t = ilsTxt(f.il); return `<button class="fin-i" data-bh="${esc(f.p.hex)}">${ilsSvg(f.il, 92)}<span><b class="b6">${esc(f.cs)}</b><em>Pista ${esc(f.il.rwy)} · ${n0(f.il.d, 1)} NM</em><i class="ilsk ${t.kind}">${t.kind === 'ok' ? 'Centrado' : t.kind === 'alto' ? 'Va alto' : 'Va bajo'}</i><small>${esc(t.v)}</small></span></button>`; }).join('')}</div>` : `<div class="brd-empty">Ningún avión en final a MEX ahora. Cuando uno esté a menos de 15 NM y alineado con la pista, aquí ves si va alto, bajo o centrado.</div>`;
  else {
    const ls = B.tab === 'arr' ? arr : dep;
    body = ls.length ? `<div class="brd-h"><span>${B.tab === 'arr' ? 'Hora est.' : 'Despegue'}</span><span>Vuelo</span><span>${B.tab === 'arr' ? 'Desde' : 'Hacia'}</span><span>Estado</span></div>` + ls.slice(0, 40).map((x) => {
      const tm = B.tab === 'arr' ? hm(x.eta) : x.tko ? hm(x.tko) : '--:--';
      return `<button class="brd-r" data-bh="${esc(x.p.hex)}">${flap(tm, x.p.hex + 't')}<span class="b6 cs">${esc(x.cs)}</span>${flap(city(B.tab === 'arr' ? x.from : x.to).toUpperCase(), x.p.hex + 'c')}<span class="st ${x.k}">${flap(x.st.toUpperCase(), x.p.hex + 's')}${x.pct != null ? `<i class="rbar" aria-hidden="true"><i style="width:${x.pct.toFixed(0)}%"></i></i>` : ''}</span></button>`;
    }).join('') : `<div class="brd-empty">${B.tab === 'arr' ? 'No encontré llegadas a MEX en el radar ahora.' : 'No encontré salidas de MEX en el radar ahora.'}</div>`;
  }
  box.innerHTML = `<div class="brd-tabs">${tabs.map(([k, t, n]) => `<button data-btab="${k}" class="${B.tab === k ? 'on' : ''}">${t}${B.data ? ` <small>${n}</small>` : ''}</button>`).join('')}</div>
    <div class="brd">${body}</div>
    <p class="foot" style="margin:12px 4px 0">Horas estimadas con la distancia y la velocidad que marca el radar en vivo${B.at ? ' (leído a las ' + hm(B.at) + ')' : ''}. No son los horarios de las aerolíneas. Rutas: adsb.lol y adsbdb, pueden tener errores. Solo vuelos que ya transmiten ADS-B dentro de unos 460 km.</p>`;
}
function boardOpen() {
  C.setOverlay('modal');
  C.modal(`<div class="mh"><h3><span class="b6">MEX</span> · Llegadas y salidas</h3><button class="link" data-x>Cerrar</button></div><p class="muted" style="margin:-4px 0 12px">Aeropuerto Internacional de la Ciudad de México</p><div id="board"></div>`);
  $('#modalcard').classList.add('wide');
  boardPaint(); boardLoad();
  clearInterval(B.t); B.t = setInterval(() => { if ($('#modal').hidden || !$('#board')) { clearInterval(B.t); $('#modalcard').classList.remove('wide'); return; } boardLoad(); }, 15000);
}
document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-btab]'); if (t) { B.tab = t.dataset.btab; boardPaint(); return; }
  const r = e.target.closest('[data-bh]');
  if (r && $('#board')) {
    const x = (B.data?.ac || []).find((a) => a[0] === r.dataset.bh); if (!x) return;
    C.closeModal(); $('#modalcard').classList.remove('wide');
    location.hash = '#radar';
    const m = C.map();
    if (m && C.ready()) { m.jumpTo({ center: [x[3], x[2]], zoom: Math.max(m.getZoom(), 9.5) }); }
    C.ingest?.(B.data); setTimeout(() => C.select(x[0], true), 150);
  }
});
$('#b-board')?.addEventListener('click', boardOpen);

// ================= REPETICIÓN DEL CIELO =================
const R = { on: false, frames: [], t: 0, t0: 0, t1: 0, play: false, speed: 60, src: '', raf: 0, last: 0, loading: false, gapMsg: '' };
function parseServer(fr) { return fr.map((f) => ({ t: f.t, ac: (f.ac || []).map((x) => ({ hex: x[0], cs: x[1], lat: x[2], lon: x[3], alt: x[4], gs: x[5], trk: x[6], t: x[7] })) })); }
async function fromTraces() {
  const m = C.map(), c = m && C.ready() ? m.getCenter() : { lat: prefs.view.lat, lng: prefs.view.lng };
  const list = [...C.planes.values()].filter((p) => p.alt !== 'g').map((p) => ({ p, d: dist(c.lat, c.lng, p.lat, p.lon) })).sort((a, b) => a.d - b.d).slice(0, 36).map((x) => x.p);
  const tr = [];
  let k = 0;
  const work = async () => { while (k < list.length) { const p = list[k++]; try { const d = await api({ a: 'trace', hex: p.hex }); if (d.pts?.length > 1) tr.push({ p, pts: d.pts }); } catch {} replayBar(`Juntando recorridos… ${Math.min(k, list.length)} de ${list.length}`); } };
  await Promise.all([work(), work(), work(), work()]);
  const now = Date.now(), t0 = now - 60 * 60e3, frames = [];
  for (let t = t0; t <= now; t += 30e3) {
    const ac = [];
    for (const { p, pts } of tr) {
      if (t < pts[0][0] || t > pts[pts.length - 1][0] + 60e3) continue;
      let i = pts.findIndex((q) => q[0] > t); if (i < 0) i = pts.length; const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i)];
      const f = b[0] > a[0] ? Math.min(1, (t - a[0]) / (b[0] - a[0])) : 0;
      const la = a[1] + (b[1] - a[1]) * f, lo = a[2] + (b[2] - a[2]) * f;
      const al = a[3] === 'g' || b[3] === 'g' ? (f < 0.5 ? a[3] : b[3]) : a[3] + (b[3] - a[3]) * f;
      const trk = Math.abs(b[1] - a[1]) + Math.abs(b[2] - a[2]) > 1e-5 ? brg(a[1], a[2], b[1], b[2]) : (p.trk || 0);
      ac.push({ hex: p.hex, cs: p.cs, lat: la, lon: lo, alt: al, gs: a[4], trk, t: p.t });
    }
    frames.push({ t, ac });
  }
  return frames;
}
function frameAt(t) {
  const F = R.frames; if (!F.length) return { ac: [] };
  let lo = 0, hi = F.length - 1;
  if (t <= F[0].t) return F[0]; if (t >= F[hi].t) return F[hi];
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (F[m].t <= t) lo = m; else hi = m; }
  const a = F[lo], b = F[hi], span = b.t - a.t;
  if (span > 150e3) { R.gapMsg = t - a.t < 75e3 ? '' : 'Sin grabación en este rato'; return t - a.t < 75e3 ? a : { ac: [] }; }
  R.gapMsg = '';
  const f = (t - a.t) / span, bm = new Map(b.ac.map((x) => [x.hex, x]));
  return { ac: a.ac.map((x) => { const y = bm.get(x.hex); if (!y) return f < 0.5 ? x : null; const dt = adiff(y.trk ?? 0, x.trk ?? 0); return { ...x, lat: x.lat + (y.lat - x.lat) * f, lon: x.lon + (y.lon - x.lon) * f, alt: typeof x.alt === 'number' && typeof y.alt === 'number' ? x.alt + (y.alt - x.alt) * f : x.alt, trk: ((x.trk ?? 0) + dt * f + 360) % 360 }; }).filter(Boolean) };
}
function replayDraw() {
  const m = C.map(); if (!m || !C.ready()) return;
  const fr = frameAt(R.t), feats = [];
  for (const x of fr.ac) {
    if (x.alt === 'g' && !prefs.ground) continue;
    const f = window.Siluetas.familia(x.t, '', false);
    feats.push({ type: 'Feature', geometry: { type: 'Point', coordinates: [x.lon, x.lat] }, properties: { id: x.hex, rot: x.trk || 0, f, s: window.Siluetas.TAM[f] || 1, alt: x.alt === 'g' ? -1 : (x.alt ?? 0), sel: 0, em: 0, lb: x.cs || x.hex.toUpperCase(), sk: x.alt === 'g' ? 0 : (x.alt || 0) } });
  }
  m.getSource('ac')?.setData({ type: 'FeatureCollection', features: feats });
  $('#count').textContent = `${n0(feats.length)} aviones`;
  R.cur = fr;
  replayBar();
}
function replayBar(msg) {
  const b = $('#replay'); if (!R.on) { b.hidden = true; return; }
  b.hidden = false;
  if (msg || R.loading) { b.innerHTML = `<div class="rp-load"><div class="spin sm"></div><span>${esc(msg || 'Preparando la repetición…')}</span><button class="link" data-rp="live">Volver a en vivo</button></div>`; return; }
  const ago = Math.round((Date.now() - R.t) / 60e3);
  const sl = b.querySelector('input[type=range]');
  const head = `<b>${hm(R.t)}</b><small>${R.gapMsg ? esc(R.gapMsg) : ago < 1 ? 'Ahora' : 'hace ' + (ago < 60 ? ago + ' min' : Math.floor(ago / 60) + ' h ' + String(ago % 60).padStart(2, '0'))}</small>`;
  if (sl && b.dataset.k === R.src) { sl.value = R.t; b.querySelector('.rp-time').innerHTML = head; b.querySelector('[data-rp="play"] use').setAttribute('href', R.play ? '#i-pause' : '#i-play'); for (const s of b.querySelectorAll('[data-rps]')) s.classList.toggle('on', +s.dataset.rps === R.speed); return; }
  b.dataset.k = R.src;
  b.innerHTML = `<div class="rp-top"><button class="rp-play" data-rp="play" aria-label="Reproducir o pausar"><svg><use href="${R.play ? '#i-pause' : '#i-play'}"/></svg></button><div class="rp-time">${head}</div>
    <div class="seg rp-sp">${[[60, '×60'], [300, '×300']].map(([v, t]) => `<button data-rps="${v}" class="${R.speed === v ? 'on' : ''}">${t}</button>`).join('')}</div><button class="rp-live" data-rp="live">En vivo</button></div>
    <input type="range" min="${R.t0}" max="${R.t1}" step="15000" value="${R.t}" aria-label="Momento de la repetición">
    <div class="rp-foot"><span>${hm(R.t0)}</span><small>${R.src === 'rec' ? 'Grabado en Cabina, cielo de MEX' : 'Últimos 60 min de los aviones que ves ahora'}</small><span>${hm(R.t1)}</span></div>`;
}
function loop(ts) {
  if (!R.on) return;
  R.raf = requestAnimationFrame(loop);
  if (!R.play) { R.last = ts; return; }
  const dt = R.last ? Math.min(250, ts - R.last) : 0; R.last = ts;
  R.t += dt * R.speed;
  if (R.t >= R.t1) { R.t = R.t1; R.play = false; }
  if (!loop.k || ts - loop.k > 90) { loop.k = ts; replayDraw(); }
}
async function replayOpen() {
  if (C.noMap()) { C.toast('La repetición necesita el mapa', 'Este navegador no dibuja el mapa.', 'var(--orange)'); return; }
  if (R.on) return replayClose();
  C.setOverlay('replay'); C.closeSheet();
  R.on = true; R.loading = true; C.frozen = true; R.play = false; R.frames = [];
  document.body.classList.add('replaying'); $('#b-replay').classList.add('on');
  replayBar('Buscando la grabación…');
  let fr = [];
  try { const d = await api({ a: 'replay', h: 3, step: 1 }); fr = parseServer(d.frames || []); } catch {}
  if (!R.on) return;
  if (fr.length >= 6 && fr[fr.length - 1].t - fr[0].t > 15 * 60e3 && Date.now() - fr[fr.length - 1].t < 20 * 60e3) {
    R.src = 'rec';
    const m = C.map(), c = m.getCenter();
    if (dist(c.lat, c.lng, MEX.la, MEX.lo) > 230) m.jumpTo({ center: [MEX.lo, MEX.la], zoom: 8 });
  } else { R.src = 'trace'; fr = await fromTraces(); }
  if (!R.on) return;
  R.loading = false;
  if (!fr.length || !fr.some((f) => f.ac.length)) { replayBar(); replayClose(); C.toast('No hay nada que repetir aquí', 'No pude juntar recorridos de los aviones de esta zona.', 'var(--orange)'); return; }
  { const k = fr.findIndex((f) => f.ac.length >= 3); if (k > 0) fr = fr.slice(k); }
  R.frames = fr; R.t0 = fr[0].t; R.t1 = fr[fr.length - 1].t;
  R.t = R.t0; R.play = true; R.speed = R.src === 'rec' ? 300 : 60; R.last = 0;
  m0Trail();
  replayDraw(); cancelAnimationFrame(R.raf); R.raf = requestAnimationFrame(loop);
}
// quita del mapa lo que es de ahora (recorrido, línea de rumbo, sombras, luces y conos de pista) para no mezclarlo con lo grabado
function m0Trail() { const m = C.map(); for (const s of ['trail', 'rt', 'lead', 'fx', 'conos']) m?.getSource(s)?.setData(empty); }
function replayClose() {
  R.on = false; R.play = false; cancelAnimationFrame(R.raf); C.frozen = false;
  document.body.classList.remove('replaying'); $('#b-replay').classList.remove('on'); $('#replay').hidden = true; $('#replay').dataset.k = '';
  C.render();
}
function pick(hex) {
  const x = R.cur?.ac?.find((a) => a.hex === hex); if (!x) return;
  C.toast(x.cs || x.hex.toUpperCase(), `${C.tipoNombre(x.t, '')} · ${C.altTxt(typeof x.alt === 'number' ? Math.round(x.alt / 25) * 25 : x.alt)} · ${x.gs ? x.gs + ' kt' : ''} a las ${hm(R.t)}`, 'var(--navy)');
}
$('#b-replay')?.addEventListener('click', replayOpen);
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-rp]');
  if (b) { if (b.dataset.rp === 'live') replayClose(); if (b.dataset.rp === 'play') { if (R.t >= R.t1) R.t = R.t0; R.play = !R.play; R.last = 0; replayBar(); } return; }
  const s = e.target.closest('[data-rps]'); if (s) { R.speed = +s.dataset.rps; replayBar(); }
});
document.addEventListener('input', (e) => { if (e.target.closest('#replay') && e.target.type === 'range') { R.t = +e.target.value; R.play = false; replayDraw(); } });
addEventListener('hashchange', () => { if (R.on && !/^#radar|^$/.test(location.hash)) replayClose(); });

window.Cielo = { layers, ilsCard, ilsFor, notamHtml, plan: planPage, pick, board: boardOpen, replay: replayOpen };
if (C.ready()) layers();
if (location.hash === '#esc-plan') planPage();
if (/^#atis-/.test(location.hash)) window.Atis?.show(location.hash.slice(1));
})();
