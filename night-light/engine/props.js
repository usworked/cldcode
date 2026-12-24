// NIGHT LIGHT — props and set pieces in the Mid-century Cartoon style (toon.js).
import { PAL, shape, ink, ellipse, spline, xform, move, rrect, rect, TAU, clamp, lerp, path, starPts, sparkle, twos, hash, text } from './toon.js';
import { COL } from './cast.js';

export const LT = { light: '#F6D77E', lightL: '#FCEFC6', lightD: '#E3B85A', glassOff: '#97A2B6', glassOffD: '#7E8AA0' };

// ------------------------------------------------------------ desk lamp (cone shade on an elbow arm)
// (x,y) = centre of the base on the desk top. Returns the world position of the shade rim and the beam axis angle.
export function deskLamp(ctx, x, y, o = {}) {
  const { on = true, k = 1, tip = 0, shade = '#D9A23A', seed = 500, flip = 1, aim = 0.35 } = o;
  ctx.save(); ctx.translate(x, y); ctx.rotate(tip); ctx.scale(k * flip, k);
  shape(ctx, ellipse(0, -7, 38, 11, 24), { fill: '#3B4766', line: 3.2, seed, grain: 0.2 });
  const stem = [[0, -12], [-8, -72], [6, -122], [42, -136]];
  ink(ctx, spline(stem, false, 6), 10, { seed: seed + 1, taper: false, wob: 0.1 });
  ink(ctx, move(spline(stem, false, 6), 1.5, 1), 4.5, { seed: seed + 2, taper: false, color: COL.chrome, wob: 0.1 });
  const A = -aim, C = [48, -132];
  const sh = xform([[-20, -18], [20, -18], [44, 30], [-44, 30]], C[0], C[1], A);
  shape(ctx, sh, { fill: shade, line: 3.6, seed: seed + 3, grain: 0.3, shade: [{ pts: xform([[-50, 12], [50, 12], [50, 40], [-50, 40]], C[0], C[1], A), color: '#B07F28', alpha: 0.55 }] });
  const rim = xform([[0, 30]], C[0], C[1], A)[0];
  shape(ctx, ellipse(rim[0], rim[1], 44, 9, 20, 0, TAU, A), { fill: on ? LT.lightL : '#6E6A66', line: 3, seed: seed + 4, grain: 0 });
  ctx.restore();
  // world coords of the rim centre and the beam axis
  const c = Math.cos(tip), s = Math.sin(tip), lx = rim[0] * k * flip, ly = rim[1] * k;
  const ax = -Math.sin(A) * flip, ay = Math.cos(A);
  return { rim: [x + c * lx - s * ly, y + s * lx + c * ly], ang: Math.atan2(s * ax + c * ay, c * ax - s * ay), w: 44 * k };
}

// ------------------------------------------------------------ desk with a drawer pedestal
// (x,y) = top-left of the top; w wide; legs reach down to floor y + h
export function desk(ctx, x, y, w, h, o = {}) {
  const { seed = 520, top = '#C9955D', front = '#A2713F', side = 1 } = o;
  const ped = side > 0 ? [x + w - w * 0.36, x + w - 10] : [x + 10, x + w * 0.36];
  // legs (tapered) on the open side
  const lx = side > 0 ? x + 26 : x + w - 26;
  shape(ctx, [[lx - 9, y + 14], [lx + 9, y + 14], [lx + 4, y + h], [lx - 4, y + h]], { fill: front, line: 3, seed: seed + 1, grain: 0.2 });
  // pedestal
  shape(ctx, rect(ped[0], y + 14, ped[1] - ped[0], h - 22), { fill: front, line: 3.4, seed: seed + 2, grain: 0.3, shade: [{ pts: rect(ped[0], y + 14, 14, h), color: '#86592E', alpha: 0.8 }] });
  for (let i = 0; i < 3; i++) {
    const dy = y + 28 + i * (h - 40) / 3;
    ink(ctx, [[ped[0] + 8, dy + (h - 40) / 3 - 6], [ped[1] - 8, dy + (h - 40) / 3 - 6]], 2.6, { seed: seed + 3 + i, taper: false });
    shape(ctx, rrect((ped[0] + ped[1]) / 2 - 14, dy + 12, 28, 7, 3), { fill: COL.chrome, line: 2, seed: seed + 6 + i, grain: 0 });
  }
  shape(ctx, [[ped[0] + 6, y + h - 8], [ped[1] - 6, y + h - 8], [ped[1] - 10, y + h], [ped[0] + 10, y + h]], { fill: PAL.ink, line: 0, off: [0, 0], grain: 0 });
  // top slab
  shape(ctx, rect(x - 8, y, w + 16, 16), { fill: top, line: 3.6, seed: seed + 9, grain: 0.3, breaks: 0.15, shade: [{ pts: rect(x - 10, y + 10, w + 20, 8), color: '#A2713F', alpha: 0.7 }] });
}

