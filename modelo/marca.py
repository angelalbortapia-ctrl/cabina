# python3 modelo/marca.py : lo de la aerolínea Landorisco. Agrega a los tres aviones los paños del nombre (tit) y del emblema (log),
# corrige la punta del ala del King (17.65 m con aletas, ficha de Textron) y arma flota.bin: los tres ligeros, para verlos juntos.
# Va después de luz.py y no toca la luz ya calculada. Se puede correr otra vez sin daño.
import os, json, numpy as np; from base import lee, guarda; from mathutils.bvhtree import BVHTree; from mathutils import Vector
import max as X, king as K, c172 as C
AQ = os.path.dirname(os.path.abspath(__file__)); R = lambda n: f'{AQ}/../vuela/modelo/{n}'
def pano(P, N, U):
    """rejilla de puntos -> pieza con uv"""
    n, k, _ = P.shape; ix = lambda i, j: i * k + j; I = [t for i in range(n - 1) for j in range(k - 1) for t in ((ix(i, j), ix(i + 1, j), ix(i + 1, j + 1)), (ix(i, j), ix(i + 1, j + 1), ix(i, j + 1)))]; I = np.array(I); P, N = P.reshape(-1, 3), N.reshape(-1, 3); g = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]); m = (g * N[I[:, 0]]).sum(1) < 0; I[m] = I[m][:, [0, 2, 1]]
    return dict(p=P, q=N, u=U.reshape(-1, 2) * 65535, i=I, k=np.full((len(P), 4), 255, np.uint8), e=np.tile(np.array([0, 76, 0], np.uint8), (len(P), 1)))
def une(*Z):
    o = 0; S = {k: [] for k in ('p', 'q', 'u', 'i', 'k', 'e')}
    for z in Z:
        for k in S: S[k].append(z[k] + o if k == 'i' else z[k])
        o += len(z['p'])
    return {k: np.concatenate(v) for k, v in S.items()}
def lado(M, sg, s0, s1, h0, alto, off, n=26, k=8):
    """paño sobre el fuselaje: de la estación s0 a la s1, desde la altura h0 y subiendo por la curva «alto» metros"""
    P, N, U = np.zeros((n, k, 3)), np.zeros((n, k, 3)), np.zeros((n, k, 2)); F = np.array([sg, 1, 1.])
    for i in range(n):
        s = s0 + (s1 - s0) * i / (n - 1); t0 = float(M.Th(s, h0)); w = float(M.Tx(s, 0) if False else 0)
        L = [np.array(M.Sp(s, t0 - d)) for d in np.linspace(0, .3, 160)]; a = np.r_[0, np.cumsum([np.linalg.norm(q - p) for p, q in zip(L[:-1], L[1:])])]
        for j in range(k): t = t0 - float(np.interp(alto * j / (k - 1), a, np.linspace(0, .3, 160))); q = np.array(M.Snn(s, t)); P[i, j] = (np.array(M.Sp(s, t)) + q * off) * F; N[i, j] = q * F; f = i / (n - 1); U[i, j] = (f if sg < 0 else 1 - f, j / (k - 1))
    return pano(P, N, U)
def deriva(A, z0, z1, y0, y1, off, n=16):
    """paño del emblema sobre la deriva: se busca la lámina con un rayo de cada lado"""
    T = [(z['p'], z['i']) for q, z in A.items() if q in ('cu', 'ti')]; B = [BVHTree.FromPolygons([tuple(v) for v in p], [tuple(map(int, t)) for t in i]) for p, i in T]; Z = []
    for sg in (-1, 1):
        P, N, U = np.zeros((n, n, 3)), np.zeros((n, n, 3)), np.zeros((n, n, 2))
        for i in range(n):
            for j in range(n):
                z = z0 + (z1 - z0) * i / (n - 1); y = y0 + (y1 - y0) * j / (n - 1); x = [r[0].x for b in B for r in [b.ray_cast(Vector((sg * 3., y, z)), Vector((-sg, 0, 0)))] if r[0]]; x = max(x, key=lambda v: v * sg) if x else 0; f = i / (n - 1); P[i, j] = (x + sg * off, y, z); N[i, j] = (sg, 0, 0); U[i, j] = (f if sg < 0 else 1 - f, j / (n - 1))
        Z.append(pano(P, N, U))
    return une(*Z)
class Ces:                                               # la Cessna con la misma forma de llamar
    LT = 1; Tx = None
    Th = staticmethod(lambda z, y: C.T_(z, y)); Snn = staticmethod(lambda z, t: C.Sn(z, t)); Sp = staticmethod(lambda z, t: C.S(z, t))
