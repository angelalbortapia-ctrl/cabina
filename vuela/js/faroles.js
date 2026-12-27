// La noche en puntos de luz: un farol por cada tramo de calle real (de las losas datos/n) y las luces de las pistas.
// Aquí se arma la lista; la pintan los dos motores: el de siempre con PuntosGL y el nuevo con motor/src/luces.ts.
import * as T from '../lib187/three.module.min.js';
import { LOSA, ZI, ZJ, mapa } from './losas.js';
const LADO = 3, AZUL = 1400, azar = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
/** de la foto de calles de una losa (512 por lado, 10 m por punto) saca hasta `tope` faroles: [x, y en puntos, fuerza] */
export function faroles(px, tope, paso = 4.5, sem = 7) {
  const L = [], n = Math.floor(512 / paso), v = (x, y) => x < 0 || y < 0 || x > 511 || y > 511 ? 0 : px[y * 512 + x];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let m = 62, a = -1, b = 0; const x1 = Math.ceil((i + 1) * paso), y1 = Math.ceil((j + 1) * paso); for (let y = Math.ceil(j * paso); y < y1; y++) for (let x = Math.ceil(i * paso); x < x1; x++) if (v(x, y) > m) { m = v(x, y); a = x; b = y; }
    if (a < 0) continue; let sx = 0, sy = 0, s = 0; for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) { const w = v(a + p, b + q); sx += p * w; sy += q * w; s += w; } L.push([a + .5 + sx / s, b + .5 + sy / s, m / 255]); }
  // revueltos: así, tomar los primeros es tomar una muestra pareja
  const r = azar(sem * 7919 + 13); for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return L.slice(0, tope); }
