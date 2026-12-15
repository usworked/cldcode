"""Sound for 11:50 — print-shop foley + an original synthesized 60s score (vibraphone, marimba, upright bass, conga,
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

# harmony: D dorian groove (Dm7 / G7), the pull (Bb / A), the book (F / C / Dm / Bb), the end (F add9)
GROOVE = [(50, [62, 65, 69, 72]), (55, [59, 62, 65, 67])]
PULL = [(46, [62, 65, 70, 74]), (45, [61, 64, 69, 73])]

# hook 0–4
put(vibe(62, 1.4) + vibe(65, 1.4) + vibe(69, 1.4), 0.0, .8, -.2)
put(vibe(74, 1.0, .8), 1.5, .7, .3)
put(trumpet(74, .14) + trumpet(77, .14), 3.35, 1.2, .1)
put(bass(38, .9), 3.35, .8)

def groove(t0, t1, chords, claps=True, mar=True, vib=False, intensity=1.0):
    bars = int(round((t1 - t0) / BAR))
    for b in range(bars):
        t = t0 + b * BAR; root, ch = chords[b % len(chords)]
        walk = [root, root + 7, root + 12, root + 10] if b % 2 == 0 else [root, root + 3, root + 5, root + 7]
        for k in range(4): put(bass(walk[k] - 12 if walk[k] > 52 else walk[k]), t + k * BEAT, intensity)
        for k in range(8): put(shaker(.9 if k % 2 else .6), t + k * BEAT / 2, intensity, .4)
        for k, (dt, hi) in enumerate([(0, False), (.75, True), (1.0, True), (1.5, False), (1.75, True)]): put(conga(hi), t + dt, intensity, -.35)
        if claps:
            for k in (1, 3): put(clap(), t + k * BEAT, intensity, .1)
        if mar:
            pat = [ch[0], ch[2], ch[1], ch[3], ch[2], ch[1], ch[0] + 12, ch[2]]
            for k in range(8):
                if k in (2, 5): continue
                put(marimba(pat[k], .8), t + k * BEAT / 2, intensity, .25)
        if vib: put(vibe(ch[0], 2.0, .6, bowed=True) + vibe(ch[2], 2.0, .5, bowed=True), t, .9, -.3)

groove(4.0, 16.0, GROOVE)
groove(16.0, 20.0, GROOVE, vib=True)
groove(20.0, 24.0, PULL, vib=True, intensity=1.1)
# the pull 24–27.5: bass pedal on A, heartbeat conga, bowed vibe cluster
for k in range(7): put(bass(33, .5, 1.0), 24.0 + k * BEAT); put(conga(False, .7), 24.0 + k * BEAT + .25, 1, -.3)
put(vibe(70, 3.5, .7, bowed=True) + vibe(69, 3.5, .6, bowed=True) + vibe(64, 3.5, .5, bowed=True), 24.0, 1.0)
# near silence 27.5–28.46: one held low note, very quiet
put(drone(33, 0.96, .35), 27.5, 1.0)
# the book 30–40: bass pedal + a soft vibraphone melody, no drums
for k, m in enumerate([41, 41, 36, 38, 34]):
    put(bass(m, 1.9, .55), 30.0 + k * BAR)
MEL = [(30.6, 69), (31.4, 72), (32.2, 74), (33.0, 72), (34.0, 69), (35.0, 67), (35.6, 69), (36.4, 65), (38.0, 62), (38.8, 65), (39.4, 69)]
for t, m in MEL: put(vibe(m, 2.2, .7), t, .9, .15)
for t, ms in [(30.0, [53, 57, 60]), (32.0, [55, 60, 64]), (34.0, [53, 57, 62]), (36.0, [50, 53, 57]), (38.0, [46, 50, 53])]:
    for m in ms: put(vibe(m + 12, 2.0, .35, bowed=True), t, .8, -.2)
# the wall 40–46: shaker back, a vibraphone arpeggio climbing as the wall pulls out
for k in range(24): put(shaker(.5), 40.0 + k * .25, .8, .4)
ARP = [53, 57, 60, 64, 65, 69, 72, 76, 77, 81, 84, 88]
for k, m in enumerate(ARP): put(marimba(m, .6), 40.4 + k * .45, .9, -.4 + .07 * k); put(vibe(m, .9, .3), 40.4 + k * .45, .9, -.4 + .07 * k)
for k in range(3): put(bass([41, 36, 41][k], 1.9, .55), 40.0 + k * BAR)
# end 46–50: the final chord
for m in [53, 57, 60, 64, 67, 72]: put(vibe(m, 3.8, .55), 46.75, 1.0, (m - 62) / 30)
put(bass(29, 3.0, .6), 46.75)
put(trumpet(72, .22, .8) + trumpet(77, .22, .7), 46.75, .8)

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
for e in EV:
    t, ty, v, pan = e['t'], e['type'], e.get('v', 1.0), e.get('pan', 0.0)
    if ty == 'stamp': add(fo, stamp(.5 * v), t, 1, pan)
    elif ty == 'snap': add(fo, snap(.9 * v), t, 1, (rng.random() - .5) * .6)
    elif ty == 'plate': add(fo, stamp(.55) * (1 + .12 * e['k']), t, 1, -.3 + .2 * e['k'])
    elif ty == 'buzz': add(fo, buzz(e['d']), t, 1, 0)
    elif ty == 'tap': add(fo, click(pitch=.7, v=.35), t, 1, 0)
    elif ty == 'key': add(fo, click(pitch=1.2, v=.22), t, 1, .2)
    elif ty == 'pull': add(fo, lp(whoosh(e['d'], 1.0), 2600) * .16, t, 1, 0)
    elif ty == 'copy': add(fo, stamp(.4 * v), t, 1, pan)
    elif ty == 'flick': add(fo, flick(v), t, 1, .2)
    elif ty == 'crackle': add(fo, crackle(e['d']), t, 1, -.1)
    elif ty == 'slam':
        add(fo, stamp(1.5), t, 1, 0); add(fo, lp(nz(.7), 180) * env(int(.7 * SR), .004, .6) * .5, t, 1, 0)
    elif ty == 'page': add(fo, page(), t, 1, .1)
    elif ty == 'thud': add(fo, thump(v=.5, f=120)[:int(.2 * SR)] * .5, t, 1, 0)
room = lp(rng.standard_normal(N), 400) * .004
fo += np.stack([room, np.roll(room, 911)], 1)

# ---------------- mix ----------------
t_ = np.arange(N) / SR
# silences: music out for the held note and after the slam until the flip (28.46–30.0)
gate = np.ones(N)
for a, b in [(28.4, 30.0)]: gate[(t_ >= a) & (t_ < b)] = 0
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
