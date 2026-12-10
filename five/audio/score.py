"""FIVE · the score, synthesised from the timeline (112.5 BPM, D). -> stems/music.wav (stereo, pre-mix)
Sections: hook (drone + heartbeat, no beat) · day (city-pop groove, a rising line on every strike, a falling run on every door that
closes) · race (the groove driven: 16th arps, toms, risers) · one bar of silence · river (low drone, tuned drips, a swell) · silence ·
prayer (half time, the call tone in D hijaz, a pad; signs going off fall) · dawn (the groove again, softly, in D major; the title rings D-F#-A-D).
"""
import json, os, sys
import numpy as np
import soundfile as sf
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from dsp import *

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
BEAT = 16 / 30; E8 = BEAT / 2; E16 = BEAT / 4
def b(bar, beat=0.0): return (bar * 4 + beat) * BEAT
EVD = json.load(open(os.path.join(ROOT, 'events.json')))
DUR = EVD['dur']; EV = EVD['ev']
N = n_(DUR + 0.5)
rng = np.random.default_rng(42)

# ---------------------------------------------------------------- instruments
def kick(v=1.0, d=0.42):
    tt = t_(d); f = 45 + 110 * np.exp(-tt / 0.03)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt / 0.17)
    x += hp(noise(d, rng), 3000) * np.exp(-tt / 0.003) * 0.3
    return np.tanh(x * 1.6) * v

def clap(v=1.0):
    d = 0.3; tt = t_(d); x = np.zeros(n_(d))
    for k, dl in enumerate([0, 0.009, 0.018, 0.026]):
        i = n_(dl); seg = bp(noise(d - dl, rng), 900, 4800) * np.exp(-np.arange(n_(d - dl)) / SR / (0.012 if k < 3 else 0.09))
        x[i:i + len(seg)] += seg[:len(x) - i]
    x += np.sin(2 * np.pi * 190 * tt) * np.exp(-tt / 0.04) * 0.4
    return norm(x) * v

def hat(v=1.0, open_=False):
    d = 0.22 if open_ else 0.05
    x = hp(noise(d, rng), 7000, 4) * np.exp(-t_(d) / (0.07 if open_ else 0.012))
    return norm(x) * v

def shaker(v=1.0):
    d = 0.09; tt = t_(d)
    return norm(bp(noise(d, rng), 4000, 11000) * np.sin(np.pi * tt / d) ** 2) * v

def tom(f0=110, v=1.0):
    d = 0.4; tt = t_(d); f = f0 * (1 + 0.6 * np.exp(-tt / 0.04))
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt / 0.16) * v

def epiano(m, d, v=1.0):
    """an FM electric piano: carrier + 1:1 modulator with a decaying index, a little tine at 14x"""
    f = mtof(m); dd = d + 0.6; tt = t_(dd)
    I = 1.6 * np.exp(-tt / 0.25) + 0.25
    mod = np.sin(2 * np.pi * f * tt)
    x = np.sin(2 * np.pi * f * tt + I * mod)
    x += 0.12 * np.sin(2 * np.pi * f * 14 * tt) * np.exp(-tt / 0.02)
    e = env(d, a=0.003, dec=0.8, s=0.35, r=0.6); L = min(len(e), len(x))
    return x[:L] * e[:L] * v

def bell(m, v=1.0, d=1.6):
    """glass bell: inharmonic partials (neon glass)"""
    f = mtof(m); tt = t_(d)
    x = sum(a * np.sin(2 * np.pi * f * r * tt + rng.random() * 6) * np.exp(-tt / tau) for r, a, tau in
            [(1, 1.0, 0.9), (2.0, 0.35, 0.5), (2.76, 0.4, 0.35), (5.4, 0.22, 0.15), (8.93, 0.1, 0.07)])
    x *= np.minimum(1, tt / 0.002)
    return x * v * 0.5

def pluck(m, v=1.0, d=0.35, bright=4000):
    f = mtof(m); x = saw(f, d) * np.exp(-t_(d) / 0.12)
    x = lp(x, bright, 2) + 0.4 * sine(f, d) * np.exp(-t_(d) / 0.2)
    return x * v

