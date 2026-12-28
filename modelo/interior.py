# El interior de arriba de la 172S: cielo moldeado, cercos de ventana, repisa, tableros de puerta, consola, ventilas y viseras.
# Todo sale de la misma cáscara de c172.py, así que embona con las ventanas de afuera.
from c172 import *
HUE = (*lin('#d9d2c4'), 16, .9, 0); HUE2 = (*lin('#bcb5a7'), 16, .9, 0); GRA = (*lin('#54575c'), 18, .62, 0); GR2 = (*lin('#34363a'), 18, .55, 0); CAF = (*lin('#7a4b2c'), 17, .55, 0); HIL = (*lin('#d6c7a6'), 0, .8, 0); NG = (*lin('#121314'), 0, .7, 0); CRM = (*lin('#8b8f94'), 0, .34, .8); LUZ = (*lin('#f4efe0'), 0, .3, 0)
def cerco(A0, A1, N, B, a, perfil, cu=True):
    """moldura alrededor de un vidrio. A0: orilla en la cáscara de afuera; A1: en la de adentro; N hacia afuera; B hacia el vidrio.
    perfil: (cuál orilla, hacia el vidrio, hacia adentro)"""
    G = [(A0 if o == 0 else A1) + B * b - N * h for o, b, h in perfil]; return rejilla(np.array(G).transpose(1, 0, 2), a, cu=cu, cv=True, tope=50)
MOL = [(0, .004, .003), (0, .006, .012), (1, .003, -.002), (1, .0005, .0045), (1, -.005, .0078), (1, -.012, .0082), (1, -.0185, .0058), (1, -.0215, .001), (1, -.020, -.010), (0, -.010, .006)]
# moldura de plástico claro, plana, y el hule negro que abraza el vidrio
MOLP = [(0, .0035, .0075), (1, .0015, .0), (1, .0002, .0022), (1, -.0022, .0033), (1, -.0185, .0028), (1, -.0207, .0016), (1, -.0205, -.008), (0, -.004, .006)]; HULE = [(0, .0030, .0030), (0, .0085, .0040), (0, .0092, .0066), (0, .0076, .0090), (0, .0028, .0086)]
TRI_ = (*lin('#b5ad9f'), 18, .58, 0); GOM = (*lin('#1a1b1c'), 0, .82, 0)
def marco(A0, A1, N, B, cu=True, a=TRI_, paso=.17):
    m = cerco(A0, A1, N, B, a, MOLP, cu).junta(cerco(A0, A1, N, B, GOM, HULE, cu)); P = A1 - B * .0112 - N * .0029; Q = np.vstack([P, P[:1]]) if cu else P; M_ = np.vstack([N, N[:1]]) if cu else N; s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(Q, axis=0), axis=1))]; k = max(2, round(s[-1] / paso))
    for i in range(k):                                    # tornillos con su avellanado
        d = s[-1] * (i + .5) / k; at = lambda W: np.array([np.interp(d, s, W[:, j]) for j in range(3)]); p, n = at(Q), -at(M_); n /= np.linalg.norm(n); u = np.cross(n, [.3, .9, .2]); u /= np.linalg.norm(u); R = np.c_[u, np.cross(n, u), n]
        t = torno([(.0052, -.001), (.0052, .0004), (.0040, .0002), (.0036, .0009), (.0018, .0014), (0, .0014)], (0, 0, 0), CRM, 'z', 14, 30); [t.junta(caja((0, 0, .0013), d_, GOM, .0001)) for d_ in ((.0040, .0007, .0006), (.0007, .0040, .0006))]; m.junta(t.mueve(R @ rot((0, 0, 1), 37 * i), p))
    return m
def _hacia(A, N, cierra):
    T = (np.roll(A, -1, 0) - np.roll(A, 1, 0)) if cierra else np.gradient(A, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True).clip(1e-9); B = np.cross(N, T); B /= np.linalg.norm(B, axis=1, keepdims=True).clip(1e-9); return B * np.sign(((A.mean(0) - A) * B).sum(1).mean())
def cerco_lado(L):
    A0, N = a3(L, 0.); A1 = a3(L, GF)[0]; return marco(A0, A1, N, _hacia(A0, N, True))
