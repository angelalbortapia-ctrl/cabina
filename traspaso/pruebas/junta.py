# junta.py cols salida a.png b.png ... : hoja de capturas
import sys
from PIL import Image
c=int(sys.argv[1]);L=[Image.open(f).convert('RGB') for f in sys.argv[3:]];w=max(i.width for i in L);h=max(i.height for i in L);o=Image.new('RGB',(w*c,h*-(-len(L)//c)))
for k,i in enumerate(L):o.paste(i,(k%c*w,k//c*h))
if o.width>1500:o=o.resize((1500,o.height*1500//o.width))
o.save(sys.argv[2])
