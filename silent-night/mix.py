"""Score, ambience, narration and foley for SILENT NIGHT, all synthesised from events.json.
Writes four separate stems (out/stems/music.wav, ambience.wav, vocal.wav, sfx.wav) and their sum out/mix.wav.
Optional: --slice T0 T1 DIR  also writes the stems + mix cut to [T0, T1) into DIR (used for per-shot / per-block renders).
The score: a family-choir 'Silent Night' (Gruber, public domain), a sneaky detective vamp, a frantic polka, 'Deck the Halls' at the end."""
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

# ---------------- carol voices, organ, bells ----------------
def voice(notes, v=1., vowel='ah', vib=.012, bright=1.):
    """notes: (t, dur, midi). A sung line: saw + formant filters + vibrato."""
    F_ = {'ah': [(750, 1.), (1200, .6), (2600, .25)], 'oo': [(350, 1.), (800, .35), (2400, .1)]}[vowel]
    tot = max(t + d for t, d, _ in notes) + .5; out = np.zeros(int(tot * SR))
    for t0, d, m in notes:
        t = tt(d + .25); f = mtof(m) * (1 + vib * np.sin(2 * np.pi * 5.3 * t + R.random() * 6) * np.minimum(1, t / .3))
        saw = 2 * ((np.cumsum(f) / SR) % 1) - 1
        x = sum(a * filt(saw, 'band', [fc * .8, fc * 1.2]) for fc, a in F_) + .15 * filt(saw, 'low', 400)
        x *= np.minimum(1, t / .07) * np.clip((d + .2 - t) / .2, 0, 1); i = int(t0 * SR); out[i:i + len(x)] += x[:len(out) - i]
    return nrm(out) * v
def organ(ms, d, v=1.):
    t = tt(d); x = sum(np.sin(2 * np.pi * mtof(m) * k * t) * a for m in ms for k, a in [(1, 1), (2, .5), (4, .25), (.5, .4)])
    return nrm(x * np.minimum(1, t / .05) * np.clip((d - t) / .1, 0, 1)) * v
def sleigh(d, v=1.):
    out = np.zeros(int(d * SR))
    for k in range(int(d * 8)):
        c = sum(np.sin(2 * np.pi * f * tt(.15)) for f in (R.uniform(5000, 7000), R.uniform(7000, 9000))) * np.exp(-tt(.15) / .03); i = int(k / 8 * SR + R.uniform(0, .02) * SR); out[i:i + len(c)] += c[:len(out) - i]
    return out * v * .3
def fart(d=1.0, f0=85, v=1.):
    t = tt(d); f = f0 * (1 + .25 * np.sin(2 * np.pi * 7 * t) + .1 * R.standard_normal(len(t)).cumsum() / np.sqrt(len(t)) * 30) * (1 + .4 * (t / d))
    ph = np.cumsum(f) / SR; saw = 2 * (ph % 1) - 1
    flutter = (np.abs(np.sin(2 * np.pi * np.cumsum(18 + 14 * np.sin(2 * np.pi * 1.5 * t)) / SR)) ** .4)
    x = filt(np.tanh(3 * saw), 'band', [60, 900]) * flutter + .25 * filt(noise(d), 'band', [200, 1200]) * flutter
    a = np.minimum(1, t / .02) * np.clip((d - t) / .08, 0, 1) * (1 - .3 * t / d)
    return nrm(x * a) * v

# Silent Night (Gruber, 1818, public domain): (beats, midi) in C. 3/4.
SN = [(1.5, 67), (.5, 69), (1, 67), (3, 64), (1.5, 67), (.5, 69), (1, 67), (3, 64), (2, 74), (1, 74), (3, 71), (2, 72), (1, 72), (3, 67),
      (2, 69), (1, 69), (1.5, 72), (.5, 71), (1, 69), (1.5, 67), (.5, 69), (1, 67), (3, 64)]
