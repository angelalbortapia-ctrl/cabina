# python3 ve.py salida lat lon dist alto rumbo [cab] [cun] : dibuja el mundo de Unity sin Unity. Traduce los .shader de Assets/Arte/Paisaje/Sombras con
# glslang y spirv-cross, usa los mismos archivos horneados y aplica el revelado de URP (AgX). Pide: pip install moderngl; apt install glslang-tools spirv-cross
import os, re, sys, json, struct, gzip, math, subprocess, numpy as np, moderngl; from PIL import Image; Image.MAX_IMAGE_PIXELS = None
AQ = os.path.dirname(os.path.abspath(__file__)); AR = AQ + '/../../Assets/Arte'; PA = AR + '/Paisaje'; SO = PA + '/Sombras'; TM = '/tmp/pm'; os.makedirs(TM, exist_ok=True)
FALSO = '''#define TEXTURE2D(n) Texture2D n
#define TEXTURE3D(n) Texture3D n
#define SAMPLER(s) SamplerState s
#define SAMPLE_TEXTURE2D(t,s,u) t.Sample(s,u)
#define SAMPLE_TEXTURE2D_LOD(t,s,u,l) t.SampleLevel(s,u,l)
#define SAMPLE_TEXTURE2D_GRAD(t,s,u,x,y) t.SampleGrad(s,u,x,y)
#define SAMPLE_TEXTURE3D_LOD(t,s,u,l) t.SampleLevel(s,u,l)
#define CBUFFER_START(n)
#define CBUFFER_END
#define UNITY_VERTEX_INPUT_INSTANCE_ID
float4 _ObjetoP; row_major float4x4 _VP; float4x4 unity_MatrixVP;
float3 TransformObjectToWorld(float3 p) { return p + _ObjetoP.xyz; }
float4 TransformWorldToHClip(float3 p) { return mul(_VP, float4(p, 1)); }
row_major float4x4 _IVP; static const float3 _WorldSpaceCameraPos = 0;
#define UNITY_MATRIX_I_VP _IVP
float MainLightRealtimeShadow(float4 c) { return 1; } float4 TransformWorldToShadowCoord(float3 w) { return 0; } float GetMainLightShadowFade(float3 w) { return 1; }
'''
def hlsl(nom, kw):
    s = open(f'{SO}/{nom}.shader').read(); s = s[s.index('HLSLPROGRAM') + 11:s.index('ENDHLSL')]; s = re.sub(r'#include "Packages[^\n]*', lambda m: '#ifndef FALSO\n#define FALSO\n' + FALSO + '#endif', s); s = re.sub(r'#include "(\w+\.hlsl)"', lambda m: open(f'{SO}/{m[1]}').read(), s); return ''.join(f'#define {k} 1\n' for k in kw) + re.sub(r'#pragma[^\n]*', '', s)
def programa(ctx, nom, *kw):
    src = hlsl(nom, kw); r = {}
    for et, en in (('vert', 'vert'), ('frag', 'frag')):
        b = f'{TM}/{nom}{"".join(kw)}.{et}'; open(b, 'w').write(src); q = subprocess.run(['glslangValidator', '-D', '-V', '-S', et, '-e', en, '--auto-map-bindings', '--auto-map-locations', '--hlsl-iomap', b, '-o', b + '.spv'], capture_output=True, text=True)
        if q.returncode: print(nom, et, '\n'.join(l for l in q.stdout.split('\n') if 'ERROR' in l)[:1500]); sys.exit(1)
        q = subprocess.run(['spirv-cross', b + '.spv', '--version', '450', '--glsl-emit-ubo-as-plain-uniforms', '--no-es'], capture_output=True, text=True)
        if q.returncode: print(q.stderr); sys.exit(1)
        r[et] = q.stdout
    return ctx.program(vertex_shader=r['vert'], fragment_shader=r['frag'])
