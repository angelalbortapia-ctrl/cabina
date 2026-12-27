// Los objetos de Cabina traen sombreadores de WebGL. Aquí se cambian por sus iguales para WebGPU, sin tocar el original.
import { abs, atan, attribute, cameraProjectionMatrix, cameraViewMatrix, clamp, cos, dot, exp, float, Fn, frontFacing, fwidth, instancedBufferAttribute, length, materialColor, max, mix, modelWorldMatrix, normalGeometry, positionGeometry, positionWorld, sin, smoothstep, uniform, uv, varying, vec2, vec3, vec4, vertexColor, wgslFn } from 'three/tsl';
import * as THREE from 'three/webgpu';
type N = any; const f = float;

const base = /* wgsl */ `
fn cabSR(a: f32, b: f32, k: f32) -> f32 { if (a < k && b < k) { return k - length(vec2f(k - a, k - b)); } return min(a, b); }`;
const srF = wgslFn(base);
const ventF = wgslFn(/* wgsl */ `
fn cabVent(p: vec3f) -> f32 { let x = abs(p.x); var d = -1.0; if (p.y < 0.40 || p.z > 2.0) { return -1.0; }
  if (x > 0.40 && p.z > -0.55 && p.z < 1.3) { let a = min(p.y - 0.462, 0.918 - p.y); let b = min((p.z + 0.47 - (p.y - 0.462) * 0.80) * 0.78, 0.425 - p.z); d = max(d, cabSR(a, b, 0.05)); let a2 = min(p.y - 0.478, 0.905 - p.y - max(0.0, p.z - 0.75) * 0.20); let b2 = min(p.z - 0.545, 1.13 - (p.y - 0.478) * 0.22 - p.z); d = max(d, cabSR(a2, b2, 0.06)); }
  if (p.z < -0.22) { let yl = 0.452 + (p.z + 0.80) * 0.90; let a = min(p.z + 0.768, -0.262 - p.z) * 1.35; let b = 0.462 - (p.y - 0.45) * 0.13 - x; if (p.y > yl - 0.14) { d = max(d, cabSR(a, b, 0.06)); } }
  if (p.z > 1.13 && p.y > 0.55) { let a = min(p.z - 1.20, 1.80 - p.z); let b = 0.36 - (p.z - 1.2) * 0.13 - x; d = max(d, cabSR(a, b, 0.07)); }
  return d; }`, [srF as any]);
