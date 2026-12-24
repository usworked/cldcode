"""Sound design. Every monstrous sound of the first half is one of the small sounds of the second half, played several times slower:
   the same switch, the same drop, the same hand on the table, the same sleeve, the same match, the same breath. Sources: recorded percussion (CC0) and shaped noise."""
from common import *
S.seed(77); rng = np.random.default_rng(77); X._rng = np.random.default_rng(77)
BUS = {k: buf() for k in ('amb', 'street', 'hall', 'shaft', 'dry', 'small', 'huge')}; used = set()
def put(b, t, x, g=1., pan=0.): add(BUS[b], np.asarray(x, np.float32), t, g, pan)
def H(inst, var=None, v=.8, d=None, s=0.):                                               # one recorded hit, optionally cut and re-pitched
    used.add(inst); x = S.hit(inst, var, v, d); return semis(x, s) if s else x
def noise(d): return rng.standard_normal(int(d * SR)).astype(np.float32)
def T(d): return np.arange(int(d * SR)) / SR
def lay(d, parts):                                                                       # parts: (start, sound, gain)
    out = np.zeros(int(d * SR), np.float32)
    for t, x, g in parts: s = int(t * SR); e = min(len(out), s + len(x)); e > s and out.__setitem__(slice(s, e), out[s:e] + x[:e - s] * g)
    return out
def sweep(d, pts, q=.5):                                                                 # noise whose colour moves: pts = [(s, Hz)]
    x = noise(d + .1); hop = 480; out = np.zeros(len(x), np.float32); w = np.hanning(hop * 4).astype(np.float32)
    for i in range(0, len(x) - hop * 4, hop): f = np.exp(np.interp(i / SR, [p[0] for p in pts], np.log([p[1] for p in pts]))); y = bp(x[i:i + hop * 4], max(20, f * (1 - q * .6)), min(22000, f * (1 + q)), 1); out[i:i + hop * 4] += y * w
    out = out[:int(d * SR)]; return out / (np.sqrt(np.mean(out ** 2)) * 4 + 1e-9)
def wander(d, rate, lo=0., hi=1., seed=0): r = np.random.default_rng(seed); k = max(4, int(d * rate) + 3); from scipy.interpolate import PchipInterpolator as P; return np.clip(P(np.linspace(0, d, k), r.uniform(lo, hi, k))(T(d)), 0, None).astype(np.float32)

# ---------------------------------------------------------------- the small sounds
def switch(off=False):
    k = -2 if off else 0; return norm(lay(.30, [(0, H('snare2', 'stick', .7, .05, 7 + k), .8), (0, H('woodblock', 'c', .7, .05, 10 + k), .7), (.001, H('triangle', 'muted', .5, .10, -4 + k), .30), (.018, H('snare2', 'stick', .5, .05, 11 + k), .42), (.019, H('triangle', 'muted', .4, .08, 1 + k), .16), (.0, H('cajon', 'tone', .6, .12, 9 + k), .55)]))
def plip():
    d = .055; t = T(d); f = 620 * np.exp(t * 26); f = np.minimum(f, 2300); a = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / .016) * np.minimum(1, t / .002); y = lay(.30, [(0, hp(noise(.02), 2500) * np.exp(-T(.02) / .003), .10), (0, a.astype(np.float32), 1)])
    for i in range(9): dd = .02; tt = T(dd); f0 = rng.uniform(1800, 5200); s = int(rng.uniform(.03, .20) * SR); y[s:s + len(tt)] += (np.sin(2 * np.pi * f0 * tt * (1 + 8 * tt)) * np.exp(-tt / .004) * rng.uniform(.04, .16)).astype(np.float32)
    return norm(y)
def palms(): return norm(lay(.9, [(0, H('cajon', 'bass', .95), 1), (.006, H('claps', 'solo', .8), .30), (.004, H('log_drum', 'lo', .8), .35)] + [(.03 + .5 * i / 15 * rng.uniform(.7, 1.3), H('triangle', 'muted', .3, .08, rng.uniform(-3, 9)), .05 * (1 - i / 16)) for i in range(15)] + [(.02 + .35 * i / 9, H('woodblock', 'b', .3, .05, rng.uniform(5, 14)), .07 * (1 - i / 10)) for i in range(9)]))
def rustle(d, lo=1400, hi=7500, grain=34, seed=1):
    x = bp(noise(d), lo, hi, 1) * (.15 + wander(d, grain, 0, 1, seed) ** 2.6 * 1.6); return norm(env(x, [(0, 0), (d * .18, 1), (d * .7, .8), (d, 0)]))
def felt(): return norm(lay(.22, [(0, lp(noise(.12), 520) * np.exp(-T(.12) / .022), 1), (0, H('frame_drum', 'small_muted', .3, .12, 3), .25), (.01, bp(noise(.16), 900, 3200, 1) * np.exp(-T(.16) / .035), .05)]))
def tap(): return norm(lay(.6, [(0, H('triangle', 'muted', .7, .5, -5), .8), (0, H('cowbell', None, .5, .25, 9), .5), (0, H('glockenspiel', 'C7', .5, .5), .4)]))
def tink(): return norm(lay(1.6, [(0, H('triangle', 'open', .8, 1.5, 2), .8), (0, H('cowbell', None, .6, .3, 16), .35), (0, H('triangle', 'muted', .8, .3, 7), .4), (.004, hp(noise(.02), 4000) * np.exp(-T(.02) / .003), .3)]))
def ratch(p=0): return norm(lay(.09, [(0, H('snare2', 'stick', .7, .03, 9 + p), .7), (.002, H('triangle', 'muted', .4, .05, -2 + p), .35), (.0, H('woodblock', 'b', .5, .04, 6 + p), .5)]))
def scratch(d=.16):
    x = hp(noise(d), 1800) * (.25 + (rng.random(int(d * SR)) > .985) * 3.2); x = bp(x, 1800, 9500, 1) * np.interp(T(d), [0, d * .2, d * .85, d], [0, .6, 1, .7]); return norm(x.astype(np.float32))
