"""NIGHT LIGHT — the mix: score (out/score.wav) + foley from the picture's events (events.json) + ambience, then the master.
Run: $LIB/.venv/bin/python mix.py   ->  out/mix.wav (48 kHz stereo, −14 LUFS integrated, true peak ≤ −1.5 dBTP)
Every sound effect is synthesised here (or played on a CC0 sample: tubular bells, claps). Two real silences: 42–44 (near silence, room tone
only) and 60–64 (nothing at all). The loudness is measured with ITU-R BS.1770-4 gating and the peak with 4x oversampling, in this file,
so the master does not depend on the ffmpeg version."""
import os, sys, json
import numpy as np, soundfile as sf
from scipy.signal import lfilter, resample_poly
LIB = os.environ.get('LIB', '/root/lemo-opuscar'); sys.path.insert(0, LIB)
from core.audio import sampler as S
from core.audio.sfx import SR, t_, env_exp, bp, lp, hp, norm, brown, clack, click, whoosh, thump, ding, pop, add, limit

HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, 'out')
E = json.load(open(os.path.join(HERE, 'events.json'))); DUR = E['dur']; EV = E['ev']
N = int(round((DUR + 0.5) * SR))
rng = np.random.default_rng(1957)
def nz(d): return rng.standard_normal(len(t_(d)))
def sine(f, d): return np.sin(2 * np.pi * np.cumsum(np.broadcast_to(np.asarray(f, float), len(t_(d)))) / SR)
def env_ad(d, a=.004, tau=.1):
    x = env_exp(d, tau); n = int(a * SR)
    if n: x[:n] *= np.linspace(0, 1, n)
    return x
def M(*xs):
    n = max(len(x) for x in xs); return sum(np.pad(x, (0, n - len(x))) for x in xs)
def at(x, d):   # x placed d seconds into a longer buffer
    return np.pad(x, (int(d * SR), 0))

# ------------------------------------------------------------------ foley, by material
def crunch(v):            # a boot in fresh snow: a packed squeak and crackle
    d = .16; g = (rng.random(len(t_(d))) > .985) * rng.standard_normal(len(t_(d))) * 3
    return norm(bp(nz(d), 700, 4500) * env_ad(d, .02, .05) + hp(g, 2000) * env_ad(d, .01, .06)) * v
def step_wood(v): d = .14; return norm(M(np.sin(2 * np.pi * 120 * t_(d)) * env_exp(d, .03), bp(nz(d), 300, 2500) * env_exp(d, .012) * .6, clack(.7, .3)[:int(d * SR)])) * v
def step_tile(v): d = .1; return norm(M(hp(nz(d), 1600) * env_exp(d, .006), np.sin(2 * np.pi * 170 * t_(d)) * env_exp(d, .015) * .7, bp(nz(d), 500, 1500) * env_exp(d, .01) * .4)) * v
def scuff(v): d = .2; return norm(bp(nz(d), 900, 4000) * np.sin(np.pi * t_(d) / d) ** 1.5) * v
def step(e):
    k, v = e.get('kind', 'tile'), e.get('v', .5)
    return {'snow': crunch, 'wood': step_wood, 'tile': step_tile, 'run': lambda v: step_tile(v) * 1.1, 'shuffle': scuff}[k](v)
def creak(d, v, f0=None):   # a hinge or a board under strain: a slow stick-slip sawtooth through a resonant band
    tt = t_(d); f0 = f0 or 60 + rng.random() * 30
    f = f0 * (1 + .25 * np.sin(2 * np.pi * (1.3 + rng.random()) * tt) + .15 * tt / d)
    saw = 2 * ((np.cumsum(f) / SR) % 1) - 1
    x = bp(saw, 500, 2600) * (.55 + .45 * np.abs(np.sin(2 * np.pi * 7 * tt))) * np.sin(np.pi * tt / d) ** .5
    return norm(x) * v
