# python3.11 cabina.py ver salida.png vista [muestras] | python3.11 cabina.py exporta
# El cuerpo de la cabina del 737: ventanas, forro, parasol, consolas, asientos, volantes y pedales. Medidas en metros y en los ejes
# de Unity (x derecha, y arriba, z adelante); el piso está en y=0 y el ojo del capitán en OJO. No copia ningún modelo: son medidas a ojo de fotos.
import bpy, bmesh, sys, os, math, random, numpy as np; from mathutils import Vector, Matrix; from mathutils import noise as RU
AQ = os.path.dirname(os.path.abspath(__file__)); SAL = AQ + '/salida'; ART = AQ + '/../Assets/Arte/Cabina'; OJO = (-.53, 1.2, 0); random.seed(5)
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; U = lambda p: Vector((p[0], p[2], p[1])); BM = {}
lin = lambda s: tuple(((int(s[i:i + 2], 16) / 255 + .055) / 1.055) ** 2.4 for i in (1, 3, 5))
# nombre: color, aspereza, grano (escala, fuerza), variación de tono
TELA = dict(forro=('#5b6570', .70, (650, .06), .06), crema=('#aaa89d', .66, (700, .05), .07), oscuro=('#343b43', .60, (1000, .08), .10), parasol=('#1b1d20', .88, (420, .22), .12), gris=('#545e69', .52, (1200, .06), .08), piso=('#33363a', .92, (500, .35), .25), borrega=('#77777a', .97, (150, 1.), .30), tela=('#6d6f74', .95, (420, .5), .12), cuero=('#2a2624', .58, (520, .28), .15), cinta=('#24272b', .85, (1500, .3), .08), metal=('#a3a7ab', .32, (300, .03), .06), goma=('#111214', .72, (800, .08), .1), volante=('#15161a', .46, (1300, .08), .08), blanco=('#cfcec8', .5, (900, .04), .05), rojo=('#8f1a16', .42, (900, .03), .05), ambar=('#c7781a', .42, (900, .03), .04), ama=('#c9a216', .45, (900, .03), .04), letra=('#d9dad6', .6, (900, 0.), .02), tinta=('#141414', .6, (900, 0.), .02))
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

# ---------- medidas, sacadas de fotos de un 737 a la altura del ojo del capitán ----------
A = [(0, 1.03, 1.21), (.90, 1.00, .78), (1.22, .97, .10), (1.33, 1.04, -.48)]; B = [(0, 1.40, .86), (.78, 1.47, .40), (1.00, 1.50, -.16), (1.08, 1.46, -.62)]; VID = bmesh.new(); Z1 = -1.35
PT, PM = (0, .68, .955), (0, 1.04, .73); mez = lambda a, b, t: tuple(a[i] + (b[i] - a[i]) * t for i in range(3)); FU = bpy.data.fonts.load('/tmp/letra.ttf'); LET = []
def texto(m, t, p, z, R=None, lado='CENTER'):
    """letrero plano: R lleva x a la derecha del texto, y a su arriba, z a quien lo lee"""
    cu = bpy.data.curves.new('x', 'FONT'); cu.body = t; cu.size = z; cu.align_x = lado; cu.align_y = 'CENTER'; cu.space_line = .92; cu.font = FU; cu.resolution_u = 2; o = bpy.data.objects.new('x', cu); S.collection.objects.link(o); dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); q = bmesh.new(); q.from_mesh(me); bpy.data.objects.remove(o)
    M_ = Matrix.Translation(p) @ (R or Matrix()); n = (M_.to_3x3() @ Vector((0, 0, 1))); bmesh.ops.transform(q, matrix=M_, verts=q.verts); mete(m, q, None, tuple(Vector(p) + n * .5))
def plano(n, arr=(0, 1, 0)):
    """giro para un letrero que ve hacia n"""
    n = Vector(n).normalized(); x = Vector(arr).cross(n).normalized(); y = n.cross(x); 
    # en estos ejes (mano izquierda) la derecha de quien lee es la contraria
    return Matrix((( -x.x, y.x, n.x, 0), (-x.y, y.y, n.y, 0), (-x.z, y.z, n.z, 0), (0, 0, 0, 1)))
