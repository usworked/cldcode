"""THE SCORE: one piece at 120 bpm in D. Maqam Hijaz (D Eb F# G A Bb C) carries the struggle; maqam Bayati (D E-half-flat
F G A Bb C, a real quarter tone) carries the river and the prayer. The tempo never changes: intensity comes from subdivision
(quarters → eighths → sixteenths → thirty-seconds) and density. Instruments from the style's palette (marimba, vibraphone,
glockenspiel, a Rhodes-like piano, music box, warm pad, soft bass, shaker) plus frame drum and darbuka.
Every cut, call and hit is on the grid of src/timeline.js."""
import os, sys
import numpy as np
LIB = os.environ.get('LIB', '/root/lemo-opuscar'); sys.path.insert(0, LIB)
from core.audio import sampler as S
from dsp import SR, add, pad, rhodes, musicbox, bass, riser, mtof, midi, db, reverb, lp, hp, T

BEAT = 0.5
def b(bar, beat=0.0): return bar * 2.0 + beat * BEAT     # bar/beat → seconds

THEME = [   # Bayati, 12 beats: (beat, note, beats)
    (0, 'A4', 2), (2, 'G4', 1), (3, 'F4', 1), (4, 'G4', 1), (5, 'A4', 1), (6, 'Bb4', 1), (7, 'A4', 1),
    (8, 'G4', 1), (9, 'F4', 1), (10, 'E~4', 1), (11, 'D4', 2)]
UNEASE = [(0, 'A4', 1), (1, 'Bb4', 1), (2, 'A4', 2), (4, 'F#4', 1), (5, 'Eb4', 1), (6, 'D4', 2)]   # Hijaz, the struggle
HIJAZ_OST = ['D4', 'A4', 'F#4', 'A4', 'Eb4', 'A4', 'F#4', 'A4']
HIJAZ_OST2 = ['D4', 'A4', 'G4', 'A4', 'F#4', 'A4', 'Eb4', 'A4']


