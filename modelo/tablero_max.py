# Cabina de vuelo del 737 MAX: cuatro pantallas grandes, panel del piloto automático en el capelo, tablero del techo, dos computadoras de
# vuelo y pedestal con gas, aerofrenos, flaps y ruedas de compensador. Marco como en tablero_king.py. -> vuela/modelo/mtab.bin
# El acomodo sigue al avión real pero simplificado: están los interruptores que la app usa y los demás son de bulto.
import types, time, gzip; import max as Q; from max import sec as secM, S0, H0, Sp, Th; import tablero as B; from tablero import *; import tablero_king as TK; from tablero_king import normales, guia_, tren_palanca, rueda_k, LAK, LAK2, vis, perilla, raya, caja; from mano import mano, brazo, piernas; import interior as I_
GM = C('#6f6f69', 14, .66); GM2 = C('#5f605c', 14, .68); NE = C('#17181a', 0, .5); BLN = C('#e9e7de', 0, .45); AMB = C('#c98a1c', 0, .35); PZ, PY, INC = 2.50 - S0, 3.42 - H0, .10
PW, PH = .2860, .2145; YP_ = .0750; PV = {'pfd': (-.598, YP_), 'mfd': (-.286, YP_), 'pf2': (.598, YP_), 'mf2': (.286, YP_)}; AUX = {'ax1': (-.7775, YP_), 'ax2': (-.1065, YP_), 'ax3': (.1065, YP_), 'ax4': (.7775, YP_)}; AW_, AH_ = .058, .2145
MAR = [(-.6885, .0), (-.1960, .0), (.1960, .0), (.6885, .0)]; BW, BH = .378, .242; RV = {'res': (0., .1480)}; TX = (0., .010); YB, YS = -.0600, -.330
def ruta():
    pts = [(-1.125, -.12), (-1.120, 0), (-1.105, .10), (-1.060, .195), (-.965, .255), (-.80, .285), (-.60, .298), (-.35, .306), (0, .309)]; I = curva([(x, y, 0) for x, y in pts], 7)[:, :2]; D = I[:-1][::-1] * [-1, 1]; return np.concatenate([I, D])
def capelo_m():
    L = ruta(); N = normales(L); n = len(L); G = []; R = .016; ZB = .085
    for i in range(n):
        s = [(-.012, -.002), (-.012, .040), (-.0115, .070)] + [(-math.cos(q) * R + .001, ZB + math.sin(q) * R) for q in np.linspace(-.35, PI * .5, 7)] + [(math.sin(q) * R + .001, ZB + math.cos(q) * R) for q in np.linspace(.25, PI / 2, 5)] + [(.0175, .04), (.019, 0)]; f = [(L[i][0] + N[i][0] * d, L[i][1] + N[i][1] * d, z) for d, z in s]; x, y, _ = f[-1]
        for k, z in ((.35, -.06), (.75, -.12), (1., -.165)):
            X, Y, _ = secM(PZ + z + S0, .03); a = int(np.argmax(X)); w = float(np.interp(-(max(y, .05) + PY + H0), -Y, X)) - .004; xx = float(np.clip(x * (1 + .10 * k), -w, w)); yt = float(np.interp(abs(xx), X[:a + 1], Y[:a + 1])) - H0 - PY; f.append((xx, min(y + (yt - .004 - y) * k, max(y, yt - .004)) if y > .06 else y, z))
        G.append(f)
    m = rejilla(np.array(G), C('#2b2d30', 13, .88), tope=60); P = np.array([[*(L[i] + N[i] * .0178), .030] for i in range(n)]); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; cu = Malla(); hilo = C('#6d6f70', 0, .8)
    for a in np.arange(.08, s[-1] - .08, .0085):
        A, E = [np.array([np.interp(q, s, P[:, j]) for j in range(3)]) for q in (a, a + .0052)]; k = min(int(np.searchsorted(s, a)), n - 1); u = np.array([*N[k], 0]) * .0008; w = np.array([0, 0, .0006]); A, E = A + u, E + u; cu.junta(malla([[A - w, E - w, E + w], [A - w, E + w, A + w]], hilo))
    return m.junta(cu)
