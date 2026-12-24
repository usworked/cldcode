// Street · Lobby · Lift
import { clamp, lerp, seg, ss, sss, eio, eo, ei, eo5, back, spring, hash, vnoise, twos, ignite, shake, kf, add, sub, mul, nrm, cam, TAU, RAD, mv } from './util.js';
import { HIT, at, pulse, SECTIONS } from './timeline.js';
import { K, gl, gold, grad, rgrad, air, path, addTo, fillP, glow, rgba, mixc, starPath, steppedArch, sparkle, vignette, bb } from './deco.js';
import { night, tower, blocks, street, mirror, sign, plane, archWindow, S, T, ROOM } from './world.js';
import { walk, run, mixPose, poses } from './move.js';
import { rig } from './rig.js';
import { fig, tipHat, LOOK } from './cast.js';

// The whole exterior. o: { light, moon, stars, hide, tower:{}, blocks, refl, signSwing, … }
export function exterior(g, C, o = {}) {
  const { light = 1, moon = 1, stars = 1, hide = null, tw = {}, bk = 1, refl = .30, st = 1, sg = 1, swing = 0, warm = 0, open = 1, sides = true, ceiling = true } = o;
  night(g, C, { k: stars, moon, hide, open, sides, ceiling, wall: o.wall ?? 1 }); if (bk) { g.save(); g.globalAlpha *= bk; blocks(g, C, { warm }); g.restore(); }
  if (st && C.pos[1] > 0) { const M = mirror(C); street(g, C, { k: st, warm, reflect: refl ? () => { g.save(); g.globalAlpha *= refl; night(g, M, { k: 0, moon, open, sides: false, ceiling: false, wall: 0, glowK: .6 }); if (bk) blocks(g, M, { k: .5 }); tower(g, M, { light, moon, lw: .8, ...tw }); g.restore(); } : null }); }
  tower(g, C, { light, moon, ...tw }); if (sg) sign(g, C, { swing, a: sg });
}
const Z = -118;                                        // where he stops

// ---------------------------------------------------------------- 1 · a light goes on
const s1 = { id: 1, t0: 0, vig: .5, bloom: .6, draw(g, t) {
  const L = ignite(t - HIT.light), k = eio(seg(t, 2.05, 5.35)), sh = t > HIT.light ? shake(t - HIT.light, 2.2, 14) : [0, 0];
  const C = cam({ pos: [0, lerp(92.6, 3, k), lerp(-58, -128, ss(seg(t, 2.05, 5.5)))], f: lerp(1240, 794, k), ox: 960 + sh[0], oy: lerp(560, 1080 - .36 * 794, k) + sh[1] });
  g.fillStyle = '#080505'; g.fillRect(0, 0, 1920, 1080); if (t < HIT.light) return;
  const lo = lerp(87, -2, Math.pow(seg(t, HIT.engrave, 4.75), 1.25)), hi = lerp(98, 119, eo(seg(t, HIT.engrave - .15, 3.0))), dr = t > HIT.engrave - .15;
  const sky = sss(t, 3.0, 4.5), zc = lerp(-20, -152, eo(seg(t, 4.55, 5.3)));
  if (dr) {
    const hide = (x, y, z) => clamp((t - 3.3 - (1 - (y + 72) / 1560) * .9) / .25);
    if (sky > 0) night(g, C, { k: sky, moon: sss(t, 3.0, 3.9), open: eo(seg(t, 3.0, 4.3)), hide, wall: sss(t, 3.4, 4.9), glowK: sky }); g.save(); g.globalAlpha = sss(t, 3.2, 4.4); blocks(g, C, { k: 1 }); g.restore();
    if (t > 4.5) { const y0 = C.P(0, 0, -20)[1], y1 = C.P(0, 0, Math.min(zc, -21))[1]; g.save(); g.beginPath(); g.rect(0, y0 - 2, 1920, Math.max(0, (zc < -126 ? 1100 : y1) - y0)); g.clip(); const M = mirror(C); street(g, C, { k: 1, reflect: () => { g.save(); g.globalAlpha = .30 * sss(t, 4.6, 5.3); night(g, M, { k: 0, sides: false, ceiling: false, wall: 0, glowK: .6 }); blocks(g, M, { k: .5 }); tower(g, M, { light: L, lw: .8 }); g.restore(); } }); g.restore(); }
    tower(g, C, { light: L, yCut: [lo, hi] });
    // the burin: a hot line where the engraving happens
    if (lo > -1 && t < 4.8) { const b = T.blocks.find(b => lo >= b.y0 && lo < b.y1) || T.blocks[0]; const a = C.P(-b.hw, lo, b.z0), c = C.P(b.hw, lo, b.z0); glow(g, 960, a[1], (c[0] - a[0]) * .75, '#FFC65A', .5, .10); for (const x of [-b.hw, -5.2, 5.2, b.hw, -b.hw * .62, b.hw * .62]) { const p = C.P(x, lo, b.z0); sparkle(g, p[0], p[1], 15 + 9 * hash(Math.floor(t * 24) + x), .9); } }
    if (t > 4.4) sign(g, C, { a: sss(t, 4.4, 4.7) });
  } else { // only the window exists
    const F = plane(C, [0, 86.6, -9], [1, 0, 0], [0, 1, 0]), c = F.P(0, 5); archWindow(g, F, steppedArch(ROOM.F.w, ROOM.F.h, 3), { light: L, pm: F.px(0, 0) }); glow(g, c[0], c[1], 620, '#FFB84E', .34 * L); }
  if (dr) { const c = C.P(0, 92, -9); glow(g, c[0], c[1], 24 * C.f / c[2], '#FFB84E', .26 * L); }
  if (t > 3.7) { const u = seg(t, 3.7, HIT.stop), w = twos(t), sp = (w - 3.7) * 1.42, z = Math.min(Z, Z - 2.1 + sp * .98 + 0), ph = sp / 1.36, stopK = sss(w, HIT.stop - .35, HIT.stop); const p = mixPose(walk(ph + .12), { hip: [0, .948, 0], fR: [.10, 0, .05, 0, 10], fL: [-.09, 0, -.10, 0, -8], head: [0, -8, 0] }, stopK); fig(g, C, { ...p, at: [0, 0, z] }, LOOK.street, { ss: 2.4, reflect: .22, floorShadow: .6 }); }
} };

