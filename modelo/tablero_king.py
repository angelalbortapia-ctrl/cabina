# Cabina del King Air: tres pantallas de 8 x 10 pulgadas, panel del piloto automático bajo el capelo, subpaneles y pedestal con
# seis palancas. Marco propio como en tablero.py: x derecha, y arriba, z hacia el piloto. -> vuela/modelo/ktab.bin
import time, gzip; import king as Q; from king import sec as secK, S0, H0, Sp, Th; import tablero as B; from tablero import *; from mano import mano, brazo, piernas; import interior as I_
PZ, PY, INC = 2.235 - S0, 2.000 - H0, .10
def anch(y, zl): x, yy, d = secK(max(.8, PZ + zl + S0), .05); return float(np.interp(-(y + PY + H0), -yy, x))
PV = {'pfd': (-.325, .0420), 'mfd': (-.030, .0420), 'pf2': (.325, .0420)}; PW, PH = .1900, .2180; BW, BH = .2260, .2400; YB = -.0800; YS = -.2050; LAK = C('#857c72', 18, .66); LAK2 = C('#766e65', 18, .68)
def ruta():
    f = lambda y: anch(y, .02) - .006; pts = [(-f(-.05), -.05), (-f(0), 0), (-f(.05), .05), (-f(.10) + .004, .10), (-f(.14) + .02, .138), (-.440, .176), (-.30, .196), (-.15, .206), (0, .209)]; I = curva([(x, y, 0) for x, y in pts], 7)[:, :2]; D = I[:-1][::-1] * [-1, 1]; return np.concatenate([I, D])
def normales(L): t = np.gradient(L, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True); return np.c_[-t[:, 1], t[:, 0]]
def capelo_k():
    L = ruta(); N = normales(L); n = len(L); G = []; R = .013; ZB = .060
    for i in range(n):
        s = [(-.012, -.002), (-.012, .030), (-.0115, .050)] + [(-math.cos(q) * R + .001, ZB + math.sin(q) * R) for q in np.linspace(-.35, PI * .5, 7)] + [(math.sin(q) * R + .001, ZB + math.cos(q) * R) for q in np.linspace(.25, PI / 2, 5)] + [(.0145, .03), (.016, 0)]; f = [(L[i][0] + N[i][0] * d, L[i][1] + N[i][1] * d, z) for d, z in s]; x, y, _ = f[-1]
        for k, z in ((.35, -.05), (.75, -.10), (1., -.150)):       # sube y se adelanta hasta la base del parabrisas
            X, Y, _ = secK(PZ + z + S0, .02); w = float(np.interp(-(max(y, .05) + PY + H0), -Y, X)) - .004; xx = max(-w, min(w, x * (1 - .06 * k))); a = int(np.argmax(X)); yt = float(np.interp(abs(xx), X[:a + 1], Y[:a + 1])) - H0 - PY; f.append((xx, y + (max(y, yt - .004) - y) * k if y > .06 else y, z))
        G.append(f)
    m = rejilla(np.array(G), C('#4c4945', 15, .92), tope=60); P = np.array([[*(L[i] + N[i] * .0150), .020] for i in range(n)]); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; hilo = C('#8d877e', 0, .8); cu = Malla()
    for a in np.arange(.08, s[-1] - .08, .0075):
        A, E = [np.array([np.interp(q, s, P[:, j]) for j in range(3)]) for q in (a, a + .0046)]; k = min(int(np.searchsorted(s, a)), n - 1); u = np.array([*N[k], 0]) * .0008; w = np.array([0, 0, .0006]); A, E = A + u, E + u; cu.junta(malla([[A - w, E - w, E + w], [A - w, E + w, A + w]], hilo))
    return m.junta(cu)
def marco_p(cx, cy):
    """marco de pantalla: esquinas redondas, seis teclas por lado"""
    z = .0095; MA = C('#17181a', 0, .48); R = rect(cx - BW / 2, cy - BH / 2, cx + BW / 2, cy + BH / 2, .010, 6); q = rect(cx - PW / 2, cy - PH / 2, cx + PW / 2, cy + PH / 2, .0015, 3); a = desfasa(q, -.0020); n = len(q); m = plancha(R, [a], MA, z, .0016, .0026); m.junta(malla([t for i in range(n) for j in [(i + 1) % n] for t in ([[*a[i], z], [*a[j], z], [*q[j], z - .0034]], [[*a[i], z], [*q[j], z - .0034], [*q[i], z - .0034]])], MA, 20))
    for s in (-1, 1):
        for i in range(8): m.junta(caja((cx + s * (PW / 2 + .0098), cy + .088 - i * .0250, z + .0008), (.0095, .0125, .0044), BOT, .0012))
    for A, b in ((-1, -1), (1, -1), (-1, 1), (1, 1)): m.junta(vis(cx + A * (BW / 2 - .0065), cy + b * (BH / 2 - .0065), z, .0024, 30 + A * 20))
    return m
