// NIGHT LIGHT — shots 15–22: the reveal, 8:59, the child, the choice, the pull-back, tea, the wink, the title.
import { PAL, shape, ink, ellipse, spline, xform, move, rrect, rect, TAU, clamp, lerp, seg, ss, eo, eio, back, twos, hash, path, starPts, sparkle, text, measure } from './engine/toon.js';
import { COL, RIG, drawYoung, drawOld, caneProp, kidFace, kidBack, tinyMan, drawHand, drawTorch } from './engine/cast.js';
import { LT, deskLamp, desk, cup, steamCurls, clockFace, snow, winPos, isFace, thermos } from './engine/props.js';
import { W, H, night, lit, conePts, glow, flick, callout, burst, shards, irisClip, irisRing } from './engine/fx.js';
import { walkPose, oldWalk, blinkAt, shiver, bodyPt, aimAt } from './anim.js';
import { beamLights, beamTint, streetLayer, roomFrame, WV, windowView } from './scenesA.js';
import { endOffice, DESK, huddle } from './scenesB.js';

const Y = RIG.young, O = RIG.old;
const HOSP = [1290, 560];                       // where the hospital sits behind the end-office window
const KIDWIN = [HOSP[0] + 15, HOSP[1] + 33];   // centre of the child's lit window, seen from the office
const faceLit = (f, c) => (isFace(f, c) ? 1 : 0);
const ROOM = '#66749A';   // the end office with the corridor door open: dim, but faces read

// the child in the far lit window (hospital coordinates: the window is w x h at wx,wy)
function kidInWindow(g, wx, wy, w, h) {
  const cx = wx + w * 0.5, by = wy + h;
  shape(g, ellipse(cx, by - 2, 26, 16, 16), { fill: COL.kPj, line: 3, seed: 860, grain: 0 });
  shape(g, ellipse(cx, by - 30, 16, 17, 16), { fill: COL.skin, line: 3, seed: 861, grain: 0 });
  shape(g, [[cx - 17, by - 32], [cx - 14, by - 46], [cx, by - 52], [cx + 14, by - 46], [cx + 17, by - 32]], { fill: COL.kCap, line: 3, seed: 862, grain: 0 });
  shape(g, ellipse(cx + 2, by - 54, 5, 5, 8), { fill: COL.kCap2, line: 2, seed: 863, grain: 0 });
}
const KID = { r: 2, c: 4, draw: kidInWindow };
const hlitOn = (r, c) => (r === 2 && c === 4 ? 1 : (hash(r, c, 3) > 0.7 ? 1 : 0));
const hlitOff = (r, c) => (hash(r, c, 3) > 0.7 && !(r === 2 && c === 4) ? 1 : 0);

// the end office after the crash: door open on the lit corridor, the broken lamp on the floor
function officeAfter(ctx, A, o = {}) {
  endOffice(ctx, A, { clockH: o.clockH ?? 8, clockM: o.clockM ?? 59, door: false, hosp: HOSP, child: KID, hlit: o.hlit || hlitOn });
  shape(ctx, rect(60, 300, 290, 580), { fill: '#3B4766', line: 3.6, seed: 2015, grain: 0.3 });
  shape(ctx, rect(80, 320, 250, 560), { fill: '#E6C99A', line: 2.6, seed: 2018, grain: 0.2 });
  shape(ctx, rect(80, 812, 250, 68), { fill: '#C9A878', line: 0, off: [0, 0], grain: 0.2 });
  shape(ctx, [[330, 320], [384, 296], [384, 906], [330, 880]], { fill: '#6C4F37', line: 3.2, seed: 2019, grain: 0.3 });
  desk(ctx, DESK.x, DESK.y, DESK.w, DESK.h, { seed: 2020 });
  deskLamp(ctx, 760, 884, { on: false, k: 1.05, tip: -1.45, seed: 2040 });
  ink(ctx, spline([[740, 870], [700, 880], [620, 878], [570, 872]], false, 6), 3.4, { seed: 2030, taper: false });
  shards(ctx, 720, 884, 99, 56.5, { n: 14 });
}
// the torch lying on the desk where the lamp stood, aimed out through the glass at the child's window
const TORCH_ON_DESK = { x: 950, y: DESK.y - 12, a: Math.atan2(KIDWIN[1] - (DESK.y - 12), KIDWIN[0] - 950) };
function torchOnDesk(ctx, on, fl = 1) { return drawTorch(ctx, TORCH_ON_DESK.x, TORCH_ON_DESK.y, TORCH_ON_DESK.a, 0.95, on, fl); }
const doorLights = g => { lit(g, rect(80, 320, 250, 560), 1); lit(g, [[80, 882], [330, 882], [620, 1300], [-160, 1300]], 0.6); };
const windowLights = g => { lit(g, rect(904, 144, 592, 492), 0.45); lit(g, [[904, 882], [1496, 882], [1700, 1300], [760, 1300]], 0.3); };
function stage(ctx, cx, cy, z) { ctx.translate(W / 2, H / 2); ctx.scale(z, z); ctx.translate(-cx, -cy); }

