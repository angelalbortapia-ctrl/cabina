# python3.11 cabina.py ver salida.png vista [muestras] | python3.11 cabina.py exporta
# El cuerpo de la cabina del 737: ventanas, forro, parasol, consolas, asientos, volantes y pedales. Medidas en metros y en los ejes
# de Unity (x derecha, y arriba, z adelante); el piso está en y=0 y el ojo del capitán en OJO. No copia ningún modelo: son medidas a ojo de fotos.
import bpy, bmesh, sys, os, math, random, numpy as np; from mathutils import Vector, Matrix; from mathutils import noise as RU
AQ = os.path.dirname(os.path.abspath(__file__)); SAL = AQ + '/salida'; ART = AQ + '/../Assets/Arte/Cabina'; OJO = (-.53, 1.2, .04); random.seed(5)
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; U = lambda p: Vector((p[0], p[2], p[1])); BM = {}
lin = lambda s: tuple(((int(s[i:i + 2], 16) / 255 + .055) / 1.055) ** 2.4 for i in (1, 3, 5))
# nombre: color, aspereza, grano (escala, fuerza), variación de tono
TELA = dict(forro=('#8b8f8c', .72, (700, .045), .07), oscuro=('#26292c', .62, (1100, .07), .10), parasol=('#1c1d1f', .86, (420, .20), .12), gris=('#565b61', .55, (1300, .05), .08), piso=('#2b2c2e', .92, (700, .3), .25), borrega=('#b9a583', .97, (260, 1.), .22), cuero=('#2a2624', .58, (520, .28), .15), cinta=('#33373b', .85, (1500, .3), .08), metal=('#a7a9aa', .32, (300, .03), .06), goma=('#121314', .8, (800, .2), .1), volante=('#17181a', .48, (1400, .07), .08), blanco=('#c9c8c1', .5, (900, .06), .05), rojo=('#a31d18', .45, (900, .05), .05), cobre=('#c8703a', .5, (900, .05), .04))
def bm(m): return BM.setdefault(m, bmesh.new())
def mete(m, q, T=None, cara=True):
    if T is not None: bmesh.ops.transform(q, matrix=T, verts=q.verts)
    for v in q.verts: v.co = U(v.co)
    if cara is True or cara == 'arriba':
        q.normal_update(); bmesh.ops.recalc_face_normals(q, faces=q.faces); q.normal_update()
        if cara == 'arriba' and sum(f.normal.z * f.calc_area() for f in q.faces) < 0: bmesh.ops.reverse_faces(q, faces=q.faces)
    else:   # superficies abiertas: siempre viendo hacia adentro
        q.normal_update(); c = U(cara if isinstance(cara, (tuple, Vector)) else (0, 1.05, .1)); mal = [f for f in q.faces if f.normal.dot(c - f.calc_center_median()) < 0]; bmesh.ops.reverse_faces(q, faces=mal)
    me = bpy.data.meshes.new('t'); q.to_mesh(me); q.free(); bm(m).from_mesh(me); bpy.data.meshes.remove(me)
giro = lambda a, e: Matrix.Rotation(a, 4, e)
def caja(m, p, t, bi=.006, R=None, seg=3):
    q = bmesh.new(); bmesh.ops.create_cube(q, size=1); bmesh.ops.scale(q, vec=t, verts=q.verts); b = min(bi, min(t) * .47); b > 0 and bmesh.ops.bevel(q, geom=q.edges[:], offset=b, segments=seg, affect='EDGES'); mete(m, q, Matrix.Translation(p) @ (R or Matrix()))
def tubo(m, P, r, n=20, ap=1., cierra=True):
    """tubo por una curva suave que pasa por los puntos; r puede ser una lista; ap aplasta la sección"""
    P = [Vector(p) for p in P]; rs = r if isinstance(r, (list, tuple)) else [r] * len(P); Q, Rr = [], []; pas = 8 if len(P) > 2 else 1
    for i in range(len(P) - 1):
        a, b, c, d = P[max(0, i - 1)], P[i], P[i + 1], P[min(len(P) - 1, i + 2)]
        for k in range(pas): t = k / pas; Q.append(.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3)); Rr.append(rs[i] + (rs[i + 1] - rs[i]) * t)
    Q.append(P[-1]); Rr.append(rs[-1]); q = bmesh.new(); A = []; arr = None
    for i, p in enumerate(Q):
        d = (Q[min(i + 1, len(Q) - 1)] - Q[max(i - 1, 0)]).normalized(); arr = (Vector((0, 0, 1)) if abs(d.z) < .9 else Vector((1, 0, 0))) if arr is None else arr; e = (arr - d * arr.dot(d)).normalized(); arr = e; f = d.cross(e); A.append([q.verts.new(p + (e * math.cos(6.28318531 * k / n) + f * math.sin(6.28318531 * k / n) * ap) * Rr[i]) for k in range(n)])
    for a, b in zip(A, A[1:]): [q.faces.new((a[k], a[(k + 1) % n], b[(k + 1) % n], b[k])) for k in range(n)]
    if cierra: q.faces.new(A[0][::-1]); q.faces.new(A[-1])
    mete(m, q)
