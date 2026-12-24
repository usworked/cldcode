// Small maths kit: easing, keyframes, vectors, a pinhole camera.
// World axes everywhere: x right, y up, z forward (away from a camera with yaw 0). Metres.
export const TAU = Math.PI * 2, RAD = Math.PI / 180;
export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const lerp = (a, b, t) => a + (b - a) * t;
export const seg = (t, a, b) => clamp((t - a) / (b - a));
export const ss = t => { t = clamp(t); return t * t * (3 - 2 * t); };
export const sss = (t, a, b) => ss(seg(t, a, b));
export const eio = t => { t = clamp(t); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
export const eo = t => 1 - Math.pow(1 - clamp(t), 3);
export const ei = t => Math.pow(clamp(t), 3);
export const eo5 = t => 1 - Math.pow(1 - clamp(t), 5);
export const back = (t, s = 1.7) => { t = clamp(t) - 1; return 1 + t * t * ((s + 1) * t + s); };
export const spring = (t, k = 9, z = .32) => t <= 0 ? 0 : 1 - Math.exp(-z * k * t) * Math.cos(k * Math.sqrt(1 - z * z) * t);
export const hash = n => { n = Math.sin(n * 127.1 + 311.7) * 43758.5453; return n - Math.floor(n); };
export const vnoise = x => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerp(hash(i), hash(i + 1), u); };
export const twos = t => Math.floor(t * 12 + 1e-6) / 12;          // characters step on twos
// A bulb coming on: overshoot, then settle.
export const ignite = t => t <= 0 ? 0 : 1 + .6 * Math.exp(-t / .06) * (t < .02 ? t / .02 : 1);
// Damped camera shake; returns [dx, dy] in units of `amp`.
export const shake = (t, amp = 1, k = 9, f = 23) => t < 0 ? [0, 0] : [amp * Math.exp(-k * t) * Math.sin(t * f * 1.3 + .4), amp * Math.exp(-k * t) * Math.cos(t * f)];

// Keyframes: kf(t, [[t0, v0, ease?], [t1, v1, ease?], ...]); v = number, array or nested object of them. The ease belongs to the segment that ends at that key.
const mixv = (a, b, k) => typeof a === 'number' ? a + (b - a) * k : Array.isArray(a) ? a.map((x, i) => mixv(x, b[i], k)) : a && typeof a === 'object' ? Object.fromEntries(Object.keys({ ...a, ...b }).map(q => [q, a[q] === undefined ? b[q] : b[q] === undefined ? a[q] : mixv(a[q], b[q], k)])) : (k < .5 ? a : b);
export function kf(t, K) {
  if (t <= K[0][0]) return K[0][1];
  for (let i = 1; i < K.length; i++) if (t < K[i][0]) return mixv(K[i - 1][1], K[i][1], (K[i][2] || ss)((t - K[i - 1][0]) / (K[i][0] - K[i - 1][0])));
  return K[K.length - 1][1];
}
export { mixv };

// ---- vectors and 3×3 matrices (a matrix is its three column vectors: [x, y, z]) ----
export const V = (x, y, z) => [x, y, z];
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = a => Math.hypot(a[0], a[1], a[2]);
export const nrm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const mixV = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export const I3 = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
export const mv = (M, v) => [M[0][0] * v[0] + M[1][0] * v[1] + M[2][0] * v[2], M[0][1] * v[0] + M[1][1] * v[1] + M[2][1] * v[2], M[0][2] * v[0] + M[1][2] * v[1] + M[2][2] * v[2]];
export const mtv = (M, v) => [dot(M[0], v), dot(M[1], v), dot(M[2], v)];
export const mm = (A, B) => [mv(A, B[0]), mv(A, B[1]), mv(A, B[2])];
export const rotX = a => { const c = Math.cos(a), s = Math.sin(a); return [[1, 0, 0], [0, c, s], [0, -s, c]]; };
export const rotY = a => { const c = Math.cos(a), s = Math.sin(a); return [[c, 0, -s], [0, 1, 0], [s, 0, c]]; };
export const rotZ = a => { const c = Math.cos(a), s = Math.sin(a); return [[c, s, 0], [-s, c, 0], [0, 0, 1]]; };
// yaw (turn to the right +), pitch (nod down +), roll (lean to own right +), in degrees
export const euler = (yaw = 0, pitch = 0, roll = 0) => mm(rotY(yaw * RAD), mm(rotX(pitch * RAD), rotZ(-roll * RAD)));
// Rotation about an arbitrary unit axis.
export const rotA = (u, a) => { const c = Math.cos(a), s = Math.sin(a), k = 1 - c, [x, y, z] = u; return [[c + x * x * k, y * x * k + z * s, z * x * k - y * s], [x * y * k - z * s, c + y * y * k, z * y * k + x * s], [x * z * k + y * s, y * z * k - x * s, c + z * z * k]]; };
// Frame from two directions: exact y, z as close as possible to the hint.
export const frameYZ = (y, zHint) => { const Y = nrm(y), X = nrm(cross(Y, zHint)), Z = cross(X, Y); return [X, Y, Z]; };
export const frameZY = (z, yHint) => { const Z = nrm(z), X = nrm(cross(yHint, Z)), Y = cross(Z, X); return [X, Y, Z]; };
export const orth = M => { const y = nrm(M[1]), x = nrm(cross(y, M[2])); return [x, y, cross(x, y)]; };
export const mixM = (A, B, t) => orth([mixV(A[0], B[0], t), mixV(A[1], B[1], t), mixV(A[2], B[2], t)]);

