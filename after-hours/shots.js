// Timeline + every shot. 120 bpm, 0.5 s beats; each 5 s block (10 beats) is one step up in intensity.
import { W, H, C, INK, G, shape, shadow, ink, P, room, text, star4, burst, rays, clamp, lerp, mulberry } from './toon.js';
import * as K from './chars.js';
import { ss, eo, ei, back, seg } from '/core/lib.js';
const sin = Math.sin, cos = Math.cos;

import { SHOTS, LINES, TEXT, SHOT, DUR, BLOCKS } from './timeline.js';
export { SHOTS, LINES, TEXT, SHOT, DUR, BLOCKS };
// ---------- shared ----------
export const OV = { dark: 0, beam: null, flash: 0, med: null, title: null };
const view = (c, x, y, z = 1, r = 0) => { c.setTransform(1, 0, 0, 1, 0, 0); c.translate(W / 2, H / 2); c.scale(z, z); c.rotate(r); c.translate(-x, -y); };
const shake = (k) => [sin(G.tick * 2.7) * k, cos(G.tick * 3.1) * k];
// wall/floor per block: warm → cold → plum as the night tightens
const GROUND = { 1: [C.tealD, C.navy], 2: [C.powder, C.teal], 3: [C.powder, C.teal], 4: [C.teal, C.tealD], 5: [C.teal, C.tealD], 6: [C.tealD, C.navy], 7: [C.tealD, C.navy],
  8: [C.plum, C.plumD], 9: [C.plum, C.plumD], 10: [C.plumD, C.navyD], 11: [C.navyD, C.navyD], 12: [C.navy, C.navyD], 13: [C.oat, C.sand], 14: [C.navy, C.navyD] };
const ground = (c, b, hy = 760) => room(c, ...GROUND[b], hy);
const boyDesk = (c, t, o = {}) => { K.person(c, { who: 'boy', x: 960, y: 600, s: 1.15, pose: 'sit', hl: [-120, 30], hr: [120, 30], ...o }); K.desk(c, 960, 640, 640); K.lamp(c, 760, 616, o.lampOn ?? 1, o.flick || 0); K.phone(c, 1150, 616, .7, 0, C.mustard); };
const full = (c, col) => { c.fillStyle = col; c.fillRect(-3000, -3000, 9000, 9000); };
const eyes = (c, b, look, o = {}) => { view(c, 960, 300, 3.2); ground(c, b); K.person(c, { who: 'boy', x: 960, y: 600, s: 1.15, pose: 'sit', look, worry: o.worry ?? .6, wide: o.wide, mouth: o.mouth || 'flat', sweat: o.sweat, hl: [-120, 30], hr: [120, 30] }); };
const med = (n, title, t, crack = 0) => { OV.med = { n, title, k: clamp(t / .3), crack }; };

