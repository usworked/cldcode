# Score, ambience, foley and voice from events.json -> out/stems/*.wav + out/mix.wav
import json, os, sys, numpy as np, soundfile as sf, soxr
HERE = os.path.dirname(os.path.abspath(__file__))
LIB = os.environ.get('LIB', '/root/lemo-opuscar'); sys.path.insert(0, os.path.join(LIB, 'core/audio'))
from sfx import SR, t_, env_exp, bp, lp, hp, noise, norm, brown, click, clack, whoosh, thump, compress, limit, add
from scipy.signal import butter, sosfilt

D = json.load(open(f'{HERE}/events.json')); DUR = D['dur']; EV = D['ev']
N = int(DUR * SR); B = 60 / 124
bt = lambda n: n * B
rng = np.random.default_rng(124)
def buf(): return np.zeros((N, 2))
def mono(x): return x if x.ndim == 1 else x.mean(1)
def place(dst, x, at, g=1.0, pan=0.0):
    if x.ndim == 1: x = np.stack([x * np.sqrt(0.5 - pan * 0.5), x * np.sqrt(0.5 + pan * 0.5)], 1) * np.sqrt(2)
    i = int(at * SR)
    if i >= N: return
    if i < 0: x = x[-i:]; i = 0
    n = min(len(x), N - i); dst[i:i + n] += x[:n] * g
def curve(points):  # piecewise-linear gain over time from [(beat, value)]
    ts = np.arange(N) / SR; xs = [bt(p[0]) for p in points]; ys = [p[1] for p in points]
    return np.interp(ts, xs, ys)
def mtof(m): return 440 * 2 ** ((m - 69) / 12)