// ------------------------------------------------------------ swivel chair (side view); (x,y) floor centre
export function chair(ctx, x, y, o = {}) {
  const { seed = 540, col = '#6E4A6B', colD = '#54385A', k = 1, turn = 0 } = o;
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  ink(ctx, [[0, -10], [0, -86]], 9, { seed: seed + 1, taper: false, color: PAL.ink });
  [[-46, 0], [0, 4], [46, 0]].forEach(([dx, dy], i) => { ink(ctx, [[0, -14], [dx, dy - 6]], 7, { seed: seed + 2 + i, taper: false }); shape(ctx, ellipse(dx, dy - 4, 7, 7, 10), { fill: PAL.ink, line: 0, off: [0, 0], grain: 0 }); });
  const sw = Math.cos(turn), bx = -38 * sw;
  shape(ctx, rrect(-54, -104, 108, 24, 10), { fill: col, line: 3.4, seed: seed + 6, grain: 0.3 });
  ink(ctx, [[bx * 0.4, -96], [bx, -150]], 7, { seed: seed + 7, taper: false });
  const bw = 30 + 50 * Math.abs(Math.sin(turn)) + 14;
  shape(ctx, rrect(bx - bw / 2, -214, bw, 80, 16), { fill: col, line: 3.4, seed: seed + 8, grain: 0.3, shade: [{ pts: rect(bx - bw / 2, -160, bw, 30), color: colD, alpha: 0.8 }] });
  ctx.restore();
}

// ------------------------------------------------------------ the watchman's thermos and its cup
export function thermos(ctx, x, y, o = {}) {
  const { k = 1, seed = 560, cap = true, tilt = 0 } = o;
  ctx.save(); ctx.translate(x, y); ctx.rotate(tilt); ctx.scale(k, k);
  shape(ctx, rrect(-24, -118, 48, 118, 12), { fill: COL.oCoatD, line: 3.4, seed, grain: 0.3, shade: [{ pts: rect(10, -120, 20, 120), color: '#1B5753', alpha: 0.7 }] });
  shape(ctx, rect(-24, -76, 48, 16), { fill: COL.badge, line: 2.6, seed: seed + 1, grain: 0.1 });
  shape(ctx, rect(-17, -134, 34, 18), { fill: PAL.ink, line: 0, off: [0, 0], grain: 0 });
  if (cap) shape(ctx, [[-22, -134], [22, -134], [18, -170], [-18, -170]], { fill: PAL.paperD, line: 3, seed: seed + 2, grain: 0.2 });
  ctx.restore();
}
// cup (the thermos cap) with steam; (x,y) bottom centre
export function cup(ctx, x, y, t, o = {}) {
  const { k = 1, seed = 570, steam = 1, fill = 1, tilt = 0 } = o;
  ctx.save(); ctx.translate(x, y); ctx.rotate(tilt); ctx.scale(k, k);
  shape(ctx, [[-24, -44], [24, -44], [19, 0], [-19, 0]], { fill: PAL.paperD, line: 3.4, seed, grain: 0.2, shade: [{ pts: rect(8, -50, 20, 54), color: PAL.paperDD, alpha: 0.9 }] });
  if (fill > 0) shape(ctx, ellipse(0, -42, 21, 5, 16), { fill: '#A8704A', line: 2, seed: seed + 1, grain: 0 });
  shape(ctx, spline([[22, -36], [40, -32], [38, -14], [20, -10]], false, 5).concat(spline([[19, -16], [30, -18], [31, -30], [23, -31]], false, 5)), { fill: PAL.paperD, line: 3, seed: seed + 2, grain: 0 });
  ctx.restore();
  if (steam > 0) steamCurls(ctx, x, y - 50 * k, t, { k, alpha: steam, seed: seed + 5 });
}
export function steamCurls(ctx, x, y, t, o = {}) {
  const { k = 1, alpha = 1, seed = 580, n = 3, color = PAL.white } = o;
  const tt = twos(t);
  for (let i = 0; i < n; i++) {
    const ph = (tt * 0.9 + i / n) % 1, bx = x + (i - (n - 1) / 2) * 16 * k, by = y - ph * 70 * k;
    const pts = []; for (let j = 0; j <= 10; j++) { const u = j / 10; pts.push([bx + Math.sin(u * 5 + tt * 4 + i * 2) * 8 * k, by - u * 46 * k]); }
    ink(ctx, pts, 4.4 * k, { color, alpha: alpha * Math.sin(ph * Math.PI) * 0.95, seed: seed + i, taper: true, wob: 0.3 });
  }
}

