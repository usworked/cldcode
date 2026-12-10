// FIVE — a 16-beat (105 BPM) palette-knife loop. One painted room, five skies, one young man
// pulled between a glowing desk and his prayer mat. Everything is repainted from strokes each frame.
import { Impasto, Strokes, KNIFE, BRUSH, DAB, LINE, hex, mixc, shade } from './engine/impasto.js';
import { Ref, paintRef } from './engine/plate.js';
import { P, E as ELL, lin, rad, lerp, clamp, ss, seg, eo, eio, hash } from './common.js';

export const BPM = 105, BT = 60 / BPM, BEATS = 16, DUR = BEATS * BT;
export const SEGS = [
  { id: 'fajr', name: 'FAJR', b: 0 }, { id: 'dhuhr', name: 'DHUHR', b: 3 }, { id: 'asr', name: 'ASR', b: 6 },
  { id: 'maghrib', name: 'MAGHRIB', b: 9 }, { id: 'isha', name: 'ISHA', b: 13 },
];
const SW = 2000, SH = 1130, GY = 1005, FH = 430;          // scene size, ground line, figure height
const WIN = { x: 270, y: 290, w: 400, h: 360 };
const DESK_Y = 837, HINGE = [1290, 832], LID = 100, MAT_X = 745, CHAIR_X = 1110;
const NEVER = 1e6;
const bt = b => b * BT;

// -------------------------------------------------------------- reference illustrations
const skyline = (c, base, w) => {              // low rooftops, a dome and a minaret, shared by every sky
  c.moveTo(0, base); c.lineTo(0, 330); c.lineTo(60, 330); c.lineTo(60, 300); c.lineTo(120, 300); c.lineTo(120, 345);
  c.lineTo(150, 345); c.bezierCurveTo(152, 285, 238, 285, 240, 345); c.lineTo(262, 345);
  c.lineTo(262, 210); c.lineTo(270, 190); c.lineTo(278, 210); c.lineTo(278, 345);
  c.lineTo(310, 345); c.lineTo(310, 318); c.lineTo(360, 318); c.lineTo(360, 335); c.lineTo(w, 335); c.lineTo(w, base); c.closePath();
};
const SKY = {
  fajr: { g: [[0, '#1a1f4a'], [.55, '#463c72'], [.85, '#b9737c'], [1, '#e0a184']], city: '#151830', stars: 7 },
  dhuhr: { g: [[0, '#2f68c0'], [.7, '#8fbbe8'], [1, '#d6e6f2']], city: '#8c7c68', clouds: '#f4f1ea' },
  asr: { g: [[0, '#c98a3e'], [.6, '#eab567'], [1, '#f6dc9a']], city: '#6e4e34', sun: [300, 215, 34, '#fff1c4'] },
  maghrib: { g: [[0, '#4a2552'], [.45, '#b8402e'], [.8, '#ef8a36'], [1, '#f7b456']], city: '#24121a', sun: [190, 340, 46, '#ffd77e'] },
  isha: { g: [[0, '#080b22'], [1, '#1b2448']], city: '#06070f', stars: 12, moon: true, lit: true },
};
function buildSky(id, seed) {
  const s = SKY[id], R = new Ref(WIN.w, WIN.h, 1), W = WIN.w, H = WIN.h;
  R.fill(P([[0, 0], [W, 0], [W, H], [0, H]]), lin(0, 0, 0, H, s.g), { dir: 0, fallback: 0, group: 'sky', maxR: 26, detail: 1.4 });
  if (s.clouds) {
    R.fill(ELL(110, 120, 90, 26), s.clouds, { dir: 0, group: 'cl1', maxR: 10 });
    R.fill(ELL(300, 70, 70, 20), s.clouds, { dir: 0, group: 'cl2', maxR: 10 });
  }
  if (s.sun) R.fill(ELL(s.sun[0], s.sun[1], s.sun[2], s.sun[2]), s.sun[3], { dir: { radial: [s.sun[0], s.sun[1]], off: 90 }, group: 'sun', maxR: 7, detail: .6 });
  if (s.moon) {
    R.fill(ELL(300, 100, 30, 30), '#f2ead0', { dir: 60, group: 'moon', maxR: 6, detail: .6 });
    R.fill(ELL(314, 92, 27, 27), '#0b0f2a', { dir: 60, group: 'moon2', maxR: 6, detail: .6 });
  }
  for (let i = 0; i < (s.stars || 0); i++) R.fill(ELL(20 + hash(i * 3.1) * 360, 15 + hash(i * 7.7) * 200, 3, 3), '#e9e2c8', { group: 'st' + i, maxR: 2, type: DAB });
  R.fill(c => skyline(c, H, W), s.city, { dir: 90, group: 'city', maxR: 9, detail: .8 });
  if (s.lit) [[80, 315], [200, 360], [330, 345], [30, 360], [130, 375]].forEach(([x, y], i) => R.fill(P([[x, y], [x + 9, y], [x + 9, y + 11], [x, y + 11]]), '#e8b25a', { group: 'lw' + i, maxR: 3 }));
  const st = paintRef(R, { R: [26, 13, 6.5, 3.2], T: 13, seed, app: (x, y, lv) => (x / W) * .26 + (1 - y / H) * .05 + lv * .035 });
  return { strokes: st, ref: R };
}

