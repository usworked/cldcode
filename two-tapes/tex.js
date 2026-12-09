// Procedural textures (Canvas2D) for the evening wing of a school: painted block wall, lockers, linoleum,
// ceiling tiles, fluorescent panels, classroom doors, the rules notice, sticky notes, the IN SESSION lamp.
// Deterministic (seeded), no external images.
import * as THREE from 'three';
import { mulberry } from '/core/lib.js';

const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
function tex(c, { srgb = true, repeat = true, aniso = 8 } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = aniso; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}
function grain(x, w, h, n, a, R, cols) {
  for (let i = 0; i < n; i++) {
    x.fillStyle = cols[Math.floor(R() * cols.length)]; x.globalAlpha = a * (0.3 + R() * 0.7);
    const s = 1 + R() * 2; x.fillRect(R() * w, R() * h, s, s);
  }
  x.globalAlpha = 1;
}

// Painted concrete block wall: 0.4 × 0.2 m blocks, one texture = 1.2 × 1.2 m. Institutional green.
export function blockWall() {
  const S = 512, c = cv(S, S), x = c.getContext('2d'), R = mulberry(12);
  x.fillStyle = '#b9c49a'; x.fillRect(0, 0, S, S);
  grain(x, S, S, 30000, 0.07, R, ['#8f9a72', '#d6dfba', '#a3ae86']);
  const bw = S / 3, bh = S / 6;
  x.fillStyle = 'rgba(70,80,55,.35)';
  for (let r = 0; r < 6; r++) {
    x.fillRect(0, r * bh, S, 2);
    const off = (r % 2) * bw / 2;
    for (let k = -1; k < 4; k++) x.fillRect(off + k * bw, r * bh, 2, bh);
  }
  x.fillStyle = 'rgba(240,245,225,.18)';
  for (let r = 0; r < 6; r++) x.fillRect(0, r * bh + 2, S, 1);
  return tex(c);
}

// Lockers: one locker = 0.38 m wide × 1.8 m tall (texture 152 × 720). Painted steel, vents, handle, number plate.
export function locker() {
  const W = 152, H = 720, c = cv(W, H), x = c.getContext('2d'), R = mulberry(17);
  x.fillStyle = '#2c3328'; x.fillRect(0, 0, W, H);                // gap between doors
  x.fillStyle = '#6f7f66'; x.fillRect(3, 3, W - 6, H - 6);
  grain(x, W, H, 5000, 0.08, R, ['#58664f', '#8a9a80']);
  // door edges: light top-left, dark bottom-right
  x.fillStyle = 'rgba(210,225,200,.22)'; x.fillRect(3, 3, W - 6, 2); x.fillRect(3, 3, 2, H - 6);
  x.fillStyle = 'rgba(20,25,15,.35)'; x.fillRect(3, H - 5, W - 6, 2); x.fillRect(W - 5, 3, 2, H - 6);
  // vent louvres, top and bottom
  for (const y0 of [40, H - 110]) for (let k = 0; k < 6; k++) {
    x.fillStyle = 'rgba(15,18,12,.85)'; x.fillRect(38, y0 + k * 12, W - 76, 5);
    x.fillStyle = 'rgba(200,215,190,.25)'; x.fillRect(38, y0 + k * 12 + 5, W - 76, 1);
  }
  // handle + latch
  x.fillStyle = '#3d4537'; x.fillRect(W - 40, 330, 18, 70);
  x.fillStyle = '#a9ae9f'; x.fillRect(W - 37, 345, 12, 40);
  // number plate (blank aluminium)
  x.fillStyle = '#b9b8ad'; x.fillRect(W / 2 - 22, 150, 44, 16);
  return tex(c);
}

// Linoleum: 0.3 m tiles in two shades, mottled, polished. One texture = 1.2 × 1.2 m.
export function lino() {
  const S = 512, c = cv(S, S), x = c.getContext('2d'), R = mulberry(23);
  const n = 4, t = S / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    x.fillStyle = (i + j) % 2 ? '#a89a7d' : '#b8ab8e'; x.fillRect(i * t, j * t, t, t);
  }
  grain(x, S, S, 60000, 0.16, R, ['#8d7f63', '#c9bea4', '#9a8c6e', '#6f6450']);
  for (let k = 0; k < 140; k++) { x.fillStyle = `rgba(90,80,60,${R() * .25})`; x.fillRect(R() * S, R() * S, 2 + R() * 10, 1 + R() * 2); }
  x.fillStyle = 'rgba(60,52,40,.45)';
  for (let i = 0; i <= n; i++) { x.fillRect(i * t - 1, 0, 2, S); x.fillRect(0, i * t - 1, S, 2); }
  return tex(c);
}