// ------------------------------------------------------------ clocks
export function clockFace(ctx, cx, cy, r, hh, mm, o = {}) {
  const { seed = 600, face = PAL.white, rim = '#3B4766', nums = true, line = 3.4 } = o;
  shape(ctx, ellipse(cx, cy, r + r * 0.12, r + r * 0.12, 40), { fill: rim, line, seed, grain: 0.25 });
  shape(ctx, ellipse(cx, cy, r, r, 40), { fill: face, line: line * 0.8, seed: seed + 1, grain: 0.15 });
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * TAU, r0 = r * (i % 3 === 0 ? 0.74 : 0.82);
    if (nums && i % 3 === 0) continue;
    ink(ctx, [[cx + Math.cos(a) * r0, cy + Math.sin(a) * r0], [cx + Math.cos(a) * r * 0.92, cy + Math.sin(a) * r * 0.92]], Math.max(1.6, r * 0.045), { seed: seed + 2 + i, taper: false });
  }
  if (nums) [['12', 0], ['3', 1], ['6', 2], ['9', 3]].forEach(([s, i]) => { const a = -Math.PI / 2 + i * Math.PI / 2;
    text(ctx, s, cx + Math.cos(a) * r * 0.74, cy + Math.sin(a) * r * 0.74 + r * 0.1, { font: `${Math.round(r * 0.3)}px Slab`, fill: PAL.ink, align: 'center', base: 'middle', off: [0, 0] }); });
  const ha = ((hh % 12) + mm / 60) / 12 * TAU - Math.PI / 2, ma = mm / 60 * TAU - Math.PI / 2;
  ink(ctx, [[cx, cy], [cx + Math.cos(ha) * r * 0.5, cy + Math.sin(ha) * r * 0.5]], r * 0.1, { seed: seed + 20, taper: false, wob: 0.1 });
  ink(ctx, [[cx, cy], [cx + Math.cos(ma) * r * 0.78, cy + Math.sin(ma) * r * 0.78]], r * 0.06, { seed: seed + 21, taper: false, wob: 0.1 });
  shape(ctx, ellipse(cx, cy, r * 0.08, r * 0.08, 12), { fill: COL.scarf, line: 0, off: [0, 0], grain: 0 });
}
// lobby long-case clock; (x,y) floor centre; swing = pendulum angle
export function tallClock(ctx, x, y, hh, mm, swing, o = {}) {
  const { seed = 620, k = 1, col = '#7B4B2E', colD = '#5A3520' } = o;
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  shape(ctx, [[-50, 0], [50, 0], [44, -20], [-44, -20]], { fill: colD, line: 3.4, seed, grain: 0.3 });
  shape(ctx, rect(-38, -330, 76, 312), { fill: col, line: 3.6, seed: seed + 1, grain: 0.35, shade: [{ pts: rect(14, -340, 30, 340), color: colD, alpha: 0.8 }] });
  // pendulum window
  shape(ctx, rrect(-22, -300, 44, 230, 20), { fill: '#3B2A2A', line: 3, seed: seed + 2, grain: 0.2 });
  ctx.save(); path(ctx, rrect(-22, -300, 44, 230, 20)); ctx.clip();
  const px = Math.sin(swing) * 170, py = -296 + Math.cos(swing) * 170;
  ink(ctx, [[0, -296], [px, py]], 4, { seed: seed + 3, taper: false, color: COL.badge });
  shape(ctx, ellipse(px, py, 15, 15, 16), { fill: COL.badge, line: 3, seed: seed + 4, grain: 0.1 });
  ctx.restore();
  // hood
  shape(ctx, [[-58, -330], [58, -330], [58, -470], [0, -510], [-58, -470]], { fill: col, line: 3.6, seed: seed + 5, grain: 0.35, shade: [{ pts: rect(20, -520, 40, 200), color: colD, alpha: 0.8 }] });
  shape(ctx, starPts(0, -520, 18, 4, 0.3, 0), { fill: COL.badge, line: 2.4, seed: seed + 6, grain: 0 });
  ctx.restore();
  clockFace(ctx, x, y - 406 * k, 44 * k, hh, mm, { seed: seed + 10, nums: false });
}

