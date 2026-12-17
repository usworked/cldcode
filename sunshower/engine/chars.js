// The two lovers, drawn in the style: geometric bodies, egg heads with the nose in the outline,
// glove hands, limited animation (poses change on twos).
// units: feet at (0,0), head top ≈ -560. Facing +x (dir mirrors). Angles: 0 = right, π/2 = down.
import { PAL, VIEW, shape, ink, ellipse, spline, xform, move, rrect, rect, TAU, lerp, reg, path } from './toon.js';

export const C = {
  // HIM: teal coat, navy trousers, pork-pie hat
  coat: '#2F8F8A', coatD: '#1F6764', trou: '#33405E', trouD: '#232D45', hat: '#33405E', band: '#E8B43A',
  // HER: coral dress, mustard ribbon
  dress: '#E4613F', dressD: '#B8452B', dressL: '#F0917A', rib: '#E8B43A', hair: '#3A2621', hairH: '#2C1B17',
  skin: '#F2C7A0', skinD: '#DDA37C',
  umb: '#3B4F8A', umbL: '#7F9CC0', para: '#F3D37F', paraD: '#E8B43A', paraEdge: '#E4613F',
};

const UA = 100, FA = 92;
export function joints(P, which) {
  const sh = which === 'F' ? [38, -384] : [-34, -386];
  const a = P[which === 'F' ? 'armF' : 'armB'] || (which === 'F' ? { a1: 1.3, a2: 1.52 } : { a1: 1.86, a2: 1.7 });
  const el = [sh[0] + Math.cos(a.a1) * UA, sh[1] + Math.sin(a.a1) * UA];
  const ha = [el[0] + Math.cos(a.a2) * FA, el[1] + Math.sin(a.a2) * FA];
  return { sh, el, ha, a2: a.a2 };
}
export function handWorld(P, which) {
  const J = joints(P, which), s = P.s ?? 1, d = P.dir ?? 1;
  return [P.x + J.ha[0] * s * d, P.y + J.ha[1] * s];
}
export function headWorld(P) { const s = P.s ?? 1, d = P.dir ?? 1; return [P.x + 4 * s * d, P.y - 480 * s]; }

// four-finger glove hand
export function drawHand(ctx, x, y, a, kind = 'open', side = 1, k = 1, skin = C.skin) {
  const parts = [], seps = [];
  const E = (cx, cy, rx, ry, rot = 0) => parts.push(ellipse(cx, cy, rx, ry, 18, 0, TAU, rot));
  E(12, 0, 15, 13.5);
  if (kind === 'open') { [-0.62, 0, 0.62].forEach(r => E(12 + Math.cos(r) * 25, Math.sin(r) * 25, 12, 5, r)); E(4, -15 * side, 10, 5, -1.35 * side); }
  else if (kind === 'flat') { [-10, 0, 10].forEach((dy, i) => E(34 + (i === 1 ? 3 : 0), dy, 13, 4.8)); E(10, -15 * side, 9, 5, -0.9 * side); seps.push([[24, -5], [40, -5]], [[24, 5], [40, 5]]); }
  else if (kind === 'point') { E(38, -5 * side, 19, 4.8); E(25, 5 * side, 7, 6); E(20, 11 * side, 6, 5.5); E(8, -14 * side, 8.5, 5, -1.0 * side); }
  else if (kind === 'beck') { E(30, -8 * side, 15, 4.8, -0.25 * side); E(23, 3 * side, 8, 6); E(19, 9 * side, 6, 5.5); E(6, -15 * side, 9, 5, -1.1 * side); }
  else { E(26, -8, 6.5, 6.5); E(28, 1, 6.5, 6.5); E(25, 10, 6, 6); E(12, -14 * side, 9, 5.5, -0.4 * side); seps.push([[22, -3.5], [30, -3.5]], [[22, 5.5], [29, 5.5]]); }
  const Pp = parts.map(p => xform(p, x, y, a, k));
  ctx.save(); ctx.strokeStyle = PAL.ink; ctx.lineWidth = 6 * k * VIEW.lw; ctx.lineJoin = 'round';
  for (const p of Pp) { path(ctx, p); ctx.stroke(); }
  const o = reg(77, 0.6); ctx.fillStyle = skin;
  for (const p of Pp) { path(ctx, move(p, o[0] * 0.5, o[1] * 0.5)); ctx.fill(); }
  ctx.lineWidth = 2.4 * k * VIEW.lw; ctx.lineCap = 'round';
  for (const s2 of seps) { const q = xform(s2, x, y, a, k); ctx.beginPath(); ctx.moveTo(...q[0]); ctx.lineTo(...q[1]); ctx.stroke(); }
  ctx.restore();
}

