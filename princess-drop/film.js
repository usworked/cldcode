// Princess Drop — a mid-century cartoon music video, locked to the user's track.
import { setClock, shape, ink, plane, sparkle, star, starPts, rays, kidney, boomerang, ellipse, spline, xform,
  text, paperFinish, clamp, lerp, seg, ss, eo, eio, back, TAU, twos, hash, path } from './engine/toon.js';
import { INSERTS } from './inserts.js';

// ---------- the music grid (measured from music.wav) ----------
export const DUR = 49.2;
const P = 0.4915;            // kick period (≈122 BPM)
const T0 = 12.04;            // drop 1, beat 0
const DROP2 = 35.63;          // drop 2
const BREAK = 27.30;          // last kick of drop 1 / start of the break
const OUT = 43.05;            // last kick of drop 2
const BAR2 = T0 + 16 * P;     // 19.904: drop 1, second half
const beatT = b => T0 + b * P;
const beatOf = t => (t - T0) / P;
const kicks = [];
for (let b = 0; beatT(b) < BREAK + 0.01; b++) kicks.push(beatT(b));
for (let b = 0; DROP2 + b * P < OUT + 0.01; b++) kicks.push(DROP2 + b * P);
// a kick pulse: 1 on the kick, decaying fast
function kick(t) {
  let best = 1e9;
  for (const k of kicks) { const d = t - k; if (d >= 0 && d < best) best = d; }
  return best < 2 ? Math.exp(-best * 7) : 0;
}

// ---------- palette: vivid atomic-age, never neon ----------
const C = { cream: '#F6ECD6', paperD: '#E8D9BA', ink: '#2B2420', white: '#FFF8EA',
  coral: '#EE5A3C', coralD: '#BD3F27', rose: '#E04F7E', roseD: '#AE3460', pink: '#F5A9BC', pinkD: '#D9849A',
  mustard: '#F2B62E', mustardD: '#C48B13', teal: '#24A296', tealD: '#167268', turq: '#53C6C9', turqD: '#2E9599',
  sky: '#5DA3DC', skyD: '#3C7CB3', violet: '#7C58B8', violetD: '#573C8C', plum: '#6A3D68', plumD: '#4B2949',
  lime: '#A3C94A', limeD: '#78992C', mint: '#A9DDC6', mintD: '#7CBBA0', orange: '#F38B2B', orangeD: '#C66614',
  skin: ['#F4CBA6', '#D9A078', '#A86E49', '#7A4B30', '#F0BE95'], skinD: ['#DDA884', '#BA7F59', '#8A5534', '#5E3620', '#D69C74'],
  hair: ['#3A2621', '#7B3A1E', '#E2B64F', '#1F1A1A', '#B8452B', '#4B2E52'] };
const GOWNS = [['rose', 'roseD'], ['sky', 'skyD'], ['mustard', 'mustardD'], ['teal', 'tealD'], ['coral', 'coralD'], ['violet', 'violetD'], ['lime', 'limeD'], ['pink', 'pinkD'], ['orange', 'orangeD'], ['turq', 'turqD']];
const GROUNDS = [['turq', 'turqD'], ['mustard', 'mustardD'], ['rose', 'roseD'], ['violet', 'violetD'], ['lime', 'limeD'], ['sky', 'skyD'], ['coral', 'coralD'], ['plum', 'plumD']];
function gownFor(i, groundName) { let k = i % GOWNS.length; if (GOWNS[k][0] === groundName) k = (k + 3) % GOWNS.length; return GOWNS[k]; }

// ---------- poses (limited animation: held body, arms do the dance) ----------
// a1: shoulder angle from straight down (outward +), a2: elbow bend
const POSES = [
  { L: [2.65, 0.25], R: [2.65, 0.25], sway: 0, flare: 0.3 },   // arms up V
  { L: [0.55, -2.1], R: [0.55, -2.1], sway: 0.6, flare: 0 },   // hands on hips
  { L: [2.95, 0.0], R: [0.45, -1.7], sway: -0.9, flare: 0.5 }, // disco point
  { L: [1.6, 0.35], R: [1.6, 0.35], sway: 0, flare: 0.8 },     // wings
  { L: [0.45, -1.7], R: [2.95, 0.0], sway: 0.9, flare: 0.5 },  // disco mirror
  { L: [2.2, 1.6], R: [2.2, 1.6], sway: -0.4, flare: 0.2 },    // hands to crown
];
const CURTSY = { L: [0.7, 0.5], R: [0.7, 0.5], sway: 0, flare: 1.0 };
function blendPose(a, b, u) {
  const l = (x, y) => [lerp(x[0], y[0], u), lerp(x[1], y[1], u)];
  return { L: l(a.L, b.L), R: l(a.R, b.R), sway: lerp(a.sway, b.sway, u), flare: lerp(a.flare, b.flare, u) };
}
// pose for beat-step index n at local time since step d (stepped on twos, one eased in-between)
function poseAt(n, d, seq = POSES) {
  const A = seq[((n - 1) % seq.length + seq.length) % seq.length], B = seq[(n % seq.length + seq.length) % seq.length];
  return blendPose(A, B, back(clamp(twos(d) / 0.17), 1.4));
}

