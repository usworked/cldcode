"""FORTRESS — original score. A minor, 96 bpm, boom-bap. Chords Am-F-C-G; a 4-bar hook on pizzicato strings,
piano and glockenspiel. Builds in sections that match the acts. Silence from 264.0 to 267.5 s holds only a heartbeat.
Then the hit, the last chorus, strings alone, and one piano note."""
import sys, os
sys.path.insert(0, '.')
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt
from core.audio import sampler as S
from core.audio.sfx import SR, add, heartbeat
OUT = os.path.dirname(os.path.abspath(__file__)); S.seed(5); rng = np.random.default_rng(5)
BPM = 96; B = 60 / BPM; BAR = 4 * B; DUR = 300.0; N = int(DUR * SR)
mix = np.zeros((N, 2), np.float32)
A2, A3, A4, A5, DROP, KEY, OUTRO, SCRAPE = 36, 84, 144, 192, 264, 267.5, 285, 290.3
def T(d): return np.arange(int(d * SR)) / SR
def lpf(x, f): return sosfilt(butter(2, f, 'low', fs=SR, output='sos'), x)
def hpf(x, f): return sosfilt(butter(2, f, 'high', fs=SR, output='sos'), x)

def kick(v=1.):
    t = T(.5); f = 45 + 95 * np.exp(-t / .045); ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.sin(ph) * np.exp(-t / .28) + .5 * np.exp(-t / .004) * rng.standard_normal(len(t)) * .3
    return (np.tanh(x * 1.8) * .9 * v).astype(np.float32)
def sub(f0, d, v=.6, glide=None):
    t = T(d); f = np.full(len(t), f0) if glide is None else f0 * (glide / f0) ** np.clip(t / .12, 0, 1)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR); env = np.minimum(1, t / .01) * np.minimum(1, (d - t) / .05)
    return (np.tanh(x * 1.4) * env * v).astype(np.float32)
def riser(d, v=.4):
    t = T(d); x = rng.standard_normal(len(t)); y = np.zeros_like(x); n = 40
    for i in range(n):
        a, b = int(i * len(t) / n), int((i + 1) * len(t) / n); f = 300 * (40 ** (i / n))
        y[a:b] = hpf(x[a:b], min(f, 18000))
    return (y * (t / d) ** 2 * v).astype(np.float32)
KIT = {}
def hit(name, var, v, d=None):
    key = (name, var, round(v, 2), d)
    if key not in KIT: KIT[key] = S.hit(name, var, v, d)
    return KIT[key]
def note(inst, p, d, v, **k): return S.note(inst, S.midi(p) if isinstance(p, str) else p, d, vel=v, **k)

CH = [('A', ['A3', 'C4', 'E4'], 'A1'), ('F', ['F3', 'A3', 'C4'], 'F1'), ('C', ['G3', 'C4', 'E4'], 'C2'), ('G', ['G3', 'B3', 'D4'], 'G1')]
HOOK = [  # (beat offset in 8ths, pitch) over 4 bars = 32 eighths
    [(0, 'E5'), (2, 'C5'), (3, 'E5'), (4, 'A5'), (5, 'G5'), (6, 'E5')],
    [(0, 'F5'), (2, 'E5'), (3, 'C5'), (4, 'A4'), (6, 'C5')],
    [(0, 'G5'), (2, 'E5'), (3, 'G5'), (4, 'C6'), (5, 'B5'), (6, 'G5')],
    [(0, 'B5'), (1, 'A5'), (2, 'G5'), (3, 'E5'), (4, 'D5'), (6, 'B4')]]
def oct_(p, k): return p[:-1] + str(int(p[-1]) + k)

