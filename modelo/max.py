# El 737 MAX 8 por fuera y su cabina de vuelo, a su medida: 35.9 m de envergadura, 12.3 de alto; alturas al piso del manual de Boeing para
# aeropuertos (D6-38A004): lomo 5.36, panza 1.35, motor .45. Lo demás está medido a ojo sobre fotos; sin logotipos ni colores de aerolínea.
# s = metros desde la nariz, h = metros sobre el piso; en el archivo z = s - 18.35, y = h - 3.20, x a la derecha.
import types; from c172 import *; import c172 as C; import king as KG, interior_king as IK; from motores import tornillo, base_, TOR, RAN
from interior import marco as marco_i, _hacia, HUE, HUE2, GRA, GR2, CAF
S0, H0 = 18.35, 3.20; KF, KW, KS, KD, KN = 26, 27, 28, 28, 29; LT = 6.0; G_ = globals(); _m = {}
def usa(mod, *n):                                        # las mismas cuentas del King Air con las medidas de este avión
    for k in n: f = getattr(mod, k); G_[k] = types.FunctionType(f.__code__, G_, k, f.__defaults__, f.__closure__)
NEG = (*lin('#121315'), 0, .62, 0); CRO = (*lin('#dfe2e5'), 0, .16, .95); ESC = (*lin('#8f8a84'), 0, .34, .9); GRI = (*lin('#8d9399'), 0, .5, .35); BLA = (*lin('#e9ebec'), 0, .32, 0); HUL = (*lin('#17181a'), 13, .8, 0); VIO = (*lin('#141b22'), 0, .06, .2); TIT = (*lin('#6b6865'), 0, .36, .85)
K = np.array([[.0, .015, 2.62, 2.58, 2, 2, 2.60], [.04, .17, 2.78, 2.42, 2, 2, 2.60], [.15, .34, 2.93, 2.26, 2, 2, 2.60], [.40, .58, 3.12, 2.05, 2.05, 2.05, 2.62], [.80, .84, 3.32, 1.84, 2.1, 2.1, 2.68], [1.30, 1.09, 3.51, 1.68, 2.15, 2.15, 2.78], [1.80, 1.28, 3.66, 1.57, 2.2, 2.2, 2.90], [2.20, 1.40, 3.775, 1.51, 2.25, 2.2, 3.00], [2.34, 1.435, 3.835, 1.49, 2.25, 2.2, 3.03], [2.60, 1.50, 4.05, 1.465, 2.25, 2.2, 3.09], [2.90, 1.56, 4.30, 1.44, 2.25, 2.2, 3.15], [3.20, 1.61, 4.535, 1.42, 2.2, 2.2, 3.21], [3.50, 1.655, 4.725, 1.40, 2.15, 2.2, 3.27], [4.00, 1.72, 4.965, 1.38, 2.1, 2.2, 3.35], [4.60, 1.785, 5.14, 1.365, 2.05, 2.2, 3.42],
[5.40, 1.84, 5.285, 1.355, 2, 2.2, 3.47], [6.40, 1.88, 5.36, 1.35, 2, 2.2, 3.50], [12, 1.88, 5.36, 1.35, 2, 2.2, 3.50], [24, 1.88, 5.36, 1.35, 2, 2.2, 3.50], [26, 1.865, 5.36, 1.44, 2, 2.2, 3.52], [28, 1.78, 5.355, 1.75, 2, 2.1, 3.62], [30, 1.60, 5.33, 2.16, 2, 2.05, 3.78], [32, 1.34, 5.28, 2.63, 2, 2, 3.96], [34, 1.02, 5.20, 3.13, 2, 2, 4.16], [36, .66, 5.08, 3.67, 2, 2, 4.37], [37.4, .39, 4.97, 4.05, 2, 2, 4.51], [38.2, .22, 4.88, 4.30, 2, 2, 4.59], [38.55, .13, 4.80, 4.44, 2, 2, 4.62]])
FK = [Pchip(K[:, 0], K[:, i]) for i in range(1, 7)]; ZA, ZB = 0., 38.55; TH = KG.TH
usa(KG, 'sec', 'Sp', 'Snn', 'Th', 'Tx', 'liso', 'marco')
_a = lambda L: [(s, (Th(s, v) if k else Tx(s, v)) * LT) for s, v, k in L]
PAR = liso(_a([(2.345, .045, 0), (2.385, .40, 0), (2.62, 3.80, 1), (2.985, 4.33, 1), (3.085, .42, 0), (3.115, .045, 0)]), [.03, .30, .06, .06, .30, .03], .045)
TRI = liso(_a([(2.695, 3.795, 1), (3.40, 3.80, 1), (3.375, 4.40, 1), (3.045, 4.365, 1)]), .06, .045)
LAD = liso(_a([(3.475, 3.80, 1), (4.03, 3.90, 1), (3.90, 4.30, 1), (3.45, 4.42, 1)]), [.06, .10, .10, .06], .045); VEN = []
def cascara(enc=0., s0=0., s1=ZB, nt=44, cab=.075, resto=.75):
    """media cáscara derecha partida en piel y vidrios; junto a los parabrisas la malla es más fina"""
    L = [PAR, TRI, LAD]; ss_ = [s0]
    while ss_[-1] < s1 - 1e-6: s = ss_[-1]; ss_.append(min(s1, s + (.02 if s < .08 else .05 if s < .3 else .11 if s < 1.5 else cab if s < 4.3 else .30 if s < 6.4 else resto if s < 24 else .5)))
    pts = np.array([(s, t * LT) for s in ss_ for t in np.linspace(0, 1, nt if s > .1 else 20)]); ok = np.ones(len(pts), bool)
    for l in L: ok &= np.min(np.linalg.norm(pts[:, None] - l[None], axis=2), axis=1) > .034
    ok |= (pts[:, 1] < 1e-9) | (pts[:, 1] > LT - 1e-9) | (pts[:, 0] < s0 + 1e-9) | (pts[:, 0] > s1 - 1e-9); v, f = parte(pts[ok], L); ce = v[f].mean(1); en = np.zeros(len(f), int)
    for i, l in enumerate(L): en[dentro(l, ce)] = i + 1
    P = np.array([Sp(s, cl(t / LT), enc) for s, t in v]); N = np.array([Snn(s, cl(t / LT), enc) for s, t in v]); return P, N, f, en
