# La 172S por fuera, armada con sus medidas publicadas: 8.28 m de largo, 11.0 de envergadura, 2.72 de alto,
# hélice de 1.93, entre ejes 1.63, vía 2.53. El perfil lateral salió de medir fotos y planos de tres vistas.
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from base import *
BL = (*lin('#f2f1ec'), 0, .32, 0); NE = (*lin('#141517'), 0, .55, 0); HU = (*lin('#17181a'), 13, .88, 0); GR = (*lin('#8d9399'), 0, .45, .6); AL = (*lin('#d2d6d9'), 0, .28, .9); CR = (*lin('#eceef0'), 0, .10, 1); AC = (*lin('#6c6a66'), 0, .55, .75); OS = (*lin('#050505'), 0, .95, 0); GO = (*lin('#0c0d0e'), 0, .8, 0)
def cod(c, ru=.30, me=0): return (.9, .9, .88, c, ru, me)
F, W, S_, D_, E_, C_, P_ = 1, 2, 3, 4, 5, 6, 7   # fuselaje, ala, superficies acanaladas, deriva, estabilizador, cofre, carenados
SUELO = -1.205

# ---------------- fuselaje
K = np.array([  # z, medio ancho, arriba, abajo, exp arriba, exp abajo, altura del ancho máximo
[-1.80, .430, .085, -.507, 2.5, 2.2, -.16], [-1.70, .455, .108, -.622, 2.6, 2.4, -.17], [-1.54, .478, .142, -.700, 2.7, 2.6, -.18], [-1.30, .500, .183, -.752, 2.8, 2.9, -.20], [-1.05, .514, .208, -.775, 2.9, 3.3, -.21],
[-.875, .521, .220, -.782, 2.9, 3.6, -.21], [-.825, .523, .243, -.783, 2.9, 3.7, -.21], [-.70, .529, .372, -.783, 2.9, 3.8, -.20], [-.55, .535, .498, -.778, 3.0, 3.9, -.19], [-.42, .540, .580, -.771, 3.2, 4.0, -.18], [-.30, .544, .632, -.764, 3.7, 4.0, -.17], [-.15, .547, .677, -.755, 4.4, 4.0, -.16], [.12, .549, .704, -.735, 4.8, 4.0, -.15], [.40, .548, .697, -.697, 4.8, 3.9, -.15], [.70, .544, .673, -.655, 4.6, 3.7, -.14],
[1.0, .533, .632, -.613, 4.3, 3.5, -.12], [1.25, .516, .580, -.577, 3.8, 3.4, -.10], [1.40, .500, .517, -.556, 3.4, 3.3, -.09], [1.60, .472, .424, -.528, 3.1, 3.2, -.07], [1.80, .440, .350, -.500, 3.0, 3.1, -.05], [2.10, .397, .333, -.457, 3.0, 3.0, -.03], [2.6, .336, .322, -.387, 2.9, 2.9, .0], [3.2, .262, .310, -.302, 2.8, 2.8, .03], [3.9, .180, .296, -.203, 2.6, 2.6, .06], [4.4, .122, .268, -.132, 2.4, 2.4, .08], [4.86, .068, .208, -.066, 2.2, 2.2, .075]])
FK = [Pchip(K[:, 0], K[:, i]) for i in range(1, 7)]
TH = np.concatenate([np.linspace(PI / 2, 0, 90) , np.linspace(0, -PI / 2, 70)[1:]])
def seccion(z, enc=0.):
    """media sección derecha de arriba a abajo, con avance por arco 0..1"""
    a, yt, yb, qa, qb, yc = [float(f(z)) for f in FK]; a -= enc; yt -= enc; yb += enc; s, c = np.sin(TH), np.cos(TH); e = np.where(s > 0, 2 / qa, 2 / qb); x = a * np.abs(c) ** e; y = yc + np.where(s > 0, yt - yc, yc - yb) * np.sign(s) * np.abs(s) ** e
    k = float(ss(-.95, -.3, z) * (1 - ss(1.5, 2.6, z))); x = x * (1 - .16 * k * np.clip((y - .02) / .66, 0, 1) ** 1.35); d = np.r_[0, np.cumsum(np.hypot(np.diff(x), np.diff(y)))]; return x, y, d / d[-1], d[-1]
_m = {}
def sec(z, enc=0.):
    k = (round(z, 5), enc)
    if k not in _m: _m[k] = seccion(z, enc)
    return _m[k]
def S(z, t, enc=0.): x, y, d, _ = sec(z, enc); return np.array([np.interp(t, d, x), np.interp(t, d, y), z])
def Sn(z, t, enc=0.):
    h = .012; z0, z1 = max(-1.8, z - h), min(4.86, z + h); a = S(z1, t, enc) - S(z0, t, enc); t0, t1 = max(0, t - .008), min(1, t + .008); b = S(z, t1, enc) - S(z, t0, enc)
    if t < .008: b = np.array([1., 0, 0]) if t < 1e-6 else b
    if t > .992: b = np.array([-1., 0, 0]) if t > 1 - 1e-6 else b
    n = np.cross(a, b); n = n / np.linalg.norm(n); return n if n @ np.array([S(z, t, enc)[0] + 1e-6, S(z, t, enc)[1] + .05, 0]) > 0 else -n
def T_(z, y, enc=0.): _, yy, d, _ = sec(z, enc); return float(np.interp(-y, -yy, d))   # altura -> avance
# contornos vistos de lado (z, y); 't' = punto dado por avance desde la línea de arriba
def lado(L, r, h=.03): q = redondea(L, r); q = remuestra(q, h); return q
PUERTA = lado([(-.178, .470), (.640, .492), (.655, -.545), (-.292, -.600)], [.035, .06, .13, .11])
V_PTA = lado([(-.140, .432), (.602, .436), (.608, .100), (-.196, .096)], [.05, .05, .045, .045])
V_ATR = lado([(.720, .432), (1.225, .415), (1.462, .245), (1.440, .150), (1.385, .112), (.720, .104)], [.05, .10, .07, .05, .05, .05])
MALETA = lado([(1.302, .070), (1.712, .070), (1.712, -.470), (1.302, -.515)], .055)
def abre(L, h=.03):  # contorno que empieza y termina en la línea de arriba: (z, y) en medio
    z0, z1 = L[0], L[-1]; m = curva(L[1:-1], 6) if len(L) > 6 else np.array(L[1:-1]); return z0, m, z1
PARAB = [(-.846, None), (-.800, .190), (-.730, .158), (-.640, .124), (-.550, .104), (-.460, .096), (-.374, .098), (-.322, .118), (-.300, .160), (-.266, .290), (-.232, .420), (-.216, .486), ('t', -.211, .86), ('t', -.214, .66), ('t', -.222, .42), ('t', -.229, .20), (-.232, None)]
LUNETA = [(1.300, None), ('t', 1.300, .3), ('t', 1.312, .7), (1.335, .488), (1.362, .455), (1.405, .392), (1.460, .318), (1.520, .264), (1.570, .243), (1.625, .246), (1.690, .264), (1.745, .282), ('t', 1.783, .55), (1.800, None)]
def a_zt(L, enc=0.):
    R = [(p[0], 0. if p[1] is None else T_(p[0], p[1], enc)) if p[0] != 't' else None for p in L]
    for i, p in enumerate(L):   # cerca del techo se da la parte del avance del vecino, no la altura
        if p[0] == 't': v = next(R[j][1] for j in sorted(range(len(L)), key=lambda j: abs(j - i)) if L[j][0] != 't' and L[j][1] is not None); R[i] = (p[1], v * p[2])
    return np.array(R)
