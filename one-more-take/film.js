// ONE MORE TAKE — the whole film as a function of time.
import { PAL, REG, setClock, shape, ink, plane, text, fit, ellipse, spline, rect, rrect, xform, move, star, sparkle, rays, starPts,
  clamp, lerp, seg, ss, eo, eio, back, TAU, twos, hash, paperFinish, kidney, boomerang, measure, path } from './engine/toon.js';
import { drawActor, drawCloth, drawPhone, C, armPts } from './engine/actor.js';
import { drawHand } from './engine/chars.js';

const W = 1920, H = 1080;
let D = {};
// ------------------------------------------------------------------ the script (voice id, start time)
export const SAY = [
  ['a_fraud', 2.0], ['d_believe', 13.6],
  ['d_ready', 76.0],
  ['a_uncle', 81.0], ['d_again', 91.6], ['a_uncle', 93.4, 4.6], ['d_again', 98.2], ['a_uncle', 99.6], ['d_need', 110.4], ['d_no', 115.0],
  ['d_tangible', 125.0], ['a_cool', 141.0], ['a_selvedge', 156.0], ['a_surat', 168.0], ['d_interesting', 189.0],
  ['d_mother', 198.0], ['a_surat2', 200.5], ['d_again', 207.0], ['a_surat2', 208.4], ['d_fight', 215.0], ['a_surat3', 217.0],
  ['a_getit', 243.0], ['d_moveon', 247.6],
  ['a_hundo', 254.0], ['a_andthen', 258.0], ['a_skirt', 263.6], ['a_fraud2', 270.0], ['d_believe', 281.2],
  ['a_ask', 292.0], ['a_howmany', 297.0], ['a_close', 304.0],
  ['d_ready', 322.4],
  ['a_salaam', 367.4], ['a_hogaya', 376.0], ['a_bara', 385.2],
  ['d_believe', 412.0],
];
const TEXT = {
  a_fraud: "Fraud? I'm a humble garment salesman, baby. And I paid you more than we agreed.",
  d_believe: "I don't believe you.", d_ready: "Whenever you're ready.",
  a_uncle: "If I'm wrong about this, Uncle, I promise you, I will sing any Frank Sinatra song you want. My way, your way, any which way.",
  d_again: 'Again.', d_need: 'You need something from this man.', d_no: 'What happens if he says no?',
  d_tangible: 'Use something real. Something you can touch.',
  a_cool: 'Cool against her bare skin, even in this heat. A synthetic could never.',
  a_selvedge: 'Irregular selvedges. Made on a hand loom… by delicate hands.',
  a_surat: 'My mother sold cloth for 30 years in Surat. Even now, all the suppliers know our family name there.',
  d_interesting: "That's interesting. Do that again.", d_mother: 'Think about your mother.',
  a_surat2: 'My mother sold cloth for 30 years in Surat.', d_fight: "Don't fight it.", a_surat3: 'My mother. 30 years.',
  a_getit: 'Did we get it?', d_moveon: "Let's move on.",
  a_hundo: 'And you earned every last hundo.', a_andthen: 'And then some.', a_skirt: 'So can I… get that skirt back?',
  a_fraud2: "Fraud? I'm a humble garment salesman, baby. And I paid you more than we agreed.",
  a_ask: 'Can I ask you something?', a_howmany: 'How many people have you seen for this part?', a_close: 'Am I even close?',
  a_salaam: 'Assalamualaikum, Ammi.', a_hogaya: 'Haan, Ammi. Ho gaya.\nYes, Mom. I got it.', a_bara: 'Haan. Bohat bara role hai.\nYes. It’s a very big role.',
};
export let DUR = 422;
export let EV = [], SRT = [];
let LINES = [];

export function setup(durs) {
  D = durs; LINES = SAY.map(([id, t, cut]) => ({ id, t, d: cut ?? D[id], txt: TEXT[id], dir: id.startsWith('d_') }));
  EV = []; SRT = [];
  for (const L of LINES) {
    EV.push({ t: L.t, type: 'voice', id: L.id, cut: L.d < D[L.id] - 0.05 ? L.d : undefined });
    if (L.dir) EV.push({ t: L.t - 0.12, type: 'spk' }); // the tiny speaker click before every "director" line
    SRT.push({ t0: L.t, t1: L.t + Math.max(1.8, L.d + 0.6), text: L.txt });
  }
  const sfx = (t, type, x = {}) => EV.push({ t, type, ...x });
  sfx(11.6, 'swallow'); sfx(17.4, 'cut'); sfx(18.2, 'scrape');
  sfx(25.2, 'hum'); sfx(27, 'door');
  [33, 38.5, 44, 49.5, 55, 60.5, 66].forEach((t, i) => sfx(t, 'stamp', { n: i }));
  sfx(35.0, 'rip'); [39.6, 40.4, 41.2, 42.0].forEach(t => sfx(t, 'squeak')); sfx(45.4, 'tick'); sfx(46.9, 'tick'); sfx(48.4, 'tick');
  sfx(51.2, 'sniff'); sfx(57.0, 'clasp'); [62, 62.5, 63, 63.5].forEach(t => sfx(t, 'pat')); sfx(67.4, 'buzz'); sfx(69.2, 'tap');
  sfx(72.4, 'chair');
  sfx(78.8, 'transform');
  sfx(91.2, 'clap'); sfx(97.9, 'clap');
  sfx(130, 'rustle'); sfx(135.2, 'zip'); sfx(137.4, 'cloth');
  sfx(147.5, 'cloth'); sfx(151.5, 'cloth');
  sfx(163.0, 'buzz'); sfx(164.6, 'buzz');
  sfx(179.2, 'silence'); sfx(203, 'sniff'); sfx(219.5, 'sniff'); sfx(226, 'sniff'); sfx(233, 'sob');
  sfx(260.5, 'buzz'); sfx(261.9, 'buzz');
  sfx(284.2, 'clasp'); sfx(288.4, 'cloth');
  sfx(312.0, 'wipe');
  sfx(326.2, 'key'); sfx(331.0, 'key'); sfx(338.4, 'key'); sfx(345.0, 'key');
  sfx(362.5, 'buzz'); sfx(364.0, 'buzz'); sfx(365.4, 'tap');
  sfx(390, 'cloth'); sfx(393.2, 'cloth'); sfx(400.2, 'hangup');
  sfx(410.4, 'key'); sfx(417.6, 'cut');
  EV.sort((a, b) => a.t - b.t);
  return { DUR, EV };
}

