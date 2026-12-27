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
    }
  }
  // el viento total cuenta aunque venga alineado con la pista o variable
  const vmax = Math.max(m.wspd || 0, m.wgst || 0);
  if (vmax >= 30) f.push({ k: 'no', t: `Viento de ${vmax} kt`, d: 'Aunque venga alineado con la pista, con 30 kt o más un alumno solo no sale: el rodaje y la toma en un avión ligero quedan fuera de lo que ha practicado. No es un límite del manual, es un mínimo personal.', src: 'Criterio de mínimos personales para alumno' });
  else if (vmax >= 20) f.push({ k: 'ojo', t: `Viento de ${vmax} kt`, d: 'Viento fuerte para un avión ligero: cuida el rodaje y espera turbulencia cerca del suelo.', src: 'Criterio de mínimos personales para alumno' });
  if (m.wgst && m.wgst - m.wspd >= 10) f.push({ k: 'ojo', t: `Ráfagas de ${m.wgst} kt`, d: 'Diferencia de 10 kt o más entre viento y ráfaga: la velocidad de aproximación se sube y la toma es más difícil.', src: 'FAA Airplane Flying Handbook, cap. 9' });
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
      const ms = (Array.isArray(j.metar) ? j.metar : []).filter((x) => x.rawOb && N.parseMetar(x.rawOb).cat !== '—');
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
// el orden de las piezas es libre (pista antes o después de la autorización); el indicativo va al final
const colBien = (sel, it) => sel.length === it.ok.length && it.ok.every((x) => sel.includes(x)) && sel[sel.length - 1] === it.ok[it.ok.length - 1];
function col(nuevo) {
  if (nuevo || !K) { const it = shuffle(COL)[0]; K = { it, chips: shuffle([...it.ok, ...it.mal]), sel: [], conf: null, done: false }; }
  const { it } = K, ok = K.done && colBien(K.sel, it);
  box().innerHTML = `<a class="back" href="#escuela"><svg><use href="#i-back"/></svg>Escuela</a>
   <h1 class="bigt" style="margin:8px 0 6px">Colación</h1>
   <p class="lead" style="padding:0;margin:0 0 12px">Toca las piezas para repetir lo que te dijo la torre, con tu indicativo al final. Lo que no hace falta, déjalo.</p>
   <div class="metar"><small style="color:var(--ink2)">Torre</small><p class="qq" style="font-size:17px;margin:4px 0 0">${esc(it.atc)}</p></div>
   <div class="card" style="min-height:58px"><small style="color:var(--ink2)">Tu colación</small><p class="mono" style="margin:4px 0 0;font-size:15px">${K.sel.length ? K.sel.map((x, i) => `<button class="chip" data-pact="colquita" data-k="${i}" style="margin:2px">${esc(x)}</button>`).join('') : '<span style="color:var(--ink3)">Toca abajo</span>'}</p></div>
   ${K.done ? '' : `<div class="chips" style="padding:12px 0">${K.chips.map((x, i) => K.sel.includes(x) ? '' : `<button class="chip" data-pact="colpon" data-k="${i}">${esc(x)}</button>`).join('')}</div>
   <p class="qq" style="font-size:17px;margin:4px 0 8px">¿Qué tan seguro estás?</p>${confHtml(K.conf)}
   <button class="btn" data-pact="colrev" ${K.sel.length ? '' : 'disabled'} style="margin-top:8px">Revisar</button>`}
   ${K.done ? `<div class="expl" style="color:var(--ink)"><p style="margin:0 0 6px;font-weight:600" class="${ok ? 'tx-good' : 'tx-bad'}">${ok ? 'Colación correcta.' : 'Así va:'}</p>${ok ? '' : `<p class="mono" style="margin:0 0 6px">${esc(it.ok.join(', '))}</p>`}<p style="margin:0">${esc(it.por)}</p><details class="acc" style="background:var(--sunk)"><summary>Qué siempre se colaciona</summary><div class="wiki"><p>Autorizaciones de pista (despegar, aterrizar, cruzar, mantener corto), la pista en uso, el reglaje de altímetro, el código del transpondedor, niveles, rumbos y velocidades. El indicativo va al final.<br><small style="color:var(--ink2)">Fuente: OACI Anexo 11, 3.7.3.1 y Doc 9432</small></p></div></details></div>
   <button class="btn" data-pact="colnew">Otra</button>${AVISO}` : ''}`;
}

