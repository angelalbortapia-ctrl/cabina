# El King Air B200GT por fuera, a su medida: 16.61 m de envergadura, 13.36 de largo, 4.52 de alto, hélices de 4 palas y 2.36 m,
# entre ejes 4.56 y vía 5.23. Perfil y plantas medidos en el dibujo de tres vistas de la NASA (dominio público, EG-0057-01).
# s = metros desde la nariz, h = metros sobre el piso; en el archivo z = s - 4.50, y = h - 1.75, x a la derecha.
from c172 import *; import c172 as C; from gente import cuerpo
S0, H0 = 4.50, 1.75
def z_(s): return np.asarray(s, float) - S0
def y_(h): return np.asarray(h, float) - H0
KF, KW, KS, KD, KN = 21, 22, 23, 24, 25                 # fuselaje, ala, cola, deriva, góndolas
NEG = (*lin('#121315'), 0, .62, 0); BOTA = (*lin('#17181a'), 13, .80, 0); CRO = (*lin('#e4e7ea'), 0, .12, .95); ESC = (*lin('#b9b2a8'), 0, .28, .92)
# ---- fuselaje: s, medio ancho, arriba, abajo, exponentes, altura del ancho máximo
K = np.array([[.0, .012, 1.49, 1.46, 2, 2, 1.475], [.02, .075, 1.59, 1.37, 2, 2, 1.475], [.10, .175, 1.68, 1.275, 2.05, 2.05, 1.475], [.27, .275, 1.765, 1.200, 2.1, 2.1, 1.475], [.47, .352, 1.840, 1.143, 2.15, 2.15, 1.48], [.68, .428, 1.905, 1.102, 2.2, 2.2, 1.49], [.98, .515, 1.990, 1.062, 2.25, 2.3, 1.51], [1.39, .602, 2.115, 1.025, 2.3, 2.5, 1.54], [1.80, .672, 2.225, 1.000, 2.35, 2.7, 1.58],
[2.08, .706, 2.290, .985, 2.4, 2.8, 1.62], [2.20, .718, 2.345, .980, 2.4, 2.9, 1.64], [2.40, .735, 2.470, .970, 2.45, 2.9, 1.68], [2.60, .750, 2.590, .955, 2.5, 3.0, 1.71], [2.80, .762, 2.690, .943, 2.55, 3.0, 1.74], [2.98, .770, 2.738, .935, 2.6, 3.1, 1.76], [3.20, .775, 2.755, .922, 2.6, 3.2, 1.78], [3.55, .775, 2.757, .905, 2.6, 3.2, 1.78], [4.6, .775, 2.748, .925, 2.6, 3.2, 1.78], [5.8, .775, 2.728, .940, 2.6, 3.1, 1.78], [6.5, .768, 2.716, .972, 2.6, 3.0, 1.79],
[7.2, .728, 2.700, 1.030, 2.55, 2.8, 1.82], [8.05, .652, 2.640, 1.160, 2.5, 2.6, 1.87], [8.9, .557, 2.545, 1.300, 2.45, 2.5, 1.92], [9.72, .452, 2.445, 1.415, 2.4, 2.4, 1.95], [10.55, .345, 2.345, 1.535, 2.3, 2.3, 1.96], [11.2, .240, 2.265, 1.630, 2.2, 2.2, 1.96], [11.64, .140, 2.215, 1.700, 2.1, 2.1, 1.97], [11.90, .050, 2.185, 1.950, 2, 2, 2.06]])
FK = [Pchip(K[:, 0], K[:, i]) for i in range(1, 7)]; ZA, ZB = 0., 11.90; TH = np.concatenate([np.linspace(PI / 2, 0, 100), np.linspace(0, -PI / 2, 80)[1:]]); _m = {}
def sec(s, enc=0.):
    k = (round(float(s), 4), enc)
    if k not in _m:
        a, t, b, qa, qb, yc = [float(f(s)) for f in FK]; a -= enc; t -= enc; b += enc; si, c = np.sin(TH), np.cos(TH); e = np.where(si > 0, 2 / qa, 2 / qb); x = a * np.abs(c) ** e; y = yc + np.where(si > 0, t - yc, yc - b) * np.sign(si) * np.abs(si) ** e; d = np.r_[0, np.cumsum(np.hypot(np.diff(x), np.diff(y)))]; _m[k] = (x, y, d / d[-1])
    return _m[k]
def Sp(s, t, enc=0.): x, y, d = sec(s, enc); return np.array([np.interp(t, d, x), np.interp(t, d, y) - H0, s - S0])
def Snn(s, t, enc=0.):
    h = .015; a = Sp(min(ZB, s + h), t, enc) - Sp(max(ZA, s - h), t, enc); b = Sp(s, min(1, t + .008), enc) - Sp(s, max(0, t - .008), enc)
    if t < .008: b = np.array([1., 0, 0])
    if t > .992: b = np.array([-1., 0, 0])
    n = np.cross(a, b); L = np.linalg.norm(n); n = n / L if L > 1e-9 else np.array([0, 0, -1.]); p = Sp(s, t, enc); return n if n @ np.array([p[0] + 1e-6, p[1] - (float(FK[5](s)) - H0), -.02 if s < .3 else 0]) > 0 else -n
