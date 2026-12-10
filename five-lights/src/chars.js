// Characters: one toy-bean construction for the whole cast.
//  - front(): full body facing camera (bedroom, street, hallway, hospital)
//  - side():  side-view rig with hip, thigh, shin and arms for the prayer positions
//  - face(): the same head drawn big for close-ups
// A face is a small set of numbers (FACE); named expressions blend between them.
import { K, ctx, push, pop, shape, fillP, strokeP, line, limb, beanP, BEAN, ell, circ, rr, dropPath, lerp, clamp, D2R, TAU, lw, ss, eo, back, seg } from './kit.js';

// ——— expressions ———
// eo eye open 0..1 · lx/ly look · br brow tilt (+ = worried, inner up; − = angry) · by brow raise
// sm smile −1..1 · op mouth open 0..1 · sq eyes squeezed shut (^ ^) · tr tears 0..1 · bl blush · tg tongue
// tw tremble · pf puffy · ti tired · wd wide (small pupils) · cr crying wail · kz kiss
const F0 = { eo: 1, lx: 0, ly: 0, br: 0, by: 0, sm: 0.3, op: 0, sq: 0, tr: 0, bl: 0.6, tg: 0, tw: 0, pf: 0, ti: 0, wd: 0, cr: 0, kz: 0 };
export const EX = {
  neutral: {}, smile: { sm: 0.8 }, bigsmile: { sm: 1, op: 0.35, bl: 1 }, soft: { sm: 0.55, eo: 0.8, br: 0.15 },
  sleep: { eo: 0, sm: 0.2 }, peace: { eo: 0, sm: 0.35, br: 0.2, bl: 0.3 },
  giggle: { sq: 1, sm: 1, op: 0.6, bl: 1 }, squeeze: { sq: 1, sm: -0.2, op: 0.2, tw: 0.4 },
  peekR: { lx: 1, sm: 0.4, by: 0.2 }, lookL: { lx: -1, sm: 0.1 }, lookR: { lx: 1, sm: 0.2 }, lookUp: { ly: -1, by: 0.3, sm: 0 }, lookDown: { ly: 1, eo: 0.75, sm: 0 },
  tongue: { tg: 1, br: -0.5, by: -0.3, eo: 0.8, lx: 0.2, ly: 0.6, sm: 0.3 },
  focus: { br: -0.6, by: -0.4, eo: 0.7, ly: 0.8, sm: 0.1 },
  patient: { sm: 0.6, by: 0.6, br: 0.3 }, wait: { sm: 0.25, by: 0.2, br: 0.35, eo: 0.85 }, sigh: { sm: -0.3, eo: 0.55, br: 0.6, by: 0.1, ly: 0.6, op: 0.25 },
  guilt: { br: 0.9, by: 0.6, ly: -0.6, sm: -0.4, eo: 1 },
  lookoff: { lx: -1, ly: -0.3, by: 0.4, br: 0.3, sm: 0 }, torn: { br: 0.7, by: -0.1, sm: -0.5, tw: 0.4, lx: -0.4 },
  grin: { sm: 1, op: 0.45, br: -0.4, eo: 0.85, ly: 0.7, bl: 0.8 },
  wince: { sq: 0.8, br: 0.9, sm: -0.6, op: 0.2 }, calm: { eo: 0, sm: 0.25, br: 0.35 },
  pale: { eo: 0.55, br: 0.8, sm: -0.2, ti: 1, ly: 0.4 },
  notice: { ly: 1, lx: -0.3, by: 0.6, br: 0.3, sm: 0, eo: 1 },
  stunned: { wd: 1, by: 0.9, br: 0.5, sm: -0.2, op: 0.15 },
  horror: { wd: 1, by: 1, br: 1, op: 0.9, sm: -0.6, cr: 0 },
  cry: { sq: 1, br: 1, cr: 1, op: 1, tr: 1, sm: -1, tw: 0.8 }, crumple: { sq: 0.6, br: 1, sm: -1, op: 0.35, tr: 1, tw: 1 },
  swollen: { eo: 0.5, br: 0.9, sm: -0.4, pf: 1, tr: 0.4, ly: 0.5 },
  realize: { eo: 1, wd: 0.4, by: 0.7, br: 0.7, sm: -0.3, op: 0.1 },
  tear: { eo: 0.65, sm: 0.6, br: 0.4, tr: 1, ti: 1, lx: -0.6 },
  dead: { eo: 0, sm: 0.3, br: 0.15, bl: 0.1, ti: 0.6 },
  window: { lx: 1, ly: -0.2, eo: 0.6, ti: 1, sm: 0.1, br: 0.3 },
  tearsmile: { sm: 0.7, br: 0.6, tr: 1, eo: 0.8, bl: 0.8 },
  kiss: { eo: 0, kz: 1, bl: 1, sm: 0.3 },
  shut: { eo: 0, sm: 0 },
};
export function mixFace(a, b, k) { const o = {}; for (const key in F0) o[key] = lerp(a[key] ?? F0[key], b[key] ?? F0[key], k); return o; }
export function exF(name) { return { ...F0, ...(EX[name] || {}) }; }
// keyframed expression: list [[t, name], ...] (absolute seconds) → blended face
export function exAt(keys, t, blend = 0.12) {
  if (typeof keys === 'string') return exF(keys);
  let i = 0; while (i + 1 < keys.length && t >= keys[i + 1][0]) i++;
  const cur = exF(keys[i][1]);
  if (i > 0 && t < keys[i][0] + blend) return mixFace(exF(keys[i - 1][1]), cur, ss((t - keys[i][0]) / blend));
  return cur;
}

