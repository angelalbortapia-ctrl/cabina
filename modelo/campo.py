# python3 modelo/campo.py -> vuela/datos/campo.json : lo que se ve de cerca en cada aeropuerto del Valle.
# Reales (Overture y ourairports, ya en vuela/datos): por dónde van las calles, la orilla del pavimento, las pistas y la planta de los edificios.
# Puestos a ojo, con esa planta: la forma de las terminales, cuántos aviones hay y dónde se paran, los hangares y las torres de luz.
import cv2, math, random; from planos import *; from skimage.morphology import skeletonize
PIS = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'pistas.json'))); r1 = lambda x: round(float(x), 1); r2 = lambda x: round(float(x), 2)
# terminales a mano: (este, norte) de los dos extremos de la fachada que da a los aviones, fondo hacia atrás, alto. La fachada queda a la derecha de ir de A a B
TER = {'MMMX': [((2036, 3984), (1462, 3634), 78, 17), ((1405, 3607), (1352, 3640), 34, 12), ((2112, 2258), (1884, 2378), 70, 21), ((2196, 2440), (1994, 2508), 26, 14), ((1990, 2492), (2190, 2424), 1, 14), ((2338, 2598), (2222, 2742), 30, 14)],
       'MMTO': [((-49420, -6742), (-49562, -6792), 46, 12)]}
TER['MMMX'] = [t for t in TER['MMMX'] if t[2] > 5]
def cadena(sk):
    """esqueleto de un pixel -> polilíneas entre cruces"""
    ys, xs = np.nonzero(sk); S = set(zip(xs.tolist(), ys.tolist())); ve = lambda p: [(p[0] + a, p[1] + b) for a in (-1, 0, 1) for b in (-1, 0, 1) if (a or b) and (p[0] + a, p[1] + b) in S]; G = {p: len(ve(p)) for p in S}; nod = {p for p in S if G[p] != 2}; vis = set(); L = []
    for p in nod:
        for q in ve(p):
            if (p, q) in vis: continue
            C = [p, q]; vis.add((p, q))
            while C[-1] not in nod:
                n = [z for z in ve(C[-1]) if z != C[-2] and z not in C[-3:]]
                if not n: break
                C.append(n[0])
            vis.add((C[-1], C[-2])); L.append(C)
    return L
def lisa(P, n=4):
    P = np.array(P, float)
    for _ in range(n): Q = P.copy(); Q[1:-1] = (P[:-2] + 2 * P[1:-1] + P[2:]) / 4; P = Q
    return P
