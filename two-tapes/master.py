"""Master and mux without ffmpeg's loudnorm (ffmpeg 6.x mis-reports audio length through it, and the library's mux.sh
needs ffmpeg 7+). Loudness is measured with ffmpeg's ebur128 meter, gain and a 4×-oversampled true-peak limiter are
applied here, then ffmpeg only encodes and muxes. Usage: python master.py video.mp4 mix.wav out.mp4 [fps=30]"""
import sys, re, subprocess, os
import numpy as np, soundfile as sf, soxr
from scipy.ndimage import maximum_filter1d, uniform_filter1d

V, A, O = sys.argv[1:4]; FPS = sys.argv[4] if len(sys.argv) > 4 else '30'
TARGET, CEIL = -14.0, -1.2

def lufs(path):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', path, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr
    s = r[r.rfind('Summary:'):]
    return float(re.search(r'I:\s+(-?[\d.]+) LUFS', s).group(1)), float(re.search(r'Peak:\s+(-?[\d.]+) dBFS', s).group(1))

x, sr = sf.read(A, always_2d=True)
I, _ = lufs(A)
def limited(gdb, ceil_db):
    """4×-oversampled true-peak limiter: 5 ms look-ahead, 60 ms smooth release (gentle on the encoder)"""
    ceil = 10 ** (ceil_db / 20)
    y = x * 10 ** (gdb / 20)
    up = soxr.resample(y, sr, sr * 4)
    pk = np.abs(up).max(1)[:len(y) * 4].reshape(-1, 4).max(1)
    pk = np.pad(pk, (0, len(y) - len(pk)))
    need = np.minimum(1, ceil / np.maximum(pk, 1e-9))
    look = int(.005 * sr)
    held = -maximum_filter1d(-need, 2 * look + 1)
    rel = np.exp(-1 / (.06 * sr)); g = np.empty_like(held); cur = 1.0
    for i in range(len(held)):                       # instant attack (already looked ahead), exponential release
        h = held[i]; cur = h if h < cur else h + (cur - h) * rel; g[i] = cur
    return y * g[:, None]
def encode(y):
    tmp = os.path.splitext(O)[0] + '_master.wav'
    sf.write(tmp, y.astype(np.float32), sr, subtype='FLOAT')
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', V, '-i', tmp, '-map', '0:v', '-map', '1:a',
                    '-vf', f'fps={FPS},format=yuv420p', '-c:v', 'libx264', '-preset', 'slow', '-crf', os.environ.get('CRF', '24'),
                    '-r', FPS, '-c:a', 'aac', '-b:a', '256k', '-ar', '48000', '-movflags', '+faststart', '-shortest', O], check=True)
    os.remove(tmp)
gdb, cdb = TARGET - I, CEIL - .5
for k in range(4):                                  # correct loudness (limiting lowers it) and the encoder's peak overshoot
    encode(limited(gdb, cdb))
    I2, P2 = lufs(O)
    if abs(I2 - TARGET) <= .3 and P2 <= -1.0: break
    gdb += TARGET - I2
    if P2 > -1.0: cdb -= P2 + 1.05
g = 10 ** (gdb / 20)
I2, P2 = lufs(O)
dv = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', O], capture_output=True, text=True).stdout)
print(f'{O}: {dv:.2f} s, integrated {I2:.1f} LUFS, peak {P2:.1f} dBFS (mix was {I:.1f} LUFS, gain {20*np.log10(g):+.1f} dB)')
