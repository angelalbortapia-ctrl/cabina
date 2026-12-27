// «Esto no me gusta»: una línea que llega al buzón de Albor con la pantalla y la versión. Nada más.
// Si no hay red se guarda en el teléfono y sale después. La clave es la pública del proyecto.
(() => {
'use strict';
const URL_ = 'https://amloxigjxnyhikfyoqae.supabase.co/rest/v1/rpc/queja', K = 'sb_publishable_RYKGOtbEbiIkMu0f-2pZFQ_fwHSeG0t', L = 'cabina-quejas';
const lee = () => { try { return JSON.parse(localStorage.getItem(L)) || []; } catch { return []; } }, pon = (x) => { try { localStorage.setItem(L, JSON.stringify(x)); } catch {} };
let va = false;
// true: llegó · false: queda guardada
async function manda() { if (va) return false; va = true; let bien = true; try { for (let L2 = lee(); L2.length; L2 = lee()) { const q = L2[0]; let r; try { const x = await fetch(URL_, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: K }, body: JSON.stringify({ p_app: 'cabina', p_pantalla: q.p, p_texto: q.t, p_version: q.v }) }); r = x.ok ? await x.json() : null; } catch { r = null; } if (!r || r.error === 'tope por hora') { bien = false; break; } pon(lee().slice(1)); } } finally { va = false; } return bien; }
const pantalla = () => { const v = document.querySelector('.view:not([hidden])')?.dataset.v || ''; return (location.hash.slice(1) || v || 'inicio').slice(0, 80); };
function abre(p = pantalla(), v = window.CABINA_VER || '', fin) {
  const d = document.createElement('div'); d.className = 'qj'; d.innerHTML = '<form class="qj-c"><label for="qj-t">¿Qué no te gusta?</label><input id="qj-t" maxlength="300" autocomplete="off" enterkeyhint="send" placeholder="Dos palabras bastan"><div><button type="button" class="qj-x">Cancelar</button><button class="qj-s">Mandar</button></div><p role="status"></p></form>';
  const cierra = () => { d.remove(); fin?.(); }, i = d.querySelector('input'), e = d.querySelector('p'); d.addEventListener('click', (ev) => { if (ev.target === d || ev.target.closest('.qj-x')) cierra(); }); d.addEventListener('keydown', (ev) => { ev.stopPropagation(); if (ev.key === 'Escape') cierra(); });
  d.querySelector('form').onsubmit = async (ev) => { ev.preventDefault(); const t = i.value.trim(); if (!t) { i.focus(); return; } pon([...lee(), { p: String(p).slice(0, 80), t, v: 'v' + v }].slice(-20)); d.querySelector('.qj-s').disabled = true; const ok = await manda(); e.textContent = ok ? 'Lo recibió Albor.' : 'Sin conexión. Se manda sola cuando vuelva.'; setTimeout(cierra, 1300); };
  document.body.append(d); i.focus();
}
addEventListener('online', manda); setTimeout(manda, 4000);
document.addEventListener('click', (e) => { if (e.target.closest?.('[data-queja]')) abre(); });
window.Queja = { abre, manda };
})();
