# Cabina de vuelo del 737 MAX: cuatro pantallas grandes, panel del piloto automático en el capelo, tablero del techo, dos computadoras de
# vuelo y pedestal con gas, aerofrenos, flaps y ruedas de compensador. Marco como en tablero_king.py. -> vuela/modelo/mtab.bin
# El acomodo sigue al avión real pero simplificado: están los interruptores que la app usa y los demás son de bulto.
import types, time, gzip; import max as Q; from max import sec as secM, S0, H0, Sp, Th; import tablero as B; from tablero import *; import tablero_king as TK; from tablero_king import normales, guia_, tren_palanca, rueda_k, LAK, LAK2, vis, perilla, raya, caja; from mano import mano, brazo, piernas; import interior as I_
GM = C('#70767d', 14, .62); GM2 = C('#5c6269', 14, .64); GO = C('#43484e', 14, .62); BIS = C('#7d8288', 14, .5); NE = C('#17181a', 0, .5); PER_ = C('#b9bcbd', 0, .42); TEC = C('#24272b', 0, .5); BLN = C('#e9e7de', 0, .45); AMB = C('#c98a1c', 0, .35); PZ, PY, INC = 2.50 - Q.DC - S0, 3.35 - H0, .10
PW, PH = .2860, .2145; YP_ = .0750; PV = {'pfd': (-.634, YP_), 'mfd': (-.322, YP_), 'pf2': (.634, YP_), 'mf2': (.322, YP_)}; AUX = {'ax1': (-.8135, YP_), 'ax2': (-.1425, YP_), 'ax3': (.1425, YP_), 'ax4': (.8135, YP_)}; AW_, AH_ = .058, .2145
MAR = [(-.7245, .0), (-.2320, .0), (.2320, .0), (.7245, .0)]; BW, BH = .378, .242; RV = {'res': (0., .1480)}; TX = (0., .010); YB, YS = -.0600, -.330

CX_ = [(0, .300, .226, .086), (.478, .300, .226, .086), (.492, .298, .224, .084), (.56, .288, .216, .082), (.70, .268, .204, .076), (.86, .243, .188, .066), (.98, .218, .170, .054), (1.05, .188, .150, .040), (1.085, .150, .132, .022)]
def capelo_m():
    """capelo de una pieza: caja recta al centro para el piloto automático y dos alas que bajan hacia los lados, con su cojín oscuro encima"""
    X = np.r_[np.linspace(0, .478, 9), np.linspace(.492, 1.085, 22)]; X = np.r_[-X[::-1], X[1:]]; I = lambda x, k: float(np.interp(abs(x), [q[0] for q in CX_], [q[k] for q in CX_])); CO = C('#2e3237', 13, .86); FR = C('#666c73', 14, .62); G, H = [], []
    for x in X:
        t, b, z = I(x, 1), I(x, 2), I(x, 3); R = .011; f = [(x, t - R + math.sin(q) * R, z - R + math.cos(q) * R) for q in np.linspace(.15, PI / 2, 6)] + [(x, t + .001, z * .45)]
        for k, zz in ((.35, -.06), (.75, -.12), (1., -.165)):
            Xs, Y, _ = secM(PZ + zz + S0, .03); a = int(np.argmax(Xs)); w = float(np.interp(-(max(t, .05) + PY + H0), -Y, Xs)) - .004; xx = float(np.clip(x * (1 + .10 * k), -w, w)); yt = float(np.interp(abs(xx), Xs[:a + 1], Y[:a + 1])) - H0 - PY; f.append((xx, min(t + (yt - .004 - t) * k, max(t, yt - .004)) if t > .06 else t, zz))
        G.append(f); H.append([(x, t - R + .0016, z - .0004), (x, t - R - .002, z), (x, b + .006, z), (x, b + .0015, z - .0015), (x, b, z - .006), (x, b + .006, .010), (x, b + .010, -.004)])
    m = rejilla(np.array(G), CO, tope=60); k = rejilla(np.array(H), FR, tope=40); m.junta(k if np.concatenate(k.N)[..., 2].mean() > 0 else k.reves())
    for s in (-1, 1):                                      # avisos de precaución, seis luces, reloj y perilla de cada lado
        q = lambda x, dy=0: (s * x, (I(x, 1) + I(x, 2)) / 2 + dy, I(x, 3)); a = -s * math.degrees(math.atan((I(.72, 1) - I(.54, 1)) / .18)) * -1
        for x, c, w in ((.545, ROJ, .030), (.580, AMB, .030)): x0, y0, z0 = q(x); m.junta(caja((x0, y0, z0 + .001), (w, .026, .010), c, .002), caja((x0, y0, z0 - .001), (w + .006, .032, .006), NE, .002))
        x0, y0, z0 = q(.640); m.junta(caja((x0, y0, z0 + .0005), (.064, .034, .008), NE, .002)); [m.junta(caja((x0 + i * .019, y0 + j * .0095, z0 + .004), (.0165, .0076, .004), C('#5b4a1c' if (i + j) % 2 else '#4a3d1c', 0, .35), .0008)) for i in (-1, 0, 1) for j in (-1, 0, 1)]
        for x in (.80, .87): x0, y0, z0 = q(x); m.junta(torno([(.013, -.002), (.013, .003), (.010, .005), (.006, .012), (0, .0125)], (x0, y0, z0), PER_ if x < .85 else NE, 'z', 22))
        for x in (.50, .73, .95): x0, y0, z0 = q(x); m.junta(vis(x0, y0 + .014, z0 + .0002, .0026, int(x * 700) % 90))
    return m
