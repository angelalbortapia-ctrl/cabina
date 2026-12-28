# python3 pintura.py : la imagen de Landorisco. Dibuja la pintura del 737 vista de lado (8192 px, 5 mm por punto) y el emblema.
# La cola lleva las curvas de nivel verdaderas del Popocatépetl, sacadas del relieve de la app (vuela/datos/relieve.webp).
import os, numpy as np, cairocffi as C; from PIL import Image; import contourpy
from scipy.ndimage import gaussian_filter
AQ = os.path.dirname(os.path.abspath(__file__)); SAL = os.path.join(AQ, 'salida'); os.makedirs(SAL, exist_ok=True)
PERLA, PETROLEO, HONDO, COBRE, ARENA, GRIS = '#f3f1eb', '#0d3b44', '#072a32', '#c8703a', '#e3c39a', '#c9cdce'
Z0, Z1, Y0, Y1 = -19.5, 22.5, -3.2, 9.4; W = 8192; K = W / (Z1 - Z0); H = int(round((Y1 - Y0) * K))
h = lambda s, a=1: tuple(int(s[i:i + 2], 16) / 255 for i in (1, 3, 5)) + (a,)

def curvas():
    """curvas de nivel cada 50 m alrededor del cráter: [(altura, puntos en metros este y norte)]"""
    d = np.asarray(Image.open(os.path.join(AQ, '../../vuela/datos/relieve.webp')).convert('RGB')).astype(float); A = d[..., 0] * 256 + d[..., 1]; lat, lon, q = 19.0225, -98.6278, 1024
    j, i = int((20 - lat) * q), int((lon + 100.5) * q); r = 190; B = gaussian_filter(A[j - r:j + r, i - r:i + r], 1.4); jj, ii = np.unravel_index(B[r - 25:r + 25, r - 25:r + 25].argmax(), (50, 50)); m = 111195 / q; x = (np.arange(2 * r) - (r - 25 + ii)) * m * np.cos(np.radians(lat)); y = -(np.arange(2 * r) - (r - 25 + jj)) * m
    g = contourpy.contour_generator(x, y, B); return [(z, L) for z in range(2500, 5450, 50) for L in g.lines(z) if len(L) > 14]
CUR = curvas()

def letrero(c, txt, x, y, alto, fuente, peso=C.FONT_WEIGHT_NORMAL, aire=0., col=PETROLEO):
    c.select_font_face(fuente, C.FONT_SLANT_NORMAL, peso); c.set_font_size(alto); c.set_source_rgba(*h(col))
    for ch in txt: c.move_to(x, y); c.show_text(ch); x += c.text_extents(ch)[4] + aire * alto
    return x

def lado(izq):
    """izq: el lado izquierdo del avión, nariz a la izquierda del dibujo. El derecho sale en espejo para que el texto se lea."""
    s = C.ImageSurface(C.FORMAT_ARGB32, W, H); c = C.Context(s); X = lambda z: (z - Z0) * K if izq else (Z1 - z) * K; Y = lambda y: (Y1 - y) * K; c.set_source_rgba(*h(PERLA)); c.paint(); c.set_antialias(C.ANTIALIAS_BEST)
    # panza gris, con un corte limpio
    c.set_source_rgba(*h(GRIS)); c.move_to(X(-13.5), Y(-3.2)); c.curve_to(X(-11), Y(-1.42), X(-9), Y(-1.36), X(-6), Y(-1.36)); c.line_to(X(23), Y(-1.36)); c.line_to(X(23), Y(-3.2)); c.fill()
    # el petróleo baja de la cola hacia la panza
    def ola(d=0.):
        c.new_path(); c.move_to(X(14.35 - d), Y(9.4)); c.curve_to(X(14.0 - d), Y(6.2), X(13.4 - d), Y(3.4), X(10.6 - d * 1.1), Y(1.25)); c.curve_to(X(8.2 - d * 1.2), Y(-.55), X(5.2 - d * 1.8), Y(-1.55), X(3.2 - d * 2.6), Y(-3.3)); c.line_to(X(23), Y(-3.3)); c.line_to(X(23), Y(9.5)); c.close_path()
    ola(.40); c.set_source_rgba(*h(ARENA)); c.fill(); ola(.27); c.set_source_rgba(*h(PERLA)); c.fill(); ola(.17); c.set_source_rgba(*h(COBRE)); c.fill(); ola(); g = C.LinearGradient(X(8), 0, X(20), 0); g.add_color_stop_rgba(0, *h(HONDO)); g.add_color_stop_rgba(1, *h(PETROLEO)); c.set_source(g); c.fill()
    # curvas de nivel: el cráter queda en la deriva y las faldas bajan por el fuselaje
    c.save(); ola(); c.clip(); e = 1.18 / 1000 * K; cx, cy = X(18.9), Y(5.7); c.set_line_join(C.LINE_JOIN_ROUND)
    for z, L in CUR:
        m = z % 250 == 0; t = min(1, max(0, (z - 2500) / 2700)); a = (.95 if m else .55) * (.25 + .75 * t); col = np.array(h(COBRE)[:3]) * (1 - t) + np.array(h(ARENA)[:3]) * t; c.set_source_rgba(*col, a); c.set_line_width((.030 if m else .014) * K); sg = 1 if izq else -1
        for k, (x, y) in enumerate(L): (c.line_to if k else c.move_to)(cx + sg * x * e, cy - y * e)
        c.stroke()
    c.restore()
    # nombre, matrícula y letreros de servicio
    F = 'Montserrat'; alto = 1.34 * K; w = 0; c.select_font_face(F, C.FONT_SLANT_NORMAL, C.FONT_WEIGHT_NORMAL); c.set_font_size(alto); w = sum(c.text_extents(q)[4] + .012 * alto for q in 'landorisco'); x0 = X(-11.4) if izq else X(-11.4) - w; letrero(c, 'landorisco', x0, Y(.98), alto, F, C.FONT_WEIGHT_BOLD, .004)
    letrero(c, 'XA-LDR', X(6.3) if izq else X(6.3) - 2.05 * K, Y(1.18), .46 * K, F, C.FONT_WEIGHT_BOLD, .02); letrero(c, 'Popocatépetl', X(-16.05) if izq else X(-16.05) - 1.55 * K, Y(-.62), .20 * K, F, C.FONT_WEIGHT_NORMAL, .02)
    return s

def emblema(n=1024):
    s = C.ImageSurface(C.FORMAT_ARGB32, n, n); c = C.Context(s); c.arc(n / 2, n / 2, n * .48, 0, 7); c.set_source_rgba(*h(PETROLEO)); c.fill_preserve(); c.clip(); e = n * .48 / 7600
    for z, L in CUR:
        if z % 150 or z < 3000: continue
        t = (z - 2900) / 2500; c.set_source_rgba(*(np.array(h(COBRE)[:3]) * (1 - t) + np.array(h(ARENA)[:3]) * t), .98); c.set_line_width(n * .0085)
        for k, (x, y) in enumerate(L): (c.line_to if k else c.move_to)(n / 2 + x * e, n / 2 - y * e)
        c.stroke()
    return s
if __name__ == '__main__':
    for n, i in (('izq', 1), ('der', 0)): s = lado(i); b = np.frombuffer(s.get_data(), np.uint8).reshape(H, s.get_stride() // 4, 4)[:, :W, 2::-1]; Image.fromarray(b.copy()).save(f'{SAL}/pintura_{n}.png')
    emblema().write_to_png(f'{SAL}/emblema.png'); print(W, H, len(CUR), 'curvas')