function buildRoom() {
  const R = new Ref(SW, SH, 1);
  // wall with the window cut out (evenodd)
  R.fill(c => { c.rect(0, 0, SW, 770); c.rect(WIN.x, WIN.y, WIN.w, WIN.h); }, lin(0, 0, SW, 0, [[0, '#7b7069'], [.45, '#6a605c'], [1, '#4d4548']]), { dir: 90, fallback: 90, group: 'wall', maxR: 36, detail: 1.6, rule: 'evenodd' });
  R.fill(P([[0, 758], [SW, 758], [SW, 776], [0, 776]]), '#2e2626', { dir: 0, group: 'skirt', maxR: 6 });
  R.fill(P([[0, 776], [SW, 776], [SW, SH], [0, SH]]), lin(0, 776, 0, SH, [[0, '#5e4636'], [1, '#33261f']]), { dir: 0, fallback: 0, group: 'floor', maxR: 30, detail: 1.5 });
  // curtain + window frame, sill
  R.fill(P([[692, 250], [770, 250], [782, 770], [688, 770]]), lin(688, 0, 782, 0, [[0, '#5d7774'], [1, '#3b4f50']]), { dir: 90, group: 'curt', maxR: 12 });
  const fr = '#d9cfbd';
  R.fill(c => { c.rect(WIN.x - 18, WIN.y - 18, WIN.w + 36, WIN.h + 36); c.rect(WIN.x, WIN.y, WIN.w, WIN.h); }, fr, { dir: 90, group: 'frame', maxR: 7, rule: 'evenodd' });
  R.fill(P([[WIN.x + WIN.w / 2 - 7, WIN.y], [WIN.x + WIN.w / 2 + 7, WIN.y], [WIN.x + WIN.w / 2 + 7, WIN.y + WIN.h], [WIN.x + WIN.w / 2 - 7, WIN.y + WIN.h]]), fr, { dir: 90, group: 'mull', maxR: 5 });
  R.fill(P([[WIN.x, WIN.y + 165], [WIN.x + WIN.w, WIN.y + 165], [WIN.x + WIN.w, WIN.y + 179], [WIN.x, WIN.y + 179]]), fr, { dir: 0, group: 'tran', maxR: 5 });
  R.fill(P([[WIN.x - 34, WIN.y + WIN.h + 18], [WIN.x + WIN.w + 34, WIN.y + WIN.h + 18], [WIN.x + WIN.w + 24, WIN.y + WIN.h + 40], [WIN.x - 24, WIN.y + WIN.h + 40]]), '#e6dccb', { dir: 0, group: 'sill', maxR: 6 });
  // wall clock (hands are painted live)
  R.fill(ELL(1420, 360, 62, 62), '#2a2224', { dir: { radial: [1420, 360], off: 90 }, group: 'clk0', maxR: 6 });
  R.fill(ELL(1420, 360, 52, 52), '#ece2cc', { dir: { radial: [1420, 360], off: 90 }, group: 'clk', maxR: 9 });
  // a small shelf with books
  R.fill(P([[1600, 470], [1840, 470], [1840, 484], [1600, 484]]), '#4a3428', { dir: 0, group: 'shelf', maxR: 5 });
  [['#7b3b2e', 26, 82], ['#3e5a6e', 20, 70], ['#c0a060', 30, 90], ['#5a6a3a', 22, 76]].reduce((x, [c, w, h], i) => { R.fill(P([[x, 470 - h], [x + w, 470 - h], [x + w, 470], [x, 470]]), c, { dir: 90, group: 'bk' + i, maxR: 5 }); return x + w + 4; }, 1620);
  // desk
  R.fill(P([[1150, DESK_Y], [1680, DESK_Y], [1680, DESK_Y + 24], [1150, DESK_Y + 24]]), lin(0, DESK_Y, 0, DESK_Y + 24, [[0, '#9a6a44'], [1, '#6a452c']]), { dir: 0, group: 'desk', maxR: 8 });
  for (const x of [1170, 1636]) R.fill(P([[x, DESK_Y + 24], [x + 22, DESK_Y + 24], [x + 22, 985], [x, 985]]), '#4e3322', { dir: 90, group: 'leg' + x, maxR: 6 });
  R.tint(ELL(1410, 990, 300, 26), rad(1410, 990, 10, 300, [[0, 'rgba(10,6,6,.45)'], [1, 'rgba(10,6,6,0)']]));
  // chair (he sits facing right)
  R.fill(P([[1040, 680], [1056, 680], [1060, 1004], [1046, 1004]]), '#2f2422', { dir: 90, group: 'cback', maxR: 5 });
  R.fill(P([[1046, 885], [1170, 885], [1170, 902], [1046, 902]]), '#3e302c', { dir: 0, group: 'cseat', maxR: 5 });
  R.fill(P([[1150, 902], [1164, 902], [1164, 1004], [1150, 1004]]), '#2a201e', { dir: 90, group: 'cleg', maxR: 4 });
  // prayer mat: the one fully saturated object (gold border, madder field, arch at the head end)
  R.fill(P([[322, 968], [852, 968], [884, 1040], [292, 1040]]), '#cc9a34', { dir: 0, group: 'mgold', maxR: 6, detail: .7 });
  R.fill(P([[340, 975], [836, 975], [862, 1033], [312, 1033]]), lin(0, 975, 0, 1033, [[0, '#b3222c'], [1, '#86151f']]), { dir: 0, group: 'mred', maxR: 9, detail: .8 });
  R.fill(c => { c.moveTo(352, 1028); c.lineTo(366, 990); c.quadraticCurveTo(392, 972, 420, 990); c.lineTo(428, 1028); c.closePath(); }, '#1f5a4a', { dir: 90, group: 'march', maxR: 4, detail: .6 });
  R.fill(P([[470, 978], [474, 978], [470, 1030], [466, 1030]]), '#d8a940', { dir: 90, group: 'mline', maxR: 3 });
  const st = paintRef(R, { R: [40, 20, 10, 5, 2.6], T: 13, seed: 3 });
  return { strokes: st, ref: R };
}

