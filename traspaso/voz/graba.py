# graba.py lista.json : hace vuela/datos/voz2. Necesita sherpa-onnx 1.12.40 y sherpa-onnx-supertonic-3-tts-int8-2026-05-11 (sus publicaciones en GitHub, tts-models) en la carpeta MODELOS
import os,json,sys,numpy as np,sherpa_onnx as so
from scipy.signal import resample_poly,butter,sosfiltfilt
M=os.environ.get('MODELOS','/home/claude/voz')+'/'; R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../'); O=R+'vuela/datos/voz2/'; os.makedirs(O,exist_ok=True)
def sup():
    d=M+'sherpa-onnx-supertonic-3-tts-int8-2026-05-11/'; return so.OfflineTts(so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(supertonic=so.OfflineTtsSupertonicModelConfig(*[d+x for x in ('duration_predictor.int8.onnx','text_encoder.int8.onnx','vector_estimator.int8.onnx','vocoder.int8.onnx','tts.json','unicode_indexer.bin','voice.bin')]),num_threads=2)))
def di(t,txt,sid,vel):
    c=so.GenerationConfig(); c.sid=sid; c.speed=vel; c.num_steps=12; c.extra={'lang':'es'}; a=t.generate(txt,c); return np.array(a.samples,'f4'),a.sample_rate
D={'klm':'ka ele eme','ups':'u pe ese','speedbird':'espídberd','united':'yunáited','american':'américan','air france':'er frans','jetblue':'yet blu','air canada':'er cánada','lufthansa':'lúftjansa','fedex':'fédex','max':'max','boeing':'bóing','uniform':'yúniform','foxtrot':'fóxtrot','flaps':'flaps'}
def dice(k):
    fin=k.endswith('.'); t=k[:-1] if fin else k
    for a,b in D.items(): t=' '.join(b if w==a else w for w in t.split(' ')) if ' ' not in a else t.replace(a,b)
    t=t.replace(' ,',','); t=t[0].upper()+t[1:]
    if t.startswith(('Qué ','Intenciones')): return '¿'+t+'?'
    return t+('.' if fin else ',')
# el codificador va en C (adpcm.c, al lado); g esconde el ruido debajo de la voz
import ctypes,subprocess,tempfile
def _so():
    o=os.path.join(tempfile.gettempdir(),'adpcm.so'); subprocess.run(['gcc','-O3','-march=native','-shared','-fPIC','-w','-o',o,os.path.join(os.path.dirname(os.path.abspath(__file__)),'adpcm.c'),'-lm'],check=True); return ctypes.CDLL(o)
CO=_so()
def adpcm(x,g=0):
    x=(np.clip(x,-1,1)*32767).astype('f4'); x=x[:len(x)//2*2].copy(); o=(ctypes.c_ubyte*(len(x)//2))(); CO.cod(x.ctypes.data_as(ctypes.c_void_p),len(x),ctypes.c_double(g),o); return bytes(o)
def limpia(x,sr,sal=16000):
    x=np.asarray(x,'f8'); x=sosfiltfilt(butter(2,70,'high',fs=sr,output='sos'),x); g=int(sr*.01); e=np.sqrt(np.convolve(x**2,np.ones(g)/g,'same')); a=np.flatnonzero(e>e.max()*.012)
    x=x[max(0,a[0]-int(sr*.02)):a[-1]+int(sr*.07)]; r=np.sqrt(np.mean(x[e[a[0]:a[-1]].size and slice(None)]**2)); n=int(sr*.01); x=x.copy(); x[:n]*=np.linspace(0,1,n); x[-n*6:]*=.5+.5*np.cos(np.linspace(0,np.pi,n*6))
    y=resample_poly(x,sal,sr); f=np.sqrt(np.mean(y**2)); y*=.16/f; return np.tanh(y*1.05)/1.05
if __name__=='__main__':
    # voz de cada quien (0 a 4 son de mujer, 5 a 9 de hombre), qué tan rápido habla, muestras por segundo (las mismas que HZ en voces.js) y g.
    # CRUDO guarda lo que sale del modelo para no volver a generarlo. graba.py lista.json [voces]
    L=json.load(open(sys.argv[1])); t=sup(); V={'ins':(5,1.12,24000,0),'torre':(7,1.2,16000,.8),'centro':(6,1.2,16000,.8),'piloto':(9,1.22,16000,.8)}
    CR=os.environ.get('CRUDO','/tmp/crudo'); I=json.load(open(O+'voz.json')) if os.path.exists(O+'voz.json') else {}
    for v in sys.argv[2:] or V:
        sid,vel,sal,g=V[v]; b=bytearray(); I[v]={}; seg=0; os.makedirs(CR+'/'+v,exist_ok=True)
        for n,q in enumerate(L[v]):
            f=f'{CR}/{v}/{n}.npz'
            if os.path.exists(f): z=np.load(f); a,sr=z['a'],int(z['sr'])
            else: a,sr=di(t,dice(q),sid,vel); np.savez(f,a=a,sr=sr)
            y=limpia(a,sr,sal); d=adpcm(y,g); I[v][q]=[len(b),len(d)]; b+=d; seg+=len(y)/sal
        open(O+v+'.bin','wb').write(b); print(v,len(L[v]),round(seg),'s',len(b)//1024,'KB',flush=True); json.dump(I,open(O+'voz.json','w'),ensure_ascii=False,separators=(',',':'))
