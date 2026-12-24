// Interiors: lobby, lift, shaft, office, stairs. All built from planes seen by the same pinhole camera.
import { clamp, lerp, TAU, RAD, hash, vnoise, ss, sss, seg, eo, eio, add, sub, mul, cam } from './util.js';
import { K, gl, gold, grad, rgrad, air, path, addTo, fillP, glow, rgba, mixc, starPath, steppedArch, sparkle, bb, dimc } from './deco.js';
import { plane, mirror, S } from './world.js';

// ---- a gold line in perspective: it tapers with distance
export function tl(g, C, a, b, w, o = {}) {
  const l = C.line(a, b); if (!l) return; const [p, q] = l, wp = clamp(w * C.f / p[2], .5, o.max ?? 26), wq = clamp(w * C.f / q[2], .5, o.max ?? 26), dx = q[0] - p[0], dy = q[1] - p[1], n = Math.hypot(dx, dy); if (n < .3) return; const nx = -dy / n, ny = dx / n;
  const quad = (u, v) => { g.beginPath(); g.moveTo(p[0] + nx * u, p[1] + ny * u); g.lineTo(q[0] + nx * v, q[1] + ny * v); g.lineTo(q[0] - nx * v, q[1] - ny * v); g.lineTo(p[0] - nx * u, p[1] - ny * u); g.closePath(); g.fill(); };
  g.save(); g.globalAlpha *= o.a ?? 1; const m = g.globalAlpha; if (wp > 1.2 || wq > 1.2) { g.globalAlpha = m * .8; g.fillStyle = '#150C05'; quad(wp / 2 + .9, wq / 2 + .9); g.globalAlpha = m; }
  g.fillStyle = o.col || gold(g, p[0], p[1], q[0], q[1], o.sheen ?? .36, o.dim ?? 0); quad(wp / 2, wq / 2); if (Math.max(wp, wq) > 3 && !o.col) { g.fillStyle = rgba('#FFF7DA', .5 * (1 - (o.dim ?? 0))); quad(wp * .12, wq * .12); } g.restore();
}
export const quad3 = (g, C, pts, stops, dir = Math.PI / 2 * -1) => { const q = C.poly(pts); if (q.length > 2) { if (typeof stops === 'string') fillP(g, q, stops); else { const b = bb(q); b[1] = clamp(b[1], -3000, 3000); b[3] = clamp(b[3], -3000, 4000); air(g, q, stops, dir, { box: b }); } } return q; };
const box3 = (g, C, [x0, y0, z0], [x1, y1, z1], c, line = .02, o = {}) => { // visible faces of an axis-aligned box
  const [cx, cy, cz] = C.pos, F = []; if (cx < x0) F.push([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], .8]); if (cx > x1) F.push([[x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0], .55]); if (cy > y1) F.push([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], 1.25]); if (cz < z0) F.push([[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], 1]); else if (cz > z1) F.push([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], .7]);
  for (const f of F) { const q = C.poly(f.slice(0, 4)); if (q.length < 3) continue; const k = f[4]; fillP(g, q, dimc(c, k)); const b = bb(q); if (o.top) { g.fillStyle = grad(g, 0, b[1], 0, b[3], [[0, o.top, .35 * k], [1, o.top, 0]]); g.fill(path(q, true)); } if (line) for (let i = 0; i < 4; i++) tl(g, C, f[i], f[(i + 1) % 4], line, { dim: o.dim ?? .35, max: 5 }); }
};
export { box3 };

