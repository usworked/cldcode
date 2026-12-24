"""NIGHT LIGHT — original cool-jazz score, played in code on CC0 samples (VCSL, VSCO 2 CE, Karoryfer).
120 BPM, 4/4 (a beat is 0.5 s, a bar 2 s). D minor until the reveal, D major from the pull-back (80 s).
Run: $LIB/.venv/bin/python music/score.py   ->  out/score.wav (stereo, 48 kHz)
Brushes are synthesised (filtered noise); everything else is a sampled instrument."""
import os, sys
import numpy as np, soundfile as sf
LIB = os.environ.get('LIB', '/root/lemo-opuscar'); sys.path.insert(0, LIB)
from core.audio import sampler as S
from core.audio.sfx import SR, t_, env_exp, bp, lp, hp, norm, add

HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '..', 'out'); os.makedirs(OUT, exist_ok=True)
DUR = 104.0
B = 0.5            # one beat
SW = B * 2 / 3     # the swung off-beat
rng = np.random.default_rng(1959)
ST = {k: np.zeros((int(DUR * SR), 2), np.float32) for k in ('vib', 'bass', 'drums', 'lead')}
GAIN = {'vib': 0.9, 'bass': 1.15, 'drums': 0.8, 'lead': 0.85}
rv = lambda a=0.06: 1 + rng.uniform(-a, a)   # a touch of human velocity


def N(stem, t, inst, pitch, dur, vel=.7, pan=0., gain=1., **kw):
    add(ST[stem], S.note(inst, pitch, dur, min(1, vel), **kw), t, gain, pan)


def Hit(stem, t, inst, var, vel=.7, pan=0., gain=1., dur=None):
    add(ST[stem], S.hit(inst, var, min(1, vel), dur), t, gain, pan)


def Hit_end(stem, t_end, inst, var, vel=.7, pan=0., gain=1.):   # a swell that ends exactly on t_end
    x = S.hit(inst, var, vel); add(ST[stem], x, t_end - len(x) / SR, gain, pan)


def swish(d=.42, v=.3):   # brush stirred on the head
    n = rng.standard_normal(len(t_(d))); return norm(bp(n, 2500, 9000) * np.sin(np.pi * t_(d) / d) ** 1.5) * v


def btap(v=.3):           # brush tap
    d = .09; n = rng.standard_normal(len(t_(d)))
    return norm(bp(n, 1800, 8000) * env_exp(d, .018) + bp(n, 180, 420) * env_exp(d, .02) * .35) * v


# chords: (walking-bass tones, vibes voicing), as midi numbers
CH = {
    'Dm9': ([38, 41, 45, 48], [65, 69, 72, 76]), 'Gm9': ([31, 34, 38, 41], [65, 69, 70, 74]),
    'A7b9': ([33, 37, 40, 43], [67, 70, 73, 76]), 'Bbmaj7': ([34, 38, 41, 45], [65, 69, 74]),
    'Dmaj9': ([38, 42, 45, 49], [66, 69, 73, 76]), 'Bm9': ([35, 38, 42, 45], [69, 73, 74, 78]),
    'Em9': ([40, 43, 47, 50], [67, 71, 74, 78]), 'A13': ([33, 37, 40, 43], [67, 71, 73, 78]),
    'Gmaj9': ([31, 35, 38, 42], [66, 69, 71, 74]),
}


def walk(t0, chords, vel=.65, per=4):
    """walking bass in quarter notes; each chord lasts `per` beats; the last beat approaches the next root by a half step"""
    for i, c in enumerate(chords):
        tn = CH[c][0]; nxt = CH[chords[i + 1]][0][0] if i + 1 < len(chords) else tn[0]
        line = [tn[0], tn[1], tn[2], nxt + 1] if i % 2 == 0 else [tn[0], tn[2], tn[1], nxt - 1]
        line = line[:per - 1] + [line[-1]] if per < 4 else line
        for k, m in enumerate(line):
            N('bass', t0 + (i * per + k) * B, 'jazz_bass', m, B * .9, vel * (1.0 if k == 0 else .86) * rv(), 0)