// ------------------------------------------------------------ lift: doors and the semicircle dial
export function liftDial(ctx, cx, cy, r, floor, o = {}) {
  const { seed = 640, lit = 0, line = 3.6, lamp = 0 } = o;
  const arc = ellipse(cx, cy, r, r, 40, Math.PI, TAU);
  shape(ctx, [...arc, [cx + r, cy + r * 0.12], [cx - r, cy + r * 0.12]], { fill: '#B08A3E', line, seed, grain: 0.3 });
  const inner = ellipse(cx, cy, r * 0.84, r * 0.84, 40, Math.PI, TAU);
  shape(ctx, [...inner, [cx + r * 0.84, cy], [cx - r * 0.84, cy]], { fill: lit > 0 ? LT.lightL : PAL.paperD, line: line * 0.8, seed: seed + 1, grain: 0.15 });
  for (let i = 1; i <= 12; i++) {
    const a = Math.PI + (i - 1) / 11 * Math.PI;
    ink(ctx, [[cx + Math.cos(a) * r * 0.66, cy + Math.sin(a) * r * 0.66], [cx + Math.cos(a) * r * 0.78, cy + Math.sin(a) * r * 0.78]], Math.max(1.5, r * 0.03), { seed: seed + 2 + i, taper: false });
    if (o.nums !== false && (i === 1 || i % 3 === 0 || i === 12)) text(ctx, String(i), cx + Math.cos(a) * r * 0.5, cy + Math.sin(a) * r * 0.5 + r * 0.06, { font: `${Math.round(r * 0.17)}px Slab`, fill: PAL.ink, align: 'center', base: 'middle', off: [0, 0] });
  }
  const a = Math.PI + (clamp(floor, 1, 12) - 1) / 11 * Math.PI;
  ink(ctx, [[cx, cy], [cx + Math.cos(a) * r * 0.74, cy + Math.sin(a) * r * 0.74]], Math.max(2.5, r * 0.05), { seed: seed + 20, taper: true, color: COL.scarfD });
  shape(ctx, ellipse(cx, cy, r * 0.09, r * 0.09, 14), { fill: PAL.ink, line: 0, off: [0, 0], grain: 0 });
  // little call lamp above the dial
  shape(ctx, ellipse(cx, cy - r - r * 0.16, r * 0.08, r * 0.08, 12), { fill: lamp > 0 ? LT.light : '#6E6A66', line: line * 0.7, seed: seed + 21, grain: 0 });
}
export function liftDoors(ctx, x, y, w, h, o = {}) {
  const { seed = 660, col = '#B08A3E', colD = '#8A6A2C' } = o;
  shape(ctx, rect(x - 22, y - h - 22, w + 44, h + 22), { fill: '#5E4A3E', line: 3.6, seed, grain: 0.3 });
  for (let s = 0; s < 2; s++) {
    const px = x + s * w / 2;
    shape(ctx, rect(px, y - h, w / 2, h), { fill: col, line: 3.2, seed: seed + 1 + s, grain: 0.3, shade: [{ pts: rect(px + w / 2 - 14, y - h, 14, h), color: colD, alpha: 0.8 }] });
    // deco chevrons
    for (let i = 0; i < 3; i++) { const cy = y - h * 0.62 + i * 26, cx = px + w / 4; ink(ctx, [[cx - w * 0.16, cy + 16], [cx, cy], [cx + w * 0.16, cy + 16]], 3, { seed: seed + 4 + i + s * 3, taper: false }); }
  }
}

