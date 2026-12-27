import numpy as np,urllib.request,os,math
from PIL import Image
from concurrent.futures import ThreadPoolExecutor
Z=12; W,E,S,N=-100.55,-97.45,17.95,20.05
fx=lambda lo:(lo+180)/360*2**Z
fy=lambda la:(1-math.asinh(math.tan(math.radians(la)))/math.pi)/2*2**Z
x0,x1=int(fx(W)),int(fx(E)); y0,y1=int(fy(N)),int(fy(S))
def baja(a):
    x,y=a; p=f'dem12/{x}_{y}.png'
    if not os.path.exists(p):
        for _ in range(4):
            try: d=urllib.request.urlopen(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{x}/{y}.png',timeout=40).read(); open(p,'wb').write(d); break
            except Exception as e: er=e
L=[(x,y) for x in range(x0,x1+1) for y in range(y0,y1+1)]; print(len(L))
with ThreadPoolExecutor(24) as ex: list(ex.map(baja,L))
M=np.zeros(((y1-y0+1)*256,(x1-x0+1)*256),np.float32)
for x,y in L:
    a=np.asarray(Image.open(f'dem12/{x}_{y}.png').convert('RGB')).astype(np.float32); M[(y-y0)*256:(y-y0+1)*256,(x-x0)*256:(x-x0+1)*256]=a[...,0]*256+a[...,1]+a[...,2]/256-32768
print(M.shape,M.min(),M.max())
# a rejilla lat/lon de 1/1024 de grado, nodos en (i/1024, j/1024) como la malla de antes
D=1024; w,h=3*D,2*D
lo=-100.5+np.arange(w)/D; la=20-np.arange(h)/D
px=np.array([ (fx(l)-x0)*256-.5 for l in lo]); py=np.array([(fy(l)-y0)*256-.5 for l in la])
# promedio 3x3 alrededor para no perder energía
def bil(px,py):
    ix=np.floor(px).astype(int); iy=np.floor(py).astype(int); tx=(px-ix)[None,:]; ty=(py-iy)[:,None]
    a=M[np.ix_(iy,ix)];b=M[np.ix_(iy,ix+1)];c=M[np.ix_(iy+1,ix)];d=M[np.ix_(iy+1,ix+1)]
    return (a*(1-tx)+b*tx)*(1-ty)+(c*(1-tx)+d*tx)*ty
o=sum(bil(px+u,py+v) for u in(-.9,0,.9) for v in(-.9,0,.9))/9
np.save('datos/fina1024.npy',o)
for n,la_,lo_,e in [('Popo',19.0236,-98.6226,5426),('Izta',19.179,-98.642,5230),('Nevado',19.1017,-99.7675,4680),('Malinche',19.2297,-98.0319,4461),('MEX',19.4358,-99.0703,2230),('Tol',19.337,-99.5658,2580)]:
    i=int((20-la_)*D);j=int((lo_+100.5)*D);print(n,e,o[i-12:i+13,j-12:j+13].max(),o[i,j])
