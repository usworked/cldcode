"""Original score for "The Valley, Five Times a Day" (sampled CC0 instruments: VSCO 2 CE, VCSL). No organ: harp and strings carry the arpeggios,
winds add the subdivisions, horns arrive for the last bars. Additive minimalist writing on a one-chord-per-bar progression:
eighths → triplets over eighths → sixteenths → the brake (every arpeggio stops on one held Bbmaj9) → full hit → hard stop (dry cut, reverb rings) → coda.
All times come from timeline.py. Usage: python tools/music.py audio/music.wav"""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__))
LIB = os.environ.get('LIB') or '/root/lemo-opuscar'
sys.path.insert(0, LIB); sys.path.insert(0, HERE)
import numpy as np, soundfile as sf
from core.audio import sampler as S
from core.audio.sfx import SR
from timeline import bar, BEAT, DUR, NOON, SPLIT, WES, EDI, GRID, BRAKE, RET, FLASH, STOP, PAGE, CARD, SLATE

S.seed(7)
CH = {   # arpeggio triad (low → high) + bass
    'Dm': (['D4', 'F4', 'A4'], 'D2'), 'Bb': (['D4', 'F4', 'Bb4'], 'Bb1'), 'F': (['C4', 'F4', 'A4'], 'F2'), 'C': (['C4', 'E4', 'G4'], 'C2'),
    'Gm': (['D4', 'G4', 'Bb4'], 'G1'), 'Am': (['C4', 'E4', 'A4'], 'A1'), 'Eb': (['Eb4', 'G4', 'Bb4'], 'Eb2'),
}
PLAN = {0: 'Dm', 1: 'Bb', 2: 'F', 3: 'C', 4: 'Dm', 5: 'Bb', 6: 'Gm', 7: 'Am', 8: 'Bb', 9: 'Gm', 10: 'Dm', 11: 'Dm', 12: 'Bb', 13: 'C',
        14: 'Gm', 15: 'Am', 16: 'Bb', 17: 'C', 20: 'Dm', 21: 'Eb'}
EV = []


def ev(t, inst, pitch, dur, vel, pan=0, gain=1.0, **kw):
    EV.append(dict(t=t, inst=inst, pitch=pitch, dur=dur, vel=vel, pan=pan, gain=gain, **kw))


