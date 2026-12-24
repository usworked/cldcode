"""Shared by score.py, foley.py and mix.py: the film's timeline (read from src/timeline.js, so picture and sound cannot drift apart) and a few tools."""
import os, sys, json, subprocess
import numpy as np, soxr
LIB = os.environ.get('LIB', '/root/lemo-opuscar'); sys.path.insert(0, LIB)
from core.audio import sampler as S
from core.audio import sfx as X
from core.audio.sfx import SR, add
from scipy.signal import butter, sosfilt, fftconvolve

HERE = os.path.dirname(os.path.abspath(__file__)); PROJ = os.path.dirname(HERE); OUT = os.path.join(PROJ, 'out'); os.makedirs(OUT, exist_ok=True)
_js = "import(process.argv[1]).then(m => console.log(JSON.stringify({ SECTIONS: m.SECTIONS, HIT: m.HIT, HB: m.HB, DUR: m.DUR })))"
_T = json.loads(subprocess.run(['node', '--input-type=module', '-e', _js.replace('process.argv[1]', json.dumps('file://' + os.path.join(PROJ, 'src/timeline.js')))], capture_output=True, text=True, check=True).stdout)
SEC, HIT, HB, DUR = _T['SECTIONS'], _T['HIT'], _T['HB'], _T['DUR']
N = int(round((DUR + .5) * SR))
def B(sec, beat): s = SEC[sec]; return s['t0'] + beat * s['beat']                     # beats inside a section, from 0
_order = list(SEC.values())
def fb(n):                                                                              # beats counted over the whole film
    for s in _order:
        k = s['bars'] * 4
        if n <= k: return s['t0'] + n * s['beat']
        n -= k
    return DUR
def buf(): return np.zeros((N, 2), np.float32)
def slow(x, k): return soxr.resample(np.asarray(x, np.float64), SR, SR * k).astype(np.float32)      # the same recording, k times slower and k times lower
def fast(x, k): return soxr.resample(np.asarray(x, np.float64), SR * k, SR).astype(np.float32)
def semis(x, s): r = 2 ** (s / 12); return soxr.resample(np.asarray(x, np.float64), SR * r, SR).astype(np.float32)
def lp(x, f, o=2): return sosfilt(butter(o, f, 'low', fs=SR, output='sos'), x, axis=0).astype(np.float32)
def hp(x, f, o=2): return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), x, axis=0).astype(np.float32)
def bp(x, a, b, o=2): return sosfilt(butter(o, [a, b], 'band', fs=SR, output='sos'), x, axis=0).astype(np.float32)
def env(x, pts):                                                                        # breakpoints [(seconds, gain), …], linear in between
    t = np.arange(len(x)) / SR; e = np.interp(t, [p[0] for p in pts], [p[1] for p in pts]).astype(np.float32); return x * (e if x.ndim == 1 else e[:, None])
def fade(x, a=.005, b=.02): x = np.array(x, np.float32); i, j = int(a * SR), int(b * SR); s = (slice(None),) + (None,) * (x.ndim - 1); x[:i] *= np.linspace(0, 1, i, dtype=np.float32)[s]; x[len(x) - j:] *= np.linspace(1, 0, j, dtype=np.float32)[s]; return x
def norm(x, p=1.0): m = np.abs(x).max(); return x * (p / m) if m > 0 else x
def room(x, size, mix, damp=.5, seed=3, pre=.015): return S.room(x, size, mix, predelay=pre, damp=damp, seed_=seed)
def kw(x):                                                                              # K-weighting (ITU-R BS.1770 at 48 kHz): how loud it seems, not how big it is
    from scipy.signal import lfilter
    y = lfilter([1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, .73248077421585], x, axis=0); return lfilter([1, -2, 1], [1, -1.99004745483398, .99007225036621], y, axis=0)
def loud(x, T=None): y = kw(np.asarray(x, np.float64)); return -.691 + 10 * np.log10(np.sum(y ** 2) / ((T or len(x) / SR) * SR) + 1e-12)
def write(name, x): import soundfile as sf; sf.write(os.path.join(OUT, name), x[:N].astype(np.float32), SR, subtype='FLOAT')
def bend(inst, p0, p1, dur, vel=.7, curve=1.0):                                          # a real glissando: the held note's tape is sped up or slowed down
    a, b = S.midi(p0), S.midi(p1); u = np.linspace(0, 1, int(dur * SR)) ** curve; r = 2 ** ((b - a) * u / 12); pos = np.cumsum(r); y = S.note(inst, a, pos[-1] / SR + .3, vel); pos = np.minimum(pos, len(y) - 2); return fade(np.interp(pos, np.arange(len(y)), y).astype(np.float32), .02, .06)
