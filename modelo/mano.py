# La mano izquierda en el cuerno del volante, su antebrazo con manga y reloj, y las piernas del piloto. Formas propias:
# cápsulas fundidas con unión suave y convertidas a malla. Marco del volante (tablero.py): x derecha, y arriba, z hacia el piloto.
from base import *
from skimage.measure import marching_cubes
PIEL = lin('#c08f6c'); UNA = lin('#d9ae93')
def adelgaza(v, f, n, parte):
    """quita caras donde la forma es casi plana (Blender) y vuelve a tomar la normal del punto más cercano"""
    from scipy.spatial import cKDTree
    me = bpy.data.meshes.new('m'); me.from_pydata([tuple(p) for p in v], [], [tuple(int(i) for i in t) for t in f]); ob = bpy.data.objects.new('m', me); bpy.context.scene.collection.objects.link(ob); d = ob.modifiers.new('d', 'DECIMATE'); d.ratio = parte; dg = bpy.context.evaluated_depsgraph_get(); dg.update(); e = ob.evaluated_get(dg).to_mesh(); e.calc_loop_triangles(); V = np.array([q.co[:] for q in e.vertices]); F = np.array([t.vertices[:] for t in e.loop_triangles]); bpy.data.objects.remove(ob); w = 1 / cKDTree(v).query(V, 6)[0].clip(1e-5); i = cKDTree(v).query(V, 6)[1]; N = (n[i] * w[..., None]).sum(1); return V, F, N / np.linalg.norm(N, axis=1, keepdims=True).clip(1e-9)
def funde(caps, paso, k=.006, extra=None, queda=.34):
    """caps: (a, b, ra, rb). Regresa vértices, caras y normales de la unión suave"""
    A = np.array([c[0] for c in caps], float); B = np.array([c[1] for c in caps], float); R = np.array([max(c[2], c[3]) for c in caps]); lo = np.minimum(A, B).min(0) - R.max() - .006; hi = np.maximum(A, B).max(0) + R.max() + .006
    ej = [np.arange(l, h, paso) for l, h in zip(lo, hi)]; X = np.stack(np.meshgrid(*ej, indexing='ij'), -1); S = np.zeros(X.shape[:3])
    for a, b, ra, rb in caps:
        a, b = np.array(a, float), np.array(b, float); d = b - a; t = np.clip(((X - a) @ d) / max(d @ d, 1e-9), 0, 1); S += np.exp(-(np.linalg.norm(X - (a + t[..., None] * d), axis=-1) - (ra + (rb - ra) * t)) / k)
    D = -k * np.log(S + 1e-30); D = extra(X, D) if extra else D; v, f, n, _ = marching_cubes(D, 0, spacing=(paso,) * 3); q = v[f]; fu = (q.mean(1) - q.mean((0, 1))); n = -n if (n[f].mean(1) * np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0])).sum(1).mean() * np.einsum('ij,ij->i', q[:, 0], np.cross(q[:, 1], q[:, 2])).sum() < 0 else n; return adelgaza(v + lo, f, n, queda)   # las normales, siempre hacia afuera
CX, CZ = -.1215, .0155; MU = np.array([CX - .040, -.012, CZ + .078])                # centro del cuerno y muñeca
def mano():
    c, s = lambda t: math.cos(math.radians(t)), lambda t: math.sin(math.radians(t)); P = lambda t, r, y: np.array([CX + r * c(t), y, CZ + r * s(t)]); L = []; un = []
    for y, r, al in ((.0800, .0088, 1.), (.0600, .0092, 1.04), (.0405, .0088, 1.), (.0225, .0076, .92)):
        g = .0185 + r * .86; K = P(198, g + .0135, y + .003); I = P(262, g + .0045, y + .001); J = P(322, g + .001, y - .001); T = P(8, g - .0005, y - .002); L += [(K, I, r * 1.10, r * 1.02), (I, J, r * 1.0, r * .93), (J, T, r * .93, r * .80)]; un.append((T, r)); w = MU + [0, (y - .05) * .42, (.05 - y) * .12]; L.append((K, K * .45 + w * .55, r * 1.22, .0155)); L.append((K * .45 + w * .55, MU, .0155, .0200))
    b, m, e, t = np.array([CX - .030, .012, CZ + .046]), np.array([CX - .021, .046, CZ + .040]), np.array([CX - .008, .072, CZ + .034]), np.array([CX + .004, .094, CZ + .0295]); L += [(MU, b, .020, .0165), (b, m, .0165, .0125), (m, e, .0122, .0108), (e, t, .0106, .0086), (MU, MU + [-.010, -.020, .036], .0235, .0245)]
    v, f, n = funde(L, .0031, .0042); m = Malla(); p = v[f]; q = n[f]; ce = p.mean(1); ti = np.tile(np.array([*PIEL, 13, .52, 0]), (len(f), 1)); u = np.linalg.norm(ce - (t + [.001, .006, .0075]), axis=1) < .0068; ti[u] = [*UNA, 13, .28, 0]   # uña del pulgar
    nu = np.zeros(len(f)); 
    for (K, I, r, _) in [L[i * 5] for i in range(4)]: nu = np.maximum(nu, np.exp(-(np.linalg.norm(ce - K, axis=1) / (r * 1.3)) ** 2))
    ti[:, 0] *= 1 + .06 * nu; ti[:, 1] *= 1 - .07 * nu; ti[:, 2] *= 1 - .09 * nu; m.tri(p, q, (0, 0, 0, 0, 0, 0)); m.A[-1] = ti[:len(m.A[-1])]; return m
