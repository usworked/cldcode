"""Build the four audio stems (music, ambience, vocal, sfx) and the mix from the film's timeline.
  python mix.py                      → out/stems/{music,ambience,vocal,sfx}.wav + out/mix.wav (whole film)
  python mix.py --from 58 --to 74    → the same, sliced to that range (one shot or scene), into --out-dir
Needs LIB (the Lemo-Opuscar library folder) in the environment, and events.json (node $LIB/core/render/events.mjs <this folder>)."""
import os, sys, json, argparse
import numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, 'audio'))
import voice as VO, fx as FX, score as SC

SR = 48000
ap = argparse.ArgumentParser()
ap.add_argument('--from', dest='t0', type=float, default=None)
ap.add_argument('--to', dest='t1', type=float, default=None)
ap.add_argument('--out-dir', default=os.path.join(HERE, 'out'))
ap.add_argument('--events', default=os.path.join(HERE, 'events.json'))
a = ap.parse_args()

J = json.load(open(a.events)); DUR = J['dur']; EV = J['ev']
N = int(DUR * SR) + SR
SECT = [('hook', 0, 8), ('fajr', 8, 24), ('dhuhr', 24, 42), ('asr', 42, 58), ('maghrib', 58, 74), ('isha', 74, 98), ('epilogue', 98, DUR)]


def buf(): return np.zeros((N, 2), np.float32)
def add(B, x, t, g=1.0, pan=0.0):
    s = int(round(t * SR))
    if s >= N or len(x) == 0: return
    if s < 0: x = x[-s:]; s = 0
    e = min(N, s + len(x)); l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
    B[s:e, 0] += x[:e - s] * g * l * 1.414; B[s:e, 1] += x[:e - s] * g * r * 1.414


def rng_pan(i, w=.35): return float(np.sin(i * 12.9898) * w)


# ——— vocal (wordless) ———
voc = buf()
HUMN = [(57, 1), (62, 1), (60, .5), (58, .5), (57, 1), (55, 1.2)]
VOCAL = {
    'call': (lambda e: VO.call(e.get('prayer', 'fajr'), e.get('d', 5.0)), .32),
    'hum': (lambda e: VO.hum(HUMN, .5), .42),
    'cough': (lambda e: VO.cough(e.get('who', 'mom'), seed=int(e['t'] * 10)), .5),
    'breath': (lambda e: VO.breath('in', .5, e.get('who', 'boy'), seed=int(e['t'] * 10)), .3),
    'pant': (lambda e: VO.pant(e.get('d', 1.0), .27, 'boy', seed=int(e['t'] * 10)), .42),
    'pantSlow': (lambda e: VO.pant(e.get('d', 1.6), .5, 'boy', seed=int(e['t'] * 10)), .38),
    'gasp': (lambda e: VO.gasp(e.get('who', 'boy'), seed=int(e['t'] * 10)), .5),
    'grumble': (lambda e: VO.grumble(seed=int(e['t'] * 10)), .45),
    'laugh': (lambda e: VO.laugh(e.get('who', 'boy'), seed=int(e['t'] * 10)), .35),
    'sigh': (lambda e: VO.sigh(e.get('who', 'mom'), seed=int(e['t'] * 10)), .38),
    'yawn': (lambda e: VO.yawn(seed=1), .4),
    'effort': (lambda e: VO.effort(seed=int(e['t'] * 10)), .4),
    'sob': (lambda e: VO.sob(seed=int(e['t'] * 10)), .55),
}
for i, e in enumerate(EV):
    if e['type'] in VOCAL:
        f, g = VOCAL[e['type']]
        pan = rng_pan(i, .5) if e['type'] == 'call' else rng_pan(i, .15)
        add(voc, f(e).astype(np.float32), e['t'], g * e.get('v', 1.0), pan)

# ——— sfx (foley) ———
sfx = buf()
F = {
    'heart': (FX.heart, .55), 'beads': (FX.beads, .5), 'bead': (FX.bead, .35), 'step': (FX.step, .35), 'door': (FX.door, .6), 'boom': (FX.boom, .55),
    'alarm': (lambda v, s: FX.alarm(.3, v), .4), 'clack': (FX.clack, .35), 'squeak': (lambda v, s: FX.squeak(v), .3), 'splash': (FX.splash, .35), 'drip': (FX.drip, .3),
    'cloth': (FX.cloth, .25), 'rustle': (FX.rustle, .3), 'mat': (FX.mat, .35), 'thud': (FX.thud, .4), 'kick': (FX.kick, .45), 'puff': (FX.puff, .3), 'clap': (FX.clap, .3),
    'wings': (FX.wings, .45), 'tick': (FX.tick, .25), 'rattle': (FX.rattle, .35), 'creak': (FX.creak, .25), 'string': (FX.string, .25), 'snap': (lambda v, s: FX.snap(v, s), .75),
    'whoosh': (FX.whoosh, .35), 'twang': (FX.twang, .4), 'ladder': (FX.ladder, .35), 'grab': (FX.grab, .3), 'land': (FX.land, .45), 'lightOn': (FX.lightOn, .12), 'click': (FX.click, .3),
    'hit': (FX.hit, .5), 'heartThump': (FX.heartThump, .6), 'skid': (FX.skid, .35), 'thump': (lambda v, s: FX.thump(140, .15, v, s), .3), 'goal': (FX.goal, .4),
}
DUR_F = {'water': FX.water, 'flutter': FX.flutter, 'spool': FX.spool, 'rub': FX.rub}
for i, e in enumerate(EV):
    t = e['type'],
    ty = e['type']; v = e.get('v', 1.0)
    if ty in F:
        f, g = F[ty]
        x = f(v, i) if ty != 'snap' else FX.snap(v, i, e.get('soft', 0))
        add(sfx, np.asarray(x, np.float32), e['t'], g, rng_pan(i, .3))
    elif ty in DUR_F:
        x = DUR_F[ty](e.get('d', .5), v, i)
        add(sfx, np.asarray(x, np.float32), e['t'], {'water': .25, 'flutter': .3, 'spool': .3, 'rub': .3}[ty], rng_pan(i, .2))