def Th(s, h, enc=0.): x, y, d = sec(s, enc); return float(np.interp(-h, -y, d))      # altura -> avance por el arco
def Tx(s, x, enc=0.): X, y, d = sec(s, enc); k = int(np.argmax(X)); return float(np.interp(x, X[:k + 1], d[:k + 1]))
LT = 2.2
def liso(L, r, h=.03, n=6): return remuestra(redondea(L, r, n), h)
W_PAR = [(s, Tx(s, x)) for s, x in ((2.150, .035), (2.158, .25), (2.195, .43), (2.265, .545), (2.40, .600), (2.55, .575), (2.655, .44), (2.700, .25), (2.712, .035))]
def cv_cer(P, n=5): P = np.array(P); Q = np.vstack([P[-3:], P, P[:3]]); c = curva(Q, n); return c[2 * n + n: 2 * n + n + len(P) * n]
PAR = liso([(s, t * LT) for s, t in W_PAR], .03, .03, 4)
TRI = liso([(s, Th(s, h) * LT) for s, h in ((2.475, 2.185), (2.735, 2.425), (2.745, 2.175))], .025, .02)
LAD = liso([(s, Th(s, h) * LT) for s, h in ((2.800, 2.462), (3.180, 2.485), (3.215, 2.165), (2.800, 2.150))], [.03, .07, .07, .03], .03)
VR = [4.18, 4.67, 5.16, 5.65, 6.15]
def redonda(s0, a, b, h0=2.245, n=36): return np.array([(s0 + a * math.cos(q), Th(s0 + a * math.cos(q), h0 + b * math.sin(q)) * LT) for q in np.arange(n) / n * 2 * PI])
VEN = [redonda(s, .172, .180) for s in VR] + [redonda(7.93, .200, .135, 2.20)]
def cascara(enc=0., s0=0., s1=ZB, paso=1., huecos=True):
    """media cáscara derecha partida en piel y vidrios"""
    L = [PAR, TRI, LAD] + VEN if huecos else []; ss_ = [s0]
    while ss_[-1] < s1 - 1e-6: s = ss_[-1]; ss_.append(min(s1, s + paso * (.012 if s < .04 else .03 if s < .2 else .06 if s < 1 else .075 if s < 3.4 else .13)))
    pts = []
    for s in ss_:
        for t in np.linspace(0, 1, int((26 if s > .08 else 14) / paso)): pts.append((s, t * LT))
    q = np.array(pts); ok = np.ones(len(q), bool)
    for l in L: ok &= np.min(np.linalg.norm(q[:, None] - l[None], axis=2), axis=1) > .022
    ok |= (q[:, 1] < 1e-9) | (q[:, 1] > LT - 1e-9) | (q[:, 0] < s0 + 1e-9) | (q[:, 0] > s1 - 1e-9); v, f = parte(q[ok], L); ce = v[f].mean(1); en = np.zeros(len(f), int)
    for i, l in enumerate(L): en[dentro(l, ce)] = i + 1
    P = np.array([Sp(s, cl(t / LT), enc) for s, t in v]); N = np.array([Snn(s, cl(t / LT), enc) for s, t in v]); return P, N, f, en
def marco(L, a, d0=-.004, d1=.012, alto=.004):
    A_, B_ = desfasa(L, d0), desfasa(L, d1); g = lambda Q: (np.array([Sp(s, cl(t / LT)) for s, t in Q]), np.array([Snn(s, cl(t / LT)) for s, t in Q])); A, na = g(A_); B, nb = g(B_); M = (A + B) / 2; n = na + nb; n /= np.linalg.norm(n, axis=1, keepdims=True); G = [A - na * .002, A + na * alto * .75, M + n * alto, B + nb * alto * .75, B - nb * .010]; return rejilla(np.array(G).transpose(1, 0, 2), a, cu=True, tope=70)
def fuselaje():
    P, N, f, en = cascara(paso=.62); piel = Malla(); piel.tri(P[f[en == 0]], N[f[en == 0]], cod(KF, .28)); vid = Malla(); w = en > 0; vid.tri(P[f[w]], N[f[w]], (.02, .025, .03, 0, .05, 0)); m = Malla(); g = (*lin('#1c1d20'), 0, .55, 0)
    for l in (PAR, TRI, LAD): m.junta(marco(l, g, -.010, .014, .007))
    for l in VEN: m.junta(marco(l, (*lin('#b9bdc2'), 0, .24, .85), -.016, .010, .007))
    return piel, vid, m
# ---- ala: tramo central recto y ala de afuera en flecha hacia adelante del borde de salida
XK, XT = 3.14, 8.06; DIE = .1045
def est(x):
    a = abs(x); f = cl((a - 3.70) / (XT - 3.70)); le = 3.75 if a < 3.02 else 3.75 + .28 * float(ss(3.0, 3.72, a)) if a < 3.72 else 4.03 + .245 * f; te = 5.965 if a < XK else 5.965 - (5.965 - 5.185) * (a - XK) / (XT - XK); return 1.120 + a * DIE, le, te - le, math.radians(2.6 - 3.4 * cl((a - 1) / 7)), .185 - .065 * cl((a - .8) / 7.2)
def pt(x, u, v): h, le, c, g, _ = est(x); q = (u - .3) * c; w = v * c; return np.array([x, h - H0 + w * math.cos(g) - q * math.sin(g), le - S0 + .3 * c + q * math.cos(g) + w * math.sin(g)])
def perf(gr, us, comba=.018): return naca(comba, gr, xs=np.asarray(us, float))
def ani(x, us, ub, f=1.): _, a, _ = perf(est(x)[4] * f, us); _, _, b = perf(est(x)[4] * f, ub); return [pt(x, u, v) for u, v in zip(us[::-1], a[::-1])] + [pt(x, u, v) for u, v in zip(ub[1:], b[1:])]
def cos_(u, n=20): return u * (1 - np.cos(np.linspace(0, 1, n + 1) * PI * .60)) / (1 - math.cos(PI * .60))
XF1, XF2, XAL = (.84, 2.22), (3.02, 4.96), (4.985, 7.80); UF, UFB = .790, .765
def aleta(t):                                            # recorrido de la punta: cuánto sale, cuánto sube y qué tan parada va
    L = 1.02; s = t * L; R = .34; am = math.radians(76); la = R * am
    if s < .06: return s, s * DIE, DIE
    s -= .06
    if s < la: q = s / R; return .06 + R * math.sin(q), .006 + R * (1 - math.cos(q)), DIE + q
    q = s - la; return .06 + R * math.sin(am) + q * math.cos(am), .006 + R * (1 - math.cos(am)) + q * math.sin(am), DIE + am
