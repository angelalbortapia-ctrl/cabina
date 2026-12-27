# cabina.py entrada.ogg : el zumbido de un Lycoming oído desde adentro (geoffvt, freesound 862786, CC0), en un lazo parejo de 22,050 Hz
import sys,subprocess,numpy as np,json,os
from scipy.signal import butter,sosfiltfilt
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'graba.py')).read(); g={}; a=src.index('PASO=['); b=src.index('def limpia'); exec('import numpy as np\n'+src[a:b],g)
sr=22050; r=subprocess.run(['ffmpeg','-v','error','-i',sys.argv[1],'-ac','1','-ar',str(sr),'-f','f32le','-'],capture_output=True).stdout; x=np.frombuffer(r,'f4').astype(float)
y=np.tile(x,3); y=sosfiltfilt(butter(3,45,'high',fs=sr,output='sos'),y); e=np.sqrt(np.convolve(y**2,np.ones(sr//4)/(sr//4),'same')); y=y/np.maximum(e,e.mean()*.4)*.16
n=int(.25*sr); L=len(x)-n; z=y[len(x):len(x)+len(x)].copy(); w=np.linspace(0,1,n); z[:n]=z[:n]*np.sqrt(w)+z[L:L+n]*np.sqrt(1-w); z=z[:L//2*2]
# la primera vuelta del codificador arranca en cero: se alimenta dos veces y se guarda la segunda para que el lazo no truene
d=g['adpcm'](np.tanh(z*1.2)/1.2); os.makedirs('vuela/datos/son1',exist_ok=True); open('vuela/datos/son1/lycoming.bin','wb').write(d); print(len(d),L/sr)
