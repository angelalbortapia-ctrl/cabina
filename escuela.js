// Escuela de piloto privado: lecciones, tarjetas con repaso espaciado, quizzes, simulacro,
// METAR/TAF en vivo y calculadoras de vuelo. Todo el progreso vive en este teléfono.
(() => {
'use strict';
const { store, esc, $ } = window.Cabina;
const E = window.ESCUELA;
const M = E.materias;
const byId = Object.fromEntries(M.map((m) => [m.id, m]));
const ABR = { aer: 'Ad', mot: 'Mo', met: 'Mt', nav: 'Nv', reg: 'Rg', atc: 'TA', tel: 'Rc', ope: 'Op', tec: 'TV' };
const box = () => $('#esc');
const top0 = () => { const v = $('#v-escuela'); if (v) v.scrollTop = 0; };
const go = (h) => { if (location.hash === h) show(h.slice(1)); else location.hash = h; };
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pct = (a, b) => b ? Math.round(a / b * 100) : 0;
const n0 = (n, d = 0) => n == null || isNaN(n) ? '—' : Number(n).toLocaleString('es-MX', { maximumFractionDigits: d, minimumFractionDigits: d });
const DAY = 864e5;

// ---------- estado ----------
const S = Object.assign({ read: {}, cards: {}, quiz: {}, exams: [], wrong: {}, icao: 'MMMX', days: [] }, store.get('esc', {}));
const save = () => store.set('esc', S);
// el día es el de la Ciudad de México: con el de Londres, estudiar después de las 6 de la tarde contaba para mañana
const diaK = (t = Date.now()) => new Date(t).toLocaleDateString('en-CA', { timeZone: window.Nucleo.TZ });
function touchDay() { const d = diaK(); if (S.days[S.days.length - 1] !== d) { S.days.push(d); S.days = S.days.slice(-120); } }
function streak() {
  let n = 0, t = Date.now(); const set = new Set(S.days);
  if (!set.has(diaK(t))) t -= DAY;
  while (set.has(diaK(t))) { n++; t -= DAY; }
  return n;
}

// ---------- progreso ----------
function subjStats(m) {
  const read = m.lecciones.filter((_, i) => S.read[m.id + '-' + i]).length;
  const learned = m.tarjetas.filter((_, i) => (S.cards[m.id + '-' + i]?.iv || 0) >= 3).length;
  const seen = m.tarjetas.filter((_, i) => S.cards[m.id + '-' + i]).length;
  const best = S.quiz[m.id]?.best || 0;
  const p = Math.round(read / m.lecciones.length * 40 + learned / m.tarjetas.length * 30 + best * 0.3);
  return { read, learned, seen, best, p };
}
function dueCards(mid) {
  const now = Date.now(), due = [], fresh = [];
  for (const m of M) {
    if (mid && m.id !== mid) continue;
    m.tarjetas.forEach((c, i) => { const id = m.id + '-' + i, s = S.cards[id]; if (!s) fresh.push(id); else if (s.due <= now) due.push(id); });
  }
  return { due, fresh };
}
const card = (id) => { const [mid, i] = id.split('-'); return { m: byId[mid], c: byId[mid].tarjetas[+i] }; };
const ques = (id) => { const [mid, i] = id.split('-'); return { m: byId[mid], q: byId[mid].quiz[+i] }; };

// ---------- inicio ----------
// la Escuela tiene tres partes; se queda en la última que viste mientras la app esté abierta
let SEG = 'hoy';
const row = (go, ic, t, sub, r) => `<button class="item" data-go="${go}"><span class="li"><svg><use href="#${ic}"/></svg></span><span class="t"><b>${t}</b><small>${sub}</small></span>${r ? `<span class="r">${r}</span>` : ''}<svg class="ch"><use href="#i-chev"/></svg></button>`;
// cada herramienta vive en su materia y sale al final de las lecciones donde se usa: [ruta, ícono, nombre, qué es, materia, lecciones]
const UTIL = [
  ['#esc-wx', 'i-cloud', 'METAR en vivo', 'El clima real de 18 aeropuertos, explicado', 'met', ['met-2', 'met-3']],
  ['#esc-gng', 'i-cloud', '¿Sales o no sales?', 'Decide con el METAR real de un aeropuerto', 'met', ['met-1', 'met-3', 'reg-2']],
  ['#esc-col', 'i-atis', 'Colación', 'Repite lo que dice la torre, en orden y por toques', 'tel', ['tel-1', 'atc-1']],
  ['#esc-wb', 'i-gauge', 'Peso y balance', 'Carga el 172 y mira qué le pasa al avión', 'ope', ['ope-0']],
  ['#esc-plan', 'i-plane', 'Planeador VFR', 'Rumbo, tiempo y combustible con el viento de hoy', 'nav', ['nav-1', 'nav-2']],
  ['#esc-tools', 'i-tool', 'Calculadoras', 'Viento cruzado, densidad, E6B', 'nav', ['nav-0', 'nav-1', 'met-1', 'ope-1', 'tec-3']],
  ['#esc-panel', 'i-gauge', 'Tablero de instrumentos', 'Los 6 instrumentos: vuela y léelos', 'mot', ['mot-2']],
];
const uRow = (u) => row(u[0], u[1], u[2], u[3]);
function sigueLec() { // la que sigue de la última que leíste; si esa materia ya quedó, la primera sin leer
  const ids = M.flatMap((m) => m.lecciones.map((l, i) => ({ id: m.id + '-' + i, m, l, i }))), ult = Object.keys(S.read).filter((k) => ids.some((x) => x.id === k)).sort((a, b) => S.read[b] - S.read[a])[0], mu = ult && ult.split('-')[0];
  return ids.find((x) => x.m.id === mu && !S.read[x.id]) || ids.find((x) => !S.read[x.id]) || null;
}
function home() {
  const seg = `<div class="seg tres" role="tablist">${[['hoy', 'Hoy'], ['lec', 'Lecciones'], ['exa', 'Examen']].map(([k, t]) => `<button role="tab" aria-selected="${SEG === k}" class="${SEG === k ? 'on' : ''}" data-act="seg" data-k="${k}">${t}</button>`).join('')}</div>`;
  box().innerHTML = `<div class="pagehead"><h1>Escuela</h1></div>${seg}${{ hoy: segHoy, lec: segLec, exa: segExa }[SEG]()}`;
}
function segHoy() {
  const { due, fresh } = dueCards(), hay = due.length + Math.min(fresh.length, 15), mal = Object.keys(S.wrong).length, x = sigueLec(), sk = streak(), D = window.Cabina.datos || [];
  return `${window.Hoy.tarjeta()}
  <div class="gt">Te toca</div>
  <div class="group">
    ${x ? row(`#esc-l-${x.id}`, 'i-book', esc(x.l.t), `${Object.keys(S.read).length ? 'Tu siguiente lección' : 'Tu primera lección'} · ${esc(x.m.nombre)}${VUELA[x.id] ? ' · se vuela' : ''}`) : ''}
    ${hay ? row('#esc-fc', 'i-layers', 'Tarjetas', due.length ? 'Las que ya se te están olvidando' : 'Nuevas, para empezar a recordar', String(hay)) : ''}
    ${mal ? row('#esc-q-err', 'i-x', 'Repasar tus errores', 'Las preguntas que fallaste', String(mal)) : ''}
    ${row('#esc-reto', 'i-target', 'Reto de 60 segundos', esc(window.Practica?.retoInfo?.() || 'Preguntas de todas las materias'))}
  </div>
  ${sk > 1 ? `<p class="foot">${sk} días seguidos practicando.</p>` : ''}
  ${D.length ? `<div class="card fact"><small>Dato del día</small><p>${esc(D[Math.floor(Date.now() / 864e5) % D.length])}</p></div>` : ''}`;
}
function segLec() {
  const st = M.map(subjStats), overall = Math.round(st.reduce((s, x) => s + x.p, 0) / M.length), lessons = M.reduce((s, m) => s + m.lecciones.length, 0), read = st.reduce((s, x) => s + x.read, 0), C = 2 * Math.PI * 40, last = S.exams[0];
  const mini = (v) => `<svg class="mini" viewBox="0 0 28 28"><circle style="stroke:var(--line)" cx="14" cy="14" r="11" fill="none" stroke-width="3"/><circle cx="14" cy="14" r="11" fill="none" stroke="var(--blue)" stroke-width="3" stroke-linecap="round" stroke-dasharray="${(2 * Math.PI * 11).toFixed(2)}" stroke-dashoffset="${(2 * Math.PI * 11 * (1 - v / 100)).toFixed(2)}" transform="rotate(-90 14 14)"/></svg>`;
  return `<div class="card hero lic">
    <div class="lic-hd"><span class="logo"><svg viewBox="0 0 40 40"><use href="#i-logo"/></svg></span><div><small>Camino a la licencia</small><b>Piloto privado · avión</b></div><span class="lic-no b6">PP-A</span></div>
    <div class="lic-bd"><div class="ring"><svg viewBox="0 0 92 92"><circle style="stroke:var(--line)" cx="46" cy="46" r="40" fill="none" stroke-width="8"/><circle cx="46" cy="46" r="40" fill="none" stroke="var(--blue)" stroke-width="8" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - overall / 100)}"/></svg><b>${overall}%</b></div>
    <div><h2>${overall}% del curso de tierra</h2>
    <p>${read} de ${lessons} lecciones leídas${last ? `<br>Último simulacro: ${last.score}%` : ''}</p></div></div>
  </div>
  <div class="gt">Materias</div>
  <div class="group">${M.map((m, i) => `
    <button class="item" data-go="#esc-m-${m.id}">${mini(st[i].p)}<span class="t"><b>${esc(m.nombre)}</b><small>${st[i].read} de ${m.lecciones.length} lecciones${st[i].best ? ' · quiz ' + st[i].best + '%' : ''}</small></span><span class="r">${st[i].p}%</span><svg class="ch"><use href="#i-chev"/></svg></button>`).join('')}</div>
  <details class="utiles"><summary>Herramientas<small>Clima, peso y balance, planeador y las demás</small></summary><div class="group">${UTIL.map(uRow).join('')}</div></details>`;
}
function segExa() {
  const x = S.exams[0], mal = Object.keys(S.wrong).length;
  return `<div class="gt">Ponte a prueba</div>
  <div class="group">
    ${row('#esc-ex', 'i-target', 'Simulacro de examen', '50 preguntas, se pasa con 80%', x ? x.score + '%' : '')}
    ${row('#esc-oral', 'i-atis', 'Examen oral', 'Si fallas, te repregunta', '')}
    ${mal ? row('#esc-q-err', 'i-x', 'Repasar tus errores', 'Las preguntas que fallaste', String(mal)) : ''}
  </div>
  ${window.Practica?.mapa?.(S, M) || ''}
  ${S.exams.length ? `<div class="gt">Tus simulacros</div><div class="group">${S.exams.slice(0, 5).map((x) => `
    <div class="item"><span class="lnum" style="background:${x.score >= 80 ? 'var(--good-bg)' : 'var(--bad-bg)'};color:${x.score >= 80 ? 'var(--good)' : 'var(--bad)'}">${x.score}</span><span class="t"><b>${x.score >= 80 ? 'Aprobado' : 'No aprobado'}</b><small>${new Date(x.t).toLocaleDateString('es-MX', { day: 'numeric', month: 'long' })} · ${x.ok} de ${x.n} · ${Math.round(x.secs / 60)} min</small></span></div>`).join('')}</div>` : ''}
  <div class="gt">${esc(E.ruta.titulo)}</div>
  <div class="group steps">${E.ruta.pasos.map(([t, p]) => `<div class="step"><div><b>${esc(t)}</b><p>${esc(p)}</p></div></div>`).join('')}</div>
  <p class="foot">${esc(E.ruta.fuente)} Los requisitos pueden cambiar: confírmalos con tu escuela y con la AFAC antes de inscribirte.</p>`;
}

// ---------- materia ----------
function subject(mid) {
  const m = byId[mid]; if (!m) return home();
  const s = subjStats(m);
  const { due, fresh } = dueCards(mid);
  box().innerHTML = `
  <a class="back" href="#escuela"><svg><use href="#i-back"/></svg>Escuela</a>
  <div class="pagehead"><h1>${esc(m.nombre)}</h1></div>
  <div class="out" style="grid-template-columns:repeat(3,minmax(0,1fr));margin-bottom:22px">
    <div style="background:var(--surface)"><small>Lecciones</small><b>${s.read}/${m.lecciones.length}</b></div>
    <div style="background:var(--surface)"><small>Tarjetas firmes</small><b>${s.learned}/${m.tarjetas.length}</b></div>
    <div style="background:var(--surface)"><small>Mejor quiz</small><b>${s.best ? s.best + '%' : '—'}</b></div>
  </div>
  <div class="gt">Lecciones</div>
  <div class="group">${m.lecciones.map((l, i) => `
    <button class="item" data-go="#esc-l-${m.id}-${i}">
      <span class="lnum${S.read[m.id + '-' + i] ? ' done' : ''}">${S.read[m.id + '-' + i] ? '✓' : i + 1}</span>
      <span class="t"><b>${esc(l.t)}</b><small>${l.p.length} párrafos · ${Math.max(2, Math.round(l.p.join(' ').split(/\s+/).length / 200))} min${VUELA[m.id + '-' + i] ? (lecVuelo(m.id + '-' + i) ? ` · la volaste: ${lecVuelo(m.id + '-' + i).mejor}` : ' · se vuela') : ''}</small></span>
      <svg class="ch"><use href="#i-chev"/></svg></button>`).join('')}</div>
  <div class="gt">Practicar</div>
  <div class="group">
    <button class="item" data-go="#esc-fc-${m.id}"><span class="li"><svg><use href="#i-layers"/></svg></span><span class="t"><b>Tarjetas</b><small>${due.length + fresh.length ? `${due.length} por repasar · ${fresh.length} nuevas` : 'Todas al día'}</small></span><svg class="ch"><use href="#i-chev"/></svg></button>
    <button class="item" data-go="#esc-q-${m.id}"><span class="li"><svg><use href="#i-target"/></svg></span><span class="t"><b>Quiz</b><small>10 preguntas al azar de ${m.quiz.length}, con explicación</small></span><svg class="ch"><use href="#i-chev"/></svg></button>
    ${UTIL.filter((u) => u[4] === m.id).map(uRow).join('')}
  </div>`;
}

// lecciones que terminan en un vuelo; el resultado lo deja Vuela en cabina-lecvuelo
const VUELA = {
  'aer-1': ['per', 'Haz una pérdida', 'A 3,000 pies del suelo quitas el gas, jalas hasta que deja de volar y lo recuperas sin perder altura.'],
  'atc-1': ['cir', 'Vuela el circuito', 'Despegas de Cuernavaca, das la vuelta por los cinco tramos y regresas a aterrizar.'],
  'tec-3': ['cru', 'Aterriza con viento cruzado', 'Final a Puebla con el viento por la derecha. Aquí sí llevas pedales.'],
  'met-1': ['tol', 'Despega de Toluca', 'A 8,466 pies vas a sentir la carrera larga y el ascenso flojo.'],
  'tec-1': ['mex', 'Aterriza en el AICM', 'Final de 4 millas a la 05 izquierda, estabilizado a 65 nudos.'],
  'tec-2': ['cue', 'Aterriza sin motor', 'Se te apaga a 2,500 pies sobre Cuernavaca. Planea a 68 nudos y llega.'],
};
const lecVuelo = (id) => store.get('lecvuelo', {})[id];
function vuelaCard(id) {
  const v = VUELA[id]; if (!v) return ''; const r = lecVuelo(id), f = r?.it?.[0];
  return `<div class="card vlec"><small>${r ? `La volaste: ${r.n} de 100${r.mejor > r.n ? `, tu mejor es ${r.mejor}` : ''}` : 'Ahora hazlo tú'}</small><b>${esc(v[1])}</b><p>${r ? (r.mal ? `Terminó en: ${esc(r.mal.toLowerCase())}. Lee otra vez los pasos y vuelve.` : f ? `Para la próxima: ${esc(f[0].toLowerCase())}, ${esc(f[2])}. ${esc(f[1])}.` : 'Sin fallas que marcar.') : esc(v[2])}</p><a class="btn alink${r && !r.mal && r.n >= 80 ? ' gray' : ''}" href="vuela/?v=${v[0]}&l=${id}">${r ? 'Volar otra vez' : 'Volar'}</a></div>`;
}
function lesson(mid, i) {
  const m = byId[mid]; const l = m?.lecciones[i]; if (!l) return subject(mid);
  const id = mid + '-' + i; if (!S.read[id] && lecVuelo(id)) { S.read[id] = Date.now(); touchDay(); save(); }
  const done = !!S.read[id], next = m.lecciones[i + 1], fly = vuelaCard(id);
  box().innerHTML = `
  <a class="back" href="#esc-m-${mid}"><svg><use href="#i-back"/></svg>${esc(m.nombre)}</a>
  <div class="lesson">
    <small style="color:var(--blue);font-weight:600">Lección ${i + 1} de ${m.lecciones.length}</small>
    <h2>${esc(l.t)}</h2>
    ${l.p.map((p) => `<p>${esc(p)}</p>`).join('')}
    ${l.k?.length ? `<div class="keys"><b>Para el examen</b><ul>${l.k.map((k) => `<li>${esc(k)}</li>`).join('')}</ul></div>` : ''}
  </div>
  ${(() => { const U = UTIL.filter((u) => u[5].includes(id)); return U.length && !fly ? `<div class="group">${U.slice(0, 2).map(uRow).join('')}</div>` : ''; })()}
  ${fly}
  <button class="btn${fly ? ' gray' : ''}" data-act="read" data-id="${id}" data-next="${next ? `#esc-l-${mid}-${i + 1}` : `#esc-q-${mid}`}">${done ? (next ? 'Siguiente lección' : 'Hacer el quiz') : (next ? 'Leída, siguiente' : 'Leída, hacer el quiz')}</button>`;
}

// ---------- tarjetas (repaso espaciado) ----------
let FC = null;
function ivText(d) { if (d < 1) return '10 min'; if (d < 30) return Math.round(d) + ' d'; const m = Math.round(d / 30); return m + (m === 1 ? ' mes' : ' meses'); }
function nextIv(s, g) {
  s = s || { ef: 2.5, iv: 0, reps: 0 };
  if (g === 0) return { ef: Math.max(1.3, s.ef - 0.2), iv: 0, reps: 0 };
  let ef = s.ef + (g === 1 ? -0.15 : g === 3 ? 0.15 : 0); ef = Math.max(1.3, Math.min(3, ef));
  let iv;
  if (s.reps === 0) iv = g === 1 ? 1 : g === 2 ? 2 : 4;
  else if (s.reps === 1) iv = g === 1 ? 2 : g === 2 ? 3 : 6;
  else iv = Math.max(1, s.iv * (g === 1 ? 1.2 : g === 2 ? ef : ef * 1.3));
  return { ef, iv, reps: s.reps + 1 };
}
function flash(mid) {
  if (!FC || FC.mid !== (mid || '')) {
    const { due, fresh } = dueCards(mid);
    const q = shuffle(due).concat(fresh.slice(0, mid ? 30 : 15));
    FC = { mid: mid || '', q, i: 0, flip: false, n: q.length, done: 0, again: 0 };
  }
  const back = mid ? `#esc-m-${mid}` : '#escuela', backT = mid ? byId[mid].nombre : 'Escuela';
  if (FC.i >= FC.q.length) {
    const msg = FC.n ? `Repasaste ${FC.done} tarjetas${FC.again ? `; ${FC.again} volvieron a la fila` : ''}.` : 'No tienes tarjetas pendientes. Las que ya viste regresan cuando toca repasarlas.';
    const nxt = Object.values(S.cards).filter((s) => s.due > Date.now()).sort((a, b) => a.due - b.due)[0];
    box().innerHTML = `<a class="back" href="${back}"><svg><use href="#i-back"/></svg>${esc(backT)}</a>
    <div class="score"><div class="big">✓</div><h2 style="margin-top:12px">Listo por hoy</h2><p>${msg}</p>${nxt ? `<p>La siguiente vuelve ${new Date(nxt.due).toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' })}.</p>` : ''}</div>
    <button class="btn" style="margin-top:20px" data-act="fcreset" data-go="${back}">Volver</button>`;
    FC = null; return;
  }
  const id = FC.q[FC.i], { m, c } = card(id), s = S.cards[id];
  box().innerHTML = `
  <a class="back" href="${back}"><svg><use href="#i-back"/></svg>${esc(backT)}</a>
  <div class="qhead"><span>${esc(m.nombre)}${s ? '' : ' · nueva'}</span><span>${FC.i + 1} de ${FC.q.length}</span></div>
  <div class="qbar"><i style="width:${pct(FC.i, FC.q.length)}%"></i></div>
  <div class="fc${FC.flip ? ' flip' : ''}" data-act="flip">
    <div class="fcin">
      <div class="fcf"><small>Pregunta</small><p>${esc(c[0])}</p></div>
      <div class="fcf b"><small>Respuesta</small><p>${esc(c[1])}</p></div>
    </div>
  </div>
  ${FC.flip ? `<div class="grade">${['Otra vez', 'Difícil', 'Bien', 'Fácil'].map((t, g) => `<button data-act="grade" data-g="${g}" style="color:${['var(--bad)', 'var(--warn)', 'var(--acc)', 'var(--good)'][g]}">${t}<small>${ivText(nextIv(s, g).iv)}</small></button>`).join('')}</div>`
    : `<button class="btn gray" data-act="flip">Mostrar respuesta</button>`}`;
}
function grade(g) {
  const id = FC.q[FC.i], r = nextIv(S.cards[id], g);
  r.due = Date.now() + (r.iv ? r.iv * DAY : 10 * 60e3);
  S.cards[id] = r; touchDay(); save();
  if (g === 0) { FC.q.push(id); FC.again++; } else FC.done++;
  FC.i++; FC.flip = false; flash(FC.mid || null);
}

// ---------- quiz y simulacro ----------
let QZ = null, timer = null;
function pickQuiz(mid) {
  if (mid === 'err') return shuffle(Object.keys(S.wrong)).slice(0, 15);
  const m = byId[mid]; return shuffle(m.quiz.map((_, i) => mid + '-' + i)).slice(0, 10);
}
function pickExam() {
  const total = M.reduce((s, m) => s + m.quiz.length, 0), per = M.map((m) => Math.max(3, Math.round(50 * m.quiz.length / total)));
  let sum = per.reduce((a, b) => a + b, 0), k = 0;
  while (sum > 50) { if (per[k % 9] > 3) { per[k % 9]--; sum--; } k++; }
  while (sum < 50) { per[k % 9]++; sum++; k++; }
  return shuffle(M.flatMap((m, j) => shuffle(m.quiz.map((_, i) => m.id + '-' + i)).slice(0, per[j])));
}
function mixOpts(id) { const { q } = ques(id); return shuffle(q.o.map((t, i) => ({ t, ok: i === q.a }))); }

function quiz(mid) {
  if (!QZ || QZ.kind !== 'q' || QZ.mid !== mid) {
    if (mid !== 'err' && !byId[mid]) return home();
    const ids = pickQuiz(mid);
    QZ = { kind: 'q', mid, ids, opts: ids.map(mixOpts), ans: [], i: 0, t0: Date.now() };
  }
  const back = mid === 'err' ? '#escuela' : `#esc-m-${mid}`, backT = mid === 'err' ? 'Escuela' : byId[mid].nombre;
  if (!QZ.ids.length) { box().innerHTML = `<a class="back" href="${back}"><svg><use href="#i-back"/></svg>${esc(backT)}</a><div class="empty"><b>Sin errores pendientes</b>Cuando falles una pregunta aparecerá aquí.</div>`; QZ = null; return; }
  if (QZ.i >= QZ.ids.length) return results();
  const id = QZ.ids[QZ.i], { m, q } = ques(id), a = QZ.ans[QZ.i];
  box().innerHTML = `
  <a class="back" href="${back}"><svg><use href="#i-back"/></svg>${esc(backT)}</a>
  <div class="qhead"><span>${esc(m.nombre)}</span><span>${QZ.i + 1} de ${QZ.ids.length}</span></div>
  <div class="qbar"><i style="width:${pct(QZ.i, QZ.ids.length)}%"></i></div>
  <p class="qq">${esc(q.q)}</p>
  ${QZ.opts[QZ.i].map((o, k) => `<button class="opt${a == null ? '' : o.ok ? ' ok' : a === k ? ' bad' : ''}" data-act="ans" data-k="${k}" ${a != null ? 'disabled' : ''}>${esc(o.t)}</button>`).join('')}
  ${a != null ? `<div class="expl"><b>${QZ.opts[QZ.i][a].ok ? 'Correcto.' : 'Incorrecto.'}</b> ${esc(q.e || '')}</div>
  <button class="btn" data-act="qnext">${QZ.i + 1 < QZ.ids.length ? 'Siguiente' : 'Ver resultado'}</button>` : ''}`;
}

function exam() {
  if (!QZ || QZ.kind !== 'x') {
    box().innerHTML = `
    <a class="back" href="#escuela"><svg><use href="#i-back"/></svg>Escuela</a>
    <div class="pagehead"><h1>Simulacro</h1></div>
    <div class="group">
      <div class="item"><span class="t"><b>50 preguntas</b><small>De las 9 materias, en proporción a su peso en el temario</small></span></div>
      <div class="item"><span class="t"><b>80% para aprobar</b><small>40 aciertos, la misma meta del Art. 12 del reglamento</small></span></div>
      <div class="item"><span class="t"><b>75 minutos</b><small>Al terminar el tiempo se califica lo que lleves</small></span></div>
      <div class="item"><span class="t"><b>Sin pistas</b><small>Las explicaciones salen al final, con tus errores</small></span></div>
    </div>
    <p class="foot">Es práctica. El examen real lo aplica la AFAC con su propio banco de preguntas.</p>
    <button class="btn" data-act="xstart">Empezar</button>`;
    return;
  }
  if (QZ.done) return results();
  const left = Math.max(0, QZ.limit - (Date.now() - QZ.t0) / 1000);
  if (left <= 0) return finishExam();
  const id = QZ.ids[QZ.i], { m, q } = ques(id), a = QZ.ans[QZ.i], answered = QZ.ans.filter((x) => x != null).length;
  box().innerHTML = `
  <div class="qhead"><span>${esc(m.nombre)}</span><span id="xtime">${clock(left)}</span></div>
  <div class="qbar"><i style="width:${pct(answered, QZ.ids.length)}%"></i></div>
  <div class="qhead" style="margin-top:-8px"><span>Pregunta ${QZ.i + 1} de ${QZ.ids.length}</span><span>${answered} respondidas</span></div>
  <p class="qq">${esc(q.q)}</p>
  ${QZ.opts[QZ.i].map((o, k) => `<button class="opt${a === k ? ' sel' : ''}" data-act="xans" data-k="${k}">${esc(o.t)}</button>`).join('')}
  <div class="row2" style="margin-top:6px">
    <button class="btn gray" data-act="xprev" ${QZ.i ? '' : 'disabled'}>Anterior</button>
    ${QZ.i + 1 < QZ.ids.length ? `<button class="btn" data-act="xnext">Siguiente</button>` : `<button class="btn" data-act="xend">Calificar</button>`}
  </div>
  <div class="dots">${QZ.ids.map((_, k) => `<button data-act="xgo" data-k="${k}" class="${k === QZ.i ? 'cur' : ''}${QZ.ans[k] != null ? ' on' : ''}">${k + 1}</button>`).join('')}</div>
  <button class="link" style="display:block;margin:16px auto 0;color:var(--bad)" data-act="xquit">Abandonar simulacro</button>`;
}
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function tick() {
  if (!QZ || QZ.kind !== 'x' || QZ.done) return;
  const left = QZ.limit - (Date.now() - QZ.t0) / 1000;
  const el = $('#xtime'); if (el) { el.textContent = clock(Math.max(0, left)); el.style.color = left < 300 ? 'var(--bad)' : ''; }
  if (left <= 0 && (location.hash === '#esc-ex')) finishExam();
}
function finishExam() { QZ.done = true; QZ.i = QZ.ids.length; results(); }

function results() {
  const ids = QZ.ids, ok = ids.map((id, k) => QZ.ans[k] != null && QZ.opts[k][QZ.ans[k]].ok);
  const nOk = ok.filter(Boolean).length, score = pct(nOk, ids.length), secs = Math.round((Date.now() - QZ.t0) / 1000);
  if (!QZ.saved) {
    QZ.saved = true;
    ids.forEach((id, k) => { if (ok[k]) delete S.wrong[id]; else if (QZ.ans[k] != null || QZ.kind === 'x') S.wrong[id] = (S.wrong[id] || 0) + 1; });
    if (QZ.kind === 'q' && QZ.mid !== 'err') { const r = S.quiz[QZ.mid] || { best: 0, n: 0 }; r.best = Math.max(r.best, score); r.last = score; r.n++; S.quiz[QZ.mid] = r; }
    if (QZ.kind === 'x') {
      const by = {}; ids.forEach((id, k) => { const mid = id.split('-')[0]; by[mid] = by[mid] || [0, 0]; by[mid][1]++; if (ok[k]) by[mid][0]++; });
      S.exams.unshift({ t: Date.now(), score, ok: nOk, n: ids.length, secs, by }); S.exams = S.exams.slice(0, 30);
    }
    touchDay(); save();
  }
  const isX = QZ.kind === 'x', pass = score >= 80;
  const back = isX || QZ.mid === 'err' ? '#escuela' : `#esc-m-${QZ.mid}`;
  let bySubj = '';
  if (isX) {
    const by = S.exams[0].by;
    bySubj = `<div class="gt">Por materia</div><div class="group bars">${M.filter((m) => by[m.id]).map((m) => { const [a, b] = by[m.id]; const p = pct(a, b); return `<div class="bar"><b style="font-weight:500">${esc(m.nombre)}</b><span>${a}/${b}</span><i style="width:${Math.max(3, p)}%;background:${p >= 80 ? 'var(--good)' : p >= 60 ? 'var(--warn)' : 'var(--bad)'}"></i></div>`; }).join('')}</div>`;
  }
  const errs = ids.map((id, k) => ({ id, k })).filter((x) => !ok[x.k]);
  box().innerHTML = `
  <a class="back" href="${back}"><svg><use href="#i-back"/></svg>Volver</a>
  <div class="score"><div class="big" style="color:${pass ? 'var(--good)' : 'var(--bad)'}">${score}%</div>
  <h2 style="margin-top:10px">${isX ? (pass ? 'Aprobado' : 'No aprobado') : pass ? 'Bien hecho' : 'Sigue practicando'}</h2>
  <p>${nOk} de ${ids.length} correctas · ${clock(secs)} min${isX ? ' · se necesita 80%' : ''}</p></div>
  ${bySubj}
  ${errs.length ? `<div class="gt">Tus errores</div>${errs.map(({ id, k }) => { const { m, q } = ques(id), a = QZ.ans[k]; return `<div class="expl" style="color:var(--ink)"><small style="color:var(--ink2);font-weight:600">${esc(m.nombre)}</small><p style="margin:4px 0 8px;font-weight:600">${esc(q.q)}</p>${a != null ? `<p style="margin:0;color:var(--bad)">Tu respuesta: ${esc(QZ.opts[k][a].t)}</p>` : '<p style="margin:0;color:var(--bad)">Sin responder</p>'}<p style="margin:2px 0 6px;color:var(--good)">Correcta: ${esc(q.o[q.a])}</p><p style="margin:0;color:var(--ink2)">${esc(q.e || '')}</p></div>`; }).join('')}` : ''}
  <div class="row2" style="margin-top:8px"><button class="btn gray" data-act="qback" data-go="${back}">Listo</button><button class="btn" data-act="qagain">${isX ? 'Otro simulacro' : 'Otra ronda'}</button></div>`;
  top0();
}

// ---------- METAR / TAF ----------
const ELEV = { MMMX: 7316, MMSM: 7369, MMTO: 8466, MMPB: 7361, MMQT: 6296, MMCB: 4277, MMGL: 5016, MMMY: 1278, MMUN: 22, MMTJ: 489, MMPR: 23, MMSD: 358, MMMD: 38, MMAA: 16, MMOX: 4987, MMLO: 5956, MMHO: 627, MMCU: 4462 };
const COVER = { FEW: 'Pocas', SCT: 'Dispersas', BKN: 'Fragmentadas', OVC: 'Cubierto', VV: 'Cielo oculto' };
const parseMetar = window.Nucleo.parseMetar; // el mismo lector para radar, ATIS y escuela
function obsDate(m) {
  if (!m.time) return null;
  const d = new Date(); const dd = +m.time.slice(0, 2), hh = +m.time.slice(2, 4), mm = +m.time.slice(4, 6);
  let x = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), dd, hh, mm);
  if (x > Date.now() + DAY) x = Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - 1, dd, hh, mm);
  return x;
}
const localT = (ms) => window.Nucleo.hora(ms) + ' (' + window.Nucleo.zulu(ms) + ')';
function densAlt(elev, inhg, T) {
  if (elev == null || inhg == null || T == null) return null;
  const pa = elev + (29.92 - inhg) * 1000, isa = 15 - 2 * pa / 1000, da = pa + 120 * (T - isa);
  return { pa: Math.round(pa), isa: +isa.toFixed(1), da: Math.round(da) };
}
const rh = (T, Td) => Math.round(100 * Math.exp(17.625 * Td / (243.04 + Td)) / Math.exp(17.625 * T / (243.04 + T)));
const CATTXT = { VFR: 'Visual: techo arriba de 3,000 ft y más de 5 millas', MVFR: 'Visual marginal: techo de 1,000 a 3,000 ft o 3 a 5 millas', IFR: 'Instrumentos: techo de 500 a 999 ft o 1 a 3 millas', LIFR: 'Instrumentos bajo: techo debajo de 500 ft o menos de 1 milla' };
const visTxt = (m) => m.cavok ? 'CAVOK (10 km o más, sin nubes bajas)' : m.vis == null ? '—' : m.visM ? (m.visM >= 9999 ? '10 km o más' : n0(m.visM) + ' m') : (m.visPlus ? 'Más de ' : '') + (m.vis >= 10 ? '10 SM o más' : n0(m.vis, m.vis < 1 ? 2 : 1) + ' SM') + (m.vis < 10 ? ` (${n0(m.vis * 1.609, 1)} km)` : '');
const windTxt = (m) => m.wspd == null ? '—' : m.wspd === 0 ? 'Calma' : `${m.wdir === 'VRB' ? 'Variable' : String(m.wdir).padStart(3, '0') + '°'} a ${m.wspd} kt${m.wgst ? `, ráfagas ${m.wgst}` : ''}`;