def fuselaje():
    P, N, f, en = cascara(); piel = Malla(); piel.tri(P[f[en == 0]], N[f[en == 0]], cod(KF, .28)); vid = Malla(); w = en > 0; vid.tri(P[f[w]], N[f[w]], (.02, .025, .03, 0, .05, 0)); m = Malla(); g = (*lin('#23262a'), 0, .5, 0)
    for l in (PAR, TRI, LAD): m.junta(marco(l, g, -.014, .034, .009))
    return piel, vid, m
def pared(s, h, e=0., sx=1): t = Th(s, h, 0); return Sp(s, t) * [sx, 1, 1] + Snn(s, t) * [sx, 1, 1] * e
def placa_(s0, s1, h0, h1, a, sx, r=.1, e=.006, borde=None, k=5):
    """placa pegada a la lámina, con esquinas redondas"""
    L = remuestra(redondea([(s0, h0), (s1, h0), (s1, h1), (s0, h1)], r, k), .3); n = lambda s, h: Snn(s, Th(s, h)) * [sx, 1, 1]; P = np.array([pared(s, h, e, sx) for s, h in L]); m = Malla()
    if a is not None: ce = ((s0 + s1) / 2, (h0 + h1) / 2); c = pared(*ce, e + (.004 if s1 - s0 < 1 else .02), sx); q = Malla(); q.tri([[c, P[i], P[(i + 1) % len(P)]] for i in range(len(P))], [[n(*ce), n(*L[i]), n(*L[(i + 1) % len(L)])] for i in range(len(P))], a); m.junta(q)
    if borde: m.junta(tubo(np.vstack([P, P[:1]]), borde[0], borde[1], borde[2] if len(borde) > 2 else 5, tapas=False))
    return m
