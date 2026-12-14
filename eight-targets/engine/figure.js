// Side-view full-body figures for the class: Meena (the instructor) and Arjun (the volunteer).
// Held body, moving limbs (limited animation). Feet on the ground at (x, y); height ≈ 560 at s = 1.
// Limb angles: 0 = straight down, positive = toward the way the figure faces (dir = ±1).
import { PAL, shape, ink, ellipse, spline, xform, move, rrect, rect, TAU, clamp, lerp, reg, path } from './toon.js';
import { drawHand } from './chars.js';

export const MEENA = { skin: '#EBC09A', skinD: '#D6A27A', hair: '#2A1E1A', top: '#E8B43A', topD: '#C08A1E', leg: '#3FA7A0', legD: '#257A74', accent: '#E4613F', lashes: true, bun: true, s: 0.95 };
export const ARJUN = { skin: '#B98058', skinD: '#9C6644', hair: '#231a17', top: '#E4613F', topD: '#B8452B', leg: '#3B4766', legD: '#2A3350', s: 1.05 };

const TH = 135, SH = 130, UA = 100, FA = 95, HIP = -265, SHO = -470;
const P = (o, a, L, d) => [o[0] + Math.sin(a) * L * d, o[1] + Math.cos(a) * L];
// joints in world-ish local units (before scale), dir applied
export function joints(pose) {
  const d = pose.dir ?? 1, lean = pose.lean ?? 0, drop = pose.drop ?? 0;
  const hip = [0, HIP + drop];
  const sho = [hip[0] + Math.sin(lean) * (HIP - SHO) * d, hip[1] - Math.cos(lean) * (HIP - SHO)];
  const L = w => { const A = pose['leg' + w] || { a1: w === 'F' ? 0.08 : -0.08, a2: 0 }; const k = P(hip, A.a1, TH, d); return { hip, knee: k, foot: P(k, A.a2, SH, d) }; };
  const A = w => { const A = pose['arm' + w] || { a1: w === 'F' ? 0.15 : -0.1, a2: 0.1 }; const e = P(sho, A.a1, UA, d); return { sho, el: e, ha: P(e, A.a2, FA, d), a: A }; };
  return { hip, sho, legF: L('F'), legB: L('B'), armF: A('F'), armB: A('B'), head: [sho[0] + Math.sin(lean) * 75 * d, sho[1] - 80] };
}
export function toWorld(pose, p) { const s = pose.s ?? 1; return [pose.x + p[0] * s, pose.y + p[1] * s]; }