def simple(P, t): q = cv2.approxPolyDP(np.array(P, np.float32).reshape(-1, 1, 2), t, False).reshape(-1, 2); return q
SAL = {}
for ic in J:
    random.seed(ic); sd, g, k, a = suelo(ic); H, W = sd.shape; en = lambda x, y: (a['x0'] + (x + .5) * k, a['y1'] - (y + .5) * k); px = lambda e, n: (int((e - a['x0']) / k), int((a['y1'] - n) / k)); val = lambda M, e, n: (lambda x, y: M[y, x] if 0 <= x < W and 0 <= y < H else -9)(*px(e, n))
    pis = [p for p in PIS if p['ic'] == ic]; st = lambda p, e, n: ((e - p['e0']) * p['ue'] + (n - p['n0']) * p['un'], (e - p['e0']) * p['un'] - (n - p['n0']) * p['ue'])
    lejos = lambda e, n: min(max(abs(t) if -40 < s < p['L'] + 40 else 999, 0) for p in pis for s, t in [st(p, e, n)])
    # rayas de rodaje: lo más hondo del campo de distancia a la raya
    m = (g < 1.9) & (sd > 1.5); sk = skeletonize(cv2.morphologyEx(m.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8)) > 0); R = []; dob = []; let = []
    for C in cadena(sk):
        if len(C) < 5: continue
        P = np.array([en(x, y) for x, y in lisa(C, 16)]); d = np.array([lejos(e, n) for e, n in P]); fu = d > 4
        for i in range(1, len(P)):                         # cruza los 70 m de una pista: ahí se espera
            if (d[i - 1] - 70) * (d[i] - 70) < 0 and d[i] < 400:
                j = i if d[i] > d[i - 1] else i - 1; t = P[min(j + 2, len(P) - 1)] - P[max(j - 2, 0)]; t = t if d[min(j + 2, len(P) - 1)] < d[max(j - 2, 0)] else -t; t /= np.linalg.norm(t) + 1e-9; e, n = P[j]; lado = np.array([t[1], -t[0]]); an = [next((q for q in np.arange(2, 40, .5) if val(sd, *(P[j] + lado * q * s)) < 0), 12) for s in (-1, 1)]; p = min(pis, key=lambda p: abs(st(p, e, n)[1]))
                if any(math.hypot(e - q[0], n - q[1]) < 25 for q in dob): continue
                dob.append([r1(e), r1(n), r2(math.atan2(t[0], t[1])), r1(-an[0]), r1(an[1])]); z = P[j] - lado * (an[0] + 6); let.append([r1(z[0]), r1(z[1]), r2(math.atan2(t[0], t[1])), p['id1'] + '-' + p['id2']])
        ini = None
        for i in range(len(P) + 1):
            if i < len(P) and fu[i]: ini = i if ini is None else ini; continue
            if ini is not None and i - ini > 3: R.append([[r1(x), r1(y)] for x, y in simple(P[ini:i], .5)])
            ini = None
    # orilla azul: cada 45 m, lejos de las pistas y solo donde es calle o plataforma
    cs, _ = cv2.findContours((sd > 0).astype(np.uint8), cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE); az = []
    for c in cs:
        if len(c) < 40: continue
        P = np.array([en(*q[0]) for q in c]); s = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]
        for q in np.arange(0, s[-1], 45): e, n = np.interp(q, s, P[:, 0]), np.interp(q, s, P[:, 1]); lejos(e, n) > 42 and az.append([r1(e), r1(n)])
    # edificios
    E = edificios(a['x0'], a['x0'] + a['t'], a['y1'] - a['t'], a['y1']); T = []; hg = []; qui = []; pu = []; pas = []
    for A, B, fo, al in TER.get(ic, []):
        A, B = np.array(A, float), np.array(B, float); u = (B - A) / np.linalg.norm(B - A); f = np.array([u[1], -u[0]]);  f = f if val(sd, *((A + B) / 2 + f * 40)) > val(sd, *((A + B) / 2 - f * 40)) else -f; L = np.linalg.norm(B - A); c = (A + B) / 2 - f * fo / 2; T.append([r1(c[0]), r1(c[1]), r1(L), fo, al, r2(math.atan2(f[0], f[1]))]); qui.append([*c, L + 24, fo + 30, math.atan2(f[0], f[1])])
        caras = [(A, B, f)] + ([(A - f * fo, B - f * fo, -f)] if fo < 40 else [])   # los dedos tienen aviones de los dos lados
        for A2, B2, f2 in caras:
            gr = ic == 'MMMX'; paso = 47 if gr else 38; m_ = int((L - 8) // paso)
            for i in range(m_):
                q = A2 + (B2 - A2) * ((i + .5) / m_); z = q + f2 * (27 if gr else 24)
                if val(sd, *z) < 6 or val(sd, *(z + f2 * 22)) < 3 or lejos(*z) < 90: continue
                h = math.atan2(-f2[0], -f2[1]); pu.append([r1(z[0]), r1(z[1]), r2(h), 1, 0 if random.random() < .16 else 1]); pas.append([r1(q[0]), r1(q[1]), r2(math.atan2(f2[0], f2[1])), len(pu) - 1])
    enq = lambda e, n, Q, x=0: any(abs((e - c0) * math.sin(h) + (n - c1) * math.cos(h)) < w / 2 + x and abs((e - c0) * math.cos(h) - (n - c1) * math.sin(h)) < l / 2 + x for c0, c1, l, w, h in Q)
    for e, n, l, w, h, an in E:
        if h > 20 or l * w < 700 or min(l, w) < 16 or enq(e, n, qui, 6): continue
        u = np.array([math.cos(an), math.sin(an)]); v = np.array([u[1], -u[0]]); c = np.array([e, n]); D4 = [(u, l, w), (-u, l, w), (v, w, l), (-v, w, l)]; best = max(D4, key=lambda q: max(val(sd, *(c + q[0] * (q[1] / 2 + x))) for x in (18, 30, 42))); f, fo, L = best; bo = max(val(sd, *(c + f * (fo / 2 + x))) for x in (18, 30, 42))
        if bo < 3 or lejos(e, n) < 90 or val(sd, e, n) > 2: continue
        hg.append([r1(e), r1(n), r1(L), r1(fo), r1(max(9, min(16, h * 1.25))), r2(math.atan2(f[0], f[1]))]); qui.append([e, n, L + 2, fo + 2, math.atan2(f[0], f[1])])
        if ic != 'MMMX' or L < 90:
            for i in range(int(L // 24)):                 # enfrente de los hangares, avionetas y ejecutivos
                z = c + f * (fo / 2 + 15) + v * 0 + np.array([f[1], -f[0]]) * ((i + .5) / int(L // 24) - .5) * L
                if val(sd, *z) > 4 and random.random() < .62 and not enq(*z, qui, 4): pu.append([r1(z[0]), r1(z[1]), r2(math.atan2(f[0], f[1]) + random.choice((0, 0, .5, -.5))), 0, 1])
    # y los del mapa que se meten a la plataforma o a una terminal: su planta es un rectángulo y estorba
    for e, n, l, w, h, an in E:
        u = np.array([math.cos(an), math.sin(an)]); v = np.array([-u[1], u[0]]); pts = [np.array([e, n]) + u * l * i + v * w * j for i in (-.45, -.2, 0, .2, .45) for j in (-.4, 0, .4)]
        if np.mean([val(sd, *p) > 2 for p in pts]) > .12 or any(enq(*p, qui[:len(T)], 2) for p in pts) and not enq(e, n, qui, 0): qui.append([e, n, 8, 8, 0])
    # sin encimar entre sí ni con los que ya había
    ya = [q[:2] for q in a['P']]; ok = [];  dj = []
    for i, q in enumerate(pu):
        s = 40 if q[3] else 17
        if any(math.hypot(q[0] - z[0], q[1] - z[1]) < s for z in ya) or any(math.hypot(q[0] - z[0], q[1] - z[1]) < s for z in ok) or any(math.hypot(q[0] - r[0], q[1] - r[1]) < 14 for l in R for r in l) and not q[3]: dj.append(-1); continue
        dj.append(len(ok)); ok.append(q)
    pas = [[*p[:3], dj[p[3]]] for p in pas if dj[p[3]] >= 0]
    foc = []                                             # torres de luz a la orilla de la plataforma grande
    for t in T + ([] if T else hg[:3]):
        f = np.array([math.sin(t[5]), math.cos(t[5])]); lado = np.array([f[1], -f[0]])
        for q in np.arange(-t[2] / 2, t[2] / 2 + 1, 94): z = np.array(t[:2]) + lado * q + f * (t[3] / 2 + 6); foc.append([r1(z[0]), r1(z[1]), t[5]])
    SAL[ic] = dict(rayas=R, dobles=dob, letreros=let, azul=az, ter=T, han=hg, quita=[[r1(x) for x in q[:4]] + [r2(q[4])] for q in qui], P=ok, pas=pas, foco=foc); print(ic, {k_: len(v_) for k_, v_ in SAL[ic].items()}, 'km de raya', round(sum(np.hypot(*np.diff(np.array(l), axis=0).T).sum() for l in R) / 1000, 1))
json.dump(SAL, open(D + '/campo.json', 'w'), separators=(',', ':')); print(os.path.getsize(D + '/campo.json'))