// ——— the face, in bean coordinates (front view: features centred on x = dx) ———
// col: body colour (for eyelids) · who: 'mom' | 'boy' · age 0..1 (younger = bigger eyes)
export function drawFace(f, o = {}) {
  const dx = o.dx ?? 0, t = o.t ?? 0, col = o.col ?? K.boy, young = o.young ?? 0;
  const ex = 27 + (o.mom ? -3 : 0), ey = -112, erx = 11 + young * 2.5, ery = 16 + young * 3;
  const sxf = o.squash ?? 1;   // horizontal squash for 3/4 views
  const tw = f.tw * Math.sin(t * 70) * 1.6;
  // blush
  if (f.bl > 0.02) for (const s of [-1, 1]) fillP(ell(dx + s * (ex + 22) * sxf, -84, 13 * sxf, 7.5), K.blush, 0.85 * f.bl);
  // eyes
  for (const s of [-1, 1]) {
    const x = dx + s * ex * sxf, y = ey;
    if (f.sq > 0.5) {   // squeezed ^ ^ or > <
      const p = new Path2D(); p.moveTo(x - 12 * sxf, y + 4); p.quadraticCurveTo(x, y - 12 - f.sq * 4, x + 12 * sxf, y + 4); strokeP(p, K.ink, 7);
      continue;
    }
    const open = f.eo * (1 - f.sq);
    if (open < 0.12) {   // closed: a soft downward arc
      const p = new Path2D(); p.moveTo(x - 12 * sxf, y + 2); p.quadraticCurveTo(x, y + 10, x + 12 * sxf, y + 2); strokeP(p, K.ink, 7);
    } else {
      const wd = 1 + f.wd * 0.25;
      fillP(ell(x + f.lx * 3, y + f.ly * 3, erx * wd * sxf, ery * wd), K.ink);
      if (f.wd > 0.3) fillP(ell(x + f.lx * 3, y + f.ly * 3, erx * wd * sxf - 3.5, ery * wd - 3.5), K.white), fillP(circ(x + f.lx * 5, y + f.ly * 5, 5), K.ink);
      else fillP(circ(x + 4 * sxf + f.lx * 4, y - 6 + f.ly * 4, 4.2 + young), K.white);
      // eyelid from the top (body colour) for half-open eyes
      if (open < 0.98) {
        const lid = (1 - open) * ery * 2 * wd;
        ctx.save(); ctx.clip(ell(x + f.lx * 3, y + f.ly * 3, erx * wd * sxf + 1, ery * wd + 1));
        ctx.fillStyle = col; ctx.fillRect(x - 30, y - 40, 60, 40 - ery * wd + lid);
        ctx.restore();
        const p = new Path2D(); p.moveTo(x - erx * sxf - 2, y - ery * wd + lid); p.lineTo(x + erx * sxf + 2, y - ery * wd + lid); strokeP(p, K.ink, 5);
      }
    }
    if (f.pf > 0.05) { const p = new Path2D(); p.moveTo(x - 13 * sxf, y + 19); p.quadraticCurveTo(x, y + 26, x + 13 * sxf, y + 19); strokeP(p, '#00000055', 5); }
    if (f.ti > 0.05) { ctx.save(); ctx.globalAlpha = f.ti * 0.55; const p = new Path2D(); p.moveTo(x - 11 * sxf, y + 21); p.quadraticCurveTo(x, y + 27, x + 11 * sxf, y + 21); strokeP(p, K.ink, 4); ctx.restore(); }
  }
  // brows (thick short ink strokes)
  for (const s of [-1, 1]) {
    const x = dx + s * ex * sxf, y = ey - 30 - f.by * 9 + (f.sq > 0.5 ? 4 : 0);
    const inner = -f.br * 9, outer = f.br * 4;   // + br: inner end up (worried)
    line(x - s * 3 * sxf + (s > 0 ? -10 : 10) * sxf, y + inner, x + s * 13 * sxf, y + outer, K.ink, 6.5);
  }
  // mouth
  const my = -80 + tw * 0.3, mw = 15;
  if (f.kz > 0.5) { fillP(ell(dx, my + 2, 6, 7), K.ink); }
  else if (f.cr > 0.5 || f.op > 0.08) {
    const w = mw * (0.7 + f.op * 0.5 + f.cr * 0.4), h = 4 + f.op * 20 + f.cr * 6;
    const p = new Path2D();
    const up = f.sm * 5;
    p.moveTo(dx - w * sxf, my - up + tw); p.quadraticCurveTo(dx, my - 4 - up * 0.2 + (f.sm < 0 ? -6 : 0), dx + w * sxf, my - up - tw);
    p.quadraticCurveTo(dx, my + h + up + (f.sm > 0 ? 6 : 0), dx - w * sxf, my - up + tw); p.closePath();
    shape(p, K.ink, 0);
    ctx.save(); ctx.clip(p); fillP(ell(dx, my + h + up, w * 0.7 * sxf, h * 0.45), K.red); ctx.restore();
  } else {
    const p = new Path2D(); const c = f.sm * 12;
    p.moveTo(dx - mw * sxf, my - c * 0.35 + tw); p.quadraticCurveTo(dx, my + c, dx + mw * sxf, my - c * 0.35 - tw);
    strokeP(p, K.ink, 6);
  }
  if (f.tg > 0.5) { shape(ell(dx + 8 * sxf, my + 7, 7 * sxf, 8, 0.3), K.red, 4); }
  // tears
  if (f.tr > 0.02) {
    for (const s of [-1, 1]) {
      const x = dx + s * (ex + 4) * sxf, y0 = ey + 14;
      const k = (t * 0.9 + (s > 0 ? 0.37 : 0)) % 1, run = f.tr;
      const p = new Path2D(); p.moveTo(x, y0); p.quadraticCurveTo(x + s * 4, y0 + 22 * run, x + s * 2, y0 + 34 * run); strokeP(p, K.tear, 8);
      push(x + s * 2, y0 + 12 + k * 38 * run, 0.24 * run); shape(dropPath(30), K.tear, 5); pop();
    }
  }
}