// ---------------------------------------------------------------- 2 · he lifts his hat to it
const looking = { hip: [0, .948, 0], pel: [0, -3, 0], chest: [0, -7, 0], head: [0, -24, 0], fR: [.11, 0, .05, 0, 12], fL: [-.10, 0, -.08, 0, -10], collar: .5 };
const s2 = { id: 2, t0: 6.0, vig: .5, bloom: .55, draw(g, t, lt, p) {
  const C = cam({ pos: [0, .62, lerp(-122.9, -122.1, ss(p))], look: [0, 40, -20], fov: 56 }); const w = twos(t);
  exterior(g, C, { refl: .26 });
  const reach = sss(w, 6.12, 6.52), up = w < 8.6 ? back(seg(w, 6.52, HIT.hatUp + .12), 1.2) : 1 - ss(seg(w, 8.6, HIT.hatOn)), dn = sss(w, HIT.hatOn, HIT.hatOn + .3);
  const lean = Math.sin((w - 6.9) * 1.3) * .5, q = { ...looking, at: [0, 0, Z], head: [lerp(0, -5, sss(w, 7.5, 7.9)) + lerp(0, 8, sss(w, 8.1, 8.5)), -24 + 6 * up * .4, lean], chest: [0, -7 + 2 * up, 0] };
  const pose = dn > 0 ? q : tipHat(q, up, { reachK: reach, up: [.20, .40, .02], tilt: [4, -18] });
  fig(g, C, pose, { ...LOOK.street, lights: [{ ...LOOK.street.lights[0], k: 1.05 }, { ...LOOK.street.lights[1], k: .42 }] }, { ss: 1.4, reflect: .2, floorShadow: .55 });
} };

