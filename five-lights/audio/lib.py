"""FIVE LIGHTS: synthesis library. Everything is generated with numpy (no samples).
Instruments for the score, a wordless formant voice, procedural foley and ambience beds."""
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve

SR = 48000
rng = np.random.default_rng(11)


def mtof(m): return 440.0 * 2 ** ((np.asarray(m, dtype=float) - 69) / 12)
def T(n): return np.arange(n) / SR
def N(sec): return max(1, int(round(sec * SR)))


def _sos(kind, f, order=2):
    nyq = SR / 2
    if kind == 'band':
        lo, hi = f
        return butter(order, [max(10, lo) / nyq, min(hi, nyq * 0.98) / nyq], 'band', output='sos')
    return butter(order, min(max(f, 10), nyq * 0.98) / nyq, kind, output='sos')
def lp(x, f, o=2): return sosfilt(_sos('low', f, o), x)
def hp(x, f, o=2): return sosfilt(_sos('high', f, o), x)
def bp(x, lo, hi, o=2): return sosfilt(_sos('band', (lo, hi), o), x)
def noise(n): return rng.standard_normal(n)


def env(n, a=0.003, d=0.2, hold=0.0, s=0.0):
    t = T(n)
    e = np.minimum(1, t / max(a, 1e-4))
    rel = np.where(t > a + hold, np.exp(-(t - a - hold) / max(d, 1e-4)), 1.0)
    return e * (s + (1 - s) * rel) if s else e * rel


def adsr(n, a, d, s, r):
    t = T(n); dur = n / SR
    e = np.interp(t, [0, a, a + d, max(a + d, dur - r), dur], [0, 1, s, s, 0])
    return e


class Bus:
    """A stereo buffer with sample-accurate placement."""
    def __init__(self, dur):
        self.n = N(dur) + SR * 6
        self.x = np.zeros((2, self.n))

    def add(self, sig, t, g=1.0, pan=0.0):
        if sig is None or g == 0: return
        i = int(round(t * SR))
        if i >= self.n: return
        if sig.ndim == 1:
            l = np.cos((pan + 1) * np.pi / 4) * 1.414; r = np.sin((pan + 1) * np.pi / 4) * 1.414
            m = min(len(sig), self.n - i)
            if i < 0:
                sig = sig[-i:]; m = min(len(sig), self.n); i = 0
            self.x[0, i:i + m] += sig[:m] * g * l
            self.x[1, i:i + m] += sig[:m] * g * r
        else:
            m = min(sig.shape[1], self.n - i)
            self.x[:, i:i + m] += sig[:, :m] * g


# ═══ reverb ═══
_IR = {}
def ir(rt=2.0, seed=3, pre=0.012, bright=6000):
    key = (rt, seed, pre, bright)
    if key not in _IR:
        r = np.random.default_rng(seed); n = N(rt * 1.2)
        t = T(n); dec = np.exp(-6.9 * t / rt)
        L = lp(r.standard_normal(n), bright) * dec; R = lp(r.standard_normal(n), bright) * dec
        p = N(pre); L = np.concatenate([np.zeros(p), L]); R = np.concatenate([np.zeros(p), R])
        L[:N(0.002)] = 0; R[:N(0.002)] = 0
        s = np.sqrt(np.sum(L ** 2)); _IR[key] = np.stack([L / s, R / s])
    return _IR[key]
def reverb(x, rt=2.0, wet=0.3, bright=6000):
    """mono or stereo in → stereo out (dry + wet)"""
    if x.ndim == 1: x = np.stack([x, x])
    h = ir(rt, bright=bright)
    w = np.stack([fftconvolve(x[0], h[0]), fftconvolve(x[1], h[1])])
    out = np.zeros_like(w); out[:, :x.shape[1]] += x * (1 - wet * 0.5); out += w * wet
    return out


# ═══ instruments ═══
def kick_heart(kind='lub', g=1.0):
    n = N(0.42); t = T(n)
    f0, f1, dec = (52, 95, 7.5) if kind == 'lub' else (60, 80, 10)
    f = f0 + f1 * np.exp(-t * 32)
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * dec)
    s += 0.32 * np.sin(2 * np.pi * np.cumsum(f * 2) / SR) * np.exp(-t * 16) + 0.12 * np.sin(2 * np.pi * np.cumsum(f * 3) / SR) * np.exp(-t * 22)   # harmonics so it speaks on small speakers
    click = lp(noise(n), 2500) * np.exp(-t * 260) * 0.25
    s = np.tanh((s + click) * 1.7) * 0.85
    return s * g * (1.0 if kind == 'lub' else 0.72)

