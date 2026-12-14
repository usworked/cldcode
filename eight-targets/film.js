// EIGHT TARGETS — a 1950s-style self-defence class card. Every strike stops short of the volunteer.
import { PAL, REG, setClock, shape, ink, plane, text, fit, ellipse, spline, rect, rrect, star, sparkle, rays, clamp, lerp, seg, ss, eo, eio, back, TAU, twos, hash, paperFinish, measure, path } from './engine/toon.js';
import { drawFigure, joints, MEENA, ARJUN } from './engine/figure.js';

const W = 1920, H = 1080, GY = 900, AX = 1180;
let D = {};
const STEPS = [
  { id: 't1', t: 13, name: 'EYES', tgt: [-26, -558], end: 'ha', strike: { armF: { a1: 2.42, a2: 2.42, hand: 'open' } } },
  { id: 't2', t: 21, name: 'NOSE', tgt: [-60, -540], end: 'ha', strike: { armF: { a1: 2.28, a2: 2.28, hand: 'flat' } } },
  { id: 't3', t: 29, name: 'THROAT', tgt: [-22, -490], end: 'ha', strike: { armF: { a1: 1.94, a2: 1.94, hand: 'flat' } } },
  { id: 't4', t: 37, name: 'SOLAR PLEXUS', tgt: [-42, -420], end: 'el', strike: { armF: { a1: 1.29, a2: -1.7, hand: 'grip' } } },
  { id: 't5', t: 45, len: 12, name: 'GROIN', tgt: [-30, -283], end: 'kn', strike: { legF: { a1: 1.81, a2: 0.3 }, armF: { a1: 1.75, a2: 1.6, hand: 'grip' }, armB: { a1: 1.75, a2: 1.55, hand: 'grip' }, lean: 0.12 } },
  { id: 't6', t: 57, name: 'KNEE', tgt: [-24, -136], end: 'ft', strike: { legF: { a1: 1.2, a2: 1.0 }, lean: -0.3 } },
  { id: 't7', t: 65, name: 'SHIN', tgt: [-24, -77], end: 'ft', strike: { legF: { a1: 0.9, a2: 0.6 }, lean: -0.18 } },
  { id: 't8', t: 73, name: 'INSTEP', tgt: [-40, -6], end: 'ft', strike: { legF: { a1: 0.35, a2: 0.05 }, lean: 0.05 } },
];
STEPS.forEach(s => s.len ??= 8);
const SAY = [['intro', 5.6], ['bf1', 11.0], ...STEPS.map(s => [s.id, s.t + 0.5]), ['end', 81.6], ['bf2', 87.0]];
const TEXT = {};
export let DUR = 94, EV = [], SRT = [];
let LINES = [];
export function setup(durs) {
  D = durs;
  const L = { intro: 'Ladies, today we learn 8 targets. And this is my volunteer.', bf1: 'Please be gentle.', end: 'In practice, stop short. Out there, don’t.', bf2: "I'm fine. I'm totally fine." };
  const N = { t1: 'One. The eyes. Hand on his face, fingers to the eyes.', t2: 'Two. The nose. Heel of the palm, drive it up.', t3: 'Three. The throat. Edge of the hand.', t4: 'Four. The solar plexus. Elbow in.', t5: 'Five. The groin. Hold the shoulders, and drive the knee up.', t6: 'Six. The knee. Kick from the side.', t7: 'Seven. The shin. Snap it.', t8: 'Eight. The instep. Stomp, and run.' };
  Object.assign(TEXT, L, N);
  LINES = SAY.map(([id, t]) => ({ id, t, d: D[id], txt: TEXT[id], bf: id.startsWith('bf') }));
  EV = []; SRT = [];
  for (const l of LINES) { EV.push({ t: l.t, type: 'voice', id: l.id }); SRT.push({ t0: l.t, t1: l.t + Math.max(1.8, l.d + 0.6), text: l.txt }); }
  for (const s of STEPS) {
    EV.push({ t: s.t + 0.05, type: 'stamp' });
    for (const k of strikeTimes(s)) EV.push({ t: k, type: 'whoosh' }, { t: k + 0.2, type: 'stop' });
  }
  EV.push({ t: 4.6, type: 'stamp' }, { t: 81.2, type: 'wipe' }, { t: 89.9, type: 'fall' }, { t: 90.6, type: 'giggle' });
  EV.sort((a, b) => a.t - b.t);
}
// strike moments inside a step (one per angle)
function strikeTimes(s) { return s.len === 12 ? [s.t + 3.0, s.t + 6.0, s.t + 8.4] : [s.t + 3.0, s.t + 6.2]; }