// -------------------------------------------------------------- the figure (rebuilt each frame from fixed seeds)
const POSE = {
  SIT: { hx: 0, hy: -.27, tor: .25, head: .1, th: 1.57, sh: .05, ua: .5, fa: 1.7, ua2: .55, fa2: 1.75 },
  SLUMP: { hx: 0, hy: -.27, tor: 1.0, head: .4, th: 1.57, sh: .05, ua: 1.6, fa: 1.57, ua2: 1.55, fa2: 1.6 },
  JOLT: { hx: 0, hy: -.28, tor: -.08, head: -.2, th: 1.57, sh: .05, ua: .3, fa: .9, ua2: .3, fa2: .9 },
  PHONE: { hx: 0, hy: -.27, tor: .12, head: .45, th: 1.57, sh: .05, ua: .35, fa: 2.5, ua2: .4, fa2: 2.45 },
  ANTIC: { hx: .02, hy: -.25, tor: .55, head: 0, th: 1.3, sh: -.1, ua: .3, fa: .6, ua2: .3, fa2: .6 },
  STEP: { hx: 0, hy: -.49, tor: .08, head: 0, th: .38, sh: .1, th2: -.32, sh2: -.25, ua: -.25, fa: -.1, ua2: .3, fa2: .5 },
  STAND: { hx: 0, hy: -.5, tor: 0, head: .08, th: 0, sh: 0, ua: .2, fa: 2.5, ua2: .25, fa2: 2.4 },
  RUKU: { hx: -.05, hy: -.5, tor: 1.45, head: .1, th: -.1, sh: .05, ua: -.87, fa: -.87, ua2: -.8, fa2: -.8 },
  SUJ: { hx: -.06, hy: -.24, tor: 1.95, head: .2, th: .25, sh: -1.45, ua: .9, fa: 1.57, ua2: .95, fa2: 1.57 },
  JALSA: { hx: -.08, hy: -.21, tor: .05, head: .05, th: .785, sh: -1.5, ua: .2, fa: 1.3, ua2: .25, fa2: 1.25 },
};
const at = (k, o = {}) => ({ ...POSE[k], ...o });
const mixPose = (A, B, k) => { const o = {}; for (const key of new Set([...Object.keys(A), ...Object.keys(B)])) { const a = A[key] ?? A[key.replace('2', '')] ?? 0, b = B[key] ?? B[key.replace('2', '')] ?? 0; o[key] = lerp(a, b, k); } return o; };
// keyframes: [beat, {x, f, pose..., look, headF}, ease]
function track(b, ks) {
  if (b <= ks[0][0]) return ks[0][1];
  for (let i = 0; i < ks.length - 1; i++) { const [b0, A, e] = ks[i], [b1, Bv] = ks[i + 1]; if (b < b1) return mixPose(A, Bv, (e || eio)((b - b0) / (b1 - b0))); }
  return ks[ks.length - 1][1];
}
const SKIN = hex('#9b6a4c'), SHIRT = hex('#dccca6'), TROU = hex('#2a2c38'), HAIR = hex('#191314');
function man(out, s, { glow = 0 } = {}) {
  const f = s.f, H = FH, x = s.x, y = GY;
  const fd = Math.abs(f) < .12 ? Math.sign(f || 1) * .12 : f;           // never a zero-width turn
  const up = a => [fd * Math.sin(a), -Math.cos(a)], dn = a => [fd * Math.sin(a), Math.cos(a)];
  const add = (p, d, l) => [p[0] + d[0] * l * H, p[1] + d[1] * l * H];
  const hip = [x + fd * s.hx * H, y + s.hy * H];
  const sho = add(hip, up(s.tor), .32);
  const headC = add(sho, up(s.tor + s.head), .115);
  const legs = [[s.th2 ?? s.th, s.sh2 ?? s.sh, .72, 11], [s.th, s.sh, 1, 21]];
  const arm = (ua, fa) => { const e = add(sho, dn(ua), .17); return [e, add(e, dn(fa), .16)]; };
  let near = arm(s.ua, s.fa); const far = arm(s.ua2, s.fa2);
  if (s.ik) near = ik(sho, s.ik, .17 * H, .16 * H, fd);
  const seg2 = (a, b, w, c, seed, o = {}) => out.push({ x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, ang: Math.atan2(b[1] - a[1], b[0] - a[0]), len: Math.hypot(b[0] - a[0], b[1] - a[1]) + w * .5, wid: w, c, c2: shade(c, .86), seed, type: KNIFE, hgt: 1.1, ...o });
  const lightSide = -1;   // the window is on the left
  // far arm, far leg
  seg2(sho, far[0], H * .062, shade(SHIRT, .62), 3); seg2(far[0], far[1], H * .052, shade(SHIRT, .6), 4);
  out.push({ x: far[1][0], y: far[1][1], len: H * .045, wid: H * .04, c: shade(SKIN, .7), seed: 5, type: DAB });
  for (const [th, sh, k, sd] of legs) {
    const knee = add(hip, dn(th), .25), ank = add(knee, dn(sh), .25);
    seg2(hip, knee, H * .088, shade(TROU, k * 1.15), sd); seg2(knee, ank, H * .072, shade(TROU, k * 1.05), sd + 1);
    const fa = Math.atan2(dn(sh)[1], dn(sh)[0]) - fd * Math.PI / 2 * Math.sign(Math.cos(sh) + .001);
    out.push({ x: ank[0] + Math.cos(fa) * H * .035, y: ank[1] + Math.sin(fa) * H * .035, ang: fa, len: H * .1, wid: H * .036, c: shade(hex('#ece6da'), k), seed: sd + 2, type: DAB });
  }
  // torso (long sand shirt) + lit edge on the window side
  const tc = [(hip[0] + sho[0]) / 2, (hip[1] + sho[1]) / 2], ta = Math.atan2(sho[1] - hip[1], sho[0] - hip[0]);
  out.push({ x: tc[0] - Math.cos(ta) * H * .03, y: tc[1] - Math.sin(ta) * H * .03, ang: ta, len: H * .42, wid: H * .17, c: SHIRT, c2: shade(SHIRT, .82), seed: 30, type: KNIFE, taper: -.25, hgt: 1.2 });
  const nx = -Math.sin(ta), ny = Math.cos(ta), sd = Math.sign(nx * lightSide || 1);
  out.push({ x: tc[0] + nx * sd * H * .06, y: tc[1] + ny * sd * H * .06, ang: ta, len: H * .34, wid: H * .035, c: hex('#f6ecd2'), seed: 31, type: KNIFE, alpha: .85 });
  out.push({ x: sho[0], y: sho[1], len: H * .1, wid: H * .085, c: shade(SHIRT, 1.04), seed: 32, type: DAB });
  // head: skin, hair, beard; look turns the face toward the camera (1) or away (-1)
  const hf = s.headF ?? fd, look = s.look || 0, face = hf * (1 - Math.abs(look) * .75);
  out.push({ x: headC[0], y: headC[1], len: H * .1, wid: H * .122, ang: s.tor * fd * .3, c: SKIN, c2: shade(SKIN, .82), seed: 40, type: DAB, hgt: 1.2 });
  out.push({ x: headC[0] - face * H * .022, y: headC[1] - H * .036, len: H * .1, wid: H * .062, ang: s.tor * fd * .3, c: HAIR, seed: 41, type: DAB });
  out.push({ x: headC[0] + face * H * .012, y: headC[1] + H * .03, len: H * .07 + Math.abs(look) * H * .02, wid: H * .042, c: hex('#221819'), seed: 42, type: DAB });
  if (look < .4) out.push({ x: headC[0] + face * H * .048, y: headC[1] - H * .004, len: H * .02, wid: H * .018, c: shade(SKIN, 1.12), seed: 43, type: DAB });   // nose tip in profile
  if (look > .3) for (const k of [-1, 1]) out.push({ x: headC[0] + k * H * .02, y: headC[1] - H * .008, len: H * .012, wid: H * .01, c: hex('#1a1214'), seed: 44 + k, type: DAB });
  if (false) out.push({ x: headC[0] + fd * H * .05, y: headC[1], len: H * .09, wid: H * .1, c: hex('#9fe6ff'), seed: 47, type: DAB, alpha: .28 * glow });
  // near arm on top
  seg2(sho, near[0], H * .066, shade(SHIRT, 1.02), 50); seg2(near[0], near[1], H * .056, shade(SHIRT, .98), 51);
  out.push({ x: near[1][0], y: near[1][1], len: H * .048, wid: H * .042, c: SKIN, seed: 52, type: DAB });
  return { hand: near[1], head: headC, far: far[1] };
}
function ik(s, t, l1, l2, f) {
  const dx = t[0] - s[0], dy = t[1] - s[1], d = Math.min(Math.hypot(dx, dy), l1 + l2 - .5);
  const a = Math.atan2(dy, dx), c = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1), b = Math.acos(c) * (f > 0 ? 1 : -1);
  const e = [s[0] + Math.cos(a + b) * l1, s[1] + Math.sin(a + b) * l1];
  return [e, [s[0] + Math.cos(a) * d, s[1] + Math.sin(a) * d]];
}