LT = 1.6  # el avance se estira para que los triángulos salgan parejos
def franja(L, n=1): return L

def panel(enc=0., z0=-1.80, z1=4.86, paso=1., pta=0.):
    """mitad derecha de la cáscara, partida en: piel, puerta, y los vidrios"""
    par, lun = a_zt(PARAB, enc), a_zt(LUNETA, enc); par = curva(par, 3); lun = curva(lun, 3); par[:, 1] = par[:, 1].clip(0); lun[:, 1] = lun[:, 1].clip(0)
    c = {'pta': np.array([(z, T_(z, y, enc)) for z, y in desfasa(PUERTA, pta)]), 'vp': np.array([(z, T_(z, y, enc)) for z, y in V_PTA]), 'va': np.array([(z, T_(z, y, enc)) for z, y in V_ATR])}
    zs = [z0]; 
    while zs[-1] < z1 - 1e-6: z = zs[-1]; zs.append(min(z1, z + paso * (.045 if z < -.9 else .055 if z < 2 else .13)))
    if zs[-1] - zs[-2] < .01: zs.pop(-2)
    e = np.array([1, LT]); borde = [np.array(p) * e for p in [par, lun]]; cer = [np.array(c[k]) * e for k in c]; pts = []
    for z in zs:
        nt = int(34 / paso) if z < 2.2 else int(22 / paso)
        for t in np.linspace(0, 1, nt): pts.append((z, t * LT))
    pts = np.array(pts); q = pts; lejos = np.ones(len(q), bool)
    for B in borde + cer: d = np.min(np.linalg.norm(q[:, None] - remuestra(B, .02, B is not borde[0] and B is not borde[1])[None], axis=2), axis=1); lejos &= d > .016
    lejos |= (q[:, 1] < 1e-9) | (q[:, 1] > LT - 1e-9) | (q[:, 0] < z0 + 1e-9) | (q[:, 0] > z1 - 1e-9); q = q[lejos]
    v, f = parte(q, cer, borde); ce = v[f].mean(1); caja_ = lambda B: np.vstack([B, [B[-1][0], 0], [B[0][0], 0]]) if B[-1][1] > 1e-6 else B
    en = {'par': dentro(caja_(borde[0] + np.array([0, 0])), ce), 'lun': dentro(caja_(borde[1]), ce), 'pta': dentro(cer[0], ce), 'vp': dentro(cer[1], ce), 'va': dentro(cer[2], ce)}
    P = np.array([S(z, cl(t / LT), enc) for z, t in v]); N = np.array([Sn(z, cl(t / LT), enc) for z, t in v]); r = {}
    m = {'par': en['par'], 'lun': en['lun'], 'vp': en['vp'], 'va': en['va']}; m['puerta'] = en['pta'] & ~en['vp']; m['piel'] = ~(en['par'] | en['lun'] | en['pta'] | en['va'])
    for k, w in m.items(): r[k] = (P[f[w]], N[f[w]])
    return r
def a3(L, enc=0., cerr=True):
    """contorno (z,y) puesto sobre la cáscara, con su normal"""
    return np.array([S(z, T_(z, y, enc), enc) for z, y in L]), np.array([Sn(z, T_(z, y, enc), enc) for z, y in L])
def listón(L, d0, d1, alto, a, enc=0., hondo=0.):
    """marco de ventana: tira entre dos contornos, abultada"""
    A, na = a3(desfasa(L, d0), enc); B, nb = a3(desfasa(L, d1), enc); M = (A + B) / 2; nm = na + nb; nm /= np.linalg.norm(nm, axis=1, keepdims=True); G = [A - na * .002, A + na * alto * .75, M + nm * alto, B + nb * alto * .75, B - nb * (.004 + hondo)]; return rejilla(np.array(G).transpose(1, 0, 2), a, cu=True, tope=70)

# ---------------- perfiles y alas
def naca(comba, gr, x0=0., x1=1., n=22, xs=None):
    x = xs if xs is not None else x0 + (x1 - x0) * (1 - np.cos(np.linspace(0, 1, n + 1) * PI * (1 if x1 > .95 else .62))) / (2 if x1 > .95 else 1 - math.cos(PI * .62)); yt = 5 * gr * (.2969 * np.sqrt(x.clip(0)) - .126 * x - .3516 * x ** 2 + .2843 * x ** 3 - .1036 * x ** 4); yc = np.where(x < .4, comba / .16 * (.8 * x - x * x), comba / .36 * (.2 + .8 * x - x * x)) if comba else x * 0; return x, yc + yt, yc - yt
AY, DI = .585, .0303
def est_ala(x):  # altura, borde de ataque, cuerda, giro
    a = abs(x); f = cl((a - 2.54) / 2.76); return AY + a * DI, -.368 + .125 * f, 1.625 - .515 * f, math.radians(1.5 - 3 * cl((a - 2.54) / 2.76))
def ala_pt(x, u, v):  # u, v en fracción de cuerda
    y, z, c, g = est_ala(x); q = (u - .3) * c; w = v * c; return np.array([x, y + w * math.cos(g) - q * math.sin(g), z + .3 * c + q * math.cos(g) + w * math.sin(g)])
def anillo(x, p, gr=1., baja=0., corre=0., ac=1.): return [ala_pt(x, corre + (u - corre) * ac, v * gr - baja) for u, v in p]
def perf_cerrado(comba, gr, x0, x1, n=22): x, a, b = naca(comba, gr, x0, x1, n); return [(u, v) for u, v in zip(x[::-1], a[::-1])] + [(u, v) for u, v in zip(x[1:] if x0 == 0 else x, b[1:] if x0 == 0 else b)]

# ---------------- nariz: domo con tomas de aire
CN = np.array([0, -.123]); ZN = -1.985
_x, _y, _, _ = sec(-1.80); _an = np.arctan2(_y - CN[1], _x); _ra = np.hypot(_x, _y - CN[1]); _o = np.argsort(_an)
def _borde(an): an = np.where(np.cos(an) < 0, PI - an, an); an = (an + PI) % (2 * PI) - PI; return np.interp(an, _an[_o], _ra[_o])
def nariz_z(x, y):
    x, y = np.asarray(x, float), np.asarray(y, float); an = np.arctan2(y - CN[1], np.abs(x)); r = np.hypot(x, y - CN[1]); R = _borde(an); s = np.sin(an); ab = ss(0, 1, -s); m = .25 + .85 * ab; k1 = .86 - .24 * ab; L = .135 - .055 * ab
    t = np.linspace(0, 1, 60)[:, None]; sh = r.shape; r, R, m, k1, L = [q.reshape(1, -1) for q in (r, R, m, k1, L)]; br = 3 * (1 - t) ** 2 * t * R * k1 + 3 * (1 - t) * t * t * (R - m * L) + t ** 3 * R; bz = (1 - t) ** 3 * ZN + 3 * (1 - t) ** 2 * t * ZN + 3 * (1 - t) * t * t * (-1.80 - L) + t ** 3 * -1.80; out = np.array([np.interp(r[0, i], br[:, i], bz[:, i]) for i in range(r.shape[1])]); return out.reshape(sh)
