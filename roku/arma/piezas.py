# Piezas gráficas de la tele: tarjetas (9 cortes), barrido, anillos, fichas del tablero, icono y portada.
import numpy as np, os, sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter
A=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../app/images/'); FT=os.path.join(A,'../fonts/')
def nueve(nom,r,relleno,borde=1.6,s=8):
    n=2*r+8; im=Image.new('L',(n*s,n*s)); d=ImageDraw.Draw(im)
    d.rounded_rectangle((0,0,n*s-1,n*s-1),r*s,fill=255)
    if not relleno: d.rounded_rectangle((borde*s,borde*s,(n-borde)*s-1,(n-borde)*s-1),(r-borde)*s,fill=0)
    a=im.resize((n,n),Image.LANCZOS); o=Image.new('RGBA',(n+2,n+2),(0,0,0,0)); w=Image.new('RGBA',(n,n),(255,255,255,255)); w.putalpha(a); o.paste(w,(1,1))
    for k in range(r+2,n-r): 
        for p in((k,0),(0,k),(k,n+1),(n+1,k)): o.putpixel(p,(0,0,0,255))
    o.save(A+nom+'.9.png')
nueve('tarjeta',14,True); nueve('marco',14,False); nueve('pastilla',8,True)
# halo de cada silueta
for f in sorted(os.listdir(A)):
    if f.startswith('av_') and f.endswith('.png') and '_g' not in f and '_h' not in f:
        a=Image.open(A+f).getchannel('A'); b=a.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(1.2)); o=Image.new('RGBA',a.size,(255,255,255,0)); o.putalpha(b); o.save(A+f[:-4]+'_h.png',optimize=True)
# barrido: cola que se desvanece detrás de la línea
n=1080; y,x=np.mgrid[0:n,0:n]-(n-1)/2; r=np.hypot(x,y); th=(np.degrees(np.arctan2(x,-y))+360)%360
cola=np.clip(1-((360-th)%360)/70,0,1)**2; al=cola*58*(r<520); linea=np.exp(-(np.minimum((360-th)%360,th)*np.pi/180*r/1.3)**2)*(y<0)*(r<520)*120
al=np.clip(al+linea,0,255)*np.clip((520-r)/2,0,1); im=np.zeros((n,n,4),'u1'); im[...,:3]=255; im[...,3]=al; Image.fromarray(im).resize((540,540),Image.LANCZOS).save(A+'barrido.png',optimize=True)
an=np.zeros((n,n)); 
for q in(500/3,1000/3,500): an=np.maximum(an,np.clip(1.5-np.abs(r-q),0,1)*90)
im[...,3]=an; Image.fromarray(im).save(A+'anillos.png',optimize=True)
# mira del avión escogido, punto de «tu zona», punto suave
def dib(nom,n,f,s=4):
    im=Image.new('L',(n*s,n*s)); f(ImageDraw.Draw(im),n*s,s); a=im.resize((n,n),Image.LANCZOS); o=Image.new('RGBA',(n,n),(255,255,255,0)); o.putalpha(a); o.save(A+nom+'.png',optimize=True)
def mira(d,n,s):
    m=6*s;w=4*s;L=24*s
    for cx,sx in((m,1),(n-m,-1)):
        for cy,sy in((m,1),(n-m,-1)): d.line([(cx+sx*L,cy),(cx,cy),(cx,cy+sy*L)],fill=255,width=w,joint='curve')
dib('mira',104,mira)
dib('zona',56,lambda d,n,s:(d.ellipse((2*s,2*s,n-2*s,n-2*s),outline=255,width=4*s),d.ellipse((n/2-8*s,n/2-8*s,n/2+8*s,n/2+8*s),fill=255)))
dib('punto',24,lambda d,n,s:d.ellipse((s,s,n-s,n-s),fill=255))
def cruz(d,n,s):
    c=n/2
    for a,b in((0,c-26*s),(c+26*s,n)): d.line([(a,c),(b,c)],fill=255,width=4*s); d.line([(c,a),(c,b)],fill=255,width=4*s)
    d.ellipse((c-26*s,c-26*s,c+26*s,c+26*s),outline=255,width=4*s); d.ellipse((c-4*s,c-4*s,c+4*s,c+4*s),fill=255)
