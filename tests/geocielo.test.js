const test = require('node:test');
const assert = require('node:assert');
const G = require('../geocielo.js');
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b}`);
const obs = { la: 19.4326, lo: -99.1332, hM: 2240 };
const CAM = { rumbo: 0, pitch: 10, fovH: 60, fovV: 80, W: 400, H: 800 };

test('avión exactamente al norte: acimut 0° y no 360°', () => {
  const m = G.mirada(obs, { la: 19.6, lo: -99.1332, altFt: 20000 });
  assert.ok(m.az < 0.01 || m.az > 359.99); near(G.dAng(m.az, 0), 0, 0.01, 'az');
  const p = G.proyecta(m.az, m.el, { ...CAM, rumbo: 359.9 });
  assert.ok(p && p.dentro, 'con la cámara a 359.9° el avión al norte queda al centro'); near(p.x, 200, 2, 'x');
});
test('avión en el cenit: elevación 90°', () => {
  const m = G.mirada(obs, { la: obs.la, lo: obs.lo, altFt: 15000 });
  assert.equal(m.el, 90);
  const p = G.proyecta(m.az, m.el, { ...CAM, pitch: 90 });
  assert.ok(p && p.dentro); near(p.y, 400, 1, 'centro');
});
test('avión detrás de la cámara: no se proyecta al frente invertido', () => {
  const m = G.mirada(obs, { la: 19.2, lo: -99.1332, altFt: 20000 }); // al sur
  near(m.az, 180, 0.1, 'az sur');
  assert.equal(G.proyecta(m.az, m.el, { ...CAM, rumbo: 0 }), null);
  assert.equal(G.proyecta(m.az, m.el, { ...CAM, rumbo: 80 }), null, 'a 100° de diferencia tampoco');
});
test('curvatura con refracción k = 4/3 a 50 km', () => {
  const d = 50000, caida = d * d / (2 * G.R_EF);
  near(caida, 147.2, 0.5, 'caída en metros');
  const lo = -99.1332 + 50000 / (G.R * Math.cos(19.4326 * Math.PI / 180)) * 180 / Math.PI;
  const m = G.mirada({ la: 19.4326, lo: -99.1332, hM: 0 }, { la: 19.4326, lo, altFt: 0 });
  near(m.distM, 50000, 60, 'distancia'); near(m.caidaM, 147.2, 1, 'caída');
  assert.ok(m.el < 0 && !m.arriba, 'un objeto al nivel del suelo a 50 km queda bajo el horizonte');
});
test('avión a nivel del suelo junto a ti: casi en el horizonte', () => {
  const m = G.mirada(obs, { la: 19.44, lo: -99.1332, altFt: obs.hM / 0.3048 });
  near(m.el, 0, 0.1, 'elevación');
});
test('base de la cámara desde la orientación del teléfono', () => {
  const o = G.orientacion({ alpha: 0, beta: 90, gamma: 0, absolute: true }, 0);
  near(o.rumbo, 0, 0.01, 'vertical mirando al norte'); near(o.pitch, 0, 0.01, 'horizonte');
  const i = G.orientacion({ webkitCompassHeading: 250, alpha: 17, beta: 90, gamma: 0 }, 0);
  near(i.rumbo, 250, 0.01, 'iOS usa el rumbo de la brújula'); assert.equal(i.fuente, 'ios');
  const a = G.orientacion({ alpha: 90, beta: 90, gamma: 0, absolute: true }, 0);
  near(a.rumbo, 270, 0.01, 'Android: alpha antihorario');
  const t = G.orientacion({ alpha: 0, beta: 120, gamma: 0, absolute: true }, 0);
  near(t.pitch, 30, 0.01, 'inclinado hacia el cielo');
  const g = G.giraBase(o, 4.2); near(g.rumbo, 4.2, 0.01, 'declinación al este');
  const s = G.suavizaBase(G.giraBase(o, 359), G.giraBase(o, 1), 0.2, 16.7);
  assert.ok(s.rumbo > 359 || s.rumbo < 1, 'el suavizado no cruza por 180° al pasar de 359° a 1°');
});
test('campo de visión según el acercamiento', () => {
  const a = G.fov(1, 1080, 1920), b = G.fov(2, 1080, 1920), c = G.fov(0.5, 1080, 1920);
  near(a.fovV, 69, 0.01, '1× lado largo'); assert.ok(b.fovV < a.fovV && c.fovV > a.fovV); assert.ok(a.fovH < a.fovV);
});
test('predictor de paso por una cámara fija', () => {
  const cam = { la: 19.4326, lo: -99.1332, hM: 2240, az: 90, fovH: 60, fovV: 40, el: 15 };
  // avión al sur-este que vuela al norte a 250 kt y 9,000 ft
  const r = G.predicePaso(cam, { la: 19.35, lo: -99.06, altFt: 9000, gs: 250, trk: 0, vs: 0 });
  assert.ok(r, 'entra en cuadro'); assert.ok(r.entra >= 0 && r.alCentro >= r.entra && r.dura > 0);
  assert.equal(G.predicePaso(cam, { la: 19.35, lo: -99.3, altFt: 9000, gs: 250, trk: 180 }), null, 'uno que va al oeste y lejos no pasa');
});