def hueco(m, c, w, h, z, z1, a=NE):
    """bisel entre la cara del marco y el vidrio hundido"""
    q = rect(c[0] - w / 2, c[1] - h / 2, c[0] + w / 2, c[1] + h / 2, .0015, 3); o = desfasa(q, -.0020); n = len(q); m.junta(malla([t for i in range(n) for j in [(i + 1) % n] for t in ([[*o[i], z], [*o[j], z], [*q[j], z1]], [[*o[i], z], [*q[j], z1], [*q[i], z1]])], a, 20)); return o
def marco_m(cx, L):
    z = .0100; m = Malla(); R = rect(cx - BW / 2, YP_ - BH / 2, cx + BW / 2, YP_ + BH / 2, .012, 6); H = [hueco(m, c, w, h, z, z - .0034) for c, w, h in L]; m.junta(plancha(R, H, BIS, z, .0016, .0028))
    for A, b in ((-1, -1), (1, -1), (-1, 1), (1, 1)): m.junta(vis(cx + A * (BW / 2 - .0070), YP_ + b * (BH / 2 - .0070), z, .0024, 30 + A * 20))
    return m
def lamina():
    w = 1.108; P = np.array([(-w, YB), (-w, .118), (-.985, .172), (-.62, .2135), (.62, .2135), (.985, .172), (w, .118), (w, YB)]); m = Malla(); H = [rect(c - BW / 2 + .006, YP_ - BH / 2 + .006, c + BW / 2 - .006, YP_ + BH / 2 - .006, .004) for c, _ in MAR] + [rect(-.0290, .148 - .0300, .0290, .148 + .0300, .002), rect(TX[0] - .008, -.045, TX[0] + .008, .062, .003)]; m.junta(plancha(P, H, GM))
    for (c, _), a, b in zip(MAR, ('ax1', 'mfd', 'ax3', 'pf2'), ('pfd', 'ax2', 'mf2', 'ax4')): m.junta(marco_m(c, [((PV | AUX)[k], *((PW, PH) if k in PV else (AW_, AH_))) for k in (a, b)]))
    x, y = RV['res']; L = rect(x - .0345, y - .0345, x + .0345, y + .0345, .004, 5); m.junta(plancha(L, [rect(x - .0275, y - .0282, x + .0275, y + .0282, .0015, 3)], NE, .0050, .0050, .0016))
    for i in range(3): m.junta(torno([(.0062, 0), (.0062, .006), (.0045, .008), (0, .0085)], (-.0225 + i * .0225, .0900, 0), C('#0f3a1c', 0, .2), 'z', 18, 40))
    for s in (-1, 1):                                      # reloj, rejillas y anunciadores de las orillas
        m.junta(plancha(rect(s * .985 - .052, .050, s * .985 + .052, .150, .006), [], GM2, .006, .006, .0015), torno([(.044, .006), (.044, .011), (.040, .013), (.037, .009), (0, .009)], (s * .985, .100, 0), NE, 'z', 34, 40), perilla(s * .985 - .036, .060, .0060, .008, .006, k=20, moleta=10), perilla(s * .985 + .036, .060, .0060, .008, .006, k=20, moleta=10))
        for k in range(6): m.junta(caja((s * .985, .030 - k * .011, .006), (.104, .0045, .010), NE, .001))
        for k in range(3): m.junta(caja((s * .780, .2045, .003), (.034, .010, .006), AMB if k == 0 else NE, .0015)) if k == 0 else None
    for s in (-1, 1):
        for i, a in enumerate((AMB, NE, C('#7a2018', 0, .3), NE, C('#1f5a33', 0, .3))): m.junta(caja((s * (.215 + i * .036), .2045, .003), (.032, .010, .006), a, .001))
    for x in (-1.04, -.926, .926, 1.04): m.junta(vis(x, .150 if abs(x) > 1 else .172, 0, .0032, int(abs(x) * 700) % 90), vis(x, -.045, 0, .0032, int(abs(x) * 300) % 90))
    return m
