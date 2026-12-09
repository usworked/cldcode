// Outside sets: the street, the train, the office (+ floor insert), three doors, his face, the rooftop at sunset,
// the river at the door, the city at night.
import { Ref, paintRef } from '../engine/plate.js';
import { KNIFE, BRUSH, DAB } from '../engine/impasto.js';
import { P, E, RR, lin, rad, lerp, hash } from './common.js';

const finish = (R, w, h, o) => ({ ref: R, strokes: paintRef(R, o), w, h });

// ---------------------------------------------------------------- the street, grey morning (he runs right to left)
export const ST = { w: 4800, h: 1100, ground: 1010, H: 470 };
export function buildStreet() {
  const R = new Ref(ST.w, ST.h, .5);
  // tall ground-floor shopfronts seen at eye level; only the sills of the first floor show at the top
  const facades = ['#8a5a48', '#c4b8a4', '#9a6a52', '#8c8e94', '#a07058', '#bcb2a0', '#84584a'];
  const signs = ['#2f4a44', '#5a2e2c', '#2c3a5a', '#4a4030', '#3a3a3e'];
  let x = -60, k = 0;
  while (x < ST.w + 60) {
    const w = 560 + hash(k * 3.1) * 220, col = facades[k % facades.length];
    R.fill(c => c.rect(x, 0, w, 880), col, { dir: 90, maxR: 30, group: 'fac' + k, jit: .08 });
    for (let j = 0; j < 2; j++) { const wx = x + 60 + j * (w - 120) / 2 + 20, ww = (w - 120) / 2 - 40; R.fill(c => c.rect(wx - 10, -40, ww + 20, 110), '#e0dace', { dir: 90, maxR: 6, group: `wf${k}${j}` }); R.fill(c => c.rect(wx, -40, ww, 96), '#2e343c', { dir: 90, maxR: 8, group: `wg${k}${j}` }); }
    R.fill(c => c.rect(x - 4, 92, w + 8, 18), '#d8d2c6', { dir: 0, maxR: 5, group: 'corn' + k });
    R.fill(c => c.rect(x + 20, 120, w - 40, 110), signs[k % signs.length], { dir: 0, maxR: 12, group: 'sign' + k });
    R.fill(c => c.rect(x + 60, 150, w * .45, 18), '#d8c8a0', { dir: 0, maxR: 4, group: 'signt' + k });
    const lit = k % 3 === 1;
    R.fill(c => c.rect(x + 40, 250, w - 80, 610), lin(0, 250, 0, 860, lit ? [[0, '#e0b068'], [1, '#8a6038']] : [[0, '#46505a'], [.5, '#343c44'], [1, '#262a30']]), { dir: 90, maxR: 18, group: 'shop' + k });
    if (lit) for (let i = 0; i < 3; i++) R.fill(c => c.rect(x + 90 + i * (w - 160) / 3, 560, (w - 160) / 3 - 30, 120), '#5a3a26', { maxR: 6, group: `tb${k}${i}` });
    R.fill(c => { c.rect(x + 36, 246, w - 72, 12); c.rect(x + w * .62, 250, 14, 610); c.rect(x + 36, 850, w - 72, 14); }, '#1c1e22', { maxR: 4, group: 'shopf' + k });
    R.fill(c => c.rect(x + w * .66, 330, w * .22, 530), lit ? '#3a2a20' : '#1e2226', { dir: 90, maxR: 8, group: 'door' + k });
    // reflections of the window glass on the wet pavement: broken horizontal dabs
    for (let i = 0; i < 9; i++) R.fill(c => c.rect(x + 60 + hash(k * 9 + i) * (w - 160), 900 + i * 20 + hash(i * 3 + k) * 10, 40 + hash(k + i * 7) * 90, 6), lit ? '#b89868' : '#8a929c', { dir: 0, maxR: 3, group: 'pave' });
    x += w; k++;
  }
  R.fill(c => c.rect(0, 880, ST.w, 220), lin(0, 880, 0, 1100, [[0, '#7c8088'], [.4, '#5e6268'], [1, '#4a4e54']]), { dir: 0, maxR: 26, group: 'pave', jit: .07 });
  for (let i = 0; i < 26; i++) R.line(c => { c.moveTo(i * 150, 882); c.lineTo(i * 150 - 50, 1100); }, '#4a4c52', 4, { maxR: 2.5, group: 'pave' });
  R.line(c => { c.moveTo(0, 965); c.lineTo(ST.w, 965); }, '#4a4c52', 4, { maxR: 2.5, group: 'pave' });
  for (let i = 0; i < 90; i++) { const rx = hash(i * 1.7) * ST.w, ry = 890 + hash(i * 2.3) * 200; R.fill(c => c.rect(rx, ry, 30 + hash(i) * 60, 5), '#8a8e96', { dir: 0, maxR: 3, group: 'pave' }); }
  // lamp posts (their heads above the frame) and a bus shelter
  for (let i = 0; i < 6; i++) { const lx = 420 + i * 640; R.fill(c => c.rect(lx - 12, -20, 24, 1010), lin(lx - 12, 0, lx + 12, 0, [[0, '#3a3c42'], [1, '#1c1e22']]), { dir: 90, maxR: 5, group: 'lamp' + i }); R.fill(c => c.rect(lx - 20, 960, 40, 40), '#1c1e22', { maxR: 5, group: 'lampb' + i }); }
  R.fill(c => c.rect(1950, 380, 560, 20), '#2a2c30', { maxR: 4, group: 'bus' });
  R.fill(c => c.rect(1960, 400, 540, 590), 'rgb(150,166,176)', { dir: 90, maxR: 16, group: 'busg' });
  R.fill(c => c.rect(2120, 460, 220, 330), '#c8b890', { dir: 90, maxR: 10, group: 'ad' });
  for (const bx of [1955, 2495]) R.fill(c => c.rect(bx, 380, 12, 620), '#2a2c30', { maxR: 3, group: 'busp' + bx });
  return finish(R, ST.w, ST.h, { R: [36, 18, 9, 4.5], T: 12, seed: 81, app: x => (ST.w - x) / ST.w * .4 });
}