def nariz_n(x, y): h = .004; dx = (nariz_z(x + h, y) - nariz_z(x - h, y)) / (2 * h); dy = (nariz_z(x, y + h) - nariz_z(x, y - h)) / (2 * h); n = np.stack([dx, dy, -np.ones_like(dx)], -1); return n / np.linalg.norm(n, axis=-1, keepdims=True)
def super_(cx, cy, a, b, q=2.6, n=40, giro=0): t = np.arange(n) / n * 2 * PI; c, s = np.cos(t), np.sin(t); x, y = a * np.sign(c) * abs(c) ** (2 / q), b * np.sign(s) * abs(s) ** (2 / q); g = math.radians(giro); return np.stack([cx + x * math.cos(g) - y * math.sin(g), cy + x * math.sin(g) + y * math.cos(g)], 1)
TOMA = super_(.252, -.095, .092, .078, 2.5, 40, -8); CHIN = super_(0, -.395, .115, .042, 4, 36); HOYO = super_(0, CN[1], .128, .128, 2, 40)
def nariz():
    m = Malla(); an = np.linspace(0, 2 * PI, 97)[:-1]; R = _borde(an); bor = np.stack([R * np.cos(an), CN[1] + R * np.sin(an)], 1); toma2 = TOMA[::-1] * [-1, 1]; pts = [bor]
    for f in [.985, .955, .91, .85, .77, .68, .58, .48, .40]: k = 72; a = np.arange(k) / k * 2 * PI; r = _borde(a) * f; pts.append(np.stack([r * np.cos(a), CN[1] + r * np.sin(a)], 1))
    q = np.vstack(pts); L = [TOMA, toma2, CHIN, HOYO]; ok = np.ones(len(q), bool)
    for l in L: ok &= np.min(np.linalg.norm(q[:, None] - remuestra(l, .01)[None], axis=2), axis=1) > .009
    ok[:96] = True; v, f = parte(q[ok], L); ce = v[f].mean(1); d = np.zeros(len(f), bool)
    for l in L: d |= dentro(l, ce)
    f = f[~d]; z = nariz_z(v[:, 0], v[:, 1]); n = nariz_n(v[:, 0], v[:, 1]); P = np.c_[v, z]; m.tri(P[f], n[f], cod(C_))
    for l, hondo, cx in ((TOMA, .20, .25), (toma2, .20, -.25), (CHIN, .12, 0)):   # labio redondo y túnel
        fi = []; z0 = nariz_z(l[:, 0], l[:, 1])
        for d_, dz in ((0, 0), (.004, -.0035), (.010, -.002), (.016, .006), (.020, .022), (.022, .06), (.022, hondo)): l2 = desfasa(l, d_); fi.append(np.c_[l2, z0 + dz if dz < .05 else z0 * .3 + .7 * z0.mean() + dz])
        m.junta(rejilla(np.array(fi[:4]), cod(C_), cv=True, tope=80), rejilla(np.array(fi[3:]), GO, cv=True, tope=80).reves()); o = fi[-1]; c = o.mean(0); q = malla([[c, o[i], o[(i + 1) % len(o)]] for i in range(len(o))], OS); m.junta(q if q.N[0][0, 0, 2] < 0 else q.reves())
        if cx:   # aletas del cilindro que se alcanzan a ver
            for i in range(6): y = l[:, 1].min() + .022 + i * .021; m.junta(caja((cx * .96, y, o[:, 2].mean() - .035), (.145, .006, .07), AC, .002, seg=1))
    m.junta(torno([(.128, ZN + .030), (.126, ZN + .012), (.121, ZN + .004), (.05, ZN + .03)], (0, CN[1], 0), GO, 'z', 40)); return m

# ---------------- ala
def tramo(xs, perf, a, tope=35, t0=True, t1=True): return rejilla(np.array([anillo(x, perf) for x in xs]), a, cv=True, tope=tope, tapa0=t0, tapa1=t1)
def _cos(u, n=20): return u * (1 - np.cos(np.linspace(0, 1, n + 1) * PI * .62)) / (1 - math.cos(PI * .62))
def perf_delante(sup=.765, inf=.715):
    x, a, _ = naca(.02, .12, xs=_cos(sup)); x2, _, b = naca(.02, .12, xs=_cos(inf)); h = .0022
    return [(sup, a[-1] - h)] + [(u, v) for u, v in zip(x[::-1], a[::-1])] + [(u, v) for u, v in zip(x2[1:], b[1:])] + [(inf, b[-1] + h), (inf - .02, b[-1] + .012), (inf - .02, a[-1] - .012)]
def perf_atras(u0=.728):
    xs = np.linspace(u0 + .022, 1, 9); x, a, b = naca(.02, .12, xs=xs); a = a - .0016 * (1 - (x - x[0]) / (1 - x[0])); m = (a[0] + b[0]) / 2; g = (a[0] - b[0]) / 2; nar = [(x[0] - .022 * math.cos(t), m + g * math.sin(t)) for t in np.linspace(-PI / 2, PI / 2, 8)[1:-1]]
    return [(u, v) for u, v in zip(x[::-1], a[::-1])] + nar[::-1] + [(u, v) for u, v in zip(x, b)][:-1] + [(1, b[-1] - .0006)]
XF, XA, XP = (.600, 2.845), (2.865, 5.175), 5.30
def ala_fija():
    m = Malla(); pc = perf_cerrado(.02, .12, 0, 1); m.junta(rejilla(np.array([anillo(x, pc, g, b, .6, c) for x, g, b, c in ((.16, .80, .016, .56), (.26, .93, .006, .60), (.36, 1, .001, .66), (.44, 1, 0, .75), (.50, 1, 0, .88), (.54, 1, 0, 1), (.594, 1, 0, 1))]), cod(W), cv=True, tope=35, tapa0=True, tapa1=True)); m.junta(tramo([.594, .8, 1.05, 1.35, 1.7, 2.05, 2.27, 2.74, 2.855, 3.2, 3.6, 4.0, 4.4, 4.8, 5.183], perf_delante(), cod(W))); pc = perf_cerrado(.02, .12, 0, 1); G = [anillo(x, pc) for x in (5.183, 5.24, XP)]
    for t in np.linspace(0, PI / 2, 10)[1:]: G.append(anillo(XP + .20 * math.sin(t), pc, max(.04, math.cos(t) ** .8), .018 * math.sin(t), .45, .55 + .45 * math.cos(t) ** .75))
    m.junta(rejilla(np.array(G), cod(W), cv=True, tope=45, tapa0=True, tapa1=True)); return saca(m)
