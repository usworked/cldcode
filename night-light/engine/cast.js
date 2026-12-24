// NIGHT LIGHT — the cast, drawn with the Mid-century Cartoon engine (toon.js).
// The young man (a drifter: dusty-blue pea coat, coral scarf, brown flat cap), the night watchman
// (tiny, teal coat, peaked cap with a star badge, round glasses, white moustache, cane) and the child
// (powder-blue pyjamas, striped knit cap). One biped rig serves both men: side / three-quarter view,
// facing +x before mirroring. Units: feet on y = 0, head up. Bodies are held drawings posed on twos.
import { PAL, shape, ink, ellipse, spline, xform, move, rrect, rect, TAU, clamp, lerp, reg, path, starPts } from './toon.js';

export const COL = {
  ink: PAL.ink, paper: PAL.paper, white: PAL.white,
  skin: '#F2C7A0', skinD: '#DDA37C', cheek: '#F0A48F',
  coat: '#7C90B0', coatD: '#5E7194', scarf: '#E4613F', scarfD: '#B8452B',
  cap: '#8C6A4C', capD: '#6C4F37', trousers: '#6A584C', trousersD: '#54453B', hair: '#3A2621',
  oCoat: '#3FA7A0', oCoatD: '#257A74', oCap: '#3B4766', oCapD: '#2A3350', badge: '#E8B43A',
  stache: '#FBF6EA', cane: '#7B4B2E', caneD: '#5A3520', chrome: '#C9CFCB', chromeD: '#8E9894',
  kPj: '#A9C4E2', kPjD: '#7F9CC0', kCap: '#E4613F', kCap2: '#FBF6EA',
  light: '#F6D77E', lightL: '#FCEFC6', mustard: '#E8B43A',
};

// ------------------------------------------------------------------ hands (UPA four-finger hand)
export function drawHand(ctx, x, y, a, kind = 'open', side = 1, k = 1, skin = COL.skin) {
  const parts = [], seps = [];
  const E = (cx, cy, rx, ry, rot = 0) => parts.push(ellipse(cx, cy, rx, ry, 18, 0, TAU, rot));
  E(12, 0, 15, 13.5);
  if (kind === 'open') {
    [-0.62, 0, 0.62].forEach(r => E(12 + Math.cos(r) * 25, Math.sin(r) * 25, 12, 5, r));
    E(4, -15 * side, 10, 5, -1.35 * side);
  } else if (kind === 'flat') {
    [-10, 0, 10].forEach((dy, i) => E(34 + (i === 1 ? 3 : 0), dy, 13, 4.8));
    E(10, -15 * side, 9, 5, -0.9 * side);
    seps.push([[24, -5], [40, -5]], [[24, 5], [40, 5]]);
  } else if (kind === 'point') {
    E(38, -5 * side, 19, 4.8); E(25, 5 * side, 7, 6); E(20, 11 * side, 6, 5.5); E(8, -14 * side, 8.5, 5, -1.0 * side);
  } else { E(26, -8, 6.5, 6.5); E(28, 1, 6.5, 6.5); E(25, 10, 6, 6); E(12, -14 * side, 9, 5.5, -0.4 * side); seps.push([[22, -3.5], [30, -3.5]], [[22, 5.5], [29, 5.5]]); }
  const P = parts.map(p => xform(p, x, y, a, k));
  ctx.save(); ctx.strokeStyle = PAL.ink; ctx.lineWidth = 6 * k; ctx.lineJoin = 'round';
  for (const p of P) { path(ctx, p); ctx.stroke(); }
  const o = reg(77, 0.6); ctx.fillStyle = skin;
  for (const p of P) { path(ctx, move(p, o[0] * 0.5, o[1] * 0.5)); ctx.fill(); }
  ctx.lineWidth = 2.4 * k; ctx.lineCap = 'round';
  for (const s2 of seps) { const q = xform(s2, x, y, a, k); ctx.beginPath(); ctx.moveTo(...q[0]); ctx.lineTo(...q[1]); ctx.stroke(); }
  ctx.restore();
}

// ------------------------------------------------------------------ the torch (a 1950s chrome flashlight)
// drawn along angle a from its tail (x,y); returns the lens centre. on: lens lit.
export function drawTorch(ctx, x, y, a, k = 1, on = true, flick = 1) {
  const body = xform(rrect(-8, -11, 74, 22, 6), x, y, a, k);
  const head = xform([[62, -15], [96, -21], [96, 21], [62, 15]], x, y, a, k);
  shape(ctx, body, { fill: COL.chrome, line: 3.4 * k, seed: 400, grain: 0.1, shade: [{ pts: xform(rect(-8, 2, 74, 10), x, y, a, k), color: COL.chromeD, alpha: 0.6 }] });
  shape(ctx, head, { fill: COL.chrome, line: 3.4 * k, seed: 401, grain: 0.1 });
  ink(ctx, xform([[20, -11], [20, 11]], x, y, a, k), 2.4 * k, { seed: 402, taper: false });
  const lens = xform([[97, 0]], x, y, a, k)[0];
  const L = xform(ellipse(97, 0, 4, 19, 16), x, y, a, k);
  shape(ctx, L, { fill: on && flick > 0.5 ? COL.lightL : '#6E6A66', line: 2.6 * k, seed: 403, grain: 0, off: [0, 0] });
  return lens;
}

// ------------------------------------------------------------------ limbs
function ribbon(ctx, pts, wInk, wCol, col, seed) {
  const P = spline(pts, false, 6);
  ink(ctx, P, wInk, { seed, taper: false, wob: 0.08 });
  const o = reg(seed, 1);
  ink(ctx, move(P, o[0] * 0.6, o[1] * 0.6), wCol, { seed: seed + 1, taper: false, wob: 0.05, color: col });
}

