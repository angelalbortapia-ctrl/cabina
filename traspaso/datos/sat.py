import os,numpy as np,sys,time
os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR',CPL_VSIL_CURL_ALLOWED_EXTENSIONS='.tif',GDAL_HTTP_MAX_RETRY='5',GDAL_HTTP_RETRY_DELAY='1',VSI_CACHE='TRUE',GDAL_CACHEMAX='1500',GDAL_HTTP_MULTIPLEX='YES',CURL_CA_BUNDLE='/root/.ccr/ca-bundle.crt',GDAL_HTTP_PROXY=os.environ['HTTPS_PROXY'],AWS_NO_SIGN_REQUEST='YES')
import rasterio
from rasterio.vrt import WarpedVRT
from rasterio.windows import Window
from rasterio.enums import Resampling
from affine import Affine
from concurrent.futures import ThreadPoolExecutor
R=6371008.8;RAD=np.pi/180;LAT0,LON0=19.4,-99.1;KX=R*RAD*np.cos(LAT0*RAD);KY=R*RAD
S='https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/14/Q/'
def ruta(t,n,b): d=n.split('_')[2]; return f'/vsicurl/{S}{t}/{d[:4]}/{int(d[4:6])}/{n}/{b}.tif'
def lee(t,n,b,tr,W,H,win,rs):
    for k in range(4):
        try:
            with rasterio.open(ruta(t,n,b)) as s, WarpedVRT(s,crs='EPSG:4326',transform=tr,width=W,height=H,resampling=rs,nodata=0,src_nodata=0) as v: return v.read(1,window=win)
        except Exception as e: err=e; time.sleep(1+k)
    print('FALLO',t,n,b,err,flush=True); return np.zeros((int(win.height),int(win.width)),np.uint16)
def mosaico(esc,tr,W,H,paso,sal,bandas=('B04','B03','B02'),caja=None):
    """esc: lista por prioridad de (tile,escena). Toma el primer pixel válido y sin nube (SCL)."""
    res=np.lib.format.open_memmap(sal,mode='w+',dtype=np.uint16,shape=(H,W,len(bandas)+1))
    from rasterio.warp import transform_bounds
    bb={}
    for t,n in esc:
        with rasterio.open(ruta(t,n,'B04')) as s: bb[t,n]=transform_bounds(s.crs,'EPSG:4326',*s.bounds)
    def bloque(a):
        x,y=a; w,h=min(paso,W-x),min(paso,H-y); win=Window(x,y,w,h)
        l,t=tr*(x,y); r,b=tr*(x+w,y+h); falta=np.ones((h,w),bool); o=np.zeros((h,w,len(bandas)+1),np.uint16)
        for ti,n in esc:
            q=bb[ti,n]
            if q[0]>r or q[2]<l or q[1]>t or q[3]<b or not falta.any(): continue
            scl=lee(ti,n,'SCL',tr,W,H,win,Resampling.nearest)
            if not (scl>0).any(): continue
            malo=(scl==0)|np.isin(scl,(3,8,9,10))&False; nube=np.isin(scl,(8,9))
            if nube.any():
                from scipy.ndimage import binary_dilation; nube=binary_dilation(nube,iterations=max(1,int(120/abs(tr.e*KY))))
            ok=falta&(scl>0)&~nube
            if ok.mean()<1e-4: continue
            B=[lee(ti,n,k,tr,W,H,win,Resampling.average if abs(tr.e*KY)>15 else Resampling.cubic) for k in bandas]
            ok&=B[0]>0
            for k,z in enumerate(B): o[...,k][ok]=z[ok]
            o[...,-1][ok]=scl[ok]; falta&=~ok
        res[y:y+h,x:x+w]=o; return falta.mean()
    J=[(x,y) for y in range(0,H,paso) for x in range(0,W,paso)]; t0=time.time(); f=[]
    with ThreadPoolExecutor(10) as ex:
        for i,z in enumerate(ex.map(bloque,J)):
            f.append(z)
            if i%10==0: print(i,len(J),int(time.time()-t0),'s falta',round(float(np.mean(f)),4),flush=True)
    res.flush(); print('LISTO',sal,flush=True)
D6=[('MG','S2C_14QMG_20261206_0_L2A'),('NG','S2C_14QNG_20261206_0_L2A'),('MF','S2C_14QMF_20261206_0_L2A'),('NF','S2C_14QNF_20261206_0_L2A'),('MH','S2C_14QMH_20261206_1_L2A'),('NH','S2C_14QNH_20261206_1_L2A'),('MH','S2C_14QMH_20261206_0_L2A'),('NH','S2C_14QNH_20261206_0_L2A')]
D1=[(t,f'S2B_14Q{t}_20261201_0_L2A') for t in ('MG','NG','MF','NF','MH','NH')]
F9=[(t,f'S2C_14Q{t}_20260209_0_L2A') for t in ('MG','NG','MF','NF','MH','NH')]
O=[('LG','S2C_14QLG_20261206_0_L2A'),('LG','S2C_14QLG_20261209_0_L2A'),('LF','S2C_14QLF_20261206_0_L2A'),('LF','S2A_14QLF_20251116_1_L2A'),('LH','S2C_14QLH_20261209_0_L2A'),('PG','S2C_14QPG_20261206_0_L2A'),('PG','S2C_14QPG_20261203_0_L2A'),('PF','S2C_14QPF_20261206_0_L2A'),('PF','S2A_14QPF_20261205_0_L2A'),('PH','S2C_14QPH_20261206_1_L2A')]
if __name__=='__main__':
    if sys.argv[1]=='base':
        W,H=4096,2731; tr=Affine(3/W,0,-100.5,0,-2/H,20); mosaico(D6+O+D1+F9,tr,W,H,512,'/home/user/sat/base.npy',('B04','B03','B02','B08'))
    else:
        I0,J0,NI,NJ=-16,-16,35,27; W,H=NI*512,NJ*512; tr=Affine(10/KX,0,LON0+I0*5120/KX,0,-10/KY,LAT0+(J0+NJ)*5120/KY); mosaico(D6+D1+F9,tr,W,H,1024,'/home/user/sat/fino.npy')