def flare(d=1.1):
    t = T(d); x = lp(noise(d), 5200) * np.exp(-t / .16) * np.minimum(1, t / .010) + bp(noise(d), 200, 1400, 1) * .7 * np.exp(-t / .34) + (rng.random(len(t)) > .9988) * rng.uniform(.4, 1.4, len(t)) * np.exp(-t / .4) * 1.8; return norm(x.astype(np.float32))
def breath_in(d=.72, f=1.): x = sweep(d, [(0, 700 * f), (d * .7, 1500 * f), (d, 2300 * f)], .7) + .5 * sweep(d, [(0, 2600 * f), (d, 4300 * f)], .3); return norm(env(x, [(0, 0), (d * .35, .45), (d * .93, 1), (d, 0)]))
def breath_out(d=.62, f=1.): x = sweep(d, [(0, 1700 * f), (d * .25, 1200 * f), (d, 520 * f)], .9) + .35 * lp(noise(d), 420 * f); x = x * (1 + .35 * np.sin(2 * np.pi * 31 * T(d)) * wander(d, 12, 0, 1, 5)); return norm(env(x.astype(np.float32), [(0, 0), (d * .06, 1), (d * .55, .8), (d, 0)]))
def heart(deep=1.):                                                                      # his own; deep = how far away the chest walls are
    def th(f0, f1, tau, a): t = T(.34); return (np.sin(2 * np.pi * np.cumsum(f1 + (f0 - f1) * np.exp(-t / .03)) / SR) * np.exp(-t / tau) * np.minimum(1, t / .004) * a).astype(np.float32)
    k = 1 / (.7 + .3 * deep); x = lay(.62, [(0, th(88 * k, 50 * k, .075 * (.7 + .5 * deep), 1), 1), (0, lp(noise(.10), 240 * k) * np.exp(-T(.10) / .02), .5), (.215, th(98 * k, 58 * k, .055 * (.7 + .5 * deep), 1), .62), (.215, lp(noise(.08), 300 * k) * np.exp(-T(.08) / .015), .28)])
    return x * .75 + bp(np.tanh(3.2 * x), 110, 620, 1) * .55                              # the overtones are what a small loudspeaker can play
def step(kind, v=.7, p=0.):
    h = {'wet': [(0, H('woodblock', 'c', v, .05, -3 + p), .50), (0, H('cajon', 'tone', v, .10, 2 + p), .55), (.004, hp(noise(.09), 2600) * np.exp(-T(.09) / .022), .10), (.03, bp(noise(.07), 700, 4200, 1) * np.exp(-T(.07) / .02), .06)],
         'marble': [(0, H('woodblock', 'a', v, .06, 1 + p), .62), (0, H('snare2', 'stick', v * .7, .04, 1 + p), .40), (0, H('cajon', 'tone', v, .08, 5 + p), .35)],
         'carpet': [(0, lp(H('cajon', 'bass', v, .14, 2 + p), 420), .9), (.0, bp(noise(.09), 300, 1500, 1) * np.exp(-T(.09) / .02), .06)],
         'iron': [(0, H('cowbell', None, v, .30, -13 + p), .55), (0, H('triangle', 'muted', v * .7, .22, -17 + p), .35), (0, H('woodblock', 'a', v, .05, -2 + p), .45), (.0, lp(H('toms', 'low', v * .6, .25, 4 + p), 300), .30)],
         'stone': [(0, H('woodblock', 'c', v, .05, -5 + p), .45), (0, H('cajon', 'tone', v, .09, 1 + p), .5), (.006, bp(noise(.08), 1200, 5200, 1) * np.exp(-T(.08) / .018), .09)],
         'wood': [(0, H('cajon', 'bass', v, .16, 5 + p), .62), (0, H('woodblock', 'c', v * .8, .05, -7 + p), .34), (.002, H('log_drum', 'hi', v * .5, .10, 1 + p), .22)]}[kind]
    return lay(.34, h)
