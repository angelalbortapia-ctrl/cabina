// Lo que Cabina le da al sombreado del terreno: foto en tres anillos, agua, calles de noche, pistas y plataformas.
import { abs, clamp, dFdx, dFdy, dot, exp, float, floor, Fn, fract, If, length, max, min, mix, smoothstep, step, texture, uniform, varying, vec2, vec3, vec4, positionWorld, cameraPosition } from 'three/tsl';
import * as THREE from 'three/webgpu';
import { createTerrainMaterial } from '@/world/terrain/terrain-shader';
import { createTerrainPositionNode } from '@/world/terrain/terrain-dem-sampler';
import { createClipmapGeometry, vnoise2TSL } from '@/world/terrain/terrain-geometry';
import { midCaja } from './ayudas';
import { Anillo, crearRelieve, VN, type Marco } from './suelo';
type N = any; const f = float;
const LUMA = vec3(0.2126, 0.7152, 0.0722);

export function crearTerreno(o: { mundo: any; marco: Marco; aire: any; sombraNubes: any; reflejoNubes: any; chico: boolean }) {
  const { mundo, marco } = o, u = mundo.u, rel = crearRelieve(mundo, marco);
  const cerca = new Anillo('datos/s', o.chico ? 4 : 6, 5120, [-16, 18], [-16, 10]), media = new Anillo('datos/m', 4, 15360, [-6, 6], [-6, 3]), calles = new Anillo('datos/n', 4, 5120, [-16, 18], [-16, 10], o.chico ? 256 : 512);
  let fb = u.uSuelo.value.image as any; if (o.chico && fb.width > 2048) { const c = document.createElement('canvas'); c.width = 2048; c.height = Math.round(fb.height * 2048 / fb.width); const x = c.getContext('2d')!; x.imageSmoothingQuality = 'high'; x.drawImage(fb, 0, 0, c.width, c.height); fb = c; }
  const base = new THREE.Texture(fb); base.flipY = false; base.colorSpace = THREE.SRGBColorSpace; base.generateMipmaps = true; base.minFilter = THREE.LinearMipmapLinearFilter; base.anisotropy = 4; base.needsUpdate = true;
  const lejosT = new THREE.Texture(u.uSueloL.value.image); lejosT.flipY = false; lejosT.colorSpace = THREE.SRGBColorSpace; lejosT.generateMipmaps = true; lejosT.minFilter = THREE.LinearMipmapLinearFilter; lejosT.needsUpdate = true;
  const vT = new THREE.DataTexture(new Uint8Array(VN * VN * 4), VN, VN, THREE.RGBAFormat); vT.colorSpace = THREE.SRGBColorSpace; vT.generateMipmaps = true; vT.minFilter = THREE.LinearMipmapLinearFilter; vT.magFilter = THREE.LinearFilter; vT.anisotropy = 4; vT.needsUpdate = true; let vv = 0;
  const uni = { uElapsed: uniform(0), uTropical: uniform(0), uThermalOrigin: uniform(new THREE.Vector2(1e9, 1e9)), uLightningPos: uniform(new THREE.Vector3()), uWaterVisible: uniform(1), uLandVisible: uniform(1), uHorizonColor: uniform(new THREE.Color()), uHorizonWarmColor: uniform(new THREE.Color()), uCamXZ: uniform(new THREE.Vector2()), uSunDir: uniform(new THREE.Vector3(0, 1, 0)), uSunColor: uniform(new THREE.Color()), uSkyColor: uniform(new THREE.Color()), uRainWetness: uniform(0), uOceanOffset: uniform(new THREE.Vector2()), uWindStrength: uniform(.3), uLightningFlash: uniform(0), uBaseBounds: uniform(new THREE.Vector4()), uMidBounds: uniform(new THREE.Vector4(0, 0, 1 / 61440, 1)), uDetailBounds: uniform(new THREE.Vector4()) };
  const uNoche = uniform(0), uFaro = uniform(0), uFaroP = uniform(new THREE.Vector3()), uFaroD = uniform(new THREE.Vector3(0, 0, -1)), uAeroC = uniform(new THREE.Vector4()), aeroT = texture(u.uAero.value), numT = texture(mundo.tNum);

  // los tres anillos: 10 m por punto cerca, 30 m a media distancia, 73 m en todo el mapa
  const peso = (an: Anillo, en: N) => { const c = abs(an.uv(en).sub(.5)).mul(2), d = mix(max(c.x, c.y), length(c), .35); return smoothstep(f(.80), f(.97), d).oneMinus().mul(an.caja.w); };
  const lejosUV = rel.uvL;
  function foto(xz: N, camDist: N) {
    const en = marco.en(xz).toVar(), dx = dFdx(en).toVar(), dy = dFdy(en).toVar(), pm = max(length(dx), length(dy)).toVar();
    // de cerca la foto se deforma un poco para que no se vean los cuadros
    const cer = smoothstep(f(1.2), f(8), pm).oneMinus(), en2 = en.add(vec2(vnoise2TSL(en.mul(.16)), vnoise2TSL(en.mul(.16).add(40))).sub(.5).mul(9).mul(cer)).toVar();
    const uvB = rel.uvMapa(en), enM = rel.enMapa(uvB).toVar();
    const g = (an: Anillo) => { const c = texture(an.tex, an.uv(en2)).grad(vec2(dx.x, dx.y.negate()).mul(an.caja.z).mul(.8), vec2(dy.x, dy.y.negate()).mul(an.caja.z).mul(.8)).toVar(); return c; };
    const b0 = texture(base, uvB).rgb, b = mix(texture(lejosT, lejosUV(en)).rgb, b0, enM).toVar(), m = g(media), c = g(cerca), wm = peso(media, en).mul(m.a).toVar(), wc = peso(cerca, en).mul(c.a).toVar();
    // el contraste local que marca milpas, calles y barrancas
    const paso = max(pm.mul(1.6), f(14)), lu = (d: N) => { const q = en2.add(d.mul(paso)); return dot(mix(mix(b, texture(media.tex, media.uv(q)).level(0).rgb, wm), texture(cerca.tex, cerca.uv(q)).level(0).rgb, wc), LUMA); };
    const lN = lu(vec2(0, 1)), lS = lu(vec2(0, -1)), lE = lu(vec2(1, 0)), lO = lu(vec2(-1, 0));
    const mezcla = mix(mix(b, m.rgb, wm), c.rgb, wc).toVar(), l0 = dot(mezcla, LUMA), nit = clamp(l0.sub(lN.add(lS).add(lE).add(lO).mul(.25)).div(l0.add(.03)).mul(.8), f(-.2), f(.28)).mul(max(wm, wc)).mul(smoothstep(f(9000), f(40000), camDist).oneMinus());
    const rawSat = clamp(mezcla.mul(nit.add(1)).mul(vec3(1.08, 1.03, .98)), vec3(0), vec3(1)).toVar();
    return { rawSat, satAlbedo: mix(rawSat, vec3(dot(rawSat, LUMA)), f(.06)).toVar(), satGradX: clamp(lE.sub(lO), f(-.2), f(.2)), satGradZ: clamp(lS.sub(lN), f(-.2), f(.2)), reference: b, footprint: pm, inBaseColor: f(1), wMid: f(1), lumaWeights: LUMA };
  }
  const agua = (xz: N) => { const uv = rel.uvMapa(marco.en(xz)), c = texture(u.uCapas.value, uv).b.mul(rel.enMapa(uv)); return { water: max(smoothstep(f(.42), f(.62), c), texture(lejosT, lejosUV(marco.en(xz))).a.oneMinus().mul(2).mul(rel.enMapa(uv).oneMinus())), bank: f(20), bridge: f(0), lamps: f(0), weight: f(1) }; };

  // lejos del Valle: metros a la orilla del mar (negativo es agua), con la costa quebrada para que no se vean los cuadros
  const orilla = (en: N) => texture(vT, rel.uvV(en)).a.mul(255).sub(128).mul(40).add(vnoise2TSL(en.mul(.004)).sub(.5).mul(260)).add(vnoise2TSL(en.mul(.017)).sub(.5).mul(70));
  const mar = (en: N, pm: N) => { const w = rel.enV(en), a = smoothstep(pm.mul(-.5).sub(12), pm.mul(.5).add(12), orilla(en)).oneMinus(); return mix(texture(lejosT, lejosUV(en)).a.oneMinus().mul(2), a, w); };
  /** la foto de la NASA (460 m por punto) con grano a la medida: monte, arroyos y playa */
  const fueraDe = (en: N, pm: N) => { const tv = texture(vT, rel.uvV(en)).toVar(), n = texture(rel.hN, rel.uvV(en)).xy.mul(2).sub(1), inc = clamp(length(n).mul(2.2), f(0), f(1)), me = smoothstep(f(60), f(260), pm).oneMinus().toVar(), g2 = vnoise2TSL(en.mul(.013).add(9)).toVar(), g3 = vnoise2TSL(en.mul(.041).add(4)).toVar(), sd = orilla(en).toVar();
    const gr = vnoise2TSL(en.mul(.0045)).sub(.5).mul(.55).add(g2.sub(.5).mul(.55)).add(g3.sub(.5).mul(.45).mul(smoothstep(f(10), f(40), pm).oneMinus())).add(vnoise2TSL(en.mul(.11).add(2)).sub(.5).mul(.5).mul(smoothstep(f(3), f(14), pm).oneMinus()));
    const t = tv.rgb.mul(gr.mul(me).mul(inc.mul(.5).add(.55)).add(1)).toVar(); t.assign(mix(t, t.mul(vec3(.72, .78, .60)), me.mul(smoothstep(f(.50), f(.72), g2.mul(.6).add(g3.mul(.5)))).mul(.6))); t.assign(mix(t, vec3(.36, .29, .18), smoothstep(f(15), f(70), abs(sd.sub(25))).oneMinus().mul(.8).mul(smoothstep(f(60), f(400), pm).oneMinus())));
    return mix(texture(lejosT, lejosUV(en)).rgb, mix(t, vec3(.004, .016, .032).add(vec3(.004, .030, .030).mul(smoothstep(f(-900), f(0), tv.a.mul(255).sub(128).mul(40)))), smoothstep(pm.mul(-.5).sub(12), pm.mul(.5).add(12), sd).oneMinus()), rel.enV(en)); };
  const fotoMx = (xz: N, _d: N) => { const en = marco.en(xz).toVar(), dx = dFdx(en).toVar(), dy = dFdy(en).toVar(), pm = max(length(dx), length(dy)).toVar(), b = fueraDe(en, pm).toVar(), rawSat = clamp(b.mul(vec3(1.08, 1.03, .98)), vec3(0), vec3(1)).toVar(); return { rawSat, satAlbedo: mix(rawSat, vec3(dot(rawSat, LUMA)), f(.06)).toVar(), satGradX: f(0), satGradZ: f(0), reference: b, footprint: pm, inBaseColor: f(1), wMid: f(1), lumaWeights: LUMA }; };
  const aguaMx = (xz: N) => { const en = marco.en(xz).toVar(), pm = max(length(dFdx(en)), length(dFdy(en))); return { water: mar(en, pm), bank: mix(f(4000), max(orilla(en).negate(), f(2)), rel.enV(en)), bridge: f(0), lamps: f(0), weight: f(1) }; };
  const ru = vnoise2TSL, linea = (x: N, w: N, px: N) => smoothstep(w, w.add(px), abs(x)).oneMinus().mul(min(f(1), w.mul(2.2).div(px.add(.001))));
  const pistas = rel.pistas as any[];
  // calles, plataformas y pistas como son de verdad. Regresa color y qué tan plano queda
  const hazPiso = (mx: boolean) => Fn(([xz, albedo, dist]: [N, N, N]) => {
    const en = marco.en(xz).toVar(), dx = dFdx(en).toVar(), dy = dFdy(en).toVar(), px = max(length(abs(dx).add(abs(dy))).mul(.7), f(.012)).toVar(), pm = max(abs(dx.x.mul(dy.y).sub(dx.y.mul(dy.x))).sqrt(), f(.012)).toVar(), cer = smoothstep(f(1.2), f(8), pm).oneMinus().toVar(), col = albedo.toVar(), plano = f(0).toVar();
    // grano fino: copas, pasto y tierra
    const g1 = ru(en.mul(.23)), g2 = ru(en.mul(.71).add(9)), g3 = ru(en.mul(2.3).add(3)), g4 = ru(en.mul(7)), suelto = g1.mul(.34).add(g2.mul(.27)).add(g3.mul(.22)).add(g4.mul(.17)); col.mulAssign(mix(f(1), suelto.mul(1.5).add(.27), cer.mul(.9)));
    // muy cerca: matas de pasto seco, piedritas y surcos
    { const c2 = smoothstep(f(.12), f(.7), pm).oneMinus().toVar(); If(c2.greaterThan(.01), () => { const mt = smoothstep(f(.52), f(.74), ru(en.mul(1.35).add(ru(en.mul(4.1)).mul(1.6)))), fi = ru(vec2(en.x.mul(9).add(en.y.mul(3)), en.y.mul(23))).mul(.6).add(ru(en.mul(31)).mul(.4)); col.mulAssign(mix(vec3(1), mix(vec3(1.12, 1.05, .88), vec3(.60, .72, .42), mt).mul(fi.mul(.9).add(.55)), c2.mul(.85))); }); }
    if (!mx) { const w = peso(calles, en), ca = texture(calles.tex, calles.uv(en)).grad(vec2(dx.x, dx.y.negate()).mul(calles.caja.z), vec2(dy.x, dy.y.negate()).mul(calles.caja.z)).r.mul(w), an = smoothstep(f(.10), f(.26), ca), mc = smoothstep(f(4), f(13), pm).oneMinus(); col.assign(mix(col, vec3(.105, .104, .102).mul(ru(en.mul(.9)).mul(.3).add(.85)), an.mul(mc).mul(.7))); }
    const asf = f(0).toVar(), campo = f(0).toVar(), pav = vec3(0).toVar();
    { const a = vec2(en.x.sub(uAeroC.x), uAeroC.y.sub(en.y)).div(uAeroC.z).toVar(), den = step(f(0), a.x).mul(step(f(0), a.y)).mul(step(a.x, f(1))).mul(step(a.y, f(1))).mul(uAeroC.w), t = aeroT.sample(clamp(a, vec2(0), vec2(1))).toVar(), sd = t.r.mul(255).sub(128).div(8).toVar();
      campo.assign(t.b.mul(den)); asf.assign(smoothstep(px.mul(-.7).sub(.2), px.mul(.7).add(.2), sd).mul(den));
      const conc = smoothstep(f(12.5), f(15), sd), jq = abs(fract(en.div(6)).sub(.5)).mul(6), c = mix(vec3(.155, .153, .148), vec3(.265, .258, .243), conc).mul(ru(en.mul(.07)).mul(.28).add(.86)).toVar(); c.mulAssign(f(1).sub(conc.mul(smoothstep(f(.12), f(.35), pm).oneMinus()).mul(.28).mul(smoothstep(f(2.90), f(2.96), max(jq.x, jq.y))))); c.mulAssign(mix(f(.5), ru(en.mul(3.1)), cer).mul(.14).add(.93)); const g = t.g.mul(21.25);
      c.mulAssign(mix(f(1), f(.7), smoothstep(f(1.5), f(4.5), g).oneMinus().mul(.5))); c.assign(mix(c, vec3(.60, .40, .03), smoothstep(f(.16), px.mul(.6).add(.16), g).oneMinus().mul(min(f(1), f(.5).div(pm))).mul(.9))); pav.assign(c); }
    if (mx) { const P = rel.uPlat as N, p = pistas[6], q = en.sub(vec2(p.e0, p.n0)).toVar(), L = f(p.L), s = q.x.mul(p.ue).add(q.y.mul(p.un)).toVar(), t = q.x.mul(p.un).sub(q.y.mul(p.ue)).toVar(), sg = P.z.sign(), ta = t.mul(sg).toVar(), t0 = min(abs(P.z), abs(P.w)), t1 = max(abs(P.z), abs(P.w)), tr = t0.sub(70), S = (a: N, b: N, x: N) => smoothstep(a, b, x);
      If(P.y.greaterThan(P.x).and(ta.greaterThan(-40)).and(ta.lessThan(t1.add(60))).and(s.greaterThan(-120)).and(s.lessThan(L.add(120))), () => { const paso = L.div(5), cs = paso.mul(.5).sub(abs(fract(s.div(paso)).sub(.5)).mul(paso)), cr = min(cs, min(abs(s), abs(L.sub(s)))), ro = linea(ta.sub(tr), f(11.5), px).mul(S(px.negate(), px, s)).mul(S(px.negate(), px, L.sub(s))).toVar(); ro.assign(max(ro, S(px.negate(), px, cr.sub(10)).oneMinus().mul(step(f(0), ta)).mul(step(ta, tr)).mul(step(f(-10), s)).mul(step(s, L.add(10)))));
        const en2 = S(P.x.sub(px), P.x.add(px), s).mul(S(P.y.sub(px), P.y.add(px), s).oneMinus()), pl = en2.mul(S(t0.sub(px), t0.add(px), ta)).mul(S(t1.sub(px), t1.add(px), ta).oneMinus()).toVar(); ro.assign(max(ro, en2.mul(step(abs(fract(s.sub(P.x).div(400)).sub(.5)).mul(400), f(11))).mul(step(tr, ta)).mul(step(ta, t0))));
        const jq = abs(fract(vec2(s, t).div(7.5)).sub(.5)).mul(7.5), jt = S(f(.12), f(.35), pm).oneMinus().mul(S(f(3.64), f(3.70), max(jq.x, jq.y))), cc = mix(vec3(.150, .148, .143), vec3(.285, .278, .262).mul(f(1).sub(jt.mul(.28))), pl).mul(ru(en.mul(.07)).mul(.28).add(.86)).mul(mix(f(.5), ru(en.mul(3.1)), cer).mul(.14).add(.93)).toVar(); cc.assign(mix(cc, vec3(.60, .40, .03), pl.oneMinus().mul(linea(ta.sub(tr), f(.15), px)).mul(min(f(1), f(.5).div(pm))).mul(.9))); const v = max(ro, pl); pav.assign(mix(pav, cc, v)); asf.assign(max(asf, v)); campo.assign(max(campo, step(f(-20), s).mul(step(s, L.add(20))).mul(step(ta, t0)).mul(.6))); }); }
    pistas.forEach((p, k) => { if (!!p.mx !== mx) return; const q = en.sub(vec2(p.e0, p.n0)).toVar(), s = q.x.mul(p.ue).add(q.y.mul(p.un)).toVar(), t = q.x.mul(p.un).sub(q.y.mul(p.ue)).toVar(), W = f(p.W);
      If(abs(t).lessThan(W.add(40)).and(s.greaterThan(-80)).and(s.lessThan(f(p.L).add(80))), () => {
        const s2 = min(s, f(p.L).sub(s)).toVar(), at = abs(t).toVar(); campo.assign(max(campo, smoothstep(W.add(12), W.add(39), abs(t)).oneMinus().mul(smoothstep(f(-79), f(-25), min(s, f(p.L).sub(s)))).mul(.85))); const cuerpo = linea(t, W.add(7.5), px).mul(smoothstep(px.negate().sub(60), f(-58), s2)).toVar();
        const gr = ru(en.mul(.05)).mul(.22).add(.80).add(ru(vec2(s.mul(.02), t.mul(.9))).mul(.12)), c = vec3(.082, .082, .086).mul(gr).mul(mix(f(.5), ru(en.mul(5)), cer).mul(.2).add(.9)).toVar();
        c.assign(mix(c, vec3(.150, .147, .140).mul(gr), smoothstep(W.sub(.2), W.add(.4), at))); c.mulAssign(f(1).sub(smoothstep(f(.05), f(.2), abs(fract(t.div(7.5).add(.5)).sub(.5)).mul(7.5)).oneMinus().mul(cer).mul(.12).mul(step(at, W))));
        c.mulAssign(f(1).sub(smoothstep(f(.70), f(.78), ru(vec2(s.mul(.011), floor(t.div(7.5)).mul(3.7).add(k)))).mul(.16).mul(step(at, W))));
        const hz = s2.sub(420).div(230), hu = exp(hz.mul(hz).negate()); c.assign(mix(c, vec3(.022), hu.mul(linea(at.sub(3.2), f(1.6), f(3.4)).mul(.62).add(linea(t, f(11), f(9)).mul(.35))).mul(ru(vec2(t.mul(2), s.mul(.01))).mul(.5).add(.7))));
        const bl = linea(at.sub(W.sub(1.2)), f(.45), px).mul(step(f(-1), s2)).toVar(); bl.assign(max(bl, linea(t, f(.45), px).mul(step(fract(s.div(60)), f(.6))).mul(smoothstep(f(110), f(112), s2))));
        bl.assign(max(bl, step(f(6), s2).mul(step(s2, f(51))).mul(step(f(1.8), at)).mul(step(at, W.sub(2.6))).mul(smoothstep(px.mul(.3).add(.5), f(.5).sub(px.mul(.3)), abs(fract(at.sub(1.8).div(3.6)).mul(2).sub(.5))))));
        bl.assign(max(bl, step(f(300), s2).mul(step(s2, f(345))).mul(smoothstep(f(3.6), px.add(3.6), abs(at.sub(9.2))).oneMinus())));
        for (const [zs, zn] of [[150, 3], [450, 2], [600, 2], [750, 1]] as const) bl.assign(max(bl, step(f(zs), s2).mul(step(s2, f(zs + 22.5))).mul(step(f(5), at)).mul(step(at, f(5 + zn * 3.3))).mul(step(fract(at.sub(5).div(3.3)), f(.55)))));
        // números de la pista: la misma plana de letras del simulador de antes
        { const fin = step(f(p.L).mul(.5), s), nu = vec2(mix(t, t.negate(), fin).div(22).add(.5), s2.sub(60).div(26)).toVar(), y = fin.add(k * 2); const w = step(f(0), nu.x).mul(step(nu.x, f(1))).mul(step(f(0), nu.y)).mul(step(nu.y, f(1))); bl.assign(max(bl, numT.sample(vec2(clamp(nu.x, f(0), f(1)), f(1).sub(y.add(f(1).sub(clamp(nu.y, f(.004), f(.996)))).div(16)))).r.mul(w))); }
        c.assign(mix(c, vec3(.62, .62, .60).mul(ru(en.mul(vec2(1.3, 1.3))).mul(.2).add(.85)), bl.mul(.92))); pav.assign(mix(pav, c, cuerpo)); asf.assign(max(asf, cuerpo)); }); });
    const pasto = mix(vec3(.135, .120, .058), vec3(.085, .105, .036), ru(en.mul(.013))).mul(mix(f(.5), ru(en.mul(1.7)).mul(.6).add(ru(en.mul(8.3)).mul(.4)), cer).mul(1.1).add(.45)); col.assign(mix(col, pasto, campo.mul(asf.oneMinus()).mul(cer.mul(.55).add(.25)))); col.assign(mix(col, pav, asf)); plano.assign(asf);
    return vec4(col, plano);
  });
  // alumbrado público: la red de calles real y manchas de luz a lo lejos
  const noche = Fn(([xz, _pm, luma]: [N, N, N]) => { const en = marco.en(xz).toVar(), uv = rel.uvMapa(en), urb = texture(u.uCapas.value, uv).r.mul(rel.enMapa(uv)), w = peso(calles, en), dx = dFdx(en), dy = dFdy(en), pm = max(length(dx), length(dy)).toVar(), ca = texture(calles.tex, calles.uv(en)).r;
    const ba = ru(en.mul(.0009)), tono = mix(vec3(1, .50, .17), vec3(1, .80, .56), smoothstep(f(.42), f(.58), ru(en.mul(.0006).add(70)))), ce = f(34).mul(floor(max(pm.div(5).log2(), f(0))).exp2()), id = floor(en.div(ce)), h = fract(id.x.mul(.1031).add(id.y.mul(.1132)).mul(43.7)), h2 = fract(id.x.mul(.713).add(id.y.mul(.317)).mul(17.3)), pu = smoothstep(f(.02), f(.34), length(fract(en.div(ce)).sub(.5).sub(vec2(h, h2).sub(.5).mul(.55)))).oneMinus();
    const lejosL = urb.mul(ba.mul(.5).add(.16)), br = mix(lejosL.mul(pu.mul(1.9).add(.35)), ca.pow(1.35).mul(.62), w); return tono.mul(br).mul(ba.mul(.7).add(.55)).mul(uNoche).mul(.5); });
  const posicion = (al: N) => (uCam: N) => createTerrainPositionNode(uCam, ((xz: N) => { const en = marco.en(xz); return vec4(al(en), 0, 0, 1); }) as any);
  const haz = (mx: boolean) => createTerrainMaterial({ uniforms: uni as any, samplers: (mx ? rel.samplersMx : rel.samplers) as any, cabina: { foto: mx ? fotoMx : foto, agua: mx ? aguaMx : agua, piso: hazPiso(mx), noche: mx ? () => vec3(0) : noche, posicion: posicion(mx ? rel.alturaFina : rel.alturaValle), faro: (_d: N) => { const l = positionWorld.sub(uFaroP), d = length(l); return vec3(1.25, 1.2, 1.05).mul(smoothstep(f(.90), f(.992), dot(l.div(d), uFaroD)).mul(2.6).div(d.mul(d).div(4900).add(1)).add(exp(d.div(-14)).mul(.10))).mul(uNoche).mul(uFaro); } }, sampleHarbor: ((s: N) => s) as any, sampleCityShadow: (() => f(1)) as any, applyAerialPerspective: o.aire, sampleCloudShadow: o.sombraNubes, sampleCloudReflection: o.reflejoNubes });
  const malla = new THREE.Mesh(createClipmapGeometry(), haz(false)); malla.frustumCulled = false; malla.name = 'suelo';
  // el suelo de México va aparte, con menos imágenes: se arma la primera vez que sales del Valle
  let mallaMx: THREE.Mesh | null = null; const pideMx = () => { if (!mallaMx) { mallaMx = new THREE.Mesh(malla.geometry, haz(true)); mallaMx.frustumCulled = false; mallaMx.name = 'suelo-mx'; mallaMx.visible = false; malla.parent!.add(mallaMx); } return mallaMx; };
  let ae: any = null;
  return { malla, get mallaMx() { return mallaMx; }, pideMx, uni, rel, uNoche, uFaro, uFaroP, uFaroD, cerca, media, calles, base, aeroT, uAeroC,
    mueve(C: any, dirX: number, dirZ: number, t: number) { const x = C.e - marco.o.value.x, z = marco.o.value.y - C.n; uni.uCamXZ.value.set(x + dirX * 500, z + dirZ * 500); const ade = Math.min(C.agl * .9, 5000), e = C.e + dirX * ade, n = C.n - dirZ * ade; cerca.mueve(e, n, t); media.mueve(C.e, C.n, t); if (C.agl < 3500 || uNoche.value > .05) calles.mueve(e, n, t); midCaja(uni.uMidBounds.value, media, marco); mundo._aero(C); if (u.uAero.value !== ae) { ae = u.uAero.value; aeroT.value = ae; } uAeroC.value.copy(u.uAeroC.value); rel.uVC.value.copy(u.uVC.value); const V = mundo.ven; if (V && V.v !== vv) { vv = V.v; for (const [t, d] of [[rel.hh, V.h], [rel.hN, V.no], [vT, V.f]] as any) { t.image.data = d; t.needsUpdate = true; } } rel.alDia(); const fu = mundo.fuera && u.uVC.value.z > 0 && (C.e < -196000 || C.e > 218000 || C.n > 116000 || C.n < -205000) ? 1 : 0; rel.uFue.value = fu; if (fu) pideMx(); if (mallaMx) mallaMx.visible = !!fu; malla.visible = !fu; },
    get faltan() { return cerca.faltan + media.faltan; } };
}
