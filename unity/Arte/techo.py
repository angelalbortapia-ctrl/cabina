# python3 techo.py dibuja | python3.11 techo.py salida.png [muestras] [vista] : el tablero del techo del 737, pieza por pieza.
# La lista L dice qué va y dónde (milímetros desde el centro, y hacia adelante). De ahí salen los letreros grabados y las piezas en 3D,
# así que nunca se descuadran. El acomodo sigue el de un 737 NG/MAX visto en fotos; no es un plano del fabricante.
import os, sys, math; AQ = os.path.dirname(os.path.abspath(__file__)); SAL = AQ + '/salida'
AN, AL = 720, 640                                                              # tamaño del tablero
L = []; P = []                                                                 # piezas y placas
def placa(x, y, w, h, t='', tono=0): P.append((x, y, w, h, t, tono))
def pon(tipo, x, y, txt='', pos=(), **k): L.append(dict(t=tipo, x=x, y=y, txt=txt, pos=pos, **k))
def luz(x, y, t, col='a', on=0, w=21, h=11): pon('luz', x, y, t, col=col, on=on, w=w, h=h)
def pal(x, y, t, pos=('ON', 'OFF'), v=1, guarda=None, **k): pon('pal', x, y, t, pos, v=v, guarda=guarda, **k)
def per(x, y, t, pos=(), v=0, r=13, **k): pon('per', x, y, t, pos, v=v, r=r, **k)
def rel(x, y, t, r=24, **k): pon('rel', x, y, t, r=r, **k)
# columna 1: controles de vuelo, instrumentos, combustible
placa(-270, 232, 168, 164, 'FLT CONTROL'); [pal(-326 + i * 42, 268, 'AB'[i], ('STBY RUD', 'OFF', 'ON'), 2, 'n') for i in (0, 1)]; [luz(-326 + i * 42, 300, 'LOW\nPRESSURE') for i in (0, 1)]; pal(-228, 268, 'ALTERNATE\nFLAPS', ('ARM', 'OFF'), 1, 'r'); pal(-202, 226, '', ('UP', 'OFF', 'DOWN'), 1); [pal(-326 + i * 42, 200, 'SPOILER\n' + 'AB'[i], ('ON', 'OFF'), 0, 'n') for i in (0, 1)]; pal(-228, 186, 'YAW\nDAMPER', ('ON', 'OFF'), 0); luz(-262, 226, 'YAW\nDAMPER'); luz(-262, 240, 'FEEL DIFF\nPRESS'); luz(-234, 240, 'SPEED TRIM\nFAIL'); luz(-234, 226, 'MACH TRIM\nFAIL')
placa(-270, 107, 168, 80, 'INSTRUMENTS'); per(-326, 112, 'VHF NAV', ('BOTH\nON 1', 'NORMAL', 'BOTH\nON 2'), 1, 10); per(-280, 112, 'IRS', ('BOTH\nON L', 'NORMAL', 'BOTH\nON R'), 1, 10); per(-216, 124, 'SOURCE', ('ALL\nON 1', 'AUTO', 'ALL\nON 2'), 1, 10); per(-216, 88, 'CONTROL PANEL', ('BOTH\nON 1', 'NORMAL', 'BOTH\nON 2'), 1, 10)
placa(-270, -64, 168, 256, 'FUEL', 1); rel(-306, 32, 'FUEL TEMP', 21, lo=-50, hi=50, un='°C'); luz(-240, 44, 'ENG VALVE\nCLOSED', 'b', 0); luz(-212, 44, 'SPAR VALVE\nCLOSED', 'b', 0); luz(-240, 26, 'FILTER\nBYPASS'); luz(-212, 26, 'FILTER\nBYPASS'); luz(-270, -14, 'VALVE\nOPEN', 'b'); per(-270, -46, 'CROSS\nFEED', (), 0, 15, raya=1); [luz(-290 + i * 40, -92, 'LOW\nPRESSURE') for i in (0, 1)]; [pal(-290 + i * 40, -116, 'CTR ' + 'LR'[i], ('OFF', 'ON'), 0) for i in (0, 1)]; [luz(-334 + i * 43, -146, 'LOW\nPRESSURE') for i in range(4)]; [pal(-334 + i * 43, -170, t, ('OFF', 'ON'), 1) for i, t in enumerate(('AFT', 'FWD', 'FWD', 'AFT'))]
# columna 2: eléctrico, planta auxiliar, limpiadores
placa(-92, 232, 176, 164, 'ELECTRICAL', 1); pon('num', -92, 288, '', w=118, h=34, val=('28  28.1  0', '0  115  400')); per(-144, 238, 'DC', ('STBY\nPWR', 'BAT\nBUS', 'BAT', 'AUX\nBAT', 'TR1', 'TR2', 'TR3', 'TEST'), 2, 11); per(-40, 238, 'AC', ('STBY\nPWR', 'GRD\nPWR', 'GEN1', 'APU\nGEN', 'GEN2', 'INV', 'TEST'), 2, 11); pal(-92, 240, 'BAT', ('OFF', 'ON'), 1, 'n'); pal(-144, 178, 'CAB/UTIL', ('OFF', 'ON'), 1); pal(-40, 178, 'IFE/PASS\nSEAT', ('OFF', 'ON'), 1); luz(-108, 192, 'BAT\nDISCHARGE'); luz(-76, 192, 'TR\nUNIT'); luz(-92, 176, 'ELEC')
placa(-92, 107, 176, 80, ''); per(-92, 100, 'STANDBY POWER', ('BAT', 'OFF', 'AUTO'), 2, 11); [pal(-152 + i * 120, 104, 'DISCONNECT\n' + '12'[i], ('', ''), 0, 'r') for i in (0, 1)]; [luz(-152 + i * 120, 134, 'DRIVE') for i in (0, 1)]; luz(-92, 134, 'STANDBY\nPWR OFF')
placa(-92, -18, 176, 164, '', 1); luz(-92, 50, 'GRD POWER\nAVAILABLE', 'b', 1, 26); pal(-92, 24, 'GRD PWR', ('OFF', 'ON'), 0); pal(-150, 24, 'BUS TRANS', ('OFF', 'AUTO'), 1, 'n'); [luz(-150 + i * 116, -12, t, 'b', 0) for i, t in ((0, 'TRANSFER\nBUS OFF'), (1, 'TRANSFER\nBUS OFF'))]; [luz(-150 + i * 116, -26, t, 'b', 0) for i, t in ((0, 'SOURCE\nOFF'), (1, 'SOURCE\nOFF'))]; [pal(-150 + i * 38.7, -58, t, ('OFF', 'ON'), 1) for i, t in enumerate(('GEN 1', 'APU GEN', 'APU GEN', 'GEN 2'))]; luz(-92, -26, 'APU GEN\nOFF BUS', 'b', 0, 26); luz(-34, 44, 'GEN OFF\nBUS', 'b')
placa(-92, -146, 176, 84, 'APU'); rel(-134, -146, 'EGT', 21, lo=0, hi=10, un='°C'); [luz(-92 + (i % 2) * 26, -128 - (i // 2) * 14, t, 'ab'[i == 0]) for i, t in enumerate(('MAINT', 'LOW OIL\nPRESSURE', 'FAULT', 'OVER\nSPEED'))]; per(-26, -150, 'L WIPER', ('PARK', 'INT', 'LOW', 'HIGH'), 0, 10)
# columna 3: servicios, deshielo, hidráulico
placa(90, 252, 172, 124, ''); [pal(28 + i * 36, 278, t, ('NORMAL', 'ALTN'), 0) for i, t in enumerate(('EQUIP COOL\nSUPPLY', 'EXHAUST'))]; [luz(28 + i * 36, 300, 'OFF') for i in (0, 1)]; pal(140, 278, 'EMER EXIT\nLIGHTS', ('OFF', 'ARMED', 'ON'), 1, 'r'); luz(106, 292, 'NOT\nARMED'); pal(40, 222, 'CHIME', ('AUTO', 'OFF', 'ON'), 2); pal(78, 222, 'FASTEN\nBELTS', ('AUTO', 'OFF', 'ON'), 2); pon('boton', 116, 222, 'ATTEND'); pon('boton', 148, 222, 'GRD CALL')
placa(90, 138, 172, 98, 'WINDOW HEAT'); [luz(30 + i * 40, 164, 'OVERHEAT') for i in range(4)]; [luz(30 + i * 40, 150, 'ON', 'v', 1) for i in range(4)]; [pal(30 + i * 40, 122, t, ('OFF', 'ON'), 1) for i, t in enumerate(('L SIDE', 'L FWD', 'R FWD', 'R SIDE'))]
placa(90, 40, 172, 90, 'PROBE HEAT'); [luz(20 + (i % 4) * 28, 62 - (i // 4) * 14, t, 'a', 1) for i, t in enumerate(('CAPT\nPITOT', 'L ELEV\nPITOT', 'L ALPHA\nVANE', 'TEMP\nPROBE', 'F/O\nPITOT', 'R ELEV\nPITOT', 'R ALPHA\nVANE', 'AUX\nPITOT'))]; [pal(34 + i * 60, 22, 'AB'[i], ('OFF', 'ON'), 0) for i in (0, 1)]; luz(148, 55, 'TAT\nTEST', 'b')
placa(90, -56, 172, 94, 'WING ANTI-ICE          ENG ANTI-ICE'); pal(38, -66, '', ('OFF', 'ON'), 0); [luz(24 + i * 28, -30, 'VALVE\nOPEN', 'b') for i in (0, 1)]; [pal(110 + i * 38, -66, '12'[i], ('OFF', 'ON'), 0) for i in (0, 1)]; [luz(110 + i * 38, -30, 'COWL\nVALVE OPEN', 'b') for i in (0, 1)]; [luz(110 + i * 38, -44, 'COWL\nANTI-ICE') for i in (0, 1)]
placa(90, -148, 172, 82, 'HYD PUMPS'); [luz(30 + i * 40, -126, 'LOW\nPRESSURE', 'a', i in (1, 2)) for i in range(4)]; [pal(30 + i * 40, -156, t, ('OFF', 'ON'), int(i in (0, 3))) for i, t in enumerate(('ENG 1', 'ELEC 2', 'ELEC 1', 'ENG 2'))]
# columna 4: aire y presurización
placa(268, 232, 168, 164, 'AIR TEMP'); rel(232, 282, 'TEMP °C', 21, lo=0, hi=100, un=''); per(304, 282, '', ('SUPPLY\nDUCT', 'CONT\nCABIN', 'FWD', 'AFT', 'PACK\nR', 'L'), 3, 11); [luz(218 + i * 50, 240, 'ZONE\nTEMP') for i in range(3)]; [per(218 + i * 50, 200, t, ('C', 'AUTO', 'W'), 1, 11) for i, t in enumerate(('CONT CAB', 'FWD CAB', 'AFT CAB'))]; pal(334, 236, 'TRIM\nAIR', ('OFF', 'ON'), 1)
placa(268, 72, 168, 148, 'BLEED AIR', 1); rel(268, 108, 'DUCT PRESS', 26, lo=0, hi=80, un='PSI', dos=1); pal(214, 112, 'RECIRC FAN\nL', ('OFF', 'AUTO'), 1); pal(322, 112, 'RECIRC FAN\nR', ('OFF', 'AUTO'), 1); [pal(214 + i * 108, 62, 'LR'[i] + ' PACK', ('OFF', 'AUTO', 'HIGH'), 1) for i in (0, 1)]; pal(268, 58, 'ISOLATION\nVALVE', ('CLOSE', 'AUTO', 'OPEN'), 1); [luz(240 + i * 56, 34, t) for i, t in enumerate(('DUAL\nBLEED', 'RAM DOOR\nFULL OPEN'))]; [pal(226 + i * 42, 16, ('1  BLEED', 'APU', '2  BLEED')[i], ('OFF', 'ON'), i != 1) for i in range(3)]
placa(268, -98, 168, 184, 'CABIN PRESSURE'); rel(228, -44, 'CABIN ALT', 26, lo=0, hi=50, un='x1000'); rel(306, -44, 'CABIN CLIMB', 26, lo=-4, hi=4, un='x1000'); pon('num', 226, -116, 'FLT ALT', w=48, h=16, val=('35000',)); pon('num', 226, -156, 'LAND ALT', w=48, h=16, val=('  50',)); per(268, -116, '', (), 0, 8); per(268, -156, '', (), 0, 8); per(318, -120, 'PRESSURIZATION', ('AUTO', 'ALTN', 'MAN'), 0, 11); pal(318, -166, 'VALVE', ('CLOSE', '', 'OPEN'), 1); [luz(292 + i * 26, -92, t, 'av'[i == 2]) for i, t in enumerate(('AUTO\nFAIL', 'OFF SCHED\nDESCENT'))]
# tira de abajo: luces y arranque
placa(0, -254, 712, 116, ''); [pal(-330 + i * 27, -262, t, p, v, None, ancha=1) for i, (t, p, v) in enumerate((('RETRACT L', ('RETRACT', 'EXTEND', 'ON'), 2), ('RETRACT R', ('RETRACT', 'EXTEND', 'ON'), 2), ('FIXED L', ('OFF', 'ON'), 1), ('FIXED R', ('OFF', 'ON'), 1), ('TURNOFF L', ('OFF', 'ON'), 1), ('TURNOFF R', ('OFF', 'ON'), 1), ('TAXI', ('OFF', 'AUTO', 'ON'), 0)))]; per(-104, -262, 'APU', ('OFF', 'ON', 'START'), 1, 12); per(-44, -258, 'ENGINE START 1', ('GRD', 'AUTO', 'CONT', 'FLT'), 1, 17); per(76, -258, 'ENGINE START 2', ('GRD', 'AUTO', 'CONT', 'FLT'), 1, 17); per(16, -266, 'IGN', ('L', 'BOTH', 'R'), 1, 9)
[pal(138 + i * 34, -262, t, p, v, None, ancha=1) for i, (t, p, v) in enumerate((('LOGO', ('OFF', 'ON'), 1), ('POSITION', ('STROBE', 'OFF', 'STEADY'), 0), ('ANTI\nCOLLISION', ('OFF', 'ON'), 1), ('WING', ('OFF', 'ON'), 0), ('WHEEL\nWELL', ('OFF', 'ON'), 0)))]; per(326, -258, 'R WIPER', ('PARK', 'INT', 'LOW', 'HIGH'), 0, 10)

def dibuja(K=10):
    """letreros, marcas y caras de los relojes: color y altura del grabado, 10 puntos por milímetro"""
    import cairocffi as C, numpy as np; from PIL import Image, ImageFilter; W, H = (AN + 20) * K, (AL + 20) * K; os.makedirs(SAL, exist_ok=True)
    su = C.ImageSurface(C.FORMAT_ARGB32, W, H); c = C.Context(su); X = lambda x: (x + W / K / 2) * K; Y = lambda y: (H / K / 2 - y) * K; T = ((.265, .295, .325), (.62, .65, .66)); BL = (.95, .955, .93); c.set_source_rgb(.10, .11, .12); c.paint()
    def red(x, y, w, h, r): x0, y0 = X(x - w / 2), Y(y + h / 2); w, h, r = w * K, h * K, r * K; c.new_path(); [c.arc(x0 + a, y0 + b, r, g * math.pi / 2, (g + 1) * math.pi / 2) for a, b, g in ((w - r, h - r, 0), (r, h - r, 1), (r, r, 2), (w - r, r, 3))]; c.close_path()
    def txt(t, x, y, s, col=BL, al=0, negr=1):
        c.select_font_face('Liberation Sans Narrow', C.FONT_SLANT_NORMAL, C.FONT_WEIGHT_BOLD if negr else C.FONT_WEIGHT_NORMAL); c.set_font_size(s * K); c.set_source_rgb(*col); R = t.split('\n')
        for i, q in enumerate(R): e = c.text_extents(q); c.move_to(X(x) - (e[2] / 2 + e[0] if al == 0 else 0 if al > 0 else e[4]), Y(y) + (i - (len(R) - 1) / 2) * s * 1.02 * K + s * .36 * K); c.show_text(q)
    def linea(x0, y0, x1, y1, g=.35, col=BL): c.set_source_rgb(*col); c.set_line_width(g * K); c.move_to(X(x0), Y(y0)); c.line_to(X(x1), Y(y1)); c.stroke()
    for x, y, w, h, t, to in P:
        red(x, y, w, h, 2.5); c.set_source_rgb(*T[to]); c.fill()
        if t: txt(t, x, y + h / 2 - 5, 5.0, (.03, .033, .036) if to else BL)
    # líneas de los sistemas en las placas claras
    N = (.05, .055, .06); [linea(-334 + i * 43, -128, -334 + i * 43, -76 if i in (1, 2) else -76, .9, N) for i in range(4)]; linea(-334, -76, -205, -76, .9, N); linea(-270, -76, -270, -30, .9, N); [linea(-290 + i * 40, -92, -290 + i * 40, -76, .9, N) for i in (0, 1)]; linea(-150, -38, -150, 0, .9, N); linea(-34, -38, -34, 0, .9, N); linea(-150, -40, -34, -40, .9, N); linea(-92, -40, -92, 14, .9, N); linea(214, 40, 322, 40, .9, N); [linea(a, 40, a, 50, .9, N) for a in (214, 322)]; linea(226, 40, 226, 28, .9, N); linea(310, 40, 310, 28, .9, N); linea(268, 40, 268, 28, .9, N)
    for q in L:
        x, y, t, po = q['x'], q['y'], q['txt'], q['pos']; k = q['t']; claro = any(a[5] and abs(x - a[0]) < a[2] / 2 and abs(y - a[1]) < a[3] / 2 for a in P); col = (.03, .033, .036) if claro else BL
        if k == 'pal':
            g = 15 if q['guarda'] else 11; an = q.get('ancha'); n = len(po); [txt(p, x, y - g - 1.6 + (g * 2 + 2.6) * i / (n - 1) if n > 1 else y, 3.1, col) if (i in (0, n - 1)) else txt(p, x + 7.6, y, 2.6, col, 1) for i, p in enumerate(po) if p]
            if t: txt(t, x, y + g + (6.2 if '\n' not in t else 7.2), 3.5 if not an else 3.0, col)
        elif k == 'per':
            r = q['r']; n = len(po); sp = min(300, 46 * (n - 1)) if n > 1 else 0
            for i, p in enumerate(po): a = math.radians(90 + sp / 2 - sp * i / max(1, n - 1)); ca, sa = math.cos(a), math.sin(a); linea(x + ca * (r + 1.2), y + sa * (r + 1.2), x + ca * (r + 3.4), y + sa * (r + 3.4), .5, col); txt(p, x + ca * (r + 7.4 + (abs(ca) * 2)), y + sa * (r + 6.6), 2.75, col)
            if t: txt(t, x, y - r - 5, 3.5, col)
        elif k == 'boton': txt(t, x, y + 11.8, 3.4, col)
        elif k == 'num' and t: txt(t, x, y + q['h'] / 2 + 4.6, 3.4, col)
        elif k == 'rel':
            r = q['r']; c.new_path(); c.arc(X(x), Y(y), r * K, 0, 7); c.set_source_rgb(.012, .013, .014); c.fill(); n = 10; txt(t, x, y + r + 7, 3.4, col)
            for i in range(n * 5 + 1):
                a = math.radians(220 - 260 * i / (n * 5)); m = i % 5 == 0; ca, sa = math.cos(a), math.sin(a); linea(x + ca * r * (.76 if m else .84), y + sa * r * (.76 if m else .84), x + ca * r * .92, y + sa * r * .92, .45 if m else .22)
                if m and i % 10 == 0: v = q['lo'] + (q['hi'] - q['lo']) * i / (n * 5); txt(f'{v:g}', x + ca * r * .58, y + sa * r * .58, r * .15)
            txt(q['un'], x, y - r * .42, r * .13); c.set_source_rgb(.12, .62, .22); c.set_line_width(r * .06 * K); c.new_path(); c.arc(X(x), Y(y), r * .94 * K, math.radians(-150), math.radians(-60)); c.stroke()
    b = np.frombuffer(su.get_data(), np.uint8).reshape(H, su.get_stride() // 4, 4)[:, :W, 2::-1].astype(np.float32)
    g = b.mean(2); fo = np.asarray(Image.fromarray(g.astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.1 * K / 3))).astype(np.float32); al = 200 - np.clip(np.abs(g - fo) * 1.6, 0, 120); Image.fromarray(np.asarray(Image.fromarray(al.astype(np.uint8)).filter(ImageFilter.GaussianBlur(.9)))).save(SAL + '/techo_alto.png'); Image.fromarray(b.astype(np.uint8)).save(SAL + '/techo_color.png'); print('techo', W, H, len(L), 'piezas')
if __name__ == '__main__' and sys.argv[1] == 'dibuja': dibuja(); sys.exit()

if __name__ == '__main__':
    import bpy, bmesh, random; from mathutils import Vector, Matrix; random.seed(3); bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; mm = .001
    def mat(n, col, ru=.45, me=0., em=0, coat=0, gra=0):
        m = bpy.data.materials.new(n); m.use_nodes = True; N, K = m.node_tree.nodes, m.node_tree.links; b = N['Principled BSDF']; b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Metallic'].default_value = me; b.inputs['Roughness'].default_value = ru; b.inputs['Coat Weight'].default_value = coat
        if em: b.inputs['Emission Color'].default_value = (*col, 1); b.inputs['Emission Strength'].default_value = em
        # grano del plástico, polvo en las esquinas y brillo desparejo por el uso
        no = N.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = 90; no.inputs['Detail'].default_value = 8; r = N.new('ShaderNodeMapRange'); r.inputs['To Min'].default_value = max(.05, ru - .12); r.inputs['To Max'].default_value = min(1, ru + .16); K.new(no.outputs[0], r.inputs[0]); K.new(r.outputs[0], b.inputs['Roughness']); co = N.new('ShaderNodeTexCoord'); K.new(co.outputs['Object'], no.inputs['Vector'])
        if gra: n2 = N.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = 2600; bu = N.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = gra; bu.inputs['Distance'].default_value = .0002; K.new(co.outputs['Object'], n2.inputs['Vector']); K.new(n2.outputs[0], bu.inputs['Height']); K.new(bu.outputs[0], b.inputs['Normal'])
        return m
    M = dict(neg=mat('negro', (.012, .012, .013), .42, 0, 0, 0, .25), cro=mat('cromo', (.62, .62, .60), .22, 1), pun=mat('punta', (.74, .73, .69), .38), per=mat('perilla', (.70, .69, .65), .45, 0, 0, 0, .2), roj=mat('guarda', (.42, .012, .010), .34, 0, 0, .3), gun=mat('guardanegra', (.018, .018, .019), .36, 0, 0, .3), mar=mat('marco', (.075, .083, .092), .5, .0, 0, 0, .3), tor=mat('tornillo', (.30, .30, .29), .35, 1), agu=mat('aguja', (.9, .9, .88), .5, 0, .1), am=mat('ambar', (1., .42, .03), .3, 0, 2.2), az=mat('azul', (.10, .45, 1.), .3, 0, 1.6), ve=mat('verde', (.08, .95, .28), .3, 0, 1.8), of=mat('apagada', (.016, .014, .011), .16, 0, 0, .8), lcd=mat('lcd', (.006, .010, .008), .12, 0, 0, .9), num=mat('num', (.85, .95, .80), .4, 0, 1.4), neop=mat('letrap', (.20, .185, .15), .5))
    vi = bpy.data.materials.new('vidrio'); vi.use_nodes = True; b = vi.node_tree.nodes['Principled BSDF']; b.inputs['Transmission Weight'].default_value = 1; b.inputs['Roughness'].default_value = .02; b.inputs['IOR'].default_value = 1.08; M['vi'] = vi
    pl = bpy.data.materials.new('placa'); pl.use_nodes = True; N, K = pl.node_tree.nodes, pl.node_tree.links; b = N['Principled BSDF']; uv = N.new('ShaderNodeUVMap'); ic = N.new('ShaderNodeTexImage'); ic.image = bpy.data.images.load(SAL + '/techo_color.png'); ih = N.new('ShaderNodeTexImage'); ih.image = bpy.data.images.load(SAL + '/techo_alto.png'); ih.image.colorspace_settings.name = 'Non-Color'; K.new(uv.outputs[0], ic.inputs[0]); K.new(uv.outputs[0], ih.inputs[0]); co = N.new('ShaderNodeTexCoord')
    n1 = N.new('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value = 14; n1.inputs['Detail'].default_value = 10; r1 = N.new('ShaderNodeMapRange'); r1.inputs['To Min'].default_value = .74; r1.inputs['To Max'].default_value = 1.18; hs = N.new('ShaderNodeHueSaturation'); K.new(co.outputs['Object'], n1.inputs['Vector']); K.new(n1.outputs[0], r1.inputs[0]); K.new(r1.outputs[0], hs.inputs['Value']); K.new(ic.outputs[0], hs.inputs['Color']); K.new(hs.outputs[0], b.inputs['Base Color'])
    r2 = N.new('ShaderNodeMapRange'); r2.inputs['To Min'].default_value = .36; r2.inputs['To Max'].default_value = .66; K.new(n1.outputs[0], r2.inputs[0]); K.new(r2.outputs[0], b.inputs['Roughness']); b1 = N.new('ShaderNodeBump'); b1.inputs['Strength'].default_value = .5; b1.inputs['Distance'].default_value = .0003; K.new(ih.outputs[0], b1.inputs['Height']); n3 = N.new('ShaderNodeTexNoise'); n3.inputs['Scale'].default_value = 1900; b2 = N.new('ShaderNodeBump'); b2.inputs['Strength'].default_value = .22; b2.inputs['Distance'].default_value = .00025; K.new(co.outputs['Object'], n3.inputs['Vector']); K.new(n3.outputs[0], b2.inputs['Height']); K.new(b1.outputs[0], b2.inputs['Normal']); K.new(b2.outputs[0], b.inputs['Normal']); M['pl'] = pl
    BM = {}
    def bm(m): return BM.setdefault(m, bmesh.new())
    def caja(m, x, y, z, w, h, d, bi=.6, gx=0., gz=0., piv=None):
        q = bmesh.new(); bmesh.ops.create_cube(q, size=1); bmesh.ops.scale(q, vec=(w, h, d), verts=q.verts); bi and bmesh.ops.bevel(q, geom=q.edges[:], offset=min(bi, w * .45, h * .45, d * .45), segments=3, affect='EDGES'); T = Matrix.Translation((x, y, z)) @ Matrix.Rotation(gz, 4, 'Z') @ Matrix.Rotation(gx, 4, 'X') @ Matrix.Translation(piv or (0, 0, 0)); mete(m, q, T)
    def torno(m, x, y, z, perf, n=40, gx=0., gz=0.):
        q = bmesh.new(); A = [[q.verts.new((r * math.cos(6.28318531 * i / n), r * math.sin(6.28318531 * i / n), h)) for i in range(n)] for r, h in perf]
        for a, b_ in zip(A, A[1:]): [q.faces.new((a[i], a[(i + 1) % n], b_[(i + 1) % n], b_[i])) for i in range(n)]
        q.faces.new(A[-1]); mete(m, q, Matrix.Translation((x, y, z)) @ Matrix.Rotation(gz, 4, 'Z') @ Matrix.Rotation(gx, 4, 'X'))
    def mete(m, q, T): me = bpy.data.meshes.new('t'); bmesh.ops.transform(q, matrix=T, verts=q.verts); q.to_mesh(me); q.free(); bm(m).from_mesh(me); bpy.data.meshes.remove(me)
    def texto(m, t, x, y, z, s): cu = bpy.data.curves.new('x', 'FONT'); cu.body = t; cu.size = s; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'; cu.space_line = .86; cu.font = FU; o = bpy.data.objects.new('x', cu); o.location = (x, y, z); TX.append((o, m))
    TX = []; FU = bpy.data.fonts.load('/usr/share/fonts/truetype/liberation/LiberationSansNarrow-Bold.ttf') if os.path.exists('/usr/share/fonts/truetype/liberation/LiberationSansNarrow-Bold.ttf') else bpy.data.fonts.load('<builtin>')
    caja('mar', 0, 0, -9, AN + 14, AL + 14, 14, 3); placas = []
    for x, y, w, h, t, to in P:
        caja('pl', x, y, 0, w, h, 5, .8)
        for sx in (-1, 1):
            for sy in (-1, 1): a, b_ = x + sx * (w / 2 - 4.5), y + sy * (h / 2 - 4.5); torno('tor', a, b_, 2.5, [(3.1, 0), (3.1, .7), (2.7, 1.0), (0.01, 1.0)], 20); caja('neg', a, b_, 3.5, 4.4, .75, .35, 0, 0, random.random() * 3)
    for q in L:
        x, y, k = q['x'], q['y'], q['t']; z = 2.5
        if k == 'pal':
            n = max(2, len(q['pos'])); v = q['v']; an = math.radians((v / (n - 1) * 2 - 1) * 17) * -1; torno('cro', x, y, z, [(6.4, 0), (6.4, 1.6), (5.7, 2.1), (4.7, 2.1), (4.7, 4.4), (4.0, 5.0), (3.0, 5.0), (0.01, 4.2)], 6 if False else 24); torno('neg', x, y, z, [(7.6, 0), (7.6, .5), (0.01, .5)], 6)
            if q.get('ancha'): torno('cro', x, y, z + 3, [(1.7, 0), (2.1, 8), (2.4, 11)], 18, an); caja('pun', x, y, z + 3, 8.6, 5.0, 10, 1.6, an, 0, (0, 0, 15))
            else: torno('cro', x, y, z + 3, [(1.6, 0), (2.0, 6), (2.7, 11), (2.9, 12)], 20, an); torno('pun', x, y, z + 3, [(2.95, 11.6), (3.25, 13), (3.35, 16.5), (2.9, 18.6), (1.8, 19.6), (.01, 19.8)], 24, an)
            if q['guarda']: m = 'roj' if q['guarda'] == 'r' else 'gun'; [caja(m, x + s * 8.6, y, z + 9.5, 1.7, 25, 19, .7) for s in (-1, 1)]; caja(m, x, y + 2.5, z + 19.4, 18.9, 20, 1.9, .8); caja(m, x, y + 12.6, z + 14, 18.9, 1.9, 12, .7); caja('tor', x, y - 11.8, z + 4.2, 21, 2.4, 2.4, .5)
        elif k == 'per':
            r = q['r']; n = len(q['pos']); sp = min(300, 46 * (n - 1)) if n > 1 else 0; a = math.radians(sp / 2 - sp * q['v'] / max(1, n - 1)) if n > 1 else 0; torno('neg', x, y, z, [(r + 1.4, 0), (r + 1.4, .9), (r + .4, 1.4), (.01, 1.4)], 48); m = 'per' if r > 8.5 else 'neg'
            if r <= 8.5: torno(m, x, y, z, [(r, 0), (r, 10), (r - 1, 11.5), (.01, 11.5)], 18)
            else: torno(m, x, y, z, [(r, 1), (r, 3.4), (r - .9, 4.6), (r * .72, 5.6), (r * .66, 6), (.01, 6)], 56); caja(m, x, y, z + 11.6, r * .62, r * 1.92, 13, 2.3, 0, a); caja('neg', x, y, z + 18.2, 1.5, r * .8, .5, 0, 0, a, (0, r * .50, 0)); q.get('raya') and caja('neg', x, y, z + 18.2, 1.5, r * 1.6, .5, 0, 0, a)
        elif k == 'luz':
            w, h = q['w'], q['h']; on = q['on']; caja('neg', x, y, z + 1.5, w + 2.6, h + 2.6, 4.2, .7); caja('of', x, y, z + 3.4, w, h, 1.9, .45); s = 4.1 if max(map(len, q['txt'].split('\n'))) < 8 else 3.2; texto({'a': 'am', 'b': 'az', 'v': 've'}[q['col']] if on else 'neop', q['txt'], x, y, z + 4.42, s * 1.12)
        elif k == 'boton': caja('neg', x, y, z + 1.5, 17, 15, 4, .7); caja('per', x, y, z + 5, 13.4, 11.4, 5, 1.2)
        elif k == 'num': caja('neg', x, y, z + 1, q['w'] + 5, q['h'] + 5, 4, .9); caja('lcd', x, y, z + 2.6, q['w'], q['h'], 1.6, .3); [texto('num', t, x, y + (len(q['val']) / 2 - .5 - i) * 13, z + 3.5, 11 if len(q['val']) > 1 else 12) for i, t in enumerate(q['val'])]
        elif k == 'rel':
            r = q['r']; torno('neg', x, y, z, [(r + 4.4, 0), (r + 4.4, 5), (r + 3.4, 6.4), (r + 1.2, 6.4), (r + .1, 5.2), (r + .1, .2)][:6], 64) if False else None
            pz = [(r + 4.4, 0), (r + 4.4, 5), (r + 3.4, 6.4), (r + 1.2, 6.4), (r, 5.2), (r, .05)]; g = bmesh.new(); n = 72; A = [[g.verts.new((a * math.cos(6.28318531 * i / n), a * math.sin(6.28318531 * i / n), h)) for i in range(n)] for a, h in pz]; [g.faces.new((a[i], a[(i + 1) % n], b_[(i + 1) % n], b_[i])) for a, b_ in zip(A, A[1:]) for i in range(n)]; mete('neg', g, Matrix.Translation((x, y, z)))
            for j in range(2 if q.get('dos') else 1): a = math.radians(random.uniform(-80, 60)); caja('agu', x, y, z + 1.6 + j * .5, 1.3, r * .82, .5, .1, 0, a + j * .12, (0, r * .30, 0))
            torno('neg', x, y, z, [(r * .13, 0), (r * .13, 2.8), (.01, 3)], 24); torno('vi', x, y, z + 4.6, [(r, 0), (r, .4), (r * .6, 1.0), (.01, 1.25)], 64)
    raiz = bpy.data.objects.new('techo', None); S.collection.objects.link(raiz); raiz.scale = (mm,) * 3
    for m, g in BM.items():
        bmesh.ops.recalc_face_normals(g, faces=g.faces); me = bpy.data.meshes.new(m); g.to_mesh(me); g.free(); o = bpy.data.objects.new('techo_' + m, me); S.collection.objects.link(o); o.parent = raiz; me.materials.append(M[m]); me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(38))
        if m == 'pl':
            u = me.uv_layers.new(name='UVMap').data; [setattr(u[i], 'uv', ((me.vertices[l.vertex_index].co.x + AN / 2 + 10) / (AN + 20), (me.vertices[l.vertex_index].co.y + AL / 2 + 10) / (AL + 20))) for i, l in enumerate(me.loops)]
    for o, m in TX: S.collection.objects.link(o); o.parent = raiz; o.data.materials.append(M[m])
    if len(sys.argv) > 4 and sys.argv[4] == 'exporta':
        bpy.ops.object.select_all(action='DESELECT'); dg = bpy.context.evaluated_depsgraph_get(); print('tri', sum(len(o.data.loop_triangles) if o.data.calc_loop_triangles() is None else 0 for o in bpy.data.objects if o.type == 'MESH')); bpy.ops.export_scene.fbx(filepath=SAL + '/techo.fbx', object_types={'EMPTY', 'MESH', 'OTHER'}, apply_unit_scale=True, bake_space_transform=True); sys.exit()
    v = sys.argv[3] if len(sys.argv) > 3 else 'todo'; cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); S.collection.objects.link(co); S.camera = co
    A, B, F = {'todo': ((.06, -.62, .78), (.0, -.03, 0), 38), 'cerca': ((-.12, -.36, .27), (-.16, -.02, 0), 40)}[v]; co.location = A; co.rotation_euler = (Vector(B) - Vector(A)).to_track_quat('-Z', 'Y').to_euler(); cam.lens = F; cam.dof.use_dof = True; cam.dof.focus_distance = (Vector(B) - Vector(A)).length; cam.dof.aperture_fstop = 9
    w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.42, .52, .66, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .22
    def lam(t, p, a, e, s, col): d = bpy.data.lights.new('l', t); d.energy = e; d.color = col; (setattr(d, 'size', s) if t == 'AREA' else setattr(d, 'angle', s)); o = bpy.data.objects.new('l', d); S.collection.objects.link(o); o.location = p; o.rotation_euler = (Vector(a) - Vector(p)).to_track_quat('-Z', 'Y').to_euler()
    lam('SUN', (-1.4, -1.0, .62), (0, 0, 0), 2.3, .009, (1, .93, .82)); lam('AREA', (.3, -1.2, .9), (0, 0, 0), 5, 1.1, (.75, .86, 1))
    S.render.engine = 'CYCLES'; S.cycles.samples = int(sys.argv[2]); S.cycles.use_denoising = True; S.render.resolution_x, S.render.resolution_y = 1600, 1000; S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - Medium High Contrast'; S.render.filepath = sys.argv[1]; bpy.ops.render.render(write_still=True)