export class Faroles {
  constructor(mundo, tope) { this.mundo = mundo; this.tope = tope; this.n = LADO * LADO * tope + AZUL; this.a = new Float32Array(this.n * 4); this.s = Array.from({ length: LADO * LADO }, () => ({ k: '' })); this.cola = 0; this.listas = []; this.cambios = []; this.on = true; }
  // la losa donde estás y las que la rodean
  mueve(e, n) { const cx = Math.floor(e / LOSA), cy = Math.floor(n / LOSA), P = [];
    for (let y = cy - 1; y <= cy + 1; y++) for (let x = cx - 1; x <= cx + 1; x++) { const i = ((y % LADO) + LADO) % LADO * LADO + ((x % LADO) + LADO) % LADO, q = this.s[i], k = x + '_' + y; if (q.k !== k) { q.k = k; q.pide = 0; this.a.fill(0, i * this.tope * 4, (i + 1) * this.tope * 4); this.cambios.push(i); } if (!q.pide && x >= ZI[0] && x <= ZI[1] && y >= ZJ[0] && y <= ZJ[1]) P.push([(x + .5) * LOSA - e, (y + .5) * LOSA - n, q, k, i, x, y]); }
    if (P.length && this.cola < 3) { P.sort((a, b) => Math.hypot(a[0], a[1]) - Math.hypot(b[0], b[1])); for (const [, , q, k, i, x, y] of P.slice(0, 3 - this.cola)) { q.pide = 1; this.cola++; mapa(`datos/n/${k}.webp`).then((b) => { this.listas.push({ q, k, i, x, y, b }); }, () => { setTimeout(() => { if (q.k === k) q.pide = 0; }, 8000); }).finally(() => { this.cola--; }); } }
    const u = this.listas.shift(); if (u) { if (u.q.k === u.k) this._pon(u); u.b.close?.(); } }
  _pon({ i, x, y, b }) { const c = this.c ||= Object.assign(document.createElement('canvas'), { width: 512, height: 512 }), g = this.g ||= c.getContext('2d', { willReadFrequently: true }); g.drawImage(b, 0, 0); const d = g.getImageData(0, 0, 512, 512).data, px = this.px ||= new Uint8Array(262144); for (let j = 0; j < 262144; j++) px[j] = d[j * 4];
    const L = faroles(px, this.tope, 4.5, (x * 31 + y * 17 + 9999) | 0), A = this.a; let o = i * this.tope * 4; L.forEach(([p, q, f], j) => { const e = (x + p / 512) * LOSA, n = (y + 1 - q / 512) * LOSA; A[o++] = e; A[o++] = n; A[o++] = this.mundo.altura(n, e) + 8; A[o++] = f + Math.floor(j / this.tope * 100) * 2; }); this.cambios.push(i); }
  /** las luces azules de las orillas de rodaje, sacadas del plano del aeropuerto: rojo = metros a la orilla */
  azules(b, a) { const N = Math.min(1024, b.width), c = Object.assign(document.createElement('canvas'), { width: N, height: N }), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(b, 0, 0, N, N); const d = g.getImageData(0, 0, N, N).data, q = a.t / N, L = [], ya = new Map(), S = 26, A = this.a, o0 = LADO * LADO * this.tope * 4;
    for (let j = 0; j < N && L.length < AZUL; j++) for (let i = 0; i < N; i++) { const sd = (d[(j * N + i) * 4] - 128) / 8; if (sd < -q * .3 || sd > q * .9) continue; const e = a.x0 + (i + .5) * q, n = a.y1 - (j + .5) * q, x = Math.floor(e / S), y = Math.floor(n / S); let cerca = false; for (let v = -1; v < 2 && !cerca; v++) for (let u = -1; u < 2; u++) for (const p of ya.get((x + u) + '_' + (y + v)) || []) if (Math.hypot(p[0] - e, p[1] - n) < S) cerca = true; if (cerca) continue;
        if (this.mundo.pistas.some((p) => { const s = (e - p.e0) * p.ue + (n - p.n0) * p.un, t = (e - p.e0) * p.un - (n - p.n0) * p.ue; return s > -70 && s < p.L + 70 && Math.abs(t) < p.ancho / 2 + 12; })) continue; const k = x + '_' + y; ya.has(k) ? ya.get(k).push([e, n]) : ya.set(k, [[e, n]]); L.push([e, n]); if (L.length >= AZUL) break; }
    A.fill(0, o0); L.forEach(([e, n], i) => { A[o0 + i * 4] = e; A[o0 + i * 4 + 1] = n; A[o0 + i * 4 + 2] = this.mundo.altura(n, e) + .4; A[o0 + i * 4 + 3] = 2000.5; }); this.cambios.push(LADO * LADO); this.nAz = L.length; }
  get faltan() { return this.cola + this.listas.length; }
}
/** luces de cada pista: bordes, umbral verde, final rojo y la fila de aproximación. D apunta hacia donde alumbra */
export function lucesPista(mundo) { const P = [], K = [], D = [], pon = (p, s, t, c, d = 0) => { const e = p.e0 + p.ue * s + p.un * t, n = p.n0 + p.un * s - p.ue * t; P.push(e, (p.mx ? p.elev : mundo.altura(n, e)) + .35, n); K.push(...c); D.push(p.ue * d, p.un * d); }, bl = [1, .86, .62], am = [1, .55, .12], ve = [.10, 1, .42], ro = [1, .07, .04];
  for (const p of mundo.todas) { const W = p.ancho / 2 + 1.5, n = Math.round(p.L / 60);
    for (let i = 0; i <= n; i++) for (const l of [-1, 1]) { const s = i / n * p.L; pon(p, s, W * l, s > p.L - 600 ? am : bl, -1); pon(p, s, W * l, s < 600 ? am : bl, 1); }
    for (let t = -W; t <= W + .1; t += W / 5) { pon(p, -1, t, ve, -1); pon(p, p.L + 1, t, ve, 1); pon(p, 0, t, ro, 1); pon(p, p.L, t, ro, -1); }
    for (let i = 1; i <= 7; i++) for (let q = -1; q <= 1; q++) { pon(p, -60 * i, q * 1.4, bl, -1); pon(p, p.L + 60 * i, q * 1.4, bl, 1); if (i === 5) for (const l of [-9, -6, 6, 9]) { pon(p, -300, l + q, bl, -1); pon(p, p.L + 300, l + q, bl, 1); } } }
  return { P: new Float32Array(P), K: new Float32Array(K), D: new Float32Array(D) }; }
