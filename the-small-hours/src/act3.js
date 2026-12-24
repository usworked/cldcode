// Top floor · The model · The hat · The greeting
import { clamp, lerp, seg, ss, sss, eio, eo, ei, back, hash, vnoise, twos, ignite, shake, kf, add, sub, mul, nrm, len, cam, TAU, RAD, mv, mm, euler, mixV } from './util.js';
import { HIT, HB, at, pulse, SECTIONS } from './timeline.js';
import { K, gl, gold, grad, rgrad, air, path, addTo, fillP, glow, rgba, mixc, dimc, starPath, steppedArch, sparkle, bb } from './deco.js';
import { plane, mirror, night, street, blocks, tower, S, T, ROOM, TABLE, archWindow, roundWindow } from './world.js';
import { tl, quad3, box3 } from './sets.js';
import { flame, embers } from './sets2.js';
import { walk, run, mixPose, poses } from './move.js';
import { rig, mixHand, HANDS, handJoints } from './rig.js';
import { sculpt } from './sculpt.js';
import { fig, tipHat, hold, hang, LOOK } from './cast.js';
import { ACT1, fountain, ripples, glassDrop } from './act1.js';
import { eye, lotus, bigHand, BUD, BLOOM, streak } from './act2.js';
import { rcam, outCam, room, table, city, cityRefl, switchPlate, leverAt, titlePlate, rlook, BLACK, headAt, shoulderAt, miniature, toModel, fromModel, TOP } from './sets4.js';

const jolt = (t, k = 3) => { let v = 0; for (const h of HB) { const d = t - h.t; if (d < 0) break; if (d < .4) v = Math.exp(-d * 14) * Math.cos(d * 60) * k * h.k; } return v; };
const STAND = { hip: [0, .945, 0], fR: [.10, 0, .04, 0, 9], fL: [-.09, 0, -.06, 0, -9], collar: .5 };
const black = g => { g.fillStyle = '#000000'; g.fillRect(0, 0, 1920, 1080); };

