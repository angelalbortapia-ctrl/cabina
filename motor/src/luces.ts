// Luces de noche: las de cada pista y un farol por tramo de calle. Las listas las arma vuela/js/faroles.js.
import { clamp, dot, exp, float, floor, fract, instancedBufferAttribute, instancedDynamicBufferAttribute, length, mix, smoothstep, step, uniform, uv, vec2, vec3 } from 'three/tsl';
import * as THREE from 'three/webgpu';
import type { Marco } from './suelo';
type N = any; const f = float;
const h2 = (p0: N) => { const p = fract(p0.mul(vec2(.1031, .1030))), q = p.add(dot(p, p.yx.add(33.33))); return fract(q.x.add(q.y).mul(q.x)); };
const ru = (p: N) => { const i = floor(p), g = fract(p), w = g.mul(g).mul(f(3).sub(g.mul(2))); return mix(mix(h2(i), h2(i.add(vec2(1, 0))), w.x), mix(h2(i.add(vec2(0, 1))), h2(i.add(vec2(1, 1))), w.x), w.y); };
export class LucesPista {
  m: THREE.Sprite; c: THREE.Sprite; uNo = uniform(0); uVis = uniform(90000); uO = uniform(new THREE.Vector2()); uCam = uniform(new THREE.Vector3()); A: THREE.InstancedBufferAttribute; far: any;
  constructor(mundo: any, private marco: Marco) {
    const lp = mundo.lp, n = lp.P.length / 3, ib = (a: Float32Array, k: number) => instancedBufferAttribute(new THREE.InstancedBufferAttribute(a, k)) as N, A = ib(lp.P, 3), C = ib(lp.K, 3), F = ib(lp.D, 2);
    const mat = () => new THREE.PointsNodeMaterial({ transparent: true, depthWrite: false, sizeAttenuation: false, blending: THREE.AdditiveBlending } as any) as any;
    const cae = (x: N) => { const dd = x.sub(this.uCam); return { dd, di: length(dd), p: vec3(x.x, x.y.sub(dot(dd.xz, dd.xz).mul(7.85e-8)), x.z) }; }, r = length(uv().sub(.5)).mul(2);
    { const m = mat(), { dd, di, p } = cae(vec3(A.x.sub(this.uO.x), A.y, this.uO.y.sub(A.z))), h = vec2(dd.x, dd.z.negate()).div(di), ve = smoothstep(f(-.02), f(.12), dot(h, F).negate());
      // F apunta hacia quien la ve: la luz sólo sale por ese lado
      m.positionNode = p; m.sizeNode = clamp(f(900).div(di), f(2.2), f(9)); m.colorNode = C.mul(2.2); m.opacityNode = smoothstep(f(.1), f(1), r).oneMinus().mul(ve).mul(this.uNo).mul(clamp(f(2600).div(di), f(.12), f(1)));
      const s: any = this.m = new THREE.Sprite(m); s.count = n; s.frustumCulled = false; s.renderOrder = 4; s.visible = false; }
    // cada farol: este, norte, altura y su fuerza; la parte entera es qué tan prescindible es de lejos
    this.far = mundo.far; this.A = new THREE.InstancedBufferAttribute(this.far.a, 4); this.A.setUsage(THREE.DynamicDrawUsage);
    { const m = mat(), B = instancedDynamicBufferAttribute(this.A) as N, { di, p } = cae(vec3(B.x.sub(this.uO.x), B.z, this.uO.y.sub(B.y))), azu = step(f(1500), B.w), ent = floor(B.w.mul(.5)).mul(azu.oneMinus()), fz = mix(B.w.sub(ent.mul(2)), f(.5), azu), en = B.xy, led = smoothstep(f(.40), f(.62), ru(en.mul(.0006).add(70)).mul(.75).add(h2(floor(en.mul(.11))).mul(.35))), az = h2(floor(en.mul(.37))), mu = clamp(f(4200).div(di), f(.22), f(1));
      const hay = step(f(.001), B.w).mul(step(ent.div(100), mu)); m.positionNode = p; m.sizeNode = mix(clamp(f(1900).div(di), f(1.5), f(8)).mul(fz.mul(.5).add(.75)), clamp(f(600).div(di), f(1.6), f(7)), azu).mul(hay);
      m.colorNode = mix(mix(mix(mix(vec3(1, .46, .13), vec3(1, .82, .60), led), vec3(.62, .86, 1), step(f(.965), az)), vec3(1, .16, .08), step(az, f(.012))).mul(1.25), vec3(.10, .26, 1.6), azu);
      m.opacityNode = smoothstep(f(.15), f(1), r).oneMinus().mul(this.uNo).mul(clamp(f(3600).div(di), f(.25), f(1))).mul(fz.mul(.75).add(.55)).mul(az.mul(.8).add(.6)).div(mu.sqrt()).mul(exp(di.div(this.uVis).mul(-1.1))).mul(hay);
      const s: any = this.c = new THREE.Sprite(m); s.count = this.far.n; s.frustumCulled = false; s.renderOrder = 3; s.visible = false; }
  }
  mueve(cam: THREE.Camera, noche: number, C: any, vis: number) { const v = noche > .05; this.m.visible = v; this.c.visible = v; this.uNo.value = noche; this.uVis.value = vis; const o = this.marco.o.value; this.uO.value.set(o.x, o.y); this.uCam.value.copy(cam.position as any); if (!v) return;
    const g = this.far; g.mueve(C.e, C.n); if (g.cambios.length) { this.A.clearUpdateRanges(); for (const i of g.cambios.splice(0)) this.A.addUpdateRange(i * g.tope * 4, i === 9 ? 5600 : g.tope * 4); this.A.needsUpdate = true; } }
}