# ---------------- MUSIC ----------------
music = buf()
loop, lsr = sf.read('/root/.claude/uploads/b9f3071b-ae12-552f-a9a2-cadddce01e8f/6aa6aa31-loop-blo.wav')
if lsr != SR: loop = soxr.resample(loop, lsr, SR)
L = int(round(bt(16) * SR)); loop = loop[:L] if len(loop) >= L else np.pad(loop, ((0, L - len(loop)), (0, 0)))
tiled = np.tile(loop, (N // L + 2, 1))[:N]       # phase-locked to the beat grid from t=0
def filt(x, kind, f): s = butter(4, f, kind, fs=SR, output='sos'); return np.stack([sosfilt(s, x[:, 0]), sosfilt(s, x[:, 1])], 1)
def hard(x):
    drive = np.tanh(x * 3.0) / np.tanh(3.0)                    # saturation: thicker, louder body
    low = filt(x, 'low', 110) * 1.4                            # weight under the kick
    y = 0.55 * x + 0.65 * drive + low
    env = np.convolve(np.abs(y.mean(1)), np.ones(480) / 480, mode='same')
    gr = np.minimum(1, (0.35 / (env + 1e-6)) ** 0.6)           # fast glue compression
    return y * gr[:, None] * 1.6
HARD = hard(tiled)
V = {'lp300': filt(tiled, 'low', 300), 'lp900': filt(tiled, 'low', 900), 'lp2500': filt(tiled, 'low', 2500), 'full': HARD, 'hp700': filt(tiled, 'high', 700)}
G = {
 'lp300': curve([(0, 0), (32, 0), (32.01, .9), (44, .9), (48, 0), (338, 0), (344, 0), (346, .8), (356, .8), (357, 0)]),
 'lp900': curve([(0, 0), (44, 0), (48, .9), (60, .9), (64, 0), (332, 0), (338, .8), (344, .8), (346, 0)]),
 'lp2500': curve([(0, 0), (60, 0), (64, .9), (91.9, 1.0), (92, 0), (320, 0), (326, .8), (332, .8), (338, 0)]),
 'hp700': curve([(0, 0), (96, 0), (96.01, .7), (155.9, .8), (156, 0)]),
 'full': curve([(0, 0), (159.99, 0), (160, 1), (224, 1), (224.01, 0), (255.99, 0), (256, 1), (320, 1), (326, 0)]),
}
for k in V: music += V[k] * G[k][:, None] * 0.55
# tape-stop at the crash (beat 224): the last beat of loop slows to a halt
i0 = int(bt(224) * SR); seglen = int(bt(2) * SR); src = tiled[i0:i0 + seglen * 2]
rate = np.linspace(1, 0, seglen) ** 1.5; pos = np.cumsum(rate); pos = pos[pos < len(src) - 1]
ts_ = np.stack([np.interp(pos, np.arange(len(src)), src[:, c]) for c in (0, 1)], 1) * np.linspace(1, 0, len(pos))[:, None]
place(music, ts_, bt(224), 0.55)
# a short drop-in of the loop under the reveal strike, lowpassed, 248-256 build

def saw(f, d, n=24):
    t = t_(d); x = np.zeros_like(t)
    for k in range(1, n + 1):
        if f * k > 16000: break
        x += np.sin(2 * np.pi * f * k * t + k) / k
    return x
def adsr(d, a=.01, r=.2):
    n = len(t_(d)); e = np.ones(n); na = max(1, int(a * SR)); nr = min(n, int(r * SR))
    e[:na] = np.linspace(0, 1, na); e[n - nr:] *= np.linspace(1, 0, nr); return e
CH = [[55, 58, 62], [51, 55, 58], [48, 51, 55], [50, 54, 57]]  # Gm Eb Cm D
ROOT = [43, 39, 36, 38]
def pad(b0, b1, g):
    for bar in range(int(b0 // 4), int(b1 // 4)):
        ch = CH[bar % 4]; d = bt(4) + 0.3
        for j, m in enumerate(ch):
            x = sum(saw(mtof(m) * (1 + dt), d, 10) for dt in (-0.006, 0, 0.0055)) * adsr(d, .4, .5)
            x = lp(x, 1800)
            place(music, x, bt(bar * 4), g * 0.05, pan=(j - 1) * 0.5)
def bass(b0, b1, g, step=0.5):
    for k in np.arange(b0, b1, step):
        bar = int(k // 4); m = ROOT[bar % 4]; d = bt(step) * 0.9
        x = (np.sin(2 * np.pi * mtof(m) * t_(d)) + 0.35 * saw(mtof(m), d, 6)) * adsr(d, .004, .05)
        place(music, lp(x, 900), bt(k), g * 0.22)
def hats(b0, b1, g):
    for k in np.arange(b0, b1, 0.25):
        v = 1.0 if (k * 4) % 2 == 1 else 0.55
        x = hp(noise(0.05), 7000) * env_exp(0.05, 0.012); place(music, x, bt(k), g * 0.09 * v, pan=0.25)
def claps(b0, b1, g):
    for k in np.arange(b0, b1, 1):
        if int(k) % 2 == 1:
            x = bp(noise(0.18), 900, 2500) * env_exp(0.18, 0.05); place(music, x, bt(k), g * 0.25, pan=-0.1)
def arp(b0, b1, g, bright=1.0):
    for k in np.arange(b0, b1, 0.25):
        bar = int(k // 4); ch = CH[bar % 4]; i = int(round(k * 4)) % 8
        m = ch[[0, 1, 2, 1, 0, 2, 1, 2][i]] + 12 * (1 + (i >= 4)); d = bt(0.25) * 0.95
        x = saw(mtof(m), d, 8) * env_exp(d, 0.06); x = lp(x, 2500 * bright)
        place(music, x, bt(k), g * 0.05, pan=0.4 * np.sin(k * 1.3))
def bell(m, at, g=1.0, d=2.5):
    t = t_(d); mod = np.sin(2 * np.pi * mtof(m) * 3.5 * t) * 2.2 * np.exp(-t / 0.5)
    x = np.sin(2 * np.pi * mtof(m) * t + mod) * np.exp(-t / 0.9); place(music, x, at, g * 0.16)
def riser(b0, b1, g):
    d = bt(b1 - b0); t = t_(d); f = 200 * (12 ** (t / d))
    x = bp(noise(d), 400, 6000) * (t / d) ** 2 * 0.6 + np.sin(2 * np.pi * np.cumsum(f) / SR) * (t / d) ** 3 * 0.3
    place(music, x, bt(b0), g)
def impact(at, g=1.0):
    d = 3.0; t = t_(d); x = np.sin(2 * np.pi * (35 + 60 * np.exp(-t * 8)) * t) * np.exp(-t / 0.9) + lp(noise(d), 300) * np.exp(-t / 0.4) * 0.6
    place(music, x, at, g * 0.5)
# hook: sub drone, heartbeat pulse, a dissonant shimmer (G against Ab)
d = bt(32); t = t_(d)
drone = np.sin(2 * np.pi * 49 * t) * 0.5 + np.sin(2 * np.pi * 98.5 * t) * 0.15
place(music, drone * np.minimum(1, t / 3) * (1 - (t > d - bt(1))), 0, 0.22)
for k in range(0, 32, 2):
    x = np.sin(2 * np.pi * 50 * t_(0.4)) * np.exp(-t_(0.4) / 0.09); place(music, x, bt(k), 0.18 + 0.2 * k / 32)
sh = sum(np.sin(2 * np.pi * mtof(m) * t + np.sin(t * 0.7 + m)) for m in (79, 80, 86)) * (np.minimum(1, t / 8)) * (1 - (t > d - bt(1)))
place(music, lp(sh, 4000), 0, 0.02)
riser(24, 31.5, 0.12)
# S1/S2 build
pad(32, 92, 1.0); bass(64, 92, 0.6, 1.0); riser(84, 92, 0.18); arp(76, 92, 0.6, 0.6)
# reveal and grump
impact(bt(96), 1.0); pad(96, 156, 0.9); bass(128, 156, 0.5, 1.0); arp(140, 156, 0.7, 0.8); riser(148, 156, 0.15)
# the drop: dance
impact(bt(160), 0.7); pad(160, 224, 0.8); bass(160, 224, 1.0); hats(168, 224, 1.0); claps(176, 224, 1.0); arp(192, 224, 0.9)
# strike = life and peak
impact(bt(244), 0.9); riser(248, 256, 0.2)
pad(244, 320, 1.0); bass(256, 320, 1.1); hats(256, 320, 1.1); claps(256, 320, 1.1); arp(256, 320, 1.1, 1.3)
for k in range(256, 320, 4):  # a counter-line on top, one note per bar
    bell([74, 75, 72, 74][(k // 4) % 4] + 12 * ((k // 16) % 2), bt(k), 0.9)
impact(bt(256), 1.3)
# ---- THE BUILD (beats 244-255.5) into THE DROP (256) ----
# loop climbs out of the dark through an opening filter, one beat at a time
for k in range(244, 256):
    f = 250 * (40 ** ((k - 244) / 11)); a, c = int(bt(k) * SR), int(bt(k + 1) * SR)
    chunk = filt(HARD[a:c + 2000], 'low', min(f, 20000))[:c - a]
    if k == 255: chunk = chunk[:int(bt(0.5) * SR)]           # cut half a beat early: the gap
    music[a:a + len(chunk)] += chunk * (0.15 + 0.3 * (k - 244) / 11)
def snare(v=1.0, pitch=1.0):
    d = 0.16; t = t_(d); body = np.sin(2 * np.pi * 190 * pitch * t) * np.exp(-t / 0.04)
    return (bp(noise(d), 1500, 9000) * np.exp(-t / 0.05) * 0.8 + body * 0.6) * v
roll = [(244, 248, 1), (248, 252, 0.5), (252, 254, 0.25), (254, 255.5, 0.125)]
for b0, b1, stp in roll:
    for k in np.arange(b0, b1, stp):
        prog = (k - 244) / 11.5
        place(music, snare(0.35 + 0.65 * prog, 1 + prog * 0.8), bt(k), 0.2)
riser(244, 255.5, 0.26)
d = bt(11.5); t = t_(d)                                        # pitch-rising saw scream
sw = saw(1, 1, 1) if False else np.sin(2 * np.pi * np.cumsum(mtof(43) * 2 ** (3 * (t / d) ** 2)) / SR)
place(music, lp(np.tanh(sw * 3), 4000) * (t / d) ** 2, bt(244), 0.10)
def crash(d=3.0):
    t = t_(d); return hp(noise(d), 4000) * np.exp(-t / 0.9)
place(music, crash(), bt(256), 0.30); place(music, crash(), bt(160), 0.25)

# outro: thinning, dawn
pad(320, 372, 0.9); bass(320, 340, 0.7, 1.0); hats(320, 336, 0.6); arp(320, 344, 0.6, 0.6)
def kick(v=1.0):
    d = 0.42; t = t_(d); f = 46 + 130 * np.exp(-t * 28)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.16)
    x += bp(noise(d), 2000, 6000) * np.exp(-t / 0.004) * 0.5   # beater click
    return np.tanh(x * 1.6) * v
for k in list(range(160, 224)) + list(range(256, 320)):
    place(music, kick(1.0), bt(k), 0.55)
for k in range(248, 255): place(music, kick(0.6 + 0.06 * (k - 248)), bt(k), 0.45)
for k in range(152, 156): place(music, kick(0.7), bt(k), 0.4)
# sign strike/off notes: rising line on strikes, falling on offs (G minor)
SCALE = [67, 69, 70, 72, 74, 75, 77, 79]
for e in EV:
    if e['type'] == 'sign_on': bell(SCALE[min(7, e.get('pitch') or 0)] + (12 if e['t'] > bt(240) else 0), e['t'], 1.2)
    if e['type'] == 'troll_on': bell(79, e['t'], 1.4); bell(86, e['t'] + 0.12, 1.0)
    if e['type'] == 'sign_off': bell(SCALE[7 - min(7, (e.get('pitch') or 0))] - 12, e['t'], 0.9)
bell(67, bt(356.5), 1.3); bell(74, bt(357), 1.0); bell(82, bt(357.5), 0.8)
# music silence bars
for s0, s1 in [(92, 96), (156, 160), (230, 244), (255.5, 256)]:
    a, c = int(bt(s0) * SR), int(bt(s1) * SR); music[a:c] *= 0.0

# ---------------- AMBIENCE ----------------
amb = buf()
rain = np.stack([hp(lp(noise(DUR + 1), 9000), 500)[:N], hp(lp(noise(DUR + 1), 9000), 500)[:N]], 1)
rain_g = curve([(0, .55), (328, .55), (372, .3)])
amb += rain * rain_g[:, None] * 0.05
rumble = lp(brown(DUR + 1), 120)[:N]; amb += np.stack([rumble, rumble], 1) * 0.08 * curve([(0, 1), (328, 1), (372, 1.6)])[:, None]
# transformer hum: follows how much is lit
lit = np.zeros(N); state = {}
for e in EV:
    if e['type'].startswith('sign_') or e['type'].startswith('troll_'):
        idk = e.get('id', 'troll'); typ = e['type'].split('_', 1)[1]
        state[idk] = {'on': 1, 'flash': 1, 'chase': 1, 'steady': 1, 'pulse': state.get(idk, 0), 'dim': .3, 'off': 0, 'crack': 0, 'drain': 0, 'die': 0}.get(typ, state.get(idk, 0))
        lit[int(e['t'] * SR):] = sum(state.values())
lit = np.convolve(lit, np.ones(4800) / 4800, mode='same')
tt = np.arange(N) / SR
hum = (np.sin(2 * np.pi * 100 * tt) + .5 * np.sin(2 * np.pi * 200 * tt) + .3 * np.sign(np.sin(2 * np.pi * 120 * tt)) * .3 + .2 * np.sin(2 * np.pi * 300 * tt))
hum = bp(hum, 80, 1500)
hl = (0.15 + lit) / 6
for s0, s1 in [(230, 243.9)]: hl[int(bt(s0) * SR):int(bt(s1) * SR)] *= 0.05
amb += np.stack([hum, hum], 1) * hl[:, None] * 0.06

# ---------------- SFX ----------------
fx = buf()
def zap(d=0.15):
    x = noise(d) * (rng.random(len(t_(d))) > 0.7) ; return bp(x, 1500, 7000) * env_exp(d, d / 3)
def buzz(d=0.35):
    t = t_(d); x = np.sign(np.sin(2 * np.pi * 120 * t)) * 0.4 + np.sin(2 * np.pi * 240 * t); return bp(x, 100, 3000) * env_exp(d, d / 2)
def ting():
    t = t_(1.2); return sum(np.sin(2 * np.pi * f * t) * np.exp(-t / dd) for f, dd in ((3150, .5), (4720, .3), (6900, .2)))
def sizzle(d=1.5): return bp(noise(d), 3000, 9000) * (rng.random(len(t_(d))) > 0.85) * env_exp(d, d / 2)
def plop():
    t = t_(0.25); f = 900 + 1200 * np.exp(-t * 30); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.05)
for e in EV:
    ty, at = e['type'], e['t']
    if ty == 'switch': place(fx, clack(1.4 + rng.random() * 0.3, 0.6), at, 0.10, pan=rng.uniform(-.2, .2))
    elif ty == 'sign_on' or ty == 'troll_on':
        for dt, v in ((0, 1), (0.12, .7), (0.22, .5)): place(fx, click(1.2, v), at + dt, 0.35)
        place(fx, buzz(0.5), at, 0.18)
    elif ty == 'sign_flash': place(fx, click(1.0, 1), at, 0.35); place(fx, buzz(0.25), at, 0.15)
    elif ty == 'sign_off': place(fx, click(0.8, 1), at, 0.3); place(fx, buzz(0.12), at, 0.08)
    elif ty == 'frag': place(fx, zap(max(0.06, e['d'])), at, 0.30, pan=rng.uniform(-.4, .4)); place(fx, buzz(min(0.3, e['d'] + .05)), at, 0.10)
    elif ty == 'cut': place(fx, hp(noise(0.02), 2500) * env_exp(0.02, 0.004), at, 0.05)
    elif ty == 'whoosh': place(fx, whoosh(0.45, 1), at - 0.15, 0.35)
    elif ty == 'land': place(fx, thump(1, 60 if e.get('hard') else 80), at, 0.5 if e.get('hard') else 0.3)
    elif ty == 'sign_crack': place(fx, ting(), at, 0.35); place(fx, sizzle(2.0), at, 0.25); place(fx, lp(noise(0.6), 2000) * env_exp(0.6, 0.15), at, 0.4)
    elif ty == 'sign_drain' or ty == 'troll_die':
        x = bp(noise(1.6), 800, 5000) * (rng.random(len(t_(1.6))) > 0.9) * np.linspace(1, 0, len(t_(1.6))); place(fx, x, at, 0.25)
        t = t_(1.2); place(fx, np.sin(2 * np.pi * np.cumsum(400 * np.exp(-t * 2)) / SR) * np.exp(-t / 0.5), at, 0.06)
    elif ty == 'splash': place(fx, bp(noise(0.12), 1000, 6000) * env_exp(0.12, 0.03), at, 0.18, pan=np.clip(e.get('x', 0) / 14, -1, 1) * .7); place(fx, click(1.6, .5), at, 0.15)
    elif ty == 'step': place(fx, clack(1.0, 0.8), at, 0.18, pan=0.3)
    elif ty == 'tick': place(fx, click(2.0, 1), at, 0.22)
    elif ty == 'drip': place(fx, plop(), at, 0.25, pan=rng.uniform(-.5, .5))
    elif ty == 'troll_off': place(fx, click(0.7, 1), at, 0.3)

# ---------------- VOICE ----------------
voice = buf()
PLACE = {'L01': 2, 'L02': 16, 'L03': 34, 'L04': 50, 'L05': 68, 'L06': 99, 'L07': 146, 'L08': 156, 'L09': 196, 'L10': 224.3,
         'L11': 235, 'L12': 262, 'L13': 296, 'L14': 326, 'L15': 348}
dur = json.load(open(f'{HERE}/voice/dur.json')); cues = []
lines = {l['id']: l['text'] for l in json.load(open(f'{HERE}/lines.json'))}
for idk, beat in PLACE.items():
    x, vsr = sf.read(f'{HERE}/voice/{idk}.wav'); x = mono(x)
    if vsr != SR: x = soxr.resample(x, vsr, SR)
    x = compress(norm(x, 0.9), thr=.25, ratio=3.5)
    # a short neon-room slap: the narrator speaks from inside the street
    wet = np.zeros(len(x) + 24000); wet[:len(x)] += x
    for dl, g in ((0.043, .18), (0.11, .1), (0.19, .06)): j = int(dl * SR); wet[j:j + len(x)] += lp(x, 3000) * g
    place(voice, wet, bt(beat), 3.0)
    cues.append({'t0': round(bt(beat), 3), 't1': round(bt(beat) + max(dur[idk] + 0.6, 1.8), 3), 'text': lines[idk]})
json.dump(cues, open(f'{HERE}/cues.json', 'w'), indent=1)

# duck music under the voice
venv = np.convolve(np.abs(voice.mean(1)), np.ones(9600) / 9600, mode='same')
duck = 1 - 0.8 * np.clip(venv / (venv.max() * 0.25 + 1e-9), 0, 1)
music *= duck[:, None]

# the gap before the drop: everything but the voice stops dead
a, c = int(bt(255.5) * SR), int(bt(256) * SR)
for x in (music, amb, fx): x[a:c] *= np.linspace(1, 0, c - a)[:, None] ** 8 * 0 + 0
music = limit(music, ceil=0.6)
# balance & write
rms = lambda x: np.sqrt((x ** 2).mean() + 1e-12)
os.makedirs(f'{HERE}/out/stems', exist_ok=True)
stems = {'music': music, 'ambiance': amb, 'vocal': voice, 'sfx': fx}
total = sum(stems.values()); pk = np.abs(total).max(); g = 0.89 / pk
for k, v in stems.items(): sf.write(f'{HERE}/out/stems/{k}.wav', (v * g).astype(np.float32), SR, subtype='FLOAT'); print(k, 'rms dB', round(20 * np.log10(rms(v * g)), 1))
sf.write(f'{HERE}/out/mix.wav', (total * g).astype(np.float32), SR, subtype='FLOAT')
print('mix written', DUR)
