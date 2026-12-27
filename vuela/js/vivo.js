// Lo que está pasando ahora: aviones del radar de Cabina y viento del METAR de MMMX.
// Los aviones se dibujan con 14 segundos de atraso para ir siempre entre dos lecturas reales.
import * as T from '../lib187/three.module.min.js';
import { Trafico, forma } from './aviones.js';
import { aLocal } from './mundo.js';
const API = 'https://amloxigjxnyhikfyoqae.supabase.co/functions/v1/cabina';
const KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFtbG94aWdqeG55aGlrZnlvcWFlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY5NTE3NzAsImV4cCI6MjExMjUyNzc3MH0.0a5SRoJ99h-7galmSHGHQqHOPWeQ6vbYG79bgz723JQ';
const TOPE = 60, ATRASO = 14, CADA = 8;
export async function pide(q) { const c = new AbortController(), t = setTimeout(() => c.abort(), 9000); try { const r = await fetch(API + '?' + new URLSearchParams(q), { headers: { Authorization: 'Bearer ' + KEY, apikey: KEY }, cache: 'no-store', signal: c.signal }); if (!r.ok) throw new Error('HTTP ' + r.status); return await r.json(); } finally { clearTimeout(t); } }

// viento de verdad en el AICM: { dir, kt, hora } o null
export async function vientoReal() { try { const j = await pide({ a: 'wx', ids: 'MMMX' }), m = (Array.isArray(j.metar) ? j.metar : []).sort((a, b) => (b.obsTime || 0) - (a.obsTime || 0))[0]; if (!m || Date.now() / 1e3 - (m.obsTime || 0) > 3 * 3600) return null; const kt = Number(m.wspd); if (!Number.isFinite(kt)) return null; return { hpa: Number(m.altim) > 900 ? Number(m.altim) : null, dir: m.wdir === 'VRB' || m.wdir == null ? null : Number(m.wdir), kt: Math.min(kt, 40), t: m.obsTime }; } catch { return null; } }

export class TraficoVivo extends Trafico {
  constructor(escena, mundo) {
    super(escena, [], mundo); this.mundo = mundo; this.m = new Map(); this.b0 = Date.now() / 1e3; this.sig = 0; this.fallas = 0; this.ok = false; this.hpa = null; this.des = {};
    this.lp = new Float32Array(TOPE * 9); this.lc = new Float32Array(TOPE * 9); const g = this.luces.geometry; g.setAttribute('position', new T.BufferAttribute(this.lp, 3)); g.setAttribute('color', new T.BufferAttribute(this.lc, 3));
  }
  get ahora() { return Date.now() / 1e3 - this.b0; }
  // junta las lecturas; c = dónde vas, para pedir los aviones de alrededor
  async lee(la, lo) {
    if (this.pend || this.ahora < this.sig) return; this.pend = true; this.sig = this.ahora + (this.prisa ? 4 : CADA);
    try { this.mete(await pide({ a: 'near', lat: la.toFixed(3), lon: lo.toFixed(3), r: 45 })); this.fallas = 0; } catch { this.fallas++; this.sig = this.ahora + Math.min(60, 8 * this.fallas); } finally { this.pend = false; }
  }
  mete(d) {
    const t = this.ahora, no = d.now > 1e11 ? d.now / 1e3 : d.now, ds = this.des[d.src] ??= no ? t - no : null, hoy = no && ds != null && Math.abs(no + ds - t) < 20 ? no + ds : t; // el reloj de la fuente: así dos lecturas seguidas no brincan por el internet
    for (const a of d.ac || []) {
      const [hex, cs, la, lo, alt, gs, trk, vs, ty, , , , , , age, , altg] = a; if (la == null || lo == null || alt == null) continue;
      const p = aLocal(la, lo), ts = hoy - Math.min(30, age || 0), suelo = this.mundo.altura(p.n, p.e) + 3, u = alt === 'g' ? suelo : Math.max(suelo, (Number.isFinite(altg) && Math.abs(altg) < 60000 ? altg : Number(alt) + (this.hpa && Number(alt) < 18500 ? (this.hpa - 1013.25) * 27.3 : 0)) * .3048);
      if (!Number.isFinite(u)) continue; let v = this.m.get(hex);
      if (!v) { if (this.m.size >= TOPE && hex !== this.yo) continue; const f = forma(ty, cs || ''), me = new T.Mesh(f.geo, this.mat); me.scale.setScalar(f.L); me.visible = false; this.g.add(me); v = { cs: cs || hex.toUpperCase(), ty, que: 'vivo', P: [], real: [-1e9, 1e9], me, L: f.L, nom: f.nom, pos: null }; this.m.set(hex, v); }
      const q = v.P[v.P.length - 1]; if (q && ts - q[0] < 2) continue; if (q && Math.hypot(p.e - q[1], p.n - q[2]) / (ts - q[0]) > 420) { v.P = []; } v.P.push([ts, p.e, p.n, u, gs, trk, vs, alt]); if (v.P.length > 24) v.P.shift();
    }
    for (const [k, v] of this.m) if (!v.P.length || t - v.P[v.P.length - 1][0] > 45) { this.g.remove(v.me); this.m.delete(k); }
    this.v = [...this.m.values()]; this.ok = this.v.length > 0; this.lp.fill(0); this.lc.fill(0);
  }
  // dónde va el avión v en el momento t, entre dos lecturas; después de la última sigue derecho
  donde(v, t) {
    const P = v.P, n = P.length; let j = 0; while (j < n - 2 && P[j + 1][0] < t) j++; const B = P[j], C = P[j + 1], h = C[0] - B[0], f = Math.max(0, (t - B[0]) / h), k = Math.min(1, f), mz = (i) => (B[i] == null || C[i] == null || B[i] === 'g' || C[i] === 'g' ? null : B[i] + (C[i] - B[i]) * k), ve = (C[1] - B[1]) / h, vn = (C[2] - B[2]) / h, vu = (C[3] - B[3]) / h, mas = Math.max(0, t - C[0]);
    let trk = null; if (B[5] != null && C[5] != null) trk = (B[5] + ((C[5] - B[5] + 540) % 360 - 180) * k + 360) % 360;
    return { e: B[1] + (C[1] - B[1]) * k + ve * mas, n: B[2] + (C[2] - B[2]) * k + vn * mas, u: B[3] + (C[3] - B[3]) * k + (mas < 6 ? vu * mas : 0), ve, vn, vu, gs: mz(4), trk, vs: mz(6), alt: mz(7) ?? (k > .5 ? (C[7] === 'g' ? null : C[7]) : (B[7] === 'g' ? null : B[7])), tierra: (k > .5 ? C[7] : B[7]) === 'g', viejo: mas };
  }
  mueve(_, cam, ahora) { const t = this.ahora - ATRASO, todos = this.v; const yo = this.yo && this.m.get(this.yo); this.v = todos.filter((a) => a.P.length > 1 && a !== yo).slice(0, TOPE); for (const a of todos) if (a.P.length < 2 || a === yo) { a.me.visible = false; a.pos = null; } this.lp.fill(0); this.lc.fill(0); super.mueve(t, cam, ahora); this.v = todos; }
}
