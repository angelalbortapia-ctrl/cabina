// La pantalla con la que abre Cabina: un directorio, como los letreros de un aeropuerto. Todo lo demás cuelga de aquí.
(() => {
  const $ = (s) => document.querySelector(s), esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), leo = (k) => { try { return JSON.parse(localStorage.getItem(k) || '{}'); } catch { return {}; } };
  const hora = () => +new Intl.DateTimeFormat('en-US', { timeZone: 'America/Mexico_City', hour12: false, hour: '2-digit' }).format(new Date()) % 24;
  const pon = (id, t) => { const e = document.getElementById(id); if (e && t && e.textContent !== t) e.textContent = t; };
  let clima = 0;
  async function tiempo() { if (Date.now() - clima < 6e5) return; clima = Date.now(); try { const j = await window.Cabina.api({ a: 'wx', ids: 'MMTO,MMMX' }, null, 9000), M = {}; for (const m of (j.metar || []).sort((a, b) => (a.obsTime || 0) - (b.obsTime || 0))) M[m.icaoId] = m; const c = M.MMTO || M.MMMX; if (!c || Date.now() / 1e3 - c.obsTime > 3 * 3600) return pon('inClima', 'Toluca, sin reporte de clima en este momento'); const v = Number(c.wspd), d = c.wdir === 'VRB' || c.wdir == null ? 'variable' : 'del ' + String(c.wdir).padStart(3, '0') + '°'; pon('inClima', `${M.MMTO ? 'Toluca' : 'AICM'}, ${Math.round(c.temp)} °C, ${v < 1 ? 'viento en calma' : `viento ${d} a ${v} nudos`}`); } catch { clima = 0; pon('inClima', 'Sin conexión: lo de volar y estudiar sí abre'); } }
  async function vuelo() { try { const { carrera } = await import('./vuela/js/carrera.js'), m = leo('cabina-vuela'), { sig } = carrera(m); pon('inVuelo', { k: 'En el King Air, desde Toluca', m: 'En el 737 MAX, desde el AICM' }[m.avion] || (sig ? 'Te toca: ' + sig.t.toLowerCase() : 'Escoge a dónde')); } catch { /* sin conexión se queda el texto de siempre */ } }
  function cuenta() { const t = $('#count')?.textContent.trim(); if (/^[1-9]/.test(t)) pon('inRadar', t + ' en el aire ahora'); }
  function muestra() { const h = hora(), k = h >= 19 || h < 6 ? 'noche' : h === 18 || h === 6 || h === 17 ? 'ocaso' : 'dia', i = $('#inFoto'); if (i.dataset.k !== k) { i.dataset.k = k; i.src = `vuela/img/inicio-${k}.webp`; } vuelo(); cuenta(); tiempo(); }
  const c = $('#count'); if (c) new MutationObserver(cuenta).observe(c, { childList: true, characterData: true, subtree: true });
  window.Inicio = { muestra }; if (!$('#v-inicio').hidden) muestra();
})();