def saca(m, lim=.66, hondo=.004):
    """quita del ala lo que quedaría adentro de la cabina"""
    r = Malla()
    for P, N, A in zip(m.P, m.N, m.A):
        k = P[..., 0].min(1) < lim; r.P.append(P[~k]); r.N.append(N[~k]); r.A.append(A[~k]); P, N, A = P[k], N[k], A[k]
        for _ in range(3):
            if not len(P): break
            h = lambda Q: (lambda a, b, c: np.concatenate([np.stack(t, 1) for t in ((a, (a + b) / 2, (a + c) / 2), ((a + b) / 2, b, (b + c) / 2), ((a + c) / 2, (b + c) / 2, c), ((a + b) / 2, (b + c) / 2, (a + c) / 2))]))(Q[:, 0], Q[:, 1], Q[:, 2]); g = np.linalg.norm(P - np.roll(P, 1, 1), axis=2).max(1) > .075; P, N, A = np.concatenate([P[~g], h(P[g])]), np.concatenate([N[~g], h(N[g])]), np.concatenate([A[~g], np.tile(A[g], (4, 1))])
        N = N / np.linalg.norm(N, axis=2, keepdims=True).clip(1e-9); c = P; d = np.ones(len(P), bool)
        for i in range(len(P)):
            for q in P[i]:
                z = cl(q[2], -1.7, 4.8); x, y, _, _ = sec(round(float(z), 2), hondo); yy = float(q[1]); w = float(np.interp(-yy, -y, x)) if yy < y[0] else -1
                if abs(q[0]) >= w: d[i] = False
                x, y, _, _ = sec(round(float(z), 2), .020); w = float(np.interp(-yy, -y, x)) if yy < y[0] else -1
                if abs(q[0]) < w: d[i] = True; break
        r.P.append(P[~d]); r.N.append(N[~d]); r.A.append(A[~d])
    return r
def flap(): return tramo(np.linspace(*XF, 9), perf_atras(), cod(S_))
def aleron(): return tramo(np.linspace(*XA, 9), perf_atras(), cod(S_))
BIS_F = (ala_pt(XF[0], .74, -.015), ala_pt(XF[1], .74, -.015)); BIS_A = (ala_pt(XA[0], .748, .010), ala_pt(XA[1], .748, .010))
def bajo(x, u): xx, a, b = naca(.02, .12, xs=np.array([u])); return ala_pt(x, u, float(b[0]))
def sobre(x, u): xx, a, b = naca(.02, .12, xs=np.array([u])); return ala_pt(x, u, float(a[0]))

# ---------------- empenaje
def est_h(x): a = abs(x); f = a / 1.70; return 4.075 + .285 * f, 4.795, 5.345 - .235 * f   # borde de ataque, bisagra, borde de salida
YH = .108
def h_pt(x, u, v, k=.62):
    a, b, c = est_h(x); z = a + (b - a) * u / k if u <= k else b + (c - b) * (u - k) / (1 - k); return np.array([x, YH + v * (c - a), z])
def perf_h(u0, u1, gr=.085, n=14):
    if u0 == 0:
        x, a, b = naca(0, gr, xs=_cos(u1, n)); return [(u, v) for u, v in zip(x[::-1], a[::-1])] + [(u, v) for u, v in zip(x[1:], b[1:])] + [(u1 - .02, b[-1] + .008), (u1 - .02, a[-1] - .008)]
    x, a, b = naca(0, gr, xs=np.linspace(u0 + .02, u1, 8)); a = np.maximum(a, .0016); g = a[0]; return [(u, v) for u, v in zip(x[::-1], a[::-1])] + [(x[0] - .02 * math.cos(t), g * math.sin(t)) for t in np.linspace(PI / 2, -PI / 2, 8)[1:-1]] + [(u, -v) for u, v in zip(x, a)]
def estab():
    m = Malla(); p = perf_h(0, .612); m.junta(rejilla(np.array([[h_pt(x, u, v) for u, v in p] for x in (0, .05, .08, .11, .14, .18, .24, .32, .45, .7, 1.0, 1.3, 1.53)]), cod(E_), cv=True, tope=35, tapa0=True, tapa1=True)); p = perf_h(0, .335); G = [[h_pt(x, u, v * g) for u, v in p] for x, g in ((1.53, 1), (1.60, 1), (1.655, .93), (1.69, .72), (1.708, .35))]; m.junta(rejilla(np.array(G), cod(E_), cv=True, tope=45, tapa0=True, tapa1=True)); return m
def elevador():
    m = Malla(); G = []
    for x, u1 in ((.115, .80), (.18, .86), (.30, .985), (.33, 1), (.6, 1), (.9, 1), (1.2, 1), (1.545, 1)): G.append([h_pt(x, u, v) for u, v in perf_h(.632, u1)])
    m.junta(rejilla(np.array(G), cod(S_), cv=True, tope=35, tapa0=True, tapa1=True)); p = perf_h(.35, 1); G = [[h_pt(x, .67 + (u - .67) * w, v * g) for u, v in p] for x, g, w in ((1.545, 1, 1), (1.62, 1, 1), (1.665, .93, .985), (1.70, .70, .95), (1.716, .32, .90))]; m.junta(rejilla(np.array(G), cod(E_), cv=True, tope=45, tapa0=True, tapa1=True)); m.junta(tubo([(0, YH, 4.80), (.13, YH, 4.80)], .024, BL)); return m
def est_v(y): return 4.33 + (y - .70) * .865, 4.85 + (y - .21) * .508, 5.41 + (y - .09) * .331
def v_pt(y, u, v, k=.59, cae=0.):
    a, b, c = est_v(y); z = a + (b - a) * u / k if u <= k else b + (c - b) * (u - k) / (1 - k); return np.array([v * (c - a), y + cae * max(0, z - b), z])
def deriva():
    p = perf_h(0, .578, .078); G = [[v_pt(y, u, v) for u, v in p] for y in (.20, .29, .34, .40, .48, .56, .63, .70, .78, .9, 1.1, 1.3, 1.55)]
    for t in np.linspace(0, PI / 2, 8)[1:]: q = math.cos(t); G.append([v_pt(1.55 + .085 * math.sin(t), .578 + (u - .578) * (.80 + .20 * q), v * max(.05, q ** .7)) for u, v in p])
    return rejilla(np.array(G), cod(D_), cv=True, tope=45, tapa0=True, tapa1=True)
def timon():
    p = perf_h(.602, 1, .078); G = [[v_pt(y, u, v * g, cae=c) for u, v in p] for y, g, c in ((-.062, .5, .27), (-.040, .9, .25), (.0, 1, .21), (.10, 1, .10), (.25, 1, 0), (.5, 1, 0), (.8, 1, 0), (1.1, 1, 0), (1.4, 1, 0), (1.57, 1, 0), (1.61, .85, 0), (1.63, .45, 0))]; return rejilla(np.array(G), cod(D_), cv=True, tope=45, tapa0=True, tapa1=True)
def lomo():
    h = Pchip([2.12, 2.2, 4.055, 4.15, 4.24, 4.33, 4.42], [.328, .345, .585, .604, .638, .698, .775]); G = []
    for z in np.r_[np.linspace(2.12, 4.05, 14), np.linspace(4.10, 4.42, 8)]:
        yb = float(FK[1](z)) - .035; H = float(h(z)) - yb; w = .030 + .16 * H * (1 - .35 * float(ss(4.05, 4.4, z))); G.append([(math.copysign(1, t) * w * abs(t) ** .8, yb + H * (1 - abs(t) ** 1.55), z) for t in np.linspace(-1, 1, 21)])
    return rejilla(np.array(G), cod(D_), tope=60)