def arp(n, sub, pattern, vel, pan, gain, oct_=0, inst='harp', b0=0, b1=4):
    tones = CH[PLAN[n]][0]; step = BEAT / sub; k = 0; t = bar(n, b0)
    while t < bar(n, b1) - 1e-6:
        p = pattern[k % len(pattern)]
        ev(t, inst, S.midi(tones[p % 3]) + 12 * (oct_ + p // 3), step, vel, pan, gain)
        t += step; k += 1


def hit(n, vel=.85, g=1.0):
    tones, ped = CH[PLAN[n]]
    ev(bar(n), 'contrabass', S.midi(ped) + 12, 1.2, vel, 0, .6 * g, release=.3)
    ev(bar(n), 'cellos', S.midi(tones[0]) - 12, 1.2, vel, -.1, .5 * g, release=.3)
    for p in tones: ev(bar(n), 'violins', S.midi(p) + 12, 1.0, vel, .1, .3 * g, release=.3)
    ev(bar(n), 'gran_cassa', 'hit', None, .75 * g, 0, .9 * g)


def pulse(n, per_beat=1, vel=.68, gain=.8):
    ped = CH[PLAN[n]][1]
    for k in range(4 * per_beat):
        ev(bar(n, k / per_beat), 'cellos_spic', S.midi(ped) + 12, .2, vel, .22, gain)


def bass(n, end):
    ev(bar(n), 'contrabass', S.midi(CH[PLAN[n]][1]) + 12, end - bar(n), .6, 0, .55, attack=.05, release=.25)


for n in PLAN:
    if n < 18: bass(n, bar(n + 1))
    elif n >= 20: bass(n, min(bar(n + 1), STOP))

# ── open + dawn (bars 0–3): eighth-note harp arpeggio, cellos from bar 2 ──
hit(0)
for n in range(4):
    arp(n, 2, [0, 1, 2, 1], .7, -.25, .95)
    if n >= 2: pulse(n)
    if n == 3: arp(n, 2, [2, 1, 0, 1], .45, .4, .3, oct_=1, inst='flute_stac')
# ── the Valley (bars 4–7): triplets over eighths ──
hit(4, .7, .7)
for n in range(4, 8):
    arp(n, 3, [0, 1, 2], .74, -.25, .9)
    arp(n, 2, [2, 1, 0, 1], .58, .35, .55, oct_=1, inst='clarinet_stac')
    pulse(n, vel=.7)
    if n >= 6: arp(n, 3, [0, 2, 1], .6, .45, .45, oct_=1, inst='violins_spic')
for k in range(7):   # 1,377,882 locks one digit per sixteenth from NUM+0.3 (render.py)
    ev(bar(6) + .3 + (k + 1) * BEAT / 4, 'glockenspiel', ['D6', 'F6', 'A6', 'G6', 'F6', 'A6', 'D7'][k], .3, .5, .3, .42)
# ── noon (bar 8) ──
hit(8)
arp(8, 3, [0, 1, 2], .76, -.25, .9); arp(8, 2, [2, 1, 0, 1], .6, .35, .55, oct_=1, inst='clarinet_stac'); pulse(8, vel=.72)
ev(NOON, 'violins', 'F5', 1.9, .45, -.3, .35, attack=.3, release=.4)
# ── counterpoint 1917 | today (bars 9–10): thinner, harp + low strings ──
for n in (9, 10):
    arp(n, 2, [0, 1, 2, 1], .6, -.2, .75)
    ev(bar(n), 'cellos', S.midi(CH[PLAN[n]][0][0]) - 12, 2.0, .5, .2, .45, attack=.3, release=.4)
ev(SPLIT + .2, 'glockenspiel', 'A6', .3, .35, .3, .3)
# ── Weslaco (bars 11–13) and Edinburg (14–15): sixteenths enter ──
hit(11, .78, .8)
for n in range(11, 16):
    arp(n, 4 if n >= 12 else 3, [0, 1, 2, 3, 2, 1] if n >= 12 else [0, 1, 2], .78, -.25, .92)
    arp(n, 2, [2, 1, 0, 1], .62, .35, .55, oct_=1, inst='clarinet_stac')
    pulse(n, per_beat=2 if n >= 13 else 1, vel=.74, gain=.85)
    if n >= 13: arp(n, 3, [0, 2, 1], .62, .45, .5, oct_=1, inst='violins_spic')
for k in range(4):   # 1993 locks
    ev(WES + .4 + (k + 1) * BEAT / 4, 'glockenspiel', ['D6', 'A6', 'F6', 'A6'][k], .3, .45, .3, .38)
hit(14, .82, .85)
for k in range(4):   # 2005 locks
    ev(EDI + .3 + (k + 1) * BEAT / 4, 'glockenspiel', ['G6', 'Bb6', 'D7', 'G6'][k], .3, .45, .3, .38)
ev(EDI, 'horn', 'D4', 3.9, .5, -.2, .3, attack=.4, release=.4)
# ── grid (bars 16–17): full ensemble sixteenths, cymbal into the break ──
hit(16)
for n in (16, 17):
    arp(n, 4, [0, 1, 2, 3, 2, 1], .84, -.25, .98)
    arp(n, 3, [0, 1, 2], .68, .3, .6, oct_=1, inst='clarinet_stac')
    arp(n, 2, [2, 1, 0, 1], .66, .45, .55, oct_=1, inst='violins_spic')
    pulse(n, per_beat=2, vel=.8, gain=.9)
    if n == 17: arp(n, 4, [3, 2, 1, 0], .62, -.45, .45, oct_=1, inst='flute_stac')
ev(bar(17), 'sus_cymbal', 'cresc', None, .65, .1, .45)
# ── brake (bars 18–19): every arpeggio stops; one held Bbmaj9 ──
t = BRAKE
for p, g in [('Bb2', .5), ('F3', .4), ('D4', .35), ('A4', .3)]:
    ev(t, ('cellos' if S.midi(p) < 48 else 'violas'), p, 3.9, .5, 0, g, attack=.25, release=.6)
ev(t, 'contrabass', 'Bb1', 3.9, .5, 0, .5, attack=.2, release=.6)
ev(t + .2, 'violins', 'C6', 3.6, .32, -.3, .3, attack=.9, release=.6)
ev(t + .1, 'vibraphone_bowed', 'D5', 3.6, .45, .35, .35)
ev(t + .1, 'harp', 'Bb5', 2.5, .4, .3, .35)
for tt, p, d in [(t + .6, 'F5', 1.2), (t + 2.0, 'D5', 1.6)]:
    ev(tt, 'flute', p, d, .42, -.25, .4, attack=.1, release=.3)
for k in range(8):   # the pulse returns quietly in the last two beats
    ev(bar(19, 2) + k * BEAT / 4, 'harp', ['D4', 'F4', 'A4', 'F4'][k % 4], BEAT / 4, .45 + .04 * k, -.25, .45 + .06 * k)
ev(bar(19), 'sus_cymbal', 'cresc', None, .7, -.1, .5)
# ── return (bars 20–21): full hit, sixteenths + triplets + horns, flashback, hard stop ──
hit(20)
for n in (20, 21):
    arp(n, 4, [0, 1, 2, 3, 2, 1], .88, -.25, 1.0)
    arp(n, 3, [0, 1, 2], .72, .3, .62, oct_=1, inst='clarinet_stac')
    arp(n, 4, [3, 2, 1, 0], .7, .45, .6, oct_=1, inst='violins_spic')
    arp(n, 4, [0, 1, 2, 3], .6, -.45, .45, oct_=1, inst='flute_stac')
    pulse(n, per_beat=2, vel=.84, gain=.95)
    ev(bar(n), 'gran_cassa', 'hit', None, .6, 0, .7)
for n, (p, q) in ((20, ('D4', 'A4')), (21, ('Eb4', 'Bb4'))):
    ev(bar(n), 'horn', p, 2.0, .68, -.2, .45, attack=.15, release=.1); ev(bar(n), 'horn', q, 2.0, .66, .2, .38, attack=.15, release=.1)
ev(bar(21), 'gran_cassa', 'roll', None, .62, 0, .55)
ev(bar(21), 'sus_cymbal', 'cresc', None, .75, .1, .55)
# ── coda ──
ev(PAGE - .05, 'contrabass', 'D2', 1.4, .45, 0, .5, attack=.35, release=.6)
for p, g in [('Bb2', .4), ('F3', .35), ('C4', .3), ('D4', .3), ('A4', .22)]:
    ev(CARD, ('cellos' if S.midi(p) < 48 else 'violas'), p, SLATE - CARD - .1, .45, 0, g, attack=.7, release=.9)
ev(CARD + .5, 'violins', 'F5', SLATE - CARD - .6, .3, -.3, .28, attack=1.0, release=.8)
for p, g in [('G2', .38), ('D3', .3), ('Bb3', .28), ('F4', .24), ('A4', .2)]:   # Gm9, unresolved
    ev(SLATE, ('cellos' if S.midi(p) < 48 else 'violas'), p, DUR - SLATE - .3, .45, 0, g, attack=.7, release=1.2)
for k in range(int((DUR - SLATE - 1.2) / BEAT)):   # the opening figure in quarter notes
    ev(SLATE + .4 + k * BEAT, 'harp', ['D5', 'F5', 'A5', 'F5'][k % 4], BEAT, .4, -.3, .32 * (1 - k / 12))
ev(SLATE + .4, 'flute', 'A5', 3.6, .3, .3, .28, attack=.8, release=1.0)

for e in EV:   # dynamic arc
    if e['t'] < bar(4) and e['inst'] not in ('gran_cassa',): e['gain'] *= .85
    elif bar(9) <= e['t'] < bar(11): e['gain'] *= .85
    elif bar(20) <= e['t'] < STOP: e['gain'] *= 1.1
N = int(DUR * SR)


def cut_at(x, t):
    c = int(t * SR); f = int(.015 * SR); y = x.copy()
    y[c:c + f] *= np.linspace(1, 0, f)[:, None]; y[c + f:] = 0
    return y


if __name__ == '__main__':
    A = S.render([e for e in EV if e['t'] < STOP - .01], dur=DUR + 1.5, master=False)
    C = S.render([e for e in EV if e['t'] >= STOP - .01], dur=DUR + 1.5, master=False)
    A = cut_at(A, STOP)
    wet = S.room(A, size=.7, mix=.28) + S.room(C, size=.78, mix=.36)
    mix = wet[:N]
    fo = int(1.2 * SR); mix[-fo:] *= np.linspace(1, 0, fo)[:, None] ** 2
    mix /= max(1e-6, np.abs(mix).max()) / .89
    out = sys.argv[1] if len(sys.argv) > 1 else 'audio/music.wav'
    os.makedirs(os.path.dirname(out) or '.', exist_ok=True)
    sf.write(out, mix.astype(np.float32), SR)
    print(out, len(EV), 'events', f'{len(mix) / SR:.2f}s')
    print(S.credits(sorted({e['inst'] for e in EV})))