// ------------------------------------------------------------------ helpers
const speaking = (t, actor = true) => LINES.some(L => !L.dir === actor && t >= L.t && t <= L.t + L.d - 0.05);
const mouthOpen = t => speaking(t) ? 0.25 + 0.75 * hash(Math.floor(t * 12), 3) : 0;
const blinkAt = (t, seed = 1) => { const p = (t + hash(seed) * 4) % 4.3; return p < 0.12 ? 1 : 0; };
// the deterioration curve: 0 = in control, 1 = gone
function decay(t) {
  const K = [[0, 0.15], [24, 0.15], [80, 0], [110, 0.05], [124, 0.25], [168, 0.3], [178, 0.7], [197, 0.65], [217, 0.85], [243, 1], [252, 0.7], [270, 0.8], [312, 1], [368, 1]];
  for (let i = 1; i < K.length; i++) if (t < K[i][0]) return lerp(K[i - 1][1], K[i][1], ss(seg(t, K[i - 1][0], K[i][0])));
  return 1;
}
function camera(ctx, x, y, z, rot = 0) { ctx.translate(W / 2, H / 2); ctx.scale(z, z); ctx.rotate(rot); ctx.translate(-x, -y); }
function ground(ctx, wall, floor, hy = 760, o = {}) {
  plane(ctx, rect(-400, -400, W + 800, hy + 400), wall);
  plane(ctx, rect(-400, hy, W + 800, H - hy + 600), floor);
  ink(ctx, [[-400, hy], [W + 400, hy]], 4, { breaks: 0.3, seed: 7, taper: false });
}
function caption(ctx, t) {
  const L = LINES.filter(L => t >= L.t - 0.05 && t < L.t + Math.max(1.8, L.d + 0.6)).pop(); if (!L) return;
  const a = clamp((t - L.t + 0.05) / 0.18), out = clamp((L.t + Math.max(1.8, L.d + 0.6) - t) / 0.15), al = Math.min(a, out);
  const lines = L.txt.split('\n');
  const f = fit(ctx, lines[0], '500 {px}px Jost', 40, 1300, 2, 30);
  const rows = [...f.lines.map(s => [s, f.font, PAL.ink])];
  if (lines[1]) rows.push([lines[1], 'italic 500 32px Jost', PAL.inkSoft]);
  const bw = Math.max(...rows.map(r => measure(ctx, r[0], r[1]))) + 120, bh = rows.length * 50 + 34;
  const cx = W / 2, by = H - 60 - bh + (1 - eo(a)) * 18;
  ctx.save(); ctx.globalAlpha = al;
  const card = rrect(cx - bw / 2, by, bw, bh, 22);
  shape(ctx, card, { fill: L.dir ? '#C9D3DE' : PAL.paper, line: 3, seed: 900, grain: 0.15, breaks: 0.1 });
  if (L.dir) { // the speaker glyph: the clue in plain sight
    const sx = cx - bw / 2 + 40, sy = by + bh / 2;
    shape(ctx, [[sx - 12, sy - 8], [sx - 4, sy - 8], [sx + 8, sy - 18], [sx + 8, sy + 18], [sx - 4, sy + 8], [sx - 12, sy + 8]], { fill: PAL.ink, line: 0, seed: 901, grain: 0, off: [0, 0] });
    ink(ctx, spline([[sx + 16, sy - 10], [sx + 22, sy], [sx + 16, sy + 10]], false, 5), 2.6, { seed: 902 });
  } else {
    const r = twos(t) * 1.4;
    sparkle(ctx, cx - bw / 2 + 34, by + bh / 2, 16, { fill: PAL.coral, rot: r }); sparkle(ctx, cx + bw / 2 - 34, by + bh / 2, 16, { fill: PAL.coral, rot: -r });
  }
  rows.forEach(([s, font, col], i) => text(ctx, s, cx, by + 52 + i * 50, { font, fill: col, align: 'center' }));
  ctx.restore();
}
function medallion(ctx, x, y, r, label, a, fill = PAL.ink) {
  if (a <= 0) return; const k = back(clamp(a / 0.25), 2.4);
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  star(ctx, 0, 0, r * 1.35, { n: 12, inner: 0.78, fill: PAL.mustard, line: 0 });
  shape(ctx, ellipse(0, 0, r, r, 40), { fill, line: 3, seed: 600, grain: 0.2 });
  text(ctx, label, 0, r * 0.36, { font: `${Math.round(r * 1.05)}px Slab`, fill: PAL.paper, align: 'center', plate: PAL.coral });
  ctx.restore();
}
function tag(ctx, x, y, s, a) {
  if (a <= 0) return; const k = back(clamp(a / 0.25));
  ctx.save(); ctx.globalAlpha = clamp(a / 0.1);
  const font = '600 44px Jost', w = measure(ctx, s, font) + 110;
  ctx.translate(x, y); ctx.scale(k, k);
  shape(ctx, rrect(0, -44, w, 88, 16), { fill: PAL.paper, line: 3, seed: 610, grain: 0.15 });
  star(ctx, 42, 0, 18, { n: 5, inner: 0.45, fill: PAL.coral });
  text(ctx, s, 74, 15, { font, fill: PAL.ink });
  ctx.restore();
  return { x0: x, y0: y - 44, x1: x + w, y1: y + 44 };
}
// a round call-out: a circle window drawn at native scale (the style's close-up)
function callout(ctx, cx, cy, r, a, fill, drawIn) {
  if (a <= 0) return; const k = back(clamp(a / 0.3), 1.4);
  ctx.save(); ctx.translate(cx, cy); ctx.scale(k, k);
  shape(ctx, ellipse(8, 10, r, r, 64), { fill: 'rgba(43,36,32,0.25)', line: 0, grain: 0, off: [0, 0] });
  ctx.save(); path(ctx, ellipse(0, 0, r, r, 64)); ctx.clip();
  plane(ctx, rect(-r - 20, -r - 20, 2 * r + 40, 2 * r + 40), fill);
  drawIn(ctx); ctx.restore();
  ink(ctx, ellipse(0, 0, r, r, 64), 6, { closed: true, breaks: 0.12, seed: 620 });
  ctx.restore();
}
// whole-frame desaturation (colour leaves the room)
let BUF = null;
function desat(ctx, s) {
  if (s >= 0.999) return;
  if (!BUF) BUF = new OffscreenCanvas(W, H);
  const b = BUF.getContext('2d'); b.setTransform(1, 0, 0, 1, 0, 0); b.clearRect(0, 0, W, H); b.drawImage(ctx.canvas, 0, 0);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.filter = `saturate(${s}) sepia(${(1 - s) * 0.25})`; ctx.drawImage(BUF, 0, 0); ctx.restore();
}

// ------------------------------------------------------------------ the shots
// each: [t0, t1, fn(ctx, t, lt)]
const SHOTS = [];
const shot = (t0, t1, fn) => SHOTS.push([t0, t1, fn]);

