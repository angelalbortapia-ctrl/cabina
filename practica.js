// Cabina · práctica de piloto: decisión Go/No-Go con el METAR real y colación de autorizaciones por toques.
// Solo para estudio. No sustituye la instrucción de un instructor certificado ni la información oficial.
(() => {
const N = window.Nucleo, C = window.Cabina;
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const box = () => $('#esc');
const store = { get: (k, d) => { try { return JSON.parse(localStorage.getItem('cabina-' + k)) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem('cabina-' + k, JSON.stringify(v)); } catch {} } };
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const AVISO = '<p class="src">Solo para estudio. Las decisiones reales dependen de tu instructor, del manual de tu avión y de la información oficial.</p>';
// confianza antes de ver la respuesta: un error con «Seguro» va al banco de errores
const confHtml = (sel) => `<div class="seg" role="group" aria-label="Qué tan seguro estás">${[['seguro', 'Seguro'], ['dudo', 'Lo dudo'], ['adivino', 'Adivino']].map(([k, t]) => `<button data-pact="conf" data-k="${k}" class="${sel === k ? 'on' : ''}">${t}</button>`).join('')}</div>`;
function banco(item) { const b = store.get('practica-err', []); if (!b.some((x) => x.id === item.id)) { b.unshift(item); store.set('practica-err', b.slice(0, 60)); } }
function stats(k, ok, conf) { const dk = new Date().toLocaleDateString('en-CA', { timeZone: N.TZ }); const ds = store.get('practica-dias', []); if (!ds.includes(dk)) { ds.push(dk); store.set('practica-dias', ds.slice(-400)); } const s = store.get('practica-st', {}); const x = s[k] || (s[k] = { n: 0, ok: 0, seguroMal: 0 }); x.n++; if (ok) x.ok++; if (!ok && conf === 'seguro') x.seguroMal++; store.set('practica-st', s); }

// ---------- Go/No-Go con el METAR real ----------
// Fuentes de los números: OACI Anexo 2, 4.2 (VFR en zona de control: techo 450 m / 1500 ft y visibilidad 5 km);
// FAA 14 CFR 91.155(c) y (d) (1000 ft y 3 SM en espacio controlado hasta la superficie);
// Cessna 172S, manual de operación sección 4: viento cruzado demostrado 15 kt (no es un límite, es lo probado).
const GNG_APS = (window.AEROPUERTOS_MX || []).map((x) => x[0]).concat(['MMAA', 'MMMD', 'MMVR', 'MMCU', 'MMHO', 'MMZH']).filter((x, i, a) => a.indexOf(x) === i);
let G = null;
function factores(m, a) {
  const f = [], elev = a ? a.e : null;
  const visKm = m.visM != null ? m.visM / 1000 : m.vis != null ? m.vis * 1.609 : null;
  const ts = m.wx.some((w) => /tormenta/i.test(w)) || m.clouds.some((c) => c.t === 'CB');
  if (ts) f.push({ k: 'no', t: 'Tormenta o cumulonimbos reportados', d: 'Con tormenta en el aeródromo o CB cerca hay cizalladura, granizo y turbulencia fuerte. Ningún VFR de entrenamiento sale así.', src: 'OACI Anexo 3 (fenómenos significativos)' });
  if ((m.ceil != null && m.ceil < 1500) || (visKm != null && visKm < 5)) f.push({ k: 'no', t: `Por debajo del mínimo VFR: techo ${m.ceil != null ? m.ceil + ' ft' : 'sin techo'}, visibilidad ${visKm != null ? visKm.toFixed(1) + ' km' : '—'}`, d: 'En zona de control, un VFR no despega ni aterriza con techo menor a 1500 ft o visibilidad menor a 5 km, salvo autorización de control. México sigue esta norma de OACI.', src: 'OACI Anexo 2, 4.2', faa: 'En Estados Unidos el mínimo es más bajo: techo 1000 ft y 3 millas terrestres (FAA 14 CFR 91.155).' });
  else if ((m.ceil != null && m.ceil < 3000) || (visKm != null && visKm < 8)) f.push({ k: 'ojo', t: 'Arriba del mínimo pero justo', d: 'Cumple el mínimo legal, pero con poco margen; un chubasco puede dejarte abajo. Un alumno suele poner mínimos personales más altos.', src: 'OACI Anexo 2, 4.2' });
  if (a && m.wdir !== 'VRB' && m.wdir != null && m.wspd) {
    const b = N.pistaPorViento(a, m.wdir, m.wspd);
    if (b && !b.calma) {
      const g = m.wgst ? N.compPista(m.wdir, m.wgst, N.cabeceras(a).find((c) => c.rw === b.rw)?.hdg || 0) : null;
      const xw = Math.max(b.cruzado, g ? Math.abs(g.cruzado) : 0);
      if (xw > 15) f.push({ k: 'no', t: `Viento cruzado de ${Math.round(xw)} kt en la pista ${b.rw}`, d: 'Pasa los 15 kt que Cessna demostró para el 172. Volar arriba de lo demostrado no es ilegal, pero para un alumno es un no.', src: 'Cessna 172S, manual de operación, sección 4' });
      else if (xw > 10) f.push({ k: 'ojo', t: `Viento cruzado de ${Math.round(xw)} kt en la pista ${b.rw}`, d: 'Dentro de lo demostrado, pero exigente. Muchos instructores ponen 10 kt como mínimo personal de alumno.', src: 'Cessna 172S, manual de operación, sección 4' });
      if (m.wgst && m.wgst - m.wspd >= 10) f.push({ k: 'ojo', t: `Ráfagas de ${m.wgst} kt`, d: 'Diferencia de 10 kt o más entre viento y ráfaga: la velocidad de aproximación se sube y la toma es más difícil.', src: 'FAA Airplane Flying Handbook, cap. 9' });
    }
  }
  const da = N.densAlt(elev, m.inhg, m.temp);
  if (da && da.da > 8000) f.push({ k: 'ojo', t: `Altitud de densidad de ${da.da.toLocaleString('es-MX')} ft`, d: 'El avión se comporta como si estuviera más alto: carrera de despegue más larga y ascenso más lento. Revisa las tablas de rendimiento con el peso real.', src: 'FAA Pilot\'s Handbook of Aeronautical Knowledge, cap. 11' });
  if (m.temp != null && m.dew != null && m.temp - m.dew <= 2) f.push({ k: 'ojo', t: 'Temperatura y punto de rocío casi iguales', d: `Diferencia de ${m.temp - m.dew} °C: puede formarse niebla o nubes bajas en poco tiempo.`, src: 'FAA Aviation Weather Handbook' });
  return f;
}
async function gng(nuevo) {
  if (G && G.load) return; // ya se está pidiendo el METAR
  if (nuevo || !G) {
    G = { load: true, conf: null, ans: null };
    box().innerHTML = `<a class="back" href="#escuela"><svg><use href="#i-back"/></svg>Escuela</a><h1 class="bigt" style="margin:8px 0 12px">¿Sales o no sales?</h1><div class="skl" style="height:90px"></div><div class="skl" style="height:140px"></div>`;
    const ids = shuffle(GNG_APS).slice(0, 6);
    try {
      const j = await C.api({ a: 'wx', ids: ids.join(',') }, null, 12000);
      const ms = (Array.isArray(j.metar) ? j.metar : []).filter((x) => x.rawOb);
      if (!ms.length) throw new Error('sin METAR');
      const pick = ms[Math.floor(Math.random() * ms.length)];
      const m = N.parseMetar(pick.rawOb), a = (window.AEROP || []).find((x) => x.i === m.icao);
      G = { m, a, f: factores(m, a), conf: null, ans: null, at: pick.obsTime ? pick.obsTime * 1000 : null };
    } catch { G = null; box().innerHTML = `<a class="back" href="#escuela"><svg><use href="#i-back"/></svg>Escuela</a><div class="empty"><b>No llegó el METAR</b>Sin conexión o el servicio de clima no respondió.<br><button class="btn" data-pact="gngnew">Volver a intentar</button></div>`; return; }
  }
  const { m, a, f } = G, verdict = f.some((x) => x.k === 'no') ? 'no' : 'go';
  const mx = (window.AEROPUERTOS_MX || []).find((x) => x[0] === m.icao);
  const name = mx ? mx[1] : a ? String(a.c || a.n).replace(/Mexico City/g, 'Ciudad de México') : m.icao;
  const res = G.ans ? `<div class="expl" style="color:var(--ink)"><p style="margin:0 0 6px;font-weight:600" class="${G.ans === verdict ? 'tx-good' : 'tx-bad'}">${G.ans === verdict ? 'Bien decidido.' : 'Esta vez no.'} ${verdict === 'no' ? 'No se sale.' : f.length ? 'Se puede salir, con precaución.' : 'Se puede salir.'}</p>
    ${f.length ? f.map((x) => `<p style="margin:6px 0 0"><b>${x.k === 'no' ? 'No-Go' : 'Ojo'}:</b> ${esc(x.t)}</p>`).join('') : '<p style="margin:0">Techo, visibilidad, viento y altitud de densidad dentro de lo normal para un 172.</p>'}
    ${f.length ? `<details class="acc" style="background:var(--sunk)"><summary>Por qué</summary><div class="wiki">${f.map((x) => `<p style="margin:0 0 8px">${esc(x.d)}${x.faa ? ` <b>Diferencia con FAA:</b> ${esc(x.faa)}` : ''}<br><small style="color:var(--ink2)">Fuente: ${esc(x.src)}</small></p>`).join('')}</div></details>` : ''}</div>
    <button class="btn" data-pact="gngnew">Otro aeropuerto</button>${AVISO}` : '';
  box().innerHTML = `<a class="back" href="#escuela"><svg><use href="#i-back"/></svg>Escuela</a>
   <h1 class="bigt" style="margin:8px 0 6px">¿Sales o no sales?</h1>
   <p class="lead" style="padding:0;margin:0 0 12px">Vuelo local VFR de día en un Cessna 172, tú como alumno solo. Decide con el METAR real de ahora.</p>
   <div class="metar"><div class="wxh"><span class="cat ${esc(m.cat)}">${esc(m.cat)}</span>${esc(m.icao)} · ${esc(name)}${G.at ? `<small>${esc(C.hora(G.at))}</small>` : ''}</div><code>${esc(m.raw)}</code></div>
   ${G.ans ? '' : `<p class="qq" style="font-size:17px;margin:14px 0 8px">¿Qué tan seguro estás?</p>${confHtml(G.conf)}
   <div class="row2" style="margin-top:8px"><button class="btn" data-pact="gngans" data-k="go">Salgo</button><button class="btn gray" data-pact="gngans" data-k="no">No salgo</button></div>`}
   ${res}`;
}

// ---------- colación (readback) por toques ----------
// Qué se colaciona: autorizaciones de pista (despegar, aterrizar, cruzar, mantener corto), pista en uso, reglaje de altímetro,
// código SSR, niveles, rumbos y velocidades (OACI Anexo 11, 3.7.3.1). El indicativo va al final (OACI Doc 9432).
const COL = [
  { id: 'c1', atc: 'XBABC, viento 300 grados 8 nudos, pista 33, autorizado a despegar.', ok: ['Autorizado a despegar', 'pista 33', 'XBABC'], mal: ['Autorizado a aterrizar', 'pista 03', 'viento 300 grados 8 nudos'], por: 'El viento es información, no se colaciona. La autorización y la pista sí, y el indicativo al final.' },
  { id: 'c2', atc: 'XBABC, ruede al punto de espera pista 15 vía Alfa, QNH 1022.', ok: ['Ruedo al punto de espera pista 15', 'vía Alfa', 'QNH 1022', 'XBABC'], mal: ['QNH 1012', 'vía Bravo', 'pista 33'], por: 'La ruta de rodaje, la pista y el QNH se repiten completos. Un QNH mal leído son 300 ft de error por cada 10 hPa.' },
  { id: 'c3', atc: 'XBABC, mantenga corto de pista 26.', ok: ['Mantengo corto de pista 26', 'XBABC'], mal: ['Cruzo pista 26', 'pista 08', 'Recibido'], por: '«Recibido» o «Enterado» no sirven para una instrucción de pista: se repite la instrucción completa.' },
  { id: 'c4', atc: 'XBABC, ascienda y mantenga 9500 pies, QNH 1018.', ok: ['Asciendo y mantengo 9500 pies', 'QNH 1018', 'XBABC'], mal: ['9000 pies', 'QNH 1008', 'Recibido'], por: 'La altitud y el reglaje de altímetro van juntos: uno sin el otro deja la instrucción a medias.' },
  { id: 'c5', atc: 'XBABC, código 4521, notifique punto Eco.', ok: ['Código 4521', 'notificaré punto Eco', 'XBABC'], mal: ['Código 4251', 'Recibido', 'punto Delta'], por: 'El código del transpondedor se colaciona dígito por dígito; invertir dos números es el error típico.' },
  { id: 'c6', atc: 'XBABC, vire a la izquierda rumbo 270.', ok: ['Viro a la izquierda', 'rumbo 270', 'XBABC'], mal: ['a la derecha', 'rumbo 207', 'Recibido'], por: 'Dirección del viraje y rumbo: los dos datos que, cambiados, te llevan contra otro tráfico.' },
  { id: 'c7', atc: 'XBABC, cruce pista 05 izquierda sin demora.', ok: ['Cruzo pista 05 izquierda', 'sin demora', 'XBABC'], mal: ['pista 05 derecha', 'Mantengo corto', 'pista 23'], por: 'En aeropuertos con pistas paralelas, izquierda o derecha es parte de la pista y se repite.' },
  { id: 'c8', atc: 'XBABC, pista 15, autorizado a aterrizar, viento 160 grados 12 nudos.', ok: ['Pista 15', 'autorizado a aterrizar', 'XBABC'], mal: ['autorizado a despegar', 'pista 33', 'viento 160 grados 12 nudos'], por: 'Otra vez, el viento no se colaciona. La pista y la autorización de aterrizaje sí.' },
];
let K = null;
function col(nuevo) {
  if (nuevo || !K) { const it = shuffle(COL)[0]; K = { it, chips: shuffle([...it.ok, ...it.mal]), sel: [], conf: null, done: false }; }
  const { it } = K, ok = K.done && K.sel.join('|') === it.ok.join('|');
  box().innerHTML = `<a class="back" href="#escuela"><svg><use href="#i-back"/></svg>Escuela</a>
   <h1 class="bigt" style="margin:8px 0 6px">Colación</h1>
   <p class="lead" style="padding:0;margin:0 0 12px">Toca las piezas en orden para repetir lo que te dijo la torre. Lo que no hace falta, déjalo.</p>
   <div class="metar"><small style="color:var(--ink2)">Torre</small><p class="qq" style="font-size:17px;margin:4px 0 0">${esc(it.atc)}</p></div>
   <div class="card" style="min-height:58px"><small style="color:var(--ink2)">Tu colación</small><p class="mono" style="margin:4px 0 0;font-size:15px">${K.sel.length ? K.sel.map((x, i) => `<button class="chip" data-pact="colquita" data-k="${i}" style="margin:2px">${esc(x)}</button>`).join('') : '<span style="color:var(--ink3)">Toca abajo</span>'}</p></div>
   ${K.done ? '' : `<div class="chips" style="padding:12px 0">${K.chips.map((x, i) => K.sel.includes(x) ? '' : `<button class="chip" data-pact="colpon" data-k="${i}">${esc(x)}</button>`).join('')}</div>
   <p class="qq" style="font-size:17px;margin:4px 0 8px">¿Qué tan seguro estás?</p>${confHtml(K.conf)}
   <button class="btn" data-pact="colrev" ${K.sel.length ? '' : 'disabled'} style="margin-top:8px">Revisar</button>`}
   ${K.done ? `<div class="expl" style="color:var(--ink)"><p style="margin:0 0 6px;font-weight:600" class="${ok ? 'tx-good' : 'tx-bad'}">${ok ? 'Colación correcta.' : 'Así va:'}</p>${ok ? '' : `<p class="mono" style="margin:0 0 6px">${esc(it.ok.join(', '))}</p>`}<p style="margin:0">${esc(it.por)}</p><details class="acc" style="background:var(--sunk)"><summary>Qué siempre se colaciona</summary><div class="wiki"><p>Autorizaciones de pista (despegar, aterrizar, cruzar, mantener corto), la pista en uso, el reglaje de altímetro, el código del transpondedor, niveles, rumbos y velocidades. El indicativo va al final.<br><small style="color:var(--ink2)">Fuente: OACI Anexo 11, 3.7.3.1 y Doc 9432</small></p></div></details></div>
   <button class="btn" data-pact="colnew">Otra</button>${AVISO}` : ''}`;
}

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-pact]'); if (!el || !$('#esc')?.contains(el)) return;
  const k = el.dataset.k;
  switch (el.dataset.pact) {
    case 'conf': if (G && location.hash === '#esc-gng') { G.conf = k; gng(); } else if (K) { K.conf = k; col(); } break;
    case 'gngnew': gng(true); break;
    case 'gngans': { G.ans = k; const v = G.f.some((x) => x.k === 'no') ? 'no' : 'go'; const ok = k === v; stats('gng', ok, G.conf); if (!ok && G.conf === 'seguro') banco({ id: 'gng-' + G.m.icao + '-' + (G.m.time || ''), t: 'Go/No-Go ' + G.m.icao, raw: G.m.raw }); window.Cabina.snd?.(ok ? 'detent' : 'tick'); gng(); break; }
    case 'colpon': { const x = K.chips[+k]; if (!K.sel.includes(x)) K.sel.push(x); col(); break; }
    case 'colquita': K.sel.splice(+k, 1); col(); break;
    case 'colrev': { K.done = true; const ok = K.sel.join('|') === K.it.ok.join('|'); stats('col', ok, K.conf); if (!ok && K.conf === 'seguro') banco({ id: K.it.id, t: 'Colación', atc: K.it.atc }); col(); break; }
    case 'colnew': col(true); break;
    case 'retoans': { if (!R || R.done) break; const x = R.qs[R.i], o = x.ord[+k]; if (o.ok) R.ok++; else R.mal.push(x); R.i++; window.Cabina.snd?.(o.ok ? 'detent' : 'tick'); reto(); break; }
    case 'retootra': retoNuevo(); R.libre = true; reto(); break;
  }
});