def ventanas():
    m = Malla(); lin_ = (*lin('#7d848a'), 0, .5, .3); sal = (*lin('#8b9298'), 0, .45, .4)
    for sx in (-1, 1):
        for i, s in enumerate(np.arange(6.95, 31.0, .508)):
            if 15.55 < s < 15.95: continue
            hh = 3.96 if s < 28 else 3.96; m.junta(placa_(s - .125, s + .125, hh - .175, hh + .175, VIO, sx, .11, .003, (.0095, lin_, 4), 4))
        for s0, s1, h0, h1, r in ((5.42, 6.28, 2.72, 4.55, .16), (31.20, 31.96, 2.80, 4.45, .16), (16.55, 17.06, 3.35, 4.32, .08), (17.50, 18.01, 3.35, 4.32, .08)): m.junta(placa_(s0, s1, h0, h1, None, sx, r, .001, (.0075, GRI, 4), 6)); 
        for s0, s1, h0, h1, r in ((9.3, 10.55, 1.62, 2.55, .12), (24.2, 25.4, 1.78, 2.62, .12)):
            if sx > 0: m.junta(placa_(s0, s1, h0, h1, None, sx, r, .001, (.0075, GRI, 4), 6))
        for s, h in ((5.80, 3.98), (31.55, 3.98)): m.junta(placa_(s - .09, s + .09, h - .13, h + .13, VIO, sx, .07, .003, (.009, sal, 4)))
        for s, h in ((6.10, 3.45), (31.80, 3.45)): m.junta(caja(pared(s, h, .004, sx), (.02, .05, .20), sal, .006))
    return m
# ---- ala
XK, XT = 5.7, 17.0; UF, UFB = .745, .72
def est(x): a = abs(x); f = cl((a - XK) / (XT - XK)); le = 13.75 + .523 * a - .62 * cl((4.6 - a) / 4.6) ** 1.4; te = 21.05 if a < XK else 21.05 + 3.15 * f; return 1.76 + a * .105 + .0010 * max(0, a - 6) ** 2, le, te - le, math.radians(1.2 - 3.0 * cl(a / 16)), .150 - .045 * cl(a / 8)
usa(KG, 'pt', 'perf', 'ani', 'movil', 'bis', 'raiz')
XF1, XF2, XAL = (2.15, 5.60), (5.78, 12.30), (12.42, 15.75); LETT = est(XT)
def perfil_t(ce, c, an, gr, z0): u = (1 - np.cos(np.linspace(0, 1, 17) * PI)) / 2; _, p, _ = naca(0, gr, xs=u); Q = [(q, v) for q, v in zip(u[::-1], p[::-1])] + [(q, -v) for q, v in zip(u[1:-1], p[1:-1])]; return [(ce[0] - math.sin(an) * v * c, ce[1] + math.cos(an) * v * c, z0 + q * c) for q, v in Q]
def aletas():                                            # punta partida: una aleta para arriba y otra para abajo
    m = Malla(); h, le, c, _, g = est(XT); z = le - S0; y = h - H0
    for ruta in ([(0, 0, 1, 0, .115), (.16, .02, 1, 0, .22), (.42, .10, .93, .12, .50), (.62, .28, .84, .28, .92), (.74, .52, .75, .46, 1.18), (.90, 1.05, .60, .83, 1.27), (1.05, 1.62, .46, 1.22, 1.30), (1.17, 2.10, .34, 1.55, 1.30), (1.205, 2.24, .22, 1.68, 1.30), (1.215, 2.28, .08, 1.82, 1.30)], [(.10, .0, .74, .36, -.10), (.28, -.06, .66, .46, -.45), (.46, -.22, .55, .62, -.85), (.64, -.46, .42, .82, -.98), (.78, -.68, .30, 1.0, -.98), (.82, -.74, .16, 1.12, -.98)]):
        G = [perfil_t((XT + a, y + b), c * k, an, g * .92, z + dz) for a, b, k, dz, an in ruta]; m.junta(rejilla(np.array(G), cod(KW, .28), cv=True, tope=45, tapa0=True, tapa1=True))
    return m
