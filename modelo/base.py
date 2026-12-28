# Piezas para armar la avioneta: superficies, recortes, normales, sombra horneada y archivo de salida.
# Medidas en metros: x derecha, y arriba, z hacia la cola. Corre con el Python que trae `bpy` (pip install bpy).
import bpy, math, json, struct, numpy as np
from mathutils import Vector
from mathutils.geometry import delaunay_2d_cdt
from mathutils.bvhtree import BVHTree
PI = math.pi
def lin(h):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c)
def cl(x, a=0., b=1.): return max(a, min(b, x))
def ss(a, b, x): t = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
class Pchip:  # cúbica monótona: sin ondas entre medidas
    def __init__(s, x, y):
        s.x = np.array(x, float); s.y = np.array(y, float); h = np.diff(s.x); d = np.diff(s.y) / h; m = np.zeros_like(s.y)
        for i in range(1, len(x) - 1):
            if d[i - 1] * d[i] > 0: w1, w2 = 2 * h[i] + h[i - 1], h[i] + 2 * h[i - 1]; m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i])
        m[0], m[-1] = d[0], d[-1]; s.m = m; s.h = h
    def __call__(s, q):
        q = np.asarray(q, float); i = np.clip(np.searchsorted(s.x, q, side='right') - 1, 0, len(s.x) - 2); h = s.h[i]; t = np.clip((q - s.x[i]) / h, 0, 1); a = 1 - t
        return s.y[i] * a * a * (1 + 2 * t) + s.y[i + 1] * t * t * (3 - 2 * t) + h * s.m[i] * t * a * a - h * s.m[i + 1] * t * t * a

class Malla:
    """caras sueltas con normal por esquina; al final se juntan los vértices iguales"""
    def __init__(s): s.P = []; s.N = []; s.A = []; s.UV = []
    def tri(s, p, n, a, uv=None):  # p, n: (k,3,3)  a: (r, g, b lineal, código, rugosidad, metal)
        p = np.asarray(p, float).reshape(-1, 3, 3); n = np.asarray(n, float).reshape(-1, 3, 3); ar = np.linalg.norm(np.cross(p[:, 1] - p[:, 0], p[:, 2] - p[:, 0]), axis=1); ok = ar > 1e-10; p, n = p[ok], n[ok]
        # que la cara mire a donde miran sus normales
        c = np.cross(p[:, 1] - p[:, 0], p[:, 2] - p[:, 0]); f = (c * n.sum(1)).sum(1) < 0; p[f] = p[f][:, [0, 2, 1]]; n[f] = n[f][:, [0, 2, 1]]
        s.P.append(p); s.N.append(n); s.A.append(np.tile(np.array(a, float), (len(p), 1)))
        if uv is not None: uv = np.asarray(uv, float).reshape(-1, 3, 2)[ok]; uv[f] = uv[f][:, [0, 2, 1]]; s.UV.append(uv)
        return s
    def junta(s, *o):
        for m in o: s.P += m.P; s.N += m.N; s.A += m.A; s.UV += m.UV
        return s
    def arr(s): return np.concatenate(s.P), np.concatenate(s.N), np.concatenate(s.A)
    def espejo(s):
        m = Malla(); f = np.array([-1, 1, 1.]); m.P = [(p * f)[:, [0, 2, 1]] for p in s.P]; m.N = [(n * f)[:, [0, 2, 1]] for n in s.N]; m.A = [a.copy() for a in s.A]; m.UV = [u[:, [0, 2, 1]] for u in s.UV]; return m
    def reves(s): s.P = [p[:, [0, 2, 1]] for p in s.P]; s.N = [-n[:, [0, 2, 1]] for n in s.N]; return s
    def mueve(s, R=None, t=(0, 0, 0)):
        R = np.eye(3) if R is None else np.asarray(R, float); s.P = [p @ R.T + np.asarray(t, float) for p in s.P]; Ni = np.linalg.inv(R).T; s.N = [n @ Ni.T for n in s.N]; s.N = [n / np.linalg.norm(n, axis=-1, keepdims=True).clip(1e-9) for n in s.N]; return s
