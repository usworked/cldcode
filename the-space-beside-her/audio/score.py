"""The score: original, from the film's cue map (120 BPM, D Hijaz / D minor).
Tuned percussion (marimba, vibraphone, glockenspiel, kalimba, hang), frame drum, a synthesized ney (reed flute),
bowed vibraphone pads and a music box. Returns a stereo float32 buffer for the whole film; the mixer slices it."""
import sys, os
import numpy as np
LIB = os.environ['LIB']; sys.path.insert(0, LIB)
from core.audio import sampler as S, pluck as PL
from core.audio.sfx import SR, add
from scipy.signal import butter, sosfilt

BEAT = .5
_R = np.random.default_rng(5)


def lp(x, f, o=2): return sosfilt(butter(o, f, 'low', fs=SR, output='sos'), x)
def bp(x, lo, hi, o=2): return sosfilt(butter(o, [lo, hi], 'band', fs=SR, output='sos'), x)
def hz(m): return 440 * 2 ** ((m - 69) / 12)


# the lullaby (beats, midi, beats) — A D C Bb A | G Bb A G F# | G A Bb C D | Eb D C Bb A
THEME = [(0, 69, 1), (1, 74, 1), (2, 72, .5), (2.5, 70, .5), (3, 69, 1),
         (4, 67, 1), (5, 70, .5), (5.5, 69, .5), (6, 67, 1), (7, 66, 1),
         (8, 67, 1), (9, 69, 1), (10, 70, .5), (10.5, 72, .5), (11, 74, 1),
         (12, 75, .5), (12.5, 74, .5), (13, 72, .5), (13.5, 70, .5), (14, 69, 2)]
THEME_END = THEME[:-1] + [(14, 69, .75), (14.75, 66, .25), (15, 74, 2.5)]   # resolves up to D


def ney(notes, t0=0.0, beat=BEAT, breath=.25, seed=0):
    """A reed flute: notes [(beat, midi, beats, bend_semitones)] → mono, breathy, with vibrato and bends."""
    end = max(b + d for b, m, d, *_ in notes) * beat + 1.0
    n = int(end * SR); f0 = np.zeros(n); amp = np.zeros(n)
    for b, m, d, *rest in notes:
        bend = rest[0] if rest else 0
        s, e = int(b * beat * SR), int((b + d) * beat * SR)
        L = e - s; t = np.arange(L) / SR
        curve = hz(m) * 2 ** ((bend * np.clip(t / max(d * beat * .6, .05), 0, 1) ** 2) / 12)
        vib = 1 + .006 * np.sin(2 * np.pi * 5.1 * t) * np.clip((t - .25) / .3, 0, 1)
        f0[s:e] = curve * vib
        a = np.minimum(1, t / .12) * np.minimum(1, (L / SR - t) / .15)
        amp[s:e] = np.maximum(amp[s:e], a)
    nz = np.nonzero(f0)[0]
    if len(nz): f0 = np.interp(np.arange(n), nz, f0[nz])
    ph = np.cumsum(f0 / SR) * 2 * np.pi
    tone = np.sin(ph) + .28 * np.sin(2 * ph + .3) + .12 * np.sin(3 * ph + .7) + .05 * np.sin(4 * ph)
    R = np.random.default_rng(seed)
    air = bp(R.standard_normal(n), 900, 5000) * .5 + bp(R.standard_normal(n), 300, 1200) * .3
    x = (tone * (1 - breath) + air * breath * (.6 + .4 * np.abs(np.sin(ph / 2)))) * amp
    x = lp(x, 4500)
    return x.astype(np.float32) * .3


def drone(d, m=38, gain=1.0):
    n = int(d * SR); t = np.arange(n) / SR
    f = hz(m)
    x = np.sin(2 * np.pi * f * t) + .5 * np.sin(2 * np.pi * 2 * f * t + .4) + .25 * np.sin(2 * np.pi * 3 * f * t + 1.1)
    x *= 1 + .15 * np.sin(2 * np.pi * .3 * t)
    e = np.minimum(1, t / 1.5) * np.minimum(1, (d - t) / 1.5)
    return (x * e * gain * .12).astype(np.float32)


