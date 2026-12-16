# Cut list: transients snapped to the 122.02 BPM grid, density by section, match-cut anchor chain → cues.json
import json, math, random
A = json.load(open('out/analysis.json'))
BPM = 122.02; P = 60 / BPM; B0 = 0.017; FPS = 24; DUR = 182.4
beat = lambda n: B0 + n * P
ons = [(t, s) for t, s in A['onsets']]
# sections: (t0, kind)
S = [(0, 'intro'), (11.56, 'hit'), (12.27, 'grooveA'), (23.66, 'groove'), (64.66, 'groove'), (72.77, 'groove'),
     (beat(150), 'break'), (beat(156), 'drop'), (beat(172), 'groove'), (92.46, 'drop'), (beat(220), 'groove'),
     (116.06, 'drop'), (beat(252), 'groove'), (139.75, 'break'), (143.60, 'drop'), (beat(308), 'groove'),
     (155.41, 'drop'), (beat(332), 'groove'), (167.20, 'drop'), (169.16, 'break'), (173.11, 'final'), (DUR, 'end')]
MUST = {11.56, 23.66, 64.66, 72.77}
rng = random.Random(7)
def gridness(t):
    r = (t - B0) / P; d = abs(r - round(r)) * P
    n = round(r); return (2.0 if n % 4 == 0 else 1.4) if d < .035 else (1.0 if abs(2*r - round(2*r)) * P / 2 < .03 else .6)
def strongest(a, b):
    c = [(s * gridness(t), t) for t, s in ons if a <= t <= b]
    return max(c)[1] if c else None
cuts = []
for i in range(len(S) - 1):
    t0, kind = S[i]; t1 = S[i + 1][0]
    cuts.append((t0, kind, True))
    cur = t0
    while True:
        if kind == 'intro': L = rng.choice([2.9, 3.4, 3.9])
        elif kind == 'hit': break
        elif kind in ('grooveA',): L = P * rng.choice([3, 4, 4, 6])
        elif kind == 'groove': L = P * rng.choice([1, 2, 2, 2, 3, 4, 4])
        elif kind == 'break': L = 99
        elif kind in ('drop',):
            bi = round((cur - B0) / P); phase = bi % 16
            L = P * (0.5 if phase >= 14 else rng.choice([1, 1, 1, 2]))
        elif kind == 'final':
            L = P * (1 if cur < 179 else 99)
        lo, hi = cur + L * .8, cur + L * 1.2
        if hi > t1 - P * .45: break
        t = strongest(lo, hi) or (cur + L)
        if kind in ('drop', 'final'):   # drops: snap to the exact grid (eighths)
            t = B0 + round((t - B0) / (P / 2)) * P / 2
        if t - cur < P * .45: t = cur + P * .5
        cuts.append((t, kind, False)); cur = t
cuts = sorted(set((round(round(t * FPS) / FPS, 4), k, m) for t, k, m in cuts))
# dedupe frames
C = []
for c in cuts:
    if C and c[0] - C[-1][0] < 5 / FPS: continue
    C.append(c)

# shot types per section
PAL = 7
def pick(kind, prev, idx, first):
    if first and kind in ('drop', 'final'): return 'top'
    if first and kind == 'hit': return 'cu'
    W = {'intro': {'wide': 3, 'top': 1, 'atmos': 2, 'cu': 1, 'follow': 1},
         'hit': {'cu': 1},
         'grooveA': {'wide': 2, 'follow': 2, 'cu': 2, 'insert': 2, 'top': 1, 'atmos': 1},
         'groove': {'wide': 2, 'follow': 2, 'top': 2, 'cu': 2, 'insert': 4, 'texture': 1, 'atmos': 1},
         'break': {'cu': 1},
         'drop': {'top': 3, 'insert': 4, 'cu': 2, 'kaleido': 2, 'wide': 1, 'texture': 1},
         'final': {'top': 2, 'insert': 3, 'kaleido': 2, 'cu': 1}}[kind]
    items = [(k, w * (0.15 if k == prev else 1)) for k, w in W.items()]
    r = rng.random() * sum(w for _, w in items)
    for k, w in items:
        r -= w
        if r <= 0: return k
    return items[-1][0]