dib('cruz',160,cruz)
# flecha de «mira hacia allá»
dib('flecha',96,lambda d,n,s:d.polygon([(n/2,8*s),(n-22*s,n-14*s),(n/2,n-30*s),(22*s,n-14*s)],fill=255))
# fichas del tablero: 52 columnas de 33 px, con la junta a media altura
W,H=33*52,64; im=Image.new('L',(W*4,H*4)); d=ImageDraw.Draw(im)
for k in range(52): d.rounded_rectangle((k*132+5,4,k*132+126,H*4-5),16,fill=255)
o=Image.new('RGBA',(W,H),(255,255,255,0)); o.putalpha(im.resize((W,H),Image.LANCZOS)); o.save(A+'fichas.png',optimize=True)
# escala de altitud de Cabina, de 0 a 41,000 ft
for k,E in {'noche':[(0,240,166,64),(6000,238,122,69),(14000,226,104,127),(22000,184,132,230),(31000,127,160,242),(41000,194,210,247)],'dia':[(0,232,147,12),(6000,224,99,29),(14000,201,58,92),(22000,142,63,184),(31000,58,91,214),(41000,20,38,90)]}.items():
    q=np.linspace(0,41000,220); a=np.stack([np.interp(q,[e[0] for e in E],[e[i] for e in E]) for i in(1,2,3)],-1).astype('u1'); Image.fromarray(np.repeat(a[None],24,0)).save(A+f'escala_{k}.png')
# icono y portada
f6=lambda s:ImageFont.truetype(FT+'Inter-600.ttf',s); f4=lambda s:ImageFont.truetype(FT+'Inter-400.ttf',s)
def portada(w,h,nom,icono=False):
    b=Image.open(A+'mapa_fondo_noche.jpg').resize((1920,1080),Image.LANCZOS); k=max(w/1920,h/1080)*(1.9 if icono else 1.0); b=b.resize((int(1920*k),int(1080*k)),Image.LANCZOS)
    cx,cy=int(1000*k),int(600*k); x0=min(max(0,cx-w//2),b.width-w); y0=min(max(0,cy-h//2),b.height-h); b=b.crop((x0,y0,x0+w,y0+h)).convert('RGBA')
    b.alpha_composite(Image.new('RGBA',(w,h),(14,18,23,120 if icono else 165)))
    s=Image.open(A+'av_jet_g.png').rotate(-38,resample=Image.BICUBIC); t=int(h*(.62 if icono else .30)); s=s.resize((t,t),Image.LANCZOS); c=Image.new('RGBA',s.size,(240,166,64,255)); c.putalpha(s.getchannel('A'))
    if icono:
        b.alpha_composite(c,((w-t)//2,int(h*.04))); ImageDraw.Draw(b).text((w/2,h*.83),'Cabina',font=f6(int(h*.19)),fill=(230,237,243),anchor='mm')
    else:
        b.alpha_composite(c,((w-t)//2,int(h*.24))); d=ImageDraw.Draw(b); d.text((w/2,h*.63),'Cabina',font=f6(int(h*.10)),fill=(230,237,243),anchor='mm'); d.text((w/2,h*.71),'Buscando aviones sobre el Valle de México',font=f4(int(h*.032)),fill=(169,180,192),anchor='mm')
    b.convert('RGB').save(A+nom,quality=88) if nom.endswith('jpg') else b.convert('RGB').save(A+nom,optimize=True)
portada(540,405,'icono_fhd.jpg',True); portada(290,218,'icono_hd.jpg',True)
portada(1920,1080,'portada_fhd.jpg'); portada(1280,720,'portada_hd.jpg'); portada(720,480,'portada_sd.jpg')
print(sum(os.path.getsize(A+f) for f in os.listdir(A))//1024,'KB en imágenes')