def rot(eje, g):
    a = np.asarray(eje, float); a /= np.linalg.norm(a); t = math.radians(g); K = np.array([[0, -a[2], a[1]], [a[2], 0, -a[0]], [-a[1], a[0], 0]]); return np.eye(3) + math.sin(t) * K + (1 - math.cos(t)) * K @ K
def suaves(p, tope=40):
    """normales suaves salvo en aristas más cerradas que «tope» grados"""
    p = np.asarray(p, float).reshape(-1, 3, 3); fn = np.cross(p[:, 1] - p[:, 0], p[:, 2] - p[:, 0]); ar = np.linalg.norm(fn, axis=1, keepdims=True).clip(1e-14); u = fn / ar
    k = np.round(p.reshape(-1, 3) * 2e4).astype(np.int64); _, inv = np.unique(k, axis=0, return_inverse=True); inv = inv.reshape(-1); orden = np.argsort(inv, kind='stable'); lim = np.flatnonzero(np.r_[True, np.diff(inv[orden]) > 0, True]); n = np.zeros((len(p) * 3, 3)); ct = math.cos(math.radians(tope)); e1 = p[:, [1, 2, 0]] - p; e2 = p[:, [2, 0, 1]] - p; an = np.arccos(np.clip((e1 * e2).sum(-1) / (np.linalg.norm(e1, axis=-1) * np.linalg.norm(e2, axis=-1)).clip(1e-14), -1, 1)).reshape(-1)
    for a, b in zip(lim[:-1], lim[1:]):
        L = orden[a:b]; f = L // 3; U = u[f]; W = (U @ U.T > ct) * an[L][None, :]; n[L] = W @ U
    return (n / np.linalg.norm(n, axis=1, keepdims=True).clip(1e-9)).reshape(-1, 3, 3)
def malla(p, a, tope=40): m = Malla(); p = np.asarray(p, float).reshape(-1, 3, 3); return m.tri(p, suaves(p, tope), a)
def rejilla(G, a, cu=False, cv=False, tope=40, tapa0=False, tapa1=False):
    """G[i][j] puntos; cu/cv cierran; tapas en los extremos de i"""
    G = np.asarray(G, float); n, m, _ = G.shape; T = []
    I = range(n if cu else n - 1); J = range(m if cv else m - 1)
    for i in I:
        for j in J: A, B, C, D = G[i][j], G[(i + 1) % n][j], G[(i + 1) % n][(j + 1) % m], G[i][(j + 1) % m]; T += [[A, B, C], [A, C, D]]
    T = np.array(T); c = G.reshape(-1, 3).mean(0)
    for q, on in ((G[0], tapa0), (G[-1], tapa1)):
        if on: o = q.mean(0); T = np.concatenate([T, [[o, q[j], q[(j + 1) % m]] if on > 0 else [o, q[(j + 1) % m], q[j]] for j in range(m)]])
    return orienta(T, a, tope)
def orienta(T, a, tope=40):
    """pieza cerrada: caras hacia afuera (propaga la orientación por aristas y revisa el volumen)"""
    T = np.asarray(T, float).reshape(-1, 3, 3); ar = np.linalg.norm(np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]), axis=1); T = T[ar > 1e-10]; k = np.round(T.reshape(-1, 3) * 2e4).astype(np.int64); _, inv = np.unique(k, axis=0, return_inverse=True); F = inv.reshape(-1, 3); M = {}
    for i, f in enumerate(F):
        for j in range(3): M.setdefault(frozenset((f[j], f[(j + 1) % 3])), []).append(i)
    vis = np.zeros(len(F), bool); F = F.copy()
    for s in range(len(F)):
        if vis[s]: continue
        vis[s] = True; pila = [s]; grupo = [s]
        while pila:
            i = pila.pop(); f = F[i]
            for j in range(3):
                a0, b0 = f[j], f[(j + 1) % 3]
                L = M[frozenset((a0, b0))]
                if len(L) != 2: continue
                q = L[0] if L[1] == i else L[1]
                if vis[q]: continue
                g = F[q]; mismo = any(g[t] == a0 and g[(t + 1) % 3] == b0 for t in range(3))
                if mismo: F[q] = g[[0, 2, 1]]; T[q] = T[q][[0, 2, 1]]
                vis[q] = True; pila.append(q); grupo.append(q)
        t = T[grupo]; c = t.reshape(-1, 3).mean(0); v = np.einsum('ij,ij->i', t[:, 0] - c, np.cross(t[:, 1] - c, t[:, 2] - c)).sum()
        if v < 0: T[grupo] = t[:, [0, 2, 1]]
    m = Malla(); return m.tri(T, suaves(T, tope), a)