// ------------------------------------------------------------ office door with a frosted glass panel
// (x,y) bottom-left on the floor; lit 0..1; shadow {u (0..1 across the glass), h (fraction of glass height), ph, dir}
export function door(ctx, x, y, w, h, o = {}) {
  const { seed = 680, lit = 0, frame = '#6C4F37', slab = '#8C6A4C', slabD = '#6C4F37', open = 0, knob = 0 } = o;
  shape(ctx, rect(x - 14, y - h - 14, w + 28, h + 14), { fill: frame, line: 3.6, seed, grain: 0.25, breaks: 0.15 });
  if (open > 0) {   // swung inward: show the dark gap and a narrowing slab
    shape(ctx, rect(x, y - h, w, h), { fill: '#2A2230', line: 0, off: [0, 0], grain: 0 });
    if (o.inside) { ctx.save(); path(ctx, rect(x, y - h, w, h)); ctx.clip(); o.inside(ctx, x, y - h, w, h); ctx.restore(); }
  }
  const ww = w * (1 - open * 0.82);
  shape(ctx, rect(x, y - h, ww, h), { fill: slab, line: 3.4, seed: seed + 1, grain: 0.3, shade: [{ pts: rect(x + ww - 12, y - h, 12, h), color: slabD, alpha: 0.8 }] });
  const gx = x + ww * 0.14, gy = y - h + h * 0.08, gw = ww * 0.72, gh = h * 0.46;
  const glass = rrect(gx, gy, gw, gh, 6);
  const gl = clamp(lit);
  shape(ctx, glass, { fill: gl > 0.5 ? LT.light : LT.glassOff, line: 3, seed: seed + 2, grain: 0.2, breaks: 0.1 });
  if (gl > 0.5) shape(ctx, rrect(gx + gw * 0.18, gy + gh * 0.12, gw * 0.64, gh * 0.76, 6), { fill: LT.lightL, line: 0, seed: seed + 3, grain: 0.1 });
  if (o.shadow && gl > 0.5) { ctx.save(); path(ctx, glass); ctx.clip();
    const S = o.shadow, sx = gx + gw * S.u, sy = gy + gh + 10;
    watchShadow(ctx, sx, sy, gh * (S.h ?? 1.0), { ph: S.ph ?? 0, dir: S.dir ?? -1, alpha: S.alpha ?? 0.8 });
    ctx.restore(); }
  // knob (turns)
  const kx = x + ww - 18, ky = y - h * 0.45;
  shape(ctx, ellipse(kx, ky, 10, 10, 14), { fill: COL.badge, line: 2.6, seed: seed + 4, grain: 0 });
  ink(ctx, [[kx - Math.cos(knob) * 7, ky - Math.sin(knob) * 7], [kx + Math.cos(knob) * 7, ky + Math.sin(knob) * 7]], 2.4, { seed: seed + 5, taper: false, color: '#8A6A2C' });
  // number plate (blank brass)
  shape(ctx, rrect(x + ww / 2 - 20, gy + gh + 22, 40, 14, 4), { fill: COL.badge, line: 2, seed: seed + 6, grain: 0 });
  return { glass, gx, gy, gw, gh, knob: [kx, ky] };
}

// the watchman's shadow: tall (the lamp is low), capped, with a cane. (x,y) = feet; h = height
export function watchShadow(ctx, x, y, h, o = {}) {
  const { ph = 0, dir = -1, alpha = 0.8, color = '#7A5A30' } = o;
  ctx.save(); ctx.translate(x, y); ctx.scale(dir * h / 300, h / 300); ctx.globalAlpha *= alpha; ctx.fillStyle = color;
  const sw = Math.sin(ph * TAU) * 0.3;
  ctx.beginPath();
  // legs
  ctx.save(); ctx.translate(0, -110); ctx.rotate(sw); ctx.fillRect(-9, 0, 18, 110); ctx.restore();
  ctx.save(); ctx.translate(4, -110); ctx.rotate(-sw); ctx.fillRect(-9, 0, 18, 110); ctx.restore();
  // round coat
  path(ctx, spline([[-34, -230], [30, -236], [52, -150], [44, -96], [-40, -96], [-50, -160]], true, 6)); ctx.fill();
  // head + peaked cap
  ctx.beginPath(); ctx.ellipse(6, -258, 28, 30, 0, 0, TAU); ctx.fill();
  path(ctx, [[-26, -270], [-22, -306], [30, -310], [34, -280], [62, -276], [62, -268], [-26, -266]]); ctx.fill();
  // nose bump + cane
  ctx.beginPath(); ctx.ellipse(36, -252, 10, 8, 0, 0, TAU); ctx.fill();
  const cx = 64 + Math.sin(ph * TAU) * 10;
  ctx.fillRect(cx - 4, -150, 8, 150);
  path(ctx, spline([[cx, -146], [cx - 2, -170], [cx - 22, -172], [cx - 28, -158]], false, 5), false); ctx.lineWidth = 9; ctx.strokeStyle = color; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(44, -200); ctx.lineTo(cx, -150); ctx.lineWidth = 16; ctx.stroke();
  ctx.restore();
}