def raiz(A):                                             # la raíz del ala se corta contra la lámina: antes cruzaba la cabina
    Q = [np.array(a, float) for a in A]
    for q in Q: x, y, _ = sec(q[2] + S0); q[0] = float(np.interp(-(q[1] + H0), -y, x)) - .014
    return Q
def ala():
    m = Malla(); us, ub = cos_(UF), cos_(UFB); xs = np.r_[.55, .70, .84, 1.2, 1.7, 2.2, 2.61, 3.0, 3.1, 3.2, 3.3, 3.42, 3.56, 3.72, 4.1, 4.6, 5.1, 5.7, 6.3, 6.9, 7.4, 7.80]; G = []
    for x in xs:
        A = ani(x, us, ub); A = raiz(A) if x == .55 else A; a, b = A[0], A[-1]; k = .012 * est(x)[2] / 2; G.append([a - [0, .003, 0]] + A + [b + [0, .003, 0], b + [0, .016, -.02], a + [0, -.018, -.02]])
    m.junta(rejilla(np.array(G), cod(KW, .28), cv=True, tope=35, tapa0=True, tapa1=True)); f = cos_(1., 22); f = (1 - np.cos(np.linspace(0, 1, 23) * PI)) / 2; pu = [ani(x, f, f) for x in (7.80, 7.93, XT)]
    for t in np.linspace(0, 1, 19)[1:]:                    # aleta: el ala se dobla hacia arriba, se angosta y se va para atrás
        d, y0, an = aleta(t); k = 1 - .62 * float(ss(.0, 1., t)); c0 = np.array(ani(XT, f, f, max(.35, 1 - .55 * t))); ce = pt(XT, 0, 0); r = c0 - ce; r[:, 2] *= k; no = r[:, 1].copy() * (k ** .8); r[:, 0] = -math.sin(an) * no; r[:, 1] = math.cos(an) * no; pu.append(ce + r + [d, y0, .62 * float(ss(.05, 1.15, t)) * 1.0])
    A = pu[-1]; o = A.mean(0); pu.append(o + (A - o) * [.55, .55, .90] + [.004, .010, .012]); pu.append(o + (A - o) * [.12, .12, .70] + [.005, .014, .020])
    m.junta(rejilla(np.array([np.array(q) for q in pu]), cod(KW, .28), cv=True, tope=45, tapa0=True, tapa1=True)); 
    for x in (XF1[0] - .02,): A = ani(x, np.linspace(.74, 1, 8), np.linspace(.74, 1, 8)); B = raiz(ani(.55, np.linspace(.74, 1, 8), np.linspace(.74, 1, 8))); m.junta(rejilla(np.array([B, A]), cod(KW, .28), cv=True, tope=40, tapa0=True, tapa1=True))
    A = [ani(x, np.linspace(.74, 1, 8), np.linspace(.74, 1, 8)) for x in (XF1[1] + .02, XF2[0] - .02)]; m.junta(rejilla(np.array(A), cod(KW, .28), cv=True, tope=40, tapa0=True, tapa1=True)); return m
def movil(x0, x1, n=9, c=KS):
    G = []
    for x in np.linspace(x0, x1, n): us = np.linspace(UF + .006, 1, 9); xx, a, b = perf(est(x)[4], us); a = a - .0022 * (1 - (us - us[0]) / (1 - us[0])); me, g = (a[0] + b[0]) / 2, (a[0] - b[0]) / 2; na = [(us[0] - .020 * math.cos(t), me + g * math.sin(t)) for t in np.linspace(-PI / 2, PI / 2, 8)[1:-1]]; G.append([pt(x, u, v) for u, v in list(zip(us[::-1], a[::-1])) + na[::-1] + list(zip(us, b))[:-1] + [(1, b[-1] - .0008)]])
    return rejilla(np.array(G), cod(c, .3), cv=True, tope=35, tapa0=True, tapa1=True)
