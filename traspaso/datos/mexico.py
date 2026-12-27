# mexico.py CARPETA : hace vuela/datos/mx (relieve y foto de todo México en cuadros de 2 grados) y vuela/datos/lejos.*
# CARPETA trae: gm_el_v2_02_03.tif y _04.tif (github.com/globalmaps/gm_el_v2_west) y Albedo_1011/1012.jpg y Watermask_1011/1012.png
# (github.com/Lighting-and-Thunder/nasa-earth-udim-textures, Blue Marble de la NASA). 240 puntos por grado: unos 460 m.
import sys,os,json,numpy as np,cv2,tifffile
from PIL import Image; Image.MAX_IMAGE_PIXELS=None
C=sys.argv[1]+'/'; D=240; O=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../vuela/datos/'); LO,LA,LO1,LA0=-118,34,-86,12; W=(LO1-LO)*D; H=(LA-LA0)*D
E=np.zeros((H,W),'i2'); Q=np.zeros((H,W,3),'u1'); A=np.zeros((H,W),'u1')
for n,l0 in ((3,-120),(4,-90)):
    t=tifffile.imread(f'{C}gm_el_v2_02_0{n}.tif'); a=max(LO,l0); b=min(LO1,l0+30); E[:,(a-LO)*D:(b-LO)*D]=t[(45-LA)*D:(45-LA0)*D,(a-l0)*D:(b-l0)*D]
for n,l0 in ((1011,-180),(1012,-90)):
    a=max(LO,l0); b=min(LO1,l0+90); bx=((a-l0)*D,(90-LA)*D,(b-l0)*D,(90-LA0)*D); Q[:,(a-LO)*D:(b-LO)*D]=np.array(Image.open(f'{C}Albedo_{n}.jpg').crop(bx)); A[:,(a-LO)*D:(b-LO)*D]=np.array(Image.open(f'{C}Watermask_{n}.png').convert('L').crop(bx))
agua=(E<-1000)|(E==9998)|(A<128) if A[(LA-22)*D,(-108-LO)*D]<128 else (E<-1000)|(E==9998)|(A>=128); h=np.where(agua,0,E).astype('f4')
# las lagunas de altura vienen sin dato: toman la altura de su orilla
n,lab,st,_=cv2.connectedComponentsWithStats(agua.astype('u1'),connectivity=8); mar=np.zeros(n,bool)
for i in range(1,n):
    x,y,w,k,ar=st[i]; s=np.s_[max(0,y-1):y+k+1,max(0,x-1):x+w+1]; m=lab[s]==i; o=cv2.dilate(m.astype('u1'),np.ones((3,3)))>0; o&=~agua[s]; z=np.median(E[s][o]) if o.any() else 0; mar[i]=ar>200000 or z<12
    if not mar[i]: h[s][m]=z
# distancia a la orilla en metros, positiva en tierra; se suaviza la escalera de los cuadros
g=cv2.GaussianBlur((~agua).astype('f4'),(0,0),1.1); ti=g>.5; big=lambda m:cv2.distanceTransform(m.astype('u1'),cv2.DIST_L2,5); sd=np.where(ti,big(ti)-.5,.5-big(~ti)); sd=cv2.GaussianBlur(sd.astype('f4'),(0,0),.7)*460
h=np.where(~agua&(h<1),1,h)
sd=sd.astype('f4'); h=h.astype('f4'); del g,ti,lab,agua
def color(y0,y1,x0,x1):
    """la Blue Marble es oscura: se aclara igual en todos lados y el mar se pinta parejo. Se hace por cuadro, con orilla de sobra"""
    m=40; Y0,Y1,X0,X1=max(0,y0-m),min(H,y1+m),max(0,x0-m),min(W,x1+m); q=Q[Y0:Y1,X0:X1].astype('f4')/255; s=sd[Y0:Y1,X0:X1]; q=q**.74*np.array([.83,.90,.90],'f4'); l=q@np.array([.3,.59,.11],'f4'); q=l[...,None]+(q-l[...,None])*.92
    orilla=np.clip(1+s/9000,0,1)[...,None]; mar3=np.array([.050,.115,.185],'f4')+np.array([.02,.10,.09],'f4')*orilla**2
    # junto a la costa la foto trae mar metido en tierra: se corre hacia afuera el color de tierra adentro
    tie=(s>250).astype('f4')[...,None]; k=(31,31); rel=cv2.GaussianBlur(q*tie,k,3)/np.maximum(cv2.GaussianBlur(np.repeat(tie,3,2),k,3),1e-3); wt=np.clip((s-200)/500,0,1)[...,None]; q=np.where(s[...,None]>0,q*wt+np.where(rel>0.02,rel,q)*(1-wt),mar3)
    return (np.clip(q,0,1)*255+.5).astype('u1')[y0-Y0:y0-Y0+y1-y0,x0-X0:x0-X0+x1-x0]
if __name__=='__main__':
    os.makedirs(O+'mx',exist_ok=True); idx=[]; tot=0; T=2*D
    for y in range(0,H,T):
        for x in range(0,W,T):
            s=np.s_[y:y+T,x:x+T]
            if (sd[s]<-3000).all(): continue
            v=np.round(h[s]/2).astype('i4'); im=np.dstack([v>>8,v&255,np.clip(sd[s]/40+128,0,255).astype('u1')]).astype('u1'); n=f'{LO+x//D}_{LA-y//D}'; Image.fromarray(im).save(O+f'mx/h{n}.webp',lossless=True,quality=60,method=4); Image.fromarray(color(y,min(H,y+T),x,min(W,x+T))).save(O+f'mx/f{n}.webp',quality=78,method=6); idx.append(n); tot+=os.path.getsize(O+f'mx/h{n}.webp')+os.path.getsize(O+f'mx/f{n}.webp')
    json.dump(idx,open(O+'mx/lista.json','w')); print(len(idx),'cuadros',tot//1024,'KB')
    # lo lejano: el mismo mapa a 64 puntos por grado, de -118 a -86 y de 33 a 13
    Wl,Hl=2048,1280; a=(LA-33)*D; b=(LA-13)*D; hl=cv2.resize(h[a:b],(Wl,Hl),interpolation=cv2.INTER_AREA); v=np.round(hl/8).astype('i4'); Image.fromarray(np.dstack([v>>8,v&255,v*0]).astype('u1')).save(O+'lejos.png',optimize=True)
    F=np.zeros((Hl,Wl,3),'u1')
    for y in range(0,b-a,960):
        c=np.hstack([cv2.resize(color(a+y,a+y+960,x,x+960),(256,256),interpolation=cv2.INTER_AREA) for x in range(0,W,960)]); F[y*64//D:y*64//D+256]=c
    # la capa que sobra dice dónde hay agua: 128 agua, 255 tierra
    ag=cv2.resize((sd[a:b]>0).astype('f4'),(Wl,Hl),interpolation=cv2.INTER_AREA); Image.fromarray(np.dstack([F,(128+ag*127).astype('u1')])).save(O+'lejos.webp',quality=80,method=6,exact=True); print(os.path.getsize(O+'lejos.png')//1024,os.path.getsize(O+'lejos.webp')//1024,'KB lejos')
