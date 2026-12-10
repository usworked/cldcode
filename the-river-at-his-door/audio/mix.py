"""THE SOUND of The River at His Door: four stems and two masters.
   $LIB/.venv/bin/python audio/mix.py      (needs out/events.json from core/render/events.mjs)
Writes stems/music.wav, stems/ambience.wav, stems/vocal.wav, stems/sfx.wav (48 kHz 24-bit, pre-master, at mix gain: they sum
to the mix), out/master.wav (all four) and out/master_nomusic.wav (vocal + ambience + sfx), both at −14 LUFS, true peak
≤ −1 dBTP, and out/cues.json for the subtitles."""
import os, sys, json
import numpy as np, soundfile as sf, soxr
HERE = os.path.dirname(os.path.abspath(__file__)); FILM = os.path.dirname(HERE)
sys.path.insert(0, HERE)
from dsp import SR, T, noise, lp, hp, bp, db, add, env, reverb, compress, envelope_follow, master, lufs, true_peak, the_call, midi, mtof
from score import build_music

EVJ = json.load(open(os.path.join(FILM, 'out', 'events.json')))
DUR = float(EVJ['dur']); EV = EVJ['ev']; N = int(DUR * SR)
TL = json.load(open(os.path.join(FILM, 'out', 'timeline.json')))
SHOTS = TL['shots']
R = np.random.default_rng(2026)
def st(): return np.zeros((N, 2), np.float32)

# ======================================================================= VOCAL
def build_vocal():
    out = st()
    for e in [e for e in EV if e['type'] == 'line']:
        x, sr = sf.read(os.path.join(HERE, 'voice', e['id'] + '.wav'), dtype='float32')
        if x.ndim > 1: x = x.mean(1)
        x = soxr.resample(x, sr, SR, quality='VHQ')
        x = hp(x, 75); x = x + 0.22 * lp(x, 180) + 0.12 * bp(x, 2500, 4500)     # warmth, a little presence
        x = x / (np.sqrt(np.mean(x ** 2)) + 1e-9) * db(-21)                        # every line at the same RMS
        x = compress(x, thr_db=-24, ratio=2.6, att=0.004, rel=0.15, makeup_db=2)
        add(out, x, e['t'], 1.0, 0.0)
    return reverb(out, size=0.18, mix=0.1, damp=7000)

# ======================================================================= AMBIENCE (beds by place, cut with the picture)
def loop_bed(d, make):
    x = make(d); return x
def bed_room(d, rng):        # a quiet room at night: low air, a fridge far off, the river through the wall
    x = lp(np.cumsum(rng.standard_normal(int(d * SR))) * 0.002, 260) + lp(rng.standard_normal(int(d * SR)), 120) * 0.004
    return np.stack([x, x * 0.97], 1)
def bed_river(d, rng, close=1.0):
    n = int(d * SR); t = np.arange(n) / SR
    low = lp(np.cumsum(rng.standard_normal(n)) * 0.0015, 420) * 0.8
    hi = bp(rng.standard_normal(n), 1400, 6500) * 0.025 * (0.6 + 0.4 * np.sin(2 * np.pi * 0.31 * t) * np.sin(2 * np.pi * 0.17 * t + 1))
    mid = bp(rng.standard_normal(n), 300, 1400) * 0.02 * (0.7 + 0.3 * np.sin(2 * np.pi * 0.23 * t + 2))
    x = low + (hi + mid) * close
    L = x + 0.3 * bp(rng.standard_normal(n), 1800, 5000) * 0.01 * close
    out = np.stack([L, np.roll(x, 311)], 1)
    for _ in range(int(d * 6 * close)):     # plinks and bubbles
        tt = rng.random() * d; f0 = 600 + rng.random() * 1400; dd = 0.05 + rng.random() * 0.05
        u = np.arange(int(dd * SR)) / SR; s = np.sin(2 * np.pi * (f0 * u + f0 * 1.8 * u * u / dd)) * np.exp(-u / (dd / 3)) * 0.02 * close
        add(out, s, tt, 1.0, rng.random() * 1.6 - 0.8)
    return out