# ---------------- tirantes, tren, llantas y polainas
def tirante():
    a, b = np.array([.500, -.625, -.355]), np.array([2.50, 0, -.085]); b[1] = bajo(2.50, .17)[1] + .004; G = []; d = b - a; L = np.linalg.norm(d); u = d / L; n = np.array([-u[1], u[0], 0]); n /= np.linalg.norm(n)
    for s in np.r_[np.linspace(0, .10, 8), np.linspace(.13, .86, 8), np.linspace(.885, 1, 9)]:
        f0 = (1 - ss(0, .085, s)) ** 1.6; f1 = ss(.885, 1, s) ** 1.8; c = a + d * s; ch = .067 * (1 + 1.15 * f0 + 1.45 * f1); gr = .0215 * (1 + 1.1 * f0 + 2.4 * f1); nn = n * (1 - .95 * f1) + np.array([1, 0, 0]) * f1 * .95; nn = nn * (1 - .85 * f0) + np.array([0, 1, 0]) * f0 * .85 * (1 if n[1] > 0 else -1); nn /= np.linalg.norm(nn); an = []
        for t in np.arange(26) / 26 * 2 * PI: x = math.cos(t); y = math.sin(t); z = ch * (x + .28 * (1 - x * x)) ; an.append(c + np.array([0, 0, z]) + nn * gr * y * (1 - .30 * (x + 1) / 2))
        G.append(an)
    m = rejilla(np.array(G), cod(P_), cv=True, tope=70); q = a + d * .12; m.junta(caja(q + [.045, .012, .0], (.10, .010, .085), NE, .004)); return m   # estribo
RP, RN = .222, .180; EP = np.array([1.262, SUELO + RP, .43]); EN = np.array([0, SUELO + RN, -1.20])
def llanta(r, an, k=44):
    """llanta con dibujo, rin y disco, centrada en 0 y girando en x"""
    w = an / 2; p = [(r * .52, -w * .74), (r * .60, -w * .92), (r * .74, -w), (r * .87, -w * .93), (r * .955, -w * .74), (r * .988, -w * .52)]; per = p[:]
    for x in (-.36, 0, .36): per += [(r * .996, w * (x - .10)), (r * .965, w * (x - .07)), (r * .965, w * (x + .07)), (r * .996, w * (x + .10))]
    per += [(a, -b) for a, b in p[::-1]]; m = torno(per, (0, 0, 0), HU, 'x', k, 28); ri = [(r * .53, -w * .78), (r * .50, -w * .80), (r * .47, -w * .60), (r * .40, -w * .42), (r * .22, -w * .48), (r * .20, -w * .82), (r * .13, -w * .86), (0, -w * .86)]; bl = (*lin('#d9dbdc'), 0, .38, .15); m.junta(torno(ri, (0, 0, 0), bl, 'x', 32, 30), torno([(a, -b) for a, b in ri], (0, 0, 0), bl, 'x', 32, 30))
    for i in range(6): t = i / 6 * 2 * PI; m.junta(bola((w * .50, r * .33 * math.cos(t), r * .33 * math.sin(t)), (.006, .008, .008), AC, 8, 6), bola((-w * .50, r * .33 * math.cos(t), r * .33 * math.sin(t)), (.006, .008, .008), AC, 8, 6))
    m.junta(torno([(r * .46, -w * .95), (r * .46, -w * .88), (r * .28, -w * .88), (r * .28, -w * .95)], (0, 0, 0), AC, 'x', 32, 30)); return m
def pierna():
    m = Malla(); R = curva([(.38, -.655, .515), (.56, -.700, .505), (.80, -.800, .475), (1.02, -.910, .445), (1.13, -.975, .432)], 7); n = len(R); r = np.linspace(.034, .021, n); G = []
    for i in range(n): t = R[min(i + 1, n - 1)] - R[max(i - 1, 0)]; t /= np.linalg.norm(t); u = np.cross(t, [0, 0, 1]); u /= np.linalg.norm(u); k = 1.75; G.append([R[i] + u * r[i] * math.sin(q) + np.array([0, 0, 1]) * r[i] * k * (math.cos(q) + .22 * (1 - math.cos(q) ** 2)) for q in np.arange(20) / 20 * 2 * PI])
    m.junta(rejilla(np.array(G), cod(P_), cv=True, tope=60)); c = []   # carena de la raíz
    for s in np.linspace(0, 1, 7): i = s * .22 * (n - 1); q = np.array([np.interp(i, range(n), R[:, k]) for k in range(3)]); f = 1 + 1.7 * (1 - s) ** 2; c.append([q + np.array([0, .034 * f * math.sin(t) * (1 if s else 1), .066 * f * (math.cos(t) + .22 * math.sin(t) ** 2)]) for t in np.arange(20) / 20 * 2 * PI])
    m.junta(rejilla(np.array(c), cod(P_), cv=True, tope=60)); m.junta(caja((.80, -.772, .47), (.13, .008, .10), NE, .003, rot((0, 0, 1), -24)), tubo([(1.10, SUELO + RP, .43), (1.20, SUELO + RP, .43)], .020, AC), caja((1.165, SUELO + RP + .045, .52), (.045, .085, .06), AC, .010)); return m
def polaina(cx, cy, cz, largo, ancho, r, delante, cuello=None):
    """carenado de llanta: gota con la panza abierta"""
    G = []; z0, z1 = cz - delante, cz - delante + largo; top = Pchip([0, .03, .10, .24, .40, .70, 1], [0, .36, .70, .98, .98, .56, .05]); an = Pchip([0, .03, .10, .26, .45, .75, 1], [0, .44, .78, 1, .96, .52, .03]); bot = Pchip([0, .03, .10, .20, .55, .8, 1], [0, .50, .90, 1, .98, .66, .0])
    for f in np.r_[0, .012, .03, .06, .10, np.linspace(.15, .92, 16), .96, .985, 1]:
        z = z0 + f * largo; h1 = float(top(f)) * (r + .032); h0 = float(bot(f)) * (r * .52); w = max(.002, float(an(f)) * ancho / 2); yc = cy + .015 + .035 * float(ss(.45, 1, f)); q = []
        for t in np.arange(30) / 30 * 2 * PI: c, s = math.cos(t), math.sin(t); q.append((cx + w * math.copysign(abs(c) ** .82, c), yc + (h1 if s > 0 else h0) * math.copysign(abs(s) ** (.86 if s > 0 else .55), s), z))
        G.append(q)
    return rejilla(np.array(G), cod(P_), cv=True, tope=60, tapa0=True, tapa1=True)
def tren_nariz():
    m = Malla(); m.junta(tubo([(0, -.60, -1.115), (0, -.835, -1.165)], .030, BL, 18), tubo([(0, -.80, -1.158), (0, -.915, -1.182)], .021, CR, 16), torno([(.0, .02), (.036, .02), (.038, 0), (.036, -.02), (0, -.02)], (0, -.835, -1.165), AL, 'y', 20))
    for s in (-1, 1): m.junta(tubo(curva([(0, -.915, -1.180), (s * .052, -.935, -1.186), (s * .062, -.985, -1.195), (s * .060, EN[1], -1.20)], 5), [.017] * 15 + [.014], BL, 10))
    m.junta(tubo([(-.075, EN[1], -1.20), (.075, EN[1], -1.20)], .012, AC, 10), tubo([(-.02, -.79, -1.13), (0, -.865, -1.075)], .009, AL, 8), tubo([(.02, -.79, -1.13), (0, -.865, -1.075)], .009, AL, 8), tubo([(-.02, -.925, -1.155), (0, -.865, -1.075)], .009, AL, 8), tubo([(.02, -.925, -1.155), (0, -.865, -1.075)], .009, AL, 8), bola((0, -.865, -1.075), .013, AC, 8, 6))
    m.junta(tubo([(.040, -.76, -1.18), (.150, -.72, -1.10)], .013, GR, 10), tubo([(.0, -.80, -1.16), (.042, -.76, -1.18)], .010, GR, 8)); return m

