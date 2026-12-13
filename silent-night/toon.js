// Mid-century toon engine: off-register flat cels on twos, breathing broken ink line, paper grain, warm vignette.
import { clamp, lerp, hash, mulberry } from '/core/lib.js';
export const W = 1920, H = 1080;
export const INK = '#2b2320', PAPER = '#efe3c8';
export const C = {
  paper: PAPER, ink: INK, tomato: '#d65a3c', mustard: '#dca843', teal: '#5f9c9a', tealD: '#3e6f70', powder: '#9dbcc0', olive: '#8c8d4c',
  oat: '#e5d6b4', plum: '#6d4560', plumD: '#47304a', navy: '#2e3a52', navyD: '#1d2537', skin: '#a8693f', skinD: '#8a5232', dad: '#7a4a2c',
  pine: '#3f6b4a', pineD: '#2c4d36', berry: '#9c2f2f', pink: '#e9a99a', fleshA: '#f0c29e', fleshB: '#d9a07a', fleshC: '#c88a62', snow: '#f7f2e6',
  cream: '#f4ead2', sand: '#d8c39a', coral: '#e2836a', lime: '#b9c46a', grey: '#a9a596', greyD: '#7a776c', white: '#fbf5e6',
};
export const G = { t: 0, tick: 0, rx: 3, ry: 3, ox: 0, oy: 0 };
export function setClock(t) { G.t = t; G.tick = Math.floor(t * 12); const r = mulberry(G.tick * 7 + 3); G.rx = 3 + (r() - .5) * 3; G.ry = 3 + (r() - .5) * 3; }
// cel + broken ink line
export function ink(c, path, lw = 4, col = INK) {
  const r = mulberry(G.tick * 31 + Math.floor(lw * 10));
  c.save(); c.strokeStyle = col; c.lineJoin = 'round'; c.lineCap = 'round';
  c.setLineDash([60 + r() * 120, 6 + r() * 14, 30 + r() * 80, 4 + r() * 10]); c.lineDashOffset = r() * 200;
  path(c); c.lineWidth = lw * (.85 + r() * .3); c.stroke();
  c.setLineDash([20 + r() * 40, 30 + r() * 60]); c.lineDashOffset = r() * 100; c.lineWidth = lw * 1.35; path(c); c.stroke();
  c.restore();
}
export function shape(c, path, fill, o = {}) {
  const lw = o.lw ?? 4;
  if (fill) { c.save(); c.translate(o.noreg ? 0 : G.rx, o.noreg ? 0 : G.ry); path(c); c.fillStyle = fill; c.fill(); if (o.shade) { c.clip(); o.shade(c); } c.restore(); }
  if (lw > 0) ink(c, path, lw, o.ink || INK);
}
export function shadow(c, path, a = .35) { c.save(); c.translate(14, 14); path(c); c.fillStyle = `rgba(60,40,30,${a})`; c.fill(); c.restore(); }
export const P = {
  rect: (x, y, w, h, r = 0) => c => { c.beginPath(); r ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); },
  ell: (x, y, rx, ry, rot = 0) => c => { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, 6.283); },
  poly: pts => c => { c.beginPath(); c.moveTo(...pts[0]); for (const p of pts.slice(1)) c.lineTo(...p); c.closePath(); },
  blob: pts => c => { const n = pts.length; c.beginPath(); const m = k => [(pts[k % n][0] + pts[(k + 1) % n][0]) / 2, (pts[k % n][1] + pts[(k + 1) % n][1]) / 2];
    c.moveTo(...m(0)); for (let k = 1; k <= n; k++) c.quadraticCurveTo(...pts[k % n], ...m(k)); c.closePath(); },
  line: pts => c => { c.beginPath(); c.moveTo(...pts[0]); for (const p of pts.slice(1)) c.lineTo(...p); },
};
// a colour plane + floor band + broken horizon
export function room(c, wall, floor, hy = 760) {
  c.fillStyle = wall; c.fillRect(-2000, -2000, 6000, hy + 2000); c.fillStyle = floor; c.fillRect(-2000, hy, 6000, 3000);
  const r = mulberry(77); c.save(); c.strokeStyle = INK; c.lineWidth = 4; c.lineCap = 'round';
  for (let x = -600; x < 2600; x += 120 + r() * 160) { c.beginPath(); c.moveTo(x, hy); c.lineTo(x + 80 + r() * 140, hy); c.stroke(); } c.restore();
}
export function text(c, s, x, y, o = {}) {
  const { font = 'Alfa Slab One', size = 80, weight = '', fill = INK, plate = C.mustard, align = 'center', base = 'middle', track = 0 } = o;
  c.save(); c.font = `${weight} ${size}px "${font}"`; c.textAlign = align; c.textBaseline = base; if (track) c.letterSpacing = `${track}px`;
  if (plate) { c.fillStyle = plate; c.fillText(s, x + G.rx * 1.6, y + G.ry * 1.6); }
  c.fillStyle = fill; c.fillText(s, x, y); c.restore();
}
export function star4(c, x, y, r, rot = 0, fill = C.cream) {
  const pts = []; for (let k = 0; k < 8; k++) { const a = rot + k * Math.PI / 4, rr = k % 2 ? r * .28 : r; pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]); }
  shape(c, P.poly(pts), fill, { lw: 3 });
}
export function burst(c, x, y, r0, r1, n, fill, rot = 0) {
  const pts = []; for (let k = 0; k < n * 2; k++) { const a = rot + k * Math.PI / n, rr = k % 2 ? r0 : r1; pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]); }
  shape(c, P.poly(pts), fill, { lw: 4 });
}
export function rays(c, x, y, r, fill, a = .25, rot = 0) {
  c.save(); c.globalAlpha = a; c.fillStyle = fill;
  for (let k = 0; k < 30; k += 2) { const a0 = rot + k * Math.PI / 15, a1 = a0 + Math.PI / 15; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a0) * r, y + Math.sin(a0) * r); c.lineTo(x + Math.cos(a1) * r, y + Math.sin(a1) * r); c.fill(); }
  c.restore();
}
// ---------- post ----------
const mk = (w, h) => { const k = document.createElement('canvas'); k.width = w; k.height = h; return k; };
const GR = mk(512, 512); { const x = GR.getContext('2d'), im = x.createImageData(512, 512), r = mulberry(9);
  for (let i = 0; i < im.data.length; i += 4) { const v = 200 + r() * 55 - (r() < .02 ? 60 : 0); im.data[i] = v; im.data[i + 1] = v * .97; im.data[i + 2] = v * .9; im.data[i + 3] = 255; } x.putImageData(im, 0, 0); }