// 1 — the hook: ECU, sweating, last take
shot(0, 17.4, (ctx, t, lt) => {
  ground(ctx, PAL.mustardL, PAL.mustard, 2000);
  rays(ctx, 960, 560, 30, 1400, PAL.mustard, { rot: twos(t) * 0.02, alpha: 0.35 });
  const z = lerp(2.6, 2.95, ss(lt / 17));
  ctx.save(); camera(ctx, 960, 470, z);
  const after = t > 14.9;
  drawActor(ctx, { x: 960, y: 470, look: [0, 0], blink: blinkAt(t, 2) * (t < 12 ? 1 : 0), sweat: 0.8, wet: 0.6, brow: after ? -0.4 : 0.3,
    mouth: after ? (t > 15.4 ? 'tight' : 'flat') : 'grin', open: mouthOpen(t) * (t < 10 ? 1 : 0), t, lid: t > 12 ? 0.15 : 0 });
  ctx.restore();
});
// title card on black
shot(17.4, 25, (ctx, t, lt) => {
  ctx.fillStyle = '#17120F'; ctx.fillRect(0, 0, W, H);
  if (lt < 2) return;
  const a = seg(lt, 2, 2.6);
  ctx.save(); ctx.globalAlpha = a;
  text(ctx, 'a rehearsal', 960, 430, { font: '700 64px Oleo', fill: PAL.mustard, align: 'center' });
  text(ctx, 'ONE MORE TAKE', 960, 560, { font: '120px Slab', fill: PAL.paper, align: 'center', plate: PAL.coral });
  ctx.restore();
});

// 2 — the empty office at night, through glass
shot(25, 33, (ctx, t, lt) => {
  ground(ctx, '#2E4B5E', '#263C4A', 800);
  const px = lt * 18;
  // far window wall with city dots
  for (let i = 0; i < 40; i++) { const x = (i * 97) % 2000, y = 120 + (i * 53) % 320; shape(ctx, rect(x - px * 0.3, y, 16, 22), { fill: hash(i, 3) > 0.5 ? PAL.mustardL : '#3B5A6E', line: 0, grain: 0, off: [0, 0] }); }
  // the small conference room, lit
  shape(ctx, rect(720 - px * 0.6, 380, 520, 420), { fill: PAL.paper, line: 4, seed: 40 });
  plane(ctx, rect(720 - px * 0.6, 690, 520, 110), PAL.avocadoL);
  const enter = ss(seg(lt, 1.5, 5));
  drawActor(ctx, { x: lerp(1260, 980, enter) - px * 0.6, y: 560, s: 0.28, mouth: 'flat', look: [-1, 0] });
  // glass planes moving at different speeds
  [[0.9, 'rgba(138,207,198,0.18)', 200], [1.3, 'rgba(181,200,222,0.14)', 520], [1.8, 'rgba(138,207,198,0.12)', 980]].forEach(([k, c, x], i) => {
    const gx = x - px * k;
    ctx.fillStyle = c; ctx.fillRect(gx, 0, 900, H);
    ink(ctx, [[gx, 0], [gx, H]], 9, { seed: 50 + i, taper: false });
    ink(ctx, [[gx + 900, 0], [gx + 900, H]], 9, { seed: 55 + i, taper: false });
    ink(ctx, [[gx + 40, 200 + i * 60], [gx + 280, 120 + i * 60]], 3, { color: 'rgba(255,255,255,0.5)', seed: 60 + i });
  });
});

