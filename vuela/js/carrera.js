// La carrera: cuatro pasos que se ganan volando. Lo que ya habías volado cuenta.
export const PASOS = [
  { id: 'pri', t: 'Primer vuelo', v: ['pri'], min: 60, d: 'El instructor despega de Toluca, te suelta los mandos y tú la aterrizas.', gana: 'Ya volaste tu primer avión.' },
  { id: 'solo', t: 'Primer solo', v: ['cir'], min: 70, d: 'Un circuito completo en Cuernavaca, tú solo. Si el instructor tiene que meterse, no cuenta.', gana: 'Volaste solo. Eso no se olvida.' },
  { id: 'ruta', t: 'Primera ruta', v: ['r-cue', 'r-pue'], min: 65, d: 'De Toluca a otro aeropuerto, cruzando la sierra y con lo que salga en el camino.', gana: 'Saliste de un aeropuerto y llegaste a otro.' },
  { id: 'examen', t: 'Examen', v: ['per', 'cue', 'cru'], min: 70, d: 'Tres maniobras seguidas: pérdida, motor apagado y viento cruzado. Las tres con 70 o más.', gana: 'Aprobaste. Aquí ya eres piloto privado.' } ];
export function carrera(mem) { const c = mem.carrera ||= {}, m = mem.mejor || {}; // lo de antes de que existiera la carrera
  if (!c.v) { c.v = 1; if ((mem.hist || []).length || m.cir) c.pri ||= { n: Math.max(60, m.mex || 0, m.cir || 0), t: 0 }; if (m.cir >= 70) c.solo ||= { n: m.cir, t: 0 }; }
  const i = PASOS.findIndex((p) => !c[p.id]); return { c, i, hechos: PASOS.filter((p) => c[p.id]).length, sig: PASOS[i] || null }; }
// después de cada vuelo; devuelve el paso que se acaba de ganar
export function cuenta(mem, vuelo, r) { const { c, sig } = carrera(mem); if (!sig || r.n == null || !sig.v.includes(vuelo)) return null; if (sig.id === 'solo' && r.ayudas) return null; if (sig.id === 'examen') { const e = c.ex ||= {}; if (r.n >= sig.min && !r.ayudas) e[vuelo] = r.n; else { c.ex = {}; return null; } if (!sig.v.every((v) => e[v])) return null; c.examen = { n: Math.round(sig.v.reduce((a, v) => a + e[v], 0) / 3), t: Date.now() }; return sig; } if (r.n < sig.min) return null; c[sig.id] = { n: r.n, t: Date.now() }; return sig; }
export const sigVuelo = (mem) => { const { c, sig } = carrera(mem); if (!sig) return null; return sig.id === 'examen' ? sig.v.find((v) => !c.ex?.[v]) || sig.v[0] : sig.v[0]; };
