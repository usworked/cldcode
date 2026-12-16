"""Compositor for "The Valley, Five Times a Day". Every frame is a pure function of t (stills + the GOES loop), so frames render in parallel.
shots → per-shot plate → soft darkening behind text → grade (film curve, desaturation, warm highlights, bloom) → text → vignette, grain, 1.85:1 matte.
Usage: python tools/render.py out/picture.mp4 [-j 4]
       python tools/render.py --still t out.jpg [t out.jpg …]
A full render also writes texts.json (each on-screen text's frames and box) for readcheck."""
import os, sys, subprocess, math, json
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
os.chdir(os.path.join(HERE, '..'))
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from timeline import *

W, H = 1920, 1080
NF = round(DUR * FPS)
F_LAT = 'fonts/Michroma-Regular.ttf'
INK = (237, 232, 223); DIM = (176, 170, 160); SODIUM = (217, 119, 47)

# ───────── grade (STYLE.md §3) ─────────
def make_luts():
    x = np.linspace(0, 1, 256)
    s = 1 / (1 + np.exp(-6.2 * (x - .47))); s = (s - s[0]) / (s[-1] - s[0])
    y = .028 + .955 * (.55 * s + .45 * x)
    r = np.clip(y * 1.025 + .004, 0, 1); g = np.clip(y, 0, 1); b = np.clip(y * .965 + .01 * (1 - x), 0, 1)
    return [(c * 255 + .5).astype(np.uint8) for c in (r, g, b)]


LUT = make_luts(); SAT = .86


def wb_gains(img, strength):
    if strength <= 0: return np.ones(3, np.float32)
    a = img[::8, ::8].astype(np.float32) / 255; l = a.mean(2); m = (l > .12) & (l < .88)
    if m.sum() < 500: return np.ones(3, np.float32)
    mean = a[m].mean(0); g = mean.mean() / np.maximum(mean, 1e-3)
    return (g ** strength).astype(np.float32)