def ala():
    m = Malla(); us, ub = KG.cos_(UF, 22), KG.cos_(UFB, 22); xs = np.r_[1.2, 1.95, 2.10, 2.8, 3.6, 4.4, 5.1, 5.7, 6.6, 7.8, 9.2, 10.6, 12.0, 13.4, 14.8, 15.80]; G = []
    for x in xs: A = ani(x, us, ub); A = raiz(A) if x == 1.2 else A; a, b = A[0], A[-1]; G.append([a - [0, .003, 0]] + A + [b + [0, .003, 0], b + [0, .03, -.05], a + [0, -.03, -.05]])
    m.junta(rejilla(np.array(G), cod(KW, .28), cv=True, tope=35, tapa0=True, tapa1=True)); f = (1 - np.cos(np.linspace(0, 1, 23) * PI)) / 2; m.junta(rejilla(np.array([ani(x, f, f) for x in (15.80, 16.4, XT)]), cod(KW, .28), cv=True, tope=45, tapa0=True, tapa1=True), aletas())
    tr = np.linspace(.70, 1, 9)
    for x0, x1 in ((1.2, XF1[0] - .02), (XF1[1] + .02, XF2[0] - .02), (XF2[1] + .02, XAL[0] - .02)): A = [ani(x, tr, tr) for x in (x0, x1)]; A[0] = raiz(A[0]) if x0 == 1.2 else A[0]; m.junta(rejilla(np.array([np.array(q) for q in A]), cod(KW, .28), cv=True, tope=40, tapa0=True, tapa1=True))
    for x, l in ((3.35, 2.5), (7.25, 2.4), (9.55, 2.1), (11.75, 1.7)):       # carenados de los rieles de flaps
        b = pt(x, .74, -.075); G = [[(x + r * w * math.cos(q), b[1] - .10 - .06 * f + r * hh * math.sin(q), b[2] - l * .42 + l * f) for q in np.arange(14) / 14 * 2 * PI] for f, r in ((0, .05), (.06, .45), (.2, .85), (.42, 1), (.68, .82), (.88, .42), (1, .04)) for w, hh in ((.15, .17),)]; m.junta(rejilla(np.array(G), cod(KW, .3), cv=True, tope=60, tapa0=True, tapa1=True))
    for x in np.arange(13.4, 16.6, .7): b = pt(x, 1, 0); m.junta(tubo([(b[0], b[1], b[2] - .02), (b[0], b[1] - .02, b[2] + .26)], [.004, .002], NEG, 5))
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
XG = 4.83; HE = np.array([XG, 1.70 - H0, 12.62 - S0])
def gondola():
    m = Malla(); c = np.array([XG, 1.70 - H0, 12.30 - S0]); k = 72; ap = lambda q: 1 - .075 * max(0, -math.sin(q)) ** 2   # más chata por abajo
    def rev(P, a, tope=40, picos=0): G = [[(c[0] + r * math.cos(q), c[1] + r * ap(q) * math.sin(q), c[2] + z + (picos * (abs(((i * 18 / k) % 1) - .5) * 2 - .5) if j == len(P) - 1 else 0)) for i, q in enumerate(np.arange(k) / k * 2 * PI)] for j, (r, z) in enumerate(P)]; return rejilla(np.array(G), a, cv=True, tope=tope)
    def cara(q, sg):                                       # sg: 1 mira hacia afuera del eje, -1 hacia adentro
        P, N = np.concatenate(q.P), np.concatenate(q.N); d = P - c; d[..., 2] = 0; return q if (N * d).sum() * sg > 0 else q.reves()
    ext = cara(rev([(1.075, .10), (1.115, .24), (1.165, .55), (1.205, 1.0), (1.215, 1.5), (1.20, 2.1), (1.15, 2.75), (1.07, 3.30), (.985, 3.72)], cod(KN, .26), 40, .17), 1); la = rev([(1.075, .10), (1.045, .025), (1.00, -.01), (.955, .012), (.925, .06), (.905, .14)], CRO, 80); la = la if np.concatenate(la.N)[..., 2].mean() < 0 else la.reves(); m.junta(ext, la); q = rev([(.905, .14), (.885, .30), (.885, .55)], (*lin('#9aa1a7'), 0, .45, .3), 60); r2 = rev([(.975, 3.70), (1.03, 3.2), (1.05, 2.6)], NEG, 60, 0)
    m.junta(cara(q, -1), cara(r2, -1))
    fo = [torno(P, c, NEG, 'z', 40) for P in ([(.885, .55), (0, .56)], [(1.04, 2.7), (.70, 2.6)])]; fo = [q if np.concatenate(q.N)[..., 2].mean() * sg > 0 else q.reves() for q, sg in zip(fo, (-1, 1))]; m.junta(*fo, torno([(.70, 2.55), (.72, 3.1), (.67, 3.8), (.56, 4.45), (.495, 4.72)], c, (*lin('#b8bdc1'), 0, .38, .35), 'z', 48, 40), torno([(.50, 4.40), (.47, 4.90), (.435, 5.02)], c, TIT, 'z', 48, 40), torno([(.42, 4.95), (.44, 4.6)], c, NEG, 'z', 36), torno([(.34, 4.55), (.31, 5.0), (.20, 5.45), (.09, 5.72), (0, 5.78)], c, ESC, 'z', 32, 40))
    G = []                                                 # pilón
    for f in np.linspace(0, 1, 9): s = 12.30 + 1.35 + 6.2 * f; w = .02 + .19 * math.sin(min(1, f * 1.6 + .08) * PI / 2) * (1 - .75 * max(0, f - .55) / .45); _, le, cu, _, gr = est(XG); u = (s - le) / cu; ar = pt(XG, cl(u, .02, 1), -.02)[1] if u > 0 else 1.70 - H0 + 1.14 + .22 * f; ar = ar if u > .03 else max(ar, 1.70 - H0 + 1.10 + .30 * f); ab = (1.70 - H0 + .95) if s < 16.0 else 1.70 - H0 + .62 + .03 * (s - 16); ab = min(ab, ar - .03); G.append([(XG + w * a, y, s - S0) for a, y in ((-.55, ar), (0, ar + .025), (.55, ar), (1, (ar + ab) / 2), (.9, ab), (-.9, ab), (-1, (ar + ab) / 2))])
    m.junta(rejilla(np.array(G), cod(KN, .3), cv=True, tope=50, tapa0=True, tapa1=True))
    for sg in (1,): q = [np.array([XG - 1.19 * math.cos(.62) + dx, 1.70 - H0 + 1.19 * math.sin(.62) + dy, 12.30 + z - S0]) for z, dx, dy in ((.75, .02, -.02), (1.5, .02, -.02), (1.45, -.20, .15), (1.15, -.15, .11))]; A = np.array(q); B = A + [.012, .016, 0]; m.junta(rejilla(np.array([A, B]), cod(KN, .3), cv=True, tope=30, tapa0=True, tapa1=True))
    P = lambda q, z: (np.array([c[0] + np.interp(z, [.24, 1, 1.5, 2.1, 2.75], [1.115, 1.205, 1.215, 1.20, 1.15]) * math.cos(q), c[1] + np.interp(z, [.24, 1, 1.5, 2.1, 2.75], [1.115, 1.205, 1.215, 1.20, 1.15]) * ap(q) * math.sin(q), c[2] + z]), np.array([math.cos(q), math.sin(q), 0]))
    lin_ = (*lin('#6d747a'), 0, .5, .2)
    for z in (.42, 1.95): m.junta(tubo(np.array([(lambda p, n: p + n * .0005)(*P(q, z)) for q in np.linspace(0, 2 * PI, 61)]), .006, lin_, 4, tapas=False))
    for q in (-PI / 2, .95, PI - .95): m.junta(tubo(np.array([(lambda p, n: p + n * .0005)(*P(q, z)) for z in np.linspace(.42, 1.95, 7)]), .005, lin_, 4))
    for i in range(40): p, n = P(i / 40 * 2 * PI, .45); m.junta(tornillo(p + n * .001, n, .010, i * 37 % 180))
    for z in np.linspace(.62, 1.85, 5): p, n = P(-PI / 2, z); m.junta(caja(p + n * .004, (.14, .012, .06), GRI, .004))
    for sg in (0, PI): p, n = P(sg - .12, 1.10); R, q = base_(p + n * .002, n); m.junta(caja((0, .002, 0), (.26, .008, .32), (*lin('#c9ced2'), 0, .4, .1), .003).mueve(R, q))
    return m
