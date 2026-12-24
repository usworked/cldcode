// The last thirty seconds are one take. The camera backs away along a single straight line that runs through the round
// window of every room there is: each room is the crown of a tower on a table in the next, one hundred and twenty times larger.
import { clamp, lerp, seg, ss, sss, eio, eo, ei, back, hash, vnoise, twos, add, sub, mul, nrm, cam, RAD, mv, mixV } from './util.js';
import { HIT, HB } from './timeline.js';
import { K, gl, grad, rgrad, glow, rgba, mixc } from './deco.js';
import { S, ROOM, TABLE, tower } from './world.js';
import { mixPose, poses, walk } from './move.js';
import { rig } from './rig.js';
import { fig, tipHat } from './cast.js';
import { rcam, room, table, city, rlook, headAt, toModel, fromModel, TOP, titlePlate } from './sets4.js';
import { STAND, LEAN } from './act3b.js';

const LN = Math.log(S), WALL = 9, YS = (TOP / S + TABLE) / (1 - 1 / S), SL = (ROOM.O.y - YS) / ROOM.z1;
const inward = p => sub(toModel(p), [0, TOP, 0]);                                   // the next room's metres → this room's
export const levelOf = x => { let k = 0; while (x - k * LN > Math.log(WALL)) k++; return [k, Math.exp(x - k * LN)]; };
// monotone curve through a few appointments
const mono = N => { const n = N.length, h = [], d = [], m = []; for (let i = 0; i < n - 1; i++) { h[i] = N[i + 1][0] - N[i][0]; d[i] = (N[i + 1][1] - N[i][1]) / h[i]; } m[0] = d[0]; m[n - 1] = d[n - 2]; for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : 3 * (h[i - 1] + h[i]) / ((2 * h[i] + h[i - 1]) / d[i - 1] + (h[i] + 2 * h[i - 1]) / d[i]); return t => { if (t <= N[0][0]) return N[0][1]; if (t >= N[n - 1][0]) return N[n - 1][1]; let i = 0; while (t > N[i + 1][0]) i++; const u = (t - N[i][0]) / h[i], u2 = u * u, u3 = u2 * u; return N[i][1] * (2 * u3 - 3 * u2 + 1) + h[i] * m[i] * (u3 - 2 * u2 + u) + N[i + 1][1] * (3 * u2 - 2 * u3) + h[i] * m[i + 1] * (u3 - u2); }; };
const X = mono([[143.0, -.05], [146.4, .04], [150.5, .22], [153.0, .50], [154.0, 1.55], [154.75, 3.25], [155.35, 4.28], [156.9, 5.18], [157.75, 6.55], [158.3, 8.45], [158.75, 9.18], [159.75, 10.05], [160.25, 11.6], [160.6, 13.55], [160.95, 14.12], [161.6, 14.95], [161.95, 16.7], [162.25, 18.55], [162.7, 19.02], [164.0, 19.72]]);
const PITCH = mono([[143, -7], [146.4, -6.5], [150.2, -4.2], [153.2, -3.6], [155.2, -11], [164, -11]]);
const LAST = 4, ANSWER = [0, HIT.answer, 156.26, 159.11, 1e9], RISE = [0, 153.55, 157.35, 159.80, 161.62], SHOW = [0, 146.26, 156.0, 158.95, 161.0], LOW = [0, 1.392, -.62], HIGH = [0, 1.745, -.90], CLOSE = [0, 1.795, -.62];
const litAt = (k, t) => k >= LAST ? 0 : .62 * ss(seg(t, ANSWER[k + 1] + .05, ANSWER[k + 1] + .95)) * (k === 0 ? 1 : 1);
const floorAt = (k, t, y) => k >= LAST ? 0 : k === LAST - 1 ? ss(seg(y, 1.72, 2.5)) : ss(seg(t, ANSWER[k + 1] + .05, ANSWER[k + 1] + .95));      // the floor comes up out of the dark with the light of the answer
const lampAt = (k, t) => k === 0 ? (t < HIT.off2 ? 1 : Math.exp(-(t - HIT.off2) / .26)) : k === LAST ? 1 : .0;

