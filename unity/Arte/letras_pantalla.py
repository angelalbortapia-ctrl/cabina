# python3 letras_pantalla.py fuente.woff2 : hoja de letras para las pantallas (Roboto Condensed negrita, licencia OFL) y sus medidas en C#
import sys, os; from PIL import Image, ImageDraw, ImageFont; from fontTools.ttLib import TTFont; AQ = os.path.dirname(os.path.abspath(__file__))
t = TTFont(sys.argv[1]); t.flavor = None; t.save('/tmp/letra.ttf'); Z = 72; f = ImageFont.truetype('/tmp/letra.ttf', Z); W = 1024; H = 512; im = Image.new('L', (W, H), 0); d = ImageDraw.Draw(im); d.rectangle((0, 0, 11, 11), fill=255); x, y, fila = 20, 6, 0; out = []; asc = f.getmetrics()[0]
for c in [chr(i) for i in range(33, 127)] + list('°ÁÉÍÓÚÑ·'):
    b = f.getbbox(c, anchor='ls'); w, h = b[2] - b[0], b[3] - b[1]
    if x + w + 8 > W: x = 6; y += fila + 8; fila = 0
    d.text((x - b[0], y - b[1]), c, fill=255, font=f, anchor='ls'); out.append((ord(c), x - 1, y - 1, w + 2, h + 2, b[0] - 1, b[1] - 1, f.getlength(c))); x += w + 8; fila = max(fila, h)
print('ocupa', y + fila, 'de', H); assert y + fila < H
r = Image.new('RGBA', (W, H), (255, 255, 255, 0)); r.putalpha(im); os.makedirs(AQ + '/../Assets/Arte/Pantallas', exist_ok=True); r.save(AQ + '/../Assets/Arte/Pantallas/letras.png'); im.tobytes(); open('/tmp/letras.raw', 'wb').write(im.tobytes())
open(AQ + '/../Assets/Nucleo/Letras.cs', 'w').write('namespace Landorisco\n{\n    /// <summary>Medidas de Assets/Arte/Pantallas/letras.png; lo escribe Arte/letras_pantalla.py. Código, x, y, ancho, alto, corrimiento x, corrimiento y desde la base, avance.</summary>\n    public static class Letras\n    {\n        public const int Ancho = %d, Alto = %d; public const float Tamano = %d, Espacio = %.2ff;\n        public static readonly float[] Datos =\n        {\n%s\n        };\n    }\n}\n' % (W, H, Z, f.getlength(' '), '\n'.join('            ' + ', '.join(f'{v:g}f' for v in q) + ',' for q in out)))
