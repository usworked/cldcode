// Every painted set of FIVE DOORS as a flat, value-planned reference illustration (Ref.fill), which
// paintRef() turns into palette-knife strokes. Colours are the COLOUR version; the grey world is
// the same strokes drawn with grey: 1. Units are output pixels at camera zoom 1.
import { KNIFE, BRUSH, DAB } from '../engine/impasto.js';
import { P, E, RR, REC, lin, rad, lerp, hash } from './util.js';

// ---------- shared pieces
function skyline(R, y0, x0, x1, { seed = 1, col = '#3a3450', col2 = '#2c2840', group = 'city', domes = [], minarets = [], scale = 1 } = {}) {
  // rooftops: blocks of varying heights
  let x = x0, i = 0;
  while (x < x1) {
    const w = (60 + hash(seed + i) * 140) * scale, h = (40 + hash(seed + i * 3.1) * 120) * scale;
    R.fill(P([[x, y0 - h], [x + w, y0 - h], [x + w, y0 + 4], [x, y0 + 4]]), i % 2 ? col : col2, { dir: 90, maxR: 14 * scale, group, detail: .8 });
    if (hash(seed + i * 7) > .55) R.fill(REC(x + w * .2, y0 - h - 14 * scale, 10 * scale, 14 * scale), col2, { dir: 90, maxR: 5, group });
    x += w; i++;
  }
  for (const [dx, r, c] of domes) {
    R.fill(c2 => { c2.moveTo(dx - r, y0 - r * .9); c2.ellipse(dx, y0 - r * .9, r, r * 1.05, 0, Math.PI, 0); c2.lineTo(dx + r, y0 + 4); c2.lineTo(dx - r, y0 + 4); c2.closePath(); }, c || col, { dir: { radial: [dx, y0 - r * .9] , off: 90 }, maxR: 10 * scale, group: group + 'd' + dx, detail: .7 });
    R.fill(REC(dx - 2 * scale, y0 - r * 2.15, 4 * scale, r * .3), c || col, { dir: 90, maxR: 3, group: group + 'd' + dx });
  }
  for (const [mx, h, c] of minarets) {
    const w = 18 * scale;
    R.fill(P([[mx - w / 2, y0 + 4], [mx - w / 2, y0 - h], [mx - w * .75, y0 - h - 6 * scale], [mx + w * .75, y0 - h - 6 * scale], [mx + w / 2, y0 - h], [mx + w / 2, y0 + 4]]), c || col, { dir: 90, maxR: 5 * scale, group: group + 'm' + mx });
    R.fill(P([[mx - w * .4, y0 - h - 6 * scale], [mx, y0 - h - 46 * scale], [mx + w * .4, y0 - h - 6 * scale]]), c || col, { dir: 90, maxR: 4 * scale, group: group + 'm' + mx });
  }
}
function boards(R, y0, y1, x0, x1, { n = 9, cols = ['#6b4a32', '#5e4029', '#74513a'], vp = null, group = 'floor', maxR = 22 } = {}) {
  for (let i = 0; i < n; i++) {
    const a = i / n, b = (i + 1) / n;
    const yA = lerp(y0, y1, a * a), yB = lerp(y0, y1, b * b);
    R.fill(P([[x0, yA], [x1, yA], [x1, yB + 1], [x0, yB + 1]]), cols[i % cols.length], { dir: 0, fallback: 0, maxR: maxR * (.4 + b * .6), group, aj: .2, jit: .08 });
  }
}

// ============ A · ECU eye in the dark (S01)
export const EYE = { w: 2112, h: 1188, eye: [1080, 560] };
export function drawEye(R) {
  const [ex, ey] = EYE.eye;
  R.fill(REC(0, 0, EYE.w, EYE.h), '#07080c', { dir: 30, maxR: 60, group: 'bg', detail: 3 });
  // face: cheek, brow and nose bridge, lit cold blue from below (the phone)
  R.fill(c => { c.ellipse(1060, 760, 1150, 640, -.08, 0, 7); }, rad(1080, 980, 80, 900, [[0, '#7a96b8'], [.35, '#4a6486'], [.7, '#1c2636'], [1, '#0a0d14']]), { dir: { radial: [1080, 1100] }, maxR: 40, group: 'skin', detail: .9 });
  R.fill(c => { c.ellipse(1100, 300, 900, 150, -.05, 0, 7); }, lin(0, 180, 0, 420, [[0, '#0b0d12'], [1, '#2a3446']]), { dir: -4, maxR: 26, group: 'brow' });
  R.line(c => { c.moveTo(700, 380); c.quadraticCurveTo(1080, 300, 1480, 410); }, '#0c0a0c', 46, { dir: 'edge', maxR: 10, group: 'browh', fallback: -6 });
  // nose bridge at the left edge
  R.fill(c => { c.moveTo(300, 200); c.quadraticCurveTo(420, 600, 330, 1188); c.lineTo(0, 1188); c.lineTo(0, 200); }, lin(0, 0, 400, 0, [[0, '#0a0d12'], [1, '#33435c']]), { dir: 80, maxR: 24, group: 'nose' });
  // eye socket shadow, then the eye
  R.fill(E(ex, ey, 360, 190), lin(0, ey - 190, 0, ey + 190, [[0, '#0e1118'], [1, '#3a4c66']]), { dir: 0, maxR: 16, group: 'sock' });
  R.fill(c => { c.moveTo(ex - 280, ey + 10); c.quadraticCurveTo(ex - 40, ey - 150, ex + 290, ey - 10); c.quadraticCurveTo(ex + 20, ey + 140, ex - 280, ey + 10); }, lin(0, ey - 120, 0, ey + 120, [[0, '#566a84'], [1, '#a8bed6']]), { dir: 0, maxR: 10, group: 'white', detail: .7 });
  R.fill(E(ex + 10, ey + 4, 112, 112), rad(ex + 10, ey + 30, 10, 112, [[0, '#4a3424'], [.6, '#2c1c12'], [1, '#120c08']]), { dir: { radial: [ex + 10, ey + 4], off: 90 }, maxR: 8, group: 'iris', detail: .6 });
  R.fill(E(ex + 10, ey + 4, 48, 48), '#050404', { dir: 0, maxR: 6, group: 'pupil' });
  R.fill(E(ex + 48, ey + 40, 22, 14), '#dff0ff', { dir: 0, maxR: 4, group: 'glint', detail: .3 });     // the phone, reflected
  R.line(c => { c.moveTo(ex - 290, ey + 6); c.quadraticCurveTo(ex - 40, ey - 168, ex + 300, ey - 14); }, '#08070a', 26, { dir: 'edge', maxR: 6, group: 'lash', fallback: 0 });
  R.line(c => { c.moveTo(ex - 270, ey + 22); c.quadraticCurveTo(ex + 20, ey + 150, ex + 290, ey); }, '#6e86a6', 14, { dir: 'edge', maxR: 5, group: 'lid2', fallback: 0 });
}