// ---------- the princess, front view ----------
function arm(ctx, sx, sy, side, a1, a2, sleeve, skin, k) {
  const L1 = 72, L2 = 66;
  const ex = sx + side * Math.sin(a1) * L1, ey = sy + Math.cos(a1) * L1;
  const hx = ex + side * Math.sin(a1 + a2) * L2, hy = ey + Math.cos(a1 + a2) * L2;
  const pts = [[sx, sy], [ex, ey], [hx, hy]];
  ink(ctx, pts, 19, { color: C.ink, taper: false, wob: 0.15, seed: 5 + side, breaks: 0 });
  ink(ctx, pts, 12, { color: skin, taper: false, wob: 0.1, seed: 8 + side, breaks: 0 });
  shape(ctx, ellipse(hx, hy, 13, 13, 14), { fill: C.white, line: 3.5, grain: 0, seed: 11 + side, breaks: 0.1 });
  shape(ctx, ellipse(sx + side * 6, sy + 4, 24, 20, 20), { fill: sleeve, line: 3.5, grain: 0.2, seed: 13 + side });
  return [hx, hy];
}
function drawPrincess(ctx, x, y, s, o) {
  const { pose, gown, hairStyle = 0, skinI = 0, hairI = 0, hop = 0, crown = true, look = 0, blink = false, squash = 0, seed = 1, spin = 1 } = o;
  const G = C[gown[0]], GD = C[gown[1]], SK = C.skin[skinI % 5], SKD = C.skinD[skinI % 5], HR = C.hair[hairI % C.hair.length];
  ctx.save(); ctx.translate(x, y - hop); ctx.scale(s * spin, s * (1 - squash * 0.12));
  const sw = pose.sway * 26, fl = pose.flare;
  // floor shadow
  plane(ctx, ellipse(10, 4 + hop / s, 150 + fl * 30, 18, 24), 'rgba(43,36,32,0.22)', { grain: 0 });
  // long hair behind
  if (hairStyle === 1) shape(ctx, spline([[-58, -380], [-70, -300], [-62, -232], [0, -246], [62, -232], [70, -300], [58, -380], [0, -420]], true, 8), { fill: HR, line: 4, seed: seed + 3 });
  // skirt: bell with scalloped hem
  const W = 132 + fl * 52, hx = sw;
  const sk = [[-34, -216], [-60 + hx * 0.3, -150], [-W * 0.86 + hx, -40], [-W + hx, 0]];
  const n = 7;
  for (let i = 0; i < n; i++) { const xa = -W + hx + (2 * W) * (i + 0.5) / n; sk.push([xa, 16]); sk.push([-W + hx + (2 * W) * (i + 1) / n, 0]); }
  sk.push([W * 0.86 + hx, -40], [60 + hx * 0.3, -150], [34, -216]);
  const skirt = spline(sk, true, 6);
  shape(ctx, skirt, { fill: G, line: 4.5, seed, grain: 0.3, shade: [{ pts: [[20, -216], [W + hx + 40, 30], [W * 0.25 + hx, 30]], color: GD, alpha: 0.9 }] });
  // hem trim dots
  for (let i = 0; i < n; i++) { const xa = -W + hx + (2 * W) * (i + 0.5) / n; shape(ctx, ellipse(xa, -4, 7, 7, 10), { fill: C.white, line: 0, grain: 0, seed: seed + i }); }
  // waist sash
  shape(ctx, [[-38, -226], [38, -226], [36, -206], [-36, -206]], { fill: C.white, line: 3.5, seed: seed + 9, grain: 0.1 });
  // bodice
  shape(ctx, [[-36, -226], [-44, -288], [44, -288], [36, -226]], { fill: G, line: 4, seed: seed + 2, shade: [{ pts: [[10, -230], [50, -290], [50, -230]], color: GD }] });
  // neck
  shape(ctx, [[-12, -290], [-12, -318], [12, -318], [12, -290]], { fill: SK, line: 0, seed: seed + 4 });
  // head: an egg, with the hair cap
  const hy = -362, lk = look * 6;
  shape(ctx, xform(ellipse(0, 0, 44, 52, 30), lk, hy, 0, 1), { fill: SK, line: 4, seed: seed + 5, shade: [{ pts: ellipse(30 + lk, hy + 12, 22, 40, 16), color: SKD, alpha: 0.55 }] });
  // hair cap / styles
  if (hairStyle === 2) shape(ctx, ellipse(lk, hy - 66, 26, 22, 18), { fill: HR, line: 4, seed: seed + 6 });
  shape(ctx, spline([[-46 + lk, hy + 6], [-48 + lk, hy - 34], [-10 + lk, hy - 58], [40 + lk, hy - 48], [48 + lk, hy - 4], [26 + lk, hy - 26], [-6 + lk, hy - 34], [-30 + lk, hy - 18]], true, 6), { fill: HR, line: 4, seed: seed + 7 });
  if (hairStyle === 0) { // bob flips
    shape(ctx, spline([[-46 + lk, hy - 10], [-58 + lk, hy + 30], [-40 + lk, hy + 40], [-38 + lk, hy + 10]], true, 6), { fill: HR, line: 3.5, seed: seed + 8 });
    shape(ctx, spline([[46 + lk, hy - 10], [58 + lk, hy + 30], [40 + lk, hy + 40], [38 + lk, hy + 10]], true, 6), { fill: HR, line: 3.5, seed: seed + 10 });
  }
  // face
  const ex = 15, ey = hy + 2;
  if (blink) { for (const sd of [-1, 1]) ink(ctx, [[sd * ex + lk - 7, ey], [sd * ex + lk, ey + 4], [sd * ex + lk + 7, ey]], 3.5, { taper: false, seed: 20 }); }
  else for (const sd of [-1, 1]) { ctx.fillStyle = C.ink; ctx.beginPath(); ctx.ellipse(sd * ex + lk * 1.4, ey, 4.5, 7, 0, 0, TAU); ctx.fill(); }
  for (const sd of [-1, 1]) plane(ctx, ellipse(sd * 27 + lk, hy + 20, 9, 6, 12), C.pink, { grain: 0, off: [0, 0], alpha: 0.9 });
  ink(ctx, [[lk - 10, hy + 26], [lk, hy + 33], [lk + 10, hy + 26]], 3.5, { taper: true, seed: 21 });
  // crown
  if (crown) drawCrown(ctx, lk, hy - 52, 1, seed);
  // arms (in front)
  arm(ctx, -44, -280, -1, pose.L[0], pose.L[1], G, SK, s);
  arm(ctx, 44, -280, 1, pose.R[0], pose.R[1], G, SK, s);
  ctx.restore();
}
function drawCrown(ctx, x, y, s, seed = 1) {
  const pts = [[-30, 0], [-34, -36], [-16, -16], [0, -44], [16, -16], [34, -36], [30, 0]].map(([a, b]) => [x + a * s, y + b * s]);
  shape(ctx, pts, { fill: C.mustard, line: 3.5, seed: seed + 30, grain: 0.15, shade: [{ pts: [[x, y], [x + 34 * s, y - 36 * s], [x + 30 * s, y]], color: C.mustardD, alpha: 0.6 }] });
  for (const [a, b] of [[-34, -38], [0, -46], [34, -38]]) shape(ctx, ellipse(x + a * s, y + b * s, 5 * s, 5 * s, 10), { fill: C.rose, line: 0, grain: 0 });
}