function ribbon(ctx, pts, w, col, seed) {
  ink(ctx, pts, w, { seed, taper: false, wob: 0.08 });
  const o = reg(seed, 1);
  ink(ctx, move(pts, o[0] * 0.6, o[1] * 0.6), w * 0.66, { seed: seed + 1, taper: false, wob: 0.05, color: col });
}
function arm(ctx, P, which, seed) {
  const J = joints(P, which), col = P.who === 'him' ? C.coat : C.dress;
  const pts = spline([J.sh, [(J.sh[0] + J.el[0]) / 2, (J.sh[1] + J.el[1]) / 2], J.el, [(J.el[0] + J.ha[0]) / 2, (J.el[1] + J.ha[1]) / 2], J.ha], false, 6);
  if (P.who === 'her') { // bare forearm from the elbow, short puff sleeve
    ribbon(ctx, pts, 22, C.skin, seed);
    shape(ctx, ellipse(J.sh[0] + Math.cos(Math.atan2(J.el[1] - J.sh[1], J.el[0] - J.sh[0])) * 22, J.sh[1] + Math.sin(Math.atan2(J.el[1] - J.sh[1], J.el[0] - J.sh[0])) * 22, 26, 22, 16), { fill: C.dress, line: 3.6, seed: seed + 3, grain: 0.2 });
  } else ribbon(ctx, pts, 27, col, seed);
  const hk = P[which === 'F' ? 'handF' : 'handB'] || 'open';
  const prop = P.prop && (P.prop.hand || 'F') === which ? P.prop : null;
  if (prop) drawProp(ctx, prop, J, P);
  drawHand(ctx, J.ha[0], J.ha[1], J.a2, prop ? 'grip' : hk, which === 'F' ? -1 : 1);
  return J;
}

// legs: angle from the hip (π/2 = straight down), knee bend
function leg(ctx, P, i) {
  const L = (P.legs || [])[i] || { a: Math.PI / 2 + (i ? -0.05 : 0.05), k: 0 };
  const hip = [i ? 14 : -16, -272], th = 140, sh = 128;
  const kn = [hip[0] + Math.cos(L.a) * th, hip[1] + Math.sin(L.a) * th];
  const an = [kn[0] + Math.cos(L.a + (L.k || 0)) * sh, kn[1] + Math.sin(L.a + (L.k || 0)) * sh];
  const him = P.who === 'him';
  ribbon(ctx, [hip, kn, an], him ? 40 : 20, him ? (i ? C.trou : C.trouD) : C.skin, 300 + i);
  const fa = L.a + (L.k || 0) - Math.PI / 2;
  shape(ctx, xform(spline([[-14, -10], [8, -13], [30, -4], [26, 4], [-14, 4]], true, 4), an[0], an[1], fa * 0.6), { fill: him ? PAL.ink : C.dressD, line: him ? 0 : 3, off: him ? [0, 0] : undefined, grain: 0, seed: 310 + i });
}

