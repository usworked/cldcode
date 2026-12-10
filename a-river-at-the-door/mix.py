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

# ---------------------------------------------------------------- more foley, scene by scene
def env(d, a=.01, r=.05):
    tt = t_(d); return np.minimum(1, np.minimum(tt / max(a, 1e-4), (d - tt) / max(r, 1e-4))).clip(0, 1)
def glass_tap(v=1.):
    d = .12; tt = t_(d)
    return norm(sum(a * np.sin(2 * np.pi * f * tt) * env_exp(d, tau) for f, a, tau in [(3100, .5, .01), (5200, .3, .006)]) + bp(noise(d), 200, 900) * env_exp(d, .015) * .6) * v
def breath(d=1.0, out=True, v=1.):
    tt = t_(d); x = bp(noise(d), 350, 2600, 2) * .7 + bp(noise(d), 900, 1400, 2) * .5 + hp(noise(d), 3500) * .15
    shape = (np.sin(np.pi * tt / d) ** (1.5 if out else .7)) * ((1 - tt / d * .5) if out else (.5 + tt / d * .5))
    return norm(x * shape) * v
def gasp(v=1.):
    d = .35; tt = t_(d); x = bp(noise(d), 600, 3200, 2) * np.minimum(1, tt / .04) * np.exp(-tt / .12)
    return norm(x + bp(noise(d), 1100, 1500, 2) * np.exp(-tt / .1) * .6) * v
def spring(v=1.):
    d = .7; tt = t_(d)
    x = sum(a * np.sin(2 * np.pi * f * (1 + .02 * np.sin(2 * np.pi * 9 * tt)) * tt) * env_exp(d, tau) for f, a, tau in [(640, .5, .18), (930, .35, .12), (1420, .25, .08)])
    c = creak(1); n = min(len(c), len(tt)); x[:n] += c[:n] * .4
    return norm(x) * v
def splash(v=1.):
    d = .35; tt = t_(d); x = hp(noise(d), 900) * env_exp(d, .05) * 1.0
    for k in range(4):
        f = 1400 + rng.random() * 2600; s0 = int((.03 + rng.random() * .15) * SR); dd = d - s0 / SR
        x[s0:] += np.sin(2 * np.pi * f * t_(dd)) * env_exp(dd, .02) * .3
    return norm(x) * v
def vehicle(d=4.0, p0=-1., p1=1., v=1.):
    """a bus passing close: engine + tyres on a wet road, louder at the centre, pitch falling (doppler), panned across"""
    tt = t_(d); u = tt / d; f = 52 * (1.06 - .12 * u)
    eng = lp(np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) + .5 * np.sin(4 * np.pi * np.cumsum(f) / SR), 500)
    tyre = bp(noise(d), 600, 5000) * 1.2
    a = np.exp(-((u - .5) ** 2) / .03) + .15
    m = norm((eng * .7 + tyre) * a)
    out = np.zeros((len(tt), 2), np.float32); pan = p0 + (p1 - p0) * u
    out[:, 0] = m * np.cos((pan + 1) * np.pi / 4) * 1.414; out[:, 1] = m * np.sin((pan + 1) * np.pi / 4) * 1.414
    return out * v
def horn(v=1.):
    d = .7; tt = t_(d); x = sum(np.sign(np.sin(2 * np.pi * f * tt)) * .5 + np.sin(2 * np.pi * f * tt) for f in (392, 494))
    return norm(lp(x, 1400) * env(d, .02, .08)) * v
def murmur(d, rate=5., v=1.):
    """voices too far away to understand: noise through two moving formants, chopped into syllables"""
    tt = t_(d); x = np.zeros(len(tt))
    for k in range(5):
        syl = (np.sin(2 * np.pi * (rate + k * .7) * tt + rng.random() * 6) > .2).astype(float); syl = lp(syl, 18)
        x += (bp(noise(d), 300 + 90 * k, 900 + 120 * k) + bp(noise(d), 1400 + 200 * k, 2600 + 150 * k) * .5) * syl * (.6 + .4 * np.sin(2 * np.pi * (.2 + .07 * k) * tt + k))
    return norm(x) * v