const lnF = wgslFn(/* wgsl */ `fn cabLn(x: f32, w: f32, e: f32) -> f32 { return 1.0 - smoothstep(w, w + e, abs(x)); }`);
const remF = wgslFn(/* wgsl */ `fn cabRem(t: f32, s: f32, e: f32) -> f32 { let c = 1.0 - smoothstep(0.0012, 0.0035, e); return c * (1.0 - smoothstep(0.0028, 0.0045, length(vec2f((fract(t / 0.032) - 0.5) * 0.032, s)))); }`);
// abajo(a, a-e, x) = 1 cuando x < a-e
const abF = wgslFn(/* wgsl */ `fn cabAb(a: f32, e: f32, x: f32) -> f32 { return 1.0 - smoothstep(a, a + e, x); }`);
/** pintura del avión por posición: rgb y brillo; w = -1 quiere decir hueco */
const pintaF = wgslFn(/* wgsl */ `
fn cabPinta(p: vec3f, no: vec3f, vcol: vec3f, e: f32, frente: bool, vidrio: f32) -> vec4f {
  var vc = vcol; var brillo = 1.0; if (vc.r > -0.5) { return vec4f(vc, 1.0); }
  let cod = floor(-vc.r + 0.5); let bl = vec3f(0.86, 0.85, 0.81); let az = vec3f(0.012, 0.042, 0.115); let am = vec3f(0.74, 0.32, 0.012); vc = bl; var j = 0.0; var r = 0.0;
  if (cod < 1.5) { let dv = cabVent(p); if (vidrio > 0.5) { if (dv < -0.004) { return vec4f(0.0, 0.0, 0.0, -1.0); } } else if (dv > 0.0) { return vec4f(0.0, 0.0, 0.0, -1.0); }
    if (frente) { let r0 = -0.050 - p.z * select(0.012, -0.060, p.z > 0.0); let y = p.y - r0; let an = 0.17 * (1.0 - 0.55 * smoothstep(1.2, 4.6, p.z)); vc = mix(vc, az, smoothstep(-an - e, -an, y) - smoothstep(0.0, e, y)); vc = mix(vc, am, smoothstep(0.020 - e, 0.020, y) - smoothstep(0.046, 0.046 + e, y)); vc = mix(vc, az, smoothstep(0.062 - e, 0.062, y) - smoothstep(0.072, 0.072 + e, y));
      if (p.y < -0.50 + max(p.z - 0.9, 0.0) * 0.17) { vc = az; }
      j = max(j, cabLn(p.z + 0.90, 0.0016, e)); j = max(j, cabLn(p.y - 0.02, 0.0014, e) * step(p.z, -0.90)); j = max(j, cabLn(p.z - 1.18, 0.001, e) * 0.6); j = max(j, cabLn(p.z - 2.05, 0.001, e) * 0.7); j = max(j, cabLn(p.z - 2.95, 0.001, e) * 0.7); j = max(j, cabLn(p.z - 3.9, 0.001, e) * 0.7);
      let pu = abs(vec2f(p.z, p.y - 0.215)) - vec2f(0.475, 0.735); let dp = length(max(pu + vec2f(0.09), vec2f(0.0))) + min(max(pu.x + 0.09, pu.y + 0.09), 0.0) - 0.09; j = max(j, cabLn(dp, 0.0022, e) * step(0.3, abs(p.x)));
      let ma = abs(vec2f(p.z - 0.36, p.y - 0.36)); vc = mix(vc, vec3f(0.30, 0.31, 0.32), step(0.3, abs(p.x)) * step(max(ma.x - 0.055, ma.y - 0.014), 0.0));
      let zr = array<f32, 7>(-0.885, 1.20, 2.03, 2.07, 2.93, 2.97, 3.88); for (var k = 0; k < 7; k = k + 1) { r = max(r, cabRem(p.y, p.z - zr[k], e)); }
      let tm = vec2f(abs(p.x) - 0.245, p.y - 0.045) / vec2f(0.115, 0.075); vc = mix(vc, vec3f(0.006), cabAb(1.0, e * 14.0, length(tm)) * step(p.z, -1.86)); vc = mix(vc, vec3f(0.10, 0.11, 0.12), cabAb(1.0, e * 10.0, length(vec2f(p.x, p.y + 0.27) / vec2f(0.09, 0.055))) * step(p.z, -1.86) * 0.9);
      vc = mix(vc, vec3f(0.010), cabAb(0.012, e, abs(dv + 0.008))); vc = vc * (0.80 + 0.20 * smoothstep(-0.62, -0.15, p.y)); if (p.z > 1.6 && p.z < 2.4 && p.y > 0.95) { return vec4f(0.0, 0.0, 0.0, -1.0); }
    } else { if (p.y > 0.925) { vc = vec3f(0.50, 0.485, 0.45); } else if (p.y > 0.43) { vc = vec3f(0.44, 0.425, 0.39); } else { vc = vec3f(0.20, 0.19, 0.178); } vc = mix(vc, vec3f(0.06), cabAb(0.014, e, abs(dv + 0.008))); if (p.y < 0.43 && p.y > 0.40) { vc = vec3f(0.10); } vc = vc * (0.92 + 0.08 * sin(p.z * 260.0) * step(p.y, 0.43) * step(e, 0.004)); if (p.z < -0.82) { vc = vec3f(0.02); } brillo = 0.0; }
  } else if (cod < 2.5) { let x = abs(p.x); vc = mix(vc, az, smoothstep(4.80 - e, 4.80, x)); vc = mix(vc, am, smoothstep(4.70 - e, 4.70, x) - smoothstep(4.76, 4.76 + e, x));
    for (var k = 0; k < 9; k = k + 1) { let a = 0.95 + 0.52 * f32(k); j = max(j, cabLn(x - a, 0.0010, e) * 0.75); r = max(r, cabRem(p.z, x - a - 0.014, e)); } let zl = -0.55 + max(x - 2.6, 0.0) * 0.063; j = max(j, cabLn(p.z - zl - 0.44, 0.0010, e) * 0.75); r = max(r, cabRem(p.x, p.z - zl - 0.455, e)); r = max(r, cabRem(p.x, p.z - zl - 0.95, e));
    if (no.y > 0.5) { let ta = length(vec2f(x - 1.45, p.z + 0.02)); vc = mix(vc, vec3f(0.30, 0.32, 0.34), cabAb(0.055, e, ta)); j = max(j, cabLn(ta - 0.057, 0.002, e)); } vc = vc * (0.88 + 0.12 * smoothstep(0.55, 0.75, x));
  } else if (cod < 3.5) { let s = abs(p.x); if (s > 4.80) { vc = az; } let on = cabAb(0.004, 0.016, e); vc = vc * (1.0 - 0.13 * on * smoothstep(0.25, 0.5, abs(fract(p.x / 0.115) - 0.5))); vc = vc * (1.0 - 0.05 * (1.0 - on));
  } else if (cod < 4.5) { vc = az; let on = cabAb(0.004, 0.016, e); if (vcol.g > 0.5) { vc = vc * (1.0 - 0.22 * on * smoothstep(0.25, 0.5, abs(fract(p.y / 0.13) - 0.5))); } vc = mix(vc, am, smoothstep(1.30 - e, 1.30, p.y) - smoothstep(1.335, 1.335 + e, p.y)); j = max(j, cabLn(p.y - 0.62, 0.001, e) * 0.7); j = max(j, cabLn(p.y - 1.02, 0.001, e) * 0.7);
  } else { let x = abs(p.x); for (var k = 0; k < 4; k = k + 1) { j = max(j, cabLn(x - 0.42 - 0.36 * f32(k), 0.001, e) * 0.7); } r = max(r, cabRem(p.x, p.z - 4.45 - x * 0.12, e)); }
  vc = vc * (1.0 - 0.62 * j); vc = vc * (1.0 - 0.30 * r); return vec4f(vc, brillo); }`, [ventF as any, lnF as any, remF as any, abF as any]);

