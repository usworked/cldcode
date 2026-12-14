"""FORTRESS mix: score + palette-knife foley on the cuts (one cut = one sound) + key glint + scrapes -> out/mix.wav"""
import sys, os, json, numpy as np, soundfile as sf
sys.path.insert(0, '.')
from core.audio.sfx import SR, t_, env_exp, bp, hp, noise, norm, ding, add, limit
P = os.path.dirname(os.path.abspath(__file__))
E = json.load(open(os.path.join(P, 'events.json'))); DUR = E['dur']; N = int(DUR * SR)
fol = np.zeros((N, 2))
def swish(d=.06): return norm(bp(noise(d), 2500, 9000) * env_exp(d, d / 4))
def scrape(d=1.2):
    t = t_(d); x = bp(noise(d), 600, 5000) * (1 + .6 * np.sin(2 * np.pi * 37 * t)) * np.sin(np.pi * t / d) ** .5
    return norm(x)
ACTS = {36, 84, 144, 192}
for e in E['ev']:
    t = e['t']
    if 264 <= t < 267.5: continue
    if e['type'] == 'cut':
        g = .12 if t < 144 else .09
        if any(abs(t - a) < .01 for a in ACTS): add(fol, scrape(.5), t, .35, 0)
        else: add(fol, swish(), t, g, (hash(round(t, 3)) % 7 - 3) * .1)
    elif e['type'] == 'key': add(fol, ding(1.).astype(float), t + .25, .35, .2)
    elif e['type'] == 'scrape': add(fol, scrape(1.4), t, .45, 0)
sc, _ = sf.read(os.path.join(P, 'music', 'score.wav')); mu = np.zeros((N, 2)); mu[:min(N, len(sc))] = sc[:N]
out = mu + fol
os.makedirs(os.path.join(P, 'out'), exist_ok=True); sf.write(os.path.join(P, 'out', 'mix.wav'), limit(out, .95).astype(np.float32), SR, subtype='FLOAT'); print('mix ok')
