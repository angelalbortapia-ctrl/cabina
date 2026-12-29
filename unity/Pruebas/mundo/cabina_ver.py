# python3 cabina_ver.py foto.png,ancho,alto,inclinacion,giro,campo[,x,y,z] : la cabina en Blender con las palancas movidas, con las mismas reglas de Moviles.cs
import bpy,sys,math,os
from mathutils import Vector,Matrix,Euler
A=os.path.dirname(os.path.abspath(__file__))+'/../../Assets/Arte/Cabina/'; U=lambda p:Vector((p[0],p[2],p[1])); lin=lambda s:tuple(((int(s[i:i+2],16)/255+.055)/1.055)**2.4 for i in(1,3,5))
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene
TO=dict(negro='#1D1D1E',cromo='#CECDCB',punta='#DEDDD8',perilla='#D8D7D2',guarda='#AC1D1A',guardanegra='#242425',marco='#4D5157',tornillo='#959593',aguja='#F3F3F1',ambar='#FFAD31',azul='#59B3FF',verde='#50F990',radio='#FFBC50',num='#EDF9E7',apagada='#22201D',lcd='#111814',letrap='#7C776C',tecla='#424447',palancas='#D6D6D2',amarillo='#E7C427')
IM={}
def img(f): return IM.setdefault(f,bpy.data.images.load(f))
def pon(n,p,g):
    an=set(bpy.data.objects); bpy.ops.import_scene.fbx(filepath=A+n+'.fbx'); T=Matrix.Translation(U(p))@Matrix.Rotation(math.radians(-g),4,'X')
    for o in [o for o in bpy.data.objects if o not in an]:
        if o.parent is None: o.matrix_world=T@o.matrix_world
        if o.type!='MESH': continue
        if o.name.startswith('ventana'): o.hide_render=True
        for i,m0 in enumerate(o.data.materials):
            k=m0.name.split('.')[0]; idn=n+k+'_'; m=bpy.data.materials.get(idn)
            if not m:
                m=bpy.data.materials.new(idn); m.use_nodes=True; N,L=m.node_tree.nodes,m.node_tree.links; b=N['Principled BSDF']; b.inputs['Roughness'].default_value=.55
                def tx(f,e=0):
                    t=N.new('ShaderNodeTexImage'); t.image=img(f); L.new(t.outputs[0],b.inputs['Emission Color' if e else 'Base Color'])
                    if e: b.inputs['Emission Strength'].default_value=1.15; b.inputs['Base Color'].default_value=(0,0,0,1)
                if k=='placa': tx(A+n+'_color.png')
                elif k.startswith('p_'): tx(os.environ.get('P_'+k[2:],A+f'pant_{k[2:]}.png'),1)
                elif k in TO:
                    c=(*lin(TO[k]),1); b.inputs['Base Color'].default_value=c
                    if k in('ambar','azul','verde','radio','num'): b.inputs['Emission Color'].default_value=c; b.inputs['Emission Strength'].default_value=1.8
                elif n=='cabina':
                    if k=='pelo': tx(A+'pelo.png')
                    elif k in('letra','tinta'): b.inputs['Base Color'].default_value=(.6,.6,.6,1) if k=='letra' else (.005,)*3+(1,)
                    else: tx(A+'cabina_color.jpg')
            o.data.materials[i]=m
for n,p,g in[('cabina',(0,0,0),0),('tablero',(0,.68,.955),-75),('mcp',(0,1.04,.73),-84),('efis',(-.477,1.04,.73),-84),('efis',(.477,1.04,.73),-84),('cdus',(0,.485,.77),-15),('pedestal',(0,.46,-.07),-6),('techo',(0,1.66,.12),-152)]: pon(n,p,g)

