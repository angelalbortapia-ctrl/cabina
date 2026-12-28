# python3 modelo/linea.py -> vuela/modelo/campo.bin : avión de línea de un pasillo, genérico y sin marcas (37.6 m), para plataformas y tráfico.
# Proporciones de un bimotor de este tamaño. Código 1 = color de la aerolínea. Origen: en el suelo, a la mitad del avión; nariz hacia -z.
import os; from base import *
BL = (*lin('#eceeef'), 0, .32, 0); GR = (*lin('#b4bac0'), 0, .4, .1); GO = (*lin('#6f757b'), 0, .5, .3); NE = (*lin('#15181c'), 0, .25, 0); VI = (*lin('#1a222b'), 0, .12, 0); LL = (*lin('#1b1c1d'), 0, .85, 0); CO = (.9, .9, .9, 1, .32, 0); PZ = (*lin('#8a9096'), 0, .5, 0); RO = (*lin('#c9ccd0'), 0, .22, .85)
Y0 = 3.75; R = 1.975
S_ = np.array([[-18.8, .05, -.62, .05], [-18.45, .52, -.55, .50], [-17.8, 1.0, -.42, .95], [-16.8, 1.45, -.24, 1.42], [-15.6, 1.76, -.08, 1.78], [-14.2, 1.94, 0, 1.96], [-12.5, R, .02, 2.05], [6.5, R, .02, 2.05], [9.5, 1.88, .18, 1.90], [12.5, 1.52, .52, 1.52], [15.2, 1.02, .92, 1.03], [17.4, .52, 1.26, .55], [18.8, .16, 1.46, .20]])
W, YC, HH = [Pchip(S_[:, 0], S_[:, i]) for i in (1, 2, 3)]
def pt(z, t): return np.array([float(W(z)) * math.sin(t), Y0 + float(YC(z)) + float(HH(z)) * math.cos(t), z])
def nor(z, t): a = pt(z + .05, t) - pt(z - .05, t); b = pt(z, t + .02) - pt(z, t - .02); n = np.cross(b, a); n /= np.linalg.norm(n); return n if n @ (pt(z, t) - np.array([0, Y0 + float(YC(z)), z])) > 0 else -n
def parche(z0, z1, t0, t1, a, h=.012, nz=1, nt=1): G = [[pt(z, t) + nor(z, t) * h for t in np.linspace(t0, t1, nt + 1)] for z in np.linspace(z0, z1, nz + 1)]; m = rejilla(np.array(G), a, tope=80); c = np.concatenate(m.P).reshape(-1, 3).mean(0); n = np.concatenate(m.N).reshape(-1, 3).mean(0); return m if n @ (c - np.array([0, Y0, c[2]])) > 0 else m.reves()
def perfil(c, g, n=9): x = (1 - np.cos(np.linspace(0, PI, n))) / 2; y = 5 * g * (.2969 * np.sqrt(x) - .126 * x - .3516 * x ** 2 + .2843 * x ** 3 - .1036 * x ** 4); return [(u * c, v * c) for u, v in zip(x[::-1], y[::-1])] + [(u * c, -v * c * .8) for u, v in zip(x[1:-1], y[1:-1])]
def ala(L, a, vert=False):
    """L: [(x, y, z del borde de ataque, cuerda, grueso)]"""
    G = [[(x, y + v, z + u) if not vert else (v, y, z + u) for u, v in perfil(c, g)] for x, y, z, c, g in L]; return rejilla(np.array(G), a, cv=True, tope=50, tapa0=True, tapa1=True)
