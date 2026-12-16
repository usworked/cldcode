import json, os, sys, numpy as np, soundfile as sf, soxr
HERE = os.path.dirname(os.path.abspath(__file__)); LIB = os.environ.get('LIB', '/root/lemo-opuscar')
sys.path.insert(0, os.path.join(LIB, 'core/audio'))
from sfx import *
ev = json.load(open(os.path.join(HERE, 'events.json'))); dur = ev['dur']; ev = ev['ev']
N = int(dur * SR) + SR; buf = np.zeros((N, 2)); fx = np.zeros((N, 2))
m, sr = sf.read(os.path.join(HERE, 'music/aabijax1.wav'), always_2d=True)
m = soxr.resample(m, sr, SR)[:N]
rng = np.random.default_rng(3)
# --- neon sounds ---
def buzz(d, f=120, v=1.0):
    tt = t_(d); x = np.sign(np.sin(2*np.pi*f*tt)) * 0.3 + np.sin(2*np.pi*f*2*tt)*0.4 + np.sin(2*np.pi*f*3*tt)*0.2
    return lp(x, 2500) * v
def strike(v=1.0):
    d = .45; x = np.zeros(int(d*SR))
    for at, a in [(0, 1), (.12, .7), (.22, .5)]:
        c = click(.8 + rng.random()*.3, a); s = int(at*SR); x[s:s+len(c)] += c[:len(x)-s]
    b = buzz(d, 120) * np.minimum(1, np.linspace(0, 6, int(d*SR))) * env_exp(d, .25) * .5
    return x + b * v
def relay(v=.4): return clack(1.3 + rng.random()*.2, v)
def crackle(d=4.0):
    x = np.zeros(int(d*SR))
    for _ in range(int(d*40)):
        s = int(rng.random()*len(x)); c = hp(noise(.01), 3000) * env_exp(.01, .002) * rng.random(); x[s:s+len(c)] += c[:len(x)-s]
    return x
# rain bed + hum
rain = np.stack([hp(lp(noise(dur+1), 7000), 400), hp(lp(noise(dur+1), 7000), 400)], 1)[:N] * .05
hum = buzz(dur+1, 100, .03)[:N]
fx[:len(rain)] += rain; fx[:, 0] += hum[:N]; fx[:, 1] += hum[:N]
# drips
for _ in range(220):
    at = rng.random()*dur; add(fx, pop(.15) if 'pop' in dir() else step(.1), at, .08, rng.random()*2-1)
duck = np.ones(N)
def duckat(t, db=-3, d=.25):
    s = int(t*SR); e = min(N, s+int(d*SR)); duck[s:e] = np.minimum(duck[s:e], 10**(db/20))
for e in ev:
    t = e['t']; ty = e['type']
    if ty == 'strike': add(fx, strike(), t, .55, rng.random()*.8-.4); duckat(t, -2)
    elif ty == 'off': add(fx, relay(.6), t, .5, rng.random()*.8-.4); add(fx, buzz(.08, 120, .4)*env_exp(.08, .02), t, .4)
    elif ty == 'pose': add(fx, relay(), t, .16, 0)
    elif ty == 'pose8': add(fx, relay(), t, .10, 0)
    elif ty == 'land': add(fx, thump(1, 80), t, .35); add(fx, ding(.2), t, .05)
    elif ty == 'hop': add(fx, whoosh(.25, .5), t - .2, .2)
    elif ty == 'fail':
        c = crackle(3.6); add(fx, c, t, .35); add(fx, ding(.4), t, .12)
    elif ty == 'life': add(fx, strike(1.4), t, .9); duckat(t, -4, .4)
# smooth ducking
from scipy.ndimage import uniform_filter1d
duck = uniform_filter1d(duck, int(.03*SR))
mus = m * .5 * duck[:len(m), None]
buf[:len(mus)] += mus; buf += fx
for c in range(2): buf[:, c] = limit(buf[:, c], .95)
buf = buf[:int(dur*SR)]
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
sf.write(os.path.join(HERE, 'out/mix.wav'), buf.astype(np.float32), SR, subtype='FLOAT')
print('mix', buf.shape, np.abs(buf).max())
