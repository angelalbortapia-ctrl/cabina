# Lo que se mueve en un aeropuerto: jet ejecutivo, avioneta, pipa de turbosina, remolcador, carrito, camioneta guía y gente de
# plataforma. Hecho aquí, sin marcas. y = 0 es el piso y la nariz mira a -z. Código 1 = color de cada quien. -> vuela/modelo/vida.bin
import os, sys, time, gzip; from base import *; PI = math.pi
C = lambda h, k=0, r=.5, me=0.: (*lin(h), k, r, me)
BL = C('#eceeef', 0, .3); COL = C('#ffffff', 1, .35); GR = C('#9aa1a8', 0, .45, .3); NE = C('#141518', 0, .8); VI = C('#10171f', 0, .08, .2); LL = C('#17181a', 0, .9); RI = C('#c4c8cc', 0, .4, .5); LU = C('#fff3d0', 0, .2); RO = C('#c0261c', 0, .4); AMA = C('#f0b41c', 0, .5); NAR = C('#ff6a1a', 0, .8); LIM = C('#c9f03a', 0, .8); AZU = C('#22304a', 0, .85); CUE = C('#3a3d42', 0, .8)
def anillo(z, w, up, dn, k, q=2.2):
    t = np.arange(k) / k * 2 * PI; c, s = np.cos(t), np.sin(t); f = lambda v: np.sign(v) * np.abs(v) ** (2 / q); m = (up + dn) / 2; return np.c_[w * f(c), m + (up - dn) / 2 * f(s), np.full(k, z)]
def corta(m, f):
    """parte los triángulos justo por donde f = 0, para que los colores acaben en línea limpia"""
    P, N, A = [], [], []
    for p, n, a in zip(m.P, m.N, m.A):
        v = f(p.reshape(-1, 3)).reshape(-1, 3); v = np.where(np.abs(v) < 1e-5, 1e-5, v); s = (v > 0).sum(1); q = (s == 0) | (s == 3); P.append(p[q]); N.append(n[q]); A.append(a[q])
        for k in (1, 2):
            i = np.flatnonzero(s == k)
            if not len(i): continue
            solo = np.argmax((v[i] > 0) == (k == 1), 1); o = (solo[:, None] + np.arange(3)) % 3; r = i[:, None]; p0, n0, w = p[r, o], n[r, o], v[r, o]; t1 = (w[:, 0] / (w[:, 0] - w[:, 1]))[:, None]; t2 = (w[:, 0] / (w[:, 0] - w[:, 2]))[:, None]; m1 = p0[:, 0] + t1 * (p0[:, 1] - p0[:, 0]); m2 = p0[:, 0] + t2 * (p0[:, 2] - p0[:, 0]); h1 = n0[:, 0] + t1 * (n0[:, 1] - n0[:, 0]); h2 = n0[:, 0] + t2 * (n0[:, 2] - n0[:, 0])
            for a1, b1 in (((p0[:, 0], m1, m2), (n0[:, 0], h1, h2)), ((m1, p0[:, 1], p0[:, 2]), (h1, n0[:, 1], n0[:, 2])), ((m1, p0[:, 2], m2), (h1, n0[:, 2], h2))): P.append(np.stack(a1, 1)); N.append(np.stack(b1, 1)); A.append(a[i])
    m.P, m.N, m.A = [np.concatenate(P)], [np.concatenate(N)], [np.concatenate(A)]; return m
def pinta(m, *reglas, solo=None):
    """regla: (color, f1, f2…): pinta donde todas son > 0"""
    for c, *fs in reglas:
        P, N, A = np.concatenate(m.P), np.concatenate(m.N), np.concatenate(m.A); D = []; q = Malla(); q.P, q.N, q.A = [P], [N], [A]
        for f in fs: corta(q, f); d = f(q.P[0].mean(1)) > 0; D.append([w[0][~d] for w in (q.P, q.N, q.A)]); q.P, q.N, q.A = [q.P[0][d]], [q.N[0][d]], [q.A[0][d]]     # solo se parte lo que sigue adentro
        if solo is None or not len(q.A[0]): q.A[0][:] = c
        else: q.A[0][q.A[0][:, 3] == solo] = c
        D.append([q.P[0], q.N[0], q.A[0]]); m.P, m.N, m.A = [[np.concatenate(w)] for w in zip(*D)]
    return m
