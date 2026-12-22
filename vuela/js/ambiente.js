// Cielo, sol a la hora de verdad, nubes, fumarola del Popo y edificios.
import * as T from '../lib/three.module.min.js';
import { GLSL_ALTURA, GLSL_AIRE, aLocal, LAT0, LON0, RAD, KX, KY } from './mundo.js';
const lin = (h) => { const c = new T.Color(h); return [c.r, c.g, c.b]; };
// altura del sol, luz directa, luz del cielo, cenit, horizonte, tono cálido, noche, exposición
const P = [
  [-14, '#5a6c9a', .05, '#2a3a63', .30, '#050a1c', '#141d3c', '#2a2140', 1, 1.25],
  [-6, '#b77a72', .10, '#46527f', .55, '#0f1c42', '#3b3f66', '#8a4a3c', .92, 1.15],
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
export class Nubes {
  constructor(escena, u, mundo) { const r = az(77), L = []; const popo = aLocal(19.0225, -98.6278); this.popo = popo;
    // fumarola: el viento de diciembre la lleva al noreste
    for (let i = 0; i < 46; i++) { const f = i / 46, d = 90 + f * f * 15500; L.push([popo.e + d * .93 + (r() - .5) * 700 * f, popo.n + d * .36 + (r() - .5) * 900 * f, 5390 + 620 * (1 - Math.exp(-f * 7)) + (r() - .5) * 260 * f, 150 + 1500 * f ** .8, r() * 99, .62 * (1 - f) ** 1.1 + .05, .6]); }
    const cum = [[19.18, -98.66, 9, 4700], [19.30, -98.72, 7, 4500], [19.11, -99.76, 10, 4900], [19.06, -99.30, 14, 3950], [19.0, -99.05, 12, 3800], [19.60, -98.80, 9, 4100], [19.70, -99.45, 9, 4000], [18.98, -98.45, 8, 4200], [19.24, -98.03, 9, 4700], [18.75, -99.5, 12, 3500], [19.5, -98.45, 9, 4000]];
    for (const [la, lo, n, alt] of cum) for (let j = 0; j < n; j++) { const c = aLocal(la + (r() - .5) * .13, lo + (r() - .5) * .17), W = 500 + r() * 900; for (let k = 0; k < 7; k++) { const x = (r() - .5) * 2, y = (r() - .5) * 2, bo = 1 - .62 * (x * x + y * y) / 2, h = r() * bo; L.push([c.e + x * W, c.n + y * W * .7, alt + h * W * .62, W * (.34 + .42 * bo * (.6 + .4 * r())), r() * 99, .88, h]); } }
    this.L = L; const n = L.length; this.a = new Float32Array(n * 4); this.b = new Float32Array(n * 3); const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.ga = new T.InstancedBufferAttribute(this.a, 4); this.gb = new T.InstancedBufferAttribute(this.b, 3); g.setAttribute('A', this.ga); g.setAttribute('B', this.gb); g.instanceCount = n; this.ix = L.map((_, i) => i);
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...u }, vertexShader: `attribute vec4 A; attribute vec3 B; varying vec2 q; varying vec3 rel; varying vec3 sb; varying float alt; void main(){ q=position.xy; sb=B; alt=A.y; vec4 v = mat4(mat3(viewMatrix))*vec4(A.xyz,1.); rel=A.xyz; alt=A.y; v.xy += position.xy*A.w*vec2(1.25,.92); gl_Position=projectionMatrix*v; }`,
      fragmentShader: `precision highp float; varying vec2 q; varying vec3 rel; varying vec3 sb; varying float alt; ${GLSL_AIRE}
      float h2(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x);} float ru(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
      void main(){ vec2 p=q*2.2+sb.x*7.; float n=ru(p)*.5+ru(p*2.1)*.28+ru(p*4.3)*.15+ru(p*8.7)*.08; float r=length(q)*1.0+(n-.5)*.95; float a=smoothstep(.92,.30,r)*sb.y; if(a<.004) discard;
        float dist=length(rel); a*=smoothstep(150.,900.,dist);
        vec3 no=normalize(vec3(q*vec2(1.,1.)+(n-.5)*.9,.65)); vec3 S=(viewMatrix*vec4(uSol,0.)).xyz; float l=clamp(dot(no,S)*.62+.42,0.,1.); float arr=smoothstep(-.25,1.05,q.y*.42+sb.z+(n-.5)*.5); float ha=max(dot(rel/dist,uSol),0.);
        vec3 c=uCAmb*(.62+.44*arr)+uCSol*(.235*l*l*(.35+.65*arr)+.035+.05*arr+(.10*pow(ha,3.)+.30*pow(ha,14.))*(1.-.75*smoothstep(.1,.9,a))); c=bruma(c,rel/dist,dist,uCamAlt+rel.y); gl_FragColor=vec4(c,a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
    this.m = new T.Mesh(g, m); this.m.frustumCulled = false; this.m.renderOrder = 5; escena.add(this.m); this.k = 0; }
  mueve(c, dir) { const L = this.L; if (this.k++ % 20 === 0) { const d = L.map((o) => (o[0] - c.e) ** 2 + (o[1] - c.n) ** 2 + (o[2] - c.u) ** 2); this.ix.sort((a, b) => d[b] - d[a]); }
    let j = 0; for (const i of this.ix) { if (this.poca && i % 2) continue; const o = L[i], x = o[0] - c.e, z = -(o[1] - c.n), d2 = x * x + z * z; this.a[j * 4] = x; this.a[j * 4 + 1] = o[2] - c.u - d2 * 7.8e-8; this.a[j * 4 + 2] = z; this.a[j * 4 + 3] = o[3]; this.b[j * 3] = o[4]; this.b[j * 3 + 1] = o[5]; this.b[j * 3 + 2] = o[6]; j++; } this.m.geometry.instanceCount = j; this.ga.needsUpdate = this.gb.needsUpdate = true; }
}
// ---------- edificios: cajas que la tarjeta gráfica planta sobre las mismas manzanas que pinta el suelo
const GE = /* glsl */`precision highp float; ${GLSL_ALTURA}
uniform sampler2D uCiudad; uniform vec2 uCamEN; uniform float uCamAlt; varying vec3 vN, vRel, vC; varying vec2 vW; varying float vS, vAl;
const vec2 KG = vec2(${(1 / KX).toExponential(8)}, ${(1 / KY).toExponential(8)});
float h2(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x);}
float libre(vec2 en){ for(int k=0;k<uNP;k++){ vec4 a=uPista[k],b=uPista2[k]; vec2 q=en-a.xy; float s=dot(q,a.zw),t=abs(dot(q,vec2(a.w,-a.z))); if(s>-1100.&&s<b.x+1100.&&t<460.) return 0.; } return 1.; }`;
const FE = /* glsl */`precision highp float; varying vec3 vN, vRel, vC; varying vec2 vW; varying float vS, vAl; ${GLSL_AIRE}
float h2(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x);}
void main(){ vec3 n=normalize(vN); float dist=length(vRel); vec3 c=vC; vec3 lu=vec3(0.); if(n.y<.5){ vec2 g=vec2(vW.x/3.4,vW.y/3.3), f=fract(g), px=fwidth(g); float v=(smoothstep(.12,.12+px.x,f.x)-smoothstep(.86-px.x,.86,f.x))*(smoothstep(.28,.28+px.y,f.y)-smoothstep(.84-px.y,.84,f.y)); float ok=1.-smoothstep(.35,.9,max(px.x,px.y)); v=mix(.42,v,ok); c=mix(c,vec3(.075,.10,.13)+cielo(reflect(vRel/dist,n))*.30,v*.8); float es=exp2(ceil(log2(max(max(px.x,px.y)*1.6,1.)))); float e=step(.60,h2(floor(g/es)+vS*91.)); lu=vec3(1.,.72,.40)*mix(1.,v,ok)*e*uNoche*1.25; }
 float nl=max(dot(n,uSol),0.); vec3 o=c*(uCSol*nl+uCAmb*(.45+.35*n.y+.2*smoothstep(0.,14.,vW.y)))+lu; o=bruma(o,vRel/dist,dist,vAl); gl_FragColor=vec4(o,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
// casillas ordenadas del centro hacia afuera: con menos instancias queda un disco más chico
function disco(I, N) { const L = []; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) L.push([i - N / 2, j - N / 2]); L.sort((a, b) => a[0] ** 2 + a[1] ** 2 - b[0] ** 2 - b[1] ** 2); L.forEach((p, k) => { I[k * 2] = p[0]; I[k * 2 + 1] = p[1]; }); }
export class Edificios {
  constructor(escena, u) { const c = new T.BoxGeometry(1, 1, 1); c.translate(0, .5, 0); const N = 96; this.paso = 47; this.R = N / 2 * 47;
    const base = () => { const g = new T.InstancedBufferGeometry(); g.index = c.index; g.attributes.position = c.attributes.position; g.attributes.normal = c.attributes.normal; return g; };
    const g = base(), I = new Float32Array(N * N * 2); disco(I, N); g.setAttribute('I', new T.InstancedBufferAttribute(I, 2)); g.instanceCount = N * N; this.ga = g; this.uR = { value: this.R };
    this.c0 = { value: new T.Vector2() };
    const VS1 = GE + `attribute vec2 I; uniform vec2 uC0; uniform float uR; void main(){ vec2 p0=(uC0+I)*${this.paso}.0; vec2 dc=floor(p0/2100.); float an=(h2(dc)-.5)*1.1; mat2 m=mat2(cos(an),-sin(an),sin(an),cos(an)); vec2 q=m*p0, cel=vec2(96.,58.), id=floor(q/cel); vec2 r=vec2(h2(uC0+I+3.),h2(uC0+I+8.));
      vec2 lo=floor(r*vec2(4.,2.)); vec2 qc=(id+vec2(.5))*cel+(lo-vec2(1.5,.5))*vec2(20.,22.); vec2 en=transpose(m)*qc; float s=h2(id*3.1+lo); float mz=h2(id);
      vec2 uv=vec2((en.x*KG.x+1.4)/3., (.6-en.y*KG.y)/2.); float ur=texture2D(uCiudad,uv).r; float al=5.5+floor(s*s*3.)*3.2+(s>.972?14.*h2(id+1.7)+4.:0.); float vive=step(.35,ur)*step(mz,.945)*libre(en)*step(h2(id*7.+lo),.35+.75*ur); float dd=length(en-uCamEN)/uR; vive*=1.-smoothstep(.78,.98,dd);
      vec3 pos=position*vec3(13.+6.*h2(lo+id),max(al*vive,.01),12.+7.*s); pos.xz*=step(.01,vive); vec3 w=vec3(cos(an)*pos.x-sin(an)*-pos.z, pos.y, 0.); vec2 off=transpose(m)*vec2(pos.x,-pos.z); vec2 P=en+off; float h=altura(en)-1.5; vec2 d2=P-uCamEN; vRel=vec3(d2.x,h+pos.y-uCamAlt-dot(d2,d2)*7.85e-8,-d2.y); vAl=h+pos.y; vec2 nn=transpose(m)*vec2(normal.x,-normal.z); vN=vec3(nn.x,normal.y,-nn.y); vW=vec2(abs(normal.x)>.5?position.z*16.:position.x*16.,pos.y); vS=s;
      vec3 t=mix(vec3(.46,.44,.41),vec3(.62,.60,.57),step(.6,s)); t=mix(t,vec3(.50,.27,.17),step(.88,s)); t=mix(t,vec3(.62,.47,.26),step(.80,s)*step(s,.86)); vC=t*(.72+.4*mz); gl_Position=projectionMatrix*mat4(mat3(viewMatrix))*vec4(vRel,1.); }`;
    this.a = new T.Mesh(g, new T.ShaderMaterial({ vertexShader: VS1, fragmentShader: FE.replace('v*.8)', 'v*.40)'), uniforms: { ...u, uC0: this.c0, uR: this.uR } })); this.a.frustumCulled = false; escena.add(this.a);
    // torres: Reforma, Polanco, Santa Fe, Insurgentes Sur, centro
    const r = az(4243), T0 = []; const foco = (la, lo, n, dx, dy, mi, ma, giro = 0) => { const p = aLocal(la, lo); for (let i = 0; i < n; i++) { const a = (r() + r() + r() - 1.5) / 1.5 * dx, b = (r() + r() - 1) * dy; T0.push([p.e + a * Math.cos(giro) - b * Math.sin(giro), p.n + a * Math.sin(giro) + b * Math.cos(giro), mi + (ma - mi) * r() ** 2.6, 24 + r() * 24, r()]); } };
    foco(19.4270, -99.1655, 90, 2100, 190, 50, 185, .72); foco(19.4335, -99.1905, 70, 1500, 650, 35, 120); foco(19.4400, -99.2050, 26, 500, 300, 70, 165); foco(19.3610, -99.2720, 90, 1700, 700, 60, 190, .8); foco(19.3750, -99.1780, 90, 260, 3900, 35, 130, -.12); foco(19.3990, -99.1720, 40, 700, 900, 30, 110); foco(19.4340, -99.1400, 40, 900, 700, 18, 60); foco(19.3420, -99.1900, 26, 700, 800, 40, 110);
    const lat = aLocal(19.43393, -99.14060), may = aLocal(19.42420, -99.17560), ref = aLocal(19.42445, -99.17470), wtc = aLocal(19.39455, -99.17465), pem = aLocal(19.43960, -99.17530), mit = aLocal(19.36020, -99.17000); T0.push([lat.e, lat.n, 166, 26, .3], [may.e, may.n, 225, 44, .1], [ref.e, ref.n, 246, 38, .7], [wtc.e, wtc.n, 191, 48, .2], [pem.e, pem.n, 211, 44, .4], [mit.e, mit.n, 267, 44, .15]);
    const n = T0.length, A = new Float32Array(n * 4), B = new Float32Array(n); T0.forEach((t, i) => { A.set(t.slice(0, 4), i * 4); B[i] = t[4]; }); const g2 = base(); g2.setAttribute('A', new T.InstancedBufferAttribute(A, 4)); g2.setAttribute('B', new T.InstancedBufferAttribute(B, 1)); g2.instanceCount = n;
    const VS2 = GE + `attribute vec4 A; attribute float B; void main(){ float an=B*1.2-.6; mat2 m=mat2(cos(an),sin(an),-sin(an),cos(an)); float es=B>.55?1.-.28*step(.5,position.y)*step(.8,B):1.; vec3 pos=position*vec3(A.w*es,A.z,A.w*(.55+.5*fract(B*7.3))*es); vec2 en=A.xy+m*vec2(pos.x,-pos.z); float h=altura(A.xy)-4.; vec2 d2=en-uCamEN; vRel=vec3(d2.x,h+pos.y-uCamAlt-dot(d2,d2)*7.85e-8,-d2.y); vAl=h+pos.y; vec2 nn=m*vec2(normal.x,-normal.z); vN=vec3(nn.x,normal.y,-nn.y); vW=vec2((abs(normal.x)>.5?position.z:position.x)*A.w,pos.y); vS=B; vC=mix(vec3(.50,.52,.54),mix(vec3(.62,.60,.56),vec3(.20,.27,.33),step(.5,fract(B*3.7))),.8); gl_Position=projectionMatrix*mat4(mat3(viewMatrix))*vec4(vRel,1.); }`;
    this.b = new T.Mesh(g2, new T.ShaderMaterial({ vertexShader: VS2, fragmentShader: FE, uniforms: { ...u } })); this.b.frustumCulled = false; escena.add(this.b); this.torres = T0; }
  calidad(f) { this.ga.instanceCount = Math.floor(96 * 96 * .78 * f); this.uR.value = this.R * Math.sqrt(f); }
  mueve(c) { this.c0.value.set(Math.round(c.e / this.paso), Math.round(c.n / this.paso)); const g = c.u; this.a.visible = c.agl < 2600; }
}

// ---------- árboles: pinos arriba, copas redondas abajo; solo donde el mapa es verde
export class Arboles {
  constructor(escena, u) { const N = 96; this.paso = 25; const g = new T.InstancedBufferGeometry(), p = [], ix = [], S = 6, A = 4; for (let a = 0; a < A; a++) for (let i = 0; i < S; i++) p.push(i / S * 6.28318, a, 0); for (let a = 0; a < A - 1; a++) for (let i = 0; i < S; i++) { const k = a * S + i, l = a * S + (i + 1) % S; ix.push(k, l, k + S, l, l + S, k + S); } g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); const I = new Float32Array(N * N * 2); disco(I, N); g.setAttribute('I', new T.InstancedBufferAttribute(I, 2)); g.instanceCount = N * N; this.g = g; this.c0 = { value: new T.Vector2() }; this.R = N / 2 * this.paso; this.uR = { value: this.R };
    const VS = GE + `attribute vec2 I; uniform vec2 uC0; uniform float uR; uniform sampler2D uSuelo; void main(){ vec2 id=uC0+I; vec2 r=vec2(h2(id+2.),h2(id+11.)); vec2 en=(id+r-.5)*${this.paso}.0; vec2 uv=vec2((en.x*KG.x+1.4)/3., (.6-en.y*KG.y)/2.); vec3 cf=textureLod(uSuelo,uv,0.).rgb; float verde=smoothstep(.0,.045,cf.g-max(cf.r,cf.b)*1.03)*(1.-smoothstep(.36,.46,dot(cf,vec3(.33)))); float ur=textureLod(uCiudad,uv,0.).r; float s=h2(id*1.7+5.);
      float vive=max(step(s,verde*.95), step(s,.055)*step(ur,.3)); float dd=length(en-uCamEN)/uR; vive*=1.-smoothstep(.72,.98,dd); vive*=libre(en)*step(.05,cf.r+cf.g); float h=vive>.01?altura(en):0.; vive*=1.-smoothstep(3850.,3990.,h); float pino=step(2480.,h+400.*(r.x-.5));
      float a=position.x+s*6., k=position.y; vec4 rp=mix(vec4(.62,1.,.80,0.),vec4(1.,.70,.36,0.),pino), yp=mix(vec4(.22,.52,.84,1.),vec4(.14,.42,.72,1.),pino); int q=int(k+.5); float al=mix(6.,15.,pino)*(.65+.7*r.y)*vive, an=al*mix(.52,.20,pino); vec3 pos=vec3(cos(a)*rp[q]*an, yp[q]*al, sin(a)*rp[q]*an); vec2 d2=en-uCamEN; vRel=vec3(d2.x+pos.x,h-.3+pos.y-uCamAlt-dot(d2,d2)*7.85e-8,-d2.y+pos.z); vAl=h; vN=normalize(vec3(cos(a),mix(k*.55-.5,.45,pino),sin(a))); vW=vec2(k/3.,0.); vS=s; vC=mix(vec3(.115,.145,.050),vec3(.058,.092,.044),pino)*(.7+.75*h2(id+7.)); vC=mix(vC,vec3(.19,.15,.06),step(.8,h2(id+29.))*(1.-pino)*.35); gl_Position=projectionMatrix*mat4(mat3(viewMatrix))*vec4(vRel,1.); }`;
    this.m = new T.Mesh(g, new T.ShaderMaterial({ side: T.DoubleSide, vertexShader: VS, uniforms: { ...u, uC0: this.c0, uR: this.uR }, fragmentShader: `precision highp float; varying vec3 vN, vRel, vC; varying vec2 vW; varying float vS, vAl; ${GLSL_AIRE} void main(){ vec3 n=normalize(vN); float d=length(vRel), l=max(dot(n,uSol)*.75+.25,0.); vec3 o=vC*(uCSol*l+uCAmb*(.35+.65*vW.x)); o=bruma(o,vRel/d,d,vAl); gl_FragColor=vec4(o,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` })); this.m.frustumCulled = false; escena.add(this.m); this.si = true; }
  calidad(f) { this.si = f > 0; this.g.instanceCount = Math.floor(96 * 96 * .78 * f); this.uR.value = this.R * Math.sqrt(Math.max(f, .01)); }
  mueve(c) { this.c0.value.set(Math.round(c.e / this.paso), Math.round(c.n / this.paso)); this.m.visible = this.si && c.agl < 900; }
}