// 3 — the preparation, a manual of seven steps
const PREP = ['Hide the price tag.', 'Shine.', 'Choose a smile.', 'Check the breath.', 'Wear the watch.', 'Practise the handshake.', 'Decline.'];
const PREPBG = [[PAL.tealL, PAL.teal], [PAL.pink, PAL.coralL], [PAL.blueL, PAL.blue], [PAL.avocadoL, PAL.avocado], [PAL.mustardL, PAL.mustard], [PAL.tealL, PAL.teal], [PAL.pink, PAL.coralL]];
for (let i = 0; i < 7; i++) {
  const t0 = 33 + i * 5.5;
  shot(t0, t0 + 5.5, (ctx, t, lt) => {
    const [bg, bgD] = PREPBG[i];
    ground(ctx, bg, bgD, 900);
    rays(ctx, 960, 470, 28, 1300, PAL.white, { alpha: 0.18, rot: lt * 0.03 });
    callout(ctx, 960, 470, 340, lt, PAL.paper, c => PREPDRAW[i](c, t, lt));
    medallion(ctx, 470, 200, 70, String(i + 1), lt - 0.1);
    tag(ctx, 1260, 820, PREP[i], lt - 0.5);
    // colour-block wipe out
    if (lt > 5.2) plane(ctx, rect(-50, H - (lt - 5.2) / 0.3 * H * 1.1, W + 100, H * 1.2), PREPBG[(i + 1) % 7][0]);
  });
}
const PREPDRAW = [
  (c, t, lt) => { // price tag: off the sleeve, into the pocket
    ink(c, spline([[-400, 200], [-60, 40], [400, -40]], false, 6), 150, { color: PAL.ink, taper: false, seed: 1 });
    ink(c, spline([[-400, 200], [-60, 40], [400, -40]], false, 6), 130, { color: C.suit, taper: false, seed: 2 });
    const off = ss(seg(lt, 1.8, 2.3)), away = ss(seg(lt, 2.4, 3.6));
    const tx = lerp(40, -120, off) + away * -40, ty = lerp(70, 160, off) + away * 300;
    ink(c, [[20, 60], [tx, ty - 40]], 2, { seed: 3, taper: false });
    shape(c, xform([[-34, -50], [34, -50], [34, 50], [0, 70], [-34, 50]], tx, ty, 0.2 + off * 0.6), { fill: PAL.kraftL, line: 3, seed: 4 });
    text(c, '$', tx, ty + 14, { font: '40px Slab', fill: PAL.ink, align: 'center', rot: 0.2 + off * 0.6 });
    drawHand(c, tx + 40, ty - 10, 3.0, 'grip', 1, 2.2, C.skin);
  },
  (c, t, lt) => { // shoe + paper towel
    shape(c, spline([[-260, 140], [-200, 40], [-40, 20], [140, 40], [260, 100], [250, 170], [-260, 170]], true, 6), { fill: PAL.ink, line: 0, seed: 5, off: [0, 0] });
    ink(c, [[-180, 70], [60, 50]], 6, { color: 'rgba(255,255,255,0.35)', seed: 6, taper: true });
    const rub = Math.sin(twos(lt) * 9) * 70;
    shape(c, rrect(-40 + rub, -40, 160, 90, 10), { fill: PAL.white, line: 3, seed: 7 });
    drawHand(c, 40 + rub, -80, 1.4, 'flat', 1, 2.2, C.skin);
    if (lt > 3) sparkle(c, 180, 40, 40 * back(seg(lt, 3, 3.3)), { fill: PAL.white, rot: lt });
  },
  (c, t, lt) => { // three smiles in a dark TV
    shape(c, rrect(-300, -220, 600, 400, 30), { fill: '#262A31', line: 5, seed: 8 });
    const k = Math.min(2, Math.floor(seg(lt, 0.9, 5.4) * 3));
    c.save(); c.globalAlpha = 0.55;
    drawActor(c, { x: 0, y: -10, s: 1.15, noBody: true, mouth: ['smile', 'grin', 'tight'][k], brow: [0.6, 1, -0.2][k], look: [0, 0] });
    c.restore();
    ink(c, [[-260, -180], [-120, -200]], 5, { color: 'rgba(255,255,255,0.25)', seed: 9 });
    text(c, ['1', '2', '3'][k], 230, -140, { font: '60px Slab', fill: PAL.mustard, align: 'center' });
  },
  (c, t, lt) => { // breath into a cupped hand
    drawActor(c, { x: 0, y: 40, s: 1.5, noBody: true, mouth: 'flat', look: [0, 1], blink: lt > 1.6 && lt < 2.6 ? 0.7 : 0 });
    drawHand(c, -10, 280, -1.7, 'flat', -1, 3.2, C.skin);
    if (lt > 1.5) for (let j = 0; j < 3; j++) ink(c, spline([[-40 + j * 30, 200], [-30 + j * 30, 170 - j * 10], [-50 + j * 30, 140]], false, 6), 3, { seed: 10 + j, upto: clamp((lt - 1.5) * 2) });
  },
  (c, t, lt) => { // the watch that doesn't work
    ink(c, [[-400, 60], [400, 0]], 170, { color: PAL.ink, taper: false, seed: 11 });
    ink(c, [[-400, 60], [400, 0]], 150, { color: C.skin, taper: false, seed: 12 });
    shape(c, rrect(-60, -110, 120, 250, 20), { fill: PAL.brown, line: 3, seed: 13 });
    shape(c, ellipse(0, 20, 120, 120, 48), { fill: PAL.chrome, line: 5, seed: 14 });
    shape(c, ellipse(0, 20, 96, 96, 48), { fill: PAL.white, line: 3, seed: 15, off: [0, 0] });
    for (let k = 0; k < 12; k++) { const a = k * TAU / 12; ink(c, [[Math.cos(a) * 80, 20 + Math.sin(a) * 80], [Math.cos(a) * 90, 20 + Math.sin(a) * 90]], 4, { seed: 16 + k, taper: false }); }
    ink(c, [[0, 20], [Math.cos(-2.3) * 50, 20 + Math.sin(-2.3) * 50]], 7, { seed: 30, taper: false });
    ink(c, [[0, 20], [Math.cos(-0.7) * 72, 20 + Math.sin(-0.7) * 72]], 5, { seed: 31, taper: false });
    ink(c, [[0, 20], [Math.cos(1.2) * 82, 20 + Math.sin(1.2) * 82]], 2, { color: PAL.coral, seed: 32, taper: false }); // the second hand never moves
  },
  (c, t, lt) => { // handshake with nobody
    const pump = lt > 1 && lt < 4 ? Math.sin(twos(lt) * 11) * 30 : 0;
    ink(c, [[-420, 120], [-80, 20 + pump * 0.5]], 150, { color: PAL.ink, taper: false, seed: 33 });
    ink(c, [[-420, 120], [-80, 20 + pump * 0.5]], 130, { color: C.suit, taper: false, seed: 34 });
    drawHand(c, -70, 20 + pump, -0.1, 'flat', -1, 3.2, C.skin);
    ink(c, ellipse(210, 20, 60, 90, 30), 3, { closed: true, color: 'rgba(43,36,32,0.25)', seed: 35, breaks: 0.6 });
  },
  (c, t, lt) => { // MOM — declined
    plane(c, rect(-400, -400, 800, 800), PAL.kraftL);
    const ring = lt < 2.4;
    drawPhone(c, 0, 0, { s: 2.2, rot: -0.15, label: 'MOM', lit: ring ? 1 : 0, buzz: ring ? 1 : 0, t });
    if (lt > 1.6) drawHand(c, -60 + (lt < 2.4 ? 0 : 20), 190, -1.2, 'point', 1, 2.4, C.skin);
  },
];

// 3b — he sits; the empty chair; "Whenever you're ready"
function room(ctx, t) {
  ground(ctx, PAL.paper, PAL.avocadoL, 700);
  // the dark TV and a framed window band
  shape(ctx, rrect(200, 220, 360, 220, 14), { fill: '#262A31', line: 4, seed: 70 });
  shape(ctx, rect(1380, 160, 360, 300), { fill: '#3B5A6E', line: 4, seed: 71 });
  ink(ctx, [[1560, 160], [1560, 460]], 4, { seed: 72, taper: false });
  boomerang && shape(ctx, boomerang(1560, 560, 90, 0.2), { fill: PAL.teal, line: 0, seed: 73, alpha: 0.35 });
}
function table(ctx, y = 880) {
  shape(ctx, [[260, y], [1660, y], [1720, y + 60], [200, y + 60]], { fill: PAL.brownL, line: 4, seed: 80 });
  plane(ctx, rect(200, y + 60, 1520, 300), PAL.brown);
}
function chair(ctx, x, y, s = 1, empty = true) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  shape(ctx, kidney(0, -120, 150, 0), { fill: PAL.coral, line: 4, seed: 85 });
  shape(ctx, rrect(-140, 0, 280, 50, 20), { fill: PAL.coral, line: 4, seed: 86 });
  ink(ctx, [[-100, 50], [-130, 240]], 6, { seed: 87 }); ink(ctx, [[100, 50], [130, 240]], 6, { seed: 88 });
  ctx.restore();
}
shot(71.5, 80, (ctx, t, lt) => {
  room(ctx, t);
  const z = lerp(0.9, 1.0, ss(lt / 8));
  ctx.save(); camera(ctx, 960, 560, z);
  chair(ctx, 1500, 820, 1.1);
  const sit = ss(seg(lt, 0.4, 1.4));
  drawActor(ctx, { x: 640, y: lerp(320, 400, sit), s: 0.85, mouth: lt > 7.2 ? 'grin' : 'tight', look: [lt > 3 ? 1 : 0, 0], blink: blinkAt(t), sweat: 0.2 });
  table(ctx, 830);
  ctx.restore();
  // the frame lines of the unseen camera
  ctx.save(); ctx.globalAlpha = 0.6; for (const [x, y, dx, dy] of [[90, 90, 1, 1], [W - 90, 90, -1, 1], [90, H - 90, 1, -1], [W - 90, H - 90, -1, -1]]) ink(ctx, [[x + dx * 70, y], [x, y], [x, y + dy * 70]], 5, { seed: 95, taper: false }); ctx.restore();
  if (t > 78.4) { const k = seg(t, 78.4, 80); rays(ctx, 640, 420, 30, 1600 * eo(k), PAL.mustard, { alpha: 0.5 * (1 - k), rot: k }); }
});