// ---------------------------------------------------------------- 27 · somebody has put his hat back on
const LIE = { yaw: -90, hip: [0, .115, 0], pel: [0, -88, 0], chest: [0, 3, 0], head: [6, 6, 0], hR: { p: [.30, -.44, .05], y: [.15, -1, .1], z: [0, 0, 1] }, hL: { p: [.02, -.24, .19], y: [.85, -.45, .1], z: [0, 0, -1] }, fR: [.11, .02, .84, -74, 12], fL: [-.11, .02, .84, -74, -12], kR: [.1, 1, 0], kL: [-.1, 1, 0], skirt: [0, -90, 0], flare: .25, collar: .5, face: { lidU: 0, open: .1 } };
const SIT = { ...LIE, hip: [0, .125, 0], pel: [0, -24, 0], chest: [34, 16, 0], head: [40, 6, 0], hR: { s: 'r', p: [.32, .07, -.30], y: [.4, -.05, -1], z: [0, -1, 0] }, hL: { s: 'r', p: [-.28, .07, -.30], y: [-.3, -.05, -1], z: [0, -1, 0] }, fR: [.16, 0, .56, 0, 10], fL: [-.16, .02, .82, -66, -14], kR: [.15, 1, .1], kL: [-.2, 1, .1], skirt: [0, -72, 0], gR: 'flat', gL: 'flat', face: { lidU: 1.05, open: .3, brow: .5, tilt: -.4 } };
const s27 = { id: 27, t0: 90.1, vig: .55, bloom: .55, draw(g, t, lt) {
  if (t < HIT.off) return black(g);
  const w = twos(t), d = t - HIT.off, gl0 = Math.exp(-d / .30), k = lerp(.55, 1, ss(d / 1.6)), o = { pos: [0, 86.98, lerp(-8.65, -8.85, ss(lt / 7))], look: [0, 87.32, -13], fov: 45, oy: 540 + jolt(t, 1.5) }, { C, G } = outCam(o);
  night(g, C, { front: true, frontStars: 1, moon: 0, k, wall: .8 });
  for (const [x, wd, a] of [[540, 7, .34], [606, 2.4, .26]]) for (const sg of [-1, 1]) { const l = C.line([sg * x, 0, -1019], [sg * x, 1320, -1019]); if (l) gl(g, l, wd * .5, { a: a * k, dim: .3 }); } // the frame of some enormous window
  blocks(g, C, {});
  // a patch of sky with no stars in it, in the shape of a man. He takes his hat off to somebody we can't see.
  const gt = w - 95.3, away = eio(seg(t, 97.0, 98.4)), pg = tipHat({ ...STAND, yaw: 180, at: [0, 0, -1.62 - .25 * away], head: [0, -8, 0] }, gt < 0 ? 0 : gt < 1.5 ? back(seg(gt, .25, .75), 1.2) : 1 - ss(seg(gt, 1.5, 1.95)), { reachK: ss(seg(w, 94.9, 95.5)) * (1 - ss(seg(w, 97.25, 97.6))), up: [.18, .36, .06], tilt: [4, -16] }); fig(g, G, pg, BLACK, { ss: 1, fine: false, shadow: false });
  // the terrace, and the light of the window dying on it
  const fl = C.poly([[-12.6, 86, -14], [12.6, 86, -14], [12.6, 86, -8.9], [-12.6, 86, -8.9]]), b = bb(fl); g.fillStyle = grad(g, 0, b[1], 0, 1080, [[0, mixc('#2A1A20', '#C98A3A', gl0)], [1, mixc('#0E080B', '#8A5422', gl0)]]); g.fill(path(fl, true));
  for (let i = -7; i <= 7; i++) tl(g, C, [i * 1.7, 86.002, -14], [i * 1.7, 86.002, -8.95], i % 2 ? .012 : .022, { dim: .45 }); for (const z of [-13.6, -13.45]) tl(g, C, [-12.6, 86.002, z], [12.6, 86.002, z], .014, { dim: .4 });
  quad3(g, C, [[-12.6, 86, -14], [12.6, 86, -14], [12.6, 86.2, -14], [-12.6, 86.2, -14]], mixc('#2E1D22', '#D9A65A', gl0)); quad3(g, C, [[-12.6, 86.2, -14.28], [12.6, 86.2, -14.28], [12.6, 86.2, -14], [-12.6, 86.2, -14]], mixc('#4A2F2E', '#E9C46A', gl0)); tl(g, C, [-12.6, 86.2, -14], [12.6, 86.2, -14], .03, { sheen: .5 }); tl(g, C, [-12.6, 86.2, -14.28], [12.6, 86.2, -14.28], .02, { dim: .2 });
  const L0 = { ...LIE, at: [-.02, 86.01, -12.0] }, L1 = { ...L0, face: { lidU: 1.1, open: .25, gaze: [0, .1] } }, S0 = { ...SIT, at: [-.30, 86.01, -12.0] }, S1 = { ...S0, head: [30, -4, 0], face: { lidU: 1.2, open: .3, brow: .8, tilt: -.4, gaze: [0, .35] } };
  const U0 = { yaw: -30, at: [-.12, 86.01, -12.0], hip: [0, .60, -.08], pel: [0, 26, 0], chest: [10, 6, 0], head: [8, -24, 0], hR: { p: [.26, -.48, .22], y: [0, -.9, .4], z: [-1, 0, 0] }, hL: { p: [-.24, -.40, .30], y: [0, -.7, .7], z: [1, 0, 0] }, fR: [.12, 0, .20, 0, 8], fL: [-.12, .06, -.30, 46, -6], kR: [.2, .4, 1], kL: [-.2, .4, 1], collar: .5, skirt: [0, 12, 0] }, U1 = { ...STAND, yaw: 0, at: [0, 86.01, -11.9], head: [0, -10, 0], chest: [0, -3, 0], face: { lidU: 1.1, open: .25, brow: .4 } };
  let P = poses(w, [[92.98, L0], [93.10, L1], [93.32, { ...L1, head: [16, 14, 0] }], [93.72, S0], [94.0, { ...S0, head: [52, 8, 0] }], [94.22, S0], [94.62, S0], [94.8, S1], [96.10, S1], [96.52, U0], [96.98, U1]]);
  if (w > 93.95 && w < 96.2) { const reach = sss(w, 93.98, HIT.hatThere), off = eio(seg(w, 94.72, 95.12)) * (1 - eio(seg(w, 95.70, 96.02))); P = tipHat({ ...P, head: add(P.head, [0, 10 * off, 0]) }, off, { reachK: reach * (1 - sss(w, 96.04, 96.2)), up: [.02, -.20, .34], tilt: [-34, -6] }); }
  if (w > 97.0) { const u = w - 97.0; P = mixPose(P, { ...walk(u * 1.05, { s: 1.0 }), yaw: 6, at: [.10 * u, 86.01, -11.9 + 1.55 * u * u * .9 + .5 * u], head: [0, -6, 0] }, ss(seg(w, 97.0, 97.25))); }
  fig(g, C, P, { lights: [{ d: [.10, .50, .92], c: [1, .84, .55], k: 1.25 * gl0 + .001, wrap: .16, rim: 1 }, { d: [-.62, .66, .34], c: [.96, .84, .78], k: .60 * (1 - gl0 * .6), wrap: .14, rim: 1.4 }, { d: [.8, .25, .1], c: [.80, .58, .86], k: .26, wrap: .3, rim: 1.0 }], amb: [.54, .40, .50, .12] }, { ss: 1.3, floorShadow: .5 });
  if (gl0 > .02) { g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = grad(g, 0, 1080, 0, 200, [[0, '#FFB84E', .55 * gl0], [1, '#FFB84E', 0]]); g.fillRect(0, 0, 1920, 1080); g.restore(); }
  const op = ss(seg(d, 0, .10)); if (op < 1) { g.fillStyle = rgba('#000000', 1 - op); g.fillRect(0, 0, 1920, 1080); }
} };