const speaking = (t, bf) => LINES.some(l => l.bf === bf && t >= l.t && t <= l.t + l.d - 0.05);
const open = t => 0.2 + 0.8 * hash(Math.floor(t * 12), 5);
function camera(ctx, x, y, z, rot = 0, mirror = false) {
  ctx.translate(W / 2, H / 2); if (mirror) ctx.scale(-1, 1); ctx.scale(z, z); ctx.rotate(rot); ctx.translate(-x, -y);
}
function hall(ctx, wall = PAL.tealL, floor = PAL.kraftL) {
  plane(ctx, rect(-1500, -1500, W + 3000, GY + 1500), wall);
  plane(ctx, rect(-1500, GY, W + 3000, 1500), floor);
  ink(ctx, [[-1500, GY], [W + 1500, GY]], 4, { breaks: 0.3, seed: 7, taper: false });
  // mats and a pennant: one or two props
  shape(ctx, rrect(380, GY - 6, 1200, 26, 8), { fill: PAL.coralL, line: 3, seed: 8 });
  shape(ctx, [[1560, 180], [1800, 210], [1560, 250]], { fill: PAL.coral, line: 3, seed: 9 });
  text(ctx, 'CLASS', 1576, 222, { font: '28px Slab', fill: PAL.paper });
}
function classHeads(ctx, t) { // the students, backs of heads in the foreground
  const cols = ['#2A1E1A', '#3A2621', '#4A3F38', '#231a17', '#2A1E1A'], tops = [PAL.coral, PAL.plum, PAL.avocado, PAL.blue, PAL.mustard];
  for (let i = 0; i < 5; i++) {
    const x = 160 + i * 400 + (i % 2) * 40, y = 1080 + 40 - (i % 2) * 30, bob = Math.sin(twos(t) * 2 + i) * 3;
    shape(ctx, ellipse(x, y + 40, 150, 90, 30), { fill: tops[i], line: 4, seed: 60 + i });
    shape(ctx, ellipse(x, y - 70 + bob, 72, 84, 30), { fill: cols[i], line: 0, seed: 70 + i, grain: 0.3 });
    if (i % 2 === 0) shape(ctx, ellipse(x + 6, y - 150 + bob, 36, 30, 20), { fill: cols[i], line: 0, seed: 80 + i, grain: 0.3 });
  }
}
const GUARD = { armF: { a1: 2.5, a2: 3.0, hand: 'grip' }, armB: { a1: 2.3, a2: 3.0, hand: 'grip' }, legF: { a1: 0.22, a2: 0 }, legB: { a1: -0.22, a2: 0 }, lean: 0.05 };
const lerpA = (a, b, k) => ({ a1: lerp(a?.a1 ?? 0, b?.a1 ?? 0, k), a2: lerp(a?.a2 ?? 0, b?.a2 ?? 0, k), hand: k > 0.5 ? (b?.hand ?? a?.hand) : (a?.hand ?? b?.hand) });
function mix(a, b, k) { const o = {}; for (const key of ['armF', 'armB', 'legF', 'legB']) o[key] = lerpA(a[key] || GUARD[key], b[key] || a[key] || GUARD[key], k); o.lean = lerp(a.lean ?? 0, b.lean ?? a.lean ?? 0, k); return o; }
// where she stands so the strike ends 22 px short of the target
function strikeX(s) {
  const pose = Object.assign({ dir: 1 }, mix(GUARD, s.strike, 1)); const J = joints(pose);
  const e = s.end === 'ha' ? J.armF.ha : s.end === 'el' ? J.armF.el : s.end === 'kn' ? J.legF.knee : J.legF.foot;
  return AX + s.tgt[0] * ARJUN.s - e[0] * MEENA.s - 22;
}
// the strike envelope: anticipation, fast action, hold (stopped short), recover
function strikeK(t, t0) {
  if (t < t0 - 0.45 || t > t0 + 2.2) return { k: 0, x: 0 };
  if (t < t0) return { k: -0.15 * ss(seg(t, t0 - 0.45, t0 - 0.1)), x: 0.2 * ss(seg(t, t0 - 0.45, t0)) };
  if (t < t0 + 0.2) return { k: eo(seg(t, t0, t0 + 0.2)), x: 1 };
  if (t < t0 + 1.5) return { k: 1, x: 1, hold: true };
  const r = ss(seg(t, t0 + 1.5, t0 + 2.2)); return { k: 1 - r, x: 1 - r };
}
function stage(ctx, t, s, o = {}) {
  const ks = strikeTimes(s).map(k => strikeK(t, k)).find(e => e.k !== 0 || e.x !== 0) || { k: 0, x: 0 };
  const baseX = AX - 380, sx = strikeX(s);
  const pose = Object.assign({ x: lerp(baseX, sx, ks.x), y: GY, dir: 1 }, ks.k >= 0 ? mix(GUARD, s.strike, ks.k) : mix(GUARD, { lean: -0.12, armF: { a1: 2.7, a2: 3.1, hand: 'grip' } }, -ks.k / 0.15));
  pose.face = speaking(t, false) ? 'talk' : ks.hold ? 'squint' : 'purse'; pose.open = open(t);
  const flinch = ks.hold ? 1 : ks.k > 0.6 ? ks.k : 0;
  const ap = { x: AX, y: GY, dir: -1, lean: -0.18 * flinch, face: flinch > 0.3 ? 'wow' : speaking(t, true) ? 'talk' : 'neutral', sweat: true, open: open(t),
    armF: flinch > 0.3 ? { a1: 2.7, a2: 3.0, hand: 'open' } : { a1: 0.05, a2: 0.1, hand: 'open' }, armB: flinch > 0.3 ? { a1: 2.5, a2: 3.0, hand: 'open' } : undefined,
    legF: s.id === 't8' && flinch > 0.3 ? { a1: 0.2, a2: -0.2 } : { a1: 0.12, a2: 0 }, legB: { a1: -0.12, a2: 0 } };
  drawFigure(ctx, ARJUN, ap, t);
  drawFigure(ctx, MEENA, pose, t);
  // the stop-short starburst at the target
  if (ks.hold) {
    const tx = AX + s.tgt[0] * ARJUN.s, ty = GY + s.tgt[1] * ARJUN.s, a = back(clamp((t % 1e9 - 0) * 0 + 1));
    star(ctx, tx - 12, ty, 46, { n: 10, inner: 0.5, fill: PAL.mustard, rot: twos(t) * 0.4 });
    sparkle(ctx, tx - 12, ty, 24, { fill: PAL.white, rot: twos(t) });
  }
}
function medallion(ctx, x, y, r, label, a) {
  if (a <= 0) return; const k = back(clamp(a / 0.25), 2.4);
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  star(ctx, 0, 0, r * 1.35, { n: 12, inner: 0.78, fill: PAL.mustard });
  shape(ctx, ellipse(0, 0, r, r, 40), { fill: PAL.ink, line: 3, seed: 600, grain: 0.2 });
  text(ctx, label, 0, r * 0.36, { font: `${Math.round(r * 1.05)}px Slab`, fill: PAL.paper, align: 'center', plate: PAL.coral });
  ctx.restore();
}
function header(ctx, s, i, lt) {
  medallion(ctx, 150, 140, 62, String(i + 1), lt);
  const a = clamp((lt - 0.2) / 0.25); if (a <= 0) return;
  ctx.save(); ctx.globalAlpha = a; ctx.translate((1 - eo(a)) * -60, 0);
  text(ctx, `TARGET ${i + 1} OF 8`, 240, 112, { font: '600 26px Jost', fill: PAL.ink, track: 4 });
  text(ctx, s.name, 240, 178, { font: '64px Slab', fill: PAL.ink, plate: PAL.paper });
  ctx.restore();
}
function callout(ctx, cx, cy, r, a, fill, drawIn) {
  if (a <= 0) return; const k = back(clamp(a / 0.3), 1.4);
  ctx.save(); ctx.translate(cx, cy); ctx.scale(k, k);
  ctx.save(); path(ctx, ellipse(0, 0, r, r, 64)); ctx.clip();
  plane(ctx, rect(-r - 20, -r - 20, 2 * r + 40, 2 * r + 40), fill); drawIn(ctx); ctx.restore();
  ink(ctx, ellipse(0, 0, r, r, 64), 6, { closed: true, breaks: 0.12, seed: 620 });
  ctx.restore();
}
function caption(ctx, t) {
  const L = LINES.filter(L => t >= L.t - 0.05 && t < L.t + Math.max(1.8, L.d + 0.6)).pop(); if (!L) return;
  const end = L.t + Math.max(1.8, L.d + 0.6), al = Math.min(clamp((t - L.t + 0.05) / 0.18), clamp((end - t) / 0.15));
  const f = fit(ctx, L.txt, '500 {px}px Jost', 40, 1300, 2, 30);
  const bw = Math.max(...f.lines.map(s => measure(ctx, s, f.font))) + 120, bh = f.lines.length * 50 + 34, cx = W / 2, by = H - 50 - bh;
  ctx.save(); ctx.globalAlpha = al;
  shape(ctx, rrect(cx - bw / 2, by, bw, bh, 22), { fill: L.bf ? PAL.blueL : PAL.paper, line: 3, seed: 900, grain: 0.15, breaks: 0.1 });
  const r = twos(t) * 1.4; sparkle(ctx, cx - bw / 2 + 34, by + bh / 2, 16, { fill: PAL.coral, rot: r }); sparkle(ctx, cx + bw / 2 - 34, by + bh / 2, 16, { fill: PAL.coral, rot: -r });
  f.lines.forEach((s, i) => text(ctx, s, cx, by + 52 + i * 50, { font: f.font, fill: PAL.ink, align: 'center' }));
  ctx.restore();
}

