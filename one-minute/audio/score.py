"""The score of ONE MINUTE, written against the film's 120 BPM grid (beat = 0.5 s, bar = 2 s). D minor; resolves to D major.
Sampled instruments (CC0: VSCO 2 CE, VCSL) through the library's sampler, plus a synthesized music box and drones.
score(dur) → stereo float32 (N, 2) at 48 kHz."""
import os, sys, numpy as np
LIB = os.environ.get('LIB', os.path.expanduser('~/lemo-opuscar'))
sys.path.insert(0, LIB)
from core.audio import sampler as S
from core.audio.sfx import SR, add, lp, hp, noise, t_
from foley import music_box

LULLABY = [62, 65, 64, 62, 57, 58, 57, 55, 53, 52, 53, 55, 57, 62, 61, 62]   # D F E D | A Bb A G | F E F G | A D C# D
USED = ['glockenspiel', 'hand_chimes', 'harp', 'frame_drum', 'cellos_pizz', 'violas_pizz', 'cellos', 'violas', 'violins', 'violins_trem', 'contrabass', 'horn', 'timpani', 'gran_cassa', 'gong']


def drone(d, notes=(38, 45), amp=1.0, bright=600, swell=None):
    tt = t_(d); x = np.zeros(len(tt))
    for m in notes:
        f = 440 * 2 ** ((m - 69) / 12)
        for det, a in [(0, 1), (.35, .6), (-.4, .5)]:
            ph = 2 * np.pi * (f + det) * tt
            x += a * (np.sin(ph) + .35 * np.sin(2 * ph) + .15 * np.sin(3 * ph))
    x = lp(x, bright) + lp(noise(d), 200) * .05
    e = np.minimum(1, tt / 1.2) * np.minimum(1, (d - tt) / 1.0)
    if swell is not None: e *= np.interp(tt, *swell)
    return (x / (np.abs(x).max() + 1e-9)) * e * amp


def shimmer(d, f=1174.7, amp=1.0):
    tt = t_(d); x = (np.sin(2 * np.pi * f * tt) + .5 * np.sin(2 * np.pi * f * 1.5 * tt)) * (.7 + .3 * np.sin(2 * np.pi * 4.3 * tt))
    return x * np.minimum(1, tt / .8) * np.minimum(1, (d - tt) / .8) * amp


