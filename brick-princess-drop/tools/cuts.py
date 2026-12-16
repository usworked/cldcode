# Build the cut list from the track's transients → shots.json
import json, os
H = os.path.dirname(os.path.abspath(__file__))
A = json.load(open(os.path.join(H, 'ana.json')))
on = sorted(set([round(x, 3) for x in A['onsets'] + A['bass']]))
DUR, D1, BRK, D2, OUT = 49.2, 12.02, 27.6, 35.66, 43.3
def pick(a, b, gap):
    r, last = [], -9
    for t in on:
        if a <= t < b and t - last >= gap: r.append(t); last = t
    return r
cuts = [0.0, 1.98, 3.15]                       # intro: slow
cuts += pick(3.6, 11.7, 0.7)                   # build: every other kick
cuts += [11.75]                                # blackout breath before the drop
cuts += [D1] + pick(D1 + .2, BRK, 0.24)        # drop 1: staccato
cuts += [BRK, 33.0] + pick(33.2, 35.4, 0.24)   # breakdown long take, then acceleration
beats = [round(D2 + k * 60 / 122.45, 3) for k in range(1, 16)]
on[:] = sorted(set(on + [b for b in beats if b < OUT and all(abs(b - o) > .12 for o in on)]))
cuts += [D2] + pick(D2 + .2, OUT, 0.24)        # drop 2
cuts += [OUT, 44.84, 46.18, 47.42]             # outro: deceleration, final echo shot
cuts = sorted(set(round(c, 3) for c in cuts))
# remove cuts too close to a section start
keep = []
for c in cuts:
    if keep and c - keep[-1] < .2: continue
    keep.append(c)
SEC = lambda t: 'intro' if t < 3.6 else 'build' if t < 11.75 else 'black' if t < D1 else 'drop1' if t < BRK else 'break' if t < D2 else 'drop2' if t < OUT else 'outro'
POOL = {
  'build': ['macroCrown', 'lowHero', 'gown', 'stud', 'rack', 'plan', 'macroFace', 'track'],
  'drop1': ['wide', 'macroCrown', 'plan', 'orbit', 'lowHero', 'gown', 'track', 'stud', 'macroFace', 'crane', 'flash', 'orbit', 'plan', 'gown'],
  'drop2': ['plan', 'orbit', 'crane', 'macroCrown', 'wide', 'gown', 'flash', 'lowHero', 'track', 'plan', 'stud', 'macroFace'],
  'break': ['macroCrown', 'gown', 'macroFace', 'stud', 'lowHero'],
}
fixed = {0.0: 'macroFace', 1.98: 'gown', 3.15: 'lowHero', 11.75: 'black', D1: 'wide', BRK: 'spot', D2: 'crane', OUT: 'lowHero', 44.84: 'plan', 46.18: 'orbit', 47.42: 'echo'}
shots, k = [], {}
for i, c in enumerate(keep):
    s = SEC(c); t1 = keep[i + 1] if i + 1 < len(keep) else DUR
    if c in fixed: ty = fixed[c]
    else:
        p = POOL[s]; k[s] = k.get(s, 0) + 1; ty = p[(k[s] * 5 + i) % len(p)]
        if shots and ty == shots[-1]['type']: ty = p[(k[s] * 5 + i + 1) % len(p)]
    if s in ('drop1', 'drop2') and c not in fixed and t1 - c <= .42 and i % 2 == 0: ty = 'flash'
    shots.append({'t0': c, 't1': round(t1, 3), 'type': ty, 'sec': s, 'who': (i * 7) % 23, 'seed': i})
json.dump({'dur': DUR, 'D1': D1, 'BRK': BRK, 'D2': D2, 'OUT': OUT, 'shots': shots, 'bass': A['bass'], 'onsets': A['onsets']}, open(os.path.join(H, '..', 'shots.json'), 'w'))
print(len(shots), 'shots'); 
from collections import Counter; print(Counter(s['sec'] for s in shots))