X = lambda c: np.abs(c[:, 0]); Y = lambda c: c[:, 1]; Z = lambda c: c[:, 2]
def perfilA(cu, gr, n=9):
    u = (1 - np.cos(np.linspace(0, PI, n))) / 2; y = 5 * gr * (.2969 * np.sqrt(u) - .126 * u - .3516 * u ** 2 + .2843 * u ** 3 - .1036 * u ** 4); return np.r_[np.c_[u * cu, y * cu], np.c_[u * cu, -y * cu * .7][::-1][1:-1]]
def ala(est, a, n=9):
    """est: [x, y, z del borde, cuerda, grueso]"""
    G = [[(x, y + v, z + u) for u, v in perfilA(cu, g, n)] for x, y, z, cu, g in est]; return rejilla(np.array(G), a, cv=True, tope=50, tapa0=True, tapa1=True)
def deriva(est, a, n=9):
    G = [[(v, y, z + u) for u, v in perfilA(cu, g, n)] for y, z, cu, g in est]; return rejilla(np.array(G), a, cv=True, tope=50, tapa0=True, tapa1=True)
def llanta(c, r, w, k=20): return torno([(0, -w / 2), (r * .55, -w / 2), (r * .92, -w / 2), (r, -w * .28), (r, w * .28), (r * .92, w / 2), (r * .55, w / 2), (0, w / 2)], c, LL, 'x', k, 45).junta(torno([(0, -w / 2 - .006), (r * .52, -w / 2 - .006), (r * .56, -w / 2 + .01)], c, RI, 'x', k, 45), torno([(0, w / 2 + .006), (r * .52, w / 2 + .006), (r * .56, w / 2 - .01)], c, RI, 'x', k, 45))
def trenj(fino=True):
    H = 1.80; m = Malla().junta(llanta((0, .21, -5.6), .21, .22, 18 if fino else 8), tubo([(0, .25, -5.6), (0, H - .6, -5.75)], .05, GR, 10 if fino else 5))
    for s in (-1, 1):
        for e in (-.13, .13) if fino else (0,): m.junta(llanta((s * 1.45 + e, .29, .95), .29, .19 if fino else .4, 20 if fino else 8))
        m.junta(tubo([(s * 1.45, .30, .95), (s * 1.45, H - .52, .75)], .055, GR, 10 if fino else 5))
    return m
