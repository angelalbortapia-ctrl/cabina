// Los objetos de Cabina traen sombreadores de WebGL. Aquí se cambian por sus iguales para WebGPU, sin tocar el original.
import { abs, attribute, cameraPosition, clamp, dot, float, fwidth, instancedBufferAttribute, length, max, mix, modelNormalMatrix, modelWorldMatrix, normalGeometry, positionGeometry, positionWorld, normalView, normalWorld, positionViewDirection, reflect, step, texture, dFdx, dFdy, smoothstep, transformNormalToView, uniform, uv, varying, vec3, vec4, wgslFn } from 'three/tsl';
import { PARTES, aWgsl } from '../../vuela/js/pintura.js';
import * as THREE from 'three/webgpu';
type N = any; const f = float;

// la pintura vive en vuela/js/pintura.js: un solo texto para los dos motores
const FN: any = (() => { const o: any = {}, L: any[] = []; for (const p of PARTES()) { const { nombre, codigo } = aWgsl(p); o[nombre] = wgslFn(codigo, [...L]); L.push(o[nombre]); } return o; })();
// lo que se refleja en la laca y en los vidrios: el cielo de ese momento arriba, la tierra abajo y la raya del horizonte bien marcada
export const REF = { cen: uniform(new THREE.Color()), hor: uniform(new THREE.Color()), sue: uniform(new THREE.Color()), k: uniform(1) };
const refleja = (nw: N) => { const v = (positionWorld as N).sub(cameraPosition).normalize(), r = reflect(v, nw).normalize(), F = (dot(v, nw) as N).abs().oneMinus().clamp(0, 1).pow(5); return { c: FN.cabCielo({ r, cen: REF.cen, hor: REF.hor, sue: REF.sue }).mul(REF.k), F }; };
function pintura(viejo: any) {
  const m = new THREE.MeshPhysicalNodeMaterial({ roughness: .3, metalness: 0 }), U = viejo.userData.u, u: any = {}; for (const k in U) if (k !== 'uTela') u[k] = uniform(U[k].value); (m as any).alDia = () => { u.uDis.value = U.uDis.value; u.uUso.value = U.uUso.value; };
  const cen = (q: N) => { q.setInterpolation?.(THREE.InterpolationSamplingType.PERSPECTIVE, THREE.InterpolationSamplingMode.CENTROID); return q; };   // con 4 muestras, en la orilla el dato se toma dentro de la cara
  const p = cen(varying(positionGeometry) as N), no = cen(varying(normalGeometry) as N), vc = cen(varying(attribute('color', 'vec3')) as N), ac = cen(varying(attribute('aC', 'vec4')) as N), w = fwidth(p) as N, e = max(max(w.x, w.y), w.z).toVar(), cod = ac.x.add(.5).floor(), n = no.normalize();
  const c = FN.cabPinta({ p, n, base: vc, cod, e, b: u.uB, c1: u.uC1, c2: u.uC2, dis: u.uDis, uso: u.uUso }).toVar(), laca = c.w.mul(cod.greaterThan(.5).and(cod.lessThan(7.5)).select(f(1), f(0)));
  // luz de adentro (modelo/luz.py, luzcab.js) y las fotos de tela, piel y plástico: lo mismo que vestir() en cessna.js
  const aL = attribute('aL', 'vec4') as N, dirL = aL.yzw.mul(2).sub(252 / 255).mul(step(f(.004), aL.x)), vLm = varying(dirL) as N, vLu = varying(max(u.uL0.add(u.uLx.mul(dirL.x)).add(u.uLy.mul(dirL.y)).add(u.uLz.mul(dirL.z)), u.uL0.mul(.06)).mul(aL.x.mul(aL.x)).add(u.uL0.mul(.014)).add(FN.cabPant({ p: (modelWorldMatrix as N).mul(vec4(positionGeometry, 1)).xyz.sub(cameraPosition), n: (modelWorldMatrix as N).mul(vec4(normalGeometry, 0)).xyz.normalize(), a: u.uPa, b: u.uPb, z: u.uPn }))) as N, vLw = varying(aL.x) as N, den = step(f(.004), vLw).toVar();
  const ct = FN.cabTela({ cod, p }).toVar(), cj = FN.cabEje({ n }).toVar(), pl = (q: N) => q.zy.mul(cj.x).add(q.xz.mul(cj.y)).add(q.xy.mul(cj.z)), q2 = pl(p).toVar(), gx = pl(dFdx(p)).toVar(), gy = pl(dFdy(p)).toVar(), hay = step(f(.01), ct.y).toVar(), tela = U.uTela.value, toma = (a: N, b: N, c2: N, k: N) => (texture(tela, a) as N).depth(k).grad(b, c2);
  const te = toma(q2.mul(ct.y), gx.mul(ct.y), gy.mul(ct.y), ct.x.add(.5).toInt()).toVar(), cD = (FN.cabTrama({ t: te.rgb, j: cj }) as N).mul(ct.z.mul(hay)).toVar(), cR0 = te.b.mul(2).sub(1).mul(hay).toVar(), ry = max(f(0), toma(q2.yx.mul(2.7), gx.yx.mul(2.7), gy.yx.mul(2.7), f(4).toInt() as N).b.sub(.62)).mul(hay).mul(step(f(13.5), cod)).mul(step(f(18.5), cod).oneMinus()).mul(step(f(15.5), cod).mul(step(cod, f(16.5))).oneMinus()).toVar(), cR = cR0.mul(.25).add(ry.mul(.5));
  const cc = vec4(c.rgb.mul(max(f(0), cR0.mul(ct.w).add(1))).add(vec3(.10, .095, .085).mul(ry)), c.w).toVar();
  const lak = max(laca, f(0).add(cod.greaterThan(20.5).and(cod.lessThan(29.5)).select(f(1), f(0))).mul(c.w)).toVar(); m.colorNode = cc.rgb.mul(mix(f(1), f(.76), lak)).mul(cod.greaterThan(7.5).and(cod.lessThan(19.5)).select(mix(mix(f(.62), f(1), ac.y), f(1), den), f(1))); const rug = mix(f(.92), ac.z, c.w).add(cR).add(ac.w.mul(den).mul(.1)).clamp(.08, 1).toVar(); m.roughnessNode = rug; m.metalnessNode = ac.w; m.aoNode = ac.y.mul(den.oneMinus()); const lac = lak, lam = (FN.cabLamina({ p, n, cod, e }) as N).toVar(), nw = (normalWorld as N).add(modelNormalMatrix.mul(lam)).add(FN.cabOnda({ p, cod }).mul(smoothstep(f(.004), f(.03), e).oneMinus())).normalize(), rf = refleja(nw), met = ac.w; m.clearcoatNode = lac.mul(.35); m.clearcoatRoughnessNode = f(.05); const lu = vLu.mul(mix(vec3(1.10, 1, .88), vec3(1), vLw.mul(2.2).min(1))).mul(max(f(.2), dot(cD, vLm).mul(1.5).add(1))), fr = (dot(normalView, positionViewDirection) as N).clamp(0, 1).oneMinus().pow(4), base = m.colorNode as N; m.emissiveNode = rf.c.mul(rf.F.mul(1.05).add(.075).mul(lac).add(met.mul(ac.z.oneMinus()).mul(.45))).mul(ac.y.mul(ac.y)).mul(den.oneMinus()).add(lu.mul(base.mul(met.oneMinus()).add(mix(vec3(.035), base, met).mul(1.15)).add(fr.mul(.55).mul(rug.oneMinus()))).mul(den)); m.normalNode = transformNormalToView(n.add(FN.cabRelieve({ p, n, cod, e })).add(lam).add(cD)).normalize(); m.shadowSide = THREE.BackSide; return m;
}
// el motor pinta las nubes según el alfa del fondo: lo transparente que está cerca lo baja, para que la nube no lo tape
const sinAlfa = { blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor };
function vidrio(viejo: any) {
  const m = new THREE.MeshPhysicalNodeMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, roughness: .03, metalness: 0, ...sinAlfa } as any); const op = uniform(viejo.opacity) as N, sol = uniform(viejo.userData.sol?.value ?? new THREE.Vector3(0, 1, 0)) as N, den = uniform(0) as N, fr = abs(dot(normalView, positionViewDirection)).oneMinus().pow(4) as N;
  const c = FN.cabVidrio({ p: varying(positionGeometry), s: max(dot(positionWorld.normalize(), sol), 0).mul(step(f(.02), sol.y)), fr }).toVar(); const rf = refleja(normalWorld as N), fue = smoothstep(f(.08), f(.2), op), Fv = rf.F.mul(.9).add(.085).mul(fue); m.colorNode = mix(mix(vec3(.27, .38, .45), vec3(.035, .05, .05), fue), c.rgb, clamp(c.w.mul(den).mul(1.6), 0, 1)); const al = max(max(op, c.w.mul(den)), op.mul(fue).mul(1.35).add(Fv.mul(.75))).min(.97).toVar(); m.opacityNode = al; m.emissiveNode = c.rgb.mul(c.w).mul(den).mul(.55).add(rf.c.mul(Fv).div(al.max(.05))); (m as any).opaca = op; (m as any).alDia = () => { den.value = viejo.userData.den?.value ?? 0; }; return m;
}
function disco(viejo: any) {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, ...sinAlfa } as any), u: any = { a: uniform(0), luz: uniform(1), g: uniform(0), b: uniform(1) }; for (const k in u) if (viejo.uniforms[k]) u[k].value = viejo.uniforms[k].value;
  const c = FN.cabDisco({ p: varying(positionGeometry.xy), g: u.g, b: u.b }).toVar(); m.colorNode = c.rgb.mul(u.luz); m.opacityNode = c.w.mul(u.a); (m as any).uniforms = u; return m;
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
  hechos = new WeakSet<object>(); puntos: any[] = []; vivos: any[] = []; mez = new Map<any, any>(); mats = new Map<any, any>(); uC = uniform(new THREE.Vector3());
  constructor(private dpr: () => number) {}
  /** deja todo como estaba, para el motor de siempre */
  deshaz() { for (const [m, b] of this.mez) { m.blending = b; m.blendSrcAlpha = m.blendDstAlpha = null; m.needsUpdate = true; } for (const [o, m] of this.antes) o.material = m; for (const [o, s] of this.puntos) { s.removeFromParent(); o.layers.enable(0); } }
  antes: any[] = [];
  /** recorre lo que haya nuevo; barato si ya está todo */
  revisa(raiz: THREE.Object3D) {
    const nuevos: any[] = []; raiz.traverse((o: any) => { if (!this.hechos.has(o)) nuevos.push(o); });
    for (const o of nuevos) { this.hechos.add(o); if (o.isLight) { if (!o.isPointLight) o.visible = false; continue; }
      if (o.isPoints) { const s = luces(o, this.dpr); this.hechos.add(s); o.layers.disableAll(); o.parent.add(s); this.puntos.push([o, s]); continue; }
      const m = o.material; if (!m || Array.isArray(m)) continue; let q = this.mats.get(m);
      if (!q) { const k = m.customProgramCacheKey?.() || '';
        if (k === 'cessna') { q = pintura(m); this.vivos.push(q); } else if (k === 'cessnav') { q = vidrio(m); this.vivos.push(q); { const op = (q as any).opaca; let val = m.opacity; Object.defineProperty(q, 'opacity', { get: () => val, set: (x) => { val = x; op.value = x; } }); } }
        else if (m.isShaderMaterial) { if (m.uniforms?.a) q = disco(m); else if (o.geometry.attributes.c) q = trayecto(o, this.uC); else { q = new THREE.MeshBasicNodeMaterial({ transparent: true, opacity: 0, depthWrite: false }); q.colorWrite = false; } }
        if (q) this.mats.set(m, q); }
      if (!q && m.transparent && !this.mez.has(m) && (m.blending === THREE.NormalBlending || m.blending === THREE.AdditiveBlending)) { const su = m.blending === THREE.AdditiveBlending; this.mez.set(m, m.blending); Object.assign(m, sinAlfa, su ? { blendDst: THREE.OneFactor } : {}); m.needsUpdate = true; }
      if (q) { this.antes.push([o, m]); o.material = q; if (o.customDepthMaterial) o.customDepthMaterial = undefined; } }
    for (const [, s] of this.puntos) s.alDia(); for (const q of this.vivos) q.alDia();
  }
}