def chuckle(v=1.):
    d = .9; tt = t_(d); pulses = lp((np.sin(2 * np.pi * 5.2 * tt) > .3).astype(float), 25) * np.exp(-tt / .5)
    return norm((bp(noise(d), 500, 1300, 2) + bp(noise(d), 1700, 2600, 2) * .5) * pulses) * v
def swell_noise(d=.6, lo=400, hi=5000, v=1., rev=False):
    tt = t_(d); e = np.sin(np.pi * tt / d) ** 2
    x = bp(noise(d), lo, hi) * e
    return norm(x[::-1] if rev else x) * v
def squeal(d=1.8, v=1.):
    tt = t_(d); f = 2350 + 60 * np.sin(2 * np.pi * 6 * tt) + 120 * tt / d
    return norm(lp(np.sin(2 * np.pi * np.cumsum(f) / SR) + .3 * np.sin(4 * np.pi * np.cumsum(f) / SR), 6000) * (tt / d) ** 1.5 * env(d, .02, .15)) * v
def paper(v=1.):
    d = .35; tt = t_(d); x = hp(noise(d), 1500) * (lp(np.abs(noise(d)), 40) * 6) * np.sin(np.pi * tt / d)
    return norm(x) * v
def typing(d, rate=9., v=1.):
    out = np.zeros(int(d * SR)); t = 0.
    while t < d - .06:
        k = tick(.6 + rng.random() * .4); s0 = int(t * SR); out[s0:s0 + len(k)] += k[:len(out) - s0] * (.5 + rng.random() * .5)
        t += rng.exponential(1 / rate) + .03
    return out * v
def clink(v=1.):
    d = .6; tt = t_(d)
    return norm(sum(a * np.sin(2 * np.pi * f * tt) * env_exp(d, tau) for f, a, tau in [(2480, .6, .12), (4130, .4, .07), (6210, .25, .04)])) * v
def blip(v=1.):
    out = np.zeros(int(.25 * SR))
    for k, f in enumerate((1180, 1580)):
        d = .07; tt = t_(d); b = np.sin(2 * np.pi * f * tt) * env(d, .004, .03); s0 = int(k * .08 * SR); out[s0:s0 + len(b)] += b
    return norm(out) * v
def latch(v=1.):
    d = .1; tt = t_(d); return norm(sum(np.sin(2 * np.pi * f * tt) * env_exp(d, .012) for f in (2900, 4300)) + bp(noise(d), 1000, 5000) * env_exp(d, .005)) * v
def motor(d=1.0, v=1.):
    tt = t_(d); x = sum(np.sin(2 * np.pi * 118 * h * tt) / h for h in (1, 2, 3, 4)) + bp(noise(d), 200, 800) * .6
    return norm(x * env(d, .15, .2)) * v
def hiss(d=.6, v=1.):
    tt = t_(d); return norm(hp(noise(d), 2200) * env(d, .01, .3) * np.exp(-tt / (d * .7))) * v
def flutter(v=1.):
    d = .7; tt = t_(d); return norm(bp(noise(d), 300, 2200) * (np.sin(2 * np.pi * 13 * tt) > 0) * np.exp(-tt / .4)) * v
def shutter(v=1.):
    out = np.zeros(int(.2 * SR)); k = tick(1); out[:len(k)] += k; s0 = int(.07 * SR); out[s0:s0 + len(k)] += k * .7
    return out * v
def swipe(v=1.):
    d = .16; tt = t_(d); return norm(bp(noise(d), 2000, 6500) * np.sin(np.pi * tt / d)) * v
def plop(v=1.):
    d = .25; tt = t_(d); f = 700 * np.exp(-tt * 14) + 180
    return norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * env_exp(d, .05) + bp(noise(d), 500, 3000) * env_exp(d, .01) * .4) * v