def torno(m, p, perf, eje=(0, 1, 0), n=40):
    q = bmesh.new(); A = [[q.verts.new((r * math.cos(6.28318531 * i / n), r * math.sin(6.28318531 * i / n), h)) for i in range(n)] for r, h in perf]; [q.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i])) for a, b in zip(A, A[1:]) for i in range(n)]; q.faces.new(A[0]); q.faces.new(A[-1]); mete(m, q, Matrix.Translation(p) @ Vector(eje).to_track_quat('Z', 'Y').to_matrix().to_4x4())
def malla(m, F, cara=False, grueso=0):
    """superficie por filas de puntos"""
    q = bmesh.new(); A = [[q.verts.new(p) for p in f] for f in F]
    for a, b in zip(A, A[1:]):
        for i in range(len(a) - 1):
            v = (a[i], a[i + 1], b[i + 1], b[i])
            if len({tuple(round(c, 5) for c in x.co) for x in v}) > 2:
                try: q.faces.new(v)
                except ValueError: pass
    bmesh.ops.remove_doubles(q, verts=q.verts, dist=1e-5); mete(m, q, None, cara)
def cojin(m, p, t, R=None, redon=.05, pelo=0., hunde=0., cuad=0):
    """almohada: caja muy redondeada, con hundido al centro, costuras y pelo de borrega"""
    q = bmesh.new(); bmesh.ops.create_cube(q, size=1); bmesh.ops.subdivide_edges(q, edges=q.edges[:], cuts=26 if pelo else 18, use_grid_fill=True)
    for v in q.verts:
        c = v.co * 2; w = Vector((c.x * t[0] / 2, c.y * t[1] / 2, c.z * t[2] / 2)); lim = Vector([max(0, t[i] / 2 - redon) for i in range(3)]); k = Vector([max(-lim[i], min(lim[i], w[i])) for i in range(3)]); d = w - k; v.co = k + (d.normalized() * redon if d.length > 1e-6 else d)
        if hunde and c.y > .5: v.co.y -= hunde * math.cos(min(1, abs(c.x)) * 1.5708) * math.cos(min(1, abs(c.z)) * 1.5708)
        if cuad and c.y > .5: v.co.y -= .006 * max(0, 1 - abs((c.z * cuad) % 1 - .5) * -2 - 1) if False else .007 * math.exp(-(((c.z * cuad / 2 + .5) % 1 - .5) * t[2] / cuad / .006) ** 2)
        if pelo: s = Vector(v.co) * 38 + Vector(p) * 7; v.co += (d.normalized() if d.length > 1e-6 else Vector((0, 1, 0))) * pelo * (RU.noise(s) + .6 * RU.noise(s * 2.3))
    mete(m, q, Matrix.Translation(p) @ (R or Matrix()))

# ---------- ventanas: seis vidrios planos, como los del 737 ----------
A = [(0, 1.0, 1.42), (.68, .99, 1.20), (1.12, .985, .60), (1.30, 1.04, -.04)]; B = [(0, 1.505, 1.00), (.56, 1.505, .86), (.90, 1.50, .36), (1.04, 1.475, -.12)]; VID = bmesh.new()
def marco(a, b, c, d, s, i):
    """del cuadro completo al hueco de esquinas redondas, el canto hacia afuera, el sello y el vidrio"""
    e = [Vector((s * p[0], p[1], p[2])) for p in (a, b, c, d)]; ctr = sum(e, Vector()) / 4; no = (e[1] - e[0]).cross(e[3] - e[0]).normalized(); no = no if no.dot(ctr - Vector((0, 1.1, .1))) > 0 else -no; ins = [.030, .034, .034, .030] if i else [.030, .034, .034, .022]; L = []; n = len(e)
    for k in range(4): p, q = e[k], e[(k + 1) % 4]; u = (q - p).normalized(); w = no.cross(u); w = w if w.dot(ctr - p) > 0 else -w; L.append((p + w * (.040 if k == 2 else .034 if k == 0 else .036), u))
    def cruza(l1, l2): p, u = l1; q, v = l2; w = no.cross(v); t = (q - p).dot(w) / u.dot(w); return p + u * t
    I = [cruza(L[(k - 1) % 4], L[k]) for k in range(4)]; r = .075; ani, fue = [], []; m = 10
    for k in range(4):
        p, pa, pb = I[k], I[k - 1], I[(k + 1) % 4]; u, v = (pa - p).normalized(), (pb - p).normalized(); s1, s2 = p + u * r, p + v * r
        for j in range(m + 1): t = j / m; ani.append(s1 * (1 - t) ** 2 + p * 2 * t * (1 - t) + s2 * t * t); fue.append(e[k] if 0 < j < m else e[k] + (0 * u))
        M_ = 8; 
        for j in range(1, M_): t = j / M_; ani.append(s2.lerp(pb + (p - pb).normalized() * r, t)); fue.append(e[k].lerp(e[(k + 1) % 4], t))
    ci = lambda L_: L_ + [L_[0]]; de = ani; hac = lambda f, h: [ctr + (p - ctr) * f + no * h for p in de]
    den = tuple(ctr - no * .25); malla('forro', [ci(fue), ci([p.lerp(q, .82) for p, q in zip(fue, de)])]); malla('forro', [ci([p.lerp(q, .82) for p, q in zip(fue, de)]), ci(hac(1, .004)), ci(hac(.992, .014)), ci(hac(.988, .034))], den); malla('goma', [ci(hac(.988, .034)), ci(hac(.972, .036)), ci(hac(.966, .044))], den)
    q = bmesh.new(); q.faces.new([q.verts.new(p) for p in hac(.97, .042)]); [setattr(v, 'co', U(v.co)) for v in q.verts]; me = bpy.data.meshes.new('v'); q.to_mesh(me); q.free(); VID.from_mesh(me)
    # tornillos del marco
    for k in range(0, len(de), 3): p = fue[k].lerp(de[k], .52) - no * .0005; torno('metal', p, [(.0036, 0), (.0036, .0008), (.0028, .0014)], tuple(-no), 10)
