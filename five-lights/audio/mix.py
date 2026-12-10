"""FIVE LIGHTS: score + foley + vocal + ambience from events.json → four stems and a mix.

  python audio/mix.py                         → out/stems/{music,ambience,vocal,sfx}.wav + out/mix.wav (whole film)
  python audio/mix.py --from 12 --to 32 --out out/scenes/fajr
                                              → the same four stems and mix cut to that range (render once, cut)
Every sound is placed from the picture's own events (src/timeline.js → events.json), so picture and sound can't drift.
The four stems are post-fader and post-ducking: music + ambience + vocal + sfx = mix (before mastering)."""
import json, os, sys, argparse
import numpy as np
import soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from lib import *   # noqa

ap = argparse.ArgumentParser()
ap.add_argument('--events', default=os.path.join(HERE, '..', 'events.json'))
ap.add_argument('--from', dest='t0', type=float, default=None)
ap.add_argument('--to', dest='t1', type=float, default=None)
ap.add_argument('--out', default=os.path.join(HERE, '..', 'out'))
ap.add_argument('--cache', default=os.path.join(HERE, '..', 'out', 'stems_full.npz'))
args = ap.parse_args()

BT = 0.5
def at(b, beat=0.0): return b * 2.0 + beat * BT


def render_full(EV, DUR):
    bars = {e['bar']: e['mode'] for e in EV if e['type'] == 'bar'}
    shots = [e for e in EV if e['type'] == 'shot']
    M = Bus(DUR)      # main music (heartbeat, everything not perspective-filtered)
    G = Bus(DUR)      # the game music (Maghrib): filtered by the cut's perspective
    HM = Bus(DUR)     # Asr: the home layer
    ST = Bus(DUR)     # Asr: the street layer
    V = Bus(DUR)      # vocal
    CALL = Bus(DUR)   # the calls (perspective-filtered in Maghrib)
    X = Bus(DUR)      # sfx

    LUL = [[(0, 81, 1), (1, 78, 1), (2, 76, .5), (2.5, 78, .5), (3, 74, 1)], [(0, 76, 1.5), (1.5, 78, .5), (2, 76, 1), (3, 71, 1)],
           [(0, 81, 1), (1, 78, 1), (2, 83, .5), (2.5, 81, .5), (3, 78, 1)], [(0, 76, 1), (1, 74, 1), (2, 74, 2)]]
    MINOR = {78: 77, 83: 82, 71: 70, 73: 72, 66: 65, 85: 84}
    HIJ = {76: 75, 83: 82, 73: 72, 71: 70}
    GM = [[74, 78, 81, 78, 83, 81, 78, 76], [74, 76, 78, 81, 83, None, 81, None], [83, 81, 78, 74, 78, None, 76, 74], [76, 78, 76, 73, 76, None, None, None]]
    LULC = [[62, 66, 69], [59, 62, 66], [55, 59, 62], [57, 61, 64]]
    POPC = [[62, 66, 69], [55, 59, 62], [59, 62, 66], [57, 61, 64]]
    FUNKC = [[59, 62, 66], [55, 59, 62], [62, 66, 69], [57, 61, 64]]
    ELEC = [[50, 57, 62], [51, 58, 63], [50, 57, 62], [48, 55, 60]]
    NIGHT = [[62, 65, 69], [55, 58, 62], [58, 62, 65], [57, 61, 64]]
    GRIEF = [[50, 57, 62, 65], [46, 53, 58, 62], [43, 50, 55, 58], [45, 52, 57, 61]]

    def melody(bus, b, phrase, inst='bell', g=0.3, minor=False, shift=0, pan=0.0):
        for beat, m, d in phrase:
            mm = (MINOR.get(m, m) if minor else m) + shift
            s = bell(mm, max(1.2, d * BT * 3)) if inst == 'bell' else pluck(mm, max(0.35, d * BT * 1.5))
            bus.add(s, at(b, beat), g, pan)

    def drums(bus, b, snare_beats=(1, 3), hats=8, g=1.0, clapit=False, cow=False, open4=True):
        for k in snare_beats:
            bus.add(clap(0.8) if clapit else snare(0.8), at(b, k), 0.5 * g, 0.05)
        for i in range(hats):
            bus.add(hat(g=0.9 if i % 2 == 0 else 0.6), at(b, i * 4 / hats), 0.5 * g, 0.25)
        if open4: bus.add(hat(True), at(b, 3.5), 0.35 * g, 0.25)
        if cow:
            for i in range(8): bus.add(cowbell(0.7 if i % 2 else 1), at(b, i * 0.5), 0.35 * g, -0.3)

    def bassline(bus, b, root, pattern='drive', g=1.0):
        pat = {'drive': [(0, 0), (.5, 0), (1, 12), (1.5, 0), (2, 0), (2.5, 12), (3, 0), (3.5, 7)],
               'funk': [(0, 0), (.75, 0), (1.5, 12), (2, 0), (2.5, 10), (3, 0), (3.25, 12), (3.75, 7)],
               'soft': [(0, 0), (2, 7)]}[pattern]
        for beat, iv in pat: bus.add(slap(root + iv, 0.24 if pattern != 'soft' else 0.9), at(b, beat), 0.4 * g)

    def jingle(bus, b, flavor='pop', g=1.0):
        bus.add(crash(), at(b), 0.5 * g)
        base = {'pop': [62, 66, 69, 74], 'funk': [59, 62, 66, 71], 'heavy': [50, 51, 57, 62], 'soft': [74, 78, 81, 86]}[flavor]
        if flavor == 'soft':
            for i, m in enumerate(base): bus.add(bell(m, 1.6), at(b, i * 0.25), 0.3 * g)
            bus.add(pad([62, 66, 69], 1.8, 0.5), at(b, 1), 0.5 * g)
            return
        for i, m in enumerate(base): bus.add(brass([m, m + 12], 0.22), at(b, i * 0.25), 0.4 * g)
        bus.add(brass([base[0], base[1] + 12, base[2] + 12, base[3]], 0.6, close=False), at(b, 1), 0.5 * g)
        t = at(b, 2)   # snare roll into the next bar
        while t < at(b + 1) - 0.02:
            p = (t - at(b, 2)) / 1.0
            bus.add(snare(0.3 + 0.6 * p), t, 0.4 * g, rng.uniform(-.2, .2)); t += 0.125 * (1 - p) + 0.04 * p

    def game_bar(bus, b, k, chords, minor=False, g=1.0, flavor='pop'):
        ch = chords[k % 4]
        drums(bus, b, hats=16 if flavor == 'electro' else 8, g=g, clapit=flavor != 'pop', cow=flavor == 'funk')
        bassline(bus, b, ch[0] - 24, 'funk' if flavor == 'funk' else 'drive', g)
        if flavor == 'electro':
            for beat in (0, 1.5, 2, 3.5): bus.add(brass([ch[0], ch[1], ch[2], ch[0] + 12], 0.3), at(b, beat), 0.32 * g)
            for i in range(16):
                m = [ch[0] + 12, ch[1] + 12, ch[2] + 12, ch[1] + 24][i % 4]
                bus.add(arp(m, 0.1), at(b, i * 0.25), 0.25 * g, 0.4 if i % 2 else -0.4)
        else:
            bus.add(brass([ch[0], ch[1], ch[2]], 0.25), at(b, 0), 0.22 * g); bus.add(brass([ch[0], ch[1], ch[2]], 0.2), at(b, 2.5), 0.18 * g)
            for i in range(8): bus.add(arp(ch[i % 3] + 12, 0.1), at(b, i * 0.5 + 0.25), 0.12 * g, 0.35)
        for i, m in enumerate(GM[k % 4]):
            if m is None: continue
            mm = HIJ.get(m, m) if minor else m
            d = 0.25 if i + 1 < 8 and GM[k % 4][i + 1] is not None else 0.5
            bus.add(sqlead(mm + (12 if flavor == 'electro2' else 0), d * 0.95), at(b, i * 0.5), 0.5 * g, -0.05)

    sec_start = {}
    for b in sorted(bars):
        md = bars[b]
        if md not in sec_start or bars.get(b - 1) != md: sec_start[(md, b)] = b
    def k_of(b):
        s = b
        while bars.get(s - 1) == bars[b]: s -= 1
        return b - s

    for b in sorted(bars):
        md = bars[b]; k = k_of(b)
        if md == 'hook':
            M.add(sub(38, 2.2, 0.5), at(b), 0.3)
            M.add(pad([74, 81], 2.2, 0.25, 4000), at(b), 0.25)
            if b >= 1: M.add(riser(2.0, 0.5), at(b), 0.35)
        elif md == 'card1': jingle(M, b, 'soft')
        elif md == 'lullaby':
            ch = LULC[(b - 7) % 4]
            M.add(pad(ch, 2.2, 0.45), at(b), 0.4)
            if b in (9, 10):
                for i in range(8): M.add(pluck(ch[i % 3] + 12, 0.4, 0.6), at(b, i * 0.5), 0.12, 0.3)
            if b >= 11:
                melody(M, b, LUL[(b - 11) % 4], 'bell', 0.32)
                for i in range(4): M.add(pluck(ch[i % 3], 0.5, 0.5), at(b, i + 0.5), 0.12, -0.3)
                M.add(slap(ch[0] - 24, 0.9), at(b), 0.25)
        elif md == 'start':
            for i, m in enumerate([74, 78, 81, 86, 90, 93]): M.add(arp(m, 0.12, 1.4), at(b, 1.0 + i * 0.25), 0.35)
            M.add(riser(0.9, 0.6), at(b, 2.2), 0.4)
        elif md in ('card2', 'card3', 'card4'):
            jingle(M, b, {'card2': 'pop', 'card3': 'funk', 'card4': 'heavy'}[md])
        elif md == 'pop': game_bar(M, b, k, POPC, g=0.85)
        elif md == 'pause':
            sl = Bus(2.2); game_bar(sl, 0, 0, POPC, g=0.85)
            seg = sl.x[:, :N(0.5)].copy(); seg[:, -N(0.03):] *= np.linspace(1, 0, N(0.03))
            M.add(seg, at(b), 1.0)
            drums(M, b, snare_beats=(1, 3), hats=8, g=0.7)
        elif md == 'canon':
            ph = LUL[k % 4]
            melody(M, b, ph, 'bell', 0.3)
            melody(M, b, [(beat + 1, m, d) for beat, m, d in ph], 'pluck', 0.28, pan=0.3)
            M.add(pad(LULC[k % 4], 2.2, 0.4), at(b), 0.3)
        elif md == 'funk': game_bar(M, b, k + 1, FUNKC, g=0.8, flavor='funk')
        elif md == 'break': drums(M, b, hats=8, g=0.8, clapit=True, cow=True)
        elif md == 'build':
            t = at(b)
            while t < at(b, 3) - 0.02:
                p = (t - at(b)) / 1.5; M.add(snare(0.2 + 0.7 * p), t, 0.45, rng.uniform(-.2, .2)); t += 0.125 * (1 - p) + 0.05 * p
            M.add(riser(1.5, 0.8), at(b), 0.5)
            for i in range(6): M.add(slap(47, 0.2), at(b, i * 0.5), 0.5)
        elif md == 'split':
            ch = [[62, 65, 69], [58, 62, 65], [55, 58, 62], [57, 61, 64]][k % 4]
            HM.add(pad(ch, 2.2, 0.5, 1800), at(b), 0.42)
            melody(HM, b, [(beat, m, d) for beat, m, d in LUL[k % 4] if beat in (0, 2)], 'bell', 0.24, minor=True, shift=-12)
            game_bar(ST, b, k, FUNKC, g=0.8, flavor='funk')
        elif md in ('electro', 'electro2', 'frenzy', 'snap'):
            fl = 'electro2' if md in ('electro2', 'frenzy') else 'electro'
            game_bar(G, b, k, ELEC, minor=True, g=0.85, flavor='electro' if fl == 'electro' else 'electro')
            if fl == 'electro2':
                for i, m in enumerate(GM[k % 4]):
                    if m is not None: G.add(sqlead(HIJ.get(m, m) + 12, 0.22), at(b, i * 0.5), 0.22, 0.3)
            if md == 'frenzy':
                for i in range(16): G.add(snare(0.3 + i / 24), at(b, i * 0.25), 0.4)
                G.add(riser(2.0, 1.0), at(b), 0.5)
        elif md == 'stab':
            M.add(brass([50, 51, 57, 63, 74], 2.0, close=False), at(b), 0.6); M.add(crash(), at(b), 0.6)
            M.add(sub(26, 2.0, 0.6), at(b), 0.5)
        elif md == 'night':
            ch = NIGHT[(b - 49) % 4]
            M.add(pad(ch, 2.2, 0.4, 1600), at(b), 0.36)
            if b not in (51,):
                ph = LUL[(b - 49) % 4]
                melody(M, b, [(beat, m, d) for beat, m, d in ph if beat in (0, 2, 3)], 'bell', 0.2, minor=True)
        elif md == 'answer':
            M.add(pad([62, 65, 69], 2.2, 0.35, 1400), at(b), 0.34)
            notes = {54: [(2, 74)], 55: [(0, 69), (2, 77)], 56: [(0, 74), (2, 70)]}
            for beat, m in notes.get(b, []): M.add(bell(m, 1.6), at(b, beat), 0.22)
        elif md == 'flat':
            if b == 57: M.add(pad([62, 65, 69], 1.0, 0.3, 1400), at(b), 0.3)
        elif md == 'grief':
            ch = GRIEF[(b - 60) % 4]
            M.add(pad(ch, 2.3, 0.4, 1200), at(b), 0.32)
            M.add(bell([74, 70, 67, 69][(b - 60) % 4], 2.0), at(b), 0.18)
        elif md == 'dawnCall':
            M.add(pad([50, 57, 62], 2.3, 0.3, 1500), at(b), 0.26)
        elif md == 'dawnSparse':
            melody(M, b, LUL[(b - 66) % 4], 'bell', 0.22)
            M.add(pad([62, 66, 69] if b == 66 else [59, 62, 66], 2.2, 0.3), at(b), 0.25)
        elif md == 'dawn':
            ch = LULC[(b - 68) % 4]
            melody(M, b, LUL[(b - 68 + 2) % 4], 'bell', 0.32)
            for i in range(8): M.add(pluck(ch[i % 3] + 12, 0.4, 0.6), at(b, i * 0.5), 0.12, 0.3)
            M.add(pad(ch, 2.3, 0.45), at(b), 0.38)
            M.add(slap(ch[0] - 24, 1.2), at(b), 0.3)
            if b == 71: M.add(pad([62, 66, 69, 74], 4.0, 0.5), at(b, 2), 0.4); M.add(bell(86, 3.0), at(b, 2), 0.2)

    # ——— heartbeat (the film's kick) ———
    for e in EV:
        if e['type'] == 'heart': M.add(hp(kick_heart(e['kind'], e.get('g', 1)), 50), e['t'], 0.42)

    # ——— vocal ———
    for e in EV:
        ty = e['type']; t = e['t']; g = e.get('g', 1.0)
        if not ty.startswith('v:'): continue
        v = ty[2:]
        if v == 'call': CALL.add(v_call(e.get('dist', 1), seed=int(t)), t, g * 2.0)
        elif v == 'note': CALL.add(v_note(), t, g)
        elif v == 'hum': V.add(v_hum(), t, 0.85 * g)
        elif v == 'giggle': V.add(v_giggle(), t, 0.7 * g, 0.1)
        elif v == 'sigh': V.add(v_sigh(), t, 0.8 * g)
        elif v == 'breath': V.add(v_breath(True, 1.0, e.get('who') != 'mom', seed=int(t * 10)), t, 0.8 * g)
        elif v == 'gasp': V.add(v_gasp(seed=int(t)), t - 0.25, 0.9 * g)
        elif v.startswith('sob'): V.add(v_sob(int(v[3:]), seed=int(t)), t, 0.8 * g)
        elif v == 'cough': V.add(v_cough(g, seed=int(t)), t, 0.8)
        elif v == 'cough2': V.add(v_cough(g, seed=int(t) + 1, soft=True), t, 0.8)
        elif v == 'effort': V.add(v_effort(), t, 0.7 * g)

    # ——— sfx ———
    for e in EV:
        ty = e['type']; t = e['t']; g = e.get('g', 1.0); f = e.get('f')
        S = None; pan = 0.0
        if ty == 'pop': S = f_pop(f or 900)
        elif ty == 'pip': S = f_pip(f or 1200)
        elif ty == 'click': S = f_click(); pan = 0.1
        elif ty == 'blip': S = f_blip(f or 1500)
        elif ty == 'thump': S = f_thump(1.0, 70)
        elif ty == 'swish': S = f_swish(1.0)
        elif ty == 'cloth': S = f_cloth(1.0, e.get('d', 0.45))
        elif ty == 'sheet': S = f_sheet()
        elif ty == 'whump': S = f_whump()
        elif ty == 'whoosh': S = f_whoosh(e.get('d', 0.45))
        elif ty == 'doorbang': S = f_doorbang()
        elif ty == 'creak': S = f_creak(1.0, e.get('f', 1.0))
        elif ty == 'step': S = f_step()
        elif ty == 'drip': S = f_drip(f or 1760)
        elif ty == 'water': S = f_water(e.get('d', 0.6))
        elif ty == 'splash': S = f_splash()
        elif ty == 'squeak': S = f_squeak()
        elif ty == 'knock': S = f_knock(1.0, bool(e.get('muffle')))
        elif ty == 'tick': S = f_tick(f or 2600)
        elif ty == 'tap': S = f_step(0.6)
        elif ty == 'stamp': S = f_stamp(1.0, bool(e.get('big')))
        elif ty == 'lamp': S = f_lamp(f or 1760)
        elif ty == 'lampoff': S = f_pop(220, 0.6)
        elif ty == 'buzzer': S = f_buzzer()
        elif ty == 'wah': S = f_wah()
        elif ty == 'ball': S = f_ball()
        elif ty == 'wall': S = f_wall()
        elif ty in ('kickball', 'trap'): S = f_ball(1.3 if ty == 'kickball' else 0.6)
        elif ty == 'snap': S = f_snap()
        elif ty == 'bead': S = f_bead(f or 2093, 1.0, bool(e.get('settle')))
        elif ty == 'beadrain':
            for i in range(e.get('n', 6)): X.add(f_bead(rng.uniform(1500, 2800)), t + rng.uniform(0, 0.4), 0.5 * g, rng.uniform(-.5, .5))
        elif ty == 'roll': S = f_roll(e.get('d', 1.0))
        elif ty == 'thud': S = f_thud(1.0, bool(e.get('muffle')))
        elif ty == 'crack': S = f_crack()
        elif ty == 'beep': S = f_beep(f or 988)
        elif ty == 'flatline': S = f_flat(e.get('d', 3.0))
        elif ty == 'rewind': S = f_rewind(e.get('d', 1.75))
        elif ty == 'land': S = f_land()
        elif ty == 'kiss': S = f_kiss()
        elif ty == 'cheer': S = f_cheer()
        elif ty == 'flash': S = f_flash()
        elif ty == 'playblip': S = np.concatenate([f_blip(988), f_blip(1480)])
        elif ty == 'pauseblip': S = np.concatenate([f_blip(1480), f_blip(988)])
        elif ty == 'ghost': S = f_click(0.4)
        elif ty == 'jump': S = f_swish(1.0, 0.2) + np.pad(f_step(0.8), (0, max(0, N(0.2) - N(0.12))))[:N(0.2)]
        elif ty == 'tickle': S = f_cloth(0.7, 0.3)
        elif ty == 'blink': S = f_pop(2400, 0.25)
        if S is not None: X.add(S, t, g, pan)

    n = M.n
    def gate(fn, fade=0.012):
        """per-sample gain from the shot list: fn(shot_event) → gain; hard cuts with tiny fades"""
        gv = np.zeros(n); tt = [s['t'] for s in shots] + [DUR + 6]
        for i, s in enumerate(shots):
            a, b = N(tt[i]), min(n, N(tt[i + 1])); gv[a:b] = fn(s)
        k = max(1, N(fade)); return np.convolve(gv, np.ones(k) / k, 'same')
    def lp2(x, f): return np.stack([lp(x[0], f, 4), lp(x[1], f, 4)])

    # Asr: home vs street, by the cut
    street = gate(lambda s: 1.0 if s.get('amb') == 'park' else 0.0)
    music = M.x + HM.x * (1 - street) + ST.x * street
    # Maghrib: the game music is full inside his room, muffled outside the door, gone in the silence
    inside = gate(lambda s: 1.0 if s.get('persp') == 'in' else 0.0)
    outside = gate(lambda s: 1.0 if s.get('persp') == 'out' else 0.0)
    music += G.x * inside + lp2(G.x, 500) * outside * 0.55
    # the call: muffled when we're inside his headphones
    calls = CALL.x * (1 - inside) + lp2(CALL.x, 350) * inside * 0.25

    # ——— ambience beds, switched by the cut (sound perspective) ———
    kinds = sorted(set(s.get('amb', 'room') for s in shots) - {'none'})
    amb = np.zeros((2, n))
    for i, kd in enumerate(kinds):
        b0 = bed(kd, n, seed=i * 2); b1 = bed(kd, n, seed=i * 2 + 1)
        gk = gate(lambda s, kd=kd: 1.0 if s.get('amb') == kd else 0.0, 0.02)
        amb += np.stack([b0, b1]) * gk

    vocal = V.x + calls
    sfx = np.stack([hp(X.x[0], 55, 4), hp(X.x[1], 55, 4)])
    music = np.stack([hp(music[0], 42, 4), hp(music[1], 42, 4)])
    # duck the music under vocal + sfx
    side = np.abs(vocal[0] + vocal[1]) + np.abs(sfx[0] + sfx[1]) * 0.6
    envd = lp(side, 8, 2); envd = np.clip(envd / (np.percentile(envd, 99) + 1e-9), 0, 1)
    music = music * (1 - 0.35 * envd)
    # stem gains (post-fader)
    stems = {'music': music * 0.62, 'ambience': amb * 2.6, 'vocal': vocal * 1.0, 'sfx': sfx * 0.8}
    m = N(DUR + 3.0)   # keep a short tail
    return {k: v[:, :m] for k, v in stems.items()}


