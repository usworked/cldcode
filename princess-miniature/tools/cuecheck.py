# every cut vs the nearest detected transient and the beat grid
import json, numpy as np
c = json.load(open('cues.json')); a = json.load(open('out/analysis.json'))
on = np.array([o[0] for o in a['onsets']]); P = 60 / c['bpm']; B0 = c['b0']
d_on, d_gr = [], []
for s in c['shots'][1:]:
    t = s['t0']; d_on.append(np.min(np.abs(on - t)) * 1000)
    r = (t - B0) / (P / 2); d_gr.append(abs(r - round(r)) * P / 2 * 1000)
d_on, d_gr = np.array(d_on), np.array(d_gr)
print(f"cuts: {len(d_on)}  nearest transient: median {np.median(d_on):.0f} ms, ≤42 ms (1 frame): {np.mean(d_on <= 42)*100:.0f}%")
print(f"eighth-note grid: median {np.median(d_gr):.0f} ms, ≤42 ms: {np.mean(d_gr <= 42)*100:.0f}%")
for s in c['shots']:
    if s['kind'] in ('drop', 'final') and s['type'] == 'top' and abs(s['t0'] - round(s['t0'], 1)) < 1: pass
drops = [76.726, 92.46, 116.06, 143.60, 155.41, 167.20, 173.11]
cuts = np.array([s['t0'] for s in c['shots']])
print('drop entries → nearest cut (ms):', [int(round(np.min(np.abs(cuts - d)) * 1000)) for d in drops])
