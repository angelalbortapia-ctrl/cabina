# python3 modelo/luz.py c|k|m : calcula la luz que entra a la cabina y la guarda en cada vértice de los dos archivos del avión.
# Va al final: primero arma.py y tablero.py (o los del King). Dónde va cada pieza sale de lugar_c.json / lugar_k.json,
# que se saca de la app andando (traspaso/pruebas/lugar.sh). Cada punto guarda cuánta luz de afuera le llega, ya con rebotes,
# y de qué lado: la app la multiplica por el cielo, el suelo y el sol de ese momento.
import sys, os, json, time, ctypes, subprocess, gzip, numpy as np; from base import lee, guarda
AQ = os.path.dirname(os.path.abspath(__file__)); K = sys.argv[1]; RAY = int(os.environ.get('RAYOS', 384)); t0 = time.time(); SO = '/tmp/luz.so'; subprocess.check_call(['gcc', '-O3', '-march=native', '-ffast-math', '-fopenmp', '-shared', '-fPIC', AQ + '/luz.c', '-o', SO, '-lm']); C = ctypes.CDLL(SO); fp = lambda a: a.ctypes.data_as(ctypes.POINTER(ctypes.c_float))
F = [AQ + '/../vuela/modelo/' + n for n in {'c': ('c172.bin', 'tab.bin'), 'k': ('king.bin', 'ktab.bin'), 'm': ('max.bin', 'mtab.bin')}[K]]; M = [lee(f) for f in F]; L = json.load(open(f'{AQ}/lugar_{K}.json'))
AFU = {'vid', 'vpd', 'vpi', 'mat', 'mata', 'let', 'hel', 'con', 'vsm'}                    # vidrios, calcas y hélice no tapan
TAB = {n for n in M[1]}; lug = {}
for n, v, m in L: lug.setdefault(n, []).append(np.array(m).reshape(4, 4).T)
def de(n, m):  # en qué archivo vive: «vid» está en los dos
    return 1 if n in M[1] and not (n in M[0] and abs(m[2, 3]) < 1e-6) else 0
def lin(k): x = k / 255.; return np.where(x <= .04045, x / 12.92, ((x + .055) / 1.055) ** 2.4)
CLA, OSC = .60, .048
def albedo(z, tri):
    c = (lin(z['k'][:, :3]) * [.3, .59, .11]).sum(1); cod = z['e'][:, 0]; y = z['p'][:, 1]; c = np.where((cod >= 1) & (cod < 8) | (cod > 20), .55, c)
    for q, h in ((8, .05), (19, .305)): c = np.where(cod == q, np.where(y > h, CLA, OSC), c)
    c = np.where(cod == 12, .05, c); c = np.where(cod == 9, .17, c); return c[tri[:, 0]].clip(0, .8)
def parte(z, tope):
    """divide las caras grandes para que la luz cambie suave; cada arista se decide igual en sus dos lados"""
    for _ in range(4):
        p, I = z['p'], z['i']; E = np.concatenate([I[:, [0, 1]], I[:, [1, 2]], I[:, [2, 0]]]); l = np.linalg.norm(p[E[:, 0]] - p[E[:, 1]], axis=1); lar = l > tope; din = z['e'][E[:, 0], 0]; lar &= (din == 0) | (din >= 8) & (din < 20)
        if not lar.any(): return
        U = np.sort(E, 1); cl = U[:, 0] * (len(p) + 1) + U[:, 1]; u, pr, inv = np.unique(cl, return_index=True, return_inverse=True); si = np.zeros(len(u), bool); si[inv[lar]] = True; num = np.full(len(u), -1); num[si] = len(p) + np.arange(si.sum()); a, b = U[pr[si]].T
        for k in ('p', 'q', 'k', 'e', 'u'):
            if k not in z: continue
            m = z[k][a].copy() if k == 'e' else (z[k][a].astype(float) + z[k][b]) / 2
            if k == 'q': m /= np.linalg.norm(m, axis=1, keepdims=True).clip(1e-9)
            z[k] = np.concatenate([z[k], np.round(m).astype('u1') if k == 'k' else m])
        n = len(I); m = num[inv.reshape(-1)].reshape(3, n).T; c = (m >= 0).sum(1); S = [I[c == 0]]
        for t in range(3):   # una o dos aristas partidas: se gira para que la partida quede primero
            g = [t, (t + 1) % 3, (t + 2) % 3]; J, W = I[:, g], m[:, g]; s = (c == 1) & (W[:, 0] >= 0); S += [np.c_[J[s, 0], W[s, 0], J[s, 2]], np.c_[W[s, 0], J[s, 1], J[s, 2]]]; s = (c == 2) & (W[:, 2] < 0); S += [np.c_[W[s, 0], J[s, 1], W[s, 1]], np.c_[J[s, 0], W[s, 0], W[s, 1]], np.c_[J[s, 0], W[s, 1], J[s, 2]]]
        s = c == 3; S += [np.c_[I[s, 0], m[s, 0], m[s, 2]], np.c_[m[s, 0], I[s, 1], m[s, 1]], np.c_[m[s, 2], m[s, 1], I[s, 2]], np.c_[m[s, 0], m[s, 1], m[s, 2]]]; z['i'] = np.concatenate(S)
