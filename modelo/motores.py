# Lo que hace creíble un motor de cerca: tornillos de cuarto de vuelta, tapa del aceite, cilindros con aletas en la toma,
# filtro, persianas, escapes tostados por el calor. Medidas a ojo sobre las formas de c172.py y king.py.
from c172 import *; import king as KG
TOR = (*lin('#aeb3b8'), 0, .35, .85); RAN = (*lin('#2a2c2f'), 0, .6, .3); HULE_ = (*lin('#1a1a1b'), 13, .85, 0); ALC = (*lin('#d9dcde'), 0, .55, .2); NAR = (*lin('#b5562a'), 0, .5, 0); BRO = (*lin('#8a6c4c'), 0, .38, .85); AZU = (*lin('#5b6470'), 0, .34, .9); PAJ = (*lin('#b79f78'), 0, .30, .9); LAT_ = (*lin('#c6b36a'), 0, .35, .8)
def base_(p, n, d=None):
    """marco con y en la normal; d: hacia dónde va z"""
    n = np.asarray(n, float) / np.linalg.norm(n); d = np.array([0, 0, 1.]) if d is None else np.asarray(d, float); z = d - n * (d @ n); z /= np.linalg.norm(z); return np.c_[np.cross(n, z), n, z], p
def tornillo(p, n, r=.0052, g=0): R, q = base_(p, n); m = torno([(r * 1.25, -.001), (r, .0012), (0, .0012)], (0, 0, 0), TOR, 'y', 7); m.junta(caja((0, .0013, 0), (r * 1.5, .0004, r * .32), RAN, .0001, rot((0, 1, 0), g), 1)); return m.mueve(R, q)
def parche(P, N, h, a, borde=None):
    """P, N: rejilla (i, j, 3) sobre la lámina; h: cuánto sobresale. borde: color de la rendija de alrededor"""
    m = Malla(); Q = P + N * h; q = rejilla(Q, a); m.junta(q if (np.concatenate(q.N).reshape(-1, 3).mean(0) @ N.reshape(-1, 3).mean(0)) > 0 else q.reves())
    if borde is not None: L = np.vstack([Q[0], Q[1:, -1], Q[-1][::-1][1:], Q[::-1][1:-1, 0], Q[:1, 0]]); m.junta(tubo(L, .0016, borde, 5, tapas=False))
    return m
def motor_c():
    m = Malla(); s_ = lambda z, y: (S(z, T_(z, y)), Sn(z, T_(z, y)))
    for sx in (1, -1):
        q = Malla()
        for i, z in enumerate(np.arange(-1.73, -.92, .088)): p, n = s_(z, -.175); q.junta(tornillo(p + n * .0005, n, g=i * 47 % 180)); p, n = s_(z, -.215); q.junta(tornillo(p + n * .0005, n, g=i * 71 % 180))
        for i, t in enumerate(np.linspace(.04, .93, 17)): p, n = S(-.915, t), Sn(-.915, t); q.junta(tornillo(p + n * .0005, n, .0048, i * 33 % 180))
        # cilindro de adelante, visto por la toma: aletas, tapa de válvulas, bujía y su cable
        zc = -1.880
        for k in range(15): r = .062 - .0012 * abs(k - 7); q.junta(torno([(r * .55, -.0016), (r, -.0010), (r, .0010), (r * .55, .0016)], (.178 + k * .0098, -.095, zc + .055), ALC, 'x', 22))
        q.junta(torno([(0, -.012), (.050, -.012), (.056, -.004), (.056, .010), (0, .010)], (.332, -.095, zc + .055), RAN, 'x', 22), tubo([(.20, -.060, zc + .012), (.32, -.055, zc + .010)], .0075, TOR, 10), tubo([(.20, -.130, zc + .012), (.32, -.135, zc + .010)], .0075, TOR, 10), tubo(curva([(.262, -.060, zc - .008), (.262, -.052, zc - .030), (.225, -.040, zc - .026), (.175, -.030, zc + .02)], 5), .0042, NAR, 7), torno([(0, -.012), (.0085, -.012), (.0085, .010), (0, .010)], (.262, -.072, zc - .004), LAT_, 'y', 8))
        q.junta(rejilla(np.array([np.c_[desfasa(TOMA, d), np.full(len(TOMA), zc + dz)] for d, dz in ((.020, .012), (.034, .016))]), HULE_, cv=True))
        # persianas de abajo, por donde sale el aire caliente
        for k in range(5):
            z = -1.12 + k * .034; T = np.linspace(.70, .80, 7); q.junta(rejilla(np.array([[S(z, t) + Sn(z, t) * .0012 for t in T], [S(z + .016, t) + Sn(z + .016, t) * .0085 for t in T], [S(z + .024, t) + Sn(z + .024, t) * .0080 for t in T], [S(z + .025, t) + Sn(z + .025, t) * .0005 for t in T]]), cod(C_), tope=50))
        m.junta(q if sx > 0 else q.espejo())
    # tapa del aceite, con bisagra y broche
    zz, tt = np.linspace(-1.36, -1.20, 6), np.linspace(.115, .215, 6); P = np.array([[S(z, t) for t in tt] for z in zz]); N = np.array([[Sn(z, t) for t in tt] for z in zz]); m.junta(parche(P, N, .0035, cod(C_), RAN), tubo([P[0, 0] + N[0, 0] * .005, P[-1, 0] + N[-1, 0] * .005], .0042, TOR, 8), *[tornillo(P[i, 4] + N[i, 4] * .0035, N[i, 4], .0062, 30) for i in (1, 4)])
    x0, x1, y0, y1 = CHIN[:, 0].min() + .004, CHIN[:, 0].max() - .004, CHIN[:, 1].min() + .003, CHIN[:, 1].max() - .003; zf = float(nariz_z(np.array([0.]), np.array([-.395]))[0]) + .030   # filtro de aire
    m.junta(malla([[(x1, y0, zf + .012), (x0, y0, zf + .012), (x0, y1, zf + .012)], [(x1, y0, zf + .012), (x0, y1, zf + .012), (x1, y1, zf + .012)]], (*lin('#7b3f2c'), 13, .95, 0)), *[tubo([(x, y0, zf), (x, y1, zf)], .0011, TOR, 5) for x in np.linspace(x0, x1, 19)], *[tubo([(x0, y, zf), (x1, y, zf)], .0011, TOR, 5) for y in np.linspace(y0, y1, 7)]); return m
