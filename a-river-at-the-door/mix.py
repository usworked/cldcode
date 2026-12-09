"""A River at the Door: score, foley, ambience and voice -> out/mix.wav (48 kHz stereo).
The score has no melodic instruments: clock ticks, heartbeat, daf (frame drum) and darbuka, breath, water, wind,
and synthesised air-tone drones. Everything is placed from out/timeline.json and events.json (exported from the page).
Run: LIB=<library> $LIB/.venv/bin/python mix.py"""
import os, sys, json
import numpy as np, soundfile as sf, soxr
LIB = os.environ.get('LIB', '/root/lemo-opuscar'); sys.path.insert(0, LIB)
from core.audio import sampler as S
from core.audio.sfx import SR, add, limit, compress, lp, hp, bp, noise, brown, norm, t_, env_exp, thump, creak, whoosh

HERE = os.path.dirname(os.path.abspath(__file__))
TL = json.load(open(os.path.join(HERE, 'out', 'timeline.json'))); T = TL['T']
EV = json.load(open(os.path.join(HERE, 'events.json')))['ev']
DUR = TL['DUR']; N = int(DUR * SR)
rng = np.random.default_rng(11); S.seed(3)
music, amb, fx, vox = (np.zeros((N, 2), np.float32) for _ in range(4))
db = lambda d: 10 ** (d / 20)

def curve(points, n=N):
    """piecewise-linear gain over the film: [(t, gain), ...]"""
    ts = np.array([p[0] for p in points]); gs = np.array([p[1] for p in points])
    return np.interp(np.arange(n) / SR, ts, gs).astype(np.float32)

def seg_noise(d, kind='pink'):
    x = rng.standard_normal(int(round(d * SR)))
    if kind == 'brown': x = np.cumsum(x); x -= np.linspace(x[0], x[-1], len(x)); x = hp(x, 20)
    elif kind == 'pink': x = lp(x, 1800, 1) * .7 + x * .08
    return (x / (np.abs(x).max() + 1e-9)).astype(np.float32)

def bed(x, t0, t1, gain, fade=.6, pan=0., buf=None, wide=True):
    """place a bed between t0 and t1 with fades; wide = decorrelated stereo"""
    buf = amb if buf is None else buf
    d = t1 - t0; n = min(int(d * SR), len(x), N - int(t0 * SR)); x = x[:n]
    e = np.minimum(1, np.minimum(np.arange(n) / (fade * SR + 1), (n - np.arange(n)) / (fade * SR + 1)))
    s = int(t0 * SR)
    if wide and x.ndim == 1:
        y = np.roll(x, int(.013 * SR))
        buf[s:s + n, 0] += x * e * gain; buf[s:s + n, 1] += y * e * gain
    else: add(buf, x * e, t0, gain, pan)

# ---------------------------------------------------------------- synthesised sounds
def tick(v=1.):
    d = .05; tt = t_(d)
    x = hp(noise(d), 2000) * env_exp(d, .0012) * .6 + sum(a * np.sin(2 * np.pi * f * tt) * env_exp(d, tau) for f, a, tau in [(2400, .7, .008), (3900, .4, .005), (1300, .3, .012)])
    return norm(x) * v
def heart(v=1.):
    def lub(f, a): d = .22; tt = t_(d); return np.sin(2 * np.pi * f * tt * (1 - tt * .8)) * env_exp(d, .045) * a + lp(noise(d), 140) * env_exp(d, .02) * a * .4
    x = np.zeros(int(.5 * SR)); a = lub(52, 1); b = lub(46, .7); x[:len(a)] += a; s = int(.2 * SR); x[s:s + len(b)] += b
    return norm(x) * v
def scrape(d=.6, v=1.):
    n = int(d * SR); tt = np.arange(n) / SR
    x = bp(noise(d), 1400, 6500, 2)
    grain = (rng.random(n) > .985) * rng.random(n) * 4; grain = lp(grain, 900)
    rasp = 1 + .7 * np.sin(2 * np.pi * (38 + 20 * tt / d) * tt) + grain
    e = np.minimum(1, tt / .05) * np.exp(-((tt / d - .45) ** 2) / .09)
    body = bp(noise(d), 300, 900, 1) * .35
    return norm((x * rasp + body) * e) * v
