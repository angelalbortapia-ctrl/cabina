# El 737 MAX 8 por fuera y su cabina de vuelo, a su medida: 35.9 m de envergadura, 12.3 de alto; alturas al piso del manual de Boeing para
# aeropuertos (D6-38A004): lomo 5.36, panza 1.35, motor .45. Lo demás está medido a ojo sobre fotos; sin logotipos ni colores de aerolínea.
# s = metros desde la nariz, h = metros sobre el piso; en el archivo z = s - 18.35, y = h - 3.20, x a la derecha.
import types; from c172 import *; import c172 as C; import king as KG, interior_king as IK; from motores import tornillo, base_, TOR, RAN
from interior import marco as marco_i, _hacia, HUE, HUE2, GRA, GR2, CAF
S0, H0 = 18.35, 3.20; KF, KW, KS, KD, KN = 26, 27, 28, 28, 29; LT = 6.0; G_ = globals(); _m = {}
def usa(mod, *n):                                        # las mismas cuentas del King Air con las medidas de este avión
    for k in n: f = getattr(mod, k); G_[k] = types.FunctionType(f.__code__, G_, k, f.__defaults__, f.__closure__)
NEG = (*lin('#121315'), 0, .62, 0); CRO = (*lin('#dfe2e5'), 0, .16, .95); ESC = (*lin('#8f8a84'), 0, .34, .9); GRI = (*lin('#8d9399'), 0, .5, .35); BLA = (*lin('#e9ebec'), 0, .32, 0); HUL = (*lin('#17181a'), 13, .8, 0); VIO = (*lin('#141b22'), 0, .06, .2); TIT = (*lin('#6b6865'), 0, .36, .85)
# perfil, planta, puertas, ventanillas, ala y cola: medidos sobre los dibujos del 737-8 de Boeing (D6-38A004 rev. K, hoja 2-10, +/- 15 cm)
K = np.array([[0, 0.015, 2.86, 2.82, 2, 2, 2.84], [0.04, 0.15, 2.93, 2.73, 2, 2, 2.842], [0.15, 0.285, 3.085, 2.545, 2, 2, 2.845], [0.4, 0.445, 3.3, 2.365, 2.05, 2.05, 2.86], [0.8, 0.6, 3.51, 2.185, 2.1, 2.1, 2.9], [1.25, 0.76, 3.695, 1.995, 2.15, 2.15, 2.97], [1.5, 0.845, 3.785, 1.885, 2.2, 2.2, 3.02], [1.6, 0.88, 3.875, 1.845, 2.2, 2.2, 3.04], [1.8, 0.945, 4.095, 1.775, 2.25, 2.2, 3.07], [2, 1.01, 4.255, 1.715, 2.3, 2.2, 3.11], [2.25, 1.085, 4.41, 1.645, 2.4, 2.2, 3.15], [2.5, 1.155, 4.525, 1.585, 2.45, 2.2, 3.19], [3, 1.285, 4.7, 1.49, 2.35, 2.2, 3.27], [3.5, 1.405, 4.855, 1.43, 2.25, 2.2, 3.34], [4, 1.505, 4.965, 1.39, 2.15, 2.2, 3.4], [4.5, 1.6, 5.055, 1.365, 2.1, 2.2, 3.44], [5, 1.68, 5.12, 1.355, 2.05, 2.2, 3.46], [6, 1.79, 5.215, 1.35, 2, 2.2, 3.49], [7, 1.85, 5.285, 1.35, 2, 2.2, 3.5], [8, 1.875, 5.335, 1.35, 2, 2.2, 3.5], [9.5, 1.88, 5.36, 1.35, 2, 2.2, 3.5], [12, 1.88, 5.36, 1.35, 2, 2.2, 3.5], [24, 1.88, 5.36, 1.35, 2, 2.2, 3.5], [26, 1.88, 5.36, 1.36, 2, 2.2, 3.5], [27, 1.88, 5.36, 1.4, 2, 2.15, 3.51], [28, 1.87, 5.36, 1.46, 2, 2.1, 3.54], [29, 1.85, 5.355, 1.58, 2, 2.1, 3.58], [30, 1.79, 5.35, 1.735, 2, 2.05, 3.63], [31, 1.69, 5.33, 1.92, 2, 2.05, 3.69], [32, 1.55, 5.295, 2.13, 2, 2, 3.77], [33, 1.38, 5.24, 2.375, 2, 2, 3.87], [34, 1.18, 5.19, 2.63, 2, 2, 3.98], [35, 0.96, 5.14, 2.91, 2, 2, 4.09], [36, 0.74, 5.095, 3.24, 2, 2, 4.22], [37, 0.53, 5.04, 3.57, 2, 2, 4.35], [38, 0.33, 4.97, 3.93, 2, 2, 4.49], [38.7, 0.2, 4.9, 4.22, 2, 2, 4.57], [39.08, 0.13, 4.82, 4.45, 2, 2, 4.62]])
FK = [Pchip(K[:, 0], K[:, i]) for i in range(1, 7)]; ZA, ZB = 0., 39.08; TH = KG.TH
usa(KG, 'sec', 'Sp', 'Snn', 'Th', 'Tx', 'liso', 'marco')
_a = lambda L: [(s, (Th(s, v) if k else Tx(s, v)) * LT) for s, v, k in L]
def _sx(h, x):
    """en qué estación el costado mide x a la altura h: así un poste sale recto visto de frente y de lado"""
    a, b = 1.58, 3.40
    for _ in range(40): c = (a + b) / 2; a, b = (c, b) if float(Sp(c, Th(c, h))[0]) < x else (a, c)
    return (a + b) / 2
def poste(p, q, k):
    X = [float(Sp(w[0], Th(w[0], w[1]))[0]) for w in (p, q)]; return [(_sx(h, X[0] + (X[1] - X[0]) * f), h, 1) for f in np.arange(1, k) / k for h in [p[1] + (q[1] - p[1]) * f]]
def recta(L, R, k=13):
    """orillas derechas vistas de lado: entre dos esquinas se siguen puntos a la altura que toca, no en línea sobre la lámina"""
    P, Q = [], []; n = len(L)
    for i in range(n):
        a, b = L[i], L[(i + 1) % n]; P.append(a); Q.append(R[i])
        if a[2] and b[2]:
            for w in (poste(a, b, k) if abs(a[1] - b[1]) > .35 else [(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, 1) for f in np.arange(1, k) / k]): P.append(w); Q.append(.001)
    return liso(_a(P), Q, .045)
def frente(sb, hb, s0, st, ht, s1, x0=.040, n=9):
    """parabrisas de enfrente: abajo y arriba las orillas se van hacia atrás conforme se alejan del centro"""
    xb, xt = float(Sp(sb, Th(sb, hb))[0]), float(Sp(st, Th(st, ht))[0]); u = np.linspace(0, 1, n); b = [(s0 + (sb - s0) * f * f, x0 + (xb - x0) * f, 0) for f in u]; t = [(s1 + (st - s1) * f * f, x0 + (xt - x0) * f, 0) for f in u[::-1]]; m = poste((sb, hb), (st, ht), n)
    L = b + m + t; Q = [.001] * len(L); Q[0] = Q[-1] = .02; Q[n - 1] = .035; Q[n + len(m)] = .040; return liso(_a(L), Q, .045)
