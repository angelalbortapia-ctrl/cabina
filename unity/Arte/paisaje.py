# python3 paisaje.py : hornea para Unity lo que hace bonito al mundo de la app web: foto de 10 m, calles, plataformas, relieve, casas de verdad,
# aeropuertos, monumentos y nubes. Antes hay que sacar la geometría del juego web: traspaso/pruebas/saca3d.js -> /tmp/saca.json.
# Todo queda en metros del juego (x al este, z al norte, y sobre la pista 05R). Las imágenes van volteadas: en Unity v = 0 es el norte, como en la web.
import os, re, json, base64, io, struct, math, numpy as np
AQ = os.path.dirname(os.path.abspath(__file__)); fu = open(AQ + '/mundo.py').read(); exec(fu[:fu.index("B0, B1 = P(-20480")].replace('__file__', "AQ + '/mundo.py'")); PA = AQ + '/../Assets/Arte/Paisaje'; os.makedirs(PA, exist_ok=True)
EX, EC = ke / KX, (LO0 - PLO) * ke; NX, NC = kn / KY, (LA0 - PLA) * kn; vo = lambda im: im.transpose(Image.FLIP_TOP_BOTTOM); inf = dict(e=[EX, EC], n=[NX, NC])
def lado(e0, n1, t): return [EC + e0 * EX, NC + n1 * NX, t * EX, t * NX]            # esquina noroeste y tamaño, ya en metros del juego
def mosaico(dr, i0, j0, N, modo): f = Image.new(modo, (N * 512, N * 512)); [f.paste(Image.open(f'{DA}/{dr}/{i}_{j}.webp').convert(modo), ((i - i0) * 512, (j0 + N - 1 - j) * 512)) for i in range(i0, i0 + N) for j in range(j0, j0 + N) if os.path.exists(f'{DA}/{dr}/{i}_{j}.webp')]; return f
import sys; solo = sys.argv[1:]; toca = lambda n: not solo or n in solo
if toca('fotos'):
    f = mosaico('s', -6, -10, 16, 'RGB'); base = Image.open(DA + '/suelo.webp').convert('RGB'); vo(f).save(PA + '/foto.jpg', quality=86, subsampling=0); vo(base).save(PA + '/valle.jpg', quality=90, subsampling=0)
    vo(mosaico('n', -4, -4, 8, 'L')).save(PA + '/calles.jpg', quality=88); vo(Image.open(DA + '/capas.webp').convert('RGB')).save(PA + '/capas.png'); vo(Image.open(DA + '/aero/MMMX.webp').convert('RGB')).save(PA + '/aero.png')
    h = H.astype(np.float32); ex, ny = 2 * KX / 1024, 2 * KY / 1024; gx = np.zeros_like(h); gy = np.zeros_like(h); gx[:, 1:-1] = -(h[:, 2:] - h[:, :-2]) / ex; gy[1:-1] = (h[2:] - h[:-2]) / ny * -1; l = np.sqrt(gx * gx + gy * gy + 1); nx, nz = gx / l, -gy / l   # x al este y z al norte
    vo(Image.fromarray(np.stack([(nx * .5 + .5) * 255, (nz * .5 + .5) * 255, 0 * nx], -1).round().astype(np.uint8))).save(PA + '/normal.png')
    # números de pista, blanco sobre negro: cada renglón es una cabecera
    fo = ImageFont.truetype('/tmp/letra.ttf', 300); at = Image.new('L', (256, 8 * 256), 0)
    def cifra(t, w, h_): im = Image.new('L', (500, 420), 0); ImageDraw.Draw(im).text((250, 210), t, fill=255, font=fo, anchor='mm'); return im.crop(im.getbbox()).resize((w, h_), 3)
    for i, t in enumerate(('05L', '23R', '05R', '23L', '12R', '30L', '12L', '30R')): at.paste(cifra(t[0], 78, 116), (44, i * 256 + 14)); at.paste(cifra(t[1], 78, 116), (134, i * 256 + 14)); at.paste(cifra(t[2], 70, 96), (93, i * 256 + 146))
    vo(at).save(PA + '/cabeceras.png'); [Image.open(f'{DA}/nubes-{q}.webp').convert('RGB' if q != 'o' else 'L').save(f'{PA}/nubes_{q}.png') for q in 'abo']