// ---- pinhole camera ----
// cam({ pos, look | yaw/pitch (degrees, pitch up +), roll, fov (vertical, degrees) | f (pixels), ox, oy })
export function cam({ pos = [0, 1.6, 0], look = null, yaw = 0, pitch = 0, roll = 0, fov = 40, f = null, W = 1920, H = 1080, ox = W / 2, oy = H / 2, up = [0, 1, 0] } = {}) {
  let F;
  if (look) F = nrm(sub(look, pos)); else { const y = yaw * RAD, p = pitch * RAD; F = [Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)]; }
  let R = nrm(cross(up, F)), U = cross(F, R);
  if (roll) { const c = Math.cos(roll * RAD), s = Math.sin(roll * RAD); [R, U] = [add(mul(R, c), mul(U, s)), add(mul(U, c), mul(R, -s))]; }
  const fp = f ?? (H / 2) / Math.tan(fov * RAD / 2), near = .02;
  const view = (x, y, z) => { const d = [x - pos[0], y - pos[1], z - pos[2]]; return [dot(d, R), dot(d, U), dot(d, F)]; };
  const P = (x, y, z) => { if (Array.isArray(x)) [x, y, z] = x; const v = view(x, y, z), k = fp / Math.max(v[2], near); return [ox + v[0] * k, oy - v[1] * k, v[2]]; };
  // Polygon projected with near-plane clipping: returns 2D points (possibly none).
  const poly = (pts, nz = near) => {
    const vs = pts.map(p => view(p[0], p[1], p[2])), out = [];
    for (let i = 0; i < vs.length; i++) {
      const a = vs[i], b = vs[(i + 1) % vs.length], ina = a[2] > nz, inb = b[2] > nz;
      if (ina) out.push([ox + a[0] * fp / a[2], oy - a[1] * fp / a[2]]);
      if (ina !== inb) { const k = (nz - a[2]) / (b[2] - a[2]), x = lerp(a[0], b[0], k), y = lerp(a[1], b[1], k); out.push([ox + x * fp / nz, oy - y * fp / nz]); }
    }
    return out;
  };
  const line = (a, b, nz = near) => {
    let p = view(a[0], a[1], a[2]), q = view(b[0], b[1], b[2]);
    if (p[2] <= nz && q[2] <= nz) return null;
    if (p[2] <= nz) p = mixV(p, q, (nz - p[2]) / (q[2] - p[2])); else if (q[2] <= nz) q = mixV(p, q, (nz - p[2]) / (q[2] - p[2]));
    return [[ox + p[0] * fp / p[2], oy - p[1] * fp / p[2], p[2]], [ox + q[0] * fp / q[2], oy - q[1] * fp / q[2], q[2]]];
  };
  const scaleAt = (x, y, z) => { if (Array.isArray(x)) [x, y, z] = x; return fp / Math.max(view(x, y, z)[2], near); };
  return { pos, R, U, F, f: fp, ox, oy, W, H, view, P, poly, line, scaleAt };
}