// ---------- the princess, seen from above (for the kaleidoscope) ----------
function drawTop(ctx, x, y, r, rot, o) {
  const { gown, hairI = 0, armOut = 0, seed = 1 } = o;
  const G = C[gown[0]], GD = C[gown[1]];
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  const petals = 8, pts = [];
  for (let i = 0; i < petals * 6; i++) { const a = i / (petals * 6) * TAU, rr = r * (0.86 + 0.14 * Math.abs(Math.sin(a * petals / 2))); pts.push([Math.cos(a) * rr, Math.sin(a) * rr]); }
  shape(ctx, pts, { fill: G, line: 4, seed, grain: 0.25 });
  shape(ctx, starPts(0, 0, r * 0.62, petals, 0.62, Math.PI / petals), { fill: GD, line: 0, seed: seed + 1, grain: 0 });
  // arms: reach out to the neighbours (sideways), or up to the sky (out from centre)
  for (const sd of [-1, 1]) {
    const a = sd * lerp(Math.PI / 2, Math.PI * 0.12, armOut);
    const p0 = [Math.sin(a) * r * 0.2, -Math.cos(a) * r * 0.05], p1 = [Math.sin(a) * r * 1.05, -Math.cos(a) * r * 1.05 * armOut + 0];
    ink(ctx, [p0, p1], 15, { color: C.ink, taper: false, seed: seed + 3 });
    ink(ctx, [p0, p1], 9, { color: C.skin[seed % 5], taper: false, seed: seed + 4 });
    shape(ctx, ellipse(p1[0], p1[1], 10, 10, 12), { fill: C.white, line: 3, grain: 0, seed: seed + 5 });
  }
  shape(ctx, ellipse(0, 0, r * 0.25, r * 0.25, 20), { fill: C.hair[hairI % C.hair.length], line: 3.5, seed: seed + 6 });
  shape(ctx, starPts(0, 0, r * 0.2, 5, 0.5, 0), { fill: C.mustard, line: 3, seed: seed + 7, grain: 0 });
  ctx.restore();
}

// ---------- backgrounds ----------
function ground(ctx, wall, floor, horizon = 760, gapSeed = 1) {
  plane(ctx, [[-4000, -4000], [4000, -4000], [4000, horizon], [-4000, horizon]], C[wall]);
  plane(ctx, [[-4000, horizon], [4000, horizon], [4000, 5000], [-4000, 5000]], C[floor]);
  // horizon line with gaps
  for (let i = -8; i < 8; i++) ink(ctx, [[i * 500 + 20, horizon], [i * 500 + 380 + 60 * hash(i, gapSeed), horizon]], 4, { seed: 40 + i, breaks: 0.2 });
}
function polka(ctx, color, t, k, x0 = -2000, x1 = 3000, y0 = -600, y1 = 740) {
  ctx.save(); ctx.fillStyle = color; ctx.globalAlpha = 0.35;
  for (let y = y0, j = 0; y < y1; y += 120, j++) for (let x = x0 + (j % 2) * 60; x < x1; x += 120) {
    const r = 12 + 6 * k; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  }
  ctx.restore();
}
function burst(ctx, x, y, r, u, fill = C.white) {
  if (u <= 0 || u >= 1) return;
  star(ctx, x, y, r * eo(u), { n: 14, inner: 0.5, rot: u * 0.4, fill, alpha: 1 - u * u });
}
function cam(ctx, x, y, z, rot = 0) { ctx.translate(960, 540); ctx.rotate(rot); ctx.scale(z, z); ctx.translate(-x, -y); }
function iris(ctx, cx, cy, r) { ctx.beginPath(); ctx.rect(-10, -10, 1940, 1100); ctx.arc(cx, cy, Math.max(0, r), 0, TAU, true); ctx.fillStyle = C.ink; ctx.fill('evenodd'); }

// ---------- scenes ----------
const SPARKS = Array.from({ length: 22 }, (_, i) => ({ x: 120 + hash(i, 1) * 1680, y: 90 + hash(i, 2) * 560, r: 14 + hash(i, 3) * 26, t: 0.25 + hash(i, 4) * 2.6 }));
const IGROUND = ['turq', 'violet', 'rose', 'sky', 'mustard'];

function sceneIntro(ctx, t) {
  // 0–3.1: cream paper, sparkles arrive; a crown falls onto the empty stage
  const reveal = ss(seg(t, 3.1, 3.5));
  const ib = Math.floor((t - 3.1) / (P * 4));            // ground cycles every 4 beats
  const gi = t < 3.1 ? 0 : (ib % IGROUND.length + IGROUND.length) % IGROUND.length;
  ctx.fillStyle = C.cream; ctx.fillRect(0, 0, 1920, 1080);
  const still = t >= 11.0;
  const zt = still ? 11.0 : t;
  const z = lerp(1.0, 1.32, eio(seg(zt, 3.1, 11.0)));
  ctx.save(); cam(ctx, 960, lerp(560, 470, eio(seg(zt, 3.1, 11.0))), z);
  if (t >= 3.1) {
    ctx.save(); ctx.beginPath(); ctx.arc(960, 560, 2200 * reveal, 0, TAU); ctx.clip();
    ground(ctx, IGROUND[gi], IGROUND[gi] + 'D', 800);
    rays(ctx, 960, 470, 30, 1600, C.white, { rot: zt * 0.08, alpha: 0.18 + 0.12 * seg(zt, 3.1, 11), r0: 120 });
    ctx.restore();
  }
  for (const [i, s] of SPARKS.entries()) {
    const u = back(seg(t, s.t, s.t + 0.3));
    const tw = still ? 1 : 0.75 + 0.25 * Math.sin(twos(t) * 6 + i);
    if (u > 0) sparkle(ctx, s.x, s.y, s.r * u * tw, { rot: (still ? 11 : twos(t)) * 0.6 + i, fill: t < 3.1 ? C[GOWNS[i % 10][0]] : C.white, alpha: 0.95 });
  }
  // the princess
  const bodyU = back(seg(t, 3.1, 3.4), 2.2);
  if (t >= 3.1) {
    const ib2 = Math.floor((zt - 3.1) / (P * 2));
    const d = (zt - 3.1) - ib2 * P * 2;
    const seq = [POSES[5], POSES[3], POSES[0], POSES[1]];
    let pose = poseAt(ib2, d, seq);
    let squash = 0;
    if (t > 11.3) { const u = eio(seg(t, 11.3, 12.0)); pose = blendPose(pose, CURTSY, u); squash = u; } // anticipation before the drop
    drawPrincess(ctx, 960, 800, 1.0 * bodyU, { pose, gown: ['rose', 'roseD'], hairStyle: 1, skinI: 1, hairI: 0, seed: 3, crown: false, squash, blink: Math.floor(twos(t) / 2.4) % 4 === 3 && !still, look: still ? 0 : Math.sin(twos(t) * 1.2) * 0.6 });
    burst(ctx, 960, 470, 520, seg(t, 3.1, 3.6));
  }
  // the crown: falls 1.6–3.1 (gravity), lands on her head, bounces
  const crownY = t < 3.1 ? lerp(-120, 800 - 362 - 52, Math.pow(seg(t, 1.6, 3.1), 2)) : 800 - 362 * (t > 11.3 ? (1 - 0.12 * eio(seg(t, 11.3, 12.0))) : 1) - 52 - 26 * Math.abs(Math.sin((t - 3.1) * 9)) * Math.exp(-(t - 3.1) * 5);
  if (t > 1.6) {
    ctx.save(); ctx.translate(960, crownY); ctx.rotate(t < 3.1 ? Math.sin(t * 7) * 0.4 * (1 - seg(t, 2.6, 3.1)) : 0);
    drawCrown(ctx, 0, 0, 1.0 * (t < 3.1 ? 1.4 : 1), 3); ctx.restore();
  }
  ctx.restore();
}

