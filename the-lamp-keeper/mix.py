"""Score, ambience, narration and foley for THE LAMP KEEPER, all synthesised from events.json.
Writes four separate stems (out/stems/music.wav, ambience.wav, vocal.wav, sfx.wav) and their sum out/mix.wav.
Optional: --slice T0 T1 DIR  also writes the stems + mix cut to [T0, T1) into DIR (used for per-shot renders)."""
import json, sys, os
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, fftconvolve, resample_poly

HERE = os.path.dirname(os.path.abspath(__file__))
SR = 48000
R = np.random.default_rng(1)
E = json.load(open(f'{HERE}/events.json')); DUR = E['dur']; EV = E['ev']
N = int((DUR + 1.5) * SR)
SHOTS = {e['id']: e for e in EV if e['type'] == 'shot'}
def T(sid, off=0.): return SHOTS[sid]['t'] + off
def end(sid): return SHOTS[sid]['t'] + SHOTS[sid]['d']

# ---------------- dsp helpers ----------------
def tt(d): return np.arange(int(d * SR)) / SR
def noise(d): return R.standard_normal(int(d * SR))
def filt(x, kind, f, o=2): return sosfilt(butter(o, f, kind, fs=SR, output='sos'), x)
def env(d, a=.005, tau=.3):
    t = tt(d); return np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / tau)
def nrm(x, p=1.): m = np.abs(x).max(); return x / m * p if m > 0 else x
class Bus:
    def __init__(s): s.L = np.zeros(N); s.R = np.zeros(N)
    def add(s, x, at, g=1., pan=0.):
        i = int(at * SR)
        if i >= N or len(x) == 0: return
        if i < 0: x = x[-i:]; i = 0
        n = min(len(x), N - i); l = np.cos((pan + 1) * np.pi / 4); r = np.sin((pan + 1) * np.pi / 4)
        s.L[i:i + n] += x[:n] * g * l * 1.414; s.R[i:i + n] += x[:n] * g * r * 1.414
    def st(s): return np.stack([s.L, s.R], 1)
def reverb(x, sec=1.6, wet=.25, damp=4000):
    ir = noise(sec) * np.exp(-tt(sec) / (sec / 5)); ir = filt(ir, 'low', damp); ir /= np.sqrt((ir ** 2).sum())
    return x * (1 - wet) + fftconvolve(x, ir)[:len(x)] * wet

# ---------------- instruments ----------------
def drum(f=70, d=.7, v=1.):
    t = tt(d); ph = 2 * np.pi * np.cumsum(f * (1 + 1.2 * np.exp(-t / .03))) / SR
    return nrm(np.sin(ph) * env(d, .002, .22) + .35 * filt(noise(d), 'low', 600) * env(d, .001, .03)) * v
def clapper(v=1., p=1.):
    d = .12; t = tt(d); x = sum(a * np.sin(2 * np.pi * f * p * t) * np.exp(-t / tau) for f, a, tau in [(1150, 1, .025), (2600, .6, .012), (640, .4, .03)])
    return nrm(x + .3 * filt(noise(d), 'high', 2500) * np.exp(-t / .003)) * v
def gong(f0=110, d=6., v=1., glide=-.06):
    t = tt(d); x = np.zeros_like(t)
    for k, (m, a, tau) in enumerate([(1, 1, 3.), (1.52, .6, 2.), (2.33, .5, 1.5), (2.9, .35, 1.), (3.7, .3, .7), (4.6, .2, .5)]):
        f = f0 * m * (1 + glide * (1 - np.exp(-t / .5))); x += a * np.sin(2 * np.pi * np.cumsum(f) / SR + k) * np.exp(-t / tau)
    x += .25 * filt(noise(d), 'band', [300, 3000]) * np.exp(-t / .08)
    return nrm(x * np.minimum(1, t / .004)) * v
