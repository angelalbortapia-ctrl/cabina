# El tablero de la 172S de relojes, a medida y en relieve: lámina con hoyos, aros, tornillos, radios, volantes y mandos.
# Marco propio: x derecha, y arriba, z hacia el piloto; la lámina está en z = 0. python3 modelo/tablero.py -> vuela/modelo/tab.bin
import os, sys, time, gzip; from c172 import *; from mano import mano, brazo, piernas
PZ, INC = -.575, .12                                   # dónde va en el avión y cuánto se recarga hacia adelante
def C(h, cod=0, ru=.6, me=0): return (*lin(h), cod, ru, me)
LAM = C('#777b80', 14, .60); LAM2 = C('#696d72', 14, .64); PAD = C('#2f3134', 15, .86); NEG = C('#0f1011', 0, .48); PLA = C('#232427', 0, .52); PER = C('#202125', 0, .40); PER2 = C('#24262a', 0, .5); ACE = C('#8c9196', 0, .32, .85); OSC = C('#050506', 0, .9); TOR = C('#0d0e0f', 0, .38, .4); ROJ = C('#b01d14', 0, .4); BLA = C('#d9d7cf', 0, .5); RAD = C('#1f2023', 0, .55); VEN = C('#060404', 0, .18); BOT = C('#3b3d42', 0, .6)
def ancho(y, zl):                                      # medio ancho libre de la cabina a esa altura
    z = PZ + zl; yy = y - .12 * (zl) * -1 if False else y + zl * math.sin(INC); x, q, d, _ = sec(max(-.80, z), GF); return float(np.interp(-yy, -q[60:], x[60:]))
def disco(c, r, a, k=40, z=0.): t = np.arange(k) / k * 2 * PI; P = np.c_[c[0] + r * np.cos(t), c[1] + r * np.sin(t), np.full(k, z)]; o = np.array([c[0], c[1], z]); return malla([[o, P[i], P[(i + 1) % k]] for i in range(k)], a)
def circ(c, r, k=40): t = np.arange(k) / k * 2 * PI; return np.c_[c[0] + r * np.cos(t), c[1] + r * np.sin(t)]
def rect(x0, y0, x1, y1, r=.004, n=4): return redondea([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], r, n)
def plancha(L, H, a, z=0., g=.004, bis=.0012):
    """lámina plana con hoyos; canto exterior matado"""
    L = np.asarray(L); Li = desfasa(L, bis); v, f = parte([], [Li] + list(H)); c = v[f].mean(1); ok = dentro(Li, c)
    for h in H: ok &= ~dentro(h, c)
    T = v[f[ok]]; P = np.concatenate([T, np.full((*T.shape[:2], 1), z)], 2); m = Malla(); m.tri(P, np.tile([0, 0, 1.], (*T.shape[:2], 1)), a)
    def pared(A, B, za, zb): n = len(A); return [q for i in range(n) for q in ([[*A[i], za], [*A[(i + 1) % n], za], [*B[(i + 1) % n], zb]], [[*A[i], za], [*B[(i + 1) % n], zb], [*B[i], zb]])]
    m.junta(malla(pared(Li, L, z, z - bis), a, 20), malla(pared(L, L, z - bis, z - g - .01), a, 20))
    for h in H: m.junta(malla(pared(h, h, z, z - g), a, 20))
    return m
def vis(x, y, z=0., r=.0034, gi=20):                    # tornillo de cruz
    m = torno([(r, -.0004), (r, .0006), (r * .8, .0014), (r * .35, .0017), (0, .0017)], (x, y, z), TOR, 'z', 14); c, s = math.cos(math.radians(gi)), math.sin(math.radians(gi))
    for u, v in ((c, s), (-s, c)): w = r * .13; L = r * .62; q = [(x + u * L - v * w, y + v * L + u * w), (x - u * L - v * w, y - v * L + u * w), (x - u * L + v * w, y - v * L - u * w), (x + u * L + v * w, y + v * L - u * w)]; k = [[*p, z + .00185] for p in q]; m.junta(malla([[k[0], k[1], k[2]], [k[0], k[2], k[3]]], OSC))
    return m
def perilla(x, y, r, h, z=0., a=PER, k=36, moleta=16, r2=0, h2=0):   # con estrías; r2: la de adentro
    def una(r, z0, h, a):
        G = []; t = np.arange(k * 2) / (k * 2) * 2 * PI; e = 1 - .055 * (np.cos(t * moleta) > .1)
        for f, zz, b in ((1.0, 0, 0), (1.0, h * .80, 1), (.93, h * .95, 1), (.80, h, 0), (.0001, h * .97, 0)): q = r * f * (e if b or zz == 0 else 1); G.append(np.c_[x + q * np.cos(t), y + q * np.sin(t), np.full(k * 2, z0 + zz)])
        return rejilla(np.array(G), a, cv=True, tope=32)
    m = una(r, z, h, a)
    if r2: m.junta(una(r2, z + h, h2, a))
    m.junta(torno([(r * 1.12, 0), (r * 1.12, .001), (r, .0015)], (x, y, z), PLA, 'z', 28)); return m