def limpia(z, ix, S):
    """quita el grano de los rayos: promedia con los vecinos que miran casi al mismo lado, sin cruzar aristas"""
    p, q = z['p'], z['q']; T = np.zeros((len(p), 4)); T[ix] = S; va = np.zeros(len(p), bool); va[ix] = True; cl = np.c_[np.round(p * 1e4), np.round(q * 8)].astype(np.int64); _, w = np.unique(cl, axis=0, return_inverse=True); w = w.reshape(-1); m = w.max() + 1; nu = np.bincount(w, va, m).clip(1e-9); G = np.stack([np.bincount(w, T[:, j] * va, m) / nu for j in range(4)], 1); Q = np.stack([np.bincount(w, q[:, j], m) for j in range(3)], 1); Q /= np.linalg.norm(Q, axis=1, keepdims=True).clip(1e-9)
    E = np.concatenate([z['i'][:, [0, 1]], z['i'][:, [1, 2]], z['i'][:, [2, 0]]]); E = E[va[E].all(1)]; a, b = w[E].T; P = np.zeros((m, 3)); P[w] = p; c = ((Q[a] * Q[b]).sum(1) - .85).clip(0) / .15 / (1 + (np.linalg.norm(P[a] - P[b], axis=1) / .03) ** 2)
    for _ in range(3): d = 1 + np.bincount(a, c, m) + np.bincount(b, c, m); G = np.stack([(G[:, j] + np.bincount(a, c * G[b, j], m) + np.bincount(b, c * G[a, j], m)) / d for j in range(4)], 1)
    return G[w[ix]]
DEN = {'den', 'pd', 'pi', 'tab', 'rel', 'cap', 'cab', 'vid', 'foz', 'alt'}
for A in M:
    for n, z in A.items():
        if n in DEN and not (n == 'vid' and A is M[0]): parte(z, .13 if K == 'm' else .085)
pt = lambda m, p: p @ m[:3, :3].T + m[:3, 3]; TR = []; AL = []
for n, ms in lug.items():
    for m in ms:
        A = M[de(n, m)]
        if n not in A or n == 'rel' or n in ('pil', 'cop') or n in AFU and de(n, m) == 0 or n == 'vsm': continue
        z = A[n]; TR.append(pt(m, z['p'])[z['i']]); AL.append(albedo(z, z['i']))
TR = np.concatenate(TR).astype(np.float32); AL = np.concatenate(AL).astype(np.float32); C.escena(fp(TR.reshape(-1).copy()), fp(AL), len(TR)); print('caras', len(TR), round(time.time() - t0, 1)); tot = 0
for a, A in enumerate(M):
    for n, z in A.items():
        ms = [m for m in lug.get(n, []) if de(n, m) == a]
        if not ms or a == 0 and n not in ('den', 'pd', 'pi', 'cop') or n == 'vsm': continue
        m = ms[0]; R = m[:3, :3]; P = pt(m, z['p']).astype(np.float32); N = z['q'] @ np.linalg.inv(R); N = (N / np.linalg.norm(N, axis=1, keepdims=True).clip(1e-9)).astype(np.float32); co = z['e'][:, 0]; va = (co == 0) if n not in ('pd', 'pi') else np.zeros(len(co), bool); va |= (co >= 8) & (co < 20)
        # la orilla de una cara puede quedar metida en su vecina: se mide un poco hacia el centro de la cara
        ce = np.zeros((len(P), 3)); nu = np.zeros(len(P)); g = P[z['i']].mean(1)
        for j in range(3): np.add.at(ce, z['i'][:, j], g); np.add.at(nu, z['i'][:, j], 1)
        Q = (P + (ce / nu.clip(1)[:, None] - P) * .10).astype(np.float32); ix = np.flatnonzero(va); S = np.zeros((len(ix), 4), np.float32); p, q = np.ascontiguousarray(Q[ix]), np.ascontiguousarray(N[ix]); C.luz(fp(p), fp(q), len(ix), RAY, 5, ctypes.c_float(.0012), fp(S)); S = limpia(z, ix, S); t = S[:, :1].clip(1e-5); l = np.zeros((len(P), 4), np.uint8); l[ix, 0] = (np.round(np.sqrt(t[:, 0]) * 127.5) * 2).clip(2, 254); l[ix, 1:] = (np.round((S[:, 1:] / t * .5 + .5) * 255 / 6) * 6).clip(0, 252); z['l'] = l; tot += len(ix)
        print(n, len(ix), 'luz media', round(float(S[:, 0].mean()), 3), round(time.time() - t0, 1))
for f, A in zip(F, M): guarda(f, A); print(os.path.basename(f), sum(len(z['i']) for z in A.values()), 'caras', os.path.getsize(f), os.path.getsize(f.replace('.bin', '.z')))
print('puntos', tot, round(time.time() - t0, 1), 's')