def train_horn(v=1.):
    d = 2.2; tt = t_(d); x = sum(np.sign(np.sin(2 * np.pi * f * tt)) * .4 + np.sin(2 * np.pi * f * tt) for f in (233, 277))
    return norm(lp(x, 900) * env(d, .15, .6)) * v
def kneel(v=1.):
    return norm(thump(1, 95)[:int(.2 * SR)] + rustle(.2, 1)[:int(.2 * SR)] * .5) * v

FX = lambda t, x, g, p=0.: add(fx, x, t, g, p)
AM = lambda t, x, g, p=0.: add(amb, x, t, g, p)
# hook: the alarm vibrating on the duvet, a hand on the sheet, a held breath, the thumb on glass
for k in range(4): FX(T['phoneIn'] + k * .85, buzz(.45, 1, True), .05, .15)
FX(T['hover1'] - .25, rustle(.4, 1), .06, .3)
FX(T['lift'] - .15, breath(.5, False, 1), .07, 0)
FX(T['snooze'], glass_tap(1), .2, .1)
# dawn: a car far off, the sleeper turning under the duvet
AM(T['dawn'] + 1.5, lp(seg_noise(3.5), 700) * np.sin(np.pi * t_(3.5) / 3.5), .04, -.5)
FX(T['dawn'] + 3.2, rustle(.8, 1), .05, -.4)
# 7:41: the phone buzzing against the mattress; the bed springs and a gasp as he sits up
for k in range(2): FX(T['late'] + .1 + k * .8, buzz(.5, 1), .09, .2)
FX(T['bolt'] + .05, spring(1), .14, -.1); FX(T['bolt'] + .02, gasp(1), .12, 0)
# street: splashes under some steps, his breath, a bus passing, a horn, voices, other people's steps
runs = [e['t'] for e in EV if e['type'] == 'run']
for i, t in enumerate(runs):
    if i % 3 == 1: FX(t, splash(1), .12, 0)
    if i % 2 == 0: FX(t + .05, breath(.28, True, 1), .06, 0)
