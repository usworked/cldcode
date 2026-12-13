"""Score, ambience, narration and foley for AFTER HOURS, all synthesised from events.json.
Writes four separate stems (out/stems/music.wav, ambience.wav, vocal.wav, sfx.wav) and their sum out/mix.wav.
Optional: --slice T0 T1 DIR  also writes the stems + mix cut to [T0, T1) into DIR (used for per-shot / per-block renders).
The score is a cool-jazz combo at 120 bpm (one bar = 2 s): each 5-second block adds a player, until the lights go out at 50 s."""
import json, sys, os
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, fftconvolve, resample_poly

HERE = os.path.dirname(os.path.abspath(__file__))
SR = 48000
R = np.random.default_rng(4)
E = json.load(open(f'{HERE}/events.json')); DUR = E['dur']; EV = E['ev']
N = int((DUR + 1.5) * SR)
SHOTS = {e['id']: e for e in EV if e['type'] == 'shot'}
def T(sid, off=0.): return SHOTS[sid]['t'] + off
BEAT = .5

def tt(d): return np.arange(int(d * SR)) / SR
def noise(d): return R.standard_normal(int(d * SR))
def filt(x, kind, f, o=2): return sosfilt(butter(o, f, kind, fs=SR, output='sos'), x)
def nrm(x, p=1.): m = np.abs(x).max(); return x / m * p if m > 0 else x
def mtof(m): return 440 * 2 ** ((m - 69) / 12)
class Bus:
    def __init__(s): s.L = np.zeros(N); s.R = np.zeros(N)
    def add(s, x, at, g=1., pan=0.):
        i = int(at * SR)
        if i >= N or len(x) == 0: return
        if i < 0: x = x[-i:]; i = 0
        n = min(len(x), N - i); l = np.cos((pan + 1) * np.pi / 4); r = np.sin((pan + 1) * np.pi / 4)
        s.L[i:i + n] += x[:n] * g * l * 1.414; s.R[i:i + n] += x[:n] * g * r * 1.414
    def st(s): return np.stack([s.L, s.R], 1)
def reverb(x, sec=1.4, wet=.2, damp=5000):
    ir = noise(sec) * np.exp(-tt(sec) / (sec / 5)); ir = filt(ir, 'low', damp); ir /= np.sqrt((ir ** 2).sum())
    return x * (1 - wet) + fftconvolve(x, ir)[:len(x)] * wet

# ---------------- the combo ----------------
def vibes(m, d=1.2, v=1.):
    t = tt(d); f = mtof(m); trem = 1 + .25 * np.sin(2 * np.pi * 5.5 * t)
    x = (np.sin(2 * np.pi * f * t) + .25 * np.sin(2 * np.pi * f * 4 * t) * np.exp(-t / .08) + .1 * np.sin(2 * np.pi * f * 10 * t) * np.exp(-t / .02))
    return x * np.exp(-t / (d * .45)) * np.minimum(1, t / .002) * trem * v
def bass(m, d=.45, v=1.):
    t = tt(d); f = mtof(m); x = np.sin(2 * np.pi * f * t) + .5 * np.sin(4 * np.pi * f * t) + .15 * np.sin(6 * np.pi * f * t)
    return nrm(x * np.exp(-t / .22) * np.minimum(1, t / .003) + .2 * filt(noise(d), 'band', [400, 1500]) * np.exp(-t / .006)) * v
def brush(d=.35, v=1.):
    t = tt(d); return filt(noise(d), 'band', [2500, 9000]) * np.sin(np.pi * t / d) ** 1.5 * .5 * v
def tap(v=1.):
    d = .08; t = tt(d); return filt(noise(d), 'high', 5000) * np.exp(-t / .012) * v
def snap(v=1.):
    d = .06; t = tt(d); return nrm(filt(noise(d), 'band', [1500, 4500]) * np.exp(-t / .006)) * v
def bongo(f=330, v=1.):
    d = .25; t = tt(d); fr = f * (1 + .3 * np.exp(-t / .01)); return nrm(np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.exp(-t / .07)) * v