def snare(g=1.0, tone=190):
    n = N(0.25); t = T(n)
    return (bp(noise(n), 1500, 8000) * np.exp(-t * 17) * 0.75 + np.sin(2 * np.pi * tone * t) * np.exp(-t * 30) * 0.5) * g

def clap(g=1.0):
    n = N(0.28); out = np.zeros(n)
    for k, off in enumerate([0, 0.011, 0.023]):
        i = N(off); m = n - i; t = T(m)
        out[i:] += bp(noise(m), 900, 5200) * np.exp(-t * (60 if k < 2 else 15))
    return out * 0.65 * g

def hat(open_=False, g=1.0):
    n = N(0.2 if open_ else 0.05); t = T(n)
    return hp(noise(n), 7500) * np.exp(-t * (16 if open_ else 95)) * 0.32 * g

def crash(g=1.0):
    n = N(2.2); t = T(n)
    return (hp(noise(n), 4000) * np.exp(-t * 2.2) * 0.4 + bp(noise(n), 2000, 7000) * np.exp(-t * 5) * 0.2) * g

def cowbell(g=1.0):
    n = N(0.3); t = T(n)
    s = (np.sign(np.sin(2 * np.pi * 540 * t)) + np.sign(np.sin(2 * np.pi * 800 * t))) * 0.5
    return bp(s, 500, 2500) * np.exp(-t * 14) * 0.4 * g

def pluck(m, dur=0.4, bright=1.0):   # marimba-ish
    n = N(dur); t = T(n); f = float(mtof(m))
    s = np.sin(2 * np.pi * f * t) * np.exp(-t * 6.5) + 0.33 * bright * np.sin(2 * np.pi * f * 3.99 * t) * np.exp(-t * 28) + 0.12 * np.sin(2 * np.pi * f * 2 * t) * np.exp(-t * 11)
    return s * np.minimum(1, t / 0.002)

def bell(m, dur=1.8):   # music box
    n = N(dur); t = T(n); f = float(mtof(m))
    s = np.sin(2 * np.pi * f * t) * np.exp(-t * 2.4) + 0.38 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 6) + 0.18 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t * 11)
    return s * np.minimum(1, t / 0.0012)

def slap(m, dur=0.22):
    n = N(dur); t = T(n); f = float(mtof(m))
    ph = 2 * np.pi * f * t
    s = np.sin(ph) + 0.45 * np.sin(2 * ph) * np.exp(-t * 18) + 0.25 * np.sin(3 * ph) * np.exp(-t * 25)
    s = lp(s + 0.25 * np.sign(np.sin(ph)) * np.exp(-t * 30), 1600)
    return s * env(n, 0.003, 0.14, hold=dur * 0.5)

def sqlead(m, dur, vib=1.0, g=1.0):
    n = N(dur); t = T(n); f = float(mtof(m)) * (1 + 0.006 * vib * np.sin(2 * np.pi * 5.5 * t) * np.minimum(1, t / 0.15))
    ph = np.cumsum(f) / SR
    s = np.sign(np.sin(2 * np.pi * ph)) * 0.5 + 0.5 * (2 * (ph % 1) - 1) * 0.3
    s = lp(s, 3200)
    return s * adsr(n, 0.005, 0.08, 0.7, min(0.06, dur * 0.4)) * 0.38 * g

def brass(ms, dur, g=1.0, close=True):   # detuned saw stab with a closing filter
    n = N(dur); t = T(n); s = np.zeros(n)
    for m in ms:
        f = float(mtof(m))
        for d in (-0.008, 0, 0.008):
            ph = np.cumsum(np.full(n, f * (1 + d))) / SR
            s += 2 * (ph % 1) - 1
    s /= len(ms) * 3
    # time-varying lowpass (block-wise)
    out = np.zeros(n); blk = 512
    for i in range(0, n, blk):
        fc = 600 + 5000 * np.exp(-(i / SR) * (8 if close else 1.5))
        out[i:i + blk] = lp(s[max(0, i - 2048):i + blk], fc)[-len(s[i:i + blk]):]
    return out * adsr(n, 0.008, 0.1, 0.6, min(0.12, dur * 0.4)) * g * 0.9

def pad(ms, dur, g=1.0, bright=2200):
    n = N(dur); t = T(n); s = np.zeros(n)
    for m in ms:
        f = float(mtof(m))
        for d in (-0.0014, 0.0014):
            s += 2 / np.pi * np.arcsin(np.sin(2 * np.pi * f * (1 + d) * t))
    s = lp(s / (len(ms) * 2), bright)
    a = np.minimum(1, t / 0.25); r = np.clip((dur - t) / 0.4, 0, 1)
    return s * a * r * g