def jet(fino=True, tren=False):
    k = 32 if fino else 16; n = 9 if fino else 5; H = 1.80; S = [(-7.9, .03, -.22, -.30), (-7.7, .20, .00, -.42), (-7.2, .42, .24, -.60), (-6.5, .62, .46, -.74), (-5.9, .73, .66, -.82), (-5.3, .80, .84, -.87), (-4.6, .84, .90, -.90), (1.2, .84, .90, -.90), (2.8, .76, .88, -.74), (4.4, .52, .80, -.36), (5.8, .28, .66, .08), (6.6, .10, .52, .32)]
    S = np.array(S); zz = np.unique(np.r_[S[:, 0], np.linspace(-7.9, 6.6, 58 if fino else 1)]) if fino else S[[0, 2, 3, 4, 5, 7, 8, 9, 10, 11], 0]; F = [Pchip(S[:, 0], S[:, i]) for i in (1, 2, 3)]
    m = rejilla(np.array([anillo(z, *[float(f(z)) for f in F], k, 2.15) for z in zz]) + [0, H, 0], BL, cv=True, tope=60, tapa0=True, tapa1=True)
    raya = lambda c: Y(c) - H + .36 - .52 * ss(1.5, 6.5, Z(c)) - .10 * ss(-5.5, -7.9, Z(c))
    pinta(m, (COL, lambda c: -raya(c)), (GR, lambda c: raya(c) - .045, lambda c: .085 - raya(c)))
    if fino: pinta(m, (VI, lambda c: Y(c) - H - .36 - (Z(c) + 6.0) * .10, lambda c: H + .80 + (Z(c) + 5.3) * .30 - Y(c), lambda c: Z(c) + 6.62, lambda c: -4.95 - Z(c) - (Y(c) - H - .4) * .5, lambda c: X(c) - .035, lambda c: np.abs(Z(c) + 5.72 - X(c) * .25) - .035))
    else: pinta(m, (VI, lambda c: Y(c) - H - .36, lambda c: H + .80 + (Z(c) + 5.3) * .30 - Y(c), lambda c: -5.0 - Z(c)))
    if fino:
        w = Pchip(S[:, 0], S[:, 1])
        for i in range(6):
            z = -3.7 + i * .88
            for s in (-1, 1): m.junta(torno([(0, 0), (.13, 0), (.15, -.012)], (0, 0, 0), VI, 'x', 14).mueve(np.diag([s, 1.35, 1.]) @ np.eye(3), (s * (.822), H + .24, z)))
        m.junta(caja((-.83, H + .05, -4.75), (.03, 1.30, .72), BL, .012))
    else:
        for i in range(6):
            z = -3.7 + i * .88
            for s in (-1, 1): a, b, c, d = [(s * (.838 if y > .24 else .866), H + y, z + w) for y, w in ((.10, -.12), (.10, .12), (.38, .12), (.38, -.12))]; m.junta(malla([[a, c, b], [a, d, c]] if s > 0 else [[a, b, c], [a, c, d]], VI))
    B = -.62 + H
    for s in (-1, 1):
        d = ala([(.1, B, -.9, 3.6, .13), (1.0, B + .02, -.55, 2.7, .12), (7.0, B + .42, 1.75, 1.05, .10), (7.45, B + .58, 2.05, .85, .08), (7.80, B + 1.15, 2.60, .45, .06)], BL, n); pinta(d, (COL, lambda c: X(c) - 7.35)); m.junta(d if s > 0 else d.espejo())
        t = ala([(.04, H + 2.72, 5.35, 1.25, .10), (2.55, H + 2.78, 6.15, .60, .08)], BL, n); m.junta(t if s > 0 else t.espejo())
        r = [(.0, 2.55), (.28, 2.60), (.36, 2.72), (.40, 3.0), (.42, 3.5), (.40, 4.2), (.33, 4.8), (.26, 4.95), (0, 4.9)] if fino else [(0, 2.6), (.38, 2.7), (.42, 3.6), (.28, 4.9), (0, 4.9)]; g = torno(r, (s * 1.28, H + .42, 0), BL, 'z', 24 if fino else 10); pinta(g, (NE, lambda c: 2.70 - Z(c), lambda c: .30 - np.hypot(X(c) - 1.28, Y(c) - H - .42)), (NE, lambda c: Z(c) - 4.86), (RI, lambda c: 2.80 - Z(c), lambda c: np.hypot(X(c) - 1.28, Y(c) - H - .42) - .30)); m.junta(g, caja((s * .85, H + .42, 3.7), (.5, .14, 1.5), BL, .05))
    d = deriva([(H + .70, 3.3, 3.2, .10), (H + 1.0, 4.0, 2.5, .10), (H + 2.75, 5.3, 1.35, .10)], COL, n); m.junta(d); return m.junta(trenj(fino)) if tren else m
