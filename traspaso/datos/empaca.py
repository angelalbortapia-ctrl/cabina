import numpy as np,os,sys,pickle,json,shapely
from PIL import Image,ImageDraw
from scipy.ndimage import distance_transform_edt,gaussian_filter,zoom
from scipy.spatial import cKDTree
from concurrent.futures import ProcessPoolExecutor
D='/home/claude/angelalbortapia-ctrl/cabina/vuela/datos/'; KX=6371008.8*np.pi/180*np.cos(19.4*np.pi/180);KY=6371008.8*np.pi/180
loc=lambda la,lo:((lo+99.1)*KX,(la-19.4)*KY); T=5120; I0,J0,NI,NJ=-16,-16,35,27
AP={'MMMX':(19.4361,-99.0719),'MMTO':(19.3370,-99.5660),'MMCB':(18.8348,-99.2613),'MMPB':(19.1581,-98.3714),'MMSM':(19.7418,-99.0069)}
def casas():
    O=np.load('/home/user/ov/casas.npy'); x,y,L,W,an,h,f,ar=O.T; k=np.where(np.isfinite(h),h,f*3.2); ok=np.isfinite(k)
    cd=(x>loc(0,-99.32)[0])&(x<loc(0,-98.93)[0])&(y>loc(19.25,0)[1])&(y<loc(19.60,0)[1]); c=np.zeros(len(x),bool)
    for la,lo in AP.values(): e,n=loc(la,lo); c|=np.hypot(x-e,y-n)<9000
    m=(((cd|c)&(ar>52))|(ar>260)|(np.nan_to_num(k)>14))&(x>=I0*T)&(x<(I0+NI)*T)&(y>=J0*T)&(y<(J0+NJ)*T); print('van',m.sum())
    t=cKDTree(np.c_[x[ok],y[ok]]); kk=np.clip(k[ok],3,60); d,i=t.query(np.c_[x[m],y[m]],k=8,distance_upper_bound=350); g=np.isfinite(d); w=np.where(g,1/(d+25),0); ve=np.where(g.any(1),(w*np.append(kk,0)[np.minimum(i,len(kk)-1)]*g).sum(1)/np.maximum(w.sum(1),1e-9),0)
    r=np.random.default_rng(3).random(m.sum()); a=ar[m]; nk=g.sum(1); base=np.where(a<150,3.0+2.7*np.floor(r**2*2.6),np.where(a<800,4+r*r*9,6.5+r*4)); zona=np.clip((ve-11)/16,0,1)*np.clip((nk-3)/4,0,1)*(a<1600)*(a>70); H=base*(1-zona)+ve*zona*(.35+.75*r); H=np.where(ok[m],np.nan_to_num(k[m]),H); H=np.clip(H,2.8,255); print('altura media',H.mean(),np.percentile(H,[50,90,99]))
    X,Y,LL,WW,A=x[m],y[m],L[m],W[m],an[m]; fil=np.clip(a/np.maximum(LL*WW,1),.45,1)**.5; LL=LL*fil;WW=WW*fil
    im=H*2.2+np.sqrt(a); qi=np.floor(X/2560).astype(int); qj=np.floor(Y/2560).astype(int); os.makedirs(D+'e',exist_ok=True); o=np.lexsort((-im,qj,qi)); qi,qj=qi[o],qj[o]
    X,Y,LL,WW,A,H=[v[o] for v in (X,Y,LL,WW,A,H)]; rec=np.zeros(len(X),[('x','<u2'),('y','<u2'),('l','u1'),('w','u1'),('h','u1'),('a','u1')])
    rec['x']=np.clip((X/2560-qi)*65535,0,65535); rec['y']=np.clip((Y/2560-qj)*65535,0,65535); e8=lambda v:np.clip(np.round(np.sqrt(v*160)),1,255); rec['l']=e8(LL);rec['w']=e8(WW);rec['h']=np.clip(np.round(H),1,255);rec['a']=np.round(A/np.pi*255).astype(int)%255
    cl=(qi+40).astype(np.int64)*1000+(qj+40); u,s,n=np.unique(cl,return_index=True,return_counts=True); M={int(c):(a,b) for c,a,b in zip(u,s,n)}; tot=0; hay=[]
    for i in range(I0,I0+NI):
        for j in range(J0,J0+NJ):
            q=[M.get((2*i+a+40)*1000+2*j+b+40) for b in(0,1) for a in(0,1)]
            if not any(q): continue
            cab=np.array([z[1] if z else 0 for z in q],'<u4').tobytes(); B=cab+b''.join(rec[z[0]:z[0]+z[1]].tobytes() for z in q if z); open(f'{D}e/{i}_{j}.bin','wb').write(B); tot+=len(B); hay.append(f'{i}_{j}')
    json.dump(hay,open('/home/user/ov/hay.json','w')); print('casas',len(rec),tot/1e6,'MB',len(hay),'archivos, máx',n.max())
    dens=np.histogram2d(y,x,bins=[1366,2048],range=[[loc(18,0)[1],loc(20,0)[1]],[loc(0,-100.5)[0],loc(0,-97.5)[0]]],weights=ar)[0][::-1]/(146.3*153.7/1.0); np.save('/home/user/ov/dens.npy',dens)
