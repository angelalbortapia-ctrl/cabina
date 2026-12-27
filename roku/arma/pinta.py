import numpy as np,json,pickle,sys,shapefile,time
from PIL import Image,ImageDraw,ImageFont,ImageFilter
from dem import mx,my
W,H=1920,1080; R=6378137.0
NIV={'z1':(19.52,-99.13,60),'z2':(19.45,-99.05,118),'z3':(19.45,-99.05,380)}
nom,tema=sys.argv[1:3]; la0,lo0,mpp=NIV[nom]; noche=tema=='noche'
merc=lambda la:np.log(np.tan(np.pi/4+np.radians(la)/2))
K=np.cos(np.radians(la0))*R/mpp   # px por radián mercator
X=lambda lo:W/2+np.radians(np.asarray(lo)-lo0)*K
Y=lambda la:H/2-(merc(np.asarray(la))-merc(la0))*K
json.dump({k:{'la':v[0],'lo':v[1],'k':float(np.cos(np.radians(v[0]))*R/v[2]),'mpp':v[2]} for k,v in NIV.items()},open('niveles.json','w'))
t0=time.time()
# ---- relieve
d=np.load('dem8.npz' if nom=='z3' else 'dem10.npz'); z=int(d['z']); M=d['m']
px,py=np.meshgrid(np.arange(W),np.arange(H)); lon=lo0+np.degrees((px-W/2)/K); m=merc(la0)-(py-H/2)/K; lat=np.degrees(2*np.arctan(np.exp(m))-np.pi/2)
gx=(mx(lon,z)-int(d['x0']))*256-.5; gy=(my(lat,z)-int(d['y0']))*256-.5
x0=np.clip(gx.astype(int),0,M.shape[1]-2); y0=np.clip(gy.astype(int),0,M.shape[0]-2); fx=np.clip(gx-x0,0,1); fy=np.clip(gy-y0,0,1)
E=(M[y0,x0]*(1-fx)+M[y0,x0+1]*fx)*(1-fy)+(M[y0+1,x0]*(1-fx)+M[y0+1,x0+1]*fx)*fy
dy,dx=np.gradient(E,mpp); ex={'z1':2.2,'z2':2.6,'z3':5}[nom]
n=np.sqrt(1+(dx*ex)**2+(dy*ex)**2); az,al=np.radians(315),np.radians(42)
# normal = (-dx, +dy(norte), 1)
L=(-dx*ex*np.sin(az)*np.cos(al)+dy*ex*np.cos(az)*np.cos(al)+np.sin(al))/n
L=(L-np.sin(al))   # 0 en plano
hy=np.clip(E/5400,0,1)
col=lambda h:np.array([int(h[i:i+2],16) for i in (1,3,5)],'f4')
if noche:
    base=col('#0E1217')[None,None]+hy[...,None]*np.array([10,14,20]); im=base*(1+np.clip(L,-.6,.8)[...,None]*1.15)
else:
    base=col('#F1EEE7')[None,None]-np.clip((hy-.35),0,1)[...,None]*np.array([26,24,30]); im=base*(1+np.clip(L,-.6,.5)[...,None]*.42)
# ---- capas de líneas, sumadas por puntos
def capa(segs,paso=.45):
    A=np.zeros((H+2,W+2),'f4')
    if not len(segs): return A[1:-1,1:-1]
    P=[];Q=[]
    for s in segs: P.append(s[:-1]);Q.append(s[1:])
    P=np.concatenate(P).astype('f8');Q=np.concatenate(Q).astype('f8')
    p=np.c_[X(P[:,0]),Y(P[:,1])]; q=np.c_[X(Q[:,0]),Y(Q[:,1])]
    ok=(np.maximum(p[:,0],q[:,0])>-5)&(np.minimum(p[:,0],q[:,0])<W+5)&(np.maximum(p[:,1],q[:,1])>-5)&(np.minimum(p[:,1],q[:,1])<H+5); p,q=p[ok],q[ok]
    ln=np.hypot(*(q-p).T); k=np.maximum(1,np.ceil(ln/paso).astype(int)); i=np.repeat(np.arange(len(k)),k); u=(np.arange(len(i))-np.repeat(np.cumsum(k)-k,k)+.5)/k[i]
    pt=p[i]+(q-p)[i]*u[:,None]; w=(ln/k)[i]
    x=pt[:,0]+.5;y=pt[:,1]+.5; g=(x>0)&(x<W)&(y>0)&(y<H); x,y,w=x[g],y[g],w[g]; xi,yi=x.astype(int),y.astype(int); a,b=x-xi,y-yi
    for ddx,ddy,ww in((0,0,(1-a)*(1-b)),(1,0,a*(1-b)),(0,1,(1-a)*b),(1,1,a*b)): np.add.at(A,(yi+ddy,xi+ddx),(w*ww).astype('f4'))
    return A[1:-1,1:-1]
def borra(A,s):
    im=Image.fromarray(A.astype('f4'),'F'); return np.asarray(im.filter(ImageFilter.GaussianBlur(s))) if False else gauss(A,s)