function decodeHTML(m, elev, name, when) {
  const da = densAlt(elev?.ft, m.inhg, m.temp);
  const obs = when || obsDate(m);
  return `<div class="metar">
    <div style="display:flex;align-items:center;justify-content:space-between;gap:10px">
      <div><b style="font-size:18px">${esc(m.icao || '')}</b>${name ? `<small style="display:block;color:var(--ink2)">${esc(name)}</small>` : ''}</div>
      <span class="cat ${m.cat}">${m.cat}</span></div>
    <code>${esc(m.raw)}</code>
    <p style="margin:0 0 10px;font-size:14px;color:var(--ink2)">${esc(m.nil ? 'La estación no mandó reporte esta hora' : CATTXT[m.cat] || 'Faltan datos para clasificarlo')}${obs ? ` · observado a las ${localT(obs)}` : ''}</p>
    <div class="dec">
      <div><small>Viento</small><b>${esc(windTxt(m))}</b>${m.wvar ? `<small>varía de ${m.wvar[0]}° a ${m.wvar[1]}°</small>` : ''}</div>
      <div><small>Visibilidad</small><b>${esc(visTxt(m))}</b></div>
      <div><small>Techo</small><b>${m.ceil != null ? n0(m.ceil) + ' ft' : 'Sin techo'}</b></div>
      <div><small>Nubes</small><b>${m.clouds.length ? m.clouds.map((c) => `${COVER[c.c]}${c.b != null ? ' ' + n0(c.b) : ''}${c.t ? ' ' + c.t : ''}`).join(', ') : m.clear || m.cavok ? 'Despejado' : '—'}</b></div>
      <div><small>Temperatura / rocío</small><b>${m.temp != null ? `${m.temp}° / ${m.dew ?? '—'}°` : '—'}</b>${m.temp != null && m.dew != null ? `<small>humedad ${rh(m.temp, m.dew)}%, diferencia ${m.temp - m.dew}°</small>` : ''}</div>
      <div><small>Altímetro</small><b>${m.inhg ? `${m.inhg.toFixed(2)} inHg` : '—'}</b>${m.hpa ? `<small>${m.hpa} hPa</small>` : ''}</div>
      ${m.wx.length ? `<div style="grid-column:1/-1"><small>Fenómenos</small><b>${esc(m.wx.join(' · '))}</b></div>` : ''}
      ${da ? `<div style="grid-column:1/-1"><small>Altitud densidad ${elev.aprox ? '(elevación aproximada)' : ''}</small><b>${n0(da.da)} ft</b><small>Elevación ${n0(elev.ft)} ft · altitud presión ${n0(da.pa)} ft · ISA ahí ${da.isa}° y hace ${m.temp}°. ${da.da - elev.ft > 1500 ? 'El avión rinde como si estuviera mucho más alto: más carrera de despegue y menos ascenso.' : ''}</small></div>` : ''}
      ${m.rmk ? `<div style="grid-column:1/-1"><small>Observaciones</small><b style="font-weight:500">${esc(m.rmk)}</b></div>` : ''}
    </div></div>`;
}
function tafHTML(raw) {
  if (!raw) return '';
  const parts = raw.replace(/\s+/g, ' ').trim().split(/ (?=FM\d{6}|BECMG |TEMPO |PROB\d{2} )/);
  const lab = (p) => {
    let w;
    if ((w = p.match(/^FM(\d{2})(\d{2})(\d{2})/))) return `Desde el día ${+w[1]} a las ${w[2]}:${w[3]}Z`;
    if ((w = p.match(/^BECMG (\d{2})(\d{2})\/(\d{2})(\d{2})/))) return `Cambia entre ${w[2]}Z y ${w[4]}Z`;
    if ((w = p.match(/^TEMPO (\d{2})(\d{2})\/(\d{2})(\d{2})/))) return `Ratos, de ${w[2]}Z a ${w[4]}Z`;
    if ((w = p.match(/^PROB(\d{2})(?: TEMPO)? (\d{2})(\d{2})\/(\d{2})(\d{2})/))) return `${w[1]}% de probabilidad, ${w[3]}Z a ${w[5]}Z`;
    return 'Pronóstico base';
  };
  return `<div class="gt">Pronóstico TAF</div><div class="group">${parts.map((p) => `<div class="item" style="display:block"><small style="color:var(--ink2);font-size:13px">${esc(lab(p))}</small><div style="font:14px/1.45 ui-monospace,'SF Mono',Menlo,monospace;overflow-wrap:anywhere">${esc(p)}</div></div>`).join('')}</div><p class="foot">Hora Z = UTC. En el centro de México resta 6 horas.</p>`;
}