function pintura(viejo: any, vidrio: boolean) {
  const m = new THREE.MeshPhysicalNodeMaterial({ side: THREE.DoubleSide, roughness: viejo.roughness, metalness: 0 });
  const p = varying(positionGeometry) as N, no = varying(normalGeometry) as N, vc = varying(attribute('color', 'vec3')) as N;
  const dib = Fn(() => { const w = fwidth(p) as N, e = max(max(w.x, w.y), w.z), r = (pintaF as any)({ p, no, vcol: vc, e, frente: frontFacing, vidrio: f(vidrio ? 1 : 0) }).toVar(); r.w.lessThan(-.5).discard(); return r; })().toVar();
  if (vidrio) { Object.assign(m, { transparent: true, depthWrite: false, opacity: viejo.opacity, color: viejo.color, roughness: .03 }); m.colorNode = Fn(() => { const w = dib.w; return vec3(.27, .38, .45).mul(w.mul(0).add(1)); })(); m.opacityNode = uniform(viejo.opacity) as N; (m as any).opaca = m.opacityNode; }
  else { m.colorNode = dib.rgb; m.roughnessNode = mix(f(.95), f(viejo.roughness), dib.w); m.clearcoatNode = dib.w.mul(.55); m.clearcoatRoughnessNode = f(.08); m.maskShadowNode = (ventF as any)({ p: positionGeometry }).lessThan(0).or(abs(p.x).greaterThan(.6)).or(attribute('color', 'vec3').x.lessThan(-1.5)).or(attribute('color', 'vec3').x.greaterThan(-.5)) as N; }
  m.shadowSide = THREE.DoubleSide; return m;
}
function disco(viejo: any) {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide }), u: any = { a: uniform(0), luz: uniform(1), g: uniform(0) }; for (const k in u) if (viejo.uniforms[k]) u[k].value = viejo.uniforms[k].value;
  const p = varying(positionGeometry.xy) as N, r = length(p).div(.965), t = (atan as any)(p.y, p.x).add(u.g), s = abs(cos(t)).pow(26).mul(.16).add(abs(cos(t.add(1.1))).pow(8).mul(.05)).add(.075);
  m.colorNode = mix(vec3(.10, .10, .11), vec3(.42, .32, .12), smoothstep(f(.915), f(.925), r)).mul(u.luz); m.opacityNode = s.mul(u.a).mul(smoothstep(f(.13), f(.24), r)).mul(smoothstep(f(.985), f(1), r).oneMinus()); (m as any).uniforms = u; return m;
}
/** puntos de luz (PAPI, faros, luces de otros aviones): en WebGPU los puntos miden un pixel, así que van como sprites */
function luces(o: any, dpr: () => number) {
  const g = o.geometry, n = g.attributes.position.count, v = o.material, m = new THREE.PointsNodeMaterial({ transparent: true, depthWrite: false, sizeAttenuation: false } as any), P = g.attributes.position, K = g.attributes.color;
  const mk = (a: any) => { const b = new THREE.InstancedBufferAttribute(a.array, a.itemSize); b.setUsage(THREE.DynamicDrawUsage); return b; }; const Pi = mk(P), Ki = K ? mk(K) : null; m.positionNode = instancedBufferAttribute(Pi) as N; const d = length(uv().sub(.5)).mul(2);
  m.colorNode = (Ki ? (instancedBufferAttribute(Ki) as N) : vec3(v.color.r, v.color.g, v.color.b)).mul(1.6) as N; m.opacityNode = smoothstep(f(.15), f(1), d).oneMinus() as N; m.sizeNode = f(v.size * 1.25) as N; const s: any = new THREE.Sprite(m as any); s.count = n; s.frustumCulled = false; s.renderOrder = 5;
  s.alDia = () => { s.visible = o.visible; Pi.needsUpdate = true; if (Ki) Ki.needsUpdate = true; s.position.copy(o.position); s.quaternion.copy(o.quaternion); }; return s;
}
function trayecto(o: any, uC: N) { // cinta y cortina de la repetición
  const v = o.material, m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide }), c = varying(attribute('c', 'vec4')) as N, P = positionGeometry as N, cinta = !!o.geometry.attributes.b; m.toneMapped = false;
  const rel = (q: N) => { const x = vec3(q.x.sub(uC.x), q.y.sub(uC.y), q.z.sub(uC.z).negate()); return vec3(x.x, x.y.sub(dot(x.xz, x.xz).mul(7.85e-8)), x.z); }; const A = rel(P);
  if (cinta) { const b = rel(attribute('b', 'vec3')), s = attribute('s', 'vec2') as N, dd = b.sub(A), an = A.cross(dd).normalize().mul(s.x).mul(length(A).mul(.0032).mul((attribute('c', 'vec4') as N).w.mul(.5))); m.positionNode = A.add(an); m.colorNode = c.rgb; m.opacityNode = c.w.greaterThan(.1).select(f(v.uniforms.op?.value ?? 1), f(0)); } else { m.positionNode = A; m.colorNode = c.rgb; m.opacityNode = c.w; }
  return m;
}
export class Vestidor {
  hechos = new WeakSet<object>(); puntos: any[] = []; mats = new Map<any, any>(); uC = uniform(new THREE.Vector3());
  constructor(private dpr: () => number) {}
  /** deja todo como estaba, para el motor de siempre */
  deshaz() { for (const [o, m] of this.antes) o.material = m; for (const [o, s] of this.puntos) { s.removeFromParent(); o.layers.enable(0); } }
  antes: any[] = [];
  /** recorre lo que haya nuevo; barato si ya está todo */
  revisa(raiz: THREE.Object3D) {
    const nuevos: any[] = []; raiz.traverse((o: any) => { if (!this.hechos.has(o)) nuevos.push(o); });
    for (const o of nuevos) { this.hechos.add(o); if (o.isLight) { if (!o.isPointLight) o.visible = false; continue; }
      if (o.isPoints) { const s = luces(o, this.dpr); this.hechos.add(s); o.layers.disableAll(); o.parent.add(s); this.puntos.push([o, s]); continue; }
      const m = o.material; if (!m || Array.isArray(m)) continue; let q = this.mats.get(m);
      if (!q) { const k = m.customProgramCacheKey?.() || '';
        if (k === 'cessna' || k === 'cessnav') { q = pintura(m, k === 'cessnav'); if (k === 'cessnav') { const op = (q as any).opaca; let val = m.opacity; Object.defineProperty(q, 'opacity', { get: () => val, set: (x) => { val = x; op.value = x; } }); } }
        else if (m.isShaderMaterial) { if (m.uniforms?.a) q = disco(m); else if (o.geometry.attributes.c) q = trayecto(o, this.uC); else { q = new THREE.MeshBasicNodeMaterial({ transparent: true, opacity: 0, depthWrite: false }); q.colorWrite = false; } }
        if (q) this.mats.set(m, q); }
      if (q) { this.antes.push([o, m]); o.material = q; if (o.customDepthMaterial) o.customDepthMaterial = undefined; } }
    for (const [, s] of this.puntos) s.alDia();
  }
}
