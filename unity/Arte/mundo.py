# python3 mundo.py : arma el Valle de México y el AICM para Unity con los datos de la app web (vuela/datos): relieve, foto de satélite,
# las mallas del terreno. La foto, las casas y los aeropuertos los hornea paisaje.py. Sale en Assets/Arte/Mundo. x al este, y arriba, z al norte; el cero es el del Plan (AICM) a la altura de la pista.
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
    d = np.hypot(np.asarray(x) - CX, np.asarray(z) - CZ); t = np.clip((d - 4700) / 5000, 0, 1); t = t * t * (3 - 2 * t); return h * t
A0, A1 = P(-124.8, 7086.1 - 6144), P(-124.8 + 6144, 7086.1); CX, CZ = (A0[0] + A1[0]) / 2, (A0[1] + A1[1]) / 2; MALLAS = []
def mete(nom, pos, uv, subs): MALLAS.append((nom, np.asarray(pos, np.float32), np.asarray(uv, np.float32), [np.asarray(s, np.uint32).ravel() for s in subs]))
def rejilla(xs, zs, uvf, quita=None):
    X, Z = np.meshgrid(xs, zs); n, m = X.shape; pos = np.stack([X, alto(X, Z), Z], -1).reshape(-1, 3); k = np.arange(n * m).reshape(n, m); a, b, c, d = k[:-1, :-1], k[1:, :-1], k[1:, 1:], k[:-1, 1:]; ok = np.ones(a.shape, bool)
    if quita: x0, x1, z0, z1 = quita; cx, cz = (X[:-1, :-1] + X[1:, 1:]) / 2, (Z[:-1, :-1] + Z[1:, 1:]) / 2; ok = ~((cx > x0) & (cx < x1) & (cz > z0) & (cz < z1))
    return pos, uvf(X, Z).reshape(-1, 2), np.concatenate([np.stack([a[ok], b[ok], c[ok]], -1), np.stack([a[ok], c[ok], d[ok]], -1)])
B0, B1 = P(-20480, -20480), P(20480, 20480); ubc = lambda X, Z: np.stack([(X - B0[0]) / (B1[0] - B0[0]), (Z - B0[1]) / (B1[1] - B0[1])], -1)
def lineas(a, b, m0, m1, paso): return np.unique(np.r_[np.linspace(a, m0, max(2, int((m0 - a) / paso))), np.linspace(m0, m1, 26), np.linspace(m1, b, max(2, int((b - m1) / paso)))])
mete('cerca', *[(p, u, [t]) for p, u, t in [rejilla(lineas(B0[0], B1[0], A0[0], A1[0], 100), lineas(B0[1], B1[1], A0[1], A1[1], 100), ubc, (A0[0], A1[0], A0[1], A1[1]))]][0])
W0, W1 = G(18.02, -100.48), G(19.98, -97.52); lej = lambda X, Z: np.stack([(X / ke + PLO + 100.5) / 3, (Z / kn + PLA - 18) / 2], -1); mete('lejos', *[(p, u, [t]) for p, u, t in [rejilla(lineas(W0[0], W1[0], B0[0], B1[0], 620), lineas(W0[1], W1[1], B0[1], B1[1], 620), lej, (B0[0], B1[0], B0[1], B1[1]))]][0])
X, Z = np.linspace(A0[0], A1[0], 26), np.linspace(A0[1], A1[1], 26); p, u, t = rejilla(X, Z, lambda X, Z: np.stack([(X - A0[0]) / (A1[0] - A0[0]), (Z - A0[1]) / (A1[1] - A0[1])], -1)); p[:, 1] = 0; mete('campo', p, u, [t])
import gzip
with gzip.GzipFile(SA + '/mundo.bytes', 'wb', 9, mtime=0) as o:
    o.write(struct.pack('<i', len(MALLAS)))
    for nom, p, u, subs in MALLAS: b = nom.encode(); o.write(struct.pack('<i', len(b)) + b + struct.pack('<ii', len(p), len(subs)) + struct.pack(f'<{len(subs)}i', *[len(s) for s in subs]) + p.tobytes() + u.tobytes()); [o.write(s.tobytes()) for s in subs]; print(nom, len(p), [len(s) // 3 for s in subs])
# ---------- la misma altura, en rejilla, para que el avión choque con lo que se ve
gx, gz = np.meshgrid(np.linspace(W0[0], W1[0], 800), np.linspace(W0[1], W1[1], 560)); al_ = alto(gx, gz)
with open(SA + '/alturas.bytes', 'wb') as o: o.write(struct.pack('<iiffff', 800, 560, W0[0], W0[1], W1[0], W1[1]) + np.clip(al_ * 5, -32000, 32000).round().astype('<i2').tobytes())