// ---------- reto diario de 60 segundos: preguntas mezcladas de todas las materias ----------
let R = null, rT = 0;
const hoyK = () => new Date().toLocaleDateString('en-CA', { timeZone: N.TZ });
function retoNuevo() {
  const M = (window.ESCUELA && window.ESCUELA.materias) || [];
  const qs = shuffle(M.flatMap((m) => m.quiz.map((q, i) => ({ m: m.nombre, q, id: m.id + ':' + i })))).slice(0, 30)
    .map((x) => { const ord = shuffle(x.q.o.map((t, i) => ({ t, ok: i === x.q.a }))); return { ...x, ord }; });
  R = { qs, i: 0, ok: 0, mal: [], fin: Date.now() + 60000, done: false };
}
function reto() {
  const prev = store.get('reto', null);
  if (!R && prev && prev.d === hoyK()) {
    box().innerHTML = `<a class="back" href="#escuela"><svg><use href="#i-back"/></svg>Escuela</a><h1 class="bigt" style="margin:8px 0 6px">Reto de hoy</h1><div class="score"><div class="big">${prev.ok}</div><p>respuestas buenas en 60 segundos hoy. Mañana hay otro.</p></div><button class="btn gray" data-pact="retootra">Practicar otra vez sin contar</button>`;
    return;
  }
  if (!R) retoNuevo();
  const left = Math.max(0, Math.ceil((R.fin - Date.now()) / 1000));
  if (!R.done && (left <= 0 || R.i >= R.qs.length)) { R.done = true; clearInterval(rT); if (!R.libre) store.set('reto', { d: hoyK(), ok: R.ok }); stats('reto', R.ok >= 5, null); }
  if (R.done) {
    box().innerHTML = `<a class="back" href="#escuela"><svg><use href="#i-back"/></svg>Escuela</a><h1 class="bigt" style="margin:8px 0 6px">Reto de 60 segundos</h1>
     <div class="score"><div class="big">${R.ok}</div><p>buenas de ${R.i} en 60 segundos</p></div>
     ${R.mal.length ? `<div class="gt">Para repasar</div>${R.mal.map((x) => `<div class="expl" style="color:var(--ink)"><small style="color:var(--ink2)">${esc(x.m)}</small><p style="margin:4px 0 6px;font-weight:600">${esc(x.q.q)}</p><p style="margin:0" class="tx-good">${esc(x.q.o[x.q.a])}</p>${x.q.e ? `<p style="margin:4px 0 0;color:var(--ink2)">${esc(x.q.e)}</p>` : ''}</div>`).join('')}` : ''}
     <button class="btn" data-go="#escuela">Listo</button>`;
    R = null; return;
  }
  const x = R.qs[R.i];
  box().innerHTML = `<a class="back" href="#escuela"><svg><use href="#i-back"/></svg>Escuela</a>
   <div class="qhead" style="margin-top:12px"><span>${esc(x.m)}</span><span class="mono" id="retot">${left} s</span></div>
   <div class="qbar"><i style="width:${(left / 60 * 100).toFixed(1)}%"></i></div>
   <p class="qq">${esc(x.q.q)}</p>
   ${x.ord.map((o, k) => `<button class="opt" data-pact="retoans" data-k="${k}">${esc(o.t)}</button>`).join('')}
   <p class="muted mono" style="text-align:center">${R.ok} ${R.ok === 1 ? "buena" : "buenas"}</p>`;
  clearInterval(rT); rT = setInterval(() => { if (!R || location.hash !== '#esc-reto') { clearInterval(rT); return; } const l = Math.max(0, Math.ceil((R.fin - Date.now()) / 1000)); const el = document.getElementById('retot'); if (el) el.textContent = l + ' s'; const bar = document.querySelector('#esc .qbar i'); if (bar) bar.style.width = (l / 60 * 100).toFixed(1) + '%'; if (l <= 0) reto(); }, 250);
}
function retoInfo() { const p = store.get('reto', null); return p && p.d === hoyK() ? `Hoy: ${p.ok} buenas` : 'Pendiente hoy'; }