# ---------------- hélice de paso fijo de 1.93 m, cono y placa
HE = np.array([0, CN[1], ZN - .012])
def helice():
    m = Malla(); n = 26; R0, R1 = .09, .965; cu = Pchip([0, .12, .3, .55, .8, .93, 1], [.085, .100, .138, .150, .122, .092, .046]); gr = Pchip([0, .1, .25, .5, 1], [.52, .34, .175, .115, .075]); x, a, b = naca(.045, 1., xs=(1 - np.cos(np.linspace(0, 1, 11) * PI)) / 2); a0 = (a + b) / 2; g0 = (a - b) / 2
    for s in (0, 180):
        for tono, f0, f1 in ((GO, 0, .945), ((*lin('#d9d8d2'), 0, .5, 0), .945, .985), (GO, .985, 1)):
            G = []; fs = [f for f in np.linspace(0, 1, n) if f0 < f < f1]
            for f in [f0, *fs, f1]:
                r = R0 + (R1 - R0) * f; c = float(cu(f)); t = float(gr(f)); an = math.atan2(1.45, 2 * PI * max(r, .16)) + .02; an = min(an, .95); q = []
                for u, v in [(u, q0 + t * h) for u, q0, h in zip(x[::-1], a0[::-1], g0[::-1])] + [(u, q0 - t * h) for u, q0, h in zip(x[1:-1], a0[1:-1], g0[1:-1])]: X = (u - .38) * c; Y = v * c; q.append((X * math.cos(an) + Y * math.sin(an) * -1, r, -(X * math.sin(an) + Y * math.cos(an))))
                G.append(q)
            m.junta(rejilla(np.array(G), (*tono[:4], .36, 0), cv=True, tope=50, tapa0=f0 == 0, tapa1=f1 == 1).mueve(rot((0, 0, 1), s)))
    return m
def cono():
    p = [(0, -.392), (.012, -.386), (.030, -.366), (.052, -.328), (.076, -.268), (.098, -.195), (.115, -.118), (.126, -.045), (.130, .0), (.130, .008)]; q = curva([(a, 0, b) for a, b in p], 3); return torno([(max(0, a), b) for a, _, b in q], (0, 0, 0), (*lin('#dfe1e3'), 0, .17, .88), 'z', 44, 30).junta(torno([(.134, .006), (.136, .010), (.134, .016), (.0, .016)], (0, 0, 0), AL, 'z', 44, 30), torno([(.1335, .003), (.130, .003)], (0, 0, 0), NE, 'z', 44, 30))

# ---------------- detalles: antenas, luces, escape, pitot, tapones, manijas
def detalles():
    m = Malla(); n = m.junta
    n(tubo(curva([(.165, -.60, -1.46), (.170, -.72, -1.475), (.172, -.80, -1.445)], 6), .034, (*lin('#7a6f63'), 0, .5, .8), 18, tapas=False), tubo(curva([(.165, -.60, -1.46), (.170, -.72, -1.475), (.172, -.797, -1.446)], 6), .030, OS, 14).reves())
    for x, z in ((-.34, .30), (.34, .62)): y = sobre(max(.52, abs(x)), .4)[1] - .02; n(caja((x, y + .016, z), (.030, .022, .085), BL, .008), tubo([(x, y + .02, z + .01), (x * 1.0, y + .47, z + .33)], [.0052, .0024], BL, 8))   # radios
    n(caja((0, .712, .62), (.075, .020, .115), BL, .010), caja((0, .690, 1.02), (.075, .020, .115), BL, .010))   # GPS
    n(tubo([(.10, .322, 2.62), (.13, .56, 2.84)], [.004, .002], NE, 7))   # localizador
    n(caja((0, -.560, 1.46), (.018, .085, .10), BL, .006), caja((.0, -.47, 2.08), (.012, .070, .075), NE, .005))   # transpondedor y marcador
    for s in (-1, 1): a, b, c = est_v(1.585); n(tubo([(s * .018, 1.585, b - .16), (s * .40, 1.60, b + .20)], [.0042, .002], BL, 7))   # antena de navegación
    n(caja((0, 1.585, est_v(1.585)[1] - .16), (.075, .028, .055), BL, .009)); zf = est_v(1.6)[1] - .13; n(torno([(.0, 0), (.042, 0), (.042, .010), (.036, .016), (0, .016)], (0, 1.628, zf), NE, 'y', 22), torno([(.033, .014), (.034, .050), (.030, .080), (.018, .098), (0, .102)], (0, 1.628, zf), (*lin('#8e0d0d'), 0, .12, 0), 'y', 22))   # faro
    z = est_v(1.57)[2]; n(tubo([(0, 1.545, z - .075), (0, 1.555, z + .012)], [.020, .017], BL, 14), bola((0, 1.556, z + .014), (.015, .015, .020), (*lin('#f6f4ea'), 0, .1, 0), 12, 8))   # luz de cola
    n(torno([(.020, 0), (.027, 0)], (0, -.10, 4.80), AC, 'x', 16), tubo([(0, -.05, 4.80), (0, -.085, 4.80)], .008, AC, 8), torno([(.018, -.006), (.030, -.006), (.030, .006), (.018, .006), (.018, -.006)], (0, -.105, 4.80), AC, 'x', 18))   # argolla de cola
    # ala izquierda: pitot, toma de tanque, aviso de pérdida, luces de aterrizaje y rodaje
    x = -3.42; p = bajo(x, .20); n(caja(p + [0, -.040, -.02], (.012, .095, .060), BL, .005), tubo([p + [0, -.090, .06], p + [0, -.090, -.20]], [.0095, .0085], BL, 12), tubo([p + [0, -.090, -.20], p + [0, -.090, -.205]], .005, OS, 8)); p = bajo(-2.62, .22); n(tubo(curva([p + [0, .01, 0], p + [0, -.055, .0], p + [0, -.070, .05]], 4), .007, AL, 8))
    p = ala_pt(-1.98, .004, -.012); n(caja(p, (.07, .022, .012), NE, .003))
    for s in (-1, 1):
        for x in (.98, 2.38): a, b = bajo(x, .60), bajo(x, .97); c = (a + b) / 2 + [0, -.030, .02]; n(caja((s * c[0], c[1], c[2]), (.016, .050, .46), BL, .007, rot((1, 0, 0), 3.5)))   # rieles de flap
        for x in (3.35, 4.75): a = bajo(x, .74); n(caja((s * a[0], a[1] - .008, a[2]), (.020, .020, .10), BL, .006))
        p = sobre(1.42, .30); n(torno([(0, .010), (.044, .010), (.050, .006), (.051, 0)], (s * p[0], p[1] - .001, p[2]), AL, 'y', 26), caja((s * p[0], p[1] + .010, p[2]), (.050, .005, .012), AC, .002))   # tapón de gasolina
        p = bajo(3.72, .30); n(torno([(.016, -.005), (.026, -.005), (.026, .005), (.016, .005), (.016, -.005)], (s * p[0], p[1] - .018, p[2]), AC, 'x', 16))   # argollas
        for i, x in enumerate((3.6, 4.3, 5.0)): p = ala_pt(x, 1, 0); n(tubo([(s * p[0], p[1], p[2] - .01), (s * p[0] * 1.004, p[1] - .012, p[2] + .13)], [.0022, .001], NE, 5))   # descargadores
        for y in (.55, 1.0): z = est_v(y)[2]; s > 0 and n(tubo([(0, y, z - .01), (0, y - .008, z + .12)], [.0022, .001], NE, 5))
        for x in (.75, 1.35): z = est_h(x)[2]; n(tubo([(s * x, YH, z - .01), (s * x, YH - .008, z + .12)], [.0022, .001], NE, 5))
        p = ala_pt(XP + .100, .30, .0); p[2] = est_ala(XP)[1] + .22; n(bola((s * (XP + .165), p[1] - .004, est_ala(XP)[1] + .30), (.030, .026, .075), (*lin('#c01712' if s < 0 else '#0e8f3e'), 0, .06, 0), 16, 10))   # posición
    return m
