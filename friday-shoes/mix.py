"""Sound for Friday Shoes — print-shop and street foley + an original synthesized 60s score (vibraphone, marimba, upright bass, conga,
shaker, claps, muted trumpet). No voice. Reads events.json (exported from index.html), writes out/mix.wav (48 kHz stereo).
Run:  "$LIB/.venv/bin/python" mix.py"""
import json, os, sys
import numpy as np, soundfile as sf
LIB = os.environ.get('LIB', '/root/lemo-opuscar')
sys.path.insert(0, LIB)
from core.audio.sfx import SR, bp, lp, hp, add, compress, limit, whoosh, thump, click

HERE = os.path.dirname(os.path.abspath(__file__))
E = json.load(open(os.path.join(HERE, 'events.json')))
EV, DUR = E['ev'], float(E['dur'])
N = int(DUR * SR) + SR
rng = np.random.default_rng(11)
def nz(d): return rng.standard_normal(max(1, int(d * SR)))
def tt(d): return np.arange(int(d * SR)) / SR
def env(n, a, r): e = np.ones(n); a = min(n, int(a * SR)); r = min(n - a, int(r * SR)); e[:a] = np.linspace(0, 1, a) if a else 1; e[n - r:] = np.linspace(1, 0, r) if r else 1; return e
mtof = lambda m: 440 * 2 ** ((m - 69) / 12)
BEAT = 0.5; BAR = 2.0

# ---------------- instruments ----------------
def vibe(m, d=1.6, v=1.0, bowed=False):
    f = mtof(m); x = tt(d)
    trem = 1 + .25 * np.sin(2 * np.pi * 5.2 * x)
    tone = np.sin(2 * np.pi * f * x) + .25 * np.sin(2 * np.pi * f * 4 * x) * np.exp(-x / .2) + .08 * np.sin(2 * np.pi * f * 10 * x) * np.exp(-x / .05)
    e = (np.minimum(1, x / .35) * np.exp(-np.maximum(0, x - d * .6) / .3)) if bowed else np.exp(-x / .9)
    return tone * e * trem * v * .3 * env(len(x), .002, .05)
def marimba(m, v=1.0):
    f = mtof(m); x = tt(.5)
    return (np.sin(2 * np.pi * f * x) * np.exp(-x / .16) + .4 * np.sin(2 * np.pi * f * 3.93 * x) * np.exp(-x / .03)) * v * .32
def bass(m, d=.45, v=1.0):
    f = mtof(m); x = tt(d)
    y = np.sin(2 * np.pi * f * x) + .45 * np.sin(4 * np.pi * f * x) + .2 * np.sin(6 * np.pi * f * x)
    return lp(y, 900) * np.exp(-x / .35) * env(len(x), .006, .04) * v * .42
def conga(hi=True, v=1.0):
    x = tt(.22); f0 = 330 if hi else 220
    ph = 2 * np.pi * np.cumsum(f0 * (1 + .5 * np.exp(-x / .01))) / SR
    return (np.sin(ph) * np.exp(-x / .09) + bp(nz(.22), 800, 3000) * np.exp(-x / .01) * .3) * v * .3
def shaker(v=1.0):
    x = tt(.06); return hp(nz(.06), 5000) * np.sin(np.pi * x / .06) ** 2 * v * .07
def clap(v=1.0):
    out = np.zeros(int(.2 * SR))
    for k, dt in enumerate([0, .008, .017, .026]):
        b = bp(nz(.15), 900, 2600) * np.exp(-tt(.15) / (.008 if k < 3 else .05)); i = int(dt * SR); out[i:i + len(b)] += b[:len(out) - i]
    return out * v * .22
def trumpet(m, d=.18, v=1.0):
    f = mtof(m); x = tt(d); saw = 2 * ((x * f) % 1) - 1
    return bp(saw, 700, 3200) * env(len(x), .012, .06) * v * .22
def drone(m, d, v=1.0):
    f = mtof(m); x = tt(d)
    return (np.sin(2 * np.pi * f * x) + .3 * np.sin(4 * np.pi * f * x)) * env(len(x), .3, .4) * v * .25

mu = np.zeros((N, 2))
def put(sig, t, g=1.0, pan=0.0):
    if t * SR < N: add(mu, sig, t, g, pan)

# harmony: C minor detective (Cm / Ab7 / G7), the stakeout climbs, the reveal turns to Eb major, the end on Ab add9
DET = [(36, [60, 63, 67, 70]), (44, [60, 63, 66, 68]), (43, [59, 62, 65, 67]), (36, [60, 63, 67, 70])]
WARM = [(39, [63, 67, 70, 74]), (44, [60, 63, 67, 72]), (41, [60, 65, 68, 72]), (46, [62, 65, 70, 74])]