// ---------------------------------------------------------------- the train carriage (side elevation, inside)
export const TR = { w: 2400, h: 1100, ground: 1010, H: 640 };
export function buildTrain() {
  const R = new Ref(TR.w, TR.h, .55);
  R.fill(c => c.rect(0, 0, TR.w, 150), lin(0, 0, 0, 150, [[0, '#d8dade'], [1, '#b8bcc2']]), { dir: 0, maxR: 30, group: 'ceil' });
  R.fill(c => c.rect(0, 60, TR.w, 30), '#f4f2e8', { dir: 0, maxR: 8, group: 'lightstrip' });
  R.fill(c => c.rect(0, 150, TR.w, 660), lin(0, 150, 0, 810, [[0, '#c8ccd2'], [1, '#9aa0a8']]), { dir: 90, maxR: 34, group: 'wall' });
  for (let i = 0; i < 4; i++) {
    const wx = 90 + i * 600;
    R.fill(c => c.roundRect(wx - 14, 236, 488, 348, 46), '#7a8088', { dir: 0, maxR: 8, group: 'wfr' + i });
    R.fill(c => c.roundRect(wx, 250, 460, 320, 40), lin(0, 250, 0, 570, [[0, '#1a1e26'], [1, '#0e1016']]), { dir: 0, maxR: 16, group: 'win' + i });
  }
  // seats: moquette backs and cushions
  R.fill(c => c.rect(0, 640, TR.w, 190), lin(0, 640, 0, 830, [[0, '#3c4a78'], [1, '#2a3458']]), { dir: 90, maxR: 18, group: 'seat' });
  for (let i = 0; i < 60; i++) R.fill(E(hash(i * 3.3) * TR.w, 660 + hash(i * 1.9) * 160, 8, 5), '#c8a040', { maxR: 3, group: 'seat' });
  R.fill(c => c.rect(0, 820, TR.w, 60), '#2a3050', { dir: 0, maxR: 10, group: 'cush' });
  R.fill(c => c.rect(0, 880, TR.w, 220), lin(0, 880, 0, 1100, [[0, '#5a5c62'], [1, '#3e4046']]), { dir: 0, maxR: 24, group: 'floor' });
  for (let i = 0; i < 5; i++) R.fill(c => c.rect(400 + i * 520, 120, 16, 900), lin(400 + i * 520, 0, 416 + i * 520, 0, [[0, '#e8c850'], [1, '#a08020']]), { dir: 90, maxR: 5, group: 'pole' + i });
  R.fill(c => c.rect(0, 180, TR.w, 16), '#c8ccd0', { dir: 0, maxR: 4, group: 'rail' });
  return finish(R, TR.w, TR.h, { R: [32, 16, 8, 4], T: 12, seed: 82 });
}

