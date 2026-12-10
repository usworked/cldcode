"""Non-verbal human sounds for ONE MINUTE, synthesized (no words, no samples).
Additive voice: harmonics of a jittered f0 contour weighted by a formant envelope, plus breath noise through the same formants.
Every function returns mono float32 at SR (48 kHz)."""
import numpy as np
from scipy.signal import butter, sosfilt

SR = 48000
_rng = np.random.default_rng(11)

VOWEL = {   # (formant Hz, bandwidth Hz, gain) — rough female/child values
    'mm': [(260, 70, 1.0), (1100, 300, .06), (2300, 300, .04)],                 # closed-mouth hum (nasal)
    'nn': [(300, 90, 1.0), (1300, 250, .1), (2600, 300, .06)],
    'ah': [(800, 110, 1.0), (1250, 130, .6), (2700, 200, .25), (3600, 300, .1)],
    'uh': [(620, 100, 1.0), (1150, 120, .45), (2600, 220, .18)],
    'ih': [(420, 90, 1.0), (2100, 160, .35), (2900, 220, .2)],
    'oh': [(520, 90, 1.0), (900, 110, .5), (2600, 250, .12)],
    'hh': [(900, 600, 1.0), (1700, 800, .7), (3000, 1200, .5)],                  # breath
}


def t_(d): return np.arange(int(round(d * SR))) / SR
def norm(x, p=1.0): m = np.abs(x).max(); return x * (p / m) if m > 0 else x
def bp(x, lo, hi, o=2): return sosfilt(butter(o, [lo, hi], 'band', fs=SR, output='sos'), x)
def lp(x, f, o=2): return sosfilt(butter(o, f, 'low', fs=SR, output='sos'), x)
def hp(x, f, o=2): return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), x)


def env_curve(points, d):
    """piecewise-linear envelope from [(t, value), ...]"""
    tt = t_(d); xs, ys = zip(*points); return np.interp(tt, xs, ys)


def formant_gain(f, vowel):
    g = np.zeros_like(f, dtype=float)
    for F, B, a in VOWEL[vowel]:
        g += a / np.sqrt(1 + ((f - F) / (B / 2)) ** 2)
    return g


def voiced(f0, amp, vowel='mm', tilt=1.0, jitter=.006, shimmer=.06, vib=(5.2, .012, .25), vowel2=None, morph=None):
    """f0, amp: arrays (per sample). Returns a voiced tone with a (possibly morphing) formant envelope."""
    n = len(f0); tt = np.arange(n) / SR
    j = 1 + jitter * lp(_rng.standard_normal(n), 30) * 6
    vr, vd, vs = vib; v = 1 + vd * np.sin(2 * np.pi * vr * tt) * np.clip((tt - vs) / .3, 0, 1)
    f = f0 * j * v
    ph = 2 * np.pi * np.cumsum(f) / SR
    out = np.zeros(n)
    kmax = int(min(40, 9000 / max(80, f0.min())))
    # formant weights evaluated on a coarse grid (per 10 ms) to keep it fast
    step = 480; idx = np.arange(0, n, step)
    for k in range(1, kmax + 1):
        fk = f[idx] * k
        g = formant_gain(fk, vowel)
        if vowel2 is not None and morph is not None:
            m = morph[idx]; g = g * (1 - m) + formant_gain(fk, vowel2) * m
        g = g / k ** (.55 * tilt)
        g = np.interp(np.arange(n), idx, g) * (fk.max() < 11000)
        out += g * np.sin(k * ph)
    sh = 1 + shimmer * lp(_rng.standard_normal(n), 40) * 5
    return out * amp * sh


def breath(d, amp_pts, vowel='hh', bright=1.0):
    n = noise = _rng.standard_normal(int(round(d * SR)))
    out = np.zeros_like(noise)
    for F, B, a in VOWEL[vowel]:
        lo, hi = max(60, F - B * bright), min(16000, F + B * bright)
        out += a * bp(noise, lo, hi)
    return out * env_curve(amp_pts, d)