// ---------------------------------------------------------------- everybody in this take is him
const downR = { p: [.30, -.62, .10], y: [0, -1, .1], z: [0, 0, 1] }, downL = { p: [-.30, -.62, .10], y: [0, -1, .1], z: [0, 0, 1] };
const LOOKING = { ...LEAN, pel: [0, 26, 0], head: [0, -18, 0], hR: downR, hL: downL };
function hero(w) {
  const F = o => ({ gaze: [0, -.40], pupil: .20, lidU: .95, brow: .5, open: .10, smile: .55, tilt: -.25, ...o }), at0 = (o, p = CLOSE) => headAt({ ...LOOKING, ...o }, p);
  const A = at0({ head: [0, -15, 4], face: F() }), B = at0({ chest: [5, 12, -7], head: [-4, -14, 6], face: F({ smile: .45, lidU: .86 }) }, add(CLOSE, [.030, -.022, .012])), C = at0({ head: [0, -16, 3], face: F({ smile: .62, lidU: .88 }) }), D = at0({ head: [0, -19, 0], face: F({ smile: .12, gaze: [0, -.20], lidU: 1.1, open: .16 }) }), E = at0({ head: [10, -19, 0], face: F({ smile: 0, gaze: [.62, .02], lidU: 1.25, brow: .7, open: .22, pupil: .13 }) }), G = at0({ pel: [0, 16, 0], chest: [0, 4, 0], head: [16, -14, 0], face: F({ smile: 0, gaze: [.66, .12], lidU: 1.25, brow: .8, open: .25, pupil: .12 }) }, add(CLOSE, [0, -.06, -.40]));
  const T1 = { ...STAND, yaw: 88, at: [-.04, 0, -1.86], head: [34, -12, 0], chest: [10, 0, 0], face: { lidU: 1.2, open: .3, brow: .8 }, fR: [.12, 0, .16, 0, 9], fL: [-.10, .04, -.18, 20, -9] }, T2 = { ...STAND, yaw: 180, at: [0, 0, -2.20], head: [0, -20, 0], chest: [0, -4, 0] };
  const P = poses(w, [[141.6, A], [142.10, A], [142.42, B], [142.58, B], [143.1, C], [145.3, C], [145.9, D], [146.6, D], [146.95, E], [147.75, E], [148.38, G], [148.98, T1], [149.62, T2]]);
  if (w < 149.75) return P; const up = back(seg(w, HIT.hat3 - .42, HIT.hat3 + .10), 1.15); return tipHat(P, up, { reachK: sss(w, 149.85, 150.16), up: [.29, .20, .02], tilt: [4, -20] });
}
const SIDE = [0, .085, -.090, -.090, -.075];
function giant(k, w) { // the one who leans in at the window
  const a = ANSWER[k], end = k === LAST, dur = end ? .65 : 1.1, up = end ? 0 : back(seg(w, a - .36, a + .12), 1.15), r = eio(seg(w, RISE[k], RISE[k] + dur)), s = end ? .8 : ss(seg(w, a - .25, a + .3)), far = k === 1 ? eio(seg(w, 150.95, 151.60)) : 1, lean = k === 1 ? eio(seg(w, 148.9, 149.7)) : 1;
  const step = k === 1 ? [144.83, 145.19, 145.54, 145.90].reduce((v, q) => v + .25 * eio(seg(w, q - .16, q + .10)), 0) : ss(seg(w, SHOW[k] - .5, SHOW[k])), low = add(mixV(LOW, [0, 1.335, -.90], far), [SIDE[k] * lean, -.40 * (1 - step), 0]), p = mixV(low, end ? CLOSE : HIGH, r);
  const base = { ...LEAN, pel: [0, lerp(lerp(40, 30, far), end ? 26 : 14, r), 0], chest: [0, 8, 0], head: [0, lerp(lerp(-46, -37, far), end ? -15 : -14, r), lerp(5 * lean * Math.sign(-SIDE[k]), end ? 4 : 0, r)], hR: downR, hL: downL, face: { gaze: [0, lerp(-.12, end ? -.42 : -.50, r)], lidU: lerp(1.05, .92, s), open: lerp(.10, .14, s), smile: lerp(.05, .9, s), brow: lerp(.3, .6, s), tilt: -.3, pupil: .2 } };
  const b = headAt(base, p); return end ? b : tipHat(b, up, { reachK: ss(seg(w, a - .72, a - .38)), up: [.25, lerp(.10, .17, r), .03], tilt: [4, -20] });
}
function last(w) { // the last table: he has not finished being delighted, and then he sees us
  const F = o => ({ gaze: [0, -.42], pupil: .20, lidU: 1.0, brow: .6, open: .14, smile: .7, tilt: -.2, ...o }), A = headAt({ ...LOOKING, head: [0, -15, 4], face: F() }, CLOSE), A2 = headAt({ ...LOOKING, head: [0, -17, 1], face: F({ smile: .35, gaze: [0, -.2], open: .1 }) }, CLOSE), B = headAt({ ...LOOKING, pel: [0, 20, 0], head: [0, -27, 0], face: F({ smile: .15, gaze: [0, .02], lidU: 1.22, brow: .9, open: .22, pupil: .17 }) }, add(CLOSE, [0, .02, -.06])), C = headAt({ ...LOOKING, pel: [0, 16, 0], head: [0, -24, 0], face: F({ smile: .92, gaze: [0, .02], lidU: .98, brow: .7, open: .14, pupil: .20 }) }, add(CLOSE, [0, .02, -.10]));
  const P = poses(w, [[163.55, A], [163.8, A2], [HIT.us, B], [164.85, B], [165.35, C]]); return tipHat(P, back(seg(w, HIT.hat4 - .40, HIT.hat4 + .12), 1.15), { reachK: sss(w, 164.72, 165.10), up: [.25, .25, .02], tilt: [4, -18] });
}
export const man = (k, w) => k === 0 ? hero(w) : k === LAST ? (w < 162.4 ? giant(k, w) : mixPose(giant(k, 162.4), last(w), ss(seg(w, 162.4, 163.0)))) : giant(k, w);

