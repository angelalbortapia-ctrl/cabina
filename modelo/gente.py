# Piloto e instructor: formas fundidas propias, sentados. Ropa, piel y pelo van en mallas aparte para que los bordes queden limpios.
from base import *
from mano import funde
PIEL, PIEL2 = lin('#b98a68'), lin('#8f6548'); NE_ = lin('#1a1815')
def cuerpo(x, z0=.17, y0=-.335, piel=PIEL, camisa='#e4e7ea', pant='#26303f', pelo='#1c1612', gorra=None, volante=True, lado=1):
    p = lambda a, b, c: np.array([x + a, y0 + b, z0 + c]); m = Malla(); TEL = lambda h: (*lin(h), 16, .9, 0); PI_ = (*piel, 13, .55, 0)
    def pon(L, a, paso, k, arr=0., extra=None):
        v, f, n = funde(L, paso, k, extra)
        if arr: o = arr * (np.sin(v[:, 1] * 95 + v[:, 0] * 60) + np.sin(v[:, 1] * 53 - v[:, 2] * 80 + 1.) * .8 + np.sin(v[:, 0] * 120 + v[:, 1] * 31) * .5); v = v + n * o[:, None]
        q = v[f]; m.tri(q, suaves(q, 80) if arr else n[f], a)
    man = []; ant = []; pie = []
    tor = [(p(-.055, .10, .07), p(.055, .10, .07), .105, .105), (p(-.06, .24, .085), p(.06, .24, .085), .100, .100), (p(-.075, .36, .09), p(.075, .36, .09), .105, .105), (p(-.135, .448, .10), p(.135, .448, .10), .062, .062), (p(0, .45, .09), p(0, .505, .078), .075, .060)]; pan = [(p(-.06, .055, .065), p(.06, .055, .065), .108, .108)]
    for s in (-1, 1):
        ho, co = p(s * .178, .440, .10), p(s * .228, .225, .02); mu = p(s * .118, .150, -.545) if volante else p(s * .115, .182, -.225); d = mu - co; tor += [(ho, co, .056, .050), (co, co + d * .16, .050, .048)]; ant += [(co, co + d * .45, .041, .038), (co + d * .45, mu, .038, .027)]
        u = d / np.linalg.norm(d); w = np.array([1., 0, 0]); ant.append((mu, mu + u * .055, .028, .030))      # palma y dedos relajados
        for i, q in enumerate((-.024, -.008, .008, .023)): a = mu + u * .060 + w * q; b = a + u * .042 + [0, -.006, 0]; ant += [(a, b, .0098, .0090), (b, b + u * .018 + [0, -.022, 0], .0090, .0080)]
        a = mu + u * .018 - w * s * .024; ant.append((a, a + u * .045 - w * s * .010 + [0, -.008, 0], .0115, .0092))
        pan += [(p(s * .085, .055, .02), p(s * .115, .088, -.40), .086, .066), (p(s * .115, .088, -.40), p(s * .10, -.20, -.675), .060, .048)]; pie += [(p(s * .10, -.235, -.690), p(s * .10, -.240, -.815), .042, .034)]
    pon(tor, TEL(camisa), .0125, .010, .0016); pon(pan, TEL(pant), .0140, .010, .0016); pon(ant, PI_, .0062, .0045); pon(pie, (*NE_, 0, .35, 0), .010, .006)
    c = p(0, .690, .022); q = lambda a, b, d: c + [a, b, d]; cra = [(q(0, .035, -.010), q(0, .030, .028), .0790, .0800)]
    cara = cra + [(q(-.020, -.020, -.040), q(.020, -.020, -.040), .046, .046), (q(0, -.078, -.066), q(0, -.074, -.050), .0235, .032), (q(-.026, -.066, -.030), q(.026, -.066, -.030), .030, .030), (q(0, .018, -.052), q(0, .004, -.052), .050, .046), (q(-.034, -.045, .000), q(.034, -.045, .000), .034, .034), (q(0, -.050, .020), p(0, .500, .080), .045, .050), (q(0, -.004, -.088), q(0, -.022, -.100), .0085, .0110), (q(-.013, -.050, -.084), q(.013, -.050, -.084), .0085, .0085)] + [(q(s * .0790, .004, .010), q(s * .0815, -.022, .006), .0125, .0095) for s in (-1, 1)]
    pon(cara, PI_, .0056, .0062)
    def corta(X, D):  # pelo: el cráneo un poco más grande, cortado en la frente, las patillas y la nuca
        Y = X - c; fr = np.maximum(-(Y[..., 1] - .062) - np.clip((Y[..., 2] + .040) * 2.6, 0, .150), -.030 - Y[..., 1] * 0 - (Y[..., 1] + .062)); return np.maximum(D, fr)
    pon([(a, b, r + .0075, t + .0075) for a, b, r, t in cra] + [(q(0, -.030, .048), q(0, -.040, .050), .052, .048)], (*lin(pelo), 13, .75, 0), .0060, .004, 0, corta)
    cab = q(0, .010, .010); nz = (*lin('#141517'), 0, .5, 0)   # audífonos con micrófono y lentes
    m.junta(tubo([cab + [.0905 * math.cos(t), .012 + .1130 * math.sin(t), .008] for t in np.linspace(-.05, PI + .05, 26)], .0065, nz, 10))
    for s in (-1, 1): m.junta(torno([(.0, .0265), (.017, .0265), (.0270, .0200), (.0300, .0100), (.0310, -.001), (.0290, -.008), (.0200, -.010), (0, -.010)], (0, 0, 0), (*lin('#2c5a48'), 0, .45, 0), 'x', 28, 40).mueve(np.diag([1, 1.18, 1.]) @ rot((0, 1, 0), 0 if s > 0 else 180), cab + [s * .0850, -.010, .008]))
    m.junta(tubo(curva([cab + [lado * .100, -.02, -.005], cab + [lado * .088, -.055, -.06], cab + [lado * .035, -.062, -.105]], 6), .0028, nz, 8), bola(cab + [lado * .030, -.062, -.107], (.012, .009, .009), (*lin('#0c0c0d'), 0, .95, 0), 14, 10))
    G = lambda t, y: cab + [.0815 * math.sin(t), y, .006 - .1010 * math.cos(t)]; le = (.010, .010, .013, 0, .07, 0)
    for s in (-1, 1): t = np.linspace(.12, .78, 12) * s; m.junta(rejilla(np.array([[G(a, .021 - .004 * abs(a)), G(a, -.017 + .010 * abs(abs(a) - .45))] for a in t]), le), tubo([G(a, .021 - .004 * abs(a)) for a in t], .0016, nz, 6), tubo([G(a, .016) for a in np.linspace(.78, 1.70, 8) * s], .0018, nz, 6))
    m.junta(tubo([G(a, .014) for a in (-.12, 0, .12)], .0016, nz, 6))
    if gorra:
        g = (*lin(gorra), 16, .85, 0); v, f, n = funde([(a, b, r + .0125, t + .0125) for a, b, r, t in cra], .0062, .004, lambda X, D: np.maximum(D, -(X[..., 1] - c[1] - .052))); m.tri(v[f], n[f], g); m.junta(caja(c + [0, .055, -.118], (.120, .005, .085), g, .0024, rot((1, 0, 0), -8)))
    return m