def bis(x0, x1, u=.80, v=-.012): return pt(x0, u, v), pt(x1, u, v)
# ---- góndolas de los motores
XG = 2.61; HE = np.array([XG, 1.625 - H0, 1.50 - S0]); RH = 1.18
NAC = np.array([[1.585, .205, 1.835, 1.420, 2], [1.64, .240, 1.862, 1.360, 2.1], [1.78, .290, 1.895, 1.250, 2.3], [2.05, .340, 1.930, 1.150, 2.5], [2.45, .378, 1.955, 1.085, 2.7], [3.00, .398, 1.968, 1.045, 2.8], [3.60, .398, 1.955, 1.030, 2.8], [4.20, .375, 1.905, 1.040, 2.7], [4.75, .315, 1.810, 1.085, 2.5], [5.15, .200, 1.690, 1.190, 2.3], [5.36, .090, 1.590, 1.320, 2.1], [5.43, .012, 1.520, 1.440, 2]])
def gondola():
    F = [Pchip(NAC[:, 0], NAC[:, i]) for i in range(1, 5)]; G = []; k = 44; m = Malla()
    for s in np.r_[1.585, 1.60, 1.63, 1.68, 1.75, np.linspace(1.85, 5.1, 24), 5.2, 5.28, 5.34, 5.39, 5.43]:
        a, t, b, q = [float(f(s)) for f in F]; yc = 1.60 if s < 4.5 else 1.60 - .12 * (s - 4.5); yc = cl(yc, b + .01, t - .01); fi = []
        for w in np.arange(k) / k * 2 * PI: c, i = math.cos(w), math.sin(w); fi.append((XG + a * math.copysign(abs(c) ** (2 / q), c), yc - H0 + (t - yc if i > 0 else yc - b) * math.copysign(abs(i) ** (2 / (q if i > 0 else q + .6)), i), s - S0))
        G.append(fi)
    m.junta(rejilla(np.array(G), cod(KN, .28), cv=True, tope=45)); A = np.array(G[0]); c = A.mean(0); m.junta(rejilla(np.array([A, c + (A - c) * .86 + [0, 0, .015], c + (A - c) * .80 + [0, 0, .10]]), NEG, cv=True, tope=60))
    # boca de la toma de aire, abajo del cono, con labio cromado
    L = super_(XG, 1.205 - H0, .185, .082, 3.2, 40); z0 = 1.700 - S0; fi = []
    for d, dz in ((-.020, .16), (-.018, .06), (-.010, .008), (0, -.004), (.010, .004), (.014, .03), (.014, .20)): l = desfasa(L, d); fi.append(np.c_[l, np.full(len(l), z0 + dz)])
    m.junta(rejilla(np.array(fi[:5]), CRO, cv=True, tope=80), rejilla(np.array(fi[4:]), GO, cv=True, tope=80)); o = fi[-1]; ce = o.mean(0); q = malla([[ce, o[i], o[(i + 1) % len(o)]] for i in range(len(o))], OS); m.junta(q if q.N[0][0, 0, 2] < 0 else q.reves())
    G = [np.c_[desfasa(L, d), np.full(len(L), 1.72 - S0 + dz)] + [0, dy, 0] for d, dz, dy in ((-.018, 0, 0), (-.026, .10, .01), (-.030, .28, .05), (-.02, .52, .12))]; m.junta(rejilla(np.array(G), cod(KN, .3), cv=True, tope=60))
    return m
def helices():
    m = Malla(); n = 22; R0, R1 = .19, RH; cu = Pchip([0, .10, .25, .5, .78, .93, 1], [.10, .125, .185, .215, .200, .165, .090]); gr = Pchip([0, .1, .25, .5, 1], [.75, .45, .17, .10, .06]); x, a, b = naca(.045, 1., xs=(1 - np.cos(np.linspace(0, 1, 10) * PI)) / 2); a0, g0 = (a + b) / 2, (a - b) / 2; bl = (*lin('#17181a'), 0, .40, 0); fr = (*lin('#e6e4dd'), 0, .5, 0); al = (*lin('#b9bdc1'), 0, .30, .85)
    for g in range(4):
        for tono, f0, f1 in ((al, 0, .10), (bl, .10, .87), (fr, .87, .915), (bl, .915, .955), (fr, .955, 1)):
            G = []
            for f in [f0, *[f for f in np.linspace(0, 1, n) if f0 < f < f1], f1]:
                r = R0 + (R1 - R0) * f; c = float(cu(f)); t = float(gr(f)); an = min(1.12, math.atan2(2.55, 2 * PI * max(r, .2))); q = []
                for u, v in [(u, q0 + t * h) for u, q0, h in zip(x[::-1], a0[::-1], g0[::-1])] + [(u, q0 - t * h) for u, q0, h in zip(x[1:-1], a0[1:-1], g0[1:-1])]: X = (u - .42) * c; Y = v * c; q.append((X * math.cos(an) - Y * math.sin(an), r, -(X * math.sin(an) + Y * math.cos(an))))
                G.append(q)
            m.junta(rejilla(np.array(G), tono, cv=True, tope=50, tapa0=f0 == 0, tapa1=f1 == 1).mueve(rot((0, 0, 1), g * 90)))
        m.junta(torno([(.055, .14), (.062, .17), (.062, .215), (.048, .225)], (0, 0, 0), al, 'y', 18).mueve(rot((0, 0, 1), g * 90)))
    return m
def conos(): q = curva([(a, 0, b) for a, b in ((0, -.355), (.018, -.350), (.052, -.325), (.095, -.262), (.138, -.168), (.170, -.070), (.186, .015), (.192, .070), (.192, .078))], 3); return torno([(max(0, a), b) for a, _, b in q], (0, 0, 0), CRO, 'z', 44, 30).junta(torno([(.192, .074), (.0, .074)], (0, 0, 0), AL, 'z', 44, 30))
# ---- cola en T
def ev(h): f = (h - 3.02) / 1.24; return 10.10 + 1.13 * f, 10.92 + (h - 2.37) * .665, 11.76 + (h - 1.71) * .454      # borde de ataque, bisagra, borde de salida
def fp(h, u, v, u0=0., gr=1.): a, _, c = ev(h); return np.array([v * (c - a) * gr, h - H0, a - S0 + u * (c - a)])
def deriva_():
    m = Malla(); G = []
    for h in np.r_[2.28, 2.5, 2.8, 3.1, 3.4, 3.7, 4.0, 4.27]:
        a, b, c = ev(h); ub = (b - a) / (c - a) - .004; us = cos_(ub, 18); g = .115 - .02 * cl((h - 2.4) / 1.8); _, p, _ = naca(0, g, xs=us); G.append([fp(h, u, v) for u, v in zip(us[::-1], p[::-1])] + [fp(h, u, -v) for u, v in zip(us[1:], p[1:])] + [fp(h, us[-1] - .02, -p[-1] * .8), fp(h, us[-1] - .02, p[-1] * .8)])
    m.junta(rejilla(np.array(G), cod(KD, .28), cv=True, tope=35, tapa0=True, tapa1=True)); G = []; hd = Pchip([7.45, 8.3, 9.3, 9.95, 10.25, 10.55], [2.705, 2.775, 2.885, 2.965, 3.055, 3.30])   # aleta delante de la deriva
    for s in np.linspace(7.45, 10.55, 22): yb = float(FK[1](s)) - .05; H = float(hd(s)) - yb; w = .016 + .075 * float(ss(7.5, 10.4, s)); G.append([(math.copysign(1, t) * w * abs(t) ** .7, yb - H0 + H * (1 - abs(t) ** 1.8), s - S0) for t in np.linspace(-1, 1, 17)])
    m.junta(rejilla(np.array(G), cod(KD, .28), tope=60)); return m
