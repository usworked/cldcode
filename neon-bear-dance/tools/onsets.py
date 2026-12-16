# strong transients of the music → cuts.json  [{t, kind:'kick'|'snare'|'hat', s:strength}]
import json, os, sys, numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
x, sr = sf.read(os.path.join(HERE, 'music/aabijax1.wav')); x = x.mean(1)
hop = 256; W = 2048
fr = np.lib.stride_tricks.sliding_window_view(x, W)[::hop]
S = np.abs(np.fft.rfft(fr * np.hanning(W), axis=1)); f = np.fft.rfftfreq(W, 1/sr)
L = np.log1p(S * 20)
def flux(lo, hi):
    b = L[:, (f >= lo) & (f < hi)]; d = np.maximum(0, np.diff(b, axis=0)).sum(1)
    d = d - np.convolve(d, np.ones(43)/43, 'same'); d = np.maximum(d, 0)
    return d / (np.percentile(d, 99.5) + 1e-9)
fps = sr / hop
bands = {'kick': flux(30, 150), 'snare': flux(1500, 5000), 'hat': flux(7000, 16000)}
out = []
for k, d in bands.items():
    thr = {'kick': .45, 'snare': .5, 'hat': .6}[k]; gap = int(.11 * fps)
    i = 1
    while i < len(d) - 1:
        if d[i] > thr and d[i] >= d[i-1] and d[i] >= d[i+1] and d[i] == d[max(0,i-gap):i+gap].max():
            out.append({'t': round((i + 1) * hop / sr + W / 2 / sr - 0.012, 3), 'kind': k, 's': round(float(min(d[i], 2)), 2)}); i += gap
        else: i += 1
out.sort(key=lambda e: e['t'])
json.dump(out, open(os.path.join(HERE, 'cuts.json'), 'w'))
from collections import Counter; print(len(out), Counter(e['kind'] for e in out))
