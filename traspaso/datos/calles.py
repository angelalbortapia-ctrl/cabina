import sys,json,numpy as np,time,pickle; sys.path.insert(0,'/home/user/vuela')
from ov import Rem,B; import pyarrow.parquet as pq,shapely
from concurrent.futures import ThreadPoolExecutor
R=6371008.8;RAD=np.pi/180;LAT0,LON0=19.4,-99.1;KX=R*RAD*np.cos(LAT0*RAD);KY=R*RAD
loc=lambda G:shapely.transform(G,lambda p:np.c_[(p[:,0]-LON0)*KX,(p[:,1]-LAT0)*KY])
def corre(ix,cols,fil,sal):
    J=[(k,n,g) for k,n,G in json.load(open(ix)) for g in G]
    def uno(a):
        k,n,g=a
        for i in range(3):
            try: t=pq.ParquetFile(Rem(k,n)).read_row_group(g,columns=cols+['geometry']); break
            except Exception as e: er=e; time.sleep(2)
        else: print('ERR',er); return []
        G=shapely.from_wkb(t['geometry'].to_numpy(zero_copy_only=False)); b=shapely.bounds(G); m=(b[:,2]>B[0])&(b[:,0]<B[2])&(b[:,3]>B[1])&(b[:,1]<B[3])
        C=[t[c].to_pylist() for c in cols]; i=np.nonzero(m)[0]; L=loc(G[i]); return [(L[q],*[c[j] for c in C]) for q,j in enumerate(i) if fil(*[c[j] for c in C])]
    with ThreadPoolExecutor(6) as ex: O=[x for r in ex.map(uno,J) for x in r]
    pickle.dump(O,open(sal,'wb')); print(sal,len(O),flush=True)
corre('/home/user/ov/i.json',['subtype','class'],lambda s,c:s=='airport','/home/user/ov/aero.pkl')
corre('/home/user/ov/s.json',['subtype','class'],lambda s,c:s=='road' and c not in('footway','path','steps','cycleway','track','bridleway','pedestrian'),'/home/user/ov/calles.pkl')
