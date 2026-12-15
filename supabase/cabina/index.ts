// Cabina: lector de datos abiertos de vuelos y clima aeronáutico.
// Solo lee; no guarda nada. Fuentes: airplanes.live, adsb.fi, adsb.lol, adsbdb, planespotters, aviationweather.gov
const CORS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type, apikey, authorization, x-client-info",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};
const UA = { "User-Agent": "Cabina/1.0 (app personal; datos abiertos)", "Accept": "application/json" };
const cache = new Map<string, { t: number; v: unknown }>();
const last: Record<string, number> = {};

function json(v: unknown, status = 200, maxAge = 0) {
  return new Response(JSON.stringify(v), {
    status,
    headers: { ...CORS, "Content-Type": "application/json; charset=utf-8", "Cache-Control": maxAge ? `public, max-age=${maxAge}` : "no-store" },
  });
}
async function cached<T>(key: string, ttlMs: number, fn: () => Promise<T>): Promise<T> {
  const c = cache.get(key);
  if (c && Date.now() - c.t < ttlMs) return c.v as T;
  const v = await fn();
  cache.set(key, { t: Date.now(), v });
  if (cache.size > 400) { const k = cache.keys().next().value; if (k) cache.delete(k); }
  return v;
}
async function pace(host: string, gap = 1050) {
  const w = (last[host] || 0) + gap - Date.now();
  if (w > 0) await new Promise((r) => setTimeout(r, w));
  last[host] = Date.now();
}
async function getJSON(url: string, ms = 9000, init: RequestInit = {}) {
  const ctl = new AbortController();
  const id = setTimeout(() => ctl.abort(), ms);
  try {
    const r = await fetch(url, { ...init, headers: { ...UA, ...(init.headers || {}) }, signal: ctl.signal });
    if (!r.ok) throw new Error(`${new URL(url).host} ${r.status}`);
    return await r.json();
  } finally { clearTimeout(id); }
}
// Compacta cada avión: [hex, vuelo, lat, lon, alt, gs, track, vs, tipo, matricula, squawk, categoria, desc, operador, seen, emerg, altGeom, mach, ias, navAlt, navHdg, dst]
function compact(a: any) {
  const alt = a.alt_baro === "ground" ? 0 : (typeof a.alt_baro === "number" ? a.alt_baro : (a.alt_geom ?? null));
  return [
    a.hex, (a.flight || "").trim(), a.lat ?? a.lastPosition?.lat ?? null, a.lon ?? a.lastPosition?.lon ?? null,
    a.alt_baro === "ground" ? "g" : alt, a.gs ?? null, a.track ?? a.true_heading ?? a.mag_heading ?? null,
    a.baro_rate ?? a.geom_rate ?? null, a.t || "", a.r || "", a.squawk || "", a.category || "",
    a.desc || "", a.ownOp || "", a.seen_pos ?? a.seen ?? 0, a.emergency && a.emergency !== "none" ? a.emergency : "",
    a.alt_geom ?? null, a.mach ?? null, a.ias ?? null, a.nav_altitude_mcp ?? a.nav_altitude_fms ?? null, a.nav_heading ?? null,
    a.dst ?? null,
  ];
}
async function near(lat: number, lon: number, r: number) {
  const key = `n:${lat.toFixed(2)}:${lon.toFixed(2)}:${r}`;
  return cached(key, 4000, async () => {
    const tries: [string, string][] = [
      ["airplanes.live", `https://api.airplanes.live/v2/point/${lat}/${lon}/${r}`],
      ["adsb.fi", `https://opendata.adsb.fi/api/v3/lat/${lat}/lon/${lon}/dist/${r}`],
      ["adsb.lol", `https://api.adsb.lol/v2/point/${lat}/${lon}/${r}`],
    ];
    const errs: string[] = [];
    for (const [name, url] of tries) {
      try {
        await pace(name);
        const d = await getJSON(url, 8000);
        const list = d.ac || d.aircraft || [];
        return { src: name, now: d.now || Date.now(), ac: list.filter((a: any) => a.lat != null && a.lon != null).map(compact) };
      } catch (e) { errs.push(String(e)); }
    }
    throw new Error("sin_datos: " + errs.join(" | "));
  });
}
async function routes(planes: { callsign: string; lat: number; lng: number }[]) {
  const out: Record<string, unknown> = {};
  const need: typeof planes = [];
  for (const p of planes.slice(0, 120)) {
    const cs = (p.callsign || "").trim().toUpperCase();
    if (!/^[A-Z0-9]{2,8}$/.test(cs)) continue;
    const c = cache.get("r:" + cs);
    if (c && Date.now() - c.t < 3 * 3600e3) out[cs] = c.v; else need.push({ callsign: cs, lat: +p.lat || 0, lng: +p.lng || 0 });
  }
  if (need.length) {
    try {
      const d = await getJSON("https://api.adsb.lol/api/0/routeset", 9000, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ planes: need }),
      });
      for (const x of (Array.isArray(d) ? d : [])) {
        const cs = (x.callsign || "").toUpperCase();
        const ap = (x._airports || x.airports || []).map((a: any) => ({ i: a.icao, a: a.iata, n: a.name, c: a.location, k: a.countryiso2, la: a.lat, lo: a.lon }));
        const v = { codes: x._airport_codes_iata || x.airport_codes || "", ok: x.plausible !== false && x.plausible !== 0, ap, al: x.airline_code || "" };
        cache.set("r:" + cs, { t: Date.now(), v });
        out[cs] = v;
      }
      for (const p of need) if (!out[p.callsign]) { cache.set("r:" + p.callsign, { t: Date.now(), v: null }); out[p.callsign] = null; }
    } catch (e) { return { routes: out, err: String(e) }; }
  }
  return { routes: out };
}
async function info(hex: string, cs: string) {
  return cached(`i:${hex}:${cs}`, 6 * 3600e3, async () => {
    const res: any = { hex, cs };
    const jobs: Promise<void>[] = [];
    if (hex) jobs.push(getJSON(`https://api.adsbdb.com/v0/aircraft/${hex}${cs ? `?callsign=${cs}` : ""}`, 8000).then((d) => {
      const r = d?.response || {};
      if (r.aircraft) res.aircraft = r.aircraft;
      if (r.flightroute) res.route = r.flightroute;
    }).catch((e) => { res.e1 = String(e); }));
    if (cs && !hex) jobs.push(getJSON(`https://api.adsbdb.com/v0/callsign/${cs}`, 8000).then((d) => { if (d?.response?.flightroute) res.route = d.response.flightroute; }).catch((e) => { res.e2 = String(e); }));
    if (hex) jobs.push(getJSON(`https://api.planespotters.net/pub/photos/hex/${hex}`, 8000).then((d) => {
      const p = d?.photos?.[0];
      if (p) res.photo = { src: p.thumbnail_large?.src || p.thumbnail?.src, link: p.link, by: p.photographer };
    }).catch((e) => { res.e3 = String(e); }));
    await Promise.all(jobs);
    return res;
  });
}
async function wx(ids: string) {
  return cached("w:" + ids, 5 * 60e3, async () => {
    const q = encodeURIComponent(ids);
    const [m, t] = await Promise.all([
      getJSON(`https://aviationweather.gov/api/data/metar?ids=${q}&format=json&hours=3`, 9000).catch((e) => ({ err: String(e) })),
      getJSON(`https://aviationweather.gov/api/data/taf?ids=${q}&format=json`, 9000).catch((e) => ({ err: String(e) })),
    ]);
    return { metar: m, taf: t, at: Date.now() };
  });
}
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  const u = new URL(req.url);
  const a = u.searchParams.get("a") || "near";
  try {
    if (a === "near") {
      const lat = Math.max(-85, Math.min(85, +(u.searchParams.get("lat") || 19.4363)));
      const lon = Math.max(-180, Math.min(180, +(u.searchParams.get("lon") || -99.0721)));
      const r = Math.max(5, Math.min(250, Math.round(+(u.searchParams.get("r") || 60))));
      return json(await near(+lat.toFixed(3), +lon.toFixed(3), r));
    }
    if (a === "routes" && req.method === "POST") {
      const b = await req.json().catch(() => ({}));
      return json(await routes(Array.isArray(b.planes) ? b.planes : []));
    }
    if (a === "info") {
      const hex = (u.searchParams.get("hex") || "").toLowerCase().replace(/[^0-9a-f]/g, "").slice(0, 6);
      const cs = (u.searchParams.get("cs") || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8);
      return json(await info(hex, cs), 200, 3600);
    }
    if (a === "wx") {
      const ids = (u.searchParams.get("ids") || "MMMX").toUpperCase().split(",").map((s) => s.replace(/[^A-Z0-9]/g, "")).filter((s) => s.length === 4).slice(0, 12).join(",");
      return json(await wx(ids || "MMMX"), 200, 120);
    }
    if (a === "ping") return json({ ok: true, v: 1 });
    return json({ error: "accion" }, 400);
  } catch (e) {
    return json({ error: String(e) }, 502);
  }
});