// ============ B · the phone on the floor, overhead (S02, S05, S21 insert reuse)
export const PHONE = { w: 2112, h: 1188, at: [1100, 610], ang: -.16, pw: 300, ph: 600 };
export function drawPhoneFloor(R) {
  // floorboards running diagonally
  for (let i = -4; i < 16; i++) {
    const x = i * 170;
    R.fill(P([[x, -60], [x + 170, -60], [x + 170 - 340, 1250], [x - 340, 1250]]), ['#5a3e2a', '#4e3422', '#634632', '#553a27'][(i + 8) % 4], { dir: 104, fallback: 104, maxR: 24, group: 'board' + (i & 1), aj: .15 });
  }
  // mattress + blanket spilling in from the top left
  R.fill(c => { c.moveTo(-40, -40); c.lineTo(980, -40); c.quadraticCurveTo(900, 200, 760, 300); c.quadraticCurveTo(520, 460, 200, 420); c.quadraticCurveTo(40, 400, -40, 520); c.closePath(); }, lin(0, 0, 900, 500, [[0, '#c8c0b4'], [1, '#8c8478']]), { dir: { fn: (x, y) => Math.atan2(y - 600, x + 200) + Math.PI / 2 }, maxR: 30, group: 'blanket' });
  R.line(c => { c.moveTo(80, 120); c.quadraticCurveTo(400, 250, 700, 140); }, '#7a7268', 18, { dir: 'edge', maxR: 6, group: 'fold' });
  R.line(c => { c.moveTo(150, 330); c.quadraticCurveTo(450, 360, 640, 260); }, '#6c645a', 14, { dir: 'edge', maxR: 5, group: 'fold2' });
  // a book and the phone's shadow
  R.fill(c => { c.save(); c.translate(1650, 300); c.rotate(.3); c.rect(-170, -120, 340, 240); c.restore(); }, '#3c4a52', { dir: 17, maxR: 12, group: 'book' });
  R.fill(c => { c.save(); c.translate(1650, 300); c.rotate(.3); c.rect(-170, 90, 340, 30); c.restore(); }, '#d8d0bc', { dir: 17, maxR: 5, group: 'pages' });
  const [x, y] = PHONE.at;
  R.fill(c => { c.save(); c.translate(x + 26, y + 30); c.rotate(PHONE.ang); c.roundRect(-PHONE.pw / 2 - 10, -PHONE.ph / 2 - 10, PHONE.pw + 20, PHONE.ph + 20, 50); c.restore(); }, '#24180f', { dir: 0, maxR: 12, group: 'shadow' });
}