// ======================================================================= SHOT 15 · 66–70 · he bursts out: the monster is a tiny old watchman
export function sReveal(ctx, t) {
  const A = t + 66, Ad = twos(A);
  let cx = 600, cy = 640;
  if (A >= 66.5 && A < 66.8) { const k = (1 - (A - 66.5) / 0.3) * 12; cx += Math.sin(Ad * 70) * k; cy += Math.cos(Ad * 61) * k; }
  ctx.save(); stage(ctx, cx, cy, 1.15);
  officeAfter(ctx, A);
  // the watchman: steps in, startles, his cap flips, he lands on his behind
  burst(ctx, 330, 780, A, 66.5, 0.45, { r: 170, n: 12 });
  const op = { x: 300, y: 888, s: 0.98, dir: 1, face: 'neutral', glint: true, flask: true, shadow: true };
  let caneDown = false;
  if (A < 66.12) { Object.assign(op, { face: 'shock', hy: -16, arms: { F: [-1.0, -1.5], B: [-2.0, -2.4] }, capOff: { dx: 4, dy: -46, rot: 0.25 } }); }
  else if (A < 66.5) { const u = ss(seg(Ad, 66.12, 66.5)); Object.assign(op, { face: 'shock', lean: -0.6 * u, crouch: 118 * u, legs: { F: [1.4 * u, 0.2], B: [1.2 * u, 0.3] }, arms: { F: [-1.2 - u, -1.6 - u], B: [-2.2, -2.6] }, capOff: { dx: -30 * u, dy: -46 - 70 * u, rot: 0.25 + 2.2 * u } }); caneDown = true; }
  else { Object.assign(op, { face: A < 69 ? 'shock' : 'worried', crouch: 118, lean: -0.12, legs: { F: [1.45, 0.12], B: [1.32, 0.24] }, capOff: { dx: -14, dy: 6, rot: -0.38 }, look: A >= 69 ? [3, -5] : [2, -2] }); caneDown = true;
    op.reach = { F: bodyPt(op, 232, 884, 1), B: bodyPt(op, 250, 880, 1) }; op.hands = { F: 'open', B: 'open' }; }
  if (!caneDown) op.prop = caneProp(150, 0.1);
  op.blink = blinkAt(A, [68.0]);
  drawOld(ctx, op);
  if (caneDown) { const u = A < 66.5 ? seg(Ad, 66.12, 66.5) : 1; const p = [lerp(420, 470, u), lerp(760, 872, u * u)], a = lerp(-1.4, -0.05, u);
    ink(ctx, [p, [p[0] + Math.cos(a) * 150, p[1] + Math.sin(a) * 150]], 9, { color: COL.caneD, seed: 2200, taper: false }); ink(ctx, [p, [p[0] + Math.cos(a) * 150, p[1] + Math.sin(a) * 150]], 5, { color: COL.cane, seed: 2201, taper: false }); }
  // the young man: bursts out from under the desk, torch blazing; freezes; lowers it, clicks it off, offers a hand
  const P = { x: 760, y: 888, s: 0.92, dir: -1, face: 'scared', shadow: true, torch: { on: A < 68.75 }, scarf: 3.0 };
  let tg = [330, 640];
  if (A < 66.25) { const u = ss(seg(Ad, 66.0, 66.25)); huddle(P, 1 - u); P.x = lerp(1080, 760, u); P.lean = lerp(0.8, 0.3, u); P.dir = -1; P.legs = { F: [0.7 * u + 2.05 * (1 - u), 0.3], B: [-0.5 * u, 0.4] }; }
  else if (A < 68.5) { Object.assign(P, { lean: 0.22, crouch: 40, legs: { F: [0.62, 0.34], B: [-0.5, 0.1] } }); P.face = A < 66.5 ? 'scared' : 'shock'; P.look = [2, 1]; }
  else if (A < 69.0) { Object.assign(P, { lean: 0.08, crouch: 14, legs: { F: [0.3, 0.2], B: [-0.25, 0.1] } }); P.face = 'worried'; tg = [560, 880]; }
  else { const u = ss(seg(Ad, 69.0, 69.6)); P.x = lerp(760, 600, u); Object.assign(P, { lean: 0.3 * u, crouch: 30 * u }); P.face = 'tender'; tg = [500, 900];
    P.reach = { F: aimAt(P, 560, 900, Y, 0.5), B: bodyPt(P, lerp(560, 420, u), lerp(760, 720, u), 1) }; P.hands = { B: 'open' }; P.look = [3, 4]; }
  if (!P.reach) P.reach = { F: aimAt(P, tg[0], tg[1], Y, 0.72) };
  P.blink = blinkAt(A, [68.0]);
  const out = drawYoung(ctx, P);
  let b = null;
  night(ctx, ROOM, g => { doorLights(g); windowLights(g); if (P.torch.on && out.lens) b = beamLights(g, out.lens, tg, { spread: 0.17, spill: 0 }); });
  if (b) beamTint(ctx, out.lens, tg, b);
  ctx.restore();
}

