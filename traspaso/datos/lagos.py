import numpy as np
def planos(f,th,minimo):
    p=np.pad(f,1,mode='edge');v=np.stack([p[1+dy:p.shape[0]-1+dy,1+dx:p.shape[1]-1+dx] for dy in(-1,0,1) for dx in(-1,0,1)]);r=v.max(0)-v.min(0)
    m=r<=th;q=np.pad(m,1);m=np.stack([q[1+dy:q.shape[0]-1+dy,1+dx:q.shape[1]-1+dx] for dy in(-1,0,1) for dx in(-1,0,1)]).any(0)
    l=np.zeros(f.shape,int);out=[];H,W=f.shape
    for y0,x0 in zip(*np.nonzero(m)):
        if l[y0,x0]:continue
        i=len(out)+1;st=[(y0,x0)];l[y0,x0]=i;pt=[]
        while st:
            y,x=st.pop();pt.append((y,x))
            for a,b in((y+1,x),(y-1,x),(y,x+1),(y,x-1)):
                if 0<=a<H and 0<=b<W and m[a,b] and not l[a,b] and abs(int(f[a,b])-int(f[y,x]))<=th:l[a,b]=i;st.append((a,b))
        out.append(pt)
    return [p for p in out if len(p)>=minimo]
if __name__=='__main__':
    f=np.load('datos/fina.npy');print(f.shape,f.dtype)
    for th in(0,1):
        k=sorted(planos(f,th,14),key=len,reverse=True);print(th,len(k))
        for p in k[:45]:
            a=np.array(p).mean(0);print(len(p),round(20-a[0]/512,3),round(a[1]/512-100.5,3),int(f[p[0]]),end=' | ')
        print()
