"""FIVE · ambience and foley, both from events.json. -> stems/_ambience_raw.wav, stems/_sfx_raw.wav
The medium's own sounds: transformer hum with buzzy harmonics, the click of each flash, relay clacks for switched frames and
chasers, crackle for a failing tube, a glass ting and sizzle for the crack, rain on wet asphalt, drips, plops.
The young man speaks in neon: his footsteps are relay clicks (wet at night), his breath is the hum with a tremor."""
import json, os, sys
import numpy as np
import soundfile as sf
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from dsp import *

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
BEAT = 16 / 30; E8 = BEAT / 2; E16 = BEAT / 4
def b(bar, beat=0.0): return (bar * 4 + beat) * BEAT
EVD = json.load(open(os.path.join(ROOT, 'events.json')))
DUR = EVD['dur']; EV = EVD['ev']
N = n_(DUR + 0.5)
rng = np.random.default_rng(77)

# ================================================================ foley voices
def click(v=1.0, bright=1.0):
    d = 0.05; tt = t_(d)
    x = hp(noise(d, rng), 2500 * bright) * np.exp(-tt / 0.0018)
    x += sum(a * np.sin(2 * np.pi * f * bright * tt + rng.random() * 6) * np.exp(-tt / tau) for f, a, tau in [(3100, .5, .006), (5200, .3, .004), (1400, .25, .01)])
    return norm(x) * v

def relay(v=1.0, pitch=1.0):
    d = 0.08; tt = t_(d); p = pitch * (0.9 + rng.random() * 0.2)
    x = hp(noise(d, rng), 1500) * np.exp(-tt / 0.003) + sum(a * np.sin(2 * np.pi * f * p * tt) * np.exp(-tt / tau) for f, a, tau in [(1800, .5, .012), (900, .4, .02), (3300, .3, .006)])
    x[n_(0.012):] += (hp(noise(d - 0.012, rng), 2000) * np.exp(-t_(d - 0.012) / 0.002) * 0.5)[:len(x) - n_(0.012)]
    return norm(x) * v

def buzz(d, v=1.0, f=100.0, bright=1.0):
    tt = t_(d); ph = 2 * np.pi * f * tt
    x = np.sign(np.sin(ph)) * 0.25 + sum(np.sin(k * ph) / k for k in range(1, 18)) * 0.5
    x = lp(x, 2500 * bright, 2) * (1 + 0.15 * np.sin(2 * np.pi * 7 * tt))
    return x * v

def strike_snd(v=1.0, gas='neon', big=False):
    d = 1.3 if not big else 2.6
    out = np.zeros(n_(d))
    for at, g in ((0.0, 1.0), (0.12, 0.6), (0.17, 0.45), (0.23, 0.3)):
        c = click(1.0, 1.2 if big else 1.0); i = n_(at); out[i:i + len(c)] += c * g
    tt = t_(d - 0.12)
    e = np.minimum(1, tt / 0.12) * np.exp(-tt / (0.35 if not big else 0.9))
    hb = buzz(d - 0.12, 1.0, 100.0 if gas != 'argon' else 120.0, 1.3 if big else 1.0) * e * 0.45
    out[n_(0.12):n_(0.12) + len(hb)] += hb[:len(out) - n_(0.12)]
    if gas == 'argon':     # mercury warming: a soft rising hiss
        tt2 = t_(1.1); s = bp(noise(1.1, rng), 1800, 6000) * np.minimum(1, tt2 / 0.5) * np.exp(-tt2 / 0.6) * 0.12
        out[:len(s)] += s
    if big:
        tt3 = t_(d); sub = np.sin(2 * np.pi * np.cumsum(35 + 70 * np.exp(-tt3 / 0.06)) / SR) * np.exp(-tt3 / 0.8)
        out += sub * 0.9 + lp(noise(d, rng), 4000) * np.exp(-tt3 / 0.25) * 0.25
        # a second, white-hot flash 50 ms in
        c = click(1.0, 1.5); out[n_(0.05):n_(0.05) + len(c)] += c * 0.8
    return out * v

def off_snd(v=1.0):
    d = 0.45; tt = t_(d)
    f = 100 * (1 - 0.4 * tt / d)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR); x = np.sign(x) * 0.3 + x * 0.7
    x = lp(x, 1800) * np.exp(-tt / 0.12) * 0.5
    c = click(0.8, 0.8); x[:len(c)] += c
    return x * v

def crackle(d, density=30, v=1.0):
    out = np.zeros(n_(d))
    for k in range(int(density * d)):
        at = rng.random() * d; c = click(rng.random() ** 2, 0.7 + rng.random() * 0.8); i = n_(at)
        out[i:i + len(c)] += c[:len(out) - i] * 0.6
    return out * v