// ——— head accessories (front view) ———
function hijabFront(dx = 0, clip = null) {
  const p = new Path2D();
  p.moveTo(-90, -8); p.bezierCurveTo(-104, -128, -62, -188, 0, -188); p.bezierCurveTo(62, -188, 104, -128, 90, -8);
  p.bezierCurveTo(60, 2, 30, -20, 0, -16); p.bezierCurveTo(-30, -20, -60, 2, -90, -8); p.closePath();
  p.moveTo(dx + 58, -102); p.ellipse(dx, -102, 58, 54, 0, 0, TAU);
  ctx.save(); ctx.fillStyle = K.hijab; ctx.fill(p, 'evenodd'); ctx.restore();
  strokeP(p, K.ink, 8);
  // a small fold line under the chin
  const f = new Path2D(); f.moveTo(dx - 22, -44); f.quadraticCurveTo(dx, -36, dx + 22, -44); strokeP(f, K.ink, 5);
}
function kufiFront(dx = 0) {
  const p = new Path2D(); p.moveTo(-58, -150); p.bezierCurveTo(-56, -196, 56, -196, 58, -150); p.quadraticCurveTo(0, -140, -58, -150); p.closePath();
  shape(p, K.kufi, 7);
  for (let i = -2; i <= 2; i++) fillP(circ(dx * 0.2 + i * 18, -166 + Math.abs(i) * 3, 3.2), '#C9D3E6');
}
function phonesFront(dx = 0, neck = 0) {
  if (neck > 0.5) {   // headphones around the neck
    const b = new Path2D(); b.moveTo(-70, -36); b.quadraticCurveTo(0, 6, 70, -36); strokeP(b, K.ink, 22); strokeP(b, K.phones, 10);
    shape(rr(-92, -56, 34, 46, 14), K.phones, 7); shape(rr(58, -56, 34, 46, 14), K.phones, 7);
    return;
  }
  const b = new Path2D(); b.moveTo(-84, -112); b.bezierCurveTo(-90, -206, 90, -206, 84, -112); strokeP(b, K.ink, 24); strokeP(b, K.phones, 11);
  shape(rr(-104, -136, 40, 66, 16), K.phones, 7); shape(rr(64, -136, 40, 66, 16), K.phones, 7);
  fillP(rr(-98, -126, 10, 44, 5), '#FFFFFF66');
}