for s in (-1, 1): [marco(A[i], A[i + 1], B[i + 1], B[i], s, i) for i in range(3)]

# ---------- forro: antepecho, costados, techo y mamparo ----------
Z1 = -1.25; mez = lambda a, b, t: tuple(a[i] + (b[i] - a[i]) * t for i in range(3))
for s in (-1, 1):
    e = lambda p: (s * p[0], p[1], p[2])
    # costado atrás de la ventana, curvo como el fuselaje
    F = []; lado = lambda y: 1.42 - .10 * (max(0, .75 - y) / .75) ** 2 - .50 * max(0, (y - .75) / 1.05) ** 1.9
    for y in list(np.linspace(0, .6, 5)) + list(np.linspace(.6, 1.04, 5))[1:] + list(np.linspace(1.04, 1.475, 7))[1:]:
        u = max(0, (y - 1.04) / .435); zf = -.04 - .08 * u; xf = 1.30 - .26 * u if y > 1.04 else 1.313 - .013 * (y - .6) / .44 if y > .6 else 1.261 + .052 * y / .6; F.append([e((xf + (lado(y) - xf) * min(1, k / 4), y, zf + (Z1 - zf) * k / 12)) for k in range(13)])
    malla('forro', F)
    # de la ventana al piso, por delante
    for i in range(3): malla('forro' if i == 2 else 'oscuro', [[e(mez(A[i], A[i + 1], k / 6)) for k in range(7)], [e((lambda p: (p[0] * 1.01, .60, p[2]))(mez(A[i], A[i + 1], k / 6))) for k in range(7)], [e((lambda p: (p[0] * .97, 0, p[2] * .98))(mez(A[i], A[i + 1], k / 6))) for k in range(7)]])
    # techo: de las cabezas de las ventanas a la orilla del tablero de arriba
    fu = [mez(B[0], B[1], k / 8) for k in range(8)] + [mez(B[1], B[2], k / 8) for k in range(8)] + [mez(B[2], B[3], k / 8) for k in range(8)] + [(1.04 + (lado(1.475) - 1.04) * min(1, k / 4), 1.475, -.12 + (Z1 + .12) * k / 12) for k in range(13)]
    de = [(.385 * k / 8, 1.468, .618) for k in range(8)] + [(.385, 1.468 + .277 * k / 16, .618 - .578 * k / 16) for k in range(16)] + [(.385, 1.745 + .065 * k / 12, .040 + (Z1 - .040) * k / 12) for k in range(13)]
    H = []
    for j in range(9): t = j / 8; H.append([e((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + .055 * math.sin(math.pi * t) * min(1, abs(a[0]) / .5), a[2] + (b[2] - a[2]) * t)) for a, b in zip(fu, de)])
    malla('forro', H)
    # juntas del forro
    for k in (24, 28): tubo('oscuro', [H[j][k] for j in range(9)], .0022, 8)
    # agarradera, lámpara de lectura y salida de aire
    tubo('volante', [e((1.02, 1.60, -.20)), e((.985, 1.555, -.22)), e((.985, 1.545, -.32)), e((.985, 1.555, -.42)), e((1.02, 1.60, -.44))], .011, 14); torno('volante', e((.78, 1.60, .05)), [(.034, .03), (.034, 0), (.030, -.03), (.018, -.045)], e((-.25, -1, .1))[:3], 28); torno('blanco', e((.772, 1.553, .055)), [(.020, 0), (.018, -.004)], e((-.25, -1, .1)), 24)
    torno('goma', e((1.27, .90, .30)), [(.040, 0), (.040, .014), (.030, .020), (.026, .008)], e((-1, .1, -.1)), 32)