def timon_():
    G = []
    for h in np.linspace(1.90, 4.20, 12): a, b, c = ev(h); u0 = (b - a) / (c - a) + .006; us = np.linspace(u0, 1, 8); g = .115 - .02 * cl((h - 2.4) / 1.8); _, p, _ = naca(0, g, xs=us); p = p * np.linspace(.97, 1, 8); na = [(u0 - .022 * math.cos(t), p[0] * math.sin(t)) for t in np.linspace(-PI / 2, PI / 2, 8)[1:-1]]; G.append([fp(h, u, v) for u, v in list(zip(us[::-1], p[::-1])) + na[::-1] + [(u, -v) for u, v in zip(us, p)]])
    return rejilla(np.array(G), cod(KD, .3), cv=True, tope=40, tapa0=True, tapa1=True)
HT, XH = 4.385, 2.805
def eh(x): a = abs(x) / XH; return 11.33 + .95 * a, 12.33 + .39 * a, 12.93 + .18 * a
def hp(x, u, v): a, _, c = eh(x); return np.array([x, HT - H0 + v * (c - a), a - S0 + u * (c - a)])
def estab_():
    m = Malla(); G = []
    for x in np.r_[0, .3, .7, 1.1, 1.5, 1.9, 2.3, 2.62]: a, b, c = eh(x); us = cos_((b - a) / (c - a) - .004, 16); _, p, _ = naca(0, .11, xs=us); G.append([hp(x, u, v) for u, v in zip(us[::-1], p[::-1])] + [hp(x, u, -v) for u, v in zip(us[1:], p[1:])] + [hp(x, us[-1] - .02, -p[-1] * .8), hp(x, us[-1] - .02, p[-1] * .8)])
    m.junta(rejilla(np.array(G), cod(KS, .28), cv=True, tope=35, tapa0=True, tapa1=True)); us = (1 - np.cos(np.linspace(0, 1, 19) * PI)) / 2; G = []
    for x, k, q in [(2.62, 1, 1), (2.68, 1, 1)] + [(2.68 + .125 * math.sin(t), max(.05, math.cos(t)), .55 + .45 * math.cos(t) ** .7) for t in np.linspace(0, PI / 2, 8)[1:]]: _, p, _ = naca(0, .11 * k, xs=us); G.append([hp(min(x, XH), .45 + (u - .45) * q, v) * [0, 1, 1] + [x, 0, 0] for u, v in list(zip(us[::-1], p[::-1])) + [(u, -v) for u, v in zip(us[1:-1], p[1:-1])]])
    m.junta(rejilla(np.array(G), cod(KS, .28), cv=True, tope=45, tapa0=True, tapa1=True)); return m
def elev_():
    G = []
    for x in np.linspace(.10, 2.605, 9): a, b, c = eh(x); u0 = (b - a) / (c - a) + .006; us = np.linspace(u0, 1, 8); _, p, _ = naca(0, .11, xs=us); p = p * np.linspace(.97, 1, 8); na = [(u0 - .018 * math.cos(t), p[0] * math.sin(t)) for t in np.linspace(-PI / 2, PI / 2, 7)[1:-1]]; G.append([hp(x, u, v) for u, v in list(zip(us[::-1], p[::-1])) + na[::-1] + [(u, -v) for u, v in zip(us, p)]])
    return rejilla(np.array(G), cod(KS, .3), cv=True, tope=40, tapa0=True, tapa1=True)
def bala():                                              # carenado donde se juntan deriva y estabilizador
    G = []
    for s, r in ((10.98, .004), (11.02, .045), (11.12, .085), (11.32, .125), (11.7, .150), (12.2, .146), (12.7, .110), (13.1, .062), (13.30, .026), (13.36, .004)): G.append([(r * math.cos(w), HT - .005 - H0 + r * .92 * math.sin(w), s - S0) for w in np.arange(24) / 24 * 2 * PI])
    return rejilla(np.array(G), cod(KD, .28), cv=True, tope=60)
# ---- tren: dos llantas por pierna en las góndolas y una en la nariz
RM, RNN = .232, .285; EM = np.array([XG, RM - H0, 4.955 - S0]); ENN = np.array([0, RNN - H0, .395 - S0]); PM = np.array([XG, 1.18 - H0, 4.70 - S0]); PNN = np.array([0, 1.22 - H0, .68 - S0])
def pierna_():
    m = Malla(); a, b = PM, EM; c = b + [0, .33, -.045]; m.junta(tubo([a, c], [.062, .058], BL, 20), tubo([c, b + [0, .045, -.005]], .040, CR, 18), torno([(0, .025), (.070, .025), (.072, 0), (.070, -.03), (0, -.03)], c, AL, 'y', 22), tubo([b + [-.255, 0, 0], b + [.255, 0, 0]], .030, AC, 14), caja(b + [0, .035, 0], (.10, .12, .10), BL, .02), tubo([a + [0, -.05, .30], c + [0, .10, .03]], .020, BL, 12), tubo([a + [-.14, -.02, 0], a + [.14, -.02, 0]], .036, AC, 12))
    for s in (-1, 1): m.junta(tubo([c + [s * .025, -.02, .05], c + [0, -.13, .17]], .012, AL, 8), tubo([b + [s * .025, .07, .04], c + [0, -.13, .17]], .012, AL, 8))
    m.junta(tubo(curva([a + [.05, 0, .02], (a + c) / 2 + [.07, 0, .05], c + [.06, -.05, .05], b + [.06, .10, .05]], 5), .007, NE, 7)); return m