// ---------------------------------------------------------------- 28 · the room under the painted stars
const LEANING = { hip: [0, .86, -.06], pel: [0, 46, 0], chest: [0, 10, 0], head: [0, -42, 0], fR: [.12, 0, .06, 0, 10], fL: [-.12, 0, -.10, 0, -10], kR: [.2, .2, 1], kL: [-.2, .2, 1], collar: .5, skirt: [0, 12, 0] };
const onEdge = (x, z = -1.215, turn = 0) => ({ s: 'w', p: [x, .628, z], y: [turn, -.06, 1], z: [0, -1, 0] });
const s28 = { id: 28, t0: HIT.room, vig: .55, bloom: .55, draw(g, t, lt) {
  const w = twos(t), e = eio(seg(t, 98.1, 102.3)), R = rcam({ pos: [lerp(0, -.34, e), lerp(1.66, .70, e), lerp(-8.1, -3.55, e)], look: [lerp(0, .02, e), lerp(2.35, 1.62, e), 2.2], fov: lerp(52, 47, e), oy: 540 + jolt(t, 1.5) }), { C } = R;
  room(g, R, { moon: 1, win: false }); table(g, R, { refl: cityRefl(g, R, { light: 0 }) }); city(g, R, { light: 0 });
  const go = clamp((w - 97.9) / 3.0), z = lerp(-6.3, -1.98, eio(go) * .55 + go * .45), x = lerp(-.06, .60, ss(go * 1.05)), wk = walk((w - 97.9) * 1.02, { s: .95 }), stop = sss(w, 100.75, 101.05);
  const S0 = { ...STAND, yaw: 8 }, S1 = { ...STAND, yaw: -38, head: [-8, 8, 0], chest: [0, 4, 0] }, S2 = { ...LEANING, yaw: -34, hip: [0, .90, -.10], pel: [0, 34, 0], chest: [0, 8, 0], head: [-6, -14, 0], hR: { p: [.26, -.50, .22], y: [0, -.8, .6], z: [-1, 0, 0] }, hL: onEdge(.36) };
  const P = mixPose({ ...wk, yaw: lerp(4, 14, ss(go * 2)), at: [x, 0, z], head: [lerp(0, -14, ss(seg(w, 98.3, 98.9))), lerp(0, -22, ss(seg(w, 98.3, 98.9))) + 26 * ss(seg(w, 99.7, 100.4)), 0] }, { ...poses(w, [[101.1, S1], [101.55, S1], [102.05, S2]]), at: [.60, 0, -1.90] }, stop);
  fig(g, C, P, rlook({ moon: 1.15, from: [-.25, .52, .82] }), { ss: 1.5, floorShadow: .6 });
} };

