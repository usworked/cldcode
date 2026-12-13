"""Loudness-master a wav to -14 LUFS (true-peak ceiling ~ -1.2 dB) and mux it with the picture, adding film grain.
usage: master.py video.mp4 audio.wav out.mp4"""
import sys, subprocess, re, numpy as np, soundfile as sf
from scipy.signal import resample_poly
from scipy.ndimage import maximum_filter1d
v, a, out = sys.argv[1:4]
def lufs(path):
    r = subprocess.run(['ffmpeg', '-nostats', '-i', path, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', r)[-1])
x, sr = sf.read(a)
for _ in range(3):
    sf.write('/tmp/_m.wav', x, sr); g = 10 ** ((-14 - lufs('/tmp/_m.wav')) / 20); x = x * g
    up = resample_poly(x, 4, 1, axis=0); pk = np.abs(up).max(axis=1); ceil = 10 ** (-1.2 / 20)
    env = np.maximum(1, pk / ceil); w = 4 * 48 * 4                      # 4 ms look-ahead/release smoothing
    env = maximum_filter1d(env, w)
    env = np.convolve(env, np.ones(w) / w, 'same'); env = np.maximum(env, pk / ceil)
    x = resample_poly(up / env[:, None], 1, 4, axis=0)[:len(x)]
sf.write('/tmp/_m.wav', x.astype('float32'), sr)
print('LUFS', lufs('/tmp/_m.wav'), 'peak dB', 20 * np.log10(np.abs(x).max()))
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', v, '-i', '/tmp/_m.wav', '-map', '0:v', '-map', '1:a', '-vf', 'noise=alls=3:allf=t',
                '-c:v', 'libx264', '-crf', '23', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '256k', '-shortest', out], check=True)
print('wrote', out)