def pierna_n():
    a, b = PNN, ENN; m = Malla(); c = b + [0, .36, .115]; m.junta(tubo([a, c], [.050, .046], BL, 18), tubo([c, b + [0, .24, .075]], .033, CR, 16), torno([(0, .02), (.056, .02), (.058, 0), (.056, -.02), (0, -.02)], c, AL, 'y', 20))
    for s in (-1, 1): m.junta(tubo(curva([b + [0, .25, .078], b + [s * .085, .235, .070], b + [s * .105, .15, .045], b + [s * .100, 0, 0]], 5), [.024] * 15 + [.020], BL, 12))
    m.junta(tubo([b + [-.115, 0, 0], b + [.115, 0, 0]], .018, AC, 12), tubo([a + [0, -.04, .42], c + [0, .05, .02]], .016, BL, 10), torno([(0, -.035), (.055, -.035), (.060, 0), (.058, .012), (0, .012)], c + [0, .10, -.085], CRO, 'z', 22), torno([(0, -.004), (.050, -.004), (.050, .0), (0, .0)], c + [0, .10, -.121], (*lin('#eef1f2'), 0, .05, .2), 'z', 22)); return m   # con su faro
def puerta_tren(x, s0, s1, w, ab):                       # tapas de los pozos, colgando a los lados
    p = lambda s: 1.045 if x else float(FK[2](s)) + .01; m = Malla()
    for sg in (-1, 1): G = [[(x + sg * (w * .92 + .045 * k * k), p(s) - H0 - ab * .72 * k + .012, s - S0 + (.05 * k if s < (s0 + s1) / 2 else -.09 * k) * (s in (s0, s1))) for k in (0, .5, 1)] for s in [float(q) for q in np.linspace(s0, s1, 7)]]; A = np.array(G); B = A + [sg * .012, 0, 0]; m.junta(rejilla(np.concatenate([A, B[:, ::-1]], axis=1), cod(KN if x else KF, .3), cv=True, tope=40, tapa0=True, tapa1=True))
    return m
def pozo(x, s0, s1, w):
    m = Malla(); w = w * .80; y = (1.052 if x else float(FK[2]((s0 + s1) / 2)) + .010) - H0; m.junta(caja((x, y + .012, (s0 + s1) / 2 - S0), (w * 2, .03, s1 - s0), OS, .004)); return m
# ---- detalles
def detalles_():
    m = Malla(); n = m.junta; top = lambda s: float(FK[1](s)) - H0; bot = lambda s: float(FK[2](s)) - H0
    for s, a, h in ((3.95, .30, .20), (6.9, .26, .16)): G = [[(k * .011 * (1 - .4 * f), top(s) - .01 + h * f, s - S0 + a * u * (1 - .45 * f) + .13 * f) for u, k in ((0, 0), (.3, 1), (1, 0), (.3, -1))] for f in np.linspace(0, 1, 5)]; n(rejilla(np.array(G), BL, cv=True, tope=40, tapa0=True, tapa1=True))
    n(caja((0, top(4.9) + .008, 4.9 - S0), (.09, .026, .14), BL, .012), caja((0, bot(5.4) - .03, 5.4 - S0), (.014, .09, .16), BL, .006), caja((0, bot(6.6) - .02, 6.6 - S0), (.10, .03, .22), BL, .012)); a, _, _ = ev(3.75)
    for s in (-1, 1):
        q = Sp(1.02, Th(1.02, 1.30)); n(tubo(curva([(s * q[0], q[1], q[2]), (s * (q[0] + .055), q[1] - .035, q[2] - .02), (s * (q[0] + .065), q[1] - .04, q[2] - .20)], 5), .013, CRO, 12))   # pitot de la nariz
        n(tubo([(s * .02, 3.72 - H0, a - S0 + .18), (s * .02, 3.72 - H0, a - S0 - .02)], .004, NE, 6)); q = Sp(2.10, Tx(2.10, .16)); r = Sp(2.40, Tx(2.40, .30))   # limpiador
        N = Snn(2.25, Tx(2.25, .25)); n(tubo([(s * (q[0] + N[0] * .02), q[1] + N[1] * .02, q[2] + N[2] * .02), (s * (r[0] + N[0] * .022), r[1] + N[1] * .022, r[2] + N[2] * .022)], .007, NE, 8), torno([(0, .012), (.022, .010), (.024, 0)], (s * q[0], q[1], q[2]), NE, 'y', 14))
        for x in (4.0, 4.85): b = pt(x, .80, -.055); n(caja((s * b[0], b[1] - .015, b[2]), (.022, .055, .34), BL, .008))
        for i, x in enumerate((5.6, 6.4, 7.2, 7.75)): b = pt(x, 1, 0); n(tubo([(s * b[0], b[1], b[2] - .01), (s * b[0], b[1] - .012, b[2] + .15)], [.0025, .001], NE, 5))
        for x in (1.2, 1.9, 2.5): b = hp(x, 1, 0); n(tubo([(s * b[0], b[1], b[2] - .01), (s * b[0], b[1] - .01, b[2] + .13)], [.0025, .001], NE, 5))
        b = pt(XT + .16, .30, 0); n(bola((s * (XT + .20), pt(XT, .04, 0)[1] + .055, pt(XT, .04, 0)[2] + .10), (.030, .030, .085), (*lin('#c01712' if s < 0 else '#0e8f3e'), 0, .06, 0), 16, 10)); b = pt(4.45, .30, 0); u = perf(est(4.45)[4], [.3])[1][0]; b = pt(4.45, .30, u); n(torno([(0, .010), (.048, .010), (.054, .006), (.055, 0)], (s * b[0], b[1] - .001, b[2]), AL, 'y', 26))
        n(bola((s * .0, HT + .150 - H0, 11.75 - S0), (.045, .060, .045), (*lin('#8e0d0d'), 0, .12, 0), 16, 10)) if s > 0 else None
        for h in (2.60, 3.5): c = ev(h)[2]; s > 0 and n(tubo([(0, h - H0, c - S0 - .01), (0, h - H0 - .01, c - S0 + .13)], [.0025, .001], NE, 5))
    n(bola((0, HT - H0, 13.35 - S0), (.018, .018, .026), (*lin('#f6f4ea'), 0, .1, 0), 12, 8)); b = Sp(6.72, Th(6.72, 1.25)); 
    for z0 in (6.735, 7.395): n(caja((-(sec(z0)[0].max() + .002), 1.95 - H0, z0 - S0), (.006, .05, .02), AL, .002))
    p = Sp(7.06, Th(7.06, 1.95)); n(caja((-p[0] - .004, p[1], p[2]), (.012, .035, .16), AL, .005)); return m
