// Cabina: ATIS de los aeropuertos de México.
// México no publica su ATIS en texto, así que se arma con el METAR en vivo (aviationweather.gov)
// en el formato de un ATIS. Se marca siempre como generado y no oficial.
(() => {
'use strict';
const C = window.Cabina, $ = C.$, esc = C.esc;
const APT = (window.AEROP || []).filter((a) => a.t >= 2);
const FON = ['Alfa', 'Bravo', 'Charlie', 'Delta', 'Eco', 'Foxtrot', 'Golf', 'Hotel', 'India', 'Juliett', 'Kilo', 'Lima', 'Mike', 'November', 'Oscar', 'Papa', 'Quebec', 'Romeo', 'Sierra', 'Tango', 'Uniform', 'Victor', 'Whiskey', 'X-ray', 'Yankee', 'Zulu'];
const FON_EN = FON.map((x) => x === 'Alfa' ? 'Alpha' : x === 'Eco' ? 'Echo' : x);
const DIG = { es: ['cero', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve'], en: ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'niner'] };
const spell = (s, l) => String(s).split('').map((c) => /\d/.test(c) ? DIG[l][+c] : c === '.' ? (l === 'es' ? 'punto' : 'decimal') : c).join(' ');
const SIDE = { L: ['izquierda', 'left'], R: ['derecha', 'right'], C: ['centro', 'center'] };
const rwySay = (r, l) => { const m = String(r).match(/^(\d{1,2})([LRC]?)$/); if (!m) return r; return spell(m[1].padStart(2, '0'), l) + (m[2] ? ' ' + SIDE[m[2]][l === 'es' ? 0 : 1] : ''); };
const fmt = (n) => Number(n).toLocaleString('es-MX');
const fmtEn = (n) => Number(n).toLocaleString('en-US');

const state = { data: {}, t: 0, loading: false, q: '', fav: C.store.get('atisfav', ['MMMX', 'MMSM', 'MMTO']), lang: C.store.get('atislang', 'es') };
const saveFav = () => C.store.set('atisfav', state.fav);
// último METAR bueno de cada aeropuerto: se pinta al instante y se actualiza detrás
state.done = new Set();
(() => { const c = C.store.get('atiscache', {}); const lim = Date.now() / 1000 - 36 * 3600; for (const [id, m] of Object.entries(c || {})) if (m && m.rawOb && (m.obsTime || 0) > lim) state.data[id] = m; })();
function saveCache() { const o = {}; for (const [id, m] of Object.entries(state.data)) o[id] = { icaoId: id, obsTime: m.obsTime, rawOb: m.rawOb, taf: m.taf }; C.store.set('atiscache', o); }
const ago = (t) => { const min = Math.round((Date.now() / 1000 - t) / 60); return min < 60 ? `hace ${min} min` : `hace ${Math.round(min / 60)} h`; };

async function load(force) {
  if (state.loading) return;
  if (!force && Date.now() - state.t < 5 * 60e3 && Object.keys(state.data).length) return;
  state.loading = true;
  const order = [...state.fav, ...APT.filter((a) => a.t === 3).map((a) => a.i), ...APT.filter((a) => a.t === 2).map((a) => a.i)];
  const ids = [...new Set(order)].filter((i) => /^[A-Z]{4}$/.test(i));
  const chunks = []; for (let i = 0; i < ids.length; i += 12) chunks.push(ids.slice(i, i + 12));
  let pending = chunks.length;
  const run = async (ch) => {
    try {
      const j = await C.api({ a: 'wx', ids: ch.join(',') });
      for (const m of Array.isArray(j.metar) ? j.metar : []) {
        const id = m.icaoId; if (!id) continue;
        const prev = state.data[id];
        if (!prev || (m.obsTime || 0) > (prev.obsTime || 0)) state.data[id] = m;
      }
      for (const t of Array.isArray(j.taf) ? j.taf : []) if (t.icaoId && state.data[t.icaoId]) state.data[t.icaoId].taf = t.rawTAF;
      for (const id of ch) state.done.add(id);
    } catch { for (const id of ch) if (state.data[id]) state.done.add(id); }
    pending--; if (cur && cur.startsWith('atis')) paint();
  };
  // dos a la vez para no saturar
  const q = chunks.slice();
  await Promise.all([0, 1].map(async () => { while (q.length) await run(q.shift()); }));
  state.loading = false; state.t = Date.now(); saveCache(); if (cur && cur.startsWith('atis')) paint();
}

function bestRunway(a, m) {
  const ws = a.w || [];
  if (!ws.length) return null;
  if (m.wdir === 'VRB' || m.wdir == null || (m.wspd || 0) < 3) return { calm: true };
  let best = null;
  for (const w of ws) for (const e of [0, 1]) {
    const h = C.apt.hdg(a, w, e); if (h == null || !w[e]) continue;
    const d = (m.wdir - h) * Math.PI / 180;
    const head = m.wspd * Math.cos(d);
    if (!best || head > best.head + 0.5 || (Math.abs(head - best.head) <= 0.5 && (w[2] || 0) > best.len)) best = { rw: w[e], head, cross: Math.abs(m.wspd * Math.sin(d)), len: w[2] || 0 };
  }
  return best;
}
function letterOf(met) {
  const t = met.obsTime ? new Date(met.obsTime * 1000) : new Date();
  return (t.getUTCDate() * 24 + t.getUTCHours()) % 26;
}
const CL = { FEW: ['pocas nubes', 'few'], SCT: ['nubes dispersas', 'scattered'], BKN: ['nubes fragmentadas', 'broken'], OVC: ['cielo cubierto', 'overcast'], VV: ['visibilidad vertical', 'vertical visibility'] };
const WXEN = { RA: 'rain', DZ: 'drizzle', SN: 'snow', GR: 'hail', GS: 'small hail', BR: 'mist', FG: 'fog', HZ: 'haze', FU: 'smoke', DU: 'dust', SA: 'sand', VA: 'volcanic ash', SQ: 'squalls', TS: 'thunderstorm', SH: 'showers', FZ: 'freezing', MI: 'shallow', BC: 'patches', DR: 'drifting', BL: 'blowing', PR: 'partial', UP: 'unknown precipitation' };
function wxEn(raw) {
  const out = [];
  for (const tk of raw.split(' ')) {
    const w = tk.match(/^(\+|-|VC)?((?:MI|BC|PR|DR|BL|SH|TS|FZ)?)((?:DZ|RA|SN|SG|IC|PL|GR|GS|UP|BR|FG|FU|VA|DU|SA|HZ|PY|PO|SQ|FC|SS|DS)*)$/);
    if (!w || !(w[2] || w[3])) continue;
    let s = [w[2], ...(w[3].match(/../g) || [])].filter(Boolean).map((c) => WXEN[c] || c).join(' ');
    if (w[1] === '-') s = 'light ' + s; if (w[1] === '+') s = 'heavy ' + s; if (w[1] === 'VC') s += ' in the vicinity';
    out.push(s);
  }
  return out;
}
// Arma el ATIS: lista de partes con texto para leer y texto para decir
function build(a, met, l) {
  const m = window.Escuela.parseMetar(met.rawOb);
  const L = letterOf(met), es = l === 'es';
  const fon = es ? FON[L] : FON_EN[L];
  const z = m.time ? m.time.slice(2, 6) : '';
  const P = [];
  const add = (txt, say) => P.push({ txt, say: say || txt });
  const nombre = es ? C.apt.nombre(a) : (a.n || a.i);
  add(es ? `${nombre}, información ${fon}` : `${nombre}, information ${fon}`);
  if (z) add(es ? `Observación de las ${z} Zulú` : `Time ${z} Zulu`, es ? `Observación de las ${spell(z, 'es')} zulú` : `Time ${spell(z, 'en')} zulu`);
  const br = bestRunway(a, m);
  if (br && br.calm) add(es ? 'Viento en calma: la torre asigna la pista' : 'Wind calm, runway as assigned by tower');
  else if (br) add(es ? `Pista en uso ${br.rw}` : `Runway in use ${br.rw}`, es ? `Pista en uso ${rwySay(br.rw, 'es')}` : `Runway in use ${rwySay(br.rw, 'en')}`);
  if (m.wspd === 0) add(es ? 'Viento en calma' : 'Wind calm');
  else if (m.wdir === 'VRB') add(es ? `Viento variable de ${m.wspd} nudos` : `Wind variable at ${m.wspd}`, es ? `Viento variable de ${m.wspd} nudos` : `Wind variable at ${spell(m.wspd, 'en')}`);
  else if (m.wspd != null) {
    const d = String(m.wdir).padStart(3, '0');
    add(es ? `Viento ${d} grados ${m.wspd} nudos${m.wgst ? `, ráfagas de ${m.wgst}` : ''}${m.wvar ? `, variable entre ${m.wvar[0]} y ${m.wvar[1]}` : ''}` : `Wind ${d} at ${m.wspd}${m.wgst ? ` gusts ${m.wgst}` : ''}${m.wvar ? `, variable between ${String(m.wvar[0]).padStart(3, '0')} and ${String(m.wvar[1]).padStart(3, '0')}` : ''}`,
      es ? `Viento ${spell(d, 'es')} grados, ${m.wspd} nudos${m.wgst ? `, ráfagas de ${m.wgst}` : ''}` : `Wind ${spell(d, 'en')} at ${spell(m.wspd, 'en')}${m.wgst ? ` gusts ${spell(m.wgst, 'en')}` : ''}`);
  }
  if (m.cavok) add('CAVOK', es ? 'cavok' : 'cav ok');
  else if (m.visM != null) add(m.visM >= 9999 ? (es ? 'Visibilidad 10 kilómetros o más' : 'Visibility 10 kilometers or more') : (es ? `Visibilidad ${fmt(m.visM)} metros` : `Visibility ${fmtEn(m.visM)} meters`));
  else if (m.vis != null) add(es ? `Visibilidad ${m.visPlus ? 'más de ' : ''}${fmt(m.vis)} millas` : `Visibility ${m.visPlus ? 'more than ' : ''}${m.vis} miles`);
  const wx = es ? m.wx : wxEn(m.raw);
  if (wx.length) add(wx.join(', '));
  if (!m.cavok) {
    if (m.clouds.length) add(m.clouds.map((c) => `${CL[c.c] ? CL[c.c][es ? 0 : 1] : c.c}${c.b != null ? (es ? ` a ${fmt(c.b)} pies` : ` ${fmtEn(c.b)}`) : ''}${c.t === 'CB' ? (es ? ', cumulonimbos' : ' cumulonimbus') : c.t === 'TCU' ? (es ? ', cúmulos de gran desarrollo' : ' towering cumulus') : ''}`).join(es ? '; ' : ', ').replace(/^./, (x) => x.toUpperCase()));
    else if (m.clear) add(es ? 'Cielo despejado' : 'Sky clear');
  }
  if (m.temp != null) add(es ? `Temperatura ${m.temp}, punto de rocío ${m.dew ?? '—'}` : `Temperature ${m.temp}, dew point ${m.dew ?? 'missing'}`, es ? `Temperatura ${m.temp < 0 ? 'menos ' : ''}${Math.abs(m.temp)}, punto de rocío ${m.dew != null ? (m.dew < 0 ? 'menos ' : '') + Math.abs(m.dew) : 'sin dato'}` : `Temperature ${m.temp < 0 ? 'minus ' : ''}${spell(Math.abs(m.temp), 'en')}, dew point ${m.dew != null ? (m.dew < 0 ? 'minus ' : '') + spell(Math.abs(m.dew), 'en') : 'missing'}`);
  if (m.inhg) {
    const alt = m.inhg.toFixed(2);
    add(es ? `Altímetro ${alt}${m.hpa ? ` (QNH ${m.hpa})` : ''}` : `Altimeter ${alt.replace('.', '')}`, es ? `Altímetro ${spell(alt.replace('.', ''), 'es')}` : `Altimeter ${spell(alt.replace('.', ''), 'en')}`);
  }
  add(es ? `Avise al contacto inicial que tiene la información ${fon}` : `Advise on initial contact you have information ${fon}`);
  return { parts: P, letter: FON[L][0] === 'X' ? 'X' : FON[L][0], fon, m, br };
}

// ---------- voz ----------
let speaking = null;
function voiceFor(l) {
  const vs = speechSynthesis.getVoices();
  const pref = l === 'es' ? ['es-MX', 'es-US', 'es-419', 'es-ES', 'es'] : ['en-US', 'en-GB', 'en'];
  for (const p of pref) { const v = vs.find((x) => x.lang && x.lang.replace('_', '-').startsWith(p)); if (v) return v; }
  return null;
}
function speak(a, l, btn) {
  if (!('speechSynthesis' in window)) { C.modal && C.modal('<p>Este navegador no puede leer en voz alta.</p>'); return; }
  if (speaking) { speechSynthesis.cancel(); const was = speaking; speaking = null; paintSpeak(); if (was === a.i + l) return; }
  const met = state.data[a.i]; if (!met) return;
  const b = build(a, met, l);
  const u = new SpeechSynthesisUtterance(b.parts.map((p) => p.say).join('. ') + '.');
  u.lang = l === 'es' ? 'es-MX' : 'en-US'; const v = voiceFor(l); if (v) u.voice = v; u.rate = l === 'es' ? 0.98 : 0.95;
  u.onend = u.onerror = () => { speaking = null; paintSpeak(); };
  speaking = a.i + l; paintSpeak(); speechSynthesis.speak(u);
}
function paintSpeak() { for (const b of document.querySelectorAll('[data-say]')) { const on = speaking === b.dataset.say; b.classList.toggle('on', on); b.querySelector('span').textContent = on ? 'Detener' : b.dataset.lbl; } }

// ---------- vistas ----------
let cur = '';
const catTxt = { VFR: 'Visual', MVFR: 'Visual marginal', IFR: 'Instrumentos', LIFR: 'Instrumentos bajo' };
function windShort(m) { if (m.wspd === 0) return 'Calma'; if (m.wdir === 'VRB') return `VRB ${m.wspd} kt`; return m.wspd != null ? `${String(m.wdir).padStart(3, '0')}° ${m.wspd}${m.wgst ? 'G' + m.wgst : ''} kt` : '—'; }
function row(a) {
  const met = state.data[a.i];
  const fav = state.fav.includes(a.i);
  const dk = distTo(a);
  const dTxt = dk != null ? ` · ${fmt(Math.round(dk))} km` : '';
  if (!met) { const wait = !state.done.has(a.i); return `<button class="item atr${wait ? ' wait' : ''}" data-open="${a.i}"><span class="ltr off">${wait ? '<i class="sk"></i>' : '–'}</span><span class="t"><b>${esc(shortN(a))}</b><small>${esc(a.i)}${a.a ? ' · ' + esc(a.a) : ''}${dTxt} · ${wait ? 'cargando…' : 'sin METAR reciente'}</small></span>${wait ? '<span class="r"><i class="skb"></i></span>' : ''}<svg class="ch"><use href="#i-chev"/></svg></button>`; }
  const old = met.obsTime && Date.now() / 1000 - met.obsTime > 90 * 60;
  const upd = !state.done.has(a.i) && state.loading;
  const b = build(a, met, 'es');
  return `<button class="item atr" data-open="${a.i}"><span class="ltr ${b.m.cat}">${b.letter}</span><span class="t"><b>${esc(shortN(a))}${fav ? '<i class="fv"></i>' : ''}</b><small><span class="b6">${esc(a.i)}</span> · ${esc(windShort(b.m))}${b.br && b.br.rw ? ' · pista ' + esc(b.br.rw) : ''}${b.m.temp != null ? ' · ' + b.m.temp + '°' : ''}${dTxt}${old ? ' · ' + ago(met.obsTime) : ''}${upd ? ' · actualizando' : ''}</small></span><span class="r"><span class="cat ${b.m.cat}">${b.m.cat}</span></span><svg class="ch"><use href="#i-chev"/></svg></button>`;
}
function shortN(a) {
  const c = C.apt.ciudad(a), n = C.apt.nombre(a);
  const s = n.replace(/^Aeropuerto( Internacional)?( de( la)?)? ?/i, '').trim();
  const c1 = c ? String(c).split(',')[0].trim() : '';
  if (c1 && !dupCity(c1)) return c1;
  const s2 = c1 && norm1(s).startsWith(norm1(c1)) ? s.slice(c1.length).trim() : s;
  if (s2 && s2.length <= 30) return s2;
  if (c1) return c1;
  return s || n;
}
let DUP = null;
function dupCity(c) {
  if (!DUP) { DUP = {}; for (const a of APT) { const k = norm1(String(C.apt.ciudad(a) || '').split(',')[0]); if (k) DUP[k] = (DUP[k] || 0) + 1; } }
  return (DUP[norm1(String(c).split(',')[0])] || 0) > 1;
}
function norm1(s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
function distTo(a) { const r = C.refPoint && C.refPoint(); if (!r || a.la == null) return null; return C.distNm(r.lat, r.lng, a.la, a.lo) * 1.852; }
function list() {
  const q = state.q.trim().toUpperCase();
  const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase();
  const match = (a) => !q || a.i.includes(q) || (a.a || '').includes(q) || norm(C.apt.nombre(a) + ' ' + C.apt.ciudad(a)).includes(norm(q));
  const ref = C.refPoint && C.refPoint();
  const byDist = !!ref;
  const favs = state.fav.map((i) => APT.find((a) => a.i === i) || C.apt.by(i)).filter(Boolean).filter(match);
  const rest = APT.filter((a) => !state.fav.includes(a.i)).filter(match)
    .sort(byDist ? (x, y) => (distTo(x) ?? 1e9) - (distTo(y) ?? 1e9) : (x, y) => shortN(x).localeCompare(shortN(y), 'es') || x.i.localeCompare(y.i));
  const n = Object.keys(state.data).length;
  return `<div class="pagehead"><h1>ATIS</h1><button class="link" data-reload>${state.loading ? 'Cargando…' : 'Actualizar'}</button></div>
  <p class="lead">El clima de cada aeropuerto leído como ATIS. ${n ? `${n} aeropuertos con reporte ahora.` : ''}</p>
  <label class="search inset"><svg><use href="#i-search"/></svg><input id="atq" type="search" placeholder="Aeropuerto, ciudad o código" value="${esc(state.q)}" autocomplete="off"></label>
  ${favs.length ? `<div class="gt">Favoritos</div><div class="group">${favs.map(row).join('')}</div>` : ''}
  <div class="gt">${q ? 'Resultados' : 'Todos'}<span class="ord">${byDist ? `<svg><use href="#i-loc"/></svg>Más cerca de ${esc(ref.k)} primero` : 'De la A a la Z'}</span></div>
  <div class="group">${rest.map(row).join('') || '<div class="item"><span class="t"><small>Nada coincide.</small></span></div>'}</div>
  <p class="foot">México no publica su ATIS en texto. Cabina lo arma con el METAR de aviationweather.gov: la letra cambia cada hora y la pista se elige por el viento. No es el ATIS oficial; para volar, escucha la frecuencia del aeropuerto.</p>`;
}
function detail(a) {
  const met = state.data[a.i];
  const fav = state.fav.includes(a.i);
  const fr = (a.f || []).filter((f) => /ATIS/.test(f[0]));
  const twr = (a.f || []).filter((f) => /TWR/.test(f[0]));
  let body;
  if (!met) body = !state.done.has(a.i) ? `<div class="atis-card skc"><div class="atis-top"><div class="ltrbig sk"></div><div class="atis-meta"><i class="skl" style="width:60px"></i><i class="skl" style="width:150px"></i><i class="skl" style="width:110px"></i></div></div><i class="skl"></i><i class="skl"></i><i class="skl" style="width:70%"></i><p class="muted" style="margin-top:12px">Cargando el reporte…</p></div>` : `<div class="card"><p class="muted">Este aeropuerto no tiene METAR reciente, así que no hay ATIS que armar.</p></div>`;
  else {
    const es = build(a, met, 'es'), en = build(a, met, 'en');
    const l = state.lang;
    const b = l === 'es' ? es : en;
    body = `<div class="atis-card">
      <div class="atis-top"><div class="ltrbig ${es.m.cat}"><small>${l === 'es' ? 'Información' : 'Information'}</small><b>${es.letter}</b><em>${l === 'es' ? es.fon : en.fon}</em></div>
       <div class="atis-meta"><span class="cat ${es.m.cat}">${es.m.cat}</span><b>${catTxt[es.m.cat]}</b><small>${met.obsTime ? 'METAR de las ' + new Date(met.obsTime * 1000).toLocaleTimeString('es-MX', { hour: 'numeric', minute: '2-digit' }) : ''}</small>${fr.length ? `<small>ATIS ${esc(fr[0][2])} MHz</small>` : ''}</div></div>
      <div class="seg" role="tablist"><button data-lang="es" class="${l === 'es' ? 'on' : ''}">Español</button><button data-lang="en" class="${l === 'en' ? 'on' : ''}">English</button></div>
      <ol class="atis-txt">${b.parts.map((p) => `<li>${esc(p.txt)}</li>`).join('')}</ol>
      <div class="acts a2"><button data-say="${a.i}es" data-lbl="Escuchar en español"><svg><use href="#i-play"/></svg><span>Escuchar en español</span></button><button data-say="${a.i}en" data-lbl="Listen in English"><svg><use href="#i-play"/></svg><span>Listen in English</span></button></div>
      <div class="gen">Generado a partir del METAR. No es el ATIS oficial.</div>
    </div>
    <h3 class="sec">METAR</h3><div class="card"><code class="raw">${esc(met.rawOb)}</code></div>
    ${met.taf ? `<h3 class="sec">Pronóstico (TAF)</h3><div class="card"><code class="raw">${esc(met.taf)}</code></div>` : ''}
    ${es.br && es.br.rw ? `<h3 class="sec">Por qué esa pista</h3><div class="card"><p class="muted">Es la que tiene más viento de frente: ${Math.round(es.br.head)} kt de frente y ${Math.round(es.br.cross)} kt cruzado. La torre puede usar otra por ruido, obras o tránsito.</p></div>` : ''}`;
  }
  return `<div class="pagehead back"><button class="link" data-back><svg><use href="#i-back"/></svg>ATIS</button><button class="link" data-fav="${a.i}">${fav ? 'Quitar de favoritos' : 'Agregar a favoritos'}</button></div>
  <h1 class="bigt">${esc(C.apt.nombre(a))}</h1><p class="lead"><span class="b6">${esc(a.i)}${a.a ? ' · ' + esc(a.a) : ''}</span> · ${esc(C.apt.ciudad(a))}</p>
  ${C.radioCard ? C.radioCard(a.i) : ''}
  ${body}
  ${window.Cielo ? window.Cielo.notamHtml(a.i) : ''}
  ${C.radioCard ? '' : (twr.length || fr.length ? `<h3 class="sec">Frecuencias</h3><div class="group">${[...fr, ...twr].map((f) => `<div class="item"><span class="t"><b>${/ATIS/.test(f[0]) ? 'ATIS' : 'Torre'}</b><small>${esc(f[1])}</small></span><span class="r b6">${esc(f[2])}</span></div>`).join('')}</div>` : '')}
  <button class="btn gray" data-map="${a.i}" style="margin-top:18px">Ver en el radar</button>
  <p class="foot">Hecho con el METAR de aviationweather.gov (NOAA) y las pistas de OurAirports. Solo para estudiar y practicar fraseología.</p>`;
}
function paint() {
  const box = $('#atis'); if (!box) return;
  const code = cur.startsWith('atis-') ? cur.slice(5).toUpperCase() : '';
  if (code) {
    const a = APT.find((x) => x.i === code) || C.apt.by(code);
    if (!a) { location.hash = '#atis'; return; }
    box.innerHTML = detail(a); paintSpeak();
  } else {
    const ae = document.activeElement, focus = ae && ae.id === 'atq', pos = focus ? ae.selectionStart : 0;
    box.innerHTML = list();
    if (focus) { const i = $('#atq'); i.focus(); try { i.setSelectionRange(pos, pos); } catch {} }
  }
}
function show(h) {
  const was = cur; cur = h;
  if (was !== h) $('#v-atis').scrollTop = 0;
  paint(); load();
}
document.addEventListener('click', (e) => {
  if (!cur.startsWith('atis') || !e.target.closest('#atis')) return;
  const o = e.target.closest('[data-open]'); if (o) { location.hash = '#atis-' + o.dataset.open; return; }
  if (e.target.closest('[data-back]')) { if (speaking) { speechSynthesis.cancel(); speaking = null; } location.hash = '#atis'; return; }
  if (e.target.closest('[data-reload]')) { load(true); paint(); return; }
  const f = e.target.closest('[data-fav]'); if (f) { const i = f.dataset.fav; state.fav = state.fav.includes(i) ? state.fav.filter((x) => x !== i) : [i, ...state.fav]; saveFav(); paint(); return; }
  const lg = e.target.closest('[data-lang]'); if (lg) { state.lang = lg.dataset.lang; C.store.set('atislang', state.lang); paint(); return; }
  const s = e.target.closest('[data-say]'); if (s) { const id = s.dataset.say.slice(0, 4), a = APT.find((x) => x.i === id) || C.apt.by(id); if (a) speak(a, s.dataset.say.slice(4), s); return; }
  const m = e.target.closest('[data-map]'); if (m) { location.hash = '#radar'; setTimeout(() => C.openApt && C.openApt(m.dataset.map, true), 120); }
});
document.addEventListener('input', (e) => { if (e.target.id === 'atq') { state.q = e.target.value; paint(); } });
if ('speechSynthesis' in window) speechSynthesis.onvoiceschanged = () => {};
window.Atis = { show, build, data: state.data, letterOf };
})();