inf.update(foto=lado(-6 * 5120, 6 * 5120, 16 * 5120), calles=lado(-4 * 5120, 4 * 5120, 8 * 5120), aero=lado(-124.8, 7086.1, 6144.), valle=[*[(-100.5 - PLO) * ke, (20 - PLA) * kn], 3 * ke, 2 * kn])
# ---------- altura fina, la misma con la que se arma el terreno de cerca
N_ = 1025; B0, B1 = P(-20480, -20480), P(20480, 20480); gx, gz = np.meshgrid(np.linspace(B0[0], B1[0], N_), np.linspace(B0[1], B1[1], N_)); al = alto(gx, gz); inf['altura'] = [float(B0[0]), float(B0[1]), float(B1[0]), float(B1[1])]
if toca('altura'): open(PA + '/altura.bytes', 'wb').write(np.clip(al * 8 + 8192, 0, 65535).round().astype('<u2').tobytes())
def alta(x, z): u, v = np.clip((np.asarray(x) - B0[0]) / (B1[0] - B0[0]) * (N_ - 1), 0, N_ - 1.001), np.clip((np.asarray(z) - B0[1]) / (B1[1] - B0[1]) * (N_ - 1), 0, N_ - 1.001); i, j = u.astype(int), v.astype(int); f, g = u - i, v - j; return (al[j, i] * (1 - f) + al[j, i + 1] * f) * (1 - g) + (al[j + 1, i] * (1 - f) + al[j + 1, i + 1] * f) * g
# ---------- casas: 12 bytes cada una, en cuadros de 2.5 km y de la más vistosa a la más chica; las torres aparte, con sus medidas completas
def casas(archivo, cuadros, torres):
    o, dat, off = [struct.pack('<ii', len(cuadros), len(torres))], [], 0
    for x0, z0, sx, sz, q, S in cuadros: o.append(struct.pack('<ffffffii', x0, z0, sx, sz, float(S.min()), float(S.max()), len(q), off)); b = np.empty((len(q), 3), '<u4'); b[:, 0] = q[:, 0] | q[:, 1] << 16; b[:, 1] = q[:, 2] | q[:, 3] << 16; b[:, 2] = S.astype('<f4').view('<u4'); dat.append(b.tobytes()); off += len(q)
    open(PA + '/' + archivo, 'wb').write(b''.join(o + dat) + torres.astype('<f4').tobytes()); print(archivo, off, 'casas', len(torres), 'torres')
if toca('casas'):
    C = json.load(open(DA + '/campo.json'))['MMMX']; ae0, ae1 = np.array([[p[0], p[1]] for p in [(0, 0)]]), 0; PIW = []
    for a0, o0, a1, o1 in ((19.427601, -99.0905, 19.4457, -99.058197), (19.427014, -99.085847, 19.444936, -99.053875)): p0, p1 = np.array([(o0 - LO0) * KX, (a0 - LA0) * KY]), np.array([(o1 - LO0) * KX, (a1 - LA0) * KY]); L_ = np.hypot(*(p1 - p0)); PIW.append((p0, (p1 - p0) / L_, L_))
    def libre(e, n):
        ok = np.ones(len(e), bool)
        for x, y, l, w, h in C['quita']: s, c = math.sin(h), math.cos(h); a, b = e - x, n - y; ok &= ~((np.abs(a * s + b * c) < w / 2) & (np.abs(a * c - b * s) < l / 2))
        for p0, u, L_ in PIW: a, b = e - p0[0], n - p0[1]; ok &= ~((a * u[0] + b * u[1] > -330) & (a * u[0] + b * u[1] < L_ + 330) & (np.abs(a * u[1] - b * u[0]) < 95))
        return ok
    cu = []
    for i in range(-4, 4):
        for j in range(-4, 4):
            f_ = f'{DA}/e/{i}_{j}.bin'
            if not os.path.exists(f_): continue
            b = open(f_, 'rb').read(); n4 = np.frombuffer(b, '<u4', 4); d = np.frombuffer(b, '<u2', offset=16)[:int(n4.sum()) * 4].reshape(-1, 4); k = 0
            for z_, n in enumerate(n4):
                q = d[k:k + n].astype(np.uint32); k += n; x0, y0 = i * 5120 + z_ % 2 * 2560, j * 5120 + (z_ >> 1) * 2560; e, no = x0 + q[:, 0] / 65535 * 2560, y0 + q[:, 1] / 65535 * 2560; ok = libre(e, no); q, e, no = q[ok], e[ok], no[ok]
                if len(q): x, z = P(e, no); cu.append((EC + x0 * EX, NC + y0 * NX, 2560 * EX, 2560 * NX, q, alta(x, z)))
    T = np.fromfile(DA + '/torres2.bin', np.float32).reshape(-1, 6); T = T[(np.abs(T[:, 0]) < 20400) & (np.abs(T[:, 1]) < 20400) & libre(T[:, 0], T[:, 1])]; x, z = P(T[:, 0], T[:, 1]); casas('casas.bytes', cu, np.stack([x, z, T[:, 2], T[:, 3], T[:, 4], T[:, 5], alta(x, z), 0 * x], -1))
