"""ONE MINUTE — sound. Builds four separate stems from events.json and the score, then the master mix.
  out/stems/music.wav · out/stems/ambience.wav · out/stems/vocal.wav · out/stems/sfx.wav   (48 kHz stereo, 32-bit float)
  out/mix.wav     the four stems summed, mastered to −14 LUFS integrated, true peak ≤ −1.5 dBTP
The stems carry the master's gain, so music + ambience + vocal + sfx = the master before its limiter.
Options:  --from S --to S   also write out/stems_<from>-<to>/ and out/mix_<from>-<to>.wav cut to that span (for per-shot renders)."""
import os, sys, json, numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, 'audio'))
from foley import FOLEY, SR, t_, bp, lp, hp, noise, norm, add, tick
import voice as VO
from score import score, LULLABY

E = json.load(open(os.path.join(HERE, 'events.json'))); DUR = E['dur']; N = int(DUR * SR)
R = np.random.default_rng(31)
st = {k: np.zeros((N, 2)) for k in ['music', 'ambience', 'vocal', 'sfx']}

# ── sfx and vocal from the picture's events ──
GAIN_SFX = dict(knock=.5, bead=.32, beadfall=.45, beadbounce=.28, scatter=.32, tick=.2, alarm=.2, slap=.35, rustle=.45, cloth=.3, mat=.35, step=.2, run=.28,
                btn=.15, fail=.35, water=.2, splash=.35, tap=.35, cupclack=.5, pillrattle=.35, ball=.35, glass=.35, kick=.4, slam=.35, doorcreak=.4,
                remote=.4, tvoff=.45, thud=.42, siren=.14, hit=.7, cut=.09, whoosh=.45, clockrun=.4, roll=.35, game=.18, tv=.16)
VOCAL = {'sigh_m': lambda e: VO.sigh(), 'breath_m': lambda e: VO.breath_out(1, .7), 'pain_m': lambda e: VO.pain(), 'cough_m': lambda e: VO.cough(),
         'hum_m': lambda e: VO.hum([(0, 62), (.28, 65), (.56, 64), (.84, 62)], e.get('d', 1.1) + .2, cut=e.get('d', 1.1)),
         'groan_b': lambda e: VO.groan(), 'gasp_b': lambda e: VO.gasp(), 'sob_b': lambda e: VO.sob(e.get('d', 1.0), seed=int(e['t'])),
         'breath_b': lambda e: VO.breath_out(1, .5, True), 'laugh_b': lambda e: VO.laugh(1, 5, 400, 5.4, seed=int(e['t'])),
         'kids_laugh': lambda e: lp(VO.laugh(1, 6, 470, 6.0, 4) + np.pad(VO.laugh(.8, 5, 360, 5.0, 5), (2400, 0))[:len(VO.laugh(1, 6, 470, 6.0, 4))], 2500)}
GAIN_VO = dict(sigh_m=.3, breath_m=.22, pain_m=.22, cough_m=.45, hum_m=.14, groan_b=.16, gasp_b=.4, sob_b=.3, breath_b=.18, laugh_b=.2, kids_laugh=.12)
MUSICAL = {'swell', 'stab', 'sting'}                                   # handled by the score
for e in E['ev']:
    ty, t, v = e['type'], e['t'], e.get('v', 1.0); pan = float(R.uniform(-.2, .2))
    if ty in VOCAL:
        x = VOCAL[ty](e); add(st['vocal'], x, t, GAIN_VO[ty] * v, pan * .5)
    elif ty in FOLEY:
        f = FOLEY[ty]
        x = f(e['d'], 1.0) if ty in ('tv', 'game', 'siren', 'clockrun', 'roll', 'water', 'alarm') and 'd' in e else f(1.0) if ty not in ('tv', 'game') else f(1.5, 1.0)
        if ty == 'step': pan = float(R.uniform(-.4, .4))
        add(st['sfx'], x, t, GAIN_SFX[ty] * v, pan)
    elif ty not in MUSICAL: print('no sound for event type', ty)
# the boy hums her lullaby over the crane (144–150), on the same notes as the score, resolving to D at 149.5
hum_notes = [(i * .5, m + 12) for i, m in enumerate(LULLABY[:11])] + [(5.5, 74)]
add(st['vocal'], VO.hum(hum_notes, 6.9, child=True, breathy=.3), 144.0, .1, 0)