// -------------------------------------------------------------- the five takes of the same struggle
const DESK = (k, o = {}) => ({ x: CHAIR_X, f: 1, ...at(k), ...o });
const MAT = (k, o = {}) => ({ x: MAT_X, f: -1, ...at(k), ...o });
function breakAway(b0) {          // from the desk to sujood: anticipation → step/turn → stand → ruku → sujood (lands on b0+1.35)
  return [[b0, { x: CHAIR_X + 8, f: 1, ...at('ANTIC') }],
    [b0 + .25, { x: 930, f: 0, ...at('STEP') }, x => x],
    [b0 + .5, MAT('STAND')], [b0 + .72, MAT('STAND')], [b0 + .97, MAT('RUKU')], [b0 + 1.1, MAT('RUKU')],
    [b0 + 1.35, MAT('SUJ'), eo]];
}
const TRACK = {
  fajr: [[0, DESK('SLUMP')], [.95, DESK('SLUMP'), eo], [1.12, DESK('JOLT')], ...breakAway(1.15), [3, MAT('SUJ')]],
  dhuhr: [[0, DESK('SIT')], [.95, DESK('SIT')], ...breakAway(1.15), [3, MAT('SUJ')]],
  asr: [[0, DESK('PHONE')], [.95, DESK('PHONE')], ...breakAway(1.15), [3, MAT('SUJ')]],
  maghrib: [[0, DESK('SIT')], [1.0, DESK('SIT')], [1.5, DESK('SIT', { tor: .45, head: .05 })],
    [1.85, DESK('SIT', { tor: .3, head: -.15, headF: -1 })], [2.2, DESK('SIT', { tor: .3, head: -.15, headF: -1 })],
    [2.4, DESK('SIT', { tor: .6, head: .2, headF: 1 })], [2.5, DESK('SIT', { tor: .7, head: .25 })],
    ...breakAway(2.65)],
  isha: [[0, MAT('SUJ')], [1.35, MAT('SUJ')], [1.8, MAT('JALSA'), eo], [2.2, MAT('JALSA')], [2.42, MAT('JALSA', { look: 1 })], [2.55, MAT('JALSA', { look: 1 })],
    [2.78, MAT('JALSA', { look: -1 })], [2.9, MAT('JALSA', { look: -1 })], [3, MAT('JALSA')]],
};
// camera per take: [beat, [x, y, zoom], ease]
const CAM = {
  fajr: [[0, [985, 700, 1.28], x => x], [3, [985, 705, 1.34]]],
  dhuhr: [[0, [1330, 690, 1.5], x => x], [.98, [1300, 690, 1.52]], [1.25, [660, 720, 1.5], eo], [3, [640, 730, 1.55]]],
  asr: [[0, [560, 840, 1.9], x => x], [1.6, [575, 830, 1.9]], [2.5, [600, 800, 1.75]], [3, [500, 520, 1.55], eio]],
  maghrib: [[0, [1240, 790, 1.8], x => x], [1.0, [1245, 785, 1.86]], [2.5, [1255, 760, 2.3], x => x * x], [2.62, [990, 700, 1.36], eo], [4, [985, 706, 1.33]]],
  isha: [[0, [985, 706, 1.33], x => x], [3, [985, 700, 1.28]]],
};
const keyv = (b, ks) => { if (b <= ks[0][0]) return ks[0][1]; for (let i = 0; i < ks.length - 1; i++) { const [b0, v0, e] = ks[i], [b1, v1] = ks[i + 1]; if (b < b1) { const k = (e || eio)((b - b0) / (b1 - b0)); return v0.map((v, j) => lerp(v, v1[j], k)); } } return ks[ks.length - 1][1]; };
const GRADE = {
  fajr: { gain: [.82, .87, 1.04], lift: [.02, .02, .05], expo: .95, sat: .9, light: [-.7, -.3, .6] },
  dhuhr: { gain: [1.04, 1.03, 1.0], lift: [.01, .01, .02], expo: 1.04, sat: 1.0, light: [-.3, -.8, .7] },
  asr: { gain: [1.08, .98, .82], lift: [.03, .02, .0], expo: 1.02, sat: 1.05, light: [-.8, -.35, .5] },
  maghrib: { gain: [1.1, .86, .76], lift: [.04, .01, .02], expo: .98, sat: 1.08, light: [-.9, -.15, .4] },
  isha: { gain: [.68, .74, .96], lift: [.015, .02, .06], expo: .95, sat: .85, light: [-.6, -.5, .6] },
};
const FLOOR = {     // light thrown from the window: quad near/far + colour/alpha
  fajr: { c: '#8d93c8', a: .16, q: [[300, 790], [660, 790], [770, 900], [370, 900]] },
  dhuhr: { c: '#fff0d0', a: .32, q: [[290, 786], [660, 786], [690, 860], [300, 860]] },
  asr: { c: '#ffc96a', a: .36, q: [[300, 786], [660, 786], [960, 1030], [520, 1030]] },
  maghrib: { c: '#ff7d4a', a: .38, q: [[310, 786], [660, 786], [1300, 1000], [860, 1000]] },
  isha: { c: '#7f8fd0', a: .1, q: [[310, 790], [660, 790], [710, 880], [370, 880]] },
};
const CLOCK = { fajr: 5 + 10 / 60, dhuhr: 12 + 40 / 60, asr: 15 + 50 / 60, maghrib: 18 + 5 / 60, isha: 20 + 30 / 60 };
const LIDS = { fajr: 0, dhuhr: 1.95, asr: 0, maghrib: 1.95, isha: 0 };