def abanico():
    m = Malla(); az = (*lin('#4d545b'), 0, .30, .75); fi = (*lin('#c7ccd0'), 0, .22, .9); n = 9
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
def ev(h): f = (h - 5.2) / (HD1 - 5.2); return 31.35 + 5.15 * f, 35.65 + 2.45 * f, 37.35 + 1.45 * f
def fp(h, u, v): a, _, c = ev(h); return np.array([v * (c - a), h - H0, a - S0 + u * (c - a)])
def deriva_():
    m = Malla(); G = []
    for h in np.r_[4.75, 5.4, 6.3, 7.4, 8.5, 9.6, 10.7, 11.7, 12.12]: a, b, c = ev(h); ub = (b - a) / (c - a) - .004; us = KG.cos_(ub, 18); _, p, _ = naca(0, .105, xs=us); G.append([fp(h, u, v) for u, v in zip(us[::-1], p[::-1])] + [fp(h, u, -v) for u, v in zip(us[1:], p[1:])] + [fp(h, us[-1] - .01, -p[-1] * .8), fp(h, us[-1] - .01, p[-1] * .8)])
    m.junta(rejilla(np.array(G), cod(KD, .28), cv=True, tope=35, tapa0=True, tapa1=True)); us = (1 - np.cos(np.linspace(0, 1, 19) * PI)) / 2; G = []
    for h, k, q in ((12.12, 1, 1), (12.17, .9, .97), (12.215, .66, .90), (12.24, .35, .80), (12.25, .06, .70)): _, p, _ = naca(0, .105 * k, xs=us); G.append([fp(h, .5 + (u - .5) * q, v) for u, v in list(zip(us[::-1], p[::-1])) + [(u, -v) for u, v in zip(us[1:-1], p[1:-1])]])
    m.junta(rejilla(np.array(G), cod(KD, .28), cv=True, tope=45, tapa0=True, tapa1=True)); hd = Pchip([27.6, 29.0, 30.6, 31.6, 32.3], [5.32, 5.42, 5.72, 6.10, 6.75]); G = []
    for s in np.linspace(27.6, 32.3, 20): yb = float(FK[1](s)) - .10; H = max(.03, float(hd(s)) - yb); w = .02 + .15 * float(ss(27.8, 32, s)); G.append([(math.copysign(1, t) * w * abs(t) ** .7, yb - H0 + H * (1 - abs(t) ** 1.7), s - S0) for t in np.linspace(-1, 1, 17)])
    return m.junta(rejilla(np.array(G), cod(KD, .28), tope=60))
