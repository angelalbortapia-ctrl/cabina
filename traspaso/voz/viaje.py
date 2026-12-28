# viaje.py /tmp/viaje.json : graba lo que falta con las mismas voces y lo deja en voz2/viaje.bin (tercer dato = 1 en voz.json), sin tocar los archivos de siempre
import json,sys,os,numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from graba import sup,di,dice,limpia,adpcm,O
L=json.load(open(sys.argv[1])); t=sup(); V={'ins':(5,1.12,24000,0),'torre':(7,1.2,16000,.8),'centro':(6,1.2,16000,.8),'piloto':(9,1.22,16000,.8)}
I=json.load(open(O+'voz.json')); f=O+'viaje.bin'; b=bytearray(open(f,'rb').read() if os.path.exists(f) else b'')
for v in L:
    sid,vel,sal,g=V[v]
    for q in L[v]: a,sr=di(t,dice(q),sid,vel); d=adpcm(limpia(a,sr,sal),g); I[v][q]=[len(b),len(d),1]; b+=d
    print(v,len(L[v]),len(b)//1024,'KB',flush=True)
open(f,'wb').write(b); json.dump(I,open(O+'voz.json','w'),ensure_ascii=False,separators=(',',':'))