// -------------------------------------------------------------- render
let E, dyn, room, skies = {}, row, spans = [];
export async function setup(canvas) {
  await document.fonts.load('500 40px "Cormorant SC"');
  E = new Impasto(canvas); dyn = new Strokes(4096);
  const up = (built, w, h) => ({ b: E.batch(built.strokes.data()), tex: E.texture(built.ref.ctx.canvas), w, h });
  room = up(buildRoom(), SW, SH);
  SEGS.forEach((s, i) => { skies[s.id] = up(buildSky(s.id, 11 + i), WIN.w, WIN.h); });
  row = document.createElement('div');
  row.style.cssText = 'position:fixed;right:64px;bottom:46px;font-family:"Cormorant SC",serif;font-size:34px;letter-spacing:.14em;color:rgba(240,230,210,.42);text-shadow:0 2px 8px rgba(0,0,0,.6)';
  SEGS.forEach((s, i) => { const sp = document.createElement('span'); sp.textContent = s.name; spans.push(sp); row.appendChild(sp); if (i < 4) row.appendChild(Object.assign(document.createElement('span'), { textContent: ' · ' })); });
  document.body.appendChild(row);
  window.DUR = DUR;
  window.EV = events();
  window.TEXTS = () => [{ id: 'row', text: SEGS.map(s => s.name).join(' · '), x0: 960, y0: 1000, x1: 1856, y1: 1040 }];
  return frame;
}
const segAt = b => { let k = 0; SEGS.forEach((s, i) => { if (b >= s.b) k = i; }); return k; };

