# El interior de arriba del King Air: molduras de ventana, cielo de paneles, repisa, tableros de piel, tablero de luces del
# techo (acomodo del manual: todas las luces de cabina y los limpiadores), luces de lectura y aire.
import king as Q; from king import *; from interior import marco, _hacia, HUE, HUE2, GRA, GR2, CAF, HIL, CRM, LUZ
EN = .045; HL, HT_ = 2.505, 2.612                        # donde arranca el cielo y su altura sobre el piso
def en3(L, enc=0.): return np.array([Sp(s, cl(t / LT), enc) for s, t in L]), np.array([Snn(s, cl(t / LT), enc) for s, t in L])
def cerco_k(L): A0, N = en3(L); A1 = en3(L, EN)[0]; return marco(A0, A1, N, _hacia(A0, N, True))
def an(s, h): x, y, _ = sec(s, EN); return float(np.interp(-h, -y, x))
def tk(x, s):
    t = min(HT_, float(FK[1](s)) - EN - .010); w = an(s, HL) - .003; u = min(1, abs(x) / w); q = 3.0; y = HL + (t - HL) * (1 - u ** q) ** (1 / q); f = lambda d: .0045 * math.exp(-(d / .0030) ** 2); k = max(f(abs(x) - .235), f(s - 3.13)); return y + (k if u < .92 else 0)
def cielo_k():
    ss_ = np.unique(np.round(np.r_[np.arange(2.728, 3.61, .055), [3.13 + d for d in (-.012, -.005, -.0025, 0, .0025, .005, .012)], 3.605], 4)); xs = np.r_[0, .07, .14, .20, .227, .2315, .235, .2385, .243, .255, .30, .35]; G = []
    for s in ss_: w = an(s, HL) - .003; G.append([(x, tk(x, s) - H0, s - S0) for x in xs] + [(w * u, tk(w * u, s) - H0, s - S0) for u in 1 - (1 - .38 / w) * np.linspace(1, 0, 14) ** 2.2] + [(w + .008, HL - .008 - H0, s - S0)])
    G = np.array(G); m = rejilla(G, HUE, tope=50); m = m if np.concatenate(m.N)[..., 1].mean() < 0 else m.reves()
    fr = G[0]; X_, Y_, _ = sec(2.728, .025); up = np.array([[x, max(y, float(np.interp(x, X_[:100], Y_[:100])) - H0), z] for x, y, z in fr]); q = rejilla(np.array([fr, up]), HUE2); q = q if q.N[0][..., 2].mean() < 0 else q.reves(); return m.junta(q)   # canto de adelante
def liston_k(s0, s1, h0, h1, alto, a, n=22):
    G = []
    for s in np.linspace(s0, s1, n):
        fi = []; e = min(1, min(s - s0, s1 - s) / .015 + .25)
        for f, h in ((0, -.004), (0, .35), (.10, .78), (.28, 1), (.6, .96), (.86, .72), (1, .30), (1, -.004)): t = Th(s, h0 + (h1 - h0) * f, EN); fi.append(Sp(s, t, EN) - Snn(s, t, EN) * (h * alto * e if h > 0 else h))
        G.append(fi)
    return rejilla(np.array(G), a, cv=True, tope=50, tapa0=True, tapa1=True)
def acolchado_k(L, alto, a):
    """L en (s, altura)"""
    pt = lambda q, h: (lambda P, N: P - N * alto * h)(np.array([Sp(s, Th(s, y, EN), EN) for s, y in q]), np.array([Snn(s, Th(s, y, EN), EN) for s, y in q])); L = remuestra(np.asarray(L), .035); m = rejilla(np.array([pt(desfasa(L, d), h) for d, h in ((0, -.002), (0, .35), (.004, .80), (.012, 1.), (.020, 1.04), (.026, .96), (.034, 1.))]), a, cv=True, tope=60); T = np.concatenate(m.P); m = m if (np.concatenate(m.N)[..., 0] * -1).sum() > 0 else m.reves()
    Li = desfasa(L, .034); lo, hi = Li.min(0), Li.max(0); q = np.array([(z, y) for z in np.arange(lo[0], hi[0], .05) for y in np.arange(lo[1], hi[1], .05)]); q = q[dentro(desfasa(Li, .012), q)]; v, f = parte(q, [Li]); f = f[dentro(Li, v[f].mean(1))]; P = pt(v, 1.); N = -np.array([Snn(s, Th(s, y, EN), EN) for s, y in v]); m.tri(P[f], N[f], a)
    C_ = desfasa(L, .026); P = pt(C_, .99); P = np.vstack([P, P[:1]]); Nn = -np.array([Snn(s, Th(s, y, EN), EN) for s, y in C_]); Nn = np.vstack([Nn, Nn[:1]]); P = P + Nn * .0006; s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; at = lambda q_, W: np.array([np.interp(q_, s, W[:, j]) for j in range(3)]); T, M = [], []
    for d in np.arange(0, s[-1] - .009, .009): A, B, n = at(d, P), at(d + .0055, P), at(d, Nn); w = np.cross(B - A, n); w *= .0006 / np.linalg.norm(w); T += [[A - w, B - w, B + w], [A - w, B + w, A + w]]; M += [[n] * 3] * 2
    return m.tri(T, M, HIL)