def brazo():
    """antebrazo a lo largo de +z desde la muñeca: piel, reloj y manga con doblez"""
    v, f, n = funde([((0, 0, -.020), (0, 0, .11), .0240, .0300), ((0, 0, .11), (0, -.004, .20), .0300, .0370)], .0045, .004); v = v * [1.10, .92, 1]; m = Malla(); m.tri(v[f], n[f], (*PIEL, 13, .55, 0)); az = (*lin('#dfe3e7'), 16, .85, 0); G = []; k = 40
    for z, r in ((.098, .0330), (.0965, .0385), (.100, .0405), (.108, .0400), (.126, .0395), (.134, .0410), (.150, .0405), (.170, .0425), (.186, .0420), (.205, .0445), (.240, .0455), (.290, .0490), (.360, .0530)): w = np.arange(k) / k * 2 * PI; o = 1 + .022 * np.sin(w * 3 + z * 60) * (z > .11) + .012 * np.sin(w * 7 - z * 90) * (z > .11); G.append(np.c_[r * o * np.cos(w) * 1.07, r * o * np.sin(w) * .94, np.full(k, z)])
    m.junta(rejilla(np.array(G), az, cv=True, tope=50)); ne = (*lin('#141517'), 0, .55, 0); ac = (*lin('#b7bcc1'), 0, .25, .9); G = []
    for z, r in ((.034, .0268), (.0335, .0290), (.0545, .0302), (.055, .0280)): w = np.arange(k) / k * 2 * PI; G.append(np.c_[r * np.cos(w) * 1.10, r * np.sin(w) * .95, np.full(k, z)])
    m.junta(rejilla(np.array(G), ne, cv=True, tope=40)); rl = torno([(.0205, 0), (.0210, .006), (.0195, .0090), (.0170, .0092), (.0168, .0080), (0, .0080)], (0, 0, 0), ac, 'y', 36, 35); ca = torno([(.0168, .0083), (0, .0083)], (0, 0, 0), (*lin('#0a0c10'), 0, .12, 0), 'y', 32); bl = (*lin('#eeeae0'), 0, .5, 0); rl.junta(ca)
    for g in range(12): a = math.radians(g * 30); rl.junta(caja((math.cos(a) * .0138, .0086, math.sin(a) * .0138), (.0014, .0006, .0014) if g % 3 else (.0026, .0006, .0026), bl, .0002))
    for a, l in ((-1.2, .008), (.4, .012)): rl.junta(caja((math.cos(a) * l / 2, .0088, math.sin(a) * l / 2), (l, .0006, .0011), bl, .0002, rot((0, 1, 0), -math.degrees(a))))
    return m.junta(rl.mueve(rot((0, 0, 1), 28), (-.0130, .0245, .0440)))
def piernas(sx=.105, ab=-.250, z0=.62, z1=.02):
    """muslos y rodillas en pantalón oscuro, en el marco del tablero"""
    L = []
    for s in (-1, 1): k = np.array([s * sx * 1.12, ab - .005, z1]); L += [((s * sx * .80, ab - .035, z0), k, .088, .064), (k, (s * sx, ab - .30, z1 - .19), .060, .048)]
    v, f, n = funde(L, .019, .014); q = v * [1, 1, 1]; o = .0020 * (np.sin(q[:, 2] * 70 + q[:, 0] * 40) + np.sin(q[:, 2] * 41 - q[:, 0] * 90)); v = v + n * o[:, None]; m = Malla(); p = v[f]; m.tri(p, suaves(p, 80), (*lin('#2a3140'), 16, .92, 0)); return m