def avioneta(fino=True):                                  # ala baja, un motor
    k = 26 if fino else 12; n = 9 if fino else 5; H = 1.12; S = np.array([(-2.55, .16, .08, -.18), (-2.4, .32, .20, -.36), (-1.9, .46, .30, -.48), (-1.0, .54, .36, -.52), (-.3, .57, .42, -.52), (1.2, .52, .42, -.48), (2.6, .30, .34, -.24), (4.0, .12, .28, .02), (4.6, .03, .24, .12)]); zz = np.unique(np.r_[S[:, 0], np.linspace(-2.55, 4.6, 30)]) if fino else S[:, 0]; F = [Pchip(S[:, 0], S[:, i]) for i in (1, 2, 3)]
    m = rejilla(np.array([anillo(z, *[float(f(z)) for f in F], k, 2.5) for z in zz]) + [0, H, 0], BL, cv=True, tope=60, tapa0=True, tapa1=True); pinta(m, (COL, lambda c: .10 - np.abs(Y(c) - H + .04 - .06 * Z(c))))
    cb = np.array([(-1.05, .30, .40, .30), (-.55, .46, .78, .30), (.1, .50, .92, .30), (.9, .44, .84, .30), (1.7, .22, .46, .30)]); m.junta(rejilla(np.array([anillo(z, w, u, d, k, 2.6) for z, w, u, d in cb]) + [0, H, 0], VI, cv=True, tope=60, tapa0=True, tapa1=True), caja((0, H + .91, .35), (.62, .05, .9), BL, .02))
    for s in (-1, 1): d = ala([(.2, H - .38, -.75, 1.62, .14), (4.7, H + .02, -.62, 1.35, .13), (4.95, H + .06, -.45, 1.0, .08)], BL, n); pinta(d, (COL, lambda c: X(c) - 4.45)); m.junta(d if s > 0 else d.espejo()); t = ala([(.05, H + .22, 3.75, .85, .10), (1.9, H + .22, 3.85, .70, .08)], BL, n); m.junta(t if s > 0 else t.espejo(), llanta((s * 1.45, .22, .1), .22, .16, 16 if fino else 8), tubo([(s * 1.45, .25, .1), (s * 1.45, H - .28, 0)], .04, GR, 8 if fino else 5))
    m.junta(deriva([(H + .2, 3.0, 1.6, .09), (H + 1.35, 4.05, .75, .09)], COL, n), llanta((0, .18, -1.95), .18, .14, 16 if fino else 8), tubo([(0, .2, -1.95), (0, H - .4, -1.9)], .035, GR, 8 if fino else 5), torno([(0, -2.86), (.07, -2.80), (.14, -2.65), (.16, -2.54)], (0, H - .05, 0), RI, 'z', 16 if fino else 8), caja((0, H - .05, -2.68), (1.85, .13, .025), NE, .01)); return m
def rejas(x, y, z, w, h): return caja((x, y, z), (w, h, .03), NE, .008)
def cabina(z0, w, h, a, L=1.75, y=.62):
    m = caja((0, y + h * .25, z0 + L / 2), (w, h * .5, L), a, .07); m.junta(rejilla(np.array([[(-w * .49, y + h * .48, z0 + .06), (w * .49, y + h * .48, z0 + .06), (w * .49, y + h * .48, z0 + L), (-w * .49, y + h * .48, z0 + L)], [(-w * .44, y + h * .96, z0 + .50), (w * .44, y + h * .96, z0 + .50), (w * .44, y + h * .96, z0 + L - .04), (-w * .44, y + h * .96, z0 + L - .04)]]), VI, cv=True, tope=30, tapa1=True), caja((0, y + h * .98, z0 + L * .62), (w * .91, .07, L * .76), a, .03), rejas(0, y + h * .18, z0 - .005, w * .62, h * .16))
    for s in (-1, 1): m.junta(torno([(0, 0), (.10, 0), (.11, .02)], (s * w * .39, y + h * .16, z0 - .015), LU, 'z', 14), caja((s * w * .47, y + h * .72, z0 + .28), (.06, h * .52, .06), a, .02, rot((1, 0, 0), 38)), caja((s * (w * .5 + .12), y + h * .66, z0 + .35), (.10, .26, .05), NE, .02))
    return m.junta(caja((0, y - .08, z0 + .0), (w * 1.02, .22, .14), CUE, .04))