malla('forro', [[(x, 1.745 + .065 * k / 8, .040 + (Z1 - .040) * k / 8) for x in (-.385, -.2, 0, .2, .385)] for k in range(9)])
# tablero de arriba, parte de atrás: marco y módulos ciegos con tornillos
for j, (z0, w) in enumerate(((-.17, .33), (-.52, .33))): caja('gris', (0, 1.752 + .0185 * j, z0), (.70, .016, w), .003, giro(math.radians(2.9), 'X')); [torno('metal', (sx * .335, 1.744 + .0185 * j, z0 + sz * (w / 2 - .02)), [(.004, 0), (.004, -.0025)], (0, 1, 0), 10) for sx in (-1, 0, 1) for sz in (-1, 1)]
for j in range(5):
    for k in range(9): torno('goma', (-.28 + k * .07, 1.762 + j * .0026, -.41 - j * .052), [(.010, 0), (.010, -.007), (.007, -.018)], (0, 1, 0), 14); caja('blanco', (-.28 + k * .07, 1.7550 + j * .0026, -.41 - j * .052), (.002, .0012, .010), 0)
for x in (-.34, .34): caja('gris', (x * 1.10, 1.612, .328), (.030, .045, .665), .006, giro(math.radians(25.2), 'X'))
for y, z in ((1.768, .030), (1.480, .628)): caja('gris', (0, y, z), (.77, .040, .035), .008)
# mamparo y puerta
malla('forro', [[(x, y, Z1) for x in np.linspace(-1.42, 1.42, 25)] for y in np.linspace(0, 1.90, 15)]); caja('forro', (0, .92, Z1 + .02), (.62, 1.78, .03), .012); [caja('gris', (x, .93, Z1 + .03), (.035, 1.86, .05), .008) for x in (-.335, .335)]; torno('metal', (.23, .95, Z1 + .035), [(.026, 0), (.026, .012), (.020, .03), (.028, .05), (.024, .06)], (0, 0, 1), 28); caja('oscuro', (0, 1.50, Z1 + .037), (.05, .05, .01), .004); caja('forro', (0, .30, Z1 + .037), (.46, .40, .008), .004)
# piso con rieles
malla('piso', [[(x, 0, z) for x in np.linspace(-1.42, 1.42, 9)] for z in np.linspace(Z1, 1.42, 9)])
for s in (-1, 1): [caja('metal', (s * .53 + d, .006, -.18), (.030, .012, .92), .003) for d in (-.17, .17)]; caja('goma', (s * .53, .004, .50), (.42, .010, .42), .004)

# ---------- parasol, laterales del tablero y cuerpo del pedestal ----------
PT, PM = (0, .74, .84), (0, 1.06, .78)
def perfil(x):
    """corte del parasol a esa distancia del centro: labio acolchado, cubierta y cara de abajo"""
    a = abs(x); c = max(0, (a - .42) / .50); fin = max(0, (a - .80) / .12); zl = .770 + .02 * c + .05 * c ** 3 + .13 * (1 - math.sqrt(max(0, 1 - fin * fin))); yt = 1.128 - .012 * c - .02 * c ** 3; zf = 1.36 - .34 * (a / .92) ** 2; return [(x, .985, zl + .10), (x, .990, zl + .035), (x, 1.000, zl + .012), (x, 1.012, zl + .012) , (x, yt - .022, zl + .012), (x, yt - .016, zl - .012), (x, yt - .006, zl - .018), (x, yt + .006, zl - .004), (x, yt + .008, zl + .03), (x, yt + .004, zl + .16), (x, yt - .015, zf - .08), (x, yt - .06, zf)]