def timon_():
    G = []
    for h in np.linspace(5.32, 12.08, 14): a, b, c = ev(h); u0 = (b - a) / (c - a) + .004; us = np.linspace(u0, 1, 8); _, p, _ = naca(0, .105, xs=us); p = p * np.linspace(.97, 1, 8); na = [(u0 - .012 * math.cos(t), p[0] * math.sin(t)) for t in np.linspace(-PI / 2, PI / 2, 8)[1:-1]]; G.append([fp(h, u, v) for u, v in list(zip(us[::-1], p[::-1])) + na[::-1] + [(u, -v) for u, v in zip(us, p)]])
    return rejilla(np.array(G), cod(KD, .3), cv=True, tope=40, tapa0=True, tapa1=True)
XH = 7.17
def eh(x): a = abs(x) / XH; return 33.05 + 4.15 * a, 36.10 + 2.15 * a, 37.15 + 1.45 * a
def hp(x, u, v): a, _, c = eh(x); return np.array([x, 4.42 + abs(x) * .115 - H0 + v * (c - a), a - S0 + u * (c - a)])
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
    n(bola((0, top(17.5) + .03, 17.5 - S0), (.07, .09, .09), (*lin('#8e0d0d'), 0, .12, 0), 16, 10), bola((0, 1.14 - H0, 17.0 - S0), (.07, .07, .09), (*lin('#8e0d0d'), 0, .12, 0), 16, 10), torno([(.115, 38.50), (.10, 38.62), (.075, 38.60), (.07, 38.45)], (0, 4.62 - H0, -S0), TIT, 'z', 24))
    for sx in (-1, 1):
        for h in ((2.62, 2.40) if sx < 0 else (2.62, 2.40)): p = pared(1.95, h, 0, sx); n(tubo(curva([p, p + [sx * .10, -.01, -.02], p + [sx * .13, -.015, -.10], p + [sx * .13, -.015, -.34]], 5), .016, CRO, 12))
        p = pared(2.15, 2.95, .004, sx); n(torno([(0, .006), (.05, .006), (.055, 0)], (0, 0, 0), GRI, 'y', 18).mueve(*base_(p, Snn(2.15, Th(2.15, 2.95)) * [sx, 1, 1])))
        q = [Sp(2.30, Tx(2.30, .10)), Sp(2.72, Tx(2.72, .16)), Sp(2.99, Tx(2.99, .17))]; N = Snn(2.6, Tx(2.6, .2)); n(tubo([(a * [sx, 1, 1] + N * [sx, 1, 1] * e) for a, e in zip(q, (.03, .045, .035))], [.013, .010, .006], NEG, 8), tubo([(Sp(s, Tx(s, x)) + N * .026) * [sx, 1, 1] for s, x in ((2.52, .15), (3.00, .19))], .010, HUL, 7), torno([(0, .03), (.032, .028), (.036, 0)], q[0] * [sx, 1, 1], NEG, 'y', 14))
        b = pt(XT, .02, 0); n(bola((sx * (XT + .10), b[1] + .02, b[2] + .10), (.07, .05, .16), (*lin('#c01712' if sx < 0 else '#0e8f3e'), 0, .06, 0), 16, 10)); b = pt(2.35, .0, 0); n(bola((sx * 2.35, b[1] + .01, b[2] + .05), (.16, .09, .10), (*lin('#dfe6ea'), 0, .05, .3), 16, 10))
        for x in (2.4, 4.2, 5.8): b = hp(x, 1, 0); n(tubo([(sx * b[0], b[1], b[2] - .02), (sx * b[0], b[1] - .02, b[2] + .22)], [.004, .002], NEG, 5))
        n(caja(pared(33.9, 4.45, .006, sx), (.03, .60, 1.10), (*lin('#9aa1a7'), 0, .35, .6), .008))
    for h in (7.6, 9.4, 11.2): c = ev(h)[2]; n(tubo([(0, h - H0, c - S0 - .02), (0, h - H0 - .02, c - S0 + .22)], [.004, .002], NEG, 5))
    return m
