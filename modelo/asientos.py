# Asientos con todo: cojín de dos piezas con canales y vivo, respaldo contorneado con concha de plástico y bolsa,
# cabecera con sus postes, riel con agujeros, palancas y cinturón de metal. Formas propias.
# Local: x a lo ancho, y arriba, z hacia atrás; el origen es el centro del cojín, a media altura.
from c172 import *
PIL = (.9, .9, .88, 9, .52, 0); VIV = (*lin('#3b2415'), 0, .5, 0); HI = (*lin('#d9c8a4'), 0, .8, 0); CON = (*lin('#34363a'), 18, .55, 0); TELA_ = (*lin('#1b1c1f'), 0, .82, 0); MET = (*lin('#c9ccd0'), 0, .22, .95); MAT = (*lin('#22242a'), 0, .7, 0); ROJ = (*lin('#a3150f'), 0, .4, 0)
def _sup(w, l, alto, W, can, hondo, bol, curva_=0., domo=.012, corte=None, r=.045):
    """altura de la cara buena en (u, v) de -1 a 1: canales al centro, costura y bordes que abrazan"""
    def f(u, v):
        a = abs(u); y = np.full(np.broadcast(u, v).shape, alto, float); y = y + domo * (1 - v ** 2) * np.maximum(0, 1 - (a / .66) ** 2)
        y = y + bol * ss(.66, .86, a) * (1 - ss(.90, 1.06, a) * .7)                                    # orillas
        q = (u / .64 * .5 + .5) * can; y = y - hondo * np.exp(-((q - np.round(q)) / .13) ** 2) * (a < .655) * (np.round(q) > 0) * (np.round(q) < can) * (1 - ss(.74, .95, np.abs(v)))
        y = y - .0085 * np.exp(-((a - .665) / .016) ** 2)                                              # costura con la orilla
        if corte is not None: y = y - .008 * np.exp(-((v - corte) / .018) ** 2) * (a < .68)
        d = np.minimum((1 - a) * w / 2, (1 - np.abs(v)) * l / 2); return y - r * (1 - np.sqrt(np.clip(1 - (1 - np.clip(d / r, 0, 1)) ** 2, 0, 1))) + curva_ * v
    return f