def bed_birds(d, rng, k=1.0):
    out = np.zeros((int(d * SR), 2))
    for _ in range(int(d * 2.2 * k)):
        tt = rng.random() * d; f0 = 2500 + rng.random() * 2500; n = 2 + int(rng.random() * 4); pan = rng.random() * 1.6 - 0.8
        for j in range(n):
            dd = 0.04 + rng.random() * 0.06; u = np.arange(int(dd * SR)) / SR
            f = f0 * (1 + 0.25 * np.sin(np.pi * u / dd) * (1 if j % 2 else -1))
            s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * u / dd) * 0.03
            add(out, s, tt + j * (dd + 0.03), 1.0, pan)
    return out
def bed_crickets(d, rng):
    n = int(d * SR); t = np.arange(n) / SR; out = np.zeros((n, 2))
    for k, (f, rate, pan) in enumerate([(4300, 14, -0.6), (4700, 17, 0.5), (3900, 12, 0.1)]):
        gate = (np.sin(2 * np.pi * rate * t + k) > 0.55) * (np.sin(2 * np.pi * 0.7 * t + k * 2) > -0.2)
        s = np.sin(2 * np.pi * f * t) * lp(gate.astype(float), 300) * 0.006
        a = (pan + 1) * np.pi / 4; out[:, 0] += s * np.cos(a); out[:, 1] += s * np.sin(a)
    return out
def bed_city(d, rng, k=1.0):
    n = int(d * SR); t = np.arange(n) / SR
    hum = lp(np.cumsum(rng.standard_normal(n)) * 0.0012, 300) + lp(rng.standard_normal(n), 900) * 0.006 * (0.6 + 0.4 * np.sin(2 * np.pi * 0.08 * t))
    out = np.stack([hum, np.roll(hum, 997)], 1) * k
    return out
def bed_office(d, rng):
    n = int(d * SR); x = bp(rng.standard_normal(n), 90, 600) * 0.01 + bp(rng.standard_normal(n), 2000, 6000) * 0.0015
    return np.stack([x, np.roll(x, 211)], 1) + bed_city(d, rng, 0.35)
def bed_cafe(d, rng):
    n = int(d * SR); t = np.arange(n) / SR; out = np.zeros((n, 2))
    for k in range(6):   # murmur: formant-modulated noise voices
        f = 400 + 300 * k; m = 0.5 + 0.5 * np.sin(2 * np.pi * (2.5 + k * 0.7) * t + k) * np.sin(2 * np.pi * 0.3 * t + k * 2)
        s = bp(rng.standard_normal(n), f, f * 1.8) * 0.004 * m
        a = (k / 5 * 1.6 - 0.8 + 1) * np.pi / 4; out[:, 0] += s * np.cos(a); out[:, 1] += s * np.sin(a)
    for _ in range(int(d * 0.8)):
        tt = rng.random() * d; u = np.arange(int(0.12 * SR)) / SR
        s = sum(np.sin(2 * np.pi * f * u) * np.exp(-u / 0.03) for f in [2600 + rng.random() * 800, 4100, 5300]) * 0.006
        add(out, s, tt, 1.0, rng.random() * 1.4 - 0.7)
    return out + bed_city(d, rng, 0.5)
def bed_traffic(d, rng):
    n = int(d * SR); t = np.arange(n) / SR
    idle = sum(np.sin(2 * np.pi * f * t + k) * a for k, (f, a) in enumerate([(31, 0.012), (62, 0.008), (93, 0.004)])) * (1 + 0.15 * np.sin(2 * np.pi * 9 * t))
    x = idle + lp(rng.standard_normal(n), 500) * 0.008
    out = np.stack([x, np.roll(x, 457)], 1) + bed_city(d, rng, 0.8)
    for tt in [rng.random() * d for _ in range(int(d * 0.25))]:   # far horns
        u = np.arange(int(0.35 * SR)) / SR; f = 380 + rng.random() * 80
        s = (np.sign(np.sin(2 * np.pi * f * u)) * 0.5 + np.sign(np.sin(2 * np.pi * f * 1.26 * u)) * 0.5) * np.sin(np.pi * u / 0.35) * 0.004
        add(out, lp(s, 2000), tt, 1.0, rng.random() * 1.2 - 0.6)
    return out
def bed_car(d, rng):
    n = int(d * SR); t = np.arange(n) / SR
    x = sum(np.sin(2 * np.pi * f * t) * a for f, a in [(29, 0.02), (58, 0.012), (87, 0.006)]) + lp(rng.standard_normal(n), 300) * 0.01
    return np.stack([x, x], 1)
