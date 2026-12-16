"""Music (user's track) + neon foley from events.json -> out/mix.wav"""
import os, sys, json, numpy as np, soundfile as sf
LIB = os.environ['LIB']; sys.path.insert(0, f'{LIB}/core/audio')
from sfx import *
HERE = os.path.dirname(os.path.abspath(__file__))
ev = json.load(open(f'{HERE}/events.json')); dur = ev['dur']
mus, sr = sf.read(f'{HERE}/music.wav', dtype='float32'); assert sr == SR
n = int(dur * SR); fx = np.zeros((n, 2), np.float32)
rng = np.random.default_rng(5)

def hum(d, v=1.0):
    t = t_(d); x = sum(np.sin(2*np.pi*120*k*t)/k**1.3 for k in range(1, 9))
    return (x * v * .25).astype(np.float32)
def buzz(d=.35, v=1.0):
    t = t_(d); x = np.sign(np.sin(2*np.pi*120*t)) * .5 + np.sin(2*np.pi*240*t)
    return bp(x, 150, 3000) * np.exp(-t/.12) * v
def strike(v):
    x = np.zeros(int(.4*SR)); c = click(1.4, 1)
    for at, g in [(0, 1), (.12, .7), (.24, .5)]:
        s = int(at*SR); x[s:s+len(c)] += c[:len(x)-s] * g
    x[:len(buzz())] += buzz() * .5
    return x * v
def crack(v):
    t = t_(.6); ting = np.sin(2*np.pi*3200*t) * np.exp(-t/.08) * .5
    siz = hp(noise(.6), 2500) * np.exp(-t/.2) * .4
    crk = np.zeros_like(t); idx = rng.integers(0, len(t), 40); crk[idx] = rng.uniform(-1, 1, 40)
    return (ting + siz + bp(crk, 500, 6000) * 3) * v
def off(v):
    t = t_(.25); return (click(.8, 1)[:len(t)] if len(click(.8,1)) >= len(t) else np.pad(click(.8,1), (0, len(t)-len(click(.8,1))))) * v + np.sin(2*np.pi*90*t)*np.exp(-t/.05)*.3*v
def relay(v):
    return clack(1.6, 1) * v * .5
def plop(v):
    t = t_(.4); f = 900 * np.exp(-t/.05) + 300
    return np.sin(2*np.pi*np.cumsum(f)/SR) * np.exp(-t/.07) * v

for e in ev['ev']:
    t, g, p = e['t'], e.get('g', 1), e.get('pan', 0)
    ty = e['type']
    if ty == 'strike': add(fx, strike(1), t, .35*g, p)
    elif ty == 'stutter': add(fx, buzz(.1, 1), t, .3*g); add(fx, click(1.3, 1), t, .3*g)
    elif ty == 'crack': add(fx, crack(1), t, .35*g, p)
    elif ty == 'off': add(fx, off(1), t, .3*g, p)
    elif ty == 'relay': add(fx, relay(1), t, .25*g, rng.uniform(-.4, .4))
    elif ty == 'whoosh': add(fx, whoosh(.35, 1), t - .1, .35*g)
    elif ty == 'boom': add(fx, thump(1, 55), t, .6); [add(fx, strike(1), t + k*.03, .25, (k-3)/3) for k in range(7)]
    elif ty == 'snap': add(fx, clack(2.2, 1), t, .18*g, rng.uniform(-.5, .5)); add(fx, hp(noise(.04), 4000) * np.exp(-t_(.04)/.01), t, .12*g)
    elif ty == 'plop': add(fx, plop(1), t, .4)

# ambience: rain bed + transformer hum (hum louder in the breakdown)
rain = hp(lp(noise(dur), 7000), 400) * .05
drops = np.zeros(n); idx = rng.integers(0, n, int(dur*14)); drops[idx] = rng.uniform(.2, 1, len(idx))
rain = rain + bp(drops, 1500, 6000) * .35
add(fx, rain.astype(np.float32), 0, .6)
h = hum(dur); tt = np.arange(n)/SR
B = 60/122.2826; T0 = .2147
hv = .05 + .1*((tt > T0+60*B) & (tt < T0+72*B)) + .06*(tt > T0+88*B)
add(fx, (h*hv).astype(np.float32), 0, 1)

m = np.zeros((n, 2), np.float32); L = min(n, len(mus)); m[:L] = mus[:L]
# duck the music slightly under the drop's burst
duck = np.ones(n, np.float32); s = int((T0+72*B)*SR); duck[s:s+int(.3*SR)] = .7
mixed = m * duck[:, None] + compress(fx) * .9 if False else m*duck[:, None] + fx
mixed = mixed / max(1, np.abs(mixed).max() / .95)
os.makedirs(f'{HERE}/out', exist_ok=True)
sf.write(f'{HERE}/out/mix.wav', mixed, SR)
print('mix ok', mixed.shape, float(np.abs(mixed).max()))
