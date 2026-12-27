import json,sys,pickle,time,numpy as np,shapely
from ov import Rem,B
import pyarrow.parquet as pq
from concurrent.futures import ThreadPoolExecutor
ix,sal=sys.argv[1:3]
J=[(k,n,g) for k,n,G in json.load(open(ix)) for g in G]; print(len(J),'grupos',flush=True)
K={'motorway','trunk','primary','secondary','tertiary','residential','unclassified','living_street'}
def uno(a):
    k,n,g=a
    for i in range(3):
        try: t=pq.ParquetFile(Rem(k,n)).read_row_group(g,columns=['subtype','class','geometry']); break
        except Exception as e: er=e; time.sleep(2)
    else: print('ERR',er,flush=True); return []
    c=t['class'].to_pylist(); s=t['subtype'].to_pylist()
    i=[q for q in range(len(c)) if s[q]=='road' and c[q] in K]
    G=shapely.from_wkb(t['geometry'].take(i).to_numpy(zero_copy_only=False)); b=shapely.bounds(G); m=(b[:,2]>B[0])&(b[:,0]<B[2])&(b[:,3]>B[1])&(b[:,1]<B[3])
    return [(c[i[q]],shapely.get_coordinates(G[q]).astype('f4')) for q in np.nonzero(m)[0]]
t0=time.time();O=[]
with ThreadPoolExecutor(8) as ex:
    for j,r in enumerate(ex.map(uno,J)):
        O+=r
        if j%5==0: print(j,len(O),int(time.time()-t0),flush=True)
pickle.dump(O,open(sal,'wb')); print('listo',len(O))