malla('parasol', [perfil(x) for x in [math.copysign(.92 * (1 - (1 - abs(t)) ** 1.35), t) for t in np.linspace(-1, 1, 81)]], 'arriba')
for s in (-1, 1):
    e = lambda p: (s * p[0], p[1], p[2]); zz = .772
    # mandos a los lados del control del automático: fallas, incendio y el selector de las pantallas
    caja('gris', e((.545, 1.058, zz)), (.235, .080, .012), .003, giro(math.radians(6), 'X')); caja('rojo', e((.475, 1.076, zz - .010)), (.052, .024, .014), .003); caja('cobre', e((.475, 1.045, zz - .010)), (.052, .024, .014), .003)
    for x, r in ((.545, .014), (.612, .014)): torno('blanco', e((x, 1.052, zz - .006)), [(r + .003, 0), (r + .003, -.005), (r, -.007), (r, -.017), (r * .7, -.019)], (0, 0, 1), 28)
    [caja('oscuro', e((.525 + k * .026, 1.084, zz - .009)), (.017, .012, .010), .002) for k in range(5)]
    # cara lateral del tablero, entre las pantallas y la ventana
    p0, p1 = (.603, .906, .884), (1.115, .955, .62); q0, q1 = (.603, .574, .796), (1.13, .574, .56); malla('gris', [[e(mez(p0, p1, k / 8)) for k in range(9)], [e(mez(q0, q1, k / 8)) for k in range(9)]]); malla('oscuro', [[e(mez((.603, .99, .88), (1.115, .985, .62), k / 8)) for k in range(9)], [e(mez(p0, p1, k / 8)) for k in range(9)]])
    n_ = Vector(e((-.45, .22, -.87))).normalized(); R = n_.to_track_quat('Y', 'Z').to_matrix().to_4x4()
    for t, v, k in ((.22, .30, 0), (.22, .70, 0), (.70, .5, 1), (.45, .22, 2), (.45, .55, 2), (.45, .82, 3)):
        c = Vector(e(mez(mez(p0, p1, t), mez(q0, q1, t), v)))
        if k == 0: torno('goma', c, [(.043, 0), (.043, .010), (.036, .016), (.031, .004)], n_, 36); [caja('oscuro', c + n_ * .006 + Vector((0, d, 0)), (.055, .003, .006), .001) for d in (-.016, 0, .016)]
        elif k == 1: caja('oscuro', c, (.17, .014, .20), .005, R); torno('rojo', c + n_ * .008 + Vector((0, .05, 0)), [(.016, 0), (.016, .006), (.010, .012)], n_, 24); tubo('goma', [c + n_ * .01 + Vector((-.05 * s, -.03, 0)), c + n_ * .035 + Vector((0, -.06, 0)), c + n_ * .012 + Vector((.05 * s, -.02, 0))], .009, 12)
        elif k == 2: torno('blanco', c, [(.017, 0), (.017, .004), (.013, .006), (.013, .016), (.009, .018)], n_, 28)
        else: caja('oscuro', c, (.07, .010, .035), .003, R)
    # abajo del tablero, hueco de los pies
    malla('oscuro', [[e((x, .574, .796 - .0 * x)) for x in (.24, .4, .603)], [e((x, .53, 1.0)) for x in (.24, .4, .603)]]); malla('oscuro', [[e((.603, .574, .796)), e((1.13, .574, .56))], [e((.603, .50, 1.05)), e((1.13, .50, .9))]])
malla('goma', [[(x, y, 1.18) for x in np.linspace(-.8, .8, 5)] for y in (0, .3, .6, .99)])
# pedestal: costados hasta el piso
caja('gris', (0, .215, .02), (.462, .43, .82), .012); caja('gris', (0, .20, .60), (.30, .40, .34), .012); [caja('oscuro', (s * .2325, .30, .02), (.004, .20, .70), .002) for s in (-1, 1)]; [torno('metal', (s * .235, y, z), [(.005, 0), (.005, .0015)], (s, 0, 0), 10) for s in (-1, 1) for y in (.215, .385) for z in (-.31, .02, .35)]

# ---------- consolas de los lados ----------
for s in (-1, 1):
    e = lambda p: (s * p[0], p[1], p[2]); caja('gris', e((1.19, .30, .02)), (.30, .60, 1.00), .02); caja('oscuro', e((1.19, .606, .02)), (.27, .012, .96), .004)
    caja('oscuro', e((1.18, .625, .30)), (.19, .035, .22), .008); torno('rojo', e((1.18, .645, .34)), [(.020, 0), (.020, .008), (.012, .014)], (0, 1, 0), 24); caja('blanco', e((1.18, .644, .25)), (.12, .004, .05), .001)      # mascarilla de oxígeno
    torno('goma', e((1.18, .61, .02)), [(.046, 0), (.046, .016), (.038, .016), (.036, -.05), (.01, -.05)], (0, 1, 0), 36); caja('goma', e((1.18, .625, -.25)), (.21, .03, .27), .008); caja('blanco', e((1.18, .642, -.25)), (.17, .006, .22), .002)      # portavasos y carpeta
    # timón de la rueda de nariz
    if s < 0: torno('volante', e((1.045, .70, .42)), [(.020, -.10), (.020, 0), (.026, .004), (.026, .018)], (.25, 1, -.25), 24); tubo('volante', [(-1.045 + .062 * math.cos(a), .722 + .03 * math.sin(a), .425 + .062 * math.sin(a)) for a in np.linspace(.2, 3.6, 9)], .012, 14); tubo('volante', [(-1.045, .722, .425), (-1.045 + .062 * math.cos(1.9), .722 + .028, .425 + .058)], .009, 12)
    # manija de la ventana corrediza
    tubo('metal', [e((1.20, 1.010, .36)), e((1.165, 1.012, .34)), e((1.150, 1.012, .28)), e((1.175, 1.012, .22))], .008, 12)

