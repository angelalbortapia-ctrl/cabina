// Cabina: datos abiertos que se piden directo desde el teléfono (sin clave).
// Open-Meteo (viento y temperatura a la altura del avión, salida y puesta del sol),
// Wikipedia en español (qué avión es, qué aeropuerto es) y wheretheiss.at (Estación Espacial).
(() => {
'use strict';
const mem = {};
const ls = {
  get(k) { try { const v = JSON.parse(localStorage.getItem('cabina-w-' + k) || 'null'); return v && Date.now() - v.t < v.ttl ? v.d : null; } catch { return null; } },
  set(k, d, ttl) { try { localStorage.setItem('cabina-w-' + k, JSON.stringify({ d, t: Date.now(), ttl })); } catch {} },
};
async function getJ(u, ms = 9000) {
  const c = new AbortController(); const to = setTimeout(() => c.abort(), ms);
  try { const r = await fetch(u, { signal: c.signal }); if (!r.ok) throw new Error('HTTP ' + r.status); return await r.json(); } finally { clearTimeout(to); }
}
function once(k, fn) { if (!mem[k]) mem[k] = fn().catch((e) => { setTimeout(() => { delete mem[k]; }, 60000); throw e; }); return mem[k]; }

// ---------- viento y temperatura a la altura del avión ----------
// Niveles de presión y su altitud aproximada en atmósfera estándar (pies)
const LV = [[1000, 360], [925, 2500], [850, 4800], [700, 9900], [600, 13800], [500, 18300], [400, 23600], [300, 30100], [250, 34000], [200, 38700], [150, 44600]];
function levelFor(ft) { let best = LV[0]; for (const l of LV) if (Math.abs(l[1] - ft) < Math.abs(best[1] - ft)) best = l; return best[0]; }
function aloft(lat, lon, ft) {
  const lv = levelFor(ft), la = (Math.round(lat * 4) / 4).toFixed(2), lo = (Math.round(lon * 4) / 4).toFixed(2);
  const k = `al:${la}:${lo}:${lv}:${new Date().getUTCHours()}`;
  const hit = ls.get(k); if (hit) return Promise.resolve(hit);
  return once(k, async () => {
    const v = [`temperature_${lv}hPa`, `wind_speed_${lv}hPa`, `wind_direction_${lv}hPa`];
    const j = await getJ(`https://api.open-meteo.com/v1/forecast?latitude=${la}&longitude=${lo}&hourly=${v.join(',')}&wind_speed_unit=kn&forecast_hours=1&timezone=GMT`);
    const h = j.hourly || {};
    const d = { lv, ft: LV.find((x) => x[0] === lv)[1], t: h[v[0]]?.[0], ws: h[v[1]]?.[0], wd: h[v[2]]?.[0] };
    if (d.ws == null || d.wd == null) throw new Error('sin datos');
    ls.set(k, d, 45 * 60e3); return d;
  });
}
// salida y puesta del sol para un punto
function sun(lat, lon) {
  const la = lat.toFixed(1), lo = lon.toFixed(1), day = new Date().toDateString();
  const k = `sun2:${la}:${lo}:${day}`;
  const hit = ls.get(k); if (hit) return Promise.resolve(hit);
  return once(k, async () => {
    const j = await getJ(`https://api.open-meteo.com/v1/forecast?latitude=${la}&longitude=${lo}&daily=sunrise,sunset&timezone=auto&forecast_days=1&timeformat=unixtime&current=temperature_2m,cloud_cover`);
    const d = { rise: j.daily?.sunrise?.[0] * 1000, set: j.daily?.sunset?.[0] * 1000, off: j.utc_offset_seconds, temp: j.current?.temperature_2m, cloud: j.current?.cloud_cover };
    if (!d.rise || !d.set) throw new Error('sin datos');
    ls.set(k, d, 6 * 3600e3); return d;
  });
}

// ---------- Wikipedia en español ----------
function wiki(query, hint) {
  const k = 'wk:' + query;
  const hit = ls.get(k); if (hit) return Promise.resolve(hit.none ? null : hit);
  return once(k, async () => {
    const u = 'https://es.wikipedia.org/w/api.php?' + new URLSearchParams({
      action: 'query', format: 'json', origin: '*', generator: 'search', gsrsearch: query + (hint ? ' ' + hint : ''), gsrlimit: '1', gsrnamespace: '0',
      prop: 'extracts|pageimages|info', exintro: '1', explaintext: '1', exsentences: '3', piprop: 'thumbnail', pithumbsize: '480', inprop: 'url', redirects: '1',
    });
    const j = await getJ(u);
    const pg = Object.values(j.query?.pages || {})[0];
    if (!pg || !pg.extract) { ls.set(k, { none: 1 }, 7 * 86400e3); return null; }
    const d = { title: pg.title, text: pg.extract.replace(/\s*\([^()]*\)/, '').replace(/\s+/g, ' ').trim(), img: pg.thumbnail?.source || '', url: pg.fullurl || ('https://es.wikipedia.org/wiki/' + encodeURIComponent(pg.title)) };
    ls.set(k, d, 14 * 86400e3); return d;
  });
}

// ---------- Estación Espacial Internacional ----------
async function iss() {
  return once('iss:' + Math.floor(Date.now() / 30000), async () => {
    const j = await getJ('https://api.wheretheiss.at/v1/satellites/25544', 8000);
    return { lat: j.latitude, lon: j.longitude, alt: j.altitude, v: j.velocity, day: j.visibility === 'daylight', t: Date.now() };
  });
}
async function issWhere(lat, lon) {
  const k = `iw:${lat.toFixed(0)}:${lon.toFixed(0)}`;
  if (mem[k + 'v']) return mem[k + 'v'];
  return once(k, async () => {
    const j = await getJ(`https://api.wheretheiss.at/v1/coordinates/${lat.toFixed(3)},${lon.toFixed(3)}`, 8000);
    let pais = '';
    if (j.country_code && j.country_code !== '??') { try { pais = new Intl.DisplayNames(['es'], { type: 'region' }).of(j.country_code); } catch { pais = j.country_code; } }
    mem[k + 'v'] = pais; return pais;
  });
}

window.Mundo = { aloft, sun, wiki, iss, issWhere };
})();