def bar_at(b):
    t0 = b * BAR; c = b % 4; name, triad, root = CH[c]; sec = t0
    silent = DROP - .02 <= t0 < KEY
    if silent or t0 >= SCRAPE: return
    lvl = 0 if t0 < A2 else 1 if t0 < A3 else 2 if t0 < A4 else 3 if t0 < A5 else 4 if t0 < DROP else 5 if t0 < OUTRO else 6
    hookv = [.0, .45, .55, .7, .8, .85, .5][lvl]
    # --- drums
    if lvl >= 1 and lvl != 6:
        for k in range(4):
            tk = t0 + k * B
            if tk >= DROP and tk < KEY: continue
            if k in (0, 2) or (lvl >= 3 and k == 3 and b % 2): add(mix, kick(1. if lvl >= 3 else .85), tk, .9, 0)
            if k == 2 and lvl >= 2: add(mix, kick(.6), tk + B * .75, .6, 0)
            if k in (1, 3): add(mix, hit('snare', 0, .9), tk, .55, .05); add(mix, hit('claps', 0, .8), tk + .005, .35 if lvl >= 2 else .2, -.05)
        div = 4 if lvl >= 4 else 2
        for k in range(4 * div):
            tk = t0 + k * B / div
            if tk >= DROP and tk < KEY: continue
            add(mix, hit('hihat', 0, .5 if k % 2 else .7, .07), tk + (B / div * .12 if k % 2 else 0), .22 if k % 2 else .3, .3)
        if lvl >= 3 and b % 4 == 0: add(mix, hit('crash', 0, .8), t0, .35, -.2)
        if lvl == 4 and b % 4 == 3:   # 16th tom fill on the fast-cut bars
            for k in range(8): add(mix, hit('toms', k % 3, .8), t0 + 2 * B + k * B / 4, .4, -.3 + k * .08)
    elif lvl == 0:
        add(mix, kick(.55), t0, .7, 0)
        if b % 2: add(mix, kick(.4), t0 + 2.5 * B, .5, 0)
        if t0 > 18: add(mix, hit('snare', 0, .5), t0 + 3 * B, .25, 0)
    # --- bass
    if lvl >= 1 and lvl != 6:
        for k, (o, d) in enumerate([(0, 1.4), (1.5, .45), (2, 1.0), (3.5, .45)]):
            f = S.hz(root) * (2 if k == 3 else 1)
            add(mix, sub(f, d * B, .5 if lvl < 3 else .6, glide=f * 1.0 if k else None), t0 + o * B, .8, 0)
    elif lvl == 0 and t0 > 12:
        add(mix, sub(S.hz(root), 4 * B, .3), t0, .6, 0)
    # --- chords: piano stabs, then cello pads
    if lvl <= 5:
        for k in ([0, 2.5] if lvl >= 1 else [0]):
            for i, p in enumerate(triad): add(mix, note('upright', p, B * 1.2, .5 if lvl else .4), t0 + k * B + i * .008, .5 if lvl else .4, -.2 + i * .15)
    if lvl >= 2:
        for i, p in enumerate(triad): add(mix, note('cellos', oct_(p, -1), BAR, .5), t0, .35 if lvl < 6 else .9, -.3 + i * .3)
    if lvl >= 3: add(mix, note('violins', oct_(triad[2], 1), BAR, .4), t0, .25, .3)
    # --- the hook
    for (e, p) in HOOK[c]:
        te = t0 + e * B / 2
        if lvl == 0:
            if t0 > 6: add(mix, note('upright', p, B * .45, .35), te, .45, .1)
            continue
        if lvl == 6: add(mix, note('violins', p, B * .9, .6), te, 1.4, 0); continue
        add(mix, note('violins_pizz', p, B * .5, hookv), te, .7, -.15)
        if lvl >= 2: add(mix, note('upright', p, B * .4, hookv * .8), te, .45, .15)
        if lvl >= 3: add(mix, note('glockenspiel', oct_(p, 0), B * .5, hookv * .6), te, .3, .25)
    if lvl >= 4 and c in (0, 2):   # brass stabs
        for p in ['A3', 'E4', 'A4'] if c == 0 else ['C4', 'G4', 'C5']: add(mix, note('trombone_stac' if p[-1] == '3' else 'trumpet_stac', p, .25, .7), t0, .35, 0)

for b in range(int(DUR / BAR) + 1): bar_at(b)
# risers into the act changes; the riser into the drop is the longest
for t in (A2, A3, A4, A5): add(mix, riser(BAR, .25), t - BAR, 1, 0)
add(mix, riser(2 * BAR, .45), DROP - 2 * BAR, 1, 0)
for k in range(16): add(mix, hit('snare', 0, .4 + k * .035), DROP - BAR + k * B / 4, .35, 0)
# the silence: one heartbeat
i0, i1 = int(DROP * SR), int(KEY * SR); mix[i0:i1] *= np.clip(1 - np.arange(i1 - i0) / (.03 * SR), 0, 1)[:, None]
add(mix, heartbeat(.9).astype(np.float32), DROP + 1.4, .8, 0)
# the hit at the key
add(mix, kick(1.), KEY, 1.2, 0); add(mix, sub(55, 2.5, .8), KEY, .9, 0); add(mix, hit('gong', 0, .9), KEY, .7, 0); add(mix, hit('crash', 0, 1.), KEY, .6, 0)
for p in ['A2', 'E3', 'A3', 'C4', 'E4', 'A4']: add(mix, note('horn' if p[-1] in '23' else 'trumpet', p, 1.6, .9), KEY, .35, 0)
# outro: strings alone, then the single piano note after the scrape
add(mix, note('upright', 'A2', 7, .7), SCRAPE + .9, .9, 0); add(mix, note('upright', 'A4', 7, .45), SCRAPE + .9, .5, .1)
mix *= .8 / max(np.abs(mix).max(), 1e-6)
sf.write(os.path.join(OUT, 'score.wav'), mix, SR, subtype='FLOAT'); print('score ok', len(KIT))