FINO = True
_c0 = caja
def caja(*a, **k): k.setdefault('seg', 2 if FINO else 1); return _c0(*a, **k)
def pieza(w, l, t, a=PIL, can=5, hondo=.0055, bol=.022, corte=None, ancho=None, q=5., nu=54, nv=40, r=.040, domo=.010, vivo=True, comba=None):
    """un cojín acostado: cara buena arriba, canto y abajo. ancho(v): cuánto se angosta; comba(v): cuánto sube a lo largo"""
    an = ancho or (lambda v: 1.); co = comba or (lambda v: 0.); f = _sup(w, l, t / 2, w, can, hondo, bol, 0, domo, corte, r); bo = [.985, .955, .91, .85, .77, .70]; gr = [(k / can * 2 - 1) * .64 for k in range(1, can)] if can else []; ce_ = [x for g in gr for x in (g - .030, g, g + .030)] + [((k + .5) / can * 2 - 1) * .64 for k in range(can)] if can else [-.4, -.2, 0, .2, .4]
    s = np.unique(np.round(np.r_[ce_, .64, .665, .69, -.64, -.665, -.69, 1, -1, bo, [-b for b in bo]] if can else np.r_[ce_, .60, -.60, 1, -1, bo, [-b for b in bo]], 4)); vs = np.unique(np.round(np.r_[np.linspace(-.74, .74, 9 if can else 5), 1, -1, .98, -.98, .94, -.94, .88, -.88, *([corte - .02, corte, corte + .02] if corte is not None else [])], 4))
    x_ = lambda u, v: u * w / 2 * an(v) * (1 - .055 * abs(v) ** q * 1.); z_ = lambda u, v: v * l / 2 * (1 - .045 * abs(u) ** q)
    G = np.array([[(x_(u, v), float(f(np.array(u), np.array(v))) + co(v), z_(u, v)) for u in s] for v in vs]); m = rejilla(G, a, tope=55); m = m if np.concatenate(m.N)[..., 1].mean() > 0 else m.reves()
    pe = [(u, -1.) for u in s] + [(1., v) for v in vs[1:]] + [(u, 1.) for u in s[::-1][1:]] + [(-1., v) for v in vs[::-1][1:-1]]; arr = np.array([(x_(u, v), float(f(np.array(u), np.array(v))) + co(v), z_(u, v)) for u, v in pe]); c = arr.mean(0); R = []
    for d, h in ((0, 0), (.006, -.10), (.008, -.45), (.004, -.80), (-.020, -1.)): e = arr.copy(); n = e[:, [0, 2]] - c[[0, 2]]; n /= np.linalg.norm(n, axis=1)[:, None]; e[:, [0, 2]] += n * d; e[:, 1] = arr[:, 1] + (np.array([co(v) for _, v in pe]) - t / 2 - arr[:, 1]) * -h; R.append(e)
    k = rejilla(np.array(R), a, cv=True, tope=60); T, N = np.concatenate(k.P), np.concatenate(k.N); k = k if ((T.mean(1) - c)[:, [0, 2]] * N.mean(1)[:, [0, 2]]).sum() > 0 else k.reves(); m.junta(k); b = R[-1]; cb = b.mean(0); q_ = malla([[cb, b[i], b[(i + 1) % len(b)]] for i in range(len(b))], a); m.junta(q_ if q_.N[0][..., 1].mean() < 0 else q_.reves())
    if vivo:                                               # vivo en la orilla de arriba y puntadas junto a la costura
        L = arr + (arr - c) * [.012, 0, .012] / 1.; m.junta(tubo(np.vstack([L, L[:1]])[::2 if FINO else 3], .0036, VIV, 6 if FINO else 4, tapas=False))
        for u0 in (-.70, .70, -.63, .63):
            for v in np.arange(-.86, .86, .034) if FINO and can else (): p = [np.array([x_(u0, w_), float(f(np.array(u0), np.array(w_))) + co(w_) + .0010, z_(u0, w_)]) for w_ in (v, v + .020)]; d = np.array([.0009, 0, 0]); m.tri([[p[0] - d, p[1] - d, p[1] + d], [p[0] - d, p[1] + d, p[0] + d]], [[[0, 1, 0]] * 3] * 2, HI)
    return m
def correa(P, w, a=TELA_, g=.0022, lado=(1, 0, 0)):
    """cinta tejida que sigue una ruta; lado: hacia dónde va lo ancho"""
    P = curva(P, 8); L = np.array(lado, float); G = []
    for i, p in enumerate(P):
        t = P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]; t /= np.linalg.norm(t); s = L - t * (L @ t); s /= np.linalg.norm(s); n = np.cross(t, s); G.append([p + s * w / 2 * a_ + n * g * b_ for a_, b_ in ((-1, 0), (-.94, 1), (.94, 1), (1, 0), (.94, -1), (-.94, -1))])
    return rejilla(np.array(G), a, cv=True, tope=40, tapa0=True, tapa1=True)
def hebilla(p, R=None):
    m = Malla(); m.junta(caja((0, .006, 0), (.060, .012, .046), MET, .005), caja((.006, .0135, 0), (.040, .004, .034), MET, .0018), caja((-.034, .004, 0), (.014, .005, .050), MET, .002), caja((.006, .0160, 0), (.026, .001, .012), ROJ, .0004)); return m.mueve(R, p)