// ============ D · the bedroom, wide and low (S04 grey dawn, S18 night colour wave, S21 dawn colour)
export const ROOM = { w: 2112, h: 1188, floorY: 770, mat: [1640, 975], bedHead: [560, 650], lamp: [1300, 560], phone: [1000, 905] };
export function drawRoom(R) {
  const fy = ROOM.floorY;
  // back wall: warm lamp-lit plaster, falling off to the corners
  R.fill(REC(0, 0, 2112, fy + 6), rad(1300, 520, 40, 1300, [[0, '#d8a06a'], [.3, '#a8784e'], [.7, '#5c4434'], [1, '#2e2420']]), { dir: 90, fallback: 90, maxR: 40, group: 'wall', detail: 1.6, aj: .5 });
  // left wall in perspective
  R.fill(P([[0, -20], [330, 60], [330, fy], [0, fy + 120]]), lin(0, 0, 330, 0, [[0, '#2a201c'], [1, '#4a382c']]), { dir: 100, maxR: 30, group: 'lwall' });
  // window (night / dawn sky) with its frame
  R.fill(REC(1500, 150, 400, 440), '#3a2a20', { dir: 90, maxR: 10, group: 'wframe' });
  R.fill(REC(1525, 175, 350, 390), lin(0, 175, 0, 565, [[0, '#1a2244'], [.6, '#2c3a66'], [1, '#56608a']]), { dir: -8, maxR: 16, group: 'wsky', detail: 1.5 });
  skyline(R, 565, 1525, 1875, { seed: 4, col: '#141a30', col2: '#1a2038', group: 'wcity', domes: [[1700, 34]], minarets: [[1790, 120]], scale: .8 });
  R.fill(REC(1693, 175, 14, 390), '#3a2a20', { dir: 90, maxR: 4, group: 'wbar' });
  R.fill(REC(1525, 365, 350, 12), '#3a2a20', { dir: 0, maxR: 4, group: 'wbar' });
  R.fill(REC(1480, 585, 440, 28), '#6a4a34', { dir: 0, maxR: 8, group: 'sill' });
  // a framed calligraphy-free picture: just a small landscape, and a shelf
  R.fill(REC(760, 250, 260, 180), '#2e2218', { dir: 0, maxR: 8, group: 'pic' });
  R.fill(REC(780, 270, 220, 140), lin(0, 270, 0, 410, [[0, '#8aa0a8'], [1, '#b69468']]), { dir: 0, maxR: 8, group: 'picin' });
  // floor
  boards(R, fy, 1188, 0, 2112, { n: 8, cols: ['#5e402a', '#6a4a30', '#563a26'] });
  R.fill(E(1300, 980, 900, 200), rad(1300, 980, 20, 900, [[0, '#8a6040'], [1, '#5a3c28']]), { dir: 0, maxR: 22, group: 'floor', detail: 1.4 });
  // bed: headboard, mattress, pillow (the blanket and sleeper are painted live)
  R.fill(RR(400, 520, 90, 300, 14), '#4a3020', { dir: 90, maxR: 12, group: 'head' });
  R.fill(P([[470, 690], [1260, 690], [1300, 760], [1300, 880], [440, 880], [440, 760]]), lin(0, 690, 0, 880, [[0, '#d6c8b0'], [.4, '#b8a88e'], [1, '#6e604c']]), { dir: 0, maxR: 22, group: 'bed' });
  R.fill(P([[440, 880], [1300, 880], [1300, 900], [440, 900]]), '#3a2a1e', { dir: 0, maxR: 6, group: 'bedfoot' });
  R.fill(E(570, 690, 110, 40), lin(0, 650, 0, 730, [[0, '#f0e6d4'], [1, '#b4a690']]), { dir: 0, maxR: 10, group: 'pillow' });
  // bedside table + lamp
  R.fill(REC(1320, 700, 130, 170), '#4c3424', { dir: 90, maxR: 10, group: 'table' });
  R.fill(REC(1312, 692, 146, 16), '#6a4a32', { dir: 0, maxR: 5, group: 'ttop' });
  R.fill(REC(1378, 600, 14, 92), '#2c2420', { dir: 90, maxR: 4, group: 'lstem' });
  R.fill(P([[1330, 600], [1440, 600], [1415, 520], [1355, 520]]), lin(0, 520, 0, 600, [[0, '#f8d8a0'], [1, '#e8a860']]), { dir: 90, maxR: 8, group: 'shade', detail: .6 });
  // a rug edge and a low stack of books by the wall
  R.fill(REC(140, 640, 110, 130), '#3a4a44', { dir: 90, maxR: 10, group: 'books' });
  R.fill(REC(130, 620, 130, 26), '#6a3a2c', { dir: 0, maxR: 6, group: 'books2' });
}

// ============ E · sunrise through the window (S06): locked frame, the light is the actor
export const WIN = { w: 2112, h: 1188, sky: [520, 120, 1240, 640], sunX: 1210, roofY: 600, floorY: 900, mat: [1830, 990] };
export function drawWindow(R) {
  const [sx, sy, sw, sh] = WIN.sky;
  R.fill(REC(0, 0, 2112, 1188), lin(0, 0, 0, 1188, [[0, '#4a3c34'], [.75, '#3a2e28'], [1, '#2a201c']]), { dir: 90, maxR: 44, group: 'wall', detail: 1.6 });
  R.fill(REC(sx - 40, sy - 40, sw + 80, sh + 80), '#5a4232', { dir: 90, maxR: 12, group: 'frame' });
  R.fill(REC(sx, sy, sw, sh), lin(0, sy, 0, sy + sh, [[0, '#6a82a8'], [.55, '#c8a48c'], [.8, '#f0c890'], [1, '#f8dca8']]), { dir: -5, fallback: -5, maxR: 30, group: 'sky', detail: 1.8, aj: .3 });
  skyline(R, WIN.roofY, sx, sx + sw, { seed: 9, col: '#4a4058', col2: '#3e3650', group: 'city', domes: [[sx + 300, 60], [sx + 940, 44]], minarets: [[sx + 410, 230], [sx + 1040, 180]], scale: 1.1 });
  R.fill(REC(sx, WIN.roofY, sw, sh - (WIN.roofY - sy)), '#2e2a3a', { dir: 0, maxR: 14, group: 'near' });
  R.fill(REC(sx + sw / 2 - 12, sy, 24, sh), '#5a4232', { dir: 90, maxR: 5, group: 'mull' });
  R.fill(REC(sx, sy + sh * .45, sw, 18), '#5a4232', { dir: 0, maxR: 5, group: 'mull' });
  R.fill(REC(sx - 70, sy + sh + 30, sw + 140, 40), '#7a5a40', { dir: 0, maxR: 8, group: 'sill' });
  boards(R, WIN.floorY, 1188, 0, 2112, { n: 5, cols: ['#4e3624', '#5a3e2a'] });
  // curtain on the left
  R.fill(c => { c.moveTo(300, 60); c.quadraticCurveTo(420, 400, 360, 900); c.lineTo(250, 900); c.quadraticCurveTo(300, 400, 220, 60); c.closePath(); }, lin(220, 0, 420, 0, [[0, '#3a3a4a'], [1, '#6a6a7a']]), { dir: 92, maxR: 14, group: 'curt' });
}