// ——— front body ———
// o: who 'mom'|'boy'|'f1'|'f2' · x,y ground · s scale · face (FACE) · hop px · sq squash · lean deg
//    arms: [[hx,hy],[hx,hy]] hand targets in bean coords (left, right) or 'down'|'up'|'hips'
//    acc: 'hijab'|'kufi'|'phones'|'neck'|'cap' · legs: draw stubby legs (true) or feet only
export const CAST = {
  mom: { col: K.mom, belly: K.momBelly, acc: 'hijab' },
  boy: { col: K.boy, belly: K.boyBelly, acc: null },
  f1: { col: '#FF7EB0', belly: '#FFC4DA', acc: 'cap', capCol: K.yellow },
  f2: { col: '#8E6BE0', belly: '#CDBDF5', acc: 'cap', capCol: K.lime },
};
export function front(o) {
  const C = CAST[o.who] || CAST.boy, col = C.col, s = o.s ?? 1, f = o.face || exF('neutral');
  const acc = o.acc !== undefined ? o.acc : C.acc;
  push(o.x, o.y - (o.hop ?? 0), s);
  const sq = o.sq ?? 1;
  push(0, 0, 1, (o.lean ?? 0) * D2R);
  ctx.scale(1 / Math.sqrt(sq), sq);
  // feet
  if (!o.noFeet) for (const x of [-34, 34]) shape(ell(x, -8, 30, 15), col, 8);
  const arms = o.arms ?? 'down';
  const tgt = side => {
    if (Array.isArray(arms)) return arms[side < 0 ? 0 : 1];
    if (arms === 'up') return [side * 112, -236];
    if (arms === 'hips') return [side * 86, -62];
    if (arms === 'wave') return side > 0 ? [128, -210] : [-92, -30];
    return [side * 92, -30];
  };
  const drawArm = side => {
    const sx = side * 70, sy = -96, [hx, hy] = tgt(side);
    const mx = (sx + hx) / 2 + side * 18, my = (sy + hy) / 2 + 10;
    limb([[sx, sy], [mx, my], [hx, hy]], col, 28, 8);
    shape(circ(hx, hy, 18), K.white, 6);
  };
  if (o.armsBehind && !o.noArms) { drawArm(-1); drawArm(1); }
  shape(beanP, col, 8);
  if (C.belly && !o.noBelly && acc !== 'hijab') fillP(ell(0, -48, 44, 30), C.belly);
  ctx.save(); ctx.clip(beanP);
  if (o.glow) { ctx.globalAlpha = 0.28 * o.glow; ctx.fillStyle = o.glowCol || '#C9F3FF'; ctx.fillRect(-90, -180, 180, 120); ctx.globalAlpha = 1; }
  ctx.restore();
  if (!o.noFace) drawFace(f, { dx: o.fx ?? 0, t: o.t, col, mom: o.who === 'mom', young: o.young ?? 0 });
  if (acc === 'hijab') hijabFront(o.fx ?? 0);
  if (acc === 'kufi') kufiFront(o.fx ?? 0);
  if (acc === 'phones') phonesFront(o.fx ?? 0, 0);
  if (acc === 'neck') phonesFront(0, 1);
  if (acc === 'cap') { const p = new Path2D(); p.moveTo(-64, -146); p.bezierCurveTo(-60, -200, 60, -200, 64, -146); p.closePath(); shape(p, C.capCol, 7); shape(rr(30, -158, 70, 16, 8), C.capCol, 6); }
  if (!o.armsBehind && !o.noArms) { drawArm(-1); drawArm(1); }
  pop();
  pop();
}