let WXD = null; // último clima recibido
async function weather() {
  const ap = window.AEROPUERTOS_MX || [];
  const name = (ap.find((a) => a[0] === S.icao) || [])[1] || '';
  box().innerHTML = `
  <a class="back" href="#escuela"><svg><use href="#i-back"/></svg>Escuela</a>
  <div class="pagehead"><h1>METAR en vivo</h1></div>
  <form class="row2" id="wxf" style="grid-template-columns:minmax(0,1fr) auto;margin-bottom:10px"><input class="inp" style="background:var(--surface)" id="wxi" value="${esc(S.icao)}" maxlength="4" autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="Código OACI, p. ej. MMMX"><button class="btn" style="width:auto;padding:0 18px">Ver</button></form>
  <div class="chips wxchips" style="padding:0 0 14px;flex-wrap:nowrap;overflow-x:auto">${ap.map(([c, n]) => `<button class="chip${c === S.icao ? ' on' : ''}" data-act="wxap" data-c="${c}" title="${esc(n)}">${c}</button>`).join('')}</div>
  <div id="wxout"><div class="metar"><p style="margin:0;color:var(--ink2)">Cargando ${esc(S.icao)}${name ? ' · ' + esc(name) : ''}…</p></div></div>
  <div class="gt">Decodificar cualquier METAR</div>
  <div class="tool"><textarea class="inp" id="wxraw" rows="3" style="font:14px var(--mono);resize:vertical" placeholder="Pega un METAR"></textarea>
  <div class="chips" style="padding:10px 0 0">${E.metarEjemplos.map((x, k) => `<button class="chip" data-act="wxex" data-k="${k}">Ejemplo ${k + 1}</button>`).join('')}</div>
  <button class="btn gray" style="margin-top:10px" data-act="wxdec">Decodificar</button><div id="wxdecout" style="margin-top:12px"></div></div>
  <p class="foot" style="margin-top:12px">Datos de aviationweather.gov (NOAA). Sirven para estudiar, no para planear un vuelo real: para eso usa los medios oficiales de SENEAM.</p>`;
  const icao = S.icao;
  try {
    const j = await window.Cabina.api({ a: 'wx', ids: icao });
    if (S.icao !== icao || !$('#wxout')) return;
    const ms = Array.isArray(j.metar) ? j.metar : [], tf = Array.isArray(j.taf) ? j.taf : [];
    if (!ms.length) { $('#wxout').innerHTML = `<div class="metar"><b>${esc(icao)} no tiene METAR reciente</b><p style="margin:6px 0 0;color:var(--ink2)">Revisa el código. Algunos aeropuertos chicos no reportan o solo reportan de día.</p></div>`; return; }
    const lastM = ms[0], m = parseMetar(lastM.rawOb);
    const ft = lastM.elev != null ? Math.round(lastM.elev * 3.28084) : ELEV[icao];
    const elev = ft != null ? { ft, aprox: lastM.elev == null } : null;
    WXD = { m, elev, name: lastM.name || name };
    const when = lastM.obsTime ? lastM.obsTime * 1000 : null;
    $('#wxout').innerHTML = decodeHTML(m, elev, name || (lastM.name || '').replace(/, MX$/, ''), when)
      + `<div class="row2" style="margin-bottom:22px"><button class="btn" data-act="wxquiz">Practicar con este METAR</button><button class="btn gray" data-act="wxwind">Viento cruzado</button></div>`
      + (ms.length > 1 ? `<div class="gt">Horas anteriores</div><div class="group">${ms.slice(1, 6).map((x) => { const p = parseMetar(x.rawOb); return `<div class="item" style="display:block"><span class="cat ${p.cat}" style="font-size:11px;padding:2px 7px">${p.cat}</span> <small style="color:var(--ink2)">${x.obsTime ? localT(x.obsTime * 1000) : ''}</small><div style="font:13px/1.45 var(--mono);overflow-wrap:anywhere;margin-top:4px">${esc(x.rawOb)}</div></div>`; }).join('')}</div>` : '')
      + tafHTML(tf[0]?.rawTAF);
  } catch (e) {
    if (!$('#wxout')) return;
    $('#wxout').innerHTML = `<div class="metar"><b>No se pudo traer el clima</b><p style="margin:6px 0 10px;color:var(--ink2)">Revisa tu conexión. Mientras, practica con un METAR de ejemplo.</p><button class="btn gray" data-act="wxex" data-k="0">Usar un ejemplo</button></div>`;
  }
}

