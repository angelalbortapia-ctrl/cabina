# python3 mundo.py : arma el Valle de México y el AICM para Unity con los datos de la app web (vuela/datos): relieve, foto de satélite,
# plataformas, calles de rodaje y edificios. Sale en Assets/Arte/Mundo. x al este, y arriba, z al norte; el cero es el del Plan (AICM) a la altura de la pista.
import json, os, struct, math, numpy as np; from PIL import Image, ImageDraw, ImageFont, ImageFilter; Image.MAX_IMAGE_PIXELS = None
AQ = os.path.dirname(os.path.abspath(__file__)); DA = AQ + '/../../vuela/datos'; SA = AQ + '/../Assets/Arte/Mundo'; os.makedirs(SA, exist_ok=True); D = math.pi / 180; rn = np.random.default_rng(7)
R = 6371008.8; LA0, LO0 = 19.4, -99.1; KX, KY = R * D * math.cos(LA0 * D), R * D; ELEV = 7297 * .3048
s_ = math.sin(20.23 * D); w_ = 1 - .00669438 * s_ * s_; kn = 6378137 * (1 - .00669438) / w_ ** 1.5 * D; ke = 6378137 / math.sqrt(w_) * math.cos(20.23 * D) * D; PLA, PLO = 19.4361, -99.0719       # el mapa plano del juego (Vuelos.cs)
def P(e, n): return ((np.asarray(e) / KX + LO0 - PLO) * ke, (np.asarray(n) / KY + LA0 - PLA) * kn)          # de metros de la web a metros del juego
def G(la, lo): return ((lo - PLO) * ke, (la - PLA) * kn)
# ---------- relieve
a = np.asarray(Image.open(DA + '/relieve.webp').convert('RGB')).astype(np.float32); H = a[..., 0] * 256 + a[..., 1]; q = lambda la, lo: ((lo + 100.5) * 1024, (20 - la) * 1024)
i0, j0 = q((-20600) / KY + LA0, 9500 / KX + LO0); i1, j1 = q((-23300) / KY + LA0, 12000 / KX + LO0); i0, i1, j0, j1 = int(i0), int(i1) + 1, int(j0), int(j1) + 1; H[j0:j1, i0:i1] = np.median(np.r_[H[j0 - 1, i0:i1], H[j1, i0:i1], H[j0:j1, i0 - 1], H[j0:j1, i1]])
def alto(x, z):
    """altura sobre la pista; alrededor del aeropuerto queda plano"""
    la, lo = np.asarray(z) / kn + PLA, np.asarray(x) / ke + PLO; u, v = q(la, lo); u, v = np.clip(u, 0, 3070.9), np.clip(v, 0, 2046.9); i, j = u.astype(int), v.astype(int); f, g = u - i, v - j; h = (H[j, i] * (1 - f) + H[j, i + 1] * f) * (1 - g) + (H[j + 1, i] * (1 - f) + H[j + 1, i + 1] * f) * g - ELEV
    d = np.hypot(np.asarray(x) - CX, np.asarray(z) - CZ); t = np.clip((d - 4700) / 5000, 0, 1); t = t * t * (3 - 2 * t); return h * t - d * d * 7.85e-8 * t
A0, A1 = P(-124.8, 7086.1 - 6144), P(-124.8 + 6144, 7086.1); CX, CZ = (A0[0] + A1[0]) / 2, (A0[1] + A1[1]) / 2; MALLAS = []
def mete(nom, pos, uv, subs): MALLAS.append((nom, np.asarray(pos, np.float32), np.asarray(uv, np.float32), [np.asarray(s, np.uint32).ravel() for s in subs]))
def rejilla(xs, zs, uvf, quita=None):
    X, Z = np.meshgrid(xs, zs); n, m = X.shape; pos = np.stack([X, alto(X, Z), Z], -1).reshape(-1, 3); k = np.arange(n * m).reshape(n, m); a, b, c, d = k[:-1, :-1], k[1:, :-1], k[1:, 1:], k[:-1, 1:]; ok = np.ones(a.shape, bool)
    if quita: x0, x1, z0, z1 = quita; cx, cz = (X[:-1, :-1] + X[1:, 1:]) / 2, (Z[:-1, :-1] + Z[1:, 1:]) / 2; ok = ~((cx > x0) & (cx < x1) & (cz > z0) & (cz < z1))
    return pos, uvf(X, Z).reshape(-1, 2), np.concatenate([np.stack([a[ok], b[ok], c[ok]], -1), np.stack([a[ok], c[ok], d[ok]], -1)])
