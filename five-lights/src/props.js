// Props, drawn in the same kit: mats, console, window, bed, couch, door, chair, monitor, clock, ball, tasbih.
import { K, ctx, push, pop, shape, fillP, strokeP, line, limb, rr, circ, ell, poly, lerp, clamp, seg, ss, eo, back, TAU, D2R, lw, sunIcon, crescent, minaret, smallStar, starPath, pauseIcon, playIcon, dropPath, hash, W, H } from './kit.js';
import { at, BT } from './timeline.js';

// a prayer mat lying on the floor, seen from a low angle: x0..x1 along the floor, y centre, d depth (px)
// u: unroll 0..1 (rolls out from x0 toward x1), big: has the full arch
export function mat(x0, x1, y, d, u = 1, opt = {}) {
  const len = (x1 - x0) * clamp(u);
  if (len < 4) { if (u <= 0 && !opt.hideRolled) rolled(x0, y, d); return; }
  const xa = x0, xb = x0 + len, sk = d * 0.35;   // slight perspective skew
  const p = poly([[xa + sk, y - d / 2], [xb + sk, y - d / 2], [xb - sk, y + d / 2], [xa - sk, y + d / 2]]);
  shape(p, K.teal, 7);
  ctx.save(); ctx.clip(p);
  // inner border
  const b = d * 0.16;
  const q = poly([[xa + sk + b * 1.6, y - d / 2 + b], [xb + sk - b * 1.6, y - d / 2 + b], [xb - sk - b * 1.6, y + d / 2 - b], [xa - sk + b * 1.6, y + d / 2 - b]]);
  strokeP(q, K.gold, Math.max(3, d * 0.06));
  // the arch (mihrab), pointing toward x1 (the direction of prayer)
  const fullL = x1 - x0, ax = x0 + fullL * 0.62;
  if (xb > ax - fullL * 0.25) {
    const a = new Path2D(), r = d * 0.3;
    a.moveTo(ax - fullL * 0.3, y - r); a.lineTo(ax, y - r); a.quadraticCurveTo(ax + fullL * 0.22, y - r, ax + fullL * 0.26, y); a.quadraticCurveTo(ax + fullL * 0.22, y + r, ax, y + r); a.lineTo(ax - fullL * 0.3, y + r);
    fillP(a, K.tealD); strokeP(a, K.gold, Math.max(3, d * 0.05));
    fillP(ell(ax + fullL * 0.13, y, d * 0.06 * 1.6, d * 0.06), K.gold);
  }
  ctx.restore();
  // fringe at the far end
  if (u >= 1) for (let i = 0; i < 6; i++) { const yy = y - d / 2 + d * (i + 0.5) / 6, xx = x1 + sk * (1 - 2 * (i + 0.5) / 6); line(xx + 2, yy, xx + d * 0.12, yy, K.cream, Math.max(3, d * 0.04)); }
  if (u < 1) rolled(xb, y, d);
}
function rolled(x, y, d) { shape(ell(x, y, d * 0.22, d * 0.55), K.teal, 7); strokeP(ell(x, y, d * 0.1, d * 0.28), K.gold, 4); }