PAR = frente(1.965, 3.735, 1.590, 2.235, 4.150, 1.895)
TRI = recta([(2.035, 3.705, 1), (2.430, 3.640, 1), (2.660, 4.180, 1), (2.315, 4.170, 1)], [.03, .035, .035, .03])
LAD = recta([(2.505, 3.640, 1), (3.050, 3.830, 1), (3.110, 4.150, 1), (2.735, 4.180, 1)], [.035, .05, .05, .035]); VEN = []
def cascara(enc=0., s0=0., s1=ZB, nt=44, cab=.075, resto=.75):
    """media cáscara derecha partida en piel y vidrios; junto a los parabrisas la malla es más fina"""
    L = [PAR, TRI, LAD]; ss_ = [s0]
    while ss_[-1] < s1 - 1e-6: s = ss_[-1]; ss_.append(min(s1, s + (.02 if s < .08 else .05 if s < .3 else .11 if s < 1.5 else cab if s < 3.6 else .22 if s < 6.4 else resto if s < 24 else .5)))
    pts = np.array([(s, t * LT) for s in ss_ for t in np.linspace(0, 1, nt if s > .1 else 20)]); ok = np.ones(len(pts), bool)
    for l in L: ok &= np.min(np.linalg.norm(pts[:, None] - l[None], axis=2), axis=1) > .034
    ok |= (pts[:, 1] < 1e-9) | (pts[:, 1] > LT - 1e-9) | (pts[:, 0] < s0 + 1e-9) | (pts[:, 0] > s1 - 1e-9); v, f = parte(pts[ok], L); ce = v[f].mean(1); en = np.zeros(len(f), int)
    for i, l in enumerate(L): en[dentro(l, ce)] = i + 1
    P = np.array([Sp(s, cl(t / LT), enc) for s, t in v]); N = np.array([Snn(s, cl(t / LT), enc) for s, t in v]); return P, N, f, en
def fuselaje():
    P, N, f, en = cascara(); piel = Malla(); piel.tri(P[f[en == 0]], N[f[en == 0]], cod(KF, .28)); vid = Malla(); w = en > 0; vid.tri(P[f[w]], N[f[w]], (.02, .025, .03, 0, .05, 0)); m = Malla(); g = (*lin('#23262a'), 0, .5, 0)
    for l in (PAR, TRI, LAD): q = marco(l, g, -.012, .022, .009); fu = np.mean([Snn(s, cl(t / LT)) for s, t in l], 0); m.junta(q if np.concatenate(q.N).mean((0, 1)) @ fu > 0 else q.reves())
    return piel, vid, m
def pared(s, h, e=0., sx=1): t = Th(s, h, 0); return Sp(s, t) * [sx, 1, 1] + Snn(s, t) * [sx, 1, 1] * e
def placa_(s0, s1, h0, h1, a, sx, r=.1, e=.006, borde=None, k=5):
    """placa pegada a la lámina, con esquinas redondas"""
    L = remuestra(redondea([(s0, h0), (s1, h0), (s1, h1), (s0, h1)], r, k), .3); n = lambda s, h: Snn(s, Th(s, h)) * [sx, 1, 1]; P = np.array([pared(s, h, e, sx) for s, h in L]); m = Malla()
    if a is not None: ce = ((s0 + s1) / 2, (h0 + h1) / 2); c = pared(*ce, e + (.004 if s1 - s0 < 1 else .02), sx); q = Malla(); q.tri([[c, P[i], P[(i + 1) % len(P)]] for i in range(len(P))], [[n(*ce), n(*L[i]), n(*L[(i + 1) % len(L)])] for i in range(len(P))], a); m.junta(q)
    if borde: m.junta(tubo(np.vstack([P, P[:1]]), borde[0], borde[1], borde[2] if len(borde) > 2 else 5, tapas=False))
    return m
def ventanas():
    m = Malla(); lin_ = (*lin('#7d848a'), 0, .5, .3); sal = (*lin('#8b9298'), 0, .45, .4); bco = (*lin('#c9cdd0'), 0, .5, 0); JU = (*lin('#5b6167'), 0, .6, 0)
    for sx in (-1, 1):
        for s in 16.70 + .508 * np.arange(-21, 27):
            if abs(s - 13.652) < .01 or abs(s - 14.668) < .01: continue        # ahí van los ductos del aire: no hay ventanilla
            hh = 3.80; m.junta(placa_(s - .108, s + .108, hh - .158, hh + .158, VIO, sx, .10, .010, (.013, bco, 5), 5))
        for s0, s1, h0, h1, r in ((4.60, 5.46, 2.87, 4.70, .15), (31.53, 32.30, 2.90, 4.70, .15), (16.445, 16.955, 3.18, 4.15, .08), (17.461, 17.971, 3.18, 4.15, .08)): m.junta(placa_(s0, s1, h0, h1, None, sx, r, .001, (.011, JU, 5), 6))
        for s0, s1, h0, h1, r in ((7.96, 9.18, 1.56, 2.47, .12), (27.39, 28.61, 1.70, 2.58, .12)):
            if sx > 0: m.junta(placa_(s0, s1, h0, h1, None, sx, r, .001, (.0075, GRI, 4), 6))
        for s, h in ((5.03, 4.02), (31.92, 3.98)): m.junta(placa_(s - .06, s + .06, h - .06, h + .06, VIO, sx, .05, .010, (.009, sal, 4)))
        for s, h in ((5.04, 3.72), (31.94, 3.66)): m.junta(caja(pared(s, h, .004, sx), (.02, .05, .20), sal, .006))
    return m
# ---- ala
XK, XT = 5.7, 16.30; UF, UFB = .745, .72
def est(x): a = abs(x); f = cl((a - XK) / (XT - XK)); le = 13.09 + .727 * a if a < 5.45 else 17.052 + .552 * (a - 5.45); te = 21.19 if a < XK else 21.19 + 3.53 * f; return 1.76 + a * .105 + .0010 * max(0, a - 6) ** 2, le, te - le, math.radians(1.2 - 3.0 * cl(a / 16)), .150 - .045 * cl(a / 8)
usa(KG, 'pt', 'perf', 'ani', 'movil', 'bis', 'raiz')
XF1, XF2, XAL = (2.15, 5.60), (5.78, 13.00), (12.42, 15.75); LETT = est(XT)
def perfil_t(ce, c, an, gr, z0): u = (1 - np.cos(np.linspace(0, 1, 17) * PI)) / 2; _, p, _ = naca(0, gr, xs=u); Q = [(q, v) for q, v in zip(u[::-1], p[::-1])] + [(q, -v) for q, v in zip(u[1:-1], p[1:-1])]; return [(ce[0] - math.sin(an) * v * c, ce[1] + math.cos(an) * v * c, z0 + q * c) for q, v in Q]
def aletas():                                            # punta partida: una aleta para arriba y otra para abajo
    m = Malla(); h, le, c, _, g = est(XT); z = le - S0; y = h - H0
    for ruta in ([(0, 0, 1, 0, .115), (.18, .02, 1, 0, .22), (.44, .09, .95, .14, .46), (.68, .27, .88, .34, .84), (.86, .55, .79, .56, 1.08), (1.06, 1.02, .66, .94, 1.16), (1.27, 1.58, .51, 1.36, 1.18), (1.46, 2.08, .37, 1.74, 1.18), (1.56, 2.35, .25, 1.96, 1.18), (1.585, 2.42, .08, 2.10, 1.18)], [(.12, .0, .74, .36, -.10), (.36, -.06, .66, .48, -.40), (.64, -.22, .56, .68, -.66), (.94, -.46, .43, .92, -.74), (1.20, -.68, .30, 1.14, -.74), (1.27, -.74, .16, 1.26, -.74)]):
        G = [perfil_t((XT + a, y + b), c * k, an, g * .92, z + dz) for a, b, k, dz, an in ruta]; m.junta(rejilla(np.array(G), cod(KW, .28), cv=True, tope=45, tapa0=True, tapa1=True))
    return m
