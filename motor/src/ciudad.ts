// Los edificios reales (Overture) y los árboles, para el motor nuevo. Un solo material para todas las losas.
import { abs, attribute, cameraPosition, ceil, clamp, cos, cross, dFdx, dFdy, dot, exp, float, floor, Fn, fract, fwidth, If, length, max, min, mix, modelWorldMatrix, normalize, positionGeometry, normalGeometry, positionWorld, pow, reflect, sin, smoothstep, step, texture, uniform, varying, vec2, vec3, vec4 } from 'three/tsl';
import * as THREE from 'three/webgpu';
import type { Marco } from './suelo';
type N = any; const f = float, LOSA = 5120, ZI = [-16, 18] as const, ZJ = [-16, 10] as const;
export const h2 = (p: N): N => fract(sin(dot(p, vec2(12.9898, 78.233))).mul(43758.5453));
const CURVA = 1 / (2 * 6371000);

export interface Luz { uni: any; sombraNubes: any; aire: any; uNoche: N; reflejaCielo: any; sombraCasas: (wp: N) => N }
/** la misma luz del terreno: sol con sombra de nubes, cielo arriba y rebote abajo */
export function alumbra(l: Luz, c: N, n: N, wp: N, ao: N = f(1), piel: N = f(0)) {
  const nl = dot(n, l.uni.uSunDir), sun = clamp(l.sombraNubes(vec2(wp.x, wp.z), wp.y), f(.24), f(1)), dir = max(mix(nl, nl.mul(.5).add(.5).pow(1.6), piel), f(0)).mul(sun);
  const cielo = mix(l.uni.uSkyColor, l.uni.uHorizonColor, f(.35)), suelo = vec3(.16, .145, .12).mul(l.uni.uSunColor.mul(max(l.uni.uSunDir.y, f(0))).add(l.uni.uSkyColor));
  return c.mul(l.uni.uSunColor).mul(dir).add(c.mul(mix(suelo, cielo, n.y.mul(.5).add(.5))).mul(ao));
}