// ---------------------------------------------------------------- the office: tall arched windows, desks, a glass meeting room
export const OF = { w: 2200, h: 1240, ground: 1090, H: 380, desk: [800, 1190], deskTop: 925, sitX: 1010, door: [1720, 1880], clock: [1330, 210], win: [[330, 140, 270, 520], [740, 140, 270, 520]] };
export function buildOffice() {
  const R = new Ref(OF.w, OF.h, .55);
  R.fill(c => c.rect(0, 0, OF.w, 720), lin(0, 0, OF.w, 0, [[0, '#d6cfc4'], [.5, '#c8c0b4'], [1, '#aaa296']]), { dir: 90, maxR: 40, group: 'wall', jit: .07 });
  for (let r = 0; r < 18; r++) R.line(c => { c.moveTo(0, 40 + r * 38); c.lineTo(OF.w, 40 + r * 38); }, '#bab2a6', 4, { maxR: 2, group: 'wall' });
  for (const [x, y, w, h] of OF.win) {
    const arch = c => { c.moveTo(x, y + h); c.lineTo(x, y + w / 2); c.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); c.lineTo(x + w, y + h); c.closePath(); };
    R.fill(c => { c.moveTo(x - 20, y + h + 20); c.lineTo(x - 20, y + w / 2); c.arc(x + w / 2, y + w / 2, w / 2 + 20, Math.PI, 0); c.lineTo(x + w + 20, y + h + 20); c.closePath(); }, '#3a3c40', { dir: 90, maxR: 6, group: 'wfr' + x });
    R.fill(arch, lin(0, y, 0, y + h, [[0, '#e8ecf0'], [.7, '#d0d8e0'], [1, '#b8c0c8']]), { dir: 90, maxR: 16, group: 'wgl' + x, detail: 1.3 });
    R.fill(c => { c.rect(x + w / 2 - 5, y, 10, h); for (let k = 1; k < 4; k++) c.rect(x, y + w / 2 + k * (h - w / 2) / 4 - 4, w, 8); }, '#3a3c40', { maxR: 3, group: 'wmu' + x });
  }
  // floor: pale boards in perspective
  R.fill(c => c.rect(0, 720, OF.w, OF.h - 720), lin(0, 720, 0, OF.h, [[0, '#9a8c7a'], [1, '#7a6c5c']]), { dir: { fn: (x, y) => Math.atan2(y - 300, x - 1100) }, maxR: 30, group: 'floor', jit: .06 });
  for (let k = -14; k <= 14; k++) R.line(c => { c.moveTo(1100 + k * 60, 720); c.lineTo(1100 + k * 160, OF.h); }, '#6e604e', 3, { maxR: 2, group: 'floor' });
  R.fill(c => c.rect(0, 700, OF.w, 22), '#5a5048', { dir: 0, maxR: 6, group: 'skirt' });
  // far desks + monitors
  for (let i = 0; i < 4; i++) {
    const dx = 160 + i * 380;
    R.fill(c => c.rect(dx, 760, 300, 14), '#e8e6e0', { dir: 0, maxR: 5, group: 'fd' + i });
    R.fill(c => { c.rect(dx + 10, 774, 8, 80); c.rect(dx + 282, 774, 8, 80); }, '#5a5a60', { maxR: 3, group: 'fdl' + i });
    R.fill(c => c.rect(dx + 100, 690, 110, 70), '#1e2026', { maxR: 5, group: 'fm' + i });
  }
  // his desk (near row)
  const [d0, d1] = OF.desk, dt = OF.deskTop;
  R.fill(c => c.rect(d0, dt, d1 - d0, 22), '#f0eee8', { dir: 0, maxR: 7, group: 'desk' });
  R.fill(c => { c.rect(d0 + 20, dt + 22, 14, OF.ground - dt - 22); c.rect(d1 - 34, dt + 22, 14, OF.ground - dt - 22); }, '#4a4a50', { maxR: 4, group: 'deskl' });
  R.fill(c => c.rect(d0 + 60, dt - 170, 220, 140), '#16181e', { dir: 0, maxR: 7, group: 'mon' });
  R.fill(c => c.rect(d0 + 160, dt - 30, 20, 30), '#3a3a40', { maxR: 3, group: 'monst' });
  R.fill(c => c.rect(d0 + 80, dt - 158, 180, 116), '#4a5a6e', { dir: 0, maxR: 6, group: 'monsc' });
  R.fill(c => c.rect(d0 + 320, dt - 8, 70, 10), '#2a2a30', { maxR: 3, group: 'phone' });
  R.fill(E(d1 - 100, dt - 40, 40, 40), '#4a6a4a', { maxR: 6, group: 'plant' }); R.fill(c => c.rect(d1 - 125, dt - 20, 50, 20), '#8a5a3a', { maxR: 4, group: 'pot' });
  // glass meeting room on the right
  const [m0, m1] = OF.door;
  R.fill(c => c.rect(1600, 200, 600, 900), lin(1600, 0, 2200, 0, [[0, '#b8c4c8'], [1, '#9aa8ae']]), { dir: 90, maxR: 26, group: 'glass', detail: 1.5 });
  R.fill(c => { c.rect(1600, 200, 14, 900); c.rect(1600, 200, 600, 14); c.rect(m0 - 8, 200, 12, 900); c.rect(m1, 200, 12, 900); }, '#3a3c42', { maxR: 4, group: 'gfr' });
  R.fill(c => c.rect(1960, 780, 220, 18), '#e0ddd6', { maxR: 5, group: 'mt' });
  // wall clock face (hands are drawn live)
  R.fill(E(OF.clock[0], OF.clock[1], 58, 58), '#2a2a2e', { maxR: 6, group: 'clk' });
  R.fill(E(OF.clock[0], OF.clock[1], 48, 48), '#f2efe8', { maxR: 6, group: 'clkf' });
  return finish(R, OF.w, OF.h, { R: [34, 17, 8.5, 4.2], T: 12, seed: 83 });
}
// light patch on the office floor (window arch projected): k = 0 noon .. 1 late afternoon
export function officePatch(k) {
  const x0 = lerp(1300, 1420, k), len = lerp(260, 520, k), y0 = 975, y1 = 1120, skew = lerp(60, 200, k);
  return { far: [[x0, y0], [x0 + 190, y0]], near: [[x0 + skew, y1], [x0 + skew + 190 + len * .25, y1]], len };
}