// ============ F · the city at noon (S07): wide, harsh light
export const CITY = { w: 2700, h: 1188, hz: 520 };
export function drawCity(R) {
  const hz = CITY.hz;
  R.fill(REC(0, 0, 2700, hz + 20), lin(0, 0, 0, hz, [[0, '#9ab4cc'], [1, '#e4e8e4']]), { dir: -3, maxR: 44, group: 'sky', detail: 2.4 });
  // pavement under everything, then the road between the kerbs
  R.fill(REC(0, hz + 20, 2700, 1188 - hz - 20), lin(0, hz, 0, 1188, [[0, '#c8c0b4'], [1, '#8a847c']]), { dir: 0, maxR: 30, group: 'pave', detail: 1.2 });
  R.fill(P([[620, 1188], [2080, 1188], [1480, hz + 40], [1220, hz + 40]]), lin(0, hz, 0, 1188, [[0, '#a09a90'], [1, '#5a5650']]), { dir: 0, maxR: 30, group: 'road', detail: 1.2 });
  R.fill(P([[1344, hz + 40], [1356, hz + 40], [1380, 1188], [1320, 1188]]), '#e8e4d8', { dir: 90, maxR: 6, group: 'line' });
  // buildings both sides in perspective toward a vanishing point
  const vp = [1350, hz];
  const facade = (xs, top, col, col2, side, g) => {
    const xe = lerp(xs, vp[0], .55), ye = hz + 30;
    R.fill(P([[xs, top], [xe, lerp(top, vp[1] - 60, .55)], [xe, ye], [xs, lerp(1188, ye, 0) * 0 + (side ? 760 : 760)]]), lin(xs, 0, xe, 0, [[0, col], [1, col2]]), { dir: side ? 8 : -8, maxR: 26, group: g, detail: 1.1 });
    for (let k = 0; k < 9; k++) { const u = k / 9 * .5 + .03; for (let r = 0; r < 3; r++) { const x = lerp(xs, vp[0], u), y0 = lerp(top, vp[1] - 60, u) + 40 + r * lerp(150, 40, u), s = lerp(70, 14, u); R.fill(REC(x - s * .3, y0, s * .6, s), '#2a2c34', { dir: 90, maxR: 6, group: g + 'w' }); } }
  };
  facade(-40, -60, '#e8dcc4', '#b8ac98', 0, 'bl');
  facade(2740, -40, '#a89c8c', '#d4c8b2', 1, 'br');
  // tram wires
  R.line(c => { c.moveTo(0, 120); c.lineTo(1350, 380); c.lineTo(2700, 100); }, '#2a2a30', 5, { dir: 'edge', maxR: 3, group: 'wire' });
  skyline(R, hz + 40, 1250, 1450, { seed: 21, col: '#b4b6bc', col2: '#a8aab4', group: 'far', minarets: [[1380, 160]], domes: [[1310, 30]], scale: .6 });
}

// ============ G · the office desk (S08)
export const DESK = { w: 2112, h: 1188, seat: [880, 760], s: 640, phone: [1240, 700] };
export function drawDesk(R) {
  R.fill(REC(0, 0, 2112, 1188), lin(0, 0, 0, 1188, [[0, '#c4c8cc'], [1, '#8a8e94']]), { dir: 90, maxR: 44, group: 'wall', detail: 1.6 });
  // window with blinds: hard noon light in slats
  R.fill(REC(160, 80, 760, 560), '#e8eef2', { dir: 0, maxR: 20, group: 'win', detail: 1.5 });
  for (let i = 0; i < 14; i++) R.fill(REC(160, 92 + i * 40, 760, 14), '#8a9096', { dir: 0, maxR: 5, group: 'slat' });
  // shelves, a plant, the monitor (seen edge-on, glowing toward him)
  R.fill(REC(1500, 120, 520, 24), '#5a5048', { dir: 0, maxR: 6, group: 'shelf' });
  R.fill(REC(1540, 60, 60, 62), '#3a4a5a', { dir: 90, maxR: 6, group: 'binder' }); R.fill(REC(1610, 70, 50, 52), '#6a5a4a', { dir: 90, maxR: 6, group: 'binder2' });
  R.fill(P([[1320, 300], [1560, 250], [1560, 620], [1320, 600]]), lin(1320, 0, 1560, 0, [[0, '#cfe0ee'], [.15, '#3a4048'], [1, '#22262c']]), { dir: 90, maxR: 14, group: 'mon' });
  R.fill(REC(1420, 600, 40, 90), '#2a2e34', { dir: 90, maxR: 5, group: 'stand' });
  // desk
  R.fill(P([[600, 690], [2112, 690], [2112, 740], [600, 740]]), '#7a6450', { dir: 0, maxR: 12, group: 'desk' });
  R.fill(P([[600, 740], [2112, 740], [2112, 1188], [600, 1188]]), lin(0, 740, 0, 1188, [[0, '#4a3c30'], [1, '#2a221c']]), { dir: 0, maxR: 30, group: 'deskf' });
  R.fill(REC(1060, 668, 240, 24), '#3a3e44', { dir: 0, maxR: 5, group: 'kb' });
  R.fill(E(1700, 650, 50, 40), '#d8d0c0', { dir: 0, maxR: 8, group: 'mug' });
  // chair back
  R.fill(RR(560, 480, 110, 380, 30), '#2a2c32', { dir: 90, maxR: 14, group: 'chair' });
}