export class Casas {
  L = new Map<string, any>(); cola = 0; g = new THREE.Group(); R = 4200; tope = 1; caja: THREE.BufferGeometry; mat: THREE.MeshBasicNodeMaterial; matT: THREE.MeshBasicNodeMaterial; T: any = null; tot = 0; fr = new THREE.Frustum(); ms = new THREE.Matrix4(); sp = new THREE.Sphere(); uCam = uniform(new THREE.Vector3()); uAgl = uniform(0); uR = uniform(4200); uTope = uniform(1); uRT = uniform(14000);
  constructor(private mu: any, private marco: Marco, private te: any, private luz: Luz) {
    const b = new THREE.BoxGeometry(1, 1, 1); b.translate(0, .5, 0); const ix: number[] = []; for (let c = 0; c < 6; c++) if (c !== 3) for (let k = 0; k < 6; k++) ix.push(b.index!.array[c * 6 + k]!); b.setIndex(ix); this.caja = b; this.mat = this.material(false); this.matT = this.material(true);
    fetch('datos/torres2.bin').then((r) => r.arrayBuffer()).then((d) => this.torres(new Float32Array(d))).catch(() => {});
  }
  private material(torre: boolean) {
    const { te, luz, marco } = this, m = new THREE.MeshBasicNodeMaterial(), A = attribute('A', torre ? 'vec4' : 'uvec4') as N, S2 = attribute('S', 'vec2') as N, S = S2.x;
    let c2: N, l: N, w: N, h: N, an: N; // centro dentro de la losa (este, norte), largo, ancho, alto y giro
    if (torre) { const A2 = attribute('A2', 'vec2') as N; c2 = A.xy; l = A.z; w = A.w; h = A2.x; an = A2.y; }
    else { c2 = vec2(f(A.x), f(A.y)).mul(2560 / 65535); const l8 = f(A.z.bitAnd(255)), w8 = f(A.z.shiftRight(8)); l = l8.mul(l8).div(160); w = w8.mul(w8).div(160); h = f(A.w.bitAnd(255)); an = f(A.w.shiftRight(8)).div(255).mul(Math.PI); }
    const s = h2(c2.mul(.37)).toVar(), u = vec2(cos(an), sin(an)), v = vec2(u.y, u.x.negate()), P = positionGeometry, NG = normalGeometry, base = (modelWorldMatrix as N).mul(vec4(0, 0, 0, 1)).xyz, ce = vec2(base.x.add(c2.x), base.z.sub(c2.y)); // en el mundo
    const dist = length(vec3(ce.x.sub(this.uCam.x), this.uAgl.mul(.8), ce.y.sub(this.uCam.z))), q0 = clamp(f(1.12).sub(dist.div(this.uR)).div(.8), f(0), f(1)), fr = q0.mul(q0).mul(f(3).sub(q0.mul(2))).mul(this.uTope).add(.0001);
    const alto = torre ? h.mul(smoothstep(f(.8), f(1), dist.div(this.uRT.mul(h.div(25).add(1)))).oneMinus()) : h.mul(smoothstep(fr.mul(.86).sub(.002), fr, S2.y).oneMinus());
    const q = c2.add(u.mul(P.x.mul(l))).add(v.mul(P.z.mul(w))), y = S.sub(1.2).add(P.y.mul(alto.add(1.2))), wx = base.x.add(q.x), wz = base.z.sub(q.y), dd = vec2(wx, wz).sub(this.uCam.xz);
    m.positionNode = vec3(q.x, y.sub(dot(dd, dd).mul(CURVA)).sub(step(alto, f(.4)).mul(9000)), q.y.negate());
    const nn = u.mul(NG.x).add(v.mul(NG.z)), vN = varying(vec3(nn.x, NG.y, nn.y.negate())), en = marco.en(ce), foto = (e: N) => { const uv = te.cerca.uv(e), t = texture(te.cerca.tex, uv).level(f(.6)); return mix(texture(te.base, te.rel.uvMapa(e)).level(f(0)).rgb, t.rgb, t.a.mul(step(max(abs(uv.x.sub(.5)), abs(uv.y.sub(.5))), f(.49)))); };
    const fz = abs(te.rel.uvMapa(en).sub(.5)), ft = mix(mix(foto(en), foto(en.add(u.mul(l.mul(.22)))), .4), vec3(.330, .298, .245).mul(s.mul(.5).add(.75)), step(f(.5), max(fz.x, fz.y))).toVar(), gr = dot(ft, vec3(.34, .5, .16)), k = fract(s.mul(7.31)).toVar();
    let pared: N = mix(vec3(gr.mul(.8).add(.12)), ft, .4); const pon = (c: N, a: number, b: number, x: number) => { pared = mix(pared, c, step(f(a), k).mul(step(k, f(b))).mul(x)); };
    pon(vec3(.50, .48, .44), 0, .34, .7); pon(vec3(.42, .24, .16), .34, .44, .7); pon(vec3(.50, .37, .19), .44, .53, .65); pon(vec3(.36, .41, .46), .53, .60, .5); pared = mix(pared, mix(vec3(.10, .14, .18), vec3(.36, .37, .37), step(f(.45), fract(s.mul(17)))), smoothstep(f(28), f(55), h).mul(.85));
    const vP = varying(pared.mul(fract(s.mul(13.7)).mul(.4).add(.78))), vT = varying(ft.mul(1.1)), vW = varying(mix(vec2(mix(P.x.mul(l), P.z.mul(w), step(f(.5), abs(NG.x))), P.y.mul(alto)), P.xz, step(f(.5), NG.y))), vM = varying(vec3(l, w, alto)), vs1024 = varying(floor(s.mul(1024).add(.5))), vS = floor(vs1024.add(.5)).div(1024); // redondeada: con el error de la interpolación el azar de cada ventana salía manchado
    m.colorNode = Fn(() => {
      const n = normalize(vN).toVar(), wp = positionWorld, dir = normalize(wp.sub(cameraPosition)), c = vP.toVar(), lu = vec3(0).toVar(), ao = f(1).toVar(), px = fwidth(vW).toVar();
      If(n.y.greaterThan(.5), () => { // azotea: pretil, tinaco y manchas
        const mm = abs(vW).negate().add(.5).mul(vM.xy), b = min(mm.x, mm.y), p = max(px.x.mul(vM.x), f(.02)), cer = smoothstep(f(.4), f(1.6), p).oneMinus(); c.assign(vT.mul(h2(floor(vW.mul(vM.xy).div(3)).add(vS.mul(50))).mul(.16).add(.92)));
        c.mulAssign(f(1).sub(cer.mul(smoothstep(f(.25), p.add(.75), b).oneMinus()).mul(step(f(.18), b)).mul(.35))); c.assign(mix(c, vP.mul(1.15), cer.mul(step(b, f(.22)))));
        const q2 = vW.mul(vM.xy).sub(vec2(fract(vS.mul(31)).sub(.5), fract(vS.mul(47)).sub(.5)).mul(vM.xy.sub(3))), ti = step(length(q2), f(.62)).mul(step(vM.z, f(17))).mul(step(f(3), min(vM.x, vM.y))); c.assign(mix(c, vec3(.018), ti.mul(cer)));
      }).Else(() => { // fachada con ventanas
        const al = smoothstep(f(26), f(48), vM.z), pl = mix(f(2.9), f(3.6), al), anc = mix(mix(f(3.1), f(4.8), fract(vS.mul(5))), f(1.6), al), g = vec2(vW.x.div(anc).add(vS.mul(9)), vW.y.div(pl)).toVar(), fr = fract(g), pw = px.div(vec2(anc, pl)).toVar(), ok = smoothstep(f(.35), f(.95), max(pw.x, pw.y)).oneMinus();
        const x0 = mix(vec2(.24, .34), vec2(.05, .22), al), x1 = mix(vec2(.72, .78), vec2(.95, .94), al), hp = pw.mul(.5).add(.001), b = smoothstep(x0.sub(hp), x0.add(hp), fr).sub(smoothstep(x1.sub(hp), x1.add(hp), fr)), med = mix(f(.2), f(.62), al), hay = step(f(.38), h2(floor(g).add(vS.mul(31)))), v = mix(med, b.x.mul(b.y), ok).mul(step(vW.y, vM.z.sub(.5))).mul(mix(hay, f(1), max(al, ok.oneMinus()))).toVar();
        const rf = reflect(dir, n), vid = vec3(.03, .045, .06).add(mix(luz.uni.uSkyColor, luz.uni.uHorizonColor, f(.4)).mul(pow(f(1).sub(abs(dot(dir, n))), f(4)).mul(.6).add(.18))).add(luz.uni.uSunColor.mul(pow(max(dot(rf, luz.uni.uSunDir), f(0)), f(90))).mul(.8).mul(al)); c.assign(mix(c, vid, v.mul(.9)));
        const e = step(mix(f(.72), f(.52), al), h2(floor(g).add(vS.mul(91)))); lu.assign(mix(vec3(1, .66, .33), vec3(.95, .9, .78), step(f(.6), h2(floor(g).add(vS.mul(17))))).mul(mix(med.mul(.25), v, ok)).mul(e).mul(luz.uNoche).mul(.55)); ao.assign(mix(f(.6), f(1), smoothstep(f(0), f(7), vW.y))); });
      return luz.aire(alumbra(luz, c, n, wp, ao).add(lu), wp); })();
    return m;
  }
  private geo() { const g = new THREE.InstancedBufferGeometry(); g.index = this.caja.index; g.attributes.position = this.caja.attributes.position!; g.attributes.normal = this.caja.attributes.normal!; return g; }
  private malla(g: THREE.InstancedBufferGeometry, torre: boolean, x0: number, y0: number) { const m = new THREE.Mesh(g, torre ? this.matT : this.mat); m.frustumCulled = false; m.layers.enable(2); this.g.add(m); return m; }
  private torres(d: Float32Array) { const n = d.length / 6, A = new Float32Array(n * 4), B = new Float32Array(n * 2), S = new Float32Array(n * 2); for (let i = 0; i < n; i++) { A.set(d.subarray(i * 6, i * 6 + 4), i * 4); B[i * 2] = d[i * 6 + 4]!; B[i * 2 + 1] = d[i * 6 + 5]!; S[i * 2] = this.mu.sinCasa(d[i * 6 + 1], d[i * 6]) ? -9000 : this.mu.altura(d[i * 6 + 1], d[i * 6]); } const g = this.geo(); g.setAttribute('A', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('A2', new THREE.InstancedBufferAttribute(B, 2)); g.setAttribute('S', new THREE.InstancedBufferAttribute(S, 2)); g.instanceCount = n; this.T = this.malla(g, true, 0, 0); }
  calidad(R: number, tope: number, rT: number) { this.R = R; this.tope = tope; this.uR.value = R; this.uTope.value = tope; this.uRT.value = rT; }
  private pide(i: number, j: number) { const k = i + '_' + j, o: any = { i, j, p: [], ok: 0 }; this.L.set(k, o); if (i < ZI[0] || i > ZI[1] || j < ZJ[0] || j > ZJ[1]) { if (!this.mu.fuera || !this.mu.urbe) return; this.cola++; this.mu.urbe.casas(this.mu, i, j).then((d: any) => { if (d) o.d = d; }, () => {}).finally(() => { this.cola--; }); return; } this.cola++; fetch(`datos/e/${k}.bin`).then((r) => (r.ok ? r.arrayBuffer() : null)).then((d) => { if (d) o.d = d; }, () => { setTimeout(() => this.L.delete(k), 8000); }).finally(() => { this.cola--; }); }
  private arma(o: any) { const n = new Uint32Array(o.d, 0, 4), tod = new Uint16Array(o.d, 16); o.t ||= 0; let ini = 0; for (let t = 0; t < o.t; t++) ini += n[t]!; const Nn = n[o.t]!;
    if (Nn) { const x0 = (2 * o.i + o.t % 2) * 2560, y0 = (2 * o.j + (o.t >> 1)) * 2560, A = tod.subarray(ini * 4, (ini + Nn) * 4); if (!o.S) { o.S = new Float32Array(Nn * 2); o.i0 = 0; } const fin = Math.min(Nn, o.i0 + 2500); for (let i = o.i0; i < fin; i++) { const n1 = y0 + A[i * 4 + 1]! / 65535 * 2560, e1 = x0 + A[i * 4]! / 65535 * 2560; o.S[i * 2] = this.mu.sinCasa(n1, e1) ? -9000 : this.mu.altura(n1, e1); o.S[i * 2 + 1] = i / Nn; } o.i0 = fin; if (fin < Nn) return;
      const g = this.geo(); g.setAttribute('A', new THREE.InstancedBufferAttribute(new Uint16Array(A), 4)); (g.attributes.A as any).gpuType = THREE.IntType; g.setAttribute('S', new THREE.InstancedBufferAttribute(o.S, 2)); g.instanceCount = 0; const m = this.malla(g, false, x0, y0); o.p.push({ m, x0, y0, N: Nn, h: o.S[0], g }); o.S = null; }
    if (++o.t === 4) { o.ok = 1; o.d = null; } }
  mueve(C: any, cam: THREE.Camera) { const O = this.marco.o.value; this.uCam.value.copy(cam.position as any); this.uAgl.value = C.agl; const i0 = Math.floor(C.e / LOSA), j0 = Math.floor(C.n / LOSA), lim = this.R + 600;
    if (this.T) this.T.position.set(-O.x, 0, O.y);
    if (C.agl < this.R * 1.6 && this.cola < 3) { let m: any = null, d0 = 1e9; for (let j = j0 - 1; j <= j0 + 1; j++) for (let i = i0 - 1; i <= i0 + 1; i++) if (!this.L.has(i + '_' + j)) { const d = Math.hypot(Math.max(i * LOSA - C.e, C.e - (i + 1) * LOSA, 0), Math.max(j * LOSA - C.n, C.n - (j + 1) * LOSA, 0)); if (d < lim && d < d0) { d0 = d; m = [i, j]; } } if (m) this.pide(m[0], m[1]); }
    this.fr.setFromProjectionMatrix(this.ms.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse), (cam as any).coordinateSystem); let arma = 0; this.tot = 0;
    for (const [k, o] of this.L) { if (Math.abs(o.i - i0) > 2 || Math.abs(o.j - j0) > 2) { for (const p of o.p) { this.g.remove(p.m); p.g.dispose(); } this.L.delete(k); continue; } if (o.d && !o.ok && !arma) { this.arma(o); arma = 1; }
      for (const p of o.p) { const dx = Math.max(p.x0 - C.e, C.e - p.x0 - 2560, 0), dy = Math.max(p.y0 - C.n, C.n - p.y0 - 2560, 0), d = Math.hypot(dx, dy, C.agl * .8) / this.R; let q = Math.min(1, Math.max(0, (1.12 - d) / .8)); q = q * q * (3 - 2 * q) * this.tope; const x = p.x0 - O.x, z = O.y - p.y0; p.m.position.set(x, 0, z); this.sp.center.set(x + 1280, p.h, z - 1280); this.sp.radius = 1850; const v = q > .004 && this.fr.intersectsSphere(this.sp); p.m.visible = v; if (v) { p.g.instanceCount = Math.ceil(p.N * q); this.tot += p.g.instanceCount; } } } }
  get faltan() { let n = this.cola; for (const o of this.L.values()) if (o.d && !o.ok) n++; return n; }
}

