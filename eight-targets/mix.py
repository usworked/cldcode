"""Mix: voices + foley (whoosh, stop-short snap, stamps, fall, a giggle) + room tone + ducked score -> out/mix.wav"""
import sys, os, json, numpy as np, soundfile as sf
sys.path.insert(0, '.')
from core.audio.sfx import SR, t_, env_exp, bp, lp, hp, noise, norm, brown, click, whoosh, thump, add, compress, limit
P = os.path.dirname(os.path.abspath(__file__))
E = json.load(open(os.path.join(P, 'events.json'))); DUR = E['dur']; N = int(DUR * SR)
vox = np.zeros(N); fol = np.zeros((N, 2)); amb = np.zeros((N, 2))
def sine(f, d): return np.sin(2 * np.pi * f * t_(d))
def load(i):
    x, sr = sf.read(os.path.join(P, 'voices', i + '.wav'))
    if x.ndim > 1: x = x.mean(1)
    if sr != SR: import soxr; x = soxr.resample(x, sr, SR)
    return x
def stamp(): d = .3; return norm(lp(noise(d), 600) * env_exp(d, .03) + sine(90, d) * env_exp(d, .06))
def stop(): d = .25; return norm(hp(noise(d), 2500) * env_exp(d, .01) + sine(1400, d) * env_exp(d, .05) * .4)
def fall(): a = whoosh(.4, 1); b = thump(1, 55); x = np.zeros(int(.9 * SR)); x[:len(a)] += a * .5; o = int(.45 * SR); n = min(len(b), len(x) - o); x[o:o + n] += b[:n]; return norm(x)
def giggle():
    x = np.zeros(int(1.2 * SR))
    for k in range(5):
        d = .12; f = 520 + 60 * (k % 2) - k * 15; g = sine(f, d) * np.sin(np.pi * t_(d) / d) + bp(noise(d), 800, 3000) * .3 * np.sin(np.pi * t_(d) / d)
        o = int(k * .17 * SR); x[o:o + len(g)] += g
    return norm(x) * .6
FX = dict(stamp=(stamp, .45), stop=(stop, .4), whoosh=(lambda: norm(whoosh(.25, 1)), .35), wipe=(lambda: norm(whoosh(.4, 1)), .3), fall=(fall, .6), giggle=(giggle, .5))
for e in E['ev']:
    if e['type'] == 'voice': x = load(e['id']); i = int(e['t'] * SR); n = min(len(x), N - i); vox[i:i + n] += x[:n]
    elif e['type'] in FX: f, g = FX[e['type']]; add(fol, f(), e['t'], g, .1)
room = norm(lp(brown(DUR), 300)[:N], 1) * .025; amb[:, 0] = amb[:, 1] = room
sc, _ = sf.read(os.path.join(P, 'music', 'score.wav')); mu = np.zeros((N, 2)); mu[:min(N, len(sc))] = sc[:N]
env = np.convolve(np.abs(vox), np.ones(int(.25 * SR)) / int(.25 * SR), 'same'); mu *= (1 - .6 * np.clip(env / .02, 0, 1))[:, None]
v = compress(vox, .2, 3); out = np.stack([v, v], 1) + fol * .9 + amb + mu * .5
os.makedirs(os.path.join(P, 'out'), exist_ok=True); sf.write(os.path.join(P, 'out', 'mix.wav'), limit(out, .95).astype(np.float32), SR, subtype='FLOAT'); print('mix ok')
