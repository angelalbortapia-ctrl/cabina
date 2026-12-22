// Cabina: el cielo con la cámara del teléfono y webcams públicas.
// Usa la misma geometría que todo lo demás (geocielo.js). Degrada en 4 niveles sin quedarse en blanco:
// 1) cámara + brújula, 2) cámara con rumbo a mano, 3) domo de cielo sin cámara, 4) sin ubicación: desde MMMX con aviso.
// La cámara, los sensores y el bucle de dibujo se apagan al cerrar o al salir de la app.
(function () {
'use strict';
const G = window.GeoCielo, C = window.Cabina, V = C.vista;
const $ = (s, el = document) => el ? el.querySelector(s) : null;
const esc = C.esc;
const ZOOMS = [0.5, 1, 2];
let el = null, cv = null, ctx = null, video = null, stream = null, raf = 0, ultimo = 0;
let modo = 'inicio';               // inicio | camara | domo
let sensores = false, baseCam = null, baseSuave = null, ultimoSensor = 0, tab = 'cielo';
let manual = { rumbo: 0, pitch: 20 };
let objetivos = [];
const P = () => V.prefs();
const ajuste = () => P().arAjuste || 0;
const zoom = () => P().arZoom || 1;

function abrir() {
  if (el) return;
  el = document.createElement('div'); el.className = 'vista'; el.id = 'vista';
  el.innerHTML = `
   <div class="vi-top">
    <button class="vi-x" data-vx aria-label="Cerrar la vista de cámara"><svg><use href="#i-x"/></svg></button>
    <div class="vi-tabs" role="tablist"><button data-vt="cielo" class="on">Cielo</button><button data-vt="webcams">Webcams</button></div>
    <span class="vi-pill" id="viPill"></span>
   </div>
   <div class="vi-cielo" id="viCielo">
    <video id="viVideo" playsinline muted autoplay></video>
    <canvas id="viCv"></canvas>
    <div class="vi-inicio" id="viInicio"></div>
    <div class="vi-obs" id="viObs" hidden>Calculado desde MMMX <button class="link" data-vloc>Usar mi ubicación</button></div>
    <div class="vi-bar">
     <div class="vi-zoom" role="group" aria-label="Acercamiento de la cámara">${ZOOMS.map((z) => `<button data-vz="${z}">${z === 0.5 ? '0.5×' : z + '×'}</button>`).join('')}</div>
     <span class="vi-rumbo mono" id="viRumbo"></span>
     <button class="vi-aj" data-vaj title="Deslizar de lado sobre la imagen también ajusta">Rumbo ${'±'}0°</button>
    </div>
   </div>
   <div class="vi-web" id="viWeb" hidden></div>`;
  document.body.appendChild(el);
  cv = $('#viCv', el); ctx = cv.getContext('2d'); video = $('#viVideo', el);
  el.addEventListener('click', clic);
  gestos();
  marcaZoom();
  pantallaInicio();
  addEventListener('resize', tam); tam();
  document.addEventListener('visibilitychange', visib);
  raf = requestAnimationFrame(dibuja);
}
function cerrar() {
  apagaCamara(); apagaSensores(); cancelAnimationFrame(raf); raf = 0;
  removeEventListener('resize', tam); document.removeEventListener('visibilitychange', visib);
  if (el) el.remove(); el = null; modo = 'inicio'; tab = 'cielo'; clearInterval(webT);
  if (location.hash === '#camara') history.replaceState(null, '', '#radar');
}
// al minimizar: se apaga todo; al volver, se retoma lo que estaba
let reanudar = null;
function visib() {
  if (!el) return;
  if (document.hidden) { reanudar = { cam: !!stream, sen: sensores }; apagaCamara(); apagaSensores(); cancelAnimationFrame(raf); raf = 0; }
  else { if (reanudar?.cam) prendeCamara(); if (reanudar?.sen) prendeSensores(false); reanudar = null; if (!raf) raf = requestAnimationFrame(dibuja); }
}
function tam() { if (!cv) return; const r = cv.getBoundingClientRect(), k = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(r.width * k); cv.height = Math.round(r.height * k); }

// ---------- arranque: un toque explícito pide cámara y brújula ----------
function pantallaInicio() {
  if (!el) return;
  const o = V.obs();
  $('#viInicio', el).innerHTML = `<div class="vi-card">
    <b>Ve los aviones en tu cielo</b>
    <p>Apunta el teléfono al cielo y Cabina marca cada avión con su vuelo y altitud. La cámara y la brújula solo se usan mientras esta vista está abierta.</p>
    <button class="btn" data-vstart>Abrir cámara y brújula</button>
    <button class="btn gray" data-vdomo>Ver sin cámara</button>
    ${o.falta ? `<p class="vi-nota">Sin tu ubicación, el cielo se calcula desde el aeropuerto de la Ciudad de México. <button class="link" data-vloc>Usar mi ubicación</button></p>` : ''}
   </div>`;
}
async function arranca(conCamara) {
  $('#viInicio', el).innerHTML = '';
  const yo = el; // si se cierra la vista mientras sale el permiso, no se prende nada
  // iOS: el permiso de orientación solo se puede pedir dentro de este toque
  await prendeSensores(true);
  if (el !== yo) return;
  if (conCamara) await prendeCamara();
  if (el !== yo) return;
  modo = stream ? 'camara' : 'domo';
  if (!stream && conCamara) C.toast('Sin cámara', 'Se muestra el domo de cielo con los mismos aviones.', 'var(--ink2)');
  pill();
}
async function prendeCamara() {
  const yo = el;
  try {
    const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
    if (el !== yo) { s.getTracks().forEach((t) => t.stop()); return; } // se cerró antes de dar el permiso: la cámara se apaga aquí mismo
    stream = s;
    video.srcObject = stream; await video.play().catch(() => {});
    video.hidden = false; modo = 'camara';
  } catch (e) { if (el !== yo) return; stream = null; video.hidden = true; modo = 'domo'; }
}
function apagaCamara() { if (stream) stream.getTracks().forEach((t) => t.stop()); stream = null; if (video) { video.srcObject = null; video.hidden = true; } }
let evOri = null, tipoOri = '';
async function prendeSensores(pedir) {
  const yo = el;
  try {
    const DOE = window.DeviceOrientationEvent;
    if (!DOE) return;
    if (pedir && typeof DOE.requestPermission === 'function') { const r = await DOE.requestPermission(); if (r !== 'granted' || el !== yo) return; }
    evOri = (ev) => {
      const o = G.orientacion(ev, screen.orientation?.angle ?? window.orientation ?? 0); if (!o) return;
      if (tipoOri === 'absoluto' && o.fuente === 'relativo') return; // si hay absoluta, se ignora la relativa
      tipoOri = o.fuente; baseCam = o; ultimoSensor = performance.now(); sensores = true;
    };
    // Android da la orientación absoluta (al norte) en su propio evento; iOS trae webkitCompassHeading en el normal
    if ('ondeviceorientationabsolute' in window) addEventListener('deviceorientationabsolute', evOri);
    addEventListener('deviceorientation', evOri);
  } catch { /* sin sensores: rumbo a mano */ }
}
function apagaSensores() { if (evOri) { removeEventListener('deviceorientationabsolute', evOri); removeEventListener('deviceorientation', evOri); } evOri = null; sensores = false; baseCam = null; baseSuave = null; tipoOri = ''; }
const conBrujula = () => sensores && performance.now() - ultimoSensor < 1500 && tipoOri !== 'relativo';

// ---------- dibujo ----------
function camaraActual() {
  const W = cv.width, H = cv.height, f = G.fov(zoom(), W, H) ;
  const o = V.obs(), dec = V.declinacion(o.la, o.lo);
  let b;
  if (conBrujula()) {
    const dt = performance.now() - ultimo;
    // magnético → verdadero con la declinación local, más el ajuste fino del usuario
    const verdadera = G.giraBase(baseCam, (tipoOri === 'ios' || tipoOri === 'absoluto' ? (dec?.v || 0) : 0) + ajuste());
    baseSuave = G.suavizaBase(baseSuave, verdadera, 0.2, dt);
    b = baseSuave;
  } else b = Object.assign(G.proyBase({ rumbo: manual.rumbo, pitch: manual.pitch }), { rumbo: manual.rumbo, pitch: manual.pitch });
  return Object.assign({}, b, { fovH: f.fovH, fovV: f.fovV, W, H, dec });
}
function dibuja(ts) {
  raf = requestAnimationFrame(dibuja);
  if (!el || tab !== 'cielo') return;
  const dt = ts - ultimo; if (dt < 30) return;
  const cam = camaraActual(); ultimo = ts;
  const W = cv.width, H = cv.height, k = W / cv.getBoundingClientRect().width || 1;
  ctx.clearRect(0, 0, W, H);
  const domo = modo !== 'camara';
  if (domo) { ctx.fillStyle = '#14181E'; ctx.fillRect(0, 0, W, H); }
  if (modo === 'inicio') return;
  // horizonte y elevaciones (en el domo); en cámara solo el horizonte, tenue
  ctx.lineWidth = 1.2 * k; ctx.font = `500 ${12 * k}px JBM, ui-monospace, monospace`;
  for (const e of domo ? [0, 15, 30, 45, 60] : [0]) {
    ctx.strokeStyle = e === 0 ? 'rgba(255,255,255,.75)' : 'rgba(255,255,255,.22)'; ctx.beginPath(); let on = false;
    for (let a = -180; a <= 180; a += 3) { const p = G.proyecta(cam.rumbo + a, e, cam); if (!p) { on = false; continue; } if (!on) { ctx.moveTo(p.x, p.y); on = true; } else ctx.lineTo(p.x, p.y); }
    ctx.stroke();
    const pl = G.proyecta(cam.rumbo, e, cam); if (pl && pl.dentro) { ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillText(e === 0 ? 'horizonte' : e + '°', 8 * k, pl.y - 4 * k); }
  }
  if (domo) { const z = G.proyecta(0, 90, cam); if (z && z.dentro) { ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillText('cenit', z.x + 6 * k, z.y); } }
  // puntos cardinales sobre el horizonte
  ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.font = `600 ${14 * k}px Inter, system-ui, sans-serif`; ctx.textAlign = 'center';
  for (const [t, a] of [['N', 0], ['NE', 45], ['E', 90], ['SE', 135], ['S', 180], ['SO', 225], ['O', 270], ['NO', 315]]) { const p = G.proyecta(a, 0, cam); if (p && p.dentro) ctx.fillText(t, p.x, p.y + 18 * k); }
  ctx.textAlign = 'left';
  // aviones: el elegido y hasta 6 más cercanos en el cuadro (elevación ≥ 2°, a 60 km o menos)
  const o = V.obs(), sel = V.sel(), now = Date.now(), lista = [];
  for (const p of V.planes().values()) {
    if (p.alt === 'g' || p.lat == null) continue;
    const [lo, la] = p._d || [p.lon, p.lat];
    const m = G.mirada({ la: o.la, lo: o.lo, hM: o.hM }, { la, lo, altFt: p.altg ?? p.alt });
    if (p.hex !== sel && (m.el < 2 || m.distM > 60000)) continue;
    lista.push({ p, m });
  }
  lista.sort((a, b) => (b.p.hex === sel) - (a.p.hex === sel) || a.m.distM - b.m.distM);
  const enCuadro = [], fuera = [];
  for (const x of lista) { const pr = G.proyecta(x.m.az, x.m.el, cam); if (pr && pr.dentro) { if (enCuadro.length < 7) enCuadro.push({ ...x, pr }); } else if (fuera.length < 7) fuera.push(x); }
  objetivos = enCuadro.map((x) => ({ hex: x.p.hex, x: x.pr.x / k, y: x.pr.y / k }));
  for (const { p, m, pr } of enCuadro) {
    const viejo = now - p.ts > 12000, est = viejo || V.impreciso(p), elegido = p.hex === sel;
    const s = (elegido ? 46 : 34) * k * (zoom() >= 2 ? 1.2 : 1);
    ctx.strokeStyle = elegido ? '#FFD24A' : '#FFFFFF'; ctx.globalAlpha = est ? 0.6 : 1; ctx.lineWidth = (elegido ? 2.4 : 1.6) * k;
    ctx.setLineDash(est ? [5 * k, 4 * k] : []);
    const x0 = pr.x - s / 2, y0 = pr.y - s / 2, c = s * 0.28;
    ctx.beginPath();
    for (const [ax, ay, dx, dy] of [[x0, y0, 1, 1], [x0 + s, y0, -1, 1], [x0, y0 + s, 1, -1], [x0 + s, y0 + s, -1, -1]]) { ctx.moveTo(ax + dx * c, ay); ctx.lineTo(ax, ay); ctx.lineTo(ax, ay + dy * c); }
    ctx.stroke(); ctx.setLineDash([]);
    // etiqueta con contorno para leerse sobre cielo claro u oscuro
    const t1 = p.cs || p.r || p.hex.toUpperCase();
    const t2 = `${p.alt >= 18000 ? 'FL' + String(Math.round(p.alt / 100)).padStart(3, '0') : V.fmt(p.alt) + ' ft'} · ${V.fmt(m.distM / 1000, 1)} km${est ? ' · pos. estimada' : ''}`;
    // del lado derecho del cuadro la etiqueta va a la izquierda de la retícula, para no salirse
    const izq = pr.x > W * 0.55, lx = izq ? x0 - 6 * k : x0 + s + 6 * k;
    ctx.textAlign = izq ? 'right' : 'left';
    ctx.font = `600 ${14 * k}px JBM, ui-monospace, monospace`; ctx.lineWidth = 3.5 * k; ctx.strokeStyle = 'rgba(0,0,0,.65)'; ctx.fillStyle = '#fff';
    ctx.strokeText(t1, lx, pr.y - 2 * k); ctx.fillText(t1, lx, pr.y - 2 * k);
    ctx.font = `500 ${12 * k}px JBM, ui-monospace, monospace`;
    ctx.strokeText(t2, lx, pr.y + 14 * k); ctx.fillText(t2, lx, pr.y + 14 * k);
    ctx.textAlign = 'left';
    ctx.globalAlpha = 1;
  }
  // flechas en el borde hacia los que quedan fuera del cuadro
  for (const { p, m } of fuera) {
    const a = G.flechaBorde(m.az, m.el, cam) * Math.PI / 180, cx = W / 2, cy = H / 2;
    const sx = Math.sin(a), sy = -Math.cos(a), t = Math.min((W / 2 - 22 * k) / Math.abs(sx || 1e-6), (H / 2 - 60 * k) / Math.abs(sy || 1e-6));
    const x = cx + sx * t, y = cy + sy * t;
    ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.fillStyle = p.hex === sel ? '#FFD24A' : 'rgba(255,255,255,.85)';
    ctx.beginPath(); ctx.moveTo(0, -10 * k); ctx.lineTo(7 * k, 6 * k); ctx.lineTo(-7 * k, 6 * k); ctx.closePath(); ctx.fill(); ctx.restore();
    if (p.hex === sel) { ctx.font = `600 ${12 * k}px JBM, ui-monospace, monospace`; ctx.fillStyle = '#FFD24A'; ctx.textAlign = x > W / 2 ? 'right' : 'left'; ctx.fillText(p.cs || p.hex.toUpperCase(), x + (x > W / 2 ? -14 : 14) * k, y + 4 * k); ctx.textAlign = 'left'; }
  }
  const r = $('#viRumbo', el); const txt = `${String(Math.round(cam.rumbo)).padStart(3, '0')}° · ${Math.round(cam.pitch)}° arriba`;
  if (r && r.textContent !== txt) r.textContent = txt;
  if (ts - pillT > 1000) pill();
}
let pillT = 0;
function pill() {
  pillT = performance.now(); const pl = $('#viPill', el); if (!pl) return;
  const o = V.obs(), cam = modo === 'camara' ? 'Cámara' : modo === 'domo' ? 'Domo de cielo' : '';
  const br = modo === 'inicio' ? '' : conBrujula() ? 'brújula' : 'rumbo a mano';
  const t = [cam, br].filter(Boolean).join(' · ');
  const ob = $('#viObs', el); if (ob) ob.hidden = !(o.falta && modo !== 'inicio');
  if (pl.textContent !== t) pl.textContent = t;
  const aj = $('[data-vaj]', el); if (aj) { const v = Math.round(ajuste()); const tx = `Rumbo ${v > 0 ? '+' : v < 0 ? '−' : '±'}${Math.abs(v)}°`; if (aj.textContent !== tx) aj.textContent = tx; aj.hidden = !conBrujula(); }
}
function marcaZoom() { for (const b of el.querySelectorAll('[data-vz]')) b.classList.toggle('on', +b.dataset.vz === zoom()); }

// ---------- gestos: deslizar de lado ajusta el rumbo (±30°) con brújula, o mueve la vista sin ella ----------
function gestos() {
  let g = null;
  cv.addEventListener('pointerdown', (e) => { g = { x: e.clientX, y: e.clientY, aj: ajuste(), m: { ...manual }, mov: false }; try { cv.setPointerCapture(e.pointerId); } catch {} });
  cv.addEventListener('pointermove', (e) => {
    if (!g) return; const dx = e.clientX - g.x, dy = e.clientY - g.y; if (Math.hypot(dx, dy) > 6) g.mov = true; if (!g.mov) return;
    const cam = camaraActual(), gpp = cam.fovH / cv.getBoundingClientRect().width;
    if (conBrujula()) { P().arAjuste = Math.max(-30, Math.min(30, g.aj - dx * gpp)); }
    else { manual.rumbo = G.n360(g.m.rumbo - dx * gpp); manual.pitch = Math.max(-10, Math.min(90, g.m.pitch + dy * gpp)); }
  });
  const fin = (e) => {
    if (!g) return; const mov = g.mov; g = null;
    if (mov) { V.guarda(); pill(); return; }
    // toque: elige el avión más cercano al dedo
    const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    let best = null, bd = 44 * 44; for (const o of objetivos) { const d = (o.x - x) ** 2 + (o.y - y) ** 2; if (d < bd) { bd = d; best = o; } }
    if (best) V.elige(best.hex);
  };
  cv.addEventListener('pointerup', fin); cv.addEventListener('pointercancel', () => { g = null; });
}
function clic(e) {
  const t = e.target;
  if (t.closest('[data-vx]')) return cerrar();
  if (t.closest('[data-vstart]')) return arranca(true);
  if (t.closest('[data-vdomo]')) return arranca(false);
  if (t.closest('[data-vloc]')) { V.ubicacion(); setTimeout(() => { if (modo === 'inicio') pantallaInicio(); pill(); }, 1500); return; }
  const z = t.closest('[data-vz]'); if (z) { P().arZoom = +z.dataset.vz; V.guarda(); marcaZoom(); return; }
  if (t.closest('[data-vaj]')) { P().arAjuste = 0; V.guarda(); pill(); return; }
  const tb = t.closest('[data-vt]'); if (tb) { tab = tb.dataset.vt; for (const b of el.querySelectorAll('[data-vt]')) b.classList.toggle('on', b === tb); $('#viCielo', el).hidden = tab !== 'cielo'; $('#viWeb', el).hidden = tab !== 'webcams'; if (tab === 'webcams') webcams(); else { clearInterval(webT); tam(); } return; }
  webClic(e);
}

// ---------- webcams: tu llave de Windy (solo en este teléfono) y cámaras propias ----------
// La geometría de cada cámara (rumbo y campo de visión) la pones tú; Windy no la da. Se guarda en IndexedDB.
const WINDY = 'https://api.windy.com/webcams/api/v3';
let camaras = null, webT = 0, intentos = {};
const llave = () => { try { return localStorage.getItem('cabina-windy') || ''; } catch { return ''; } };
async function cargaCamaras() { if (camaras) return camaras; try { camaras = (await V.idb().get('camaras')) || []; } catch { camaras = []; } return camaras; }
async function guardaCamaras() { try { await V.idb().set('camaras', camaras); } catch { } }
async function windy(path) {
  const r = await fetch(WINDY + path, { headers: { 'x-windy-api-key': llave() } });
  if (r.status === 401 || r.status === 403) throw Object.assign(new Error('llave'), { k: 'llave' });
  if (r.status === 429) throw Object.assign(new Error('limite'), { k: 'limite' });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.json();
}
async function buscaWindy() {
  const o = V.obs(), box = $('#viBusca', el); if (!box) return; box.innerHTML = '<p class="muted">Buscando cámaras cerca…</p>';
  try {
    const d = await windy(`/webcams?nearby=${o.la.toFixed(4)},${o.lo.toFixed(4)},50&limit=20&include=location,images`);
    const ls = (d.webcams || []).filter((w) => w.location);
    box.innerHTML = ls.length ? `<div class="group">${ls.map((w) => `<button class="item" data-vadd="${esc(String(w.webcamId))}"><span class="t"><b>${esc(w.title || 'Cámara')}</b><small>${esc(w.location.city || '')} · ${C.fmt(G.mirada({ la: o.la, lo: o.lo }, { la: w.location.latitude, lo: w.location.longitude }).distM / 1000, 1)} km</small></span><svg><use href="#i-plus"/></svg></button>`).join('')}</div>` : '<p class="muted">Windy no tiene cámaras públicas a 50 km de tu punto.</p>';
    buscaWindy.ls = ls;
  } catch (e) { box.innerHTML = `<p class="muted">${e.k === 'llave' ? 'Windy rechazó la llave. Revísala en Ajustes.' : e.k === 'limite' ? 'Windy pide esperar un poco (límite de consultas). Intenta en unos minutos.' : 'No se pudo consultar Windy.'}</p>`; }
}
// la imagen de Windy trae un permiso temporal; si caduca se pide una sola vez de nuevo, con espera creciente
async function refrescaImagen(c) {
  const n = intentos[c.id] || 0; if (n >= 1 || !llave() || !c.windyId) return;
  intentos[c.id] = n + 1;
  await new Promise((r) => setTimeout(r, 1500));
  try { const d = await windy(`/webcams/${c.windyId}?include=images`); const im = d.images?.current?.preview || d.images?.current?.thumbnail || d.images?.current?.icon; if (im) { c.img = im; await guardaCamaras(); webcams(); } } catch { }
}
async function webcams() {
  const box = $('#viWeb', el); await cargaCamaras(); if (!box || !el) return;
  const o = V.obs(), planes = [...V.planes().values()].filter((p) => p.alt !== 'g' && p.gs > 40);
  const tarjeta = (c) => {
    const lista = c.az == null ? [] : planes.map((p) => ({ p, r: G.predicePaso({ la: c.la, lo: c.lo, hM: c.hM || 0, az: c.az, fovH: c.fovH || 60, fovV: c.fovV || 35, el: c.el ?? 8, elMin: 1 }, { la: p.lat, lo: p.lon, altFt: p.altg ?? p.alt, gs: p.gs, trk: p.trk, vs: p.vs }) })).filter((x) => x.r).sort((a, b) => a.r.alCentro - b.r.alCentro).slice(0, 5);
    const sMin = (s) => s < 60 ? `${Math.round(s)} s` : `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
    return `<div class="card vi-cam">
      ${c.img ? `<img src="${esc(c.img)}" alt="${esc(c.nombre)}" referrerpolicy="no-referrer" data-cimg="${esc(c.id)}" loading="lazy">` : ''}
      <div class="vi-cam-h"><b>${esc(c.nombre)}</b><small>${c.src === 'windy' ? 'Windy' : 'Tu cámara'} · ${C.fmt(G.mirada({ la: o.la, lo: o.lo }, { la: c.la, lo: c.lo }).distM / 1000, 1)} km de ti</small></div>
      <div class="vi-geo">
       <label>Mira al<input class="inp mono" type="number" min="0" max="359" data-cg="az" data-cid="${esc(c.id)}" value="${c.az ?? ''}" placeholder="—"><small>°</small></label>
       <label>Ancho<input class="inp mono" type="number" min="10" max="150" data-cg="fovH" data-cid="${esc(c.id)}" value="${c.fovH ?? 60}"><small>°</small></label>
       <label>Alto<input class="inp mono" type="number" min="5" max="120" data-cg="fovV" data-cid="${esc(c.id)}" value="${c.fovV ?? 35}"><small>°</small></label>
       <label>Inclina<input class="inp mono" type="number" min="-10" max="80" data-cg="el" data-cid="${esc(c.id)}" value="${c.el ?? 8}"><small>°</small></label>
      </div>
      ${c.az == null ? '<p class="muted">Pon hacia dónde mira la cámara (0 = norte, 90 = este) para predecir qué avión va a cruzar.</p>'
        : lista.length ? `<div class="vi-pred">${lista.map(({ p, r }) => `<div><b class="mono">${esc(p.cs || p.hex.toUpperCase())}</b><span>${r.entra === 0 ? (r.alCentro === 0 ? 'En el centro ahora' : 'En cuadro ahora · al centro en ' + sMin(r.alCentro)) : 'Entra en ' + sMin(r.entra) + ' · al centro en ' + sMin(r.alCentro)} · ${r.dura >= 180 ? '3 min o más' : Math.round(r.dura) + ' s'} en el lente · ${Math.round(r.el)}° arriba</span></div>`).join('')}</div>`
        : '<p class="muted">Ningún avión cruza este encuadre en los próximos 3 minutos.</p>'}
      <button class="link" data-cdel="${esc(c.id)}">Quitar</button>
     </div>`;
  };
  box.innerHTML = `
   ${camaras.length ? camaras.map(tarjeta).join('') : '<div class="card"><p class="muted">Aún no tienes cámaras. Agrega una de Windy o una tuya con sus coordenadas.</p></div>'}
   <h3 class="sec">Agregar</h3>
   ${llave() ? `<button class="btn gray" data-vbusca>Buscar cámaras de Windy cerca de ${esc(o.k)}</button><div id="viBusca"></div>` : '<div class="card"><p class="muted">Para buscar webcams públicas, pega tu llave de Windy Webcams en Ajustes. Se guarda solo en este teléfono.</p></div>'}
   <details class="acc"><summary>Cámara propia con coordenadas</summary><div class="wiki"><div class="vi-form">
    <label>Nombre<input class="inp" id="vcN" maxlength="40"></label>
    <label>Latitud<input class="inp mono" id="vcLa" type="number" step="0.0001"></label><label>Longitud<input class="inp mono" id="vcLo" type="number" step="0.0001"></label>
    <label>Altura (m sobre el mar)<input class="inp mono" id="vcH" type="number" value="2240"></label><label>Mira al (°)<input class="inp mono" id="vcAz" type="number" min="0" max="359"></label>
    <label>Imagen (https, opcional)<input class="inp" id="vcImg" type="url" placeholder="https://…"></label>
    <button class="btn" data-vpropia>Agregar</button></div></div></details>
   <p class="foot" style="margin-top:12px">Predicción con velocidad y rumbo actuales para los próximos 3 minutos. Webcams: Windy.com.</p>`;
  clearInterval(webT); webT = setInterval(() => { if (el && tab === 'webcams' && !document.hidden && !box.contains(document.activeElement)) webcams(); }, 5000);
  for (const im of box.querySelectorAll('img[data-cimg]')) im.addEventListener('error', () => { const c = camaras.find((x) => x.id === im.dataset.cimg); if (c) refrescaImagen(c); }, { once: true });
}
async function webClic(e) {
  const t = e.target;
  if (t.closest('[data-vbusca]')) return buscaWindy();
  const a = t.closest('[data-vadd]');
  if (a) { const w = (buscaWindy.ls || []).find((x) => String(x.webcamId) === a.dataset.vadd); if (!w) return; await cargaCamaras(); if (!camaras.some((c) => c.windyId === w.webcamId)) camaras.push({ id: 'w' + w.webcamId, windyId: w.webcamId, src: 'windy', nombre: w.title || 'Cámara', la: w.location.latitude, lo: w.location.longitude, hM: 2240, az: null, fovH: 60, fovV: 35, el: 8, img: w.images?.current?.preview || w.images?.current?.thumbnail || w.images?.current?.icon || '' }); await guardaCamaras(); return webcams(); }
  if (t.closest('[data-vpropia]')) {
    const v = (id) => $('#' + id, el)?.value?.trim(); const la = parseFloat(v('vcLa')), lo = parseFloat(v('vcLo'));
    if (!(Math.abs(la) <= 90 && Math.abs(lo) <= 180)) return C.toast('Faltan coordenadas', 'Pon latitud y longitud en grados decimales.', 'var(--red)');
    const img = v('vcImg'); const az = v('vcAz') === '' ? null : G.n360(parseFloat(v('vcAz')));
    await cargaCamaras(); camaras.push({ id: 'p' + Date.now().toString(36), src: 'propia', nombre: v('vcN') || 'Mi cámara', la, lo, hM: parseFloat(v('vcH')) || 0, az, fovH: 60, fovV: 35, el: 8, img: /^https:\/\//.test(img || '') ? img : '' });
    await guardaCamaras(); return webcams();
  }
  const d = t.closest('[data-cdel]'); if (d) { camaras = camaras.filter((c) => c.id !== d.dataset.cdel); await guardaCamaras(); return webcams(); }
}
document.addEventListener('change', async (e) => {
  const i = e.target.closest?.('[data-cg]'); if (!i || !el) return;
  const c = camaras?.find((x) => x.id === i.dataset.cid); if (!c) return;
  const v = parseFloat(i.value); c[i.dataset.cg] = i.value === '' ? (i.dataset.cg === 'az' ? null : c[i.dataset.cg]) : (i.dataset.cg === 'az' ? G.n360(v) : v);
  await guardaCamaras(); webcams();
});
window.Vista = { abrir, cerrar };
})();