def shatter(d=1.6, n=70, v=1.):
    ps = [(0, hp(noise(.30), 2800) * np.exp(-T(.30) / .05), .55), (0, H('clash', 'short', .7, .5, 7), .30), (0, H('snare2', 'on', .8, .12, 5), .4)]
    for i in range(n): t = rng.exponential(d * .22); ps.append((min(t, d * .9), H('triangle', 'muted', .5, .16, rng.uniform(-6, 12)), .22 * np.exp(-t / d * 1.6) * rng.uniform(.3, 1)))
    for i in range(n // 4): t = .05 + rng.exponential(d * .26); ps.append((min(t, d * .9), H('glockenspiel', 'C8', .4, .12, rng.uniform(-9, 4)), .16 * np.exp(-t / d * 1.4)))
    return norm(lay(d, ps)) * v
def splash(d=1.8, n=260, lo=250, hi=2600):
    out = bp(noise(d), 300, 6500, 1) * np.interp(T(d), [0, .015, .20, .7, d], [0, 1, .42, .12, 0]).astype(np.float32) * .5
    for i in range(n):
        t0 = rng.exponential(d * .22); dd = rng.uniform(.012, .05); tt = T(dd); f0 = np.exp(rng.uniform(np.log(lo), np.log(hi))); s = int(t0 * SR); y = np.sin(2 * np.pi * f0 * tt * (1 + rng.uniform(4, 14) * tt)) * np.exp(-tt / (dd / 3.5)) * np.minimum(1, tt / .001); e = min(len(out), s + len(y)); 
        if e > s: out[s:e] += (y[:e - s] * rng.uniform(.05, .32) * np.exp(-t0 / d * 1.3)).astype(np.float32)
    return norm(out)
def wind(d, f=320, seed=3, gust=.35, bright=.25): a = wander(d, gust, .25, 1, seed); return ((lp(noise(d), f) * 2.2 + bp(noise(d), f * 1.2, f * 4.5, 1) * bright * wander(d, gust * 1.6, .1, 1, seed + 9)) * a).astype(np.float32)
def fire(d, seed=4, big=1.):
    t = T(d); base = lp(noise(d), 420 / big) * 1.6 * wander(d, 5, .45, 1, seed) + bp(noise(d), 420 / big, 2400 / big, 1) * .30 * wander(d, 9, .1, 1, seed + 1); cr = (rng.random(len(t)) > 1 - 9 / SR) * rng.uniform(.3, 1.2, len(t)); crk = np.convolve(cr, np.exp(-T(.012) / .0022) * rng.standard_normal(int(.012 * SR)))[:len(t)]; return (base + hp(crk.astype(np.float32), 900) * 1.1).astype(np.float32)
def hum(d, f=100., a=(1, .5, .32, .2, .12)): t = T(d); return (sum(k * np.sin(2 * np.pi * f * (i + 1) * t + i * 1.7) for i, k in enumerate(a)) * (1 + .05 * np.sin(2 * np.pi * 3.1 * t))).astype(np.float32) * .3

# ---------------------------------------------------------------- the same sounds, enormous
SW, SWO, PALM = switch(), switch(True), palms()
def CHUNK(x, v=1.): return lay(3.2, [(0, slow(x, 9), 1.0 * v), (0, slow(x, 4), .34 * v), (0, H('gran_cassa', 'hit', .8, 2.4), .55 * v), (.0, X.thump(1, 41).astype(np.float32), .5 * v), (.16, H('toms', 'low_mallet', .6, 1, -7), .34 * v)])
def BLOOM(): return lay(2.6, [(0, slow(plip(), 9), 1.0), (0, slow(plip(), 5), .35), (0, splash(2.4, 360, 160, 1900), .62), (0, H('gran_cassa', 'hit', .8, 2), .45)])
def QUAKE(v=1.): return lay(4.2, [(0, slow(PALM, 7), 1.0 * v), (0, slow(PALM, 3), .40 * v), (0, H('gran_cassa', 'hit', 1, 3), .8 * v), (.0, X.thump(1, 34).astype(np.float32), .8 * v)])

# ================================================================ the heart, all film long. Levels are loudness targets (LUFS of the pulse), so it can be placed under anything
HEART = {'street': ('street', 1.7, -23, 999), 'lobby': ('hall', 1.6, -26, 999), 'lift': ('dry', 1.2, -27, 999), 'office': ('dry', 1.0, -28, 700), 'fire': ('dry', 1.3, -28, 999), 'ledge': ('dry', 1.1, -26, 999), 'top': ('dry', 1.0, -31, 420), 'model': ('dry', .9, -36, 900), 'hat': ('small', .9, -38, 500), 'greet': ('small', 1.0, -39, 600)}
for h in HB:
    t = h['t']; id_ = [i for i, s in SEC.items() if s['t0'] - 1e-6 <= t][-1]; b, deep, L, lo = HEART[id_]; T_ = SEC[id_]['beat']
    if t < HIT['light'] - .1: L = -20                                                    # the first thing in the film
    if HIT['black'] <= t < HIT['off']: b, deep, L, lo = 'dry', 1.5, -21, 230             # in the dark, inside something
    if HIT['inhale'] <= t < HIT['hush']: L = -22
    if HIT['chest'] - .1 <= t < HIT['catch']: L = float(np.interp(t, [HIT['chest'], HIT['catch']], [-27, -21]))
    if HIT['last'] <= t < HIT['us']: L = -60
    if t > HIT['end'] - .05: b, deep, L, lo = 'street', 1.7, -21, 999
    x = heart(deep); x = lp(x, lo) if lo < 900 else x; put(b, t, x, 10 ** ((L - loud(x, T_)) / 20))
    if id_ == 'lobby': put('hall', t + .05, hp(lp(noise(.5), 5200), 1500) * np.exp(-T(.5) / .12) * (rng.random(int(.5 * SR)) > .9), .05, rng.uniform(-.8, .8))      # dust, shaken down

# ================================================================ I · street
put('amb', 0, fade(wind(18.2, 260, 11, .30, .18), 2.5, .8), .060, -.35); put('amb', 0, fade(wind(18.2, 340, 12, .26, .22), 2.5, .8), .050, .35)
for t in (3.7, 7.9, 12.2, 17.6, 18.4, 19.1): put('street', t, semis(H('sus_cymbal', 'scrape', .4, .7), -9) * np.interp(T(.7 * 2 ** .75 + .0), [0, .2, 1], [0, 1, 0])[:len(semis(H('sus_cymbal', 'scrape', .4, .7), -9))] if False else env(semis(H('sus_cymbal', 'scrape', .4, .8), 5), [(0, 0), (.25, 1), (.55, 0)]), .055 if t < 17 else .11, .45)      # a loose sign
t = HIT['light']; put('huge', t, CHUNK(SW), .92); put('huge', t + .03, env(slow(tink(), 5), [(0, 0), (.02, 1), (3.5, .15), (7, 0)]), .10); put('amb', t, fade(hum(4.6), .02, 2.2), .045)
for i in range(5): put('street', 3.106 + i * .479, step('wet', .5 + .05 * i, rng.uniform(-1, 1)), .30 + .07 * i, .04 * (-1) ** i)
put('dry', 6.14, rustle(.55, 900, 5200, 26, 2), .085, .1); put('dry', 6.62, felt(), .16, .1); put('dry', 9.0, rustle(.40, 900, 5200, 24, 3), .07, .1); put('dry', HIT['hatOn'], felt(), .20, .1)
t0, t1 = HIT['drop'], HIT['burst']; put('street', t0 - .15, env(sweep(t1 - t0 + .16, [(0, 2400), (.6, 1100), (1.11, 260)], .5), [(0, 0), (.4, .35), (1.08, 1), (1.11, 0)]), .85, .2); put('street', t0 - .1, env(slow(sweep(.3, [(0, 2600), (.3, 900)], .3), 3.5), [(0, 0), (.9, 1), (1.05, 0)]), .30, .2)
put('huge', t1, BLOOM(), .80, .15); put('street', t1 + .02, splash(2.2, 420, 500, 4200), .50, -.2)
for q in np.sort(rng.uniform(.5, 3.2, 26)): put('street', t1 + q, semis(plip(), rng.uniform(-9, 5)), .11 * np.exp(-q / 2.4), rng.uniform(-.9, .9))
put('dry', t1 + .30, breath_in(.34), .12); put('dry', HIT['sit'] - .15, rustle(.45, 500, 3200, 20, 4), .11); put('dry', HIT['eyes'] - .55, breath_out(.5), .07); put('dry', HIT['eyes'] + .1, breath_in(.5), .09)
for i in range(4): t = HIT[f'star{i + 1}']; put('huge', t - .30, env(slow(rustle(.16, 1200, 5000, 40, 20 + i), 6), [(0, 0), (.35, 1), (.8, 0)]), .30, -.5 + .33 * i); put('huge', t, slow(felt(), 6), .26)
t = HIT['jolt']; put('huge', t, QUAKE(), 1.0)
for i in range(26): put('street', t + .04 + rng.exponential(.30), H('triangle' if i % 3 else 'woodblock', 'muted' if i % 3 else 'b', .4, .12, rng.uniform(-12, 2)), .10 * rng.uniform(.3, 1), rng.uniform(-1, 1))
for i in range(12): t = 17.953 + i * .2326; t < 20.4 and put('street', t, step('wet', .82, rng.uniform(-1, 1)), .52, .05 * (-1) ** i); t < 20.4 and i % 2 == 0 and put('dry', t + .06, (breath_in if i % 4 else breath_out)(.17), .085)
put('street', 20.42, rustle(.35, 700, 4200, 24, 5), .22); put('hall', 20.40, env(slow(sweep(.22, [(0, 700), (.22, 1500)], .7), 3), [(0, 0), (.55, 1), (.64, 0)]), .42); put('hall', 20.80, env(sweep(.9, [(0, 1700), (.9, 420)], .8), [(0, 1), (.2, .7), (.9, 0)]), .30); put('hall', 20.80, H('cajon', 'bass', .8, .3, -3), .40)
t = HIT['slam']; put('hall', t, lay(4, [(0, H('gran_cassa', 'hit', 1, 3), 1), (0, H('gong2', 'small', .8, 2.6, -7), .55), (0, H('clash', 'short', .8, 1, -14), .60), (0, H('toms', 'low', 1, 1.5, -5), .6), (.05, H('cowbell', None, .9, .5, -19), .5), (0, slow(PALM, 2.2), .5), (.11, H('cowbell', None, .7, .4, -12), .25)]), 1.0)
for i in range(20): put('hall', t + .3 + rng.exponential(.5), hp(noise(.04), 2000) * np.exp(-T(.04) / .008), .022, rng.uniform(-1, 1))

# ================================================================ II · lobby
put('amb', 20.9, fade(lp(noise(13.6), 180) * 1.6 + bp(noise(13.6), 180, 600, 1) * .16, .8, .5), .038)
put('hall', 21.75, breath_out(.45), .10); put('hall', 22.0, rustle(.5, 700, 4200, 22, 6), .12)
for i in range(2): put('hall', 22.55 + i * .526, step('marble', .55, rng.uniform(-1, 1)), .30, .05)
put('huge', HIT['jade'] - .45, env(slow(rustle(.42, 1300, 7000, 60, 31), 7.5), [(0, 0), (.45, 1), (2.2, .9), (3.1, 0)]), .72, -.1); put('huge', HIT['jade'] - .4, env(slow(H('gran_cassa', 'rub', .7, 2.2), 1.5), [(0, 0), (.6, 1), (2.4, .8), (3.0, 0)]), .50, .2)
for i, t in enumerate([23.7, 24.12, 24.5, 25.5, 25.95]): put('hall', t, step('marble', .40, -1), .17, -.1)
t = HIT['button']; put('huge', t, slow(tap(), 8), .62, .25); put('huge', t, slow(tap(), 3.5), .16, .25); put('huge', t, H('gran_cassa', 'hit', .5, 2), .30)
for i in range(4): t = HIT[f'dial{i + 1}']; put('hall', t, lay(.9, [(0, slow(ratch(-2), 4), 1), (0, H('woodblock', 'a', .7, .1, -3), .5), (0, H('cowbell', None, .6, .3, -9), .28)]), .52, .1); put('hall', t + .22, H('snare2', 'stick', .4, .04, -4), .10, .1)
def doors(d, seed): return norm(lp(noise(d), 240) * 1.6 * wander(d, 7, .5, 1, seed) + bp(noise(d), 500, 1500, 1) * .10 * wander(d, 14, 0, 1, seed + 1) + lay(d, [(i * .115, H('cowbell', None, .3, .05, -10), .07) for i in range(int(d / .115) - 1)]))
put('hall', 28.99, env(doors(1.35, 8), [(0, 0), (.1, 1), (1.22, .9), (1.33, 0)]), .30); put('hall', 30.30, H('toms', 'low', .6, .6, -3), .34); put('hall', HIT['ding'], X.ding(.6).astype(np.float32), .10, .1); put('amb', 29.0, fade(hum(5.4, 100), .6, .5), .030)
for i in range(4): put('hall', 30.19 + i * .263, step('marble', .72, rng.uniform(-1, 1)), .40, .04 * (-1) ** i)
for i in range(3): put('dry', 31.25 + i * .3125, step('wood', .5, -2), .28)
put('dry', 31.4, rustle(.45, 900, 4200, 22, 9), .08); put('hall', 31.62, env(doors(2.45, 12), [(0, 0), (.3, .6), (2.2, 1), (2.42, .8), (2.45, 0)]), .44); put('dry', 32.9, breath_in(.5), .07)
t = HIT['shut']; put('hall', t, lay(3, [(0, H('gong2', 'small', .7, 2, -3), .5), (0, H('cowbell', None, .9, .5, -15), .7), (0, H('toms', 'low', .9, 1, -2), .7), (0, H('clash', 'short', .5, .6, -9), .4), (.045, H('cowbell', None, .7, .3, -8), .3)]), .85)

# ================================================================ III · lift
d = HIT['jolt2'] - HIT['shut']; t = T(d); f = np.interp(t, [0, .5, d], [26, 44, 86]); ph = 2 * np.pi * np.cumsum(f) / SR; mot = sum(a * np.sin(k * ph + k) for k, a in [(1, .8), (2, 1), (3, .5), (4, .55), (6, .3), (8, .22), (12, .10), (17, .07)]) * (1 + .18 * np.sin(ph / 4)); put('dry', HIT['shut'] + .05, fade(mot.astype(np.float32), .3, .02), .062); put('shaft', HIT['shut'] + .05, fade(lp(noise(d), 380) * wander(d, 6, .5, 1, 14), .3, .02), .10)
for i in range(16): put('dry', B('lift', i / 2) + .29, slow(ratch(-4), 2.2), .11 + .004 * i, .2 * (-1) ** i)
t = HIT['jolt2']; put('dry', t, lay(2.2, [(0, H('clash', 'short', .8, .8, -12), .7), (0, H('toms', 'low', 1, 1, -4), .8), (0, slow(H('cowbell', None, 1, .4), 2.6), .6), (.06, H('gong2', 'small', .5, 1.5, -10), .4)]), .85); tt = T(.75); put('dry', t, (np.sin(2 * np.pi * np.cumsum(172 * np.exp(-tt / .22)) / SR) * np.exp(-tt / .3)).astype(np.float32), .16)
bz = hum(1.75, 100, (1, .8, .7, .6, .5, .4, .3, .25)) * (wander(1.75, 16, -.8, 1, 15) > .25); put('dry', t + .05, lp(bz.astype(np.float32), 3000), .10)
for q, p, g in [(39.15, -7, .20), (39.65, -10, .22), (40.05, -4, .15), (40.95, -9, .20), (41.25, -12, .16), (42.35, -8, .12), (43.7, -11, .16)]: put('shaft', q, env(semis(H('sus_cymbal', 'scrape', .5, .6), p), [(0, 0), (.12, 1), (.5, .5), (.9, 0)]), g, rng.uniform(-.4, .4))
t = HIT['snap']; put('shaft', t, lay(5, [(0, slow(tink(), 7.5), 1), (0, slow(tink(), 3), .4), (0, hp(noise(.05), 1500) * np.exp(-T(.05) / .006), .9), (0, H('snare2', 'on', 1, .3, -3), .5), (.25, slow(H('triangle', 'semi', .6, .5), 5), .3)]), .80); put('dry', t + .12, H('toms', 'low_mallet', .8, 1, -6), .4); put('dry', t + .35, breath_in(.3), .10)
put('dry', 41.50, env(H('gong2', 'scrape', .8, 1.0), [(0, 0), (.08, 1), (.5, 1), (.58, 0)]), .55); put('dry', 41.52, env(semis(H('sus_cymbal', 'scrape', .9, .8), -5), [(0, 0), (.06, 1), (.48, .9), (.55, 0)]), .42, -.1); put('dry', 42.02, H('cowbell', None, .8, .3, -14), .40); put('dry', 42.02, H('toms', 'low', .7, .5, -2), .3)
put('dry', 42.12, rustle(.55, 600, 3600, 20, 16), .16); put('dry', 42.2, breath_out(.35), .08); put('dry', 42.66, rustle(.42, 600, 3600, 20, 17), .17); put('dry', 42.95, step('carpet', .8), .34); put('dry', 43.18, felt(), .16, .1); put('dry', 43.45, rustle(.6, 700, 4000, 24, 18), .13); put('dry', 44.05, felt(), .12); put('dry', 44.22, rustle(.22, 900, 5200, 30, 19), .24)
t = HIT['fall']; put('shaft', t - .03, lay(1.2, [(0, H('clash', 'short', .9, .8, -10), .8), (0, H('cowbell', None, 1, .4, -17), .8), (0, H('toms', 'low', 1, 1, -5), .8)]), .75); d = HIT['crash'] - t; put('shaft', t, env(sweep(d, [(0, 900), (1.2, 520), (d, 170)], .8), [(0, 0), (.25, 1), (1.6, .7), (d, .35)]), .62); put('shaft', t + .1, env(slow(H('gong2', 'scrape', .7, 1.6), 1.6), [(0, .8), (1.4, .5), (2.5, .15)]), .26)
for i in range(26): q = .1 + d * (i / 26) ** .82; put('shaft', t + q, H('cowbell', None, .5, .08, -9 - i * .35), .20 * (1 - i / 34), .3 * (-1) ** i)
t = HIT['crash']; ps = [(0, H('gran_cassa', 'hit', 1, 4), 1), (0, slow(H('clash', 'crash', .9, 2), 1.8), .5), (0, H('toms', 'low', 1, 2, -8), .8), (0, slow(PALM, 4), .7), (0, shatter(1.8, 60), .20), (0, H('gong2', 'small', .9, 4, -9), .5)] + [(rng.exponential(.45), H(['cowbell', 'triangle', 'clash'][i % 3], [None, 'muted', 'short'][i % 3], .7, .3, rng.uniform(-20, -6)), .28 * rng.uniform(.3, 1)) for i in range(34)]; put('shaft', t, lp(lay(5, ps), 5200), .95)

# ================================================================ IV · office
put('amb', 48.0, fade(lp(noise(5), 150) * 1.3, 1.5, .6), .020)
put('dry', 48.0, rustle(.32, 800, 4200, 20, 21), .06); put('dry', 48.4, breath_out(.4), .055)
for i in range(5): put('dry', 48.72 + i * .25, step('carpet', .6, rng.uniform(-1, 1)), .30, -.1 + .05 * i)
put('dry', 50.10, rustle(.3, 900, 4600, 22, 22), .055); put('dry', 50.46, H('woodblock', 'c', .4, .06, -8), .16); put('dry', 50.68, H('cajon', 'tone', .4, .1, -1), .14)
for q in (HIT['tok1'], HIT['tok2']): put('dry', q, lay(.3, [(0, H('woodblock', 'c', .8, .10, -6), .9), (0, H('log_drum', 'hi', .7, .14, 6), .6), (0, H('cajon', 'tone', .6, .08, 3), .3)]), .62, .05)
put('dry', 51.52, rustle(.22, 900, 5000, 26, 23), .07)
t = HIT['scratch']; put('huge', t, env(slow(scratch(.21), 5), [(0, 0), (.08, .7), (.9, 1), (1.02, .5), (1.06, 0)]), .90, .1); put('huge', t, env(slow(scratch(.12), 9), [(0, 0), (.1, .8), (1.0, 1), (1.08, 0)]), .55, .1); put('huge', t + .05, env(slow(H('shaker', 'roll', .8, .5), 4), [(0, 0), (.2, 1), (.92, 1), (1.0, 0)]), .25, -.2)
t = HIT['flare']; put('huge', t, env(slow(flare(1.0), 7), [(0, 1), (1.4, .7), (4, .28), (7, 0)]), .92); put('huge', t, H('gran_cassa', 'hit', .8, 2.5), .45); d = HIT['lose'] - t; put('huge', t + .5, fade(slow(fire(d / 5 + .2, 24), 5)[:int(d * SR)], 1.0, .10), .20); put('amb', t, env(hum(d, 50, (1, .9, .5, .4, .2, .15)), [(0, 0), (.4, 1), (4, .6), (d - .08, .8), (d, 0)]), .055)
put('dry', 53.72, rustle(.3, 600, 3600, 20, 25), .15); put('dry', 53.95, H('cajon', 'bass', .8, .3, -2), .36); put('dry', 54.2, breath_in(.28), .10)
put('huge', 56.3, slow(breath_in(.42), 7), .20, -.2); put('huge', 60.0, slow(breath_out(.40), 7), .24, .15); put('dry', 58.0, breath_out(.6), .035)
put('huge', HIT['eye'] - .35, env(slow(rustle(.25, 1200, 5200, 40, 27), 7), [(0, 0), (.6, 1), (1.7, 0)]), .28); put('huge', 62.60, slow(lp(H('claps', 'solo', .5, .12), 1800), 6), .60); put('huge', 62.62, slow(felt(), 5), .45)
t = HIT['lose']; put('huge', t - .05, env(sweep(1.4, [(0, 2100), (1.35, 240)], .8), [(0, 0), (.1, 1), (1.35, 0)]), .50); put('dry', t + .15, breath_out(.35), .07)
t = 66.25; d = HIT['impact'] - t; put('huge', t, env(slow(fire(d / 3, 28, .6), 3)[:int(d * SR)] + 1.6 * sweep(d, [(0, 1600), (d, 210)], .9)[:len(slow(fire(d / 3, 28, .6), 3)[:int(d * SR)])], [(0, 0), (.5, .4), (d, 1)]), .40, .2)

# ================================================================ V · fire
t = HIT['impact']; put('huge', t, X.ignite(1).astype(np.float32), .72); put('huge', t, slow(flare(.8), 4), .55); put('street', t + .02, shatter(1.8, 60), .24, -.3); put('huge', t, X.thump(1, 36).astype(np.float32), .6)
d = HIT['hush'] - t; F = fire(d, 31); put('street', t + .1, env(F, [(0, .3), (3, .55), (8, .8), (11, 1), (14, .85), (d, .7)]), .20, -.15); put('street', t + .1, env(fire(d, 33, 1.8), [(0, .3), (3, .6), (11, 1), (d, .9)]), .20, .2)
for i in range(12): q = B('fire', 1) + i * SEC['fire']['beat'] / 2; x = lp(noise(.5), 700 + 60 * i) * np.exp(-T(.5) / .11) * np.minimum(1, T(.5) / .02); put('street', q, x.astype(np.float32), .30, .55 * (-1) ** i); i % 3 == 1 and put('street', q + .03, shatter(.7, 16), .12, .6 * (-1) ** i)
put('dry', 70.56, breath_in(.3), .11)
n_ = 25
for i in range(n_): q = HIT['stairs'] + i * .196; a = i / n_ * 7; put('shaft', q, step('iron', .62 + .012 * i, rng.uniform(-1.5, 1.5) + i * .05), .42, .65 * np.sin(a)); i % 2 == 0 and put('dry', q + .05, (breath_out if i % 4 else breath_in)(.17), .075, .3 * np.sin(a))
put('amb', 75.0, fade(wind(6.95, 300, 36, .7, .5), 1.2, .02), .085, .3); put('amb', 75.2, fade(wind(6.75, 420, 37, .8, .5), 1.4, .02), .075, -.3)
for i in range(6): put('hall', 76.0 + i * .2083, step('stone', .85, rng.uniform(-1, 1)), .44)
t = HIT['window']; put('street', t, shatter(2.0, 90), .62); put('dry', t, shatter(1.2, 40), .22, .2); put('dry', t, H('toms', 'low', .9, .7, -3), .45); put('dry', t + .10, rustle(.4, 600, 4200, 24, 38), .16)
put('dry', 78.36, env(sweep(.5, [(0, 2100), (.5, 900)], .7), [(0, 0), (.05, 1), (.42, .6), (.5, 0)]), .38); put('dry', 78.50, breath_in(.28), .13)
for q in np.sort(rng.uniform(78.5, 80.2, 16)): put('street', q, H('woodblock', 'b', .3, .05, rng.uniform(-6, 8)), .06, rng.uniform(-.6, .6))

# ================================================================ VI · ledge: somebody breathes in
put('dry', 80.22, rustle(.45, 700, 4200, 22, 39), .11); put('dry', 80.6, breath_out(.4), .07)
for q in (HIT['reach'], HIT['reach'] + .13, HIT['reach'] + .30): put('dry', q, env(hp(noise(.07), 2600), [(0, 0), (.01, 1), (.07, 0)]), .055)
t, d = HIT['inhale'], HIT['hush'] - HIT['inhale']; put('huge', t, env(slow(breath_in(.40), 4)[:int(d * SR)], [(0, 0), (.3, .4), (d * .8, 1), (d - .01, 1.2), (d, 0)]), .85); put('dry', t, env(sweep(d, [(0, 260), (d, 1500)], .9), [(0, 0), (.5, .3), (d - .01, 1), (d, 0)]), .55); put('dry', t + .2, env(rustle(d - .2, 700, 5200, 18, 40), [(0, 0), (.9, 1), (d - .21, 1), (d - .2, 0)]), .13)
t = HIT['gale']; G = slow(breath_out(.70), 7); put('huge', t, env(G, [(0, 1.1), (1.5, 1), (3.4, .65), (4.4, .25), (4.9, 0)]), 1.0); put('street', t, env(wind(4.6, 700, 41, 2.4, .9), [(0, 1), (1.7, .9), (3.5, .5), (4.5, 0)]), .50, -.4); put('street', t, env(wind(4.6, 560, 42, 2.8, .9), [(0, 1), (1.7, .9), (3.5, .5), (4.5, 0)]), .50, .4); put('huge', t, X.thump(1, 38).astype(np.float32), .55); put('street', t + .08, shatter(1.4, 40), .16, .5)
fl = noise(1.0) * (.5 + .5 * np.sin(2 * np.pi * np.cumsum(np.interp(T(1.0), [0, 1], [13, 24])) / SR)) ** 3; put('dry', 84.42, env(bp(fl.astype(np.float32), 500, 2600, 1), [(0, 0), (.2, 1), (1, 0)]), .30, .3)
def flap(d, r0, r1, seed): t = T(d); k = (.5 + .5 * np.sin(2 * np.pi * np.cumsum(np.interp(t, [0, d], [r0, r1])) / SR)) ** 4; return norm((bp(noise(d), 160, 1900, 1) * k * wander(d, 8, .4, 1, seed)).astype(np.float32))
put('dry', 84.3, env(flap(1.8, 9, 12, 43), [(0, 0), (.1, 1), (1.7, .6), (1.8, 0)]), .30); put('dry', 85.0, breath_in(.3), .10)
put('dry', 86.2, env(sweep(2.4, [(0, 500), (1.7, 1150), (2.4, 380)], .9), [(0, .5), (1.4, 1), (1.9, .7), (2.4, .12)]), .52); put('dry', 86.2, env(flap(1.9, 11, 15, 44), [(0, .5), (.35, .8), (.42, .2), (1.8, .5), (1.9, 0)]), .30); put('dry', 86.58, lay(.8, [(0, lp(noise(.4), 420) * np.exp(-T(.4) / .07), 1), (0, H('gran_cassa', 'hit', .5, .8, 5), .6)]), .48)
t = HIT['land']; put('huge', t - .05, slow(lay(.4, [(0, lp(H('claps', 'group', .5, .3), 1500), .8), (.0, felt(), .8), (.02, rustle(.2, 700, 3600, 30, 45), .2)]), 5), .80); put('dry', t, H('gran_cassa', 'hit', .5, 1.4), .45); put('huge', 88.95, env(slow(rustle(.12, 500, 2400, 30, 46), 7), [(0, 0), (.3, 1), (.8, 0)]), .36)
for q, x, g in [(89.6, breath_out(.5), .05), (90.1, breath_in(.6), .045)]: put('dry', q, lp(x, 1400), g)

# ================================================================ VII · top floor
put('amb', 90.2, fade(wind(7.9, 240, 47, .3, .15), 1.6, .4), .050, .3); put('amb', 90.2, fade(hum(2.48, 100), .6, .02), .020)
t = HIT['off']; put('huge', t, CHUNK(SWO), .80); put('huge', t + .02, env(slow(tink(), 6), [(0, 0), (.02, 1), (3, .1), (5, 0)]), .06)
put('dry', 93.92, breath_in(.6), .12); put('dry', 94.0, rustle(.55, 700, 3800, 20, 48), .10); put('dry', HIT['hatThere'], felt(), .16); put('dry', 95.68, felt(), .13); put('dry', 95.74, rustle(.3, 900, 4600, 22, 49), .06)
put('huge', 94.95, env(slow(rustle(.24, 1200, 5200, 40, 50), 7), [(0, 0), (.6, 1), (1.6, 0)]), .22, .3); put('huge', 95.95, slow(felt(), 6), .20, .3); put('huge', 97.2, env(slow(rustle(.16, 1200, 5200, 40, 51), 7), [(0, 0), (.4, 1), (1.1, 0)]), .16, .3)
put('dry', 97.0, rustle(.4, 700, 3800, 20, 52), .07); [put('street', 97.2 + i * .47, step('stone', .5, rng.uniform(-1, 1)), .24) for i in range(2)]
put('amb', 97.7, fade(lp(noise(7.4), 210) * 1.2 + bp(noise(7.4), 210, 700, 1) * .10, .5, .05), .022)
for i in range(7): put('small', 97.95 + i * .49, step('wood', .46 - .01 * i, rng.uniform(-1.5, 1.5)), .30, -.2 + .05 * i)
for q in (99.2, 100.7): put('small', q, env(semis(H('gong2', 'scrape', .3, .4), 3), [(0, 0), (.1, 1), (.3, 0)]), .035, .3)
put('small', 100.95, breath_out(.9), .05); put('small', 103.05, rustle(.5, 900, 5200, 18, 53), .055); put('small', 104.42, env(semis(H('sus_cymbal', 'scrape', .3, .25), 9), [(0, 0), (.05, 1), (.14, 0)]), .05)

# ================================================================ VIII · the model: the same sounds, at the size of a man
put('small', HIT['again'], SW, .62); put('amb', HIT['again'], fade(hum(HIT['catch'] - HIT['again'], 100), .02, .03), .010); put('small', HIT['again'] + .02, env(tink(), [(0, .3), (.8, 0)]), .030)
put('small', 107.12, rustle(.45, 1000, 6000, 26, 54), .11); put('small', 107.35, breath_in(.35), .09); put('small', 107.85, breath_out(.30, 1.2), .085)
put('small', 109.1, rustle(.25, 3800, 11000, 40, 55), .020, -.3); put('small', HIT['hat2'], fast(felt(), 2.4), .05, -.3); put('small', 110.24, rustle(.35, 1000, 6000, 26, 56), .10); put('small', 110.58, felt(), .20)
t = HIT['burst2']; put('small', t, plip(), .62, .1); put('small', t + .01, fast(splash(1.4, 160, 300, 1800), 4), .10, .1)
put('small', 112.66, breath_in(.24), .22); put('small', 112.7, rustle(.4, 900, 5600, 26, 57), .16); put('small', 113.5, rustle(.3, 900, 5600, 26, 58), .13); put('small', HIT['table'], PALM, 1.0)
for i in range(7): put('small', 113.0 + i * .209, fast(step('stone', .5), 5), .030, -.3 + .05 * i)
put('small', 114.36, rustle(.5, 1200, 7000, 30, 59), .20, -.2); put('small', 114.80, tap(), .12, -.1)
for i in range(16): q = HIT['crank'] + i * .125; q < HIT['snap2'] - .05 and put('small', q, ratch(i % 4 * .7), .30 + .012 * i, -.12)
t = HIT['snap2']; put('small', t, tink(), .55, -.1); put('small', t + .20, fast(tink(), 1.4), .12, .2); put('small', t + .33, fast(tink(), 1.6), .07, .3); put('small', t + .30, breath_in(.2), .10)
put('small', 117.40, rustle(.3, 1000, 6000, 26, 60), .09); t = HIT['scratch2']; put('small', t - .11, scratch(.17), .46, .15); put('small', t + .03, flare(1.0), .50, .15); put('small', t + .3, fade(fire(121.55 - t - .3, 61, .5), .3, .05), .035, .1)
put('small', 119.3, breath_out(.6), .055); put('small', 120.35, rustle(.5, 1000, 5000, 20, 62), .05); put('small', 121.42, lay(.2, [(0, hp(noise(.09), 4500) * np.exp(-T(.09) / .02), 1)]), .10); put('small', 121.47, breath_in(.22, 1.2), .26); put('small', 121.50, rustle(.25, 900, 6000, 30, 63), .15)
t = HIT['fire2']; put('small', t, lay(1, [(0, flare(.8), .8), (0, H('frame_drum', 'large_muted', .7, .5), .7)]), .52); put('small', t + .1, env(fire(2.05, 64, .55), [(0, .4), (1.3, 1), (1.95, .9), (2.0, 0)]), .085); put('small', 122.0, rustle(.3, 900, 6000, 30, 65), .12)
put('small', 123.02, breath_in(.74), .46); put('small', HIT['blow'], breath_out(.68), .78); put('small', HIT['blow'] + .1, env(noise(.5) * .0 + hp(noise(.5), 3000), [(0, 0), (.05, .4), (.5, 0)]), .05)
put('small', 124.62, breath_in(.20), .16); put('small', HIT['chest'] - .12, felt(), .26); put('small', 124.76, fast(flap(1.6, 8, 11, 66), 3), .035, .4); put('small', 125.4, fast(flap(2.4, 8, 10, 67), 3), .025, .4); put('small', 126.62, breath_out(.45), .10)
put('small', 127.42, rustle(.5, 1000, 6500, 30, 68), .24); put('small', 127.5, env(sweep(.6, [(0, 500), (.3, 1100), (.6, 600)], .8), [(0, 0), (.3, 1), (.6, 0)]), .17)
t = HIT['catch']; put('small', t, lay(.4, [(0, lp(H('claps', 'solo', .4, .2), 900), .8), (0, felt(), .9)]), .34)

# ================================================================ IX · the hat
put('small', 132.08, fast(breath_in(.6), 1.8), .020); put('small', 132.45, breath_out(1.0, .85), .115); put('small', 133.0, breath_in(.8, .9), .030)
put('small', HIT['tiny'], fast(felt(), 1.7), .085); put('small', 135.98, rustle(.42, 1100, 6000, 22, 70), .075); put('small', 136.42, felt(), .13)
put('small', 137.3, rustle(.3, 1100, 6000, 20, 71), .03); put('small', HIT['hatBack'], fast(felt(), 1.6), .075); put('small', 138.82, rustle(.4, 1600, 6500, 18, 72), .035); put('small', 140.1, breath_out(.9, .9), .055)
put('small', 142.0, rustle(.35, 1100, 6000, 20, 73), .05); put('small', HIT['off2'], SWO, .55)
for q, p in [(142.95, 0), (143.62, 2), (144.6, -1), (146.0, 1)]: put('small', q, H('triangle', 'muted', .2, .05, 6 + p), .030, .05)                 # a lamp, cooling
put('amb', 142.4, fade(lp(noise(12.6), 190) * 1.1, 1.0, 1.5), .018); put('amb', 144.2, fade(wind(12, 200, 74, .25, .12), 2.5, 2), .040, .2)

# ================================================================ X · the greeting
t = HIT['giant']; put('huge', t - 1.45, env(slow(rustle(.34, 1200, 5200, 34, 75), 7), [(0, 0), (1.0, .8), (2.2, 0)]), .30); put('huge', t + .7, slow(breath_out(.30, .8), 7), .13)
put('small', 146.95, breath_in(.35), .06)
for q in (148.62, 149.0, 149.42): put('small', q, step('wood', .44, rng.uniform(-1, 1)), .30, .05)
put('small', 148.42, rustle(.5, 900, 5200, 22, 76), .085); put('small', 149.88, rustle(.4, 1000, 5600, 22, 77), .08); put('small', HIT['hat3'] - .12, felt(), .17)
t = HIT['answer']; put('huge', t - .85, env(slow(rustle(.22, 1200, 5200, 34, 78), 6), [(0, 0), (.6, 1), (1.3, 0)]), .30); put('huge', t - .12, slow(felt(), 6), .40)
for i, t in enumerate([154.32, 157.90, 160.29, 161.93]): d = [1.1, .9, .7, .5][i]; put('huge', t - d * .6, env(sweep(d, [(0, 420), (d * .6, 1500), (d, 500)], .9), [(0, 0), (d * .58, 1), (d, 0)]), .30 + .05 * i); put('huge', t, slow(tap(), 5), .10)
put('small', 163.85, breath_in(.3), .05); put('small', 164.75, rustle(.4, 1000, 5600, 22, 79), .06); put('small', HIT['hat4'] - .10, felt(), .15); put('amb', 163.5, fade(lp(noise(7.04), 190) * 1.1, .6, .01), .016)
t = HIT['end']; put('huge', t, CHUNK(SW), .95)

if __name__ == '__main__':
    out = BUS['amb'] + room(BUS['street'], .55, .26, .55, 13, .045) + room(BUS['hall'], .82, .32, .5, 14, .025) + room(BUS['shaft'], .95, .40, .6, 15, .03) + room(BUS['dry'], .10, .06, .5, 16, .004) + room(BUS['small'], .16, .15, .55, 17, .006) + room(BUS['huge'], .92, .27, .65, 18, .05)
    def gate(x, a, b, r=.012): i, j, k = int(a * SR), int(b * SR), int(r * SR); g = np.ones(len(x), np.float32); g[i:j] = 0; g[i - k:i] = np.linspace(1, 0, k); g[j:j + k] = np.linspace(0, 1, k); return x * g[:, None]
    out = gate(out, HIT['hush'], HIT['gale'] - .015)                                      # nothing at all
    write('sfx.wav', out); json.dump(sorted(used), open(os.path.join(OUT, 'sources.json'), 'w')); print('sfx peak', np.abs(out).max())