def score(dur=156.0):
    ev = []; N = int(dur * SR); syn = np.zeros((N, 2))
    E = lambda t, inst, p, d, v, pan=0, g=1: ev.append((t, inst, p, d, v, pan, g))
    mb = lambda t, m, v=.5, pan=0: add(syn, music_box(m, 2.2, 1), t, v * .55, pan)

    def knockbeat(t, v=.7, acc=1.25):   # the mother's knock as a heartbeat on the frame drum: da · da · DUM
        E(t, 'frame_drum', 'large_muted', None, v * .8, 0); E(t + .5, 'frame_drum', 'large_muted', None, v * .8, 0); E(t + 1.0, 'frame_drum', 'large', None, min(1, v * acc), 0)

    def pizz_bar(t, root=50, step=.25, v=.5, bars=1):   # D3-A3-D4-A3-F3-A3-D4-A3 style ostinato
        pat = [0, 7, 12, 7, 3, 7, 12, 7]
        k = 0; tt = t
        while tt < t + 2 * bars - 1e-6:
            m = root + pat[k % 8]; inst = 'cellos_pizz' if m < 55 else 'violas_pizz'
            E(tt, inst, m, .4, v * (1.0 if k % 4 == 0 else .75), -.2 if m < 55 else .25); k += 1; tt += step

    # ── cold open (0–5.5): heartbeat, sub drone, a thread of glass ──
    knockbeat(.4, .55); knockbeat(2.4, .65); add(syn, drone(5.4, (26, 38), 1, 300), 0, .22)
    add(syn, shimmer(5.2, 1174.7, 1), .2, .035)
    # ── Fajr: the lullaby on the music box, one note per second, over low strings ──
    for i, m in enumerate(LULLABY[:15]): mb(15 + i, m + 12, .55 if i % 4 == 0 else .45, (-.3, .3)[i % 2])
    E(15, 'cellos', 50, 11, .22, -.3); E(15, 'violas', 57, 11, .16, .3); E(26, 'cellos', 46, 5.5, .26, -.3); E(26, 'violas', 53, 5.5, .2, .3)
    E(26.1, 'violins', 69, 3.4, .3, .2); E(27.0, 'violins', 74, 2.6, .28, -.1); E(26.2, 'horn', 62, 3.4, .25, 0)      # sunrise swell
    E(29.0, 'violins', 73, 2.4, .2, 0)                                                                                     # hangs on C#: unresolved
    E(31, 'glockenspiel', 86, 1.5, .3, .2); E(32, 'glockenspiel', 85, 1.5, .25, -.2)
    # ── Dhuhr: pizzicato ostinato, the motif on glockenspiel ──
    pizz_bar(34, 50, .25, .5, 4)
    for b, t in enumerate([34, 38]):
        for i, m in enumerate(LULLABY[:4]): E(t + 1 + i * .5, 'glockenspiel', m + 24, 1.2, .38, .25)
    E(42, 'cellos', 50, 1.5, .25, 0)
    pizz_bar(46, 50, .25, .32, 2); E(46, 'cellos', 50, 4.5, .18, 0)
    for k, m in enumerate([50, 53, 57, 62, 65, 69, 74, 77, 81]): E(50.5 + k * .16, 'violas_pizz' if m < 70 else 'harp', m, .5, .5, .2)
    # ── Asr: the heartbeat enters; brighter ostinato; one held note when she knocks on an empty room ──
    for t in [52, 54]: knockbeat(t, .6); pizz_bar(t, 55 if (t // 2) % 2 else 50, .25, .48)
    for i, m in enumerate(LULLABY[4:8]): E(52.5 + i * .5, 'glockenspiel', m + 24, 1.0, .33, .2)
    E(56.5, 'violins_trem', 69, 2.6, .22, 0)
    for t in [59, 61]: knockbeat(t, .5); pizz_bar(t, 50, .25, .45)
    for i, m in enumerate([62, 65, 69, 74, 69, 65, 62, 65]): E(59 + i * .5, 'harp', m + 12, 1, .35, .3)
    E(63, 'cellos', 50, 1.0, .2, 0)
    E(64.5, 'hand_chimes', 87, 1.6, .35, 0); E(64.5, 'contrabass', 39, 1.8, .3, 0)                                        # sting: the red speck (D#)
    add(syn, drone(3.5, (38, 45), 1, 400), 64.6, .12); knockbeat(66, .4)
    # ── Maghrib ──
    knockbeat(68.5, .45); knockbeat(70.5, .45); add(syn, drone(3.6, (26, 38), 1, 300), 68, .15)
    # 72–73.5: nothing at all
    add(syn, drone(5.6, (38, 45), 1, 500), 73.5, .14)
    for i, m in enumerate(LULLABY[:4]): E(74 + i * .9, 'harp', m + 12, 1.6, .3, -.2)
    for i, m in enumerate([62, 65, 69]): E(76.5 + i * .5, 'hand_chimes', m + 12, 2, .28, .2)
    # montage I (79–87): a pulse every second
    for k in range(8):
        t = 79 + k; E(t, 'frame_drum', 'large', None, .55 + k * .03, 0); E(t, 'cellos_pizz', 38 if k % 2 == 0 else 45, .6, .5, -.2)
        mb(t + .02, LULLABY[k] + 12, .4)
    add(syn, drone(8.2, (38, 45, 50), 1, 500, ([0, 8.2], [.4, 1])), 79, .2)
    E(79, 'violas', 57, 8, .2, .25)
    # montage II (87–91): every half second
    for k in range(8):
        t = 87 + k * .5; E(t, 'frame_drum', 'large', None, .72, 0); E(t, 'cellos_pizz', [38, 45, 50, 45][k % 4], .4, .55, -.2); mb(t + .02, LULLABY[8 + k] + 12, .45)
    E(87, 'violins_trem', 74, 4, .3, .2); E(87, 'cellos', 38, 4, .35, -.2)
    add(syn, drone(4.1, (38, 45, 50, 57), 1, 900, ([0, 4.1], [.6, 1])), 87, .24)
    # montage III (91–93): every quarter second, everything rising
    for k in range(16):
        t = 91 + k * .125; E(t, 'cellos_pizz', [38, 45, 50, 53][k % 4], .3, .6, -.2)
        if k % 2 == 0: E(t, 'frame_drum', 'large', None, .85, 0)
    E(91, 'violins_trem', 77, 2, .45, .2); E(91, 'violins_trem', 81, 2, .38, -.2); E(91, 'gran_cassa', 'cresc', None, .6, 0); E(91, 'timpani', 45, 2.2, .6, 0)
    add(syn, drone(2.1, (38, 45, 50, 57, 62), 1, 1500, ([0, 2.1], [.7, 1])), 91, .3)
    # 93–94.5: back to the cold open: the heartbeat alone, then dead silence on the falling bead
    knockbeat(93.0, .55); add(syn, drone(1.5, (26, 38), 1, 300), 93, .2)
    # 105: the stab — a low cluster, a gong, the drone that dies by 108
    E(105, 'contrabass', 26, 2.8, .7, 0); E(105, 'cellos', 39, 2.8, .55, -.3); E(105, 'cellos', 38, 2.8, .55, .3); E(105, 'timpani', 50, 3, .9, 0); E(105, 'gong', None, None, .55, 0)
    add(syn, drone(3.0, (26, 27, 38), 1, 250), 105, .25)
    # ── Isha: each bead a note of her lullaby (bead events carry the note index); then the lullaby continues ──
    for k, t in enumerate([115.45, 116.0, 116.5, 117.0, 117.5, 118.0]): mb(t + .01, LULLABY[k] + 12, .55, (-.25, .25)[k % 2])
    for k, t in enumerate([119.0, 120.0, 121.0, 122.0, 123.0]): mb(t, LULLABY[6 + k] + 12, .4)
    E(124, 'cellos', 50, 8, .26, -.3); E(124, 'violas', 57, 8, .2, .3); E(124.2, 'violins', 65, 7.5, .14, 0)
    for i, m in enumerate(LULLABY[:15]): E(124.5 + i * .5, 'harp', m + 12, 1.4, .36, (-.2, .2)[i % 2])
    # ── Fajr again ──
    E(136, 'cellos', 50, 7, .2, -.3); E(136, 'violas', 57, 7, .16, .3)
    for i, m in enumerate(LULLABY[:7]): mb(136.2 + i, m + 12, .38)
    # 143: sunrise — the swell, and the whole lullaby (the boy hums it in the vocal stem); resolves to D MAJOR
    E(143, 'cellos', 50, 3, .3, -.3); E(143, 'violas', 57, 3, .26, .3); E(143, 'violins', 69, 3, .28, .1); E(143.2, 'horn', 62, 3, .3, 0)
    E(146, 'cellos', 46, 2, .32, -.3); E(146, 'violas', 53, 2, .26, .3); E(146, 'violins', 70, 2, .28, .1); E(146, 'horn', 58, 2, .28, 0)
    E(148, 'cellos', 45, 1.5, .32, -.3); E(148, 'violas', 52, 1.5, .26, .3); E(148, 'violins', 73, 1.5, .3, .1); E(148, 'horn', 57, 1.5, .28, 0)
    E(149.5, 'cellos', 38, 2.6, .38, -.3); E(149.5, 'cellos', 50, 2.6, .3, .3); E(149.5, 'violas', 57, 2.6, .3, .2); E(149.5, 'violins', 66, 2.6, .34, -.1); E(149.5, 'violins', 74, 2.6, .3, .1); E(149.5, 'horn', 54, 2.6, .3, 0)
    E(149.5, 'harp', 74, 3, .45, .2); E(149.5, 'glockenspiel', 90, 3, .35, 0); E(149.5, 'hand_chimes', 78, 3, .35, -.2)   # F#: the major third
    for i, m in enumerate(LULLABY[:11]): E(144 + i * .5, 'glockenspiel', m + 24, 1.1, .32, .2); E(144 + i * .5, 'harp', m + 12, 1.4, .3, -.2)

    S.seed(5)
    mus = S.render(ev, dur=dur)
    mus = mus[:N] if len(mus) >= N else np.pad(mus, ((0, N - len(mus)), (0, 0)))
    out = mus + syn
    out = S.room(out, size=.55, mix=.22)
    # hard silences the cut needs: 5.5–6 (black), 72–73.5, 94.5–105, 108–115, 132–136
    g = np.ones(N)
    for a, b in [(5.5, 6.0), (72.0, 73.5), (94.5, 105.0), (108.0, 115.3), (132.0, 136.0)]:
        i0, i1, fo, fi = int(a * SR), int(b * SR), int(.03 * SR), int(.005 * SR)
        g[i0 - fo:i0] = np.minimum(g[i0 - fo:i0], np.linspace(1, 0, fo)); g[i0:i1] = 0
        g[i1:i1 + fi] = np.minimum(g[i1:i1 + fi], np.linspace(0, 1, fi))
    out *= g[:, None]
    # the final chord rings past the cut to black, then fades by 152
    tt = np.arange(N) / SR; out *= np.clip((152.0 - tt) / 1.6, 0, 1)[:, None]
    return out.astype(np.float32)


if __name__ == '__main__':
    import soundfile as sf
    x = score(); sf.write(sys.argv[1] if len(sys.argv) > 1 else 'score.wav', x, SR); print('score', x.shape, np.abs(x).max())
