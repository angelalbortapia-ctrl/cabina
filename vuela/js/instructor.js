// El instructor: enseña la maniobra, suelta los mandos y los toma si se pone feo. Todo por escrito.
const KT = .514444, D2R = Math.PI / 180, nf = (n) => Math.round(n).toLocaleString('es-MX');
// lo que dice mientras vuela él
export const DICE = { frenando: 'Quito el gas y voy jalando poco a poco para no bajar.', bocina: '<em>La bocina.</em> Sigo jalando hasta que la nariz se caiga sola.', recupera: 'Suelto la palanca, <em>gas a fondo</em>, alas parejas. Y hasta que vuele, subo.', carrera: 'Gas a fondo. Corrijo con toques cortos para no salirme del centro.', rota: 'A 55 nudos jalo suave. El avión se va solo, no hay que arrancarlo.', sube: 'Subo a 74 nudos. Si jalo más la nariz, subo menos.', cruzado: 'Viro a la izquierda con 20 grados de alabeo y sigo subiendo.', cola: 'Paralelo a la pista, a 1,000 pies. Bajo el gas a la mitad y nivelo.', base: 'Pasé el umbral: quito gas, <em>flaps 10</em> y bajo a 75 nudos.', entra: 'Base y a final: <em>flaps 20</em>. Volteo a ver la pista antes de virar.', ruta: 'Voy al siguiente aro.', final: '<em>65 nudos</em>. La nariz lleva la velocidad y el gas lleva la bajada.', redondeo: 'Ya sobre la pista: quito el gas y dejo que se siente sola.', frena: 'Palanca atrás, derecho y freno suave.', cangrejo: 'Dejo la nariz metida en el viento para no irme de lado.', endereza: 'Pedal para enderezar y el ala del lado del viento <em>abajo</em>.', redondeoX: 'Toca primero la llanta del lado del viento.' };
// en el King las velocidades y los flaps son otros
export const DICE_K = { rota: 'A 95 nudos jalo suave. El avión se va solo, no hay que arrancarlo.', sube: 'Subo a 125 nudos. Si jalo más la nariz, subo menos.', base: 'Pasé el umbral: quito gas, <em>flaps de aproximación</em> y bajo a 129 nudos.', entra: 'Base y a final: <em>tren abajo</em>. Volteo a ver la pista antes de virar.', final: '<em>110 nudos</em>. La nariz lleva la velocidad y el gas lleva la bajada.' };
export class Instructor {
  constructor(av, pil) { this.av = av; this.pil = pil; this.lim(); }
  lim() { this.modo = null; this.t = 0; this.nota = ''; this.tn = 0; this.L = []; this.demo = false; this.fuera = 0; this.gra = 0; }
  dice(h, s = 5) { this.nota = h; this.tn = s; }
  ensena() { this.demo = true; this.f = ''; this.modo = 'demo'; this.pil.toma(); this.dice('<b>Vuela el instructor.</b> Mira y no toques; para tomarla tú, agarra la palanca.', 5); }
  suelta(h = '<b>Es tuyo.</b>') { this.modo = null; this.demo = false; this.gra = 4; this.dice(h, 4); }
  // qué está mal ahora mismo; null si vas bien
  peligro(c) { const o = this.av.o, k = o.ias / KT, al = Math.abs(o.ala) / D2R, p = c.p; if (o.tierra || this.av.tAire < 3 || this.gra > 0) return null; let s = 0, t = 0; if (p) { const a = this.av.pos[1] - p.e0, b = this.av.pos[0] - p.n0; s = a * p.ue + b * p.un; t = a * p.un - b * p.ue; } const pistaC = p && s > -1500 && s < p.L + 100 && Math.abs(t) < 160;
    if (al > (o.agl < 300 ? 36 : 52)) return `Ibas con ${nf(al)}° de alabeo. ${o.agl < 300 ? 'Tan cerca del suelo, 30° es el tope.' : 'Así el avión se cae aunque tenga motor: 30° es el tope.'}`;
    if (o.agl < 16 && al > 15) return `Ibas a tocar con un ala ${nf(al)}° abajo. Cerca del suelo, alas parejas.`;
    if (!c.perdida && (o.perdida > .3 || k < this.av.A.vk(47) && o.agl > 14)) return `Ibas a ${nf(k)} nudos y ya no quería volar. Bajé la nariz y metí gas.`;
    if (o.vs < -2 && o.agl > 8 && o.agl / -o.vs < (pistaC ? 0 : 6)) return `Bajabas a ${nf(-o.vs / .3048 * 6)}0 pies por minuto y el suelo ya estaba cerca.`;
    if (pistaC && o.agl < 40 && o.vs < -5) return `En final bajabas a ${nf(-o.vs / .3048 * 6)}0 pies por minuto. Se mete gas antes, no al último.`;
    if (pistaC && o.agl < 14 && s > -60 && Math.abs(t) > p.ancho / 2 + 6) return 'Ibas a tocar fuera de la pista. Si no estás alineado, te vas al aire.';
    if (c.terreno && o.agl < 90 && c.terreno(16) > o.alt + 15) return 'El cerro subía más rápido que nosotros. En montaña se voltea antes.';
    return null; }
  // devuelve true mientras él lleva los mandos
  paso(dt, c) { this.tn -= dt; this.gra -= dt; if (this.modo === 'demo') { const f = this.pil.mueve(dt, c); if (f !== this.f && !(this.f === 'sube' && (f === 'rota' || f === 'carrera'))) { this.f = f; if ((this.av.A.rey && DICE_K[f] || DICE[f])) this.dice('<b>Vuela el instructor.</b> ' + (this.av.A.rey && DICE_K[f] || DICE[f]), 30); } return true; }
    if (this.modo === 'salva') { this.t += dt; this.pil.salva(dt, c.motor, c.monte); const o = this.av.o; if (this.t > 4 && Math.abs(o.ala) < .12 && o.ias > this.av.A.vk(c.motor ? 64 : 60) * KT && (!c.motor || o.vs > .3 && o.agl > (c.enFinal ? 45 : 90)) || this.t > 45) { if (c.enFinal && c.motor && c.otra && this.fuera < 2) { this.fuera++; this.modo = null; c.otra(); } else this.suelta('<b>Es tuyo.</b> ' + (c.motor ? `Busca ${this.av.A.vk(74)} nudos y vuelve a la ruta.` : 'Sigue a 68 nudos.')); } return true; }
    if (!c.on || this.av.roto) return false; const m = this.peligro(c); if (!m) return false; this.modo = 'salva'; this.t = 0; this.pil.toma(); this.L.push({ t: c.t, n: 'Instructor', d: m, w: 30 }); this.dice('<b>La tengo yo.</b> ' + m, 9); return true; }
}