// Ceiling: mineral-fibre tiles 0.6 × 0.6 m with T-bar grid; one texture = 1.2 × 1.2 m.
export function ceiling() {
  const S = 512, c = cv(S, S), x = c.getContext('2d'), R = mulberry(31);
  x.fillStyle = '#dcdccc'; x.fillRect(0, 0, S, S);
  for (let i = 0; i < 5200; i++) { x.fillStyle = `rgba(110,110,90,${0.15 + R() * 0.3})`; x.fillRect(R() * S, R() * S, 1 + R() * 2.5, 1 + R() * 1.2); }
  grain(x, S, S, 20000, 0.1, R, ['#a8a894', '#efefe0']);
  x.fillStyle = '#e8e8dc';
  for (const p of [0, S / 2 - 5, S - 5]) { x.fillRect(0, p, S, 5 + (p === S / 2 - 5 ? 5 : 0)); x.fillRect(p, 0, 5 + (p === S / 2 - 5 ? 5 : 0), S); }
  x.fillStyle = 'rgba(70,70,50,.5)';
  for (const p of [6, S / 2 - 6, S / 2 + 5, S - 6]) { x.fillRect(0, p, S, 1); x.fillRect(p, 0, 1, S); }
  return tex(c);
}

// Fluorescent panel (prismatic diffuser), 0.6 × 1.2 m
export function troffer() {
  const W = 128, H = 256, c = cv(W, H), x = c.getContext('2d'), R = mulberry(41);
  x.fillStyle = '#9a9a8c'; x.fillRect(0, 0, W, H);
  x.fillStyle = '#fbfbf3'; x.fillRect(7, 7, W - 14, H - 14);
  for (let i = 7; i < W - 7; i += 4) { x.fillStyle = 'rgba(180,180,165,.25)'; x.fillRect(i, 7, 1, H - 14); }
  for (let j = 7; j < H - 7; j += 4) { x.fillStyle = 'rgba(180,180,165,.25)'; x.fillRect(7, j, W - 14, 1); }
  const g1 = x.createLinearGradient(7, 0, W - 7, 0);
  g1.addColorStop(0, 'rgba(255,255,255,0)'); g1.addColorStop(.3, 'rgba(255,255,255,.5)'); g1.addColorStop(.36, 'rgba(255,255,255,0)');
  g1.addColorStop(.64, 'rgba(255,255,255,0)'); g1.addColorStop(.7, 'rgba(255,255,255,.5)'); g1.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g1; x.fillRect(7, 7, W - 14, H - 14);
  for (let i = 0; i < 2; i++) { x.fillStyle = 'rgba(60,55,40,.35)'; x.beginPath(); x.ellipse(15 + R() * (W - 30), 20 + R() * (H - 40), 2 + R() * 3, 1 + R() * 2, R() * 3, 0, 7); x.fill(); }
  return tex(c, { repeat: false });
}

// Classroom door: 0.9 × 2.1 m painted steel with a narrow wired-glass window (dark room behind). 360 × 840 px.
export function door({ seed = 3, glass = true } = {}) {
  const W = 360, H = 840, c = cv(W, H), x = c.getContext('2d'), R = mulberry(seed);
  x.fillStyle = '#8c9677'; x.fillRect(0, 0, W, H);
  grain(x, W, H, 9000, 0.07, R, ['#6d7759', '#a6af92']);
  x.fillStyle = 'rgba(30,35,22,.5)'; x.fillRect(0, 0, W, 3); x.fillRect(0, 0, 3, H); x.fillRect(W - 3, 0, 3, H);
  if (glass) {
    const gx = 60, gy = 110, gw = 70, gh = 300;
    x.fillStyle = '#4e5540'; x.fillRect(gx - 8, gy - 8, gw + 16, gh + 16);
    const g = x.createLinearGradient(gx, gy, gx + gw, gy + gh); g.addColorStop(0, '#11140f'); g.addColorStop(1, '#070806');
    x.fillStyle = g; x.fillRect(gx, gy, gw, gh);
    x.strokeStyle = 'rgba(150,160,140,.35)'; x.lineWidth = 1;
    for (let k = -gh; k < gw + gh; k += 14) { x.beginPath(); x.moveTo(gx + k, gy); x.lineTo(gx + k + gh, gy + gh); x.moveTo(gx + k + gh, gy); x.lineTo(gx + k, gy + gh); x.save(); x.rect(gx, gy, gw, gh); x.clip(); x.stroke(); x.restore(); }
    x.fillStyle = 'rgba(255,255,255,.06)'; x.beginPath(); x.moveTo(gx, gy); x.lineTo(gx + 26, gy); x.lineTo(gx, gy + 120); x.fill();
  }
  // kick plate + handle
  x.fillStyle = '#6e735f'; x.fillRect(10, H - 90, W - 20, 70);
  x.fillStyle = '#b4b6a8'; x.fillRect(W - 62, 410, 40, 14); x.fillStyle = '#4b4d42'; x.fillRect(W - 50, 400, 16, 34);
  return tex(c, { repeat: false });
}

// Room number plate
export function plate(num) {
  const W = 240, H = 120, c = cv(W, H), x = c.getContext('2d');
  x.fillStyle = '#2e3329'; x.fillRect(0, 0, W, H);
  x.fillStyle = '#d9dccf'; x.font = "700 78px 'IBM Plex Sans Condensed'"; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(num, W / 2, H / 2 + 4);
  return tex(c, { repeat: false });
}

