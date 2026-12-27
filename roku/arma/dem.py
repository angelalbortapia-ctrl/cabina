import requests,io,numpy as np,sys
from PIL import Image
from concurrent.futures import ThreadPoolExecutor
def tile(a):
    z,x,y=a
    for i in range(4):
        r=requests.get(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png',timeout=30)
        if r.ok:
            p=np.asarray(Image.open(io.BytesIO(r.content)).convert('RGB')).astype('f4'); return x,y,p[...,0]*256+p[...,1]+p[...,2]/256-32768
    return x,y,np.zeros((256,256),'f4')
def mx(lon,z): return (lon+180)/360*2**z
def my(lat,z): r=np.radians(lat); return (1-np.log(np.tan(r)+1/np.cos(r))/np.pi)/2*2**z
def baja(box,z,sal):
    x0,x1=int(mx(box[0],z)),int(mx(box[2],z)); y0,y1=int(my(box[3],z)),int(my(box[1],z))
    J=[(z,x,y) for x in range(x0,x1+1) for y in range(y0,y1+1)]; M=np.zeros(((y1-y0+1)*256,(x1-x0+1)*256),'f4'); print(z,len(J))
    with ThreadPoolExecutor(16) as ex:
        for x,y,a in ex.map(tile,J): M[(y-y0)*256:(y-y0+1)*256,(x-x0)*256:(x-x0+1)*256]=a
    np.savez(sal,m=M,x0=x0,y0=y0,z=z); print(sal,M.shape,M.max())
if __name__=="__main__": baja((-102.6,17.5,-95.5,21.4),8,'dem8.npz')
if __name__=="__main__": baja((-100.3,18.7,-97.8,20.2),10,'dem10.npz')