def marco(a, b, c, d, s, i):
    """del cuadro completo al hueco de esquinas redondas, el canto hacia afuera, el sello y el vidrio"""
    e = [Vector((s * p[0], p[1], p[2])) for p in (a, b, c, d)]; ctr = sum(e, Vector()) / 4; no = (e[1] - e[0]).cross(e[3] - e[0]).normalized(); no = no if no.dot(ctr - Vector((0, 1.1, .1))) > 0 else -no; L = []; an = [(.030, .046, .034, .036), (.030, .030, .036, .046), (.034, .040, .040, .030)][i]
    for k in range(4): p, q = e[k], e[(k + 1) % 4]; u = (q - p).normalized(); w = no.cross(u); w = w if w.dot(ctr - p) > 0 else -w; L.append((p + w * an[k], u))
    def cruza(l1, l2): p, u = l1; q, v = l2; w = no.cross(v); t = (q - p).dot(w) / u.dot(w); return p + u * t
    I = [cruza(L[(k - 1) % 4], L[k]) for k in range(4)]; r = .058; ani, fue = [], []; m = 10
    for k in range(4):
        p, pa, pb = I[k], I[k - 1], I[(k + 1) % 4]; u, v = (pa - p).normalized(), (pb - p).normalized(); s1, s2 = p + u * r, p + v * r
        for j in range(m + 1): t = j / m; ani.append(s1 * (1 - t) ** 2 + p * 2 * t * (1 - t) + s2 * t * t); fue.append(e[k])
        for j in range(1, 8): t = j / 8; ani.append(s2.lerp(pb + (p - pb).normalized() * r, t)); fue.append(e[k].lerp(e[(k + 1) % 4], t))
    ci = lambda L_: L_ + [L_[0]]; de = ani; hac = lambda f, h: [ctr + (p - ctr) * f + no * h for p in de]; den = tuple(ctr - no * .25)
    malla('forro', [ci(fue), ci([p.lerp(q, .80) - no * .012 for p, q in zip(fue, de)])]); malla('forro', [ci([p.lerp(q, .80) - no * .012 for p, q in zip(fue, de)]), ci(hac(1, -.010)), ci(hac(.992, -.002)), ci(hac(.984, .020)), ci(hac(.980, .046))], den); malla('goma', [ci(hac(.980, .046)), ci(hac(.968, .048)), ci(hac(.960, .058))], den)
    q = bmesh.new(); q.faces.new([q.verts.new(p) for p in hac(.965, .055)]); [setattr(v, 'co', U(v.co)) for v in q.verts]; me = bpy.data.meshes.new('v'); q.to_mesh(me); q.free(); VID.from_mesh(me)
    for k in range(0, len(de), 4): p = fue[k].lerp(de[k], .5) - no * .0085; torno('metal', p, [(.0034, 0), (.0034, .0008), (.0026, .0014)], tuple(-no), 10)
for s in (-1, 1): [marco(A[i], A[i + 1], B[i + 1], B[i], s, i) for i in range(3)]
for s in (-1, 1):       # postes acolchados: el que queda junto al piloto y el de atrás
    e = lambda p, q=(0, 0, 0): (s * (p[0] + q[0]), p[1] + q[1], p[2] + q[2]); tubo('forro', [e(mez(B[1], A[1], t), (-.030, 0, -.030)) for t in (-.02, .3, .62, .84, .97)], [.030, .036, .044, .047, .030], 24, .8); tubo('forro', [e(mez(B[2], A[2], t), (-.012, 0, -.006)) for t in (0, .5, 1)], [.026, .030, .030], 20, .7)
tubo('forro', [mez(B[0], A[0], t)[:2] + (mez(B[0], A[0], t)[2] - .022,) for t in (0, .5, 1)], [.040, .036, .036], 24, .6)

