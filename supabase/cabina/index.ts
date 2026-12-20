import postgres from "npm:postgres@3.4.5";
// Cabina: lector de datos abiertos de vuelos y clima aeronáutico.
// Lee datos abiertos; solo guarda fotos del radar de las últimas 6 h para la repetición (esquema cabina). Fuentes: airplanes.live, adsb.fi, adsb.lol, adsbdb, planespotters, hexdb.io, OpenSky, aviationweather.gov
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
// Contrato de tráfico (AircraftState compacto, igual para cualquier fuente compatible con readsb v2):
// [hex, vuelo, lat, lon, altBaro|'g', gs, track, vs, tipo, matricula, squawk, categoria, desc, operador, seen, emerg, altGeom, mach, ias, navAlt, navHdg, dst, fuente]
function compact(a: any) {
  const alt = a.alt_baro === "ground" ? 0 : (typeof a.alt_baro === "number" ? a.alt_baro : (a.alt_geom ?? null));
  return [
    a.hex, (a.flight || "").trim(), a.lat ?? a.lastPosition?.lat ?? null, a.lon ?? a.lastPosition?.lon ?? null,
    a.alt_baro === "ground" ? "g" : alt, a.gs ?? null, a.track ?? a.true_heading ?? a.mag_heading ?? null,
    a.baro_rate ?? a.geom_rate ?? null, a.t || "", a.r || "", a.squawk || "", a.category || "",
    a.desc || "", a.ownOp || "", a.seen_pos ?? a.seen ?? 0, a.emergency && a.emergency !== "none" ? a.emergency : "",
    a.alt_geom ?? null, a.mach ?? null, a.ias ?? null, a.nav_altitude_mcp ?? a.nav_altitude_fms ?? null, a.nav_heading ?? null,
    a.dst ?? null, a.type || "",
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
    } catch (_e) { /* sigue con adsbdb */ }
    // Respaldo: adsbdb por indicativo (adsb.lol no conoce muchas rutas de México)
    const miss = need.filter((p) => !(out[p.callsign] as any)?.ap?.length).slice(0, 40);
    const apOf = (a: any) => a && ({ i: a.icao_code, a: a.iata_code, n: a.name, c: a.municipality, k: a.country_iso_name, la: a.latitude, lo: a.longitude });
    for (let i = 0; i < miss.length; i += 8) {
      await Promise.all(miss.slice(i, i + 8).map(async (p) => {
        try {
          const d = await getJSON(`https://api.adsbdb.com/v0/callsign/${p.callsign}`, 5000);
          const f = d?.response?.flightroute; if (!f?.origin || !f?.destination) return;
          const ap = [apOf(f.origin), ...(f.midpoint ? [apOf(f.midpoint)] : []), apOf(f.destination)];
          const v = { codes: ap.map((a: any) => a.a || a.i).join("-"), ok: true, ap, al: f.airline?.icao || "", src: "adsbdb" };
          cache.set("r:" + p.callsign, { t: Date.now(), v }); out[p.callsign] = v;
        } catch (_e) { /* sin ruta */ }
      }));
    }
    for (const p of need) if (!out[p.callsign]) { cache.set("r:" + p.callsign, { t: Date.now(), v: null }); out[p.callsign] = null; }
  }
  return { routes: out };
}
async function info(hex: string, cs: string, reg: string) {
  return cached(`i:${hex}:${cs}:${reg}`, 6 * 3600e3, async () => {
    const res: any = { hex, cs };
    const jobs: Promise<void>[] = [];
    if (hex) jobs.push(getJSON(`https://api.adsbdb.com/v0/aircraft/${hex}${cs ? `?callsign=${cs}` : ""}`, 8000).then((d) => {
      const r = d?.response || {};
      if (r.aircraft) res.aircraft = r.aircraft;
      if (r.flightroute) res.route = r.flightroute;
    }).catch((e) => { res.e1 = String(e); }));
    if (cs && !hex) jobs.push(getJSON(`https://api.adsbdb.com/v0/callsign/${cs}`, 8000).then((d) => { if (d?.response?.flightroute) res.route = d.response.flightroute; }).catch((e) => { res.e2 = String(e); }));
    if (hex) jobs.push(getJSON(`https://api.planespotters.net/pub/photos/hex/${hex}${reg ? `?reg=${encodeURIComponent(reg)}` : ""}`, 8000).then(async (d) => {
      let ph = d?.photos || [];
      if (!ph.length && reg) ph = (await getJSON(`https://api.planespotters.net/pub/photos/reg/${encodeURIComponent(reg)}`, 8000).catch(() => ({})))?.photos || [];
      res.photos = ph.slice(0, 4).map((p: any) => ({ src: p.thumbnail_large?.src || p.thumbnail?.src, w: p.thumbnail_large?.size?.width, h: p.thumbnail_large?.size?.height, link: p.link, by: p.photographer }));
      if (res.photos[0]) res.photo = res.photos[0];
    }).catch((e) => { res.e3 = String(e); }));
    if (hex) jobs.push(getJSON(`https://hexdb.io/api/v1/aircraft/${hex}`, 7000).then((d) => {
      if (d && (d.Registration || d.Type)) res.hexdb = { reg: d.Registration, maker: d.Manufacturer, type: d.Type, icao: d.ICAOTypeCode, owner: d.RegisteredOwners, flag: d.OperatorFlagCode };
    }).catch((e) => { res.e4 = String(e); }));
    if (hex) jobs.push(getJSON(`https://opensky-network.org/api/metadata/aircraft/icao/${hex}`, 3500).then((d) => {
      if (d && (d.built || d.firstFlightDate || d.serialNumber || d.model)) res.os = { built: d.built || null, first: d.firstFlightDate || null, sn: d.serialNumber || null, line: d.lineNumber || null, model: d.model || null, op: d.operator || null, owner: d.owner || null, engines: d.engines || null, reg: d.registration || null };
    }).catch((e) => { res.e5 = String(e); }));
    await Promise.all(jobs);
    return res;
  });
}
// Recorrido del vuelo (estela) desde las bases abiertas tipo tar1090/readsb
async function trace(hex: string) {
  return cached("t:" + hex, 25000, async () => {
    const sub = hex.slice(-2);
    const hosts = ["globe.adsb.lol", "globe.adsb.fi", "globe.airplanes.live"];
    const errs: string[] = [];
    for (const h of hosts) {
      for (const kind of ["trace_full", "trace_recent"]) {
        try {
          const d = await getJSON(`https://${h}/data/traces/${sub}/${kind}_${hex}.json`, 8000, { headers: { Referer: `https://${h}/`, Accept: "application/json, */*" } });
          const tr = Array.isArray(d?.trace) ? d.trace : [];
          if (!tr.length) { errs.push(`${h} ${kind} vacío`); continue; }
          // flags & 2: inicio de un tramo nuevo (despegue o reaparición)
          let start = 0;
          for (let i = tr.length - 1; i >= 0; i--) if ((tr[i][6] & 2) && i > 0) { start = i; break; }
          const base = d.timestamp || 0;
          const pts = tr.slice(start).map((x: any[]) => [Math.round((base + x[0]) * 1000), +(+x[1]).toFixed(5), +(+x[2]).toFixed(5), x[3] === "ground" ? "g" : x[3], x[4] ?? null]);
          return { src: h, kind, pts: pts.length > 1500 ? pts.filter((_: unknown, i: number) => i % Math.ceil(pts.length / 1500) === 0 || i === pts.length - 1) : pts };
        } catch (e) { errs.push(String(e)); }
      }
    }
    return { src: null, pts: [], err: errs.slice(0, 6).join(" | ") };
  });
}
async function status() {
  const t = async (name: string, url: string, init: RequestInit = {}) => {
    const t0 = Date.now();
    try { await getJSON(url, 7000, init); return { name, ok: true, ms: Date.now() - t0 }; } catch (e) { const m = String(e); return { name, ok: / 404$/.test(m), ms: Date.now() - t0, err: m.slice(0, 120) }; }
  };
  const list = await Promise.all([
    t("airplanes.live", "https://api.airplanes.live/v2/point/19.43/-99.07/5"),
    t("adsb.fi", "https://opendata.adsb.fi/api/v3/lat/19.43/lon/-99.07/dist/5"),
    t("adsb.lol", "https://api.adsb.lol/v2/point/19.43/-99.07/5"),
    t("adsbdb", "https://api.adsbdb.com/v0/callsign/AMX400"),
    t("hexdb.io", "https://hexdb.io/api/v1/aircraft/0d0abc"),
    t("OpenSky", "https://opensky-network.org/api/metadata/aircraft/icao/0d0abc"),
    t("aviationweather", "https://aviationweather.gov/api/data/metar?ids=MMMX&format=json"),
  ]);
  return { list, at: Date.now() };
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
// SIGMET (aviationweather.gov) solo de México y alrededores
const MXBOX = { w: -122, e: -84, s: 10, n: 34 };
function inBox(c: { lon: number; lat: number }[]) {
  return c.some((p) => p.lon >= MXBOX.w && p.lon <= MXBOX.e && p.lat >= MXBOX.s && p.lat <= MXBOX.n);
}
async function sigmet() {
  return cached("sig", 5 * 60e3, async () => {
    const [i, a] = await Promise.all([
      getJSON("https://aviationweather.gov/api/data/isigmet?format=json", 12000).catch((e) => ({ err: String(e) })),
      getJSON("https://aviationweather.gov/api/data/airsigmet?format=json", 12000).catch((e) => ({ err: String(e) })),
    ]);
    const out: any[] = [];
    const now = Date.now() / 1000;
    const add = (x: any, src: string) => {
      const c = Array.isArray(x.coords) ? x.coords.map((p: any) => ({ lon: +p.lon, lat: +p.lat })).filter((p: any) => isFinite(p.lon) && isFinite(p.lat)) : [];
      if (c.length < 3 || !inBox(c)) return;
      const to = x.validTimeTo || 0;
      if (to && to < now) return;
      out.push({
        src, fir: x.firName || x.firId || "", h: x.hazard || "", q: x.qualifier || x.severity || "",
        b: x.base ?? x.altitudeLow1 ?? null, t: x.top ?? x.altitudeHi1 ?? null,
        from: x.validTimeFrom || null, to: to || null, dir: x.dir || x.movementDir || null, spd: x.spd || x.movementSpd || null,
        raw: String(x.rawSigmet || x.rawAirSigmet || "").slice(0, 900),
        c: c.map((p: any) => [+p.lon.toFixed(3), +p.lat.toFixed(3)]),
      });
    };
    if (Array.isArray(i)) i.forEach((x: any) => add(x, "i"));
    if (Array.isArray(a)) a.filter((x: any) => /SIGMET/i.test(x.airSigmetType || "")).forEach((x: any) => add(x, "us"));
    return { list: out, at: Date.now(), err: (i as any).err || null };
  });
}
// NOTAM: búsqueda pública de la FAA (incluye NOTAM internacionales que recibe)
async function notam(icao: string) {
  return cached("no:" + icao, 20 * 60e3, async () => {
    const ctl = new AbortController(); const id = setTimeout(() => ctl.abort(), 15000);
    try {
      const r = await fetch("https://notams.aim.faa.gov/notamSearch/search", {
        method: "POST", signal: ctl.signal,
        headers: { ...UA, "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json, */*" },
        body: `searchType=0&designatorsForLocation=${icao}&notamsOnly=false&offset=0`,
      });
      const txt = await r.text();
      if (!r.ok) return { icao, ok: false, err: `faa ${r.status}`, list: [], at: Date.now() };
      let d: any; try { d = JSON.parse(txt); } catch { return { icao, ok: false, err: "faa_formato", head: txt.slice(0, 200), list: [], at: Date.now() }; }
      const list = (d.notamList || []).slice(0, 80).map((n: any) => ({
        id: n.notamNumber || "", loc: n.icaoId || n.facilityDesignator || "", from: n.startDate || "", to: n.endDate || "",
        txt: String(n.icaoMessage || n.traditionalMessage || n.traditionalMessageFrom4thWord || "").slice(0, 1200),
        k: n.keyword || "",
      }));
      return { icao, ok: true, total: d.totalNotamCount ?? list.length, list, at: Date.now() };
    } catch (e) { return { icao, ok: false, err: String(e).slice(0, 120), list: [], at: Date.now() }; }
    finally { clearTimeout(id); }
  });
}
// Repetición del cielo: guarda una foto compacta del radar cada minuto (esquema cabina, aparte de todo lo demás)
let _sql: any = null;
function db() { if (!_sql) _sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { max: 2, prepare: false, idle_timeout: 20 }); return _sql; }
let lastRec = 0;
async function rec() {
  if (Date.now() - lastRec < 40000) return { skip: true };
  lastRec = Date.now();
  const d: any = await near(19.4363, -99.0721, 250);
  const ac = (d.ac || []).filter((x: any[]) => x[2] != null && x[3] != null).map((x: any[]) => [
    x[0], x[1] || "", +(+x[2]).toFixed(4), +(+x[3]).toFixed(4), x[4], x[5] == null ? null : Math.round(x[5]), x[6] == null ? null : Math.round(x[6]), x[8] || "",
  ]);
  const sql = db();
  await sql`insert into cabina.snap (t, n, d) values (now(), ${ac.length}, ${sql.json(ac)}) on conflict (t) do nothing`;
  await sql`delete from cabina.snap where t < now() - interval '6 hours 5 minutes'`;
  return { ok: true, n: ac.length, src: d.src };
}
async function replay(h: number, step: number) {
  return cached(`rp:${h}:${step}`, 55000, async () => {
    const sql = db();
    const rows = await sql`select extract(epoch from t)::bigint as t, d from cabina.snap
      where t > now() - make_interval(hours => ${h}) and (extract(epoch from date_trunc('minute', t))::bigint / 60) % ${step} = 0
      order by t`;
    return { frames: rows.map((r: any) => ({ t: Number(r.t) * 1000, ac: r.d })), at: Date.now() };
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
      const reg = (u.searchParams.get("reg") || "").toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 10);
      return json(await info(hex, cs, reg), 200, 3600);
    }
    if (a === "trace") {
      const hex = (u.searchParams.get("hex") || "").toLowerCase().replace(/[^0-9a-f~]/g, "").slice(0, 7);
      if (hex.length < 6) return json({ error: "hex" }, 400);
      return json(await trace(hex), 200, 20);
    }
    if (a === "status") {
      return json(await status());
    }
    if (a === "wx") {
      const ids = (u.searchParams.get("ids") || "MMMX").toUpperCase().split(",").map((s) => s.replace(/[^A-Z0-9]/g, "")).filter((s) => s.length === 4).slice(0, 80).join(",");
      return json(await wx(ids || "MMMX"), 200, 120);
    }
    if (a === "sigmet") return json(await sigmet(), 200, 240);
    if (a === "notam") {
      const icao = (u.searchParams.get("icao") || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 4);
      if (icao.length !== 4) return json({ error: "icao" }, 400);
      return json(await notam(icao), 200, 900);
    }
    if (a === "rec") return json(await rec());
    if (a === "replay") {
      const h = Math.max(1, Math.min(6, Math.round(+(u.searchParams.get("h") || 3))));
      const step = Math.max(1, Math.min(10, Math.round(+(u.searchParams.get("step") || 2))));
      return json(await replay(h, step), 200, 50);
    }
    if (a === "ping") return json({ ok: true, v: 7 });
    return json({ error: "accion" }, 400);
  } catch (e) {
    return json({ error: String(e) }, 502);
  }
});
