# Por dónde rueda cada quien: caminos sobre las calles de rodaje reales (vuela/datos/aero, de Overture) para los aviones que
# salen y llegan, y vueltas por la plataforma para camiones y remolques. -> vuela/datos/vida.json
import json, math, heapq, random, os, sys; import numpy as np; from PIL import Image, ImageDraw
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'vuela', 'datos'); J = json.load(open(D + '/aero.json')); L0, O0 = 19.40, -99.08
PISTAS = json.load(open(sys.argv[1]))                      # [{ic,id1,e0,n0,ue,un,L}] sacadas de Vuela para usar el mismo marco
USO = {'MMTO': ['15', 1], 'MMCB': ['03', 1], 'MMPB': ['17', 1], 'MMMX': ['05L', 0], 'MMSM': ['04C', 1]}
def camino(costo, a, b, pas=None):
    H, W = costo.shape; dist = {a: 0.}; de = {}; q = [(0., a)]; N = [(1, 0, 1), (-1, 0, 1), (0, 1, 1), (0, -1, 1), (1, 1, 1.414), (1, -1, 1.414), (-1, 1, 1.414), (-1, -1, 1.414), (2, 1, 2.236), (2, -1, 2.236), (-2, 1, 2.236), (-2, -1, 2.236), (1, 2, 2.236), (1, -2, 2.236), (-1, 2, 2.236), (-1, -2, 2.236)]
    while q:
        d, p = heapq.heappop(q)
        if p == b: break
        if d > dist[p] + 1e-9: continue
        for dx, dy, l in N:
            x, y = p[0] + dx, p[1] + dy
            if not (0 <= x < W and 0 <= y < H): continue
            c = costo[y, x]
            if c > 1e3: continue
            nd = d + l * c
            if nd < dist.get((x, y), 1e18): dist[(x, y)] = nd; de[(x, y)] = p; heapq.heappush(q, (nd, (x, y)))
    if b not in dist: return None
    P = [b]
    while P[-1] != a: P.append(de[P[-1]])
    return P[::-1]
def suave(P, n=3, paso=9.):
    P = np.array(P, float); A, B = P[0].copy(), P[-1].copy()
    for _ in range(n): Q = P.copy(); Q[1:-1] = (P[:-2] + 2 * P[1:-1] + P[2:]) / 4; P = Q
    P[0], P[-1] = A, B; s = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]; m = max(2, int(s[-1] / paso)); u = np.linspace(0, s[-1], m + 1); Q = np.c_[np.interp(u, s, P[:, 0]), np.interp(u, s, P[:, 1])]
    # quita lo que va derecho
    K = [Q[0]]
    for i in range(1, len(Q) - 1):
        a, b = Q[i] - K[-1], Q[i + 1] - Q[i]; g = abs(math.atan2(a[0] * b[1] - a[1] * b[0], a @ b))
        if g > .02 or np.hypot(*a) > 160: K.append(Q[i])
    return [[round(float(x), 1), round(float(y), 1)] for x, y in K + [Q[-1]]]