def cerco_largo(L):
    c0, c1 = curva(a_zt(L), 4), curva(a_zt(L, GF), 4); n = lambda c: np.array([S(z, max(t, 0), 0.) for z, t in c]); A0 = n(c0); A1 = np.array([S(z, max(t, 0), GF) for z, t in c1]); N = np.array([Sn(z, max(t, 0)) for z, t in c0]); B = _hacia(A0, N, False); m = marco(A0, A1, N, B, False)
    for P in m.P: P[..., 0] = P[..., 0].clip(0)
    return m
YL, YT = .474, .604                                     # donde arranca el cielo y su altura
def alto_in(z): return float(FK[1](z)) - GF
def _ancho(z, y): x, yy, _, _ = sec(z, GF); return float(np.interp(-y, -yy[60:], x[60:])) if y < yy[60] else float(np.interp(-y, -yy, x))
def techo_y(x, z):
    """altura del cielo en (x, z): sección cuadrada de cantos redondos, con canales finos entre paneles"""
    t = min(YT, alto_in(z) - .012); w = _ancho(z, YL) - .004; u = min(1, abs(x) / w); q = 3.4; y = YL + (t - YL) * (1 - u ** q) ** (1 / q); f = lambda d: .0045 * math.exp(-(d / .0028) ** 2); k = f(abs(x) - .172)
    for zz in (.52, .93): k = max(k, f(z - zz))
    fr = float(1 - ss(-.205, -.08, z)); return y + k * (1 if u < .93 else 0) + fr * max(0, alto_in(z) - .004 - t) * (1 - u ** 4)
def cielo():
    xs = np.r_[0, .06, .12, .155, .1655, .1692, .172, .1748, .1785, .188, .23, .28, .32, .35]; zs = np.unique(np.round(np.r_[-.206, -.198, -.188, -.175, np.arange(-.15, 1.27, .07), [c + d for c in (.52, .93) for d in (-.012, -.005, -.0025, 0, .0025, .005, .012)], 1.27], 4)); G = []
    for z in zs:
        w = _ancho(z, YL) - .004; f = [(x, techo_y(x, z), z) for x in xs]; f += [(w * u, techo_y(w * u, z), z) for u in np.linspace(.35 / w, 1, 14)[1:] ** .5 * 1.0 if w * u > .352]; f = f[:len(xs)] + [(w * u, techo_y(w * u, z), z) for u in 1 - (1 - .37 / w) * np.linspace(1, 0, 12) ** 2.2]; f += [(w + .006, YL - .006, z)]; G.append(f)
    m = rejilla(np.array(G), HUE, tope=50); T = np.concatenate(m.P); N = np.concatenate(m.N); s = N[..., 1].mean(); return m if s < 0 else m.reves()
def liston_y(z0, z1, y0, y1, alto, a, n=26):
    """moldura a lo largo del costado, abultada hacia adentro"""
    zs = np.linspace(z0, z1, n); G = []
    for k, z in enumerate(zs):
        fi = []; e = min(1, min(z - z0, z1 - z) / .012 + .25)
        for f, h in ((0, -.004), (0, .35), (.10, .78), (.28, 1), (.6, .96), (.86, .72), (1, .30), (1, -.004)): y = y0 + (y1 - y0) * f; t = T_(z, y, GF); fi.append(S(z, t, GF) - Sn(z, t, GF) * (h * alto * e if h > 0 else h))
        G.append(fi)
    return rejilla(np.array(G), a, cv=True, tope=50, tapa0=True, tapa1=True)
def hilo(L, h, paso=.0085, largo=.0052, g=.00055, a=HIL):
    """costura sobre la cáscara siguiendo un contorno (z, y), a una altura h"""
    P, N = a3(L, GF); P = P - N * h; P = np.vstack([P, P[:1]]); N = np.vstack([N, N[:1]]); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; at = lambda Q, q: np.array([np.interp(q, s, Q[:, j]) for j in range(3)]); T = []; M = []
    for q in np.arange(0, s[-1] - paso, paso): A, B, n = at(P, q), at(P, q + largo), -at(N, q); w = np.cross(B - A, n); w *= g / np.linalg.norm(w); T += [[A - w, B - w, B + w], [A - w, B + w, A + w]]; M += [[n] * 3] * 2
    m = Malla(); return m.tri(T, M, a)
