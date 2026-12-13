// Every shot of SILENT NIGHT.
import { W, H, C, INK, G, shape, ink, P, room, text, star4, burst, rays, clamp, lerp, mulberry } from './toon.js';
import * as F from './family.js';
import { ss, eo, ei, back, seg } from '/core/lib.js';
import { SHOTS, LINES, TEXT, SHOT, DUR, SCENES } from './timeline.js';
export { SHOTS, LINES, TEXT, SHOT, DUR, SCENES };
const sin = Math.sin, cos = Math.cos;

export const OV = {};
const view = (c, x, y, z = 1, r = 0) => { c.setTransform(1, 0, 0, 1, 0, 0); c.translate(W / 2, H / 2); c.scale(z, z); c.rotate(r); c.translate(-x, -y); };
const full = (c, col) => { c.fillStyle = col; c.fillRect(-4000, -4000, 10000, 10000); };
const FLOOR = 900;
const X = { gpa: 340, gma: 600, dad: 880, mom: 1150, kid: 1390, dog: 1590 };
const HY = k => F.headY(k, FLOOR);
const med = (n, title, t) => { OV.med = { n, title, k: clamp(t / .3), kicker: 'SUSPECT' }; };
// the living room. o: {gas, green, starDroop, wilt, open, t}
function set(c, o = {}) {
  room(c, C.sand, C.plumD, FLOOR);
  c.fillStyle = 'rgba(160,110,60,.25)'; for (let x = -400; x < 2400; x += 90) c.fillRect(x, -400, 40, FLOOR + 400);   // wallpaper stripes
  F.window_(c, 760, 170, 400, 330, o.open || 0, G.t);
  F.wreath(c, 380, 300, 80, o.wilt || 0);
  F.piano(c, 60, FLOOR, .85);
  F.candle(c, -20, FLOOR - 340, .45, { green: o.green, out: o.out }); F.candle(c, 140, FLOOR - 340, .45, { green: o.green, out: o.out });
  F.tree(c, 1800, FLOOR, .95, o.droop || 0, G.t);
  for (const [x, col] of [[1460, C.tomato], [1560, C.pine]]) F.stocking(c, x, 330, .8, col);
}
// the line-up. P: per-member overrides; base: shared overrides
function family(c, base = {}, P = {}) {
  const b = k => ({ ...base, ...(P[k] || {}) });
  F.member(c, { k: 'gpa', x: X.gpa, y: FLOOR, ...b('gpa') }); F.member(c, { k: 'gma', x: X.gma, y: FLOOR, ...b('gma') });
  F.member(c, { k: 'dad', x: X.dad, y: FLOOR, hat: true, ...b('dad') }); F.member(c, { k: 'mom', x: X.mom, y: FLOOR, ...b('mom') });
  F.member(c, { k: 'kid', x: X.kid, y: FLOOR, ...b('kid') }); const d = b('dog'); F.dog(c, { x: X.dog, y: FLOOR, s: .8, ...d });
}
const sing = t => (Math.floor(t * 2.2) % 3 === 2 ? 'o' : 'sing');
const singing = (t, extra = {}) => ({ mouth: sing(t), look: [0, -.4], ...extra });
const wide = (c, t, z = .92, y = 600) => view(c, 960, y, z);
const close = (c, k, z = 2.6, dx = 0) => view(c, X[k] + dx, k === 'dog' ? FLOOR - 220 * .8 + 20 : HY(k) + 40, z);
const shake = (k) => [sin(G.tick * 2.7) * k, cos(G.tick * 3.1) * k];
const eyeCU = (c, k, o) => { view(c, X[k], (k === 'dog' ? FLOOR - 180 : HY(k)) - 6, 5.2); full(c, C.sand); set(c); family(c, { mouth: 'tight' }, { [k]: o }); };
const order = ['gpa', 'gma', 'dad', 'mom', 'kid'];

