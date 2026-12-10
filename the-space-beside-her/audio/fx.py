"""Foley (the sfx stem) and ambience beds (the ambience stem), synthesized, driven by the film's events."""
import numpy as np
from scipy.signal import butter, sosfilt, lfilter

SR = 48000


def R(seed): return np.random.default_rng(seed)
def t_(d): return np.arange(int(round(d * SR))) / SR
def nz(d, seed=0): return R(seed).standard_normal(int(round(d * SR)))
def bp(x, lo, hi, o=2): return sosfilt(butter(o, [lo, min(hi, SR / 2 - 100)], 'band', fs=SR, output='sos'), x)
def lp(x, f, o=2): return sosfilt(butter(o, f, 'low', fs=SR, output='sos'), x)
def hp(x, f, o=2): return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), x)
def ex(d, tau): return np.exp(-t_(d) / tau)
def norm(x, p=1.0): m = np.abs(x).max(); return x * (p / m) if m > 0 else x
def att(x, a=.004):
    n = min(len(x), int(a * SR)); x = x.copy(); x[:n] *= np.linspace(0, 1, n); return x
def res(x, F, B):
    r = np.exp(-np.pi * B / SR); c = 2 * r * np.cos(2 * np.pi * F / SR)
    return lfilter([1 - r], [1, -c, r * r], x)


def modes(d, fs, seed=0):
    tt = t_(d); g = R(seed)
    return sum(a * np.sin(2 * np.pi * f * tt + g.random() * 6) * np.exp(-tt / tau) for f, a, tau in fs)


# ——— foley ———
def thump(f=70, d=.35, v=1.0, seed=0):
    tt = t_(d); fr = f * (1 + .8 * np.exp(-tt / .03))
    return norm(np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.exp(-tt / (d / 4)) + lp(nz(d, seed), 300) * .2 * ex(d, .02)) * v

def heart(v=1.0, seed=0):
    a = thump(55, .25, 1, seed); b = thump(48, .25, .7, seed + 1)
    out = np.zeros(int(.6 * SR)); out[:len(a)] += a; s = int(.2 * SR); out[s:s + len(b)] += b
    return lp(out, 160) * v * 1.4

def bead(v=1.0, seed=0, pitch=1.0):
    d = .06; tick = hp(nz(d, seed), 2000) * ex(d, .0012)
    ring = modes(d, [(2600 * pitch, .6, .008), (4100 * pitch, .4, .006), (6900 * pitch, .25, .004)], seed)
    return norm(tick + ring * .7) * v

def beads(v=1.0, seed=0, d=1.6):
    out = np.zeros(int(d * SR)); g = R(seed)
    for i in range(33):
        t = g.uniform(0, .15); dt = g.uniform(.09, .2); a = 1.0
        for k in range(6):
            if t > d - .07: break
            x = bead(a * g.uniform(.5, 1), seed + i * 7 + k, g.uniform(.85, 1.2)); s = int(t * SR); out[s:s + len(x)] += x[:len(out) - s]
            t += dt; dt *= .62; a *= .6
    roll = bp(nz(d, seed + 99), 2500, 7000) * np.exp(-t_(d) / .6) * .05
    return norm(out + roll) * v

def step(v=1.0, seed=0):
    d = .09; s = lp(nz(d, seed), 2200) * ex(d, .012) + np.sin(2 * np.pi * 120 * t_(d)) * ex(d, .02) * .6
    return norm(att(s, .002)) * v

def door(v=1.0, seed=0):
    d = .9; tt = t_(d)
    body = thump(80, .5, 1, seed); wood = modes(.5, [(210, .8, .08), (460, .5, .05), (880, .3, .03)], seed)
    out = np.zeros(int(d * SR)); out[:len(body)] += body * .8; out[:len(wood)] += wood * .6
    for k, tt0 in enumerate([.05, .11, .2]):
        c = modes(.05, [(3200 + k * 400, .5, .006), (5100, .3, .004)], seed + k); s = int(tt0 * SR); out[s:s + len(c)] += c * .25
    out += hp(nz(d, seed + 3), 1500) * ex(d, .01) * .5
    return norm(out) * v

def boom(v=1.0, seed=0):
    d = 3.0; tt = t_(d); f = 38 * (1 + .6 * np.exp(-tt / .15))
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt / .9) + lp(nz(d, 4), 120) * np.exp(-tt / .4) * .4
    return norm(x) * v