def cymbal(d=3., v=1.):
    t = tt(d); return nrm(filt(noise(d), 'high', 3500) * np.exp(-t / .9) * np.minimum(1, t / .002) + .3 * filt(noise(d), 'band', [500, 2000]) * np.exp(-t / .2)) * v
def pellet(v=1.):
    out = np.zeros(int(.25 * SR))
    for k in range(4): c = clapper(.6 - k * .1, 1.6); i = int(k * .045 * SR); out[i:i + len(c)] += c[:len(out) - i]
    return out * v
def mtof(m): return 440 * 2 ** ((m - 69) / 12)
def fiddle(notes, gain=1.):
    """notes: list of (t, dur, midi, slide_from) -> erhu-like bowed line, with slides and vibrato."""
    tot = max(t + d for t, d, *_ in notes) + .5; out = np.zeros(int(tot * SR))
    for t0, d, m, *rest in notes:
        sl = rest[0] if rest else None; t = tt(d + .3)
        f = mtof(m) * np.ones_like(t)
        if sl is not None: f *= 2 ** ((sl - m) / 12 * np.exp(-t / .09))
        f *= 1 + .007 * np.sin(2 * np.pi * 5.6 * t) * np.minimum(1, t / .4)
        ph = 2 * np.pi * np.cumsum(f) / SR
        x = sum(np.sin(ph * k) / k ** 1.1 for k in range(1, 12))
        x = filt(x, 'band', [700, 3200]) * 1.6 + filt(x, 'low', 900) * .5
        a = np.minimum(1, t / .12) * np.minimum(1, np.maximum(0, d + .25 - t) / .25)
        x *= a * (1 + .06 * np.sin(2 * np.pi * 3 * t))
        i = int(t0 * SR); out[i:i + len(x)] += x[:len(out) - i]
    return nrm(out) * gain
def flute(notes, gain=1., breath=.12):
    tot = max(t + d for t, d, *_ in notes) + .6; out = np.zeros(int(tot * SR))
    for t0, d, m, *rest in notes:
        t = tt(d + .4); f = mtof(m) * (1 + .004 * np.sin(2 * np.pi * 5 * t) * np.minimum(1, t / .5))
        ph = 2 * np.pi * np.cumsum(f) / SR; x = np.sin(ph) + .2 * np.sin(2 * ph) + .06 * np.sin(3 * ph)
        x += breath * filt(noise(d + .4), 'band', [mtof(m) * .8, mtof(m) * 3]) * 3
        a = np.minimum(1, t / .08) * np.minimum(1, np.maximum(0, d + .35 - t) / .35); x *= a
        i = int(t0 * SR); out[i:i + len(x)] += x[:len(out) - i]
    return nrm(out) * gain
def reed(notes, gain=1.):
    tot = max(t + d for t, d, *_ in notes) + .4; out = np.zeros(int(tot * SR))
    for t0, d, m, *rest in notes:
        t = tt(d + .2); f = mtof(m) * (1 + .012 * np.sin(2 * np.pi * 6.2 * t)); ph = 2 * np.pi * np.cumsum(f) / SR
        x = np.tanh(3 * (np.sin(ph) + .5 * np.sin(2 * ph + .3) + .3 * np.sin(3 * ph)))
        x = filt(x, 'band', [1200, 3000]) * 2 + filt(x, 'low', 1200) * .6
        x *= np.minimum(1, t / .05) * np.minimum(1, np.maximum(0, d + .15 - t) / .15)
        i = int(t0 * SR); out[i:i + len(x)] += x[:len(out) - i]
    return nrm(out) * gain
def drone(d, midi=38, v=1., bright=.3):
    t = tt(d); f = mtof(midi); x = np.zeros_like(t)
    for k, a in [(1, 1), (2, .6), (3, .45), (4, .2), (5, .15 * bright * 3), (6, .1 * bright * 3)]:
        x += a * np.sin(2 * np.pi * f * k * t * (1 + .0015 * k) + k)
    x *= 1 + .15 * np.sin(2 * np.pi * .23 * t)
    fade = np.minimum(1, np.minimum(t / 1.2, (d - t) / 1.0).clip(0))
    return nrm(x * fade) * v

