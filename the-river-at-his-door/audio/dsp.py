"""DSP helpers for The River at His Door: synthesised instruments (pad, Rhodes-like FM piano, music box, soft bass), the call,
foley voices, BS.1770 loudness and a true-peak limiter. Everything deterministic (seeded) and at 48 kHz."""
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
import soxr

SR = 48000
RNG = np.random.default_rng(1405)


def T(d): return np.arange(int(round(d * SR))) / SR
def noise(d, rng=RNG): return rng.standard_normal(int(round(d * SR)))
def lp(x, f, o=2): return sosfilt(butter(o, min(f, SR / 2 - 100), 'low', fs=SR, output='sos'), x, axis=0)
def hp(x, f, o=2): return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), x, axis=0)
def bp(x, lo, hi, o=2): return sosfilt(butter(o, [lo, min(hi, SR / 2 - 100)], 'band', fs=SR, output='sos'), x, axis=0)
def db(x): return 10 ** (x / 20)
def mtof(m): return 440.0 * 2 ** ((m - 69) / 12)
NOTE = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
def midi(n):
    """'D4', 'Eb4', 'F#3', 'E~4' (quarter-flat: E half-flat for maqam Bayati) → midi number (fractional allowed)"""
    if isinstance(n, (int, float)): return float(n)
    s = NOTE[n[0]]; i = 1; q = 0.0
    while n[i] in '#b~': s += {'#': 1, 'b': -1}.get(n[i], 0); q += -0.5 if n[i] == '~' else 0; i += 1
    return 12 * (int(n[i:]) + 1) + s + q


def env(d, a=0.01, r=0.1, sus=1.0):
    n = int(round(d * SR)); e = np.full(n, sus, dtype=float)
    na, nr = min(n, int(a * SR)), min(n, int(r * SR))
    if na > 0: e[:na] = np.linspace(0, sus, na)
    if nr > 0: e[n - nr:] *= np.linspace(1, 0, nr)
    return e


def add(buf, x, at, gain=1.0, pan=0.0):
    """mono or stereo x into stereo buf at time `at` (s) with equal-power pan"""
    i = int(round(at * SR))
    if i >= len(buf) or len(x) == 0: return
    if i < 0: x = x[-i:]; i = 0
    n = min(len(x), len(buf) - i)
    if x.ndim == 1:
        a = (pan + 1) * np.pi / 4
        buf[i:i + n, 0] += x[:n] * gain * np.cos(a); buf[i:i + n, 1] += x[:n] * gain * np.sin(a)
    else:
        buf[i:i + n] += x[:n] * gain


# ---------------- reverb (decorrelated exponential noise IR) ----------------
_IR = {}
def reverb(x, size=0.5, mix=0.2, damp=4000, pre=0.012):
    key = (round(size, 2), damp)
    if key not in _IR:
        rt = 0.4 + 3.0 * size; n = int(rt * SR); r = np.random.default_rng(7)
        t = np.arange(n) / SR; e = np.exp(-6.9 * t / rt)
        ir = np.stack([lp(r.standard_normal(n), damp) * e, lp(r.standard_normal(n), damp) * e], 1)
        ir[:int(pre * SR)] = 0; ir /= np.sqrt((ir ** 2).sum(0, keepdims=True))
        _IR[key] = ir
    ir = _IR[key]
    if x.ndim == 1: x = np.stack([x, x], 1)
    wet = np.stack([fftconvolve(x[:, 0], ir[:, 0])[:len(x)], fftconvolve(x[:, 1], ir[:, 1])[:len(x)]], 1)
    return x * (1 - mix) + wet * mix * 1.4


def compress(x, thr_db=-20, ratio=3.0, att=0.005, rel=0.12, makeup_db=0.0, hop=48):
    """feed-forward compressor on a block peak envelope (1 ms blocks), gain interpolated per sample"""
    mono = np.abs(x).max(1) if x.ndim == 2 else np.abs(x)
    nb = int(np.ceil(len(mono) / hop)); pad_ = np.zeros(nb * hop); pad_[:len(mono)] = mono
    blk = pad_.reshape(nb, hop).max(1)
    a, r = np.exp(-hop / (att * SR)), np.exp(-hop / (rel * SR)); e = 0.0; env_ = np.empty(nb)
    for i, v in enumerate(blk): e = a * e + (1 - a) * v if v > e else r * e + (1 - r) * v; env_[i] = e
    lvl = 20 * np.log10(np.maximum(env_, 1e-6))
    g = db(np.minimum(0, (thr_db - lvl) * (1 - 1 / ratio)) + makeup_db)
    g = np.interp(np.arange(len(mono)), np.arange(nb) * hop + hop / 2, g)
    return x * (g[:, None] if x.ndim == 2 else g)


