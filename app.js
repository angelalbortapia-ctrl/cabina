{
'use strict';
const VER = 8;
const API = 'https://amloxigjxnyhikfyoqae.supabase.co/functions/v1/cabina';
const KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFtbG94aWdqeG55aGlrZnlvcWFlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY5NTE3NzAsImV4cCI6MjExMjUyNzc3MH0.0a5SRoJ99h-7galmSHGHQqHOPWeQ6vbYG79bgz723JQ';
const $ = (s, r = document) => r.querySelector(s);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const store = {
  get(k, d) { try { const v = localStorage.getItem('cabina-' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('cabina-' + k, JSON.stringify(v)); } catch {} },
};
window.Cabina = { API, KEY, store, esc, $ };

// ---------- preferencias ----------
const prefs = Object.assign({
  labels: true, ground: false, altColor: false, showHome: true,
  useLoc: false, home: null, homeElev: 2240, alertKm: 8,
  rules: { types: ['A388', 'B748', 'B744', 'B789', 'B77W'], emerg: true, mil: false, heli: false, cs: [], reg: [], near: false },
  autolog: true, notif: false, units: 'ft',
  view: { lng: -99.072, lat: 19.436, z: 9.2 },
}, store.get('prefs', {}));
prefs.rules = Object.assign({ types: [], emerg: true, mil: false, heli: false, cs: [], reg: [], near: false }, prefs.rules || {});
const savePrefs = () => store.set('prefs', prefs);
window.Cabina.prefs = prefs; window.Cabina.savePrefs = savePrefs;

// ---------- utilidades ----------
const R_NM = 3440.065;
const rad = (d) => d * Math.PI / 180, deg = (r) => r * 180 / Math.PI;
function distNm(a, b, c, d) { const p1 = rad(a), p2 = rad(c), dp = rad(c - a), dl = rad(d - b); const h = Math.sin(dp / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) ** 2; return 2 * R_NM * Math.asin(Math.min(1, Math.sqrt(h))); }
function bearing(a, b, c, d) { const y = Math.sin(rad(d - b)) * Math.cos(rad(c)); const x = Math.cos(rad(a)) * Math.sin(rad(c)) - Math.sin(rad(a)) * Math.cos(rad(c)) * Math.cos(rad(d - b)); return (deg(Math.atan2(y, x)) + 360) % 360; }
const card8 = (b) => ['norte', 'noreste', 'este', 'sureste', 'sur', 'suroeste', 'oeste', 'noroeste'][Math.round(b / 45) % 8];
const fmt = (n, d = 0) => n == null || isNaN(n) ? '—' : Number(n).toLocaleString('es-MX', { maximumFractionDigits: d, minimumFractionDigits: d });
const altTxt = (a) => a === 'g' ? 'En tierra' : a == null ? '—' : fmt(a) + ' ft';
const altM = (a) => a === 'g' || a == null ? '' : fmt(a * 0.3048) + ' m';
function airline(cs) { const p = (cs || '').slice(0, 3); return /^[A-Z]{3}\d/.test(cs || '') ? (AEROLINEAS[p] || '') : ''; }
function tipoNombre(t, desc) { return TIPOS[t] || (desc ? desc.replace(/\b([A-Z])([A-Z]+)\b/g, (m, a, b) => a + b.toLowerCase()) : '') || t || 'Tipo desconocido'; }
function timeAgo(ts) { const s = (Date.now() - ts) / 1000; if (s < 60) return 'hace un momento'; if (s < 3600) return `hace ${Math.round(s / 60)} min`; if (s < 86400) return `hace ${Math.round(s / 3600)} h`; return new Date(ts).toLocaleDateString('es-MX', { day: 'numeric', month: 'short' }); }
async function api(params, body) {
  const u = API + '?' + new URLSearchParams(params);
  const r = await fetch(u, { method: body ? 'POST' : 'GET', headers: { Authorization: 'Bearer ' + KEY, apikey: KEY, ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined, cache: 'no-store' });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || ('HTTP ' + r.status));
  return j;
}
window.Cabina.api = api;
window.Cabina.tipoNombre = (t, d) => tipoNombre(t, d);
function toast(title, sub, color) {
  const t = $('#toast');
  t.innerHTML = `<div class="tic" style="background:${color || 'var(--orange)'}"><svg><use href="#i-bell"/></svg></div><div><b>${esc(title)}</b><small>${esc(sub || '')}</small></div>`;
  t.hidden = false; clearTimeout(toast._t); toast._t = setTimeout(() => { t.hidden = true; }, 6000);
  t.onclick = () => { t.hidden = true; if (toast._hex) select(toast._hex, true); };
}
function vibrate() { try { navigator.vibrate && navigator.vibrate([60, 40, 60]); } catch {} }

// ---------- router ----------
const views = ['radar', 'bitacora', 'escuela', 'ajustes'];
function route() {
  const h = (location.hash || '#radar').slice(1);
  const v = views.includes(h) ? h : (h.startsWith('esc') ? 'escuela' : 'radar');
  for (const s of document.querySelectorAll('.view')) s.hidden = s.dataset.v !== v;
  for (const a of document.querySelectorAll('.tabs a')) a.classList.toggle('on', a.dataset.t === v);
  if (v === 'radar' && map) setTimeout(() => map.resize(), 30);
  if (v === 'bitacora') renderBit();
  if (v === 'ajustes') renderAj();
  if (v === 'escuela' && window.Escuela) window.Escuela.show(h); else window.Tablero?.stop();
  current = v;
}
let current = 'radar';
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
const INK_COLOR = ['case', ['==', ['get', 'alt'], -1], '#8e8e93', '#2c2c2e'];
const acColor = () => ['case', ['==', ['get', 'em'], 1], '#ff3b30', ['==', ['get', 'sel'], 1], '#007aff', prefs.altColor ? ALT_COLOR : INK_COLOR];
const ALT_COLOR = ['interpolate', ['linear'], ['get', 'alt'], -1, '#8e8e93', 0, '#e8590c', 3000, '#e67700', 10000, '#2f9e44', 20000, '#1098ad', 30000, '#1c63d6', 40000, '#7b2ff7'];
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
  try { const c = document.createElement('canvas'); if (!(c.getContext('webgl2') || c.getContext('webgl'))) { veil('Este navegador no puede dibujar el mapa (sin WebGL). La lista y la búsqueda siguen funcionando.'); $('#mapveil .spin')?.remove(); noMap = true; poll(); return; } } catch {}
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
  map.on('moveend', () => { const c = map.getCenter(); prefs.view = { lng: +c.lng.toFixed(4), lat: +c.lat.toFixed(4), z: +map.getZoom().toFixed(2) }; savePrefs(); schedulePoll(700); });
  map.on('click', (e) => {
    const f = map.queryRenderedFeatures([[e.point.x - 14, e.point.y - 14], [e.point.x + 14, e.point.y + 14]], { layers: ['ac'] });
    if (f.length) { select(f[0].properties.id); }
    else {
      const a = map.queryRenderedFeatures([[e.point.x - 12, e.point.y - 12], [e.point.x + 12, e.point.y + 12]], { layers: ['apt-dot', 'apt-lbl'] });
      if (a.length) openApt(a[0].properties.i); else if (sel || selApt) closeSheet();
    }
    $('#pop-layers').hidden = true; $('#results').hidden = true;
  });
  let lp = null;
  map.on('touchstart', (e) => { if (e.originalEvent.touches.length !== 1) return; const ll = e.lngLat; lp = setTimeout(() => setHome(ll.lat, ll.lng), 650); });
  for (const ev of ['touchend', 'touchmove', 'movestart']) map.on(ev, () => clearTimeout(lp));
  map.on('contextmenu', (e) => setHome(e.lngLat.lat, e.lngLat.lng));
}
function setupLayers() {
  for (const [k, p] of Object.entries(ICON_PATHS)) if (!map.hasImage('p-' + k)) map.addImage('p-' + k, makeIcon(p, 64), { sdf: true, pixelRatio: 2 });
  const empty = { type: 'FeatureCollection', features: [] };
  const add = (id, src) => { if (!map.getSource(id)) map.addSource(id, src); };
  add('ac', { type: 'geojson', data: empty }); add('trail', { type: 'geojson', data: empty }); add('rt', { type: 'geojson', data: empty }); add('home', { type: 'geojson', data: empty }); add('me', { type: 'geojson', data: empty });
  add('apt', { type: 'geojson', data: aptGeo() }); add('rwy', { type: 'geojson', data: rwyGeo() });
  if (!map.getLayer('rwy')) {
    map.addLayer({ id: 'rwy', type: 'line', source: 'rwy', minzoom: 9, layout: { 'line-cap': 'butt' }, paint: { 'line-color': '#8a93a1', 'line-opacity': ['interpolate', ['linear'], ['zoom'], 9, 0.5, 12, 0.9], 'line-width': ['interpolate', ['exponential', 2], ['zoom'], 9, ['*', ['get', 'w'], 0.004], 15, ['*', ['get', 'w'], 0.26]] } });
    map.addLayer({ id: 'apt-dot', type: 'circle', source: 'apt', filter: ['any', ['>=', ['get', 't'], 2], ['>=', ['zoom'], 7.5]], paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 4, ['match', ['get', 't'], 3, 3.5, 2, 2.6, 2], 10, ['match', ['get', 't'], 3, 6, 2, 5, 4]], 'circle-color': '#ffffff', 'circle-stroke-color': '#8e8e93', 'circle-stroke-width': ['match', ['get', 't'], 3, 2, 1.5], 'circle-opacity': ['interpolate', ['linear'], ['zoom'], 11, 1, 12.5, 0], 'circle-stroke-opacity': ['interpolate', ['linear'], ['zoom'], 11, 1, 12.5, 0] } });
    map.addLayer({ id: 'apt-lbl', type: 'symbol', source: 'apt', filter: ['any', ['==', ['get', 't'], 3], ['>=', ['zoom'], 7.2]], layout: { 'text-field': ['get', 'i'], 'text-font': ['Noto Sans Bold'], 'text-size': ['interpolate', ['linear'], ['zoom'], 5, 10, 11, 12], 'text-offset': [0, 0.95], 'text-anchor': 'top', 'text-letter-spacing': 0.04, 'text-optional': true }, paint: { 'text-color': '#6e6e73', 'text-halo-color': 'rgba(255,255,255,.95)', 'text-halo-width': 1.5 } });
  }
  if (!map.getLayer('home-fill')) {
    map.addLayer({ id: 'home-fill', type: 'fill', source: 'home', filter: ['==', '$type', 'Polygon'], paint: { 'fill-color': '#007aff', 'fill-opacity': 0.06 } });
    map.addLayer({ id: 'home-line', type: 'line', source: 'home', filter: ['==', '$type', 'Polygon'], paint: { 'line-color': '#007aff', 'line-opacity': 0.45, 'line-width': 1.2, 'line-dasharray': [3, 2] } });
    map.addLayer({ id: 'home-pt', type: 'circle', source: 'home', filter: ['==', '$type', 'Point'], paint: { 'circle-radius': 6, 'circle-color': '#fff', 'circle-stroke-color': '#007aff', 'circle-stroke-width': 3 } });
    map.addLayer({ id: 'rt', type: 'line', source: 'rt', paint: { 'line-color': '#8e8e93', 'line-width': 1.4, 'line-opacity': 0.7, 'line-dasharray': [2, 2] } });
    map.addLayer({ id: 'trail', type: 'line', source: 'trail', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': ['get', 'c'], 'line-width': 2.6, 'line-opacity': 0.9 } });
    map.addLayer({ id: 'me-halo', type: 'circle', source: 'me', paint: { 'circle-radius': 16, 'circle-color': '#007aff', 'circle-opacity': 0.15 } });
    map.addLayer({ id: 'me', type: 'circle', source: 'me', paint: { 'circle-radius': 7, 'circle-color': '#007aff', 'circle-stroke-color': '#fff', 'circle-stroke-width': 2.5 } });
    map.addLayer({ id: 'ac-sel', type: 'circle', source: 'ac', filter: ['==', ['get', 'sel'], 1], paint: { 'circle-radius': 19, 'circle-color': '#007aff', 'circle-opacity': 0.13, 'circle-blur': 0.15 } });
    map.addLayer({
      id: 'ac', type: 'symbol', source: 'ac',
      layout: {
        'icon-image': ['concat', 'p-', ['get', 'f']], 'icon-rotate': ['get', 'rot'], 'icon-rotation-alignment': 'map', 'icon-allow-overlap': true, 'icon-ignore-placement': true,
        'icon-size': ['interpolate', ['linear'], ['zoom'], 4, ['*', ['get', 's'], 0.42], 8, ['*', ['get', 's'], 0.62], 12, ['*', ['get', 's'], 0.82]],
        'symbol-sort-key': ['get', 'sk'],
      },
      paint: { 'icon-color': acColor(), 'icon-halo-color': '#ffffff', 'icon-halo-width': 1.4, 'icon-halo-blur': 0.3 },
    });
    map.addLayer({
      id: 'ac-lbl', type: 'symbol', source: 'ac', minzoom: 8.5, filter: ['==', ['get', 'sel'], 0],
      layout: { 'text-field': ['get', 'lb'], 'text-font': ['Noto Sans Bold'], 'text-size': 10.5, 'text-offset': [0, 1.45], 'text-anchor': 'top', 'text-optional': true, 'text-padding': 4 },
      paint: { 'text-color': '#3a3a3c', 'text-halo-color': 'rgba(255,255,255,.96)', 'text-halo-width': 1.6 },
    });
    map.addLayer({
      id: 'ac-lbl-sel', type: 'symbol', source: 'ac', filter: ['==', ['get', 'sel'], 1],
      layout: { 'text-field': ['get', 'lb'], 'text-font': ['Noto Sans Bold'], 'text-size': 12, 'text-offset': [0, 1.6], 'text-anchor': 'top', 'text-allow-overlap': true },
      paint: { 'text-color': '#007aff', 'text-halo-color': '#ffffff', 'text-halo-width': 2 },
    });
  }
  mapReady = true; $('#mapveil').classList.add('off');
  applyLayerPrefs(); drawHome(); render(); poll();
}
function applyLayerPrefs() {
  if (!mapReady) return;
  map.setLayoutProperty('ac-lbl', 'visibility', prefs.labels ? 'visible' : 'none');
  for (const l of ['home-fill', 'home-line', 'home-pt']) map.setLayoutProperty(l, 'visibility', prefs.showHome ? 'visible' : 'none');
  map.setPaintProperty('ac', 'icon-color', acColor());
  $('#legend').hidden = !prefs.altColor;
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
let lastFetch = 0, pollT = null, inflight = false, lastSrc = '', failCount = 0;
const routeCache = store.get('routes', {}); // cs -> {v, t}
let routeAsk = 0;
function radiusNm() {
  if (!mapReady) return 60;
  const b = map.getBounds(), c = map.getCenter();
  return Math.max(25, Math.min(250, Math.ceil(distNm(c.lat, c.lng, b.getNorth(), b.getEast()))));
}
function schedulePoll(ms) { clearTimeout(pollT); pollT = setTimeout(poll, ms); }
async function poll() {
  clearTimeout(pollT);
  if (!(mapReady || noMap) || document.hidden) return;
  if (inflight) return schedulePoll(1000);
  const wait = 2500 - (Date.now() - lastFetch);
  if (wait > 0) return schedulePoll(wait);
  inflight = true; lastFetch = Date.now();
  const c = mapReady ? map.getCenter() : { lat: prefs.view.lat, lng: prefs.view.lng };
  try {
    const d = await api({ a: 'near', lat: c.lat.toFixed(3), lon: c.lng.toFixed(3), r: radiusNm() });
    ingest(d); failCount = 0; lastSrc = d.src; setStatus('');
  } catch (e) {
    failCount++;
    setStatus(failCount > 1 ? 'Sin datos de vuelos por ahora. Reintento en unos segundos.' : '');
  } finally { inflight = false; schedulePoll(failCount ? Math.min(30000, 5000 * failCount) : 5000); }
}
function setStatus(t) { const s = $('#status'); s.textContent = t; s.hidden = !t; }
function ingest(d) {
  const now = Date.now(), seen = new Set();
  for (const a of d.ac || []) {
    const [hex, cs, lat, lon, alt, gs, trk, vs, t, r, sq, cat, desc, op, age, em, altg, mach, ias, navAlt, navHdg] = a;
    if (lat == null || lon == null) continue;
    seen.add(hex);
    let p = planes.get(hex);
    if (!p) { p = { hex, trail: [] }; planes.set(hex, p); }
    const ts = now - (age || 0) * 1000;
    Object.assign(p, { cs: cs || '', lat, lon, alt, gs, trk: trk ?? p.trk ?? 0, vs, t, r, sq, cat, desc, op, em, altg, mach, ias, navAlt, navHdg, ts, upd: now });
    const last = p.trail[p.trail.length - 1];
    if (!last || Math.abs(last[0] - lon) + Math.abs(last[1] - lat) > 0.002) { p.trail.push([lon, lat, alt === 'g' ? 0 : alt, ts, gs]); if (p.trail.length > 400) p.trail.shift(); }
  }
  for (const [hex, p] of planes) if (!seen.has(hex) && now - p.upd > 60000) planes.delete(hex);
  checkAlerts();
  askRoutes();
  render();
  if (sel || selApt) renderSheet();
}
function isMil(p) { return /^(FAM|ANX|RCH|CNV|PAT|SPAR|SAM|NAVY|ARMY)/.test(p.cs) || /^(C130|C30J|K35R|C17|H60|UH60|MI17|C295|CN35)$/.test(p.t || ''); }
function emerg(p) { return ['7500', '7600', '7700'].includes(p.sq) || !!p.em; }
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
function routeOf(p) {
  const c = routeCache[p.cs]?.v;
  if (c && c.ap && c.ap.length >= 2 && c.ok) return { o: c.ap[0], d: c.ap[c.ap.length - 1], db: 'adsb.lol' };
  const i = infoCache[p.hex]?.route;
  if (i && i.origin && i.destination) return { o: { i: i.origin.icao_code, a: i.origin.iata_code, n: i.origin.name, c: i.origin.municipality, la: i.origin.latitude, lo: i.origin.longitude }, d: { i: i.destination.icao_code, a: i.destination.iata_code, n: i.destination.name, c: i.destination.municipality, la: i.destination.latitude, lo: i.destination.longitude }, db: 'adsbdb' };
  return null;
}
// posición estimada entre lecturas
function predicted(p) {
  if (p.alt === 'g' || !p.gs) return [p.lon, p.lat];
  const dt = Math.min(25, (Date.now() - p.ts) / 1000);
  const dn = p.gs * dt / 3600; const t = rad(p.trk || 0);
  return [p.lon + dn * Math.sin(t) / (60 * Math.cos(rad(p.lat))), p.lat + dn * Math.cos(t) / 60];
}
const SIZE = { jet: 1, pesado: 1.22, cuatri: 1.32, ejecutivo: 0.82, helice: 0.8, heli: 0.82 };
let q = '';
function visible(p) {
  if (!prefs.ground && p.alt === 'g' && p.hex !== sel) return false;
  return true;
}
function render() {
  if (!mapReady && !noMap) return;
  const feats = [];
  let n = 0;
  for (const p of planes.values()) {
    if (!visible(p)) continue;
    n++;
    const f = forma(p.t, p.cat);
    const lb = p.cs || p.r || p.hex.toUpperCase();
    feats.push({ type: 'Feature', geometry: { type: 'Point', coordinates: predicted(p) }, properties: { id: p.hex, rot: p.trk || 0, f, s: SIZE[f] || 1, alt: p.alt === 'g' ? -1 : (p.alt ?? 0), sel: p.hex === sel ? 1 : 0, em: emerg(p) ? 1 : 0, lb, sk: p.hex === sel ? 1e6 : (p.alt === 'g' ? 0 : (p.alt || 0)) } });
  }
  map?.getSource('ac')?.setData({ type: 'FeatureCollection', features: feats });
  $('#count').textContent = n ? `${fmt(n)} aviones` : (lastFetch ? '0 aviones' : '…');
  if (sel && mapReady) drawTrail();
}
setInterval(() => { if (mapReady && !document.hidden && current === 'radar') render(); }, 1000);

// ---------- selección ----------
let sel = null, selApt = null, sheetBig = false, photoKey = '';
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
  const p = planes.get(hex); if (!p) return;
  if (sel !== hex) { photoKey = ''; sheetBig = false; }
  sel = hex; selApt = null; $('#sheet').hidden = false; $('#sheet').classList.toggle('big', sheetBig); $('#results').hidden = true;
  renderSheet(); render();
  if (fly && mapReady) map.easeTo({ center: [p.lon, p.lat], zoom: Math.max(map.getZoom(), 9), duration: 700 });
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
function closeSheet() { sel = null; selApt = null; photoKey = ''; sheetBig = false; $('#sheet').classList.remove('big'); $('#sheet').hidden = true; map?.getSource('trail')?.setData({ type: 'FeatureCollection', features: [] }); map?.getSource('rt')?.setData({ type: 'FeatureCollection', features: [] }); render(); }
function altHex(a) { const stops = [[0, [232, 89, 12]], [3000, [230, 119, 0]], [10000, [47, 158, 68]], [20000, [16, 152, 173]], [30000, [28, 99, 214]], [40000, [123, 47, 247]]]; if (a == null || a === 'g') return '#8e8e93'; for (let i = 1; i < stops.length; i++) if (a <= stops[i][0]) { const [a0, c0] = stops[i - 1], [a1, c1] = stops[i], k = (a - a0) / (a1 - a0); return 'rgb(' + c0.map((v, j) => Math.round(v + (c1[j] - v) * k)).join(',') + ')'; } return 'rgb(123,47,247)'; }
function drawTrail() {
  const p = planes.get(sel); if (!p) return;
  const tr = traceCache[p.hex]?.pts || [];
  const lastT = tr.length ? tr[tr.length - 1][0] : 0;
  const pts = [...tr.map((x) => [x[2], x[1], x[3] === 'g' ? 0 : x[3]]), ...p.trail.filter((x) => !x[3] || x[3] > lastT), [...predicted(p), p.alt === 'g' ? 0 : p.alt]];
  const feats = [];
  for (let i = 1; i < pts.length; i++) feats.push({ type: 'Feature', properties: { c: altHex(pts[i][2]) }, geometry: { type: 'LineString', coordinates: [pts[i - 1].slice(0, 2), pts[i].slice(0, 2)] } });
  map.getSource('trail').setData({ type: 'FeatureCollection', features: feats });
  const rt = routeOf(p);
  if (rt && rt.d.la != null) {
    const [lo, la] = predicted(p);
    map.getSource('rt').setData({ type: 'FeatureCollection', features: [{ type: 'Feature', geometry: { type: 'LineString', coordinates: gc(la, lo, rt.d.la, rt.d.lo) } }] });
  } else map.getSource('rt').setData({ type: 'FeatureCollection', features: [] });
}
function gc(a, b, c, d, n = 48) { const out = []; const p1 = rad(a), l1 = rad(b), p2 = rad(c), l2 = rad(d); const dd = 2 * Math.asin(Math.sqrt(Math.sin((p2 - p1) / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin((l2 - l1) / 2) ** 2)); if (!dd) return [[b, a], [d, c]]; for (let i = 0; i <= n; i++) { const f = i / n, A = Math.sin((1 - f) * dd) / Math.sin(dd), B = Math.sin(f * dd) / Math.sin(dd); const x = A * Math.cos(p1) * Math.cos(l1) + B * Math.cos(p2) * Math.cos(l2), y = A * Math.cos(p1) * Math.sin(l1) + B * Math.cos(p2) * Math.sin(l2), z = A * Math.sin(p1) + B * Math.sin(p2); out.push([deg(Math.atan2(y, x)), deg(Math.atan2(z, Math.sqrt(x * x + y * y)))]); } return out; }
function refPoint() { if (me) return { lat: me.lat, lng: me.lng, k: 'ti' }; if (prefs.home) return { ...prefs.home, k: 'tu punto' }; return null; }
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
const aptWx = {};
function openApt(code, fly) {
  const a = aptBy(code); if (!a) return;
  if (sel) { map?.getSource('trail')?.setData({ type: 'FeatureCollection', features: [] }); map?.getSource('rt')?.setData({ type: 'FeatureCollection', features: [] }); }
  sel = null; selApt = a.i; photoKey = ''; sheetBig = false;
  $('#sheet').hidden = false; $('#sheet').classList.remove('big'); $('#results').hidden = true; $('#sheet').scrollTop = 0;
  const w = aptWx[a.i];
  if (!w || (!w.loading && Date.now() - w.t > 300000)) {
    aptWx[a.i] = { loading: true, t: Date.now() };
    api({ a: 'wx', ids: a.i }).then((j) => { aptWx[a.i] = { m: Array.isArray(j.metar) ? j.metar : [], t: Date.now() }; if (selApt === a.i) renderSheet(); })
      .catch(() => { aptWx[a.i] = { m: [], err: 1, t: Date.now() }; if (selApt === a.i) renderSheet(); });
  }
  renderSheet(); render();
  if (fly && mapReady) map.easeTo({ center: [a.lo, a.la], zoom: Math.max(map.getZoom(), a.t === 3 ? 12 : 12.5), duration: 700 });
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
    g += `<line x1="${ax.toFixed(1)}" y1="${ay.toFixed(1)}" x2="${bx.toFixed(1)}" y2="${by.toFixed(1)}" stroke="#3a3f47" stroke-width="${wpx.toFixed(1)}"/>`;
    g += `<line x1="${(ax + ux * 6).toFixed(1)}" y1="${(ay + uy * 6).toFixed(1)}" x2="${(bx - ux * 6).toFixed(1)}" y2="${(by - uy * 6).toFixed(1)}" stroke="#fff" stroke-width="1" stroke-dasharray="5 5" opacity=".8"/>`;
    g += `<text x="${(ax - ux * 15).toFixed(1)}" y="${(ay - uy * 15 + 4).toFixed(1)}" text-anchor="middle" class="rl">${esc(w[0])}</text><text x="${(bx + ux * 15).toFixed(1)}" y="${(by + uy * 15 + 4).toFixed(1)}" text-anchor="middle" class="rl">${esc(w[1])}</text>`;
  }
  let wind = '';
  if (m && m.wspd > 0 && m.wdir !== 'VRB' && m.wdir != null) wind = `<text x="${W - 26}" y="${H - 52}" text-anchor="middle" class="rs">${m.wspd} kt</text><g transform="translate(${W - 26},${H - 26}) rotate(${m.wdir})"><circle r="17" fill="#fff" stroke="#d1d5db"/><path d="M0-12V10M-5 5L0 11 5 5" stroke="#007aff" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>`;
  return `<svg class="rwd" viewBox="0 0 ${W} ${H}" role="img" aria-label="Diagrama de pistas"><g transform="translate(20,24)"><path d="M0-12L5 4 0 1-5 4z" fill="#3a3f47"/><text y="16" text-anchor="middle" class="rs">N</text></g>${g}${wind}</svg>`;
}
const CATTXT = { VFR: 'Visual', MVFR: 'Visual marginal', IFR: 'Por instrumentos', LIFR: 'Instrumentos bajo' };
function renderApt() {
  const a = aptBy(selApt); if (!a) return;
  const body = $('#sheetbody');
  if (body.dataset.mode !== 'a:' + a.i) { body.dataset.mode = 'a:' + a.i; body.innerHTML = '<div class="sb" id="shBody"></div>'; }
  const wx = aptWx[a.i] || {};
  const raw = wx.m?.[0]?.rawOb;
  const m = raw && window.Escuela ? window.Escuela.parseMetar(raw) : null;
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
      <div><small>Viento</small><b>${m.wspd === 0 ? 'Calma' : m.wdir === 'VRB' ? 'VRB' : String(m.wdir).padStart(3, '0') + '°'}</b><em>${m.wspd ? m.wspd + ' kt' + (m.wgst ? ' · ráf. ' + m.wgst : '') : ''}</em></div>
      <div><small>Visibilidad</small><b>${esc(vis)}</b><em>${esc(m.wx[0] || '')}</em></div>
      <div><small>Temp.</small><b>${m.temp != null ? m.temp + '°C' : '—'}</b><em>${m.inhg ? 'A' + m.inhg.toFixed(2) : ''}</em></div>
     </div>
     <div class="kv"><div><span>Nubes</span><b>${esc(cl)}</b></div>${best ? `<div><span>Mejor pista</span><b>${esc(best.rw)}: ${best.head} kt de frente, ${Math.abs(best.cross)} kt cruzado</b></div>` : ''}</div>
     <code class="raw">${esc(raw)}</code>
     <button class="lk" data-aptwx="${esc(a.i)}">Decodificar METAR y TAF<svg><use href="#i-chev"/></svg></button></div>`;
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
   <div class="sh"><div class="sht"><h2 class="cs">${esc(aptNombre(a))}</h2><p class="al">${[a.i, a.a, aptCiudad(a)].filter(Boolean).map(esc).join(' · ')}</p><p class="ty">${[t, fmt(a.e * 0.3048) + ' m sobre el mar'].filter(Boolean).join(' · ')}</p></div>
    <button class="x" data-close aria-label="Cerrar"><svg><use href="#i-x"/></svg></button></div>
   ${dia ? `<div class="card flush">${dia}</div>` : ''}
   <h3 class="sec">Clima ahora</h3>${wxh}
   ${arr.length || dep.length || gnd.length ? `${arr.length ? `<h3 class="sec">Llegando</h3><div class="group">${fl(arr, 'desde')}</div>` : ''}${dep.length ? `<h3 class="sec">Saliendo</h3><div class="group">${fl(dep, 'a')}</div>` : ''}${gnd.length ? `<h3 class="sec">En plataforma</h3><div class="group">${fl(gnd, '')}</div>` : ''}` : `<h3 class="sec">Vuelos</h3><div class="card"><p class="muted">No veo vuelos de o hacia ${esc(a.i)} en el área del mapa.</p></div>`}
   ${rws ? `<h3 class="sec">Pistas</h3><div class="group">${rws}</div>` : ''}
   ${frs ? `<h3 class="sec">Frecuencias</h3><div class="group">${frs}</div>` : ''}
   <p class="src">Datos de OurAirports (comunitarios). Pueden estar desactualizados; no son para navegación. Clima de aviationweather.gov.</p>`;
}

// ---------- ficha del vuelo ----------
const PAIS = { Mexico: 'México', 'United States': 'Estados Unidos', Canada: 'Canadá', Spain: 'España', France: 'Francia', Germany: 'Alemania', 'United Kingdom': 'Reino Unido', Netherlands: 'Países Bajos', Brazil: 'Brasil', Panama: 'Panamá', Peru: 'Perú', Japan: 'Japón', Turkey: 'Turquía', Ireland: 'Irlanda', Italy: 'Italia', Switzerland: 'Suiza', 'South Korea': 'Corea del Sur', Chile: 'Chile', Colombia: 'Colombia', Guatemala: 'Guatemala', 'El Salvador': 'El Salvador', Cuba: 'Cuba', China: 'China', Qatar: 'Catar', 'United Arab Emirates': 'Emiratos Árabes Unidos', Belgium: 'Bélgica', Luxembourg: 'Luxemburgo', Portugal: 'Portugal', Argentina: 'Argentina', Austria: 'Austria' };
const hhmm = (ms) => new Date(ms).toLocaleTimeString('es-MX', { hour: 'numeric', minute: '2-digit' });
const durTxt = (min) => min >= 60 ? `${Math.floor(min / 60)} h ${String(Math.round(min % 60)).padStart(2, '0')} min` : `${Math.round(min)} min`;
function flightSeries(p) {
  const tr = traceCache[p.hex]?.pts || [];
  const lastT = tr.length ? tr[tr.length - 1][0] : 0;
  const s = tr.map((x) => ({ t: x[0], a: x[3] === 'g' ? 0 : x[3], g: x[4], gnd: x[3] === 'g' }));
  for (const x of p.trail) if (x[3] && x[3] > lastT) s.push({ t: x[3], a: x[2] || 0, g: x[4], gnd: false });
  return s.filter((x) => x.t && x.a != null);
}
function takeoffTime(s) {
  const i = s.findIndex((x) => !x.gnd && x.a > 0);
  if (i < 0) return null;
  if (i > 0 || s[i].a < 3000) return s[i].t;
  return null;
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
   <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><defs><linearGradient id="pfg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#007aff" stop-opacity=".22"/><stop offset="1" stop-color="#007aff" stop-opacity="0"/></linearGradient></defs>
   <path d="M0 ${(H / 2).toFixed(0)}H${W}" stroke="#e5e5ea" stroke-width="1" vector-effect="non-scaling-stroke"/><path d="${area}" fill="url(#pfg)"/><path d="${line}" fill="none" stroke="#007aff" stroke-width="1.8" vector-effect="non-scaling-stroke"/>${gl ? `<path d="${gl}" fill="none" stroke="#ff9500" stroke-width="1.4" stroke-dasharray="3 3" vector-effect="non-scaling-stroke"/>` : ''}</svg>
   <div class="pt"><span>${hhmm(t0)}</span><span>${hhmm(t1)}</span></div></div>`;
}
function photoHtml(p, inf) {
  const ph = inf.photo;
  if (inf.loading) return `<div class="ph sk"></div>`;
  if (ph?.src) return `<figure class="ph"><img src="${esc(ph.src)}" alt="Foto de ${esc(p.r || 'este avión')}" referrerpolicy="no-referrer" onload="this.classList.add('in')"><figcaption><a href="${esc(ph.link)}" target="_blank" rel="noopener">Foto: ${esc(ph.by || 'sin nombre')} · Planespotters.net</a></figcaption></figure>`;
  return `<div class="ph none"><svg viewBox="0 0 64 64"><use href="#i-plane"/></svg><span>Todavía no hay foto de ${esc(p.r || 'este avión')}</span></div>`;
}
function renderSheet() {
  if (selApt) return renderApt();
  const body = $('#sheetbody');
  const p = planes.get(sel);
  if (!p) { body.dataset.mode = ''; body.innerHTML = `<div class="sb"><div class="sh"><div class="sht"><h2 class="cs">Fuera de alcance</h2><p class="al">Ya no hay datos de este avión.</p></div><button class="x" data-close aria-label="Cerrar"><svg><use href="#i-x"/></svg></button></div></div>`; return; }
  if (body.dataset.mode !== 'f:' + p.hex) { body.dataset.mode = 'f:' + p.hex; body.innerHTML = '<div class="sb"><div id="shTop"></div></div><div id="shPhoto"></div><div class="sb" id="shBody"></div>'; photoKey = ''; }
  const inf = infoCache[p.hex] || {};
  const ac = inf.aircraft || {}, hx = inf.hexdb || {}, os = inf.os || {};
  const al = airline(p.cs) || inf.route?.airline?.name || p.op || ac.registered_owner || hx.owner || '';
  const reg = p.r || ac.registration || hx.reg || '';
  const tipo = tipoNombre(p.t, p.desc || ac.type);
  const head = `<div class="sh"><div class="sht"><h2 class="cs">${esc(p.cs || reg || p.hex.toUpperCase())}</h2><p class="al">${esc(al || 'Operador desconocido')}</p><p class="ty">${[tipo, reg, isMil(p) ? 'Militar' : ''].filter(Boolean).map(esc).join(' · ')}</p></div>
    <button class="x" data-close aria-label="Cerrar"><svg><use href="#i-x"/></svg></button></div>${emerg(p) ? `<div class="alert"><svg><use href="#i-bell"/></svg>${esc(emText(p))}</div>` : ''}`;
  const pk = p.hex + '|' + (inf.loading ? 'l' : inf.photo?.src || 'n');
  if (pk !== photoKey) { photoKey = pk; $('#shPhoto').innerHTML = photoHtml(p, inf); }
  const rt = routeOf(p);
  const s = flightSeries(p);
  const tko = takeoffTime(s);
  let routeHtml = '';
  if (rt) {
    const [lo, la] = predicted(p);
    let pct = null;
    if (rt.o.la != null && rt.d.la != null) { const a = distNm(rt.o.la, rt.o.lo, la, lo), b = distNm(la, lo, rt.d.la, rt.d.lo); pct = Math.max(0, Math.min(100, a / (a + b) * 100)); }
    const remain = rt.d.la != null ? distNm(la, lo, rt.d.la, rt.d.lo) : null;
    const eta = remain != null && p.gs > 60 ? remain / p.gs * 60 : null;
    const apc = (x, end) => { const m = aptBy(x.i); const city = m ? cdmx(m.c) : cdmx(x.c || x.n || ''); const tag = m ? 'button' : 'div'; return `<${tag} class="apc${end ? ' r' : ''}${m ? ' tap' : ''}"${m ? ` data-apt="${esc(m.i)}"` : ''}><b>${esc(x.a || x.i || '—')}</b><small>${esc(city)}</small></${tag}>`; };
    const stops = routeCache[p.cs]?.v?.ap?.length > 2 ? routeCache[p.cs].v.ap.slice(1, -1).map((x) => x.a || x.i).join(', ') : '';
    routeHtml = `<div class="card rtc"><div class="rt2">${apc(rt.o)}<div class="mid"></div>${apc(rt.d, 1)}</div>
    <div class="prog">${pct != null ? `<i style="width:${pct.toFixed(1)}%"></i><svg style="left:${pct.toFixed(1)}%"><use href="#i-plane"/></svg>` : ''}</div>
    <div class="rtm"><span>${tko ? `Despegó ${hhmm(tko)}<br>hace ${durTxt((Date.now() - tko) / 60000)}` : stops ? 'Escala en ' + esc(stops) : '&nbsp;'}</span><span>${remain != null ? `${eta ? 'Llega ' + hhmm(Date.now() + eta * 60000) + '<br>' : ''}faltan ${fmt(remain * 1.852)} km` : ''}</span></div></div>`;
  } else routeHtml = `<p class="noroute card">${/^[A-Z]{3}\d/.test(p.cs) && !inf.loading ? 'Esta aerolínea no publicó la ruta de este vuelo.' : /^[A-Z]{3}\d/.test(p.cs) ? 'Buscando la ruta…' : 'Vuelo sin ruta publicada: aviación general, privado o militar.'}${tko ? ` Despegó ${hhmm(tko)}.` : ''}</p>`;
  const vsTxt = p.vs == null ? '—' : Math.abs(p.vs) < 150 ? 'Nivel' : (p.vs > 0 ? '+' : '−') + fmt(Math.abs(p.vs));
  const ref = refPoint();
  const dist = ref ? distNm(ref.lat, ref.lng, p.lat, p.lon) * 1.852 : null;
  const fol = isFollowed(p);
  let age = '';
  const built = os.built || os.first;
  if (built && /^\d{4}/.test(built)) { const y = +built.slice(0, 4), yrs = new Date().getFullYear() - y; age = `${yrs < 1 ? 'Menos de un año' : yrs === 1 ? '1 año' : yrs + ' años'} (${y})`; }
  const kv = (k, v, cls) => v ? `<div><span>${k}</span><b${cls ? ` class="${cls}"` : ''}>${esc(v)}</b></div>` : '';
  const tc = traceCache[p.hex] || {};
  const prof = profileSvg(s);
  $('#shTop').innerHTML = head + routeHtml;
  $('#shBody').innerHTML = `
   <div class="card strip">
    <div><small>Altitud</small><b>${p.alt === 'g' ? 'Tierra' : fmt(p.alt)}</b><em>${p.alt === 'g' ? '' : 'ft · ' + altM(p.alt)}</em></div>
    <div><small>Velocidad</small><b>${fmt(p.gs)}</b><em>kt · ${fmt((p.gs || 0) * 1.852)} km/h</em></div>
    <div><small>Rumbo</small><b>${p.trk == null ? '—' : String(Math.round(p.trk)).padStart(3, '0') + '°'}</b><em>${p.trk == null ? '' : card8(p.trk)}</em></div>
    <div><small>Vertical</small><b>${vsTxt}</b><em>ft/min</em></div>
   </div>
   <div class="acts a4">
    <button data-follow class="${fol ? 'on' : ''}"><svg><use href="#i-star"/></svg>${fol ? 'Siguiendo' : 'Seguir'}</button>
    <button data-log><svg><use href="#i-book"/></svg>Lo vi</button>
    <button data-center><svg><use href="#i-target"/></svg>Centrar</button>
    <button data-panel><svg><use href="#i-gauge"/></svg>Tablero</button>
   </div>
   <h3 class="sec">Perfil del vuelo</h3>
   ${prof || `<div class="card"><p class="muted">${tc.loading ? 'Cargando el recorrido…' : 'Juntando datos del recorrido. Aparece en unos minutos.'}</p></div>`}
   <h3 class="sec">Aeronave</h3>
   <div class="card kv">
    ${kv('Modelo', os.model || ac.type || hx.type || tipo)}
    ${kv('Código de tipo', p.t || hx.icao, 'num')}
    ${kv('Fabricante', ac.manufacturer || hx.maker)}
    ${kv('Matrícula', reg, 'num')}
    ${kv('Edad', age)}
    ${kv('Número de serie', os.sn ? os.sn + (os.line ? ' · línea ' + os.line : '') : '')}
    ${kv('Motores', os.engines)}
    ${kv('Operador', os.op && os.op !== al ? os.op : '')}
    ${kv('Propietario', ac.registered_owner || hx.owner || os.owner)}
    ${kv('País de registro', PAIS[ac.registered_owner_country_name] || ac.registered_owner_country_name)}
    ${kv('Código Mode S', p.hex.toUpperCase(), 'num')}
   </div>
   ${inf.loading ? '<p class="muted">Buscando datos de la aeronave…</p>' : ''}
   <h3 class="sec">Vuelo</h3>
   <div class="card kv">
    ${kv('Squawk', p.sq, 'num')}
    ${p.ias ? kv('Velocidad indicada', fmt(p.ias) + ' kt' + (p.mach ? ' · Mach ' + fmt(p.mach, 2) : '')) : ''}
    ${p.navAlt ? kv('Altitud seleccionada', fmt(p.navAlt) + ' ft') : ''}
    ${p.altg != null && p.alt !== 'g' ? kv('Altitud GPS', fmt(p.altg) + ' ft') : ''}
    ${dist != null ? kv('Distancia a ' + ref.k, `${fmt(dist, dist < 10 ? 1 : 0)} km al ${card8(bearing(ref.lat, ref.lng, p.lat, p.lon))}`) : ''}
    ${kv('Última posición', timeAgo(p.ts))}
   </div>
   <p class="src">Posición: ${esc(lastSrc || 'red ADS-B abierta')}${tc.src ? ' · recorrido: ' + esc(tc.src) : ''}${rt ? ' · ruta: ' + esc(rt.db) + ' (puede tener errores)' : ''}${inf.os ? ' · ficha: OpenSky' : ''}${inf.hexdb ? ', hexdb.io' : ''}${inf.aircraft ? ', adsbdb' : ''}</p>`;
}
$('#sheet').addEventListener('click', (e) => {
  const p = planes.get(sel);
  if (e.target.closest('[data-close]')) return closeSheet();
  if (e.target.closest('#grab') || e.target.closest('[data-more]')) { sheetBig = !sheetBig; $('#sheet').classList.toggle('big', sheetBig); return; }
  const ab = e.target.closest('[data-apt]'); if (ab) { openApt(ab.dataset.apt, true); return; }
  if (e.target.closest('[data-aptwx]')) { const es = window.Escuela?._state; if (es) { es.icao = e.target.closest('[data-aptwx]').dataset.aptwx; store.set('esc', es); } location.hash = '#esc-wx'; return; }
  const ah = e.target.closest('[data-goh]'); if (ah) { select(ah.dataset.goh, true); return; }
  if (selApt) return;
  if (e.target.closest('[data-panel]') && p) { location.hash = '#esc-panel-' + p.hex; return; }
  if (!p) return;
  if (e.target.closest('[data-center]') && mapReady) map.easeTo({ center: [p.lon, p.lat], zoom: Math.max(map.getZoom(), 10) });
  if (e.target.closest('[data-follow]')) { toggleFollow(p); renderSheet(); }
  if (e.target.closest('[data-log]')) { addLog(p, 'manual'); toast('Guardado en tu bitácora', `${p.cs || p.r} · ${tipoNombre(p.t, p.desc)}`, 'var(--green)'); }
});

// ---------- búsqueda ----------
$('#q').addEventListener('input', (e) => {
  q = e.target.value.trim().toUpperCase();
  const box = $('#results');
  if (!q) { box.hidden = true; return; }
  const hits = [];
  for (const p of planes.values()) {
    const al = airline(p.cs).toUpperCase();
    if ((p.cs || '').includes(q) || (p.r || '').toUpperCase().replace('-', '').includes(q.replace('-', '')) || (p.t || '') === q || p.hex.toUpperCase() === q || (q.length > 3 && al.includes(q)) || (q.length > 3 && tipoNombre(p.t, p.desc).toUpperCase().includes(q))) hits.push(p);
    if (hits.length > 40) break;
  }
  const aps = q.length >= 3 ? findApt(q).slice(0, 4) : [];
  box.innerHTML = aps.map((a) => `<button data-ap="${esc(a.i)}"><span class="ico"><svg><use href="#i-apt"/></svg></span><span class="t"><b>${esc(aptNombre(a))}</b><small>${[a.i, a.a, aptCiudad(a)].filter(Boolean).map(esc).join(' · ')}</small></span></button>`).join('') + (hits.length || aps.length ? hits.map((p) => { const rt = routeOf(p); return `<button data-h="${esc(p.hex)}"><span class="ico"><svg style="transform:rotate(${Math.round(p.trk || 0)}deg)"><use href="#i-plane"/></svg></span><span class="t"><b>${esc(p.cs || p.r || p.hex)}${rt ? `<em>${esc((rt.o.a || rt.o.i) + ' – ' + (rt.d.a || rt.d.i))}</em>` : ''}</b><small>${esc(tipoNombre(p.t, p.desc))} · ${esc(altTxt(p.alt))}</small></span></button>`; }).join('') : `<button disabled><span class="t"><b>Nada en esta zona</b><small>Busca dentro del área del mapa. Aleja el mapa para ver más.</small></span></button>`);
  box.hidden = false;
});
$('#results').addEventListener('click', (e) => { const b = e.target.closest('[data-h]'); if (b) { $('#q').blur(); select(b.dataset.h, true); return; } const a = e.target.closest('[data-ap]'); if (a) { $('#q').blur(); openApt(a.dataset.ap, true); } });

// ---------- ubicación (solo con permiso y con la app abierta) ----------
let me = null, watchId = null;
function startLoc(fly) {
  if (!navigator.geolocation) return toast('Tu navegador no da ubicación', '', 'var(--red)');
  if (watchId != null) { if (fly && me && mapReady) map.easeTo({ center: [me.lng, me.lat], zoom: Math.max(map.getZoom(), 10) }); return; }
  watchId = navigator.geolocation.watchPosition((pos) => {
    const first = !me;
    me = { lat: pos.coords.latitude, lng: pos.coords.longitude };
    map?.getSource('me')?.setData({ type: 'FeatureCollection', features: [{ type: 'Feature', geometry: { type: 'Point', coordinates: [me.lng, me.lat] } }] });
    $('#b-loc').classList.add('on');
    if (first && fly && mapReady) map.easeTo({ center: [me.lng, me.lat], zoom: Math.max(map.getZoom(), 10) });
  }, (err) => { stopLoc(); toast('No tengo permiso de ubicación', 'Puedes poner tu punto manteniendo presionado el mapa.', 'var(--red)'); }, { enableHighAccuracy: false, maximumAge: 30000, timeout: 15000 });
}
function stopLoc() { if (watchId != null) navigator.geolocation.clearWatch(watchId); watchId = null; me = null; $('#b-loc').classList.remove('on'); map?.getSource('me')?.setData({ type: 'FeatureCollection', features: [] }); }
$('#b-loc').addEventListener('click', () => {
  if (watchId != null) { if (me && mapReady) map.easeTo({ center: [me.lng, me.lat], zoom: Math.max(map.getZoom(), 10) }); return; }
  if (prefs.useLoc) return startLoc(true);
  modal(`<div class="mh"><h3>Usar tu ubicación</h3><button class="link" data-x>Cerrar</button></div>
   <div class="group"><div class="item"><div class="t" style="white-space:normal"><b style="white-space:normal">Solo mientras Cabina está abierta</b><small style="white-space:normal">La uso para centrar el mapa y decirte qué avión va sobre ti. No se guarda ni se manda a ningún servidor, y se apaga al cerrar la app.</small></div></div></div>
   <button class="btn" data-loc1>Usar ahora</button><div style="height:10px"></div>
   <button class="btn gray" data-loc2>Usar siempre que abra la app</button>`);
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { stopLoc(); }
  else { if (prefs.useLoc && current === 'radar') startLoc(false); poll(); }
});

// ---------- ¿qué va sobre mí? ----------
$('#b-over').addEventListener('click', () => {
  const ref = refPoint() || (() => { const c = mapReady ? map.getCenter() : { lat: prefs.view.lat, lng: prefs.view.lng }; return { lat: c.lat, lng: c.lng, k: 'el centro del mapa' }; })();
  const elev = (prefs.homeElev || 0) / 0.3048;
  const list = [...planes.values()].filter((p) => p.alt !== 'g').map((p) => {
    const dn = distNm(ref.lat, ref.lng, p.lat, p.lon), dk = dn * 1.852;
    const hft = Math.max(0, (p.alt || 0) - elev);
    const ang = deg(Math.atan2(hft * 0.3048 / 1000, dk));
    return { p, dk, ang, b: bearing(ref.lat, ref.lng, p.lat, p.lon) };
  }).sort((a, b) => b.ang - a.ang).slice(0, 12);
  modal(`<div class="mh"><h3>Qué va sobre ${esc(ref.k)}</h3><button class="link" data-x>Cerrar</button></div>
   <p class="foot" style="margin:-6px 4px 14px">Ordenados por qué tan alto se ven en el cielo. Mira hacia la dirección indicada y sube la vista los grados que dice.</p>
   <div class="group over">${list.length ? list.map(({ p, dk, ang, b }) => { const rt = routeOf(p); return `<button class="item" data-h="${esc(p.hex)}"><span class="compass"><svg style="transform:rotate(${b.toFixed(0)}deg)"><use href="#i-up"/></svg></span><span class="t"><b>${esc(p.cs || p.r || p.hex)} · ${esc(tipoNombre(p.t, p.desc))}</b><small>${rt ? esc((rt.o.c || rt.o.a) + ' → ' + (rt.d.c || rt.d.a)) + ' · ' : ''}${esc(altTxt(p.alt))}</small><span class="ang">Al ${card8(b)}, ${fmt(ang)}° sobre el horizonte · ${fmt(dk, dk < 10 ? 1 : 0)} km</span></span><svg class="ch"><use href="#i-chev"/></svg></button>`; }).join('') : '<div class="item"><div class="t"><b>No hay aviones en el aire cerca</b></div></div>'}</div>
   ${ref.k === 'el centro del mapa' ? '<p class="foot" style="margin:0 4px">Consejo: toca el botón de ubicación o mantén presionado el mapa para fijar tu punto.</p>' : ''}`);
});

// ---------- modal ----------
function modal(html) { $('#modalcard').innerHTML = html; $('#modal').hidden = false; }
function closeModal() { $('#modal').hidden = true; }
window.Cabina.modal = modal; window.Cabina.closeModal = closeModal;
$('#modal').addEventListener('click', (e) => {
  if (e.target.id === 'modal' || e.target.closest('[data-x]')) return closeModal();
  const h = e.target.closest('[data-h]'); if (h) { closeModal(); location.hash = '#radar'; select(h.dataset.h, true); return; }
  if (e.target.closest('[data-loc1]')) { closeModal(); startLoc(true); }
  if (e.target.closest('[data-loc2]')) { closeModal(); prefs.useLoc = true; savePrefs(); startLoc(true); }
});

// ---------- capas ----------
$('#b-layers').addEventListener('click', () => { const p = $('#pop-layers'); p.hidden = !p.hidden; });
for (const [id, k] of [['o-labels', 'labels'], ['o-ground', 'ground'], ['o-legend', 'altColor'], ['o-home', 'showHome']]) {
  const el = $('#' + id); el.checked = !!prefs[k];
  el.addEventListener('change', () => { prefs[k] = el.checked; savePrefs(); applyLayerPrefs(); render(); });
}

// ---------- seguir y avisos ----------
function isFollowed(p) { return prefs.rules.cs.includes(p.cs) || (p.r && prefs.rules.reg.includes(p.r)); }
function toggleFollow(p) {
  const r = prefs.rules;
  if (isFollowed(p)) { r.cs = r.cs.filter((x) => x !== p.cs); r.reg = r.reg.filter((x) => x !== p.r); }
  else if (p.r) r.reg.push(p.r); else if (p.cs) r.cs.push(p.cs);
  savePrefs();
  if (isFollowed(p)) { askNotif(); toast('Te aviso cuando aparezca', `${p.r || p.cs} queda en tus avisos.`, 'var(--blue)'); }
}
const fired = store.get('fired', {});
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
function checkAlerts() {
  const now = Date.now();
  for (const p of planes.values()) {
    for (const [k, txt] of why(p)) {
      const key = p.hex + ':' + k;
      if (fired[key] && now - fired[key] < 45 * 60e3) continue;
      fired[key] = now;
      const rt = routeOf(p);
      const sub = `${p.cs || p.r || p.hex.toUpperCase()} · ${tipoNombre(p.t, p.desc)}${rt ? ' · ' + (rt.o.a || rt.o.i) + '→' + (rt.d.a || rt.d.i) : ''} · ${altTxt(p.alt)}`;
      toast._hex = p.hex; toast(txt, sub, k === 'em' ? 'var(--red)' : 'var(--orange)'); vibrate();
      notify(txt, sub);
      if (prefs.autolog && k !== 'ne') addLog(p, 'aviso', txt);
      break;
    }
  }
  for (const k of Object.keys(fired)) if (now - fired[k] > 6 * 3600e3) delete fired[k];
  store.set('fired', fired);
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
function addLog(p, src, why) {
  const rt = routeOf(p); const ref = refPoint();
  const recent = log.find((x) => x.hex === p.hex && Date.now() - x.t < 30 * 60e3);
  if (recent) { if (src === 'manual') { recent.src = 'manual'; store.set('log', log); } return; }
  log.unshift({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), t: Date.now(), hex: p.hex, cs: p.cs, tipo: p.t || '', tn: tipoNombre(p.t, p.desc), reg: p.r || '', al: airline(p.cs) || infoCache[p.hex]?.route?.airline?.name || '', o: rt ? (rt.o.a || rt.o.i) : '', d: rt ? (rt.d.a || rt.d.i) : '', oc: rt?.o.c || '', dc: rt?.d.c || '', alt: p.alt === 'g' ? 0 : p.alt, gs: p.gs, km: ref ? +(distNm(ref.lat, ref.lng, p.lat, p.lon) * 1.852).toFixed(1) : null, src, why: why || '' });
  if (log.length > 3000) log.length = 3000;
  store.set('log', log);
}
function renderBit() {
  const box = $('#bit');
  if (!log.length) { box.innerHTML = `<div class="empty"><svg><use href="#i-book"/></svg><b>Tu bitácora está vacía</b>Toca un avión en el radar y luego “Lo vi”. Los avisos también se guardan aquí solos.</div>`; return; }
  const month = new Date(); month.setDate(1); month.setHours(0, 0, 0, 0);
  const types = {}, als = {};
  for (const x of log) { types[x.tn] = (types[x.tn] || 0) + 1; if (x.al) als[x.al] = (als[x.al] || 0) + 1; }
  const top = Object.entries(types).sort((a, b) => b[1] - a[1]).slice(0, 6); const max = top[0]?.[1] || 1;
  const days = {};
  for (const x of log.slice(0, 400)) { const k = new Date(x.t).toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' }); (days[k] = days[k] || []).push(x); }
  box.innerHTML = `<div class="stats">
    <div class="stat"><small>Avistamientos</small><b>${fmt(log.length)}</b></div>
    <div class="stat"><small>Tipos distintos</small><b>${fmt(Object.keys(types).length)}</b></div>
    <div class="stat"><small>Aerolíneas</small><b>${fmt(Object.keys(als).length)}</b></div>
    <div class="stat"><small>Este mes</small><b>${fmt(log.filter((x) => x.t >= month.getTime()).length)}</b></div></div>
   <div class="gt">Los que más has visto</div>
   <div class="group bars">${top.map(([n, c]) => `<div class="bar"><b style="font-weight:500">${esc(n)}</b><span>${c}</span><i style="width:${(c / max * 100).toFixed(1)}%"></i></div>`).join('')}</div>
   ${Object.entries(days).map(([d, xs]) => `<div class="gt">${esc(d.charAt(0).toUpperCase() + d.slice(1))}</div><div class="group">${xs.map((x) => `<div class="item"><span class="ico"><svg><use href="#${x.src === 'aviso' ? 'i-bell' : 'i-plane'}"/></svg></span><span class="t"><b>${esc(x.cs || x.reg || x.hex)} · ${esc(x.tn)}</b><small>${esc([x.al, x.o && x.d ? `${x.o} → ${x.d}` : '', x.why === x.tn ? 'Tipo que sigues' : x.why].filter(Boolean).join(' · ') || 'Sin ruta')}</small></span><span class="r">${new Date(x.t).toLocaleTimeString('es-MX', { hour: 'numeric', minute: '2-digit' })}<br><button class="link" data-del="${esc(x.id)}" style="font-size:13px;padding:0;color:var(--ink3)">Borrar</button></span></div>`).join('')}</div>`).join('')}`;
}
$('#bit').addEventListener('click', (e) => { const b = e.target.closest('[data-del]'); if (!b) return; const i = log.findIndex((x) => x.id === b.dataset.del); if (i >= 0) { log.splice(i, 1); store.set('log', log); renderBit(); } });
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
   <div class="gt">Avisos mientras la app está abierta</div>
   <div class="group">
    <label class="item row"><span class="ico"><svg><use href="#i-bell"/></svg></span><span class="t"><b>Emergencias</b><small>Squawk 7500, 7600 o 7700</small></span><input type="checkbox" class="sw" data-r="emerg" ${r.emerg ? 'checked' : ''}></label>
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
   <p class="foot">Los avisos salen como banner y vibración. Si instalas Cabina en tu pantalla de inicio y das permiso, también como notificación mientras la app siga abierta en segundo plano.</p>

   <div class="gt">Ubicación</div>
   <div class="group">
    <label class="item row"><span class="t"><b>Usar mi ubicación al abrir</b><small style="white-space:normal">Solo con la app abierta. No se guarda ni sale del teléfono.</small></span><input type="checkbox" class="sw" id="aj-loc" ${prefs.useLoc ? 'checked' : ''}></label>
    <div class="item"><span class="t"><b>Mi punto</b><small>${prefs.home ? `${prefs.home.lat.toFixed(3)}, ${prefs.home.lng.toFixed(3)}` : 'Sin punto. Mantén presionado el mapa.'}</small></span>${prefs.home ? '<button class="link" id="aj-home-x" style="color:var(--red)">Quitar</button>' : ''}</div>
    <div class="item"><span class="t"><b>Altura de tu punto sobre el mar</b><small>Para calcular el ángulo en el cielo</small></span><input class="inp" id="aj-elev" type="number" inputmode="numeric" value="${prefs.homeElev}" style="width:100px;text-align:right"> m</div>
   </div>

   <div class="gt">Tus datos</div>
   <div class="group">
    <button class="item" id="aj-bak"><span class="t"><b>Copiar respaldo</b><small>Bitácora, avisos y avance de la escuela</small></span></button>
    <button class="item" id="aj-res"><span class="t"><b>Restaurar respaldo</b></span></button>
    <button class="item" id="aj-del"><span class="t"><b style="color:var(--red)">Borrar la bitácora</b></span></button>
   </div>

   <div class="gt">Fuentes de datos</div>
   <div class="group"><button class="item" id="aj-src"><span class="ico"><svg><use href="#i-radar"/></svg></span><span class="t"><b>Revisar fuentes</b><small>Qué servicios responden ahora y qué tan rápido</small></span><svg class="ch"><use href="#i-chev"/></svg></button></div>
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
  if (t.id === 'aj-elev') { prefs.homeElev = Math.max(-100, Math.min(6000, +t.value || 0)); savePrefs(); }
});
$('#aj').addEventListener('click', async (e) => {
  const t = e.target.closest('button'); if (!t) return;
  const r = prefs.rules;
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
  if (t.id === 'aj-del') { if (t.dataset.sure) { log.length = 0; store.set('log', log); renderAj(); toast('Bitácora borrada', '', 'var(--red)'); } else { t.dataset.sure = 1; t.querySelector('b').textContent = 'Toca otra vez para borrar todo'; } }
  if (t.id === 'aj-bak') { const data = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith('cabina-') && k !== 'cabina-routes') data[k] = localStorage.getItem(k); } try { await navigator.clipboard.writeText(JSON.stringify(data)); toast('Respaldo copiado', 'Pégalo en Notas para guardarlo.', 'var(--green)'); } catch { toast('No pude copiar', '', 'var(--red)'); } }
  if (t.id === 'aj-res') { modal(`<div class="mh"><h3>Restaurar respaldo</h3><button class="link" data-x>Cerrar</button></div><textarea class="inp" id="res-t" rows="6" placeholder="Pega aquí tu respaldo"></textarea><div style="height:10px"></div><button class="btn" id="res-go">Restaurar</button>`); $('#res-go').onclick = () => { try { const d = JSON.parse($('#res-t').value); for (const [k, v] of Object.entries(d)) if (k.startsWith('cabina-')) localStorage.setItem(k, v); location.reload(); } catch { toast('Ese texto no es un respaldo válido', '', 'var(--red)'); } }; }
});

// ---------- arranque ----------
route();
initMap();
if (prefs.useLoc) setTimeout(() => startLoc(false), 600);
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {});
// actualización: si hay versión nueva, recarga
async function verCheck() { try { const r = await fetch('version.json?' + Date.now(), { cache: 'no-store' }); const j = await r.json(); if (j.v > VER && sessionStorage.getItem('cabina-rl') !== String(j.v)) { sessionStorage.setItem('cabina-rl', String(j.v)); location.reload(); } } catch {} }
setTimeout(verCheck, 3000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) verCheck(); });
}