// ============ H · the wall clock (S09)
export const CLOCK = { w: 2112, h: 1188, c: [1056, 560], r: 330 };
export function drawClock(R) {
  const [cx, cy] = CLOCK.c, r = CLOCK.r;
  R.fill(REC(0, 0, 2112, 1188), lin(0, 0, 2112, 0, [[0, '#9a9690'], [1, '#c8c2b8']]), { dir: 90, maxR: 50, group: 'wall', detail: 1.8 });
  R.fill(E(cx + 18, cy + 26, r + 30, r + 30), '#5e5a54', { dir: 0, maxR: 20, group: 'shadow' });
  R.fill(E(cx, cy, r + 30, r + 30), '#2e2a28', { dir: { radial: [cx, cy], off: 90 }, maxR: 10, group: 'rim' });
  R.fill(E(cx, cy, r, r), rad(cx - 80, cy - 100, 20, r * 1.2, [[0, '#f4efe4'], [1, '#c8c0b0']]), { dir: { radial: [cx, cy], off: 90 }, maxR: 24, group: 'face', detail: 1.3 });
  for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2, l = k % 3 ? 26 : 52; R.fill(c => { c.save(); c.translate(cx + Math.sin(a) * (r - 40), cy - Math.cos(a) * (r - 40)); c.rotate(a); c.rect(-6, -l / 2, 12, l); c.restore(); }, '#2a2624', { dir: 90, maxR: 5, group: 'tick' + k }); }
}

// ============ I · in the car, over his shoulder (S10)
export const CAR = { w: 2112, h: 1188, dome: [1240, 420] };
export function drawCar(R) {
  // outside, through the windscreen: grey traffic in rain, the dome ahead
  R.fill(REC(0, 0, 2112, 700), lin(0, 0, 0, 700, [[0, '#7a7c86'], [1, '#9c9ca4']]), { dir: -2, maxR: 40, group: 'sky', detail: 2 });
  skyline(R, 520, 0, 2112, { seed: 33, col: '#5a5c66', col2: '#4e5058', group: 'city', scale: 1.2 });
  const [dx, dy] = CAR.dome;
  R.fill(c => { c.ellipse(dx, dy, 130, 140, 0, Math.PI, 0); c.lineTo(dx + 130, 530); c.lineTo(dx - 130, 530); c.closePath(); }, lin(dx - 130, 0, dx + 130, 0, [[0, '#3a8a6a'], [1, '#1e5a44']]), { dir: { radial: [dx, dy], off: 90 }, maxR: 12, group: 'dome', detail: .6 });
  R.fill(P([[dx + 230, 530], [dx + 230, 180], [dx + 215, 170], [dx + 255, 170], [dx + 240, 180], [dx + 240, 530]]), '#6a6a72', { dir: 90, maxR: 6, group: 'min' });
  R.fill(P([[dx + 222, 170], [dx + 235, 110], [dx + 248, 170]]), '#5a8a70', { dir: 90, maxR: 4, group: 'mintop' });
  R.fill(REC(0, 520, 2112, 200), lin(0, 520, 0, 720, [[0, '#4a4a52'], [1, '#2e2e36']]), { dir: 0, maxR: 24, group: 'road' });
  // cars ahead: dark backs
  for (const [x, y, w] of [[640, 560, 300], [1060, 545, 220], [1500, 575, 340]]) R.fill(RR(x - w / 2, y, w, w * .45, 18), '#26262c', { dir: 0, maxR: 12, group: 'car' + x });
  // the car's interior frame: roof, pillars, dashboard
  R.fill(c => { c.rect(0, 0, 2112, 90); c.moveTo(0, 0); c.lineTo(180, 0); c.lineTo(60, 760); c.lineTo(0, 760); c.closePath(); c.moveTo(2112, 0); c.lineTo(1930, 0); c.lineTo(2060, 760); c.lineTo(2112, 760); c.closePath(); }, '#16161a', { dir: 90, maxR: 20, group: 'frame' });
  R.fill(c => { c.moveTo(0, 700); c.quadraticCurveTo(1056, 620, 2112, 700); c.lineTo(2112, 1188); c.lineTo(0, 1188); c.closePath(); }, lin(0, 640, 0, 1188, [[0, '#2c2c32'], [1, '#121216']]), { dir: 0, maxR: 30, group: 'dash' });
  R.fill(RR(1420, 760, 180, 70, 10), '#0a0c0e', { dir: 0, maxR: 6, group: 'clock' });
}