IN = np.array([[0.544814746488245, 0.373787398372697, 0.0813978551390581], [0.140416948464053, 0.754137554567394, 0.105445496968552], [0.0888104196149096, 0.178871756420858, 0.732317823964232]]); OU = np.array([[1.96488741169489, -0.855988495690215, -0.108898916004672], [-0.299313364904742, 1.32639796461980, -0.0270845997150571], [-0.164352742528393, -0.238183969428088, 1.40253671195648]])
def unity(c):
    """exposición, AgX, contraste y saturación: el volumen Tono"""
    ct, mid, ta, sl, wh = 1.193, .18, .5889541, .97826, 16.29; x = np.minimum(np.maximum(c * 2 ** .45, 0) @ IN.T, wh); sm = 1 - mid; w = (wh - .18) ** 2 / sm * sl; s = x - .18; a = sl * s; s = a * (1 + s / w) / (1 + a / sm) + mid; t = np.maximum(x, 0) ** ct; t = t / (t + ta); d = np.maximum(np.minimum(np.where(x >= .18, s, t), 1) @ OU.T, 0)
    lc = lambda x: np.where(x > .011361, .244161 * np.log10(np.maximum(5.555556 * x + .047996, 1e-9)) + .386036, 5.301883 * x + .092819); il = lambda y: np.where(y > .153054, (10 ** ((y - .386036) / .244161) - .047996) / 5.555556, (y - .092819) / 5.301883); d = np.maximum(il((lc(d) - .4135884) * 1.1 + .4135884), 0); l = (d @ np.array([.2126729, .7151522, .0721750]))[..., None]; d = np.clip(l + 1.08 * (d - l), 0, 1); return np.where(d <= .0031308, d * 12.92, 1.055 * np.maximum(d, 1e-9) ** (1 / 2.4) - .055)
# el sol de la escena de Unity y los colores de ambiente.js a esa altura
def hora(el=36., az=130.):
    f = lambda h: np.array([((int(h[i:i + 2], 16) / 255 + .055) / 1.055) ** 2.4 for i in (1, 3, 5)]); a, b = ('#ffe6c4', 3.6, '#98b7e2', 1.0, '#2a6bbb', '#aecbe2', '#f3e3cd', .80), ('#fff4e4', 3.7, '#a2c0e8', .95, '#2467bd', '#a6c9e6', '#c9dcea', .64); t = (el - 22) / 38; m = lambda k, q=None: (f(a[k]) * (1 - t) + f(b[k]) * t) * (a[q] * (1 - t) + b[q] * t if q else 1); e, z = math.radians(el), math.radians(az)
    return dict(_PSol=[math.sin(z) * math.cos(e), math.sin(e), math.cos(z) * math.cos(e), 0], _PCSol=[*m(0, 1), 0], _PCAmb=[*m(2, 3), 0], _PCen=[*m(4), 0], _PHor=[*m(5), 0], _PTibio=[*m(6), 0]), a[7] * (1 - t) + b[7] * t