def arp(m, dur=0.12, g=1.0):
    n = N(dur); t = T(n); f = float(mtof(m))
    s = np.sign(np.sin(2 * np.pi * f * t)) * np.exp(-t * 22)
    return lp(s, 4500) * 0.25 * g

def sub(m, dur, g=1.0):
    n = N(dur); t = T(n); f = float(mtof(m))
    return np.sin(2 * np.pi * f * t) * np.minimum(1, t / 0.3) * np.clip((dur - t) / 0.5, 0, 1) * g

def riser(dur, g=1.0):
    n = N(dur); t = T(n); out = np.zeros(n); x = noise(n); blk = 1024
    for i in range(0, n, blk):
        p = i / n; fc = 300 + 6000 * p ** 2
        out[i:i + blk] = bp(x[max(0, i - 4096):i + blk], fc * 0.6, fc * 1.4)[-len(x[i:i + blk]):]
    return out * (t / dur) ** 2 * g * 0.6


# ═══ the wordless voice: additive harmonics shaped by formants ═══
VOWELS = {  # F1, F2, F3 (adult); bandwidths fixed
    'a': (800, 1200, 2700), 'o': (500, 900, 2600), 'u': (330, 800, 2400), 'e': (480, 1900, 2600), 'i': (320, 2400, 3100),
    'm': (260, 1000, 2400), 'h': (700, 1300, 2700),
}
def _fgain(f, F, child=1.0):
    g = 0.04
    for k, (Fk, bw, a) in enumerate(zip(F, (110, 140, 220), (1.0, 0.65, 0.35))):
        Fk = Fk * child
        g = g + a / (1 + ((f - Fk) / (bw / 2)) ** 2)
    return g

def voice(f0, amp, vowel='a', child=1.0, breath=0.06, tilt=1.15, nasal=0.0, seed=0, H=70):
    """f0, amp: per-sample arrays. vowel: name or (F1,F2,F3) arrays."""
    r = np.random.default_rng(seed)
    n = len(f0)
    jit = 1 + 0.004 * lp(r.standard_normal(n), 30) * 6
    ph = 2 * np.pi * np.cumsum(f0 * jit) / SR
    F = VOWELS[vowel] if isinstance(vowel, str) else vowel
    out = np.zeros(n)
    for h in range(1, H + 1):
        fh = f0 * h
        m = fh < 7500
        if not m.any(): break
        a = _fgain(fh, F, child) / h ** tilt
        out += np.where(m, a * np.sin(h * ph), 0)
    if nasal: out = lp(out, 1400) * (1 - nasal) + out * (1 - nasal) * 0 + lp(out, 700) * nasal
    nz = r.standard_normal(n)
    f1 = float(np.mean(F[0])) * child; f2 = float(np.mean(F[1])) * child
    br = bp(nz, f1 * 0.7, f2 * 1.3) * breath * 1.2
    s = (out + br) * amp
    return s / 3.0

def glide(notes, n, port=0.06):
    """notes: [(t_start, midi), ...] → per-sample f0 with portamento"""
    t = T(n); f = np.zeros(n)
    times = [a for a, _ in notes]; vals = [float(mtof(m)) for _, m in notes]
    idx = np.searchsorted(times, t, side='right') - 1; idx = np.clip(idx, 0, len(vals) - 1)
    f = np.array(vals)[idx]
    k = max(1, N(port)); kern = np.ones(k) / k
    f = np.convolve(np.concatenate([np.full(k, f[0]), f]), kern, 'same')[k:]
    return f

def vib(n, rate=5.6, depth=0.012, delay=0.25):
    t = T(n); return 1 + depth * np.sin(2 * np.pi * rate * t) * np.clip((t - delay) / 0.3, 0, 1)


def v_call(dist=1.0, seed=1):
    """A wordless melismatic call in a Hijaz mode on D (D Eb F# G A Bb C D), adult voice, 'aa'."""
    seq = [(0.0, 57), (1.05, 58), (1.3, 57), (1.7, 55), (1.95, 54), (2.2, 55), (2.5, 57), (3.3, 54), (3.55, 51), (3.8, 50)]
    dur = 5.2; n = N(dur); t = T(n)
    f0 = glide(seq, n, 0.07) * vib(n, 5.3, 0.014, 0.35)
    # small turns (melisma) on the long notes
    f0 *= 1 + 0.02 * np.sin(2 * np.pi * 7 * t) * ((t > 0.5) & (t < 0.95))
    a = np.interp(t, [0, 0.12, 3.0, 4.2, dur], [0, 1, 0.95, 0.7, 0])
    s = voice(f0, a, 'a', 1.0, 0.05, seed=seed)
    s = hp(s, 140)
    st = reverb(lp(s, 3400 if dist > 0.8 else 5000), rt=2.6 + dist, wet=min(0.95, 0.55 + 0.3 * dist), bright=4000)
    return st