// ============ J · the mosque gate (S11): from behind him, warm doorway in the rain
export const GATE = { w: 2112, h: 1188, door: [1056, 860], ground: 1000 };
export function drawGate(R) {
  R.fill(REC(0, 0, 2112, 1188), lin(0, 0, 0, 1000, [[0, '#2a2c36'], [1, '#4a4a52']]), { dir: 90, maxR: 44, group: 'wall', detail: 1.8 });
  // stone courses
  for (let r = 0; r < 9; r++) for (let k = 0; k < 9; k++) { const x = k * 250 + (r % 2) * 125 - 60, y = r * 100 + 20; if (x > 760 && x < 1300 && y > 180) continue; R.fill(REC(x + 6, y + 6, 238, 88), ['#3c3e48', '#44464e', '#383a44'][(r + k) % 3], { dir: 0, maxR: 20, group: 'stone' + ((r + k) % 2) }); }
  // arch doorway, warm light inside, lattice lamp
  R.fill(c => { c.moveTo(770, 860); c.lineTo(770, 420); c.quadraticCurveTo(770, 190, 1056, 140); c.quadraticCurveTo(1342, 190, 1342, 420); c.lineTo(1342, 860); c.closePath(); }, '#5a4a3a', { dir: 90, maxR: 14, group: 'archf' });
  R.fill(c => { c.moveTo(820, 860); c.lineTo(820, 430); c.quadraticCurveTo(820, 240, 1056, 200); c.quadraticCurveTo(1292, 240, 1292, 430); c.lineTo(1292, 860); c.closePath(); }, rad(1056, 520, 30, 520, [[0, '#fff0c8'], [.4, '#f0c888'], [1, '#b07a48']]), { dir: 90, maxR: 20, group: 'inside', detail: 1.2 });
  R.fill(E(1056, 380, 34, 48), '#ffe6a8', { dir: 90, maxR: 6, group: 'lamp' });
  // a carpet glimpse inside and the step
  R.fill(P([[860, 860], [1252, 860], [1200, 720], [912, 720]]), '#8a3a2a', { dir: 0, maxR: 10, group: 'carpet' });
  R.fill(REC(740, 860, 632, 40), '#6a6460', { dir: 0, maxR: 8, group: 'step' });
  // shoe rack on the right with a row of shoes
  R.fill(REC(1420, 760, 380, 160), '#3a2e26', { dir: 0, maxR: 10, group: 'rack' });
  for (let k = 0; k < 6; k++) { R.fill(E(1460 + k * 62, 790, 26, 12), ['#2a2420', '#5a4636', '#1e1e22'][k % 3], { dir: 0, maxR: 5, group: 'shoe' + k }); R.fill(E(1460 + k * 62, 870, 26, 12), ['#4a3a30', '#22201e', '#6a5444'][k % 3], { dir: 0, maxR: 5, group: 'shoeb' + k }); }
  // wet pavement with the doorway's reflection
  R.fill(REC(0, 900, 2112, 288), lin(0, 900, 0, 1188, [[0, '#4a4648'], [1, '#26262c']]), { dir: 0, maxR: 30, group: 'ground', detail: 1.3 });
  R.tint(REC(0, 900, 2112, 288), c => { const g = c.createLinearGradient(0, 900, 0, 1188); g.addColorStop(0, 'rgba(240,196,130,.7)'); g.addColorStop(1, 'rgba(240,196,130,0)'); return g; });
}

// ============ K · walking away down the wet street (S12) and running (S16) share a street plate
export const STREET = { w: 2800, h: 1188, ground: 940 };
export function drawStreet(R, { dusk = 0 } = {}) {
  const g = STREET.ground;
  R.fill(REC(0, 0, 2800, g), lin(0, 0, 0, g, dusk ? [[0, '#2a2a56'], [.6, '#8a5a7a'], [1, '#e89a6a']] : [[0, '#3a3c48'], [1, '#6a6a72']]), { dir: -4, maxR: 44, group: 'sky', detail: 2 });
  skyline(R, g - 120, -40, 2840, { seed: dusk ? 51 : 41, col: dusk ? '#2a2236' : '#30323c', col2: dusk ? '#221c2e' : '#2a2c34', group: 'city', domes: [[700, 70], [2100, 50]], minarets: [[560, 300], [2240, 220]], scale: 1.4 });
  // near building row, lit windows
  for (let k = 0; k < 7; k++) { const x = k * 420 - 40, h = 260 + hash(k * 5 + dusk) * 160; R.fill(REC(x, g - h, 400, h + 6), ['#3a3436', '#423a3a', '#363034'][k % 3], { dir: 90, maxR: 20, group: 'bld' + (k % 2) }); for (let w = 0; w < 3; w++) R.fill(REC(x + 60 + w * 110, g - h + 50, 50, 70), hash(k * 3 + w) > .5 ? '#e8b878' : '#2a2428', { dir: 90, maxR: 6, group: 'win' + k + w }); }
  R.fill(REC(0, g, 2800, 248), lin(0, g, 0, 1188, [[0, '#4a4246'], [1, '#22202a']]), { dir: 0, maxR: 28, group: 'ground', detail: 1.2 });
  for (const x of [300, 1100, 1900, 2600]) { R.fill(REC(x - 7, g - 420, 14, 420), '#1a181c', { dir: 90, maxR: 4, group: 'post' + x }); R.fill(E(x, g - 430, 30, 22), '#ffd898', { dir: 0, maxR: 6, group: 'lampl' + x }); }
}

// ============ L · the rooftop at sunset (S13): tall plate for the tilt-up from the puddle
export const ROOF = { w: 2112, h: 2100, hz: 900, ledge: 1120, sun: [640, 860], man: [1240, 1120] };
export function drawRoof(R) {
  const { hz, ledge } = ROOF;
  R.fill(REC(0, 0, 2112, hz + 40), lin(0, 0, 0, hz, [[0, '#2a2a5a'], [.35, '#6a4a7a'], [.65, '#d87a5a'], [.88, '#f8b060'], [1, '#ffd890']]), { dir: -3, fallback: -3, maxR: 44, group: 'sky', detail: 2.2, aj: .3 });
  R.fill(E(ROOF.sun[0], ROOF.sun[1], 90, 90), '#fff0c0', { dir: 0, maxR: 12, group: 'sun', detail: .5 });
  skyline(R, hz + 60, -20, 2140, { seed: 61, col: '#3a2440', col2: '#2e1e36', group: 'city', domes: [[300, 70], [1500, 95], [1850, 55]], minarets: [[420, 280], [1640, 340], [1700, 300]], scale: 1.2 });
  R.fill(REC(0, hz + 60, 2112, ledge - hz - 60), lin(0, hz, 0, ledge, [[0, '#2a1a2c'], [1, '#1a1220']]), { dir: 0, maxR: 26, group: 'lower' });
  for (let k = 0; k < 40; k++) R.fill(REC(hash(k) * 2100, hz + 100 + hash(k * 3) * (ledge - hz - 160), 14, 18), '#f8c070', { dir: 0, maxR: 4, group: 'lights' });
  // the ledge and the roof floor; a puddle mirrors the sky
  R.fill(REC(0, ledge, 2112, 40), '#4a3436', { dir: 0, maxR: 10, group: 'ledge' });
  R.fill(REC(0, ledge + 40, 2112, 2100 - ledge - 40), lin(0, ledge, 0, 2100, [[0, '#3a2a30'], [1, '#22181e']]), { dir: 0, maxR: 36, group: 'roof', detail: 1.4 });
  R.fill(E(1100, 1720, 620, 190), lin(0, 1530, 0, 1910, [[0, '#ffd890'], [.3, '#e88a5a'], [.7, '#6a4a7a'], [1, '#2a2a5a']]), { dir: 0, maxR: 22, group: 'puddle', detail: 1.1 });
  R.fill(E(ROOF.sun[0] + 120, 1590, 80, 26), '#fff0c0', { dir: 0, maxR: 8, group: 'sunr' });
}