FM = (-.112, .112); FY = -.1700
def subpaneles():
    m = Malla()
    for s in (-1, 1):                                      # de cada lado: mapa de luces y perillas; al centro, las computadoras de vuelo
        L = redondea([(s * .245, YS), (s * .98, YS + .05), (s * 1.108, YB - .001), (s * .245, YB - .001)], [.004, .03, .003, .003], 5); L = L if s > 0 else L[::-1]; m.junta(plancha(L, [], GM2, .012, .014))
        for i in range(4): x = s * (.30 + i * .052); m.junta(perilla(x, -.098, .0105, .014, .012, k=26, moleta=13).junta(raya(x, -.098, .0105, .014, .012, 30 - i * 25)))
        for i in range(3): m.junta(caja((s * (.56 + i * .05), -.098, .016), (.030, .016, .010), NE if i else AMB, .0015))
        m.junta(caja((s * .70, -.175, .014), (.40, .0025, .004), OSC, .0005), torno([(.032, .012), (.032, .020), (.028, .024), (.022, .016), (0, .016)], (s * .88, -.115, 0), PLA, 'z', 32))
        for x in (.27, .50, .74, .95): m.junta(vis(s * x, -.072, .012, .0032, int(x * 7000) % 90), vis(s * x, -.285, .012, .0032, int(x * 3000) % 90))
    m.junta(plancha(rect(-.243, YS, .243, YB - .001, .003), [], GM2, .010, .012))
    for c in FM:                                           # computadoras de vuelo: pantalla, teclas de renglón, letras y números
        m.junta(plancha(rect(c - .0760, FY - .1010, c + .0760, FY + .1010, .005), [rect(c - .0470, FY + .0170, c + .0470, FY + .0880, .0015)], C('#4a4f55', 14, .6), .0190, .009, .0018)); q = [[c - .047, FY + .017], [c + .047, FY + .017], [c + .047, FY + .088], [c - .047, FY + .088]]; q = [[*p, .0145] for p in q]; m.junta(malla([[q[0], q[1], q[2]], [q[0], q[2], q[3]]], VEN))
        for s in (-1, 1):
            for k in range(6): m.junta(caja((c + s * .0570, FY + .0800 - k * .0110, .0200), (.0095, .0060, .0040), NE, .0010))
        for j in range(3):
            for i in range(5): m.junta(caja((c - .0500 + i * .0168, FY + .0040 - j * .0125, .0202), (.0140, .0098, .0040), NE, .0010))
        for j in range(5):
            for i in range(5): m.junta(caja((c - .0060 + i * .0140, FY - .0350 - j * .0125, .0202), (.0110, .0098, .0040), NE, .0010))
        for j in range(4):
            for i in range(3): m.junta(torno([(.0056, .0185), (.0056, .0215), (.0048, .0225), (0, .0225)], (c - .0560 + i * .0145, FY - .0400 - j * .0125, 0), NE, 'z', 14))
    return m