def kick(v=1.):
    d = .4; t = tt(d); return nrm(np.sin(2 * np.pi * np.cumsum(55 * (1 + 2 * np.exp(-t / .02))) / SR) * np.exp(-t / .15)) * v
def flute(notes, v=1.):
    tot = max(t + d for t, d, *_ in notes) + .6; out = np.zeros(int(tot * SR))
    for t0, d, m in notes:
        t = tt(d + .3); f = mtof(m) * (1 + .005 * np.sin(2 * np.pi * 5 * t) * np.minimum(1, t / .4)); ph = 2 * np.pi * np.cumsum(f) / SR
        x = np.sin(ph) + .18 * np.sin(2 * ph) + .25 * filt(noise(d + .3), 'band', [mtof(m) * .8, mtof(m) * 2.5])
        x *= np.minimum(1, t / .06) * np.clip((d + .25 - t) / .25, 0, 1); i = int(t0 * SR); out[i:i + len(x)] += x[:len(out) - i]
    return nrm(out) * v
def horn(ms, d=.3, v=1.):          # muted-brass stab chord
    t = tt(d + .1); x = 0
    for m in ms:
        ph = 2 * np.pi * mtof(m) * t * (1 + .003 * R.standard_normal()); x = x + np.tanh(2.5 * (np.sin(ph) + .6 * np.sin(2 * ph) + .4 * np.sin(3 * ph)))
    x = filt(x, 'band', [300, 2800]); return nrm(x * np.minimum(1, t / .015) * np.clip((d + .1 - t) / .1, 0, 1)) * v
def piano(ms, d=1.5, v=1.):
    t = tt(d); x = 0
    for m in ms:
        f = mtof(m); x = x + sum(a * np.sin(2 * np.pi * f * k * t) * np.exp(-t / (d * .4 / k)) for k, a in [(1, 1), (2, .4), (3, .2), (4, .1)])
    return nrm(x * np.minimum(1, t / .003)) * v

# ---------------- foley ----------------
def tone(f, d, tau, v=1.): t = tt(d); return np.sin(2 * np.pi * f * t) * np.exp(-t / tau) * v
def click(f=2000, v=1.): d = .04; t = tt(d); return nrm(filt(noise(d), 'band', [f * .6, f * 1.5]) * np.exp(-t / .004)) * v
def bell(f=1320, d=2.0, v=1.):
    t = tt(d); return nrm(sum(a * np.sin(2 * np.pi * f * m * t) * np.exp(-t / (d * .3 / m)) for m, a in [(1, 1), (2.76, .5), (5.4, .25), (8.9, .1)])) * v
def ring(d=.9, v=1.):
    t = tt(d); x = (np.sin(2 * np.pi * 2300 * t) + np.sin(2 * np.pi * 2850 * t)) * (np.sin(2 * np.pi * 22 * t) > 0) * ((t % .5) < .4)
    return filt(x, 'band', [1500, 4000]) * .5 * v
def swish(d=.3, f0=500, f1=3500, v=1.):
    x = noise(d); out = np.zeros_like(x); B = 600
    for i in range(0, len(x), B):
        f = f0 + (f1 - f0) * i / len(x); out[i:i + B] = filt(x[max(0, i - 3000):i + B], 'band', [f * .7, f * 1.3])[-len(x[i:i + B]):]
    return nrm(out * np.sin(np.pi * tt(d) / d)) * v
def thud(f=60, v=1.): d = .45; t = tt(d); return nrm(np.sin(2 * np.pi * np.cumsum(f * (1 + np.exp(-t / .02))) / SR) * np.exp(-t / .12) + .3 * filt(noise(d), 'low', 400) * np.exp(-t / .03)) * v
def hum(d, f=60, v=1.): t = tt(d); return (np.sin(2 * np.pi * f * t) + .5 * np.sin(4 * np.pi * f * t) + .2 * np.sin(6 * np.pi * f * t)) * v
def steps(n, gap, v=1., hard=True):
    out = np.zeros(int((n * gap + .3) * SR))
    for k in range(n):
        x = click(900 if hard else 400) * R.uniform(.6, 1); x = x + .3 * tone(110, .08, .02)[:len(x)]; i = int(k * gap * SR); out[i:i + len(x)] += x[:len(out) - i]
    return out * v