def drip(v=1.):
    d = 1.4; tt = t_(d); f = 1350 * np.exp(-tt * 9) + 650
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * env_exp(d, .07) + hp(noise(d), 3000) * env_exp(d, .002) * .3
    return norm(x) * v
def coin(v=1.):
    d = 1.2; tt = t_(d)
    x = sum(a * np.sin(2 * np.pi * f * tt) * env_exp(d, tau) for f, a, tau in [(2140, .8, .25), (3420, .6, .16), (5260, .4, .09), (6880, .25, .06), (1230, .3, .3)])
    x = x + hp(noise(d), 4000) * env_exp(d, .003) * .5
    y = np.zeros_like(x); s = int(.11 * SR); y[s:] += x[:-s] * .35   # a small bounce
    return norm(x + y) * v
def buzz(d=.55, v=1., muffled=False):
    tt = t_(d); x = np.sign(np.sin(2 * np.pi * 165 * tt)) * (.6 + .4 * np.sin(2 * np.pi * 31 * tt))
    x = lp(x, 500 if muffled else 1600) * np.minimum(1, np.minimum(tt / .02, (d - tt) / .03))
    return norm(x) * v
def alarm(v=1.):
    out = np.zeros(int(1.6 * SR))
    for k in range(4):
        d = .16; tt = t_(d); f = 1320 if k % 2 == 0 else 1760
        b = (np.sin(2 * np.pi * f * tt) + .3 * np.sin(4 * np.pi * f * tt)) * np.minimum(1, np.minimum(tt / .004, (d - tt) / .01))
        s = int(k * .2 * SR); out[s:s + len(b)] += b
    return norm(out) * v
def rustle(d=.5, v=1.):
    tt = t_(d); x = bp(noise(d), 900, 5000, 2) * (lp(np.abs(noise(d)), 18) * 3) * np.sin(np.pi * np.minimum(1, tt / d))
    return norm(x) * v
def footstep(v=1., wet=1.):
    d = .16; tt = t_(d)
    x = np.sin(2 * np.pi * 85 * tt) * env_exp(d, .018) + bp(noise(d), 600, 3000) * env_exp(d, .012) * .5 + hp(noise(d), 3500) * env_exp(d, .03) * .3 * wet
    return norm(x) * v
def slam(kind, v=1.):
    d = 1.6; tt = t_(d)
    if kind == 0: x = np.sin(2 * np.pi * 62 * tt) * env_exp(d, .09) + bp(noise(d), 200, 1400) * env_exp(d, .03) * .8 + np.sin(2 * np.pi * 180 * tt) * env_exp(d, .05) * .4
    elif kind == 1: x = np.sin(2 * np.pi * 55 * tt) * env_exp(d, .12) + sum(a * np.sin(2 * np.pi * f * tt) * env_exp(d, .25) for f, a in [(310, .25), (742, .15), (1180, .08)]) + bp(noise(d), 300, 2500) * env_exp(d, .02) * .6
    else:
        hiss = hp(noise(d), 2500) * np.exp(-((tt - .1) ** 2) / .01) * .4
        x = np.sin(2 * np.pi * 70 * tt) * env_exp(d, .08) + bp(noise(d), 150, 900) * env_exp(d, .04) * .7 + hiss
    tail = lp(noise(d), 300) * env_exp(d, .35) * .15
    return norm(x + tail) * v
def chime(v=1.):   # train door warning: two electronic tones (not bells)
    out = np.zeros(int(.9 * SR))
    for k, f in enumerate([880, 660]):
        d = .32; tt = t_(d); b = np.sin(2 * np.pi * f * tt) * np.minimum(1, np.minimum(tt / .01, (d - tt) / .06)); s = int(k * .36 * SR); out[s:s + len(b)] += b
    return norm(out) * v
def squeak(v=1.):
    d = .35; tt = t_(d); f = 900 + 500 * tt / d
    return norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * tt / d) * (.6 + .4 * np.sin(2 * np.pi * 45 * tt)) + bp(noise(d), 1500, 4000) * .2) * v