# ---------- forro: costados, techo y mamparo ----------
TC, TG = (0, 1.66, .12), math.radians(28); borde = lambda t: (TC[1] - .1535 * (1 - 2 * t), TC[2] + .2887 * (1 - 2 * t))      # orilla del tablero de arriba, de adelante a atrás
lado = lambda y: 1.44 - .12 * (max(0, .75 - y) / .75) ** 2 - .46 * max(0, (y - .75) / 1.05) ** 1.9
for s in (-1, 1):
    e = lambda p: (s * p[0], p[1], p[2]); F = []; G = []
    for y in list(np.linspace(0, .94, 9)) + list(np.linspace(.94, 1.04, 3))[1:]: G.append([e((1.34 - .06 * max(0, .6 - y) + (lado(y) - 1.34) * min(1, k / 4), y, -.48 + (Z1 + .48) * k / 12)) for k in range(13)])
    for y in np.linspace(1.04, 1.46, 7): u = (y - 1.04) / .42; xf, zf = 1.33 - .25 * u, -.48 - .14 * u; F.append([e((xf + (lado(y) - xf) * min(1, k / 4), y, zf + (Z1 - zf) * k / 12)) for k in range(13)])
    malla('crema', G); malla('forro', F)
    # antepecho: repisa acolchada bajo las ventanas y pared clara hasta la consola
    for i in range(3):
        P0 = [mez(A[i], A[i + 1], k / 8) for k in range(9)]; OS = [(0, -.055), (-.034, -.044), (-.055, -.012), (-.055, 0)]; oo = [[OS[i][c] + (OS[i + 1][c] - OS[i][c]) * k / 8 for c in (0, 1)] for k in range(9)]; ad = lambda p, x, y, z: e((p[0] + x, p[1] + y, p[2] + z)); PO = list(zip(P0, oo))
        f1, f2, f3, f4, f5 = [ad(p, 0, 0, 0) for p in P0], [ad(p, o[0] * .7, .004, o[1] * .7) for p, o in PO], [ad(p, o[0], -.012, o[1]) for p, o in PO], [ad(p, o[0], -.050, o[1]) for p, o in PO], [ad(p, .012, -.085, 0) for p in P0]
        malla('forro', [f1, f2, f3], e((0, 2.5, .2))); malla('forro', [f3, f4, f5], e((0, .7, .1))); i or malla('oscuro', [[ad(p, .012, -.080, 0) for p in P0[4:]], [e((p[0] + .02, .84, p[2] + .09)) for p in P0[4:]]])
        i and malla('crema', [[ad(p, .012, -.085, 0) for p in P0], [e((p[0] + .035, .60, p[2])) for p in P0], [e((p[0] - .01, 0, p[2])) for p in P0]])
    # techo: de las cabezas de las ventanas a la orilla del tablero
    fu = [mez(B[i], B[i + 1], k / 8) for i in range(3) for k in range(8)] + [(1.08 + (lado(1.46) - 1.08) * min(1, k / 4), 1.46, -.62 + (Z1 + .62) * k / 12) for k in range(13)]
    y0, z0 = borde(0); y1, z1 = borde(1); de = [(.385 * k / 8, y0 - .012, z0 + .012) for k in range(8)] + [(.385,) + borde(k / 16) for k in range(16)] + [(.385, y1 + .05 * k / 12, z1 + (Z1 - z1) * k / 12) for k in range(13)]
    H = [[e((a_[0] + (b_[0] - a_[0]) * t, a_[1] + (b_[1] - a_[1]) * t + .045 * math.sin(math.pi * t) * min(1, abs(a_[0]) / .5), a_[2] + (b_[2] - a_[2]) * t)) for a_, b_ in zip(fu, de)] for t in np.linspace(0, 1, 9)]; malla('forro', H); [tubo('oscuro', [H[j][k] for j in range(9)], .0025, 8) for k in (17, 27)]
    # bandejas a los lados del tablero de arriba, con aire, bocina y luz
    R = giro(TG, 'X'); caja('oscuro', e((.475, 1.655, .115)), (.165, .055, .56), .022, R); caja('forro', e((.475, 1.628, .115)), (.125, .012, .50), .005, R); dn = Vector((0, -math.cos(TG), -math.sin(TG))); q0 = Vector(e((.475, 1.570, .235))); torno('oscuro', q0 - dn * .02, [(.052, 0), (.052, .030), (.044, .044), (.030, .050)], dn, 36); torno('goma', q0 + dn * .028, [(.028, 0), (.026, .006), (.010, .002)], dn, 28)
    q1 = Vector(e((.475, 1.66, .035))); torno('goma', q1, [(.050, 0), (.050, .006), (.046, .008)], dn, 36); [caja('gris', q1 + dn * .008 + Vector((d, 0, 0)), (.003, .003, .084), 0, R) for d in np.linspace(-.036, .036, 9)]
    # agarradera sobre el parabrisas, viseras y ventila
    tubo('goma', [e((.455, 1.485, .60)), e((.455, 1.448, .585)), e((.462, 1.405, .575)), e((.490, 1.392, .570)), e((.57, 1.400, .545)), e((.598, 1.412, .535)), e((.605, 1.455, .535)), e((.605, 1.497, .545))], .0095, 16); [torno('goma', e((x, 1.49, z)), [(.021, 0), (.021, -.018), (.012, -.026)], (0, 1, .3), 24) for x, z in ((.455, .60), (.605, .545))]
    tubo('goma', [e((.98, 1.485, -.02)), e((.955, 1.455, -.05)), e((.95, 1.445, -.14)), e((.955, 1.455, -.23)), e((.985, 1.49, -.26))], .010, 14)
    # brazo de la lámpara y la rejilla bajo la ventana
    tubo('forro', [e((.93, .985, .62)), e((.915, .93, .575)), e((.90, .885, .53)), e((.875, .862, .46))], [.028, .027, .025, .024], 24); torno('forro', e((.868, .858, .44)), [(.026, 0), (.031, -.02), (.031, -.055), (.026, -.066), (.014, -.068)], (.15, .15, 1), 32); torno('blanco', e((.858, .848, .373)), [(.020, 0), (.016, -.003)], (.15, .15, 1), 24)
malla('forro', [[(x, borde(1)[0] + .05 * k / 8, borde(1)[1] + (Z1 - borde(1)[1]) * k / 8) for x in (-.385, -.2, 0, .2, .385)] for k in range(9)])
for x in (-.372, .372): caja('oscuro', (x, TC[1] - .006, TC[2]), (.030, .040, .70), .008, giro(TG, 'X'))
for t in (0, 1): caja('oscuro', (0, borde(t)[0] - .006, borde(t)[1]), (.76, .040, .034), .008, giro(TG, 'X'))
for j in range(3): caja('gris', (0, borde(1)[0] + .012 + .013 * j, borde(1)[1] - .16 - .29 * j), (.70, .014, .27), .003, giro(math.radians(2.6), 'X')); [torno('goma', (-.28 + k * .07, borde(1)[0] + .004 + .013 * j, borde(1)[1] - .10 - .29 * j - r_ * .055), [(.010, 0), (.010, -.007), (.007, -.018)], (0, 1, 0), 12) for k in range(9) for r_ in range(3)]
# brújula del poste del centro, con su tarjeta
caja('goma', (0, 1.378, .765), (.092, .082, .075), .014); torno('goma', (0, 1.378, .735), [(.034, 0), (.036, -.012), (.030, -.016)], (0, 0, 1), 32); torno('oscuro', (0, 1.378, .722), [(.029, 0), (.026, -.004)], (0, 0, 1), 32); texto('letra', '3  ·  N  ·  33', (0, 1.378, .7165), .013, plano((0, 0, -1))); caja('goma', (0, 1.430, .775), (.05, .05, .04), .01)
nP = Vector((0, .35, -.94)); caja('blanco', (.0, 1.225, .983), (.046, .070, .003), .001, giro(math.radians(-43), 'X')); [caja('gris', (0, 1.247 - j * .0068, .9595 + j * .0064), (.036, .0012, .0012), 0) for j in range(7)]
# mamparo y puerta
malla('forro', [[(x, y, Z1) for x in np.linspace(-1.44, 1.44, 25)] for y in np.linspace(0, 1.92, 15)]); caja('crema', (0, .92, Z1 + .02), (.62, 1.78, .03), .012); [caja('gris', (x, .93, Z1 + .03), (.035, 1.86, .05), .008) for x in (-.335, .335)]; torno('metal', (.23, .95, Z1 + .035), [(.026, 0), (.026, .012), (.020, .03), (.028, .05), (.024, .06)], (0, 0, 1), 28); caja('oscuro', (0, 1.50, Z1 + .037), (.05, .05, .01), .004)
malla('piso', [[(x, 0, z) for x in np.linspace(-1.44, 1.44, 9)] for z in np.linspace(Z1, 1.3, 9)])
for s in (-1, 1): [caja('metal', (s * .53 + d, .006, -.22), (.030, .012, .92), .003) for d in (-.17, .17)]; caja('goma', (s * .53, .004, .50), (.42, .010, .42), .004)

