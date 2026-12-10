// Drawing kit: flat fills, one near-black ink outline, hard offset shadows, candy sets.
// Everything draws on one global 2D context; outline widths are given in screen pixels
// and corrected for the current scale so close-ups keep the same ink weight.
export const W = 1920, H = 1080;
export const K = {
  ink: '#1B1B1B', white: '#FFFFFF', cream: '#FFF6E5', paper: '#FFF1D6',
  yellow: '#FFD23F', orange: '#FF8C42', red: '#FF5A5F', pink: '#FF8FB1', green: '#5BD68A',
  lime: '#C6F16D', sky: '#8ED1FC', blue: '#4D7CFE', purple: '#6B4FBB', purpleD: '#46318F',
  teal: '#2BB3A3', tealD: '#1E8C80', navy: '#26264A', navyD: '#1A1A36', gold: '#FFC83D', goldD: '#E0A21F',
  mom: '#2FA36B', momBelly: '#8FE0B4', hijab: '#FFF1D6',
  boy: '#3FA9F5', boyBelly: '#BFE6FF', kufi: '#FFFFFF', phones: '#FF5A5F',
  wood: '#C98A52', woodD: '#8E5530', gray: '#C3CAD9', grayD: '#8D96AB', tear: '#9FE3FF', blush: '#FF8FB1',
  screen: '#1F1D3A', console: '#7A5BD6', consoleD: '#5A3FB0', monitor: '#123B2E', mline: '#7CFF9E',
  water: '#7FD8FF', waterD: '#3DB5F0', bead: '#FF7AA8', beadD: '#E0507F',
};
// each set: background, pattern colour, floor, floor ink line, pattern kind
export const SETS = {
  hook:    { bg: '#1C1B3A', pat: '#25244D', floor: '#13122B', kind: 'dots' },
  fajr:    { bg: '#FF9BBF', pat: '#FFAFCD', floor: '#E9799F', kind: 'stripes' },
  dhuhr:   { bg: '#FFD23F', pat: '#FFE27A', floor: '#E9B421', kind: 'rays' },
  asr:     { bg: '#FFB066', pat: '#FFA052', floor: '#DC803B', kind: 'stripes' },
  maghrib: { bg: '#F2545B', pat: '#FF6A70', floor: '#B7363F', kind: 'stripes' },
  isha:    { bg: '#26264A', pat: '#32326A', floor: '#1A1A36', kind: 'dots' },
  coda:    { bg: '#FFB3CC', pat: '#FFC4D8', floor: '#EE8CAF', kind: 'stripes' },
  // insert backgrounds (one hue + one lighter step)
  pinkI:   { bg: '#FF8FB1', pat: '#FFA3C0', kind: 'dots' },
  yellowI: { bg: '#FFC21F', pat: '#FFD452', kind: 'dots' },
  orangeI: { bg: '#FF9A4D', pat: '#FFAE6B', kind: 'dots' },
  redI:    { bg: '#E8434B', pat: '#F25C63', kind: 'dots' },
  navyI:   { bg: '#1E1D40', pat: '#29285A', kind: 'dots' },
  tealI:   { bg: '#3FB8AF', pat: '#55C7BF', kind: 'dots' },
  purpleI: { bg: '#6B4FBB', pat: '#7A60C6', kind: 'dots' },
  ink:     { bg: '#141414', pat: '#1D1D1D', kind: 'none' },
  cream:   { bg: '#FFF1D6', pat: '#FFE9C2', kind: 'dots' },
};

export let ctx = null;
export function setCtx(c) { ctx = c; }
let SC = [1];   // scale stack: outline widths divide by the current scale
export const curS = () => SC[SC.length - 1];
export function push(x = 0, y = 0, s = 1, r = 0, sy = null) {
  ctx.save(); ctx.translate(x, y); if (r) ctx.rotate(r);
  ctx.scale(s, sy ?? s); SC.push(curS() * Math.sqrt(Math.abs(s * (sy ?? s))));
}
export function pop() { ctx.restore(); SC.pop(); }
export function resetStack() { SC = [1]; }
export const lw = px => px / curS();

