"""Master a mix to −14 LUFS integrated with a true peak at or under −1 dBTP, then mux it with the picture.
(Replaces the library's mux.sh, which needs ffmpeg 7: here loudness is measured in numpy per ITU-R BS.1770-4,
the true-peak limiter works 4× oversampled, and ffmpeg only encodes AAC and muxes.)

  python audio/master.py <mix.wav> <video.mp4> <out.mp4> [--stems <dir>] [--multitrack <out.mkv>]
--stems: also write a mastered copy of each stem (same gain as the master, no limiter) next to them, as <name>_master.wav
--multitrack: also write an .mkv with the picture and five audio tracks (mix, music, ambience, vocal, sfx)"""
import sys, os, subprocess, json, argparse, tempfile, shutil
import numpy as np, soundfile as sf
from scipy.signal import lfilter, resample_poly
from scipy.ndimage import minimum_filter1d

ap = argparse.ArgumentParser()
ap.add_argument('mix'); ap.add_argument('video'); ap.add_argument('out')
ap.add_argument('--target', type=float, default=-14.0); ap.add_argument('--tp', type=float, default=-1.2)
ap.add_argument('--stems', default=None); ap.add_argument('--multitrack', default=None)
ap.add_argument('--ref', default=None, help='take the gain from this mix (the whole film) so a scene or shot keeps the film\'s levels')
a = ap.parse_args()

def kweight(x, sr):
    # BS.1770 pre-filter (high shelf) + RLB high-pass, coefficients for 48 kHz
    assert sr == 48000
    b1, a1 = [1.53512485958697, -2.69169618940638, 1.19839281085285], [1.0, -1.69065929318241, 0.73248077421585]
    b2, a2 = [1.0, -2.0, 1.0], [1.0, -1.99004745483398, 0.99007225036621]
    return lfilter(b2, a2, lfilter(b1, a1, x, axis=0), axis=0)

def lufs(x, sr):
    y = kweight(x, sr); blk, hop = int(0.4 * sr), int(0.1 * sr)
    if len(y) < blk: return -70.0
    ms = np.array([np.mean(y[i:i + blk] ** 2, axis=0).sum() for i in range(0, len(y) - blk + 1, hop)])
    L = -0.691 + 10 * np.log10(ms + 1e-15)
    g = ms[L > -70]
    if len(g) == 0: return -70.0
    rel = -0.691 + 10 * np.log10(g.mean()) - 10
    g2 = ms[(L > -70) & (L > rel)]
    return -0.691 + 10 * np.log10(g2.mean())

def true_peak(x):
    up = resample_poly(x, 4, 1, axis=0)
    return 20 * np.log10(np.max(np.abs(up)) + 1e-12)

def limit(x, sr, ceil_db, look=0.002, rel=0.08):
    c = 10 ** (ceil_db / 20)
    up = resample_poly(x, 4, 1, axis=0); pk = np.max(np.abs(up), axis=1)
    pk = pk.reshape(-1, 4).max(axis=1)[:len(x)] if len(pk) >= 4 * len(x) else np.pad(pk, (0, 4 * len(x) - len(pk))).reshape(-1, 4).max(axis=1)
    g = np.minimum(1.0, c / (pk + 1e-12))
    L = max(1, int(look * sr))
    g = minimum_filter1d(g, size=2 * L + 1)
    # release smoothing (attack instant via the min filter); then a short symmetric smooth
    ar = np.exp(-1 / (rel * sr)); out = np.empty_like(g); cur = 1.0
    for i in range(len(g)):   # one-pole release
        cur = g[i] if g[i] < cur else g[i] + (cur - g[i]) * ar
        out[i] = cur
    k = np.ones(L) / L; out = np.convolve(out, k, 'same'); out = np.minimum(out, g * 1.0 + (out - g) * 0)
    return x * out[:, None]

x, sr = sf.read(a.mix)
if x.ndim == 1: x = np.stack([x, x], 1)
I0 = lufs(x, sr)
Iref = lufs(*sf.read(a.ref)) if a.ref else I0
gain = 10 ** ((a.target - Iref) / 20)
y = x * gain
tmp = tempfile.mkdtemp(); mw = os.path.join(tmp, 'master.wav')

def master_at(ceil):
    z = limit(y, sr, ceil); I = lufs(z, sr)
    for _ in range(2):   # the limiter shaves a little loudness: make it up, limit again (whole film only)
        if a.ref or abs(I - a.target) <= 0.2: break
        z = limit(z * 10 ** ((a.target - I) / 20), sr, ceil); I = lufs(z, sr)
    return z, I, true_peak(z)

def enc():
    cmd = ['ffmpeg', '-y', '-loglevel', 'error', '-i', a.video, '-i', mw, '-map', '0:v:0', '-map', '1:a:0', '-c:v', 'copy',
           '-c:a', 'aac', '-b:a', '256k', '-ar', '48000', '-shortest', '-movflags', '+faststart', a.out + '.part.mp4']
    subprocess.run(cmd, check=True)
    r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', a.out + '.part.mp4', '-map', '0:a', '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr
    tpk = [l for l in r.splitlines() if 'Peak:' in l]; il = [l for l in r.splitlines() if l.strip().startswith('I:')]
    return float(il[-1].split()[1]) if il else None, float(tpk[-1].split()[1]) if tpk else None

# AAC adds inter-sample peaks the PCM master doesn't have: if the encoded film peaks over −1 dBTP,
# lower the limiter's ceiling (not the loudness) and encode again
ceil = a.tp
for k in range(5):
    z, I, tp = master_at(ceil)
    sf.write(mw, z.astype(np.float32), sr, subtype='PCM_24')
    Ie, tpe = enc()
    print(f'  ceiling {ceil:.2f}: master {I:.1f} LUFS / {tp:.2f} dBTP → encoded {Ie} LUFS / {tpe} dBTP')
    if tpe is None or tpe <= -1.0: break
    ceil -= (tpe + 1.0) + 0.2
os.replace(a.out + '.part.mp4', a.out)
print(f'mix {I0:.1f} LUFS → film {Ie} LUFS, true peak {tpe} dBTP → {a.out}')
adj = I - a.target
gain = 10 ** ((I - I0) / 20) if not a.ref else gain; adj = 0.0
if a.stems:
    names = ['music', 'ambience', 'vocal', 'sfx']
    g_all = gain * 10 ** (adj / 20)
    for n in names:
        p = os.path.join(a.stems, f'{n}.wav')
        if os.path.exists(p):
            s, _ = sf.read(p); sf.write(os.path.join(a.stems, f'{n}_master.wav'), (s * g_all).astype(np.float32), sr, subtype='PCM_24')
    if a.multitrack:
        ins = ['-i', a.video, '-i', mw] + sum([['-i', os.path.join(a.stems, f'{n}_master.wav')] for n in names], [])
        maps = ['-map', '0:v:0'] + sum([['-map', f'{i + 1}:a:0'] for i in range(5)], [])
        meta = []
        for i, t in enumerate(['Mix', 'Music', 'Ambience', 'Vocal (wordless)', 'SFX']): meta += [f'-metadata:s:a:{i}', f'title={t}']
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', *ins, *maps, '-c:v', 'copy', '-c:a', 'flac', *meta, '-shortest', a.multitrack], check=True)
        print('multitrack →', a.multitrack)
if os.environ.get("KEEP_MASTER"): shutil.copy(mw, os.environ["KEEP_MASTER"])
shutil.rmtree(tmp, ignore_errors=True)