# ---------- asientos ----------
def asiento(x0, s):
    zc = -.02; P = lambda x, y, z: (x0 + x, y, zc + z); in_ = giro(math.radians(-14), 'X')
    caja('gris', P(0, .09, -.02), (.40, .12, .46), .02); caja('gris', P(0, .20, -.03), (.30, .14, .34), .03); [caja('metal', P(d, .03, -.02), (.05, .05, .56), .01) for d in (-.17, .17)]; caja('oscuro', P(0, .305, -.01), (.50, .06, .50), .025)
    cojin('borrega', P(0, .375, .02), (.50, .12, .50), giro(math.radians(-4), 'X'), .055, .0045, .020); cojin('borrega', P(0, .70, -.275), (.49, .13, .60), in_ @ giro(math.radians(90), 'X'), .058, .0045, .014); caja('oscuro', P(0, .69, -.345), (.47, .66, .06), .028, giro(math.radians(-14), 'X')); cojin('borrega', P(0, 1.09, -.385), (.30, .10, .19), giro(math.radians(80), 'X'), .047, .004, .006); [tubo('metal', [P(d, .95, -.385), P(d, 1.09, -.42)], .008, 12) for d in (-.08, .08)]
    for d in (-1, 1): caja('cuero', P(d * .295, .60, -.06), (.065, .052, .34), .022); tubo('oscuro', [P(d * .285, .57, -.20), P(d * .29, .48, -.25), P(d * .27, .36, -.24)], .018, 14)
    # cinturón de cinco puntos: dos por los hombros, dos por la cintura
    for d in (-1, 1):
        N = [(d * .075, 1.00, -.305), (d * .085, .88, -.245), (d * .085, .70, -.198), (d * .06, .54, -.155), (d * .02, .452, -.05)]; L = []
        for i in range(len(N) - 1): L += [mez(N[i], N[i + 1], k / 6) for k in range(6)]
        L.append(N[-1]); malla('cinta', [[P(p[0] - .022, p[1], p[2]) for p in L], [P(p[0] + .022, p[1], p[2]) for p in L]], False); malla('cinta', [[P(d * .25, .43, -.13), P(d * .16, .452, -.08), P(d * .03, .458, -.045)], [P(d * .25, .43, -.09), P(d * .16, .456, -.045), P(d * .03, .460, -.010)]]); caja('metal', P(d * .085, .70, -.192), (.052, .034, .006), .002, giro(math.radians(-14), 'X'))
    torno('metal', P(0, .452, -.035), [(.030, 0), (.030, .012), (.024, .017), (.008, .018)], (0, 1, 0), 32)
for s in (-1, 1): asiento(s * .53, s)

# ---------- volantes y pedales ----------
def volante(x0):
    P = lambda x, y, z: (x0 + x, y, z); cy, cz = .775, .455; tubo('volante', [P(0, .02, .66), P(0, .30, .635), P(0, .56, .59), P(0, .70, .545), P(0, cy, .515)], [.036, .034, .031, .030, .032], 28); torno('goma', P(0, .02, .66), [(.085, 0), (.085, .012), (.060, .035), (.044, .07)], (0, 1, -.08), 36); torno('volante', P(0, cy, .53), [(.030, 0), (.032, -.02), (.031, -.06), (.028, -.066)], (0, 0, 1), 36)
    caja('volante', P(0, cy + .004, cz + .008), (.125, .088, .036), .016); caja('blanco', P(0, cy + .012, cz - .0115), (.088, .058, .004), .002); caja('metal', P(0, cy + .046, cz - .014), (.050, .010, .010), .003)
    for d in (-1, 1):
        tubo('volante', [P(d * .045, cy - .004, cz + .006), P(d * .10, cy - .022, cz + .004), P(d * .152, cy - .016, cz + .002), P(d * .178, cy + .022, cz), P(d * .184, cy + .072, cz - .004), P(d * .172, cy + .118, cz - .010)], [.020, .019, .0185, .0195, .0195, .0175], 24, 1.0); torno('volante', P(d * .171, cy + .118, cz - .010), [(.0215, -.012), (.0225, .006), (.019, .020), (.010, .026)], (d * -.12, 1, -.06), 28)
        for k in range(3): torno('goma', P(d * .185, cy + .020 + k * .020, cz + .018), [(.008, 0), (.008, .004)], (0, 0, 1), 12)
        torno('rojo' if d * x0 > 0 else 'oscuro', P(d * .160, cy + .128, cz - .026), [(.0075, 0), (.0075, .006), (.005, .009)], (-d * .5, .35, -1), 20); caja('metal', P(d * .166, cy + .104, cz - .031), (.010, .022, .012), .003)
    for d in (-1, 1):
        x = d * .095; caja('metal', P(x, .165, .905), (.105, .175, .014), .006, giro(math.radians(-24), 'X')); [caja('goma', P(x, .105 + k * .028, .868 + k * .0125), (.092, .012, .010), .003, giro(math.radians(-24), 'X')) for k in range(6)]; tubo('oscuro', [P(x, .16, .92), P(x, .34, 1.02), P(x, .42, 1.12)], .014, 14)
for s in (-1, 1): volante(s * .53)