def acolchado(L, alto, a, cose=True):
    """panel de piel relleno, puesto sobre la puerta"""
    L = remuestra(np.asarray(L), .03); an = [(0, -.002), (0, .35), (.004, .80), (.012, 1.0), (.020, 1.04), (.026, .96), (.034, 1.0)]; pt = lambda Q, h: (lambda P, N: P - N * alto * h)(*a3(Q, GF)); m = rejilla(np.array([pt(desfasa(L, d), h) for d, h in an]), a, cv=True, tope=60)
    Li = desfasa(L, .034); lo, hi = Li.min(0), Li.max(0); q = np.array([(z, y) for z in np.arange(lo[0], hi[0], .035) for y in np.arange(lo[1], hi[1], .035)]); q = q[dentro(desfasa(Li, .010), q)] if len(q) else q; v, f = parte(q, [Li]); f = f[dentro(Li, v[f].mean(1))]; P, N = a3(v, GF); P = P - N * alto; c = Malla(); c.tri(P[f], -N[f], a)
    n = sum(p[:, :, 0].size for p in m.P); T, W = np.concatenate(m.P), np.concatenate(m.N); fn = -a3(T.mean(1)[:, [2, 1]], GF)[1]; m = m if (W.mean(1) * fn).sum() > 0 else m.reves(); m.junta(c); return m.junta(hilo(desfasa(L, .026), alto * .97 + .0004)) if cose else m
def forro():
    """(costados y techo, puerta): la mitad derecha"""
    r = panel(GF, -.80, 1.86, .60); q = panel(GF, -.80, 1.86, .60, pta=.0012); m = Malla(); m.tri(r['piel'][0], -r['piel'][1], cod(8, .85)); p = Malla(); p.tri(q['puerta'][0], -q['puerta'][1], cod(8, .85))
    m.junta(cerco_lado(V_ATR), cerco_largo(PARAB), cerco_largo(LUNETA), cielo()); p.junta(cerco_lado(V_PTA))
    g = desfasa(PUERTA, .0006); A, N = a3(g, GF); B = _hacia(A, N, True); p.junta(rejilla(np.array([A + B * b - N * h for b, h in ((.001, -.004), (-.0045, -.001), (-.0045, .0035), (0, .0052), (.0045, .0035), (.0045, -.001))]).transpose(1, 0, 2), (*lin('#4a4b4d'), 13, .9, 0), cu=True, cv=True, tope=70))   # hule de la puerta
    p.junta(liston_y(-.205, .632, .064, .030, .020, GRA), acolchado(redondea([(-.215, .016), (.625, .016), (.625, -.300), (-.250, -.300)], .035), .013, CAF))
    m.junta(liston_y(.662, 1.40, .070, .034, .020, GRA), acolchado(redondea([(.70, .018), (1.40, .018), (1.40, -.27), (.70, -.27)], .035), .013, CAF)); return m, p
def consola():
    """consola de techo: bocina al centro, dos luces de lectura, luz general y perilla"""
    m = Malla(); z0, z1 = .015, .480; G = []; W = .098
    for f in 1 - (np.cos(np.linspace(0, PI, 24)) + 1) / 2:
        z = z0 + (z1 - z0) * f; e = min(f, 1 - f) * (z1 - z0); k = math.sqrt(max(0, 1 - (1 - min(1, e / .05)) ** 2)); h = .034 * max(k, .02); w = W * (.80 + .20 * k); G.append([(w * math.copysign(abs(math.cos(t)) ** (2 / 4.5), math.cos(t)), YT + .004 - h * abs(math.sin(t)) ** (2 / 3.2), z) for t in np.linspace(0, PI, 26)] + [(-w * .9, YT + .012, z), (w * .9, YT + .012, z)])
    m.junta(rejilla(np.array(G), GRA, cv=True, tope=45, tapa0=True, tapa1=True)); Y = YT + .004 - .034; ab = np.diag([1, -1, -1.])
    m.junta(torno([(.050, -.004), (.050, .0016), (.047, .0030), (.0445, .0020), (.0440, -.0015), (0, -.0015)], (0, 0, 0), GR2, 'y', 44, 30).mueve(ab, (0, Y, .340)))
    for i in range(-5, 6):
        for j in range(-5, 6):
            x, z = (i + (j % 2) * .5) * .0074, j * .0064
            if math.hypot(x, z) < .0395: m.junta(torno([(.0021, .0006), (0, .0006)], (0, 0, 0), (*lin('#050505'), 0, .95, 0), 'y', 6).mueve(ab, (x, Y + .0012, .340 + z)))
    for s in (-1, 1): m.junta(torno([(.0185, -.004), (.0185, .0030), (.0165, .0048), (.0140, .0040), (.0130, .0005), (.0125, -.002)], (0, 0, 0), CRM, 'y', 32, 40).mueve(ab, (s * .050, Y, .115)), torno([(.0072, 0), (.0072, .0035), (.0052, .0050), (0, .0050)], (0, 0, 0), GR2, 'y', 20).mueve(ab, (s * .026, Y, .215)))
    m.junta(caja((0, Y, .115), (.036, .004, .016), LUZ, .0018)); return m