// ---------------------------------------------------------------- 3 · something falls out of a dry sky
export function dropShape(x, y, r, stretch = 1.0) { const p = new Path2D(); p.moveTo(x, y - r * (1.55 + stretch * .9)); p.bezierCurveTo(x + r * .16, y - r * 1.25, x + r, y - r * .62, x + r, y); p.arc(x, y, r, 0, Math.PI); p.bezierCurveTo(x - r, y - r * .62, x - r * .16, y - r * 1.25, x, y - r * (1.55 + stretch * .9)); p.closePath(); return p; }
export function glassDrop(g, x, y, r, inner, stretch = .3) {
  const P = dropShape(x, y, r, stretch); g.save(); g.clip(P); g.fillStyle = '#12090F'; g.fillRect(x - r * 1.2, y - r * 3, r * 2.4, r * 4.4); inner && inner();
  g.lineJoin = 'round'; for (const [w, c, a] of [[.62, '#12060E', .16], [.46, '#12060E', .20], [.32, '#12060E', .26], [.13, '#E9A85A', .10], [.075, '#E9C46A', .22], [.035, '#FFF1C0', .65]]) { g.strokeStyle = rgba(c, a); g.lineWidth = r * w; g.stroke(P); } g.restore();
  g.save(); g.globalCompositeOperation = 'lighter'; const hl = (ox, oy, rx, ry, rot, a) => { g.save(); g.translate(x + ox * r, y + oy * r); g.rotate(rot); g.scale(rx * r, ry * r); g.fillStyle = rgrad(g, 0, 0, 0, 1, [[0, '#FFFBEA', a], [.5, '#FFF1C0', a * .55], [1, '#FFF1C0', 0]]); g.fillRect(-1, -1, 2, 2); g.restore(); }; hl(-.46, -.40, .15, .34, .62, .95); hl(.44, .55, .34, .12, -.72, .55); hl(-.30, .02, .06, .08, 0, .5); g.restore();
  gl(g, P, clamp(r * .016, 1, 6), { box: [x - r, y - r * 2, x + r, y + r], sheen: .3 });
}
const s3 = { id: 3, t0: 9.45, vig: .5, bloom: .5, draw(g, t) {
  const u = seg(t, 9.45, HIT.burst), y = lerp(104, 4, Math.pow(u, 1.55)), v = 170 * Math.pow(u, .55) + 26;            // falling with it
  const C = cam({ pos: [0, y, -62], f: 1080 }), blur = 5;
  for (let i = 0; i < blur; i++) { g.save(); g.globalAlpha = 1 / (i + 1); const Cb = cam({ pos: [0, y + (i / blur - .5) * v / 24 * 1.1, -62], f: 1080 }); exterior(g, Cb, { refl: y < 40 ? .3 : 0, stars: 1 }); g.restore(); }
  // speed lines
  g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 26; i++) { const x = 960 + (hash(i * 3.3) - .5) * 1900, L = 260 + 700 * hash(i + 7) * u + 100, yy = ((hash(i * 9.1) * 1500 - t * (2600 + 1400 * hash(i))) % 1500 + 1500) % 1500 - 200; g.fillStyle = grad(g, 0, yy, 0, yy + L, [[0, '#E9C46A', 0], [.5, '#E9C46A', .22 * u], [1, '#E9C46A', 0]]); g.fillRect(x, yy, 1.6 + 2 * hash(i * 5), L); } g.restore();
  const R = lerp(300, 330, u), cy = 560 + lerp(-120, 20, eo(u)), wob = 1 + .025 * Math.sin(t * 31);
  g.save(); g.translate(960, cy); g.scale(1 / wob, wob); g.translate(-960, -cy);
  glassDrop(g, 960, cy, R, () => { g.save(); g.translate(960, cy); g.scale(-1, -1); g.translate(-960, -cy); const Ci = cam({ pos: [0, 58, -190], f: 590, ox: 960, oy: cy + 0 }); g.beginPath(); g.rect(560, cy - 700, 800, 1400); g.clip(); night(g, Ci, { k: 1, sides: false }); blocks(g, Ci); street(g, Ci, {}); tower(g, Ci, {}); g.restore(); }, .15 + .25 * u); g.restore();
  for (let i = 0; i < 5; i++) { const r = 26 - i * 4, yy = cy - R * (2.0 + .15 * u) - 40 - i * i * 11 - i * 38; if (yy > -40) glassDrop(g, 960 + Math.sin(i * 2.1 + t * 9) * 6, yy, r, null, .5); }
} };

