"""FIVE — score and foley, all synthesized (numpy). 105 BPM, 16 beats, written as a seamless loop:
every tail that runs past the end is folded back onto the start. Reads the cue list from events.json."""
import json, os, sys
import numpy as np
import soundfile as sf
from scipy.signal import fftconvolve

LIB = os.environ.get('LIB', '/root/lemo-opuscar')
sys.path.insert(0, os.path.join(LIB, 'core', 'audio'))
import sfx
from sfx import SR, t_, env_exp, bp, lp, hp, noise, norm

HERE = os.path.dirname(os.path.abspath(__file__))
EVD = json.load(open(os.path.join(HERE, 'events.json')))
BPM, BEATS = 105, 16
BT = 60 / BPM
DUR = BEATS * BT
N = int(round(DUR * SR))
rng = np.random.default_rng(105)

def bus(): return np.zeros((N, 2))
def put(buf, x, at, gain=1.0, pan=0.0):
    """add with wrap-around, so the loop is seamless"""
    s = int(round(at * SR)) % N
    l, r = np.cos((pan + 1) * np.pi / 4) * 1.414, np.sin((pan + 1) * np.pi / 4) * 1.414
    i = 0
    while i < len(x):
        k = min(len(x) - i, N - s)
        buf[s:s + k, 0] += x[i:i + k] * gain * l; buf[s:s + k, 1] += x[i:i + k] * gain * r
        i += k; s = 0
def mtof(m): return 440 * 2 ** ((m - 69) / 12)
def B(b): return b * BT

# ------------------------------------------------------------------ instruments
def kick(v=1.0):
    d = .32; tt = t_(d); f = 48 + 110 * np.exp(-tt / .03)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * env_exp(d, .11) + hp(noise(d), 3000) * env_exp(d, .002) * .25
    return np.tanh(x * 1.6) * v
def clap(v=1.0):
    d = .25; out = np.zeros(int(d * SR))
    for k, off in enumerate([0, .009, .018]):
        s = int(off * SR); n = bp(noise(d - off), 900, 2600) * env_exp(d - off, .012 if k < 2 else .07); out[s:s + len(n)] += n[:len(out) - s]
    return norm(out + np.sin(2 * np.pi * 190 * t_(d)) * env_exp(d, .03) * .3) * v
def hat(v=1.0, open_=False):
    d = .2 if open_ else .05; return norm(hp(noise(d), 7000) * env_exp(d, .05 if open_ else .012)) * v
def sub(m, d, v=1.0):
    tt = t_(d); f = mtof(m)
    x = np.sin(2 * np.pi * f * tt) + .35 * np.sin(4 * np.pi * f * tt) + .18 * np.sin(6 * np.pi * f * tt)   # harmonics so it speaks on small speakers
    e = np.minimum(1, tt / .008) * np.minimum(1, (d - tt) / .04) * (0.75 + .25 * np.exp(-tt / .15))
    return np.tanh(x * e * 1.3) * v
def pluck(m, d=.5, v=1.0, bright=.5):
    """Karplus–Strong string, numpy-vectorised by periods"""
    f = mtof(m); P = max(2, int(round(SR / f))); n = int(d * SR)
    buf = rng.uniform(-1, 1, P); buf = lp(buf, 1500 + bright * 6000) if P > 16 else buf
    out = np.zeros(n + P); out[:P] = buf
    for i in range(P, n + P, P):
        prev = out[i - P:i]; nxt = .5 * (prev + np.roll(prev, 1)) * .996
        out[i:i + P] = nxt[:min(P, n + P - i)]
    x = out[:n] * np.minimum(1, (d - t_(d)) / .03)
    return norm(x) * v
def bell(m, v=1.0, d=2.2):
    tt = t_(d); f = mtof(m)
    mod = np.sin(2 * np.pi * f * 3.5 * tt) * 2.2 * env_exp(d, .5)
    x = np.sin(2 * np.pi * f * tt + mod) * env_exp(d, .8) + .3 * np.sin(2 * np.pi * f * 2.0 * tt) * env_exp(d, .3)
    return norm(x * np.minimum(1, tt / .002)) * v
def pad(ms, d, v=1.0):
    tt = t_(d); x = np.zeros_like(tt)
    for m in ms:
        for det in (-.07, .0, .08):
            ph = rng.random(); x += 2 * ((tt * mtof(m + det) + ph) % 1) - 1
    x = lp(x, 1400, 2); e = np.sin(np.pi * np.minimum(1, tt / d)) ** 1.5
    return norm(x * e) * v