def crack(v):             # a plank giving way: snap + low body + a few splinters
    d = .6; x = hp(nz(d), 1500) * env_exp(d, .004) * 1.4 + np.sin(2 * np.pi * 85 * t_(d) * (1 - .3 * t_(d))) * env_exp(d, .09)
    for k in range(5): s = clack(.6 + rng.random() * .5, .5); o = int((.02 + rng.random() * .25) * SR); x[o:o + len(s)] += s[:len(x) - o] * .5
    return norm(x) * v
def splinter(v):
    d = .5; x = np.zeros(len(t_(d)))
    for k in range(14): s = clack(1.2 + rng.random(), .3 + rng.random() * .5)[:int(.05 * SR)]; o = int((k / 14) ** 1.3 * .42 * SR); x[o:o + len(s)] += s
    return norm(x * env_exp(d, .25)) * v
def thud(kind, v):
    f = {'snow': 60, 'bundle': 90, 'sit': 75, 'body': 70}.get(kind, 80); d = .4
    x = np.sin(2 * np.pi * f * t_(d) * (1 - .25 * t_(d))) * env_exp(d, .06) + lp(nz(d), 600 if kind != 'snow' else 300) * env_exp(d, .03) * .7
    if kind == 'bundle': x += bp(nz(d), 1200, 5000) * env_exp(d, .05) * .3
    return norm(x) * v
def tclick(kind, v):      # torch slide-switch, lamp pull-chain, wall switch, a tiny far click
    if kind == 'torch': x = M(clack(1.5, 1)[:int(.08 * SR)], at(click(1.2, .6), .012))
    elif kind == 'chain': x = M(click(.9, 1), at(clack(1.9, .5)[:int(.06 * SR)], .02), at(bp(nz(.12), 3000, 9000) * env_exp(.12, .03) * .4, .03))
    elif kind == 'switch': x = M(clack(1.1, 1)[:int(.1 * SR)], at(click(.8, .5), .008))
    else: x = click(1.6, 1) * .5
    return norm(x) * v
def tick(kind, v, i):
    if kind == 'tall': x = lp(clack(.55 if i % 2 else .62, 1), 2500)   # the tall clock in the lobby: a deep tock
    else: x = clack(1.25 if i % 2 else 1.4, 1)                         # the office wall clock: bright, close
    return norm(x[:int(.09 * SR)]) * v
def hum(d, v): tt = t_(d); return norm(np.sin(2 * np.pi * 58 * tt) + .5 * np.sin(2 * np.pi * 116 * tt) + .2 * lp(nz(d), 400)) * np.minimum(1, tt / .15) * np.minimum(1, (d - tt) / .3) * v
def knob(v): return norm(M(clack(1.7, .7)[:int(.06 * SR)], at(clack(1.5, .6)[:int(.06 * SR)], .07), at(creak(.25, .4, 140), .05))) * v
def latch(v): return norm(M(thump(1, 95)[:int(.25 * SR)], at(clack(1.3, .8)[:int(.08 * SR)], .02))) * v
def tap(v): d = .12; return norm(M(lp(clack(.85, 1), 3500)[:int(d * SR)], np.sin(2 * np.pi * 200 * t_(d)) * env_exp(d, .012) * .5)) * v
def flicker(d, v):
    tt = t_(d); buzz = np.sign(np.sin(2 * np.pi * 120 * tt)) * .5 + bp(nz(d), 2000, 6000) * .3
    gate = (rng.random(int(d * 24) + 2)[(tt * 24).astype(int)] > .4).astype(float)
    return norm(lp(buzz * gate, 5000)) * v
def slap(v): d = .25; return norm(M(bp(nz(d), 300, 3000) * env_exp(d, .01), sine(2450, d) * env_exp(d, .06) * .5, sine(3710, d) * env_exp(d, .04) * .3)) * v
def scrabble(d, v):
    x = np.zeros(len(t_(d + .1)))
    for k in range(int(d * 22)): s = clack(.7 + rng.random() * .8, .3 + rng.random() * .7)[:int(.05 * SR)]; o = int(rng.random() * d * SR); x[o:o + len(s)] += s
    return norm(x + bp(np.pad(nz(d), (0, int(.1 * SR))), 600, 3000)[:len(x)] * .3) * v
