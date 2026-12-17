"""FLOOR SEVEN · original score + foley, all synthesized from the same timeline (timeline.json) and picture events (events.json).
Groove (kit, square-ish bass, brass-like stabs) + one colour instrument per floor; silences on the last life and before the loop. → out/mix.wav"""
import json, os, sys
import numpy as np
LIB = os.environ.get('LIB', '/root/lemo-opuscar')
sys.path.insert(0, os.path.join(LIB, 'core', 'audio'))
import sfx
from sfx import SR, t_, env_exp, bp, lp, hp, noise, norm, add, thump, step, click, whoosh, creak, ding, heartbeat, compress, limit

HERE = os.path.dirname(os.path.abspath(__file__))
TL = json.load(open(os.path.join(HERE, 'timeline.json')))
EV = json.load(open(os.path.join(HERE, 'events.json')))['ev']
DUR = TL['dur'] + .5
S = {s['id']: s for s in TL['segs']}
music = np.zeros((int(DUR * SR), 2)); fx = np.zeros_like(music)
rng = np.random.default_rng(3)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)

def env(d, a=.005, r=.05):
    n = int(round(d * SR)); e = np.ones(n); na = max(1, int(a * SR)); nr = max(1, min(n - na, int(r * SR)))
    e[:na] = np.linspace(0, 1, na); e[-nr:] *= np.linspace(1, 0, nr); return e
# —— instruments ——
def kick(v=1):
    d = .32; tt = t_(d); f = 46 + 90 * np.exp(-tt / .03)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env_exp(d, .09) * v + hp(noise(d), 3000) * env_exp(d, .003) * .25 * v
def snare(v=1):
    d = .22; tt = t_(d)
    return (bp(noise(d), 1200, 7000) * env_exp(d, .05) * .8 + np.sin(2 * np.pi * 190 * tt) * env_exp(d, .03) * .5) * v
def hat(v=1, d=.045): return hp(noise(d), 7000) * env_exp(d, .012) * v
def bass(m, d, v=1):
    tt = t_(d); f = hz(m); x = sum(np.sin(2 * np.pi * f * k * tt + k) / k ** 1.3 for k in range(1, 7))
    return lp(x, 900) * env(d, .004, .04) * v
def stab(ms, d=.3, v=1):
    tt = t_(d); x = np.zeros(len(tt))
    for m in ms:
        for det in (-.12, .1):
            f = hz(m + det); x += 2 * ((tt * f) % 1) - 1
    cut = 600 + 3500 * np.exp(-tt / .08)
    y = np.zeros_like(x); blk = 480
    for i in range(0, len(x), blk): y[i:i + blk] = lp(x[max(0, i - 2000):i + blk], float(cut[min(i, len(cut) - 1)]))[-len(x[i:i + blk]):]
    return y / len(ms) * env(d, .006, .12) * v
def flute(m, d, v=1):
    tt = t_(d); f = hz(m) * (1 + .006 * np.sin(2 * np.pi * 5.5 * tt))
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) + bp(noise(d), hz(m) * .8, hz(m) * 2.5) * .25) * env(d, .05, .15) * v
def toypiano(m, d=.4, v=1):
    tt = t_(d); f = hz(m)
    return (np.sin(2 * np.pi * f * tt) + .5 * np.sin(2 * np.pi * f * 3.9 * tt) * env_exp(d, .05)) * env_exp(d, .12) * v
def beep(m, d=.09, v=1):
    tt = t_(d); return np.sign(np.sin(2 * np.pi * hz(m) * tt)) * env(d, .002, .01) * .5 * v
def vibes(m, d=.7, v=1):
    tt = t_(d); f = hz(m)
    return (np.sin(2 * np.pi * f * tt) + .25 * np.sin(2 * np.pi * f * 4 * tt) * env_exp(d, .1)) * env_exp(d, .35) * (1 + .3 * np.sin(2 * np.pi * 6 * tt)) * v
