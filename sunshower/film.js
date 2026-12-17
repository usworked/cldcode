// SUNSHOWER: a weather-house love story, cut to the user's track.
// Every shot has a focal subject (world centre + radius); the camera puts it at screen point p with
// apparent radius s (fraction of half-height). A shot ends on (p1,s1); the next starts on the same (p0,s0):
// the eye never moves across a cut.
import { PAL, VIEW, setClock, shape, plane, ink, ellipse, spline, xform, move, rrect, rect, TAU, clamp, lerp, seg, ss, eo, eio, back,
  twos, hash, rng, starPts, star, sparkle, rays, kidney, boomerang, paperFinish, path } from './engine/toon.js';
import { C, drawPerson, drawHand, canopy, canopyWorld, headWorld, handWorld } from './engine/chars.js';

const W = 1920, H = 1080;
const P = 60 / 122.02, B0 = 0.017;
const beatOf = t => (t - B0) / P;
let SH = [], AUD = null, DURV = 182.417;

// ---------------------------------------------------------------- palette per world
const RAIN = { sky: '#5B789E', skyD: '#3F5A7E', floor: '#3B4766', band: '#2A3350', drop: '#B5C8DE', ground: '#7F9CC0' };
const SUN = { sky: '#E8B43A', skyL: '#F3D37F', floor: '#C08A1E', band: '#A8704A', ray: '#F7E2A4', ground: '#F3D37F' };
const DUSK = { sky: '#6E4A6B', floor: '#3F2A45', drop: '#B5C8DE' };
const WOOD = '#A8704A', WOODD = '#7B4B2E', WOODL = '#C9955D', CREAM = '#F4EAD5';
const mix = (a, b, k) => { const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16); const r = (x, s) => (x >> s) & 255;
  const c = s => Math.round(lerp(r(pa, s), r(pb, s), k)); return '#' + ((1 << 24) | (c(16) << 16) | (c(8) << 8) | c(0)).toString(16).slice(1); };

// ---------------------------------------------------------------- story map
// [t0, t1, list of shot kinds cycled in order]
const STORY = [
  [0, 11.5, ['facade:her', 'her:beckon', 'him:door', 'facade:step']],
  [11.5, 12.2, ['dial:slam']],
  [12.2, 23.6, ['him:rain', 'umb', 'facade:herdoor', 'him:walk', 'eye:him:long', 'him:rain', 'dial']],
  [23.6, 24.1, ['sun:burst']],
  [24.1, 50, ['her:dance', 'para', 'cups', 'her:beckon', 'heart', 'facade:hisdoor', 'eye:him:long', 'her:dance', 'hand', 'dial', 'her:dance', 'heart', 'eye:her:long', 'para', 'facade:hisdoor', 'cups']],
  [50, 73.7, ['flip']],
  [73.7, 76.6, ['wall']],
  [76.6, 84.5, ['split', 'her:dance', 'him:rain', 'split', 'sun', 'umb', 'para', 'split', 'him:rain', 'her:dance']],
  [84.5, 92.4, ['facade:roof', 'cord', 'eye:him:wow', 'cord', 'facade:roof']],
  [92.4, 108.2, ['turn', 'him:run', 'her:run', 'turn', 'dial', 'turn', 'him:run', 'turn', 'her:run']],
  [108.2, 116, ['wall:sit', 'umb:drop', 'para:drop', 'wall:sit']],
  [116, 123.9, ['him:swap', 'her:swap', 'split', 'dial', 'him:swap', 'her:swap']],
  [123.9, 139.7, ['heart:pile', 'facade:dusk', 'eye:her:sad', 'facade:shadow', 'him:sad', 'cups:cold', 'facade:shadow', 'eye:him:sad', 'dial', 'heart:pile']],
  [139.7, 143.5, ['drop']],
  [143.5, 155.4, ['facade:both', 'eye:him:wow', 'eye:her:wow', 'together', 'sun:shower', 'facade:both', 'together', 'eye:her:happy', 'eye:him:happy', 'together']],
  [155.4, 167.2, ['together', 'turn:both', 'together', 'sun:shower', 'together', 'turn:both']],
  [167.2, 169.1, ['float']],
  [169.1, 173.1, ['touch']],
  [173.1, 179, ['reveal']],
  [179, 999, ['final']],
];
// weather target per shot: -1 rain (he is out), +1 sun (she is out), 0 sunshower
function weatherFor(t, i, kind) {
  if (t < 11.4) return 1;
  if (t < 23.6) return -1;
  if (t < 50) return 1;
  if (t < 73.7) return (t > 64.6 && t < 72.7) ? -1 : (t >= 72.7 ? 1 : (i % 2 ? 1 : -1));
  if (t < 76.6) return 0.0001;
  if (t < 84.5) return kind.startsWith('her') || kind === 'para' || kind === 'sun' ? 1 : kind === 'split' ? (i % 2 ? 1 : -1) : -1;
  if (t < 92.4) return -1;
  if (t < 108.2) return kind.startsWith('her') ? 1 : kind.startsWith('him') ? -1 : (i % 2 ? 1 : -1);
  if (t < 116) return -1;
  if (t < 123.9) return i % 2 ? 1 : -1;
  if (t < 139.7) return -1;
  return 0;
}

export function setup(cuts, aud) {
  AUD = aud;
  const T = cuts.shots.map(s => [s.t0, s.t1]);
  DURV = cuts.dur;
  const R = rng(1957);
  let p = [0, 0.02], s = 0.3, w = 1, idx = {};
  T.forEach(([t0, t1], i) => {
    const sc = STORY.findIndex(([a, b]) => t0 >= a - 1e-3 && t0 < b);
    const list = STORY[sc][2]; idx[sc] = (idx[sc] ?? -1) + 1;
    let kind = list[idx[sc] % list.length];
    const dur = t1 - t0;
    if (kind === 'flip') {
      const ww = weatherFor(t0, i, kind);
      kind = Math.abs(t0 - 64.67) < .05 || Math.abs(t0 - 72.75) < .05 ? 'facade:slam' : (idx[sc] % 3 === 2 ? 'facade:flip' : ww > 0 ? (idx[sc] % 2 ? 'her:dance' : 'para') : (idx[sc] % 2 ? 'him:rain' : 'umb'));
    }
    const wt = weatherFor(t0, i, kind);
    // framing target: how big the focal subject wants to be for this kind
    const base = kind.split(':')[0];
    const pref = { facade: [.16, .26], him: [.2, .34], her: [.2, .34], eye: [.42, .6], umb: [.34, .5], para: [.34, .5], cups: [.3, .44], heart: [.3, .46],
      hand: [.3, .44], dial: [.36, .55], sun: [.36, .56], drop: [.2, .3], cord: [.25, .4], wall: [.22, .32], split: [.2, .3], turn: [.36, .5],
      together: [.2, .3], float: [.18, .26], touch: [.18, .3], reveal: [.1, .2], final: [.06, .08] }[base] || [.25, .4];
    let s1 = lerp(pref[0], pref[1], R());
    const maxStep = Math.exp(0.9 * Math.max(dur, .35));
    s1 = clamp(s1, s / maxStep, s * maxStep);
    let p1 = [lerp(-.3, .3, R()), lerp(-.16, .2, R())];
    const mv = Math.min(1, dur * 0.35 + .15);
    p1 = [lerp(p[0], p1[0], mv), lerp(p[1], p1[1], mv)];
    if (base === 'final') { p1 = [0, 0.0]; s1 = 0.12; }
    if (base === 'touch') { p1 = [0, 0.05]; }
    SH.push({ i, t0, t1, kind, base, v: kind.split(':').slice(1), p0: p, s0: s, p1, s1, w0: w, w1: wt, seed: (R() * 1e6) | 0 });
    p = p1; s = s1; w = wt;
  });
}
export const DUR = () => DURV;
export const shots = () => SH;

// ---------------------------------------------------------------- camera
let CAM = { k: 1, ox: 0, oy: 0 };
function camFor(sh, u, focal) {
  const e = eio(u), px = lerp(sh.p0[0], sh.p1[0], e), py = lerp(sh.p0[1], sh.p1[1], e), s = Math.exp(lerp(Math.log(sh.s0), Math.log(sh.s1), e));
  const k = s * (H / 2) / focal.r;
  return { k, sx: W / 2 + px * W / 2, sy: H / 2 - py * H / 2, fx: focal.x, fy: focal.y };
}
function apply(g, cam) {
  g.setTransform(cam.k, 0, 0, cam.k, cam.sx - cam.fx * cam.k, cam.sy - cam.fy * cam.k);
  VIEW.lw = Math.pow(cam.k, -0.82); VIEW.rg = 1 / cam.k;
}
const BIG = 60000;
function fillAll(g, col) { g.fillStyle = col; g.fillRect(-BIG, -BIG, 2 * BIG, 2 * BIG); }