export function drawPerson(ctx, P) {
  ctx.save(); ctx.translate(P.x, P.y); ctx.scale((P.s ?? 1) * (P.dir ?? 1), P.s ?? 1);
  if (P.shadow !== false) { ctx.save(); ctx.globalAlpha = 0.18; ctx.fillStyle = PAL.ink; ctx.beginPath(); ctx.ellipse(6, 2, 96, 12, 0, 0, TAU); ctx.fill(); ctx.restore(); }
  if (P.lift) ctx.translate(0, -P.lift);
  ctx.rotate(P.lean || 0);
  const him = P.who === 'him';
  if (P.prop && P.prop.behind) { /* drawn with arm */ }
  arm(ctx, P, 'B', 70);
  if (him) {
    leg(ctx, P, 0); leg(ctx, P, 1);
    const torso = spline([[-54, -386], [-40, -402], [40, -402], [54, -386], [50, -300], [56, -236], [-52, -236], [-50, -300]], true, 6);
    shape(ctx, torso, { fill: C.coat, line: 4.2, seed: 50, grain: 0.35, breaks: 0.2, shade: [{ pts: [[22, -404], [70, -404], [70, -230], [26, -230]], color: C.coatD, alpha: 0.6 }] });
    ink(ctx, [[2, -398], [6, -244]], 3, { seed: 51, color: C.coatD, taper: false });
    [-360, -320, -280].forEach((y, i) => shape(ctx, ellipse(14, y, 5, 5, 10), { fill: C.band, line: 0, grain: 0, seed: 52 + i }));
    shape(ctx, spline([[-16, -404], [0, -380], [16, -404]], true, 3), { fill: PAL.white, line: 2.6, seed: 55 });
    shape(ctx, spline([[-8, -398], [0, -352], [8, -398]], true, 3), { fill: PAL.coral, line: 2.4, seed: 56 });
  } else {
    leg(ctx, P, 0); leg(ctx, P, 1);
    const sw = P.sway || 0, fl = P.flare || 0;
    const hem = [];
    for (let i = 0; i <= 10; i++) { const u = i / 10, x = lerp(-110 - fl * 50, 110 + fl * 50, u) + sw * 30, y = -150 + Math.sin(u * Math.PI * 4 + sw * 3) * 8 - fl * 30 * Math.sin(u * Math.PI); hem.push([x, y]); }
    const skirt = [[-38, -300], [38, -300], ...hem.slice().reverse()];
    shape(ctx, spline(skirt, true, 4), { fill: C.dress, line: 4, seed: 60, grain: 0.35, breaks: 0.18, shade: [{ pts: [[20, -310], [200, -310], [200, -100], [40, -100]], color: C.dressD, alpha: 0.5 }] });
    ink(ctx, spline(hem.map(([x, y]) => [x, y - 22]), false, 3), 6, { seed: 61, color: C.rib, taper: false });
    const torso = spline([[-42, -386], [-32, -404], [32, -404], [42, -386], [34, -318], [38, -296], [-38, -296], [-34, -318]], true, 6);
    shape(ctx, torso, { fill: C.dress, line: 4, seed: 62, grain: 0.3, breaks: 0.2 });
    shape(ctx, rrect(-38, -308, 77, 14, 5), { fill: C.rib, line: 2.6, seed: 63, grain: 0.2 });
    shape(ctx, ellipse(0, -402, 22, 9, 14), { fill: C.skin, line: 0, grain: 0, seed: 64 });
  }
  // neck
  shape(ctx, rect(-12, -428, 24, 30), { fill: C.skin, line: 0, seed: 65, grain: 0 });
  drawHead(ctx, P);
  arm(ctx, P, 'F', 80);
  ctx.restore();
  if (P.dark) { /* handled by caller overlay */ }
}

