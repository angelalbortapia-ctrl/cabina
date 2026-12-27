import numpy as np,os,io,sys
from PIL import Image
from scipy.ndimage import gaussian_filter,distance_transform_edt
from concurrent.futures import ProcessPoolExecutor
D='/home/claude/angelalbortapia-ctrl/cabina/vuela/datos/'; Q=int(sys.argv[1]) if len(sys.argv)>1 else 68
def tono(x):  # reflectancia -> sqrt(alb/.5), un poco más de color y nitidez
    x=x.astype(np.float32)/1e4; l=(x@np.array([.3,.5,.2],np.float32))[...,None]; x=np.clip(l+(x-l)*1.18,0,None); s=np.sqrt(np.clip(x/.5,0,1.2)); return s
a=np.load('/home/user/sat/fino.npy',mmap_mode='r')
def losa(k):
    i,j=k; y0,x0=(26-j)*512,i*512; m=8; H,W=a.shape[:2]; ya,xa=max(0,y0-m),max(0,x0-m); b=np.asarray(a[ya:y0+512+m,xa:x0+512+m,:3]); s=tono(b)
    if (b[...,0]==0).any(): ix=distance_transform_edt(b[...,0]==0,return_distances=False,return_indices=True); s=s[tuple(ix)]
    g=gaussian_filter(s,(1.1,1.1,0)); s=np.clip(s+(s-g)*.55,0,1); s=s[y0-ya:y0-ya+512,x0-xa:x0-xa+512]
    im=Image.fromarray((s*255+.5).astype(np.uint8)); p=f'{D}s/{i-16}_{j-16}.webp'; im.save(p,quality=Q,method=6); return os.path.getsize(p)
if __name__=='__main__':
    os.makedirs(D+'s',exist_ok=True)
    with ProcessPoolExecutor(4) as ex: z=list(ex.map(losa,[(i,j) for i in range(35) for j in range(27)],chunksize=8))
    print(len(z),'losas',sum(z)/1e6,'MB max',max(z)/1e3)
