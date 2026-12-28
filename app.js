{
'use strict';
const VER = 73;
window.CABINA_VER = VER;
const API = 'https://amloxigjxnyhikfyoqae.supabase.co/functions/v1/cabina';
const KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFtbG94aWdqeG55aGlrZnlvcWFlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY5NTE3NzAsImV4cCI6MjExMjUyNzc3MH0.0a5SRoJ99h-7galmSHGHQqHOPWeQ6vbYG79bgz723JQ';
const $ = (s, r = document) => r.querySelector(s);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const store = {
  get(k, d) { try { const v = localStorage.getItem('cabina-' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('cabina-' + k, JSON.stringify(v)); } catch {} },
};
const N = window.Nucleo;
window.Cabina = { API, KEY, store, esc, $ };

// ---------- preferencias ----------
const prefs = Object.assign({
  labels: true, ground: false, altColor: true, showHome: true, base: 'plano', night: true,
  useLoc: false, home: null, homeElev: 2240, alertKm: 8,
  rules: { types: ['A388', 'B748', 'B744', 'B789', 'B77W'], emerg: true, mil: false, heli: false, cs: [], reg: [], near: false, raroFinal: true, mmmxCat: true, mmmxPista: true },
  autolog: true, notif: false, units: 'ft', hora: 'ambas', sonidos: false,
  view: { lng: -99.072, lat: 19.436, z: 9.2 },
}, store.get('prefs', {}));
if (!prefs.v15) { if (prefs.base === 'relieve') prefs.base = 'plano'; prefs.v15 = 1; } // relieve y satélite ahora son opcionales
if (!prefs.v10) { prefs.altColor = true; prefs.base = prefs.base || 'relieve'; prefs.night = true; prefs.v10 = 1; }
prefs.rules = Object.assign({ types: [], emerg: true, mil: false, heli: false, cs: [], reg: [], near: false, raroFinal: true, mmmxCat: true, mmmxPista: true }, prefs.rules || {});
const savePrefs = () => store.set('prefs', prefs);
window.Cabina.prefs = prefs; window.Cabina.savePrefs = savePrefs;
// cuatro sonidos sintetizados (tope, campana, ruido de radio, tic); apagados por defecto y en modo ambiente,
// así respetan el interruptor de silencio del iPhone. Envolventes con rampa para que no truenen.
const SND = (() => {
  let ctx = null;
  const ac = () => { if (!ctx) { try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch {} ctx = new (window.AudioContext || window.webkitAudioContext)(); } if (ctx.state === 'suspended') ctx.resume(); return ctx; };
  const tone = (c, t, f, type, peak, dur) => { const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + 0.02); };
  const play = {
    detent: (c, t) => tone(c, t, 1750, 'triangle', 0.04, 0.03),
    tick: (c, t) => tone(c, t, 2600, 'sine', 0.025, 0.02),
    chime: (c, t) => { tone(c, t, 880, 'sine', 0.045, 0.45); tone(c, t + 0.09, 1320, 'sine', 0.035, 0.5); },
    squelch: (c, t) => { const n = Math.floor(c.sampleRate * 0.12), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; const src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); src.buffer = b; f.type = 'bandpass'; f.frequency.value = 1800; f.Q.value = 0.8; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.03, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12); src.connect(f).connect(g).connect(c.destination); src.start(t); },
  };
  return (k) => { if (!prefs.sonidos || document.hidden || !play[k]) return; try { const c = ac(); play[k](c, c.currentTime + 0.01); } catch {} };
})();
window.Cabina.snd = SND;
document.addEventListener('change', (e) => { if (e.target.matches?.('input.sw')) SND('detent'); });

