"""Mix: voices (edge-tts) + foley from events.json + room tone + score -> out/mix.wav
The director's voice is band-limited like a small Bluetooth speaker, from the first line: the clue is in the sound.
Run from the library root: .venv/bin/python <project>/mix.py"""
import sys, os, json, numpy as np, soundfile as sf
sys.path.insert(0, '.')
from core.audio.sfx import SR, t_, env_exp, bp, lp, hp, noise, norm, brown, click, clack, whoosh, creak, thump, ding, pop, add, compress, limit
P = os.path.dirname(os.path.abspath(__file__))
E = json.load(open(os.path.join(P, 'events.json'))); DUR = E['dur']; N = int(DUR * SR)
music = np.zeros((N, 2)); fol = np.zeros((N, 2)); amb = np.zeros((N, 2)); vox = np.zeros((N, 2))
def sine(f, d): return np.sin(2 * np.pi * f * t_(d))
def load(id):
    x, sr = sf.read(os.path.join(P, 'voices', id + '.wav'))
    if x.ndim > 1: x = x.mean(1)
    if sr != SR: import soxr; x = soxr.resample(x, sr, SR)
    return x
def speaker(x):  # small speaker: band-limited, a little boxy
    y = bp(x, 260, 5200, 3); y = y + .25 * bp(x, 900, 1400); return norm(np.tanh(y * 2.2), .9)
# ---- foley by material
def swallow(): d = .35; return norm(lp(noise(d), 500) * env_exp(d, .05) + sine(120, d) * env_exp(d, .04) * .5)
def scrape(): d = .9; x = bp(noise(d), 300, 1800) * (1 + .6 * np.sin(2 * np.pi * 23 * t_(d))); return norm(x * np.sin(np.pi * t_(d) / d) ** .7)
def rip(): d = .4; return norm(hp(noise(d), 1500) * (np.abs(np.sin(2 * np.pi * 40 * t_(d)))) * env_exp(d, .15))
def squeak(): d = .22; return norm(sine(1900 + 600 * t_(d) / d, d) * np.sin(np.pi * t_(d) / d) * .4 + bp(noise(d), 2000, 6000) * .3 * np.sin(np.pi * t_(d) / d))
def tick(): return norm(click(2.2, 1)[:int(.05 * SR)])
def sniff(): d = .45; return norm(bp(noise(d), 1500, 5000) * np.sin(np.pi * t_(d) / d) ** 2)
def clasp(): return norm(np.concatenate([clack(2.0, 1)[:int(.08 * SR)], np.zeros(int(.06 * SR)), clack(2.6, .7)[:int(.06 * SR)]]))
def pat(): d = .1; return norm(lp(noise(d), 1200) * env_exp(d, .015))
def buzz(): d = .9; x = sine(160, d) * (np.sign(np.sin(2 * np.pi * 160 * t_(d))) * .5 + .5) ; return norm(lp(x * (t_(d) % .45 < .32), 900) * .6 + bp(noise(d), 100, 400) * .2)
def tap(): return norm(click(1.4, .8)[:int(.06 * SR)])
def chair(): return norm(creak(1) * .6)
def cloth(): d = .7; return norm(bp(noise(d), 600, 4000) * np.sin(np.pi * t_(d) / d) ** 1.5)
def zip_(): d = .6; return norm(bp(noise(d), 2000, 7000) * (np.abs(np.sin(2 * np.pi * 60 * t_(d)))) * np.sin(np.pi * t_(d) / d))
def clap(): return norm(clack(.9, 1)[:int(.25 * SR)])
def stamp(): d = .3; return norm(lp(noise(d), 600) * env_exp(d, .03) + sine(90, d) * env_exp(d, .06))
def key(): return norm(click(1.7, 1)[:int(.05 * SR)] * .8)
def spk(): d = .05; return norm(hp(noise(d), 3000) * env_exp(d, .006)) * .25
def sob(): d = 1.2; return norm(bp(noise(d), 300, 2500) * (np.abs(np.sin(2 * np.pi * 2.6 * t_(d))) ** 2) * env_exp(d, .6))
def hangup(): d = .25; return norm(sine(480, d) * .5 + sine(620, d) * .5) * .4
def door():
    a = thump(.8, 60); b = creak(.6) * .3; n = min(len(a), len(b)); return norm(a[:n] + b[:n])
def transform(): return norm(whoosh(.5, 1))
FX = dict(swallow=(swallow, .5), scrape=(scrape, .5), rip=(rip, .45), squeak=(squeak, .25), tick=(tick, .35), sniff=(sniff, .3), clasp=(clasp, .4),
          pat=(pat, .35), buzz=(buzz, .45), tap=(tap, .35), chair=(chair, .4), cloth=(cloth, .3), zip=(zip_, .3), clap=(clap, .55), stamp=(stamp, .5),
          key=(key, .35), spk=(spk, 1.0), sob=(sob, .25), hangup=(hangup, .3), door=(door, .35), transform=(transform, .35), wipe=(transform, .3))
for e in E['ev']:
    ty = e['type']
    if ty == 'voice':
        x = load(e['id'])
        if e.get('cut'): x = x[:int(e['cut'] * SR)]; x[-int(.05 * SR):] *= np.linspace(1, 0, int(.05 * SR))
        if e['id'].startswith('d_'): x = speaker(x) * .85
        add(vox, x, e['t'], 1.0, 0)
    elif ty in FX: f, g = FX[ty]; add(fol, f(), e['t'], g, 0.1)
# ambience: room tone everywhere but the silences; a laptop fan after the reveal; HVAC in the office
room = lp(brown(DUR), 300)[:N]; room = norm(room, 1) * .03
mask = np.ones(N)
def cut(a, b, k=0.0): i, j = int(a * SR), int(b * SR); mask[i:j] = k
cut(17.4, 18.0); cut(10.2, 13.4, .3); cut(178.2, 188.5, .35); cut(417.6, DUR)
amb[:, 0] += room * mask; amb[:, 1] += room * mask
fan = norm(bp(noise(DUR), 150, 900)[:N], 1) * .008; i0 = int(314 * SR); amb[i0:int(417.6 * SR), 0] += fan[i0:int(417.6 * SR)]; amb[i0:int(417.6 * SR), 1] += fan[i0:int(417.6 * SR)]
hum = norm(bp(noise(8), 60, 200), 1) * .04; add(amb, hum * np.sin(np.pi * t_(8) / 8), 25, 1, 0)
# music: score, ducked under voices
sc, sr = sf.read(os.path.join(P, 'music', 'score.wav')); music[:min(N, len(sc))] = sc[:N]
env = np.abs(vox).mean(1); env = np.convolve(env, np.ones(int(.25 * SR)) / int(.25 * SR), 'same')
duck = 1 - .6 * np.clip(env / .02, 0, 1)
music *= duck[:, None]
v = compress(vox[:, 0] * 1.0, .2, 3); vox = np.stack([v, v], 1)
out = vox + fol * .9 + amb + music * .55
out = limit(out, .95)
os.makedirs(os.path.join(P, 'out'), exist_ok=True)
sf.write(os.path.join(P, 'out', 'mix.wav'), out.astype(np.float32), SR, subtype='FLOAT'); print('mix.wav', DUR)