def typewriter(v=1): d = .05; return (hp(noise(d), 2500) * env_exp(d, .004) + np.sin(2 * np.pi * 1700 * t_(d)) * env_exp(d, .01) * .4) * v
def clave(m=84, v=1): d = .12; tt = t_(d); return np.sin(2 * np.pi * hz(m) * tt) * env_exp(d, .025) * v
def musicbox(m, d=1.4, v=1):
    tt = t_(d); f = hz(m)
    return (np.sin(2 * np.pi * f * tt) + .35 * np.sin(2 * np.pi * f * 2 * tt) * env_exp(d, .2) + .15 * np.sin(2 * np.pi * f * 5.4 * tt) * env_exp(d, .05)) * env_exp(d, .45) * v
def drone(m, d, v=1):
    tt = t_(d); x = sum((2 * ((tt * hz(m) * (1 + k * .002)) % 1) - 1) for k in range(3))
    return lp(x, 380) / 3 * env(d, .8, 1.0) * v
MOTIF = [0, 3, 5, 7, 10, 7, 5, 3]
BASSL = [0, 0, 12, 0, 10, 0, 7, 3]
ROOT = {112: 45, 126: 47, 140: 49}
COLOR = {'ink': lambda m, d: flute(m + 12, d * 1.8, .35), 'crayon': lambda m, d: toypiano(m + 24, .4, .3), 'term': lambda m, d: beep(m + 24, .08, .22),
         'riso': lambda m, d: vibes(m + 24, .7, .3), 'blue': lambda m, d: typewriter(.35), 'swiss': lambda m, d: clave(84 + (m % 5), .35)}

def groove(t0, t1, bpm, root, kit=1.0, bassv=.42, hats=True, color=None, mute=()):
    b = 60 / bpm; n = int(round((t1 - t0) / (b / 2)))
    for i in range(n):
        t = t0 + i * b / 2
        if any(a <= t < z for a, z in mute): continue
        beat8 = i % 8
        if beat8 in (0, 4) or (beat8 == 7 and bpm >= 126): add(music, kick(kit), t, .75)
        if beat8 in (2, 6): add(music, snare(kit), t, .55)
        if hats: add(music, hat(.5 if i % 2 else .8), t, .36, .3)
        if i % 2 == 1 and rng.random() < .3: add(music, snare(.25), t + b / 4, .2)   # ghost
        add(music, bass(root + BASSL[beat8], b / 2 * .85), t, bassv)
        if color: add(music, COLOR[color](root + MOTIF[beat8], b / 2), t, 1.5, -.25)