def alarm(d=.3, v=1.0):
    out = np.zeros(int((d + .4) * SR)); k = 0; t = 0
    while t < d:
        bell = modes(.35, [(2150 if k % 2 else 2480, .7, .12), (3420, .4, .08), (5230, .3, .05), (7100, .15, .03)], k)
        s = int(t * SR); out[s:s + len(bell)] += bell; t += 1 / 22; k += 1
    return norm(out) * v

def clack(v=1.0, seed=0):
    d = .05; return norm(hp(nz(d, seed), 1200) * ex(d, .004) + modes(d, [(1800, .5, .01), (3300, .3, .006)], seed)) * v

def squeak(v=1.0):
    d = .18; tt = t_(d); f = 900 + 500 * tt / d
    x = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * .3 + np.sin(2 * np.pi * np.cumsum(f * 2) / SR)
    return norm(bp(x, 700, 4000) * np.sin(np.pi * tt / d)) * v

def water(d=1.0, v=1.0, seed=0):
    x = bp(nz(d, seed), 900, 7000) * (1 + .5 * lp(nz(d, seed + 1), 25))
    gurgle = sum(np.sin(2 * np.pi * (300 + 200 * k) * t_(d) + 3 * lp(nz(d, seed + k + 5), 8)) * .05 for k in range(3))
    e = np.minimum(1, t_(d) / .05) * np.minimum(1, (d - t_(d)) / .15)
    return norm((x + gurgle) * e) * v

def splash(v=1.0, seed=0):
    d = .4; x = bp(nz(d, seed), 700, 9000) * ex(d, .07) * np.minimum(1, t_(d) / .005)
    for k in range(6):
        g = R(seed + k); s = int(g.uniform(.03, .3) * SR); dr = drop(g.uniform(.3, .7), seed + k); x[s:s + len(dr)] += dr[:len(x) - s] * .4
    return norm(x) * v

def drop(v=1.0, seed=0):
    d = .04; tt = t_(d); f = 1400 + 1600 * tt / d
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt / .01) * v

def drip(v=1.0, seed=0):
    out = np.zeros(int(.5 * SR))
    for k, t in enumerate([0, .13, .3, .42]):
        x = drop(.8 - k * .15, seed + k); s = int(t * SR); out[s:s + len(x)] += x[:len(out) - s]
    return norm(out) * v

def cloth(v=1.0, seed=0, d=.35):
    tt = t_(d); x = bp(nz(d, seed), 900, 5000) * np.sin(np.pi * tt / d) ** 1.5 * (1 + .6 * lp(nz(d, seed + 2), 30))
    return norm(x) * v

def rustle(v=1.0, seed=0): return cloth(v, seed, .55)

def mat(v=1.0, seed=0):
    d = .5; tt = t_(d)
    w = bp(nz(d, seed), 300, 2500) * np.sin(np.pi * tt / d) ** 2
    flap = thump(140, .15, .6, seed); out = w * .7; s = int(.38 * SR); out[s:s + len(flap)] += flap[:len(out) - s]
    return norm(out) * v

def kick(v=1.0, seed=0):
    d = .2; return norm(thump(110, .2, 1, seed) + bp(nz(d, seed), 800, 3500) * ex(d, .012) * .8) * v

def puff(v=1.0, seed=0):
    d = .35; return norm(lp(nz(d, seed), 1500) * np.sin(np.pi * t_(d) / d) ** .5 * ex(d, .12)) * v

def clap(v=1.0, seed=0):
    d = .12; return norm(bp(nz(d, seed), 700, 3500) * ex(d, .012) + bp(nz(d, seed + 1), 1000, 2000) * ex(d, .03) * .4) * v

def wings(v=1.0, seed=0):
    d = 1.2; out = np.zeros(int(d * SR)); g = R(seed)
    for k in range(60):
        t = g.uniform(0, .9) ** 1.6; s = int(t * SR); b = bp(nz(.05, seed + k), 400, 3000) * np.hanning(int(.05 * SR))
        out[s:s + len(b)] += b * (1 - t) ** 1.5
    return norm(out) * v

def tick(v=1.0, seed=0): return norm(modes(.08, [(3800, .6, .015), (5600, .3, .01)], seed) + hp(nz(.08, seed), 4000) * ex(.08, .002)) * v

def rattle(v=1.0, seed=0):
    out = np.zeros(int(.4 * SR)); g = R(seed)
    for k in range(9):
        x = clack(g.uniform(.3, 1), seed + k); s = int(g.uniform(0, .32) * SR); out[s:s + len(x)] += x[:len(out) - s]
    return norm(out) * v