def hueco(m, c, w, h, z, z1, a=NE):
    """bisel entre la cara del marco y el vidrio hundido"""
    q = rect(c[0] - w / 2, c[1] - h / 2, c[0] + w / 2, c[1] + h / 2, .0015, 3); o = desfasa(q, -.0020); n = len(q); m.junta(malla([t for i in range(n) for j in [(i + 1) % n] for t in ([[*o[i], z], [*o[j], z], [*q[j], z1]], [[*o[i], z], [*q[j], z1], [*q[i], z1]])], a, 20)); return o
def marco_m(cx, L):
    z = .0100; m = Malla(); R = rect(cx - BW / 2, YP_ - BH / 2, cx + BW / 2, YP_ + BH / 2, .012, 6); H = [hueco(m, c, w, h, z, z - .0034) for c, w, h in L]; m.junta(plancha(R, H, C('#1b1c1f', 0, .45), z, .0016, .0028))
    for A, b in ((-1, -1), (1, -1), (-1, 1), (1, 1)): m.junta(vis(cx + A * (BW / 2 - .0070), YP_ + b * (BH / 2 - .0070), z, .0024, 30 + A * 20))
    return m
def lamina():
    L = ruta(); L = L + normales(L) * -.0115; T = L[L[:, 1] > YB]; w = 1.108; P = np.array([tuple(p) for p in T] + [(w, YB), (-w, YB)]); m = Malla(); H = [rect(c - BW / 2 + .006, YP_ - BH / 2 + .006, c + BW / 2 - .006, YP_ + BH / 2 - .006, .004) for c, _ in MAR] + [rect(-.0290, .148 - .0300, .0290, .148 + .0300, .002), rect(TX[0] - .008, -.045, TX[0] + .008, .062, .003)]; m.junta(plancha(P, H, GM))
    for (c, _), a, b in zip(MAR, ('ax1', 'mfd', 'ax3', 'pf2'), ('pfd', 'ax2', 'mf2', 'ax4')): m.junta(marco_m(c, [((PV | AUX)[k], *((PW, PH) if k in PV else (AW_, AH_))) for k in (a, b)]))
    x, y = RV['res']; L = rect(x - .0345, y - .0345, x + .0345, y + .0345, .004, 5); m.junta(plancha(L, [rect(x - .0275, y - .0282, x + .0275, y + .0282, .0015, 3)], NE, .0050, .0050, .0016))
    for i in range(3): m.junta(torno([(.0062, 0), (.0062, .006), (.0045, .008), (0, .0085)], (-.0225 + i * .0225, .0900, 0), C('#0f3a1c', 0, .2), 'z', 18, 40))
    for s in (-1, 1):                                      # reloj, rejillas y anunciadores de las orillas
        m.junta(plancha(rect(s * .955 - .055, .080, s * .955 + .055, .190, .006), [], GM2, .006, .006, .0015), torno([(.044, .006), (.044, .011), (.040, .013), (.037, .009), (0, .009)], (s * .955, .135, 0), NE, 'z', 34, 40), perilla(s * .955 - .036, .092, .0060, .008, .006, k=20, moleta=10), perilla(s * .955 + .036, .092, .0060, .008, .006, k=20, moleta=10))
        for k in range(6): m.junta(caja((s * .985, .040 - k * .011, .006), (.120, .0045, .010), NE, .001))
        for k in range(3): m.junta(caja((s * (.870 - .0), .245 - k * .022 * 0, .004), (.034, .016, .008), AMB if k == 0 else NE, .0015)) if k == 0 else None
    for x in (-1.04, -.89, .89, 1.04): m.junta(vis(x, .215, 0, .0032, int(abs(x) * 700) % 90), vis(x, -.045, 0, .0032, int(abs(x) * 300) % 90))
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
        m.junta(plancha(rect(c - .0760, FY - .1010, c + .0760, FY + .1010, .005), [rect(c - .0470, FY + .0170, c + .0470, FY + .0880, .0015)], C('#55564f', 14, .6), .0190, .009, .0018)); q = [[c - .047, FY + .017], [c + .047, FY + .017], [c + .047, FY + .088], [c - .047, FY + .088]]; q = [[*p, .0145] for p in q]; m.junta(malla([[q[0], q[1], q[2]], [q[0], q[2], q[3]]], VEN))
        for s in (-1, 1):
            for k in range(6): m.junta(caja((c + s * .0570, FY + .0800 - k * .0110, .0200), (.0095, .0060, .0040), NE, .0010))
        for j in range(3):
            for i in range(5): m.junta(caja((c - .0500 + i * .0168, FY + .0040 - j * .0125, .0202), (.0140, .0098, .0040), NE, .0010))
        for j in range(5):
            for i in range(5): m.junta(caja((c - .0060 + i * .0140, FY - .0350 - j * .0125, .0202), (.0110, .0098, .0040), NE, .0010))
        for j in range(4):
            for i in range(3): m.junta(torno([(.0056, .0185), (.0056, .0215), (.0048, .0225), (0, .0225)], (c - .0560 + i * .0145, FY - .0400 - j * .0125, 0), NE, 'z', 14))
    return m