def chord(root): return [root + 12, root + 15, root + 19]
segs = TL['segs']
for s in segs:
    k, t0, t1 = s['kind'], s['t0'], s['t1']
    bpm = s['bpm'] if not isinstance(s['bpm'], list) else s['bpm'][0]
    root = ROOT.get(bpm, 45)
    if k == 'open':
        add(music, drone(33, t1 - t0 + .3, .5), t0, .5)
        bt = s['beatT']; [add(music, stab([57 + 12 * 0 + d for d in (0, 3, 7)], .25, .4), bt[3] + j * s['beat'] / 2, .3 + j * .08) for j in range(4)]
    elif k == 'game':
        live_end = s['beatT'][s['replay'][0]] if s.get('replay') else t1
        add(music, stab(chord(root), .35), t0, .7)
        groove(t0, live_end, bpm, root, color=s['medium'])
        if s.get('replay'):   # replay: half-time, record-scratch then a slow beep line
            add(music, whoosh(.25, .6), live_end, .5)
            groove(live_end + .12, t1, bpm / 2, root, kit=.6, hats=False, color='term')
    elif k == 'home':
        mute = [(t0, t0 + .45)] if s.get('crack') is not None else []
        if s.get('dark'): continue                                     # last life: the groove stops dead
        groove(t0, t1, bpm, root, kit=.8, bassv=.45, hats=not s.get('mirror'), mute=mute)
        if s.get('mirror'): add(music, drone(root - 12, t1 - t0, .6), t0, .5)
    elif k == 'speed':
        n = 8; d = (t1 - t0) / n
        for j in range(n): add(music, stab([root + 12 + j, root + 15 + j, root + 19 + j], d * .9, .6), t0 + j * d, .45 + j * .04)
        groove(t0, t1, bpm, root, kit=.9, bassv=.4)
    elif k == 'boss':
        b = s['beat']; T = lambda x: t0 + x * b
        add(music, drone(root - 12, 3.5 * b, .6), t0, .6)                   # tiles, then a 1/2-beat hole
        add(music, stab(chord(root), .45, 1), T(4), 1.0)
        groove(T(4), T(6), 140, root, color='term')
        for c, j in zip(['ink', 'crayon', 'riso', 'swiss'], range(4)): add(music, COLOR[c](root + MOTIF[j * 2], b / 2), T(4) + j * b / 2, .8)
        add(music, stab([root + 11, root + 14, root + 17], .5, .8), T(6), .8)   # denied: dissonant stab, then nothing but the heart
        add(music, musicbox(root + 24 + 7, 2.0, .7), T(10), .6)
        add(music, stab(chord(root + 3), .6, .9), T(12.5), .8)
        add(music, drone(root, T(16) - T(13.5) + .4, 1), T(13.5), .9); add(music, stab(chord(root) + [root + 24], 1.6, .8), T(13.5), .6)
    elif k == 'reveal':
        b = s['beat']; d = t1 - t0
        add(music, drone(33, d - .6, .8), t0, .55)
        mel = [0, 3, 7, 5, None, 3, 0, None, 7, 10, 7, 5, 3, None, 0, None]
        for j, m in enumerate(mel):
            if m is not None and t0 + j * b < t1 - 1.0: add(music, musicbox(69 + m, 1.6, .5), t0 + j * b, .5, .2)
    elif k == 'loop':
        add(music, stab(chord(45) + [69], .6, 1.0), t0, 1.25)               # loudest hit, after the longest silence
        groove(s['beatT'][1], t1, 112, 45, color='ink')
    elif k == 'end':
        groove(t0, t0 + 1.6, 112, 45, kit=.8)
        add(music, drone(33, t1 - t0 - 1.6, .7), t0 + 1.9, .5)
        add(music, musicbox(57, 2.5, .6), t0 + 2.0, .5); add(music, musicbox(64, 2.5, .5), t0 + 2.0, .4)

# —— foley from picture events ——
def glass(v=1):
    d = .6; out = hp(noise(d), 3000) * env_exp(d, .02)
    for k in range(10): s0 = int(rng.random() * .4 * SR); tt = t_(.08); out[s0:s0 + len(tt)] += np.sin(2 * np.pi * (3000 + rng.random() * 4000) * tt) * env_exp(.08, .015) * .5
    return norm(out) * v
def ring(d, far=False):
    tt = t_(d); x = (np.sin(2 * np.pi * 1180 * tt) + np.sin(2 * np.pi * 1420 * tt)) * (np.sin(2 * np.pi * 22 * tt) > 0) * ((tt % 1.0) < .55)
    x = x * .4; return bp(x, 900, 3000) * (.35 if far else 1)
