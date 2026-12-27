// «Tu vuelo de hoy»: clima real, pista, carga, torre, el vuelo en Vuela y al final qué repasar.
// La lógica está en plan.js; aquí solo se pinta y se guarda en este teléfono (cabina-hoy y cabina-hoy-hist).
(() => {
'use strict';
const { store, esc, $ } = window.Cabina, N = window.Nucleo, P = window.Plan;
const box = () => $('#esc'), nf = (n, d = 0) => Number(n).toLocaleString('es-MX', { minimumFractionDigits: d, maximumFractionDigits: d });
const hoyK = () => new Date().toLocaleDateString('en-CA', { timeZone: N.TZ });
const PASOS = [['clima', 'Clima'], ['carga', 'Carga'], ['radio', 'Radio'], ['vuela', 'Vuelo'], ['repaso', 'Repaso']];
let H = null, rs = null, pide = false, K = null, REN = null;
const guarda = () => store.set('hoy', H);
function lee() { const h = store.get('hoy', null); H = h && h.d === hoyK() ? h : { d: hoyK(), paso: 'clima' }; return H; }
const hist = () => store.get('hoy-hist', []);
const ultimo = () => hist().filter((x) => x.d !== hoyK()).slice(-1)[0];
const minutos = (h) => h === 1 ? '1 hora' : h % 1 ? `${Math.floor(h)} hora y media` : `${h} horas`;

function marco(t, cuerpo) {
  const i = PASOS.findIndex((p) => p[0] === H.paso);
  box().innerHTML = `<a class="back" href="#escuela"><svg><use href="#i-back"/></svg>Escuela</a>
  <h1 class="bigt" style="margin:8px 0 10px">${t}</h1>
  <ol class="pasos" aria-label="Paso ${i + 1} de 5">${PASOS.map(([, n], k) => `<li class="${k < i ? 'ya' : k === i ? 'va' : ''}">${n}</li>`).join('')}</ol>${cuerpo}`;
}
// ---------- clima ----------
async function traeClima() {
  if (pide) return; pide = true;
  marco('Tu vuelo de hoy', '<div class="skl" style="height:120px"></div><div class="skl" style="height:150px"></div>');
  try { const j = await window.Cabina.api({ a: 'wx', ids: P.orden(H.d).join(',') }, null, 12000); rs = P.reportes(j.metar); } catch { rs = null; }
  pide = false; if (location.hash !== '#esc-hoy') return;
  const ic = P.orden(H.d).find((x) => rs && rs[x]);
  if (!ic) { marco('Tu vuelo de hoy', `<div class="empty"><b>${rs ? 'Ningún campo ha reportado en 3 horas' : 'No llegó el clima'}</b>${rs ? 'Toluca, Puebla y Cuernavaca no tienen un reporte reciente.' : 'Revisa tu conexión.'} Puedes esperar o volar con un clima inventado: en calma y despejado.<br><button class="btn" data-hoy="trae">Volver a intentar</button><button class="btn gray" style="margin-top:10px" data-hoy="calma">Volar con aire en calma</button></div>`); return; }
  H.ic = ic; H.m = rs[ic].m; H.at = rs[ic].at; guarda(); pinta();
}
const factoresDe = (ic, m) => window.Practica.factores(m, (window.AEROP || []).find((x) => x.i === ic)), factores = () => factoresDe(H.ic, H.m), niega = (ic, m) => factoresDe(ic, m).some((x) => x.k === 'no');
const pistaSvg = (p) => { // la pista vista desde arriba con el viento que trae
  const w = H.m.wdir, calma = p.k === 'calma', L = 64, r = p.hdg;
  return `<svg class="psvg" viewBox="-100 -100 200 200" role="img" aria-label="Pista ${esc(p.id)} y viento"><g transform="rotate(${r})"><rect x="-13" y="${-L}" width="26" height="${2 * L}" rx="2" style="fill:var(--ink2)"/><path d="M0 ${L - 26}V${-L + 10}" style="stroke:var(--surface)" stroke-width="2" stroke-dasharray="8 7"/><text transform="translate(0 ${L - 8})" text-anchor="middle" style="fill:var(--surface);font:600 13px var(--mono)">${esc(p.id)}</text></g>${calma ? '' : `<g transform="rotate(${w})"><path d="M0 -98V-74M-7 -82L0 -73L7 -82" fill="none" style="stroke:var(--acc)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></g>`}</svg>`;
};
function clima() {
  if (!H.m) { traeClima(); return; }
  const c = P.CAMPOS[H.ic], q = H.clima, f = factores(), no = f.some((x) => x.k === 'no');
  let r = '';
  if (q) {
    const p = P.pista(H.ic, H.m, q.rw), b = P.mejorPista(H.ic, H.m);
    const vt = p.k === 'calma' ? 'Casi no hay viento: cualquiera de las dos sirve.' : p.k === 'cola' ? `En la ${p.id} despegas con ${nf(-p.frente)} nudos de cola: usas más pista y subes menos. Hoy va la ${b.id}.` : p.k === 'igual' ? `El viento viene casi de lado: ${nf(p.cruzado)} nudos cruzados. Cualquiera sirve.` : `En la ${p.id} te pegan ${nf(p.frente)} nudos de frente y ${nf(p.cruzado)} de ${p.lado > 0 ? 'la derecha' : 'la izquierda'}.`;
    const alt = no && H.alt?.ic;
    r = `<div class="card hres"><div>${pistaSvg(p.k === 'cola' ? b : p)}</div><div><b class="${q.pbien ? 'tx-good' : 'tx-bad'}">${q.pbien ? 'Buena pista' : 'Pista al revés'}</b><p>${esc(vt)}</p></div></div>
    <div class="expl" style="color:var(--ink)"><p style="margin:0 0 4px;font-weight:600" class="${q.bien ? 'tx-good' : 'tx-bad'}">${q.sale === (no ? 'no' : 'go') ? 'Bien decidido. ' : ''}${no ? 'Hoy no se sale de aquí.' : 'Se puede salir.'}</p>
      ${q.bien || no ? '' : '<p style="margin:0 0 4px">Quedarte en tierra nunca es peligroso, pero este clima sí daba.</p>'}
      ${f.map((x) => `<p style="margin:6px 0 0"><b>${esc(x.t)}.</b> ${esc(x.d)}</p>`).join('') || '<p style="margin:0">Techo, visibilidad y viento están dentro de lo normal para un 172.</p>'}</div>
    ${no ? alt ? `<button class="btn" data-hoy="cambia" data-k="${alt}">Volar desde ${P.CAMPOS[alt].n}, ahí sí se puede</button>` : `<p class="lead" style="padding:0">Los otros campos tampoco dan. Practica con aire en calma y regresa cuando mejore.</p><button class="btn" data-hoy="calma">Volar con aire en calma</button>` : '<button class="btn" data-hoy="carga">Cargar el avión</button>'}`;
  }
  const on = (g, k) => (q ? q[g] : (H.elige || {})[g]) === k ? ' on' : '';
  marco(`Hoy vuelas en ${c.n}`, `
  <p class="lead" style="padding:0;margin:0 0 12px">Está a ${nf(c.elev)} pies. Este es su reporte, de las ${esc(N.hora(H.at))}</p>
  <div class="metar" style="padding-bottom:6px"><code style="margin-top:0">${esc(H.m.raw)}</code><details class="ayu"><summary>Ayúdame a leerlo</summary>${lectura(H.m)}</details></div>
  <p class="qq q2">¿Por qué pista sales?</p><div class="row2 dos">${c.pistas.map(([id]) => `<button class="opt${on('rw', id)}" data-hoy="rw" data-k="${id}" ${q ? 'disabled' : ''}>Pista ${id}</button>`).join('')}</div>
  <p class="qq q2">¿Sales a volar por reglas visuales?</p><div class="row2 dos">${[['go', 'Salgo'], ['no', 'No salgo']].map(([k, t]) => `<button class="opt${on('sale', k)}" data-hoy="sale" data-k="${k}" ${q ? 'disabled' : ''}>${t}</button>`).join('')}</div>
  ${r}${window.Practica.AVISO}`);
}
function lectura(m) {
  const v = m.wspd === 0 ? 'En calma' : `${m.wdir === 'VRB' ? 'Variable' : 'Viene de ' + String(m.wdir).padStart(3, '0') + '°'}, a ${m.wspd} nudos${m.wgst ? `, ráfagas de ${m.wgst}` : ''}`;
  const vis = m.cavok ? '10 km o más, sin nubes bajas' : m.visM != null ? (m.visM >= 9999 ? '10 km o más' : nf(m.visM) + ' m') : m.vis != null ? `${nf(m.vis, m.vis < 1 ? 1 : 0)} millas (${nf(m.vis * 1.609, 0)} km)` : 'Sin dato';
  const nub = m.clouds.length ? m.clouds.map((x) => `${{ FEW: 'pocas', SCT: 'dispersas', BKN: 'fragmentadas', OVC: 'cubierto', VV: 'cielo oculto' }[x.c]}${x.b != null ? ' a ' + nf(x.b) + ' ft' : ''}${x.t === 'CB' ? ' (cumulonimbo)' : ''}`).join(', ') : 'despejado';
  return `<dl class="lec"><dt>Viento</dt><dd>${esc(v)}</dd><dt>Visibilidad</dt><dd>${esc(vis)}</dd><dt>Nubes</dt><dd>${esc(nub[0].toUpperCase() + nub.slice(1))}</dd>${m.wx.length ? `<dt>Tiempo</dt><dd>${esc(m.wx.join(', '))}</dd>` : ''}<dt>Temperatura</dt><dd>${m.temp ?? '—'}°, rocío ${m.dew ?? '—'}°</dd><dt>Altímetro</dt><dd>${m.inhg ? m.inhg.toFixed(2) : '—'}</dd></dl>`;
}
function evaluaClima() {
  const e = H.elige; if (!e?.rw || !e?.sale) return;
  const no = factores().some((x) => x.k === 'no'), p = P.pista(H.ic, H.m, e.rw), b = P.mejorPista(H.ic, H.m), pb = p.k !== 'cola', bien = e.sale === (no ? 'no' : 'go');
  H.clima = { ...e, bien, pbien: pb, d: bien ? '' : no ? 'Dijiste que salías y el clima no daba' : 'Se podía salir', pd: pb ? '' : `Escogiste la ${p.id} con viento de cola; iba la ${b.id}` };
  H.rw = pb ? e.rw : b.id; delete H.elige; delete H.alt;
  const a = no && P.orden(H.d).find((x) => x !== H.ic && rs?.[x] && !niega(x, rs[x].m)); if (a) H.alt = { ic: a, ...rs[a] }; // el campo de al lado, si ahí sí se puede
  guarda();
}
// ---------- carga ----------
async function rendimientos() { // el mismo avión de Vuela, despegado con cada carga
  if (REN) return REN; const { rinde } = await import('./vuela/js/rinde.js'), mi = P.mision(H.d), p = P.pista(H.ic, H.m, H.rw);
  return (REN = Object.fromEntries(mi.op.map((g) => [g, rinde({ elev: P.CAMPOS[H.ic].elev, temp: H.m.temp ?? 15, hpa: (H.m.inhg || 29.92) * 33.8639, masa: P.carga(mi, g).masa, frente: Math.max(0, p.frente) })])));
}
function cargaPag() {
  const mi = P.mision(H.d), q = H.carga, dt = (g) => P.carga(mi, g); let r = '';
  if (q) {
    const x = dt(q.elige), y = dt(q.gal), R = REN?.[q.gal]; if (!REN) rendimientos().then(() => { if (H.paso === 'carga' && location.hash === '#esc-hoy') cargaPag(); }).catch(() => {});
    const por = { falta: `Necesitas ${nf(x.nec, 1)} galones: ${nf(mi.h * P.QUEMA)} del vuelo, ${nf(P.QUEMA / 2)} de reserva y ${P.RODAJE} de rodaje. Con ${x.gal} aterrizas sin reserva.`, sobrepeso: `Con ${x.gal} galones pesas ${nf(x.w)} libras y el máximo son 2,550. Te pasas por ${nf(x.w - 2550)}.`, cg: `El centro de gravedad queda en ${nf(x.cg, 1)} pulgadas, muy ${x.lado}.`, bien: `Te alcanza con reserva (${nf(x.nec, 1)} galones) y pesas ${nf(x.w)} de 2,550 libras.` }[x.k];
    r = `<div class="expl" style="color:var(--ink)"><p style="margin:0 0 4px;font-weight:600" class="${x.k === 'bien' ? 'tx-good' : 'tx-bad'}">${{ falta: 'Se queda corta', sobrepeso: 'Pesa de más', cg: 'Mal balanceado', bien: 'Buena carga' }[x.k]}</p><p style="margin:0">${por}${x.k === 'bien' ? '' : ` Hoy va con ${q.gal}.`}</p></div>
    <div class="navlog"><div><span>Peso al despegar</span><b>${nf(y.w)} lb</b></div><div><span>Centro de gravedad</span><b>${nf(y.cg, 1)} in</b></div><div><span>Carrera de despegue</span><b>${R ? nf(Math.round(R.roll / 10) * 10) + ' m' : '…'}</b></div><div><span>Sube</span><b>${R ? nf(Math.round(R.fpm / 10) * 10) + ' ft/min' : '…'}</b></div></div>
    <p class="src" style="margin-top:0">Carrera y ascenso salen del avión de Vuela con ${H.m.temp ?? 15} °C a ${nf(P.CAMPOS[H.ic].elev)} pies, no de las tablas del manual. Pesos y límites: Cessna 172S, manual de operación, sección 6; el peso vacío es de ejemplo.</p>
    <button class="btn" style="margin-top:14px" data-hoy="radio">Llamar a la torre</button>`;
  }
  marco('Carga el avión', `<p class="lead" style="padding:0;margin:0 0 4px">${esc(mi.t)} El vuelo dura ${minutos(mi.h)}.</p>
  <p class="lead" style="padding:0;margin:0 0 14px">El 172 gasta unos ${P.QUEMA} galones por hora, ${P.RODAJE} en el rodaje, y de día llevas media hora de reserva. Cada galón pesa 6 libras.</p>
  <div class="card kv" style="margin:0 0 16px"><div><span>Avión vacío</span><b>1,680 lb</b></div><div><span>Adelante</span><b>${mi.del} lb</b></div>${mi.tras ? `<div><span>Atrás</span><b>${mi.tras} lb</b></div>` : ''}${mi.eq ? `<div><span>Equipaje</span><b>${mi.eq} lb</b></div>` : ''}<div><span>Máximo</span><b>2,550 lb</b></div></div>
  <p class="qq q2">¿Cuánta gasolina cargas?</p><div class="row3 dos">${mi.op.map((g) => `<button class="opt${q?.elige === g ? ' on' : ''}" data-hoy="gal" data-k="${g}" ${q ? 'disabled' : ''}>${g} gal</button>`).join('')}</div>${r}`);
}
// ---------- radio ----------
function radioPag() {
  const L = P.torre(H.ic, H.m, H.rw, H.d); H.radio ||= []; const i = K?.fin ? H.radio.length - 1 : H.radio.length, it = L[i]; if (!it) { H.paso = 'vuela'; guarda(); return pinta(); }
  if (!K || K.id !== it.id) { const mez = [...it.ok, ...it.mal].map((t) => [Math.random(), t]).sort((a, b) => a[0] - b[0]).map((x) => x[1]); K = { id: it.id, ch: mez, sel: [] }; }
  const ok = K.fin && P.colacion(K.sel, it);
  marco('Habla con la torre', `<p class="lead" style="padding:0;margin:0 0 12px">${i ? '' : 'Tu avión es el XB-ABC. '}Toca las piezas para repetir lo que te dijeron, con tu matrícula al final. Lo que no hace falta, déjalo.</p>
  <div class="metar"><small style="color:var(--ink2)">Torre ${esc(P.CAMPOS[H.ic].n)} · ${i + 1} de ${L.length}</small><p class="qq" style="font-size:17px;margin:4px 0 0">${esc(it.atc)}</p></div>
  <div class="card" style="min-height:64px;margin-top:0"><small style="color:var(--ink2)">Tú</small><div class="chips" style="padding:6px 0 0">${K.sel.length ? K.sel.map((x, k) => `<button class="chip" data-hoy="quita" data-k="${k}" ${K.fin ? 'disabled' : ''}>${esc(x)}</button>`).join('') : '<span style="color:var(--ink3)">Toca abajo</span>'}</div></div>
  ${K.fin ? `<div class="expl" style="color:var(--ink);margin-top:12px"><p style="margin:0 0 4px;font-weight:600" class="${ok ? 'tx-good' : 'tx-bad'}">${ok ? 'Bien repetido' : 'Así va: ' + esc(it.ok.join(', '))}</p><p style="margin:0">${esc(it.por)}</p></div><button class="btn" data-hoy="sigue">${i + 1 < L.length ? 'Siguiente' : 'Subir al avión'}</button>`
    : `<div class="chips" style="padding:14px 0">${K.ch.map((x, k) => K.sel.includes(x) ? '' : `<button class="chip pon" data-hoy="pon" data-k="${k}">${esc(x)}</button>`).join('')}</div><button class="btn" data-hoy="revisa" ${K.sel.length ? '' : 'disabled'}>Transmitir</button>`}`);
}
// ---------- vuelo ----------
function plan() {
  const m = H.m, c = P.carga(P.mision(H.d), H.carga?.gal || 30);
  H.plan = { ic: H.ic, rw: H.rw, com: P.CAMPOS[H.ic].com, masa: c.masa, m: { wdir: m.wdir === 'VRB' ? null : m.wdir ?? null, wspd: m.wspd || 0, wgst: m.wgst || null, temp: m.temp ?? 15, inhg: m.inhg || 29.92, clear: !!(m.clear || m.cavok) }, radio: P.enVuelo(H.ic, m, H.rw) }; guarda();
}
function vuelaPag() {
  plan(); const p = P.pista(H.ic, H.m, H.rw), u = ultimo(), f = u?.f?.[0] && P.REPASO[u.f[0]];
  marco('Listo para despegar', `<div class="card hres" style="margin-top:0"><div>${pistaSvg(p)}</div><div><b>${esc(P.CAMPOS[H.ic].n)}, pista ${esc(H.rw)}</b><p>${esc(P.viento(H.m)[0].toUpperCase() + P.viento(H.m).slice(1))}. Pesas ${nf(P.carga(P.mision(H.d), H.carga?.gal || 30).w)} libras.</p></div></div>
  <div class="group steps" style="margin-top:12px">${[['Despega y sube a 74 nudos', 'Jala suave a los 55.'], ['Da la vuelta por la izquierda', 'Los aros marcan el circuito a 1,000 pies sobre la pista.'], ['Contesta a la torre en el aire', 'Te va a hablar en el viento en cola.'], ['Aterriza a 65 nudos', 'Y frena hasta parar.']].map(([a, b]) => `<div class="step"><div><b>${a}</b><p>${b}</p></div></div>`).join('')}</div>
  ${f ? `<div class="card fact" style="cursor:default"><small>Hoy fíjate en</small><p>${esc(f[0])}. Fue lo que más te costó en tu último vuelo.</p></div>` : ''}
  <a class="btn alink" href="vuela/?v=hoy">Despegar</a>${H.sim ? '<p class="src">Clima inventado para practicar: en calma y despejado.</p>' : ''}`);
}
// ---------- repaso ----------
function cierra(r) { // cuenta el mejor vuelo del día y con qué falló en el último
  const L = hist(), i = L.findIndex((x) => x.d === H.d), o = { d: H.d, ic: H.ic, rw: H.rw, n: Math.max(r.n, i >= 0 ? L[i].n : 0), f: r.fallas.slice(0, 4).map((x) => x.k) };
  if (i >= 0) L[i] = o; else L.push(o); store.set('hoy-hist', L.slice(-120)); window.Escuela?.cuentaDia?.();
}
function repasoPag() {
  if (!H.vuelo) { H.paso = 'vuela'; return pinta(); }
  const r = P.repaso(H), f = r.fallas[0], M = window.ESCUELA.materias, lec = (l) => { const [m, i] = l.split('-'); return M.find((x) => x.id === m)?.lecciones[+i]?.t || ''; };
  if (H.contado !== H.vuelo.t) { H.contado = H.vuelo.t; guarda(); cierra(r); }
  const man = numManana();
  marco('Cómo te fue', `<div class="score" style="padding-top:8px"><div class="big">${r.n}</div><p>de 100${hist().length > 1 ? ` · llevas ${hist().length} días de vuelo` : ''}</p></div>
  ${f ? `<div class="card" style="margin:6px 0 16px"><small style="color:var(--ink2)">Lo primero que hay que repasar</small><h2 style="font-size:20px;margin:4px 0 4px">${esc(f.t)}</h2><p style="margin:0 0 14px;color:var(--ink2)">${esc(f.d)}.</p><button class="btn" data-go="#esc-l-${f.l}">Leer «${esc(lec(f.l))}»</button>${f.v ? `<a class="btn gray alink" style="margin-top:10px" href="vuela/?v=${f.v}">Practicarlo volando</a>` : ''}</div>` : `<div class="card" style="margin:6px 0 16px"><b>Sin fallas.</b><p style="margin:4px 0 0;color:var(--ink2)">Mañana cambian el campo, la carga y el viento.</p></div>`}
  <div class="group">${r.filas.map((x) => { const l = !x.bien && P.REPASO[x.k]; return `<${l ? `button data-go="#esc-l-${l[1]}"` : 'div'} class="item"><span class="lnum${x.bien ? '' : ' mal'}">${x.bien ? '✓' : '×'}</span><span class="t"><b>${esc(x.t)}</b>${x.d ? `<small style="white-space:normal">${esc(x.d)}${x.v ? ' · ' + esc(x.v) : ''}</small>` : x.v ? `<small>${esc(x.v)}</small>` : ''}</span>${l ? '<svg class="ch"><use href="#i-chev"/></svg>' : ''}</${l ? 'button' : 'div'}>`; }).join('')}</div>
  <a class="btn gray alink" href="vuela/?v=hoy">Volar otra vez</a><p class="foot" style="margin-top:12px">Mañana toca ${esc(man)}. Es práctica: no cuenta como horas de vuelo.</p>`);
}
const numManana = () => { const d = new Date(Date.parse(H.d + 'T12:00:00Z') + 864e5).toISOString().slice(0, 10); return P.CAMPOS[P.orden(d)[0]].n; };

function pinta() { ({ clima, carga: cargaPag, radio: radioPag, vuela: vuelaPag, repaso: repasoPag }[H.paso] || clima)(); }
const arriba = () => { const v = $('#v-escuela'); if (v) v.scrollTop = 0; };
document.addEventListener('click', (e) => {
  const el = e.target.closest?.('#esc [data-hoy]'); if (!el || !H) return; const k = el.dataset.k;
  switch (el.dataset.hoy) {
    case 'trae': traeClima(); break;
    case 'rw': case 'sale': if (H.clima) break; H.elige = { ...H.elige, [el.dataset.hoy]: k }; evaluaClima(); pinta(); if (H.clima) $('#esc .hres')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); break;
    case 'cambia': Object.assign(H, H.alt); H.rw = P.mejorPista(H.ic, H.m).id; H.paso = 'carga'; guarda(); pinta(); arriba(); break;
    case 'calma': H.ic ||= P.orden(H.d)[0]; H.sim = true; H.m = { icao: H.ic, wdir: 'VRB', wspd: 0, wgst: null, temp: 16, dew: 6, inhg: 30.2, clouds: [], wx: [], clear: true }; H.rw = P.CAMPOS[H.ic].pistas[0][0]; H.clima ||= { bien: true, pbien: true, d: '', pd: '' }; H.paso = 'carga'; guarda(); pinta(); arriba(); break;
    case 'carga': H.paso = 'carga'; guarda(); pinta(); arriba(); break;
    case 'gal': { if (H.carga) break; const mi = P.mision(H.d), x = P.carga(mi, +k), y = mi.op.map((g) => P.carga(mi, g)).filter((z) => z.k === 'bien'); H.carga = { elige: +k, k: x.k, gal: x.k === 'bien' ? +k : y[0].gal, d: { falta: `${k} galones no alcanzan con reserva`, sobrepeso: `Con ${k} galones te pasas del peso máximo`, cg: 'Centro de gravedad fuera de límites', bien: '' }[x.k] }; guarda(); pinta(); break; }
    case 'radio': H.paso = 'radio'; K = null; guarda(); pinta(); arriba(); break;
    case 'pon': { const x = K.ch[+k]; if (!K.fin && !K.sel.includes(x)) K.sel.push(x); radioPag(); break; }
    case 'quita': if (!K.fin) { K.sel.splice(+k, 1); radioPag(); } break;
    case 'revisa': { const it = P.torre(H.ic, H.m, H.rw, H.d)[H.radio.length], ok = P.colacion(K.sel, it); K.fin = true; H.radio.push({ id: it.id, bien: ok }); window.Practica.cuenta('col', ok); window.Cabina.snd?.(ok ? 'detent' : 'tick'); guarda(); radioPag(); break; }
    case 'sigue': K = null; if (H.radio.length >= P.torre(H.ic, H.m, H.rw, H.d).length) H.paso = 'vuela'; guarda(); pinta(); arriba(); break;
  }
});
// tarjeta de entrada en Escuela
function tarjeta() {
  lee(); const u = hist().slice(-1)[0], ic = H.ic || P.orden(H.d)[0], n = P.CAMPOS[ic].n, r = H.vuelo && P.repaso(H);
  const t = r ? `Hoy sacaste ${r.n} de 100` : H.paso === 'clima' ? `${n}, con el clima de ahora` : `${n}, pista ${H.rw}: vas a la mitad`;
  return `<div class="card hoyc foto"><img src="vuela/img/v-hoy.webp" alt="" width="480" height="300"><small>Tu vuelo de hoy</small><h2>${esc(t)}</h2><p>${r ? (r.fallas[0] ? `Para repasar: ${esc(r.fallas[0].t.toLowerCase())}.` : 'Sin fallas.') : 'Decides si sales, cargas el avión, contestas a la torre, vuelas y aterrizas. Unos 10 minutos.'}</p><button class="btn" data-go="#esc-hoy">${r ? 'Ver el repaso' : H.paso === 'clima' ? 'Empezar' : 'Seguir'}</button>${!r && u ? `<p class="hul">El anterior: ${u.n} de 100 en ${esc(P.CAMPOS[u.ic]?.n || '')}.</p>` : ''}</div>`;
}
window.Hoy = { show() { lee(); REN = null; if (K?.fin) K = null; if (H.vuelo && H.paso !== 'repaso') H.paso = 'repaso'; pinta(); }, tarjeta };
})();