_v = vehicle(4.5, -1, 1, 1); _s = int((T['street'] + 1.6) * SR); amb[_s:_s + len(_v)] += _v * .1   # already panned in stereo
AM(T['street'] + 5.0, horn(1), .03, .7)
AM(T['street'] + .1, lp(murmur(7.3, 4.5, 1), 2500), .025, 0)
for k in range(14): AM(T['street'] + .2 + k * .5 + rng.random() * .2, footstep(.6, .8), .035, rng.random() * 1.6 - .8)
# train: tunnel lamps whoosh past, a page turns, a passenger's phone, the straps creak, the brakes as the train slows
for k in range(int((T['office'] - T['train']) / 2.3)): AM(T['train'] + .6 + k * 2.3, swell_noise(.7, 300, 3000, 1), .05, (-1) ** k * .4)
FX(T['train'] + 4.2, paper(1), .06, -.5); FX(T['train'] + 9.1, paper(1), .05, -.5)
for k in range(5): FX(T['train'] + 2 + k * 2.6 + rng.random(), swipe(1), .03, .5)
for k in range(6): FX(T['train'] + 1.2 + k * 2.4, lp(creak(1), 2500), .03, .1)
AM(T['office'] - 2.4, squeal(2.4, 1), .03, .3)
# office at noon: his typing, a mouse, a cup somewhere, a colleague's footsteps, the chair rolling back
FX(T['office'] + .1, typing(T['buzz'] - T['office'] + 1.8, 9, 1), .06, -.1)
for t in (T['office'] + 1.0, T['office'] + 3.2): FX(t, tick(.8), .04, -.1)
AM(T['office'] + 1.7, clink(1), .03, .6)
for k in range(5): FX(43.2 + k * .26, footstep(.7, .2), .07, .5 - k * .1)
FX(T['stand'], swell_noise(.5, 150, 1200, 1), .08, .1); FX(T['stand'] + .1, rustle(.4, 1), .06, 0)
AM(T['stepCut'] + .3, motor(2.5, 1), .015, -.6)
for t in (49.4, 50.0): FX(t, rustle(.3, 1), .03, .4)
# afternoon time-lapse: each jump of time is a short reverse whoosh; typing comes in bursts; notifications
RB = TL['rampBeats']
for i in range(0, len(RB), 2): FX(RB[i] - .25, swell_noise(.3, 800, 7000, 1, rev=True), .05, (-1) ** i * .3)
for i in range(1, len(RB), 3): FX(RB[i], typing(.35, 14, 1), .05, -.1)
for t in (57.8, 61.9, 64.4, 66.7): FX(t, blip(1), .035, .4)
# doors: the latch before the wooden door, the lift's motor and its two tones, the train's hiss
FX(T['slam'][0] - .04, latch(1), .12, 0)
AM(T['doorCut'][1] + .1, motor(1.6, 1), .05, 0); FX(T['doorCut'][1] + .2, blip(1), .05, 0)
FX(T['slam'][2] - .55, hiss(.7, 1), .1, 0)
# his face: slow breaths, the office murmuring behind him
FX(T['face'] + 2.0, breath(1.3, True, 1), .06, 0); FX(80.75, breath(1.4, True, 1), .07, 0)
AM(T['face'], lp(murmur(T['roof'] - T['face'], 4, 1), 1800), .012, .4)
# the rooftop: friends' voices and laughter, bottles, a pigeon, a phone camera, traffic horns below
AM(T['roof'] - .3, lp(murmur(T['coin'] - T['roof'] + .3, 5.5, 1), 3000), .05, -.2)
for t in (83.4, 86.2, 88.9, 91.6, 94.4, 96.7): FX(t, chuckle(1), .06, rng.random() * .8 - .6)
for t in (84.6, 88.0, 95.2): FX(t, clink(1), .05, -.3)
FX(86.0, flutter(1), .05, .8); FX(89.3, shutter(1), .05, .3)
for t in (85.3, 92.5, 97.9): AM(t, horn(1), .015, rng.random() * 1.4 - .7)
# night: the wall clock, the phone scrolled and put down, the bed, a sigh
for k in range(int(T['tap'] - .9 - T['night'] - .5)): FX(T['night'] + .5 + k, tick(.5), .02, -.6)
FX(T['night'] + .4, lp(creak(1), 2000), .05, .1)
for k in range(6): FX(T['night'] + 1.0 + k * 1.6 + rng.random() * .4, swipe(1), .04, .2)
FX(114.9, breath(1.6, True, 1), .08, 0); FX(116.4, thump(.4, 150), .06, .2)
# the hands under the water: sleeves, splashes
FX(T['hands'] + .1, rustle(.5, 1), .05, 0)
for k in range(8): FX(T['hands'] + .6 + k * .6 + rng.random() * .2, splash(1), .05, rng.random() - .5)
# the river: water lapping at the steps, the reeds in the wind
for k in range(14): AM(T['river'] + .5 + k * .95 + rng.random() * .3, plop(1), .03, rng.random() * 1.4 - .7)
for t in (130.0, 135.5, 139.5): AM(t, rustle(1.4, 1), .03, -.7)
# prayer: bare feet onto the mat, the knees, the palms, his breath; after the prostration he sits back
for t in (142.55, 143.05): FX(t, footstep(.4, 0), .06, 0)
for t in (154.3, 154.55): FX(t, kneel(1), .1, 0)
FX(154.95, rustle(.2, 1), .06, 0)   # palms on the mat
FX(157.6, rustle(.6, 1), .06, 0); FX(158.3, breath(1.6, True, 1), .06, 0)
# the city: a train's horn far away
AM(T['city'] + 2.0, train_horn(1), .02, -.5)
# dawn again: he lifts his face to the light: cloth, a breath in, a breath out
FX(T['salamR'] - .1, rustle(.5, 1), .05, 0); FX(T['salamR'] + .2, breath(1.2, False, 1), .06, 0); FX(T['salamR'] + 1.8, breath(1.8, True, 1), .06, 0)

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
# the narrator stays dry: no room, no echo
spk = np.concatenate([vox[int(t0 * SR):int((t0 + dur[lid]) * SR)] for lid, t0 in TL['LINES']])
vox *= db(-18.0) / (np.sqrt(np.mean(spk ** 2)) + 1e-12)   # speech level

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
# the four stems, exactly as they sit in the mix (ducking included), so music + ambience + voice + sfx = the mix
STEMS = {'music': music * duck[:, None], 'ambience': amb * duck[:, None], 'voice': vox, 'sfx': fx}
mix = sum(STEMS.values())
for a, b in ((0, 4.2), (15, 40), (55, 68), (68.4, 73.8), (82, 90), (94.2, 100.2), (122, 141), (155, 165)):
    sl = slice(int(a * SR), int(b * SR)); print(f'{a:6.1f}-{b:6.1f}  music {20*np.log10(np.sqrt(np.mean(STEMS["music"][sl]**2))+1e-12):6.1f}  voice {20*np.log10(np.sqrt(np.mean(vox[sl]**2))+1e-12):6.1f}  all {20*np.log10(np.sqrt(np.mean(mix[sl]**2))+1e-12):6.1f}')
