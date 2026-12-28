# Lee lo que la app ya trae de cada aeropuerto: pavimento (datos/aero), edificios (datos/e) y pistas. Lo usan campo.py y quien quiera ver el plano.
import json, os, numpy as np; from PIL import Image
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'vuela', 'datos'); J = json.load(open(D + '/aero.json')); L0, O0 = 19.40, -99.08
KY = 111132.954 - 559.822 * np.cos(2 * np.radians(L0)) + 1.175 * np.cos(4 * np.radians(L0)); KX = 111320 * np.cos(np.radians(L0))
def edificios(x0, x1, y0, y1):
    """[este, norte, largo, ancho, alto, giro] de los edificios cuyo centro cae en la caja"""
    R = []
    for j in range(int(y0 // 5120), int(y1 // 5120) + 1):
        for i in range(int(x0 // 5120), int(x1 // 5120) + 1):
            f = f'{D}/e/{i}_{j}.bin'
            if not os.path.exists(f): continue
            b = open(f, 'rb').read(); n = np.frombuffer(b, '<u4', 4); a = np.frombuffer(b, '<u2', int(n.sum()) * 4, 16).reshape(-1, 4).astype(float); o = 0
            for t in range(4):
                q = a[o:o + n[t]]; o += n[t]; X = (2 * i + t % 2) * 2560 + q[:, 0] / 65535 * 2560; Y = (2 * j + (t >> 1)) * 2560 + q[:, 1] / 65535 * 2560; z, w = q[:, 2].astype(int), q[:, 3].astype(int); R.append(np.c_[X, Y, (z & 255) ** 2 / 160, (z >> 8) ** 2 / 160, w & 255, (w >> 8) / 255 * np.pi])
    R.append(np.fromfile(f'{D}/torres2.bin', '<f4').reshape(-1, 6).astype(float))   # los de más de 20 m van aparte
    R = np.concatenate(R); return R[(R[:, 0] > x0) & (R[:, 0] < x1) & (R[:, 1] > y0) & (R[:, 1] < y1)]
def suelo(ic):
    """distancia a la orilla del pavimento (+ adentro), distancia a la raya amarilla, y el paso en metros"""
    a = J[ic]; im = np.asarray(Image.open(f'{D}/aero/{ic}.webp').convert('RGB')).astype(float); return (im[..., 0] - 128) / 8, im[..., 1] / 255 * 21.25, a['t'] / im.shape[0], a