// handheld console: centre x,y, scale s, screen drawn by fn(w,h) in screen coords
export function consoleBody(x, y, s, screenFn, opt = {}) {
  push(x, y, s);
  shape(rr(-170, -110, 340, 220, 60), opt.col ?? K.console, 9, 12);
  shape(rr(-100, -80, 200, 140, 18), K.screen, 7);
  ctx.save(); ctx.clip(rr(-100, -80, 200, 140, 18)); if (screenFn) screenFn(200, 140); ctx.restore();
  // d-pad and buttons (colours only)
  const dp = new Path2D(); dp.rect(-148, -10, 36, 12); dp.rect(-136, -22, 12, 36); fillP(dp, K.ink);
  shape(circ(132, -14, 11), K.red, 5); shape(circ(150, 8, 11), K.yellow, 5);
  pop();
}
// a note-highway frame for the game screen, in a w×h box centred at 0,0. t = time, fast: denser notes
export function noteHighway(w, h, t, opt = {}) {
  const lanes = 3, hitY = h * 0.32, cols = [K.pink, K.yellow, K.sky];
  ctx.fillStyle = '#26234A'; ctx.fillRect(-w / 2, -h / 2, w, h);
  for (let i = 0; i < lanes; i++) { const x = -w / 2 + w * (i + 0.5) / lanes; ctx.fillStyle = '#2F2B5A'; ctx.fillRect(x - w / lanes * 0.42, -h / 2, w / lanes * 0.84, h); }
  line(-w / 2, hitY, w / 2, hitY, K.white, Math.max(2, w * 0.012));
  const step = opt.fast ? BT / 2 : BT, speed = h * 1.4;
  const n0 = Math.floor((t - 1) / step), n1 = Math.ceil((t + 1) / step);
  for (let n = n0; n <= n1; n++) {
    const tn = n * step, lane = Math.floor(hash(n * 3.1) * lanes), x = -w / 2 + w * (lane + 0.5) / lanes;
    const y = hitY - (tn - t) * speed;
    if (y < -h / 2 - 20 || y > hitY + 4) continue;
    shape(rr(x - w * 0.11, y - h * 0.04, w * 0.22, h * 0.08, h * 0.03), cols[lane], Math.max(2, w * 0.012));
  }
  // hit flash on the nearest past note
  const last = Math.floor(t / step) * step, dt = t - last;
  if (dt < 0.15) { const lane = Math.floor(hash(Math.round(last / step) * 3.1) * lanes), x = -w / 2 + w * (lane + 0.5) / lanes; ctx.save(); ctx.globalAlpha = 1 - dt / 0.15; push(x, hitY, 1 + dt * 4); fillP(starPath(5, w * 0.09, w * 0.04), K.white); pop(); ctx.restore(); }
}

// a window: x,y top-left, w,h; sky by time of day; frame cream
export function windowFrame(x, y, w, h, tod, t = 0, opt = {}) {
  shape(rr(x - 16, y - 16, w + 32, h + 32, 14), opt.frame ?? K.cream, 8, 10);
  ctx.save(); ctx.clip(rr(x, y, w, h, 6));
  sky(x, y, w, h, tod, t, opt);
  ctx.restore();
  strokeP(rr(x, y, w, h, 6), K.ink, 6);
  line(x + w / 2, y, x + w / 2, y + h, opt.frame ?? K.cream, 14); line(x + w / 2, y, x + w / 2, y + h, K.ink, 4);
  line(x, y + h * 0.5, x + w, y + h * 0.5, opt.frame ?? K.cream, 14); line(x, y + h * 0.5, x + w, y + h * 0.5, K.ink, 4);
}
export const SKY = {
  dawn: ['#B7A6F0', '#FFB38A', '#FFD9C2'], noon: ['#7FD3FF', '#A8E3FF', '#D4F2FF'], aft: ['#8FC8F5', '#FFD08A', '#FFE7B8'],
  set: ['#6A3F9E', '#FF7A59', '#FFB36B'], night: ['#121233', '#1E1E4A', '#2A2A5E'], dawn2: ['#C4B5F5', '#FFC2A0', '#FFE2D0'],
};
export function sky(x, y, w, h, tod, t = 0, opt = {}) {
  const c = SKY[tod] || SKY.noon;
  ctx.fillStyle = c[0]; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = c[1]; ctx.fillRect(x, y + h * 0.55, w, h * 0.45);
  ctx.fillStyle = c[2]; ctx.fillRect(x, y + h * 0.8, w, h * 0.2);
  const cx = x + w * (opt.sx ?? 0.68);
  if (opt.noSun) { /* sky bands only */ } else {
  if (tod === 'dawn' || tod === 'dawn2') { crescent(x + w * 0.3, y + h * 0.28, Math.min(w, h) * 0.09, K.white); sunIcon(cx, y + h * 0.86, Math.min(w, h) * 0.08, t * 0.2, K.yellow); }
  else if (tod === 'noon') sunIcon(cx, y + h * 0.22, Math.min(w, h) * 0.1, t * 0.3, K.yellow);
  else if (tod === 'aft') sunIcon(cx, y + h * 0.52, Math.min(w, h) * 0.09, t * 0.3, K.yellow);
  else if (tod === 'set') { push(cx, y + h * 0.82); shape(circ(0, 0, Math.min(w, h) * 0.12), '#FFD23F', 6); pop(); }
  else if (tod === 'night') { for (let i = 0; i < 14; i++) smallStar(x + w * hash(i * 7.7), y + h * hash(i * 3.3) * 0.7, 4 + hash(i) * 5, '#FFF6C9'); crescent(x + w * 0.72, y + h * 0.25, Math.min(w, h) * 0.1, K.gold); }
  }
  // rooftops + a minaret on the horizon
  if (!opt.noCity) {
    const base = y + h, cs = opt.citySilh ?? (tod === 'night' ? '#0B0B22' : tod === 'set' ? '#3A1E4A' : '#00000040');
    ctx.fillStyle = cs;
    for (let i = 0; i < 8; i++) { const bx = x + w * i / 8, bh = h * (0.08 + hash(i * 5.1) * 0.12); ctx.fillRect(bx, base - bh, w / 8 + 1, bh); }
    minaret(x + w * (opt.mx ?? 0.22), base, Math.min(w, h) / 1300 * (opt.ms ?? 1), cs, opt.rings ?? -1, opt.ringCol ?? '#FFFFFF');
  }
}