# ---------- materiales ----------
MT = {}
for k, (c, ru, (ge, gf), va) in TELA.items():
    m = bpy.data.materials.new(k); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; b = N['Principled BSDF']; co = N.new('ShaderNodeTexCoord'); n1 = N.new('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value = 60 if k == 'borrega' else 9; n1.inputs['Detail'].default_value = 9; n1.inputs['Roughness'].default_value = .65; mr = N.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = .3; mr.inputs['From Max'].default_value = .7; mr.inputs['To Min'].default_value = 1 - va; mr.inputs['To Max'].default_value = 1 + va * .6
    hs = N.new('ShaderNodeHueSaturation'); hs.inputs['Color'].default_value = (*lin(c), 1); L.new(co.outputs['Object'], n1.inputs['Vector']); L.new(n1.outputs[0], mr.inputs[0]); L.new(mr.outputs[0], hs.inputs['Value']); L.new(hs.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = ru; b.inputs['Metallic'].default_value = 1. if k == 'metal' else 0.
    n2 = N.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = ge; n2.inputs['Detail'].default_value = 4; bu = N.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = gf; bu.inputs['Distance'].default_value = .0008 if k != 'borrega' else .004; L.new(co.outputs['Object'], n2.inputs['Vector']); L.new(n2.outputs[0], bu.inputs['Height']); L.new(bu.outputs[0], b.inputs['Normal']); MT[k] = m
    if sys.argv[1] == 'ver' and k != 'cinta': ge_ = N.new('ShaderNodeNewGeometry'); tr = N.new('ShaderNodeBsdfTransparent'); mx = N.new('ShaderNodeMixShader'); L.new(ge_.outputs['Backfacing'], mx.inputs[0]); L.new(b.outputs[0], mx.inputs[1]); L.new(tr.outputs[0], mx.inputs[2]); L.new(mx.outputs[0], N['Material Output'].inputs['Surface'])
OB = []
for k, g in BM.items(): me = bpy.data.meshes.new('cab_' + k); g.to_mesh(me); g.free(); me.materials.append(MT[k]); me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(40)); o = bpy.data.objects.new('cab_' + k, me); S.collection.objects.link(o); OB.append(o)
print('triángulos', sum(len(o.data.polygons) and sum(len(p.vertices) - 2 for p in o.data.polygons) for o in OB))
# los tableros ya hechos, en su lugar, para revisar y para que den sombra
SITIO = dict(tablero=(PT, -75), mcp=(PM, -84), pedestal=((0, .46, .08), -6), techo=((0, 1.62, .32), -155))
def tableros():
    TO = dict(negro='#1D1D1E', cromo='#CECDCB', punta='#DEDDD8', perilla='#D8D7D2', guarda='#AC1D1A', guardanegra='#242425', marco='#4D5157', tornillo='#959593', aguja='#F3F3F1', ambar='#FFAD31', azul='#59B3FF', verde='#50F990', radio='#FFBC50', num='#EDF9E7', apagada='#22201D', lcd='#111814', letrap='#7C776C', tecla='#424447', palancas='#D6D6D2', amarillo='#E7C427')
    for n, (p, g) in SITIO.items():
        an = set(bpy.data.objects); [bpy.data.materials.remove(m) for m in list(bpy.data.materials) if m.name.split('.')[0] in ('placa',)]; bpy.ops.import_scene.fbx(filepath=f'{ART}/{n}.fbx'); nu = [o for o in bpy.data.objects if o not in an]; T = Matrix.Translation(U(p)) @ Matrix.Rotation(math.radians(-g), 4, 'X')
        for o in nu:
            if o.parent is None: o.matrix_world = T @ o.matrix_world
            for m in (o.data.materials if o.type == 'MESH' else ()):
                k = m.name.split('.')[0]; m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; b = N.get('Principled BSDF') or N.new('ShaderNodeBsdfPrincipled'); [L.remove(l) for l in list(L) if l.to_node == b]
                if k == 'placa': i = N.new('ShaderNodeTexImage'); i.image = bpy.data.images.load(f'{ART}/{n}_color.png'); L.new(i.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .5
                elif k.startswith('p_'): i = N.new('ShaderNodeTexImage'); i.image = bpy.data.images.load(f'{ART}/pant_{k[2:]}.png'); b.inputs['Base Color'].default_value = (0, 0, 0, 1); L.new(i.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = 1.2
                elif k in TO: c = (*lin(TO[k]), 1); b.inputs['Base Color'].default_value = c; b.inputs['Roughness'].default_value = .4; k in ('ambar', 'azul', 'verde', 'radio', 'num') and (setattr(b.inputs['Emission Color'], 'default_value', c), setattr(b.inputs['Emission Strength'], 'default_value', 1.5))
                elif k == 'vidrio': b.inputs['Transmission Weight'].default_value = 1; b.inputs['Roughness'].default_value = 0; b.inputs['IOR'].default_value = 1.05
tableros()
S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'
if sys.argv[1] == 'ver':
    w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; sk = w.node_tree.nodes.new('ShaderNodeTexSky'); sk.sun_elevation = math.radians(38); sk.sun_rotation = math.radians(-60); sk.altitude = 3000; w.node_tree.links.new(sk.outputs[0], w.node_tree.nodes['Background'].inputs[0]); w.node_tree.nodes['Background'].inputs[1].default_value = .16
    V = {'ojo': (OJO, (-.18, .86, .84), 68), 'frente': (OJO, (-.45, 1.12, 1.4), 74), 'atras': ((.10, 1.52, -1.12), (-.02, .78, .7), 72), 'lado': (OJO, (-1.2, .85, .4), 74), 'copi': (OJO, (.62, .72, .10), 70), 'asiento': ((.0, 1.25, .62), (-.55, .55, -.2), 60), 'volante': ((-.25, 1.05, .05), (-.53, .72, .5), 50)}[sys.argv[3]]
    cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); S.collection.objects.link(co); S.camera = co; cam.sensor_fit = 'VERTICAL'; cam.angle = math.radians(V[2]); cam.clip_start = .01; co.location = U(V[0]); co.rotation_euler = (U(V[1]) - U(V[0])).to_track_quat('-Z', 'Y').to_euler()
    S.cycles.samples = int(sys.argv[4]) if len(sys.argv) > 4 else 24; S.cycles.use_denoising = True; S.render.resolution_x, S.render.resolution_y = 1280, 720; S.view_settings.view_transform = 'AgX'; S.view_settings.exposure = .9; S.render.filepath = sys.argv[2]; bpy.ops.render.render(write_still=True); sys.exit()

# ---------- horneado: un solo mapa de color con sombra de contacto y otro de relieve ----------
from PIL import Image; Image.MAX_IMAGE_PIXELS = None; W = 4096
bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in OB]; bpy.context.view_layer.objects.active = OB[0]; bpy.ops.object.join(); o = bpy.context.object; o.name = 'cabina'; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=.0006, area_weight=.3); bpy.ops.object.mode_set(mode='OBJECT'); print('uv', len(o.data.uv_layers))
w = bpy.data.worlds.new('w'); S.world = w; w.light_settings.distance = .55
def hornea(t, tam, n, **k):
    im = bpy.data.images.new(t, tam, tam, float_buffer=t != 'NORMAL'); im.colorspace_settings.name = 'Non-Color'
    for m in o.data.materials: N = m.node_tree.nodes; x = N.new('ShaderNodeTexImage'); x.image = im; N.active = x
    S.cycles.samples = n; S.cycles.use_denoising = False; S.render.bake.margin = 6; bpy.ops.object.bake(type=t, **k); a = np.empty(tam * tam * 4, np.float32); im.pixels.foreach_get(a); print(t, 'listo', flush=True); return a.reshape(tam, tam, 4)[::-1, :, :3]