def flutter(d=1.0, v=1.0, seed=0):
    tt = t_(d); am = .5 + .5 * np.sign(np.sin(2 * np.pi * (24 + 8 * np.sin(2 * np.pi * .7 * tt)) * tt))
    return norm(bp(nz(d, seed), 250, 2200) * (.3 + .7 * am) * np.minimum(1, tt / .05) * np.minimum(1, (d - tt) / .1)) * v

def spool(d=.5, v=1.0, seed=0):
    out = np.zeros(int(d * SR)); t = 0; k = 0
    while t < d - .03:
        x = clack(.5, seed + k); s = int(t * SR); out[s:s + len(x)] += x[:len(out) - s]; t += .045 - .02 * t / d; k += 1
    return norm(out) * v

def creak(v=1.0, seed=0):
    d = .5; tt = t_(d); f = 110 + 40 * np.sin(np.pi * tt / d)
    x = np.sign(np.sin(2 * np.pi * np.cumsum(f * (1 + .05 * nz(d, seed))) / SR))
    return norm(bp(x, 300, 2500) * np.sin(np.pi * tt / d)) * v * .6

def string(v=1.0, seed=0):
    d = .25; tt = t_(d); return norm(bp(nz(d, seed), 2500, 7000) * np.sin(np.pi * tt / d) * (1 + np.sin(2 * np.pi * 60 * tt))) * v

def rub(d=1.0, v=1.0, seed=0):
    tt = t_(d); crack = (R(seed).random(len(tt)) > .996).astype(float)
    return norm(bp(nz(d, seed), 1800, 6500) * (.5 + .5 * np.sin(2 * np.pi * 3 * tt) ** 2) * .4 + hp(crack, 3000) * 1.5) * v

def snap(v=1.0, seed=0, soft=0):
    d = .6; tt = t_(d)
    crack = hp(nz(d, seed), 2500) * np.exp(-tt / .003) * 3
    whip = np.zeros_like(tt)
    for i in range(0, len(tt), 240):
        c = 6000 * np.exp(-tt[i] / .08) + 400; seg = bp(nz(.005, seed + i), max(200, c * .5), min(20000, c * 1.5), 1); whip[i:i + len(seg)] = seg[:len(whip) - i]
    whip *= np.exp(-tt / .12)
    low = thump(90, .3, 1, seed) * (.3 if soft else .8)
    out = crack + whip * .8; out[:len(low)] += low
    return norm(out) * v

def whoosh(v=1.0, seed=0, d=.6):
    tt = t_(d); x = np.zeros_like(tt); g = nz(d, seed)
    for i in range(0, len(tt), 480):
        c = 400 + 2500 * np.sin(np.pi * tt[i] / d); seg = bp(g[i:i + 480], c * .6, c * 1.6, 1); x[i:i + len(seg)] = seg
    return norm(x * np.sin(np.pi * tt / d) ** 1.5) * v

def twang(v=1.0, seed=0):
    d = 2.0; tt = t_(d); f = 72
    x = sum(np.sin(2 * np.pi * f * k * (1 + .002 * k * k) * tt) / k * np.exp(-tt / (1.2 / k)) for k in range(1, 9))
    return norm(x * (1 + .3 * np.sin(2 * np.pi * 5 * tt))) * v

def ladder(v=1.0, seed=0): return norm(modes(.25, [(320, .7, .05), (740, .5, .03), (1500, .3, .02)], seed) + lp(nz(.25, seed), 2000) * ex(.25, .01)) * v
def grab(v=1.0, seed=0): return norm(bp(nz(.2, seed), 600, 4000) * ex(.2, .05) * np.minimum(1, t_(.2) / .005)) * v
def land(v=1.0, seed=0):
    out = thump(85, .4, 1, seed) * .9; p = puff(.5, seed); out[:len(p)] += p[:len(out)] * .4; return norm(out) * v
def lightOn(v=1.0, seed=0): return norm(clack(1, seed) + modes(.15, [(100, .3, .1), (200, .2, .08)], seed)[:int(.05 * SR)].sum() * 0) * v * .5
def click(v=1.0, seed=0): return clack(v, seed)
def hit(v=1.0, seed=0):
    d = .3; return norm(thump(60, .3, 1, seed) + hp(nz(d, seed), 3000) * ex(d, .004) * .8 + bp(nz(d, seed + 1), 200, 900) * ex(d, .03) * .4) * v
def heartThump(v=1.0, seed=0): return lp(thump(52, .35, 1, seed), 150) * v * 1.3
def skid(v=1.0, seed=0):
    d = .25; tt = t_(d); f = 1200 - 600 * tt / d
    return norm(bp(np.sin(2 * np.pi * np.cumsum(f) / SR) + nz(d, seed) * .5, 500, 4000) * np.sin(np.pi * tt / d)) * v