def ting(v=1.0):
    d = 1.8; tt = t_(d)
    x = sum(a * np.sin(2 * np.pi * f * tt + rng.random() * 6) * np.exp(-tt / tau) for f, a, tau in [(4210, .7, .5), (6130, .5, .35), (7720, .35, .25), (2890, .3, .6), (9800, .2, .12)])
    sizz = hp(noise(d, rng), 3500) * np.exp(-tt / 0.45) * 0.5
    return (x + sizz) * v

def plop(v=1.0, f0=420, f1=1100):
    d = 0.18; tt = t_(d); f = f0 + (f1 - f0) * (1 - np.exp(-tt / 0.02))
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt / 0.04)
    x[:n_(0.004)] += noise(0.004, rng) * 0.3
    return x * v

def drip(v=1.0, f=2400):
    d = 0.25; tt = t_(d)
    x = np.sin(2 * np.pi * f * tt) * np.exp(-tt / 0.03) + 0.5 * np.sin(2 * np.pi * f * 1.5 * tt) * np.exp(-tt / 0.015)
    return x * v

def splash(v=1.0):
    d = 0.3; tt = t_(d)
    x = bp(noise(d, rng), 900, 7000) * np.exp(-tt / 0.06)
    x += lp(noise(d, rng), 300) * np.exp(-tt / 0.03) * 0.6
    return x * v

def thump(v=1.0, f=70):
    d = 0.3; tt = t_(d); return np.sin(2 * np.pi * np.cumsum(f * (1 + np.exp(-tt / 0.02))) / SR) * np.exp(-tt / 0.08) * v

def whoosh(d=0.35, v=1.0):
    x = noise(d, rng); out = np.zeros_like(x); nb = 16
    for k in range(nb):
        a, z = k * len(x) // nb, (k + 1) * len(x) // nb
        f = 500 + 3000 * np.sin(np.pi * (k + 0.5) / nb)
        out[a:z] = bp(x[max(0, a - 1500):z], f * 0.7, f * 1.3)[-(z - a):]
    return out * np.sin(np.pi * t_(d) / d) ** 2 * v

def vib(d, v=1.0, soft=False):
    """the phone's buzz: pulses on 16ths"""
    out = np.zeros(n_(d)); k = 0
    while k * E16 < d:
        pd = E16 * 0.7; tt = t_(pd)
        x = np.sign(np.sin(2 * np.pi * 175 * tt)) * 0.5 + np.sin(2 * np.pi * 350 * tt) * 0.3
        x = bp(x, 120, 2200) * np.sin(np.pi * tt / pd) ** 0.5 * (1 if k % 2 == 0 else 0.7)
        i = n_(k * E16); out[i:i + len(x)] += x[:len(out) - i]; k += 1
    return out * v * (0.5 if soft else 1.0)

def ring(d, v=1.0):
    out = np.zeros(n_(d)); k = 0
    while k * E8 < d:
        pd = E8 * 0.8; tt = t_(pd)
        f = 880 if k % 2 == 0 else 1100
        x = np.sin(2 * np.pi * f * tt + 2 * np.sin(2 * np.pi * f * 2 * tt)) * np.exp(-tt / 0.15)
        i = n_(k * E8); out[i:i + len(x)] += x[:len(out) - i]; k += 1
    return out * v

def breath(v=1.0, d=0.55):
    tt = t_(d)
    x = bp(noise(d, rng), 400, 2500) * np.sin(np.pi * tt / d) ** 2
    x += buzz(d, 0.25, 100) * (1 + 0.6 * np.sin(2 * np.pi * 9 * tt)) * np.sin(np.pi * tt / d) ** 2
    return x * v