// ---------- utilidades ----------
const R_NM = 3440.065;
const rad = (d) => d * Math.PI / 180, deg = (r) => r * 180 / Math.PI;
function distNm(a, b, c, d) { const p1 = rad(a), p2 = rad(c), dp = rad(c - a), dl = rad(d - b); const h = Math.sin(dp / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) ** 2; return 2 * R_NM * Math.asin(Math.min(1, Math.sqrt(h))); }
function bearing(a, b, c, d) { const y = Math.sin(rad(d - b)) * Math.cos(rad(c)); const x = Math.cos(rad(a)) * Math.sin(rad(c)) - Math.sin(rad(a)) * Math.cos(rad(c)) * Math.cos(rad(d - b)); return (deg(Math.atan2(y, x)) + 360) % 360; }
const card8 = (b) => ['norte', 'noreste', 'este', 'sureste', 'sur', 'suroeste', 'oeste', 'noroeste'][Math.round(b / 45) % 8];
const fmt = (n, d = 0) => n == null || isNaN(n) ? '—' : Number(n).toLocaleString('es-MX', { maximumFractionDigits: d, minimumFractionDigits: d });
// altitud barométrica: con QNH abajo de la altitud de transición de México (18,500 ft), nivel de vuelo arriba
const TA = 18500;
const altTxt = (a) => a === 'g' ? 'En tierra' : a == null ? '—' : a >= TA ? 'FL' + String(Math.round(a / 100)).padStart(3, '0') : fmt(a) + ' ft';
const altM = (a) => a === 'g' || a == null ? '' : fmt(a * 0.3048) + ' m';
function airline(cs) { const p = (cs || '').slice(0, 3); return /^[A-Z]{3}\d/.test(cs || '') ? (AEROLINEAS[p] || '') : ''; }
function tipoNombre(t, desc) { return TIPOS[t] || (desc ? desc.replace(/\b([A-Z])([A-Z]+)\b/g, (m, a, b) => a + b.toLowerCase()) : '') || t || 'Tipo desconocido'; }
function timeAgo(ts) { const s = (Date.now() - ts) / 1000; if (s < 60) return 'hace un momento'; if (s < 3600) return `hace ${Math.round(s / 60)} min`; if (s < 86400) return `hace ${Math.round(s / 3600)} h`; return new Date(ts).toLocaleDateString('es-MX', { day: 'numeric', month: 'short' }); }
// red: una sola petición en vuelo por dirección (las repetidas esperan la misma respuesta) y, si se configura
// un nodo propio (receptor SDR con el mismo contrato que la función cabina), se usa primero y la nube queda de respaldo
const enVuelo = new Map();
const bases = () => [prefs.nodo, API].filter((x, i, a) => x && /^https:\/\//.test(x) && a.indexOf(x) === i);
async function api(params, body, ms = 15000) {
  const qs = '?' + new URLSearchParams(params);
  const key = body ? null : qs;
  if (key && enVuelo.has(key)) return enVuelo.get(key);
  const run = (async () => {
    let err;
    for (const base of bases()) {
      const ctl = new AbortController(); const to = setTimeout(() => ctl.abort(), ms);
      try {
        const own = base === API;
        const r = await fetch(base + qs, { method: body ? 'POST' : 'GET', headers: own ? { Authorization: 'Bearer ' + KEY, apikey: KEY, ...(body ? { 'Content-Type': 'application/json' } : {}) } : (body ? { 'Content-Type': 'application/json' } : {}), body: body ? JSON.stringify(body) : undefined, cache: 'no-store', signal: ctl.signal });
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(j.error || ('HTTP ' + r.status));
        return j;
      } catch (e) { err = e; if (base !== API) diag('nodo', null, String(e.message || e)); } finally { clearTimeout(to); }
    }
    throw err || new Error('sin red');
  })();
  if (key) { enVuelo.set(key, run); run.finally(() => enVuelo.delete(key)).catch(() => {}); }
  return run;
}
window.Cabina.api = api;
window.Cabina.toast = (a, b) => { toast._hex = null; toast(a, b); };
// diagnóstico: últimos 100 eventos de red y de datos, en memoria
const DIAG = [];
function diag(k, ms, info) { DIAG.push({ t: Date.now(), k, ms: ms == null ? null : Math.round(ms), info: info == null ? '' : String(info).slice(0, 140) }); if (DIAG.length > 100) DIAG.shift(); }
window.Cabina.diag = diag; window.Cabina.DIAG = DIAG;
// latido: una línea que solo se mueve cuando llega una lectura válida
function beat() { const b = document.getElementById('beat'); if (!b) return; b.getAnimations().forEach((a) => a.cancel()); if (calmMQ.matches) return; b.animate([{ transform: 'scaleX(0)', opacity: 1 }, { transform: 'scaleX(1)', opacity: 0.25 }], { duration: 900, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)', fill: 'forwards' }); }
const calmMQ = matchMedia('(prefers-reduced-motion: reduce)');
window.Cabina.tipoNombre = (t, d) => tipoNombre(t, d);
function toast(title, sub, color) {
  if (document.getElementById('tour')) return;
  const t = $('#toast');
  t.innerHTML = `<div class="tic" style="background:${color || 'var(--ink)'}"><svg><use href="#i-bell"/></svg></div><div><b>${esc(title)}</b><small>${esc(sub || '')}</small></div>`;
  t.hidden = false; clearTimeout(toast._t); toast._t = setTimeout(() => { t.hidden = true; }, 6000);
  t.onclick = () => { t.hidden = true; if (toast._hex) select(toast._hex, true); };
}
function vibrate() { try { if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return; navigator.vibrate && navigator.vibrate([60, 40, 60]); } catch {} }

// ---------- router ----------
const views = ['inicio', 'radar', 'atis', 'bitacora', 'escuela', 'ajustes'];
// la escuela (temario, tarjetas, tablero) se carga al entrar; el service worker la deja lista sin conexión
const lazyJs = {};
function cargarJs(src) { return lazyJs[src] || (lazyJs[src] = new Promise((ok, ko) => { const el = document.createElement('script'); el.src = src + '?v=' + VER; el.onload = ok; el.onerror = () => { delete lazyJs[src]; ko(new Error(src)); }; document.body.appendChild(el); })); }
async function cargaEscuela(h) {
  const box = $('#esc'); if (box && !box.children.length) box.innerHTML = '<div class="skl" style="height:72px;margin-top:24px"></div><div class="skl" style="height:180px"></div><div class="skl" style="height:220px"></div>';
  try { for (const f of ['school.js', 'panel.js', 'tablero.js', 'plan.js', 'practica.js', 'oido.js', 'hoy.js', 'escuela.js']) await cargarJs(f); if (current === 'escuela' && window.Escuela) window.Escuela.show((location.hash || '#escuela').slice(1)); }
  catch { if (box) box.innerHTML = '<div class="empty"><b>No se pudo abrir la escuela</b>Revisa la conexión y vuelve a intentar.<br><button class="btn" onclick="location.reload()">Volver a intentar</button></div>'; }
}
function route() {
  const h = (location.hash || '#inicio').slice(1);
  const v = views.includes(h) ? h : (h.startsWith('esc') ? 'escuela' : h.startsWith('atis') ? 'atis' : 'radar');
  for (const s of document.querySelectorAll('.view')) s.hidden = s.dataset.v !== v;
  const tab = v === 'bitacora' || v === 'ajustes' ? 'inicio' : v; document.body.classList.toggle('en-inicio', v === 'inicio'); if (v === 'inicio') window.Inicio?.muestra(); if (v === 'radar' && mapReady) setTimeout(() => tour(false), 900);
  for (const a of document.querySelectorAll('.tabs a')) a.classList.toggle('on', a.dataset.t === tab);
  if (v === 'atis' && window.Atis) window.Atis.show(h);
  if (v === 'radar' && current !== 'radar' && window.clearSearch) window.clearSearch();
  if (v === 'radar' && map) setTimeout(() => map.resize(), 30);
  if (v === 'bitacora') renderBit();
  if (v === 'ajustes') renderAj();
  if (v === 'escuela') { if (window.Escuela) window.Escuela.show(h); else cargaEscuela(h); } else window.Tablero?.stop();
  current = v;
  window.Cabina.hoja?.();
}
let current = 'radar';
// el ícono viejo abre en el radar; al abrir la app siempre sale el inicio
if (location.hash === '#radar' && !document.referrer && performance.getEntriesByType('navigation')[0]?.type === 'navigate') history.replaceState(null, '', '#inicio');
addEventListener('hashchange', route);

// ---------- mapa ----------
let map = null, mapReady = false, noMap = false;
const ICON_PATHS = {
  jet: 'M32 3c2.2 0 3.4 2.6 3.4 6v13l23 13v5l-23-6v15l7 5v4l-10.4-3-10.4 3v-4l7-5V34l-23 6v-5l23-13V9c0-3.4 1.2-6 3.4-6z',
  pesado: 'M32 2c2.8 0 4.2 3 4.2 7v12l25 15v6l-25-7v14l8 6v4l-12.2-3.5L19.8 59.5v-4l8-6V35l-25 7v-6l25-15V9c0-4 1.4-7 4.2-7z',
  cuatri: 'M32 2c2.8 0 4.2 3 4.2 7v12l25 15v6l-25-7v14l8 6v4l-12.2-3.5L19.8 59.5v-4l8-6V35l-25 7v-6l25-15V9c0-4 1.4-7 4.2-7zM44 27h3.4v8H44zM52 32h3.4v8H52zM16.6 27H20v8h-3.4zM8.6 32H12v8H8.6z',
  ejecutivo: 'M32 4c1.8 0 2.8 2.4 2.8 5.5V25l19 11v4.5l-19-5.5v11l6 4.5v3.5L32 52l-8.8 2.5V51l6-4.5v-11l-19 5.5V36l19-11V9.5C29.2 6.4 30.2 4 32 4zM36 40h5v6h-5zM23 40h5v6h-5z',
  helice: 'M32 6c1.8 0 2.8 2 2.8 4v10h24v6l-24 2v18h8v4H21.2v-4h8V28l-24-2v-6h24V10c0-2 1-4 2.8-4zM22 3h20v2.4H22z',
  heli: 'M32 13a8 8 0 1 1 0 17 8 8 0 1 1 0-17zM30.6 28h2.8v24h-2.8zM24 50h16v3H24zM8.5 19.6l1.6-2.2 45.4 26.9-1.6 2.2zM53.9 17.4l1.6 2.2-45.4 26.9-1.6-2.2z',
};
function makeIcon(path, size = 64) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const x = c.getContext('2d'); x.scale(size / 64, size / 64);
  x.fillStyle = '#000'; x.fill(new Path2D(path));
  return x.getImageData(0, 0, size, size);
}
const INK_COLOR = () => ['case', ['==', ['get', 'alt'], -1], '#8e8e93', noche() ? '#D5DDE5' : '#1B2330'];
const acColor = () => ['case', ['==', ['get', 'em'], 1], noche() ? '#f07a72' : '#c4262b', ['==', ['get', 'sel'], 1], noche() ? '#ffffff' : '#0E1217', prefs.altColor ? ALT_COLOR() : INK_COLOR()];
// paleta de altitud de Cabina: ámbar cerca del suelo, azul marino en crucero
const ALT_STOPS = [[0, '#e8930c'], [6000, '#e0631d'], [14000, '#c93a5c'], [22000, '#8e3fb8'], [31000, '#3a5bd6'], [41000, '#14265a']];
const ALT_STOPS_N = [[0, '#f0a640'], [6000, '#ee7a45'], [14000, '#e2687f'], [22000, '#b884e6'], [31000, '#7fa0f2'], [41000, '#c2d2f7']];
const ALT_COLOR = () => ['interpolate', ['linear'], ['get', 'alt'], -1, '#9aa0a6', ...(noche() ? ALT_STOPS_N : ALT_STOPS).flat()];
const STYLE_URL = 'https://tiles.openfreemap.org/styles/positron';
const FALLBACK_STYLE = {
  version: 8, glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
  sources: { osm: { type: 'raster', tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'], tileSize: 256, maxzoom: 19, attribution: '© OpenStreetMap' } },
  layers: [{ id: 'osm', type: 'raster', source: 'osm', paint: { 'raster-saturation': -0.85, 'raster-brightness-min': 0.12, 'raster-contrast': -0.1 } }],
};
function initMap() {
  if (!window.maplibregl) { $('#mapveil span').textContent = 'No se pudo cargar el mapa'; return; }
  let fellBack = false;
  const veil = (t) => { const v = $('#mapveil span'); if (v && !mapReady) v.textContent = t; };
  try { const c = document.createElement('canvas'); if (!(c.getContext('webgl2') || c.getContext('webgl'))) { noMap = true; $('#mapveil').classList.add('nomap'); $('#mapveil').innerHTML = '<div class="nm-hd"><b>Radar 2D</b><small>Este navegador no dibuja el mapa (le falta WebGL); el radar polar usa los mismos datos en vivo. Toca un eco o un vuelo.</small></div><canvas id="r2d" width="720" height="720" aria-label="Radar polar con los aviones cercanos"></canvas><div class="group" id="nomaplist"><div class="item"><span class="t"><small>Buscando aviones…</small></span></div></div>'; poll(); return; } } catch {}
  const aRadar2d = () => { if (noMap) return; noMap = true; mapReady = false; diag('webgl', null, 'contexto perdido'); $('#mapveil').classList.remove('off'); $('#mapveil').classList.add('nomap'); $('#mapveil').innerHTML = '<div class="nm-hd"><b>Radar 2D</b><small>El mapa se detuvo (el teléfono liberó la memoria de gráficos). El radar polar sigue con los mismos datos en vivo.</small></div><canvas id="r2d" width="720" height="720" aria-label="Radar polar con los aviones cercanos"></canvas><div class="group" id="nomaplist"></div>'; poll(); };
  try {
  map = new maplibregl.Map({
    container: 'map', style: STYLE_URL, center: [prefs.view.lng, prefs.view.lat], zoom: prefs.view.z,
    attributionControl: { compact: true, customAttribution: 'Vuelos: airplanes.live · <a href="https://adsb.fi" target="_blank">adsb.fi</a> · adsb.lol' },
    pitchWithRotate: false, dragRotate: false, maxZoom: 15.5, minZoom: 3,
  });
  } catch (e) { veil('No se pudo abrir el mapa: ' + (e && e.message || e)); $('#mapveil .spin')?.remove(); return; }
  map.touchZoomRotate.disableRotation();
  let lastErr = '';
  setTimeout(() => { if (!mapReady) veil('El mapa tarda en cargar. Revisa tu conexión.' + (lastErr ? ' (' + lastErr + ')' : '')); }, 18000);
  const fb = setTimeout(() => { if (!mapReady && !fellBack) { fellBack = true; map.setStyle(FALLBACK_STYLE); } }, 8000);
  map.on('error', (e) => { lastErr = String(e?.error?.message || '').slice(0, 120); if (!mapReady && !fellBack && /style|fetch|Failed/i.test(String(e?.error?.message || ''))) { fellBack = true; map.setStyle(FALLBACK_STYLE); } });
  map.on('style.load', () => { clearTimeout(fb); setupLayers(); });
  // el teléfono puede quitar la memoria de gráficos un momento (al volver de otra app) y devolverla solo:
  // se esperan 4 s con la pantalla a la vista y solo si no regresa se cambia al radar 2D
  let perdido = 0;
  const esperaMapa = () => { clearTimeout(perdido); perdido = setTimeout(() => { if (document.hidden) return esperaMapa(); perdido = 0; aRadar2d(); }, 4000); };
  map.getCanvas().addEventListener('webglcontextlost', (e) => { e.preventDefault(); esperaMapa(); });
  map.getCanvas().addEventListener('webglcontextrestored', () => { clearTimeout(perdido); perdido = 0; });
  document.addEventListener('visibilitychange', () => { if (perdido && !document.hidden) esperaMapa(); });
  try { map.touchZoomRotate.disableRotation(); map.keyboard.disableRotation?.(); } catch {}
  map.on('moveend', () => { const c = map.getCenter(); prefs.view = { lng: +c.lng.toFixed(4), lat: +c.lat.toFixed(4), z: +map.getZoom().toFixed(2) }; savePrefs(); schedulePoll(700); });
  map.on('click', (e) => {
    const f = map.queryRenderedFeatures([[e.point.x - 14, e.point.y - 14], [e.point.x + 14, e.point.y + 14]], { layers: ['ac'] });
    if (f.length) { select(f[0].properties.id); }
    else {
      const a = map.queryRenderedFeatures([[e.point.x - 12, e.point.y - 12], [e.point.x + 12, e.point.y + 12]], { layers: ['apt-dot', 'apt-lbl'] });
      if (a.length) openApt(a[0].properties.i); else cieloVacio();
    }
    if (activeOverlay === 'layers' || activeOverlay === 'results') setOverlay(null);
  });
  // un dedo que arrastra el mapa suelta el seguimiento de la cámara
  map.on('dragstart', (e) => { if (e.originalEvent && camSeg) { camSeg = null; $('#recentrar').hidden = !sel; renderStrip(); } });
  let lp = null;
  map.on('touchstart', (e) => { if (e.originalEvent.touches.length !== 1) return; const ll = e.lngLat; lp = setTimeout(() => setHome(ll.lat, ll.lng), 650); });
  for (const ev of ['touchend', 'touchmove', 'movestart']) map.on(ev, () => clearTimeout(lp));
  map.on('contextmenu', (e) => setHome(e.lngLat.lat, e.lngLat.lng));
}
// tema: día por defecto (hueso claro); la noche solo se activa a mano
const noche = () => document.documentElement.dataset.tema === 'noche';
const PAL = {
  dia: { bg: '#f2f0eb', water: '#dfe6ec', wline: '#cfdae4', park: '#e5e9dd', aero: '#e6e5e8', bld: '#e7e4de', ink: '#1B2330', ink2: '#4a5260', halo: '#ffffff', home: '#4a5260' },
  noche: { bg: '#10151B', water: '#0b1720', wline: '#11212c', park: '#111915', aero: '#1a2029', bld: '#161c23', road: '#28313c', road2: '#1e252e', bound: '#3A4552', txt: '#8F9AA7', ink: '#E6EDF3', ink2: '#A9B4C0', halo: '#10151B', home: '#A9B4C0' },
};
const pal = () => noche() ? PAL.noche : PAL.dia;
const ORIG = new Map();
function setP(id, prop, v) { const k = id + '|' + prop; try { if (!ORIG.has(k)) ORIG.set(k, map.getPaintProperty(id, prop)); map.setPaintProperty(id, prop, v); } catch {} }
function resetP(id, prop) { const k = id + '|' + prop; if (ORIG.has(k)) try { map.setPaintProperty(id, prop, ORIG.get(k)); } catch {} }
// mapa base apagado: agua, parques y edificios en tonos bajos; de noche también calles y nombres
function tint() {
  try {
    const n = noche(), P = pal();
    for (const l of map.getStyle().layers || []) {
      const id = l.id.toLowerCase(), L = l.id;
      if (l.type === 'background') { setP(L, 'background-color', P.bg); continue; }
      if (l.type === 'raster' && L === 'osm') { if (n) { setP(L, 'raster-brightness-min', 0.86); setP(L, 'raster-brightness-max', 0.06); } else { resetP(L, 'raster-brightness-min'); resetP(L, 'raster-brightness-max'); } continue; }
      if (l.source !== 'openmaptiles') continue;
      if (l.type === 'fill' && /water|ocean|lake|river/.test(id)) setP(L, 'fill-color', P.water);
      else if (l.type === 'line' && /waterway|river/.test(id)) setP(L, 'line-color', P.wline);
      else if (l.type === 'fill' && /park|wood|forest|grass|green|landcover|nature|scrub/.test(id)) { setP(L, 'fill-color', P.park); setP(L, 'fill-opacity', 0.7); }
      else if (l.type === 'fill' && /aeroway|airport/.test(id)) setP(L, 'fill-color', P.aero);
      else if (l.type === 'fill' && /building/.test(id)) setP(L, 'fill-color', P.bld);
      else if (l.type === 'fill') { if (n) setP(L, 'fill-color', P.bg); else resetP(L, 'fill-color'); }
      else if (l.type === 'line') { if (n) setP(L, 'line-color', /boundary|admin/.test(id) ? P.bound : /motorway|trunk|primary|major/.test(id) ? P.road : P.road2); else resetP(L, 'line-color'); }
      else if (l.type === 'symbol') { if (n) { setP(L, 'text-color', P.txt); setP(L, 'text-halo-color', P.halo); } else { resetP(L, 'text-color'); resetP(L, 'text-halo-color'); } }
    }
    if (map.getLayer('relieve')) { setP('relieve', 'hillshade-shadow-color', n ? '#000000' : '#56688a'); setP('relieve', 'hillshade-highlight-color', n ? '#232c37' : '#ffffff'); setP('relieve', 'hillshade-accent-color', n ? '#0E1217' : '#56688a'); }
    if (map.getLayer('night')) setP('night', 'fill-color', n ? '#000000' : '#0d1f4a');
    ownColors();
  } catch {}
}
// capas propias: tinta y halo según el tema
function ownColors() {
  if (!map.getLayer('ac')) return;
  const P = pal(), H = noche() ? 'rgba(16,21,27,.92)' : 'rgba(255,255,255,.95)';
  for (const [id, pr, v] of [['home-fill', 'fill-color', P.home], ['home-line', 'line-color', P.home], ['home-pt', 'circle-color', P.halo], ['home-pt', 'circle-stroke-color', P.ink],
    ['me-halo', 'circle-color', P.ink], ['me', 'circle-color', P.ink], ['me', 'circle-stroke-color', P.halo], ['ac-sel', 'circle-color', P.ink], ['ac-ring', 'circle-stroke-color', P.ink],
    ['ac', 'icon-halo-color', P.halo], ['ac-lbl', 'text-color', P.ink2], ['ac-lbl', 'text-halo-color', H], ['ac-lbl-sel', 'text-color', P.ink], ['ac-lbl-sel', 'text-halo-color', H],
    ['apt-dot', 'circle-color', P.halo], ['apt-dot', 'circle-stroke-color', P.ink], ['apt-lbl', 'text-color', P.ink], ['apt-lbl', 'text-halo-color', H], ['rwy', 'line-color', noche() ? '#8F9AA7' : '#3d4a63'], ['lead', 'line-color', P.ink],
    ['iss', 'circle-stroke-color', P.halo], ['iss-lbl', 'text-halo-color', H], ['air-fir', 'line-color', P.ink2], ['cono-fill', 'fill-color', noche() ? '#e8b04a' : '#d08a12'], ['cono-eje', 'line-color', noche() ? '#e8b04a' : '#d08a12']]) if (map.getLayer(id)) setP(id, pr, v);
  setP('ac', 'icon-color', acColor());
}
function setTema(on) {
  document.documentElement.dataset.tema = on ? 'noche' : '';
  if (!on) delete document.documentElement.dataset.tema;
  try { localStorage.setItem('cabina-tema', on ? 'noche' : 'dia'); } catch {}
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', on ? '#0E1217' : '#eef2f6');
  const b = $('#b-tema'); if (b) { b.setAttribute('aria-pressed', String(!!on)); b.title = b.ariaLabel = on ? 'Volver al modo día' : 'Modo noche'; }
  const sw = $('#aj-tema'); if (sw) sw.checked = !!on;
  if (mapReady) tint();
  drawR2d();
}
// relieve, satélite y noche bajo los aviones
function firstTopLayer() {
  for (const l of map.getStyle().layers || []) if ((l.type === 'line' && /road|highway|transport|bridge|tunnel|rail|aeroway/i.test(l.id)) || l.type === 'symbol' || /building/i.test(l.id)) return l.id;
  return undefined;
}
function baseLayers() {
  try {
    const before = firstTopLayer();
    if (!map.getSource('dem')) map.addSource('dem', { type: 'raster-dem', tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'], encoding: 'terrarium', tileSize: 256, maxzoom: 13, attribution: 'Relieve: <a href="https://registry.opendata.aws/terrain-tiles/" target="_blank">Terrain Tiles (Mapzen, AWS)</a>' });
    if (!map.getSource('sat')) map.addSource('sat', { type: 'raster', tiles: ['https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2020_3857/default/g/{z}/{y}/{x}.jpg'], tileSize: 256, maxzoom: 15, attribution: '<a href="https://s2maps.eu" target="_blank">Sentinel-2 cloudless</a> de EOX (datos Copernicus 2020)' });
    if (!map.getLayer('sat')) map.addLayer({ id: 'sat', type: 'raster', source: 'sat', layout: { visibility: 'none' }, paint: { 'raster-saturation': -0.25, 'raster-brightness-min': 0.1, 'raster-contrast': -0.08, 'raster-opacity': 0.95 } }, before);
    if (!map.getLayer('relieve')) map.addLayer({ id: 'relieve', type: 'hillshade', source: 'dem', paint: { 'hillshade-exaggeration': ['interpolate', ['linear'], ['zoom'], 4, 0.55, 10, 0.4, 13, 0.25], 'hillshade-shadow-color': '#56688a', 'hillshade-highlight-color': '#ffffff', 'hillshade-accent-color': '#7d8aa3', 'hillshade-illumination-anchor': 'map' } }, before);
    if (!map.getSource('night')) map.addSource('night', { type: 'geojson', data: nightGeo() });
    if (!map.getLayer('night')) map.addLayer({ id: 'night', type: 'fill', source: 'night', paint: { 'fill-color': '#0d1f4a', 'fill-opacity': ['get', 'o'], 'fill-antialias': false } }, before);
  } catch (e) { console.warn('capas base', e); }
}
// zona de noche (y crepúsculo) a partir de la posición del sol
function sunPos(t = new Date()) {
  const start = Date.UTC(t.getUTCFullYear(), 0, 0), N = (t - start) / 864e5;
  const dec = 23.44 * Math.sin(2 * Math.PI * (284 + N) / 365);
  const B = 2 * Math.PI * (N - 81) / 364, eot = 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B);
  const utcH = t.getUTCHours() + t.getUTCMinutes() / 60 + t.getUTCSeconds() / 3600;
  return { dec, lon: -15 * (utcH - 12 + eot / 60) };
}
function nightGeo() {
  const { dec, lon: sl } = sunPos(), feats = [], d = rad(dec);
  for (const [h, o] of [[-0.83, 0.07], [-6, 0.05], [-12, 0.04]]) {
    const pts = [], sh = Math.sin(rad(h));
    for (let lo = -180; lo <= 180; lo += 2) {
      const H = rad(lo - sl), A = Math.sin(d), Bc = Math.cos(d) * Math.cos(H), Rr = Math.hypot(A, Bc), ph = Math.atan2(Bc, A);
      let la = Math.asin(Math.max(-1, Math.min(1, sh / Rr))) - ph;
      if (la > Math.PI / 2) la -= Math.PI; if (la < -Math.PI / 2) la += Math.PI;
      pts.push([lo, Math.max(-85, Math.min(85, deg(la)))]);
    }
    const pole = Math.sin(-d) < sh ? -85 : 85;
    pts.push([180, pole], [-180, pole], pts[0]);
    feats.push({ type: 'Feature', properties: { o }, geometry: { type: 'Polygon', coordinates: [pts] } });
  }
  return { type: 'FeatureCollection', features: feats };
}
setInterval(() => { if (mapReady && prefs.night && !document.hidden) map.getSource('night')?.setData(nightGeo()); }, 5 * 60e3);
function setupLayers() {
  for (const k of window.Siluetas.nombres) if (!map.hasImage('p-' + k)) map.addImage('p-' + k, window.Siluetas.draw(k, 128), { sdf: true, pixelRatio: 4 });
  baseLayers();
  const empty = { type: 'FeatureCollection', features: [] };
  const add = (id, src) => { if (!map.getSource(id)) map.addSource(id, src); };
  add('ac', { type: 'geojson', data: empty }); add('trail', { type: 'geojson', data: empty }); add('rt', { type: 'geojson', data: empty }); add('lead', { type: 'geojson', data: empty }); add('home', { type: 'geojson', data: empty }); add('me', { type: 'geojson', data: empty });
  add('apt', { type: 'geojson', data: aptGeo() }); add('iss', { type: 'geojson', data: empty });
  tint(); add('rwy', { type: 'geojson', data: rwyGeo() });
  if (!map.getLayer('rwy')) {
    map.addLayer({ id: 'rwy', type: 'line', source: 'rwy', minzoom: 9, layout: { 'line-cap': 'butt' }, paint: { 'line-color': '#3d4a63', 'line-opacity': ['interpolate', ['linear'], ['zoom'], 9, 0.5, 12, 0.9], 'line-width': ['interpolate', ['exponential', 2], ['zoom'], 9, ['*', ['get', 'w'], 0.004], 15, ['*', ['get', 'w'], 0.26]] } });
    map.addLayer({ id: 'apt-dot', type: 'circle', source: 'apt', filter: ['any', ['>=', ['get', 't'], 2], ['>=', ['zoom'], 7.5]], paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 4, ['match', ['get', 't'], 3, 3.5, 2, 2.6, 2], 10, ['match', ['get', 't'], 3, 6, 2, 5, 4]], 'circle-color': '#ffffff', 'circle-stroke-color': '#1B2330', 'circle-stroke-width': ['match', ['get', 't'], 3, 2, 1.5], 'circle-opacity': ['interpolate', ['linear'], ['zoom'], 11, 1, 12.5, 0], 'circle-stroke-opacity': ['interpolate', ['linear'], ['zoom'], 11, 1, 12.5, 0] } });
    map.addLayer({ id: 'apt-lbl', type: 'symbol', source: 'apt', filter: ['any', ['==', ['get', 't'], 3], ['>=', ['zoom'], 7.2]], layout: { 'text-field': ['get', 'i'], 'text-font': ['Noto Sans Bold'], 'text-size': ['interpolate', ['linear'], ['zoom'], 5, 10, 11, 12], 'text-offset': [0, 0.95], 'text-anchor': 'top', 'text-letter-spacing': 0.04, 'text-optional': true }, paint: { 'text-color': '#1B2330', 'text-halo-color': 'rgba(255,255,255,.95)', 'text-halo-width': 1.6 } });
  }
  add('conos', { type: 'geojson', data: empty });
  if (!map.getLayer('cono-fill')) {
    map.addLayer({ id: 'cono-fill', type: 'fill', source: 'conos', minzoom: 7, filter: ['==', '$type', 'Polygon'], paint: { 'fill-color': '#d08a12', 'fill-opacity': 0.1 } });
    map.addLayer({ id: 'cono-eje', type: 'line', source: 'conos', minzoom: 7, filter: ['==', '$type', 'LineString'], paint: { 'line-color': '#d08a12', 'line-opacity': 0.6, 'line-width': 1, 'line-dasharray': [4, 3] } });
  }
  if (!map.getLayer('home-fill')) {
    map.addLayer({ id: 'home-fill', type: 'fill', source: 'home', filter: ['==', '$type', 'Polygon'], paint: { 'fill-color': '#1B2330', 'fill-opacity': 0.06 } });
    map.addLayer({ id: 'home-line', type: 'line', source: 'home', filter: ['==', '$type', 'Polygon'], paint: { 'line-color': '#1B2330', 'line-opacity': 0.45, 'line-width': 1.2, 'line-dasharray': [3, 2] } });
    map.addLayer({ id: 'home-pt', type: 'circle', source: 'home', filter: ['==', '$type', 'Point'], paint: { 'circle-radius': 6, 'circle-color': '#fff', 'circle-stroke-color': '#1B2330', 'circle-stroke-width': 3 } });
    map.addLayer({ id: 'rt', type: 'line', source: 'rt', paint: { 'line-color': '#8e8e93', 'line-width': 1.4, 'line-opacity': 0.7, 'line-dasharray': [2, 2] } });
    map.addLayer({ id: 'lead', type: 'line', source: 'lead', paint: { 'line-color': noche() ? '#E6EDF3' : '#1B2330', 'line-width': 1.6, 'line-opacity': 0.55 } });
    map.addLayer({ id: 'trail', type: 'line', source: 'trail', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': ['get', 'c'], 'line-width': ['interpolate', ['linear'], ['zoom'], 5, 2, 10, 3.2], 'line-opacity': ['get', 'o'] } });
    map.addLayer({ id: 'me-halo', type: 'circle', source: 'me', paint: { 'circle-radius': 16, 'circle-color': '#1B2330', 'circle-opacity': 0.15 } });
    map.addLayer({ id: 'me', type: 'circle', source: 'me', paint: { 'circle-radius': 7, 'circle-color': '#1B2330', 'circle-stroke-color': '#fff', 'circle-stroke-width': 2.5 } });
    map.addLayer({ id: 'ac-sel', type: 'circle', source: 'ac', filter: ['==', ['get', 'sel'], 1], paint: { 'circle-radius': 18, 'circle-color': '#1B2330', 'circle-opacity': 0.12, 'circle-blur': 0.2 } });
    map.addLayer({ id: 'ac-ring', type: 'circle', source: 'ac', filter: ['==', ['get', 'sel'], 1], paint: { 'circle-radius': 17, 'circle-color': 'rgba(0,0,0,0)', 'circle-stroke-color': '#1B2330', 'circle-stroke-width': 1.6, 'circle-stroke-opacity': 0.55 } });
    map.addLayer({ id: 'iss-halo', type: 'circle', source: 'iss', paint: { 'circle-radius': 13, 'circle-color': '#e8930c', 'circle-opacity': 0.16 } });
    map.addLayer({ id: 'iss', type: 'circle', source: 'iss', paint: { 'circle-radius': 5, 'circle-color': '#e8930c', 'circle-stroke-color': '#fff', 'circle-stroke-width': 2 } });
    map.addLayer({ id: 'iss-lbl', type: 'symbol', source: 'iss', layout: { 'text-field': 'Estación Espacial', 'text-font': ['Noto Sans Bold'], 'text-size': 11, 'text-offset': [0, 1.3], 'text-anchor': 'top', 'text-allow-overlap': true }, paint: { 'text-color': '#b25e00', 'text-halo-color': '#fff', 'text-halo-width': 1.8 } });
    map.addLayer({
      id: 'ac', type: 'symbol', source: 'ac',
      layout: {
        'icon-image': ['concat', 'p-', ['get', 'f']], 'icon-rotate': ['get', 'rot'], 'icon-rotation-alignment': 'map', 'icon-allow-overlap': true, 'icon-ignore-placement': true,
        'icon-size': ['interpolate', ['linear'], ['zoom'], 6, ['*', ['get', 's'], 0.48], 9, ['*', ['get', 's'], 0.66], 12, ['*', ['get', 's'], 0.82], 16, ['*', ['get', 's'], 0.9]],
        'symbol-sort-key': ['get', 'sk'],
      },
      paint: { 'icon-color': acColor(), 'icon-halo-color': '#ffffff', 'icon-halo-width': 1.4, 'icon-halo-blur': 0.3, 'icon-opacity': ['case', ['==', ['get', 'old'], 1], 0.35, 1] },
    });
    // efectos solo en el elegido y los más cercanos: sombra según el sol real, estela de condensación y luces
    add('fx', { type: 'geojson', data: empty });
    map.addLayer({ id: 'ac-sombra', type: 'symbol', source: 'fx', filter: ['==', ['get', 'k'], 'sombra'], layout: { 'icon-image': ['concat', 'p-', ['get', 'f']], 'icon-rotate': ['get', 'rot'], 'icon-rotation-alignment': 'map', 'icon-allow-overlap': true, 'icon-ignore-placement': true, 'icon-size': ['interpolate', ['linear'], ['zoom'], 6, ['*', ['get', 's'], 0.48], 9, ['*', ['get', 's'], 0.66], 12, ['*', ['get', 's'], 0.82], 16, ['*', ['get', 's'], 0.9]] }, paint: { 'icon-color': '#0E1217', 'icon-opacity': ['get', 'o'] } }, 'ac');
    map.addLayer({ id: 'estela', type: 'line', source: 'fx', filter: ['==', ['get', 'k'], 'estela'], layout: { 'line-cap': 'round' }, paint: { 'line-color': '#ffffff', 'line-width': ['interpolate', ['linear'], ['zoom'], 7, 1.5, 12, 4], 'line-opacity': 0.55 } }, 'ac-sombra');
    map.addLayer({ id: 'luz', type: 'circle', source: 'fx', filter: ['==', ['get', 'k'], 'luz'], paint: { 'circle-radius': 2.2, 'circle-color': ['get', 'c'], 'circle-opacity': 0.95 } });
    map.addLayer({ id: 'luz-flash', type: 'circle', source: 'fx', filter: ['==', ['get', 'k'], 'flash'], paint: { 'circle-radius': 3, 'circle-color': ['get', 'c'], 'circle-opacity': 0 } });
    // posiciones por MLAT o TIS-B: anillo de incertidumbre, no la misma certeza que ADS-B
    map.addLayer({ id: 'ac-imp', type: 'circle', source: 'ac', filter: ['==', ['get', 'imp'], 1], paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 6, 6, 12, 16], 'circle-color': 'rgba(0,0,0,0)', 'circle-stroke-color': '#5a6478', 'circle-stroke-width': 1, 'circle-stroke-opacity': 0.7 } }, 'ac');
    map.addLayer({
      id: 'ac-lbl', type: 'symbol', source: 'ac', minzoom: 8.5, filter: ['==', ['get', 'sel'], 0],
      layout: { 'text-field': ['get', 'lb'], 'text-font': ['Noto Sans Bold'], 'text-size': 10.5, 'text-offset': [0, 1.45], 'text-anchor': 'top', 'text-optional': true, 'text-padding': 4 },
      paint: { 'text-color': '#1B2330', 'text-halo-color': 'rgba(255,255,255,.96)', 'text-halo-width': 1.6 },
    });
    map.addLayer({
      id: 'ac-lbl-sel', type: 'symbol', source: 'ac', filter: ['==', ['get', 'sel'], 1],
      layout: { 'text-field': ['get', 'lb'], 'text-font': ['Noto Sans Bold'], 'text-size': 12, 'text-offset': [0, 1.6], 'text-anchor': 'top', 'text-allow-overlap': true },
      paint: { 'text-color': '#1B2330', 'text-halo-color': '#ffffff', 'text-halo-width': 2 },
    });
  }
  ownColors();
  mapReady = true; $('#mapveil').classList.add('off');
  if (wide()) { map.setPadding(viewPad(true)); openSheet(); } else $('#peek').hidden = false;
  setTimeout(() => { renderSheet(); renderPeek(); }, 2500);
  setTimeout(() => { if (current === 'radar') tour(false); }, 1800);
  applyLayerPrefs(); drawHome(); render(); poll();
  window.Cielo?.layers?.();
}
function applyLayerPrefs() {
  if (!mapReady) return;
  map.setLayoutProperty('ac-lbl', 'visibility', prefs.labels ? 'visible' : 'none');
  for (const l of ['home-fill', 'home-line', 'home-pt']) map.setLayoutProperty(l, 'visibility', prefs.showHome ? 'visible' : 'none');
  map.setPaintProperty('ac', 'icon-color', acColor());
  $('#legend').hidden = !prefs.altColor;
  try { map.setLayoutProperty('sat', 'visibility', prefs.base === 'sat' ? 'visible' : 'none'); map.setLayoutProperty('relieve', 'visibility', prefs.base === 'relieve' ? 'visible' : 'none'); map.setLayoutProperty('night', 'visibility', prefs.night ? 'visible' : 'none'); } catch {}
  for (const b of document.querySelectorAll('[data-base]')) b.classList.toggle('on', b.dataset.base === (prefs.base || 'plano'));
}
function circle(lat, lng, km, n = 64) {
  const pts = []; for (let i = 0; i <= n; i++) { const b = rad(i * 360 / n), d = km / 6371; const la = Math.asin(Math.sin(rad(lat)) * Math.cos(d) + Math.cos(rad(lat)) * Math.sin(d) * Math.cos(b)); const lo = rad(lng) + Math.atan2(Math.sin(b) * Math.sin(d) * Math.cos(rad(lat)), Math.cos(d) - Math.sin(rad(lat)) * Math.sin(la)); pts.push([deg(lo), deg(la)]); }
  return pts;
}
function drawHome() {
  if (!mapReady) return;
  const h = prefs.home, f = [];
  if (h) { f.push({ type: 'Feature', geometry: { type: 'Point', coordinates: [h.lng, h.lat] } }); if (prefs.rules.near) f.push({ type: 'Feature', geometry: { type: 'Polygon', coordinates: [circle(h.lat, h.lng, prefs.alertKm)] } }); }
  map.getSource('home').setData({ type: 'FeatureCollection', features: f });
}
function setHome(lat, lng) {
  prefs.home = { lat: +lat.toFixed(4), lng: +lng.toFixed(4) }; savePrefs(); drawHome(); vibrate();
  toast('Tu punto quedó guardado', 'Lo uso para “¿Qué va sobre mí?” y para los avisos de cercanía.', 'var(--blue)');
}

// ---------- datos de vuelos ----------
const planes = new Map(); // hex -> objeto
window.Cabina.planes = planes;
let lastFetch = 0, pollT = null, inflight = false, lastSrc = '', failCount = 0, pollSeq = 0, pollCtl = null, lastOk = 0;
const routeCache = store.get('routes', {}); // cs -> {v, t}
let routeAsk = 0;
function radiusNm() {
  if (!mapReady) return 60;
  const b = map.getBounds(), c = map.getCenter();
  return Math.max(25, Math.min(250, Math.ceil(distNm(c.lat, c.lng, b.getNorth(), b.getEast()))));
}
function schedulePoll(ms) { clearTimeout(pollT); pollT = setTimeout(poll, ms); }
// con la app atrás solo se sigue leyendo (una vez por minuto) si diste permiso de notificaciones
const avisaAtras = () => 'Notification' in window && Notification.permission === 'granted' && Object.values(prefs.rules || {}).some((v) => v === true || (Array.isArray(v) && v.length));
async function poll() {
  clearTimeout(pollT);
  if (!(mapReady || noMap) || (document.hidden && !avisaAtras())) return;
  if (inflight) return schedulePoll(1000);
  const wait = 2500 - (Date.now() - lastFetch);
  if (wait > 0) return schedulePoll(wait);
  inflight = true; lastFetch = Date.now();
  const c = mapReady ? map.getCenter() : { lat: prefs.view.lat, lng: prefs.view.lng };
  const seq = ++pollSeq;
  try {
    const t0 = performance.now();
    const d = await api({ a: 'near', lat: c.lat.toFixed(3), lon: c.lng.toFixed(3), r: radiusNm() }, null, 9000);
    diag('near', performance.now() - t0, d.src);
    if (seq !== pollSeq) return; // llegó tarde: ya hay una lectura más nueva
    ingest(d); failCount = 0; lastSrc = d.src; lastOk = Date.now(); beat(); freshTick(); setStatus(''); conos();
  } catch (e) {
    failCount++; diag('near', null, String(e.message || e));
    setStatus(failCount > 1 ? 'Sin datos de vuelos por ahora. Reintento en unos segundos.' : '');
  } finally { inflight = false; schedulePoll(document.hidden ? 60000 : failCount ? Math.min(30000, 5000 * failCount) : 5000); }
}
function setStatus(t) { const s = $('#status'); s.textContent = t; s.hidden = !t; }
// conos de 10 NM en la pista que usan los aviones en final (se deduce del tráfico, no es información oficial)
let conosT = 0;
function conos() {
  if (!mapReady || window.Cabina.frozen || Date.now() - conosT < 15000) return; conosT = Date.now();
  const ps = [...planes.values()], feats = [];
  for (const a of window.AEROP || []) {
    if (a.t < 3 || !ps.some((p) => Math.abs(p.lat - a.la) < 0.35 && Math.abs(p.lon - a.lo) < 0.4)) continue;
    const act = N.pistasActivas(ps, a); if (!act.length) continue;
    const c = N.cabeceras(a).find((x) => x.rw === act[0].rw); if (!c) continue;
    const k = N.conoFinal(c, 10, 3);
    feats.push({ type: 'Feature', properties: { i: a.i, rw: c.rw }, geometry: { type: 'Polygon', coordinates: [k.poly] } }, { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: k.eje } });
  }
  map.getSource('conos')?.setData({ type: 'FeatureCollection', features: feats });
}
function ingest(d) {
  const now = Date.now(), seen = new Set();
  for (const a of d.ac || []) {
    const [hex, cs, lat, lon, alt, gs, trk, vs, t, r, sq, cat, desc, op, age, em, altg, mach, ias, navAlt, navHdg, , src] = a;
    if (lat == null || lon == null) continue;
    seen.add(hex);
    let p = planes.get(hex);
    if (!p) { p = { hex, trail: [] }; planes.set(hex, p); }
    const ts = now - (age || 0) * 1000;
    // datos imposibles (picos de vs, altitudes fuera de rango) no se pintan
    const c = N.limpia({ lat, lon, alt, gs, vs, trk, ias, mach });
    if (c.lat == null || c.lon == null) continue;
    const prevA = p.ts ? { t: p.ts, alt: p.alt } : null;
    const vsOk = N.vsCreible(c.vs, prevA, { t: ts, alt: c.alt });
    // razón de viraje estimada entre lecturas (para la posición estimada en curva)
    if (p.ts && c.trk != null && p.trk != null && ts - p.ts > 1500) { const rr = N.adiff(c.trk, p.trk) / ((ts - p.ts) / 1000); p.trate = Math.abs(rr) <= 4 ? (p.trate || 0) * 0.4 + rr * 0.6 : 0; }
    Object.assign(p, { cs: cs || '', lat, lon, alt: c.alt, gs: c.gs, trk: c.trk ?? p.trk ?? 0, vs: vsOk, t, r, sq, cat, desc, op, em, altg: altg != null && Math.abs(altg) < 60000 ? altg : null, mach: c.mach, ias: c.ias, navAlt, navHdg, src: src || '', ts, upd: now, malos: c.malos.concat(vs != null && vsOk == null && !c.malos.includes('vs') ? ['vs'] : []) });
    const last = p.trail[p.trail.length - 1];
    if (!last || Math.abs(last[0] - lon) + Math.abs(last[1] - lat) > 0.002) { p.trail.push([lon, lat, alt === 'g' ? 0 : alt, ts, gs, alt === 'g' ? 1 : 0]); if (p.trail.length > 400) p.trail.shift(); }
  }
  // muestras para detectar desvío o espera del avión elegido y de los que tienen ruta
  for (const p of planes.values()) {
    if (p.alt === 'g' || p.trk == null || !p.cs) continue;
    const r = routeCache[p.cs]?.v; if (!r || !r.ap || r.ap.length < 2) continue;
    const d = r.ap[r.ap.length - 1], o = r.ap[0]; if (d.la == null || o.la == null) continue;
    const h = p.devH || (p.devH = []); if (h.length && now - h[h.length - 1].t < 20000) continue;
    const cerca = distNm(p.lat, p.lon, d.la, d.lo) < 40 || distNm(p.lat, p.lon, o.la, o.lo) < 40;
    h.push({ t: now, dev: Math.abs(N.adiff(p.trk, bearing(p.lat, p.lon, d.la, d.lo))), trk: p.trk, cerca }); if (h.length > 30) h.shift();
    p.desv = N.desvio(h, now);
  }
  for (const [hex, p] of planes) if ((!seen.has(hex) && now - p.upd > 60000) || now - p.ts > 60000) planes.delete(hex);
  checkAlerts();
  askRoutes();
  render();
  if (sel || selApt) { renderSheet(); renderStrip(); renderChip(); } else skyTick();
}
function isMil(p) { return /^(FAM|ANX|RCH|CNV|PAT|SPAR|SAM|NAVY|ARMY)/.test(p.cs) || /^(C130|C30J|K35R|C17|H60|UH60|MI17|C295|CN35)$/.test(p.t || ''); }
function emerg(p) { return ['7500', '7600', '7700'].includes(p.sq) || !!p.em; }
// tipo de posición de readsb: no todas tienen la misma precisión
const SRCN = { adsb_icao: 'ADS-B propio (GPS del avión)', adsb_icao_nt: 'ADS-B sin transpondedor', adsr_icao: 'ADS-R (retransmitido)', tisb_icao: 'TIS-B (radar de tierra, menos preciso)', tisb_other: 'TIS-B (radar de tierra, menos preciso)', tisb_trackfile: 'TIS-B (radar de tierra, menos preciso)', adsb_other: 'ADS-B sin código fijo', adsr_other: 'ADS-R', mlat: 'Multilateración (menos precisa, ±100 m o más)', mode_s: 'Solo Modo S: sin posición propia', other: 'Otra fuente', unknown: 'Desconocida' };
const impreciso = (p) => /^(mlat|tisb|mode_s|other|unknown)/.test(p.src || '');
window.Cabina.impreciso = impreciso;
const EMTXT = { general: 'emergencia general', lifeguard: 'emergencia médica', minfuel: 'combustible mínimo', nordo: 'sin radio', unlawful: 'interferencia ilícita', downed: 'aeronave caída', '7500': 'interferencia ilícita', '7600': 'falla de radio', '7700': 'emergencia general' };
function emText(p) { const t = EMTXT[p.em] || EMTXT[p.sq] || 'emergencia'; return t.charAt(0).toUpperCase() + t.slice(1) + (['7500', '7600', '7700'].includes(p.sq) ? ` (${p.sq})` : ''); }
function askRoutes() {
  if (Date.now() - routeAsk < 9000) return;
  const need = [];
  for (const p of planes.values()) {
    if (!/^[A-Z]{3}\d/.test(p.cs)) continue;
    const c = routeCache[p.cs];
    if (c && Date.now() - c.t < 6 * 3600e3) continue;
    need.push({ callsign: p.cs, lat: p.lat, lng: p.lon });
    if (need.length >= 60) break;
  }
  if (!need.length) return;
  routeAsk = Date.now();
  api({ a: 'routes' }, { planes: need }).then((d) => {
    for (const [cs, v] of Object.entries(d.routes || {})) routeCache[cs] = { v, t: Date.now() };
    const keys = Object.keys(routeCache); if (keys.length > 1500) for (const k of keys.slice(0, keys.length - 1500)) delete routeCache[k];
    store.set('routes', routeCache); render(); if (sel || selApt) renderSheet();
  }).catch(() => {});
}
// ruta por número de vuelo, validada contra dónde va el avión: si no cuadra, no se pinta (queda "por confirmar")
function routeRaw(p) {
  const c = routeCache[p.cs]?.v;
  if (c && c.ap && c.ap.length >= 2 && c.ok) return { o: c.ap[0], d: c.ap[c.ap.length - 1], db: c.src || 'adsb.lol' };
  const i = infoCache[p.hex]?.route;
  if (i && i.origin && i.destination) return { o: { i: i.origin.icao_code, a: i.origin.iata_code, n: i.origin.name, c: i.origin.municipality, la: i.origin.latitude, lo: i.origin.longitude }, d: { i: i.destination.icao_code, a: i.destination.iata_code, n: i.destination.name, c: i.destination.municipality, la: i.destination.latitude, lo: i.destination.longitude }, db: 'adsbdb' };
  return null;
}
function routeOf(p) {
  const r = routeRaw(p); if (!r) { p.rtNo = null; return null; }
  const ck = N.rutaCreible(p, r.o, r.d);
  if (!ck.ok) { p.rtNo = { ...r, por: ck.por }; return null; }
  p.rtNo = null; return r;
}
// posición estimada entre lecturas
// estima dónde va entre lecturas con su velocidad, rumbo y razón de viraje (máx. 20 s)
function predicted(p) {
  if (p.alt === 'g' || !p.gs) return [p.lon, p.lat];
  const dt = Math.min(20, (Date.now() - p.ts) / 1000);
  const w = rad(p.trate || 0), t0 = rad(p.trk || 0), v = p.gs / 3600; // NM/s
  let dx, dy;
  if (Math.abs(w) < 1e-4) { dx = v * dt * Math.sin(t0); dy = v * dt * Math.cos(t0); }
  else { dx = v / w * (Math.cos(t0) - Math.cos(t0 + w * dt)); dy = v / w * (Math.sin(t0 + w * dt) - Math.sin(t0)); }
  return [p.lon + dx / (60 * Math.cos(rad(p.lat))), p.lat + dy / 60];
}
const SIZE = { jet: 1, pesado: 1.22, cuatri: 1.32, ejecutivo: 0.82, helice: 0.8, heli: 0.82 };
let q = '';
// radar polar 2D: anillos de 5, 15, 30 y 60 NM, ecos por marcación real, un barrido por cada lectura nueva
let r2dHit = [], r2dSweep = 0;
function cvCol() {}
function drawR2d() {
  const cv = $('#r2d'); if (!cv) return;
  const W = cv.width, R = W / 2 - 28, cx = W / 2, cy = W / 2, ctx = cv.getContext('2d');
  const css = getComputedStyle(document.documentElement);
  const probe = cvCol._c || (cvCol._c = document.createElement('canvas').getContext('2d'));
  const tok = (k, fb) => { const v = css.getPropertyValue(k).trim(); probe.fillStyle = '#010203'; probe.fillStyle = v || fb; return probe.fillStyle === '#010203' ? fb : v; };
  const n = noche(), ink = tok('--ink', n ? '#E6EDF3' : '#1B2330'), ink2 = tok('--ink2', n ? '#A9B4C0' : '#4a5260'), line = tok('--line', n ? '#27303B' : '#d9d6cf'), blue = tok('--acc', n ? '#b9c8e6' : '#2c3f63');
  const c = refPoint() ? { lat: refPoint().lat, lng: refPoint().lng } : prefs.view;
  const MAX = 60, rr = (nm) => R * Math.sqrt(Math.min(nm, MAX) / MAX); // escala raíz: cerca se ve con detalle
  ctx.clearRect(0, 0, W, W);
  ctx.strokeStyle = line; ctx.lineWidth = 1.5; ctx.fillStyle = ink2; ctx.font = '500 20px JBM, ui-monospace, monospace'; ctx.textAlign = 'left';
  // zonas ocupadas: las etiquetas de los aviones se acomodan para no encimarse con éstas ni entre sí
  const ocup = [];
  for (const nm of [5, 15, 30, 60]) { ctx.beginPath(); ctx.arc(cx, cy, rr(nm), 0, 7); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(cx, cy - R); ctx.lineTo(cx, cy + R); ctx.moveTo(cx - R, cy); ctx.lineTo(cx + R, cy); ctx.stroke();
  ctx.textAlign = 'center'; for (const [t, a] of [['N', 0], ['E', 90], ['S', 180], ['O', 270]]) ctx.fillText(t, cx + (R + 16) * Math.sin(rad(a)), cy - (R + 16) * Math.cos(rad(a)) + 7);
  // barrido sutil (6 %) que solo recorre una vez al llegar datos nuevos
  const sw = (performance.now() - r2dSweep) / 900;
  if (sw < 1 && !calmMQ.matches) { const a0 = -Math.PI / 2 + sw * 2 * Math.PI; const g = ctx.createConicGradient ? ctx.createConicGradient(a0 - 0.6, cx, cy) : null; if (g) { g.addColorStop(0, 'rgba(128,138,152,0)'); g.addColorStop(0.095, 'rgba(128,138,152,.08)'); g.addColorStop(0.1, 'rgba(128,138,152,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill(); } requestAnimationFrame(drawR2d); }
  r2dHit = [];
  // primera pasada: dónde cae cada eco; sus íconos se reservan antes de acomodar cualquier etiqueta
  const ecos = [];
  for (const p of planes.values()) {
    if (!visible(p)) continue;
    const d = distNm(c.lat, c.lng, p.lat, p.lon); if (d > MAX) continue;
    const b = rad(bearing(c.lat, c.lng, p.lat, p.lon)), x = cx + rr(d) * Math.sin(b), y = cy - rr(d) * Math.cos(b);
    ecos.push({ p, x, y }); ocup.push([x - 11, y - 11, x + 11, y + 11]);
  }
  ocup.push([cx - 8, cy - 8, cx + 8, cy + 8]);
  // la distancia de cada anillo se escribe donde no haya un eco: arriba a la derecha del eje norte, o se corre por el anillo
  ctx.fillStyle = ink2; ctx.font = '500 20px JBM, ui-monospace, monospace'; ctx.textAlign = 'left';
  const areaR = (r, o) => Math.max(0, Math.min(r[2], o[2]) - Math.max(r[0], o[0])) * Math.max(0, Math.min(r[3], o[3]) - Math.max(r[1], o[1]));
  for (const nm of [5, 15, 30, 60]) {
    const t = nm + ' NM', tw = ctx.measureText(t).width, r0 = rr(nm);
    let best = null, bv = Infinity;
    for (const a of [8, 25, -25, 45, -45, 135, 160, -160, -135]) {
      const ar = rad(a), px = cx + (r0 - 14) * Math.sin(ar), py = cy - (r0 - 14) * Math.cos(ar);
      const x0 = a === 8 ? cx + 6 : Math.sin(ar) >= 0 ? px - tw : px, y0 = a === 8 ? cy - r0 + 4 : py - 9;
      const box = [x0 - 2, y0, x0 + tw + 2, y0 + 22];
      const v = ecos.reduce((m, e) => m + areaR(box, [e.x - 34, e.y - 20, e.x + 34, e.y + 22]), 0);
      if (v < bv) { bv = v; best = box; } if (!v) break;
    }
    ctx.fillText(t, best[0] + 2, best[1] + 18); ocup.push(best);
  }
  // el seleccionado primero, luego del centro hacia afuera (donde hay más amontonamiento hay más opciones)
  ecos.sort((a, b) => (b.p.hex === sel) - (a.p.hex === sel) || Math.hypot(a.x - cx, a.y - cy) - Math.hypot(b.x - cx, b.y - cy));
  const area = (r, o) => Math.max(0, Math.min(r[2], o[2]) - Math.max(r[0], o[0])) * Math.max(0, Math.min(r[3], o[3]) - Math.max(r[1], o[1]));
  for (const { p, x, y } of ecos) {
    const old = Date.now() - p.ts > 15000, selp = p.hex === sel;
    ctx.globalAlpha = old ? 0.35 : 1;
    ctx.save(); ctx.translate(x, y); ctx.rotate(rad(p.trk || 0));
    ctx.fillStyle = emerg(p) ? (n ? '#f07a72' : '#c4262b') : selp ? blue : ink;
    ctx.beginPath(); ctx.moveTo(0, -11); ctx.lineTo(7, 8); ctx.lineTo(0, 4); ctx.lineTo(-7, 8); ctx.closePath(); ctx.fill();
    ctx.restore();
    if (impreciso(p)) { ctx.strokeStyle = ink2; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.arc(x, y, 16, 0, 7); ctx.stroke(); ctx.setLineDash([]); }
    const l1 = p.cs || p.r || p.hex.toUpperCase(), l2 = p.alt === 'g' ? 'GND' : p.alt == null ? '' : p.alt >= TA ? 'FL' + String(Math.round(p.alt / 100)).padStart(3, '0') : String(Math.round(p.alt / 100) * 100);
    ctx.font = '500 17px JBM, ui-monospace, monospace'; const w1 = ctx.measureText(l1).width; ctx.font = '400 15px JBM, ui-monospace, monospace'; const w2 = ctx.measureText(l2).width;
    // 8 lugares alrededor del eco; cerca del borde (> 0.88 R) se prefieren los que van hacia adentro.
    // Si todos chocan, se prueba solo con el indicativo; si aun así choca, se omite la etiqueta (el eco se sigue pudiendo tocar).
    const borde = Math.hypot(x - cx, y - cy) > 0.88 * R, adentroX = x > cx ? -1 : 1, adentroY = y > cy ? -1 : 1;
    const fuera = (r) => [[r[0], r[1]], [r[2], r[1]], [r[0], r[3]], [r[2], r[3]]].reduce((m, [a, q]) => m + Math.max(0, Math.hypot(a - cx, q - cy) - R + 2), 0) * 60;
    let mejor = null;
    for (const dos of [true, false]) {
      const lw = dos ? Math.max(w1, w2) : w1, lh = dos ? 38 : 20;
      const cand = [[1, -1], [-1, -1], [1, 1], [-1, 1], [0, -1], [0, 1], [1, 0], [-1, 0]].map(([dx, dy]) => {
        const x0 = dx > 0 ? x + 13 : dx < 0 ? x - 13 - lw : x - lw / 2, y0 = dy < 0 ? (dx ? y - lh + 4 : y - 13 - lh) : dy > 0 ? (dx ? y + 4 : y + 13) : y - lh / 2;
        return { dos, dx, dy, r: [x0, y0, x0 + lw, y0 + lh] };
      });
      if (borde) cand.sort((a, b) => (b.dx === adentroX) + (b.dy === adentroY) - (a.dx === adentroX) - (a.dy === adentroY));
      let mc = Infinity; for (const k of cand) { const v = ocup.reduce((m, o) => m + area(k.r, o), 0) + fuera(k.r); if (v < mc) { mc = v; mejor = k; } if (!v) break; }
      if (mc === 0) break; if (!dos && mc > 60) mejor = null;
    }
    if (mejor) {
      const [lx, ly] = mejor.r; ocup.push(mejor.r);
      ctx.textAlign = 'left'; ctx.fillStyle = ink; ctx.font = '500 17px JBM, ui-monospace, monospace'; ctx.fillText(l1, lx, ly + 16);
      if (mejor.dos) { ctx.fillStyle = ink2; ctx.font = '400 15px JBM, ui-monospace, monospace'; ctx.fillText(l2, lx, ly + 34); }
    }
    ctx.globalAlpha = 1;
    r2dHit.push({ x, y, hex: p.hex });
  }
  ctx.fillStyle = blue; ctx.beginPath(); ctx.arc(cx, cy, 5, 0, 7); ctx.fill();
}
document.addEventListener('click', (e) => {
  // radar 2D: el fondo vacío se comporta como el cielo vacío del mapa (mismos estados de la hoja)
  if (!e.target.closest('#r2d') && e.target.closest('.mapveil.nomap') && !e.target.closest('button,a,[data-h],input,select,label')) { window.Cabina.cieloVacio?.(); return; }
  const cv = e.target.closest('#r2d'); if (!cv) return;
  const r = cv.getBoundingClientRect(), k = cv.width / r.width, x = (e.clientX - r.left) * k, y = (e.clientY - r.top) * k;
  let best = null, bd = 30 * 30; for (const h of r2dHit) { const d = (h.x - x) ** 2 + (h.y - y) ** 2; if (d < bd) { bd = d; best = h; } }
  if (best) select(best.hex, true); else window.Cabina.cieloVacio?.();
});
function renderNoMap() {
  if (!$('#r2d')?.dataset.on) { const cv = $('#r2d'); if (cv) cv.dataset.on = 1; }
  if (lastOk && lastOk !== renderNoMap._ok) { renderNoMap._ok = lastOk; r2dSweep = performance.now(); }
  drawR2d();
  const box = $('#nomaplist'); if (!box) return;
  const c = prefs.view;
  const ls = [...planes.values()].filter(visible).map((p) => ({ p, d: distNm(c.lat, c.lng, p.lat, p.lon) })).sort((a, b) => a.d - b.d).slice(0, 40);
  box.innerHTML = ls.length ? ls.map(({ p, d }) => { const rt = routeOf(p); return `<button class="item" data-h="${esc(p.hex)}"><span class="ico"><svg style="transform:rotate(${Math.round(p.trk || 0)}deg)"><use href="#i-plane"/></svg></span><span class="t"><b>${esc(p.cs || p.r || p.hex.toUpperCase())}${rt ? ` <em>${esc((rt.o.a || rt.o.i) + ' – ' + (rt.d.a || rt.d.i))}</em>` : ''}</b><small>${esc(tipoNombre(p.t, p.desc))} · ${esc(altTxt(p.alt))} · a ${fmt(d * 1.852)} km</small></span><svg class="ch"><use href="#i-chev"/></svg></button>`; }).join('') : `<div class="item"><span class="t"><small>${lastFetch ? 'No hay aviones en esta zona ahora.' : 'Buscando aviones…'}</small></span></div>`;
}
document.addEventListener('click', (e) => { const b = e.target.closest('#nomaplist [data-h]'); if (b) select(b.dataset.h, true); });
function visible(p) {
  if (!prefs.ground && p.alt === 'g' && p.hex !== sel) return false;
  return true;
}
// posición que se dibuja: se acerca suave a la estimada para que el avión no brinque
// suavizado independiente de los cuadros por segundo: alpha = 1 - e^(-λ·dt)
function shown(p) {
  const t = predicted(p), d = p._d, now = performance.now();
  const dt = p._t ? Math.min(0.5, (now - p._t) / 1000) : 0; p._t = now;
  const trk = p.trk || 0;
  if (!d || Math.abs(d[0] - t[0]) + Math.abs(d[1] - t[1]) > 0.3) { p._d = t.slice(); p._r = trk; return t; }
  const a = 1 - Math.exp(-6 * dt);
  d[0] += (t[0] - d[0]) * a; d[1] += (t[1] - d[1]) * a;
  p._r = p._r == null ? trk : (p._r + ((((trk - p._r) % 360) + 540) % 360 - 180) * (1 - Math.exp(-4 * dt)) + 360) % 360; // gira por el camino corto
  return [d[0], d[1]];
}
// sol: elevación y acimut desde un punto (sunPos da la declinación y la longitud subsolar)
function solEn(lat, lon) {
  const { dec, lon: sl } = sunPos(), H = rad(lon - sl), f = rad(lat), d = rad(dec);
  const el = deg(Math.asin(Math.sin(f) * Math.sin(d) + Math.cos(f) * Math.cos(d) * Math.cos(H)));
  return { el, az: bearing(lat, lon, dec, sl) };
}
let fxSet = new Set(), fxT = 0;
function efectos(feats) {
  const z = map.getZoom(), out = [];
  if (performance.now() - fxT > 1000) { // cada segundo: el elegido y los 8 más cercanos al centro, desde zoom 8.5
    fxT = performance.now(); const c = map.getCenter();
    const cerca = z < 8.5 ? [] : feats.map((f) => [f.properties.id, Math.hypot(f.geometry.coordinates[0] - c.lng, f.geometry.coordinates[1] - c.lat)]).sort((a, b) => a[1] - b[1]).slice(0, 8).map((x) => x[0]);
    fxSet = new Set(cerca); if (sel) fxSet.add(sel);
  }
  const sizeAt = (s) => s * (z <= 6 ? 0.48 : z <= 9 ? 0.48 + (z - 6) / 3 * 0.18 : z <= 12 ? 0.66 + (z - 9) / 3 * 0.16 : Math.min(0.9, 0.82 + (z - 12) / 4 * 0.08));
  for (const f of feats) {
    const pr = f.properties; if (!fxSet.has(pr.id)) continue;
    const p = planes.get(pr.id); if (!p || pr.old) continue;
    const [lo, la] = f.geometry.coordinates, px = map.project([lo, la]), r = rad(pr.rot), half = 32 * sizeAt(pr.s) * 0.46;
    const at = (dx, dy) => { const q = map.unproject([px.x + dx * Math.cos(r) - dy * Math.sin(r), px.y + dx * Math.sin(r) + dy * Math.cos(r)]); return [q.lng, q.lat]; };
    // sombra: hacia el lado contrario del sol, más lejos y más tenue cuanto más alto va; de noche no hay
    const sol = solEn(la, lo);
    if (sol.el > 5 && p.alt !== 'g') {
      const h = typeof p.alt === 'number' ? p.alt : 0, dist = Math.min(22, 3 + h / 2200), a = rad(sol.az + 180);
      const q = map.unproject([px.x + dist * Math.sin(a), px.y - dist * Math.cos(a)]);
      out.push({ type: 'Feature', geometry: { type: 'Point', coordinates: [q.lng, q.lat] }, properties: { k: 'sombra', f: pr.f, s: pr.s, rot: pr.rot, o: +Math.max(0.06, 0.2 - h / 300000).toFixed(3) } });
    }
    // estela de condensación: solo en crucero frío (26,000 ft o más y −40 °C o menos), corta
    const w = airCache[p.hex + ':' + Math.round((p.alt || 0) / 4000)];
    if (typeof p.alt === 'number' && p.alt >= 26000 && w && w.t != null && w.t <= -40 && p.gs) out.push({ type: 'Feature', geometry: { type: 'LineString', coordinates: [at(0, half * 1.1), at(0, half * 1.1 + Math.min(90, 30 + z * 4))] }, properties: { k: 'estela' } });
    // luces de navegación: roja en el ala izquierda y verde en la derecha; destellos solo en el elegido
    if (z >= 11 || pr.sel) {
      out.push({ type: 'Feature', geometry: { type: 'Point', coordinates: at(-half, 0) }, properties: { k: 'luz', c: '#ff3b30' } }, { type: 'Feature', geometry: { type: 'Point', coordinates: at(half, 0) }, properties: { k: 'luz', c: '#30d158' } });
      if (pr.sel) out.push({ type: 'Feature', geometry: { type: 'Point', coordinates: at(-half, 0) }, properties: { k: 'flash', c: '#ffffff' } }, { type: 'Feature', geometry: { type: 'Point', coordinates: at(half, 0) }, properties: { k: 'flash', c: '#ffffff' } }, { type: 'Feature', geometry: { type: 'Point', coordinates: at(0, -half * 0.1) }, properties: { k: 'flash', c: '#ff453a', b: 1 } });
    }
  }
  map.getSource('fx')?.setData({ type: 'FeatureCollection', features: out });
}
// destellos: dos por cada 1.2 s (menos de 3 por segundo) y el faro rojo una vez por segundo; nada con movimiento reducido
function destellos(ts) {
  if (!map.getLayer('luz-flash')) return;
  if (calmMQ.matches || !sel) { map.setPaintProperty('luz-flash', 'circle-opacity', 0); return; }
  const s = ts % 1200, b = ts % 1000, strobe = s < 90 || (s > 200 && s < 290), beacon = b < 150;
  map.setPaintProperty('luz-flash', 'circle-opacity', ['case', ['has', 'b'], beacon ? 0.95 : 0, strobe ? 1 : 0]);
}
function render(anim) {
  if (!mapReady && !noMap) return;
  if (window.Cabina.frozen) return; // repetición del cielo en pantalla
  const feats = [];
  let n = 0;
  for (const p of planes.values()) {
    if (!visible(p)) continue;
    n++;
    const f = window.Siluetas.familia(p.t, p.cat, isMil(p));
    const lb = p.cs || p.r || p.hex.toUpperCase();
    feats.push({ type: 'Feature', geometry: { type: 'Point', coordinates: mapReady ? shown(p) : predicted(p) }, properties: { id: p.hex, rot: mapReady && p._r != null ? p._r : (p.trk || 0), f, s: window.Siluetas.TAM[f] || 1, alt: p.alt === 'g' ? -1 : (p.alt ?? 0), sel: p.hex === sel ? 1 : 0, em: emerg(p) ? 1 : 0, old: Date.now() - p.ts > 15000 ? 1 : 0, imp: impreciso(p) ? 1 : 0, lb, sk: p.hex === sel ? 1e6 : (p.alt === 'g' ? 0 : (p.alt || 0)) } });
  }
  map?.getSource('ac')?.setData({ type: 'FeatureCollection', features: feats });
  if (mapReady) efectos(feats);
  if (anim) return;
  if (noMap) renderNoMap();
  $('#count').textContent = n ? `${fmt(n)} aviones` : (lastFetch ? '0 aviones' : '…');
  if (sel && mapReady) drawTrail();
}
setInterval(() => { if (mapReady && !document.hidden && current === 'radar') render(); }, 1000);
// edad de la última lectura ADS-B, siempre a la vista en el radar
function freshTick() {
  if (document.hidden) return;
  const el = $('#fresh'); if (!el) return;
  const age = lastOk ? (Date.now() - lastOk) / 1000 : null, f = N.frescura(age, 'radar');
  const txt = age == null ? 'conectando' : f === 'caduco' ? 'sin señal ' + N.edadTxt(age).replace('hace ', '') : 'ADS-B ' + N.edadTxt(age);
  if (el.textContent !== txt) el.textContent = txt;
  el.className = 'fresh ' + f;
}
setInterval(freshTick, 1000);
// animación: aviones que avanzan suave y un pulso en el elegido
let lastFrame = 0;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
function frame(ts) {
  requestAnimationFrame(frame);
  if (!mapReady || document.hidden || current !== 'radar' || ts - lastFrame < 80) return;
  lastFrame = ts;
  render(true);
  destellos(ts);
  if (sel) { hud(); camara(); }
}
requestAnimationFrame(frame);

// ---------- selección ----------
let sel = null, selApt = null, sheetBig = false, photoKey = '', selSeen = 0, listAll = false;
const infoCache = {};
const traceCache = {};
// Planespotters bloquea servidores en la nube; la foto se pide desde el teléfono
async function photoDirect(hex, reg) {
  const get = async (u) => { const r = await fetch(u, { cache: 'force-cache' }); if (!r.ok) throw new Error('HTTP ' + r.status); return (await r.json())?.photos || []; };
  try {
    let ph = await get(`https://api.planespotters.net/pub/photos/hex/${hex}${reg ? '?reg=' + encodeURIComponent(reg) : ''}`);
    if (!ph.length && reg) ph = await get(`https://api.planespotters.net/pub/photos/reg/${encodeURIComponent(reg)}`);
    const x = ph[0]; if (!x) return null;
    return { src: x.thumbnail_large?.src || x.thumbnail?.src, link: x.link, by: x.photographer };
  } catch { return null; }
}
function select(hex, fly) {
  if (hex && hex !== sel) SND('tick');
  if (window.Cabina.frozen) return window.Cielo?.pick?.(hex);
  const p = planes.get(hex); if (!p) return;
  const nuevo = sel !== hex;
  if (nuevo) { photoKey = ''; sheetBig = false; camSeg = null; $('#recentrar').hidden = true; }
  if (nuevo) window.Tele?.elige(p);
  setOverlay('flight'); selSeen = Date.now();
  sel = hex; selApt = null; selLast = { cs: csOf(p) }; openSheet(); $('#results').hidden = true;
  if (wide()) $('#sheet').classList.toggle('big', sheetBig);
  else if (nuevo && !zen) hs = prefs.hsPref || 'peek';
  renderSheet(); render();
  if (!wide()) { aplicaHoja(); hud(true); if (mapReady && fly) focusOn(p.lon, p.lat, Math.max(map.getZoom(), 9)); }
  else if (mapReady) focusOn(p.lon, p.lat, fly ? Math.max(map.getZoom(), 9) : null);
  air(p);
  if (!infoCache[hex] || infoCache[hex].err) {
    infoCache[hex] = { loading: true };
    api({ a: 'info', hex, cs: p.cs || '', reg: p.r || '' }).then(async (d) => {
      if (!d.photo) { d.loading = true; infoCache[hex] = d; if (sel === hex) renderSheet(); const ph = await photoDirect(hex, p.r || d.aircraft?.registration || ''); delete d.loading; if (ph) d.photo = ph; }
      infoCache[hex] = d; if (sel === hex) { renderSheet(); render(); }
    }).catch(() => { infoCache[hex] = { err: 1 }; if (sel === hex) renderSheet(); });
  }
  const tc = traceCache[hex];
  if (!tc || (!tc.loading && Date.now() - tc.t > 120000)) {
    traceCache[hex] = { loading: true, pts: tc?.pts || [], t: Date.now() };
    api({ a: 'trace', hex }).then((d) => { traceCache[hex] = { pts: d.pts || [], src: d.src, t: Date.now() }; if (sel === hex) { renderSheet(); if (mapReady) drawTrail(); } }).catch(() => { traceCache[hex] = { pts: [], t: Date.now(), err: 1 }; });
  }
}
// un solo panel abierto a la vez: vuelo, capas, qué va sobre mí, búsqueda u otra ventana
let activeOverlay = null;
function setOverlay(name) {
  if (name !== 'layers') $('#pop-layers').hidden = true;
  if (name !== 'results') { $('#results').hidden = true; listAll = false; }
  if (name !== 'overhead' && name !== 'modal' && !$('#modal').hidden) $('#modal').hidden = true;
  if (name && name !== 'flight' && !wide() && !$('#sheet').hidden && (sel || selApt || skyOpen)) {
    // con avión elegido no se pierde: capas y búsqueda bajan la hoja a la tira; otra ventana la deja en chip
    if (sel) { if (name === 'layers' || name === 'results') { if (hs === 'mid' || hs === 'full') ponHoja('peek'); } else ponHoja('chip'); }
    else closeSheet(true);
  }
  if (name === 'flight' && wide() && prefs.sideOff) { prefs.sideOff = false; savePrefs(); applySide(true); }
  activeOverlay = name;
}
window.Cabina.setOverlay = setOverlay;
Object.assign(window.Cabina, {
  map: () => map, ready: () => mapReady, noMap: () => noMap, view: () => current, routeOf: (p) => routeOf(p), select: (h, f) => select(h, f), render: () => render(),
  altHex: (a) => altHex(a), isMil: (p) => isMil(p), airline: (cs) => airline(cs), toast: (a, b, c) => toast(a, b, c), closeSheet: () => closeSheet(), wide: () => wide(),
  api: (...a) => api(...a), ingest: (d) => ingest(d), fmt: (v, d) => fmt(v, d), altTxt: (a) => altTxt(a), bearing: (a, b, c, d) => bearing(a, b, c, d), elev: (a) => a.e,
});
function closeSheet(keep) {
  if (!keep && activeOverlay === 'flight') activeOverlay = null;
  sel = null; selApt = null; photoKey = ''; sheetBig = false; skyOpen = false; $('#sheet').classList.remove('big');
  map?.getSource('trail')?.setData({ type: 'FeatureCollection', features: [] }); map?.getSource('rt')?.setData({ type: 'FeatureCollection', features: [] }); map?.getSource('lead')?.setData({ type: 'FeatureCollection', features: [] });
  camSeg = null; selLast = null; $('#recentrar').hidden = true;
  if (wide()) renderSheet(); else { $('#sheet').hidden = true; $('#sheet').style.transform = ''; $('#peek').hidden = false; renderPeek(); hs = 'peek'; aplicaHoja(); hud(true); }
  render();
}
// ---------- disposición: barra lateral en pantalla ancha, hoja abajo en el teléfono ----------
const wideQ = matchMedia('(min-width: 900px) and (min-height: 561px)');
const wide = () => wideQ.matches;
let skyOpen = false;
function openSheet() {
  const sh = $('#sheet');
  if (sh.hidden) {
    sh.hidden = false;
    if (wide()) { sh.classList.remove('in'); void sh.offsetWidth; sh.classList.add('in'); }
    else { sh.classList.add('drag'); sh.style.transform = `translate3d(0,${sh.offsetHeight + 24}px,0)`; void sh.offsetWidth; sh.classList.remove('drag'); }
  }
  $('#peek').hidden = true;
  if (!wide() && !sel) { hs = 'mid'; requestAnimationFrame(() => aplicaHoja()); }
}
// ---------- hoja del avión en el teléfono: 4 estados y pantalla limpia ----------
// El avión elegido (sel) es un dato; la hoja es solo una vista. Esconderla (chip) o entrar a pantalla limpia
// deja el avión elegido, su ruta, su estela y sus datos en vivo.
// chip: píldora arriba · peek: tira de 88 px · mid: 45 % · full: 88 %. Todo se mueve con transform (sin animar alto).
let hs = 'peek', zen = false, camSeg = null, camT = 0, carrusel = null;
const ESTADOS = ['chip', 'peek', 'mid', 'full'];
const sabPx = (() => { let v = null; return () => { if (v == null) { const d = document.createElement('div'); d.style.cssText = 'position:fixed;visibility:hidden;padding-bottom:env(safe-area-inset-bottom)'; document.body.append(d); v = parseFloat(getComputedStyle(d).paddingBottom) || 0; d.remove(); } return v; }; })();
const conAvion = () => !!sel && !wide() && current === 'radar';
function hsAlto(s = hs) { const H = innerHeight; return s === 'chip' || s === 'cerrar' ? 0 : s === 'peek' ? 88 + sabPx() : s === 'mid' ? Math.round(H * (H <= 560 ? 0.66 : 0.45)) : Math.round(H * (H <= 560 ? 0.94 : 0.88)); }
function tabsAlto() { const t = document.querySelector('.tabs'); return t && getComputedStyle(t).display !== 'none' ? t.offsetHeight : 0; }
function aplicaHoja(anim = true) {
  const b = document.body, sh = $('#sheet'), ca = conAvion();
  b.classList.toggle('con-avion', ca);
  for (const s of ESTADOS) b.classList.toggle('hs-' + s, ca && hs === s);
  b.classList.toggle('zen', zen && !wide() && current === 'radar');
  $('#zenx').hidden = !(zen && !wide());
  $('#chip').hidden = !(ca && hs === 'chip' && !zen);
  if (wide()) { sh.style.transform = ''; $('#strip').hidden = true; document.documentElement.style.setProperty('--hoja', '0px'); return; }
  if (!sh.hidden) {
    if (!anim) sh.classList.add('drag');
    const fuera = zen || (ca && hs === 'chip');
    sh.style.transform = `translate3d(0,${fuera ? sh.offsetHeight + 24 : Math.max(0, sh.offsetHeight - hsAlto())}px,0)`;
    sh.toggleAttribute('inert', fuera);
    if (!anim) { void sh.offsetWidth; sh.classList.remove('drag'); }
  }
  document.documentElement.style.setProperty('--hoja', (sh.hidden || zen || (ca && hs === 'chip') ? 0 : hsAlto()) + tabsAlto() + 'px');
  renderStrip(); renderChip();
  ajustaCamara(anim);
}
// el avión aterriza en el centro óptico de lo que queda libre: padding del mapa = lo que tapan la barra y la hoja
function ajustaCamara(anim = true) {
  if (!mapReady || wide()) return;
  const pad = viewPad(), p = sel && planes.get(sel);
  if (p && camSeg !== sel) {
    const [lo, la] = p._d || [p.lon, p.lat], pt = map.project([lo, la]), W = map.getContainer().clientWidth, H = map.getContainer().clientHeight;
    const dentro = pt.x > pad.left + 30 && pt.x < W - pad.right - 30 && pt.y > pad.top + 30 && pt.y < H - pad.bottom - 30;
    if (!dentro) { map.easeTo({ center: [lo, la], padding: pad, duration: anim && !calm.matches ? 280 : 0 }); return; }
  }
  map.easeTo({ padding: pad, duration: anim && !calm.matches ? 280 : 0 });
}
function ponHoja(s, anim = true) {
  if (s === 'cerrar' || (s === 'chip' && !sel)) return closeSheet();
  if (zen) zen = false;
  hs = s;
  if (sel && (s === 'peek' || s === 'mid') && prefs.hsPref !== s) { prefs.hsPref = s; savePrefs(); }
  if ((s === 'mid' || s === 'full') && activeOverlay === 'layers') { $('#pop-layers').hidden = true; activeOverlay = 'flight'; }
  aplicaHoja(anim);
}
function ponZen(on) {
  zen = !!on; if (zen) { $('#pop-layers').hidden = true; $('#results').hidden = true; }
  aplicaHoja(); hud(true);
}
window.Cabina.zen = (on) => ponZen(on);
window.Cabina.hoja = () => { try { aplicaHoja(false); hud(true); } catch {} };
// tocar el cielo vacío: mid/full → tira, tira → chip, chip → pantalla limpia, pantalla limpia → vuelve
function cieloVacio() {
  if (wide()) { if (sel || selApt) closeSheet(); return; }
  if (sel) { if (zen) ponZen(false); else if (hs === 'mid' || hs === 'full') ponHoja('peek'); else if (hs === 'peek') ponHoja('chip'); else ponZen(true); return; }
  if (zen) return ponZen(false);
  if (selApt || skyOpen) closeSheet();
}
window.Cabina.cieloVacio = () => cieloVacio();
window.Cabina.sel = () => sel;
// datos para la vista de cámara: aviones en vivo, desde dónde miras y la declinación magnética del aeropuerto más cercano (WMM2025)
window.Cabina.vista = {
  planes: () => planes, sel: () => sel, elige: (h) => { sel = null; select(h, false); }, impreciso: (p) => impreciso(p), routeOf: (p) => routeOf(p), fmt: (v, d) => fmt(v, d),
  obs() {
    if (me) return { la: me.lat, lo: me.lng, hM: me.hM ?? prefs.homeElev ?? 2240, k: 'tu ubicación' };
    if (prefs.home) return { la: prefs.home.lat, lo: prefs.home.lng, hM: prefs.homeElev ?? 2240, k: 'tu punto' };
    return { la: 19.4363, lo: -99.0721, hM: 2230, k: 'MMMX', falta: true };
  },
  declinacion(la, lo) { let b = null, bd = 1e9; for (const a of window.AEROP || []) { if (a.v == null) continue; const d = distNm(la, lo, a.la, a.lo); if (d < bd) { bd = d; b = a; } } return b && bd < 250 ? { v: b.v, de: b.i } : null; },
  ubicacion: () => startLoc(false), prefs: () => prefs, guarda: () => savePrefs(), idb: () => IDB,
};
// tira de la hoja: indicativo, ruta, altitud, velocidad, avance y botones rápidos
function renderStrip() {
  const st = $('#strip'); if (!st) return;
  if (!conAvion()) { if (!st.hidden) st.hidden = true; return; }
  st.hidden = false;
  const p = planes.get(sel);
  if (!p) { const k = 'x:' + sel; if (st.dataset.k !== k) { st.dataset.k = k; st.innerHTML = `<div class="st-a"><div class="st-id"><b class="b6">${esc((selLast?.cs) || sel.toUpperCase())}</b><span>Señal perdida</span></div><div class="st-bt"><button data-sig aria-label="Siguiente tráfico activo" title="Siguiente tráfico">Siguiente</button><button data-close aria-label="Cerrar"><svg><use href="#i-x"/></svg></button></div></div><div class="st-b"><span>Ya no llegan datos de este avión: aterrizó o salió de cobertura.</span></div>`; } return; }
  const rt = routeOf(p), viejo = (Date.now() - p.ts) / 1000;
  let pct = null; if (rt && rt.o.la != null && rt.d.la != null) { const a = distNm(rt.o.la, rt.o.lo, p.lat, p.lon), b = distNm(p.lat, p.lon, rt.d.la, rt.d.lo); pct = Math.round(Math.max(0, Math.min(100, a / (a + b) * 100))); }
  const vs = p.vs == null || Math.abs(p.vs) < 150 ? '' : p.vs > 0 ? ' ↑' : ' ↓';
  const datos = `${p.alt === 'g' ? 'En tierra' : p.alt == null ? '—' : fmt(p.alt) + ' ft' + vs} · ${p.gs == null ? '—' : fmt(p.gs) + ' kt'}${viejo > 20 ? ` · sin datos ${N.edadTxt(viejo).replace('hace ', 'hace ')}` : ''}`;
  const k = [p.hex, rt ? (rt.o.a || rt.o.i) + '-' + (rt.d.a || rt.d.i) : '', pct != null ? 1 : 0, camSeg === sel ? 1 : 0, isFollowed(p) ? 1 : 0].join('|');
  if (st.dataset.k !== k) {
    st.dataset.k = k;
    st.innerHTML = `<div class="st-a"><div class="st-id"><b class="b6">${esc(csOf(p))}</b><span>${rt ? esc((rt.o.a || rt.o.i) + ' → ' + (rt.d.a || rt.d.i)) : esc(tipoNombre(p.t, p.desc) || 'Ruta desconocida')}</span></div>
     <div class="st-bt">${noMap ? '' : `<button data-camseg class="${camSeg === sel ? 'on' : ''}" aria-pressed="${camSeg === sel}" aria-label="Seguir con la cámara" title="Seguir con la cámara"><svg><use href="#i-target"/></svg></button>`}<button data-log aria-label="Lo vi" title="Lo vi"><svg><use href="#i-book"/></svg></button><button data-panel aria-label="Tablero" title="Tablero"><svg><use href="#i-gauge"/></svg></button><button data-close aria-label="Cerrar" title="Cerrar"><svg><use href="#i-x"/></svg></button></div></div>
     <div class="st-b"><span class="mono" id="stDat"></span>${pct != null ? `<i class="st-bar" aria-hidden="true"><i id="stBar"></i></i><span class="mono" id="stPct"></span>` : ''}</div>`;
  }
  const d = $('#stDat'); if (d && d.textContent !== datos) d.textContent = datos;
  if (pct != null) { const bb = $('#stBar'), pp = $('#stPct'); if (bb) bb.style.transform = `scaleX(${pct / 100})`; if (pp && pp.textContent !== pct + ' %') pp.textContent = pct + ' %'; }
}
let selLast = null;
function renderChip() {
  const c = $('#chip'); if (!c || c.hidden) return;
  const p = planes.get(sel);
  const t = p ? `${csOf(p)} · ${p.alt === 'g' ? 'En tierra' : p.alt == null ? '—' : fmt(p.alt) + ' ft'}${p.vs == null || Math.abs(p.vs) < 150 ? '' : p.vs > 0 ? ' ↑' : ' ↓'}` : `${selLast?.cs || (sel || '').toUpperCase()} · Señal perdida`;
  if (c.dataset.t !== t) { c.dataset.t = t; c.innerHTML = `<button class="ch-m" data-chipup aria-label="Mostrar la ficha"><b class="mono">${esc(t)}</b><svg><use href="#i-chev"/></svg></button><button class="ch-x" data-chipx aria-label="Soltar el avión"><svg><use href="#i-x"/></svg></button>`; }
}
$('#chip').addEventListener('click', (e) => { if (e.target.closest('[data-chipx]')) return closeSheet(); if (e.target.closest('[data-chipup]')) ponHoja(prefs.hsPref || 'peek'); });
$('#zenx').addEventListener('click', () => ponZen(false));
$('#b-zen').addEventListener('click', () => ponZen(true));
// vista de cámara: se carga solo cuando se pide
async function abreVista() {
  try { await cargarJs('geocielo.js'); await cargarJs('vista.js'); setOverlay(null); window.Vista.abrir(); }
  catch { toast('No se pudo abrir la cámara', 'Revisa la conexión y vuelve a intentar.', 'var(--red)'); }
}
$('#b-cam').addEventListener('click', abreVista);
$('#recentrar').addEventListener('click', () => { if (sel) { camSeg = sel; camT = 0; $('#recentrar').hidden = true; renderStrip(); } });
// carrusel: deslizar la tira salta al avión más cercano siguiente o anterior (orden fijo durante 20 s para que ir y volver sea predecible)
function saltaAvion(dir) {
  const c = mapReady ? map.getCenter() : null, ref = c ? { la: c.lat, lo: c.lng } : (planes.get(sel) ? { la: planes.get(sel).lat, lo: planes.get(sel).lon } : null); if (!ref) return;
  if (!carrusel || Date.now() - carrusel.t > 20000) carrusel = { t: Date.now(), ls: [...planes.values()].filter((q) => visible(q) && q.alt !== 'g').sort((a, b) => distNm(ref.la, ref.lo, a.lat, a.lon) - distNm(ref.la, ref.lo, b.lat, b.lon)).slice(0, 40).map((q) => q.hex) };
  const ls = carrusel.ls.filter((h) => planes.has(h)); if (!ls.length) return;
  let i = ls.indexOf(sel); i = i < 0 ? 0 : (i + dir + ls.length) % ls.length; carrusel.t = Date.now();
  select(ls[i], false);
}
// mini-HUD junto al avión (pantalla limpia o chip) y línea de rumbo de 2 minutos
let leadT = 0;
function hud(force) {
  const el = $('#hud'), p = sel && planes.get(sel);
  if (p && mapReady && (force || performance.now() - leadT > 500)) {
    leadT = performance.now(); const [lo, la] = p._d || [p.lon, p.lat];
    const f = p.alt !== 'g' && p.gs > 40 && p.trk != null ? [{ type: 'Feature', geometry: { type: 'LineString', coordinates: [[lo, la], N.destino(la, lo, p.trk, p.gs / 30)] } }] : [];
    map.getSource('lead')?.setData({ type: 'FeatureCollection', features: f });
  } else if (!p && mapReady && force) map.getSource('lead')?.setData({ type: 'FeatureCollection', features: [] });
  const on = !!p && mapReady && !wide() && current === 'radar' && (zen || hs === 'chip');
  if (!on) { if (!el.hidden) el.hidden = true; return; }
  const pt = map.project(p._d || [p.lon, p.lat]);
  const t = `${p.alt === 'g' ? 'GND' : p.alt == null ? '—' : p.alt >= TA ? 'FL' + String(Math.round(p.alt / 100)).padStart(3, '0') : fmt(p.alt)} · ${p.gs == null ? '—' : fmt(p.gs) + ' kt'}${p.vs == null || Math.abs(p.vs) < 150 ? '' : ' · ' + (p.vs > 0 ? '+' : '−') + fmt(Math.abs(p.vs))}`;
  if (el.textContent !== t) el.textContent = t;
  el.hidden = false; el.style.transform = `translate3d(${Math.round(pt.x + 20)}px,${Math.round(pt.y - 30)}px,0)`;
}
// Seguir con la cámara: el avión queda un poco atrás del centro para ver más cielo por delante de su rumbo.
// Se suelta en cuanto el dedo mueve el mapa y aparece "Recentrar".
function camara() {
  if (!camSeg || camSeg !== sel || !mapReady) return;
  const p = planes.get(sel); if (!p) return;
  const now = performance.now(); if (now - camT < 1000) return; camT = now;
  const pad = viewPad(), W = map.getContainer().clientWidth - pad.left - pad.right, H = map.getContainer().clientHeight - pad.top - pad.bottom;
  const [lo, la] = p._d || [p.lon, p.lat];
  const dt = 1.05, nmS = (p.gs || 0) / 3600, fut = p.alt !== 'g' && p.trk != null ? N.destino(la, lo, p.trk, nmS * dt) : [lo, la];
  const mpp = 40075016.686 * Math.cos(rad(la)) / (512 * Math.pow(2, map.getZoom())), leadNm = p.trk != null && p.alt !== 'g' ? 0.2 * Math.min(W, H) * mpp / 1852 : 0;
  const c = leadNm ? N.destino(fut[1], fut[0], p.trk, leadNm) : fut;
  map.easeTo({ center: c, padding: pad, duration: calm.matches ? 0 : 1050, easing: (t) => t });
}
(() => {
  const sh = $('#sheet'), body = $('#sheetbody');
  let d = null, raf = 0, yp = 0;
  const setY = () => { raf = 0; sh.style.transform = `translate3d(0,${yp.toFixed(1)}px,0)`; };
  const mover = (y) => { yp = y; if (!raf) raf = requestAnimationFrame(setY); };
  const inicio = (y, t) => { d = { y0: y, base: zen || hs === 'chip' ? sh.offsetHeight : sh.offsetHeight - hsAlto(), pts: [{ y, t }], dy: 0 }; sh.classList.add('drag'); };
  const paso = (y, t) => {
    d.dy = y - d.y0; d.pts.push({ y, t }); while (d.pts.length > 2 && t - d.pts[0].t > 100) d.pts.shift();
    let Y = d.base + d.dy; if (Y < 0) Y *= 0.25; mover(Math.min(Y, sh.offsetHeight + 24));
  };
  const fin = () => {
    if (!d) return; const v = d.pts.length < 2 ? 0 : (d.pts[d.pts.length - 1].y - d.pts[0].y) / Math.max(1, d.pts[d.pts.length - 1].t - d.pts[0].t);
    const vis = sh.offsetHeight - (d.base + d.dy), est = sel ? ESTADOS : ['cerrar', 'peek', 'mid', 'full'], cur = Math.max(0, est.indexOf(hs));
    let s; window.Cabina._v = v;
    if (Math.abs(d.dy) < 6) s = hs;
    else if (v > 1.1 || (v > 0.5 && d.dy > innerHeight * 0.3)) s = est[0];   // jalón rápido hacia abajo: directo a chip (o cerrar)
    else if (v > 0.35) s = est[Math.max(0, cur - 1)];
    else if (v < -0.35) s = est[Math.min(3, cur + 1)];
    else s = est.reduce((a, b) => Math.abs(hsAlto(b) - vis) < Math.abs(hsAlto(a) - vis) ? b : a);
    d = null; if (raf) { cancelAnimationFrame(raf); raf = 0; }
    sh.classList.remove('drag'); ponHoja(s);
  };
  // asa y tira: Pointer Events con captura para que el arrastre no se pierda si el dedo sale del asa
  for (const el of [$('#grab'), $('#strip')]) {
    // el movimiento se escucha en el documento: aunque el dedo salga del asa al bajar rápido, el arrastre no se pierde.
    // El asa captura el puntero; la tira no (tiene botones y su clic debe llegarles).
    let pd = null;
    const mv = (e) => {
      if (!pd || e.pointerId !== pd.id) return;
      const dx = e.clientX - pd.x, dy = e.clientY - pd.y;
      if (!pd.eje) { if (Math.hypot(dx, dy) < 8) return; pd.eje = el.id === 'strip' && Math.abs(dx) > Math.abs(dy) * 1.3 ? 'x' : 'y'; if (pd.eje === 'y') inicio(pd.y, pd.t); el._drag = true; }
      if (pd.eje === 'y') paso(e.clientY, e.timeStamp);
      else { const k = Math.max(-60, Math.min(60, dx)); el.style.transform = `translate3d(${k}px,0,0)`; }
    };
    const up = (e) => {
      if (!pd || e.pointerId !== pd.id) return; const eje = pd.eje, dx = e.clientX - pd.x; pd = null;
      removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
      if (eje === 'y') fin();
      else if (eje === 'x') { el.style.transform = ''; if (Math.abs(dx) > 50) saltaAvion(dx < 0 ? 1 : -1); }
      setTimeout(() => { el._drag = false; }, 60);
    };
    el.addEventListener('pointerdown', (e) => {
      if (wide() || (e.pointerType === 'mouse' && e.button)) return;
      pd = { x: e.clientX, y: e.clientY, t: e.timeStamp, id: e.pointerId, eje: null };
      if (el.id === 'grab') try { el.setPointerCapture(e.pointerId); } catch {}
      addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
    });
  }
  // contenido: en full se desplaza normal; si está arriba del todo y jalas hacia abajo, la hoja toma el gesto.
  // En peek o mid, deslizar hacia arriba sube la hoja antes de desplazar el contenido.
  let tb = null;
  body.addEventListener('touchstart', (e) => { if (wide() || sh.hidden || e.touches.length !== 1) return; tb = { x: e.touches[0].clientX, y: e.touches[0].clientY, on: false }; }, { passive: true });
  body.addEventListener('touchmove', (e) => {
    if (!tb) return; const y = e.touches[0].clientY, dy = y - tb.y, dx = e.touches[0].clientX - tb.x;
    if (!tb.on) {
      if (Math.abs(dy) < 6 || Math.abs(dx) > Math.abs(dy)) return;
      if ((dy < 0 && hs !== 'full') || (dy > 0 && body.scrollTop <= 0)) { tb.on = true; inicio(tb.y, e.timeStamp); } else { tb = null; return; }
    }
    e.preventDefault(); paso(y, e.timeStamp);
  }, { passive: false });
  const tEnd = () => { if (tb?.on) fin(); tb = null; };
  body.addEventListener('touchend', tEnd); body.addEventListener('touchcancel', tEnd);
  addEventListener('resize', () => { if (!sh.hidden) aplicaHoja(false); });
})();
function sideOff() { return wide() && !!prefs.sideOff; }
function applySide(anim) {
  document.body.classList.toggle('side-off', !!prefs.sideOff);
  const b = $('#b-side'); const t = prefs.sideOff ? 'Mostrar la barra lateral' : 'Plegar la barra lateral';
  b.setAttribute('aria-label', t); b.title = t; b.classList.toggle('on', !!prefs.sideOff);
  if (typeof mapReady !== 'undefined' && mapReady && wide()) map.easeTo({ padding: viewPad(), duration: anim ? 350 : 0 });
}
$('#b-side').addEventListener('click', () => { prefs.sideOff = !prefs.sideOff; savePrefs(); applySide(true); });
$('#b-tema').addEventListener('click', () => setTema(!noche()));
setTema(noche());
function viewPad(closed) {
  if (wide()) return sideOff() ? { left: 76, top: 76, right: 70, bottom: 20 } : { left: 12 + 392 + 20, top: 20, right: 70, bottom: 20 };
  const sh = $('#sheet');
  const sat = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sat-px')) || 0;
  if (zen && current === 'radar') return { left: 0, right: 0, top: 16 + sat, bottom: 16 + sabPx() };
  if (closed || sh.hidden) return { left: 0, right: 0, top: 60 + sat, bottom: 70 };
  if (sel && hs === 'chip') return { left: 0, right: 0, top: 64 + sat, bottom: 16 + sabPx() };
  return { left: 0, right: 0, top: (sel ? 16 : 60) + sat, bottom: hsAlto() + tabsAlto() + 10 };
}
// mueve el mapa para que el punto quede en la parte que se ve (fuera de la barra o de la hoja)
function focusOn(lng, lat, zoom) {
  if (!mapReady) return;
  requestAnimationFrame(() => {
    const pad = viewPad();
    const pt = map.project([lng, lat]), W = map.getContainer().clientWidth, H = map.getContainer().clientHeight;
    const inside = pt.x > pad.left + 30 && pt.x < W - pad.right - 30 && pt.y > pad.top + 30 && pt.y < H - pad.bottom - 30;
    if (inside && zoom == null) return;
    map.easeTo({ center: [lng, lat], padding: pad, ...(zoom != null ? { zoom } : {}), duration: calm.matches ? 0 : 750, easing: (t) => 1 - Math.pow(1 - t, 3) });
  });
}
applySide(false);
wideQ.addEventListener('change', () => { aplicaHoja(false); if (!mapReady) return; if (wide()) { openSheet(); renderSheet(); } else if (!sel && !selApt && !skyOpen) { $('#sheet').hidden = true; $('#peek').hidden = false; renderPeek(); } map.easeTo({ padding: viewPad(), duration: 0 }); });
function altHex(a) { const AS = noche() ? ALT_STOPS_N : ALT_STOPS; const stops = AS.map(([h, c]) => [h, [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16))]); if (a == null || a === 'g') return '#8e8e93'; for (let i = 1; i < stops.length; i++) if (a <= stops[i][0]) { const [a0, c0] = stops[i - 1], [a1, c1] = stops[i], k = (a - a0) / (a1 - a0); return 'rgb(' + c0.map((v, j) => Math.round(v + (c1[j] - v) * k)).join(',') + ')'; } return AS[AS.length - 1][1]; }
function drawTrail() {
  const p = planes.get(sel); if (!p) return;
  const desde = tramoDesde(flightSeries(p)), tr = (traceCache[p.hex]?.pts || []).filter((x) => x[0] >= desde);
  const lastT = tr.length ? tr[tr.length - 1][0] : 0;
  const pts = N.simplifica([...tr.map((x) => [x[2], x[1], x[3] === 'g' ? 0 : x[3]]), ...p.trail.filter((x) => !x[3] || x[3] > lastT), [...(p._d || predicted(p)), p.alt === 'g' ? 0 : p.alt]], 0.08);
  const feats = [];
  const n = pts.length;
  for (let i = 1; i < n; i++) feats.push({ type: 'Feature', properties: { c: altHex(pts[i][2]), o: +(0.35 + 0.6 * Math.pow(i / n, 0.6)).toFixed(2) }, geometry: { type: 'LineString', coordinates: [pts[i - 1].slice(0, 2), pts[i].slice(0, 2)] } });
  map.getSource('trail').setData({ type: 'FeatureCollection', features: feats });
  const rt = routeOf(p);
  if (rt && rt.d.la != null) {
    const [lo, la] = predicted(p);
    map.getSource('rt').setData({ type: 'FeatureCollection', features: [{ type: 'Feature', geometry: { type: 'MultiLineString', coordinates: N.circuloMaximo(la, lo, rt.d.la, rt.d.lo) } }] });
  } else map.getSource('rt').setData({ type: 'FeatureCollection', features: [] });
}
function gc(a, b, c, d, n = 48) { const out = []; const p1 = rad(a), l1 = rad(b), p2 = rad(c), l2 = rad(d); const dd = 2 * Math.asin(Math.sqrt(Math.sin((p2 - p1) / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin((l2 - l1) / 2) ** 2)); if (!dd) return [[b, a], [d, c]]; for (let i = 0; i <= n; i++) { const f = i / n, A = Math.sin((1 - f) * dd) / Math.sin(dd), B = Math.sin(f * dd) / Math.sin(dd); const x = A * Math.cos(p1) * Math.cos(l1) + B * Math.cos(p2) * Math.cos(l2), y = A * Math.cos(p1) * Math.sin(l1) + B * Math.cos(p2) * Math.sin(l2), z = A * Math.sin(p1) + B * Math.sin(p2); out.push([deg(Math.atan2(y, x)), deg(Math.atan2(z, Math.sqrt(x * x + y * y)))]); } return out; }
function refPoint() { if (me) return { lat: me.lat, lng: me.lng, k: 'ti' }; if (prefs.home) return { ...prefs.home, k: 'tu punto' }; return null; }
window.Cabina.refPoint = () => refPoint(); window.Cabina.distNm = (a, b, c, d) => distNm(a, b, c, d);
// sin ubicación: el aeropuerto grande más cercano al centro del mapa
function refApt() {
  const c = mapReady ? map.getCenter() : { lat: prefs.view.lat, lng: prefs.view.lng };
  let best = null; for (const a of APT) { if (a.t < 3) continue; const d = distNm(c.lat, c.lng, a.la, a.lo); if (!best || d < best.d) best = { a, d }; }
  return best && best.d < 150 ? { lat: best.a.la, lng: best.a.lo, k: best.a.a || best.a.i, apt: true } : null;
}
// ---------- aeropuertos de México (OurAirports) ----------
const APT = window.AEROP || [];
const aptIdx = {}; for (const a of APT) { aptIdx[a.i] = a; if (a.a && !aptIdx[a.a]) aptIdx[a.a] = a; }
function aptBy(code) { return code ? aptIdx[String(code).toUpperCase()] || null : null; }
const EDO = { AGU: 'Aguascalientes', BCN: 'Baja California', BCS: 'Baja California Sur', CAM: 'Campeche', CHP: 'Chiapas', CHH: 'Chihuahua', COA: 'Coahuila', COL: 'Colima', DIF: 'Ciudad de México', CMX: 'Ciudad de México', DUR: 'Durango', GUA: 'Guanajuato', GRO: 'Guerrero', HID: 'Hidalgo', JAL: 'Jalisco', MEX: 'Estado de México', MIC: 'Michoacán', MOR: 'Morelos', NAY: 'Nayarit', NLE: 'Nuevo León', OAX: 'Oaxaca', PUE: 'Puebla', QUE: 'Querétaro', ROO: 'Quintana Roo', SLP: 'San Luis Potosí', SIN: 'Sinaloa', SON: 'Sonora', TAB: 'Tabasco', TAM: 'Tamaulipas', TLA: 'Tlaxcala', VER: 'Veracruz', YUC: 'Yucatán', ZAC: 'Zacatecas' };
const cdmx = (s) => String(s || '').replace(/Mexico City/g, 'Ciudad de México');
function aptNombre(a) {
  let n = cdmx(a.n).trim(), m;
  if ((m = n.match(/^(.*?)\s*International Airport$/i))) return 'Aeropuerto Internacional ' + m[1];
  if ((m = n.match(/^(.*?)\s*(Military )?Air Base$/i))) return 'Base Aérea ' + m[1];
  if ((m = n.match(/^(.*?)\s*National Airport$/i))) return 'Aeropuerto Nacional ' + m[1];
  if ((m = n.match(/^(.*?)\s*Airport$/i))) return 'Aeropuerto ' + m[1];
  if ((m = n.match(/^(.*?)\s*(Airstrip|Aerodrome|Airfield)$/i))) return 'Aeródromo ' + m[1];
  return n;
}
function aptCiudad(a) { const c = cdmx(a.c), e = EDO[a.r] || ''; return c && e && c !== e ? c + ', ' + e : (c || e); }
const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase();
function findApt(q) {
  const k = norm(q).trim(); if (!k) return [];
  const out = [];
  for (const a of APT) {
    let s = 0;
    if (a.i === k || a.a === k) s = 100;
    else if (a.i.startsWith(k) || (a.a || '').startsWith(k)) s = 60;
    else { const hay = norm(aptNombre(a) + ' ' + a.n + ' ' + aptCiudad(a)); if (k.length >= 3 && hay.includes(k)) s = 30 + a.t * 3; }
    if (s) out.push([s + a.t, a]);
  }
  return out.sort((x, y) => y[0] - x[0]).map((x) => x[1]);
}
function aptGeo() { return { type: 'FeatureCollection', features: APT.map((a) => ({ type: 'Feature', properties: { i: a.i, t: a.t }, geometry: { type: 'Point', coordinates: [a.lo, a.la] } })) }; }
function rwyGeo() {
  const f = [];
  for (const a of APT) for (const w of a.w || []) if (w[6] != null && w[8] != null) f.push({ type: 'Feature', properties: { w: w[3] || 100 }, geometry: { type: 'LineString', coordinates: [[w[7], w[6]], [w[9], w[8]]] } });
  return { type: 'FeatureCollection', features: f };
}
const SUP = { ASP: 'asfalto', ASPH: 'asfalto', 'ASP-G': 'asfalto', CON: 'concreto', CONC: 'concreto', PEM: 'pavimento', BIT: 'asfalto', GRE: 'grava', GRV: 'grava', GRVL: 'grava', GVL: 'grava', TURF: 'pasto', GRS: 'pasto', GRASS: 'pasto', DIRT: 'tierra', SAND: 'arena', WATER: 'agua' };
const FRQ = { TWR: 'Torre', GND: 'Superficie', APP: 'Aproximación', DEP: 'Salidas', ARR: 'Llegadas', ATIS: 'ATIS', CLD: 'Autorizaciones', CLNC: 'Autorizaciones', DEL: 'Autorizaciones', UNIC: 'Unicom', CTAF: 'Unicom', RDO: 'Información', INFO: 'Información', AFIS: 'Información', FSS: 'Información', OPS: 'Operaciones', RMP: 'Plataforma', RAMP: 'Plataforma', CNTR: 'Control', CTR: 'Control', MISC: 'Otra' };
function rwyHdg(a, w, end) { // rumbo verdadero de la cabecera
  let h = w[10];
  if (h == null && w[6] != null && w[8] != null) h = bearing(w[6], w[7], w[8], w[9]);
  if (h == null) { const n = parseInt(w[0], 10); if (!isNaN(n)) h = n * 10; }
  if (h == null) return null;
  return end === 0 ? h : (h + 180) % 360;
}
const aptWx = {}, aptWiki = {};
function openApt(code, fly) {
  const a = aptBy(code); if (!a) return;
  if (sel) for (const s of ['trail', 'rt', 'lead']) map?.getSource(s)?.setData({ type: 'FeatureCollection', features: [] });
  setOverlay('flight');
  sel = null; selApt = a.i; photoKey = ''; sheetBig = false;
  openSheet(); $('#sheet').classList.remove('big'); $('#results').hidden = true; $('#sheet').scrollTop = 0;
  const w = aptWx[a.i];
  if (!w || (!w.loading && Date.now() - w.t > 300000)) {
    aptWx[a.i] = { loading: true, t: Date.now() };
    api({ a: 'wx', ids: a.i }).then((j) => { aptWx[a.i] = { m: Array.isArray(j.metar) ? j.metar : [], t: Date.now() }; if (selApt === a.i) renderSheet(); })
      .catch(() => { aptWx[a.i] = { m: [], err: 1, t: Date.now() }; if (selApt === a.i) renderSheet(); });
  }
  renderSheet(); render();
  if (mapReady) focusOn(a.lo, a.la, fly ? Math.max(map.getZoom(), a.t === 3 ? 12 : 12.5) : null);
  const qn = aptNombre(a).replace(/^Aeropuerto Internacional /, 'Aeropuerto Internacional de ');
  if (!aptWiki[a.i] && window.Mundo) { aptWiki[a.i] = { loading: 1 }; Mundo.wiki(qn, aptCiudad(a)).then((w) => { aptWiki[a.i] = w || { none: 1 }; if (selApt === a.i) renderSheet(); }).catch(() => { aptWiki[a.i] = { none: 1 }; }); }
}
function windComp(m, h) { const d = rad(m.wdir - h); return { head: Math.round(m.wspd * Math.cos(d)), cross: Math.round(m.wspd * Math.sin(d)) }; }
function rwyDiagram(a, m) {
  const ws = (a.w || []).filter((w) => w[6] != null && w[8] != null);
  if (!ws.length) return '';
  const k = Math.cos(rad(a.la));
  const P = (la, lo) => [(lo - a.lo) * k * 111.32, (la - a.la) * 110.57];
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  const segs = ws.map((w) => { const p = P(w[6], w[7]), q = P(w[8], w[9]); for (const [x, y] of [p, q]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return { w, p, q }; });
  const W = 320, H = 190, pad = 34;
  const s = Math.min((W - 2 * pad) / Math.max(0.3, x1 - x0), (H - 2 * pad) / Math.max(0.3, y1 - y0));
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  const T = ([x, y]) => [W / 2 + (x - cx) * s, H / 2 - (y - cy) * s];
  let g = '';
  for (const { w, p, q } of segs) {
    const [ax, ay] = T(p), [bx, by] = T(q);
    const len = Math.hypot(bx - ax, by - ay) || 1, ux = (bx - ax) / len, uy = (by - ay) / len;
    const wpx = Math.max(5, Math.min(12, (w[3] || 100) * 0.3048 / 1000 * s * 2.2));
    g += `<line x1="${ax.toFixed(1)}" y1="${ay.toFixed(1)}" x2="${bx.toFixed(1)}" y2="${by.toFixed(1)}" style="stroke:var(--ink)" stroke-width="${wpx.toFixed(1)}"/>`;
    g += `<line x1="${(ax + ux * 6).toFixed(1)}" y1="${(ay + uy * 6).toFixed(1)}" x2="${(bx - ux * 6).toFixed(1)}" y2="${(by - uy * 6).toFixed(1)}" style="stroke:var(--bg)" stroke-width="1" stroke-dasharray="5 5" opacity=".8"/>`;
    g += `<text x="${(ax - ux * 15).toFixed(1)}" y="${(ay - uy * 15 + 4).toFixed(1)}" text-anchor="middle" class="rl">${esc(w[0])}</text><text x="${(bx + ux * 15).toFixed(1)}" y="${(by + uy * 15 + 4).toFixed(1)}" text-anchor="middle" class="rl">${esc(w[1])}</text>`;
  }
  let wind = '';
  if (m && m.wspd > 0 && m.wdir !== 'VRB' && m.wdir != null) wind = `<text x="${W - 26}" y="${H - 52}" text-anchor="middle" class="rs">${m.wspd} kt</text><g transform="translate(${W - 26},${H - 26}) rotate(${m.wdir})"><circle r="17" style="fill:var(--surface);stroke:var(--line2)"/><path d="M0-12V10M-5 5L0 11 5 5" style="stroke:var(--ink)" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>`;
  return `<svg class="rwd" viewBox="0 0 ${W} ${H}" role="img" aria-label="Diagrama de pistas"><g transform="translate(20,24)"><path d="M0-12L5 4 0 1-5 4z" style="fill:var(--ink)"/><text y="16" text-anchor="middle" class="rs">N</text></g>${g}${wind}</svg>`;
}
window.Cabina.apt = { nombre: (a) => aptNombre(a), ciudad: (a) => aptCiudad(a), hdg: (a, w, e) => rwyHdg(a, w, e), by: (c) => aptBy(c) };
window.Cabina.openApt = (c, f) => openApt(c, f);
const CATTXT = { VFR: 'Visual', MVFR: 'Visual marginal', IFR: 'Por instrumentos', LIFR: 'Instrumentos bajo' };
function renderApt() {
  const a = aptBy(selApt); if (!a) return;
  const body = $('#sheetbody');
  if (body.dataset.mode !== 'a:' + a.i) { body.dataset.mode = 'a:' + a.i; body.innerHTML = '<div class="sb fade" id="shBody"></div>'; }
  const wx = aptWx[a.i] || {};
  const raw = wx.m?.[0]?.rawOb;
  const m = raw ? N.parseMetar(raw) : null;
  let wxh = '';
  if (wx.loading) wxh = `<div class="card wxl"><span class="sk" style="width:60%"></span><span class="sk" style="width:85%"></span></div>`;
  else if (!m) wxh = `<div class="card"><p class="muted">${wx.err ? 'No pude leer el clima ahora.' : 'Este aeropuerto no publica METAR.'}</p></div>`;
  else {
    let best = null;
    if (m.wspd > 0 && m.wdir !== 'VRB') for (const w of a.w || []) for (const e of [0, 1]) { const h = rwyHdg(a, w, e); if (h == null) continue; const c = windComp(m, h); if (!best || c.head > best.head) best = { ...c, rw: w[e] }; }
    const vis = m.cavok ? '10+ km' : m.visM ? (m.visM >= 9999 ? '10+ km' : fmt(m.visM) + ' m') : m.vis != null ? (m.vis >= 10 ? '10+ SM' : fmt(m.vis, 1) + ' SM') : '—';
    const cl = m.clouds.length ? m.clouds.map((c) => c.c + (c.b != null ? ' ' + fmt(c.b) : '') + (c.t ? ' ' + c.t : '')).join(', ') : (m.cavok || m.clear ? 'Despejado' : '—');
    const age = wx.m[0].obsTime ? timeAgo(wx.m[0].obsTime * 1000) : '';
    wxh = `<div class="card wx"><div class="wxh"><span class="cat ${m.cat}">${m.cat}</span><span>${CATTXT[m.cat] || ''}</span><small>METAR ${age}</small></div>
     <div class="strip s3">
      <div><small>Viento</small><b>${m.wspd == null ? '—' : m.wspd === 0 ? 'Calma' : m.wdir === 'VRB' ? 'VRB' : String(m.wdir).padStart(3, '0') + '°'}</b><em>${m.wspd ? m.wspd + ' kt' + (m.wgst ? ' · ráf. ' + m.wgst : '') : ''}</em></div>
      <div><small>Visibilidad</small><b>${esc(vis)}</b><em>${esc(m.wx[0] || '')}</em></div>
      <div><small>Temp.</small><b>${m.temp != null ? m.temp + '°C' : '—'}</b><em>${m.inhg ? 'A' + m.inhg.toFixed(2) : ''}</em></div>
     </div>
     <div class="kv"><div><span>Nubes</span><b>${esc(cl)}</b></div>${best ? `<div><span>Mejor pista</span><b>${esc(best.rw)}: ${best.head} kt de frente, ${Math.abs(best.cross)} kt cruzado</b></div>` : ''}</div>
     <code class="raw">${esc(raw)}</code>
     <div class="acts a2" style="margin-top:12px"><button data-atis="${esc(a.i)}"><svg><use href="#i-atis"/></svg>ATIS</button><button data-aptwx="${esc(a.i)}"><svg><use href="#i-cloud"/></svg>Decodificar</button></div></div>`;
  }
  const rws = (a.w || []).map((w) => `<div class="item"><span class="rwn">${esc(w[0])}<i></i>${esc(w[1])}</span><span class="t"><b>${w[2] ? fmt(w[2] * 0.3048) + ' m' : '—'}${w[3] ? ' × ' + fmt(w[3] * 0.3048) + ' m' : ''}</b><small>${w[2] ? fmt(w[2]) + ' ft · ' : ''}${esc(SUP[String(w[4] || '').toUpperCase()] || (w[4] ? String(w[4]).toLowerCase() : 'superficie sin dato'))}${w[5] ? ' · con luces' : ''}</small></span></div>`).join('');
  const frs = (a.f || []).map((f) => `<div class="item"><span class="t"><b>${esc(FRQ[f[0]] || f[0])}</b><small>${esc(cdmx(f[1]))}</small></span><span class="r num">${esc(f[2])}</span></div>`).join('');
  const arr = [], dep = [], gnd = [];
  for (const p of planes.values()) {
    const rt = routeOf(p);
    const d = distNm(a.la, a.lo, p.lat, p.lon);
    if (rt && rt.d.i === a.i && p.alt !== 'g') arr.push([d, p, rt.o]);
    else if (rt && rt.o.i === a.i && p.alt !== 'g') dep.push([d, p, rt.d]);
    else if (p.alt === 'g' && d < 2.5) gnd.push([d, p, rt ? (rt.o.i === a.i ? rt.d : rt.o) : null]);
  }
  const fl = (list, verb) => list.sort((x, y) => x[0] - y[0]).slice(0, 6).map(([d, p, other]) => `<button class="item" data-goh="${esc(p.hex)}"><span class="t"><b>${esc(p.cs || p.r || p.hex.toUpperCase())}</b><small>${other ? verb + ' ' + esc(other.a || other.i) + ' · ' : ''}${esc(tipoNombre(p.t, p.desc))}</small></span><span class="r">${p.alt === 'g' ? 'En tierra' : fmt(d * 1.852) + ' km'}</span><svg class="ch"><use href="#i-chev"/></svg></button>`).join('');
  const t = { 3: 'Aeropuerto grande', 2: 'Aeropuerto mediano', 1: 'Aeródromo' }[a.t] || '';
  const dia = rwyDiagram(a, m);
  $('#shBody').innerHTML = `
   <div class="sh"><div class="sht"><h2 class="cs">${esc(aptNombre(a))}</h2><p class="al"><span class="b6">${[a.i, a.a].filter(Boolean).map(esc).join(' · ')}</span> · ${esc(aptCiudad(a))}</p><p class="ty">${[t, fmt(a.e * 0.3048) + ' m sobre el mar', a.v != null ? `declinación ${Math.abs(a.v).toFixed(1)}° ${a.v >= 0 ? 'E' : 'O'}` : ''].filter(Boolean).join(' · ')}</p></div>
    <button class="x" data-close aria-label="Cerrar"><svg><use href="#i-x"/></svg></button></div>
   ${dia ? `<div class="card flush">${dia}</div>` : ''}
   <h3 class="sec">Clima ahora</h3>${wxh}
   ${arr.length || dep.length || gnd.length ? `${arr.length ? `<h3 class="sec">Llegando</h3><div class="group">${fl(arr, 'desde')}</div>` : ''}${dep.length ? `<h3 class="sec">Saliendo</h3><div class="group">${fl(dep, 'a')}</div>` : ''}${gnd.length ? `<h3 class="sec">En plataforma</h3><div class="group">${fl(gnd, '')}</div>` : ''}` : `<h3 class="sec">Vuelos</h3><div class="card"><p class="muted">No veo vuelos de o hacia ${esc(a.i)} en el área del mapa.</p></div>`}
   ${wikiHtml(aptWiki[a.i], 'Conoce el aeropuerto')}
   ${rws ? `<h3 class="sec">Pistas</h3><div class="group">${rws}</div>` : ''}
   ${frs ? `<h3 class="sec">Frecuencias</h3><div class="group">${frs}</div>` : ''}
   <p class="src">Datos de OurAirports (comunitarios). Pueden estar desactualizados; no son para navegación. Clima de aviationweather.gov.${aptWiki[a.i]?.text ? ' Texto: Wikipedia (CC BY-SA).' : ''}</p>`;
}

// frecuencias principales por aeropuerto, sacadas de los datos de OurAirports que ya vienen en aeropuertos.js (no se inventa ninguna)
const RADIO = (() => {
  const g = (t) => /^ATIS/i.test(t) ? 'atis' : /^(TWR|TOWER)/i.test(t) ? 'twr' : /^APP/i.test(t) ? 'app' : /^ARR/i.test(t) ? 'arr' : /^GND/i.test(t) ? 'gnd' : null;
  const out = {};
  for (const a of window.AEROP || []) {
    const r = {};
    for (const f of a.f || []) { const k = g(f[0]); if (k && f[2] && !(r[k] || []).includes(f[2])) (r[k] = r[k] || []).push(f[2]); }
    if (!r.app && r.arr) r.app = r.arr; delete r.arr;
    if (Object.keys(r).length) out[a.i] = r;
  }
  return out;
})();
function radioCard(a) {
  if (!a) return '';
  const r = RADIO[a.i] || {};
  const rows = [['atis', 'ATIS'], ['twr', 'Torre'], ['app', 'Aproximación'], ['gnd', 'Terrestre']].filter(([k]) => r[k]).map(([k, n]) => `<div class="item"><span class="t"><b>${n}</b></span><span class="r b6 num">${r[k].map((v) => esc(String(v).includes('.') ? v : v + '.0')).join(' · ')} <small>MHz</small></span></div>`).join('');
  return `<h3 class="sec">Radio y Torre (ATC)</h3>
  <div class="radio-card">
   ${rows ? `<div class="group flat">${rows}</div>` : '<p class="muted rc-none">No tenemos las frecuencias de este aeropuerto.</p>'}
   <p class="rc-none">Sin audio en vivo todavía. Cabina no reproduce la torre hasta tener una señal propia que pueda sonar aquí mismo.</p>
   ${rows ? '<p class="rc-src">Frecuencias de OurAirports (datos comunitarios); pueden no estar al día. No son para navegación.</p>' : ''}
  </div>`;
}
window.Cabina = Object.assign(window.Cabina || {}, { radioCard: (i) => radioCard(aptBy(i)) });

// ---------- ficha del vuelo ----------
const PAIS = { Mexico: 'México', 'United States': 'Estados Unidos', Canada: 'Canadá', Spain: 'España', France: 'Francia', Germany: 'Alemania', 'United Kingdom': 'Reino Unido', Netherlands: 'Países Bajos', Brazil: 'Brasil', Panama: 'Panamá', Peru: 'Perú', Japan: 'Japón', Turkey: 'Turquía', Ireland: 'Irlanda', Italy: 'Italia', Switzerland: 'Suiza', 'South Korea': 'Corea del Sur', Chile: 'Chile', Colombia: 'Colombia', Guatemala: 'Guatemala', 'El Salvador': 'El Salvador', Cuba: 'Cuba', China: 'China', Qatar: 'Catar', 'United Arab Emirates': 'Emiratos Árabes Unidos', Belgium: 'Bélgica', Luxembourg: 'Luxemburgo', Portugal: 'Portugal', Argentina: 'Argentina', Austria: 'Austria' };
// horas: adentro todo es UTC en ms; se formatea una sola vez aquí (hora de CDMX y Zulu)
const cuando = (ms) => N.cuando(ms, { modo: prefs.hora || 'ambas' });
const hhmm = (ms) => cuando(ms).txt;
const hhmmH = (ms) => { const c = cuando(ms); return c.sub ? `${c.txt}<small class="z">${c.sub}</small>` : c.txt; };
window.Cabina.hora = hhmm; window.Cabina.horaH = hhmmH;
// hora del lugar (no la del teléfono) cuando sabemos su desfase UTC en segundos
const hhLoc = (ms, off) => off == null ? hhmm(ms) : new Date(ms + off * 1000).toLocaleTimeString('es-MX', { hour: 'numeric', minute: '2-digit', timeZone: 'UTC' });
const durTxt = (min) => min >= 60 ? `${Math.floor(min / 60)} h ${String(Math.round(min % 60)).padStart(2, '0')} min` : `${Math.round(min)} min`;
function flightSeries(p) {
  const tr = traceCache[p.hex]?.pts || [];
  const lastT = tr.length ? tr[tr.length - 1][0] : 0;
  const s = tr.map((x) => ({ t: x[0], a: x[3] === 'g' ? 0 : x[3], g: x[4], gnd: x[3] === 'g' }));
  for (const x of p.trail) if (x[3] && x[3] > lastT) s.push({ t: x[3], a: x[2] || 0, g: x[4], gnd: !!x[5] });
  return s.filter((x) => x.t && x.a != null);
}
// inicio del tramo actual: corta en el último paso de tierra a aire o en un hueco de más de 30 min,
// para que el perfil y la estela no mezclen el vuelo de ayer del mismo avión. Deja 5 min de rodaje antes.
function tramoDesde(s) {
  const { pts, previo } = N.tramoActual(s, { huecoMin: 30 });
  if (!pts.length) return 0;
  return previo && previo.tipo === 'tierra' ? Math.max(previo.t - 5 * 60000, s.find((x) => x.t >= previo.t - 5 * 60000)?.t || previo.t) : pts[0].t;
}
// despegue del tramo actual (nunca el de un vuelo anterior del mismo avión)
function routeNm(rt) { return rt && rt.o.la != null && rt.d.la != null ? distNm(rt.o.la, rt.o.lo, rt.d.la, rt.d.lo) : null; }
function takeoffTime(s, rt) {
  const ao = rt ? aptBy(rt.o.i) || aptBy(rt.o.a) : null;
  return N.despegue(s, { elevFt: ao ? ao.e : null, totalNm: routeNm(rt) });
}
function profileSvg(s) {
  if (s.length < 4) return '';
  const W = 320, H = 96, t0 = s[0].t, t1 = s[s.length - 1].t; if (t1 - t0 < 60000) return '';
  const amax = Math.max(5000, Math.ceil(Math.max(...s.map((x) => x.a)) / 5000) * 5000);
  const gmax = Math.max(200, Math.ceil(Math.max(...s.map((x) => x.g || 0)) / 100) * 100);
  const X = (t) => ((t - t0) / (t1 - t0) * W).toFixed(1), Ya = (a) => (H - a / amax * (H - 8)).toFixed(1), Yg = (g) => (H - g / gmax * (H - 8)).toFixed(1);
  const step = Math.max(1, Math.floor(s.length / 260));
  const pts = s.filter((_, i) => i % step === 0 || i === s.length - 1);
  const area = `M0 ${H} ` + pts.map((x) => `L${X(x.t)} ${Ya(x.a)}`).join(' ') + ` L${W} ${H}Z`;
  const line = pts.map((x, i) => `${i ? 'L' : 'M'}${X(x.t)} ${Ya(x.a)}`).join(' ');
  const gl = pts.filter((x) => x.g != null).map((x, i) => `${i ? 'L' : 'M'}${X(x.t)} ${Yg(x.g)}`).join(' ');
  return `<div class="card prof"><div class="pl"><span><i class="la"></i>Altitud · máx. ${fmt(amax)} ft</span><span><i class="lg"></i>Velocidad · máx. ${fmt(gmax)} kt</span></div>
   <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><defs><linearGradient id="pfg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--ink)" stop-opacity=".14"/><stop offset="1" style="stop-color:var(--ink)" stop-opacity="0"/></linearGradient></defs>
   <path d="M0 ${(H / 2).toFixed(0)}H${W}" style="stroke:var(--line)" stroke-width="1" vector-effect="non-scaling-stroke"/><path d="${area}" fill="url(#pfg)"/><path d="${line}" fill="none" style="stroke:var(--ink)" stroke-width="1.75" vector-effect="non-scaling-stroke"/>${gl ? `<path d="${gl}" fill="none" style="stroke:var(--ink3)" stroke-width="1.4" stroke-dasharray="3 3" vector-effect="non-scaling-stroke"/>` : ''}</svg>
   <div class="pt"><span>${hhmm(t0)}</span><span>${hhmm(t1)}</span></div></div>`;
}
// silueta propia del tipo cuando no hay foto con licencia: se dibuja una vez por familia y se tiñe con la tinta del tema
const silCache = {};
function siluetaImg(p) {
  try {
    const f = window.Siluetas.familia(p.t, p.cat, isMil(p));
    if (!silCache[f]) { const d = window.Siluetas.draw(f, 96), c = document.createElement('canvas'); c.width = c.height = 96; c.getContext('2d').putImageData(d, 0, 0); silCache[f] = c.toDataURL(); }
    return `<span class="sil" style="-webkit-mask-image:url(${silCache[f]});mask-image:url(${silCache[f]})" aria-hidden="true"></span>`;
  } catch { return '<svg viewBox="0 0 24 24"><use href="#i-plane"/></svg>'; }
}
function photoHtml(p, inf) {
  const ph = inf.photo;
  if (inf.loading) return `<div class="ph sk"></div>`;
  if (ph?.src) return `<figure class="ph"><img src="${esc(ph.src)}" alt="Foto de ${esc(p.r || 'este avión')}" referrerpolicy="no-referrer" onload="this.classList.add('in')"><figcaption><a href="${esc(ph.link)}" target="_blank" rel="noopener">© ${esc(ph.by || 'sin nombre')} · Planespotters</a></figcaption></figure>`;
  return `<div class="ph none">${siluetaImg(p)}<span>Todavía no hay foto de ${esc(p.r || 'este avión')}</span></div>`;
}
// ---------- instrumentos de la ficha ----------
const P2 = (cx, cy, r, a) => [(cx + r * Math.cos(a)).toFixed(1), (cy + r * Math.sin(a)).toFixed(1)];
function arcPath(cx, cy, r, a0, a1) { const [x0, y0] = P2(cx, cy, r, a0), [x1, y1] = P2(cx, cy, r, a1); return `M${x0} ${y0}A${r} ${r} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${x1} ${y1}`; }
// las agujas se dibujan una vez y luego se mueven con un resorte amortiguado (sin rebote visible)
function dialSvg(ticks) {
  const a0 = 0.75 * Math.PI, span = 1.5 * Math.PI;
  let t = ''; for (let i = 0; i <= ticks; i++) { const b = a0 + span * i / ticks; const [x0, y0] = P2(28, 28, 22, b), [x1, y1] = P2(28, 28, i % 2 ? 19.5 : 18, b); t += `M${x0} ${y0}L${x1} ${y1}`; }
  const [nx, ny] = P2(28, 28, 17, a0), arc = arcPath(28, 28, 24, a0, a0 + span);
  return `<svg class="g" viewBox="0 0 56 56" aria-hidden="true"><circle cx="28" cy="28" r="27.5" class="g-face"/><path d="${arc}" class="g-tr"/><path d="${arc}" class="g-on" pathLength="100" stroke-dasharray="0 100"/><path d="${t}" class="g-tk"/><g class="nd"><path d="M28 28L${nx} ${ny}" class="g-nd"/></g><circle cx="28" cy="28" r="2.6" class="g-hub"/></svg>`;
}
function compassSvg() {
  let t = ''; for (let i = 0; i < 36; i++) { const b = i * 10 * Math.PI / 180 - Math.PI / 2; const [x0, y0] = P2(28, 28, 24, b), [x1, y1] = P2(28, 28, i % 9 ? 21.5 : 19.5, b); t += `M${x0} ${y0}L${x1} ${y1}`; }
  return `<svg class="g" viewBox="0 0 56 56" aria-hidden="true"><circle cx="28" cy="28" r="27.5" class="g-face"/><path d="${t}" class="g-tk"/><text x="28" y="14.5" class="g-n">N</text><g class="nd"><path d="M28 16.5c1 0 1.5 1 1.5 2.4v5.6l8 4.6v2.2l-8-2.3v5l2.6 2v1.6L28 36.5l-4.1 1.1V36l2.6-2v-5l-8 2.3v-2.2l8-4.6v-5.6c0-1.4.5-2.4 1.5-2.4z" class="g-pl"/></g></svg>`;
}
function vsiSvg() {
  let t = ''; for (let i = -4; i <= 4; i++) { const b = Math.PI + i / 4 * 0.92 * Math.PI; const [x0, y0] = P2(28, 28, 24, b), [x1, y1] = P2(28, 28, i % 2 ? 21.5 : 19.5, b); t += `M${x0} ${y0}L${x1} ${y1}`; }
  const [nx, ny] = P2(28, 28, 18, Math.PI);
  return `<svg class="g" viewBox="0 0 56 56" aria-hidden="true"><circle cx="28" cy="28" r="27.5" class="g-face"/><path d="${t}" class="g-tk"/><text x="37" y="20" class="g-s">▲</text><text x="37" y="41" class="g-s">▼</text><g class="nd"><path d="M28 28L${nx} ${ny}" class="g-nd"/></g><circle cx="28" cy="28" r="2.6" class="g-hub"/></svg>`;
}
function instrumentsShell() {
  const T = (k, svg) => `<div class="ins" data-i="${k}">${svg}<div><small></small><b class="b6"></b><em></em></div></div>`;
  return `<div class="inst">${T('alt', dialSvg(9))}${T('gs', dialSvg(12))}${T('trk', compassSvg())}${T('vs', vsiSvg())}</div>`;
}
// resorte por aguja: k rigidez, c amortiguamiento (0.9 del crítico); se detiene solo y no corre con la app oculta
const INS = (() => {
  const st = {}, K = 70, C = 2 * Math.sqrt(70) * 0.9; let raf = 0, last = 0;
  const angle = { alt: (x) => x * 270, gs: (x) => x * 270, trk: (x) => x, vs: (x) => x * 0.92 * 180 };
  function draw(k) {
    const el = document.querySelector(`.ins[data-i="${k}"]`); if (!el) return false;
    const x = st[k].x; el.querySelector('.nd')?.setAttribute('transform', `rotate(${angle[k](x).toFixed(2)} 28 28)`);
    const on = el.querySelector('.g-on'); if (on) on.setAttribute('stroke-dasharray', `${Math.max(0, Math.min(100, x * 100)).toFixed(2)} 100`);
    return true;
  }
  function step(ts) {
    raf = 0; const dt = Math.min(0.05, last ? (ts - last) / 1000 : 0.016); last = ts; let moving = false;
    for (const k in st) {
      const s = st[k]; const a = K * (s.t - s.x) - C * s.v; s.v += a * dt; s.x += s.v * dt;
      if (Math.abs(s.t - s.x) < 0.0005 * (k === 'trk' ? 360 : 1) && Math.abs(s.v) < 0.001 * (k === 'trk' ? 360 : 1)) { s.x = s.t; s.v = 0; } else moving = true;
      if (!draw(k)) delete st[k];
    }
    if (moving && !document.hidden) raf = requestAnimationFrame(step); else last = 0;
  }
  function set(k, target) {
    if (target == null || !isFinite(target)) return;
    let s = st[k];
    if (!s) { s = st[k] = { x: target, v: 0, t: target }; draw(k); return; }
    s.t = k === 'trk' ? s.x + ((((target - s.x) % 360) + 540) % 360 - 180) : target; // compás por el camino corto
    if (calmMQ.matches || document.hidden) { s.x = s.t; s.v = 0; draw(k); return; }
    if (!raf) raf = requestAnimationFrame(step);
  }
  function reset() { for (const k in st) delete st[k]; if (raf) cancelAnimationFrame(raf); raf = 0; last = 0; }
  return { set, reset };
})();
function instruments(p) {
  const g = p.alt === 'g';
  const vs = p.vs == null ? null : Math.abs(p.vs) < 150 ? 0 : p.vs;
  const txt = (k, lbl, val, unit, sub) => { const el = document.querySelector(`.ins[data-i="${k}"]`); if (!el) return; const [sm, b, em] = el.querySelectorAll('small,b,em'); if (sm.textContent !== lbl) sm.textContent = lbl; if (b.textContent !== val) b.textContent = val; const u = unit + (sub ? ' · ' + sub : ''); if (em.textContent !== u) em.textContent = u; };
  txt('alt', p.alt >= TA ? 'Nivel de vuelo' : 'Altitud (QNH)', g ? 'Tierra' : p.alt == null ? '—' : p.alt >= TA ? 'FL' + String(Math.round(p.alt / 100)).padStart(3, '0') : fmt(p.alt), g || p.alt == null ? '' : p.alt >= TA ? fmt(p.alt) + ' ft std' : 'ft', '');
  txt('gs', 'Velocidad', fmt(p.gs), 'kt', fmt((p.gs || 0) * 1.852) + ' km/h');
  txt('trk', 'Rumbo', p.trk == null ? '—' : String(Math.round(p.trk)).padStart(3, '0') + '°', p.trk == null ? '' : 'al ' + card8(p.trk), '');
  txt('vs', 'Vertical', vs == null ? '—' : vs === 0 ? 'Nivel' : (vs > 0 ? '+' : '−') + fmt(Math.abs(vs)), vs ? (vs > 0 ? '↑ ' : '↓ ') + 'ft/min' : '', '');
  INS.set('alt', g ? 0 : Math.max(0, Math.min(1, (p.alt || 0) / 45000)));
  INS.set('gs', Math.max(0, Math.min(1, (p.gs || 0) / 600)));
  if (p.trk != null) INS.set('trk', p.trk);
  INS.set('vs', Math.max(-1, Math.min(1, (vs || 0) / 4000)));
}
// colores de las aerolíneas (solo una franja en el pase)
const ALC = { AMX: '#0b2343', SLI: '#0b2343', VIV: '#00a650', VOI: '#a3007d', AAL: '#0078d2', UAL: '#005daa', DAL: '#c8102e', SWA: '#304cb2', JBU: '#003876', ASA: '#01426a', IBE: '#d7192d', KLM: '#00a1de', AFR: '#002157', BAW: '#075aaa', DLH: '#05164d', UAE: '#c60c30', QTR: '#5c0632', THY: '#c70a0c', CMP: '#0b3a6e', AVA: '#e31837', LAN: '#1b0088', ACA: '#d22630', WJA: '#00aaa5', ANA: '#13448f', JAL: '#cc0000', CPA: '#006564', KAL: '#00256c', FDX: '#4d148c', UPS: '#351c15', DHL: '#d40511', ESF: '#003b7a', TAI: '#d71920', AEA: '#003f87', ARG: '#00a1de', AAY: '#1a3d6d', NKS: '#ffd200', FFT: '#20482e', CSG: '#1a5aa8', TAO: '#1d4f91', MXA: '#004b87' };
function chipAl(p, color, name) {
  const code = /^[A-Z]{3}\d/.test(p.cs || '') ? p.cs.slice(0, 3) : '';
  return `<span class="airl" style="--al:${color}"${name ? ` title="${esc(name)}"` : ''}>${code ? `<i></i>${code} ` : ''}<span class="an">${esc(name)}</span></span>`;
}
function boardingPass(p, rt, tko0, inf) {
  let tko = tko0;
  const cs = p.cs || p.r || p.hex.toUpperCase();
  const alName = airline(p.cs) || inf.route?.airline?.name || p.op || '';
  const color = ALC[(p.cs || '').slice(0, 3)] || '#1d2b44';
  const [lo, la] = predicted(p);
  if (!rt) {
    const f0 = N.fase(p);
    return `<div class="pass ph-${f0.ph}"><div class="pass-hd"><span><span class="b6">${esc(cs)}</span> · ${f0.txt}</span>${chipAl(p, color, alName || 'Vuelo sin ruta publicada')}</div>
    <div class="pass-none">${p.rtNo ? `Ruta por confirmar: el número ${esc(p.cs)} aparece como ${esc((p.rtNo.o.a || p.rtNo.o.i) + '–' + (p.rtNo.d.a || p.rtNo.d.i))}, pero ${esc(p.rtNo.por)}. Puede ser un número reciclado, un chárter o un desvío.` : /^[A-Z]{3}\d/.test(p.cs) && !inf.loading ? 'Origen y destino no publicados para este vuelo.' : /^[A-Z]{3}\d/.test(p.cs) ? 'Buscando la ruta…' : 'Aviación general, privado o militar: no publica ruta.'}${tko ? ` Despegó a las ${hhmm(tko)}${N.zulu(tko) !== '—' && prefs.hora === 'ambas' ? ' (' + N.zulu(tko) + ')' : ''}.` : ''}</div></div>`;
  }
  let pct = null;
  if (rt.o.la != null && rt.d.la != null) { const a = distNm(rt.o.la, rt.o.lo, la, lo), b = distNm(la, lo, rt.d.la, rt.d.lo); pct = Math.max(0, Math.min(100, a / (a + b) * 100)); }
  const remain = rt.d.la != null ? distNm(la, lo, rt.d.la, rt.d.lo) : null;
  const total = rt.o.la != null && rt.d.la != null ? distNm(rt.o.la, rt.o.lo, rt.d.la, rt.d.lo) : null;
  const dA = aptBy(rt.d.i) || aptBy(rt.d.a);
  const wnd = airCache[p.hex + ':' + Math.round((p.alt || 0) / 4000)];
  const cola = wnd && wnd.ws != null ? -N.compPista(wnd.wd, wnd.ws, p.trk || 0).frente : 0;
  const eta = N.eta3(p, remain, dA ? dA.e : 0, cola);
  const todNm = p.alt !== 'g' ? N.tod(p.alt, dA ? dA.e : 0, cola) : null;
  const todPct = total && todNm != null && todNm > 0 && todNm < total ? Math.max(0, Math.min(100, (1 - todNm / total) * 100)) : null;
  const chk = N.revisaVuelo({ tko, llega: eta != null ? Date.now() + eta * 60000 : null, totalNm: total });
  tko = chk.tko;
  const apc = (x, end) => { const m = aptBy(x.i); const city = m ? cdmx(m.c) : cdmx(x.c || x.n || ''); const tag = m ? 'button' : 'div'; const chip = m && m.t >= 2 ? `<a class="atc-chip" href="#atis-${esc(m.i)}"><svg><use href="#i-atis"/></svg>Ver ATIS / ATC</a>` : ''; return `<div class="apw${end ? ' r' : ''}"><${tag} class="apc${end ? ' r' : ''}${m ? ' tap' : ''}"${m ? ` data-apt="${esc(m.i)}"` : ''}><small>${end ? 'Destino' : 'Origen'}</small><b class="b6">${esc(x.a || x.i || '—')}</b><span>${esc(city)}</span></${tag}>${chip}</div>`; };
  const stops = routeCache[p.cs]?.v?.ap?.length > 2 ? routeCache[p.cs].v.ap.slice(1, -1).map((x) => x.a || x.i).join(', ') : '';
  const cell = (k, v) => `<div><small>${k}</small><b class="b6">${v}</b></div>`;
  const fz = N.fase(p, { elevFt: dA ? dA.e : 0, faltaNm: remain });
  return `<div class="pass ph-${fz.ph}">
   <div class="pass-hd"><span><span class="b6">${esc(cs)}</span> · ${fz.txt}</span>${chipAl(p, color, alName)}</div>
   <div class="pass-rt">${apc(rt.o)}
    <div class="pass-mid"><svg viewBox="0 0 120 24" preserveAspectRatio="none"><path d="M2 20Q60 -4 118 20" class="arc"/>${pct != null ? `<path d="M2 20Q60 -4 118 20" class="arc-on" pathLength="100" stroke-dasharray="${pct.toFixed(1)} 100"/>` : ''}</svg>${pct != null ? (() => { const t = pct / 100, y = (1 - t) ** 2 * 20 + 2 * (1 - t) * t * -4 + t * t * 20, ang = Math.atan2(48 * (2 * t - 1), 150) * 180 / Math.PI; return `<i style="left:${pct.toFixed(1)}%;top:${(6 + y).toFixed(1)}px;transform:translate(-50%,-50%) rotate(${(90 + ang).toFixed(0)}deg)"><svg><use href="#i-plane"/></svg></i>`; })() : ''}${todPct != null && pct != null && todPct > pct ? `<b class="todm" style="left:${todPct.toFixed(1)}%" title="Inicio de descenso estimado"></b>` : ''}${total ? `<em>${fmt(total * 1.852)} km${pct != null ? ' · ' + Math.round(pct) + ' %' : ''}</em>` : ''}</div>
    ${apc(rt.d, 1)}</div>
   <div class="perf"></div>
   <div class="pass-ft">
    ${cell(tko ? 'Despegó' : stops ? 'Escala' : 'Salida', tko ? hhmmH(tko) : stops ? esc(stops) : '—')}
    ${cell('Llega aprox.', eta != null ? hhmmH(Date.now() + eta * 60000) : '—')}
    ${cell('Faltan', remain != null ? fmt(remain * 1.852) + ' km' : '—')}
    ${cell('Avión', esc(p.t || '—'))}
   </div>
   <div class="pass-note">${todNm && remain != null && remain > todNm ? `Inicio de descenso en unos <b class="mono">${fmt(Math.round((remain - todNm) * 1.852))} km</b> · ` : remain != null && todNm != null && remain <= todNm && p.alt !== 'g' && p.vs < -300 ? 'En descenso al destino · ' : ''}${p.desv ? `<b>${p.desv.tipo === 'espera' ? 'Posible patrón de espera' : 'Posible desvío'}</b> · ` : ''}Ruta del número de vuelo (${esc(rt.db)}), coincide con su posición</div>
   </div>`;
}
// ---------- afuera del avión (Open-Meteo) y qué avión es (Wikipedia) ----------
const airCache = {}, wikiCache = {};
function wikiQuery(p, inf) {
  const t = tipoNombre(p.t, p.desc || inf.aircraft?.type);
  if (!t || t === 'Tipo desconocido' || /^[A-Z0-9]{2,4}$/.test(t)) return '';
  return t.replace(/\s*\(.*\)/, '').replace(/(\d{3})-\d+.*$/, '$1').replace(/\b(neo|MAX \d+|ER|LR|XWB)\b.*$/i, (m) => /neo|max/i.test(m) ? m.split(' ')[0] : '').trim();
}
function air(p) {
  if (!window.Mundo) return;
  if (p.alt !== 'g' && p.alt > 1500) {
    const k = p.hex + ':' + Math.round((p.alt || 0) / 4000);
    if (!airCache[k]) { airCache[k] = { loading: 1 }; Mundo.aloft(p.lat, p.lon, p.alt).then((d) => { airCache[k] = d; if (sel === p.hex) renderSheet(); }).catch(() => { airCache[k] = { err: 1 }; }); }
  }
  const q = wikiQuery(p, infoCache[p.hex] || {});
  if (q && !wikiCache[q]) { wikiCache[q] = { loading: 1 }; Mundo.wiki(q, 'avión').then((d) => { wikiCache[q] = d || { none: 1 }; if (sel === p.hex) renderSheet(); }).catch(() => { wikiCache[q] = { none: 1 }; }); }
}
const isa = (ft) => Math.round(15 - 1.98 * Math.min(ft, 36089) / 1000);
// viento a su altura contra lo que marca el radar: velocidad verdadera e indicada estimadas
// ir en el avión con la vista de Vuela: solo donde hay ciudad y montañas (la misma caja está en vuela/js/ir.js)
function subeteHtml(p, no) {
  if (p.alt === 'g' || p.alt == null || window.Cabina.frozen) return '';
  if (!(p.lat > 18.02 && p.lat < 19.98 && p.lon > -100.48 && p.lon < -97.52)) return !no ? '' : '<p class="subno">Subirte a su cabina solo se puede cuando vuela sobre el Valle de México.</p>';
  return no ? '' : `<a class="btn sube" href="vuela/?ir=${encodeURIComponent(p.hex)}&la=${p.lat.toFixed(1)}&lo=${p.lon.toFixed(1)}">Súbete a este avión</a>`;
}
function outsideHtml(p) {
  if (p.alt === 'g' || !(p.alt > 1500)) return '';
  const d = airCache[p.hex + ':' + Math.round((p.alt || 0) / 4000)];
  const T = d && d.t != null ? Math.round(d.t) : isa(p.alt);
  const w = d && d.ws != null ? N.triangulo(p.trk, p.gs, d.wd, d.ws) : null;
  const ias = w ? N.iasDeTas(w.tas, p.alt, d.t) : null;
  const real = p.ias ? `<div><small>Indicada (avión)</small><b class="mono">${fmt(p.ias)} kt</b></div>` : '';
  const comp = w ? Math.round(w.frente) : null;
  return `<div class="wstrip">
    <div><small>Viento a ${fmt(Math.round(p.alt / 1000) * 1000)} ft</small><b class="mono">${d && d.ws != null ? String(Math.round(d.wd)).padStart(3, '0') + '° ' + Math.round(d.ws) + ' kt' : d?.loading ? '…' : '—'}</b></div>
    <div><small>${comp == null ? 'Componente' : comp >= 0 ? 'De frente' : 'De cola'}</small><b class="mono">${comp == null ? '—' : Math.abs(comp) + ' kt'}</b></div>
    <div><small>Verdadera aprox.</small><b class="mono">${w ? fmt(w.tas) + ' kt' : '—'}</b></div>
    ${real || `<div><small>Indicada aprox.</small><b class="mono">${ias ? fmt(ias) + ' kt' : '—'}</b></div>`}
    <div><small>Temperatura</small><b class="mono">${T}°C</b></div>
    <div><small>Deriva</small><b class="mono">${w ? (Math.abs(w.wca) < 0.5 ? '0°' : (w.wca > 0 ? '+' : '−') + Math.abs(w.wca).toFixed(0) + '°') : '—'}</b></div>
   </div>
   <p class="src">${d && d.ws != null ? 'Viento y temperatura del modelo Open-Meteo para su altura; verdadera e indicada calculadas con la velocidad del radar.' : 'Temperatura de la atmósfera estándar.'}</p>`;
}
function wikiHtml(w, title) {
  if (!w || w.loading || w.none || !w.text) return '';
  return `<details class="acc"><summary>${title}</summary><div class="wiki">${w.img ? `<img src="${esc(w.img)}" alt="" loading="lazy" referrerpolicy="no-referrer" onload="this.classList.add('in')">` : ''}<p>${esc(w.text)}</p><a href="${esc(w.url)}" target="_blank" rel="noopener">Seguir leyendo en Wikipedia<svg><use href="#i-chev"/></svg></a></div></details>`;
}
function renderSheet() {
  if (selApt) return renderApt();
  if (!sel) return renderSky();
  const body = $('#sheetbody');
  const p = planes.get(sel);
  if (p) selSeen = Date.now();
  if (!p && body.dataset.mode === 'f:' + sel && Date.now() - selSeen < 30000) return;
  if (!p && body.dataset.mode === 'x:' + sel) return;
  if (!p && body.dataset.mode === 'f:' + sel) {
    // sin estado muerto: se dice qué pasó y hay salida al siguiente tráfico o a cerrar
    body.dataset.mode = 'x:' + sel;
    body.innerHTML = `<div class="sb"><div class="card lost"><b>Señal perdida</b><p>Ya no llegan datos de ${esc(selLast?.cs || sel.toUpperCase())}. Puede haber aterrizado o salido de la cobertura de los receptores.</p><div class="acts a2"><button data-sig><svg><use href="#i-plane"/></svg>Siguiente tráfico</button><button data-close><svg><use href="#i-x"/></svg>Cerrar</button></div></div></div>`;
    renderStrip(); renderChip(); return;
  }
  if (!p) { body.dataset.mode = ''; body.innerHTML = `<div class="sb"><div class="sh"><div class="sht"><h2 class="cs">Fuera de alcance</h2><p class="al">Ya no hay datos de este avión.</p></div><button class="x" data-close aria-label="Cerrar"><svg><use href="#i-x"/></svg></button></div></div>`; return; }
  if (body.dataset.mode !== 'f:' + p.hex) { body.dataset.mode = 'f:' + p.hex; body.innerHTML = '<div class="sb fade"><div id="shHead"></div><div id="shTop"></div><div id="shLive"></div><div id="shPhoto"></div><div id="shBody"></div></div>'; photoKey = ''; }
  const inf = infoCache[p.hex] || {};
  const ac = inf.aircraft || {}, hx = inf.hexdb || {}, os = inf.os || {};
  const al = airline(p.cs) || inf.route?.airline?.name || p.op || ac.registered_owner || hx.owner || '';
  const reg = p.r || ac.registration || hx.reg || '';
  const tipo = tipoNombre(p.t, p.desc || ac.type);
  $('#shHead').innerHTML = `<div class="sh"><div class="sht"><h2 class="cs b6">${esc(p.cs || reg || p.hex.toUpperCase())}</h2><p class="al">${esc(al || 'Operador desconocido')}</p><p class="ty">${[tipo, reg, isMil(p) ? 'Militar' : ''].filter(Boolean).map(esc).join(' · ')}</p></div>
    <button class="x" data-close aria-label="Cerrar"><svg><use href="#i-x"/></svg></button></div>${emerg(p) ? `<div class="alert"><svg><use href="#i-bell"/></svg>${esc(emText(p))}</div>` : ''}`;
  const pk = p.hex + '|' + (inf.loading ? 'l' : inf.photo?.src || 'n');
  if (pk !== photoKey) { photoKey = pk; $('#shPhoto').innerHTML = photoHtml(p, inf); }
  const rt = routeOf(p);
  const s = flightSeries(p);
  const tko = takeoffTime(s, rt);
  const ref = refPoint();
  const dist = ref ? distNm(ref.lat, ref.lng, p.lat, p.lon) * 1.852 : null;
  const fol = isFollowed(p);
  let age = '';
  const built = os.built || os.first;
  if (built && /^\d{4}/.test(built)) { const y = +built.slice(0, 4), yrs = new Date().getFullYear() - y; age = `${yrs < 1 ? 'Menos de un año' : yrs === 1 ? '1 año' : yrs + ' años'} (${y})`; }
  const kv = (k, v, cls) => v ? `<div><span>${k}</span><b${cls ? ` class="${cls}"` : ''}>${esc(v)}</b></div>` : '';
  const tc = traceCache[p.hex] || {};
  const desde = tramoDesde(s), prof = profileSvg(s.filter((x) => x.t >= desde));
  { const h = boardingPass(p, rt, tko, inf) + subeteHtml(p), t = $('#shTop'); if (t._h !== h) t.innerHTML = t._h = h; }
  const q = wikiQuery(p, inf); if (q && !wikiCache[q]) air(p);
  const ageP = (Date.now() - p.ts) / 1000, frP = N.frescura(ageP, 'adsb');
  const live = $('#shLive');
  if (live.dataset.k !== p.hex) { live.dataset.k = p.hex; INS.reset(); live.innerHTML = instrumentsShell() + '<div id="shLive2"></div>'; }
  instruments(p);
  $('#shLive2').innerHTML = `
   ${outsideHtml(p)}
   <div class="liveage"><span class="fresh ${frP}">${frP === 'caduco' ? 'Posición vieja' : 'Posición'} ${esc(N.edadTxt(ageP))}</span>${p.malos && p.malos.length ? `<span class="fresh viejo">Dato descartado: ${p.malos.map((k) => ({ vs: 'vertical', alt: 'altitud', gs: 'velocidad', trk: 'rumbo', ias: 'indicada', mach: 'Mach' })[k] || k).join(', ')}</span>` : ''}</div>
   ${window.Cielo?.ilsCard?.(p) || ''}
   <div class="acts a4">
    <button data-follow class="${fol ? 'on' : ''}"><svg><use href="#i-star"/></svg>${fol ? 'Siguiendo' : 'Seguir'}</button>
    <button data-log><svg><use href="#i-book"/></svg>Lo vi</button>
    <button data-center><svg><use href="#i-target"/></svg>Centrar</button>
    <button data-panel><svg><use href="#i-gauge"/></svg>Tablero</button>
   </div>${subeteHtml(p, 1)}`;
  $('#shBody').innerHTML = `
   <h3 class="sec">Perfil del vuelo</h3>
   ${prof || `<div class="card"><p class="muted">${tc.loading ? 'Cargando el recorrido…' : 'Juntando datos del recorrido. Aparece en unos minutos.'}</p></div>`}
   <h3 class="sec">Aeronave</h3>
   <div class="card kv">
    ${kv('Modelo', os.model || ac.type || hx.type || tipo)}
    ${kv('Código de tipo', p.t || hx.icao, 'b6')}
    ${kv('Fabricante', ac.manufacturer || hx.maker)}
    ${kv('Matrícula', reg, 'b6')}
    ${kv('Edad', age)}
    ${kv('Número de serie', os.sn ? os.sn + (os.line ? ' · línea ' + os.line : '') : '')}
    ${kv('Motores', os.engines)}
    ${kv('Operador', os.op && os.op !== al ? os.op : '')}
    ${kv('Propietario', ac.registered_owner || hx.owner || os.owner)}
    ${kv('País de registro', PAIS[ac.registered_owner_country_name] || ac.registered_owner_country_name)}
    ${kv('Código Mode S', p.hex.toUpperCase(), 'b6')}
   </div>
   ${inf.loading ? '<p class="muted">Buscando datos de la aeronave…</p>' : ''}
   <h3 class="sec">Vuelo</h3>
   <div class="card kv">
    ${kv('Squawk', p.sq, 'b6')}
    ${p.ias ? kv('Velocidad indicada', fmt(p.ias) + ' kt' + (p.mach ? ' · Mach ' + fmt(p.mach, 2) : '')) : ''}
    ${p.navAlt ? kv('Altitud seleccionada', fmt(p.navAlt) + ' ft') : ''}
    ${p.altg != null && p.alt !== 'g' ? kv('Altitud geométrica (GPS, WGS84)', fmt(p.altg) + ' ft') : ''}
    ${p.src ? kv('Cómo se ubica', SRCN[p.src] || p.src) : ''}
    ${dist != null ? kv('Distancia a ' + ref.k, `${fmt(dist, dist < 10 ? 1 : 0)} km al ${card8(bearing(ref.lat, ref.lng, p.lat, p.lon))}`) : ''}
   </div>
   <p class="src">Posición: ${esc(lastSrc || 'red ADS-B abierta')}${tc.src ? ' · recorrido: ' + esc(tc.src) : ''}${rt ? ' · ruta: ' + esc(rt.db) + ' (puede tener errores)' : ''}${inf.os ? ' · ficha: OpenSky' : ''}${inf.hexdb ? ', hexdb.io' : ''}${inf.aircraft ? ', adsbdb' : ''}${wikiCache[q]?.text ? ' · texto: Wikipedia (CC BY-SA)' : ''}</p>
   ${wikiHtml(wikiCache[q], 'Conoce el ' + esc(q.replace(/^(Airbus|Boeing|Embraer|Bombardier|ATR|Cessna|Beechcraft|Pilatus|Airbus Helicopters|Bell) /, '$1 ')))}`;
}
// ---------- el cielo ahora: resumen cuando no hay nada elegido ----------
const RARO = { A388: 'Airbus A380', B748: 'Boeing 747-8', B744: 'Boeing 747-400', B74F: 'Boeing 747', A346: 'Airbus A340-600', A343: 'Airbus A340', B77W: 'Boeing 777-300ER', B77L: 'Boeing 777', B779: 'Boeing 777-9', A35K: 'Airbus A350-1000', A359: 'Airbus A350', B789: 'Boeing 787-9', B78X: 'Boeing 787-10', B788: 'Boeing 787-8', A332: 'Airbus A330', A333: 'Airbus A330', A339: 'Airbus A330neo', B763: 'Boeing 767', C17: 'Boeing C-17', C130: 'Hércules C-130', C30J: 'Hércules C-130J', A400: 'Airbus A400M', AN12: 'Antonov An-12', A124: 'Antonov An-124', IL76: 'Ilyushin Il-76', K35R: 'Tanquero KC-135', CONC: 'Concorde', B52: 'B-52' };
const DATOS = [
  'Los números de pista son el rumbo magnético entre diez: la pista 05 apunta a unos 050°.',
  'Los aviones despegan y aterrizan contra el viento: así necesitan menos pista.',
  'En México, arriba de 18,500 ft todos ajustan el altímetro a 29.92 y la altitud se dice en niveles de vuelo, como FL350.',
  'El squawk 7700 avisa una emergencia, el 7600 una falla de radio y el 7500 interferencia ilícita.',
  'En la atmósfera estándar el aire se enfría unos 2 °C por cada 1,000 ft que subes.',
  'La CDMX está a más de 2,200 m: con aire menos denso los aviones necesitan más pista para despegar que al nivel del mar.',
  'Cada avión con ADS-B transmite su posición por radio unas dos veces por segundo; antenas de aficionados la reciben y la comparten.',
  'La velocidad que ves en el radar es sobre el suelo: con viento a favor en la corriente en chorro puede pasar de 1,100 km/h.',
  'Un Cessna 172 despega a unos 100 km/h; un Boeing 737, a unos 280 km/h.',
  'Las estelas blancas se forman cuando el vapor del escape se congela en aire muy frío y húmedo.',
  'VFR quiere decir reglas de vuelo visual: para volar así necesitas ver el terreno y mantenerte lejos de las nubes.',
  'El ATIS cambia de letra cada vez que se actualiza: Alfa, Bravo, Charlie… y al llamar a la torre dices cuál tienes.',
  'Para la licencia de piloto privado en México se piden al menos 40 horas de vuelo, 5 de ellas solo.',
  'El Airbus A380 mide unos 73 m de largo y casi 80 m de punta a punta de ala.',
  'Mach 0.85, el crucero de un 787, son unos 900 km/h a esa altura.',
  'Los aviones vuelan alto porque el aire delgado tiene menos resistencia y los motores gastan menos combustible.',
  'Hacia el este se vuelan altitudes impares (FL350, FL370) y hacia el oeste pares (FL360, FL380), para separar el tránsito.',
  'El QNH es la presión que, puesta en el altímetro, hace que en la pista marque la altura del aeropuerto sobre el mar.',
];
window.Cabina.datos = DATOS;
let skyT = 0, factI = Math.floor(Math.random() * DATOS.length), issNow = null, issPais = null, sunNow = null;
function skyStats() {
  const st = { n: 0, air: 0, gnd: 0, hi: null, fast: null, near: null, up: null, raros: [], mil: [], em: [], heli: [], land: [], bands: [0, 0, 0, 0, 0], types: {}, als: {} };
  const ref = refPoint() || refApt();
  const b = mapReady ? map.getBounds() : null;
  for (const p of planes.values()) {
    if (b && !b.contains([p.lon, p.lat])) continue;
    st.n++;
    if (p.alt === 'g') { st.gnd++; st.bands[0]++; continue; }
    st.air++;
    const a = p.alt || 0; st.bands[a < 10000 ? 1 : a < 20000 ? 2 : a < 30000 ? 3 : 4]++;
    if (!st.hi || a > (st.hi.alt || 0)) st.hi = p;
    if (p.gs && (!st.fast || p.gs > st.fast.gs)) st.fast = p;
    if (p.vs > 1200 && (!st.up || p.vs > st.up.vs)) st.up = p;
    if (ref) { const d = distNm(ref.lat, ref.lng, p.lat, p.lon); if (!st.near || d < st.near.d) st.near = { p, d }; }
    if (RARO[p.t]) st.raros.push(p);
    if (isMil(p)) st.mil.push(p);
    if (emerg(p)) st.em.push(p);
    if (forma(p.t, p.cat) === 'heli') st.heli.push(p);
    const rt = routeOf(p);
    if (rt && rt.d.la != null && p.vs < -300) { const d = distNm(p.lat, p.lon, rt.d.la, rt.d.lo); if (d < 25) st.land.push({ p, d, apt: rt.d }); }
    if (p.t) st.types[p.t] = (st.types[p.t] || 0) + 1;
    const al = airline(p.cs); if (al) st.als[al] = (st.als[al] || 0) + 1;
  }
  return st;
}
function zona() {
  const c = mapReady ? map.getCenter() : { lat: prefs.view.lat, lng: prefs.view.lng };
  let best = null; for (const a of APT) { if (a.t < 2) continue; const d = distNm(c.lat, c.lng, a.la, a.lo); if (!best || d < best.d) best = { a, d }; }
  return best && best.d < 120 ? cdmx(best.a.c) : '';
}
function skyLoad() {
  if (!window.Mundo) return;
  if (!issNow || Date.now() - issNow.t > 30000) Mundo.iss().then((d) => {
    issNow = d; map?.getSource('iss')?.setData({ type: 'FeatureCollection', features: [{ type: 'Feature', geometry: { type: 'Point', coordinates: [d.lon, d.lat] } }] });
    Mundo.issWhere(d.lat, d.lon).then((w) => { issPais = w; }).catch(() => { issPais = null; });
  }).catch(() => {});
  const r = refPoint() || (mapReady ? { lat: map.getCenter().lat, lng: map.getCenter().lng } : null);
  // el sol se pide de nuevo al cambiar de día o de lugar: con el de ayer decía «Ya es de noche» a media mañana
  const ks = r && `${Math.round(r.lat)}:${Math.round(r.lng)}:${new Date().toDateString()}`;
  if (sunNow && ks && sunNow.ks !== ks) sunNow = null;
  if (r && !sunNow) Mundo.sun(r.lat, r.lng).then((d) => { sunNow = { ...d, ks }; }).catch(() => {});
}
function goRow(p, icon, title, sub, right) { return `<button class="item" data-goh="${esc(p.hex)}"><span class="li${icon === 'em' ? ' red' : ''}"><svg><use href="#${icon === 'em' ? 'i-bell' : icon}"/></svg></span><span class="t"><b>${title}</b><small>${sub}</small></span>${right ? `<span class="r b6">${right}</span>` : ''}<svg class="ch"><use href="#i-chev"/></svg></button>`; }
const csOf = (p) => esc(p.cs || p.r || p.hex.toUpperCase());
function renderSky() {
  const body = $('#sheetbody');
  skyLoad();
  const st = skyStats();
  const z = zona();
  const ref = refPoint() || refApt();
  const mine = !!refPoint();
  const mirar = [];
  for (const p of st.em) mirar.push(goRow(p, 'em', `${csOf(p)} declara ${esc(emText(p).toLowerCase())}`, esc(tipoNombre(p.t, p.desc)), ''));
  for (const p of st.raros.slice(0, 3)) { const rt = routeOf(p); mirar.push(goRow(p, 'i-star', `Un ${esc(RARO[p.t])} en el cielo`, `${csOf(p)}${rt ? ' · ' + esc((rt.o.a || rt.o.i) + ' → ' + (rt.d.a || rt.d.i)) : ''} · ${esc(altTxt(p.alt))}`, '')); }
  for (const x of st.land.sort((a, b) => a.d - b.d).slice(0, 2)) mirar.push(goRow(x.p, 'i-apt', `${csOf(x.p)} está por aterrizar en ${esc(x.apt.a || x.apt.i)}`, `A ${fmt(x.d * 1.852)} km, bajando a ${fmt(Math.abs(x.p.vs))} ft/min`, ''));
  for (const p of st.mil.slice(0, 1)) mirar.push(goRow(p, 'i-target', `Vuelo militar ${csOf(p)}`, esc(tipoNombre(p.t, p.desc)) + ' · ' + esc(altTxt(p.alt)), ''));
  for (const p of st.heli.slice(0, 1)) mirar.push(goRow(p, 'i-target', `Helicóptero ${csOf(p)}`, esc(tipoNombre(p.t, p.desc)) + ' · ' + esc(altTxt(p.alt)), ''));
  const mx = Math.max(1, ...st.bands);
  const bandN = ['Tierra', '0 a 10k', '10k a 20k', '20k a 30k', 'Más de 30k'];
  const top = Object.entries(st.types).sort((a, b) => b[1] - a[1]).slice(0, 4);
  const hi = st.hi, fa = st.fast;
  const issTxt = issNow ? (() => { const r2 = ref || (mapReady ? { lat: map.getCenter().lat, lng: map.getCenter().lng } : null); const dk = r2 ? distNm(r2.lat, r2.lng, issNow.lat, issNow.lon) * 1.852 : null; return `<button class="card iss" data-iss><span class="issdot"></span><div><b>Estación Espacial Internacional</b><small>Va ${issPais ? 'sobre ' + esc(issPais) + ' ' : issPais === '' ? 'sobre el océano ' : ''}a ${fmt(issNow.alt)} km de altura y ${fmt(issNow.v)} km/h${dk != null ? `, a ${fmt(dk)} km de ${ref ? ref.k : 'aquí'}` : ''}.</small></div><svg class="ch"><use href="#i-chev"/></svg></button>`; })() : '';
  let sunTxt = '';
  if (sunNow) { const now = Date.now(); const s = sunNow.set, r = sunNow.rise; sunTxt = now < r ? `Amanece a las ${hhLoc(r, sunNow.off)}` : now < s ? `El sol se pone a las ${hhLoc(s, sunNow.off)}${s - now < 90 * 60000 ? ': buena luz para ver aviones' : ''}` : `Ya es de noche: los aviones se ven por sus luces de navegación`; }
  const fact = DATOS[factI % DATOS.length];
  const html = `
   <div class="sky-hd"><div><small>${z ? 'Cielo sobre ' + esc(z) : 'Cielo en el mapa'}</small><h2><span class="b6">${fmt(st.air)}</span> aviones volando</h2><p>${st.gnd ? `${fmt(st.gnd)} más en tierra · ` : ''}${sunTxt || 'Datos en vivo'}</p></div>${!wide() ? '<button class="x" data-close aria-label="Cerrar"><svg><use href="#i-x"/></svg></button>' : '<span class="live"><i></i>En vivo</span>'}</div>
   <div class="rec">
    ${hi ? `<button data-goh="${esc(hi.hex)}"><small>El más alto</small><b class="b6">${fmt(hi.alt)}<em> ft</em></b><span>${csOf(hi)} · ${esc(tipoNombre(hi.t, hi.desc))}</span></button>` : ''}
    ${fa ? `<button data-goh="${esc(fa.hex)}"><small>El más rápido</small><b class="b6">${fmt(fa.gs * 1.852)}<em> km/h</em></b><span>${csOf(fa)} · ${fmt(fa.gs)} kt</span></button>` : ''}
    ${st.near ? `<button data-goh="${esc(st.near.p.hex)}"><small>Más cerca ${ref.apt ? 'del aeropuerto ' + esc(ref.k) : 'de ' + ref.k}</small><b class="b6">${fmt(st.near.d * 1.852, st.near.d < 5 ? 1 : 0)}<em> km</em></b><span>${csOf(st.near.p)} · ${esc(altTxt(st.near.p.alt))}</span></button>` : ''}
    ${st.up ? `<button data-goh="${esc(st.up.hex)}"><small>Subiendo más rápido</small><b class="b6">+${fmt(st.up.vs)}<em> ft/min</em></b><span>${csOf(st.up)} · ${esc(altTxt(st.up.alt))}</span></button>` : ''}
   </div>
   ${!mine ? `<button class="locchip" data-here><svg><use href="#i-loc"/></svg><span>Usa tu ubicación y te digo qué avión pasa sobre ti</span></button>` : ''}
   ${mirar.length ? `<h3 class="sec">Para mirar ahora</h3><div class="group">${mirar.slice(0, 4).join('')}</div>` : ''}
   <h3 class="sec">A qué altura van</h3>
   <div class="card bands">${st.bands.map((v, i) => `<div><span>${bandN[i]}</span><i><b style="width:${(v / mx * 100).toFixed(0)}%;background:${i ? altHex([0, 5000, 15000, 25000, 36000][i]) : 'var(--ink3)'}"></b></i><em class="b6">${v}</em></div>`).join('')}</div>
   ${top.length ? `<h3 class="sec">Los más vistos</h3><div class="card chipsrow">${top.map(([t, n]) => `<span><b class="b6">${n}</b> ${esc(tipoNombre(t))}</span>`).join('')}</div>` : ''}
   <div class="card fact" data-fact><small>¿Sabías que…?</small><p>${esc(fact)}</p><span>Otro dato</span></div>
   ${issTxt}
   <p class="src">Aviones: red ADS-B abierta. Estación Espacial: wheretheiss.at. Sol: Open-Meteo.</p>`;
  if (body.dataset.mode !== 'sky') { body.dataset.mode = 'sky'; body.innerHTML = `<div class="sb fade" id="skyb"></div>`; }
  $('#skyb').innerHTML = html;
  skyT = Date.now();
}
function renderPeek() {
  const pk = $('#peek'); if (!pk || pk.hidden) return;
  const st = skyStats();
  pk.innerHTML = `<span class="pk-n"><b class="b6">${fmt(st.air)}</b> volando</span>${st.hi ? `<span class="pk-x">Más alto <b class="b6">${csOf(st.hi)}</b> ${fmt(st.hi.alt)} ft</span>` : ''}<svg class="ch"><use href="#i-up"/></svg>`;
}
function skyTick() {
  if (Date.now() - skyT < 4000) return;
  if (!sel && !selApt && (wide() || skyOpen) && !$('#sheet').hidden) renderSky();
  else if (!$('#peek').hidden) renderPeek();
}
$('#sheet').addEventListener('click', (e) => {
  const p = planes.get(sel);
  if (e.target.closest('[data-close]')) return closeSheet();
  if ((e.target.closest('#grab') && $('#grab')._drag) || (e.target.closest('#strip') && $('#strip')._drag)) return;
  if (!wide() && e.target.closest('#grab')) { ponHoja(hs === 'full' ? 'peek' : hs === 'mid' ? 'full' : 'mid'); return; }
  if (!wide() && e.target.closest('[data-more]')) { ponHoja('full'); return; }
  if (e.target.closest('#grab') || e.target.closest('[data-more]')) { sheetBig = !sheetBig; $('#sheet').classList.toggle('big', sheetBig); return; }
  if (e.target.closest('[data-camseg]') && sel) { camSeg = camSeg === sel ? null : sel; camT = 0; $('#recentrar').hidden = true; renderStrip(); if (camSeg && hs !== 'peek' && hs !== 'chip') ponHoja('peek'); return; }
  if (e.target.closest('[data-sig]')) { const antes = sel; saltaAvion(1); if (sel === antes) closeSheet(); return; }
  const ab = e.target.closest('[data-apt]'); if (ab) { openApt(ab.dataset.apt, true); return; }
  if (e.target.closest('[data-aptwx]')) { const es = window.Escuela?._state; if (es) { es.icao = e.target.closest('[data-aptwx]').dataset.aptwx; store.set('esc', es); } location.hash = '#esc-wx'; return; }
  const ah = e.target.closest('[data-goh]'); if (ah) { select(ah.dataset.goh, true); return; }
  if (e.target.closest('[data-fact]')) { factI++; renderSky(); return; }
  if (e.target.closest('[data-here]')) { $('#b-loc').click(); return; }
  if (e.target.closest('[data-iss]') && issNow && mapReady) { map.easeTo({ center: [issNow.lon, issNow.lat], zoom: 3.2, padding: viewPad(), duration: 1400 }); return; }
  const at = e.target.closest('[data-atis]'); if (at) { location.hash = '#atis-' + at.dataset.atis; return; }
  if (selApt) return;
  if (e.target.closest('[data-panel]') && p) { location.hash = '#esc-panel-' + p.hex; return; }
  if (!p) return;
  if (e.target.closest('[data-center]') && mapReady) map.easeTo({ center: [p.lon, p.lat], zoom: Math.max(map.getZoom(), 10) });
  if (e.target.closest('[data-follow]')) { toggleFollow(p); renderSheet(); }
  if (e.target.closest('[data-log]')) { addLog(p, 'manual'); toast('Guardado en tu bitácora', `${p.cs || p.r} · ${tipoNombre(p.t, p.desc)}`, 'var(--green)'); }
});

// ---------- búsqueda ----------
function showResults() {
  const box = $('#results');
  $('#qx').hidden = !$('#q').value;
  $('#count').classList.toggle('on', listAll && !q);
  if (!q && !listAll) { if (activeOverlay === 'results') setOverlay(null); else box.hidden = true; return; }
  if (activeOverlay !== 'results') setOverlay('results');
  if (!q) {
    const all = [...planes.values()].filter(visible).sort((a, b) => (a.cs || a.r || a.hex).localeCompare(b.cs || b.r || b.hex));
    box.innerHTML = `<div class="rhd">${fmt(all.length)} vuelos en la zona</div>` + (all.length ? all.slice(0, 80).map((p) => { const rt = routeOf(p); return `<button data-h="${esc(p.hex)}"><span class="ico"><svg style="transform:rotate(${Math.round(p.trk || 0)}deg)"><use href="#i-plane"/></svg></span><span class="t"><b>${esc(p.cs || p.r || p.hex.toUpperCase())}${rt ? `<em>${esc((rt.o.a || rt.o.i) + ' – ' + (rt.d.a || rt.d.i))}</em>` : ''}</b><small>${esc(tipoNombre(p.t, p.desc))} · ${esc(altTxt(p.alt))}</small></span></button>`; }).join('') : `<button disabled><span class="t"><b>Sin vuelos por ahora</b><small>Aleja el mapa para ver más.</small></span></button>`);
    box.hidden = false; return;
  }
  const hits = [];
  for (const p of planes.values()) {
    const al = airline(p.cs).toUpperCase();
    if ((p.cs || '').includes(q) || (p.r || '').toUpperCase().replace('-', '').includes(q.replace('-', '')) || (p.t || '') === q || p.hex.toUpperCase() === q || (q.length > 3 && al.includes(q)) || (q.length > 3 && tipoNombre(p.t, p.desc).toUpperCase().includes(q))) hits.push(p);
    if (hits.length > 40) break;
  }
  const aps = q.length >= 3 ? findApt(q).slice(0, 4) : [];
  box.innerHTML = aps.map((a) => `<button data-ap="${esc(a.i)}"><span class="ico"><svg><use href="#i-apt"/></svg></span><span class="t"><b>${esc(aptNombre(a))}</b><small>${[a.i, a.a, aptCiudad(a)].filter(Boolean).map(esc).join(' · ')}</small></span></button>`).join('') + (hits.length || aps.length ? hits.map((p) => { const rt = routeOf(p); return `<button data-h="${esc(p.hex)}"><span class="ico"><svg style="transform:rotate(${Math.round(p.trk || 0)}deg)"><use href="#i-plane"/></svg></span><span class="t"><b>${esc(p.cs || p.r || p.hex)}${rt ? `<em>${esc((rt.o.a || rt.o.i) + ' – ' + (rt.d.a || rt.d.i))}</em>` : ''}</b><small>${esc(tipoNombre(p.t, p.desc))} · ${esc(altTxt(p.alt))}</small></span></button>`; }).join('') : `<button disabled><span class="t"><b>Nada en esta zona</b><small>Busca dentro del área del mapa. Aleja el mapa para ver más.</small></span></button>`);
  box.hidden = false;
}
$('#q').addEventListener('input', (e) => { q = e.target.value.trim().toUpperCase(); if (q) listAll = false; showResults(); });
$('#qx').addEventListener('click', (e) => { e.preventDefault(); $('#q').value = ''; q = ''; listAll = false; showResults(); $('#q').focus(); });
$('#count').addEventListener('click', (e) => { e.preventDefault(); if (q) { $('#q').value = ''; q = ''; listAll = true; } else listAll = !listAll; showResults(); });
function clearSearch() { $('#q').value = ''; q = ''; listAll = false; $('#qx').hidden = true; $('#count').classList.remove('on'); $('#results').hidden = true; if (activeOverlay === 'results') activeOverlay = null; }
addEventListener('pageshow', clearSearch); window.clearSearch = clearSearch; clearSearch();
$('#results').addEventListener('click', (e) => { const b = e.target.closest('[data-h]'); if (b) { $('#q').blur(); select(b.dataset.h, true); return; } const a = e.target.closest('[data-ap]'); if (a) { $('#q').blur(); openApt(a.dataset.ap, true); } });

// ---------- ubicación (solo con permiso y con la app abierta) ----------
let me = null, watchId = null;
function startLoc(fly) {
  if (!navigator.geolocation) return toast('Tu navegador no da ubicación', '', 'var(--red)');
  if (watchId != null) { if (fly && me && mapReady) map.easeTo({ center: [me.lng, me.lat], zoom: Math.max(map.getZoom(), 10) }); return; }
  watchId = navigator.geolocation.watchPosition((pos) => {
    const first = !me;
    me = { lat: pos.coords.latitude, lng: pos.coords.longitude, hM: pos.coords.altitude ?? null };
    map?.getSource('me')?.setData({ type: 'FeatureCollection', features: [{ type: 'Feature', geometry: { type: 'Point', coordinates: [me.lng, me.lat] } }] });
    $('#b-loc').classList.add('on');
    if (first && fly && mapReady) map.easeTo({ center: [me.lng, me.lat], zoom: Math.max(map.getZoom(), 10) });
  }, (err) => { stopLoc(); toast('No tengo permiso de ubicación', 'Puedes poner tu punto manteniendo presionado el mapa.', 'var(--red)'); }, { enableHighAccuracy: false, maximumAge: 30000, timeout: 15000 });
}
function stopLoc() { if (watchId != null) navigator.geolocation.clearWatch(watchId); watchId = null; me = null; $('#b-loc').classList.remove('on'); map?.getSource('me')?.setData({ type: 'FeatureCollection', features: [] }); }
$('#b-loc').addEventListener('click', () => {
  if (watchId != null) { if (me && mapReady) map.easeTo({ center: [me.lng, me.lat], zoom: Math.max(map.getZoom(), 10) }); return; }
  if (prefs.useLoc) return startLoc(true);
  setOverlay('modal');
  modal(`<div class="mh"><h3>Usar tu ubicación</h3><button class="link" data-x>Cerrar</button></div>
   <div class="group"><div class="item"><div class="t" style="white-space:normal"><b style="white-space:normal">Solo mientras Cabina está abierta</b><small style="white-space:normal">La uso para centrar el mapa y decirte qué avión va sobre ti. No se guarda ni se manda a ningún servidor, y se apaga al cerrar la app.</small></div></div></div>
   <button class="btn" data-loc1>Usar ahora</button><div style="height:10px"></div>
   <button class="btn gray" data-loc2>Usar siempre que abra la app</button>`);
});
// retención local: días en que se abre la app (D1, D7, D30) y resumen de la sesión anterior; nada sale del teléfono
const hoyK = () => new Date().toLocaleDateString('en-CA', { timeZone: N.TZ });
(() => { const ap = store.get('aperturas', []); if (!ap.includes(hoyK())) { ap.push(hoyK()); store.set('aperturas', ap.slice(-400)); } })();
function guardaSesion() { const nuevos = log.slice(0, Math.max(0, log.length - sesion.n0)); if (!nuevos.length) return; const tn = [...new Set(nuevos.map((x) => x.tipo || x.tn).filter((t) => t && !sesion.tipos0.has(t)))]; store.set('ultima-sesion', { fin: Date.now(), n: nuevos.length, nuevos: tn.slice(0, 5) }); }
setTimeout(() => { const u = store.get('ultima-sesion', null); if (u && Date.now() - u.fin > 30 * 60e3) { store.set('ultima-sesion', null); toast('La última vez', `Viste ${u.n} ${u.n === 1 ? 'avión' : 'aviones'}${u.nuevos.length ? `, con ${u.nuevos.length} ${u.nuevos.length === 1 ? 'tipo nuevo' : 'tipos nuevos'}: ${u.nuevos.join(', ')}` : ''}.`); } }, 6000);
function retencion() {
  const ap = store.get('aperturas', []); if (!ap.length) return [];
  const d0 = new Date(ap[0] + 'T12:00:00'), dif = (k) => Math.round((new Date(k + 'T12:00:00') - d0) / 864e5), hoy = dif(hoyK());
  return [[1, 1, 1], [7, 7, 13], [30, 30, 59]].map(([n, a, b]) => [n, hoy < a ? 'aún no' : ap.some((k) => dif(k) >= a && dif(k) <= b) ? 'sí' : 'no']);
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { stopLoc(); guardaSesion(); }
  else { if (prefs.useLoc && current === 'radar') startLoc(false); poll(); }
});

// ---------- modo spotter: ¿qué va pasando? ----------
// Ordena por lo que vas a ver primero: los que se acercan, por minutos al paso más cercano; luego por altura en el cielo.
let spotT = null;
function spotRef() {
  const r = refPoint() || (() => { const c = mapReady ? map.getCenter() : { lat: prefs.view.lat, lng: prefs.view.lng }; return { lat: c.lat, lng: c.lng, k: 'el centro del mapa' }; })();
  return { lat: r.lat, lon: r.lng, k: r.k, elevFt: (prefs.homeElev || 0) / 0.3048 };
}
function spotList(ref) {
  const out = [];
  for (const p of planes.values()) {
    if (p.alt === 'g') continue;
    const m = N.mirar(ref, p); if (!m || m.el < 1 || m.dNm > 40) continue;
    const soon = m.cpa && m.cpa.min < 12 && m.cpa.nm < 6;
    out.push({ p, m, k: soon ? m.cpa.min : 100 - m.el });
  }
  return out.sort((a, b) => a.k - b.k).slice(0, 10);
}
function spotHtml() {
  const ref = spotRef(), ls = spotList(ref);
  const row = ({ p, m }) => {
    const rt = routeOf(p);
    const soon = m.cpa && m.cpa.min < 12 && m.cpa.nm < 6;
    return `<button class="item spot" data-h="${esc(p.hex)}">
      <span class="sky"><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="18" class="sk-r"/><circle cx="20" cy="20" r="9" class="sk-r"/><path d="M20 2v4M20 34v4M2 20h4M34 20h4" class="sk-t"/><circle cx="${(20 + 18 * (1 - Math.min(90, m.el) / 90) * Math.sin(rad(m.az))).toFixed(1)}" cy="${(20 - 18 * (1 - Math.min(90, m.el) / 90) * Math.cos(rad(m.az))).toFixed(1)}" r="3.2" class="sk-p"/></svg></span>
      <span class="t"><b><span class="mono">${esc(p.cs || p.r || p.hex.toUpperCase())}</span>${rt ? ` <em class="mono">${esc((rt.o.a || rt.o.i) + '–' + (rt.d.a || rt.d.i))}</em>` : ''}</b>
       <small>Mira al <b class="mono">${m.punto} ${String(Math.round(m.az)).padStart(3, '0')}°</b> · <b class="mono">${Math.round(m.el)}°</b> arriba · ${esc(altTxt(p.alt))}</small>
       <small>${soon ? `Pasa más cerca en <b class="mono">${m.cpa.min < 1 ? 'menos de 1' : Math.round(m.cpa.min)} min</b> a ${fmt(m.cpa.nm * 1.852, 1)} km, ${Math.round(Math.max(0, m.cpa.el))}° arriba` : m.acercandose ? 'Se acerca' : 'Se aleja'} · ${esc(tipoNombre(p.t, p.desc))}</small></span>
      <svg class="ch"><use href="#i-chev"/></svg></button>`;
  };
  return `<div class="mh"><h3>¿Qué va pasando?</h3><button class="link" data-x>Cerrar</button></div>
   <p class="msub">Desde ${esc(ref.k)}. Primero los que vas a ver pasar; el punto en el círculo es dónde está en tu cielo (centro = encima de ti).</p>
   <div class="group over">${ls.length ? ls.map(row).join('') : '<div class="item"><span class="t"><small>No hay aviones arriba del horizonte en 40 NM.</small></span></div>'}</div>
   <button class="btn" data-vercam style="width:100%;margin-top:12px"><svg style="width:18px;height:18px;vertical-align:-3px;margin-right:6px"><use href="#i-cam"/></svg>Buscarlos con la cámara</button>
   ${ref.k === 'el centro del mapa' ? '<p class="msub">Para que sea desde donde estás, toca el botón de ubicación o mantén presionado el mapa en tu casa.</p>' : ''}`;
}
$('#b-over').addEventListener('click', () => {
  setOverlay('overhead');
  modal(spotHtml());
  clearInterval(spotT);
  spotT = setInterval(() => { if ($('#modal').hidden || activeOverlay !== 'overhead') { clearInterval(spotT); return; } $('#modalcard').innerHTML = spotHtml(); }, 2000);
});

// ---------- modal ----------
function modal(html) { $('#modalcard').innerHTML = html; $('#modal').hidden = false; }
function closeModal() { $('#modal').hidden = true; if (activeOverlay === 'overhead' || activeOverlay === 'modal') activeOverlay = null; }
window.Cabina.modal = modal; window.Cabina.closeModal = closeModal;
$('#modal').addEventListener('click', (e) => {
  if (e.target.closest('#aj-nodo-ok')) { const v = ($('#aj-nodo')?.value || '').trim(); prefs.nodo = /^https:\/\/[^\s]+$/.test(v) ? v.replace(/\/$/, '') : ''; savePrefs(); toast(prefs.nodo ? 'Nodo guardado' : 'Sin nodo propio', prefs.nodo ? 'Se usa primero; si falla, la nube.' : 'Se usa solo la nube.'); return; }
  if (e.target.id === 'modal' || e.target.closest('[data-x]')) return closeModal();
  const h = e.target.closest('[data-h]'); if (h) { closeModal(); location.hash = '#radar'; select(h.dataset.h, true); return; }
  if (e.target.closest('[data-loc1]')) { closeModal(); startLoc(true); }
  if (e.target.closest('[data-vercam]')) { closeModal(); abreVista(); return; }
  if (e.target.closest('[data-loc2]')) { closeModal(); prefs.useLoc = true; savePrefs(); startLoc(true); }
});

// ---------- capas ----------
$('#b-layers').addEventListener('click', () => { const p = $('#pop-layers'); const open = p.hidden; setOverlay(open ? 'layers' : null); p.hidden = !open; });
for (const [id, k] of [['o-labels', 'labels'], ['o-ground', 'ground'], ['o-legend', 'altColor'], ['o-home', 'showHome'], ['o-night', 'night']]) {
  const el = $('#' + id); el.checked = !!prefs[k];
  el.addEventListener('change', () => { prefs[k] = el.checked; savePrefs(); applyLayerPrefs(); render(); });
}
for (const b of document.querySelectorAll('[data-base]')) b.addEventListener('click', () => { prefs.base = b.dataset.base; savePrefs(); applyLayerPrefs(); });

// ---------- seguir y avisos ----------
function isFollowed(p) { return prefs.rules.cs.includes(p.cs) || (p.r && prefs.rules.reg.includes(p.r)); }
function toggleFollow(p) {
  const r = prefs.rules;
  if (isFollowed(p)) { r.cs = r.cs.filter((x) => x !== p.cs); r.reg = r.reg.filter((x) => x !== p.r); }
  else if (p.r) r.reg.push(p.r); else if (p.cs) r.cs.push(p.cs);
  savePrefs();
  if (isFollowed(p)) { askNotif(); toast('Te aviso cuando aparezca', `${p.r || p.cs} queda en tus avisos.`, 'var(--blue)'); }
}
function why(p) {
  const r = prefs.rules, out = [];
  if (r.emerg && emerg(p)) out.push(['em', emText(p)]);
  if (r.types.includes(p.t)) out.push(['ty', tipoNombre(p.t, p.desc)]);
  if (r.cs.includes(p.cs) || (p.r && r.reg.includes(p.r))) out.push(['fo', 'Avión que sigues']);
  if (r.mil && isMil(p)) out.push(['mi', 'Avión militar']);
  if (r.heli && forma(p.t, p.cat) === 'heli') out.push(['he', 'Helicóptero']);
  const ref = refPoint();
  if (r.near && ref && p.alt !== 'g' && distNm(ref.lat, ref.lng, p.lat, p.lon) * 1.852 <= prefs.alertKm) out.push(['ne', `A menos de ${prefs.alertKm} km de ${ref.k}`]);
  return out;
}
// Avisos con estados para no rebotar: IDLE → CANDIDATO (1a lectura) → ACTIVO (se confirma en 2 lecturas
// separadas al menos 6 s) → ENFRIAMIENTO (45 min sin repetir el mismo aviso).
const ALS = {}; // clave -> { st, t0, n, t }
const ENFRIA = 45 * 60e3;
function confirma(key, now) {
  const a = ALS[key] || (ALS[key] = { st: 'idle', n: 0, t0: 0, t: 0 });
  const antes = a.seen || now; a.seen = now;
  if (a.st === 'cand' && now - antes > 150e3) a.st = 'idle'; // una lectura vieja suelta no cuenta como la primera de dos
  if (a.st === 'cool') { if (now - a.t < ENFRIA) return false; a.st = 'idle'; }
  if (a.st === 'idle') { a.st = 'cand'; a.t0 = now; a.n = 1; return false; }
  if (a.st === 'cand') { a.n++; if (a.n >= 2 && now - a.t0 >= 6000) { a.st = 'cool'; a.t = now; return true; } }
  return false;
}
function lanza(txt, sub, hex, rojo, p, k) {
  const hoy = new Date().toLocaleDateString('en-CA', { timeZone: N.TZ });
  const cupo = store.get('avisos-dia', { d: '', n: 0 }); if (cupo.d !== hoy) { cupo.d = hoy; cupo.n = 0; }
  const urgente = k === 'em', callado = (prefs.mute && Date.now() < prefs.mute) || cupo.n >= 3;
  if (urgente || !callado) {
    cupo.n++; store.set('avisos-dia', cupo);
    toast._hex = hex || null; SND('chime'); toast(txt, sub, rojo ? 'var(--red)' : 'var(--ink)'); vibrate();
    notify(txt, sub);
  } else diag('aviso', null, 'callado: ' + txt);
  if (p && prefs.autolog && k !== 'ne') addLog(p, 'aviso', txt);
}
const MMMX = aptBy('MMMX');
let mexEstado = { cat: null, flujo: null, n: 0, tCat: 0 };
function checkAlerts() {
  const now = Date.now(), r = prefs.rules;
  for (const p of planes.values()) {
    const ws = why(p);
    if (r.raroFinal && N.RAROS[p.t] && N.aproximacion(p, MMMX ? [MMMX] : [])) ws.unshift(['rf', `${N.RAROS[p.t]} aterrizando en MEX`]);
    for (const [k, txt] of ws) {
      if (!confirma(p.hex + ':' + k, now)) continue;
      const rt = routeOf(p);
      const sub = `${p.cs || p.r || p.hex.toUpperCase()} · ${tipoNombre(p.t, p.desc)}${rt ? ' · ' + (rt.o.a || rt.o.i) + '→' + (rt.d.a || rt.d.i) : ''} · ${altTxt(p.alt)}`;
      lanza(txt, sub, p.hex, k === 'em', p, k);
      break;
    }
  }
  // cambio de flujo de pistas en MMMX: se confirma con 2 aviones en final en lecturas distintas
  if (r.mmmxPista && MMMX) {
    const act = N.pistasActivas([...planes.values()], MMMX);
    const fl = act.length ? N.flujo(act[0].rw) : null;
    if (fl && fl !== mexEstado.flujo) {
      if (mexEstado.cand === fl) mexEstado.nc = (mexEstado.nc || 0) + act[0].n; else { mexEstado.cand = fl; mexEstado.nc = act[0].n; }
      if (mexEstado.nc >= 3) {
        if (mexEstado.flujo) { lanza(`MEX cambió a la pista ${fl}`, `Los aviones en final ahora llegan por la ${act.map((x) => x.rw).join(' y ')}.`, null, false); pulso('#count'); }
        mexEstado.flujo = fl; mexEstado.cand = null; mexEstado.nc = 0;
      }
    }
  }
  for (const k of Object.keys(ALS)) if (now - (ALS[k].seen || 0) > 6 * 3600e3) delete ALS[k];
}
// categoría de MMMX (VFR/MVFR/IFR/LIFR): revisa cada 10 min y avisa solo cuando cambia
async function mexWx() {
  if (!prefs.rules.mmmxCat || (document.hidden && !avisaAtras())) return;
  try {
    const j = await api({ a: 'wx', ids: 'MMMX' }, null, 9000);
    const m = (Array.isArray(j.metar) ? j.metar : []).sort((a, b) => (b.obsTime || 0) - (a.obsTime || 0))[0];
    if (!m) return;
    const cat = N.parseMetar(m.rawOb).cat; if (cat === '—') return;
    const prev = store.get('mexcat', null);
    if (prev && prev.cat !== cat && (m.obsTime || 0) > (prev.t || 0)) {
      const c = N.cambioCat(prev.cat, cat);
      lanza(`MEX pasó de ${prev.cat} a ${cat}`, c === 'peor' ? 'Bajó la categoría: revisa techo y visibilidad en ATIS.' : 'Mejoró la categoría.', null, c === 'peor');
    }
    store.set('mexcat', { cat, t: m.obsTime || 0 });
  } catch (e) { diag('wx MMMX', null, String(e.message || e)); }
}
setTimeout(mexWx, 8000); setInterval(mexWx, 10 * 60e3);
// un solo barrido corto para marcar un cambio de estado, y queda fijo
function pulso(selr) {
  const el = typeof selr === 'string' ? $(selr) : selr; if (!el || calmMQ.matches) return;
  el.classList.add('pulsable');
  el.getAnimations({ subtree: true }).forEach((a) => a.cancel());
  el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 600, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)', pseudoElement: '::after' });
}
async function askNotif() {
  if (!('Notification' in window) || Notification.permission !== 'default') return;
  try { const r = await Notification.requestPermission(); prefs.notif = r === 'granted'; savePrefs(); } catch {}
}
async function notify(title, body) {
  if (!('Notification' in window) || Notification.permission !== 'granted' || !document.hidden) return;
  try { const reg = await navigator.serviceWorker?.getRegistration(); if (reg) reg.showNotification(title, { body, icon: 'icons/icon-192.png', tag: 'cabina' }); } catch {}
}

// ---------- bitácora ----------
const log = store.get('log', []);
// bitácora en IndexedDB (más espacio que localStorage y sin bloquear la página). Migración con verificación:
// solo se borra la copia vieja cuando la nueva se leyó completa; si algo falla, se queda en localStorage.
const IDB = (() => {
  let dbp = null;
  const open = () => dbp || (dbp = new Promise((ok, ko) => { const r = indexedDB.open('cabina', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); }));
  const tx = (mode, fn) => open().then((db) => new Promise((ok, ko) => { const t = db.transaction('kv', mode), req = fn(t.objectStore('kv')); t.oncomplete = () => ok(req && req.result); t.onerror = () => ko(t.error); t.onabort = () => ko(t.error); }));
  return { get: (k) => tx('readonly', (st) => st.get(k)), set: (k, v) => tx('readwrite', (st) => st.put(v, k)) };
})();
let logIdb = false, logT = 0;
function saveLog() {
  if (!logIdb) return store.set('log', log);
  clearTimeout(logT); logT = setTimeout(() => IDB.set('log', log.slice()).catch(() => { logIdb = false; store.set('log', log); }), 300);
}
(async () => {
  if (!window.indexedDB) return;
  try {
    const ls = localStorage.getItem('cabina-log');
    if (ls != null) { // primera vez, o un respaldo restaurado: se pasa a IndexedDB y se verifica antes de borrar
      const arr = JSON.parse(ls);
      await IDB.set('log', arr); const back = await IDB.get('log');
      if (!Array.isArray(back) || back.length !== arr.length) throw new Error('la copia no coincide');
      localStorage.removeItem('cabina-log'); prefs.logIdb = 1; savePrefs(); logIdb = true; diag('migra', null, 'bitácora a IndexedDB: ' + arr.length);
    } else if (prefs.logIdb) {
      const arr = await IDB.get('log'); if (Array.isArray(arr)) { log.splice(0, log.length, ...arr); sesion.n0 = log.length; sesion.tipos0 = new Set(log.map((x) => x.tipo || x.tn)); } logIdb = true;
    }
    if (current === 'bitacora') renderBit();
  } catch (e) { logIdb = false; diag('migra', null, 'se queda en localStorage: ' + (e.message || e)); }
})();
const sesion = { t0: Date.now(), n0: log.length, tipos0: new Set(log.map((x) => x.tipo || x.tn)) };
function addLog(p, src, why) {
  const rt = routeOf(p); const ref = refPoint();
  const recent = log.find((x) => x.hex === p.hex && Date.now() - x.t < 30 * 60e3);
  if (recent) { if (src === 'manual') { recent.src = 'manual'; saveLog(); } return; }
  log.unshift({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), t: Date.now(), hex: p.hex, cs: p.cs, tipo: p.t || '', tn: tipoNombre(p.t, p.desc), reg: p.r || '', al: airline(p.cs) || infoCache[p.hex]?.route?.airline?.name || '', o: rt ? (rt.o.a || rt.o.i) : '', d: rt ? (rt.d.a || rt.d.i) : '', oc: rt?.o.c || '', dc: rt?.d.c || '', alt: p.alt === 'g' ? 0 : p.alt, gs: p.gs, km: ref ? +(distNm(ref.lat, ref.lng, p.lat, p.lon) * 1.852).toFixed(1) : null, src, why: why || '' });
  if (log.length > 3000) log.length = 3000;
  saveLog();
}
function renderBit() {
  const box = $('#bit');
  if (!log.length) { box.innerHTML = `<div class="empty"><svg><use href="#i-book"/></svg><b>Tu bitácora está vacía</b>Toca un avión en el radar y luego “Lo vi”. Los avisos también se guardan aquí solos.</div>`; return; }
  if (!window.Hangar) { cargarJs('hangar.js').then(() => { if (current === 'bitacora') renderBit(); }).catch(() => {}); }
  const month = new Date(); month.setDate(1); month.setHours(0, 0, 0, 0);
  const types = {}, als = {};
  for (const x of log) { types[x.tn] = (types[x.tn] || 0) + 1; if (x.al) als[x.al] = (als[x.al] || 0) + 1; }
  const top = Object.entries(types).sort((a, b) => b[1] - a[1]).slice(0, 6); const max = top[0]?.[1] || 1;
  const days = {};
  for (const x of log.slice(0, 400)) { const k = new Date(x.t).toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' }); (days[k] = days[k] || []).push(x); }
  box.innerHTML = `${window.Hangar ? window.Hangar.render(log, store.get('practica-dias', [])) : ''}<div class="stats">
    <div class="stat"><small>Avistamientos</small><b>${fmt(log.length)}</b></div>
    <div class="stat"><small>Tipos distintos</small><b>${fmt(Object.keys(types).length)}</b></div>
    <div class="stat"><small>Aerolíneas</small><b>${fmt(Object.keys(als).length)}</b></div>
    <div class="stat"><small>Este mes</small><b>${fmt(log.filter((x) => x.t >= month.getTime()).length)}</b></div></div>
   <div class="gt">Los que más has visto</div>
   <div class="group bars">${top.map(([n, c]) => `<div class="bar"><b style="font-weight:500">${esc(n)}</b><span>${c}</span><i style="width:${(c / max * 100).toFixed(1)}%"></i></div>`).join('')}</div>
   ${Object.entries(days).map(([d, xs]) => `<div class="gt">${esc(d.charAt(0).toUpperCase() + d.slice(1))}</div><div class="group">${xs.map((x) => `<div class="item"><span class="ico"><svg><use href="#${x.src === 'aviso' ? 'i-bell' : 'i-plane'}"/></svg></span><span class="t"><b>${esc(x.cs || x.reg || x.hex)} · ${esc(x.tn)}</b><small>${esc([x.al, x.o && x.d ? `${x.o} → ${x.d}` : '', x.why === x.tn ? 'Tipo que sigues' : x.why].filter(Boolean).join(' · ') || 'Sin ruta')}</small></span><span class="r">${new Date(x.t).toLocaleTimeString('es-MX', { hour: 'numeric', minute: '2-digit' })}<br><button class="link" data-share="${esc(x.id)}" style="font-size:13px;padding:0">Compartir</button> · <button class="link" data-del="${esc(x.id)}" style="font-size:13px;padding:0;color:var(--ink3)">Borrar</button></span></div>`).join('')}</div>`).join('')}`;
}
$('#bit').addEventListener('click', (e) => { const sh = e.target.closest('[data-share]'); if (sh) { const x = log.find((y) => y.id === sh.dataset.share); if (x) (window.Hangar ? Promise.resolve() : cargarJs('hangar.js')).then(() => window.Hangar.tarjeta(x)); return; } const b = e.target.closest('[data-del]'); if (!b) return; const i = log.findIndex((x) => x.id === b.dataset.del); if (i >= 0) { log.splice(i, 1); saveLog(); renderBit(); } });
$('#b-csv').addEventListener('click', () => {
  const head = ['fecha', 'hora', 'vuelo', 'matricula', 'tipo', 'aerolinea', 'origen', 'destino', 'altitud_ft', 'velocidad_kt', 'distancia_km', 'motivo'];
  const rows = log.map((x) => { const d = new Date(x.t); return [d.toLocaleDateString('es-MX'), d.toLocaleTimeString('es-MX'), x.cs, x.reg, x.tn, x.al, x.o, x.d, x.alt ?? '', x.gs ?? '', x.km ?? '', x.why || x.src]; });
  const csv = [head, ...rows].map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv' })); a.download = 'bitacora-cabina.csv'; document.body.appendChild(a); a.click(); a.remove();
});

// ---------- ajustes ----------
const PRESETS = [['A388', 'Airbus A380'], ['B748', 'Boeing 747-8'], ['B744', 'Boeing 747-400'], ['B789', 'Boeing 787-9'], ['B788', 'Boeing 787-8'], ['B78X', 'Boeing 787-10'], ['B77W', 'Boeing 777-300ER'], ['B772', 'Boeing 777-200'], ['A359', 'Airbus A350-900'], ['A35K', 'Airbus A350-1000'], ['A339', 'Airbus A330neo'], ['B38M', 'Boeing 737 MAX 8'], ['A21N', 'Airbus A321neo'], ['BCS3', 'Airbus A220'], ['MD11', 'MD-11'], ['C17', 'C-17']];
function renderAj() {
  const r = prefs.rules;
  const extra = r.types.filter((t) => !PRESETS.some((p) => p[0] === t));
  $('#aj').innerHTML = `
   <div class="card brandcard"><span class="logo lg"><svg viewBox="0 0 40 40"><use href="#i-logo"/></svg></span><div><b>Cabina</b><small>Radar de vuelos y escuela de piloto · versión ${VER}</small></div></div>
   <div class="gt">Tu bitácora</div>
   <div class="group">
    <button class="item" data-go="#bitacora"><span class="li"><svg><use href="#i-book"/></svg></span><span class="t"><b>Bitácora de avistamientos</b><small>${log.length ? fmt(log.length) + ' aviones guardados' : 'Toca “Lo vi” en la ficha de un avión'}</small></span><svg class="ch"><use href="#i-chev"/></svg></button>
    <button class="item" data-tour><span class="li"><svg><use href="#i-radar"/></svg></span><span class="t"><b>Ver el recorrido de bienvenida</b><small>Lo que puedes hacer en Cabina, en cuatro pasos</small></span><svg class="ch"><use href="#i-chev"/></svg></button>
   </div>
   <div class="gt">Avisos mientras la app está abierta</div>
   <div class="group">
    <button class="item" id="aj-mute"><span class="ico"><svg><use href="#i-bell"/></svg></span><span class="t"><b>${prefs.mute && Date.now() < prefs.mute ? 'Avisos en silencio' : 'Silenciar 24 horas'}</b><small style="white-space:normal">${prefs.mute && Date.now() < prefs.mute ? 'Hasta las ' + N.hora(prefs.mute) + (new Date(prefs.mute).toLocaleDateString('en-CA', { timeZone: N.TZ }) === new Date().toLocaleDateString('en-CA', { timeZone: N.TZ }) ? ' de hoy' : ' de mañana') + '. Toca para quitar el silencio. Las emergencias sí suenan.' : 'Máximo 3 avisos al día. Las emergencias siempre suenan.'}</small></span></button>
    <label class="item row"><span class="ico"><svg><use href="#i-bell"/></svg></span><span class="t"><b>Emergencias</b><small>Squawk 7500, 7600 o 7700, confirmado en dos lecturas</small></span><input type="checkbox" class="sw" data-r="emerg" ${r.emerg ? 'checked' : ''}></label>
    <label class="item row"><span class="t"><b>Avión raro aterrizando en MEX</b><small>A380, An-124, 747-8 y otros en final</small></span><input type="checkbox" class="sw" data-r="raroFinal" ${r.raroFinal ? 'checked' : ''}></label>
    <label class="item row"><span class="t"><b>MEX cambia de categoría</b><small>VFR, MVFR, IFR o LIFR según el METAR</small></span><input type="checkbox" class="sw" data-r="mmmxCat" ${r.mmmxCat ? 'checked' : ''}></label>
    <label class="item row"><span class="t"><b>MEX cambia de pista</b><small>Flujo 05 o 23 según los aviones en final</small></span><input type="checkbox" class="sw" data-r="mmmxPista" ${r.mmmxPista ? 'checked' : ''}></label>
    <label class="item row"><span class="ico"><svg><use href="#i-star"/></svg></span><span class="t"><b>Militares</b></span><input type="checkbox" class="sw" data-r="mil" ${r.mil ? 'checked' : ''}></label>
    <label class="item row"><span class="ico"><svg><use href="#i-target"/></svg></span><span class="t"><b>Helicópteros</b></span><input type="checkbox" class="sw" data-r="heli" ${r.heli ? 'checked' : ''}></label>
    <label class="item row"><span class="ico"><svg><use href="#i-loc"/></svg></span><span class="t"><b>Aviones cerca de mi punto</b><small>${prefs.home ? 'Radio de ' + prefs.alertKm + ' km' : 'Primero pon tu punto en el mapa'}</small></span><input type="checkbox" class="sw" data-r="near" ${r.near ? 'checked' : ''}></label>
    <div class="item"><span class="t"><b>Radio de cercanía</b></span><select class="inp" id="aj-km" style="width:auto">${[3, 5, 8, 12, 20, 30].map((k) => `<option ${k === prefs.alertKm ? 'selected' : ''} value="${k}">${k} km</option>`).join('')}</select></div>
    <label class="item row"><span class="t"><b>Guardar avisos en la bitácora</b></span><input type="checkbox" class="sw" id="aj-auto" ${prefs.autolog ? 'checked' : ''}></label>
   </div>
   <div class="gt">Tipos de avión que quiero ver</div>
   <div class="group"><div class="chips">${PRESETS.map(([c, n]) => `<button class="chip ${r.types.includes(c) ? 'on' : ''}" data-ty="${c}">${n}</button>`).join('')}${extra.map((c) => `<button class="chip on" data-ty="${esc(c)}">${esc(TIPOS[c] || c)}</button>`).join('')}</div>
    <div class="item"><input class="inp" id="aj-ty" placeholder="Otro tipo, por ejemplo C172 o A321" autocapitalize="characters"><button class="link" id="aj-ty-add" style="margin-left:8px">Añadir</button></div></div>
   <div class="gt">Aviones y vuelos que sigues</div>
   <div class="group">${[...r.reg.map((x) => ['reg', x]), ...r.cs.map((x) => ['cs', x])].map(([k, x]) => `<div class="item"><span class="t"><b>${esc(x)}</b><small>${k === 'reg' ? 'Matrícula' : 'Número de vuelo'}</small></span><button class="link" data-unf="${k}:${esc(x)}" style="color:var(--red)">Quitar</button></div>`).join('')}
    <div class="item"><input class="inp" id="aj-f" placeholder="Matrícula (XA-AMX) o vuelo (AMX405)" autocapitalize="characters"><button class="link" id="aj-f-add" style="margin-left:8px">Seguir</button></div></div>
   <p class="foot">Los avisos salen como banner y vibración. Si instalas Cabina en tu pantalla de inicio y das permiso, también como notificación mientras la app siga abierta en segundo plano. En iPhone el sistema detiene la app al salir, así que ahí solo avisan con Cabina a la vista.</p>

   <div class="gt">Apariencia</div>
   <div class="group">
    <label class="item row"><span class="t"><b>Sonidos</b><small style="white-space:normal">Cuatro sonidos cortos de cabina. Vienen apagados y respetan el modo silencio.</small></span><input type="checkbox" class="sw" id="aj-snd" ${prefs.sonidos ? 'checked' : ''}></label>
    <label class="item row"><span class="t"><b>Modo noche</b><small style="white-space:normal">Fondo carbón para usar de noche. Viene apagado.</small></span><input type="checkbox" class="sw" id="aj-tema" ${noche() ? 'checked' : ''}></label>
   </div>
   ${window.Tele ? Tele.ajustes() : ''}
   <div class="gt">Horas</div>
   <div class="group">
    <div class="item"><span class="t"><b>Cómo ver las horas</b><small>Se calculan en UTC y se muestran en hora del centro de México</small></span><select class="inp" id="aj-hora" style="width:auto">${[['ambas', 'Local y Zulu'], ['local', 'Solo local'], ['zulu', 'Solo Zulu']].map(([k, n]) => `<option value="${k}" ${prefs.hora === k ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
   </div>
   <div class="gt">Ubicación</div>
   <div class="group">
    <label class="item row"><span class="t"><b>Usar mi ubicación al abrir</b><small style="white-space:normal">Solo con la app abierta. No se guarda ni sale del teléfono.</small></span><input type="checkbox" class="sw" id="aj-loc" ${prefs.useLoc ? 'checked' : ''}></label>
    <div class="item"><span class="t"><b>Mi punto</b><small>${prefs.home ? `${prefs.home.lat.toFixed(3)}, ${prefs.home.lng.toFixed(3)}` : 'Sin punto. Mantén presionado el mapa.'}</small></span>${prefs.home ? '<button class="link" id="aj-home-x" style="color:var(--red)">Quitar</button>' : ''}</div>
    <div class="item"><span class="t"><b>Altura de tu punto sobre el mar</b><small>Para calcular el ángulo en el cielo</small></span><input class="inp" id="aj-elev" type="number" inputmode="numeric" value="${prefs.homeElev}" style="width:100px;text-align:right"> m</div>
   </div>

   <div class="gt">Webcams públicas</div>
   <div class="group">
    <div class="item"><span class="t"><b>Tu llave de Windy Webcams</b><small style="white-space:normal">${(() => { try { return localStorage.getItem('cabina-windy'); } catch { return ''; } })() ? 'Guardada en este teléfono. No sale en los respaldos ni se sube a ningún lado.' : 'Sácala gratis en api.windy.com/keys y pégala aquí. Se guarda solo en este teléfono.'}</small></span></div>
    <div class="item"><input class="inp mono" id="aj-windy" type="password" autocomplete="off" spellcheck="false" placeholder="Pega tu llave" style="flex:1"><button class="link" id="aj-windy-ok">Guardar</button>${(() => { try { return localStorage.getItem('cabina-windy'); } catch { return ''; } })() ? '<button class="link" id="aj-windy-x" style="color:var(--bad)">Borrar</button>' : ''}</div>
   </div>

   <div class="gt">Tus datos</div>
   <div class="group">
    <button class="item" id="aj-bakf"><span class="t"><b>Descargar respaldo</b><small>Un archivo con bitácora, avisos, ajustes y escuela</small></span></button>
    <button class="item" id="aj-bak"><span class="t"><b>Copiar respaldo</b><small>Bitácora, avisos y avance de la escuela</small></span></button>
    <button class="item" id="aj-res"><span class="t"><b>Restaurar respaldo</b></span></button>
    <button class="item" id="aj-del"><span class="t"><b style="color:var(--red)">Borrar la bitácora</b></span></button>
   </div>

   <div class="gt">Fuentes de datos</div>
   <div class="group"><button class="item" id="aj-diag"><span class="t"><b>Diagnóstico</b><small>Últimos eventos: tiempos de respuesta, errores y edad de los datos</small></span><svg class="ch"><use href="#i-chev"/></svg></button>
    <button class="item" id="aj-src"><span class="ico"><svg><use href="#i-radar"/></svg></span><span class="t"><b>Revisar fuentes</b><small>Qué servicios responden ahora y qué tan rápido</small></span><svg class="ch"><use href="#i-chev"/></svg></button></div>
   <div class="gt">Créditos</div>
   <div class="group"><div class="item"><div class="t" style="white-space:normal"><small style="white-space:normal;line-height:1.5">Posiciones ADS-B: airplanes.live, <a href="https://adsb.fi" target="_blank" rel="noopener">adsb.fi</a> y adsb.lol (uso personal, no comercial). Rutas: adsb.lol y adsbdb. Recorridos: adsb.lol, adsb.fi y airplanes.live. Fotos: Planespotters.net y sus fotógrafos. Fichas de aeronave: adsbdb, hexdb.io y OpenSky Network. Aeropuertos: OurAirports (dominio público). Clima: aviationweather.gov (NOAA). Mapa: OpenFreeMap, OpenMapTiles y colaboradores de OpenStreetMap; MapLibre GL. Las rutas y datos de avión vienen de bases abiertas y pueden tener errores. No sirve para navegación real.</small></div></div></div>
   <p class="foot" style="text-align:center;margin-top:-8px">Cabina v${VER}</p>`;
}
$('#aj').addEventListener('change', (e) => {
  const t = e.target;
  if (t.dataset.r) { prefs.rules[t.dataset.r] = t.checked; if (t.checked) askNotif(); if (t.dataset.r === 'near' && t.checked && !prefs.home && !prefs.useLoc) toast('Falta tu punto', 'Mantén presionado el mapa donde vives.', 'var(--blue)'); savePrefs(); drawHome(); renderAj(); }
  if (t.id === 'aj-km') { prefs.alertKm = +t.value; savePrefs(); drawHome(); renderAj(); }
  if (t.id === 'aj-auto') { prefs.autolog = t.checked; savePrefs(); }
  if (t.id === 'aj-loc') { prefs.useLoc = t.checked; savePrefs(); if (!t.checked) stopLoc(); }
  if (t.id === 'aj-tema') setTema(t.checked);
  if (t.id === 'aj-snd') { prefs.sonidos = t.checked; savePrefs(); SND('detent'); }
  if (t.id === 'aj-hora') { prefs.hora = t.value; savePrefs(); renderSheet(); }
  if (t.id === 'aj-elev') { prefs.homeElev = Math.max(-100, Math.min(6000, +t.value || 0)); savePrefs(); }
});
$('#aj').addEventListener('click', async (e) => {
  const t = e.target.closest('button'); if (!t) return;
  if (t.dataset.go) { location.hash = t.dataset.go; return; }
  if (t.dataset.tour !== undefined) { location.hash = '#radar'; setTimeout(() => tour(true), 350); return; }
  const r = prefs.rules;
  if (t.id === 'aj-diag') {
    const ev = DIAG.slice().reverse();
    const age = lastOk ? (Date.now() - lastOk) / 1000 : null;
    const lat = DIAG.filter((x) => x.k === 'near' && x.ms != null).map((x) => x.ms);
    const med = lat.length ? lat.slice().sort((a, b) => a - b)[Math.floor(lat.length / 2)] : null;
    modal(`<div class="mh"><h3>Diagnóstico</h3><button class="link" data-x>Cerrar</button></div>
     <div class="kvgrid"><div><small>Última lectura ADS-B</small><b class="mono">${age == null ? '—' : N.edadTxt(age)}</b></div><div><small>Respuesta típica</small><b class="mono">${med == null ? '—' : med + ' ms'}</b></div><div><small>Fallas seguidas</small><b class="mono">${failCount}</b></div><div><small>Aviones en memoria</small><b class="mono">${planes.size}</b></div></div>
     <div class="kvgrid">${retencion().map(([n, v]) => `<div><small>Volviste el día ${n}</small><b class="mono">${v}</b></div>`).join('')}</div>
     <div class="group"><div class="item"><span class="t"><b>Nodo propio (opcional)</b><small style="white-space:normal">Dirección https de un receptor propio con el mismo formato. Si falla, se usa la nube.</small></span></div><div class="item"><input class="inp mono" id="aj-nodo" type="url" inputmode="url" placeholder="https://" value="${esc(prefs.nodo || '')}"><button class="link" id="aj-nodo-ok" style="margin-left:8px">Guardar</button></div></div>
     <div class="group diag">${ev.length ? ev.map((x) => `<div class="item"><span class="t"><b class="mono">${esc(x.k)}${x.ms != null ? ' · ' + x.ms + ' ms' : ' · error'}</b><small class="mono">${esc(N.hora24(x.t))} ${esc(x.info)}</small></span></div>`).join('') : '<div class="item"><span class="t"><small>Sin eventos todavía.</small></span></div>'}</div>`);
    return;
  }
  if (t.id === 'aj-src') {
    modal(`<div class="mh"><h3>Fuentes de datos</h3><button class="link" data-x>Cerrar</button></div><div class="group" id="srcl"><div class="item"><span class="t"><b>Revisando…</b></span></div></div>`);
    try {
      const d = await api({ a: 'status' });
      const el = $('#srcl'); if (!el) return;
      const t0 = Date.now(); let psOk = false, psErr = '';
      try { const r = await fetch('https://api.planespotters.net/pub/photos/hex/0d0abc', { cache: 'no-store' }); psOk = r.ok || r.status === 404; if (!psOk) psErr = 'HTTP ' + r.status; } catch (er) { psErr = String(er.message || er); }
      d.list = [...(d.list || []), { name: 'Planespotters (desde tu teléfono)', ok: psOk, ms: Date.now() - t0, err: psErr }];
      el.innerHTML = (d.list || []).map((x) => `<div class="item"><span class="dot ${x.ok ? 'ok' : 'bad'}"></span><span class="t"><b>${esc(x.name)}</b><small>${x.ok ? 'Responde' : 'No responde' + (x.err ? ' (' + esc(String(x.err).slice(0, 60)) + ')' : '')}</small></span><span class="r num">${x.ms != null ? fmt(x.ms) + ' ms' : ''}</span></div>`).join('');
    } catch (err) { const el = $('#srcl'); if (el) el.innerHTML = `<div class="item"><span class="t"><b>No pude revisar</b><small>${esc(err.message)}</small></span></div>`; }
    return;
  }
  if (t.dataset.ty) { const c = t.dataset.ty; r.types = r.types.includes(c) ? r.types.filter((x) => x !== c) : [...r.types, c]; savePrefs(); renderAj(); askNotif(); }
  if (t.id === 'aj-ty-add') { const v = $('#aj-ty').value.trim().toUpperCase().replace(/[^A-Z0-9]/g, ''); if (v && !r.types.includes(v)) { r.types.push(v); savePrefs(); renderAj(); } }
  if (t.id === 'aj-f-add') { const v = $('#aj-f').value.trim().toUpperCase().replace(/\s/g, ''); if (v) { if (/^[A-Z]{3}\d/.test(v) && !v.includes('-')) { if (!r.cs.includes(v)) r.cs.push(v); } else if (!r.reg.includes(v)) r.reg.push(v); savePrefs(); renderAj(); askNotif(); } }
  if (t.dataset.unf) { const [k, x] = t.dataset.unf.split(':'); r[k] = r[k].filter((y) => y !== x); savePrefs(); renderAj(); }
  if (t.id === 'aj-home-x') { prefs.home = null; savePrefs(); drawHome(); renderAj(); }
  if (t.id === 'aj-del') { if (t.dataset.sure) { log.length = 0; saveLog(); renderAj(); toast('Bitácora borrada', '', 'var(--red)'); } else { t.dataset.sure = 1; t.querySelector('b').textContent = 'Toca otra vez para borrar todo'; } }
  if (t.id === 'aj-mute') { prefs.mute = prefs.mute && Date.now() < prefs.mute ? 0 : Date.now() + 864e5; savePrefs(); renderAj(); return; }
  if (t.id === 'aj-windy-ok') { const v = ($('#aj-windy')?.value || '').trim(); if (!/^[A-Za-z0-9_-]{8,}$/.test(v)) return toast('Esa llave no parece de Windy', 'Cópiala completa desde api.windy.com/keys.', 'var(--red)'); try { localStorage.setItem('cabina-windy', v); } catch {} renderAj(); return toast('Llave guardada', 'Solo en este teléfono.', 'var(--good)'); }
  if (t.id === 'aj-windy-x') { try { localStorage.removeItem('cabina-windy'); } catch {} renderAj(); return toast('Llave borrada', '', 'var(--ink2)'); }
  if (t.id === 'aj-bakf') { const data = { cabina: VER, fecha: new Date().toISOString() }; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith('cabina-') && k !== 'cabina-routes' && k !== 'cabina-windy') data[k] = localStorage.getItem(k); } data['cabina-log'] = JSON.stringify(log); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' })); a.download = 'cabina-respaldo-' + new Date().toLocaleDateString('en-CA', { timeZone: N.TZ }) + '.json'; document.body.appendChild(a); a.click(); a.remove(); return; }
  if (t.id === 'aj-bak') { const data = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith('cabina-') && k !== 'cabina-routes' && k !== 'cabina-windy') data[k] = localStorage.getItem(k); } data['cabina-log'] = JSON.stringify(log); try { await navigator.clipboard.writeText(JSON.stringify(data)); toast('Respaldo copiado', 'Pégalo en Notas para guardarlo.', 'var(--green)'); } catch { toast('No pude copiar', '', 'var(--red)'); } }
  if (t.id === 'aj-res') {
    modal(`<div class="mh"><h3>Restaurar respaldo</h3><button class="link" data-x>Cerrar</button></div><p class="muted" style="margin:0 0 10px">Se suma a lo que ya tienes: no se borra nada de tu bitácora ni de tu escuela. Los ajustes quedan como en el respaldo.</p><label class="muted" style="display:block;margin-bottom:10px">Elegir el archivo que descargaste<input type="file" id="res-f" accept=".json,application/json,text/plain" style="display:block;margin-top:8px;font-size:16px;max-width:100%"></label><textarea class="inp" id="res-t" rows="5" placeholder="o pega aquí tu respaldo"></textarea><div style="height:10px"></div><button class="btn" id="res-go">Restaurar</button>`);
    $('#res-f').onchange = async (ev) => { const f = ev.target.files[0]; if (f) $('#res-t').value = await f.text(); };
    $('#res-go').onclick = () => { try {
      const d = JSON.parse($('#res-t').value), ks = Object.keys(d).filter((k) => k.startsWith('cabina-') && k !== 'cabina-windy' && typeof d[k] === 'string'); if (!ks.length) throw 0;
      for (const k of ks) JSON.parse(k === 'cabina-tema' ? '0' : d[k]); // si algo viene cortado, no se toca nada
      for (const k of ks) if (k !== 'cabina-log' && k !== 'cabina-esc') localStorage.setItem(k, d[k]);
      if (d['cabina-esc']) store.set('esc', N.juntaEscuela(store.get('esc', {}), JSON.parse(d['cabina-esc'])));
      if (d['cabina-log']) store.set('log', N.juntaBitacora(log, JSON.parse(d['cabina-log'])));
      location.reload();
    } catch { toast('Ese texto no es un respaldo válido', 'No cambié nada.', 'var(--red)'); } }; }
});

// ---------- recorrido de bienvenida ----------
const TOUR = [
  { el: '#map', t: 'Este es el cielo en vivo', d: 'Cada avión es una señal real que llega por radio. Toca cualquiera y aparece su ficha: ruta, foto, instrumentos y el viento que lleva.' },
  { el: () => wide() ? '#sheet' : '#peek', t: 'Lo que pasa ahora', d: 'Aquí ves cuántos vuelan, el más alto, el más rápido y lo que vale la pena mirar, como un avión raro o uno por aterrizar.' },
  { el: '.fabs', t: 'Tu lugar en el mapa', d: 'Usa tu ubicación o mantén presionado el mapa para poner tu punto. La flecha te dice qué avión va sobre ti.' },
  { el: '.tabs a[data-t=atis]', t: 'El ATIS de cada aeropuerto', d: 'Escúchalo en español o en inglés, como en la frecuencia. Lo armo con el METAR en vivo.' },
  { el: '.tabs a[data-t=escuela]', t: 'Tu escuela de piloto', d: 'Lecciones, tarjetas y simulacros para la licencia de piloto privado de la AFAC.' },
];
let tourI = -1;
function tour(force) {
  if (!force && store.get('tour', 0) >= 9) return;
  if (current !== 'radar') return;
  tourI = 0; tourStep();
}
function tourStep() {
  let ov = $('#tour');
  if (tourI < 0 || tourI >= TOUR.length) { if (ov) ov.remove(); store.set('tour', 9); tourI = -1; return; }
  if (!ov) { ov = document.createElement('div'); ov.id = 'tour'; document.body.appendChild(ov); ov.addEventListener('click', (e) => { if (e.target.closest('[data-tn]')) { tourI++; tourStep(); } else if (e.target.closest('[data-ts]')) { tourI = -1; tourStep(); } }); }
  const st = TOUR[tourI];
  const sel = typeof st.el === 'function' ? st.el() : st.el;
  const el = $(sel); const r = el && !el.hidden ? el.getBoundingClientRect() : null;
  const full = !r || r.width > innerWidth * 0.8 && r.height > innerHeight * 0.6;
  const pad = 6;
  const hole = full ? '' : `<div class="t-hole" style="left:${r.left - pad}px;top:${r.top - pad}px;width:${r.width + pad * 2}px;height:${r.height + pad * 2}px"></div>`;
  let pos;
  if (full) pos = `left:50%;top:50%;transform:translate(-50%,-50%)`;
  else {
    const W = Math.min(340, innerWidth - 24);
    const left = Math.max(12, Math.min(innerWidth - W - 12, r.left + r.width / 2 - W / 2));
    pos = r.top > innerHeight / 2 ? `left:${left}px;bottom:${innerHeight - r.top + 16}px` : `left:${left}px;top:${r.bottom + 16}px`;
    if (r.left > innerWidth * 0.55 && r.height > 80) pos = `right:${innerWidth - r.left + 16}px;top:${Math.max(12, r.top)}px`;
    if (r.right < innerWidth * 0.45 && r.height > 200) pos = `left:${r.right + 16}px;top:${Math.max(12, r.top + 40)}px`;
  }
  ov.className = full ? 'dim' : '';
  ov.innerHTML = `${hole}<div class="t-card" style="${pos}"><small>${tourI + 1} de ${TOUR.length}</small><b>${st.t}</b><p>${st.d}</p><div><button data-ts>Saltar</button><button data-tn class="pri">${tourI === TOUR.length - 1 ? 'Listo' : 'Siguiente'}</button></div></div>`;
}
addEventListener('resize', () => { if (tourI >= 0) tourStep(); });
$('#peek').addEventListener('click', () => { setOverlay('flight'); skyOpen = true; openSheet(); renderSheet(); });

// ---------- arranque ----------
route();
// ATIS y Escuela cargan después de app.js: si la app abre directo en esas pestañas, se pintan al terminar de cargar
addEventListener('DOMContentLoaded', () => { if (current !== 'radar') route(); });
initMap();
if (prefs.useLoc) setTimeout(() => startLoc(false), 600);
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {});
// actualización: si hay versión nueva, recarga
async function verCheck() { try { const r = await fetch('version.json?' + Date.now(), { cache: 'no-store' }); const j = await r.json(); if (j.v > VER && sessionStorage.getItem('cabina-rl') !== String(j.v)) { sessionStorage.setItem('cabina-rl', String(j.v)); location.reload(); } } catch {} }
setTimeout(verCheck, 3000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) verCheck(); });
}