def yank(v): return norm(M(whoosh(.18, .6), at(clack(1.4, 1)[:int(.08 * SR)], .1))) * v
def shatter(v):           # a glass shade on the floor: the impact, then tinkling shards
    d = 1.4; x = M(norm(hp(nz(.3), 2500) * env_exp(.3, .05)), thump(.8, 110)[:int(.3 * SR)] * .6)
    x = np.pad(x, (0, int(d * SR) - len(x)))
    for k in range(26):
        f = 2600 + rng.random() * 5200; dd = .12 + rng.random() * .25; o = int((k / 26) ** 1.6 * 1.1 * SR)
        s = sine(f, dd) * env_exp(dd, .03 + rng.random() * .04) * (1 - k / 30) * .35; x[o:o + len(s)] += s[:len(x) - o]
    return norm(x) * v
def flutter(d, v): tt = t_(d); return norm(bp(nz(d), 500, 3000) * (.5 + .5 * np.sign(np.sin(2 * np.pi * 17 * tt))) * np.sin(np.pi * tt / d)) * v
def slide(d, v): tt = t_(d); f = np.linspace(1500, 520, len(tt)) * (1 + .012 * np.sin(2 * np.pi * 7 * tt)); return norm(sine(f, d) + .08 * bp(nz(d), 900, 3000)) * np.sin(np.pi * tt / d) ** .5 * v
def bonk(v): return norm(M(S.hit('conga', 'tumba', .9) * 2, thump(1, 75)[:int(.35 * SR)] * .8)) * v
def jingle(v):
    d = .55; x = np.zeros(len(t_(d)))
    for k in range(9):
        o = int(rng.random() * .3 * SR); dd = .2; s = (sine(3300 + rng.random() * 3500, dd) + .5 * sine(6100 + rng.random() * 2000, dd)) * env_exp(dd, .04); x[o:o + len(s)] += s[:len(x) - o]
    return norm(x) * v
def clatter(v):           # the cane bouncing on the floor
    x = np.zeros(int(.6 * SR))
    for o, g in [(0, 1), (.13, .7), (.22, .5), (.28, .35), (.32, .2)]: s = lp(clack(.75, g), 3000)[:int(.09 * SR)]; i = int(o * SR); x[i:i + len(s)] += s
    return norm(x) * v
def pat(v): d = .1; return norm(lp(nz(d), 1500) * env_ad(d, .006, .025)) * v
def clunk(v): return norm(M(clack(.95, 1)[:int(.1 * SR)], thump(.7, 150)[:int(.2 * SR)] * .6, at(sine(1900, .2) * env_exp(.2, .05) * .2, .005))) * v
def bell(v): return S.note('tubular_bells', 'D4', 2.6, v, release=1.5) * 3.2
def clap(v): return lp(S.hit('claps', 'solo', v), 4000) * 1.4
def pour(d, v):           # tea from the thermos: a bubbling stream whose pitch rises as the cup fills
    tt = t_(d); bub = bp(nz(d), 500, 2200) * (.6 + .4 * np.abs(np.sin(2 * np.pi * 13 * tt + 3 * np.sin(2 * np.pi * 3 * tt))))
    f = np.linspace(700, 1500, len(tt)); res = sine(f, d) * .15 * (rng.random(len(tt)) > .6)
    return norm(lp(bub + res, 5000) * np.minimum(1, tt / .06) * np.minimum(1, (d - tt) / .12)) * v
def clink(v): d = .5; return norm(sine(2830, d) * env_exp(d, .09) + .6 * sine(5140, d) * env_exp(d, .05) + .3 * sine(7650, d) * env_exp(d, .03)) * v
def swish(v): d = .32; return norm(bp(nz(d), 1800, 8000)) * np.sin(np.pi * t_(d) / d) ** 2 * v
def breath(v): d = 1.1; tt = t_(d); return norm(bp(nz(d), 250, 2200) * np.minimum(1, tt / .18) * np.exp(-np.maximum(0, tt - .18) / .35)) * v