def ala():
    m = Malla(); us, ub = KG.cos_(UF, 22), KG.cos_(UFB, 22); xs = np.r_[1.2, 1.95, 2.10, 2.8, 3.6, 4.4, 5.1, 5.7, 6.6, 7.8, 9.2, 10.6, 12.0, 13.4, 14.8, 15.80]; G = []
    for x in xs: A = ani(x, us, ub); A = raiz(A) if x == 1.2 else A; a, b = A[0], A[-1]; G.append([a - [0, .003, 0]] + A + [b + [0, .003, 0], b + [0, .03, -.05], a + [0, -.03, -.05]])
    m.junta(rejilla(np.array(G), cod(KW, .28), cv=True, tope=35, tapa0=True, tapa1=True)); f = (1 - np.cos(np.linspace(0, 1, 23) * PI)) / 2; m.junta(rejilla(np.array([ani(x, f, f) for x in (15.80, 16.05, XT)]), cod(KW, .28), cv=True, tope=45, tapa0=True, tapa1=True), aletas())
    tr = np.linspace(.70, 1, 9)
    for x0, x1 in ((1.2, XF1[0] - .02), (XF1[1] + .02, XF2[0] - .02), (XF2[1] + .02, XAL[0] - .02)): A = [ani(x, tr, tr) for x in (x0, x1)]; A[0] = raiz(A[0]) if x0 == 1.2 else A[0]; m.junta(rejilla(np.array([np.array(q) for q in A]), cod(KW, .28), cv=True, tope=40, tapa0=True, tapa1=True))
    for x, l in ((3.35, 2.5), (7.25, 2.4), (9.55, 2.1), (11.75, 1.7)):       # carenados de los rieles de flaps
        b = pt(x, .74, -.075); G = [[(x + r * w * math.cos(q), b[1] - .10 - .06 * f + r * hh * math.sin(q), b[2] - l * .42 + l * f) for q in np.arange(14) / 14 * 2 * PI] for f, r in ((0, .05), (.06, .45), (.2, .85), (.42, 1), (.68, .82), (.88, .42), (1, .04)) for w, hh in ((.15, .17),)]; m.junta(rejilla(np.array(G), cod(KW, .3), cv=True, tope=60, tapa0=True, tapa1=True))
    for x in np.arange(13.4, 16.1, .7): b = pt(x, 1, 0); m.junta(tubo([(b[0], b[1], b[2] - .02), (b[0], b[1] - .02, b[2] + .26)], [.004, .002], NEG, 5))
    return m
XE1, XE2 = (6.5, 9.1), (9.3, 11.9)
def aerofreno():                                         # las placas que se levantan sobre el ala; gira con bis(.60)
    m = Malla(); u = np.linspace(.585, .735, 6)
    for x0, x1 in ((6.45, 7.75), (7.80, 9.10), (9.15, 10.45), (10.50, 11.80)): A = np.array([[pt(x, q, float(perf(est(x)[4], [q])[1][0])) + [0, .006, 0] for q in u] for x in np.linspace(x0, x1, 5)]); B = A - [0, .022, 0]; m.junta(rejilla(np.concatenate([A, B[:, ::-1]], axis=1), cod(KW, .3), cv=True, tope=40, tapa0=True, tapa1=True))
    return m
def panza():                                             # carenado entre las dos alas
    G = []
    for s, a, t, b in ((12.6, .3, 1.55, 1.36), (13.1, 1.25, 1.82, 1.30), (13.9, 1.72, 2.10, 1.22), (15.5, 1.98, 2.35, 1.17), (18.5, 2.02, 2.38, 1.16), (20.8, 1.94, 2.30, 1.20), (22.2, 1.60, 2.05, 1.27), (23.2, 1.05, 1.75, 1.34), (23.9, .3, 1.55, 1.38)): y = (t + b) / 2; G.append([(a * math.copysign(abs(math.cos(q)) ** .75, math.cos(q)), y - H0 + (t - b) / 2 * math.copysign(abs(math.sin(q)) ** .75, math.sin(q)), s - S0) for q in np.arange(36) / 36 * 2 * PI])
    return rejilla(np.array(G), (*lin('#aab0b5'), 0, .4, 0), cv=True, tope=50, tapa0=True, tapa1=True)
