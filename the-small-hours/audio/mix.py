"""Balance of the two stems. The effects lead in the first half (we are inside them), the music leads from the greeting on.
   Where a small sound has to be recognised as the twin of a big one, the music steps back for it."""
from common import *
import soundfile as sf
mu, fx = (sf.read(os.path.join(OUT, f), dtype='float32')[0] for f in ('music.wav', 'sfx.wav'))
db = lambda x: 10 ** (x / 20)
def ride(pts): t = np.arange(N) / SR; return db(np.interp(t, [p[0] for p in pts], [p[1] for p in pts])).astype(np.float32)[:, None]
MU = [(0, 0), (60, 0), (70.8, -1), (71.3, -3), (77, -2.5), (78, 1.5), (88, 2), (92, 6), (104.6, 6), (106.6, 4), (124.8, 3.5), (125.1, 0), (132, 1), (143, 3), (151.9, 3), (152.1, 2), (164.1, 2.5), (164.3, 4), (171.9, 4)]
FX = [(0, 0), (83, 0), (84.3, -2.5), (86.2, -3), (88.6, -2), (89.4, 0), (171.9, 0)]
DUCK = [(HIT['light'], .5, -5), (HIT['jolt'], .9, -4), (HIT['slam'], .6, -5), (HIT['again'], .35, -7), (HIT['table'], .5, -8), (HIT['snap2'], .45, -7), (HIT['scratch2'] - .12, .5, -8), (HIT['blow'] - .82, 1.4, -5), (HIT['burst2'], .25, -5), (HIT['off2'], .4, -8), (HIT['hat3'] - .14, .2, -3), (HIT['off'], .5, -6)]
def duck(x):
    g = np.zeros(N, np.float32); t = np.arange(N) / SR
    for a, d, v in DUCK: g = np.minimum(g, np.interp(t, [a - .05, a, a + d, a + d + .45], [0, v, v, 0]).astype(np.float32))
    return x * db(g)[:, None]
def glue(x, th=-15, ratio=2.2, att=.012, rel=.22):                                       # one gentle compressor on the whole film
    e = np.sqrt(np.mean(x ** 2, axis=1) + 1e-12); hop = 48; e = np.sqrt(np.add.reduceat(e ** 2, np.arange(0, len(e), hop)) / hop); g = np.zeros(len(e)); s = 0.; ka, kr = np.exp(-hop / SR / att), np.exp(-hop / SR / rel)
    for i, v in enumerate(20 * np.log10(e + 1e-9)): want = min(0, (th - v) * (1 - 1 / ratio)); s = want + (s - want) * (ka if want < s else kr); g[i] = s
    return x * db(np.interp(np.arange(len(x)), np.arange(len(g)) * hop, g)).astype(np.float32)[:, None]
def hush(x, a, b, r=.05):                                                                # the breath before the gale: nothing, not even the hall
    g = np.interp(np.arange(len(x)) / SR, [a, a + r, b - .004, b], [1, 0, 0, 1]).astype(np.float32); return x * g[:, None]
def limit(x, ceil=.80, look=.0025, rel=.09):                                             # look-ahead limiter on 4x oversampled peaks
    from scipy.ndimage import maximum_filter1d, uniform_filter1d
    pk = np.max(np.abs(np.stack([soxr.resample(x[:, c].astype(np.float64), SR, SR * 4)[:len(x) * 4].reshape(-1, 4) if False else np.pad(soxr.resample(x[:, c].astype(np.float64), SR, SR * 4), (0, 8))[:len(x) * 4].reshape(-1, 4) for c in (0, 1)])), axis=(0, 2)); L = int(look * SR)
    need = np.minimum(1, ceil / np.maximum(maximum_filter1d(pk, 2 * L + 1), 1e-9)); hop = 24; q = np.minimum.reduceat(need, np.arange(0, len(need), hop)); g = np.empty(len(q)); s = 1.; k = np.exp(-hop / SR / rel)
    for i, v in enumerate(q): s = v if v < s else 1 - (1 - s) * k if 1 - (1 - s) * k < v else v; g[i] = s
    g = np.minimum(np.interp(np.arange(len(x)), np.arange(len(g)) * hop + hop / 2, g), need); g = uniform_filter1d(g, L); return x * g[:, None].astype(np.float32), 20 * np.log10(g.min()), float(np.mean(g < .97))
def integrated(x):                                                                       # BS.1770-4 gated loudness
    y = kw(x) ** 2; h = int(.1 * SR); c = np.add.reduceat(y.sum(1), np.arange(0, len(y) - h, h)); b = np.convolve(c, np.ones(4), 'valid') / (4 * h); l = -.691 + 10 * np.log10(b + 1e-12); a = b[l > -70]; r = -.691 + 10 * np.log10(a.mean()) - 10; return -.691 + 10 * np.log10(b[(l > -70) & (l > r)].mean())
if __name__ == '__main__':
    m, f = duck(mu * ride(MU)), fx * ride(FX); x = glue(hp(hush(m, HIT['hush'], HIT['gale']) + f, 27)); x = x[:int(DUR * SR)]
    for _ in range(3): x *= db(-14.0 - integrated(x)); y, worst, part = limit(x); x = x * db(-14.0 - integrated(y))
    y, worst, part = limit(x); sf.write(os.path.join(OUT, 'mix.wav'), y, SR, subtype='PCM_24'); print(f'mix {len(y) / SR:.2f} s, {integrated(y):.1f} LUFS, limiter at most {worst:.1f} dB, working {100 * part:.1f}% of the time')