def bass(m, d, v=1.0):
    f = mtof(m); dd = d + 0.05; tt = t_(dd)
    x = saw(f, dd)
    cut = 300 + 1800 * np.exp(-tt / 0.06)
    # time-varying lowpass via two fixed filters blended by the envelope (cheap)
    lo, hi = lp(x, 320, 2), lp(x, 1600, 2)
    w = np.exp(-tt / 0.06)
    y = lo * (1 - w) + hi * w
    y += 0.8 * np.sin(2 * np.pi * f * tt)
    y += 0.18 * np.sin(2 * np.pi * 2 * f * tt)
    e = env(d, a=0.004, dec=0.15, s=0.7, r=0.05); L = min(len(e), len(y))
    return np.tanh(y[:L] * e[:L] * 1.4) * v

def pad(ms, d, v=1.0, a=0.6, r=1.2, cut=2200):
    out = np.zeros(n_(d + r))
    for m in ms:
        f = mtof(m)
        for dt in (-0.07, 0.0, 0.08):
            out += saw(f * 2 ** (dt / 12), d + r)[:len(out)]
    out = lp(out, cut, 2) / (len(ms) * 3)
    e = env(d, a=a, dec=1.0, s=1.0, r=r); L = min(len(e), len(out))
    return out[:L] * e[:L] * v

def drone(m, d, v=1.0):
    f = mtof(m); tt = t_(d)
    x = 0.7 * np.sin(2 * np.pi * f * tt) + 0.3 * lp(saw(f, d), 600, 2) + 0.15 * np.sin(2 * np.pi * f * 1.5 * tt)
    x *= 1 + 0.08 * np.sin(2 * np.pi * 0.23 * tt)
    return x * v

def heart(v=1.0):
    d = 0.5; tt = t_(d)
    def thump(at, g):
        s = np.zeros(n_(d)); i = n_(at); f = 52 + 30 * np.exp(-tt[:len(s) - i] / 0.02)
        s[i:] = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt[:len(s) - i] / 0.08) * g
        return s
    return lp(thump(0, 1.0) + thump(0.17, 0.6), 200, 2) * v

def riser(d, v=1.0, f0=300, f1=4000):
    tt = t_(d); x = noise(d, rng); out = np.zeros_like(x)
    nb = 24
    for k in range(nb):
        a, z = k * len(x) // nb, (k + 1) * len(x) // nb
        f = f0 * (f1 / f0) ** (k / nb)
        out[a:z] = bp(x[max(0, a - 2000):z], f * 0.7, f * 1.4)[-(z - a):]
    return out * (tt / d) ** 2 * v

def impact(v=1.0):
    d = 3.0; tt = t_(d)
    sub = np.sin(2 * np.pi * np.cumsum(38 + 60 * np.exp(-tt / 0.08)) / SR) * np.exp(-tt / 0.9)
    air = lp(noise(d, rng), 3000, 2) * np.exp(-tt / 0.5) * 0.25
    return (sub + air) * v

def call(notes, v=1.0):
    """the call tone: a voice-like lead (formant-filtered saw with growing vibrato and glides). notes = [(t0, t1, midi), ...]"""
    t0, t1 = notes[0][0], notes[-1][1]
    d = t1 - t0 + 1.2; tt = t_(d)
    f = np.zeros_like(tt)
    for (a, z, m) in notes:
        i0, i1 = n_(a - t0), n_(z - t0)
        f[i0:i1] = mtof(m)
    f[n_(notes[-1][1] - t0):] = mtof(notes[-1][2])
    # glide: smooth the step pitch with a 90 ms one-pole
    from scipy.signal import lfilter
    a = np.exp(-1 / (0.09 * SR)); fs = lfilter([1 - a], [1, -a], np.r_[np.full(200, f[0]), f])[200:]
    vib = 1 + 0.012 * np.sin(2 * np.pi * 5.3 * tt) * np.minimum(1, (tt % 4) / 1.2)
    src = saw(fs * vib, d)
    y = 1.0 * bp(src, 600, 900, 2) + 0.7 * bp(src, 1000, 1350, 2) + 0.35 * bp(src, 2400, 2900, 2) + 0.15 * lp(src, 400, 2)
    y += 0.03 * bp(noise(d, rng), 1500, 5000)
    e = np.ones_like(tt)
    e[:n_(0.4)] = np.linspace(0, 1, n_(0.4)) ** 2
    e[n_(t1 - t0):] *= np.exp(-np.arange(len(e) - n_(t1 - t0)) / SR / 0.35)
    return y * e * v