YM = .2620; MX = {'crs': -.248, 'spd': -.150, 'hdg': -.030, 'alt': .082, 'vsi': .172}
def guia_m():                                              # panel del piloto automático y, a cada lado, el que maneja las pantallas
    z = .0880; m = plancha(rect(-.283, YM - .0345, .283, YM + .0345, .003), [rect(x - .0225, YM + .0110, x + .0225, YM + .0270, .001) for x in MX.values()], GM, z, .003, .001)
    for k, x in MX.items():
        a = [[x + i * .0225, YM + j, z - .0025] for i, j in ((-1, .0110), (1, .0110), (1, .0270), (-1, .0270))]; m.junta(malla([[a[0], a[1], a[2]], [a[0], a[2], a[3]]], VEN)); y = YM - .0065
        if k != 'vsi': m.junta(perilla(x, y, .0098, .0165, z, a=PER_, k=30, moleta=16), torno([(.0125, z), (.0125, z + .002), (.0105, z + .0028)], (x, y, 0), GO, 'z', 30))
        else:                                              # la rueda de subir y bajar, de canto
            t = np.arange(64) / 64 * 2 * PI; e = 1 - .05 * (np.cos(t * 16) > .1); m.junta(rejilla(np.array([np.c_[np.full(64, x + w), y + .0145 * e * h * np.sin(t), z + .0145 * e * h * np.cos(t)] for w, h in ((-.0050, .2), (-.0050, .92), (-.0035, 1), (.0035, 1), (.0050, .92), (.0050, .2))]), PER_, cv=True, tope=35), plancha(rect(x - .0075, y - .0175, x + .0075, y + .0175, .002), [], NE, z + .0004, .0002, .0002))
    BO = [(-.206, -.022), (-.186, -.022), (-.100, .012), (-.100, -.022), (-.078, -.022), (.022, .012), (.022, -.005), (.022, -.022), (.128, -.022), (.070, -.0275), (.094, -.0275), (.222, .014), (.246, .014), (.222, -.006), (.246, -.006)]
    for x, y in BO: m.junta(caja((x, YM + y, z + .0015), (.0165, .0135, .0050), TEC, .0012), caja((x, YM + y - .0042, z + .0024), (.0105, .0016, .0045), C('#3f8f57', 0, .3), .0004))
    m.junta(caja((.234, YM - .0255, z + .002), (.044, .0095, .005), C('#c7cacb', 0, .4), .0015), caja((-.222, YM + .008, z + .004), (.0040, .013, .010), ACE, .001)); [m.junta(vis(x, YM + y, z, .0026, int(abs(x * y) * 9e5) % 90)) for x in (-.277, .277) for y in (-.029, .029)]
    for s in (-1, 1):
        c = s * .380; m.junta(plancha(rect(c - .090, YM - .0345, c + .090, YM + .0345, .003), [], GM2, z - .001, .003, .001))
        for dx, dy, a, b in ((-.062, .017, .0105, .0062), (.062, .017, .0105, .0062), (-.036, -.004, .0098, .0058), (.036, -.004, .0098, .0058)): m.junta(perilla(c + dx, YM + dy, a, .010, z - .001, a=PER_, k=28, moleta=14, r2=b, h2=.008))
        for dx, dy in ((-.028, .020), (.028, .020)): m.junta(caja((c + dx, YM + dy, z + .001), (.012, .010, .004), TEC, .001))
        for dx in (-.066, .066): m.junta(torno([(.0062, z - .001), (.0062, z + .002), (.0035, z + .003), (.0024, z + .012), (0, z + .0125)], (c + dx, YM - .010, 0), ACE, 'z', 16))
        for i in range(7): m.junta(caja((c - .066 + i * .022, YM - .0265, z + .001), (.0185, .0090, .0045), TEC, .001))
        for dx in (-.084, .084): m.junta(*[vis(c + dx, YM + y, z - .001, .0024, int(abs(dx + y) * 9e4) % 90) for y in (-.029, .029)])
    return m