# ------------------------------------------------------------------ score (Dm9 · Bbmaj7 · Gm7 · A7sus→A7, a bar each)
music = bus(); drums = bus()
CH = [[50, 53, 57, 60, 64], [46, 50, 53, 57, 62], [43, 46, 50, 53, 57], [45, 50, 52, 55, 57]]
ROOT = [38, 34, 31, 33]
DROP = (10.0, 11.5)                                   # the near-silence before he shuts the laptop
def live(b): return not (DROP[0] <= b % BEATS < DROP[1])
for bar in range(4):
    b0 = bar * 4
    for kb in (0, 1.75, 2.5):
        if live(b0 + kb): put(drums, kick(), B(b0 + kb), .42)
    for cb in (1, 3):
        if live(b0 + cb): put(drums, clap(), B(b0 + cb), .45, .1)
    for h in range(8):
        hb = b0 + h * .5 + (.04 if h % 2 else 0)       # a little swing
        if live(hb): put(drums, hat(open_=(h == 7)), B(hb), .16 if h % 2 else .22, .35)
    # bass: root, octave, root, fifth (syncopated)
    r = ROOT[bar]
    for (kb, dm, dd) in ((0, 0, 1.3), (1.5, 12, .45), (2.5, 0, .7), (3.5, 7, .45)):
        if live(b0 + kb): put(music, sub(r + dm, B(dd)), B(b0 + kb), .2)
    # pluck arpeggio, eighths, up-and-down through the chord
    ch = CH[bar]; order = [0, 2, 4, 3, 1, 3, 4, 2]
    if bar == 3: order = [0, 2, 4, 3, 4, 2, 1, 0]
    for i, o in enumerate(order):
        pb = b0 + i * .5
        if live(pb): put(music, pluck(ch[o] + 12, .55, 1, .45 + .1 * (i % 2)), B(pb), .32 if i % 2 else .4, -.3 + .6 * (i % 2))
put(music, pad([57, 62, 64, 67], B(4.2)), B(11.6), .22)     # swell under Isha, resolving round to Dm
# prayer chimes: a rising arpeggio D5 F5 A5 C6 D6
CHIME = [74, 77, 81, 84, 86]
# ------------------------------------------------------------------ foley from the picture's cue list
fol = bus(); bed = bus()
def scrape(v=1.0):           # palette knife dragged across the window
    d = .42; tt = t_(d); n = noise(d); out = np.zeros_like(n)
    for i in range(0, len(n), 480):
        hi = min(len(n), i + 480); f = 1800 + 2600 * i / len(n); out[i:hi] = bp(n[max(0, i - 2000):hi], f * .6, f * 1.4)[-(hi - i):]
    grit = (rng.random(len(n)) > .985) * rng.standard_normal(len(n)) * 2
    return norm((out + hp(grit, 2500) * .4) * np.sin(np.pi * tt / d) ** .7) * v
def alarm(v=1.0):
    d = B(.62); tt = t_(d); sq = np.sign(np.sin(2 * np.pi * 180 * tt)); am = (np.sin(2 * np.pi * 28 * tt) > 0) * ((tt * 8) % 1 < .6)
    return lp(sq * am, 2500) * .6 * v
def cloth(v=1.0): d = .22; return norm(bp(noise(d), 1500, 6000) * np.sin(np.pi * t_(d) / d) ** 2) * v
def keys(v=1.0):
    out = np.zeros(int(B(.5) * SR))
    for k in range(3):
        c = sfx.click(.55 + rng.random() * .2, .5 + rng.random() * .4); s = int(k * B(.5) / 3 * SR); out[s:s + len(c)] += c[:len(out) - s]
    return out * v
def thud(v=1.0):
    x = sfx.thump(1, 62) * .9; c = cloth(.5); x[:len(c)] += c
    return x * v
def laptop_clap(v=1.0):
    d = .3; tt = t_(d)
    return norm(hp(noise(d), 800) * env_exp(d, .008) + np.sin(2 * np.pi * 140 * tt) * env_exp(d, .04) * .8) * v
def chair(v=1.0): d = .3; tt = t_(d); return norm(bp(noise(d), 300, 1800) * (np.abs(np.sin(2 * np.pi * 31 * tt)) ** 2) * np.sin(np.pi * tt / d)) * v
def breath(v=1.0): d = B(1.4); tt = t_(d); return norm(bp(noise(d), 500, 2400) * np.sin(np.pi * tt / d) ** 3) * v
def tick(v=1.0): d = .05; return norm(hp(noise(d), 4000) * env_exp(d, .003) + np.sin(2 * np.pi * 3100 * t_(d)) * env_exp(d, .01)) * v