let grainPat;
export function post(c, o = {}) {
  c.setTransform(1, 0, 0, 1, 0, 0);
  // the lights: a navy multiply wash; a flashlight/beam can be punched back to full light
  if (o.dark > 0) {
    const k = mk.cache ||= mk(W, H), x = k.getContext('2d'); x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, W, H);
    x.fillStyle = `rgba(20,24,44,${clamp(o.dark)})`; x.fillRect(0, 0, W, H);
    if (o.beam) { x.globalCompositeOperation = 'destination-out'; const [bx, by, br] = o.beam; const g = x.createRadialGradient(bx, by, br * .75, bx, by, br); g.addColorStop(0, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.beginPath(); x.arc(bx, by, br, 0, 6.283); x.fill(); }
    c.drawImage(k, 0, 0);
  }
  grainPat ||= c.createPattern(GR, 'repeat');
  c.save(); c.globalCompositeOperation = 'multiply'; c.globalAlpha = .35; c.fillStyle = grainPat; c.translate((G.tick * 37) % 512, (G.tick * 53) % 512); c.fillRect(-512, -512, W + 1024, H + 1024); c.restore();
  const g = c.createRadialGradient(W / 2, H / 2, H * .45, W / 2, H / 2, H * 1.1); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(90,50,30,.45)');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  if (o.flash) { c.globalAlpha = clamp(o.flash); c.fillStyle = C.cream; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
}
export { clamp, lerp, hash, mulberry };
