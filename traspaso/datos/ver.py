import numpy as np,sys
from PIL import Image
a=np.load('/home/user/sat/fino.npy',mmap_mode='r'); print(a.shape)
la,lo,w,h,o=float(sys.argv[1]),float(sys.argv[2]),int(sys.argv[3]),int(sys.argv[4]),sys.argv[5]
R=6371008.8;RAD=np.pi/180;KX=R*RAD*np.cos(19.4*RAD);KY=R*RAD
x=int(((lo+99.1)*KX+16*5120)/10); y=int((11*5120-(la-19.4)*KY)/10); print(x,y)
c=np.asarray(a[y-h//2:y+h//2,x-w//2:x+w//2,:3]).astype(np.float32)/1e4; Image.fromarray((np.sqrt(np.clip(c/.5,0,1))*255).astype(np.uint8)).save(o)
