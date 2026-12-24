"""The score. One tune, D E G A B, at different sizes. It is always one note short; the note is the answer to a greeting.
   monster : the clarinet tune slowed eight times (three octaves down), one theme beat to eight film beats, with low brass standing on it
   cascade : the same clarinet at human speed, a foxtrot; it stops where the last note should be
   greeting: he lifts his hat (B, A) and the giant answers (D). Then the tune at ×1, ×2, ×4 and ×8 at once
   last bar: he lifts his hat to us (B, A). The answer is our light switch."""
from common import *
S.seed(1925); rng = np.random.default_rng(1925)
TUNE = [(0, .5, 'A4'), (.5, .5, 'B4'), (1, 1.5, 'D5'), (2.5, .5, 'B4'), (3, 1, 'A4'), (4, .5, 'G4'), (4.5, .5, 'A4'), (5, 2, 'B4'), (8, .5, 'A4'), (8.5, .5, 'B4'), (9, 1.5, 'D5'), (10.5, .5, 'E5'), (11, 1, 'D5'), (12, 1, 'B4'), (13, 1, 'A4')]
LAST = (14, 'D5'); m = S.midi
bus = {k: buf() for k in ('hall', 'close', 'glass', 'deep')}; used = set()
def n(b, t, inst, p, d, v=.6, pan=0., g=1., loose=.006, **kw):
    used.add(inst); t = max(0, t + rng.normal(0, loose)); v = float(np.clip(v * (1 + rng.normal(0, .035)), .02, 1))
    x = S.hit(inst, p, v, d) if S.load(inst).kind == 'hit' else S.note(inst, p, d, v, **kw)
    add(bus[b], x, t, g, pan)
def ch(b, t, inst, ps, d, v=.6, pan=0., g=1., wide=.25, **kw):
    for i, p in enumerate(ps): n(b, t, inst, p, d, v, pan + (wide * (2 * i / (len(ps) - 1) - 1) if len(ps) > 1 else 0), g, **kw)
def arp(b, t, inst, ps, step, d, v=.5, pan=0., g=1., to=None, wide=.4):
    for i, p in enumerate(ps): k = i / max(1, len(ps) - 1); n(b, t + i * step, inst, p, d, v if to is None else v + (to - v) * k, pan + wide * (2 * k - 1), g, loose=.004)
def put(b, t, x, g=1., pan=0.): add(bus[b], x, t, g, pan)
def swell(inst, ps, d, v=.5, up=.8, down=.15, pan=0.):                                   # a chord that grows out of nothing
    out = None
    for p in ps: used.add(inst); y = S.note(inst, p, d, v); out = y if out is None else out[:min(len(out), len(y))] + y[:min(len(out), len(y))]
    return env(out, [(0, 0), (d * up * .5, .35), (d * up, 1), (d, 1 - down), (len(out) / SR, 0)]) / len(ps) ** .5

# ================================================================ the tune as weather: ×8, film beats 0–112
GAIN = lambda t: np.interp(t, [0, 6, 20, 28, 33, 35, 38, 40, 43, 47.8, 49.5, 59, 60, 64, 67.9, 71, 77], [.85, .9, 1, .9, .8, .45, .45, .7, .8, .85, .36, .40, .95, .85, .95, .70, .75])
live = lambda y, t: y * GAIN(t + np.arange(len(y)) / SR).astype(np.float32)               # its size follows the story, also inside a held note
for b0, d0, p in TUNE:
    t0, t1 = fb(b0 * 8), fb((b0 + d0) * 8); t0 = max(t0, HIT['light'] + .05); q = m(p) - 36
    if p == 'D5' and abs(b0 - 9) < .1: t0 += .9                                          # the crash is still ringing
    if b0 == 13: t1 = HIT['window']
    d = t1 - t0; used.update(['clarinet', 'tuba', 'contrabass', 'bassoon', 'trombone'])
    y = slow(S.note('clarinet', m(p), d / 8 + .10, .8), 8); y = env(y, [(0, 0), (.45, 1), (d, .85), (d + .75, 0), (len(y) / SR + 1, 0)]); put('deep', t0, live(norm(y, .36), t0))
    y = slow(S.note('trombone', m(p) - 12, d / 4 + .15, .5), 4); y = env(y, [(0, 0), (.7, 1), (d, .8), (d + .6, 0), (len(y) / SR + 1, 0)]); put('deep', t0, live(norm(y, .16), t0), 1, -.25)
    for inst, o, v, k, pan in [('contrabass', 0, .55, .85, .3), ('tuba', 0, .62, .80, -.15), ('bassoon', 12, .30, .20, .2)]:
        y = S.note(inst, q + o, d + .1, v); y = env(y, [(0, 0), (.5, 1), (d * .7 + .3, .75), (d + .35, .55), (len(y) / SR + .01, 0)]); put('hall', t0, live(y, t0), k, pan)

# ================================================================ I · street
ENG = ['D7', 'C7', 'A6', 'F6', 'E6', 'D6', 'C6', 'A5', 'F5', 'E5', 'D5', 'C5', 'A4', 'F4', 'E4', 'D4', 'C4', 'A3', 'F3', 'E3', 'D3', 'A2', 'F2', 'D2']
for i, p in enumerate(ENG):                                                              # gold lines run down the tower
    t = 2.25 + i * .128; n('glass', t, 'harp', p, 2.2, .50 - .006 * i, -.5 + i / 23, 1.0); i % 2 or n('glass', t, 'glockenspiel', max(m(p), 79), 1.6, .20, .5 - i / 23, .32)
put('hall', 2.9, swell('violas', ['D4', 'F4'], 3.2, .40, .7), .62, .25); put('hall', 5.9, swell('cellos', ['A3'], 4.4, .40, .5), .62, -.2); put('hall', 5.9, swell('violas', ['D4', 'F4'], 4.4, .38, .5), .60, .3); put('hall', 5.4, swell('violins', ['A5'], 4.6, .28, .6), .42, -.3)
t = HIT['hatUp']; n('hall', t, 'clarinet', 'B4', .40, .55, .05, .95); n('hall', t + .375, 'clarinet', 'A4', 1.75, .50, .05, .90, release=.5); ch('glass', t + .375, 'harp', ['D3', 'A3', 'F4'], 2.5, .38, -.1, .8)
for k, (p, v) in enumerate([('G#4', .28), ('B4', .34), ('F5', .42), ('G#5', .5)]): y = S.note('violins_trem', p, 1.62 - .1 * k, v, release=.05); put('hall', 8.86 + .1 * k, env(y, [(0, 0), (1.45 - .1 * k, 1), (9, 1)]), .62, -.4 + .25 * k)
used.add('violins_trem'); n('hall', 9.0, 'gran_cassa', 'roll', 1.5, .30, 0, .55)
t = HIT['burst']; n('hall', t, 'gran_cassa', 'hit', 3, .85, 0, .9); n('hall', t, 'gong2', 'big', 5, .30, .2, .38); arp('glass', t, 'harp', ['D3', 'F3', 'A3', 'C4', 'E4', 'F4', 'A4', 'C5', 'E5', 'F5', 'A5', 'C6', 'E6'], .026, 1.6, .62, 0, .9)
for q in np.sort(rng.uniform(.35, 2.5, 13)): n('glass', t + q, rng.choice(['harp', 'glockenspiel', 'violins_pizz']), rng.choice(['D6', 'A5', 'B5', 'G5']), 1.2, .34 * (1 - q / 4), rng.uniform(-.7, .7), .55)
for p, stop, pan in [('E6', 'star1', -.5), ('D6', 'star2', .4), ('B5', 'star3', -.2), ('A5', 'star4', .15)]:       # a chord that loses a note with every rank of stars
    t1 = HIT[stop]; y = S.note('violins', p, t1 - 13.35, .32, release=.10); put('hall', 13.35, env(y, [(0, 0), (1.2, .8), (t1 - 13.35, 1), (t1 - 13.25, 0)]), .62, pan); n('glass', t1, 'glockenspiel', p, 2.2, .42, pan, .55); n('glass', t1, 'harp', m(p) - 24, 2.2, .55, pan, .9); n('hall', t1, 'contrabass_pizz', m(p) - 48 if m(p) - 48 > 28 else m(p) - 36, 1.0, .55, 0, .7)