# ---- motores LEAP: cofre ancho, boca pulida, abanico de 18 palas y salida en picos
XG = 4.83; HE = np.array([XG, 1.70 - H0, 13.68 - S0])
def gondola():
    m = Malla(); c = np.array([XG, 1.70 - H0, 13.00 - S0]); k = 72; ap = lambda q: 1 - .075 * max(0, -math.sin(q)) ** 2   # más chata por abajo
    def rev(P, a, tope=40, picos=0): G = [[(c[0] + r * math.cos(q), c[1] + r * ap(q) * math.sin(q), c[2] + z + (picos * (abs(((i * 18 / k) % 1) - .5) * 2 - .5) if j == len(P) - 1 else 0)) for i, q in enumerate(np.arange(k) / k * 2 * PI)] for j, (r, z) in enumerate(P)]; return rejilla(np.array(G), a, cv=True, tope=tope)
    def cara(q, sg):                                       # sg: 1 mira hacia afuera del eje, -1 hacia adentro
        P, N = np.concatenate(q.P), np.concatenate(q.N); d = P - c; d[..., 2] = 0; return q if (N * d).sum() * sg > 0 else q.reves()
    ext = cara(rev([(1.215, .46), (1.245, .75), (1.262, 1.1), (1.27, 1.5), (1.25, 2.1), (1.19, 2.75), (1.09, 3.30), (.985, 3.72)], cod(KN, .26), 40, .17), 1); la = rev([(1.215, .46), (1.180, .28), (1.130, .125), (1.085, .045), (1.040, .005), (1.000, .000), (.960, .025), (.930, .075), (.910, .15)], (*lin('#d3d6d9'), 0, .30, .35), 80); la = la if np.concatenate(la.N)[..., 2].mean() < 0 else la.reves(); m.junta(ext, la); q = rev([(.910, .15), (.892, .34), (.888, .60), (.888, .95)], (*lin('#b4b9bd'), 0, .5, .1), 60); r2 = rev([(.975, 3.70), (1.03, 3.2), (1.05, 2.6)], NEG, 60, 0)
    m.junta(cara(q, -1), cara(r2, -1))
    fo = [torno(P, c, NEG, 'z', 40) for P in ([(.888, .95), (0, .96)], [(1.04, 2.7), (.70, 2.6)])]; fo = [q if np.concatenate(q.N)[..., 2].mean() * sg > 0 else q.reves() for q, sg in zip(fo, (-1, 1))]; m.junta(*fo, torno([(.70, 2.55), (.72, 3.1), (.67, 3.8), (.56, 4.45), (.495, 4.72)], c, (*lin('#b8bdc1'), 0, .38, .35), 'z', 48, 40), torno([(.50, 4.40), (.47, 4.90), (.435, 5.02)], c, TIT, 'z', 48, 40), torno([(.42, 4.95), (.44, 4.6)], c, NEG, 'z', 36), torno([(.34, 4.55), (.31, 5.0), (.20, 5.45), (.09, 5.72), (0, 5.78)], c, ESC, 'z', 32, 40))
    G = []                                                 # pilón
    for f in np.linspace(0, 1, 9): s = 13.00 + 1.35 + 6.2 * f; w = .02 + .19 * math.sin(min(1, f * 1.6 + .08) * PI / 2) * (1 - .75 * max(0, f - .55) / .45); _, le, cu, _, gr = est(XG); u = (s - le) / cu; ar = pt(XG, cl(u, .02, 1), -.02)[1] if u > 0 else 1.70 - H0 + 1.19 + .20 * f; ar = ar if u > .03 else max(ar, 1.70 - H0 + 1.16 + .28 * f); ab = (1.70 - H0 + .95) if s < 16.7 else 1.70 - H0 + .62 + .03 * (s - 16.7); ab = min(ab, ar - .03); G.append([(XG + w * a, y, s - S0) for a, y in ((-.55, ar), (0, ar + .025), (.55, ar), (1, (ar + ab) / 2), (.9, ab), (-.9, ab), (-1, (ar + ab) / 2))])
    m.junta(rejilla(np.array(G), (*lin('#c3c8cc'), 0, .4, .05), cv=True, tope=50, tapa0=True, tapa1=True))
    for sg in (1,): q = [np.array([XG - 1.24 * math.cos(.62) + dx, 1.70 - H0 + 1.24 * math.sin(.62) + dy, 13.00 + z - S0]) for z, dx, dy in ((.75, .02, -.02), (1.5, .02, -.02), (1.45, -.20, .15), (1.15, -.15, .11))]; A = np.array(q); B = A + [.012, .016, 0]; m.junta(rejilla(np.array([A, B]), cod(KN, .3), cv=True, tope=30, tapa0=True, tapa1=True))
    P = lambda q, z: (np.array([c[0] + np.interp(z, [.46, 1.1, 1.5, 2.1, 2.75], [1.215, 1.262, 1.27, 1.25, 1.19]) * math.cos(q), c[1] + np.interp(z, [.46, 1.1, 1.5, 2.1, 2.75], [1.215, 1.262, 1.27, 1.25, 1.19]) * ap(q) * math.sin(q), c[2] + z]), np.array([math.cos(q), math.sin(q), 0]))
    lin_ = (*lin('#6d747a'), 0, .5, .2)
    for z in (.47, 1.95): m.junta(tubo(np.array([(lambda p, n: p + n * .0005)(*P(q, z)) for q in np.linspace(0, 2 * PI, 61)]), .006, lin_, 4, tapas=False))
    for q in (-PI / 2, .95, PI - .95): m.junta(tubo(np.array([(lambda p, n: p + n * .0005)(*P(q, z)) for z in np.linspace(.47, 1.95, 7)]), .005, lin_, 4))
    for i in range(40): p, n = P(i / 40 * 2 * PI, .50); m.junta(tornillo(p + n * .001, n, .010, i * 37 % 180))
    for z in np.linspace(.62, 1.85, 5): p, n = P(-PI / 2, z); m.junta(caja(p + n * .004, (.14, .012, .06), GRI, .004))
    return m
def abanico():
    m = Malla(); az = (*lin('#33383d'), 0, .34, .7); fi = (*lin('#9da3a8'), 0, .25, .9); n = 9
    for i in range(18):
        G = []; F = []
        for f in np.linspace(0, 1, n):
            r = .27 + .60 * f; an = .45 + .62 * f; cu = .24 + .10 * math.sin(f * PI) + .05 * f; de = -.10 * math.sin(f * PI) + .16 * f * f; A = []
            for u, v in ((-.5, 0), (-.35, .035), (0, .055), (.35, .035), (.5, 0), (.35, -.012), (0, -.004), (-.35, -.010)): X = u * cu; Y = v * cu; a = de + (X * math.sin(an) - Y * math.cos(an)) / r; A.append((r * math.sin(a), r * math.cos(a), .02 + X * math.cos(an) + Y * math.sin(an)))
            G.append(A); F.append([np.array(A[0]) + [0, 0, -.004], np.array(A[1]) * [1, 1, 1] + [0, 0, -.003]])
        q = rejilla(np.array(G), az, cv=True, tope=50, tapa0=True, tapa1=True).junta(rejilla(np.array(F), fi), rejilla(np.array(F), fi).reves()); m.junta(q.mueve(rot((0, 0, 1), i * 20)))
    m.junta(torno([(0, -.36), (.03, -.35), (.12, -.27), (.21, -.14), (.27, .02), (.28, .12)], (0, 0, 0), (*lin('#2b2f33'), 0, .35, .2), 'z', 36, 40)); G = []
    for t in np.linspace(0, 1, 22): a = t * 4.2; r = .035 + .16 * t; z = float(np.interp(r, [0, .03, .12, .21, .27], [-.36, -.35, -.27, -.14, .02])) - .004; w = .010 + .020 * t; e = np.array([math.cos(a), math.sin(a), 0]); G.append([e * (r - w) + [0, 0, float(np.interp(r - w, [0, .03, .12, .21, .27], [-.36, -.35, -.27, -.14, .02])) - .004], e * (r + w) + [0, 0, float(np.interp(r + w, [0, .03, .12, .21, .27], [-.36, -.35, -.27, -.14, .02])) - .004]])
    q = rejilla(np.array(G), (*lin('#f0f1f1'), 0, .4, 0)); return m.junta(q if np.concatenate(q.N)[..., 2].sum() < 0 else q.reves())