function disco(n: number) { const L: number[][] = []; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) L.push([i - n / 2, j - n / 2]); L.sort((a, b) => a[0]! ** 2 + a[1]! ** 2 - b[0]! ** 2 - b[1]! ** 2); return new Float32Array(L.flat()); }
/** árboles donde la foto es verde; `paso` es la separación y `desde` deja hueco para el disco más fino */
export class Bosque {
  m: THREE.Mesh; g = new THREE.InstancedBufferGeometry(); c0 = uniform(new THREE.Vector2()); uR = uniform(1); uCam = uniform(new THREE.Vector3()); R: number;
  constructor(mu: any, private marco: Marco, te: any, luz: Luz, private n: number, private paso: number, desde = 0, gordo = 1) {
    this.R = n / 2 * paso; this.uR.value = this.R; const p: number[] = [], ix: number[] = [], S = desde ? 6 : 10, A = 5; for (let a = 0; a < A; a++) for (let i = 0; i < S; i++) p.push((i + (a % 2) * .37) / S * 6.28318, a, i); for (let a = 0; a < A - 1; a++) for (let i = 0; i < S; i++) { const k = a * S + i, l = a * S + (i + 1) % S; ix.push(k, k + S, l, l, k + S, l + S); }
    this.g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); this.g.setIndex(ix); this.g.setAttribute('I', new THREE.InstancedBufferAttribute(disco(n), 2)); this.g.instanceCount = Math.floor(n * n * .78);
    const mat = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide }), I = attribute('I', 'vec2') as N, P = positionGeometry, u = mu.u;
    let vC: N; const id = this.c0.add(I).toVar(), r = vec2(h2(id.add(2)), h2(id.add(11))).toVar(), en = id.add(r).sub(.5).mul(paso).toVar(), s = h2(id.mul(1.7).add(5)).toVar();
    const uv = te.cerca.uv(en), t = texture(te.cerca.tex, uv).level(f(.5)), cf = mix(texture(te.base, te.rel.uvMapa(en)).level(f(0)).rgb, t.rgb, t.a.mul(step(max(abs(uv.x.sub(.5)), abs(uv.y.sub(.5))), f(.49)))).toVar(), nd = texture(u.uCapas.value, te.rel.uvMapa(en)).level(f(0)).g.mul(.9);
    // en la foto lineal: verde contra rojo y azul
    const verde = smoothstep(f(.10), f(.34), cf.g.sub(max(cf.r, cf.b)).div(cf.g.add(.01)).add(.12)).mul(smoothstep(f(.10), f(.17), dot(cf, vec3(.33))).oneMinus()); let vive: N = step(s, verde.mul(smoothstep(f(.3), f(.62), nd).mul(1.1).add(.25)));
    for (const q of te.rel.pistas) { const a = en.sub(vec2(q.e0, q.n0)), ss = a.x.mul(q.ue).add(a.y.mul(q.un)), tt = abs(a.x.mul(q.un).sub(a.y.mul(q.ue))); vive = vive.mul(f(1).sub(step(f(-500), ss).mul(step(ss, f(q.L).add(500))).mul(step(tt, f(q.mx ? 760 : 130))))); }
    { const a = vec2(en.x.sub(te.uAeroC.x), te.uAeroC.y.sub(en.y)).div(te.uAeroC.z), den = step(f(0), a.x).mul(step(f(0), a.y)).mul(step(a.x, f(1))).mul(step(a.y, f(1))).mul(te.uAeroC.w); vive = vive.mul(f(1).sub(den.mul(step(f(.2), te.aeroT.sample(clamp(a, vec2(0), vec2(1))).level(f(1)).b)))); }
    const mundo = vec2(en.x.sub(marco.o.x), marco.o.y.sub(en.y)), d2 = mundo.sub(this.uCam.xz), D = length(d2); vive = vive.mul(smoothstep(this.uR.mul(.72), this.uR.mul(.98), D).oneMinus()); if (desde) vive = vive.mul(smoothstep(f(desde * .72), f(desde * .98), D));
    const h = te.rel.alturaBasta(en).toVar(); vive = vive.mul(smoothstep(f(3880), f(4010), h).oneMinus()).mul(step(mix(f(1.5), f(4), te.rel.uFue), h)); /* en el mar no hay matas */ const pino = step(f(2560), h.add(r.x.sub(.5).mul(420))).toVar(), k = P.y, a = P.x.add(s.mul(6));
    const nivel = (v: number[]) => { let o: N = f(v[4]!); for (let q = 3; q >= 0; q--) o = mix(o, f(v[q]!), step(k, f(q + .5))); return o; };
    const rp = mix(nivel([.45, .95, 1, .66, 0]), nivel([1, .74, .5, .25, 0]), pino), yp = mix(nivel([.16, .34, .62, .88, 1]), nivel([.10, .32, .55, .80, 1]), pino), pico = fract(P.z.mul(.5)).mul(2).mul(step(k, f(3.5))).toVar(), bu = h2(vec2(P.z.add(k.mul(7)), s.mul(90))).mul(.5).add(.75).mul(f(1).sub(pico.mul(mix(f(.18), f(.42), pino)))), al = mix(f(6), f(16), pino).mul(mix(f(1), f(.36), te.rel.uFue)).mul(r.y.mul(.8).add(.65)).mul(vive.mul(mix(f(1), step(f(.45), h2(id.add(41))), te.rel.uFue))).mul(gordo > 1 ? 1.15 : 1), an = al.mul(mix(f(.52), f(.21), pino)).mul(bu).mul(gordo);
    mat.positionNode = vec3(mundo.x.add(cos(a).mul(rp).mul(an)), h.sub(.3).add(yp.add(pico.mul(.05)).mul(al)).sub(D.mul(D).mul(CURVA)).sub(step(vive, f(.02)).mul(9000)), mundo.y.add(sin(a).mul(rp).mul(an)));
    vC = (mix(mix(vec3(.085, .118, .040), vec3(.040, .066, .030), pino), cf.mul(1.1), desde ? .72 : .5).mul(h2(id.add(7)).mul(.6).add(desde ? 1.25 : 1.05))); vC = (mix(vC, vec3(.075, .068, .024), step(f(.86), h2(id.add(29))).mul(pino.oneMinus()).mul(.35)));
    const vCo = varying(vC), vN = varying(normalize(vec3(cos(a), mix(k.mul(.6).sub(.7), f(.45), pino), sin(a)))), vK = varying(vec2(k.div(4), bu.mul(.5).add(.5)));
    mat.colorNode = Fn(() => { const wp = positionWorld; return luz.aire(alumbra(luz, vCo.mul(vK.x.mul(.6).add(.5)).mul(vK.y), normalize(vN), wp, vK.x.mul(.55).add(.45), f(.6)), wp); })();
    this.m = new THREE.Mesh(this.g, mat); this.m.frustumCulled = false; this.m.layers.enable(2);
  }
  calidad(q: number) { this.m.visible = q > 0; this.g.instanceCount = Math.floor(this.n * this.n * .78 * q); this.uR.value = this.R * Math.sqrt(Math.max(q, .01)); }
  mueve(C: any, cam: THREE.Camera, tope: number) { this.uCam.value.copy(cam.position as any); this.c0.value.set(Math.round(C.e / this.paso), Math.round(C.n / this.paso)); this.m.visible = this.g.instanceCount > 0 && C.agl < tope; }
}
