# python3.11 avion_ver.py salida.png vista [muestras] : el 737 con la pintura nueva, en Cycles, para revisarlo
import bpy, sys, os, math, numpy as np; AQ = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, AQ + '/../../modelo')
from base import lee
SAL, VISTA, N = sys.argv[1], sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 48
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; Z = lee(AQ + '/../../vuela/modelo/max.bin'); LUG = __import__('json').load(open(AQ + '/../../vuela/modelo/max.json'))
def nodos(m): m.use_nodes = True; return m.node_tree.nodes, m.node_tree.links
def material():
    m = bpy.data.materials.new('lamina'); n, l = nodos(m); b = n['Principled BSDF']; 
    def v(t, **k):
        q = n.new(t); [setattr(q, a, w) for a, w in k.items()]; return q
    at = lambda s: v('ShaderNodeAttribute', attribute_name=s); im = lambda f: v('ShaderNodeTexImage', image=bpy.data.images.load(f'{AQ}/salida/{f}'), interpolation='Cubic', extension='EXTEND')
    P = at('sitio'); xi, xd = im('pintura_izq.png'), im('pintura_der.png'); l.new(at('ui').outputs['Vector'], xi.inputs['Vector']); l.new(at('ud').outputs['Vector'], xd.inputs['Vector'])
    mx = v('ShaderNodeMix', data_type='RGBA'); l.new(at('dere').outputs['Fac'], mx.inputs['Factor']); l.new(xi.outputs['Color'], mx.inputs[6]); l.new(xd.outputs['Color'], mx.inputs[7]); my = v('ShaderNodeMix', data_type='RGBA'); l.new(at('pinta').outputs['Fac'], my.inputs['Factor']); l.new(at('tono').outputs['Color'], my.inputs[6]); l.new(mx.outputs[2], my.inputs[7])
    # polvo y roce muy leves
    no = v('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = 1.7; no.inputs['Detail'].default_value = 6; ra = v('ShaderNodeMapRange'); l.new(no.outputs['Fac'], ra.inputs['Value']); ra.inputs['To Min'].default_value = .93; ra.inputs['To Max'].default_value = 1.; hs = v('ShaderNodeHueSaturation'); l.new(ra.outputs[0], hs.inputs['Value']); l.new(my.outputs[2], hs.inputs['Color']); l.new(hs.outputs[0], b.inputs['Base Color'])
    l.new(at('rug').outputs['Fac'], b.inputs['Roughness']); l.new(at('met').outputs['Fac'], b.inputs['Metallic']); l.new(at('laca').outputs['Fac'], b.inputs['Coat Weight']); b.inputs['Coat Roughness'].default_value = .04; return m
MAT = material(); lin = lambda s: tuple(((int(s[i:i + 2], 16) / 255 + .055) / 1.055) ** 2.4 for i in (1, 3, 5)); PET, COB, PER, ALA = lin('#0d3b44'), lin('#c8703a'), lin('#f3f1eb'), lin('#d3d7d8')
import re; TX = open(AQ + '/pintura.py').read(); Z0, Z1, Y0, Y1 = -19.5, 22.5, -3.2, 9.4
def pon(nom, z, mueve=(0, 0, 0)):
    p = z['p'] + np.array(mueve); me = bpy.data.meshes.new(nom); me.from_pydata([(x, -zz, y) for x, y, zz in p], [], z['i'].tolist()); nn = z['q'][:, [0, 2, 1]] * [1, -1, 1]; me.normals_split_custom_set_from_vertices(nn.tolist()); o = bpy.data.objects.new(nom, me); S.collection.objects.link(o); me.materials.append(MAT); c = z['e'][:, 0]; x, y, zz = p.T; n = len(p)
    pin = ((c == 26) | ((c == 28) & (np.abs(x) < .42) & (y > 1.6))).astype(float); t = (z['k'][:, :3] / 255.) ** 2.2; t = np.where(((c == 27) | (c == 28))[:, None] & (pin[:, None] == 0), np.array(ALA), t); t[(c == 27) & (np.abs(x) > 17.05)] = PET; g = c == 29; t[g] = PET; t[g & (zz < -4.62)] = COB
    def A(k, ty, v): me.attributes.new(k, ty, 'POINT').data.foreach_set('value' if ty == 'FLOAT' else 'color' if ty == 'FLOAT_COLOR' else 'vector', np.asarray(v, float).ravel())
    # sobre el fuselaje la altura se mide por la curva, para que las letras no se estiren; hacia la cola se vuelve recta y casa con la deriva
    f = np.clip((zz - 5) / 5, 0, 1); f = np.where(c == 26, 1 - f * f * (3 - 2 * f), 0); arc = .1 + 1.9 * np.arctan2(y - .1, np.abs(x) + 1e-6); y = y * (1 - f) + arc * f
    ui = np.c_[(zz - Z0) / (Z1 - Z0), (y - Y0) / (Y1 - Y0), np.zeros(n)]; ud = ui.copy(); ud[:, 0] = 1 - ud[:, 0]; esp = np.isin(c, (26, 27, 28, 29)).astype(float); A('ui', 'FLOAT_VECTOR', ui); A('ud', 'FLOAT_VECTOR', ud); A('dere', 'FLOAT', (x > 0).astype(float)); A('pinta', 'FLOAT', pin); A('tono', 'FLOAT_COLOR', np.c_[t, np.ones(n)]); A('rug', 'FLOAT', np.where(esp > 0, .30, z['e'][:, 1] / 255.)); A('met', 'FLOAT', z['e'][:, 2] / 255. * (1 - esp)); A('laca', 'FLOAT', esp * .9); return o
for k in ('cu', 'f1', 'f2', 'al', 'spo', 'ti', 'el', 'trm', 'trn', 'pun'): pon(k, Z[k])
E = LUG['em'], LUG['en'], LUG['he']; [pon('llp', Z['llp'], (s * (E[0][0] + d), E[0][1], E[0][2])) for s in (-1, 1) for d in (-.43, .43)]; [pon('lln', Z['lln'], (d, E[1][1], E[1][2])) for d in (-.18, .18)]; [pon('hel', Z['hel'], (s * E[2][0], E[2][1], E[2][2])) for s in (-1, 1)]; o = pon('vid', Z['vid']); mv = bpy.data.materials.new('vidrio'); q, _ = nodos(mv); q['Principled BSDF'].inputs['Base Color'].default_value = (.01, .013, .016, 1); q['Principled BSDF'].inputs['Roughness'].default_value = .03; o.data.materials[0] = mv
if VISTA == 'exporta':
    # Todo en una sola imagen: lado izquierdo arriba, derecho abajo, y los colores de las piezas sin pintura en una paleta de la esquina
    # de arriba, donde solo hay cielo. Se decide por triángulo, para que ninguno quede a medias entre dos zonas.
    from PIL import Image; Image.MAX_IMAGE_PIXELS = None; PAL = {}
    def celda(c): k = tuple(int(round(v / 6) * 6) for v in c); return PAL.setdefault(k, len(PAL))
    for o in bpy.data.objects:
        me = o.data; n = len(me.vertices)
        if 'ui' not in me.attributes: continue
        def g(k, w, c): q = np.zeros(n * w, np.float32); me.attributes[k].data.foreach_get(c, q); return q.reshape(n, w)
        ui, ud, pi, to = g('ui', 3, 'vector')[:, :2], g('ud', 3, 'vector')[:, :2], g('pinta', 1, 'value')[:, 0] > .5, g('tono', 4, 'color')[:, :3]; X = np.zeros(n * 3, np.float32); me.vertices.foreach_get('co', X); X = X.reshape(n, 3)[:, 0]; ix = np.zeros(len(me.loops), np.int32); me.loops.foreach_get('vertex_index', ix); T = ix.reshape(-1, 3); de = X[T].mean(1) > 0; uv = np.where(de[:, None, None], ud[T], ui[T]); uv[..., 1] = uv[..., 1] / 2 + np.where(de[:, None], 0, .5)
        s8 = np.clip(np.where(to <= .0031308, to * 12.92, 1.055 * np.maximum(to, 1e-9) ** (1 / 2.4) - .055), 0, 1) * 255; sin = ~pi[T].all(1); quien = np.where(~pi[T], 1, 0).argmax(1)
        for t in np.nonzero(sin)[0]: k = celda(s8[T[t, quien[t]]]); uv[t] = ((k % 64 + .5) * 32 / 8192, 1 - (k // 64 + .5) * 32 / 8192)
        for k in [q.name for q in me.attributes if q.name in ('ui', 'ud', 'dere', 'pinta', 'tono', 'rug', 'met', 'laca')]: me.attributes.remove(me.attributes[k])
        me.uv_layers.new(name='UVMap').data.foreach_set('uv', uv.astype(np.float32).ravel())
    W = 8192; m = Image.new('RGB', (W, W)); [m.paste(Image.open(f'{AQ}/salida/pintura_{q}.png').convert('RGB').resize((W, W // 2), 3), (0, y)) for q, y in (('izq', 0), ('der', W // 2))]; print('paleta', len(PAL)); assert len(PAL) < 1024
    for c, k in PAL.items(): m.paste(tuple(min(255, v) for v in c), (k % 64 * 32, k // 64 * 32, k % 64 * 32 + 32, k // 64 * 32 + 32))
    m.save(os.path.dirname(SAL) + '/pintura.png')
    bpy.ops.export_scene.fbx(filepath=SAL, object_types={'MESH'}, bake_space_transform=True, mesh_smooth_type='OFF'); print('fbx', os.path.getsize(SAL)); sys.exit()
suelo = LUG['em'][1] - .56; bpy.ops.mesh.primitive_plane_add(size=900, location=(0, 0, suelo)); pi = bpy.context.object; mp = bpy.data.materials.new('piso'); q, l = nodos(mp); b = q['Principled BSDF']; no = q.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = .5; no.inputs['Detail'].default_value = 12; r = q.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].color = (.20, .195, .185, 1); r.color_ramp.elements[1].color = (.33, .325, .31, 1); co = q.new('ShaderNodeTexCoord'); l.new(co.outputs['Object'], no.inputs['Vector']); l.new(no.outputs[0], r.inputs[0]); l.new(r.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .85; pi.data.materials.append(mp)
w = bpy.data.worlds.new('c'); S.world = w; w.use_nodes = True; nt = w.node_tree; sk = nt.nodes.new('ShaderNodeTexSky'); sk.sun_elevation = math.radians(24); sk.sun_rotation = math.radians({'cola': 205, 'nariz': 120, 'lado': 160}.get(VISTA, 160)); nt.links.new(sk.outputs[0], nt.nodes['Background'].inputs[0]); nt.nodes['Background'].inputs[1].default_value = .11
cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); S.collection.objects.link(co); S.camera = co; from mathutils import Vector
P, M_, F = {'lado': ((-44, -3, 1.5), (0, -1.0, 1.9), 40), 'nariz': ((-17, 34, .2), (.5, 2, 1.1), 38), 'cola': ((-24, -36, 3.2), (.0, -10.5, 2.5), 50)}[VISTA]; co.location = P; co.rotation_euler = (Vector(M_) - Vector(P)).to_track_quat('-Z', 'Y').to_euler(); cam.lens = F
S.render.engine = 'CYCLES'; S.cycles.samples = N; S.cycles.use_denoising = True; S.render.resolution_x, S.render.resolution_y = 1500, 640; S.view_settings.view_transform = 'AgX'; S.render.filepath = SAL; bpy.ops.render.render(write_still=True)