# ---------------- foley ----------------
def whoosh(d=.45, v=1.):
    x = noise(d); t = tt(d); out = np.zeros_like(x); B = 1200
    for i in range(0, len(x), B):
        f = 400 + 2600 * np.sin(np.pi * i / len(x)); out[i:i + B] = filt(x[max(0, i - 4000):i + B], 'band', [f * .6, f * 1.4])[-len(x[i:i + B]):]
    return nrm(out * np.sin(np.pi * t / d) ** 2) * v
def thump(f=60, d=.5, v=1.): return drum(f, d, v)
def slap(v=1.):
    d = .14; t = tt(d); return nrm(filt(noise(d), 'band', [300, 2500]) * np.exp(-t / .02) + .5 * np.sin(2 * np.pi * 180 * t) * np.exp(-t / .03)) * v
def crackle(d=1.5, v=1., dens=60):
    out = np.zeros(int(d * SR))
    for k in range(int(d * dens)):
        i = R.integers(0, len(out) - 800); c = filt(noise(.015), 'high', 1500 + R.random() * 3000) * np.exp(-tt(.015) / .002) * (R.random() ** 2)
        out[i:i + len(c)] += c
    return nrm(out) * v
def fire_bed(d, v=1.):
    t = tt(d); x = filt(noise(d), 'low', 500) * 1.4 + filt(noise(d), 'band', [600, 2500]) * .3
    x *= 1 + .35 * np.sin(2 * np.pi * 1.3 * t) * np.sin(2 * np.pi * .37 * t)
    return nrm(x) * v
def wind(d, v=1.):
    x = noise(d); t = tt(d); out = np.zeros_like(x); B = 4800
    for i in range(0, len(x), B):
        f = max(140, 380 + 160 * np.sin(2 * np.pi * .13 * i / SR) + 90 * np.sin(2 * np.pi * .41 * i / SR)); seg = x[max(0, i - 9600):i + B]
        out[i:i + B] = filt(seg, 'band', [f * .5, f * 1.6])[-len(x[i:i + B]):]
    return nrm(out) * v
def crickets(d, v=1.):
    t = tt(d); x = np.sin(2 * np.pi * 4400 * t) * (np.sin(2 * np.pi * 30 * t) > .3) * (np.sin(2 * np.pi * .9 * t) > 0)
    x2 = np.sin(2 * np.pi * 5100 * t) * (np.sin(2 * np.pi * 26 * t + 1) > .4) * (np.sin(2 * np.pi * .7 * t + 2) > .2)
    return (x * .5 + x2 * .35) * v
def room(d, v=1.): return nrm(filt(noise(d), 'low', 300) + .1 * filt(noise(d), 'band', [800, 1600])) * v
def birds(d, v=1.):
    out = np.zeros(int(d * SR))
    for k in range(int(d * 1.2)):
        s = R.uniform(0, d - .5); n = R.integers(2, 5); f0 = R.uniform(2500, 4200)
        for j in range(n):
            dd = .07; t = tt(dd); f = f0 * (1 + .25 * np.sin(np.pi * t / dd)); x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / dd)
            i = int((s + j * .11) * SR); out[i:i + len(x)] += x[:len(out) - i] * .5
    return out * v
def coins(v=1.):
    out = np.zeros(int(.6 * SR))
    for k in range(9):
        t = tt(.25); f = R.uniform(3000, 6000); x = (np.sin(2 * np.pi * f * t) + .5 * np.sin(2 * np.pi * f * 1.48 * t)) * np.exp(-t / .05)
        i = int(R.uniform(0, .35) * SR); out[i:i + len(x)] += x * R.uniform(.3, 1)
    return nrm(out) * v