// ---------------------------------------------------------------- 29 · a brass plate, a little lever
const s29 = { id: 29, t0: HIT.finger - .42, vig: .6, bloom: .5, draw(g, t, lt) {
  const w = twos(t), sw = ei(clamp((t - HIT.again + .10) / .10)), push = ss(lt / 2.1), R = rcam({ pos: [lerp(-.235, -.200, push), lerp(.405, .392, push), lerp(-1.700, -1.655, push)], look: [.022, .345, -1.17], fov: 30, oy: 540 + jolt(t, 2) }), { C } = R;
  g.fillStyle = '#0E0B0A'; g.fillRect(0, 0, 1920, 1080); table(g, R, { sw, top: false });
  const near = eo(seg(w, 103.05, 103.62)), wait = ss(seg(w, 103.7, 104.3)) * (1 - ss(seg(w, 104.40, 104.60))), lv = leverAt(sw), tip = add(lv, [lerp(.17, .003, near), lerp(.100, .013, near) + .016 * wait, lerp(-.14, -.002, near) - .006 * wait]);
  const h = hold(tip, [-.56, -.30, .77], [-.16, -.93, -.33], [-.033, .186, .032]), P = shoulderAt({ ...LEANING, yaw: -30, hR: h, eR: [.9, .1, -.5], gR: 'point', hL: { p: [-.24, -.3, .2], y: [0, 0, 1], z: [0, -1, 0] } }, [.40, .70, -1.62]);
  fig(g, C, P, { lights: [{ d: [-.42, .74, -.52], c: [1, .90, .74], k: .84, wrap: .14, rim: 1.1 }, { d: [.7, .3, .4], c: [.84, .60, .84], k: .22, wrap: .3, rim: 1 }, ...(sw > 0 ? [{ p: [0, .23, -1.22], c: [1, .72, .36], k: .8 * sw, wrap: .1, r: .16, rim: 1 }] : [])], amb: [.56, .40, .48, .12] }, { ss: 1.1 });
} };

// ---------------------------------------------------------------- 30 · the first shot of the film, again. This time the camera keeps going.
const s30a = { id: 30, t0: HIT.again, vig: .5, bloom: .6, draw(g, t, lt) {
  const T1 = HIT.again + .82, tw = kf(t, [[HIT.again - .02, HIT.light], [HIT.again + .16, HIT.engrave - .1], [T1, 5.52]], 'lin');
  if (t < T1) return ACT1[0].draw(g, tw);
  const e = eio(seg(t, T1, T1 + 1.02)), p0 = fromModel([0, 3, -128]), R = rcam({ pos: [0, lerp(p0[1], .80, e), lerp(p0[2], -1.70, e)], f: lerp(794, 760, e), oy: lerp(1080 - .36 * 794, 648, e), yaw: 0, pitch: 0 }), { C } = R;
  room(g, R, { moon: 1, win: false, floor: false }); table(g, R, { refl: cityRefl(g, R, { light: 1 }) }); city(g, R, { light: 1 }); const w = twos(t); fig(g, R.K, { ...STAND, at: [0, 0, -118], head: [0, -24, 0], chest: [0, -7, 0] }, LOOK.street, { ss: 2, floorShadow: .5 });
  const P = { ...LEANING, at: [0, 0, -1.98], hR: onEdge(.315, -1.30, -.22), hL: onEdge(-.315, -1.30, .22), gR: 'open', gL: 'open', eR: [1, .1, -.3], eL: [-1, .1, -.3] };
  if (e > .15) fig(g, C, P, rlook({ lamp: 1, moon: .8 }), { ss: 1.1, floorShadow: 0 });
} };
// …and behind the tower, where the moon had been: him
const FACE_TOWER = { ...LEANING, hR: onEdge(.30), hL: onEdge(-.30) };
const s30b = { id: 30.5, t0: HIT.face, vig: .5, bloom: .5, draw(g, t, lt) {
  const w = twos(t), R = rcam({ pos: [0, 1.655, lerp(1.64, 1.52, ss(lt / 1.8))], look: [0, 1.705, -.62], fov: 20.5, oy: 452 + jolt(t, 2) }), { C } = R; room(g, R, { moon: 0, floor: false });
  const s = sss(w, 107.15, 107.6), P = headAt({ ...LEANING, pel: [0, 26, 0], head: [0, lerp(-24, -18, s), lerp(0, 5, s)], hR: { p: [.30, -.62, .10], y: [0, -1, .1], z: [0, 0, 1] }, hL: { p: [-.30, -.62, .10], y: [0, -1, .1], z: [0, 0, 1] }, face: { smile: lerp(.05, .9, s), open: lerp(.40, .14, s), lidU: lerp(1.3, 1.0, s), brow: lerp(1, .5, s), gaze: [0, -.38], pupil: .22 } }, [0, 1.795, -.62]);
  fig(g, C, P, rlook({ lamp: 1.1, moon: .9 }), { ss: 1.1, legs: false }); city(g, R, { light: 1, bk: 0 });
} };