// ——— side-view rig ———
// pose: th torso tilt (deg, + forward) · a1 thigh · a2 shin (deg from straight down, + backward)
//       arm: named target (side|ears|fold|knees|floor|thighs|chest|lap|up|reach|bed) · h head turn (+1 to camera, −1 away)
//       seat: chair height (hip held there) · face: FACE
export const POSE = {
  stand:  { th: 0, a1: 0, a2: 0, arm: 'side' },
  takbir: { th: 0, a1: 0, a2: 0, arm: 'ears' },
  qiyam:  { th: 0, a1: 0, a2: 0, arm: 'fold' },
  ruku:   { th: 88, a1: 0, a2: 0, arm: 'knees' },
  sujud:  { th: 108, a1: -8, a2: 92, arm: 'floor' },
  jalsa:  { th: 2, a1: -84, a2: 96, arm: 'thighs' },
  salamR: { th: 2, a1: -84, a2: 96, arm: 'thighs', h: 1 },
  salamL: { th: 2, a1: -84, a2: 96, arm: 'thighs', h: -1 },
  // seated on a chair (Maghrib)
  cQiyam: { th: 0, a1: -90, a2: 0, arm: 'fold', seat: 92 },
  cTakbir:{ th: 0, a1: -90, a2: 0, arm: 'ears', seat: 92 },
  cRuku:  { th: 32, a1: -90, a2: 0, arm: 'lap', seat: 92 },
  cSujud: { th: 52, a1: -90, a2: 0, arm: 'lap', seat: 92 },
  cSit:   { th: -4, a1: -90, a2: 0, arm: 'lap', seat: 92 },
  cSlump: { th: 70, a1: -80, a2: 10, arm: 'reach', seat: 92 },
  // misc
  walk:   { th: 4, a1: 0, a2: 0, arm: 'side' },
  knock:  { th: 6, a1: 0, a2: 0, arm: 'knock' },
  lean:   { th: 14, a1: 0, a2: 0, arm: 'chest' },
  kneelUp:{ th: 0, a1: -6, a2: 92, arm: 'side' },
  bentBed:{ th: 70, a1: -6, a2: 92, arm: 'bed' },
};
function dir(a) { return [-Math.sin(a * D2R), Math.cos(a * D2R)]; }
export function mixPose(a, b, k) {
  const o = {};
  for (const key of ['th', 'a1', 'a2', 'seat']) o[key] = lerp(a[key] ?? 0, b[key] ?? 0, k);
  o.h = lerp(a.h ?? 0, b.h ?? 0, clamp(k));
  o.armA = a.arm; o.armB = b.arm; o.armK = clamp(k);
  o.seatOn = (a.seat ?? 0) > 0 || (b.seat ?? 0) > 0;
  return o;
}
// pose track: keys [[t, poseName, dur?]] → pose at t (each change eases in over dur, default 0.22 s, with a little overshoot)
export function poseAt(keys, t) {
  let i = 0; while (i + 1 < keys.length && t >= keys[i + 1][0]) i++;
  const cur = POSE[keys[i][1]] ?? POSE.stand;
  if (i === 0) return mixPose(cur, cur, 1);
  const d = keys[i][2] ?? 0.22, k = clamp((t - keys[i][0]) / d);
  const prev = POSE[keys[i - 1][1]] ?? POSE.stand;
  return mixPose(prev, cur, back(k, 1.2));
}
// draw a side-view character. o: who, x, y (ground), s, f facing (+1 right), pose, face, acc, t
export function side(o) {
  const C = CAST[o.who] || CAST.boy, col = C.col, s = o.s ?? 1, f = o.f ?? 1, P = o.pose;
  const L1 = 36, L2 = 36, LW = 30, R = LW / 2 + 4;
  const d1 = dir(P.a1), d2 = dir(P.a2);
  let knee = [d1[0] * L1, d1[1] * L1], foot = [knee[0] + d2[0] * L2, knee[1] + d2[1] * L2];
  let hipY = -(Math.max(knee[1], foot[1]) + R);
  if (P.seatOn && P.seat > 0) hipY = -P.seat;
  const hip = [0, hipY];
  knee = [knee[0], knee[1] + hipY]; foot = [foot[0], foot[1] + hipY];
  const th = P.th * D2R, cs = Math.cos(th), sn = Math.sin(th);
  const tw = (x, y) => [hip[0] + x * cs - (y - 8) * sn, hip[1] + x * sn + (y - 8) * cs];   // bean frame → body frame (bean bottom 8 px under hip)
  const head = tw(0, -172);
  const target = (name, far) => {
    const sh = tw(far ? -2 : 14, -98);
    switch (name) {
      case 'ears': return tw(far ? 22 : 40, -132);
      case 'fold': return tw(far ? 64 : 74, -64);
      case 'chest': return tw(72, -78);
      case 'knees': return [knee[0] + 12 + (far ? -6 : 0), knee[1] - 12];
      case 'floor': return [head[0] - (far ? 6 : 26), -16];
      case 'thighs': return [knee[0] - 14 + (far ? -8 : 0), knee[1] - 26];
      case 'lap': return [hip[0] + 52 + (far ? -6 : 0), hip[1] - 18];
      case 'up': return tw(30, -250);
      case 'reach': return tw(150, -40);
      case 'knock': return tw(120, -120);
      case 'bed': return tw(130, -110);
      default: return [sh[0] + 6 + (far ? -4 : 0), sh[1] + 66];
    }
  };
  const handPos = far => {
    const a = target(P.armA, far), b = target(P.armB, far), k = clamp(P.armK ?? 1);
    return [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
  };
  push(o.x, o.y, s * f, 0, s);
  const drawLeg = (dx, shade) => {
    const c = shade ? shade : col;
    limb([[hip[0] + dx, hip[1]], [knee[0] + dx, knee[1]], [foot[0] + dx, foot[1]]], c, LW, 7);
    shape(ell(foot[0] + dx + (P.a2 > 45 ? -10 : 12), foot[1] + (P.a2 > 45 ? 4 : 10), P.a2 > 45 ? 14 : 22, P.a2 > 45 ? 18 : 12), c, 7);
  };
  const drawArm = (far) => {
    const sh = tw(far ? -2 : 14, -98), hd = handPos(far);
    const mx = (sh[0] + hd[0]) / 2 - 6, my = (sh[1] + hd[1]) / 2 + 14;
    limb([sh, [mx, my], hd], far ? shade(col) : col, 26, 7);
    shape(circ(hd[0], hd[1], 17), far ? '#E6E6E6' : K.white, 6);
  };
  drawLeg(-10, shade(col));
  drawArm(true);
  drawLeg(8);
  // torso + head
  push(hip[0], hip[1], 1, th); push(0, 8);
  shape(beanP, col, 8);
  if (C.belly) fillP(ell(30, -50, 36, 28), C.belly);
  const h = P.h ?? 0;
  const fdx = h >= 0 ? lerp(40, 0, h) : 40 + 70 * -h;
  ctx.save(); ctx.clip(beanP);
  if (h > -0.6) drawFace(o.face || exF('neutral'), { dx: fdx, t: o.t, col, mom: o.who === 'mom', young: o.young ?? 0, squash: h >= 0 ? lerp(0.78, 1, h) : 0.78 });
  ctx.restore();
  const acc = o.acc !== undefined ? o.acc : C.acc;
  if (acc === 'hijab') hijabSide(fdx, h);
  if (acc === 'kufi') kufiFront(fdx * 0.3);
  if (acc === 'phones') phonesFront(fdx * 0.3, 0);
  pop(); pop();
  drawArm(false);
  pop();
  return { head: [o.x + head[0] * s * f, o.y + head[1] * s], hip: [o.x, o.y + hipY * s], hand: (() => { const hp = handPos(false); return [o.x + hp[0] * s * f, o.y + hp[1] * s]; })() };
}
function shade(c) {   // a darker step of a colour for the far limbs
  const n = parseInt(c.slice(1), 16), r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255, k = 0.78;
  return '#' + [r, g, b].map(v => Math.round(v * k).toString(16).padStart(2, '0')).join('');
}
export { shade };
function hijabSide(dx, h) {
  const p = new Path2D();
  p.moveTo(-96, -24); p.bezierCurveTo(-104, -128, -62, -188, 0, -188); p.bezierCurveTo(62, -188, 100, -128, 94, -40);
  p.bezierCurveTo(70, -26, 40, -36, 10, -30); p.bezierCurveTo(-30, -24, -70, 0, -96, -24); p.closePath();
  if (h > -0.6) { p.moveTo(dx + 52, -102); p.ellipse(dx, -102, 52, 52, 0, 0, TAU); }
  ctx.save(); ctx.fillStyle = K.hijab; ctx.fill(p, 'evenodd'); ctx.restore();
  strokeP(p, K.ink, 8);
}

// ——— close-up head: the bean head big in frame ———
// o: who, face, x, y (where the eyes' midpoint lands), s, acc, t, glow, tilt
export function faceCU(o) {
  const C = CAST[o.who] || CAST.boy;
  const s = o.s ?? 5.2;
  push(o.x ?? 960, o.y ?? 560, s, (o.tilt ?? 0) * D2R);
  push(0, 112);   // eyes' midpoint at origin
  front({ who: o.who, x: 0, y: 0, s: 1, face: o.face, acc: o.acc, t: o.t, glow: o.glow, glowCol: o.glowCol, noFeet: true, noArms: !o.arms, arms: o.arms, fx: o.fx ?? 0, young: o.young ?? 0 });
  pop(); pop();
}

// ——— hands for inserts ———
// a mitten at x,y with radius r, sleeve from direction ang (rad), sleeve colour col
export function mitten(x, y, r, ang, col, opt = {}) {
  const len = opt.len ?? r * 5, sx = x - Math.cos(ang) * len, sy = y - Math.sin(ang) * len;
  limb([[sx, sy], [x - Math.cos(ang) * r * 0.6, y - Math.sin(ang) * r * 0.6]], col, r * 1.55, opt.ol ?? 9);
  if (opt.finger) {   // one raised finger
    push(x, y, 1, ang + Math.PI / 2 + (opt.fingerAng ?? 0));
    shape(rr(-r * 0.22, -r * 1.9, r * 0.44, r * 1.3, r * 0.22), K.white, opt.ol ?? 9);
    pop();
  }
  if (opt.thumb != null) {
    push(x, y, 1, ang);
    shape(ell(r * 0.55, -r * 0.75 - opt.thumb * r * 0.25, r * 0.38, r * 0.3, 0.5), K.white, opt.ol ?? 9);
    pop();
  }
  shape(circ(x, y, r), K.white, opt.ol ?? 9);
  if (opt.fold) { const p = new Path2D(); p.moveTo(x - r * 0.4, y - r * 0.2); p.quadraticCurveTo(x, y + r * 0.1, x + r * 0.35, y - r * 0.3); strokeP(p, K.ink, 6); }
}