class Mundo:
    def __init__(s, W=1000, H=460, cun=False):
        s.c = moderngl.create_standalone_context(backend='egl'); s.W, s.H, s.cun = W, H, cun; s.fb = s.c.framebuffer([s.c.renderbuffer((W, H), 4, samples=4, dtype='f4')], s.c.depth_renderbuffer((W, H), samples=4)); s.fo = s.c.framebuffer([s.c.renderbuffer((W, H), 4, dtype='f4')]); s.inf = json.load(open('/tmp/paisaje.json')); s.T = {}; s.P = {}; s.ultimo = None; s.C0 = 0 if not cun else 19 * .3048; s.elev = 0 if cun else 7297 * .3048
    def tex(s, ruta, rep=False):
        k = ruta
        if k not in s.T:
            im = Image.open(ruta); im = im.convert('RGB') if im.mode not in ('L', 'RGB') else im; im = im if max(im.size) <= 8192 else im.resize((8192, 8192)); t = s.c.texture(im.size, len(im.getbands()), im.transpose(Image.FLIP_TOP_BOTTOM).tobytes(), alignment=1); t.build_mipmaps(); t.filter = (moderngl.LINEAR_MIPMAP_LINEAR, moderngl.LINEAR); t.anisotropy = 8; t.repeat_x = t.repeat_y = bool(rep); s.T[k] = t
        return s.T[k]
    def prog(s, nom, *kw):
        k = nom + ''.join(kw)
        if k not in s.P: s.P[k] = programa(s.c, nom, *kw)
        return s.P[k]
    def pon(s, p, **v):
        for n in list(p):
            m = p[n]; k = n.split('.')[-1]
            if isinstance(m, moderngl.Uniform) and k.startswith('SPIRV_Cross_Combined'): q = k[len('SPIRV_Cross_Combined'):].split('sampler')[0]; s.uni = getattr(s, 'uni', 0); q = q.rstrip('_') if q not in v else q; t = v.get(q) or v.get(q.replace('__', '_')); assert t is not None, (k, q); m.value = s.uni; t.use(s.uni); s.uni += 1
            elif isinstance(m, moderngl.Uniform):
                if k in v: m.value = tuple(np.asarray(v[k], float).ravel()) if np.ndim(v[k]) else v[k]
            elif isinstance(m, moderngl.StorageBlock):
                b = next(v[q] for q in v if n.strip('_').startswith(q.strip('_')) or q in n); s.ssb = getattr(s, 'ssb', 0); m.binding = s.ssb; b.bind_to_storage_buffer(s.ssb); s.ssb += 1
        s.uni = s.ssb = 0
    def malla(s, arch):
        b = gzip.decompress(open(AR + '/Mundo/' + arch, 'rb').read()); p, n = 4, struct.unpack_from('<i', b)[0]; r = {}
        for _ in range(n): l = struct.unpack_from('<i', b, p)[0]; nom = b[p + 4:p + 4 + l].decode(); p += 4 + l; nv, ns = struct.unpack_from('<ii', b, p); p += 8; su = struct.unpack_from(f'<{ns}i', b, p); p += 4 * ns; v = np.frombuffer(b, '<f4', nv * 3, p).reshape(-1, 3); p += nv * 20; ix = np.frombuffer(b, '<u4', sum(su), p); p += 4 * sum(su); r[nom] = (v, ix)
        return r
    def ve(s, x, y, z, ru, cab, fov=52., t=3.):
        """cámara en metros del juego; rumbo y cabeceo en grados"""
        c, I = s.c, s.inf; ju, ex = hora(); cam = np.array([x, y, z], float); r, e = math.radians(ru), math.radians(cab); f = np.array([math.sin(r) * math.cos(e), math.sin(e), math.cos(r) * math.cos(e)]); de = np.array([math.cos(r), 0, -math.sin(r)]); ar = np.cross(f, de); ar = ar if ar[1] > 0 else -ar; zn, zf = .5, 160000.; k = 1 / math.tan(math.radians(fov) / 2)
        VP = np.array([[k * s.H / s.W * de[0], k * s.H / s.W * de[1], k * s.H / s.W * de[2], 0], [k * ar[0], k * ar[1], k * ar[2], 0], [*(f * (zf + zn) / (zf - zn)), -2 * zf * zn / (zf - zn)], [*f, 0]]); raiz = -cam      # la cámara queda en cero: el origen viaja con ella
        tb = getattr(s, 'tb', None) or c.texture3d((33, 33, 33), 4, open(PA + '/tabla.bytes', 'rb').read(), dtype='f2'); tb.repeat_x = tb.repeat_y = tb.repeat_z = False; s.tb = tb
        G = dict(ju, _PCam=[0, 0, 0, y + s.elev], _PAire=[90000 if not s.cun else 70000, 2250 if not s.cun else 0, ex, t], _PTabla=tb, _VP=VP, _IVP=np.linalg.inv(VP), _ObjetoP=[*raiz, 0], _Raiz=[*raiz, s.elev], _AltC=[s.elev, 0, 0, 0], _PSilueta=s.tex(PA + '/silueta.png'), _PAvion=[math.sin(r), math.cos(r), 41, .92 if os.environ.get('AVION') else 0]); T = lambda n, r=False: s.tex(PA + '/' + n, r); fo, va = (I['foto'], I['valle']) if not s.cun else ([-17000, 17000, 34000, 34000],) * 2; foto, valle = (T('foto.jpg'), T('valle.jpg')) if not s.cun else (s.tex(AR + '/Mundo/cancun.jpg'),) * 2
        sys.path.insert(0, AQ); PI = json.load(open(PA + '/pistas.json'))['cun' if s.cun else 'mex']; KW = ['_VALLE'] if not s.cun else ['_COSTA']; V = dict(G, _Foto=foto, _Valle=valle, _FotoC=fo, _ValleC=va, _Capas=T('capas.png'), _Calles=T('calles.jpg'), _CallesC=I['calles'], _Aero=T('aero.png'), _AeroC=I['aero'], _Normal=T('normal.png'), _Num=T('cabeceras.png'), _SombraNubes=T('sombra_nubes.png'), **{k_: v_ for k_, v_ in PI.items()})
        s.fb.use(); s.fb.clear(.5, .5, .5, 1, depth=1); c.enable(moderngl.DEPTH_TEST | moderngl.CULL_FACE); c.front_face = 'cw'; ko = [] if not s.cun else ['_COSTA']
        if not hasattr(s, 'M'): s.M = {k_: (c.buffer(v.tobytes()), c.buffer(i.tobytes())) for k_, (v, i) in s.malla('cancun.bytes' if s.cun else 'mundo.bytes').items() if k_ in ('cerca', 'lejos', 'campo')}
        p = s.prog('Suelo', *KW); s.pon(p, **V)
        for k_, (v, i) in s.M.items(): a = next(q for q in p if isinstance(p[q], moderngl.Attribute)); c.vertex_array(p, [(v, '3f', a)], i).render()
        # piezas
        if not hasattr(s, 'Z'):
            b = open(PA + '/piezas.bytes', 'rb').read(); q, n = 4, struct.unpack_from('<i', b)[0]; s.Z = {}
            for _ in range(n): l = struct.unpack_from('<i', b, q)[0]; nom = b[q + 4:q + 4 + l].decode(); q += 4 + l; nv, ni = struct.unpack_from('<ii', b, q); q += 8; w_ = np.frombuffer(b, [('p', '<f4', 3), ('n', 'i1', 4), ('c', 'u1', 4), ('u', '<f4', 2)], nv, q); w_ = np.concatenate([w_['p'], w_['n'][:, :3] / 127, w_['c'] / 255, w_['u']], 1).astype('<f4'); s.Z[nom] = (c.buffer(w_.tobytes()), c.buffer(b[q + nv * 28:q + nv * 28 + ni * 4])); q += nv * 28 + ni * 4
        p = s.prog('Pieza'); s.pon(p, **V, _Mur=T('mur.png', 1), _Vid=T('vid.png', 1), _Lam=T('lam.png', 1), _Letreros=T('letreros.png')); at = sorted([q for q in p if isinstance(p[q], moderngl.Attribute)], key=lambda q: p[q].location)
        for g in (['aero', 'ciudad'] if not s.cun else ['cun']): v, i = s.Z[g]; c.vertex_array(p, [(v, '3f 3f 4f 2f', *at)], i).render()
        # casas y torres, y sus sombras
        if not hasattr(s, 'K'):
            b = open(PA + ('/casasc.bytes' if s.cun else '/casas.bytes'), 'rb').read(); n, nt = struct.unpack_from('<ii', b); s.K = [struct.unpack_from('<ffffffii', b, 8 + i * 32) for i in range(n)]; tot = sum(q[6] for q in s.K); o = 8 + n * 32; s.bK = c.buffer(b[o:o + tot * 12]); s.bT = c.buffer(b[o + tot * 12:] or b'\0' * 32); s.nT = nt
        R_ = 4200.
        def casas(nom):
            p = s.prog(nom, *ko); va_ = c.vertex_array(p, [])
            for x0, z0, sx, sz, h0, h1, n, of in s.K:
                d = math.hypot(max(x0 - x, x - x0 - sx, 0), max(z0 - z, z - z0 - sz, 0), (y - h0) * .8) / R_; fr = min(1, max(0, (1.12 - d) / .8)); fr = fr * fr * (3 - 2 * fr)
                if fr > .004: s.pon(p, **V, _Casas=s.bK, _Torres=s.bT, _Cuadro=[x0, z0, sx, sz], _Van=[of, n, fr, 0]); va_.render(vertices=30, instances=math.ceil(n * fr))
            if s.nT: p = s.prog(nom, '_TORRE', *ko); s.pon(p, **V, _Casas=s.bK, _Torres=s.bT, _Van=[0, 0, 12000, 0]); c.vertex_array(p, []).render(vertices=30, instances=s.nT)
        casas('Casas')
        # árboles
        if not hasattr(s, 'A'): g = np.stack(np.meshgrid(np.arange(150) - 75, np.arange(150) - 75), -1).reshape(-1, 2); s.A = c.buffer(g[np.argsort((g ** 2).sum(1))].astype('<f4').tobytes()); ix = [q for a in range(4) for i in range(7) for q in (a * 7 + i, a * 7 + (i + 1) % 7, a * 7 + i + 7, a * 7 + (i + 1) % 7, a * 7 + (i + 1) % 7 + 7, a * 7 + i + 7)]; s.Ax = c.buffer(np.array(ix, '<u4').tobytes()); q = c.texture((1025, 1025), 1, open(PA + '/altura.bytes', 'rb').read(), dtype='nu2', alignment=1); q.repeat_x = q.repeat_y = False; s.alt = q
        c.disable(moderngl.CULL_FACE); p = s.prog('Arboles', *ko); s.pon(p, **V, _Altura=s.alt, _AlturaC=I['altura'], _AlturaP=[19 * .3048, 0 if s.cun else 1, s.elev, .8 if s.cun else .45], _Rejilla=[math.floor(x / 17), math.floor(z / 17), 1275, 0], _Casillas=s.A); c.vertex_array(p, [], s.Ax).render(instances=17550)
        # cielo, sombras y nubes
        p = s.prog('Cielo'); s.pon(p, **V); c.depth_func = '<='; c.vertex_array(p, []).render(vertices=3)
        c.enable(moderngl.BLEND); c.depth_func = '<'; s.fb.depth_mask = False; c.blend_func = moderngl.ZERO, moderngl.SRC_COLOR; c.polygon_offset = -4, -20; s.sombras(casas); p = s.prog('PiezaSombra'); s.pon(p, **{**V, '_AltC': [s.elev, s.C0, 0, 0]}); at = sorted([q for q in p if isinstance(p[q], moderngl.Attribute)], key=lambda q: p[q].location); c.vertex_array(p, [(s.Z['cun' if s.cun else 'aero'][0], '3f 12x 4f 8x', *at)], s.Z['cun' if s.cun else 'aero'][1]).render(); c.polygon_offset = 0, 0
        if not s.cun: b = open(PA + '/nubes.bytes', 'rb').read(); A = np.frombuffer(b, '<f4', offset=4).reshape(-1, 7).copy(); q = np.zeros((len(A), 8), '<f4'); q[:, 0] = A[:, 0] - x; q[:, 1] = A[:, 2] - y; q[:, 2] = A[:, 1] - z; q[:, 3] = A[:, 3]; q[:, 4:7] = A[:, 4:7]; q = q[np.argsort(-(q[:, :3] ** 2).sum(1))]; c.blend_func = moderngl.SRC_ALPHA, moderngl.ONE_MINUS_SRC_ALPHA; p = s.prog('Nubes'); s.pon(p, **V, _NubeA=T('nubes_a.png'), _NubeB=T('nubes_b.png'), _NubeO=T('nubes_o.png'), _Nubes=c.buffer(q.tobytes())); c.vertex_array(p, []).render(vertices=6, instances=len(q))
        c.disable(moderngl.BLEND); s.fb.depth_mask = True; c.copy_framebuffer(s.fo, s.fb); d = np.frombuffer(s.fo.read(components=3, dtype='f4'), '<f4').reshape(s.H, s.W, 3)[::-1]; return Image.fromarray((np.clip(unity(d.astype(float)), 0, 1) * 255).round().astype(np.uint8))
    def sombras(s, casas):
        from ctypes import CDLL; g = CDLL('libGL.so.1') if False else None; casas('CasasSombra')
