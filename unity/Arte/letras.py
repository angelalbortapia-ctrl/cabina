# El nombre de Landorisco, dibujado a mano para la aerolínea: no usa ninguna tipografía. Mayúsculas anchas con los remates cortados al mismo
# ángulo; la A es el Popocatépetl, con su cráter. nombre(c, x, y, alto) dibuja con la base en y; regresa lo que mide de ancho.
import cairocffi as C, math
G, K = .172, .5523                                                              # grueso del trazo y curva de un cuarto de círculo
def _trazo(c, f, g=G): c.set_line_width(g); c.set_line_join(C.LINE_JOIN_MITER); c.set_miter_limit(12); c.set_line_cap(C.LINE_CAP_BUTT); c.new_path(); f(); c.stroke()
def _ovalo(c, x0, x1, q=.60):
    """contorno por el centro del trazo; q arriba de .5523 lo hace un poco cuadrado"""
    a, b = G / 2, 1 - G / 2; mx, r, s = (x0 + x1) / 2, (x1 - x0) / 2, (b - a) / 2; c.move_to(x1, .5); c.curve_to(x1, .5 + s * q, mx + r * q, b, mx, b); c.curve_to(mx - r * q, b, x0, .5 + s * q, x0, .5); c.curve_to(x0, .5 - s * q, mx - r * q, a, mx, a); c.curve_to(mx + r * q, a, x1, .5 - s * q, x1, .5); c.close_path()
def L(c): h = G / 2; _trazo(c, lambda: (c.move_to(h, 1), c.line_to(h, h), c.line_to(.70, h))); return .70
PUNTA = None
def A(c):
    # laderas cóncavas, como el volcán, y el cráter cortado en la punta, más alto de un lado como el de verdad. PUNTA: color de la cima
    def f(): c.new_path(); c.move_to(0, 0); c.curve_to(.18, .24, .325, .58, .395, .955); c.line_to(.612, 1.02); c.curve_to(.685, .60, .83, .25, 1.02, 0); c.line_to(.80, 0); c.curve_to(.685, .18, .575, .40, .508, .665); c.curve_to(.44, .40, .335, .18, .218, 0); c.close_path()
    f(); c.fill()
    if PUNTA: c.save(); f(); c.clip(); c.set_source_rgb(*PUNTA); c.new_path(); c.move_to(.2, .735); c.line_to(.8, .915); c.line_to(.8, 1.2); c.line_to(.2, 1.2); c.close_path(); c.fill(); c.restore()
    return 1.02
def N(c): h = G / 2; c.save(); c.rectangle(-1, 0, 4, 1); c.clip(); _trazo(c, lambda: (c.move_to(h, -.2), c.line_to(h, 1 - .012), c.line_to(.86 - h, .012), c.line_to(.86 - h, 1.2))); c.restore(); return .86
def D(c):
    h, x = G / 2, .92 - G / 2; _trazo(c, lambda: (c.move_to(h, h), c.line_to(h, 1 - h), c.line_to(.40, 1 - h), c.curve_to(.40 + .27, 1 - h, x, .5 + .25, x, .5), c.curve_to(x, .25, .67, h, .40, h), c.close_path())); return .92
def O(c): _trazo(c, lambda: _ovalo(c, G / 2, 1.06 - G / 2)); return 1.06
def R(c):
    h, x = G / 2, .80 - G / 2; _trazo(c, lambda: (c.move_to(h, 0), c.line_to(h, 1 - h), c.line_to(.50, 1 - h), c.curve_to(.50 + .13, 1 - h, x, 1 - h - .11, x, .665), c.curve_to(x, .53, .63, .415, .50, .415), c.line_to(h, .415))); c.new_path(); c.move_to(.40, .43); c.line_to(.615, .43); c.line_to(.865, 0); c.line_to(.65, 0); c.close_path(); c.fill(); return .865
def I(c): _trazo(c, lambda: (c.move_to(G / 2, 0), c.line_to(G / 2, 1))); return G
def S(c):
    h, w = G / 2, .80; c.save(); c.move_to(-.2, 1.2); c.line_to(1.2, 1.2); c.line_to(1.2, 1.2); c.line_to(1.2, -.2); c.line_to(-.2, -.2); c.close_path(); c.clip()
    _trazo(c, lambda: (c.move_to(w - .055, .765), c.curve_to(w - .13, .865, .545, 1 - h, .405, 1 - h), c.curve_to(.20, 1 - h, h + .02, .845, h + .02, .728), c.curve_to(h + .02, .60, .22, .565, .405, .525), c.curve_to(.60, .485, w - h, .425, w - h, .285), c.curve_to(w - h, .16, .60, h, .395, h), c.curve_to(.245, h, .125, .135, .045, .245))); c.restore(); return w
def C_(c):
    c.save(); c.new_path(); c.move_to(-.2, -.3); c.line_to(1.4, -.3); c.line_to(1.4, -.02); c.line_to(.62, .5); c.line_to(1.4, 1.02); c.line_to(1.4, 1.3); c.line_to(-.2, 1.3); c.close_path(); c.clip(); _trazo(c, lambda: _ovalo(c, G / 2, 1.06 - G / 2)); c.restore(); return .945
LET = dict(L=L, A=A, N=N, D=D, O=O, R=R, I=I, S=S, C=C_); AIRE = dict(LA=.05, AN=.10, ND=.21, DO=.15, OR=.17, RI=.15, IS=.19, SC=.14, CO=.11)
def ancho():
    s = C.ImageSurface(C.FORMAT_A8, 4, 4); return nombre(C.Context(s), 0, 0, 1)
def nombre(c, x, y, alto):
    t = 'LANDORISCO'; u = 0
    for i, q in enumerate(t): c.save(); c.translate(x + u * alto, y); c.scale(alto, -alto); u += LET[q](c); c.restore(); u += AIRE.get(t[i:i + 2], 0) + (.045 if i < 9 else 0)
    return u * alto
if __name__ == '__main__':
    PUNTA = (.784, .439, .227)
    s = C.ImageSurface(C.FORMAT_RGB24, 1600, 520); c = C.Context(s); c.set_source_rgb(.953, .945, .92); c.paint(); c.set_source_rgb(.05, .231, .267); nombre(c, 60, 260, 146); nombre(c, 60, 420, 44); c.rectangle(700, 330, 900, 190); c.fill(); c.set_source_rgb(.89, .765, .60); nombre(c, 760, 450, 60); s.write_to_png('/tmp/ap.png'); print(ancho())