GX = .1475; RV = {'res': (GX, .124), 'pre': (-.1775, .020)}; EQK = (GX, .000); DY = -.062
SWX = {'bat': -.500, 'ge1': -.476, 'ge2': -.452, 'ar1': -.412, 'ar2': -.388, 'avi': -.350, 'far': -.310, 'nav': -.286, 'est': -.262, 'rod': -.238, 'ate': -.214, 'pit': -.190}; SY = -.118; TX = (-.128, -.140)
def lamina():
    L = ruta(); N = normales(L); L = L + N * -.0115; T = L[L[:, 1] > -.05]; w = float(anch(YB, 0)) - .010; P = np.array([tuple(p) for p in T] + [(w, YB), (-w, YB)]); m = Malla(); H = [rect(cx - PW / 2 - .005, cy - PH / 2 - .005, cx + PW / 2 + .005, cy + PH / 2 + .005, .003) for cx, cy in PV.values()] + [rect(x - .0275, y - h, x + .0275, y + h, .002) for (x, y), h in zip(RV.values(), (.0285, .0400))] + [rect(EQK[0] - .0195, -.030 + DY + .018, EQK[0] + .0195, .150 + DY, .002)]; m.junta(plancha(P, H, LAK))
    for c in PV.values(): m.junta(marco_p(*c))
    for (x, y), h in zip(RV.values(), (.0285, .0400)):    # respaldo integrado y panel de presión de cabina, los dos de vidrio
        L = rect(x - .0320, y - h - .0050, x + .0320, y + h + .0050, .004, 5); m.junta(plancha(L, [rect(x - .0270, y - h + .0005, x + .0270, y + h - .0005, .0015, 3)], C('#17181a', 0, .46), .0050, .0050, .0016))
        for a, b in ((1, 1), (-1, -1), (1, -1), (-1, 1)): m.junta(vis(x + a * .0293, y + b * (h + .0024), .0050, .0016, 30))
    # sintonizador de radios en la columna derecha
    x, y = EQK; m.junta(plancha(rect(x - .0190, -.0295 + DY + .018, x + .0190, .1495 + DY, .002), [rect(x - .0155, .035 + DY, x + .0155, .138 + DY, .001)], RAD, .0035, .003, .001)); q = [[x - .0155, .035], [x + .0155, .035], [x + .0155, .138], [x - .0155, .138]]; q = [[a, b + DY, .0005] for a, b in q]; m.junta(malla([[q[0], q[1], q[2]], [q[0], q[2], q[3]]], VEN), perilla(x + .009, .003 + DY, .0068, .011, .0035, k=28, moleta=14, r2=.0045, h2=.007))
    for j_ in range(3): m.junta(caja((x - .0085, .0255 + DY - j_ * .0085, .0045), (.0120, .0062, .0042), BOT, .001))
    # columnas de audio: teclas con foquito y dos perillas, junto a cada piloto y a la izquierda del centro
    for x in (-.1775, .4700, -.4700):
        w = .052 if abs(x) < .3 else .044; ys = (.106, .134) if x == -.1775 else (-.052, .100); m.junta(plancha(rect(x - w / 2, ys[0] - .012, x + w / 2, ys[1] + .016, .002), [], RAD, .0035, .003, .001)); n_ = 2 if x == -.1775 else 6
        for j_ in range(n_):
            yy = ys[1] + .004 - j_ * (.0165 if n_ == 2 else .0200)
            for i_ in (-1, 0, 1): m.junta(caja((x + i_ * .0125, yy, .0045), (.0105, .0085, .0044), BOT if n_ == 2 or j_ < 4 else NEG, .001), caja((x + i_ * .0125, yy + .0022, .0069), (.0050, .0009, .0003), C('#e9e6da', 0, .5), .0001))
        for i_ in (-1, 1): m.junta(perilla(x + i_ * .0115, ys[0] - .001, .0062, .010, .0035, k=24, moleta=12, r2=.004, h2=.006))
    return m
