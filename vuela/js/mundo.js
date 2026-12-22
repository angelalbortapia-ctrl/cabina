// El Valle de México: relieve real (Copernicus GLO-90, © DLR/ESA) dibujado en la tarjeta gráfica
// con anillos de malla cada vez más gruesos. La física lee la misma altura que se dibuja.
import * as T from '../lib/three.module.min.js';
export const R = 6371008.8, RAD = Math.PI / 180, LAT0 = 19.4, LON0 = -99.1, KX = R * RAD * Math.cos(LAT0 * RAD), KY = R * RAD;
export const aLocal = (la, lo) => ({ e: (lo - LON0) * KX, n: (la - LAT0) * KY });
export const aGeo = (e, n) => ({ la: LAT0 + n / KY, lo: LON0 + e / KX });
const F = { lon: -100.5, lat: 20, w: 1536, h: 1024, d: 512 }, L = { lon: -108, lat: 26, w: 1280, h: 1024, d: 64 };
const cl = (x, a, b) => (x < a ? a : x > b ? b : x), suave = (a, b, x) => { const t = cl((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

async function imagen(u) { let r = await (window.__pre?.[u] || fetch(u)); if (!r || r.bodyUsed) r = await fetch(u); if (!r.ok) throw new Error(u); return createImageBitmap(await r.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); }
async function alturas(u, q, w, h) {
  const b = await imagen(u), c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(b, 0, 0); const p = x.getImageData(0, 0, w, h).data, o = new Float32Array(w * h);
  for (let i = 0; i < o.length; i++) o[i] = (p[i * 4] * 256 + p[i * 4 + 1]) * q; return o;
}
const cub = (a, b, c, d, t) => b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));

export const GLSL_ALTURA = /* glsl */`
uniform highp sampler2D uFina; uniform highp sampler2D uLejos;
uniform vec4 uPista[6]; uniform vec4 uPista2[6]; uniform int uNP;
const vec2 KM = vec2(${(1 / KX).toExponential(8)}, ${(1 / KY).toExponential(8)});
vec2 celF(vec2 en){ return vec2((en.x*KM.x + ${(LON0 - F.lon).toFixed(6)})*${F.d}.0, (${(F.lat - LAT0).toFixed(6)} - en.y*KM.y)*${F.d}.0); }
vec2 celL(vec2 en){ return vec2((en.x*KM.x + ${(LON0 - L.lon).toFixed(6)})*${L.d}.0, (${(L.lat - LAT0).toFixed(6)} - en.y*KM.y)*${L.d}.0); }
float cubo(vec4 v, float t){ return v.y + 0.5*t*(v.z - v.x + t*(2.0*v.x - 5.0*v.y + 4.0*v.z - v.w + t*(3.0*(v.y - v.z) + v.w - v.x))); }
float bic(highp sampler2D s, vec2 p, ivec2 m){
  ivec2 i = ivec2(floor(p)); vec2 f = p - floor(p); vec4 r;
  for(int j=0;j<4;j++){ int y = clamp(i.y-1+j,0,m.y); r[j] = cubo(vec4(texelFetch(s,ivec2(clamp(i.x-1,0,m.x),y),0).r, texelFetch(s,ivec2(clamp(i.x,0,m.x),y),0).r, texelFetch(s,ivec2(clamp(i.x+1,0,m.x),y),0).r, texelFetch(s,ivec2(clamp(i.x+2,0,m.x),y),0).r), f.x); }
  return cubo(r, f.y);
}
float dentro(vec2 p){ vec2 a = smoothstep(vec2(0.0), vec2(28.0), p) * (1.0 - smoothstep(vec2(${F.w - 29}.0,${F.h - 29}.0), vec2(${F.w - 1}.0,${F.h - 1}.0), p)); return a.x*a.y; }
float altura(vec2 en){
  vec2 p = celF(en); float d = dentro(p), h = 0.0;
  if(d < 1.0) h = bic(uLejos, celL(en), ivec2(${L.w - 1},${L.h - 1}));
  if(d > 0.0) h = mix(h, bic(uFina, p, ivec2(${F.w - 1},${F.h - 1})), d);
  for(int k=0;k<uNP;k++){ vec4 a = uPista[k], b = uPista2[k]; vec2 q = en - a.xy; float s = dot(q, a.zw), t = abs(dot(q, vec2(a.w,-a.z)));
    float dd = length(vec2(max(max(-s-260.0, s-b.x-260.0),0.0), max(t-160.0,0.0))); if(dd < 420.0){ float x = 1.0 - dd/420.0; h = mix(h, mix(b.y,b.z,clamp(s/b.x,0.0,1.0)), x*x*(3.0-2.0*x)); } }
  return h;
}`;
export const GLSL_AIRE = /* glsl */`
uniform vec3 uSol, uCSol, uCAmb, uCen, uHor, uTibio; uniform float uCamAlt, uVis, uNoche;
vec3 cielo(vec3 d){
  float h = max(d.y, 0.0), s = max(dot(d, uSol), 0.0), bajo = pow(1.0 - h, 5.0);
  vec3 c = mix(uCen, uHor, pow(1.0 - h, 3.2));
  c = mix(c, uTibio, clamp(bajo * (0.25 + 0.75 * pow(max(dot(normalize(vec3(d.x,0.02,d.z)), normalize(vec3(uSol.x,0.02,uSol.z))),0.0), 3.0)) * 0.85, 0.0, 1.0));
  c += uTibio * (pow(s, 24.0) * 0.30 + pow(s, 180.0) * 0.55)*(1.0-uNoche*0.92);
  return c;
}
float capa(float a, float b, float d, float base, float H){ float ha = max(a-base,0.0)/H, hb = max(b-base,0.0)/H, x = hb-ha; return d*exp(-ha)*(abs(x)<1e-3 ? 1.0 : (1.0-exp(-x))/x); }
vec3 bruma(vec3 c, vec3 d, float dist, float alt){
  float t = dist/uVis + capa(uCamAlt, alt, dist, 2250.0, 420.0)/(uVis*0.42);
  vec3 ext = exp(-t*vec3(0.80,0.95,1.22));
  vec3 aire = cielo(normalize(vec3(d.x, 0.04, d.z)));
  return c*ext + aire*(1.0-ext)*vec3(0.98,0.97,0.98);
}`;

const VS = /* glsl */`
precision highp float; ${GLSL_ALTURA}
uniform float uCamAlt; uniform vec2 uCentro, uCamEN; uniform float uCelda, uMitad; varying vec2 vEN; varying vec3 vRel; varying float vAlt;
void main(){
  vec2 g = position.xz; vec2 en0 = uCentro + g*uCelda;
  vec2 lejos = abs(en0 - uCamEN)/(uCelda*uMitad); float w = clamp((max(lejos.x,lejos.y)-0.80)/0.14, 0.0, 1.0);
  g -= mod(g + uMitad, 2.0) * w; vec2 en = uCentro + g*uCelda;
  float h = altura(en); vEN = en; vAlt = h; vec2 q = en - uCamEN; float cur = dot(q,q)*${(0.5 / R).toExponential(6)};
  vRel = vec3(q.x, h - uCamAlt - cur, -q.y); vAlt = h;
  gl_Position = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(vRel, 1.0);
}`;
const FS = /* glsl */`
precision highp float; uniform float uT;
uniform sampler2D uSuelo, uSueloL, uCiudad, uNorm, uNum; uniform vec4 uPista[6]; uniform vec4 uPista2[6]; uniform float uLado[6]; uniform int uNP; varying vec2 vEN; varying vec3 vRel; varying float vAlt;
${GLSL_AIRE}
const vec2 KM = vec2(${(1 / KX).toExponential(8)}, ${(1 / KY).toExponential(8)});
float h2(vec2 p){ p = fract(p*vec2(0.1031,0.1030)); p += dot(p, p.yx+33.33); return fract((p.x+p.y)*p.x); }
float ru(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
float linea(float x, float w, float px){ return (1.0 - smoothstep(w, w+px, abs(x))) * min(1.0, 2.2*w/(px+0.001)); }
void main(){
  float dist = length(vRel); vec3 dir = vRel/dist;
  vec2 uv = vec2((vEN.x*KM.x + ${(LON0 - F.lon).toFixed(6)})/3.0, (${(F.lat - LAT0).toFixed(6)} - vEN.y*KM.y)/2.0);
  vec2 uvL = vec2((vEN.x*KM.x + ${(LON0 - L.lon).toFixed(6)})/20.0, (${(L.lat - LAT0).toFixed(6)} - vEN.y*KM.y)/16.0);
  vec2 bo = smoothstep(vec2(0.0),vec2(0.03),uv)*(1.0-smoothstep(vec2(0.97),vec2(1.0),uv)); float din = bo.x*bo.y;
  vec3 cf = texture2D(uSuelo, uv).rgb, col = mix(texture2D(uSueloL, uvL).rgb, cf, din); col *= col;
  vec3 n = normalize(texture2D(uNorm, uv).xyz*2.0-1.0); n = normalize(mix(vec3(0,1,0), n, din));
  float px = max(length(fwidth(vEN))*0.7, 0.02), urb = texture2D(uCiudad, uv).r*din; vec3 luz = vec3(0.0);
  float bosque = smoothstep(0.0, 0.045, cf.g - max(cf.r, cf.b)*1.03) * (1.0 - smoothstep(0.30,0.42, dot(cf,vec3(0.33))));
  // pistas primero: donde hay aeropuerto no hay manzanas
  float zona = 0.0, asf = 0.0; vec3 pav = vec3(0.0);
  for(int k=0;k<uNP;k++){ vec4 a=uPista[k], b=uPista2[k]; vec2 q=vEN-a.xy; float s=dot(q,a.zw), t=dot(q,vec2(a.w,-a.z)), L=b.x, W=b.w*0.5;
    float fuera = length(vec2(max(max(-s-420.0,s-L-420.0),0.0), max(abs(t)-(uLado[k]*t>0.0?430.0:300.0),0.0))); zona = max(zona, 1.0-smoothstep(0.0,60.0,fuera));
    float s2 = min(s, L-s), en = step(0.0,s2);
    float cuerpo = linea(t, W+3.0, px)*smoothstep(-px-2.0, 0.0, s2);
    if(uNoche > 0.01){ float ls = abs(fract(s/60.0)-0.5)*60.0, lu = (1.0-smoothstep(0.7,0.9+px,abs(abs(t)-(W+1.0))))*(1.0-smoothstep(0.8,1.0+px*1.5,ls))*step(-1.0,s2); luz += uNoche*vec3(1.0,0.84,0.58)*lu*2.6*min(1.0,3.5/px); luz += uNoche*vec3(1.0,0.95,0.85)*(1.0-smoothstep(0.6,0.8+px,abs(t)))*(1.0-smoothstep(0.6,0.8+px,ls))*step(0.0,s2)*1.2*min(1.0,2.0/px); }
    if(cuerpo > 0.0){
      vec3 c = vec3(0.075,0.075,0.08)*(0.86+0.28*ru(vEN*vec2(0.6,0.13)));
      c = mix(c, vec3(0.028), 0.55*linea(t, 7.0, 5.0)*exp(-pow((s2-430.0)/260.0,2.0)));
      float bl = 0.0; bl = max(bl, linea(abs(t)-(W-1.2), 0.45, px)); 
      bl = max(bl, linea(t,0.45,px)*step(fract(s/60.0),0.6)*smoothstep(110.0,112.0,s2));
      float at = abs(t); bl = max(bl, step(6.0,s2)*step(s2,42.0)*step(2.0,at)*step(at,W-3.0)*step(fract((at-2.0)/3.6),0.5));
      bl = max(bl, step(300.0,s2)*step(s2,345.0)*step(5.0,at)*step(at,13.0));
      bl = max(bl, step(150.0,s2)*step(s2,172.0)*step(5.0,at)*step(at,14.0)*step(fract((at-5.0)/3.0),0.6));
      float lado = s < L*0.5 ? 1.0 : -1.0; vec2 nu = vec2((t*lado)/22.0+0.5, (s2-52.0)/26.0);
      if(nu.x>0.0&&nu.x<1.0&&nu.y>0.0&&nu.y<1.0){ float fila = float(k)*2.0 + (lado>0.0?0.0:1.0); bl = max(bl, texture2D(uNum, vec2(nu.x, 1.0-(fila + 1.0 - nu.y)/12.0)).r); }
      c = mix(c, vec3(0.72), bl*0.9); pav = mix(pav, c, cuerpo); asf = max(asf, cuerpo);
      
    }
    float cal = max(linea(abs(t)-185.0, 9.0, px)*step(-20.0,s2), linea(mod(s, max(L/5.0,1.0))-0.0, 9.0, px)*step(abs(t),185.0)*step(-10.0,s2));
    float tl = t*uLado[k]; float plat = step(196.0,tl)*step(tl,372.0)*step(L*0.22,s)*step(s,L*0.78);
    vec3 cc = mix(vec3(0.20,0.195,0.185), vec3(0.30,0.292,0.275), plat)*(0.92+0.16*ru(vEN*0.08)); cc = mix(cc, vec3(0.62,0.46,0.06), linea(abs(t)-185.0,0.35,px)*step(-20.0,s2)*0.8);
    float cd = max(cal, plat)*(1.0-asf); pav = mix(pav, cc, cd); asf = max(asf, cd);
  }
  vec3 pasto = mix(vec3(0.27,0.235,0.115), vec3(0.17,0.19,0.075), ru(vEN*0.011))*(0.8+0.4*ru(vEN*0.21)); col = mix(col, pasto*0.55, zona*0.92*(1.0-smoothstep(3500.0,9000.0,dist)*0.4)); urb *= 1.0-zona;
  col = mix(vec3(dot(col, vec3(0.34,0.5,0.16))), col, 0.80)*0.90;
  { float al = vAlt + 130.0*(ru(vEN*0.0035)-0.5); float zac = smoothstep(3700.0,3950.0,al)*(1.0-smoothstep(4350.0,4650.0,al)); col = mix(col, mix(vec3(0.21,0.165,0.075),vec3(0.13,0.12,0.06),ru(vEN*0.02)), zac*0.8*din); bosque *= 1.0-zac;
    float roca = smoothstep(4350.0,4650.0,al)*din; col = mix(col, mix(vec3(0.17,0.145,0.125),vec3(0.10,0.09,0.085),ru(vEN*0.013)), roca*0.85); float nv = smoothstep(4950.0,5120.0,al + 260.0*(n.z*-0.6))*smoothstep(0.55,0.80,n.y); col = mix(col, vec3(0.62,0.66,0.72), nv*din*0.8); }
  // calles y manzanas
  if(urb > 0.02 && px < 60.0){
    vec2 dc = floor(vEN/2100.0); float an = (h2(dc)-0.5)*1.1; mat2 m = mat2(cos(an),-sin(an),sin(an),cos(an)); vec2 q = m*vEN;
    vec2 cel = vec2(96.0, 58.0), id = floor(q/cel), f = (fract(q/cel)-0.5)*cel; vec2 bd = cel*0.5-abs(f); float calle = (1.0-smoothstep(5.2,5.2+px,min(bd.x,bd.y)))*min(1.0,9.0/px);
    vec2 av = abs(fract(q/vec2(960.0,870.0))-0.5)*vec2(960.0,870.0); float aven = (1.0-smoothstep(13.0,13.0+px,min(480.0-av.x,435.0-av.y)))*min(1.0,24.0/px);
    vec2 lote = floor(f/vec2(9.5,14.0)+id*37.0); float hl=h2(lote), hm=h2(id);
    vec3 techo = mix(vec3(0.34,0.325,0.30), vec3(0.50,0.485,0.46), step(0.62,hl)); techo = mix(techo, vec3(0.36,0.185,0.125), step(0.86,hl)); techo = mix(techo, vec3(0.17,0.165,0.16), step(hl,0.16));
    techo *= 0.72+0.42*hm; if(hm>0.945) techo = vec3(0.10,0.14,0.055)*(0.7+0.6*ru(vEN*0.12));
    float fin = 1.0-smoothstep(3.5,11.0,px); vec3 med = mix(vec3(0.33,0.31,0.285)*(0.72+0.42*hm), techo, fin);
    vec3 cu = mix(med, vec3(0.15,0.148,0.145), calle*0.85); cu = mix(cu, vec3(0.125,0.125,0.13), aven*0.9);
    float vis = 1.0-smoothstep(16.0,50.0,px); col = mix(col, cu, urb*vis*0.88);
    luz += uNoche*urb*vis*(vec3(1.0,0.56,0.22)*(0.24*calle+0.80*aven)*(0.25+1.1*pow(ru(vEN*0.055),2.0)) + vec3(1.0,0.72,0.42)*step(0.90,hl)*(1.0-calle)*0.10*fin);
  }
  if(uNoche > 0.01 && urb > 0.02){ float g = smoothstep(9.0,45.0,px), ce = 90.0*exp2(floor(log2(max(px,20.0)/20.0))); vec2 id = floor(vEN/ce), f = fract(vEN/ce)-0.5; float pu = step(0.45,h2(id))*smoothstep(0.42,0.05,length(f));
    luz += uNoche*urb*g*(vec3(1.0,0.56,0.24)*0.045 + mix(vec3(1.0,0.60,0.26),vec3(1.0,0.86,0.66),h2(id+3.0))*pu*0.85*(0.3+0.9*ru(vEN*0.0016))); }
  // parcelas y copas
  float cam = (1.0-urb)*(1.0-bosque)*(1.0-zona);
  if(px < 45.0 && cam > 0.05){ vec2 dc=floor(vEN/2600.0); float an=(h2(dc+9.0)-0.5)*1.6; vec2 q=mat2(cos(an),-sin(an),sin(an),cos(an))*vEN; vec2 id=floor(q/vec2(210.0,92.0)); float hp=h2(id), li = min(abs(fract(q.y/92.0)-0.5),1.0);
    float pl = smoothstep(0.35,0.12,1.0-n.y)*cam*(1.0-smoothstep(14.0,45.0,px)); col *= mix(1.0, 0.70+0.62*hp, pl); col = mix(col, vec3(0.13,0.155,0.05), pl*step(0.86,hp)*0.7); col *= 1.0-0.25*pl*smoothstep(0.46,0.5,li); }
  col *= 1.0 + 0.5*bosque;
  if(px < 14.0) col *= mix(1.0, 0.62+0.76*ru(vEN*0.115), bosque*(1.0-smoothstep(4.0,14.0,px)));
  col *= (0.72+0.56*(ru(vEN*0.0031)*0.4+ru(vEN*0.0093)*0.35+ru(vEN*0.031)*0.25))*(1.0+0.10*(ru(vEN*0.13)-0.5)*step(px,12.0));
  col = mix(col, pav, asf); n = normalize(mix(n, vec3(0,1,0), max(asf,zona*0.8)));
  float nl = max(dot(n, uSol), 0.0), roc = smoothstep(4300.0,5200.0,vAlt); 
  vec3 c = col*(uCSol*nl*1.0 + uCAmb*(0.55+0.45*n.y)) + luz;
  float ag = (1.0-smoothstep(0.045,0.13,length(cf-vec3(0.227,0.329,0.361))))*step(max(cf.r,cf.g)*1.02,cf.b)*din*(1.0-asf);
  if(ag > 0.01){ vec2 o1 = vEN*0.045+vec2(uT*0.35,uT*0.2), o2 = vEN*0.13-vec2(uT*0.5,-uT*0.3); float am = 1.0/(1.0+px*0.05); vec3 na = normalize(vec3((ru(o1)-0.5)*0.10+(ru(o2)-0.5)*0.09*am, 1.0, (ru(o1+31.0)-0.5)*0.10+(ru(o2+17.0)-0.5)*0.09*am)); vec3 rf = reflect(dir, na); rf.y = abs(rf.y); float fr = 0.03+0.97*pow(1.0-max(dot(-dir,na),0.0),5.0);
    vec3 w = vec3(0.012,0.030,0.036)*(uCSol*0.25+uCAmb) ; w = mix(w, cielo(rf), fr) + uCSol*pow(max(dot(rf,uSol),0.0),260.0)*5.0; c = mix(c, w, ag); }
  c += col*uNoche*vec3(1.3,1.2,1.0)*exp(-dist/42.0);
  c = bruma(c, dir, dist, vAlt); gl_FragColor = vec4(c,1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export class Mundo {
  constructor(escena) { this.g = new T.Group(); escena.add(this.g); this.pistas = []; }
  async carga(paso) {
    const cu = (n, p) => p.then((x) => { paso(n); return x; });
    const [fina, lejos, suelo, sueloL, ciudad] = await Promise.all([cu(30, alturas('datos/relieve.png', 2, F.w, F.h)), cu(12, alturas('datos/lejos.png', 8, L.w, L.h)), cu(28, imagen('datos/suelo.jpg')), cu(6, imagen('datos/lejos.jpg')), cu(4, imagen('datos/ciudad.png'))]);
    this.fina = fina; this.lejos = lejos;
    const tf = (d, w, h) => { const t = new T.DataTexture(d, w, h, T.RedFormat, T.FloatType); t.minFilter = t.magFilter = T.NearestFilter; t.needsUpdate = true; return t; };
    const ti = (b, an = 8) => { const t = new T.Texture(b); t.flipY = false; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.anisotropy = an; t.needsUpdate = true; return t; };
    this.num = document.createElement('canvas'); this.num.width = 128; this.num.height = 12 * 128; this.tNum = new T.CanvasTexture(this.num); this.tNum.flipY = true;
    // relieve sombreado: normales calculadas una vez
    const nb = new Uint8Array(F.w * F.h * 4), ex = KX / F.d, ny = KY / F.d;
    for (let j = 0; j < F.h; j++) for (let i = 0; i < F.w; i++) {
      const a = fina[j * F.w + Math.max(0, i - 1)], b = fina[j * F.w + Math.min(F.w - 1, i + 1)], c = fina[Math.max(0, j - 1) * F.w + i], d = fina[Math.min(F.h - 1, j + 1) * F.w + i];
      const x = -(b - a) / (2 * ex), z = (c - d) / (2 * ny) , m = 1 / Math.hypot(x, 1, z), k = (j * F.w + i) * 4;   // z = sur
      nb[k] = (x * m * 0.5 + 0.5) * 255; nb[k + 1] = (m * 0.5 + 0.5) * 255; nb[k + 2] = (z * m * 0.5 + 0.5) * 255; nb[k + 3] = 255;
    }
    const tn = new T.DataTexture(nb, F.w, F.h); tn.generateMipmaps = true; tn.minFilter = T.LinearMipmapLinearFilter; tn.magFilter = T.LinearFilter; tn.anisotropy = 8; tn.needsUpdate = true;
    const v4 = () => Array.from({ length: 6 }, () => new T.Vector4());
    this.u = { uFina: { value: tf(fina, F.w, F.h) }, uLejos: { value: tf(lejos, L.w, L.h) }, uPista: { value: v4() }, uPista2: { value: v4() }, uNP: { value: 0 }, uLado: { value: [1, 1, 1, 1, 1, 1] }, uT: { value: 0 }, uSuelo: { value: ti(suelo) }, uSueloL: { value: ti(sueloL, 4) }, uCiudad: { value: ti(ciudad, 2) }, uNorm: { value: tn }, uNum: { value: this.tNum }, uCamEN: { value: new T.Vector2() },
      uSol: { value: new T.Vector3(0, 1, 0) }, uCSol: { value: new T.Color() }, uCAmb: { value: new T.Color() }, uCen: { value: new T.Color() }, uHor: { value: new T.Color() }, uTibio: { value: new T.Color() }, uCamAlt: { value: 0 }, uVis: { value: 90000 }, uNoche: { value: 0 } };
    this.niveles = [];
    this._mats();
    paso(5);
  }
  _mats() { for (let k = 0; k < 9; k++) { const m = new T.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, side: T.DoubleSide, uniforms: { ...this.u, uCentro: { value: new T.Vector2() }, uCelda: { value: 18 }, uMitad: { value: 72 } } }); const me = new T.Mesh(new T.BufferGeometry(), m); me.frustumCulled = false; this.g.add(me); this.niveles.push(me); } this.calidad(144); }
  calidad(N) { if (this.N === N) return; this.N = N; const M = N / 2, c0 = 18 * 144 / N;
    const geo = (hueco) => { const p = new Float32Array((N + 1) * (N + 1) * 3), ix = []; for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const k = (j * (N + 1) + i) * 3; p[k] = i - M; p[k + 2] = j - M; }
      const q = N / 4 + 2; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { if (hueco && i >= q && i < N - q && j >= q && j < N - q) continue; const a = j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1; ix.push(a, b, c, b, d, c); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setIndex(new T.BufferAttribute(new Uint32Array(ix), 1)); return g; };
    const g0 = geo(false), g1 = geo(true); this.niveles.forEach((me, k) => { me.geometry.dispose(); me.geometry = k ? g1 : g0; me.material.uniforms.uCelda.value = c0 * 2 ** k; me.material.uniforms.uMitad.value = M; });
  }
  ponPistas(lista) {   // lista de {id1,id2,la1,lo1,la2,lo2,elev,ancho}
    const x = this.num.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 128, 1536); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
    this.pistas = lista.slice(0, 6).map((p, k) => { const a = aLocal(p.la1, p.lo1), b = aLocal(p.la2, p.lo2), L = Math.hypot(b.e - a.e, b.n - a.n), ue = (b.e - a.e) / L, un = (b.n - a.n) / L;
      this.u.uPista.value[k].set(a.e, a.n, ue, un); this.u.uPista2.value[k].set(L, p.elev, p.elev, p.ancho);
      [p.id1, p.id2].forEach((id, j) => { const nu = id.replace(/[A-Z]/g, ''), le = id.replace(/[0-9]/g, ''); const y0 = (k * 2 + j) * 128; x.font = '700 76px Arial Narrow, Arial'; x.fillText(nu, 64, y0 + (le ? 88 : 66)); if (le) { x.font = '700 48px Arial'; x.fillText(le, 64, y0 + 26); } });
      return { ...p, e0: a.e, n0: a.n, e1: b.e, n1: b.n, L, ue, un, rumbo: Math.atan2(ue, un) }; });
    this.u.uLado.value = [0, 1, 2, 3, 4, 5].map((k) => lista[k]?.lado ?? 1); this.u.uNP.value = this.pistas.length; this.tNum.needsUpdate = true;
  }
  _bic(d, G, x, y) { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, r = [0, 0, 0, 0]; for (let k = 0; k < 4; k++) { const o = cl(j - 1 + k, 0, G.h - 1) * G.w; r[k] = cub(d[o + cl(i - 1, 0, G.w - 1)], d[o + cl(i, 0, G.w - 1)], d[o + cl(i + 1, 0, G.w - 1)], d[o + cl(i + 2, 0, G.w - 1)], fx); } return cub(r[0], r[1], r[2], r[3], fy); }
  altura(n, e) {
    const x = (e / KX + LON0 - F.lon) * F.d, y = (F.lat - LAT0 - n / KY) * F.d; const du = suave(0, 28, x) * suave(0, 28, y) * (1 - suave(F.w - 29, F.w - 1, x)) * (1 - suave(F.h - 29, F.h - 1, y));
    let h = 0; if (du < 1) h = this._bic(this.lejos, L, (e / KX + LON0 - L.lon) * L.d, (L.lat - LAT0 - n / KY) * L.d); if (du > 0) h += (this._bic(this.fina, F, x, y) - h) * du;
    for (const p of this.pistas) { const a = e - p.e0, b = n - p.n0, s = a * p.ue + b * p.un, t = Math.abs(a * p.un - b * p.ue), dd = Math.hypot(Math.max(-s - 260, s - p.L - 260, 0), Math.max(t - 160, 0)); if (dd < 420) { const q = 1 - dd / 420; h += (p.elev - h) * q * q * (3 - 2 * q); } }
    return h;
  }
  mueve(cam) { this.u.uCamEN.value.set(cam.e, cam.n); this.u.uCamAlt.value = cam.u; for (const m of this.niveles) { const c = m.material.uniforms.uCelda.value * 2; m.material.uniforms.uCentro.value.set(Math.round(cam.e / c) * c, Math.round(cam.n / c) * c); } }
}