ticks = {'tall': 0, 'wall': 0}
def make(e):
    ty, v, d = e['type'], e.get('v', .6), e.get('d', .4)
    if ty == 'step': return step(e)
    if ty == 'creak': return creak(d, v, 45 if e.get('kind') == 'board' else None)
    if ty == 'crack': return crack(v)
    if ty == 'splinter': return splinter(v)
    if ty == 'thump': return thud(e.get('kind', ''), v)
    if ty == 'whoosh': return whoosh(.22 if e.get('kind') == 'swing' else .35, 1) * v
    if ty == 'click': return tclick(e.get('kind', 'switch'), v)
    if ty == 'tick': k = e.get('kind', 'wall'); ticks[k] += 1; return tick(k, v, ticks[k])
    if ty == 'ding': return ding(1) * v * .75
    if ty == 'hum': return hum(d, v) * .55
    if ty == 'needle': return click(2.2, 1) * v * .6
    if ty == 'knob': return knob(v)
    if ty == 'latch': return latch(v)
    if ty == 'tap': return tap(v)
    if ty == 'flicker': return flicker(d, v)
    if ty == 'slap': return slap(v)
    if ty == 'scrabble': return scrabble(d, v)
    if ty == 'yank': return yank(v)
    if ty == 'shatter': return shatter(v)
    if ty == 'flutter': return flutter(d, v)
    if ty == 'slide': return slide(d, v)
    if ty == 'bonk': return bonk(v)
    if ty == 'jingle': return jingle(v)
    if ty == 'clatter': return clatter(v)
    if ty == 'pat': return pat(v)
    if ty == 'clunk': return clunk(v)
    if ty == 'bell': return bell(v)
    if ty == 'clap': return clap(v)
    if ty == 'pour': return pour(d, v)
    if ty == 'clink': return clink(v)
    if ty == 'swish': return swish(v)
    if ty == 'pop': return pop(1) * v * .6
    if ty == 'breath': return breath(v)
    raise KeyError(ty)

# ------------------------------------------------------------------ place the foley: dry bus, reverb bus (stairwell, taps from above, the bells over the city)
dry = np.zeros((N, 2), np.float32); wet = np.zeros((N, 2), np.float32)
FOLEY = 0.55
for e in EV:
    x = make(e).astype(np.float32)
    if e.get('muffled'): x = lp(x, 1100) * 1.3
    if e.get('above'): x = lp(x, 1600) * 1.2
    if e['t'] < 6.0: x = lp(x, 700) * 1.4                  # shot 1 is heard from inside the hospital room, behind glass
    bus = wet if (e.get('above') or 46.0 <= e['t'] < 54.0 or e['type'] == 'bell' or e.get('muffled')) else dry
    add(bus, x * FOLEY, e['t'], 1.0, e.get('pan', 0.0))
dry += S.room(wet, size=.75, mix=.45)
dry = S.room(dry, size=.25, mix=.12)   # a small room on everything

# ------------------------------------------------------------------ ambience
def curve(pts):            # piecewise-linear gain over the film: [(t, g), ...]
    tt = np.arange(N) / SR; return np.interp(tt, [p[0] for p in pts], [p[1] for p in pts]).astype(np.float32)
