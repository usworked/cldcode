"""Two Tapes — every sound the camcorder would have recorded → mix.wav (48 kHz stereo).
Fluorescent hum and ballasts, the IN SESSION lamp's buzz, tape hiss, linoleum footsteps, breathing, cloth,
PA (original chime + voice through a ceiling speaker), the operator's quiet lines, camcorder mechanics,
marker squeaks, the lamp relay, the camera set down, the tracking tear and two digital silences.
All timings come from events.json (exported from the page's window.EV), the same source as the picture.
Also writes voices_fx/<id>.wav (processed voices) for the speech re-check.
Run: LIB=<library> $LIB/.venv/bin/python mix.py"""
import sys, os, json
HERE = os.path.dirname(os.path.abspath(__file__))
LIB = os.environ.get('LIB') or os.path.abspath(os.path.join(HERE, '../..'))
sys.path.insert(0, LIB)
import numpy as np, soundfile as sf, soxr
from scipy.ndimage import uniform_filter1d, maximum_filter1d
from core.audio.sfx import SR, bp, lp, hp, add, limit, compress
from core.audio.sampler import room

rng = np.random.default_rng(1996)
E = json.load(open(os.path.join(HERE, 'events.json'))); DUR = E['dur']; EV = E['ev']; N = int(DUR * SR) + SR
ev = lambda ty: [e for e in EV if e['type'] == ty]
one = lambda ty: ev(ty)[0]
tt = np.arange(N) / SR
def nz(n): return rng.standard_normal(n)
def sec(d): return int(round(d * SR))
def env_ar(n, a, r):
    x = np.ones(n); na = min(n, sec(a)); x[:na] = np.linspace(0, 1, na)
    nr = min(n, sec(r)); x[n - nr:] *= np.exp(-np.linspace(0, 5, nr)); return x
def fade(n, fi=.01, fo=.01):
    x = np.ones(n); a, b = min(n, sec(fi)), min(n, sec(fo)); x[:a] = np.linspace(0, 1, a); x[n - b:] *= np.linspace(1, 0, b); return x
def bus(): return np.zeros((N, 2))
def put(b, x, t, g=1., pan=0.):
    if x.ndim == 2:
        i = sec(t); j = min(N, i + len(x))
        if i < N and j > i: b[i:j] += x[:j - i] * g
    else: add(b, x.astype(np.float64), t, g, pan)
def nrm(x): return x / (np.abs(x).max() + 1e-9)

TREC0 = one('recOn')['t'] + .3; TOFF = one('recOff')['t']
TEAR = one('tear'); TAPE2 = TEAR['t'] + TEAR['d']
HUSH = [(e['t'], e['t'] + e['d']) for e in ev('hush')]
LAMP_OFF = one('lampOff')['t']; SETDOWN = one('setDown')['t']
alive = ((tt > TREC0) & (tt < TOFF)).astype(float)
tape2 = (tt >= TAPE2).astype(float)

# ———————— Voices ————————
def load_voice(i):
    y, sr = sf.read(os.path.join(HERE, 'voices', i + '.wav'))
    if y.ndim > 1: y = y.mean(1)
    return soxr.resample(y, sr, SR)
def tapewow(x, depth, rate=.5, flutter=.0012, speed=1.0):
    n = len(x); t = np.arange(n) / SR
    sp = speed * (1 + depth * np.sin(2 * np.pi * rate * t) + flutter * np.sin(2 * np.pi * 7.1 * t))
    pos = np.cumsum(sp); pos -= pos[0]
    m = pos < n - 1
    return np.interp(pos[m], np.arange(n), x)
def speaker(x, far=.45, wow=0., speed=1.0):
    """Ceiling speaker: band-pass, paper-cone resonance, light saturation, a school hall's reverb (kept dry enough to understand)"""
    y = bp(x, 300 + 60 * far, 3700 - 900 * far, 2)
    y = y + .45 * bp(y, 1100, 1700, 2)
    y = np.tanh(2.0 * nrm(y)) / np.tanh(2.0)
    if wow or speed != 1.0: y = tapewow(y, wow, speed=speed)
    y = np.pad(y, (0, sec(2.2)))
    wet = room(np.stack([y, y], 1), size=.45 + .25 * far, mix=1.0, damp=.55)
    dry = np.stack([y, y], 1)
    return dry * (1 - .35 * far) + wet * (.16 + .42 * far)