// ---------------------------------------------------------------- dance poses (on twos)
const HER = {
  up: { armF: { a1: -1.25, a2: -1.65 }, armB: { a1: -1.95, a2: -1.5 }, legs: [{ a: 1.75, k: 0 }, { a: 1.42, k: 0 }], sway: .5, flare: .3, tilt: -.06, face: 'happy' },
  twirl: { armF: { a1: -0.25, a2: -0.05 }, armB: { a1: 3.45, a2: 3.3 }, legs: [{ a: 1.6, k: 0 }, { a: 1.2, k: .9 }], sway: -.7, flare: 1, lift: 26, face: 'happy', tilt: .08 },
  dip: { armF: { a1: 0.1, a2: -0.5 }, armB: { a1: 2.9, a2: 2.2 }, legs: [{ a: 2.3, k: -.4 }, { a: 1.5, k: 0 }], lean: .14, sway: .3, flare: .5, face: 'neutral' },
  beck: { armF: { a1: -0.15, a2: -1.15 }, armB: { a1: 1.9, a2: 1.75 }, handF: 'beck', legs: [{ a: 1.66, k: 0 }, { a: 1.5, k: 0 }], sway: .1, flare: 0, face: 'long', tilt: .05 },
  reach: { armF: { a1: -0.1, a2: -0.05 }, armB: { a1: 2.2, a2: 2.0 }, handF: 'open', legs: [{ a: 1.95, k: -.2 }, { a: 1.35, k: 0 }], lean: .1, sway: .3, flare: .2, face: 'long' },
  run: { armF: { a1: 0.4, a2: -0.9 }, armB: { a1: 2.6, a2: 2.0 }, legs: [{ a: 2.3, k: .5 }, { a: 0.9, k: .9 }], lean: .2, sway: .9, flare: .7, face: 'wow' },
  run2: { armF: { a1: 2.4, a2: 1.6 }, armB: { a1: 0.6, a2: -0.6 }, legs: [{ a: 1.0, k: .9 }, { a: 2.2, k: .4 }], lean: .2, sway: -.6, flare: .6, face: 'wow', lift: 20 },
  sad: { armF: { a1: 1.55, a2: 1.62 }, armB: { a1: 1.62, a2: 1.7 }, legs: [{ a: 1.62, k: 0 }, { a: 1.52, k: 0 }], tilt: .18, sway: 0, face: 'sad' },
};
const HIM = {
  swing: { armF: { a1: -0.1, a2: 0.15 }, armB: { a1: -1.7, a2: -1.75 }, legs: [{ a: 1.8, k: 0 }, { a: 1.3, k: .2 }], lean: -.04, face: 'happy' },
  kick: { armF: { a1: -0.7, a2: -0.9 }, armB: { a1: -1.6, a2: -1.6 }, legs: [{ a: 1.6, k: 0 }, { a: 0.55, k: .5 }], lean: -.12, face: 'happy', lift: 10 },
  spin: { armF: { a1: 0.3, a2: 0.0 }, armB: { a1: -2.2, a2: -2.0 }, legs: [{ a: 1.5, k: 0 }, { a: 1.2, k: 1.1 }], lean: .06, face: 'neutral', lift: 30 },
  stride: { armF: { a1: 0.6, a2: -0.2 }, armB: { a1: -1.75, a2: -1.7 }, legs: [{ a: 2.25, k: .2 }, { a: 1.0, k: .1 }], lean: .08, face: 'neutral' },
  look: { armF: { a1: 1.4, a2: 1.5 }, armB: { a1: -1.7, a2: -1.7 }, legs: [{ a: 1.65, k: 0 }, { a: 1.5, k: 0 }], face: 'long', tilt: -.05 },
  reach: { armF: { a1: -0.12, a2: -0.05 }, armB: { a1: 2.3, a2: 2.1 }, handF: 'open', legs: [{ a: 2.0, k: -.2 }, { a: 1.35, k: 0 }], lean: .1, face: 'long' },
  run: { armF: { a1: 0.5, a2: -0.8 }, armB: { a1: 2.5, a2: 1.9 }, legs: [{ a: 2.3, k: .5 }, { a: 0.9, k: .9 }], lean: .2, face: 'wow' },
  run2: { armF: { a1: 2.4, a2: 1.6 }, armB: { a1: 0.6, a2: -0.6 }, legs: [{ a: 1.0, k: .9 }, { a: 2.2, k: .4 }], lean: .2, face: 'wow', lift: 20 },
  sad: { armF: { a1: 1.55, a2: 1.62 }, armB: { a1: 1.62, a2: 1.7 }, legs: [{ a: 1.62, k: 0 }, { a: 1.52, k: 0 }], tilt: .22, face: 'sad' },
};
function lerpPose(a, b, k) {
  const o = { ...b };
  for (const key of ['armF', 'armB']) if (a[key] && b[key]) o[key] = { a1: lerp(a[key].a1, b[key].a1, k), a2: lerp(a[key].a2, b[key].a2, k) };
  if (a.legs && b.legs) o.legs = b.legs.map((l, i) => ({ a: lerp(a.legs[i].a, l.a, k), k: lerp(a.legs[i].k, l.k, k) }));
  for (const key of ['sway', 'flare', 'lean', 'lift', 'tilt']) o[key] = lerp(a[key] || 0, b[key] || 0, k);
  return o;
}
// pick a pose from a sequence, changing every `per` beats with one in-between drawing (limited animation)
function seqPose(lib, seq, t, per = 1) {
  const b = beatOf(twos(t)) / per, i = Math.floor(b), f = b - i;
  const cur = lib[seq[((i % seq.length) + seq.length) % seq.length]], prev = lib[seq[(((i - 1) % seq.length) + seq.length) % seq.length]];
  return f < 0.16 ? lerpPose(prev, cur, 0.5) : cur;
}
const blinkAt = (t, seed) => { const b = (t * 0.37 + hash(seed)) % 1; return b < 0.035 ? 1 : 0; };

// ---------------------------------------------------------------- shared world pieces
function rain(g, cam, t, amt = 1, col = RAIN.drop) {
  if (amt <= 0) return;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  const tt = twos(t), R = rng(99);
  g.strokeStyle = col; g.lineCap = 'round';
  const n = Math.floor(140 * amt);
  for (let i = 0; i < n; i++) {
    const x0 = R() * (W + 300), sp = 900 + R() * 500, y = ((R() * H + tt * sp) % (H + 120)) - 60, x = ((x0 - tt * sp * 0.28) % (W + 300) + W + 300) % (W + 300) - 150;
    g.globalAlpha = 0.55 + R() * 0.35; g.lineWidth = 3 + R() * 2;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x - 10, y + 34); g.stroke();
  }
  g.restore();
}
function sunRays(g, x, y, r, t, col = SUN.ray, alpha = .55) { rays(g, x, y, 30, r, col, { rot: twos(t) * 0.12, alpha }); }
function horizon(g, y, col, x0 = -BIG, x1 = BIG, seed = 5) {
  plane(g, rect(x0, y, x1 - x0, BIG), col);
  const R = rng(seed); let x = -6000;
  while (x < 6000) { const l = 300 + R() * 900; ink(g, [[x, y], [x + l, y]], 5, { seed: (x | 0) + seed, taper: true }); x += l + 80 + R() * 200; }
}
function rainbow(g, cx, cy, r, k = 1, alpha = 1) {
  const cols = ['#E4613F', '#F0917A', '#E8B43A', '#A7AE5B', '#3FA7A0', '#7F9CC0', '#6E4A6B'];
  g.save(); g.globalAlpha *= alpha;
  cols.forEach((c, i) => { const rr = r - i * r * 0.055; ink(g, ellipse(cx, cy, rr, rr, 80, Math.PI, Math.PI + Math.PI * k), r * 0.055 / VIEW.lw * 1.02, { color: c, seed: 600 + i, taper: false, wob: .05 }); });
  g.restore();
}