def gauss(A,s):
    r=int(3*s)+1; k=np.exp(-np.arange(-r,r+1)**2/(2*s*s)); k/=k.sum()
    f=np.fft.rfft2(np.pad(A,r,mode='edge')); h,w=A.shape[0]+2*r,A.shape[1]+2*r
    a=np.zeros(h);a[:2*r+1]=k;b=np.zeros(w);b[:2*r+1]=k
    g=np.fft.irfft2(f*np.fft.fft(a)[:,None]*np.fft.rfft(b)[None],s=(h,w)); return np.roll(g,(-r,-r),(0,1))[r:-r,r:-r]
if nom=='z3':
    S=shapefile.Reader('ne_10m_roads/ne_10m_roads.shp',encoding='latin1'); c1=[];c2=[]
    for s in S.iterShapeRecords(bbox=(-103,17,-95,22)):
        pts=np.array(s.shape.points); ps=list(s.shape.parts)+[len(pts)]
        for a,b in zip(ps,ps[1:]): (c1 if s.record['type'] in('Major Highway','Beltway') else c2).append(pts[a:b])
    chico=capa([]); 
    # luces de ciudad: densidad de calles solo existe para el centro; el resto usa la mancha urbana
    U=Image.new('L',(W,H)); dr=ImageDraw.Draw(U)
    for s in shapefile.Reader('ne_10m_urban_areas/ne_10m_urban_areas.shp').iterShapes(bbox=(-103,17,-95,22)):
        pts=np.array(s.points); ps=list(s.parts)+[len(pts)]
        for a,b in zip(ps,ps[1:]): dr.polygon(list(zip(X(pts[a:b,0]).tolist(),Y(pts[a:b,1]).tolist())),fill=255)
    urb=np.asarray(U)/255.
    C=pickle.load(open('calles.pkl','rb')); cc=[c for k,c in C if k in('residential','unclassified','living_street','tertiary')]
    dens=gauss(capa(cc),1.2); media=capa(c2); gran=capa(c1)
    bx=(X(-100.15),X(-97.95),Y(20.08),Y(18.80)); borde=np.minimum.reduce([(px-bx[0]),(bx[1]-px),(py-bx[2]),(bx[3]-py)]); f=np.clip(borde/70,0,1)
    dens=dens*f*.55+gauss(urb,1.6)*3.0*(1-f)
else:
    C=pickle.load(open('calles.pkl','rb')); g=lambda *k:[c for q,c in C if q in k]
    dens=capa(g('residential','unclassified','living_street')); media=capa(g('secondary','tertiary')); gran=capa(g('motorway','trunk','primary')); print('vías',int(time.time()-t0))
# ---- agua
agua=Image.new('L',(W*2,H*2)); da=ImageDraw.Draw(agua)
def pol(da,pts,parts,fill):
    ps=list(parts)+[len(pts)]; pts=np.array(pts)
    for a,b in zip(ps,ps[1:]):
        c=list(zip((X(pts[a:b,0])*2).tolist(),(Y(np.clip(pts[a:b,1],-80,80))*2).tolist())); da.polygon(c,fill=fill)
if nom=='z3':
    da.rectangle((0,0,W*2,H*2),fill=255)
    for s in shapefile.Reader('ne_10m_land/ne_10m_land.shp').iterShapes():
        if s.bbox[0]<-95 and s.bbox[2]>-103 and s.bbox[1]<22 and s.bbox[3]>17: pol(da,s.points,s.parts,0)
    for s in shapefile.Reader('ne_10m_lakes/ne_10m_lakes.shp').iterShapes(bbox=(-103,17,-95,22)): pol(da,s.points,s.parts[:1],255)
try:
    for pts in pickle.load(open('agua.pkl','rb')): pol(da,pts,[0],255)
except FileNotFoundError: pass
ag=np.asarray(agua.resize((W,H),Image.LANCZOS))/255.
esc={'z1':(1,1,1),'z2':(.55,.75,.9),'z3':(1,1,1)}[nom]
if noche:
    im=im*(1-ag[...,None])+col('#0A1826')[None,None]*ag[...,None]
    sat=lambda a:1-np.exp(-a)
    luz=sat(dens*.30*esc[0])[...,None]*np.array([74,66,54])+sat(gauss(dens,5)*.35*esc[0])[...,None]*np.array([26,22,17])
    luz=luz+sat(media*.55*esc[1])[...,None]*np.array([72,66,56])+sat(gran*.9*esc[2])[...,None]*np.array([122,112,94])+sat(gauss(gran,3)*.8)[...,None]*np.array([26,22,16])
    im=im+luz
else:
    im=im*(1-ag[...,None])+col('#C9D9E4')[None,None]*ag[...,None]
    sat=lambda a:1-np.exp(-a)
    im=im*(1-sat(dens*.30*esc[0])[...,None]*np.array([.24,.235,.22])-sat(media*.6*esc[1])[...,None]*np.array([.20,.19,.17])-sat(gran*.9*esc[2])[...,None]*np.array([.50,.45,.37]))