// ——— easing / timing ———
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const seg = (t, a, b) => clamp((t - a) / (b - a));
export const ss = t => { t = clamp(t); return t * t * (3 - 2 * t); };
export const eo = t => 1 - Math.pow(1 - clamp(t), 3);
export const ei = t => Math.pow(clamp(t), 3);
export const eio = t => { t = clamp(t); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
export const back = (t, s = 1.8) => { t = clamp(t) - 1; return 1 + t * t * ((s + 1) * t + s); };
export const hash = n => { n = Math.sin(n * 127.1 + 311.7) * 43758.5453; return n - Math.floor(n); };
export const TAU = Math.PI * 2, D2R = Math.PI / 180;
// damped wobble after a hit (style: ~30 rad/s, ~0.35 s)
export const wob = (dt, amt = 0.08) => dt < 0 || dt > 0.45 ? 0 : amt * Math.exp(-dt * 9) * Math.cos(dt * 30);
// pop-in scale (back-ease) for something appearing at t0
export const popS = (t, t0, d = 0.22) => t < t0 ? 0 : back(seg(t, t0, t0 + d), 2.2);

// ——— paths ———
export function rr(x, y, w, h, r) { const p = new Path2D(); p.roundRect(x, y, w, h, r); return p; }
export function circ(x, y, r) { const p = new Path2D(); p.arc(x, y, r, 0, TAU); return p; }
export function ell(x, y, rx, ry, rot = 0) { const p = new Path2D(); p.ellipse(x, y, Math.abs(rx), Math.abs(ry), rot, 0, TAU); return p; }
export function poly(pts, close = true) { const p = new Path2D(); pts.forEach(([x, y], i) => i ? p.lineTo(x, y) : p.moveTo(x, y)); if (close) p.closePath(); return p; }
export const BEAN = 'M -80 -20 C -88 -112 -52 -172 0 -172 C 52 -172 88 -112 80 -20 C 72 -2 -72 -2 -80 -20 Z';
export const beanP = new Path2D(BEAN);
export function starPath(n = 5, r1 = 100, r2 = 46, rot = -Math.PI / 2) {
  const p = new Path2D();
  for (let i = 0; i < n * 2; i++) { const r = i % 2 ? r2 : r1, a = rot + i * Math.PI / n; const x = Math.cos(a) * r, y = Math.sin(a) * r; i ? p.lineTo(x, y) : p.moveTo(x, y); }
  p.closePath(); return p;
}
export function dropPath(r = 30) {   // tear / water drop, tip up, centre of the round part at 0,0
  const p = new Path2D(); p.moveTo(0, -r * 2.1); p.bezierCurveTo(r * 0.5, -r * 1.2, r, -r * 0.6, r, 0);
  p.arc(0, 0, r, 0, Math.PI); p.bezierCurveTo(-r, -r * 0.6, -r * 0.5, -r * 1.2, 0, -r * 2.1); p.closePath(); return p;
}
export function crescentPath(r = 60) { const p = new Path2D(); p.arc(0, 0, r, -Math.PI * 0.62, Math.PI * 0.62, true); p.arc(r * 0.42, -r * 0.12, r * 0.86, Math.PI * 0.55, -Math.PI * 0.6, false); p.closePath(); return p; }

// ——— painting ———
// fill + ink outline (px on screen) + optional hard offset shadow (px on screen)
export function shape(p, fill, olPx = 8, shPx = 0, alpha = 1) {
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  if (alpha < 1) { ctx.save(); ctx.globalAlpha *= alpha; }
  if (shPx) {
    const d = lw(shPx); ctx.save(); ctx.translate(d, d); ctx.fillStyle = K.ink; ctx.fill(p);
    if (olPx) { ctx.lineWidth = lw(olPx); ctx.strokeStyle = K.ink; ctx.stroke(p); } ctx.restore();
  }
  if (fill) { ctx.fillStyle = fill; ctx.fill(p); }
  if (olPx) { ctx.lineWidth = lw(olPx); ctx.strokeStyle = K.ink; ctx.stroke(p); }
  if (alpha < 1) ctx.restore();
}
export function fillP(p, col, alpha = 1) { if (alpha < 1) { ctx.save(); ctx.globalAlpha *= alpha; } ctx.fillStyle = col; ctx.fill(p); if (alpha < 1) ctx.restore(); }
export function strokeP(p, col, px, cap = 'round') { ctx.lineJoin = 'round'; ctx.lineCap = cap; ctx.lineWidth = lw(px); ctx.strokeStyle = col; ctx.stroke(p); }
export function line(x1, y1, x2, y2, col, px) { const p = new Path2D(); p.moveTo(x1, y1); p.lineTo(x2, y2); strokeP(p, col, px); }
// a thick limb: ink stroke then colour stroke on top (an outlined noodle)
export function limb(pts, col, wPx, olPx = 7) {
  const p = new Path2D(); p.moveTo(pts[0][0], pts[0][1]);
  if (pts.length === 3) p.quadraticCurveTo(pts[1][0], pts[1][1], pts[2][0], pts[2][1]);
  else for (let i = 1; i < pts.length; i++) p.lineTo(pts[i][0], pts[i][1]);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.lineWidth = lw(wPx + olPx * 2); ctx.strokeStyle = K.ink; ctx.stroke(p);
  ctx.lineWidth = lw(wPx); ctx.strokeStyle = col; ctx.stroke(p);
}

// ——— sets ———
export function bg(col) { ctx.fillStyle = col; ctx.fillRect(-4000, -4000, 9920, 9080); }
export function stripes(col, w = 56, ang = -20, off = 0) {
  ctx.save(); ctx.translate(W / 2, H / 2); ctx.rotate(ang * D2R); ctx.fillStyle = col;
  const o = ((off % (w * 2)) + w * 2) % (w * 2);
  for (let x = -2400 + o; x < 2400; x += w * 2) ctx.fillRect(x, -2400, w, 4800);
  ctx.restore();
}
export function dots(col, step = 90, r = 14, off = 0) {
  ctx.fillStyle = col;
  for (let j = -2, row = 0; j * step < H + step * 2; j++, row++)
    for (let i = -2; i * step < W + step * 2; i++) {
      const x = i * step + (row % 2 ? step / 2 : 0) + (off % step), y = j * step * 0.87;
      ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    }
}
export function rays(col, n = 16, rot = 0, cx = W / 2, cy = H / 2) {
  ctx.fillStyle = col;
  for (let i = 0; i < n; i++) {
    const a0 = rot + i * TAU / n, a1 = a0 + TAU / n / 2;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a0) * 3000, cy + Math.sin(a0) * 3000); ctx.lineTo(cx + Math.cos(a1) * 3000, cy + Math.sin(a1) * 3000); ctx.fill();
  }
}
export function setBG(set, t = 0, opt = {}) {
  const S = typeof set === 'string' ? SETS[set] : set;
  bg(S.bg);
  const k = opt.kind ?? S.kind;
  if (k === 'stripes') stripes(S.pat, opt.w ?? 56, opt.ang ?? -20, t * (opt.speed ?? 30));
  else if (k === 'dots') dots(S.pat, opt.step ?? 96, opt.r ?? 16, t * (opt.speed ?? 12));
  else if (k === 'rays') rays(S.pat, 18, t * 0.12, opt.cx ?? W / 2, opt.cy ?? H / 2);
}
export function floor(y, col, ink = true) {
  ctx.fillStyle = col; ctx.fillRect(-4000, y, 9920, 4000);
  if (ink) { ctx.fillStyle = K.ink; ctx.fillRect(-4000, y - lw(4), 9920, lw(8)); }
}

