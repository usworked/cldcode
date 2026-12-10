// Small helpers shared by every set: easing, seeded random, colour logic (night, desaturation), geometry shortcuts.
import * as THREE from 'three';
import { flat, rng } from './engine/memphis.js';

export const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
export const c01 = (x) => Math.max(0, Math.min(1, x));
export const lerp = (a, b, u) => a + (b - a) * u;
export const seg = (t, a, b) => c01((t - a) / (b - a));
export const sm = (x) => { x = c01(x); return x * x * (3 - 2 * x); };
export const io = (x) => { x = c01(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
export const eo = (x) => { x = c01(x); return 1 - Math.pow(1 - x, 3); };
export const ei = (x) => { x = c01(x); return x * x * x; };
export const backOut = (x, s = 1.9) => { x = c01(x); return 1 + (s + 1) * Math.pow(x - 1, 3) + s * Math.pow(x - 1, 2); };
// damped spring 0→1 (overshoot then settle)
export const spring = (x, k = 9, z = 0.32) => { if (x <= 0) return 0; return 1 - Math.exp(-z * k * x) * Math.cos(k * Math.sqrt(1 - z * z) * x); };
export const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
export { rng };
export const R = rng(1405);
export const rr = (a, b) => a + (b - a) * R();

// lighten (k > 0) or deepen (k < 0) a colour
export const lt = (hex, k) => '#' + new THREE.Color(hex).lerp(new THREE.Color(k > 0 ? '#FFFFFF' : '#3A2F66'), Math.abs(k)).getHexString();
// the shader's own night colour, in JS (STYLE.md §10)
export const nightOf = (hex, n = 0.72) => {
  const c = new THREE.Color(hex), l = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
  const d = (v, a, b, add) => 0.4 * v * a + 0.6 * l * b + add;
  return '#' + c.clone().lerp(new THREE.Color().setRGB(d(c.r, 0.25, 0.24, 0.008), d(c.g, 0.26, 0.22, 0.007), d(c.b, 0.44, 0.46, 0.024)), n).getHexString();
};
// drained colour (his room losing its colour): toward a cool lilac-grey of the same luminance
const _a = new THREE.Color(), _b = new THREE.Color();
export function drainInto(target, hex, k) {
  _a.set(hex); const l = 0.2126 * _a.r + 0.7152 * _a.g + 0.0722 * _a.b;
  _b.setRGB(l * 0.93 + 0.02, l * 0.9 + 0.02, l * 1.0 + 0.05);
  return target.copy(_a).lerp(_b, k);
}

// material cache
const cache = new Map();
export const M = (hex, o = {}) => { const k = hex + JSON.stringify(o, (key, v) => (v && v.isTexture ? v.uuid : v)); if (!cache.has(k)) cache.set(k, flat(hex, o)); return cache.get(k); };

// canvas texture helper
export function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.userData.g = g; t.userData.c = c;
  if (draw) { draw(g, w, h); t.needsUpdate = true; }
  return t;
}
export function rrect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

// rounded box geometry (bevelled extrusion), base at y = 0
export function rbox(w, h, d, r = 0.05, seg = 3) {
  const s = new THREE.Shape(), x = -w / 2, y = -d / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + d - r); s.quadraticCurveTo(x + w, y + d, x + w - r, y + d);
  s.lineTo(x + r, y + d); s.quadraticCurveTo(x, y + d, x, y + d - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: seg });
  g.rotateX(-Math.PI / 2); // extrude along +y
  return g;
}