def boom(v=1.):
    d = 4.0; tt = t_(d)
    sub = np.sin(2 * np.pi * (44 + 10 * np.exp(-tt * 6)) * tt) * env_exp(d, .9)
    skin = bp(noise(d), 60, 400, 2) * env_exp(d, .12) * .6
    return norm(sub + skin + np.sin(2 * np.pi * 88 * tt) * env_exp(d, .5) * .3) * v
def swell(d=1.0, v=1.):   # reversed air swell into a hit
    tt = t_(d); x = bp(noise(d), 300, 5000, 1) * (tt / d) ** 3
    return norm(x) * v
def chirp(v=1.):   # a small bird: two quick FM sweeps
    out = np.zeros(int(.4 * SR))
    for k in range(2 + int(rng.random() * 3)):
        d = .05 + rng.random() * .05; tt = t_(d); f0 = 3000 + rng.random() * 2500; f = f0 + (rng.random() - .3) * 2500 * tt / d
        b = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * tt / d); s = int(k * .08 * SR); out[s:s + len(b)] += b
    return norm(out) * v

def airtone(freqs, d, gains=None, breath=.35, vib=.004):
    """drone of breathy reed-like tones: harmonics with slow vibrato + narrow-band breath at the partials"""
    tt = t_(d); out = np.zeros(len(tt))
    for i, f in enumerate(freqs):
        g = 1 if gains is None else gains[i]
        ph = 2 * np.pi * f * (tt + vib * np.sin(2 * np.pi * (.17 + i * .05) * tt) / (2 * np.pi * .17))
        tone = sum(np.sin(ph * h + h) / h ** 1.6 for h in range(1, 7))
        air = sum(bp(rng.standard_normal(len(tt)), f * h * .985, f * h * 1.015, 1) / h for h in (1, 2, 3)) * 9
        amp = .75 + .25 * np.sin(2 * np.pi * (.07 + i * .031) * tt + i)
        out += (tone * (1 - breath) + air * breath) * amp * g
    return lp(out, 2600).astype(np.float32)

# ---------------------------------------------------------------- score
D2, Eb2, E2, A2, D3, Eb3, A3, D4, Fs4, A4 = 73.42, 77.78, 82.41, 110.0, 146.83, 155.56, 220.0, 293.66, 369.99, 440.0
def sm(t, inst, var, vel, pan=0., gain=1.):
    try: add(music, S.hit(inst, var, vel), t, gain, pan)
    except Exception as e: print('sample', inst, var, e)

# hook: clock ticks every second, heartbeat accelerating 70 -> 124, a low rising pressure; all to zero at SNOOZE
for k in range(5):
    tk = .25 + k * .95
    if tk < T['snooze']: add(music, tick(.5), tk, .35, .5)
t = .3; bpm = 70
while t < T['snooze'] - .15:
    add(music, lp(heart(1), 400), t, .22 + .12 * t / 4, 0); bpm = 70 + 54 * (t / T['snooze']) ** 1.4; t += 60 / bpm
pres = airtone([D2 / 2 * 1.0, D2], T['snooze'] - .1, [1, .5], breath=.6)
bed(pres * np.linspace(.1, 1, len(pres)) ** 2, .05, T['snooze'] - .05, .22, fade=.02, buf=music)

# title + dawn: unresolved drone (D against E-flat)
dr = airtone([D3, Eb3, A2], T['late'] - T['title'] + .5, [1, .55, .7])
bed(dr, T['title'], T['late'] + .3, .16, fade=1.2, buf=music)
sm(T['title'], 'frame_drum', 'large', .55, 0, .9)
sm(T['sunCrest'], 'frame_drum', 'large_muted', .45, -.2, .7)

# the rush and noon: maqsum on darbuka at 96, quieter on the train, half-time frame drum at noon
def maqsum(t0, t1, bpm, gain=1., fill=0.):
    b = 60 / bpm; e = b / 2; t = t0; bar = 0
    pat = [('darbuka_doom', 0), ('darbuka_tak', 1), ('darbuka_tak', 3), ('darbuka_doom', 4), ('darbuka_tak', 6)]
    while t < t1 - 1e-6:
        for v, k in pat:
            tt = t + k * e
            if tt < t1: sm(tt, 'world_perc', v, .55 + .25 * (k == 0) + rng.random() * .1, (-.25 if 'doom' in v else .25), gain)
        if fill and rng.random() < fill:
            for k in (5, 7): sm(t + k * e, 'world_perc', 'darbuka_pa', .4 + rng.random() * .2, .4, gain * .8)
        t += 4 * b; bar += 1
