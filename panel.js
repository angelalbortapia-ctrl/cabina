// Tablero de seis instrumentos básicos (six-pack) dibujado en SVG.
// Velocímetro, horizonte artificial, altímetro, coordinador de viraje, indicador de rumbo y variómetro.
(function () {
'use strict';
const NS = 'http://www.w3.org/2000/svg';
const rad = (d) => d * Math.PI / 180;
const pol = (cx, cy, r, a) => [cx + r * Math.sin(rad(a)), cy - r * Math.cos(rad(a))];
const f1 = (n) => Math.round(n * 10) / 10;

function ticks(cx, cy, r1, r2, from, to, step, w, color = '#fff') {
  let s = '';
  for (let a = from; a <= to + 0.001; a += step) { const [x1, y1] = pol(cx, cy, r1, a), [x2, y2] = pol(cx, cy, r2, a); s += `<line x1="${f1(x1)}" y1="${f1(y1)}" x2="${f1(x2)}" y2="${f1(y2)}" stroke="${color}" stroke-width="${w}"/>`; }
  return s;
}
function arc(cx, cy, r, a1, a2, color, w) {
  const [x1, y1] = pol(cx, cy, r, a1), [x2, y2] = pol(cx, cy, r, a2);
  return `<path d="M${f1(x1)} ${f1(y1)} A${r} ${r} 0 ${a2 - a1 > 180 ? 1 : 0} 1 ${f1(x2)} ${f1(y2)}" fill="none" stroke="${color}" stroke-width="${w}"/>`;
}
// halo: contorno del color de la carátula para que el texto se lea aunque una aguja pase por debajo
const HALO = ' stroke="#121418" stroke-width="3.5" stroke-linejoin="round" paint-order="stroke"';
function labelH(cx, cy, r, a, t, size = 13) { return label(cx, cy, r, a, t, size).replace('<text ', '<text' + HALO + ' '); }
function label(cx, cy, r, a, t, size = 13) { const [x, y] = pol(cx, cy, r, a); return `<text x="${f1(x)}" y="${f1(y + size * 0.36)}" font-size="${size}" text-anchor="middle" fill="#fff" font-weight="600">${t}</text>`; }
const bezel = (inner) => `<circle cx="100" cy="100" r="97" fill="#2b2f36"/><circle cx="100" cy="100" r="91" fill="#121418"/>${inner}<circle cx="100" cy="100" r="91" fill="none" stroke="rgba(255,255,255,.06)" stroke-width="2"/>`;
const needle = (id, len, w = 4, col = '#fff') => `<g id="${id}"><path d="M${100 - w / 2} 108 L${100 - w / 2} ${100 - len + 8} L100 ${100 - len} L${100 + w / 2} ${100 - len + 8} L${100 + w / 2} 108 Z" fill="${col}"/></g>`;
const hub = '<circle cx="100" cy="100" r="7" fill="#3a3f47"/><circle cx="100" cy="100" r="2.5" fill="#888"/>';

// Escalas: avioneta (Cessna 172) o jet
const SC = {
  c172: { asiMax: 200, a0: 20, a1: 340, arcs: [[40, 85, '#e9e9e9', 7, 78], [48, 129, '#2fb344', 7, 84], [129, 163, '#e8b100', 7, 84]], red: 163, labels: [40, 60, 80, 100, 120, 140, 160, 180] },
  jet: { asiMax: 400, a0: 20, a1: 340, arcs: [], red: 350, labels: [50, 100, 150, 200, 250, 300, 350] },
};
function asiAngle(v, sc) { const k = Math.max(0, Math.min(sc.asiMax, v)) / sc.asiMax; return sc.a0 + k * (sc.a1 - sc.a0); }

function svgASI(sc) {
  let s = '';
  for (const [a, b, c, w, r] of sc.arcs) s += arc(100, 100, r, asiAngle(a, sc), asiAngle(b, sc), c, w);
  s += ticks(100, 100, 88, 78, sc.a0, sc.a1, (sc.a1 - sc.a0) / (sc.asiMax / 10), 2);
  s += ticks(100, 100, 88, 74, sc.a0, sc.a1, (sc.a1 - sc.a0) / (sc.asiMax / 20), 3);
  const [rx1, ry1] = pol(100, 100, 89, asiAngle(sc.red, sc)), [rx2, ry2] = pol(100, 100, 72, asiAngle(sc.red, sc));
  s += `<line x1="${f1(rx1)}" y1="${f1(ry1)}" x2="${f1(rx2)}" y2="${f1(ry2)}" stroke="#ff3b30" stroke-width="4"/>`;
  for (const v of sc.labels) s += label(100, 100, 60, asiAngle(v, sc), v, 14);
  s += `<text x="100" y="140" font-size="11" text-anchor="middle" fill="#cfd3da">NUDOS</text>`;
  return bezel(s + needle('n', 80) + hub);
}
function svgATT() {
  let ladder = '';
  for (const p of [-20, -15, -10, -5, 5, 10, 15, 20]) {
    const y = 100 - p * 3, w = p % 10 === 0 ? 34 : 16;
    ladder += `<line x1="${100 - w}" y1="${y}" x2="${100 + w}" y2="${y}" stroke="#fff" stroke-width="2"/>`;
    if (p % 10 === 0) ladder += `<text x="${100 - w - 12}" y="${y + 4}" font-size="11" fill="#fff" text-anchor="middle">${Math.abs(p)}</text><text x="${100 + w + 12}" y="${y + 4}" font-size="11" fill="#fff" text-anchor="middle">${Math.abs(p)}</text>`;
  }
  let bank = '';
  for (const a of [-60, -45, -30, -20, -10, 10, 20, 30, 45, 60]) { const L = Math.abs(a) === 30 || Math.abs(a) === 60 ? 14 : 8; const [x1, y1] = pol(100, 100, 88, a), [x2, y2] = pol(100, 100, 88 - L, a); bank += `<line x1="${f1(x1)}" y1="${f1(y1)}" x2="${f1(x2)}" y2="${f1(y2)}" stroke="#fff" stroke-width="${L > 10 ? 3 : 2}"/>`; }
  bank += '<path d="M100 14 l-6 -9 h12 z" fill="#fff"/>';
  return `<defs><clipPath id="attc"><circle cx="100" cy="100" r="90"/></clipPath></defs>
  <circle cx="100" cy="100" r="97" fill="#2b2f36"/>
  <g clip-path="url(#attc)"><g id="hz"><g id="hzp"><rect x="-200" y="-300" width="600" height="400" fill="#3b8be0"/><rect x="-200" y="100" width="600" height="400" fill="#9a6331"/><line x1="-200" y1="100" x2="400" y2="100" stroke="#fff" stroke-width="2.5"/>${ladder}</g>${bank}</g></g>
  <path d="M100 13 l-7 12 h14 z" fill="#ffb000"/>
  <path d="M44 102 h34 l6 8 M156 102 h-34 l-6 8" fill="none" stroke="#ffb000" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="100" cy="102" r="4" fill="#ffb000"/>
  <circle cx="100" cy="100" r="91" fill="none" stroke="#121418" stroke-width="3"/>`;
}
function svgALT() {
  let s = ticks(100, 100, 88, 80, 0, 352.8, 7.2, 1.6) + ticks(100, 100, 88, 74, 0, 324, 36, 3);
  let top = '';
  for (let i = 0; i < 10; i++) top += labelH(100, 100, 63, i * 36, i, 15);
  s += `<rect x="128" y="92" width="34" height="16" rx="2" fill="#000" stroke="#555"/><text id="kw" x="145" y="104.5" font-size="10" text-anchor="middle" fill="#fff">29.92</text>`;
  // las leyendas van arriba de las agujas con halo: las tres agujas barren toda la carátula
  top += `<text x="100" y="74" font-size="10" text-anchor="middle" fill="#cfd3da" letter-spacing="1"${HALO}>ALT</text><text x="100" y="140" font-size="9" text-anchor="middle" fill="#cfd3da"${HALO}>100 FT</text>`;
  const n10k = '<g id="n3"><path d="M98.5 100 L98.5 30 L95 22 L100 14 L105 22 L101.5 30 L101.5 100 Z" fill="#fff" opacity=".55"/></g>';
  const n1k = '<g id="n2"><path d="M95 104 L96 52 L100 44 L104 52 L105 104 Z" fill="#fff"/></g>';
  return bezel(s + n10k + n1k + needle('n1', 82, 3.6) + hub + top);
}
function svgTC() {
  let s = '';
  s += `<line x1="22" y1="106" x2="40" y2="106" stroke="#fff" stroke-width="3"/><line x1="160" y1="106" x2="178" y2="106" stroke="#fff" stroke-width="3"/>`;
  for (const a of [-20, 20]) { const g = `rotate(${a} 100 100)`; s += `<g transform="${g}"><line x1="22" y1="106" x2="40" y2="106" stroke="#fff" stroke-width="3"/><line x1="160" y1="106" x2="178" y2="106" stroke="#fff" stroke-width="3"/></g>`; }
  s += `<text x="42" y="148" font-size="13" fill="#fff" font-weight="700">L</text><text x="150" y="148" font-size="13" fill="#fff" font-weight="700">R</text>
  <text x="100" y="58" font-size="9" text-anchor="middle" fill="#cfd3da">COORDINADOR</text><text x="100" y="176" font-size="8.5" text-anchor="middle" fill="#cfd3da">2 MIN · SIN INFO DE CABECEO</text>
  <path d="M58 140 Q100 160 142 140" fill="none" stroke="#e0e0e0" stroke-width="16" stroke-linecap="round"/><path d="M58 140 Q100 160 142 140" fill="none" stroke="#1d2026" stroke-width="12" stroke-linecap="round"/>
  <line x1="92" y1="140" x2="92" y2="158" stroke="#fff" stroke-width="1.5"/><line x1="108" y1="140" x2="108" y2="158" stroke="#fff" stroke-width="1.5"/>
  <g id="ball"><circle cx="100" cy="149.5" r="5.5" fill="#f4f4f4"/></g>
  <g id="tc"><path d="M30 104 h60 a10 10 0 0 1 20 0 h60" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M100 94 v-12 M92 84 h16" stroke="#fff" stroke-width="4" stroke-linecap="round"/><circle cx="100" cy="104" r="6" fill="#fff"/></g>`;
  return bezel(s);
}
function svgHI() {
  let card = ticks(100, 100, 88, 80, 0, 355, 5, 1.6) + ticks(100, 100, 88, 74, 0, 330, 30, 3);
  const L = { 0: 'N', 90: 'E', 180: 'S', 270: 'W' };
  for (let a = 0; a < 360; a += 30) card += label(100, 100, 62, a, L[a] || a / 10, L[a] ? 17 : 13);
  return bezel(`<g id="card">${card}</g>
  <path d="M100 26 v-16 M100 26 l-5 -9 h10 z" stroke="#ffb000" stroke-width="3" fill="#ffb000"/>
  ${[45, 135, 225, 315].map((a) => { const [x1, y1] = pol(100, 100, 96, a), [x2, y2] = pol(100, 100, 88, a); return `<line x1="${f1(x1)}" y1="${f1(y1)}" x2="${f1(x2)}" y2="${f1(y2)}" stroke="#ffb000" stroke-width="3"/>`; }).join('')}
  <path d="M100 66 v58 M78 92 h44 M90 120 h20" stroke="#ffb000" stroke-width="4.5" stroke-linecap="round" fill="none"/>`);
}
// Variómetro: 0 a la izquierda (270°), ±2000 ft/min = ±170°
const vsiA = (v) => 270 + Math.max(-2000, Math.min(2000, v)) / 2000 * 170;
function svgVSI() {
  let s = '';
  for (let v = -2000; v <= 2000; v += 100) { const big = v % 500 === 0; const a = vsiA(v); const [x1, y1] = pol(100, 100, 88, a), [x2, y2] = pol(100, 100, big ? 74 : 81, a); s += `<line x1="${f1(x1)}" y1="${f1(y1)}" x2="${f1(x2)}" y2="${f1(y2)}" stroke="#fff" stroke-width="${big ? 3 : 1.5}"/>`; }
  let top = '';
  for (const v of [0, 5, 10, 15, 20]) { top += labelH(100, 100, 62, vsiA(v * 100), v, 14); if (v) top += labelH(100, 100, 62, vsiA(-v * 100), v, 14); }
  top += `<text x="122" y="70" font-size="10" fill="#cfd3da"${HALO}>SUBE</text><text x="122" y="138" font-size="10" fill="#cfd3da"${HALO}>BAJA</text>`;
  // la unidad va en la cuña que la aguja nunca barre: entre +2,000 y -2,000 ft/min, a la derecha
  s += `<text x="180" y="98.5" font-size="7" text-anchor="middle" fill="#cfd3da">×100</text><text x="180" y="106.5" font-size="6" text-anchor="middle" fill="#cfd3da">FT/MIN</text>`;
  return bezel(s + needle('n', 80) + hub + top);
}

const NAMES = [['asi', 'Velocímetro'], ['att', 'Horizonte artificial'], ['alt', 'Altímetro'], ['tc', 'Coordinador de viraje'], ['hi', 'Indicador de rumbo'], ['vsi', 'Variómetro']];

function mount(el, opts = {}) {
  const sc = SC[opts.scale || 'c172'];
  const svgs = { asi: svgASI(sc), att: svgATT(), alt: svgALT(), tc: svgTC(), hi: svgHI(), vsi: svgVSI() };
  el.innerHTML = `<div class="six">${NAMES.map(([k, n]) => `<figure class="ins" data-k="${k}"><svg viewBox="0 0 200 200" class="g-${k}" role="img" aria-label="${n}">${svgs[k]}</svg><figcaption><span>${n}</span><b data-r="${k}">—</b></figcaption></figure>`).join('')}</div>`;
  const q = (k, sel) => el.querySelector(`.g-${k} ${sel}`);
  const R = (k) => el.querySelector(`[data-r="${k}"]`);
  const st = { ias: 0, alt: 0, hdg: 0, vs: 0, pitch: 0, bank: 0, rate: 0, slip: 0, baro: 29.92 };
  function set(s) {
    Object.assign(st, s);
    q('asi', '#n').setAttribute('transform', `rotate(${f1(asiAngle(st.ias, sc))} 100 100)`);
    q('att', '#hz').setAttribute('transform', `rotate(${f1(-st.bank)} 100 100)`);
    q('att', '#hzp').setAttribute('transform', `translate(0 ${f1(Math.max(-25, Math.min(25, st.pitch)) * 3)})`);
    const a = Math.max(-2000, st.alt);
    q('alt', '#n1').setAttribute('transform', `rotate(${f1((a % 1000) / 1000 * 360)} 100 100)`);
    q('alt', '#n2').setAttribute('transform', `rotate(${f1((a % 10000) / 10000 * 360)} 100 100)`);
    q('alt', '#n3').setAttribute('transform', `rotate(${f1((a % 100000) / 100000 * 360)} 100 100)`);
    q('alt', '#kw').textContent = st.baro.toFixed(2);
    q('tc', '#tc').setAttribute('transform', `rotate(${f1(Math.max(-30, Math.min(30, st.rate / 3 * 20)))} 100 104)`);
    const bx = Math.max(-34, Math.min(34, st.slip * 34));
    q('tc', '#ball').setAttribute('transform', `translate(${f1(bx)} ${f1(Math.abs(bx) / 34 * -6)})`);
    q('hi', '#card').setAttribute('transform', `rotate(${f1(-st.hdg)} 100 100)`);
    q('vsi', '#n').setAttribute('transform', `rotate(${f1(vsiA(st.vs) - 360)} 100 100)`);
    const fm = (n) => Math.round(n).toLocaleString('es-MX');
    R('asi').textContent = `${fm(st.ias)} kt`;
    R('att').textContent = `${st.pitch >= 0 ? '+' : ''}${Math.round(st.pitch)}° · alabeo ${Math.abs(Math.round(st.bank))}°${Math.abs(st.bank) >= 1 ? (st.bank > 0 ? ' der.' : ' izq.') : ''}`;
    R('alt').textContent = `${fm(st.alt)} ft`;
    R('tc').textContent = Math.abs(st.rate) < 0.3 ? 'Sin viraje' : `${Math.abs(st.rate).toFixed(1)}°/s ${st.rate > 0 ? 'der.' : 'izq.'}`;
    R('hi').textContent = `${String(Math.round(((st.hdg % 360) + 360) % 360)).padStart(3, '0')}°`;
    R('vsi').textContent = Math.abs(st.vs) < 50 ? 'Nivelado' : `${st.vs > 0 ? '↑' : '↓'} ${fm(Math.abs(st.vs))} ft/min`;
  }
  set({});
  return { set, state: st };
}
window.Panel = { mount };
})();