// --- the heart dial (the hygrometer face): pointer angle from weather w (-1 umbrella … +1 sun)
function heartPts(cx, cy, r) {
  const out = [];
  for (let i = 0; i <= 60; i++) { const a = i / 60 * TAU, x = 16 * Math.pow(Math.sin(a), 3), y = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)); out.push([cx + x * r / 17, cy + y * r / 17 - r * 0.05]); }
  return out;
}
function dial(g, cx, cy, r, w, t, jitter = 0) {
  shape(g, heartPts(cx, cy + r * 0.05, r * 1.22), { fill: WOODL, line: 5, seed: 700, grain: .4, shade: [{ pts: heartPts(cx + r * .2, cy + r * .2, r * 1.2), color: WOOD, alpha: .5 }] });
  shape(g, ellipse(cx, cy, r * 0.78, r * 0.78, 50), { fill: CREAM, line: 4, seed: 701, grain: .2 });
  // sun at right, umbrella at left (ornaments on the face)
  star(g, cx + r * 0.44, cy - r * 0.2, r * 0.17, { n: 12, inner: .6, fill: '#E8B43A', seed: 702 });
  canopy(g, cx - r * 0.44, cy - r * 0.12, r * 0.18, 'umb', 1, 0, 703);
  for (let i = -4; i <= 4; i++) { const a = -Math.PI / 2 + i * 0.28; ink(g, [[cx + Math.cos(a) * r * .62, cy + Math.sin(a) * r * .62], [cx + Math.cos(a) * r * .7, cy + Math.sin(a) * r * .7]], 3, { seed: 710 + i }); }
  const a = -Math.PI / 2 + w * 0.95 + jitter * Math.sin(t * 40) * 0.06;
  const tip = [cx + Math.cos(a) * r * .6, cy + Math.sin(a) * r * .6];
  shape(g, [[cx + Math.cos(a + 1.57) * r * .06, cy + Math.sin(a + 1.57) * r * .06], tip, [cx - Math.cos(a + 1.57) * r * .06, cy - Math.sin(a + 1.57) * r * .06], [cx - Math.cos(a) * r * .15, cy - Math.sin(a) * r * .15]],
    { fill: PAL.coral, line: 3.5, seed: 720 });
  shape(g, ellipse(cx, cy, r * .08, r * .08, 16), { fill: PAL.ink, line: 0, grain: 0, seed: 721 });
}

// --- the façade: the house the two live in. World: ground y = 0, his door x = -420, hers x = +420, dial (0,-760).
const DOOR = { him: -420, her: 420, w: 300, h: 640 };
function archPts(cx, w, h, y0 = 0) { return [[cx - w / 2, y0], ...ellipse(cx, y0 - h + w / 2, w / 2, w / 2, 30, Math.PI, TAU), [cx + w / 2, y0]]; }
function hearts(g, cx, cy, n, t) {
  for (let i = 0; i < n; i++) { const R = rng(900 + i), x = cx + (R() - .5) * 220, y = cy + (R() - .5) * 140 - i * 6, r = 26 + R() * 10;
    shape(g, heartPts(x, y, r), { fill: i % 2 ? PAL.coral : '#F0B4A8', line: 3, seed: 910 + i, grain: .2 }); ink(g, [[x, y - r * 1.1], [x, y - r * 1.8]], 2, { seed: 930 + i }); }
}
function facade(g, cam, t, w, o = {}) {
  const dusk = o.dusk || 0, sunK = clamp(w), rainK = clamp(-w), shower = 1 - Math.abs(w);
  // sky
  const skyC = mix(mix(mix(RAIN.sky, SUN.sky, (w + 1) / 2), '#E9A6A0', clamp((shower - .4) / .5)), DUSK.sky, dusk * .7);
  fillAll(g, skyC);
  if (sunK > 0.2 || shower > .5) sunRays(g, 900, -1500, 3200, t, mix(SUN.ray, skyC, 1 - Math.max(sunK, shower * .8)), .5);
  if (o.bow) rainbow(g, 0, -300, 2300, o.bow, .9);
  // the string behind the roof (only glimpsed)
  if (o.cord) { const pts = []; for (let i = 0; i <= 80; i++) { const u = i / 80; pts.push([30 + Math.sin(u * 40 + t * 2) * 14, -1250 - u * 2600]); } ink(g, pts, 7, { color: '#E6D8BC', seed: 990, taper: false }); ink(g, pts.map(([x, y]) => [x + 6, y]), 2.5, { color: WOODD, seed: 991, taper: false }); }
  // ground: the lane (a turned platform)
  horizon(g, 0, mix(mix(RAIN.floor, SUN.floor, (w + 1) / 2), DUSK.floor, dusk * .6), -BIG, BIG, 7);
  shape(g, ellipse(0, 70, 1100, 120, 60), { fill: mix(mix('#55648A', '#D9A64A', (w + 1) / 2), DUSK.floor, dusk * .5), line: 4, seed: 801, grain: .3, breaks: .3 });
  ink(g, ellipse(0, 70, 700, 70, 50), 3, { closed: true, seed: 802, breaks: .5, color: 'rgba(43,36,32,.5)' });
  // house body: gable chalet
  const roof = [[-1000, -1000], [0, -1620], [1000, -1000], [920, -950], [0, -1500], [-920, -950]];
  shape(g, [[-860, 0], [-860, -1000], [0, -1520], [860, -1000], [860, 0]], { fill: mix(CREAM, DUSK.sky, dusk * .35), line: 5, seed: 803, grain: .35,
    shade: [{ pts: [[300, -1300], [900, -1300], [900, 0], [380, 0]], color: '#E6D8BC', alpha: .8 }] });
  shape(g, roof, { fill: mix(WOODD, DUSK.floor, dusk * .4), line: 5, seed: 804, grain: .4 });
  for (let i = 0; i < 9; i++) { const x = -800 + i * 200; ink(g, [[x, -1000 + Math.abs(x) * 0 - 10], [x, -940]], 3, { seed: 810 + i, color: WOOD }); }
  // carved trim zigzag under the roof
  const zz = []; for (let i = 0; i <= 24; i++) zz.push([-860 + i * 1720 / 24, -960 + (i % 2) * 40]);
  ink(g, zz, 5, { seed: 830, color: WOODD });
  // the dial
  dial(g, 0, -760, 170, o.dialW ?? w, t, o.jit || 0);
  // doors
  for (const who of ['him', 'her']) {
    const x = DOOR[who], out = who === 'him' ? (1 - w) / 2 : (1 + w) / 2;
    shape(g, archPts(x, DOOR.w + 70, DOOR.h + 35), { fill: WOOD, line: 5, seed: who === 'him' ? 840 : 850, grain: .4 });
    shape(g, archPts(x, DOOR.w, DOOR.h), { fill: '#2B2420', line: 4, seed: who === 'him' ? 841 : 851, grain: .2 });
    // warm/cool light inside
    shape(g, archPts(x, DOOR.w - 40, DOOR.h - 40), { fill: who === 'her' ? '#7B4B2E' : '#2A3350', line: 0, seed: 852, grain: .4, alpha: .8 });
    if (who === 'her' && o.hearts) hearts(g, x + 230, -380, o.hearts, t);
    // the figure: inside (out=0) to on the lane (out=1)
    const pose = o.pose?.[who] || (who === 'him' ? HIM.look : HER.beck);
    const pp = { ...pose, who, x: x + (who === 'him' ? 1 : -1) * out * 90, y: lerp(-40, 120, out), s: lerp(.78, 1, out), dir: who === 'him' ? 1 : -1, blink: blinkAt(t, who.length),
      prop: who === 'him' ? { kind: 'umb', hand: 'B', open: rainK > .3 || shower > .5 ? 1 : 0.1, r: 200, len: 260, rot: -1.75 } : { kind: 'para', hand: 'B', open: sunK > .3 || shower > .5 ? 1 : .1, r: 190, len: 250, rot: -1.4 } };
    if (out > 0.04) {
      g.save(); if (out < .6) { path(g, archPts(x, DOOR.w + 200, DOOR.h + 400, 400)); g.clip(); }
      drawPerson(g, pp);
      if (out < .9) { g.globalAlpha = (1 - out) * .75; shape(g, archPts(x, DOOR.w, DOOR.h, 40), { fill: '#2B2420', line: 0, off: [0, 0], grain: 0 }); }
      g.restore();
    }
    // the little door leaf that shuts when you are in
    const shut = clamp(1 - out * 3);
    if (shut > 0.02) {
      const lw = DOOR.w * shut;
      shape(g, [[x - DOOR.w / 2, 0], [x - DOOR.w / 2, -DOOR.h + DOOR.w / 2], [x - DOOR.w / 2 + lw, -DOOR.h + DOOR.w / 2 - 20 * shut], [x - DOOR.w / 2 + lw, 0]],
        { fill: who === 'him' ? '#3B4F8A' : PAL.coral, line: 4, seed: 860 + (who === 'her' ? 1 : 0), grain: .35 });
      shape(g, ellipse(x - DOOR.w / 2 + lw * .82, -300, 12, 12, 12), { fill: '#E8B43A', line: 2.5, seed: 865, grain: 0 });
    }
  }
  // giant shadow of two hands crossing the sky
  if (o.shadow != null) {
    const x = lerp(-4000, 2600, o.shadow);
    g.save(); g.globalAlpha = .28; g.fillStyle = '#1B1420';
    oldHandPath(g, x, -2300, 0.35, 2.3, true); g.fill(); oldHandPath(g, x - 900, -1900, 0.2, 2.1, true); g.fill(); g.restore();
  }
  if (rainK > .05 || shower > .5) rain(g, cam, t, Math.max(rainK, shower * .6), mix(RAIN.drop, '#FBF6EA', shower));
}

