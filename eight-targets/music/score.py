"""EIGHT TARGETS — original cool-jazz score: vibraphone, walking pizzicato bass, brushes, flute. 120 bpm.
A vib chord on every target's medallion; the band drops out on each held stop-short; payoff glissando at the end."""
import sys, os
sys.path.insert(0, '.')
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt
from core.audio import sampler as S
from core.audio.sfx import SR, add
OUT = os.path.dirname(os.path.abspath(__file__)); S.seed(3); rng = np.random.default_rng(3)
DUR = 94.0; N = int(DUR * SR); mix = np.zeros((N, 2), np.float32); B = 0.5
def bp(x, lo, hi): return sosfilt(butter(2, [lo, hi], 'band', fs=SR, output='sos'), x)
def vib(t, ps, d, v=.45):
    for i, p in enumerate(ps): add(mix, S.note('vibraphone', S.midi(p), d, vel=v), t + i * .012, 1, -.25 + i * .12)
def bass(t, p, v=.55): add(mix, S.note('jazz_bass', S.midi(p), .45, vel=v, release=.08), t, 1, 0)
def brush(t, v=.3):
    d = .16; tt = np.arange(int(d * SR)) / SR; x = bp(rng.standard_normal(len(tt)), 1500, 9000) * np.exp(-tt / .045); add(mix, (x / 3 * v).astype(np.float32), t, 1, -.1)
def flute(t, p, d, v=.4): add(mix, S.note('flute', S.midi(p), d, vel=v), t, .8, .25)
CH = [['F3','A3','C4','E4'], ['F3','B3','E4'], ['E4','G4','B4','D5'], ['G3','C#4','Bb4']]
WK = [['D2','F2','A2','C3'], ['G2','B2','D3','F2'], ['C2','E2','G2','B2'], ['A2','C#3','E2','G2']]
STEPS = [13, 21, 29, 37, 45, 57, 65, 73]
holds = []
for s in STEPS:
    for k in ([3.0, 6.0, 8.4] if s == 45 else [3.0, 6.2]): holds.append((s + k - .1, s + k + 1.5))
def held(t): return any(a <= t < b for a, b in holds)
t = 5.0; bar = 0
while t < 87:
    c = bar % 4
    for k in range(4):
        tt = t + k * B
        if not held(tt): bass(tt, WK[c][k]); brush(tt + (B * .6 if k % 2 else 0), .35 if k % 2 else .2)
    if not held(t + B * 1.6): vib(t + B * 1.6, CH[c], B * 1.2, .35)
    if bar % 2 == 0 and not held(t): flute(t, ['A4', 'B4', 'G4', 'E4'][bar // 2 % 4], 1.4, .3)
    t += 4 * B; bar += 1
for s in STEPS: vib(s, CH[STEPS.index(s) % 4], 1.6, .55)
vib(0.3, ['C4','E4','G4','A4','D5'], 4, .45)
for i, p in enumerate(['C4','E4','G4','B4','D5','E5','G5','B5']): add(mix, S.note('vibraphone', S.midi(p), 1.5, vel=.5), 90.6 + i * .06, .8, .1)
vib(91.4, ['C4','E4','G4','B4','D5'], 2.5, .5)
mix *= .7 / max(np.abs(mix).max(), 1e-6)
sf.write(os.path.join(OUT, 'score.wav'), mix, SR, subtype='FLOAT'); print('score ok')