// ------------------------------------------------------------ the tower facade
// floor f 1..12 above a 200-unit-tall ground floor; column c 1..9. Street level y = 0.
export const winPos = (f, c) => [(c - 5) * 104, -200 - (f - 0.5) * 112];
export const FACE = [[11, 3], [11, 7], [9, 5], [7, 2], [7, 8], [6, 3], [6, 4], [6, 5], [6, 6], [6, 7]];
export const isFace = (f, c) => FACE.some(([a, b]) => a === f && b === c);
// lit(f,c) -> 0..1 ; o.lw = ink width (world units) ; o.detail(ctx,f,c,x,y) for a close window
export function tower(ctx, lit, o = {}) {
  const lw = o.lw ?? 3, wall = o.wall ?? '#5D5680', wallD = o.wallD ?? '#4C4670';
  shape(ctx, rect(-480, -1584, 960, 1584), { fill: wall, line: lw * 1.3, seed: 700, grain: 0.3, breaks: 0.08, shade: [{ pts: rect(380, -1600, 120, 1620), color: wallD, alpha: 1 }] });
  // cornice + floor bands
  shape(ctx, rect(-500, -1600, 1000, 34), { fill: wallD, line: lw, seed: 701, grain: 0.2 });
  shape(ctx, rect(-496, -214, 992, 22), { fill: wallD, line: lw, seed: 702, grain: 0.2 });
  for (let f = 1; f <= 12; f++) for (let c = 1; c <= 9; c++) {
    const [x, y] = winPos(f, c), L = clamp(lit(f, c));
    if (L > 0.02) { shape(ctx, rrect(x - 44, y - 52, 88, 104, 10), { fill: LT.light, line: 0, seed: 710 + f * 9 + c, grain: 0, alpha: 0.2 * L }); }
    shape(ctx, rect(x - 30, y - 38, 60, 76), { fill: L > 0.5 ? LT.light : '#2E2944', line: lw, seed: 720 + f * 9 + c, grain: 0.15, breaks: 0.12, regK: o.regK ?? 1 });
    if (L > 0.5) shape(ctx, rect(x - 18, y - 26, 36, 52), { fill: LT.lightL, line: 0, seed: 730 + f * 9 + c, grain: 0, regK: o.regK ?? 1 });
    if (L <= 0.5 && L > 0.02) shape(ctx, rect(x - 30, y - 38, 60, 76), { fill: LT.light, line: 0, seed: 740 + f * 9 + c, grain: 0, alpha: L * 1.6, regK: o.regK ?? 1 });
    ink(ctx, [[x, y - 38], [x, y + 38]], lw * 0.7, { seed: 750 + f * 9 + c, taper: false, breaks: 0.2 });
    if (o.detail) o.detail(ctx, f, c, x, y, L);
  }
  // ground floor: boarded entrance + two dark shopfronts
  shape(ctx, rect(-70, -170, 140, 170), { fill: '#241F33', line: lw * 1.2, seed: 760, grain: 0.1 });
  if (o.boards !== false) for (let i = 0; i < 4; i++) {
    if (o.gap && i === 2) continue;
    shape(ctx, xform(rect(-86, -16, 172, 30), 0, -140 + i * 38, (i % 2 ? 0.08 : -0.06)), { fill: '#A2713F', line: lw, seed: 761 + i, grain: 0.35 });
  }
  [-300, 300].forEach((sx, i) => { shape(ctx, rect(sx - 110, -160, 220, 120), { fill: '#2E2944', line: lw, seed: 770 + i, grain: 0.15 }); });
}