// ---------------------------------------------------------------- one room, and inside its tower the one before
function drawRoom(g, R, k, t, { inner = true, title = 0, sheen = -1, dark = 0, fine = true, px = 1e4 } = {}) {
  const w = twos(t), { C } = R, lit = litAt(k, t), lamp = lampAt(k, t), next = k + 1 <= LAST && t > (k === 0 ? 144.5 : SHOW[k + 1] - .6);
  room(g, R, { moon: 0, lit: lit * .9, floor: floorAt(k, t, C.pos[1]), out: !next ? null : r => {
    const on = ss(seg(t, SHOW[k + 1], SHOW[k + 1] + (k ? .3 : 1.1))), a = ANSWER[k + 1], warm = ss(seg(t, a - .1, a + .7)), lk = rlook({ moon: lerp(.0, 1.05, on), lit: .30 * warm, from: [-.35, .60, .72] }); if (on < 1) { lk.dark = 1 - .92 * on; lk.rim = [1, .80, .42, 1.6 * ss(seg(t, SHOW[k + 1] - .1, SHOW[k + 1] + .35))]; } const { img } = fig(g, r.G, man(k + 1, w), lk, { ss: 1, fine, shadow: on > .5, legs: false }); return { img, k: .66 * ss(seg(t, a - .9, a - .2)) }; } });
  if (lit > 0) { const c = C.P(0, 5.5, ROOM.z0 + .2); if (c[2] > .3) { g.save(); g.globalCompositeOperation = 'lighter'; glow(g, c[0], c[1], clamp(9 * C.f / c[2], 40, 2600), '#C9853A', .26 * lit); g.restore(); } }
  if (px > 26) fig(g, C, man(k, w), k === 0 ? rlook({ lamp: .60 * lamp, moon: lerp(1.10, 1.0, lamp), lit: .55 * lit, from: t > 148.6 ? [-.30, .62, .72] : [-.46, .27, .84] }) : k === LAST ? rlook({ lamp: .44, moon: 1.30, from: [-.62, .30, .72] }) : rlook({ moon: 1.05, lit: .55 * lit, from: [-.35, .60, .72] }), { ss: px > 400 ? 1.1 : 1.4, fine, legs: k === 0 && t > 148.2, floorShadow: 0 });
  table(g, R, { lit: .5 * lit, title, sheen, top: C.pos[1] > TABLE + .3 });
  const z = R.o.pos[2], hole = !inner || k === 0 ? null : () => { const o = { ...R.o, pos: inward(R.o.pos), look: inward(R.o.look) }; drawRoom(g, rcam(o), k - 1, t, { inner: false, fine: z < .3, px: 2.9 / S / z * C.f * 2 }); };
  const rpx = 2.9 / S / Math.max(.02, z) * C.f; city(g, R, { light: k === 0 ? lamp : k === LAST ? 1 : .55 * litAt(k - 1, t), moon: 1, bk: ss(seg(z, .36, .70)), tw: { insideO: hole && rpx > 7 && k < LAST ? hole : null } });
}