// ---------------------------------------------------------------- floor-level insert: the light on the floor (the shoe is live)
export const FL = { w: 2200, h: 1240, floor: 560 };
export function buildFloor() {
  const R = new Ref(FL.w, FL.h, .5);
  R.fill(c => c.rect(0, 0, FL.w, FL.floor), lin(0, 0, 0, FL.floor, [[0, '#c8c0b4'], [1, '#a89e92']]), { dir: 90, maxR: 50, group: 'wall' });
  R.fill(c => c.rect(0, FL.floor - 50, FL.w, 50), '#5a5048', { dir: 0, maxR: 8, group: 'skirt' });
  R.fill(c => c.rect(0, FL.floor, FL.w, FL.h - FL.floor), lin(0, FL.floor, 0, FL.h, [[0, '#8a7c6a'], [1, '#a89884']]), { dir: { fn: (x, y) => Math.atan2(y + 400, x - 1100) }, maxR: 40, group: 'floor' });
  for (let k = -10; k <= 10; k++) R.line(c => { c.moveTo(1100 + k * 40, FL.floor); c.lineTo(1100 + k * 320, FL.h); }, '#6e604e', 5, { maxR: 2.5, group: 'floor' });
  // desk legs and a chair base in the background
  R.fill(c => { c.rect(300, 80, 40, 520); c.rect(1500, 60, 40, 540); }, '#3a3a40', { dir: 90, maxR: 10, group: 'legs' });
  R.fill(c => { c.moveTo(1800, 560); c.lineTo(2050, 520); c.lineTo(2060, 540); c.lineTo(1810, 590); c.closePath(); c.rect(1920, 300, 30, 240); }, '#26262c', { maxR: 8, group: 'chair' });
  return finish(R, FL.w, FL.h, { R: [40, 20, 10, 5], T: 12, seed: 84 });
}

// ---------------------------------------------------------------- three doors (the slabs are live)
export const DR = { w: 2000, h: 1130 };
export function buildDoorOffice() {
  const R = new Ref(DR.w, DR.h, .5);
  R.fill(c => c.rect(0, 0, DR.w, DR.h), lin(0, 0, DR.w, 0, [[0, '#a8a29a'], [1, '#8a847c']]), { dir: 90, maxR: 50, group: 'wall' });
  R.fill(c => c.rect(0, 1000, DR.w, 130), '#5a524a', { dir: 0, maxR: 20, group: 'floor' });
  R.fill(c => c.rect(680, 100, 600, 920), '#3a3530', { dir: 90, maxR: 10, group: 'frame' });
  R.fill(c => c.rect(710, 130, 540, 890), lin(0, 130, 0, 1020, [[0, '#d8ccb0'], [1, '#9a8c70']]), { dir: 90, maxR: 24, group: 'inside' });
  R.fill(c => c.rect(900, 640, 400, 30), '#6a5a48', { maxR: 6, group: 'table' });
  return finish(R, DR.w, DR.h, { R: [40, 20, 10, 5], T: 12, seed: 85 });
}
export function buildDoorLift() {
  const R = new Ref(DR.w, DR.h, .5);
  R.fill(c => c.rect(0, 0, DR.w, DR.h), lin(0, 0, 0, DR.h, [[0, '#6a6c72'], [1, '#4a4c52']]), { dir: 0, maxR: 50, group: 'wall' });
  R.fill(c => c.rect(600, 110, 760, 930), lin(600, 0, 1360, 0, [[0, '#9a9ca2'], [.5, '#d0d2d6'], [1, '#8a8c92']]), { dir: 90, maxR: 14, group: 'surround' });
  R.fill(c => c.rect(640, 150, 680, 890), lin(0, 150, 0, 1040, [[0, '#c8a878'], [1, '#7a5a3a']]), { dir: 90, maxR: 22, group: 'car' });
  R.fill(c => c.rect(880, 300, 200, 500), '#a8b0b8', { dir: 90, maxR: 12, group: 'mirror' });
  R.fill(c => c.rect(900, 40, 160, 50), '#1a1a1e', { maxR: 6, group: 'ind' });
  R.fill(c => c.rect(950, 52, 60, 26), '#e88a3a', { maxR: 4, group: 'indn' });
  R.fill(c => c.rect(0, 1040, DR.w, 90), '#3a3a40', { dir: 0, maxR: 16, group: 'floor' });
  return finish(R, DR.w, DR.h, { R: [40, 20, 10, 5], T: 12, seed: 86 });
}
export function buildDoorTrain() {
  const R = new Ref(DR.w, DR.h, .5);
  R.fill(c => c.rect(0, 0, DR.w, 960), lin(0, 0, 0, 960, [[0, '#4a4e58'], [1, '#30343c']]), { dir: 0, maxR: 40, group: 'body' });
  R.fill(c => c.rect(0, 520, DR.w, 70), '#c8c0a8', { dir: 0, maxR: 12, group: 'band' });
  for (const wx of [80, 1460]) R.fill(c => c.roundRect(wx, 200, 420, 260, 30), '#1a1e26', { dir: 0, maxR: 12, group: 'w' + wx });
  R.fill(c => c.rect(660, 120, 640, 860), lin(0, 120, 0, 980, [[0, '#e8e4d8'], [1, '#a8a090']]), { dir: 90, maxR: 20, group: 'inside' });
  R.fill(c => { c.rect(840, 120, 16, 860); c.rect(1100, 120, 16, 860); }, '#d8b840', { maxR: 4, group: 'poles' });
  R.fill(c => c.rect(0, 980, DR.w, 150), '#6a6a6e', { dir: 0, maxR: 20, group: 'plat' });
  R.fill(c => c.rect(0, 1000, DR.w, 26), '#d8c040', { dir: 0, maxR: 6, group: 'line' });
  return finish(R, DR.w, DR.h, { R: [40, 20, 10, 5], T: 12, seed: 87 });
}

