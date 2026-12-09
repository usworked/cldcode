// Home sets: the phone on the bed, the bedroom (dawn / night), the prayer mat (rolled, flat), the tap, the hands at the sink.
import { Ref, paintRef } from '../engine/plate.js';
import { KNIFE, BRUSH, DAB } from '../engine/impasto.js';
import { P, E, RR, lin, rad, lerp, hash } from './common.js';

const deg = d => d * Math.PI / 180;

// ---------------------------------------------------------------- phone on the bed (top-down insert)
export const PH = { w: 2100, h: 1200, cx: 1050, cy: 600, rot: -.09, pw: 360, ph: 740 };
// screen-space geometry in phone-local units (origin = phone centre, unrotated)
export const PHS = { scr: [-158, -338, 316, 676], snooze: [-128, 120, 256, 82], stop: [-128, 232, 256, 82] };
export function buildPhone(lit = 'night') {
  const R = new Ref(PH.w, PH.h, .6), day = lit === 'day';
  // duvet: deep folds, lit from the phone (cold) and a warm edge from the top left
  R.fill(c => c.rect(0, 0, PH.w, PH.h), day ? lin(0, 0, PH.w, PH.h, [[0, '#9aa0aa'], [.5, '#7c828e'], [1, '#5a606c']]) : rad(PH.cx, PH.cy, 120, 1300, [[0, '#4a5670'], [.35, '#2a3248'], [1, '#12141e']]), { dir: 35, maxR: 40, group: 'duvet', jit: .08 });
  const folds = [[[0, 260], [700, 120], [1300, 40]], [[0, 980], [520, 820], [900, 760]], [[1350, 1200], [1700, 860], [2100, 760]], [[1500, 0], [1750, 300], [2100, 420]]];
  for (const [i, f] of folds.entries()) {
    R.line(c => { c.moveTo(...f[0]); c.quadraticCurveTo(...f[1], ...f[2]); }, day ? '#5a606a' : '#0e1018', 46, { dir: 'edge', maxR: 14, group: 'duvet' });
    R.line(c => { c.moveTo(f[0][0] + 30, f[0][1] - 40); c.quadraticCurveTo(f[1][0] + 30, f[1][1] - 40, f[2][0] + 30, f[2][1] - 40); }, day ? '#b4bac2' : (i === 3 ? '#5a4a40' : '#364058'), 30, { dir: 'edge', maxR: 12, group: 'duvet' });
  }
  const inPh = (c, f) => { c.save(); c.translate(PH.cx, PH.cy); c.rotate(PH.rot); f(c); c.restore(); };
  // the hand holding the phone from the right: palm and fingers wrap the right edge
  const skin = day ? '#b07a54' : '#4e3a36', skinL = day ? '#c99068' : '#7a7488';
  R.fill(c => inPh(c, c2 => { c2.moveTo(150, 120); c2.bezierCurveTo(300, 140, 520, 260, 760, 600); c2.lineTo(900, 900); c2.lineTo(420, 900); c2.bezierCurveTo(330, 600, 240, 420, 150, 380); c2.closePath(); }), lin(PH.cx + 100, 0, PH.cx + 700, 0, [[0, skinL], [1, skin]]), { dir: 60, maxR: 18, group: 'palm' });
  // shirt cuff
  R.fill(c => inPh(c, c2 => { c2.moveTo(520, 760); c2.lineTo(900, 640); c2.lineTo(1000, 900); c2.lineTo(600, 1000); c2.closePath(); }), day ? '#e4dccc' : '#4a4e60', { dir: 60, maxR: 16, group: 'cuff' });
  // fingers curled over the left edge (only tips show)
  for (let k = 0; k < 3; k++) R.fill(E(PH.cx - 190 + k * 10, PH.cy - 60 + k * 120, 34, 50, PH.rot), lin(0, 0, 60, 0, [[0, skin], [1, skinL]]), { maxR: 8, group: 'f' + k });
  // phone body + screen glow
  R.fill(c => inPh(c, c2 => c2.roundRect(-PH.pw / 2, -PH.ph / 2, PH.pw, PH.ph, 46)), '#0c0c10', { dir: 90, maxR: 10, group: 'phone' });
  const [sx, sy, sw, sh] = PHS.scr;
  R.fill(c => inPh(c, c2 => c2.roundRect(sx, sy, sw, sh, 34)), c => { const g = c.createLinearGradient(0, PH.cy - 340, 0, PH.cy + 340); g.addColorStop(0, day ? '#d8e2ee' : '#cfdcf0'); g.addColorStop(1, day ? '#aebccc' : '#9fb2cc'); return g; }, { dir: 90, maxR: 14, group: 'screen', jit: .03, detail: .7 });
  for (const [k, col] of [['snooze', day ? '#7c8ca4' : '#6a7c98'], ['stop', day ? '#d8a24a' : '#d49a40']]) {
    const [bx, by, bw, bh] = PHS[k];
    R.fill(c => inPh(c, c2 => c2.roundRect(bx, by, bw, bh, 40)), col, { dir: 0, maxR: 8, group: 'btn' + k, detail: .6 });
  }
  // the thumb's base (the moving thumb is procedural)
  R.fill(c => inPh(c, c2 => { c2.ellipse(250, 330, 90, 130, -.6, 0, 7); }), lin(PH.cx + 200, 0, PH.cx + 380, 0, [[0, skinL], [1, skin]]), { maxR: 12, group: 'palm' });
  const st = paintRef(R, { R: [30, 15, 7.5, 3.5], T: 11, seed: day ? 31 : 30 });
  return { ref: R, strokes: st, w: PH.w, h: PH.h };
}
export const phonePt = (x, y) => { const c = Math.cos(PH.rot), s = Math.sin(PH.rot); return [PH.cx + c * x - s * y, PH.cy + s * x + c * y]; };