YM = .2380; MX = {'crs': -.215, 'spd': -.110, 'hdg': -.005, 'alt': .105, 'vsi': .195}
def guia_m():                                              # panel del piloto automático: ventanas, perillas y botones
    m = caja((0, YM, .044), (.520, .0560, .066), GM2, .003); z = .0815; m.junta(plancha(rect(-.258, YM - .0265, .258, YM + .0265, .003), [rect(x - .0215, YM + .0070, x + .0215, YM + .0215, .001) for x in MX.values()], GM, z, .003, .001)); q = lambda x: [[x - .0215, YM + .0070, z - .0025], [x + .0215, YM + .0070, z - .0025], [x + .0215, YM + .0215, z - .0025], [x - .0215, YM + .0215, z - .0025]]
    for k, x in MX.items():
        a = q(x); m.junta(malla([[a[0], a[1], a[2]], [a[0], a[2], a[3]]], VEN), perilla(x, YM - .0095, .0092 if k != 'vsi' else .0070, .0130, z, k=28, moleta=14))
    for x in (-.165, -.142, -.060, -.040, .050, .070, .150, .243): m.junta(caja((x, YM - .0105, z + .0015), (.0150, .0130, .0045), NE, .0012), caja((x, YM - .0035, z + .0022), (.0090, .0018, .0045), C('#2f7d45', 0, .3), .0004))
    for s in (-1, 1): m.junta(plancha(rect(s * .315 - .045, YM - .024, s * .315 + .045, YM + .024, .003), [], GM, .080, .070, .0015), caja((s * .300, YM + .008, .083), (.026, .018, .008), AMB, .002), caja((s * .334, YM + .008, .083), (.026, .018, .008), ROJ, .002))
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
    for z, l in ((.475, .070), (.560, .085), (.655, .085), (.750, .085), (.845, .085), (.945, .095)):   # equipos de radio acostados
        for s in (-1, 1): m.junta(za(s * .102, z, .196, l - .006, GM))
        yy = y0 - .010 * (z - .42) / .6 + .007; ab = np.array([[1, 0, 0], [0, 0, 1], [0, -1, 0.]])
        for s in (-1, 1): m.junta(perilla(0, 0, .0125, .015, 0, k=26, moleta=13, r2=.0075, h2=.009).mueve(ab, (s * .165, yy, z + .012)), perilla(0, 0, .0095, .013, 0, k=24, moleta=12).mueve(ab, (s * .040, yy, z + .012)), caja((s * .102, yy + .0004, z - .012), (.080, .002, .018), VEN, .0008), *[caja((s * (.078 + i * .024), yy + .002, z + .016), (.016, .005, .011), NE, .001) for i in range(3)])
    return m
