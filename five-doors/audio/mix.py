# FIVE DOORS — sound design and mix. Three stems, aligned at 0 s, that sum to the mix:
#   audio/out/stems/music.wav     the score, ducked under the voice
#   audio/out/stems/ambience.wav  beds (room, city, rain, wind, night) + foley on picture events
#   audio/out/stems/vocal.wav     the narration
#   audio/out/mix.wav             music + ambience + vocal, gently limited
# python audio/mix.py [--from S --to E]  cuts every file to that span (used by build.sh --shot / --scene).
import sys, os, json, argparse
HERE = os.path.dirname(os.path.abspath(__file__)); PROJ = os.path.dirname(HERE)
LIB = os.environ.get('LIB') or os.path.expanduser('~/lemo-opuscar'); sys.path.insert(0, LIB)
import numpy as np, soundfile as sf, soxr
from core.audio.sfx import SR, t_, env_exp, bp, lp, hp, noise, norm, brown, thump, whoosh, heartbeat, compress, limit, add

ap = argparse.ArgumentParser(); ap.add_argument('--from', dest='t0', type=float, default=None); ap.add_argument('--to', dest='t1', type=float, default=None)
ap.add_argument('--out', default=os.path.join(HERE, 'out')); args = ap.parse_args()
TL = json.load(open(os.path.join(PROJ, 'out/timeline.json')))
EVJ = json.load(open(os.path.join(PROJ, 'events.json')))
DUR, HIT, LINES, SHOTS = TL['DUR'], TL['HIT'], TL['LINES'], TL['SHOTS']
EV = EVJ['ev']
N = int(DUR * SR)
rng = np.random.default_rng(7)
amb = np.zeros((N, 2)); fx = np.zeros((N, 2)); voc = np.zeros((N, 2))
def put(buf, x, at, g=1., pan=0.):
    if x.ndim == 2: x = x.mean(1)
    add(buf, x, at, g, pan)
def shot(i): s = SHOTS[i]; return s['t0'], s['t1']
def sid(id_): return next(s for s in SHOTS if s['id'] == id_)

# ---------------- beds: each a noise texture, faded over a span
def bed(x, a, b, g=1., fade=.6, pan=0., width=.7):
    i0, i1 = int(a * SR), min(N, int(b * SR)); L = i1 - i0
    if L <= 0: return
    x = np.resize(x, L).astype(np.float64)
    e = np.ones(L); f = int(fade * SR)
    if f > 0 and L > 2 * f: e[:f] = np.linspace(0, 1, f); e[-f:] = np.linspace(1, 0, f)
    y = x * e * g
    d = np.roll(y, int(.011 * SR))
    amb[i0:i1, 0] += y * (1 - pan * .5) * (1 - width * .3) + d * width * .3
    amb[i0:i1, 1] += y * (1 + pan * .5) * (1 - width * .3) + np.roll(d, int(.007 * SR)) * width * .3
def tone(d, lo, hi, g=1.): return norm(bp(noise(d), lo, hi)) * g
def room_tone(d): return norm(lp(brown(d), 300)) * .5 + norm(bp(noise(d), 200, 900)) * .08
def birds(d, density=1.):
    out = np.zeros(int(d * SR))
    for k in range(int(d * 1.2 * density)):
        s = int(rng.random() * (len(out) - SR)); f0 = 2600 + rng.random() * 2400
        for j in range(2 + rng.integers(4)):
            dd = .05 + rng.random() * .07; tt = t_(dd); fr = f0 * (1 + .25 * np.sin(2 * np.pi * (6 + rng.random() * 8) * tt))
            c = np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.sin(np.pi * tt / dd) * (.3 + rng.random() * .5)
            o = s + int(j * .09 * SR); out[o:o + len(c)] += c[:len(out) - o]
    return out