def v_note(seed=2):
    dur = 3.0; n = N(dur); t = T(n)
    f0 = np.full(n, float(mtof(57))) * vib(n, 5.0, 0.012, 0.4)
    a = np.interp(t, [0, 0.3, 2.0, dur], [0, 1, 0.8, 0])
    return reverb(lp(hp(voice(f0, a, 'a', 1.0, 0.06, seed=seed), 150), 3000), rt=3.2, wet=0.9, bright=3500)

def v_hum(seed=3):
    """Mother humming the lullaby (closed mouth), female range."""
    BT = 0.5
    mel = [(0, 69, 1), (1, 66, 1), (2, 64, .5), (2.5, 66, .5), (3, 62, 1), (4, 64, 1.5), (5.5, 66, .5), (6, 64, 1), (7, 59, 1),
           (8, 69, 1), (9, 66, 1), (10, 71, .5), (10.5, 69, .5), (11, 66, 1), (12, 64, 1), (13, 62, 1), (14, 62, 2)]
    dur = 16 * BT + 0.6; n = N(dur); t = T(n)
    f0 = glide([(b * BT, m) for b, m, _ in mel], n, 0.05) * vib(n, 5.0, 0.008, 0.2)
    a = np.zeros(n)
    for b, m, d in mel:
        a = np.maximum(a, np.interp(t, [b * BT, b * BT + 0.05, (b + d) * BT - 0.04, (b + d) * BT + 0.02], [0, 1, 0.85, 0], left=0, right=0))
    a = np.convolve(a, np.ones(N(0.02)) / N(0.02), 'same')
    s = voice(f0, a, 'm', 1.12, 0.02, tilt=1.6, seed=seed)
    return reverb(lp(s, 1800), rt=0.6, wet=0.25)

def v_giggle(seed=4):
    dur = 0.75; n = N(dur); out = np.zeros(n)
    for k in range(4):
        st = k * 0.15; m = N(0.1); t = T(m)
        f0 = np.full(m, 420 + k * 25) * (1 + 0.08 * t / 0.1)
        a = np.sin(np.pi * t / 0.1) ** 1.5
        s = voice(f0, a, 'i', 1.25, 0.25, seed=seed + k)
        i = N(st); out[i:i + m] += s[:n - i] * (1 - k * 0.12)
        h = N(0.04); out[i:i + h] += bp(noise(h), 1500, 5000) * 0.05 * np.hanning(h)
    return reverb(out, rt=0.4, wet=0.2)

def v_sigh(seed=5):
    dur = 1.1; n = N(dur); t = T(n)
    f0 = np.interp(t, [0, dur], [220, 165])
    a = np.interp(t, [0, 0.08, 0.5, dur], [0, 0.6, 0.35, 0])
    s = voice(f0, a, 'h', 1.1, 0.5, seed=seed) * 0.8
    s += bp(noise(n), 400, 2500) * np.interp(t, [0, 0.05, 0.8, dur], [0, 0.2, 0.1, 0])
    return reverb(s, rt=0.5, wet=0.2)

def v_breath(inhale=True, g=1.0, child=True, seed=6):
    dur = 0.55; n = N(dur); t = T(n)
    x = noise(n); lo, hi = (900, 3200) if inhale else (500, 2200)
    s = bp(x, lo, hi) * np.sin(np.pi * t / dur) ** (1.5 if inhale else 0.8) * 0.22
    return reverb(s * g, rt=0.4, wet=0.15)

def v_gasp(seed=7, g=1.0):
    dur = 0.6; n = N(dur); t = T(n)
    x = noise(n); s = np.zeros(n); blk = 1024
    for i in range(0, n, blk):
        fc = 900 + 2600 * (i / n)
        s[i:i + blk] = bp(x[max(0, i - 4096):i + blk], fc * 0.6, fc * 1.4)[-len(x[i:i + blk]):]
    s *= np.interp(t, [0, 0.05, 0.3, 0.42], [0, 0.6, 0.5, 0]) * 0.45
    m = N(0.16); i = N(0.28)
    f0 = np.linspace(330, 440, m); a = np.sin(np.pi * T(m) / 0.16)
    s[i:i + m] += voice(f0, a, 'u', 1.25, 0.3, seed=seed) * 0.9
    return reverb(s * g, rt=0.5, wet=0.2)

