// The hero's skeleton: a pose (a few angles, hand and foot targets) → every joint the sculpture shader needs.
// Body-local axes: +x = his right, +y up, +z = the way he faces.
import { add, sub, mul, dot, cross, nrm, len, mv, mm, mtv, euler, rotX, rotY, rotZ, rotA, frameYZ, mixV, I3, clamp, RAD, lerp } from './util.js';

export const FACE = { gaze: [0, 0], lidU: 1, lidL: 1, brow: 0, tilt: 0, open: 0, smile: 0, purse: 0, pupil: .2 };
const UP = .285, FO = .262, TH = .425, SH = .418;

// Two-bone IK. Returns [middle joint, end joint] (the end is pulled in when the target is out of reach).
function ik(S, T, a, b, pole) {
  let d = sub(T, S), L = len(d); const max = (a + b) * .999, min = Math.abs(a - b) * 1.02 + .01;
  if (L > max) { T = add(S, mul(d, max / L)); L = max; } if (L < min) { T = add(S, mul(nrm(d), min)); L = min; }
  const u = nrm(sub(T, S)), x = (a * a - b * b + L * L) / (2 * L), h = Math.sqrt(Math.max(0, a * a - x * x));
  let v = sub(pole, mul(u, dot(pole, u))); if (len(v) < 1e-4) v = Math.abs(u[1]) < .9 ? [0, 1, 0] : [0, 0, 1]; v = nrm(sub(v, mul(u, dot(v, u))));
  return [add(add(S, mul(u, x)), mul(v, h)), T];
}

// ---- hands with every joint ---------------------------------------------------------------
// hp = { sp: spread, f: [index, middle, ring, little] each [mcp, pip, dip] in degrees (0 straight, + towards the palm), th: [abduct, oppose, mcp, ip], side: per-finger sideways degrees }
export const HANDS = {
  relax: { sp: 5, f: [[18, 26, 14], [24, 32, 18], [28, 36, 20], [30, 38, 22]], th: [32, 22, 14, 16] },
  flat: { sp: 3, f: [[2, 3, 2], [2, 3, 2], [3, 4, 2], [4, 5, 3]], th: [38, 6, 4, 4] },
  open: { sp: 13, f: [[-8, 6, 4], [-6, 6, 4], [-5, 8, 5], [-6, 10, 6]], th: [62, 4, 2, 6] },
  cup: { sp: 10, f: [[26, 22, 12], [24, 24, 14], [26, 26, 15], [30, 28, 16]], th: [52, 30, 10, 14] },
  lotus: { sp: 15, f: [[14, 20, 12], [12, 20, 13], [14, 22, 14], [18, 24, 14]], th: [60, 20, 6, 12] },
  shut: { sp: 4, f: [[62, 48, 26], [62, 52, 28], [64, 54, 30], [66, 54, 30]], th: [38, 62, 24, 26] },
  fist: { sp: 0, f: [[78, 96, 58], [82, 98, 60], [84, 98, 60], [86, 96, 58]], th: [22, 62, 34, 40] },
  point: { sp: 2, f: [[8, 10, 6], [66, 84, 44], [74, 90, 50], [78, 92, 52]], th: [26, 56, 26, 34] },
  pinch: { sp: 4, f: [[46, 40, 18], [40, 44, 22], [36, 44, 24], [32, 42, 24]], th: [44, 50, 12, 10] },
  grip: { sp: 4, f: [[44, 58, 32], [48, 60, 34], [52, 62, 34], [54, 62, 34]], th: [40, 48, 16, 24] },
  brim: { sp: 5, f: [[34, 34, 16], [38, 36, 18], [42, 40, 20], [46, 44, 22]], th: [40, 44, 6, 8] },
  splay: { sp: 17, f: [[4, 14, 10], [2, 12, 10], [4, 14, 12], [6, 18, 14]], th: [66, 8, 4, 12] },
};
export function mixHand(a, b, k) {
  if (typeof a === 'string') a = HANDS[a]; if (typeof b === 'string') b = HANDS[b];
  return { sp: lerp(a.sp, b.sp, k), f: a.f.map((q, i) => q.map((v, j) => lerp(v, b.f[i][j], k))), th: a.th.map((v, i) => lerp(v, b.th[i], k)), side: a.side || b.side ? [0, 1, 2, 3].map(i => lerp((a.side || [0, 0, 0, 0])[i], (b.side || [0, 0, 0, 0])[i], k)) : undefined };
}
// W = wrist, M = hand frame (y fingers, z out of the palm), ts = thumb side (-1 right hand, +1 left hand). Returns 20 joints + 5 nail normals.
export function handJoints(W, M, hp, ts) {
  if (typeof hp === 'string') hp = HANDS[hp];
  const J = [], N = []; const w = v => add(W, mv(M, v));
  const E = 1.10;
  // thumb
  { const [ab, op, c1, c2] = hp.th; const base = [ts * .0225, .020, .006];
    // direction: start along +y, swing out by `ab`, then round towards the palm by `op`
    let d = [ts * Math.sin(ab * RAD), Math.cos(ab * RAD), 0]; d = mv(rotY(-ts * op * RAD * 1.0), d); d = nrm(add(d, [0, 0, .20 + op / 160]));
    // the thumb bends in the plane that leads its tip across the palm
    const inw = nrm([-ts * Math.cos(op * RAD * .6), .15, .35 + .5 * Math.sin(op * RAD)]); const ax = nrm(cross(d, inw));
    const p0 = base, p1 = add(p0, mul(d, .043)), d1 = mv(rotA(ax, c1 * RAD), d), p2 = add(p1, mul(d1, .035 * E)), d2 = mv(rotA(ax, c2 * RAD), d1), p3 = add(p2, mul(d2, .028 * E));
    J.push(w(p0), w(p1), w(p2), w(p3)); N.push(mv(M, nrm(cross(ax, d2)).map(v => -v))); }
  const mx = [.0300, .0102, -.0108, -.0300], my = [.0935, .0985, .0935, .0835], LN = [[.0435, .0265, .0210], [.0480, .0300, .0220], [.0440, .0280, .0210], [.0350, .0210, .0190]], sd = [1, .25, -.45, -1.2];
  for (let i = 0; i < 4; i++) {
    const s = (sd[i] * hp.sp + (hp.side ? hp.side[i] : 0)) * RAD * ts, c = hp.f[i]; let p = [ts * mx[i], my[i], i === 3 || i === 0 ? .001 : -.001], a = 0; const pts = [w(p)];
    const Rz = rotZ(-s);
    for (let k = 0; k < 3; k++) { a += c[k] * RAD; const d = mv(Rz, [0, Math.cos(a), Math.sin(a)]); p = add(p, mul(d, LN[i][k] * E)); pts.push(w(p)); }
    J.push(...pts); N.push(mv(M, mv(Rz, [0, Math.sin(a), -Math.cos(a)])));
  }
  return { J, N };
}

