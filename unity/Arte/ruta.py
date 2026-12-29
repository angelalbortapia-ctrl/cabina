# python3 ruta.py : el camino de México a Cancún (relieve y color de datos/mx) y el aeropuerto de Cancún con su costa. Reusa las piezas de mundo.py.
# La costa, la laguna y la ciudad de cerca son aproximadas: van trazadas a mano sobre coordenadas conocidas. Los edificios son inventados.
import re, sys, os; AQ = os.path.dirname(os.path.abspath(__file__)); fu = open(AQ + '/mundo.py').read(); corta = lambda a, b: fu[fu.index(a):fu.index(b)]
exec(fu[:fu.index("B0, B1 = P(-20480")].replace("__file__", "AQ + '/mundo.py'")); from scipy.ndimage import distance_transform_edt, gaussian_filter, zoom
MEX = alto; MALLAS.clear(); LO0_, LO1_, LAN, LAS = -102, -86, 24, 16; D_ = 240; W_, H_ = (LO1_ - LO0_) * D_, (LAN - LAS) * D_; col = np.zeros((H_, W_, 3), np.float32) + (13, 32, 49); al = np.zeros((H_, W_), np.float32); ti = np.zeros((H_, W_), np.float32)
for x in range(LO0_, LO1_, 2):
    for y in range(LAS + 2, LAN + 1, 2):
        f, h = f'{DA}/mx/f{x}_{y}.webp', f'{DA}/mx/h{x}_{y}.webp'
        if not os.path.exists(f): continue
        i, j = (x - LO0_) * D_, (LAN - y) * D_; col[j:j + 480, i:i + 480] = np.asarray(Image.open(f).convert('RGB')); q_ = np.asarray(Image.open(h).convert('RGB')).astype(np.float32); al[j:j + 480, i:i + 480] = (q_[..., 0] * 256 + q_[..., 1]) * 2; ti[j:j + 480, i:i + 480] = q_[..., 2]
tierra = ti > 131; al *= tierra; print('tierra', tierra.mean(), 'alto', al.max())
# manchas de ciudad y agua baja junto a la costa del Caribe
U_ = json.load(open(DA + '/mx/urbe.json')); im = Image.new('L', (W_, H_)); dr = ImageDraw.Draw(im); [dr.polygon([((q_[i] / 1000 - LO0_) * D_, (LAN - q_[i + 1] / 1000) * D_) for i in range(0, len(q_), 2)], fill=255) for q_ in U_ if len(q_) > 6]; ur = (gaussian_filter(np.asarray(im).astype(np.float32) / 255, .8) * tierra)[..., None]; col = col * (1 - ur * .75) + np.array([136, 131, 122]) * ur * .75
d = distance_transform_edt(~tierra) * .46; lon = np.linspace(LO0_, LO1_, W_)[None, :]; car = np.clip((lon + 88.6) / .8, 0, 1); ag = np.exp(-d / (3.5 + 6 * car))[..., None] * (~tierra)[..., None]; col = col * (1 - ag * .8) + (np.array([52, 160, 168]) * car[..., None] + np.array([62, 104, 104]) * (1 - car[..., None])) * ag * .8; col = np.clip(col * 1.06, 0, 255)
Image.fromarray(col.astype(np.uint8)).resize((8192, 4096), 3).transpose(Image.FLIP_TOP_BOTTOM).save(SA + '/ruta.jpg', quality=88)
def altR(la, lo):
    u, v = np.clip((np.asarray(lo) - LO0_) * D_ - .5, 0, W_ - 1.01), np.clip((LAN - np.asarray(la)) * D_ - .5, 0, H_ - 1.01); i, j = u.astype(int), v.astype(int); f, g = u - i, v - j; return (al[j, i] * (1 - f) + al[j, i + 1] * f) * (1 - g) + (al[j + 1, i] * (1 - f) + al[j + 1, i + 1] * f) * g