def v_sob(kind=1, seed=8):
    """catching breaths, then a falling 'uhh' with tremolo (child)"""
    dur = 1.9 if kind != 1 else 1.3; n = N(dur); out = np.zeros(n)
    for k in range(3):
        st = k * 0.13; m = N(0.08); i = N(st)
        out[i:i + m] += bp(noise(m), 1200, 3800) * np.hanning(m) * 0.12
    vs = 0.42; m = N(dur - vs - 0.05); t = T(m)
    f0 = np.interp(t, [0, 0.2, m / SR], [300, 285, 215]) * (1 + 0.03 * np.sin(2 * np.pi * 7.5 * t))
    a = np.interp(t, [0, 0.06, 0.5, m / SR], [0, 1, 0.8, 0]) * (1 - 0.35 * (np.sin(2 * np.pi * 6.5 * t) > 0.6))
    vow = (np.interp(t, [0, m / SR], [400, 760]), np.interp(t, [0, m / SR], [900, 1250]), np.full(m, 2700.0))
    i = N(vs); out[i:i + m] += voice(f0, a, vow, 1.2, 0.18, seed=seed)
    return reverb(out, rt=0.6, wet=0.22)

def v_cough(g=1.0, seed=9, soft=False):
    dur = 0.5; n = N(dur); t = T(n)
    burst = bp(noise(n), 500, 2800) * np.exp(-t * 18) * (t < 0.25)
    f0 = np.interp(t, [0, 0.2], [190, 150]); a = np.exp(-t * 14) * 0.7
    s = burst * 0.6 + voice(f0, a, 'a', 1.08, 0.4, seed=seed)
    s[:N(0.004)] *= np.linspace(0, 1, N(0.004))
    return reverb(s * g * (0.6 if soft else 1), rt=0.6, wet=0.2)

def v_effort(seed=10):
    dur = 0.3; n = N(dur); t = T(n)
    f0 = np.interp(t, [0, dur], [330, 260]); a = np.sin(np.pi * t / dur) ** 0.7
    return voice(f0, a, 'a', 1.2, 0.35, seed=seed) * 0.8


# ═══ foley ═══
def f_pop(f=900, g=1.0):
    n = N(0.12); t = T(n); fr = f * (1 + 1.2 * np.exp(-t * 60))
    return np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.exp(-t * 35) * g
def f_pip(f=1200, g=1.0):
    n = N(0.18); t = T(n)
    return (np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t)) * np.exp(-t * 22) * 0.5 * g
def f_click(g=1.0):
    n = N(0.035); t = T(n); return bp(noise(n), 2000, 9000) * np.exp(-t * 180) * 0.6 * g
def f_blip(f=1500, g=1.0):
    n = N(0.11); t = T(n); return lp(np.sign(np.sin(2 * np.pi * f * t)), 6000) * np.exp(-t * 28) * 0.18 * g
def f_thump(g=1.0, f=80):
    n = N(0.3); t = T(n); fr = f + 60 * np.exp(-t * 40)
    s = np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.exp(-t * 16) + lp(noise(n), 800) * np.exp(-t * 50) * 0.3
    return s * g * 0.9
def f_swish(g=1.0, d=0.28):
    n = N(d); t = T(n); x = noise(n); out = np.zeros(n); blk = 512
    for i in range(0, n, blk):
        p = i / n; fc = 800 + 2200 * np.sin(np.pi * p)
        out[i:i + blk] = bp(x[max(0, i - 2048):i + blk], fc * 0.6, fc * 1.5)[-len(x[i:i + blk]):]
    return out * np.sin(np.pi * t / d) ** 2 * 0.25 * g
def f_cloth(g=1.0, d=0.45):
    n = N(d); t = T(n); x = bp(noise(n), 300, 3500)
    am = 0.5 + 0.5 * lp(np.abs(noise(n)), 25) * 3
    return x * am * np.sin(np.pi * t / d) * 0.18 * g
def f_whump(g=1.0):   # mat unrolling + landing
    n = N(0.5); t = T(n)
    roll = bp(noise(n), 200, 1800) * np.interp(t, [0, 0.25, 0.35, 0.5], [0.05, 0.25, 0.1, 0]) * 0.6
    land = lp(noise(n), 400) * np.exp(-np.maximum(0, t - 0.28) * 25) * (t > 0.28) * 0.9
    return (roll + land) * g