def dialtone(d): tt = t_(d); return (np.sin(2 * np.pi * 350 * tt) + np.sin(2 * np.pi * 440 * tt)) * .25 * env(d, .01, .05)
def buzz(d=.35): tt = t_(d); return np.sign(np.sin(2 * np.pi * 110 * tt)) * .4 * env(d, .005, .05)
def chime(): return toypiano(84, .6, 1) + toypiano(91, .6, .8)
def scratch(d): tt = t_(d); return bp(noise(d), 1500, 5000) * (.4 + .6 * (np.sin(2 * np.pi * 7 * tt) > 0)) * env(d, .02, .05)
def cloth(): d = .3; return lp(noise(d), 1800) * np.sin(np.pi * t_(d) / d) * .6
def drip(): d = .12; tt = t_(d); return np.sin(2 * np.pi * (900 - 2500 * tt) * tt) * env_exp(d, .03)
def hum(d): tt = t_(d); return (np.sin(2 * np.pi * 120 * tt) + .4 * np.sin(2 * np.pi * 240 * tt)) * env(d, .2, .3) * .35
def crt_off(): d = .5; tt = t_(d); return (np.sin(2 * np.pi * (15000 - 14000 * tt / d) * tt) * .2 + lp(noise(d), 500) * env_exp(d, .04)) * env_exp(d, .2)
for e in EV:
    t, ty = e['t'], e['type']
    if ty == 'cmd_slam' and not e.get('loop'): add(fx, whoosh(.18, .5), t - .1, .4)
    elif ty in ('tv_in',): add(fx, whoosh(.3, .5), t, .35)
    elif ty == 'tv_out': add(fx, whoosh(.3, .4), t, .3); add(fx, thump(.8, 90), t + .25, .5) if 'ok' in e else None
    elif ty == 'button': add(fx, click(.7, 1), t, .6, .3)
    elif ty == 'button_big': add(fx, click(.5, 1), t, .9, .2); add(fx, thump(1, 60), t, .8)
    elif ty == 'bulb': add(fx, click(1.4, .7), t, .5, -.6); add(fx, hum(.6), t, .3, -.6)
    elif ty == 'crack': add(fx, glass(1), t, .8, -.6)
    elif ty == 'whoosh': add(fx, whoosh(.45, .8), t, .5)
    elif ty == 'whoosh_soft': add(fx, whoosh(.6, .5), t, .3)
    elif ty == 'sting': add(fx, stab([57, 58, 64], .8, .7), t, .5)
    elif ty == 'sting_low': add(fx, stab([45, 46, 52], 1.4, .8), t, .6)
    elif ty == 'reels_spin': add(fx, (bp(noise(e['dur']), 300, 2000) * .4 * np.abs(np.sin(2 * np.pi * 18 * t_(e['dur'])))), t, .5)
    elif ty == 'reel_stop': add(fx, thump(1, 80), t, .6); add(fx, click(.8), t, .5)
    elif ty == 'lights_off': add(fx, thump(1, 50), t, .9); add(fx, click(.4, 1), t, .7)
    elif ty == 'heartbeat': add(fx, heartbeat(1), t, .9)
    elif ty == 'tiptoe': add(fx, step(.5), t, .25, -.2 + (e['k'] % 2) * .4)
    elif ty == 'glass': add(fx, glass(.8), t, .7, .1)
    elif ty == 'drip': add(fx, drip(), t, .4)
    elif ty == 'cloth': add(fx, cloth(), t, .5)
    elif ty == 'door_shut': add(fx, thump(1, 70), t, .7)
    elif ty == 'step': add(fx, step(.8), t, .4, .2)
    elif ty == 'dig': add(fx, lp(noise(e['dur']), 900) * (np.sin(2 * np.pi * 10 * t_(e['dur'])) > 0) * .6, t, .6)
    elif ty == 'card_snap': add(fx, click(1.2, 1), t, .7)
    elif ty == 'twinkle': add(fx, toypiano(96, .5, 1), t, .3); add(fx, toypiano(100, .5, 1), t + .08, .25)
    elif ty == 'ring': add(fx, ring(e['dur'], e.get('far')), t, .55, .5)
    elif ty == 'blip': add(fx, beep(96 + e['k'] % 3, .03, .6), t, .15)
    elif ty == 'dive': add(fx, whoosh(.3, 1), t, .5)
    elif ty == 'hangup': add(fx, thump(1, 140), t, .8, .3); add(fx, click(.5, 1), t, .6, .3)
    elif ty == 'thud': add(fx, thump(1, 60), t, .9)
    elif ty == 'dialtone': add(fx, dialtone(e['dur']), t, .45)
    elif ty == 'replay_in': add(fx, whoosh(.25, .8)[::-1].copy(), t, .5)
    elif ty == 'beam_hum': add(fx, hum(e['dur']) + bp(noise(e['dur']), 2000, 6000) * .05, t, .5)
    elif ty == 'scrape': add(fx, creak(1), t, .6)
    elif ty == 'breath': add(fx, lp(noise(.6), 1200) * np.sin(np.pi * t_(.6) / .6) * .5, t, .5)
    elif ty == 'creak': add(fx, creak(.7), t, .5)
    elif ty == 'slip': add(fx, whoosh(.4, 1), t, .7); add(fx, scratch(.3), t, .4)
    elif ty == 'clatter': [add(fx, click(1.6 - k * .15, .8 - k * .2), t + k * .12, .5) for k in range(4)]
    elif ty == 'grip': add(fx, thump(.7, 160), t, .5)
    elif ty == 'slam': add(fx, thump(1, 55), t, .95 if e.get('big') else .75, -.3 + .15 * e['k'] % 1); add(fx, hp(noise(.08), 1500) * env_exp(.08, .01), t, .3)
    elif ty == 'slide': add(fx, scratch(.4), t, .5)
    elif ty == 'tile_flip': add(fx, click(1.1 if e.get('soft') else .9, .6), t, .4 if e.get('soft') else .6)
    elif ty == 'pat': [add(fx, cloth(), t + k * .2, .4) for k in range(3)]
    elif ty == 'rattle': [add(fx, click(.5, .8), t + k * .06, .5) for k in range(6)]
    elif ty == 'denied': add(fx, buzz(.4), t, .6, .4)
    elif ty == 'card_slide': add(fx, scratch(.7) * .6, t, .5)
    elif ty == 'granted': add(fx, chime(), t, .5, .4)
    elif ty == 'door_open': add(fx, lp(noise(1.2), 2500) * env(1.2, .3, .6), t, .6); add(fx, thump(.6, 70), t, .5)
    elif ty == 'chair': add(fx, creak(1), t, .6, .3)
    elif ty == 'scratch': add(fx, scratch(e['dur']), t, .5)
    elif ty == 'pickup': add(fx, click(.6, 1), t, .6, -.3)
    elif ty == 'dial': add(fx, np.concatenate([click(1.1, .6)[:int(.03 * SR)]] * 1), t, .5, -.3); [add(fx, click(1.3, .4), t + .04 * j, .3, -.3) for j in range(4)]
    elif ty == 'cam_switch': add(fx, hp(noise(.12), 2000) * env_exp(.12, .03), t, .4)
    elif ty == 'tick': add(fx, click(1.5, .5), t, .3)
    elif ty == 'crt_off': add(fx, crt_off(), t, .8)
    elif ty == 'title': add(fx, thump(.8, 45), t, .7)
# ambience: room hum under the home stage, wind under floor 1
amb = np.zeros_like(music)
for s in segs:
    if s['kind'] in ('home', 'reveal', 'end', 'open'): add(amb, hum(s['t1'] - s['t0']) * .3 + lp(noise(s['t1'] - s['t0']), 300) * .03, s['t0'], .5)
    if s['id'] == 'G1': add(amb, bp(noise(s['t1'] - s['t0']), 200, 1200) * .08, s['t0'], 1)
# true silence before the loop slam: carve the last 0.45 s of the reveal
s0, s1 = int((S['LOOP']['t0'] - .45) * SR), int(S['LOOP']['t0'] * SR)
for buf in (music, amb): buf[s0:s1] *= 0
mix = music * .62 + fx * .85 + amb
mix = np.stack([compress(mix[:, c], .35, 3) for c in (0, 1)], 1)
mix = np.stack([limit(mix[:, c], .95) for c in (0, 1)], 1)
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
import soundfile as sf
sf.write(os.path.join(HERE, 'out', 'mix.wav'), (norm(mix, .9)).astype(np.float32), SR)
print('mix.wav', round(len(mix) / SR, 2), 's')