# ---------- piezas: lo que sale del juego web, por material. 32 bytes por vértice: posición, normal y color en 8 bits, uv y qué es
if toca('piezas'):
    r = json.load(open('/tmp/saca.json'))['r']; im = [Image.open(io.BytesIO(base64.b64decode(i[1].split(',')[1]))).convert('RGB') for i in r['im']]; rep = [i[4:] for i in r['im']]; tam = {}
    # todas las texturas en una sola hoja de 1024: fachada, cristal, lámina y letreros
    hoja = Image.new('RGB', (1024, 1024), 'white'); LUG = {}; let = 0
    for i, m in enumerate(im):
        if m.size == (512, 256): LUG[i] = ('vid', 2); hoja.paste(m, (0, 0)); hoja.paste(m, (512, 0))
        elif m.size == (512, 176): LUG[i] = ('let', let); hoja.paste(m.resize((512, 128), 3), (let % 2 * 512, 512 + let // 2 * 128)); let += 1
    cua = [i for i, m in enumerate(im) if m.size == (256, 256)]; mu, la = sorted(cua, key=lambda i: rep[i][1])[::-1][:2]; LUG[mu], LUG[la] = ('mur', 1), ('lam', 3)
    im[mu].save(PA + '/mur.png'); im[la].save(PA + '/lam.png'); [m.save(PA + '/vid.png') for m in im if m.size == (512, 256)][:1]; L4 = Image.new('RGB', (1024, 1024)); [L4.paste(im[i].resize((512, 256), 3), (LUG[i][1] % 2 * 512, LUG[i][1] // 2 * 256)) for i in LUG if LUG[i][0] == 'let']; L4.save(PA + '/letreros.png'); inf['rep'] = {LUG[i][0]: rep[i] for i in LUG if LUG[i][0] != 'let'}
    G3 = {}
    def mete3(gr, A, clase, u=None):
        """A: x al este, y arriba, z al sur (three). clase: 0 pintado, 1 muro, 2 cristal, 3 lámina, 4 letrero, 5 avión, 6 raya, 7 foco"""
        A = A.reshape(-1, 11).copy(); A[:, 2] *= -1; A[:, 5] *= -1; A = A.reshape(-1, 3, 11)[:, ::-1].reshape(-1, 11); G3.setdefault(gr, []).append((A, clase))
    MON = [(19.42703, -99.16767, 0), (19.4326, -99.1332, 0), (19.43455, -99.13312, -.06), (19.43235, -99.13128, -.03), (19.48395, -99.1179, 0), (19.48476, -99.11745, 0), (19.30288, -99.15047, .02), (19.42046, -99.1819, .35), (19.43618, -99.15457, 0)]
    cun0 = None
    for k, v in r['L'].items():
        g, t, ro, me = k.split('|'); A = np.concatenate([np.frombuffer(base64.b64decode(q), '<f4').reshape(-1, 11) for q in v]).copy()
        if g.startswith('torre') and g != 'torre0' or g == 'vida': continue
        cl = 0
        if t: q, n = LUG[int(t)]; cl = {'mur': 1, 'vid': 2, 'lam': 3, 'let': 4}[q]
        if cl == 4: A[:, 9] = (A[:, 9] * .98 + .01 + n % 2) / 2; A[:, 10] = 1 - (1 - A[:, 10] + n // 2) / 4
        elif cl: A[:, 9:] *= rep[int(t)]
        elif ro == '0.36': cl = 5
        elif ro == '0.8': cl = 6
        elif ro == '0.4': cl = 7
        if g.startswith('mon'): la, lo, gi = MON[int(g[3:])]; x, z = G(la, lo); A[:, 0] += x; A[:, 2] -= z; A[:, 1] += alta(x, z); mete3('ciudad', A, cl); continue
        ic = 'cun' if g == 'cun' else 'aero'; e0, n0 = r[ic]; x, z = P(e0, n0); A[:, 0] = A[:, 0] * EX + x; A[:, 2] = A[:, 2] * NX - z
        if ic == 'cun': C0 = np.array(G(21.036, -86.8765)); A[:, 0] -= C0[0]; A[:, 2] += C0[1]; A[:, 1] += 19 * .3048
        mete3(ic, A, cl)
    out = [struct.pack('<i', len(G3))]
    for g, L in G3.items():
        A = np.concatenate([a for a, _ in L]); c = np.concatenate([np.full(len(a), q, np.uint8) for a, q in L]); rg = np.zeros(len(A), [('p', '<f4', 3), ('n', 'i1', 4), ('c', 'u1', 4), ('u', '<f4', 2)]); rg['p'] = A[:, :3]; rg['n'][:, :3] = np.clip(A[:, 3:6] * 127, -127, 127).round(); rg['c'][:, :3] = np.clip(np.sqrt(np.clip(A[:, 6:9], 0, 1)) * 255, 0, 255).round(); rg['c'][:, 3] = c * 32; rg['u'] = A[:, 9:]
        # vértices repetidos fuera
        u, ix = np.unique(rg.view(np.dtype((np.void, rg.dtype.itemsize))), return_inverse=True); u = u.view(rg.dtype); b = g.encode(); out += [struct.pack('<i', len(b)), b, struct.pack('<ii', len(u), len(ix)), u.tobytes(), ix.astype('<u4').ravel().tobytes()]; print(g, len(A) // 3, 'triángulos', len(u), 'vértices', A[:, :3].min(0).round(), A[:, :3].max(0).round())
    open(PA + '/piezas.bytes', 'wb').write(b''.join(out)); p = r['cunP']; print('Cancún', p)
# ---------- nubes: la lista de la web y la sombra que dejan
def az(s):
    def f(): f.s = f.s * 16807 % 2147483647; return f.s / 2147483647
    f.s = s; return f
if toca('nubes'):
    r_, L = az(77), []; aL = lambda la, lo: ((lo - LO0) * KX, (la - LA0) * KY); pe, pn = aL(19.0225, -98.6278)
    for i in range(40): f = i / 40; d = 120 + f * f * 15500; w = 190 + 1500 * f ** .8; L.append((pe + d * .93 + (r_() - .5) * 700 * f, pn + d * .36 + (r_() - .5) * 900 * f, 5390 + 620 * (1 - math.exp(-f * 7)) + (r_() - .5) * 260 * f - w * .45, w, 6 + i % 2, 1 if r_() > .5 else 0, .60 * (1 - f) ** 1.1 + .05))
    for la, lo, n, alt in ((19.18, -98.70, 6, 4650), (19.32, -98.74, 5, 4500), (19.13, -99.80, 7, 4900), (19.05, -99.32, 9, 4150), (18.98, -99.06, 8, 4000), (19.62, -98.78, 6, 4300), (19.72, -99.45, 6, 4250), (18.98, -98.42, 6, 4350), (19.24, -98.00, 6, 4750), (18.72, -99.5, 8, 3800), (19.5, -98.42, 6, 4300), (19.30, -99.42, 7, 4300), (19.58, -99.20, 5, 4250), (18.80, -98.85, 7, 3950), (19.42, -98.90, 4, 4350), (19.34, -99.22, 3, 4300)):
        for j in range(n):
            c0 = la + (r_() - .5) * .16; ce_, cn = aL(c0, lo + (r_() - .5) * .2); W = 620 + r_() ** 2 * 1500; m = 2 + math.floor(r_() * 3 + W / 900)
            for k in range(m): w = W * (.45 + .5 * r_() if k else 1); L.append((ce_ + ((r_() - .5) * 2.2 * W if k else 0), cn + ((r_() - .5) * 1.6 * W if k else 0), alt + (r_() - .5) * 60, w, math.floor(r_() * 8) % 8, 1 if r_() > .5 else 0, .7 if w < 420 else .97))
    A = np.array(L); x, z = P(A[:, 0], A[:, 1]); A[:, 0], A[:, 1] = x, z; A[:, 2] -= ELEV; open(PA + '/nubes.bytes', 'wb').write(struct.pack('<i', len(A)) + A.astype('<f4').tobytes()); n = 1024; s = np.zeros((n, n)); yy, xx = np.mgrid[0:n, 0:n]
    for x, z, _, w, _, _, o in A: R_ = w / 200000 * n * .95; X, Y = (x / 200000 + .5) * n, (z / 200000 + .5) * n; q = np.hypot(xx + .5 - X, yy + .5 - Y); a = np.interp(q / R_, [.15, .6 * .85 + .15, 1], [.8, .45, 0]) * o * (q < R_); s = s + a * (1 - s)
    Image.fromarray(np.clip(s * 255, 0, 255).astype(np.uint8)).transpose(Image.FLIP_TOP_BOTTOM).save(PA + '/sombra_nubes.png'); print('nubes', len(A))       # aquí v = 0 es el sur
# ---------- tabla de color: de lo que se debe ver en pantalla a la luz que hay que darle a Unity para que, ya revelada, se vea así
if toca('tabla'):
    IN = np.array([[0.544814746488245, 0.373787398372697, 0.0813978551390581], [0.140416948464053, 0.754137554567394, 0.105445496968552], [0.0888104196149096, 0.178871756420858, 0.732317823964232]]); OU = np.array([[1.96488741169489, -0.855988495690215, -0.108898916004672], [-0.299313364904742, 1.32639796461980, -0.0270845997150571], [-0.164352742528393, -0.238183969428088, 1.40253671195648]])
    ct, mid, ta, sl, wh = 1.193, .18, .5889541, .97826, 16.29; EXP, CON, SAT = 2 ** .45, 1.10, 1.08
    def curva(x): x = np.minimum(x, wh); sm = 1 - mid; w = (wh - .18) ** 2 / sm * sl; s = x - .18; a = sl * s; s = a * (1 + s / w) / (1 + a / sm) + mid; t = np.maximum(x, 0) ** ct; t = t / (t + ta); return np.where(x >= .18, s, t)
    lc = lambda x: np.where(x > .011361, .244161 * np.log10(np.maximum(5.555556 * x + .047996, 1e-9)) + .386036, 5.301883 * x + .092819); ilc = lambda y: np.where(y > 5.301883 * .011361 + .092819, (10 ** ((y - .386036) / .244161) - .047996) / 5.555556, (y - .092819) / 5.301883); lu = np.array([.2126729, .7151522, .0721750])
    def revela(c): d = np.maximum(np.einsum('ij,...j', OU, np.minimum(curva(np.einsum('ij,...j', IN, np.maximum(c * EXP, 0))), 1)), 0); d = np.maximum(ilc((lc(d) - .4135884) * CON + .4135884), 0); l = (d @ lu)[..., None]; return np.clip(l + SAT * (d - l), 0, 1)
    n = 33; g = np.linspace(0, 1, n); D_ = np.stack(np.meshgrid(g, g, g, indexing='ij'), -1); lin_ = np.where(D_ <= .04045, D_ / 12.92, ((D_ + .055) / 1.055) ** 2.4); l = (lin_ @ lu)[..., None]; d = np.maximum(l + (lin_ - l) / SAT, 0); d = np.maximum(ilc((lc(d) - .4135884) / CON + .4135884), 0); xs = np.r_[np.linspace(0, .2, 4000), np.geomspace(.2, wh, 8000)]; ys = curva(xs); q = np.einsum('ij,...j', np.linalg.inv(OU), d); c = np.einsum('ij,...j', np.linalg.inv(IN), np.interp(q, ys, xs)) / EXP; c = np.clip(c, 0, 4)       # con 4 Unity ya llega al blanco; más solo haría halo
    e = np.abs(revela(c) ** (1 / 2.2) - lin_ ** (1 / 2.2)); print('error medio de color', e.mean().round(4), 'en tonos normales', e[(D_.max(-1) < .9) & (D_.max(-1) - D_.min(-1) < .4)].max().round(4))
    open(PA + '/tabla.bytes', 'wb').write(np.concatenate([c, np.ones((n, n, n, 1))], -1).transpose(2, 1, 0, 3).astype('<f2').tobytes())      # rojo corre más rápido
json.dump(inf, open('/tmp/paisaje.json', 'w')); print(json.dumps(inf))
# ---------- pistas, en metros del juego: umbral, dirección, largo, ancho y renglón de sus números
def pis(la0, lo0, la1, lo1, an, k, c=(0, 0)): a, b = np.array(G(la0, lo0)) - c, np.array(G(la1, lo1)) - c; L = np.hypot(*(b - a)); u = (b - a) / L; return [*map(float, (*a, *u))], [float(L), an, k, 0]
C0 = np.array(G(21.036, -86.8765)); m0, m1 = pis(19.427601, -99.0905, 19.4457, -99.058197, 45, 0), pis(19.427014, -99.085847, 19.444936, -99.053875, 45, 1); c0, c1 = pis(21.0453, -86.890999, 21.0278, -86.8629, 60, 2, C0), pis(21.054703, -86.881378, 21.040659, -86.858963, 45, 3, C0)
json.dump(dict(inf, mex=dict(_PA0=m0[0], _PA1=m0[1], _PB0=m1[0], _PB1=m1[1], _Plat=[0, 0, 0, 0]), cun=dict(_PA0=c0[0], _PA1=c0[1], _PB0=c1[0], _PB1=c1[1], _Plat=[700, 2700, -760, -330])), open(PA + '/pistas.json', 'w'))