// ------------------------------------------------------------ a far building (the hospital, seen from the tower)
export function hospital(ctx, x, y, o = {}) {
  const { lw = 3, lit = () => 0.4, child = null } = o;
  shape(ctx, rect(x - 640, y - 520, 1280, 520), { fill: '#7E8FA8', line: lw * 1.2, seed: 800, grain: 0.3, shade: [{ pts: rect(x + 520, y - 540, 140, 560), color: '#6A7B96', alpha: 1 }] });
  shape(ctx, rect(x - 660, y - 540, 1320, 30), { fill: '#6A7B96', line: lw, seed: 801, grain: 0.2 });
  // a cross on the roof parapet (no lettering)
  shape(ctx, [[x - 14, y - 640], [x + 14, y - 640], [x + 14, y - 600], [x + 44, y - 600], [x + 44, y - 572], [x + 14, y - 572], [x + 14, y - 540], [x - 14, y - 540], [x - 14, y - 572], [x - 44, y - 572], [x - 44, y - 600], [x - 14, y - 600]], { fill: '#E9E3EE', line: lw, seed: 802, grain: 0.15 });
  for (let r = 0; r < 4; r++) for (let c = 0; c < 9; c++) {
    const wx = x - 560 + c * 140, wy = y - 470 + r * 112, L = lit(r, c);
    shape(ctx, rect(wx, wy, 84, 74), { fill: L > 0.5 ? '#EBD9A6' : '#3A3D55', line: lw, seed: 810 + r * 9 + c, grain: 0.15 });
    ink(ctx, [[wx + 42, wy], [wx + 42, wy + 74]], lw * 0.7, { seed: 850 + r * 9 + c, taper: false });
    if (child && child.r === r && child.c === c) child.draw(ctx, wx, wy, 84, 74);
  }
}

// ------------------------------------------------------------ falling snow (on twos)
export function snow(ctx, t, x0, y0, x1, y1, o = {}) {
  const { n = 120, seed = 1, size = 4, speed = 90, wind = 30, color = '#F4EEF8', alpha = 0.9 } = o;
  const tt = twos(t), w = x1 - x0, h = y1 - y0;
  ctx.save(); ctx.globalAlpha *= alpha; ctx.fillStyle = color;
  for (let i = 0; i < n; i++) {
    const r1 = hash(i, seed, 1), r2 = hash(i, seed, 2), r3 = hash(i, seed, 3);
    const sp = speed * (0.6 + r3 * 0.8), sz = size * (0.5 + r3);
    const y = ((r2 * h + tt * sp) % h + h) % h;
    const x = ((r1 * w + tt * wind * (0.5 + r3) + Math.sin(tt * 1.3 + i) * 12) % w + w) % w;
    ctx.beginPath(); ctx.arc(x0 + x, y0 + y, sz, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

// ------------------------------------------------------------ a little tin rocket for the hospital sill
export function toyRocket(ctx, x, y, k = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  shape(ctx, [[-22, 0], [-34, 10], [-30, -30], [-14, -40]], { fill: COL.oCoat, line: 3, seed: 880, grain: 0.2 });
  shape(ctx, [[22, 0], [34, 10], [30, -30], [14, -40]], { fill: COL.oCoat, line: 3, seed: 881, grain: 0.2 });
  shape(ctx, spline([[-18, 0], [-20, -60], [0, -118], [20, -60], [18, 0]], false, 6), { fill: COL.scarf, line: 3.4, seed: 882, grain: 0.3, shade: [{ pts: rect(4, -120, 30, 130), color: COL.scarfD, alpha: 0.6 }] });
  shape(ctx, ellipse(0, -62, 9, 9, 14), { fill: PAL.blueL, line: 2.6, seed: 883, grain: 0 });
  ctx.restore();
}
// a mid-century radiator under the hospital window
export function radiator(ctx, x, y, w, h) {
  const n = Math.floor(w / 30);
  for (let i = 0; i < n; i++) shape(ctx, rrect(x + i * 30, y, 24, h, 10), { fill: '#C9C4CF', line: 2.8, seed: 890 + i, grain: 0.2 });
  shape(ctx, rect(x - 6, y + h * 0.15, w + 6, 10), { fill: '#A8A2B0', line: 2.6, seed: 889, grain: 0 });
}
