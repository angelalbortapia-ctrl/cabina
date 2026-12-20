// Cabina: geometría del cielo compartida por la vista de cámara, el domo sin cámara y el predictor de webcams.
// Todo en grados y metros. Se prueba con `node --test tests/` sin navegador.
(function (root) {
'use strict';
const R = 6371008.8;                 // radio medio de la Tierra (m)
const R_EF = R * 4 / 3;              // radio efectivo con refracción estándar (k = 4/3)
const FT = 0.3048;
const rad = (d) => d * Math.PI / 180, deg = (r) => r * 180 / Math.PI;
const n360 = (a) => ((a % 360) + 360) % 360;
const dAng = (a, b) => { const d = n360(a - b); return d > 180 ? d - 360 : d; }; // a − b en (−180, 180]

// distancia sobre el suelo (m) y acimut verdadero desde el observador
function suelo(la1, lo1, la2, lo2) {
  const p1 = rad(la1), p2 = rad(la2), dp = p2 - p1, dl = rad(lo2 - lo1);
  const h = Math.sin(dp / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) ** 2;
  const d = 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
  const y = Math.sin(dl) * Math.cos(p2), x = Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl);
  return { d, az: d < 0.5 ? 0 : n360(deg(Math.atan2(y, x))) };
}
// Dónde ver un avión: acimut verdadero, elevación con curvatura y refracción (caída ≈ d² / 2·R_ef),
// distancia oblicua y si queda arriba del horizonte.
// obs: {la, lo, hM (m sobre el mar)}; av: {la, lo, altFt (ft, null = sin dato)}
function mirada(obs, av) {
  const { d, az } = suelo(obs.la, obs.lo, av.la, av.lo);
  const h = (av.altFt == null ? 0 : av.altFt * FT) - (obs.hM || 0);
  const caida = d * d / (2 * R_EF);
  const v = h - caida;
  const el = d < 0.5 ? (v >= 0 ? 90 : -90) : deg(Math.atan2(v, d));
  return { az, el, distM: d, oblicuaM: Math.hypot(d, v), caidaM: caida, arriba: el > 0 };
}
// Proyección a pantalla con modelo de cámara estenopeica.
// cam: {rumbo (verdadero, centro de la imagen), pitch (elevación del centro, °), roll (°, + horario), fovH, fovV (°), W, H}
// Devuelve null si el punto está detrás de la cámara (nunca se dibuja invertido al frente).
function proyecta(az, el, cam) {
  const a = rad(az), e = rad(el);
  const p = [Math.cos(e) * Math.sin(a), Math.cos(e) * Math.cos(a), Math.sin(e)];
  let f, r, u;
  if (cam.f) ({ f, r, u } = cam);
  else {
    // sin sensores: cámara nivelada con rumbo y elevación dados
    const ca = rad(cam.rumbo), ce = rad(cam.pitch || 0);
    f = [Math.cos(ce) * Math.sin(ca), Math.cos(ce) * Math.cos(ca), Math.sin(ce)];
    r = [Math.cos(ca), -Math.sin(ca), 0];
    u = [-Math.sin(ce) * Math.sin(ca), -Math.sin(ce) * Math.cos(ca), Math.cos(ce)];
  }
  const dot = (x, y) => x[0] * y[0] + x[1] * y[1] + x[2] * y[2];
  const zf = dot(p, f);
  if (zf <= 1e-6) return null;                 // detrás de la cámara: nunca se dibuja al frente invertido
  const xr = dot(p, r) / zf, yu = dot(p, u) / zf;
  const tx = Math.tan(rad(cam.fovH / 2)), ty = Math.tan(rad(cam.fovV / 2));
  const x = cam.W / 2 + xr / tx * cam.W / 2, y = cam.H / 2 - yu / ty * cam.H / 2;
  return { x, y, dentro: x >= 0 && x <= cam.W && y >= 0 && y <= cam.H };
}
// Flecha en el borde hacia un avión fuera del cuadro: ángulo en pantalla (0 = arriba, horario)
function flechaBorde(az, el, cam) {
  const a = rad(az), e = rad(el), p = [Math.cos(e) * Math.sin(a), Math.cos(e) * Math.cos(a), Math.sin(e)];
  let f, r, u;
  if (cam.f) ({ f, r, u } = cam); else { const b = proyBase(cam); f = b.f; r = b.r; u = b.u; }
  const dot = (x, y) => x[0] * y[0] + x[1] * y[1] + x[2] * y[2];
  return n360(deg(Math.atan2(dot(p, r), dot(p, u))));
}
function proyBase(cam) {
  const ca = rad(cam.rumbo), ce = rad(cam.pitch || 0);
  return { f: [Math.cos(ce) * Math.sin(ca), Math.cos(ce) * Math.cos(ca), Math.sin(ce)], r: [Math.cos(ca), -Math.sin(ca), 0], u: [-Math.sin(ce) * Math.sin(ca), -Math.sin(ce) * Math.cos(ca), Math.cos(ce)] };
}
// suavizado circular independiente de los cuadros por segundo: alfa por cada 16.7 ms
function suaviza(prev, nuevo, alfa, dtMs) {
  if (prev == null || !isFinite(prev)) return nuevo;
  const a = 1 - Math.pow(1 - alfa, Math.max(0, dtMs) / 16.7);
  return n360(prev + dAng(nuevo, prev) * a);
}
function suavizaLin(prev, nuevo, alfa, dtMs) {
  if (prev == null || !isFinite(prev)) return nuevo;
  const a = 1 - Math.pow(1 - alfa, Math.max(0, dtMs) / 16.7);
  return prev + (nuevo - prev) * a;
}
// Orientación del teléfono → base de la cámara trasera en coordenadas Este-Norte-Arriba.
// Matriz W3C R = Rz(alpha)·Rx(beta)·Ry(gamma). La cámara mira hacia −Z del teléfono.
// iOS: alpha no apunta al norte; se usa webkitCompassHeading (magnético, horario) como alpha = 360 − rumbo.
// Android: deviceorientationabsolute ya trae alpha absoluto (antihorario), que es justo lo que pide la matriz.
// angulo = screen.orientation.angle: decide qué lado del teléfono es "arriba" en la pantalla.
// Se devuelven vectores (no ángulos) para que el suavizado no salte en 359° → 0°.
function orientacion(ev, angulo) {
  let alpha = ev.alpha, fuente;
  if (ev.webkitCompassHeading != null && isFinite(ev.webkitCompassHeading)) { alpha = 360 - ev.webkitCompassHeading; fuente = 'ios'; }
  else fuente = ev.absolute ? 'absoluto' : 'relativo';
  if (alpha == null || ev.beta == null || ev.gamma == null) return null;
  const a = rad(alpha), b = rad(ev.beta), g = rad(ev.gamma);
  const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cg = Math.cos(g), sg = Math.sin(g);
  const c0 = [ca * cg - sa * sb * sg, sa * cg + ca * sb * sg, -cb * sg];   // eje X del teléfono (derecha)
  const c1 = [-sa * cb, ca * cb, sb];                                      // eje Y (arriba en vertical)
  const c2 = [ca * sg + sa * sb * cg, sa * sg - ca * sb * cg, cb * cg];   // eje Z (sale de la pantalla)
  const f = [-c2[0], -c2[1], -c2[2]];
  const neg = (v) => [-v[0], -v[1], -v[2]];
  const ang = ((angulo || 0) % 360 + 360) % 360;
  const [r, u] = ang === 90 ? [neg(c1), c0] : ang === 180 ? [neg(c0), neg(c1)] : ang === 270 ? [c1, neg(c0)] : [c0, c1];
  return base({ f, r, u, fuente });
}
// rumbo y elevación del centro de la imagen a partir de la base
function base(o) {
  const { f } = o;
  return Object.assign(o, { rumbo: n360(deg(Math.atan2(f[0], f[1]))), pitch: deg(Math.asin(Math.max(-1, Math.min(1, f[2])))) });
}
// gira la base alrededor de la vertical: declinación magnética y ajuste manual de rumbo (grados, + = al este)
function giraBase(o, d) {
  const k = rad(d), c = Math.cos(k), s = Math.sin(k);
  const g = (v) => [v[0] * c + v[1] * s, -v[0] * s + v[1] * c, v[2]];
  return base({ f: g(o.f), r: g(o.r), u: g(o.u), fuente: o.fuente });
}
// suaviza la base (vectores) y la vuelve ortonormal
function suavizaBase(prev, nueva, alfa, dtMs) {
  if (!prev) return nueva;
  const a = 1 - Math.pow(1 - alfa, Math.max(0, dtMs) / 16.7);
  const mez = (x, y) => [x[0] + (y[0] - x[0]) * a, x[1] + (y[1] - x[1]) * a, x[2] + (y[2] - x[2]) * a];
  const nor = (v) => { const m = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / m, v[1] / m, v[2] / m]; };
  const cruz = (x, y) => [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]];
  const f = nor(mez(prev.f, nueva.f)), u0 = mez(prev.u, nueva.u);
  const r = nor(cruz(f, u0)), u = nor(cruz(r, f));
  return base({ f, r, u, fuente: nueva.fuente });
}
// Campo de visión de la cámara trasera según el acercamiento: 1× ≈ 69° del lado largo en teléfonos comunes.
function fov(zoom, ancho, alto) {
  const largo = Math.min(120, 2 * deg(Math.atan(Math.tan(rad(69 / 2)) / (zoom || 1))));
  const tl = Math.tan(rad(largo / 2)), asp = Math.min(ancho, alto) / Math.max(ancho, alto);
  const corto = 2 * deg(Math.atan(tl * asp));
  return ancho >= alto ? { fovH: largo, fovV: corto } : { fovH: corto, fovV: largo };
}
// Predictor de paso para una cámara fija: extrapola 180 s con velocidad y rumbo.
// cam: {la, lo, hM, az, fovH, fovV, elMin?}; av: {la, lo, altFt, gs (kt), trk (°), vs (ft/min)}
function predicePaso(cam, av, o = {}) {
  const seg = o.seg ?? 180, paso = o.paso ?? 2, v = (av.gs || 0) * 1852 / 3600;
  if (av.trk == null || !(v > 0)) return null;
  const centroEl = cam.el ?? Math.max(cam.fovV / 2 - 2, 0);
  let entra = null, sale = null, mejor = null;
  for (let t = 0; t <= seg; t += paso) {
    const dm = v * t, dLat = dm * Math.cos(rad(av.trk)) / R, dLon = dm * Math.sin(rad(av.trk)) / (R * Math.cos(rad(av.la)));
    const p = { la: av.la + deg(dLat), lo: av.lo + deg(dLon), altFt: av.altFt == null ? null : av.altFt + (av.vs || 0) * t / 60 };
    const m = mirada(cam, p);
    const dx = dAng(m.az, cam.az), dy = m.el - centroEl;
    const en = Math.abs(dx) <= cam.fovH / 2 && Math.abs(dy) <= cam.fovV / 2 && m.el >= (cam.elMin ?? 0) && m.distM <= (o.maxM ?? 60000);
    if (en) { if (entra == null) entra = t; sale = t; const k = Math.abs(dx) + Math.abs(dy); if (!mejor || k < mejor.k) mejor = { k, t, el: m.el, distM: m.distM }; }
    else if (entra != null) break;
  }
  if (entra == null) return null;
  return { entra, alCentro: mejor.t, dura: sale - entra + paso, el: mejor.el, distM: mejor.distM };
}
const G = { R, R_EF, suelo, mirada, proyecta, flechaBorde, suaviza, suavizaLin, orientacion, giraBase, suavizaBase, proyBase, fov, predicePaso, dAng, n360 };
if (typeof module !== 'undefined' && module.exports) module.exports = G;
else root.GeoCielo = G;
})(typeof self !== 'undefined' ? self : this);