def calca(sg):                                           # matrícula en la parte de atrás del fuselaje
    s0, s1, h0, h1 = 8.42, 9.98, 1.93, 2.245; A = [[Sp(s, Th(s, h)) + Snn(s, Th(s, h)) * .0035 for h in np.linspace(h0, h1, 6)] for s in np.linspace(s0, s1, 14)]; N = [[Snn(s, Th(s, h)) for h in np.linspace(h0, h1, 6)] for s in np.linspace(s0, s1, 14)]; P, Q, U = [], [], []; F = np.array([sg, 1, 1.])
    for i in range(13):
        for j in range(5):
            for t in (((i, j), (i + 1, j), (i + 1, j + 1)), ((i, j), (i + 1, j + 1), (i, j + 1))): P.append([A[a][b] * F for a, b in t]); Q.append([N[a][b] * F for a, b in t]); U.append([((a / 13 if sg < 0 else 1 - a / 13), b / 5) for a, b in t])
    m = Malla(); m.tri(P, Q, (1, 1, 1, 0, .3, 0), U); return m
def adentro():
    """asientos, piso y mamparos que se ven por las ventanas"""
    m = Malla(); dy = .06
    import asientos as A_; A_.PIL = (*lin('#b89c74'), 17, .62, 0); A_.VIV = (*lin('#6d5638'), 0, .6, 0); A_.HI = (*lin('#e6d8bb'), 0, .8, 0)
    for s in (-1, 1): m.junta(A_.asiento_n(.48, .50, .60, .215, 11, 5, s, False).mueve(t=(s * .30, 1.405 - H0, 3.00 - S0)))
    A_.FINO = False
    for z in (4.35, 5.55):
        for x in (-.40, .40): m.junta(A_.asiento_n(.47, .50, .64, .30, 14, 4, 1, True, .28, True).mueve(rot((0, 1, 0), 180) if z < 5 else None, (x, 1.41 - H0, z - S0)))
    A_.FINO = True
    fh = lambda s: max(1.055, float(FK[2](s)) + .10); fw = lambda s: float(np.interp(-fh(s), -sec(s, .05)[1][100:], sec(s, .05)[0][100:])) - .005; G = [[(x * fw(s), fh(s) - H0, s - S0) for x in (-1, 0, 1)] for s in np.r_[1.98, 2.5, 3.0, 3.5, 3.71, 3.76, 3.81, 4.3, 5.0, 5.8, 6.34, 6.42, 6.51, 7.2, 8, 8.6]]; q = rejilla(np.array(G), cod(12, .95)); q = q if q.N[0][0, 0, 1] > 0 else q.reves(); m.junta(q)
    for s, sg, c in ((8.6, -1, cod(19, .9)),): A = [Sp(s, t, .045) for t in np.linspace(0, 1, 40)]; A = A + [p * [-1, 1, 1] for p in A[::-1]]; ce = np.mean(A, 0); q = malla([[ce, A[i], A[(i + 1) % 80]] for i in range(80)], c); q.N[0][:] = [0, 0, sg]; m.junta(q)
    MAD = (*lin('#5a3a22'), 18, .28, 0); PLA = (*lin('#a9adb1'), 0, .30, .85); OSC = (*lin('#1c1d1f'), 18, .8, 0); CRE = (*lin('#cfc8b8'), 18, .7, 0); LUZ = (*lin('#fff3d6'), 0, .4, 0); PIE = (*lin('#7a4a2c'), 17, .55, 0)
    for sx in (-1, 1):                                     # medio mamparo entre cabina y pasajeros: madera, moldura y revistero
        x = sx * .50; m.junta(caja((x, 1.75 - H0, 3.62 - S0), (.42, 1.35, .03), cod(19, .9), .01))
        for z in (3.602, 3.638): m.junta(caja((x, 1.50 - H0, z - S0), (.405, .46, .008), MAD, .003), caja((x, 1.735 - H0, z - S0), (.41, .012, .012), PLA, .004), caja((x, 2.418 - H0, 3.62 - S0), (.424, .018, .038), PLA, .006))
        m.junta(caja((x, 1.92 - H0, 3.655 - S0), (.27, .24, .028), PIE, .010), caja((x, 1.99 - H0, 3.648 - S0), (.21, .24, .014), CRE, .003))
        w = lambda s, h, e=.045: Sp(s, Th(s, h), e) * [sx, 1, 1]
        for h, al, sale, c in ((1.795, .030, .050, MAD), (1.772, .010, .054, PLA), (1.18, .090, .014, MAD)):   # repisa de madera bajo las ventanas y zoclo
            L = [w(s, h) for s in np.linspace(3.70, 6.55, 30)]; m.junta(rejilla(np.array([[p + [-sx * .0, al / 2, 0], p + [-sx * sale, al / 2, 0], p + [-sx * (sale + .004), 0, 0], p + [-sx * sale, -al / 2, 0], p + [0, -al / 2, 0]] for p in L]) if sx > 0 else np.array([[p + [-sx * .0, -al / 2, 0], p + [-sx * sale, -al / 2, 0], p + [-sx * (sale + .004), 0, 0], p + [-sx * sale, al / 2, 0], p + [0, al / 2, 0]] for p in L]), c, tope=30))
        for s in (4.72, 5.18): p = w(s, 1.795) + [-sx * .030, .016, 0]; m.junta(torno([(.040, 0), (.040, .005), (.033, .006), (.032, -.004), (0, -.004)], p, PLA, 'y', 24), torno([(.0315, -.0035), (0, -.0035)], p, OSC, 'y', 20))   # portavasos
        p = w(4.95, 1.66); m.junta(caja(p + [-sx * .020, 0, 0], (.030, .22, .42), MAD, .010), caja(p + [-sx * .037, .085, 0], (.006, .012, .07), PLA, .003))   # mesa plegada
        for s in (4.10, 5.75):                             # luz y aire de cada asiento
            t = Th(s, 2.52); q = Sp(s, t, .045) * [sx, 1, 1]; n = -Snn(s, t, .045) * [sx, 1, 1]; n[2] = 0; n /= np.linalg.norm(n); u = np.array([n[1], -n[0], 0]); R = np.c_[u, n, np.cross(u, n)]; Q = q + n * .008
            m.junta(caja((0, 0, 0), (.085, .020, .30), CRE, .009).mueve(R, Q)); 
            for dz, c in ((-.095, LUZ), (.095, LUZ)): m.junta(torno([(.024, .008), (.024, .014), (.019, .016), (.018, .011)], (0, 0, dz), PLA, 'y', 20).mueve(R, Q), torno([(.018, .0115), (0, .0135)], (0, 0, dz), c, 'y', 16).mueve(R, Q))
            for dz in (-.032, .032): m.junta(torno([(.021, .008), (.021, .013), (.015, .021), (.009, .021), (.008, .014), (0, .014)], (0, 0, dz), OSC, 'y', 18).mueve(R, Q))
    return m