# ── ambience beds by section ──
def bed(t0, t1, x, g, pan=0):
    n = int((t1 - t0) * SR); x = x[:n]; e = np.minimum(1, np.arange(len(x)) / (.4 * SR)) * np.minimum(1, (len(x) - np.arange(len(x))) / (.4 * SR)); add(st['ambience'], x * e, t0, g, pan)
def room(d, f=220): w = np.cumsum(noise(d)); w -= np.linspace(w[0], w[-1], len(w)); return norm(lp(hp(w, 25), f))
def fridge(d): tt = t_(d); return norm(sum(a * np.sin(2 * np.pi * f * tt) for f, a in [(50, 1), (100, .6), (150, .25), (300, .1)]) + lp(noise(d), 200) * .2)
def traffic(d): return norm(lp(room(d, 500), 400) * (1 + .4 * lp(noise(d), .3) * 20))
def wind(d): return norm(bp(noise(d), 300, 1800) * (.5 + .5 * np.abs(lp(noise(d), .5) * 30)))
def birds(d, rate=.8, seed=1):
    r = np.random.default_rng(seed); out = np.zeros(int(d * SR)); t = r.random()
    while t < d - .5:
        n = r.integers(2, 6); f0 = 2600 + r.random() * 2400
        for k in range(n):
            dd = .05 + r.random() * .08; tt = t_(dd); f = f0 * (1 + .25 * np.sin(np.pi * tt / dd)) * (1 + .1 * k)
            x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * tt / dd) ** 2; i = int((t + k * (dd + .03)) * SR); out[i:i + len(x)] += x[:len(out) - i] * (.6 + .4 * r.random())
        t += r.exponential(1 / rate)
    return norm(out)
def swifts(d, seed=4):
    r = np.random.default_rng(seed); out = np.zeros(int(d * SR)); t = r.random()
    while t < d - .8:
        dd = .35 + r.random() * .3; x = bp(noise(dd), 5500, 8500) * np.sin(np.pi * t_(dd) / dd) ** 2 * (1 + np.sin(2 * np.pi * 38 * t_(dd)))
        i = int(t * SR); out[i:i + len(x)] += x[:len(out) - i]; t += r.exponential(1.2)
    return norm(out)
def crickets(d):
    tt = t_(d); out = np.zeros(len(tt))
    for f, per, ph in [(4550, .42, 0), (4720, .51, .2)]:
        gate = ((tt + ph) % per) < .12; puls = (np.sin(2 * np.pi * 32 * tt) > 0) * gate
        out += np.sin(2 * np.pi * f * tt) * lp(puls.astype(float), 400)
    return norm(out)

bed(0, 154, room(154), .02)
bed(0, 5.5, traffic(5.5), .015)
bed(6, 26, fridge(20), .008); bed(17, 34, birds(17, .5, 1), .02, .3)
bed(26, 34, birds(8, 1.4, 2), .025, -.3)
bed(34, 52, traffic(18), .03); bed(34, 52, room(18, 600), .01)
bed(52, 68, birds(16, 1.2, 3), .022, .2); bed(52, 68, wind(16), .02)
bed(68, 94.5, swifts(26.5), .018, .3); bed(68, 94.5, wind(26.5), .018)
bed(110, 132, crickets(22), .012, .4); bed(110, 132, fridge(22), .008)
bed(133, 143, birds(10, .4, 5), .015, .3); bed(143, 150.5, birds(7.5, 2.2, 6), .03, -.2)
# the wall clock: one tick a second wherever the house is quiet enough to hear it
for a, b, g in [(14, 34, .035), (95, 104, .07), (110, 132, .045), (133, 143, .04)]:
    for s in range(int(np.ceil(a)), int(b)): add(st['ambience'], tick(1), float(s), g * (1 if s % 2 else .8), .55)

# ── music ──
mus = score(DUR + 2)[:N]; st['music'][:len(mus)] += mus
# a small room around the voices
for c in range(2): st['vocal'][:, c] = VO.reverb(st['vocal'][:, c], .3, .2)