def groove(t0, t1, chords, claps=True, mar=True, vib=False, intensity=1.0, walk=True, half=False):
    bars = int(round((t1 - t0) / BAR))
    for b in range(bars):
        t = t0 + b * BAR; root, ch = chords[b % len(chords)]
        wk = [root, root + 3, root + 5, root + 6] if b % 2 == 0 else [root + 7, root + 5, root + 3, root + 1]
        if walk:
            for k in range(4): put(bass(wk[k]), t + k * BEAT, intensity)
        else:
            put(bass(root, 1.8, .8), t, intensity)
        sub = 2 if half else 1
        for k in range(8 // sub): put(shaker(.9 if k % 2 else .6), t + k * BEAT / 2 * sub, intensity, .4)
        for dt, hi in [(0, False), (.75, True), (1.0, True), (1.5, False), (1.75, True)]: put(conga(hi), t + dt, intensity * .9, -.35)
        if claps:
            for k in (1, 3): put(clap(), t + k * BEAT, intensity, .1)
        if mar:
            pat = [ch[0], ch[2], ch[1], ch[3], ch[2], ch[1], ch[0] + 12, ch[2]]
            for k in range(8):
                if k in (2, 5): continue
                put(marimba(pat[k], .7), t + k * BEAT / 2, intensity, .25)
        if vib: put(vibe(ch[0], 2.0, .5, bowed=True) + vibe(ch[2], 2.0, .4, bowed=True), t, .9, -.3)

# Friday 1 (0–7): the rack prints itself — vibe stabs, then the detective walk
put(vibe(60, 1.4) + vibe(63, 1.4) + vibe(67, 1.4), 0.0, .8, -.2)
put(trumpet(72, .14) + trumpet(75, .14), 2.5, 1.1, .1)
groove(3.0, 7.0, DET, claps=False, mar=False)
for t, m in [(3.25, 72), (3.5, 70), (4.25, 67), (5.0, 68), (5.25, 67), (6.25, 63)]: put(trumpet(m, .2, .9), t, .9, .15)
# Friday 2 (7–14): same walk, marimba enters
groove(7.0, 14.0 + 1.0, DET, claps=False)
for t, m in [(12.25, 72), (12.5, 70), (13.0, 67), (13.25, 66)]: put(trumpet(m, .2, .9), t, .9, .15)
# Friday 3 (15–19): the stakeout — half-time, hushed, vibe held
groove(15.0, 19.0, DET, claps=False, mar=False, vib=True, intensity=.8, half=True)
# STAKE montage (19–22): marimba climbs in sixteenths
for k in range(24): put(marimba(60 + (k * 2) % 24 + (k // 12) * 3, .9), 19.0 + k * .125, 1, -.4 + .03 * k)
for k in range(6): put(bass(36 + k, .4), 19.0 + k * .5)
for k in range(12): put(shaker(1), 19.0 + k * .25, 1, .4)
# grab + realisation (22–24.5): a stab and a held pedal
put(trumpet(75, .3) + trumpet(78, .3), 22.6, 1.2)
put(drone(31, 1.9, .6), 22.6)
# the chase (24.5–28.5): double time
for k in range(16):
    put(bass([36, 48, 39, 46][k % 4], .22), 24.5 + k * .25)
    put(conga(k % 2 == 0, 1.0), 24.5 + k * .25, 1, -.3)
for k in range(32): put(shaker(1), 24.5 + k * .125, 1, .4)
for k in range(8): put(clap(), 24.75 + k * .5, 1, .1)
for k, m in enumerate([67, 68, 70, 72, 74, 75, 77, 79]): put(trumpet(m, .16), 24.5 + k * .5, 1, .1)
# 28.5–29.3 silence (gate below); reveal (29.3–36): a bowed vibe, Eb major opens
for t, ms in [(29.3, [63, 67, 70]), (31.3, [60, 63, 67]), (33.3, [56, 60, 63, 67]), (35.0, [58, 62, 65])]:
    for m in ms: put(vibe(m + 12, 2.2, .4, bowed=True), t, .9, -.2)
for t, m in [(29.3, 39), (31.3, 36), (33.3, 32), (35.0, 34)]: put(bass(m, 1.9, .5), t)
for t, m in [(30.0, 75), (30.8, 74), (31.6, 70), (33.6, 72), (34.4, 67), (35.4, 70)]: put(vibe(m, 1.8, .6), t, .9, .15)
# Friday 4 (36–46): the warm groove
groove(36.0, 46.0, WARM, vib=True)
for t, m in [(40.0, 75), (40.5, 74), (41.0, 70), (42.0, 72), (42.5, 70), (43.0, 67), (44.0, 74), (44.5, 75), (45.0, 79)]: put(vibe(m, 1.4, .6), t, .9, .2)
# the wall (46–52): an arpeggio climbs as it pulls out
ARP = [51, 55, 58, 62, 63, 67, 70, 74, 75, 79, 82, 86]
for k, m in enumerate(ARP): put(marimba(m, .6), 46.3 + k * .45, .9, -.4 + .07 * k); put(vibe(m, .9, .3), 46.3 + k * .45, .9, -.4 + .07 * k)
for k in range(3): put(bass([39, 44, 46][k], 1.9, .55), 46.0 + k * BAR)
for k in range(24): put(shaker(.5), 46.0 + k * .25, .8, .4)
# end (52–56): Ab add9
for m in [56, 60, 63, 67, 70, 72]: put(vibe(m, 3.8, .55), 52.0, 1.0, (m - 63) / 30)
put(bass(32, 3.5, .6), 52.0)
put(trumpet(72, .22, .8) + trumpet(75, .22, .7), 52.0, .8)

# ---------------- foley: the print shop ----------------
fo = np.zeros((N, 2))
def stamp(v=1.0):
    th = thump(v=1.0, f=92)[:int(.22 * SR)] * .55
    sl = hp(nz(.05), 1000) * np.exp(-tt(.05) / .01) * .35
    o = np.zeros(len(th)); o += th; o[:len(sl)] += sl; return o * v
def snap(v=1.0): x = tt(.04); return (hp(nz(.04), 2500) * np.exp(-x / .005) * .5 + np.sin(2 * np.pi * 1900 * x) * np.exp(-x / .006) * .2) * v
def flick(v=1.0): return bp(nz(.05), 1800, 7000) * np.exp(-tt(.05) / .01) * .45 * v
def buzz(d):
    x = tt(d); gate = (np.sin(2 * np.pi * 6 * x) > -.2).astype(float); gate = lp(gate, 60)
    tone = np.sign(np.sin(2 * np.pi * 165 * x)) * .5 + np.sin(2 * np.pi * 330 * x) * .3
    return lp(tone, 1200) * gate * env(len(x), .01, .05) * .2
def page(): x = tt(.4); return bp(nz(.4), 1500, 6500) * (np.abs(lp(nz(.4), 25)) * 5) ** 1.5 * env(len(x), .05, .2) * .05
def crackle(d):
    x = nz(d); g = (rng.random(len(x)) > .9993).astype(float)
    return (bp(g, 1500, 6000) * 3 + lp(nz(d), 300) * .1) * env(len(x), d * .8, .2) * .25
def sizzle(d): x = tt(d); return hp(nz(d), 3500) * (.6 + .4 * np.abs(lp(nz(d), 12)) * 6) * env(len(x), .05, .3) * .06
def sock(v=1.0): x = tt(.09); return lp(nz(.09), 700) * np.exp(-x / .025) * .35 * v
def flop(v=1.0): x = tt(.08); return (bp(nz(.08), 300, 1800) * np.exp(-x / .015) + np.sin(2 * np.pi * 140 * x) * np.exp(-x / .02) * .4) * .4 * v
def drop(): return thump(v=.5, f=140)[:int(.18 * SR)] * .5
def grab(): x = tt(.25); return bp(nz(.25), 600, 3000) * env(len(x), .01, .15) * .3
for e in EV:
    t, ty, v, pan = e['t'], e['type'], e.get('v', 1.0), e.get('pan', 0.0)
    if ty == 'stamp': add(fo, stamp(.5 * v), t, 1, pan)
    elif ty == 'snap': add(fo, snap(.9 * v), t, 1, (rng.random() - .5) * .6)
    elif ty == 'plate': add(fo, stamp(.55) * (1 + .12 * e['k']), t, 1, -.3 + .2 * e['k'])
    elif ty == 'tap': add(fo, click(pitch=.7, v=.35), t, 1, 0)
    elif ty == 'pull': add(fo, lp(whoosh(e['d'], 1.0), 2600) * .16, t, 1, 0)
    elif ty == 'copy': add(fo, stamp(.4 * v), t, 1, pan)
    elif ty == 'flick': add(fo, flick(v), t, 1, .2)
    elif ty == 'sizzle': add(fo, sizzle(e['d']), t, 1, 0)
    elif ty == 'sock': add(fo, sock(), t, 1, (rng.random() - .5) * .4)
    elif ty == 'flop': add(fo, flop(), t, 1, (rng.random() - .5) * .4)
    elif ty == 'drop': add(fo, drop(), t, 1, 0)
    elif ty == 'grab': add(fo, grab(), t, 1, .1)
room = lp(rng.standard_normal(N), 400) * .004
fo += np.stack([room, np.roll(room, 911)], 1)

# ---------------- mix ----------------
t_ = np.arange(N) / SR
# silences: music out for the held note and after the slam until the flip (28.46–30.0)
gate = np.ones(N)
for a, b in [(28.5, 29.3)]: gate[(t_ >= a) & (t_ < b)] = 0
gate = np.convolve(gate, np.ones(480) / 480, 'same')
mu *= gate[:, None]
# low-end balance + light bus compression
for c in range(2): mu[:, c] = hp(mu[:, c], 35)
mix = mu * .9 + fo * 1.0
for c in range(2): mix[:, c] = compress(mix[:, c], thr=.3, ratio=2.5)
pk = np.abs(mix).max(); mix = mix / pk * .8
rms = np.sqrt(np.mean(mix ** 2)); ceil = min(.95, rms * 10 ** (11 / 20))
for c in range(2): mix[:, c] = limit(mix[:, c], ceil=ceil)
mix = mix[:int(DUR * SR)]
fade = int(1.2 * SR); mix[-fade:] *= np.linspace(1, 0, fade)[:, None]
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
sf.write(os.path.join(HERE, 'out', 'mix.wav'), mix.astype(np.float32), SR)
print('mix ok', mix.shape, 'peak', float(np.abs(mix).max()))