def crowd(d): return norm(bp(noise(d), 250, 1800) * (1 + .5 * np.abs(lp(rng.standard_normal(int(round(d * SR))), 3)) * 8)) * .7
def traffic(d): return norm(lp(brown(d), 500)) * .7 + norm(bp(noise(d), 400, 2500)) * .15
def rain_bed(d, under=False):
    x = norm(hp(noise(d), 1500)) * .5 + norm(bp(noise(d), 300, 1500)) * .3
    drops = np.zeros(int(round(d * SR)))
    for k in range(int(d * 60)):
        s = int(rng.random() * (len(drops) - 2000)); dd = .02; drops[s:s + int(dd * SR)] += hp(noise(dd), 2000) * env_exp(dd, .003) * rng.random()
    y = x + drops * .6
    return lp(y, 1800) * 1.4 if under else y
def wind(d): return norm(lp(brown(d), 700) * (1 + .6 * np.sin(2 * np.pi * .13 * t_(d)))) * .8
def crickets(d):
    tt = t_(d); out = np.zeros(len(tt))
    for f, r, ph in [(4300, 15, 0), (4700, 17, 1.3), (5100, 13, 2.1)]:
        gate = (np.sin(2 * np.pi * r * tt + ph) > .55) * (np.sin(2 * np.pi * .7 * tt + ph) > -.2)
        out += np.sin(2 * np.pi * f * tt) * lp(gate.astype(float), 200) * .3
    return out
def water(d): return norm(bp(noise(d), 500, 6000) * (1 + .4 * np.abs(bp(rng.standard_normal(int(round(d * SR))), 4, 40)) * 5)) * .9
def hum(d): tt = t_(d); return np.sin(2 * np.pi * 120 * tt) * .2 + np.sin(2 * np.pi * 240 * tt) * .06 + norm(bp(noise(d), 300, 1200)) * .1

bed(room_tone(5), 0.0, HIT['slam'], .05, .4)
bed(room_tone(29), 10.0, 38.3, .06, 1.0)
bed(birds(14, .8), 25.0, 38.4, .05, 2.0, .3)
bed(birds(12, .4), 10.0, 22.0, .025, 2.0, -.4)
bed(traffic(31), 37.8, 44.2, .16, .3)
bed(crowd(31), 37.8, 44.2, .1, .3)
bed(hum(13), 44.0, 68.0, .05, .3)
bed(traffic(25), 44.0, 68.0, .03, 1.0)
bed(rain_bed(12, under=True), 67.6, 80.0, .2, .4)
bed(traffic(12), 67.6, 80.0, .07, .4)
bed(rain_bed(18), 80.0, 98.2, .13, .3)
bed(wind(30), 97.8, HIT['silence0'], .1, 1.5)
bed(traffic(30) * .5 + crowd(30) * .5, 97.8, HIT['silence0'], .05, 1.5)
bed(crowd(14), 110.0, 124.0, .12, .5)
bed(traffic(12), 131.0, 136.2, .07, .2)
bed(water(4.2), HIT['water'] - .02, 140.3, .2, .05)
bed(crickets(30), 140.0, 170.2, .035, 2.0)
bed(room_tone(30), 140.0, 170.2, .05, 1.0)
bed(birds(10, 1.2), 170.0, 180.0, .06, 1.2, .25)
bed(room_tone(10), 170.0, 180.0, .05, 1.0)

# ---------------- foley
def buzz(v=1.):                      # phone vibrating on a wooden floor
    d = .38; tt = t_(d); m = (np.sin(2 * np.pi * 160 * tt) > 0).astype(float)
    x = lp(m * np.sin(2 * np.pi * 150 * tt), 900) + bp(noise(d), 300, 2200) * m * .3
    return norm(x * np.sin(np.pi * tt / d) ** .3) * v
def slam(v=1.): x = thump(1., 80); x[:int(.03 * SR)] += hp(noise(.03), 1500) * .8 * env_exp(.03, .006); return norm(x) * v
def knife(d=.5, v=1.):
    n_ = noise(d); tt = t_(d); grain = 1 + 6 * np.abs(bp(rng.standard_normal(len(n_)), 30, 120, 1))
    e = np.minimum(1, tt / .03) * np.exp(-np.maximum(0, tt - d * .6) / (d * .15))
    return norm((bp(n_, 900, 4200) * grain + bp(noise(d), 250, 700) * .5) * e) * v