def tubo(ruta, r, a, k=14, tope=50, tapas=True):
    """tubo por una ruta de puntos; r número o lista"""
    R = np.asarray(ruta, float); n = len(R); r = np.broadcast_to(np.asarray(r, float), (n,)); t = np.gradient(R, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True); u = np.cross(t[0], [0, 1, 0] if abs(t[0][1]) < .9 else [1, 0, 0]); u /= np.linalg.norm(u); G = []
    for i in range(n): u = u - t[i] * (u @ t[i]); u /= np.linalg.norm(u); w = np.cross(t[i], u); G.append([R[i] + r[i] * (math.cos(q) * u + math.sin(q) * w) for q in np.arange(k) / k * 2 * PI])
    return rejilla(G, a, cv=True, tope=tope, tapa0=tapas, tapa1=tapas)
def curva(pts, n=10):
    """Catmull-Rom por los puntos"""
    P = np.asarray(pts, float); Q = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); S = []
    for i in range(1, len(Q) - 2):
        for t in np.arange(n) / n: a, b, c, d = Q[i - 1:i + 3]; S.append(b + .5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a))))
    return np.array(S + [P[-1]])
def bola(c, r, a, k=20, n=12):
    r = np.broadcast_to(np.asarray(r, float), (3,)); G = [[np.array([math.sin(f) * math.cos(t), math.cos(f), math.sin(f) * math.sin(t)]) for t in np.arange(k) / k * 2 * PI] for f in np.linspace(0, PI, n + 1)]; G = np.array(G); m = rejilla(np.asarray(c) + G * r, a, cv=True, tope=80); return m
def torno(perfil, c, a, eje='x', k=32, tope=35):
    """perfil [(radio, a lo largo)] que gira alrededor de un eje"""
    G = []
    for r, h in perfil:
        q = []
        for t in np.arange(k) / k * 2 * PI: u, v = r * math.cos(t), r * math.sin(t); q.append({'x': (h, u, v), 'y': (u, h, v), 'z': (u, v, h)}[eje])
        G.append(q)
    return rejilla(np.asarray(G) + np.asarray(c), a, cv=True, tope=tope)
def caja(c, d, a, r=.006, R=None, seg=2):
    """caja con cantos redondos"""
    d = np.asarray(d, float) / 2; r = min(r, d.min() * .98); n = 1 if d.min() < .03 else seg; T = []
    for ax in range(3):
        u, v = (ax + 1) % 3, (ax + 2) % 3
        def lad(L): e = L - r; return np.r_[-e - r * np.cos(np.arange(n + 1) / n * PI / 2) * 1, e + r * np.sin(np.arange(n + 1) / n * PI / 2)] if n else np.array([-L, L])
        # malla de cada cara proyectada al redondeo
        for s in (-1, 1):
            U = np.concatenate([-(d[u] - r) - r * np.tan(np.linspace(PI / 4, 0, n + 1)), (d[u] - r) + r * np.tan(np.linspace(0, PI / 4, n + 1))]); V = np.concatenate([-(d[v] - r) - r * np.tan(np.linspace(PI / 4, 0, n + 1)), (d[v] - r) + r * np.tan(np.linspace(0, PI / 4, n + 1))]); G = np.zeros((len(U), len(V), 3)); G[..., ax] = s * d[ax]; G[..., u] = U[:, None]; G[..., v] = V[None, :]
            q = np.clip(G, -(d - r), d - r); w = G - q; w /= np.linalg.norm(w, axis=-1, keepdims=True).clip(1e-9); H = q + w * r
            for i in range(len(U) - 1):
                for j in range(len(V) - 1): A, B, C, D = H[i, j], H[i + 1, j], H[i + 1, j + 1], H[i, j + 1]; T += [[A, B, C], [A, C, D]] if s > 0 else [[A, C, B], [A, D, C]]
    T = np.array(T); T = T if R is None else T @ np.asarray(R).T; return malla(T + np.asarray(c), a, 50)