# ---------- parasol y tablero ----------
def perfil(x):
    a = abs(x); c = min(1, max(0, (a - .57) / .36)); c = c * c * (3 - 2 * c); fin = max(0, (a - .86) / .10); zl = .752 - .035 * c + .10 * (1 - math.sqrt(max(0, 1 - min(1, fin) ** 2))); yt = 1.102 - .062 * c; yb = .985 - .012 * c; zf = 1.175 - .44 * (a / .90); zf = max(zf, zl + .06)
    return [(x, yb + .004, zl + .16), (x, yb, zl + .05), (x, yb + .004, zl + .012), (x, yb + .016, zl), (x, yt - .020, zl), (x, yt - .014, zl - .016), (x, yt - .004, zl - .022), (x, yt + .006, zl - .012), (x, yt + .010, zl + .02), (x, yt + .006, min(zl + .14, zf - .02)), (x, yt - .020, zf)]
malla('parasol', [perfil(x) for x in [math.copysign(.96 * (1 - (1 - abs(t)) ** 1.3), t) for t in np.linspace(-1, 1, 91)]], 'arriba')
cara = giro(math.radians(6), 'X'); RL = plano((0, .10, -.99))
for s in (-1, 1):
    e = lambda p: (s * p[0], p[1], p[2])
    for x, t, m in ((.605, 'FIRE\nWARN', 'rojo'), (.652, 'MASTER\nCAUTION', 'ambar')): caja('goma', e((x, 1.040, .745)), (.044, .040, .016), .003); caja(m, e((x, 1.040, .737)), (.036, .032, .010), .002); texto('letra' if m == 'rojo' else 'tinta', t, e((x, 1.040, .7313)), .0088, RL)
    caja('oscuro', e((.745, 1.028, .728)), (.085, .040, .016), .004, giro(math.radians(6), 'X')); [torno('goma', e((x, 1.028, .722)), [(.013, 0), (.013, -.006), (.009, -.018), (.006, -.019)], (0, 0, 1), 24) for x in (.727, .763)]
    # hueco entre el parasol y las pantallas, con las luces de abajo
    malla('oscuro', [[(s * x, .990, .80), (s * x, .93, .93), (s * x, .846, 1.0)] for x in np.linspace(0, .62, 7)]); [caja('goma', e((x, .895, .955)), (.055, .020, .030), .005) for x in (.10, .30, .50)]; [caja('oscuro', e((x, .893, .938)), (.040, .010, .004), .001) for x in (.10, .30, .50)]
    # cara del costado del tablero
    p0, p1, q0, q1 = (.603, .848, .998), (.965, .930, .640), (.603, .512, .910), (1.03, .50, .52); malla('gris', [[e(mez(p0, p1, k / 8)) for k in range(9)], [e(mez(q0, q1, k / 8)) for k in range(9)]]); malla('oscuro', [[e(mez((.603, .985, .80), (.955, .985, .70), k / 8)) for k in range(9)], [e(mez(p0, p1, k / 8)) for k in range(9)]])
    n_ = (Vector(e(p1)) - Vector(e(p0))).cross(Vector(e(q0)) - Vector(e(p0))).normalized(); n_ = n_ if n_.z < 0 else -n_; Rn = plano(n_)
    def en(t, v): return Vector(e(mez(mez(p0, p1, t), mez(q0, q1, t), v)))
    for t, v, k, w in ((.20, .30, 0, ''), (.20, .72, 0, ''), (.60, .20, 2, 'MAP'), (.78, .20, 2, 'PANEL'), (.60, .46, 2, 'CHART'), (.78, .46, 2, 'FLOOD'), (.66, .76, 1, '')):
        c = en(t, v)
        if k == 0: torno('goma', c, [(.041, 0), (.041, .010), (.035, .016), (.030, .003)], n_, 36); [caja('oscuro', c + n_ * .008 + Vector((0, d, 0)), (.052, .003, .006), .001, Rn) for d in (-.014, 0, .014)]
        elif k == 1: caja('oscuro', c, (.13, .12, .016), .005, Rn); caja('goma', c + n_ * .009, (.10, .010, .006), .002, Rn); texto('letra', 'OXYGEN MASK', c + n_ * .0095 + Rn.to_3x3() @ Vector((0, .035, 0)), .013, Rn)
        else: torno('blanco', c, [(.0135, 0), (.0135, .004), (.0105, .006), (.0105, .015), (.007, .017)], n_, 28); texto('letra', w, c + n_ * .0012 + Rn.to_3x3() @ Vector((0, -.023, 0)), .0085, Rn); [caja('letra', c + n_ * .0008 + Rn.to_3x3() @ Vector((math.sin(g_) * .018, math.cos(g_) * .018, 0)), (.0014, .0050, .0006), 0, Rn @ giro(-g_, 'Z')) for g_ in np.linspace(-2.1, 2.1, 7)]
    malla('oscuro', [[e((x, .512, .910)) for x in (.24, .4, .603)], [e((x, .47, 1.08)) for x in (.24, .4, .603)]]); malla('oscuro', [[e((.603, .512, .910)), e((1.03, .50, .52))], [e((.603, .45, 1.1)), e((1.08, .45, .9))]])