LUZA = [(-3.62, .010), (-3.34, .010)]   # en el borde de ataque
def faros():
    """caja de luces en el borde de ataque izquierdo: dos focos tras una mica"""
    m = Malla(); G = []; V = Malla(); xs = np.linspace(-3.66, -3.28, 7); u = _cos(.055, 6)[1:]; x, a, b = naca(.02, .12, xs=u); per = [(p, q) for p, q in zip(x[::-1], a[::-1])] + [(0, 0)] + [(p, q) for p, q in zip(x, b)]
    V.junta(rejilla(np.array([[ala_pt(X, p, q * 1.012 - .0002) + [0, 0, -.0022] for p, q in per] for X in xs]), (.02, .022, .025, 0, .04, 0), tope=80))
    for X in (-3.56, -3.38):
        p = ala_pt(X, .0, 0); m.junta(torno([(0, .010), (.022, .008), (.034, .0), (.036, -.004), (.036, .006)], (X, p[1] - .004, p[2] - .0045), (*lin('#dfe5ea'), 0, .08, .9), 'z', 24))
    return m, V
def marcos():
    m = Malla(); g = (*lin('#1b1c1e'), 0, .6, 0); m.junta(listón(V_PTA, -.004, .010, .0035, g), listón(V_ATR, -.004, .010, .0035, g))
    for L in (PARAB, LUNETA):   # hule del parabrisas y del medallón
        c = curva(a_zt(L), 4); c[:, 1] = c[:, 1].clip(0); A = np.array([S(z, t) for z, t in c]); N = np.array([Sn(z, t) for z, t in c]); T = np.gradient(A, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True).clip(1e-9); B = np.cross(N, T); ce = A.mean(0); B *= np.sign(((ce - A) * B).sum(1).mean()); G = [A - B * .011 + N * .0003, A - B * .008 + N * .0028, A + B * .004 + N * .0030, A + B * .009 + N * .0004]; m.junta(rejilla(np.array(G).transpose(1, 0, 2), BL, tope=70)); m.junta(rejilla(np.array([A + B * .0085 + N * .0010, A + B * .013 + N * .0008]).transpose(1, 0, 2), g, tope=70))
    return m
def manija(s=1):
    m = Malla(); z, y = .465, .035; p = S(z, T_(z, y)); m.junta(caja(p + [.003, 0, 0], (.012, .030, .150), AL, .005), caja(p + [.012, .002, .008], (.010, .017, .100), CR, .004), caja(p + [.010, .0, -.045], (.016, .024, .026), AL, .004)); p = S(.36, T_(.36, .038)); m.junta(torno([(0, .005), (.009, .005), (.010, 0)], p, AL, 'x', 14))
    for y in (-.36, .02): p = S(-.262, T_(-.262, y)); m.junta(tubo([p + [.004, 0, -.012], p + [.004, 0, .035]], .006, BL, 8))   # bisagras
    return m

# ---------------- puertas y forro de adentro
GF = .030   # grueso de la pared
def jamba(L, a, e0=0., e1=GF, pasos=1, dz=0.):
    """canto entre la cáscara de afuera y la de adentro, siguiendo un contorno"""
    G = [a3(L, e0 + (e1 - e0) * i / pasos)[0] for i in range(pasos + 1)]; f = lambda: rejilla(np.array(G).transpose(1, 0, 2), a, cu=True, tope=60); return f().junta(f().reves())
FORRO = cod(8, .85)
def fuselaje_():
    r = panel(); q = panel(pta=.0055); m = Malla(); m.tri(*r['piel'], cod(F)); goma = (*lin('#1a1b1d'), 0, .7, 0); m.junta(jamba(PUERTA, goma)); v = Malla(); 
    for k in ('par', 'lun', 'va'): v.tri(*r[k], (.5, .55, .6, 0, .04, 0))
    z = np.array([4.86] * 40); t = np.linspace(0, 1, 40); A = np.array([S(4.86, s) for s in t]); c = np.array([0, .07, 4.86]); m.junta(malla([[c, A[i], A[i + 1]] for i in range(39)], cod(F))); m.N[-1][:] = [0, 0, 1]
    p = Malla(); p.tri(*q['puerta'], cod(F)); vp = Malla(); vp.tri(*r['vp'], (.5, .55, .6, 0, .04, 0)); p.junta(jamba(desfasa(PUERTA, .0055), goma)); return m, v, p, vp
def forro():
    """lo que se ve desde el asiento: techo, costados y puertas por dentro"""
    r = panel(GF, -.80, 1.86, 1.25); q = panel(GF, -.80, 1.86, 1.25, pta=.004); m = Malla(); m.tri(r['piel'][0], -r['piel'][1], FORRO); m.junta(jamba(V_ATR, (*lin('#3a3b3c'), 0, .7, 0))); p = Malla(); p.tri(q['puerta'][0], -q['puerta'][1], FORRO); p.junta(jamba(V_PTA, (*lin('#3a3b3c'), 0, .7, 0))); return m, p
def cojin(w, l, t, a, n=16, k=34, pliegues=5, bolster=.018, punta=.05, q=5):
    """cojín de piel con pliegues: largo en z, alto en y, cara buena arriba"""
    G = []
    for f in (1 - np.cos(np.linspace(0, PI, n + 8))) / 2:
        z = (f - .5) * l; e = min(f, 1 - f) * l; s = 1 if e > punta else math.sqrt(max(0, 1 - (1 - e / punta) ** 2)); s = max(s, .02); fil = []
        for u in np.arange(k) / k * 2 * PI:
            c, si = math.cos(u), math.sin(u); x = math.copysign(abs(c) ** (2 / q), c) * w / 2 * (1 - (1 - s) * .12); y = math.copysign(abs(si) ** (2 / 3.2), si) * t / 2 * s
            if si > 0: xn = x / (w / 2); y += (bolster * max(0, (abs(xn) - .62) / .38) ** 1.5 - .0065 * max(0, 1 - abs(((xn * .5 + .5) * (pliegues + 1)) % 1 - .5) * -12 - 5) * (abs(xn) < .72)) * s
            fil.append((x, y, z))
        G.append(fil)
    return rejilla(np.array(G), a, cv=True, tope=75, tapa0=True, tapa1=True)
