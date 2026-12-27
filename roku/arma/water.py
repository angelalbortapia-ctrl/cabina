import json,pickle,time,numpy as np,shapely
from ov import Rem,B
import pyarrow.parquet as pq
from concurrent.futures import ThreadPoolExecutor
J=[(k,n,g) for k,n,G in json.load(open('agua.json')) for g in G]; print(len(J))
def uno(a):
    k,n,g=a; t=pq.ParquetFile(Rem(k,n)).read_row_group(g,columns=['subtype','geometry']); G=shapely.from_wkb(t['geometry'].to_numpy(zero_copy_only=False)); b=shapely.bounds(G)
    m=(b[:,2]>B[0])&(b[:,0]<B[2])&(b[:,3]>B[1])&(b[:,1]<B[3])&(shapely.get_dimensions(G)==2)&(shapely.area(G)>6e-6); return list(G[m])
with ThreadPoolExecutor(8) as ex: O=[x for r in ex.map(uno,J) for x in r]
P=[]
for g in O:
    for p in shapely.get_parts(g): P.append(shapely.get_coordinates(shapely.get_exterior_ring(p)))
pickle.dump(P,open('agua.pkl','wb')); print('agua',len(P))
