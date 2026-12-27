// Cabina · oído de torre: grabaciones reales de control, se contesta por toques.
// Audio y texto: «Air Traffic Control Communication», Universidad de Bohemia Occidental, CC BY-NC-SA 4.0 (copia Jzuluaga/uwb_atcc
// en Hugging Face). El audio se pide de allá al momento, no se guarda aquí. La tabla y las traducciones de abajo siguen la misma licencia.
(() => {
const $ = (s) => document.querySelector(s), box = () => $('#esc');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const API = 'https://datasets-server.huggingface.co/rows?dataset=Jzuluaga%2Fuwb_atcc&config=default&split=test&length=1&offset=', FICHA = 'https://huggingface.co/datasets/Jzuluaga/uwb_atcc';
const ACC = { ent: 'Entra a la pista y espera', des: 'Despega', ate: 'Aterriza', fre: 'Cambia de frecuencia', vel: 'Baja la velocidad', ya: 'Entra y despega de inmediato' };
// [torre, piloto o 0, indicativo, qué pide, pista, viento (grados y nudos, nudos null si no los dijo, 'calma'), otro dato, texto, lo que contestó, detalle]
const T = [
  [11, 12, 'CSA 37 Alfa', 'des', 31, [160, 5], 0, 'csa three seven alfa, runway three one, cleared for takeoff, wind one six zero degrees five knots', 'runway three one, cleared for takeoff', 'Repitió pista y autorización, pero en la grabación no se oye su indicativo. Debe ir al final.'],
  [42, 43, 'Swiss 487 November', 'des', 31, [130, 7], 0, 'swiss four eight seven november, runway three one, cleared for takeoff, wind one three zero degrees seven knots', 'cleared takeoff runway three one, swiss four eight…', 'Autorización, pista e indicativo, en ese orden. El viento no se repite.'],
  [46, 47, 'CSA 494', 'ent', 13, 0, 0, 'csa four nine four, line up runway one three', 'line up runway one three, csa four ni…', '«Line up» es entrar y alinearte. Todavía no puedes despegar.'],
  [56, 57, 'Sky Travel 1035', 'ate', 31, [180, 4], 0, 'sky travel one zero three five, tower, runway three one, cleared to land, wind one eight zero degrees four knots', 'cleared to land runway three one', 'Faltó el indicativo: con dos aviones en final, la torre no sabe quién contestó.'],
  [58, 59, 'CSA 923', 'ate', 13, [10, 4], 0, 'csa nine two three, runway one three, cleared to land, and zero one zero degrees four knots', 'runway one three, cleared to land, csa nine two three', 'Colación completa: pista, autorización e indicativo.'],
  [66, 67, 'Austrian 712 Zulu', 'ent', 13, 0, 0, 'hello austrian seven one two zulu, ruzyne tower, roger, line up runway one three', 'line up one three, austrian seven one two zulu', '«Ruzyne» es el nombre del aeropuerto de Praga. Antes de la instrucción solo saluda.'],
  [71, 72, 'Austrian 712 Zulu', 'des', 13, [160, 3], 0, 'austrian seven one two zulu, runway one three, cleared for takeoff, wind one six zero degrees three knots, bye bye', 'cleared for takeoff one three, austrian seven one two zulu', 'El mismo avión de «line up», ya con permiso para despegar.'],
  [79, 80, 'CSA 975', 'ate', 13, [50, null], 0, 'csa nine seven five, runway one three, cleared to land, wind zero five zero degrees', 'cleared to land, csa nine seven five', 'Le faltó repetir la pista. La pista siempre se repite.'],
  [81, 82, 'CSA 701', 'ate', 13, [60, 6], 0, 'csa seven zero one, departing traffic a three nineteen, runway one three, cleared to land, wind zero six zero degrees six knots', 'runway one three, cleared to land, csa seven zero one', 'Antes de autorizarlo le avisa que un A319 va saliendo.'],
  [86, 87, 'KLM 56 Tango', 'des', 31, 'calma', 0, 'klm five six tango, runway three one, cleared for takeoff, wind calm, bye bye', 'cleared for takeoff three one', '«Wind calm» es viento en calma. En la grabación no se oye su indicativo.'],
  [112, 113, 'B-Air 141', 'des', 31, 'calma', 0, 'b air one four one, runway three one, cleared for takeoff, wind calm', 'runway three one, cleared for take…, b air one four one', 'Colación completa.'],
  [115, 116, 'CSA 5 Mike Bravo', 'ate', 13, [20, 6], 0, 'csa five mike bravo, runway one three, cleared to land, wind zero two zero degrees six knots', 'cleared to land runway one three, csa five mike bravo', 'Colación completa.'],
  [117, 118, 'Lufthansa 4 Tango Papa', 'vel', 0, 0, '140 nudos', 'lufthansa four tango papa, reduce to one four zero knots, closing traffic ahead, separation is four miles', 'lufthansa four tango papa', 'Se está acercando al de adelante. Contestó solo con su indicativo; la velocidad también se repite.'],
  [120, 121, 'CSA 517', 'ate', 31, [160, 4], 0, 'csa five one seven, runway three one, clear to land, wind one six zero degrees four knots', 'runway three one, clear to land, csa five one seven', 'Colación completa.'],
  [126, 127, 'CSA 4 Delta Romeo', 'des', 13, [40, 5], 0, 'csa four delta romeo, runway one three, cleared for takeoff, wind zero four zero degrees five knots', 'cleared for takeoff runway one three, csa four delta romeo', 'Colación completa.'],
  [129, 130, 'Lufthansa 9 Echo Lima', 'des', 13, [70, 8], 0, 'lufthansa nine echo lima, runway one three, cleared for takeoff, wind zero seven zero degrees eight knots, good bye', 'lufthansa nine echo lima, runway one three, cleared takeoff, bye bye', 'Puso el indicativo al principio. Se entiende, pero la norma lo pide al final.'],
  [133, 134, 'CSA 024', 'des', 31, [180, 4], 0, 'csa zero two four, runway three one, cleared for takeoff, wind one eight zero degrees four knots', 'runway three one', 'Solo se oye la pista. Faltan la autorización y el indicativo.'],
  [136, 137, 'CSA 4 Kilo Papa', 'ent', 31, 0, 0, 'csa four kilo papa, line up runway three one', 'line up runway three one, csa four kilo papa', 'Colación completa.'],
  [140, 141, 'Finnair 716 Whiskey', 'ent', 31, 0, 0, 'finn air seven one six whiskey, line up runway three one', 'line up runway three one, finn air seven one six whiskey', 'Colación completa.'],
  [173, 174, 'CSA 974', 'des', 13, [30, 4], 0, 'csa nine seven four, runway one three, cleared for takeoff, wind zero three zero degrees four knots', 'runway one three, cleared for takeoff, csa nine seven four', 'Colación completa.'],
  [193, 194, 'Beeline 6 Bravo November', 'fre', 0, 0, '121.9', 'beeline six bravo november, contact ruzyne ground, one two one decimal nine', '…one nine, beeline six bravo november', 'Ya aterrizó y lo pasan a control de superficie. «Decimal» es el punto de la frecuencia.'],
  [199, 0, 'Britair 590 Bravo', 'fre', 0, 0, '121.9', 'britair five nine zero bravo, contact ruzyne ground, one two one decimal nine, good bye', '', 'La frecuencia se repite antes de cambiar.'],
  [8, 0, 'Nor Shuttle 1515', 'ent', 31, 0, 0, 'nor shuttle one five one five, line up runway three one', '', '«Line up» no es permiso para despegar.'],
  [98, 99, 'Speedbird 30 Charlie', 'ya', 13, [60, 7], 0, 'line up runway one three, cleared for immediate takeoff, wind zero six zero, seven knots', 'cleared to line up and takeoff runway one three, speed bird three zero charlie', '«Immediate» es sin detenerte en la pista: alguien viene atrás.'],
];
const mez = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const g3 = (d) => String(((d + 359) % 360) + 1).padStart(3, '0'), vto = (v) => v === 'calma' ? 'En calma' : v[1] == null ? `${g3(v[0])}°` : `${g3(v[0])}° con ${v[1]} ${v[1] === 1 ? 'nudo' : 'nudos'}`;
// las opciones falsas son las confusiones de siempre: un número corrido, el contrario, los nudos cambiados
function preguntas(t) {
  const [, , , acc, pis, vi, dat] = t, Q = [{ k: 'acc', t: '¿Qué te pide?', ok: ACC[acc], o: mez([acc, ...mez(Object.keys(ACC).filter((x) => x !== acc && !(acc === 'ya' && x === 'des'))).slice(0, 3)]).map((x) => ACC[x]) }];
  if (pis) Q.push({ k: 'pis', t: '¿Qué pista?', ok: String(pis), o: ['13', '31', '24', '06'] });
  if (vi) { const f = vi === 'calma' ? [[30, 2], [130, 5], [310, 4]] : [[vi[0] + 180, vi[1]], [vi[0] + (vi[0] % 100 > 50 ? -50 : 50), vi[1]], vi[1] == null ? [vi[0] + 100, null] : [vi[0], vi[1] + (vi[1] > 5 ? -3 : 4)]]; Q.push({ k: 'vie', t: '¿Qué viento?', ok: vto(vi), o: mez([vi, ...f]).map(vto) }); }
  if (acc === 'fre') Q.push({ k: 'dat', t: '¿Qué frecuencia?', ok: dat, o: mez(['121.9', '121.1', '119.1', '129.1']) });
  if (acc === 'vel') Q.push({ k: 'dat', t: '¿A cuánto?', ok: dat, o: mez(['140 nudos', '114 nudos', '150 nudos', '104 nudos']) });
  return Q;
}
function enEs(t) {
  const [, , ind, acc, pis, vi, dat] = t, p = pis ? ` pista ${pis}` : '', v = vi ? vi === 'calma' ? ', viento en calma' : `, viento de ${g3(vi[0])} grados${vi[1] == null ? '' : ` y ${vi[1]} nudos`}` : '';
  return `${ind}: ${{ ent: `entre y alinéese,${p}`, des: `autorizado a despegar,${p}${v}`, ate: `autorizado a aterrizar,${p}${v}`, ya: `entre y despegue de inmediato,${p}${v}`, fre: `llame a control de superficie en ${dat}`, vel: `reduzca a ${dat}, se está acercando al tránsito de adelante, separación de 4 millas` }[acc]}.`;
}
const src = new Map(); // las direcciones del audio caducan: se piden de nuevo a los 4 minutos
async function audio(n) { const h = src.get(n); if (h && Date.now() - h.t < 24e4) return h.u; const c = new AbortController(), k = setTimeout(() => c.abort(), 12000); try { const r = await fetch(API + n, { signal: c.signal }); if (!r.ok) throw new Error(r.status); const a = (await r.json()).rows?.[0]?.row?.audio, u = (Array.isArray(a) ? a[0] : a)?.src; if (!/^https:\/\/[a-z0-9.-]*huggingface\.co\//.test(u || '')) throw new Error('sin audio'); src.set(n, { u, t: Date.now() }); return u; } finally { clearTimeout(k); } }
let O = null, son = null, cola = [];
const lista = (q) => { if (!O || O.a[q]) return; const e = O.a[q] = { el: null, mal: 0 }, n = q === 'at' ? O.t[0] : O.t[1], mio = O; if (!n) return; audio(n).then((u) => { const x = e.el = new Audio(); x.preload = 'auto'; x.src = u; x.preservesPitch = true; x.onended = x.onpause = () => { if (son === x) son = null; if (O === mio) pinta(); }; x.onerror = () => { e.mal = 1; if (O === mio) pinta(); }; if (O === mio) pinta(); }).catch(() => { e.mal = 1; if (O === mio) pinta(); }); };
function calla() { if (son) { const x = son; son = null; x.pause(); } }
function toca(q) { const e = O.a[q]; if (!e || e.mal) { delete O.a[q]; src.delete(q === 'at' ? O.t[0] : O.t[1]); lista(q); pinta(); return; } const x = e.el; if (!x) return; if (son === x) { calla(); return; } calla(); x.playbackRate = O.len ? .75 : 1; x.currentTime = 0; son = x; x.play().then(() => pinta(), () => { son = null; e.mal = 1; pinta(); }); if (q === 'at' && !O.fin) O.veces++; pinta(); }
function nueva() { calla(); if (!cola.length) cola = mez(T.filter((t) => t !== O?.t)); const t = cola.pop(); O = { t, q: preguntas(t), r: {}, a: {}, fin: false, len: O?.len || false, veces: 0 }; pinta(); lista('at'); }
const boton = (q, t) => { const e = O.a[q], va = e?.el && son === e.el; return `<button class="btn${q === 'at' ? '' : ' gray'}" data-oido="toca" data-k="${q}" ${e?.mal || e?.el ? '' : 'disabled'}>${e?.mal ? 'No cargó. Reintentar' : !e?.el ? 'Cargando la grabación' : va ? 'Detener' : t}</button>`; };
function pinta() {
  if (location.hash !== '#esc-oido' || !O) return; const { t, q, r, fin } = O, bien = q.filter((x) => r[x.k] === x.ok).length, y = scrollY;
  box().innerHTML = `<a class="back" href="#escuela"><svg><use href="#i-back"/></svg>Escuela</a>
   <h1 class="bigt" style="margin:8px 0 6px">Oído de torre</h1>
   <p class="lead" style="padding:0;margin:0 0 12px">Grabaciones reales de la torre de Praga, en inglés. Escucha y toca lo que oíste.</p>
   <div class="card oidoc"><small style="color:var(--ink2)">Le hablan a</small><p class="qq" style="font-size:20px;margin:2px 0 10px">${esc(t[2])}</p>${boton('at', O.veces ? 'Escuchar otra vez' : 'Escuchar a la torre')}
   <div class="seg" role="group" aria-label="Velocidad" style="margin-top:10px">${[[0, 'Normal'], [1, 'Más lento']].map(([k, n]) => `<button data-oido="len" data-k="${k}" class="${+O.len === k ? 'on' : ''}">${n}</button>`).join('')}</div></div>
   ${q.map((x) => `<p class="qq" style="font-size:17px;margin:14px 0 8px">${x.t}</p><div class="oidoo">${x.o.map((o) => `<button class="chip pon ${fin ? o === x.ok ? 'si' : r[x.k] === o ? 'no' : '' : r[x.k] === o ? 'on' : ''}" data-oido="pon" data-q="${x.k}" data-k="${esc(o)}" aria-pressed="${r[x.k] === o}" ${fin ? 'disabled' : ''}>${esc(o)}</button>`).join('')}</div>`).join('')}
   ${fin ? `<div class="expl" style="color:var(--ink);margin-top:16px"><p style="margin:0 0 8px;font-weight:600" class="${bien === q.length ? 'tx-good' : 'tx-bad'}">${bien === q.length ? 'Lo oíste completo.' : `Oíste ${bien} de ${q.length}.`}</p><p style="margin:0 0 4px" lang="en" class="mono">${esc(t[7])}</p><p style="margin:0">${esc(enEs(t))}</p></div>
   ${t[1] ? `<div class="card oidoc"><small style="color:var(--ink2)">Lo que contestó el piloto</small><p class="mono" lang="en" style="margin:4px 0 10px">${esc(t[8])}</p>${boton('pi', 'Escuchar al piloto')}<p style="margin:10px 0 0">${esc(t[9])}</p></div>` : `<p class="lead" style="padding:0">${esc(t[9])}</p>`}
   <button class="btn" data-oido="otra">Otra grabación</button>` : `<button class="btn" data-oido="rev" ${q.every((x) => r[x.k]) ? '' : 'disabled'} style="margin-top:16px">Revisar</button>`}
   <p class="src">Son de Praga porque no encontramos un archivo de torres mexicanas que se pueda publicar. Grabaciones y texto: Universidad de Bohemia Occidental, <a href="${FICHA}" target="_blank" rel="noopener">Air Traffic Control Communication</a>, licencia CC BY-NC-SA 4.0. La traducción es de Cabina. Solo para estudio.</p>`;
  scrollTo(0, y);
}
document.addEventListener('click', (e) => { const b = e.target.closest?.('[data-oido]'); if (!b || !O || !box()?.contains(b)) return; const k = b.dataset.k;
  switch (b.dataset.oido) {
    case 'toca': toca(k); break;
    case 'len': O.len = k === '1'; if (son) son.playbackRate = O.len ? .75 : 1; pinta(); break;
    case 'pon': O.r[b.dataset.q] = k; pinta(); break;
    case 'rev': { calla(); O.fin = true; const ok = O.q.every((x) => O.r[x.k] === x.ok); window.Practica?.cuenta('oido', ok); window.Cabina?.snd?.(ok ? 'detent' : 'tick'); if (O.t[1]) lista('pi'); pinta(); break; }
    case 'otra': nueva(); scrollTo(0, 0); break;
  } });
addEventListener('hashchange', () => { if (location.hash !== '#esc-oido') calla(); });
window.Oido = { T, preguntas, enEs, show() { if (!O || O.fin) nueva(); else pinta(); } };
})();