ENDING = [(1.5, 72), (.5, 67), (1, 64), (1.5, 67), (.5, 65), (1, 62), (6, 60)]
CH = {64: [48, 55, 60], 67: [48, 55, 64], 69: [53, 57, 60], 74: [43, 55, 59], 71: [43, 55, 62], 72: [48, 55, 64], 65: [43, 53, 59], 62: [43, 53, 59], 60: [36, 52, 55]}
def carol(bus, t0, mel, beat, stop=None, g=1.):
    t = t0; notes = []
    for b, m in mel:
        notes.append((t - t0, b * beat, m)); t += b * beat
    lead = voice(notes, 1.) * .6 + voice([(a, d, m - 12) for a, d, m in notes], .8, 'oo') * .3 + voice([(a, d, m - 3 if m in (64, 69, 71, 74) else m - 4) for a, d, m in notes], .7, 'oo') * .25
    bus.add(lead, t0, .5 * g)
    for a, d, m in notes:
        if d >= beat * .99: bus.add(organ(CH.get(m, [48, 55, 60]), d + .05, .8), t0 + a, .2 * g)
    if stop: bus.L[int(stop * SR):int((stop + 30) * SR)] *= 0 if False else 1
    return t
def cut(bus, at, until=None):
    i, j = int(at * SR), int((until or DUR + 1) * SR); bus.L[i:j] = 0; bus.R[i:j] = 0

SFX = {
    'fart': lambda: (fart(1.0, 80), 1.0), 'pft': lambda: (fart(.45, 140), 1.4), 'freeze': lambda: (np.zeros(10), 0),
    'eyes': lambda: (swish(.12, 2000, 5000, .4), .3), 'stamp': lambda: (thud(80) * .6 + np.pad(click(1200), (0, SR))[:int(.45 * SR)], .5),
    'tick': lambda: (click(3500), .3), 'squelch': lambda: (filt(noise(.3), 'low', 500) * np.sin(np.pi * tt(.3) / .3) * (1 + np.sin(2 * np.pi * 30 * tt(.3))), .5),
    'shake': lambda: (swish(.6, 600, 1500, .5), .3), 'switch': lambda: (np.concatenate([click(2500), np.zeros(int(.5 * SR)), click(1800)]), .7),
    'eh': lambda: (voice([(0, .5, 50)], 1., 'ah', .03) * np.linspace(1, .6, int(1.0 * SR))[:len(voice([(0, .5, 50)]))], .3),
    'squeak': lambda: (np.sin(2 * np.pi * np.cumsum(2400 + 500 * np.sin(2 * np.pi * 9 * tt(.3))) / SR) * np.sin(np.pi * tt(.3) / .3) * .4, .3),
    'ding': lambda: (bell(1760, 1.5), .4), 'wag': lambda: (np.concatenate([swish(.15, 800, 1600, .6) for _ in range(5)]), .35),
    'whimper': lambda: (np.sin(2 * np.pi * np.cumsum(np.linspace(900, 600, int(.6 * SR))) / SR) * np.sin(np.pi * tt(.6) / .6) * .5, .3),
    'gas': lambda: (filt(noise(1.6), 'low', 300) * np.sin(np.pi * tt(1.6) / 1.6) * 2, .35), 'sizzle': lambda: (filt(noise(.5), 'high', 3000) * np.exp(-tt(.5) / .2), .4),
    'poof': lambda: (swish(.3, 2000, 300, 1), .5), 'wilt': lambda: (np.sin(2 * np.pi * np.cumsum(np.linspace(700, 200, int(.6 * SR))) / SR) * np.sin(np.pi * tt(.6) / .6) * .5, .35),
    'droop': lambda: (np.sin(2 * np.pi * np.cumsum(np.linspace(500, 150, int(.6 * SR))) / SR) * np.sin(np.pi * tt(.6) / .6) * .5, .35),
    'whip': lambda: (swish(.2, 600, 5000), .4), 'hit': lambda: (thud(70) + np.pad(horn([55, 61, 66], .3), (0, SR))[:int(.45 * SR)] * .5, .6), 'gulp': lambda: (tone(300, .12, .04) * (1 + np.sin(2 * np.pi * 30 * tt(.12))), .5),
    'slam': lambda: (piano([36, 37, 42, 43, 48, 49, 54, 60, 61, 66], 2.5) * .9 + np.pad(thud(60), (0, 3 * SR))[:int(2.5 * SR)], .85),
    'windowopen': lambda: (filt(np.sign(np.sin(2 * np.pi * 80 * tt(.4))), 'band', [300, 1800]) * np.exp(-tt(.4) / .15) * .6, .5),
    'blizzard': lambda: (swish(2.0, 300, 1500, 1) + sleigh(2.0, .4), .5), 'wink': lambda: (bell(2640, 1.0) * .6 + np.pad(click(4000), (0, SR))[:SR], .5),
    'iris': lambda: (swish(1.5, 3000, 300, .3), .2), 'hum': lambda: (np.zeros(10), 0),
}

