# python3 voces.py frases.txt : graba todo lo que se oye por radio y en la cabina. Supertonic 3 (pesos OpenRAIL-M, deja publicar los audios) con
# sherpa-onnx; las voces son simuladas, no de personas ni de controladores reales. frases.txt lo saca: dotnet run -- frases frases.txt
import sys, os, subprocess, numpy as np; from scipy.signal import butter, sosfilt, resample_poly; import soundfile as sf
AQ = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, AQ + '/../../traspaso/voz'); import graba as G; OUT = AQ + '/../Assets/Arte/Voces'; os.makedirs(OUT, exist_ok=True); CR = '/tmp/crudo_u'; os.makedirs(CR, exist_ok=True); SR = 22050
# quién: voz (0 a 4 de mujer, 5 a 9 de hombre), velocidad y qué tan sucio llega su radio (None, sin radio)
V = dict(tu=(9, 1.18, .35), co=(5, 1.15, None), au=(1, 1.16, .5), te=(6, 1.22, .55), to=(7, 1.2, .5), sa=(3, 1.2, .5), ce=(8, 1.18, .7), me=(6, 1.14, .8), ap=(2, 1.2, .55), tc=(8, 1.22, .5), tr=(1, 1.22, .55), ot=(7, 1.28, .9), **{'in': (6, 1.1, None)}); rn = np.random.default_rng(1)
def texto(t):
    for a, b in (('I L S', 'i ele ese'), ('Mérida', 'Mérida'), ('V uno', 'Ve uno')): t = t.replace(a, b)
    t = t[0].upper() + t[1:]; return t if t[-1] in '.?!' else t + '.'
def radio(x, s):
    """banda angosta, compresión, un poco de saturación, ruido de fondo y el chasquido al soltar el botón"""
    x = sosfilt(butter(4, [330, 3100], 'band', fs=SR, output='sos'), x); e = np.sqrt(sosfilt(butter(1, 14, fs=SR, output='sos'), x * x).clip(1e-7)); x = x / (e + .05) * .16; x = np.tanh(x * (1.6 + s)) * .55; n = int(SR * .09); f = int(SR * .13); y = np.concatenate([np.zeros(n), x, np.zeros(f)]); r = sosfilt(butter(2, [500, 2900], 'band', fs=SR, output='sos'), rn.normal(0, 1, len(y))); y += r * (.012 + .020 * s); q = int(SR * .07); c = sosfilt(butter(2, [700, 3000], 'band', fs=SR, output='sos'), rn.normal(0, 1, q)) * np.hanning(q); y[-q:] += c * .22; y[:int(SR * .02)] += r[:int(SR * .02)] * .12; return y
def diadema(x):
    """instructor y copiloto se oyen por el intercomunicador: cerca, claros, sin retumbos y parejos"""
    x = sosfilt(butter(3, [170, 6500], 'band', fs=SR, output='sos'), x); p = sosfilt(butter(1, [1700, 4200], 'band', fs=SR, output='sos'), x); x = x + p * .9; e = np.sqrt(sosfilt(butter(1, 11, fs=SR, output='sos'), x * x).clip(1e-7)); x = x / (e + .035) * .16; n = int(SR * .05); return np.concatenate([np.zeros(n), np.tanh(x * 1.5), np.zeros(n)])
def nivel(y):
    """todas al mismo volumen percibido y bien arriba, para que ganen al motor también con audífonos"""
    k = sosfilt(butter(2, 700, 'high', fs=SR, output='sos'), y); e = np.convolve(k * k, np.ones(SR // 10) / (SR // 10), 'same'); v = np.sqrt(np.mean(e[e > e.max() * .08])); y = y * (.115 / v); return np.tanh(y * 1.05) * .92
def ogg(y, f): sf.write('/tmp/v.wav', np.clip(y, -1, 1), SR); subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', '/tmp/v.wav', '-c:a', 'libvorbis', '-q:a', '4', f], check=True)
if __name__ == '__main__':
    L = [l.rstrip('\n').split('\t') for l in open(sys.argv[1], encoding='utf8')]; t = G.sup(); hay = {k + '.ogg' for k, _ in L}; [os.remove(f'{OUT}/{f}') for f in os.listdir(OUT) if f.endswith('.ogg') and f not in hay]; seg = 0
    for i, (k, q) in enumerate(L):
        r = k[:2]; sid, vel, ru = V[r]; f = f'{CR}/{k}.npy'; g = f'{OUT}/{k}.ogg'
        if os.path.exists(g): continue
        if r == 'ot': sid, vel = ((7, 1.28), (8, 1.24), (6, 1.3), (3, 1.26), (9, 1.3))[sum(map(ord, q[-16:-6])) % 5]
        if not os.path.exists(f): a, sr = G.di(t, texto(q), sid, vel); np.save(f, resample_poly(np.asarray(a, 'f8'), SR, sr).astype('f4'))
        x = np.load(f).astype('f8'); e = np.sqrt(np.convolve(x * x, np.ones(220) / 220, 'same')); w = np.flatnonzero(e > e.max() * .012); x = x[max(0, w[0] - 300):w[-1] + 1500]; x[-1200:] *= np.linspace(1, 0, 1200); x *= .15 / np.sqrt(np.mean(x * x)); y = nivel(diadema(x) if ru is None else radio(x, ru)); seg += len(y) / SR; ogg(y, g)
        if i % 40 == 0: print(i, len(L), round(seg), 's', flush=True)
    print('listo', len(L), round(seg), 's', flush=True)