// ---------------------------------------------------------------- the bedroom (side elevation)
export const RM = { w: 2300, h: 1250, floor: 900, ground: 1045, H: 520, win: [1180, 170, 460, 540], matRoll: [1840, 905], bedEnd: 1020, sitX: 955, pray: 1260, mat: [1120, 1700] };
const PAL = {
  dawn: { wall: ['#c9b49a', '#a89078', '#8a7462'], floor: ['#8a6446', '#6a4a34', '#4a3426'], sky: [[0, '#41507e'], [.45, '#b77c74'], [.8, '#f0b468'], [1, '#f8d890']], roofs: '#5a4a56', frame: '#e8dcc4',
    wood: '#7a5236', woodL: '#9a6a46', sheet: '#e8e0d2', duvet: ['#7a8cac', '#5a6c8e'], pillow: '#f0e8da', curtain: '#b8807a', ward: '#6a4a36', book: ['#8a3a30', '#2f5a4a', '#c8a050', '#3a4a6a'] },
  night: { wall: ['#46506a', '#363e56', '#262c40'], floor: ['#3a3236', '#2a2428', '#1c181c'], sky: [[0, '#0c1028'], [.6, '#18204a'], [1, '#2a3060']], roofs: '#0a0c18', frame: '#6a7088',
    wood: '#3a2c28', woodL: '#4e3c34', sheet: '#8a90a4', duvet: ['#3a4462', '#2a3250'], pillow: '#9a9eb0', curtain: '#4a3e50', ward: '#2c2228', book: ['#4a2a30', '#1e3a36', '#6a5a40', '#2a3048'] },
};
export function buildRoom(lit = 'dawn') {
  const C = PAL[lit], R = new Ref(RM.w, RM.h, .62), F = RM.floor;
  // wall: broad planes, lighter around the window
  R.fill(c => c.rect(0, 0, RM.w, F + 10), lit === 'dawn' ? rad(1410, 520, 100, 1500, [[0, C.wall[0]], [.5, C.wall[1]], [1, C.wall[2]]]) : rad(1410, 440, 100, 1500, [[0, C.wall[0]], [.5, C.wall[1]], [1, C.wall[2]]]), { dir: 82, maxR: 44, group: 'wall', jit: .07, detail: 1.4 });
  // floor: boards converging to a point above the frame
  R.fill(c => c.rect(0, F, RM.w, RM.h - F), lin(0, F, 0, RM.h, [[0, C.floor[1]], [.5, C.floor[0]], [1, C.floor[2]]]), { dir: { fn: (x, y) => Math.atan2(y + 900, x - 1150) }, maxR: 26, group: 'floor', jit: .07 });
  for (let k = -12; k <= 14; k++) { const x0 = 1150 + k * 30, x1 = 1150 + k * 210; R.line(c => { c.moveTo(1150 + (x1 - 1150) * (F + 900) / (RM.h + 900), F); c.lineTo(x1, RM.h); }, C.floor[2], 4, { maxR: 3, group: 'floor' }); }
  R.fill(c => c.rect(0, F - 22, RM.w, 26), C.wood, { dir: 0, maxR: 8, group: 'skirt' });
  // window: frame, sky, far roofs, mullions, sill, curtains
  const [wx, wy, ww, wh] = RM.win;
  R.fill(c => c.rect(wx - 22, wy - 22, ww + 44, wh + 44), C.frame, { dir: 90, maxR: 8, group: 'frame' });
  R.fill(c => c.rect(wx, wy, ww, wh), lin(0, wy, 0, wy + wh, C.sky), { dir: 0, maxR: 22, group: 'sky', detail: 1.4 });
  R.fill(P([[wx, wy + wh], [wx, wy + wh - 70], [wx + 60, wy + wh - 90], [wx + 60, wy + wh - 130], [wx + 140, wy + wh - 130], [wx + 150, wy + wh - 80], [wx + 260, wy + wh - 100], [wx + 270, wy + wh - 170], [wx + 290, wy + wh - 170], [wx + 300, wy + wh - 110], [wx + 380, wy + wh - 120], [wx + ww, wy + wh - 70], [wx + ww, wy + wh]]), C.roofs, { dir: 0, maxR: 8, group: 'roofs' });
  if (lit === 'night') for (let k = 0; k < 7; k++) R.fill(c => c.rect(wx + 30 + k * 60 + hash(k) * 20, wy + wh - 60 + hash(k * 3) * 30, 9, 12), '#e8b860', { maxR: 3, group: 'lit' + k });
  R.fill(c => { c.rect(wx + ww / 2 - 9, wy, 18, wh); c.rect(wx, wy + wh * .42 - 9, ww, 18); }, C.frame, { dir: 90, maxR: 5, group: 'mull' });
  R.fill(c => c.rect(wx - 50, wy + wh + 18, ww + 100, 26), C.frame, { dir: 0, maxR: 7, group: 'sill' });
  for (const [x0, x1] of [[wx - 120, wx - 20], [wx + ww + 20, wx + ww + 120]]) R.fill(c => { c.moveTo(x0, wy - 40); c.lineTo(x1, wy - 40); c.lineTo(x1 + (x0 < wx ? 10 : 30), wy + wh + 120); c.lineTo(x0 - (x0 < wx ? 30 : 10), wy + wh + 120); c.closePath(); }, lin(x0, 0, x1, 0, [[0, C.curtain], [.5, C.curtain], [1, C.wall[2]]]), { dir: 90, maxR: 14, group: 'curt' + x0 });
  R.fill(c => c.rect(wx - 150, wy - 60, ww + 300, 12), C.wood, { dir: 0, maxR: 4, group: 'rod' });
  // wall clock (dawn 6:08, night 11:10)
  const ck = [990, 300], hrs = lit === 'dawn' ? 6.13 : 11.17;
  R.fill(E(ck[0], ck[1], 62, 62), C.frame, { maxR: 8, group: 'clock' });
  R.fill(E(ck[0], ck[1], 50, 50), lit === 'dawn' ? '#f2ead8' : '#7a8098', { maxR: 8, group: 'clockf' });
  R.line(c => { c.moveTo(...ck); c.lineTo(ck[0] + Math.sin(hrs / 12 * 6.283) * 28, ck[1] - Math.cos(hrs / 12 * 6.283) * 28); }, '#1e1a1a', 7, { maxR: 3, group: 'hand1' });
  R.line(c => { c.moveTo(...ck); c.lineTo(ck[0] + Math.sin(hrs % 1 * 6.283) * 42, ck[1] - Math.cos(hrs % 1 * 6.283) * 42); }, '#1e1a1a', 5, { maxR: 2.5, group: 'hand2' });
  // shelf with books, and a cloth-wrapped Qur'an resting on a wooden stand
  R.fill(c => c.rect(300, 420, 520, 20), C.woodL, { dir: 0, maxR: 6, group: 'shelf' });
  let bx = 320; for (let k = 0; k < 8; k++) { const bw = 26 + hash(k * 7) * 18, bh = 110 + hash(k * 3) * 50; R.fill(c => c.rect(bx, 420 - bh, bw, bh), C.book[k % 4], { dir: 90, maxR: 6, group: 'bk' + k }); bx += bw + 3; }
  R.fill(P([[650, 420], [700, 360], [750, 420], [740, 420], [700, 372], [660, 420]]), C.woodL, { maxR: 4, group: 'rehal' });
  R.fill(P([[662, 372], [700, 330], [738, 372], [700, 392]]), lit === 'dawn' ? '#2f6a52' : '#1e3a34', { maxR: 5, group: 'quran' });
  // wardrobe on the right
  R.fill(c => c.rect(1990, 120, 330, F - 110), lin(1990, 0, 2320, 0, [[0, C.woodL], [1, C.ward]]), { dir: 90, maxR: 24, group: 'ward' });
  R.fill(c => c.rect(2150, 140, 6, F - 150), C.wood, { maxR: 3, group: 'ward' });
  // bed: headboard, frame, mattress, pillow, duvet hanging over the front
  R.fill(c => c.rect(110, 520, 70, F - 515), lin(110, 0, 180, 0, [[0, C.woodL], [1, C.wood]]), { dir: 90, maxR: 10, group: 'head' });
  R.fill(c => c.rect(110, 850, 920, 58), lin(0, 850, 0, 908, [[0, C.woodL], [1, C.wood]]), { dir: 0, maxR: 12, group: 'frameb' });
  R.fill(c => c.rect(150, 790, 875, 68), C.sheet, { dir: 0, maxR: 12, group: 'matt' });
  R.fill(c => { c.moveTo(180, 790); c.bezierCurveTo(190, 728, 360, 722, 380, 760); c.lineTo(380, 795); c.lineTo(180, 795); c.closePath(); }, C.pillow, { dir: 0, maxR: 10, group: 'pillow' });
  R.fill(c => { c.moveTo(360, 800); c.bezierCurveTo(520, 770, 800, 790, 1030, 788); c.lineTo(1040, 900); c.bezierCurveTo(800, 912, 520, 896, 360, 902); c.closePath(); }, lin(0, 780, 0, 905, [[0, C.duvet[0]], [1, C.duvet[1]]]), { dir: 4, maxR: 14, group: 'duvet' });
  for (let k = 0; k < 5; k++) R.line(c => { c.moveTo(420 + k * 130, 806); c.quadraticCurveTo(440 + k * 130, 850, 410 + k * 140, 896); }, C.duvet[1], 10, { maxR: 4, group: 'duvet' });
  const rev = lit === 'night' ? (x, y) => Math.hypot(x - 1420, (y - 1050) * 1.3) / 900 : undefined;
  const app = (x, y, lv) => x / RM.w * .5 + lv * .02;
  const st = paintRef(R, { R: [34, 17, 8.5, 4.2, 2.4], T: 12, seed: lit === 'dawn' ? 41 : 42, rev, app });
  return { ref: R, strokes: st, w: RM.w, h: RM.h };
}