def f_whoosh(d=0.45, g=1.0, up=True):
    n = N(d); t = T(n); x = noise(n); out = np.zeros(n); blk = 512
    for i in range(0, n, blk):
        p = i / n; fc = 400 + 3800 * (p if up else 1 - p)
        out[i:i + blk] = bp(x[max(0, i - 2048):i + blk], fc * 0.7, fc * 1.3)[-len(x[i:i + blk]):]
    return out * np.sin(np.pi * t / d) ** 2 * 0.9 * g
def f_doorbang(g=1.0):
    n = N(0.9); t = T(n)
    s = lp(noise(n), 900) * np.exp(-t * 14) * 1.2 + np.sin(2 * np.pi * 70 * t) * np.exp(-t * 9) * 0.8
    s += bp(noise(n), 2000, 5000) * np.exp(-t * 40) * 0.3
    return np.tanh(s * 1.5) * g
def f_creak(g=1.0, f=1.0):
    d = 0.55; n = N(d); t = T(n)
    fr = (380 + 160 * np.sin(np.pi * t / d)) * f
    pulses = (np.sin(2 * np.pi * np.cumsum(fr / 9) / SR) > 0.7).astype(float)
    s = bp(pulses * noise(n) * 0.5 + np.sign(np.sin(2 * np.pi * np.cumsum(fr) / SR)) * 0.15, 300, 2500)
    return s * np.sin(np.pi * t / d) * 0.5 * g
def f_step(g=1.0):
    n = N(0.12); t = T(n); return (lp(noise(n), 1200) * np.exp(-t * 45) + np.sin(2 * np.pi * 110 * t) * np.exp(-t * 40) * 0.5) * 0.6 * g
def f_drip(f=1760, g=1.0):
    n = N(0.25); t = T(n); fr = f * (1 + 0.6 * np.exp(-t * 40))
    return np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.exp(-t * 20) * 0.5 * g
def f_water(d=0.6, g=1.0):
    n = N(d); t = T(n); x = bp(noise(n), 800, 6000)
    am = 0.6 + 0.4 * np.abs(lp(noise(n), 60)) * 4
    return x * am * np.interp(t, [0, 0.05, d - 0.1, d], [0, 1, 0.9, 0]) * 0.14 * g
def f_splash(g=1.0):
    n = N(0.6); t = T(n)
    s = bp(noise(n), 700, 7000) * np.exp(-t * 8) * 0.5
    for k in range(10):
        i = N(rng.uniform(0, 0.25)); d = f_drip(rng.uniform(1500, 3500), 0.25)[:n - i]; s[i:i + len(d)] += d
    return s * g
def f_squeak(g=1.0):
    d = 0.18; n = N(d); t = T(n); fr = 1700 + 500 * t / d
    return np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.sin(np.pi * t / d) * 0.12 * g
def f_knock(g=1.0, muffle=False):
    n = N(0.18); t = T(n)
    s = bp(noise(n), 300, 2500) * np.exp(-t * 40) + np.sin(2 * np.pi * 180 * t) * np.exp(-t * 35) * 0.8
    if muffle: s = lp(s, 400) * 1.5
    return s * 0.8 * g
def f_tick(f=2600, g=1.0):
    n = N(0.05); t = T(n); return (np.sin(2 * np.pi * f * t) * np.exp(-t * 120) + bp(noise(n), 3000, 9000) * np.exp(-t * 200) * 0.4) * 0.5 * g
def f_stamp(g=1.0, big=False):
    n = N(1.0); t = T(n); f = 40 + 90 * np.exp(-t * 18)
    boom = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * (4 if big else 7))
    s = np.tanh((boom * 1.4 + lp(noise(n), 3000) * np.exp(-t * 55) * 0.9) * 1.5)
    if big: s += hp(noise(n), 4000) * np.exp(-t * 3) * 0.3
    return s * 0.8 * g
def f_sparkle(base=84, g=1.0):
    out = np.zeros(N(1.2))
    for k, m in enumerate([base, base + 4, base + 7, base + 12, base + 16]):
        b = bell(m, 0.8) * 0.3; i = N(k * 0.05); out[i:i + len(b)] += b[:len(out) - i]
    return out * g
def f_lamp(f=1760, g=1.0):
    n = N(1.4); t = T(n)
    s = np.sin(2 * np.pi * f * t) * np.exp(-t * 3) + 0.4 * np.sin(2 * np.pi * f * 2.01 * t) * np.exp(-t * 6) + 0.2 * np.sin(2 * np.pi * f * 3 * t) * np.exp(-t * 9)
    return s * 0.35 * g