def subpaneles():
    m = Malla(); w = float(anch(YS, .02)) - .012; w2 = float(anch(YB, .0)) - .010
    m.junta(caja((0, YB, -.006), (2 * w2 + .004, .030, .008), LAK, .001))
    for s in (-1, 1): L = redondea([(s * .115, YS), (s * w, YS), (s * w2, YB - .001), (s * .115, YB - .001)], [.004, .016, .003, .003], 5); L = L if s > 0 else L[::-1]; H = [rect(x - .0075, SY - .0125, x + .0075, SY + .0125, .0012, 3) for k, x in SWX.items()] + [rect(TX[0] - .007, -.186, TX[0] + .007, -.098, .003)] if s < 0 else [circ((.165 + i * .046, -.125), .0145, 28) for i in range(3, 6)]; m.junta(plancha(L, H, LAK2, .012, .014))
    for k, x in SWX.items(): q = [[x - .0075, SY - .0125], [x + .0075, SY - .0125], [x + .0075, SY + .0125], [x - .0075, SY + .0125]]; q = [[*p, .002] for p in q]; m.junta(malla([[q[0], q[1], q[2]], [q[0], q[2], q[3]]], OSC))
    for i in range(3, 6): m.junta(perilla(.165 + i * .046, -.125, .0125, .016, .010, k=30, moleta=14))
    for i, g_ in enumerate((-40, 15, 70)):                 # relojes de cabina: temperatura, oxígeno y vacío
        x, y, q = .160 + i * .044, -.122, .0195; m.junta(torno([(q, .012), (q, .0165), (q * .90, .0175), (q * .86, .0140), (0, .0140)], (x, y, 0), C('#141516', 0, .45), 'z', 40))
        for a in range(-130, 131, 26): c_, s_ = math.cos(math.radians(90 - a)), math.sin(math.radians(90 - a)); m.junta(caja((0, 0, 0), (q * .17, .0008, .0003), C('#e9e6da', 0, .5), .0001).mueve(rot((0, 0, 1), 90 - a), (x + c_ * q * .70, y + s_ * q * .70, .0144)))
        m.junta(caja((q * .26, 0, 0), (q * .62, .0012, .0004), C('#f1efe6', 0, .5), .0001).mueve(rot((0, 0, 1), 90 - g_), (x, y, .0148)), torno([(.0022, .0144), (.0022, .0156), (0, .0157)], (x, y, 0), NEG, 'z', 14))
    for i in range(16): m.junta(torno([(.0062, .012), (.0062, .0132), (.0050, .0136), (.0044, .0136), (.0044, .0178), (.0038, .0186), (0, .0186)], (.150 + (i % 8) * .040, -.166 - (i // 8) * .021, 0), PLA, 'z', 16, 30))
    for i in range(3): m.junta(perilla(-.470 + i * .040, -.172, .0080, .012, .012, k=26, moleta=13, r2=.0048, h2=.007))
    m.junta(torno([(.0300, .012), (.0296, .016), (.0268, .0175), (.0245, .014), (.0215, .009), (.0205, .013), (.0125, .018), (.0095, .015), (0, .014)], (-.555, -.150, 0), PLA, 'z', 40, 30) if w > .56 else Malla())
    for i in range(3): c = [(TX[0] - .020, -.152), (TX[0] + .020, -.152), (TX[0], -.176)][i] if False else (TX[0] - .0265, -.120 - i * .022); m.junta(torno([(.0062, .012), (.0062, .015), (.0045, .017), (0, .0175)], (*c, 0), C('#0f3a1c', 0, .2), 'z', 18, 40))
    for x in (-.52, -.43, -.33, -.17, .13, .30, .48): m.junta(vis(x, -.090, .012, .0032, int(abs(x) * 7000) % 90), vis(x, -.198, .012, .0032, int(abs(x) * 3000) % 90))
    for s in (-1, 1): m.junta(torno([(.034, 0), (.034, .003), (.030, .0045), (.022, .010), (.0175, .013), (.0132, .013), (.0132, 0)], (s * .325, -.0445 - .030, 0), PLA, 'z', 36, 40))
    m.junta(plancha(rect(-.114, YS - .02, .114, YB - .001, .002), [rect(-.0720, -.192, .0720, -.088, .002)], LAK2, .010, .012))   # caja del FMS
    m.junta(plancha(rect(-.0715, -.1915, .0715, -.0885, .003), [rect(-.0560, -.1275, .0560, -.0930, .0015)], RAD, .0145, .003, .001)); q = [[-.0560, -.1275], [.0560, -.1275], [.0560, -.0930], [-.0560, -.0930]]; q = [[*p, .011] for p in q]; m.junta(malla([[q[0], q[1], q[2]], [q[0], q[2], q[3]]], VEN))
    for j in range(5):
        for i in range(9): m.junta(caja((-.0560 + i * .0140, -.1375 - j * .0110, .0152), (.0110, .0080, .0036), BOT if i > 0 else PER2, .0010))
    return m
def guia_():                                              # panel del piloto automático, colgado bajo el capelo
    m = caja((0, .1845, .034), (.300, .0300, .046), RAD, .003); z = .0572
    for i in range(6): m.junta(caja((-.108 + i * .0180, .1905, z), (.0140, .0080, .0040), BOT, .001), caja((-.108 + i * .0180, .1785, z), (.0140, .0080, .0040), BOT, .001))
    for x in (.018, .066, .114): m.junta(perilla(x, .1845, .0088, .0120, z - .001, k=28, moleta=14))
    m.junta(perilla(-.134, .1845, .0075, .010, z - .001, k=26, moleta=13))
    m.junta(caja((0, .2300, .036), (.150, .0340, .044), RAD, .004))
    for j_ in range(3):
        for i_ in range(4): m.junta(caja((-.0525 + i_ * .035, .2400 - j_ * .0098, .0585), (.0335, .0086, .0030), C(('#5e1512', '#4a1210')[(i_ + j_) % 2], 0, .32), .0008))
    for s_ in (-1, 1): m.junta(caja((s_ * .235, .1800, .060), (.066, .021, .014), RAD, .003), caja((s_ * .235 - .0155, .1800, .0675), (.026, .015, .004), ROJ, .0015), caja((s_ * .235 + .0155, .1800, .0675), (.026, .015, .004), C('#b9791a', 0, .35), .0015))
    return m
XP, YP = .1130, -.225
PEDY = lambda u: (YP - .245 * u, .030 + .300 * u)            # cara de arriba del pedestal: baja y sale hacia los asientos
def pedestal_k():
    m = Malla(); L = [(.010, YS - .02)] ; A = [(YP + .002, .012)] + [PEDY(u) for u in np.linspace(0, 1, 7)] + [(YP - .275, .345), (YP - .335, .350), (YP - .72, .335)]; G = []
    for y, z in A: G.append([(-XP, y, z), (-XP * .5, y, z), (0, y, z), (XP * .5, y, z), (XP, y, z)])
    T = [[G[i][j], G[i + 1][j], G[i + 1][j + 1]] for i in range(len(G) - 1) for j in range(4)] + [[G[i][j], G[i + 1][j + 1], G[i][j + 1]] for i in range(len(G) - 1) for j in range(4)]; m.junta(malla(T, LAK2, 30)); n = m.N[-1]; m.N[-1] = np.where((n[..., 1:2] + n[..., 2:3] < 0), -n, n)
    for s in (-1, 1): F = np.array([[s * XP, y, z] for y, z in A]); B0 = F.copy(); B0[:, 2] = -.02; q = malla([t for i in range(len(F) - 1) for t in ([F[i], F[i + 1], B0[i + 1]], [F[i], B0[i + 1], B0[i]])], LAK2, 30); q.N[0][:] = [s, 0, 0]; m.junta(q)
    a = math.atan2(.300, .245); Rm = np.array([[1, 0, 0], [0, math.sin(a), math.cos(a)], [0, -math.cos(a), math.sin(a)]]) if False else None
    for i, x in enumerate((-.066, -.040, -.013, .013, .040, .066)):   # ranuras de las palancas
        p0, p1 = PEDY(.06), PEDY(.56); q = np.array([[x - .0035, *p0], [x + .0035, *p0], [x + .0035, *p1], [x - .0035, *p1]]); q = q + np.array([0, .0012, .0012]); m.junta(malla([[q[2], q[1], q[0]], [q[3], q[2], q[0]]], OSC))
    p0, p1 = PEDY(.66), PEDY(.94); c = ((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2); g = math.degrees(math.atan2(.245, .300))
    for i in range(5):
        for j in range(2): u = .70 + j * .12; y, z = PEDY(u); m.junta(caja((-.064 + i * .032, y + .002, z + .002), (.024, .008, .018), BOT if (i + j) % 3 else PER2, .0015, rot((1, 0, 0), g)))
    return m
def volante_k():
    """volante de cuernos: barra ancha con el reloj digital al centro, brazos que bajan y suben, y cable rizado"""
    m = Malla(); NG = C('#131416', 0, .34); CA = C('#1b1c1e', 0, .42); m.junta(barrido(curva([(-.060, .010, .010), (-.03, .014, .012), (0, .015, .012), (.03, .014, .012), (.060, .010, .010)], 5), .060, .040, NG, q=4, k=30))
    m.junta(plancha(rect(-.030, .000, .030, .030, .003), [rect(-.024, .006, .024, .024, .001)], CA, .0345, .004, .001), caja((0, .015, .0325), (.050, .020, .001), C('#1f2a22', 0, .3), .0003))
    for s in (-1, 1):
        r = curva([(s * .052, .010, .010), (s * .084, -.010, .009), (s * .112, -.022, .010), (s * .134, -.010, .012), (s * .1450, .020, .014), (s * .1470, .055, .017), (s * .1430, .088, .020), (s * .1360, .108, .021)], 7); n = len(r); f = np.linspace(0, 1, n); w = np.interp(f, [0, .22, .45, .58, .82, .94, 1], [.040, .031, .030, .033, .035, .036, .024]); h = np.interp(f, [0, .22, .45, .58, .82, .94, 1], [.036, .030, .030, .038, .041, .040, .028]); m.junta(barrido(r, w, h, NG, q=3.2, k=26))
        m.junta(caja((s * .137, .100, .0415), (.020, .018, .005), PER2, .002), caja((s * .1445, .062, .0385), (.012, .020, .005), PER2, .002), torno([(.0048, 0), (.0048, .005), (.0038, .006), (0, .006)], (s * .1255, .092, .038), ROJ if s < 0 else PER2, 'z', 16))
    t = np.linspace(0, 1, 120); P = np.c_[-.050 - .02 * np.sin(t * PI) + .0065 * np.cos(t * 2 * PI * 15), -.012 - .055 * np.sin(t * PI * .9) + .0065 * np.sin(t * 2 * PI * 15), -.004 - t * .15]; m.junta(tubo(P, .0021, NEG, 6), tubo([(0, 0, 0), (0, 0, -.40)], .0135, ACE, 20)); return m
def poder():                                              # par de palancas de potencia: perillas negras planas
    m = Malla()
    for x in (-.013, .013): m.junta(caja((x, .050, 0), (.0050, .110, .010), ACE, .001), caja((x, .112, 0), (.0215, .030, .026), C('#0f1011', 0, .38), .008))
    return m
def paso_():
    m = Malla()
    for x in (-.013, .013): m.junta(caja((x, .044, 0), (.0050, .098, .010), ACE, .001), torno([(0, -.012), (.0130, -.012), (.0148, -.006), (.0148, .006), (.0130, .012), (0, .012)], (x, .100, 0), C('#12315e', 0, .38), 'x', 24, 40))
    return m
def corte():
    m = Malla()
    for x in (-.013, .013):
        m.junta(caja((x, .040, 0), (.0050, .090, .010), ACE, .001), caja((x, .092, 0), (.0190, .024, .022), ROJ, .005))
        for k in (-1, 0, 1): m.junta(caja((x, .092 + k * .008, .0112), (.0170, .0028, .0030), ROJ, .0008))
    return m
def tren_palanca(): return caja((0, 0, .020), (.0060, .012, .042), ACE, .0015).junta(torno([(.006, -.007), (.0170, -.007), (.0190, -.004), (.0190, .004), (.0170, .007), (.006, .007)], (0, 0, .046), C('#e8e6df', 0, .3), 'x', 30, 40))
def rueda_k():
    k = 54; t = np.arange(k * 2) / (k * 2) * 2 * PI; e = 1 - .030 * (np.cos(t * 27) > 0); G = [np.c_[np.full(k * 2, x), r * (e if b else 1) * np.sin(t), r * (e if b else 1) * np.cos(t)] for r, x, b in ((.030, -.008, 0), (.072, -.009, 0), (.078, -.007, 1), (.078, .007, 1), (.072, .009, 0), (.030, .008, 0))]; return rejilla(np.array(G), C('#141517', 15, .7), cv=True, tope=40).junta(tubo([(-.02, 0, 0), (.02, 0, 0)], .012, ACE, 14))
KT_ = [(-.128 + i * .0427, z) for z in (-.030, .036) for i in range(7)]   # perillas del techo: dos hileras de siete
def alto_():                                              # tablero de luces del techo, cara hacia abajo
    G = []
    for d, y in ((0, .012), (0, -.004), (.004, -.0115), (.011, -.0145)): L = desfasa(rect(-.165, -.090, .165, .090, .022, 7), d); G.append(np.c_[L[:, 0], np.full(len(L), y), L[:, 1]])
    m = rejilla(np.array(G), I_.GRA, cv=True, tope=45); ab = np.array([[1, 0, 0], [0, 0, -1], [0, 1, 0.]])
    m.junta(plancha(rect(-.153, -.078, .153, .078, .012, 6), [], LAK2, .0145, .002, .001).mueve(ab))
    for i, (x, z) in enumerate(KT_): m.junta(perilla(0, 0, .0098 if i != 3 else .0125, .0125, 0, k=26, moleta=13).junta(raya(0, 0, .0098, .0125, 0, 35 - (i * 47) % 90)).mueve(ab, (x, -.0145, z)))
    for x in (-.144, .144):
        for z in (-.069, .069): m.junta(vis(0, 0, 0, .0030, int(x * 900) % 80).mueve(ab, (x, -.0145, z)))
    return m
def cabina_k():
    """viseras, cinturones, costados con consola y tiradores: en el marco del avión"""
    m = Malla(); NIL = C('#b8a88e', 18, .72); y = lambda h: h - H0; z = lambda s: s - S0
    for s in (-1, 1):
        w = Q.sec(3.0, .05)[0].max(); m.junta(caja((s * (w - .055), y(1.62), z(2.93)), (.10, .20, .86), NIL, .025), caja((s * (w - .055), y(1.725), z(2.95)), (.085, .012, .55), C('#c39a68', 17, .60), .005))
        cin = C('#4a4c50', 16, .95); xs = s * .30; m.junta(cinto([(xs + s * .13, y(2.38), z(3.50)), (xs + s * .12, y(2.13), z(3.36)), (xs + s * .07, y(1.92), z(3.185)), (xs - s * .02, y(1.66), z(3.115)), (xs - s * .11, y(1.505), z(3.03))], .046, cin, (0, .2, -1)), caja((xs + s * .13, y(2.385), z(3.505)), (.074, .046, .030), C('#2b2d30', 18, .9), .007))
    return m
if __name__ == '__main__':
    t0 = time.time(); RUTA = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'vuela', 'modelo', 'ktab.bin'); RAY = int(os.environ.get('RAYOS', 48)); ty = lambda m, *t: Malla().junta(m).mueve(t=t); mv = lambda f: f()
    tab = Malla().junta(lamina(), subpaneles(), guia_(), pedestal_k()); cap = capelo_k(); vo = volante_k(); FOZ = plancha(rect(-.70, -.95, .70, .14, .01), [], OSC, -.13); vols = [ty(volante_k(), s * .325, -.0745, .175) for s in (-1, 1)]
    s = sombra([tab, cap], [tab, cap, FOZ] + vols, RAY, .30, .0006, .06); P = {'tab': (tab, s[0]), 'cap': (cap, s[1]), 'foz': (FOZ, None)}
    for n, m in dict(vol=vo, pod=poder(), pas=paso_(), cor=corte(), tre=tren_palanca(), fla=flapis(), roc=roca(PER2), roj=roca(ROJ, .0142), com=rueda_k(), ped=pedal(), cps=compas(), alt=alto_(), man=mano(), bra=brazo(), pir=piernas()).items(): P[n] = (m, sombra([m], [m], RAY, .06, .0006, .15)[0])
    P['vsb'], P['vsm'] = [(q, None) for q in I_.visera()]; cab = cabina_k(); P['cab'] = (cab, sombra([cab], [cab], RAY, .08, .0008, .25)[0]); c = exporta(RUTA, P); b = open(RUTA, 'rb').read(); print({k: d['c'] // 3 for k, d in c['piezas'].items()}, 'tri', sum(d['c'] for d in c['piezas'].values()) // 3, len(b), 'gz', len(gzip.compress(b)), round(time.time() - t0, 1), 's', 'ancho', round(anch(.05, 0), 3))
    json.dump({'pz': PZ, 'py': PY, 'inc': INC, 'pv': PV, 'pw': [PW, PH], 'bw': [BW, BH], 'rc': RC, 'rv': RV, 'eqk': EQK, 'swx': SWX, 'sy': SY, 'tx': TX, 'yb': YB, 'ys': YS, 'ped': [YP, .245, .030, .300], 'xp': XP, 'kt': KT_}, open(RUTA.replace('.bin', '.json'), 'w'))