put('hall', 13.4, swell('violins_trem', ['E5', 'F5'], 1.7, .30, .85, .6), .42, .1)
t = HIT['jolt']; n('hall', t, 'gran_cassa', 'hit', 3, .95, 0, 1.0); n('hall', t, 'timpani', 'F2', 2, .8, .2, .8); ch('hall', t, 'trombone', ['B2', 'F3'], .75, .75, -.2, .55); n('hall', t, 'tuba', 'F1', .9, .8, 0, .7)
RUN = ['D3', 'A2', 'D3', 'F3', 'E3', 'C#3', 'E3', 'G3', 'F3', 'D3', 'F3', 'A3', 'G#3', 'F3', 'G#3', 'B3']; s16 = .1875
for i, p in enumerate(RUN):
    t = 18.0 + i * s16; v = .52 + .40 * i / 15; n('hall', t, 'cellos_spic', p, .2, v, -.3, .95); n('hall', t, 'violas_pizz', p, .2, v * .6, .3, .45)
    if i >= 4: n('hall', t, 'violins_spic', m(p) + 12, .2, v * .8, .35, .6)
    if i >= 8: n('hall', t, 'violins_spic', m(p) + 24, .2, v * .8, -.35, .5); n('hall', t, 'xylophone', m(p) + 24, .3, v * .6, .2, .28)
    if i % 4 == 0: n('hall', t, 'contrabass_pizz', 'A1', .6, .8, 0, .9); n('hall', t, 'timpani', 'F2' if i < 8 else 'A2', .8, .45 + .03 * i, .1, .5)
for t, ps in [(19.5, ['A2', 'E3', 'G3']), (20.25, ['A2', 'F3', 'B3']), (20.625, ['A2', 'E3', 'C#4']), (20.8125, ['A2', 'G3', 'C#4'])]: ch('hall', t, 'trombone_stac', ps, .25, .8, -.1, .55); n('hall', t, 'tuba_stac', 'A1', .25, .8, 0, .6)
for i in range(8): n('hall', 20.25 + i * s16 / 2, 'clarinet_stac', m('G#4') + i, .1, .55 + .04 * i, .15, .55)
n('hall', 19.5, 'snare', 'roll', 1.48, .42, .2, .42)

# ================================================================ II · lobby
b = lambda x: B('lobby', x)
for i, (q, p) in enumerate([(2, 'D3'), (3, 'F3'), (4, 'G2'), (5, 'B2'), (6, 'D3'), (7, 'F3'), (12, 'B2')]): n('hall', b(q), 'cellos_pizz', p, .5, .52, -.25, .95); n('hall', b(q), 'contrabass_pizz', m(p) - 12 if m(p) > 42 else p, .6, .5, .15, .75)
for q, p in [(2.5, 'A3'), (3.5, 'G#3'), (4.5, 'F3'), (5.5, 'F3'), (6.5, 'G#3'), (7.5, 'A3')]: n('hall', b(q), 'bassoon_stac', p, .15, .45, .3, .62)
put('hall', HIT['jade'] - .25, swell('violins_trem', ['G#4', 'D5'], 1.75, .42, .85, .2), .55, .25); put('hall', HIT['jade'] - .2, swell('clarinet', ['F3', 'B3'], 1.6, .40, .7), .55, -.2)
t = HIT['button']; ch('hall', t, 'trombone', ['G2', 'C#3', 'F3'], .9, .62, -.2, .52, release=.5); n('hall', t, 'gong2', 'small', 4, .35, .3, .45); ch('glass', t, 'glockenspiel', ['B6', 'F7'], 2, .40, .4, .5); n('hall', t, 'tuba', 'G1', 1.0, .6, 0, .6)
for i, p in enumerate(['A3', 'A#3', 'B3', 'C#4']): t = HIT[f'dial{i + 1}']; n('hall', t, 'violins_pizz', p, .4, .6, -.2, .75); n('hall', t, 'cellos_pizz', m(p) - 12, .4, .6, .2, .85); n('hall', t, 'xylophone', m(p) + 12, .4, .45, .35, .42); n('hall', t + SEC['lobby']['beat'] / 2, 'bassoon_stac', m(p) - 12, .15, .4, -.3, .5)
t = HIT['ding']; n('glass', t, 'hand_chimes', 'E6', 3, .6, .1, .8); n('glass', t, 'glockenspiel', 'E7', 2.5, .5, .1, .5); n('glass', t, 'triangle', 'open', 2.5, .22, .1, .25)
for inst, ps, g, pan in [('cellos', ['B2', 'F#3'], .72, -.3), ('violas', ['D4', 'A4'], .62, .3), ('violins', ['C#5', 'F#5'], .50, 0)]: put('hall', HIT['ding'] + .1, swell(inst, ps, 2.5, .42, .75, .35), g * 1.9, pan)
arp('glass', 29.10, 'harp', ['B2', 'F#3', 'A3', 'D4', 'F#4', 'A4', 'C#5', 'D5', 'F#5', 'A5', 'C#6', 'E6'], .088, 2, .42, 0, .85)
put('hall', 29.4, swell('horn', ['F#4'], 1.6, .40, .7), .55, -.1)
for inst, ps, g, pan in [('cellos', ['B2', 'F3'], .80, -.3), ('violas', ['D4', 'G#4'], .70, .3), ('violins_trem', ['F5', 'B5'], .55, 0), ('trombone', ['B2', 'F3'], .35, -.1)]: put('hall', 31.2, swell(inst, ps, 2.82, .55, .98, .0), g, pan)
n('hall', 32.5, 'snare', 'roll', 1.5, .30, .2, .30); t = HIT['shut']; n('hall', t, 'gran_cassa', 'hit', 2, .8, 0, .8); n('hall', t, 'timpani', 'A2', 1.5, .7, .1, .6)

