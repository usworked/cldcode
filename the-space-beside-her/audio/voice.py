"""Wordless voice synthesis for the vocal stem: a glottal pulse source through formant resonators,
with aspiration noise, jitter, shimmer and vibrato. No words are spoken or sung: breaths, a hummed
lullaby, coughs, gasps, sighs, sobs, and the distant call from the minaret sung on an open vowel."""
import numpy as np
from scipy.signal import lfilter, butter, sosfilt

SR = 48000
_R = np.random.default_rng(11)


def _rng(seed): return np.random.default_rng(seed)


def bp(x, lo, hi, o=2): return sosfilt(butter(o, [lo, hi], 'band', fs=SR, output='sos'), x)
def lp(x, f, o=2): return sosfilt(butter(o, f, 'low', fs=SR, output='sos'), x)
def hp(x, f, o=2): return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), x)


def resonator(x, F, B, g=1.0):
    r = np.exp(-np.pi * B / SR); c = 2 * r * np.cos(2 * np.pi * F / SR)
    y = lfilter([1 - r], [1, -c, r * r], x)
    return y * g


# vowel formants (F, bandwidth, gain)
V = {
    'aa_m': [(730, 90, 1), (1090, 110, .55), (2440, 170, .25), (3400, 260, .1)],
    'oo_m': [(500, 90, 1), (850, 110, .5), (2400, 170, .18), (3300, 260, .08)],
    'aa_f': [(850, 100, 1), (1220, 120, .5), (2810, 180, .22), (3800, 260, .08)],
    'mm_f': [(260, 70, 1.2), (1100, 220, .12), (2500, 260, .05)],
    'mm_c': [(320, 80, 1.2), (1300, 240, .12), (2900, 280, .05)],
    'aa_c': [(1000, 120, 1), (1600, 140, .5), (3300, 200, .2), (4300, 300, .08)],
    'uh_c': [(760, 110, 1), (1350, 140, .45), (3000, 220, .18)],
    'hh': [(900, 300, 1), (1700, 400, .6), (2800, 500, .4)],
}