// ---------------------------------------------------------------- lobby
export const LB = { hw: 8, h: 11, z0: -19.6, z1: 13, door: { w: 4.4, h: 6.9 } };
// A fan-shaped cobweb in a corner of a plane; (u, v) is the corner, dirs give the two edges
function web(g, F, u, v, su, sv, r, a = .3) { const N = 7, p = new Path2D(), pt = (k, q) => [u + su * Math.cos(k) * q, v + sv * Math.sin(k) * q]; for (let i = 0; i <= N; i++) { const k = i / N * Math.PI / 2, l = F.line(pt(k, 0), pt(k, r * (.8 + .2 * hash(i + u)))); if (l) addTo(p, l); } for (const q of [.25, .42, .6, .78]) for (let i = 0; i < N; i++) { const k0 = i / N * Math.PI / 2, k1 = (i + 1) / N * Math.PI / 2, a0 = F.P(...pt(k0, r * q)), a1 = F.P(...pt(k1, r * q)), m = F.P(...pt((k0 + k1) / 2, r * q * .9)); if (a0[2] < .1 || a1[2] < .1) continue; p.moveTo(a0[0], a0[1]); p.quadraticCurveTo(m[0], m[1], a1[0], a1[1]); } g.save(); g.strokeStyle = rgba('#F3E9D2', a); g.lineWidth = 1; g.stroke(p); g.restore(); }