def f_buzzer(g=1.0):
    n = N(0.6); t = T(n)
    s = np.sign(np.sin(2 * np.pi * 110 * t)) * 0.5 + np.sign(np.sin(2 * np.pi * 116.5 * t)) * 0.5
    return lp(s, 1500) * np.interp(t, [0, 0.02, 0.5, 0.6], [0, 1, 0.8, 0]) * 0.22 * g
def f_wah(g=1.0):
    n = N(0.9); t = T(n); f = 330 * 2 ** (-t / 0.9 * 7 / 12) * (1 + 0.02 * np.sin(2 * np.pi * 6 * t))
    s = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR))
    return lp(s, 1400) * np.interp(t, [0, 0.03, 0.7, 0.9], [0, 1, 0.7, 0]) * 0.15 * g
def f_ball(g=1.0):
    n = N(0.2); t = T(n); return (np.sin(2 * np.pi * (140 + 120 * np.exp(-t * 50)) * t) * np.exp(-t * 22) + bp(noise(n), 400, 3000) * np.exp(-t * 60) * 0.4) * 0.8 * g
def f_wall(g=1.0):
    n = N(0.25); t = T(n); return (lp(noise(n), 1500) * np.exp(-t * 30) + np.sin(2 * np.pi * 95 * t) * np.exp(-t * 26)) * 0.8 * g
def f_kickball(g=1.0):
    return f_ball(1.3 * g) + np.concatenate([f_thump(0.6, 120), np.zeros(N(0.2) - N(0.3) if N(0.2) > N(0.3) else 0)])[:N(0.2)] * 0
def f_snap(g=1.0):
    n = N(0.4); t = T(n)
    s = bp(noise(n), 2000, 9000) * np.exp(-t * 60) * 1.0 + np.sin(2 * np.pi * np.cumsum(3000 * np.exp(-t * 20) + 400) / SR) * np.exp(-t * 25) * 0.4
    return s * g
def f_bead(f=2093, g=1.0, settle=False):
    n = N(0.5 if settle else 0.22); t = T(n); out = np.zeros(n)
    hits = [0, 0.12, 0.2, 0.25, 0.28] if settle else [0]
    for k, h in enumerate(hits):
        i = N(h); m = n - i; tt = T(m)
        out[i:] += (np.sin(2 * np.pi * f * tt) + 0.5 * np.sin(2 * np.pi * f * 2.7 * tt)) * np.exp(-tt * 40) * (0.7 ** k)
    return out * 0.35 * g
def f_roll(d=1.0, g=1.0):
    n = N(d); t = T(n); x = bp(noise(n), 1500, 6000) * (0.4 + 0.6 * (np.sin(2 * np.pi * 26 * t) > 0))
    return x * np.interp(t, [0, 0.1, d - 0.2, d], [0, 1, 0.6, 0]) * 0.06 * g
def f_thud(g=1.0, muffle=False):
    n = N(0.6); t = T(n)
    s = np.sin(2 * np.pi * (55 + 40 * np.exp(-t * 20)) * t) * np.exp(-t * 9) + lp(noise(n), 500) * np.exp(-t * 18) * 0.6
    if muffle: s = lp(s, 300)
    return s * g
def f_crack(g=1.0):
    n = N(0.9); t = T(n)
    s = hp(noise(n), 2500) * np.exp(-t * 7) * 0.5 + lp(noise(n), 500) * np.exp(-t * 30) * 0.6
    for k in range(12):
        f = rng.uniform(2200, 7000); i = N(rng.uniform(0, 0.2)); m = n - i; tt = T(m)
        s[i:] += np.sin(2 * np.pi * f * tt) * np.exp(-tt * rng.uniform(10, 25)) * 0.15
    return s * g
def f_beep(f=988, g=1.0):
    n = N(0.13); t = T(n); return np.sin(2 * np.pi * f * t) * np.interp(t, [0, 0.005, 0.1, 0.13], [0, 1, 1, 0]) * 0.22 * g
def f_flat(d, f=988, g=1.0):
    n = N(d); t = T(n); return np.sin(2 * np.pi * f * t) * np.interp(t, [0, 0.005, d - 0.4, d], [0, 1, 1, 0]) * 0.2 * g