// ---------------------------------------------------------------- his face in profile (looking left, toward the low sun)
export const FC = { w: 2100, h: 1180, eye: [925, 482], rim: [[955, 236], [890, 300], [872, 380], [882, 440], [897, 470], [858, 530], [814, 594], [850, 616], [872, 620], [866, 650], [884, 668], [872, 690], [872, 735], [892, 762], [930, 815]] };
export function buildFace() {
  const R = new Ref(FC.w, FC.h, .8);
  // background: office out of focus, a warm window glow at the left edge
  R.fill(c => c.rect(0, 0, FC.w, FC.h), lin(0, 0, FC.w, 0, [[0, '#e8c48a'], [.25, '#a8a094'], [.7, '#8a867e'], [1, '#6a6660']]), { dir: 90, maxR: 60, group: 'bg', detail: 2 });
  R.fill(c => c.rect(1500, 700, 600, 30), '#d8d4cc', { dir: 0, maxR: 30, group: 'bg2' });
  // jacket and shoulders
  R.fill(c => { c.moveTo(600, 1180); c.bezierCurveTo(640, 980, 860, 900, 1040, 880); c.bezierCurveTo(1300, 860, 1560, 920, 1720, 1180); c.closePath(); }, lin(600, 0, 1720, 0, [[0, '#6a7458'], [.4, '#4a5440'], [1, '#2e3428']]), { dir: 100, maxR: 30, group: 'jacket' });
  R.fill(c => { c.moveTo(930, 900); c.lineTo(1040, 880); c.lineTo(1000, 1060); c.closePath(); }, '#d8d0bc', { dir: 80, maxR: 10, group: 'shirt' });
  // neck
  R.fill(c => { c.moveTo(980, 760); c.lineTo(1220, 700); c.lineTo(1260, 900); c.lineTo(1010, 930); c.closePath(); }, lin(980, 0, 1260, 0, [[0, '#a06c48'], [1, '#6a4430']]), { dir: 80, maxR: 16, group: 'neck' });
  // the face
  R.fill(c => { c.moveTo(960, 230); c.bezierCurveTo(890, 262, 870, 360, 880, 440); c.lineTo(896, 470); c.bezierCurveTo(870, 520, 832, 560, 812, 596); c.bezierCurveTo(822, 612, 850, 616, 872, 618); c.lineTo(866, 650); c.lineTo(884, 668); c.lineTo(872, 690); c.bezierCurveTo(870, 722, 876, 746, 892, 762); c.lineTo(1010, 800); c.lineTo(1190, 710); c.lineTo(1260, 520); c.lineTo(1210, 270); c.closePath(); },
    lin(820, 0, 1260, 0, [[0, '#d09a6c'], [.35, '#ac7650'], [1, '#7a4e34']]), { dir: 'edge', maxR: 14, group: 'face', detail: .8 });
  // cheek plane and the shadow under the cheekbone
  R.tint(c => { c.ellipse(1010, 560, 110, 80, -.3, 0, 7); }, 'rgba(120,70,46,.45)');
  // beard (short), moustache
  R.fill(c => { c.moveTo(1170, 520); c.lineTo(1215, 650); c.bezierCurveTo(1150, 790, 1010, 850, 912, 822); c.bezierCurveTo(884, 800, 874, 770, 880, 742); c.lineTo(902, 702); c.bezierCurveTo(960, 722, 1050, 700, 1110, 630); c.closePath(); }, lin(880, 0, 1215, 0, [[0, '#3a2a22'], [1, '#1c1410']]), { dir: 'edge', maxR: 10, group: 'beard' });
  R.fill(c => { c.moveTo(868, 624); c.bezierCurveTo(900, 618, 940, 626, 960, 650); c.lineTo(950, 662); c.bezierCurveTo(920, 650, 890, 642, 870, 642); c.closePath(); }, '#241812', { maxR: 6, group: 'must' });
  // ear
  R.fill(E(1205, 500, 42, 70, .1), lin(1160, 0, 1250, 0, [[0, '#8a5a3e'], [1, '#6a4230']]), { maxR: 8, group: 'ear' });
  // hair: cap from the hairline over the crown to the nape
  R.fill(c => { c.moveTo(955, 236); c.bezierCurveTo(1020, 150, 1260, 140, 1350, 260); c.bezierCurveTo(1400, 360, 1370, 520, 1300, 600); c.lineTo(1240, 590); c.bezierCurveTo(1250, 470, 1220, 400, 1160, 380); c.bezierCurveTo(1100, 330, 1020, 320, 975, 300); c.closePath(); }, lin(950, 150, 1380, 500, [[0, '#3a2c26'], [.5, '#1e1612'], [1, '#141010']]), { dir: 'edge', maxR: 12, group: 'hair' });
  // eye (half closed, looking down) and brow
  R.fill(c => { c.moveTo(902, 478); c.quadraticCurveTo(930, 466, 958, 480); c.quadraticCurveTo(930, 494, 902, 478); c.closePath(); }, '#2a1a14', { maxR: 4, group: 'eye' });
  R.fill(c => { c.moveTo(898, 472); c.quadraticCurveTo(930, 455, 962, 474); c.lineTo(960, 480); c.quadraticCurveTo(930, 466, 900, 478); c.closePath(); }, '#9a6444', { maxR: 4, group: 'lid' });
  R.fill(c => { c.moveTo(886, 436); c.quadraticCurveTo(940, 414, 1000, 432); c.lineTo(996, 448); c.quadraticCurveTo(940, 434, 890, 452); c.closePath(); }, '#1e1410', { maxR: 5, group: 'brow' });
  return finish(R, FC.w, FC.h, { R: [36, 18, 9, 4.5, 2.4], T: 11, seed: 88 });
}