// big human hand (the reveal): a soft mitten with four fingers and a thumb, sleeve cuff. pinch=1 → fingertips together
function oldHandPath(g, x, y, ang, s) {
  g.beginPath();
  const pts = spline([[-1600, -240], [0, -260], [520, -300], [900, -200], [1000, -90], [900, 60], [700, 200], [300, 240], [-1600, 240]], true, 8);
  xform(pts, x, y, ang, s).forEach(([px, py], i) => i ? g.lineTo(px, py) : g.moveTo(px, py)); g.closePath();
}
// an old hand in profile pinching with thumb and index finger; local +x = toward the fingertips, tip at (0,0)
function oldHand(g, x, y, ang, s, o = {}) {
  const { sleeve = '#6E4A6B', cuff = '#8E6A8B', skin = '#E9BE98', skinD = '#D39A72', seed = 1000, flip = 1 } = o;
  g.save(); g.translate(x, y); g.rotate(ang); g.scale(s, s * flip);
  shape(g, [[-2600, -260], [-900, -250], [-900, 250], [-2600, 260]], { fill: sleeve, line: 6, seed, grain: .5, shade: [{ pts: rect(-2600, 80, 1700, 200), color: '#2B2420', alpha: .18 }] });
  shape(g, rrect(-980, -280, 170, 560, 60), { fill: cuff, line: 6, seed: seed + 1, grain: .35 });
  // back of hand + curled fingers (three knuckle bumps underneath)
  const palm = spline([[-840, -200], [-450, -250], [-150, -190], [-40, -60], [-120, 60], [-260, 200], [-560, 230], [-840, 200]], true, 8);
  shape(g, palm, { fill: skin, line: 6, seed: seed + 2, grain: .25, shade: [{ pts: rect(-900, 90, 900, 200), color: skinD, alpha: .6 }] });
  [[-300, 200], [-430, 225], [-560, 236]].forEach(([cx, cy], i) => shape(g, ellipse(cx, cy, 80, 62, 20), { fill: skin, line: 5, seed: seed + 3 + i, grain: .2 }));
  // thumb (top) and index (bottom) meeting at the tip
  shape(g, spline([[-520, -220], [-260, -230], [-40, -90], [10, -20], [-40, 10], [-120, -40], [-330, -120], [-520, -110]], true, 6), { fill: skin, line: 5, seed: seed + 6, grain: .2 });
  shape(g, spline([[-420, 40], [-180, 30], [-20, 10], [12, 40], [-30, 80], [-220, 120], [-420, 150]], true, 6), { fill: skin, line: 5, seed: seed + 7, grain: .2 });
  shape(g, ellipse(-40, -50, 28, 18, 12, 0, TAU, .6), { fill: '#F4D9C2', line: 3, seed: seed + 8, grain: 0 });   // thumbnail
  for (let i = 0; i < 3; i++) ink(g, [[-640 + i * 46, -150], [-620 + i * 46, -110]], 4, { seed: seed + 20 + i, color: skinD });   // wrinkles
  ink(g, spline([[-700, -60], [-520, -40], [-380, -70]], false, 4), 3.5, { seed: seed + 25, color: skinD });
  if (o.ring) shape(g, rrect(-420, 115, 60, 70, 18), { fill: '#E8B43A', line: 4, seed: seed + 30, grain: 0 });
  g.restore();
}