// ======================================================================= SHOT 16 · 70–73 · the broken lamp, the clock at 8:59, he hobbles to the window
export function sClock(ctx, t) {
  const A = t + 70, Ad = twos(A);
  const cx = A < 71.9 ? 640 : lerp(640, 820, eio(seg(A, 71.9, 73.0)));
  ctx.save(); stage(ctx, cx, 620, 1.2);
  officeAfter(ctx, A, { clockM: 59 });
  const st = ss(seg(Ad, 71.9, 72.3));
  const P = { x: lerp(640, 600, st), y: lerp(888, 860, st), s: lerp(0.92, 0.88, st), dir: -1, face: 'worried', shadow: true, torch: { on: false }, scarf: 2.5 };
  if (A >= 72.1) { P.dir = 1; P.look = [3, 0]; }
  P.reach = { F: aimAt(P, P.x + P.dir * 50, 900, Y, 0.55) };
  drawYoung(ctx, P);
  const op = { x: 440, y: 888, s: 0.98, dir: 1, face: 'worried', glint: true, flask: true, shadow: true, prop: caneProp(150, 0.1) };
  if (A < 70.5) { op.tilt = 0.32; op.look = [3, 7]; }
  else if (A < 72.0) { op.tilt = -0.34; op.look = [1, -7]; op.face = A < 70.9 ? 'shock' : 'worried'; op.hy = A < 70.62 ? -10 : 0; }
  else { const u = seg(Ad, 72.0, 73.0); op.x = lerp(440, 860, u); op.y = 900; Object.assign(op, oldWalk(u * 3.2)); op.lean = 0.2; op.face = 'worried'; }
  op.blink = blinkAt(A, [71.4]);
  drawOld(ctx, op);
  night(ctx, ROOM, g => { doorLights(g); windowLights(g); });
  ctx.restore();
  // call-out: the wall clock — 8:59, the second hand ticking
  callout(ctx, t, 0.5, 1.9, 1420, 330, 200, (g, r) => {
    shape(g, rect(-r, -r, 2 * r, 2 * r), { fill: '#7FA0B4', line: 0, off: [0, 0], grain: 0.3 });
    clockFace(g, 0, 0, 150, 8, 59, { seed: 2210 });
    const sa = -Math.PI / 2 + Math.floor(A * 2) / 2 * (TAU / 60) * 2 + 4.6;
    ink(g, [[0, 0], [Math.cos(sa) * 128, Math.sin(sa) * 128]], 3.2, { seed: 2211, taper: false, color: COL.scarf });
  }, { leader: [(560 - cx) * 1.2 + 960, (300 - 620) * 1.2 + 540] });
}

