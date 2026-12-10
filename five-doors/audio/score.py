# FIVE DOORS — original score, written against out/timeline.json.
# D Hijaz (D Eb F# G A Bb C D). Score shape: a pulse that quickens through the day and stops dead at sunset,
# and 'the call' (a flute motif) that returns at every prayer time and is cut off sooner or later each time
# (title: far away; Dhuhr: 2 notes; Asr: 3; Maghrib: 6, held), heard whole and landing on D only at Isha.
# Instruments: cello / bass / strings (VSCO 2 CE), harp, frame drum (VCSL), clarinet, flute, horn, timpani. CC0.
# Writes audio/out/score.wav (48 kHz stereo, full film length).
import sys, os, json
HERE = os.path.dirname(os.path.abspath(__file__)); PROJ = os.path.dirname(HERE)
LIB = os.environ.get('LIB') or os.path.expanduser('~/lemo-opuscar'); sys.path.insert(0, LIB)
import numpy as np, soundfile as sf
from core.audio import sampler as S
from core.audio.sfx import SR, add

TL = json.load(open(os.path.join(PROJ, 'out/timeline.json')))
DUR, HIT, G = TL['DUR'], TL['HIT'], TL['GRID']
def beat(g, n): return G[g]['t'] + n * 60 / G[g]['bpm']
S.seed(5)
ev = []
def n(t, inst, p, d, v, pan=0, g=1, **kw):
    if kw: ev.append(dict(t=t, inst=inst, pitch=p, dur=d, vel=v, pan=pan, gain=g, **kw))
    else: ev.append((t, inst, p, d, v, pan, g))
def hit(t, inst, var, v, pan=0, g=1): ev.append((t, inst, var, None, v, pan, g))

# ---------- HOOK 0–4.7: a low drone that tightens
n(0.0, 'cellos', 'D2', 4.6, .45, -.2, .9, attack=1.2, release=.05)
n(0.0, 'contrabass', 'D2', 4.6, .4, .2, .8, attack=1.6, release=.05)
n(2.6, 'violins_trem', 'Eb5', 2.05, .28, .3, .5, attack=1.6, release=.05)
n(3.4, 'cellos', 'Eb2', 1.25, .5, -.2, .7, attack=.8, release=.05)

# ---------- TITLE: first sound after the silence
hit(HIT['drum1'], 'frame_drum', None, .95, 0, 1.3)
n(HIT['drum1'], 'timpani', 'D2', 3.0, .7, 0, .8)
for t, p, d in [(6.3, 'A4', 1.0), (7.3, 'Bb4', .6), (7.9, 'A4', .6), (8.5, 'G4', .5), (9.0, 'F#4', .5), (9.5, 'A4', 1.6)]:
    n(t, 'flute', p, d, .32, .35, .55, attack=.12)

# ---------- FAJR 10–38: drone, harp drops, the clarinet phrase left unresolved
n(10.0, 'cellos', 'D2', 27.5, .32, -.25, .7, attack=3)
n(10.0, 'cellos', 'A2', 27.5, .26, .25, .55, attack=4)
for t, p in [(10.4, 'D4'), (13.0, 'A3'), (16.2, 'F#4'), (19.6, 'Eb4'), (23.0, 'D4'), (26.0, 'A4'), (29.5, 'G4'), (33.0, 'F#4'), (36.2, 'D4')]:
    n(t, 'harp', p, 3, .45, -.3)
for t, p, d in [(20.2, 'D4', .9), (21.1, 'Eb4', .7), (21.8, 'F#4', .7), (22.5, 'G4', .8), (23.3, 'A4', 2.2), (25.6, 'G4', .7), (26.3, 'F#4', .7), (27.0, 'D4', 3.6)]:
    n(t, 'clarinet', p, d, .4, .15, .75, attack=.05)
n(26.0, 'violins', 'A5', 11.5, .3, .3, .55, attack=4.5)
n(27.0, 'violins', 'D6', 10.5, .25, -.3, .45, attack=5)
n(26.0, 'violas', 'F#4', 11.5, .25, 0, .45, attack=5)