def calca(sg):
    s0, s1, h0, h1 = 28.5, 30.7, 4.42, 4.87; fr = [[(Sp(s, Th(s, h)) + Snn(s, Th(s, h)) * .006, Snn(s, Th(s, h))) for h in np.linspace(h0, h1, 5)] for s in np.linspace(s0, s1, 10)]; P, Q, U = [], [], []; F = np.array([sg, 1, 1.])
    for i in range(9):
        for j in range(4):
            for t in (((0, 0), (1, 0), (1, 1)), ((0, 0), (1, 1), (0, 1))): I = [(i + a, j + b) for a, b in t]; P.append([fr[a][b][0] * F for a, b in I]); Q.append([fr[a][b][1] * F for a, b in I]); U.append([(a / 9 if sg < 0 else 1 - a / 9, b / 4) for a, b in I])
    m = Malla(); m.tri(P, Q, (1, 1, 1, 0, .3, 0), U); return m
# ---- cabina de vuelo por dentro
EN = .075; FO = (*lin('#9a968b'), 18, .85, 0); FO2 = (*lin('#6d6c67'), 18, .8, 0); ALF = (*lin('#2b2d30'), 12, .95, 0); HS = 2.70; SZ = 4.62
usa(IK, 'en3'); marco_ = marco_i
def cerco(L): A0, N = en3(L); A1 = en3(L, EN)[0]; return marco_i(A0, A1, N, _hacia(A0, N, True))
def forro_m():
    P, N, f, en = cascara(EN, 1.95, SZ, 40, .09); h = P[f].mean(1)[:, 1] + H0; m = Malla(); q = en == 0; a = q & (h > 3.62); b = q & (h <= 3.62); m.tri(P[f[a | b]], N[f[a | b]], FO); m.reves()
    for l in (PAR, TRI, LAD): m.junta(cerco(l))
    x = lambda s, h: float(np.interp(-h, -sec(s, EN)[1], sec(s, EN)[0]))
    for h0, h1, sale, c in ((3.60, 3.74, .045, GR2), (3.02, 3.10, .02, GR2)):   # moldura bajo las ventanas
        G = [[(x(s, h) - d, h - H0, s - S0) for h, d in ((h0, 0), (h0 + .012, sale * .8), ((h0 + h1) / 2, sale), (h1 - .012, sale * .8), (h1, 0))] for s in np.linspace(2.52, SZ - .01, 22)]; r = rejilla(np.array(G), c, tope=50); m.junta(r if np.concatenate(r.N)[..., 0].sum() < 0 else r.reves())
    return m