def murmur(x):
    """The operator: close to the camcorder mic, quiet, a breath layer following the voice"""
    x = nrm(x)
    envl = uniform_filter1d(np.abs(x), sec(.03))
    air = bp(nz(len(x)), 1400, 6000, 2) * envl * .9
    y = x * .8 + lp(x, 250) * .85 + air * .3
    y = hp(y, 70)
    return nrm(compress(nrm(y), .25, 3.0))

os.makedirs(os.path.join(HERE, 'voices_fx'), exist_ok=True)
vo, pa = bus(), bus()
voice_act = np.zeros(N)
for e in ev('line'):
    i, t = e['id'], e['t']; x = load_voice(i); t2 = t >= TAPE2
    if e['who'] == 'PA':
        last = i == 'p3'                               # the last line must survive the footsteps: drift less
        y = nrm(speaker(x, .42 if not t2 else (.4 if last else .5), wow=(.0015 if last else .003) if t2 else 0., speed=(.993 if last else .985) if t2 else 1.0))
        put(pa, y, t, .6)
        sf.write(os.path.join(HERE, 'voices_fx', i + '.wav'), y[:, 0].astype(np.float32), SR)
    else:
        y = murmur(x)
        g = {'o1': .55, 'o2': .5, 'o3': .52, 'o4': .42, 'o5': .42, 'o6': .36}[i]
        put(vo, y, t, g, -.04)
        sf.write(os.path.join(HERE, 'voices_fx', i + '.wav'), y.astype(np.float32), SR)
    a = sec(t); voice_act[a:a + len(x)] = 1

# Chime: three original bell tones (C5–A4–F4), synthesised, through the same speaker; on tape 2 it has drifted flat
def bell(midi, d=1.6):
    n = sec(d); t = np.arange(n) / SR; f = 440 * 2 ** ((midi - 69) / 12)
    y = sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-t / (tau)) for r, a, tau in [(1, 1, .9), (2.01, .35, .45), (2.98, .18, .3), (4.16, .08, .18)])
    return y * np.minimum(1, t / .004)
for e in ev('chime'):
    det = -.6 if e['tape'] == 2 else 0.
    c = np.zeros(sec(2.4))
    for j, (p, dt) in enumerate([(72, 0), (69, .38), (65, .76)]):
        b = bell(p + det); c[sec(dt):sec(dt) + len(b)] += b[:len(c) - sec(dt)]
    sc = speaker(c, .45, wow=.002 if e['tape'] == 2 else 0.)
    put(pa, nrm(sc) * .26, e['t'])
    voice_act[sec(e['t']):sec(e['t'] + 1.2)] = np.maximum(voice_act[sec(e['t']):sec(e['t'] + 1.2)], .6)

