# Piloto e instructor: cuerpos fundidos con metabolas de Blender, sentados y con las manos en el volante
from base import *
PIEL, PIEL2 = lin('#b98a68'), lin('#8f6548')
def cuerpo(x, z0=.17, y0=-.335, piel=PIEL, camisa='#e4e7ea', pant='#26303f', pelo='#1c1612', gorra=None, volante=True, lado=1):
    bpy.ops.wm.read_factory_settings(use_empty=True); mb = bpy.data.metaballs.new('m'); mb.resolution = .034; mb.threshold = .35; ob = bpy.data.objects.new('m', mb); bpy.context.scene.collection.objects.link(ob); E = []; k = 1.50
    def bo(c, r, t): E.append((np.array(c, float), np.array(c, float), max(r), t)); e = mb.elements.new(type='ELLIPSOID'); e.co = c; e.radius = 1 * k * .5; e.size_x, e.size_y, e.size_z = [q / .5 * 1.0 for q in r]; e.stiffness = 4
    def ca(a, b, r, t, r2=None):
        a, b = np.array(a, float), np.array(b, float); r2 = r2 or r; n = max(2, int(np.linalg.norm(b - a) / (r * .55)))
        for i in range(n + 1): f = i / n; rr = r + (r2 - r) * f; e = mb.elements.new(type='BALL'); e.co = a + (b - a) * f; e.radius = rr * k; e.stiffness = 4
        E.append((a, b, r, t))
    C, P, H = lin(camisa), lin(pant), lin(pelo); p = lambda a, b, c: (x + a, y0 + b, z0 + c)
    bo(p(0, .20, .085), (.150, .150, .100), C); bo(p(0, .37, .09), (.170, .120, .098), C); bo(p(0, .07, .06), (.150, .10, .11), P); ca(p(-.13, .455, .10), p(.13, .455, .10), .062, C); ca(p(0, .46, .085), p(0, .57, .055), .050, piel)
    for s in (-1, 1):
        ca(p(s * .185, .44, .10), p(s * .225, .225, .02), .050, C, .044); m = p(s * .118, .165, -.60) if volante else p(s * .15, .06, -.24); ca(p(s * .225, .225, .02), tuple(np.array(p(s * .225, .225, .02)) * .45 + np.array(m) * .55), .040, piel, .032); ca(tuple(np.array(p(s * .225, .225, .02)) * .45 + np.array(m) * .55), m, .030, piel, .027); bo(m, (.034, .046, .030), piel)
        ca(p(s * .09, .055, .0), p(s * .115, .09, -.40), .078, P, .060); ca(p(s * .115, .09, -.40), p(s * .10, -.20, -.68), .054, P, .042); ca(p(s * .10, -.21, -.70), p(s * .10, -.20, -.82), .038, NE_, .034)
    bo(p(0, .690, .035), (.074, .098, .090), piel); bo(p(0, .625, .0), (.050, .045, .052), piel); bo(p(0, .665, -.062), (.012, .020, .014), piel)
    dg = bpy.context.evaluated_depsgraph_get(); dg.update(); me = ob.evaluated_get(dg).to_mesh(); me.calc_loop_triangles(); V = np.array([v.co[:] for v in me.vertices]); T = np.array([t.vertices[:] for t in me.loop_triangles]); D = []
    for a, b, r, t in E: d = b - a; L = d @ d; f = np.clip(((V - a) @ d) / L, 0, 1) if L > 1e-9 else np.zeros(len(V)); D.append(np.linalg.norm(V - (a + f[:, None] * d), axis=1) / r)
    cual = np.argmin(np.array(D), 0); col = np.array([E[i][3] for i in cual]); m = Malla(); tr = V[T]; N = suaves(tr, 80); m.tri(tr, N, (0, 0, 0, 0, .75, 0)); f = len(m.P[0]); A = m.A[0]; ct = tr.mean(1); 
    # color por cara; el pelo va por posición
    d2 = np.array(D)[:, T].mean(2); A = np.array([[*E[i][3], 0, .78, 0] for i in np.argmin(d2, 0)]); m.A[0] = A[:f]; cab = np.array(p(0, .690, .035)); m.junta(bola(cab + [0, .012, .010], (.0800, .1010, .0945), (*H, 0, .85, 0), 22, 14)); q = m.P[-1]; c = q.mean(1) - cab; ok = ~((c[:, 2] < -.012) & (c[:, 1] < .045)) & (c[:, 1] > -.055); m.P[-1], m.N[-1], m.A[-1] = q[ok], m.N[-1][ok], m.A[-1][ok]
    nz = (*lin('#141517'), 0, .5, 0)   # audífonos con micrófono y lentes
    m.junta(tubo([cab + [.088 * math.cos(t), .012 + .108 * math.sin(t), .008] for t in np.linspace(-.05, PI + .05, 18)], .0075, nz, 8))
    for s in (-1, 1): m.junta(bola(cab + [s * .090, -.004, .010], (.020, .040, .032), (*lin('#2c5a48'), 0, .5, 0), 16, 10))
    m.junta(tubo(curva([cab + [lado * .092, -.02, -.005], cab + [lado * .085, -.055, -.06], cab + [lado * .035, -.062, -.098]], 4), .0035, nz, 6), bola(cab + [lado * .030, -.062, -.100], (.012, .009, .009), nz, 8, 6), tubo([cab + [.079 * math.sin(t), .014 - .004 * abs(math.sin(2 * t)), .004 - .092 * math.cos(t)] for t in np.linspace(-1.02, 1.02, 17)], [.006] + [.0125 - .004 * (abs(i - 7) < 1) for i in range(15)] + [.006], (.012, .012, .015, 0, .08, 0), 10), *[tubo([cab + [q * .079 * math.sin(t), .016, .004 - .092 * math.cos(t)] for t in (1.0, 1.35, 1.65)], .0030, nz, 6) for q in (-1, 1)])
    if gorra: g = (*lin(gorra), 0, .85, 0); m.junta(bola(cab + [0, .035, .006], (.0835, .0830, .0985), g, 22, 12)); q = m.P[-1]; ok = (q.mean(1) - cab)[:, 1] > .040; m.P[-1], m.N[-1], m.A[-1] = q[ok], m.N[-1][ok], m.A[-1][ok]; m.junta(caja(cab + [0, .044, -.115], (.125, .006, .085), g, .003, rot((1, 0, 0), -8)))
    return m
NE_ = lin('#1a1815')