// ---------------------------------------------------------------- shot drawers: each returns its focal {x,y,r} and draws
const K = {};
// facade shots. focal picks a part of the façade
K.facade = (g, sh, u, t, draw) => {
  const v = sh.v[0] || '', w = lerp(sh.w0, sh.w1, ss(seg(u * (sh.t1 - sh.t0), 0, .4)));
  let ww = w, o = { pose: {} }, f;
  if (v === 'her') { o.pose.her = HER.beck; f = { x: 420, y: -330, r: 330 }; ww = 1; }
  else if (v === 'step') { ww = lerp(1, -1, ss(seg(t, 10.7, 11.5))); f = { x: 0, y: -760, r: 220 }; o.jit = 1; o.pose.him = HIM.stride; }
  else if (v === 'herdoor') { f = { x: 420, y: -330, r: 330 }; o.hearts = 0; }
  else if (v === 'hisdoor') { f = { x: -420, y: -330, r: 330 }; o.hearts = Math.min(6, Math.floor((t - 30) / 5)); }
  else if (v === 'roof') { f = { x: 0, y: -1420, r: 300 }; o.cord = 1; o.pose.him = HIM.look; }
  else if (v === 'dusk') { o.dusk = 1; o.hearts = 12; o.pose.her = HER.sad; o.pose.him = HIM.sad; f = { x: 0, y: -760, r: 240 }; }
  else if (v === 'shadow') { o.dusk = .7; o.hearts = 12; o.shadow = u; o.pose.him = HIM.sad; o.pose.her = HER.sad; f = { x: 0, y: -760, r: 240 }; }
  else if (v === 'both') { ww = lerp(sh.w0, 0, ss(seg(t, 143.6, 144.4))); o.hearts = 12; o.bow = ss(seg(t, 144, 150)); o.pose.him = HIM.reach; o.pose.her = HER.reach; f = { x: 0, y: -760, r: 200 }; }
  else if (v === 'slam') { ww = lerp(-sh.w1, sh.w1, eo(seg(u, 0, .25))); o.jit = 1; f = { x: sh.w1 > 0 ? -420 : 420, y: -330, r: 330 }; }
  else { o.jit = .6; o.hearts = t > 30 ? Math.min(10, Math.floor((t - 30) / 4)) : 0; f = { x: 0, y: -760, r: 200 }; o.pose.him = seqPose(HIM, ['swing', 'kick'], t); o.pose.her = seqPose(HER, ['up', 'twirl'], t); }
  if (draw) facade(g, CAM, t, ww, o);
  return f;
};
// a dancer on a colour plane
function soloWorld(g, t, who, wx, o = {}) {
  const sun = wx > 0, sky = sun ? SUN.sky : RAIN.sky;
  fillAll(g, o.sky || sky);
  if (sun || o.shower) sunRays(g, 0, -420, 3000, t, o.shower ? '#FBF6EA' : SUN.ray, sun ? .55 : .35);
  if (o.shower) rainbow(g, 0, 100, 1500, 1, .85);
  horizon(g, 0, o.floor || (sun ? SUN.floor : RAIN.floor), -BIG, BIG, who === 'him' ? 11 : 12);
  // mid-century ornaments in the sky
  const R = rng(who === 'him' ? 31 : 32);
  for (let i = 0; i < 7; i++) { const x = (R() - .5) * 2400, y = -300 - R() * 900;
    if (sun) sparkle(g, x, y, 30 + R() * 30, { rot: twos(t) * .5 + i, fill: '#FBF6EA', alpha: .8 }); else shape(g, kidney(x, y, 90 + R() * 60, R()), { fill: RAIN.skyD, line: 0, grain: .2, alpha: .7, off: [0, 0] }); }
}
function soloPose(sh, who, t) {
  const v = sh.v[0] || 'dance', L = who === 'him' ? HIM : HER;
  if (v === 'beckon') return { ...seqPose(L, ['beck', 'beck', 'reach'], t, 2) };
  if (v === 'door' || v === 'walk') return seqPose(L, ['stride', 'look'], t);
  if (v === 'run') return seqPose(L, ['run', 'run2'], t, .5);
  if (v === 'sad') return L.sad;
  if (v === 'swap') return seqPose(L, ['reach', 'run'], t, 1);
  if (who === 'him') return seqPose(HIM, ['swing', 'kick', 'spin', 'stride'], t);
  return seqPose(HER, ['up', 'twirl', 'dip', 'twirl'], t);
}
function soloShot(who) {
  return (g, sh, u, t, draw) => {
    const v = sh.v[0] || 'dance';
    let wx = who === 'her' ? 1 : -1;
    if (v === 'swap') wx = -wx;           // he tries her sun, she tries his rain
    const pose = soloPose(sh, who, t);
    let x = 0;
    if (v === 'walk') x = lerp(-200, -480, ss(u));               // the lane carries him back
    if (v === 'run') x = Math.sin(beatOf(t) * Math.PI) * 60;
    let yank = 0;
    if (v === 'swap') yank = eo(seg(u, .55, .85));                // pulled back out of the wrong weather
    const P0 = { ...pose, who, x: x - yank * 900 * (who === 'him' ? 1 : -1), y: 0, s: 1, dir: who === 'him' ? 1 : -1, blink: blinkAt(t, who.length), lean: (pose.lean || 0) - yank * .3 };
    if (who === 'him') P0.prop = { kind: 'umb', hand: 'B', open: v === 'door' ? clamp((t - 8.4) * 1.5) : 1, r: 230, len: 300, rot: -1.75 + Math.sin(beatOf(twos(t)) * Math.PI) * .15 };
    else if (v !== 'beckon') P0.prop = { kind: 'para', hand: 'B', open: 1, r: 220, len: 280, rot: -1.35 + Math.sin(beatOf(twos(t)) * Math.PI) * .2 };
    if (v === 'door') { P0.x = -60; }
    const head = headWorld(P0), canopyP = canopyWorld(P0);
    const f = (v === 'beckon' || v === 'sad' || v === 'walk') ? { x: head[0], y: head[1], r: 120 } : { x: canopyP[0], y: canopyP[1], r: 210 };
    if (!draw) return f;
    soloWorld(g, t, who, wx);
    if (v === 'door') { // his doorway: dark arch, he steps out under the umbrella
      shape(g, archPts(0, 520, 900), { fill: '#2A3350', line: 5, seed: 1201, grain: .3 });
    }
    if (v === 'beckon') { shape(g, archPts(0, 520, 900), { fill: '#7B4B2E', line: 5, seed: 1202, grain: .3 }); sunRays(g, 0, -400, 900, t, '#F3D37F', .4); }
    drawPerson(g, P0);
    if (wx < 0) rain(g, CAM, t, 1);
    return f;
  };
}
K.him = soloShot('him'); K.her = soloShot('her');
// a big face (the eye insert)
K.eye = (g, sh, u, t, draw) => {
  const who = sh.v[0], face = sh.v[1] || 'long';
  const f = { x: 20, y: -480, r: 110 };
  if (!draw) return f;
  const sunny = who === 'her';
  const shower = t > 143;
  soloWorld(g, t, who, sunny ? 1 : -1, { shower, sky: shower ? '#E9A6A0' : t > 124 && t < 140 ? DUSK.sky : null });
  const pose = who === 'him' ? (face === 'sad' ? HIM.sad : HIM.look) : (face === 'sad' ? HER.sad : HER.beck);
  drawPerson(g, { ...pose, who, x: 0, y: 0, s: 1, dir: who === 'him' ? 1 : -1, face, blink: blinkAt(t, 3), look: face === 'wow' ? [4, -2] : [0, 0] });
  if (!sunny && !shower) rain(g, CAM, t, .8);
  if (shower) rain(g, CAM, t, .5, '#FBF6EA');
  return f;
};
// props held big
K.umb = (g, sh, u, t, draw) => {
  const f = { x: 0, y: -80, r: 260 };
  if (!draw) return f;
  const dropped = sh.v[0] === 'drop';
  fillAll(g, dropped ? '#3F5A7E' : RAIN.sky);
  for (let i = 0; i < 8; i++) shape(g, ellipse(0, -80, 900 - i * 100, 900 - i * 100, 50), { fill: i % 2 ? RAIN.skyD : RAIN.sky, line: 0, off: [0, 0], grain: .15 });
  canopy(g, 0, dropped ? 40 : 0, 300, 'umb', dropped ? .3 : 1, dropped ? 1.3 : Math.sin(beatOf(twos(t)) * Math.PI) * .25, 1300);
  if (dropped) horizon(g, 120, RAIN.floor);
  rain(g, CAM, t, 1);
  return f;
};
K.para = (g, sh, u, t, draw) => {
  const f = { x: 0, y: -60, r: 250 };
  if (!draw) return f;
  const dropped = sh.v[0] === 'drop';
  fillAll(g, dropped ? '#C08A1E' : SUN.sky);
  sunRays(g, 0, -60, 2400, t, SUN.ray, .6);
  g.save(); g.translate(0, -60); g.rotate(dropped ? -1.2 : twos(t) * 2.4); canopy(g, 0, 60, 290, 'para', dropped ? .3 : 1, 0, 1310); g.restore();
  if (dropped) horizon(g, 120, SUN.floor);
  return f;
};
K.cups = (g, sh, u, t, draw) => {
  const f = { x: 0, y: -40, r: 230 }, cold = sh.v[0] === 'cold';
  if (!draw) return f;
  fillAll(g, cold ? '#6E4A6B' : PAL.teal);
  plane(g, rect(-BIG, 120, 2 * BIG, BIG), cold ? '#4A3348' : PAL.tealD);
  shape(g, ellipse(0, 130, 700, 90, 50), { fill: CREAM, line: 4, seed: 1400, grain: .3 });
  [-170, 170].forEach((x, i) => {
    shape(g, ellipse(x, 120, 150, 30, 30), { fill: '#FBF6EA', line: 3.5, seed: 1401 + i });
    shape(g, [[x - 110, -20], [x + 110, -20], [x + 80, 110], [x - 80, 110]], { fill: i ? PAL.coral : '#3B4F8A', line: 4, seed: 1403 + i, grain: .3 });
    shape(g, ellipse(x, -20, 110, 26, 30), { fill: cold ? '#5B3A2A' : '#7B4B2E', line: 3.5, seed: 1405 + i });
    ink(g, ellipse(x + 130 * (i ? 1 : -1), 40, 40, 46, 20, -1.4, 1.4).map(([a, b]) => [i ? a : 2 * x - a, b]), 6, { seed: 1407 + i });
    if (!cold) for (let k = 0; k < 2; k++) { const st = []; for (let j = 0; j <= 20; j++) { const q = j / 20; st.push([x - 20 + k * 40 + Math.sin(q * 8 + twos(t) * 6 + k) * 16, -60 - q * 220]); } ink(g, st, 4, { color: '#FBF6EA', seed: 1410 + k + i * 2 }); }
  });
  shape(g, heartPts(0, -60, 30), { fill: PAL.coral, line: 3, seed: 1420 });
  return f;
};
K.heart = (g, sh, u, t, draw) => {
  const f = { x: 0, y: -40, r: 230 }, pile = sh.v[0] === 'pile';
  if (!draw) return f;
  fillAll(g, pile ? '#7B4B2E' : PAL.coral);
  plane(g, rect(-BIG, -BIG, BIG, 2 * BIG), pile ? '#6E4A2E' : '#F0917A');
  if (pile) { const R = rng(5); for (let i = 0; i < 26; i++) { const x = (R() - .5) * 1400, y = 300 + (R() - .3) * 300; shape(g, heartPts(x, y, 70 + R() * 30), { fill: i % 2 ? PAL.coral : '#F0B4A8', line: 3.5, seed: 1500 + i, grain: .3 }); } }
  const swing = Math.sin(twos(t) * 3) * .12, hang = pile ? 1 : back(seg(u, 0, .4));
  ink(g, [[0, -900], [0, -300]], 4, { seed: 1530 });
  g.save(); g.translate(0, -300); g.rotate(swing); shape(g, heartPts(0, 260 * hang, 230), { fill: PAL.coral, line: 6, seed: 1531, grain: .3, shade: [{ pts: heartPts(40, 300, 230), color: PAL.coralD, alpha: .4 }] });
  shape(g, heartPts(-60, 190, 50), { fill: '#F0B4A8', line: 0, seed: 1532, grain: .1 }); g.restore();
  return f;
};
K.hand = (g, sh, u, t, draw) => {
  const f = { x: 40, y: 0, r: 200 };
  if (!draw) return f;
  fillAll(g, SUN.sky); sunRays(g, 40, 0, 2400, t, SUN.ray, .6);
  shape(g, ellipse(40, 0, 520, 520, 60), { fill: '#F3D37F', line: 6, seed: 1600, grain: .3 });
  const curl = Math.floor(beatOf(twos(t)) * 2) % 2;
  ink(g, [[-900, 240], [-200, 80]], 70, { color: C.skin, seed: 1601, taper: false });
  drawHand(g, -150, 60, -0.3, curl ? 'beck' : 'open', -1, 6.2);
  return f;
};
K.dial = (g, sh, u, t, draw) => {
  const f = { x: 0, y: 0, r: 240 };
  if (!draw) return f;
  const ww = sh.v[0] === 'slam' ? lerp(1, -1, eo(seg(u, 0, .35))) : lerp(sh.w0, sh.w1, ss(seg(u, 0, .5)));
  fillAll(g, mix(RAIN.sky, SUN.sky, (ww + 1) / 2));
  for (let i = 0; i < 6; i++) shape(g, ellipse(0, 0, 1100 - i * 150, 1100 - i * 150, 50), { fill: i % 2 ? mix(RAIN.skyD, '#F3D37F', (ww + 1) / 2) : mix(RAIN.sky, SUN.sky, (ww + 1) / 2), line: 0, off: [0, 0], grain: .15 });
  dial(g, 0, 0, 300, ww, t, sh.v[0] === 'slam' ? 1.5 : .5);
  return f;
};
K.sun = (g, sh, u, t, draw) => {
  const f = { x: 0, y: 0, r: 260 }, shower = sh.v[0] === 'shower';
  if (!draw) return f;
  fillAll(g, shower ? '#E9A6A0' : SUN.sky);
  sunRays(g, 0, 0, 3000, t, '#FBF6EA', .55);
  if (shower) rainbow(g, 0, 900, 1500, 1, .9);
  const k = sh.v[0] === 'burst' ? back(seg(u, 0, .6), 2) : 1;
  star(g, 0, 0, 380 * k, { n: 16, inner: .72, rot: twos(t) * .3, fill: '#F7E2A4', seed: 1700 });
  shape(g, ellipse(0, 0, 260 * k, 260 * k, 50), { fill: '#FBF0C8', line: 5, seed: 1701, grain: .2 });
  if (shower) rain(g, CAM, t, .6, '#FBF6EA');
  return f;
};
K.drop = (g, sh, u, t, draw) => {
  const y = lerp(-500, 300, ss(u)), f = { x: 0, y, r: 140 };
  if (!draw) return f;
  fillAll(g, '#E9A6A0');
  sunRays(g, 600, -900, 3000, t, '#FBF0C8', .55 * ss(u));
  plane(g, rect(-BIG, 600, 2 * BIG, BIG), '#A8704A');
  const pts = [[0, y - 170], ...spline([[60, y - 40], [90, y + 40], [0, y + 110], [-90, y + 40], [-60, y - 40]], false, 6)];
  shape(g, pts, { fill: '#B5C8DE', line: 5, seed: 1800, grain: .2, shade: [{ pts: ellipse(30, y + 40, 70, 70, 20), color: '#FBF6EA', alpha: .6 }] });
  // the light caught inside: a tiny rainbow
  rainbow(g, 0, y + 70, 60, ss(seg(u, .3, 1)), 1);
  sparkle(g, -30, y - 10, 34, { fill: '#FBF6EA', rot: twos(t) });
  return f;
};
K.cord = (g, sh, u, t, draw) => {
  const f = { x: 0, y: 0, r: 200 };
  if (!draw) return f;
  fillAll(g, '#2A3350');
  const pts = []; for (let i = 0; i <= 120; i++) { const q = i / 120; pts.push([Math.sin(q * 60 + twos(t) * 4) * 22, -1400 + q * 2800]); }
  ink(g, pts, 26, { color: '#E6D8BC', seed: 1900, taper: false });
  for (let i = 0; i < 40; i++) { const y = -1400 + i * 70 + (twos(t) * 120 % 70); ink(g, [[-22, y], [22, y + 40]], 5, { seed: 1901 + i, color: WOODD }); }
  shape(g, ellipse(0, 0, 60, 50, 20), { fill: '#E6D8BC', line: 5, seed: 1950 });
  ink(g, ellipse(0, 0, 200, 200, 40), 4, { closed: true, color: '#B5C8DE', seed: 1951, breaks: .5 });
  return f;
};
// cross-section: one wall, two rooms, two palms on the same spot
K.wall = (g, sh, u, t, draw) => {
  const sit = sh.v[0] === 'sit', f = { x: 0, y: sit ? -330 : -420, r: 200 };
  if (!draw) return f;
  plane(g, rect(-BIG, -BIG, BIG, 2 * BIG), '#3B4766'); plane(g, rect(0, -BIG, BIG, 2 * BIG), '#C08A1E');
  horizon(g, 0, '#2A2420');
  shape(g, rect(-40, -2000, 80, 2000), { fill: CREAM, line: 5, seed: 2000, grain: .4 });
  const his = sit ? { ...HIM.sad, legs: [{ a: 0.2, k: 1.4 }, { a: 0.3, k: 1.3 }], tilt: .3 } : { ...HIM.reach, armF: { a1: -0.5, a2: -0.6 }, handF: 'flat' };
  const hers = sit ? { ...HER.sad, legs: [{ a: 0.2, k: 1.4 }, { a: 0.3, k: 1.3 }], tilt: .3 } : { ...HER.reach, armF: { a1: -0.5, a2: -0.6 }, handF: 'flat', flare: 0, sway: 0 };
  const y = sit ? 130 : 0, dx = sit ? 140 : 260;
  drawPerson(g, { ...his, who: 'him', x: sit ? -dx : -dx, y, dir: sit ? -1 : 1, s: 1, blink: blinkAt(t, 3) });
  drawPerson(g, { ...hers, who: 'her', x: dx, y, dir: sit ? 1 : -1, s: 1, blink: blinkAt(t, 5) });
  if (!sit) { const k = .5 + .5 * Math.sin(twos(t) * 4); shape(g, ellipse(0, -430, 50 + k * 14, 50 + k * 14, 24), { fill: '#F0B4A8', line: 0, grain: 0, alpha: .5, off: [0, 0] }); }
  return f;
};
K.split = (g, sh, u, t, draw) => {
  const f = { x: 0, y: -330, r: 160 };
  if (!draw) return f;
  const side = sh.i % 2;
  plane(g, rect(-BIG, -BIG, BIG, 2 * BIG), RAIN.sky); plane(g, rect(0, -BIG, BIG, 2 * BIG), SUN.sky);
  g.save(); g.beginPath(); g.rect(0, -BIG, BIG, 2 * BIG); g.clip(); sunRays(g, 0, -330, 3000, t, SUN.ray, .6); g.restore();
  horizon(g, 0, '#2A2420');
  plane(g, rect(-BIG, 0, BIG, BIG), RAIN.floor); plane(g, rect(0, 0, BIG, BIG), SUN.floor);
  const ph = side ? ['kick', 'spin', 'swing'] : ['spin', 'swing', 'kick'];
  const hp = seqPose(HIM, ph, t), sp = seqPose(HER, side ? ['twirl', 'up', 'dip'] : ['up', 'dip', 'twirl'], t);
  drawPerson(g, { ...hp, who: 'him', x: -560, y: 0, s: 1, dir: 1, prop: { kind: 'umb', hand: 'B', r: 220, len: 290, rot: -1.75 } });
  drawPerson(g, { ...sp, who: 'her', x: 560, y: 0, s: 1, dir: -1, prop: { kind: 'para', hand: 'B', r: 210, len: 270, rot: -1.4 } });
  g.save(); g.beginPath(); g.rect(-BIG, -BIG, BIG, 2 * BIG); g.clip(); rain(g, CAM, t, 1); g.restore();
  ink(g, [[0, -3000], [0, 3000]], 8, { seed: 2100 });
  star(g, 0, -330, 160, { n: 8, inner: .45, rot: twos(t) * .8, fill: CREAM, line: 4, seed: 2101 });
  return f;
};
// top view: the "lane" is a turning disc; the two run but stay half a turn apart
function topFig(g, x, y, who, ang, t) {
  shape(g, ellipse(x + 10, y + 10, 70, 70, 20), { fill: 'rgba(43,36,32,.25)', line: 0, grain: 0, off: [0, 0] });
  if (who === 'him') { canopy(g, x, y, 0, 'umb', 0, 0, 0); shape(g, ellipse(x, y, 130, 130, 30), { fill: C.umb, line: 4, seed: 2201, grain: .3 });
    for (let i = 0; i < 8; i++) ink(g, [[x, y], [x + Math.cos(i * TAU / 8 + ang) * 130, y + Math.sin(i * TAU / 8 + ang) * 130]], 2.5, { seed: 2202 + i, color: C.umbL }); }
  else { shape(g, ellipse(x, y, 125, 125, 30), { fill: C.para, line: 4, seed: 2211, grain: .3 });
    for (let i = 0; i < 8; i++) { ink(g, [[x, y], [x + Math.cos(i * TAU / 8 + ang) * 125, y + Math.sin(i * TAU / 8 + ang) * 125]], 2.5, { seed: 2212 + i, color: PAL.coral });
      shape(g, ellipse(x + Math.cos(i * TAU / 8 + ang + .4) * 115, y + Math.sin(i * TAU / 8 + ang + .4) * 115, 10, 10, 8), { fill: PAL.coral, line: 0, grain: 0 }); } }
}
K.turn = (g, sh, u, t, draw) => {
  const both = sh.v[0] === 'both', f = { x: 0, y: 0, r: 620 };
  if (!draw) return f;
  fillAll(g, both ? '#E9A6A0' : '#3F2A45');
  if (both) sunRays(g, 0, 0, 4000, t, '#FBF0C8', .5);
  shape(g, ellipse(0, 0, 640, 640, 80), { fill: both ? CREAM : '#A8704A', line: 6, seed: 2300, grain: .4 });
  const a = (both ? 0.25 : 1.1) * twos(t) * TAU / 4;
  for (let i = 0; i < 12; i++) ink(g, [[Math.cos(a + i * TAU / 12) * 120, Math.sin(a + i * TAU / 12) * 120], [Math.cos(a + i * TAU / 12) * 600, Math.sin(a + i * TAU / 12) * 600]], 3, { seed: 2310 + i, color: both ? '#E6D8BC' : WOODD });
  ink(g, [[Math.cos(a) * 520, Math.sin(a) * 520], [-Math.cos(a) * 520, -Math.sin(a) * 520]], 14, { seed: 2330, color: WOODD, taper: false });
  shape(g, ellipse(0, 0, 60, 60, 20), { fill: '#E8B43A', line: 4, seed: 2331 });
  if (both) {
    const d = lerp(420, 170, ss(seg(t, 155.4, 167)));
    topFig(g, Math.cos(a + 1.57) * d - 150, Math.sin(a + 1.57) * d * .3, 'him', a, t); topFig(g, Math.cos(a + 1.57) * d + 150, Math.sin(a + 1.57) * d * .3, 'her', -a, t);
    rainbow(g, 0, 300, 900, 1, .8);
  } else { topFig(g, Math.cos(a) * 470, Math.sin(a) * 470, 'him', a * 3, t); topFig(g, -Math.cos(a) * 470, -Math.sin(a) * 470, 'her', -a * 3, t); }
  return f;
};
// both, in the sunshower, facing
K.together = (g, sh, u, t, draw) => {
  const prog = ss(seg(t, 143.6, 167.2));
  const gap = lerp(620, 260, prog), f = { x: 0, y: -330, r: 180 };
  if (!draw) return f;
  fillAll(g, '#E9A6A0');
  sunRays(g, 0, -330, 3200, t, '#FBF0C8', .55);
  rainbow(g, 0, 200, 1500, ss(seg(t, 143.8, 150)), .9);
  horizon(g, 0, '#C9955D');
  const dance = t > 155.4;
  const hp = dance ? seqPose(HIM, ['spin', 'kick', 'swing', 'reach'], t) : HIM.reach, sp = dance ? seqPose(HER, ['twirl', 'up', 'dip', 'reach'], t) : HER.reach;
  drawPerson(g, { ...hp, who: 'him', x: -gap, y: 0, s: 1, dir: 1, face: dance ? 'happy' : 'wow', blink: blinkAt(t, 2), prop: { kind: 'umb', hand: 'B', r: 210, len: 280, rot: -1.9 } });
  drawPerson(g, { ...sp, who: 'her', x: gap, y: 0, s: 1, dir: -1, face: dance ? 'happy' : 'wow', blink: blinkAt(t, 4), prop: { kind: 'para', hand: 'B', r: 200, len: 260, rot: -1.25 } });
  const R = rng(3); for (let i = 0; i < 6; i++) sparkle(g, (R() - .5) * 600, -700 - R() * 400, 30 + R() * 30, { fill: '#FBF6EA', rot: twos(t) + i });
  rain(g, CAM, t, .55, '#FBF6EA');
  return f;
};
// lifted: the ground falls away, they drift together
K.float = (g, sh, u, t, draw) => {
  const k = ss(seg(t, 167.2, 169.2)), gap = lerp(260, 150, k), f = { x: 0, y: -330, r: 170 };
  if (!draw) return f;
  fillAll(g, '#F0B4A8'); sunRays(g, 0, -330, 3200, t, '#FBF0C8', .6);
  rainbow(g, 0, 200, 1500, 1, .9);
  horizon(g, lerp(0, 900, k), '#C9955D');
  const lift = lerp(0, 120, k);
  drawPerson(g, { ...HIM.reach, who: 'him', x: -gap, y: -lift, s: 1, dir: 1, face: 'wow', shadow: false, legs: [{ a: 1.75, k: .3 }, { a: 1.4, k: .4 }], prop: { kind: 'umb', hand: 'B', r: 210, len: 280, rot: -1.9 } });
  drawPerson(g, { ...HER.reach, who: 'her', x: gap, y: -lift, s: 1, dir: -1, face: 'wow', shadow: false, flare: .6, legs: [{ a: 1.75, k: .3 }, { a: 1.4, k: .4 }], prop: { kind: 'para', hand: 'B', r: 200, len: 260, rot: -1.25 } });
  return f;
};
K.touch = (g, sh, u, t, draw) => {
  const k = ss(seg(t, 169.2, 171.2)), gap = lerp(150, 118, k), f = { x: 0, y: -430, r: 150 };
  if (!draw) return f;
  fillAll(g, '#F0B4A8'); sunRays(g, 0, -430, 3200, t, '#FBF0C8', .6);
  rainbow(g, 0, 200, 1500, 1, .9);
  const lift = 120;
  drawPerson(g, { ...HIM.reach, who: 'him', x: -gap, y: -lift, s: 1, dir: 1, face: k > .9 ? 'happy' : 'long', shadow: false, legs: [{ a: 1.75, k: .3 }, { a: 1.4, k: .4 }], prop: { kind: 'umb', hand: 'B', r: 210, len: 280, rot: -1.9 } });
  drawPerson(g, { ...HER.reach, who: 'her', x: gap, y: -lift, s: 1, dir: -1, face: k > .9 ? 'happy' : 'long', shadow: false, flare: .6, legs: [{ a: 1.75, k: .3 }, { a: 1.4, k: .4 }], prop: { kind: 'para', hand: 'B', r: 200, len: 260, rot: -1.25 } });
  if (k > .95) { const p = seg(t, 171.2, 173.1); star(g, 0, -545, 40 + 60 * back(p), { n: 8, inner: .4, fill: '#FBF6EA', rot: twos(t), seed: 2500 }); }
  return f;
};
// THE REVEAL: the same world, pulled back. The weather house on a windowsill; two old hands hold the two figures together.
K.reveal = (g, sh, u, t, draw) => {
  // jump-cut pull-back: each shot is one step further out
  const n = SH.filter(s => s.base === 'reveal'), j = n.indexOf(sh), lv = j / Math.max(1, n.length - 1);
  const f = { x: 0, y: lerp(-2460, -1600, Math.pow(lv, 1.5)), r: lerp(150, 900, Math.pow(lv, 1.3)) };
  if (!draw) return f;
  drawRevealScene(g, t, lv);
  return f;
};
function drawRevealScene(g, t, lv, fin = 0) {
  g.save();
  // the room: plaster wall, a tall window full of sunshower light, the sill
  fillAll(g, '#8E6A5B');
  plane(g, rect(-9000, -17000, 18000, 17000), '#E9C2B8');
  g.save(); g.beginPath(); g.rect(-9000, -17000, 18000, 17000); g.clip();
  sunRays(g, 7000, -16000, 30000, t, '#FBF0C8', .55);
  rainbow(g, -1500, 4000, 13000, 1, .55);
  rain(g, CAM, t, .35, '#FBF6EA');
  g.restore();
  for (const x of [-9000, 0, 9000]) shape(g, rect(x - 260, -17000, 520, 17000), { fill: CREAM, line: 6, seed: 3000 + x, grain: .3 });
  shape(g, rect(-9000, -8800, 18000, 420), { fill: CREAM, line: 6, seed: 3004, grain: .3 });
  shape(g, rect(-16000, 150, 32000, 1100), { fill: CREAM, line: 6, seed: 3010, grain: .4, shade: [{ pts: rect(-16000, 600, 32000, 700), color: '#E6D8BC', alpha: 1 }] });
  // a plant in a pot
  for (let i = 0; i < 7; i++) shape(g, xform(kidney(0, 0, 700, 0), 4700 + (i - 3) * 380, -1900 - (3 - Math.abs(i - 3)) * 350, (i - 3) * .35 - 1.57, 1, .45), { fill: i % 2 ? PAL.avocado : '#7E8538', line: 5, seed: 3030 + i, grain: .3 });
  shape(g, [[3800, 150], [5600, 150], [5300, -1300], [4100, -1300]], { fill: PAL.coral, line: 6, seed: 3020, grain: .4, shade: [{ pts: rect(4900, -1400, 800, 1600), color: PAL.coralD, alpha: .5 }] });
  facadeHouseOnly(g, t);
  // mist drifting through the sunbeam
  const R = rng(77);
  g.save(); g.globalAlpha = .4; g.fillStyle = '#FBF6EA';
  for (let i = 0; i < 70; i++) { const x = 3800 - R() * 6000, y = -5200 + R() * 3600 + Math.sin(twos(t) * 2 + i) * 60; g.beginPath(); g.arc(x, y, 30 + R() * 50, 0, TAU); g.fill(); }
  g.restore();
  // the two figures held together; fin lowers them onto the sill
  const lift = lerp(2150, 150, ss(fin)), mk = who => ({ ...(who === 'him' ? HIM.reach : HER.reach), who, x: who === 'him' ? -118 : 118, y: -lift + 150, s: 1, dir: who === 'him' ? 1 : -1, face: 'happy', shadow: fin > .95,
    legs: fin > .95 ? undefined : [{ a: 1.75, k: .3 }, { a: 1.4, k: .4 }], flare: .6,
    prop: who === 'him' ? { kind: 'umb', hand: 'B', r: 210, len: 280, rot: -1.9 } : { kind: 'para', hand: 'B', r: 200, len: 260, rot: -1.25 } });
  const A = mk('him'), B = mk('her');
  drawPerson(g, A); drawPerson(g, B);
  star(g, 0, A.y - 545, 60, { n: 8, inner: .4, fill: '#FBF6EA', rot: twos(t), seed: 2500 });
  // two old hands hold the figures by their umbrella and parasol tips, like puppets: his (tweed) from the left, hers (lavender, a ring) from the right
  const ca = canopyWorld(A), cb = canopyWorld(B), away = ss(seg(fin, .75, 1));
  oldHand(g, ca[0] - 40 - away * 2500, ca[1] - 140 - away * 2500, 0.95, 1, { sleeve: '#7B4B2E', cuff: '#A8704A', seed: 3100 });
  oldHand(g, cb[0] + 40 + away * 2500, cb[1] - 140 - away * 2500, Math.PI - 0.95, 1, { sleeve: '#6E4A6B', cuff: '#8E6A8B', seed: 3200, ring: true, flip: -1 });
  // after setting them down, the two old hands find each other above them
  if (fin > .8) {
    const k = ss(seg(fin, .8, 1));
    oldHand(g, lerp(-5000, -380, k), -3400, 0.1, 1, { sleeve: '#7B4B2E', cuff: '#A8704A', seed: 3300 });
    oldHand(g, lerp(5000, 380, k), -3400, Math.PI - 0.1, 1, { sleeve: '#6E4A6B', cuff: '#8E6A8B', seed: 3400, ring: true, flip: -1 });
    if (k > .97) shape(g, heartPts(0, -3800, 160), { fill: PAL.coral, line: 5, seed: 3500, alpha: seg(fin, .97, 1) });
  }
  g.restore();
}
function facadeHouseOnly(g, t) {
  const roof = [[-1000, -1000], [0, -1620], [1000, -1000], [920, -950], [0, -1500], [-920, -950]];
  shape(g, [[-860, 150], [-860, -1000], [0, -1520], [860, -1000], [860, 150]], { fill: CREAM, line: 5, seed: 803, grain: .35, shade: [{ pts: [[300, -1300], [900, -1300], [900, 150], [380, 150]], color: '#E6D8BC', alpha: .8 }] });
  shape(g, roof, { fill: WOODD, line: 5, seed: 804, grain: .4 });
  const zz = []; for (let i = 0; i <= 24; i++) zz.push([-860 + i * 1720 / 24, -960 + (i % 2) * 40]); ink(g, zz, 5, { seed: 830, color: WOOD });
  shape(g, rect(-1000, 0, 2000, 150), { fill: WOOD, line: 5, seed: 805, grain: .4 });
  dial(g, 0, -760, 170, 0, t, .3);
  for (const who of ['him', 'her']) { const x = DOOR[who]; shape(g, archPts(x, DOOR.w + 70, DOOR.h + 35), { fill: WOOD, line: 5, seed: 840, grain: .4 }); shape(g, archPts(x, DOOR.w, DOOR.h), { fill: '#2B2420', line: 4, seed: 841, grain: .2 }); }
  hearts(g, 650, -380, 12, t);
  // the catgut string: the real "cord" behind the roof
  const pts = []; for (let i = 0; i <= 60; i++) { const u = i / 60; pts.push([30 + Math.sin(u * 50) * 10, -1500 - u * 1600]); } ink(g, pts, 5, { color: '#E6D8BC', seed: 990, taper: false });
}
K.final = (g, sh, u, t, draw) => {
  const f = { x: 0, y: -1600, r: 900 };
  if (!draw) return f;
  const fin = seg(t, 179.05, 181.3);
  drawRevealScene(g, t, 1, fin);
  return f;
};