XP, YP = .2050, -.345; PEDY = lambda u: (YP - .180 * u, .040 + .330 * u)   # cara del cuadrante de gas; luego sigue la consola plana de radios
def _en(u, n=0): y, z = PEDY(u); a = math.atan2(.330, .180); return y + math.sin(a) * n, z + math.cos(a) * n
def pedestal_m():
    m = Malla(); A = [(YP + .004, .012)] + [PEDY(u) for u in np.linspace(0, 1, 7)] + [(YP - .195, .42), (YP - .205, 1.02), (YP - .225, 1.05), (YP - .42, 1.05)]; G = [[(-XP, y, z), (-XP * .5, y, z), (0, y, z), (XP * .5, y, z), (XP, y, z)] for y, z in A]
    T = [[G[i][j], G[i + 1][j], G[i + 1][j + 1]] for i in range(len(G) - 1) for j in range(4)] + [[G[i][j], G[i + 1][j + 1], G[i][j + 1]] for i in range(len(G) - 1) for j in range(4)]; m.junta(malla(T, GM2, 30)); n = m.N[-1]; m.N[-1] = np.where((n[..., 1:2] + n[..., 2:3] < 0), -n, n)
    for s in (-1, 1): F = np.array([[s * XP, y, z] for y, z in A]); B0 = F.copy(); B0[:, 1] = -.725; q = malla([t for i in range(len(F) - 1) for t in ([F[i], F[i + 1], B0[i + 1]], [F[i], B0[i + 1], B0[i]])], GM2, 30); q.N[0][:] = [s, 0, 0]; m.junta(q)
    for x, a, b in ((-.030, .10, .56), (.030, .10, .56), (-.112, .10, .62), (.112, .08, .66), (-.030, .66, .84), (.030, .66, .84)):
        p0, p1 = PEDY(a), PEDY(b); q = np.array([[x - .005, *p0], [x + .005, *p0], [x + .005, *p1], [x - .005, *p1]]) + np.array([0, .0015, .0008]); m.junta(malla([[q[2], q[1], q[0]], [q[3], q[2], q[0]]], OSC))
    y0 = YP - .2010; za = lambda x, z, w, l, a, h=.006: caja((x, y0 - .010 * (z - .42) / .6 + .004, z), (w, h, l), a, .0015)
    m.junta(caja((0, y0 + .004, .468), (.392, .010, .084), GO, .003))
    for i, x in enumerate((-.120, 0, .120)): yy = y0 + .009; m.junta(torno([(.017, 0), (.017, .004), (.009, .006), (.0075, .026), (0, .026)], (x, yy, .462), NE, 'y', 22), caja((x, yy + .032, .462), (.070, .013, .021), C('#b3231a', 0, .34), .005), caja((x, yy + .0395, .462), (.040, .0008, .006), BLN, .0002))
    for x in (-.176, -.060, .060, .176): m.junta(torno([(.0065, 0), (.0065, .005), (.0030, .006), (.0026, .015), (0, .0155)], (x, y0 + .009, .492), ACE, 'y', 14))
    for z, l in ((.560, .085), (.655, .085), (.750, .085), (.845, .085), (.945, .095)):   # equipos de radio acostados
        for s in (-1, 1): m.junta(za(s * .102, z, .196, l - .006, GM))
        yy = y0 - .010 * (z - .42) / .6 + .007; ab = np.array([[1, 0, 0], [0, 0, 1], [0, -1, 0.]])
        for s in (-1, 1): m.junta(perilla(0, 0, .0125, .015, 0, k=26, moleta=13, r2=.0075, h2=.009).mueve(ab, (s * .165, yy, z + .012)), perilla(0, 0, .0095, .013, 0, k=24, moleta=12).mueve(ab, (s * .040, yy, z + .012)), caja((s * .102, yy + .0004, z - .012), (.080, .002, .018), VEN, .0008), *[caja((s * (.078 + i * .024), yy + .002, z + .016), (.016, .005, .011), NE, .001) for i in range(3)])
    return m
def potencia():                                           # las dos palancas de gas, claras y anchas, con la reversa enfrente y su botón
    m = Malla(); GR = C('#c9ccce', 0, .36)
    for s in (-1, 1):
        x = s * .0315; m.junta(caja((x, .055, 0), (.0100, .130, .024), GR, .003), barrido(curva([(x, .100, 0), (x, .125, .002), (x, .146, .004)], 5), .044, .030, GR, q=3.6, k=24), barrido(curva([(x - .029, .156, .004), (x - .012, .159, .004), (x + .012, .159, .004), (x + .029, .156, .004)], 5), .034, .040, GR, q=2.7, k=26))
        m.junta(tubo(curva([(x, .092, -.018), (x, .118, -.046), (x, .152, -.054)], 7), .0062, GR, 12), barrido(curva([(x - .021, .160, -.055), (x, .162, -.055), (x + .021, .160, -.055)], 4), .015, .017, C('#3c4045', 0, .42), q=2.6, k=18), torno([(0, s * .0315), (.0075, s * .0315), (.0085, s * .029)], (x, .156, .004), ROJ if s < 0 else NE, 'x', 16))
    return m
def aerof():                                               # aerofrenos: vara y perilla redonda
    return caja((0, .058, 0), (.0070, .140, .016), PER_, .002).junta(torno([(0, -.020), (.010, -.020), (.0165, -.014), (.0180, 0), (.0165, .014), (.010, .020), (0, .020)], (0, .134, 0), C('#26292d', 0, .4), 'x', 26, 45))
def cortes():                                              # paso de combustible de cada motor
    m = Malla()
    for x in (-.030, .030): m.junta(caja((x, .024, 0), (.0070, .056, .010), ACE, .001), caja((x, .060, 0), (.024, .022, .018), C('#d8d5ca', 0, .4), .005))
    return m