def build_music(dur):
    out = np.zeros((int(dur * SR) + SR, 2), np.float32)
    ev = []                                                   # sampler events: (t, inst, pitch, dur, vel, pan[, gain])
    P = lambda t, inst, p, d, v, pan=0.0, g=1.0: ev.append((round(t, 4), inst, p, d, v, pan, g))
    H = lambda t, inst, var, v, pan=0.0, g=1.0: ev.append((round(t, 4), inst, var, None, v, pan, g))
    syn = []                                                  # (t, array(mono|stereo), gain, pan)

    def melody(t0, notes, inst='marimba', vel=0.62, octave=0, pan=0.0, g=1.0, stretch=1.0):
        for bt, n, ln in notes:
            m = midi(n) + 12 * octave
            P(t0 + bt * BEAT * stretch, inst, m, ln * BEAT * stretch * 1.2, vel, pan, g)

    def padc(t0, d, notes, gain=0.16, a=1.0, r=1.4, bright=1300, seed=0):
        syn.append((t0, pad([mtof(midi(n)) for n in notes], d, a, r, bright, seed=seed), gain, 0))

    def bassn(t, n, d, v=0.7, g=0.55): syn.append((t, bass(mtof(midi(n)), d, v), g, 0))

    # ===== HOOK 0–18: drone, the clock, a heartbeat, the unease motif; a swell into the door =====
    padc(0.0, 17.92, ['D2', 'A2', 'D3'], gain=0.2, a=1.4, r=0.06, bright=700, seed=1)
    padc(8.0, 9.92, ['Eb3', 'A3'], gain=0.05, a=3.0, r=0.06, bright=900, seed=2)          # a dissonance creeping in
    for k in range(int(17.5 / BEAT)):
        t = 0.5 + k * BEAT
        if t >= 17.75: break
        H(t, 'world_perc', 'claves', 0.16 + 0.1 * (k % 2 == 0), 0.25 if k % 2 else -0.25, 0.55)
    for k in range(17):
        t = 1.0 + k * 1.0
        if t > 17.2: break
        v = 0.3 + 0.35 * (t / 18)
        H(t, 'frame_drum', 'large_muted', v, 0, 0.9); H(t + 0.17, 'frame_drum', 'large_muted', v * 0.7, 0, 0.8)
    for t0 in [2.0, 6.0, 10.0, 14.0]:
        melody(t0, UNEASE, 'vibraphone', vel=0.42 + 0.06 * (t0 / 14), pan=-0.15)
    H(15.85, 'sus_cymbal', 'cresc', 0.55, 0, 0.7)
    syn.append((15.9, riser(2.0, 120, 1800), 0.12, 0))
    H(17.9, 'gran_cassa', 'hit', 0.85, 0, 1.0)

    # ===== TITLE 18–24: the theme, tender (Bayati), sparkle on the sunrise =====
    H(18.0, 'sus_cymbal', 'hit', 0.32, 0.2, 0.5); H(18.0, 'gran_cassa', 'hit', 0.5)
    for i, n in enumerate(['D6', 'F6', 'A6', 'D7']): P(18.0 + i * 0.125, 'glockenspiel', midi(n), 1.5, 0.45, 0.3)
    melody(18.0, THEME, 'marimba', vel=0.66)
    melody(18.0, THEME, 'vibraphone', vel=0.32, octave=1, pan=0.25, g=0.6)
    padc(18.0, 6.0, ['D3', 'A3', 'F4'], gain=0.13, a=0.6, r=0.8, seed=3)
    for t, n in [(18.0, 'D2'), (20.0, 'A1'), (21.0, 'Bb1'), (22.0, 'A1'), (23.5, 'D2')]: bassn(t, n, 0.9, 0.6, 0.5)
    for k in range(6): P(19.25 + k * 0.75, 'glockenspiel', midi(['A6', 'F6', 'D6', 'A6', 'G6', 'F6'][k]), 0.8, 0.22, 0.4)

    # ===== DHUHR 24–34 / ASR 34–42 / MAGHRIB 42–54: the ostinato and the drums, thicker each time =====
    def ostinato(bar0, bars, pat, vel=0.48, sub=1, pan=-0.2, g=1.0):
        for bb in range(bars):
            for k in range(8 * sub):
                t = b(bar0 + bb, k * 0.5 / sub)
                P(t, 'marimba', midi(pat[(k // sub) % 8] if sub == 1 else pat[k % 8]), 0.24, vel * (1.08 if k % 4 == 0 else 0.92), pan, g)

    def drums(bar0, bars, dense=0, g=1.0):
        for bb in range(bars):
            t0 = b(bar0 + bb)
            H(t0, 'frame_drum', 'large', 0.62, 0, g); H(t0 + 0.75, 'frame_drum', 'small', 0.42, 0.2, g); H(t0 + 1.25, 'frame_drum', 'small_muted', 0.36, -0.2, g)
            H(t0 + 1.5, 'frame_drum', 'small', 0.45, 0.2, g)
            for k in range(8 if dense < 1 else 16):
                st = 0.25 if dense < 1 else 0.125
                H(t0 + k * st, 'shaker', 'down' if k % 2 == 0 else 'up', 0.16 + 0.05 * (k % 4 == 0), 0.35, g * 0.8)
            if dense >= 1:
                for k, (o, v) in enumerate([(0, 'darbuka_doom'), (0.5, 'darbuka_tak'), (0.75, 'darbuka_tak'), (1.25, 'darbuka_tak'), (1.5, 'darbuka_doom'), (1.75, 'darbuka_tak')]):
                    H(t0 + o, 'world_perc', v, 0.4 if 'doom' in v else 0.3, -0.3, g * 0.85)

    ostinato(12, 5, HIJAZ_OST); drums(12, 5, 0)
    for bb in range(5): bassn(b(12 + bb), 'D2', 0.9, 0.65); bassn(b(12 + bb, 2), 'A1', 0.9, 0.55)
    padc(24.0, 10.0, ['D3', 'A3'], gain=0.07, a=1.5, r=0.6, seed=4)
    P(26.55, 'vibraphone', midi('A5'), 1.5, 0.35, 0.3)                       # the coffee rings
    for k in range(8): P(33.0 + k * 0.0625, 'marimba', midi(['D4', 'Eb4', 'F#4', 'G4', 'A4', 'Bb4', 'C5', 'D5'][k]), 0.2, 0.5, 0)   # the clock spins
    ostinato(17, 4, HIJAZ_OST2, vel=0.5); drums(17, 4, 1)
    for bb in range(4): bassn(b(17 + bb), 'D2', 0.45, 0.7); bassn(b(17 + bb, 1), 'D2', 0.45, 0.5); bassn(b(17 + bb, 2), 'A1', 0.45, 0.6); bassn(b(17 + bb, 3), 'C2', 0.45, 0.5)
    padc(34.0, 8.0, ['D3', 'G3', 'Bb3'], gain=0.07, a=1.0, r=0.5, seed=5)
    ostinato(21, 6, HIJAZ_OST, vel=0.54); drums(21, 6, 1)
    chords = [['D3', 'F#3', 'A3'], ['G3', 'Bb3', 'D4'], ['Eb3', 'G3', 'Bb3'], ['D3', 'F#3', 'A3'], ['C3', 'Eb3', 'G3'], ['D3', 'F#3', 'A3']]
    for bb, ch in enumerate(chords):
        for k in (0, 1.5):
            for n in ch: syn.append((b(21 + bb, k), rhodes(mtof(midi(n)), 0.7, 0.55), 0.17, 0.15))
        for k in range(8): bassn(b(21 + bb, k * 0.5), 'D2' if bb != 2 else 'Eb2', 0.22, 0.62 + 0.1 * (k % 2 == 0), 0.5)
    H(53.25, 'gran_cassa', 'hit', 0.7)

    # ===== ISHA 54–60: night; the clock, the heartbeat, the unease again =====
    padc(54.0, 6.0, ['D2', 'A2', 'Eb3'], gain=0.14, a=0.5, r=0.4, bright=800, seed=6)
    for k in range(12): H(54.0 + k * 0.5, 'world_perc', 'claves', 0.15, 0.25 if k % 2 else -0.25, 0.5)
    for k in range(6): H(54.0 + k, 'frame_drum', 'large_muted', 0.45, 0, 0.9); H(54.17 + k, 'frame_drum', 'large_muted', 0.32, 0, 0.8)
    melody(55.0, UNEASE, 'vibraphone', vel=0.38)

    # ===== MONTAGE 60–70: the day repeats, faster; 70–74: it thins to a heartbeat; the phone dies =====
    ostinato(30, 2, HIJAZ_OST, vel=0.56); drums(30, 2, 1)
    for k in range(8): H(60.0 + k * 0.5, 'frame_drum', 'large', 0.5, 0, 0.8)                  # one doum per cut
    ostinato(32, 1, HIJAZ_OST2, vel=0.58, sub=2); ostinato(32, 1, HIJAZ_OST, vel=0.58, sub=2)
    for k in range(12): H(64.0 + k * 0.25, 'world_perc', 'darbuka_tak' if k % 2 else 'darbuka_doom', 0.45, -0.3)
    for t in np.arange(67.0, 70.0, 0.0625):
        P(t, 'marimba', midi('D4' if int(t * 16) % 2 else 'A4') + (12 if t > 68.5 else 0), 0.1, 0.5 + 0.2 * (t - 67) / 3, -0.2)
    for t in np.arange(67.0, 70.0, 0.125): H(t, 'frame_drum', 'hand' if int(t * 8) % 2 else 'small', 0.35 + 0.2 * (t - 67) / 3, 0.2)
    for bb in range(5): bassn(b(30 + bb), 'D2', 0.45, 0.75); bassn(b(30 + bb, 1), 'D2', 0.45, 0.6); bassn(b(30 + bb, 2), 'Eb2', 0.45, 0.7); bassn(b(30 + bb, 3), 'D2', 0.45, 0.6)
    padc(60.0, 10.0, ['D3', 'A3', 'D4', 'Eb4'], gain=0.1, a=4.0, r=0.03, bright=2200, seed=7)
    H(65.9, 'sus_cymbal', 'cresc', 0.6, 0, 0.8)
    syn.append((66.0, riser(4.0, 150, 3000), 0.16, 0))
    H(70.0, 'gran_cassa', 'hit', 0.9); H(70.0, 'sus_cymbal', 'hit', 0.45)
    padc(70.0, 3.85, ['D2', 'Eb3'], gain=0.15, a=0.05, r=0.04, bright=600, seed=8)
    for t in np.arange(70.0, 73.8, 0.0625): P(t, 'glockenspiel', midi('D7' if int(t * 16) % 2 else 'Eb7'), 0.08, 0.12, 0.4, 0.6)

    # ===== THE RIVER 78–98: Rhodes and pad alone; the theme, slow (Bayati) =====
    rch = [(78.5, ['D3', 'F3', 'A3']), (82.5, ['G3', 'Bb3', 'D4']), (86.5, ['Bb2', 'D3', 'F3']), (90.5, ['A2', 'E~3', 'G3']), (94.5, ['D3', 'F3', 'A3'])]
    for t, ch in rch:
        for i, n in enumerate(ch): syn.append((t + i * 0.08, rhodes(mtof(midi(n)), 3.6, 0.42), 0.2, -0.1 + 0.1 * i))
        padc(t, 4.0, ch, gain=0.08, a=1.2, r=1.2, bright=1000, seed=int(t))
    melody(80.0, THEME[:7], 'vibraphone', vel=0.33, pan=0.15, stretch=2.0)
    melody(88.0, THEME[7:], 'vibraphone', vel=0.33, pan=0.15, stretch=2.0)
    P(97.0, 'hand_chimes', midi('A5'), 2.5, 0.3, 0.2); P(97.25, 'hand_chimes', midi('D6'), 2.5, 0.3, -0.2)

    # ===== PRAYER 98–120: the pulse returns, the wave blooms, the rise, the planet =====
    for k in range(int((104 - 98) / 0.5)):
        t = 98.0 + k * 0.5
        P(t, 'marimba', midi(['D4', 'F4', 'A4', 'D5'][k % 4]), 0.3, 0.34, -0.15)
        if k % 4 == 0: H(t, 'frame_drum', 'large', 0.3, 0, 0.6)
    bassn(98.0, 'D2', 3.0, 0.5); bassn(101.0, 'D2', 3.0, 0.5)
    padc(98.0, 6.0, ['D3', 'A3'], gain=0.08, a=1.0, r=0.6, seed=9)
    # the wave: full bloom
    H(104.0, 'sus_cymbal', 'hit', 0.35, 0.2, 0.6); H(104.0, 'gran_cassa', 'hit', 0.55)
    melody(104.0, THEME, 'marimba', vel=0.72)
    melody(104.0, THEME, 'vibraphone', vel=0.4, octave=1, pan=0.25, g=0.7)
    for i, n in enumerate(THEME): P(104.0 + n[0] * BEAT, 'glockenspiel', midi(n[1]) + 12, 0.6, 0.2, 0.35, 0.5)
    padc(104.0, 5.5, ['D3', 'F3', 'A3', 'D4'], gain=0.15, a=0.4, r=1.0, bright=1800, seed=10)
    for k in range(11):
        t = 104.0 + k * 0.5; bassn(t, ['D2', 'D2', 'A1', 'A1', 'Bb1', 'Bb1', 'A1', 'A1', 'G1', 'G1', 'D2'][k], 0.45, 0.6)
        H(t, 'frame_drum', 'large' if k % 2 == 0 else 'small', 0.42 if k % 2 == 0 else 0.3, 0)
    # ruku', sujood: hush, one held glockenspiel note; then the rise, arpeggios climbing
    padc(109.5, 6.0, ['D3', 'A3', 'F4'], gain=0.12, a=0.8, r=0.3, bright=900, seed=11)
    P(110.6, 'glockenspiel', midi('A6'), 3.0, 0.18, 0.2)
    arps = ['D4', 'F4', 'A4', 'D5', 'F5', 'A5', 'D6', 'F6', 'A6']
    for k in range(18):
        t = 111.25 + k * (4.25 / 18); n = midi(arps[k % 9]) + (0 if k < 9 else 12)
        P(t, 'vibraphone' if k % 2 else 'marimba', min(n, midi('E6')), 0.5, 0.3 + 0.25 * k / 18, 0.3 if k % 2 else -0.3)
    syn.append((111.5, riser(4.0, 220, 2600), 0.1, 0))
    H(113.6, 'sus_cymbal', 'cresc', 0.5, 0, 0.6)
    # the planet: the theme in full, resolving on D
    H(115.5, 'gran_cassa', 'hit', 0.6); H(115.5, 'sus_cymbal', 'hit', 0.35, -0.2, 0.6)
    melody(115.5, THEME, 'marimba', vel=0.7, stretch=1.15)
    melody(115.5, THEME, 'vibraphone', vel=0.42, octave=1, pan=0.25, g=0.7, stretch=1.15)
    padc(115.5, 4.45, ['D3', 'A3', 'D4', 'F4'], gain=0.16, a=0.3, r=0.12, bright=2000, seed=12)
    bassn(115.5, 'D2', 2.0, 0.6); bassn(117.5, 'Bb1', 1.0, 0.55); bassn(118.5, 'A1', 0.7, 0.55); bassn(119.25, 'D2', 0.6, 0.6)
    for k in range(6): P(116.0 + k * 0.6, 'hand_chimes', midi(['D6', 'A5', 'F5', 'D6', 'A5', 'D5'][k]), 1.2, 0.22, 0.3)

    # ===== CODA 120–140: a music box over the pad; the music leaves at 130; one chord for "Your" =====
    padc(120.0, 10.0, ['D3', 'A3', 'F4'], gain=0.08, a=0.6, r=0.3, bright=900, seed=13)
    for bt, n, ln in THEME:
        syn.append((120.75 + bt * BEAT * 1.4, musicbox(mtof(midi(n) + 12), 0.55), 0.55, 0.15))
    for bt, n, ln in THEME[:8]:
        syn.append((126.5 + bt * BEAT * 1.2, musicbox(mtof(midi(n) + 24), 0.35), 0.4, -0.2))
    melody(126.5, [(0, 'D4', 2), (2, 'A3', 2), (4, 'F4', 2), (6, 'D4', 3)], 'marimba', vel=0.32, pan=-0.2)
    for n in ['D3', 'A3', 'F4', 'D5']: P(136.45, 'vibraphone', midi(n), 3.4, 0.32, 0.0)
    P(136.45, 'glockenspiel', midi('A6'), 3.4, 0.16, 0.3); P(136.7, 'glockenspiel', midi('D7'), 3.2, 0.12, -0.3)
    padc(136.45, 3.5, ['D3', 'A3', 'D4', 'F4'], gain=0.1, a=0.3, r=1.6, seed=14)

    # ---- render
    S.seed(1405)
    sam = S.render([e if e[2] is not None or True else e for e in ev], dur=dur + 1, master=False)
    out[:len(sam)] += sam[:len(out)]
    for t, x, g, pan in syn: add(out, x, t, g, pan)
    out = reverb(out, size=0.42, mix=0.16, damp=6000)
    # the music leaves for the two silences and at 130
    def gate(a, b_, fade=0.02):
        i0, i1 = int(a * SR), int(b_ * SR); f = int(fade * SR)
        out[i0:i1] = 0
        if i0 - f > 0: out[i0 - f:i0] *= np.linspace(1, 0, f)[:, None]
    gate(73.86, 78.4); gate(130.0 + 0.3, 136.4, 0.3)
    out[int(119.95 * SR):int(120.0 * SR)] *= np.linspace(1, 0, int(0.05 * SR))[:, None]   # smash to the coda
    out[int(139.9 * SR):] = 0
    i0 = int(138.4 * SR); out[i0:int(139.9 * SR)] *= np.linspace(1, 0, int(139.9 * SR) - i0)[:, None]
    return out[:int(dur * SR)], ev
