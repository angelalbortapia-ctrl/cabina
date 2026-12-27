# avion.py : los avisos hablados del avión, en inglés como los de verdad. Kokoro 82M v1.0 (Apache 2.0) con sherpa-onnx. Agrega la voz «avion» a voz.json
import json,sys,os,numpy as np,sherpa_onnx as so
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from graba import adpcm,limpia,O,M
d=M+'kokoro-multi-lang-v1_0/'; t=so.OfflineTts(so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(kokoro=so.OfflineTtsKokoroModelConfig(model=d+'model.onnx',voices=d+'voices.bin',tokens=d+'tokens.txt',data_dir=d+'espeak-ng-data',lexicon=d+'lexicon-us-en.txt'),num_threads=2)))
L={'500':'Five hundred.','sink':'Sink rate!','pull':'Pull up!','terr':'Terrain, terrain!','low':'Too low, terrain!','gear':'Too low, gear!','flaps':'Too low, flaps!','dont':"Don't sink!",'min':'Minimums, minimums.','traf':'Traffic, traffic!','bank':'Bank angle!','air':'Airspeed, airspeed!','over':'Overspeed!'}
I=json.load(open(O+'voz.json')); b=bytearray(); I['avion']={}
for k,q in L.items(): a=t.generate(q,sid=int(os.environ.get('SID',3)),speed=1.05); y=limpia(np.array(a.samples,'f4'),a.sample_rate,24000); c=adpcm(y,0); I['avion'][k]=[len(b),len(c)]; b+=c; print(k,round(len(y)/24000,2))
open(O+'avion.bin','wb').write(b); json.dump(I,open(O+'voz.json','w'),ensure_ascii=False,separators=(',',':')); print(len(b)//1024,'KB')