g96 = 60 / 96
maqsum(T['late'], T['train'], 96, 2.2)
maqsum(T['train'], T['office'], 96, 1.5)
for k in range(int((T['office'] - T['late']) / (g96 / 2))):
    tt = T['late'] + k * g96 / 2
    if tt < T['office']: add(music, tick(.4), tt, .12 if tt < T['train'] else .08, .6)
t = T['office']
while t < T['lapse'] - 1e-6:
    sm(t, 'frame_drum', 'large_muted', .5, -.1, 1.8); sm(t + 2 * g96, 'frame_drum', 'small', .38, .2, 1.4); t += 4 * g96
dr2 = airtone([D2, A2], T['lapse'] - T['late'], [1, .6], breath=.5)
bed(dr2, T['late'], T['lapse'], .07, fade=2, buf=music)

# the afternoon: the clock accelerates (96 -> 132), the drone climbs a semitone
RB = TL['rampBeats']
for i, b in enumerate(RB):
    add(music, tick(.6), b, .22 + .2 * i / len(RB), .55)
    nb = RB[i + 1] if i + 1 < len(RB) else T['doors']
    if i > len(RB) * .45: add(music, tick(.4), (b + nb) / 2, .14, .55)
    if i % 2 == 0: sm(b, 'world_perc', 'darbuka_doom', .55 + .3 * i / len(RB), -.25, 1.6)
    else: sm(b, 'world_perc', 'darbuka_tak', .5 + .3 * i / len(RB), .25, 1.6)
    if i % 4 == 0: sm(b, 'frame_drum', 'large', .45 + .3 * i / len(RB), 0, 1.4)
d = T['doors'] - T['lapse']; tt = t_(d)
gl = (D3 * (1 + (2 ** (1 / 12) - 1) * (tt / d) ** 1.5))
climb = np.sin(2 * np.pi * np.cumsum(gl) / SR) + .5 * np.sin(4 * np.pi * np.cumsum(gl) / SR) + bp(rng.standard_normal(len(tt)), 140, 330) * 3
bed(lp(climb, 1500) * (tt / d), T['lapse'], T['doors'], .09, fade=.5, buf=music)

# three doors: low daf under each slam, ticks between
g132 = 60 / 132
for s in T['slam']: sm(s, 'frame_drum', 'large', .8, 0, 1.0); sm(s, 'gran_cassa', 'hit', .55, 0, .7)
for k in range(12): add(music, tick(.4), T['doors'] + k * g132 + g132 / 2, .12, .5)
# his face: a slow pulse, the E-flat drone alone
for k in range(0, 18, 2): sm(T['face'] + k * g132, 'frame_drum', 'large_muted', .42, 0, .7)
bed(airtone([Eb2, Eb3], T['roof'] - T['face'] + .5, [1, .4]), T['face'], T['roof'] + .3, .1, fade=1, buf=music)

# sunset: full maqsum at 132 with claps, denser in the fast cuts, dead stop on the coin
maqsum(T['roof'], T['fast'], 132, .75, fill=.3)
maqsum(T['fast'], T['coin'], 132, 1.0, fill=.8)
t = T['roof']
while t < T['coin'] - 1e-6:
    sm(t, 'frame_drum', 'large', .6, -.1, .8)
    if t >= T['fast'] - 1e-6: sm(t + 2 * g132, 'frame_drum', 'large', .55, .1, .7)
    for k in (1, 3):
        if t + k * g132 < T['coin'] and t >= T['fast'] - 4 * g132: sm(t + k * g132, 'claps', 'group', .5, .3, .5)
    t += 4 * g132
for k in range(int((T['coin'] - T['fast']) / (g132 / 2))): add(music, tick(.4), T['fast'] + k * g132 / 2, .1, .6)
sun = airtone([D3, Eb3, A3, D4], T['coin'] - T['roof'], [1, .5, .6, .3], breath=.4)
tt = t_(T['coin'] - T['roof']); bed(sun * (.4 + .6 * tt / tt[-1]), T['roof'], T['coin'], .12, fade=.02, buf=music)
add(music, swell(2.2, 1), T['coin'] - 2.2, .25, 0)