// The bronze relief on the lift doors: somebody very large bends over a tower. Local units: metres, doors 4.4 × 6.9.
export function relief(g, F, lit = 1) {
  const P = (pts, c0, c1, dir = -2.2) => { const q = F.poly(pts); if (q.length > 2) air(g, q, [[0, dimc(c0, lit)], [1, dimc(c1, lit)]], dir); return q; }, px = F.px(0, 3), ln = (pts, w = .03, o = {}) => { const q = []; for (const p of pts) { const v = F.P(...p); if (v[2] < .05) return; q.push(v); } gl(g, q, clamp(w * px, .5, 6), { dim: 1 - .85 * lit - .1, ...o }); }, sym = f => { for (const s of [-1, 1]) f((x, y) => [s * x, y], s); };
  P([[-2.2, 0], [2.2, 0], [2.2, 6.9], [-2.2, 6.9]], '#5A3A18', '#2A190C', -Math.PI / 2);
  // rays from the lit window
  for (let i = 0; i < 24; i++) { const a0 = i / 24 * TAU, a1 = (i + .5) / 24 * TAU, r = 7; const q = []; for (const [k, a] of [[.5, a0], [r, a0], [r, a1], [.5, a1]]) q.push([clamp(Math.cos(a) * k, -2.2, 2.2), clamp(3.45 + Math.sin(a) * k, 0, 6.9)]); P(q, '#8A5F28', '#4A2E13', a0 - Math.PI / 2); }
  // coat: shoulders fill the door, arms come down either side
  sym((s) => { P([s(0, 5.35), s(.55, 5.45), s(1.15, 5.30), s(1.75, 4.95), s(2.1, 4.35), s(2.2, 3.5), s(2.2, 1.55), s(1.45, 1.35), s(1.38, 2.3), s(1.30, 3.35), s(.98, 4.10), s(.35, 4.35), s(0, 4.40)], '#C08A3A', '#4F3115'); ln([s(0, 5.35), s(.55, 5.45), s(1.15, 5.30), s(1.75, 4.95), s(2.1, 4.35), s(2.2, 3.5)], .05); ln([s(1.45, 1.35), s(1.38, 2.3), s(1.30, 3.35), s(.98, 4.10), s(.35, 4.35), s(0, 4.40)], .04); for (const k of [.14, .28]) ln([s(1.55 + k, 1.6), s(1.5 + k, 2.4), s(1.42 + k, 3.4), s(1.12 + k * .9, 4.18 + k * .3)], .018);
    ln([s(.10, 5.30), s(.42, 4.62), s(.30, 4.38)], .035); ln([s(1.42, 1.62), s(2.2, 1.82)], .05); ln([s(1.44, 1.42), s(2.2, 1.62)], .03);
    const c = F.P(...s(1.80, 1.95)); if (c[2] > .05) { const p = new Path2D(); starPath(p, c[0], c[1], .17 * px, .16); g.fillStyle = dimc('#F6D98C', lit); g.fill(p); g.lineWidth = Math.max(.6, .025 * px); g.strokeStyle = dimc('#E9C46A', lit); g.beginPath(); g.arc(c[0], c[1], .23 * px, 0, TAU); g.stroke(); }
    // the hands, reaching in on both sides of the tower: back of the hand, thumb, four long fingers with round tips
    const tube = (p0, p1, p2, w0, w1, n = 9) => { const A = [], B = [], B2 = u => [lerp(lerp(p0[0], p1[0], u), lerp(p1[0], p2[0], u), u), lerp(lerp(p0[1], p1[1], u), lerp(p1[1], p2[1], u), u)]; let d = [1, 0]; for (let i = 0; i <= n; i++) { const u = i / n, c = B2(u), e = B2(Math.min(1, u + .02)), f = B2(Math.max(0, u - .02)); d = [e[0] - f[0], e[1] - f[1]]; const L = Math.hypot(...d); d = [d[0] / L, d[1] / L]; const w = lerp(w0, w1, u) / 2; A.push([c[0] - d[1] * w, c[1] + d[0] * w]); B.unshift([c[0] + d[1] * w, c[1] - d[0] * w]); } const c = B2(1), a0 = Math.atan2(d[1], d[0]), T = []; for (let i = 1; i < 8; i++) { const a = a0 + Math.PI / 2 - Math.PI * i / 8; T.push([c[0] + Math.cos(a) * w1 / 2, c[1] + Math.sin(a) * w1 / 2]); } return [...A, ...T, ...B].map(q => s(q[0], q[1])); };
    const palm = [[2.2, 1.60], [1.52, 1.44], [1.40, 1.26], [1.36, .95], [1.40, .55], [1.52, .24], [1.80, .10], [2.2, .08]].map(q => s(q[0], q[1])); P(palm, '#D9A850', '#5E3C1A'); ln(palm.slice(1), .026);
    for (let i = 3; i >= 0; i--) { const y = 1.16 - i * .245, x1 = .80 + [.07, 0, .05, .17][i], q = tube([1.66, y + .02], [1.20, y + .15 - i * .035], [x1, y - .06], .25 - i * .012, .19 - i * .012); P(q, '#EBC06A', '#7A5222', -Math.PI / 2); ln(q, .024); const n = tube([x1 + .10, y - .025], [x1 + .05, y - .04], [x1 + .015, y - .055], .10, .095, 3); P(n, '#FFE9B8', '#C08A3A', -Math.PI / 2); for (const u of [1.42, 1.13]) ln([s(u, y + .15 - i * .02), s(u - .03, y + .01)], .014); }
    { const q = tube([1.62, 1.30], [1.28, 1.58], [.94, 1.60], .26, .19); P(q, '#F0CC7A', '#8A5F28', -Math.PI / 2); ln(q, .026); const n = tube([1.06, 1.625], [1.0, 1.625], [.955, 1.62], .10, .095, 3); P(n, '#FFE9B8', '#C08A3A', -Math.PI / 2); } });
  // the bowed head: hat, shadow, lowered lids
  P([[-.42, 5.75], [.42, 5.75], [.36, 5.42], [.16, 5.06], [-.16, 5.06], [-.36, 5.42]], '#9A6C2E', '#3E2611'); ln([[-.42, 5.75], [-.36, 5.42], [-.16, 5.06], [.16, 5.06], [.36, 5.42], [.42, 5.75]], .03); ln([[0, 5.70], [-.05, 5.36], [.07, 5.33]], .022); sym(s => ln([s(.10, 5.56), s(.20, 5.51), s(.31, 5.57)], .022)); ln([[-.09, 5.21], [.09, 5.21]], .022);
  P([[-1.25, 5.92], [-.80, 6.03], [0, 6.07], [.80, 6.03], [1.25, 5.92], [.85, 5.78], [0, 5.70], [-.85, 5.78]], '#F0CC7A', '#8A5F28', -Math.PI / 2); ln([[-1.25, 5.92], [-.80, 6.03], [0, 6.07], [.80, 6.03], [1.25, 5.92], [.85, 5.78], [0, 5.70], [-.85, 5.78], [-1.25, 5.92]], .03); P([[-.56, 6.05], [-.50, 6.52], [-.28, 6.70], [0, 6.62], [.28, 6.70], [.50, 6.52], [.56, 6.05]], '#D9A850', '#6B4520'); ln([[-.56, 6.05], [-.50, 6.52], [-.28, 6.70], [0, 6.62], [.28, 6.70], [.50, 6.52], [.56, 6.05]], .03); ln([[-.55, 6.17], [.55, 6.17]], .03);
  // the tower
  let y = .12; for (const [w, h] of [[.62, .95], [.50, .85], [.39, .72], [.28, .42], [.20, .16], [.12, .14]]) { P([[-w, y], [w, y], [w, y + h], [-w, y + h]], '#E9C46A', '#7A5222', Math.PI); ln([[-w, y], [-w, y + h], [w, y + h], [w, y]], .028); for (let x = -w + .12; x < w - .05; x += .12) ln([[x, y + .03], [x, y + h - .05]], .012); y += h; } ln([[0, y], [0, y + .32]], .04);
  const c = F.P(0, 2.86); if (c[2] > .05) { P([[-.09, 2.72], [.09, 2.72], [.09, 2.94], [0, 3.02], [-.09, 2.94]], '#FFF1C0', '#F2B04A'); glow(g, c[0], c[1], 1.0 * px, '#FFB84E', .35 * lit); }
}
// Lift front: arch, dial, doors. k = how far the leaves are open, car = draw(g) of what is behind them
export function liftFront(g, C, { z = LB.z1, k = 0, dial = 0, lamp = 0, car = null, lit = 1, x = 0, y = 0, s = 1, arrow = 0 } = {}) {
  const F = plane(C, [x, y, z], [s, 0, 0], [0, s, 0]), px = F.px(0, 3) , D = LB.door, w = D.w / 2, h = D.h;
  for (let i = 3; i >= 0; i--) { const A = steppedArch(D.w + .5 + i * .85, h + 3.1 + i * .42, 4, { sh: .42 }), q = F.poly(A); if (q.length < 3) continue; fillP(g, q, ['#120B0C', '#1A1012', '#150D0F', '#20140F'][i]); gl(g, q, clamp(px * (i % 2 ? .07 : .12), .6, 9), { sheen: .3 + i * .1, dim: 1 - lit * .9 }); }
  const hole = F.poly([[-w, 0], [w, 0], [w, h], [-w, h]]); if (hole.length < 3) return F; g.save(); g.clip(path(hole, true)); fillP(g, hole, '#060404'); if (k > .002 && car) car();
  for (const sg of [-1, 1]) { const H = plane(C, [x + sg * k * w * s, y, z], [s, 0, 0], [0, s, 0]), q = H.poly(sg < 0 ? [[-w * 2, 0], [0, 0], [0, h], [-w * 2, h]] : [[0, 0], [w * 2, 0], [w * 2, h], [0, h]]); if (q.length < 3) continue; g.save(); g.clip(path(q, true)); relief(g, H, lit); const e = H.line([0, 0], [0, h]); if (e) gl(g, e, clamp(px * .05, .8, 6), { sheen: .4 }); g.restore(); }
  g.restore(); gl(g, hole, clamp(px * .10, .8, 8), { close: true, dim: 1 - lit * .9 });
  // the dial
  const c = [0, h + .75], R = 1.18, p = new Path2D(), arcs = r => { const o = []; for (let i = 0; i <= 24; i++) { const a = Math.PI * i / 24; o.push([c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r]); } return F.poly(o); };
  const f = arcs(R * 1.12); if (f.length > 2) { air(g, f, [[0, dimc('#5A3A18', lit)], [1, '#1B100A']], -Math.PI / 2); gl(g, f, clamp(px * .07, .6, 6), { close: true, dim: 1 - lit * .9 }); } const f2 = arcs(R * .92); if (f2.length > 2) gl(g, f2, clamp(px * .02, .4, 2.5), { dim: 1 - lit * .8 });
  for (let i = 0; i <= 8; i++) { const a = Math.PI * (1 - (i + .5) / 9), l = F.line([Math.cos(a) * R * .74, c[1] + Math.sin(a) * R * .74], [Math.cos(a) * R * .92, c[1] + Math.sin(a) * R * .92]); if (l) addTo(p, l); } gl(g, p, clamp(px * .035, .5, 4), { box: bb(f.length ? f : [[0, 0]]), dim: 1 - lit * .8 });
  const a = Math.PI * (1 - (dial + .5) / 9), n0 = F.line([-Math.cos(a) * .12, c[1] - Math.sin(a) * .12], [Math.cos(a) * R * .84, c[1] + Math.sin(a) * R * .84]); if (n0) gl(g, n0, clamp(px * .06, .8, 7), { col: dimc('#FFF1C0', .4 + .6 * lit) });
  if (lamp > 0) { const v = F.P(0, h + .36); if (v[2] > 0) { glow(g, v[0], v[1], px * 1.6, '#FFB84E', .8 * lamp); g.fillStyle = '#FFF6D8'; g.beginPath(); g.arc(v[0], v[1], px * .11, 0, TAU); g.fill(); } } return F;
}
// The car's inside, seen through its open door. Floor at y, door plane at z, light 0..1
export function carInside(g, C, { x = 0, y = 0, z = LB.z1, light = 1, d = 2.6, hw = 1.75, h = 5.0 } = {}) {
  const l = light, B = [[x - hw, y, z + d], [x + hw, y, z + d], [x + hw, y + h, z + d], [x - hw, y + h, z + d]], W = c => dimc(c, .06 + .94 * l);
  quad3(g, C, [[x - hw - 3, y, z], [x + hw + 3, y, z], [x + hw, y, z + d], [x - hw, y, z + d]], [[0, W('#5E3A1A')], [1, W('#2A180C')]], Math.PI / 2);
  for (const sg of [-1, 1]) quad3(g, C, [[x + sg * (hw + .5), y, z], [x + sg * hw, y, z + d], [x + sg * hw, y + h, z + d], [x + sg * (hw + .5), y + h, z]], [[0, W('#9A6230')], [1, W('#3E2411')]], -Math.PI / 2);
  quad3(g, C, B, [[0, W('#E6B470')], [.45, W('#AE7638')], [1, W('#55341A')]], -Math.PI / 2);
  const F = plane(C, [x, y, z + d], [1, 0, 0], [0, 1, 0]), px = F.px(0, 2), p = new Path2D(); for (let i = 0; i <= 14; i++) { const a = Math.PI * i / 14, q = F.line([Math.cos(a) * .35, .9 + Math.sin(a) * .35], [clamp(Math.cos(a) * 9, -hw, hw), Math.min(h, .9 + Math.sin(a) * Math.min(9, hw / Math.max(.02, Math.abs(Math.cos(a)))))]); if (q) addTo(p, q); } const b = bb(F.poly([[-hw, 0], [hw, 0], [hw, h], [-hw, h]])); gl(g, p, clamp(px * .022, .5, 4), { box: b, dim: 1 - l });
  for (const r of [[-hw, 0, hw, 0], [-hw, h, hw, h], [-hw, 0, -hw, h], [hw, 0, hw, h], [-hw, .9, hw, .9]]) { const q = F.line([r[0], r[1]], [r[2], r[3]]); if (q) gl(g, q, clamp(px * .04, .6, 5), { dim: 1 - l }); }
  // stepped lamp
  const T = C.P(x, y + h - .1, z + d * .5); if (T[2] > .1) { const u = C.f / T[2]; for (let i = 0; i < 3; i++) { const ww = (.95 - i * .28) * u, hh = .16 * u; g.fillStyle = dimc('#FFF1C0', .08 + .92 * l); g.fillRect(T[0] - ww / 2, T[1] + i * hh, ww, hh * .86); } glow(g, T[0], T[1] + .3 * u, 3.0 * u, '#FF9A48', .30 * l); }
}
// Window-shaped moonlight lying on the floor
function floorLight(g, C, { x0 = 0, col = '#CDB999', a = .22, z0 = -17.5, len = 1.5, skew = .10, ks = null }) { for (const sg of [-1, 1]) for (const i of [0, 1, 2]) { const cx = sg * (7.6 + i * 4.35) * .52, A = steppedArch(1.9, 9.2, 3), q = C.poly(A.map(p => [cx + p[0] + p[1] * skew * sg * .5 + x0, .002, z0 + p[1] * len])); if (q.length < 3) continue; const b = bb(q), k = ks ? ks(sg * (i + 1)) : [col, a]; g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = grad(g, 0, b[1], 0, b[3], [[0, k[0], k[1] * .15], [1, k[0], k[1]]]); g.fill(path(q, true)); g.restore(); } }

