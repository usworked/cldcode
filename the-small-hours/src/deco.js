// Drawing kit for the painted world: lacquer, engraved gold, airbrush inside hard edges.
import { clamp, lerp, TAU, hash, add, mul, sub } from './util.js';

export const K = {
  lac: '#0E0B0A', lac1: '#17120F', lac2: '#221A15', ink: '#070505',
  plum: '#2A1424', plum1: '#3B1B33', plum0: '#1C0E1A',
  g0: '#5E3F14', g1: '#B9862F', g2: '#E9C46A', g3: '#FFF1C0',
  iv: '#F3E9D2', iv1: '#CDB999', iv2: '#7B6750',
  jd: '#1FA88A', jd1: '#6FE0C0', jd2: '#0B4F47', jd3: '#062C2A',
  f1: '#FFB23E', f2: '#FF7A1A',
};
const hx = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
export const rgba = (h, a) => { const c = hx(h); return `rgba(${c[0]},${c[1]},${c[2]},${clamp(a)})`; };
export const mixc = (a, b, t) => { a = hx(a); b = hx(b); t = clamp(t); const c = i => Math.round(lerp(a[i], b[i], t)); return '#' + ((1 << 24) | (c(0) << 16) | (c(1) << 8) | c(2)).toString(16).slice(1); };
export const dimc = (h, k) => { const c = hx(h).map(v => clamp(v * k, 0, 255)); return '#' + ((1 << 24) | (Math.round(c[0]) << 16) | (Math.round(c[1]) << 8) | Math.round(c[2])).toString(16).slice(1); };
export const rgb01 = h => hx(h).map(v => v / 255);

export const path = (pts, close = false) => { const p = new Path2D(); addTo(p, pts, close); return p; };
export const addTo = (p, pts, close = false) => { for (let i = 0; i < pts.length; i++) i ? p.lineTo(pts[i][0], pts[i][1]) : p.moveTo(pts[i][0], pts[i][1]); if (close && pts.length) p.closePath(); return p; };
export const bb = pts => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const q of pts) { a = Math.min(a, q[0]); b = Math.min(b, q[1]); c = Math.max(c, q[0]); d = Math.max(d, q[1]); } return [a, b, c, d]; };

// Banded metal along a segment; `sheen` slides the hot band.
export function gold(g, x0, y0, x1, y1, sheen = .36, dim = 0) {
  if (!isFinite(x0 + y0 + x1 + y1)) return K.g1;
  const gr = g.createLinearGradient(x0, y0, x1, y1), s = clamp(sheen, .06, .94), c = (p, h) => gr.addColorStop(clamp(p), dim ? mixc(h, K.lac, dim) : h);
  c(0, K.g0); c(s - .30, K.g1); c(s - .09, K.g2); c(s, K.g3); c(s + .10, K.g1); c(s + .34, K.g0); c(1, K.g1); return gr;
}
// Vertical or arbitrary gradient from [pos, colour, alpha] stops.
export function grad(g, x0, y0, x1, y1, stops) { const gr = g.createLinearGradient(x0, y0, x1, y1); for (const [p, c, a] of stops) gr.addColorStop(clamp(p), a === undefined ? c : rgba(c, a)); return gr; }
export function rgrad(g, x, y, r0, r1, stops) { const gr = g.createRadialGradient(x, y, Math.max(0, r0), x, y, Math.max(.01, r1)); for (const [p, c, a] of stops) gr.addColorStop(clamp(p), a === undefined ? c : rgba(c, a)); return gr; }