// ---------------------------------------------------------------- 43–47 · the take
const jolt = (t, k = 3) => { let v = 0; for (const h of HB) { const d = t - h.t; if (d < 0) break; if (d < .4) v = Math.exp(-d * 14) * Math.cos(d * 60) * k * h.k; } return v; };
const lookDir = (p, pitch) => add(p, [0, Math.sin(pitch * RAD), -Math.cos(pitch * RAD)]), focal = fov => 540 / Math.tan(fov * RAD / 2);
export function takeCam(t) {
  const [k, z] = levelOf(X(t)), P = PITCH(t); let pos = [0, YS + SL * z, z], pitch = P, f = focal(60), oy = 540;
  if (t < 146.6) { const e = eio(seg(t, 142.95, 146.5)), a = [0, 1.665, lerp(1.62, 1.52, ss(seg(t, 140.4, 143.2)))]; pos = mixV(a, pos, e); pitch = lerp(1.6, P, e); f = Math.exp(lerp(Math.log(focal(22.5)), Math.log(f), e)); oy = lerp(455, 540, e); }
  if (k === LAST) { const e = eio(seg(t, 162.45, 164.3)), e2 = eio(seg(t, 166.7, 168.55)), A = { pos: [0, 1.955, lerp(2.18, 2.02, ss(seg(t, 163.5, 166.8)))], pitch: -2.2, f: focal(23), oy: 566 }, B = { pos: [0, 1.93, lerp(3.62, 3.70, seg(t, 168, 171))], pitch: -14.5, f: focal(41), oy: 540 }, m = (x, y, q) => ({ pos: mixV(x.pos, y.pos, q), pitch: lerp(x.pitch, y.pitch, q), f: Math.exp(lerp(Math.log(x.f), Math.log(y.f), q)), oy: lerp(x.oy, y.oy, q) }), c = m(m({ pos, pitch, f, oy }, A, e), B, e2); ({ pos, pitch, f, oy } = c); }
  return [k, rcam({ pos, look: lookDir(pos, pitch), f, oy: oy + jolt(t, 1.6) })];
}
export function titleBox(t) { const { C } = takeCam(t)[1], a = C.P(-.72, .335 + .07, .655), b = C.P(.72, .335 - .07, .655); return [Math.min(a[0], b[0]), a[1], Math.max(a[0], b[0]), b[1]]; }
const take = { id: 43, t0: 140.48, vig: .5, bloom: .55, draw(g, t) {
  const [k, R] = takeCam(t), d = t - HIT.end; if (d > .75) { g.fillStyle = '#000000'; g.fillRect(0, 0, 1920, 1080); return; }
  drawRoom(g, R, k, t, { title: k === LAST ? ss(seg(t, 166.9, 167.6)) : 0, sheen: seg(t, 168.35, 169.35) });
  if (d >= 0) { g.fillStyle = rgba('#000000', 1 - .55 * Math.exp(-d / .16) * (1 - ss(d / .7))); g.fillRect(0, 0, 1920, 1080); const c = R.C.P(0, (86 + ROOM.O.y) / S + TABLE, 9 / S), r = 2.9 / S * R.C.f / c[2], q = Math.exp(-d / .2) * (1 - ss(d / .75)); glow(g, c[0], c[1], r * 3, '#FFB23E', .8 * q); glow(g, c[0], c[1], r, '#FFF1C0', q); }
} };
export const ACT3C = [take];