def asiento(x, z=.17, y=-.40):
    pi = cod(9, .55); m = Malla(); m.junta(cojin(.47, .50, .13, pi).mueve(rot((1, 0, 0), 5), (x, y, z - .02)))
    m.junta(cojin(.46, .60, .105, pi, 18).mueve(rot((1, 0, 0), 90 - 10) , (0, 0, 0)).mueve(t=(x, y + .335, z + .285)))
    m.junta(cojin(.27, .155, .085, pi, 9, 22, 0, 0, .04).mueve(rot((1, 0, 0), 90 - 8), (x, y + .735, z + .335)))
    for s in (-1, 1): m.junta(tubo([(x + s * .07, y + .60, z + .315), (x + s * .07, y + .70, z + .33)], .006, CR, 8), caja((x + s * .17, y - .175, z), (.026, .035, .52), AL, .004), tubo([(x + s * .17, y - .16, z - .18), (x + s * .17, y - .055, z - .16)], .011, GR, 8), tubo([(x + s * .17, y - .16, z + .17), (x + s * .17, y - .055, z + .19)], .011, GR, 8))
    return m
def banca():
    pi = cod(9, .55); m = Malla()
    for s in (-1, 1): m.junta(cojin(.475, .47, .13, pi).mueve(rot((1, 0, 0), 5), (s * .243, -.36, .98)), cojin(.465, .58, .10, pi).mueve(rot((1, 0, 0), 90 - 13), (s * .238, -.035, 1.245)))
    return m
def piso():
    m = Malla(); al = cod(12, .95); G = []
    for z in np.linspace(-.80, 1.80, 14):
        y = max(-.625, float(FK[2](z)) + .055); x, yy, _, _ = sec(z, GF); w = float(np.interp(-y, -yy[60:], x[60:])) + .01; G.append([(-w, y, z), (-w * .5, y, z), (0, y, z), (w * .5, y, z), (w, y, z)])
    m.junta(malla(np.array([[[G[i][j], G[i + 1][j], G[i + 1][j + 1]], [G[i][j], G[i + 1][j + 1], G[i][j + 1]]] for i in range(13) for j in range(4)]).reshape(-1, 3, 3), al)); m.N[-1][:] = [0, 1, 0]; m = m
    for z, c, sg in ((-.80, (*lin('#2a2b2d'), 0, .85, 0), 1), (1.80, cod(8, .85), -1)):   # mamparo del motor y pared del equipaje
        A = [S(z, t, GF) for t in np.linspace(0, 1, 40)]; A = A + [p * [-1, 1, 1] for p in A[::-1]]; ce = np.mean(A, 0); q = malla([[ce, A[i], A[(i + 1) % 80]] for i in range(80)], c); q.N[0][:] = [0, 0, sg]; m.junta(q)
    m.junta(caja((0, -.60, -.02), (.10, .05, .95), cod(12, .95), .02)); return m
def sello():
    """hule que tapa la rendija de la puerta"""
    A, _ = a3(PUERTA, .016); B, _ = a3(desfasa(PUERTA, .012), .016); m = rejilla(np.array([A, B]).transpose(1, 0, 2), (*lin('#0b0b0c'), 0, .8, 0), cu=True, tope=60); A, _ = a3(PUERTA, .018); B, _ = a3(desfasa(PUERTA, .012), .018); q = rejilla(np.array([A, B]).transpose(1, 0, 2), (*lin('#0b0b0c'), 0, .8, 0), cu=True, tope=60).reves(); return m.junta(q)
# ---------------- calcas de la matrícula: van sobre la forma, con su lugar en el dibujo
def calca_lado(s, z0=2.02, z1=3.32, y0=-.190, y1=.074, n=24, k=8):
    m = Malla(); P = np.zeros((n, k, 3)); N = np.zeros((n, k, 3)); U = np.zeros((n, k, 2))
    for i in range(n):
        for j in range(k): z = z0 + (z1 - z0) * i / (n - 1); y = y0 + (y1 - y0) * j / (k - 1); t = T_(z, y); q = Sn(z, t); P[i, j] = (S(z, t) + q * .0016) * [s, 1, 1]; N[i, j] = q * [s, 1, 1]; f = i / (n - 1); U[i, j] = (1 - f if s > 0 else f, j / (k - 1))
    return _paño(m, P, N, U)
def calca_ala(s, arriba, x0=2.75, x1=4.85, u0=.20, u1=.62, n=12, k=8):
    m = Malla(); P = np.zeros((n, k, 3)); N = np.zeros((n, k, 3)); U = np.zeros((n, k, 2)); f_ = sobre if arriba else bajo; g = 1 if arriba else -1
    for i in range(n):
        for j in range(k):
            x = x0 + (x1 - x0) * i / (n - 1); u = u0 + (u1 - u0) * j / (k - 1); p = f_(x, u); d = f_(x, u + .01) - f_(x, u - .01); e = f_(x + .02, u) - f_(x - .02, u); q = np.cross(d, e); q /= np.linalg.norm(q); q = q if q[1] * g > 0 else -q; P[i, j] = (p + q * .0016) * [s, 1, 1]; N[i, j] = q * [s, 1, 1]; f = i / (n - 1); U[i, j] = ((f if s > 0 else 1 - f) if arriba else (1 - f if s > 0 else f), 1 - j / (k - 1))
    return _paño(m, P, N, U)
def _paño(m, P, N, U):
    n, k, _ = P.shape; I = [[(i, j), (i + 1, j), (i + 1, j + 1)] for i in range(n - 1) for j in range(k - 1)] + [[(i, j), (i + 1, j + 1), (i, j + 1)] for i in range(n - 1) for j in range(k - 1)]; f = lambda A: np.array([[A[a] for a in t] for t in I]); return m.tri(f(P), f(N), (1, 1, 1, 0, .3, 0), f(U))

# ---------------- letreros: (texto en el atlas de letreros.js, fila) -> pañitos sobre la forma
FIL = 24
def _uv(U, i): return np.stack([U[..., 0], 1 - (i + 1 - U[..., 1]) / FIL], -1)
def letrero(i, s, z0, z1, y0, y1, n=6, k=3):
    m = calca_lado(s, z0, z1, y0, y1, n, k); m.UV = [_uv(u, i) for u in m.UV]; return m
def letrero_ala(i, s, arriba, x0, x1, u0, u1): m = calca_ala(s, arriba, x0, x1, u0, u1, 6, 3); m.UV = [_uv(u, i) for u in m.UV]; return m
def letreros():
    m = Malla(); n = m.junta
    for s in (-1, 1):
        n(letrero(0, s, .32, .60, -.030, -.006), letrero(1, s, .02, .48, -.565, -.525), letrero(2, s, 4.02, 4.44, .012, .048), letrero_ala(3, s, True, 1.12, 1.72, .355, .39), letrero_ala(4, s, True, .70, 1.30, .655, .69), letrero_ala(4, s, True, 1.95, 2.55, .655, .69), letrero_ala(9, s, False, 3.55, 3.89, .34, .362))
        n(letrero(5, s, -1.02, -.70, -.42, -.392), letrero(10, s, 1.36, 1.66, -.025, .001))
        n(letrero(8, s, 3.62, 3.95, -.085, .070, 6, 6))
    n(letrero(6, -1, 1.36, 1.66, -.44, -.415), letrero(7, 1, 4.42, 4.60, -.02, .012)); return m