def rattle(d=.5, v=1.):
    out = np.zeros(int(d * SR))
    for k in range(int(d * 30)): c = click(R.uniform(800, 3000)); i = R.integers(0, len(out) - len(c)); out[i:i + len(c)] += c * R.uniform(.2, 1)
    return nrm(out) * v
def crack(v=1.):
    out = np.zeros(int(.6 * SR)); out[:int(.05 * SR)] += nrm(noise(.05)) * np.exp(-tt(.05) / .01)
    for k in range(12): c = click(R.uniform(1500, 5000)); i = int(R.uniform(0, .4) * SR); out[i:i + len(c)] += c * R.uniform(.2, .8)
    return nrm(out + .6 * np.pad(thud(90), (0, len(out)))[:len(out)]) * v
def heartbeat(v=1.): return np.concatenate([thud(45, 1.)[:int(.2 * SR)], np.zeros(int(.05 * SR)), thud(42, .7)[:int(.3 * SR)]]) * v

SFX = {
    'tick': lambda: (click(3500, .5), .35), 'tickloud': lambda: (np.concatenate([click(3500), np.zeros(int(.48 * SR)), click(2600)]), .7),
    'eyes': lambda: (swish(.12, 2000, 5000, .4), .25), 'creak': lambda: (filt(np.sign(np.sin(2 * np.pi * 95 * tt(.5) * (1 + .3 * np.sin(2 * np.pi * 6 * tt(.5))))), 'band', [400, 2500]) * np.sin(np.pi * tt(.5) / .5) * .5, .25),
    'needle': lambda: (tone(4200, .05, .01), .2), 'buzz': lambda: (filt(np.sign(np.sin(2 * np.pi * 120 * tt(.5))), 'band', [200, 3000]) * .3 * (R.random(int(.5 * SR)) > .2), .25),
    'tap': lambda: (click(700, .7), .5), 'ding': lambda: (bell(1320, 2.2), .55), 'stamp': lambda: (thud(80) * .6 + np.pad(click(1200), (0, SR))[:int(.45 * SR)], .5),
    'room': lambda: (np.zeros(10), 0), 'cartroll': lambda: (filt(noise(2.4), 'low', 300) * (1 + .5 * np.sin(2 * np.pi * 9 * tt(2.4))) * .6 + rattle(2.4, .2), .18),
    'squeak': lambda: (np.sin(2 * np.pi * np.cumsum(2400 + 500 * np.sin(2 * np.pi * 9 * tt(.3))) / SR) * np.sin(np.pi * tt(.3) / .3) * .4, .3),
    'doors': lambda: (filt(noise(1.0), 'band', [150, 800]) * np.sin(np.pi * tt(1.0)) * .7, .4), 'thunk': lambda: (thud(70), .5),
    'cloth': lambda: (swish(.35, 800, 2000, .5), .3), 'ring': lambda: (ring(.9), .35), 'whip': lambda: (swish(.22, 600, 5000), .45),
    'flick': lambda: (np.concatenate([click(3000), np.zeros(int(.07 * SR)), click(3000)]), .5), 'clunk': lambda: (thud(110) * .5 + np.pad(click(600), (0, SR))[:int(.45 * SR)], .6),
    'gulp': lambda: (tone(300, .12, .04) * (1 + np.sin(2 * np.pi * 30 * tt(.12))), .4),
    'typing': lambda: (steps(5, .09, .6), .4), 'papers': lambda: (swish(.45, 1500, 6000, .6), .4), 'glug': lambda: (sum(np.pad(tone(R.uniform(200, 400), .1, .03), (int(k * .12 * SR), 0)) for k in range(4)), .45) if False else (np.concatenate([tone(250 + 60 * k, .12, .04) for k in range(4)]), .45),
    'fan': lambda: (filt(noise(.5), 'band', [200, 900]) * (1 + .7 * np.sin(2 * np.pi * 25 * tt(.5))), .3), 'wind': lambda: (swish(.5, 200, 900, 1), .4),
    'ringall': lambda: (sum(np.pad(ring(.9), (int(k * .05 * SR), SR))[:int(1.2 * SR)] for k in range(6)), .45),
    'chair': lambda: (filt(np.sign(np.sin(2 * np.pi * 70 * tt(.4))), 'band', [300, 1800]) * np.exp(-tt(.4) / .15) * .6, .5),
    'crack': lambda: (crack(), .7), 'run': lambda: (steps(4, .12, .9), .5), 'button': lambda: (click(1500) + np.pad(tone(880, .2, .05), (0, 0))[:int(.04 * SR)], .7),
    'spin': lambda: (np.sin(2 * np.pi * np.cumsum(np.linspace(300, 2400, int(SR))) / SR) * .25, .4), 'step': lambda: (steps(2, .4, .8, False), .5),
    'shadow': lambda: (filt(noise(1.0), 'low', 200) * np.linspace(0, 1, SR) ** 2 * 3, .5), 'thud': lambda: (thud(55), .8),
    'off': lambda: (thud(40) * .9 + np.pad(click(800), (0, SR))[:int(.45 * SR)], .9), 'breath': lambda: (filt(noise(.7), 'band', [400, 2500]) * np.sin(np.pi * tt(.7) / .7) ** 2 * .6, .5),
    'click': lambda: (click(2500), .8), 'steps': lambda: (steps(3, .16, .7, False), .4), 'kneel': lambda: (swish(.4, 400, 1200, .5) + np.pad(thud(80, .3), (0, int(SR * .4) - int(.45 * SR)))[:int(.4 * SR)] if False else swish(.4, 400, 1200, .5), .4),
    'hug': lambda: (swish(.6, 300, 1200, .5), .45), 'iris': lambda: (swish(1.5, 3000, 300, .3), .25),
}
for k in range(10): SFX[f'pip{k}'] = (lambda k=k: (np.zeros(10), 0))     # counting is scored in the music stem

