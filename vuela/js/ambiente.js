// Cielo, sol a la hora de verdad, nubes y fumarola del Popo.
import * as T from '../lib187/three.module.min.js';
import { GLSL_AIRE, aLocal, LAT0, RAD } from './mundo.js';
import { mapa } from './losas.js';
const lin = (h) => { const c = new T.Color(h); return [c.r, c.g, c.b]; };
// altura del sol, luz directa, luz del cielo, cenit, horizonte, tono cálido, noche, exposición
const P = [
  [-14, '#5a6c9a', .05, '#2a3a63', .30, '#070a16', '#1b1c2c', '#3a2a26', 1, 1.25],
  [-6, '#b77a72', .10, '#46527f', .55, '#111b38', '#3a3c56', '#8a4a3c', .92, 1.15],
  [-1.5, '#ff8a4a', .55, '#6f6f94', .75, '#223c74', '#8d7f93', '#e87a3c', .60, 1.0],
  [3, '#ff9d52', 2.3, '#8794bb', .85, '#2f5796', '#b9a9a6', '#ff9c50', .16, .92],
  [9, '#ffc487', 3.5, '#8fa8d2', .95, '#2f69b0', '#b7c4cf', '#ffc68a', 0, .86],
  [22, '#ffe6c4', 3.6, '#98b7e2', 1.0, '#2a6bbb', '#aecbe2', '#f3e3cd', 0, .80],
  [60, '#fff4e4', 3.7, '#a2c0e8', .95, '#2467bd', '#a6c9e6', '#c9dcea', 0, .64],
];
export function sol(hora) { const dec = -23.4 * RAD, H = (hora - 12.57) * 15 * RAD, la = LAT0 * RAD; const se = Math.sin(la) * Math.sin(dec) + Math.cos(la) * Math.cos(dec) * Math.cos(H), el = Math.asin(se), az = Math.atan2(-Math.sin(H) * Math.cos(dec), Math.sin(dec) * Math.cos(la) - Math.cos(dec) * Math.cos(H) * Math.sin(la)); return { el, az, d: new T.Vector3(Math.sin(az) * Math.cos(el), se, -Math.cos(az) * Math.cos(el)) }; }
export function pinta(u, hora) {
  const s = sol(hora), g = s.el / RAD; let i = 0; while (i < P.length - 2 && P[i + 1][0] < g) i++; const a = P[i], b = P[i + 1], f = Math.min(1, Math.max(0, (g - a[0]) / (b[0] - a[0])));
  const m = (k, q) => { const x = lin(a[k]), y = lin(b[k]), w = q ? a[q] + (b[q] - a[q]) * f : 1; return x.map((v, j) => (v + (y[j] - v) * f) * w); };
  u.uSol.value.copy(s.d); if (s.d.y < .035) u.uSol.value.y = .035, u.uSol.value.normalize();
  u.uCSol.value.setRGB(...m(1, 2)); u.uCAmb.value.setRGB(...m(3, 4)); u.uCen.value.setRGB(...m(5)); u.uHor.value.setRGB(...m(6)); u.uTibio.value.setRGB(...m(7)); u.uNoche.value = a[8] + (b[8] - a[8]) * f;
  return { exp: a[9] + (b[9] - a[9]) * f, el: g, real: s.d };
}
export class Cielo {
  constructor(escena, u) { this.real = { value: new T.Vector3() }; this.t = { value: 0 };
    const m = new T.ShaderMaterial({ side: T.BackSide, depthTest: false, depthWrite: false, uniforms: { ...u, uReal: this.real, uT: this.t }, vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix*mat4(mat3(viewMatrix))*vec4(position*1000.0,1.0); }',
      fragmentShader: `precision highp float; varying vec3 d; uniform vec3 uReal; uniform float uT; ${GLSL_AIRE}
      float h2(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x);} float ru(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);} float fb(vec2 p){ return ru(p)*.5+ru(p*2.03+7.)*.27+ru(p*4.1+3.)*.15+ru(p*8.3)*.08; }
      void main(){ vec3 v = normalize(d); vec3 c = cielo(v);
        if(v.y > .015){ vec2 q = v.xz/(v.y+.08)*1.15 + vec2(uT*.0012,0.); float w = fb(q*vec2(1.0,2.6)+fb(q*.7)*1.8); float ci = smoothstep(.50,.86,w)*smoothstep(.02,.16,v.y)*.55; float s = pow(max(dot(v,uSol),0.),6.); vec3 cn = uCAmb*.72 + uCSol*(.085+.20*s); c = mix(c, cn, ci*(1.-uNoche*.7)); }
        float s = dot(v, uReal); c += uCSol*(smoothstep(.99994,.99998,s)*14. + pow(max(s,0.),1800.)*1.6)*step(-.012,v.y);
        if(uNoche > .3 && v.y > 0.){ vec3 e = floor(v*430.); float r = h2(e.xy+e.z*17.1); c += vec3(.8,.87,1.)*step(.9975,r)*(r-.9975)*260.*smoothstep(.3,1.,uNoche)*smoothstep(.02,.25,v.y); }
        gl_FragColor = vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
    this.m = new T.Mesh(new T.SphereGeometry(1, 48, 32), m); this.m.frustumCulled = false; this.m.renderOrder = -10; escena.add(this.m); }
}
const az = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
// Nubes con volumen: cada una es un cúmulo calculado de antemano con luz desde seis lados.
// Al pintarla se mezclan esos seis según dónde esté el sol, así la panza queda gris y el borde brilla.
export class Nubes {
  constructor(escena, u, mundo) { const r = az(77), L = []; const popo = aLocal(19.0225, -98.6278); this.popo = popo; this.u = u;
    // [este, norte, base, medio ancho, dibujo, espejo, opacidad]. La fumarola se va al noreste con el viento de diciembre
    for (let i = 0; i < 40; i++) { const f = i / 40, d = 120 + f * f * 15500, w = 190 + 1500 * f ** .8; L.push([popo.e + d * .93 + (r() - .5) * 700 * f, popo.n + d * .36 + (r() - .5) * 900 * f, 5390 + 620 * (1 - Math.exp(-f * 7)) + (r() - .5) * 260 * f - w * .45, w, 6 + (i % 2), r() > .5 ? 1 : 0, .60 * (1 - f) ** 1.1 + .05]); }
    const cum = [[19.18, -98.70, 6, 4650], [19.32, -98.74, 5, 4500], [19.13, -99.80, 7, 4900], [19.05, -99.32, 9, 4150], [18.98, -99.06, 8, 4000], [19.62, -98.78, 6, 4300], [19.72, -99.45, 6, 4250], [18.98, -98.42, 6, 4350], [19.24, -98.00, 6, 4750], [18.72, -99.5, 8, 3800], [19.5, -98.42, 6, 4300], [19.30, -99.42, 7, 4300], [19.58, -99.20, 5, 4250], [18.80, -98.85, 7, 3950], [19.42, -98.90, 4, 4350], [19.34, -99.22, 3, 4300]];
    for (const [la, lo, n, alt] of cum) for (let j = 0; j < n; j++) { const c = aLocal(la + (r() - .5) * .16, lo + (r() - .5) * .2), W = 620 + r() ** 2 * 1500, m = 2 + Math.floor(r() * 3 + W / 900); for (let k = 0; k < m; k++) { const w = W * (k ? .45 + .5 * r() : 1); L.push([c.e + (k ? (r() - .5) * 2.2 * W : 0), c.n + (k ? (r() - .5) * 1.6 * W : 0), alt + (r() - .5) * 60, w, Math.floor(r() * 8) % 8, r() > .5 ? 1 : 0, w < 420 ? .7 : .97]); } }
    this.L = L; const n = L.length; this.a = new Float32Array(n * 4); this.b = new Float32Array(n * 3); const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.ga = new T.InstancedBufferAttribute(this.a, 4); this.gb = new T.InstancedBufferAttribute(this.b, 3); g.setAttribute('A', this.ga); g.setAttribute('B', this.gb); g.instanceCount = n; this.ix = L.map((_, i) => i);
    const tx = (f) => { const t = new T.Texture(); t.flipY = true; t.anisotropy = 4; mapa(`datos/nubes-${f}.webp`).then((b) => { const c = document.createElement('canvas'); c.width = b.width; c.height = b.height; c.getContext('2d').drawImage(b, 0, 0); t.image = c; t.needsUpdate = true; if (++this.van === 3) this.m.visible = true; }).catch(() => {}); return { value: t }; }; this.van = 0;
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...u, uNA: tx('a'), uNB: tx('b'), uNO: tx('o') }, vertexShader: `attribute vec4 A; attribute vec3 B; uniform vec3 uSol; varying vec2 vU; varying vec3 rel, vS; varying float vO, vH, vD; void main(){ vec3 c=vec3(A.x,A.y+A.w*.50,A.z), f=-normalize(c), r=normalize(cross(vec3(0.,1.,0.),f)+vec3(1e-4,0.,0.)), up=cross(f,r); float es=B.y>.5?-1.:1.; rel=c+(r*position.x*1.25+up*position.y)*A.w; vec2 q=vec2(position.x*es,position.y)*.5+.5; vU=(vec2(mod(B.x,4.),1.-floor(B.x/4.))+q*.992+.004)/vec2(4.,2.); vS=vec3(dot(uSol,r)*es,dot(uSol,up),dot(uSol,f)); vO=B.z; vH=position.y; vD=length(c)-A.w*.35; gl_Position=projectionMatrix*mat4(mat3(viewMatrix))*vec4(rel,1.); }`,
      fragmentShader: `precision highp float; uniform sampler2D uNA, uNB, uNO; varying vec2 vU; varying vec3 rel, vS; varying float vO, vH, vD; ${GLSL_AIRE}
      void main(){ float a=texture2D(uNO,vU).r; a=smoothstep(.02,.96,a)*vO*smoothstep(60.,1100.,vD); if(a<.004) discard; vec3 p=texture2D(uNA,vU).rgb, q=texture2D(uNB,vU).rgb; vec3 w=vS*vS; float dist=length(rel); vec3 dir=rel/dist;
        float l=w.x*(vS.x>0.?p.r:q.r)+w.y*(vS.y>0.?p.g:q.g)+w.z*(vS.z>0.?p.b:q.b); float ha=max(dot(dir,uSol),0.), plata=(.55*pow(ha,6.)+1.6*pow(ha,40.))*(1.-smoothstep(.25,.95,a));
        float baja=smoothstep(.10,.02,uSol.y); vec3 c=uCSol*(l*l*.42+l*.16+plata*.45)+uCAmb*(.34+.50*p.g+.16*q.g)+uHor*.10; c=bruma(c,dir,dist*.8,uCamAlt+rel.y); gl_FragColor=vec4(c,a*exp(-dist/190000.));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
    this.m = new T.Mesh(g, m); this.m.frustumCulled = false; this.m.renderOrder = 5; this.m.visible = false; escena.add(this.m); this.k = 0;
    // mapa de sombras que las nubes dejan en el suelo
    const N = 1024, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, N, N); for (const o of L) { const R = o[3] / 200000 * N * .95, X = (o[0] / 200000 + .5) * N, Y = (.5 - o[1] / 200000) * N, gr = x.createRadialGradient(X, Y, R * .15, X, Y, R); gr.addColorStop(0, `rgba(255,255,255,${.8 * o[6]})`); gr.addColorStop(.6, `rgba(255,255,255,${.45 * o[6]})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(X - R, Y - R, 2 * R, 2 * R); } const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.ClampToEdgeWrapping; u.uSN.value = t; }
  mueve(c) { const L = this.L; if (this.k++ % 20 === 0) { const d = L.map((o) => (o[0] - c.e) ** 2 + (o[1] - c.n) ** 2 + (o[2] - c.u) ** 2); this.ix.sort((a, b) => d[b] - d[a]); }
    let j = 0; for (const i of this.ix) { if (this.poca && i % 2 || this.solo && i >= 40 || this.cubre != null && i >= 40 && i * 37 % 100 >= this.cubre * 100) continue; const o = L[i], x = o[0] - c.e, z = -(o[1] - c.n), d2 = x * x + z * z; this.a[j * 4] = x; this.a[j * 4 + 1] = o[2] - c.u - d2 * 7.8e-8; this.a[j * 4 + 2] = z; this.a[j * 4 + 3] = o[3]; this.b[j * 3] = o[4]; this.b[j * 3 + 1] = o[5]; this.b[j * 3 + 2] = o[6]; j++; } this.m.geometry.instanceCount = j; this.ga.needsUpdate = this.gb.needsUpdate = true; }
}
