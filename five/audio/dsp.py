"""FIVE · small DSP kit for the score, the ambience and the foley (numpy / scipy). 48 kHz, float32, mono unless noted."""
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve

SR = 48000
RNG = np.random.default_rng(1105)


def n_(d): return max(1, int(round(d * SR)))
def t_(d): return np.arange(n_(d)) / SR
def mtof(m): return 440.0 * 2 ** ((m - 69) / 12)
def noise(d, rng=RNG): return rng.standard_normal(n_(d))
def lp(x, f, o=2): return sosfilt(butter(o, min(f, SR * 0.45), 'low', fs=SR, output='sos'), x)
def hp(x, f, o=2): return sosfilt(butter(o, max(f, 10), 'high', fs=SR, output='sos'), x)
def bp(x, lo, hi, o=2): return sosfilt(butter(o, [max(lo, 10), min(hi, SR * 0.45)], 'band', fs=SR, output='sos'), x)
def norm(x, p=1.0):
    m = np.abs(x).max()
    return x * (p / m) if m > 0 else x
def db(x): return 10 ** (x / 20)


def env(d, a=0.005, dec=0.1, s=0.6, r=0.2, hold=None):
    """ADSR over a note of length d (release added after d)"""
    N = n_(d + r); e = np.zeros(N); tt = np.arange(N) / SR
    na = max(1, n_(a)); e[:na] = np.linspace(0, 1, na)
    m = (tt >= a) & (tt < d)
    e[m] = s + (1 - s) * np.exp(-(tt[m] - a) / max(dec, 1e-4))
    lvl = s + (1 - s) * np.exp(-(d - a) / max(dec, 1e-4)) if d > a else 1.0
    m2 = tt >= d
    e[m2] = lvl * np.exp(-(tt[m2] - d) / max(r / 4, 1e-4))
    return e


def edec(d, tau): return np.exp(-t_(d) / tau)


def saw(f, d, phase=None):
    """band-limited-ish saw by additive partials up to 12 kHz (f may be an array: glides)"""
    tt = t_(d)
    if np.isscalar(f): ph = 2 * np.pi * f * tt
    else: ph = 2 * np.pi * np.cumsum(f) / SR
    if phase is not None: ph = ph + phase
    f0 = f if np.isscalar(f) else float(np.max(f))
    K = max(1, int(12000 / max(f0, 20)))
    K = min(K, 60)
    out = np.zeros_like(tt)
    for k in range(1, K + 1): out += np.sin(k * ph) / k
    return out * (2 / np.pi)


def sine(f, d, phase=0.0):
    tt = t_(d)
    if np.isscalar(f): return np.sin(2 * np.pi * f * tt + phase)
    return np.sin(2 * np.pi * np.cumsum(f) / SR + phase)


def add(buf, x, at, gain=1.0, pan=0.0):
    """mix mono x into a stereo buffer (2, N) at time `at` with equal-power pan"""
    i = int(round(at * SR))
    if i >= buf.shape[1] or len(x) == 0: return
    if i < 0: x = x[-i:]; i = 0
    j = min(buf.shape[1], i + len(x)); x = x[:j - i]
    a = (pan + 1) * np.pi / 4
    buf[0, i:j] += x * gain * np.cos(a)
    buf[1, i:j] += x * gain * np.sin(a)


def add2(buf, x2, at, gain=1.0):
    i = int(round(at * SR))
    if i >= buf.shape[1]: return
    if i < 0: x2 = x2[:, -i:]; i = 0
    j = min(buf.shape[1], i + x2.shape[1]); buf[:, i:j] += x2[:, :j - i] * gain


def ir(dur=2.2, tone=6000, pre=0.012, seed=3):
    """a synthetic stereo room: decorrelated decaying noise"""
    rng = np.random.default_rng(seed)
    out = []
    for c in range(2):
        nz = rng.standard_normal(n_(dur)) * np.exp(-t_(dur) / (dur / 6.9))
        nz = lp(nz, tone, 1)
        nz[:n_(pre)] = 0
        out.append(nz / np.sqrt(np.sum(nz ** 2)))
    return np.array(out)


def reverb(x2, dur=2.2, wet=0.25, tone=6000, seed=3):
    """x2 stereo (2, N) -> same length, wet/dry"""
    h = ir(dur, tone, seed=seed)
    y = np.array([fftconvolve(x2[c], h[c])[:x2.shape[1]] for c in range(2)])
    return x2 * (1 - wet) + y * wet * 3.0


