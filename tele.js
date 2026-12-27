// Tu tele: manda a la app de Roku el avión que tocas. Solo viaja qué avión es; nunca tu ubicación. Tu vuelo lo manda vuela/js/entele.js.
// La llave de la tele se queda en este teléfono (localStorage «cabina-tele»). Las funciones están en supabase/tele.sql.
(() => {
'use strict';
const RPC = 'https://amloxigjxnyhikfyoqae.supabase.co/rest/v1/rpc/', K = 'sb_publishable_RYKGOtbEbiIkMu0f-2pZFQ_fwHSeG0t', L = 'cabina-tele';
const lee = () => { try { return JSON.parse(localStorage.getItem(L)) || {}; } catch { return {}; } };
const pon = (x) => { try { x ? localStorage.setItem(L, JSON.stringify(x)) : localStorage.removeItem(L); } catch {} };
const di = (t, s) => window.Cabina?.toast?.(t, s);
async function rpc(f, d) {
  const c = new AbortController(), to = setTimeout(() => c.abort(), 9000);
  try { const r = await fetch(RPC + f, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: K }, body: JSON.stringify(d), signal: c.signal }); return r.ok ? await r.json() : { error: 'red' }; } catch { return { error: 'red' }; } finally { clearTimeout(to); }
}
const limpia = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
async function une(codigo) {
  const c = limpia(codigo); if (c.length !== 6) return 'Son seis letras o números. Salen en la tele.';
  const r = await rpc('tele_une', { p_codigo: c });
  if (r.llave) { pon({ llave: r.llave, auto: true }); return ''; }
  return r.error === 'codigo' ? 'Ese código no sirve o ya venció. Pide otro en la tele.' : r.error === 'espera' ? 'Demasiados intentos. Espera un minuto.' : 'No hubo conexión. Intenta otra vez.';
}
let t = 0, ult = '';
async function manda(o) {
  const e = lee(); if (!e.llave) return;
  const r = await rpc('tele_manda', { p_llave: e.llave, p_orden: o });
  if (r.error === 'enlace') { pon(null); di('Tu tele se desenlazó', 'Pide otro código en la tele: botón *, Manejar con mi iPhone'); pinta(); }
  else if (r.error) di('No llegó a la tele', 'Revisa tu conexión');
  else if (!r.encendida) di('Cabina no está abierta en la tele', 'Ábrela y vuelve a tocar el avión');
}
// se espera un momento por si vas pasando de un avión a otro
function elige(p) {
  const e = lee(); if (!e.llave || !e.auto || !/^[0-9a-f]{6}$/.test(p?.hex || '') || p.hex === ult) return;
  ult = p.hex; clearTimeout(t); t = setTimeout(() => manda({ k: 'avion', hex: p.hex, cs: p.cs || '' }), 350);
}
function ajustes() {
  const e = lee();
  return `<div class="gt">Tu tele</div><div class="group" id="tele-g">${e.llave ? `
    <label class="item row"><span class="t"><b>Mandar el avión que toco</b><small style="white-space:normal">Tocas uno en el radar y sale en grande en tu Roku.</small></span><input type="checkbox" class="sw" data-tele="auto" ${e.auto ? 'checked' : ''}></label>
    <label class="item row"><span class="t"><b>Ver mis vuelos en la tele</b><small style="white-space:normal">Vuelas en el iPhone y en la tele sale el mapa con tu trayectoria.</small></span><input type="checkbox" class="sw" data-tele="vuelo" ${e.vuelo !== false ? 'checked' : ''}></label>
    <button class="item" data-tele="radar"><span class="t"><b>Ver el radar en la tele</b></span><svg class="ch"><use href="#i-chev"/></svg></button>
    <button class="item" data-tele="tablero"><span class="t"><b>Ver el tablero en la tele</b></span><svg class="ch"><use href="#i-chev"/></svg></button>
    <button class="item" data-tele="quita"><span class="t"><b style="color:var(--bad)">Quitar esta tele</b></span></button>` : `
    <div class="item"><span class="t"><b>Enlazar con Cabina en tu Roku</b><small style="white-space:normal">En la tele: botón *, Manejar con mi iPhone. Escribe aquí el código que sale.</small></span></div>
    <form class="item" id="tele-f"><input class="inp mono" id="tele-c" maxlength="7" autocapitalize="characters" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="done" placeholder="ABC 123" aria-label="Código de la tele" style="flex:1"><button class="link">Enlazar</button></form>`}</div>
   <p class="foot" id="tele-m" role="status">Solo viaja qué avión tocaste y la posición del avión del juego. Tu ubicación no sale de tu teléfono.</p>`;
}
function pinta() { const g = document.getElementById('tele-g'); if (!g) return; const d = document.createElement('div'); d.innerHTML = ajustes(); g.previousElementSibling.remove(); document.getElementById('tele-m').remove(); g.replaceWith(...d.childNodes); }
document.addEventListener('submit', async (ev) => {
  if (ev.target.id !== 'tele-f') return; ev.preventDefault();
  const b = ev.target.querySelector('button'), m = document.getElementById('tele-m'); b.disabled = true; m.textContent = 'Enlazando…';
  const err = await une(document.getElementById('tele-c').value); b.disabled = false;
  if (err) m.textContent = err; else { pinta(); di('Listo, ya maneja tu tele', 'Toca un avión en el radar y sale allá'); }
});
document.addEventListener('click', (ev) => {
  const b = ev.target.closest?.('button[data-tele]'); if (!b) return;
  if (b.dataset.tele === 'quita') { pon(null); pinta(); } else manda({ k: b.dataset.tele });
});
document.addEventListener('change', (ev) => { const k = ev.target.dataset?.tele; if (k === 'auto' || k === 'vuelo') pon({ ...lee(), [k]: ev.target.checked }); });
// la liga del código QR: ?tele=ABC123
(async () => {
  const q = new URLSearchParams(location.search), c = q.get('tele'); if (!c) return;
  q.delete('tele'); history.replaceState(null, '', location.pathname + (String(q) ? '?' + q : '') + location.hash);
  const err = await une(c); setTimeout(() => di(err ? 'No se enlazó la tele' : 'Listo, ya maneja tu tele', err || 'Toca un avión en el radar y sale allá'), 600); pinta();
})();
window.Tele = { elige, ajustes, une, manda, limpia };
})();