def raya(x, y, r, h, z, gi=0, w=.0009): c, s = math.sin(math.radians(gi)), math.cos(math.radians(gi)); p = lambda a, b: [x + c * a + s * b, y + s * a - c * b, z + h + .0003]; return malla([[p(r * .25, -w), p(r * .85, -w), p(r * .85, w)], [p(r * .25, -w), p(r * .85, w), p(r * .25, w)]], BLA)
def barrido(ruta, W, H, a, giro=None, q=3.2, k=20, tope=45):
    """sección de rectángulo redondo por una ruta en el plano xy; W en el plano, H en z"""
    R = np.asarray(ruta, float); n = len(R); W = np.broadcast_to(W, (n,)); H = np.broadcast_to(H, (n,)); t = np.gradient(R, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True); G = []
    for i in range(n):
        u = np.cross([0, 0, 1.], t[i]); u /= np.linalg.norm(u); w = np.cross(t[i], u); w /= np.linalg.norm(w); an = np.arange(k) / k * 2 * PI; c, s = np.cos(an), np.sin(an); G.append([R[i] + u * W[i] / 2 * np.sign(cc) * abs(cc) ** (2 / q) + w * H[i] / 2 * np.sign(ss_) * abs(ss_) ** (2 / q) for cc, ss_ in zip(c, s)])
    return rejilla(np.array(G), a, cv=True, tope=tope, tapa0=True, tapa1=True)
# ---- dónde va cada cosa
RG, RC = .0395, .0226
IN = {'ias': (-.331, .108), 'hor': (-.239, .108), 'alt': (-.147, .108), 'vir': (-.331, .013), 'rum': (-.239, .013), 'vsi': (-.147, .013), 'loc': (-.053, .098), 'adf': (-.053, .003), 'rpm': (-.100, -.080)}
CH = {'rel': (-.402, .122), 'gas': (-.4475, .064), 'ace': (-.3975, .064), 'vac': (-.4475, .011), 'egt': (-.3975, .011)}
def aro(x, y, r, a=NEG):
    m = torno([(r + .0042, 0), (r + .0040, .0016), (r + .0022, .0024), (r + .0002, .0020), (r - .0010, 0), (r - .0016, -.0070), (r - .0040, -.0090)], (x, y, 0), a, 'z', 52, 28); return m
def instrumentos():
    m = Malla()
    for n, (x, y) in IN.items():
        m.junta(aro(x, y, RG)); q = .0345
        for i, (a, b) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))): m.junta(vis(x + a * q, y + b * q, .0, .0030, 25 + i * 37 + int(x * 900)))
    for n, (x, y) in CH.items():
        m.junta(aro(x, y, RC)); q = .0196
        for i, (a, b) in enumerate(((1, 1), (-1, -1))): m.junta(vis(x + a * q, y + b * q, .0, .0024, 25 + i * 37 + int(x * 900)))
    P = lambda n, a, b, r=.0055, h=.011: m.junta(perilla(IN[n][0] + a, IN[n][1] + b, r, h, .0005, moleta=14, k=28))
    P('alt', -.0345, -.0345, .0062); P('rum', -.0345, -.0345); P('rum', .0345, -.0345); P('hor', 0, -.0415, .005, .009); P('loc', -.0345, -.0345, .0068, .012); P('adf', -.0345, -.0345, .0068, .012); P('ias', .0345, -.0345, .005, .008); return m
def camino():                                             # la orilla del capelo: baja por los lados
    f = lambda y: ancho(y, .03) - .004; pts = [(-f(-.045), -.045), (-f(0), 0), (-f(.05), .050), (-f(.09) + .004, .092), (-.462, .135), (-.412, .165), (-.33, .184), (-.20, .204), (0, .214)]; I = curva([(x, y, 0) for x, y in pts], 7)[:, :2]; D = I[:-1][::-1] * [-1, 1]; return np.concatenate([I, D])
def capelo():
    L = camino(); n = len(L); t = np.gradient(L, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True); N = np.c_[-t[:, 1], t[:, 0]]; G = []; R = .0165; ZB = .046
    for i in range(n):
        s = [(-.013, -.002), (-.013, .020), (-.0125, .034)]; s += [(-math.cos(q) * R + .003, ZB + math.sin(q) * R) for q in np.linspace(-.35, PI * .5, 7)]; s += [(math.sin(q) * R + .003, ZB + math.cos(q) * R) for q in np.linspace(.25, PI / 2, 6)]; s += [(.0195, z) for z in (.030, .015, 0, -.04, -.08, -.12, -.16, -.20, -.245)]; fil = []
        for d, z in s:
            x, y = L[i] + N[i] * d
            if z < .04:
                w = ancho(min(y, .19), min(z, 0.)) - .003; x = max(-w, min(w, x))
                if z < 0: y = min(y, .2335 + .10 * z - .42 * max(0, abs(x) - .30) ** 1.5) if y > .06 else y
            fil.append((x, y, z))
        for z in (-.268, -.290):                          # sube a encontrar la base del parabrisas
            x = fil[-1][0]; q, yy, _, _ = sec(PZ + z, 0.); k = yy[:60] if len(yy) > 60 else yy; o = np.argsort(q[:90]); fil.append((x, float(np.interp(abs(x), q[:90][o], yy[:90][o])) - (.010 if z > -.28 else .0035) - z * math.sin(INC), z))
        G.append(fil)
    m = rejilla(np.array(G), PAD, tope=60); cu = Malla()
    # costura doble a lo largo de la orilla
    P = np.array([[*(L[i] + N[i] * .0197), .0225] for i in range(n)]); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; hilo = C('#6d6f70', 0, .8)
    for dz in (0, .007):
        for a in np.arange(.10, s[-1] - .10, .0075):
            A, B = [np.array([np.interp(q, s, P[:, j]) for j in range(3)]) for q in (a, a + .0046)]; A[2] += dz; B[2] += dz; k = int(np.searchsorted(s, a)); u = np.array([*N[min(k, n - 1)], 0]) * .0006; w = np.array([0, 0, .0006]); A = A + u; B = B + u; cu.junta(malla([[A - w, B - w, B + w], [A - w, B + w, A + w]], hilo))
    luz = Malla()                                         # tira de luz bajo la orilla
    G = [[(*(L[i] + N[i] * d), z) for d, z in ((-.0128, .0335), (-.0165, .031), (-.0165, .024), (-.0128, .021))] for i in range(8, n - 8)]; luz.junta(rejilla(np.array(G), C('#5c5f61', 0, .3), tope=30)); return m.junta(cu, luz)
