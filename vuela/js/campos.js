// Los aeropuertos de cerca: torre de control y aviones parados en las posiciones reales de sus plataformas.
// Las terminales y hangares ya vienen con los edificios.
import * as T from '../lib187/three.module.min.js';
import { funde, jet, lin, tinte } from './aviones.js';
const GR = lin('#b9b6ae'), BL = lin('#e4e2dc'), VI = lin('#1d2a38'), OS = lin('#6d6f72');
const COLAS = ['#17375e', '#7a1fa2', '#17375e', '#4f9a2c', '#17375e', '#7a1fa2', '#c8102e', '#4f9a2c'], CHICOS = ['#26344a', '#8a2f2f', '#5b6670', '#2f5d4a'];
// torre: [pista, avance, lado]
export const TORRE = { MMMX: ['05L', 1130, -560, 52], MMTO: ['15', 2050, 520, 32], MMCB: ['03', 1450, 330, 22], MMPB: ['17', 1750, 360, 24], MMSM: ['04C', 2250, -520, 60] };
export class Campos {
  constructor(escena, mundo, conPlano) { this.L = []; this.esc = escena; const jets = COLAS.map((c) => jet(c)), chicos = CHICOS.map((c) => jet(c));
    for (const [ic, a] of Object.entries(mundo.aero)) { const e0 = a.x0 + a.t / 2, n0 = a.y1 - a.t / 2, [pi, s, t, alto] = TORRE[ic], p = mundo.pistas.find((q) => q.ic === ic && q.id1 === pi); if (!p) continue; const pz = [], ch = [], lu = []; let k = 7;
      for (const [e, n, h, gr] of a.P) { k = (k * 16807) % 2147483647; if (gr && conPlano) continue; const r = k / 2147483647, L = gr ? (r < .18 ? 62 : r < .8 ? 38 : 42) : (r < .7 ? 15 + r * 8 : 27), g = (gr ? jets : chicos)[k % (gr ? 8 : 4)].clone(); g.scale(L, L, L); g.rotateY(-h); g.translate(e - e0, mundo.altura(n, e) - p.elev + L * .092, -(n - n0)); (gr ? pz : ch).push(g); }
      const te = p.e0 + p.ue * s + p.un * t - e0, tn = p.n0 + p.un * s - p.ue * t - n0; const cil = (r1, r2, h, y, c) => tinte(new T.CylinderGeometry(r1, r2, h, 16).translate(te, y, -tn), c); pz.push(cil(4.2, 5.6, alto, alto / 2, GR), cil(9, 5, 5, alto + 2, BL), cil(8.4, 7.2, 4.4, alto + 6.6, VI), cil(9, 8.6, 1.2, alto + 9.4, BL), cil(.18, .18, 9, alto + 14, OS)); lu.push([te, alto + 19, -tn]);
      const gr = new T.Group(), mt = new T.MeshStandardMaterial({ vertexColors: true, roughness: .55, side: T.DoubleSide }), mc = ch.length ? new T.Mesh(funde(ch), mt) : null; gr.add(new T.Mesh(funde(pz), mt)); if (mc) gr.add(mc);
      for (const [e, n] of a.P) if ((k = (k * 16807) % 2147483647) % 3 === 0) lu.push([e - e0, 14, -(n - n0)]); const lp = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(lu.flat(), 3)), lz = new T.Points(lp, new T.PointsMaterial({ color: '#ffe2b4', size: 3.6, sizeAttenuation: false, toneMapped: false, transparent: true })); gr.add(lz); escena.add(gr); this.L.push({ ic, mc, e0, n0, y: p.elev, g: gr, lz }); } }
  /** aeropuertos de fuera del Valle: la torre y los coches del estacionamiento. Lo demás lo pone aeropuerto.js */
  mx(a) { if (!a || this.L.some((c) => c.ic === a.ic)) return; const p = a.P[0], [s0, s1, ta, tb] = a.plat, sg = Math.sign(ta), t1 = Math.max(Math.abs(ta), Math.abs(tb)), pz = [], La = s1 - s0, me = (s0 + s1) / 2; let k = 11; const az = () => (k = (k * 16807) % 2147483647) / 2147483647;
    // local: x a la derecha de la pista, z hacia atrás; después todo gira con la pista
    const cil = (r1, r2, h, s, t, y, c) => { const g = new T.CylinderGeometry(r1, r2, h, 18); g.translate(t * sg, y + h / 2, -s); pz.push(tinte(g.toNonIndexed(), c)); }, LT = Math.min(La * .62, 760);
    for (let i = 0; i < 90; i++) { const c = lin(['#e8e8e6', '#2c2f34', '#8a1f1f', '#9aa1a8', '#24405e'][(az() * 5) | 0]), x = (t1 + 102 + ((i / 30) | 0) * 9) * sg, z = -(me - LT * .4 + (i % 30) * LT * .8 / 30); for (const [w, h, d, y] of [[4.4, .8, 1.8, .3], [2.3, .6, 1.55, 1.1]]) { const g = new T.BoxGeometry(w, h, d); g.translate(x, y + h / 2, z); pz.push(tinte(g.toNonIndexed(), y > 1 ? VI : c)); } }
    const [st, tt, al] = a.torre, S = sg * tt; cil(3.8, 5.2, al, st, S, 0, GR); cil(8.6, 4.8, 4.6, st, S, al - .4, BL); cil(8, 6.8, 4.2, st, S, al + 4.2, VI); cil(8.8, 8.4, 1.1, st, S, al + 8.4, BL); cil(.18, .18, 8, st, S, al + 9.5, OS); const lu = [S * sg, al + 18, -st];
    const g = funde(pz); g.rotateY(-p.rumbo); const gr = new T.Group(); gr.add(new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: .6, side: T.DoubleSide }))); const lp = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(lu, 3)); lp.rotateY(-p.rumbo); const lz = new T.Points(lp, new T.PointsMaterial({ color: '#ffe2b4', size: 3.6, sizeAttenuation: false, toneMapped: false, transparent: true })); lz.visible = false; gr.add(lz); this.esc.add(gr); this.L.push({ ic: a.ic, mc: null, e0: p.e0, n0: p.n0, y: p.elev, g: gr, lz }); }
  /** en el campo que tiene vida los aviones chicos los pone Vida, mejor hechos */
  chicos(ic) { for (const c of this.L) if (c.mc) c.mc.visible = c.ic !== ic; }
  luz(noche) { this.L.forEach((c) => { c.lz.visible = noche > .3; }); }
  mueve(C) { for (const { e0, n0, y, g } of this.L) { const x = e0 - C.e, z = -(n0 - C.n), d = Math.hypot(x, z); g.visible = d < 22000; g.position.set(x, y - C.u - d * d * 7.85e-8, z); } }
}