def tape_stop(buf, t0, d=.7):
    """Varispeed the music from t0 down to a stop over d seconds; silence after."""
    s = int(t0 * SR); n = int(d * SR)
    if s + n >= len(buf): return buf
    u = np.arange(n) / n
    rate = (1 - u) ** 1.6
    pos = np.cumsum(rate)             # source positions in samples, relative to s
    src = buf[s:s + n + 2].copy()
    out = np.zeros((n, 2), np.float32)
    for c in range(2): out[:, c] = np.interp(pos, np.arange(len(src)), src[:, c])
    out = np.stack([lp(out[:, c], 6000, 1) for c in range(2)], 1) * (1 - u[:, None] ** 2)[:, :1]
    buf[s:s + n] = out
    return buf


def render(dur, ev):
    """ev: the film's events (for the lights-on notes, the bells and the bead notes)."""
    E = []   # sampler events (t, inst, pitch, dur, vel, pan[, gain])
    def note(t, inst, p, d, v, pan=0, g=1.0): E.append((t, inst, p, d, v, pan, g))
    def hit(t, inst, var, v, pan=0, g=1.0): E.append((t, inst, var, None, v, pan, g))
    S.seed(42)
    # ——— HOOK (0–8): a bowed cluster swelling into the cut at 7.3 ———
    for p, pan in [(62, -.4), (63, .4), (69, 0), (74, .2)]: note(.5, 'vibraphone_bowed', p, 6.7, .35, pan, .8)
    # ——— FAJR (8–24) ———
    note(8.0, 'glockenspiel', 'A6', 3.5, .55, .1, .9)
    kal = [62, 69, 65, 69]
    for i in range(int((24 - 10) / .25)):
        t = 10 + i * .25
        if 19.4 < t < 20.6: continue          # make room for her humming
        v = .32 + .1 * (i % 4 == 0)
        note(t, 'kalimba', kal[i % 4] + (12 if (i // 16) % 2 and i % 4 == 2 else 0), .4, v, -.3 + .15 * (i % 4), 1.0)
    for t, p in [(12, 'D4'), (13.5, 'A4'), (15, 'C5'), (16, 'D4'), (17.5, 'A4'), (19, 'F4'), (21, 'D4'), (22.5, 'A4')]: note(t, 'hang', p, 2, .45, .3, 1.1)
    mar = [74, 77, 81, 77, 74, 72, 69, 72]
    for i in range(int((24 - 16) / .125)):
        t = 16 + i * .125
        if 19.4 < t < 20.6: continue
        k = (t - 16) / 8
        if i % 2 and t < 20.5: continue
        note(t, 'marimba', mar[i % 8], .2, .22 + .2 * k, .35, .7)
    # ——— DHUHR (24–42) ———
    A = [62, 69, 74, 69, 65, 69, 74, 69, 67, 70, 74, 70, 66, 69, 74, 69]
    for i in range(int((42 - 24) / .125)):
        t = 24 + i * .125
        if 28.0 <= t < 30.0 and i % 2: continue            # under the call
        if 33.0 <= t < 35.0 and i % 4: continue            # her prayer: thin
        if 35.0 <= t < 37.0: continue                      # the frantic wudu has its own stabs
        if 37.0 <= t < 39.0: continue                      # two clocks: own texture
        if t >= 40.4: continue                             # the wince
        note(t, 'marimba', A[i % 16], .18, .34 + .08 * (i % 4 == 0), -.35, .9)
        tb = 24 + i * .125 * 1.012                         # a second marimba, phasing
        if tb < 33 or 39 <= tb < 40.4: note(tb, 'marimba', A[(i + 2) % 16] + 12, .15, .2, .45, .6)
    for b in range(int((40.4 - 24) / .5)):
        t = 24 + b * .5
        if 35 <= t < 39 or 28 <= t < 30: continue
        if b % 2 == 0: hit(t, 'frame_drum', 'large', .55, -.1)
        else: hit(t + .25, 'frame_drum', 'small', .35, .15)
        if b % 4 == 3: hit(t + .375, 'frame_drum', 'hand', .3, .2)
    for i in range(8):   # the frantic wudu: a stab on every 8th
        t = 35 + i * .25
        hit(t, 'frame_drum', 'large', .7, 0)
        for p in (62, 65, 69): note(t, 'marimba', p + 12 * (i % 2), .15, .6, (p - 65) * .1)
    for i in range(16):  # two clocks: the boy's 16ths high, her bowed chord
        note(37 + i * .125, 'marimba', [81, 79, 77, 76][i % 4], .1, .32, .5, .7)
    for p in (62, 65, 69): note(37, 'vibraphone_bowed', p, 2.0, .4, -.3, .9)
    note(40.45, 'marimba', 'D3', 1.5, .5, 0)
    note(41.2, 'glass', 'A5', 1.5, .3, .2, .7)
    # ——— ASR (42–58) ———
    arp = [86, 89, 93, 96, 82, 86, 89, 93]
    for i in range(int((55 - 42) / .25)):
        t = 42 + i * .25
        if 46.5 <= t < 49.5 and i % 2: continue
        if t >= 49 and i % 2: continue
        note(t, 'glockenspiel', arp[i % 8], .5, .22 + .06 * (i % 8 == 0), .4 * np.sin(i * .7), .7)
    for t, ch in [(42, (62, 65, 69)), (44, (58, 62, 65)), (46, (60, 64, 67)), (48, (62, 65, 69)), (50, (58, 62, 65)), (52, (55, 62, 67)), (54, (57, 61, 64))]:
        for p in ch: note(t, 'vibraphone', p, 1.8, .3, (p - 62) * .05, .8)
    for p in (62, 69, 76): note(49, 'vibraphone_bowed', p, 6.0, .3, 0, .8)
    note(52.3, 'glass', 'D6', 1.2, .35, .2, .7); note(52.65, 'glass', 'A5', 1.2, .3, -.2, .7)
    # the riser 55–58: repeated D5, accelerating, with a rising glockenspiel line
    t = 55.0; k = 0
    while t < 58.0:
        u = (t - 55) / 3; note(t, 'marimba', 74 + (12 if k % 2 else 0), .1, .25 + .45 * u, .2 * np.sin(k), .9)
        t += .25 * (1 - u) + .0625 * u; k += 1
    for i, p in enumerate([62, 63, 66, 67, 69, 70, 72, 74, 75, 78, 79, 81]): note(55 + i * .25, 'glockenspiel', p + 24, .4, .3 + i * .03, .3, .8)
    # ——— MAGHRIB (58–74) ———
    for i in range(8): note(58 + i * .125, 'marimba', [50, 51][i % 2], .12, .5, 0)
    for p in (81, 82, 87): note(58, 'vibraphone_bowed', p, 1.0, .25, .3, .7)
    hit(59.0, 'frame_drum', 'large', 1.0, 0, 1.3); note(59.0, 'tubular_bells', 'D4', 3, .5, 0, .8)
    OST = [62, 63, 66, 67, 69, 67, 66, 63]
    for i in range(int((70.5 - 59.25) / .125)):
        t = 59.25 + i * .125
        if t >= 70.5: break
        u = (t - 59.25) / (70.5 - 59.25)
        note(t, 'marimba', OST[i % 8] + (12 if (i // 32) % 2 else 0), .12, .35 + .3 * u, -.3, .9)
        tb = 59.25 + i * .125 * 1.015
        if tb < 70.5: note(tb, 'marimba', OST[(i + 3) % 8] + 12, .1, .2 + .2 * u, .4, .7)
        if i % 4 == 0: note(t, 'marimba', [50, 50, 50, 51][(i // 16) % 4], .4, .5 + .2 * u, 0)
        hit(t, 'frame_drum', 'large' if i % 4 == 0 else 'small', (.55 if i % 4 == 0 else .2 + .25 * u) * (1 + .3 * (i % 8 == 6)), .1 * np.sin(i), .9)
    note(69.0, 'tubular_bells', 'D5', 3, .55, 0, .9)
    # 70.5: dead stop. 72–74: the lights come on, one note each
    lights = [e for e in ev if e['type'] == 'lightOn']
    scale = [74, 77, 79, 81, 84, 86, 89, 91]
    for e in lights: note(e['t'], 'glockenspiel' if e['n'] % 2 else 'marimba', scale[e['n'] * 3 % len(scale)] + (12 if e['n'] % 2 else -12), .4, .18 + .2 * e['v'], .5 * np.sin(e['n']), .8)
    # ——— ISHA (74–98) ———
    for t, p in [(74.2, 'D6'), (75.0, 'A5'), (75.8, 'F6')]: note(t, 'glockenspiel', p, 1.5, .25, .2, .7)
    # the run 79–84.5: frame drum 8ths → 16ths, rising ostinato
    t = 79.0; k = 0
    while t < 84.5:
        u = (t - 79) / 5.5; step = .25 if t < 81.75 else .125
        hit(t, 'frame_drum', 'large' if k % 2 == 0 else 'small', .4 + .5 * u, .1 * np.sin(k))
        note(t, 'marimba', OST[k % 8] + 12 * int(u * 2), .1, .3 + .4 * u, -.25, .9)
        t += step; k += 1
    for p in (62, 63, 69): note(79.0, 'vibraphone_bowed', p + 12, 5.5, .3, 0, .6)
    # 92.5–94: notes for the scattering beads
    beads = [e for e in ev if e['type'] == 'beadNotes']
    if beads:
        b0 = beads[0]['t']; R = np.random.default_rng(3)
        tt = b0; k = 0
        while tt < b0 + 1.5:
            note(tt, 'glass' if k % 3 else 'kalimba', [86, 84, 81, 79, 77, 74, 72, 69][k % 8] - (0 if k % 3 else 12), .6, .2 + .15 * (1 - (tt - b0) / 1.5), R.uniform(-.7, .7), .7)
            tt += .03 + .12 * ((tt - b0) / 1.5) ** 1.5 + R.uniform(0, .03); k += 1
    for p in (50, 57, 62, 65): note(95.0, 'vibraphone_bowed' if p >= 57 else 'marimba', p, 3.0, .45, (p - 58) * .03, .9)
    # ——— EPILOGUE (98–121.5) ———
    for t, p in [(100.05, 'D4'), (100.8, 'A4'), (101.55, 'F4'), (102.3, 'A4')]: note(t, 'kalimba', p, .8, .3, -.2, .7)
    for p in (62, 69): note(103.0, 'vibraphone_bowed', p, 4.0, .25, 0, .7)
    for t, p in [(107.0, 'D4'), (108.5, 'A4'), (110.0, 'F4')]: note(t, 'hang', p, 2.0, .35, .2, .8)
    note(111.2, 'glockenspiel', 'A6', 3, .4, .1, .8)
    for p in (62, 65, 69): note(112.0, 'vibraphone_bowed', p, 8.0, .22, 0, .6)
    mix = S.render(E, dur=dur, master=False).astype(np.float32)
    # synthesized layers
    def put(x, t, g=1.0, pan=0.0):
        add(mix, x, t, g, pan)
    # the ney: over the kite (Asr), a cry in the chase (Maghrib), a lament (Isha)
    put(ney([(b, m - 12 + 12, d) for b, m, d in THEME[:10]], seed=1), 30.0, .9, -.1)        # Dhuhr: a fragment
    put(ney([(b, m, d) for b, m, d in THEME], seed=2), 44.0, 1.0, -.15)                     # Asr: the theme over the kite
    put(ney([(0, 81, 3, -1), (4, 82, 2.5, -1)], seed=3, breath=.35), 62.0, .9, .1)
    put(ney([(0, 82, 2, -1), (2.5, 81, 3, -2)], seed=4, breath=.35), 66.0, .9, .1)
    put(ney([(0, 67, 1.5), (1.5, 70, 1), (2.5, 69, 1), (3.5, 67, 1), (4.5, 66, 2)], seed=5, breath=.35), 95.6, .9, 0)
    put(drone(8.0, 38, 1.0), 74.0, 1.0); put(drone(3.5, 38, .8), 76.0, 1.0)
    # the music box: the lullaby, resolving, 112.0–120.0
    for b, m, d in THEME_END:
        x = PL.pluck('music_box', int(m + 12), None, vel=.6)
        put(x.astype(np.float32), 112.0 + b * BEAT, .55, .1 * np.sin(b))
    mix = tape_stop(mix, 84.5, .7)
    mix = S.room(mix, size=.55, mix=.2)
    mix[int(70.5 * SR):int(72.0 * SR)] *= 0.0           # the dead stop under his triumph
    mix[int(7.3 * SR):int(8.0 * SR)] *= (np.linspace(1, 0, int(.7 * SR)) ** 4)[:, None]   # the breath before the day
    mix[int(85.2 * SR):int(92.4 * SR)] *= 0.0           # true silence until the snap
    return mix.astype(np.float32)