// ---------------------------------------------------------------- rooftop at sunset: sky (colour) / city + roof (grey); the sun is live between them
export const RF = { w: 2400, h: 1300, ground: 1170, H: 420, sunX: 1980, horizon: 770, minaret: 1780 };
export function buildRoofSky() {
  const R = new Ref(RF.w, RF.h, .45);
  R.fill(c => c.rect(0, 0, RF.w, 900), lin(0, 0, 0, 880, [[0, '#2a285a'], [.28, '#6a3468'], [.52, '#c8464a'], [.74, '#f0863a'], [.9, '#f8c25e'], [1, '#fbe0a0']]), { dir: -3, fallback: -3, maxR: 50, group: 'sky', jit: .08, detail: 2.2, aj: .25 });
  const cloud = (x, y, w, h, col, und) => R.fill(c => { c.ellipse(x, y, w, h, 0, 0, 7); c.ellipse(x - w * .5, y + h * .3, w * .55, h * .6, 0, 0, 7); c.ellipse(x + w * .55, y + h * .2, w * .5, h * .7, 0, 0, 7); }, lin(0, y - h, 0, y + h, [[0, col], [.65, col], [1, und]]), { dir: -3, fallback: -3, maxR: 30, group: 'sky', detail: 1.5, aj: .25 });
  cloud(500, 200, 380, 46, '#5a3a6a', '#e87a6a'); cloud(1500, 150, 460, 52, '#58386a', '#f08a6a'); cloud(1100, 420, 300, 30, '#a04a5a', '#f8b070'); cloud(2100, 360, 280, 34, '#a8505a', '#f8b878'); cloud(300, 560, 240, 22, '#c86450', '#fcc880');
  return finish(R, RF.w, RF.h, { R: [44, 22, 11, 5.5], T: 12, seed: 91, app: (x, y) => y / 900 * .9 });
}
export function buildRoofCity() {
  const R = new Ref(RF.w, RF.h, .5), hz = RF.horizon;
  // far skyline (violet) with one minaret and its dome
  const far = [[0, hz], [0, 640]]; let x = 0, k = 0; while (x < RF.w) { const h = 590 + hash(k * 2.7) * 120; far.push([x, h], [x + 90 + hash(k) * 160, h]); x += 90 + hash(k) * 160 + 20; k++; } far.push([RF.w, 640], [RF.w, hz]);
  R.fill(P(far), '#5a3e62', { dir: 0, maxR: 16, group: 'far' });
  const m = RF.minaret;
  R.fill(c => c.rect(m - 17, 420, 34, 360), '#3e2a48', { dir: 90, maxR: 6, group: 'min' });
  R.fill(c => c.rect(m - 30, 520, 60, 18), '#3e2a48', { maxR: 4, group: 'min' });
  R.fill(P([[m - 20, 422], [m, 360], [m + 20, 422]]), '#3e2a48', { maxR: 4, group: 'min' });
  R.fill(c => { c.moveTo(m - 170, 700); c.bezierCurveTo(m - 170, 610, m - 40, 600, m - 40, 700); c.closePath(); }, '#3e2a48', { maxR: 6, group: 'min' });
  R.fill(c => c.rect(m - 180, 690, 150, 90), '#3e2a48', { maxR: 6, group: 'min' });
  // near skyline (darker), with lit windows
  const near = [[0, 860], [0, 720]]; x = 0; k = 0; while (x < RF.w) { const h = 700 + hash(k * 4.3 + 1) * 90; near.push([x, h], [x + 120 + hash(k * 3) * 200, h]); x += 120 + hash(k * 3) * 200; k++; } near.push([RF.w, 720], [RF.w, 860]);
  R.fill(P(near), '#2e2434', { dir: 0, maxR: 16, group: 'near' });
  for (let i = 0; i < 40; i++) R.fill(c => c.rect(hash(i * 1.3) * RF.w, 760 + hash(i * 2.1) * 80, 12, 14), '#f0b860', { maxR: 3, group: 'lw' + i });
  // the roof: parapet, tar floor, a bench, plant pots
  R.fill(c => c.rect(0, 860, RF.w, 110), lin(0, 860, 0, 970, [[0, '#7a4a40'], [1, '#4a2e2a']]), { dir: 0, maxR: 20, group: 'parapet' });
  R.fill(c => c.rect(0, 850, RF.w, 20), '#9a8a80', { dir: 0, maxR: 6, group: 'cope' });
  R.fill(c => c.rect(0, 970, RF.w, 330), lin(0, 970, 0, 1300, [[0, '#4a3c40'], [1, '#2a2226']]), { dir: 0, maxR: 30, group: 'floor' });
  R.fill(c => { c.rect(420, 1010, 380, 26); c.rect(440, 1036, 14, 110); c.rect(766, 1036, 14, 110); }, '#6a4a34', { dir: 0, maxR: 6, group: 'bench' });
  for (const px of [180, 2200]) { R.fill(c => c.rect(px - 50, 1060, 100, 90), '#8a4a30', { maxR: 6, group: 'pot' + px }); R.fill(E(px, 1020, 90, 70), '#3a5a3a', { maxR: 10, group: 'pl' + px }); }
  return finish(R, RF.w, RF.h, { R: [40, 20, 10, 5], T: 12, seed: 92 });
}

