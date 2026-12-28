# python3 modelo/telas.py CARPETA -> vuela/img/telas.webp : piel, dos telas, plástico, metal y alfombra (una capa por renglón: normal x, normal y, tono).
# CARPETA/f: Leather05, Fabric02, Fabric03 y Metal07 de cc0textures.com (hoy ambientCG, CC0), copiadas de github.com/yuki-koyama/blender-cli-rendering/assets.
# CARPETA/n/nor: 0018 y 0028 de normals en el paquete de npm @pmndrs/assets (CC0).
import sys, os, cv2, numpy as np
T = sys.argv[1] + '/'; g = lambda f: cv2.imread(T + f); sq = lambda i: cv2.resize(i, (512, 512), interpolation=cv2.INTER_AREA)
def capa(n, b, kn=1, kb=1): n, b = n.astype(np.float32), b.astype(np.float32); return np.stack([128 + (n[..., 2] - n[..., 2].mean()) * kn, 128 + (n[..., 1] - n[..., 1].mean()) * kn, 128 + (b - b.mean()) * kb]).clip(0, 255)
def une(i, w=1024, b=64):  # que la orilla embone con la de enfrente
    a = i[:w + b, :w + b].astype(np.float32); q = np.linspace(0, 1, b); s = (1,) * (a.ndim - 2); t, u = q.reshape(b, 1, *s), q.reshape(1, b, *s); o = a[:w].copy(); o[:b] = a[:b] * t + a[w:] * (1 - t); r = o[:, :w].copy(); r[:, :b] = o[:, :b] * u + o[:, w:] * (1 - u); return r
c, r = [g(f'f/leather05_{k}.jpg')[..., 0].astype(np.float32) for k in ('disp', 'rgh')]; p, q = g('n/nor/0018.webp'), g('n/nor/0028.webp')
L = [capa(sq(g('f/leather05_nrm.jpg')), sq((c - c.mean()) * .9 - (r - r.mean()) * .5), 1.6, .8), capa(sq(une(g('f/fabric02_nrm.jpg'))), sq(une(g('f/fabric02_disp.jpg')[..., 0])), 1., .9), capa(sq(une(g('f/fabric03_nrm.jpg'))), sq(une(g('f/fabric03_col.jpg').mean(2))), 1.2, 1.), capa(p, p[..., 0], 1., .8), capa(sq(g('f/metal07_nrm.jpg')), sq(g('f/metal07_rgh.jpg')[..., 0]), 1.5, 2.2), capa(q, q[..., 0])]
cv2.imwrite(os.path.dirname(os.path.abspath(__file__)) + '/../vuela/img/telas.webp', np.vstack([np.hstack(list(l)) for l in L]).round().astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 60])
