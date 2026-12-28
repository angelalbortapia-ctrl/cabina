// El motor gráfico nuevo de Vuela: cielo, nubes, aire y terreno de Tailfin (felixpy/tailfin, MIT), con el mundo, los aviones y la física de Cabina.
import * as THREE from 'three/webgpu';
import { createAtmosphereClouds } from '@/atmosphere/atmosphere-system';
import { createFlightPipeline } from '@/app/flight-pipeline';
import { PISO } from '@/config/weather.presets';
import { FLIGHT_BUDGETS } from '@engine/core/flight-quality';
import { DisposableBag } from '@engine/core/disposable';
import { crearMarco } from './suelo';
import { crearTerreno } from './terreno';
import { Bosque, Casas } from './ciudad';
import { cl } from './ayudas';
import { REF, Vestidor } from './viste';
import { LucesPista } from './luces';
import { ponLuz } from '../../vuela/js/luzcab.js';
import { Encima } from './encima';

const NIVEL = ['performance', 'performance', 'balanced', 'high'] as const;
export async function crea(o: { lienzo: HTMLCanvasElement; mundo: any; chico: boolean; alPerder?: (m: string) => void }) {
  if (!(navigator as any).gpu) throw new Error('sin WebGPU');
  const rend = new THREE.WebGPURenderer({ canvas: o.lienzo, antialias: false, alpha: false, powerPreference: 'high-performance' }); await rend.init();
  if (!(rend.backend as any).isWebGPUBackend) { rend.dispose(); throw new Error('sin WebGPU'); }
  rend.onDeviceLost = (d: any) => o.alPerder?.(d?.message || 'se perdió la tarjeta gráfica');
  const fallas: string[] = []; try { (rend.backend as any).device.addEventListener('uncapturederror', (e: any) => { if (fallas.length < 4) fallas.push(String(e.error?.message || e).replace(/\s+/g, ' ').slice(0, 220)); }); } catch { /* sin aviso */ }
  rend.highPrecision = true; rend.toneMapping = THREE.ACESFilmicToneMapping; rend.toneMappingExposure = 1; rend.outputColorSpace = THREE.SRGBColorSpace; rend.shadowMap.enabled = true; rend.shadowMap.type = THREE.PCFShadowMap;
  const esc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, 1, .12, 360000), bolsa = new DisposableBag(), marco = crearMarco(); esc.add(cam);
  PISO.base = 1500; PISO.tope = 100;
  const at = createAtmosphereClouds(esc, rend, { weather: 'golden-cumulus', cloudCoverage: .45, sunElevation: 45, sunAzimuth: 180, targetAltitudeMeters: 2900, cameraMode: 'chase' } as any); bolsa.add(() => at.dispose()); if (o.chico) at.sunLight.shadow.mapSize.set(1024, 1024);
  const sombraNubes = ((...a: any[]) => { const v = (at.sampleCloudShadow as any)(...a); return v.mul(.6).add(.4); }) as typeof at.sampleCloudShadow;
  const te = crearTerreno({ mundo: o.mundo, marco, aire: at.applyAerialPerspective, sombraNubes, reflejoNubes: at.sampleCloudReflection, chico: o.chico }); esc.add(te.malla);
  const luz: Luz = { uni: te.uni, sombraNubes, aire: at.applyAerialPerspective, uNoche: te.uNoche, reflejaCielo: at.reflectSky, sombraCasas: () => null };
  const casas = new Casas(o.mundo, marco, te, luz), bosque = new Bosque(o.mundo, marco, te, luz, 170, 11), lejos = new Bosque(o.mundo, marco, te, luz, 200, 30, 900, 1.5); esc.add(casas.g, bosque.m, lejos.m);
  const tubo = createFlightPipeline({ renderer: rend, scene: esc, camera: cam, disposables: bolsa } as any, at);
  const luces = new LucesPista(o.mundo, marco); esc.add(luces.m, luces.c);
  const ves = new Vestidor(() => rend.getPixelRatio());
  /** todo lo que Cabina coloca con respecto a la cámara */
  const cerca = new THREE.Group(); esc.add(cerca);
  const enc = new Encima(rend, esc, cam, () => tubo.render()); bolsa.add(() => enc.dispone());
  const gris = new THREE.Color(), pos = new THREE.Vector3(), vel = new THREE.Vector3(), dir = new THREE.Vector3(), q = new THREE.Quaternion(), qi = new THREE.Quaternion(), cie = new THREE.Color(), sue = new THREE.Color(), sol = new THREE.Color(); let O = false, W = 1, H = 1;
  function presupuesto(n: number) { at.setCloudBudget(FLIGHT_BUDGETS[NIVEL[n]!].clouds); }
  return { rend, esc, cam, cerca, at, te, marco, casas, bosque, lejos, ves,
    presupuesto,
    /** dpr: puntos del mundo; fino: puntos de la pantalla y del avión, que va en su propia pasada */
    mide(w: number, h: number, dpr: number, fino = dpr) { W = w; H = h; enc.mide(w, h, dpr, Math.max(dpr, fino)); at.resetTemporalHistory?.(); },
    corta: () => at.resetTemporalHistory?.(),
    /** C = cámara en este, norte y altura; cl = clima */
    cuadro(d: { C: any; cam: THREE.PerspectiveCamera; cerca: number; dt: number; t: number; sol: THREE.Vector3; avion: { x: number; y: number; z: number }; v: [number, number, number]; q: THREE.Quaternion; cabina: boolean; avi?: THREE.Object3D | null; clima: { cual: string; cubre: number; base?: number; bruma?: number; viento?: [number, number] }; noche: number; faro?: number; vis?: number; faroD?: THREE.Vector3; luz?: any }) {
      const { C, t } = d, o0 = marco.o.value;
      if (!O || Math.hypot(C.e - o0.x, C.n - o0.y) > 12000) { const e = Math.round(C.e / 1000) * 1000, n = Math.round(C.n / 1000) * 1000; if (O) at.shiftOrigin(e - o0.x, o0.y - n); o0.set(e, n); if (!O || Math.hypot(C.e - pos.x, 0) > 1e8) at.resetTemporalHistory?.(); O = true; }
      const x = C.e - o0.x, z = o0.y - C.n; cam.position.set(x, C.u, z); cam.quaternion.copy(d.cam.quaternion); cam.fov = d.cam.fov; cam.aspect = d.cam.aspect; cam.view = d.cam.view; cam.near = d.cerca; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); cerca.position.copy(cam.position); cerca.updateMatrixWorld();
      pos.set(x + d.avion.x, C.u + d.avion.y, z + d.avion.z); vel.set(d.v[1], -d.v[2], -d.v[0]); q.copy(d.q); cam.getWorldDirection(dir);
      const s = d.sol, el = Math.asin(cl(s.y, -1, 1)) * 57.29578, az = Math.atan2(s.x, -s.z) * 57.29578; if (d.clima.viento) PISO.brisa = d.clima.viento; PISO.bruma = d.clima.bruma ?? 1; if (d.clima.base != null) PISO.base = d.clima.base;
      at.update({ aircraft: 'sr22t', dt: d.dt, elapsed: t, camera: cam, aircraftPos: pos, aircraftVel: vel, attitude: q, cameraMode: d.cabina ? 'cockpit' : 'chase', weather: d.clima.cual, sunElevation: el, sunAzimuth: (az + 360) % 360, cloudCoverage: d.clima.cubre, cloudsVisible: true, weatherFxVisible: true, region: 'swiss-alps' } as any);
      // dentro de la cabina el azul del cielo no debe pintar el tablero
      { const hl = at.hemiLight, a = d.cabina ? .82 : .3, g = hl.color, l = g.r * .3 + g.g * .5 + g.b * .2; g.lerp(gris.setRGB(l, l, l), a); if (d.luz) { const a2 = hl.intensity / Math.PI, so = at.sunLight; ponLuz(d.luz, qi.copy(d.q).invert(), cie.copy(g).multiplyScalar(a2), sue.copy(hl.groundColor).multiplyScalar(a2), sol.copy(so.color).multiplyScalar(so.intensity), at.sunDirection); } hl.intensity *= d.cabina ? 1.9 : 1.15; if (d.cabina) esc.environmentIntensity *= .3; }
      const U = te.uni as any, au = at.uniforms as any; U.uElapsed.value = t; U.uSunDir.value.copy(at.sunDirection).normalize(); U.uSunColor.value.copy(at.getSunColor()).multiplyScalar(1 + .9 * cl((el + 1) / 6, 0, 1) * cl((40 - el) / 30, 0, 1)); U.uSkyColor.value.copy(at.getSkyColor()); { const c = U.uSkyColor.value, l = c.r * .3 + c.g * .5 + c.b * .2; c.lerp(gris.setRGB(l, l, l), .4).multiplyScalar(1.12); } rend.toneMappingExposure = 1.12 + .55 * cl((-el - 2) / 6, 0, 1) + .42 * cl((el + 2) / 14, 0, 1) - .4 * cl((el - 16) / 26, 0, 1); U.uHorizonColor.value.copy(au.uHorizonColor.value); U.uHorizonWarmColor.value.copy(au.uHorizonWarmColor.value); U.uRainWetness.value = at.getRainWetness(); U.uLightningFlash.value = at.getLightningFlashIntensity(); U.uLightningPos.value.copy(au.uLightningPos.value); REF.cen.value.copy(U.uSkyColor.value); REF.hor.value.copy(U.uHorizonColor.value); REF.sue.value.copy(U.uSunColor.value).multiplyScalar(.10 * Math.max(0, at.sunDirection.y) + .004).lerp(gris.copy(U.uSkyColor.value).multiplyScalar(.12), .35); te.uNoche.value = d.noche; te.uFaro.value = d.faro ?? 0; te.uFaroP.value.copy(pos); if (d.faroD) te.uFaroD.value.copy(d.faroD);
      const h = Math.max(.6, Math.hypot(dir.x, dir.z)); te.mueve(C, dir.x / h, dir.z / h, t); casas.mueve(C, cam); bosque.mueve(C, cam, 600); lejos.mueve(C, cam, 750);
      luces.mueve(cam, d.noche, C, d.vis ?? 90000); ves.revisa(cerca); { const de = (k: number) => Math.min(1, ((at as any).sampleCloudDensityCPU?.(cam.position.x + (pos.x - cam.position.x) * k, cam.position.y + (pos.y - cam.position.y) * k, cam.position.z + (pos.z - cam.position.z) * k, t) || 0) * 6); enc.dibuja(d.avi ?? null, () => at.updateCloudPass?.(rend, cam, null), d.cabina, d.cabina ? 0 : Math.max(de(0), de(.5), de(1))); }
    },
    fallas,
    /** ¿el suelo de veras sale? Dibuja un cuadro sin él y compara. Regresa qué parte de la pantalla cambió */
    suelo() { const c = document.createElement('canvas'); c.width = 64; c.height = 36; const x = c.getContext('2d', { willReadFrequently: true })!, L = [te.malla, te.mallaMx].filter(Boolean) as THREE.Mesh[], v = L.map((m) => m.visible), toma = () => { (rend as any)._nodes?.nodeFrame?.update(); at.resetTemporalHistory?.(); enc.otra(); x.drawImage(o.lienzo, 0, 0, 64, 36); return x.getImageData(0, 0, 64, 36).data; };
      try { const a = toma(); L.forEach((m) => { m.visible = false; }); const b = toma(); L.forEach((m, i) => { m.visible = v[i]!; }); enc.otra(); at.resetTemporalHistory?.(); let n = 0, luz = 0; for (let i = 0; i < a.length; i += 4) { luz += a[i]!; if (Math.abs(a[i]! - b[i]!) + Math.abs(a[i + 1]! - b[i + 1]!) + Math.abs(a[i + 2]! - b[i + 2]!) > 12) n++; } return luz ? n / 2304 : -1; } catch { L.forEach((m, i) => { m.visible = v[i]!; }); return -1; } },
    /** arma el suelo de México antes de que haga falta */
    async mexico() { const m = te.pideMx(), v = m.visible; m.visible = true; try { await (rend as any).compileAsync?.(esc, cam); } catch { /* se arma al dibujar */ } m.visible = v; },
    compila: () => (rend as any).compileAsync?.(esc, cam),
    dispone() { bolsa.dispose(); rend.dispose(); } };
}
