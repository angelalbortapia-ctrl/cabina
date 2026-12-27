import numpy as np,json
from PIL import Image,ImageDraw,ImageFilter
import sys; sys.argv=['x']
exec(open('dem.py').read().split("print('fina'")[0])
rng=np.random.default_rng(7)
def enc(a,q,p):
    v=np.clip(a,0,None)//q; im=np.zeros(a.shape+(3,),np.uint8); im[...,0]=v>>8; im[...,1]=v&255; Image.fromarray(im).save(p,optimize=True)
fine=fine.astype(np.int32); enc(fine,2,'web/datos/relieve.png')
co=mosaic(2,range(18,23),range(16,20),8); co=np.where(co<-900,0,co)   # -108..-88, 26..10
enc(co,8,'web/datos/lejos.png')
def ruido(h,w,ns,seed=0):
    r=np.random.default_rng(seed); out=np.zeros((h,w),np.float32); amp=1;tot=0
    for n in ns:
        g=r.random((max(2,h//n+2),max(2,w//n+2)),np.float32); im=Image.fromarray(g).resize((w+2*n,h+2*n),Image.BICUBIC); out+=amp*np.asarray(im)[:h,:w]; tot+=amp; amp*=.55
    return out/tot
def pinta(el,lat,lon,cell_m,urb,agua,seed=1):
    h,w=el.shape; el=el.astype(np.float32)
    gy,gx=np.gradient(el,cell_m); slope=np.hypot(gx,gy)
    n1=ruido(h,w,[96,40,16,6],seed); n2=ruido(h,w,[24,8,3],seed+1); n3=ruido(h,w,[5,2],seed+2)
    def c(*a): return np.array(a,np.float32)
    out=np.zeros((h,w,3),np.float32)
    # llano seco de diciembre, parcelas
    seco=c(171,152,108); verde=c(112,122,72); base=seco+(verde-seco)*np.clip((n1-.42)*3,0,1)[...,None]
    base*= (0.86+.28*n3)[...,None]
    # selva baja y caña abajo de 1700 m
    m2=np.clip((ruido(h,w,[60,22,8],seed+5)-.47)*6+slope*-3,0,1)[...,None]
    bajo=(c(128,112,78)*(1-m2)+c(92,112,52)*m2)*(0.80+.4*n2)[...,None]
    t=np.clip((1900-el)/500,0,1)[...,None]; out=base*(1-t)+bajo*t
    # bosque de pino/oyamel
    bos=c(48,66,40)*(0.75+.5*n2)[...,None]
    fb=np.clip((slope-.07)*7+(el-2650)/420+(n1-.5)*2.2,0,1)*np.clip((4050-el+ (n2-.5)*300)/130,0,1)*np.clip((el-1500)/500,0,1)
    out=out*(1-fb[...,None])+bos*fb[...,None]
    # zacatonal y arena volcánica
    a=np.clip((el-3950-(n2-.5)*260)/160,0,1)[...,None]; out=out*(1-a)+c(158,142,98)*(0.85+.3*n3)[...,None]*a
    a=np.clip((el-4450-(n2-.5)*260)/200,0,1)[...,None]; out=out*(1-a)+c(112,100,92)*(0.8+.4*n3)[...,None]*a
    nn=(gy) # hacia el norte baja la fila: cara norte = nieve
    a=np.clip((el-5000-(n2-.5)*420+np.clip(-0,0,1)+ (gy*160))/110,0,1)[...,None]; out=out*(1-a)+c(236,240,244)*a
    # ciudad
    if urb is not None:
        cd=c(158,150,141)*(0.80+.40*n3)[...,None]+ (c(20,-2,-14)*(n2-.5)[...,None]*1.6)
        parque=(ruido(h,w,[7,3],seed+9)>.74)[...,None]
        cd=np.where(parque,c(96,108,74)*(0.9+.2*n3)[...,None],cd)
        u=(urb*np.clip(1.25-slope*2.6,0,1))[...,None]; out=out*(1-u)+cd*u
    if agua is not None:
        out=out*(1-agua[...,None])+c(58,84,92)*agua[...,None]
    return np.clip(out,0,255)
def capa(feats,W,H,lon0,lat0,ppd,filt=None):
    im=Image.new('L',(W,H),0);d=ImageDraw.Draw(im)
    for g in feats:
        for poly in g:
            for k,ring in enumerate(poly):
                pts=[((x-lon0)*ppd,(lat0-y)*ppd) for x,y,*_ in ring]
                if len(pts)>2: d.polygon(pts,fill=255 if k==0 else 0)
    return im
def geos(p,b):
    out=[]
    for f in json.load(open(p))['features']:
        g=f['geometry']; ps=g['coordinates'] if g['type']=='MultiPolygon' else [g['coordinates']]
        xs=[c[0] for q in ps for c in q[0]]; ys=[c[1] for q in ps for c in q[0]]
        if max(xs)>b[0] and min(xs)<b[2] and max(ys)>b[1] and min(ys)<b[3]: out.append(ps)
    return out
if __name__=='__main__':
    S=2; H,W=fine.shape; big=np.asarray(Image.fromarray(fine.astype(np.float32)).resize((W*S,H*S),Image.BICUBIC))
    B=(-100.5,18,-97.5,20)
    U=capa(geos('datos/geojson/ne_10m_urban_areas_landscan.geojson',B),W*S,H*S,-100.5,20,512*S).filter(ImageFilter.GaussianBlur(3))
    L=capa(geos('datos/geojson/ne_10m_lakes.geojson',B),W*S,H*S,-100.5,20,512*S)
    from lagos import planos
    d=ImageDraw.Draw(L); g=lambda la,lo:((lo+100.5)*512*S,(20-la)*512*S)
    sem=[(19.197,-100.153),(18.918,-98.184),(19.464,-100.005)]
    for p in planos(fine,0,150):
        a=np.array(p); la=20-a[:,0].mean()/512; lo=a[:,1].mean()/512-100.5
        if min(abs(la-x)+abs(lo-y) for x,y in sem)<.02:
            for y,x in p: d.rectangle([x*S,y*S,x*S+1,y*S+1],fill=255)
    def elip(la,lo,rx,ry,dd=d,v=255,gi=0,n=40):   # km
        r=np.random.default_rng(int(abs(lo*1000))); f=[1+.13*np.sin(k*3+r.random()*6)*r.random()+.05*r.random() for k in range(n)]
        pts=[]
        for k in range(n):
            t=k/n*2*np.pi; X=rx*np.cos(t)*f[k%n]; Y=ry*np.sin(t)*f[k%n]; X,Y=X*np.cos(gi)-Y*np.sin(gi),X*np.sin(gi)+Y*np.cos(gi); pts.append(g(la+Y/111.2,lo+X/104.9))
        dd.polygon(pts,fill=v)
    elip(19.785,-99.135,2.6,2.2); elip(18.617,-99.258,1.4,2.0); elip(19.632,-99.262,1.9,.9,gi=.5)
    c=g(19.4625,-98.9685); a=.25; q=[(-17,-13),(17,-13),(17,13),(-17,13)]; d.polygon([(c[0]+x*np.cos(a)-y*np.sin(a),c[1]+x*np.sin(a)+y*np.cos(a)) for x,y in q],fill=255)
    L=L.filter(ImageFilter.GaussianBlur(1.1))
    PQ=Image.new('L',L.size,0); dp=ImageDraw.Draw(PQ)   # bosques y parques grandes
    dp.polygon([g(*x) for x in [(19.426,-99.176),(19.423,-99.187),(19.427,-99.203),(19.419,-99.216),(19.409,-99.236),(19.396,-99.243),(19.399,-99.222),(19.408,-99.205),(19.411,-99.186),(19.418,-99.177)]],fill=255)
    for la,lo,rx,ry in [(19.4590,-99.0720,.75,1.0),(19.2900,-99.2030,1.0,1.1),(19.3130,-99.1880,1.0,1.4),(19.2830,-99.0950,2.4,1.5),(19.3440,-99.0900,.8,.8),(19.2560,-99.1000,2.6,1.3),(19.3530,-99.1690,.35,.35),(19.4960,-99.1330,.5,.4),(19.5170,-99.1160,2.0,1.6)]: elip(la,lo,rx,ry,dp)
    PQ=PQ.filter(ImageFilter.GaussianBlur(1.6)); pq=np.asarray(PQ)/255.
    U=Image.fromarray((np.asarray(U)*(1-pq)*(1-np.asarray(L)/255.)).astype(np.uint8))
    print('urbano %',np.asarray(U).mean()/255*100,'lagos %',np.asarray(L).mean()/2.55)
    urb=np.asarray(U)/255.
    im=pinta(big,None,None,108,urb.astype(np.float32),np.asarray(L)/255.)
    vv=(np.array([74,90,50])*(0.78+.44*ruido(H*S,W*S,[5,2],77))[...,None]); q=(pq*(big<2500))[...,None]*.9; im=im*(1-q)+vv*q
    Image.fromarray(im.astype(np.uint8)).save('web/datos/suelo.jpg',quality=82)
    # máscara urbana chica para edificios y luces
    U.resize((W//2,H//2),Image.BILINEAR).save('web/datos/ciudad.png',optimize=True)
    UL=capa(geos('datos/geojson/ne_10m_urban_areas_landscan.geojson',(-108,10,-88,26)),1280,1024,-108,26,64)
    mar=(co<=0).astype(np.float32)
    im2=pinta(np.maximum(co,0),None,None,1700,(np.asarray(UL)/255.*.8).astype(np.float32),mar)
    Image.fromarray(im2.astype(np.uint8)).save('web/datos/lejos.jpg',quality=80)
    Image.fromarray(im.astype(np.uint8)).resize((1536,1024)).save('vista.jpg',quality=80)