def ventila(s):
    """tubo de aire de la raíz del ala, con su boca giratoria"""
    x0, z0, h = .384, -.080, .004; y0 = techo_y(x0, z0); n = np.array([-(techo_y(x0 + h, z0) - techo_y(x0 - h, z0)) / (2 * h), 1, -(techo_y(x0, z0 + h) - techo_y(x0, z0 - h)) / (2 * h)]); n /= -np.linalg.norm(n); d = n + [0, 0, .22]; d /= np.linalg.norm(d); p = np.array([x0, y0, z0]) + n * .020; p[0] *= s; d[0] *= s; u = np.cross([0, 1, 0], d); u /= np.linalg.norm(u); R = np.c_[u, np.cross(d, u), d]; m = torno([(.036, -.045), (.0400, .000), (.0375, .0055), (.0330, .0070), (.0300, .0040), (.0290, -.004), (.0255, -.004), (.0245, .0060), (.0205, .0090), (.0170, .0070), (.0155, -.002), (.0, -.004)], (0, 0, 0), GR2, 'z', 40, 32)
    for g in range(0, 180, 45): c, q = math.cos(math.radians(g)), math.sin(math.radians(g)); m.junta(caja((0, 0, .001), (.031, .0018, .006), GRA, .0006, rot((0, 0, 1), g)))
    return m.mueve(R, p)
def arriba():
    """lo que va de lado a lado: consola, ventilas, agarraderas y bases de las viseras"""
    m = consola()
    for s in (-1, 1):
        m.junta(ventila(s)); zz = (.36, .62); y = .476; X = [_ancho(z, y) for z in zz]; f = lambda k, d: s * (X[k] - d)
        m.junta(tubo(curva([(f(0, 0), y + .012, zz[0]), (f(0, .024), y - .004, zz[0] + .012), (f(0, .030), y - .010, zz[0] + .045), (f(1, .030), y - .010, zz[1] - .045), (f(1, .024), y - .004, zz[1] - .012), (f(1, 0), y + .012, zz[1])], 6), .0080, GR2, 12), *[caja((f(k, .006), y + .006, zz[k]), (.018, .024, .030), GR2, .006) for k in (0, 1)])
        m.junta(torno([(.017, 0), (.017, .006), (.013, .010), (0, .010)], (0, 0, 0), GR2, 'y', 24).mueve(np.diag([1, -1, -1.]), (s * .372, techo_y(.372, VZ) + .001, VZ)))
    return m
VZ, VY = -.150, .582                                      # eje de las viseras
def visera():
    """brazo y pinza (opaco) y mica ahumada; cuelga del eje (0,0,0) hacia +z cuando va guardada"""
    b = Malla(); b.junta(tubo([(-.150, 0, 0), (.142, 0, 0)], .0042, CRM, 12), tubo(curva([(-.150, 0, 0), (-.156, .003, 0), (-.158, .012, 0), (-.158, .022, 0)], 5), .0042, CRM, 10)); [b.junta(caja((x, -.001, .006), (.030, .013, .024), GR2, .004)) for x in (-.095, .095)]; L = redondea([(-.140, .006), (.140, .006), (.140, .150), (-.140, .150)], [.010, .010, .034, .034], 8); m = Malla(); v, f = parte([], [L]); f = f[dentro(L, v[f].mean(1))]; P = lambda y: np.c_[v[:, 0], np.full(len(v), y), v[:, 1]]
    n = np.array([0, 1., 0]); g = .0018; a = (.10, .085, .07, 0, .08, 0); m.tri(P(g)[f], np.tile(n, (len(f), 3, 1)), a); m.tri(P(-g)[f], np.tile(-n, (len(f), 3, 1)), a); m.junta(rejilla(np.array([np.c_[L[:, 0], np.full(len(L), y), L[:, 1]] for y in (-g, g)]), (.30, .27, .23, 0, .1, 0), cv=True, tope=30)); return b, m