// rig proportions
export const RIG = {
  young: { hipY: 250, torso: 166, thigh: 124, shin: 122, ua: 94, fa: 86, shW: 30, hipW: 14, coatHem: 44, legInk: 34, legCol: 25, armInk: 27, armCol: 19, headUp: 64, headFwd: 10, kind: 'young' },
  old: { hipY: 128, torso: 132, thigh: 64, shin: 62, ua: 66, fa: 60, shW: 40, hipW: 20, coatHem: 74, legInk: 34, legCol: 25, armInk: 27, armCol: 19, headUp: 62, headFwd: 6, kind: 'old' },
};

// two-bone IK. Leg: angles from straight down (+ forward), knee bends forward. Arm: absolute angles, elbow below the line (sgn 1).
export function ikLeg(h, tg, L1, L2) {
  const dx = tg[0] - h[0], dy = tg[1] - h[1], d = Math.min(Math.hypot(dx, dy), L1 + L2 - 0.5);
  const aD = Math.atan2(dx, dy), aK = Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
  const bend = Math.PI - Math.acos(clamp((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1));
  return [aD + aK, bend];
}
export function ikArm(s, tg, L1, L2, sgn = 1) {
  const dx = tg[0] - s[0], dy = tg[1] - s[1], d = Math.max(1, Math.min(Math.hypot(dx, dy), L1 + L2 - 0.5));
  const a = Math.atan2(dy, dx), k = Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
  const up = a + k * sgn, el = [s[0] + Math.cos(up) * L1, s[1] + Math.sin(up) * L1];
  return [up, Math.atan2(tg[1] - el[1], tg[0] - el[0])];
}
// how far the hip must drop so the lower foot of a pose touches the floor
export function legDrop(rig, legs) {
  const ext = L => rig.thigh * Math.cos(L[0]) + rig.shin * Math.cos(L[0] - L[1]);
  return rig.thigh + rig.shin - Math.max(ext(legs.F || [0, 0]), ext(legs.B || [0, 0]));
}

// skeleton in body space (facing +x). Angles: legs [thigh from straight-down, positive forward; knee bend],
// arms [upper, fore] absolute (0 = +x, π/2 = down).
export function skel(rig, P) {
  const lean = P.lean ?? 0, crouch = P.crouch ?? 0;
  const hip = [P.hx ?? 0, -(rig.hipY - crouch) + (P.hy ?? 0)];
  const up = [Math.sin(lean), -Math.cos(lean)];
  const sh = [hip[0] + up[0] * rig.torso, hip[1] + up[1] * rig.torso];
  const legs = {};
  for (const w of ['B', 'F']) {
    let L = (P.legs && P.legs[w]) || [0, 0];
    const h = [hip[0] + (w === 'F' ? rig.hipW * 0.4 : -rig.hipW * 0.4), hip[1]];
    if (P.ik && P.ik[w]) { const q = ikLeg(h, P.ik[w], rig.thigh, rig.shin); L = [q[0], q[1], P.ik[w][2] ?? 0]; }
    const kn = [h[0] + Math.sin(L[0]) * rig.thigh, h[1] + Math.cos(L[0]) * rig.thigh];
    const sa = L[0] - L[1];
    const an = [kn[0] + Math.sin(sa) * rig.shin, kn[1] + Math.cos(sa) * rig.shin];
    legs[w] = { h, kn, an, foot: L[2] ?? 0 };
  }
  const arms = {};
  for (const w of ['B', 'F']) {
    let A = (P.arms && P.arms[w]) || (w === 'F' ? [1.42, 1.62] : [1.74, 1.7]);
    const s0 = [sh[0] + up[0] * -8 + (w === 'F' ? 8 : -12), sh[1] + up[1] * -8 + 2];
    if (P.reach && P.reach[w]) A = ikArm(s0, P.reach[w], rig.ua, rig.fa, P.reach[w][2] ?? 1);
    const el = [s0[0] + Math.cos(A[0]) * rig.ua, s0[1] + Math.sin(A[0]) * rig.ua];
    const ha = [el[0] + Math.cos(A[1]) * rig.fa, el[1] + Math.sin(A[1]) * rig.fa];
    arms[w] = { sh: s0, el, ha, a2: A[1] };
  }
  const ha2 = lean + (P.tilt ?? 0);
  const neck = [sh[0] + up[0] * 10, sh[1] + up[1] * 10];
  const head = [neck[0] + Math.sin(ha2) * rig.headUp + Math.cos(ha2) * rig.headFwd, neck[1] - Math.cos(ha2) * rig.headUp + Math.sin(ha2) * rig.headFwd];
  return { hip, sh, legs, arms, neck, head, headA: ha2, lean, up };
}
export function toWorld(P, p) { const s = P.s ?? 1, d = (P.dir ?? 1) * (P.sq ?? 1); return [P.x + p[0] * s * d, P.y + p[1] * s]; }

function shoe(ctx, an, foot, seed, big = 1) {
  const f = foot;
  const pts = spline([[-14, -14], [8, -18], [30 * big, -10], [34 * big, 2], [-16, 4]], true, 4).map(([x, y]) => [an[0] + x * Math.cos(f) - y * Math.sin(f), an[1] + 10 + x * Math.sin(f) + y * Math.cos(f)]);
  shape(ctx, pts, { fill: PAL.ink, line: 0, off: [0, 0], grain: 0, seed });
}

// ------------------------------------------------------------------ the young man
// P: { x, y, s, dir, lean, crouch, legs{F,B}, arms{F,B}, hands{F,B}, tilt, face, look, blink, scarf(angle), torch{on,flick,hand}, cap(bool), shiver }
export function drawYoung(ctx, P) {
  const R = RIG.young, J = skel(R, P);
  ctx.save(); ctx.translate(P.x, P.y); ctx.scale((P.s ?? 1) * (P.dir ?? 1) * (P.sq ?? 1), P.s ?? 1);
  if (P.shadow) { ctx.save(); ctx.globalAlpha = 0.22; ctx.fillStyle = PAL.ink; ctx.beginPath(); ctx.ellipse(J.hip[0], 4, 96, 11, 0, 0, TAU); ctx.fill(); ctx.restore(); }
  const out = { J };
  // back arm
  arm(ctx, P, J, 'B', R, COL.coatD, 70, out);
  // legs
  for (const w of ['B', 'F']) {
    const L = J.legs[w];
    ribbon(ctx, [L.h, [(L.h[0] + L.kn[0]) / 2, (L.h[1] + L.kn[1]) / 2], L.kn, [(L.kn[0] + L.an[0]) / 2, (L.kn[1] + L.an[1]) / 2], L.an], R.legInk, R.legCol, w === 'F' ? COL.trousers : COL.trousersD, w === 'F' ? 30 : 34);
    shoe(ctx, L.an, L.foot, w === 'F' ? 36 : 38);
  }
  // pea coat
  const c = Math.cos(J.lean), s = Math.sin(J.lean);
  const T = pts => pts.map(([x, y]) => [J.hip[0] + x * c - y * s, J.hip[1] + x * s + y * c]);
  const coat = T(spline([[-R.shW - 12, -R.torso + 10], [-8, -R.torso - 4], [R.shW + 6, -R.torso + 6], [R.shW + 16, -60], [R.shW + 20, R.coatHem], [-R.shW - 18, R.coatHem + 4], [-R.shW - 20, -60]], true, 5));
  shape(ctx, coat, { fill: COL.coat, line: 4.2, seed: 50, grain: 0.35, breaks: 0.18, shade: [{ pts: T([[-R.shW - 30, -R.torso - 10], [-R.shW + 4, -R.torso - 10], [-R.shW + 12, R.coatHem + 10], [-R.shW - 30, R.coatHem + 10]]), color: COL.coatD, alpha: 0.75 }] });
  // buttons + pocket flap
  T([[R.shW - 2, -110], [R.shW, -70], [R.shW + 2, -30]]).forEach((p, i) => shape(ctx, ellipse(p[0], p[1], 5, 5, 10), { fill: COL.coatD, line: 2, seed: 52 + i, grain: 0 }));
  ink(ctx, T([[-6, -28], [26, -30]]), 3, { seed: 55, taper: false });
  // scarf: a wrap at the neck and a tail that trails (follow-through angle P.scarf)
  const sa = P.scarf ?? 2.4;
  const n0 = J.neck, wrap = T([[-R.shW - 4, -R.torso - 2], [R.shW + 2, -R.torso - 4], [R.shW + 4, -R.torso + 22], [-R.shW - 6, -R.torso + 24]]);
  const tail0 = [n0[0] - 18, n0[1] + 14], tail1 = [tail0[0] + Math.cos(sa) * 70, tail0[1] + Math.sin(sa) * 70], tail2 = [tail1[0] + Math.cos(sa + 0.5) * 40, tail1[1] + Math.sin(sa + 0.5) * 40];
  const tail = [...spline([tail0, tail1, tail2], false, 6), ...spline([[tail2[0] + 14, tail2[1] + 6], [tail1[0] + 12, tail1[1] + 14], [tail0[0] + 22, tail0[1] + 10]], false, 6)];
  shape(ctx, tail, { fill: COL.scarf, line: 3.4, seed: 57, grain: 0.3, breaks: 0.15 });
  shape(ctx, spline(wrap, true, 4), { fill: COL.scarf, line: 3.8, seed: 56, grain: 0.3, breaks: 0.15 });
  ink(ctx, [[wrap[0][0] + 10, wrap[0][1] + 12], [wrap[1][0] - 6, wrap[1][1] + 12]], 2.2, { color: COL.scarfD, seed: 58, taper: false });
  headYoung(ctx, J.head, J.headA, P);
  arm(ctx, P, J, 'F', R, COL.coat, 60, out);
  ctx.restore();
  // world positions for the scene (torch lens etc.)
  if (out.lensL) { out.lens = toWorld(P, out.lensL); out.lensA = (P.dir ?? 1) > 0 ? out.lensAL : Math.PI - out.lensAL; }
  out.headW = toWorld(P, J.head);
  out.handF = toWorld(P, J.arms.F.ha); out.handB = toWorld(P, J.arms.B.ha);
  return out;
}

function arm(ctx, P, J, w, R, col, seed, out) {
  const A = J.arms[w];
  ribbon(ctx, [A.sh, [(A.sh[0] + A.el[0]) / 2, (A.sh[1] + A.el[1]) / 2], A.el, [(A.el[0] + A.ha[0]) / 2, (A.el[1] + A.ha[1]) / 2], A.ha], R.armInk, R.armCol, col, seed);
  const hk = (P.hands && P.hands[w]) || 'open';
  const torch = P.torch && (P.torch.hand || 'F') === w ? P.torch : null;
  if (torch && torch.behind !== false) { /* torch drawn after the hand so it sits in the grip */ }
  drawHand(ctx, A.ha[0], A.ha[1], A.a2, torch ? 'grip' : hk, w === 'F' ? -1 : 1, 1, R.kind === 'old' ? COL.skin : COL.skin);
  if (torch) {
    const ta = A.a2 + (torch.da ?? 0);
    const gx = A.ha[0] + Math.cos(A.a2) * 18, gy = A.ha[1] + Math.sin(A.a2) * 18;
    const tx = gx - Math.cos(ta) * 20, ty = gy - Math.sin(ta) * 20;
    const lens = drawTorch(ctx, tx, ty, ta, 1, torch.on !== false, torch.flick ?? 1);
    out.lensL = lens; out.lensAL = ta;
    // grip fingers over the torch body
    shape(ctx, ellipse(gx, gy, 12, 13, 12, 0, TAU, ta), { fill: COL.skin, line: 3.4, seed: seed + 9, grain: 0 });
  }
  if (P.prop && (P.prop.hand || 'F') === w && P.prop.draw) P.prop.draw(ctx, A);
}

// three-quarter head, facing +x: ONE outline from the bridge round the skull to the chin and out to the nose tip
function headYoung(ctx, c, a, P) {
  ctx.save(); ctx.translate(c[0], c[1]); ctx.rotate(a);
  const face = P.face || 'neutral', look = P.look || [0, 0], blink = P.blink ?? 0;
  // hair tuft under the cap at the back
  shape(ctx, spline([[-46, -30], [-62, -6], [-58, 18], [-44, 8], [-36, -16]], true, 5), { fill: COL.hair, line: 0, seed: 61, grain: 0.3 });
  const chain = [[48, -12], [46, -34], [30, -56], [-6, -66], [-42, -52], [-56, -16], [-52, 22], [-36, 50], [-8, 64], [20, 62], [34, 50], [40, 32], [46, 16]];
  const head = [...spline(chain, false, 6), [74, 6]];
  shape(ctx, head, { fill: COL.skin, line: 4, seed: 62, grain: 0.15, breaks: 0.12 });
  // ear
  shape(ctx, ellipse(-24, 6, 10, 14, 14), { fill: COL.skin, line: 3.2, seed: 63, grain: 0, breaks: 0.2 });
  ink(ctx, spline([[-26, 0], [-20, 6], [-26, 12]], false, 4), 2.2, { seed: 64 });
  // eyes (near at x 6, far at 36 foreshortened), brows, mouth, cheek
  [[6, -8], [36, -10]].forEach(([x, y], i) => eyeOf(ctx, x + look[0], y + look[1], face, blink, i, i ? 0.78 : 1));
  mouthOf(ctx, 26, 40, face);
  shape(ctx, ellipse(-12, 24, 10, 7, 12), { fill: COL.cheek, line: 0, grain: 0, seed: 65, alpha: 0.75 });
  // flat cap: crown + brim forward
  if (P.cap !== false) {
    const crown = spline([[-60, -18], [-52, -60], [-4, -80], [44, -64], [62, -36], [90, -30], [92, -22], [58, -20], [10, -22], [-40, -10]], true, 6);
    shape(ctx, crown, { fill: COL.cap, line: 4, seed: 66, grain: 0.35, breaks: 0.15, shade: [{ pts: [[-70, -40], [-10, -40], [-10, 0], [-70, 0]], color: COL.capD, alpha: 0.7 }] });
    ink(ctx, spline([[-46, -28], [0, -40], [52, -34]], false, 6), 2.4, { seed: 67, color: COL.capD });
    shape(ctx, ellipse(-4, -80, 7, 4, 10), { fill: COL.capD, line: 2, seed: 68, grain: 0 });
  }
  ctx.restore();
}

export function eyeOf(ctx, x, y, face, blink, i, sx = 1) {
  const closedHappy = face === 'happy' || face === 'tender';
  if (blink > 0.5 || closedHappy || face === 'sleepy') {
    if (face === 'sleepy' && blink <= 0.5) {
      // half lids
      shape(ctx, ellipse(x, y + 2, 5.5 * sx, 5, 12, 0, Math.PI), { fill: PAL.ink, line: 0, grain: 0, off: [0, 0] });
      ink(ctx, [[x - 9 * sx, y], [x + 9 * sx, y]], 3.6, { seed: 80 + i, taper: false });
    } else {
      const up = closedHappy;
      ink(ctx, up ? [[x - 8 * sx, y + 3], [x, y - 5], [x + 8 * sx, y + 3]] : [[x - 8 * sx, y], [x + 8 * sx, y]], 4, { seed: 80 + i, taper: false });
    }
  } else if (face === 'scared' || face === 'shock') {
    const r = face === 'shock' ? 12 : 10;
    shape(ctx, ellipse(x, y, r * 0.8 * sx, r * 1.25, 16), { fill: PAL.white, line: 3, seed: 84 + i, grain: 0, off: [0, 0], breaks: 0 });
    shape(ctx, ellipse(x + 1.5 * sx, y + 1, 2.8 * sx, 3.4, 8), { fill: PAL.ink, line: 0, grain: 0, off: [0, 0] });
  } else {
    const r = face === 'wow' ? 8.5 : 6.8;
    shape(ctx, ellipse(x, y, r * 0.8 * sx, r * 1.3, 14), { fill: PAL.ink, line: 0, grain: 0, off: [0, 0] });
    shape(ctx, ellipse(x + 1.5, y - 3.5, 2.2, 2.6, 8), { fill: PAL.white, line: 0, grain: 0, off: [0, 0] });
  }
  // brows: worried = inner ends up; determined = inner ends down
  let by = y - 19, ti = 0;
  if (face === 'scared' || face === 'shock' || face === 'wow') by = y - 27;
  if (face === 'worried' || face === 'scared') ti = i ? 5 : -5;     // inner end (toward the nose, +x) higher
  if (face === 'determined') ti = i ? -5 : 5;
  if (face === 'sleepy') by = y - 15;
  ink(ctx, [[x - 9 * sx, by - ti], [x + 9 * sx, by + ti]], 3.4, { seed: 90 + i, taper: true });
}
export function mouthOf(ctx, x, y, face) {
  if (face === 'happy') shape(ctx, spline([[x - 16, y - 6], [x + 12, y - 8], [x + 4, y + 11], [x - 10, y + 9]], true, 6), { fill: '#B8452B', line: 3.2, seed: 95, grain: 0, breaks: 0 });
  else if (face === 'shock') shape(ctx, ellipse(x - 2, y + 2, 8, 12, 16), { fill: '#7A2E22', line: 3.2, seed: 96, grain: 0, breaks: 0 });
  else if (face === 'scared' || face === 'wow') shape(ctx, ellipse(x - 2, y + 2, 5, 7, 14), { fill: '#7A2E22', line: 3, seed: 96, grain: 0, breaks: 0 });
  else if (face === 'tender') ink(ctx, spline([[x - 14, y - 4], [x - 2, y + 5], [x + 10, y - 4]], false, 5), 3.4, { seed: 99 });
  else if (face === 'worried') ink(ctx, spline([[x - 10, y + 2], [x, y - 2], [x + 8, y + 3]], false, 5), 3.2, { seed: 100 });
  else if (face === 'determined') ink(ctx, [[x - 10, y], [x + 9, y - 1]], 3.6, { seed: 101 });
  else ink(ctx, spline([[x - 10, y - 1], [x - 1, y + 3], [x + 8, y - 2]], false, 5), 3.2, { seed: 102 });
}

// ------------------------------------------------------------------ the night watchman
// P as drawYoung, plus cane{hand, x(local foot pos), up}, capOff {dx, dy, rot} (cap flying), glint
export function drawOld(ctx, P) {
  const R = RIG.old, J = skel(R, P);
  ctx.save(); ctx.translate(P.x, P.y); ctx.scale((P.s ?? 1) * (P.dir ?? 1) * (P.sq ?? 1), P.s ?? 1);
  if (P.shadow) { ctx.save(); ctx.globalAlpha = 0.22; ctx.fillStyle = PAL.ink; ctx.beginPath(); ctx.ellipse(J.hip[0], 4, 90, 10, 0, 0, TAU); ctx.fill(); ctx.restore(); }
  const out = { J };
  // cane behind the front hand (drawn first so the hand grips over it)
  arm(ctx, P, J, 'B', R, COL.oCoatD, 170, out);
  for (const w of ['B', 'F']) {
    const L = J.legs[w];
    ribbon(ctx, [L.h, L.kn, L.an], R.legInk, R.legCol, w === 'F' ? COL.trousers : COL.trousersD, w === 'F' ? 130 : 134);
    shoe(ctx, L.an, L.foot, w === 'F' ? 136 : 138, 1.25);
  }
  const c = Math.cos(J.lean), s = Math.sin(J.lean);
  const T = pts => pts.map(([x, y]) => [J.hip[0] + x * c - y * s, J.hip[1] + x * s + y * c]);
  // round long coat (an egg) with a belt and brass buttons
  const coat = T(spline([[-R.shW + 4, -R.torso + 6], [6, -R.torso - 8], [R.shW + 2, -R.torso + 8], [R.shW + 30, -40], [R.shW + 22, R.coatHem], [-R.shW - 14, R.coatHem + 2], [-R.shW - 22, -36]], true, 6));
  shape(ctx, coat, { fill: COL.oCoat, line: 4.4, seed: 150, grain: 0.35, breaks: 0.16, shade: [{ pts: T([[-R.shW - 40, -R.torso - 20], [-R.shW + 2, -R.torso - 20], [-R.shW + 10, R.coatHem + 10], [-R.shW - 40, R.coatHem + 10]]), color: COL.oCoatD, alpha: 0.75 }] });
  shape(ctx, T(rect(-R.shW - 22, -12, R.shW * 2 + 50, 14)), { fill: COL.oCoatD, line: 2.6, seed: 151, grain: 0.2, breaks: 0.3 });
  T([[R.shW + 8, -88], [R.shW + 18, -50], [R.shW + 20, 24]]).forEach((p, i) => shape(ctx, ellipse(p[0], p[1], 5.5, 5.5, 10), { fill: COL.badge, line: 2, seed: 152 + i, grain: 0 }));
  // key ring on the belt
  const kr = T([[-8, 6]])[0];
  ink(ctx, ellipse(kr[0], kr[1] + 10, 9, 9, 16), 2.6, { closed: true, seed: 156 });
  ink(ctx, [[kr[0] - 2, kr[1] + 18], [kr[0] - 6, kr[1] + 34]], 3, { seed: 157, color: COL.chromeD, taper: false });
  ink(ctx, [[kr[0] + 4, kr[1] + 18], [kr[0] + 8, kr[1] + 32]], 3, { seed: 158, color: COL.badge, taper: false });
  if (P.flask) {   // thermos slung on a strap across the coat
    const a = T([[-R.shW + 6, -R.torso + 10]])[0], b = T([[R.shW + 8, -20]])[0];
    ink(ctx, [a, b], 6, { seed: 159, taper: false, color: '#5A3520' });
    ctx.save(); ctx.translate(b[0] + 6, b[1] + 50); ctx.rotate(-0.12);
    shape(ctx, rrect(-15, -62, 30, 66, 8), { fill: COL.oCoatD, line: 3, seed: 159, grain: 0.3 });
    shape(ctx, rect(-15, -42, 30, 10), { fill: COL.badge, line: 2.2, seed: 160, grain: 0 });
    shape(ctx, rect(-13, -78, 26, 16), { fill: PAL.paperD, line: 2.6, seed: 161, grain: 0 });
    ctx.restore();
  }
  headOld(ctx, J.head, J.headA, P);
  arm(ctx, P, J, 'F', R, COL.oCoat, 160, out);
  ctx.restore();
  out.headW = toWorld(P, J.head); out.handF = toWorld(P, J.arms.F.ha); out.handB = toWorld(P, J.arms.B.ha);
  if (out.lensL) { out.lens = toWorld(P, out.lensL); out.lensA = (P.dir ?? 1) > 0 ? out.lensAL : Math.PI - out.lensAL; }
  return out;
}
// a cane held in a hand: drawn as a prop.draw callback; foot = where the tip rests (arm-local)
export function caneProp(len = 150, tilt = 0.08, hand = 'F') {
  return { hand, draw(ctx, A) {
    const top = [A.ha[0] + 6, A.ha[1] - 4], bot = [top[0] + Math.sin(tilt) * len, top[1] + Math.cos(tilt) * len];
    ink(ctx, [top, bot], 10, { color: COL.caneD, seed: 190, taper: false, wob: 0.05 });
    ink(ctx, [top, bot], 6, { color: COL.cane, seed: 191, taper: false, wob: 0.05 });
    ink(ctx, spline([[top[0], top[1]], [top[0] - 4, top[1] - 22], [top[0] - 26, top[1] - 24], [top[0] - 32, top[1] - 8]], false, 6), 9, { color: COL.caneD, seed: 192, taper: false });
    ink(ctx, spline([[top[0], top[1]], [top[0] - 4, top[1] - 22], [top[0] - 26, top[1] - 24], [top[0] - 32, top[1] - 8]], false, 6), 5, { color: COL.cane, seed: 193, taper: false });
    shape(ctx, ellipse(A.ha[0] + 4, A.ha[1], 12, 10, 12), { fill: COL.skin, line: 3.2, seed: 194, grain: 0 });
  } };
}
function headOld(ctx, c, a, P) {
  ctx.save(); ctx.translate(c[0], c[1]); ctx.rotate(a);
  const face = P.face || 'neutral', look = P.look || [0, 0], blink = P.blink ?? 0;
  // round skull, the bulb nose is part of the outline
  const chain = [[40, -16], [36, -40], [10, -60], [-28, -58], [-52, -28], [-52, 12], [-36, 44], [-8, 58], [18, 54], [30, 40], [40, 28], [46, 22]];
  const nose = spline([[46, 22], [66, 26], [78, 8], [68, -10], [48, -12]], false, 6);
  const head = [...spline(chain, false, 6), ...nose];
  shape(ctx, head, { fill: COL.skin, line: 4, seed: 162, grain: 0.15, breaks: 0.1 });
  shape(ctx, ellipse(66, 6, 9, 7, 12), { fill: COL.cheek, line: 0, grain: 0, seed: 163, alpha: 0.9 });
  // ear + white tuft of hair
  shape(ctx, ellipse(-28, 4, 11, 15, 14), { fill: COL.skin, line: 3.2, seed: 164, grain: 0, breaks: 0.2 });
  shape(ctx, spline([[-52, -14], [-64, 0], [-58, 22], [-46, 14]], true, 5), { fill: COL.stache, line: 2.6, seed: 165, grain: 0.1 });
  // eyes behind round glasses
  const E = [[4, -10, 1], [34, -12, 0.82]];
  E.forEach(([x, y, k], i) => eyeOf(ctx, x + look[0], y + look[1] + 2, face === 'happy' ? 'tender' : face, blink, i, k));
  if (P.glasses !== false) {
    E.forEach(([x, y, k], i) => { ink(ctx, ellipse(x, y, 14 * k, 14, 24), 3, { closed: true, seed: 166 + i, breaks: 0.05 });
      if (P.glint) shape(ctx, ellipse(x - 5 * k, y - 6, 3, 2, 8), { fill: PAL.white, line: 0, grain: 0, off: [0, 0] }); });
    ink(ctx, [[18, -12], [21, -12]], 3, { seed: 168, taper: false });
    ink(ctx, [[-10, -10], [-26, -6]], 2.6, { seed: 169, taper: false });
  }
  // white bushy brows
  const bro = face === 'shock' || face === 'scared' || face === 'wow' ? -38 : face === 'worried' ? -32 : -30;
  [[4, 1], [34, 0.8]].forEach(([x, k], i) => { const ti = face === 'worried' ? (i ? 5 : -5) : 0;
    shape(ctx, spline([[x - 13 * k, bro + 5 - ti], [x, bro - 4], [x + 13 * k, bro + 3 + ti], [x, bro + 4]], true, 4), { fill: COL.stache, line: 2.4, seed: 170 + i, grain: 0 }); });
  // moustache (droops when sad)
  const sad = face === 'worried' ? 6 : 0;
  shape(ctx, spline([[24, 22], [46, 16], [70, 22 + sad * 0.4], [76, 38 + sad], [58, 34], [42, 38], [24, 34 + sad]], true, 6), { fill: COL.stache, line: 3, seed: 172, grain: 0.1, breaks: 0.1 });
  if (face === 'shock' || face === 'wow' || face === 'scared') shape(ctx, ellipse(46, 48, 6, 8, 14), { fill: '#7A2E22', line: 2.8, seed: 173, grain: 0, breaks: 0 });
  else if (face === 'happy' || face === 'tender') ink(ctx, spline([[36, 44], [46, 50], [56, 44]], false, 5), 3, { seed: 174 });
  // peaked watchman's cap (or flying off)
  const co = P.capOff;
  ctx.save();
  if (co) { ctx.translate(co.dx, co.dy); ctx.rotate(co.rot || 0); }
  const crown = spline([[-50, -40], [-48, -78], [-10, -96], [34, -90], [52, -60], [48, -40]], true, 6);
  shape(ctx, crown, { fill: COL.oCap, line: 4, seed: 175, grain: 0.3, breaks: 0.12, shade: [{ pts: [[-60, -100], [-20, -100], [-20, -30], [-60, -30]], color: COL.oCapD, alpha: 0.7 }] });
  shape(ctx, rect(-50, -54, 100, 14), { fill: COL.oCapD, line: 3, seed: 176, grain: 0.2, breaks: 0.2 });
  shape(ctx, spline([[28, -44], [84, -40], [84, -32], [30, -34]], true, 4), { fill: PAL.ink, line: 0, off: [0, 0], grain: 0, seed: 177 });
  shape(ctx, starPts(26, -70, 12, 5, 0.45, 0), { fill: COL.badge, line: 2.4, seed: 178, grain: 0 });
  ctx.restore();
  ctx.restore();
}

// ------------------------------------------------------------------ the child
// front face for call-outs. expr: 'hope' | 'droop' | 'joy' | 'giggle' | 'turn'
export function kidFace(ctx, cx, cy, r, expr = 'hope', t = 0) {
  ctx.save(); ctx.translate(cx, cy); ctx.scale(r / 100, r / 100);
  const turn = expr === 'turn' ? 1 : 0;
  // pyjama collar + shoulders
  shape(ctx, spline([[-120, 210], [-110, 120], [-40, 96], [40, 96], [110, 120], [120, 210]], true, 6), { fill: COL.kPj, line: 4, seed: 300, grain: 0.3, shade: [{ pts: [[40, 90], [140, 90], [140, 220], [60, 220]], color: COL.kPjD, alpha: 0.6 }] });
  shape(ctx, spline([[-40, 96], [0, 132], [40, 96], [20, 92], [0, 112], [-20, 92]], true, 5), { fill: COL.white, line: 3.4, seed: 301, grain: 0.1 });
  // head
  const hx = turn * 14;
  shape(ctx, ellipse(hx, 6, 86, 92, 48), { fill: COL.skin, line: 4.5, seed: 302, grain: 0.15, breaks: 0.08 });
  const look = expr === 'hope' || expr === 'joy' ? [0, -6] : expr === 'droop' ? [-2, 8] : expr === 'turn' ? [-14, 6] : [0, 0];
  const ex = [-30 + hx, 30 + hx];
  ex.forEach((x, i) => {
    if (expr === 'giggle') ink(ctx, [[x - 12, 6], [x, -4], [x + 12, 6]], 5, { seed: 303 + i, taper: false });
    else if (expr === 'droop') { shape(ctx, ellipse(x + look[0], 10 + look[1], 8, 10, 14), { fill: PAL.ink, line: 0, grain: 0, off: [0, 0] }); ink(ctx, [[x - 13, 2], [x + 13, 2]], 4.4, { seed: 305 + i, taper: false }); }
    else { shape(ctx, ellipse(x + look[0], 2 + look[1], 9.5, 13, 16), { fill: PAL.ink, line: 0, grain: 0, off: [0, 0] }); shape(ctx, ellipse(x + look[0] + 3, look[1] - 4, 3.4, 4, 8), { fill: PAL.white, line: 0, grain: 0, off: [0, 0] }); }
    // brows
    const by = expr === 'droop' ? -18 : expr === 'hope' || expr === 'joy' ? -30 : -24, ti = expr === 'droop' ? (i ? 6 : -6) : 0;
    ink(ctx, [[x - 12, by + ti], [x + 12, by - ti]], 4, { seed: 307 + i, taper: true });
  });
  shape(ctx, ellipse(-52 + hx, 36, 15, 10, 12), { fill: COL.cheek, line: 0, grain: 0, seed: 309, alpha: 0.85 });
  shape(ctx, ellipse(52 + hx, 36, 15, 10, 12), { fill: COL.cheek, line: 0, grain: 0, seed: 310, alpha: 0.85 });
  ink(ctx, spline([[hx - 2, 14], [hx - 8, 32], [hx + 4, 34]], false, 4), 3.4, { seed: 311 });
  if (expr === 'joy' || expr === 'giggle') shape(ctx, spline([[hx - 26, 50], [hx + 26, 50], [hx + 12, 74], [hx - 12, 74]], true, 6), { fill: '#B8452B', line: 3.6, seed: 312, grain: 0, breaks: 0 });
  else if (expr === 'droop' || expr === 'turn') ink(ctx, spline([[hx - 16, 62], [hx, 54], [hx + 16, 62]], false, 5), 4, { seed: 313 });
  else ink(ctx, spline([[hx - 14, 54], [hx, 62], [hx + 14, 54]], false, 5), 4, { seed: 314 });
  // striped knit cap with a pom-pom
  const cap = spline([[-92, -6], [-88, -62], [-40, -104], [30, -106], [86, -64], [92, -6], [40, -22], [-40, -22]], true, 6);
  shape(ctx, cap, { fill: COL.kCap, line: 4.5, seed: 315, grain: 0.3, breaks: 0.1 });
  ctx.save(); path(ctx, move(cap, 0, 0)); ctx.clip();
  for (let i = 0; i < 3; i++) { ctx.fillStyle = COL.kCap2; ctx.fillRect(-120, -84 + i * 30, 240, 12); }
  ctx.restore();
  shape(ctx, ellipse(10, -116, 22, 20, 20), { fill: COL.kCap2, line: 3.6, seed: 316, grain: 0.2 });
  ctx.restore();
}

// the child from behind, at the window (head + shoulders, arms for clap/wave). x,y = base of the shoulders.
// o: { s, arms: 'down'|'clap'|'wave'|'hands', k (anim phase), lit (rim light colour or null), shake }
export function kidBack(ctx, x, y, o = {}) {
  const s = o.s ?? 1;
  ctx.save(); ctx.translate(x, y + (o.shake || 0)); ctx.scale(s, s);
  const lit = o.lit;
  // shoulders + back of pyjamas
  shape(ctx, spline([[-150, 40], [-136, -60], [-70, -96], [70, -96], [136, -60], [150, 40]], true, 6), { fill: COL.kPjD, line: 4.5, seed: 330, grain: 0.3 });
  const arm = (side, mode) => {
    const sx = side * 112, sy = -64;
    let el, ha, hk = 'open', ang;
    if (mode === 'clap') { const k = o.k ?? 0, open = 0.5 - 0.5 * Math.cos(k * TAU); el = [side * 168, -190]; ha = [side * (34 + 56 * open), -318]; ang = side > 0 ? Math.PI + 0.55 : -0.55; hk = 'flat'; }
    else if (mode === 'wave' && side > 0) { const k = o.k ?? 0; el = [176, -160]; ha = [196 + Math.sin(k * TAU) * 34, -290]; ang = -1.57 + Math.sin(k * TAU) * 0.35; }
    else if (mode === 'hands') { el = [side * 150, -120]; ha = [side * 120, -210]; ang = -1.57 + side * 0.2; }
    else return;
    ribbon(ctx, [[sx, sy], el, ha], 30, 22, COL.kPj, 335 + (side > 0 ? 0 : 3));
    drawHand(ctx, ha[0], ha[1], ang, hk, side, 1.1);
  };
  arm(-1, o.arms === 'wave' ? 'down' : o.arms); arm(1, o.arms);
  // head (back): skin nape, ears, cap with stripes and pom-pom
  shape(ctx, ellipse(0, -170, 84, 88, 44), { fill: COL.skin, line: 4.5, seed: 340, grain: 0.1 });
  shape(ctx, ellipse(-84, -160, 14, 20, 14), { fill: COL.skin, line: 3.4, seed: 341, grain: 0 });
  shape(ctx, ellipse(84, -160, 14, 20, 14), { fill: COL.skin, line: 3.4, seed: 342, grain: 0 });
  const cap = spline([[-90, -150], [-86, -210], [-40, -258], [30, -260], [86, -214], [90, -150], [40, -164], [-40, -164]], true, 6);
  shape(ctx, cap, { fill: COL.kCap, line: 4.5, seed: 343, grain: 0.3 });
  ctx.save(); path(ctx, cap); ctx.clip();
  for (let i = 0; i < 3; i++) { ctx.fillStyle = COL.kCap2; ctx.fillRect(-120, -236 + i * 30, 240, 12); }
  ctx.restore();
  shape(ctx, ellipse(10, -270, 22, 20, 20), { fill: COL.kCap2, line: 3.6, seed: 344, grain: 0.2 });
  if (lit) {   // rim light from the window: a flat band along the top edges
    ctx.save(); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 0.55;
    ink(ctx, spline([[-82, -222], [-30, -262], [34, -262], [84, -222]], false, 6), 10, { color: lit, seed: 345, taper: true });
    ink(ctx, [[-130, -66], [-70, -94], [70, -94], [130, -66]], 8, { color: lit, seed: 346, taper: true });
    ctx.restore();
  }
  ctx.restore();
}

// a tiny far-away figure (no ink: line weights vanish at this size). walking phase ph.
export function tinyMan(ctx, x, y, h, ph = 0, dir = 1, col = '#1E1A2C') {
  ctx.save(); ctx.translate(x, y); ctx.scale(dir * h / 100, h / 100); ctx.fillStyle = col;
  const sw = Math.sin(ph * TAU) * 0.5;
  // legs
  ctx.save(); ctx.translate(0, -48); ctx.rotate(sw); ctx.fillRect(-5, 0, 10, 48); ctx.restore();
  ctx.save(); ctx.translate(0, -48); ctx.rotate(-sw); ctx.fillRect(-5, 0, 10, 48); ctx.restore();
  // coat body, hunched
  ctx.beginPath(); ctx.moveTo(-14, -44); ctx.lineTo(16, -44); ctx.lineTo(12, -86); ctx.lineTo(-10, -88); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.ellipse(6, -96, 10, 11, 0, 0, TAU); ctx.fill();
  ctx.fillRect(-4, -110, 22, 6);
  // scarf tail
  ctx.fillStyle = COL.scarf; ctx.beginPath(); ctx.moveTo(-8, -86); ctx.lineTo(-26, -80 + Math.sin(ph * TAU * 2) * 4); ctx.lineTo(-24, -72); ctx.lineTo(-6, -80); ctx.closePath(); ctx.fill();
  ctx.restore();
}
