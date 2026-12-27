// La foto de satélite de cerca (10 m por punto) y la red de calles de noche, en losas de 5.12 km.
// Una sola textura "rosca" que se va rellenando alrededor de ti: solo baja lo que estás por ver.
import * as T from '../lib187/three.module.min.js';
export const LOSA = 5120, ZI = [-16, 18], ZJ = [-16, 10];
export async function mapa(u) { const r = await fetch(u); if (!r.ok) throw new Error(u); return createImageBitmap(await r.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); }
export class Losas {
  // G losas por lado; gris = calles
  constructor(rend, dir, G, gris) { this.r = rend; this.dir = dir; this.G = G; this.on = true; this.cola = 0; this.listas = []; const N = G * 512; this.gris = gris;
    this.rt = new T.WebGLRenderTarget(N, N, { depthBuffer: false, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, format: gris ? T.RedFormat : T.RGBAFormat }); this.t = this.rt.texture; this.t.wrapS = this.t.wrapT = T.RepeatWrapping; this.t.anisotropy = Math.min(16, rend.capabilities.getMaxAnisotropy()); this.t.flipY = false; rend.initRenderTarget(this.rt);
    this.a = new Uint8Array(G * G); this.m = new T.DataTexture(this.a, G, G, T.RedFormat, T.UnsignedByteType); this.m.minFilter = this.m.magFilter = T.NearestFilter; this.m.unpackAlignment = 1; this.m.needsUpdate = true; this.s = Array.from({ length: G * G }, () => ({ k: '', ok: 0, a: 0 })); this.cam = new T.Vector2(); }
  libera() { this.rt.dispose(); this.m.dispose(); this.muerta = true; }
  // e, n en metros; dt para que cada losa entre suave
  mueve(e, n, dt) { const G = this.G, cx = e / LOSA, cy = -n / LOSA; this.cam.set(cx, cy); if (!this.on) return; const x0 = Math.round(cx) - G / 2, y0 = Math.round(cy) - G / 2, L = [];
    for (let y = y0; y < y0 + G; y++) for (let x = x0; x < x0 + G; x++) { const q = this.s[((y % G) + G) % G * G + ((x % G) + G) % G], k = x + '_' + (-y - 1); if (q.k !== k) { q.k = k; q.ok = 0; q.a = 0; q.pide = 0; } if (!q.ok && !q.pide && x >= ZI[0] && x <= ZI[1] && -y - 1 >= ZJ[0] && -y - 1 <= ZJ[1]) L.push([(x + .5 - cx) ** 2 + (y + .5 - cy) ** 2, q, k]); }
    if (L.length && this.cola < 5) { L.sort((a, b) => a[0] - b[0]); for (const [, q, k] of L.slice(0, 5 - this.cola)) { q.pide = 1; this.cola++; mapa(`${this.dir}/${k}.webp`).then((b) => { this.listas.push({ q, k, b }); }, () => { setTimeout(() => { if (q.k === k) q.pide = 0; }, 6000); }).finally(() => { this.cola--; }); } }
    let c = false; const u = this.listas.shift(); if (u) { if (u.q.k === u.k && !this.muerta) this._sube(u); u.b.close?.(); }
    this.s.forEach((q, i) => { if (q.ok && q.a < 1) q.a = Math.min(1, q.a + dt * 1.6); const v = q.a * 255 | 0; if (this.a[i] !== v) { this.a[i] = v; c = true; } }); if (c) this.m.needsUpdate = true; }
  _sube({ q, k, b }) { const [x, j] = k.split('_').map(Number), y = -j - 1, G = this.G; const t = new T.Texture(b); t.flipY = false; t.generateMipmaps = false; t.minFilter = T.LinearFilter; t.format = this.gris ? T.RedFormat : T.RGBAFormat; t.needsUpdate = true; this.r.copyTextureToTexture(t, this.t, null, new T.Vector2(((x % G) + G) % G * 512, ((y % G) + G) % G * 512)); t.dispose(); q.ok = 1; }
  get faltan() { return this.s.filter((q) => !q.ok && q.pide).length + this.cola; }
}
