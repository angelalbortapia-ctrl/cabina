# graba.py : hace vuela/datos/voz1 con lista.json. Necesita sherpa-onnx 1.12.40 y los modelos de sus publicaciones en GitHub
# (kokoro-multi-lang-v1_0 y vits-piper-es_MX-claude-high) en la carpeta que diga MODELOS
import os,json,sys,numpy as np,sherpa_onnx as so
from scipy.signal import resample_poly,butter,sosfiltfilt
M=os.environ.get('MODELOS','/home/claude/voz')+'/'; R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../'); O=R+'vuela/datos/voz1/'; os.makedirs(O,exist_ok=True)
def kok():
    K=M+'kokoro-multi-lang-v1_0/'; return so.OfflineTts(so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(kokoro=so.OfflineTtsKokoroModelConfig(model=K+'model.onnx',voices=K+'voices.bin',tokens=K+'tokens.txt',data_dir=K+'espeak-ng-data',lang='es-419',lexicon=K+'lexicon-us-en.txt,'+K+'lexicon-zh.txt',dict_dir=K+'dict'),num_threads=2)))
def pip(v):
    d=M+f'vits-piper-es_MX-{v}/'; return so.OfflineTts(so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(vits=so.OfflineTtsVitsModelConfig(model=d+f'es_MX-{v}.onnx',tokens=d+'tokens.txt',data_dir=d+'espeak-ng-data',noise_scale=.5,noise_scale_w=.6),num_threads=2)))
D={'klm':'ka ele eme','ups':'u pe ese','speedbird':'espídberd','united':'yunáited','american':'américan','air france':'er frans','jetblue':'yet blu','air canada':'er cánada','lufthansa':'lúftjansa','fedex':'fédex','max':'max','boeing':'bóing','uniform':'yúniform','foxtrot':'fóxtrot','flaps':'flaps'}
def dice(k):
    fin=k.endswith('.'); t=k[:-1] if fin else k
    for a,b in D.items(): t=' '.join(b if w==a else w for w in t.split(' ')) if ' ' not in a else t.replace(a,b)
    t=t.replace(' ,',','); t=t[0].upper()+t[1:]
    if t.startswith(('Qué ','Intenciones')): return '¿'+t+'?'
    return t+('.' if fin else ',')
PASO=[7,8,9,10,11,12,13,14,16,17,19,21,23,25,28,31,34,37,41,45,50,55,60,66,73,80,88,97,107,118,130,143,157,173,190,209,230,253,279,307,337,371,408,449,494,544,598,658,724,796,876,963,1060,1166,1282,1411,1552,1707,1878,2066,2272,2499,2749,3024,3327,3660,4026,4428,4871,5358,5894,6484,7132,7845,8630,9493,10442,11487,12635,13899,15289,16818,18500,20350,22385,24623,27086,29794,32767]; IND=[-1,-1,-1,-1,2,4,6,8]
def adpcm(x):
    x=(np.clip(x,-1,1)*32767).astype(int); x=x[:len(x)//2*2]; o=bytearray(len(x)//2); p=k=0
    for i,v in enumerate(x):
        s=PASO[k]; d=int(v)-p; c=0
        if d<0:c=8;d=-d
        if d>=s:c|=4;d-=s
        if d>=s>>1:c|=2;d-=s>>1
        if d>=s>>2:c|=1
        e=s>>3
        if c&4:e+=s
        if c&2:e+=s>>1
        if c&1:e+=s>>2
        p=max(-32768,min(32767,p-e if c&8 else p+e)); k=max(0,min(88,k+IND[c&7])); o[i>>1]|=c<<4 if i&1 else c
    return bytes(o)
def limpia(x,sr):
    x=np.asarray(x,'f8'); x=sosfiltfilt(butter(4,120,'high',fs=sr,output='sos'),x); g=int(sr*.01); e=np.sqrt(np.convolve(x**2,np.ones(g)/g,'same')); a=np.flatnonzero(e>e.max()*.022)
    x=x[max(0,a[0]-int(sr*.012)):a[-1]+int(sr*.03)]; r=np.sqrt(np.mean(x[e[a[0]:a[-1]].size and slice(None)]**2)); n=int(sr*.006); x=x.copy(); x[:n]*=np.linspace(0,1,n); x[-n*3:]*=np.linspace(1,0,n*3)
    y=resample_poly(x,8000,sr); f=np.sqrt(np.mean(y**2)); y*=.16/f; return np.tanh(y*1.05)/1.05
if __name__=='__main__':
    L=json.load(open(sys.argv[1])); k=kok(); V={'torre':(k,29,1.18),'centro':(k,28,1.12),'piloto':(k,30,1.18),'ins':(pip('claude-high'),0,1.03)}; I={}
    for v,(t,sid,vel) in V.items():
        b=bytearray(); I[v]={}; seg=0
        for q in L[v]:
            a=t.generate(dice(q),sid=sid,speed=vel); y=limpia(a.samples,a.sample_rate); d=adpcm(y); I[v][q]=[len(b),len(d)]; b+=d; seg+=len(y)/8000
        open(O+v+'.bin','wb').write(b); print(v,len(L[v]),round(seg),'s',len(b)//1024,'KB',flush=True)
    json.dump(I,open(O+'voz.json','w'),ensure_ascii=False,separators=(',',':'))