# ---------------------------------------------------------------- the arrangement
M = np.zeros((2, N))       # music, before reverb
Mr = np.zeros((2, N))      # sends to the long reverb
D, Eb, E_, F, Fs, G, A, Bb, Bn, C, Cs = 62, 63, 64, 65, 66, 67, 69, 70, 71, 72, 73
CHORDS_MIN = [('Dm9', 50, [62, 65, 69, 72, 76]), ('Bbmaj7', 46, [62, 65, 69, 70 - 12 + 12, 74 - 12 + 12]), ('Gm9', 43, [62, 65, 69, 70, 74]), ('A7b9', 45, [61, 64, 67, 70, 73])]
CHORDS_MIN = [('Dm9', 50, [57, 60, 64, 65, 69]), ('Bbmaj7', 46, [57, 62, 65, 69]), ('Gm9', 43, [58, 62, 65, 69]), ('A7b9', 45, [55, 61, 64, 70])]
CHORDS_MAJ = [('Dmaj9', 50, [57, 61, 64, 66, 69]), ('Bm9', 47, [57, 61, 62, 66]), ('Gmaj9', 43, [57, 59, 62, 66]), ('A6', 45, [57, 61, 64, 66])]

def groove(bar0, bar1, chords, level=1.0, drive=0.0, hats=True, snare=True, soft=False):
    for bar in range(bar0, bar1):
        name, root, voic = chords[(bar - bar0) % 4]
        t0 = b(bar)
        # drums
        for k in range(4):
            add(M, kick(0.9 if not soft else 0.45), t0 + k * BEAT, level * (0.95 if not soft else 0.6))
            if snare and k in (1, 3): add(M, clap(0.55), t0 + k * BEAT, level * (0.55 + 0.25 * drive))
            if hats:
                add(M, hat(0.5, open_=True), t0 + k * BEAT + E8, level * 0.28, pan=0.25)
                for s in (1, 3): add(M, hat(0.35), t0 + k * BEAT + s * E16, level * (0.12 + 0.12 * drive), pan=-0.2)
            elif soft:
                add(M, shaker(0.5), t0 + k * BEAT + E8, level * 0.25, pan=0.3)
        # bass: syncopated city-pop line
        pat = [(0, 0, E8 * 1.6), (1.5, 0, E8 * 0.9), (2, 12, E8 * 0.9), (2.75, 0, E8 * 0.7), (3.5, 7, E8 * 0.9)] if not drive else \
              [(k * 0.5, (0 if k % 4 != 3 else 12), E8 * 0.85) for k in range(8)]
        for (beat, iv, dd) in pat:
            add(M, bass(root - 12 + iv, dd, 0.55), t0 + beat * BEAT, level * (0.75 if not soft else 0.45))
        # chords: e-piano stabs, push on the 'and' of 2
        for (beat, dd) in ([(0, BEAT * 1.4), (1.5, BEAT * 0.6), (2.5, BEAT * 1.3)] if not soft else [(0, BAR * 0.95)]):
            for m in voic: add(M, epiano(m + 12, dd, 0.16), t0 + beat * BEAT, level * (0.8 if not soft else 0.9), pan=(m - 62) / 30)
        if drive > 0:   # 16th arpeggio
            seq = [voic[i % len(voic)] + 24 for i in (0, 1, 2, 3, 2, 1, 3, 4)]
            for k in range(16):
                add(M, pluck(seq[k % len(seq)], 0.22, d=0.18, bright=3000 + 2000 * drive), t0 + k * E16, level * 0.35 * drive, pan=0.35 * np.sin(k))
BAR = 4 * BEAT

# ---- hook (bars 0-3): drone, heartbeat, the falling line as the FAJR door closes
add(M, drone(38, b(2, 2) + 0.3, 0.32) * np.minimum(1, t_(b(2, 2) + 0.3) / 0.8), 0.0, 1.0)
add(M, pad([50, 57, 65], b(2, 2) - 0.6, 0.35, a=1.2, r=0.4, cut=900), 0.6, 1.0)
for k in range(0, 5):
    add(M, heart(1.0), b(0, 0) + 0.12 + k * 2 * BEAT * 0.98, 0.9)
