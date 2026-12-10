// Shared helpers: paths, gradients, easing, seeded hash, plate building.
import { Ref, paintRef } from '../engine/plate.js';

export const P = pts => c => { c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); c.closePath(); };
export const PL = pts => c => { c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); };
export const E = (x, y, rx, ry, rot = 0) => c => c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
export const RR = (x, y, w, h, r) => c => c.roundRect(x, y, w, h, r);
export const REC = (x, y, w, h) => c => c.rect(x, y, w, h);
export const lin = (x0, y0, x1, y1, stops) => c => { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, col]) => g.addColorStop(o, col)); return g; };
export const rad = (x, y, r0, r1, stops) => c => { const g = c.createRadialGradient(x, y, r0, x, y, r1); stops.forEach(([o, col]) => g.addColorStop(o, col)); return g; };
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const ss = t => { t = clamp(t); return t * t * (3 - 2 * t); };
export const seg = (t, a, b) => clamp((t - a) / (b - a));
export const eo = t => 1 - Math.pow(1 - clamp(t), 3);
export const ei = t => Math.pow(clamp(t), 3);
export const eio = t => { t = clamp(t); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
export const back = (t, s = 1.7) => { t = clamp(t) - 1; return 1 + t * t * ((s + 1) * t + s); };
export const hash = n => { n = Math.sin(n * 127.1 + 311.7) * 43758.5453; return n - Math.floor(n); };
export const NEVER = 1e6;
// keyframes: [[t, value, ease?], ...] → value at t (numbers or arrays)
export const key = (t, ks) => {
  if (t <= ks[0][0]) return ks[0][1];
  for (let i = 0; i < ks.length - 1; i++) {
    const [t0, v0, e] = ks[i], [t1, v1] = ks[i + 1];
    if (t < t1) { const k = (e || eio)((t - t0) / (t1 - t0)); return Array.isArray(v0) ? v0.map((v, j) => lerp(v, v1[j], k)) : typeof v0 === 'object' ? mixObj(v0, v1, k) : lerp(v0, v1, k); }
  }
  return ks[ks.length - 1][1];
};
export const mixObj = (a, b, k) => { const o = {}; for (const n in a) o[n] = Array.isArray(a[n]) ? a[n].map((v, j) => lerp(v, b[n][j], k)) : lerp(a[n], b[n] ?? a[n], k); return o; };

// affine [a,b,c,d,e,f]: x' = a x + c y + e, y' = b x + d y + f
export const mul = (A, B) => [A[0] * B[0] + A[2] * B[1], A[1] * B[0] + A[3] * B[1], A[0] * B[2] + A[2] * B[3], A[1] * B[2] + A[3] * B[3], A[0] * B[4] + A[2] * B[5] + A[4], A[1] * B[4] + A[3] * B[5] + A[5]];
export const TR = (x, y) => [1, 0, 0, 1, x, y], SC = (s, s2 = s) => [s, 0, 0, s2, 0, 0], RO = a => [Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0];

// build a plate: draw(R) paints the reference; returns { strokes, ref, w, h }
export function plate(draw, w, h, { scale = .5, R = [36, 18, 9, 4.5, 2.5], T = 12, seed = 1, rev, app } = {}) {
  const ref = new Ref(w, h, scale); draw(ref, ref.ctx);
  const strokes = paintRef(ref, { R: R.map(r => r * scale), T, seed, rev, app });
  return { strokes, ref, w, h };
}