// ======================================================================= SHOT 17 · 73–77 · across the street: a child at a hospital window
// the two of them from behind, backlit by the window: darkened colours, a rim of light along the top edges
function rim(ctx, pts, w, seed) { ctx.save(); ctx.globalAlpha = 0.6; ink(ctx, spline(pts, false, 6), w, { color: COL.light, seed, taper: true }); ctx.restore(); }
function backYoung(ctx, x, y, s) {   // (x,y) = base of the neck
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  shape(ctx, spline([[-130, 330], [-122, 60], [-70, 4], [70, 4], [122, 60], [130, 330]], true, 6), { fill: '#2C3754', line: 4.5, seed: 2240, grain: 0.3 });
  shape(ctx, ellipse(-62, -62, 13, 19, 14), { fill: '#7A6160', line: 3.4, seed: 2241, grain: 0 });
  shape(ctx, ellipse(62, -62, 13, 19, 14), { fill: '#7A6160', line: 3.4, seed: 2242, grain: 0 });
  shape(ctx, ellipse(0, -60, 60, 66, 40), { fill: '#3E2E28', line: 4.5, seed: 2243, grain: 0.2 });
  shape(ctx, spline([[-68, -78], [-60, -128], [-10, -150], [52, -134], [70, -86], [30, -96], [-30, -96]], true, 6), { fill: '#4A3A2C', line: 4.5, seed: 2244, grain: 0.3 });
  shape(ctx, spline([[-66, -6], [0, 8], [66, -6], [70, 22], [0, 36], [-70, 22]], true, 6), { fill: '#8A3A2A', line: 4, seed: 2245, grain: 0.2 });
  shape(ctx, [[18, 20], [46, 18], [52, 150], [26, 152]], { fill: '#8A3A2A', line: 3.6, seed: 2246, grain: 0.2 });
  rim(ctx, [[-62, -112], [-20, -148], [40, -142], [66, -100]], 9, 2247);
  rim(ctx, [[-118, 70], [-78, 16], [-20, 6]], 8, 2248); rim(ctx, [[20, 6], [78, 16], [118, 70]], 8, 2249);
  ctx.restore();
}
function backOld(ctx, x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  shape(ctx, spline([[-150, 330], [-144, 70], [-86, 6], [86, 6], [144, 70], [150, 330]], true, 6), { fill: '#1F4B4A', line: 4.5, seed: 2250, grain: 0.3 });
  shape(ctx, ellipse(0, -52, 58, 60, 40), { fill: '#7A6160', line: 4.5, seed: 2251, grain: 0.15 });
  shape(ctx, spline([[-58, -40], [-50, -6], [0, 8], [50, -6], [58, -40], [0, -24]], true, 6), { fill: '#B8B4C4', line: 3.4, seed: 2252, grain: 0.1 });
  shape(ctx, ellipse(-58, -48, 11, 16, 12), { fill: '#7A6160', line: 3, seed: 2253, grain: 0 });
  shape(ctx, ellipse(58, -48, 11, 16, 12), { fill: '#7A6160', line: 3, seed: 2254, grain: 0 });
  shape(ctx, [[-62, -70], [-56, -132], [56, -132], [62, -70]], { fill: '#232A44', line: 4.5, seed: 2255, grain: 0.2 });
  shape(ctx, rect(-64, -80, 128, 14), { fill: '#161B30', line: 3, seed: 2256, grain: 0 });
  ink(ctx, spline([[-66, -26], [-84, -16], [-92, -30]], false, 5), 9, { color: '#B8B4C4', seed: 2257, taper: true });
  ink(ctx, spline([[66, -26], [84, -16], [92, -30]], false, 5), 9, { color: '#B8B4C4', seed: 2258, taper: true });
  rim(ctx, [[-54, -128], [0, -134], [54, -128]], 8, 2259);
  rim(ctx, [[-138, 80], [-96, 20], [-30, 8]], 8, 2260); rim(ctx, [[30, 8], [96, 20], [138, 80]], 8, 2261);
  ctx.restore();
}
export function sHospital(ctx, t) {
  const A = t + 73, u = eio(seg(A, 73, 77));
  const z = lerp(1.5, 1.95, u), cx = lerp(1180, KIDWIN[0], u), cy = lerp(430, KIDWIN[1] - 40, u);
  ctx.save(); stage(ctx, cx, cy, z);
  officeAfter(ctx, A);
  night(ctx, ROOM, g => { windowLights(g); lit(g, rect(KIDWIN[0] - 30, KIDWIN[1] - 26, 60, 52), 1); });
  ctx.restore();
  // over their shoulders (a nearer layer, so it moves less than the push)
  const k = 1 + 0.05 * u;
  backYoung(ctx, 520 - 30 * u, 930, 1.2 * k);
  backOld(ctx, 1460 + 30 * u, 1010, 1.2 * k);
  const kw = [(KIDWIN[0] - cx) * z + 960, (KIDWIN[1] - cy) * z + 540];
  callout(ctx, t, 1.0, 3.8, 1440, 300, 210, (g, r) => {
    shape(g, rect(-r, -r, 2 * r, 2 * r), { fill: A < 76 ? '#EBD9A6' : '#E3CB92', line: 0, off: [0, 0], grain: 0.3 });
    ink(g, [[0, -r], [0, r]], 6, { seed: 2230, taper: false, color: '#B9AC8E' });
    kidFace(g, 0, 10, 120, A < 76 ? 'hope' : 'droop', A);
    if (A < 76) { drawHand(g, -110, 110, -Math.PI / 2, 'flat', 1, 1.6); drawHand(g, 110, 110, -Math.PI / 2, 'flat', -1, 1.6); }
  }, { leader: kw });
}