// ---------------------------------------------------------------- 31 · a speck that lifts its hat
const DOWN = { pos: [0, 60, -50], look: [0, 1.0, -118], fov: 5.8 };
const tinyLook = { ...LOOK.street, lights: [{ ...LOOK.street.lights[0], k: .95 }, { d: [-.5, .7, -.3], c: [1, .86, .70], k: .34, wrap: .3, rim: 1 }] };
const s31a = { id: 31, t0: 108.55, vig: .5, bloom: .45, draw(g, t, lt) {
  const w = twos(t), K0 = { ...DOWN, fov: lerp(6.6, 5.6, ss(lt / 1.6)) }, R = rcam({ ...K0, pos: fromModel(K0.pos), look: fromModel(K0.look), oy: 560 + jolt(t, 1.5) }), Ck = R.K;
  g.fillStyle = '#0A0607'; g.fillRect(0, 0, 1920, 1080); table(g, R, {}); { const c = Ck.P(0, 0, -112), u = Ck.f / c[2]; glow(g, c[0], c[1], 13 * u, '#C98A3A', .42, .62); }
  const up = back(seg(w, 109.45, HIT.hat2 + .08), 1.2), P = tipHat({ ...STAND, at: [0, 0, -118], head: [0, -30, 0], chest: [0, -8, 0] }, up, { reachK: sss(w, 109.05, 109.42), up: [.24, .34, .02], tilt: [4, -18] });
  fig(g, Ck, P, tinyLook, { ss: 1.4, floorShadow: .8, reflect: .22 }); miniature(g, 250, 800, 11, 240);
} };
// he touches his own; a bead of sweat has been gathering all this time
const chin = b => add(b.head, mv(b.Mh, [.004, -.118, .066]));
const s31b = { id: 31.5, t0: 110.15, vig: .55, bloom: .45, draw(g, t, lt) {
  const w = twos(t), R = rcam({ pos: [lerp(.27, .25, lt), 1.47, .30], look: [-.01, 1.575, -.62], fov: 24, oy: 540 + jolt(t, 2) }), { C } = R; room(g, R, { moon: 0, floor: false });
  const s = sss(w, 110.25, 110.6), P0 = headAt({ ...LEANING, pel: [0, 40, 0], head: [6, -32, 4], face: { smile: .75, open: .12, lidU: 1.0, brow: .55, gaze: [-.05, -.32], pupil: .22 } }, [0, 1.585, -.62]), b0 = rig({ ...P0, hat: true }), gp = add(b0.hat.p, mv(b0.hat.M, [-.088, -.004, .138])), h1 = hold(gp, [.62, .74, -.22], [.30, -.10, -.94], [.037, .100, .090]), h0 = b0.l, P = { ...P0, gL: 'pinch', eL: [-1, -.55, .2], hL: { s: 'w', p: mixV(add(h0.W, [0, .2, .1]), h1.p, s), y: nrm(mixV([.2, .9, .2], h1.y, s)), z: nrm(mixV([.2, .1, -1], h1.z, s)) } }, b = rig(P), L = rlook({ lamp: .95, moon: .9 }); L.lights = [L.lights[0], { p: [.02, 1.22, -.34], c: [1, .74, .40], k: .62, wrap: .30, r: .5, rim: 1 }, ...L.lights.slice(1)].slice(0, 3); fig(g, C, b, L, { ss: 1.05, legs: false });
  const c = chin(b), k = seg(t, 110.2, 110.92), f = Math.max(0, t - 110.95), dropAt = u => C.P(add(c, [.002, -.006 * k - 3.4 * u * u, .012])), p = dropAt(f), r = .0098 * ss(k) * C.f / p[2];
  if (f > 0) { const q = dropAt(Math.max(0, f - .085)); streak(g, u => [p[0], lerp(q[1], p[1], u)], 0, 1, r * .8, .55, '#FFF1C0'); }
  if (r > .5) { glow(g, p[0], p[1] + r * .8, r * 4.2, '#E9C46A', .30 * k); glassDrop(g, p[0], p[1] + r * .8, r, null, lerp(.05, .75, k * k) * (f > 0 ? .8 : 1)); sparkle(g, p[0] - r * .42, p[1] + r * .4, r * (.7 + 1.5 * seg(t, 110.62, 110.86) * (1 - seg(t, 110.86, 110.95))), .9 * k); }
} };
// ---------------------------------------------------------------- 32 · a small wet accident
const s32 = { id: 32, t0: 111.22, vig: .5, bloom: .45, draw(g, t, lt) {
  const w = twos(t), d = t - HIT.burst2, dw = w - HIT.burst2, j = d > 0 ? shake(d, 9, 9, 30) : [0, 0], K0 = { ...DOWN, pos: [1.0, 60, -50], look: [1.0, 1.0, -117.6], fov: 7.0 }, R = rcam({ ...K0, pos: fromModel(K0.pos), look: fromModel(K0.look), ox: 960 + j[0], oy: 560 + j[1] }), Ck = R.K, D = [2.7, 0, -116.6];
  g.fillStyle = '#0A0607'; g.fillRect(0, 0, 1920, 1080); table(g, R, {}); { const c = Ck.P(0, 0, -112), u = Ck.f / c[2]; glow(g, c[0], c[1], 13 * u, '#C98A3A', .42, .62); } if (d > 0) ripples(g, Ck, D, d, { n: 5, v: 9, a: 1.2 });
  const A = { ...STAND, at: [0, 0, -118], head: [0, -38, 0], chest: [0, -8, 0] }, B = { ...A, yaw: -20, at: [-.6, 0, -118.2], hip: [0, .72, -.2], pel: [0, -20, 0], head: [24, 10, 0], hR: { p: [.10, .10, .34], y: [-.7, .6, .2], z: [0, .2, 1] }, hL: { p: [-.42, .1, .2], y: [-.7, .7, .1], z: [0, .2, 1] }, gR: 'splay', gL: 'splay', flare: .6, skirt: [0, -30, 0], fR: [.14, .12, .30, -20, 10] }, E = { ...A, yaw: 14, at: [-1.35, 0, -118.5], hip: [0, .20, 0], pel: [0, -22, 0], chest: [0, 20, 0], head: [0, -34, 0], fR: [.20, 0, .84, -18, 18], fL: [-.18, 0, .70, -8, -16], kR: [.2, 1, .2], kL: [-.25, 1, .2], hR: { p: [.36, -.46, -.20], y: [.4, -.4, -.8], z: [0, -1, 0] }, hL: { p: [-.36, -.46, -.20], y: [-.4, -.4, -.8], z: [0, -1, 0] }, skirt: [0, -66, 0], flare: .4 };
  const P = poses(w, [[HIT.burst2 - .04, A], [HIT.burst2 + .10, B], [HIT.burst2 + .30, E]]); if (d < 0 || true) fig(g, Ck, P, tinyLook, { ss: 1.4, floorShadow: .8, reflect: .2 });
  if (d < 0) { const u = -d, y = 1 + 260 * u * u + 30 * u, p = Ck.P(D[0], y, D[2]), r = 1.05 * Ck.f / p[2]; if (p[1] > -400) glassDrop(g, p[0], p[1], r, null, .55); } else fountain(g, Ck, D, d * 1.25, { s: .72, n: 26 });
  miniature(g, 220, 800, 10, 240);
} };