D = N / SR
w = brown(D)[:N]; w2 = brown(D)[:N]
gust = (.6 + .4 * np.sin(2 * np.pi * np.arange(N) / SR / 3.1) * np.sin(2 * np.pi * np.arange(N) / SR / 1.7 + 1)).astype(np.float32)
wind_in = lp(w, 450) * curve([(0, .0), (.3, .5), (5.8, .5), (6.0, 0), (D, 0)])                       # behind the hospital glass
wind_out = lp(w, 1500) * gust * curve([(0, 0), (5.95, 0), (6.0, .8), (9.9, .8), (10.4, .25), (12.0, .12), (15.0, .1), (16.0, 0), (80.0, 0), (80.5, .35), (85.0, .3), (86.5, 0), (D, 0)])
room = lp(w2, 260) * curve([(0, 0), (10.0, 0), (10.5, .3), (42.0, .3), (42.05, .12), (44.0, .12), (44.1, .3), (59.8, .3), (60.0, 0), (64.0, 0), (64.05, .3), (80.0, .3), (81.0, 0), (89.6, 0), (90.0, .26), (94.0, .26), (94.2, 0), (D, 0)])
hiss = bp(np.random.default_rng(5).standard_normal(N), 3000, 8000) * curve([(0, .012), (6.0, .012), (6.05, 0), (85.0, 0), (86.0, .01), (89.6, .01), (89.7, 0), (94.0, 0), (94.1, .012), (96.0, .012), (96.4, 0), (D, 0)])
amb = (wind_in * .5 + wind_out * .5 + room * .45 + hiss).astype(np.float32)
ambS = np.stack([amb, np.roll(amb, 240)], 1) * 0.5

# ------------------------------------------------------------------ music
sc, sr = sf.read(os.path.join(OUT, 'score.wav'), dtype='float32'); assert sr == SR
music = np.zeros((N, 2), np.float32); n = min(N, len(sc)); music[:n] = sc[:n]
MUSIC = 1.0

mix = music * MUSIC + dry + ambS
mix[int(60.0 * SR):int(64.0 * SR)] = 0.0        # under the desk: nothing at all until the creak
fade = int(.02 * SR); mix[int(60.0 * SR) - fade:int(60.0 * SR)] *= np.linspace(1, 0, fade)[:, None]

# ------------------------------------------------------------------ master: BS.1770-4 integrated loudness to −14 LUFS, true peak ≤ −1.5 dBTP
def kweight(x):
    b1, a1 = [1.53512485958697, -2.69169618940638, 1.19839281085285], [1.0, -1.69065929318241, 0.73248077421585]
    b2, a2 = [1.0, -2.0, 1.0], [1.0, -1.99004745483398, 0.99007225036621]
    return lfilter(b2, a2, lfilter(b1, a1, x, axis=0), axis=0)
def lufs(x):
    y = kweight(x.astype(np.float64)); blk, hop = int(.4 * SR), int(.1 * SR)
    z = np.array([np.mean(y[i:i + blk] ** 2, axis=0).sum() for i in range(0, len(y) - blk, hop)])
    L = -0.691 + 10 * np.log10(z + 1e-12); g = z[L > -70]
    if not len(g): return -99.0
    rel = -0.691 + 10 * np.log10(g.mean()) - 10; g2 = z[(L > -70) & (L > rel)]
    return -0.691 + 10 * np.log10(g2.mean())
def true_peak(x): return 20 * np.log10(np.abs(resample_poly(x, 4, 1, axis=0)).max() + 1e-12)
mix = mix.astype(np.float64)
ceil = 10 ** (-3.0 / 20)            # sample-peak ceiling; leaves room for inter-sample peaks
for it in range(6):
    L = lufs(mix); mix *= 10 ** ((-14.0 - L) / 20)
    mix = np.stack([limit(mix[:, 0], ceil, .004), limit(mix[:, 1], ceil, .004)], 1)
tp = true_peak(mix)
if tp > -1.5: mix *= 10 ** ((-1.5 - tp) / 20)
L, tp = lufs(mix), true_peak(mix)
mix = mix[:int(round(DUR * SR))]
sf.write(os.path.join(OUT, 'mix.wav'), mix.astype(np.float32), SR, subtype='PCM_24')
print(f'mix.wav {len(mix) / SR:.2f} s  integrated {L:.2f} LUFS  true peak {tp:.2f} dBTP  events {len(EV)}')