# ---- cola
HD0, HD1 = 4.95, 12.25
def ev(h): f = (h - 5.2) / (HD1 - 5.2); return 31.75 + 5.85 * f, 35.60 + 2.95 * f, 37.42 + 1.80 * f
def fp(h, u, v): a, _, c = ev(h); return np.array([v * (c - a), h - H0, a - S0 + u * (c - a)])
def deriva_():
    m = Malla(); G = []
    for h in np.r_[4.75, 5.4, 6.3, 7.4, 8.5, 9.6, 10.7, 11.7, 12.12]: a, b, c = ev(h); ub = (b - a) / (c - a) - .004; us = KG.cos_(ub, 18); _, p, _ = naca(0, .105, xs=us); G.append([fp(h, u, v) for u, v in zip(us[::-1], p[::-1])] + [fp(h, u, -v) for u, v in zip(us[1:], p[1:])] + [fp(h, us[-1] - .01, -p[-1] * .8), fp(h, us[-1] - .01, p[-1] * .8)])
    m.junta(rejilla(np.array(G), cod(KD, .28), cv=True, tope=35, tapa0=True, tapa1=True)); us = (1 - np.cos(np.linspace(0, 1, 19) * PI)) / 2; G = []
    for h, k, q in ((12.12, 1, 1), (12.17, .9, .97), (12.215, .66, .90), (12.24, .35, .80), (12.25, .06, .70)): _, p, _ = naca(0, .105 * k, xs=us); G.append([fp(h, .5 + (u - .5) * q, v) for u, v in list(zip(us[::-1], p[::-1])) + [(u, -v) for u, v in zip(us[1:-1], p[1:-1])]])
    m.junta(rejilla(np.array(G), cod(KD, .28), cv=True, tope=45, tapa0=True, tapa1=True)); hd = Pchip([28.4, 29.5, 30.8, 31.9, 33.3], [5.34, 5.55, 5.93, 6.30, 7.00]); G = []
    for s in np.linspace(28.4, 33.3, 22): yb = float(FK[1](s)) - .10; H = max(.03, float(hd(s)) - yb); w = .02 + .15 * float(ss(28.6, 32.3, s)) - .06 * float(ss(32.3, 33.3, s)); G.append([(math.copysign(1, t) * w * abs(t) ** .7, yb - H0 + H * (1 - abs(t) ** 1.7), s - S0) for t in np.linspace(-1, 1, 17)])
    return m.junta(rejilla(np.array(G), cod(KD, .28), tope=60))
def timon_():
    G = []
    for h in np.r_[5.13, np.linspace(5.32, 12.08, 13)]: a, b, c = ev(h); u0 = (b - a) / (c - a) + .004; us = np.linspace(u0, 1, 8); _, p, _ = naca(0, .105, xs=us); p = p * np.linspace(.97, 1, 8); na = [(u0 - .012 * math.cos(t), p[0] * math.sin(t)) for t in np.linspace(-PI / 2, PI / 2, 8)[1:-1]]; G.append([fp(h, u, v) for u, v in list(zip(us[::-1], p[::-1])) + na[::-1] + [(u, -v) for u, v in zip(us, p)]])
    return rejilla(np.array(G), cod(KD, .3), cv=True, tope=40, tapa0=True, tapa1=True)
XH = 7.17
def eh(x): a = abs(x) / XH; return 33.95 + 4.45 * a, 37.00 + 2.05 * a, 38.05 + 1.40 * a
def hp(x, u, v): a, _, c = eh(x); return np.array([x, 4.48 + abs(x) * .118 - H0 + v * (c - a), a - S0 + u * (c - a)])
def estab_():
    m = Malla(); G = []
    for x in np.r_[.35, .9, 1.8, 2.8, 3.8, 4.8, 5.8, 6.75]: a, b, c = eh(x); us = KG.cos_((b - a) / (c - a) - .004, 16); _, p, _ = naca(0, .105, xs=us); G.append([hp(x, u, v) for u, v in zip(us[::-1], p[::-1])] + [hp(x, u, -v) for u, v in zip(us[1:], p[1:])] + [hp(x, us[-1] - .01, -p[-1] * .8), hp(x, us[-1] - .01, p[-1] * .8)])
    m.junta(rejilla(np.array(G), cod(KS, .28), cv=True, tope=35, tapa0=True, tapa1=True)); us = (1 - np.cos(np.linspace(0, 1, 19) * PI)) / 2; G = []
    for x, k, q in ((6.75, 1, 1), (6.95, .97, 1), (7.07, .75, .96), (7.14, .42, .88), (7.17, .06, .78)): _, p, _ = naca(0, .105 * k, xs=us); G.append([hp(x, .5 + (u - .5) * q, v) for u, v in list(zip(us[::-1], p[::-1])) + [(u, -v) for u, v in zip(us[1:-1], p[1:-1])]])
    return m.junta(rejilla(np.array(G), cod(KS, .28), cv=True, tope=45, tapa0=True, tapa1=True))
def elev_():
    G = []
    for x in np.linspace(.95, 6.72, 11): a, b, c = eh(x); u0 = (b - a) / (c - a) + .004; us = np.linspace(u0, 1, 8); _, p, _ = naca(0, .105, xs=us); p = p * np.linspace(.97, 1, 8); na = [(u0 - .012 * math.cos(t), p[0] * math.sin(t)) for t in np.linspace(-PI / 2, PI / 2, 7)[1:-1]]; G.append([hp(x, u, v) for u, v in list(zip(us[::-1], p[::-1])) + na[::-1] + [(u, -v) for u, v in zip(us, p)]])
    return rejilla(np.array(G), cod(KS, .3), cv=True, tope=40, tapa0=True, tapa1=True)
# ---- tren: principal con dos llantas que se guarda hacia adentro, nariz hacia adelante
RM, RNN = .565, .345; EM = np.array([2.86, RM - H0, 19.60 - S0]); ENN = np.array([0, RNN - H0, 4.0 - S0]); PM = np.array([2.72, 1.95 - H0, 19.45 - S0]); PNN = np.array([0, 1.75 - H0, 4.02 - S0])
def pierna_():
    m = Malla(); a, b = PM, EM; c = b + [-.02, .62, -.03]; m.junta(tubo([a + [0, .15, 0], c], [.135, .125], BLA, 24), tubo([c, b + [0, .05, 0]], .088, CR, 22), torno([(0, .05), (.150, .05), (.155, 0), (.15, -.05), (0, -.05)], c, AL, 'y', 26), tubo([b + [-.58, 0, 0], b + [.58, 0, 0]], .062, AC, 16), caja(b + [0, .06, 0], (.22, .24, .22), BLA, .04))
    m.junta(tubo([a + [-1.05, .05, 0], c + [0, .25, 0]], [.055, .065], BLA, 14), tubo([a + [0, -.10, .75], c + [0, .22, .05]], .045, BLA, 14))
    for s in (-1, 1): m.junta(tubo([c + [s * .05, 0, .12], c + [0, -.28, .36]], .026, AL, 9), tubo([b + [s * .05, .10, .10], c + [0, -.28, .36]], .026, AL, 9), torno([(.10, -.09), (.22, -.09), (.23, 0), (.22, .09), (.10, .09)], b + [s * .28, 0, 0], ESC, 'x', 26))
    for d in (.05, .09): m.junta(tubo(curva([a + [d, 0, .08], (a + c) / 2 + [d + .06, 0, .10], c + [d, -.08, .10], b + [d + .03, .20, .10]], 6), .012, NE, 7))
    A = np.array([(a[0] + .20, a[1] + .12, a[2] - .42), (a[0] + .20, a[1] + .12, a[2] + .46), (c[0] + .28, c[1] + .10, c[2] + .34), (c[0] + .28, c[1] + .10, c[2] - .30)]); m.junta(rejilla(np.array([A, A + [.025, 0, 0]]), cod(KW, .3), cv=True, tope=30, tapa0=True, tapa1=True)); return m