def envelope_follow(x, att=0.08, rel=0.4, hop=240):
    """fast block envelope (for ducking) → per-sample gain-friendly envelope"""
    m = np.abs(x).max(1) if x.ndim == 2 else np.abs(x)
    nb = int(np.ceil(len(m) / hop)); blk = np.array([m[i * hop:(i + 1) * hop].max() if i * hop < len(m) else 0 for i in range(nb)])
    a, r = np.exp(-hop / (att * SR)), np.exp(-hop / (rel * SR)); out = np.empty(nb); e = 0.0
    for i, v in enumerate(blk): e = a * e + (1 - a) * v if v > e else r * e + (1 - r) * v; out[i] = e
    return np.repeat(out, hop)[:len(m)]


# ---------------- instruments ----------------
def pad(freqs, d, a=1.2, r=1.5, bright=1400, det=0.006, seed=0):
    """warm pad: detuned saws per note, low-passed, stereo spread"""
    rng = np.random.default_rng(seed); t = T(d); L = np.zeros(len(t)); Rr = np.zeros(len(t))
    for f in freqs:
        for k, dd in enumerate([-det, 0, det]):
            ph = rng.random(); s = 2 * ((t * f * (1 + dd) + ph) % 1) - 1
            pan = (k - 1) * 0.6
            L += s * (1 - pan) * 0.5; Rr += s * (1 + pan) * 0.5
    x = np.stack([lp(L, bright, 3), lp(Rr, bright, 3)], 1) / (len(freqs) * 3)
    return x * env(d, a, r)[:, None]


def rhodes(f, d, vel=0.7, seed=0):
    t = T(d + 1.2); I = 1.6 * vel * np.exp(-t / 0.35) + 0.25
    car = np.sin(2 * np.pi * f * t + I * np.sin(2 * np.pi * f * t))
    tine = 0.25 * vel * np.sin(2 * np.pi * f * 7.02 * t) * np.exp(-t / 0.05)
    x = (car + tine) * np.exp(-t / (1.6 + 220 / f)) * (1 + 0.06 * np.sin(2 * np.pi * 4.6 * t))
    e = np.ones(len(t)); nd = int(d * SR); e[nd:] = np.exp(-(t[nd:] - d) / 0.18)
    a = int(0.004 * SR); e[:a] *= np.linspace(0, 1, a)
    return (x * e * vel * 0.5).astype(np.float32)


def musicbox(f, vel=0.6):
    d = 2.2; t = T(d)
    x = (np.sin(2 * np.pi * f * t) * np.exp(-t / 1.1) + 0.35 * np.sin(2 * np.pi * f * 6.27 * t) * np.exp(-t / 0.25)
         + 0.12 * np.sin(2 * np.pi * f * 17.55 * t) * np.exp(-t / 0.06) + 0.08 * np.sin(2 * np.pi * f * 1.003 * t) * np.exp(-t / 1.3))
    click = hp(noise(0.004), 3000) * 0.15; x[:len(click)] += click
    a = int(0.002 * SR); x[:a] *= np.linspace(0, 1, a)
    return (x * vel * 0.45).astype(np.float32)


def bass(f, d, vel=0.7):
    t = T(d + 0.25)
    x = np.sin(2 * np.pi * f * t) + 0.32 * np.sin(4 * np.pi * f * t) + 0.16 * np.sin(6 * np.pi * f * t)
    e = np.minimum(1, t / 0.012) * np.exp(-t / 1.4); nd = int(d * SR); e[nd:] *= np.exp(-(t[nd:] - d) / 0.06)
    return lp(x * e * vel * 0.5, 900).astype(np.float32)


def riser(d, f0=200, f1=2400):
    t = T(d); f = f0 * (f1 / f0) ** (t / d); ph = 2 * np.pi * np.cumsum(f) / SR
    x = 0.4 * np.sin(ph) * (t / d) ** 2 + bp(noise(d), 800, 7000) * 0.25 * (t / d) ** 3
    return x


