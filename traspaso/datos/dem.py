import numpy as np,gzip,os,json
from PIL import Image
D='datos/dem/tiles/global/'
def tile(l,x,y,q):
    p=f'{D}{l}/{x}/{y}.bin.gz'
    if not os.path.exists(p): return None
    a=np.frombuffer(gzip.open(p).read(),dtype='<i2').reshape(256,256)
    return np.cumsum(a,axis=1)*q
idx=json.load(open('/dev/stdin')) if False else None
def mosaic(l,xs,ys,q):
    R=[]
    for y in ys:
        R.append(np.hstack([ (lambda t: t if t is not None else np.full((256,256),-9999))(tile(l,x,y,q)) for x in xs]))
    return np.vstack(R)
fine=mosaic(0,range(159,165),range(140,144),2)
print('fina',fine.shape,fine.min(),fine.max())
N=512
def at(lat,lon,m=fine,lon0=-100.5,lat0=20.0,n=512): return m[int((lat0-lat)*n),int((lon-lon0)*n)]
for n,la,lo,e in [('Popo',19.0236,-98.6226,5426),('Izta',19.179,-98.642,5230),('Nevado',19.1017,-99.7675,4680),('Malinche',19.2297,-98.0319,4461),('Ajusco',19.2075,-99.2583,3930),('MEX',19.4358,-99.0703,2230),('Toluca',19.337,-99.5658,2580)]:
    i=int((20-la)*N);j=int((lo+100.5)*N); w=fine[i-6:i+7,j-6:j+7]; print(n,e,w.max(),at(la,lo))
np.save('datos/fina.npy',fine)