def melody_f0(notes, d, glide=.06):
    """notes: [(t, midi), ...] → f0 contour with short glides"""
    tt = t_(d); m = np.zeros_like(tt)
    for i, (t0, mi) in enumerate(notes):
        m[tt >= t0] = mi
    # smooth with a glide
    k = max(1, int(glide * SR)); m = np.convolve(np.pad(m, (k, k), 'edge'), np.ones(k) / k, 'same')[k:-k]
    return 440 * 2 ** ((m - 69) / 12)


def reverb(x, size=.35, mix=.18):
    """small room: decorrelated exponentially decaying noise IR"""
    L = int(SR * (.25 + size * 1.2)); tt = np.arange(L) / SR
    ir = _rng.standard_normal(L) * np.exp(-tt / (.08 + size * .45)); ir = lp(ir, 5000); ir[0] = 0; ir /= np.abs(ir).sum() ** .5 * 20
    from scipy.signal import fftconvolve
    wet = fftconvolve(x, ir)[:len(x)]
    return x * (1 - mix) + norm(wet, np.abs(x).max() or 1) * mix


# ── the sounds ──────────────────────────────────────────────────────────────
def hum(notes, d, base_amp=.9, child=False, breathy=.15, cut=None):
    """closed-mouth hum of a melody. notes = [(t, midi)]. cut: time at which the hum is choked off"""
    f0 = melody_f0(notes, d, .07)
    pts = [(0, 0), (.08, base_amp), (d - .25, base_amp * .9), (d, 0)]
    if cut is not None: pts = [(0, 0), (.08, base_amp), (cut - .02, base_amp), (cut + .03, 0), (d, 0)]
    a = env_curve(pts, d)
    # small phrasing swells per note
    for t0, _ in notes: a *= 1 + .18 * np.exp(-np.maximum(0, t_(d) - t0) / .12) * (t_(d) >= t0)
    v = voiced(f0, a, 'mm', tilt=1.2 if not child else 1.0, jitter=.008 if child else .005, vib=(5.4 if child else 5.0, .008 if child else .012, .25))
    b = breath(d, [(p[0], p[1] * breathy) for p in pts], 'nn', .8)
    return norm(lp(v + b * .5, 3800 if not child else 4600))


def sigh(v=1.0):
    d = 1.15
    inh = breath(d, [(0, 0), (.08, .25), (.32, .3), (.4, 0), (d, 0)], 'ih', 1.2)
    exh = breath(d, [(0, 0), (.42, 0), (.5, 1), (.85, .45), (d, 0)], 'hh', .9)
    f0 = np.interp(t_(d), [0, .45, 1.1], [240, 232, 180])
    vo = voiced(f0, env_curve([(0, 0), (.44, 0), (.5, .5), (.8, .12), (d, 0)], d), 'uh', tilt=1.5)
    return norm(lp(inh * .5 + exh + vo * .35, 2600)) * v


def breath_out(v=1.0, d=.7, child=False):
    x = breath(d, [(0, 0), (.06, 1), (d * .5, .5), (d, 0)], 'hh', .9 if not child else 1.1)
    return norm(lp(x, 2400 if not child else 3000)) * v


def pain(v=1.0):
    d = .55; f0 = np.interp(t_(d), [0, .15, .55], [230, 290, 200])
    vo = voiced(f0, env_curve([(0, 0), (.04, 1), (.3, .8), (d, 0)], d), 'mm', tilt=.7, jitter=.015)
    b = breath(d, [(0, 0), (.05, .4), (d, 0)], 'nn')
    return norm(lp(vo + b * .4, 4000)) * v


def cough(v=1.0):
    d = .62; out = np.zeros(int(d * SR))
    for t0, s in [(0, 1.0), (.27, .75)]:
        dd = .22; burst = breath(dd, [(0, 0), (.006, 1), (.05, .5), (dd, 0)], 'ah', 1.4)
        f0 = np.interp(t_(dd), [0, dd], [210, 160]); vo = voiced(f0, env_curve([(0, 0), (.01, .6), (.08, .3), (dd, 0)], dd), 'ah', tilt=.6, jitter=.03)
        x = (burst + vo * .6) * s; i = int(t0 * SR); out[i:i + len(x)] += x[:len(out) - i]
    out += np.pad(lp(_rng.standard_normal(int(.05 * SR)), 300), (0, len(out) - int(.05 * SR))) * .3
    return norm(hp(out, 120)) * v