# master gain to -14 LUFS (measured by ffmpeg's EBU R128 meter), applied to the mix and every stem alike
import subprocess, tempfile, re
FF = os.environ.get('FFMPEG', '/root/ffmpeg7/ffmpeg' if os.path.exists('/root/ffmpeg7/ffmpeg') else 'ffmpeg')
def lufs(x):
    with tempfile.NamedTemporaryFile(suffix='.wav') as f:
        sf.write(f.name, x.astype(np.float32), SR, subtype='FLOAT')
        out = subprocess.run([FF, '-hide_banner', '-nostats', '-i', f.name, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
    return float(re.findall(r'I:\s+(-?[0-9.]+) LUFS', out)[-1])
g = db(-14.0 - lufs(mix))
for k in STEMS:   # each stem at the master gain, its own peaks held under -1 dBFS, so the files never clip
    STEMS[k] = STEMS[k] * g
    for c in range(2): STEMS[k][:, c] = limit(STEMS[k][:, c], db(-1.0))
mix = sum(STEMS.values())
print(f'master gain {20 * np.log10(g):+.1f} dB')
master = mix.copy()
for c in range(2): master[:, c] = limit(master[:, c], db(-1.5))
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True); os.makedirs(os.path.join(HERE, 'stems'), exist_ok=True)
sf.write(os.path.join(HERE, 'out', 'mix.wav'), master.astype(np.float32), SR, subtype='FLOAT')
for i, (name, b) in enumerate(STEMS.items(), 1):
    sf.write(os.path.join(HERE, 'stems', f'{i}-{name}.flac'), np.clip(b, -1, 1).astype(np.float32), SR, subtype='PCM_24')
    r = np.sqrt(np.mean(b ** 2)); print(f'stems/{i}-{name}.flac  rms {20 * np.log10(r + 1e-12):6.1f} dBFS  peak {20 * np.log10(np.abs(b).max() + 1e-12):6.1f}')
d = master - sum(STEMS.values()); print(f'stems sum vs mix: largest difference {20 * np.log10(np.abs(d).max() + 1e-12):.1f} dBFS (the true-peak limiter)')
print('out/mix.wav', mix.shape[0] / SR, 's')

# speech clarity per line: the voice against everything else under it
worst = []
for lid, t0 in TL['LINES']:
    sl = slice(int(t0 * SR), int((t0 + dur[lid]) * SR)); rest = (mix - STEMS['voice'])[sl]
    worst.append((20 * np.log10(np.sqrt(np.mean(STEMS['voice'][sl] ** 2)) / (np.sqrt(np.mean(rest ** 2)) + 1e-12)), lid))
worst.sort(); print('voice over the rest, dB (lowest five):', ' '.join(f'{lid} {v:.1f}' for v, lid in worst[:5]))