// IN SESSION lamp face: red diffuser with letters; drawn white-on-red so it can be driven hot
export function lampFace() {
  const W = 480, H = 140, c = cv(W, H), x = c.getContext('2d');
  x.fillStyle = '#ff2a14'; x.fillRect(0, 0, W, H);
  x.fillStyle = '#ffd9cc'; x.font = "700 82px 'IBM Plex Sans Condensed'"; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText('IN SESSION', W / 2, H / 2 + 4);
  return tex(c, { repeat: false });
}

// Rules notice, US letter (0.216 × 0.279 m), 1080 × 1395 px. Large type: it must read through the tape.
export const RULES = ['Do not run. You are not late.', 'Questions in writing only.', 'No answers are given here.'];
function wrap(x, text, maxW) {
  const words = text.split(' '), lines = []; let cur = '';
  for (const w of words) { const t = cur ? cur + ' ' + w : w; if (x.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }
  if (cur) lines.push(cur); return lines;
}
export const NOTICE_LAYOUT = [];   // y (0..1 from the top) of each rule's first line, for placing sticky notes
export function notice({ age = 0.6, seed = 5 } = {}) {
  const W = 1080, H = 1395, c = cv(W, H), x = c.getContext('2d'), R = mulberry(seed);
  x.fillStyle = '#efe8cf'; x.fillRect(0, 0, W, H);
  const eg = x.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.75);
  eg.addColorStop(0, 'rgba(0,0,0,0)'); eg.addColorStop(1, `rgba(150,125,60,${0.15 + age * 0.2})`);
  x.fillStyle = eg; x.fillRect(0, 0, W, H);
  grain(x, W, H, 30000, 0.06, R, ['#8c7c55', '#fff9e6']);
  const ink = '#1c1b17', M = 80;
  x.fillStyle = ink; x.textBaseline = 'alphabetic';
  x.font = "700 32px 'IBM Plex Sans Condensed'"; x.fillText('EVENING WING', M, 112);
  const f = 'FORM EC-1 (REV. 3)'; x.fillText(f, W - M - x.measureText(f).width, 112);
  x.fillRect(M, 132, W - 2 * M, 5);
  x.font = "700 132px 'IBM Plex Sans Condensed'"; x.fillText('EVENING', M, 290); x.fillText('COURSE', M, 412);
  x.fillRect(M, 452, W - 2 * M, 3);
  let y = 560; NOTICE_LAYOUT.length = 0;
  RULES.forEach((r, i) => {
    NOTICE_LAYOUT.push((y - 50) / H);
    x.font = "700 64px 'IBM Plex Sans'"; x.fillText(`${i + 1}.`, M, y);
    x.font = "600 64px 'IBM Plex Sans'";
    for (const ln of wrap(x, r, W - 2 * M - 100)) { x.fillText(ln, M + 100, y); y += 80; }
    y += 70;
  });
  x.fillRect(M, H - 160, W - 2 * M, 2);
  x.font = "400 40px 'IBM Plex Sans'"; x.fillStyle = '#3a362d';
  x.fillText('— The Office', M, H - 92);
  for (let i = 0; i < 90; i++) { x.fillStyle = `rgba(30,30,30,${R() * 0.25})`; x.fillRect(R() * W, R() * H, 1 + R() * 3, 1 + R() * 2); }
  x.fillStyle = 'rgba(0,0,0,.05)'; x.fillRect(0, H * 0.5, W, 3); x.fillStyle = 'rgba(255,255,255,.25)'; x.fillRect(0, H * 0.5 + 3, W, 2);
  return tex(c, { repeat: false, aniso: 16 });
}

// Sticky note in marker handwriting. size in px (square); lines = array of strings; big = font px
export function sticky(lines, { seed = 1, big = 92, color = '#f2e27a', ink = '#1d2a6b', tilt = 0 } = {}) {
  const S = 512, c = cv(S, S), x = c.getContext('2d'), R = mulberry(seed);
  x.fillStyle = color; x.fillRect(0, 0, S, S);
  const g = x.createLinearGradient(0, 0, 0, S); g.addColorStop(0, 'rgba(120,100,0,.18)'); g.addColorStop(.12, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(255,255,255,.08)');
  x.fillStyle = g; x.fillRect(0, 0, S, S);
  grain(x, S, S, 5000, 0.05, R, ['#b8a640', '#fff6b0']);
  x.save(); x.translate(S / 2, S / 2); x.rotate(tilt);
  x.fillStyle = ink; x.textAlign = 'center'; x.textBaseline = 'middle';
  const lh = big * 1.02, y0 = -(lines.length - 1) * lh / 2;
  lines.forEach((ln, i) => {
    const small = ln.startsWith('(') || ln.endsWith(')');
    x.font = `${small ? 600 : 700} ${small ? big * .74 : big}px 'Caveat'`;
    x.fillText(ln, (R() - .5) * 8, y0 + i * lh + (R() - .5) * 6);
  });
  x.restore();
  return tex(c, { repeat: false, aniso: 16 });
}