fall = [74, 72, 70, 69, 67, 66, 63, 62]
for i, m in enumerate(fall): add(Mr, bell(m, 0.7, d=1.4), b(2, 3) + i * E8 + 0.02, 0.6, pan=0.3 - i * 0.08)
add(M, riser(b(4) - b(3, 1), 0.25, 200, 6000), b(3, 1), 1.0)

# ---- day (bars 4-13)
groove(4, 14, CHORDS_MIN, level=1.0)
# the rising line: every visible strike in the day and the city plays the next note; door closings fall
RISE = [62, 64, 65, 67, 69, 70, 72, 74, 76, 77, 79, 81]
idx = 0; last_t = -1
for e in EV:
    if e['type'] != 'strike' or not (b(4) - 0.1 <= e['t'] < b(14)) or not e.get('seen'): continue
    if e['t'] - last_t < E16 * 0.9: continue
    q = round(e['t'] / E16) * E16
    add(Mr, bell(RISE[idx % len(RISE)] + 12, 0.55, d=1.2), q, 0.55, pan=e.get('pan', 0) * 0.6)
    idx += 1; last_t = e['t']
for t0, n in ((b(6, 1), 6), (b(9, 1), 6), (b(11, 1.5), 5)):
    for i in range(n): add(Mr, bell(RISE[(n - 1 - i) % len(RISE)] + 12, 0.45, d=1.0), t0 + i * E8, 0.45, pan=-0.2)
# the crack: a dissonant cluster
for m in (75, 76, 82): add(Mr, bell(m, 0.5, d=1.6), b(9, 1), 0.6)

# ---- race (bars 14-22): driven; cut density rises; a riser from bar 21; out at bar 23
groove(14, 16, CHORDS_MIN, level=1.0, drive=0.4)
groove(16, 19, CHORDS_MIN, level=1.05, drive=0.75)
groove(19, 23, CHORDS_MIN, level=1.1, drive=1.0)
for bar in range(19, 23):            # snare build: 8ths then 16ths
    step = E8 if bar < 21 else E16
    k = 0
    while k * step < BAR - 1e-6:
        add(M, clap(0.35), b(bar) + k * step, 0.18 + 0.32 * (bar - 19) / 3, pan=0.1)
        k += 1
for i, f0 in enumerate([180, 150, 120, 95]): add(M, tom(f0, 0.8), b(22, 3) + i * E16, 0.7)
add(M, riser(b(23) - b(21), 0.6, 250, 9000), b(21), 1.0)
for i, e in enumerate([x for x in EV if x['type'] == 'cut' and b(19) <= x['t'] < b(23)]):   # every montage cut hits
    add(M, kick(0.5, d=0.2), e['t'], 0.25)

# ---- river (bars 24-27): a low drone, tuned drips (D hijaz), a swell into 27:3; then silence
HIJ = [62, 63, 66, 67, 69, 70, 72, 74]
add(M, drone(38, b(27, 3) - b(24) + 0.2, 0.3) * np.minimum(1, t_(b(27, 3) - b(24) + 0.2) / 1.5), b(24), 1.0)
for k, (bar, bt) in enumerate([(24, 1.5), (24, 3), (25, 0.5), (25, 2.5), (26, 0), (26, 1.5), (26, 3), (27, 0.5), (27, 1.5)]):
    add(Mr, bell(HIJ[(k * 3) % len(HIJ)] + 12, 0.4, d=1.6), b(bar, bt), 0.5, pan=np.sin(k * 2.1) * 0.6)
sw = pad([50, 57, 62, 66], b(27, 3) - b(26), 0.5, a=b(27, 3) - b(26) - 0.1, r=0.05, cut=1600)
add(M, sw, b(26), 0.9)

# ---- prayer (bars 28-36): impact on the takbir, half time, the call tone, a pad; signs going off fall; drop out before sujud
add(M, impact(1.0), b(28), 1.0)
add(Mr, pad([50, 57, 62, 66, 69], 1.2, 0.6, a=0.01, r=2.5, cut=5000), b(28), 0.9)
add(M, pad([50, 57, 62, 66], b(32, 1) - b(28), 0.32, a=1.5, r=0.6, cut=1400), b(28), 1.0)
add(M, pad([50, 57, 62, 63], b(37) - b(32, 2) + 0.5, 0.28, a=2.0, r=2.5, cut=1100), b(32, 2), 1.0)
for bar in range(28, 32):
    add(M, kick(0.5), b(bar), 0.45); add(M, kick(0.35), b(bar, 2.5), 0.3)
    add(M, shaker(0.4), b(bar, 1), 0.15, pan=0.3); add(M, shaker(0.4), b(bar, 3), 0.15, pan=-0.3)