// ======================================================================= SHOT 18 · 77–80 · the choice: he sets his torch on the desk and switches it on
export function sChoice(ctx, t) {
  const A = t + 77, Ad = twos(A), u = eio(seg(A, 77, 80));
  ctx.save(); stage(ctx, lerp(760, 960, u), lerp(620, 600, u), lerp(1.2, 1.5, u));
  officeAfter(ctx, A);
  const placed = A >= 78.6, on = A >= 79.0, fl = A < 79.3 ? 1 : A < 79.45 ? 0 : A < 79.6 ? 1 : A < 79.75 ? 0 : 1;
  // the watchman pats his empty pockets
  const op = { x: 520, y: 888, s: 0.98, dir: 1, face: 'worried', glint: true, flask: true, shadow: true, prop: caneProp(150, 0.1, 'B') };
  if (A < 78.6) { const p = Math.floor(Ad * 4) % 2; op.reach = { F: [p ? 46 : 30, -150 + (p ? -10 : 8), 1] }; op.tilt = 0.12; }
  else { op.tilt = -0.15; op.look = [3, -4]; op.face = on ? 'tender' : 'worried'; }
  drawOld(ctx, op);
  // the young man: looks at the lamp, at the old man, at his torch; then sets it down and switches it on
  const P = { x: 800, y: 888, s: 0.92, dir: 1, face: 'worried', shadow: true, scarf: 2.4 };
  if (A < 77.5) { P.tilt = 0.3; P.look = [2, 7]; P.torch = { on: false }; P.reach = { F: aimAt(P, 880, 860, Y, 0.45) }; }
  else if (A < 78.0) { P.dir = -1; P.look = [4, 0]; P.torch = { on: false }; P.reach = { F: aimAt(P, 600, 860, Y, 0.45) }; }
  else if (A < 78.4) { P.torch = { on: false }; P.reach = { F: bodyPt(P, 860, 530, 1) }; P.look = [5, -1]; P.tilt = 0.1; P.face = 'determined'; }
  else if (A < 78.6) { P.torch = { on: false }; P.reach = { F: bodyPt(P, 930, 600, 1) }; P.lean = 0.2; P.face = 'determined'; }
  else { const k = A < 79.1 ? 1 : 1 - ss(seg(Ad, 79.1, 79.5)); P.reach = { F: bodyPt(P, lerp(860, 960, k), lerp(760, 590, k), 1) }; P.hands = { F: 'open' }; P.lean = 0.2 * k; P.face = on ? 'tender' : 'determined'; P.look = [5, -2]; }
  P.blink = blinkAt(A, [77.9]);
  const out = drawYoung(ctx, P);
  let lens = null;
  if (placed) lens = torchOnDesk(ctx, on, fl);
  const beamOn = on && fl > 0.5;
  const tgt = KIDWIN;
  let b = null;
  night(ctx, ROOM, g => { doorLights(g); windowLights(g); if (beamOn && lens) b = beamLights(g, lens, tgt, { spread: 0.1, spill: 0 }); });
  if (b) beamTint(ctx, lens, tgt, b, 1.2);
  ctx.restore();
}

