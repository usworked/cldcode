# audio → per-frame envelopes (24 fps) + cue metadata → audio.json
import sys, json, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt
x, sr = sf.read(sys.argv[1]); x = x.mean(1); fps = 24; hop = sr // fps
def env(sig):
    n = len(sig) // hop
    return np.sqrt((sig[:n*hop].reshape(n, hop)**2).mean(1))
def bp(lo, hi):
    sos = butter(4, hi, 'low', fs=sr, output='sos') if lo is None else (butter(4, lo, 'high', fs=sr, output='sos') if hi is None else butter(4, [lo, hi], 'band', fs=sr, output='sos'))
    return env(sosfilt(sos, x))
def norm(e):
    d = 20*np.log10(e+1e-9); return np.clip((d - np.percentile(d, 5)) / (np.percentile(d, 99.5) - np.percentile(d, 5)), 0, 1)
out = {'fps': fps, 'low': [round(float(v), 3) for v in norm(bp(None, 120))],
       'mid': [round(float(v), 3) for v in norm(bp(300, 3000))],
       'high': [round(float(v), 3) for v in norm(bp(5000, None))],
       'full': [round(float(v), 3) for v in norm(env(x))]}
json.dump(out, open(sys.argv[2], 'w'))
print(len(out['low']), 'frames')