def pipa():
    m = cabina(-3.75, 2.15, 1.75, BL).junta(caja((0, .62, .5), (.85, .22, 7.2), CUE, .03)); t = np.array([(-1.70, .3), (-1.62, .85), (-1.45, 1.), (3.45, 1.), (3.62, .85), (3.70, .3)]); m.junta(pinta(rejilla(np.array([anillo(z, 1.08 * f, 1.72 + .74 * f, 1.72 - .74 * f, 30, 2.5) for z, f in t]), BL, cv=True, tope=40, tapa0=True, tapa1=True), (COL, lambda c: .16 - np.abs(Y(c) - 1.55), lambda c: X(c) - .3)))
    m.junta(caja((0, 2.50, 1.0), (.5, .05, 4.4), CUE, .01), caja((-1.02, 1.05, 2.6), (.34, .62, 1.3), RI, .04), torno([(.0, -.09), (.26, -.09), (.26, .09), (0, .09)], (-1.2, 1.12, 2.6), NE, 'x', 20))
    for s in (-1, 1):
        for z in (-2.85, 1.75, 2.75): m.junta(llanta((s * .92, .46, z), .46, .30, 22), caja((s * .95, .98, z), (.40, .05, 1.06), CUE, .02))
        m.junta(caja((s * .85, .78, 3.72), (.22, .12, .04), RO, .01), tubo([(s * .27, 2.52, -1.1), (s * .27, 2.80, -1.1), (s * .27, 2.80, 3.1), (s * .27, 2.52, 3.1)], .018, RI, 6))
    return m.junta(torno([(.085, 0), (.085, .09), (.05, .14), (0, .14)], (0, 2.42, -2.6), AMA, 'y', 14))
def remolque():                                           # remolcador de aviones: bajo y pesado
    m = caja((0, .62, 0), (1.75, .62, 3.5), COL, .10).junta(caja((0, .98, -1.0), (1.6, .16, 1.3), COL, .05), caja((0, 1.0, .55), (1.3, .20, .7), CUE, .05), caja((0, 1.22, .95), (1.2, .5, .12), CUE, .04), tubo([(-.35, 1.0, -.2), (-.35, 1.28, .02)], .025, NE, 8), torno([(.17, -.015), (.19, 0), (.17, .015)], (0, 0, 0), NE, 'y', 18).mueve(rot((1, 0, 0), 35), (-.35, 1.30, .04)), rejas(0, .66, -1.765, 1.1, .26), caja((0, .5, 1.85), (.18, .12, .4), RI, .02))
    for s in (-1, 1):
        for z in (-1.1, 1.05): m.junta(llanta((s * .80, .38, z), .38, .26, 20))
        m.junta(torno([(0, 0), (.08, 0), (.09, .02)], (s * .66, .72, -1.77), LU, 'z', 12), caja((s * .72, .72, 1.76), (.16, .09, .03), RO, .01), tubo([(s * .74, .95, .95), (s * .74, 1.95, .95), (s * .70, 1.95, -.25), (s * .70, 1.05, -.45)], .025, NE, 7))
    return m.junta(caja((0, 1.97, .35), (1.55, .05, 1.35), COL, .02), torno([(.08, 0), (.08, .08), (.05, .12), (0, .12)], (0, 1.99, .6), AMA, 'y', 14))