// mapa de competencias: conocimiento (quizzes), manejo de riesgo (Go/No-Go) y habilidad (colación)
function mapa(S, M) {
  const st = store.get('practica-st', {});
  const qs = (M || []).map((m) => S.quiz?.[m.id]?.best).filter((x) => x != null);
  const K = qs.length ? Math.round(qs.reduce((a, b) => a + b, 0) / qs.length) : null;
  const pct = (x) => x && x.n ? Math.round(x.ok / x.n * 100) : null;
  const filas = [['Conocimiento', K, qs.length ? `${qs.length} materias con quiz` : 'Haz un quiz de cualquier materia', '#escuela'],
    ['Manejo de riesgo', pct(st.gng), st.gng ? `${st.gng.n} ${st.gng.n === 1 ? "decisión" : "decisiones"}${st.gng.seguroMal ? ` · ${st.gng.seguroMal} con exceso de confianza` : ''}` : 'Practica «¿Sales o no sales?»', '#esc-gng'],
    ['Habilidad de radio', pct(st.col), st.col ? `${st.col.n} ${st.col.n === 1 ? "colación" : "colaciones"}${st.col.seguroMal ? ` · ${st.col.seguroMal} con exceso de confianza` : ''}` : 'Practica la colación', '#esc-col']];
  return `<div class="gt">Tus competencias</div><div class="card bands" style="margin:0 0 24px">${filas.map(([t, v, sub, go]) => `<button data-go="${go}" style="display:grid;grid-template-columns:minmax(0,1fr) 44px;gap:4px 10px;width:100%;text-align:left;padding:8px 0"><span><b style="font-size:15px">${t}</b><small style="display:block;color:var(--ink2);font-size:13px">${esc(sub)}</small></span><em class="mono" style="font-style:normal;text-align:right;font-weight:600">${v == null ? '—' : v + '%'}</em><i style="grid-column:1/-1"><b style="width:${v || 0}%;background:var(--ink2)"></b></i></button>`).join('')}</div>`;
}
window.Practica = {
  mapa, retoInfo,
  show(h) {
    if (h === 'esc-gng') { if (!(G && G.load)) gng(!G || !!G.ans); return true; }
    if (h === 'esc-col') { col(!K || K.done); return true; }
    if (h === 'esc-reto') { reto(); return true; }
    return false;
  },
};
})();