// ---------------------------------------------------------------- the river at the door (tall; the camera tilts down)
export const RV = { w: 1920, h: 2000, door: [760, 1160], doorTop: 780, sill: 1460, water: 1650 };
export function buildRiver() {
  const R = new Ref(RV.w, RV.h, .5);
  R.fill(c => c.rect(0, 0, RV.w, 700), lin(0, 0, 0, 700, [[0, '#6a8ab8'], [.5, '#e8b89a'], [1, '#f8dca8']]), { dir: -4, fallback: -4, maxR: 50, group: 'sky', detail: 1.8 });
  R.fill(c => { c.ellipse(500, 260, 300, 40, 0, 0, 7); c.ellipse(1400, 180, 380, 46, 0, 0, 7); }, '#f4d4c0', { dir: -4, maxR: 30, group: 'sky', detail: 1.6 });
  // a lime-washed wall, warm in the low sun
  R.fill(c => c.rect(0, 620, RV.w, 900), lin(0, 620, RV.w, 1500, [[0, '#f2e6d0'], [.6, '#e0ccae'], [1, '#c0a888']]), { dir: 88, maxR: 40, group: 'wall', jit: .06 });
  R.fill(c => c.rect(0, 600, RV.w, 30), '#c8b494', { dir: 0, maxR: 10, group: 'cope' });
  // arched doorway, one leaf open: golden light inside
  const [d0, d1] = RV.door, dw = d1 - d0, dt = RV.doorTop;
  const arch = (pad) => c => { c.moveTo(d0 - pad, RV.sill); c.lineTo(d0 - pad, dt + dw / 2); c.arc(d0 + dw / 2, dt + dw / 2, dw / 2 + pad, Math.PI, 0); c.lineTo(d1 + pad, RV.sill); c.closePath(); };
  R.fill(arch(40), '#b89870', { dir: 90, maxR: 10, group: 'archst' });
  R.fill(arch(0), rad(d0 + dw * .6, 1200, 40, 500, [[0, '#fff0c0'], [.6, '#f4c468'], [1, '#c88a3a']]), { dir: 90, maxR: 16, group: 'inside' });
  R.fill(c => { c.moveTo(d0, RV.sill); c.lineTo(d0, dt + dw / 2); c.lineTo(d0 + dw * .42, dt + 20); c.lineTo(d0 + dw * .42, RV.sill + 10); c.closePath(); }, lin(d0, 0, d0 + dw * .42, 0, [[0, '#4a2a18'], [1, '#7a4a2a']]), { dir: 90, maxR: 10, group: 'leaf' });
  for (let i = 0; i < 4; i++) for (let j = 0; j < 7; j++) R.fill(E(d0 + 30 + i * 40, dt + 220 + j * 90, 7, 7), '#2a1a10', { maxR: 2, group: 'stud' });
  // the bank, then five stone steps down to the water
  R.fill(c => c.rect(0, 1500, RV.w, 150), lin(0, 1500, 0, 1650, [[0, '#9a8a70'], [1, '#6a5a48']]), { dir: 0, maxR: 20, group: 'bank' });
  for (let i = 0; i < 5; i++) { const y = RV.sill + i * 38, w = dw + 120 + i * 90; R.fill(c => c.rect(d0 + dw / 2 - w / 2, y, w, 40), lin(0, y, 0, y + 40, [[0, '#e8d8b8'], [1, '#a89878']]), { dir: 0, maxR: 8, group: 'step' + i }); R.fill(c => c.rect(d0 + dw / 2 - w / 2, y + 34, w, 6), '#6a5a44', { maxR: 2, group: 'stepl' + i }); }
  // the river
  R.fill(c => c.rect(0, RV.water, RV.w, RV.h - RV.water), lin(0, RV.water, 0, RV.h, [[0, '#4a8a8a'], [.5, '#2a6a74'], [1, '#1a4a58']]), { dir: 0, maxR: 30, group: 'river' });
  // reeds at the sides
  for (let i = 0; i < 16; i++) { const rx = i < 8 ? 40 + i * 28 : RV.w - 260 + (i - 8) * 28; R.line(c => { c.moveTo(rx, 1700); c.quadraticCurveTo(rx + 10, 1560, rx + 30 * Math.sin(i), 1440 + hash(i) * 60); }, '#5a7a3a', 9, { maxR: 3, group: 'reed' + i }); }
  return finish(R, RV.w, RV.h, { R: [40, 20, 10, 5], T: 12, seed: 93, app: (x, y) => y / RV.h * .5 });
}