for s in (-1, 1):       # costados del hueco de los pies y tapas de las esquinas de atrás
    malla('oscuro', [[(s * x, y, z) for x, z in ((1.02, .50), (.99, .66), (.95, .80), (.92, 1.22))] for y in (0, .3, .6, .86)]); malla('oscuro', [[(s * .60, y, z) for z in (.93, 1.0, 1.1, 1.22)] for y in (.50, .62, .74, .90)], (s * 1.2, .7, 1.05)); malla('oscuro', [[(s * x, .905, z) for x in (.58, .75, .98)] for z in (.70, .95, 1.22)], (0, 0, 1))
    malla('oscuro', [[(s * .600, .86, 1.004), (s * .600, .50, .905)], [(s * .640, .86, 1.03), (s * .640, .50, .93)]]); caja('forro', (s * 1.315, 1.005, -.475), (.10, .13, .055), .012); malla('crema', [[(s * x, y, z) for x, z in ((1.375, -.40), (1.345, -.50), (1.35, -.62))] for y in (.55, .80, 1.02)])
malla('goma', [[(x, y, 1.20) for x in np.linspace(-.9, .9, 5)] for y in (0, .3, .6, 1.03)])
# mueble del centro: repisa de las computadoras, cajones y pedestal hasta el piso
caja('gris', (0, .215, -.13), (.462, .43, .82), .012); caja('gris', (0, .205, .77), (.505, .52, .29), .012, giro(math.radians(-4), 'X')); caja('gris', (0, .20, .45), (.30, .40, .40), .012)
for s in (-1, 1): caja('crema', (s * .285, .27, .50), (.085, .20, .22), .012); caja('oscuro', (s * .285, .366, .50), (.062, .012, .19), .004); caja('oscuro', (s * .2325, .30, -.13), (.004, .20, .70), .002); [torno('metal', (s * .235, y, z), [(.005, 0), (.005, .0015)], (s, 0, 0), 10) for y in (.215, .385) for z in (-.46, -.13, .20)]

# ---------- consolas de los lados ----------
for s in (-1, 1):
    e = lambda p: (s * p[0], p[1], p[2]); caja('crema', e((1.17, .28, -.20)), (.36, .56, 1.20), .022); caja('gris', e((1.165, .566, -.20)), (.33, .014, 1.16), .005); caja('oscuro', e((1.13, .60, .20)), (.23, .055, .24), .012); texto('letra', 'OXYGEN\nMASK', e((1.13, .6285, .22)), .026, plano((0, 1, 0), (0, 0, 1))); torno('rojo', e((1.05, .627, .12)), [(.014, 0), (.014, .006), (.009, .010)], (0, 1, 0), 24)
    torno('goma', e((1.13, .573, -.04)), [(.047, 0), (.047, .016), (.039, .016), (.037, -.05), (.01, -.05)], (0, 1, 0), 36); caja('goma', e((1.14, .590, -.33)), (.23, .034, .31), .008); caja('blanco', e((1.14, .609, -.33)), (.19, .006, .26), .002); caja('oscuro', e((1.14, .614, -.21)), (.08, .012, .02), .003); [caja('gris', e((1.14, .6125, -.27 - j * .018)), (.15 - .04 * (j % 3 == 2), .0006, .003), 0) for j in range(10)]
    [torno('blanco', e((x, .575, -.62)), [(.013, 0), (.013, .004), (.010, .006), (.010, .016), (.007, .018)], (0, 1, 0), 24) for x in (1.07, 1.12, 1.17, 1.22)]
    if s < 0: torno('goma', e((.985, .66, .36)), [(.022, -.12), (.022, 0), (.028, .004), (.028, .020)], (.25, 1, -.25), 24); tubo('goma', [(-.985 + .066 * math.cos(a), .686 + .03 * math.sin(a), .365 + .066 * math.sin(a)) for a in np.linspace(.2, 3.6, 9)], .013, 16); tubo('goma', [(-.985, .682, .365), (-.985 + .066 * math.cos(1.9), .712, .425)], .010, 12)
    tubo('metal', [e((1.215, .945, -.08)), e((1.165, .945, -.10)), e((1.150, .945, -.17)), e((1.155, .940, -.24))], .010, 14); torno('oscuro', e((1.215, .945, -.08)), [(.024, 0), (.024, .014), (.016, .02)], e((-1, 0, 0)), 24)