def rustle(d=.6, v=1.):
    x = noise(d); m = np.abs(bp(rng.standard_normal(len(x)), 6, 30, 1)); m /= m.max() + 1e-9
    return norm(bp(x, 900, 6000) * m * np.sin(np.pi * t_(d) / d)) * v
def tap(v=1.): d = .06; return norm(bp(noise(d), 1500, 6000) * env_exp(d, .006) + np.sin(2 * np.pi * 900 * t_(d)) * env_exp(d, .01) * .3) * v
def ping(v=1.):
    d = .9; tt = t_(d); return (np.sin(2 * np.pi * 1318 * tt) * env_exp(d, .25) + np.sin(2 * np.pi * 1975 * tt) * env_exp(d, .18) * (tt > .12)) * .5 * v
def flip(v=1.): x = tap(1.) * .7; y = thump(.6, 120)[:int(.2 * SR)]; out = np.zeros(int(.25 * SR)); out[:len(x)] += x; out[int(.04 * SR):int(.04 * SR) + len(y)] += y[:len(out) - int(.04 * SR)]; return norm(out) * v
def step(v=1., wet=0, run=0):
    d = .18; tt = t_(d)
    x = bp(noise(d), 120, 900) * env_exp(d, .025) + np.sin(2 * np.pi * (70 + run * 20) * tt) * env_exp(d, .03) * .6
    if wet: x += hp(noise(d), 1800) * env_exp(d, .05) * .5
    return norm(x) * v
def wiper(v=1.):
    d = .5; tt = t_(d); sq = np.sin(2 * np.pi * (520 + 120 * np.sin(np.pi * tt / d)) * tt) * np.sin(np.pi * tt / d) * .25
    x = bp(noise(d), 400, 3000) * np.sin(np.pi * tt / d) * .5 + sq; x[-int(.06 * SR):] += thump(.5, 90)[:int(.06 * SR)]
    return norm(x) * v
def horn(v=1.): d = .7; tt = t_(d); x = sum(np.sign(np.sin(2 * np.pi * f * tt)) * a for f, a in [(392, 1), (494, .8)]); return norm(lp(x, 2200) * np.minimum(1, tt / .02) * np.minimum(1, (d - tt) / .1)) * v
def heart(v=1.): return norm(heartbeat(1.)) * v
def unroll(v=1.):
    d = 1.0; x = rustle(d, 1.) * .8; th = thump(.8, 70); x[int(.38 * SR):int(.38 * SR) + len(th)] += th[:len(x) - int(.38 * SR)] * .9; return norm(x) * v
def click(v=1.): d = .04; return norm(bp(noise(d), 2000, 8000) * env_exp(d, .004)) * v

for e in EV:
    t, ty = e['t'], e['type']
    if ty == 'buzz': put(fx, buzz(e.get('v', 1.)), t, .32, -.05)
    elif ty == 'slam': put(fx, slam(), t, .55)
    elif ty == 'knife': put(fx, knife(min(.9, e.get('d', .5) * 1.1)), t, .2, (rng.random() - .5) * .6)
    elif ty == 'rustle': put(fx, rustle(.7, e.get('v', 1.)), t, .16, -.2)
    elif ty == 'tap': put(fx, tap(), t, .3)
    elif ty == 'whoosh': put(fx, whoosh(.45, 1.), t, .35, -.4)
    elif ty == 'ping': put(fx, ping(), t, .16, .35)
    elif ty == 'flip': put(fx, flip(), t, .38, .3)
    elif ty == 'steps':
        for k in range(e['n']): put(fx, step(.9), t + k * e['dt'], .3, -.6 + k * .4)
    elif ty == 'wiper': put(fx, wiper(), t, .14, .2)
    elif ty == 'horn': put(fx, horn(), t, .06, .6)
    elif ty == 'step': put(fx, step(e.get('v', 1.), e.get('wet', 0), e.get('run', 0)), t, .22 if e.get('run') else .18, .1)
    elif ty == 'heart': put(fx, heart(), t, .7)
    elif ty == 'rise': put(fx, knife(.7, 1.), t - .05, .35); put(fx, whoosh(.5, 1.), t, .25)
    elif ty == 'unroll': put(fx, unroll(), t, .35, .4)
    elif ty == 'cloth': put(fx, rustle(.5, .8), t, .12, 0)
    elif ty == 'knee': put(fx, thump(.4, 60)[:int(.3 * SR)], t, .2)
    elif ty == 'click': put(fx, click(), t, .3, .3)
    elif ty == 'water': pass