# ———————— Fluorescent hum + ballasts ————————
wob = 1 + .004 * np.sin(2 * np.pi * .13 * tt) + .002 * np.sin(2 * np.pi * .71 * tt)
ph = 2 * np.pi * 120 * np.cumsum(wob) / SR
hum = sum(a * np.sin(k * ph + k * 1.3) for k, a in [(1, 1.), (2, .55), (3, .42), (4, .22), (5, .16), (7, .06)])
buzz = bp(np.sign(np.sin(ph)) * .3 + nz(N) * .05, 900, 3200, 2) * .5
whine = np.sin(2 * np.pi * 9150 * tt + .3 * np.sin(2 * np.pi * .2 * tt)) * .05
# near Room 108 (in the cross corridor) the hum is closer; the lamp adds its own buzz until it clicks off
near = np.clip(np.interp(tt, [0, 22.0, 24.5, TEAR['t'], TAPE2, 54.0, 57.0, 72.8], [0, 0, 1, 1, 0, 0, 1, 1]), 0, 1)
lampbuzz = bp(np.sign(np.sin(ph * .5)) + nz(N) * .1, 400, 2600, 2) * near * (tt < LAMP_OFF)
hum_bed = (hum * .1 + buzz * .05 + whine * .25) * (1 + .35 * near) * (1 - .2 * tape2) + lampbuzz * .012
for t0, t1 in [(5.6, 8.6), (39.5, 42.5)]:             # the failing tube at z = −7.55, passed on both walks
    for k in range(3):
        a = rng.uniform(t0, t1); d = rng.uniform(.3, .9); n = sec(d)
        z = bp(nz(n), 1800, 4200, 2) * (rng.random(n // 480 + 1).repeat(480)[:n] > .5) * env_ar(n, .05, .2)
        hum_bed[sec(a):sec(a) + n] += z * .02
hum_bed *= alive
hb = np.stack([hum_bed, np.roll(hum_bed, 37)], 1)

# ———————— Tape hiss ————————
hiss = hp(nz(N), 3500, 2) * .006 * alive
hs = np.stack([hiss, np.roll(hiss, 91)], 1)

# ———————— Foley ————————
fx = bus()
for e in ev('step'):   # rubber soles on polished linoleum: a heel tap, a dull body, and now and then a squeak
    n = sec(.22); t = np.arange(n) / SR; v = e['v'] * rng.uniform(.85, 1.1)
    heel = lp(hp(nz(n), 1200), 5000) * np.exp(-t / .006) * .3
    body = np.sin(2 * np.pi * rng.uniform(90, 120) * t) * np.exp(-t / .03) + lp(nz(n), 600) * np.exp(-t / .025) * .9
    x = heel + body
    if rng.random() < .22:
        f = rng.uniform(1600, 2600); sq = np.sin(2 * np.pi * np.cumsum(np.full(n, f) + 300 * np.sin(2 * np.pi * 30 * t)) / SR) * np.exp(-np.maximum(t - .03, 0) / .03) * (t > .03)
        x = x + sq * .18
    far = e.get('far')
    if far is not None:   # walking away from the camera on the floor: quieter, duller, wetter
        x = lp(x, 2500 - 1700 * far)
        st = room(np.stack([x, x], 1), size=.6, mix=.35 + .4 * far, damp=.5)
        put(fx, st, e['t'], .2 * (1 - .5 * far)); continue
    put(fx, x * v, e['t'], .17 if e['tape'] == 1 else .13, rng.uniform(-.15, .15))
for e in ev('rustle'):
    d = rng.uniform(.35, .6); n = sec(d)
    x = bp(nz(n), 1500, 6500, 2) * env_ar(n, d * .3, d * .5) * (.5 + .5 * np.abs(uniform_filter1d(nz(n), 300)) * 8)
    put(fx, x * e['v'], e['t'], .07, rng.uniform(-.3, .3))
def clack(n=.08, k=None):
    k = k or sec(n); t = np.arange(k) / SR
    return hp(nz(k), 1500) * np.exp(-t / .006) + np.sin(2 * np.pi * 180 * t) * np.exp(-t / .02) * .8
def motor(d, f0, f1):
    k = sec(d); t = np.arange(k) / SR; f = np.linspace(f0, f1, k); p = 2 * np.pi * np.cumsum(f) / SR
    return (np.sin(p) + .4 * np.sin(2 * p) + .2 * np.sin(3 * p)) * env_ar(k, .05, d * .6) * .3 + bp(nz(k), 800, 3000) * .05 * env_ar(k, .05, d * .6)
r0 = one('recOn')['t']; put(fx, clack(), r0, .2); put(fx, motor(.6, 120, 230), r0 + .05, .1)
put(fx, clack(), TOFF, .25); put(fx, motor(.7, 230, 60), TOFF + .03, .14)
for e in ev('zoom'):
    k = sec(e['d']); t = np.arange(k) / SR; p = 2 * np.pi * np.cumsum(1350 + 60 * np.sin(2 * np.pi * 11 * t)) / SR
    x = (np.sin(p) + .15 * np.sign(np.sin(p))) * fade(k, .06, .1) + bp(nz(k), 2000, 5000) * .15 * fade(k, .06, .1)
    put(fx, bp(x, 700, 5000), e['t'], .03)
for e in ev('af'):
    for j in range(rng.integers(3, 6)):
        k = sec(.012); c = hp(nz(k), 3000) * np.exp(-np.arange(k) / SR / .002); put(fx, c, e['t'] + j * rng.uniform(.04, .09), .08)
for e in ev('marker'):   # felt tip on a sticky note: stick-slip squeak with a rising, wavering pitch
    k = sec(e['d']); t = np.arange(k) / SR
    f = 900 + 500 * np.sin(np.pi * t / t[-1]) + 120 * np.sin(2 * np.pi * 13 * t) + rng.standard_normal(k).cumsum() * .02
    pulses = (np.diff(np.floor(np.cumsum(f / SR)), prepend=0) > 0).astype(float)
    sq = sum(bp(pulses, fc * .9, fc * 1.1, 2) for fc in (1300, 2400, 3700))
    sq = sq + bp(nz(k), 2500, 7000) * .25
    put(fx, nrm(sq) * fade(k, .02, .04), e['t'], .13, .1)
k = sec(.25); t = np.arange(k) / SR   # the note pressed onto the door
put(fx, lp(nz(k), 900) * np.exp(-t / .02) + bp(nz(k), 2000, 6000) * np.exp(-t / .05) * .4, one('tap')['t'], .12)
k = sec(.15); t = np.arange(k) / SR   # the lamp's relay, and its ballast ticking off
put(fx, clack(k=k) * .9 + np.sin(2 * np.pi * 2900 * t) * np.exp(-t / .03) * .25, LAMP_OFF, .18)
k = sec(.4); t = np.arange(k) / SR    # the camera set down on the linoleum: plastic clack, body thud
put(fx, clack(k=k) * 1.2 + np.sin(2 * np.pi * 75 * t) * np.exp(-t / .05) * 1.1 + lp(nz(k), 400) * np.exp(-t / .03), SETDOWN, .11)
put(fx, clack(.05) * .4, SETDOWN + .11, .2)

# ———————— Breathing ————————
br = bus()
def breath(tin, d_in, d_out, g, far=0.):
    n1, n2 = sec(d_in), sec(d_out)
    a = bp(nz(n1), 900, 2800, 2) * np.sin(np.linspace(0, np.pi, n1)) ** 1.5
    b = bp(nz(n2), 400, 1900, 2) * np.sin(np.linspace(0, np.pi, n2)) ** 2 * .7
    if far: a, b = lp(a, 1200), lp(b, 900)
    put(br, a, tin, g); put(br, b, tin + d_in + .08, g)
me = [(e['t'] - .5, e['t'] + 2.0) for e in ev('line') if e['who'] == 'ME']
t = 1.0
while t < SETDOWN - .5:
    if HUSH[0][0] - .7 < t < HUSH[0][1]: t = HUSH[0][1] + .05; breath(t, .2, 1.6, .05); t += 2.2; continue   # held → one long exhale
    if TEAR['t'] - .3 < t < TAPE2 + .4: t = TAPE2 + .4; continue
    if HUSH[1][0] - .5 < t < HUSH[1][1] + 2.2: t = HUSH[1][1] + 2.2; continue
    per, g = (2.5, .028) if t < 22 else (2.0, .036) if t < TEAR['t'] else (3.6, .02)
    if not any(a < t < b for a, b in me): breath(t, per * .32, per * .4, g * 1.4)
    t += per * rng.uniform(.92, 1.08)
ex = one('exhale'); breath(ex['t'], .4, 2.2, .03, far=1.)

# ———————— Assembly ————————
duck = 1 - .6 * np.clip(uniform_filter1d(maximum_filter1d(voice_act, sec(.3)), sec(.25)), 0, 1)
duckfx = 1 - .45 * np.clip(uniform_filter1d(maximum_filter1d(voice_act, sec(.3)), sec(.25)), 0, 1)
mix = hb * .42 * duck[:, None] + hs + fx * duckfx[:, None] + br + pa + vo
# tracking tear: the whole mix chopped + a burst of tape noise
a, b = sec(TEAR['t']), sec(TAPE2)
gate = uniform_filter1d(np.repeat((rng.random((b - a) // 960 + 1) > .45).astype(float), 960)[:b - a], 48)
mix[a:b] *= gate[:, None]
burst = bp(nz(b - a), 300, 7000) * .13 * np.sin(np.linspace(0, np.pi, b - a)) ** .5 + bp(nz(b - a), 60, 400) * .07
mix[a:b] += np.stack([burst, np.roll(burst, 13)], 1)
# the two silences: digital zero, tails included
for h0, h1 in HUSH:
    a, b = sec(h0), sec(h1); mix[a - sec(.005):a] *= np.linspace(1, 0, sec(.005))[:, None]; mix[a:b] = 0
    mix[b:b + sec(.25)] *= np.linspace(0, 1, sec(.25))[:, None]
# after REC stops: nothing
a = sec(TOFF + .35); mix[a:] = 0
mix = mix[:int(DUR * SR)]
for c in range(2): mix[:, c] = limit(mix[:, c], .95)
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
sf.write(os.path.join(HERE, 'out', 'mix.wav'), mix.astype(np.float32), SR)
def db(x): return 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-12)
print('mix peak %.3f  rms %.1f dB' % (np.abs(mix).max(), db(mix)))
for name, b_ in [('hum', hb * .42), ('hiss', hs), ('fx', fx), ('breath', br), ('pa', pa), ('vo', vo)]:
    print('  %-7s %6.1f dB' % (name, db(b_[:int(DUR * SR)])))