LZ={'residential':(1,.42),'living_street':(1,.35),'service':(1,.22),'unclassified':(1,.35),'unknown':(1,.25),'tertiary':(1.6,.62),'secondary':(2,.8),'primary':(2.6,1),'trunk':(3,1),'motorway':(3.2,1)}
def _noche(a):
    i,j,L=a; S=2; im=Image.new('L',(512*S,512*S),0); d=ImageDraw.Draw(im); L.sort(key=lambda q:LZ[q[1]][1])
    for p,c in L:
        w,b=LZ[c]; q=[((x-i*T)/10*S,((j+1)*T-y)/10*S) for x,y in p]; d.line(q,fill=int(b*255),width=max(1,round(w*S*.8)))
    im=im.resize((512,512),Image.BOX); p=f'{D}n/{i}_{j}.webp'; im.save(p,quality=52,method=6); return os.path.getsize(p)
def noche():
    os.makedirs(D+'n',exist_ok=True); C=pickle.load(open('/home/user/ov/calles.pkl','rb')); G={}
    for g,s,c in C:
        if c not in LZ: c='unknown'
        for l in (g.geoms if g.geom_type.startswith('Multi') else [g]):
            p=np.asarray(l.coords); x0,y0=p.min(0)-20;x1,y1=p.max(0)+20
            for i in range(int(x0//T),int(x1//T)+1):
                for j in range(int(y0//T),int(y1//T)+1):
                    if I0<=i<I0+NI and J0<=j<J0+NJ: G.setdefault((i,j),[]).append((p,c))
    with ProcessPoolExecutor(4) as ex: z=list(ex.map(_noche,[(i,j,L) for (i,j),L in G.items()],chunksize=4))
    print('noche',len(z),sum(z)/1e6); return sorted(f'{i}_{j}' for i,j in G)
def aero():
    A=pickle.load(open('/home/user/ov/aero.pkl','rb')); N=2048; m=3.0; J={}
    for k,(la,lo) in AP.items():
        e,n=loc(la,lo); x0,y1=e-N*m/2,n+N*m/2; S=2; mk=lambda:Image.new('L',(N*S,N*S),0); P,C,Z=mk(),mk(),mk(); caja=shapely.box(x0,y1-N*m,x0+N*m,y1); f=lambda g:[((x-x0)/m*S,(y1-y)/m*S) for x,y in g.coords]; gt=[]
        for g,s,c in A:
            if not g.intersects(caja): continue
            if g.geom_type=='Polygon':
                if c=='apron': ImageDraw.Draw(P).polygon(f(g.exterior),fill=255)
                elif 'airport' in c: ImageDraw.Draw(Z).polygon(f(g.exterior),fill=255)
            elif g.geom_type=='LineString' and c in('taxiway','runway','stopway'):
                w=23 if c=='taxiway' and k!='MMCB' else 15 if c=='taxiway' else 45; ImageDraw.Draw(P).line(f(g),fill=255,width=int(w/m*S),joint='curve'); 
                for q in f(g): r=w/m*S/2; ImageDraw.Draw(P).ellipse((q[0]-r,q[1]-r,q[0]+r,q[1]+r),fill=255)
                if c=='taxiway': ImageDraw.Draw(C).line(f(g),fill=255,width=1)
            elif c=='airport_gate': gt.append([round(g.x,1),round(g.y,1)])
        p=np.asarray(P)>0; sd=(distance_transform_edt(p)-distance_transform_edt(~p))*m/S; ce=distance_transform_edt(np.asarray(C)==0)*m/S; z=np.asarray(Z)>0
        red=lambda v:v.reshape(N,2,N,2).mean((1,3)); R=np.clip(red(sd)*8+128,0,255); Gc=np.clip(red(ce)*12,0,255); Bz=gaussian_filter(red(z.astype(np.float32)),2)*255
        im=Image.fromarray(np.dstack([R,Gc,Bz]).astype(np.uint8)); q=f'{D}aero/{k}.webp'; os.makedirs(D+'aero',exist_ok=True); im.save(q,lossless=True,quality=100,method=6); J[k]={'x0':round(x0,1),'y1':round(y1,1),'t':N*m,'gates':gt}; print(k,os.path.getsize(q)//1000,'KB',len(gt),z.mean())
    return J
def bases():
    a=np.load('/home/user/sat/base.npy'); b=(a[...,0]==0)|(np.asarray(a[...,4])==0)
    ix=distance_transform_edt(b,return_distances=False,return_indices=True); a=a[tuple(ix)]; x=a[...,:3].astype(np.float32)/1e4; l=(x@np.array([.3,.5,.2],np.float32))[...,None]; x=np.clip(l+(x-l)*1.18,0,None); s=np.sqrt(np.clip(x/.5,0,1)); g=gaussian_filter(s,(1,1,0)); s=np.clip(s+(s-g)*.4,0,1); Image.fromarray((s*255+.5).astype(np.uint8)).save(D+'suelo.webp',quality=74,method=6)
    nd=(a[...,3].astype(np.float32)-a[...,0])/(a[...,3]+a[...,0]+1.); ag=(a[...,4]==6).astype(np.float32); de=np.clip(np.load('/home/user/ov/dens.npy')/.38,0,1); de=gaussian_filter(de,.7); h,w=1366,2048
    r=lambda v:np.asarray(Image.fromarray(v.astype(np.float32)).resize((w,h),Image.BOX)); Image.fromarray((np.dstack([de,np.clip(r(nd)/.9,0,1),r(ag)])*255).astype(np.uint8)).save(D+'capas.webp',quality=82,method=6)
    f=np.load('/home/user/vuela/datos/fina1024.npy'); m=f<250; ix=distance_transform_edt(m,return_distances=False,return_indices=True); f=f[tuple(ix)]; v=np.round(f/1.0).astype(int); im=np.zeros(f.shape+(3,),np.uint8); im[...,0]=v>>8; im[...,1]=v&255; Image.fromarray(im).save(D+'relieve.webp',lossless=True,quality=100,method=6)
    # lo lejano se pinta con el promedio de la foto para que no se note el cambio
    L=np.asarray(Image.open(D+'lejos.jpg').convert('RGB')).astype(np.float32)/255; H,W=L.shape[:2]; y0,y1=int((26-20)/16*H),int((26-18)/16*H); x0,x1=int(7.5/20*W),int(10.5/20*W); o=L[y0:y1,x0:x1].reshape(-1,3); q=np.asarray(Image.fromarray((s*255).astype(np.uint8)).resize((x1-x0,y1-y0),Image.BOX)).reshape(-1,3)/255.; M=(L-o.mean(0))/o.std(0)*q.std(0)*.9+q.mean(0); mar=np.abs(L-np.array([58,84,92])/255).max(2)<.05; M[mar]=np.array([.10,.17,.22]); Image.fromarray((np.clip(M,0,1)*255).astype(np.uint8)).save(D+'lejos.webp',quality=80)
    for n in('suelo','capas','relieve','lejos'): print(n,os.path.getsize(D+n+'.webp')//1000,'KB')
if __name__=='__main__':
    q=sys.argv[1:]
    if 'casas' in q: casas()
    if 'bases' in q: bases()
    if 'noche' in q: json.dump(noche(),open('/home/user/ov/hayn.json','w'))
    if 'aero' in q: json.dump(aero(),open('/home/user/ov/aero.json','w'))