# ---------- asientos con borrega gris de pelo largo ----------
PELO = []
def asiento(x0, s):
    zc = -.07; P = lambda x, y, z: (x0 + x, y, zc + z); in_ = giro(math.radians(-12), 'X')
    caja('gris', P(0, .09, -.02), (.40, .12, .46), .02); caja('gris', P(0, .20, -.03), (.30, .14, .34), .03); [caja('metal', P(d, .03, -.02), (.05, .05, .56), .01) for d in (-.17, .17)]; caja('gris', P(0, .300, -.01), (.50, .05, .50), .02); cojin('tela', P(0, .355, .005), (.51, .10, .50), giro(math.radians(-4), 'X'), .045); caja('gris', P(0, .70, -.355), (.48, .70, .05), .022, in_); cojin('tela', P(0, .71, -.300), (.50, .11, .64), in_ @ giro(math.radians(90), 'X'), .05)
    for nom, p, t, R, re in (('asiento', P(0, .405, .02), (.46, .065, .47), giro(math.radians(-4), 'X'), .031), ('respaldo', P(0, .715, -.255), (.44, .065, .60), in_ @ giro(math.radians(90), 'X'), .031), ('cabecera', P(0, 1.10, -.335), (.27, .10, .17), giro(math.radians(80), 'X'), .046)): cojin('borrega', p, t, R, re, .003, .012 if nom != 'cabecera' else .004); PELO.append((p, t, R))
    [tubo('metal', [P(d, .98, -.375), P(d, 1.09, -.385)], .008, 12) for d in (-.08, .08)]; RB = plano((0, .2, -1)); texto('letra', 'FLOTATION CUSHION\nPULL TO REMOVE', P(0, .315, .2465), .016, plano((0, 0, 1)))
    for d in (-1, 1): caja('goma', P(d * .300, .615, -.08), (.062, .055, .36), .024); tubo('gris', [P(d * .30, .60, -.24), P(d * .31, .57, -.30), P(d * .27, .52, -.33)], .024, 16)
    for d in (-1, 1):
        N = [(d * .075, 1.02, -.300), (d * .085, .90, -.245), (d * .085, .72, -.203), (d * .06, .56, -.165), (d * .02, .468, -.06)]; L = []
        for i in range(len(N) - 1): L += [mez(N[i], N[i + 1], k / 6) for k in range(6)]
        L.append(N[-1]); malla('cinta', [[P(p[0] - .022, p[1], p[2] + .012) for p in L], [P(p[0] + .022, p[1], p[2] + .012) for p in L]], False); malla('cinta', [[P(d * .25, .45, -.13), P(d * .16, .470, -.08), P(d * .03, .474, -.045)], [P(d * .25, .45, -.09), P(d * .16, .474, -.045), P(d * .03, .476, -.010)]]); caja('metal', P(d * .085, .72, -.184), (.052, .034, .006), .002, giro(math.radians(-14), 'X'))
    torno('metal', P(0, .470, -.035), [(.030, 0), (.030, .012), (.024, .017), (.008, .018)], (0, 1, 0), 32)
for s in (-1, 1): asiento(s * .53, s)

# ---------- volantes con su lista y pedales ----------
LISTA = 'BEFORE START|Flight deck prep|Fuel pumps  ON|Seat belts  ON|Windows  LOCKED|MCP  V2 HDG ALT|BEFORE TAXI|Generators  ON|Probe heat  ON|Anti-ice  AS REQ|Start levers  IDLE|BEFORE TAKEOFF|Flaps  GREEN LT|Stab trim  UNITS|LANDING|Speedbrake  ARMED|Gear  DOWN|Flaps  GREEN LT'.split('|')
def volante(x0):
    P = lambda x, y, z: (x0 + x, y, z); cy, cz = .790, .415; tubo('oscuro', [P(0, .02, .63), P(0, .30, .60), P(0, .55, .555), P(0, .70, .51), P(0, cy - .01, .475)], [.046, .044, .040, .038, .038], 28, 1); torno('goma', P(0, .02, .63), [(.095, 0), (.095, .012), (.070, .035), (.052, .08)], (0, 1, -.08), 36); torno('gris', P(0, cy + .018, cz + .055), [(.050, 0), (.055, .012), (.053, .030), (.040, .048), (.018, .058)], (0, .55, .84), 40)
    Ri = giro(math.radians(16), 'X'); caja('oscuro', P(0, cy - .012, cz + .028), (.142, .190, .052), .020, Ri); caja('goma', P(0, cy - .016, cz - .003), (.126, .184, .010), .004, Ri); nb = Ri.to_3x3() @ Vector((0, 0, -1)); Rb = plano(nb); up = Rb.to_3x3() @ Vector((0, 1, 0)); c = Vector(P(0, cy - .016, cz - .003)) + nb * .0056
    [texto('letra', t, c + up * (.080 - j * .0094) + Vector((-.057, 0, 0)), .0108, Rb, 'LEFT') for j, t in enumerate(LISTA)]; caja('metal', c + up * .094, (.060, .012, .010), .003, Ri); torno('ama', c + up * .088 + Vector((.052, 0, 0)), [(.007, 0), (.007, .004)], nb, 20)
    for d in (-1, 1):
        tubo('volante', [P(d * .055, cy - .040, cz + .030), P(d * .098, cy - .066, cz + .024), P(d * .142, cy - .062, cz + .016), P(d * .172, cy - .026, cz + .008), P(d * .182, cy + .030, cz), P(d * .178, cy + .088, cz - .010), P(d * .162, cy + .140, cz - .022)], [.024, .021, .020, .0215, .0225, .0215, .019], 28, 1.12)
        cojin('volante', P(d * .160, cy + .150, cz - .026), (.050, .066, .050), giro(math.radians(d * 14), 'Z'), .024); caja('goma', P(d * .153, cy + .162, cz - .054), (.018, .024, .008), .003); torno('rojo' if d * x0 > 0 else 'goma', P(d * .178, cy + .150, cz - .050), [(.0080, 0), (.0080, .006), (.005, .010)], (d * .35, .2, -1), 20); [caja('goma', P(d * (.186 - .003 * k), cy + .010 + k * .019, cz + .021), (.022, .011, .010), .004) for k in range(4)]; caja('goma', P(d * .176, cy + .090, cz + .018), (.012, .030, .018), .005)
    for d in (-1, 1): x = d * .10; caja('metal', P(x, .165, .905), (.115, .185, .014), .006, giro(math.radians(-24), 'X')); [caja('goma', P(x, .100 + k * .026, .866 + k * .0117), (.100, .012, .010), .003, giro(math.radians(-24), 'X')) for k in range(6)]; tubo('oscuro', [P(x, .16, .92), P(x, .34, 1.02), P(x, .42, 1.12)], .014, 14)