// Water as ornament: ballistic arcs in tiers around the point of impact.
export function fountain(g, C, c, tau, { s = 1, tiers = 3, n = 22, front = null, v0 = 1, a = 1 } = {}) {
  if (tau < 0) return; const G = 9.8, arcs = [];
  for (let k = 0; k < tiers; k++) { const N = n - k * 5, vr = [4.6, 2.9, 1.3][k] * v0, vy = [4.9, 7.2, 8.8][k] * v0; for (let i = 0; i < N; i++) { const th = (i + (k % 2) * .5) / N * TAU, cx = Math.cos(th), cz = Math.sin(th), P = q => add(c, [cx * (vr * q + .35) * s, Math.max(0, vy * q - G * q * q / 2) * s, cz * (vr * q + .35) * s]); arcs.push([cz, k, P, vy, i]); } }
  arcs.sort((p, q) => q[0] - p[0]);
  for (const [cz, k, P, vy, i] of arcs) {
    if (front !== null && (cz < 0) !== front) continue; const T1 = 2 * vy / G, h = Math.min(tau, T1), tl = Math.max(0, tau - .34 - .12 * k); if (tl >= T1) continue; const pts = []; for (let j = 0; j <= 14; j++) { const p = C.P(P(lerp(tl, h, j / 14))); if (p[2] > .1) pts.push(p); } if (pts.length < 3) continue;
    const fade = a * clamp(1 - (tau - T1 * .55) / (T1 * .75)), z = pts[pts.length - 1][2], w = clamp(.036 * s * C.f / z, .8, 16), A = pts[0], B = pts[pts.length - 1];
    g.save(); g.globalAlpha *= fade; g.lineCap = 'round'; const pp = path(pts); g.strokeStyle = grad(g, A[0], A[1], B[0], B[1] + .01, [[0, '#8A6A78', .10], [.55, '#D9C7B4', .45], [1, '#FFF8E4', .95]]); g.lineWidth = w; g.stroke(pp); g.strokeStyle = grad(g, A[0], A[1], B[0], B[1] + .01, [[0, '#E9C46A', 0], [1, '#FFFFFF', .9]]); g.lineWidth = w * .3; g.stroke(pp);
    if (h < T1 * .995) { g.fillStyle = rgrad(g, B[0] - w * .3, B[1] - w * .3, 0, w * 1.5, [[0, '#FFFFFF'], [.5, '#EBDCC4'], [1, '#6B4A55']]); g.beginPath(); g.arc(B[0], B[1], w * 1.15, 0, TAU); g.fill(); } g.restore();
  }
}
export function ripples(g, C, c, tau, { s = 1, n = 4, v = 5.5, a = 1 } = {}) { for (let i = 0; i < n; i++) { const r = (tau - i * .13) * v * s; if (r <= 0) continue; const p = []; for (let j = 0; j <= 48; j++) { const q = j / 48 * TAU; p.push([c[0] + Math.cos(q) * r, c[1] + .005 * s, c[2] + Math.sin(q) * r]); } const q = C.poly(p); if (q.length > 3) gl(g, q, clamp(5 - i, 1, 5), { close: true, a: a * clamp(1 - tau / 1.5) * (1 - i * .18), col: i % 2 ? '#CDB999' : '#F3E9D2' }); } }

const hitAt = [1.75, 0, -117.1];
const fallPose = w => poses(w, [
  [HIT.burst - .05, { ...looking, head: [0, -16, 0] }],
  [HIT.burst + .10, { ...looking, hip: [-.05, .93, -.05], pel: [-8, -4, -4], chest: [-10, 6, -8], head: [22, -4, -8], face: { open: .7, lidU: 1.5, brow: 1.2, tilt: -.5, gaze: [.5, .1] }, hR: { p: [.30, -.06, .30], y: [.2, .9, .3], z: [.4, 0, 1] }, hL: { p: [-.34, -.20, .22], y: [-.5, .8, .1], z: [-.2, 0, 1] }, gR: 'splay', gL: 'splay', flare: .2 }],
  [HIT.burst + .42, { hip: [-.12, .62, -.42], pel: [-12, -28, -6], chest: [-10, 16, -6], head: [20, 10, -6], fR: [.16, .16, .20, -26, 10], fL: [-.20, .02, .10, -12, -14], face: { open: .9, lidU: 1.5, brow: 1.2, tilt: -.6, gaze: [.4, 0] }, hR: { p: [.40, .06, .24], y: [.5, .8, .2], z: [.2, 0, 1] }, hL: { p: [-.42, -.34, -.16], y: [-.4, -.5, -.7], z: [0, -1, 0] }, gR: 'splay', gL: 'splay', skirt: [0, -30, 0], flare: .5 }, ei],
  [HIT.sit, { hip: [-.14, .22, -.72], pel: [-10, -24, 0], chest: [-6, 18, 0], head: [14, -8, -4], fR: [.17, 0, .10, -22, 16], fL: [-.20, 0, -.06, -10, -14], kR: [.2, 1, .3], kL: [-.2, 1, .3], face: { open: .5, lidU: .4, brow: .4, tilt: -.6 }, hR: { p: [.34, -.44, -.26], y: [.3, -.5, -.8], z: [0, -1, 0] }, hL: { p: [-.36, -.44, -.28], y: [-.3, -.5, -.8], z: [0, -1, 0] }, gR: 'open', gL: 'open', skirt: [0, -66, 0], flare: .35 }, ei],
  [HIT.sit + .16, { hip: [-.14, .20, -.76], pel: [-10, -28, 0], chest: [-6, 14, 0], head: [10, -2, -4], fR: [.17, .05, .10, -26, 16], fL: [-.20, .03, -.06, -16, -14], kR: [.2, 1, .3], kL: [-.2, 1, .3], face: { open: .3, lidU: 0, brow: .2, tilt: -.6 }, hR: { p: [.34, -.46, -.26], y: [.3, -.5, -.8], z: [0, -1, 0] }, hL: { p: [-.36, -.46, -.28], y: [-.3, -.5, -.8], z: [0, -1, 0] }, gR: 'open', gL: 'open', skirt: [0, -70, 0], flare: .35 }, eo]]);
