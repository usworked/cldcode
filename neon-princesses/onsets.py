"""Detect strong transients in music.wav -> onsets.json [{t, s}] (s = strength 0..1)"""
import numpy as np, soundfile as sf, json, sys
x, sr = sf.read(sys.argv[1] if len(sys.argv) > 1 else 'music.wav'); x = x.mean(1)
hop, n = 256, 1024
fr = np.lib.stride_tricks.sliding_window_view(x, n)[::hop] * np.hanning(n)
S = np.log1p(np.abs(np.fft.rfft(fr, axis=1)) * 20)
f = np.r_[0, np.maximum(0, np.diff(S, axis=0)).sum(1)]
k = 24; loc = np.convolve(f, np.ones(2 * k + 1) / (2 * k + 1), 'same')
d = f - loc * 1.5; fps = sr / hop
pk = [i for i in range(2, len(d) - 2) if d[i] > 0 and d[i] == d[i - 2:i + 3].max()]
pk = sorted(pk, key=lambda i: -d[i]); keep = []
for i in pk:
    if all(abs(i - j) / fps > .2 for j in keep): keep.append(i)
keep.sort(); top = max(d[i] for i in keep)
out = [dict(t=round(i / fps - .01, 3), s=round(float(d[i] / top), 3)) for i in keep if d[i] / top > .18]
json.dump(out, open('onsets.json', 'w')); print(len(out)); print([o['t'] for o in out][:60])