// ---------------------------------------------------------------- the prayer mat: crimson field, gold border, a mihrab arch at the head end
const MAT = { w: 1200, h: 420 };   // laid flat, seen from the front-above: drawn as a flat rectangle, squashed by the shot
function drawMat(R, ox, oy, w, h, k = 1) {
  const G = (path, fill, props) => R.fill(c => { c.save(); c.translate(ox, oy); c.scale(w / MAT.w, h / MAT.h); path(c); c.restore(); }, fill, props);
  G(c => c.rect(0, 0, MAT.w, MAT.h), '#c8963a', { dir: 0, maxR: 10 * k, group: 'mat' });
  G(c => c.rect(34, 34, MAT.w - 68, MAT.h - 68), lin(0, 0, MAT.w, 0, [[0, '#8e1c22'], [.5, '#b0262a'], [1, '#981e24']]), { dir: 0, maxR: 14 * k, group: 'matf' });
  // mihrab arch at the head end (right)
  G(c => { c.moveTo(760, 70); c.lineTo(1000, 70); c.quadraticCurveTo(1180, 70, 1150, 210); c.quadraticCurveTo(1180, 350, 1000, 350); c.lineTo(760, 350); c.closePath(); }, '#e0b456', { dir: 0, maxR: 6 * k, group: 'arch' });
  G(c => { c.moveTo(786, 96); c.lineTo(990, 96); c.quadraticCurveTo(1140, 96, 1118, 210); c.quadraticCurveTo(1140, 324, 990, 324); c.lineTo(786, 324); c.closePath(); }, '#1f4a48', { dir: 0, maxR: 6 * k, group: 'archi' });
  G(E(960, 210, 26, 26), '#e8c060', { maxR: 4 * k, group: 'lamp' });
  // inner border motifs
  for (let i = 0; i < 14; i++) G(c => c.rect(70 + i * 52, 56, 22, 14), '#e0b456', { maxR: 3 * k, group: 'mt' + i });
  for (let i = 0; i < 14; i++) G(c => c.rect(70 + i * 52, MAT.h - 70, 22, 14), '#e0b456', { maxR: 3 * k, group: 'mb' + i });
  G(c => { c.moveTo(420, 210); c.lineTo(520, 140); c.lineTo(620, 210); c.lineTo(520, 280); c.closePath(); }, '#d8a848', { dir: 0, maxR: 5 * k, group: 'dia' });
  G(c => { c.moveTo(470, 210); c.lineTo(520, 175); c.lineTo(570, 210); c.lineTo(520, 245); c.closePath(); }, '#1f4a48', { dir: 0, maxR: 4 * k, group: 'dia2' });
}
// flat mat for the floor, laid in from the foot (left) to the head (right) as it unrolls
export function buildMatFlat() {
  const R = new Ref(MAT.w, MAT.h, 1); drawMat(R, 0, 0, MAT.w, MAT.h);
  const st = paintRef(R, { R: [12, 6, 3, 1.8], T: 9, seed: 51, app: (x) => x / MAT.w });
  return { ref: R, strokes: st, w: MAT.w, h: MAT.h };
}
// rolled mat standing in the corner: a crimson cylinder, gold fringe and a spiral end
export function buildMatRolled() {
  const R = new Ref(200, 640, 1.5);
  R.fill(c => c.roundRect(40, 20, 120, 610, 30), lin(40, 0, 160, 0, [[0, '#6e141a'], [.35, '#c02c30'], [.6, '#a62228'], [1, '#5a1014']]), { dir: 90, maxR: 9, group: 'roll' });
  for (let k = 0; k < 5; k++) R.fill(c => c.rect(40, 90 + k * 120, 120, 12), '#d4a446', { dir: 0, maxR: 3, group: 'band' + k });
  R.fill(E(100, 26, 60, 18), '#e0b456', { maxR: 4, group: 'top' });
  R.line(c => { for (let a = 0; a < 14; a += .2) { const r = 6 + a * 3.6; const x = 100 + Math.cos(a) * r, y = 26 + Math.sin(a) * r * .3; a ? c.lineTo(x, y) : c.moveTo(x, y); } }, '#8e1c22', 4, { maxR: 2, group: 'top' });
  for (let k = 0; k < 9; k++) R.line(c => { c.moveTo(48 + k * 13, 628); c.lineTo(46 + k * 13, 640); }, '#e8c060', 4, { maxR: 2, group: 'fr' + k });
  const st = paintRef(R, { R: [10, 5, 2.5, 1.5], T: 9, seed: 52 });
  return { ref: R, strokes: st, w: 200, h: 640 };
}