def forro_k():
    P, N, f, en = cascara(EN, 1.95, 9.0, 1.0); m = Malla(); m.tri(P[f[en == 0]], N[f[en == 0]], cod(19, .9)); m.reves()
    for l in (PAR, TRI, LAD): m.junta(cerco_k(l))
    for l in VEN[:5]: m.junta(cerco_k(l))
    m.junta(cielo_k(), liston_k(2.36, 3.60, 2.098, 2.056, .024, (*lin('#a08862'), 17, .62, 0)), acolchado_k(redondea([(2.36, 2.040), (3.58, 2.040), (3.58, 1.760), (2.36, 1.760)], .04), .014, (*lin('#c39a68'), 17, .60, 0)))
    m.junta(liston_k(2.735, 3.60, HL + .010, HL - .012, .010, HUE2))
    p = [Sp(3.605, t, EN) for t in np.linspace(0, Th(3.605, HL, EN), 12)]; m.junta(malla([[[*a[:2], a[2]], [*b[:2], b[2]], [a[0], tk(a[0], 3.6) - H0, a[2]]] for a, b in zip(p[:-1], p[1:])] + [[[*b[:2], b[2]], [b[0], tk(b[0], 3.6) - H0, b[2]], [a[0], tk(a[0], 3.6) - H0, a[2]]] for a, b in zip(p[:-1], p[1:])], HUE2)); return m
ZL = 3.045                                                # luces de lectura
def arriba_k():
    m = Malla(); ab = np.diag([1, -1, -1.]); y = tk(0, ZL) - H0; m.junta(caja((0, y - .002, ZL - S0), (.170, .014, .062), GRA, .0066)); Y = y - .009
    for s in (-1, 1):
        m.junta(torno([(.0185, -.004), (.0185, .0030), (.0165, .0048), (.0140, .0040), (.0130, .0005), (.0125, -.002)], (0, 0, 0), CRM, 'y', 32, 40).mueve(ab, (s * .050, Y, ZL - S0)))
        x, sv, h = .43, 2.86, .004; n = np.array([-(tk(x + h, sv) - tk(x - h, sv)) / (2 * h), 1, -(tk(x, sv + h) - tk(x, sv - h)) / (2 * h)]); n /= -np.linalg.norm(n); d = n + [-.15, 0, .30]; d /= np.linalg.norm(d); p = np.array([x, tk(x, sv) - H0, sv - S0]) + n * .017; p[0] *= s; d[0] *= s; u = np.cross([0, 0, 1], d) if abs(d[2]) < .9 else np.array([1., 0, 0]); u /= np.linalg.norm(u); R = np.c_[u, np.cross(d, u), d]
        m.junta(torno([(.024, -.03), (.0265, 0), (.0250, .0045), (.0215, .0055), (.0190, .002), (.0175, .008), (.0125, .0125), (.0085, .0110), (.0075, .004), (0, .003)], (0, 0, 0), GR2, 'z', 32, 34).mueve(R, p))
        x, sv = .33, 3.34; n = np.array([-(tk(x + h, sv) - tk(x - h, sv)) / (2 * h), 1, 0]); n /= -np.linalg.norm(n); p = np.array([x, tk(x, sv) - H0, sv - S0]) + n * .005; u = np.array([n[1], -n[0], 0]); R = np.c_[u, np.cross(n, u), n]; b_ = torno([(.055, -.030), (.055, .0022), (.0515, .0040), (.0490, .0025), (.0485, -.001), (0, -.001)], (0, 0, 0), GR2, 'z', 40, 30)
        for i in range(-5, 6):
            for j in range(-5, 6):
                a_, c_ = (i + (j % 2) * .5) * .0082, j * .0071
                if math.hypot(a_, c_) < .043: b_.junta(torno([(.0023, -.0004), (0, -.0004)], (a_, c_, 0), (*lin('#050505'), 0, .95, 0), 'z', 6))
        b_ = b_.mueve(R, p); m.junta(b_ if s > 0 else b_.espejo())
        zz = (3.10, 3.42); yb = 2.515; X = [an(z, yb - .02) for z in zz]; m.junta(tubo(curva([(s * (X[0] - .004), yb - H0, zz[0] - S0), (s * (X[0] - .034), yb - .012 - H0, zz[0] + .015 - S0), (s * (X[0] - .042), yb - .018 - H0, zz[0] + .05 - S0), (s * (X[1] - .042), yb - .018 - H0, zz[1] - .05 - S0), (s * (X[1] - .034), yb - .012 - H0, zz[1] - .015 - S0), (s * (X[1] - .004), yb - H0, zz[1] - S0)], 6), .0085, GR2, 12))
    return m