// ======================================================================= SHOT 19 · 80–90 · the pull-back: the windows are a face, and the first shot was the child's view
const PIV = winPos(11, 7);
const SEND = [WV.ox + (PIV[0] - WV.wx) * WV.z, WV.oy + (PIV[1] - WV.wy) * WV.z];
function windowDetail(A, wink = 1) {
  return (g, f, c, x, y, L) => {
    if (f !== 11 || c !== 7 || L < 0.5) return;
    // inside the torch window: the two of them, and the torch on the sill facing out
    silFront(g, x - 13, y + 38, 60, 'young', '#6B4E2A');
    silFront(g, x + 14, y + 38, 60, 'old', '#6B4E2A');
    if (wink > 0.5) { shape(g, ellipse(x, y + 29, 8, 8, 16), { fill: PAL.white, line: 0, off: [0, 0], grain: 0 }); sparkle(g, x, y + 29, 22, { rot: twos(A) * 0.8, fill: PAL.white, alpha: 0.9 }); }
  };
}
function silFront(g, x, y, h, kind, col) {   // a small figure facing out of a lit window; (x,y) = feet
  g.save(); g.translate(x, y); g.scale(h / 100, h / 100); g.fillStyle = col;
  if (kind === 'young') {
    g.fillRect(-9, -46, 7, 46); g.fillRect(2, -46, 7, 46);
    path(g, [[-15, -40], [15, -40], [12, -84], [-12, -84]]); g.fill();
    g.beginPath(); g.ellipse(0, -93, 8, 9.5, 0, 0, TAU); g.fill();
    path(g, [[-11, -98], [10, -99], [14, -101], [8, -107], [-9, -106]]); g.fill();
    g.fillStyle = COL.scarf; path(g, [[-10, -86], [10, -86], [9, -81], [-9, -81]]); g.fill(); path(g, [[3, -83], [8, -83], [9, -64], [4, -64]]); g.fill();
  } else {
    g.fillRect(-9, -22, 7, 22); g.fillRect(2, -22, 7, 22);
    g.beginPath(); g.ellipse(0, -40, 17, 22, 0, 0, TAU); g.fill();
    g.beginPath(); g.ellipse(0, -67, 9, 9.5, 0, 0, TAU); g.fill();
    path(g, [[-10, -72], [-9, -83], [9, -83], [10, -72]]); g.fill(); path(g, [[-13, -73], [13, -73], [13, -70], [-13, -70]]); g.fill();
    g.fillStyle = COL.stache; path(g, [[-8, -64], [0, -62], [8, -64], [10, -60], [0, -59], [-10, -60]]); g.fill();
  }
  g.restore();
}
function closeWindow(g, r, A, wave) {   // the torch window from outside, drawn natively for the call-out
  shape(g, rect(-r, -r, 2 * r, 2 * r), { fill: '#5D5680', line: 0, off: [0, 0], grain: 0.3 });
  shape(g, rect(-130, -170, 260, 330), { fill: LT.light, line: 5, seed: 2300, grain: 0.15 });
  shape(g, rect(-90, -130, 180, 250), { fill: LT.lightL, line: 0, seed: 2301, grain: 0.1 });
  const k = Math.sin(wave * TAU);
  drawYoung(g, { x: -48, y: 250, s: 0.36, dir: 1, face: 'happy', scarf: 2.6, reach: { F: [70 + k * 30, -560, -1] }, hands: { F: 'open' } });
  drawOld(g, { x: 62, y: 220, s: 0.42, dir: -1, face: 'happy', glint: true, reach: { F: [44 + k * 22, -330, -1] }, hands: { F: 'open' } });
  ink(g, [[0, -170], [0, 160]], 5, { seed: 2302, taper: false });
  shape(g, rect(-150, 150, 300, 26), { fill: '#4C4670', line: 4, seed: 2303, grain: 0.2 });
  shape(g, ellipse(0, 136, 18, 18, 20), { fill: COL.chrome, line: 3.4, seed: 2304, grain: 0 });
  shape(g, ellipse(0, 136, 11, 11, 16), { fill: PAL.white, line: 0, off: [0, 0], grain: 0 });
  sparkle(g, 0, 136, 46, { rot: twos(A) * 0.8, fill: PAL.white, alpha: 0.9 });
}
export function sPull(ctx, t) {
  const A = t + 80, Ad = twos(A);
  // nine bells, nine steps back: the camera holds on the two tiny figures, then jumps out one notch on each strike
  // (82.0, 82.5, … 86.0), each jump followed by a short settle, so the count to nine is seen as well as heard
  let e = 0.03 * ss(seg(A, 80.0, 82.0));
  for (let k = 0; k < 9; k++) { const b = 82 + 0.5 * k; e += (0.97 / 9) * (0.8 * eio(seg(A, b - 0.03, b + 0.15)) + 0.2 * seg(A, b + 0.15, b + 0.5)); }
  const z = Math.exp(lerp(Math.log(6), Math.log(WV.z), e)), rot = 0;
  const Sx = lerp(960, SEND[0], e), Sy = lerp(540, SEND[1], e);
  const ward = A < 86;
  ctx.save(); ctx.translate(Sx, Sy); ctx.rotate(rot); ctx.scale(z, z); ctx.translate(-PIV[0], -PIV[1]);
  streetLayer(ctx, A, faceLit, { lw: 3 / z, detail: windowDetail(A) });
  ctx.restore();
  snow(ctx, A, 0, 0, W, H, { n: 90, seed: 3, size: 2.4, speed: 60, wind: 18, alpha: 0.85 });
  snow(ctx, A, 0, 0, W, H, { n: 40, seed: 4, size: 4.2, speed: 110, wind: 30, alpha: 0.9 });
  // the hospital window frame arrives (a nearer layer, so it grows in from beyond the edges)
  if (z < 0.887) { const sw = 1 / (1 / z - 1.128); ctx.save(); ctx.translate(960, 540); ctx.scale(sw, sw); ctx.translate(-960, -540); roomFrame(ctx, A, { ward }); ctx.restore(); }
  // the child rises into the foreground, claps on the ninth bell, the ward light goes out, the child waves
  if (A >= 84.6) {
    const y = lerp(1520, 1150, back(seg(A, 84.6, 85.4), 1.3));
    let arms = 'hands', k = 0;
    if (A >= 85.75 && A < 86.6) { arms = 'clap'; k = (A - 85.5) * 2; }
    else if (A >= 86.6 && A < 87.0) arms = 'down';
    else if (A >= 87.0) { arms = 'wave'; k = (A - 87) * 2; }
    kidBack(ctx, 990, y, { s: 1.15, arms, k, lit: ward ? null : COL.light });
  }
  // two tiny figures wave back from the new eye
  if (A < 89.4) callout(ctx, t, 8.0, 9.6, 1530, 330, 200, (g, r) => closeWindow(g, r, A, (A - 88) * 1.5), { leader: SEND });
  else {   // iris: the call-out opens into the next scene
    const u = eio(seg(A, 89.4, 90.0)), r = lerp(200, 1200, u), icx = lerp(1530, 960, u), icy = lerp(330, 540, u);
    shape(ctx, ellipse(icx, icy, r + 13, r + 13, 64), { fill: PAL.paper, line: 0, seed: 612, grain: 0.2 });
    ctx.save(); irisClip(ctx, icx, icy, r); sTea(ctx, 0); ctx.restore();
    irisRing(ctx, icx, icy, r, 5);
  }
}

