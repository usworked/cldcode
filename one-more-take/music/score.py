"""ONE MORE TAKE — original cool-jazz score, cues placed on the film's own times.
Vibraphone, pizzicato jazz bass, synthesized brushes, muted flute. 112 bpm.
Shape: a vib chord per take; swing combo under the first performance; thinning to vibes under the fabric;
one tremolo chord under the crying; nothing from the reversal on (the ending is silent, as written).
Run from the library root: .venv/bin/python <project>/music/score.py"""
import sys, os
sys.path.insert(0, '.')
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt
from core.audio import sampler as S
from core.audio.sfx import SR, add
OUT = os.path.dirname(os.path.abspath(__file__))
S.seed(7); rng = np.random.default_rng(7)
DUR = 423.0; N = int(DUR * SR)
mix = np.zeros((N, 2), np.float32)
B = 60 / 112
def bp(x, lo, hi): return sosfilt(butter(2, [lo, hi], 'band', fs=SR, output='sos'), x)
def motor(x, depth=.3, rate=5.0):
    t = np.arange(len(x)) / SR; return (x * (1 - depth * (.5 + .5 * np.sin(2 * np.pi * rate * t)))).astype(np.float32)
def vib(t, ps, dur, vel=.45, trem=0, g=1.0):
    for i, p in enumerate(ps):
        x = S.note('vibraphone', S.midi(p), dur, vel=vel)
        if trem: x = motor(x, trem)
        add(mix, x, t + i * .012, g, -.25 + i * .12)
def bass(t, p, beats=.9, vel=.6, g=1.0): add(mix, S.note('jazz_bass', S.midi(p), beats * B, vel=vel, release=.08), t, g, 0)
def brush(t, v=.3):
    d = .16; tt = np.arange(int(d * SR)) / SR; n = rng.standard_normal(len(tt))
    x = bp(n, 1500, 9000) * np.exp(-tt / .045); add(mix, (x / 3 * v).astype(np.float32), t, 1, -.1)
def sweep(t, d, v=.25):
    tt = np.arange(int(d * SR)) / SR; n = rng.standard_normal(len(tt))
    add(mix, (bp(n, 1800, 7000) * np.sin(np.pi * tt / d) ** 1.5 / 4 * v).astype(np.float32), t, 1, -.15)
def flute(t, p, beats, vel=.4, g=.8): add(mix, S.note('flute', S.midi(p), beats * B, vel=vel), t, g, .25)

CH = {'Dm9': ['F3', 'A3', 'C4', 'E4'], 'G13': ['F3', 'B3', 'E4'], 'Cmaj7': ['C4', 'E4', 'G4', 'B4'], 'A7b9': ['G3', 'C#4', 'Bb4'],
      'Fmaj7': ['F3', 'A3', 'C4', 'E4'], 'Em7': ['D4', 'G4', 'B4'], 'Bbm6': ['Db4', 'F4', 'G4', 'Bb4'], 'Ebmaj7': ['Eb4', 'G4', 'Bb4', 'D5']}
ROOT = {'Dm9': 'D2', 'G13': 'G2', 'Cmaj7': 'C2', 'A7b9': 'A2', 'Fmaj7': 'F2', 'Em7': 'E2'}
WALK = {'Dm9': ['D2', 'F2', 'A2', 'C3'], 'G13': ['G2', 'B2', 'D3', 'F2'], 'Cmaj7': ['C2', 'E2', 'G2', 'B2'], 'A7b9': ['A2', 'C#3', 'E2', 'G2']}

# hook: one cold vibes chord under the stare after "I don't believe you"? no — silence. A single bell at the title.
vib(19.4, CH['Ebmaj7'], 4.0, .35, trem=.3)
# preparation: snaps + vibes chord per step
for i, t in enumerate([33, 38.5, 44, 49.5, 55, 60.5, 66]):
    c = ['Dm9', 'G13', 'Cmaj7', 'A7b9', 'Dm9', 'G13', 'Bbm6'][i]
    vib(t, CH[c], 2.4, .4)
    for k in range(10): brush(t + .5 + k * B * 1, .22 if k % 2 else .14)
    if i < 6: bass(t + 0.02, ROOT.get(c, 'D2'), 2, .5)
# the first performance: walking combo 80 → 110
prog = ['Dm9', 'G13', 'Cmaj7', 'A7b9']
t = 78.8; bar = 0
while t < 109.5:
    c = prog[bar % 4]
    for k in range(4):
        bass(t + k * B, WALK[c][k], .9, .55 + .1 * (k == 0))
        brush(t + k * B + (B * .6 if k % 2 else 0), .35 if k % 2 else .2)
    sweep(t, 2 * B); sweep(t + 2 * B, 2 * B)
    vib(t + B * 1.6, CH[c], B * 1.2, .38)
    if bar % 2 == 0 and t < 104: flute(t, ['A4', 'B4', 'G4', 'E4'][bar // 2 % 4], 3, .35)
    t += 4 * B; bar += 1
# "What happens if he says no?" — the band stops; one low vib chord
vib(116.2, CH['Bbm6'], 5, .3, trem=.25)
# the fabric: vibes alone, slower, sparse
for i, t in enumerate([141, 147.4, 156, 168]):
    vib(t, CH[['Fmaj7', 'Em7', 'Dm9', 'Fmaj7'][i]], 6, .3, trem=.25, g=.8)
# the crying: one long tremolo chord, very quiet
vib(221, ['D4', 'F4', 'A4', 'C5'], 16, .22, trem=.45, g=.6)
vib(232, ['C#4', 'E4', 'G4', 'Bb4'], 12, .2, trem=.45, g=.5)
peak = np.abs(mix).max(); mix *= .7 / max(peak, 1e-6)
sf.write(os.path.join(OUT, 'score.wav'), mix, SR, subtype='FLOAT')
print('score.wav', DUR)