def campo(ic):
    a = J[ic]; random.seed(ic); im = np.asarray(Image.open(f'{D}/aero/{ic}.webp').convert('RGB')).astype(float); k = a['t'] / 2048; px = lambda e, n: (int((e - a['x0']) / k), int((a['y1'] - n) / k)); en = lambda x, y: (a['x0'] + (x + .5) * k, a['y1'] - (y + .5) * k)
    sd = (im[..., 0] - 128) / 8; g = im[..., 1] / 255 * 21.25; pid, usa = USO[ic]; p = next(q for q in PISTAS if q['ic'] == ic and q['id1'] == pid); yy, xx = np.mgrid[0:2048, 0:2048]; E = a['x0'] + (xx + .5) * k; Nn = a['y1'] - (yy + .5) * k
    pis = np.zeros((2048, 2048), bool)
    for q in PISTAS:
        if q['ic'] == ic: s = (E - q['e0']) * q['ue'] + (Nn - q['n0']) * q['un']; t = (E - q['e0']) * q['un'] - (Nn - q['n0']) * q['ue']; esta = (np.abs(t) < 24) & (s > -20) & (s < q['L'] + 20); pis |= esta
        if q is p: PS, PT = s, t; mia = esta
    ok = sd > -.4; c = np.full((2048, 2048), 1e6); c[ok] = 1 + np.minimum(g[ok], 12) * .55; c[pis] = 6; av = c.copy(); av[mia] = 1.7 + np.abs(PT[mia]) * .16
    P = a['P']; libres = [i for i in range(len(P)) if ok[px(*P[i][:2])[::-1]]]; random.shuffle(libres); r = {'pista': pid, 'usa': usa, 'sale': [], 'llega': [], 'carros': []}; enP = lambda s, t=0: (p['e0'] + p['ue'] * s + p['un'] * t, p['n0'] + p['un'] * s - p['ue'] * t)
    elegidos = []
    for i in libres:
        if len(r['sale']) >= 4: break
        if any(math.hypot(P[i][0] - P[q][0], P[i][1] - P[q][1]) < 45 for q in elegidos): continue
        q = camino(av, px(*P[i][:2]), px(*enP(70)))
        if not q: continue
        W = suave([en(*z) for z in q]); r['sale'].append({'i': i, 'P': W}); elegidos.append(i)
        q = camino(av, px(*enP(min(1900, p['L'] * .72))), px(*P[i][:2])); r['llega'].append({'i': i, 'P': suave([en(*z) for z in q])})
    # carros: despegados de la raya amarilla y rodeando a los aviones
    v = np.full((2048, 2048), 1e6); v[ok & ~pis] = 1; v[ok & (g < 4)] = 1.9
    for e, n, h, gr in P: R = (15 if gr else 8.5); v[(E - e) ** 2 + (Nn - n) ** 2 < R * R] = 14
    v[pis] = 1e6
    for c0 in range(4):
        pu = random.sample(range(len(P)), min(len(P), 9)); ce = P[random.choice(pu)]; pu = sorted(pu, key=lambda i: math.hypot(P[i][0] - ce[0], P[i][1] - ce[1]))[:4]; T = []; pos = []
        for i in pu:
            e, n, h, gr = P[i]; d = 17 if gr else 9.5; mejor = None
            for u in range(12): z = (e + d * math.sin(h + u * .5236), n + d * math.cos(h + u * .5236)); X = px(*z); mejor = z if (v[X[1], X[0]] < 3 and (mejor is None or random.random() < .3)) else mejor
            if mejor: pos.append(mejor)
        if len(pos) < 2: continue
        pos.append(pos[0]); par = []
        for A, B in zip(pos, pos[1:]):
            q = camino(v, px(*A), px(*B))
            if not q or len(q) < 4: continue
            T.append(suave([en(*z) for z in q], 2, 6.))
        if T: r['carros'].append(T)
    # salidas de la pista: por dónde se libra después de aterrizar, de la línea del centro a 75 m
    r['salidas'] = []; b = px(*P[r['sale'][2]['i']][:2]) if len(r['sale']) > 2 else px(*P[r['sale'][0]['i']][:2])
    for s0 in range(400, int(p['L']) - 60, 260):
        q = camino(av, px(*enP(s0)), b)
        if not q: continue
        W = np.array([en(*z) for z in q]); s = (W[:, 0] - p['e0']) * p['ue'] + (W[:, 1] - p['n0']) * p['un']; t = (W[:, 0] - p['e0']) * p['un'] - (W[:, 1] - p['n0']) * p['ue']; f = np.flatnonzero(np.abs(t) > 78)
        if not len(f): continue
        f = f[0]; i = np.flatnonzero(np.abs(t[:f]) < 6)[-1]
        if any(abs(z['s'] - s[i]) < 60 for z in r['salidas']): continue
        r['salidas'].append({'s': round(float(s[i])), 'l': 1 if t[f] > 0 else -1, 'P': suave([tuple(z) for z in W[i:f + 1]], 3, 7.)})
    r['salidas'].sort(key=lambda z: z['s']); print(ic, [(z['s'], z['l'], len(z['P'])) for z in r['salidas']]); print(ic, len(r['sale']), [len(q['P']) for q in r['sale']], [len(q['P']) for q in r['llega']], [[len(t) for t in T] for T in r['carros']])
    if '-v' in sys.argv:
        I = Image.open(f'{D}/aero/{ic}.webp').convert('RGB').resize((4096, 4096)); d = ImageDraw.Draw(I); f = lambda W: [((e - a['x0']) / k * 2, (a['y1'] - n) / k * 2) for e, n in W]
        for q in r['sale']: d.line(f(q['P']), fill=(255, 0, 0), width=4)
        for q in r['llega']: d.line(f(q['P']), fill=(255, 140, 0), width=3)
        for T in r['carros']:
            for t in T: d.line(f(t), fill=(0, 0, 0), width=3)
        for e, n, h, gr in P: x, y = f([(e, n)])[0]; d.ellipse([x - 4, y - 4, x + 4, y + 4], fill=(255, 255, 0))
        I.save(f'/tmp/v-{ic}.png')
    return r
if __name__ == '__main__':
    from multiprocessing import Pool
    with Pool(3) as z: out = dict(zip(J, z.map(campo, J, chunksize=1)))
    json.dump(out, open(D + '/vida.json', 'w'), separators=(',', ':')); print(os.path.getsize(D + '/vida.json'))