INS = ['bangles', 'bells', 'jhumka', 'tikka', 'mirror', 'diya', 'petals', 'silk']
shots = []; prev = None; anc = 'solo'
RINGY = {'bangles', 'bells', 'mirror'}
p = [0.0, 0.05]; s = 0.26; col = 0
target = [0, 0]
for i, (t0, kind, must) in enumerate(C):
    t1 = C[i + 1][0] if i + 1 < len(C) else DUR
    if t1 > DUR: t1 = DUR
    if t1 - t0 < 1e-3: continue
    first = must and kind in ('drop', 'final', 'hit')
    typ = pick(kind, prev, i, must)
    if kind == 'final' and t1 >= DUR - 0.01: typ = 'rise'
    if kind == 'break' and i + 1 < len(C) and t1 - t0 > 2: typ = 'cu'
    if anc == 'ring' and typ in ('cu', 'follow'): typ = rng.choice(['top', 'wide'])
    if kind == 'break': typ = 'cu'
    sub = rng.choice(INS) if typ == 'insert' else None
    if typ == 'texture': sub = rng.choice(['silk', 'mirror'])
    if typ == 'atmos': sub = rng.choice(['fountain', 'petals_court', 'lanterns'])
    dur = t1 - t0
    a_in = anc
    if typ == 'insert': a_out = 'ring' if sub in RINGY else 'solo'
    elif typ in ('kaleido', 'rise') or (typ == 'atmos' and sub == 'fountain'): a_out = 'ring'
    elif typ == 'texture': a_out = 'ring' if sub == 'mirror' else 'solo'
    elif typ in ('cu', 'follow'): a_out = 'solo'
    else: a_out = anc
    # eye path: drift toward a wandering target on thirds
    if rng.random() < .35: target = [rng.choice([-.42, 0, .42]), rng.choice([-.3, 0, .25])]
    k = min(1, .25 + dur * .25)
    p1 = [p[0] + (target[0] - p[0]) * k, p[1] + (target[1] - p[1]) * k]
    smin, smax = (0.16, 0.5)
    if typ == 'rise': s1 = 0.075; p1 = [0, 0]
    elif typ in ('top', 'kaleido') and kind in ('drop', 'final'): s1 = min(smax, s * rng.choice([1.25, 1.4, .75]))
    elif typ == 'insert': s1 = s * rng.choice([1.3, 1.45, 1.2, .85])
    else: s1 = s * rng.choice([1.15, 1.3, .8, .9, 1.0])
    s1 = max(smin, min(smax, s1)) if typ != 'rise' else s1
    c0 = col
    c1 = (col + rng.choice([1, 2, 3])) % PAL if typ in ('insert', 'texture', 'kaleido') and rng.random() < .55 else col
    if first and kind in ('drop', 'final'): c0 = c1 = col  # smash keeps shape+colour, breaks scale/speed
    shots.append(dict(i=len(shots), t0=round(t0, 4), t1=round(t1, 4), kind=kind, type=typ, sub=sub, seed=rng.randrange(1 << 30),
                      p0=[round(v, 3) for v in p], p1=[round(v, 3) for v in p1], s0=round(s, 3), s1=round(s1, 3), c0=c0, c1=c1,
                      real=kind in ('drop', 'final', 'break', 'hit'), anc=a_out))
    p, s, col, prev, anc = p1, s1, c1, typ, a_out
json.dump({'bpm': BPM, 'b0': B0, 'dur': DUR, 'shots': shots}, open('cues.json', 'w'), indent=0)
from collections import Counter
print(len(shots), 'shots', Counter(x['type'] for x in shots))
print('min len', min(x['t1'] - x['t0'] for x in shots))
for x in shots[:0]: print(x['t0'], x['type'], x['sub'], x['p0'], x['s0'])