def main():
    mus, amb, voc, fx = Bus(), Bus(), Bus(), Bus()
    SIL = T('D1')       # 50 s: the lights go out, hard silence
    BACK = T('F1')      # 55 s: the flashlight
    # ---------- AMBIENCE: office air + fluorescent hum, thinning into dread; the city at the window ----------
    amb.add(nrm(filt(noise(SIL), 'low', 250)) * .25 + hum(SIL, 60, .04), 0, 1.)
    h = hum(T('R3c', .9) - T('T1'), 120, .05); amb.add(h, T('T1'), 1.)
    amb.add(nrm(filt(noise(DUR - BACK), 'low', 300)) * .18, BACK, 1.)
    amb.add(nrm(filt(noise(DUR - T('Z1')), 'band', [200, 900])) * .12, T('Z1'), 1., .3)
    for k in range(6): amb.add(tone(R.uniform(300, 500), 1.2, .5, .03) * np.sin(np.pi * tt(1.2) / 1.2), T('Z1', R.uniform(0, 9)), 1., R.uniform(-.8, .8))   # far traffic
    # ---------- MUSIC ----------
    # D-minor walking line, one note per beat
    walk = [50, 53, 55, 57, 58, 57, 55, 53, 50, 52, 53, 55, 57, 55, 53, 52]
    def layer(t0, t1, b):
        for k in range(int(round((t1 - t0) / BEAT))):
            at = t0 + k * BEAT; i = int(round(at / BEAT))
            if b == 1:          # hook: only a held bass pedal + vibes cluster on the bars, a clock pulse
                if k % 4 == 0: mus.add(bass(38, 1.0, .9), at, .55)
                if k % 4 == 0: mus.add(vibes(74 + (k // 4) % 2, 1.8), at + .25, .25, .3)
                continue
            if b >= 2: mus.add(bass(walk[i % 16] - 12, .45), at, .6, -.1)
            if b >= 2: mus.add(brush(.3, .8 + .2 * (k % 2)), at, .18 + .02 * b, .2)
            if b >= 3 and k % 2 == 1: mus.add(tap(.8), at, .22, .3)
            if b >= 3 and k % 4 == 0: mus.add(vibes([62, 65, 69, 72][(i // 4) % 4], 1.6), at, .22, .35); mus.add(vibes([65, 69, 72, 76][(i // 4) % 4], 1.6), at, .16, .4)
            if b >= 4 and k % 2 == 1: mus.add(snap(), at, .25, -.4)
            if b >= 6: mus.add(bongo(330 if k % 2 else 250), at + .25, .22, -.5)
            if b >= 7: mus.add(tap(.6), at + .25, .18, .3)
            if b >= 8 and k % 2 == 0: mus.add(kick(), at, .35)
            if b >= 8 and k % 4 == 3: mus.add(horn([62, 65, 68, 72], .25), at + .25, .32, .1)
            if b >= 9: mus.add(bongo(400, .8), at + .125, .18, -.6); mus.add(bongo(300, .7), at + .375, .16, -.6)
            if b >= 10 and k % 2 == 1: mus.add(horn([61 + (i % 4), 64 + (i % 4), 67 + (i % 4)], .2), at, .3, .1)
    starts = sorted({e['block']: e['t'] for e in reversed(EV) if 'block' in e}.items())
    bt = {b: t for b, t in starts}
    for b in range(1, 11): layer(bt[b], bt[b + 1] if b < 10 else SIL, b)
    # flute: enters at Rule two, rising, then shrieking
    mus.add(flute([(0, .9, 69), (1, .4, 72), (1.5, 1.4, 70)], .9), bt[5] + .5, .2, -.3)
    mus.add(flute([(0, .4, 74), (.5, .4, 72), (1, .4, 70), (1.5, 1.5, 69)], .9), bt[6] + 2.5, .2, -.3)
    mus.add(flute([(k * .25, .22, 69 + k) for k in range(18)], 1.), bt[9] + .5, .22, -.3)
    mus.add(flute([(k * .25, .22, 81 + (k % 2)) for k in range(16)], 1.), bt[10] + .5, .2, -.3)
    # the hard cut: everything stops dead at SIL
    for b_ in (mus,): b_.L[int(SIL * SR):] = 0; b_.R[int(SIL * SR):] = 0
    # the count: a single high vibes note per number, rising a scale; then only a heartbeat
    for k in range(10): mus.add(vibes([62, 64, 65, 67, 69, 70, 72, 74, 76, 77][k], .5), T(f'D{k + 2}'), .3, -.3 + k * .06)
    for k in range(2): mus.add(heartbeat(), T('D12', k * .45), .5)
    # resolution: vibes + soft bass from the flashlight, piano + flute melody at the hug, full combo gentle at the window
    for k in range(int((T('G1') - BACK) / 1.0)): mus.add(vibes([62, 69, 65, 72][k % 4], 1.6, .8), BACK + .4 + k, .16, .3)
    mus.add(bass(38, 2.0), T('F3'), .45)
    mel = [(0, .9, 74), (1, .5, 72), (1.5, 1.5, 69), (3, .5, 67), (3.5, .5, 69), (4, 1.8, 65), (6, .5, 67), (6.5, .5, 69), (7, 2, 72)]
    mus.add(flute(mel, .9), T('G1', .1), .22, -.2)
    for k, ch in enumerate([[50, 57, 62, 65], [46, 57, 62, 65], [43, 55, 62, 65], [45, 55, 61, 64], [50, 57, 62, 66]]): mus.add(piano(ch, 2.2), T('G1') + k * 2, .2, .1)
    # window: slow swing in D major, ending on a held major 9 chord
    t0 = T('Z1')
    for k in range(int((T('Z2', 2.4) - t0) / BEAT)):
        at = t0 + k * BEAT; mus.add(bass([50, 54, 57, 59, 57, 54, 52, 49][k % 8] - 12, .45, .8), at, .4); mus.add(brush(.3, .7), at, .12, .2)
        if k % 4 == 0: mus.add(vibes([66, 69, 73, 76][(k // 4) % 4], 1.8, .9), at, .18, .35)
    mus.add(flute([(0, 1, 78), (1, .5, 76), (1.5, 2, 74), (4, .5, 71), (4.5, .5, 73), (5, 3, 74)], .8), t0 + 2.4, .18, -.2)
    mus.add(piano([50, 57, 62, 66, 69, 76], 4.5), T('Z2', 2.4), .28); mus.add(vibes(81, 4, .8), T('Z2', 2.4), .2, .4)
    # ---------- SFX ----------
    for e in EV:
        if e['type'] in SFX:
            x, g = SFX[e['type']]()
            fx.add(np.asarray(x, float), e['t'], g, R.uniform(-.3, .3))
    # ---------- VOCAL ----------
    for e in EV:
        if e['type'] != 'line': continue
        x, sr = sf.read(f"{HERE}/voice/{e['id']}.wav", dtype='float32')
        if x.ndim > 1: x = x.mean(1)
        x = resample_poly(x, SR, sr); x = np.tanh(x / np.abs(x).max() * 1.8) / np.tanh(1.8)
        x = filt(x, 'high', 80); x = reverb(np.concatenate([x, np.zeros(SR // 2)]), .6, .08, 6000)
        voc.add(x, e['t'], 1.1)
    # ---------- balance: music ducks ~8 dB under the voice ----------
    v = np.abs(voc.L) + np.abs(voc.R); envv = np.convolve(v, np.ones(4800) / 4800, 'same'); duck = 1 - .82 * np.clip(envv / (envv.max() * .25 + 1e-9), 0, 1)
    duck = np.convolve(duck, np.ones(9600) / 9600, 'same')
    for b_ in (mus, amb): b_.L *= duck; b_.R *= duck
    fx.L *= .6 + .4 * duck; fx.R *= .6 + .4 * duck
    mus.L = reverb(mus.L, 1.2, .16); mus.R = reverb(mus.R, 1.25, .16)
    i = int(SIL * SR); mus.L[i:int(T('D2') * SR)] = 0; mus.R[i:int(T('D2') * SR)] = 0   # keep the black truly silent (no reverb tail)
    stems = {'music': mus.st() * .9, 'ambience': amb.st() * .8, 'vocal': voc.st(), 'sfx': fx.st() * .7}
    total = sum(stems.values()); g = .89 / np.abs(total).max()
    os.makedirs(f'{HERE}/out/stems', exist_ok=True)
    for k, x in stems.items(): sf.write(f'{HERE}/out/stems/{k}.wav', (x * g).astype('float32'), SR)
    sf.write(f'{HERE}/out/mix.wav', (total * g).astype('float32'), SR)
    for k, x in stems.items(): print(k, 'rms dB', round(20 * np.log10(np.sqrt(((x * g) ** 2).mean()) + 1e-9), 1))

def slice_(t0, t1, out):
    os.makedirs(out, exist_ok=True)
    for k in ('music', 'ambience', 'vocal', 'sfx', 'mix'):
        src = f'{HERE}/out/stems/{k}.wav' if k != 'mix' else f'{HERE}/out/mix.wav'
        x, sr = sf.read(src); sf.write(f'{out}/{k}.wav', x[int(t0 * sr):int(t1 * sr)], sr)

if __name__ == '__main__':
    if len(sys.argv) > 1 and sys.argv[1] == '--slice': slice_(float(sys.argv[2]), float(sys.argv[3]), sys.argv[4])
    else: main()