if __name__ == '__main__':
    a = sys.argv; cun = 'cun' in a; a = [q for q in a if q != 'cun']; la, lo, D, al, ru = map(float, a[2:7]); cab = float(a[7]) if len(a) > 7 else -math.degrees(math.atan2(al, D)) * .8; m = Mundo(cun=cun); PLA, PLO = (19.4361, -99.0719); s_ = math.sin(math.radians(20.23)); w_ = 1 - .00669438 * s_ * s_; kn = 6378137 * (1 - .00669438) / w_ ** 1.5 * math.pi / 180; ke = 6378137 / math.sqrt(w_) * math.cos(math.radians(20.23)) * math.pi / 180; x, z = (lo - PLO) * ke, (la - PLA) * kn
    if cun: x -= (-86.8765 - PLO) * ke; z -= (21.036 - PLA) * kn
    r = math.radians(ru); h = 0
    if not cun: q = np.frombuffer(open(PA + '/altura.bytes', 'rb').read(), '<u2').reshape(1025, 1025) / 8. - 1024; I = m.inf['altura']; h = q[int(np.clip((z - I[1]) / (I[3] - I[1]) * 1024, 0, 1024)), int(np.clip((x - I[0]) / (I[2] - I[0]) * 1024, 0, 1024))]
    m.ve(x - math.sin(r) * D, h + al, z - math.cos(r) * D, ru, cab).save(a[1])