def contorno():
    L = camino(); t = np.gradient(L, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True); return L + np.c_[-t[:, 1], t[:, 0]] * -.0125
YB = -.128                                                # orilla de abajo de la lámina principal
SX0, SX1 = .004, .166                                     # hueco de los radios
def laminas():
    L = contorno(); y0 = YB; k = L[:, 1] > -.05; T = L[k]; ar = T[np.argsort(T[:, 0], kind='stable')] if False else T; m = Malla()
    def corta(x0, x1):                                    # pedazo de lámina entre dos cortes verticales
        xs = ar[:, 0]; q = (xs > x0) & (xs < x1); yi = lambda x: float(np.interp(x, *(lambda a: (a[:, 0], a[:, 1]))(ar[(ar[:, 1] > .05)]))); Q = [tuple(p) for p in ar[q]]
        if x0 > -.4: Q = [(x0, yi(x0))] + Q
        if x1 < .4: Q = Q + [(x1, yi(x1))]
        lx = x0 if x0 > -.4 else -.478; rx = x1 if x1 < .4 else .478; return np.array(Q + [(rx, y0), (lx, y0)])
    A, B, D = corta(-.6, SX0 - .0015), corta(SX0, SX1), corta(SX1 + .0015, .6)
    m.junta(plancha(A, [circ(p, RG + .0005, 48) for p in IN.values()] + [circ(p, RC + .0005, 40) for p in CH.values()] + [rect(-.281, .160, -.189, .176, .002)], LAM))
    m.junta(plancha(B, [rect(SX0 + .0015, -.108, SX1 - .0015, .1675, .002)], LAM2, .0))
    m.junta(plancha(D, [rect(.205, -.030, .415, .085, .010), circ((.440, .128), .026, 36)], LAM))
    for P, n in ((A, 0), (D, 1)):
        for x, y in (((-.292, .172), (-.180, .172), (-.368, .164), (-.012, .195), (-.012, .050), (-.012, -.040), (-.012, -.118), (-.215, -.118), (-.470, -.100), (-.375, -.040), (-.374, .037)) if not n else ((.176, .190), (.176, .10), (.176, .0), (.176, -.118), (.300, .172), (.385, .152), (.474, .02), (.474, -.09), (.33, -.118))): m.junta(vis(x, y, 0, .0036, int(abs(x) * 5000) % 90))
    for s in (-1, 1): m.junta(torno([(.034, 0), (.034, .003), (.030, .0045), (.022, .010), (.0175, .013), (.0132, .013), (.0132, 0)], (s * .25, -.074, 0), PLA, 'z', 36, 40))
    # guantera con cerradura, ventila y contador de horas
    m.junta(plancha(desfasa(rect(.205, -.030, .415, .085, .010), .0012), [circ((.310, .066), .0085, 24)], LAM2, .0012, .003)); m.junta(torno([(.0085, 0), (.0085, .003), (.0066, .0036), (.0055, .002), (0, .002)], (.310, .066, .0012), ACE, 'z', 24), caja((.310, .066, .0045), (.0016, .008, .003), OSC, .0004))
    m.junta(torno([(.0300, 0), (.0296, .004), (.0268, .0055), (.0245, .002), (.0215, -.003), (.0205, .001), (.0125, .006), (.0095, .003), (0, .002)], (.440, .128, 0), PLA, 'z', 40, 30))
    for g in range(0, 360, 45): c, s = math.cos(math.radians(g)), math.sin(math.radians(g)); m.junta(caja((.440 + c * .0162, .128 + s * .0162, .0028), (.0022, .0022, .006), PLA, .0006))
    m.junta(caja((.232, .140, .002), (.046, .020, .008), PLA, .002), caja((.300, .140, .002), (.030, .020, .008), PLA, .002)); return m
def anunciador():
    m = caja((-.235, .168, -.0035), (.0915, .0155, .009), RAD, .001); m.junta(caja((-.193, .168, .0025), (.0055, .0095, .006), BOT, .001)); return m
# ---- radios
W = .1565; XR = (SX0 + SX1) / 2
def equipo(y1, h, ven=(), bot=(), per=(), z=.0035):
    """frente de un equipo: caja, ventanas, botones y perillas en coordenadas del frente (0..W, 0..h)"""
    x0 = XR - W / 2; y0 = y1 - h; H = [rect(x0 + a, y0 + b, x0 + a + c, y0 + b + d, .0012, 3) for a, b, c, d in ven]; m = plancha(rect(x0, y0 + .0004, x0 + W, y1 - .0004, .0022), H, RAD, z, .003, .0010)
    for a, b, c, d in ven: q = [[x0 + a, y0 + b], [x0 + a + c, y0 + b], [x0 + a + c, y0 + b + d], [x0 + a, y0 + b + d]]; q = [[*p, z - .003] for p in q]; m.junta(malla([[q[0], q[1], q[2]], [q[0], q[2], q[3]]], VEN))
    for a, b, c, d in bot: m.junta(caja((x0 + a, y0 + b, z + .0010), (c, d, .0045), BOT, .0009))
    for a, b, r, r2 in per: m.junta(perilla(x0 + a, y0 + b, r, .0095, z, k=26, moleta=13, r2=r2, h2=.007 if r2 else 0))
    for a, b in ((.0042, .0045), (W - .0042, .0045)): m.junta(vis(x0 + a, y0 + b, z, .0018, 45 if a < .1 else 10)) if h > .036 else None
    return m