// ---- pose → body --------------------------------------------------------------------------
// Hand target: { p, y, z, s } = wrist position, finger direction, palm normal; s = 'c' chest space (default), 'r' root space (floor frame, metres from the feet), 'w' world, 'h' head space.
export const REST = {
  at: [0, 0, 0], yaw: 0, hip: [0, .950, 0], pel: [0, 0, 0], chest: [0, 0, 0], head: [0, 0, 0],
  hR: { p: [.245, -.60, .03], y: [.02, -1, .08], z: [-1, 0, .2] }, hL: { p: [-.245, -.60, .03], y: [-.02, -1, .08], z: [1, 0, .2] },
  eR: [.5, -.2, -1], eL: [-.5, -.2, -1], fR: [.095, 0, .0, 0, 12], fL: [-.095, 0, 0, 0, -12], kR: [.15, 0, 1], kL: [-.15, 0, 1],
  gR: 'relax', gL: 'relax', cR: .35, cL: .35, skirt: [0, 0, 0], flare: 0, slit: .035, collar: .4, face: FACE, hat: true, hair: 1,
};
export function rig(q) {
  const s = { ...REST, ...q, face: { ...FACE, ...(q.face || {}) } };
  const root = rotY(s.yaw * RAD), R = v => add(s.at, mv(root, v));
  const Mp = mm(root, euler(...s.pel)), pel = R(s.hip);
  const Mw = mm(Mp, euler(s.chest[0] * .4, s.chest[1] * .4, s.chest[2] * .4)), waist = add(pel, mv(Mp, [0, .16, 0]));
  const Mc = mm(Mp, euler(...s.chest)), neck = add(add(waist, mv(Mw, [0, .16, 0])), mv(Mc, [0, .235, 0]));
  const Mh = mm(Mc, euler(...s.head)), head = add(add(neck, mv(Mc, [0, .045, .004])), mv(Mh, [0, .112, .020]));
  const C = v => add(neck, mv(Mc, v));
  const hand = (h, sx, pole, W) => {
    const sp = h.s || 'c', T = sp === 'w' ? h.p : sp === 'r' ? R(h.p) : sp === 'h' ? add(head, mv(Mh, h.p)) : C(h.p);
    const D = sp === 'w' ? I3 : sp === 'r' ? root : sp === 'h' ? Mh : Mc;
    const lift = h.up || 0, S = C([sx * (.166 - lift * .02), -.072 + lift, -.004]);
    const [E, Wr] = ik(S, T, UP, FO, mv(Mc, pole));
    const y = h.y ? mv(D, h.y) : nrm(sub(Wr, E)), z = h.z ? mv(D, h.z) : mv(Mc, [-sx, 0, .1]);
    return { S, E, W: Wr, M: frameYZ(y, z) };
  };
  const r = hand(s.hR, 1, s.eR), l = hand(s.hL, -1, s.eL);
  const foot = (f, sx, pole) => {
    const Mf = mm(root, mm(rotY((f[4] || 0) * RAD), rotX((f[3] || 0) * RAD))), T = f.w ? f.w : R([f[0], f[1] + .090, f[2]]), H = add(pel, mv(Mp, [sx * .088, -.03, 0]));
    const [K, A] = ik(H, T, TH, SH, mv(mm(root, rotY((s.pel[0] || 0) * RAD)), pole)); return { H, K, A, M: Mf };
  };
  const fr = foot(s.fR, 1, s.kR), fl = foot(s.fL, -1, s.kL);
  // the skirt of the coat hangs from the pelvis, between plumb and the thighs
  const Ms = s.skirtW ? s.skirtW : mm(root, mm(rotY(s.pel[0] * RAD), euler(...s.skirt)));
  const hat = s.hat === true ? { p: add(head, mv(Mh, [0, .064, -.006])), M: mm(Mh, rotX((-5 + (s.hatTip || 0)) * RAD)) } : s.hat || null;
  const FR = handJoints(r.W, r.M, s.gR, -1), FL = handJoints(l.W, l.M, s.gL, 1);
  return { pel, neck, head, Mp, Mc, Mh, Ms, r, l, fr, fl, hat, FR, FL, s, face: s.face, root };
}
export const palmPoint = (b, side, v) => { const a = side === 'R' ? b.r : b.l; return add(a.W, mv(a.M, v)); };