// Preguntas generadas desde un METAR real
let WQ = null;
function buildMQ(m) {
  const out = [], add = (q, right, wrongs, e) => { const o = shuffle([right, ...shuffle([...new Set(wrongs.filter((w) => w !== right))]).slice(0, 3)]); out.push({ q, o, a: o.indexOf(right), e }); };
  if (m.wspd > 0 && m.wdir !== 'VRB') add(`En ${m.icao}, ¿de dónde sopla el viento y con qué fuerza?`, windTxt(m), [windTxt({ ...m, wdir: (m.wdir + 180) % 360 || 360 }), windTxt({ ...m, wspd: m.wspd + 10 }), windTxt({ ...m, wdir: (m.wdir + 90) % 360 || 360 }), windTxt({ ...m, wdir: (m.wdir + 270) % 360 || 360 })], 'Los tres primeros dígitos dicen de dónde viene, en grados verdaderos; los siguientes son nudos. G marca ráfagas.');
  if (m.vis != null) add('¿Qué visibilidad reporta?', visTxt(m), ['1/4 SM (0.4 km)', '3 SM (4.8 km)', '10 SM o más', '800 m', '5 SM (8 km)', '10 km o más'], 'SM son millas terrestres. 9999 quiere decir 10 km o más.');
  add('¿Dónde está el techo?', m.ceil != null ? n0(m.ceil) + ' ft' : 'Sin techo', ['Sin techo', ...[300, 1000, 2500, 3000, 8000].map((x) => n0(x) + ' ft')], 'El techo es la capa más baja reportada como BKN, OVC o VV. FEW y SCT no cuentan.');
  if (CATTXT[m.cat]) add('¿Qué categoría de vuelo es?', m.cat, ['VFR', 'MVFR', 'IFR', 'LIFR'], CATTXT[m.cat] + '.');
  if (m.inhg) add('¿Qué ajuste altimétrico pones?', `${m.inhg.toFixed(2)} inHg`, [`${(m.inhg + 0.1).toFixed(2)} inHg`, '29.92 inHg', `${(m.inhg - 0.05).toFixed(2)} inHg`, `${(m.inhg + 0.3).toFixed(2)} inHg`], 'Abajo de la altitud de transición (18,500 ft en México) usas el QNH que da el METAR.');
  if (m.temp != null && m.dew != null) { const s = m.temp - m.dew; add('¿Cuántos grados separan la temperatura del punto de rocío?', `${s}°`, [`${s + 3}°`, `${Math.max(0, s - 2)}°`, `${m.temp}°`, `${s + 8}°`, `${s + 5}°`], s <= 3 ? 'Con 3° o menos, vigila niebla o nubes bajas.' : 'Con esta diferencia no se espera niebla pronto.'); }
  return out;
}
function mquiz() {
  const w = WQ;
  if (w.i >= w.qs.length) {
    const ok = w.ans.filter((a, k) => a === w.qs[k].a).length;
    box().innerHTML = `<a class="back" href="#esc-wx"><svg><use href="#i-back"/></svg>METAR</a><div class="score"><div class="big">${ok}/${w.qs.length}</div><p>${ok === w.qs.length ? 'Lo leíste completo.' : 'Revisa el decodificado y vuelve a intentar con otro aeropuerto.'}</p></div><code style="display:block;font:14px/1.5 var(--mono);background:var(--surface);border-radius:12px;padding:12px;margin:10px 0 16px;overflow-wrap:anywhere">${esc(w.m.raw)}</code><button class="btn" data-go="#esc-wx">Volver al METAR</button>`;
    touchDay(); save(); return;
  }
  const q = w.qs[w.i], a = w.ans[w.i];
  box().innerHTML = `<a class="back" href="#esc-wx"><svg><use href="#i-back"/></svg>METAR</a>
  <div class="qhead"><span>Lectura de METAR</span><span>${w.i + 1} de ${w.qs.length}</span></div>
  <div class="qbar"><i style="width:${pct(w.i, w.qs.length)}%;background:#30b0c7"></i></div>
  <code style="display:block;font:14px/1.5 var(--mono);background:var(--surface);border-radius:12px;padding:12px;margin:0 0 14px;overflow-wrap:anywhere">${esc(w.m.raw)}</code>
  <p class="qq">${esc(q.q)}</p>
  ${q.o.map((o, k) => `<button class="opt${a == null ? '' : k === q.a ? ' ok' : a === k ? ' bad' : ''}" data-act="mans" data-k="${k}" ${a != null ? 'disabled' : ''}>${esc(o)}</button>`).join('')}
  ${a != null ? `<div class="expl"><b>${a === q.a ? 'Correcto.' : 'Incorrecto.'}</b> ${esc(q.e)}</div><button class="btn" data-act="mnext">${w.i + 1 < w.qs.length ? 'Siguiente' : 'Ver resultado'}</button>` : ''}`;
}

