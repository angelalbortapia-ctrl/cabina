// El suelo de Cabina para el motor nuevo: el mismo relieve que usa la física, la foto Sentinel-2 en tres anillos
// y las pistas dibujadas encima. El sombreado del terreno, el aire y el agua son de Tailfin (MIT).
import { abs, attribute, cameraPosition, positionWorld, clamp, dFdx, dFdy, dot, exp, float, floor, Fn, fract, If, int, ivec2, length, max, min, mix, mod, smoothstep, sqrt, step, texture, textureLoad, uniform, uniformArray, varying, vec2, vec3, vec4 } from 'three/tsl';
import * as THREE from 'three/webgpu';

export const R = 6371008.8, RAD = Math.PI / 180, LAT0 = 19.4, LON0 = -99.1, KX = R * RAD * Math.cos(LAT0 * RAD), KY = R * RAD, LOSA = 5120;
const F = { lon: -100.5, lat: 20, w: 3072, h: 2048, d: 1024 }, L = { lon: -118, lat: 33, w: 2048, h: 1280, d: 64 };
// la ventana que se mueve contigo fuera del Valle: ver Ventana en vuela/js/mundo.js
export const VN = 1024, VE = KX / 240, VS = KY / 240;
type N = any;
const f = float;

/** posiciones del mundo (x al este, z al sur, metros desde el origen movible) a este y norte de Cabina */
export function crearMarco() {
  const o = uniform(new THREE.Vector2());
  return { o, en: (xz: N): N => vec2(xz.x.add(o.x), o.y.sub(xz.y)) };
}
export type Marco = ReturnType<typeof crearMarco>;