def ligero(A, L, g, quita):
    """junta las piezas donde van y pega los vértices que caen en la misma celda de g metros"""
    P, Q, K_, E, I, o = [], [], [], [], [], 0
    for n, v, m in L:
        if n not in A or n in quita or not v: continue
        z = A[n]; M = np.array(m).reshape(4, 4).T; p = z['p'] @ M[:3, :3].T + M[:3, 3]; q = z['q'] @ np.linalg.inv(M[:3, :3]); i = z['i'] + o; i = i[:, ::-1] if np.linalg.det(M[:3, :3]) < 0 else i; k = z['k']
        if n in ('vid', 'vpd', 'vpi'): k = np.tile(np.array([28, 36, 44, 255], np.uint8), (len(p), 1))
        P.append(p); Q.append(q); K_.append(k); E.append(z['e'] if n not in ('vid', 'vpd', 'vpi') else np.tile(np.array([0, 20, 0], np.uint8), (len(p), 1))); I.append(i); o += len(p)
    P, Q, K_, E, I = map(np.concatenate, (P, Q, K_, E, I)); Q /= np.linalg.norm(Q, axis=1, keepdims=True).clip(1e-9); c = np.c_[np.round(P / g), np.round(Q * .9), E[:, 0], K_[:, :3] // 48].astype(np.int64); _, w = np.unique(c, axis=0, return_inverse=True); w = w.reshape(-1); m = w.max() + 1; nu = np.bincount(w, minlength=m); av = lambda V: np.stack([np.bincount(w, V[:, j].astype(float), m) / nu for j in range(V.shape[1])], 1)
    I = w[I]; I = I[(I[:, 0] != I[:, 1]) & (I[:, 1] != I[:, 2]) & (I[:, 0] != I[:, 2])]; _, u = np.unique(np.sort(I, 1), axis=0, return_index=True); I = I[np.sort(u)]; us = np.unique(I); re = np.full(m, -1); re[us] = np.arange(len(us)); return dict(p=av(P)[us], q=av(Q)[us], k=np.round(av(K_)[us]).astype(np.uint8), e=np.round(av(E)[us]).astype(np.uint8), i=re[I])
A = {k: lee(R(f)) for k, f in (('c', 'c172.bin'), ('k', 'king.bin'), ('m', 'max.bin'))}
k = A['k']['cu']; ax = np.abs(k['p'][:, 0]); tope = ax.max()
if tope < 8.7:
    d = np.clip((ax - 8.20) / (tope - 8.20), 0, 1) * (8.825 - tope); k['p'] = k['p'].copy(); k['p'][:, 0] += np.sign(k['p'][:, 0]) * d; J = json.load(open(R('king.json'))); J['nav'][0] = round(J['nav'][0] + (8.825 - tope) * min(1, max(0, (J['nav'][0] - 8.20) / (tope - 8.20))), 4); open(R('king.json'), 'w').write(json.dumps(J)); print('ala del King', round(tope * 2, 2), '-> 17.65')
A['m'].update(tit=une(*[lado(X, s, 6.35, 14.55, 4.16, 1.367, .008) for s in (-1, 1)]), log=deriva(A['m'], 16.55, 18.55, 4.35, 6.35, .012), mat=une(*[lado(X, s, 24.0, 25.9, 4.40, .386, .007, 10, 5) for s in (-1, 1)]))
A['k'].update(tit=une(*[lado(K, s, 7.62, 9.90, 1.90, .380, .0045) for s in (-1, 1)]), log=deriva(A['k'], 6.72, 7.42, 1.32, 2.02, .006), mat=une(*[lado(K, s, 8.86, 9.84, 1.60, .199, .004, 14, 6) for s in (-1, 1)]))
A['c'].update(tit=une(*[lado(Ces, s, .74, 1.94, -.205, .200, .003) for s in (-1, 1)]), log=deriva(A['c'], 4.86, 5.22, .82, 1.18, .004))
F = {}
for q, f, g, qui in (('c', 'c172.bin', .085, {'den', 'pil', 'cop', 'polp', 'poln', 'mata'}), ('k', 'king.bin', .14, {'den'}), ('m', 'max.bin', .27, {'den', 'spo'})):
    guarda(R(f), A[q]); L = json.load(open(f'{AQ}/lugar_{q}.json')); F[q] = ligero({n: z for n, z in A[q].items() if n not in ('tit', 'log', 'mat', 'let')}, [l for l in L if l[0] not in ('tit', 'log', 'mat', 'let')], g, qui); F[q + 't'], F[q + 'l'] = A[q]['tit'], A[q]['log']; print(q, 'ligero', len(F[q]['i']), 'caras', (F[q]['p'].max(0) - F[q]['p'].min(0)).round(2))
guarda(R('flota.bin'), F); print({f: os.path.getsize(R(f)) for f in ('c172.z', 'king.z', 'max.z', 'flota.z')})