function limb(ctx, pts, w, col, seed) {
  const S = spline(pts, false, 8);
  ink(ctx, S, w + 9, { seed, taper: false, wob: 0.06 });
  const o = reg(seed, 1); ink(ctx, move(S, o[0] * 0.5, o[1] * 0.5), w, { seed: seed + 1, taper: false, wob: 0.04, color: col });
}
function foot(ctx, p, d, C, seed) {
  shape(ctx, spline([[p[0] - 14 * d, p[1] - 8], [p[0] + 8 * d, p[1] - 12], [p[0] + 34 * d, p[1] - 2], [p[0] + 30 * d, p[1] + 6], [p[0] - 16 * d, p[1] + 6]], true, 4), { fill: C.footCol || PAL.ink, line: 0, seed, grain: 0, off: [0, 0] });
}
export function drawFigure(ctx, C, pose, t = 0) {
  const d = pose.dir ?? 1, J = joints(pose);
  ctx.save(); ctx.translate(pose.x, pose.y); const s = pose.s ?? C.s ?? 1; ctx.scale(s, s);
  // shadow
  ctx.save(); ctx.globalAlpha = 0.15; ctx.fillStyle = PAL.ink; ctx.beginPath(); ctx.ellipse(0, 4, 90, 10, 0, 0, TAU); ctx.fill(); ctx.restore();
  // back limbs
  limb(ctx, [J.legB.hip, J.legB.knee, J.legB.foot], 34, C.legD, 10); foot(ctx, J.legB.foot, d, C, 11);
  limb(ctx, [J.armB.sho, J.armB.el, J.armB.ha], 22, C.topD, 12);
  drawHand(ctx, J.armB.ha[0], J.armB.ha[1], Math.atan2(J.armB.ha[1] - J.armB.el[1], J.armB.ha[0] - J.armB.el[0]), J.armB.a.hand || 'grip', -d, 1.05, C.skin);
  // torso
  const n = [-(J.sho[1] - J.hip[1]), J.sho[0] - J.hip[0]], nl = Math.hypot(...n); const nx = n[0] / nl, ny = n[1] / nl;
  const w1 = 44, w2 = 40;
  const T = [[J.sho[0] + nx * w1, J.sho[1] + ny * w1], [J.sho[0] - nx * w1, J.sho[1] - ny * w1], [J.hip[0] - nx * w2, J.hip[1] - ny * w2 + 18], [J.hip[0] + nx * w2, J.hip[1] + ny * w2 + 18]];
  shape(ctx, spline(T, true, 4), { fill: C.top, line: 4, seed: 20, grain: 0.3, breaks: 0.18 });
  if (C.bun) ink(ctx, [[J.hip[0] - 40, J.hip[1] + 6], [J.hip[0] + 40, J.hip[1] + 6]], 3, { seed: 21, color: C.topD, taper: false });
  // head (profile facing dir): one outline, nose included
  const [hx, hy] = J.head;
  shape(ctx, rect(hx - 14 - 4 * d, hy + 40, 30, 50), { fill: C.skin, line: 0, seed: 29, grain: 0 });
  const prof = spline([[-46, -40], [-10, -66], [34, -54], [52, -18], [50, 0], [64, 14], [50, 20], [46, 44], [20, 62], [-26, 56], [-52, 20]], true, 6).map(([x, y]) => [hx + x * d, hy + y]);
  if (C.bun) { // the neat poofy bun, high at the back
    shape(ctx, ellipse(hx - 44 * d, hy - 66, 38, 34, 24), { fill: C.hair, line: 0, seed: 30, grain: 0.3 });
    ink(ctx, spline([[hx - 70 * d, hy - 70], [hx - 44 * d, hy - 88], [hx - 20 * d, hy - 70]], false, 6), 2.5, { seed: 31, color: '#4a3a33' });
    ink(ctx, [[hx - 30 * d, hy - 40], [hx - 18 * d, hy - 46]], 5, { seed: 32, color: C.accent, taper: false });
  }
  shape(ctx, prof, { fill: C.skin, line: 4, seed: 33, grain: 0.15, breaks: 0.2 });
  const hair = C.bun ? [[-54, 22], [-58, -28], [-24, -68], [26, -66], [44, -40], [8, -46], [-20, -30], [-34, 8]] : [[-54, 18], [-56, -34], [-20, -72], [30, -68], [50, -38], [14, -44], [-18, -26], [-34, 10]];
  shape(ctx, spline(hair, true, 6).map(([x, y]) => [hx + x * d, hy + y]), { fill: C.hair, line: 0, seed: 34, grain: 0.3 });
  // eye
  const ex = hx + 26 * d, ey = hy - 8, big = C.lashes ? 1.25 : 1;
  const fx = pose.face || 'neutral';
  if (fx === 'squint' || fx === 'giggle') ink(ctx, spline([[ex - 12 * d, ey + 2], [ex, ey - 6], [ex + 10 * d, ey + 2]], false, 5), 3.6, { seed: 35 });
  else {
    shape(ctx, ellipse(ex, ey, 11 * big, 13 * big * (fx === 'wow' ? 1.3 : 1), 20), { fill: PAL.white, line: 2.6, seed: 36, grain: 0, off: [0, 0] });
    ctx.fillStyle = PAL.ink; ctx.beginPath(); ctx.arc(ex + 4 * d, ey + 1, 6 * big, 0, TAU); ctx.fill();
    ctx.fillStyle = PAL.white; ctx.beginPath(); ctx.arc(ex + 6 * d, ey - 2, 2, 0, TAU); ctx.fill();
  }
  if (C.lashes) for (let k = 0; k < 3; k++) ink(ctx, [[ex + (2 + k * 5) * d, ey - 14 * big], [ex + (6 + k * 7) * d, ey - 22 * big]], 2.6, { seed: 37 + k });
  ink(ctx, [[ex - 12 * d, ey - 24 - (fx === 'wow' ? 8 : 0)], [ex + 12 * d, ey - 26 - (fx === 'wow' ? 8 : 0)]], 4, { seed: 40 });
  // mouth
  const mx = hx + 34 * d, my = hy + 34;
  if (fx === 'giggle' || fx === 'purse') { shape(ctx, ellipse(mx, my, 7, 6, 12), { fill: C.accent || '#B8452B', line: 2.4, seed: 41, grain: 0, off: [1, 1] }); ink(ctx, [[mx - 16 * d, my - 4], [mx - 10 * d, my]], 2.4, { seed: 42 }); }
  else if (fx === 'wow') shape(ctx, ellipse(mx - 2 * d, my, 8, 12, 12), { fill: '#5A2A22', line: 2.4, seed: 43, grain: 0, off: [0, 0] });
  else if (fx === 'talk') shape(ctx, ellipse(mx - 2 * d, my, 9, 3 + 7 * (pose.open ?? 0.5), 12), { fill: '#5A2A22', line: 2.4, seed: 44, grain: 0, off: [0, 0] });
  else ink(ctx, spline([[mx - 14 * d, my - 2], [mx - 2 * d, my + 4], [mx + 6 * d, my - 2]], false, 5), 3, { seed: 45 });
  if (C.lashes) shape(ctx, ellipse(hx + 8 * d, hy + 18, 9, 6, 12), { fill: '#F0917A', line: 0, seed: 46, grain: 0, alpha: 0.6 });
  if (pose.sweat) shape(ctx, ellipse(hx - 30 * d, hy - 30, 5, 8, 10), { fill: PAL.white, line: 2, seed: 47, grain: 0 });
  // front limbs
  limb(ctx, [J.legF.hip, J.legF.knee, J.legF.foot], 36, C.leg, 50); foot(ctx, J.legF.foot, d, C, 51);
  limb(ctx, [J.armF.sho, J.armF.el, J.armF.ha], 24, C.top, 52);
  drawHand(ctx, J.armF.ha[0], J.armF.ha[1], Math.atan2(J.armF.ha[1] - J.armF.el[1], J.armF.ha[0] - J.armF.el[0]), J.armF.a.hand || 'grip', d, 1.1, C.skin);
  ctx.restore();
  return J;
}