// ---------------------------------------------------------------- 33 · he jumps; the table doesn't
const s33 = { id: 33, t0: 112.55, vig: .5, bloom: .5, draw(g, t, lt) {
  const w = twos(t), d = t - HIT.table, j = d > 0 ? shake(d, 26, 5, 32) : [0, 0], K0 = { pos: [2.2, 1.25, -96], look: [0, 44.5, -172], fov: 71 }, R = rcam({ ...K0, pos: fromModel(K0.pos), look: fromModel(K0.look), ox: 960 + j[0], oy: 540 + j[1] }), { C } = R, Ck = R.K;
  room(g, R, { moon: 0, floor: false });
  const A = { ...LEANING, at: [0, 0, -1.80], head: [0, -26, 0], hR: onEdge(.40), hL: onEdge(-.40), face: { smile: .3, open: .3, lidU: 1.3, brow: 1, gaze: [0, -.3] } }, B = { ...STAND, at: [0, 0, -2.25], hip: [0, .90, -.05], pel: [0, -12, 0], chest: [0, -12, 6], head: [0, 26, -6], hR: { p: [.42, .06, .28], y: [.3, .9, .2], z: [0, .1, 1] }, hL: { p: [-.42, -.04, .30], y: [-.4, .9, .2], z: [0, .1, 1] }, gR: 'splay', gL: 'splay', fR: [.14, 0, .20, 0, 12], fL: [-.14, .05, -.24, 24, -10], skirt: [0, -14, 0], flare: .5, face: { open: .75, lidU: 1.45, brow: 1.2, tilt: -.5, gaze: [0, -.35] } }, D = { ...LEANING, at: [0, 0, -1.76], hip: [0, .82, -.05], pel: [0, 50, 0], head: [0, -34, 0], hR: onEdge(.46, -1.24, -.1), hL: onEdge(-.46, -1.24, .1), gR: 'splay', gL: 'splay', flare: .5, skirt: [0, 26, 0], face: { open: .5, lidU: 1.4, brow: 1.1, tilt: -.6, gaze: [0, -.4] } };
  const P = poses(w, [[112.62, A], [112.86, B], [113.42, B], [HIT.table - .02, D], [HIT.table + .10, { ...D, hip: [0, .78, -.05] }], [HIT.table + .3, D]]), L = rlook({ lamp: 1.0, moon: 1.0 }); L.lights = [{ p: [.05, 1.16, -.46], c: [1, .84, .60], k: .86, wrap: .24, r: 1.05, rim: 1.1 }, { d: [.05, -1, .30], c: [1, .80, .54], k: .44, wrap: .32, rim: .9 }, L.lights[1]]; fig(g, C, P, L, { ss: 1.15 });      // lit from below by the one window he has just switched on
  table(g, R, { refl: null, k: 1 }); city(g, R, { light: 1, blk: {} });
  // the tiny man has already decided to run
  const u = (w - 112.9) * 1.0, r = run((w - 112.55) * 2.4); fig(g, Ck, { ...(u > 0 ? r : { ...STAND, head: [0, -20, 0] }), yaw: u > 0 ? 4 : 180, at: [-1.0, 0, -110 + Math.max(0, u) * 7.4] }, { lights: [{ d: [-.3, .7, .6], c: [1, .86, .62], k: .95, wrap: .15, rim: 1.4 }, { d: [.7, .3, -.4], c: [.9, .7, .8], k: .3, wrap: .3, rim: 1 }], amb: [.55, .42, .5, .13] }, { ss: 1.5, floorShadow: .6, reflect: .2 });
  if (d > 0) for (let i = 0; i < 60; i++) { const a = hash(i * 2.3) * TAU, q = d * (1 + 2 * hash(i)), p = Ck.P(Math.cos(a) * (8 + 34 * hash(i * 4)) , (2.5 + 9 * hash(i * 7)) * q * (1 - q * .5), -100 + Math.sin(a) * 30); if (p[2] < 1 || q > 2) continue; g.globalAlpha = .7 * clamp(1 - d / .7); g.fillStyle = '#CDB999'; g.beginPath(); g.arc(p[0], p[1], clamp(.10 * Ck.f / p[2], .8, 6), 0, TAU); g.fill(); } g.globalAlpha = 1;
} };
export const ACT3 = [s27, s28, s29, s30a, s30b, s31a, s31b, s32, s33];