def grade(a, bloom=.10):
    l = a @ np.array([.2126, .7152, .0722], np.float32)
    a = np.clip(l[..., None] + SAT * (a - l[..., None]), 0, 255).astype(np.uint8)
    out = np.stack([LUT[c][a[..., c]] for c in range(3)], 2).astype(np.float32)
    small = Image.fromarray(out.astype(np.uint8)).resize((W // 8, H // 8), Image.BILINEAR)
    hl = np.clip(np.asarray(small).astype(np.float32) - 170, 0, None) * 1.6
    hl = np.asarray(Image.fromarray(hl.clip(0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(6)).resize((W, H), Image.BILINEAR)).astype(np.float32)
    return out + bloom * hl * np.array([1.0, .82, .62], np.float32)


LB = round((H - W / 1.85) / 2)
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
VIG = (1 - .16 * (((xx - W / 2) / (W / 2)) ** 2 + ((yy - H / 2) / (H / 2)) ** 2) ** 1.3).clip(.6, 1)[..., None]
_rng = np.random.default_rng(1993)
GRAIN = []
for k in range(8):
    n = _rng.normal(0, 1, (H // 2, W // 2)).astype(np.float32)
    im = Image.fromarray(((n * 40) + 128).clip(0, 255).astype(np.uint8)).resize((W, H), Image.BILINEAR).filter(ImageFilter.GaussianBlur(.6))
    GRAIN.append(((np.asarray(im).astype(np.float32) - 128) / 40)[..., None])
_wn = _rng.normal(0, 1, (NF + 40, 2)); _k = np.exp(-np.linspace(-2, 2, 15) ** 2); _k /= _k.sum()
WEAVE = np.stack([np.convolve(_wn[:, j], _k, 'same') for j in range(2)], 1) * 1.1


def finish(out, f):
    l = out.mean(2, keepdims=True) / 255
    out = out * VIG + GRAIN[(f * 5) % len(GRAIN)] * (9.0 * (0.35 + 1.3 * l * (1 - l)))
    out[:LB] = 0; out[H - LB:] = 0
    return np.clip(out, 0, 255).astype(np.uint8)


def ease(u): u = min(1, max(0, u)); return u * u * (3 - 2 * u)
def eout(u): u = min(1, max(0, u)); return 1 - (1 - u) ** 3
def lerp(a, b, u): return a + (b - a) * u


def keyed(t, keys, fn=ease):
    """piecewise interpolation through (t, value) keys"""
    if t <= keys[0][0]: return keys[0][1]
    for (a, va), (b, vb) in zip(keys, keys[1:]):
        if a <= t < b: return lerp(va, vb, fn((t - a) / (b - a)))
    return keys[-1][1]


# ───────── sources ─────────
_img = {}


def img(path):
    if path not in _img: _img[path] = Image.open(path).convert('RGB')
    return _img[path]


def crop16(path, c=(.5, .5), s=1.0, f=0, size=(W, H)):
    """16:9 window of a still; s = zoom (1 = largest 16:9 box), c = centre (fractions); gate weave added"""
    im = img(path); w, h = size; ar = w / h
    cw = min(im.width, im.height * ar) / s; ch = cw / ar
    cx = np.clip(c[0] * im.width, cw / 2, im.width - cw / 2); cy = np.clip(c[1] * im.height, ch / 2, im.height - ch / 2)
    wx, wy = WEAVE[f] * cw / w
    box = (cx - cw / 2 + wx, cy - ch / 2 + wy, cx + cw / 2 + wx, cy + ch / 2 + wy)
    return np.asarray(im.transform(size, Image.EXTENT, box, Image.BICUBIC)).astype(np.float32)


# night lights (VIIRS Black Marble): geographic crops
BM = {'raw/goes/bm_wide.jpg': (-102.0, 23.75, -93.8, 28.36), 'raw/goes/bm_mid.jpg': (-99.6, 25.17, -96.0, 27.2)}


def bm_frame(lon, lat, wdeg, f):
    src = 'raw/goes/bm_mid.jpg' if wdeg <= 3.5 else 'raw/goes/bm_wide.jpg'
    x0, y0, x1, y1 = BM[src]; im = img(src)
    hdeg = wdeg * 9 / 16
    px = lambda lo: (lo - x0) / (x1 - x0) * im.width
    py = lambda la: (y1 - la) / (y1 - y0) * im.height
    wx, wy = WEAVE[f] * (px(lon + wdeg) - px(lon)) / W
    box = (px(lon - wdeg / 2) + wx, py(lat + hdeg / 2) + wy, px(lon + wdeg / 2) + wx, py(lat - hdeg / 2) + wy)
    return np.asarray(im.transform((W, H), Image.EXTENT, box, Image.BICUBIC)).astype(np.float32)


# the clock: GOES-East GeoColor loop, 10-minute steps
_loop = {}


def loop_raw(i):
    i = int(min(150, max(0, i)))
    if i not in _loop: _loop[i] = np.asarray(Image.open(f'raw/goes/loop/{i:03d}.jpg').convert('RGB')).astype(np.float32)
    return _loop[i]


def clock(idx, span=0.0, push=1.0, f=0):
    """loop at fractional index idx; span > 1 averages the loop frames it covers (360° shutter → light river)"""
    if span > 1.0:
        a = idx - span / 2; js = np.arange(math.floor(a), math.floor(a + span) + 1)
        js = js[np.linspace(0, len(js) - 1, min(len(js), 16)).round().astype(int)]
        fr = np.mean([loop_raw(j) for j in js], 0)
    else:
        j = math.floor(idx); u = idx - j
        fr = loop_raw(j) * (1 - u) + loop_raw(j + 1) * u
    if push != 1.0 or f:
        wx, wy = WEAVE[f]
        inv = (1 / push, 0, W / 2 - W / 2 / push - wx, 0, 1 / push, H / 2 - H / 2 / push - wy)
        fr = np.asarray(Image.fromarray(fr.clip(0, 255).astype(np.uint8)).transform((W, H), Image.AFFINE, inv, Image.BICUBIC)).astype(np.float32)
    return fr


def hour_of(idx): return idx / 6 - 1.0


# descents (NAIP at 16 / 4 / 1.6 / 0.6 km across)
LEVELS = [16000, 4000, 1600, 600]


def descent(site, width_m, f):
    lv = min(l for l in LEVELS if l >= min(width_m, LEVELS[0]) - 1e-6)
    return crop16(f'raw/naip/{site}_{lv}.jpg', (.5, .5), lv / width_m, f)


# ───────── shots ─────────
SHOTS = []


def shot(t0, t1, fn, bloom=.09, wb=.25, name=''):
    SHOTS.append(dict(t0=t0, t1=t1, fn=fn, bloom=bloom, wb=wb, name=name))


N = lambda p: f'raw/naip/{p}.jpg'
P = lambda p: f'raw/photo/{p}.jpg'


def still(path, c=(.5, .5), s0=1.0, s1=1.08):
    return lambda t, u, f: crop16(path, c, lerp(s0, s1, ease(u)), f)


# 1 open: the Valley at night from orbit (falling push, then accelerating)
def open_fn(t, u, f):
    if t < .35: w = lerp(8.0, 8.0 / 1.3, eout(t / .35))
    else: w = (8.0 / 1.3) / (1 + .55 * ((t - .35) / 3.65) ** 2)
    if t < .35:   # 360° shutter on the slam
        return np.mean([bm_frame(-98.05, 26.18, lerp(8.0, 8.0 / 1.3, eout((t + k / FPS / 5) / .35)), f) for k in range(5)], 0) * min(1, (t + 1 / FPS) / .1)
    return bm_frame(-98.05, 26.18, w, f)


shot(OPEN, DAWN, open_fn, bloom=.2, wb=0, name='open')
# 2 clock: night → morning (4.0 → 9.33 h)
DAWN_K = [(DAWN, loop_index(4.0)), (VALLEY, loop_index(9.33))]
shot(DAWN, VALLEY, lambda t, u, f: clock(keyed(t, DAWN_K, lambda x: x), span=1.4, push=lerp(1.0, 1.05, u), f=f), bloom=.15, wb=0, name='dawn')
# 3 the Valley: top-down fragments, cuts on the beat
V1 = [(bar(4), bar(4, 2), P('usda1'), (.5, .5)), (bar(4, 2), bar(5), N('river_santaana'), (.5, .5))]
V2 = [P('usda10'), N('causeway'), P('usda7'), N('fields_raymondville')]
V3 = [N('mcallen_wide'), N('harlingen'), N('brownsville_dt'), N('utrgv')]
V4 = [N('spi'), N('canal_donna'), P('usda5'), N('exp83'), N('colonia_alton'), N('citrus_mission'), N('rgc_river'), P('usda12')]
for a, b, p, c in V1: shot(a, b, still(p, c, 1.0, 1.08), name=os.path.basename(p))
for k, p in enumerate(V2): shot(bar(5, k), bar(5, k + 1), still(p, (.5, .5), 1.02, 1.08), name=os.path.basename(p))
for k, p in enumerate(V3): shot(bar(6, k), bar(6, k + 1), still(p, (.5, .5), 1.0, 1.05), name=os.path.basename(p))
for k, p in enumerate(V4): shot(bar(7, k * .5), bar(7, k * .5 + .5), still(p, (.5, .5), 1.0, 1.04), name=os.path.basename(p))
# 4 clock: noon (11.0 → 14.33 h), cloud river
NOON_K = [(NOON, loop_index(11.0)), (SPLIT, loop_index(14.33))]
shot(NOON, SPLIT, lambda t, u, f: clock(keyed(t, NOON_K, lambda x: x), span=6, push=lerp(1.02, 1.06, u), f=f), bloom=.1, wb=0, name='noon')


# 5 counterpoint: Mercedes 1917 / 1920 | Mercedes from above today
def split_fn(t, u, f):
    out = np.zeros((H, W, 3), np.float32)
    first = t < bar(10)
    left = crop16(P('merc_hotel') if first else P('merc_hs'), (.45, .5), lerp(1.0, 1.06, u), f, size=(W // 2, H))
    l = left.mean(2, keepdims=True); out[:, :W // 2] = np.repeat(l, 3, 2) * 1.05          # the archive stays black-and-white
    out[:, W // 2:] = crop16(N('mercedes_dt'), (.5, .5), lerp(1.0, 1.25, u), f, size=(W // 2, H))
    g = ease((t - SPLIT) * FPS / 8)
    out[:, W // 2 - 3:W // 2 + 3] = 0
    if g < 1:   # the archive panel opens from the centre line in 8 frames
        hh = int(H / 2 * g); out[:H // 2 - hh, :W // 2] = 0; out[H // 2 + hh:, :W // 2] = 0
    return out


shot(SPLIT, WES, split_fn, bloom=.06, wb=0, name='split')
# 6 Weslaco descent (stepped on beats), 7 Edinburg descent
WES_K = [(WES, 16000), (bar(11, 1), 16000), (bar(11, 2), 4000), (bar(12), 4000), (bar(12, 1), 1600), (bar(12, 3), 1600), (bar(13), 600), (EDI, 540)]
EDI_K = [(EDI, 16000), (bar(14, .5), 16000), (bar(14, 1), 4000), (bar(14, 1.5), 4000), (bar(14, 2), 1600), (bar(14, 2.5), 1600), (bar(14, 3), 600), (GRID, 520)]


def wes_fn(t, u, f): return descent('wes', math.exp(keyed(t, [(a, math.log(v)) for a, v in WES_K], eout)), f)
def edi_fn(t, u, f): return descent('edi', math.exp(keyed(t, [(a, math.log(v)) for a, v in EDI_K], eout)), f)


shot(WES, EDI, wes_fn, name='wes')
shot(EDI, GRID, edi_fn, name='edi')
# 8 grid
CELLS = [N('wes_600'), N('edi_600'), P('usda1'), N('river_santaana'), N('mcallen_grid'), N('causeway'), N('citrus_mission'), N('fields_raymondville'),
         N('brownsville_dt'), N('spi'), N('harlingen'), N('canal_donna'), N('utrgv'), N('rgc_river'), N('weslaco_dt'), N('colonia_alton'), P('usda10'), N('exp83')]
STAGES = [(GRID, 2, 1, [0, 1]), (bar(16, 2), 2, 2, [2, 0, 1, 3]), (bar(17), 3, 3, [4, 5, 0, 6, 7, 8, 1, 9, 10]),
          (bar(17, 2), 4, 4, [11, 0, 12, 4, 13, 2, 14, 15, 5, 16, 1, 7, 17, 9, 3, 10])]
ORDER9 = [4, 0, 8, 2, 6, 1, 7, 3, 5]; ORDER16 = [5, 10, 0, 15, 3, 12, 6, 9, 1, 14, 4, 11, 2, 13, 7, 8]
_cell = {}


def cell(path, cw, ch, s):
    key = (path, cw, ch, round(s, 3))
    if key not in _cell:
        if len(_cell) > 400: _cell.clear()
        _cell[key] = crop16(path, (.5, .5), s, 0, size=(cw, ch))
    return _cell[key]


def grid_fn(t, u, f, stage=None):
    if stage is None: stage = max(k for k, s in enumerate(STAGES) if t >= s[0] - 1e-9)
    t0, cols, rows, ids = STAGES[stage]; n = cols * rows
    step = min(BEAT / 4, .3 / n)
    filling = stage > 0 and n > 2 and t < t0 + n * step
    out = grid_fn(t, u, f, stage - 1) if filling else np.zeros((H, W, 3), np.float32)
    cw, ch = W // cols, H // rows
    order = ORDER9 if n == 9 else ORDER16 if n == 16 else list(range(n))
    frantic = stage == len(STAGES) - 1 and t >= bar(17, 3)
    shift = int((t - bar(17, 3)) / (BEAT / 4)) + 1 if frantic else 0
    s = 1.0 + .06 * (t - GRID) / (BRAKE - GRID)
    for k in range(n):
        if t < t0 + order.index(k) * step: continue
        p = CELLS[ids[(k + shift * 5) % len(ids)]] if shift else CELLS[ids[k]]
        cx, cy = (k % cols) * cw, (k // cols) * ch
        out[cy:cy + ch, cx:cx + cw] = cell(p, cw, ch, s)
    for c in range(1, cols): out[:, c * cw - 3:c * cw + 3] = 0
    for r in range(1, rows): out[r * ch - 3:r * ch + 3, :] = 0
    return out


shot(GRID, BRAKE, grid_fn, bloom=.07, wb=0, name='grid')
# 9 brake: sunset over the Valley, nearly stopped (17.30 → 17.95 h)
BRK_K = [(BRAKE, loop_index(17.0)), (bar(18, 3.2), loop_index(17.72)), (RET, loop_index(17.85))]
shot(BRAKE, RET, lambda t, u, f: clock(keyed(t, BRK_K, eout), push=lerp(1.06, 1.12, u), f=f), bloom=.15, wb=0, name='brake')
# 10 return: night at speed (18.0 → 20.7 h), towns light up
RET_K = [(RET, loop_index(18.7)), (FLASH, loop_index(21.2))]
shot(RET, FLASH, lambda t, u, f: clock(keyed(t, RET_K, lambda x: x), span=8, push=lerp(1.12, 1.2, u), f=f), bloom=.2, wb=0, name='ret')
# 11 reverse flashback: earlier shots return in reverse order, 4 frames then 2 frames
BACK = [s for s in SHOTS if s['name'] not in ('ret',)][::-1]


def flash_plan():
    plan = []; lens = [4] * 8 + [2] * 14; srcs = []
    picks = ['brake', 'grid', 'edi', 'wes', 'split', 'noon', 'usda12', 'rgc_river', 'citrus_mission', 'spi', 'utrgv', 'mcallen_wide',
             'fields_raymondville', 'causeway', 'usda10', 'river_santaana', 'usda1', 'dawn', 'dawn', 'open', 'open', 'open']
    for nm, ln in zip(picks, lens):
        s = next(x for x in SHOTS if x['name'].startswith(nm)); srcs.append((s, ln))
    return srcs


def flash_fn(t, u, f):
    i = f - round(FLASH * FPS); acc = 0
    for s, ln in flash_plan():
        if i < acc + ln:
            k = i - acc; tt = s['t1'] - .02 - (k + 1) / FPS * 3      # the shot played backwards near its end
            uu = (tt - s['t0']) / (s['t1'] - s['t0'])
            return s['fn'](tt, uu, f)
        acc += ln
    return np.zeros((H, W, 3), np.float32)


shot(FLASH, STOP, flash_fn, bloom=.12, wb=0, name='flash')
# 12 page: Pickthall 1930, Sūrah 49:13, reading light on the verse
PAGE_IMG = 'raw/page/p549.jpg'


def page_fn(t, u, f):
    im = img(PAGE_IMG); pw, ph = im.size
    s = 1.06 + .3 * ease(u); cw = pw / s; ch = cw * 9 / 16
    cx = pw * .5; cy = min(max(ph * .165, ch / 2), ph - ch / 2)
    box = (cx - cw / 2, cy - ch / 2, cx + cw / 2, cy + ch / 2)
    fr = np.asarray(im.transform((W, H), Image.EXTENT, box, Image.BICUBIC)).astype(np.float32)
    g = (1.05 - .55 * ((xx / W) * .6 + (yy / H) * .4))[..., None]
    ly = (ph * .165 - box[1]) / ch * H
    band = np.exp(-((yy - ly) / (120 * (1 + .4 * u))) ** 2)[..., None] * (.38 * min(1, u / .45))
    return fr * (g + band) * np.array([1.0, .93, .80], np.float32) * min(1, (t - PAGE) / .35)


shot(PAGE, CARD, page_fn, bloom=.05, wb=0, name='page')
# 13 coda: night lights again, the quote, then the end card over the same shot, darkened


def coda_fn(t, u, f):
    w = lerp(3.4, 2.9, (t - CARD) / (DUR - CARD))
    p = bm_frame(-98.0, 26.15, w, f)
    if t >= SLATE: p = p * (1 - .7 * ease((t - SLATE) / .35))
    return p * min(1, (t - CARD) / .3)


shot(CARD, DUR, coda_fn, bloom=.18, wb=0, name='coda')


# ───────── text ─────────
_fonts = {}


def font(size):
    if size not in _fonts: _fonts[size] = ImageFont.truetype(F_LAT, size)
    return _fonts[size]


def tracked_w(d, text, fnt, track):
    return sum(d.textlength(ch, font=fnt) + track * fnt.size for ch in text) - track * fnt.size


class Layer:
    def __init__(self):
        self.im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); self.d = ImageDraw.Draw(self.im); self.rec = []

    def text(self, tid, x, y, text, fnt, col, track=0.0, a=1.0, final=True):
        if a <= 0.004: return
        cx = x
        for ch in text:
            self.d.text((cx, y), ch, font=fnt, fill=col + (int(255 * a),)); cx += self.d.textlength(ch, font=fnt) + track * fnt.size
        if a >= .98 and final:
            bb = self.d.textbbox((x, y), text, font=fnt)
            self.rec.append(dict(id=tid, text=text, x0=x, y0=bb[1], x1=x + tracked_w(self.d, text, fnt, track), y1=bb[3]))

    def rect(self, box, col, a=1.0):
        if a > 0.004: self.d.rectangle(box, fill=col + (int(255 * a),))


def fade(t, t0, t1, fi=.25, fo=.25):
    return min(1, max(0, (t - t0) / fi)) * min(1, max(0, (t1 - t) / fo))


def lock_digits(final, t, t0, step):
    digits = [i for i, c in enumerate(final) if c.isdigit()]
    k = int((t - t0) / step) if t >= t0 else 0; s = list(final)
    r = np.random.default_rng(int(t * 1000))
    for j, i in enumerate(digits):
        if j >= k: s[i] = str(r.integers(0, 10))
    return ''.join(s), k >= len(digits)


def number_card(L, sh, tid, value, lock0, t, t0, t1, line1, line2, x0=180, y0=660):
    a = fade(t, t0, t1, .1, .05)
    sh.append((560, y0 + 150, 860, 330, .6 * a))
    num, ok = lock_digits(value, t, lock0, BEAT / 4)
    L.text(tid + '_num', x0, y0, num, font(84), INK, .06, a, final=ok)
    L.rect([x0 + 4, y0 + 116, x0 + 4 + int(620 * min(1, max(0, (t - t0 - .15) / .8))), y0 + 118], SODIUM, a)
    L.text(tid + '_l1', x0 + 4, y0 + 136, line1, font(26), INK, .1, a)
    L.text(tid + '_l2', x0 + 6, y0 + 184, line2, font(15), DIM, .25, a)


# day ring: film time → local hour of the day shown
RING_K = [(DAWN, 4.0), (VALLEY, 9.33), (NOON, 11.0), (SPLIT, 14.33), (WES, 14.6), (GRID, 16.6), (BRAKE - 1e-3, 16.75), (BRAKE, 17.0), (bar(18, 3.2), 17.72), (RET - 1e-3, 17.85), (RET, 18.7), (FLASH, 21.2)]


def ring_hour(t):
    if t >= FLASH: return 21.2 - (21.2 - 4.0) * ((t - FLASH) / (STOP - FLASH)) ** .8
    return keyed(t, RING_K, lambda x: x)


def pass_time(h):
    """film time when the ring hand passes hour h (first pass)"""
    for (a, ha), (b, hb) in zip(RING_K, RING_K[1:]):
        if ha <= h < hb: return a + (h - ha) / (hb - ha) * (b - a)
    return None


PASS = [(nm, h, pass_time(h)) for nm, h in PRAYERS]


def draw_ring(L, t):
    if not (DAWN <= t < STOP): return
    a = fade(t, DAWN, STOP, .3, .05)
    if BRAKE <= t < RET: a *= .45
    h = ring_hour(t) % 24
    SH.append((1700, 940, 150, 90, .38 * fade(t, DAWN, STOP, .3, .05)))
    cx, cy, r = 1716, 940, 40; d = L.d
    d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=DIM + (int(140 * a),), width=1)
    for k in range(24):
        ang = math.radians(k * 15 - 90); r0 = r - (6 if k % 6 == 0 else 3)
        d.line([cx + r0 * math.cos(ang), cy + r0 * math.sin(ang), cx + r * math.cos(ang), cy + r * math.sin(ang)], fill=DIM + (int(170 * a),), width=1)
    for nm, ph, _ in PASS:   # the five prayer times: short sodium ticks outside the ring
        ang = math.radians(ph * 15 - 90)
        d.line([cx + (r + 3) * math.cos(ang), cy + (r + 3) * math.sin(ang), cx + (r + 10) * math.cos(ang), cy + (r + 10) * math.sin(ang)], fill=SODIUM + (int(230 * a),), width=2)
    a0 = h * 15 - 90
    d.arc([cx - r, cy - r, cx + r, cy + r], a0 - 45, a0, fill=SODIUM + (int(200 * a),), width=3)
    ang = math.radians(a0); px, py = cx + r * math.cos(ang), cy + r * math.sin(ang)
    d.ellipse([px - 4, py - 4, px + 4, py + 4], fill=SODIUM + (int(255 * a),))
    for nm, ph, tp in PASS:   # the prayer's name, left of the ring, as the hand passes
        if tp is None: continue
        t1 = min(tp + 2.4, STOP)
        if tp <= t < t1:   # names stay at full strength while the ring dims in the brake
            fnt = font(14); w = tracked_w(L.d, nm, fnt, .3)
            L.text('pr_' + nm, cx - r - 28 - w, cy - 9, nm, fnt, INK, .3, fade(t, DAWN, STOP, .3, .05) * fade(t, tp, t1, .1, .1))


SH = []


def texts(t):
    L = Layer(); sh = SH; sh.clear()
    if t < DAWN:   # title
        a1 = fade(t, .2, DAWN - .02, .2, .15); a2 = fade(t, .32, DAWN - .02, .2, .15)
        sh.append((560, 860, 800, 260, .55 * max(a1, a2)))
        L.text('title', 180, 790, 'RIO GRANDE VALLEY', font(44), INK, .14, a1)
        L.text('title2', 184, 868, 'TEXAS · ONE DAY · FIVE PRAYERS', font(16), DIM, .3, a2)
    if NUM + .05 <= t < NOON:
        number_card(L, sh, 'pop', '1,377,882', NUM + .3, t, NUM + .05, NOON, 'PEOPLE · FOUR VALLEY COUNTIES', 'U.S. CENSUS 2020')
    if SPLIT <= t < WES:
        a = fade(t, SPLIT, WES, .08, .05)
        L.text('y1917', 64, 948, '1917' if t < bar(10) else '1920', font(22), INK, .3, a)
        L.text('merc', 66, 990, 'MERCEDES, TEXAS', font(13), DIM, .3, a)
    if WES + .2 <= t < EDI:
        number_card(L, sh, 'wes', '1993', WES + .4, t, WES + .2, EDI, "WESLACO · THE VALLEY'S FIRST MOSQUE", 'ONCE A SELF-SERVICE LAUNDRY')
    if EDI <= t < GRID:
        number_card(L, sh, 'edi', '2005', EDI + .3, t, EDI, GRID, 'EDINBURG · ALKHAIR ISLAMIC SOCIETY', 'OF THE RIO GRANDE VALLEY')
    draw_ring(L, t)
    if CARD + .35 <= t < SLATE:
        u = t - CARD - .35; out = min(1, max(0, (SLATE - .03 - t) / .15))
        fd = lambda t0: min(1, max(0, (u - t0) / .12)) * out
        sh.append((620, 820, 900, 300, .62 * out))
        L.text('q', 192, 760, 'THAT YE MAY KNOW ONE ANOTHER.', font(40), INK, .1, fd(0))
        L.text('q_src', 196, 840, "THE QUR'AN 49:13 · TR. MARMADUKE PICKTHALL, 1930", font(14), SODIUM, .22, fd(.08))
    if t >= SLATE:
        u = t - SLATE; out = min(1, max(0, (DUR - .02 - t) / .15))
        fd = lambda t0: min(1, max(0, (u - t0) / .15)) * out
        x0 = 192
        L.text('s_title', x0, 240, 'RIO GRANDE VALLEY', font(40), INK, .14, fd(0))
        L.text('s_sub', x0 + 4, 314, 'ONE DAY · FIVE PRAYERS', font(15), DIM, .3, fd(.05))
        L.rect([x0 + 4, 360, x0 + 4 + int(640 * ease(u / .5)), 361], SODIUM, out)
        fc = font(13); y = 420
        for k, line in enumerate(CREDITS):
            L.text(f's_cr{k}', x0 + 4, y + k * 29, line, fc, (196, 190, 180), .04, fd(.1), final=False)
    return L, sh


CREDITS = [
    'ALL PICTURES PUBLIC DOMAIN:',
    'GOES-EAST ABI GEOCOLOR, 14–15 DEC 2026 · NOAA / NASA GIBS',
    'VIIRS BLACK MARBLE NIGHT LIGHTS · NASA',
    'NAIP ORTHOIMAGERY · USDA FSA / USGS THE NATIONAL MAP',
    'AERIAL PHOTOGRAPHS OF THE RIO GRANDE VALLEY, DEC 2025 · USDA',
    'MERCEDES HOTEL, 1917 · ROBERT RUNYON  ·  HIGH SCHOOL, MERCEDES, 1920',
    'M. PICKTHALL, THE MEANING OF THE GLORIOUS KORAN, 1930 · INTERNET ARCHIVE',
    'MUSIC: ORIGINAL SCORE · SAMPLES CC0, VERSILIAN STUDIOS · TYPE: MICHROMA (OFL)',
]

_shade = {}


def shade(base, cx, cy, rx, ry, a):
    key = (cx, cy, rx, ry)
    if key not in _shade: _shade[key] = np.exp(-(((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2))[..., None].astype(np.float32)
    return base * (1 - a * _shade[key])


_gain = {}


def frame(f):
    t = f / FPS
    s = next((x for x in SHOTS if x['t0'] - 1e-9 <= t < x['t1'] - 1e-9), None)
    bloom = .08
    if s is None: img_ = np.zeros((H, W, 3), np.float32)
    else:
        u = (t - s['t0']) / (s['t1'] - s['t0'])
        img_ = s['fn'](t, u, f); bloom = s['bloom']
        if s['wb'] > 0:
            if s['name'] not in _gain: _gain[s['name']] = wb_gains(img_.clip(0, 255).astype(np.uint8), s['wb'])
            img_ = img_ * _gain[s['name']]
    L, sh = texts(t)
    for cx, cy, rx, ry, a in sh: img_ = shade(img_, cx, cy, rx, ry, a)
    out = grade(img_, bloom) if s is not None and np.any(img_) else img_
    bb = L.im.getbbox()
    if bb:
        x0, y0, x1, y1 = bb
        lay = np.asarray(L.im.crop(bb)).astype(np.float32); al = lay[..., 3:4] / 255
        out[y0:y1, x0:x1] = out[y0:y1, x0:x1] * (1 - al) + lay[..., :3] * al
    return finish(out, f), L.rec


def render_range(args):
    a, b, path = args
    enc = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                            '-c:v', 'libx264', '-crf', '14', '-preset', 'medium', '-pix_fmt', 'yuv420p', path], stdin=subprocess.PIPE)
    recs = []
    for f in range(a, b):
        fr, rec = frame(f); enc.stdin.write(fr.tobytes()); recs.append((f, rec))
        if f % 90 == 0: print(f'{f / FPS:5.1f}s', flush=True)
    enc.stdin.close(); enc.wait()
    return recs


def main():
    if '--still' in sys.argv:
        a = sys.argv[sys.argv.index('--still') + 1:]
        for k in range(0, len(a) - 1, 2):
            fr, _ = frame(round(float(a[k]) * FPS)); Image.fromarray(fr).save(a[k + 1], quality=92); print(a[k + 1])
        return
    outp = sys.argv[1]; j = int(sys.argv[sys.argv.index('-j') + 1]) if '-j' in sys.argv else 4
    os.makedirs('work/parts', exist_ok=True)
    cuts = np.linspace(0, NF, j * 3 + 1).round().astype(int)
    jobs = [(int(cuts[k]), int(cuts[k + 1]), f'work/parts/p{k:02d}.mp4') for k in range(len(cuts) - 1)]
    from multiprocessing import Pool
    with Pool(j) as pool: results = pool.map(render_range, jobs)
    open('work/parts/list.txt', 'w').write(''.join(f"file '{os.path.abspath(p)}'\n" for _, _, p in jobs))
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', 'work/parts/list.txt', '-c', 'copy', outp], check=True)
    rec = {}; spans = []
    for recs in results:
        for f, rs in recs:
            for r in rs:
                k = r['id']; box = [round(r['x0']), round(r['y0']), round(r['x1']), round(r['y1'])]
                if k in rec and rec[k][0] == r['text'] and rec[k][3] == f - 1: rec[k][3] = f
                else:
                    if k in rec: spans.append(dict(id=k, text=rec[k][0], box=rec[k][1], f0=rec[k][2], f1=rec[k][3]))
                    rec[k] = [r['text'], box, f, f]
    for k, v in rec.items(): spans.append(dict(id=k, text=v[0], box=v[1], f0=v[2], f1=v[3]))
    json.dump(dict(fps=FPS, dur=DUR, spans=spans), open('texts.json', 'w'), ensure_ascii=False)
    print(outp, len(spans), 'text spans')


if __name__ == '__main__':
    main()