# the turn: a slow heart at 60 on the frame drum; the drone returns on D and A (the open fifth)
for k in range(int((T['room'] - T['hands']) / 1.0)):
    sm(T['hands'] + k, 'frame_drum', 'large_muted', .35 + .1 * (k % 2 == 0), 0, 1.0 if k % 2 == 0 else .6)
fifth = airtone([D2, A2, D3], T['end'] - T['hands'], [1, .7, .5], breath=.45)
bed(fifth, T['hands'], T['end'], .14, fade=2.5, buf=music)
# prayer: one soft daf per posture; at the forehead, the deepest sound in the film; the drone blooms (F-sharp: light)
for k in ('standAt', 'takbir', 'ruku', 'itidal'): sm(T[k], 'frame_drum', 'large', .5, 0, .75)
add(music, swell(1.2, 1), T['sujood'] - 1.2, .3, 0)
add(music, boom(1), T['sujood'], .45, 0); sm(T['sujood'], 'frame_drum', 'large', .85, 0, 1.0); sm(T['sujood'], 'gran_cassa', 'hit', .5, 0, .6)
bloom = airtone([D3, A3, D4, Fs4, A4], DUR - T['sujood'], [.8, .7, .6, .45, .3], breath=.4)
tt = t_(DUR - T['sujood']); bg = np.minimum(1, tt / 1.5) * np.clip((T['endTitle'] + 3.5 - T['sujood'] - tt) / 3.5, 0, 1)
bed(bloom * bg, T['sujood'], DUR, .07, fade=.05, buf=music)
sm(T['endTitle'], 'frame_drum', 'large', .45, 0, .6)

# ---------------------------------------------------------------- ambience beds
L = lambda d: seg_noise(d, 'brown')
bed(lp(seg_noise(4.5), 500), 0, T['snooze'], .05, fade=.3)                                          # room at night
bed(lp(L(10), 800) * .7 + hp(seg_noise(10), 4000) * .05, T['title'], T['late'], .05, fade=1)       # dawn air
for k in range(10): add(amb, chirp(1), T['dawn'] + .4 + k * .5 + rng.random() * .3, .06, rng.random() - .5)
# street: drizzle hiss + traffic
bed(bp(seg_noise(8), 3000, 9000) * 1.3 + lp(L(8), 220) * 1.2, T['street'], T['train'], .14, fade=.3)
# train: rumble with motion, rail joints
d = T['office'] - T['train'] + .5; tt = t_(d)
bed(lp(L(d), 160) * (1 + .3 * np.sin(2 * np.pi * 1.7 * tt)) + np.sin(2 * np.pi * 98 * tt) * .08, T['train'], T['office'] + .5, .2, fade=.4)
for k in range(int(d / 1.15)): add(amb, thump(.6, 110), T['train'] + .3 + k * 1.15, .1, -.3); add(amb, thump(.5, 105), T['train'] + .42 + k * 1.15, .08, .3)
# office: air handling + keyboards
bed(lp(L(30), 300) + np.sin(2 * np.pi * 120 * t_(30)) * .05, T['office'], T['doors'], .07, fade=.5)
for k in range(60): add(amb, tick(.3), T['office'] + rng.random() * (T['doors'] - T['office']), .025, rng.random() - .5)
# rooftop: wind, traffic below
d = T['coin'] - T['roof'] + .9; tt = t_(d)     # J-cut: the rooftop wind arrives under his face
bed(bp(L(d), 150, 900) * (.7 + .3 * np.sin(2 * np.pi * .13 * tt)) + lp(L(d), 200) * .6, T['roof'] - .9, T['coin'], .12, fade=.02)
# after the coin: near silence, one car far away
add(amb, lp(seg_noise(3), 500) * np.sin(np.pi * t_(3) / 3), T['coin'] + .7, .05, .6)
# night room tone, then down to digital zero before the drip
bed(lp(seg_noise(13), 450), T['night'], T['tap'] - .9, .045, fade=1)
for k in range(5): add(fx, tick(.3), T['night'] + 1.5 + k * 1.7, .05, .2)
# water: the tap, the hands, the river
d = T['river'] - T['tapOn']; tt = t_(d)
bed(bp(seg_noise(d), 700, 7000) * (1 + .4 * lp(rng.standard_normal(len(tt)), 12) * 8), T['tapOn'], T['river'] + .3, .12, fade=.08)
d = T['room'] - T['river'] + 1.2; tt = t_(d)   # J-cut: the river is heard under the hands before it is seen
bed(lp(L(d), 600) * .8 + bp(seg_noise(d), 300, 2400) * (lp(np.abs(rng.standard_normal(len(tt))), 6) * 4), T['river'] - 1.2, T['room'], .12, fade=1.0)
for k in range(9): add(amb, chirp(1), T['river'] + .5 + k * 1.4 + rng.random() * .5, .05, rng.random() - .5)
# prayer room, city wind, dawn
bed(lp(seg_noise(T['city'] - T['room']), 450), T['room'], T['city'], .04, fade=.6)
bed(bp(L(7), 200, 1500), T['city'], T['end'] + .5, .07, fade=1)
bed(lp(L(DUR - T['end']), 800) * .7, T['end'], T['endTitle'] + 1, .05, fade=1.5)
for k in range(9): add(amb, chirp(1), T['end'] + .8 + k * .75 + rng.random() * .3, .06, rng.random() - .5)