const s3b = { id: 3.5, t0: HIT.burst, vig: .55, bloom: .5, draw(g, t, lt) {
  const slow = lt < .35 ? lt : .35 + (lt - .35) * .62, sh = shake(lt, 16, 6, 30), C = cam({ pos: [lerp(.55, .30, ss(lt / 2.4)), .80, lerp(-112.9, -113.4, ss(lt / 2.4))], look: [.62, 1.12, -118], fov: 41, ox: 960 + sh[0], oy: 540 + sh[1] });
  streetBack(g, C); ripples(g, C, hitAt, slow, {}); fountain(g, C, hitAt, slow, { front: false });
  const pose = fallPose(twos(t)); fig(g, C, { ...pose, at: [-.35, 0, Z] }, { lights: [{ d: [-.45, .60, .66], c: [1, .93, .80], k: .86, wrap: .12, rim: 1 }, { p: [1.75, .9, -117.1], c: [1, .90, .72], k: .26 * Math.exp(-lt * 2.4), wrap: .25, r: 1.6, rim: 1.1 }, { d: [.7, .3, -.6], c: [.7, .5, .8], k: .25, wrap: .2, rim: 1.6 }], amb: [.5, .38, .5, .12] }, { ss: 1.5, reflect: .25, floorShadow: .75 });
  fountain(g, C, hitAt, slow, { front: true }); const p = C.P(hitAt); glow(g, p[0], p[1] - 60, 700, '#FFE9C0', .55 * Math.exp(-lt * 7));
  // fine spray in front of the lens
  for (let i = 0; i < 40; i++) { const a = hash(i * 1.7) * TAU, r = (240 + 900 * hash(i * 2.9)) * eo(lt / 1.3), x = p[0] + Math.cos(a) * r, y = p[1] - 160 + Math.sin(a) * r * .62 + 620 * lt * lt * .4, q = 2 + 5 * hash(i * 5.3); g.globalAlpha = clamp(1 - lt / 1.7) * .8; g.fillStyle = '#F3E9D2'; g.beginPath(); g.ellipse(x, y, q * .7, q, 0, 0, TAU); g.fill(); } g.globalAlpha = 1;
} };
// Looking back down the street: the table's edge, blocks, a wall of dark.
export function streetBack(g, C, { stars = 1, hide = null, refl = .25, warm = 0 } = {}) {
  night(g, C, { moon: 0, k: stars * .9, hide, front: true, floorFade: 2.2 });
  // rows of stars on the wall behind him too
  const st = .95, p = [new Path2D(), new Path2D()]; for (let i = 0; i < 17; i++) for (let j = 1; j < 13; j++) for (let h = 0; h < 2; h++) { const x = (i - 8 + h * .5) * st * S, y = (.7 + (j + h * .5) * st) * S - 72, z = ROOM.z0 * S; if (y > 1480) continue; const v = C.P(x, y, z); if (v[2] < 1) continue; const r = (h ? .055 : .15) * S * C.f / v[2]; let q = 1; if (hide) q = hide(x, y, z); if (q > .1 && y > 150) starPath(p[h], v[0], v[1], r, .12); } g.fillStyle = '#E0B45C'; g.globalAlpha = .8 * stars; g.fill(p[0]); g.globalAlpha = .4 * stars; g.fill(p[1]); g.globalAlpha = 1;
  blocks(g, C, { warm }); const M = mirror(C); street(g, C, { warm, reflect: () => { g.save(); g.globalAlpha = refl; blocks(g, M, {}); g.restore(); } });
}