def main():
    mus, amb, voc, fx = Bus(), Bus(), Bus(), Bus()
    # ---------- AMBIENCE: a warm living room: fire crackle, the clock; snow wind after the window ----------
    amb.add(nrm(filt(noise(DUR), 'low', 220)) * .18, 0, 1.)
    cr = np.zeros(int(DUR * SR))
    for k in range(int(DUR * 7)): c = click(R.uniform(1500, 4000), R.uniform(.05, .4)); i = R.integers(0, len(cr) - len(c)); cr[i:i + len(c)] += c
    amb.add(cr, 0, .25, -.5)
    for k in range(int(DUR)): amb.add(click(3000, .25), k + .0, .3, .6)   # the mantel clock
    ow = T('D18'); amb.add(nrm(filt(noise(DUR - ow), 'band', [250, 900])) * np.linspace(1, .4, int((DUR - ow) * SR)) * .35, ow, 1., .2)
    # ---------- MUSIC ----------
    # OPEN: "Silent night, holy night, all is calm" — cut dead by the fart (A7)
    beat = 1 / 3
    carol(mus, .15, SN[:12], beat, g=2.2)
    cut(mus, T('A7', .05))
    # SUSPECTS: a sneaky detective vamp, 100 bpm minor pizzicato bass + brushes + reed sting per suspect
    t0, t1 = T('B7', 1.0), T('D1'); bt = .6
    line = [45, 48, 52, 51, 50, 48, 47, 44]
    for k in range(int((t1 - t0) / bt)):
        at = t0 + k * bt; mus.add(bass(line[k % 8] - 12, .3), at, .55, -.1); mus.add(brush(.25, .7), at, .14, .3)
        if k % 2: mus.add(snap(), at, .18, -.4)
        if k % 8 == 6: mus.add(vibes(81, .8, .7), at, .12, .4)
    for sid in ('C1', 'C2', 'C3', 'C4'):
        mus.add(horn([57, 60, 64], .2), T(sid), .3); mus.add(horn([56, 59, 63], .5), T(sid, .25), .3)
        mus.add(flute([(0, .3, 69), (.35, .3, 72), (.7, .6, 68)], .9), T(sid + 'i', .1), .18, -.3)
    cut(mus, T('D1') - .02, T('D1'))
    # CHAOS: a frantic polka in A minor, 160 bpm, every instrument at once
    t0, t1 = T('D1'), T('D16'); bt = .375
    for k in range(int((t1 - t0) / bt)):
        at = t0 + k * bt; mus.add(kick(), at, .35) if k % 2 == 0 else mus.add(snap(1.), at, .3)
        mus.add(bass([45, 52][k % 2] - 12 + (5 if (k // 8) % 2 else 0), .25), at, .5)
        if k % 2: mus.add(horn([69, 72, 76] if (k // 8) % 2 == 0 else [74, 77, 81], .15), at, .25, .1)
    mus.add(flute([(k * .1875, .17, [81, 83, 84, 86, 84, 83][k % 6] + (k // 12)) for k in range(int((t1 - t0 - .5) / .1875))], 1.), t0 + .2, .14, -.3)
    cut(mus, T('D16'), T('D18'))
    # the window: sleigh bells and a celesta breath of air
    mus.add(sleigh(2.0, 1.), T('D18', .1), .5, .3)
    for k, m in enumerate([84, 79, 76, 72]): mus.add(vibes(m, 1.2, .8), T('D18', .2 + k * .25), .14, .4)
    # ENCORE: "sleep in heavenly peace" — the held final C… and a second, smaller verse
    end = carol(mus, T('E1', .05), ENDING, .4, g=2.2)
    cut(mus, T('E5', 1.25) + .02, T('F2'))
    # GRANDMA: she alone carries on, a wobbly soprano "holy night" over a soft organ
    gnotes = [(0, .6, 67), (.6, .2, 69), (.8, .4, 67), (1.2, 1.4, 64)]
    mus.add(voice(gnotes, 1., 'ah', .035) * .7, T('F2', .3), .35, -.1); mus.add(organ([48, 55, 64], 2.5, .6), T('F2', .3), .12)
    mus.add(voice([(0, .6, 74), (.6, .3, 74), (.9, 1.3, 71)], 1., 'ah', .04) * .7, T('F3', .2), .32, -.1)
    # end card: "Deck the Halls" (traditional Welsh, public domain) on bells + horns + sleigh bells, closing on a big C chord
    dk = [(.75, 79), (.25, 77), (.5, 76), (.5, 74), (.5, 72), (.5, 74), (.5, 76), (.5, 72)]
    t = T('F4', .05); notes = []
    for b, m in dk: notes.append((t - T('F4', .05), b * .25, m)); t += b * .25
    mus.add(flute(notes, 1.) * .7, T('F4', .05), .3); [mus.add(bell(mtof(m), .8), T('F4', .05) + a, .12, .3) for a, d, m in notes]
    mus.add(horn([60, 64, 67, 72], 1.2), T('F4', 1.1), .35); mus.add(sleigh(1.6), T('F4', .1), .5, -.3); mus.add(kick(), T('F4', 1.1), .4)
    # ---------- SFX ----------
    for e in EV:
        if e['type'] in SFX:
            x, g = SFX[e['type']](); fx.add(np.asarray(x, float), e['t'], g, R.uniform(-.3, .3))
    # ---------- VOCAL ----------
    for e in EV:
        if e['type'] != 'line': continue
        x, sr = sf.read(f"{HERE}/voice/{e['id']}.wav", dtype='float32')
        if x.ndim > 1: x = x.mean(1)
        x = resample_poly(x, SR, sr); x = np.tanh(x / np.abs(x).max() * 1.8) / np.tanh(1.8)
        x = filt(x, 'high', 80); x = reverb(np.concatenate([x, np.zeros(SR // 2)]), .5, .06, 6000)
        voc.add(x, e['t'], 1.1)
    # ---------- balance: music ducks under the narrator ----------
    v = np.abs(voc.L) + np.abs(voc.R); envv = np.convolve(v, np.ones(4800) / 4800, 'same'); duck = 1 - .6 * np.clip(envv / (envv.max() * .25 + 1e-9), 0, 1)
    duck = np.convolve(duck, np.ones(9600) / 9600, 'same')
    for b_ in (mus, amb): b_.L *= duck; b_.R *= duck
    fx.L *= .6 + .4 * duck; fx.R *= .6 + .4 * duck
    mus.L = reverb(mus.L, 1.3, .18); mus.R = reverb(mus.R, 1.35, .18)
    for a_, b2 in ((T('A7', .05), T('A8', .9)), (T('E5', 1.25) + .02, T('E5', 1.6))): cut(mus, a_, b2)   # no reverb tail into the frozen beats
    stems = {'music': mus.st() * .9, 'ambience': amb.st() * .8, 'vocal': voc.st(), 'sfx': fx.st() * .8}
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