def bed_space(d, rng):
    n = int(d * SR); t = np.arange(n) / SR
    x = lp(rng.standard_normal(n), 140) * 0.02 + np.sin(2 * np.pi * 55 * t) * 0.004 * (0.5 + 0.5 * np.sin(2 * np.pi * 0.1 * t))
    return np.stack([x, np.roll(x, 2003)], 1)
def bed_wind(d, rng):
    n = int(d * SR); t = np.arange(n) / SR
    x = bp(rng.standard_normal(n), 200, 1200) * 0.008 * (0.5 + 0.5 * np.sin(2 * np.pi * 0.11 * t) * np.sin(2 * np.pi * 0.07 * t + 1))
    return np.stack([x, np.roll(x, 1301)], 1)

def build_ambience():
    rng = np.random.default_rng(9)
    D = DUR + 1
    beds = {}
    def B(name, fn):
        if name not in beds: beds[name] = fn();
        return beds[name]
    river_far = B('river_far', lambda: bed_river(D, np.random.default_rng(1), 0.45))
    river_near = B('river_near', lambda: bed_river(D, np.random.default_rng(2), 1.0))
    room = B('room', lambda: bed_room(D, np.random.default_rng(3)))
    birds = B('birds', lambda: bed_birds(D, np.random.default_rng(4)))
    birds_far = B('birds_far', lambda: lp(bed_birds(D, np.random.default_rng(5), 0.6), 2500))
    crick = B('crick', lambda: bed_crickets(D, np.random.default_rng(6)))
    city = B('city', lambda: bed_city(D, np.random.default_rng(7)))
    office = B('office', lambda: bed_office(D, np.random.default_rng(8)))
    cafe = B('cafe', lambda: bed_cafe(D, np.random.default_rng(10)))
    traffic = B('traffic', lambda: bed_traffic(D, np.random.default_rng(11)))
    car = B('car', lambda: bed_car(D, np.random.default_rng(12)))
    space = B('space', lambda: bed_space(D, np.random.default_rng(13)))
    wind = B('wind', lambda: bed_wind(D, np.random.default_rng(14)))
    def mix_(*parts):
        n = int(D * SR); o = np.zeros((n, 2))
        for x, g in parts: o += x[:n] * g
        return o
    PLACES = {
        'room_night': lambda: mix_((room, 1.0), (lp(river_far, 700), 0.8), (crick, 0.25)),
        'room_dawn': lambda: mix_((room, 1.0), (lp(river_far, 900), 0.7), (birds_far, 0.9)),
        'room_day': lambda: mix_((room, 0.8), (lp(city, 800), 0.6), (birds_far, 0.5)),
        'town_night': lambda: mix_((crick, 1.0), (river_far, 0.9), (wind, 0.8), (city, 0.25)),
        'town_dawn': lambda: mix_((birds, 1.0), (river_far, 0.9), (city, 0.3)),
        'town_day': lambda: mix_((city, 1.0), (river_far, 0.7), (birds, 0.35)),
        'river_night': lambda: mix_((river_near, 1.0), (crick, 0.7), (wind, 0.6)),
        'river_morning': lambda: mix_((river_near, 1.0), (birds, 0.8)),
        'office': lambda: mix_((office, 1.0),),
        'cafe': lambda: mix_((cafe, 1.0), (river_far, 0.4)),
        'traffic': lambda: mix_((traffic, 1.0), (river_far, 0.3)),
        'car': lambda: mix_((car, 1.0), (lp(traffic, 900), 0.8)),
        'space': lambda: mix_((space, 1.0),),
        'none': lambda: mix_(),
    }
    LEVEL = {'room_night': -44, 'room_dawn': -41, 'room_day': -41, 'town_night': -36, 'town_dawn': -35, 'town_day': -35, 'river_night': -28,
             'river_morning': -29, 'office': -40, 'cafe': -34, 'traffic': -33, 'car': -37, 'space': -40, 'none': -120}
    cache = {}
    def place(name):
        if name not in cache:
            x = hp(PLACES[name](), 35, 4).astype(np.float32)          # no sub-audio drift (it would fool the level)
            r = np.sqrt((x ** 2).mean()) + 1e-12
            cache[name] = x * (db(LEVEL[name]) / r) if name != 'none' else x
        return cache[name]
    def where(s):
        k = s['kind']; t = s['t0']
        if k in ('paperSun', 'paperRiver', 'paperTri'): return 'none'
        if k == 'black': return 'none'
        if k == 'planet': return 'space'
        if k in ('coffee', 'laptop', 'bag', 'officeWindow', 'officePhone', 'wallClock', 'officeDesk'): return 'office'
        if k in ('cafePhone', 'cafeTerrace', 'cafeRing', 'squareTop', 'shadowTip'): return 'cafe'
        if k == 'dashPhone': return 'car'
        if k in ('bridgeCar', 'brakeLight', 'turnSignal', 'trafficWide'): return 'traffic'
        if k in ('waterStep', 'riverSurface', 'ripple', 'houseRiver', 'riverBank', 'houseRiverWide', 'houseDoorOut'): return 'river_morning' if t >= 120 else 'river_night'
        if k == 'riverDoor': return 'river_morning'
        if k in ('phone', 'phoneBed', 'clock', 'tap', 'window', 'windowMoon', 'matCorner', 'roomWide', 'matDrop', 'roomMat', 'roomWave', 'sujoodTop'):
            if t >= 120 or (16 <= t < 24): return 'room_dawn'
            return 'room_night' if (t < 16 or t >= 54) else 'room_day'
        # town shots by time of day
        if t < 16 or 54 <= t < 60 or 77 <= t < 120: return 'town_night'
        if 16 <= t < 24 or t >= 120: return 'town_dawn'
        if 42 <= t < 54: return 'traffic'
        return 'town_day'
    out = st(); fade = int(0.012 * SR)
    for s in SHOTS:
        name = where(s); i0, i1 = int(s['t0'] * SR), min(N, int(s['t1'] * SR))
        if name == 'none' or i1 <= i0: continue
        seg = place(name)[i0:i1].copy()
        f = min(fade, len(seg) // 2); seg[:f] *= np.linspace(0, 1, f)[:, None]; seg[-f:] *= np.linspace(1, 0, f)[:, None]
        out[i0:i1] += seg
    # J-cut: the river comes up out of the silence before the picture returns (76.0 → 77.0), and stays under the window
    i0, i1 = int(76.0 * SR), int(77.0 * SR)
    out[i0:i1] += (place('river_night')[i0:i1] * np.linspace(0, 1, i1 - i0)[:, None] ** 2)
    i0, i1 = int(77.0 * SR), int(80.0 * SR)
    out[i0:i1] += place('river_night')[i0:i1] * 0.6
    # the silence (74–76): only a breath of room tone
    i0, i1 = int(74.0 * SR), int(76.0 * SR); out[i0:i1] = place('room_night')[i0:i1] * 0.12
    # the last shot fades with the frame
    i0 = int(138.4 * SR); i1 = min(N, int(139.95 * SR)); out[i0:i1] *= np.linspace(1, 0, i1 - i0)[:, None]; out[i1:] = 0
    return out

# ======================================================================= SFX (one sound per event, the same event = the same sound)
def tone(f, d, tau, kind='sine'):
    u = T(d); s = np.sin(2 * np.pi * f * u) if kind == 'sine' else np.sign(np.sin(2 * np.pi * f * u)) * 0.6
    return s * np.exp(-u / tau)
def click(v=1.0, f=3200, d=0.025):
    u = T(d); return (hp(noise(d, np.random.default_rng(int(f))), 1500) * np.exp(-u / 0.003) + np.sin(2 * np.pi * f * u) * np.exp(-u / 0.006) * 0.5) * v
def thump(v=1.0, f=60, d=0.5):
    u = T(d); return (np.sin(2 * np.pi * f * u * (1 + 0.6 * np.exp(-u / 0.04))) * np.exp(-u / 0.14) + lp(noise(d), 300) * np.exp(-u / 0.03) * 0.6) * v
def whoosh(d=0.35, v=1.0, lo=500, hi=4000):
    n = noise(d, np.random.default_rng(int(d * 1000))); u = T(d); out = np.zeros_like(n)
    for i in range(0, len(n), 480):
        j = min(len(n), i + 480); fc = lo + (hi - lo) * np.sin(np.pi * i / len(n)); out[i:j] = bp(n[max(0, i - 2400):j], fc * 0.7, fc * 1.3)[-(j - i):]
    return out * np.sin(np.pi * u / d) ** 2 * v

def J(*xs):
    """sum sounds of different lengths (padded with silence)"""
    n = max(len(x) for x in xs); o = np.zeros(n)
    for x in xs: o[:len(x)] += x
    return o

SFX = {}
def sfx(name):
    def deco(fn): SFX[name] = fn; return fn
    return deco
@sfx('buzz')
def _buzz(d=1.0):
    u = T(d); on = ((u % 0.6) < 0.38).astype(float); on = lp(on, 60)
    x = (np.sign(np.sin(2 * np.pi * 155 * u)) * 0.5 + np.sin(2 * np.pi * 310 * u) * 0.3) * on
    x = lp(x, 1800) + bp(noise(d), 2000, 6000) * on * 0.08               # rattle on the wood
    return x * 0.5
@sfx('alarm')
def _alarm(d=1.0):
    out = np.zeros(int(d * SR) + SR // 2)
    for k in range(int(d / 0.6) + 1):
        for j, f in enumerate([1174.7, 1480.0, 1760.0]):
            s = tone(f, 0.18, 0.08) + 0.3 * tone(f * 2, 0.18, 0.04); i = int((k * 0.6 + j * 0.09) * SR)
            if i < len(out): out[i:i + len(s)] += s[:len(out) - i] * 0.25
    return out
@sfx('tap')
def _tap(d=None): return click(0.6, 2400, 0.03)
@sfx('tick')
def _tick(d=None): return J(click(0.5, 4200, 0.02), click(0.3, 1800, 0.02))
@sfx('drip')
def _drip(d=None):
    u = T(0.12); f = 900 + 1400 * (u / 0.12); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-u / 0.025) * 0.5
@sfx('rustle')
def _rustle(d=None):
    u = T(0.7); return bp(noise(0.7), 1500, 7000) * np.sin(np.pi * u / 0.7) ** 2 * 0.18
@sfx('notif')
def _notif(d=None): return np.concatenate([tone(1318.5, 0.12, 0.05), tone(1760, 0.3, 0.09)]) * 0.35
@sfx('swipe')
def _swipe(d=None): return whoosh(0.18, 0.25, 1500, 6000)
@sfx('shine')
def _shine(d=None):
    out = np.zeros(int(1.6 * SR))
    for k, m in enumerate([86, 89, 93, 98]):
        s = tone(mtof(m), 1.2, 0.35) * 0.18; i = int(k * 0.05 * SR); out[i:i + len(s)] += s[:len(out) - i]
    return out + bp(noise(1.6), 5000, 12000) * np.exp(-T(1.6) / 0.4) * 0.04
@sfx('thud')
def _thud(d=None):
    x = J(thump(1.0, 52, 0.9), thump(0.5, 110, 0.4) * 0.6)
    u = T(0.9); x = J(x, bp(noise(0.9), 300, 1500) * np.exp(-u / 0.05) * 0.5, np.pad(bp(noise(0.9), 2000, 5000) * np.exp(-u / 0.02) * 0.15, (int(0.06 * SR), 0)))
    return reverb(x * 0.9, size=0.55, mix=0.3)
@sfx('smash')
def _smash(d=None):
    u = T(1.2); x = J(thump(1.0, 45, 1.2) * 0.8, bp(noise(1.2), 3000, 11000) * np.exp(-u / 0.25) * 0.15)
    return reverb(x, size=0.6, mix=0.25)
@sfx('wings')
def _wings(d=None):
    out = np.zeros(int(1.4 * SR))
    for k in range(10):
        s = bp(noise(0.06), 400, 3000) * np.sin(np.pi * T(0.06) / 0.06) * 0.25; i = int((k * 0.09 + (k % 3) * 0.02) * SR); out[i:i + len(s)] += s
    return out
@sfx('cut')
def _cut(d=None): return J(thump(0.18, 70, 0.18), click(0.12, 2600, 0.02))
@sfx('cut2')
def _cut2(d=None): return J(click(0.18, 2200, 0.02), thump(0.08, 90, 0.1))
@sfx('cut3')
def _cut3(d=None): return click(0.12, 3000, 0.012)
@sfx('ripple')
def _ripple(d=None):
    u = T(1.4); dr = _drip()
    return np.sin(2 * np.pi * 880 * u) * np.exp(-u / 0.5) * 0.18 + np.sin(2 * np.pi * 1320 * u) * np.exp(-u / 0.3) * 0.08 + np.pad(dr, (0, len(u) - len(dr))) * 0.6
@sfx('typing')
def _typing(d=1.0):
    out = np.zeros(int(d * SR) + 4800); rng = np.random.default_rng(5); t = 0.0
    while t < d: s = click(0.25 + 0.1 * rng.random(), 1800 + 1200 * rng.random(), 0.03); i = int(t * SR); out[i:i + len(s)] += s; t += 0.07 + 0.08 * rng.random()
    return out
@sfx('type')
def _type(d=1.0):
    out = np.zeros(int(d * SR) + 4800); rng = np.random.default_rng(6); t = 0.0
    while t < d: s = click(0.14, 2800 + 800 * rng.random(), 0.015); i = int(t * SR); out[i:i + len(s)] += s; t += 0.09 + 0.06 * rng.random()
    return out
@sfx('spin')
def _spin(d=1.0):
    out = np.zeros(int(d * SR) + 4800); t = 0.0; k = 0
    while t < d: s = click(0.2, 3600, 0.012); i = int(t * SR); out[i:i + len(s)] += s; t += max(0.012, 0.09 * (1 - t / d)); k += 1
    return out
@sfx('cup')
def _cup(d=None): u = T(0.5); return sum(np.sin(2 * np.pi * f * u) * np.exp(-u / tau) for f, tau in [(3100, 0.12), (4700, 0.06), (6200, 0.04)]) * 0.12
@sfx('game')
def _game(d=None):
    out = np.zeros(int(0.5 * SR))
    for k, m in enumerate([76, 79, 83, 88]): s = np.sign(np.sin(2 * np.pi * mtof(m) * T(0.08))) * np.exp(-T(0.08) / 0.04) * 0.12; i = int(k * 0.07 * SR); out[i:i + len(s)] += s
    return lp(out, 6000)
@sfx('gameover')
def _gameover(d=None):
    out = np.zeros(int(0.8 * SR))
    for k, m in enumerate([79, 76, 72, 67]): s = np.sign(np.sin(2 * np.pi * mtof(m) * T(0.15))) * np.exp(-T(0.15) / 0.08) * 0.12; i = int(k * 0.13 * SR); out[i:i + len(s)] += s
    return lp(out, 5000)
@sfx('whoosh')
def _whoosh(d=None): return whoosh(0.5, 0.3, 400, 3000)
@sfx('idle')
def _idle(d=2.0): u = T(d); return (np.sin(2 * np.pi * 33 * u) * 0.5 + np.sin(2 * np.pi * 66 * u) * 0.3) * (1 + 0.2 * np.sin(2 * np.pi * 11 * u)) * 0.12 * np.minimum(1, u / 0.2)
@sfx('horn')
def _horn(d=None):
    u = T(0.42); s = (np.sign(np.sin(2 * np.pi * 415 * u)) + np.sign(np.sin(2 * np.pi * 523 * u))) * 0.5 * np.sin(np.pi * u / 0.42) ** 0.3
    return lp(s, 2500) * 0.13
@sfx('brake')
def _brake(d=None): u = T(0.6); return (bp(noise(0.6), 2500, 5000) * 0.05 + np.sin(2 * np.pi * 3300 * u) * 0.02) * np.sin(np.pi * u / 0.6)
@sfx('blink')
def _blink(d=0.5):
    out = np.zeros(int(max(d, 0.5) * SR) + 4800)
    for k in range(int(max(d, 0.5) / 0.25) + 1):
        s = click(0.3, 1500 if k % 2 else 2100, 0.03); i = int(k * 0.25 * SR); out[i:i + len(s)] += s
    return out
@sfx('lowbat')
def _lowbat(d=None): return np.concatenate([tone(880, 0.14, 0.06), tone(659.3, 0.22, 0.08)]) * 0.28
@sfx('heart')
def _heart(d=None):
    x = thump(0.7, 48, 0.35); return J(x, np.pad(x * 0.6, (int(0.17 * SR), 0)))
@sfx('die')
def _die(d=None):
    u = T(0.45); f = 1200 * (0.25 ** (u / 0.45)); s = np.sin(2 * np.pi * np.cumsum(f) / SR) * (1 - u / 0.45) * 0.22
    return np.concatenate([s, click(0.4, 1200, 0.02)])
@sfx('click')
def _click(d=None): return J(click(0.45, 1700, 0.03), click(0.3, 900, 0.03))
@sfx('door')
def _door(d=None):
    x = click(0.5, 1500, 0.04); u = T(0.8); creak = bp(2 * ((u * (90 + 30 * np.sin(2 * np.pi * 3 * u))) % 1) - 1, 500, 2500) * np.sin(np.pi * u / 0.8) * 0.08
    return np.concatenate([x, creak])
@sfx('steps')
def _steps(d=1.3):
    out = np.zeros(int(d * SR) + 9600)
    for k in range(int(d / 0.42) + 1):
        s = J(thump(0.18, 120, 0.12), bp(noise(0.08), 800, 4000) * np.exp(-T(0.08) / 0.015) * 0.12); i = int(k * 0.42 * SR); out[i:i + len(s)] += s[:len(out) - i]
    return out
@sfx('kneel')
def _kneel(d=None): return J(bp(noise(0.5), 600, 5000) * np.sin(np.pi * T(0.5) / 0.5) * 0.12, np.pad(thump(0.15, 90, 0.2), (int(0.25 * SR), 0)))
@sfx('water')
def _water(d=None):
    out = np.zeros(int(1.3 * SR)); rng = np.random.default_rng(31)
    out[:int(0.5 * SR)] += bp(noise(0.5, rng), 500, 6000) * np.sin(np.pi * T(0.5) / 0.5) * 0.2      # cupped water lifted
    for k in range(9):
        s = _drip() * (0.4 + 0.3 * rng.random()); i = int((0.45 + k * 0.08 + rng.random() * 0.05) * SR); out[i:i + len(s)] += s[:len(out) - i]
    return out
@sfx('water2')
def _water2(d=None): return J(_water() * 1.1, bp(noise(0.3), 300, 4000) * np.exp(-T(0.3) / 0.08) * 0.25)
@sfx('matland')
def _matland(d=None): return J(thump(0.5, 85, 0.4), bp(noise(0.25), 400, 3000) * np.exp(-T(0.25) / 0.05) * 0.2)
@sfx('dust')
def _dust(d=None): return whoosh(0.9, 0.18, 300, 2500)
@sfx('unroll')
def _unroll(d=None): u = T(0.85); return J(bp(noise(0.85), 300, 3500) * np.sin(np.pi * u / 0.85) * 0.22, np.pad(thump(0.25, 100, 0.2), (int(0.65 * SR), 0)))
@sfx('step')
def _step(d=None): return J(thump(0.2, 110, 0.15), bp(noise(0.1), 500, 3000) * np.exp(-T(0.1) / 0.02) * 0.1)
@sfx('wave')
def _wave(d=None):
    u = T(1.6); s = J(whoosh(1.6, 0.4, 300, 6000), sum(np.sin(2 * np.pi * mtof(m) * u) * np.exp(-u / 0.9) * 0.06 for m in [74, 81, 86, 89]))
    return reverb(s, 0.7, 0.35)
@sfx('wave2')
def _wave2(d=None):
    u = T(4.0); s = J(whoosh(4.0, 0.35, 200, 5000), thump(0.6, 40, 4.0) * 0.5)
    return reverb(s, 0.8, 0.35)
@sfx('tings')
def _tings(d=4.0):
    out = np.zeros((int(d * SR) + 2 * SR, 2)); rng = np.random.default_rng(77); scale = [62, 65, 67, 69, 72, 74, 77, 79, 81, 84, 86]
    t = 0.0; k = 0
    while t < d:
        m = scale[int(rng.random() * len(scale))]; u = T(1.2)
        s = (np.sin(2 * np.pi * mtof(m) * u) + 0.3 * np.sin(2 * np.pi * mtof(m) * 3.01 * u) * np.exp(-u / 0.1)) * np.exp(-u / 0.45) * 0.07
        add(out, s, t, 1.0, rng.random() * 1.6 - 0.8); t += max(0.05, 0.32 * (1 - t / d) ** 1.5); k += 1
    return reverb(out, 0.6, 0.3)
@sfx('cloth')
def _cloth(d=None): u = T(0.6); return bp(noise(0.6), 900, 6000) * np.sin(np.pi * u / 0.6) ** 2 * 0.1
@sfx('planet')
def _planet(d=None):
    u = T(4.5); x = sum(np.sin(2 * np.pi * f * u) * a for f, a in [(55, 0.2), (110, 0.1), (165, 0.05)]) * np.minimum(1, u / 1.2) * np.exp(-np.maximum(0, u - 2.5) / 1.2)
    return reverb(x + bp(noise(4.5), 3000, 9000) * 0.015 * np.sin(np.pi * u / 4.5), 0.9, 0.4)
@sfx('open')
def _open(d=None): return J(whoosh(0.22, 0.25, 1000, 7000), click(0.2, 2500, 0.02))
@sfx('call')
def _call(d=None): return the_call()

GAIN = {'call': 0.75, 'thud': 0.85, 'smash': 0.7, 'buzz': 0.5, 'alarm': 0.6, 'cut': 0.9, 'cut2': 0.9, 'cut3': 0.8, 'tings': 1.0, 'wave': 0.9, 'wave2': 0.8, 'heart': 0.8, 'die': 0.9}
PAN = {'drip': -0.5, 'tap': 0.1, 'cup': 0.3, 'horn': 0.4, 'blink': -0.3}

def build_sfx():
    out = st()
    call = None
    for e in EV:
        ty = e['type']
        if ty not in SFX: continue
        if ty == 'cut' and 'shot' not in e: continue          # only the cuts marked in the timeline get a transient
        if ty == 'call':
            if call is None: call = SFX['call']()
            add(out, call, e['t'] - 0.25, GAIN['call'], 0.0); continue          # the call swells a moment before the ring appears
        try: x = SFX[ty](e['dur']) if e.get('dur') else SFX[ty]()
        except TypeError: x = SFX[ty]()
        add(out, np.asarray(x, np.float32), e['t'], GAIN.get(ty, 0.8), PAN.get(ty, 0.0))
    # the coda: the alarm pre-laps the cut back into the room (J-cut)
    return out

# ======================================================================= MIX
def main():
    os.makedirs(os.path.join(FILM, 'stems'), exist_ok=True); os.makedirs(os.path.join(FILM, 'out'), exist_ok=True)
    print('vocal…'); vocal = build_vocal()
    print('music…'); music, _ = build_music(DUR)
    print('ambience…'); amb = build_ambience()
    print('sfx…'); fx = build_sfx()
    # levels: voice about 10 dB over the music by RMS where he speaks; ambience under both; ducking under the voice
    venv = envelope_follow(vocal, 0.06, 0.45); vk = np.clip(venv / (np.percentile(venv[venv > 1e-4], 60) + 1e-9), 0, 1)
    def rms_where(x, m): return 20 * np.log10(np.sqrt((x[m] ** 2).mean()) + 1e-12)
    m = vk > 0.5
    vocal = vocal * db(-16.0 - rms_where(vocal, m))                       # voice at −16 dBFS RMS where he speaks
    duck = (1 - 0.5 * vk)[:, None]                                        # −6 dB under the voice
    music = music * duck; music = music * db((-16.0 - 10.0) - rms_where(music, m))     # 10 dB under the voice
    amb = amb * (1 - 0.3 * vk)[:, None] * db(3.0)
    fx = fx * (1 - 0.25 * vk)[:, None]; fx = fx * db(-5.0)
    print(f'voice RMS {rms_where(vocal, m):.1f} dBFS · music under voice {rms_where(music, m):.1f} · ambience under voice {rms_where(amb, m):.1f}')
    stems = {'music': music, 'ambience': amb, 'vocal': vocal, 'sfx': fx}
    pre = sum(stems.values())
    peak = np.abs(pre).max()
    if peak > 0.98:                                    # keep the pre-master stems clean of clipping (same gain on all four)
        g = 0.98 / peak; stems = {k: v * g for k, v in stems.items()}; pre = pre * g
    for k, v in stems.items(): sf.write(os.path.join(FILM, 'stems', f'{k}.wav'), v.astype(np.float32), SR, subtype='PCM_24')
    bus = lambda x: compress(x, thr_db=-20, ratio=2.0, att=0.01, rel=0.18)      # gentle glue before the limiter
    full, L1, P1 = master(bus(pre))
    nm, L2, P2 = master(bus(stems['vocal'] + stems['ambience'] + stems['sfx']))
    sf.write(os.path.join(FILM, 'out', 'master.wav'), full.astype(np.float32), SR, subtype='PCM_24')
    sf.write(os.path.join(FILM, 'out', 'master_nomusic.wav'), nm.astype(np.float32), SR, subtype='PCM_24')
    print(f'master: {L1:.2f} LUFS, true peak {P1:.2f} dBTP   ·   no-music: {L2:.2f} LUFS, true peak {P2:.2f} dBTP')
    cues = [{'t0': round(e['t0'], 3), 't1': round(e['t1'], 3), 'text': e['text']} for e in EV if e['type'] == 'line']
    json.dump(cues, open(os.path.join(FILM, 'out', 'cues.json'), 'w'), ensure_ascii=False, indent=1)

if __name__ == '__main__':
    main()
