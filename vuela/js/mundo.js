// El Valle de México: relieve real y foto de satélite Sentinel-2 dibujados en la tarjeta gráfica
// con anillos de malla cada vez más gruesos. La física lee la misma altura que se dibuja.
import * as T from '../lib187/three.module.min.js';
import { Losas, LOSA } from './losas.js';
export const R = 6371008.8, RAD = Math.PI / 180, LAT0 = 19.4, LON0 = -99.1, KX = R * RAD * Math.cos(LAT0 * RAD), KY = R * RAD;
export const aLocal = (la, lo) => ({ e: (lo - LON0) * KX, n: (la - LAT0) * KY });
export const aGeo = (e, n) => ({ la: LAT0 + n / KY, lo: LON0 + e / KX });
const F = { lon: -100.5, lat: 20, w: 3072, h: 2048, d: 1024 }, L = { lon: -118, lat: 33, w: 2048, h: 1280, d: 64 };
// la ventana: 4.27 grados alrededor de ti a 460 m por punto, para volar fuera del Valle (datos/mx, ver Ventana)
export const VN = 1024, VD = 240, VE = KX / VD, VO = KY / VD;
const cl = (x, a, b) => (x < a ? a : x > b ? b : x), suave = (a, b, x) => { const t = cl((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

async function imagen(u) { let r = await (window.__pre?.[u] || fetch(u)); if (!r || r.bodyUsed) r = await fetch(u); if (!r.ok) throw new Error(u); return createImageBitmap(await r.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); }
async function alturas(u, q, w, h) {
  const b = await imagen(u), c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d', { willReadFrequently: true }); if (b.width !== w || b.height !== h) throw new Error('mapa viejo ' + u); x.drawImage(b, 0, 0); const p = x.getImageData(0, 0, w, h).data, o = new Float32Array(w * h);
  for (let i = 0; i < o.length; i++) o[i] = (p[i * 4] * 256 + p[i * 4 + 1]) * q; return o;
}
// el relieve original trae un bloque falso de 800 m de alto cerca de Milpa Alta: se quita y se rellena con lo de alrededor
const MALO = [[-23300, -20600, 9500, 12000]];
export function parcha(d, G, L0 = MALO) { for (const [n0, n1, e0, e1] of L0) { const i0 = Math.floor((e0 / KX + LON0 - G.lon) * G.d), i1 = Math.ceil((e1 / KX + LON0 - G.lon) * G.d), j0 = Math.floor((G.lat - LAT0 - n1 / KY) * G.d), j1 = Math.ceil((G.lat - LAT0 - n0 / KY) * G.d), w = i1 - i0; if (i0 < 1 || j0 < 1 || i1 > G.w - 2 || j1 > G.h - 2) continue; const at = (i, j) => d[j * G.w + i]; for (let j = j0 + 1; j < j1; j++) for (let i = i0 + 1; i < i1; i++) { const u = (i - i0) / w, v = (j - j0) / (j1 - j0); d[j * G.w + i] = ((1 - u) * at(i0, j) + u * at(i1, j) + (1 - v) * at(i, j0) + v * at(i, j1)) / 2; } for (let k = 0; k < 260; k++) for (let j = j0 + 1; j < j1; j++) for (let i = i0 + 1; i < i1; i++) { const q = j * G.w + i; d[q] += ((d[q - 1] + d[q + 1] + d[q - G.w] + d[q + G.w]) / 4 - d[q]) * 1.6; } } return d; }
const cub = (a, b, c, d, t) => b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));

export const GLSL_ALTURA = /* glsl */`
uniform highp sampler2D uFina; uniform highp sampler2D uLejos;
uniform vec4 uPista[8]; uniform vec4 uPista2[8]; uniform int uNP; uniform highp sampler2D uVH; uniform vec4 uVC;
vec2 celV(vec2 en){ return vec2(en.x-uVC.x, uVC.y-en.y)*vec2(${(1 / VE).toExponential(8)}, ${(1 / VO).toExponential(8)}); }
float enV(vec2 p){ vec2 a = smoothstep(vec2(2.0), vec2(60.0), p)*(1.0-smoothstep(vec2(${VN - 61}.0), vec2(${VN - 3}.0), p)); return a.x*a.y*uVC.z; }
const vec2 KM = vec2(${(1 / KX).toExponential(8)}, ${(1 / KY).toExponential(8)});
vec2 celF(vec2 en){ return vec2((en.x*KM.x + ${(LON0 - F.lon).toFixed(6)})*${F.d}.0, (${(F.lat - LAT0).toFixed(6)} - en.y*KM.y)*${F.d}.0); }
vec2 celL(vec2 en){ return vec2((en.x*KM.x + ${(LON0 - L.lon).toFixed(6)})*${L.d}.0, (${(L.lat - LAT0).toFixed(6)} - en.y*KM.y)*${L.d}.0); }
float cubo(vec4 v, float t){ return v.y + 0.5*t*(v.z - v.x + t*(2.0*v.x - 5.0*v.y + 4.0*v.z - v.w + t*(3.0*(v.y - v.z) + v.w - v.x))); }
float bic(highp sampler2D s, vec2 p, ivec2 m){
  ivec2 i = ivec2(floor(p)); vec2 f = p - floor(p); vec4 r;
  for(int j=0;j<4;j++){ int y = clamp(i.y-1+j,0,m.y); r[j] = cubo(vec4(texelFetch(s,ivec2(clamp(i.x-1,0,m.x),y),0).r, texelFetch(s,ivec2(clamp(i.x,0,m.x),y),0).r, texelFetch(s,ivec2(clamp(i.x+1,0,m.x),y),0).r, texelFetch(s,ivec2(clamp(i.x+2,0,m.x),y),0).r), f.x); }
  return cubo(r, f.y);
}
float dentro(vec2 p){ vec2 a = smoothstep(vec2(0.0), vec2(56.0), p) * (1.0 - smoothstep(vec2(${F.w - 57}.0,${F.h - 57}.0), vec2(${F.w - 1}.0,${F.h - 1}.0), p)); return a.x*a.y; }
float altura(vec2 en){
  vec2 p = celF(en); float d = dentro(p), h = 0.0;
  if(d < 1.0){ vec2 pv = celV(en); float v = uVC.z > 0.0 ? enV(pv) : 0.0; if(v < 1.0) h = max(bic(uLejos, celL(en), ivec2(${L.w - 1},${L.h - 1})), 0.0); if(v > 0.0) h = mix(h, max(bic(uVH, pv, ivec2(${VN - 1})), 0.0), v); }
  if(d > 0.0) h = mix(h, bic(uFina, p, ivec2(${F.w - 1},${F.h - 1})), d);
  for(int k=0;k<uNP;k++){ vec4 a = uPista[k], b = uPista2[k]; vec2 q = en - a.xy; float s = dot(q, a.zw), t = abs(dot(q, vec2(a.w,-a.z)));
    float dd = length(vec2(max(max(-s-260.0, s-b.x-260.0),0.0), max(t-(k>5?1000.0:160.0),0.0))); if(dd < 420.0){ float x = 1.0 - dd/420.0; h = mix(h, mix(b.y,b.z,clamp(s/b.x,0.0,1.0)), x*x*(3.0-2.0*x)); } }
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
// la foto: base de 73 m por punto en todo el mapa y losas de 10 m alrededor de ti
export const GLSL_FOTO = /* glsl */`
uniform sampler2D uSuelo, uFoto, uFotoM, uCapas; uniform float uG; uniform vec2 uCamT;
const vec2 KF = vec2(${(1 / KX).toExponential(8)}, ${(1 / KY).toExponential(8)});
vec2 uvMapa(vec2 en){ return vec2((en.x*KF.x + ${(LON0 - F.lon).toFixed(6)})/3.0, (${(F.lat - LAT0).toFixed(6)} - en.y*KF.y)/2.0); }
vec3 fotoL(vec2 en, float lod){ vec3 b = textureLod(uSuelo, uvMapa(en), max(lod-2.8,0.0)).rgb; vec2 q = vec2(en.x,-en.y)/${LOSA}.0, d = abs(q-uCamT); if(max(d.x,d.y) < uG*0.5-0.6){ float m = texelFetch(uFotoM, ivec2(mod(floor(q),uG)), 0).r; if(m > 0.0) b = mix(b, textureLod(uFoto, q/uG, lod).rgb, m); } return b; }`;
const FS = /* glsl */`
precision highp float; uniform float uT;
uniform sampler2D uSueloL, uNorm, uNum, uAero, uLuz, uLuzM, uSN; uniform vec4 uAeroC, uVC; uniform sampler2D uVF, uVNo; uniform vec4 uPista[8]; uniform vec4 uPista2[8]; uniform vec4 uPlat; uniform int uNP; uniform float uGL, uFaro; uniform vec3 uFaroP, uFaroD; varying vec2 vEN; varying vec3 vRel; varying float vAlt;
${GLSL_AIRE} ${GLSL_FOTO}
float h2(vec2 p){ p = fract(p*vec2(0.1031,0.1030)); p += dot(p, p.yx+33.33); return fract((p.x+p.y)*p.x); }
float ru(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
float linea(float x, float w, float px){ return (1.0 - smoothstep(w, w+px, abs(x))) * min(1.0, 2.2*w/(px+0.001)); }
void main(){
  float dist = length(vRel); vec3 dir = vRel/dist; vec2 uv = uvMapa(vEN);
  vec2 uvL = vec2((vEN.x*KF.x + ${(LON0 - L.lon).toFixed(6)})/${(L.w / L.d).toFixed(1)}, (${(L.lat - LAT0).toFixed(6)} - vEN.y*KF.y)/${(L.h / L.d).toFixed(1)});
  vec2 bo = smoothstep(vec2(0.0),vec2(0.02),uv)*(1.0-smoothstep(vec2(0.98),vec2(1.0),uv)); float din = bo.x*bo.y;
  vec2 dx = dFdx(vEN), dy = dFdy(vEN); float px = max(length(abs(dx)+abs(dy))*0.7, 0.012), pm = max(sqrt(abs(dx.x*dy.y-dx.y*dy.x)), 0.012);
  float cerca = 1.0-smoothstep(1.2,8.0,pm);
  vec2 en = vEN; if(cerca > 0.0) en += (vec2(ru(vEN*0.16),ru(vEN*0.16+40.0))-0.5)*9.0*cerca;
  vec3 cb = texture2D(uSuelo, uv).rgb; vec2 q = vec2(en.x,-en.y)/${LOSA}.0; float wF = 1.0-smoothstep(uG*0.5-1.2, uG*0.5-0.6, max(abs(q.x-uCamT.x),abs(q.y-uCamT.y)));
  vec3 cf = cb; if(wF > 0.0){ wF *= texelFetch(uFotoM, ivec2(mod(floor(q),uG)), 0).r; cf = mix(cb, textureGrad(uFoto, q/uG, vec2(dx.x,-dx.y)/${LOSA}.0/uG, vec2(dy.x,-dy.y)/${LOSA}.0/uG).rgb, wF); }
  vec3 cap = texture2D(uCapas, uv).rgb*din; float urb = cap.r, ndvi = cap.g*0.9;
  // fuera del Valle: la foto de la NASA, con grano a la medida para que de cerca no se vea estirada
  vec4 tL = texture2D(uSueloL, uvL); vec3 lj = tL.rgb; float mar = (1.0-tL.a)*2.0, wv = 0.0; vec2 nv = vec2(0.0);
  if(uVC.z > 0.0 && din < 1.0){ vec2 pv = vec2(vEN.x-uVC.x, uVC.y-vEN.y)*vec2(${(1 / VE).toExponential(8)}, ${(1 / VO).toExponential(8)}), a = smoothstep(vec2(2.0), vec2(60.0), pv)*(1.0-smoothstep(vec2(${VN - 61}.0), vec2(${VN - 3}.0), pv)); wv = a.x*a.y*uVC.z; vec2 uvV = (pv+0.5)/${VN}.0; vec4 tv = texture2D(uVF, uvV); nv = texture2D(uVNo, uvV).rg*2.0-1.0;
    float sd = (tv.a*255.0-128.0)*40.0 + (ru(vEN*0.004)-0.5)*260.0 + (ru(vEN*0.017)-0.5)*70.0, me = 1.0-smoothstep(60.0,260.0,pm), g1 = ru(vEN*0.0045), g2 = ru(vEN*0.013+9.0), g3 = ru(vEN*0.041+4.0), g4 = ru(vEN*0.11+2.0), inc = clamp(length(nv)*2.2,0.0,1.0);
    float gr = (g1-0.5)*0.55+(g2-0.5)*0.55+(g3-0.5)*0.45*(1.0-smoothstep(10.0,40.0,pm))+(g4-0.5)*0.5*(1.0-smoothstep(3.0,14.0,pm)); vec3 t = tv.rgb*(1.0+gr*me*(0.55+0.5*inc)); t = mix(t, t*vec3(0.80,0.84,0.70), me*smoothstep(0.50,0.72,g2*0.6+g3*0.5)*0.55);
    t = mix(t, vec3(0.62,0.56,0.44), (1.0-smoothstep(15.0,70.0,abs(sd-25.0)))*0.8*(1.0-smoothstep(60.0,400.0,pm))); nv += (vec2(ru(vEN*0.008),ru(vEN*0.008+30.0))-0.5)*0.55*me*(0.25+inc); float mv = 1.0-smoothstep(-12.0-pm*0.5, 12.0+pm*0.5, sd); t = mix(t, vec3(0.050,0.125,0.190)+vec3(0.03,0.15,0.13)*smoothstep(-900.0,0.0,(tv.a*255.0-128.0)*40.0), mv); lj = mix(lj, t, wv); mar = mix(mar, mv, wv); }
  mar *= 1.0-din; vec3 col = mix(lj, cf, din); float verde = smoothstep(0.012, 0.075, cf.g - max(cf.r, cf.b)*1.0);
  col *= col*0.76;
  vec2 nx = texture2D(uNorm, uv).rg*2.0-1.0; vec3 n = vec3(nx.x, sqrt(max(1.0-dot(nx,nx),0.05)), nx.y); n = normalize(mix(vec3(nv.x, 1.0, nv.y)*vec3(wv*(1.0-mar),1.0,wv*(1.0-mar)), n, 0.85*din)); vec3 luz = vec3(0.0);
  // grano fino: copas, pasto, tierra y azoteas, para que de cerca no se vea la foto estirada
  if(cerca > 0.0){ float g1 = ru(vEN*0.23), g2 = ru(vEN*0.71+9.0), g3 = ru(vEN*2.3+3.0), g4 = ru(vEN*7.0); float copa = smoothstep(0.35,0.75,g1*0.6+g2*0.5); float suelto = 0.45*g1+0.3*g2+0.17*g3+0.08*g4;
    float bosq = verde*smoothstep(0.35,0.6,ndvi); col *= mix(1.0, mix(0.55+0.9*suelto, 0.45+0.95*copa, bosq), cerca*0.85);
    col = mix(col, vec3(dot(col,vec3(0.33)))*vec3(1.02,1.0,0.96)*(0.75+0.4*g2), urb*(1.0-verde)*cerca*0.55); n = normalize(n + vec3(g1-0.5,0.0,g2-0.5)*bosq*cerca*0.9); }
  float wL = 0.0, ca = 0.0; if(uGL > 0.5 && (uNoche > 0.01 || pm < 14.0)){ vec2 q3 = vec2(vEN.x,-vEN.y)/${LOSA}.0; wL = (1.0-smoothstep(uGL*0.5-1.2,uGL*0.5-0.6,max(abs(q3.x-uCamT.x),abs(q3.y-uCamT.y))))*texelFetch(uLuzM, ivec2(mod(floor(q3),uGL)), 0).r; ca = textureGrad(uLuz, q3/uGL, vec2(dx.x,-dx.y)/${LOSA}.0/uGL, vec2(dy.x,-dy.y)/${LOSA}.0/uGL).r*wL; }
  { float mc = 1.0-smoothstep(4.0,13.0,pm), an = smoothstep(0.10,0.26,ca); vec3 ac = vec3(0.105,0.104,0.102)*(0.85+0.3*mix(0.5,ru(vEN*0.9),cerca)); col = mix(col, vec3(0.23,0.22,0.205)*(0.8+0.4*mix(0.5,ru(vEN*0.5),cerca)), smoothstep(0.05,0.14,ca)*mc*0.5*(0.35+0.65*urb)); col = mix(col, ac, an*mc*0.78); }
  // plataformas y calles de rodaje como son de verdad
  float asf = 0.0, campo = 0.0, reflec = 0.0; vec3 pav = vec3(0.0);
  if(uAeroC.w > 0.5){ vec2 a = vec2(vEN.x-uAeroC.x, uAeroC.y-vEN.y)/uAeroC.z; if(a.x > 0.0 && a.y > 0.0 && a.x < 1.0 && a.y < 1.0){ vec3 t = texture2D(uAero, a).rgb; float sd = (t.r*255.0-128.0)/8.0; campo = t.b; asf = smoothstep(-px*0.7-0.2, px*0.7+0.2, sd);
      vec3 cc = mix(vec3(0.155,0.153,0.148), vec3(0.265,0.258,0.243), smoothstep(12.5,15.0,sd))*(0.86+0.28*ru(vEN*0.07)); float jt = smoothstep(12.5,15.0,sd)*(1.0-smoothstep(0.12,0.35,pm)); vec2 jq = abs(fract(vEN/6.0)-0.5)*6.0; cc *= 1.0-0.28*jt*smoothstep(2.90,2.96,max(jq.x,jq.y)); cc *= 0.93+0.14*mix(0.5,ru(vEN*3.1),cerca);
      cc = mix(cc, cc*0.7, 0.5*(1.0-smoothstep(1.5,4.5,t.g*21.25)));
      cc = mix(cc, vec3(0.60,0.40,0.03), (1.0-smoothstep(0.16,0.16+px*0.6,t.g*21.25))*min(1.0,0.5/pm)*0.9); pav = cc;
      if(uNoche > 0.01){ reflec = smoothstep(14.0,16.0,sd); } } }
  if(uNP > 6 && uPlat.y > uPlat.x){ vec4 a=uPista[6]; float L=uPista2[6].x; vec2 q2=vEN-a.xy; float s=dot(q2,a.zw), t=dot(q2,vec2(a.w,-a.z)), sg=sign(uPlat.z), ta=t*sg, t0=min(abs(uPlat.z),abs(uPlat.w)), t1=max(abs(uPlat.z),abs(uPlat.w)), tr=t0-70.0;
    if(ta > -40.0 && ta < t1+60.0 && s > -120.0 && s < L+120.0){ float ro=max(linea(ta-tr,11.5,px)*smoothstep(-px,px,s)*smoothstep(-px,px,L-s), 0.0), paso=L/5.0, cs=abs(fract(s/paso)-0.5)*paso; cs=paso*0.5-cs; ro=max(ro, smoothstep(px,-px,min(cs, min(abs(s),abs(L-s)))-10.0)*step(0.0,ta)*step(ta,tr)*step(-10.0,s)*step(s,L+10.0)); float en2=smoothstep(uPlat.x-px,uPlat.x+px,s)*smoothstep(uPlat.y+px,uPlat.y-px,s); float pl=en2*smoothstep(t0-px,t0+px,ta)*smoothstep(t1+px,t1-px,ta); ro=max(ro, en2*step(abs(fract((s-uPlat.x)/400.0)-0.5)*400.0,11.0)*step(tr,ta)*step(ta,t0));
      vec2 jq=abs(fract(vec2(s,t)/7.5)-0.5)*7.5; float jt=(1.0-smoothstep(0.12,0.35,pm))*smoothstep(3.64,3.70,max(jq.x,jq.y)); vec3 cc=mix(vec3(0.150,0.148,0.143), vec3(0.285,0.278,0.262)*(1.0-0.28*jt), pl)*(0.86+0.28*ru(vEN*0.07))*(0.93+0.14*mix(0.5,ru(vEN*3.1),cerca)); cc=mix(cc, vec3(0.60,0.40,0.03), (1.0-pl)*linea(ta-tr,0.15,px)*min(1.0,0.5/pm)*0.9); float v=max(ro,pl); pav=mix(pav,cc,v); asf=max(asf,v); campo=max(campo,0.6*step(-20.0,s)*step(s,L+20.0)*step(ta,t0)); } }
  for(int k=0;k<uNP;k++){ vec4 a=uPista[k], b=uPista2[k]; vec2 q2=vEN-a.xy; float s=dot(q2,a.zw), t=dot(q2,vec2(a.w,-a.z)), L=b.x, W=b.w*0.5; if(abs(t) > W+40.0 || s < -80.0 || s > L+80.0) continue;
    float s2 = min(s, L-s), at = abs(t); campo = max(campo, 0.8);
    float cuerpo = linea(t, W+7.5, px)*smoothstep(-px-60.0, -58.0, s2);
    if(cuerpo > 0.0){
      vec2 dx2=dFdx(vEN), dy2=dFdy(vEN); float lt=max(abs(dot(dx2,vec2(a.w,-a.z)))+abs(dot(dy2,vec2(a.w,-a.z))),0.01), ls=max(abs(dot(dx2,a.zw))+abs(dot(dy2,a.zw)),0.01), kk=float(k), carril=floor(t/7.5);
      float gr = 0.84+0.16*ru(vEN*0.05)+0.20*(ru(vec2(floor(s/141.0+carril*0.37)*5.3,carril*3.7+kk*9.0))-0.5)+0.14*(ru(vec2(s*0.012,t*0.9))-0.5); vec3 c = vec3(0.080,0.080,0.084)*gr*(0.90+0.20*mix(0.5,ru(vEN*5.0),cerca));
      c = mix(c, vec3(0.150,0.147,0.140)*gr, smoothstep(W-0.2,W+0.4,at)); c *= 1.0-0.26*(1.0-smoothstep(0.05,max(0.2,lt),abs(fract(t/7.5+0.5)-0.5)*7.5))*min(1.0,0.25/lt)*step(at,W);
      { float q=s+2.6*ru(vec2(t*0.35,floor(s/37.0)*3.1)); c *= 1.0-0.42*(1.0-smoothstep(0.05,max(0.16,ls),abs(fract(q/37.0)-0.5)*37.0))*min(1.0,0.2/ls)*step(at,W)*step(0.35,ru(vec2(floor(q/37.0)*1.7,carril*2.3))); }
      float h1=(at-3.3)/2.7, h3=t/9.5, ras=mix(0.62, 0.62*ru(vec2(t*2.6,s*0.0065+kk*5.0))+0.55*mix(0.5,ru(vec2(t*8.3,s*0.021)),1.0-smoothstep(0.15,0.7,lt)), 1.0-smoothstep(0.3,1.6,lt)), zona=smoothstep(95.0,360.0,s2)*(1.0-smoothstep(560.0,1250.0,s2));
      float hu = clamp(zona*(0.95*exp(-h1*h1)+0.50*exp(-h3*h3))*ras*1.25,0.0,0.94); c *= 1.0-0.13*exp(-h1*h1); c = mix(c, vec3(0.0155,0.0155,0.0165), hu);
      float bl = linea(at-(W-1.2), 0.45, lt)*step(-1.0,s2);
      { float d=fract(s/60.0)*60.0, da=mix(smoothstep(0.0,max(ls,0.05),d)*(1.0-smoothstep(36.0,36.0+max(ls,0.05),d)),0.6,smoothstep(14.0,40.0,ls)); bl = max(bl, linea(t,0.45,lt)*da*smoothstep(112.0,114.0,s2)); }
      #define EN1(A,B,X,Q) (smoothstep((A)-(Q)*0.5,(A)+(Q)*0.5,X)*(1.0-smoothstep((B)-(Q)*0.5,(B)+(Q)*0.5,X)))
      bl = max(bl, EN1(6.0,51.0,s2,ls)*step(1.5,at)*step(at,W-3.0)*mix(1.0-smoothstep(0.5-lt*0.28,0.5+lt*0.28,abs(fract((at-1.6)/3.15)*2.0-0.5)),0.5,smoothstep(1.6,3.4,lt)));
      bl = max(bl, EN1(300.0,345.0,s2,ls)*EN1(9.0,18.0,at,lt));
      for(int z=0;z<5;z++){ float zs = z==0?150.0:z==1?450.0:z==2?600.0:z==3?750.0:900.0, zn = z==0?3.0:z>2?1.0:2.0; bl = max(bl, EN1(zs,zs+22.5,s2,ls)*step(9.0,at)*step(at,9.0+zn*3.3)*mix(step(fract((at-9.0)/3.3),0.55),0.55,smoothstep(1.2,3.0,lt))); }
      float lado = s < L*0.5 ? 1.0 : -1.0; vec2 nu = vec2((t*lado)/22.0+0.5, (s2-57.0)/44.0);
      if(nu.x>0.0&&nu.x<1.0&&nu.y>0.0&&nu.y<1.0){ float fila = kk*2.0 + (lado>0.0?0.0:1.0); bl = max(bl, textureGrad(uNum, vec2(nu.x, 1.0-(fila + 1.0 - nu.y)/16.0), vec2(lt/22.0,0.0), vec2(0.0,ls/704.0)).r); }
      float gas = smoothstep(0.25,0.6,0.5*ru(vEN*0.9)+0.5*ru(vEN*vec2(3.1,3.7))); c = mix(c, vec3(0.70,0.70,0.68)*(0.87+0.16*ru(vEN*1.3)), bl*mix(0.78,0.98,gas)*(1.0-0.72*hu));
      float ch = step(s2,-2.0); vec2 cv = vec2(at, -s2); c = mix(c, vec3(0.55,0.37,0.03), ch*(1.0-smoothstep(0.45,0.45+px,abs(fract((cv.y-cv.x*0.8)/15.0)-0.5)*15.0))*step(at,W)*0.85);
      pav = mix(pav, c, cuerpo); asf = max(asf, cuerpo); reflec *= 1.0-cuerpo; } }
  luz += uNoche*vec3(1.0,0.86,0.62)*0.055*reflec;
  if(campo > 0.01){ vec3 pasto = mix(vec3(0.135,0.120,0.058), vec3(0.085,0.105,0.036), ru(vEN*0.013))*(0.72+0.55*mix(0.5,ru(vEN*1.7),cerca)); col = mix(col, pasto, campo*(1.0-asf)*(0.25+0.55*cerca)*(1.0-smoothstep(0.35,0.7,dot(cf,vec3(0.33))))); }
  float ag = max(smoothstep(0.42,0.62,cap.b), mar)*(1.0-asf); col = mix(col, pav, asf); n = normalize(mix(n, vec3(0,1,0), max(asf,ag)));
  // sombra de las nubes
  float som = 1.0; { vec2 cs = vEN + vec2(uSol.x,-uSol.z)*max(4100.0-vAlt,0.0)/max(uSol.y,0.10); vec2 su = cs/200000.0+0.5; som = 1.0-0.72*texture2D(uSN, su).r*(1.0-uNoche); }
  float nl = max(dot(n, uSol), 0.0);
  vec3 c = col*(uCSol*nl*som + uCAmb*(0.55+0.45*n.y)*(0.8+0.2*som));
  if(uNoche > 0.01){ float ba = ru(vEN*0.0009), led = smoothstep(0.42,0.58,ru(vEN*0.0006+70.0)); vec3 tono = mix(vec3(1.0,0.50,0.17), vec3(1.0,0.80,0.56), led);
    float ce = 34.0*exp2(floor(max(log2(pm/4.0),0.0))); vec2 id = floor(vEN/ce), fr = (fract(vEN/ce)-0.5) - (vec2(h2(id),h2(id+7.0))-0.5)*0.55; vec2 fj = inverse(mat2(dx,dy)+mat2(1e-5,0.,0.,1e-5))*(fr*ce); float pu = smoothstep(1.5,0.4,length(fj))*2.2;
    float calle = pow(ca,1.35)*2.1; float lejosL = urb*(0.16+0.5*ba)+pow(texture2D(uCapas,uv,1.0).r,2.0)*0.12;
    float br = mix(lejosL*(0.11+2.6*pu), calle*0.10, wL); luz += uNoche*tono*br*(0.55+0.7*ba)*(1.0-asf)*(1.0-ag); }
  c += luz;
  if(ag > 0.01){ vec2 o1 = vEN*0.045+vec2(uT*0.35,uT*0.2), o2 = vEN*0.13-vec2(uT*0.5,-uT*0.3); float am = 1.0/(1.0+pm*0.05); vec3 na = normalize(vec3((ru(o1)-0.5)*0.10+(ru(o2)-0.5)*0.09*am, 1.0, (ru(o1+31.0)-0.5)*0.10+(ru(o2+17.0)-0.5)*0.09*am)); vec3 rf = reflect(dir, na); rf.y = abs(rf.y); float fr = 0.03+0.97*pow(1.0-max(dot(-dir,na),0.0),5.0);
    vec3 w = mix(c, cielo(rf)*(0.75+0.25*som), fr*0.9) + uCSol*som*pow(max(dot(rf,uSol),0.0),300.0)*4.0; c = mix(c, w, ag); }
  float hum = asf*(1.0-ag)*pow(1.0-max(-dir.y,0.0),7.0)*(1.0-uNoche); c = mix(c, cielo(vec3(dir.x,abs(dir.y)+0.05,dir.z))*0.55, hum*0.30*som);
  if(uFaro*uNoche > 0.01){ vec3 fl = vRel-uFaroP; float fd = length(fl); c += col*uNoche*uFaro*vec3(1.25,1.2,1.05)*(2.6*smoothstep(0.90,0.992,dot(fl/fd,uFaroD))/(1.0+fd*fd/4900.0)+0.10*exp(-fd/14.0)); }
  c = bruma(c, dir, dist, vAlt); gl_FragColor = vec4(c,1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export class Mundo {
  constructor(escena) { this.g = new T.Group(); escena.add(this.g); this.pistas = []; }
  async carga(paso) {
    const cu = (n, p) => p.then((x) => { paso(n); return x; });
    const [fina, lejos, suelo, sueloL, capas, aero] = await Promise.all([cu(34, alturas('datos/relieve.webp', 1, F.w, F.h)), cu(6, alturas('datos/lejos.png?m=2', 8, L.w, L.h)), cu(24, imagen('datos/suelo.webp')), cu(3, imagen('datos/lejos.webp?m=2')), cu(10, imagen('datos/capas.webp')), cu(3, fetch('datos/aero.json').then((r) => r.json()))]);
    parcha(fina, F); this.fina = fina; this.lejos = lejos; this.aero = aero;
    const tf = (d, w, h) => { const t = new T.DataTexture(d, w, h, T.RedFormat, T.FloatType); t.minFilter = t.magFilter = T.NearestFilter; t.needsUpdate = true; return t; };
    const ti = this.ti = (b, an = 8) => { const t = new T.Texture(b); t.flipY = false; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.anisotropy = an; t.needsUpdate = true; return t; };
    this.num = document.createElement('canvas'); this.num.width = 256; this.num.height = 16 * 256; this.tNum = new T.CanvasTexture(this.num); this.tNum.flipY = true;
    // relieve sombreado: normales calculadas una vez (solo x y z; la vertical se deduce)
    const nb = new Uint8Array(F.w * F.h * 2), ex = 2 * KX / F.d, ny = 2 * KY / F.d;
    for (let j = 0, k = 0; j < F.h; j++) { const up = Math.max(0, j - 1) * F.w, dn = Math.min(F.h - 1, j + 1) * F.w, y = j * F.w; for (let i = 0; i < F.w; i++, k += 2) { const x = (fina[y + (i ? i - 1 : 0)] - fina[y + (i < F.w - 1 ? i + 1 : i)]) / ex, z = (fina[up + i] - fina[dn + i]) / ny, m = 127.5 / Math.sqrt(x * x + 1 + z * z); nb[k] = x * m + 127.5; nb[k + 1] = z * m + 127.5; } }
    const tn = new T.DataTexture(nb, F.w, F.h, T.RGFormat); tn.unpackAlignment = 1; tn.generateMipmaps = true; tn.minFilter = T.LinearMipmapLinearFilter; tn.magFilter = T.LinearFilter; tn.anisotropy = 8; tn.needsUpdate = true;
    const uno = (f, ...v) => { const t = new T.DataTexture(new Uint8Array(v), 1, 1, f); t.unpackAlignment = 1; t.needsUpdate = true; return t; }; this.nada = uno(T.RedFormat, 0);
    const v4 = () => Array.from({ length: 8 }, () => new T.Vector4());
    this.u = { uFina: { value: tf(fina, F.w, F.h) }, uLejos: { value: tf(lejos, L.w, L.h) }, uPista: { value: v4() }, uPista2: { value: v4() }, uPlat: { value: new T.Vector4() }, uNP: { value: 0 }, uVH: { value: this.nada }, uVF: { value: this.nada }, uVNo: { value: this.nada }, uVC: { value: new T.Vector4() }, uT: { value: 0 }, uSuelo: { value: ti(suelo) }, uSueloL: { value: ti(sueloL, 4) }, uCapas: { value: ti(capas, 4) }, uFoto: { value: this.nada }, uFotoM: { value: this.nada }, uG: { value: 0 }, uCamT: { value: new T.Vector2() }, uLuz: { value: this.nada }, uLuzM: { value: this.nada }, uGL: { value: 0 }, uAero: { value: this.nada }, uAeroC: { value: new T.Vector4() }, uSN: { value: this.nada }, uFaro: { value: 1 }, uNorm: { value: tn }, uNum: { value: this.tNum }, uCamEN: { value: new T.Vector2() },
      uFaroP: { value: new T.Vector3() }, uFaroD: { value: new T.Vector3(0, 0, -1) }, uSol: { value: new T.Vector3(0, 1, 0) }, uCSol: { value: new T.Color() }, uCAmb: { value: new T.Color() }, uCen: { value: new T.Color() }, uHor: { value: new T.Color() }, uTibio: { value: new T.Color() }, uCamAlt: { value: 0 }, uVis: { value: 90000 }, uNoche: { value: 0 } };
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
    const x = this.num.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 256, 4096);
    this.pistas = lista.slice(0, 6).map((p, k) => { const a = aLocal(p.la1, p.lo1), b = aLocal(p.la2, p.lo2), L = Math.hypot(b.e - a.e, b.n - a.n), ue = (b.e - a.e) / L, un = (b.n - a.n) / L, q = { ...p, e0: a.e, n0: a.n, e1: b.e, n1: b.n, L, ue, un, rumbo: Math.atan2(ue, un) }; this._mete(q, k); return q; }); this.base = this.pistas; this.todas = this.pistas; this.ptV = 0;
    this.u.uNP.value = this.pistas.length; this.tNum.needsUpdate = true;
  }
  _mete(p, k) { const x = this.num.getContext('2d'); this.u.uPista.value[k].set(p.e0, p.n0, p.ue, p.un); this.u.uPista2.value[k].set(p.L, p.elev, p.elev, p.ancho); x.textAlign = 'center'; x.textBaseline = 'middle'; [p.id1, p.id2].forEach((id, j) => { const nu = id.replace(/[A-Z]/g, ''), le = id.replace(/[0-9]/g, ''), y0 = (k * 2 + j) * 256; x.fillStyle = '#000'; x.fillRect(0, y0, 256, 256); x.fillStyle = '#fff'; /* la casilla mide 22 x 44 m: 18 m de alto son 105 puntos y a lo ancho todo va al doble */ x.font = '700 146px Arial, sans-serif'; const po = (q, y, k) => { x.save(); x.translate(128, y0 + y); x.scale(k, 1); x.fillText(q, 0, 0); x.restore(); }; if (le) { po(nu, 66, 1.12); po(le, 200, 1.12); } else po(nu, 192, 1.12); }); }
  /** false si ahí hay mar o está pegado a la orilla */
  tierra(n, e) { const V = this.ven, C = this.u.uVC.value; if (!V || C.z <= 0) return true; const i = Math.round((e - C.x) / VE), j = Math.round((C.y - n) / VO); return i < 0 || j < 0 || i >= VN || j >= VN || V.f[(j * VN + i) * 4 + 3] > 131; }
  /** las pistas del aeropuerto de fuera que quede cerca ocupan los dos últimos lugares; lista vacía las quita */
  ponMx(ic, L = []) { if (this.icMx === ic) return; this.icMx = ic; L = L.slice(0, 2); this.pistas = [...this.base, ...L]; L.forEach((p, i) => this._mete(p, 6 + i)); const q = L[0]?.plat; this.plat = q ? L[0] : null; this.u.uPlat.value.set(...(q || [0, 0, 0, 0])); this.u.uNP.value = this.pistas.length; this.tNum.needsUpdate = true; this.ptV++; }
  _bic(d, G, x, y) { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, r = [0, 0, 0, 0]; for (let k = 0; k < 4; k++) { const o = cl(j - 1 + k, 0, G.h - 1) * G.w; r[k] = cub(d[o + cl(i - 1, 0, G.w - 1)], d[o + cl(i, 0, G.w - 1)], d[o + cl(i + 1, 0, G.w - 1)], d[o + cl(i + 2, 0, G.w - 1)], fx); } return cub(r[0], r[1], r[2], r[3], fy); }
  // el mapa trae edificios encima de algunas pistas: esos no se ponen
  enPista(n, e) { if (this.plat) { const p = this.plat, q = p.plat, x = e - p.e0, y = n - p.n0, s = x * p.ue + y * p.un, t = x * p.un - y * p.ue; if (s > -300 && s < p.L + 300 && t > Math.min(q[2], q[3], 0) - 190 && t < Math.max(q[2], q[3], 0) + 190) return true; } for (const p of this.pistas) { const x = e - p.e0, y = n - p.n0, s = x * p.ue + y * p.un; if (s > -90 && s < p.L + 90 && Math.abs(x * p.un - y * p.ue) < p.ancho / 2 + 14) return true; } return false; }
  altura(n, e) {
    const x = (e / KX + LON0 - F.lon) * F.d, y = (F.lat - LAT0 - n / KY) * F.d; const du = suave(0, 56, x) * suave(0, 56, y) * (1 - suave(F.w - 57, F.w - 1, x)) * (1 - suave(F.h - 57, F.h - 1, y));
    let h = 0; if (du < 1) { const V = this.ven, C = this.u.uVC.value; let v = 0, a = 0, b = 0; if (C.z > 0) { a = (e - C.x) / VE; b = (C.y - n) / VO; v = suave(2, 60, a) * suave(2, 60, b) * (1 - suave(VN - 61, VN - 3, a)) * (1 - suave(VN - 61, VN - 3, b)); } if (v < 1) h = Math.max(0, this._bic(this.lejos, L, (e / KX + LON0 - L.lon) * L.d, (L.lat - LAT0 - n / KY) * L.d)); if (v > 0) h += (Math.max(0, this._bic(V.h, V.G, a, b)) - h) * v; } if (du > 0) h += (this._bic(this.fina, F, x, y) - h) * du;
    for (const p of this.pistas) { const a = e - p.e0, b = n - p.n0, s = a * p.ue + b * p.un, t = Math.abs(a * p.un - b * p.ue), dd = Math.hypot(Math.max(-s - 260, s - p.L - 260, 0), Math.max(t - (p.mx ? 1000 : 160), 0)); if (dd < 420) { const q = 1 - dd / 420; h += (p.elev - h) * q * q * (3 - 2 * q); } }
    return h;
  }
  // losas de cerca: G = 8 (computadora) o 4 (celular)
  fotos(rend, G) { if (this.foto?.G === G) return; this.foto?.libera(); this.rend = rend; const f = this.foto = new Losas(rend, 'datos/s', G, false), u = this.u; u.uFoto.value = f.t; u.uFotoM.value = f.m; u.uG.value = G; if (this.luz) { this.luz.libera(); this.luz = null; u.uGL.value = 0; } }
  async _aero(cam) { let m = null, d0 = 9000; for (const [k, a] of Object.entries(this.aero)) { const d = Math.hypot(a.x0 + a.t / 2 - cam.e, a.y1 - a.t / 2 - cam.n); if (d < d0) { d0 = d; m = k; } } if (!m || m === this.ae) return; this.ae = m; try { const b = await imagen(`datos/aero/${m}.webp`); if (this.ae !== m) return; const a = this.aero[m], u = this.u, v = u.uAero.value; this.far?.azules(b, a); u.uAero.value = this.ti(b, 8); u.uAeroC.value.set(a.x0, a.y1, a.t, 1); if (v !== this.nada) v.dispose(); } catch { this.ae = null; } }
  /** abre el resto de México: espera a que esté lista la ventana alrededor de ese punto */
  async mexico(e, n) { this.ven ||= new Ventana(this); this.fuera = true; await this.ven.pon(e, n); }
  valle() { this.fuera = false; this.u.uVC.value.z = 0; this.ponMx(null); }
  mueve(cam, dt = 0) { if (this.fuera) this.ven.mueve(cam.e, cam.n); this.u.uCamEN.value.set(cam.e, cam.n); this.u.uCamAlt.value = cam.u; if (this.foto) { const u = this.u; this.foto.mueve(cam.e, cam.n, dt); u.uCamT.value.copy(this.foto.cam); if (!this.luz && (u.uNoche.value > .25 || cam.agl < 2500 && this.foto.s.some((q) => q.ok))) { const l = this.luz = new Losas(this.rend, 'datos/n', this.foto.G, true); u.uLuz.value = l.t; u.uLuzM.value = l.m; u.uGL.value = l.G; } if (this.luz) { this.luz.on = u.uNoche.value > .02 || cam.agl < 2500; this.luz.mueve(cam.e, cam.n, dt); } this._aero(cam); }
    for (const m of this.niveles) { const c = m.material.uniforms.uCelda.value * 2; m.material.uniforms.uCentro.value.set(Math.round(cam.e / c) * c, Math.round(cam.n / c) * c); } }
}
// México fuera del Valle: cuadros de 2 grados (datos/mx) que se juntan en una ventana de 1024 puntos por lado. Se rearma cada medio grado.
// Relieve de Global Map (GSI de Japón e ISCGM) y foto Blue Marble de la NASA; los hace traspaso/datos/mexico.py.
export class Ventana {
  constructor(m) { this.m = m; this.G = { w: VN, h: VN }; this.h = new Float32Array(VN * VN); this.f = new Uint8Array(VN * VN * 4); this.no = new Uint8Array(VN * VN * 2); this.q = new Map(); this.T = 480; const u = m.u;
    const tx = (d, fo, ti, li) => { const t = new T.DataTexture(d, VN, VN, fo, ti); t.unpackAlignment = 1; t.minFilter = li ? T.LinearMipmapLinearFilter : T.NearestFilter; t.magFilter = li ? T.LinearFilter : T.NearestFilter; t.generateMipmaps = !!li; if (li) t.anisotropy = 8; return t; };
    this.tH = u.uVH.value = tx(this.h, T.RedFormat, T.FloatType, 0); this.tF = u.uVF.value = tx(this.f, T.RGBAFormat, T.UnsignedByteType, 1); this.tN = u.uVNo.value = tx(this.no, T.RGFormat, T.UnsignedByteType, 1); this.v = 0; }
  async hay() { return this.li ||= new Set(await (await fetch('datos/mx/lista.json')).json()); }
  async trae(k) { let c = this.q.get(k); if (c) return c; c = (async () => { const S = this.T, [h, f] = await Promise.all(['h', 'f'].map(async (l) => { const b = await imagen(`datos/mx/${l}${k}.webp`), o = document.createElement('canvas'); o.width = o.height = S; const x = o.getContext('2d', { willReadFrequently: true }); x.drawImage(b, 0, 0); b.close?.(); return x.getImageData(0, 0, S, S).data; })); const H = new Uint16Array(S * S), F = new Uint8Array(S * S * 4); for (let i = 0; i < H.length; i++) { const j = i * 4; H[i] = (h[j] * 256 + h[j + 1]) * 2; F[j] = f[j]; F[j + 1] = f[j + 1]; F[j + 2] = f[j + 2]; F[j + 3] = h[j + 2]; } return { H, F }; })(); this.q.set(k, c); c.catch(() => this.q.delete(k)); return c; }
  /** arma la ventana con centro en ese punto; mientras llega lo nuevo se sigue viendo la de antes */
  async pon(e, n) { const lo = Math.round((LON0 + e / KX) * 2) / 2, la = Math.round((LAT0 + n / KY) * 2) / 2, g = VN / VD / 2, i0 = Math.round((lo - g) * VD), j0 = Math.round((la + g) * VD), S = this.T, id = lo + '_' + la; if (this.id === id) { if (this.ok === id && this.m.fuera) this.m.u.uVC.value.z = 1; await this.va; if (this.m.fuera && this.c) this.m.u.uVC.value.z = 1; return; } this.id = id; const hay = await this.hay(), L = []; for (let y = Math.ceil(j0 / S) * 2; y * VD > j0 - VN; y -= 2) for (let x = Math.floor(i0 / S) * 2; x * VD < i0 + VN; x += 2) { const k = x + '_' + y; L.push([k, x * VD - i0, j0 - y * VD, hay.has(k)]); }
    let U = []; return this.va = Promise.all([this.m.urbe?.trae(), ...L.map(([k, , , si]) => si ? this.trae(k) : null)]).then(([u0, ...R]) => { U = u0 || []; if (this.id !== id) return; const { h, f, no } = this; for (let i = 0; i < h.length; i++) { h[i] = 0; const j = i * 4; f[j] = 13; f[j + 1] = 32; f[j + 2] = 49; f[j + 3] = 0; }
      R.forEach((c, i) => { if (!c) return; const [, dx, dy] = L[i], x0 = Math.max(0, dx), x1 = Math.min(VN, dx + S), y0 = Math.max(0, dy), y1 = Math.min(VN, dy + S); if (x1 <= x0) return; for (let y = y0; y < y1; y++) { const o = (y - dy) * S + x0 - dx, w = x1 - x0; h.set(c.H.subarray(o, o + w), y * VN + x0); f.set(c.F.subarray(o * 4, (o + w) * 4), (y * VN + x0) * 4); } });
      if (this.m.urbe) this.m.urbe.tine(f, VN, U, (e) => (LON0 + e / KX) * VD - i0, (q) => j0 - (LAT0 + q / KY) * VD);
      for (let y = 0, k = 0; y < VN; y++) { const a = (y ? y - 1 : 0) * VN, b = (y < VN - 1 ? y + 1 : y) * VN, r = y * VN; for (let x = 0; x < VN; x++, k += 2) { const X = (h[r + (x ? x - 1 : 0)] - h[r + (x < VN - 1 ? x + 1 : x)]) / (2 * VE), Z = (h[a + x] - h[b + x]) / (2 * VO), m = 127.5 / Math.sqrt(X * X + 1 + Z * Z); no[k] = X * m + 127.5; no[k + 1] = Z * m + 127.5; } }
      this.tH.needsUpdate = this.tF.needsUpdate = this.tN.needsUpdate = true; this.v++; this.m.u.uVC.value.set((i0 / VD + .5 / VD - LON0) * KX, (j0 / VD - .5 / VD - LAT0) * KY, this.m.fuera ? 1 : 0, 0); this.c = [lo, la]; this.ok = id; const usa = new Set(L.map((q) => q[0])); for (const k of this.q.keys()) if (!usa.has(k)) this.q.delete(k); }, () => { this.id = null; }); }
  mueve(e, n) { const lo = LON0 + e / KX, la = LAT0 + n / KY; if (!this.c || Math.max(Math.abs(lo - this.c[0]), Math.abs(la - this.c[1])) > .55) this.pon(e, n); }
}