def creak(v=1., d=.5):
    t = tt(d); f0 = 90; saw = 2 * ((t * f0 * (1 + .3 * np.sin(2 * np.pi * 7 * t))) % 1) - 1
    return nrm(filt(saw, 'band', [300, 2500]) * np.abs(np.sin(2 * np.pi * 15 * t)) ** 3 * np.sin(np.pi * t / d)) * v
def steps(n=6, gap=.32, v=1., bright=1200, soft=False):
    out = np.zeros(int((n * gap + .3) * SR))
    for k in range(n):
        d = .09; t = tt(d); x = filt(noise(d), 'band', [150, bright]) * np.exp(-t / (.03 if soft else .015)) + .4 * np.sin(2 * np.pi * 90 * t) * np.exp(-t / .02)
        i = int((k * gap + R.uniform(-.02, .02)) * SR); i = max(i, 0); out[i:i + len(x)] += x * R.uniform(.6, 1)
    return nrm(out) * v
def breath(v=1.):
    d = 1.6; t = tt(d); return nrm(filt(noise(d), 'band', [400, 2200]) * np.sin(np.pi * t / d) ** 2 * (1 - .5 * (t > .8))) * v
def snuff(v=1.):
    d = .45; t = tt(d); return nrm(filt(noise(d), 'band', [600, 4000]) * np.exp(-t / .07) + .4 * crackle(d, 1, 40) * np.exp(-t / .2)) * v
def lampon(v=1.):
    d = .7; t = tt(d); x = filt(noise(d), 'low', 700) * np.minimum(1, t / .02) * np.exp(-t / .15)
    return nrm(x + .4 * np.sin(2 * np.pi * 70 * t) * np.exp(-t / .08)) * v
def beads(v=1., n=10):
    out = np.zeros(int(.7 * SR))
    for k in range(n):
        t = tt(.04); x = filt(noise(.04), 'band', [1800, 5000]) * np.exp(-t / .006); i = int(R.uniform(0, .6) * SR); out[i:i + len(x)] += x
    return nrm(out) * v
def gasp(v=1.):
    d = .5; t = tt(d); return nrm(filt(noise(d), 'band', [500, 3000]) * np.minimum(1, t / .04) * np.exp(-t / .15)) * v
def heart(v=1.): out = np.zeros(int(.6 * SR)); a = drum(48, .35); out[:len(a)] += a; out[int(.18 * SR):int(.18 * SR) + len(a)] += a * .6; return out * v
def door(v=1.): return nrm(seq([(thump(55, .6), 0), (creak(.4, .25), 0)])) * v

def seq(parts):
    n = max(int(a * SR) + len(x) for x, a in parts); out = np.zeros(n)
    for x, a in parts: i = int(a * SR); out[i:i + len(x)] += x
    return out