// ---------------------------------------------------------------- the tap at night (macro)
export const TP = { w: 2000, h: 1130, tip: [1060, 470] };
export function buildTap() {
  const R = new Ref(TP.w, TP.h, .6);
  // tiles
  R.fill(c => c.rect(0, 0, TP.w, 760), lin(0, 0, 0, 760, [[0, '#1c2232'], [1, '#2e3648']]), { dir: 0, maxR: 40, group: 'wall' });
  for (let k = 0; k < 12; k++) R.line(c => { c.moveTo(k * 180, 0); c.lineTo(k * 180, 760); }, '#141824', 6, { maxR: 3, group: 'wall' });
  for (let k = 0; k < 5; k++) R.line(c => { c.moveTo(0, k * 180); c.lineTo(TP.w, k * 180); }, '#141824', 6, { maxR: 3, group: 'wall' });
  // vanity front under the basin, then the rim and bowl (porcelain catching a cold light)
  R.fill(c => c.rect(0, 790, TP.w, TP.h - 790), lin(0, 790, 0, TP.h, [[0, '#2a2e3a'], [1, '#14161e']]), { dir: 0, maxR: 40, group: 'vanity' });
  R.fill(c => c.rect(0, 740, TP.w, 70), lin(0, 740, 0, 810, [[0, '#9aa4b8'], [1, '#5a6478']]), { dir: 0, maxR: 14, group: 'rim' });
  R.fill(c => { c.moveTo(160, 810); c.lineTo(1840, 810); c.bezierCurveTo(1780, 1080, 260, 1080, 160, 810); c.closePath(); }, rad(1000, 820, 40, 900, [[0, '#222a3a'], [.6, '#384256'], [1, '#6a7488']]), { dir: 0, maxR: 26, group: 'bowl' });
  R.fill(E(1000, 900, 60, 18), '#0e1018', { maxR: 6, group: 'drain' });
  // tap: column + curved spout ending in the tip
  R.fill(c => c.roundRect(1330, 300, 120, 460, 30), lin(1330, 0, 1450, 0, [[0, '#4a5466'], [.3, '#dfe6f0'], [.55, '#8a94a8'], [1, '#2e3442']]), { dir: 90, maxR: 10, group: 'col' });
  R.line(c => { c.moveTo(1390, 330); c.bezierCurveTo(1390, 160, 1060, 150, 1060, 420); }, lin(0, 150, 0, 420, [[0, '#e6ecf4'], [1, '#6a7488']]), 78, { dir: 'edge', maxR: 10, group: 'spout' });
  R.fill(E(1060, 450, 40, 14), '#20242e', { maxR: 4, group: 'tip' });
  R.fill(c => c.roundRect(1300, 250, 180, 50, 20), lin(0, 250, 0, 300, [[0, '#f0f4f8'], [1, '#6a7488']]), { dir: 0, maxR: 6, group: 'handle' });
  const st = paintRef(R, { R: [30, 15, 7.5, 3.6], T: 11, seed: 61 });
  return { ref: R, strokes: st, w: TP.w, h: TP.h };
}