// ---------------------------------------------------------------- the city at night from above; colour returns from his window outward
export const CN = { w: 2600, h: 1460, home: [1300, 730] };
export function buildCity() {
  const R = new Ref(CN.w, CN.h, .45);
  R.fill(c => c.rect(0, 0, CN.w, CN.h), '#14161e', { dir: -20, maxR: 50, group: 'ground' });
  const rot = -.33, cs = Math.cos(rot), sn = Math.sin(rot), T = (x, y) => [CN.w / 2 + x * cs - y * sn, CN.h / 2 + x * sn + y * cs];
  const quad = (x, y, w, h) => P([T(x, y), T(x + w, y), T(x + w, y + h), T(x, y + h)]);
  // streets: lamp-lit bands
  for (let i = -6; i <= 6; i++) R.fill(quad(-2000, i * 260 - 22, 4000, 44), '#3a3226', { dir: rot * 57.3, maxR: 10, group: 'street' });
  for (let j = -8; j <= 8; j++) R.fill(quad(j * 330 - 18, -2000, 36, 4000), '#3a3226', { dir: rot * 57.3 + 90, maxR: 10, group: 'street' });
  const roofs = ['#6a3a30', '#4a4250', '#7a4632', '#3c4254', '#5e3a34'], md = n => ((n % 5) + 5) % 5;
  for (let i = -6; i < 6; i++) for (let j = -8; j < 8; j++) {
    const bx = j * 330 + 30, by = i * 260 + 34, n = 2 + Math.floor(hash(i * 7 + j * 3) * 3);
    for (let r = 0; r < n; r++) {
      const hw = (270) / n, x = bx + r * hw, col = roofs[md(i * 3 + j * 7 + r)];
      R.fill(quad(x + 4, by, hw - 8, 90), col, { dir: rot * 57.3 + 90, maxR: 8, group: `r${i}_${j}_${r}a` });
      R.fill(quad(x + 4, by + 90, hw - 8, 100), roofs[md(i + j * 2 + r + 2)], { dir: rot * 57.3 + 90, maxR: 8, group: `r${i}_${j}_${r}b` });
      R.fill(quad(x + 4, by + 190, hw - 8, 22), '#2a2224', { maxR: 4, group: `r${i}_${j}_${r}c` });
      for (let w = 0; w < 2; w++) if (hash(i * 13 + j * 7 + r * 3 + w) > .45) R.fill(quad(x + 14 + w * (hw - 40) * .6, by + 194, 12, 12), '#f4c060', { maxR: 2, group: `w${i}_${j}_${r}_${w}` });
    }
  }
  // lamps along the streets
  for (let i = -6; i <= 6; i++) for (let j = -8; j <= 8; j++) { const [lx, ly] = T(j * 330, i * 260); R.fill(E(lx, ly, 10, 10), '#ffd890', { maxR: 3, group: `l${i}_${j}` }); }
  // a river curving through the city (the film's title, seen from above), with two bridges
  const rp = c => { c.moveTo(-100, 1150); c.bezierCurveTo(500, 900, 800, 1250, 1300, 1020); c.bezierCurveTo(1800, 790, 2100, 1100, 2700, 880); };
  R.line(rp, '#1e3a4a', 150, { dir: 'edge', maxR: 14, group: 'river' });
  R.line(c => { c.save(); c.translate(0, -10); rp(c); c.restore(); }, '#2e5a6a', 60, { dir: 'edge', maxR: 10, group: 'river' });
  for (let i = 0; i < 26; i++) { const u = i / 26, bx = -100 + u * 2800, by = 1150 - u * 270 + Math.sin(u * 9) * 90; R.fill(c => c.rect(bx, by - 4, 50 + hash(i) * 40, 8), '#e8c070', { dir: 0, maxR: 3, group: 'river' }); }
  for (const bx of [760, 1900]) R.fill(c => { c.save(); c.translate(bx, bx < 1000 ? 1120 : 960); c.rotate(-.33 + 1.57); c.rect(-200, -24, 400, 48); c.restore(); }, '#5a5048', { dir: 0, maxR: 8, group: 'bridge' + bx });
  // trees in a few blocks
  for (let i = 0; i < 70; i++) { const tx = hash(i * 5.1) * CN.w, ty = hash(i * 3.7) * CN.h; R.fill(E(tx, ty, 26, 26), '#1e3424', { maxR: 6, group: 'tree' + i }); }
  // his window: one bright square at the centre
  R.fill(E(CN.home[0], CN.home[1], 22, 22), '#fff0c0', { maxR: 4, group: 'home' });
  return finish(R, CN.w, CN.h, { R: [36, 18, 9, 4.5], T: 12, seed: 94, rev: (x, y) => Math.hypot(x - CN.home[0], y - CN.home[1]) / 650, app: (x, y) => Math.hypot(x - CN.home[0], y - CN.home[1]) / 1500 * .5 });
}