// 4 — first performance: medium, push; takes
function perfShot(ctx, t, lt, o = {}) {
  const wall = o.wall ?? PAL.coralL, floor = o.floor ?? PAL.coral;
  ground(ctx, wall, floor, 2000);
  if (o.rays) rays(ctx, 960, 420, 30, 1600, PAL.white, { alpha: o.rays, rot: twos(t) * 0.05 });
  ctx.save(); camera(ctx, 960, o.cy ?? 560, o.z ?? 1);
  const gest = o.gest ?? 0, g = Math.sin(twos(t) * 3.1) * gest;
  drawActor(ctx, Object.assign({ x: 960, y: 380, s: 1, t, mouth: 'grin', open: mouthOpen(t), blink: blinkAt(t, 3), look: [0, 0],
    armL: { a1: 2.3 - g * 0.3, a2: -0.9 + g * 0.5, hand: gest ? 'open' : 'flat' }, armR: { a1: 0.9 + g * 0.2, a2: Math.PI + 0.9 - g * 0.4, hand: gest ? 'open' : 'flat' } }, o.pose || {}));
  if (o.table !== false) table(ctx, 900);
  if (o.under) o.under(ctx, t, lt);
  ctx.restore();
}
function clapStamp(ctx, lt, n) { if (lt < 0.9) medallion(ctx, 1640, 180, 80, String(n), lt, PAL.ink); }
shot(80, 91.4, (ctx, t, lt) => perfShot(ctx, t, lt, { z: lerp(1.0, 1.18, ss(lt / 11)), gest: 1, rays: 0.22 }));
shot(91.4, 98.0, (ctx, t, lt) => { perfShot(ctx, t, lt, { z: 1.05, gest: 0.8, rays: 0.15, wall: PAL.mustardL, floor: PAL.mustard }); clapStamp(ctx, lt - 0.1, 2); });
shot(98.0, 110.0, (ctx, t, lt) => { perfShot(ctx, t, lt, { z: lerp(1.05, 1.25, ss(lt / 12)), gest: 0.6, rays: 0.1, wall: PAL.tealL, floor: PAL.teal }); clapStamp(ctx, lt - 0.1, 3); });
shot(110.0, 125.0, (ctx, t, lt) => {
  const fall = ss(seg(t, 115.8, 118));
  perfShot(ctx, t, lt, { z: lerp(1.3, 1.7, ss(lt / 15)), cy: 470, gest: 0, wall: PAL.tealL, floor: PAL.teal,
    pose: { mouth: t < 112.2 ? 'smile' : t < 116 ? 'tight' : 'flat', open: 0, look: t > 118 ? [-0.8, 0.6] : [0, 0], brow: lerp(0.4, -0.2, fall), browIn: fall, sweat: fall * 0.6,
      armL: { a1: 1.95, a2: 0.15, hand: 'flat' }, armR: { a1: 1.2, a2: Math.PI - 0.15, hand: 'grip' } } });
});

// 5 — the fabric
function fabricShot(ctx, t, lt, o = {}) {
  ground(ctx, o.wall ?? PAL.blueL, o.floor ?? PAL.blue, 2000);
  ctx.save(); camera(ctx, 960, o.cy ?? 560, o.z ?? 1);
  drawActor(ctx, Object.assign({ x: 960, y: 380, t, mouth: 'flat', open: mouthOpen(t), blink: blinkAt(t, 5), look: [0, 1],
    armL: { a1: 2.0, a2: 0.35, hand: 'flat' }, armR: { a1: 1.15, a2: Math.PI - 0.35, hand: 'flat' } }, o.pose || {}));
  table(ctx, 900);
  if (o.cloth !== false) drawCloth(ctx, 960, 930, 520, 130, { rot: 0.02, fold: o.fold ?? 0 });
  if (o.phone) drawPhone(ctx, 1440, 940, { s: 0.7, rot: 1.45, label: 'MOM', lit: o.phone > 0 ? 1 : 0, buzz: o.phone > 0 ? 1 : 0, t });
  ctx.restore();
}
shot(125, 134, (ctx, t, lt) => {
  // he looks around the room: the camera stays, the eyes move
  fabricShot(ctx, t, lt, { cloth: false, z: 1.1, pose: { look: [Math.sin(twos(lt) * 0.9) * 1, -0.3], mouth: 'tight', open: 0, brow: 0.2 } });
});
shot(134, 141, (ctx, t, lt) => {
  // from the bag: the cloth rises into frame
  const up = ss(seg(lt, 1.2, 3.4));
  ground(ctx, PAL.blueL, PAL.blue, 2000);
  ctx.save(); camera(ctx, 960, 560, 1.0);
  drawActor(ctx, { x: 960, y: 380, t, mouth: 'flat', blink: blinkAt(t, 6), look: [0, lerp(1, -0.2, up)], brow: lerp(0, -0.2, up),
    armL: { a1: lerp(1.9, 1.6, up), a2: lerp(0.2, -0.7, up), hand: 'grip' }, armR: { a1: lerp(1.2, 1.5, up), a2: lerp(Math.PI - 0.2, Math.PI + 0.7, up), hand: 'grip' } });
  table(ctx, 900);
  drawCloth(ctx, 960, lerp(1150, 720, up), 420, 220, { rot: 0.05 });
  ctx.restore();
});
shot(141, 147.4, (ctx, t, lt) => fabricShot(ctx, t, lt, { z: 1.05, pose: { mouth: 'smile', brow: 0.2, look: [0.2, 0.3] } }));
// macro call-outs on the cloth
shot(147.4, 163, (ctx, t, lt) => {
  ground(ctx, PAL.coralL, PAL.coral, 2000);
  ctx.save(); camera(ctx, 960, 540, 3.2 + lt * 0.04);
  drawCloth(ctx, 960, 540, 520, 130, {});
  ctx.restore();
  // thumb moves across the stitching
  const tx = 400 + ((lt * 60) % 1100);
  drawHand(ctx, tx, 820, -1.6, 'point', 1, 4, C.skin);
  callout(ctx, 1500, 300, 220, lt - 1.2, PAL.coral, c => {
    // loose threads, macro
    for (let k = 0; k < 9; k++) ink(c, spline([[-220, -150 + k * 40], [0, -140 + k * 40 + Math.sin(k) * 10], [220, -150 + k * 40]], false, 6), 6, { color: C.clothD, seed: 700 + k, taper: false });
    ink(c, spline([[40, 20], [120, -40], [160, -120], [140, -200]], false, 6), 5, { color: C.thread, seed: 710 });
  });
  callout(ctx, 420, 300, 190, lt - 6, PAL.coral, c => {
    shape(c, ellipse(0, 0, 90, 60, 24), { fill: '#9C4A2E', line: 0, seed: 720, alpha: 0.55 }); // the stain
  });
  if (t > 156) speakerless(ctx, t);
});
function speakerless() {}
shot(163, 168, (ctx, t, lt) => {
  fabricShot(ctx, t, lt, { z: 1.1, phone: lt < 3.2 ? 1 : 0, pose: { look: lt > 0.4 && lt < 2.8 ? [1, 1] : [0, 1], mouth: 'tight', open: 0, brow: -0.1 } });
  if (lt > 0.3 && lt < 3.2) callout(ctx, 1600, 260, 170, lt - 0.3, PAL.kraftL, c => drawPhone(c, 0, 0, { s: 1.4, label: 'MOM', lit: 1, buzz: 1, t }));
});
// "Surat": the push in, the crack, the register slides off
shot(168, 197, (ctx, t, lt) => {
  fabricShot(ctx, t, lt, { z: lerp(1.15, 1.9, ss(seg(t, 168, 190))), cy: lerp(560, 440, ss(seg(t, 168, 190))), wall: PAL.blueL, floor: PAL.blue,
    pose: { mouth: t < 177 ? 'flat' : 'frown', brow: lerp(-0.1, -0.9, ss(seg(t, 172, 178))), browIn: ss(seg(t, 174, 178)), wet: ss(seg(t, 174, 180)),
      look: t > 191.2 ? [0, -0.6] : [0.1, 0.8], lid: t > 178 && t < 191 ? 0.25 : 0, blink: t > 182 && t < 182.4 ? 1 : 0 } });
});