def flaps_():                                              # la perilla tiene forma de flap
    P = [(0, .0135), (.010, .0110), (.024, .0040), (.028, 0), (.022, -.0050), (-.004, -.0100), (-.016, -.0070), (-.019, 0), (-.014, .0090)]; L = np.array(P); G = [np.c_[np.full(len(L), x), .128 + L[:, 1] * k, L[:, 0] * k] for x, k in ((-.024, .82), (-.021, 1), (.021, 1), (.024, .82))]; return caja((0, .056, 0), (.0070, .136, .014), PER_, .002).junta(rejilla(np.array(G), C('#d5d7d8', 0, .4), cv=True, tope=38, tapa0=True, tapa1=True))
def ruedas():
    m = Malla(); k = 60; t = np.arange(k * 2) / (k * 2) * 2 * PI; e = 1 - .012 * (np.cos(t * 30) > 0)
    for s in (-1, 1):
        G = [np.c_[np.full(k * 2, x + s * .222), r * (e if b else 1) * np.sin(t), r * (e if b else 1) * np.cos(t)] for r, x, b in ((.050, -.010, 0), (.116, -.014, 0), (.128, -.011, 1), (.128, .011, 1), (.116, .014, 0), (.050, .010, 0))]; m.junta(rejilla(np.array(G), C('#1b1d20', 15, .62), cv=True, tope=40), torno([(.085, 0), (.080, .003), (.030, .004), (0, .004)], (s * .222, 0, 0), C('#3b3f45', 0, .5), 'x', 40), tubo([(s * .19, 0, 0), (s * .234, 0, 0)], .016, ACE, 14), caja((s * .2345, .085, 0), (.002, .040, .012), BLN, .0004), caja((s * .2375, -.070, .0), (.010, .022, .022), NE, .004))
    return m
# ---- tablero del techo, dibujado de frente (x derecha, y hacia atrás, z hacia el piloto)
OW, OL = .720, .800; SWX = {'bat': (-.070, -.130), 'ge1': (-.105, -.250), 'ge2': (-.035, -.250), 'avi': (-.070, .010), 'ar1': (.060, -.330), 'ar2': (.150, -.330), 'pit': (.105, -.130), 'ate': (-.300, -.352), 'rod': (-.235, -.352), 'nav': (.235, -.352), 'est': (.280, -.352), 'far': (.325, -.352)}
REL_ = ((-.325, .125, .024), (-.235, .125, .024), (.255, .010, .027), (.322, .010, .027), (.285, .125, .024), (-.100, .125, .022))   # relojes redondos: x, y, radio
COLS = [(-.355, -.205), (-.200, -.005), (.000, .205), (.210, .355)]
def techo_():
    m = plancha(rect(-OW / 2, -OL / 2, OW / 2, OL / 2, .020, 6), [], GM2, .004, .030, .004); rng = np.random.default_rng(7); usa_ = list(SWX.values()); libre = lambda x, y, d: all(abs(x - a) > d or abs(y - b) > d for a, b in usa_) and all(abs(x - a) > q + .013 or abs(y - b) > q + .013 for a, b, q in REL_)
    F = [-.392, -.305, -.185, -.065, .070, .190, .300, .392]
    for a, b in COLS:
        for y0, y1 in zip(F[:-1], F[1:]):
            m.junta(plancha(rect(a + .003, y0 + .003, b - .003, y1 - .003, .004), [], GM, .0095, .006, .0014)); [m.junta(vis(x, y, .0095, .0028, int((x + y) * 9000) % 90)) for x in (a + .011, b - .011) for y in (y0 + .011, y1 - .011)]
            nx = int((b - a - .03) / .034); ti = rng.integers(0, 4)
            for i in range(nx):
                x = a + .015 + (i + .5) * (b - a - .03) / nx; y = (y0 + y1) / 2 - .012
                if not libre(x, y, .036): continue
                if ti == 0 or ti == 1: m.junta(torno([(.0085, .0095), (.0085, .0125), (.0060, .0140), (.0050, .0140)], (x, y, 0), ACE, 'z', 16), torno([(.0030, .013), (.0042, .031), (.0030, .034), (0, .0345)], (0, 0, 0), ACE, 'z', 12).mueve(rot((1, 0, 0), 14 if rng.random() > .4 else -14), (x, y, 0)))
                elif ti == 2: m.junta(perilla(x, y, .0115, .014, .0095, k=24, moleta=12).junta(raya(x, y, .0115, .014, .0095, int(rng.integers(0, 140)) - 70)))
                else: m.junta(torno([(.0130, .0095), (.0130, .0125), (.0115, .0130), (.0110, .0110), (0, .0110)], (x, y, 0), NE, 'z', 26))
                if y1 - y0 > .1 and libre(x, y + .036, .030): m.junta(caja((x, y + .036, .0105), (.024, .0125, .005), (NE, NE, AMB, C('#20405e', 0, .3))[int(rng.integers(0, 4))], .001))
    for x, y, q in REL_:
        m.junta(torno([(q, .0095), (q, .0145), (q * .90, .0155), (q * .86, .0125), (0, .0125)], (x, y, 0), NE, 'z', 36))
        for g in range(-130, 131, 26): c_, s_ = math.cos(math.radians(90 - g)), math.sin(math.radians(90 - g)); m.junta(caja((0, 0, 0), (q * .16, .0009, .0003), BLN, .0001).mueve(rot((0, 0, 1), 90 - g), (x + c_ * q * .72, y + s_ * q * .72, .0129)))
        g = (x * 900) % 180 - 60; m.junta(caja((q * .28, 0, 0), (q * .66, .0015, .0004), BLN, .0001).mueve(rot((0, 0, 1), 90 - g), (x, y, .0133)))
    for x, y in usa_: m.junta(torno([(.0110, .0095), (.0110, .0130), (.0080, .0150), (.0060, .0150)], (x, y, 0), ACE, 'z', 18), plancha(rect(x - .0175, y - .0235, x + .0175, y + .0330, .003), [], C('#4a4f55', 14, .6), .0104, .001, .0006))
    return m
