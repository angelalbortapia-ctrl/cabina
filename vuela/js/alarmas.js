// Lo que el avión te avisa: qué suena y cuándo. Aquí solo se decide; el sonido lo hace sonido.js.
// Las frases son las del equipo de la 172S y del King Air (Garmin y Collins). Los límites de terreno siguen la forma de la norma
// de estos equipos (TSO-C151: mientras más bajo, menos caída se permite), con números aproximados.
const KT = .514444, FT = .3048;
/** caída permitida en pies por minuto a cierta altura: [aviso, alarma] */
export const caida = (agl) => [1000 + agl * 1.63, 1480 + agl * 2.31];
export class Alarmas {
  constructor() { this.nuevo(); }
  nuevo() { this.ya = {}; this.t = 0; this.max = 0; this.alto = null; this.arm5 = false; this.armM = false; this.av0 = null; this.kap = false; this.sel = null; this.tr = new Map(); this.cu = {}; }
  puede(k, cada) { if ((this.ya[k] ?? -1e9) + cada > this.t) return false; this.ya[k] = this.t; return true; }
  /** x: { o, rey, tren, flap, avisos, kap: {on, alt}, vne, pista: metros a la pista más cercana, fin: en final, ils, delante: altura del terreno adelante a 12 y 25 s, traf: [{id, d, dh}] }.
      Regresa lo que toca oír: { voz, tono } */
  paso(dt, x) { this.t += dt; const o = x.o, L = [], agl = o.agl / FT, fpm = o.vs / FT * 60, kt = o.ias / KT, di = (voz, cada, tono) => { if (this.puede(voz, cada)) L.push({ voz, tono }); };
    // piloto automático que se suelta y altura que se acerca a la que pediste
    if (this.kap && !x.kap.on) L.push({ tono: 'suelta' }); if (x.kap.on) { const d = Math.abs(o.alt / FT - x.kap.alt); if (this.sel !== x.kap.alt) { this.sel = x.kap.alt; this.lej = d > 1000; } if (d > 1000) this.lej = true; else if (this.lej && d < 1000) { this.lej = false; L.push({ tono: 'altura' }); } } this.kap = x.kap.on;
    // luz maestra: suena una vez por cada aviso nuevo del tablero
    { const a = x.avisos || [], n = []; /* tiene que durar: en ralentí la presión de vacío y los volts bajan un momento */ for (const q of a) { this.cu[q] = (this.cu[q] || 0) + dt; if (this.av0 && this.cu[q] > (/MOTOR/.test(q) ? .3 : 5) && !this.av0.has(q)) { this.av0.add(q); if (!(o.tierra && /VAC|VOLT|GEN/.test(q)) && this.puede('t' + q, 120)) n.push(q); } } for (const q in this.cu) if (!a.includes(q)) { this.cu[q] = 0; this.av0?.delete(q); } if (n.length) { const rojo = n.some((q) => /MOTOR|ACEITE|ITT/.test(q)); L.push({ tono: rojo ? 'maestra' : 'aviso', que: n[0] }); } this.av0 ||= new Set(a); }
    if (o.tierra) { this.max = 0; this.arm5 = this.armM = false; this.alto = null; return L; }
    const vne = x.vne; if (kt > vne) di(x.rey ? 'over' : 'air', 5, 'veloz');
    this.max = Math.max(this.max, agl); if (agl > 700) { this.arm5 = true; this.armM = true; }
    if (Math.abs(o.ala) > .87 && agl > 60 && x.rey) di('bank', 5);
    // terreno, de lo más urgente a lo menos; en final a la pista no estorba
    const [c, w] = caida(agl), cerca = x.pista < 9000 && x.fin, del = x.delante; let u = false;
    if (agl < 2450 && -fpm > w && agl > 25) { di('pull', 2.2, 'pull'); u = true; }
    else if (!x.fin && x.pista > 3500 && del && del[0] > o.alt - 20 && o.vs < 6) { di('pull', 2.6, 'pull'); u = true; }
    else if (agl < 2450 && -fpm > c && agl > 25) { u = true; if ((this.du = (this.du || 0) + dt) > .5) di('sink', 3.5); }
    else if (!x.fin && x.pista > 3500 && del && del[1] > o.alt - 35 && o.vs < 4) { di('terr', 6); u = true; }
    if (!u) { this.du = 0;
      if (x.rey && x.tren < .5 && agl < 500 && fpm < -200 && kt < 180) di('gear', 4);
      else if (x.rey && x.flap < .1 && x.tren > .9 && agl < 170 && agl > 60 && fpm < -250 && kt < 150) di('flaps', 6);
      // después de despegar no se pierde altura
      if (this.max < 700 && this.max > 60) { this.alto = Math.max(this.alto ?? 0, o.alt / FT); if (this.alto - o.alt / FT > Math.max(25, this.max * .12) && fpm < -150 && x.gas > .6) di('dont', 4); }
      if (this.arm5 && agl < 500 && fpm < -80) { this.arm5 = false; L.push({ voz: '500' }); }
      if (this.armM && x.ils && cerca && agl < 200 && fpm < -80) { this.armM = false; L.push({ voz: 'min' }); }
      for (const q of x.traf || []) if (agl > 400 && q.d < 1850 && Math.abs(q.dh) < 260 && (this.tr.get(q.id) ?? -1e9) + 45 < this.t) { this.tr.set(q.id, this.t); if (this.puede('traf', 12)) L.push({ voz: 'traf' }); }
    }
    return L; }
}