// ——— pictograms ———
export function sunIcon(x, y, r, rot = 0, col = K.yellow) {
  push(x, y);
  for (let i = 0; i < 8; i++) { push(0, 0, 1, rot + i * TAU / 8); shape(rr(r * 1.25, -r * 0.13, r * 0.42, r * 0.26, r * 0.13), col, 6); pop(); }
  shape(circ(0, 0, r), col, 7);
  pop();
}
export function crescent(x, y, r, col = K.gold, rot = -0.35) { push(x, y, 1, rot); shape(crescentPath(r), col, 7); pop(); }
export function smallStar(x, y, r, col = K.white, ol = 0) { push(x, y); shape(starPath(5, r, r * 0.45), col, ol); pop(); }
export function minaret(x, y, s = 1, col = K.ink, ring = -1, ringCol = K.white) {
  // a slim tower silhouette, base at x,y; ring >= 0 draws sound rings (0..1 phase)
  push(x, y, s);
  const p = new Path2D();
  p.moveTo(-26, 0); p.lineTo(-22, -300); p.lineTo(-36, -310); p.lineTo(-36, -326); p.lineTo(36, -326); p.lineTo(36, -310); p.lineTo(22, -300);
  p.lineTo(26, 0); p.closePath();
  fillP(p, col);
  const t2 = new Path2D(); t2.moveTo(-18, -326); t2.lineTo(-16, -390); t2.quadraticCurveTo(0, -440, 16, -390); t2.lineTo(18, -326); t2.closePath(); fillP(t2, col);
  push(0, -470, 1, -0.3); fillP(crescentPath(18), col); pop();
  ctx.fillStyle = col; ctx.fillRect(-2, -455, 4, 18);
  if (ring >= 0) {
    for (let k = 0; k < 3; k++) {
      const ph = (ring + k / 3) % 1, rr_ = 40 + ph * 220;
      ctx.save(); ctx.globalAlpha = (1 - ph) * 0.9;
      const a = new Path2D(); a.arc(0, -360, rr_, -0.55, 0.55); strokeP(a, ringCol, 10);
      const b = new Path2D(); b.arc(0, -360, rr_, Math.PI - 0.55, Math.PI + 0.55); strokeP(b, ringCol, 10);
      ctx.restore();
    }
  }
  pop();
}
export function pauseIcon(x, y, h, col = K.white, ol = 10, gap = null) {
  const w = h * 0.3, g = gap ?? h * 0.22;
  shape(rr(x - g / 2 - w, y - h / 2, w, h, w * 0.35), col, ol);
  shape(rr(x + g / 2, y - h / 2, w, h, w * 0.35), col, ol);
}
export function playIcon(x, y, h, col = K.white, ol = 10) {
  const p = new Path2D(); p.moveTo(x - h * 0.38, y - h / 2); p.lineTo(x + h * 0.5, y); p.lineTo(x - h * 0.38, y + h / 2); p.closePath(); shape(p, col, ol);
}
// judgement pictograms (the style's judgement words, without words)
export function judgeIcon(kind, x, y, r, t, t0, opt = {}) {
  if (t < t0) return;
  const s = back(seg(t, t0, t0 + 0.22), 2.6), rot = (opt.rot ?? -8) * D2R;
  const life = opt.dur ?? 99, out = t > t0 + life ? 1 - ei(seg(t, t0 + life, t0 + life + 0.2)) : 1;
  if (out <= 0) return;
  // burst behind
  const bt = seg(t, t0, t0 + 0.32);
  if (bt < 1 && !opt.noBurst) {
    push(x, y);
    ctx.save(); ctx.globalAlpha = 1 - bt; strokeP(circ(0, 0, r * (0.9 + bt * 1.4)), K.white, 14); ctx.restore();
    for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + 0.2, r1 = r * (1.1 + bt * 0.9), r2 = r1 + r * 0.35 * (1 - bt); line(Math.cos(a) * r1, Math.sin(a) * r1, Math.cos(a) * r2, Math.sin(a) * r2, K.ink, 10); }
    pop();
  }
  push(x, y, s * out, rot);
  if (kind === 'star') shape(starPath(5, r, r * 0.48), opt.col ?? K.yellow, 12, 12);
  else if (kind === 'half') {
    const sp = starPath(5, r, r * 0.48);
    shape(sp, K.cream, 12, 12);
    ctx.save(); ctx.clip(sp); ctx.fillStyle = opt.col ?? K.yellow; ctx.fillRect(-r * 1.2, -r * 1.2, r * 1.2, r * 2.4); ctx.restore();
    strokeP(sp, K.ink, 12); line(0, -r, 0, r * 0.8, K.ink, 8);
  } else if (kind === 'ring') {
    const p = new Path2D(); p.arc(0, 0, r * 0.8, 0, TAU); p.arc(0, 0, r * 0.45, 0, TAU, true);
    shape(p, opt.col ?? K.gray, 12, 12);
  } else if (kind === 'cross') {
    const p = new Path2D(); const a = r * 0.28, b = r * 0.95;
    p.moveTo(-b, -b + a); p.lineTo(-b + a, -b); p.lineTo(0, -a); p.lineTo(b - a, -b); p.lineTo(b, -b + a); p.lineTo(a, 0);
    p.lineTo(b, b - a); p.lineTo(b - a, b); p.lineTo(0, a); p.lineTo(-b + a, b); p.lineTo(-b, b - a); p.lineTo(-a, 0); p.closePath();
    shape(p, opt.col ?? K.red, 12, 12);
  }
  pop();
}