// the crowd lines
const CROWD = Array.from({ length: 40 }, (_, i) => ({ hair: Math.floor(hash(i, 9) * 3), skin: Math.floor(hash(i, 10) * 5), hc: Math.floor(hash(i, 11) * 6), g: i }));
function sceneDrop1(ctx, t) {
  const b = beatOf(t), bi = Math.floor(b + 1e-6), d = t - beatT(bi), k = kick(t);
  const gI = Math.floor(bi / 2) % GROUNDS.length, [gw, gf] = GROUNDS[gI];
  const second = t >= BAR2;
  ctx.fillStyle = C.cream; ctx.fillRect(0, 0, 1920, 1080);
  ctx.save();
  if (!second) {
    // a row of nine, split out of the one on the drop
    const split = back(seg(t, T0, T0 + 0.45), 1.3);
    cam(ctx, 960 + Math.sin((t - T0) * 0.8) * 260 * ss(seg(t, T0 + 0.5, T0 + 2)), 560, 0.92 + 0.035 * k);
    ground(ctx, gw, gf, 790, gI);
    polka(ctx, C.white, t, k);
    rays(ctx, 960, 400, 26, 1800, C.white, { rot: twos(t) * 0.25, alpha: 0.12 });
    burst(ctx, 960, 470, 900, seg(t, T0, T0 + 0.5));
    for (let i = -6; i <= 6; i++) {
      const c = CROWD[i + 6], x = 960 + i * 290 * split;
      if (Math.abs(i) > 0 && split <= 0.001) continue;
      const step = bi + (i & 1 ? 1 : 0);
      const pose = poseAt(step, d);
      drawPrincess(ctx, x, 820, 0.82, { pose, gown: gownFor(i + 6, gw), hairStyle: c.hair, skinI: c.skin, hairI: c.hc, hop: 26 * k, seed: 50 + i * 7, look: (i & 1 ? 1 : -1) * 0.5 });
    }
  } else {
    // three tiers, a canon of poses that ripples back to front, tilting up across the rows
    const u = seg(t, BAR2, BREAK);
    cam(ctx, 960, lerp(700, 470, eio(u)), 0.74 + 0.04 * k);
    ground(ctx, gw, gf, 430, gI + 3);
    polka(ctx, C.white, t, k, -2000, 3000, -900, 420);
    const bar = Math.floor(b / 4), bd = (b - bar * 4) * P;
    burst(ctx, 960, 200, 1100, bd / 0.6, C[GOWNS[(bar * 3) % 10][0]]);
    rays(ctx, 960, 200, 30, 2000, C.white, { rot: -twos(t) * 0.3, alpha: 0.14 });
    const rows = [{ y: 560, s: 0.5, n: 9, sp: 210, off: 0 }, { y: 800, s: 0.66, n: 7, sp: 280, off: 1 }, { y: 1080, s: 0.86, n: 6, sp: 360, off: 2 }];
    rows.forEach((r, ri) => {
      for (let j = 0; j < r.n; j++) {
        const c = CROWD[(ri * 11 + j) % 40], x = 960 + (j - (r.n - 1) / 2) * r.sp + (ri === 1 ? Math.sin(t * 1.3) * 20 : 0);
        const pose = poseAt(bi + r.off, d);
        const twirl = bd < 0.6 && bar % 2 === 1 ? Math.cos(eo(bd / 0.6) * TAU) : 1;  // a pirouette every other bar
        if (twirl < 1) pose.flare = Math.max(pose.flare, 1.2);
        drawPrincess(ctx, x, r.y, r.s, { pose, gown: gownFor(ri * 3 + j, gw), hairStyle: c.hair, skinI: c.skin, hairI: c.hc, hop: 30 * kick(t - ri * 0.06), seed: 200 + ri * 40 + j * 5, spin: Math.abs(twirl) < 0.08 ? 0.08 * Math.sign(twirl || 1) : twirl });
      }
    });
    // sparkle bursts on the fills
    for (const f of [23.23, 25.27]) if (t > f && t < f + 0.7) for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, rr = 200 + 700 * eo((t - f) / 0.7); sparkle(ctx, 960 + Math.cos(a) * rr, 300 + Math.sin(a) * rr * 0.6, 40 * (1 - (t - f) / 0.7), { rot: i, fill: C.white }); }
  }
  ctx.restore();
}