def pierna_n():
    a, b = PNN, ENN; m = Malla(); c = b + [0, .62, 0]; m.junta(tubo([a, c], [.095, .088], BLA, 20), tubo([c, b + [0, .02, 0]], .058, CR, 18), torno([(0, .03), (.105, .03), (.108, 0), (.105, -.04), (0, -.04)], c, AL, 'y', 22), tubo([b + [-.24, 0, 0], b + [.24, 0, 0]], .036, AC, 14), tubo([a + [0, 0, -.80], c + [0, .12, 0]], .036, BLA, 12), torno([(0, -.06), (.085, -.06), (.095, 0), (.09, .02), (0, .02)], c + [0, .16, -.13], CRO, 'z', 24), torno([(0, -.004), (.08, -.004), (.08, 0), (0, 0)], c + [0, .16, -.19], (*lin('#eef1f2'), 0, .05, .2), 'z', 24))
    for s in (-1, 1): m.junta(tubo([c + [s * .035, 0, .07], c + [0, -.17, .22]], .016, AL, 8), tubo([b + [s * .035, .07, .05], c + [0, -.17, .22]], .016, AL, 8), tubo([c + [s * .10, .10, 0], c + [s * .10, .02, .14]], .028, GRI, 10))
    return m
def puerta_n():                                          # las dos tapas del pozo de nariz
    m = Malla()
    for s in (-1, 1): A = np.array([[(s * (.36 + .05 * k), float(FK[2](q)) + .02 - H0 - .42 * k, q - S0) for k in (0, .5, 1)] for q in np.linspace(3.0, 4.35, 6)]); m.junta(rejilla(np.concatenate([A, (A + [s * .02, 0, 0])[:, ::-1]], axis=1), cod(KF, .3), cv=True, tope=40, tapa0=True, tapa1=True))
    return m
def pozos(): return Malla().junta(caja((0, 1.40 - H0 + .02, 3.68 - S0), (.66, .06, 1.35), OS, .01), *[torno([(0, 0), (.62, 0), (.63, -.02), (0, -.02)], (sx * .82, 1.155 - H0, 19.55 - S0), OS, 'y', 30) for sx in (-1, 1)])
def detalles_():
    m = Malla(); n = m.junta; top = lambda s: float(FK[1](s)) - H0; bot = lambda s: float(FK[2](s)) - H0
    for s, a, h in ((8.6, .42, .30), (22.5, .42, .30)): G = [[(k * .018 * (1 - .4 * f), top(s) - .02 + h * f, s - S0 + a * u * (1 - .45 * f) + .20 * f) for u, k in ((0, 0), (.3, 1), (1, 0), (.3, -1))] for f in np.linspace(0, 1, 5)]; n(rejilla(np.array(G), BLA, cv=True, tope=40, tapa0=True, tapa1=True))
    G = [[(.42 * r * math.cos(q), top(25.5) - .03 + .30 * r * max(0, math.sin(q)), 24.4 + 2.6 * f - S0) for q in np.linspace(0, PI, 15)] for f, r in ((0, .02), (.08, .5), (.22, .88), (.45, 1), (.72, .72), (.92, .3), (1, .02))]; n(rejilla(np.array(G), BLA, tope=60))   # domo de la antena de internet
    for s in (11.2, 27.0): n(rejilla(np.array([[(k * .016 * (1 - .4 * f), bot(s) + .02 - .26 * f, s - S0 + .34 * u * (1 - .4 * f) + .14 * f) for u, k in ((0, 0), (.3, 1), (1, 0), (.3, -1))] for f in np.linspace(0, 1, 4)]), BLA, cv=True, tope=40, tapa0=True, tapa1=True))
    n(bola((0, top(17.5) + .03, 17.5 - S0), (.07, .09, .09), (*lin('#8e0d0d'), 0, .12, 0), 16, 10), bola((0, 1.14 - H0, 17.0 - S0), (.07, .07, .09), (*lin('#8e0d0d'), 0, .12, 0), 16, 10), torno([(.115, 39.03), (.10, 39.15), (.075, 39.13), (.07, 38.98)], (0, 4.62 - H0, -S0), TIT, 'z', 24))
    for sx in (-1, 1):
        for h in ((2.72, 2.52)): p = pared(1.75, h, 0, sx); n(tubo(curva([p, p + [sx * .10, -.01, -.02], p + [sx * .13, -.015, -.10], p + [sx * .13, -.015, -.34]], 5), .016, CRO, 12))
        p = pared(1.95, 3.02, .004, sx); n(torno([(0, .006), (.05, .006), (.055, 0)], (0, 0, 0), GRI, 'y', 18).mueve(*base_(p, Snn(1.95, Th(1.95, 3.02)) * [sx, 1, 1])))
        q = [Sp(1.565, Tx(1.565, .10)), Sp(1.72, Tx(1.72, .13)), Sp(1.86, Tx(1.86, .11))]; N = Snn(1.72, Tx(1.72, .2)); n(tubo([(a * [sx, 1, 1] + N * [sx, 1, 1] * e) for a, e in zip(q, (.03, .045, .035))], [.013, .010, .006], NEG, 8), tubo([(Sp(s, Tx(s, x)) + N * .026) * [sx, 1, 1] for s, x in ((1.63, .10), (1.87, .13))], .010, HUL, 7), torno([(0, .022), (.018, .020), (.022, .004)], (q[0] + N * .014) * [sx, 1, 1], NEG, 'y', 14))
        b = pt(XT, .02, 0); n(bola((sx * (XT + .10), b[1] + .02, b[2] + .10), (.07, .05, .16), (*lin('#c01712' if sx < 0 else '#0e8f3e'), 0, .06, 0), 16, 10)); b = pt(2.35, .0, 0); n(bola((sx * 2.35, b[1] + .01, b[2] + .05), (.16, .09, .10), (*lin('#dfe6ea'), 0, .05, .3), 16, 10))
        for x in (2.4, 4.2, 5.8): b = hp(x, 1, 0); n(tubo([(sx * b[0], b[1], b[2] - .02), (sx * b[0], b[1] - .02, b[2] + .22)], [.004, .002], NEG, 5))
        n(caja(pared(34.8, 4.52, .006, sx), (.03, .60, 1.10), (*lin('#9aa1a7'), 0, .35, .6), .008))
    for h in (7.6, 9.4, 11.2): c = ev(h)[2]; n(tubo([(0, h - H0, c - S0 - .02), (0, h - H0 - .02, c - S0 + .22)], [.004, .002], NEG, 5))
    return m