def bastidor():                                            # caja de atrás del tablero del techo
    return caja((0, 0, -.045), (OW + .012, OL + .012, .085), C('#9aa0a4', 18, .85), .012)
def palito(): return torno([(.0042, .010), (.0060, .034), (.0045, .038), (0, .0385)], (0, 0, 0), ACE, 'z', 14)   # interruptor que gira en x
def columna_(): return tubo(curva([(0, -.026, -.050), (0, -.055, -.075), (0, -.12, -.085), (0, -.35, -.080), (0, -.62, -.075)], 7), .036, C('#7a8087', 14, .55), 26).junta(torno([(.042, .012), (.044, .004), (.044, -.030), (.040, -.036)], (0, -.115, -.085), C('#33373c', 0, .5), 'y', 28), torno([(.044, 0), (.080, -.02), (.092, -.06), (.095, -.10)], (0, -.56, -.076), C('#1d1e20', 13, .85), 'y', 26))
def volante_m():
    """volante de cuernos altos, con su placa para la lista al centro; la columna sube desde el piso"""
    m = Malla(); NG = C('#25282c', 15, .62); CA = C('#33373c', 0, .5); m.junta(barrido(curva([(-.062, -.034, .004), (-.03, -.030, .006), (0, -.028, .007), (.03, -.030, .006), (.062, -.034, .004)], 5), .062, .050, CA, q=4, k=30), torno([(.046, -.060), (.046, -.012), (.040, .004), (.026, .010), (0, .010)], (0, -.026, 0), CA, 'z', 32))
    for s in (-1, 1):
        R = curva([(s * .055, -.034, .004), (s * .090, -.040, .003), (s * .118, -.034, .003), (s * .136, -.012, .005), (s * .1415, .020, .009), (s * .1405, .055, .013), (s * .1350, .090, .016), (s * .1260, .118, .018)], 7); n = len(R); f = np.linspace(0, 1, n); w = np.interp(f, [0, .2, .42, .55, .80, .93, 1], [.046, .032, .029, .033, .034, .036, .026]); h = np.interp(f, [0, .2, .42, .55, .80, .93, 1], [.044, .032, .030, .038, .040, .042, .030]); m.junta(barrido(R, w, h, NG, q=3.2, k=26))
        m.junta(barrido(curva([(s * .112, .117, .020), (s * .126, .121, .021), (s * .141, .116, .020)], 5), .030, .040, CA, q=3.4, k=22), caja((s * .126, .119, .0430), (.020, .014, .006), PER2, .002), caja((s * .1395, .066, .0345), (.012, .024, .005), PER2, .002), torno([(.0050, 0), (.0050, .005), (.0040, .006), (0, .006)], (s * .1185, .101, .036), ROJ if s < 0 else PER2, 'z', 16))
    m.junta(caja((0, .046, .008), (.118, .150, .012), C('#2d3034', 0, .55), .005), caja((0, .046, .0152), (.104, .136, .003), C('#d3d5d3', 0, .7), .0012), caja((0, .1165, .018), (.040, .010, .010), ACE, .002))
    y = .102
    for g, k in ((0, 4), (1, 5), (2, 3)):                  # renglones de la lista impresa
        m.junta(caja((-.018, y, .0169), (.052, .0040, .0006), C('#2a3f63', 0, .6), .0001)); y -= .0085
        for i in range(k): m.junta(caja((-.030 + .004 * (i % 2), y, .0169), (.028 + .008 * ((i + g) % 3), .0020, .0006), C('#3a3d42', 0, .7), .0001), caja((.034, y, .0169), (.018 + .004 * (i % 2), .0020, .0006), C('#3a3d42', 0, .7), .0001)); y -= .0068
        y -= .004
    return m