def adentro():
    m = Malla(); n = m.junta; import asientos as A_; A_.FINO = True; y = lambda h: h - H0; z = lambda s: s - S0; CON = (*lin('#8d8f8d'), 18, .7, 0); TAP = (*lin('#5d6063'), 18, .65, 0); NE_ = (*lin('#1b1c1e'), 18, .6, 0); MET = (*lin('#a4a9ad'), 0, .35, .8)
    for s in (-1, 1):
        n(A_.asiento_n(.50, .52, .64, .27, 11, 5, s, False, .34, True).mueve(t=(s * .53, y(2.985), z(3.42))))
        w = float(sec(3.3, EN)[0].max()); n(caja((s * 1.18, y(2.99), z(3.30)), (.42, .56, 1.35), CON, .03), caja((s * 1.18, y(3.278), z(3.30)), (.40, .012, 1.30), TAP, .005))   # consola lateral
        for i, (dz, r) in enumerate(((-.42, .050), (-.28, .022), (-.20, .022))): n(torno([(r, 0), (r, .012), (r * .8, .016), (r * .72, .004), (0, .004)], (s * 1.12, y(3.284), z(3.30 + dz)), MET if i == 0 else NE_, 'y', 26))
        n(caja((s * 1.16, y(3.30), z(3.62)), (.24, .03, .30), (*lin('#c9c4b4'), 18, .8, 0), .004), tubo(curva([(s * 1.30, y(3.30), z(2.86)), (s * 1.32, y(3.40), z(2.90)), (s * 1.28, y(3.46), z(3.02))], 6), .014, NE_, 10))   # cartas y micrófono
        # tablero de fusibles a la espalda de cada piloto
        x0, x1, h0, h1 = .52, 1.28, 2.95, 4.35; n(caja((s * (x0 + x1) / 2, y((h0 + h1) / 2), z(SZ - .06)), (x1 - x0, h1 - h0, .06), (*lin('#7b7d7c'), 18, .7, 0), .01))
        for j in range(17):
            for i in range(13): p = (s * (x0 + .06 + i * .053), y(h0 + .09 + j * .076), z(SZ - .092)); n(torno([(.0085, .004), (.0085, -.003), (.006, -.004), (.006, -.012), (0, -.012)], p, NE_ if (i * 7 + j * 3) % 11 else (*lin('#b8bcc0'), 0, .5, 0), 'z', 7))
        for j in range(5): n(caja((s * (x0 + x1) / 2, y(h0 + .13 + j * .304), z(SZ - .0915)), (x1 - x0 - .06, .004, .002), (*lin('#d9d7cd'), 0, .7, 0), .0005))
        for i in range(2): n(tubo(curva([(s * (1.33 - .03 * i), y(4.36), z(3.40 + .1 * i)), (s * 1.30, y(4.40), z(3.50 + .1 * i)), (s * (1.33 - .03 * i), y(4.38), z(3.62 + .1 * i))], 5), .012, NE_, 9))   # agarraderas
    F = [[(x, y(HS), z(s)) for x in np.linspace(-1, 1, 5) * (float(np.interp(-HS, -sec(s, EN)[1], sec(s, EN)[0])) + .02)] for s in np.linspace(2.0, SZ, 8)]; q = rejilla(np.array(F), ALF); n(q if q.N[0][..., 1].mean() > 0 else q.reves())
    A = [Sp(SZ, t, EN) for t in np.linspace(0, 1, 40)]; A = A + [p * [-1, 1, 1] for p in A[::-1]]; ce = np.mean(A, 0); q = malla([[ce, A[i], A[(i + 1) % 80]] for i in range(80)], FO); q.N[0][:] = [0, 0, -1]; n(q)
    n(caja((0, y(3.62), z(SZ - .02)), (.62, 1.86, .035), (*lin('#a8a49a'), 18, .75, 0), .012), caja((0, y(3.62), z(SZ - .036)), (.54, 1.78, .012), (*lin('#b4b0a5'), 18, .75, 0), .01), torno([(0, -.05), (.018, -.05), (.026, -.04), (.026, -.02), (.012, 0)], (.21, y(3.55), z(SZ - .04)), MET, 'z', 16), torno([(0, -.006), (.012, -.006), (.014, 0)], (0, y(4.12), z(SZ - .04)), MET, 'z', 16))   # puerta con mirilla
    n(caja((0, y(3.02), z(SZ - .16)), (.44, .09, .24), (*lin('#3d4a5c'), 16, .9, 0), .03), caja((0, y(3.34), z(SZ - .075)), (.42, .50, .06), (*lin('#3d4a5c'), 16, .9, 0), .025)); return m   # asiento plegable