// ---------------------------------------------------------------- hands under the water (top-down); colour is re-laid from where the water lands
export const HN = { w: 2000, h: 1130, hit: [1000, 560] };
export function buildSink() {
  const R = new Ref(HN.w, HN.h, .6);
  R.fill(c => c.rect(0, 0, HN.w, HN.h), '#2a3040', { dir: 0, maxR: 40, group: 'top' });
  R.fill(E(1000, 600, 820, 470), lin(0, 130, 0, 1070, [[0, '#c8ccd4'], [1, '#8a909c']]), { dir: { radial: [1000, 600], off: 90 }, maxR: 26, group: 'rim' });
  R.fill(E(1000, 610, 700, 390), rad(1000, 640, 30, 760, [[0, '#7a8494'], [.6, '#a8b0bc'], [1, '#d8dce2']]), { dir: { radial: [1000, 610], off: 90 }, maxR: 24, group: 'bowl' });
  R.fill(E(1000, 700, 46, 30), '#2a2e36', { maxR: 6, group: 'drain' });
  // tap spout coming in from the top edge
  R.fill(c => c.roundRect(940, -40, 120, 420, 50), lin(940, 0, 1060, 0, [[0, '#3a4252'], [.4, '#e8eef4'], [1, '#4a5262']]), { dir: 90, maxR: 9, group: 'spout' });
  const st = paintRef(R, { R: [30, 15, 7.5, 3.6], T: 11, seed: 62, rev: (x, y) => Math.hypot(x - HN.hit[0], y - HN.hit[1]) / 700 });
  return { ref: R, strokes: st, w: HN.w, h: HN.h };
}
// two hands cupped under the stream, sleeves pushed back (a separate plate so they can move)
export function buildHands() {
  const R = new Ref(1400, 900, .9), skin = '#b07a54', skinL = '#d29a70', skinD = '#7a4c32', sleeve = '#e8decb';
  const hand = (sx, flip) => {
    const X = x => 700 + flip * (x - 700);
    R.fill(c => { c.moveTo(X(sx - 40), 900); c.lineTo(X(sx + 170), 900); c.lineTo(X(sx + 150), 640); c.lineTo(X(sx - 20), 640); c.closePath(); }, sleeve, { dir: 90, maxR: 14, group: 'sl' + flip });
    R.fill(c => { c.moveTo(X(sx), 660); c.bezierCurveTo(X(sx - 10), 520, X(sx + 60), 380, X(sx + 160), 330); c.bezierCurveTo(X(sx + 250), 300, X(sx + 330), 330, X(sx + 360), 380); c.bezierCurveTo(X(sx + 330), 470, X(sx + 230), 560, X(sx + 140), 660); c.closePath(); },
      lin(X(sx), 0, X(sx + 360), 0, flip > 0 ? [[0, skinD], [.5, skin], [1, skinL]] : [[0, skinL], [.5, skin], [1, skinD]]), { dir: flip > 0 ? -50 : 230, maxR: 14, group: 'h' + flip });
    for (let k = 0; k < 4; k++) { const fx = sx + 200 + k * 34, fy = 330 + k * 24; R.fill(c => { c.ellipse(X(fx), fy - 50, 22, 70, flip * (-.5 + k * .12), 0, 7); }, k % 2 ? skin : skinL, { maxR: 6, group: 'fg' + flip + k }); }
    R.fill(c => { c.ellipse(X(sx + 70), 470, 30, 90, flip * -.9, 0, 7); }, skinL, { maxR: 7, group: 'th' + flip });
  };
  hand(330, 1); hand(330, -1);
  const st = paintRef(R, { R: [16, 8, 4, 2], T: 10, seed: 63, rev: (x, y) => Math.hypot(x - 700, y - 300) / 500 });
  return { ref: R, strokes: st, w: 1400, h: 900 };
}

// ---------------------------------------------------------------- title, laid in with the knife from left to right
export function buildTitle() {
  const R = new Ref(1700, 300, 1);
  R.text('A RIVER AT THE DOOR', 850, 205, '600 150px "Cormorant Garamond"', '#f4e6c4', { maxR: 6, dir: 'edge', detail: .5, hgt: 1.3 });
  const st = paintRef(R, { R: [8, 4, 2.2, 1.4], T: 9, seed: 71, app: (x, y) => x / 1700 * .9 + (y / 300) * .06 });
  return { ref: R, strokes: st, w: 1700, h: 300 };
}