# clock ticks in S09, accelerating with the hands
s9 = sid('S09'); t = s9['t0'] + .1
while t < s9['t1']:
    put(fx, tap(.8), t, .12 * (.6 + .4 * (t - s9['t0']) / 12), .25); t += max(.09, 1.0 - .9 * ((t - s9['t0']) / 12) ** 1.5)
# keyboard typing in S08
for k in range(90):
    tt = 44.2 + k * .13 + rng.random() * .05
    if 50.2 < tt < 52.4 or tt > 55.8: continue
    put(fx, tap(.4 + rng.random() * .3), tt, .06, .2)
amb += fx

# ---------------- voice
dur = json.load(open(os.path.join(HERE, 'voice/dur.json')))
for lid, t0 in LINES.items():
    x, sr = sf.read(os.path.join(HERE, 'voice', lid + '.wav'))
    if x.ndim == 2: x = x.mean(1)
    if sr != SR: x = soxr.resample(x, sr, SR)
    x = compress(x / (np.abs(x).max() + 1e-9) * .8, thr=.2, ratio=3)
    put(voc, x, t0, 1.0, 0)
# a touch of room on the voice
vr = np.zeros_like(voc); d1, d2 = int(.023 * SR), int(.041 * SR)
vr[d1:] += voc[:-d1] * .08; vr[d2:] += voc[:-d2] * .05
voc += lp(vr.T, 3000).T

# ---------------- music, ducked under the voice
music, sr = sf.read(os.path.join(HERE, 'out/score.wav'))
music = music[:N]; music = np.pad(music, ((0, N - len(music)), (0, 0)))
env = np.abs(voc).mean(1); env = lp(env, 6)
env = np.clip(env / (env.max() * .15 + 1e-9), 0, 1)
duck = 1 - .68 * env                         # ≈ −8 dB under the voice
music *= duck[:, None]; amb *= (1 - .45 * env)[:, None]

# balance (RMS): voice ~10 dB above music
def rms(x): return np.sqrt(np.mean(x ** 2) + 1e-12)
vm = voc[np.abs(voc).mean(1) > 1e-3]
gv = .1 / (rms(vm) + 1e-9); voc *= gv
music *= 1.05; amb *= .85
# digital silences (picture holds black / the turn)
for a, b, keep_fx in [(HIT['slam'] + .12, HIT['drum1'] - .002, False), (HIT['silence0'], HIT['silence1'] - .002, True)]:
    i0, i1 = int(a * SR), int(b * SR)
    music[i0:i1] = 0; voc[i0:i1] = 0
    if keep_fx:   # only the heartbeat survives
        hb = np.zeros((N, 2)); put(hb, heart(), HIT['heart'], .7 * .9 * .55); amb[i0:i1] = hb[i0:i1]
    else: amb[i0:i1] = 0
mix = limit(music + amb + voc, .95)

# ---------------- write (optionally cut to a span)
a = int((args.t0 or 0) * SR); b = int((args.t1 if args.t1 is not None else DUR) * SR)
os.makedirs(os.path.join(args.out, 'stems'), exist_ok=True)
for name, x in [('stems/music', music), ('stems/ambience', amb), ('stems/vocal', voc), ('mix', mix)]:
    sf.write(os.path.join(args.out, name + '.wav'), x[a:b].astype(np.float32), SR, subtype='PCM_24')
print('stems →', os.path.join(args.out, 'stems'), '· mix →', os.path.join(args.out, 'mix.wav'), f'· {(b - a) / SR:.2f} s')