def glottal(f0, jitter=.008, shimmer=.06, seed=0, oq=.55):
    """f0: array of Hz per sample → glottal flow derivative (pitch-synchronous)."""
    R = _rng(seed)
    n = len(f0)
    jit = 1 + jitter * np.repeat(R.standard_normal(n // 240 + 2), 240)[:n]
    ph = np.cumsum(f0 * jit / SR)
    p = ph % 1.0
    Tp, Tn = oq * .72, oq * .28
    g = np.where(p < Tp, .5 * (1 - np.cos(np.pi * p / Tp)), np.where(p < Tp + Tn, np.cos(np.pi * (p - Tp) / (2 * Tn)), 0.0))
    d = np.diff(g, prepend=g[0])
    cyc = np.floor(ph).astype(int)
    amp = 1 + shimmer * R.standard_normal(cyc.max() + 2)[cyc]
    return d * amp, p


def voiced(f0, vowel, breath=.12, seed=0, jitter=.008, shimmer=.06, oq=.55, tilt=6000):
    src, p = glottal(f0, jitter, shimmer, seed, oq)
    src = lp(src, tilt, 1)
    R = _rng(seed + 1)
    asp = hp(R.standard_normal(len(f0)), 400) * (.4 + .6 * (p < .5))   # aspiration, pitch-synchronous
    x = src * 40 + asp * breath
    fm = V[vowel] if isinstance(vowel, str) else vowel
    y = sum(resonator(x, F, B, g) for F, B, g in fm)
    return y


def noise_through(vowel, d, seed=0):
    R = _rng(seed); x = R.standard_normal(int(d * SR))
    fm = V[vowel] if isinstance(vowel, str) else vowel
    return sum(resonator(x, F, B, g) for F, B, g in fm)


def adsr(n, a=.02, r=.08, curve=1.0):
    t = np.arange(n) / SR; d = n / SR
    e = np.minimum(1, t / max(a, 1e-4)) * np.minimum(1, (d - t) / max(r, 1e-4))
    return np.clip(e, 0, 1) ** curve


def norm(x, p=1.0):
    m = np.abs(x).max(); return x * (p / m) if m > 0 else x


def contour(notes, glide=.06, vib=(5.2, 18), vib_delay=.25, seed=0):
    """notes: [(midi, dur)] → f0 array with glides and delayed vibrato (cents)."""
    segs = []
    for i, (m, d) in enumerate(notes):
        n = int(d * SR); hz = 440 * 2 ** ((m - 69) / 12)
        seg = np.full(n, hz)
        if i > 0:
            g = min(n, int(glide * SR)); prev = segs[-1][-1]
            seg[:g] = prev * (hz / prev) ** (np.linspace(0, 1, g) ** .7)
        t = np.arange(n) / SR
        vd = np.clip((t - vib_delay) / .3, 0, 1)
        seg = seg * 2 ** (vib[1] / 1200 * np.sin(2 * np.pi * vib[0] * t + i) * vd)
        segs.append(seg)
    return np.concatenate(segs)


# ——— the sounds ———
HIJAZ = [62, 63, 66, 67, 69, 70, 72, 74]   # D Eb F# G A Bb C D


def call(variant='fajr', d=5.5):
    """A distant call from the minaret: a wordless melisma on an open vowel, through a loudspeaker,
    echoed off the town. Different phrase shapes per prayer."""
    R = _rng(hash(variant) % 1000)
    D4, Eb4, Fs4, G4, A4, Bb4, A3 = 62, 63, 66, 67, 69, 70, 57
    shapes = {
        'fajr': [(A3, .5), (D4, 1.3), (Eb4, .12), (D4, .12), (Eb4, .14), (Fs4, 1.0), (G4, .16), (Fs4, .14), (Eb4, .16), (D4, 1.6)],
        'dhuhr': [(D4, .6), (Fs4, 1.1), (G4, .14), (A4, 1.2), (G4, .14), (Fs4, .14), (Eb4, .14), (D4, 1.4)],
        'asr': [(D4, .4), (Eb4, .15), (Fs4, 1.3), (G4, .12), (Fs4, .12), (G4, .12), (A4, 1.3), (G4, .2), (Fs4, 1.2)],
        'maghrib': [(A3, .4), (D4, .9), (Fs4, .9), (A4, 1.0), (Bb4, .14), (A4, .14), (G4, .14), (Fs4, 1.6)],
        'isha': [(D4, .5), (Fs4, .8), (G4, .15), (A4, 1.5), (Bb4, .15), (A4, .15), (G4, .15), (Fs4, .2), (Eb4, .2), (D4, 1.6)],
        'fajr2': [(A3, .5), (D4, 1.4), (Eb4, .12), (D4, .12), (Fs4, 1.2), (G4, .16), (Fs4, .16), (D4, 2.0)],
    }
    notes = shapes.get(variant, shapes['fajr'])
    tot = sum(x[1] for x in notes); k = d / tot
    notes = [(m - 2, dd * k) for m, dd in notes]   # a man's voice, a whole tone lower
    f0 = contour(notes, glide=.05, vib=(5.5, 25), seed=R.integers(99))
    n = len(f0)
    y = .7 * voiced(f0, 'aa_m', breath=.06, seed=3) + .3 * voiced(f0, 'oo_m', breath=.06, seed=4)
    y = norm(y) * adsr(n, .25, .9)
    # loudspeaker + distance
    y = bp(y, 300, 3800, 2); y = np.tanh(y * 2.2) / np.tanh(2.2); y = lp(y, 3000, 2)
    out = np.zeros(n + int(2.2 * SR))
    out[:n] += y
    for dl, g in [(.23, .38), (.51, .26), (.87, .16), (1.31, .09)]:
        s = int(dl * SR); out[s:s + n] += lp(y, 2200, 1) * g
    # diffuse tail
    tail = np.convolve(out, np.exp(-np.arange(int(1.6 * SR)) / (.45 * SR)) * _rng(5).standard_normal(int(1.6 * SR)) * .02, mode='full')[:len(out)]
    return norm(out * .8 + tail * .5) * .9


def hum(notes_midi, beat=.5, seed=2):
    """A mother humming (mouth closed): notes [(midi, beats)]."""
    f0 = contour([(m, b * beat) for m, b in notes_midi], glide=.08, vib=(4.8, 14), vib_delay=.18, seed=seed)
    y = voiced(f0, 'mm_f', breath=.05, seed=seed, oq=.6, tilt=1800)
    y = lp(y, 1400, 2)
    n = len(y); e = adsr(n, .12, .35)
    # tiny breath-gaps between phrases
    return norm(y) * e


def breath(kind='in', d=.45, who='boy', seed=0):
    R = _rng(seed); n = int(d * SR)
    x = R.standard_normal(n)
    lo, hi = (700, 3200) if kind == 'in' else (400, 2400)
    y = bp(x, lo, hi, 2) * .6 + noise_through('hh', d, seed + 1) * .02
    t = np.linspace(0, 1, n)
    e = np.sin(np.pi * t) ** (1.5 if kind == 'in' else .8)
    if kind == 'out': e *= np.exp(-t * 1.5)
    return norm(y * e) * (.8 if who == 'boy' else .7)


def pant(d=1.0, rate=.3, who='boy', seed=0):
    n = int(d * SR); out = np.zeros(n); t = 0; k = 0
    while t < d - .1:
        b = breath('in' if k % 2 == 0 else 'out', rate * (.8 if k % 2 == 0 else 1.0), who, seed + k)
        s = int(t * SR); e = min(n, s + len(b)); out[s:e] += b[:e - s] * (1 if k % 2 else .8)
        # a little voiced edge on the outbreaths
        if k % 2 == 1:
            f0 = np.full(len(b), 330.0 if who == 'boy' else 230.0) * np.linspace(1, .9, len(b))
            v = voiced(f0, 'hh', breath=.5, seed=seed + k, jitter=.03) * np.hanning(len(b))
            out[s:e] += norm(v)[:e - s] * .08
        t += rate * (1 if k % 2 == 0 else 1.1); k += 1
    return norm(out) * .9


def gasp(who='boy', seed=0):
    d = .38; n = int(d * SR); R = _rng(seed)
    x = R.standard_normal(n); t = np.linspace(0, 1, n)
    y = np.zeros(n)
    for i in range(0, n, 480):   # rising band
        c = 900 + 2400 * (i / n)
        seg = bp(x[i:i + 480], c * .6, c * 1.4, 1); y[i:i + 480] = seg
    e = np.minimum(1, t * 12) * np.exp(-t * 3)
    f0 = np.full(int(.09 * SR), 420.0 if who == 'boy' else 300.0)
    v = voiced(f0, 'aa_c' if who == 'boy' else 'aa_f', breath=.6, seed=seed) * np.hanning(len(f0))
    out = norm(y * e) * .8; out[:len(v)] += norm(v) * .25
    return norm(out) * .85


def cough(who='mom', seed=0, n_=2):
    out = []
    for k in range(n_):
        d = .16 if k == 0 else .12
        burst = noise_through('hh', d, seed + k) * np.exp(-np.linspace(0, 1, int(d * SR)) * 7) * np.minimum(1, np.linspace(0, 1, int(d * SR)) * 40)
        f0 = np.full(int(.09 * SR), 210.0 if who == 'mom' else 330.0) * np.linspace(1.1, .9, int(.09 * SR))
        v = voiced(f0, 'aa_f' if who == 'mom' else 'aa_c', breath=.5, seed=seed + 10 + k, jitter=.04) * np.hanning(len(f0))
        seg = np.concatenate([norm(burst), np.zeros(int(.01 * SR))]); seg[:len(v)] += norm(v) * .35
        out.append(seg * (1 if k == 0 else .7)); out.append(np.zeros(int(.13 * SR)))
    return norm(np.concatenate(out)) * .9


def grumble(seed=0):
    """The boy's closed-mouth protest: 'mm-mm'."""
    parts = []
    for k, (a, b, d) in enumerate([(340, 290, .2), (320, 250, .28)]):
        n = int(d * SR); f0 = np.geomspace(a, b, n)
        y = voiced(f0, 'mm_c', breath=.08, seed=seed + k, jitter=.02, oq=.5, tilt=2000)
        parts.append(norm(lp(y, 1500, 2)) * adsr(n, .03, .06)); parts.append(np.zeros(int(.07 * SR)))
    return norm(np.concatenate(parts)) * .85


def laugh(who='boy', seed=0):
    parts = []
    for k in range(3):
        d = .1 if who == 'boy' else .09; n = int(d * SR)
        f0 = np.full(n, (360 if who == 'boy' else 235) * (1 - k * .04)) * np.linspace(1.05, .95, n)
        y = voiced(f0, 'aa_c' if who == 'boy' else 'mm_f', breath=.35, seed=seed + k, oq=.5)
        parts.append(norm(y) * adsr(n, .01, .04)); parts.append(norm(breath('in', .06, who, seed + 9)) * .25)
    return norm(np.concatenate(parts)) * (.8 if who == 'boy' else .6)


def sigh(who='mom', seed=0):
    d = .85; n = int(d * SR)
    b = breath('out', d, who, seed)
    f0 = np.geomspace(215, 165, n)
    v = voiced(f0, 'aa_f', breath=.9, seed=seed + 2, jitter=.03, tilt=1500) * np.sin(np.linspace(0, np.pi, n)) ** 2
    return norm(b + norm(v) * .25) * .7


def yawn(seed=0):
    d = 1.1; n = int(d * SR); t = np.linspace(0, 1, n)
    f0 = 300 + 140 * np.sin(np.pi * t * .8) - 90 * t
    y = voiced(f0, 'aa_c', breath=.4, seed=seed, jitter=.02, tilt=2500)
    return norm(y) * np.sin(np.pi * t) ** 1.2 * .7


def effort(seed=0):
    d = .38; n = int(d * SR)
    f0 = np.full(n, 300.0) * (1 + .03 * np.sin(np.arange(n) / SR * 2 * np.pi * 9))
    y = voiced(f0, 'mm_c', breath=.2, seed=seed, jitter=.05, shimmer=.15, oq=.4)
    return norm(lp(y, 2000)) * adsr(n, .03, .1) * .8


def sob(seed=0, n_=4):
    parts = []
    R = _rng(seed)
    for k in range(n_):
        hb = breath('in', .13, 'boy', seed + k) * .7
        parts.append(norm(hb) * .6)
        d = .17 + R.random() * .08; n = int(d * SR)
        f0 = np.geomspace(430 - k * 12, 360 - k * 10, n) * (1 + .02 * np.sin(np.arange(n) / SR * 2 * np.pi * 7))
        v = voiced(f0, 'uh_c', breath=.45, seed=seed + 20 + k, jitter=.03, shimmer=.12)
        parts.append(norm(v) * adsr(n, .015, .06)); parts.append(np.zeros(int((.05 + R.random() * .06) * SR)))
    return norm(np.concatenate(parts)) * .85