// 6 — exploitation: the long hold
shot(197, 252, (ctx, t, lt) => {
  const z = lerp(2.0, 2.9, ss(seg(t, 197, 245)));
  ground(ctx, '#B7C3CF', '#9DA9B5', 2000);
  ctx.save(); camera(ctx, 960, 420, z);
  const cry = ss(seg(t, 217, 226));
  drawActor(ctx, { x: 960, y: 380, t, mouth: cry > 0.2 ? 'frown' : 'flat', open: mouthOpen(t) * 0.7 + (t > 221 && t < 240 ? 0.15 * hash(Math.floor(t * 4)) : 0),
    brow: -0.6 - cry * 0.4, browIn: 0.6 + cry * 0.4, wet: 0.6 + cry * 0.4, tear: seg(t, 219, 236), lid: 0.2 + cry * 0.15,
    look: t > 242.5 ? [0, -0.4] : [0.15, 0.5], blink: blinkAt(t, 7) * (t < 217 ? 1 : 0) || (t > 228 && t < 228.5 ? 1 : 0) });
  ctx.restore();
});

// 7 — the reversal: the lines turn on him
shot(252, 270, (ctx, t, lt) => {
  fabricShot(ctx, t, lt, { z: lerp(1.2, 1.4, ss(lt / 18)), wall: '#C9D3DE', floor: '#A8B4C0', phone: t > 260.2 && t < 263 ? 1 : 0,
    pose: { mouth: t > 256 && t < 258 ? 'smile' : 'tight', open: mouthOpen(t), brow: -0.4, browIn: 0.5, wet: 0.5, lid: 0.2,
      look: t > 266 ? [0, 1] : t > 260.5 && t < 262.5 ? [1, 1] : [0, 0] } });
});
// back to the first shot's framing
shot(270, 312, (ctx, t, lt) => {
  ground(ctx, '#D9CFAE', '#C4B88F', 2000);
  const z = t < 291 ? lerp(2.6, 2.95, ss(seg(t, 270, 284))) : lerp(1.3, 1.5, ss(seg(t, 291, 312)));
  ctx.save(); camera(ctx, 960, t < 291 ? 470 : 560, z);
  const watchOff = ss(seg(t, 284, 287)), tie = ss(seg(t, 288, 290.5));
  const wide = t >= 291;
  drawActor(ctx, { x: 960, y: wide ? 380 : 470, t, mouth: t > 282.6 ? 'flat' : 'smile', open: mouthOpen(t), sweat: 0.9, wet: 0.7, brow: t > 282 ? -0.5 : 0, lid: 0.2,
    tie: wide ? 1 : tie, look: [0, 0], blink: blinkAt(t, 9),
    noBody: false,
    armL: t > 284 && t < 291 ? { a1: lerp(1.9, 1.4, watchOff), a2: lerp(0.2, -0.4, watchOff), hand: 'grip', watch: watchOff < 0.5 } : { a1: 1.95, a2: 0.15, hand: 'flat' },
    armR: t > 288 && t < 291 ? { a1: 1.2 - tie * 0.6, a2: Math.PI + 1.2 - tie * 0.3, hand: 'grip' } : { a1: 1.2, a2: Math.PI - 0.15, hand: 'flat', watch: false } });
  if (wide) table(ctx, 900);
  ctx.restore();
});