def potencia():                                           # dos palancas con su reversa enfrente
    m = Malla(); GR = C('#d8d5ca', 0, .4)
    for x in (-.030, .030): m.junta(caja((x, .060, 0), (.0070, .140, .016), ACE, .0015), caja((x, .138, 0), (.0460, .036, .040), GR, .012), caja((x, .165, -.004), (.030, .012, .022), GR, .004), tubo(curva([(x, .100, -.018), (x, .120, -.044), (x, .150, -.050)], 6), .0050, ACE, 10), caja((x, .158, -.050), (.0360, .012, .014), C('#3c3e41', 0, .4), .004), torno([(0, -.0235), (.007, -.0235), (.007, -.0215)], (x, .134, 0), ROJ, 'x', 14))
    return m
def aerof():                                               # aerofrenos: perilla en T
    return caja((0, .050, 0), (.0060, .120, .014), ACE, .001).junta(torno([(0, -.034), (.010, -.034), (.0125, -.026), (.0125, .026), (.010, .034), (0, .034)], (0, .116, 0), C('#d8d5ca', 0, .4), 'x', 22, 40))
def cortes():                                              # paso de combustible de cada motor
    m = Malla()
    for x in (-.030, .030): m.junta(caja((x, .024, 0), (.0070, .056, .010), ACE, .001), caja((x, .060, 0), (.024, .022, .018), C('#d8d5ca', 0, .4), .005))
    return m
def flaps_(): return caja((0, .050, 0), (.0060, .120, .012), ACE, .001).junta(caja((0, .112, 0), (.050, .018, .024), C('#d8d5ca', 0, .4), .006))
def ruedas():
    m = Malla(); k = 60; t = np.arange(k * 2) / (k * 2) * 2 * PI; e = 1 - .012 * (np.cos(t * 30) > 0)
    for s in (-1, 1):
        G = [np.c_[np.full(k * 2, x + s * .222), r * (e if b else 1) * np.sin(t), r * (e if b else 1) * np.cos(t)] for r, x, b in ((.050, -.010, 0), (.108, -.012, 0), (.118, -.010, 1), (.118, .010, 1), (.108, .012, 0), (.050, .010, 0))]; m.junta(rejilla(np.array(G), C('#141517', 15, .7), cv=True, tope=40), tubo([(s * .19, 0, 0), (s * .234, 0, 0)], .016, ACE, 14), caja((s * .2345, .085, 0), (.002, .040, .012), BLN, .0004), caja((s * .2375, -.070, .0), (.010, .022, .022), NE, .004))
    return m
# ---- tablero del techo, dibujado de frente (x derecha, y hacia atrás, z hacia el piloto)
OW, OL = .720, .800; SWX = {'bat': (-.070, -.130), 'ge1': (-.105, -.250), 'ge2': (-.035, -.250), 'avi': (-.070, .010), 'ar1': (.060, -.330), 'ar2': (.150, -.330), 'pit': (.105, -.130), 'ate': (-.300, -.352), 'rod': (-.235, -.352), 'nav': (.235, -.352), 'est': (.280, -.352), 'far': (.325, -.352)}
COLS = [(-.355, -.205), (-.200, -.005), (.000, .205), (.210, .355)]
def techo_():
    m = plancha(rect(-OW / 2, -OL / 2, OW / 2, OL / 2, .020, 6), [], GM2, .004, .030, .004); rng = np.random.default_rng(7); usa_ = list(SWX.values()); libre = lambda x, y, d: all(abs(x - a) > d or abs(y - b) > d for a, b in usa_)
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
    for x, y in usa_: m.junta(torno([(.0110, .0095), (.0110, .0130), (.0080, .0150), (.0060, .0150)], (x, y, 0), ACE, 'z', 18), plancha(rect(x - .0175, y - .0235, x + .0175, y + .0330, .003), [], C('#4c4e4c', 14, .6), .0104, .001, .0006))
    return m
def bastidor():                                            # caja de atrás del tablero del techo
    return caja((0, 0, -.045), (OW + .012, OL + .012, .085), C('#8f8b80', 18, .85), .012)