export function door(x, y, w, h, open = 0, opt = {}) {   // open 0..1 (swings toward the viewer: panel narrows)
  shape(rr(x - 18, y - 18, w + 36, h + 18, 8), opt.frame ?? K.woodD, 8);
  fillP(rr(x, y, w, h, 4), opt.light ?? K.cream);
  if (opt.inside) opt.inside();
  const pw = w * (1 - open * 0.86);
  const p = rr(x, y, pw, h, 4);
  shape(p, opt.col ?? K.wood, 8);
  if (open < 0.5) { strokeP(rr(x + pw * 0.14, y + h * 0.08, pw * 0.72, h * 0.36, 8), K.woodD, 6); strokeP(rr(x + pw * 0.14, y + h * 0.52, pw * 0.72, h * 0.38, 8), K.woodD, 6); shape(circ(x + pw * 0.86, y + h * 0.55, 12), K.gold, 6); }
}
export function bed(x, y, w, opt = {}) {   // a kid's bed, frontal: x left, y floor
  shape(rr(x, y - 220, 40, 220, 12), K.wood, 8); shape(rr(x + w - 40, y - 170, 40, 170, 12), K.wood, 8);
  shape(rr(x + 20, y - 130, w - 40, 70, 16), K.white, 8);
}
export function couch(x, y, w, col = '#FF8C42') {
  shape(rr(x, y - 200, w, 120, 40), col, 8);
  shape(rr(x - 30, y - 120, w + 60, 100, 30), col, 8);
  shape(rr(x - 50, y - 160, 70, 140, 30), col, 8); shape(rr(x + w - 20, y - 160, 70, 140, 30), col, 8);
  line(x + w / 2, y - 112, x + w / 2, y - 40, K.ink, 6);
  shape(rr(x, y - 22, 26, 26, 6), K.woodD, 6); shape(rr(x + w - 26, y - 22, 26, 26, 6), K.woodD, 6);
}
export function chair(x, y, s = 1, tip = 0) {   // side view, facing right; seat at y - 92*s
  push(x, y, s, tip * D2R);
  shape(rr(-50, -100, 100, 18, 8), K.wood, 7);
  shape(rr(-56, -230, 18, 140, 8), K.wood, 7);
  shape(rr(-50, -84, 14, 84, 6), K.woodD, 6); shape(rr(36, -84, 14, 84, 6), K.woodD, 6);
  pop();
}
export function clockFace(x, y, r, minAng, hourAng, opt = {}) {
  push(x, y);
  shape(circ(0, 0, r), opt.face ?? K.white, 12, 14);
  for (let i = 0; i < 12; i++) { const a = i * TAU / 12; line(Math.cos(a) * r * 0.78, Math.sin(a) * r * 0.78, Math.cos(a) * r * (i % 3 ? 0.86 : 0.9), Math.sin(a) * r * (i % 3 ? 0.86 : 0.9), K.ink, i % 3 ? 7 : 12); }
  const hand = (ang, len, wpx, col) => { push(0, 0, 1, ang); shape(rr(-wpx / 2, -len, wpx, len + wpx * 0.6, wpx / 2), col, 6); pop(); };
  hand(hourAng, r * 0.5, r * 0.09, K.ink); hand(minAng, r * 0.75, r * 0.06, K.red);
  shape(circ(0, 0, r * 0.07), K.gold, 5);
  pop();
}
export function ball(x, y, r, rot = 0, sx = 1, sy = 1) {
  push(x, y); ctx.scale(sx, sy); push(0, 0, 1, rot);
  shape(circ(0, 0, r), K.white, 8);
  const pent = (cx, cy, rr_) => { const p = new Path2D(); for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * TAU / 5; const px = cx + Math.cos(a) * rr_, py = cy + Math.sin(a) * rr_; i ? p.lineTo(px, py) : p.moveTo(px, py); } p.closePath(); fillP(p, K.ink); };
  pent(0, 0, r * 0.3);
  ctx.save(); ctx.clip(circ(0, 0, r));
  for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * TAU / 5 + Math.PI / 5; pent(Math.cos(a) * r * 0.85, Math.sin(a) * r * 0.85, r * 0.28); }
  ctx.restore();
  strokeP(circ(0, 0, r), K.ink, 8);
  pop(); pop();
}
export function monitorScreen(x, y, w, h, t, beats, flatAt = 1e9, opt = {}) {
  // beats: lub times (s). The trace scrolls right→left; the pen is at 80% width.
  push(x, y);
  shape(rr(-w / 2 - 30, -h / 2 - 30, w + 60, h + 60, 30), opt.body ?? K.gray, 10, 14);
  shape(rr(-w / 2, -h / 2, w, h, 14), K.monitor, 7);
  ctx.save(); ctx.clip(rr(-w / 2, -h / 2, w, h, 14));
  ctx.strokeStyle = '#1D5A45'; ctx.lineWidth = lw(2);
  for (let gx = -w / 2; gx < w / 2; gx += w / 12) { ctx.beginPath(); ctx.moveTo(gx, -h / 2); ctx.lineTo(gx, h / 2); ctx.stroke(); }
  for (let gy = -h / 2; gy < h / 2; gy += h / 6) { ctx.beginPath(); ctx.moveTo(-w / 2, gy); ctx.lineTo(w / 2, gy); ctx.stroke(); }
  const pen = w * 0.3, span = 2.2, pxps = w / span;
  const tr = new Path2D(); let first = true;
  for (let px = -w / 2; px <= pen; px += 3) {
    const tt = t - (pen - px) / pxps;
    let v = 0;
    for (const b of beats) { const d = tt - b.t; if (d > -0.05 && d < 0.3 && b.t < flatAt) v += b.g * (d < 0.03 ? -d * 10 : d < 0.07 ? (d - 0.03) * 40 - 0.3 : d < 0.11 ? 1.3 - (d - 0.07) * 45 : d < 0.2 ? -0.5 + (d - 0.11) * 5.5 : 0); }
    const yy = -v * h * 0.32;
    first ? tr.moveTo(px, yy) : tr.lineTo(px, yy); first = false;
  }
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.strokeStyle = '#0B2A20'; ctx.lineWidth = lw(14); ctx.stroke(tr);
  ctx.strokeStyle = t >= flatAt ? '#FF6B6B' : K.mline; ctx.lineWidth = lw(7); ctx.stroke(tr);
  fillP(circ(pen, 0, 9), t >= flatAt ? '#FF6B6B' : '#E5FFE9');
  ctx.restore();
  pop();
}
export function tasbihLoop(cx, cy, rx, ry, n, opt = {}) {
  // a loop of beads; opt.gap: angle where the string is broken; opt.r bead radius
  const r = opt.r ?? 16;
  const p = new Path2D(); p.ellipse(cx, cy, rx, ry, 0, 0, TAU); strokeP(p, K.goldD, 4);
  for (let i = 0; i < n; i++) { const a = i * TAU / n + (opt.rot ?? 0); shape(circ(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, r), K.bead, 5); fillP(circ(cx + Math.cos(a) * rx - r * 0.3, cy + Math.sin(a) * ry - r * 0.3, r * 0.25), '#FFFFFF99'); }
  // tassel
  shape(rr(cx - 10, cy + ry + 4, 20, 26, 8), K.gold, 5); line(cx, cy + ry + 30, cx, cy + ry + 70, K.gold, 10);
}
export function bead(x, y, r = 16) { shape(circ(x, y, r), K.bead, Math.max(4, r * 0.3)); fillP(circ(x - r * 0.3, y - r * 0.3, r * 0.27), '#FFFFFFAA'); }
export function hospitalBed(x, y, w, opt = {}) {   // side view, head at the left, raised back
  shape(rr(x, y - 40, 20, 40, 6), K.grayD, 6); shape(rr(x + w - 20, y - 40, 20, 40, 6), K.grayD, 6);
  shape(rr(x - 10, y - 130, w + 20, 96, 18), '#E9EEF7', 8);
  shape(rr(x - 30, y - 300, 30, 270, 12), K.gray, 8); shape(rr(x + w, y - 220, 26, 190, 12), K.gray, 8);
}