def groan(v=1.0):
    d = .62; f0 = np.interp(t_(d), [0, .2, .62], [340, 330, 230])
    vo = voiced(f0, env_curve([(0, 0), (.05, 1), (.45, .8), (d, 0)], d), 'uh', tilt=1.0, jitter=.012)
    return norm(lp(vo + breath(d, [(0, 0), (.05, .3), (d, 0)], 'uh') * .4, 4500)) * v


def gasp(v=1.0):
    d = .42
    x = breath(d, [(0, 0), (.02, 1), (.18, .8), (.3, .2), (d, 0)], 'ih', 1.4)
    f0 = np.interp(t_(d), [0, .1, .25], [480, 540, 500]); vo = voiced(f0, env_curve([(0, 0), (.02, .35), (.1, .1), (d, 0)], d), 'ah', tilt=.8, jitter=.02)
    return norm(lp(hp(x, 300) + vo * .5, 7000)) * v


def sob(d=2.0, v=1.0, seed=3):
    r = np.random.default_rng(seed); out = np.zeros(int(d * SR)); t = .0
    while t < d - .3:
        kind = r.random()
        if kind < .35:   # shaky inhale
            dd = .22 + r.random() * .15; x = breath(dd, [(0, 0), (.03, .7), (dd * .6, .5), (dd, 0)], 'ih', 1.3)
            for k in range(3): x *= 1 - .5 * np.exp(-((t_(dd) - dd * (k + 1) / 4) ** 2) / .0004)
        else:            # voiced sob pulse "uh"
            dd = .16 + r.random() * .22; f0 = np.interp(t_(dd), [0, dd * .3, dd], [430 + r.random() * 60, 470, 360]) * (1 + .04 * np.sin(2 * np.pi * 11 * t_(dd)))
            x = voiced(f0, env_curve([(0, 0), (.02, 1), (dd * .5, .7), (dd, 0)], dd), 'uh', tilt=1.1, jitter=.03, shimmer=.15) + breath(dd, [(0, 0), (.02, .5), (dd, 0)], 'uh') * .5
        i = int(t * SR); out[i:i + len(x)] += x[:len(out) - i] * (.6 + r.random() * .4); t += dd + .05 + r.random() * .25
    return norm(lp(out, 5000)) * v


def laugh(v=1.0, n=5, f=390, rate=5.2, seed=2):
    r = np.random.default_rng(seed); d = n / rate + .3; out = np.zeros(int(d * SR))
    for k in range(n):
        dd = .13; f0 = np.interp(t_(dd), [0, dd], [f * (1 - .03 * k), f * .92 * (1 - .03 * k)])
        x = voiced(f0, env_curve([(0, 0), (.015, 1), (dd, 0)], dd), 'ah', tilt=.9, jitter=.02) + breath(dd, [(0, .6), (.02, .4), (dd, 0)], 'hh') * .5
        i = int(k / rate * SR); out[i:i + len(x)] += x * (1 - k * .1)
    return norm(lp(out, 6000)) * v


LULLABY = [62, 65, 64, 62, 57, 58, 57, 55, 53, 52, 53, 55, 57, 62, 61, 62]   # D F E D A Bb A G F E F G A D C# D (D minor)


if __name__ == '__main__':
    import soundfile as sf, sys
    out = []
    for f in [lambda: hum([(0, 62), (.3, 65), (.6, 69), (.85, 67)], 1.2, cut=1.05), sigh, breath_out, pain, cough, groan, gasp, lambda: sob(2.0), laugh,
              lambda: hum([(i * .5, m + 12) for i, m in enumerate(LULLABY[:10])], 5.2, child=True, breathy=.25)]:
        x = f(); out += [x, np.zeros(int(.4 * SR))]
    sf.write(sys.argv[1] if len(sys.argv) > 1 else 'voice_test.wav', reverb(np.concatenate(out) * .8).astype(np.float32), SR)