def comp(t0, chords, vel=.35, per=4, push=True):
    """vibes comping: the chord on beat 1, a short push on the swung & of 2 every other bar"""
    for i, c in enumerate(chords):
        t = t0 + i * per * B
        for j, m in enumerate(CH[c][1]): N('vib', t + j * .012, 'vibraphone', m, 1.1, vel * rv(), .25)
        if push and i % 2 == 1:
            for j, m in enumerate(CH[c][1][1:]): N('vib', t + B + SW + j * .01, 'vibraphone', m, .3, vel * .7, .25)


def brushes(t0, t1, v=.3):
    for k, t in enumerate(np.arange(t0, t1 - 1e-6, B)):
        if k % 2 == 0: add(ST['drums'], swish(.44, v), t, 1, -.15)
        else: add(ST['drums'], btap(v * .9), t, 1, -.15)


def ride(t0, t1, v=.32):
    for k, t in enumerate(np.arange(t0, t1 - 1e-6, B)):
        Hit('drums', t, 'sus_cymbal', 'stick', v * (1.15 if k % 2 else .9) * rv(), .35, .7)
        if k % 2: Hit('drums', t + SW, 'sus_cymbal', 'stick', v * .7 * rv(), .35, .6)
        if k % 2: Hit('drums', t, 'hihat', 'pedal', v * 1.2, -.3, .6)


