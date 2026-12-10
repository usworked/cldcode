"""Foley for ONE MINUTE, synthesized: every type in events.json → a mono sound at SR.
Builds on the library's sfx.py (click, clack, whoosh, thump, step …)."""
import os, sys, numpy as np
sys.path.insert(0, os.path.join(os.environ.get('LIB', os.path.expanduser('~/lemo-opuscar')), 'core/audio'))
from sfx import SR, add, t_, env_exp, bp, lp, hp, noise, norm, click, clack, crash, whoosh, creak, thump, step, ding, pop

_r = np.random.default_rng(23)


def fit(x, d):
    n = int(round(d * SR)); return np.pad(x, (0, max(0, n - len(x))))[:n]


def modal(freqs, d, v=1.0, att=.001):
    """sum of decaying partials: [(f, amp, tau)]"""
    tt = t_(d); x = sum(a * np.sin(2 * np.pi * f * tt + _r.random() * 6) * np.exp(-tt / tau) for f, a, tau in freqs)
    if att: x *= np.minimum(1, tt / att)
    return norm(x) * v


def knock(v=1.0):
    """knuckle on a painted wooden doorframe: hollow mid resonance + a bony click"""
    d = .25; tt = t_(d)
    x = modal([(310, 1, .035), (720, .6, .025), (1450, .35, .012), (2600, .2, .006)], d)
    x += hp(noise(d), 1500) * env_exp(d, .003) * .6 + lp(noise(d), 300) * env_exp(d, .01) * .5
    return norm(x) * v


def bead(v=1.0, p=1.0):
    """small wooden/resin bead click"""
    d = .07; x = modal([(3200 * p, 1, .008), (5200 * p, .6, .005), (1900 * p, .4, .012)], d) + hp(noise(d), 3000) * env_exp(d, .0012) * .7
    return norm(x) * v


def bead_fall(v=1.0):
    return norm(bead(1, .9) + np.pad(bead(.5, .95), (int(.06 * SR), 0))[:int(.07 * SR)]) * v