# ---------- DHUHR 38–68 · 96 bpm: pizzicato ostinato, drum, the ticking world
b0 = G['dhuhr']['t']; bd = 60 / G['dhuhr']['bpm']
OST = ['D3', 'D3', 'A2', 'D3', 'F#3', 'D3', 'A2', 'Eb3']
for k in range(48):
    t = b0 + k * bd
    n(t, 'cellos_pizz', OST[k % 8], .5, .62 if k % 4 == 0 else .48, -.25)
    if k % 2 == 0: n(t, 'contrabass_pizz', 'D2' if (k // 8) % 2 == 0 else 'A1', .6, .5, .1)
    if k >= 8:
        hit(t, 'frame_drum', None, .55 if k % 4 == 0 else .3, .2, .9)
    if k >= 16 and k % 2 == 1: hit(t, 'woodblock', None, .22, .45, .5)
    if k >= 24:
        n(t, 'violins_spic', ['A4', 'Bb4', 'A4', 'G4'][k % 4], .3, .42, .3, .7)
    if k >= 36 and k % 2 == 0: n(t + bd / 2, 'violas_pizz', ['D4', 'F#4', 'A4', 'G4'][(k // 2) % 4], .3, .4, -.4, .7)
n(HIT['phoneFlip'], 'timpani', 'D2', 1.0, .8, 0, .9)
n(38.0, 'violins', 'D5', 1.6, .4, .2, .5, attack=.02)

# the call returns at Dhuhr, two notes, swallowed by the city
for t, p, d in [(39.2, 'A5', .5), (39.75, 'Bb5', .35)]:
    n(t, 'flute', p, d, .3, .35, .5, attack=.08)

# ---------- ASR 68–98 · 112 bpm: tremolo, spiccato drive, timpani; then the drop at the gate
a0 = G['asr']['t']; ad = 60 / G['asr']['bpm']
drop = HIT['turnAway']
for k in range(int((drop - a0) / ad)):
    t = a0 + k * ad
    if t >= drop - .05: break
    for e in (0, .5):
        n(t + e * ad, 'cellos_spic', ['D3', 'D3', 'Eb3', 'D3', 'C3', 'D3', 'Bb2', 'A2'][(k * 2 + int(e * 2)) % 8], .2, .5 if e == 0 else .38, -.25, .9)
    if k % 4 == 0: n(t, 'timpani', 'D2' if (k // 4) % 2 == 0 else 'A1', 1.0, .6, 0, .7)
    if k % 2 == 0: hit(t, 'frame_drum', None, .4, .15, .75)
for c0 in np.arange(a0, drop - 1, 4 * 4 * ad):
    dd = min(4 * 4 * ad, drop - c0 - .05)
    for p, pan in [('D4', -.3), ('A4', .3), ('Eb5', .0)]:
        n(c0, 'violins_trem', p, dd, .32 + (c0 - a0) / 60, pan, .55, attack=1.5, release=.08)
for t, p, d in [(70.2, 'A4', .6), (70.85, 'Bb4', .45), (71.35, 'A4', .3)]:
    n(t, 'flute', p, d, .3, .35, .5, attack=.08)
n(80.0, 'horn', 'D3', 9.9, .3, -.2, .5, attack=3, release=.08)
n(drop, 'cellos', 'D2', 8.0, .38, 0, .7, attack=.02)
for i, p in enumerate(['D4', 'C4', 'Bb3', 'A3', 'G3']):
    n(91.0 + i * 1.4, 'harp', p, 2.5, .38 - i * .03, .3)

# ---------- MAGHRIB 98–127 · 72 bpm: the long crescendo, cut to zero at 127
m0 = G['maghrib']['t']; md = 60 / G['maghrib']['bpm']
CH = [['D3', 'A3', 'D4', 'F#4'], ['Eb3', 'G3', 'Bb3', 'Eb4'], ['C3', 'G3', 'C4', 'Eb4'], ['D3', 'A3', 'D4', 'F#4']]
for i, ch in enumerate(CH):
    t = m0 + i * 8 * md; d = 8 * md + .3; v = .3 + i * .08
    n(t, 'cellos', ch[0], d, v, -.3, .8, attack=1.2); n(t, 'contrabass', ch[0], d, v * .8, -.1, .6, attack=1.5)
    n(t, 'violas', ch[1], d, v * .9, .1, .7, attack=1.2); n(t, 'violins', ch[2], d, v * .9, .3, .7, attack=1.5)
    n(t + md * 2, 'violins', ch[3], d - md * 2, v * .8, -.3, .6, attack=2)
    if i >= 1: n(t, 'horn', ch[0].replace('3', '3'), d, v * .7, -.2, .55, attack=2)
for t, p, d in [(110.4, 'A5', 1.2), (111.7, 'Bb5', .8), (112.6, 'A5', .8), (113.5, 'G5', .7), (114.3, 'F#5', .7), (115.1, 'A5', 2.4)]:
    n(t, 'flute', p, d, .36, .3, .6, attack=.1)
for k in range(int((HIT['silence0'] - 118) / (md / 4))):
    t = 118 + k * md / 4
    hit(t, 'frame_drum', None, min(.95, .15 + (t - 118) / 10), (-.3 if k % 2 else .3), .7)
n(124.0, 'violins_trem', 'Eb5', 2.95, .55, .25, .7, attack=1.5, release=.03)
n(124.0, 'violins_trem', 'A5', 2.95, .5, -.25, .6, attack=2, release=.03)
n(124.0, 'cellos', 'D2', 2.95, .6, 0, .8, attack=1, release=.03)
for k in range(12): n(124.6 + k * .2, 'timpani', 'D2', .25, .3 + k * .05, 0, .6)

# ---------- RISE 129: tutti, then the run at 120 bpm
r = HIT['rise']
for inst, p, v, pan in [('cellos', 'D2', .8, -.3), ('contrabass', 'D2', .75, -.1), ('violas', 'A3', .7, .1), ('violins', 'D5', .7, .3), ('violins', 'F#5', .6, -.3), ('horn', 'D3', .7, -.2)]:
    n(r, inst, p, 1.6, v, pan, .9, release=.6)
n(r, 'timpani', 'D2', 2.0, .95, 0, 1.0); hit(r, 'frame_drum', None, 1.0, 0, 1.2)
rd = 60 / G['run']['bpm']
for k in range(int((HIT['water'] - r - 1.0) / (rd / 2))):
    t = r + 1.0 + k * rd / 2
    hit(t, 'frame_drum', None, .55 if k % 4 == 0 else .3, .1, .8)
    n(t, 'cellos_spic', ['D2', 'D2', 'A2', 'D3'][k % 4], .18, .55, -.2, .9)
    if k % 2 == 0: n(t, 'violins_spic', ['A4', 'D5', 'F#5', 'D5'][(k // 2) % 4], .2, .45, .3, .7)
w = HIT['water']
n(w, 'violins', 'D6', 4.2, .22, .3, .45, attack=.8); n(w, 'violins', 'A5', 4.2, .22, -.3, .45, attack=1)
for i, p in enumerate(['D4', 'F#4', 'A4', 'D5', 'F#5', 'A5', 'D6']):
    n(w + i * .09, 'harp', p, 3, .42, -.4 + i * .12)

# ---------- ISHA 140–170 · 66 bpm: warmth; the phrase resolves
i0 = G['isha']['t']; idd = 60 / G['isha']['bpm']
n(140.2, 'cellos', 'D2', 29.0, .3, -.2, .7, attack=3); n(140.2, 'cellos', 'A2', 29.0, .24, .2, .55, attack=4)
for bar in range(8):
    t = i0 + 2.0 + bar * 4 * idd
    if t > 168: break
    for j, p in enumerate(['D3', 'A3', 'D4', 'F#4', 'A4', 'F#4']):
        n(t + j * idd * .66, 'harp', p, 2.5, .36, -.3 + j * .1)
for t, p, d in [(143.6, 'D4', 1.0), (144.6, 'Eb4', .8), (145.4, 'F#4', .8), (146.2, 'G4', .9), (147.1, 'A4', 2.0), (149.2, 'G4', .8), (150.0, 'F#4', .8), (150.8, 'Eb4', .9), (151.7, 'D4', 3.5)]:
    n(t, 'clarinet', p, d, .4, .15, .75, attack=.05)
n(155.9, 'contrabass', 'D2', 6.0, .4, 0, .6, attack=1.0)
n(156.4, 'horn', 'A2', 5.0, .3, -.2, .45, attack=1.5)
n(156.4, 'violas', 'F#3', 5.0, .3, .2, .5, attack=1.5)
for t, p, d in [(160.4, 'A5', 1.0), (161.4, 'Bb5', .6), (162.0, 'A5', .6), (162.6, 'G5', .6), (163.2, 'F#5', .6), (163.8, 'E5', .6), (164.4, 'D5', 3.6)]:
    n(t, 'flute', p, d, .34, .3, .55, attack=.1)
n(164.4, 'violins', 'D5', 5.4, .26, -.3, .45, attack=2); n(164.4, 'violins', 'F#5', 5.4, .22, .3, .4, attack=2.5)

# ---------- CODA 170–180: harp alone, the final D
for t, p in [(170.6, 'A3'), (171.5, 'D4'), (172.6, 'F#4'), (173.6, 'A4'), (175.0, 'D4'), (175.0, 'D3'), (175.05, 'A3'), (176.2, 'D5')]:
    n(t, 'harp', p, 4.0, .42 if t < 175 else .5, -.2)
n(175.0, 'cellos', 'D2', 4.5, .3, 0, .6, attack=.6)

mix = S.render(ev, dur=DUR + 1)
mix = S.room(mix, size=.55, mix=.2)
N = int(DUR * SR); mix = mix[:N]
# digital silences
for a, b in [(HIT['slam'], HIT['drum1'] - .002), (HIT['silence0'], HIT['silence1'] - .002)]:
    i0_, i1_ = int(a * SR), int(b * SR); fade = int(.012 * SR)
    mix[i0_ - fade:i0_] *= np.linspace(1, 0, fade)[:, None]; mix[i0_:i1_] = 0
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
sf.write(os.path.join(HERE, 'out/score.wav'), mix.astype(np.float32), SR)
print('audio/out/score.wav', round(len(mix) / SR, 2), 's · instruments:', sorted({e[1] if isinstance(e, tuple) else e['inst'] for e in ev}))
