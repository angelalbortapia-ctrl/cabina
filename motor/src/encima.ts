// El avión (cabina, tablero, hangar) se dibuja en su propia pasada con más puntos que el mundo. Lo caro es el cielo, las nubes y el
// terreno, y esos aguantan verse con menos; las letras del tablero no. Al final se juntan las dos y se suavizan los bordes.
import { max, mix, renderOutput, screenUV, texture, uniform, vec2, vec4 } from 'three/tsl';
import * as THREE from 'three/webgpu';
type N = any;
const CAPA = 2;   // lo del avión; lo que se ve a través vive nada más aquí
export class Encima {
  a = new THREE.RenderTarget(4, 4, { depthBuffer: false }); b = new THREE.RenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }); solidos: any[] = []; liso = new THREE.MeshBasicNodeMaterial({ color: 0x15161a } as any); nubeV = 0;
  hechos = new WeakSet<object>(); mezclas = new Map<any, any>(); on = uniform(0); dpr = 1; fino = 1; junta: THREE.RenderPipeline; ult = false; cab = false; negro = new THREE.Color(0, 0, 0); antes = new THREE.Color(); modo: boolean | null = null; luces = 0;
  constructor(private rend: THREE.WebGPURenderer, private esc: THREE.Scene, private cam: THREE.PerspectiveCamera, private mundo: () => void) {
    this.a.texture.colorSpace = this.b.texture.colorSpace = THREE.NoColorSpace; this.a.texture.generateMipmaps = this.b.texture.generateMipmaps = false;
    const A = texture(this.a.texture, screenUV) as N, B = texture(this.b.texture, screenUV) as N, px = vec2(1).div(uniform(new THREE.Vector2(4, 4)).onRenderUpdate((_: any, o: any) => o.value.set(this.a.width, this.a.height)) as N), q = (x: number, y: number) => (A.sample(screenUV.add(vec2(x, y).mul(px))) as N).rgb;
    // el mundo llega más chico y se estira: un poco de filo en las orillas, sin pasarse de lo que hay alrededor
    const c = A.rgb.toVar(), n = q(0, -1).toVar(), s = q(0, 1).toVar(), e = q(1, 0).toVar(), w = q(-1, 0).toVar(), lo = c.min(n).min(s).min(e).min(w), hi = c.max(n).max(s).max(e).max(w), filo = c.mul(5).sub(n).sub(s).sub(e).sub(w), m = mix(c, filo, .16).clamp(lo, hi), al = B.a.clamp(0, 1).mul(this.on), avi = (renderOutput(vec4(B.rgb.div(max(B.a, .002)), 1) as N, rend.toneMapping, rend.outputColorSpace) as N).rgb;
    // las orillas del avión ya vienen suaves de su pasada (4 muestras): suavizar otra vez emborronaba las letras
    this.junta = new THREE.RenderPipeline(rend); this.junta.outputColorTransform = false; this.junta.outputNode = vec4(mix(m, avi, al), 1);
  }
  mide(w: number, h: number, dpr: number, fino: number) { this.dpr = dpr; this.fino = fino; const r = this.rend, v = r.getSize(new THREE.Vector2()); if (r.getPixelRatio() !== fino) r.setPixelRatio(fino); if (v.x !== w || v.y !== h) r.setSize(w, h, false); this.a.setSize(Math.max(4, Math.floor(w * dpr)), Math.max(4, Math.floor(h * dpr))); this.b.setSize(Math.max(4, Math.floor(w * fino)), Math.max(4, Math.floor(h * fino))); }
  /** reparte en capas lo nuevo del avión */
  private capas(o: THREE.Object3D) { o.traverse((x: any) => { if (this.hechos.has(x)) return; this.hechos.add(x); if (!x.layers.test(TODO)) return; if (x.isLight) { x.layers.enable(CAPA); return; } const m = x.material; if (!m || Array.isArray(m)) return; if (m.transparent) { x.layers.set(CAPA); if (!this.mezclas.has(m)) { this.mezclas.set(m, [m.blending, m.blendSrc, m.blendDst, m.blendEquation, m.blendSrcAlpha, m.blendDstAlpha]); this.modo = null; } } else { x.layers.enable(CAPA); if (m.isMeshPhysicalNodeMaterial) this.solidos.push(x); } });
    if (this.modo !== this.ult) { this.modo = this.ult; for (const [m, v] of this.mezclas) { if (this.ult) { if (m.blending !== THREE.NoBlending) { m.blending = THREE.CustomBlending; m.blendSrc = THREE.SrcAlphaFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor; m.blendSrcAlpha = THREE.OneFactor; m.blendDstAlpha = THREE.OneMinusSrcAlphaFactor; } } else [m.blending, m.blendSrc, m.blendDst, m.blendEquation, m.blendSrcAlpha, m.blendDstAlpha] = v; } } }
  /** avi: lo que va en la pasada fina; nulo si no hay nada cerca o anda entre nubes, donde el aire sí debe taparlo */
  dibuja(avi: THREE.Object3D | null, nubes: () => void, cabina = false, nube = 0) { this.cab = cabina; this.nubeV += (nube - this.nubeV) * .12; if (this.nubeV > .97 && !cabina) avi = null; this.ult = !!avi; if (avi) this.capas(avi); const n = this.esc.children.length; if (n !== this.luces) { this.luces = n; this.esc.traverse((x: any) => { if (x.isLight) x.layers.enable(CAPA); }); } this.pinta(nubes); }
  otra() { this.pinta(() => {}); }
  private pinta(nubes: () => void) {
    const r = this.rend, cam = this.cam, ct = (r as any)._canvasTarget, f = ct._pixelRatio, t0 = r.getRenderTarget(); cam.layers.mask = this.ult ? 1 : 1 | (1 << CAPA); this.on.value = this.ult ? (this.cab ? 1 : 1 - Math.min(1, this.nubeV)) : 0;
    // desde la cabina, el tablero tapa medio paisaje: en esa pasada basta con su silueta, sin pintarlo dos veces
    const liso = this.ult && this.cab, G: any[] = []; if (liso) for (const x of this.solidos) { G.push(x.material); x.material = this.liso; }
    try { ct._pixelRatio = this.dpr; nubes(); r.setRenderTarget(this.a); this.mundo(); } finally { if (liso) this.solidos.forEach((x, i) => { x.material = G[i]; }); ct._pixelRatio = f; r.setRenderTarget(t0); }
    if (this.ult) { const fo = this.esc.background, tm = r.toneMapping, cs = r.outputColorSpace, al = r.getClearAlpha(); r.getClearColor(this.antes as any); this.esc.background = null; cam.layers.mask = 1 << CAPA; r.setClearColor(this.negro, 0); r.setRenderTarget(this.b); try { r.toneMapping = THREE.NoToneMapping; r.outputColorSpace = THREE.LinearSRGBColorSpace; r.clear(); r.render(this.esc, cam); } finally { r.toneMapping = tm; r.outputColorSpace = cs; r.setRenderTarget(t0); r.setClearColor(this.antes, al); this.esc.background = fo; cam.layers.mask = 1; } }
    this.junta.render();
  }
  dispone() { this.a.dispose(); this.b.dispose(); this.junta.dispose(); this.liso.dispose(); }
}
const TODO = (() => { const l = new THREE.Layers(); l.enableAll(); return l; })();