def compress(x, thr_db=-18, ratio=3.5, att=0.004, rel=0.12, knee=4):
    """simple feed-forward compressor on a mono or stereo signal (linked)"""
    mono = np.abs(x) if x.ndim == 1 else np.max(np.abs(x), axis=0)
    a_a, a_r = np.exp(-1 / (att * SR)), np.exp(-1 / (rel * SR))
    lev = np.zeros_like(mono); e = 0.0
    from scipy.signal import lfilter
    # envelope follower (two-stage approximation: peak hold then smooth)
    pk = np.maximum.accumulate(mono[::-1])[::-1] if False else mono
    lev = lfilter([1 - a_r], [1, -a_r], pk)
    lev = np.maximum(lev, lfilter([1 - a_a], [1, -a_a], pk))
    ldb = 20 * np.log10(lev + 1e-9)
    over = ldb - thr_db
    gr = np.where(over <= -knee / 2, 0, np.where(over >= knee / 2, over * (1 - 1 / ratio), (1 - 1 / ratio) * (over + knee / 2) ** 2 / (2 * knee)))
    g = 10 ** (-gr / 20)
    return x * g


def follow(x2, att=0.01, rel=0.25):
    """smoothed amplitude envelope of a stereo/mono signal"""
    from scipy.signal import lfilter
    m = np.abs(x2) if x2.ndim == 1 else np.max(np.abs(x2), axis=0)
    a_r = np.exp(-1 / (rel * SR))
    e = lfilter([1 - a_r], [1, -a_r], m)
    a_a = np.exp(-1 / (att * SR))
    return np.maximum(e, lfilter([1 - a_a], [1, -a_a], m) * 0.0 + e)


# ---------------------------------------------------------------- loudness (ITU-R BS.1770-4) and a true-peak limiter
def _kweight(x):
    from scipy.signal import lfilter
    # pre-filter (high shelf) and RLB high-pass, coefficients for 48 kHz
    b1 = [1.53512485958697, -2.69169618940638, 1.19839281085285]; a1 = [1.0, -1.69065929318241, 0.73248077421585]
    b2 = [1.0, -2.0, 1.0]; a2 = [1.0, -1.99004745483398, 0.99007225036621]
    return lfilter(b2, a2, lfilter(b1, a1, x))


def lufs(x2):
    y = np.array([_kweight(c) for c in x2])
    blk, hop = int(0.4 * SR), int(0.1 * SR)
    ms = []
    for i in range(0, y.shape[1] - blk + 1, hop):
        ms.append(np.sum(np.mean(y[:, i:i + blk] ** 2, axis=1)))
    ms = np.array(ms)
    L = -0.691 + 10 * np.log10(ms + 1e-12)
    g = ms[L > -70]
    if not len(g): return -70.0
    Lr = -0.691 + 10 * np.log10(np.mean(g)) - 10
    g2 = ms[(L > -70) & (L > Lr)]
    return float(-0.691 + 10 * np.log10(np.mean(g2)))


def true_peak_db(x2, os=4):
    from scipy.signal import resample_poly
    return float(20 * np.log10(np.max(np.abs(resample_poly(x2, os, 1, axis=1))) + 1e-12))


def limiter(x2, ceil_db=-1.2, look=0.003, rel=0.08, os=4):
    """look-ahead brickwall limiter driven by the 4x oversampled peak (true-peak safe after one check)"""
    from scipy.signal import resample_poly, lfilter
    ceil = db(ceil_db)
    up = resample_poly(x2, os, 1, axis=1)
    pk = np.max(np.abs(up), axis=0).reshape(-1, os).max(axis=1)[:x2.shape[1]]
    need = np.minimum(1.0, ceil / np.maximum(pk, 1e-9))
    L = n_(look)
    # look-ahead: minimum over the window ahead, then smooth release
    from scipy.ndimage import minimum_filter1d
    g = minimum_filter1d(need, size=2 * L + 1, origin=0)
    a = np.exp(-1 / (rel * SR))
    out = np.empty_like(g); cur = 1.0
    for i in range(len(g)):
        cur = g[i] if g[i] < cur else cur * a + g[i] * (1 - a)
        out[i] = cur
    gd = np.r_[out[L:], np.ones(L)]
    return x2 * gd[None, :]
