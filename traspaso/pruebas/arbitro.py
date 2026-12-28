# python3 traspaso/pruebas/arbitro.py : la Cessna de la app contra la c172p de JSBSim (pip install jsbsim), solo para comparar cómo responde. No se copia nada de ahí.
import jsbsim, json, subprocess, numpy as np
f = jsbsim.FGFDMExec(None); f.set_debug_level(0); f.load_model('c172p'); f.set_dt(1 / 120); R = {}
def pon(kt, h=3000):
    f['ic/h-sl-ft'] = h; f['ic/vc-kts'] = kt; f['ic/gamma-deg'] = 0; f['ic/psi-true-deg'] = 0; f['ic/phi-deg'] = 0; f['propulsion/engine[0]/set-running'] = 1; f['fcs/mixture-cmd-norm'] = .9; f['fcs/throttle-cmd-norm'] = .7; f.run_ic(); f['propulsion/engine[0]/set-running'] = 1
    try: f['simulation/do_simple_trim'] = 1
    except Exception as e: print('sin compensar', e)
def corre(s, fn): L = []; [(fn(t / 120), f.run(), L.append([t / 120, f['velocities/p-rad_sec'], f['attitude/theta-rad'], f['velocities/vc-kts'], f['attitude/phi-rad'], f['aero/beta-deg'], f['velocities/q-rad_sec'], f['position/h-sl-ft']])) for t in range(int(s * 120))]; return np.array(L)
pon(100); a0 = f['fcs/aileron-cmd-norm']; L = corre(1.5, lambda t: f.set_property_value('fcs/aileron-cmd-norm', 1.)); R['alabeo con todo el alerón (grados/s)'] = np.degrees(L[:, 1].max()); R['tarda en llegar al 63% (s)'] = L[np.argmax(L[:, 1] > .63 * L[:, 1].max()), 0]
pon(100); e0 = f['fcs/elevator-cmd-norm']; L = corre(120, lambda t: f.set_property_value('fcs/elevator-cmd-norm', e0 - (.15 if t < 1 else 0))); v = L[600:, 3] - np.mean(L[600:, 3]); c = np.flatnonzero((v[:-1] < 0) & (v[1:] >= 0)); R['sube y baja sola: periodo (s)'] = float(np.mean(np.diff(c))) / 120 if len(c) > 1 else None
pon(100); L = corre(1, lambda t: f.set_property_value('fcs/elevator-cmd-norm', e0 - .2)); R['cabeceo con 20% de palanca, 1 s (grados)'] = np.degrees(L[-1, 2] - L[0, 2])
J = json.loads(subprocess.check_output(['node', __file__.replace('arbitro.py', 'arbitro.mjs')]))
for k, v in R.items(): print(k.ljust(44), 'JSBSim', None if v is None else round(float(v), 2), ' app', round(J.get(k) or 0, 2))
