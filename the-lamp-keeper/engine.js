// Shadow-theatre compositor in Canvas 2D:
// image = tonemap(lamp field) × hide transmission (pieces drawn with multiply on white) × cloth weave, + bloom, warm vignette.
import { clamp, lerp, mulberry, vnoise, hash } from '/core/lib.js';
export const W = 1920, H = 1080;
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
export const T = mk(W, H), L = mk(W, H);
const LF = mk(480, 270), BL = mk(240, 135);
const tctx = T.getContext('2d'), lctx = L.getContext('2d'), lfx = LF.getContext('2d'), blx = BL.getContext('2d');
const lfImg = lfx.createImageData(480, 270);

// ---------- textures ----------
function hideTex() {
  const s = 512, c = mk(s, s), x = c.getContext('2d'), im = x.createImageData(s, s), r = mulberry(11);
  for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) {
    const u = i / s, v = j / s;
    const m = .5 * Math.sin(u * 6.283 * 3 + Math.sin(v * 6.283 * 2) * 1.3) * Math.sin(v * 6.283 * 4 + Math.sin(u * 6.283 * 3)) +
      .35 * Math.sin(u * 6.283 * 11 + v * 6.283 * 7) * Math.sin(v * 6.283 * 13);
    const fib = Math.sin((u * 40 + Math.sin(v * 18.85) * .6) * 6.283) * .15;
    const sp = r() < .006 ? -.9 : 0;
    const k = 150 + 40 * m + 30 * fib + 60 * sp;
    const p = (j * s + i) * 4; im.data[p] = k * .62; im.data[p + 1] = k * .42; im.data[p + 2] = k * .25; im.data[p + 3] = 255;
  }
  x.putImageData(im, 0, 0); return c;
}
function clothTex() {
  const s = 256, c = mk(s, s), x = c.getContext('2d'), im = x.createImageData(s, s), r = mulberry(5);
  for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) {
    const wx = Math.sin(i * Math.PI / 2 + Math.sin(j * .05) * .5), wy = Math.sin(j * Math.PI / 2 + Math.sin(i * .07) * .5);
    const k = 238 + 10 * wx * wy + (r() - .5) * 18 + 8 * Math.sin(i * .049 + j * .031);
    const p = (j * s + i) * 4; im.data[p] = k; im.data[p + 1] = k * .985; im.data[p + 2] = k * .955; im.data[p + 3] = 255;
  }
  x.putImageData(im, 0, 0); return c;
}
const HIDE = hideTex(), CLOTH = clothTex();
let hidePat, clothPat;

// ---------- camera ----------
export const CAM = { x: 960, y: 540, z: 1, r: 0 };
export function cam(x, y, z = 1, r = 0) { CAM.x = x; CAM.y = y; CAM.z = z; CAM.r = r; }
export function camT(c) { c.setTransform(1, 0, 0, 1, 0, 0); c.translate(W / 2, H / 2); c.scale(CAM.z, CAM.z); c.rotate(CAM.r); c.translate(-CAM.x, -CAM.y); }
export function toScreen(x, y) {
  const dx = x - CAM.x, dy = y - CAM.y, co = Math.cos(CAM.r), si = Math.sin(CAM.r);
  return [W / 2 + (dx * co - dy * si) * CAM.z, H / 2 + (dx * si + dy * co) * CAM.z];
}

// ---------- lamps ----------
export let LAMPS = [];
export const FX = { fade: 1, flash: 0, warm: 0, shake: 0 };
export function lamps(list) { LAMPS = list; }
let NOW = 0;
export function setNow(t) { NOW = t; }
function flick(k, t) { return 1 + .05 * (vnoise(t * 7 + k * 13.1) - .5) * 2 + .015 * Math.sin(t * 41 + k * 3); }
function lightField() {
  const d = lfImg.data, sx = W / 480;
  const lit = LAMPS.filter(l => l.i > .02);
  const expo = 1.9 / Math.sqrt(Math.max(1, lit.reduce((a, l) => a + Math.min(1, l.i), 0))) * FX.fade;
  const P = lit.map((l, k) => { const [x, y] = toScreen(l.x, l.y); const sg = (l.r || 650) * CAM.z / sx;
    return [x / sx, y / sx, 1 / (2 * sg * sg), 36 / (2 * sg * sg), l.i * flick(k + (l.seed || 0), NOW) * expo]; });
  for (let j = 0; j < 270; j++) for (let i = 0; i < 480; i++) {
    let h = .015;
    for (const [x, y, a, b, s] of P) { const dd = (i - x) ** 2 + (j - y) ** 2; h += s * (Math.exp(-dd * a) + .55 * Math.exp(-dd * b)); }
    const p = (j * 480 + i) * 4;
    d[p] = 255 * (1 - Math.exp(-h * 1.25)); d[p + 1] = 255 * (1 - Math.exp(-h * .86)); d[p + 2] = 255 * (1 - Math.exp(-h * .5)); d[p + 3] = 255;
  }
  lfx.putImageData(lfImg, 0, 0);
}