EQ = {'aud': (.1665, .0330), 'gps': (.1330, .0560), 'co1': (.0765, .0430), 'co2': (.0330, .0430), 'xpd': (-.0105, .0350), 'kap': (-.0460, .0360)}   # orilla de arriba y alto
VT = {'gps': (.020, .0125, .1165, .0405), 'co1': (.017, .0215, .1225, .0160), 'co2': (.017, .0215, .1225, .0160), 'xpd': (.030, .0165, .0965, .0130), 'kap': (.030, .0170, .0800, .0130)}
def radios():
    e = lambda n, **k: equipo(*EQ[n], [VT[n]] if n in VT else [], **k); m = Malla()
    m.junta(e('aud', bot=[(.050 + i * .0105, b, .0088, .0068) for i in range(8) for b in (.0225, .0105)], per=[(.018, .0165, .0085, .005), (.1435, .0165, .0065, 0)]))
    m.junta(e('gps', bot=[(.030 + i * .0140, .0062, .0110, .0062) for i in range(8)], per=[(.0105, .040, .0050, 0), (.0100, .0185, .0072, .0046), (.1470, .0185, .0072, .0046)]))
    for n in ('co1', 'co2'): m.junta(e(n, bot=[(.058, .0105, .0115, .0060), (.118, .0105, .0115, .0060)], per=[(.0125, .0105, .0058, 0), (.0365, .0110, .0082, .0052), (.0920, .0105, .0058, 0), (.1430, .0110, .0082, .0052)]))
    m.junta(e('xpd', bot=[(.036 + i * .0112, .0078, .0092, .0062) for i in range(8)] + [(.137, .0078, .0110, .0062)], per=[(.0150, .0165, .0078, 0)]))
    m.junta(e('kap', bot=[(.012, .0240, .0110, .0068), (.012, .0100, .0110, .0068)] + [(.036 + i * .0135, .0085, .0110, .0064) for i in range(6)] + [(.122, .0085, .0100, .0064)], per=[(.1425, .0180, .0082, .0052)])); return m
# ---- el otro tablero: dos pantallas de 10.4 pulgadas, panel de audio en medio y tres relojes de respaldo
PV = {'pfd': (-.2445, .0555), 'mfd': (.1005, .0555)}; PW, PH = .2113, .1585; BW, BH = .2960, .1925; AX, AW = -.0720, .0400; RV = {'res': (-.0720, -.0825)}
def pantalla(cx, cy):
    """marco de pantalla: orilla redonda, hueco con chaflán, 12 teclas abajo y perillas a los dos lados"""
    z = .0105; R = rect(cx - BW / 2, cy - BH / 2, cx + BW / 2, cy + BH / 2, .0085, 6); q = rect(cx - PW / 2, cy - PH / 2 + .0055, cx + PW / 2, cy + PH / 2 + .0055, .0015, 3); MA = C('#1b1c1f', 0, .50); m = plancha(R, [desfasa(q, -.0016)], MA, z, .0016, .0022); y0 = cy + .0055
    a = desfasa(q, -.0016); n = len(q); m.junta(malla([t for i in range(n) for j in [(i + 1) % n] for t in ([[*a[i], z], [*a[j], z], [*q[j], z - .0030]], [[*a[i], z], [*q[j], z - .0030], [*q[i], z - .0030]])], MA, 20))
    for i in range(12): m.junta(caja((cx - PW / 2 + (i + .5) * PW / 12, cy - BH / 2 + .0080, z + .0008), (.0124, .0072, .0042), BOT, .0011))
    for s in (-1, 1):
        x = cx + s * (BW / 2 - .0205)
        for y, r, r2 in ((.0740, .0052, 0), (.0470, .0082, .0052), (.0080, .0088, 0), (-.0330, .0082, .0052), (-.0700, .0082, .0052)): m.junta(perilla(x, cy + y, r, .0105, z, k=28, moleta=14, r2=r2, h2=.0075 if r2 else 0))
        if s < 0:
            for i in range(10): m.junta(caja((cx - BW / 2 + .0118 + (i % 2) * .0172, cy + .0282 - 0 * i, z), (.0001, .0001, .0001), BOT, .00001)) if False else None
        m.junta(caja((x, cy + .0275, z + .0008), (.0120, .0062, .0040), BOT, .001), caja((x, cy - .0130, z + .0008), (.0120, .0062, .0040), BOT, .001), caja((x, cy - .0505 - .001, z + .0008), (.0120, .0055, .0040), BOT, .001))
    for a, b in ((-1, -1), (1, -1), (-1, 1), (1, 1)): m.junta(vis(cx + a * (BW / 2 - .0060), cy + b * (BH / 2 - .0060), z, .0023, 30 + a * 20))
    return m