for s in (-1, 1): volante(s * .53)

# ---------- materiales ----------
MT = {}
for k, (c, ru, (ge, gf), va) in TELA.items():
    m = bpy.data.materials.new(k); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; b = N['Principled BSDF']; co = N.new('ShaderNodeTexCoord'); n1 = N.new('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value = (140 if k == 'borrega' else 9); n1.inputs['Detail'].default_value = 9; n1.inputs['Roughness'].default_value = .65; mr = N.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = .3; mr.inputs['From Max'].default_value = .7; mr.inputs['To Min'].default_value = 1 - va; mr.inputs['To Max'].default_value = 1 + va * .6
    hs = N.new('ShaderNodeHueSaturation'); hs.inputs['Color'].default_value = (*lin(c), 1); L.new(co.outputs['Object'], n1.inputs['Vector']); L.new(n1.outputs[0], mr.inputs[0]); L.new(mr.outputs[0], hs.inputs['Value']); L.new(hs.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = ru; b.inputs['Metallic'].default_value = 1. if k == 'metal' else 0.
    n2 = N.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = ge; n2.inputs['Detail'].default_value = 4; bu = N.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = gf; bu.inputs['Distance'].default_value = .0008 if k != 'borrega' else .004; L.new(co.outputs['Object'], n2.inputs['Vector']); L.new(n2.outputs[0], bu.inputs['Height']); L.new(bu.outputs[0], b.inputs['Normal']); MT[k] = m
    if sys.argv[1] == 'ver' and k != 'cinta': ge_ = N.new('ShaderNodeNewGeometry'); tr = N.new('ShaderNodeBsdfTransparent'); mx = N.new('ShaderNodeMixShader'); L.new(ge_.outputs['Backfacing'], mx.inputs[0]); L.new(b.outputs[0], mx.inputs[1]); L.new(tr.outputs[0], mx.inputs[2]); L.new(mx.outputs[0], N['Material Output'].inputs['Surface'])
OB = []
for k, g in BM.items(): me = bpy.data.meshes.new('cab_' + k); g.to_mesh(me); g.free(); me.materials.append(MT[k]); me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(40)); o = bpy.data.objects.new('cab_' + k, me); S.collection.objects.link(o); OB.append(o)
def pelos():
    V, F, UV = [], [], []; rn = random.Random(9)
    for p, t, R in PELO:
        M_ = Matrix.Translation(p) @ R; ch = .62 if t[0] < .3 else 1; ar = t[0] * t[2] / ch; n = int(ar * 26000)
        for i in range(n):
            a, b = rn.uniform(-1, 1), rn.uniform(-1, 1); or_ = rn.random() < .16
            if or_: (a, b) = (math.copysign(1, a), b) if rn.random() < .5 else (a, math.copysign(1, b))
            q = Vector((a * (t[0] / 2 - .010), t[1] / 2 - (.014 * (max(abs(a), abs(b)) ** 6)) - (rn.uniform(0, .035) if or_ else 0), b * (t[2] / 2 - .010))); nn = Vector((a * .9 * abs(a) ** 5, 1, b * .9 * abs(b) ** 5)).normalized(); g = RU.noise(Vector((q.x * 9, q.z * 9, p[0] * 5))) * 5 + rn.uniform(-.7, .7); d = (Vector((math.cos(g), 0, math.sin(g))) * rn.uniform(.75, 1.2) + nn * rn.uniform(.35, .8)).normalized(); la, w = rn.uniform(.016, .030) * ch * (.7 if or_ else 1), rn.uniform(.0010, .0020); la2 = d.cross(nn).normalized() * w
            m1 = q + d * la * .55; e_ = q + d * la + nn * (-.006); k = len(V); V += [U(M_ @ v) for v in (q - la2, q + la2, m1 + la2 * .8, m1 - la2 * .8, e_)]; F += [(k, k + 1, k + 2, k + 3), (k + 3, k + 2, k + 4)]; c = rn.random(); UV += [(c, .02), (c, .02), (c, .55), (c, .55), (c, .55), (c, .55), (c, .98)]
    me = bpy.data.meshes.new('pelo'); me.from_pydata(V, [], F); u = me.uv_layers.new(name='UVMap').data
    for i, v in enumerate(UV): u[i].uv = v
    from PIL import Image; w, h = 256, 128; rr = np.random.default_rng(2); co = rr.normal(0, 1, w); y = np.linspace(1, 0, h)[:, None]; a = (.24 + .27 * y ** .8) * (1 + .12 * co[None, :]) * (1 + .05 * rr.normal(0, 1, (h, w))); a = np.clip(np.stack([a * 1.0, a * 1.0, a * 1.02], 2), 0, 1); f = ART + '/pelo.png'; Image.fromarray((a * 255).astype(np.uint8)).save(f)
    m = bpy.data.materials.new('pelo'); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; i = N.new('ShaderNodeTexImage'); i.image = bpy.data.images.load(f); L.new(i.outputs[0], N['Principled BSDF'].inputs['Base Color']); N['Principled BSDF'].inputs['Roughness'].default_value = .9; me.materials.append(m); o = bpy.data.objects.new('pelo', me); S.collection.objects.link(o); print('mechones', len(F) // 2); return o
OP = pelos()
print('triángulos', sum(len(o.data.polygons) and sum(len(p.vertices) - 2 for p in o.data.polygons) for o in OB))
# los tableros ya hechos, en su lugar, para revisar y para que den sombra
SITIO = dict(tablero=('tablero', PT, -75), mcp=('mcp', PM, -84), efisI=('efis', (-.477, 1.04, .73), -84), efisD=('efis', (.477, 1.04, .73), -84), cdus=('cdus', (0, .485, .77), -15), pedestal=('pedestal', (0, .46, -.07), -6), techo=('techo', TC, -152))
def tableros():
    TO = dict(negro='#1D1D1E', cromo='#CECDCB', punta='#DEDDD8', perilla='#D8D7D2', guarda='#AC1D1A', guardanegra='#242425', marco='#4D5157', tornillo='#959593', aguja='#F3F3F1', ambar='#FFAD31', azul='#59B3FF', verde='#50F990', radio='#FFBC50', num='#EDF9E7', apagada='#22201D', lcd='#111814', letrap='#7C776C', tecla='#424447', palancas='#D6D6D2', amarillo='#E7C427')
    for _, (n, p, g) in SITIO.items():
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
if sys.argv[1] == 'rayo':
    dg = bpy.context.evaluated_depsgraph_get(); 
    from mathutils import Euler
    ca = bpy.data.objects.new('c', None); fo = U((-.50, 1.135, 1.)) - U(OJO); M3 = fo.to_track_quat('-Z', 'Y').to_matrix(); f = 330 / math.tan(math.radians(29))
    for px, py in [(100, 1110), (100, 1118), (250, 1065), (250, 1050), (300, 1020), (1265, 1015)]:
        x, y = px * 1434 / 1290, (py - 595) * 1434 / 1290; d = M3 @ Vector(((x - 717) / f, (330 - y) / f, -1)); o_ = U(OJO)
        for _ in range(3):
            r = S.ray_cast(dg, o_, d.normalized()); 
            if not r[0]: print('RAYO', px, py, 'nada'); break
            print('RAYO', px, py, r[4].name, [round(v, 3) for v in r[1]], 'atras' if r[2].dot(d) > 0 else 'frente'); o_ = r[1] + d.normalized() * .001
    sys.exit()
if sys.argv[1] == 'ver':
    w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; sk = w.node_tree.nodes.new('ShaderNodeTexSky'); sk.sun_elevation = math.radians(float(os.environ.get('SOL', 38))); sk.sun_rotation = math.radians(-60); sk.altitude = 3000; w.node_tree.links.new(sk.outputs[0], w.node_tree.nodes['Background'].inputs[0]); w.node_tree.nodes['Background'].inputs[1].default_value = .16
    V = {'ref0': ((-.62, 1.32, .02), (.08, .64, .62), 60), 'ref1': (OJO, (-.50, 1.135, 1.), 58), 'ref2': ((-.50, 1.22, .02), (.06, 1.50, .66), 58), 'atras': ((.10, 1.55, -1.2), (-.02, .85, .7), 72), 'lado': (OJO, (-1.2, .85, .5), 74), 'asiento': ((.0, 1.25, .60), (-.55, .55, -.25), 60)}[sys.argv[3]]
    cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); S.collection.objects.link(co); S.camera = co; cam.sensor_fit = 'VERTICAL'; cam.angle = math.radians(V[2]); cam.clip_start = .01; co.location = U(V[0]); co.rotation_euler = (U(V[1]) - U(V[0])).to_track_quat('-Z', 'Y').to_euler()
    S.cycles.samples = int(sys.argv[4]) if len(sys.argv) > 4 else 24; S.cycles.use_denoising = True; S.render.resolution_x, S.render.resolution_y = 1434, 660; S.view_settings.view_transform = 'AgX'; S.view_settings.exposure = .9; S.render.filepath = sys.argv[2]; bpy.ops.render.render(write_still=True); sys.exit()

# ---------- horneado: un solo mapa de color con sombra de contacto y otro de relieve ----------
from PIL import Image; Image.MAX_IMAGE_PIXELS = None; W = 4096
bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in OB]; bpy.context.view_layer.objects.active = OB[0]; bpy.ops.object.join(); o = bpy.context.object; o.name = 'cabina'; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=.0006, area_weight=.3); bpy.ops.object.mode_set(mode='OBJECT'); print('uv', len(o.data.uv_layers))
OP.hide_render = True; w = bpy.data.worlds.new('w'); S.world = w; w.light_settings.distance = .55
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
bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); q.select_set(True); OP.select_set(True); OP.hide_render = False; bpy.ops.export_scene.fbx(filepath=ART + '/cabina.fbx', use_selection=True, object_types={'MESH'}, bake_space_transform=True, mesh_smooth_type='OFF', use_tspace=False); print('fbx', os.path.getsize(ART + '/cabina.fbx'))