def cono_c():
    """tornillos del cono y la placa de atrás"""
    return Malla().junta(*[tornillo(np.array([.1302 * math.cos(a), .1302 * math.sin(a), -.010]), (math.cos(a), math.sin(a), 0), .0046, i * 40 % 180) for i, a in enumerate(np.arange(12) / 12 * 2 * PI + .13)])
def nac(s, w):
    F = nac.F; a, t, b, q = [float(f(s)) for f in F]; yc = 1.60 if s < 4.5 else 1.60 - .12 * (s - 4.5); yc = cl(yc, b + .01, t - .01); c, i = math.cos(w), math.sin(w); return np.array([KG.XG + a * math.copysign(abs(c) ** (2 / q), c), yc - KG.H0 + (t - yc if i > 0 else yc - b) * math.copysign(abs(i) ** (2 / (q if i > 0 else q + .6)), i), s - KG.S0])
nac.F = [Pchip(KG.NAC[:, 0], KG.NAC[:, i]) for i in range(1, 5)]
def nacn(s, w): h = .004; n = np.cross(nac(s, w + h) - nac(s, w - h), nac(s + h, w) - nac(s - h, w)); n /= np.linalg.norm(n); c = np.array([KG.XG, 1.55 - KG.H0, s - KG.S0]); return n if n @ (nac(s, w) - c) > 0 else -n
def motor_k():
    """una góndola; el otro lado es el espejo"""
    m = Malla(); pn = lambda s, w: (nac(s, w), nacn(s, w))
    for sd in (0, PI):                                     # sd: lado de afuera o de adentro
        W = lambda w: w if sd == 0 else PI - w
        for i, s in enumerate(np.arange(1.82, 3.30, .098)):
            for w in (.34, .20): p, n = pn(s, W(w)); m.junta(tornillo(p + n * .0006, n, .0062, i * 47 % 180))
        for s0 in (1.90, 2.42, 3.32):
            for i, w in enumerate(np.linspace(-1.15, 1.45, 15)): p, n = pn(s0, W(w)); m.junta(tornillo(p + n * .0006, n, .0056, i * 31 % 180))
        for s in (2.05, 2.62, 3.12):                       # broches del cofre
            p, n = pn(s, W(.27)); R, q = base_(p + n * .003, n); m.junta(caja((0, 0, 0), (.034, .006, .075), ALC, .002).mueve(R, q), caja((0, .0045, -.012), (.020, .004, .040), TOR, .0015).mueve(R, q))
        P = np.array([[nac(s, W(-.05 + u * .055 * f)) for u in np.linspace(-1, 1, 5)] for s, f in ((2.52, .12), (2.58, .30), (2.66, .62), (2.74, .9), (2.80, 1.))]); N = np.array([[nacn(s, W(-.05)) for u in range(5)] for s in range(0, 0)] or [[nacn(2.66, W(-.05))] * 5] * 5); m.junta(parche(P, N, .0016, OS))   # toma a ras
        p, n = pn(2.815, W(-.05)); R, q = base_(p, n); m.junta(caja((0, .004, 0), (.050, .010, .012), cod(KG.KN, .28), .003).mueve(R, q))
        for k in range(8):                                 # persianas troqueladas
            s = 2.86 + k * .030; T = np.linspace(.02, .16, 6); m.junta(_fuera(rejilla(np.array([[nac(s + d, W(t)) + nacn(s + d, W(t)) * h for t in T] for d, h in ((0, .0008), (.014, .0110), (.021, .0105), (.022, .0004))]), cod(KG.KN, .3), tope=50)))
            P = np.array([[nac(s + d, W(t)) + nacn(s + d, W(t)) * h for t in T] for d, h in ((.0222, .0100), (.0226, .0008))]); m.junta(rejilla(P, OS), rejilla(P, OS).reves())
    # escapes: brida, codo tostado y boca
    for sx in (-1, 1):
        R = curva([(KG.XG + sx * .26, 1.60 - KG.H0, 1.86 - KG.S0), (KG.XG + sx * .40, 1.60 - KG.H0, 1.90 - KG.S0), (KG.XG + sx * .515, 1.592 - KG.H0, 2.02 - KG.S0), (KG.XG + sx * .560, 1.580 - KG.H0, 2.22 - KG.S0), (KG.XG + sx * .572, 1.570 - KG.H0, 2.40 - KG.S0)], 5); r = np.interp(np.linspace(0, 1, len(R)), [0, .3, 1], [.150, .122, .108]); n_ = len(R)
        for a, b, c in ((0, .40, BRO), (.40, .58, PAJ), (.58, .86, KG.ESC), (.86, 1.01, AZU)): i, j = int(a * (n_ - 1)), min(n_, int(b * (n_ - 1)) + 1); m.junta(tubo(R[i:j], r[i:j], c, 26, tapas=False))
        m.junta(tubo(R[5:], r[5:] - .007, OS, 18, tapas=False).reves())
        for f in (.40, .58, .86): i = int(f * (n_ - 1)); t = R[i + 1] - R[i - 1]; Rm, q = base_(R[i], t / np.linalg.norm(t), (0, 1, 0)); m.junta(torno([(r[i] - .001, -.005), (r[i] + .0035, -.002), (r[i] + .0035, .002), (r[i] - .001, .005)], (0, 0, 0), BRO, 'y', 26).mueve(Rm, q))   # soldaduras
        e = R[-1]; m.junta(torno([(.108, -.006), (.113, .002), (.109, .010), (.100, .006)], e, AZU, 'z', 26))
        p = np.array([KG.XG + sx * .345, 1.60 - KG.H0, 1.885 - KG.S0])
        for g in np.arange(8) / 8 * 2 * PI: m.junta(torno([(0, -.004), (.0075, -.004), (.0075, .006), (0, .006)], p + [sx * .012, .150 * math.cos(g), .150 * math.sin(g)], RAN, 'x', 8))
    for s, w, l in ((2.20, -PI / 2, .10), (3.05, -PI / 2 + .25, .07), (3.60, -PI / 2 - .2, .08)): p, n = pn(s, w); m.junta(tubo([p - n * .01, p + n * l * .6, p + n * l * .7 + [0, 0, l * .5]], .007, TOR, 8))   # drenes
    return m
def _fuera(m): T, N = np.concatenate(m.P), np.concatenate(m.N); c = np.array([KG.XG, 1.55 - KG.H0, 0]); d = T.mean(1) - c; d[:, 2] = 0; return m if (d * N.mean(1)).sum() > 0 else m.reves()
def maza_k():
    """entre las palas: cuello de la pala, contrapeso y varilla de paso"""
    m = Malla(); al = (*lin('#8d9298'), 0, .40, .8)
    for g in range(4): q = torno([(.050, .10), (.058, .13), (.058, .150), (.066, .152), (.066, .168), (.050, .172)], (0, 0, 0), al, 'y', 18); q.junta(caja((.055, .150, .045), (.034, .030, .055), RAN, .006), tubo([(.030, .12, .02), (.045, .10, .10)], .007, TOR, 8), rejilla(np.array([[(.060 * math.cos(a) * 1.02, y, .060 * math.sin(a) * .62) for a in np.arange(14) / 14 * 2 * PI] for y in (.232, .30, .42)]), HULE_, cv=True)); m.junta(q.mueve(rot((0, 0, 1), g * 90)))
    return m
if __name__ == '__main__': print(*[sum(len(p) for p in f().P) for f in (motor_c, cono_c, motor_k, maza_k)])