function sceneBreak(ctx, t) {
  // dancers become an atomic-age textile; one princess pirouettes in the medallion
  const u = t - BREAK, end = eio(seg(t, 34.9, 35.55));
  ctx.fillStyle = C.mint; ctx.fillRect(0, 0, 1920, 1080);
  ctx.save();
  const z = lerp(1, 0.001, end) * lerp(1.15, 1, eo(seg(u, 0, 1.2)));
  cam(ctx, 960, 540, z, -u * 0.05);
  plane(ctx, [[-3000, -3000], [3000, -3000], [3000, 3000], [-3000, 3000]], C.mint);
  // layer 1: kidneys and boomerangs, rotating one way
  const cols = ['coral', 'mustard', 'violet', 'rose', 'teal', 'sky'];
  for (let j = -6; j <= 6; j++) for (let i = -9; i <= 9; i++) {
    const x = 960 + i * 210 + (j & 1) * 105, y = 540 + j * 190, h = hash(i, j);
    const bob = Math.sin(twos(t) * 2 * Math.PI / (P * 2) + h * 6) * 0.08;
    const grow = back(seg(u, h * 0.9, h * 0.9 + 0.35));
    if (grow <= 0) continue;
    const fill = C[cols[(i * 7 + j * 3 + 60) % cols.length]];
    if (h < 0.4) shape(ctx, kidney(x, y, 62 * grow * (1 + bob), u * 0.2 + h * 6), { fill, line: 3.5, seed: i * 13 + j, grain: 0.2 });
    else if (h < 0.7) shape(ctx, boomerang(x, y, 60 * grow * (1 + bob), -u * 0.25 + h * 6), { fill, line: 3.5, seed: i * 17 + j, grain: 0.2 });
    else if (h < 0.85) for (let q = 0; q < 3; q++) shape(ctx, ellipse(x + (q - 1) * 26, y + (q === 1 ? -20 : 8), 11 * grow, 11 * grow, 12), { fill, line: 3, seed: q + i, grain: 0 });
    else { ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 2 + h * 9) * 0.3); drawCrown(ctx, 0, 18, 0.9 * grow, i + j); ctx.restore(); }
  }
  // twinkles on the hi-hats
  for (let i = 0; i < 26; i++) { const ph = (t * 2.2 + hash(i, 5)) % 1; sparkle(ctx, 960 + (hash(i, 6) - 0.5) * 2200, 540 + (hash(i, 7) - 0.5) * 1400, 34 * Math.sin(ph * Math.PI), { fill: C.white, rot: i }); }
  // the medallion
  const mu = back(seg(u, 0.2, 0.6));
  if (mu > 0) {
    ctx.save(); ctx.translate(960, 540); ctx.rotate(u * 0.05);
    rays(ctx, 0, 0, 24, 380 * mu, C.mustard, { rot: -u * 0.3, alpha: 0.9, r0: 0 });
    shape(ctx, ellipse(0, 0, 270 * mu, 270 * mu, 60), { fill: C.violet, line: 6, seed: 77 });
    shape(ctx, ellipse(0, 0, 236 * mu, 236 * mu, 60), { fill: C.cream, line: 3.5, seed: 78, grain: 0.2 });
    ctx.save(); ctx.beginPath(); ctx.arc(0, 0, 232 * mu, 0, TAU); ctx.clip();
    const spinPh = (u / (P * 4)) * TAU;            // one pirouette per bar
    const spin = Math.cos(spinPh), sgn = Math.abs(spin) < 0.06 ? 0.06 : spin;
    const pose = blendPose(POSES[0], POSES[5], 0.5 + 0.5 * Math.sin(spinPh * 0.5));
    pose.flare = 1.1;
    drawPrincess(ctx, 0, 215, 0.95 * mu, { pose, gown: ['coral', 'coralD'], hairStyle: 2, skinI: 2, hairI: 3, seed: 90, spin: sgn, blink: true });
    ctx.restore(); ctx.restore();
  }
  ctx.restore();
  if (end > 0.85) { ctx.fillStyle = C.cream; ctx.globalAlpha = seg(end, 0.85, 1); ctx.fillRect(0, 0, 1920, 1080); ctx.globalAlpha = 1; }
  if (t > 35.2) { ctx.fillStyle = C.ink; ctx.beginPath(); ctx.arc(960, 540, 14 * back(seg(t, 35.2, 35.4)), 0, TAU); ctx.fill(); }
}

function kaleido(ctx, t, spread = 0) {
  const u = t - DROP2, b = u / P, bi = Math.floor(b + 1e-6), bar = Math.floor(b / 4), k = kick(t);
  const pal = ['rose', 'turq', 'mustard', 'violet', 'coral', 'lime', 'sky', 'plum'];
  const A = pal[bar % pal.length], B = pal[(bar + 3) % pal.length];
  ctx.fillStyle = C[A]; ctx.fillRect(0, 0, 1920, 1080);
  ctx.save(); cam(ctx, 0, 0, 0.86 + 0.06 * k, u * 0.12);
  rays(ctx, 0, 0, 24, 2400, C[B], { rot: -u * 0.2, r0: 0 });
  rays(ctx, 0, 0, 48, 2400, C.white, { rot: u * 0.1, alpha: 0.12, k: 0.3 });
  const armOut = (bi % 2) ? 1 : 0;
  const ao = (n) => clamp(back(clamp(twos(u - n * P) / 0.17), 1.3));
  const arm = bi % 2 ? ao(bi) : 1 - ao(bi);
  const rings = [{ n: 8, R: 220, r: 84, dir: -1, s: 0 }, { n: 14, R: 470, r: 104, dir: 1, s: 1 }];
  if (u > 8 * P - 0.01) rings.push({ n: 22, R: 760, r: 100, dir: -1, s: 2, grow: back(seg(u, 8 * P, 8 * P + 0.4)) });
  // centre star
  star(ctx, 0, 0, 120 * (1 + 0.3 * k), { n: 10, inner: 0.45, rot: -u * 0.5, fill: C.white, line: 4 });
  rings.forEach((r, ri) => {
    const R = (r.R * (1 + 0.1 * kick(t - ri * 0.05)) + spread * (600 + ri * 500)) * (r.grow ?? 1);
    for (let i = 0; i < r.n; i++) {
      const a = i / r.n * TAU + r.dir * u * 0.45;
      const gw = gownFor(i + ri * 2 + bar, A);
      drawTop(ctx, Math.cos(a) * R, Math.sin(a) * R, r.r * (r.grow ?? 1), a + Math.PI / 2, { gown: gw, hairI: i + ri, armOut: (ri % 2) ? 1 - arm : arm, seed: 300 + ri * 30 + i });
    }
  });
  ctx.restore();
}
function sceneDrop2(ctx, t) {
  kaleido(ctx, t);
  // the iris opens out of the dot on the drop
  const r = 2000 * eo(seg(t, DROP2, DROP2 + 0.35));
  if (r < 1990) { ctx.save(); ctx.beginPath(); ctx.rect(-10, -10, 1940, 1100); ctx.arc(960, 540, r, 0, TAU, true); ctx.fillStyle = C.cream; ctx.fill('evenodd'); ctx.restore(); }
  burst(ctx, 960, 540, 1000, seg(t, DROP2, DROP2 + 0.3));
}
function sceneOutro(ctx, t) {
  if (t < 44.0) {
    kaleido(ctx, t, eio(seg(t, OUT, 44.0)));
    // colour-block wipe, side to side, into the last scene
    const w = eio(seg(t, 43.7, 44.0));
    if (w > 0) { ctx.save(); ctx.translate(-1920 + 1920 * w, 0); ctx.fillStyle = C.rose; ctx.fillRect(0, 0, 1920, 1080); ctx.restore(); }
    return;
  }
  ctx.fillStyle = C.rose; ctx.fillRect(0, 0, 1920, 1080);
  ctx.save(); cam(ctx, 960, lerp(560, 520, eio(seg(t, 44, 48))), lerp(1.0, 1.12, eio(seg(t, 44, 48.3))));
  ground(ctx, 'rose', 'roseD', 820, 9);
  rays(ctx, 960, 470, 30, 1600, C.white, { rot: t * 0.05, alpha: 0.18 });
  plane(ctx, ellipse(960, 840, 330, 50, 40), C.pink, { grain: 0.2, alpha: 0.9 });
  for (const [i, s] of SPARKS.entries()) { const tw = 0.6 + 0.4 * Math.sin(twos(t) * 4 + i); sparkle(ctx, s.x, s.y, s.r * tw, { fill: C.white, rot: i + t * 0.3 }); }
  const cu = eio(seg(t, 44.6, 46.0)) - eio(seg(t, 47.6, 48.3)) * 0.4;
  const pose = blendPose(blendPose(POSES[0], POSES[3], 0.5), CURTSY, clamp(cu));
  drawPrincess(ctx, 960, 830, 1.0, { pose, gown: ['sky', 'skyD'], hairStyle: 1, skinI: 1, hairI: 0, squash: clamp(cu) * 0.9, seed: 3, blink: t > 45.2 && t < 47.0 });
  ctx.restore();
  // The End
  const wu = seg(t, 46.4, 47.3);
  if (wu > 0) {
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, 560 + 800 * wu, 1080); ctx.clip();
    text(ctx, 'The End', 960, 250, { font: '700 150px Oleo', fill: C.cream, plate: C.ink, align: 'center', off: [7, 6] });
    ctx.restore();
  }
  // iris-out onto her crown
  const ir = lerp(1300, 0, eio(seg(t, 48.2, 49.0)));
  if (t > 48.2) iris(ctx, 960, 830 - 362 * 1.12 * (1 - clamp(cu) * 0.12) - 40, ir);
}