def calca(sg):
    s0, s1, h0, h1 = 28.6, 30.8, 4.42, 4.87; fr = [[(Sp(s, Th(s, h)) + Snn(s, Th(s, h)) * .006, Snn(s, Th(s, h))) for h in np.linspace(h0, h1, 5)] for s in np.linspace(s0, s1, 10)]; P, Q, U = [], [], []; F = np.array([sg, 1, 1.])
    for i in range(9):
        for j in range(4):
            for t in (((0, 0), (1, 0), (1, 1)), ((0, 0), (1, 1), (0, 1))): I = [(i + a, j + b) for a, b in t]; P.append([fr[a][b][0] * F for a, b in I]); Q.append([fr[a][b][1] * F for a, b in I]); U.append([(a / 9 if sg < 0 else 1 - a / 9, b / 4) for a, b in I])
    m = Malla(); m.tri(P, Q, (1, 1, 1, 0, .3, 0), U); return m
# ---- cabina de vuelo por dentro
EN = .075; FO = (*lin('#d3d6d4'), 18, .88, 0); FO2 = (*lin('#6b7076'), 18, .8, 0); MAR_ = (*lin('#a4aeb5'), 18, .60, 0); ALF = (*lin('#2b2d30'), 12, .95, 0); HS = 2.70; SZ = 4.62; DC = .62   # DC: cuánto va adelante la cabina respecto a sus medidas de origen
usa(IK, 'en3'); marco_ = marco_i
def cerco(L): A0, N = en3(L); A1 = en3(L, EN)[0]; return marco_i(A0, A1, N, _hacia(A0, N, True), a=MAR_)
def forro_m():
    P, N, f, en = cascara(EN, 1.42, SZ - DC, 40, .09); h = P[f].mean(1)[:, 1] + H0; m = Malla(); q = en == 0; a = q & (h > 3.5); b = q & (h <= 3.5); m.tri(P[f[a | b]], N[f[a | b]], FO); m.reves()
    for l in (PAR, TRI, LAD): m.junta(cerco(l))
    x = lambda s, h: float(np.interp(-h, -sec(s, EN)[1], sec(s, EN)[0]))
    for h0, h1, sale, c in ((3.44, 3.56, .045, (*lin('#8b98a1'), 18, .6, 0)), (3.00, 3.08, .02, (*lin('#8b98a1'), 18, .6, 0))):   # moldura bajo las ventanas
        G = [[(x(s, h) - d, h - H0, s - S0) for h, d in ((h0, 0), (h0 + .012, sale * .8), ((h0 + h1) / 2, sale), (h1 - .012, sale * .8), (h1, 0))] for s in np.linspace(1.92, SZ - DC - .01, 22)]; r = rejilla(np.array(G), c, tope=50); m.junta(r if np.concatenate(r.N)[..., 0].sum() < 0 else r.reves())
    return m
