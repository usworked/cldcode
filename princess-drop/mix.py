# Track + toy SFX synthesized at the picture's events → out/mix.wav
import json, numpy as np, soundfile as sf, scipy.signal as ss, os
HERE = os.path.dirname(os.path.abspath(__file__))
mus, sr = sf.read(os.path.join(HERE, 'music.wav')); mus = mus.astype(np.float64)
ev = json.load(open(os.path.join(HERE, 'events.json')))['ev']
fx = np.zeros_like(mus); R = np.random.default_rng(3)
def env(n, a=.002, d=.1):
    t = np.arange(n) / sr; return np.minimum(1, t / a) * np.exp(-t / d)
def tone(f0, f1, dur, wave='sine', d=.08):
    n = int(dur * sr); t = np.arange(n) / sr; f = np.geomspace(f0, f1, n); ph = 2 * np.pi * np.cumsum(f) / sr
    x = np.sin(ph) if wave == 'sine' else np.sign(np.sin(ph)) * .5
    return x * env(n, .002, d)
def noise(dur, lo, hi, d=.1, a=.002):
    n = int(dur * sr); b, aa = ss.butter(2, [lo / (sr / 2), hi / (sr / 2)], 'band'); return ss.lfilter(b, aa, R.standard_normal(n)) * env(n, a, d)
def add(x, t, g, pan=0.):
    i = int(t * sr); 
    if i < 0 or i >= len(fx): return
    x = x[:len(fx) - i]; fx[i:i + len(x), 0] += x * g * (1 - pan) ; fx[i:i + len(x), 1] += x * g * (1 + pan)
SCALE = [72, 74, 76, 79, 81, 84, 86, 88, 91, 93, 96]
mid = lambda m: 440 * 2 ** ((m - 69) / 12)
for e in ev:
    t, k = e['t'], e['type']
    if k == 'snap': add(noise(.05, 2500, 9000, .012), t, .35, R.uniform(-.5, .5)); add(tone(1400, 700, .05, d=.015), t, .12)
    elif k == 'hit': add(noise(.12, 1500, 9000, .03), t, .45); add(tone(180, 50, .25, d=.08), t, .35)
    elif k == 'whoosh': n = noise(.35, 800, 5000, .25, .2); add(n * np.linspace(0, 1, len(n))[::-1] ** .5, t - .05, .25)
    elif k == 'fall': add(tone(1600, 500, .3, 'square', d=.2) , t, .05, ((e['n'] % 5) - 2) * .2)
    elif k == 'pip':
        m = SCALE[e['n'] % len(SCALE)]; add(tone(mid(m), mid(m), .14, 'square', d=.06), t, .14, ((e['n'] % 5) - 2) * .2)
        add(tone(320, 90, .18, d=.06), t, .3)  # plop
        add(tone(260, 520, .22, d=.09) * np.sin(np.arange(int(.22 * sr)) / sr * 2 * np.pi * 18), t + .03, .12)  # boing
    elif k == 'stamp': add(tone(110, 40, .4, d=.12), t, .45); add(noise(.6, 3000, 12000, .2), t, .2); add(tone(mid(88), mid(88), .4, d=.15) + tone(mid(91), mid(91), .4, d=.15), t + .02, .1)
    elif k == 'spot': add(tone(60, 45, .5, d=.2), t, .4); add(noise(.25, 200, 2000, .08), t, .25)
    elif k == 'bell':
        for j, m in enumerate([84, 88, 91, 96]): add(tone(mid(m), mid(m), 1.2, d=.4), t + j * .12, .09)
    elif k == 'shutter': add(noise(.04, 2000, 8000, .01), t, .5); add(noise(.06, 1000, 6000, .02), t + .07, .4)
out = mus + fx
pk = np.abs(out).max(); out = np.tanh(out / pk * 1.2) * .9
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True); sf.write(os.path.join(HERE, 'out', 'mix.wav'), out, sr)
print('mix ok', len(out) / sr, 'fx rms dB', 20 * np.log10(np.sqrt((fx ** 2).mean()) + 1e-9), 'mus', 20 * np.log10(np.sqrt((mus ** 2).mean())))