# ---------------------------------------------------------------- foley from the page's events
for e in EV:
    t, ty = e['t'], e['type']
    if ty == 'scrape': add(fx, scrape(max(.4, min(1.1, e.get('d', .6))), 1), t, .16, -.2)
    elif ty == 'tap': add(fx, tick(1), t, .25, .2)
    elif ty == 'alarm': add(fx, alarm(1), t, .2, .2)
    elif ty == 'rustle': add(fx, rustle(.6, 1), t, .2, -.2)
    elif ty == 'run': add(fx, footstep(1, 1.4), t, .2, 0)
    elif ty == 'buzz': add(fx, buzz(.5, 1), t, .14, .3); add(fx, buzz(.5, 1), t + .8, .12, .3)
    elif ty == 'chair': add(fx, creak(1), t, .12, .2)
    elif ty == 'step': add(fx, footstep(1, .3), t, (.32 if e.get('big') else .16) * (.5 if e.get('far') else 1), .1)
    elif ty == 'glassdoor': add(fx, whoosh(.4, 1), t - .4, .08, .5); add(fx, thump(.5, 140), t, .12, .5)
    elif ty == 'slam': add(fx, slam(e['kind'], 1), t, .45, 0)
    elif ty == 'beep': add(fx, chime(1), t, .1, 0)
    elif ty == 'coin': add(fx, coin(1), t, .3, .2)
    elif ty == 'drip': add(fx, drip(1), t, .3, 0)
    elif ty == 'tapon': add(fx, squeak(1), t, .1, .2)
    elif ty == 'unroll': add(fx, rustle(1.2, 1), t, .18, 0); add(fx, thump(.4, 90), t + 1.2, .1, .2)
    elif ty == 'cloth': add(fx, rustle(.5, 1), t - .3, .08, 0)
    elif ty == 'forehead': add(fx, rustle(.3, 1), t - .1, .1, 0)
# muffled snooze buzz under the bedclothes, a breath before the drip, breaths in prayer
add(fx, buzz(.5, 1, True), 5.6, .06, .2); add(fx, buzz(.5, 1, True), 6.4, .05, .2)
for t in (143.0, 149.2, 153.0): add(fx, lp(noise(1.2), 700) * np.sin(np.pi * t_(1.2) / 1.2), t, .05, 0)

# ---------------------------------------------------------------- voice: compressed, placed, and the music ducked under it
dur = json.load(open(os.path.join(HERE, 'voice', 'dur.json')))
duck = np.ones(N, np.float32)
for lid, t0 in TL['LINES']:
    x, sr = sf.read(os.path.join(HERE, 'voice', lid + '.wav'), dtype='float32')
    if x.ndim > 1: x = x.mean(1)
    x = soxr.resample(x, sr, SR)
    x = hp(x, 70); x = compress(x / (np.abs(x).max() + 1e-9) * .9, thr=.2, ratio=3.2)
    x = x / (np.sqrt(np.mean(x ** 2)) + 1e-9) * db(-19)
    add(vox, x, t0, 1.0, 0)
    a, b = int((t0 - .15) * SR), int((t0 + len(x) / SR + .35) * SR); duck[max(0, a):b] = db(-12)