# ================================================================ foley from the cue list
S = np.zeros((2, N))
for e in EV:
    t, ty, pan = e['t'], e['type'], e.get('pan', 0.0)
    seen = e.get('seen', True)
    if ty == 'strike':
        add(S, strike_snd(1.0, e.get('gas', 'neon')), t, 0.42 if seen else 0.08, pan)
    elif ty == 'off':
        add(S, off_snd(1.0), t, 0.4 if seen else 0.06, pan)
    elif ty == 'flip':
        add(S, relay(1.0, 0.8), t, 0.5); add(S, relay(0.6, 1.2), t + 0.03, 0.3)
    elif ty == 'pose':
        add(S, relay(1.0, 1.0), t, 0.32, pan)
    elif ty == 'step':
        add(S, relay(1.0, 1.3), t, 0.16, pan)
        if e.get('wet'): add(S, splash(0.6), t, 0.08, pan)
    elif ty == 'stride':
        add(S, relay(1.0, 1.5), t, 0.18, pan)
    elif ty == 'foot':
        add(S, relay(1.0, 1.1), t, 0.25, pan); add(S, splash(1.0), t, 0.32, pan); add(S, thump(0.5, 80), t, 0.3, pan)
    elif ty == 'land':
        add(S, thump(1.0, 60), t, 0.5, pan); add(S, relay(1.0, 0.8), t, 0.3, pan)
    elif ty == 'takbir':
        add(S, strike_snd(1.0, 'neon', big=True), t, 0.95, 0.0)
    elif ty == 'buzz':
        add(S, vib(e['dur'], 1.0, e.get('soft')), t, 0.35 if not e.get('soft') else 0.22, -0.2)
    elif ty == 'slam':
        add(S, thump(1.0, 55), t, 0.9); add(S, relay(1.0, 0.6), t, 0.6); add(S, click(1.0, 0.6), t + 0.01, 0.4)
    elif ty == 'click':
        add(S, relay(1.0, 1.4), t, 0.3)
    elif ty == 'blip':
        add(S, drip(1.0, 1650) * 0.6, t, 0.35, 0.3); add(S, drip(1.0, 2200) * 0.5, t + 0.08, 0.3, 0.3)
    elif ty == 'ring':
        add(S, ring(e['dur']), t, 0.3, 0.2)
    elif ty == 'crack':
        add(S, ting(1.0), t, 0.75, pan); add(S, crackle(1.3, 26), t + 0.05, 0.5, pan)
    elif ty == 'level':
        add(S, relay(1.0, 0.9), t, 0.25); add(S, off_snd(0.5), t, 0.2)
    elif ty == 'drain':
        d = e['dur']; add(S, crackle(d, 18), t, 0.35)
        for k in range(9): add(S, relay(1.0, 1.4 - k * 0.07), t + k * d / 9, 0.2)
    elif ty == 'steam':
        add(S, hp(noise(e['dur'], rng), 3000) * np.sin(np.pi * t_(e['dur']) / e['dur']) * 0.3, t, 0.25, 0.3)
    elif ty == 'keys':
        for k in range(int(e['dur'] / E16 * 2) + 4): add(S, relay(1.0, 2.2), t - 0.8 + k * E16, 0.12, 0.1)
    elif ty == 'pixels':
        for k, f in enumerate([660, 880, 990, 1320]):
            tt = t_(E16 * 0.8); add(S, np.sign(np.sin(2 * np.pi * f * tt)) * 0.3 * np.exp(-tt / 0.05), t + k * E16 * 0.5, 0.25, 0.4)
    elif ty == 'water':
        d = e['dur']; tt = t_(d); x = bp(noise(d, rng), 600, 5000) * (0.5 + 0.5 * lp(np.abs(noise(d, rng)), 6)) * np.sin(np.pi * tt / d) ** 0.5
        add(S, x * 0.6, t, 0.35, -0.05)
    elif ty == 'refill':
        d = e['dur']
        for k in range(9): add(S, relay(1.0, 0.9 + k * 0.08), t + k * d / 9, 0.25)
        tt = t_(d); add(S, np.sin(2 * np.pi * np.cumsum(200 + 300 * tt / d) / SR) * np.minimum(1, tt / 0.1) * 0.15, t, 0.4)
    elif ty == 'run_light':
        d = e['dur']; tt = t_(d)
        x = bp(noise(d, rng), 2000, 9000) * (tt / d) * 0.3 + np.sin(2 * np.pi * np.cumsum(400 + 1400 * (tt / d) ** 2) / SR) * 0.15 * np.sin(np.pi * tt / d)
        add(S, x, t, 0.5)
    elif ty == 'plop':
        add(S, plop(1.0), t, 0.6); add(S, thump(0.6, 50), t, 0.4)
    elif ty == 'drop':
        if e.get('big'): add(S, plop(1.0, 300, 800), t, 0.8); add(S, drip(1.0, 1800), t + 0.06, 0.25)
        else: add(S, drip(1.0, 2000 + 600 * (e.get('i', 0) % 3)), t, 0.3, (e.get('i', 0) % 2 - 0.5) * 0.4)
    elif ty == 'whip':
        add(S, whoosh(e['dur'] + 0.1), t - 0.03, 0.6, 0.0)
    elif ty == 'cut' and e.get('frag') and b(19) <= t < b(23):
        x = bp(noise(0.05, rng), 1500 + 3000 * rng.random(), 9000) * np.exp(-t_(0.05) / 0.008)
        add(S, x, t, 0.18, (rng.random() - 0.5) * 0.8)