// ---------- calculadoras ----------
let TOOL = 'xw';
const T = Object.assign({ rwy: '05', wd: 30, ws: 12, wg: '', elev: 7316, alt: 30.12, temp: 24, tas: 105, tc: 90, twd: 270, tws: 20, dist: 120, burn: 8.5, var: 0 }, store.get('tools', {}));
function tools() {
  box().innerHTML = `
  <a class="back" href="#escuela"><svg><use href="#i-back"/></svg>Escuela</a>
  <div class="pagehead"><h1>Calculadoras</h1></div>
  <div class="seg">${[['xw', 'Cruzado'], ['da', 'Densidad'], ['e6b', 'E6B'], ['cv', 'Unidades']].map(([k, t]) => `<button data-act="tool" data-k="${k}" class="${TOOL === k ? 'on' : ''}">${t}</button>`).join('')}</div>
  <div id="toolbox"></div>`;
  renderTool();
}
const fld = (id, label, val) => `<label>${label}<input class="inp" data-t="${id}" type="text" inputmode="decimal" value="${esc(val)}"></label>`;
function renderTool() {
  const b = $('#toolbox'); if (!b) return;
  if (TOOL === 'xw') b.innerHTML = `<div class="tool"><h3>Componentes del viento</h3><p>Escribe la pista y el viento del METAR. Calcula el viento cruzado y si lo tienes de frente o de cola.</p>
    <div class="fields">${fld('rwy', 'Pista', T.rwy)}${fld('wd', 'Viento de (°)', T.wd)}${fld('ws', 'Velocidad (kt)', T.ws)}</div>
    <div class="fields" style="grid-template-columns:minmax(0,1fr) minmax(0,2fr)">${fld('wg', 'Ráfaga (kt)', T.wg)}<div></div></div>
    ${WXD?.m?.wspd != null ? `<button class="chip" style="margin-bottom:12px" data-act="xwfill">Usar el viento de ${esc(WXD.m.icao)}</button>` : ''}
    <div id="xwout"></div></div>`;
  if (TOOL === 'da') b.innerHTML = `<div class="tool"><h3>Altitud densidad</h3><p>La altura a la que "siente" estar el avión. Con calor y altura el motor, la hélice y el ala rinden menos.</p>
    <div class="fields">${fld('elev', 'Elevación (ft)', T.elev)}${fld('alt', 'Altímetro (inHg)', T.alt)}${fld('temp', 'Temperatura (°C)', T.temp)}</div>
    ${WXD?.m?.inhg ? `<button class="chip" style="margin-bottom:12px" data-act="dafill">Usar datos de ${esc(WXD.m.icao)}</button>` : ''}
    <div id="daout"></div></div>`;
  if (TOOL === 'e6b') b.innerHTML = `<div class="tool"><h3>Triángulo de viento</h3><p>Lo que harías con la computadora de vuelo E6B: corrección por viento, rumbo, velocidad sobre el terreno, tiempo y combustible.</p>
    <div class="fields">${fld('tas', 'TAS (kt)', T.tas)}${fld('tc', 'Curso verdadero', T.tc)}${fld('var', 'Variación (E +)', T.var)}</div>
    <div class="fields">${fld('twd', 'Viento de (°)', T.twd)}${fld('tws', 'Viento (kt)', T.tws)}${fld('dist', 'Distancia (NM)', T.dist)}</div>
    <div class="fields" style="grid-template-columns:minmax(0,1fr) minmax(0,2fr)">${fld('burn', 'Consumo (gal/h)', T.burn)}<div></div></div>
    <div id="e6bout"></div></div>`;
  if (TOOL === 'cv') b.innerHTML = `<div class="tool"><h3>Conversiones</h3><p>Escribe en cualquier lado.</p>${[['kt', 'km/h', 1.852], ['ft', 'm', 0.3048], ['NM', 'km', 1.852], ['inHg', 'hPa', 33.8639], ['gal', 'L', 3.78541], ['lb', 'kg', 0.453592]].map(([a, c, f]) => `<div class="fields" style="grid-template-columns:minmax(0,1fr) minmax(0,1fr)"><label>${a}<input class="inp" type="text" inputmode="decimal" data-cv="${f}" data-side="a" placeholder="${a}"></label><label>${c}<input class="inp" type="text" inputmode="decimal" data-cv="${f}" data-side="b" placeholder="${c}"></label></div>`).join('')}
    <div class="fields" style="grid-template-columns:minmax(0,1fr) minmax(0,1fr)"><label>°C<input class="inp" type="text" inputmode="decimal" data-temp="c" placeholder="°C"></label><label>°F<input class="inp" type="text" inputmode="decimal" data-temp="f" placeholder="°F"></label></div></div>`;
  calc();
}
const num = (v) => { const x = parseFloat(String(v).replace(',', '.')); return isNaN(x) ? null : x; };
function windSVG(rh, wd, xw, hw) {
  const cx = 100, cy = 100, R = 84;
  const pt = (a, r) => [cx + r * Math.sin(a * Math.PI / 180), cy - r * Math.cos(a * Math.PI / 180)];
  const [ax, ay] = pt(wd, R - 4), [bx, by] = pt(wd, 34);
  const ticks = Array.from({ length: 36 }, (_, k) => { const [x1, y1] = pt(k * 10, R), [x2, y2] = pt(k * 10, k % 9 ? R - 5 : R - 10); return `<line style="stroke:var(--line2)" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke-width="${k % 9 ? 1 : 2}"/>`; }).join('');
  return `<svg class="wind" viewBox="0 0 200 200">
    <circle style="fill:var(--sunk);stroke:var(--line)" cx="100" cy="100" r="${R}"/>${ticks}
    ${['N', 'E', 'S', 'O'].map((t, k) => { const [x, y] = pt(k * 90, R - 20); return `<text style="fill:var(--ink3)" x="${x}" y="${y + 4}" text-anchor="middle" font-size="11" font-weight="600">${t}</text>`; }).join('')}
    <g transform="rotate(${rh} 100 100)"><rect style="fill:var(--ink)" x="91" y="40" width="18" height="120" rx="3"/><line style="stroke:var(--bg)" x1="100" y1="48" x2="100" y2="152" stroke-dasharray="7 6" stroke-width="1.6"/>
    <text style="fill:var(--bg)" x="100" y="${153}" text-anchor="middle" font-size="9" font-weight="700">${String(Math.round(rh / 10) || 36).padStart(2, '0')}</text></g>
    <defs><marker id="ah" markerUnits="userSpaceOnUse" markerWidth="14" markerHeight="14" refX="7" refY="7" orient="auto"><path style="fill:var(--acc)" d="M0,1 L14,7 L0,13 z"/></marker></defs>
    <line style="stroke:var(--acc)" x1="${ax}" y1="${ay}" x2="${bx}" y2="${by}" stroke-width="3.5" stroke-linecap="round" marker-end="url(#ah)"/>
  </svg>`;
}
function calc() {
  if (TOOL === 'xw' && $('#xwout')) {
    const r = num(T.rwy), wd = num(T.wd), ws = num(T.ws), wg = num(T.wg);
    if (r == null || wd == null || ws == null || r < 1 || r > 36) { $('#xwout').innerHTML = '<p style="color:var(--ink2);margin:0">Pista de 01 a 36.</p>'; return; }
    const rh = r * 10, comp = (s) => { const a = (wd - rh) * Math.PI / 180; return { xw: s * Math.sin(a), hw: s * Math.cos(a) }; };
    const c = comp(ws), cg = wg ? comp(wg) : null;
    const side = c.xw > 0.5 ? 'desde la derecha' : c.xw < -0.5 ? 'desde la izquierda' : '';
    const opp = String((r + 18 - 1) % 36 + 1).padStart(2, '0');
    $('#xwout').innerHTML = windSVG(rh, wd, c.xw, c.hw) + `<div class="out">
      <div><small>Viento cruzado</small><b>${n0(Math.abs(c.xw))} kt</b><small>${side}${cg ? ` · con ráfaga ${n0(Math.abs(cg.xw))} kt` : ''}</small></div>
      <div><small>${c.hw >= 0 ? 'Viento de frente' : 'Viento de cola'}</small><b style="color:${c.hw < 0 ? 'var(--bad)' : ''}">${n0(Math.abs(c.hw))} kt</b>${cg ? `<small>con ráfaga ${n0(Math.abs(cg.hw))} kt</small>` : ''}</div></div>
      <p style="margin:12px 0 0;font-size:14px;color:var(--ink2)">${c.hw < -1 ? `Con viento de cola conviene la pista ${opp}. ` : ''}Compara el cruzado con la "componente de viento cruzado demostrada" del manual de tu avión (en un Cessna 172 son 15 kt).</p>`;
  }
  if (TOOL === 'da' && $('#daout')) {
    const d = densAlt(num(T.elev), num(T.alt), num(T.temp));
    $('#daout').innerHTML = d ? `<div class="out"><div><small>Altitud presión</small><b>${n0(d.pa)} ft</b></div><div><small>Altitud densidad</small><b>${n0(d.da)} ft</b></div><div><small>Temperatura ISA</small><b>${d.isa}°C</b></div><div><small>Desviación ISA</small><b>${d.isa <= num(T.temp) ? '+' : ''}${n0(num(T.temp) - d.isa, 1)}°</b></div></div>
      <p style="margin:12px 0 0;font-size:14px;color:var(--ink2)">AP = elevación + (29.92 − altímetro) × 1000. AD = AP + 120 × (T − ISA). Para la carrera de despegue usa las tablas del manual de tu avión con estos valores.</p>` : '';
  }
  if (TOOL === 'e6b' && $('#e6bout')) {
    const tas = num(T.tas), tc = num(T.tc), wd = num(T.twd), ws = num(T.tws), dist = num(T.dist), burn = num(T.burn), vr = num(T.var) || 0;
    if (!tas || tc == null || wd == null || ws == null) { $('#e6bout').innerHTML = ''; return; }
    const a = (wd - tc) * Math.PI / 180, sw = ws * Math.sin(a) / tas;
    if (Math.abs(sw) >= 1) { $('#e6bout').innerHTML = '<p style="color:var(--bad);margin:0">El viento es más fuerte que tu velocidad: no hay solución.</p>'; return; }
    const wca = Math.asin(sw) * 180 / Math.PI, th = (tc + wca + 360) % 360, gs = tas * Math.cos(Math.asin(sw)) - ws * Math.cos(a);
    if (gs < 1) { $('#e6bout').innerHTML = '<p style="color:var(--bad);margin:0">Con ese viento de frente no avanzas: tu velocidad sobre el terreno sería cero o hacia atrás.</p>'; return; }
    const mh = (th - vr + 360) % 360, hrs = dist ? dist / gs : null, mins = hrs ? Math.round(hrs * 60) : 0;
    $('#e6bout').innerHTML = `<div class="out">
      <div><small>Corrección</small><b>${wca >= 0 ? '+' : ''}${n0(wca)}°</b><small>${wca > 0.5 ? 'a la derecha' : wca < -0.5 ? 'a la izquierda' : 'casi nada'}</small></div>
      <div><small>Rumbo magnético</small><b>${String(Math.round(mh) || 360).padStart(3, '0')}°</b><small>verdadero ${String(Math.round(th) || 360).padStart(3, '0')}°</small></div>
      <div><small>Velocidad terreno</small><b>${n0(gs)} kt</b></div>
      <div><small>Tiempo</small><b>${hrs ? `${Math.floor(mins / 60)}:${String(mins % 60).padStart(2, '0')}` : '—'}</b><small>${hrs && burn ? `${n0(hrs * burn, 1)} gal, ${n0(hrs * burn * 3.785, 1)} L` : ''}</small></div></div>
      <p style="margin:12px 0 0;font-size:14px;color:var(--ink2)">Variación este se resta, oeste se suma. Agrega la reserva que pide el reglamento para VFR antes de decidir cuánto cargar.</p>`;
  }
}

