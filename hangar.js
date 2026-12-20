// Cabina · hangar: rareza, récords, rango por diversidad, racha con días de descanso, mapa de actividad y tarjeta para compartir.
// Todo se calcula en el teléfono con la bitácora; nada sale del aparato salvo lo que compartas tú.
(() => {
const N = window.Nucleo, C = window.Cabina;
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (v) => v == null ? '—' : Math.round(v).toLocaleString('es-MX');
const dayKey = (t) => new Date(t).toLocaleDateString('en-CA', { timeZone: N.TZ });
// rareza por tipo: los de la lista de raros, luego los de fuselaje ancho, luego el resto
const ANCHOS = /^(A3[3-5]\d|A34\d|B76\d|B77\w|B78\w|B74\w|MD11|DC10|IL96|A30\d|A31[01])$/;
function rareza(t) {
  if (!t) return { k: 0, n: 'Común' };
  if (N.RAROS[t]) return { k: 3, n: 'Raro' };
  if (ANCHOS.test(t)) return { k: 2, n: 'Poco común' };
  if (/^(C1[3-7]\d|C208|PC12|BE\d|AT[47]\d|DH8\w|E1\d\d|E2\d\d|E\d{3}|CRJ\w|A2\d\w|A3[12]\w|B7[0-3]\w|B38M|B39M)$/.test(t)) return { k: 1, n: 'Común' };
  return { k: 1, n: 'Común' };
}
const RANGOS = [[0, 'Alumno de rampa'], [5, 'Observador'], [15, 'Spotter'], [30, 'Spotter senior'], [50, 'Jefe de plataforma']];
function rango(log) {
  const tipos = new Set(log.map((x) => x.tipo || x.tn).filter(Boolean)).size, als = new Set(log.map((x) => x.al).filter(Boolean)).size;
  const pts = tipos + Math.floor(als / 2);
  let r = RANGOS[0], sig = null;
  for (let i = 0; i < RANGOS.length; i++) if (pts >= RANGOS[i][0]) { r = RANGOS[i]; sig = RANGOS[i + 1] || null; }
  return { n: r[1], pts, tipos, als, falta: sig ? sig[0] - pts : 0, sig: sig ? sig[1] : null };
}
// racha: días seguidos con avistamiento o práctica; cada 7 días seguidos se gana un día de descanso (máximo 2)
function racha(dias) {
  const set = new Set(dias), d = new Date();
  if (!set.has(dayKey(d))) d.setDate(d.getDate() - 1); // hoy sin actividad todavía no rompe la racha
  const h = []; for (let i = 0; i < 400; i++) { h.push(set.has(dayKey(d))); d.setDate(d.getDate() - 1); }
  let n = 0, guardados = 0, corrida = 0;
  for (let i = h.length - 1; i >= 0; i--) {
    if (h[i]) { n++; corrida++; if (corrida % 7 === 0) guardados = Math.min(2, guardados + 1); }
    else if (n > 0 && guardados > 0) guardados--; // un día de descanso cubre el hueco
    else { n = 0; corrida = 0; guardados = 0; }
  }
  return { n, guardados };
}
function records(log) {
  const pick = (f, k) => log.reduce((b, x) => (f(x) != null && (!b || f(x) > f(b)) ? x : b), null);
  const porDia = {}; for (const x of log) { const k = dayKey(x.t); (porDia[k] = porDia[k] || new Set()).add(x.tipo || x.tn); }
  const mejorDia = Object.entries(porDia).sort((a, b) => b[1].size - a[1].size)[0];
  const primero = log[log.length - 1];
  return [
    primero && { t: 'Primer avistamiento', v: primero.cs || primero.reg || primero.hex, s: new Date(primero.t).toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' }) },
    pick((x) => x.km) && { t: 'El más lejano', v: fmt(pick((x) => x.km).km) + ' km', s: pick((x) => x.km).cs || pick((x) => x.km).tn },
    pick((x) => typeof x.alt === 'number' ? x.alt : null) && { t: 'El más alto', v: fmt(pick((x) => typeof x.alt === 'number' ? x.alt : null).alt) + ' ft', s: pick((x) => typeof x.alt === 'number' ? x.alt : null).cs },
    pick((x) => x.gs) && { t: 'El más rápido', v: fmt(pick((x) => x.gs).gs) + ' kt', s: pick((x) => x.gs).cs },
    mejorDia && { t: 'Más tipos en un día', v: String(mejorDia[1].size), s: new Date(mejorDia[0] + 'T12:00:00').toLocaleDateString('es-MX', { day: 'numeric', month: 'long' }) },
  ].filter(Boolean);
}
// mapa de actividad de 12 semanas, dibujado aquí mismo
function mapaActividad(cuenta) {
  const S = 12, cel = 14, g = 3, hoy = new Date(); const ini = new Date(hoy); ini.setDate(hoy.getDate() - (S * 7 - 1));
  const max = Math.max(1, ...Object.values(cuenta));
  let r = '';
  for (let w = 0; w < S; w++) for (let d = 0; d < 7; d++) {
    const dt = new Date(ini); dt.setDate(ini.getDate() + w * 7 + d); if (dt > hoy) continue;
    const n = cuenta[dayKey(dt)] || 0, o = n ? 0.25 + 0.75 * n / max : 0;
    r += `<rect x="${w * (cel + g)}" y="${d * (cel + g)}" width="${cel}" height="${cel}" rx="3" style="fill:${n ? "var(--ink2)" : "var(--sunk)"}" ${n ? `fill-opacity="${o.toFixed(2)}"` : ''}><title>${dayKey(dt)}: ${n}</title></rect>`;
  }
  return `<svg viewBox="0 0 ${S * (cel + g)} ${7 * (cel + g)}" style="width:100%;max-width:340px;height:auto;display:block" role="img" aria-label="Actividad de las últimas 12 semanas">${r}</svg>`;
}
// tarjeta para compartir: lienzo propio (sin bibliotecas), 1080×1350
async function tarjeta(x) {
  await document.fonts?.ready;
  const cv = document.createElement('canvas'); cv.width = 1080; cv.height = 1350; const c = cv.getContext('2d');
  const noche = document.documentElement.dataset.tema === 'noche', bg = noche ? '#0E1217' : '#F4F2EE', ink = noche ? '#E6EDF3' : '#1B2330', ink2 = noche ? '#A9B4C0' : '#4A5260', line = noche ? '#27303B' : '#D9D6CF';
  c.fillStyle = bg; c.fillRect(0, 0, 1080, 1350);
  c.fillStyle = ink2; c.font = '600 40px Inter, sans-serif'; c.fillText('Cabina · avistamiento', 80, 130);
  c.fillStyle = ink; c.font = '600 150px JBM, ui-monospace, monospace'; c.fillText(x.cs || x.reg || x.hex.toUpperCase(), 80, 330);
  c.font = '400 54px Inter, sans-serif'; c.fillStyle = ink; c.fillText(x.tn || x.tipo || 'Avión', 80, 420);
  c.fillStyle = ink2; c.fillText([x.al, x.reg].filter(Boolean).join(' · '), 80, 495);
  c.strokeStyle = line; c.lineWidth = 3; c.beginPath(); c.moveTo(80, 590); c.lineTo(1000, 590); c.stroke();
  if (x.o && x.d) { c.fillStyle = ink; c.font = '600 120px JBM, ui-monospace, monospace'; c.fillText(x.o, 80, 760); c.textAlign = 'right'; c.fillText(x.d, 1000, 760); c.textAlign = 'left'; c.strokeStyle = ink2; c.setLineDash([10, 14]); c.beginPath(); c.moveTo(400, 720); c.lineTo(680, 720); c.stroke(); c.setLineDash([]); }
  const r = rareza(x.tipo); c.fillStyle = ink2; c.font = '400 44px Inter, sans-serif';
  const datos = [['Altitud', typeof x.alt === 'number' ? fmt(x.alt) + ' ft' : x.alt === 'g' ? 'En tierra' : '—'], ['Velocidad', x.gs ? fmt(x.gs) + ' kt' : '—'], ['Rareza', r.n]];
  datos.forEach(([k, v], i) => { const X = 80 + i * 320; c.fillStyle = ink2; c.font = '400 40px Inter, sans-serif'; c.fillText(k, X, 920); c.fillStyle = ink; c.font = '600 56px JBM, ui-monospace, monospace'; c.fillText(v, X, 990); });
  c.fillStyle = ink2; c.font = '400 38px Inter, sans-serif';
  c.fillText(new Date(x.t).toLocaleString('es-MX', { timeZone: N.TZ, day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit' }) + ' · hora del centro', 80, 1230);
  const blob = await new Promise((ok) => cv.toBlob(ok, 'image/png'));
  const f = new File([blob], `cabina-${(x.cs || x.hex).toLowerCase()}.png`, { type: 'image/png' });
  if (navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f], title: 'Avistamiento en Cabina' }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = f.name; document.body.appendChild(a); a.click(); a.remove();
}
function render(log, practica) {
  const cuenta = {}; for (const x of log) cuenta[dayKey(x.t)] = (cuenta[dayKey(x.t)] || 0) + 1;
  const dias = Object.keys(cuenta).concat(practica || []);
  const ra = racha(dias), rg = rango(log), rec = records(log);
  const raros = log.filter((x) => rareza(x.tipo).k >= 2);
  const vistos = new Set(); const nuevosRaros = raros.filter((x) => !vistos.has(x.tipo) && vistos.add(x.tipo)).slice(0, 8);
  return `<div class="card" style="margin-top:0"><div style="display:flex;justify-content:space-between;align-items:baseline;gap:12px"><div><small style="color:var(--ink2);font-size:13px">Tu rango</small><b style="display:block;font-size:22px">${esc(rg.n)}</b></div><div style="text-align:right"><small style="color:var(--ink2);font-size:13px">Racha</small><b class="mono" style="display:block;font-size:22px">${ra.n} ${ra.n === 1 ? 'día' : 'días'}</b></div></div>
    <p class="muted" style="margin-top:8px">${rg.tipos} tipos y ${rg.als} aerolíneas.${rg.sig ? ` Te faltan ${rg.falta} para ${esc(rg.sig)}.` : ''}${ra.guardados ? ` Tienes ${ra.guardados} ${ra.guardados === 1 ? 'día' : 'días'} de descanso guardado${ra.guardados === 1 ? '' : 's'}.` : ' Cada 7 días seguidos ganas un día de descanso.'}</p></div>
   <div class="gt" style="margin-top:24px">Actividad</div><div class="card" style="margin:0 0 24px">${mapaActividad(cuenta)}</div>
   ${rec.length ? `<div class="gt">Tus récords</div><div class="rec" style="margin:0 0 24px">${rec.map((r) => `<button type="button"><small>${esc(r.t)}</small><b>${esc(r.v)}</b><span>${esc(r.s || '')}</span></button>`).join('')}</div>` : ''}
   ${nuevosRaros.length ? `<div class="gt">Raros y poco comunes</div><div class="group">${nuevosRaros.map((x) => `<div class="item"><span class="t"><b>${esc(x.tn || x.tipo)}</b><small>${esc([x.cs, x.al, new Date(x.t).toLocaleDateString('es-MX', { day: 'numeric', month: 'short' })].filter(Boolean).join(' · '))}</small></span><span class="pill">${rareza(x.tipo).n}</span></div>`).join('')}</div>` : ''}`;
}
window.Hangar = { render, rareza, rango, racha, records, tarjeta };
})();