function frame(t) {
  t = ((t % DUR) + DUR) % DUR;
  const b = t / BT, k = segAt(b), S = SEGS[k], prev = SEGS[(k + 4) % 5], lb = b - S.b, tk = bt(S.b);
  const sweep = seg(t, tk, tk + .42);                    // the knife re-lays the window
  const [cx, cy, cz] = keyv(lb, CAM[S.id]);
  const cam = { x: cx, y: cy, zoom: cz };
  const G0 = GRADE[prev.id], G1 = GRADE[S.id], gk = ss(sweep);
  const post = { gain: mixc(G0.gain, G1.gain, gk), lift: mixc(G0.lift, G1.lift, gk), expo: lerp(G0.expo, G1.expo, gk), sat: lerp(G0.sat, G1.sat, gk), light: mixc(G0.light, G1.light, gk), vig: .3, spec: .22, shin: 26, contrast: 1.05 };
  E.begin([.36, .3, .26]);
  // window sky: previous sky, then the new one laid over by the knife
  const skyM = [1, 0, 0, 1, WIN.x, WIN.y];
  if (sweep < 1) { E.under(skies[prev.id].tex, WIN.w, WIN.h, { M: skyM, cam, grey: 0 }); E.draw(skies[prev.id].b, { M: skyM, cam, t, grey: 0 }); }
  const sk = skies[S.id];
  E.under(sk.tex, WIN.w, WIN.h, { M: skyM, cam, grey: 0, alpha: seg(t, tk + .2, tk + .42) });
  E.draw(sk.b, { M: skyM, cam, t, grey: 0, appear: tk, appDur: .12 });
  // the room
  E.under(room.tex, SW, SH, { cam, grey: 0 });
  E.draw(room.b, { cam, t, grey: 0 });
  // window light on the floor: stacked horizontal knife dabs, broken
  const F0 = FLOOR[prev.id], F1 = FLOOR[S.id];
  floorLight(F1, 1 - (1 - gk) * 1, t, 100 + k);
  if (gk < 1) floorLight(F0, 1 - gk, t, 100 + (k + 4) % 5);
  flush({ cam, t, run: .6 });
  // clock hands
  const hr = lerp(CLOCK[prev.id] + (prev.id === 'isha' ? -24 : 0), CLOCK[S.id], eo(sweep));
  const hand = (a, l, w, sd) => dyn.push({ x: 1420 + Math.sin(a) * l / 2, y: 360 - Math.cos(a) * l / 2, ang: a - Math.PI / 2, len: l, wid: w, c: hex('#241c1e'), seed: sd, type: KNIFE });
  hand(hr / 12 * Math.PI * 2, 30, 7, 1); hand((hr % 1) * Math.PI * 2, 44, 5, 2);
  // laptop + phone
  let lid = LIDS[S.id];
  if (S.id === 'maghrib') lid = lerp(1.95, 0, eio(seg(lb, 2.3, 2.5)));
  const glowOn = lid > .3 ? 1 : 0;
  laptop(lid);
  const st = track(lb, TRACK[S.id]);
  if (S.id === 'maghrib' && lb > 1.0 && lb < 2.55) {                // his hand finds the lid and hesitates there
    const ld = [-Math.cos(lid), -Math.sin(lid)], top = [HINGE[0] + ld[0] * LID * .92, HINGE[1] + ld[1] * LID * .92];
    const w = ss(seg(lb, 1.0, 1.5)) * (1 - ss(seg(lb, 2.5, 2.6)));
    if (w > 0) st.ik = [lerp(1247, top[0], w), lerp(811, top[1], w)];
  }
  if (glowOn && st.x > 1000) {
    const g = glowOn * (S.id === 'dhuhr' || S.id === 'maghrib' ? 1 : 0);
    if (false) dyn.push({ x: HINGE[0] - 40, y: HINGE[1] - 60, len: 150, wid: 120, c: hex('#8fdcff'), seed: 70, type: DAB, alpha: .12 });
  }
  flush({ cam, t, run: .3 });
  // the phone: buzzing on the desk at Fajr, in his hands at Asr
  const typing = (S.id === 'dhuhr' && lb < 1.1) || (S.id === 'maghrib' && lb < 1.0);
  if (typing) { const ph = (b * 2) % 1; st.fa += Math.sin(ph * Math.PI * 2) * .06; st.fa2 -= Math.sin(ph * Math.PI * 2) * .06; }
  const body = man(dyn, st, { glow: (typing ? 1 : 0) });
  if (S.id === 'fajr') { const buzz = lb > .95 && lb < 1.6 ? Math.sin(t * 90) * 3 : 0; phone(1440 + buzz, DESK_Y - 4, 0, lb > .95 && lb < 1.6); }
  else if (S.id === 'asr') { if (lb < 1.15) phone(body.hand[0] + 4, body.hand[1] - 6, -1.2, true); else phone(1440, DESK_Y - 4, 0, false); }
  else phone(1440, DESK_Y - 4, 0, false);
  flush({ cam, t, run: 0 });
  E.finish(post);
  spans.forEach((sp, i) => { const on = i === k; sp.style.color = on ? '#f3c869' : ''; });
}
function flush(o) { if (dyn.n) E.drawNow(dyn.data(), { grey: 0, ...o }); dyn.clear(); }
function floorLight(Fl, a, t, sd) {
  if (a <= .01) return;
  const q = Fl.q, c = hex(Fl.c), rows = 6;
  for (let r = 0; r < rows; r++) for (let j = 0; j < 3; j++) {
    const v = (r + .5) / rows, u = (j + .5) / 3, ax = lerp(q[0][0], q[3][0], v), bx = lerp(q[1][0], q[2][0], v), y = lerp(q[0][1], q[3][1], v);
    const x = lerp(ax, bx, u) + (hash(sd + r * 7 + j) - .5) * 30, w = (bx - ax) / 3 * (1.02 + hash(sd + r + j * 3) * .3);
    dyn.push({ x, y, ang: (hash(r + j * 5 + sd) - .5) * .08, len: w, wid: (q[3][1] - q[0][1]) / rows * 1.15, c, c2: shade(c, .9), seed: sd * 50 + r * 4 + j, type: KNIFE, alpha: Fl.a * .75 * a * (1 - v * .5), hgt: .35 });
  }
}
function laptop(lid) {
  const d = [-Math.cos(lid), -Math.sin(lid)];
  dyn.push({ x: HINGE[0] - 55, y: DESK_Y - 4, ang: 0, len: 116, wid: 9, c: hex('#2e3036'), c2: hex('#45484f'), seed: 60, type: KNIFE, hgt: 1.2 });
  dyn.push({ x: HINGE[0] + d[0] * LID / 2, y: HINGE[1] - 4 + d[1] * LID / 2, ang: Math.atan2(d[1], d[0]), len: LID + 4, wid: 8, c: hex('#3a3d44'), c2: hex('#55585f'), seed: 61, type: KNIFE, hgt: 1.2 });
  if (lid > .3) {                                           // the screen face, toward him: a cold cyan edge
    const n = [d[1], -d[0]];
    dyn.push({ x: HINGE[0] + d[0] * LID / 2 - n[0] * 5 * Math.sign(n[0] || 1), y: HINGE[1] - 4 + d[1] * LID / 2 - Math.abs(n[1]) * 5, ang: Math.atan2(d[1], d[0]), len: LID * .86, wid: 5, c: hex('#a8ecff'), seed: 62, type: KNIFE, alpha: clamp((lid - .3) * 2) });
  }
}
function phone(x, y, ang, lit) {
  dyn.push({ x, y, ang, len: 40, wid: 14, c: hex('#1e1f24'), seed: 64, type: KNIFE, hgt: 1.2 });
  if (lit) { dyn.push({ x, y: y - 2, ang, len: 32, wid: 7, c: hex('#bff2ff'), seed: 65, type: KNIFE });  }
}