// ---------------------------------------------------------------- render
let CTX = null;
export function renderFilm(g, t) {
  CTX = g; setClock(t);
  const sh = SH.find(s => t >= s.t0 - 1e-6 && t < s.t1) || SH[SH.length - 1];
  const u = clamp((t - sh.t0) / Math.max(1e-3, sh.t1 - sh.t0 - 1 / 24));
  const fn = K[sh.base];
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = PAL.paper; g.fillRect(0, 0, W, H);
  // focal first (camera), then draw
  VIEW.lw = 1; VIEW.rg = 1;
  const focal = fn(g, sh, u, t, false);
  const cam = camFor(sh, u, focal); CAM = cam; apply(g, cam);
  fn(g, sh, u, t, true);
  g.setTransform(1, 0, 0, 1, 0, 0);
  // final iris-out onto the two figures
  if (sh.base === 'final') {
    const ir = lerp(1300, 0, ss(seg(t, 181.45, 182.38)));
    if (ir < 1290) { g.save(); g.fillStyle = PAL.ink; g.beginPath(); g.rect(0, 0, W, H); const fx = CAM.sx + (0 - CAM.fx) * CAM.k, fy = CAM.sy + (-300 - CAM.fy) * CAM.k; g.arc(fx, fy, Math.max(0, ir), 0, TAU, true); g.fill(); g.restore(); }
  }
  paperFinish(g, W, H, 1);
}
export function events() { return SH.map(s => ({ t: s.t0, kind: s.kind })); }