// ============ M · the street from above (S14)
export const TOP = { w: 2700, h: 2700, c: [1350, 1350], old: [1350, 1420] };
export function drawTop(R) {
  R.fill(REC(0, 0, 2700, 2700), '#4a4448', { dir: 0, maxR: 50, group: 'asph', detail: 2 });
  // two pavements and a road between, crosswalk stripes
  R.fill(REC(0, 1100, 2700, 640), lin(0, 1100, 0, 1740, [[0, '#a8988a'], [1, '#8a7c70']]), { dir: 0, maxR: 30, group: 'pave', detail: 1.3 });
  for (let k = 0; k < 30; k++) R.fill(REC(k * 92, 1100, 6, 640), '#6e6258', { dir: 90, maxR: 3, group: 'joint' });
  R.fill(REC(0, 1080, 2700, 24), '#d8ccbc', { dir: 0, maxR: 6, group: 'kerb' }); R.fill(REC(0, 1736, 2700, 24), '#d8ccbc', { dir: 0, maxR: 6, group: 'kerb' });
  for (let k = 0; k < 9; k++) R.fill(REC(820 + k * 120, 300, 70, 760), '#e8e4dc', { dir: 90, maxR: 14, group: 'zebra' + k });
  // kiosk roofs and a tree from above
  R.fill(REC(260, 1180, 300, 220), '#7a3a2a', { dir: 30, maxR: 14, group: 'kiosk' });
  R.fill(E(2250, 1500, 220, 210), rad(2200, 1450, 20, 240, [[0, '#6a8a5a'], [1, '#2a4a2a']]), { dir: { radial: [2250, 1500], off: 90 }, maxR: 18, group: 'tree' });
  // the late sun throws long shadows across the pavement
  R.tint(REC(0, 0, 2700, 2700), lin(0, 0, 2700, 2700, [[0, 'rgba(255,170,90,.18)'], [1, 'rgba(40,20,60,.25)']]));
}

// ============ N · the face in profile, ECU (S15, S20). Facing left; light rakes in from the left
export const FACE = { w: 2112, h: 1188, eye: [820, 470] };
export function drawFace(R) {
  R.fill(REC(0, 0, 2112, 1188), lin(0, 0, 2112, 0, [[0, '#3a2234'], [1, '#120c16']]), { dir: 80, maxR: 50, group: 'bg', detail: 2.4 });
  // head mass: forehead, brow, nose, lips, beard, cheek, ear, hair
  R.fill(c => {
    c.moveTo(1100, -40); c.quadraticCurveTo(800, -20, 700, 200); c.quadraticCurveTo(690, 330, 660, 420);
    c.quadraticCurveTo(520, 560, 540, 620); c.quadraticCurveTo(600, 640, 640, 660);
    c.quadraticCurveTo(620, 720, 650, 760); c.quadraticCurveTo(630, 820, 680, 880);
    c.quadraticCurveTo(720, 1040, 980, 1100); c.lineTo(1500, 1188); c.lineTo(1700, 1188); c.lineTo(1700, -40); c.closePath();
  }, lin(560, 0, 1500, 0, [[0, '#f0a070'], [.25, '#c07850'], [.6, '#6a3a2c'], [1, '#2a1612']]), { dir: { fn: (x, y) => Math.atan2(y - 500, x - 1300) + Math.PI / 2 }, maxR: 26, group: 'skin', detail: .9 });
  R.fill(c => { c.moveTo(1700, -40); c.lineTo(1000, -40); c.quadraticCurveTo(880, 60, 900, 200); c.quadraticCurveTo(1100, 160, 1300, 320); c.quadraticCurveTo(1420, 560, 1360, 760); c.lineTo(1700, 900); c.closePath(); }, '#141010', { dir: 60, maxR: 20, group: 'hair' });
  R.fill(c => { c.moveTo(690, 700); c.quadraticCurveTo(640, 760, 680, 880); c.quadraticCurveTo(740, 1060, 1000, 1110); c.quadraticCurveTo(1200, 1060, 1260, 860); c.quadraticCurveTo(1100, 820, 980, 760); c.quadraticCurveTo(820, 700, 690, 700); }, '#1e1410', { dir: 80, maxR: 14, group: 'beard' });
  R.fill(E(1260, 560, 70, 110), lin(1190, 0, 1330, 0, [[0, '#8a4e36'], [1, '#3a2018']]), { dir: 90, maxR: 10, group: 'ear' });
  const [ex, ey] = FACE.eye;
  R.fill(c => { c.moveTo(ex - 70, ey + 6); c.quadraticCurveTo(ex - 20, ey - 30, ex + 60, ey - 10); c.quadraticCurveTo(ex + 10, ey + 34, ex - 70, ey + 6); }, '#e8d8c8', { dir: 0, maxR: 5, group: 'white' });
  R.fill(E(ex - 34, ey + 2, 22, 24), '#1a0e08', { dir: 0, maxR: 4, group: 'iris' });
  R.fill(E(ex - 42, ey - 4, 6, 6), '#fff0d0', { dir: 0, maxR: 2, group: 'glint' });
  R.line(c => { c.moveTo(ex - 90, ey - 70); c.quadraticCurveTo(ex, ey - 104, ex + 100, ey - 66); }, '#1a100c', 26, { dir: 'edge', maxR: 6, group: 'brow' });
  R.line(c => { c.moveTo(ex - 72, ey + 2); c.quadraticCurveTo(ex - 10, ey - 36, ex + 64, ey - 12); }, '#2a1812', 9, { dir: 'edge', maxR: 3, group: 'lash' });
  R.line(c => { c.moveTo(600, 655); c.quadraticCurveTo(630, 668, 662, 664); }, '#7a3a30', 12, { dir: 'edge', maxR: 3, group: 'lips' });
}