// ======================================================================= SHOT 20 · 90–94 · tea from the thermos
export function sTea(ctx, t) {
  const A = t + 90, Ad = twos(A);
  ctx.save(); stage(ctx, lerp(720, 740, t / 4), 600, lerp(1.35, 1.45, t / 4));
  officeAfter(ctx, A, { hlit: hlitOff, clockH: 9, clockM: 3 });
  const lens = torchOnDesk(ctx, true);
  // he holds out the cup (the thermos cap); the watchman pours; he warms his hands on it and sips
  const tilt = 1.75 * ss(seg(Ad, 90.25, 90.5)) * (1 - ss(seg(Ad, 91.5, 91.75)));
  const lift = ss(seg(Ad, 91.8, 92.3)), sip = ss(seg(Ad, 93.15, 93.35)) * (1 - ss(seg(Ad, 93.6, 93.8)));
  const cupB = [lerp(750, 752, lift), lerp(683, 600, lift) - 64 * sip];
  const op = { x: 580, y: 888, s: 0.98, dir: 1, face: 'happy', glint: true, shadow: true };
  const H = A < 91.9 ? [lerp(660, 705, tilt / 1.75), lerp(690, 610, tilt / 1.75)] : [lerp(660, 645, ss(seg(Ad, 91.9, 92.3))), lerp(690, 720, ss(seg(Ad, 91.9, 92.3)))];
  op.reach = { F: bodyPt(op, H[0], H[1] + 4, 1), B: [40, -118, 1] };
  op.blink = blinkAt(A, [93.1]);
  drawOld(ctx, op);
  const tk = 0.62, th = tilt, bot = [H[0] - 60 * tk * Math.sin(th), H[1] + 60 * tk * Math.cos(th)];
  thermos(ctx, bot[0], bot[1], { k: tk, tilt: th, cap: false, seed: 2400 });
  const mouth = [bot[0] + 134 * tk * Math.sin(th), bot[1] - 134 * tk * Math.cos(th)];
  const P = { x: 800, y: 888, s: 0.92, dir: -1, face: A < 92 ? 'tender' : 'happy', shadow: true, scarf: 2.4, lean: 0.15 * (1 - lift) };
  P.reach = { F: bodyPt(P, cupB[0] - 20, cupB[1] - 14, 1), B: bodyPt(P, cupB[0] + 24, cupB[1] - 18, 1) };
  P.hands = { F: 'grip', B: 'grip' };
  P.tilt = 0.1 + 0.15 * sip; P.look = A < 92 ? [-2, 6] : [-3, 4];
  P.blink = blinkAt(A, [92.6]);
  drawYoung(ctx, P);
  cup(ctx, cupB[0], cupB[1], A, { k: 0.8, steam: A > 91.0 ? 1 : 0, fill: A > 90.7 ? 1 : 0, seed: 2410 });
  if (tilt > 1.6) ink(ctx, spline([mouth, [mouth[0] + 4, (mouth[1] + cupB[1] - 30) / 2], [cupB[0], cupB[1] - 30]], false, 6), 6, { color: '#A8704A', seed: 2420, taper: false });
  night(ctx, '#7A7E9C', g => { doorLights(g); windowLights(g); lit(g, conePts(lens[0], lens[1], TORCH_ON_DESK.a, 420, 0.1, 10), 0.6); });
  glow(ctx, conePts(lens[0], lens[1], TORCH_ON_DESK.a, 420, 0.1, 10), 0.14);
  ctx.restore();
}