export const SH = {
  // ---- 1 HOOK: fragments
  H1: (c, t) => { view(c, 960, 540, 1); full(c, C.tealD); rays(c, 960, 540, 900, C.powder, .15, t * .2); K.clock(c, 960, 540, 330, 58, 40 + t * 2); },
  H2: (c, t) => eyes(c, 1, [t < .25 ? -1 : 1, 0]),
  H3: (c, t) => { view(c, 960, 160, 2.6); ground(c, 1); K.elevator(c, 960, 760, 0, lerp(.95, .8, ss(t))); },
  H4: (c, t) => { view(c, 820, 450, 2.4); ground(c, 1); K.lamp(c, 760, 616, 1, G.tick % 3 === 0 ? .8 : 0); },
  H5: (c, t) => { view(c, 960, 640, 2.2, .04); full(c, C.navy); for (const sx of [-1, 1]) { const up = (Math.floor(t * 4) + (sx > 0 ? 1 : 0)) % 2 ? -26 : 0;
    shape(c, P.rect(960 + sx * 70 - 22, 420, 44, 200), C.navy); shape(c, P.ell(960 + sx * 70, 640 + up, 60, 26, sx * -.2 * (up ? 1 : 0)), INK, { lw: 2 }); } },
  H6: (c, t) => eyes(c, 1, [0, -.5], { wide: true, worry: 1, mouth: 'o' }),
  H7: (c, t) => { view(c, 1240, 480, 3.2); ground(c, 1); K.elevator(c, 960, 760, 0, .8, 1); OV.flash = Math.max(0, .6 - t * 2); },
  // ---- 2 title over Yusuf
  T1: (c, t) => { view(c, 960, 520, lerp(1.0, 1.06, t / 5)); ground(c, 2); K.clock(c, 1500, 220, 80, 58, 50 + t); boyDesk(c, t, { look: [sin(t * 1.3) * .6, 0], blink: (t % 2.3) < .12, mouth: 'flat' });
    OV.title = { k: back(clamp(t / .4)) }; },
  // ---- 3 the office, father leaves
  W1: (c, t) => { view(c, 960, 520, .8); ground(c, 3, 720); K.lightRow(c, 200, 1720, 80); K.deskRow(c, 700, .75, C.teal, 6, 160, 320); K.elevator(c, 1500, 720, 1, .1);
    const x = lerp(700, 1420, ss(t / 2.5)); K.cart(c, x + 160, 720, .7); K.person(c, { who: 'dad', x, y: 720, s: .85, flip: true, hl: [-90, -140], hr: [80, -150], look: [1, 0], mouth: 'smile' }); },
  W2: (c, t) => { view(c, 960, 700, 3); ground(c, 3, 720); K.cart(c, 960 + t * 160, 760, 1); },
  W3: (c, t) => { view(c, 1500, 420, 1.35); ground(c, 3, 720); const o = 1 - ss(seg(t, .2, 1.3)); K.elevator(c, 1500, 720, o, .1);
    c.save(); c.beginPath(); c.rect(1500 - 190 * o - 5, 100, 380 * o + 10, 700); c.clip(); K.person(c, { who: 'dad', x: 1500, y: 720, s: .85, hr: [70, -380 + sin(t * 14) * 20], hrr: .3, mouth: 'smile' }); c.restore(); },
  W4: (c, t) => { view(c, 1040, 420, 2.6); ground(c, 3); K.person(c, { who: 'boy', x: 960, y: 600, s: 1.15, pose: 'sit', hl: [-120, 30], hr: [130, -150 + sin(t * 18) * 14], mouth: 'smile', look: [1, 0] }); K.desk(c, 960, 640, 640); },
  // ---- 4 rule one
  R1: (c, t) => { view(c, 960, 540, lerp(1, 1.05, t / 2.5)); ground(c, 4); K.clock(c, 1500, 220, 80, 59, t * 4); boyDesk(c, t, { look: [0, 0], worry: .3 }); med(1, 'STAY AT THE DESK', t); },
  R1b: (c, t) => { view(c, 960, 540, 1); full(c, C.teal); K.clock(c, 960, 540, 380, 59, 10 + Math.floor(t * 2)); },
  R1c: (c, t) => eyes(c, 4, [-1, 0], { worry: .7 }), R1d: (c, t) => eyes(c, 4, [1, 0], { worry: .8 }),
  R1e: (c, t) => { view(c, 960, 640, 2.4); ground(c, 4); K.desk(c, 960, 640, 640); K.glove(c, 760, 620, 50, -.2, 'fist'); K.glove(c, 1160, 620, 50, .2, 'fist'); },
  // ---- 5 rule two
  R2: (c, t) => { view(c, 960, 460, 1.1); ground(c, 5); K.elevator(c, 960, 760, 0, .1); med(2, 'NEVER TOUCH THE ELEVATOR', t); },
  R2b: (c, t) => { view(c, 960, 540, 1); full(c, C.tealD); shape(c, P.ell(960, 520, 360, 360), C.powder, { lw: 8 }); K.phone(c, 960, 640, 1.8, t < .7 ? 1 : 0, C.tomato); },
  R2c: (c, t) => { view(c, 960, 380, 2.4); ground(c, 5); K.person(c, { who: 'boy', x: 960, y: 600, s: 1.15, pose: 'sit', look: [1, -.3], worry: 1, wide: true, mouth: 'o', hl: [-120, 30], hr: [120, 30] }); },
  R2d: (c, t) => { view(c, 960, 540, .9); ground(c, 5, 700); K.deskRow(c, 680, .8, C.teal, 6, 160, 330); OV.dark = .25; },
  // ---- 6 rule three
  R3: (c, t) => { view(c, 960, 360, 1); ground(c, 6); K.lightRow(c, 300, 1620, 120, [1, 1, 1, 1, 1]); K.deskRow(c, 800, .75, C.teal, 6, 160, 320); med(3, 'IF THE LIGHTS GO OUT, COUNT TO TEN', t); },
  R3b: (c, t) => { view(c, 960, 150, 3); ground(c, 6); K.lightRow(c, 960, 2000, 120, [G.tick % 2, 1]); OV.dark = G.tick % 2 ? .4 : 0; },
  R3c: (c, t) => { view(c, 960, 360, .9); ground(c, 6); const n = Math.floor(t / .3); K.lightRow(c, 300, 1620, 120, [0, 1, 2, 3, 4].map(k => k < 4 - n + 1 ? 1 : 0)); K.deskRow(c, 800, .75, C.teal, 6, 160, 320); OV.dark = .15 + n * .1; },
  R3d: (c, t) => { eyes(c, 6, [0, .3], { worry: 1, sweat: true, mouth: 'wobble' }); OV.dark = .45; },
  // ---- 7 montage
  M1: (c, t) => { view(c, 960, 540, 1); full(c, C.olive); K.typewriter(c, 960, 760, 2, t); OV.dark = .4; },
  M2: (c, t) => { view(c, 960, 540, 1); full(c, C.tealD); const r = mulberry(3); for (let k = 0; k < 9; k++) K.paper(c, r() * 1920 + t * 600 * r(), r() * 1080 - t * 300, r() * 3 + t * 4, 1.2); OV.dark = .35; },
  M3: (c, t) => { view(c, 960, 540, 1); full(c, C.teal); K.cooler(c, 960, 980, 1.8, t); OV.dark = .4; },
  M4: (c, t) => { view(c, 960, 540, 1); full(c, C.plumD); K.fan(c, 960, 480, 2.2, t * 30); OV.dark = .3; },
  M5: (c, t) => { view(c, 960, 540, 1); full(c, C.navy); K.moon(c, 1400, 260, 90); K.city(c, 0, 1920, 1080, .3, 7); shape(c, P.blob([[200, 0], [520 + sin(t * 20) * 80, 300], [400 + sin(t * 20) * 120, 1080], [200, 1080]]), C.tomato); OV.dark = .3; },
  M6: (c, t) => { view(c, 960, 540, 1); full(c, C.plum); c.save(); c.globalAlpha = .7; K.person(c, { who: 'dad', x: 900 + t * 300, y: 1300, s: 3.2, back: true }); c.restore(); OV.dark = .5; },
  M7: (c, t) => eyes(c, 7, [-1, -.3], { worry: 1, wide: true, mouth: 'wobble' }),
  M8: (c, t) => { view(c, 960, 540, 1.2); full(c, C.tealD); K.clock(c, 960, 540, 340, 59, 50 + t * 20); },
  M9: (c, t) => { view(c, 960, 540, 1); full(c, C.tealD); const r = mulberry(8); for (let k = 0; k < 14; k++) K.paper(c, r() * 1920 - t * 800 * r(), r() * 1080 + t * 200, r() * 3 - t * 5, 1); OV.dark = .4; },
  M10: (c, t) => { view(c, 960, 640, 2.4); ground(c, 7); K.desk(c, 960, 640, 640); K.glove(c, 760, 620, 50, -.4, 'fist'); K.glove(c, 1160, 620, 50, .4, 'fist'); OV.dark = .4; },
  // ---- 8 every phone rings; he breaks rule one
  X1: (c, t) => { const [sx, sy] = shake(6); view(c, 960 + sx, 540 + sy, .85); ground(c, 8, 700); for (let r = 0; r < 3; r++) for (let k = 0; k < 6; k++) K.phone(c, 200 + k * 300 + r * 60, 420 + r * 220, .7, 1, k % 2 ? C.tomato : C.mustard); OV.dark = .3; },
  X2: (c, t) => { view(c, 960, 540, 1); full(c, C.mustard); K.phone(c, 960, 700, 2.4, 1, C.tomato); },
  X3: (c, t) => { view(c, 960, 540, 1, -.1); full(c, C.tomato); K.phone(c, 900, 760, 2.8, 1, C.mustard); },
  X4: (c, t) => { view(c, 960, 540, 1, .12); full(c, C.plum); K.phone(c, 1000, 760, 3.2, 1, C.coral); },
  X5: (c, t) => { view(c, 960, 380, 2.6); ground(c, 8); K.person(c, { who: 'boy', x: 960, y: 600, s: 1.15, pose: 'sit', look: [0, 0], worry: 1, wide: true, mouth: 'o', hl: [-150, -150], hr: [150, -150] }); },
  X6: (c, t) => { view(c, 960, 500, 1.1); ground(c, 8); K.person(c, { who: 'boy', x: 960, y: 760 - eo(t / .3) * 60, s: 1.1, look: [1, 0], worry: 1, wide: true, mouth: 'o', hl: [-140, -330], hr: [140, -330] }); K.desk(c, 960, 700, 640); OV.dark = .25; },
  X7: (c, t) => { view(c, 960, 540, 1); ground(c, 8); K.desk(c, 960, 640, 640); K.lamp(c, 760, 616, 1); OV.dark = .25; med(1, 'STAY AT THE DESK', 1, ss(clamp(t / .2))); },
  X8: (c, t) => { const x = lerp(200, 1700, t / 1.5); view(c, x, 540, 1); ground(c, 8); K.deskRow(c, 700, .75, C.plum, 9, -200, 340); K.runner(c, { x, y: 800, s: 1, t, worry: true }); OV.dark = .3; },
  // ---- 9 the elevator
  E1: (c, t) => { view(c, 960, 540, 1); full(c, C.greyD); shape(c, P.ell(1000, 540, 120, 120), t > .15 ? '#ffe680' : C.oat, { lw: 6 }); K.glove(c, lerp(1500, 1080, eo(clamp(t / .15))), 560, 120, -1.5); },
  E2: (c, t) => { view(c, 960, 100, 3.4); ground(c, 9); K.elevator(c, 960, 760, 0, (t * 3) % 1); },
  E3: (c, t) => { view(c, 960, 460, 1.1); ground(c, 9); K.elevator(c, 960, 760, ss(seg(t, .2, 1.2)), .5, t < .3 ? 1 : 0); OV.dark = .4; },
  E4: (c, t) => { view(c, 960, 460, 1.1); ground(c, 9); K.elevator(c, 960, 760, 1, .5); OV.dark = .45; med(2, 'NEVER TOUCH THE ELEVATOR', 1, ss(clamp(t / .2))); },
  E5: (c, t) => { view(c, 960, 460, 1.1); ground(c, 9); K.elevator(c, 960, 760, 1, .5); c.save(); c.globalAlpha = 1; K.person(c, { who: 'boy', x: 960, y: 760, s: .9 - t * .15, back: true, handsShow: true, hl: [-90, -150], hr: [90, -150] }); c.restore(); OV.dark = .5; },
  // ---- 10 corridor jump cuts, the shadow
  ...Object.fromEntries([1, 2, 3, 4].map(k => ['C' + k, (c, t) => { view(c, 960, 540, 1); ground(c, 10, 640);
    for (let j = 0; j < 6; j++) { const x = 960 + (j % 2 ? 1 : -1) * (560 - j * 60), w = 120 - j * 14; shape(c, P.rect(x - w / 2, 640 - 380 + j * 40, w, 380 - j * 40), C.plum, { lw: 3 }); }
    K.runner(c, { x: 960 + (k % 2 ? -120 : 120), y: 980 - k * 70, s: 1.25 - k * .2, t: t + k, f: k % 2 ? 1 : -1, worry: true }); OV.dark = .45 + k * .04; }])),
  C5: (c, t) => { view(c, 960, 540, 1); full(c, C.plum); c.save(); c.globalAlpha = .85; const s = lerp(1.2, 2.6, ei(t)); c.fillStyle = C.plumD; c.translate(960, 1080); c.scale(s, s);
    c.beginPath(); c.rect(-60, -560, 120, 560); c.rect(-200, -200, 280, 180); c.moveTo(90, -900); c.lineTo(140, -520); c.lineTo(110, -520); c.fill(); c.restore(); OV.dark = .5; },
  C6: (c, t) => { eyes(c, 10, [0, 0], { worry: 1, wide: true, mouth: 'o', sweat: true }); OV.dark = .5; },
  C7: (c, t) => { view(c, 960, 540, 1); full(c, C.plumD); c.fillStyle = INK; c.globalAlpha = .9; c.beginPath(); c.ellipse(960, 400, 500, 900, 0, 0, 6.283); c.fill(); c.globalAlpha = 1; OV.dark = .5; },
  C8: (c, t) => { eyes(c, 10, [0, 0], { worry: 1, wide: true, mouth: 'wobble', sweat: true }); OV.dark = .55; },
  C9: (c, t) => { view(c, 960, 540, 1); full(c, INK); burst(c, 960, 540, 200, 520, 14, C.tomato, t * 2); OV.dark = .3; },
  C10: (c, t) => { const [sx, sy] = shake(t < .2 ? 10 : 0); view(c, 960 + sx, 520 + sy, 1.3); full(c, C.plum); shape(c, P.rect(-200, 700, 2400, 500), C.plumD);
    K.person(c, { who: 'boy', x: 960, y: 820, s: 1.1, look: [0, 0], worry: 1, wide: true, mouth: 'wobble', hl: [-140, -60], hr: [140, -60], sweat: true }); OV.dark = .55; },
  // ---- 11 lights out, counting
  D1: (c, t) => { view(c, 960, 540, 1); full(c, C.navyD); OV.dark = .97; },
  ...Object.fromEntries(Array.from({ length: 10 }, (_, k) => ['D' + (k + 2), (c, t) => { view(c, 960, 540, 1); full(c, C.navyD);
    const r = 130 + k * 10; shape(c, P.ell(960, 500, r * back(clamp(t / .15)), r * back(clamp(t / .15))), k === 9 ? C.mustard : INK, { lw: 6 });
    text(c, String(k + 1), 960, 512, { size: 150, fill: C.cream, plate: k === 9 ? C.tomato : C.plum }); }])),
  D12: (c, t) => { view(c, 960, 540, 1); full(c, C.navyD); OV.dark = .97; },
  // ---- 12 the flashlight
  F1: (c, t) => { view(c, 960, 540, 1.1); ground(c, 12, 700); shape(c, P.rect(-200, 700, 2400, 500), C.navyD);
    K.person(c, { who: 'boy', x: 960, y: 760, s: 1.1, look: [1, 0], worry: 1, wide: true, mouth: 'o', hl: [-110, -200], hr: [110, -200], sweat: true });
    const bx = lerp(1700, 960, eo(clamp(t / 1.2))), by = lerp(300, 420, eo(clamp(t / 1.2))); OV.dark = .93; OV.beam = [(bx - 960) * 1.1 + 960, (by - 540) * 1.1 + 540, 330]; },
  F2: (c, t) => { view(c, 960, 540, 1); full(c, C.navy); K.flashlight(c, 900, 560, 3, -.2); rays(c, 1200, 500, 900, '#fff3b0', .25); OV.dark = .5; },
  F3: (c, t) => { view(c, 960, 520, 1.1); ground(c, 12, 760); K.person(c, { who: 'dad', x: 1250, y: 760, s: .95, pose: 'kneel', look: [-1, 0], worry: .8, mouth: 'o', hl: [-140, -100], hr: [60, -60] });
    K.person(c, { who: 'boy', x: 780, y: 760, s: 1.05, look: [1, 0], worry: .6, wide: true, mouth: 'o', hl: [-100, -200], hr: [110, -200] }); OV.dark = .5; OV.beam = [960, 520, 900]; },
  // ---- 13 together
  G1: (c, t) => { view(c, 960, 480, lerp(1.25, 1.35, t / 2)); ground(c, 13);
    K.person(c, { who: 'boy', x: 960, y: 760, s: 1.05, blink: true, mouth: 'smile', worry: .2, hl: [-150, -230], hr: [150, -230] });
    K.person(c, { who: 'dad', x: 960, y: 820, s: .95, pose: 'kneel', back: true, hl: [-120, -330], hr: [120, -330], handsShow: true, armsBehind: false }); },
  G2: (c, t) => { view(c, 960, 500, 2.8); ground(c, 13); K.person(c, { who: 'dad', x: 960, y: 760, s: .95, pose: 'kneel', look: [t < .5 ? -1 : 1, 0], worry: 1, mouth: 'wobble', hl: [-120, -40], hr: [120, -40] }); },
  G3: (c, t) => { view(c, 960, 400, 2.6); ground(c, 13); K.person(c, { who: 'boy', x: 960, y: 760, s: 1.05, look: [0, -.6], mouth: 'smile', worry: .1, hl: [-100, -60], hr: [100, -60] });
    K.glove(c, 960 + sin(t * 3) * 10, 290, 40, 3.14); },
  G4: (c, t) => { view(c, 960, 540, 1.1); ground(c, 13); K.cart(c, 960, 800, 1.2); text(c, '★', 1260, 300 - t * 40, { size: 70, fill: C.mustard, plate: C.tomato }); },
  // ---- 14 the window
  Z1: (c, t) => { view(c, 960, 520, lerp(1, 1.08, t / 6.5)); full(c, C.navy); K.moon(c, 1500, 220, 70); K.city(c, 100, 1820, 780, .55, 11);
    shape(c, P.rect(100, 60, 1720, 720), null, { lw: 10 }); ink(c, P.line([[960, 60], [960, 780]]), 10); shape(c, P.rect(0, 780, 1920, 400), C.plumD);
    K.person(c, { who: 'dad', x: 1110, y: 1000, s: .95, back: true }); K.person(c, { who: 'boy', x: 800, y: 1000, s: .8, back: true });
    if (t > .6) med(4, 'NOBODY IS BRAVE ALONE', t - .6); },
  Z2: (c, t) => { view(c, 960, 640, 1.08 + t * .02); full(c, C.navy); K.moon(c, 1500, 220, 70); K.city(c, 100, 1820, 780, .55, 11);
    shape(c, P.rect(100, 60, 1720, 720), null, { lw: 10 }); ink(c, P.line([[960, 60], [960, 780]]), 10); shape(c, P.rect(0, 780, 1920, 400), C.plumD);
    K.person(c, { who: 'dad', x: 1110, y: 1000, s: .95, back: true }); K.person(c, { who: 'boy', x: 800, y: 1000, s: .8, back: true });
    OV.iris = 1 - ss(seg(t, 1.0, 3.4)); OV.end = t > 3.4; },
};