export function crearRelieve(mundo: any, marco: Marco) {
  const u = mundo.u, tF = u.uFina.value, tL = u.uLejos.value, tN = u.uNorm.value, uVC = uniform(new THREE.Vector4()), hh = new THREE.DataTexture(new Float32Array(VN * VN), VN, VN, THREE.RedFormat, THREE.FloatType), hN = new THREE.DataTexture(new Uint8Array(VN * VN * 2).fill(127), VN, VN, THREE.RGFormat); hh.needsUpdate = true; hN.generateMipmaps = true; hN.minFilter = THREE.LinearMipmapLinearFilter; hN.magFilter = THREE.LinearFilter; hN.unpackAlignment = 1; hN.anisotropy = 4; hN.needsUpdate = true; /** 1 cuando se ve el suelo de México y no el del Valle */ const uFue = uniform(0);
  const celF = (en: N) => vec2(en.x.mul(1 / KX).add(LON0 - F.lon).mul(F.d), f(F.lat - LAT0).sub(en.y.mul(1 / KY)).mul(F.d));
  const celL = (en: N) => vec2(en.x.mul(1 / KX).add(LON0 - L.lon).mul(L.d), f(L.lat - LAT0).sub(en.y.mul(1 / KY)).mul(L.d));
  const celV = (en: N) => vec2(en.x.sub(uVC.x).div(VE), uVC.y.sub(en.y).div(VS));
  /** cuánto pesa la ventana en ese punto */
  const enV = (en: N) => { const p = celV(en), a = smoothstep(vec2(2), vec2(60), p).mul(smoothstep(vec2(VN - 61), vec2(VN - 3), p).oneMinus()); return a.x.mul(a.y).mul(uVC.z); }, uvV = (en: N) => celV(en).add(.5).div(VN), uvL = (en: N) => celL(en).div(vec2(L.w, L.h));
  const lee = (t: N, x: N, y: N, w: number, h: number) => textureLoad(t, ivec2(clamp(x, int(0), int(w - 1)), clamp(y, int(0), int(h - 1)))).x;
  const bil = (t: N, p: N, w: number, h: number) => { const i = ivec2(floor(p)).toVar(), g = p.sub(floor(p)).toVar(); return mix(mix(lee(t, i.x, i.y, w, h), lee(t, i.x.add(1), i.y, w, h), g.x), mix(lee(t, i.x, i.y.add(1), w, h), lee(t, i.x.add(1), i.y.add(1), w, h), g.x), g.y); };
  const cub = (a: N, b: N, c: N, d: N, t: N) => b.add(t.mul(0.5).mul(c.sub(a).add(t.mul(a.mul(2).sub(b.mul(5)).add(c.mul(4)).sub(d).add(t.mul(b.sub(c).mul(3).add(d).sub(a)))))));
  const bic = (t: N, p: N, w: number, h: number) => { const i = ivec2(floor(p)).toVar(), g = p.sub(floor(p)).toVar(); const r = [-1, 0, 1, 2].map((j) => { const y = i.y.add(j); return cub(lee(t, i.x.sub(1), y, w, h), lee(t, i.x, y, w, h), lee(t, i.x.add(1), y, w, h), lee(t, i.x.add(2), y, w, h), g.x).toVar(); }); return cub(r[0], r[1], r[2], r[3], g.y); };
  const dentro = (p: N) => { const a = smoothstep(vec2(0), vec2(56), p).mul(smoothstep(vec2(F.w - 57, F.h - 57), vec2(F.w - 1, F.h - 1), p).oneMinus()); return a.x.mul(a.y); };
  /** las del Valle van escritas en el sombreador; las dos últimas cambian con el aeropuerto que tengas cerca */
  const uA = [0, 1].map(() => uniform(new THREE.Vector4(1e8, 1e8, 1, 0))), uB = [0, 1].map(() => uniform(new THREE.Vector4(1, 0, 45, 0))), uPlat = uniform(new THREE.Vector4());
  const pistas: any[] = [...(mundo.base as any[]).map((p, k) => ({ ...p, k, W: p.ancho / 2 })), ...uA.map((a, i) => ({ e0: a.x, n0: a.y, ue: a.z, un: a.w, L: uB[i]!.x, elev: uB[i]!.y, W: uB[i]!.z.mul(.5), mx: 1, k: 6 + i }))]; let ptV = -1;
  const alDia = () => { if (ptV === mundo.ptV) return; ptV = mundo.ptV; [0, 1].forEach((i) => { const p = mundo.pistas[6 + i]; if (p) { uA[i]!.value.set(p.e0, p.n0, p.ue, p.un); uB[i]!.value.set(p.L, p.elev, p.ancho, 1); } else uA[i]!.value.set(1e8, 1e8, 1, 0); }); uPlat.value.copy(mundo.u.uPlat.value); };
  const conPistas = (en: N, h: N) => { for (const p of pistas) { const q = en.sub(vec2(p.e0, p.n0)).toVar(), s = q.x.mul(p.ue).add(q.y.mul(p.un)).toVar(), t = abs(q.x.mul(p.un).sub(q.y.mul(p.ue))); const dd = length(vec2(max(max(s.negate().sub(260), s.sub(f(p.L).add(260))), f(0)), max(t.sub(p.mx ? 1000 : 160), f(0)))); const x = clamp(f(1).sub(dd.div(420)), f(0), f(1)).toVar(); h.assign(mix(h, f(p.elev), x.mul(x).mul(f(3).sub(x.mul(2))))); } };
  /** fina = true: la misma curva de tres grados que lee la física */
  const altura = (fina: boolean, ven = true) => Fn(([en]: [N]) => { const p = celF(en).toVar(), d = dentro(p).toVar(), h = f(0).toVar(); If(d.lessThan(1), () => { if (!ven) { h.assign(max(bil(tL, celL(en), L.w, L.h), f(0))); return; } const v = enV(en).toVar(); If(v.lessThan(1), () => { h.assign(max(bil(tL, celL(en), L.w, L.h), f(0))); }); If(v.greaterThan(0), () => { h.assign(mix(h, max(fina ? bic(hh, celV(en), VN, VN) : bil(hh, celV(en), VN, VN), f(0)), v)); }); }); If(d.greaterThan(0), () => { h.assign(mix(h, fina ? bic(tF, p, F.w, F.h) : bil(tF, p, F.w, F.h), d)); }); if (fina) conPistas(en, h); return h; });
  const alturaFina = altura(true), alturaBasta = altura(false), alturaValle = altura(true, false);
  const uvMapa = (en: N) => vec2(en.x.mul(1 / KX).add(LON0 - F.lon).div(3), f(F.lat - LAT0).sub(en.y.mul(1 / KY)).div(2));
  const enMapa = (uv: N) => { const b = smoothstep(vec2(0), vec2(0.02), uv).mul(smoothstep(vec2(0.98), vec2(1), uv).oneMinus()); return b.x.mul(b.y); };
  const sampleTerrainDemTSL = (xz: N) => { const en = marco.en(xz), uv = uvMapa(en), n = texture(tN, uv).xy.mul(2).sub(1).mul(enMapa(uv)); const d = positionWorld.xz.sub(cameraPosition.xz); /* la altura ya viene de los vértices */ return vec4(positionWorld.y.add(dot(d, d).div(2 * 6_371_000)), n.x, n.y, f(1)); };
  const demMx = (xz: N) => { const en = marco.en(xz), n = texture(hN, uvV(en)).xy.mul(2).sub(1).mul(enV(en)), d = positionWorld.xz.sub(cameraPosition.xz); return vec4(positionWorld.y.add(dot(d, d).div(2 * 6_371_000)), n.x, n.y, f(1)); };
  const sampleTerrainSunTSL = Fn(([xz, sol, _w]: [N, N, N]) => { const en = marco.en(xz).toVar(), h0 = bil(tF, celF(en), F.w, F.h).add(6).toVar(), hz = f(-1).toVar(); for (const d of [140, 300, 600, 1100, 1900, 3200, 5200]) { const q = en.add(vec2(sol.x, sol.z.negate()).mul(d)), p = celF(q); hz.assign(max(hz, lee(tF, int(p.x), int(p.y), F.w, F.h).sub(h0).div(d))); } return mix(f(1), smoothstep(f(-0.05), f(0.05), sol.y.sub(hz)), f(0.85)); });
  const uno = () => f(1);
  const S = { computeMidWeightTSL: uno, computeDetailWeightTSL: uno, sampleTerrainDemTSL, sampleTerrainSunTSL }; return { samplers: S, samplersMx: { ...S, sampleTerrainDemTSL: demMx, sampleTerrainSunTSL: () => f(1) }, alturaValle, alturaFina, alturaBasta, uvMapa, enMapa, celF, uVC, enV, uvV, uvL, hh, hN, uFue, pistas, uPlat, alDia };
}
export type Relieve = ReturnType<typeof crearRelieve>;

