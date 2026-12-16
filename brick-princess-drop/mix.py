# Mix: the user's track (bed) + synthesized brick foley from events.json → out/mix.wav
import sys, os, json, numpy as np, soundfile as sf
LIB = os.environ.get('LIB', '/root/lemo-opuscar')
sys.path.insert(0, os.path.join(LIB, 'core/audio'))
from sfx import *
import soxr
HERE = os.path.dirname(os.path.abspath(__file__))
E = json.load(open(os.path.join(HERE, 'events.json'))); DUR = E['dur']; N = int(DUR * SR)
mus, sr = sf.read(os.path.join(HERE, 'audio', 'track.wav'))
if mus.ndim == 1: mus = np.stack([mus, mus], 1)
if sr != SR: mus = soxr.resample(mus, sr, SR)
mus = mus[:N] if len(mus) >= N else np.pad(mus, ((0, N - len(mus)), (0, 0)))
fx = np.zeros((N, 2))
G = dict(click=.35, clack=.3, crash=.45, whoosh=.16, ding=.22)
rng = np.random.default_rng(5)
for e in E['ev']:
    ty, t, v = e['type'], e['t'], e.get('v', 1.0); pan = float(rng.uniform(-.35, .35))
    if ty == 'click': x = click(e.get('pitch', 1.0) * rng.uniform(.95, 1.05), v)
    elif ty == 'clack': x = clack(rng.uniform(.8, 1.3), v)
    elif ty == 'crash': x = crash(v); pan = 0
    elif ty == 'whoosh': x = whoosh(.3, v)
    elif ty == 'ding': x = ding(v); pan = 0
    else: continue
    add(fx, x, t, G[ty], pan)
mix = mus * .9 + fx
for c in range(2): mix[:, c] = limit(mix[:, c], .95)
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
sf.write(os.path.join(HERE, 'out', 'mix.wav'), mix.astype(np.float32), SR)
print('mix peak', np.abs(mix).max())
