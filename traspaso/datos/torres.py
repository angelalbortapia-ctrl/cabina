# separa las torres (siempre visibles) de las casas (por losa) y acomoda aviones estacionados
import numpy as np,json,pickle,shapely,os,sys
sys.argv=['x']; exec(open('/home/user/vuela/empaca.py').read().split("if __name__")[0])
hay=json.load(open('/home/user/ov/hay.json')); To=[]; tot=0; Bg=[]
dt=np.dtype([('x','<u2'),('y','<u2'),('l','u1'),('w','u1'),('h','u1'),('a','u1')])
for k in hay:
    i,j=map(int,k.split('_')); p=f'{D}e/{k}.bin'; b=open(p,'rb').read(); n=np.frombuffer(b[:16],'<u4'); r=np.frombuffer(b[16:],dt); o=16; q=0; N=[];S=[]
    for t in range(4):
        z=r[q:q+n[t]]; q+=n[t]; m=z['h']>=21; ox,oy=(2*i+t%2)*2560,(2*j+t//2)*2560
        for v in z[m]: To.append((ox+v['x']/65535*2560,oy+v['y']/65535*2560,v['l']**2/160,v['w']**2/160,v['h'],v['a']/255*np.pi))
        g=z[z['l'].astype(float)**2*z['w'].astype(float)**2/25600>1500]
        for v in g: Bg.append((ox+v['x']/65535*2560,oy+v['y']/65535*2560,v['l']**2/160,v['w']**2/160,v['a']/255*np.pi))
        N.append((~m).sum());S.append(z[~m])
    B=np.array(N,'<u4').tobytes()+b''.join(s.tobytes() for s in S); open(p,'wb').write(B); tot+=len(B)
To=np.array(To,'<f4'); To=To[np.argsort(-To[:,4])]; To.tofile(D+'torres.bin'); print('torres',len(To),(To[:,4]>60).sum(),len(To)*24/1e3,'KB; casas',tot/1e6)
A=pickle.load(open('/home/user/ov/aero.pkl','rb')); J=json.load(open('/home/user/ov/aero.json')); G=np.array(Bg); rec=[shapely.affinity.translate(shapely.affinity.rotate(shapely.box(-l/2,-w/2,l/2,w/2),np.degrees(a),origin=(0,0)),x,y) for x,y,l,w,a in Bg]; ar=shapely.STRtree(rec); rng=np.random.default_rng(5)
for k,v in J.items():
    x0,y1,t=v['x0'],v['y1'],v['t']; P=[]
    for x,y in v.pop('gates',[]):
        p=shapely.Point(x,y); q=rec[ar.nearest(p)]; c=shapely.ops.nearest_points(p,q)[1] if hasattr(shapely,'ops') else q.centroid
        d=np.hypot(c.x-x,c.y-y); 
        if d<1: c=q.centroid
        if d<120: P.append([round(x,1),round(y,1),round(float(np.arctan2(c.x-x,c.y-y)),2),1])
    caja=shapely.box(x0,y1-t,x0+t,y1); ap=[g for g,s,c in A if c=='apron' and g.intersects(caja)]
    if len(P)<8:
        for g in ap:
            e=shapely.oriented_envelope(g); c=np.array(e.exterior.coords)[:4]; u=c[1]-c[0]; w=c[2]-c[1]
            if np.hypot(*u)<np.hypot(*w): u,w=w,u
            Lu,Lw=np.hypot(*u),np.hypot(*w); u/=Lu; w/=Lw; o0=c.mean(0)-u*Lu/2-w*Lw/2
            for s in np.arange(25,Lu-20,24):
                for r in np.arange(18,Lw-12,48):
                    p=o0+u*s+w*r
                    if rng.random()<.42 and g.contains(shapely.Point(p).buffer(9)) and len(P)<46: P.append([round(p[0],1),round(p[1],1),round(float(np.arctan2(w[0],w[1])+(np.pi if rng.random()<.2 else 0)+rng.normal()*.03),2),0])
    v['P']=P; print(k,len(P))
open(D+'aero.json','w').write(json.dumps(J,separators=(',',':')))