// -------------------------------------------------------------- cue list for the mixer (seconds)
function events() {
  const ev = [], e = (b, type, o = {}) => ev.push({ t: +bt(b).toFixed(4), b, type, ...o });
  SEGS.forEach((s, i) => { e(s.b, 'chime', { k: i }); e(s.b, 'scrape', { k: i }); });
  const away = (b0) => { e(b0, 'chair'); e(b0 + .25, 'step'); e(b0 + .45, 'step'); e(b0 + .5, 'cloth'); e(b0 + .97, 'cloth'); e(b0 + 1.35, 'thud'); };
  e(.95, 'alarm'); e(1.12, 'jolt'); away(3 * 0 + 1.15);
  for (let q = 0; q < 2; q += .5) e(3 + q, 'keys');
  e(3 + .98, 'whoosh'); away(3 + 1.15);
  e(6 + .25, 'tick'); e(6 + .75, 'tick'); away(6 + 1.15);
  for (let q = 0; q < 1; q += .5) e(9 + q, 'keys');
  e(10, 'drop'); e(10, 'heart'); e(10.95, 'heart'); e(10.4, 'breath'); e(11.5, 'clap'); away(9 + 2.65);
  e(13 + 1.8, 'cloth'); e(13 + 2.42, 'salam'); e(13 + 2.78, 'salam');
  return ev.sort((a, b) => a.t - b.t);
}
