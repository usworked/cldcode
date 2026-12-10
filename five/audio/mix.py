"""FIVE · voice placement, the mix and the master. Reads stems/_*_raw.wav and audio/voice/*.wav, writes:
  stems/vocal.wav, stems/music.wav, stems/ambience.wav, stems/sfx.wav   four separate, time-aligned, full-length tracks, post-fader
                                                                        and post master gain (they sum to the master before its limiter)
  stems/mix.wav            the master: -14 LUFS integrated, true peak <= -1 dBTP
  five.srt                 the narration as sidecar subtitles (nothing is burned into the picture)
  audio/voice_place.json   where every narration fragment sits
"""
import json, os, re, sys, subprocess
import numpy as np
import soundfile as sf
from scipy.signal import resample_poly
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from dsp import *

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
EVD = json.load(open(os.path.join(ROOT, 'events.json'))); DUR = EVD['dur']; N = n_(DUR)
rd = lambda n: sf.read(os.path.join(ROOT, 'stems', n + '.wav'), dtype='float32')[0].T.astype(np.float64)[:, :N]
music, sfx, amb = rd('_music_raw'), rd('_sfx_raw'), rd('_ambience_raw')

# ---------------------------------------------------------------- narration: one fragment per wav, '...' becomes a held pause
src = open(os.path.join(ROOT, 'src', 'timeline.js')).read()
NARR = [dict(id=m.group(1), t=float(m.group(2)), gap=float(m.group(3) or 0.42), text=m.group(4).replace("\\'", "'"))
        for m in re.finditer(r"\{ id: '(L\d+)', t: ([\d.]+)(?:, gap: ([\d.]+))?, text: [\"']((?:[^\"\\]|\\.)*?)[\"'] \}", src)]
assert len(NARR) == 19, len(NARR)
GAP = 0.42
V = np.zeros((2, N)); place = []; prev_end = 0
for L in NARR:
    parts = [p.strip() for p in L['text'].split('...') if p.strip()]
    ids = [L['id'] + ('abc'[i] if len(parts) > 1 else '') for i in range(len(parts))]
    t = max(L['t'], prev_end + 0.1)
    if t > L['t'] + 0.01: print(f"  {L['id']} pushed {t - L['t']:.2f}s later to avoid overlap")
    t0 = t
    for pid in ids:
        x, sr = sf.read(os.path.join(HERE, 'voice', pid + '.wav'), dtype='float32')
        x = resample_poly(x.astype(np.float64), SR, sr)
        x = hp(x, 85, 2)
        add(V, x, t, 1.0, 0.0)
        place.append({'id': pid, 't0': round(t, 3), 't1': round(t + len(x) / SR, 3)})
        t += len(x) / SR + L['gap']
    prev_end = t - L['gap']
    L['t0'], L['t1'] = t0, prev_end
json.dump(place, open(os.path.join(HERE, 'voice_place.json'), 'w'), indent=1)
# voice chain: compressor, a little presence, a small room
V = compress(V, thr_db=-22, ratio=3.0, att=0.003, rel=0.15)
V = V + 0.4 * np.array([bp(c, 2000, 6000, 2) for c in V])
V = reverb(V, dur=0.9, wet=0.12, tone=5000, seed=21)
V = V / (np.abs(V).max() + 1e-9) * 0.7

# ---------------------------------------------------------------- balance and ducking
env = follow(V, rel=0.35); env = env / (env.max() + 1e-9)
speech = env > 0.05
duck_m = 1 - (1 - db(-12)) * np.clip(env * 4, 0, 1)
duck_a = 1 - (1 - db(-7)) * np.clip(env * 4, 0, 1)
sfx_env = follow(sfx, rel=0.2); sfx_env = sfx_env / (sfx_env.max() + 1e-9)
duck_m *= 1 - (1 - db(-4)) * np.clip((sfx_env - 0.35) * 3, 0, 1)      # key foley sits above the music
def rms(x, m): return np.sqrt(np.mean((x[:, m] ** 2))) + 1e-12
gm = 1.0
Mt = music * duck_m[None, :]
gm = 10 ** ((20 * np.log10(rms(V, speech)) - 14 - 20 * np.log10(rms(Mt, speech))) / 20)    # voice ~14 dB over the ducked music
STEMS = {'vocal': V * 1.25, 'music': Mt * gm, 'ambience': amb * duck_a[None, :] * 1.0, 'sfx': sfx * 0.9 * (1 - (1 - db(-3)) * np.clip(env * 4, 0, 1))[None, :]}
# low end: keep 20-120 Hz about 3 dB under the rest
pre = sum(STEMS.values())
def band(x, lo, hi): return np.sqrt(np.mean(np.array([bp(c, lo, hi, 2) for c in x]) ** 2)) + 1e-12
lowr = 20 * np.log10(band(pre, 25, 120) / band(pre, 120, 8000))
if lowr > -3:
    cut = db(-(lowr + 3))
    for k in ('music', 'ambience'):
        X = STEMS[k]; lo = np.array([lp(c, 120, 2) for c in X]); STEMS[k] = X - lo + lo * cut
    pre = sum(STEMS.values())
    print(f'  low end trimmed by {lowr + 3:.1f} dB')
# ---------------------------------------------------------------- master: -14 LUFS, true peak <= -1 dBTP
L0 = lufs(pre)
g = db(-14.0 - L0)
for k in STEMS: STEMS[k] = STEMS[k] * g
mix = limiter(pre * g, ceil_db=-2.0)
for it in range(3):
    Lm = lufs(mix)
    if abs(Lm + 14) < 0.15: break
    mix = limiter(mix * db(-14 - Lm), ceil_db=-2.0)
tp = true_peak_db(mix)
print(f'  pre-master {L0:.1f} LUFS -> master {lufs(mix):.2f} LUFS, true peak {tp:.2f} dBTP, music gain {20*np.log10(gm):.1f} dB')
os.makedirs(os.path.join(ROOT, 'stems'), exist_ok=True)
for k, X in STEMS.items(): sf.write(os.path.join(ROOT, 'stems', k + '.wav'), X.T.astype(np.float32), SR, subtype='FLOAT')
sf.write(os.path.join(ROOT, 'stems', 'mix.wav'), mix.T.astype(np.float32), SR, subtype='FLOAT')

# ---------------------------------------------------------------- subtitles (sidecar)
def ts(x):
    h, r = divmod(x, 3600); m, s = divmod(r, 60); return f'{int(h):02d}:{int(m):02d}:{int(s):02d},{int(round((s - int(s)) * 1000)):03d}'
cues = []
for i, L in enumerate(NARR):
    t1 = max(L['t1'] + 0.6, L['t0'] + 1.8)
    if i + 1 < len(NARR): t1 = min(t1, NARR[i + 1]['t0'] - 0.05)
    cues.append((L['t0'], t1, L['text'].replace('...', '…')))
with open(os.path.join(ROOT, 'five.srt'), 'w') as f:
    for i, (a, z, s) in enumerate(cues): f.write(f'{i + 1}\n{ts(a)} --> {ts(z)}\n{s}\n\n')
json.dump([{'id': L['id'], 't0': round(L['t0'], 3), 't1': round(L['t1'], 3), 'text': L['text']} for L in NARR], open(os.path.join(HERE, 'narration.json'), 'w'), indent=1)
short = [(s, round(z - a, 2)) for a, z, s in cues if z - a < 1.8]
if short: print('  subtitle cues under 1.8 s:', short)
print('stems ->', ', '.join(f'stems/{k}.wav' for k in STEMS), '+ stems/mix.wav, five.srt')