# ── black frames: true silence except what the cut asks for (the alarm at 132.5, the taps at 150.5+) ──
for a, b in [(5.5, 6.0), (108.0, 110.0)]:
    i0, i1 = int(a * SR), int(b * SR)
    for k in ['ambience', 'sfx', 'vocal']: st[k][i0:i1] *= np.linspace(1, 0, i1 - i0)[:, None] ** 8 if k == 'sfx' else 0

# ── balance, master ──
LEVEL = dict(music=1.0, ambience=2.0, vocal=1.0, sfx=1.0)
for k in st: st[k] *= LEVEL[k]
mix = sum(st.values())

def kweight(x):
    from scipy.signal import lfilter
    b1, a1 = [1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, .73248077421585]
    b2, a2 = [1.0, -2.0, 1.0], [1, -1.99004745483398, .99007225036621]
    return lfilter(b2, a2, lfilter(b1, a1, x, axis=0), axis=0)
def lufs(x):
    y = kweight(x); blk, hop = int(.4 * SR), int(.1 * SR)
    p = np.array([(y[i:i + blk] ** 2).mean(0).sum() for i in range(0, len(y) - blk, hop)])
    l = -.691 + 10 * np.log10(p + 1e-12); g = p[l > -70]
    if not len(g): return -99
    rel = -.691 + 10 * np.log10(g.mean()) - 10; g2 = p[(l > -70) & (l > rel)]
    return -.691 + 10 * np.log10(g2.mean())
def true_peak(x):
    from scipy.signal import resample_poly
    return 20 * np.log10(np.abs(resample_poly(x, 4, 1, axis=0)).max() + 1e-12)
def limiter(x, ceil_db=-1.5, look=.004, rel=.08):
    from scipy.signal import resample_poly
    from scipy.ndimage import maximum_filter1d, uniform_filter1d
    up = resample_poly(x, 4, 1, axis=0); c = 10 ** (ceil_db / 20); n = int(look * SR * 4)
    pk = maximum_filter1d(np.abs(up).max(1), size=2 * n + 1)
    g = np.minimum(1, c / np.maximum(pk, 1e-9)); g = uniform_filter1d(g, size=n)
    from scipy.ndimage import minimum_filter1d
    w = int(.02 * SR * 4); gs = uniform_filter1d(minimum_filter1d(g, size=2 * w + 1), size=w)   # hold, then smooth (never above the needed gain)
    return resample_poly(up * gs[:, None], 1, 4, axis=0)[:len(x)]

L0 = lufs(mix); G = 10 ** ((-14 - L0) / 20)
print(f'pre-master loudness {L0:.2f} LUFS → gain {20 * np.log10(G):+.2f} dB')
for k in st: st[k] *= G
mix = mix * G
master = limiter(mix, -1.6)
for _ in range(3):
    L1 = lufs(master)
    if abs(L1 + 14) < .3: break
    mix *= 10 ** ((-14 - L1) / 20); master = limiter(mix, -1.6)
print(f'master: {lufs(master):.2f} LUFS, true peak {true_peak(master):.2f} dBTP')
for k in st: print(f'  stem {k:9s} {lufs(st[k]):7.2f} LUFS  peak {20 * np.log10(np.abs(st[k]).max() + 1e-12):6.2f} dBFS')

os.makedirs(os.path.join(HERE, 'out', 'stems'), exist_ok=True)
for k in st: sf.write(os.path.join(HERE, 'out', 'stems', f'{k}.wav'), st[k].astype(np.float32), SR, subtype='FLOAT')
sf.write(os.path.join(HERE, 'out', 'mix.wav'), master.astype(np.float32), SR, subtype='PCM_24')
# optional span cut (per shot / per scene)
if '--from' in sys.argv:
    a = float(sys.argv[sys.argv.index('--from') + 1]); b = float(sys.argv[sys.argv.index('--to') + 1]); i0, i1 = int(a * SR), int(b * SR)
    d = os.path.join(HERE, 'out', f'stems_{a:g}-{b:g}'); os.makedirs(d, exist_ok=True)
    for k in st: sf.write(os.path.join(d, f'{k}.wav'), st[k][i0:i1].astype(np.float32), SR, subtype='FLOAT')
    sf.write(os.path.join(HERE, 'out', f'mix_{a:g}-{b:g}.wav'), master[i0:i1].astype(np.float32), SR, subtype='PCM_24')
print('wrote out/stems/*.wav and out/mix.wav')