def thud(v=1.0, seed=0):
    out = thump(90, .35, 1, seed) * .8; c = cloth(.5, seed, .3); out[:len(c)] += c[:len(out)] * .5; return norm(out) * v
def goal(v=1.0, seed=0):
    out = np.zeros(int(.8 * SR)); a = thump(120, .2, 1, seed); out[:len(a)] += a; r = lp(nz(.6, seed), 900) * np.linspace(1, 0, int(.6 * SR)) * .3; out[int(.15 * SR):int(.15 * SR) + len(r)] += r
    return norm(out) * v


# ——— ambience ———
def wind(d, v=1.0, seed=0, lo=150, hi=900):
    x = bp(nz(d, seed), lo, hi) * (.6 + .4 * lp(np.abs(nz(d, seed + 1)), 1.2) * 3)
    return norm(x) * v

def crickets(d, v=1.0, seed=0):
    tt = t_(d); out = np.zeros(len(tt))
    for k, (f, rate, ph) in enumerate([(4400, 2.1, 0), (4900, 1.7, .3), (5300, 2.6, .6)]):
        chirp = (np.sin(2 * np.pi * rate * tt + ph * 6) > .6).astype(float) * (np.sin(2 * np.pi * 32 * tt) > 0)
        out += np.sin(2 * np.pi * f * tt) * lp(chirp, 200) * (.6 + .4 * np.sin(2 * np.pi * .1 * tt + k))
    return norm(out) * v

def birds(d, v=1.0, seed=0, density=3.0):
    out = np.zeros(int(d * SR)); g = R(seed); n = int(d * density)
    for k in range(n):
        t = g.uniform(0, d - .2); L = g.uniform(.05, .16); tt = t_(L); f0 = g.uniform(2200, 5200); f = f0 * (1 + g.uniform(-.3, .4) * tt / L)
        c = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * tt / L) ** 2 * g.uniform(.3, 1)
        for r in range(g.integers(1, 4)):
            s = int((t + r * L * 1.3) * SR); out[s:s + len(c)] += c[:len(out) - s] if s < len(out) else 0
    return norm(out) * v

def cicadas(d, v=1.0, seed=0):
    tt = t_(d); x = bp(nz(d, seed), 4500, 7500) * (.5 + .5 * np.sin(2 * np.pi * 47 * tt)) * (.6 + .4 * np.sin(2 * np.pi * .15 * tt))
    return norm(x) * v

def murmur(d, v=1.0, seed=0):
    return norm(bp(nz(d, seed), 180, 900) * (.7 + .3 * lp(nz(d, seed + 1), 2))) * v

def hum(d, v=1.0):
    tt = t_(d); x = sum(np.sin(2 * np.pi * 100 * k * tt) / k ** 1.3 for k in range(1, 7)) * (1 + .1 * np.sin(2 * np.pi * .5 * tt))
    return norm(x * np.minimum(1, tt / .2) * np.minimum(1, (d - tt) / .3)) * v

def tl(d, v=1.0, seed=0, hz=8):
    """time-lapse: a granular sped-up hiss with relay clicks on the stepping grid"""
    tt = t_(d); grain = (np.floor(tt * hz) % 2) * .4 + .6
    x = bp(nz(d, seed), 1500, 9000) * grain * .5
    for k in range(int(d * hz)):
        c = clack(.3, seed + k); s = int(k / hz * SR); x[s:s + len(c)] += c[:len(x) - s] * .35
    return norm(x * np.minimum(1, tt / .05) * np.minimum(1, (d - tt) / .1)) * v

def rooster(v=1.0, seed=0):
    d = 1.4; tt = t_(d)
    f = np.interp(tt, [0, .12, .3, .55, .9, 1.4], [420, 640, 700, 690, 610, 380])
    src = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) + .5 * np.sin(2 * np.pi * np.cumsum(2 * f) / SR)
    y = res(src, 900, 300) + res(src, 1800, 400) * .6 + res(src, 3000, 500) * .3
    e = np.interp(tt, [0, .05, .3, .35, 1.2, 1.4], [0, 1, .9, .7, .8, 0])
    y = lp(y * e, 3500)
    tail = np.convolve(y, np.exp(-np.arange(int(.8 * SR)) / (.25 * SR)) * nz(.8, seed) * .02)[:len(y)]
    return norm(y + tail * .8) * v
