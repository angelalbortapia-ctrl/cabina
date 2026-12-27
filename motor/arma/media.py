# losas de 30 m por punto (15.36 km) hechas con las de 10 m
from PIL import Image; import os; from concurrent.futures import ThreadPoolExecutor
D='/home/claude/cabina/vuela/datos/'; os.makedirs(D+'m',exist_ok=True)
base=Image.open(D+'suelo.webp').convert('RGB'); KX=6371008.8*3.141592653589793/180*0.9432227; KY=6371008.8*3.141592653589793/180
import math; KX=KY*math.cos(math.radians(19.4))
def una(a):
    i,j=a; im=Image.new('RGB',(1536,1536)); n=0
    x0=(i*15360/KX-99.1+100.5)/3*base.width; x1=((i+1)*15360/KX-99.1+100.5)/3*base.width; y0=(20-19.4-(j+1)*15360/KY)/2*base.height; y1=(20-19.4-j*15360/KY)/2*base.height
    im.paste(base.transform((1536,1536),Image.EXTENT,(x0,y0,x1,y1),Image.BICUBIC))
    for a in range(3):
        for b in range(3):
            p=f'{D}s/{i*3+a}_{j*3+b}.webp'
            if os.path.exists(p): im.paste(Image.open(p).convert('RGB'),(a*512,(2-b)*512)); n+=1
    if n: im.resize((512,512),Image.LANCZOS).save(f'{D}m/{i}_{j}.webp',quality=82,method=5)
    return n
with ThreadPoolExecutor(6) as ex: r=list(ex.map(una,[(i,j) for i in range(-6,7) for j in range(-6,4)]))
print(sum(1 for x in r if x)); os.system('du -sh '+D+'m')