// ============ P · wudu: tap and basin (S17)
export const BASIN = { w: 2112, h: 1188, tap: [1056, 330], bowl: [1056, 820] };
export function drawBasin(R) {
  for (let r = 0; r < 6; r++) for (let k = 0; k < 10; k++) R.fill(REC(k * 220 - 50 + 4, r * 130 + 4, 212, 122), ['#8aa0a8', '#7a929a', '#94a8ae'][(r * 3 + k) % 3], { dir: 0, maxR: 22, group: 'tile' + ((r + k) % 2) });
  const [tx, ty] = BASIN.tap;
  R.fill(RR(tx - 60, 60, 120, 140, 20), lin(tx - 60, 0, tx + 60, 0, [[0, '#e0e4e8'], [.4, '#9aa0a8'], [1, '#4a5058']]), { dir: 90, maxR: 8, group: 'tapb' });
  R.fill(c => { c.moveTo(tx - 40, 180); c.lineTo(tx + 40, 180); c.quadraticCurveTo(tx + 50, ty, tx + 20, ty + 30); c.lineTo(tx - 20, ty + 30); c.quadraticCurveTo(tx - 30, 220, tx - 40, 180); }, lin(tx - 40, 0, tx + 40, 0, [[0, '#f0f2f4'], [.5, '#a8aeb4'], [1, '#5a6068']]), { dir: 90, maxR: 6, group: 'spout' });
  R.fill(c => { c.moveTo(260, 700); c.lineTo(1852, 700); c.quadraticCurveTo(1800, 1188, 1056, 1220); c.quadraticCurveTo(312, 1188, 260, 700); }, lin(0, 700, 0, 1188, [[0, '#f4f2ee'], [1, '#b8b4ac']]), { dir: 0, maxR: 26, group: 'bowl', detail: 1.2 });
  R.fill(E(1056, 760, 700, 70), lin(0, 690, 0, 830, [[0, '#a8a8a8'], [1, '#e0dcd6']]), { dir: 0, maxR: 16, group: 'bowlin' });
}

// ============ Q · the prayer wall, side view (S19)
export const PRAY = { w: 2112, h: 1188, ground: 900, man: [900, 900], s: 560, lamp: [300, 420] };
export function drawPray(R) {
  const g = PRAY.ground;
  R.fill(REC(0, 0, 2112, g + 6), rad(PRAY.lamp[0], PRAY.lamp[1], 30, 1700, [[0, '#f0c088'], [.3, '#b88050'], [.75, '#5a3a2c'], [1, '#2a1c18']]), { dir: 90, maxR: 44, group: 'wall', detail: 1.6, aj: .5 });
  R.fill(REC(1560, 160, 340, 420), '#2e2018', { dir: 90, maxR: 10, group: 'wf' });
  R.fill(REC(1580, 180, 300, 380), lin(0, 180, 0, 560, [[0, '#121a36'], [1, '#2a3460']]), { dir: -5, maxR: 14, group: 'wsky' });
  R.fill(E(1800, 260, 20, 20), '#f4ecd0', { dir: 0, maxR: 4, group: 'moon' });
  skyline(R, 560, 1580, 1880, { seed: 71, col: '#0e1224', col2: '#141a30', group: 'wcity', domes: [[1660, 30]], minarets: [[1740, 110]], scale: .7 });
  R.fill(REC(1720, 180, 12, 380), '#2e2018', { dir: 90, maxR: 4, group: 'wbar' });
  // a lamp on a low shelf, a few books
  R.fill(REC(160, 600, 360, 22), '#5a3e2a', { dir: 0, maxR: 6, group: 'shelf' });
  R.fill(REC(180, 520, 40, 80), '#6a2a24', { dir: 90, maxR: 6, group: 'bk1' }); R.fill(REC(226, 534, 34, 66), '#2a4a3a', { dir: 90, maxR: 6, group: 'bk2' }); R.fill(REC(266, 528, 30, 72), '#c8a060', { dir: 90, maxR: 6, group: 'bk3' });
  R.fill(REC(400, 470, 12, 130), '#2a2018', { dir: 90, maxR: 4, group: 'lst' });
  R.fill(P([[350, 470], [460, 470], [440, 380], [370, 380]]), lin(0, 380, 0, 470, [[0, '#fff0c8'], [1, '#f0b870']]), { dir: 90, maxR: 8, group: 'lshade', detail: .6 });
  boards(R, g, 1188, 0, 2112, { n: 5, cols: ['#5e402a', '#6a4a30'] });
}