// 8 — the reverse angle: a colour-block wipe that turns the room around
function reverseRoom(ctx, t, lt, z = 1, cx = 960, cy = 560) {
  ground(ctx, PAL.paper, PAL.paperD, 700);
  ctx.save(); camera(ctx, cx, cy, z);
  // him, far side of the room, small
  table(ctx, 700);
  drawActor(ctx, { x: 960, y: 370, s: 0.45, t, mouth: 'flat', look: [0, 0], lid: 0.2, tie: 1, blink: blinkAt(t, 11),
    armR: t > 325 && t < 327.5 ? { a1: lerp(1.2, 0.3, ss(seg(t, 325, 326.2))), a2: lerp(Math.PI - 0.2, 0.2, ss(seg(t, 325, 326.2))), hand: 'point' } : undefined });
  // foreground: tripod with an old camera, the laptop, the speaker on the empty chair
  chair(ctx, 1450, 860, 1.2);
  shape(ctx, rrect(1370, 760, 160, 90, 26), { fill: '#3A3F4A', line: 4, seed: 400 }); // speaker on the chair
  for (let k = 0; k < 4; k++) for (let j = 0; j < 7; j++) shape(ctx, ellipse(1395 + j * 18, 782 + k * 16, 4, 4, 8), { fill: '#262A31', line: 0, grain: 0, off: [0, 0] });
  if (t > 322.2 && t < 323.8) for (let k = 1; k <= 3; k++) ink(ctx, spline([[1540 + k * 22, 770], [1552 + k * 22, 805], [1540 + k * 22, 840]], false, 6), 4, { seed: 410 + k });
  ink(ctx, [[470, 520], [330, 1100]], 9, { seed: 420 }); ink(ctx, [[470, 520], [470, 1100]], 9, { seed: 421 }); ink(ctx, [[470, 520], [620, 1100]], 9, { seed: 422 });
  shape(ctx, rrect(360, 400, 220, 140, 14), { fill: '#3A3F4A', line: 4, seed: 423 });
  shape(ctx, ellipse(580, 470, 50, 50, 24), { fill: '#262A31', line: 4, seed: 424 });
  if (Math.floor(t * 2) % 2) shape(ctx, ellipse(390, 425, 9, 9, 10), { fill: PAL.coral, line: 0, grain: 0, off: [0, 0] });
  // laptop on the floor-side stool
  shape(ctx, [[660, 860], [980, 860], [1010, 900], [640, 900]], { fill: PAL.chromeD, line: 4, seed: 430 });
  shape(ctx, [[680, 700], [960, 700], [980, 860], [660, 860]], { fill: PAL.chrome, line: 4, seed: 431 });
  shape(ctx, [[700, 716], [944, 716], [958, 846], [684, 846]], { fill: PAL.tealL, line: 0, seed: 432, grain: 0 });
  for (let k = 0; k < 6; k++) shape(ctx, rect(712 + k * 38, 790 - (k % 3) * 18, 30, 30 + (k % 3) * 18), { fill: PAL.teal, line: 0, seed: 433 + k, grain: 0, off: [0, 0] });
  ctx.restore();
}
shot(312, 328, (ctx, t, lt) => {
  reverseRoom(ctx, t, lt, lerp(1.0, 1.06, ss(lt / 16)));
  if (lt < 1.0) { // the turn: a block of the old wall slides off sideways
    const u = eio(lt / 1.0);
    ctx.save(); plane(ctx, rect(W * u * 1.05, 0, W * 1.1, H), '#D9CFAE'); ink(ctx, [[W * u * 1.05, 0], [W * u * 1.05, H]], 8, { seed: 440, taper: false }); ctx.restore();
  }
});
// laptop screen: the timeline of prerecorded instructions, the self-tapes, the email
const CLIPS = ['whenever_ready.wav', 'again.wav', 'need_something.wav', 'says_no.wav', 'something_real.wav', 'interesting.wav', 'think_mother.wav', 'dont_fight.wav', 'move_on.wav', 'dont_believe.wav'];
let TX = [];
function screen(ctx, t, lt, mode) {
  plane(ctx, rect(0, 0, W, H), PAL.chromeD);
  shape(ctx, rrect(110, 70, 1700, 900, 26), { fill: '#262A31', line: 5, seed: 450 });
  shape(ctx, rrect(150, 110, 1620, 820, 10), { fill: PAL.paper, line: 0, seed: 451, grain: 0.1, off: [0, 0] });
  if (mode === 'timeline') {
    text(ctx, 'rehearsal_director.session', 200, 180, { font: '600 40px Jost', fill: PAL.ink });
    TX.push({ id: 'sess', text: 'rehearsal_director.session', x0: 200, y0: 140, x1: 900, y1: 190 });
    CLIPS.forEach((c, i) => {
      const x = 200 + (i % 5) * 310, y = 280 + Math.floor(i / 5) * 230;
      shape(ctx, rrect(x, y, 280, 170, 12), { fill: i % 2 ? PAL.tealL : PAL.mustardL, line: 3, seed: 460 + i, grain: 0.1 });
      for (let k = 0; k < 24; k++) { const h = 10 + hash(i, k) * 60; ink(ctx, [[x + 24 + k * 10, y + 100 - h / 2], [x + 24 + k * 10, y + 100 + h / 2]], 4, { seed: 480 + k, taper: false }); }
      text(ctx, c, x + 18, y + 40, { font: '500 26px Jost', fill: PAL.ink });
    });
    const ph = 200 + ((lt * 120) % 1500);
    ink(ctx, [[ph, 250], [ph, 760]], 5, { color: PAL.coral, seed: 490, taper: false });
    text(ctx, 'PAUSED', 1500, 860, { font: '60px Slab', fill: PAL.coral, align: 'center' });
    TX.push({ id: 'paused', text: 'PAUSED', x0: 1380, y0: 800, x1: 1620, y1: 870 });
  } else if (mode === 'tapes') {
    text(ctx, 'Self-tapes', 200, 180, { font: '600 40px Jost', fill: PAL.ink });
    TX.push({ id: 'st', text: 'Self-tapes', x0: 200, y0: 140, x1: 500, y1: 190 });
    const cols = [PAL.coral, PAL.teal, PAL.plum, PAL.avocado, PAL.mustard, PAL.blue, PAL.brown, PAL.coralD];
    const n = Math.min(32, Math.floor(seg(lt, 0, 3) * 32));
    for (let i = 0; i < n; i++) {
      const x = 200 + (i % 8) * 192, y = 220 + Math.floor(i / 8) * 172;
      shape(ctx, rect(x, y, 176, 150), { fill: PAL.paperD, line: 2.5, seed: 500 + i, grain: 0.1, off: [0, 0] });
      ctx.save(); ctx.beginPath(); ctx.rect(x, y, 176, 150); ctx.clip();
      drawActor(ctx, { x: x + 88, y: y + 70, s: 0.33, mouth: ['grin', 'smile', 'tight', 'flat'][i % 4], look: [0, 0] });
      // a different costume each time: hat or hair colour plate over the head
      if (i % 3 === 0) shape(ctx, rect(x + 50, y + 8, 76, 26), { fill: cols[i % 8], line: 2, seed: 540 + i, grain: 0 });
      ctx.restore();
    }
  } else {
    text(ctx, 'Inbox', 200, 180, { font: '600 40px Jost', fill: PAL.ink });
    shape(ctx, rrect(200, 230, 1520, 620, 14), { fill: PAL.white, line: 3, seed: 560, grain: 0.05 });
    const L = [['From: Casting', '500 34px Jost', 300], ['Subject: RE: “Somani” — self-tape', '600 38px Jost', 360],
      ['Thank you for your submission.', '400 38px Jost', 470], ['The role of Somani has now been cast.', '600 44px Jost', 540],
      ['We wish you the very best.', '400 38px Jost', 610]];
    L.forEach(([s, f, y], i) => { text(ctx, s, 260, y, { font: f, fill: i === 3 ? PAL.coralD : PAL.ink }); TX.push({ id: 'em' + i, text: s, x0: 260, y0: y - 40, x1: 1600, y1: y + 10 }); });
    const a = lt - 4;
    if (a > 0) {
      ctx.save(); ctx.translate(1430, 760); ctx.rotate(-0.12); const k = back(clamp(a / 0.25), 2.4); ctx.scale(k, k);
      shape(ctx, rrect(-200, -60, 400, 120, 14), { fill: null, line: 6, seed: 570, lineColor: PAL.coral });
      text(ctx, 'RECEIVED 3 DAYS AGO', 0, 14, { font: '36px Slab', fill: PAL.coral, align: 'center' });
      ctx.restore();
      TX.push({ id: 'rec', text: 'RECEIVED 3 DAYS AGO', x0: 1230, y0: 700, x1: 1630, y1: 820 });
    }
  }
}
shot(328, 336, (ctx, t, lt) => screen(ctx, t, lt, 'timeline'));
shot(336, 344, (ctx, t, lt) => screen(ctx, t, lt, 'tapes'));
shot(344, 355, (ctx, t, lt) => screen(ctx, t, lt, 'email'));
shot(355, 362, (ctx, t, lt) => reverseRoom(ctx, t, lt, lerp(1.6, 1.75, lt / 7), 960, 470));