export function renderFilm(ctx, t) {
  setClock(t);
  const ins = insertAt(t);
  if (ins) { drawInsert(ctx, t, ins); paperFinish(ctx, 1920, 1080, 0.25); return; }
  if (t < T0) sceneIntro(ctx, t);
  else if (t < BREAK) sceneDrop1(ctx, t);
  else if (t < DROP2) sceneBreak(ctx, t);
  else if (t < OUT) sceneDrop2(ctx, t);
  else sceneOutro(ctx, t);
  paperFinish(ctx, 1920, 1080, 0.25);
}
// which shot is on screen (drives the shader's gradient: it changes on every cut)
export function shotKey(t) {
  const ins = insertAt(t); if (ins) return 10 + ins.i * 2 + (ins.d > 0.2 && (t - ins.t) / ins.d >= 0.5 ? 1 : 0);
  return t < 3.1 ? 0 : t < T0 ? 1 : t < BAR2 ? 2 : t < BREAK ? 3 : t < DROP2 ? 4 : t < 44.0 ? 5 : 6;
}

// crown in outro: drawn by drawPrincess (crown: true default)

// ---------- sound events for the mixer ----------
export const EV = (() => {
  const E = [];
  SPARKS.forEach(s => E.push({ t: s.t, type: 'ting', pitch: 0.7 + hash(s.x, 1) * 0.8 }));
  E.push({ t: 1.6, type: 'whistleDown' }, { t: 3.1, type: 'boing' }, { t: 3.1, type: 'stamp' });
  E.push({ t: 11.0, type: 'whistleUp', dur: 1.0 });
  E.push({ t: T0, type: 'whoosh' }, { t: T0, type: 'stamp' });
  for (let b = 0; beatT(b) < BREAK - 0.05; b++) { if (b % 2 === 0) E.push({ t: beatT(b), type: 'swish', pan: (b % 4 ? 0.4 : -0.4) }); else E.push({ t: beatT(b), type: 'tap' }); }
  for (let b = 16; beatT(b) < BREAK - 0.05; b += 4) E.push({ t: beatT(b), type: 'shimmer' });
  E.push({ t: 23.23, type: 'chimes' }, { t: 25.27, type: 'chimes' });
  E.push({ t: BREAK, type: 'shhk' }, { t: BREAK + 0.2, type: 'chimes' });
  for (let i = 0; i < 16; i++) E.push({ t: BREAK + 0.3 + i * P, type: 'ting', pitch: 1 + (i % 4) * 0.25, gain: 0.35 });
  E.push({ t: 34.9, type: 'whistleDown' }, { t: 35.2, type: 'blip' });
  E.push({ t: DROP2, type: 'stamp' }, { t: DROP2, type: 'whoosh' }, { t: DROP2, type: 'shimmer' });
  for (let b = 0; DROP2 + b * P < OUT - 0.05; b++) { E.push({ t: DROP2 + b * P, type: b % 2 ? 'snap' : 'swish', pan: b % 4 < 2 ? -0.3 : 0.3 }); if (b % 4 === 0) E.push({ t: DROP2 + b * P, type: 'shimmer' }); }
  E.push({ t: OUT, type: 'whoosh' }, { t: 43.7, type: 'swishBig' }, { t: 44.6, type: 'chimes' }, { t: 46.4, type: 'ting', pitch: 1.5 }, { t: 48.2, type: 'shhk' }, { t: 48.95, type: 'ting', pitch: 2 });
  return E.sort((a, b) => a.t - b.t);
})();
window.TEXTS = t => (t > 46.4 ? [{ id: 'end', text: 'The End', x0: 680, y0: 120, x1: 1240, y1: 280 }] : []);