def tableta():                                            # 26 x 19 cm, en su brazo; la cara mira a +z
    m = plancha(rect(-.140, -.100, .140, .100, .010, 6), [rect(-.124, -.084, .124, .084, .002)], C('#2a2d31', 0, .45), .008, .018, .003); q = [[-.124, -.084, .0045], [.124, -.084, .0045], [.124, .084, .0045], [-.124, .084, .0045]]; m.junta(malla([[q[0], q[1], q[2]], [q[0], q[2], q[3]]], VEN), caja((0, 0, -.012), (.250, .170, .012), C('#1d1f22', 0, .6), .006), tubo([(0, -.02, -.014), (0, -.10, -.060), (0, -.20, -.070)], .012, GO, 14), torno([(.026, 0), (.026, .02), (.018, .03)], (0, -.215, -.070), GO, 'y', 20))
    return m
def cabina_m():
    """cinturones de los dos pilotos, en el marco del avión"""
    m = Malla(); y = lambda h: h - H0; z = lambda s: s - S0 - Q.DC; cin = C('#3b4148', 16, .95)
    for s in (-1, 1):
        xs = s * .53
        for d in (-1, 1): m.junta(cinto([(xs + d * .075, y(3.70), z(3.690)), (xs + d * .085, y(3.60), z(3.600)), (xs + d * .080, y(3.42), z(3.565)), (xs + d * .045, y(3.24), z(3.545)), (xs + d * .012, y(3.10), z(3.500))], .044, cin, (0, .2, -1)))
        m.junta(torno([(0, -.012), (.030, -.012), (.034, -.006), (.034, .006), (0, .006)], (xs, y(3.085), z(3.485)), ACE, 'z', 26))
    return m
if __name__ == '__main__':
    t0 = time.time(); RUTA = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'vuela', 'modelo', 'mtab.bin'); RAY = int(os.environ.get('RAYOS', 48)); ty = lambda m, *t: Malla().junta(m).mueve(t=t)
    tab = Malla().junta(lamina(), subpaneles(), guia_m(), pedestal_m()); cap = capelo_m(); FOZ = plancha(rect(-1.42, -.74, 1.42, .16, .01), [], OSC, -.14); vols = [ty(volante_m(), s * .53, .02, .31) for s in (-1, 1)]
    s = sombra([tab, cap], [tab, cap, FOZ] + vols, RAY, .30, .0006, .06); P = {'tab': (tab, s[0]), 'cap': (cap, s[1]), 'foz': (FOZ, None)}
    for n, m in dict(vol=volante_m(), pod=potencia(), pas=aerof(), cor=cortes(), tre=tren_palanca(), fla=flaps_(), pat=palito(), com=ruedas(), ped=pedal(), cps=compas(), alt=techo_(), bas=bastidor(), col=columna_(), efb=tableta(), man=mano(), bra=brazo(), pir=piernas(z0=.80)).items(): P[n] = (m, sombra([m], [m], RAY, .06, .0006, .15)[0])
    P['vsb'], P['vsm'] = [(q, None) for q in I_.visera()]; cab = cabina_m(); P['cab'] = (cab, sombra([cab], [cab], RAY, .08, .0008, .25)[0]); c = exporta(RUTA, P); b = open(RUTA, 'rb').read(); print({k: d['c'] // 3 for k, d in c['piezas'].items()}, 'tri', sum(d['c'] for d in c['piezas'].values()) // 3, 'gz', len(gzip.compress(b)), round(time.time() - t0, 1), 's')
    json.dump({'pz': PZ, 'py': PY, 'inc': INC, 'pv': PV, 'aux': AUX, 'pw': [PW, PH], 'aw': [AW_, AH_], 'rv': RV, 'swx': SWX, 'tx': TX, 'yb': YB, 'ys': YS, 'ped': [YP, .180, .040, .330], 'fm': FM, 'fy': FY, 'ym': YM, 'mx': MX}, open(RUTA.replace('.bin', '.json'), 'w'))
