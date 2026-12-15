// Escuela > Tablero: practicar con los seis instrumentos.
// Tres modos: volar con controles, leer el tablero (quiz) y ver los instrumentos de un avión real del radar.
(() => {
'use strict';
const { store, esc, $ } = window.Cabina;
const box = () => $('#esc');
let mode = store.get('tbl-mode', 'vuela');
let P = null, raf = 0, last = 0, liveHex = null, liveT = 0, prevLive = null;
const sim = { ias: 95, alt: 8500, hdg: 270, vs: 0, pitch: 0, bank: 0, rate: 0, slip: 0, baro: 30.02, power: 62, pp: 0, pb: 0 };
const n0 = (n) => Math.round(n).toLocaleString('es-MX');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function stop() { cancelAnimationFrame(raf); raf = 0; }

function shell(inner) {
  box().innerHTML = `<button class="back" onclick="location.hash='#escuela'"><svg><use href="#i-back"/></svg>Escuela</button>
  <div class="pagehead"><h1>Tablero</h1></div>
  <div class="seg" id="tblseg">${[['vuela', 'Vuela'], ['lee', 'Lee el tablero'], ['real', 'Avión real']].map(([k, n]) => `<button data-m="${k}" class="${mode === k ? 'on' : ''}">${n}</button>`).join('')}</div>
  ${inner}`;
  $('#tblseg').onclick = (e) => { const b = e.target.closest('[data-m]'); if (!b) return; mode = b.dataset.m; store.set('tbl-mode', mode); show(); };
}

// ---------- 1. Vuela ----------
function vuela() {
  shell(`<div class="tblcard"><div id="tbl"></div>
   <div class="ann" id="ann"></div>
   <div class="ctl">
    <label><span>Potencia</span><input type="range" id="c-pow" min="0" max="100" value="${sim.power}"><b id="v-pow"></b></label>
    <label><span>Cabeceo</span><input type="range" id="c-pit" min="-12" max="18" step="0.5" value="${sim.pp}"><b id="v-pit"></b></label>
    <label><span>Alabeo</span><input type="range" id="c-bnk" min="-45" max="45" step="1" value="${sim.pb}"><b id="v-bnk"></b></label>
   </div>
   <div class="row3"><button class="btn gray" data-t="nivel">Nivelar</button><button class="btn gray" data-t="std">Viraje estándar</button><button class="btn gray" data-t="reset">Reiniciar</button></div></div>
  <div class="gt">Cómo leerlo</div>
  <div class="group notes">
   <div class="item"><div class="t"><b>Horizonte y potencia mandan</b><small>Pones una actitud con el horizonte y una potencia; el resto de los instrumentos confirma el resultado.</small></div></div>
   <div class="item"><div class="t"><b>Viraje estándar: 3° por segundo</b><small>La marca del coordinador. Da la vuelta completa en 2 minutos. El alabeo necesario es cerca de velocidad ÷ 10 + 7.</small></div></div>
   <div class="item"><div class="t"><b>Arco verde y arco amarillo</b><small>Verde de 48 a 129 kt: operación normal. Amarillo hasta 163 kt: solo con aire tranquilo. Raya roja: nunca exceder.</small></div></div>
  </div>
  <p class="foot">Simulación sencilla de una Cessna 172 para practicar lectura de instrumentos. No reproduce el vuelo real.</p>`);
  P = window.Panel.mount($('#tbl'), { scale: 'c172' });
  const pow = $('#c-pow'), pit = $('#c-pit'), bnk = $('#c-bnk');
  const upd = () => { sim.power = +pow.value; sim.pp = +pit.value; sim.pb = +bnk.value; $('#v-pow').textContent = sim.power + '%'; $('#v-pit').textContent = (sim.pp > 0 ? '+' : '') + sim.pp + '°'; $('#v-bnk').textContent = Math.abs(sim.pb) + '°' + (sim.pb ? (sim.pb > 0 ? ' der.' : ' izq.') : ''); };
  for (const el of [pow, pit, bnk]) el.oninput = upd;
  upd();
  box().querySelector('.row3').onclick = (e) => {
    const t = e.target.closest('[data-t]')?.dataset.t; if (!t) return;
    if (t === 'nivel') { pit.value = 2; bnk.value = 0; pow.value = 62; }
    if (t === 'std') { bnk.value = Math.round(clamp(sim.ias / 10 + 7, 10, 30)) * (sim.pb < 0 ? -1 : 1); }
    if (t === 'reset') { Object.assign(sim, { ias: 95, alt: 8500, hdg: 270, vs: 0, pitch: 0, bank: 0 }); pit.value = 2; bnk.value = 0; pow.value = 62; }
    upd();
  };
  stop(); last = performance.now(); raf = requestAnimationFrame(step);
}
function step(t) {
  if (!$('#tbl') || mode !== 'vuela') { stop(); return; }
  const dt = Math.min(0.1, (t - last) / 1000); last = t;
  // actitud sigue a los controles con algo de inercia
  sim.pitch += (sim.pp - sim.pitch) * Math.min(1, dt * 2.2);
  sim.bank += (sim.pb - sim.bank) * Math.min(1, dt * 1.6);
  // velocidad de equilibrio según potencia y cabeceo
  const target = clamp(38 + sim.power * 1.05 - sim.pitch * 5.2 - Math.abs(sim.bank) * 0.15, 0, 175);
  sim.ias += (target - sim.ias) * Math.min(1, dt / 4);
  const stall = sim.ias < 48 + Math.abs(sim.bank) * 0.35;
  // ascenso: cabeceo por encima del de crucero y potencia sobrante
  let vs = (sim.pitch - 2) * 135 + (sim.power - 62) * 9 - Math.abs(sim.bank) * 6;
  if (stall) vs = Math.min(vs, -900);
  sim.vs += (vs - sim.vs) * Math.min(1, dt * 1.1);
  sim.alt = Math.max(0, sim.alt + sim.vs / 60 * dt);
  sim.rate = sim.ias > 20 ? 1091 * Math.tan(sim.bank * Math.PI / 180) / Math.max(40, sim.ias) : 0;
  sim.hdg = ((sim.hdg + sim.rate * dt) % 360 + 360) % 360;
  sim.slip = clamp((sim.pb - sim.bank) / 40, -1, 1);
  P.set(sim);
  const ann = $('#ann');
  if (ann) {
    const m = [];
    if (stall) m.push(['red', 'Pérdida: baja la nariz y agrega potencia']);
    else if (sim.ias > 163) m.push(['red', 'Pasaste la velocidad que nunca debes exceder']);
    else if (sim.ias > 129) m.push(['amber', 'Arco amarillo: solo con aire tranquilo']);
    if (Math.abs(Math.abs(sim.rate) - 3) < 0.35 && Math.abs(sim.bank) > 5) m.push(['ok', 'Viraje estándar: 3° por segundo']);
    if (sim.alt < 500) m.push(['red', 'Muy bajo']);
    const html = m.map(([c, x]) => `<span class="${c}">${x}</span>`).join('');
    if (ann.innerHTML !== html) ann.innerHTML = html;
  }
  raf = requestAnimationFrame(step);
}

// ---------- 2. Lee el tablero ----------
const VERT = [['sube', 'en ascenso'], ['nivel', 'nivelado'], ['baja', 'en descenso']];
const TURN = [['izq', 'virando a la izquierda'], ['recto', 'en línea recta'], ['der', 'virando a la derecha']];
let LQ = null;
function makeQ() {
  const special = Math.random() < 0.22;
  if (special) {
    const k = ['stall', 'slip', 'skid', 'spiral'][Math.floor(Math.random() * 4)];
    const S = {
      stall: { s: { ias: 52, alt: 6200, hdg: 120, vs: -200, pitch: 16, bank: 0, rate: 0, slip: 0 }, a: 'Nariz muy arriba con velocidad cayendo: cerca de la pérdida', why: 'El horizonte muestra 16° arriba, pero el velocímetro ya está en el borde del arco verde y el variómetro dejó de subir. Baja la nariz y agrega potencia.' },
      slip: { s: { ias: 95, alt: 5000, hdg: 40, vs: 0, pitch: 2, bank: -20, rate: -2.2, slip: -0.7 }, a: 'Viraje a la izquierda resbalando hacia adentro (falta pedal izquierdo)', why: 'La bolita se fue al lado del viraje: es un resbale. Se corrige "pisando la bolita", con pedal izquierdo.' },
      skid: { s: { ias: 95, alt: 5000, hdg: 300, vs: 0, pitch: 2, bank: 15, rate: 3.4, slip: -0.7 }, a: 'Viraje a la derecha con exceso de pedal (derrape)', why: 'La bolita se fue hacia afuera del viraje: es un derrape por exceso de pedal derecho. Pisa la bolita: menos pedal derecho.' },
      spiral: { s: { ias: 150, alt: 4300, hdg: 200, vs: -1800, pitch: -12, bank: 50, rate: 7, slip: 0 }, a: 'Espiral descendente a la derecha: velocidad y descenso aumentando', why: 'Alabeo grande, nariz abajo, velocidad en el arco amarillo y descenso fuerte. Se sale: potencia a ralentí, nivelar alas y luego subir la nariz suavemente.' },
    }[k];
    const pool = ['Nariz muy arriba con velocidad cayendo: cerca de la pérdida', 'Viraje a la izquierda resbalando hacia adentro (falta pedal izquierdo)', 'Viraje a la derecha con exceso de pedal (derrape)', 'Espiral descendente a la derecha: velocidad y descenso aumentando', 'Ascenso normal en línea recta', 'Crucero nivelado con rumbo constante'];
    const opts = [S.a, ...pool.filter((x) => x !== S.a).sort(() => Math.random() - 0.5).slice(0, 3)].sort(() => Math.random() - 0.5);
    return { s: S.s, a: S.a, opts, why: S.why };
  }
  const v = Math.floor(Math.random() * 3), t = Math.floor(Math.random() * 3);
  const bank = t === 1 ? 0 : (t === 0 ? -1 : 1) * (12 + Math.floor(Math.random() * 14));
  const ias = v === 0 ? 72 + Math.random() * 12 : v === 1 ? 100 + Math.random() * 20 : 105 + Math.random() * 20;
  const s = { ias, alt: 3000 + Math.floor(Math.random() * 60) * 100, hdg: Math.floor(Math.random() * 36) * 10, vs: v === 0 ? 500 + Math.random() * 300 : v === 1 ? 0 : -(400 + Math.random() * 400), pitch: v === 0 ? 8 : v === 1 ? 2 : -3, bank, slip: 0 };
  s.rate = 1091 * Math.tan(bank * Math.PI / 180) / ias;
  const ans = cap(`${VERT[v][1]} y ${TURN[t][1]}`);
  const all = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) all.push(cap(`${VERT[i][1]} y ${TURN[j][1]}`));
  const opts = [ans, ...all.filter((x) => x !== ans).sort(() => Math.random() - 0.5).slice(0, 3)].sort(() => Math.random() - 0.5);
  const why = `${v === 0 ? 'El variómetro marca subida y el altímetro gana altura' : v === 1 ? 'El variómetro está en cero y el altímetro no se mueve' : 'El variómetro marca bajada y el altímetro pierde altura'}. ${t === 1 ? 'Las alas están niveladas en el horizonte y el rumbo no cambia' : `El horizonte muestra ${Math.abs(bank)}° de alabeo y el coordinador cae hacia la ${t === 0 ? 'izquierda' : 'derecha'}`}.`;
  return { s, a: ans, opts, why };
}
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
function lee() {
  if (!LQ || LQ.i >= 10 && LQ.done) LQ = { i: 0, ok: 0, q: makeQ(), pick: null, done: false };
  const Q = LQ.q;
  if (LQ.i >= 10) {
    LQ.done = true;
    shell(`<div class="score"><div class="big">${LQ.ok}/10</div><p>${LQ.ok >= 8 ? 'Lees el tablero con soltura.' : 'Repite: primero el horizonte, luego confirma con los demás.'}</p></div><button class="btn" id="tagain">Otra ronda</button>`);
    $('#tagain').onclick = () => { LQ = null; lee(); };
    return;
  }
  shell(`<div class="qhead"><span>Pregunta ${LQ.i + 1} de 10</span><span>${LQ.ok} bien</span></div><div class="qbar"><i style="width:${LQ.i * 10}%"></i></div>
  <div class="tblcard"><div id="tbl"></div></div>
  <p class="qq">¿Qué está haciendo el avión?</p>
  <div id="topts">${Q.opts.map((o, k) => `<button class="opt ${LQ.pick == null ? '' : o === Q.a ? 'ok' : k === LQ.pick ? 'bad' : ''}" data-k="${k}">${esc(o)}</button>`).join('')}</div>
  ${LQ.pick != null ? `<div class="expl"><b>${Q.opts[LQ.pick] === Q.a ? 'Bien.' : 'No.'}</b> ${esc(Q.why)}</div><button class="btn" id="tnext">${LQ.i === 9 ? 'Ver resultado' : 'Siguiente'}</button>` : ''}`);
  stop();
  P = window.Panel.mount($('#tbl'), { scale: 'c172' });
  P.set(Q.s);
  $('#topts').onclick = (e) => { const b = e.target.closest('[data-k]'); if (!b || LQ.pick != null) return; LQ.pick = +b.dataset.k; if (Q.opts[LQ.pick] === Q.a) LQ.ok++; lee(); };
  const n = $('#tnext'); if (n) n.onclick = () => { LQ.i++; LQ.pick = null; LQ.q = makeQ(); lee(); };
}

// ---------- 3. Avión real ----------
function real(hex) {
  const planes = window.Cabina.planes;
  if (hex) liveHex = hex;
  const list = planes ? [...planes.values()].filter((p) => p.alt !== 'g' && p.gs).sort((a, b) => (b.alt || 0) - (a.alt || 0)) : [];
  if (liveHex && planes && !planes.get(liveHex)) liveHex = null;
  if (!liveHex && list.length) liveHex = list[0].hex;
  const p = liveHex && planes?.get(liveHex);
  shell(`${p ? `<div class="tblhead"><div><b>${esc(p.cs || p.r || p.hex.toUpperCase())}</b><small>${esc(window.Cabina.tipoNombre(p.t, p.desc))}${p.r ? ' · ' + esc(p.r) : ''}</small></div><select id="tsel" class="inp">${list.slice(0, 40).map((x) => `<option value="${x.hex}" ${x.hex === liveHex ? 'selected' : ''}>${esc(x.cs || x.r || x.hex)} · ${n0(x.alt)} ft</option>`).join('')}</select></div>
  <div class="tblcard"><div id="tbl"></div></div>
  <p class="foot" style="margin:8px 4px 20px">Con los datos que el avión transmite por ADS-B: altitud barométrica, velocidad (indicada si la manda, si no, sobre el suelo), rumbo, régimen de ascenso y altitud. El alabeo y el viraje se calculan del cambio de rumbo, y el cabeceo es aproximado.</p>`
  : `<div class="empty"><svg><use href="#i-radar"/></svg><b>Sin aviones en vuelo cerca</b>Abre el Radar para cargar los vuelos de tu zona y vuelve aquí.</div>`}`);
  stop();
  if (!p) return;
  P = window.Panel.mount($('#tbl'), { scale: (p.ias || p.gs) > 180 ? 'jet' : 'c172' });
  $('#tsel').onchange = (e) => { liveHex = e.target.value; prevLive = null; real(); };
  prevLive = null; feed(); clearInterval(liveT); liveT = setInterval(() => { if (!$('#tbl') || mode !== 'real') { clearInterval(liveT); return; } feed(); }, 1000);
}
function feed() {
  const p = window.Cabina.planes?.get(liveHex); if (!p || !P) return;
  let rate = 0;
  if (prevLive && prevLive.ts !== p.ts && p.trk != null && prevLive.trk != null) {
    let d = p.trk - prevLive.trk; if (d > 180) d -= 360; if (d < -180) d += 360;
    rate = clamp(d / Math.max(1, (p.ts - prevLive.ts) / 1000), -6, 6);
  } else if (prevLive) rate = prevLive.rate || 0;
  const spd = p.ias || p.gs || 0;
  const bank = clamp(Math.atan(rate * Math.max(60, spd) / 1091) * 180 / Math.PI, -45, 45);
  const pitch = clamp((p.vs || 0) / Math.max(60, spd) / 101.3 * 57.3 + 2, -15, 20);
  P.set({ ias: spd, alt: p.alt === 'g' ? 0 : p.alt || 0, hdg: p.trk || 0, vs: p.vs || 0, rate, bank, pitch, slip: 0, baro: 29.92 });
  if (!prevLive || prevLive.ts !== p.ts) prevLive = { ts: p.ts, trk: p.trk, rate };
}

function show(h) {
  stop(); clearInterval(liveT);
  const m = (h || '').match(/^esc-panel(?:-([0-9a-f~]{6,7}))?$/);
  if (m && m[1]) { mode = 'real'; liveHex = m[1]; }
  if (mode === 'vuela') vuela(); else if (mode === 'lee') lee(); else real();
}
window.Tablero = { show, stop: () => { stop(); clearInterval(liveT); } };
})();