// ---------- eventos ----------
document.addEventListener('click', (ev) => {
  const el = ev.target.closest('#esc [data-act], #esc [data-go]'); if (!el) return;
  const act = el.dataset.act;
  if (!act && el.dataset.go) { ev.preventDefault(); go(el.dataset.go); return; }
  switch (act) {
    case 'seg': SEG = el.dataset.k; home(); top0(); break;
    case 'read': S.read[el.dataset.id] = Date.now(); touchDay(); save(); go(el.dataset.next); break;
    case 'flip': if (FC && !FC.flip) { FC.flip = true; flash(FC.mid || null); } break;
    case 'grade': grade(+el.dataset.g); break;
    case 'fcreset': FC = null; go(el.dataset.go); break;
    case 'ans': if (QZ.ans[QZ.i] == null) { QZ.ans[QZ.i] = +el.dataset.k; quiz(QZ.mid); } break;
    case 'qnext': QZ.i++; quiz(QZ.mid); top0(); break;
    case 'qback': QZ = null; go(el.dataset.go); break;
    case 'qagain': { const k = QZ.kind, mid = QZ.mid; QZ = null; if (k === 'x') { startExam(); } else quiz(mid); top0(); break; }
    case 'xstart': startExam(); break;
    case 'xans': QZ.ans[QZ.i] = +el.dataset.k; exam(); break;
    case 'xnext': QZ.i++; exam(); top0(); break;
    case 'xprev': QZ.i = Math.max(0, QZ.i - 1); exam(); top0(); break;
    case 'xgo': QZ.i = +el.dataset.k; exam(); top0(); break;
    case 'xend': { const left = QZ.ids.length - QZ.ans.filter((x) => x != null).length; if (left && !confirm(`Te faltan ${left} preguntas. ¿Calificar de todos modos?`)) break; finishExam(); break; }
    case 'xquit': if (confirm('¿Abandonar el simulacro? No se guarda.')) { QZ = null; go('#escuela'); } break;
    case 'wxap': S.icao = el.dataset.c; save(); weather(); break;
    case 'wxex': { const r = E.metarEjemplos[+el.dataset.k]; const t = $('#wxraw'); if (t) { t.value = r; decodeRaw(); } break; }
    case 'wxdec': decodeRaw(); break;
    case 'wxquiz': if (WXD) { WQ = { m: WXD.m, qs: buildMQ(WXD.m), i: 0, ans: [] }; mquiz(); top0(); } break;
    case 'wxquizraw': { const m = parseMetar($('#wxraw').value); WQ = { m, qs: buildMQ(m), i: 0, ans: [] }; mquiz(); top0(); break; }
    case 'mans': if (WQ.ans[WQ.i] == null) { WQ.ans[WQ.i] = +el.dataset.k; mquiz(); } break;
    case 'mnext': WQ.i++; mquiz(); break;
    case 'wxwind': if (WXD?.m) { fillWind(); TOOL = 'xw'; go('#esc-tools'); } break;
    case 'tool': TOOL = el.dataset.k; tools(); break;
    case 'xwfill': fillWind(); renderTool(); break;
    case 'dafill': if (WXD?.m) { Object.assign(T, { elev: WXD.elev?.ft ?? T.elev, alt: WXD.m.inhg, temp: WXD.m.temp }); store.set('tools', T); renderTool(); } break;
  }
});
function fillWind() {
  const m = WXD.m; if (m.wdir === 'VRB' || m.wspd == null) return;
  T.wd = m.wdir; T.ws = m.wspd; T.wg = m.wgst || '';
  // elige la pista con más viento de frente si el aeropuerto está en la lista corta
  const RW = { MMMX: ['05', '23'], MMTO: ['15', '33'], MMGL: ['10', '28'], MMMY: ['11', '29'], MMUN: ['12', '30'], MMSM: ['04', '22'], MMQT: ['09', '27'], MMPB: ['17', '35'] }[m.icao];
  if (RW) T.rwy = RW.map((r) => [r, Math.cos((m.wdir - +r * 10) * Math.PI / 180)]).sort((a, b) => b[1] - a[1])[0][0];
  store.set('tools', T);
}
function decodeRaw() {
  const raw = ($('#wxraw')?.value || '').trim(); const out = $('#wxdecout'); if (!out) return;
  if (!raw) { out.innerHTML = ''; return; }
  const m = parseMetar(raw);
  const ft = ELEV[m.icao];
  WXD = { m, elev: ft != null ? { ft, aprox: true } : null, name: '' };
  out.innerHTML = decodeHTML(m, WXD.elev, '', null).replace('class="metar"', 'class="metar" style="padding:0;margin:0"') + `<button class="btn gray" style="margin-top:10px" data-act="wxquizraw">Practicar con este METAR</button>`;
}
document.addEventListener('input', (ev) => {
  const el = ev.target;
  if (el.closest && el.closest('#toolbox')) {
    if (el.dataset.t) { T[el.dataset.t] = el.value; store.set('tools', T); calc(); }
    if (el.dataset.cv) { const f = +el.dataset.cv, v = num(el.value), other = el.closest('.fields').querySelector(`[data-side="${el.dataset.side === 'a' ? 'b' : 'a'}"]`); other.value = v == null ? '' : n0(el.dataset.side === 'a' ? v * f : v / f, 2).replace(/,/g, ''); }
    if (el.dataset.temp) { const v = num(el.value), other = el.closest('.fields').querySelector(`[data-temp="${el.dataset.temp === 'c' ? 'f' : 'c'}"]`); other.value = v == null ? '' : (el.dataset.temp === 'c' ? v * 9 / 5 + 32 : (v - 32) * 5 / 9).toFixed(1); }
  }
});
document.addEventListener('submit', (ev) => {
  if (ev.target.id !== 'wxf') return; ev.preventDefault();
  const v = ($('#wxi').value || '').trim().toUpperCase();
  if (/^[A-Z0-9]{4}$/.test(v)) { S.icao = v; save(); weather(); }
});
function startExam() {
  const ids = pickExam();
  QZ = { kind: 'x', ids, opts: ids.map(mixOpts), ans: [], i: 0, t0: Date.now(), limit: 75 * 60 };
  clearInterval(timer); timer = setInterval(tick, 1000);
  if (location.hash !== '#esc-ex') location.hash = '#esc-ex'; else exam();
  top0();
}