def redondea(L, r, n=6):
    """polígono con esquinas redondas; r número o lista por esquina"""
    L = [np.asarray(p, float) for p in L]; m = len(L); r = r if hasattr(r, '__len__') else [r] * m; S = []
    for i in range(m):
        p, a, b = L[i], L[i - 1], L[(i + 1) % m]; u, v = a - p, b - p; lu, lv = np.linalg.norm(u), np.linalg.norm(v); u, v = u / lu, v / lv; an = math.acos(cl(float(u @ v), -1, 1)); d = min(r[i] / math.tan(an / 2), lu * .48, lv * .48); 
        if d < 1e-4: S.append(p); continue
        rr = d * math.tan(an / 2); bis = (u + v) / np.linalg.norm(u + v); c = p + bis * rr / math.sin(an / 2); p0 = p + u * d - c; p1 = p + v * d - c; ang = math.acos(cl(float(p0 @ p1) / rr / rr, -1, 1))
        for t in np.linspace(0, 1, n + 1): S.append(c + (math.sin((1 - t) * ang) * p0 + math.sin(t * ang) * p1) / math.sin(ang))
    return np.array(S)
def remuestra(L, h, cierra=True):
    """agrega puntos para que ningún lado pase de h"""
    S = []; n = len(L)
    for i in range(n if cierra else n - 1):
        a, b = L[i], L[(i + 1) % n]; k = max(1, int(math.ceil(np.linalg.norm(b - a) / h))); S += [a + (b - a) * t / k for t in range(k)]
    if not cierra: S.append(L[-1])
    return np.array(S)
def desfasa(L, d):
    """mueve el contorno hacia adentro (d>0) o afuera"""
    L = np.asarray(L, float); s = np.sign(np.sum(L[:, 0] * np.roll(L[:, 1], -1) - np.roll(L[:, 0], -1) * L[:, 1])); t1 = L - np.roll(L, 1, 0); t2 = np.roll(L, -1, 0) - L; t1 /= np.linalg.norm(t1, axis=1, keepdims=True).clip(1e-9); t2 /= np.linalg.norm(t2, axis=1, keepdims=True).clip(1e-9); n = np.stack([-(t1 + t2)[:, 1], (t1 + t2)[:, 0]], 1); n /= np.linalg.norm(n, axis=1, keepdims=True).clip(1e-9); c = np.sqrt(np.clip((1 + (t1 * t2).sum(1)) / 2, .25, 1)); return L + n * s * (d / c)[:, None]
def dentro(L, q):
    L = np.asarray(L); q = np.asarray(q); x, y = q[:, 0], q[:, 1]; r = np.zeros(len(q), bool); a = L; b = np.roll(L, -1, 0)
    for (x1, y1), (x2, y2) in zip(a, b):
        c = (y1 > y) != (y2 > y); 
        if c.any(): r ^= c & (x < (x2 - x1) * (y - y1) / ((y2 - y1) or 1e-12) + x1)
    return r
def parte(pts, lazos, abiertas=()):
    """triangula puntos sueltos respetando contornos. Regresa vértices 2D y triángulos"""
    V = [Vector(p) for p in np.asarray(pts, float)]; E = []
    for L in lazos: o = len(V); V += [Vector(p) for p in L]; E += [(o + i, o + (i + 1) % len(L)) for i in range(len(L))]
    for L in abiertas: o = len(V); V += [Vector(p) for p in L]; E += [(o + i, o + i + 1) for i in range(len(L) - 1)]
    v, _, f, *_ = delaunay_2d_cdt(V, E, [], 0, 1e-5); return np.array([tuple(p) for p in v]), np.array(f)