export const SH = {
  // ---------- OPEN: the carol
  A1: (c, t) => { view(c, 960, 520, 1); full(c, C.berry); rays(c, 960, 380, 1100, C.mustard, .14, t * .15); F.candle(c, 960, 960, 2.6, { bend: sin(t * 3) * .05 }); },
  A2: (c, t) => { wide(c, t, lerp(.88, .93, t / 2.2)); set(c); family(c, singing(t), { gma: { mouth: sing(t), serene: true }, dog: { look: [0, -1], mouth: 'smile' } }); },
  A3: (c, t) => { close(c, 'dad', 2.4); set(c); family(c, singing(t), { dad: { mouth: 'sing', look: [0, -1] } }); },
  A4: (c, t) => { close(c, 'gma', 2.6); set(c); family(c, singing(t), { gma: { mouth: 'sing', serene: true } }); },
  A5: (c, t) => { close(c, 'kid', 2.6); set(c); family(c, singing(t), { kid: { mouth: 'sing', look: [1, -.5] } }); },
  A6: (c, t) => { close(c, 'dog', 2.6); set(c); family(c, singing(t), { dog: { look: [0, -1], ears: t > .35 ? 1 : 0, mouth: 'smile' } }); },
  // smash: the flame bends flat, then a held, frozen wide
  A7: (c, t) => { const [sx, sy] = shake(14); view(c, 960 + sx, 520 + sy, 1, .03); full(c, C.berry); F.candle(c, 960, 960, 2.6, { bend: -1.2 * eo(clamp(t / .1)) }); OV.flash = .25 * (1 - t / .4); },
  A8: (c, t) => { wide(c, t, .92); set(c); family(c, { mouth: 'o', wide: true, look: [0, 0] }, { gma: { mouth: 'sing', serene: true }, dog: { ears: 1, wide: true, mouth: 'o' } }); },
  // ---------- FREEZE: eyes, title
  ...Object.fromEntries(order.map((k, i) => ['B' + (i + 1), (c, t) => eyeCU(c, k, { look: [i % 2 ? 1 : -1, 0], wide: true, worry: .5 })])),
  B6: (c, t) => eyeCU(c, 'dog', { look: [t < .25 ? -1 : 1, 0], wide: true, worry: 1 }),
  B7: (c, t) => { wide(c, t, lerp(.92, .98, t / 4)); set(c); family(c, { mouth: 'tight', look: [Math.floor(t * 1.5) % 2 ? 1 : -1, 0], worry: .5 }, { gma: { mouth: 'smile', serene: true }, dog: { ears: 1, mouth: 'flat' } });
    OV.title = { k: back(clamp(t / .4)) }; },
  // ---------- SUSPECTS
  C1: (c, t) => { close(c, 'dad', 1.7, 80); set(c); family(c, { mouth: 'tight' }, { dad: { mouth: 'tight', look: [-1, 0], worry: .4, sweat: t > 1.6 } }); med(1, 'DAD', t); },
  C1i: (c, t) => { view(c, 960, 540, 1); full(c, C.pine); rays(c, 960, 520, 1100, C.lime, .15, t * .2); F.sprouts(c, 960, 700, 2.4); text(c, '×3', 1460, 300, { size: 140, fill: C.cream, plate: C.berry }); },
  C1r: (c, t) => { close(c, 'dad', 2.4); set(c); family(c, { mouth: 'tight' }, { dad: { mouth: 'wobble', look: [sin(t * 22) > 0 ? -1 : 1, 0], worry: 1, sweat: true, flush: 1, x: X.dad + sin(t * 22) * 10 } }); },
  C2: (c, t) => { close(c, 'gpa', 1.7, 80); set(c); family(c, { mouth: 'tight' }, { gpa: { mouth: 'flat', look: [0, -1] } }); med(2, 'GRANDPA', t); },
  C2i: (c, t) => { view(c, 960, 540, 1); full(c, C.mustard); rays(c, 960, 520, 1100, C.cream, .2, t * .2); F.hearingAid(c, 960, 520, 2.4, t < .5 ? 1 : 0); },
  C2r: (c, t) => { close(c, 'gpa', 2.4); set(c); family(c, { mouth: 'tight' }, { gpa: { mouth: 'o', look: [1, -.4], worry: .6, cup: true, hr: [70, -400] , hrp: 'open' } }); },
  C3: (c, t) => { close(c, 'kid', 2.0, 80); set(c); family(c, { mouth: 'tight' }, { kid: { mouth: 'smile', look: [1, -1] } }); med(3, 'ZARA, AGE 8', t); },
  C3i: (c, t) => { view(c, 960, 540, 1); full(c, C.tomato); rays(c, 960, 520, 1100, C.coral, .25, t * .2); F.cushion(c, 900, 600 - eo(clamp(t / .3)) * 60, 2.2, t > .55); },
  C3r: (c, t) => { close(c, 'kid', 2.2); set(c); family(c, { mouth: 'tight' }, { kid: { mouth: 'grin', look: [0, 0], hl: [-90, -330], hr: [90, -330], hlp: 'open', hrp: 'open' } }); },
  C4: (c, t) => { close(c, 'dog', 2.0, 80); set(c); family(c, { mouth: 'tight' }, { dog: { mouth: 'smile', look: [-1, 0] } }); med(4, 'BISCUIT', t); },
  C4i: (c, t) => { view(c, 1660, 820, 3); set(c); family(c, {}, { dog: { t, wag: 4 } }); },
  C4r: (c, t) => { close(c, 'dog', 2.6); set(c); family(c, { mouth: 'tight' }, { dog: { paws: true, wide: true, worry: 1, look: [0, 0] } }); },
  // ---------- CHAOS
  D1: (c, t) => { wide(c, t, .92); set(c); family(c, { mouth: 'tight', worry: .8, look: [1, -.3] }, { gma: { serene: true, mouth: 'smile' }, dog: { paws: true } }); F.cloud(c, lerp(-200, 700, t / 1.6), 470, 1.4, .85, t); },
  D2: (c, t) => { view(c, 60, FLOOR - 420, 3.4); set(c, { green: 1 }); F.cloud(c, 60, FLOOR - 380, 1.2, .55, t); },
  D3: (c, t) => { view(c, 60, FLOOR - 420, 3.4); set(c, { out: 1 }); F.cloud(c, 60, FLOOR - 380, 1.2, .55, t); },
  D4: (c, t) => { view(c, 380, 330, 3); set(c, { out: 1, wilt: ss(t / .5) }); F.cloud(c, 380, 330, .9, .4, t); },
  D5: (c, t) => { view(c, 1800, 300, 2.6); set(c, { out: 1, wilt: 1, droop: eo(clamp(t / .4)) }); F.cloud(c, 1700, 400, 1, .45, t); },
  // pointing montage: each one points at the next, hard cuts, colour blocks
  ...Object.fromEntries([['gpa', 'dad', C.mustard], ['dad', 'gpa', C.berry], ['mom', 'dad', C.teal], ['dad', 'kid', C.coral], ['kid', 'dog', C.tomato], ['gpa', 'kid', C.plum], ['kid', 'dad', C.pine], ['mom', 'gpa', C.olive]].map(([k, at, col], i) =>
    ['D6' + 'abcdefgh'[i], (c, t) => { const dir = X[at] > X[k] ? 1 : -1; view(c, X[k] + dir * 60, HY(k) + 60, 2.2, dir * .06); full(c, col); burst(c, X[k], HY(k), 120, 480, 12, C.cream, t);
      F.member(c, { k, x: X[k], y: FLOOR, mouth: i % 2 ? 'o' : 'frown', angry: 1, look: [dir, 0], hat: k === 'dad', hr: dir > 0 ? [200, -300 * (k === 'kid' ? .72 : 1)] : undefined, hrp: 'point', hl: dir < 0 ? [-200, -300 * (k === 'kid' ? .72 : 1)] : undefined, hlp: 'point', hlr: Math.PI, flip: false }); }])),
  D14: (c, t) => { const [sx, sy] = shake(t < .2 ? 8 : 0); view(c, 960 + sx, 600 + sy, .92); set(c, { out: 1, wilt: 1, droop: 1 });
    const pt = (k) => ({ angry: 1, mouth: 'frown', look: [1, 0], hr: [200, -260 * (k === 'kid' ? .72 : 1)], hrp: 'point', hl: [-40, -210] });
    family(c, {}, { gpa: pt('gpa'), gma: { serene: true, mouth: 'smile' }, dad: pt('dad'), mom: pt('mom'), kid: pt('kid'), dog: { wide: true, worry: 1, mouth: 'o', ears: 1 } }); F.cloud(c, 960, 480, 1.8, .35, t); },
  D15: (c, t) => { close(c, 'dog', 2.6); set(c, { out: 1, wilt: 1, droop: 1 }); family(c, {}, { dog: { look: [-1, -.2], mouth: 'tight', squint: true, worry: -.4 } }); },
  D16: (c, t) => { const [sx, sy] = shake(t < .15 ? 16 : 0); view(c, 60 + sx, FLOOR - 160 + sy, 2.8, -.05); set(c, { out: 1 }); F.glove(c, 80, FLOOR - 230 + (1 - eo(clamp(t / .08))) * -200, 60, 0, 'fist'); OV.flash = t < .1 ? .4 : 0;
    if (t > .06) burst(c, 80, FLOOR - 200, 60, 160, 10, C.mustard, 0); },
  D17: (c, t) => { close(c, 'mom', 2.3); set(c, { out: 1, wilt: 1, droop: 1 }); family(c, { worry: .6, mouth: 'tight', look: [1, 0] }, { mom: { angry: 1, mouth: 'flat', look: [0, 0], squint: true } }); },
  D18: (c, t) => { wide(c, t, .92); set(c, { out: 1, wilt: 1, droop: 1, open: eo(clamp(t / .4)) }); family(c, { mouth: 'tight', look: [0, -.6] }, { gma: { serene: true, mouth: 'smile' }, mom: { hl: [-120, -420], hr: [120, -420], hlp: 'open', hrp: 'open' } });
    F.cloud(c, lerp(960, 960, t), lerp(480, -300, ei(clamp(t / 1.6))), lerp(1.8, .4, t / 2.2), .5, t);
    c.fillStyle = C.snow; const r = mulberry(3); for (let k = 0; k < 70; k++) { const x = 960 + (r() - .5) * 2400 * clamp(t / 1.2), y = 340 + (r() - .5) * 900 * clamp(t / 1.2) + t * 100 * r(); c.beginPath(); c.arc(x, y, 4 + r() * 6, 0, 6.283); c.fill(); } },
  // ---------- ENCORE
  E1: (c, t) => { wide(c, t, lerp(.92, .96, t / 2)); set(c, { wilt: 1, droop: 1, open: .2 }); family(c, singing(t, { worry: .3 }), { gma: { mouth: sing(t), serene: true }, dog: { look: [0, -1], mouth: 'flat' } }); },
  E2: (c, t) => { close(c, 'gpa', 2.6); set(c, { wilt: 1, droop: 1 }); family(c, singing(t), { gpa: { mouth: 'sing', look: [0, -1] } }); },
  E3: (c, t) => { close(c, 'dad', 2.6); set(c, { wilt: 1, droop: 1 }); family(c, singing(t), { dad: { mouth: 'sing', look: [-.6, -.6], worry: .5 } }); },
  E4: (c, t) => { close(c, 'kid', 2.6); set(c, { wilt: 1, droop: 1 }); family(c, singing(t), { kid: { mouth: 'sing', look: [1, -1] } }); },
  E5: (c, t) => { wide(c, t, lerp(.96, 1.04, t / 1.6), 590); set(c, { wilt: 1, droop: 1, open: .2 }); family(c, { mouth: t < 1.25 ? 'sing' : 'o', look: [0, -.8], wide: t > 1.25 }, { gma: { mouth: 'sing', serene: true }, dog: { ears: t > 1.25 ? 1 : 0 } }); },
  E6: (c, t) => { wide(c, t, 1.04, 590); set(c, { wilt: 1, droop: 1, open: .2 }); family(c, { mouth: 'o', look: [0, 0], wide: true }, { gma: { mouth: 'sing', serene: true }, dog: { ears: 1, wide: true } }); },
  ...Object.fromEntries(['gpa', 'dad', 'mom', 'kid', 'dog'].map((k, i) => ['E7' + 'abcde'[i], (c, t) => eyeCU(c, k, { look: [X[k] > X.gma ? -1 : 1, 0], squint: true, angry: .6 })])),
  E8: (c, t) => { close(c, 'gma', lerp(2.2, 2.6, t / 2.6)); set(c, { wilt: 1, droop: 1 }); family(c, { mouth: 'tight', look: [-1, 0], squint: true }, { gpa: { look: [1, 0], squint: true }, gma: { mouth: sing(t), serene: true } }); },
  // ---------- GRANDMA
  F1: (c, t) => { view(c, X.gma, HY('gma') + 20, 4.2); full(c, C.sand); set(c); family(c, {}, { gma: { mouth: 'smile', wink: t > .1 && t < .9, look: [0, 0] } }); if (t > .1 && t < .5) star4(c, X.gma + 60, HY('gma') - 60, 40 * back(clamp((t - .1) / .2)), t, C.mustard); },
  F2: (c, t) => { wide(c, t, .92); set(c, { wilt: 1, droop: 1, open: .2 });
    family(c, { mouth: 'tight', squint: true }, { gpa: { look: [1, 0] }, gma: { mouth: sing(t), serene: true }, dad: { look: [-1, 0] }, mom: { look: [-1, 0] }, kid: { look: [-1, 0] }, dog: { look: [-1, 0] } }); },
  F3: (c, t) => { wide(c, t, .92); set(c, { wilt: 1, droop: 1, open: .2 }); family(c, { mouth: 'tight', squint: true, look: [-1, 0] }, { gpa: { look: [1, 0] }, gma: { mouth: sing(t), serene: true } });
    OV.iris = [X.gma, HY('gma'), 1 - ss(clamp((t - .1) / 1.8))]; },
  F4: (c, t) => { view(c, 960, 540, 1); full(c, C.berry); rays(c, 960, 540, 1200, C.mustard, .12, t * .1);
    const r = mulberry(6); c.fillStyle = C.snow; for (let k = 0; k < 60; k++) { c.beginPath(); c.arc(r() * 1920, (r() * 1080 + t * 80 * (1 + r())) % 1080, 3 + r() * 5, 0, 6.283); c.fill(); }
    const k = back(clamp(t / .4)); c.save(); c.translate(960, 520); c.scale(k, k);
    text(c, 'merry', 0, -110, { font: 'Oleo Script', weight: 700, size: 100, fill: C.mustard, plate: INK });
    text(c, 'CHRISTMAS', 0, 40, { size: 170, fill: C.cream, plate: INK, track: 6 }); c.restore(); },
};