// ---------- router interno ----------
// «Escuela» de una herramienta regresa a la materia o lección desde la que se abrió
let VOLVER = null;
new MutationObserver(() => { const a = VOLVER && box().querySelector('.back[href="#escuela"]'); if (a) { a.setAttribute('href', VOLVER[0]); a.lastChild.textContent = VOLVER[1]; } }).observe(box(), { childList: true });
function show(h) {
  h = h || 'escuela'; { const w = h.match(/^esc-([ml])-(\w+?)(?:-(\d+))?$/), m = w && byId[w[2]]; if (h === 'escuela') VOLVER = null; else if (m && w[1] === 'm') VOLVER = ['#' + h, m.nombre]; else if (m && m.lecciones[+w[3]]) VOLVER = ['#' + h, m.lecciones[+w[3]].t]; }
  window.Tablero?.stop();
  let w;
  if (h === 'escuela') { FC = null; if (QZ && (QZ.kind === 'q' || QZ.done)) QZ = null; home(); }
  else if ((w = h.match(/^esc-m-(\w+)$/))) subject(w[1]);
  else if ((w = h.match(/^esc-l-(\w+)-(\d+)$/))) { lesson(w[1], +w[2]); const r = lecVuelo(w[1] + '-' + w[2]); if (r && S.vioVuelo !== r.t) { S.vioVuelo = r.t; save(); $('#esc .vlec')?.scrollIntoView({ block: 'center' }); return; } } // recién aterrizado: directo al resultado
  else if ((w = h.match(/^esc-fc(?:-(\w+))?$/))) flash(w[1] || null);
  else if ((w = h.match(/^esc-q-(\w+)$/))) quiz(w[1]);
  else if (h === 'esc-ex') exam();
  else if (h === 'esc-wx') weather();
  else if (h === 'esc-tools') tools();
  else if (h === 'esc-plan' && window.Cielo) { window.Cielo.plan(); top0(); return; }
  else if (h.startsWith('esc-panel') && window.Tablero) { window.Tablero.show(h); top0(); return; }
  else if (h === 'esc-lec') { SEG = 'lec'; home(); }
  else if (h === 'esc-hoy') { window.Hoy.show(); top0(); return; }
  else if (window.Practica && window.Practica.show(h)) { top0(); return; }
  else home();
  if (!/^esc-(q|ex)/.test(h)) top0();
}
window.Escuela = { show, parseMetar, densAlt, _state: S, cuentaDia: () => { touchDay(); save(); } };
if ((location.hash || '').match(/^#esc/) || location.hash === '#escuela') show(location.hash.slice(1));
})();