function drawHead(ctx, P) {
  const face = P.face || 'neutral', blink = P.blink ?? 0, look = P.look || [0, 0], him = P.who === 'him';
  ctx.save(); ctx.translate(0, -420); ctx.rotate(P.tilt || 0); ctx.translate(0, 420);
  if (!him) { // bun behind
    shape(ctx, ellipse(-50, -540, 40, 36, 22), { fill: C.hair, line: 0, seed: 70, grain: 0.3 });
    ink(ctx, spline([[-84, -520], [-70, -506], [-50, -512]], false, 4), 9, { color: C.rib, seed: 71, taper: false });
    shape(ctx, spline([[-74, -510], [-100, -486], [-78, -490]], true, 4), { fill: C.rib, line: 2.4, seed: 72 });
    shape(ctx, spline([[-4, -566], [-50, -548], [-70, -500], [-64, -450], [-48, -430], [-30, -470], [-8, -514], [30, -516], [58, -514], [58, -536], [32, -562]], true, 6), { fill: C.hair, line: 0, seed: 73, grain: 0.3 });
  } else {
    shape(ctx, spline([[-8, -556], [-52, -540], [-64, -496], [-56, -470], [-40, -486], [-20, -520], [30, -524], [54, -516], [50, -540], [24, -558]], true, 6), { fill: C.hair, line: 0, seed: 74, grain: 0.3 });
  }
  const chain = [[52, -488], [50, -512], [34, -538], [-6, -552], [-44, -536], [-60, -496], [-56, -454], [-38, -424], [-8, -410], [22, -412], [38, -424], [44, -442], [52, -458]];
  const head = [...spline(chain, false, 6), [88, -470]];
  shape(ctx, head, { fill: C.skin, line: 4, seed: 75, grain: 0.15, breaks: 0.12 });
  if (him) {
    // pork-pie hat
    shape(ctx, spline([[-74, -528], [84, -536], [86, -524], [-76, -516]], true, 3), { fill: C.hat, line: 3.6, seed: 76, grain: 0.25 });
    shape(ctx, spline([[-46, -528], [-40, -586], [48, -590], [54, -532]], true, 4), { fill: C.hat, line: 3.6, seed: 77, grain: 0.25 });
    shape(ctx, rect(-44, -548, 96, 14), { fill: C.band, line: 0, seed: 78, grain: 0.1 });
  } else {
    shape(ctx, spline([[-44, -520], [-12, -560], [40, -552], [58, -522], [36, -512], [6, -510], [-20, -504]], true, 6), { fill: C.hair, line: 0, seed: 79, grain: 0.3 });
  }
  [[6, -490], [38, -493]].forEach(([x, y], i) => eye(ctx, x + look[0], y + look[1], face, blink, i, i ? 0.78 : 1, him));
  mouth(ctx, 28, -434, face);
  shape(ctx, ellipse(-14, -458, 11, 7.5, 14), { fill: PAL.pink, line: 0, grain: 0, seed: 81, alpha: him ? 0.5 : 0.9 });
  ctx.restore();
}
function eye(ctx, x, y, face, blink, i, sx, him) {
  if (face === 'happy' || blink > 0.5) {
    ink(ctx, face === 'happy' ? [[x - 8 * sx, y + 3], [x, y - 5], [x + 8 * sx, y + 3]] : [[x - 8 * sx, y], [x + 8 * sx, y]], 4, { seed: 80 + i, taper: false });
  } else if (face === 'sad' || face === 'long') {
    ink(ctx, [[x - 8 * sx, y - 1], [x, y + 4], [x + 8 * sx, y - 1]], 4, { seed: 82 + i, taper: false });
  } else {
    const r = face === 'wow' ? 8.5 : 6.8;
    shape(ctx, ellipse(x, y, r * 0.8 * sx, r * 1.3, 14), { fill: PAL.ink, line: 0, grain: 0, off: [0, 0] });
    shape(ctx, ellipse(x + 1.5, y - 3.5, 2.2, 2.6, 8), { fill: PAL.white, line: 0, grain: 0, off: [0, 0] });
  }
  let by = face === 'wow' ? y - 25 : y - 19, tilt = 0;
  if (face === 'sad' || face === 'long') tilt = i ? 5 : -5;
  if (face === 'focus') tilt = i ? -3 : 3;
  if (!him && (face !== 'sad')) { // lashes
    ink(ctx, [[x + 6 * sx, y - 6], [x + 13 * sx, y - 11]], 2.4, { seed: 86 + i });
  }
  ink(ctx, [[x - 9 * sx, by + tilt], [x + 9 * sx, by - tilt - 2]], 3.4, { seed: 90 + i, taper: true });
}
function mouth(ctx, x, y, face) {
  if (face === 'happy') shape(ctx, spline([[x - 16, y - 6], [x + 12, y - 8], [x + 4, y + 11], [x - 10, y + 9]], true, 6), { fill: PAL.coralD, line: 3.2, seed: 95, grain: 0, breaks: 0 });
  else if (face === 'wow') shape(ctx, ellipse(x - 2, y + 2, 7, 10, 16), { fill: PAL.coralD, line: 3.2, seed: 96, grain: 0, breaks: 0 });
  else if (face === 'sad') ink(ctx, spline([[x - 12, y + 4], [x - 1, y - 3], [x + 9, y + 3]], false, 5), 3.4, { seed: 97 });
  else if (face === 'long') ink(ctx, [[x - 9, y], [x + 7, y]], 3.2, { seed: 98 });
  else ink(ctx, spline([[x - 12, y - 2], [x - 1, y + 4], [x + 9, y - 3]], false, 5), 3.4, { seed: 100 });
}