document.addEventListener('change', (e) => {
  const el = e.target.closest?.('[data-wb]'); if (!el || !$('#esc')?.contains(el)) return;
  const v = parseFloat(el.value); if (!isFinite(v) || v < 0) return;
  WB[el.dataset.wb] = v; store.set('wb', WB); wb();
});
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-pact]'); if (!el || !$('#esc')?.contains(el)) return;
  const k = el.dataset.k;
  switch (el.dataset.pact) {
    case 'conf': if (G && location.hash === '#esc-gng') { G.conf = k; gng(); } else if (K) { K.conf = k; col(); } break;
    case 'gngnew': gng(true); break;
    case 'gngans': { G.ans = k; const v = G.f.some((x) => x.k === 'no') ? 'no' : 'go'; const ok = k === v; stats('gng', ok, G.conf); if (!ok && G.conf === 'seguro') banco({ id: 'gng-' + G.m.icao + '-' + (G.m.time || ''), t: 'Go/No-Go ' + G.m.icao, raw: G.m.raw }); window.Cabina.snd?.(ok ? 'detent' : 'tick'); gng(); break; }
    case 'colpon': { const x = K.chips[+k]; if (!K.sel.includes(x)) K.sel.push(x); col(); break; }
    case 'colquita': K.sel.splice(+k, 1); col(); break;
    case 'colrev': { K.done = true; const ok = colBien(K.sel, K.it); stats('col', ok, K.conf); if (!ok && K.conf === 'seguro') banco({ id: K.it.id, t: 'Colación', atc: K.it.atc }); col(); break; }
    case 'colnew': col(true); break;
    case 'oralans': { if (!O || O.res) break; const x = ORAL[O.nodo], o = O.orden.o[+k]; O.res = { ok: o.ok, k: +k }; O.n++; if (o.ok) O.ok++; else banco({ id: 'oral-' + O.nodo, t: 'Oral · ' + x.tema, q: x.q }); O.hist.push({ tema: x.tema, q: x.q, ok: o.ok }); window.Cabina.snd?.(o.ok ? 'detent' : 'tick'); oral(); break; }
    case 'oralsig': { const x = ORAL[O.nodo]; O.nodo = (O.res.ok ? x.si : x.no) || null; O.res = null; oral(); break; }
    case 'oralnew': oral(true); break;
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
  R = { qs, i: 0, ok: 0, mal: [], fin: Date.now() + 60000, dia: hoyK(), done: false };
}
function reto() {
  if (R && R.dia !== hoyK()) R = null; // uno que se quedó a medias ayer no cuenta como el de hoy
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

// ---------- peso y balance del Cessna 172S con consecuencias ----------
// Datos del manual de operación del 172S, sección 6: brazos 37 (asientos delanteros), 73 (traseros), 48 (combustible),
// 95 y 123 (equipaje 1 y 2); máximo 2,550 lb; equipaje 1 máx. 120 lb, 2 máx. 50 lb, juntos 120 lb; 53 gal utilizables;
// centro de gravedad (normal): adelante 35.0 in hasta 1,950 lb y 41.0 in a 2,550 lb en línea recta; atrás 47.3 in.
const WB = { vacio: 1680, brazoVacio: 39.7, del: 340, tras: 0, eq1: 30, eq2: 0, gal: 53, quema: 15 };
const WBK = store.get('wb', null); if (WBK) Object.assign(WB, WBK);
const { limAdelante } = window.Plan;
function wbCalc(galones) {
  const it = [[WB.vacio, WB.brazoVacio], [WB.del, 37], [WB.tras, 73], [WB.eq1, 95], [WB.eq2, 123], [galones * 6, 48]];
  const w = it.reduce((a, [x]) => a + x, 0), m = it.reduce((a, [x, b]) => a + x * b, 0);
  return { w, cg: m / w };
}
function wbProblemas(t, l) {
  const out = [];
  if (t.w > 2550) out.push({ k: 'no', t: `Sobrepeso: ${Math.round(t.w - 2550)} lb arriba del máximo`, d: 'Carrera de despegue más larga, ascenso más lento, velocidad de pérdida más alta y más esfuerzo en la estructura. En la Ciudad de México, con altitud de densidad alta, se nota todavía más. Volar así es ilegal.' });
  // si despegue y aterrizaje tienen el mismo problema, se dice una sola vez
  const cgMal = (lado, prueba, d) => { const a = prueba(t), b = prueba(l); if (!a && !b) return;
    const cuando = a && b ? (t.cg.toFixed(1) === l.cg.toFixed(1) ? `al despegar y al aterrizar (${t.cg.toFixed(1)} in)` : `al despegar (${t.cg.toFixed(1)} in) y al aterrizar (${l.cg.toFixed(1)} in)`) : a ? `al despegar (${t.cg.toFixed(1)} in)` : `al aterrizar (${l.cg.toFixed(1)} in)`;
    out.push({ k: 'no', t: `Centro de gravedad muy ${lado} ${cuando}`, d }); };
  cgMal('adelante', (x) => x.cg < limAdelante(x.w), 'Los mandos se sienten pesados y el elevador puede no alcanzar para el enderezamiento en el aterrizaje; la pérdida llega a más velocidad.');
  cgMal('atrás', (x) => x.cg > 47.3, 'Es el caso más peligroso: el avión pierde estabilidad longitudinal y salir de una pérdida o una barrena puede ser imposible.');
  if (WB.eq1 + WB.eq2 > 120 || WB.eq1 > 120 || WB.eq2 > 50) out.push({ k: 'no', t: 'Equipaje arriba del límite', d: 'Área 1 hasta 120 lb, área 2 hasta 50 lb y las dos juntas hasta 120 lb. El piso del compartimiento está hecho para eso.' });
  if (!out.length && t.w > 2450) out.push({ k: 'ojo', t: 'Dentro de límites, pero cerca del máximo', d: 'Revisa las tablas de despegue y ascenso con la altitud de densidad del día antes de salir.' });
  return out;
}
function wb() {
  const t = wbCalc(WB.gal), l = wbCalc(Math.max(0, WB.gal - WB.quema)), prob = wbProblemas(t, l);
  // envolvente: x = brazo, y = peso. La escala crece si la carga se sale, para que el punto se vea fuera y no pegado al borde.
  const fuera = (x) => x.w > 2550 || x.cg < limAdelante(x.w) || x.cg > 47.3;
  const c0 = Math.min(33, Math.floor(Math.min(t.cg, l.cg)) - 1), c1 = Math.max(49, Math.ceil(Math.max(t.cg, l.cg)) + 1);
  const w0 = Math.min(1500, Math.floor(Math.min(t.w, l.w) / 100) * 100 - 100), w1 = Math.max(2600, Math.ceil(Math.max(t.w, l.w) / 100) * 100 + 100);
  const W = 320, H = 220, X = (c) => 34 + (c - c0) / (c1 - c0) * (W - 46), Y = (w) => H - 22 - (w - w0) / (w1 - w0) * (H - 34);
  const env = [[35, w0], [35, 1950], [41, 2550], [47.3, 2550], [47.3, w0]].map(([c, w]) => `${X(c).toFixed(1)},${Y(w).toFixed(1)}`).join(' ');
  const pT = [X(t.cg), Y(t.w)], pL = [X(l.cg), Y(l.w)], cerca = Math.hypot(pT[0] - pL[0], pT[1] - pL[1]) < 26;
  const pt = ([x, y], est, lbl, abajo) => { const der = x > W - 80; return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5" style="${est}"/><text x="${(der ? x - 9 : x + 9).toFixed(1)}" y="${(y + (abajo ? 16 : -6)).toFixed(1)}" class="wbt"${der ? ' text-anchor="end"' : ''}>${lbl}</text>`; };
  const ticksW = []; for (let w = Math.ceil(w0 / 300) * 300 + 100; w < w1; w += 300) ticksW.push(w);
  const ticksC = []; for (let c = 35 - Math.floor((35 - c0) / 4) * 4; c <= c1 - 1; c += 4) ticksC.push(c);
  const campo = (k, lbl, max, paso, u) => `<label>${lbl}<input class="inp mono" type="number" inputmode="decimal" min="0" max="${max}" step="${paso}" data-wb="${k}" value="${WB[k]}"><small style="color:var(--ink2)">${u}</small></label>`;
  box().innerHTML = `<a class="back" href="#escuela"><svg><use href="#i-back"/></svg>Escuela</a>
   <h1 class="bigt" style="margin:8px 0 6px">Peso y balance</h1>
   <p class="lead" style="padding:0;margin:0 0 12px">Cessna 172S. Cambia la carga y mira qué le pasa al avión al despegar y al aterrizar.</p>
   <div class="tool"><div class="fields">${campo('del', 'Adelante', 400, 5, 'lb')}${campo('tras', 'Atrás', 400, 5, 'lb')}${campo('gal', 'Combustible', 53, 1, 'gal')}${campo('eq1', 'Equipaje 1', 120, 5, 'lb')}${campo('eq2', 'Equipaje 2', 50, 5, 'lb')}${campo('quema', 'Se quema', 53, 1, 'gal')}</div>
   <details class="acc" style="background:var(--sunk);margin:0 0 12px"><summary>Peso vacío del avión</summary><div class="wiki"><div class="fields" style="grid-template-columns:1fr 1fr">${campo('vacio', 'Peso vacío', 2000, 1, 'lb')}${campo('brazoVacio', 'Brazo', 45, 0.1, 'in')}</div><p style="font-size:13px;color:var(--ink2)">Valores de ejemplo. Usa los del registro de peso y balance de tu avión.</p></div></details>
   <div class="navlog"><div><span>Al despegar</span><b class="${t.w > 2550 ? 'tx-bad' : ''}">${Math.round(t.w).toLocaleString('es-MX')} lb</b></div><div><span>CG al despegar</span><b class="${t.cg < limAdelante(t.w) || t.cg > 47.3 ? 'tx-bad' : ''}">${t.cg.toFixed(1)} in</b></div><div><span>Al aterrizar</span><b class="${l.w > 2550 ? 'tx-bad' : ''}">${Math.round(l.w).toLocaleString('es-MX')} lb</b></div><div><span>CG al aterrizar</span><b class="${l.cg < limAdelante(l.w) || l.cg > 47.3 ? 'tx-bad' : ''}">${l.cg.toFixed(1)} in</b></div></div>
   <svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block" role="img" aria-label="Envolvente de centro de gravedad">
    <polygon points="${env}" style="fill:var(--sunk);stroke:var(--ink2)" stroke-width="1.5"/>
    ${ticksW.map((w) => `<text x="2" y="${(Y(w) + 4).toFixed(1)}" class="wbt">${w}</text>`).join('')}${ticksC.map((c) => `<text x="${X(c).toFixed(1)}" y="${H - 6}" class="wbt" text-anchor="middle">${c}</text>`).join('')}
    <line x1="${pT[0].toFixed(1)}" y1="${pT[1].toFixed(1)}" x2="${pL[0].toFixed(1)}" y2="${pL[1].toFixed(1)}" style="stroke:var(--ink3)" stroke-dasharray="3 3"/>
    ${pt(pT, `fill:var(${fuera(t) ? '--bad' : '--ink'})`, 'despegue', false)}${pt(pL, `fill:var(--surface);stroke:var(${fuera(l) ? '--bad' : '--ink'});stroke-width:2`, 'aterrizaje', cerca || pL[1] > pT[1])}
   </svg></div>
   <div class="expl" style="color:var(--ink)">${prob.length ? prob.map((x) => `<p style="margin:0 0 8px"><b class="${x.k === 'no' ? 'tx-bad' : ''}">${x.k === 'no' ? 'No-Go' : 'Ojo'}: ${esc(x.t)}.</b> ${esc(x.d)}</p>`).join('') : '<p style="margin:0"><b class="tx-good">Dentro de límites al despegar y al aterrizar.</b> El combustible quemado mueve el centro de gravedad: por eso se revisan los dos puntos.</p>'}
   <p class="src" style="margin:8px 0 0">Fuente: Cessna 172S, manual de operación, sección 6 (límites y brazos). FAA Pilot's Handbook of Aeronautical Knowledge, cap. 10 (efectos).</p></div>${AVISO}`;
}

// ---------- examen oral ramificado: si fallas, repregunta más fácil; si aciertas, sube ----------
const ORAL = {
  A1: { tema: 'Mínimos VFR', q: 'Vas en espacio controlado, abajo de 10,000 ft. ¿Qué visibilidad necesitas para seguir VFR?', o: [['5 km', 1], ['1.5 km'], ['8 km'], ['3 millas']], si: 'A2', no: 'A1b', por: 'Abajo de 3,050 m (10,000 ft) son 5 km; arriba, 8 km.', src: 'OACI Anexo 2, tabla 3-1', faa: 'FAA pide 3 millas terrestres en clases C, D y E abajo de 10,000 ft (14 CFR 91.155).' },
  A1b: { tema: 'Mínimos VFR', q: 'Arriba de 10,000 ft, ¿la visibilidad mínima VFR sube, baja o se queda igual?', o: [['Sube a 8 km', 1], ['Baja a 3 km'], ['Se queda en 5 km']], si: 'A2', no: 'A2', por: 'Más arriba vas más rápido y necesitas ver antes: 8 km.', src: 'OACI Anexo 2, tabla 3-1' },
  A2: { tema: 'Mínimos VFR', q: '¿A qué distancia de las nubes tienes que ir en ese mismo espacio?', o: [['1,500 m horizontal y 300 m (1,000 ft) vertical', 1], ['500 ft abajo, 1,000 arriba y 2,000 ft horizontal'], ['150 m en cualquier dirección'], ['Basta con no entrar a la nube']], si: 'A3', no: 'A3', por: 'La de 500/1,000/2,000 ft es la regla de FAA, no la de OACI que sigue México.', src: 'OACI Anexo 2, tabla 3-1', faa: 'FAA: 500 ft abajo, 1,000 ft arriba y 2,000 ft horizontal (14 CFR 91.155).' },
  A3: { tema: 'Mínimos VFR', q: 'El METAR de tu aeródromo, dentro de zona de control, dice BKN012. ¿Puedes despegar VFR sin autorización especial?', o: [['No: el techo es menor a 1,500 ft', 1], ['Sí: BKN no cuenta como techo'], ['Sí, si la visibilidad es de 10 km']], por: 'BKN y OVC sí son techo. Con menos de 1,500 ft o menos de 5 km no se despega VFR en zona de control sin autorización.', src: 'OACI Anexo 2, 4.2' },
  B1: { tema: 'Combustible', q: 'Vuelo VFR de día. ¿Qué reserva mínima tienes que llevar al llegar a tu destino?', o: [['30 minutos a crucero normal', 1], ['45 minutos'], ['15 minutos'], ['Una hora']], si: 'B2', no: 'B1b', por: 'De día son 30 minutos; de noche, 45.', src: 'OACI Anexo 6, parte II; FAA 14 CFR 91.151' },
  B1b: { tema: 'Combustible', q: '¿Y si el mismo vuelo VFR es de noche?', o: [['45 minutos', 1], ['30 minutos'], ['Una hora']], si: 'B2', no: 'B2', por: 'De noche la reserva sube a 45 minutos porque es más difícil encontrar dónde aterrizar.', src: 'OACI Anexo 6, parte II; FAA 14 CFR 91.151' },
  B2: { tema: 'Combustible', q: 'Tu 172 quema 9 gal/h y llevas 40 gal utilizables. El vuelo dura 3 h 50 min, de día. ¿Sales así?', o: [['No: con rodaje y reserva necesitas un poco más de 40 gal', 1], ['Sí, sobran casi 6 gal'], ['Sí, la reserva es solo una recomendación']], por: '3 h 50 min a 9 gal/h son 34.5 gal; más 4.5 de reserva y 1.4 de arranque y rodaje son 40.4 gal.', src: 'Cessna 172S, manual de operación, sección 5 (1.4 gal de arranque, rodaje y despegue)' },
  C1: { tema: 'Radio y transpondedor', q: 'Pierdes la radio en un vuelo VFR. ¿Qué código pones en el transpondedor?', o: [['7600', 1], ['7700'], ['7500'], ['1200']], si: 'C2', no: 'C1b', por: '7600 es falla de comunicaciones; 7700, emergencia; 7500, interferencia ilícita.', src: 'OACI Doc 8168 y Doc 4444' },
  C1b: { tema: 'Radio y transpondedor', q: '¿Qué avisa el código 7500?', o: [['Interferencia ilícita (secuestro)', 1], ['Emergencia general'], ['Falla de radio']], si: 'C2', no: 'C2', por: 'Es el único de los tres que nunca se pone por error: activa una respuesta de seguridad.', src: 'OACI Doc 8168' },
  C2: { tema: 'Radio y transpondedor', q: 'Con la radio perdida y en condiciones visuales, ¿qué haces según OACI?', o: [['Sigo en condiciones visuales, aterrizo en el aeródromo adecuado más cercano y aviso a control al llegar', 1], ['Sigo a mi destino a la altitud autorizada, como si fuera IFR'], ['Doy vueltas hasta que regrese la radio']], por: 'En VMC se sigue visual y se aterriza en el aeródromo adecuado más cercano; el procedimiento de mantener la ruta y la altitud es para IFR.', src: 'OACI Anexo 2, 3.6.5.2' },
  D1: { tema: 'Licencia', q: '¿Qué certificado médico pide la licencia de piloto privado según OACI, que sigue la AFAC?', o: [['Clase 2', 1], ['Clase 1'], ['Clase 3']], por: 'Clase 1 es para comercial y transporte; clase 2, para privado.', src: 'OACI Anexo 1, capítulo 6', faa: 'FAA pide tercera clase para piloto privado (14 CFR 61.23).' },
};
const RAICES = ['A1', 'B1', 'C1', 'D1'];
let O = null;
function oral(nuevo) {
  if (nuevo || !O) O = { cola: shuffle(RAICES), nodo: null, ok: 0, n: 0, res: null, hist: [] };
  if (!O.nodo && !O.res) O.nodo = O.cola.shift();
  if (!O.nodo) {
    box().innerHTML = `<a class="back" href="#escuela"><svg><use href="#i-back"/></svg>Escuela</a><h1 class="bigt" style="margin:8px 0 6px">Examen oral</h1>
     <div class="score"><div class="big">${O.ok}/${O.n}</div><p>${O.ok === O.n ? 'Sin repreguntas. Así se ve un oral bien preparado.' : 'Las repreguntas te llevaron por lo que te faltaba; repásalo.'}</p></div>
     <div class="group">${O.hist.map((h) => `<div class="item"><span class="t"><b>${esc(h.tema)}</b><small style="white-space:normal">${esc(h.q)}</small></span><span class="r ${h.ok ? 'tx-good' : 'tx-bad'}">${h.ok ? 'Bien' : 'Repaso'}</span></div>`).join('')}</div>
     <button class="btn" data-pact="oralnew">Otra vuelta</button>${AVISO}`;
    if (!O.contado) { O.contado = true; stats('oral', O.ok === O.n, null); } return;
  }
  const x = ORAL[O.nodo];
  if (!O.orden || O.orden.id !== O.nodo) O.orden = { id: O.nodo, o: shuffle(x.o.map((o, i) => ({ t: o[0], ok: !!o[1], i }))) };
  const r = O.res;
  box().innerHTML = `<a class="back" href="#escuela"><svg><use href="#i-back"/></svg>Escuela</a>
   <div class="qhead" style="margin-top:12px"><span>Examen oral · ${esc(x.tema)}</span><span class="mono">${O.n + (r ? 0 : 1)}</span></div>
   <p class="qq">${esc(x.q)}</p>
   ${O.orden.o.map((o, k) => `<button class="opt ${r ? (o.ok ? 'ok' : r.k === k ? 'bad' : '') : ''}" data-pact="oralans" data-k="${k}" ${r ? 'disabled' : ''}>${esc(o.t)}</button>`).join('')}
   ${r ? `<div class="expl" style="color:var(--ink)"><p style="margin:0 0 6px;font-weight:600" class="${r.ok ? 'tx-good' : 'tx-bad'}">${r.ok ? 'Correcto.' : x.no ? 'No. Te repregunto.' : 'No.'}</p><p style="margin:0">${esc(x.por)}</p>
     <details class="acc" style="background:var(--sunk)"><summary>Fuente${x.faa ? ' y diferencia con FAA' : ''}</summary><div class="wiki"><p style="margin:0">${esc(x.src)}${x.faa ? `<br><b>FAA:</b> ${esc(x.faa)}` : ''}</p></div></details></div>
   <button class="btn" data-pact="oralsig">Siguiente</button>` : ''}`;
}

// mapa de competencias: conocimiento (quizzes), manejo de riesgo (Go/No-Go) y habilidad (colación)
function mapa(S, M) {
  const st = store.get('practica-st', {});
  const qs = (M || []).map((m) => S.quiz?.[m.id]?.best).filter((x) => x != null);
  const K = qs.length ? Math.round(qs.reduce((a, b) => a + b, 0) / qs.length) : null;
  const pct = (x) => x && x.n ? Math.round(x.ok / x.n * 100) : null;
  const filas = [['Conocimiento', K, qs.length ? `${qs.length} ${qs.length === 1 ? 'materia' : 'materias'} con quiz` : 'Haz un quiz de cualquier materia', '#esc-lec'],
    ['Manejo de riesgo', pct(st.gng), st.gng ? `${st.gng.n} ${st.gng.n === 1 ? "decisión" : "decisiones"}${st.gng.seguroMal ? ` · ${st.gng.seguroMal} con exceso de confianza` : ''}` : 'Practica «¿Sales o no sales?»', '#esc-gng'],
    ['Habilidad de radio', pct(st.col), st.col ? `${st.col.n} ${st.col.n === 1 ? "colación" : "colaciones"}${st.col.seguroMal ? ` · ${st.col.seguroMal} con exceso de confianza` : ''}` : 'Practica la colación', '#esc-col']];
  return `<div class="gt">Tus competencias</div><div class="card bands" style="margin:0 0 24px">${filas.map(([t, v, sub, go]) => `<button data-go="${go}" style="display:grid;grid-template-columns:minmax(0,1fr) 44px;gap:4px 10px;width:100%;text-align:left;padding:8px 0"><span><b style="font-size:15px">${t}</b><small style="display:block;color:var(--ink2);font-size:13px">${esc(sub)}</small></span><em class="mono" style="font-style:normal;text-align:right;font-weight:600">${v == null ? '—' : v + '%'}</em><i style="grid-column:1/-1"><b style="width:${v || 0}%;background:var(--ink2)"></b></i></button>`).join('')}</div>`;
}
window.Practica = {
  mapa, retoInfo, factores, AVISO, cuenta: (k, ok) => stats(k, ok, null),
  show(h) {
    if (h === 'esc-gng') { if (!(G && G.load)) gng(!G || !!G.ans); return true; }
    if (h === 'esc-col') { col(!K || K.done); return true; }
    if (h === 'esc-oido') { window.Oido.show(); return true; }
    if (h === 'esc-reto') { reto(); return true; }
    if (h === 'esc-wb') { wb(); return true; }
    if (h === 'esc-oral') { oral(!O || !O.nodo && !O.res && !O.cola.length); return true; }
    return false;
  },
};
})();