CLA, CLO = 21.036, -86.8765; C0 = np.array(G(CLA, CLO)); LADO = 17000; W0, W1 = np.array(G(18.02, -100.48)), np.array(G(19.98, -97.52))
def lin(v, *c): return np.unique(np.r_[v, c])
xs = lin(np.linspace(G(0, -101.9)[0], G(0, -86.02)[0], 470), W0[0] + 5000, W1[0] - 5000, C0[0] - LADO, C0[0] + LADO); zs = lin(np.linspace(G(16.1, 0)[1], G(23.9, 0)[1], 250), W0[1] + 5000, W1[1] - 5000, C0[1] - LADO, C0[1] + LADO)
X, Z = np.meshgrid(xs, zs); la, lo = Z / kn + PLA, X / ke + PLO; Y = altR(la, lo) - ELEV; de = (X > W0[0] + 100) & (X < W1[0] - 100) & (Z > W0[1] + 100) & (Z < W1[1] - 100); Y[de] -= 260; n, m = X.shape; k = np.arange(n * m).reshape(n, m); a, b, c, e = k[:-1, :-1], k[1:, :-1], k[1:, 1:], k[:-1, 1:]; mx, mz = (X[:-1, :-1] + X[1:, 1:]) / 2, (Z[:-1, :-1] + Z[1:, 1:]) / 2
ok = ~((mx > W0[0] + 5000) & (mx < W1[0] - 5000) & (mz > W0[1] + 5000) & (mz < W1[1] - 5000)) & ~((abs(mx - C0[0]) < LADO) & (abs(mz - C0[1]) < LADO)); mete('ruta', np.stack([X, Y, Z], -1).reshape(-1, 3), np.stack([(lo - LO0_) / (LO1_ - LO0_), (la - LAS) / (LAN - LAS)], -1).reshape(-1, 2), [np.concatenate([np.stack([a[ok], b[ok], c[ok]], -1), np.stack([a[ok], c[ok], e[ok]], -1)])])
gl, gn = np.linspace(-101.9, -86.02, 794), np.linspace(16.1, 23.9, 390); LO_, LA_ = np.meshgrid(gl, gn); hg = altR(LA_, LO_)
# ---------- Cancún de cerca, en metros desde el centro del aeropuerto
def esc(nom):
    global MALLAS
    import gzip
    with gzip.GzipFile(SA + '/' + nom, 'wb', 9, mtime=0) as o:
        o.write(struct.pack('<i', len(MALLAS)))
        for q_, p, u, subs in MALLAS: b = q_.encode(); o.write(struct.pack('<i', len(b)) + b + struct.pack('<ii', len(p), len(subs)) + struct.pack(f'<{len(subs)}i', *[len(s) for s in subs]) + p.tobytes() + u.tobytes()); [o.write(s.tobytes()) for s in subs]; print(q_, len(p), [len(s) // 3 for s in subs])
    MALLAS.clear()
esc('ruta.bytes'); G_ = G; G = lambda la, lo: tuple(np.array(G_(la, lo)) - C0); W = 2560; ELC = 19 * .3048; V3 = lambda *q: np.array(q, np.float32); pix = lambda la, lo: tuple(np.array([G(la, lo)[0] + LADO, LADO - G(la, lo)[1]]) / (2 * LADO) * W); K = W / (2 * LADO)
COSTA = [(21.25, -86.803), (21.20, -86.804), (21.183, -86.806), (21.168, -86.813), (21.158, -86.806), (21.150, -86.797), (21.143, -86.792), (21.139, -86.800), (21.130, -86.812), (21.110, -86.824), (21.085, -86.832), (21.062, -86.826), (21.045, -86.808), (21.036, -86.790), (21.030, -86.781), (21.005, -86.795), (20.970, -86.814), (20.930, -86.835), (20.88, -86.862)]; TIRA = [(21.143, -86.793), (21.139, -86.772), (21.137, -86.752), (21.134, -86.745), (21.115, -86.754), (21.098, -86.762), (21.078, -86.772), (21.060, -86.779), (21.045, -86.783), (21.032, -86.783)]
im = Image.new('L', (W, W)); dr = ImageDraw.Draw(im); pc = [pix(*q_) for q_ in COSTA]; dr.polygon([(-9, -9)] + [(pc[0][0], -9)] + pc + [(pc[-1][0], W + 9), (-9, W + 9)], fill=255); pt_ = [pix(*q_) for q_ in TIRA]; dr.line(pt_, fill=255, width=int(400 * K), joint='curve'); [dr.ellipse((x - 200 * K, y - 200 * K, x + 200 * K, y + 200 * K), fill=255) for x, y in pt_]
Hv = 0; rr = lambda n: np.asarray(Image.fromarray((rn.random((W // n + 2, W // n + 2)) * 255).astype(np.uint8)).resize((W, W), 3)).astype(np.float32) / 255 - .5; bo = gaussian_filter(np.asarray(im).astype(np.float32) / 255, 3) + .30 * rr(48) + .16 * rr(14); T_ = bo > .5; dA, dT = (distance_transform_edt(~T_) / K).astype(np.float32), (distance_transform_edt(T_) / K).astype(np.float32)
yy, xx = np.mgrid[0:W, 0:W].astype(np.float32); xm, zm = xx / K - LADO, LADO - yy / K; plag = np.array([G(21.137, -86.80), G(21.143, -86.79), G(21.137, -86.752), G(21.098, -86.762), G(21.060, -86.779), G(21.036, -86.784), G(21.05, -86.83), G(21.11, -86.835)]); im = Image.new('L', (W, W)); ImageDraw.Draw(im).polygon([((x + LADO) * K, (LADO - z) * K) for x, z in plag], fill=255); lag = gaussian_filter(np.asarray(im).astype(np.float32) / 255, 4) * (~T_).astype(np.float32)
sel = V3(62, 75, 47) * (1 + .30 * rr(90) + .30 * rr(16) + .34 * rr(4) + .22 * rr(1))[..., None]; sel = sel + V3(26, 18, 6) * np.clip(rr(220) * 3, 0, 1)[..., None]
def suave(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
ZU = [(21.158, -86.848, 4300), (21.175, -86.875, 3300), (21.092, -86.847, 1900), (21.14, -86.89, 2200)]; urb = np.zeros((W, W), np.float32)
for la_, lo_, r in ZU: x, z = G(la_, lo_); urb = np.maximum(urb, 1 - suave(r * .82, r * 1.05, np.hypot(xm - x, zm - z) + 500 * rr(120)))
gx_, gz_ = (xm * .995 + zm * .1) % 96, (zm * .995 - xm * .1) % 74; calle = ((gx_ < 11) | (gz_ < 10)); man = rn.random((900, 900)).astype(np.float32); ma = man[(((zm * .995 - xm * .1) // 74).astype(int)) % 900, (((xm * .995 + zm * .1) // 96).astype(int)) % 900]; ciu = np.where(calle[..., None], V3(120, 118, 114), V3(168, 160, 146) * (.72 + .42 * ma)[..., None] * (1 + .5 * rr(1))[..., None]); ciu = np.where((ma > .86)[..., None] & ~calle[..., None], sel * 1.25, ciu)
tie = sel * (1 - urb[..., None]) + ciu * urb[..., None]; arena = V3(232, 222, 198); ea = (1 - suave(25, 60, dT)) * (lag < .01) * suave(-.02, .02, gaussian_filter(((~T_) & (lag < .3)).astype(np.float32), 9) - .05); tie = tie * (1 - ea[..., None]) + arena * ea[..., None]
bar = suave(0, 1, np.clip((xm - (zm * .0 + 0)) / LADO, 0, 1)); mar = V3(112, 214, 204) * np.exp(-dA / 260)[..., None] + V3(38, 158, 176) * (np.exp(-dA / 1500) - np.exp(-dA / 260))[..., None] + V3(14, 78, 118) * (1 - np.exp(-dA / 1500))[..., None]; mar *= (1 + .10 * rr(60) + .06 * rr(10))[..., None]; lagc = V3(62, 124, 112) * (1 + .14 * rr(70))[..., None]; mar = mar * (1 - lag[..., None]) + lagc * lag[..., None]; fo_ = np.where(T_[..., None], tie, mar)
# hacia la orilla se funde con el color del camino
bd = np.minimum(np.minimum(xx, W - xx), np.minimum(yy, W - yy)) / K; la2, lo2 = (zm + C0[1]) / kn + PLA, (xm + C0[0]) / ke + PLO; u_, v_ = np.clip((lo2 - LO0_) * D_, 0, W_ - 1).astype(int), np.clip((LAN - la2) * D_, 0, H_ - 1).astype(int); lejc = gaussian_filter(col[v_, u_], (6, 6, 0)); t = suave(2500, 0, bd)[..., None]; fo_ = fo_ * (1 - t) + lejc * t; Image.fromarray(np.clip(fo_, 0, 255).astype(np.uint8)).transpose(Image.FLIP_TOP_BOTTOM).save(SA + '/cancun.jpg', quality=90)
WH = W; hv = np.where(T_, ELC * suave(0, 160, dT) + .4 * (T_), 0); hv = gaussian_filter(hv.astype(np.float32), 2); ltr = lambda x, z: hv[np.clip(((LADO - np.asarray(z)) * K).astype(int), 0, WH - 1), np.clip(((np.asarray(x) + LADO) * K).astype(int), 0, WH - 1)]
CA = 2700.; mask = lambda x, z: (abs(x) < CA) & (abs(z) < CA)
def alto(x, z): x, z = np.asarray(x, float), np.asarray(z, float); r = np.maximum(abs(x), abs(z)); f = suave(CA + 1200, CA, r); return ltr(x, z) * (1 - f) + ELC * f
ubc = lambda X, Z: np.stack([(X + LADO) / (2 * LADO), (Z + LADO) / (2 * LADO)], -1); li = lineas(-LADO, LADO, -CA, CA, 180) if 'lineas' in globals() else np.unique(np.r_[np.linspace(-LADO, -CA, 80), np.linspace(-CA, CA, 26), np.linspace(CA, LADO, 80)]); p, u, t = rejilla(li, li, ubc, (-CA, CA, -CA, CA)); mete('cerca', p, u, [t]); q_ = np.linspace(-CA, CA, 20); p, u, t = rejilla(q_, q_, lambda X, Z: np.stack([(X + CA) / (2 * CA), (Z + CA) / (2 * CA)], -1)); p[:, 1] = ELC; mete('campo', p, u, [t])
PIS = [('12R', '30L', 21.0453, -86.890999, 21.0278, -86.8629, 60), ('12L', '30R', 21.054703, -86.881378, 21.040659, -86.858963, 45)]; a0, a1 = np.array(G(*PIS[0][2:4])), np.array(G(*PIS[0][4:6])); L0 = np.hypot(*(a1 - a0)); u0 = (a1 - a0) / L0; v0 = np.array([u0[1], -u0[0]]); en = lambda s, t: a0 + u0 * s + v0 * t; b0, b1 = np.array(G(*PIS[1][2:4])), np.array(G(*PIS[1][4:6])); tb = float((b0 - a0) @ v0); sb0, sb1 = float((b0 - a0) @ u0), float((b1 - a0) @ u0); print('segunda pista a', round(tb), 'm de lado, de', round(sb0), 'a', round(sb1))
del sel, ciu, tie, mar, lagc, dA, dT, xx, yy, xm, zm, la2, lo2, u_, v_, lejc, urb, bd, t, bo, col, al, ti
# edificios: manzanas en la ciudad, hoteles en la playa, terminales y torre
F = []; an0 = math.atan(.1)
for la_, lo_, r in ZU:
    x0, z0 = G(la_, lo_)
    for _ in range(5200): a = rn.uniform(0, 6.283); q_ = r * math.sqrt(rn.random()); x, z = x0 + q_ * math.cos(a), z0 + q_ * math.sin(a); gx, gz = (x * .995 + z * .1) // 96 * 96 + rn.uniform(22, 84), (z * .995 - x * .1) // 74 * 74 + rn.uniform(20, 64); x, z = gx * .995 - gz * .1, gx * .1 + gz * .995; F.append((x, z, rn.uniform(9, 26), rn.uniform(8, 20), rn.choice([4, 6, 7, 9, 12], p=[.3, .34, .2, .1, .06]), -an0 * -1, rn.integers(0, 5)))
tp = np.array([G(*q_) for q_ in TIRA[1:]])
for A_, B_ in zip(tp, tp[1:]):
    L_ = np.hypot(*(B_ - A_)); d_ = (B_ - A_) / L_; n_ = np.array([-d_[1], d_[0]]); n_ = n_ if n_[0] > 0 or n_[1] > .5 else -n_
    for s in np.arange(50, L_, 115): c = A_ + d_ * s + n_ * rn.uniform(60, 120); F.append((c[0], c[1], rn.uniform(45, 95), rn.uniform(16, 24), rn.uniform(18, 62), math.atan2(d_[1], d_[0]) + rn.choice([0, 0, 1.57, .4]), rn.choice([0, 2, 2, 4]))); c = A_ + d_ * s - n_ * rn.uniform(20, 110); F.append((c[0], c[1], rn.uniform(18, 40), rn.uniform(14, 26), rn.uniform(6, 14), math.atan2(d_[1], d_[0]), rn.integers(0, 5)))
F = np.array(F, float); sF, tF = (F[:, 0] - a0[0]) * u0[0] + (F[:, 1] - a0[1]) * u0[1], (F[:, 0] - a0[0]) * v0[0] + (F[:, 1] - a0[1]) * v0[1]; F = F[(ltr(F[:, 0], F[:, 1]) > .5) & ~((sF > -900) & (sF < L0 + 900) & (tF > tb - 500) & (tF < 700))]; print('edificios', len(F)); esc('cancun.bytes')
# las casas de Cancún, en el formato de paisaje.py
PA = AQ + '/../Assets/Arte/Paisaje'; cu = []; al_ = F[:, 4] > 26; T = F[al_]; B = F[~al_]; tam = 4250.; hB = alto(B[:, 0], B[:, 1]); vis = np.argsort(-(B[:, 2] * B[:, 3] * B[:, 4])); B, hB = B[vis], hB[vis]
for i in range(8):
    for j in range(8):
        x0, z0 = -LADO + i * tam, -LADO + j * tam; m = (B[:, 0] >= x0) & (B[:, 0] < x0 + tam) & (B[:, 1] >= z0) & (B[:, 1] < z0 + tam)
        if m.any(): b = B[m]; q = np.stack([(b[:, 0] - x0) / tam * 65535, (b[:, 1] - z0) / tam * 65535, np.round(np.sqrt(b[:, 2] * 160)).clip(1, 255) + np.round(np.sqrt(b[:, 3] * 160)).clip(1, 255) * 256, b[:, 4].round() + np.round((b[:, 5] % math.pi) / math.pi * 255) * 256], -1).astype(np.uint32); cu.append((x0, z0, tam, tam, q, hB[m]))
o, dat, off = [struct.pack('<ii', len(cu), len(T))], [], 0
for x0, z0, sx, sz, q, S in cu: o.append(struct.pack('<ffffffii', x0, z0, sx, sz, float(S.min()), float(S.max()), len(q), off)); b = np.empty((len(q), 3), '<u4'); b[:, 0] = q[:, 0] | q[:, 1] << 16; b[:, 1] = q[:, 2] | q[:, 3] << 16; b[:, 2] = S.astype('<f4').view('<u4'); dat.append(b.tobytes()); off += len(q)
open(PA + '/casasc.bytes', 'wb').write(b''.join(o + dat) + np.stack([T[:, 0], T[:, 1], T[:, 2], T[:, 3], T[:, 4], T[:, 5], alto(T[:, 0], T[:, 1]), 0 * T[:, 0]], -1).astype('<f4').tobytes()); print('casas de Cancún', off, 'torres', len(T))
# altura del camino para la física, sobre el nivel del mar y en cuartos de metro
gX, gZ = (LO_ - PLO) * ke - C0[0], (LA_ - PLA) * kn - C0[1]; ce2 = (abs(gX) < LADO) & (abs(gZ) < LADO); hg[ce2] = alto(gX[ce2], gZ[ce2]); m0, m1 = G_(16.1, -101.9), G_(23.9, -86.02)
with open(SA + '/alturas2.bytes', 'wb') as o: o.write(struct.pack('<iiffff', 794, 390, m0[0], m0[1], m1[0], m1[1]) + np.clip(hg * 5, -32000, 32000).round().astype('<i2').tobytes())