def adentro():
    m = Malla(); n = m.junta; import asientos as A_; A_.FINO = True; A_.PIL = (*lin('#d2cfc6'), 10, .97, 0); A_.VIV = (*lin('#a5a39b'), 0, .9, 0); A_.HI = (*lin('#c4c8cc'), 0, .8, 0); A_.CON = (*lin('#6f777e'), 16, .85, 0); y = lambda h: h - H0; z = lambda s: s - S0 - DC; CON = (*lin('#a6b1b9'), 18, .7, 0); TAP = (*lin('#87939c'), 18, .65, 0); NE_ = (*lin('#1b1c1e'), 18, .6, 0); MET = (*lin('#a4a9ad'), 0, .35, .8)
    for s in (-1, 1):
        n(A_.asiento_n(.50, .52, .64, .27, 11, 5, s, False, .34, True).mueve(t=(s * .53, y(2.985), z(3.42))))
        w = float(sec(3.3, EN)[0].max()); n(caja((s * .935, y(2.99), z(3.45)), (.25, .56, 1.0), CON, .03), caja((s * .935, y(3.278), z(3.45)), (.24, .012, .97), TAP, .005))   # consola lateral
        for i, (dz, r) in enumerate(((-.27, .036), (-.34, .018), (-.385, .018))): n(torno([(r, 0), (r, .012), (r * .8, .016), (r * .72, .004), (0, .004)], (s * (.865 if i == 0 else .99), y(3.284), z(3.30 + dz)), MET if i == 0 else NE_, 'y', 26))
        n(caja((s * .925, y(3.292), z(3.52)), (.23, .018, .20), TAP, .006), caja((s * .925, y(3.302), z(3.52)), (.20, .006, .17), NE_, .003), caja((s * .925, y(3.310), z(3.585)), (.07, .010, .016), MET, .003), caja((s * .925, y(3.3065), z(3.47)), (.13, .003, .028), (*lin('#b3231a'), 0, .4, 0), .001))   # caja de la máscara de oxígeno
        n(caja((s * .935, y(3.300), z(3.78)), (.17, .030, .23), (*lin('#22364d'), 16, .8, 0), .005), caja((s * .935, y(3.3005), z(3.781)), (.166, .022, .232), (*lin('#e3e4e0'), 0, .8, 0), .002))   # manual
        n(tubo(curva([(s * 1.040, y(3.28), z(3.36)), (s * 1.045, y(3.36), z(3.36)), (s * 1.020, y(3.43), z(3.35))], 5), .009, NE_, 10), torno([(0, -.020), (.022, -.018), (.026, 0), (.022, .018), (0, .020)], (s * 1.010, y(3.445), z(3.345)), NE_, 'y', 18))   # lámpara de cuello
        n(torno([(.030, 0), (.030, .020), (.022, .030), (.016, .075), (0, .075)], (s * .905, y(3.284), z(3.16)), NE_, 'y', 24), tubo(curva([(s * .905 + .070 * math.cos(q), y(3.366), z(3.16) + .070 * math.sin(q)) for q in np.linspace(-.35 * PI, 1.15 * PI, 9)], 4), .0125, NE_, 12), caja((s * .905, y(3.366), z(3.16)), (.120, .012, .024), NE_, .004))   # rueda para dirigir la nariz
        # tablero de fusibles a la espalda de cada piloto
        x0, x1, h0, h1 = .50, 1.18, 2.95, 4.28; n(caja((s * (x0 + x1) / 2, y((h0 + h1) / 2), z(SZ - .06)), (x1 - x0, h1 - h0, .06), (*lin('#7b7d7c'), 18, .7, 0), .01))
        for j in range(16):
            for i in range(11): p = (s * (x0 + .06 + i * .053), y(h0 + .09 + j * .076), z(SZ - .092)); n(torno([(.0085, .004), (.0085, -.003), (.006, -.004), (.006, -.012), (0, -.012)], p, NE_ if (i * 7 + j * 3) % 11 else (*lin('#b8bcc0'), 0, .5, 0), 'z', 7))
        for j in range(5): n(caja((s * (x0 + x1) / 2, y(h0 + .13 + j * .304), z(SZ - .0915)), (x1 - x0 - .06, .004, .002), (*lin('#d9d7cd'), 0, .7, 0), .0005))
        for i in range(2): xa = lambda q: float(np.interp(-4.28, -sec(q - DC, EN)[1], sec(q - DC, EN)[0])); n(tubo(curva([(s * xa(3.68 + .24 * i), y(4.28), z(3.68 + .24 * i)), (s * (xa(3.76 + .24 * i) - .05), y(4.26), z(3.76 + .24 * i)), (s * xa(3.84 + .24 * i), y(4.28), z(3.84 + .24 * i))], 5), .012, NE_, 9))   # agarraderas
    F = [[(x, y(HS), s - S0) for x in np.linspace(-1, 1, 5) * (float(np.interp(-HS, -sec(s, EN)[1], sec(s, EN)[0])) + .02)] for s in np.linspace(1.50, SZ - DC, 8)]; q = rejilla(np.array(F), ALF); n(q if q.N[0][..., 1].mean() > 0 else q.reves())
    A = [Sp(SZ - DC, t, EN) for t in np.linspace(0, 1, 40)]; A = A + [p * [-1, 1, 1] for p in A[::-1]]; ce = np.mean(A, 0); q = malla([[ce, A[i], A[(i + 1) % 80]] for i in range(80)], FO); q.N[0][:] = [0, 0, -1]; n(q)
    cie = lambda x_, z_: (lambda X, Y: float(np.interp(abs(x_), X[:np.argmax(X) + 1][np.argsort(X[:np.argmax(X) + 1])], Y[:np.argmax(X) + 1][np.argsort(X[:np.argmax(X) + 1])])) - H0)(*sec(z_ + S0, EN)[:2])
    # tapa de adelante: del parabrisas al tablero del techo, con dos lámparas de mapa, su rejilla y tornillos
    U = np.linspace(-.372, .372, 25); zf = lambda x_: float(np.interp(abs(x_), [0, .2, .372], [-16.415, -16.385, -16.315])); q = rejilla(np.array([[(x_, cie(x_, z_) - .030 * min(1, (.372 - abs(x_)) / .012) * min(1, .1 + f_ * 9) - .001, z_) for x_ in U for z_ in [zf(x_) + (-16.025 - zf(x_)) * f_]] for f_ in np.linspace(0, 1, 11)]), (*lin('#9aa9b4'), 18, .6, 0), tope=40); n(q if q.N[0][..., 1].mean() < 0 else q.reves())
    for x_ in (-.27, .27):
        yy = cie(x_, -16.16) - .031; n(torno([(.034, .004), (.034, -.006), (.028, -.010), (.024, -.004), (0, -.004)], (x_, yy, -16.16), NE_, 'y', 26), torno([(.022, -.0045), (0, -.0075)], (x_, yy, -16.16), (*lin('#efe9da'), 0, .3, 0), 'y', 20))
    for i in range(9): n(caja((-.12 + i * .030, cie(.05, -16.20) - .032, -16.20), (.012, .004, .085), NE_, .0015))
    # juntas de los forros del techo, asas en los postes, manivela de la ventana, bocina y micrófono de mano
    for z_ in (-15.98, -15.16, -14.62):
        X, Y, _ = sec(z_ + S0, EN + .0035); a = Y - H0 > .97; X, Y = X[a], Y[a] - H0; o = np.argsort(X); X, Y = X[o], Y[o]; X, Y = np.r_[-X[::-1], X], np.r_[Y[::-1], Y]; q = rejilla(np.array([[(a_, b_, z_ - .0022), (a_, b_, z_ + .0022)] for a_, b_ in zip(X, Y)]), GR2, tope=60); n(q if q.N[0][..., 1].mean() < 0 else q.reves())
    for s in (-1, 1):
        a, b, c = np.array([.825, .53, -16.32]), np.array([.748, .79, -16.165]), np.array([-.60, -.12, .62]); n(tubo(curva([v * [s, 1, 1] for v in (a - c * .01, a + c * .060 + (b - a) * .06, a + c * .072 + (b - a) * .5, b + c * .060 - (b - a) * .06, b - c * .01)], 7), .0125, (*lin('#3a3f45'), 0, .55, 0), 14)); [n(torno([(.024, -.004), (.024, .004), (.017, .010), (0, .010)], (0, 0, 0), NE_, 'z', 20).mueve(np.c_[np.cross([0, 1, 0], c * [s, 1, 1]) / np.linalg.norm(np.cross([0, 1, 0], c * [s, 1, 1])), np.cross(c * [s, 1, 1], np.cross([0, 1, 0], c * [s, 1, 1])) / np.linalg.norm(np.cross(c * [s, 1, 1], np.cross([0, 1, 0], c * [s, 1, 1]))), c * [s, 1, 1] / np.linalg.norm(c)], v * [s, 1, 1])) for v in (a, b)]
        xl = lambda z_, y_: float(np.interp(-(y_ + H0), -sec(z_ + S0, EN)[1], sec(z_ + S0, EN)[0])); X0 = xl(-15.52, .385); n(caja((s * (X0 - .012), .385, -15.52), (.040, .050, .105), (*lin('#7e8a93'), 18, .6, 0), .010), torno([(0, 0), (.014, 0), (.014, .030), (.010, .036), (0, .036)], (s * (X0 - .030), .385, -15.49), MET, 'x', 18), caja((s * (X0 - .062), .372, -15.53), (.010, .016, .095), NE_, .005), torno([(0, -.022), (.013, -.020), (.015, 0), (.013, .020), (0, .022)], (s * (X0 - .080), .370, -15.575), (*lin('#b3231a'), 0, .4, 0), 'x', 18))
        for i in range(8): X1 = xl(-15.02 + i * .016, .62); n(caja((s * (X1 - .002), .62, -15.02 + i * .016), (.008, .11, .006), NE_, .002))
        X2 = xl(-15.86, .30); n(caja((s * (X2 - .022), .30, -15.86), (.030, .085, .052), NE_, .010), tubo(curva([(s * (X2 - .022), .26, -15.86), (s * (X2 - .055), .17, -15.84), (s * (X2 - .050), .10, -15.78), (s * (X2 - .020), .09, -15.72)], 9), .0052, NE_, 8))
    n(caja((0, y(3.62), z(SZ - .02)), (.62, 1.86, .035), (*lin('#8f959b'), 18, .75, 0), .012), caja((0, y(3.62), z(SZ - .036)), (.54, 1.78, .012), (*lin('#a0a6ab'), 18, .75, 0), .01), torno([(0, -.05), (.018, -.05), (.026, -.04), (.026, -.02), (.012, 0)], (.21, y(3.55), z(SZ - .04)), MET, 'z', 16), torno([(0, -.006), (.012, -.006), (.014, 0)], (0, y(4.12), z(SZ - .04)), MET, 'z', 16))   # puerta con mirilla
    n(caja((0, y(3.02), z(SZ - .16)), (.44, .09, .24), (*lin('#3d4a5c'), 16, .9, 0), .03), caja((0, y(3.34), z(SZ - .075)), (.42, .50, .06), (*lin('#3d4a5c'), 16, .9, 0), .025)); return m   # asiento plegable
