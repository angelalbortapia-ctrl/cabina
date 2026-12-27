# nubes: volúmenes de ruido alumbrados desde seis lados (luz ya calculada), en un atlas de 4x2
import numpy as np
from PIL import Image
from scipy.spatial import cKDTree
from scipy.ndimage import zoom,gaussian_filter
from concurrent.futures import ProcessPoolExecutor
D='/home/claude/angelalbortapia-ctrl/cabina/vuela/datos/'; C=384; N=192; Z=112
def fbm(r,sh,f,o=4):
    s=np.zeros(sh,np.float32);a=1;t=0
    for k in range(o):
        n=[max(2,int(np.ceil(x/max(sh)*f*2**k))+3) for x in sh]; g=r.random(n).astype(np.float32); z=zoom(g,[(x+12)/ (y-2) for x,y in zip(sh,n)],order=3 if k<2 else 1)[:sh[0],:sh[1],:sh[2]]; s+=a*z; t+=a; a*=.5
    return s/t
def nube(k):
    r=np.random.default_rng(40+k); sh=(N,N,Z)  # y (arriba=0), x, z
    y,x,z=np.meshgrid(np.linspace(1,-1,N),np.linspace(-1,1,N),np.linspace(-.6,.6,Z),indexing='ij'); P=np.stack([y,x,z],-1).astype(np.float32)
    plano=[.55,.7,.5,.62,.8,.45,.6,.72][k]; nb=[9,14,7,11,16,6,10,13][k]; d=np.full(sh,-9.,np.float32); base=-.52
    for q in range(nb):
        cx=(r.random()*2-1)*plano; cz=(r.random()*2-1)*.26; h=(1-abs(cx)/plano)**.8; R=.17+.20*r.random()*(.4+h); cy=base+R*.65+r.random()*.62*h*[1,.6,1.2,.9,.55,1.3,.8,.7][k]; d=np.maximum(d,R-np.sqrt((y-cy)**2*1.05+(x-cx)**2+(z-cz)**2))
        for w in range(5): # brotes
            v=r.normal(size=3); v/=np.linalg.norm(v); v[0]=abs(v[0]); rr=R*(.35+.3*r.random()); d=np.maximum(d,rr-np.sqrt((y-cy-v[0]*R*.8)**2+(x-cx-v[1]*R*.8)**2+(z-cz-v[2]*R*.8)**2))
    def wor(n):
        p=r.random((n**3,3))*np.array([2.4,2.4,1.6])-np.array([1.2,1.2,.8]); q,_=cKDTree(p).query(P.reshape(-1,3),workers=1); return (q.reshape(sh)/(1.25/n)).astype(np.float32)
    det=(1-np.clip(wor(9),0,1))*.55+(1-np.clip(wor(19),0,1))*.3+(1-np.clip(wor(38),0,1))*.15; f=fbm(r,sh,5)
    e=d+.17*(det-.52)+.13*(f-.5); fondo=np.clip((y-base+.03+.05*(f-.5))/.07,0,1); den=np.clip(e/.055,0,1)*fondo; borde=np.minimum(1-np.abs(x),1-np.abs(y))/.08; den*=np.clip(borde,0,1); den*=[1,.9,1,1,.8,1,.55,.35][k]
    s=26.*2/N; T=lambda ax,rev: np.exp(-1.0*(np.cumsum(den if not rev else np.flip(den,ax),ax) if not rev else np.flip(np.cumsum(np.flip(den,ax),ax),ax))*s*.62)
    ms=lambda t:.52*t+.33*t**.32+.15*t**.10
    Tv=np.exp(-(np.cumsum(den,2)-den)*s); w=Tv*(1-np.exp(-den*s)); al=w.sum(2); I=lambda t:(w*ms(t)).sum(2)/np.maximum(al,1e-4)
    # vista desde z negativo hacia positivo: frente = luz que viene del observador
    top,bot=I(T(0,False)),I(T(0,True)); izq,der=I(T(1,False)),I(T(1,True)); fre,atr=I(T(2,False)),I(T(2,True))
    up=lambda v:np.asarray(Image.fromarray(v.astype(np.float32)).resize((C,C),Image.BICUBIC)); return [up(v) for v in (der,top,fre,al,izq,bot,atr)]
if __name__=='__main__':
    with ProcessPoolExecutor(4) as ex: R=list(ex.map(nube,range(8)))
    A=np.zeros((C*2,C*4,4),np.float32);B=np.zeros((C*2,C*4,3),np.float32)
    for k,q in enumerate(R): s=(slice(k//4*C,k//4*C+C),slice(k%4*C,k%4*C+C)); A[s]=np.dstack(q[:4]); B[s]=np.dstack(q[4:])
    e=lambda v:(np.clip(v,0,1)*255+.5).astype(np.uint8); m=A[...,3:]>.004; 
    # tres imágenes sin transparencia: así ningún navegador toca los colores
    Image.fromarray(e(A[...,:3])).save(D+'nubes-a.webp',quality=88,method=6); Image.fromarray(e(B)).save(D+'nubes-b.webp',quality=82,method=6); Image.fromarray(e(A[...,3])).save(D+'nubes-o.webp',quality=90,method=6)
    Image.fromarray(e(np.dstack([A[...,1]*.6+A[...,0]*.35]*3)*A[...,3:]+np.array([.35,.5,.7])*(1-A[...,3:]))).save('/home/user/sat/nubes.png')