# letreros: misma hoja que la Cessna (vuela/js/letreros.js)
def letrero(i, sg, s0, s1, h0, h1, n=6, k=3):
    A = [[Sp(s, Th(s, h)) + Snn(s, Th(s, h)) * .0035 for h in np.linspace(h0, h1, k)] for s in np.linspace(s0, s1, n)]; N = [[Snn(s, Th(s, h)) for h in np.linspace(h0, h1, k)] for s in np.linspace(s0, s1, n)]; P, Q, U = [], [], []; F = np.array([sg, 1, 1.])
    for a in range(n - 1):
        for b in range(k - 1):
            for t in (((a, b), (a + 1, b), (a + 1, b + 1)), ((a, b), (a + 1, b + 1), (a, b + 1))): P.append([A[x][y] * F for x, y in t]); Q.append([N[x][y] * F for x, y in t]); U.append([((x / (n - 1) if sg < 0 else 1 - x / (n - 1)), 1 - (i + 1 - y / (k - 1)) / 24) for x, y in t])
    m = Malla(); m.tri(P, Q, (1, 1, 1, 0, .3, 0), U); return m
def letrero_ala(i, s, x0, x1, u0, u1, n=6, k=3):
    P, Q, U = [], [], []; f = lambda x, u: pt(x, u, float(perf(est(x)[4], [u])[1][0])) * [s, 1, 1]
    A = [[f(x, u) + [0, .004, 0] for u in np.linspace(u0, u1, k)] for x in np.linspace(x0, x1, n)]
    for a in range(n - 1):
        for b in range(k - 1):
            for t in (((a, b), (a + 1, b), (a + 1, b + 1)), ((a, b), (a + 1, b + 1), (a, b + 1))): P.append([A[x][y] for x, y in t]); Q.append([[0, 1, 0]] * 3); U.append([((x / (n - 1) if s > 0 else 1 - x / (n - 1)), 1 - (i + 1 - (1 - y / (k - 1))) / 24) for x, y in t])
    m = Malla(); m.tri(P, Q, (1, 1, 1, 0, .3, 0), U); return m
def letreros_k():
    m = Malla(); n = m.junta
    for s in (-1, 1):
        n(letrero(11, s, 2.86, 3.52, 1.40, 1.457), letrero(1, s, 2.3, 2.75, 1.24, 1.28), letrero(12, s, 1.16, 1.62, 1.97, 2.01), letrero(10, s, 7.66, 8.06, 1.70, 1.735), letrero(8, s, 10.30, 10.78, 2.02, 2.26, 6, 6))
        n(letrero_ala(4, s, 3.6, 4.3, .69, .73), letrero_ala(13, s, 4.18, 4.72, .35, .39), letrero_ala(4, s, 5.4, 6.1, .69, .735))
    n(letrero(14, 1, 4.95, 5.40, 1.95, 1.99), letrero(0, -1, 6.98, 7.22, 1.86, 1.89), letrero(6, 1, 1.24, 1.54, 1.55, 1.58)); return m