def sombra(mallas, obst, rayos=64, alc=1.6, sube=.004, minimo=.0):
    """cuánto cielo ve cada esquina: rayos contra todo el avión"""
    tr = np.concatenate([m.arr()[0] for m in obst]); V = tr.reshape(-1, 3); b = BVHTree.FromPolygons([tuple(v) for v in V], [(i, i + 1, i + 2) for i in range(0, len(V), 3)]); ga = PI * (3 - 5 ** .5); D = []
    for i in range(rayos): u = (i + .5) / rayos; r = math.sqrt(u); D.append((r * math.cos(i * ga), r * math.sin(i * ga), math.sqrt(1 - u)))
    D = np.array(D); mem = {}; sal = []
    for m in mallas:
        P, N, _ = m.arr(); A = np.zeros(P.shape[:2])
        c = P.mean(1, keepdims=True); Q = P + (c - P) * .06
        for i in range(len(P)):
            for j in range(3):
                n = N[i, j]; k = (*np.round(P[i, j] * 500).astype(int), *np.round(n * 6).astype(int)); a = mem.get(k)
                if a is None:
                    t = np.cross(n, (0, 1, 0) if abs(n[1]) < .9 else (1, 0, 0)); t /= np.linalg.norm(t); w = np.cross(n, t); d = D[:, :1] * t + D[:, 1:2] * w + D[:, 2:] * n; o = Vector(Q[i, j] + n * sube); s = 0.
                    for q in d:
                        h = b.ray_cast(o, Vector(q), alc)[3]; s += 1 if h is None else (h / alc) ** .5 * .55
                    a = mem[k] = s / rayos
                A[i, j] = a
        sal.append(np.clip(minimo + (1 - minimo) * A, 0, 1))
    return sal

def exporta(ruta, piezas):
    """piezas: {nombre: (malla, sombra|None)} -> binario chico: posición y normal de 16 bits, color, código"""
    cab = {'piezas': {}}; dat = bytearray()
    def mete(a): 
        while len(dat) % 4: dat.append(0)
        o = len(dat); dat.extend(a.tobytes()); return o
    for nom, (m, som) in piezas.items():
        P, N, A = m.arr(); n = len(P) * 3; p = P.reshape(-1, 3); q = N.reshape(-1, 3); a = np.repeat(A, 3, 0); s = np.ones(n) if som is None else som.reshape(-1); lo, hi = p.min(0), p.max(0); es = (hi - lo).clip(1e-6)
        pi = np.round((p - lo) / es * 65535).astype(np.uint16); ni = np.round(q / np.linalg.norm(q, axis=1, keepdims=True).clip(1e-9) * 32767 / 1.0001).astype(np.int16); srgb = np.where(a[:, :3] <= .0031308, a[:, :3] * 12.92, 1.055 * a[:, :3].clip(1e-9) ** (1 / 2.4) - .055); c = np.round(np.clip(np.c_[srgb, s], 0, 1) * 255).astype(np.uint8); e = np.c_[a[:, 3], np.round(np.clip(a[:, 4:6], 0, 1) * 255)].astype(np.uint8); L = [pi, ni // 4 * 4, c, np.round(e)]
        if m.UV: L.append(np.round(np.concatenate(m.UV).reshape(-1, 2).clip(0, 1) * 65535).astype(np.uint16))
        clave = np.concatenate([x.astype(np.int32) for x in L], 1); _, prim, inv = np.unique(clave, axis=0, return_index=True, return_inverse=True); inv = inv.reshape(-1)
        # orden de aparición: comprime mejor y ayuda a la tarjeta
        orden = np.argsort(prim); pos = np.empty_like(orden); pos[orden] = np.arange(len(orden)); prim = prim[orden]; ix = pos[inv]; nv = len(prim); t = ix.reshape(-1, 3); t = t[(t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 0] != t[:, 2])]
        d = {'n': int(nv), 'c': int(t.size), 'lo': [round(float(x), 6) for x in lo], 'es': [round(float(x), 6) for x in es], 'p': mete(L[0][prim]), 'q': mete(L[1][prim]), 'k': mete(L[2][prim]), 'e': mete(L[3][prim])}
        if m.UV: d['u'] = mete(L[4][prim])
        d['w'] = 4 if nv > 65535 else 2; d['i'] = mete(t.astype(np.uint32 if nv > 65535 else np.uint16).reshape(-1)); cab['piezas'][nom] = d
    j = json.dumps(cab, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); open(ruta, 'wb').write(struct.pack('<II', 0x32373143, len(j)) + j + dat); aprieta(ruta); return cab