// ---------- drawing into the transmission canvas ----------
export const S = { lw: 2.2 };
export function beginFrame() {
  hidePat ||= tctx.createPattern(HIDE, 'repeat'); clothPat ||= tctx.createPattern(CLOTH, 'repeat');
  tctx.setTransform(1, 0, 0, 1, 0, 0); tctx.globalCompositeOperation = 'source-over'; tctx.globalAlpha = 1; tctx.filter = 'none';
  tctx.fillStyle = '#fff'; tctx.fillRect(0, 0, W, H);
  S.lw = 2.3 / CAM.z;
}
// draw a group of pieces: multiply inside the layer, hide texture on top, then multiply onto the cloth
export function layer(fn, o = {}) {
  const c = lctx, { blur = 0, alpha = 1, hide = .3, dx = 0, dy = 0, sc = 1 } = o;
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.filter = 'none'; c.clearRect(0, 0, W, H);
  camT(c); if (sc !== 1 || dx || dy) { c.translate(CAM.x + dx, CAM.y + dy); c.scale(sc, sc); c.translate(-CAM.x, -CAM.y); }
  c.globalCompositeOperation = 'multiply'; c.lineJoin = 'round'; c.lineCap = 'round';
  fn(c);
  if (hide) { camT(c); c.globalCompositeOperation = 'source-atop'; c.globalAlpha = hide; c.fillStyle = hidePat; c.fillRect(-6000, -6000, 14000, 14000); }
  tctx.save(); tctx.setTransform(1, 0, 0, 1, 0, 0); tctx.globalCompositeOperation = 'multiply'; tctx.globalAlpha = alpha;
  if (blur > .4) tctx.filter = `blur(${blur.toFixed(1)}px)`;
  tctx.drawImage(L, 0, 0); tctx.restore();
}
// cut holes in the current layer
export function cut(c, fn) { c.save(); c.globalCompositeOperation = 'destination-out'; c.fillStyle = '#000'; c.strokeStyle = '#000'; fn(c); c.restore(); }

// ---------- compose ----------
export function compose(out) {
  lightField();
  const o = out;
  o.setTransform(1, 0, 0, 1, 0, 0); o.globalCompositeOperation = 'source-over'; o.globalAlpha = 1; o.filter = 'none';
  o.imageSmoothingQuality = 'high'; o.drawImage(LF, 0, 0, W, H);
  o.globalCompositeOperation = 'multiply'; o.drawImage(T, 0, 0);
  // cloth weave, pinned to the cloth
  camT(o); o.fillStyle = clothPat; o.globalAlpha = .85;
  const s = Math.max(1, 1.6 / CAM.z); o.scale(s, s); o.fillRect(-8000, -8000, 18000, 18000);
  o.setTransform(1, 0, 0, 1, 0, 0); o.globalAlpha = 1;
  // bloom
  blx.globalCompositeOperation = 'copy'; blx.drawImage(o.canvas, 0, 0, 240, 135);
  o.globalCompositeOperation = 'screen'; o.globalAlpha = .42; o.drawImage(BL, 0, 0, W, H); o.globalAlpha = 1;
  // warm vignette
  const g = o.createRadialGradient(W / 2, H / 2, H * .35, W / 2, H / 2, H * 1.05);
  g.addColorStop(0, '#fff'); g.addColorStop(1, '#6b3a18');
  o.globalCompositeOperation = 'multiply'; o.fillStyle = g; o.fillRect(0, 0, W, H);
  if (FX.flash > 0) { o.globalCompositeOperation = 'screen'; o.globalAlpha = clamp(FX.flash); o.fillStyle = '#ffe2b0'; o.fillRect(0, 0, W, H); o.globalAlpha = 1; }
  o.globalCompositeOperation = 'source-over';
}

// ---------- path helpers ----------
export function poly(c, pts, close = true) { c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let k = 1; k < pts.length; k++) c.lineTo(pts[k][0], pts[k][1]); if (close) c.closePath(); }
// smooth closed curve through points (Catmull-Rom → Bézier)
export function blob(c, pts, close = true) {
  const n = pts.length; c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
  const P = k => pts[close ? (k + n) % n : clamp(k, 0, n - 1)];
  for (let k = 0; k < (close ? n : n - 1); k++) {
    const p0 = P(k - 1), p1 = P(k), p2 = P(k + 1), p3 = P(k + 2);
    c.bezierCurveTo(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]);
  }
  if (close) c.closePath();
}
export function piece(c, pathFn, dye, lw = 1) { pathFn(c); c.fillStyle = dye; c.fill(); c.strokeStyle = INK; c.lineWidth = S.lw * lw; c.stroke(); }
export function rivet(c, x, y, r = 4) {
  c.beginPath(); c.arc(x, y, r, 0, 6.283); c.fillStyle = '#3a2414'; c.fill();
  c.beginPath(); c.arc(x, y, r * .45, 0, 6.283); c.fillStyle = '#e8cf9e'; c.fill();
}
export const INK = '#21140c';
export const DYE = {
  verm: '#cc3a1c', ochre: '#cf8c2a', jade: '#2e8a6c', indigo: '#2c3f86', hide: '#dcb67c', ash: '#5b4b40',
  dark: '#3a2618', cream: '#efdcae', gold: '#d9a531', plum: '#7a2a3a', teal: '#246d78', soot: '#2b211c',
};
export { clamp, lerp, mulberry, vnoise, hash };