// 9 — the call
function callShot(ctx, t, lt, z, onCall, colour) {
  ground(ctx, PAL.paper, PAL.paperD, 2000);
  ctx.save(); camera(ctx, 960, 470, z);
  table(ctx, 900);
  drawCloth(ctx, 760, 930, 420, 120, { fold: ss(seg(t, 389, 394)) });
  ctx.restore();
  desat(ctx, 1 - 0.85 * (1 - colour * 0));
  ctx.save(); camera(ctx, 960, 470, z);
  const smile = ss(seg(t, 369, 375)) * (t < 400.4 ? 1 : 0);
  const pose = { x: 960, y: 380, t, look: onCall ? [-0.3, 0.2] : [0, 0], blink: blinkAt(t, 13), tie: 1, wet: t > 378 && t < 402 ? 0.8 : 0.3, tear: t > 380 && t < 401 ? seg(t, 380, 390) : 0,
    mouth: smile > 0.5 ? 'grin' : smile > 0.1 ? 'smile' : 'flat', open: mouthOpen(t), brow: smile > 0.3 ? 0.6 : -0.3, lid: smile > 0.3 ? 0 : 0.25,
    armR: onCall ? { a1: -0.5, a2: -2.6, hand: 'grip', ua: 170, fa: 230, back: true, prop: (c, ha) => drawPhone(c, ha[0] - 10, ha[1] - 20, { s: 0.7, rot: 0.25 }) } : { a1: 1.2, a2: Math.PI - 0.15, hand: 'flat' },
    armL: t > 389 && t < 394.5 ? { a1: 1.6, a2: 0.2 + Math.sin(twos(t) * 2) * 0.2, hand: 'flat' } : { a1: 1.95, a2: 0.15, hand: 'flat' } };
  const restore = REG.dx;
  if (colour > 0.5) { REG.dx = 6; REG.dy = 4; }
  if (colour < 1) { // draw him into the buffer, then desaturate only his layer
    ctx.restore();
    const b = (BUF2 ||= new OffscreenCanvas(W, H)).getContext('2d'); b.setTransform(1, 0, 0, 1, 0, 0); b.clearRect(0, 0, W, H);
    b.save(); camera(b, 960, 470, z); drawActor(b, pose); b.restore();
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.filter = `saturate(${0.15 + 0.85 * colour})`; ctx.drawImage(BUF2, 0, 0); ctx.restore();
  } else { drawActor(ctx, pose); ctx.restore(); }
  REG.dx = restore;
}
let BUF2 = null;
shot(362, 410, (ctx, t, lt) => {
  const onCall = t > 365.4 && t < 400.6;
  const colour = t < 367 ? 0 : t < 400.4 ? ss(seg(t, 367.4, 371)) : 1 - ss(seg(t, 400.4, 402.4));
  const z = lerp(1.25, 1.6, ss(seg(t, 362, 400)));
  callShot(ctx, t, lt, z, onCall, colour);
  if (t < 365.4) { drawPhone(ctx, 1400, 900, { s: 0.8, rot: 1.45, label: 'AMMI', lit: 1, buzz: 1, t }); }
});
// press play, "I don't believe you", the lens
shot(410, 417.6, (ctx, t, lt) => {
  ground(ctx, '#D9CFAE', '#C4B88F', 2000);
  const z = lerp(1.8, 3.0, ss(seg(t, 412, 417)));
  ctx.save(); camera(ctx, 960, lerp(520, 470, ss(seg(t, 412, 417))), z);
  drawActor(ctx, { x: 960, y: 470 - 90 * (1 - ss(seg(t, 411, 413))), t, mouth: 'flat', look: [0, 0], tie: 1, lid: 0.2, wet: 0.6, blink: t > 415 && t < 415.2 ? 1 : 0,
    armR: t < 411 ? { a1: 0.6, a2: 0.4, hand: 'point' } : undefined });
  ctx.restore();
});
shot(417.6, 423, (ctx) => { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); });

// ------------------------------------------------------------------ render
export function renderFilm(ctx, t, Q) {
  setClock(t); TX = [];
  const dk = decay(t);
  REG.dx = 6 * (0.5 + dk * 2.2); REG.dy = 4 * (0.5 + dk * 2.2); REG.jit = 1.6 * (1 + dk * 1.5);
  // the crack in "Surat": the colour slides off his face and lingers
  if (t > 177.2 && t < 186) { const k = Math.sin(Math.PI * seg(t, 177.2, 186)); REG.dx += 12 * k; REG.dy += 5 * k; }
  ctx.fillStyle = PAL.paper; ctx.fillRect(0, 0, W, H);
  const S = SHOTS.find(([a, b]) => t >= a && t < b) || SHOTS[SHOTS.length - 1];
  ctx.save(); S[2](ctx, t, t - S[0]); ctx.restore();
  // colour leaves the room as he falls apart; gone at the reveal (the call shot handles its own)
  if (!(t >= 362 && t < 410)) desat(ctx, t >= 312 ? 0.15 : 1 - 0.6 * clamp((dk - 0.2) / 0.8));
  if (t < 417.6 && !(t >= 17.4 && t < 25)) paperFinish(ctx, W, H, 1);
  if (!Q?.get?.('nosubs')) caption(ctx, t);
}
export function texts(t) { const c = document.createElement('canvas').getContext('2d'); TX = []; const S = SHOTS.find(([a, b]) => t >= a && t < b); if (!S) return [];
  const out = [];
  if (t >= 19.4 && t < 25) out.push({ id: 'title', text: 'a rehearsal ONE MORE TAKE', x0: 500, y0: 380, x1: 1420, y1: 600 });
  if (t >= 33 && t < 71.5) { const i = Math.floor((t - 33) / 5.5), lt = t - 33 - i * 5.5; if (lt > 0.5 && lt < 5.2) out.push({ id: 'prep' + i, text: PREP[i], x0: 1260, y0: 776, x1: 1800, y1: 864 }); }
  if (t >= 328 && t < 355) { setClock(t); const fake = new OffscreenCanvas(W, H).getContext('2d'); S[2](fake, t, t - S[0]); out.push(...TX); }
  return out;
}