# ——— ambience ———
amb = buf()
def bed(name, t0, t1):
    d = t1 - t0 + .6; out = np.zeros(int(d * SR))
    if name in ('hook', 'isha'):
        out += FX.crickets(d, .5, 1) + FX.wind(d, .45, 2) + FX.murmur(d, .12, 3)
    elif name == 'fajr':
        out += FX.birds(d, .55, 4, 2.5) + FX.wind(d, .3, 5)
    elif name == 'dhuhr':
        out += FX.cicadas(d, .35, 6) + FX.murmur(d, .25, 7) + FX.wind(d, .2, 8)
    elif name == 'asr':
        out += FX.wind(d, .55, 9, 120, 1200) + FX.birds(d, .3, 10, 1.2)
    elif name == 'maghrib':
        w = FX.wind(d, .6, 11, 120, 1300); w *= np.linspace(.7, 1.2, len(w)); out += w + FX.birds(d, .25, 12, 1.5)
    elif name == 'epilogue':
        out += FX.birds(d, .5, 13, 3.0) + FX.wind(d, .25, 14)
    e = np.minimum(1, np.arange(len(out)) / (.3 * SR)) * np.minimum(1, (len(out) - np.arange(len(out))) / (.3 * SR))
    return (out * e).astype(np.float32)
for nm, t0, t1 in SECT: add(amb, bed(nm, t0, t1), max(0, t0 - .3), .22)
# the drop to real time: the world goes quiet (84.5–92.0), then returns softly
s0, s1 = int(84.5 * SR), int(92.0 * SR)
ramp = np.ones(N); ramp[s0:s1] = .06; ramp[s0:s0 + int(.3 * SR)] = np.linspace(1, .06, int(.3 * SR)); ramp[s1:s1 + int(2 * SR)] = np.linspace(.06, .6, int(2 * SR)); ramp[s1 + int(2 * SR):int(98 * SR)] = .6
# the 7.3–8.0 breath before the day
ramp[int(7.3 * SR):int(8.0 * SR)] = np.minimum(ramp[int(7.3 * SR):int(8.0 * SR)], .15)
# time-lapse: the real world thins, a sped-up hiss takes its place
AMBEV = {'bulbHum': (lambda e: FX.hum(e.get('d', 2), 1), .025), 'cricket': (lambda e: FX.crickets(e.get('d', 6), 1, 21), .035), 'birds': (lambda e: FX.birds(e.get('d', 2), 1, 22, 4), .16),
         'rooster': (lambda e: FX.rooster(1, 23), .13), 'wind': (lambda e: FX.wind(e.get('d', 1), 1, 24), .12), 'kiteWind': (lambda e: FX.wind(e.get('d', 2), 1, 25, 300, 2500) * .6 + FX.flutter(e.get('d', 2), .4, 26), .12),
         'tl': (lambda e: FX.tl(e.get('d', 2), 1, 27), .07)}
for i, e in enumerate(EV):
    if e['type'] == 'tl':
        s, t = int(e['t'] * SR), int((e['t'] + e.get('d', 2)) * SR); ramp[s:t] *= .55
amb *= ramp[:, None].astype(np.float32)
for i, e in enumerate(EV):
    if e['type'] in AMBEV:
        f, g = AMBEV[e['type']]; add(amb, np.asarray(f(e), np.float32), e['t'], g * e.get('v', 1.0), rng_pan(i, .3))
add(amb, FX.rooster(1, 30).astype(np.float32), 9.2, .06, -.6)   # a distant rooster at first light

# ——— music, ducked under the calls ———
mus = SC.render(DUR + 1, EV)
mus = np.vstack([mus, np.zeros((max(0, N - len(mus)), 2), np.float32)])[:N]
duck = np.ones(N)
for e in EV:
    if e['type'] == 'call':
        s, t = int(e['t'] * SR), int((e['t'] + min(e.get('d', 5), 3.5)) * SR); duck[s:t] = np.minimum(duck[s:t], .56)
from scipy.ndimage import uniform_filter1d
duck = uniform_filter1d(duck, int(.3 * SR))
mus = mus * duck[:, None].astype(np.float32) * .8

STEMS = {'music': mus, 'ambience': amb, 'vocal': voc, 'sfx': sfx}
mix = mus + amb + voc + sfx
pk = np.abs(mix).max(); k = .89 / pk if pk > .89 else 1.0
t0 = a.t0 or 0.0; t1 = a.t1 if a.t1 is not None else DUR
sl = slice(int(round(t0 * SR)), int(round(t1 * SR)))
os.makedirs(os.path.join(a.out_dir, 'stems'), exist_ok=True)
for nm, B in STEMS.items():
    sf.write(os.path.join(a.out_dir, 'stems', nm + '.wav'), (B[sl] * k).astype(np.float32), SR, subtype='PCM_24')
sf.write(os.path.join(a.out_dir, 'mix.wav'), (mix[sl] * k).astype(np.float32), SR, subtype='PCM_24')
def db(x): return 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-12)
print('mix %.2fs  peak-gain %.2f  rms: music %.1f  ambience %.1f  vocal %.1f  sfx %.1f dBFS' % ((sl.stop - sl.start) / SR, k, db(mus[sl] * k), db(amb[sl] * k), db(voc[sl] * k), db(sfx[sl] * k)))