/** un anillo de foto: ventana cuadrada de N losas por lado que se rearma cuando te mueves */
export class Anillo {
  lienzo: HTMLCanvasElement; ctx: CanvasRenderingContext2D; tex: THREE.CanvasTexture; caja = uniform(new THREE.Vector4(0, 0, 1, 0)); L = new Map<string, any>(); i0 = 1e9; j0 = 1e9; cola = 0; sucio = false; tSube = 0; nuevas = 0;
  constructor(private dir: string, readonly N: number, readonly lado: number, private zi: number[], private zj: number[], private px = 512) {
    this.lienzo = document.createElement('canvas'); this.lienzo.width = this.lienzo.height = N * px; this.ctx = this.lienzo.getContext('2d', { alpha: true })!;
    const t = this.tex = new THREE.CanvasTexture(this.lienzo); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.premultiplyAlpha = false;
  }
  /** e y n en metros; t en segundos */
  mueve(e: number, n: number, t: number) {
    const i = Math.round(e / this.lado) - this.N / 2, j = Math.round(n / this.lado) + this.N / 2 - 1; // esquina noroeste
    if (Math.abs(i - this.i0) > .5 && (this.i0 > 1e8 || Math.abs(e / this.lado - this.N / 2 - this.i0) > .72) || Math.abs(j - this.j0) > .5 && (this.j0 > 1e8 || Math.abs(n / this.lado + this.N / 2 - 1 - this.j0) > .72)) { this.i0 = i; this.j0 = j; this.rearma(); }
    if (this.cola < 6) { let m: any = null, d0 = 1e9; for (let y = 0; y < this.N; y++) for (let x = 0; x < this.N; x++) { const a = this.i0 + x, b = this.j0 - y, k = a + '_' + b; if (this.L.has(k) || a < this.zi[0]! || a > this.zi[1]! || b < this.zj[0]! || b > this.zj[1]!) continue; const d = Math.hypot((a + .5) * this.lado - e, (b + .5) * this.lado - n); if (d < d0) { d0 = d; m = [k, a, b]; } } if (m) this.pide(m[0], m[1], m[2]); }
    const lleno = !this.cola; if (this.sucio && (lleno || this.nuevas > 5 || t - this.tSube > 1.4)) { this.sucio = false; this.nuevas = 0; this.tSube = t; this.tex.needsUpdate = true; this.caja.value.set(this.i0 * this.lado, (this.j0 + 1) * this.lado, 1 / (this.N * this.lado), 1); }
  }
  private pide(k: string, a: number, b: number) { this.L.set(k, null); this.cola++; fetch(`${this.dir}/${k}.webp`).then((r) => r.ok ? r.blob() : Promise.reject()).then((q) => createImageBitmap(q, { colorSpaceConversion: 'none' })).then((im) => { this.L.set(k, im); if (this.pon(k, a, b, im)) { this.sucio = true; this.nuevas++; } }, () => { setTimeout(() => this.L.delete(k), 7000); }).finally(() => { this.cola--; }); }
  private pon(_k: string, a: number, b: number, im: ImageBitmap) { const x = a - this.i0, y = this.j0 - b; if (x < 0 || y < 0 || x >= this.N || y >= this.N) return false; this.ctx.drawImage(im, x * this.px, y * this.px, this.px, this.px); return true; }
  private rearma() { this.ctx.clearRect(0, 0, this.lienzo.width, this.lienzo.height); for (const [k, im] of this.L) { const [a, b] = k.split('_').map(Number) as [number, number], x = a - this.i0, y = this.j0 - b; if (x < -1 || y < -1 || x > this.N || y > this.N) { if (im) { im.close?.(); this.L.delete(k); } } else if (im) this.pon(k, a, b, im); } this.sucio = true; this.nuevas = 9; }
  get faltan() { return this.cola + (this.sucio ? 1 : 0); }
  uv(en: N): N { return vec2(en.x.sub(this.caja.x), this.caja.y.sub(en.y)).mul(this.caja.z); }
  dispone() { this.tex.dispose(); this.lienzo.width = 1; for (const q of this.L.values()) q?.close?.(); this.L.clear(); }
}