// The whole lobby. Looks best from the axis. o: { dust: seconds since the last thud, sway, dial, k, lamp, car, lit, light: fn for floor patches }
export function lobby(g, C, o = {}) {
  const { hw, h, z0, z1 } = LB, { lit = .55, k = 0, sway = 0, warm = 0 } = o, X = hw, back = C.F[2] > 0;
  quad3(g, C, [[-X, h, z0], [X, h, z0], [X, h, z1], [-X, h, z1]], [[0, '#170E11'], [1, '#241519']], Math.PI / 2);
  quad3(g, C, [[-X, 0, z0], [X, 0, z0], [X, 0, z1], [-X, 0, z1]], [[0, mixc('#1D1217', '#7A4A1E', warm)], [1, '#080506']], -Math.PI / 2);
  // back wall
  if (back) quad3(g, C, [[-X, 0, z1], [X, 0, z1], [X, h, z1], [-X, h, z1]], [[0, '#2A191A'], [1, '#160D10']], -Math.PI / 2);
  // reflections on the lacquer
  if (o.reflect !== 0 && back) { const M = mirror(C), q = C.poly([[-X, 0, z0], [X, 0, z0], [X, 0, z1], [-X, 0, z1]]); g.save(); g.clip(path(q, true)); g.globalAlpha *= .22; liftFront(g, M, { ...o, lit, z: z1 }); g.restore(); }
  for (const sg of [-1, 1]) {
    quad3(g, C, [[sg * X, 0, z0], [sg * X, 0, z1], [sg * X, h, z1], [sg * X, h, z0]], [[0, '#1F1418'], [1, '#0D080A']], -Math.PI / 2);
    // pilasters and dead panels
    for (let i = 0; i < 6; i++) { const zc = z1 - 2.6 - i * 5.1; for (const d of [-.62, -.40, .40, .62]) tl(g, C, [sg * X, .3, zc + d], [sg * X, h - 1.5, zc + d], Math.abs(d) > .5 ? .055 : .02, { dim: .25 + (1 - lit) * .3, sheen: .45 }); for (const [w, y] of [[.95, h - 1.5], [.80, h - 1.75], [.95, .3]]) tl(g, C, [sg * X, y, zc - w], [sg * X, y, zc + w], .06, { dim: .25 }); for (const [k, w] of [[0, .03], [.18, .012]]) { for (const y of [1.6 + k, 7.6 - k]) tl(g, C, [sg * X, y, zc + 1.45 + k], [sg * X, y, zc + 3.65 - k], w, { dim: .4 }); for (const z of [1.45 + k, 3.65 - k]) tl(g, C, [sg * X, 1.6 + k, zc + z], [sg * X, 7.6 - k, zc + z], w, { dim: .4 }); } }
    tl(g, C, [sg * X, h - .9, z0], [sg * X, h - .9, z1], .09, { dim: .1 }); tl(g, C, [sg * X, h - 1.15, z0], [sg * X, h - 1.15, z1], .03, { dim: .3 }); tl(g, C, [sg * X, .28, z0], [sg * X, .28, z1], .05, { dim: .3 }); tl(g, C, [sg * X, 0, z0], [sg * X, 0, z1], .04, { dim: .2 }); tl(g, C, [sg * X, h, z0], [sg * X, h, z1], .05, { dim: .2 });
    tl(g, C, [sg * 2.5, .001, z0], [sg * 2.5, .001, z1], .09); tl(g, C, [sg * 2.85, .001, z0], [sg * 2.85, .001, z1], .035, { dim: .2 }); tl(g, C, [sg * 6.6, .001, z0], [sg * 6.6, .001, z1], .05, { dim: .35 }); for (const x of [2.6, 4.4, 6.2]) tl(g, C, [sg * x, h - .01, z0], [sg * x, h - .01, z1], .05, { dim: .35 });
  }
  for (let i = 0; i < 6; i++) { const z = z1 - 2.6 - i * 5.1; for (const y of [h - .01]) tl(g, C, [-6.2, y, z], [6.2, y, z], .04, { dim: .45 }); tl(g, C, [-2.5, .001, z + 1.2], [0, .001, z + 3.7], .04, { dim: .25 }); tl(g, C, [0, .001, z + 3.7], [2.5, .001, z + 1.2], .04, { dim: .25 }); }
  if (o.floor) o.floor();
  if (back) {
    const F = plane(C, [0, 0, z1], [1, 0, 0], [0, 1, 0]); for (const [y, w] of [[h - .9, .09], [h - 1.15, .03], [.28, .05]]) for (const sg of [-1, 1]) tl(g, C, [sg * 4.6, y, z1], [sg * X, y, z1], w, { dim: .15 }); for (const sg of [-1, 1]) for (const x of [5.4, 5.7, 7.1, 7.4]) tl(g, C, [sg * x, .3, z1], [sg * x, h - 1.2, z1], .035, { dim: .3 });
    liftFront(g, C, { ...o, lit, z: z1 }); web(g, F, -X, h - .9, 1, -1, 2.6); web(g, F, X, h - .9, -1, -1, 1.7);
  }
  // chandelier, dead, on its chain
  if (o.chandelier !== false) { const z = 2.5, th = sway, c = C.P(Math.sin(th) * 2.4, h - 3.3 + (1 - Math.cos(th)) * 2, z), t0 = C.P(0, h, z); if (c[2] > .5) { const u = C.f / c[2]; gl(g, [[t0[0], t0[1]], [c[0], c[1]]], clamp(.04 * u, .6, 3), { dim: .3 }); g.save(); g.translate(c[0], c[1]); g.rotate(th * .9); for (let i = 0; i < 4; i++) { const w = [2.2, 1.65, 1.1, .5][i] * u, y = i * .42 * u, hh = .30 * u; air(g, [[-w / 2, y], [w / 2, y], [w / 2 * .93, y + hh], [-w / 2 * .93, y + hh]], [[0, '#4A3421'], [1, '#160E0C']], -Math.PI / 2); gl(g, [[-w / 2, y], [w / 2, y]], clamp(.05 * u, .6, 4)); gl(g, [[-w / 2 * .93, y + hh], [w / 2 * .93, y + hh]], clamp(.025 * u, .5, 2.4)); const n = Math.round(w / u / .13); const p = new Path2D(); for (let j = 1; j < n; j++) { const x = -w / 2 + w * j / n; p.moveTo(x, y); p.lineTo(x * .93, y + hh); } gl(g, p, clamp(.012 * u, .4, 1.4), { box: [-w / 2, y, w / 2, y + hh], dim: .3 }); } g.restore(); } }
  if (o.props !== false && back) { fallenChair(g, C, [4.3, 0, 1.6]); for (let i = 0; i < 16; i++) { const x = (hash(i * 3.3) - .5) * 11, z = -14 + hash(i * 5.7) * 24, a = hash(i * 9.1) * TAU, q = [[-.15, -.105], [.15, -.105], [.15, .105], [-.15, .105]].map(([u, v]) => [x + u * Math.cos(a) - v * Math.sin(a), .006, z + u * Math.sin(a) + v * Math.cos(a)]); const s = C.poly(q); if (s.length > 2) fillP(g, s, rgba('#CDB999', .34)); } }
}
// a club chair on its side
function fallenChair(g, C, [x, y, z]) { box3(g, C, [x - .75, y, z - .5], [x - .45, y + .95, z + .45], '#2A191A', .03); box3(g, C, [x - .45, y, z - .5], [x + .55, y + .28, z + .45], '#241517', .03); box3(g, C, [x - .45, y + .70, z - .5], [x + .55, y + .95, z + .45], '#2E1C1C', .03); for (const [u, v] of [[.75, .12], [.75, .82]]) tl(g, C, [x + .55, y + v, z - .3], [x + u, y + v, z - .3], .05); }
export { floorLight, web };
// Dust shaken from the ceiling: falls for a while after each blow. blows = [{t, k}]
export function dust(g, C, t, blows, { x = 7, z0 = -10, z1 = 12, y = 11, n = 40, col = '#CDB999' } = {}) { g.save(); g.fillStyle = col; for (const b of blows) { const d = t - b.t; if (d < 0 || d > 2.6) continue; for (let i = 0; i < n * b.k; i++) { const s = b.t * 7.3 + i, px = (hash(s) - .5) * 2 * x, pz = lerp(z0, z1, hash(s * 1.7)), v = 1.1 + 2.2 * hash(s * 2.3), p = C.P(px + Math.sin(d * 2 + i) * .1, y - .1 - v * d - .35 * d * d, pz); if (p[2] < .4) continue; const r = clamp((.006 + .016 * hash(s * 3.1)) * C.f / p[2], .5, 6), L = r * (1.5 + d * 3); g.globalAlpha = .55 * clamp(1.2 - d / 2.4) * clamp(d * 6); g.beginPath(); g.ellipse(p[0], p[1], r * .7, L, 0, 0, TAU); g.fill(); } } g.restore(); }