def vidrios():
    L = contorno(); T = L[L[:, 1] > -.05]; P = np.array([tuple(p) for p in T] + [(.478, YB), (-.478, YB)]); m = Malla()
    H = [rect(cx - PW / 2 - .004, cy - PH / 2, cx + PW / 2 + .004, cy + PH / 2 + .008, .003) for cx, cy in PV.values()] + [circ(p, RG + .0005, 48) for p in RV.values()] + [rect(.290, -.030, .450, .075, .009)]
    m.junta(plancha(P, H, LAM))
    for cx, cy in PV.values(): m.junta(pantalla(cx, cy))
    y0, h = .0555, .1800; m.junta(caja((AX, y0, .0040), (AW, h, .0100), RAD, .0022))
    for i in range(8):
        for j in (0, 1): m.junta(caja((AX - .0088 + j * .0176, y0 + .0760 - i * .0150, .0095), (.0140, .0098, .0042), BOT, .0012))
    m.junta(perilla(AX, y0 - .0640, .0095, .0110, .009, k=28, moleta=14, r2=.0060, h2=.008), caja((AX, y0 - .0480, .0095), (.026, .0062, .0040), ROJ, .0012))
    for x, y in RV.values():                              # respaldo de vidrio: aro cuadrado de esquinas redondas, con su perilla
        L = rect(x - .0415, y - .0400, x + .0415, y + .0400, .012, 6); m.junta(plancha(L, [circ((x, y), RG - .0012, 48)], C('#141518', 0, .42), .0045, .0045, .0016), torno([(RG - .0012, .0045), (RG - .0022, .0030), (RG - .0022, -.0040)], (x, y, 0), NEG, 'z', 48, 40), perilla(x + .0335, y - .0325, .0062, .0100, .0045, moleta=16, k=30))
        for a, b in ((-1, 1), (1, 1), (-1, -1)): m.junta(vis(x + a * .0350, y + b * .0335, .0045, .0024, 25 + a * 30))
    for x in (.150, .186):                                # cargadores USB con tapa
        m.junta(caja((x, -.092, .0016), (.024, .013, .0045), PLA, .0016), caja((x - .0055, -.092, .0042), (.0085, .0034, .0008), OSC, .0004), caja((x + .0055, -.092, .0042), (.0078, .0038, .0008), OSC, .0012))
    for s in (-1, 1): m.junta(torno([(.034, 0), (.034, .003), (.030, .0045), (.022, .010), (.0175, .013), (.0132, .013), (.0132, 0)], (s * .25, -.074, 0), PLA, 'z', 36, 40))
    m.junta(plancha(desfasa(rect(.290, -.030, .450, .075, .009), .0012), [circ((.370, .058), .0085, 24)], LAM2, .0012, .003), torno([(.0085, 0), (.0085, .003), (.0066, .0036), (.0055, .002), (0, .002)], (.370, .058, .0012), ACE, 'z', 24), caja((.370, .058, .0045), (.0016, .008, .003), OSC, .0004))
    m.junta(torno([(.0270, 0), (.0266, .004), (.0240, .0055), (.0220, .002), (.0192, -.003), (.0183, .001), (.0112, .006), (.0085, .003), (0, .002)], (.415, .112, 0), PLA, 'z', 40, 30))
    for g in range(0, 360, 45): c, s = math.cos(math.radians(g)), math.sin(math.radians(g)); m.junta(caja((.415 + c * .0146, .112 + s * .0146, .0028), (.002, .002, .006), PLA, .0006))
    m.junta(caja((.300, .118, .002), (.046, .020, .008), PLA, .002), caja((.354, .118, .002), (.030, .020, .008), PLA, .002))
    for x, y in ((-.440, .098), (-.470, -.030), (-.470, -.108), (-.012, .195), (-.360, -.112), (-.165, -.112), (.060, -.112), (.180, -.112), (.330, -.112), (.470, -.108), (.470, .040), (.272, .172)): m.junta(vis(x, y, 0, .0034, int(abs(x) * 5000) % 90))
    return m
