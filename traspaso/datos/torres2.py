# vuelve a medir las torres: el largo y el ancho se habían guardado con desborde de un byte (l*l en uint8)
import numpy as np
from scipy.spatial import cKDTree
D='/home/claude/cabina/vuela/datos/'; T=np.fromfile(D+'torres.bin','<f4').reshape(-1,6); O=np.load('/home/user/ov/casas.npy'); O=O[O[:,7]>12]
k=cKDTree(O[:,:2]); d,i=k.query(T[:,:2],k=6); ang=np.abs(((O[i,4]-T[:,5:6])+np.pi/2)%np.pi-np.pi/2); a=O[i,7]; fil=np.clip(a/np.maximum(O[i,2]*O[i,3],1),.45,1)**.5
L=O[i,2]*fil; W=O[i,3]*fil; r=lambda v:(np.round(np.sqrt(v*160)).astype(int)**2%256)/160  # con el desborde debe dar lo guardado
er=np.abs(r(L)-T[:,2:3])+np.abs(r(W)-T[:,3:4]); er=np.where(np.sqrt(L*160)>255,.0,er); c=d*2+ang*3+np.minimum(er,2)*2; j=c.argmin(1); q=np.arange(len(T)); print('distancia',np.percentile(d[q,j],[50,95,99,100]),'coincide',(er[q,j]<.02).mean())
N=T.copy(); N[:,2]=np.minimum(L[q,j],255**2/160); N[:,3]=np.minimum(W[q,j],255**2/160); ok=(d[q,j]<3); print('ok',ok.mean())
# las de verdad altas: nada de agujas ni de naves de 100 m inventadas
f=N[:,4]/np.maximum(N[:,3],1); print('esbeltez',np.percentile(f,[5,50,95,99]),'anchos',np.percentile(N[:,3],[5,50,95])); m=ok&(N[:,3]>4)
import sys; sys.path.insert(0,'/home/user/vuela'); N=N[m]; N.tofile('/tmp/torres.bin'); print(len(T),len(N)); print(N[:14].round(1))