// ---------------------------------------------------------------- the shaft
// axis = +y: looking up; square of half-width a; o.car = {y, light}
export function shaft(g, C, { a = 1.9, y0 = -2, y1 = 88, fh = 3.6, top = 1, lit = 0, slits = 1, glowY = null } = {}) {
  const up = C.F[1] > 0, Y = up ? y1 : y0, sq = (y, k = a) => [[-k, y, -k], [k, y, -k], [k, y, k], [-k, y, k]], near = up ? C.pos[1] + .1 : C.pos[1] - .1;
  g.fillStyle = '#060404'; g.fillRect(0, 0, 1920, 1080);
  const W = [[[-a, -a], [a, -a]], [[a, -a], [a, a]], [[a, a], [-a, a]], [[-a, a], [-a, -a]]];
  W.forEach(([p, q], i) => { const s = C.poly([[p[0], near, p[1]], [q[0], near, q[1]], [q[0], Y, q[1]], [p[0], Y, p[1]]]); if (s.length < 3) return; g.fillStyle = rgrad(g, C.ox, C.oy, 20, 1150, [[0, '#0A0607'], [.35, ['#1B1114', '#150D11', '#1B1114', '#201418'][i]], [1, ['#33211A', '#241619', '#2A1A18', '#3B271C'][i]]]); g.fill(path(s, true)); });
  // corner rails and guides
  for (const [x, z] of [[-a, -a], [a, -a], [a, a], [-a, a]]) tl(g, C, [x, near, z], [x, Y, z], .05, { dim: .2, max: 12 });
  for (const sg of [-1, 1]) for (const d of [-.16, .16]) tl(g, C, [sg * a, near, d], [sg * a, Y, d], .035, { max: 9 });
  for (let y = Math.ceil((up ? near : y0) / fh) * fh; up ? y < y1 : y < near; y += fh) { const q = C.poly(sq(y)); if (q.length < 4) continue; const d = Math.abs(y - C.pos[1]); gl(g, q, clamp(.07 * C.f / Math.max(d, .3), .5, 7), { close: true, dim: clamp(.15 + d / 120, 0, .6) });
    if (slits) { const s = C.poly([[-1.1, y + .15, a], [1.1, y + .15, a], [1.1, y + 2.5, a], [-1.1, y + 2.5, a]]); if (s.length > 2) { fillP(g, s, '#0B0708'); gl(g, s, clamp(.04 * C.f / Math.max(d, .3), .5, 4), { close: true, dim: .35 }); const m = C.line([0, y + .15, a], [0, y + 2.5, a]); if (m) gl(g, m, clamp(.03 * C.f / Math.max(d, .3), .5, 3), { dim: .3 }); } } }
  if (up && top) { const c = C.P(0, y1, 0), r = a * C.f / c[2]; fillP(g, C.poly(sq(y1)), '#120B0A'); }
}
