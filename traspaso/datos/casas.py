import sys,json,numpy as np,time; sys.path.insert(0,'/home/user/vuela')
from ov import Rem,B; import pyarrow.parquet as pq,shapely
from concurrent.futures import ThreadPoolExecutor
R=6371008.8;RAD=np.pi/180;LAT0,LON0=19.4,-99.1;KX=R*RAD*np.cos(LAT0*RAD);KY=R*RAD
J=[(k,n,g) for k,n,G in json.load(open('/home/user/ov/b.json')) for g in G]; t0=time.time()
def uno(a):
    k,n,g=a
    for i in range(3):
        try: t=pq.ParquetFile(Rem(k,n)).read_row_group(g,columns=['geometry','height','num_floors','class','bbox']); break
        except Exception as e: er=e; time.sleep(2)
    else: print('ERR',a[2],er,flush=True); return None
    G=shapely.from_wkb(t['geometry'].to_numpy(zero_copy_only=False)); c=shapely.centroid(G); x,y=shapely.get_x(c),shapely.get_y(c)
    m=(x>B[0])&(x<B[2])&(y>B[1])&(y<B[3])
    if not m.any(): return None
    G=G[m]; h=t['height'].to_numpy(zero_copy_only=False).astype(np.float32)[m]; f=t['num_floors'].to_pandas().to_numpy(np.float32)[m] if False else np.array(t['num_floors'].to_pylist(),dtype=object)[m]; f=np.array([np.nan if q is None else q for q in f],np.float32)
    L=shapely.transform(G,lambda p:np.c_[(p[:,0]-LON0)*KX,(p[:,1]-LAT0)*KY]); ar=shapely.area(L)
    E=shapely.oriented_envelope(L) if hasattr(shapely,'oriented_envelope') else shapely.minimum_rotated_rectangle(L)
    ok=(shapely.get_type_id(E)==3)&(ar>12); E=E[ok]; P=shapely.get_coordinates(E).reshape(-1,5,2); a1=P[:,1]-P[:,0]; b1=P[:,2]-P[:,1]; la,lb=np.hypot(*a1.T),np.hypot(*b1.T); s=la<lb; ang=np.where(s,np.arctan2(b1[:,1],b1[:,0]),np.arctan2(a1[:,1],a1[:,0]))%np.pi
    c=P[:,:4].mean(1); return np.c_[c,np.maximum(la,lb),np.minimum(la,lb),ang,h[ok],f[ok],ar[ok]].astype(np.float32)
with ThreadPoolExecutor(6) as ex:
    O=[]
    for i,r in enumerate(ex.map(uno,J)):
        if r is not None: O.append(r)
        if i%40==0: print(i,len(J),int(time.time()-t0),sum(map(len,O)),flush=True)
O=np.vstack(O); np.save('/home/user/ov/casas.npy',O); print('LISTO',O.shape,'alto',np.isfinite(O[:,5]).mean(),'pisos',np.isfinite(O[:,6]).mean())