for e in EVD['ev']:
    T, ty = e['t'], e['type']
    if ty == 'chime': put(music, bell(CHIME[e['k']], d=2.0), T, .5, -.2 + .1 * e['k'])
    elif ty == 'scrape': put(fol, scrape(), T, .38, -.45)
    elif ty == 'alarm': put(fol, alarm(), T, .3, .4)
    elif ty == 'jolt': put(fol, chair(), T, .4, .3)
    elif ty == 'chair': put(fol, chair(), T, .35, .3)
    elif ty == 'step': put(fol, sfx.step(.6), T, .25, 0)
    elif ty == 'cloth': put(fol, cloth(), T, .3, -.1)
    elif ty == 'thud': put(fol, thud(), T, .7, -.15)
    elif ty == 'keys': put(fol, keys(), T, .35, .35)
    elif ty == 'whoosh': put(fol, sfx.whoosh(B(.3)), T - .05, .45, 0)
    elif ty == 'tick': put(fol, tick(), T, .3, .2)
    elif ty == 'heart': put(fol, hp(sfx.heartbeat(), 40), T, .4, 0)
    elif ty == 'breath': put(fol, breath(), T, .25, 0)
    elif ty == 'clap': put(fol, laptop_clap(), T, .95, .25); put(drums, kick(1.1), T, .9); put(music, bell(86, d=1.6), T, .25, .3)
    elif ty == 'salam': put(fol, cloth(.7), T, .22, .3 if e['b'] < 15.6 else -.3)

# ------------------------------------------------------------------ beds: room hiss everywhere; birds at dawn, crickets at night
hiss = lp(hp(noise(DUR), 200), 3000) * .02
put(bed, hiss, 0, 1, 0)
for i in range(6):                      # dawn birds, synth chirps
    d = .12; tt = t_(d); f = 3200 + 1600 * np.sin(np.pi * tt / d) + rng.random() * 500
    put(bed, np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * tt / d) ** 2, B(.2 + i * .42), .06, -.6 + rng.random() * .4)
for i in range(10):                     # night crickets
    d = .18; tt = t_(d)
    put(bed, np.sin(2 * np.pi * 4600 * tt) * (np.sin(2 * np.pi * 34 * tt) > 0) * np.sin(np.pi * tt / d), B(13.2 + i * .28), .035, .5 - rng.random() * .3)

# ------------------------------------------------------------------ mix: music ducked under the drop, short room reverb, folded tail
def reverb(x, tail=1.1, wet=.18):
    ir_t = t_(tail); ir = rng.standard_normal((len(ir_t), 2)) * np.exp(-ir_t / .28)[:, None]; ir[:, 0] = lp(ir[:, 0], 5000); ir[:, 1] = lp(ir[:, 1], 5000)
    y = np.stack([fftconvolve(x[:, c], ir[:, c]) for c in (0, 1)], 1)
    folded = y[:N].copy(); rest = y[N:]
    for i in range(0, len(rest), N): folded[:len(rest[i:i + N])] += rest[i:i + N]
    return x + folded / np.abs(ir).sum(0).max() * 40 * wet
tt = np.arange(N) / SR
duck = 1 - np.clip((tt - B(DROP[0])) / .04, 0, 1) * (1 - np.clip((tt - B(DROP[1]) + .01) / .01, 0, 1)) * .985   # digital near-zero, then slam back
bedduck = 1 - (duck < 1) * .6
mix = (drums * .9 + reverb(music, wet=.22)) * duck[:, None] + reverb(fol, wet=.12) + bed * bedduck[:, None]
# low-end balance check (20–120 Hz vs the rest)
lo = lp(mix.mean(1), 120, 4); hi_ = hp(mix.mean(1), 120, 4)
print(f'low/high energy: {10*np.log10((lo**2).mean()/(hi_**2).mean()):.1f} dB')
mix = mix / np.abs(mix).max() * .89
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
sf.write(os.path.join(HERE, 'out', 'mix.wav'), mix.astype(np.float32), SR, subtype='FLOAT')
# a 4x looped preview so the seam can be heard
sf.write(os.path.join(HERE, 'out', 'mix_loop4.wav'), np.tile(mix, (4, 1)).astype(np.float32), SR, subtype='FLOAT')
print('out/mix.wav', round(DUR, 4), 's')