def palito(): return torno([(.0042, .010), (.0060, .034), (.0045, .038), (0, .0385)], (0, 0, 0), ACE, 'z', 14)   # interruptor que gira en x
def columna_(): return tubo([(0, -.02, -.030), (0, -.30, -.055), (0, -.62, -.075)], [.030, .032, .040], C('#3a3c3f', 14, .6), 22).junta(torno([(.040, 0), (.075, -.02), (.085, -.07), (.085, -.10)], (0, -.56, -.072), C('#1d1e20', 13, .85), 'y', 24))
def volante_m(): v = volante(); [L.pop() for L in (v.P, v.N, v.A)]; return v.junta(torno([(.045, -.050), (.045, .004), (.030, .012), (0, .012)], (0, 0, 0), C('#26282b', 0, .5), 'z', 30))   # el eje no sale del tablero: baja al piso por su columna
def cabina_m():
    """cinturones de los dos pilotos, en el marco del avión"""
    m = Malla(); y = lambda h: h - H0; z = lambda s: s - S0; cin = C('#3b4148', 16, .95)
    for s in (-1, 1):
        xs = s * .53
        for d in (-1, 1): m.junta(cinto([(xs + d * .075, y(3.70), z(3.690)), (xs + d * .085, y(3.60), z(3.600)), (xs + d * .080, y(3.42), z(3.565)), (xs + d * .045, y(3.24), z(3.545)), (xs + d * .012, y(3.10), z(3.500))], .044, cin, (0, .2, -1)))
        m.junta(torno([(0, -.012), (.030, -.012), (.034, -.006), (.034, .006), (0, .006)], (xs, y(3.085), z(3.485)), ACE, 'z', 26))
    return m
if __name__ == '__main__':
    t0 = time.time(); RUTA = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'vuela', 'modelo', 'mtab.bin'); RAY = int(os.environ.get('RAYOS', 48)); ty = lambda m, *t: Malla().junta(m).mueve(t=t)
    tab = Malla().junta(lamina(), subpaneles(), guia_m(), pedestal_m()); cap = capelo_m(); FOZ = plancha(rect(-1.42, -.74, 1.42, .16, .01), [], OSC, -.14); vols = [ty(volante_m(), s * .53, .02, .31) for s in (-1, 1)]
    s = sombra([tab, cap], [tab, cap, FOZ] + vols, RAY, .30, .0006, .06); P = {'tab': (tab, s[0]), 'cap': (cap, s[1]), 'foz': (FOZ, None)}
    for n, m in dict(vol=volante_m(), pod=potencia(), pas=aerof(), cor=cortes(), tre=tren_palanca(), fla=flaps_(), pat=palito(), com=ruedas(), ped=pedal(), cps=compas(), alt=techo_(), bas=bastidor(), col=columna_(), man=mano(), bra=brazo(), pir=piernas()).items(): P[n] = (m, sombra([m], [m], RAY, .06, .0006, .15)[0])
    P['vsb'], P['vsm'] = [(q, None) for q in I_.visera()]; cab = cabina_m(); P['cab'] = (cab, sombra([cab], [cab], RAY, .08, .0008, .25)[0]); c = exporta(RUTA, P); b = open(RUTA, 'rb').read(); print({k: d['c'] // 3 for k, d in c['piezas'].items()}, 'tri', sum(d['c'] for d in c['piezas'].values()) // 3, 'gz', len(gzip.compress(b)), round(time.time() - t0, 1), 's')
    json.dump({'pz': PZ, 'py': PY, 'inc': INC, 'pv': PV, 'aux': AUX, 'pw': [PW, PH], 'aw': [AW_, AH_], 'rv': RV, 'swx': SWX, 'tx': TX, 'yb': YB, 'ys': YS, 'ped': [YP, .180, .040, .330], 'fm': FM, 'fy': FY, 'ym': YM, 'mx': MX}, open(RUTA.replace('.bin', '.json'), 'w'))
