# python3 modelo/silueta.py -> vuela/img/sombra-c.webp y sombra-k.webp : la sombra de cada avión vista desde arriba, sacada de su modelo. Después de luz.py.
import os, json, cv2, numpy as np; from base import lee
AQ = os.path.dirname(os.path.abspath(__file__))
for k, f, m in (('c', 'c172', 12.0), ('k', 'king', 18.4), ('m', 'max', 41.0)):
    Z = lee(f'{AQ}/../vuela/modelo/{f}.bin'); L = json.load(open(f'{AQ}/lugar_{k}.json')); im = np.zeros((2048, 2048), np.uint8)
    for n, v, M in L:
        if n not in Z or n in ('hel', 'mat', 'mata', 'let', 'den', 'pil', 'cop') or (n == 'vid' and M[14]): continue
        M = np.array(M).reshape(4, 4).T; p = Z[n]['p'] @ M[:3, :3].T + M[:3, 3]; q = np.round((p[:, [0, 2]] / m + .5) * 2048 * 16).astype(np.int32)[Z[n]['i']]
        q[..., 1] -= int((1.9 if k == 'c' else 1.35) / m * 2048 * 16)      # centrado en el avión, no en su punto de peso
        for t in q: cv2.fillConvexPoly(im, t, 255, cv2.LINE_AA, 4)
    im = cv2.resize(cv2.GaussianBlur(im, (0, 0), 9), (512, 512), interpolation=cv2.INTER_AREA); a = np.zeros((512, 512, 4), np.uint8); a[..., 3] = im; cv2.imwrite(f'{AQ}/../vuela/img/sombra-{k}.webp', a, [cv2.IMWRITE_WEBP_QUALITY, 80]); print(k, os.path.getsize(f'{AQ}/../vuela/img/sombra-{k}.webp'), im.max(1).nonzero()[0][[0, -1]])
