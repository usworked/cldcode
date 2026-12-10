// Brick geometry and materials. Units: 1 = one stud pitch (8 mm); brick height 1.2, plate height 0.4.
// Derived from the Brick Toy style engine (rounded bodies, studs with a lip, clearcoat ABS with a fingerprint roughness map).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const BRICK = 1.2, PLATE = 0.4, STUD_R = .24, STUD_H = .18;
export const COL = {
  red: '#c91a09', dred: '#720e0f', blue: '#0055bf', dblue: '#0a3463', yellow: '#f2cd37', green: '#237841', dgreen: '#184632',
  white: '#f2f2ee', black: '#1b2a34', orange: '#fe8a18', lgray: '#a0a5a9', dgray: '#6c6e68', tan: '#e4cd9e', dtan: '#958a73',
  azure: '#36aebf', brown: '#582a12', rbrown: '#7c3a1e', nougat: '#a8673f', lnougat: '#c58a5e', hair: '#2c1c14',
  sand: '#d9c3a0', lav: '#a9a2c8', mauve: '#8b5a7a', teal: '#1b6e6e', cream: '#f3e7c9', pink: '#e8a3b4', mint: '#8fd3b6',
};

// plastic surface: roughness map with fine scratches + fingerprints (g channel)
function smudgeTex(seed = 1) {
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d');
  let s = seed * 9301; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  x.fillStyle = 'rgb(0,44,0)'; x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 18; i++) {
    const cx = R() * 512, cy = R() * 512, r0 = 20 + R() * 40;
    x.strokeStyle = 'rgba(0,120,0,.08)'; x.lineWidth = 1.2;
    for (let r = 4; r < r0; r += 3) { x.beginPath(); x.ellipse(cx, cy, r, r * .75, R() * 3, 0, Math.PI * 2); x.stroke(); }
  }
  for (let i = 0; i < 70; i++) {
    x.strokeStyle = `rgba(0,${90 + R() * 80 | 0},0,${.1 + R() * .2})`; x.lineWidth = .5 + R() * .8;
    const px = R() * 512, py = R() * 512, a = R() * Math.PI, l = 10 + R() * 60;
    x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
const SMUDGE = [1, 2, 3].map(smudgeTex);
const matCache = new Map();
// o.trans: translucent piece (cheap: alpha + emissive glow, no transmission pass); o.glow: emissive strength; o.matte: baseplate finish
export function plastic(color, o = {}) {
  const key = color + JSON.stringify(o);
  if (matCache.has(key)) return matCache.get(key);
  let m;
  if (o.trans) {
    m = new THREE.MeshPhysicalMaterial({ color, roughness: .08, clearcoat: 1, clearcoatRoughness: .05, transparent: true, opacity: o.opacity ?? .62,
      emissive: color, emissiveIntensity: o.glow ?? .35, depthWrite: o.depthWrite ?? false, envMapIntensity: 1.4 });
  } else if (o.matte) {
    m = new THREE.MeshPhysicalMaterial({ color, roughness: .6, clearcoat: .12, clearcoatRoughness: .5 });
  } else {
    m = new THREE.MeshPhysicalMaterial({ color, roughness: 1, roughnessMap: SMUDGE[matCache.size % 3], clearcoat: .85, clearcoatRoughness: .07, specularIntensity: .9, envMapIntensity: 1.15 });
    if (o.glow) { m.emissive = new THREE.Color(color); m.emissiveIntensity = o.glow; }
  }
  matCache.set(key, m); return m;
}

function studs(w, d, y) {
  const gs = [];
  for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) {
    const g = new THREE.CylinderGeometry(STUD_R, STUD_R, STUD_H, 20, 1); g.translate(i - w / 2 + .5, y + STUD_H / 2, j - d / 2 + .5); gs.push(g);
    const lip = new THREE.TorusGeometry(STUD_R - .02, .02, 5, 20); lip.rotateX(Math.PI / 2); lip.translate(i - w / 2 + .5, y + STUD_H - .01, j - d / 2 + .5); gs.push(lip);
  }
  return gs;
}
export const clean = g => { const n = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(n.attributes)) if (!['position', 'normal', 'uv'].includes(k)) n.deleteAttribute(k); return n; };
const geoCache = new Map();
export function cached(key, fn) { if (!geoCache.has(key)) geoCache.set(key, fn()); return geoCache.get(key); }

// box brick/plate: w×d, h = BRICK or PLATE; bottom at y=0. o.tile = smooth top (no studs)
export function brickGeo(w, d, h = BRICK, o = {}) {
  return cached(`b${w}x${d}x${h}${o.tile ? 't' : ''}`, () => {
    const body = new RoundedBoxGeometry(w - .02, h - .01, d - .02, 3, Math.min(.06, h * .2)); body.translate(0, h / 2, 0);
    return mergeGeometries([body, ...(o.tile ? [] : studs(w, d, h))].map(clean));
  });
}
export function roundGeo(r, h = BRICK, o = {}) {   // round brick (1×1 r=.5, 2×2 r=1)
  return cached(`r${r}x${h}${o.tile ? 't' : ''}`, () => {
    const body = new THREE.CylinderGeometry(r - .01, r - .01, h - .01, 32, 1); body.translate(0, h / 2, 0);
    const n = Math.max(1, Math.round(r * 2));
    return mergeGeometries([body, ...(o.tile ? [] : studs(n, n, h))].map(clean));
  });
}
export function sphereGeo(r) { return cached(`s${r}`, () => clean(new THREE.SphereGeometry(r, 24, 16))); }
export function domeGeo(r) { return cached(`d${r}`, () => clean(new THREE.SphereGeometry(r, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2))); }
// a curved shell (open cylinder segment), used for the hijab, hair and visor-like pieces
export function shellGeo(r, h, a0, a1, th = .14) {
  return cached(`sh${r}x${h}x${a0}x${a1}`, () => {
    const s = new THREE.Shape(); const n = 24;
    for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; s.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    for (let i = n; i >= 0; i--) { const a = a0 + (a1 - a0) * i / n; s.lineTo(Math.cos(a) * (r - th), Math.sin(a) * (r - th)); }
    const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelThickness: .03, bevelSize: .03, bevelSegments: 1, curveSegments: 4 });
    g.rotateX(-Math.PI / 2); return clean(g);   // extrude upward (+y), angles measured in the xz plane from +x toward -z
  });
}

export function mesh(geo, color, o = {}) {
  const m = new THREE.Mesh(geo, plastic(color, o)); m.castShadow = !o.trans; m.receiveShadow = true; return m;
}
export const brick = (w, d, color, o = {}) => mesh(brickGeo(w, d, o.h ?? BRICK, o), color, o);
export const plate = (w, d, color, o = {}) => mesh(brickGeo(w, d, PLATE, o), color, o);
export const tile = (w, d, color, o = {}) => mesh(brickGeo(w, d, o.h ?? PLATE * .8, { ...o, tile: true }), color, o);
export const round = (r, h, color, o = {}) => mesh(roundGeo(r, h, o), color, o);
export const at = (m, x, y, z, ry = 0) => { m.position.set(x, y, z); m.rotation.y = ry; return m; };