// ================= INSERTS: hard-cut close-ups on the track's transients =================
// Every insert is a smash cut in and a smash cut out (no dissolves), 3–7 frames long,
// placed on a measured transient (transients.py). Long ones split into a 2-shot staccato burst.
function insertAt(t) {
  for (let i = 0; i < INSERTS.length; i++) { const I = INSERTS[i]; if (t >= I.t && t < I.t + I.d) return { ...I, i }; }
  return null;
}
const SECTION_KINDS = t =>
  t < 3.0 ? ['sparkle', 'texture', 'sparkle'] :
  t < T0 ? ['eye', 'crown', 'glove', 'lips', 'hem'] :
  t < BAR2 ? ['glove', 'hem', 'crown', 'burst', 'eye', 'split'] :
  t < BREAK ? ['split', 'hem', 'burst', 'lips', 'glove', 'crown', 'eye'] :
  t < DROP2 ? ['texture', 'sparkle', 'crown', 'eye'] :
  t < OUT ? ['top', 'burst', 'glove', 'split', 'hem', 'eye'] :
  ['crown', 'sparkle', 'lips'];
function groundAt(t) {
  if (t < T0) return ['turq', 'violet', 'rose', 'sky', 'mustard'][((Math.floor((t - 3.1) / (P * 4)) % 5) + 5) % 5];
  if (t < BREAK) return GROUNDS[Math.floor(Math.floor(beatOf(t) + 1e-6) / 2) % GROUNDS.length][0];
  if (t < DROP2) return 'mint';
  return ['rose', 'turq', 'mustard', 'violet', 'coral', 'lime', 'sky', 'plum'][Math.floor((t - DROP2) / P / 4) % 8];
}
const OPP = { turq: 'coral', violet: 'mustard', rose: 'teal', sky: 'orange', mustard: 'violet', lime: 'plum', coral: 'turq', plum: 'lime', mint: 'rose' };
function drawInsert(ctx, t, I) {
  const kinds = SECTION_KINDS(I.t);
  let k = Math.floor(hash(I.i, 3) * kinds.length), u = (t - I.t) / I.d, sub = 0;
  if (I.d > 0.2 && u >= 0.5) { sub = 1; u = (u - 0.5) * 2; k++; } else if (I.d > 0.2) u *= 2;   // staccato pair
  let kind = kinds[k % kinds.length];
  if (Math.abs(I.t - 3.142) < 0.01) kind = 'crown';            // match cut on the landing crown
  const g = groundAt(I.t), bg = OPP[g] || 'rose', seed = I.i * 7 + sub;
  const tw = twos(t), z = 1 + 0.06 * eo(u) * (hash(seed, 1) < 0.5 ? 1 : -1);   // a snap push or pull inside the shot
  const flip = hash(seed, 2) < 0.5 ? 1 : -1;
  ctx.save();
  ctx.fillStyle = C[bg]; ctx.fillRect(0, 0, 1920, 1080);
  ctx.translate(960, 540); ctx.scale(z * flip, z); ctx.rotate((hash(seed, 4) - 0.5) * 0.25); ctx.translate(-960, -540);
  const G = C[GOWNS[seed % 10][0]], GD = C[GOWNS[seed % 10][1]];
  switch (kind) {
    case 'crown': {      // extreme close-up: the crown fills the frame, glints on the hit
      rays(ctx, 960, 620, 28, 1600, C.white, { rot: tw * 0.4, alpha: 0.25 });
      ctx.save(); ctx.translate(960, 760); drawCrown(ctx, 0, 0, 11, seed); ctx.restore();
      sparkle(ctx, 960 + 380 * flip, 260, 120 * (1 - u * 0.6), { fill: C.white, rot: tw }); break;
    }
    case 'eye': {        // a big eye, lashes, the blink lands on the transient
      plane(ctx, [[-50, -50], [1970, -50], [1970, 1130], [-50, 1130]], C.skin[seed % 5], { grain: 0.3 });
      shape(ctx, spline([[300, 380], [700, 200], [1250, 230], [1620, 430], [1250, 330], [700, 320]], true, 8), { fill: C.hair[seed % 6], line: 6, seed });
      const open = u < 0.35 ? 0.15 : 1;
      shape(ctx, ellipse(960, 600, 150, 230 * open, 40), { fill: C.ink, line: 0, seed: seed + 1, grain: 0 });
      if (open > 0.5) { shape(ctx, ellipse(1010, 510, 46, 60, 20), { fill: C.white, line: 0, grain: 0, seed: 2 }); sparkle(ctx, 900, 690, 40, { fill: C.white, rot: tw }); }
      for (let i = 0; i < 4; i++) ink(ctx, [[840 + i * 80, 600 - 230 * open], [800 + i * 95, 520 - 260 * open - (i === 1 || i === 2 ? 40 : 0)]], 14, { seed: i + seed });
      plane(ctx, ellipse(1380, 860, 170, 100, 30), C.pink, { grain: 0, alpha: 0.9 }); break;
    }
    case 'lips': {
      plane(ctx, [[-50, -50], [1970, -50], [1970, 1130], [-50, 1130]], C.skin[(seed + 2) % 5], { grain: 0.3 });
      const o = u < 0.4 ? 0.2 : 1;
      shape(ctx, spline([[560, 500], [760, 430], [960, 470], [1160, 430], [1360, 500], [1160, 500 + 260 * o], [960, 540 + 280 * o], [760, 500 + 260 * o]], true, 10), { fill: C.coral, line: 7, seed });
      if (o > 0.5) shape(ctx, spline([[700, 560], [960, 600], [1220, 560], [960, 720]], true, 8), { fill: C.white, line: 4, seed: seed + 3 });
      plane(ctx, ellipse(400, 700, 130, 80, 24), C.pink, { grain: 0 }); plane(ctx, ellipse(1520, 700, 130, 80, 24), C.pink, { grain: 0 }); break;
    }
    case 'glove': {      // four-finger glove: a snap, with speed lines
      const a = lerp(-0.5, 0.15, back(clamp(u / 0.4))) * flip;
      ctx.save(); ctx.translate(960, 620); ctx.rotate(a); ctx.scale(5, 5);
      const pts = spline([[-60, 40], [-70, -10], [-62, -60], [-48, -30], [-40, -90], [-24, -40], [-10, -100], [6, -42], [24, -88], [32, -36], [62, -44], [58, -4], [40, 30], [10, 60], [-30, 64]], true, 6);
      shape(ctx, pts, { fill: C.white, line: 2.2, seed, grain: 0.15 });
      for (const x of [-30, -6, 18]) ink(ctx, [[x, -30], [x + 2, 0]], 1.2, { seed: x });
      shape(ctx, [[-50, 50], [40, 34], [52, 110], [-46, 120]], { fill: G, line: 2.2, seed: seed + 2 });
      ctx.restore();
      if (u > 0.3) for (let i = 0; i < 9; i++) { const an = i / 9 * TAU, r0 = 420 + 200 * eo(u), r1 = r0 + 120; ink(ctx, [[960 + Math.cos(an) * r0, 400 + Math.sin(an) * r0 * 0.7], [960 + Math.cos(an) * r1, 400 + Math.sin(an) * r1 * 0.7]], 12, { seed: i }); }
      break;
    }
    case 'hem': {        // low detail shot: skirt hem swishing, a shoe taps the floor
      plane(ctx, [[-50, 760], [1970, 760], [1970, 1130], [-50, 1130]], C.ink, { grain: 0.2, alpha: 0.25 });
      const sw = lerp(-140, 140, eio(u)) * flip;
      const sk = [[-200, -100], [2120, -100], [2120, 640]];
      for (let i = 9; i >= 0; i--) { const x = -200 + i * 258 + sw; sk.push([x + 129, 720], [x, 640]); }
      shape(ctx, spline(sk, true, 6), { fill: G, line: 7, seed, shade: [{ pts: [[1100 + sw, -100], [2120, -100], [2120, 700], [1300 + sw, 700]], color: GD }] });
      for (let i = 0; i < 9; i++) shape(ctx, ellipse(-71 + i * 258 + sw, 690, 18, 18, 12), { fill: C.white, line: 0, grain: 0, seed: i });
      const lift = u < 0.3 ? 40 * (1 - u / 0.3) : 0;
      shape(ctx, spline([[760, 860 - lift], [1080, 830 - lift], [1180, 900 - lift], [1100, 940 - lift], [780, 940 - lift]], true, 8), { fill: C.mustard, line: 7, seed: seed + 5 });
      if (lift === 0) for (let i = 0; i < 5; i++) ink(ctx, [[700 + i * 130, 1000], [660 + i * 150, 1050]], 8, { seed: i });
      break;
    }
    case 'sparkle': {    // atmospheric macro on ink
      ctx.fillStyle = C.ink; ctx.fillRect(-100, -100, 2200, 1300);
      sparkle(ctx, 960, 540, 520 * back(clamp(u / 0.5)), { fill: C[g] || C.mustard, rot: tw * 0.5 });
      for (let i = 0; i < 14; i++) sparkle(ctx, 960 + (hash(i, seed) - 0.5) * 1800, 540 + (hash(seed, i) - 0.5) * 1000, 30 + 40 * hash(i, 9), { fill: C.white, rot: i, alpha: 0.8 });
      break;
    }
    case 'texture': {    // texture shot: tight on the textile
      const cols = ['coral', 'mustard', 'violet', 'rose', 'teal', 'sky'];
      for (let j = -1; j < 4; j++) for (let i = -1; i < 6; i++) {
        const x = 200 + i * 420 + (j & 1) * 210, y = 120 + j * 340 + u * 60, h = hash(i + seed, j);
        const f = C[cols[(i * 5 + j * 3 + seed + 60) % 6]];
        if (h < 0.5) shape(ctx, kidney(x, y, 150, h * 7), { fill: f, line: 6, seed: i * 9 + j, grain: 0.3 });
        else shape(ctx, boomerang(x, y, 150, h * 7), { fill: f, line: 6, seed: i * 9 + j, grain: 0.3 });
      }
      break;
    }
    case 'burst': {      // visual punctuation: hard starburst + colour block
      plane(ctx, [[-100, -100], [960, -100], [960, 1200], [-100, 1200]], C[g] || C.rose, { grain: 0.2 });
      star(ctx, 960, 540, 620 * back(clamp(u / 0.4)), { n: 12, inner: 0.45, rot: tw * 0.3, fill: C.white, line: 8 });
      star(ctx, 960, 540, 260 * back(clamp(u / 0.4)), { n: 8, inner: 0.5, rot: -tw * 0.5, fill: C.mustard, line: 6 });
      break;
    }
    case 'split': {      // fragment: three colour blocks, three princesses, three different poses
      const cs = [C[g] || C.sky, C[bg], C.cream];
      for (let i = 0; i < 3; i++) {
        ctx.save(); ctx.beginPath(); ctx.rect(i * 640, -100, 640, 1300); ctx.clip();
        ctx.fillStyle = cs[i]; ctx.fillRect(i * 640, -100, 640, 1300);
        const c = CROWD[(seed + i * 5) % 40];
        drawPrincess(ctx, i * 640 + 320, 1180 + (i === 1 ? 60 : 0), 1.5, { pose: POSES[(seed + i * 2) % POSES.length], gown: gownFor(seed + i, i === 1 ? bg : g), hairStyle: c.hair, skinI: c.skin, hairI: c.hc, seed: seed + i * 11, hop: i === 1 ? 0 : 40 * (1 - u) });
        ctx.restore();
        if (i) ink(ctx, [[i * 640, -50], [i * 640, 1130]], 10, { seed: i, breaks: 0.1 });
      }
      break;
    }
    case 'top': {        // overhead fragment: one flower-princess, huge, spinning
      rays(ctx, 960, 540, 20, 1600, C.white, { rot: tw * 0.6, alpha: 0.3 });
      drawTop(ctx, 960, 540, 330, tw * 1.5 * flip, { gown: GOWNS[seed % 10], hairI: seed, armOut: u > 0.5 ? 1 : 0, seed });
      break;
    }
  }
  ctx.restore();
  // edge punch: a thin ink frame on the hit frame only (visual accent)
  if (t - I.t < 1 / 24) { ctx.strokeStyle = C.ink; ctx.lineWidth = 24; ctx.strokeRect(12, 12, 1896, 1056); }
}
// sfx for the cuts: a small percussive "snip" per insert (keeps the cuts audible but under the track)
for (const I of INSERTS) EV.push({ t: I.t, type: 'cut', gain: 0.4 + 0.6 * I.s, pan: (hash(I.t, 1) - 0.5) * 0.8 });
EV.sort((a, b) => a.t - b.t);
