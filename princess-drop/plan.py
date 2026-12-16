# Builds cuts.js from analysis.json: the single timeline for picture and SFX.
import json, random, numpy as np
a = json.load(open('analysis.json')); DUR = a['dur']
B = 60/130.814
lows = np.array(a['low']); fulls = np.array(a['full']); his = np.array(a['hi'])
# beat phase that best fits low onsets
ph = min(np.linspace(0, B, 200), key=lambda p: np.sum(np.minimum(((lows-p) % B), B-((lows-p) % B))**2))
SEC = [(0,'intro',.17),(11.0,'silence',99),(13.66,'build',0),(17.45,'drop1',.22),(19.0,'dip',.55),(21.44,'ride',.28),
       (25.24,'hits',.3),(30.0,'mid',.62),(38.76,'pre',.4),(41.6,'build2',.14),(45.76,'drop2',.19),(49.0,'final',99),(50.2,'outro',99)]
FORCE = [0, 11.0, 13.68, 17.47, 19.0, 21.46, 25.26, 27.78, 29.95, 38.78, 40.23, 44.46, 45.78, 49.02, 50.2]
PAL = {
 'intro':  ['crown','face','texture','glove','hem','burst','slipper','gem','rose','full','texture','face'],
 'drop1':  ['wide','face','wide','crown','burst','wide'],
 'dip':    ['texture','hem','rose','texture'],
 'ride':   ['wide','face','glove','wide','slipper','full','hem','wide'],
 'hits':   ['split','wide','gem','burst','face','split','full'],
 'mid':    ['wide','full','twirl','wide','face','texture','twirl','wide','split'],
 'pre':    ['texture','face','gem','hem'],
 'build2': ['crown','glove','slipper','gem','face','texture','hem','rose','burst','face'],
 'drop2':  ['burstcrowd','face','wide','crown','burst','glove','wide','gem','face','burstcrowd'],
}
HUES = ['pink','yellow','sky','lime','orange','violet','teal','red','mint','blue']
allon = np.unique(np.round(np.concatenate([lows, fulls]), 2))
rng = random.Random(7)
cuts = []
def sec_of(t):
    s = SEC[0]
    for x in SEC:
        if t >= x[0]: s = x
    return s
cand = sorted(set([round(float(t),2) for t in allon] + FORCE))
last = -9
for t in cand:
    if t >= DUR - .05: continue
    s0, name, gap = sec_of(t)
    forced = any(abs(t-f) < .02 for f in FORCE)
    if name in ('silence','final','outro','build') and not forced: continue
    if not forced and t - last < gap: continue
    if cuts and t - last < .1: continue
    cuts.append(dict(t=t, sec=name)); last = t
# assign shots
prevhue = None; prevshot = None; idx = {}
for i, c in enumerate(cuts):
    n = c['sec']
    if n == 'silence': c['shot'] = 'lone'
    elif n == 'build': c['shot'] = 'build'
    elif n == 'final': c['shot'] = 'judgeburst'
    elif n == 'outro': c['shot'] = 'outro'
    elif c['t'] in (17.47, 45.78): c['shot'] = 'burstcrowd' if c['t'] == 45.78 else 'wide'
    else:
        p = PAL[n]; k = idx.get(n, 0)
        sh = p[k % len(p)]
        if sh == prevshot: k += 1; sh = p[k % len(p)]
        idx[n] = k + 1; c['shot'] = sh
    h = rng.choice([x for x in HUES if x != prevhue]); c['hue'] = h; prevhue = h; prevshot = c['shot']
    c['seed'] = rng.randrange(1 << 30)
    c['strong'] = bool(np.any(np.abs(lows - c['t']) < .05))
JUDGE = [(17.47,'ROYAL!'),(25.26,'FABULOUS!'),(29.95,'DAZZLING!'),(40.23,'SHINE!'),(45.78,'DROP!'),(49.02,'PERFECT!')]
out = dict(dur=DUR, beat=B, phase=float(ph), cuts=cuts, lows=[float(x) for x in lows], his=[float(x) for x in his],
           fulls=[float(x) for x in fulls], judge=JUDGE, sec=[(s[0], s[1]) for s in SEC])
open('cuts.js','w').write('window.PLAN=' + json.dumps(out) + ';')
from collections import Counter
print(len(cuts), 'cuts; phase', ph); print(Counter(c['sec'] for c in cuts)); print(Counter(c['shot'] for c in cuts))