def scatter(v=1.0, n=34, d=1.8):
    out = np.zeros(int(d * SR) + SR // 5)
    for k in range(n * 2):
        t = (k / (n * 2)) ** 1.7 * d; i = int(t * SR); b = bead(.3 + _r.random() * .7 * (1 - t / d), .8 + _r.random() * .5); out[i:i + len(b)] += b
    return norm(out) * v


def roll(d=.9, v=1.0):
    tt = t_(d); x = bp(noise(d), 1500, 5000) * (.4 + .6 * np.abs(np.sin(2 * np.pi * 26 * tt)) ** 4) * np.exp(-tt / (d * .6))
    return norm(x) * v


def tick(v=1.0):
    d = .03; x = hp(noise(d), 3500) * env_exp(d, .0018) + modal([(4200, .6, .004), (2600, .4, .006)], d) * .7
    return norm(x) * v


def clockrun(d=1.1, v=1.0):
    out = np.zeros(int(d * SR) + 2000); t = 0.0; k = 0
    while t < d: i = int(t * SR); x = tick(.6 + .4 * (k % 2)); out[i:i + len(x)] += x; k += 1; t += max(.02, .25 * (1 - t / d) ** 2)
    return norm(out) * v


def alarm(d=1.2, v=1.0):
    """mechanical twin-bell alarm: a hammer at ~22 Hz alternating between two inharmonic bells"""
    out = np.zeros(int(d * SR) + int(.6 * SR)); t = 0.0; k = 0
    b1 = modal([(1820, 1, .25), (4740, .5, .12), (2960, .35, .18), (7300, .2, .05)], .6)
    b2 = modal([(2140, 1, .25), (5310, .5, .12), (3390, .35, .18), (8100, .2, .05)], .6)
    while t < d: i = int(t * SR); b = (b1 if k % 2 else b2) * (.8 + .2 * _r.random()); out[i:i + len(b)] += b; k += 1; t += 1 / 22
    out[:int(d * SR)] += hp(noise(d), 4000) * .04
    return norm(out) * v


def slap(v=1.0):
    d = .2; return norm(fit(thump(.8, 120), d) + hp(noise(d), 800) * env_exp(d, .01)) * v


def rustle(v=1.0, d=.45):
    tt = t_(d); x = bp(noise(d), 700, 5000) * (np.sin(np.pi * tt / d) ** 1.5) * (.5 + .5 * np.abs(lp(noise(d), 30) * 4))
    return norm(x) * v


def cloth(v=1.0): return rustle(v, .3)


def mat(v=1.0):
    d = .3; return norm(lp(noise(d), 900) * env_exp(d, .04) + rustle(.5, d) * .4) * v


def plastic_step(v=1.0):
    d = .06; tt = t_(d); return norm(hp(noise(d), 1500) * env_exp(d, .005) + np.sin(2 * np.pi * 1700 * tt) * env_exp(d, .007) * .4 + lp(noise(d), 400) * env_exp(d, .008) * .5) * v


def btn(v=.5):
    d = .03; return norm(hp(noise(d), 2500) * env_exp(d, .002) + modal([(2400, .5, .004)], d)) * v


def square(f, d, duty=.5):
    tt = t_(d); return np.where((tt * f) % 1 < duty, 1.0, -1.0)


def game(d=1.5, v=1.0, seed=1):
    """chiptune bleeps through a small speaker"""
    r = np.random.default_rng(seed); out = np.zeros(int(d * SR)); t = 0.0
    scale = [523, 587, 659, 784, 880, 1047, 1175, 1319]
    while t < d - .05:
        f = scale[r.integers(len(scale))]; dd = .06 + r.random() * .08; x = square(f, dd, .25) * np.exp(-t_(dd) / .05)
        i = int(t * SR); out[i:i + len(x)] += x[:len(out) - i] * .5; t += dd + r.random() * .05
    return norm(bp(out, 500, 5000)) * v


def fail(v=1.0):
    out = []
    for k, f in enumerate([880, 740, 622, 523, 392]):
        dd = .09 if k < 4 else .3; out.append(square(f, dd, .5) * np.exp(-t_(dd) / (.08 if k < 4 else .2)))
    return norm(bp(np.concatenate(out), 300, 5000)) * v


def water(d=2.0, v=1.0):
    tt = t_(d); n = noise(d)
    stream = bp(n, 400, 6000) * (.7 + .3 * lp(noise(d), 12) * 6)
    gurgle = sum(np.sin(2 * np.pi * (600 + 500 * _r.random()) * tt + 3 * lp(noise(d), 20) * 20) * (np.abs(lp(noise(d), 18)) * 8) for _ in range(3)) * .08
    e = np.minimum(1, tt / .08) * np.minimum(1, (d - tt) / .15)
    return norm((stream + gurgle) * e) * v


def splash(v=1.0):
    d = .4; tt = t_(d); return norm(bp(noise(d), 500, 7000) * env_exp(d, .09) * (1 + .5 * np.sin(2 * np.pi * 30 * tt))) * v


def tap(v=1.0):
    d = .25; return norm(modal([(1300, 1, .04), (3100, .5, .02)], d) + fit(creak(.4), d)) * v


def cupclack(v=1.0):
    d = .5; c = clack(1.1, 1); c = np.pad(c, (0, int(d * SR) - len(c))); return norm(c + modal([(1850, .5, .15), (4400, .3, .08), (2950, .3, .1)], d) * .6) * v


def pillrattle(v=1.0):
    d = .35; out = np.zeros(int(d * SR))
    for k in range(14):
        i = int(_r.random() * (d - .05) * SR); b = bead(.4 + _r.random() * .6, 1.4 + _r.random() * .5); out[i:i + len(b)] += b[:len(out) - i]
    return norm(out) * v


def ball(v=1.0):
    d = .4; return norm(fit(thump(1, 140), d) + modal([(2100, .4, .08), (3300, .3, .05)], d) + hp(noise(d), 1200) * env_exp(d, .006)) * v


def glass(v=1.0):
    return modal([(2600, 1, .3), (4100, .6, .2), (6100, .3, .12), (1700, .3, .25)], .9, v)


def kick(v=1.0):
    d = .2; return norm(fit(thump(1, 100), d) + hp(noise(d), 1000) * env_exp(d, .006) * .6) * v


def slam(v=1.0):
    d = .7; tt = t_(d)
    x = thump(1, 65); x = np.pad(x, (0, len(tt) - len(x)))
    rattle = sum(fit(np.pad(clack(1 + _r.random(), .3), (int((.03 + k * .025) * SR), 0)), d) for k in range(6))
    return norm(x + rattle * .5 + lp(noise(d), 500) * env_exp(d, .05) * .5) * v


def doorcreak(v=1.0):
    return np.concatenate([creak(.8), creak(.6)]) * v


def tv(d, v=1.0):
    """a cartoon playing on a small TV: bouncy synth tune + boings + muffled crowd-less noise (no voices), band-limited"""
    tt = t_(d); out = np.zeros(len(tt)); r = np.random.default_rng(9); t = 0.0
    tune = [523, 659, 784, 659, 698, 880, 784, 587]
    k = 0
    while t < d:
        f = tune[k % len(tune)] * (2 if (k // 16) % 2 else 1); dd = .16
        x = square(f, dd, .3) * np.exp(-t_(dd) / .08) * .4 + np.sin(2 * np.pi * f / 2 * t_(dd)) * np.exp(-t_(dd) / .1) * .5
        i = int(t * SR); out[i:i + len(x)] += x[:len(out) - i]; t += .2; k += 1
        if r.random() < .08:   # boing
            dd = .35; f0 = 180 + 200 * np.sin(2 * np.pi * 9 * t_(dd)) * np.exp(-t_(dd) / .2); b = np.sin(2 * np.pi * np.cumsum(f0) / SR) * np.exp(-t_(dd) / .2)
            i = int(t * SR); out[i:i + len(b)] += b[:len(out) - i] * .7
    out += bp(noise(d), 1000, 4000) * .02
    return norm(bp(out, 350, 4200)) * v


def remote(v=1.0):
    d = .05; return norm(hp(noise(d), 2000) * env_exp(d, .003) + modal([(1800, .5, .006)], d)) * v


def tvoff(v=1.0):
    d = .6; tt = t_(d); f = 15000 * np.exp(-tt / .1) + 200
    return norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * env_exp(d, .12) * .4 + fit(thump(.6, 80), d) * .5 + hp(noise(d), 3000) * env_exp(d, .02) * .3) * v


def thud(v=1.0):
    d = .8; x = thump(1, 55); x = np.pad(x, (0, int(d * SR) - len(x)))
    return norm(x + np.pad(crash(.5), (int(.03 * SR), 0))[:len(x)] * .35) * v


def siren(d=3.2, v=1.0):
    """two-tone siren receding: hi/lo alternation, doppler drop and distance low-pass"""
    tt = t_(d); f = np.where((tt / .45) % 2 < 1, 960, 770) * (1 - .06 * np.clip(tt / d, 0, 1))
    x = np.sin(2 * np.pi * np.cumsum(f) / SR); x += .3 * np.sign(x) * np.abs(x) ** 3
    dist = np.exp(-tt / (d * .7))
    y = lp(x, 3000) * dist + lp(x, 900) * (1 - dist)
    return norm(y * np.minimum(1, tt / .05) * np.minimum(1, (d - tt) / .6)) * v


def hit(v=1.0):
    d = .9; tt = t_(d); return norm(np.sin(2 * np.pi * 45 * tt * (1 - .25 * tt)) * env_exp(d, .25) + lp(noise(d), 200) * env_exp(d, .03)) * v


def cut(v=1.0):
    """an editorial accent for a hard cut: a short air-snap"""
    d = .09; return norm(bp(noise(d), 1500, 9000) * env_exp(d, .012) + np.sin(2 * np.pi * 90 * t_(d)) * env_exp(d, .02) * .4) * v


def music_box(midi, d=2.0, v=1.0):
    """comb-tooth music box: partials 1 : 6.27 : 17.55, slight beating, a mechanical tick"""
    f = 440 * 2 ** ((midi - 69) / 12); tt = t_(d)
    x = (np.sin(2 * np.pi * f * tt) + .6 * np.sin(2 * np.pi * f * 1.0015 * tt)) * np.exp(-tt / .9)
    x += .35 * np.sin(2 * np.pi * f * 6.27 * tt) * np.exp(-tt / .12) + .12 * np.sin(2 * np.pi * f * 17.55 * tt) * np.exp(-tt / .03)
    x *= np.minimum(1, tt / .0015)
    x[:int(.01 * SR)] += hp(noise(.01), 4000) * env_exp(.01, .001) * .3
    return norm(x) * v


FOLEY = {
    'knock': knock, 'bead': lambda v=1: bead(v), 'beadfall': bead_fall, 'beadbounce': lambda v=1: bead(v, .95), 'scatter': scatter,
    'tick': tick, 'alarm': alarm, 'slap': slap, 'rustle': rustle, 'cloth': cloth, 'mat': mat, 'step': plastic_step, 'run': plastic_step,
    'btn': btn, 'fail': fail, 'water': water, 'splash': splash, 'tap': tap, 'cupclack': cupclack, 'pillrattle': pillrattle,
    'ball': ball, 'glass': glass, 'kick': kick, 'slam': slam, 'doorcreak': doorcreak, 'remote': remote, 'tvoff': tvoff,
    'thud': thud, 'siren': siren, 'hit': hit, 'cut': cut, 'whoosh': lambda v=1: whoosh(.4, v), 'clockrun': clockrun, 'roll': roll, 'game': game, 'tv': tv,
}