// ---------------------------------------------------------------- 4 · drenched; he looks at his hand, then up
const s4 = { id: 4, t0: 12.75, vig: .6, bloom: .45, draw(g, t) {
  const w = twos(t), push = eio(seg(t, HIT.eyes - .2, 14.9)), look = sss(w, HIT.eyes - .22, HIT.eyes), b0 = { hip: [0, .20, 0], pel: [0, -22, 0], chest: [0, 26, 0], fR: [.20, 0, .84, -18, 18], fL: [-.18, 0, .70, -8, -16], kR: [.2, 1, .2], kL: [-.25, 1, .2], skirt: [0, -66, 0], flare: .35, collar: .5 };
  const seeing = { ...b0, head: [-16, 26, 6], face: { gaze: [-.30, -.34], lidU: .72, brow: .3, tilt: -.6, open: .22 }, hL: { p: [-.05, -.14, .40], y: [.22, .92, .10], z: [-.18, .12, -1] }, eL: [-1, -.7, .1], gL: 'cup', hR: { p: [.36, -.46, -.20], y: [.4, -.4, -.8], z: [0, -1, 0] }, gR: 'open' };
  const up = { ...b0, chest: [0, 14, 0], head: [0, -26, 0], face: { gaze: [0, .20], lidU: 1.55, lidL: 1.1, brow: 1.3, tilt: -.5, open: .55, pupil: .13 }, hL: { p: [-.10, -.24, .38], y: [.10, .90, .30], z: [-.10, .30, -1] }, eL: [-1, -.7, .1], gL: 'open', hR: seeing.hR, gR: 'open' };
  const pose = { ...mixPose(seeing, up, look), at: [0, 0, 0], yaw: 180 }, b = rig(pose), h = b.head, sh = pulse(t) * 1.6;
  const p0 = [.20, 1.62, -1.72], p1 = add(h, [.02, .38, -.62]), C = cam({ pos: [lerp(p0[0], p1[0], push), lerp(p0[1], p1[1], push), lerp(p0[2], p1[2], push)], look: [lerp(h[0] - .04, h[0], push), lerp(.52, h[1] + .015, push), lerp(h[2] + .05, h[2], push)], fov: lerp(37, 30, push), oy: 540 + sh });
  // wet lacquer pavement
  const q = C.poly([[-9, 0, -9], [9, 0, -9], [9, 0, 9], [-9, 0, 9]]); g.fillStyle = rgrad(g, 960, 420, 60, 1300, [[0, '#2A1A22'], [.5, '#150D11'], [1, '#080506']]); g.fill(path(q, true));
  for (const sg of [-1, 1]) for (const [x, ww] of [[1.5, 5], [1.72, 2]]) { const l = C.line([sg * x, 0, -9], [sg * x, 0, 9]); if (l) gl(g, l, ww * lerp(1, 1.5, push)); } for (let i = -3; i < 4; i++) { const a = C.line([-1.5, 0, i * 2.4 + .4], [0, 0, i * 2.4 + 1.9]), c = C.line([0, 0, i * 2.4 + 1.9], [1.5, 0, i * 2.4 + .4]); if (a) gl(g, a, 2.4, { dim: .2 }); if (c) gl(g, c, 2.4, { dim: .2 }); }
  ripples(g, C, [-1.3, 0, .5], (t - 11.4) * .5 + .2, { n: 5, v: 2.2, a: 1.5 }); for (let i = 0; i < 26; i++) { const x = (hash(i * 3.1) - .5) * 5, z = (hash(i * 7.7) - .5) * 4, p = C.P(x, 0, z); if (p[2] < .15) continue; const r = (.02 + .07 * hash(i * 1.3)) * C.f / p[2]; g.fillStyle = '#070405'; g.beginPath(); g.ellipse(p[0], p[1], r, r * .62, 0, 0, TAU); g.fill(); g.lineCap = 'round'; g.lineWidth = clamp(r * .06, 1, 4); g.strokeStyle = rgba('#F3E9D2', .8); g.beginPath(); g.ellipse(p[0], p[1], r * .9, r * .54, 0, Math.PI * 1.02, Math.PI * 1.52); g.stroke(); g.strokeStyle = rgba('#B9862F', .7); g.beginPath(); g.ellipse(p[0], p[1], r * .93, r * .57, 0, Math.PI * .05, Math.PI * .62); g.stroke(); }
  fig(g, C, b, { lights: [{ d: [-.78, .56, -.52], c: [1, .93, .80], k: .98, wrap: .10, rim: .9, spec: 1.3 }, { d: [.8, .10, -.25], c: [.80, .56, .86], k: .20, wrap: .45, rim: .6, spec: .5 }, { d: [.65, .35, .6], c: [1, .80, .50], k: .30, wrap: .05, rim: 2.2, spec: 1 }], amb: [.5, .38, .5, .12] }, { ss: lerp(1.3, 1.1, push), floorShadow: .8, reflect: push < .6 ? .14 : 0 });
  // drips gather on the brim and let go
  for (let i = 0; i < 5; i++) { const c = (t * .62 + hash(i * 3.7)) % 1, a = [-.95, -.42, .16, .66, 1.15][i], hp = add(b.hat.p, mv(b.hat.M, [Math.sin(a) * .146, -.018 - .022 * Math.cos(a), Math.cos(a) * .168])), f = Math.max(0, c - .45), p = C.P(hp[0], hp[1] - .006 - 4.9 * f * f * 1.1, hp[2]); if (hp[1] - 5.4 * f * f < 0) continue; glassDrop(g, p[0], p[1], .0036 * ss(c / .4) * C.f / p[2], null, .3 + f * 2); }
} };

