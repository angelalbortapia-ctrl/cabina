// Luces de pista de noche: bordes, umbral verde, final rojo y la fila de aproximación.
import { cameraPosition, clamp, dot, float, instancedBufferAttribute, length, normalize, positionWorld, smoothstep, uniform, uv, vec2, vec3 } from 'three/tsl';
import * as THREE from 'three/webgpu';
import type { Marco } from './suelo';
type N = any; const f = float;
export class LucesPista {
  m: THREE.Sprite; uNo = uniform(0); uO = uniform(new THREE.Vector2()); uCam = uniform(new THREE.Vector3());
  constructor(mundo: any, private marco: Marco) {
    const P: number[] = [], K: number[] = [], D: number[] = [];
    const pon = (p: any, s: number, t: number, c: number[], d = 0) => { const e = p.e0 + p.ue * s + p.un * t, n = p.n0 + p.un * s - p.ue * t; P.push(e, mundo.altura(n, e) + .35, n); K.push(...c); D.push(p.ue * d, p.un * d); };
    const bl = [1, .86, .62], am = [1, .55, .12], ve = [.10, 1, .42], ro = [1, .07, .04];
    for (const p of mundo.pistas as any[]) { const W = p.ancho / 2 + 1.5, n = Math.round(p.L / 60);
      for (let i = 0; i <= n; i++) for (const l of [-1, 1]) { const s = i / n * p.L; pon(p, s, W * l, s > p.L - 600 ? am : bl, -1); pon(p, s, W * l, s < 600 ? am : bl, 1); }
      for (let t = -W; t <= W + .1; t += W / 5) { pon(p, -1, t, ve, -1); pon(p, p.L + 1, t, ve, 1); pon(p, 0, t, ro, 1); pon(p, p.L, t, ro, -1); }
      for (let i = 1; i <= 7; i++) for (let q = -1; q <= 1; q++) { pon(p, -60 * i, q * 1.4, bl, -1); pon(p, p.L + 60 * i, q * 1.4, bl, 1); if (i === 5) for (const l of [-9, -6, 6, 9]) { pon(p, -300, l + q, bl, -1); pon(p, p.L + 300, l + q, bl, 1); } } }
    const n = P.length / 3, A = instancedBufferAttribute(new THREE.InstancedBufferAttribute(new Float32Array(P), 3)) as N, C = instancedBufferAttribute(new THREE.InstancedBufferAttribute(new Float32Array(K), 3)) as N, F = instancedBufferAttribute(new THREE.InstancedBufferAttribute(new Float32Array(D), 2)) as N;
    const m = new THREE.PointsNodeMaterial({ transparent: true, depthWrite: false, sizeAttenuation: false, blending: THREE.AdditiveBlending } as any), x = vec3(A.x.sub(this.uO.x), A.y, this.uO.y.sub(A.z)), dd = x.sub(this.uCam), di = length(dd), h = vec2(dd.x, dd.z.negate()).div(di), ve2 = smoothstep(f(-.02), f(.12), dot(h, F).negate());
    // F apunta hacia quien la ve: la luz sólo sale por ese lado
    m.positionNode = vec3(x.x, x.y.sub(dot(dd.xz, dd.xz).mul(7.85e-8)), x.z); m.sizeNode = clamp(f(900).div(di), f(2.2), f(9)); const r = length(uv().sub(.5)).mul(2);
    m.colorNode = C.mul(2.2); m.opacityNode = smoothstep(f(.1), f(1), r).oneMinus().mul(ve2).mul(this.uNo).mul(clamp(f(2600).div(di), f(.12), f(1)));
    const s: any = this.m = new THREE.Sprite(m as any); s.count = n; s.frustumCulled = false; s.renderOrder = 4; s.visible = false;
  }
  mueve(cam: THREE.Camera, noche: number) { this.m.visible = noche > .05; this.uNo.value = noche; const o = this.marco.o.value; this.uO.value.set(o.x, o.y); this.uCam.value.copy(cam.position as any); }
}