// The signature stroke: engraved shadow, banded gold, a hairline of light. pts may be a Path2D (then pass bb).
export function gl(g, pts, w = 2, o = {}) {
  if (w <= .05) return;
  const { a = 1, sheen = .36, glow = 0, close = false, box = null, dim = 0, col = null, cap = 'butt' } = o;
  const p = pts instanceof Path2D ? pts : path(pts, close), b = box || (pts instanceof Path2D ? [0, 0, 1920, 1080] : bb(pts));
  g.save(); g.globalAlpha *= a * Math.min(1, w / .7); w = Math.max(w, .7); g.lineCap = cap; g.lineJoin = 'miter'; g.miterLimit = 5;
  const m = g.globalAlpha;
  if (glow > 0) { g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = rgba(col || '#FFC65A', .10 * glow); for (const k of [9, 5.5, 3]) { g.lineWidth = w * k + 3; g.stroke(p); } g.restore(); }
  if (w > 1.1) { g.globalAlpha = m * .8; g.strokeStyle = '#1a0f05'; g.lineWidth = w + 1.8; g.stroke(p); g.globalAlpha = m; }
  g.strokeStyle = col || gold(g, b[0], b[1], b[2], b[3], sheen, dim); g.lineWidth = w; g.stroke(p);
  if (w >= 2.2) { g.strokeStyle = `rgba(255,247,218,${.55 * (1 - dim)})`; g.lineWidth = Math.max(.6, w * .24); g.stroke(p); }
  g.restore();
}
// Airbrushed polygon: directional gradient inside a hard edge.
export function air(g, pts, stops, dir = -2.2, o = {}) {
  if (pts instanceof Path2D ? false : pts.length < 3) return;
  const b = o.box || bb(pts), cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2, ux = Math.cos(dir), uy = Math.sin(dir), R = (Math.abs(ux) * (b[2] - b[0]) + Math.abs(uy) * (b[3] - b[1])) / 2;
  g.fillStyle = grad(g, cx + ux * R, cy + uy * R, cx - ux * R, cy - uy * R, stops); g.fill(pts instanceof Path2D ? pts : path(pts, true));
}
export function fillP(g, pts, c) { if (pts.length < 3) return; g.fillStyle = c; g.fill(path(pts, true)); }
export function glow(g, x, y, r, c = '#FFC65A', a = .5, sy = 1, mid = .35) {
  if (r <= 0 || a <= 0) return; g.save(); g.globalCompositeOperation = 'lighter'; g.translate(x, y); g.scale(1, sy);
  g.fillStyle = rgrad(g, 0, 0, 0, r, [[0, c, a], [.18, c, a * .62], [mid + .1, c, a * .2], [.75, c, a * .045], [1, c, 0]]); g.fillRect(-r, -r, 2 * r, 2 * r); g.restore();
}
export const star4 = (x, y, r, k = .15, rot = 0) => { const p = []; for (let i = 0; i < 8; i++) { const a = rot - Math.PI / 2 + i * Math.PI / 4, q = i % 2 ? r * k * 1.414 : r; p.push([x + Math.cos(a) * q, y + Math.sin(a) * q]); } return p; };
export function starPath(p, x, y, r, k = .13) { p.moveTo(x, y - r); p.quadraticCurveTo(x + r * k * .5, y - r * k * .5, x + r, y); p.quadraticCurveTo(x + r * k * .5, y + r * k * .5, x, y + r); p.quadraticCurveTo(x - r * k * .5, y + r * k * .5, x - r, y); p.quadraticCurveTo(x - r * k * .5, y - r * k * .5, x, y - r); }
export const arc = (cx, cy, r, a0, a1, n = 40) => { const o = []; for (let i = 0; i <= n; i++) { const a = lerp(a0, a1, i / n); o.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } return o; };
export function sparkle(g, x, y, r, a = 1, c = K.g3) { if (r <= 0 || a <= 0) return; g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha *= a; glow(g, x, y, r * 1.3, c, .5); const p = new Path2D(); starPath(p, x, y, r, .10); g.fillStyle = c; g.fill(p); g.restore(); }

// The film's own shape: a stepped arch. Outline in local units, base at y = 0, centred on x = 0, y up.
export function steppedArch(w, h, steps = 3, o = {}) {
  const sw = o.sw ?? w * .085, sh = o.sh ?? h * .075, hw = w / 2, P = [], top = o.flat ? h : h; let x = -hw, y = h - steps * sh - (o.cap ?? h * .05);
  P.push([-hw, 0], [x, y]); for (let i = 0; i < steps; i++) { x += sw; P.push([x, y]); y += sh; P.push([x, y]); }
  const r = -x; if (o.flat) P.push([x, h], [-x, h]); else { P.push([x + r * .34, y], [x + r * .34, top], [-x - r * .34, top], [-x - r * .34, y]); }
  const L = P.slice(); if (!o.flat) { L.length = L.length - 4; const c = [[x + r * .34, y], [x + r * .34, top]]; const left = [...L, ...c]; return [...left, ...left.slice().reverse().map(p => [-p[0], p[1]])]; }
  const left = L.slice(0, -1); return [...left, ...left.slice().reverse().map(p => [-p[0], p[1]])];
}
export function vignette(g, a = .5, W = 1920, H = 1080, cx = W / 2, cy = H / 2) { g.fillStyle = rgrad(g, cx, cy, H * .38, H * 1.08, [[0, '#000000', 0], [.55, '#050203', a * .35], [1, '#030102', a]]); g.fillRect(0, 0, W, H); }
export function ground(g, c = K.lac, W = 1920, H = 1080) { g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.fillStyle = c; g.fillRect(0, 0, W, H); }

// Photographic halation: bright parts bleed softly. Runs once per frame at the end.
let bA, bB;
export function bloom(g, amt = .5, W = 1920, H = 1080) {
  if (amt <= 0) return; const w = 480, h = 270;
  if (!bA) { bA = new OffscreenCanvas(w, h); bB = new OffscreenCanvas(w, h); }
  const a = bA.getContext('2d'), b = bB.getContext('2d');
  a.globalCompositeOperation = 'copy'; a.imageSmoothingQuality = 'medium'; a.filter = 'brightness(1.15) contrast(2.1) brightness(.74)'; a.drawImage(g.canvas, 0, 0, w, h); a.filter = 'none';
  b.globalCompositeOperation = 'copy'; b.filter = 'blur(3px)'; b.drawImage(bA, 0, 0); b.globalCompositeOperation = 'lighter'; b.filter = 'blur(11px)'; b.globalAlpha = .8; b.drawImage(bA, 0, 0); b.globalAlpha = 1; b.filter = 'none';
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'screen'; g.globalAlpha = amt; g.imageSmoothingQuality = 'high'; g.drawImage(bB, 0, 0, W, H); g.restore();
}