// ---------------------------------------------------------------- 5 · the stars go out, row by row
const s5 = { id: 5, t0: 15.0 - .12, vig: .55, bloom: .55, draw(g, t) {
  const j = shake(t - HIT.jolt, 34, 5, 34), C = cam({ pos: [0, .8, -100], look: [0, 100, -99.4], up: [0, 0, 1], fov: 66, ox: 960 + j[0], oy: 560 + j[1] });
  // the edge of something round moves up the sky, one rank of stars per beat
  const steps = [HIT.star1, HIT.star2, HIT.star3, HIT.star4], rows = [900, 690, 480, 255, -60]; let y = 1180; steps.forEach((s, i) => { y = lerp(y, rows[i + 1] + 140, eio(seg(t, s - .30, s + .10))); });
  const cy = y + 1500, R = 1500;
  exterior(g, C, { st: 0, sg: 0, moon: 0, hide: (X, Y, Z2) => { const p = C.P(X, Y, Z2); return Math.hypot(p[0] - 960, p[1] - cy) < R + 8 ? 0 : 1; } });
  g.save(); g.fillStyle = '#060404'; g.beginPath(); g.arc(960, cy, R, 0, TAU); g.fill(); g.fillStyle = rgrad(g, 960, cy, R - 260, R, [[0, '#0A0607', 0], [.8, '#1B0F14', .8], [1, '#33201A', 1]]); g.fill(); g.restore();
  for (const [r, w] of [[0, 9], [-26, 2.6]]) { const p = new Path2D(); p.arc(960, cy, R + r, Math.PI * 1.02, Math.PI * 1.98); gl(g, p, w, { box: [200, cy - R, 1720, cy - R + 500], sheen: .5 + .2 * Math.sin(t), glow: r ? 0 : .5 }); }
  // dust shaken loose by the jolt
  if (t > HIT.jolt) { const d = t - HIT.jolt; for (let i = 0; i < 70; i++) { const a = hash(i * 2.3) * TAU, r = 120 + 900 * hash(i * 4.1), q = (1 + d * 2.2) * (.4 + hash(i)); g.globalAlpha = .6 * clamp(1 - d / .8); g.fillStyle = '#CDB999'; g.beginPath(); g.arc(960 + Math.cos(a) * r * (.35 + d * .9), 560 + Math.sin(a) * r * (.35 + d * .9), 2.2 * q, 0, TAU); g.fill(); } g.globalAlpha = 1; }
} };