k = int(.12 * SR); duck = np.convolve(duck, np.ones(k) / k, mode='same').astype(np.float32)   # smooth the ducking edges
# a touch of room on the narrator
from scipy.signal import fftconvolve
ir = (np.random.default_rng(5).standard_normal(int(.5 * SR)) * np.exp(-np.arange(int(.5 * SR)) / (.12 * SR))).astype(np.float32) * .02
for c in range(2): vox[:, c] += fftconvolve(vox[:, c], ir)[:N] * (.6 if c else .5)
spk = np.concatenate([vox[int(t0 * SR):int((t0 + dur[lid]) * SR)] for lid, t0 in TL['LINES']])
vox *= db(-18.0) / (np.sqrt(np.mean(spk ** 2)) + 1e-12)   # speech level fixed after the room

# ---------------------------------------------------------------- silences: digital zero
def zero(t0, t1):
    a, b = int(t0 * SR), int(t1 * SR)
    music[a:b] = 0; amb[a:b] = 0
zero(T['snooze'] + .05, T['title'] - .02)       # after SNOOZE: only the voice
zero(T['coin'] + .55, T['coin'] + .7)
music[int((T['coin'] + .5) * SR):int(101.5 * SR)] = 0
zero(T['tap'] - .3, T['drip'] - .01)
fx[int((T['tap'] - .3) * SR):int((T['drip'] - .01) * SR)] = 0

# ---------------------------------------------------------------- balance and master
room = lambda x, mix=.15: S.room(x, size=.45, mix=mix)
music = room(music, .18); fx = room(fx, .12)
# the score rises through the day: louder as the pressure builds, quieter at the turn
shape = curve([(0, 1.5), (T['snooze'], 1.8), (T['title'], 1.0), (T['late'], 1.3), (T['office'], 1.2), (T['lapse'], 1.3), (T['doors'], 1.9),
               (T['face'], 1.3), (T['roof'], 1.6), (T['fast'], 2.1), (T['coin'], 2.4), (T['coin'] + .5, 1.0), (T['hands'], 1.1), (T['sujood'], 1.3), (DUR, 1.0)])
music *= shape[:, None]
mix = music * duck[:, None] + amb * duck[:, None] + fx + vox
for a, b in ((0, 4.2), (15, 40), (55, 68), (68.4, 73.8), (82, 90), (94.2, 100.2), (122, 141), (155, 165)):
    sl = slice(int(a * SR), int(b * SR)); print(f'{a:6.1f}-{b:6.1f}  music {20*np.log10(np.sqrt(np.mean((music[sl]*duck[sl,None])**2))+1e-12):6.1f}  voice {20*np.log10(np.sqrt(np.mean(vox[sl]**2))+1e-12):6.1f}  all {20*np.log10(np.sqrt(np.mean(mix[sl]**2))+1e-12):6.1f}')
for c in range(2): mix[:, c] = limit(mix[:, c], .95)
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
sf.write(os.path.join(HERE, 'out', 'mix.wav'), mix.astype(np.float32), SR, subtype='FLOAT')
for name, b in (('music', music), ('amb', amb), ('fx', fx), ('vox', vox)):
    r = np.sqrt(np.mean(b ** 2)); print(f'{name:6s} rms {20 * np.log10(r + 1e-12):6.1f} dBFS  peak {20 * np.log10(np.abs(b).max() + 1e-12):6.1f}')
print('out/mix.wav', mix.shape[0] / SR, 's')

# speech clarity per line: the voice against everything else under it
worst = []
for lid, t0 in TL['LINES']:
    sl = slice(int(t0 * SR), int((t0 + dur[lid]) * SR)); rest = (mix - vox)[sl]
    worst.append((20 * np.log10(np.sqrt(np.mean(vox[sl] ** 2)) / (np.sqrt(np.mean(rest ** 2)) + 1e-12)), lid))
worst.sort(); print('voice over the rest, dB (lowest five):', ' '.join(f'{lid} {v:.1f}' for v, lid in worst[:5]))