EV_ALL = json.load(open(args.events))
DUR = EV_ALL['dur']
# the stems are always rendered for the whole film (so reverb tails and lead-ins are right), then cut
src = os.path.abspath(args.events)
if os.path.exists(args.cache) and os.path.getmtime(args.cache) > max(os.path.getmtime(src), os.path.getmtime(__file__), os.path.getmtime(os.path.join(HERE, 'lib.py'))):
    z = np.load(args.cache); stems = {k: z[k] for k in z.files}
else:
    stems = render_full(EV_ALL['ev'], DUR)
    os.makedirs(os.path.dirname(args.cache), exist_ok=True); np.savez(args.cache, **stems)

t0 = args.t0 or 0.0; t1 = args.t1 if args.t1 is not None else DUR
a, b = N(t0), N(t1)
os.makedirs(os.path.join(args.out, 'stems'), exist_ok=True)
mix = sum(stems.values())
peak = np.max(np.abs(mix[:, :N(DUR)]))
trim = min(1.0, 0.89 / peak) if peak > 0 else 1.0   # common trim so nothing clips; stems keep their balance
for k, v in stems.items():
    x = v[:, a:b] * trim
    if x.shape[1] < b - a: x = np.pad(x, ((0, 0), (0, b - a - x.shape[1])))
    sf.write(os.path.join(args.out, 'stems', f'{k}.wav'), x.T.astype(np.float32), SR, subtype='PCM_24')
x = mix[:, a:b] * trim
if x.shape[1] < b - a: x = np.pad(x, ((0, 0), (0, b - a - x.shape[1])))
sf.write(os.path.join(args.out, 'mix.wav'), x.T.astype(np.float32), SR, subtype='PCM_24')
print(f'stems + mix {t0:.3f}–{t1:.3f} s → {os.path.abspath(args.out)}  (trim {20*np.log10(trim):+.1f} dB)')