def respaldo(w, h, t, a=PIL, angosta=.80, can=5, cabeza=True, w2=.27, h2=.165, bolsa=True, lumbar=.022):
    """parado: su base en el origen, cara buena hacia -z. Regresa la malla sin reclinar"""
    an = lambda v: 1 - (1 - angosta) * ss(-.1, 1, np.array(v)) ** 1.3; co = lambda v: lumbar * math.exp(-((v + .45) / .38) ** 2) - .010 * v; m = pieza(w, h, t, a, can, .0055, .026, .42, an, 6, 54, 46, .042, .008, True, co); R = np.array([[1, 0, 0], [0, 0, 1], [0, -1, 0.]]); m = m.mueve(R, (0, h / 2, 0))
    # concha de atrás, con su canto y la bolsa de mapas
    L = redondea([(-w * .46, .03), (w * .46, .03), (w * .46 * angosta, h * .95), (-w * .46 * angosta, h * .95)], [.05, .05, .09, .09], 8); L = remuestra(L, .03); z0 = t / 2 - .012; fi = [np.c_[desfasa(L, d), np.full(len(L), z0 + dz)] for d, dz in ((-.004, -.012), (0, .004), (.006, .016), (.020, .023), (.045, .026))]; q = rejilla(np.array(fi), CON, cv=True, tope=50); m.junta(q if _cara(q) > 0 else q.reves()); b = fi[-1]; c = b.mean(0); q = malla([[c, b[i], b[(i + 1) % len(b)]] for i in range(len(b))], CON); m.junta(q if q.N[0][..., 2].mean() > 0 else q.reves())
    if bolsa:
        y0, y1, W = .08, .30, w * .36; G = np.array([[(W * u, y0 + (y1 - y0) * f + .010 * f * (1 - u * u) * -1, z0 + .027 + .020 * math.sin(PI * min(1, f * .55 + .12)) * (1 - abs(u) ** 6)) for u in np.linspace(-1, 1, 15)] for f in np.linspace(0, 1, 9)]); q = rejilla(G, MAT); m.junta(q if _cara(q) > 0 else q.reves(), tubo(G[-1], .0045, VIV, 8), tubo(G[:, 0], .003, VIV, 6), tubo(G[:, -1], .003, VIV, 6))
    if cabeza:
        k = pieza(w2, h2, .092, a, 0, 0, .014, None, lambda v: 1 - .07 * v * v, 5, 30, 22, .036, .010, True); k = k.mueve(R, (0, h + .042 + h2 / 2, .004)); m.junta(k)
        for s in (-1, 1): m.junta(tubo([(s * .062, h - .03, .006), (s * .062, h + .070, .006)], .0062, CR, 12), torno([(.0062, 0), (.0135, 0), (.0135, .006), (.0095, .010), (.0062, .010)], (s * .062, h - .004, .006), CON, 'y', 18))
    return m
def _cara(m): T, N = np.concatenate(m.P), np.concatenate(m.N); A = np.linalg.norm(np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]), axis=1); s = N.mean(1)[:, 2]; return float((s * A).sum())
def base_riel(w, l, alto, lado=1):
    """marco de tubo, rieles con agujeros, rodillos, barra para recorrerlo y manivela"""
    m = Malla(); y1, y0 = -.055, -alto; X = w * .36
    for s in (-1, 1):
        m.junta(caja((s * X, y0 + .009, .02), (.036, .018, l + .16), AL, .004), caja((s * X, y0 + .020, .02), (.012, .010, l + .16), AC, .002)); [m.junta(torno([(.0052, .0004), (0, .0004)], (s * X + s * .012, y0 + .018, z), OS, 'y', 8)) for z in np.arange(-l / 2 - .04, l / 2 + .10, .032)]
        m.junta(tubo(curva([(s * X, y1, -l * .43), (s * X, y1 - .004, 0), (s * X, y1, l * .43)], 4), .0125, GR, 12)); [m.junta(tubo([(s * X, y1, z), (s * X, y0 + .045, z + d)], .0105, GR, 10), caja((s * X, y0 + .036, z + d), (.030, .030, .050), CON, .006), torno([(0, -.010), (.013, -.010), (.013, .010), (0, .010)], (s * (X + .017), y0 + .032, z + d), AC, 'x', 14)) for z, d in ((-l * .33, -.02), (l * .33, .03))]
        m.junta(caja((s * (w * .47), y1 - .012, .02), (.012, .075, l * .82), CON, .005))
    for z in (-l * .33, 0, l * .33): m.junta(tubo([(-X, y1, z), (X, y1, z)], .009, GR, 10))
    m.junta(tubo(curva([(-X * .8, y1 - .03, -l * .40), (-X * .8, y1 - .055, -l * .52), (0, y1 - .058, -l * .545), (X * .8, y1 - .055, -l * .52), (X * .8, y1 - .03, -l * .40)], 5), .0068, GR, 10)); x = lado * (w * .485); m.junta(torno([(0, -.006), (.024, -.006), (.026, 0), (.024, .008), (0, .008)], (x + lado * .012, y1 - .010, l * .20), CON, 'x', 24), caja((x + lado * .022, y1 - .010, l * .20 - .034), (.012, .018, .085), CON, .006)); return m