def fino(det=1, tren=1):
    m = Malla(); n = m.junta; zs = [-18.8, -18.6, -18.2, -17.6, -16.8, -15.8, -14.6, -13, 0, 6.5, 9, 11, 13, 15, 17, 18.3, 18.8] if det else [-18.8, -17.8, -15.6, -13, 6.5, 11, 15, 18.8]; k = 24 if det else 12
    G = np.array([[pt(z, t) for t in np.arange(k) / k * 2 * PI] for z in zs]); n(rejilla(G, BL, cv=True, tope=60, tapa0=True, tapa1=True)); n(ala([(0, Y0 + 1.6, 9.6, 7.8, .02), (0, Y0 + 2.6, 11.3, 6.0, .10), (0, Y0 + 7.55, 15.4, 2.75, .10)], CO, True), rejilla(np.array([[pt(z, t) + nor(z, t) * .02 for t in np.linspace(-1.35, 1.35, 9)] for z in (11.6, 13.5, 15.4, 17.4)]), CO, tope=80))
    for s in (-1, 1):
        n(ala([(s * 1.2, Y0 - 1.05, -5.4, 7.4, .13), (s * 6.1, Y0 - .62, -2.2, 4.2, .12), (s * 16.6, Y0 + .32, 3.7, 1.5, .10)], GR), ala([(s * 16.6, Y0 + .32, 3.7, 1.5, .10), (s * 17.3, Y0 + .75, 4.2, 1.2, .09), (s * 17.75, Y0 + 2.6, 5.4, .55, .08)], CO), ala([(s * .5, Y0 + 1.25, 13.2, 3.6, .10), (s * 6.1, Y0 + 1.75, 16.3, 1.35, .09)], GR))
        c = np.array([s * 5.75, Y0 - 1.95, -4.4]); e = 28 if det else 12
        n(torno([(.80, -2.2), (1.06, -2.38), (1.18, -2.25), (1.22, -1.4), (1.20, 0), (1.02, 1.3), (.90, 1.55)], c, BL, 'z', e, 40), torno([(.80, -2.2), (1.06, -2.385), (1.12, -2.33)], c, RO, 'z', e, 60), torno([(.80, -2.2), (.78, -1.7), (0, -1.7)], c, NE, 'z', e, 40), torno([(.88, 1.5), (.62, 1.6), (.40, 2.3), (.05, 2.7)], c, GO, 'z', e, 40), ala([(s * 5.75, Y0 - 1.0, -4.9, 4.4, .06), (s * 5.7, Y0 - .55, -3.4, 4.4, .06)], BL))
        if det:
            n(torno([(.0, -2.02), (.12, -1.98), (.20, -1.72)], c, (*lin('#d8dadc'), 0, .4, 0), 'z', 12))
            for z in np.arange(-12.6, 10.4, .533):
                if not (-3.2 < z < -2.8): n(parche(z - .12, z + .12, s * 1.255, s * 1.42, VI))
            for z, w in ((-14.7, .42), (11.9, .40)): n(*[parche(a, b, s * t0, s * t1, PZ, .008) for a, b, t0, t1 in ((z - w, z - w + .05, 1.10, 1.92), (z + w - .05, z + w, 1.10, 1.92), (z - w, z + w, 1.10, 1.125), (z - w, z + w, 1.895, 1.92))])
            for a, b, t0, t1 in ((-17.55, -16.95, .08, .62), (-17.35, -16.55, .70, 1.05), (-16.85, -16.2, .80, 1.08)): n(parche(a, b, s * t0, s * t1, VI, .015, 3, 3))
            for x, z, l in ((3.2, 1.4, 2.6), (8.2, 2.6, 2.2), (11.6, 3.8, 1.8)): n(bola((s * x, Y0 - .98 + (x - 1.2) * .085 - .18, z), (.16, .22, l / 2), GR, 10, 6))
            n(bola((s * 16.9, Y0 + .38, 4.0), (.10, .07, .25), (*lin('#b01810' if s < 0 else '#0e8f3e'), 0, .1, 0), 8, 5))
        if not tren: continue
        n(tubo([(s * 3.0, Y0 - 1.0, 1.5), (s * 3.75, .60, 1.6)], [.16, .12], RO, 10 if det else 6))
        for d in (-.40, .40): n(torno([(.0, -.18), (.32, -.18), (.52, -.17), (.585, -.09), (.585, .09), (.52, .17), (.32, .18), (0, .18)], (s * 3.79 + d, .585, 1.6), LL, 'x', 18 if det else 8, 40))
        n(torno([(.0, -.12), (.22, -.12), (.37, -.07), (.37, .07), (.22, .12), (0, .12)], (s * .24, .37, -11.1), LL, 'x', 16 if det else 8, 40))
    if tren: n(tubo([(0, Y0 - 1.6, -11.4), (0, .40, -11.1)], [.12, .08], RO, 8))
    n(parche(-6.2, 3.4, 2.35, 2 * PI - 2.35, GR, .28, 6, 6))
    return m
if __name__ == '__main__':
    P = {'lin': fino(1), 'linl': fino(0), 'linv': fino(1, 0)}; ruta = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'vuela', 'modelo', 'campo.bin'); s = sombra([P['lin'], P['linl'], P['linv']], [P['linl']], 32, 3., .03); c = exporta(ruta, {'lin': (P['lin'], s[0]), 'linl': (P['linl'], s[1]), 'linv': (P['linv'], s[2])}); print({k: d['c'] // 3 for k, d in c['piezas'].items()}, os.path.getsize(ruta.replace('.bin', '.z')))