for m in o.data.materials: m.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value = 0
co = hornea('DIFFUSE', W, 1, pass_filter={'COLOR'}); no = hornea('NORMAL', W, 1); ao = hornea('AO', 2048, 40)[..., 0]
w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (1, 1, 1, 1); S.cycles.max_bounces = 6; S.cycles.diffuse_bounces = 5; E = hornea('DIFFUSE', 1024, 180, pass_filter={'DIRECT', 'INDIRECT'}).mean(2)
from PIL import ImageFilter
ao = np.asarray(Image.fromarray((np.clip(ao, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(3)).resize((W, W), 3), np.float32) / 255; E = Image.fromarray(np.clip(E, 0, 4)).filter(ImageFilter.MedianFilter(3)) if False else E; np.save('/tmp/E.npy', E); print('luz', [round(float(np.percentile(E[E > 0], q)), 3) for q in (5, 25, 50, 75, 95)]); E = np.asarray(Image.fromarray((np.clip(E, 0, 1) ** .5 * 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.GaussianBlur(1)).resize((W, W), 3), np.float32) / 255; luz = np.clip(E / .44, .30, 1.6); c = co * ((.35 + .65 * ao ** 1.1) * luz)[..., None]; c = np.where(c <= .0031308, c * 12.92, 1.055 * np.maximum(c, 1e-9) ** (1 / 2.4) - .055)
Image.fromarray((np.clip(c, 0, 1) * 255 + .5).astype(np.uint8)).save(ART + '/cabina_color.jpg', quality=93, subsampling=0); Image.fromarray((np.clip(no, 0, 1) * 255 + .5).astype(np.uint8)).save(ART + '/cabina_relieve.jpg', quality=94, subsampling=0)
vi = bpy.data.meshes.new('ventana'); VID.to_mesh(vi); vi.materials.append(bpy.data.materials.new('ventana')); q = bpy.data.objects.new('ventana', vi); S.collection.objects.link(q)
bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); q.select_set(True); bpy.ops.export_scene.fbx(filepath=ART + '/cabina.fbx', use_selection=True, object_types={'MESH'}, bake_space_transform=True, mesh_smooth_type='OFF', use_tspace=False); print('fbx', os.path.getsize(ART + '/cabina.fbx'))