// ——— the HUD: five lamps, top-left sticker ———
// states: 0 off, 1 lit, 0.5 half, -1 missed (dim + slash), -2 cracked, 2 flicker
export function hud(states, t, opt = {}) {
  const x = opt.x ?? 56, y = opt.y ?? 44, s = opt.s ?? 1;
  push(x, y, s);
  shape(rr(0, 0, 400, 96, 48), K.cream, 8, 10);
  for (let i = 0; i < 5; i++) {
    const cx = 56 + i * 72, cy = 48, st = states[i] ?? 0, pp = opt.pops?.[i];
    const ps = pp != null && t >= pp ? 1 + 0.35 * Math.exp(-(t - pp) * 12) * Math.cos((t - pp) * 26) : 1;
    push(cx, cy, ps);
    if (st === 1) { shape(circ(0, 0, 25), K.gold, 7); fillP(circ(-8, -8, 7), K.white); }
    else if (st === 0.5) {
      shape(circ(0, 0, 25), K.gray, 7);
      ctx.save(); ctx.clip(circ(0, 0, 25)); ctx.fillStyle = K.gold; ctx.fillRect(-26, -26, 26, 52); ctx.restore();
      strokeP(circ(0, 0, 25), K.ink, 7);
    }
    else if (st === -1) { shape(circ(0, 0, 25), '#9AA1B2', 7); line(-14, 14, 14, -14, K.ink, 7); }
    else if (st === -2) {
      shape(circ(0, 0, 25), '#7E8597', 7);
      const c = new Path2D(); c.moveTo(-4, -25); c.lineTo(4, -8); c.lineTo(-6, 2); c.lineTo(6, 12); c.lineTo(0, 25); strokeP(c, K.ink, 6);
      const c2 = new Path2D(); c2.moveTo(4, -8); c2.lineTo(18, -14); strokeP(c2, K.ink, 5);
    }
    else if (st === 2) { const on = Math.sin(t * 50) > 0.2; shape(circ(0, 0, 25), on ? K.gold : K.gray, 7); }
    else { shape(circ(0, 0, 25), K.gray, 7); }
    pop();
  }
  pop();
}

// ——— the white flash on round cuts ———
export function flash(a) { if (a <= 0) return; ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = a; ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, W, H); ctx.restore(); }