// umbrella / parasol in the hand. prop: { kind:'umb'|'para', open 0..1, rot (canopy tilt), hand }
export function canopy(ctx, cx, cy, r, kind, open = 1, rot = 0, seed = 200) {
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot);
  const umb = kind === 'umb', n = 8, w = r * (0.25 + 0.75 * open), h = r * (umb ? 0.62 : 0.5) * (0.6 + 0.4 * open);
  const pts = [];
  for (let i = 0; i <= 40; i++) { const u = i / 40, a = Math.PI + u * Math.PI; pts.push([Math.cos(a) * w, Math.sin(a) * h]); }
  for (let i = n; i >= 0; i--) { // scalloped hem
    const x0 = -w + (2 * w) * (i / n), x1 = -w + (2 * w) * ((i - 0.5) / n);
    pts.push([x0, 0]); if (i > 0) pts.push([x1, h * 0.14]);
  }
  shape(ctx, pts, { fill: umb ? C.umb : C.para, line: 4, seed, grain: 0.3, breaks: 0.15,
    shade: [{ pts: [[w * 0.15, -h * 1.2], [w * 1.2, -h * 1.2], [w * 1.2, h], [w * 0.4, h]], color: umb ? '#2B3A6A' : C.paraD, alpha: 0.6 }] });
  for (let i = 1; i < n; i++) { const x = -w + 2 * w * i / n; ink(ctx, spline([[0, -h], [x * 0.55, -h * 0.75], [x, 0]], false, 4), 2.6, { seed: seed + i, color: umb ? C.umbL : C.paraEdge, taper: true }); }
  if (!umb) for (let i = 0; i < n; i++) shape(ctx, ellipse(-w + 2 * w * (i + 0.5) / n, h * 0.05, 6, 6, 10), { fill: C.paraEdge, line: 0, grain: 0, seed: seed + 20 + i });
  ink(ctx, [[0, -h], [0, -h - r * 0.14]], 5, { seed: seed + 30, taper: false });
  ctx.restore();
}
function drawProp(ctx, prop, J, P) {
  const [hx, hy] = J.ha, L = prop.len ?? 300, a = prop.rot ?? -Math.PI / 2;
  const tx = hx + Math.cos(a) * L, ty = hy + Math.sin(a) * L;
  ink(ctx, [[hx - Math.cos(a) * 30, hy - Math.sin(a) * 30], [tx, ty]], 5, { seed: 210, taper: false, wob: 0.05 });
  // crook handle
  ink(ctx, spline([[hx - Math.cos(a) * 30, hy - Math.sin(a) * 30], [hx - Math.cos(a) * 46 + 12, hy - Math.sin(a) * 46 + 4], [hx - Math.cos(a) * 34 + 22, hy - Math.sin(a) * 34]], false, 4), 6, { seed: 211, taper: false });
  canopy(ctx, tx, ty, prop.r ?? 230, prop.kind, prop.open ?? 1, a + Math.PI / 2, 220);
}
// world position of the canopy centre for a pose (for focal tracking)
export function canopyWorld(P) {
  const prop = P.prop; if (!prop) return headWorld(P);
  const J = joints(P, prop.hand || 'F'), L = prop.len ?? 300, a = prop.rot ?? -Math.PI / 2, s = P.s ?? 1, d = P.dir ?? 1;
  return [P.x + (J.ha[0] + Math.cos(a) * L) * s * d, P.y + (J.ha[1] + Math.sin(a) * L - (prop.r ?? 230) * 0.3) * s];
}