def sfx_of(tp):
    D = {
        'smash': lambda: nrm(seq([(thump(45, .5), 0), (whoosh(.25) * .3, 0)])) * .9,
        'slap': lambda: slap(.8), 'scrape': lambda: nrm(filt(noise(.3), 'band', [800, 3000]) * env(.3, .02, .1)) * .4,
        'oil': lambda: nrm(filt(noise(1.2), 'low', 900) * (np.abs(np.sin(2 * np.pi * 9 * tt(1.2))) ** 4) * env(1.2, .1, .6)) * .5,
        'fwoomp': lambda: lampon(1.), 'whoosh': lambda: whoosh(.45, .7), 'stepsrun': lambda: steps(8, .16, .6),
        'snap': lambda: nrm(filt(noise(.05), 'high', 2000) * env(.05, .0005, .008)) * .9, 'beads': lambda: beads(.7, 14),
        'cut': lambda: slap(.35), 'lampon': lambda: lampon(.8), 'lift': lambda: nrm(filt(noise(.5), 'band', [200, 1200]) * env(.5, .1, .15)) * .5,
        'dog': lambda: nrm(filt(np.sin(2 * np.pi * np.cumsum(500 * (1 + .5 * np.exp(-tt(.25) / .05))) / SR) * env(.25, .01, .08), 'band', [400, 2500])) * .15,
        'cloth': lambda: nrm(filt(noise(.6), 'band', [1000, 5000]) * env(.6, .15, .2)) * .35, 'kneel': lambda: thump(80, .3, .4),
        'touch': lambda: nrm(seq([(thump(90, .3) * .6, 0), (filt(noise(.3), 'band', [200, 900]) * env(.3, .005, .05), 0)])) * .55,
        'thud': lambda: thump(55, .5, 1.), 'dice': lambda: nrm(seq([(clapper(.6, 2.2 + k * .2), k * .08) for k in range(4)])) * .6,
        'coins': lambda: coins(.6), 'blade': lambda: nrm(np.sin(2 * np.pi * 5200 * tt(.8)) * env(.8, .002, .2) + .3 * filt(noise(.8), 'high', 5000) * env(.8, .002, .05)) * .35,
        'grab': lambda: slap(.6), 'tile': lambda: nrm(seq([(clapper(1, .7), 0), (crackle(.12, 1, 80) * .3, 0)])) * .6, 'door': lambda: door(1.),
        'steps': lambda: steps(7, .4, .4, soft=True), 'stepsoft': lambda: steps(10, .42, .3, 900, True), 'creak': lambda: creak(.4),
        'crack': lambda: nrm(filt(noise(.12), 'band', [800, 5000]) * env(.12, .001, .02)) * .8, 'silk': lambda: nrm(filt(noise(.5), 'band', [2000, 7000]) * env(.5, .05, .2)) * .4,
        'clunk': lambda: nrm(seq([(thump(140, .2), 0), (clapper(1, .5) * .5, 0)])) * .6, 'growl': lambda: nrm(filt(noise(1.), 'low', 250) * env(1, .1, .4)) * .7,
        'heavystep': lambda: thump(42, .6, .9), 'bump': lambda: slap(.5), 'tipgong': lambda: gong(220, 2.5, .0, .08), 'clatter': lambda: nrm(seq([(clapper(.8, .9 + k * .15), k * .07) for k in range(5)])) * .55,
        'smashfire': lambda: nrm(seq([(lampon(1), 0), (whoosh(.5), 0)])) * 1.0, 'crackle': lambda: crackle(2., .5),
        'beam': lambda: nrm(np.concatenate([creak(1, .4), thump(40, .7)])) * .8, 'gasp': lambda: gasp(.5), 'cry': lambda: nrm(filt(fiddle([(0, .8, 79, 84)]), 'band', [600, 2500])) * .18,
        'struggle': lambda: nrm(seq([(slap(), 0), (slap(), .15)])) * .6, 'sparks': lambda: crackle(.5, .6, 200), 'push': lambda: thump(70, .3, .6),
        'collapse': lambda: nrm(seq([(thump(35, 1.2), 0), (crackle(1.2, .8, 150), 0)])) * 1.0,
        'embers': lambda: crackle(4.0, .25, 25), 'snuff': lambda: snuff(.55), 'breath': lambda: breath(.55), 'beadclick': lambda: beads(.5, 5),
        'sandsteps': lambda: steps(10, .45, .25, 2500, True), 'kneelash': lambda: nrm(seq([(thump(80, .3), 0), (filt(noise(.3), 'band', [300, 3000]) * env(.3, .01, .1), 0)])) * .5,
        'chain': lambda: coins(.25), 'tap': lambda: clapper(.6, .8), 'heart': lambda: heart(1.0), 'lamphiss': lambda: nrm(filt(noise(.5), 'high', 3000) * env(.5, .05, .2)) * .2,
    }
    return D.get(tp)