# ---------------- the call (five times, always the same) ----------------
def the_call():
    """an airy sung swell that rises a fourth (A3 → D4), vowel-shaped partials, breath, a long tail. Not an imitation of
    the adhan: a sign for it, the same every time"""
    d = 3.4; t = T(d)
    f = np.where(t < 0.9, 220 * (293.66 / 220) ** (0.5 - 0.5 * np.cos(np.pi * np.minimum(t / 0.9, 1))), 293.66)
    f = f * (1 + 0.006 * np.sin(2 * np.pi * 5.2 * t) * np.minimum(1, np.maximum(0, (t - 1.0) / 0.6)))
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = sum(a * np.sin(k * ph) for k, a in [(1, 1.0), (2, 0.55), (3, 0.42), (4, 0.3), (5, 0.18), (6, 0.12), (7, 0.07), (8, 0.05)])
    x = bp(x, 500, 1500) * 1.2 + lp(x, 500) * 0.5                      # vowel-ish
    br = bp(noise(d, np.random.default_rng(3)), 700, 3200) * 0.08
    e = np.minimum(1, t / 0.55) ** 1.5 * np.where(t > d - 1.3, np.cos(np.pi / 2 * (t - (d - 1.3)) / 1.3), 1)
    y = (x + br) * e
    oct_ = 0.18 * np.sin(2 * ph) * e                                     # a faint octave above, the town answering
    return reverb(y + oct_, size=0.85, mix=0.45, damp=5000) * 0.55


# ---------------- loudness (ITU-R BS.1770-4) and true-peak limiter ----------------
def _kweight(x):
    from scipy.signal import lfilter
    b1, a1 = [1.53512485958697, -2.69169618940638, 1.19839281085285], [1.0, -1.69065929318241, 0.73248077421585]
    b2, a2 = [1.0, -2.0, 1.0], [1.0, -1.99004745483398, 0.99007225036621]
    return lfilter(b2, a2, lfilter(b1, a1, x, axis=0), axis=0)


def lufs(x):
    if x.ndim == 1: x = x[:, None]
    y = _kweight(x); blk, hop = int(0.4 * SR), int(0.1 * SR)
    ms = np.array([(y[i:i + blk] ** 2).mean(0).sum() for i in range(0, max(1, len(y) - blk), hop)])
    l = -0.691 + 10 * np.log10(np.maximum(ms, 1e-12))
    g = ms[l > -70]
    if len(g) == 0: return -70.0
    rel = -0.691 + 10 * np.log10(g.mean()) - 10
    g2 = ms[(l > -70) & (l > rel)]
    return -0.691 + 10 * np.log10(g2.mean())


def true_peak(x):
    up = soxr.resample(x, SR, SR * 4, quality='HQ')
    return 20 * np.log10(np.abs(up).max() + 1e-12)


def limit_tp(x, ceil_db=-1.2, look=0.003, rel=0.08, hop=16):
    """4x oversampled look-ahead peak limiter: the gain is computed from the oversampled peak envelope in 1/3 ms blocks,
    held over the look-ahead window, released smoothly, and applied at 48 kHz"""
    from scipy.ndimage import minimum_filter1d
    up = soxr.resample(x, SR, SR * 4, quality='HQ')
    pk = np.abs(up).max(1)
    n = len(x); nb = int(np.ceil(n / hop))
    pk4 = np.zeros(nb * hop * 4); pk4[:len(pk)] = pk[:nb * hop * 4]
    blk = pk4.reshape(nb, hop * 4).max(1)
    need = np.minimum(1, db(ceil_db) / np.maximum(blk, 1e-9))
    la = int(np.ceil(look * SR / hop))
    need = minimum_filter1d(need, size=2 * la + 1, mode='nearest')
    r = np.exp(-hop / (rel * SR)); out = np.empty(nb); e = 1.0
    for i, v in enumerate(need): e = v if v < e else r * e + (1 - r) * v; out[i] = e
    out = np.minimum(out, need)
    g = np.interp(np.arange(n), np.arange(nb) * hop + hop / 2, out)
    g = np.minimum(g, np.repeat(need, hop)[:n])
    return x * g[:, None]


def master(x, target=-14.0, ceil=-1.2):
    g = target - lufs(x); y = x * db(g)
    for _ in range(10):
        y = limit_tp(y, ceil)
        l = lufs(y)
        if abs(l - target) < 0.1: break
        y = y * db(target - l)
    y = limit_tp(y, ceil)
    return y, lufs(y), true_peak(y)