def cinturon(w, z=.13, y=.075, hombro=None):
    """de cadera, abrochado sobre el cojín vacío"""
    m = Malla(); m.junta(correa([(-w * .47, -.03, z + .06), (-w * .43, y * .8, z + .02), (-w * .24, y + .016, z - .06), (-.03, y + .012, z - .10)], .046, lado=(0, 0, 1)), correa([(w * .47, -.03, z + .06), (w * .43, y * .8, z + .02), (w * .22, y + .015, z - .05), (.03, y + .012, z - .10)], .046, lado=(0, 0, 1)), hebilla((.0, y + .010, z - .10))); return m
def banca_n():
    m = Malla()
    for x in (-1, 1): m.junta(pieza(.475, .47, .13, PIL, 4, .0055, .018, None).mueve(rot((1, 0, 0), 5), (x * .243, -.36, .98)), respaldo(.465, .56, .10, PIL, .94, 4, False, bolsa=False, lumbar=.012).mueve(rot((1, 0, 0), 13), (x * .238, -.315, 1.215)), cinturon(.40).mueve(t=(x * .243, -.36, .98)))
    return m
def asiento_n(w=.47, l=.50, h=.60, alto=.225, recl=11, can=5, lado=1, cint=True, w2=.27, brazos=False, base=True, bolsa=True, cabeza=True, angosta=.80):
    m = pieza(w, l, .135, PIL, can, .0055, .022, -.30, None, 5, 54, 42, .045, .010, True, lambda v: -.020 * ss(-.55, -1, np.array(v)) - .006 * v).mueve(rot((1, 0, 0), 5)); m.junta(respaldo(w * .98, h, .10, PIL, angosta, can, cabeza, w2, bolsa=bolsa).mueve(rot((1, 0, 0), recl), (0, .045, l / 2 + .012)))
    if base: m.junta(base_riel(w, l, alto, lado))
    for s in (-1, 1): m.junta(torno([(0, -.007), (.030, -.007), (.034, 0), (.030, .008), (0, .008)], (s * w * .505, .010, l / 2 - .005), CON, 'x', 24), torno([(0, 0), (.009, 0), (.009, .012), (0, .012)], (s * w * .505, .010, l / 2 - .005), AC, 'x', 14))
    if cint: m.junta(cinturon(w))
    if brazos:
        for s in (-1, 1): m.junta(pieza(.058, .34, .042, PIL, 0, 0, 0, None, None, 4, 16, 20, .018, .003, True).mueve(t=(s * (w / 2 + .036), .205, .03)), caja((s * (w / 2 + .036), .172, .05), (.040, .026, .28), CON, .008), caja((s * (w / 2 + .036), .070, .16), (.034, .20, .060), CON, .010))
    return m
if __name__ == '__main__': q = asiento_n(); print(sum(len(p) for p in q.P))