// ======================================================================= SHOT 21 · 94–96 · the face winks; the child giggles, tucked in
export function sWink(ctx, t) {
  const A = t + 94;
  const winkOff = A >= 94.5 && A < 94.75;
  const lights = (f, c) => (f === 11 && c === 7 ? (winkOff ? 0 : 1) : faceLit(f, c));
  windowView(ctx, A, { lights, ward: false, detail: windowDetail(A, winkOff ? 0 : 1) });
  // tucked in: the child's head on the pillow, blanket up to the chin, shaking with giggles
  const shake = A >= 94.75 && A < 95.7 ? Math.sin(A * 46) * 5 : 0;
  kidBack(ctx, 990, 1090 + shake, { s: 1.1, arms: 'down', lit: COL.light });
  // a blanket round the shoulders
  const sy = shake, bl = spline([[790, 1000 + sy], [880, 972 + sy], [990, 964 + sy], [1100, 972 + sy], [1190, 1000 + sy], [1250, 1100], [730, 1100]], true, 6);
  shape(ctx, bl, { fill: '#E9E3EE', line: 4.5, seed: 2501, grain: 0.3 });
  for (let i = 0; i < 2; i++) ink(ctx, [[770, 1024 + i * 32 + sy], [1214, 1024 + i * 32 + sy]], 8, { seed: 2502 + i, taper: false, color: COL.scarf });
  callout(ctx, t, 0.8, 1.85, 450, 330, 180, (g, r) => {
    shape(g, rect(-r, -r, 2 * r, 2 * r), { fill: '#36424C', line: 0, off: [0, 0], grain: 0.3 });
    kidFace(g, 0, 20, 120, 'giggle', A);
  }, { leader: [990, 900], ring: PAL.paper });
}

// ======================================================================= SHOT 22 · 96–102 · title
export const TITLE = { str: 'NIGHT LIGHT', font: '150px Slab', y: 590 };
export function sTitle(ctx, t) {
  const A = t + 96;
  if (A < 96.45) sWink(ctx, 1.999);
  const u = eio(seg(A, 96.0, 96.45));
  if (u < 1) {   // a colour block rises from the bottom, a darker off-register block leading it
    shape(ctx, rect(-20, H - (H + 60) * Math.min(1, u * 1.08), W + 40, H + 80), { fill: '#352B48', line: 0, off: [0, 0], grain: 0 });
    shape(ctx, rect(-20, H - (H + 60) * u, W + 40, H + 80), { fill: '#43385A', line: 0, off: [0, 0], grain: 0.2 });
    return;
  }
  shape(ctx, rect(-20, -20, W + 40, H + 40), { fill: '#43385A', line: 0, off: [0, 0], grain: 0.2 });
  const k = back(seg(A, 96.5, 96.78), 1.7);
  if (k <= 0.01) return;
  ctx.save(); ctx.translate(960, 540); ctx.scale(k, k); ctx.rotate(-0.02); ctx.translate(-960, -540);
  const w = measure(ctx, TITLE.str, TITLE.font) + 140;
  shape(ctx, rrect(960 - w / 2, 410, w, 250, 40), { fill: PAL.paper, line: 5, seed: 2600, grain: 0.3, breaks: 0.12 });
  text(ctx, TITLE.str, 960, TITLE.y, { font: TITLE.font, fill: PAL.ink, plate: COL.mustard, align: 'center', off: [6, 5] });
  // a lit window for the dot of the second I? no: a small row of windows under the title, one of them lit
  for (let i = 0; i < 9; i++) shape(ctx, rect(960 - 4.5 * 46 + i * 46 + 8, 690, 28, 34), { fill: i === 6 ? LT.light : '#5D5680', line: 3, seed: 2610 + i, grain: 0.1 });
  ctx.restore();
  sparkle(ctx, 960 + w / 2 * k + 40, 420, 46 * k, { rot: twos(A) * 0.9, fill: PAL.paper, alpha: 0.95 });
}
