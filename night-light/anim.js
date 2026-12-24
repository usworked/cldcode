// NIGHT LIGHT — pose helpers: walk, run, climb (2-bone IK on stair treads), blink, holds on twos.
import { TAU, clamp, lerp, seg, ss, eo, eio, back, twos } from './engine/toon.js';
import { RIG, legDrop } from './engine/cast.js';

// walk/run pose for the young man: ph in cycles (0 = near foot forward), k = stride
export function walkPose(ph, k = 1, run = 0) {
  const c = Math.cos(ph * TAU), s = Math.sin(ph * TAU);
  const amp = lerp(0.42, 0.72, run) * k, lift = lerp(0.85, 1.5, run) * k;
  const legs = { F: [amp * c, Math.max(0, -s) * lift + 0.06, 0.1 * Math.max(0, -s)], B: [-amp * c, Math.max(0, s) * lift + 0.06, 0.1 * Math.max(0, s)] };
  const sw = lerp(0.38, 0.9, run) * k;
  const arms = run > 0.5
    ? { F: [1.57 + sw * c, 0.5 + sw * c], B: [1.57 - sw * c, 0.5 - sw * c] }
    : { F: [1.62 + sw * c, 1.85 + sw * 0.5 * c], B: [1.62 - sw * c, 1.85 - sw * 0.5 * c] };
  return { legs, arms, hy: legDrop(RIG.young, legs), lean: lerp(0.04, 0.28, run) };
}
export function oldWalk(ph, k = 1) {
  const c = Math.cos(ph * TAU), s = Math.sin(ph * TAU);
  const legs = { F: [0.32 * c * k, Math.max(0, -s) * 0.7 * k + 0.05], B: [-0.32 * c * k, Math.max(0, s) * 0.7 * k + 0.05] };
  return { legs, hy: legDrop(RIG.old, legs) + Math.abs(s) * 4, lean: 0.12 };
}

// climbing a flight: tread i has its top surface at (x0 + run*(i+0.5), y0 - rise*(i+1)); i = -1 is the floor.
// s = progress in steps (continuous). Returns body origin (x,y) and IK targets (relative to the origin).
export function climbPose(s, st, dir = 1) {
  const { x0, y0, run, rise } = st;
  const tread = i => [x0 + dir * run * (i + 0.5), y0 - rise * (i + 1)];
  const footAt = (from, to, u) => { const a = tread(from), b = tread(to), e = ss(u); return [lerp(a[0], b[0], e), lerp(a[1], b[1], e) - Math.sin(Math.PI * clamp(u)) * rise * 1.6]; };
  const k = Math.floor(s), u = s - k;
  // B moves in [2m, 2m+1] from 2m-1 to 2m+1 ; F moves in [2m+1, 2m+2] from 2m to 2m+2
  let fB, fF;
  if (k % 2 === 0) { fB = footAt(k - 1, k + 1, u); fF = tread(k); }
  else { fF = footAt(k - 1, k + 1, u); fB = tread(k); }
  const ox = x0 + dir * run * (s + 0.25), oy = y0 - rise * s + 20;   // body origin glides along the slope
  return { x: ox, y: oy, ik: { F: [(fF[0] - ox) * dir, fF[1] - oy + 4], B: [(fB[0] - ox) * dir, fB[1] - oy + 4] }, contact: u < 0.05 };
}

// blinks: list of times; returns 1 while the lids are shut (held on twos for 2 frames)
export const blinkAt = (t, times, d = 0.12) => times.some(b => t >= b && t < b + d) ? 1 : 0;
// shiver: small offset on twos
export const shiver = (t, a = 3, seed = 1) => { const f = Math.floor(t * 12); return Math.sin(f * 2.7 + seed) * a; };
// one in-between between held poses: returns 0 before t0, 0.5 for one twos-frame, 1 after
export const snap = (t, t0, d = 1 / 12) => t < t0 ? 0 : t < t0 + d ? 0.5 : 1;
export const mix = (a, b, u) => a.map((v, i) => lerp(v, b[i], u));
// mix two pose objects (arms/legs arrays) on twos with an eased u
export function mixPose(A, B, u) {
  const o = {};
  for (const k of ['arms', 'legs']) if (A[k] || B[k]) { o[k] = {}; for (const w of ['F', 'B']) { const a = A[k]?.[w], b = B[k]?.[w]; o[k][w] = a && b ? mix(a, b, u) : (u < 0.5 ? a : b); } }
  for (const k of ['lean', 'crouch', 'tilt', 'hy', 'scarf']) if (A[k] !== undefined || B[k] !== undefined) o[k] = lerp(A[k] ?? 0, B[k] ?? 0, u);
  return o;
}
// world point -> body-space target for P (reach / ik)
export const bodyPt = (P, wx, wy, extra) => { const k = (P.s ?? 1), d = (P.dir ?? 1); const o = [(wx - P.x) / (k * d), (wy - P.y) / k]; if (extra !== undefined) o.push(extra); return o; };
// reach target that points the front arm (and the torch along it) at a world point
export function aimAt(P, tx, ty, rig, reachK = 0.82) {
  const k = P.s ?? 1, d = P.dir ?? 1, crouch = P.crouch ?? 0;
  const sh = [P.x + d * k * 16, P.y + k * (-(rig.hipY - crouch) - rig.torso + 10 + (P.hy ?? 0))];
  const a = Math.atan2(ty - sh[1], tx - sh[0]), L = (rig.ua + rig.fa) * reachK * k;
  return bodyPt(P, sh[0] + Math.cos(a) * L, sh[1] + Math.sin(a) * L, 1);
}
export { twos };