def arp(t0, chords, vel=.3, per=4):   # swung vibes arpeggio, up and down the voicing
    for i, c in enumerate(chords):
        v = CH[c][1]; seq = v + v[-2:0:-1]
        for k in range(per * 2):
            t = t0 + (i * per + k // 2) * B + (SW if k % 2 else 0)
            N('vib', t, 'vibraphone', seq[k % len(seq)] + 12 * (k // len(seq) % 2), .3, vel * rv(), -.25)


# ------------------------------------------------------------------ 0–6 · window: the night-light motif (A–D–F, a minor question) over a bowed pad
N('vib', 0.0, 'vibraphone_bowed', 'D4', 5.6, .5, -.25, .5, attack=1.0)
N('vib', 0.2, 'vibraphone_bowed', 'A4', 5.4, .45, .25, .4, attack=1.2)
for t, p, d in [(0, 'A4', .5), (.5, 'D5', .5), (1, 'F5', 1), (2, 'A4', .5), (2.5, 'D5', .5), (3, 'E5', 1),
                (4, 'A4', .5), (4.5, 'D5', .5), (5, 'F5', .5), (5.5, 'A5', .5)]:
    N('vib', t, 'vibraphone', p, d, .55 * rv(), .1)
# ------------------------------------------------------------------ 6–10 · board: the bass enters in half notes; brush swishes
for t, p in [(6, 'D2'), (7, 'A1'), (8, 'D2'), (9, 'C2')]: N('bass', t, 'jazz_bass', p, .95, .72 * rv())
for t in [6, 7, 8, 9]: add(ST['drums'], swish(.46, .22), t, 1, -.15)
comp(6.0, ['Dm9', 'Dm9'], .3, push=False)
Hit('drums', 9.0, 'sus_cymbal', 'hit', .45, .3, .5)                     # the crack lands on bar 5, beat 3
# ------------------------------------------------------------------ 10–16 · lobby: bass pedal on D only; a far ping on the clock call-out
for t in np.arange(10, 16, 1.0): N('bass', t, 'jazz_bass', 'D2', .9, (.55 if t % 2 == 0 else .38) * rv())
N('vib', 10.0, 'vibraphone_bowed', 'A3', 5.8, .3, 0, .35, attack=1.6)
N('vib', 12.5, 'vibraphone', 'E6', 1.2, .32, .3)
# ------------------------------------------------------------------ 16–20 · the lift: muted-trumpet stab (Eb over D); the vibes climb with the needle
N('lead', 16.0, 'trumpet_mute', 'D#4', .38, .85, .1, .9); N('lead', 16.0, 'trumpet_mute', 'A4', .38, .6, .1, .6)
N('bass', 16.0, 'jazz_bass', 'D2', 1.6, .8)
for k, p in enumerate(['D4', 'E4', 'F4', 'G4', 'A4', 'A#4', 'C5', 'D5']): N('vib', 16.29 + .2 * k, 'vibraphone', p, .4, .42 + .03 * k, -.2 + .05 * k)
N('vib', 18.0, 'vibraphone_bowed', 'D#5', 1.5, .4, .3, .5, attack=.3)
N('bass', 18.0, 'jazz_bass', 'D1', 1.5, .6)
Hit_end('drums', 19.9, 'sus_cymbal', 'cresc', .45, .2, .45)          # swells into the whip pan
# ------------------------------------------------------------------ 20–26 · stairs: walking bass, brushes on 2 and 4, vibes comping Dm9
walk(20, ['Dm9', 'Dm9', 'Gm9'], .66); brushes(20, 26, .3); comp(20, ['Dm9', 'Dm9', 'Gm9'], .32)
N('vib', 22.0, 'vibraphone_hard', 'A5', .6, .45, .3)                     # the footprint call-out
# ------------------------------------------------------------------ 26–38 · the lit office: thinner; a muted-trumpet question; everything drops at 32 but the bass
walk(26, ['Dm9', 'A7b9', 'Dm9'], .56); brushes(26, 32, .22)
for t, p, d in [(26.5, 'D4', .5), (27.0, 'F4', .5), (27.5, 'E4', 1.4), (30.0, 'D4', .5), (30.5, 'F4', .5), (31.0, 'G#4', 1.0)]:
    N('lead', t, 'trumpet_mute', p, d, .5 * rv(), .2, .7)
for t, p in [(32.0, 'D2'), (33.0, 'D2'), (34.0, 'A1')]: N('bass', t, 'jazz_bass', p, .9, .5)
for m in ['D5', 'D#5', 'A5']: N('vib', 34.5, 'vibraphone_hard', m, .9, .9, .1)        # the lamp relights behind him
N('lead', 34.5, 'trumpet_mute', 'D#4', .3, .75, .1, .7)
N('vib', 35.0, 'vibraphone_bowed', 'D#5', 2.9, .35, .3, .45, attack=.6)
for t in [35.0, 36.0, 37.0]: N('bass', t, 'jazz_bass', 'D2', .8, .42)
# ------------------------------------------------------------------ 38–46 · the row: bass tremolo pedal, one rising note per door, flute flutter; total cut 42–44
for t in np.arange(38, 42, .25): N('bass', t, 'jazz_bass', 'D2', .22, (.42 + .14 * (t - 38) / 4) * rv())
for t, p in zip([38, 39, 40, 41], ['A4', 'A#4', 'B4', 'C5']): N('vib', t, 'vibraphone_hard', p, .9, .55 + .05 * (t - 38), .1)
for i, t in enumerate(np.arange(38.0, 41.875, .125)): N('lead', t, 'flute', 'F5' if i % 2 == 0 else 'F#5', .12, .32 + .03 * (t - 38), .3, .4)
for t in np.arange(44, 46, .25): N('bass', t, 'jazz_bass', 'D2', .22, .48 * rv())
for t in [44.5, 45.0, 45.5]: Hit('drums', t, 'sus_cymbal', 'stick', .38, .3, .7)
# ------------------------------------------------------------------ 46–54 · the climb: double time; the crack; a bowed tremolo while he hangs
line = [38, 41, 45, 48, 46, 45, 41, 40, 38, 41, 43, 45]
for k, t in enumerate(np.arange(46, 49, .25)):
    Hit('drums', t, 'sus_cymbal', 'stick', (.38 if k % 2 == 0 else .26) * rv(), .3, .6)
    N('bass', t, 'jazz_bass', line[k % len(line)], .22, .62 * rv())
for t in [46.0, 46.375, 46.75, 47.25, 47.5, 48.0, 48.375, 48.75]: Hit('drums', t, 'conga', 'muted', .5 * rv(), -.35, .6)
Hit('drums', 49.0, 'bass_drum', None, .95, 0, 1.1); Hit('drums', 49.0, 'snare2', 'on', .85, 0, .7); Hit('drums', 49.0, 'sus_cymbal', 'hit', .7, .3, .55)
N('bass', 49.2, 'jazz_bass', 'D1', 2.7, .55)
for i, t in enumerate(np.arange(49.25, 52.0, .125)):          # a nervous mallet tremolo, a half step apart, swelling
    N('vib', t, 'vibraphone', 'D5' if i % 2 == 0 else 'D#5', .2, (.22 + .2 * (t - 49.25) / 2.75) * rv(), -.2 if i % 2 == 0 else .2)
N('vib', 49.3, 'vibraphone_bowed', 'A3', 2.6, .5, 0, .8, attack=.5)
Hit('drums', 49.35, 'sus_cymbal', 'roll', .32, .25, .55, dur=2.6)
for k, t in enumerate(np.arange(52.5, 54, .25)):
    Hit('drums', t, 'sus_cymbal', 'stick', (.34 if k % 2 == 0 else .24) * rv(), .3, .55)
    N('bass', t, 'jazz_bass', line[(k + 4) % len(line)], .22, .55 * rv())
# ------------------------------------------------------------------ 54–60 · hide: half time; a tritone drone that thins out by 59.5
N('vib', 54.0, 'vibraphone_bowed', 'D4', 5.3, .45, -.2, .55, attack=.4)
N('vib', 54.0, 'vibraphone_bowed', 'G#4', 5.3, .36, .2, .42, attack=.6)
for t in [54.0, 55.0]: N('bass', t, 'jazz_bass', 'D2', .9, .5)
Hit('drums', 56.5, 'gran_cassa', 'hit', .6, 0, .7)
N('bass', 58.0, 'jazz_bass', 'D1', 1.4, .35)
# ------------------------------------------------------------------ 60–66 · nothing at all
# ------------------------------------------------------------------ 66–70 · the reveal: a comic fall, a bonk, a beat of silence, one soft Dmaj7 on the blink
for k, p in enumerate(['D6', 'C6', 'A#5', 'A5', 'G5', 'F5', 'E5', 'D5', 'C5', 'A#4', 'A4', 'G4', 'F4', 'E4', 'D4']):
    N('vib', 66.12 + k * .026, 'vibraphone_hard', p, .25, .65, .1, .8)
Hit('drums', 66.5, 'conga', 'tumba', .9, -.1, .9)
for j, m in enumerate(['D4', 'F#4', 'A4', 'C#5']): N('vib', 68.0 + j * .02, 'vibraphone', m, 1.9, .38, .2)
N('bass', 68.0, 'jazz_bass', 'D3', 1.9, .3)
# ------------------------------------------------------------------ 70–80 · 8:59: the glockenspiel plays the motif slowly; a flute under the child; ticks alone under the decision
for t, p, d in [(70.5, 'A5', 1.0), (71.5, 'D6', 1.0), (72.5, 'F6', 1.4), (75.0, 'A5', .8), (75.5, 'D6', .8), (76.0, 'E6', 1.2)]: N('lead', t, 'glockenspiel', p, d, .45, .2, .85)
N('vib', 73.0, 'vibraphone_bowed', 'D4', 3.8, .3, -.2, .4, attack=1.0)
N('lead', 74.0, 'flute', 'A4', 1.9, .42, -.1, .6, attack=.25); N('lead', 76.0, 'flute', 'G4', 1.0, .36, -.1, .55, attack=.1)
N('bass', 79.0, 'jazz_bass', 'A1', .9, .45)
N('vib', 79.0, 'vibraphone_bowed', 'C#5', .95, .35, .2, .45, attack=.4)
# ------------------------------------------------------------------ 80–90 · the face: the full combo in D major; the motif turned major on the flute
prog = ['Dmaj9', 'Bm9', 'Em9', 'A13', 'Dmaj9', 'Gmaj9', 'A13']   # 80 | 82 | 84 85 | 86 | 88 89 → 90
walk(80, ['Dmaj9', 'Bm9'], .7); walk(84, ['Em9', 'A13'], .68, per=2); walk(86, ['Dmaj9', 'Dmaj9', 'Gmaj9', 'A13'], .7, per=2)
ride(80, 90, .3); brushes(80, 90, .22)
arp(80, ['Dmaj9', 'Bm9'], .28); arp(84, ['Em9', 'A13'], .28, per=2); arp(86, ['Dmaj9', 'Dmaj9', 'Gmaj9', 'A13'], .28, per=2)
comp(80, ['Dmaj9', 'Bm9'], .3, push=False); comp(84, ['Em9', 'A13'], .3, per=2, push=False); comp(86, ['Dmaj9', 'Dmaj9', 'Gmaj9', 'A13'], .3, per=2, push=False)
for t, p, d in [(80.0, 'A4', .5), (80.5, 'D5', .5), (81.0, 'F#5', .95), (82.0, 'E5', .5), (82.5, 'F#5', .5), (83.0, 'A5', .95),
                (84.0, 'G5', .5), (84.5, 'F#5', .5), (85.0, 'E5', .95), (86.0, 'D5', .95), (87.0, 'A5', .95),
                (88.0, 'F#5', .5), (88.5, 'E5', .5), (89.0, 'D5', 1.4)]:
    N('lead', t, 'flute', p, d, .55 * rv(), -.1, .85, attack=.03)
Hit('drums', 86.0, 'sus_cymbal', 'hit', .5, .3, .5)
# ------------------------------------------------------------------ 90–94 · tea: vibes and bass, brushes
for t, p in [(90, 'D2'), (91, 'A1'), (92, 'G1'), (93, 'A1')]: N('bass', t, 'jazz_bass', p, .95, .55 * rv())
comp(90, ['Dmaj9', 'Gmaj9'], .3, push=True); brushes(90, 94, .2)
# ------------------------------------------------------------------ 94–96 · the wink: soft; a glockenspiel ting
for j, m in enumerate(CH['Dmaj9'][1]): N('vib', 94.0 + j * .015, 'vibraphone', m, 1.8, .26, .2)
N('lead', 94.5, 'glockenspiel', 'A6', .9, .45, .3, .6)
N('bass', 94.0, 'jazz_bass', 'D2', 1.8, .4)
# ------------------------------------------------------------------ 96–102 · title: a final D6/9 on the vibes over a high soft bass, left to ring
for j, m in enumerate(['D4', 'F#4', 'B4', 'E5', 'A5']): N('vib', 96.5 + j * .03, 'vibraphone', m, 5.0, .5 - .03 * j, .1)
N('vib', 96.5, 'vibraphone_bowed', 'D5', 5.0, .28, -.2, .35, attack=.8)
N('bass', 96.5, 'jazz_bass', 'D3', 4.5, .4)

# ------------------------------------------------------------------ bounce
mix = sum(ST[k] * GAIN[k] for k in ST)
mix[int(42.0 * SR):int(44.0 * SR)] *= 0.0          # the torch dies: two bars of silence, hard cut
mix[int(60.0 * SR):int(66.0 * SR)] *= 0.0          # under the desk: no music until the reveal
pk = np.abs(mix).max(); mix = mix / pk * 0.89 if pk > 0.89 else mix
sf.write(os.path.join(OUT, 'score.wav'), mix.astype(np.float32), SR, subtype='FLOAT')
print('score.wav', round(len(mix) / SR, 2), 's, peak', round(float(np.abs(mix).max()), 3))