B0, B1 = P(-20480, -20480), P(20480, 20480); ubc = lambda X, Z: np.stack([(X - B0[0]) / (B1[0] - B0[0]), (Z - B0[1]) / (B1[1] - B0[1])], -1)
def lineas(a, b, m0, m1, paso): return np.unique(np.r_[np.linspace(a, m0, max(2, int((m0 - a) / paso))), np.linspace(m0, m1, 26), np.linspace(m1, b, max(2, int((b - m1) / paso)))])
mete('cerca', *[(p, u, [t]) for p, u, t in [rejilla(lineas(B0[0], B1[0], A0[0], A1[0], 190), lineas(B0[1], B1[1], A0[1], A1[1], 190), ubc, (A0[0], A1[0], A0[1], A1[1]))]][0])
W0, W1 = G(18.02, -100.48), G(19.98, -97.52); lej = lambda X, Z: np.stack([(X / ke + PLO + 100.5) / 3, (Z / kn + PLA - 18) / 2], -1); mete('lejos', *[(p, u, [t]) for p, u, t in [rejilla(lineas(W0[0], W1[0], B0[0], B1[0], 620), lineas(W0[1], W1[1], B0[1], B1[1], 620), lej, (B0[0], B1[0], B0[1], B1[1]))]][0])
X, Z = np.linspace(A0[0], A1[0], 26), np.linspace(A0[1], A1[1], 26); p, u, t = rejilla(X, Z, lambda X, Z: np.stack([(X - A0[0]) / (A1[0] - A0[0]), (Z - A0[1]) / (A1[1] - A0[1])], -1)); p[:, 1] = 0; mete('campo', p, u, [t])
# ---------- fotos
f = Image.new('RGB', (4096, 4096)); [f.paste(Image.open(f'{DA}/s/{i}_{j}.webp').convert('RGB'), ((i + 4) * 512, (3 - j) * 512)) for i in range(-4, 4) for j in range(-4, 4) if os.path.exists(f'{DA}/s/{i}_{j}.webp')]; f.save(SA + '/cerca.jpg', quality=90); Image.open(DA + '/suelo.webp').convert('RGB').resize((4096, 4096), 3).save(SA + '/lejos.jpg', quality=88)
W = 4096; m = np.asarray(Image.open(DA + '/aero/MMMX.webp').convert('RGB').resize((W, W), 3)).astype(np.float32) / 255; pav, lin_, aer = m[..., 0], m[..., 1], m[..., 2]
ce = lambda e: (e + 20480) / 10; ba = np.asarray(f.resize((W, W), 3, box=(ce(-124.8), 4096 - ce(7086.1), ce(-124.8 + 6144), 4096 - ce(7086.1 - 6144)))).astype(np.float32); ru = lambda n: np.asarray(Image.fromarray((rn.random((W // n + 2, W // n + 2)) * 255).astype(np.uint8)).resize((W, W), 3)).astype(np.float32) / 255 - .5
s1, s2, s3 = ru(96), ru(14), ru(3); pasto = np.stack([128 + 0 * s1, 121 + 0 * s1, 92 + 0 * s1], -1) * (1 + .22 * s1 + .20 * s2 + .22 * s3)[..., None]; sv = lambda a, b, x: np.clip((x - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((x - a) / (b - a), 0, 1))
g = sv(.3, .7, aer)[..., None]; o = ba * (1 - g) + (ba * .35 + pasto * .65) * g; conc = np.stack([158 + 0 * s1, 155 + 0 * s1, 148 + 0 * s1], -1) * (1 + .10 * s1 + .12 * s2 + .07 * s3)[..., None]; asf = np.stack([104 + 0 * s1, 103 + 0 * s1, 101 + 0 * s1], -1) * (1 + .12 * s1 + .10 * s2 + .08 * s3)[..., None]
ta = sv(.62, .30, lin_)[..., None]; k = sv(.35, .60, pav)[..., None]; o = o * (1 - k) + (conc * (1 - ta) + asf * ta) * k; Image.fromarray(np.clip(o, 0, 255).astype(np.uint8)).save(SA + '/campo.jpg', quality=91)
nn = 512; z = np.zeros((nn, nn)); [z.__iadd__(np.asarray(Image.fromarray(np.tile((rn.random((nn // k, nn // k)) * 255).astype(np.uint8), (3, 3))).resize((nn * 3, nn * 3), 3)).astype(float)[nn:2 * nn, nn:2 * nn] / 255 * p_ - p_ / 2) for k, p_ in ((64, .10), (16, .16), (4, .22), (1, .30))]; Image.fromarray(np.clip(127 + z * 190, 0, 255).astype(np.uint8)).save(SA + '/grano.png')
# ---------- pistas: carpeta con su goma y marcas de pintura
PI = [('05L', '23R', 19.427601, -99.0905, 19.4457, -99.058197, 45), ('05R', '23L', 19.427014, -99.085847, 19.444936, -99.053875, 45)]; hu, hv = 256, 8192; y_, x_ = np.linspace(0, 1, hv)[:, None], np.linspace(-1, 1, hu)[None, :]; L_ = 3900
rr = lambda n, k: np.asarray(Image.fromarray((rn.random((hv // n + 2, hu // k + 2)) * 255).astype(np.uint8)).resize((hu, hv), 3)).astype(np.float32) / 255 - .5
c = 92 * (1 + .14 * rr(260, 64) + .10 * rr(24, 12) + .12 * rr(2, 2)); 
for b in (0, 1): d = (y_ if b == 0 else 1 - y_) * L_; goma = np.exp(-((d - 480) / 330) ** 2) * (np.exp(-((np.abs(x_) - .16) / .13) ** 2)) * .62; c = c * (1 - goma * (1 + .5 * rr(40, 3)))
c = c * (1 - .10 * (np.abs((y_ * L_) % 90 - 45) > 44.4)) + 12 * sv(.86, 1, np.abs(x_)); Image.fromarray(np.clip(np.stack([c, c * .99, c * .965], -1), 0, 255).astype(np.uint8)).save(SA + '/pista.jpg', quality=93)
fo = ImageFont.truetype('/tmp/letra.ttf', 300); at = Image.new('L', (6 * 192, 384), 0); dr = ImageDraw.Draw(at)
for i, t in enumerate('0523LR'): im = Image.new('L', (400, 400), 0); ImageDraw.Draw(im).text((200, 200), t, fill=255, font=fo, anchor='mm'); at.paste(im.crop(im.getbbox()).resize((150, 360)), (i * 192 + 21, 12))
r = Image.new('RGBA', at.size, (226, 226, 220, 0)); r.putalpha(at); r.save(SA + '/numeros.png'); MP, MU, MT, NP, NU, NT, PP, PU, PT_ = [], [], [], [], [], [], [], [], []
def cuadro(LP, LU, LT, q, u): k = len(LP); LP += q; LU += u; LT += [(k, k + 1, k + 2), (k, k + 2, k + 3)]
for id1, id2, la0, lo0, la1, lo1, an in PI:
    a, b = np.array(G(la0, lo0)), np.array(G(la1, lo1)); L = np.hypot(*(b - a)); u = (b - a) / L; v = np.array([u[1], -u[0]])           # v: a la derecha
    def pt(s, t, y): e = a + u * s + v * t; return (e[0], y, e[1])
    cuadro(PP, PU, PT_, [pt(-60, -an / 2 - 7, .03), pt(L + 60, -an / 2 - 7, .03), pt(L + 60, an / 2 + 7, .03), pt(-60, an / 2 + 7, .03)], [(-.15, -.015), (-.15, 1.015), (1.15, 1.015), (1.15, -.015)])
    def raya(s0, s1, t0, t1, rev): f_ = (lambda s: L - s) if rev else (lambda s: s); g_ = (lambda t: -t) if rev else (lambda t: t); p0, p1, p2, p3 = pt(f_(s0), g_(t0), .055), pt(f_(s1), g_(t0), .055), pt(f_(s1), g_(t1), .055), pt(f_(s0), g_(t1), .055); cuadro(MP, MU, MT, [p0, p1, p2, p3], [(s0 / 8, t0 / 8), (s1 / 8, t0 / 8), (s1 / 8, t1 / 8), (s0 / 8, t1 / 8)])
    for rev, idn in ((0, id1), (1, id2)):
        for k in range(6): [raya(6, 36, *sorted((sg * (2.7 + k * 3.4), sg * (2.7 + k * 3.4 + 1.8))), rev) for sg in (-1, 1)]
        raya(0, 1.2, -22.5, 22.5, rev); [raya(400, 460, *sorted((sg * 5, sg * 13)), rev) for sg in (-1, 1)]
        for d, n in ((150, 3), (300, 3), (600, 2), (750, 1), (900, 1)): [raya(d, d + 22.5, *sorted((sg * (7 + k * 3.6), sg * (7 + k * 3.6 + 2.2))), rev) for k in range(n) for sg in (-1, 1)]
        def cif(ch, s0, t0): i = '0523LR'.index(ch); f_ = (lambda s: L - s) if rev else (lambda s: s); g_ = (lambda t: -t) if rev else (lambda t: t); cuadro(NP, NU, NT, [pt(f_(s0), g_(t0 - 2.6), .06), pt(f_(s0 + 12), g_(t0 - 2.6), .06), pt(f_(s0 + 12), g_(t0 + 2.6), .06), pt(f_(s0), g_(t0 + 2.6), .06)], [(i / 6, 0), (i / 6, 1), ((i + 1) / 6, 1), ((i + 1) / 6, 0)])
        cif(idn[2], 46, 0); cif(idn[0], 66, -3.4); cif(idn[1], 66, 3.4)
    s = 96
    while s < L - 126: raya(s, s + 30, -.45, .45, 0); s += 50
    [raya(0, L, *sorted((sg * 21.6, sg * 22.5)), 0) for sg in (-1, 1)]
mete('pista', PP, PU, [PT_]); mete('marcas', MP, MU, [MT]); mete('numeros', NP, NU, [NT])
# ---------- rayas amarillas de rodaje
C = json.load(open(DA + '/campo.json'))['MMMX']; YP, YU, YT = [], [], []
for l in C['rayas']:
    q_ = np.stack(P([w[0] for w in l], [w[1] for w in l]), -1); d = np.gradient(q_, axis=0) if len(q_) > 1 else None
    if d is None: continue
    d /= np.maximum(np.hypot(d[:, 0], d[:, 1]), 1e-6)[:, None]; n = np.stack([d[:, 1], -d[:, 0]], -1) * .16
    for i in range(len(q_) - 1): cuadro(YP, YU, YT, [(*(q_[i] - n[i]), 0), (*(q_[i + 1] - n[i + 1]), 0), (*(q_[i + 1] + n[i + 1]), 0), (*(q_[i] + n[i]), 0)], [(0, 0)] * 4)
mete('rodaje', [(x, .045, z) for x, z, _ in YP], YU, [YT])
# ---------- edificios: cajas de verdad (Overture), con el techo de la foto y seis fachadas
F = []; 
for i in range(-3, 4):
    for j in range(-3, 4):
        f_ = f'{DA}/e/{i}_{j}.bin'
        if not os.path.exists(f_): continue
        b = open(f_, 'rb').read(); n4 = np.frombuffer(b, np.uint32, 4); d = np.frombuffer(b, np.uint16, offset=16)[:int(n4.sum()) * 4].reshape(-1, 4); k = 0
        for z_, n in enumerate(n4): e = d[k:k + n]; k += n; l, w = (e[:, 2] & 255) ** 2 / 160., (e[:, 2] >> 8) ** 2 / 160.; F.append(np.stack([i * 5120 + (z_ % 2) * 2560 + e[:, 0] / 65535 * 2560, j * 5120 + (z_ // 2) * 2560 + e[:, 1] / 65535 * 2560, l, w, (e[:, 3] & 255) * 1., (e[:, 3] >> 8) / 255 * math.pi], -1))
F = np.concatenate(F); T = np.fromfile(DA + '/torres2.bin', np.float32).reshape(-1, 6); T = T[(np.abs(T[:, 0]) < 16000) & (np.abs(T[:, 1]) < 16000)]; ae, an_ = (F[:, 0] + 124.8) / 6144 * 2048, (7086.1 - F[:, 1]) / 6144 * 2048; mm = np.asarray(Image.open(DA + '/aero/MMMX.webp').convert('RGB')); de = (ae > 0) & (ae < 2047) & (an_ > 0) & (an_ < 2047); fu = np.ones(len(F), bool); fu[de] = mm[an_[de].astype(int), ae[de].astype(int), 2] < 90; F = F[fu]
d = np.hypot(F[:, 0] - 2950, F[:, 1] - 4010); v = np.sqrt(F[:, 2] * F[:, 3]) * (1 + F[:, 4] / 8) / np.maximum(d, 1500); o_ = np.argsort(-v)[:30000]; F = np.concatenate([F[o_], T]); est = rn.integers(0, 5, len(F)); est[F[:, 4] > 26] = 5; ter = np.array([q_[:6] for q_ in C['ter']]); han = np.array([q_[:6] for q_ in C['han']]); F = np.concatenate([F, ter, han]); est = np.r_[est, np.full(len(ter), 2), np.full(len(han), 6)]; print('edificios', len(F))
x, z = P(F[:, 0], F[:, 1]); l, w, h, an = F[:, 2] / 2, F[:, 3] / 2, F[:, 4], F[:, 5]; u = np.stack([np.cos(an), np.sin(an)], -1); v = np.stack([-u[:, 1], u[:, 0]], -1); y0 = alto(x, z); c0 = np.stack([x, z], -1); es = [c0 + u * (a * l)[:, None] + v * (b * w)[:, None] for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; n = len(F); pos, uv, sub = [], [], [[] for _ in range(8)]; k = 0; ran = rn.random(n) * 9
for i in range(4):
    p0, p1 = es[i], es[(i + 1) % 4]; la = (l if i % 2 == 0 else w) * 2 / 12; q4 = [np.stack([p0[:, 0], y0 - 2, p0[:, 1]], -1), np.stack([p0[:, 0], y0 + h, p0[:, 1]], -1), np.stack([p1[:, 0], y0 + h, p1[:, 1]], -1), np.stack([p1[:, 0], y0 - 2, p1[:, 1]], -1)]; pos.append(np.stack(q4, 1).reshape(-1, 3)); hv_ = h / 12; uv.append(np.stack([np.stack([ran, 0 * h - 2 / 12], -1), np.stack([ran, hv_], -1), np.stack([ran + la, hv_], -1), np.stack([ran + la, 0 * h - 2 / 12], -1)], 1).reshape(-1, 2)); b = k + np.arange(n) * 4; t = np.stack([b, b + 1, b + 2, b, b + 2, b + 3], -1); [sub[s].append(t[est == s]) for s in range(7)]; k += 4 * n
te = np.stack([np.stack([e[:, 0], y0 + h, e[:, 1]], -1) for e in (es[0], es[3], es[2], es[1])], 1).reshape(-1, 3); pos.append(te); uv.append(ubc(te[:, 0], te[:, 2])); b = k + np.arange(n) * 4; sub[7].append(np.stack([b, b + 1, b + 2, b, b + 2, b + 3], -1)); mete('casas', np.concatenate(pos), np.concatenate(uv), [np.concatenate(s) for s in sub])
# seis fachadas de 12 x 12 metros
for s, (pa, vi, nx, ax, ah, nota) in enumerate((((196, 186, 170), (52, 60, 68), 4, .46, .44, 0), ((172, 128, 104), (46, 50, 54), 3, .42, .46, 0), ((206, 200, 188), (60, 70, 78), 5, .55, .40, 0), ((150, 148, 142), (44, 52, 60), 3, .66, .42, 0), ((212, 190, 146), (56, 58, 58), 4, .40, .50, 0), ((132, 134, 134), (58, 66, 72), 5, .86, .62, 1), ((178, 177, 172), (178, 177, 172), 1, 0, 0, 2))):
    n = 512; g_ = np.ones((n, n, 3)) * pa; lo = np.asarray(Image.fromarray((rn.random((10, 10)) * 255).astype(np.uint8)).resize((n, n), 3)).astype(float) / 255 - .5; g_ *= (1 + .12 * lo + .06 * (rn.random((n, n)) - .5))[..., None]
    if nota == 2: g_ *= (1 - .16 * ((np.arange(n) % 16) < 5))[None, :, None]
    for r_ in range(4):
        for c_ in range(nx):
            x0, y0_ = int((c_ + .5 - ax / 2) * n / nx), int((r_ + .5 - ah / 2) * n / 4); x1, y1 = int((c_ + .5 + ax / 2) * n / nx), int((r_ + .5 + ah / 2) * n / 4)
            if x1 <= x0: continue
            br = .75 + .6 * rn.random(); gr = np.linspace(1.35, .8, y1 - y0_)[:, None, None]; g_[max(0, y0_ - 3):y1 + 4, max(0, x0 - 3):x1 + 3] *= .82; g_[y0_:y1, x0:x1] = np.array(vi) * br * gr; g_[y0_:y1, (x0 + x1) // 2 - 1:(x0 + x1) // 2 + 1] = np.array(pa) * .8
        if nota == 0: g_[int((r_ + .98) * n / 4) - 5:int((r_ + .98) * n / 4) + 2] *= .80
    Image.fromarray(np.clip(g_, 0, 255).astype(np.uint8)).save(f'{SA}/muro{s}.jpg', quality=88)
import gzip
with gzip.GzipFile(SA + '/mundo.bytes', 'wb', 9, mtime=0) as o:
    o.write(struct.pack('<i', len(MALLAS)))
    for nom, p, u, subs in MALLAS: b = nom.encode(); o.write(struct.pack('<i', len(b)) + b + struct.pack('<ii', len(p), len(subs)) + struct.pack(f'<{len(subs)}i', *[len(s) for s in subs]) + p.tobytes() + u.tobytes()); [o.write(s.tobytes()) for s in subs]; print(nom, len(p), [len(s) // 3 for s in subs])
# ---------- la misma altura, en rejilla, para que el avión choque con lo que se ve
gx, gz = np.meshgrid(np.linspace(W0[0], W1[0], 800), np.linspace(W0[1], W1[1], 560)); al_ = alto(gx, gz)
with open(SA + '/alturas.bytes', 'wb') as o: o.write(struct.pack('<iiffff', 800, 560, W0[0], W0[1], W1[0], W1[1]) + np.clip(al_ * 5, -32000, 32000).round().astype('<i2').tobytes())