import numpy as np
SW=np.array([[1,0,0],[0,0,1],[0,1,0]],float)
def rx(d): a=math.radians(d); return np.array([[1,0,0],[0,math.cos(a),-math.sin(a)],[0,math.sin(a),math.cos(a)]])
def eje(d,u): a=math.radians(d); u=np.array(u,float); u/=np.linalg.norm(u); K=np.array([[0,-u[2],u[1]],[u[2],0,-u[0]],[-u[1],u[0],0]]); return np.eye(3)+math.sin(a)*K+(1-math.cos(a))*K@K
PE,TA=np.array([0,.46,-.07]),np.array([0,.68,.955]); GP,GT=rx(-6),rx(-75); TB=np.array([0,-.098,.52]); R0=.178; cu={}
def cual(p,lo,hi):
    c=(lo+hi)/2; e=(hi-lo)/2
    if p=='cabina':
        x=abs(c[0])-.53
        if abs(x)+e[0]>.225 or lo[2]<.34 or hi[2]>.74 or hi[1]>1.02 or hi[1]<.5: return
        k='1' if c[0]<0 else '2'
        return 'col'+k if e[1]*2>.5 else 'vol'+k if lo[1]>.58 else None
    if p=='tablero': q=GT.T@(c-TA); return 'tren' if abs(q[0])<.004 and q[1]>.012 and -.085<q[2]<-.055 else None
    l=GP.T@(c-PE)-TB; r=math.hypot(l[1],l[2]); a=math.atan2(l[2],l[1])
    if r<R0+.008: return
    if -.062<l[0]<-.002 and -.75<a<.3: return 'gas1'
    if .002<l[0]<.062 and -.75<a<.3: return 'gas2'
    if .06<l[0]<.096 and .5<a<1.2: return 'flaps'
    if -.096<l[0]<-.06 and .5<a<1.2: return 'aero'
def mov(n,w):
    if n in('gas1','gas2','flaps','aero'):
        d={'gas1':46,'gas2':46,'flaps':-3*12.9,'aero':0}[n]; o=PE+GP@TB; return (w-o)@(GP@rx(d)@GP.T).T+o
    if n=='tren': return w+GT@np.array([0,0,.094])
    s=-.53 if n[-1]=='1' else .53
    if n[:3]=='vol': o=np.array([s,.778,.443]); w=(w-o)@eje(-40,(0,.26,.966)).T+o
    o=np.array([s,.02,.63]); return (w-o)@rx(-6).T+o
from collections import defaultdict
for o in list(bpy.data.objects):
    if o.type!='MESH': continue
    r=o
    while r.parent: r=r.parent
    p=next((q for q in('cabina','pedestal','tablero') if r.name.startswith(q)),None)
    if o.name.startswith(('pelo','ventana')): continue
    if p is None: continue
    bpy.context.view_layer.update(); me=o.data; n=len(me.vertices); co=np.empty(n*3); me.vertices.foreach_get('co',co); M=np.array(o.matrix_world); w=(co.reshape(-1,3)@M[:3,:3].T+M[:3,3])@SW.T
    _,inv=np.unique(np.round(w*20000),axis=0,return_inverse=True); inv=inv.ravel(); pa=list(range(inv.max()+1))
    def f(x):
        while pa[x]!=x: pa[x]=pa[pa[x]]; x=pa[x]
        return x
    e=np.empty(len(me.edges)*2,'i'); me.edges.foreach_get('vertices',e)
    for a,b in inv[e.reshape(-1,2)]:
        a,b=f(a),f(b)
        if a!=b: pa[a]=b
    rr=np.array([f(x) for x in inv]); od=np.argsort(rr); cam_=False
    for g in np.split(od,np.flatnonzero(np.diff(rr[od]))+1):
        q=cual(p,w[g].min(0),w[g].max(0))
        if q: cu[q]=cu.get(q,0)+1; w[g]=mov(q,w[g]); cam_=True
    if cam_: Mi=np.linalg.inv(M); b=w@SW.T; me.vertices.foreach_set('co',(b@Mi[:3,:3].T+Mi[:3,3]).ravel()); me.update()
print('PIEZAS',cu)
w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.45,.6,.85,1); w.node_tree.nodes['Background'].inputs[1].default_value=float(os.environ.get('LUZ','1.0'))
S.render.engine='CYCLES'; S.cycles.device='CPU'; S.cycles.samples=int(os.environ.get('N','16')); S.cycles.use_denoising=True; S.view_settings.view_transform='AgX'; S.view_settings.exposure=.9
cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); S.collection.objects.link(co); S.camera=co; cam.sensor_fit='VERTICAL'; cam.clip_start=.02
for a in sys.argv[1:]:
    s,W,H,cy,cx,f,*o=a.split(','); S.render.resolution_x=int(W); S.render.resolution_y=int(H); cam.angle=math.radians(float(f)); y,p=math.radians(float(cx)),math.radians(float(cy)); d=Vector((math.sin(y)*math.cos(p),math.cos(y)*math.cos(p),-math.sin(p))); co.location=U([float(q) for q in o] if o else(-.53,1.2,0)); co.rotation_euler=d.to_track_quat('-Z','Y').to_euler(); S.render.filepath=s; bpy.ops.render.render(write_still=True)