def f_sheet(g=1.0): return f_cloth(g * 0.8, 0.5)
def f_rewind(d=1.75, g=1.0):
    n = N(d); t = T(n)
    f = 200 * 2 ** (t / d * 4)
    s = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * 0.2 + f_whoosh(d, 1.0, True) * 0.6
    s = lp(s, 5000) * (0.4 + 0.6 * (np.sin(2 * np.pi * 16 * t) > 0)) * np.interp(t, [0, 0.1, d - 0.05, d], [0, 1, 1, 0])
    return s * 0.5 * g
def f_land(g=1.0):
    n = N(0.5); t = T(n)
    plop = np.sin(2 * np.pi * np.cumsum(260 * np.exp(-t * 6) + 80) / SR) * np.exp(-t * 14)
    f = 220 + 300 * (1 - np.exp(-t * 14)) + 25 * np.sin(2 * np.pi * 18 * t) * np.exp(-t * 6)
    boing = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 7) * 0.4
    return (plop * 0.8 + boing) * g
def f_kiss(g=1.0):
    n = N(0.12); t = T(n); return bp(noise(n), 1500, 6000) * np.exp(-t * 60) * 0.3 * g + f_pop(1400, 0.4)[:n]
def f_cheer(g=1.0):
    out = np.zeros(N(1.0))
    for k in range(5):
        s = v_effort(seed=20 + k) * 0.5; i = N(k * 0.02); out[i:i + len(s)] += s[:len(out) - i]
    return lp(out, 3000) * g
def f_flash(g=1.0):
    n = N(0.12); t = T(n); return hp(noise(n), 5000) * np.exp(-t * 30) * 0.12 * g


# ═══ ambience beds (full-length buffers) ═══
def bed(kind, n, seed=0):
    r = np.random.default_rng(100 + seed); t = T(n)
    def nz(): return r.standard_normal(n)
    if kind == 'room':
        return lp(nz(), 260) * 0.05 + np.sin(2 * np.pi * 100 * t) * 0.003
    if kind == 'roomIn':
        return lp(nz(), 220) * 0.045
    if kind == 'wind':
        lfo = 0.5 + 0.5 * np.sin(2 * np.pi * 0.13 * t) * np.sin(2 * np.pi * 0.07 * t + 1)
        return bp(nz(), 180, 700) * (0.03 + 0.06 * lfo)
    if kind == 'birds':
        s = lp(nz(), 300) * 0.03
        tt = 0.0
        while tt < n / SR:
            tt += r.uniform(0.25, 1.1)
            m = N(r.uniform(0.06, 0.16)); i = N(tt)
            if i + m >= n: break
            tm = T(m); f0 = r.uniform(2800, 4600); sw = r.uniform(-1, 1) * 1200
            ch = np.sin(2 * np.pi * np.cumsum(f0 + sw * tm / tm[-1] + 300 * np.sin(2 * np.pi * 40 * tm)) / SR) * np.sin(np.pi * tm / tm[-1])
            s[i:i + m] += ch * r.uniform(0.02, 0.06)
        return s
    if kind == 'street':
        s = lp(nz(), 180) * 0.07
        tt = 0.0
        while tt < n / SR:
            tt += r.uniform(2.0, 4.5); d = r.uniform(2.5, 4); m = N(d); i = N(tt)
            if i + m >= n: break
            s[i:i + m] += bp(r.standard_normal(m), 200, 900) * np.sin(np.pi * T(m) / d) ** 2 * 0.06
        return s
    if kind == 'park':
        return bed('wind', n, seed + 1) * 0.7 + bed('birds', n, seed + 2) * 0.5 + lp(nz(), 700) * 0.015
    if kind == 'hall':
        s = lp(nz(), 240) * 0.035
        tt = 0.0
        while tt < n / SR:   # crickets
            tt += r.uniform(0.3, 0.7)
            for k in range(3):
                m = N(0.025); i = N(tt + k * 0.05)
                if i + m >= n: break
                s[i:i + m] += np.sin(2 * np.pi * 4600 * T(m)) * np.hanning(m) * 0.015
        return s
    if kind == 'hospital':
        hum = np.sin(2 * np.pi * 120 * t) * 0.006 + np.sin(2 * np.pi * 240 * t) * 0.003
        hvac = lp(nz(), 500) * 0.04
        rain = hp(nz(), 2500) * 0.012
        tt = 0.0; drops = np.zeros(n)
        while tt < n / SR:
            tt += r.uniform(0.02, 0.12); i = N(tt); m = N(0.01)
            if i + m >= n: break
            drops[i:i + m] += r.uniform(-1, 1) * np.hanning(m) * 0.03
        return hum + hvac + rain + hp(drops, 1500)
    return np.zeros(n)