def lee(ruta):
    """ruta.bin -> {pieza: {arreglos}} con posiciones en metros"""
    b = open(ruta, 'rb').read(); n = struct.unpack('<II', b[:8])[1]; P = json.loads(b[8:8 + n])['piezas']; o = 8 + n; S = {}
    for k, d in P.items():
        g = lambda q, t, c, w: np.frombuffer(b, t, d['n'] * c if c else d['c'], o + d[q]).reshape(-1, w); S[k] = {'d': d, 'p': g('p', '<u2', 3, 3) / 65535. * np.array(d['es']) + np.array(d['lo']), 'q': g('q', '<i2', 3, 3) / 32767., 'k': g('k', 'u1', 4, 4).copy(), 'e': g('e', 'u1', 3, 3).copy(), 'i': g('i', '<u4' if d['w'] == 4 else '<u2', 0, 3).astype(np.int64)}
        if 'u' in d: S[k]['u'] = g('u', '<u2', 2, 2).astype(float)
        if 'l' in d: S[k]['l'] = g('l', 'u1', 4, 4).copy()
    return S
def guarda(ruta, S):
    """lo contrario de lee(); «l» es la luz de cabina de cada vértice"""
    cab = {'piezas': {}}; dat = bytearray()
    def mete(a):
        while len(dat) % 4: dat.append(0)
        o = len(dat); dat.extend(a.tobytes()); return o
    for k, z in S.items():
        p = z['p']; n = len(p); lo, hi = p.min(0), p.max(0); es = (hi - lo).clip(1e-6); w = 4 if n > 65535 else 2; q = z['q'] / np.linalg.norm(z['q'], axis=1, keepdims=True).clip(1e-9)
        d = {'n': n, 'c': int(z['i'].size), 'lo': [round(float(x), 6) for x in lo], 'es': [round(float(x), 6) for x in es], 'p': mete(np.round((p - lo) / es * 65535).clip(0, 65535).astype('<u2')), 'q': mete((np.round(q * 32767 / 1.0001).astype(np.int16) // 4 * 4).astype('<i2')), 'k': mete(z['k'].astype('u1')), 'e': mete(z['e'].astype('u1'))}
        if 'u' in z: d['u'] = mete(np.round(z['u']).clip(0, 65535).astype('<u2'))
        if 'l' in z: d['l'] = mete(z['l'].astype('u1'))
        d['w'] = w; d['i'] = mete(z['i'].astype('<u4' if w == 4 else '<u2').reshape(-1)); cab['piezas'][k] = d
    j = json.dumps(cab, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); open(ruta, 'wb').write(struct.pack('<II', 0x32373143, len(j)) + j + dat); aprieta(ruta)

def aprieta(ruta):
    """ruta.bin -> ruta.z: diferencias entre vecinos, bytes separados y gzip. Queda en la quinta parte; lo abre abreModelo en cessna.js"""
    import gzip; b = open(ruta, 'rb').read(); n = struct.unpack('<II', b[:8])[1]; P = json.loads(b[8:8 + n])['piezas']; o = 8 + n; out = bytearray(struct.pack('<II', n, len(b) - o) + b[8:8 + n])
    def pl(a, k):
        a = a.reshape(-1, k); e = np.diff(a, axis=0, prepend=np.zeros((1, k), a.dtype))
        for j in range(k):
            y = np.frombuffer(e[:, j].astype(a.dtype).tobytes(), 'u1').reshape(-1, a.dtype.itemsize)
            for q in range(a.dtype.itemsize): out.extend(y[:, q].tobytes())
    for d in P.values():
        N = d['n']; g = lambda k, t, c: np.frombuffer(b, t, c, o + d[k]); pl(g('p', '<u2', N * 3), 3); pl(g('q', '<u2', N * 3), 3); pl(g('k', 'u1', N * 4), 4); pl(g('e', 'u1', N * 3), 3)
        if 'u' in d: pl(g('u', '<u2', N * 2), 2)
        if 'l' in d: pl(g('l', 'u1', N * 4), 4)
        i = g('i', '<u4' if d['w'] == 4 else '<u2', d['c']).astype('<i8'); r = (np.maximum.accumulate(np.r_[0, i[:-1] + 1]) - i).astype('<u4'); y = np.frombuffer(r.tobytes(), 'u1').reshape(-1, 4)
        for q in range(4): out.extend(y[:, q].tobytes())
    open(ruta.replace('.bin', '.z'), 'wb').write(gzip.compress(bytes(out), 9, mtime=0))