def carrito():
    m = caja((0, .55, 0), (1.5, .10, 2.6), CUE, .03).junta(caja((0, 1.92, 0), (1.55, .05, 2.65), COL, .02), tubo([(0, .5, -1.3), (0, .42, -2.0)], .03, NE, 7))
    for s in (-1, 1):
        for z in (-1.25, 1.25): m.junta(tubo([(s * .72, .58, z), (s * .72, 1.92, z)], .025, GR, 6))
        for z in (-.85, .85): m.junta(llanta((s * .62, .24, z), .24, .16, 16))
    r = np.random.RandomState(4); co = ['#26344a', '#6b2f2a', '#3b3f44', '#1d4a4a', '#8a6a3a', '#50545a', '#7a1f3a']
    for i in range(11): m.junta(caja((-.42 + (i % 3) * .42, .60 + .19 + (i // 6) * .40, -1.0 + (i % 6 // 3) * .95 + r.rand() * .4), (.36, .36 + r.rand() * .05, .58), C(co[i % 7], 0, .8), .05))
    return m
def guia():
    m = cabina(-1.9, 1.75, 1.35, AMA, 2.05, .50).junta(caja((0, .78, 1.05), (1.75, .50, 1.9), AMA, .06), caja((0, 1.0, 1.05), (1.45, .10, 1.6), NE, .02), caja((0, .72, -2.05), (1.7, .42, .5), AMA, .08))
    for s in (-1, 1):
        for z in (-1.35, 1.25): m.junta(llanta((s * .80, .36, z), .36, .24, 20))
        m.junta(caja((s * .75, .84, 2.01), (.16, .22, .03), RO, .01))
    m.junta(caja((0, 1.95, -.6), (1.1, .11, .22), NAR, .03)); return m
def gente(pose, casco='#e8e6df', piel='#a87552'):
    bpy.ops.wm.read_factory_settings(use_empty=True); mb = bpy.data.metaballs.new('m'); mb.resolution = .062; mb.threshold = .35; ob = bpy.data.objects.new('m', mb); bpy.context.scene.collection.objects.link(ob); E = []; k = 1.5; PI_, CA, PA, BO, HA = C(piel, 0, .7), C('#2b3a55', 0, .85), AZU, C('#1b1c1e', 0, .8), COL
    def bo(c, r, t): E.append((np.array(c, float), np.array(c, float), max(r), t)); e = mb.elements.new(type='ELLIPSOID'); e.co = c; e.radius = k * .5; e.size_x, e.size_y, e.size_z = [q / .5 for q in r]; e.stiffness = 4
    def ca(a, b, r, t, r2=None):
        a, b = np.array(a, float), np.array(b, float); r2 = r2 or r; n = max(2, int(np.linalg.norm(b - a) / (r * .55)))
        for i in range(n + 1): f = i / n; e = mb.elements.new(type='BALL'); e.co = a + (b - a) * f; e.radius = (r + (r2 - r) * f) * k; e.stiffness = 4
        E.append((a, b, r, t))
    bo((0, 1.24, 0), (.185, .24, .125), HA); bo((0, 1.02, 0), (.165, .13, .115), HA); bo((0, .90, 0), (.16, .10, .11), PA); ca((-.13, 1.385, 0), (.13, 1.385, 0), .072, HA); ca((0, 1.44, 0), (0, 1.54, -.01), .052, PI_)
    for s in (-1, 1):
        paso = {'para': .0, 'anda1': s * .24, 'anda2': -s * .24, 'senas': .0}[pose]; ca((s * .095, .88, 0), (s * .115, .48, -paso * .45 - .02), .080, PA, .060); ca((s * .115, .48, -paso * .45 - .02), (s * .12, .10, -paso + (.06 if paso < 0 else 0)), .058, PA, .046); bo((s * .125, .055, -paso - .05), (.050, .048, .125), BO)
        if pose == 'senas': co, ma = (s * .42, 1.50, -.04), (s * .34, 1.80, -.12)
        else: co, ma = (s * .255, 1.12, .04 + paso * .35), (s * .25, .90, -.06 + paso * .8)
        ca((s * .20, 1.38, 0), co, .054, CA, .046); ca(co, ma, .042, CA, .034); bo(ma, (.040, .055, .040), PI_)
    bo((0, 1.64, -.015), (.076, .100, .092), PI_); dg = bpy.context.evaluated_depsgraph_get(); dg.update(); me = ob.evaluated_get(dg).to_mesh(); me.calc_loop_triangles(); V = np.array([v.co[:] for v in me.vertices]); T = np.array([t.vertices[:] for t in me.loop_triangles]); D = []
    for a, b, r, t in E: d = b - a; L = d @ d; f = np.clip(((V - a) @ d) / L, 0, 1) if L > 1e-9 else np.zeros(len(V)); D.append(np.linalg.norm(V - (a + f[:, None] * d), axis=1) / r)
    m = Malla(); m.tri(V[T], suaves(V[T], 80), PA); gr = {}; TE = C('#e9ecec', 0, .35)
    for e in E: gr.setdefault(e[3], []).append(e)
    def campo(L): return lambda c: np.min([np.linalg.norm(c - (a + (np.clip(((c - a) @ (b - a)) / ((b - a) @ (b - a)), 0, 1) if (b - a) @ (b - a) > 1e-9 else np.zeros(len(c)))[:, None] * (b - a)), axis=1) / r for a, b, r, t in L], 0)
    F = {t: campo(L) for t, L in gr.items()}
    for a, b in ((HA, CA), (HA, PA), (CA, PI_), (PA, BO), (HA, PI_)): corta(m, lambda c: F[a](c) - F[b](c))
    q = m.P[0].mean(1); t = list(F); m.A[0] = np.array(t)[np.argmin([F[x](q) for x in t], 0)]
    pinta(m, (TE, lambda c: Y(c) - 1.07, lambda c: 1.13 - Y(c)), (TE, lambda c: Y(c) - 1.13, lambda c: X(c) - .073, lambda c: .117 - X(c)), solo=1)
    g = bola((0, 1.700, .0), (.098, .092, .118), C(casco, 0, .5), 16, 8); q = g.P[0].mean(1)[:, 1] > 1.690; g.P[0], g.N[0], g.A[0] = g.P[0][q], g.N[0][q], g.A[0][q]; m.junta(g, caja((0, 1.700, -.125), (.13, .012, .07), C(casco, 0, .5), .004))
    for s in (-1, 1):
        m.junta(bola((s * .090, 1.635, .0), (.026, .046, .038), RO, 10, 6))
        if pose == 'senas': m.junta(tubo([(s * .34, 1.82, -.13), (s * .30, 2.22, -.20)], .024, NAR, 8))
    return m
if __name__ == '__main__':
    t0 = time.time(); RUTA = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'vuela', 'modelo', 'vida.bin'); RAY = int(os.environ.get('RAYOS', 32)); PZ = dict(jet=(jet(), 1.2), jett=(trenj(), .3), jetl=(jet(False, True), 0), avi=(avioneta(), .8), avil=(avioneta(False), 0), pip=(pipa(), .8), rem=(remolque(), .6), car=(carrito(), .5), gui=(guia(), .6)); PZ.update({q: (gente(q, c, p), .3) for q, c, p in (('para', '#e8e6df', '#a87552'), ('anda1', '#f0b41c', '#8f6548'), ('anda2', '#f0b41c', '#8f6548'), ('senas', '#e8e6df', '#b98a68'))}); SU = malla([[(-30, 0, -30), (30, 0, -30), (30, 0, 30)], [(-30, 0, -30), (30, 0, 30), (-30, 0, 30)]], NE); P = {}
    for n, (m, al) in PZ.items(): P[n] = (m, sombra([m], [m, SU], RAY, al, .004, .30)[0] if al else None)
    c = exporta(RUTA, P); b = open(RUTA, 'rb').read(); print({k: d['c'] // 3 for k, d in c['piezas'].items()}, 'tri', len(b), 'gz', len(gzip.compress(b)), round(time.time() - t0, 1), 's')