# ---- tablero de abajo: interruptores, fusibles y mandos
SY = -.152; SWX = {'llave': -.452, 'alt': -.4105, 'bat': -.3935, 'bom': -.362, 'far': -.338, 'ate': -.314, 'rod': -.290, 'nav': -.266, 'est': -.242, 'pit': -.218, 'avi': -.176}
GX, MX, FX = .010, .062, .118; FUS = [(-.4555 + (i % 14) * .0205, -.191 - (i // 14) * .0185) for i in range(28)]
def abajo():
    L = redondea([(-.485, -.215), (.485, -.215), (.485, YB - .001), (-.485, YB - .001)], [.018, .018, .002, .002], 6); hoy = [circ((SWX['llave'], SY), .0125, 28), rect(FX - .0055, -.200, FX + .0055, -.140, .003), circ((-.25, -.0), .001, 6)][:2]
    for k in SWX:
        if k != 'llave': hoy.append(rect(SWX[k] - (.0080 if k in ('alt', 'bat') else .0075), SY - .0125, SWX[k] + (.0080 if k in ('alt', 'bat') else .0075), SY + .0125, .0012, 3))
    m = plancha(L, hoy, LAM2, .006, .012); m.junta(malla([[[-.485, YB, .0], [.485, YB, .0], [.485, YB, .006]], [[-.485, YB, .0], [.485, YB, .006], [-.485, YB, .006]]], LAM2))
    for k, x in SWX.items():
        if k != 'llave': w = .0160 if k in ('alt', 'bat') else .0150; q = [[x - w / 2, SY - .0125], [x + w / 2, SY - .0125], [x + w / 2, SY + .0125], [x - w / 2, SY + .0125]]; q = [[*p, -.003] for p in q]; m.junta(malla([[q[0], q[1], q[2]], [q[0], q[2], q[3]]], OSC))
    m.junta(torno([(.0165, .006), (.0165, .0085), (.0150, .0095), (.0125, .0095), (.0118, .0060), (.0100, .0060), (.0100, .0100), (0, .0100)], (SWX['llave'], SY, 0), ACE, 'z', 36, 30))
    for i, (x, y) in enumerate(FUS): m.junta(torno([(.0062, .006), (.0062, .0072), (.0050, .0076), (.0044, .0076), (.0044, .0118), (.0038, .0126), (0, .0126)], (x, y, 0), PLA, 'z', 18, 30))
    for x in (-.476, -.155, -.028, .090, .148, .300, .476): m.junta(vis(x, -.136, .006, .0032, int(abs(x) * 7000) % 90), vis(x, -.207, .006, .0032, int(abs(x) * 3000) % 90) if abs(x) > .06 else Malla())
    m.junta(torno([(.0165, .006), (.0165, .009), (.0125, .012), (.0100, .020), (.0062, .021), (.0062, .021)], (GX, -.168, 0), ACE, 'z', 28), torno([(.0150, .006), (.0150, .009), (.0115, .012), (.0060, .017)], (MX, -.168, 0), ACE, 'z', 28))
    m.junta(caja((FX, -.170, .0072), (.022, .072, .0024), PLA, .001)); m.junta(malla([[[FX - .0035, -.199, .0086], [FX + .0035, -.199, .0086], [FX + .0035, -.141, .0086]], [[FX - .0035, -.199, .0086], [FX + .0035, -.141, .0086], [FX - .0035, -.141, .0086]]], OSC))
    for x, y, a in ((.205, -.158, PER), (.245, -.158, PER)): m.junta(tubo([(x, y, .0), (x, y, .034)], .0036, ACE, 10), torno([(.0060, .030), (.0120, .033), (.0130, .040), (.0118, .047), (0, .049)], (x, y, 0), a, 'z', 26), torno([(.0085, .006), (.0085, .0085), (.0040, .0105)], (x, y, 0), ACE, 'z', 20))
    for x in (-.140, -.112, -.084): m.junta(perilla(x, -.186, .0075, .012, .006, r2=.0048, h2=.008, k=26, moleta=13))
    for x, y in ((.340, -.165), (.372, -.165), (.415, -.165)): m.junta(torno([(.0095, .006), (.0095, .008), (.0072, .010), (.0050, .010), (.0050, .002), (0, .002)], (x, y, 0), ACE, 'z', 20))
    # borde que se mete y cierra por abajo
    q = [(-.485, -.213, .004), (.485, -.213, .004), (.485, -.222, -.02), (-.485, -.222, -.02), (.485, -.17, -.20), (-.485, -.17, -.20)]; m.junta(malla([[q[0], q[1], q[2]], [q[0], q[2], q[3]], [q[3], q[2], q[4]], [q[3], q[4], q[5]]], PLA)); return m
def pedestal():
    P = lambda s: [(-.062 * s + .03, y, z) for y, z in ()]; m = Malla(); A = [(-.205, .000), (-.235, .012), (-.33, .040), (-.43, .078), (-.60, .115)]; X0, X1 = -.052, .108; G = []
    for y, z in A: G.append([(X0, y, -.16), (X0, y, z - .010), (X0 + .003, y, z - .003), (X0 + .010, y, z), (-.030, y, z), (.004, y, z), (.03, y, z), (X1 - .010, y, z), (X1 - .003, y, z - .003), (X1, y, z - .010), (X1, y, -.16)])
    m.junta(rejilla(np.array(G), LAM2, tope=40)); m.junta(caja((-.014, -.312, .034), (.040, .118, .012), PLA, .004, rot((1, 0, 0), -16)))
    m.junta(caja((.055, -.292, .034), (.062, .055, .006), PLA, .002, rot((1, 0, 0), -16)), torno([(.040, 0), (.040, .003), (.034, .005), (0, .005)], (0, 0, 0), PLA, 'z', 40).mueve(rot((1, 0, 0), -20), (.028, -.415, .074))); return m
def rueda():                                              # rueda del compensador, gira en x
    G = []; k = 72; t = np.arange(k) / k * 2 * PI; e = np.where((np.arange(k) % 4) < 2, 1, .955)
    for x, r, b in ((-.0105, .044, 0), (-.0105, .0575, 0), (-.0085, .0610, 1), (.0085, .0610, 1), (.0105, .0575, 0), (.0105, .044, 0)): q = r * (e if b else 1); G.append(np.c_[np.full(k, x), q * np.cos(t), q * np.sin(t)])
    return rejilla(np.array(G), PLA, cv=True, tope=28).junta(torno([(.044, -.004), (0, -.004)], (0, 0, 0), PLA, 'x', 36), torno([(.044, .004), (0, .004)], (0, 0, 0), PLA, 'x', 36))
def selector():                                           # manija del selector de tanque, mirando a +z
    m = torno([(.0150, .004), (.0150, .012), (.0120, .015), (0, .015)], (0, 0, 0), ROJ, 'z', 28); m.junta(barrido([(0, -.012, .012), (0, .0, .013), (0, .018, .013), (0, .034, .012)], [.012, .018, .014, .006], [.012, .014, .012, .008], ROJ)); return m
def volante():
    m = Malla(); hu = barrido(curva([(-.047, .001, .012), (-.02, 0, .013), (.02, 0, .013), (.047, .001, .012)], 5), .052, .034, PLA, q=5, k=28); m.junta(hu, caja((0, .004, .0305), (.050, .020, .006), PER2, .002))
    for s in (-1, 1):
        r = curva([(s * .040, -.004, .011), (s * .072, -.010, .010), (s * .100, -.003, .010), (s * .1175, .020, .011), (s * .1225, .050, .013), (s * .1205, .082, .015), (s * .1185, .096, .016)], 6); n = len(r); f = np.linspace(0, 1, n); w = np.interp(f, [0, .25, .42, .55, .85, .97, 1], [.034, .027, .026, .031, .033, .030, .020]); h = np.interp(f, [0, .25, .42, .55, .85, .97, 1], [.032, .026, .026, .034, .037, .034, .024]); m.junta(barrido(r, w, h, C('#1a1b1d', 15, .72), q=3.4, k=22))
        m.junta(caja((s * .1195, .088, .0335), (.017, .020, .004), PER2, .0018))
    m.junta(torno([(.0055, 0), (.0055, .004), (.0045, .005), (0, .005)], (-.1195, .091, .0350), ROJ, 'z', 18), caja((-.1195, .080, .0360), (.008, .007, .004), BOT, .001), tubo([(0, 0, 0), (0, 0, -.40)], .0127, ACE, 20)); return m
def gasolina():                                           # palanca de gas: vara y perilla, con el tope en z=0
    return tubo([(0, 0, -.12), (0, 0, .012)], .0048, ACE, 14).junta(torno([(.0062, .006), (.0100, .010), (.0180, .014), (.0208, .020), (.0212, .028), (.0195, .035), (.0140, .0395), (0, .0405)], (0, 0, 0), C('#111214', 0, .34), 'z', 40, 45))
def mezcla():
    k = 48; t = np.arange(k) / k * 2 * PI; e = 1 - .10 * np.clip(np.cos(t * 6), 0, 1); G = [np.c_[r * (e if b else 1) * np.cos(t), r * (e if b else 1) * np.sin(t), np.full(k, z)] for r, z, b in ((.0070, .008, 0), (.0165, .012, 1), (.0175, .018, 1), (.0175, .027, 1), (.0155, .031, 1), (.0085, .032, 0), (.0001, .032, 0))]
    return tubo([(0, 0, -.12), (0, 0, .010)], .0042, ACE, 14).junta(rejilla(np.array(G), ROJ, cv=True, tope=40), torno([(.0068, .032), (.0068, .0355), (.0056, .0365), (0, .0365)], (0, 0, 0), C('#c9c6bd', 0, .5), 'z', 22))
def flapis(): return caja((0, 0, .020), (.0055, .010, .034), ACE, .0015).junta(barrido(curva([(-.017, 0, .040), (-.006, 0, .041), (.006, 0, .041), (.017, 0, .040)], 4), [.006] + [.0135] * 11 + [.006], [.006] + [.012] * 11 + [.006], BLA, q=2.6, k=18))
def roca(a, w=.0142):                                     # balancín centrado; gira en x
    G = []; 
    for x in (-w / 2, -w / 2 + .0008, w / 2 - .0008, w / 2): b = 0 if abs(x) == w / 2 else .0008; G.append([(x, -.0118, -.004), (x, -.0118 + .0004, .0052 + b), (x, -.006, .0042 + b), (x, 0, .0030 + b), (x, .006, .0042 + b), (x, .0118 - .0004, .0052 + b), (x, .0118, -.004)])
    G = np.array(G); m = rejilla(G, a, tope=25)
    for i, s in ((0, -1), (3, 1)): P = G[i]; o = P.mean(0); m.junta(malla([[o, P[j], P[(j + 1) % 7]] for j in range(7)], a)); m.N[-1][:] = [s, 0, 0]
    return m
def llave(): return caja((0, 0, .004), (.0026, .0145, .008), ACE, .0006).junta(barrido(curva([(0, -.012, .017), (0, -.006, .018), (0, .006, .018), (0, .012, .017)], 4), [.004] + [.0052] * 11 + [.004], [.010] + [.021] * 11 + [.010], C('#17181a', 0, .5), q=3), tubo([(0, .002, .026), (.004, -.006, .030), (.002, -.020, .022), (-.001, -.034, .012)], .0009, ACE, 6), caja((-.001, -.050, .010), (.016, .032, .0024), C('#a3231a', 0, .6), .001))
def pedal():
    m = caja((0, 0, 0), (.088, .115, .010), PLA, .004)
    for y in np.linspace(-.044, .044, 8): m.junta(caja((0, y, .0062), (.074, .0055, .004), OSC, .001))
    m.junta(tubo([(0, .02, -.005), (0, .09, -.05), (0, .19, -.09)], .008, ACE, 10)); return m
def compas():
    m = Malla(); a = C('#121315', 0, .5); w = .060; h = .047; L = rect(-w / 2, -h / 2, w / 2, h / 2, .010, 6); v = rect(-.0215, -.0100, .0215, .0115, .003); m.junta(plancha(L, [v], a, .0265, .006, .002)); G = []
    for f, z in ((1, .025), (1, -.004), (.92, -.018), (.6, -.028), (.01, -.030)): G.append(np.c_[L * f, np.full(len(L), z)])
    m.junta(rejilla(np.array(G), a, cv=True, tope=50), caja((0, -.0325, -.002), (.030, .022, .030), a, .003), caja((0, .0165, .0275), (.046, .006, .002), C('#cfcdc4', 0, .6), .0006))
    for s in (-1, 1): m.junta(vis(s * .024, -.0175, .0265, .0022, 30))
    return m
# ---- lo demás de la cabina, en el marco del avión
def cinto(ruta, w, a, nor):
    R = curva(ruta, 6); t = np.gradient(R, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True); u = np.cross(t, np.asarray(nor, float)); u /= np.linalg.norm(u, axis=1, keepdims=True); n = np.cross(u, t); G = [[R[i] - u[i] * w / 2, R[i] - u[i] * w / 2 + n[i] * .0015, R[i] + u[i] * w / 2 + n[i] * .0015, R[i] + u[i] * w / 2] for i in range(len(R))]; return rejilla(np.array(G), a, cv=True, tope=30)
def cabina():
    m = Malla(); NIL = C('#34363a', 0, .85); TAP = C('#8d897f', 8 * 0, .9); GUA = C('#5d5a53', 0, .8)
    for s in (-1, 1):                                     # viseras recogidas, con su varilla
        m.junta(caja((s * .235, .5560, .075), (.330, .010, .125), C('#3c3f43', 15, .85), .006, rot((1, 0, 0), 8)), tubo([(s * .075, .561, .016), (s * .395, .561, .016)], .0045, ACE, 10), caja((s * .235, .5500, .072), (.090, .0015, .05), C('#cfccc0', 0, .7), .0007, rot((1, 0, 0), 8)))
        x = s * (ancho(.02, .60) - .001)                  # puerta: descansabrazos, manija, bolsa y manivela de seguro
        m.junta(barrido(curva([(0, 0, 0), (.004, .012, 0), (.004, .030, 0)], 3), [.05] * 7, [.02] * 7, GUA) if False else Malla())
        L = rect(-.03, -.022, .34, .022, .020, 6); G = [np.c_[np.full(len(L), 0.) + d, L[:, 1] * k + e, L[:, 0] * (1 if k == 1 else .985) + 0] for d, k, e in ((0, 1, 0), (.030, 1, 0), (.044, .86, .002), (.050, .55, .004))]; o = np.array([.050, .004, .155]); g = rejilla(np.array(G), C('#3a3835', 15, .8), cv=True, tope=50); g.junta(malla([[o, G[-1][i], G[-1][(i + 1) % len(L)]] for i in range(len(L))], C('#3a3835', 15, .8)))
        w = float(ancho(-.10, .7)); g = g if s < 0 else g.espejo(); m.junta(g.mueve(t=(s * w, -.115, .06)))
        c = np.array([s * (ancho(-.02, .75) - .004), -.035, .30]); m.junta(caja(c, (.014, .055, .16), NIL, .006), tubo([c + [-s * .010, 0, .05], c + [-s * .034, 0, .045], c + [-s * .038, .0, -.045]], [.007, .0075, .008], ACE, 12), torno([(.018, 0), (.018, .008), (.012, .012), (0, .012)], (0, 0, 0), ACE, 'x', 24).mueve(np.diag([-s, 1, s]) if s > 0 else None, c + [-s * .006, 0, .05]))
        z0 = .52; xw = s * (ancho(-.30, 1.0) - .006); m.junta(caja((xw, -.36, .20), (.012, .16, .36), C('#4a4741', 15, .9), .006))   # bolsa de mapas
        # cinturones: del techo al hombro y hebilla en la cadera
        cin = C('#2c2e31', 12, .95); xs = s * .25; m.junta(cinto([(s * .40, .545, .62), (s * .385, .40, .585), (s * .33, .22, .515), (s * .25, .02, .425), (s * .16, -.20, .33), (s * .10, -.30, .255)], .046, cin, (-s * .3, .2, -1)), cinto([(s * .455, -.32, .26), (s * .36, -.305, .19), (s * .25, -.300, .165), (s * .14, -.305, .19), (s * .085, -.335, .25)], .046, cin, (0, 1, 0)), caja((s * .115, -.298, .200), (.052, .014, .040), ACE, .004, rot((0, 0, 1), s * 14)), caja((s * .115, -.290, .203), (.022, .006, .018), C('#9c1c14', 0, .5), .002, rot((0, 0, 1), s * 14)), caja((s * .405, .555, .62), (.05, .020, .05), PLA, .006))
        m.junta(tubo(curva([(s * .452, .455, .40), (s * .435, .425, .44), (s * .432, .415, .50), (s * .435, .425, .56), (s * .452, .455, .60)], 5), .011, PLA, 10))   # agarradera
    m.junta(caja((0, .576, .30), (.150, .022, .34), C('#6f6b62', 15, .85), .012), torno([(.048, 0), (.048, .006), (.044, .008), (0, .008)], (0, 0, 0), PLA, 'y', 40).mueve(np.diag([1, -1, -1]), (0, .565, .38)), caja((0, .563, .235), (.070, .007, .040), C('#e9e4d2', 0, .4), .003), *[torno([(.006, 0), (.005, .008), (0, .008)], (0, 0, 0), PER2, 'y', 14).mueve(np.diag([1, -1, -1]), (x, .565, .185)) for x in (-.035, 0, .035)])
    for i in range(-4, 5):
        w = math.sqrt(max(0, .042 ** 2 - (i * .009) ** 2)); m.junta(caja((i * .009, .5565, .38), (.003, .002, w * 2), OSC, .0006))
    return m
if __name__ == '__main__':
    t0 = time.time(); RUTA = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'vuela', 'modelo', 'tab.bin'); RAY = int(os.environ.get('RAYOS', 48))
    tab = Malla().junta(abajo(), pedestal()); rel = Malla().junta(laminas(), instrumentos(), anunciador(), radios()); vid = vidrios(); cap = capelo(); vo = volante(); FOZ = plancha(rect(-.52, -.62, .52, .15, .01), [], OSC, -.21)
    def ty(m, *t): return Malla().junta(m).mueve(t=t)
    vols = [ty(volante(), s * .25, -.074, .16) for s in (-1, 1)]; obst = [tab, cap, FOZ] + vols + [ty(gasolina(), GX, -.168, .045), ty(mezcla(), MX, -.168, .02)]
    s = sombra([tab, rel, cap], [rel] + obst, RAY, .30, .0006, .06); P = {'tab': (tab, s[0]), 'rel': (rel, s[1]), 'cap': (cap, s[2]), 'vid': (vid, sombra([vid], [vid] + obst, RAY, .30, .0006, .06)[0])}
    for n, m in dict(vol=vo, gas=gasolina(), mez=mezcla(), fla=flapis(), roj=roca(ROJ, .0152), roc=roca(PER2), lla=llave(), com=rueda(), sel=selector(), ped=pedal(), cps=compas(), man=mano(), bra=brazo(), pir=piernas()).items(): P[n] = (m, sombra([m], [m], RAY, .06, .0006, .15)[0])
    cab = cabina(); P['cab'] = (cab, sombra([cab], [cab], RAY, .08, .0008, .25)[0])
    c = exporta(RUTA, P); b = open(RUTA, 'rb').read(); print({k: d['c'] // 3 for k, d in c['piezas'].items()}, 'tri', sum(d['c'] for d in c['piezas'].values()) // 3, len(b), 'gz', len(gzip.compress(b)), round(time.time() - t0, 1), 's')
    json.dump({'in': IN, 'ch': CH, 'rg': RG, 'rc': RC, 'eq': {k: [XR - W / 2, EQ[k][0] - EQ[k][1], *VT.get(k, (0, 0, 0, 0))] for k in EQ}, 'swx': SWX, 'sy': SY, 'gx': [GX, MX, FX, -.168], 'fus': FUS, 'w': W, 'yb': YB, 'pv': PV, 'pw': [PW, PH], 'bw': [BW, BH], 'rv': RV, 'ax': [AX, AW]}, open(RUTA.replace('.bin', '.json'), 'w'))