for bar in range(28, 37):
    add(M, bass(38, BAR * 0.9, 0.3), b(bar), 0.5)
CALL1 = [(b(28, 1), b(29, 1), 69), (b(29, 1), b(29, 2.5), 70), (b(29, 2.5), b(30, 1), 69), (b(30, 1), b(30, 3), 67), (b(30, 3), b(31, 2), 66), (b(31, 2), b(32, 1), 67)]
CALL2 = [(b(33), b(34), 62), (b(34), b(34, 2), 63), (b(34, 2), b(35, 2), 66), (b(35, 2), b(36), 67), (b(36), b(36, 2), 69), (b(36, 2), b(37, 2), 74)]
add(Mr, call(CALL1, 0.42), b(28, 1), 1.0, pan=-0.05)
add(Mr, call(CALL2, 0.36), b(33), 1.0, pan=0.05)
OFFS = [e for e in EV if e['type'] == 'off' and b(29) - 0.1 <= e['t'] < b(32, 2) and e.get('seen')]
for i, e in enumerate(OFFS): add(Mr, bell([79, 77, 76, 74, 72, 70, 69, 67][i % 8], 0.4, d=1.2), e['t'], 0.4, pan=e.get('pan', 0) * 0.5)
add(Mr, bell(74, 0.45, d=2.4), b(36), 0.5, pan=0.75)       # salam right
add(Mr, bell(69, 0.45, d=2.8), b(36, 2), 0.5, pan=-0.75)   # salam left

# ---- dawn (bars 37-43): the hook's heartbeat, softly; at 38:2 the groove returns in D major; FAJR = the top of the line; the title D-F#-A-D
add(M, drone(38, b(38, 2) - b(37) + 0.5, 0.22) * np.minimum(1, t_(b(38, 2) - b(37) + 0.5) / 1.0), b(37), 1.0)
for k in range(2): add(M, heart(0.55), b(37) + 0.12 + k * 2 * BEAT, 0.6)
groove(38, 44, CHORDS_MAJ, level=0.6, hats=False, snare=False, soft=True)
add(Mr, bell(86, 0.6, d=2.5), b(39), 0.6, pan=0.2)
for i, m in enumerate([74, 78, 81, 86]): add(Mr, bell(m, 0.55, d=3.0), b(41, i), 0.6, pan=-0.3 + 0.2 * i)
add(M, pad([50, 57, 61, 64, 66], b(44) - b(42), 0.32, a=1.0, r=1.5, cut=2500), b(42), 1.0)

# ---------------------------------------------------------------- render: reverb sends, gentle bus glue, silences
wet = reverb(Mr, dur=3.2, wet=0.55, tone=5500, seed=8)
mix = M + wet + reverb(M, dur=1.2, wet=0.12, tone=7000, seed=5)
mix = hp(mix, 35, 2) if mix.ndim == 1 else np.array([hp(c, 35, 2) for c in mix])
# hard silences: the slam (2:2), the stop (bar 23), before the strike (27:3), before sujud (32:1-32:2): music out
def gate(a, z, fade=0.02):
    i, j = n_(a), n_(z); f = n_(fade)
    g = np.ones(mix.shape[1]); g[i:j] = 0
    g[max(0, i - f):i] = np.linspace(1, 0, min(f, i))
    g[j:j + f] = np.linspace(0, 1, len(g[j:j + f]))
    return g
for a, z in [(b(2, 2), b(2, 3) - 0.01), (b(23), b(24) - 0.05), (b(27, 3), b(28) - 0.002), (b(32, 1), b(32, 2) - 0.002)]:
    mix *= gate(a, z)[None, :]
mix = mix[:, :n_(DUR)]
os.makedirs(os.path.join(ROOT, 'stems'), exist_ok=True)
pk = np.abs(mix).max(); mix = mix / pk * 0.8
sf.write(os.path.join(ROOT, 'stems', '_music_raw.wav'), mix.T.astype(np.float32), SR, subtype='FLOAT')
print('music', mix.shape[1] / SR, 's')
