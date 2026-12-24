// Walk and run cycles, and pose blending. All poses are plain objects for rig().
import { clamp, lerp, ss, TAU, mixv } from './util.js';
import { REST, HANDS, mixHand } from './rig.js';
import { FACE } from './rig.js';

const S = Math.sin, C = Math.cos;
// ph counts whole cycles (two steps). `s` = half stride in metres, `up` = how upright 0..1
export function walk(ph, { s = .34, arms = 1, bounce = 1, lean = 2 } = {}) {
  const foot = p => { p = ((p % 1) + 1) % 1; if (p < .58) { const u = p / .58; return [0, 0, lerp(s, -s, u), u < .12 ? lerp(-16, 0, u / .12) : u > .72 ? lerp(0, 34, (u - .72) / .28) : 0, 0]; } const u = (p - .58) / .42; return [0, .115 * S(Math.PI * Math.min(1, u * 1.05)) + .03 * (1 - u), lerp(-s, s, ss(u)), lerp(40, -18, ss(u)), 0]; };
  const r = foot(ph), l = foot(ph + .5), a = TAU * ph, sw = C(a) * arms;
  r[0] = .075; l[0] = -.075; r[4] = 6; l[4] = -6;
  return { hip: [S(a) * .014, .935 - .022 * bounce * (1 + C(2 * a)) / 2, 0], pel: [-5 * sw, lean, 1.5 * S(a)], chest: [9 * sw, lean, -1.5 * S(a)], head: [-4 * sw, -lean, 0], fR: r, fL: l,
    hR: { p: [.245, -.57 + .03 * Math.abs(sw), -.22 * sw + .02], y: [0, -1, -.35 * sw + .1], z: [-1, 0, .1] }, hL: { p: [-.245, -.57 + .03 * Math.abs(sw), .22 * sw + .02], y: [0, -1, .35 * sw + .1], z: [1, 0, .1] }, skirt: [0, 3 + 4 * C(2 * a), 2 * S(a)], flare: .04, slit: .05 };
}
export function run(ph, { s = .46, lean = 15, look = 0 } = {}) {
  const foot = p => { p = ((p % 1) + 1) % 1; if (p < .36) { const u = p / .36; return [0, 0, lerp(s * .8, -s, u), u < .15 ? lerp(-10, 0, u / .15) : u > .6 ? lerp(0, 48, (u - .6) / .4) : 0, 0]; } const u = (p - .36) / .64; return [0, .50 * S(Math.PI * Math.pow(u, .75)) * (1 - .35 * u) + .06 * (1 - u), lerp(-s, s * .8, ss(u)) + .10 * S(Math.PI * u), u < .5 ? lerp(60, 74, u * 2) : lerp(74, -16, (u - .5) * 2), 0]; };
  const r = foot(ph), l = foot(ph + .5), a = TAU * ph, sw = C(a + .3), k = (1 + sw) / 2; r[0] = .06; l[0] = -.06;
  const hand = (sg, f) => ({ p: [sg * lerp(.27, .13, f), lerp(-.34, -.15, f), lerp(-.24, .34, f)], y: [0, lerp(-.5, .7, f), lerp(-.6, .8, f)], z: [-sg, 0, 0] });
  return { hip: [0, .90 + .045 * C(2 * a + 2.2), 0], pel: [-8 * sw, lean, 0], chest: [20 * sw, lean * .5, 0], head: [-12 * sw + look, -lean * 1.1, 0], fR: r, fL: l, hR: hand(1, 1 - k), hL: hand(-1, k), eR: [.55, -.1, -1], eL: [-.55, -.1, -1], gR: 'fist', gL: 'fist', skirt: [0, 17 + 7 * C(2 * a + 1), 3 * S(a)], flare: .28 + .10 * S(2 * a), slit: .10, collar: .7 };
}
// Blend two poses (missing entries fall back to the rest pose; hands blend by joint angles).
export function mixPose(a, b, k) {
  if (k <= 0) return a; if (k >= 1) return b; const o = {}, keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const q of keys) {
    const u = a[q] === undefined ? REST[q] : a[q], v = b[q] === undefined ? REST[q] : b[q];
    if (q === 'gR' || q === 'gL') o[q] = mixHand(u, v, k); else if (q === 'face') o[q] = mixv({ ...FACE, ...u }, { ...FACE, ...v }, k);
    else if (q === 'hR' || q === 'hL') { const s = (u.s || 'c') === (v.s || 'c'); o[q] = s ? { ...mixv(u, v, k), s: u.s } : k < .5 ? u : v; }
    else if (u === null || v === null || typeof u !== typeof v || typeof u === 'boolean' || (typeof u === 'object' && Array.isArray(u) !== Array.isArray(v))) o[q] = k < .5 ? u : v; else o[q] = mixv(u, v, k);
  }
  return o;
}
// Pose keyframes: [[t, pose, ease?], …]
export function poses(t, K) {
  if (t <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (t < K[i][0]) return mixPose(K[i - 1][1], K[i][1], (K[i][2] || ss)((t - K[i - 1][0]) / (K[i][0] - K[i - 1][0]))); return K[K.length - 1][1];
}