/** los mismos puntos para el motor de siempre */
export class PuntosGL {
  constructor(E, u, far, lp) { this.far = far; this.dpr = { value: 1 }; const base = { transparent: true, depthWrite: false, blending: T.AdditiveBlending }, frag = (c) => `precision highp float; varying vec4 vK; void main(){ float r=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,.15,r); if(a<.01) discard; gl_FragColor=vec4(vK.rgb,a*vK.a); ${c} }`, fin = `\n#include <colorspace_fragment>\n`;
    const g = new T.BufferGeometry(); this.A = new T.BufferAttribute(far.a, 4); this.A.setUsage(T.DynamicDrawUsage); g.setAttribute('position', this.A); g.setAttribute('A', this.A);
    this.m = new T.Points(g, new T.ShaderMaterial({ ...base, uniforms: { ...u, uD: this.dpr }, vertexShader: `attribute vec4 A; uniform vec2 uCamEN; uniform float uCamAlt, uNoche, uD, uVis; varying vec4 vK; ${RUIDO}
      void main(){ bool azu=A.w>1500.; float j=azu?0.:floor(A.w*.5)/100., f=A.w-floor(A.w*.5)*2.; vec3 p=vec3(A.x-uCamEN.x,A.z-uCamAlt,uCamEN.y-A.y); float d=length(p); p.y-=dot(p.xz,p.xz)*7.85e-8; gl_Position=projectionMatrix*mat4(mat3(viewMatrix))*vec4(p,1.);
        ${LAMPARA} vK=vec4(c,al*uNoche*exp(-d*1.1/uVis)); gl_PointSize=ta*uD; if(azu){ vK=vec4(.10,.26,1.4,uNoche*clamp(900./d,.12,1.)); gl_PointSize=clamp(600./d,1.6,7.)*uD; } if(A.w<=0.||j>muestra) gl_Position=vec4(2.,2.,2.,1.); }`, fragmentShader: frag(fin) })); this.m.frustumCulled = false; this.m.renderOrder = 3;
    const h = new T.BufferGeometry(); h.setAttribute('position', new T.BufferAttribute(lp.P, 3)); h.setAttribute('K', new T.BufferAttribute(lp.K, 3)); h.setAttribute('D', new T.BufferAttribute(lp.D, 2));
    this.p = new T.Points(h, new T.ShaderMaterial({ ...base, uniforms: { ...u, uD: this.dpr }, vertexShader: `attribute vec3 K; attribute vec2 D; uniform vec2 uCamEN; uniform float uCamAlt, uNoche, uD; varying vec4 vK; void main(){ vec3 p=vec3(position.x-uCamEN.x,position.y-uCamAlt,uCamEN.y-position.z); float d=length(p); float ve=smoothstep(-.02,.12,-dot(vec2(p.x,-p.z)/d,D)); p.y-=dot(p.xz,p.xz)*7.85e-8; gl_Position=projectionMatrix*mat4(mat3(viewMatrix))*vec4(p,1.); gl_PointSize=clamp(900./d,2.4,9.)*uD; vK=vec4(K*1.5,ve*uNoche*clamp(2600./d,.12,1.)); }`, fragmentShader: frag(fin) })); this.p.frustumCulled = false; this.p.renderOrder = 4; E.add(this.m, this.p); }
  mueve(C, noche, dpr) { const v = noche > .05; this.m.visible = v && this.far.on; this.p.visible = v; this.dpr.value = dpr; if (!v) return; if (this.far.on) this.far.mueve(C.e, C.n); const ch = this.far.cambios; if (ch.length) { this.A.clearUpdateRanges(); for (const i of ch.splice(0)) this.A.addUpdateRange(i * this.far.tope * 4, i === 9 ? 5600 : this.far.tope * 4); this.A.needsUpdate = true; } }
}
const RUIDO = `float h2(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x);} float ru(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}`;
// lejos se pinta una muestra, más brillante, para no llenar el teléfono de puntos que no se distinguen
const LAMPARA = `float led=smoothstep(.40,.62,ru(A.xy*.0006+70.)*.75+h2(floor(A.xy*.11))*.35), az2=h2(floor(A.xy*.37)); vec3 c=mix(vec3(1.,.46,.13),vec3(1.,.82,.60),led); if(az2>.965) c=vec3(.62,.86,1.); if(az2<.012) c=vec3(1.,.16,.08);
  float muestra=clamp(4200./d,.22,1.); float ta=clamp(1900./d,1.7,9.)*(.75+.5*f), al=clamp(3600./d,.25,1.)*(.55+.75*f)*(.6+.8*az2)/sqrt(muestra);`;