# ================================================================ III · lift: a walk that only goes up, then stops
b = lambda x: B('lift', x)
for i in range(8): n('close', b(i), 'jazz_bass', m('D2') + i, .55, .80, 0, 1.6)
for q, d, p in [(1, .45, 'D5'), (1.5, .45, 'F5'), (2, .22, 'E5'), (2.25, .22, 'C#5'), (2.5, 1.2, 'D5'), (4.5, .45, 'F5'), (5, .45, 'G#5'), (5.5, .22, 'G5'), (5.75, .22, 'E5'), (6, 1.0, 'F5'), (7, .45, 'G#5'), (7.5, .40, 'A5')]: n('close', b(q), 'trumpet_mute', p, d * SEC['lift']['beat'] * .92, .56, .25, .62, release=.10)
for i in range(8):
    for q, v in [(0, .30), (.66, .16)]: n('close', b(i + q), 'hihat', 'closed', .3, v * (1.35 if i % 2 else 1), .35, .34)
    if i % 2: ch('close', b(i), 'upright', [m(p) + (i // 4) * 2 for p in ('F3', 'A3', 'B3', 'D4')], .12, .46, -.35, .42, .1)
    n('close', b(i), 'snare', 'off', .3, .16 if i % 2 else .09, .1, .40)
t = HIT['jolt2']; ch('hall', t, 'upright', ['C1', 'C#1', 'F#1'], 2.5, .85, 0, .9); n('hall', t, 'timpani', 'F2', 1.5, .8, .2, .7); put('close', t, bend('trumpet_mute', 'A5', 'B4', .55, .6), .5, .25)
put('hall', t + .3, swell('violin', ['B6'], 1.7, .25, .8), .34, .2); put('hall', t + .3, swell('vibraphone_bowed', ['B4', 'F5'], 1.8, .4, .8), .5, -.2)
t = HIT['snap']; n('hall', t, 'contrabass_pizz', 'E1', 1.5, 1, 0, 1.1); n('hall', t, 'clash', 'short', 1, .45, .3, .3); n('hall', t, 'xylophone', 'F6', .4, .8, .2, .4)
for i in range(5):
    t = b(11 + i); y = S.note('violins_trem', m('G#4') + i, .60, .34 + .09 * i, release=.12); put('hall', t, y, .62, -.3); y = S.note('violins_trem', m('D4') + i, .60, .34 + .09 * i, release=.12); put('hall', t, y, .60, .3); n('hall', t, 'cellos_spic', m('G#2') + i, .2, .4 + .1 * i, 0, .8); n('hall', t + .29, 'cellos_spic', m('G#2') + i, .2, .35 + .1 * i, 0, .7)
n('hall', 41.4, 'gran_cassa', 'roll', 1.85, .34, 0, .5)
t = HIT['out']; ch('hall', t, 'horn', ['A3', 'E4'], 1.0, .40, -.2, .5, release=.6); ch('hall', t, 'violas', ['G4', 'C#5'], 1.0, .35, .3, .4, release=.6)
t = HIT['fall']                                                                          # the car goes: every string slides down after it
for inst, a, z, g, pan in [('violins', 'D6', 'D4', .62, -.5), ('violins', 'B5', 'G#3', .55, .5), ('violas', 'F5', 'B3', .60, .2), ('cellos', 'A4', 'D2', .85, -.2), ('trombone', 'D4', 'F2', .55, 0)]: used.add(inst); y = bend(inst, a, z, 2.72, .62, 1.25); put('hall', t + .05, env(y, [(0, .25), (2.4, 1), (3, 1)]), g * 1.4, pan)
n('hall', 45.9, 'snare', 'roll', 1.4, .55, .2, .42)
t = HIT['crash']; n('hall', t, 'gran_cassa', 'hit', 5, 1, 0, 1.15); n('hall', t, 'gong2', 'big', 7, .72, .1, .62); n('hall', t, 'crash', None, 4, .62, -.2, .36); ch('hall', t, 'trombone', ['B1', 'F2', 'C3'], .8, .9, -.1, .5, release=.9); n('hall', t, 'tuba', 'F1', .9, .95, 0, .75, release=.9); ch('hall', t, 'upright', ['C1', 'C#1', 'F#1', 'G1'], 4, .95, 0, .8); n('hall', t, 'timpani', 'F2', 2, .95, .2, .8)

# ================================================================ IV · office: all five notes at once, frozen into one light
t = HIT['flare']
for inst, ps, g, pan, dt in [('cellos', ['D3', 'A3'], .62, -.25, 0), ('violas', ['E4', 'B4'], .55, .25, .15), ('violins', ['G4', 'D5'], .44, -.35, .3), ('violins', ['A5', 'E6'], .30, .35, .5), ('vibraphone_bowed', ['B4', 'E5'], .55, .1, .1), ('organ_soft', ['D3', 'A3', 'E4'], .26, 0, .1), ('horn', ['A3', 'E4'], .34, -.1, .2)]:
    used.add(inst); d = 6.6 - dt
    for j, p in enumerate(ps): y = S.note(inst, p, d, .46); k = np.arange(len(y)) / SR; y = env(y, [(0, 0), (.75, 1), (2.6, .82), (3.6, .52), (d - .3, .46), (len(y) / SR, 0)]) * (1 - .16 * (1 + np.sin(2 * np.pi * .42 * k + j)) / 2).astype(np.float32); put('hall', t + dt, y, 1.7 * g / len(ps) ** .5, pan)
for i, p in enumerate(['D6', 'B5', 'A5', 'G5', 'E5', 'D5', 'B4', 'A4', 'G4', 'E4']): n('glass', 53.6 + i * .30, 'harp', p, 1.8, .30, -.7 + i * .15, .7)
for i, q in enumerate([56.6, 57.05, 57.55, 58.0, 58.55, 59.1]): n('hall', q, 'cellos_pizz', ['D3', 'E3', 'F3', 'G3', 'G#3', 'A3'][i], .4, .36 + .04 * i, -.3 + .12 * i, .7)
for inst, ps, g, pan in [('trombone', ['E2', 'B2'], .50, -.25), ('tuba', ['E2'], .55, 0), ('horn', ['F3', 'B3'], .46, .25), ('violins_trem', ['E5', 'F5'], .52, .3), ('violins_trem', ['B4', 'A#4'], .44, -.35), ('cellos', ['E2', 'F3'], .70, -.1)]:
    used.add(inst); y = swell(inst, ps, 2.98, .68, .92, .0); put('hall', 59.66, y, g * 2.7, pan)
n('hall', 60.2, 'gran_cassa', 'roll', 2.4, .42, 0, .62)
used.add('violin'); put('hall', 62.74, env(bend('violin', 'A4', 'B6', .80, .45, .8), [(0, .3), (.8, 1)]), .50, .15); put('hall', 63.45, swell('violins_trem', ['B5', 'A#5'], 1.35, .42, .95, .0), .42, .1); put('hall', 63.45, swell('cellos', ['E2', 'B2'], 1.35, .5, .9), .55, -.2)
t = HIT['lose']; arp('glass', t, 'harp', ['D2', 'F2', 'A2', 'B2', 'D3', 'F3', 'A3', 'B3', 'D4', 'F4', 'A4', 'B4', 'D5', 'F5', 'A5', 'B5', 'D6', 'F6', 'A6'], .032, 1.4, .55, 0, .95, .8); n('hall', t, 'sus_cymbal', 'cresc', 2.9, .42, 0, .42)
used.add('flute')
for inst, a, z, g, pan in [('violins', 'A6', 'D4', .55, -.4), ('violins', 'F6', 'A3', .50, .4), ('flute', 'A6', 'D4', .42, .1), ('trombone', 'F4', 'D2', .55, 0)]: put('hall', 66.28, env(bend(inst, a, z, 1.58, .7, 1.3), [(0, .2), (1.4, 1), (2, 1)]), g, pan)
n('hall', 66.5, 'snare', 'roll', 1.36, .62, .2, .50)

# ================================================================ V · fire: the tune in the horns at ×2, over a floor that keeps climbing
b = lambda x: B('fire', x); e8 = SEC['fire']['beat'] / 2
n('hall', b(0), 'gran_cassa', 'hit', 4, 1, 0, 1.2); n('hall', b(0), 'gong2', 'big', 5, .7, .2, .55); n('hall', b(0), 'crash', None, 3, .8, -.2, .46); ch('hall', b(0), 'trombone', ['D3', 'F3', 'B3'], 1.1, .9, -.1, .58); n('hall', b(0), 'tuba', 'D2', 1.3, .95, 0, .8); ch('hall', b(0), 'horn', ['F4', 'B4'], 1.0, .85, .2, .5); n('hall', b(0), 'timpani', 'F2', 1.6, 1, .1, .9)
for i, p in enumerate(['D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C#5', 'D5', 'E5', 'F5', 'G5', 'A5']): t = b(1) + i * e8; n('hall', t, 'violins_spic', p, .15, .6 + .03 * i, -.4 + .07 * i, .75); n('hall', t, 'xylophone', m(p) + 12, .2, .5 + .02 * i, .3, .30)
for i in range(8, 48):
    t = b(i / 2); root = 'B1' if i < 24 else 'A1'; o = [0, 0, 0, 3, 0, 0, 6, 5] if i < 24 else [0, 0, 0, 4, 0, 0, 10, 7]; p = m(root) + 12 + o[i % 8]; v = .62 + .28 * (i - 8) / 40
    n('hall', t, 'cellos_spic', p, .16, v, -.25, .95); n('hall', t, 'contrabass_pizz', p - 12, .25, v, .2, .75)
    if i % 2 == 0: n('hall', t, 'toms', 'low_mallet' if i % 4 == 0 else 'high_mallet', 1, .55 + .3 * (i - 8) / 40, -.4 if i % 4 else .3, .62)
    elif i % 8 in (3, 7): n('hall', t, 'toms', 'high', 1, .5, .4, .45)
    if i % 4 == 2: n('hall', t, 'snare', 'on', .5, .52 + .2 * (i - 8) / 40, .15, .42)
    if i % 8 == 0: n('hall', t, 'gran_cassa', 'hit', 1.6, .75, 0, .75); n('hall', t, 'timpani', 'B2' if i < 24 else 'A2', 1, .7, .1, .6)
    if 16 <= i < 41: q = ['B4', 'D5', 'F5', 'A5', 'B5', 'A5', 'F5', 'D5'] if i < 24 else ['A4', 'C#5', 'E5', 'G5', 'A5', 'G5', 'E5', 'C#5']; up = (i - 16) // 8; n('hall', t, 'violins_spic', m(q[i % 8]) + up, .12, .66, .4, .62); n('hall', t + e8 / 2, 'violins_spic', m(q[(i + 1) % 8]) + up - 12, .12, .55, -.4, .55); n('hall', t + e8 / 2, 'xylophone', m(q[(i + 3) % 8]) + up, .15, .42, .1, .26)
for q, d, p in [(4, 1, 'A3'), (5, 1, 'B3'), (6, 3, 'D4'), (9, 1, 'B3'), (10, 2, 'A3'), (12, 1, 'G3'), (13, 1, 'A3'), (14, 4, 'B3'), (20, 1, 'A3'), (21, 1, 'B3'), (22, 2, 'D4')]:
    L = d * SEC['fire']['beat'] * .94; n('hall', b(q), 'horn', p, L, .85, -.15, .85, release=.15); n('hall', b(q), 'trombone', m(p) - 12 if m(p) - 12 >= 34 else p, L, .78, .1, .50, release=.15); n('hall', b(q), 'horn', m(p) + 12, L, .72, .25, .40, release=.15)
for q, ps in [(11.5, ['F4', 'B4', 'D5']), (15.5, ['G4', 'C#5', 'E5']), (17.5, ['G4', 'C#5', 'E5']), (19.0, ['G#4', 'C#5', 'F5']), (19.5, ['A4', 'D5', 'F5'])]: ch('hall', b(q), 'trumpet_stac', ps, .16, .82, .2, .42)
n('hall', b(20), 'snare', 'roll', 1.56, .7, .15, .52); n('hall', b(20), 'sus_cymbal', 'cresc', 1.6, .6, -.1, .5)
t = HIT['window']; n('hall', t, 'crash', None, 3.5, .85, .1, .52); n('hall', t, 'gran_cassa', 'hit', 3, .95, 0, 1.0); ch('hall', t, 'trombone_stac', ['A2', 'E3', 'G3'], .3, .9, -.1, .6)

# ================================================================ VI · ledge: up to the leading note, which does not resolve
y = S.note('contrabass', 'A1', 5.9, .6, release=.05); put('hall', 77.5, env(y, [(0, 0), (.5, .7), (4.4, .75), (5.85, 1.3), (5.94, 1.3), (6, 0)]), .85); n('hall', 77.6, 'gran_cassa', 'roll', 5.8, .22, 0, .40)
STEPS = [(77.55, 'E5', 'A4'), (78.94, 'F5', 'B4'), (79.69, 'G5', 'B4'), (80.44, 'A5', 'C#5'), (81.19, 'B5', 'E5')]
for i, (t, p, q) in enumerate(STEPS): d = (STEPS[i + 1][0] if i < 4 else HIT['inhale']) - t; n('hall', t, 'violins', p, d, .42 + .05 * i, -.3, .60, release=.18); n('hall', t, 'violins_trem', q, d, .40 + .05 * i, .3, .50, release=.18); n('hall', t, 'violas', m(q) - 5, d, .4, .1, .40, release=.18)
used.add('violin'); put('hall', HIT['reach'], bend('violin', 'A5', 'C#6', .55, .6, 1.6), .62, .05)
for inst, ps, g, pan in [('violins', ['C#6', 'E5'], .72, -.3), ('violins_trem', ['C#6', 'G5'], .66, .3), ('violas', ['A4', 'G4'], .55, .2), ('cellos', ['A2', 'E3'], .60, -.2), ('horn', ['E4', 'G4'], .34, .1), ('flute', ['C#7'], .30, .15)]:
    used.add(inst)
    for p in ps: d = HIT['hush'] - HIT['inhale']; y = S.note(inst, p, d, .75, release=.02); put('hall', HIT['inhale'], env(y, [(0, .22), (d * .6, .5), (d, 1.15), (d + .02, 0)]), g / len(ps) ** .5, pan)
n('hall', HIT['hush'] - 1.45, 'sus_cymbal', 'cresc', 1.42, .55, 0, .45)
t = HIT['gale']; n('hall', t, 'gran_cassa', 'hit', 4, 1, 0, 1.2); n('hall', t, 'gong2', 'big', 5, .8, 0, .6); n('hall', t, 'gran_cassa', 'roll_fast', 3.6, .55, 0, .62); ch('hall', t, 'trombone', ['A1', 'A#1', 'E2', 'B2'], 1.9, .95, -.1, .58, release=.5); n('hall', t, 'tuba', 'F1', 1.9, .95, 0, .8, release=.5); ch('hall', t, 'horn', ['F3', 'A#3', 'E4'], 1.7, .9, .2, .5, release=.5)
for i in range(26): q = t + .05 + i * .075; n('hall', q, 'violins_spic', m('A3') + int(17 + 15 * np.sin(i * .62)), .12, .7, .6 * np.sin(i * .9), .42)
for i, p in enumerate(['A5', 'B5', 'C#6', 'D6', 'E6', 'F6', 'G6', 'A6']): n('hall', 84.45 + i * .088, 'flute', p, .14, .7, -.4 + i * .1, .42)
for inst, a, z, g, pan in [('violins', 'C#6', 'F4', .50, -.5), ('violins', 'A5', 'C#4', .45, .5), ('violas', 'E5', 'G3', .45, .2), ('cellos', 'G4', 'C#2', .62, -.2)]: put('hall', 86.2, env(bend(inst, a, z, 1.95, .55, 1.1), [(0, 1), (1.4, .7), (1.95, .1)]), g, pan)
arp('glass', 86.25, 'harp', ['A6', 'G6', 'E6', 'C#6', 'B5', 'A5', 'G5', 'E5', 'C#5', 'B4', 'A4', 'G4', 'E4', 'C#4', 'B3', 'A3'], .10, 1.2, .5, 0, .7, -.6, .30) if False else [n('glass', 86.25 + i * .10, 'harp', p, 1.2, .50 - .012 * i, .6 - i * .08, .7) for i, p in enumerate(['A6', 'G6', 'E6', 'C#6', 'B5', 'A5', 'G5', 'E5', 'C#5', 'B4', 'A4', 'G4', 'E4', 'C#4', 'B3', 'A3'])]
put('hall', 87.85, swell('vibraphone_bowed', ['B4', 'D5'], .95, .5, .7), .7, .1); put('hall', 87.85, swell('violins', ['F#5', 'G4'], .95, .3, .7), .42, -.1)

# ================================================================ VII · top floor
for t, d, lo, mid, hi, g in [(92.95, 4.6, ['E2', 'B2'], ['G3', 'D4'], None, .55), (97.9, 1.85, ['G2', 'D3'], ['B3', 'F#4'], 'D5', .75), (99.65, 1.8, ['E2', 'B2'], ['G3', 'F#4'], 'B4', .75), (101.35, 1.8, ['C#3', 'G3'], ['B3', 'E4'], 'G5', .75), (103.05, 1.78, ['A2', 'E3'], ['G3', 'D4'], 'B5', .80)]:
    put('hall', t, swell('cellos', lo, d + .35, .36, .5, .3), g, -.25); put('hall', t, swell('violas', mid, d + .35, .34, .5, .3), g * .9, .25)
    if hi: put('hall', t, swell('violins', [hi], d + .3, .30, .6, .3), g * .5, 0)
for t, p in [(95.55, 'B5'), (96.05, 'A5')]: n('glass', t, 'glockenspiel', p, 3, .34, .25, .75); n('glass', t, 'harp', p, 3, .36, .25, .8)      # the shape without stars lifts its hat
n('glass', 94.42, 'harp', 'E4', 2, .28, -.2, .7)
for i, (q, p) in enumerate([(98.1, 'G4'), (98.5, 'B4'), (98.9, 'F#5'), (99.65, 'E4'), (100.05, 'B4'), (100.45, 'F#5'), (101.35, 'C#4'), (101.75, 'G4'), (102.15, 'E5'), (103.05, 'A3'), (103.5, 'D5')]): n('glass', q, 'harp', p, 2, .30, -.3 + .06 * i, .72)
for q, p in [(98.6, 'F#7'), (99.3, 'B6'), (100.2, 'D7'), (100.9, 'F#7'), (101.6, 'G6'), (102.2, 'E7'), (102.9, 'B6')]: n('glass', q, 'glockenspiel', p, 2.5, .16, rng.uniform(-.7, .7), .45)
y = S.note('violin', 'E6', 1.75, .3, release=.05); put('hall', 103.12, env(y, [(0, 0), (1.70, 1), (1.76, 1), (1.82, 0)]), .42, .1)

# ================================================================ VIII · the model: the same tune at the speed of a man
for i, p in enumerate(ENG[:11]): n('glass', HIT['again'] + .75 + i * .118, 'glockenspiel', p, 1.0, .34, -.2 + .04 * i, .72, loose=.002)
b = lambda x: B('model', x); BT = SEC['model']['beat']; SW = .068                        # swung quavers: only the human size of the tune swings
D6, BM, EM, A9, GM = ['F#3', 'A3', 'B3', 'D4'], ['F#3', 'A3', 'D4'], ['G3', 'B3', 'D4'], ['G3', 'B3', 'C#4'], ['F#3', 'B3', 'D4']
def tune(b0, inst, v, g, pan, shift=0, legato=.90, to=99, frm=0, bus_='close'):
    for q, d, p in TUNE:
        if frm <= q < to: n(bus_, b(b0 + q) + (SW if q % 1 else 0), inst, m(p) + shift, d * BT * (legato if d > .5 else .74), v * (1.08 if d > 1 else 1), pan, g, release=.09, loose=.008)
def comp(b0, chords, v=.42, to=99):                                                      # stride piano, two in the bar
    for q, ps in chords:
        if q < to: ch('close', b(b0 + q), 'upright', ps, .13, v, -.3, .46, .12)
C1 = [(1, D6), (3, BM), (5, EM), (7, A9), (9, D6), (11, GM), (12.5, EM), (13.5, A9)]
tune(4, 'clarinet', .66, .98, .08); comp(4, C1)
for q, p in [(0, 'D2'), (2, 'B1'), (4, 'E2'), (6, 'A1'), (8, 'D2'), (10, 'G2'), (12, 'E2'), (13, 'A1')]: n('close', b(4 + q), 'jazz_bass', p, .75, .66, 0, .92)
for q in range(14): q % 2 and n('close', b(4 + q), 'hihat', 'pedal', .25, .30, .35, .32); n('close', b(4 + q), 'snare', 'off', .25, .12 if q % 2 else .06, .1, .42)
for q in (1.5, 5.5, 7.5, 9.5, 12.5): n('close', b(4 + q) + SW, 'woodblock', 'b', .3, .36, .5, .30)
for q, p in [(HIT['hat2'], 'B6'), (HIT['hat2'] + .25, 'A6')]: n('glass', q, 'glockenspiel', p, 1.2, .30, -.3, .5)            # a hat the size of a grain of rice
# second chorus: the band gets up
tune(20, 'trumpet_mute', .72, .72, .15); tune(20, 'clarinet', .5, .44, -.15, 12); tune(20, 'tenor_sax', .55, .46, -.3, -5 + 0) if False else None
for q, d, p in [(0, .5, 'F#4'), (.5, .5, 'F#4'), (1, 1.5, 'B4'), (2.5, .5, 'A4'), (3, 1, 'F#4'), (4, .5, 'D4'), (4.5, .5, 'F#4'), (5, 2, 'G4'), (8, .5, 'F#4'), (8.5, .5, 'F#4'), (9, 1.5, 'B4'), (10.5, .5, 'A#4'), (11, 1, 'A#4'), (12, 1, 'G4'), (13, 1, 'G4')]: n('close', b(20 + q) + (SW if q % 1 else 0), 'alto_sax', p, d * BT * (.88 if d > .5 else .7), .5, -.35, .42, release=.08)
comp(20, [(q + h, ps) for q, ps in [(0, D6), (1, D6), (2, BM), (3, BM), (4, EM), (5, EM), (6, A9), (7, A9), (8, D6), (9, D6), (10, ['G3', 'A#3', 'D4']), (11, ['G3', 'A#3', 'E4']), (12, EM), (13, A9)] for h in (.5,)], .46)
for i, p in enumerate(['D2', 'F#2', 'A2', 'B2', 'E2', 'G2', 'A2', 'C#2', 'D2', 'F#2', 'G2', 'A#2', 'E2', 'A1']): n('close', b(20 + i), 'jazz_bass', p, .46, .76, 0, .98)
for i in range(14):
    n('close', b(20 + i), 'hihat', 'closed', .2, .34 if i % 2 else .22, .35, .34); n('close', b(20 + i + .5) + SW, 'hihat', 'closed', .15, .20, .35, .30); n('close', b(20 + i), 'snare', 'off', .25, .22 if i % 2 else .10, .1, .5)
    if i % 4 == 0: n('close', b(20 + i), 'bass_drum', None, .8, .35, 0, .42)
for q, ps in [(1.5, ['F#3', 'B3']), (3.5, ['F#3', 'A3']), (5.5, ['G3', 'B3']), (7.0, ['G3', 'C#4']), (9.5, ['F#3', 'B3']), (11.5, ['G3', 'A#3'])]: ch('close', b(20 + q), 'trombone_stac', ps, .18, .58, .3, .34)
n('close', b(32.6), 'snare', 'roll', .68, .42, .1, .34)
# he sees what he has done: the third chorus starts too fast and too loud, and breaks off in the middle of a bar
for inst, sh, v, g, pan in [('trumpet', 0, .82, .50, .15), ('alto_sax', -5 + 5, .7, .34, -.3), ('clarinet', 12, .75, .46, -.1), ('violins', 12, .7, .42, .35)]:
    for q, d, p in TUNE[:5]: n('close', b(36 + q), inst, m(p) + sh, d * BT * .86, v, pan, g, release=.08)
for i in range(8): q = i / 2; ch('close', b(36 + q), 'upright', D6 if i < 4 else BM, .10, .5 + .03 * i, -.3, .40, .12); n('close', b(36 + q), 'jazz_bass', ['D2', 'A1', 'F#2', 'A2', 'B1', 'D2', 'F#2', 'A2'][i], .22, .85, 0, .98); n('close', b(36 + q), 'snare', 'on', .3, .36 + .04 * i, .1, .34); n('close', b(36 + q), 'hihat', 'closed', .12, .36, .35, .32); n('close', b(36 + q + .25), 'hihat', 'closed', .12, .24, .35, .28)
n('close', b(38), 'clash', 'short', 1.2, .5, .3, .34); ch('close', b(38), 'trombone', ['F#3', 'B3'], .85, .75, .2, .34, release=.08)
for inst, a, z, g, pan in [('trumpet', 'A4', 'D4', .42, .15), ('trombone', 'B3', 'E3', .42, .3), ('alto_sax', 'F#4', 'B3', .34, -.3)]: put('close', HIT['chest'], env(bend(inst, a, z, .62, .7, .8), [(0, 1), (.62, 0)]), g, pan)
# four seconds in which he has to decide
for inst, ps, g, pan in [('violins_trem', ['B5', 'G5'], .42, .3), ('cellos', ['E2', 'B2'], .62, -.2)]: put('hall', HIT['chest'] + .1, swell(inst, ps, 2.05, .45, .7, .1), g, pan)
for inst, ps, g, pan in [('violins_trem', ['A5', 'G5'], .50, .3), ('violins_trem', ['C#5', 'E5'], .46, -.3), ('cellos', ['A2', 'E3'], .70, -.2), ('contrabass', ['A1'], .60, .1)]:
    used.add(inst); d = HIT['catch'] - 126.9
    for p in ps: y = S.note(inst, p, d, .6, release=.02); put('hall', 126.9, env(y, [(0, .1), (d * .5, .5), (d, 1.1), (d + .02, 0)]), g / len(ps) ** .5, pan)
for t, d, p, v in [(125.00, .92, 'G4', .55), (125.92, .84, 'A4', .60), (126.90, 1.12, 'B4', .72), (128.02, .82, 'A4', .82)]: used.update(['violin', 'clarinet']); n('hall', t, 'violin', m(p) + 12, d, v, .1, .72, release=.05); n('hall', t, 'clarinet', p, d, v * .8, -.1, .60, release=.05)
n('hall', HIT['catch'] - 1.35, 'sus_cymbal', 'cresc', 1.32, .5, 0, .40)

# ================================================================ IX · the hat
put('hall', 132.45, swell('cellos', ['G2', 'D3'], 2.9, .32, .9, .2), .62, -.25); put('hall', 132.7, swell('violas', ['B3', 'F#4'], 2.65, .30, .9, .2), .55, .25)
n('glass', HIT['tiny'], 'glockenspiel', 'A6', 3, .30, 0, .8, loose=0); n('glass', HIT['tiny'], 'triangle', 'muted', .5, .10, 0, .3); put('glass', HIT['tiny'] + .05, swell('vibraphone_bowed', ['A4', 'E5'], 1.9, .32, .4), .55)
b = lambda x: HIT['twin'] + x * SEC['hat']['beat']                                        # from the cut to his own hat
for q, d, p in [(0, .5, 'A4'), (.5, .5, 'B4'), (1, 1.5, 'D5'), (2.5, .5, 'E5'), (3, 1, 'D5'), (4, 1, 'B4')]: n('hall', b(q) + (.03 if q else .1), 'clarinet', p, d * SEC['hat']['beat'] * .98, .52, .05, 1.35, release=.16)
y = S.note('clarinet', 'A4', HIT['off2'] - b(5) - .06, .50, release=.30); put('hall', b(5) + .04, env(y, [(0, 1), (1.6, .8), (2.7, .35), (3.2, 0)]), 1.3, .05)
for q, d, lo, mid, hi in [(0, 2, ['G2', 'D3'], ['B3', 'F#4'], 'A5'), (2, 2, ['F#2', 'C#3'], ['A3', 'E4'], 'C#5'), (4, 1.45, ['E2', 'B2'], ['G3', 'D4'], 'F#5'), (5.45, 2.4, ['A2', 'E3'], ['G3', 'D4'], 'B4')]:
    d *= SEC['hat']['beat']; put('hall', b(q), swell('cellos', lo, d + .3, .42, .45, .25), .80, -.25); put('hall', b(q), swell('violas', mid, d + .3, .40, .45, .25), .72, .25); put('hall', b(q), swell('violins', [hi], d + .25, .32, .5, .3), .34, -.1); arp('glass', b(q), 'harp', [lo[0], lo[1], mid[0], mid[1]], .09, 2, .34, 0, .75, wide=.3)

# ================================================================ X · the greeting
b = lambda x: B('greet', x); GB = SEC['greet']['beat']
put('hall', 143.0, swell('contrabass', ['A1'], 3.6, .4, .7), .60); put('hall', 143.0, swell('violins', ['A5'], 3.5, .24, .6), .34, .2); put('hall', 143.0, swell('cellos', ['E3'], 3.5, .3, .6), .5, -.2)
for t, p in [(144.83, 'E6'), (145.19, 'D6'), (145.54, 'B5'), (145.90, 'A5')]: n('glass', t, 'glockenspiel', p, 2.2, .30, 0, .6); n('glass', t, 'harp', m(p) - 12, 2, .40, 0, .85)
for inst, ps, g, pan in [('tuba', ['A1'], .50, 0), ('contrabass', ['A1'], .75, .1), ('horn', ['E3', 'B3'], .52, -.2), ('violas', ['D4', 'G4'], .62, .3), ('violins', ['B4', 'E5'], .52, -.3), ('trombone', ['A2', 'E3'], .34, .15)]:
    used.add(inst)
    for p in ps: y = S.note(inst, p, 4.3, .55); put('hall', HIT['giant'] - .05, env(y, [(0, 0), (.32, 1), (1.9, .45), (2.6, .42), (4.25, .22), (len(y) / SR, 0)]), 1.35 * g / len(ps) ** .5, pan)
n('hall', HIT['giant'], 'gong2', 'big', 6, .30, 0, .42); n('hall', HIT['giant'], 'gran_cassa', 'hit', 3, .45, 0, .7)
for q, p in [(7, 'A2'), (8, 'B2'), (9, 'C#3')]: n('hall', b(q), 'cellos', p, GB * 1.05, .42 + .02 * q, -.2, .72, release=.3); n('hall', b(q), 'bassoon', p, GB, .35, .2, .42, release=.3)
t = HIT['hat3']; n('hall', t, 'clarinet', 'B4', .40, .62, .05, 1.0); n('hall', t + .375, 'clarinet', 'A4', 1.06, .60, .05, 1.0, release=.35); put('hall', t - .1, swell('violas', ['E4', 'G4'], 1.75, .34, .9, .0), .48, .2); put('hall', t - .1, swell('cellos', ['A2', 'E3'], 1.75, .36, .9, .0), .55, -.2); n('hall', t + .1, 'sus_cymbal', 'cresc', 1.32, .34, 0, .32)
# the answer: the missing note, from below
t = HIT['answer']; used.add('clarinet')
y = slow(S.note('clarinet', 'D5', .75, .9), 8); put('deep', t, env(norm(y, .62), [(0, 0), (.10, 1), (1.6, .75), (5, 0)]), 1.0); y = slow(S.note('horn', 'D4', 1.6, .7), 4); put('deep', t, env(norm(y, .30), [(0, 0), (.15, 1), (2.2, .6), (5, 0)]), 1.0, .2)
for inst, ps, v, g, pan in [('tuba', ['D2'], .8, .80, 0), ('contrabass', ['D2'], .8, .9, .1), ('trombone', ['D3', 'A3'], .72, .66, -.15), ('horn', ['F#3', 'A3', 'D4', 'F#4'], .72, .70, .2), ('cellos', ['D3', 'A3'], .7, .75, -.3), ('violas', ['F#4', 'A4'], .65, .62, .3), ('violins', ['D5', 'F#5', 'A5'], .62, .62, -.2), ('bassoon', ['D3'], .6, .4, .1)]:
    for p in ps: y = S.note(inst, p, 1.75, v, release=.9); put('hall', t + rng.uniform(0, .02), env(y, [(0, .8), (.12, 1), (1.45, .72), (len(y) / SR, 0)]), g / len(ps) ** .5, pan)
n('hall', t, 'timpani', 'D3', 2.5, .75, .1, .8); n('hall', t, 'gran_cassa', 'hit', 3, .6, 0, .8); arp('glass', t + .03, 'harp', ['D3', 'A3', 'D4', 'F#4', 'A4', 'D5', 'F#5', 'A5', 'D6', 'F#6'], .050, 2.6, .55, 0, 1.0)
# proportional canon: one performance of the tune, and the same recording played two, four and eight times slower. The slow ones were always there; they become audible as we back out into them.
t0 = HIT['pull']; perf = np.zeros(int(17 * SR), np.float32)
def ad(x, t, g): s = int(t * SR); e = min(len(perf), s + len(x)); perf[s:e] += x[:e - s] * g
for q, d, p in TUNE + [(14, 1.0, 'D5')]:
    for inst, sh, v, g in [('clarinet', 0, .70, .60), ('flute', 12, .60, .30), ('violin', 12, .55, .20)]: used.add(inst); ad(S.note(inst, m(p) + sh, d * GB * .96, v, release=.14), q * GB, g)
    ad(S.note('glockenspiel', m(p) + 24, 1.4, .42), q * GB, .22); ad(S.note('harp', m(p), 1.6, .55), q * GB, .35)
cut = HIT['us'] - t0
for k, g, pts, pan in [(1, 1.6, [(0, .85), (3, .9), (8.5, 1.0), (cut, 1)], .12), (2, 1.6, [(0, 0), (.6, .10), (1.5, 1), (cut, 1)], -.28), (4, 1.95, [(0, 0), (4.2, .05), (5.1, 1), (cut, 1)], .28), (8, 2.0, [(0, 0), (6.6, .08), (7.4, 1), (cut, 1)], 0)]:
    y = perf if k == 1 else slow(perf[:int((cut + 1) / k * SR) + SR], k); y = y[:int((cut + .02) * SR)]; put('glass' if k == 1 else 'hall' if k == 2 else 'deep', t0, fade(env(y, pts), .005, .06), g, pan)
SEE = lambda t: np.interp(t, [t0, 157, 161.5, cut + t0], [.52, .64, .80, .88])          # it grows with the rooms
for q, d, bass, lo, mid, hi in [(0, 4, 'D2', ['A2', 'D3'], ['F#3', 'A3', 'B3'], ['D5', 'F#5']), (4, 4, 'G2', ['B2', 'D3'], ['G3', 'B3', 'E4'], ['D5', 'G5']), (8, 4, 'B1', ['F#2', 'B2'], ['F#3', 'A3', 'D4'], ['D5', 'F#5']), (12, 1, 'E2', ['B2', 'E3'], ['G3', 'B3', 'D4'], ['B4', 'G5']), (13, 1, 'A1', ['A2', 'E3'], ['G3', 'C#4', 'E4'], ['A4', 'E5']), (14, .96, 'D2', ['A2', 'D3'], ['F#3', 'A3', 'D4'], ['F#5', 'A5'])]:
    t, L, k = t0 + q * GB, d * GB, float(SEE(t0 + q * GB)); fin = q == 14
    for inst, ps, v, g, pan in [('contrabass', [bass], .7, .85, .1), ('tuba', [bass], .55, .62, 0), ('cellos', lo, .6, .72, -.3), ('violas', mid[1:], .55, .55, .3), ('horn', mid[:2], .55, .58, .2), ('trombone', lo, .5, .42, -.15), ('violins', hi, .58, .60, -.2)]:
        for p in ps: y = S.note(inst, p, L, v * k, release=.35 if not fin else .22); put('hall', t + rng.uniform(0, .015), env(y, [(0, .55), (.22, 1), (max(.3, L * .8), .9), (len(y) / SR, 0)]), g * k / len(ps) ** .5, pan)
    if q % 4 == 0 or fin: n('hall', t, 'timpani', 'D3' if bass[0] in 'DG' else 'F#2' if False else 'B2' if bass[0] == 'B' else 'A2', 1.6, .62 * k, .1, .62)
    if q < 12: arp('glass', t, 'harp', [m(x) for x in lo + mid] + [m(x) + 12 for x in lo + mid] + [m(x) for x in hi], GB / 4, 1.6, .42 * k, 0, .62)
for i, t in enumerate([154.32, 157.90, 160.29, 161.93]): n('hall', t - .9, 'sus_cymbal', 'cresc', 1.0, .34 + .05 * i, 0, .32); n('hall', t, 'gran_cassa', 'hit', 2, .55 + .07 * i, 0, .75); n('glass', t, 'triangle', 'open', 2, .16 + .03 * i, .3, .28); n('hall', t, 'gong2', 'big', 3, .22 + .06 * i, 0, .32)
n('hall', 162.0, 'gran_cassa', 'roll', 1.4, .42, 0, .5); n('hall', 162.35, 'sus_cymbal', 'cresc', 1.05, .6, 0, .42); n('hall', HIT['last'], 'crash', None, 1.2, .55, .1, .34); n('hall', HIT['last'], 'gran_cassa', 'hit', 1.6, .8, 0, .9)
# he looks at us. He lifts his hat. (B, A)
n('glass', HIT['us'] + .30, 'glockenspiel', 'A6', 2.5, .28, 0, .7, loose=0)
t = HIT['hat4']; n('hall', t, 'clarinet', 'B4', .40, .55, .05, .95); y = S.note('clarinet', 'A4', 2.6, .52, release=.4); put('hall', t + .375, env(y, [(0, 1), (1.4, .8), (2.9, .0)]), .95, .05); n('glass', t, 'glockenspiel', 'B5', 2, .30, .2, .7); n('glass', t + .375, 'glockenspiel', 'A5', 3, .30, .2, .7)
for q0, d, lo, mid, hi, g in [(165.45, 1.55, ['E2', 'B2'], ['G3', 'D4'], 'F#4', .55), (166.95, 1.75, ['G2', 'D3'], ['B3', 'F#4'], 'A4', .85), (168.38, 2.16, ['A2', 'E3'], ['G3', 'B3'], 'E5', .95)]:
    e = q0 + d > 170; L = 170.54 - q0 if e else d + .3
    for inst, ps, gg, pan in [('cellos', lo, .85, -.25), ('violas', mid, .78, .25), ('violins', [hi], .42, -.1), ('horn', [mid[1]], .30, .1)]:
        y = swell(inst, ps, L, .42, .85 if e else .5, .0 if e else .25); put('hall', q0, y[:int(L * SR) + (900 if e else len(y))] if e else y, g * gg, pan)
y = S.note('violins', 'C#6', 170.54 - 168.9, .34, release=.03); put('hall', 168.9, env(y, [(0, 0), (1.5, 1), (1.64, 1), (1.7, 0)]), .40, .1)
arp('glass', 168.35, 'harp', ['A2', 'E3', 'G3', 'B3', 'C#4', 'E4', 'G4', 'B4', 'C#5', 'E5', 'G5', 'B5', 'C#6', 'E6'], .078, 2.2, .40, 0, .9)
# our switch, on D
t = HIT['end']; y = slow(S.note('clarinet', 'D5', .30, .8), 8); put('deep', t, env(norm(y, .40), [(0, 0), (.02, 1), (1.0, .25), (1.42, 0)]), .9); n('hall', t, 'contrabass_pizz', 'D2', 1.4, .85, 0, 1.0, loose=0); n('hall', t, 'timpani', 'D3', 1.4, .55, 0, .6, loose=0); n('glass', t, 'glockenspiel', 'D6', 1.4, .22, 0, .5, loose=0); n('glass', t, 'harp', 'D3', 1.4, .5, 0, .8, loose=0)

def tilt(x): lo = lp(x, 72, 1); return x - .42 * lo + .30 * bp(x, 160, 900, 1)                # less of the note you only feel, more of the one you hear
if __name__ == '__main__':
    out = room(bus['hall'], .62, .27, .55, 3, .022) + room(bus['close'], .22, .15, .5, 4, .008) + room(bus['glass'], .78, .36, .35, 5, .02) + room(tilt(bus['deep']), .85, .24, .8, 6, .03)
    write('music.wav', out * .62); json.dump(sorted(used), open(os.path.join(OUT, 'instruments.json'), 'w')); print('music peak', np.abs(out * .62).max(), 'instruments', len(used))