const SHOTS = [];
const shot = (a, b, fn) => SHOTS.push([a, b, fn]);
shot(0, 5, (ctx, t, lt) => {
  plane(ctx, rect(0, 0, W, H), PAL.coralL);
  rays(ctx, 960, 540, 30, 1400, PAL.coral, { rot: lt * 0.04, alpha: 0.5 });
  const a = seg(lt, 0.3, 0.9);
  ctx.save(); ctx.globalAlpha = a;
  text(ctx, 'a self-defence class', 960, 430, { font: '700 64px Oleo', fill: PAL.ink, align: 'center' });
  text(ctx, 'EIGHT TARGETS', 960, 580, { font: '140px Slab', fill: PAL.paper, align: 'center', plate: PAL.ink });
  ctx.restore();
});
shot(5, 13, (ctx, t, lt) => {
  hall(ctx);
  ctx.save(); camera(ctx, 900, 620, lerp(0.95, 1.05, ss(lt / 8)));
  drawFigure(ctx, ARJUN, { x: AX, y: GY, dir: -1, face: speaking(t, true) ? 'talk' : lt > 4 ? 'wow' : 'neutral', open: open(t), sweat: lt > 4,
    armF: lt > 3 && lt < 5 ? { a1: -2.5, a2: -2.8, hand: 'open' } : undefined });
  drawFigure(ctx, MEENA, { x: AX - 380, y: GY, dir: 1, face: speaking(t, false) ? 'talk' : 'purse', open: open(t),
    armF: lt > 3.4 && lt < 6 ? { a1: 1.5, a2: 1.4, hand: 'open' } : { a1: 0.2, a2: 0.4, hand: 'open' } });
  ctx.restore();
  classHeads(ctx, t);
});
STEPS.forEach((s, i) => {
  const t0 = s.t, big = s.len === 12;
  // angle A: the wide side view over the students' heads
  shot(t0, t0 + 5, (ctx, t, lt) => {
    hall(ctx, i % 2 ? PAL.tealL : PAL.mustardL, PAL.kraftL);
    ctx.save(); camera(ctx, 900, 620, lerp(1.0, 1.08, ss(lt / 5))); stage(ctx, t, s); ctx.restore();
    classHeads(ctx, t); header(ctx, s, i, lt);
  });
  // angle B: the reverse angle, closer
  shot(t0 + 5, t0 + (big ? 7.5 : 8), (ctx, t, lt) => {
    hall(ctx, PAL.blueL, PAL.kraftL);
    const ty = GY + s.tgt[1] * ARJUN.s;
    ctx.save(); camera(ctx, AX - 160, lerp(ty, GY - 280, 0.4), 1.7, 0, true); stage(ctx, t, s); ctx.restore();
    if (!big) callout(ctx, 1620, 300, 200, lt - 1.8, PAL.paper, c => {
      c.save(); c.scale(2.4, 2.4); c.translate(-(AX + s.tgt[0] * ARJUN.s), -(GY + s.tgt[1] * ARJUN.s)); stage(c, s.t + 7.0 > t ? t : t, s); c.restore();
    });
    header(ctx, s, i, 9);
  });
  if (big) {
    // angle C: low and tilted, on the knee
    shot(t0 + 7.5, t0 + 9.6, (ctx, t, lt) => {
      hall(ctx, PAL.pink, PAL.kraftL);
      ctx.save(); camera(ctx, AX - 170, GY - 300, 1.55, -0.07); stage(ctx, t, s); ctx.restore();
      header(ctx, s, i, 9);
    });
    // angle D: the manual diagram: hip drive, balance, knee path
    shot(t0 + 9.6, t0 + 12, (ctx, t, lt) => {
      hall(ctx, PAL.paper, PAL.paperD);
      ctx.save(); camera(ctx, AX - 200, GY - 300, 1.5);
      const k = ss(seg(lt, 0.3, 1.2));
      drawFigure(ctx, ARJUN, { x: AX, y: GY, dir: -1, face: 'wow', sweat: true });
      drawFigure(ctx, MEENA, Object.assign({ x: strikeX(s), y: GY, dir: 1, face: 'purse' }, mix(GUARD, s.strike, k)));
      const J = joints(Object.assign({ dir: 1 }, mix(GUARD, s.strike, 1))), kx = strikeX(s) + J.legF.knee[0] * MEENA.s, ky = GY + J.legF.knee[1] * MEENA.s;
      const pts = []; for (let u = 0; u <= 1; u += 0.05) pts.push([lerp(kx - 110, kx, u), lerp(GY - 60, ky, u) - Math.sin(u * Math.PI) * 60]);
      ink(ctx, pts, 8, { color: PAL.coral, upto: seg(lt, 0.2, 1.0), seed: 90 });
      ink(ctx, [[strikeX(s) + 40, GY - 470], [strikeX(s) + 40, GY]], 4, { color: PAL.teal, seed: 91, taper: false });
      ctx.restore();
      ctx.save(); ctx.globalAlpha = seg(lt, 0.8, 1.1);
      text(ctx, 'HIP DRIVES UP', 1380, 320, { font: '64px Slab', fill: PAL.coralD, plate: PAL.paperD });
      text(ctx, 'STAND TALL', 1380, 410, { font: '64px Slab', fill: PAL.tealD, plate: PAL.paperD });
      ctx.restore();
      header(ctx, s, i, 9);
    });
  }
});
// the eight targets, held still
shot(81, 87, (ctx, t, lt) => {
  plane(ctx, rect(0, 0, W, H), PAL.paper);
  rays(ctx, 1100, 560, 30, 1400, PAL.mustardL, { alpha: 0.5 });
  ctx.save(); camera(ctx, AX - 100, GY - 250, 1.25);
  drawFigure(ctx, ARJUN, { x: AX, y: GY, dir: -1, face: 'wow', sweat: true });
  STEPS.forEach((s, i) => { const x = AX + s.tgt[0] * ARJUN.s, y = GY + s.tgt[1] * ARJUN.s, ox = -150 - (i % 2) * 120;
    ink(ctx, [[x + ox + 30, y], [x - 6, y]], 3, { seed: 100 + i, upto: seg(lt, 0.2 + i * 0.12, 0.5 + i * 0.12) });
    medallion(ctx, x + ox, y, 26, String(i + 1), lt - 0.2 - i * 0.12); });
  ctx.restore();
  if (lt < 0.5) plane(ctx, rect(0, H - lt / 0.5 * H * 1.1, W, H * 1.2), PAL.coralL);
});
// the class practises; the volunteer faints untouched; she giggles
shot(87, 94, (ctx, t, lt) => {
  hall(ctx);
  ctx.save(); camera(ctx, 900, 620, lerp(1.0, 1.25, ss(seg(t, 89, 93))));
  const fall = ss(seg(t, 89.6, 90.4));
  ctx.save(); ctx.translate(AX + 60, GY); ctx.rotate(-fall * 1.45); ctx.translate(-(AX + 60), -GY);
  drawFigure(ctx, ARJUN, { x: AX, y: GY, dir: -1, face: speaking(t, true) ? 'talk' : fall > 0.5 ? 'squint' : 'wow', sweat: true, open: open(t), armF: { a1: 1.2, a2: 1.5, hand: 'open' } });
  ctx.restore();
  const gig = t > 90.4 ? Math.abs(Math.sin(twos(t) * 9)) * 6 : 0;
  drawFigure(ctx, MEENA, { x: AX - 380, y: GY - gig, dir: 1, face: t > 90.4 ? (Math.floor(t * 6) % 2 ? 'giggle' : 'purse') : 'purse',
    armF: t > 90.4 ? { a1: 2.6, a2: 2.9, hand: 'flat' } : { a1: 1.81, a2: 0.3, hand: 'grip' }, legF: t > 88 && t < 89.4 ? { a1: 1.8, a2: 0.3 } : undefined });
  ctx.restore();
  classHeads(ctx, t);
  if (t > 90.6) { sparkle(ctx, 640, 260, 30 * back(seg(t, 90.6, 90.9)), { fill: PAL.coral, rot: t }); sparkle(ctx, 720, 200, 20 * back(seg(t, 90.8, 91.1)), { fill: PAL.mustard, rot: -t }); }
});

export function renderFilm(ctx, t, Q) {
  setClock(t);
  ctx.fillStyle = PAL.paper; ctx.fillRect(0, 0, W, H);
  const S = SHOTS.find(([a, b]) => t >= a && t < b) || SHOTS[SHOTS.length - 1];
  ctx.save(); S[2](ctx, t, t - S[0]); ctx.restore();
  paperFinish(ctx, W, H, 1);
  if (!Q?.get?.('nosubs')) caption(ctx, t);
}
export function texts(t) {
  const out = [];
  if (t >= 0.5 && t < 5) out.push({ id: 'title', text: 'a self-defence class EIGHT TARGETS', x0: 400, y0: 380, x1: 1520, y1: 600 });
  const s = STEPS.find(s => t >= s.t + 0.45 && t < s.t + s.len); if (s) out.push({ id: s.id, text: s.name, x0: 240, y0: 80, x1: 900, y1: 190 });
  return out;
}