// ---------------------------------------------------------------- 6 · he runs; the portal slams behind him
const s6a = { id: 6, t0: 18.0, vig: .55, bloom: .5, draw(g, t, lt) {
  const w = twos(t), z = -40 + (w - 18) * 7.6, zc = -44.4 + lt * 7.5, j = [Math.sin(t * 24) * 3, Math.abs(Math.sin(t * 16.2)) * 7], C = cam({ pos: [.35 * Math.sin(lt * 2.1), .62, zc], look: [0, 3.55, -20], fov: 57, roll: 2.2 * Math.sin(t * 8.1), ox: 960 + j[0], oy: 540 + j[1] });
  exterior(g, C, { refl: .30, swing: .55 * Math.sin((t - HIT.jolt) * 5.2) * Math.exp(-(t - HIT.jolt) * .3), tw: { portalOpen: .8 }, moon: .8 });
  const back = sss(w, 18.35, 18.55) * (1 - sss(w, 18.95, 19.15)), r = run((w - 18) * 2.15 + .1);
  fig(g, C, { ...r, chest: add(r.chest, [-22 * back, 0, 0]), head: add(r.head, [-62 * back, -14 * back, 0]), face: { open: .5, lidU: 1.4, brow: 1, tilt: -.5, gaze: [-.4 * back, .2 * back] }, at: [0, 0, z] }, { lights: [{ d: [-.62, .62, -.42], c: [1, .92, .78], k: .80, wrap: .10, rim: 1 }, { d: [.6, .5, .7], c: [1, .78, .45], k: .55, wrap: .05, rim: 2 }], amb: [.5, .38, .5, .10] }, { ss: 1.5, reflect: .26, floorShadow: .6 });
} };
const s6b = { id: 6.5, t0: 19.42, vig: .6, bloom: .5, draw(g, t, lt) {
  // from inside, looking out: the last star goes, he dives past us, the leaves meet
  const w = twos(t), u = w - 19.42, z = Math.min(-17.1, -30.6 + u * 7.7), j = shake(t - HIT.slam + .02, 10, 9), C = cam({ pos: [0, .95, -14.6], look: [0, 1.95, -40], fov: 52, ox: 960 + j[0], oy: 540 + j[1] });
  const cyd = lerp(560, 60, eio(seg(t, 19.5, 20.6)));
  streetBack(g, C, { hide: (X, Y) => { const p = C.P(X, Y, -1020); return p[1] > cyd + Math.pow((p[0] - 960) / 620, 2) * 90 ? 0 : 1; } });
  const run1 = { ...run(u * 2.2 + .3, { lean: 18 }), face: { open: .5, lidU: 1.35, brow: .9, tilt: -.45 } }, dive = { hip: [0, .62, .1], pel: [0, 48, 8], chest: [10, 18, 0], head: [0, -52, 0], fR: [.1, .34, -.52, 62, 0], fL: [-.1, .10, -.78, 44, 0], hR: { p: [.20, .10, .52], y: [0, .2, 1], z: [0, -1, 0] }, hL: { p: [-.20, .02, .50], y: [0, .2, 1], z: [0, -1, 0] }, gR: 'open', gL: 'open', skirt: [0, 52, 0], flare: .5, face: { open: .7, lidU: 1.3, brow: .8, tilt: -.3 } }, slide = { ...dive, hip: [0, .17, .1], pel: [0, 84, 4], chest: [4, -6, 0], head: [6, -34, 0], fR: [.12, .06, -.90, 70, 0], fL: [-.12, .05, -.98, 66, 0], hR: { p: [.24, .42, .10], y: [0, 1, 0], z: [0, 0, 1] }, hL: { p: [-.24, .36, .10], y: [0, 1, 0], z: [0, 0, 1] }, skirt: [0, 84, 0] };
  const pose = { ...poses(w, [[20.42, run1], [20.62, dive], [20.80, dive], [20.96, slide]]), at: [.10, 0, z] }, inside = z > -19.6, D = () => leaves(g, C, -19.6, ei(seg(t, 20.45, HIT.slam)), 0);
  if (inside) D(); fig(g, C, pose, { lights: [{ d: [-.62, .55, .52], c: [1, .90, .72], k: .82, wrap: .10, rim: 1 }, { d: [.5, .6, -.7], c: [.95, .80, .62], k: .5, wrap: .05, rim: 2 }], amb: [.5, .38, .5, .11] }, { ss: 1.4, reflect: .2, floorShadow: .6 }); if (!inside) D();
} };
// Two bronze door leaves seen from inside, closing on the axis (k: 0 open, 1 shut)
export function leaves(g, C, z, k, glowK = 0) {
  const F = plane(C, [0, 0, z], [1, 0, 0], [0, 1, 0]), hw = 2.6, H = 6.4;
  // the wall around them
  const out = F.poly([[-16, -.02], [16, -.02], [16, 15], [-16, 15]]), hole = F.poly([[-hw, 0], [hw, 0], [hw, H], [-hw, H]]); const p = path(out, true); p.addPath(path(hole.slice().reverse(), true)); g.fillStyle = grad(g, 0, 0, 0, 1080, [[0, '#120B0D'], [1, '#080506']]); g.fill(p, 'evenodd');
  for (const [m, w] of [[.18, 7], [.42, 3], [.62, 5]]) { const q = F.poly([[-hw - m, 0], [-hw - m, H + m], [hw + m, H + m], [hw + m, 0]]); gl(g, q, w, { sheen: .3 }); }
  for (const sg of [-1, 1]) { // each leaf is hinged at the jamb
    const a = (1 - k) * 84 * RAD, tip = [sg * (hw - Math.cos(a) * hw), z + Math.sin(a) * hw], jam = [sg * hw, z], at2 = (u, v) => [lerp(jam[0], tip[0], u), v, lerp(jam[1], tip[1], u)], q = C.poly([at2(0, 0), at2(1, 0), at2(1, H), at2(0, H)]); if (q.length < 3) continue; const b = bb(q);
    g.fillStyle = grad(g, sg < 0 ? b[0] : b[2], 0, sg < 0 ? b[2] : b[0], 0, [[0, '#1B110B'], [.5, '#3E2812'], [.92, '#7A5222'], [1, '#B9862F']]); g.fill(path(q, true)); gl(g, q, 4, { close: true, sheen: .4 });
    for (const r of [.55, 1.05, 1.55, 2.05]) { const pts = []; for (let i = 0; i <= 16; i++) { const th = i / 16 * Math.PI / 2; pts.push(at2(1 - Math.cos(th) * r / hw, 3.1 + Math.sin(th) * r)); } const l = pts.map(v => C.P(v)); gl(g, l, 3, { sheen: .5 }); const pt2 = []; for (let i = 0; i <= 16; i++) { const th = i / 16 * Math.PI / 2; pt2.push(at2(1 - Math.cos(th) * r / hw, 3.1 - Math.sin(th) * r)); } gl(g, pt2.map(v => C.P(v)), 3, { sheen: .5 }); }
    for (const v of [.35, 5.9]) { const l = C.line(at2(0, v), at2(1, v)); if (l) gl(g, l, 4); }
  }
}
export const ACT1 = [s1, s2, s3, s3b, s4, s5, s6a, s6b];