# the clock ticking under the hook and the race; breath at the stop; the ISHA door's failing crackle
for k in range(int(b(2, 2) / E8)): add(S, relay(1.0, 2.0), k * E8, 0.08 if k % 2 else 0.12, -0.3)
for k in range(int((b(23) - b(19)) / E8)): add(S, relay(1.0, 2.0), b(19) + k * E8, 0.07, -0.2)
for k in range(4): add(S, breath(1.0), b(23) + k * 2 * BEAT * 0.5 + 0.05, 0.35)
add(S, breath(1.0, 0.4), b(17, 2) + 0.02, 0.4)
add(S, crackle(b(23) - b(19, 3), 12, 1.0) * np.linspace(0.2, 1.0, n_(b(23) - b(19, 3))), b(19, 3), 0.25, -0.3)
add(S, crackle(b(27, 3) - b(23), 6, 1.0), b(23), 0.18, -0.2)

# ================================================================ ambience
A = np.zeros((2, N))
tt = t_(DUR + 0.5)
def lvl(points):
    """piecewise-linear level over the film: [(t, v), ...]"""
    xs, ys = zip(*points); return np.interp(tt, xs, ys)
def stereo_noise(fn):
    return np.array([fn(np.random.default_rng(s).standard_normal(N)) for s in (11, 12)])
# rain on asphalt: hiss + a bed of tiny ticks + low wash
rain = stereo_noise(lambda x: bp(x, 400, 9000) * 0.5 + lp(x, 300) * 0.4)
ticks = np.zeros((2, N))
for k in range(int(DUR * 220)):
    at = rng.random() * DUR; c = drip(0.3 + rng.random() * 0.7, 2500 + rng.random() * 4500)[:n_(0.03)]
    add(ticks, c, at, 0.05, rng.random() * 2 - 1)
rainL = lvl([(0, 0.0), (0.3, 0.22), (b(4) - 0.05, 0.22), (b(4), 0.0), (b(13, 3), 0.0), (b(14, 2), 1.0), (b(23), 1.0), (b(23) + 0.3, 0.75), (b(28), 0.6),
             (b(36, 2), 0.25), (b(37), 0.0), (DUR + 1, 0.0)])
A += (rain + ticks * 3) * rainL[None, :] * 0.5
# gutters and a drainpipe in the race
gush = stereo_noise(lambda x: lp(x, 900) * (0.6 + 0.4 * lp(np.abs(x), 3)))
A += gush * lvl([(0, 0), (b(16), 0), (b(17), 0.25), (b(23), 0.3), (b(24), 0.12), (b(28), 0.0), (DUR + 1, 0)])[None, :] * 0.5
# the city by day, through glass
city = stereo_noise(lambda x: lp(np.cumsum(x) / 300, 500) * 1.0)
city -= city.mean(axis=1, keepdims=True)
A += city / (np.abs(city).max() + 1e-9) * lvl([(0, 0), (b(4) - 0.01, 0), (b(4), 0.08), (b(13), 0.08), (b(14), 0.05), (b(23), 0.04), (b(23) + 0.2, 0.0), (DUR + 1, 0)])[None, :]
for k in range(6):       # distant cars
    at = b(4) + 1.5 + k * 3.3 + rng.random(); d = 2.4
    x = lp(noise(d, rng), 700) * np.sin(np.pi * t_(d) / d) ** 2
    add(A, x, at, 0.06, -0.8 + 0.3 * k)
# the transformers: 100 Hz with buzzy harmonics; when the music stops, the transformers are left
hum = buzz(DUR + 0.5, 1.0, 100.0, 0.8)[:N]
humL = lvl([(0, 0.0), (0.2, 0.05), (b(4), 0.04), (b(14), 0.04), (b(23), 0.09), (b(24), 0.05), (b(27, 3), 0.11), (b(28), 0.045), (b(37), 0.035), (b(43), 0.035), (DUR, 0.0)])
A += np.array([hum, np.roll(hum, 37)]) * humL[None, :]
# dawn air and a last drip or two
air = stereo_noise(lambda x: lp(x, 2500) * 0.3)
A += air * lvl([(0, 0), (b(37) - 0.1, 0), (b(37) + 0.5, 0.05), (b(44), 0.06), (DUR + 1, 0.06)])[None, :]
for at in (b(37, 1.5), b(39, 2), b(41, 2.5), b(43)): add(A, drip(1.0, 2100), at, 0.12, 0.2)

for name, X in (('_sfx_raw', S), ('_ambience_raw', A)):
    X = X[:, :n_(DUR)]
    sf.write(os.path.join(ROOT, 'stems', name + '.wav'), X.T.astype(np.float32), SR, subtype='FLOAT')
print('sfx + ambience', DUR)