def main():
    mus, amb, voc, fx = Bus(), Bus(), Bus(), Bus()
    # ---------- SFX from events ----------
    for e in EV:
        f = sfx_of(e['type'])
        if f: fx.add(f(), e['t'], e.get('gain', 1) * .8, R.uniform(-.25, .25))
    # montage percussion lives in the music stem: every cut of the staccato montages gets a drum hit
    for sid, s in SHOTS.items():
        if sid.startswith(('S11', 'S15', 'S25')): mus.add(drum(64 if sid < 'S25' else 80, .5), s['t'], .55)
    # ---------- AMBIENCE (per-shot beds; silences are hard-cut) ----------
    bed = {}
    for sid, s in SHOTS.items():
        sc = s['scene']; k = None
        if sid in ('S18', 'S28', 'S06'): continue
        if sc == 'HOOK': k = 'fire' if sid in ('S04',) else 'room'
        elif sc == 'BROTHERS': k = 'night' if sid in ('S07', 'S11e') else ('tavern' if sid in ('S10', 'S11a', 'S11b', 'S11c', 'S11d') else 'room')
        elif sc == 'THEFT': k = 'fire' if sid in ('S19', 'S20') else 'night'
        elif sc == 'FIRE': k = 'fire' if sid != 'S27' else 'embers'
        elif sc == 'ASH': k = 'wind' if sid != 'S29' else 'room'
        elif sc == 'DAWN': k = 'dawn'
        elif sc == 'CODA': k = 'room'
        bed.setdefault(k, []).append((s['t'], s['t'] + s['d']))
    gens = {'room': lambda d: room(d, .25), 'night': lambda d: wind(d, .35) + crickets(d, .05), 'tavern': lambda d: room(d, .3) + crackle(d, .05, 10),
            'fire': lambda d: fire_bed(d, .8) + crackle(d, .35, 70), 'embers': lambda d: fire_bed(d, .25) + crackle(d, .2, 20),
            'wind': lambda d: wind(d, .55), 'dawn': lambda d: wind(d, .35) + birds(d, .12)}
    for k, spans in bed.items():
        full = gens[k](DUR + 1); mask = np.zeros(N)
        for a, b in spans: mask[int(a * SR):int(b * SR)] = 1
        # J-cut: the fire roar arrives 0.5 s before the fire smash
        def ramp_(a, b, v0, v1): i, j = int(a * SR), int(b * SR); mask[i:j] = np.linspace(v0, v1, j - i)
        if k == 'fire': ramp_(T('S19') - .5, T('S19'), 0, .6)
        # L-cut: the desert wind runs 1.2 s under the start of the dawn
        if k == 'wind': ramp_(T('S31'), T('S31') + 1.2, 1, 0)
        sm = np.convolve(mask, np.ones(240) / 240, 'same'); fl = full[:N] if len(full) >= N else np.pad(full, (0, N - len(full)))
        g = .5 if k != 'fire' else .55
        for ch, p in ((amb.L, -.15), (amb.R, .15)): ch += np.roll(fl, int(p * 400)) * sm * g
    # fire intensity rises through the FIRE scene
    ramp = np.ones(N); a, b = int(T('S21') * SR), int(end('S26') * SR); ramp[a:b] = np.linspace(.8, 1.5, b - a); amb.L *= ramp; amb.R *= ramp
    # ---------- MUSIC ----------
    # HOOK: heartbeat drum hits on cuts, then the title gong
    for sid in ('S02', 'S03', 'S04', 'S05'): mus.add(drum(52, .6), T(sid), .8)
    mus.add(gong(98, 7, 1., -.07), T('S06'), .9); mus.add(gong(98, 7, 1., -.07), T('S26'), 1.)
    mus.add(cymbal(3), T('S26'), .5)
    # TITLE + BROTHERS: drone and a sorrowful (ku-yin) fiddle on D: D E F# G# A B C
    t0, t1 = T('S06', .6), T('S13'); mus.add(drone(t1 - t0 + 1, 38, .35), t0, .5)
    mus.add(flute([(0, 1.4, 74), (1.5, .6, 72), (2.1, 2.2, 69)], .9), T('S06', 1.4), .35)
    b = 60 / 84; s0 = T('S07')
    for k in range(int((t1 - s0) / b)):
        if k % 4 == 0: mus.add(drum(70, .6, .5), s0 + k * b, .45)
        if k % 4 == 2: mus.add(drum(95, .3, .35), s0 + k * b, .35)
    mel = [(0, 1.4, 62), (1.5, .7, 64), (2.2, .7, 66), (2.9, 2.0, 68, 66), (5.0, 1.4, 69), (6.5, .7, 68), (7.2, 2.1, 66, 68), (9.4, .7, 64), (10.1, .7, 62), (10.8, 2.8, 60, 62),
           (14.0, 1.4, 62), (15.4, .7, 66), (16.1, 1.4, 69), (17.5, 2.5, 68, 69)]
    mus.add(fiddle([(t * b / .7, d * b / .7, m, *r) for t, d, m, *r in mel], 1.), s0 + b * 2, .42, .15)
    # THEFT: 100 bpm clapper ostinato + low drum, rising drone, hard stop at S18
    b = .6; s0, s1 = T('S13'), T('S18')
    pat = [1, 0, 0, 1, 0, 0, 1, 0]
    for k in range(int((s1 - s0) / (b / 2))):
        tt_ = s0 + k * b / 2
        if pat[k % 8]: mus.add(clapper(.8, 1 + .1 * (k % 3 == 0)), tt_, .35, .3)
        if k % 4 == 0: mus.add(drum(58, .5, .7), tt_, .5)
    dr = drone(s1 - s0 + .2, 40, .3, .6); dr *= np.linspace(.6, 1.2, len(dr)); dr[-int(.03 * SR):] *= np.linspace(1, 0, int(.03 * SR)); mus.add(dr, s0, .55)
    mus.add(gong(196, 1.2, .5, .1), T('S17', .4), .45)
    # FIRE: gong-and-drum roll 132 → 168 bpm, reed once at S24
    s0, s1 = T('S19'), T('S26'); tcur, k = s0, 0
    while tcur < s1:
        bpm = 132 + 36 * ((tcur - s0) / (s1 - s0)) ** 2; st = 60 / bpm / 2
        mus.add(drum(66 if k % 2 == 0 else 88, .4, .7 if k % 4 == 0 else .45), tcur, .55, -.2 if k % 2 else .2)
        if k % 4 == 2: mus.add(clapper(.7), tcur, .3, .4)
        if k % 16 == 0: mus.add(cymbal(1.2, .6), tcur, .25)
        tcur += st; k += 1
    roll = np.zeros(int(.9 * SR))
    for j in range(40): c = drum(90, .15, .5 + j / 80); i = int(j * .9 / 40 * SR); roll[i:i + len(c)] += c[:len(roll) - i]
    mus.add(roll, s1 - .9, .4)
    mus.add(reed([(0, .5, 74), (.5, .35, 76), (.85, 1.6, 77, 76), (2.5, .9, 74)], 1.), T('S24', 1.0), .32, -.2)
    mus.add(drone(s1 - s0, 38, .35, 1), s0, .45)
    # S27: the drone decays, then hard stop at the black (silence #2)
    dd = drone(T('S28') - T('S27'), 38, .4, .2); dd *= np.linspace(1, .3, len(dd)); dd[-int(.03 * SR):] *= np.linspace(1, 0, int(.03 * SR)); mus.add(dd, T('S27'), .5)
    # ASH: flute alone, 60 bpm, sparse pellet drum
    mus.add(flute([(0, 2.4, 69), (2.6, 1.0, 68), (3.7, 2.6, 66), (6.8, 1.0, 64), (7.9, 3.2, 62)], .9), T('S29', .8), .38)
    for k in range(5): mus.add(pellet(.5), T('S29', 1.0 + k * 2.4), .25)
    # DAWN: a wordless call, then gong taps per relit lamp and a resolving pentatonic (huan-yin) fiddle
    call = [(0, 2.4, 69, 66), (2.5, .6, 71), (3.1, .6, 69), (3.7, 2.6, 66, 69), (6.4, 1.2, 64), (7.7, 2.8, 62, 64)]
    mus.add(seq([(reed(call, .9) * .6, 0), (flute(call, .9) * .6, 0)]), T('S31', .7), .26)
    for e in EV:
        if e['type'] == 'lampon' and e['t'] >= T('S34'): mus.add(gong(196 * 1.5 ** (0 if e['t'] < T('S35') else 1), 3, .5, .02), e['t'], .25, R.uniform(-.4, .4))
    mus.add(gong(147, 5, .7, .02), T('S33', .9), .4)
    mus.add(drone(end('S37') - T('S34') + .5, 50, .3, .3), T('S34'), .45)
    res = [(0, 1.4, 74), (1.5, .7, 76), (2.2, 1.4, 78), (3.7, 2.4, 81, 78), (6.3, 1.4, 78), (7.8, .7, 76), (8.5, 2.6, 74, 76),
           (11.3, 1.4, 69), (12.8, 1.4, 71), (14.3, 3.6, 74)]
    mus.add(fiddle(res, 1.), T('S34', 1.5), .38, .15)
    mus.add(flute([(0, 2, 78), (2.2, 1.2, 76), (3.5, 2.5, 74), (6.2, 1.5, 71), (7.8, 4, 69)], .8), T('S36', .2), .3, -.2)
    # ---------- VOCAL ----------
    for e in EV:
        if e['type'] != 'line': continue
        x, sr = sf.read(f"{HERE}/voice/{e['id']}.wav", dtype='float32')
        if x.ndim > 1: x = x.mean(1)
        x = resample_poly(x, SR, sr)
        x = np.tanh(x / np.abs(x).max() * 1.8) / np.tanh(1.8)       # gentle compression
        x = filt(x, 'high', 70); x = reverb(np.concatenate([x, np.zeros(SR)]), 1.2, .14, 5000)
        voc.add(x, e['t'], .8)
    # ---------- balance: duck music & ambience under the voice ----------
    v = np.abs(voc.L) + np.abs(voc.R); envv = np.convolve(v, np.ones(4800) / 4800, 'same'); duck = 1 - .84 * np.clip(envv / (envv.max() * .25 + 1e-9), 0, 1)
    duck = np.convolve(duck, np.ones(9600) / 9600, 'same')
    for b_ in (mus, amb): b_.L *= duck; b_.R *= duck
    fx.L *= .5 + .5 * duck; fx.R *= .5 + .5 * duck
    # music reverb (small theatre)
    mus.L = reverb(mus.L, 2.2, .22); mus.R = reverb(mus.R, 2.3, .22)
    stems = {'music': mus.st() * .9, 'ambience': amb.st() * .85, 'vocal': voc.st(), 'sfx': fx.st() * .75}
    total = sum(stems.values()); pk = np.abs(total).max(); g = .89 / pk
    os.makedirs(f'{HERE}/out/stems', exist_ok=True)
    for k, x in stems.items(): sf.write(f'{HERE}/out/stems/{k}.wav', (x * g).astype('float32'), SR)
    sf.write(f'{HERE}/out/mix.wav', (total * g).astype('float32'), SR)
    for k, x in stems.items(): print(k, 'rms dB', round(20 * np.log10(np.sqrt(((x * g) ** 2).mean()) + 1e-9), 1))

def slice_(t0, t1, out):
    os.makedirs(out, exist_ok=True)
    for k in ('music', 'ambience', 'vocal', 'sfx', 'mix'):
        src = f'{HERE}/out/stems/{k}.wav' if k != 'mix' else f'{HERE}/out/mix.wav'
        x, sr = sf.read(src); sf.write(f'{out}/{k}.wav', x[int(t0 * sr):int(t1 * sr)], sr)

if __name__ == '__main__':
    if len(sys.argv) > 1 and sys.argv[1] == '--slice': slice_(float(sys.argv[2]), float(sys.argv[3]), sys.argv[4])
    else: main()
