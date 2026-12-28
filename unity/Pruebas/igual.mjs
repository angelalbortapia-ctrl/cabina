// los mismos mandos en el modelo de siempre: escribe el estado cada segundo para compararlo con el de C#
import { Avion, B738, atmosfera } from '../../vuela/js/vuelo.js'; const DT = 1 / 120, L = [];
const corre = (nom, ini, m, viento) => { const a = new Avion({ suelo: () => 2230, atm: (h) => atmosfera(h, 2230, 20), viento: () => viento }, B738); a.masa = 62000; a.pon({ ...ini, real: 1 }); if (ini.alt == null) a.ctl.park = false; for (let i = 0; i < 120 * 60; i++) { m(a.ctl, i * DT); a.paso(DT); if (i % 120 === 119) L.push([nom, (i + 1) / 120, ...a.pos, ...a.v, ...a.q, a.o.ias, a.eng[0].np, a.flap, a.aero]); } };
corre('sale', {}, (c, t) => { c.gas = 1; c.flaps = .45; c.comp = .06; c.cabeceo = t > 32 && t < 45 ? .35 : 0; c.timon = 0; c.tren = t > 50 ? 0 : 1; }, [3, -2, 0]);
corre('aire', { alt: 5000, vel: 180, cab: .03, gas: .5, rumbo: 1 }, (c, t) => { c.alabeo = t > 5 && t < 8 ? .4 : t > 20 && t < 23 ? -.4 : 0; c.gas = t > 30 ? .1 : .5; c.cabeceo = t > 40 ? .2 : 0; c.timon = t > 50 ? .1 : 0; c.paso = t > 35 ? .5 : 1; }, [0, 8, 0]);
corre('cae', { alt: 6000, vel: 130, cab: .10, gas: .0 }, (c, t) => { c.cabeceo = .7; c.flaps = 1; }, [0, 0, 0]);
corre('frena', { vel: 70 }, (c, t) => { c.park = false; c.freno = t > 3 ? .7 : 0; c.gas = 0; c.flaps = 1; c.timon = t > 5 && t < 7 ? .2 : 0; }, [0, 0, 0]);
console.log(L.map((l) => l.join(' ')).join('\n'));