I=Image.fromarray(np.clip(im,0,255).astype('u1')).convert('RGB')
# ---- pistas, nombres
S2=2; ov=Image.new('RGBA',(W*S2,H*S2)); D=ImageDraw.Draw(ov); A=json.load(open('apts.json'))
tin=(230,237,243) if noche else (22,27,33); suave=(169,180,192) if noche else (74,82,92); halo=(14,18,23,150) if noche else (241,238,231,190)
xy=lambda la,lo:(float(X(lo))*S2,float(Y(la))*S2)
f4=lambda s:ImageFont.truetype('fuentes/Inter-400.ttf',s*S2); f6=lambda s:ImageFont.truetype('fuentes/Inter-600.ttf',s*S2); fm=lambda s:ImageFont.truetype('fuentes/JBM-Medium.ttf',s*S2)
def txt(x,y,t,f,c,anc='lm',al=255): D.text((x,y),t,font=f,fill=(*c,al),anchor=anc,stroke_width=3*S2//2,stroke_fill=halo)
for i,a in A.items():
    if i=='MMJC' or (i=='MMCB' and nom!='z2'): continue
    for w in a['w']:
        D.line([xy(w[3],w[4]),xy(w[5],w[6])],fill=(*tin,255),width=int({'z1':3,'z2':2.4,'z3':2}[nom]*S2))
AP={'z1':{'MMMX':('MEX',20,16),'MMSM':('NLU',34,14),'MMTO':('TLC',18,0)},'z2':{'MMMX':('MEX',14,14),'MMSM':('NLU',22,8),'MMTO':('TLC',14,0),'MMPB':('PBC',14,0)},'z3':{'MMMX':('MEX',14,8),'MMQT':('QRO',12,8),'MMVR':('VER',-12,0)}}[nom]
for i,(t,ox,oy) in AP.items():
    x,y=xy(A[i]['la'],A[i]['lo']); txt(x+ox*S2,y+oy*S2,t,fm(28),tin,'lm' if ox>0 else 'rm')
CI={'z1':[('Ciudad de México',19.405,-99.165),('Toluca',19.289,-99.655),('Ecatepec',19.605,-99.06),('Texcoco',19.512,-98.875),('Cuautitlán',19.675,-99.20),('Naucalpan',19.478,-99.275),('Xochimilco',19.255,-99.105),('Chalco',19.262,-98.895),('Atlacomulco',19.797,-99.875),('Teotihuacán',19.688,-98.86),('Lerma',19.285,-99.512)],
'z2':[('Ciudad de México',19.395,-99.17),('Toluca',19.285,-99.655),('Puebla',19.043,-98.2),('Cuernavaca',18.924,-99.23),('Tlaxcala',19.318,-98.238),('Texcoco',19.512,-98.86),('Cuautla',18.955,-98.95),('Atlixco',18.908,-98.437),('Apizaco',19.42,-98.14),('Atlacomulco',19.797,-99.875),('Tulancingo',20.0,-98.36),('Tizayuca',19.86,-98.98)],
'z3':[('Ciudad de México',19.17,-99.12),('Querétaro',20.54,-100.42),('Morelia',19.70,-101.19),('Puebla',18.93,-98.2),('Veracruz',19.21,-96.17),('Xalapa',19.55,-96.92),('Pachuca',20.12,-98.73),('León',21.08,-101.66),('Poza Rica',20.53,-97.45),('Cuernavaca',18.80,-99.32),('Celaya',20.49,-100.81),('Tehuacán',18.46,-97.39),('Uruapan',19.42,-102.05),('Golfo de México',20.35,-96.25)]}[nom]
for t,la,lo in CI:
    x,y=xy(la,lo); g=t=='Ciudad de México'; txt(x,y,t,f6(32) if g else f4(26),tin if g else suave,'mm')
VO=[('Popocatépetl','5,426 m',19.0225,-98.6278),('Iztaccíhuatl','5,230 m',19.1789,-98.6417),('Ajusco','3,930 m',19.2064,-99.2581),('Nevado de Toluca','4,680 m',19.1083,-99.7583),('La Malinche','4,461 m',19.2306,-98.0322)]
for t,h,la,lo in VO:
    if nom=='z3' and t not in('Popocatépetl','Nevado de Toluca'): continue
    x,y=xy(la,lo)
    if not(60<x/S2<W-60 and 40<y/S2<H-30): continue
    s=7*S2; D.polygon([(x,y-s),(x-s,y+s*.8),(x+s,y+s*.8)],fill=(*suave,255)); txt(x,y+26*S2,t if nom!='z1' else t+' '+h,f4(23),suave,'mm')
I.resize((960,540),Image.LANCZOS).save(f'fondo_{tema}.jpg',quality=80,optimize=True) if nom=='z1' else None   # sin nombres, para ir detrás de texto
if nom=='z1': I.save(f'fondo_{tema}.png')
ov=ov.resize((W,H),Image.LANCZOS); I.paste(ov,(0,0),ov)
I.save(f'mapa_{nom}_{tema}.png'); I.save(f'mapa_{nom}_{tema}.jpg',quality=84 if noche else 82,optimize=True,progressive=False)
import os;print(nom,tema,int(time.time()-t0),'s',os.path.getsize(f'mapa_{nom}_{tema}.jpg')//1024,'KB')
