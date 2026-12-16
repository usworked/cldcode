# Mix: the user's track untouched + procedural sfx placed on window.EV (events.json)
import json, os, numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__))
SR = 48000
music, sr = sf.read(os.path.join(HERE, 'music.wav')); assert sr == SR
ev = json.load(open(os.path.join(HERE, 'events.json')))['ev']
N = len(music) + SR; out = np.zeros((N, 2)); rng = np.random.default_rng(7)
def env(n, a=0.002, d=0.2):
    t = np.arange(n) / SR; return np.minimum(1, t / a) * np.exp(-t / d)
def noise(n): return rng.standard_normal(n)
def bp(x, lo, hi):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); X[(f < lo) | (f > hi)] = 0; return np.fft.irfft(X, len(x))
def tone(freqs, n):
    ph = np.cumsum(np.broadcast_to(freqs, (n,)) * 2 * np.pi / SR); return np.sin(ph)
def S(kind, e):
    p = e.get('pitch', 1.0)
    if kind == 'ting':
        n = int(SR * 0.9); f = 2093 * p; return (tone(f, n) + 0.4 * tone(f * 2.76, n) * env(n, d=0.1)) * env(n, d=0.25) * 0.5
    if kind == 'chimes':
        n = int(SR * 1.6); y = np.zeros(n)
        for i, f in enumerate([1568, 1976, 2349, 2637, 3136, 3520]):
            o = int(i * 0.06 * SR); m = n - o; y[o:] += (tone(f, m) + 0.3 * tone(f * 2.4, m)) * env(m, d=0.35) * 0.3
        return y
    if kind == 'boing':
        n = int(SR * 0.6); t = np.arange(n) / SR; f = 180 + 120 * np.sin(2 * np.pi * 12 * t) * np.exp(-t * 4) + 80 * np.exp(-t * 6)
        return tone(f, n) * env(n, d=0.25) * 0.7
    if kind in ('whistleUp', 'whistleDown'):
        d = e.get('dur', 0.8); n = int(SR * d); t = np.arange(n) / SR; u = t / d
        f = (700 + 1500 * u ** 1.5) if kind == 'whistleUp' else (2000 - 1400 * u)
        f = f * (1 + 0.012 * np.sin(2 * np.pi * 6 * t))
        a = np.minimum(1, t / 0.05) * np.minimum(1, (d - t) / 0.06)
        return (tone(f, n) + 0.1 * noise(n) * 0.2) * a * 0.32
    if kind == 'stamp':
        n = int(SR * 0.4); t = np.arange(n) / SR
        return (tone(70 * (1 + np.exp(-t * 30)), n) * env(n, d=0.12) + bp(noise(n), 200, 2000) * env(n, d=0.03) * 0.5) * 0.7
    if kind in ('whoosh', 'swishBig'):
        n = int(SR * 0.7); t = np.arange(n) / SR; y = bp(noise(n), 500, 7000)
        a = np.sin(np.pi * np.clip(t / 0.7, 0, 1)) ** 2; return y * a * (0.35 if kind == 'whoosh' else 0.45)
    if kind == 'swish':  # skirt
        n = int(SR * 0.28); t = np.arange(n) / SR; y = bp(noise(n), 1500, 9000)
        a = np.sin(np.pi * t / 0.28) ** 3; return y * a * 0.16
    if kind == 'tap':  # heel tap
        n = int(SR * 0.08); return bp(noise(n), 1200, 5000) * env(n, a=0.0005, d=0.012) * 0.35 + tone(900, n) * env(n, a=0.0005, d=0.01) * 0.15
    if kind == 'snap':
        n = int(SR * 0.1); return bp(noise(n), 1800, 8000) * env(n, a=0.0003, d=0.01) * 0.6
    if kind == 'shimmer':
        n = int(SR * 1.0); return bp(noise(n), 6000, 14000) * env(n, a=0.005, d=0.3) * 0.22
    if kind == 'shhk':
        n = int(SR * 0.3); t = np.arange(n) / SR; return bp(noise(n), 2500, 9000) * np.minimum(1, t / 0.15) * np.exp(-np.maximum(0, t - 0.15) / 0.03) * 0.35
    if kind == 'cut':
        n = int(SR * 0.06); return (bp(noise(n), 3000, 12000) * env(n, a=0.0002, d=0.006) + tone(2400, n) * env(n, a=0.0002, d=0.004) * 0.3) * 0.5
    if kind == 'blip':
        n = int(SR * 0.15); return tone(1200, n) * env(n, d=0.04) * 0.4
    raise ValueError(kind)
for e in ev:
    y = S(e['type'], e) * e.get('gain', 1.0); i = int(round(e['t'] * SR)); pan = e.get('pan', 0.0)
    L, R = np.sqrt((1 - pan) / 2), np.sqrt((1 + pan) / 2); m = min(len(y), N - i)
    out[i:i + m, 0] += y[:m] * L; out[i:i + m, 1] += y[:m] * R
sfx_gain = 10 ** (-9 / 20)
mix = out[:len(music)] * sfx_gain + music
# gentle fade at the very end
f = int(0.3 * SR); mix[-f:] *= np.linspace(1, 0, f)[:, None]
mix /= max(1.0, np.abs(mix).max() / 0.98)
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
sf.write(os.path.join(HERE, 'out', 'mix.wav'), mix, SR, subtype='PCM_24'); print('mix ok', len(ev), 'events')
