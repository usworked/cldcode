// FIVE · the street, in metres. x along the facade, y up from the pavement, z out from the wall toward the camera.
// Screen-left is toward the prayer, screen-right is away from it. Left to right:
//   the mosque (ISHA door at street level, a crescent)  ·  the city of LATER (OPEN 24H, ONE MORE, NEXT + arrow, LATER)
//   the clock  ·  his home (bed sign upstairs, phone, the FAJR door, the FIVE rooftop sign)  ·  work (desk, coffee, DHUHR)
//   the couch (TV, ASR)  ·  the sunset (sun sign, MAGHRIB)
import { tubeFromStrokes, sub, cumlen } from './lib.js';
import { word, wordWidth } from './glyphs.js';

// linear emission colours. Clear glass: neon = red-orange, argon + mercury = blue. Everything else is phosphor-coated.
export const GAS = {
  neon: [1.0, 0.11, 0.035], argon: [0.24, 0.46, 1.0],
  hero: [0.07, 1.0, 0.45], heroEye: [0.6, 1.0, 0.78], heroGrey: [0.5, 0.52, 0.62],
  warm: [1.0, 0.86, 0.6], gold: [1.0, 0.64, 0.08], coral: [1.0, 0.34, 0.1], violet: [0.56, 0.24, 1.0], moon: [1.0, 0.9, 0.5],
  pink: [1.0, 0.15, 0.6], ice: [0.62, 0.78, 1.0], purple: [0.72, 0.3, 1.0], leak: [0.74, 0.62, 1.0], title: [1.0, 0.92, 0.78],
};
export const CLEAR = { neon: true, argon: true };
const D2R = Math.PI / 180;
function T(strokes, gas, circ, opt = {}) { return tubeFromStrokes(strokes, { col: GAS[gas], coat: !CLEAR[gas], circ, gas, ...opt }); }
function tag(tubes, gas, circ) { for (const t of tubes) { t.col = GAS[gas]; t.coat = !CLEAR[gas]; t.circ = circ; t.gas = gas; } return tubes; }
const arcPts = (cx, cy, r, a0, a1, step = 5, ry = r) => { const n = Math.max(2, Math.ceil(Math.abs(a1 - a0) / step)), P = []; for (let i = 0; i <= n; i++) { const a = (a0 + (a1 - a0) * i / n) * D2R; P.push([cx + r * Math.cos(a), cy + ry * Math.sin(a)]); } return P; };

// a pointed arch (the "door"): two halves, each from its foot electrode up to the apex, so the light can retreat downward
export function archHalves(cx, y0, w, h, gas, circ, opt = {}) {
  const R = 0.75 * w, ys = y0 + h - 0.707 * w, th = Math.acos((w / 2 - R) / R) / D2R;
  const L = [[cx - w / 2, y0], ...arcPts(cx - w / 2 + R, ys, R, 180, th, 4)];
  const Rt = L.map(([x, y]) => [2 * cx - x, y]);
  return [T([L], gas, circ, { fil: 0.02, ...opt }), T([Rt], gas, circ, { fil: 0.02, ...opt })];
}
function crescent(cx, cy, r, gas, circ) {
  const outer = arcPts(cx, cy, r, 60, 300, 6), inner = arcPts(cx + r * 0.42, cy + r * 0.05, r * 0.78, 232, 128, 6);
  return [T([[...outer, ...inner]], gas, circ, { fil: 0.02 })];
}
function rrect(x0, y0, x1, y1, r, gap = 0.04) {      // rounded rectangle, open at the bottom centre for the electrodes
  const cx = (x0 + x1) / 2, P = [[cx + gap / 2, y0], [x1 - r, y0], ...arcPts(x1 - r, y0 + r, r, -90, 0, 15), [x1, y1 - r], ...arcPts(x1 - r, y1 - r, r, 0, 90, 15),
    [x0 + r, y1], ...arcPts(x0 + r, y1 - r, r, 90, 180, 15), [x0, y0 + r], ...arcPts(x0 + r, y0 + r, r, 180, 270, 15), [cx - gap / 2, y0]];
  return P;
}

export const POS = {
  isha: { cx: 3.0, y0: 0.0, w: 1.84, h: 2.95 }, moon: [3.0, 3.62, 0.26],
  clock: { x0: 16.3, x1: 18.9, y0: 3.05, y1: 3.95 },
  bed: { x0: 20.0, x1: 22.7, y0: 4.3, y1: 5.55 }, sleeper: [20.75, 4.62, 1.75], phone: [20.33, 4.55],
  fajr: { cx: 23.85, y0: 3.42, w: 1.05, h: 1.08, board: [22.95, 2.98, 24.75, 4.68] },
  work: { x0: 25.35, x1: 28.55, y0: 3.05, y1: 4.55 }, desker: [26.05, 3.2, 0.95],
  dhuhr: { cx: 29.35, y0: 3.42, w: 0.82, h: 0.98, board: [28.75, 2.98, 29.95, 4.62] },
  couch: { x0: 30.55, x1: 33.6, y0: 3.05, y1: 4.5 }, gamer: [31.35, 3.22, 0.95],
  asr: { cx: 34.4, y0: 3.42, w: 0.82, h: 0.98, board: [33.8, 2.98, 35.0, 4.62] },
  sun: { cx: 37.1, cy: 3.36, r: 0.95, board: [35.6, 2.98, 38.6, 4.62] },
  maghrib: { cx: 39.7, y0: 3.42, w: 0.95, h: 1.0, board: [38.85, 2.98, 40.55, 4.62] },
  title: { x0: 20.15, top: 9.55, h: 1.1 },
};
export const GROUND_S = 1.15;          // the young man at street level is 1.15 m tall standing

export function buildStreet(art) {
  const signs = [];
  const board = (id, b, col, trim, tubes, extra = {}) => signs.push({ id, backer: { x0: b[0], y0: b[1], x1: b[2], y1: b[3], col, trim }, tubes, ...extra });
  // ------------------------------------------------ the mosque: ISHA, an arch round a real doorway, a crescent above it
  {
    const P = POS.isha;
    const outer = archHalves(P.cx, P.y0 + 0.03, P.w, P.h, 'violet', 'isha.outer', { D: 0.019 });
    const inner = archHalves(P.cx, P.y0 + 0.03, P.w - 0.2, P.h - 0.14, 'violet', 'isha.inner', { D: 0.016 });
    const moon = crescent(...POS.moon, 'moon', 'isha.moon');
    const h = 0.34, w = wordWidth('ISHA', h), name = word('ISHA', P.cx - w / 2, 4.62, h, { D: 0.016 });
    tag(name.tubes, 'violet', 'isha.name');
    signs.push({ id: 'isha', tubes: [...outer, ...inner, ...moon, ...name.tubes], name: { text: 'ISHA', bb: name.bb },
      backer: { x0: P.cx - 0.75, y0: 4.12, x1: P.cx + 0.75, y1: 4.78, col: '#170a22', trim: '#3a2a4a' }, xf: [4.3, 3.9], door: P });
  }
  // ------------------------------------------------ the city of LATER: hot-pink phosphor
  {
    const h = 0.42, w = wordWidth('OPEN 24H', h), x0 = 8.3 - w / 2, n = word('OPEN 24H', x0, 3.72, h);
    tag(n.tubes, 'pink', 'open24');
    board('open24', [6.65, 3.05, 9.95, 3.95], '#1a0a1e', '#3a2a40', n.tubes, { name: { text: 'OPEN 24H', bb: n.bb }, xf: [10.15, 3.4] });
  }
  {
    const h = 0.4, n = word('NEXT', 11.3, 3.73, h); tag(n.tubes, 'pink', 'next');
    const ar = [];
    for (let k = 0; k < 4; k++) { const xa = 13.35 + k * 0.42; ar.push(T([[[xa, 3.53], [xa + 0.3, 3.53]]], 'pink', 'next.ar' + k, { ties: false, D: 0.014 })); }
    ar.push(T([[[15.05, 3.78], [15.32, 3.53], [15.05, 3.28]]], 'pink', 'next.head', { fil: 0.02, ties: false, D: 0.014 }));
    board('next', [11.0, 3.08, 15.6, 3.98], '#1a0a1e', '#3a2a40', [...n.tubes, ...ar], { name: { text: 'NEXT', bb: n.bb } });
  }
  {
    const h = 0.72, w = wordWidth('LATER', h), n = word('LATER', 13.3 - w / 2, 5.47, h, { D: 0.019 }); tag(n.tubes, 'pink', 'later');
    board('later', [11.15, 4.5, 15.45, 5.75], '#140812', '#3a2a40', n.tubes, { name: { text: 'LATER', bb: n.bb }, xf: [15.7, 5.0] });
  }
  {   // ONE MORE: a box hanging out from the wall (a nearer plane for the camera to pass behind)
    const z = 1.6, h = 0.15;
    const a = word('ONE', 10.45 - wordWidth('ONE', h) / 2, 4.72, h, { z: z + 0.05, D: 0.011 }), b = word('MORE', 10.45 - wordWidth('MORE', h) / 2, 4.38, h, { z: z + 0.05, D: 0.011 });
    tag([...a.tubes, ...b.tubes], 'pink', 'onemore');
    signs.push({ id: 'onemore', z, tubes: [...a.tubes, ...b.tubes], backer: { x0: 10.05, y0: 4.05, x1: 10.85, y1: 4.95, col: '#0a0809', trim: '#806070', hang: true } });
  }
  // ------------------------------------------------ the clock (digits are built per reading in film.js)
  signs.push({ id: 'clock', tubes: [], backer: { x0: POS.clock.x0, y0: POS.clock.y0, x1: POS.clock.x1, y1: POS.clock.y1, col: '#2a0b0d', trim: '#5a2a24' }, xf: [19.05, 3.4] });
  // ------------------------------------------------ home: the bed sign upstairs, the phone on the night stand, the FAJR door
  {
    const B = POS.bed, mY = 4.62, bx0 = 20.55, bx1 = 22.5;
    const frame = T([[[bx0, 4.38], [bx0, 5.2], [bx0 + 0.04, 5.24]], [[bx0, mY], [bx1, mY], [bx1, 4.95]], [[bx1, mY], [bx1, 4.38]]], 'ice', 'bed.frame', { fil: 0.02, D: 0.015 });
    const pillow = T([rrect(bx0 + 0.06, mY + 0.01, bx0 + 0.42, mY + 0.13, 0.05)], 'ice', 'bed.pillow', { D: 0.012, fil: 0.01 });
    const stand = T([[[20.15, 4.38], [20.15, 4.52], [20.5, 4.52], [20.5, 4.38]]], 'ice', 'bed.frame', { fil: 0.015, D: 0.013 });
    board('bed', [B.x0, B.y0, B.x1, B.y1], '#0a1626', '#2c4058', [frame, pillow, stand], { xf: [22.85, 5.0] });
  }
  {
    const [px, py] = POS.phone, w = 0.2, h = 0.34;
    const body = T([rrect(px - w / 2, py, px + w / 2, py + h, 0.035)], 'pink', 'phone', { D: 0.012, fil: 0.01 });
    const spk = T([[[px - 0.03, py + h - 0.04], [px + 0.03, py + h - 0.04]]], 'pink', 'phone', { D: 0.009, ties: false });
    const arcs = [];
    for (const s of [-1, 1]) for (let k = 0; k < 2; k++) {
      const r = 0.2 + k * 0.09, P = arcPts(px, py + h / 2, r, s > 0 ? -35 : 145, s > 0 ? 35 : 215, 6);
      arcs.push(T([P], 'pink', k ? 'phone.arcB' : 'phone.arcA', { D: 0.01, ties: false }));
    }
    const bub = T([arcPts(px + 0.2, py + h + 0.12, 0.085, -60, 250, 12)], 'pink', 'phone.bub', { D: 0.009, ties: false });
    const plus1 = word('+1', px + 0.135, py + h + 0.155, 0.07, { D: 0.007, ties: false }); tag(plus1.tubes, 'pink', 'phone.bub');
    signs.push({ id: 'phone', tubes: [body, spk, ...arcs, bub, ...plus1.tubes] });
  }
  {
    const P = POS.fajr;
    const outer = archHalves(P.cx, P.y0, P.w, P.h, 'argon', 'fajr.outer', { D: 0.015 });
    const inner = archHalves(P.cx, P.y0, P.w - 0.14, P.h - 0.1, 'argon', 'fajr.inner', { D: 0.013 });
    const mat = [T([rrect(P.cx - 0.34, P.y0 + 0.03, P.cx + 0.34, P.y0 + 0.1, 0.015)], 'gold', 'fajr.mat', { D: 0.011, fil: 0.01, ties: false })];
    const h = 0.2, w = wordWidth('FAJR', h), n = word('FAJR', P.cx - w / 2, 3.3, h, { D: 0.012 }); tag(n.tubes, 'argon', 'fajr.name');
    board('fajr', P.board, '#0a1626', '#2c4058', [...outer, ...inner, ...mat, ...n.tubes], { name: { text: 'FAJR', bb: n.bb }, door: P });
  }
  // ------------------------------------------------ work: desk, chair, laptop, coffee; the DHUHR door
  {
    const W = POS.work, [hx, hy, hs] = POS.desker, dy = hy + 0.42 * hs;
    const desk = T([[[26.25, hy + 0.02], [26.25, dy], [27.6, dy], [27.6, hy + 0.02]]], 'ice', 'work.desk', { fil: 0.02, D: 0.013 });
    const chair = T([[[25.78, hy + 0.02], [25.82, hy + 0.25 * hs], [26.15, hy + 0.25 * hs], [26.17, hy + 0.02]], [[25.8, hy + 0.25 * hs], [25.72, hy + 0.62 * hs]]], 'ice', 'work.chair', { fil: 0.02, D: 0.012 });
    const lx = 26.55, lap = T([[[lx, dy + 0.012], [lx + 0.34, dy + 0.012], [lx + 0.42, dy + 0.3], [lx + 0.12, dy + 0.3], [lx + 0.04, dy + 0.02]]], 'warm', 'work.lap', { fil: 0.015, D: 0.012 });
    const keys = []; for (let k = 0; k < 5; k++) keys.push(T([[[lx + 0.04 + k * 0.055, dy + 0.035], [lx + 0.075 + k * 0.055, dy + 0.035]]], 'warm', 'work.key' + k, { D: 0.007, ties: false }));
    const cx = 27.3, cup = T([[[cx - 0.07, dy + 0.15], [cx - 0.06, dy + 0.02], [cx + 0.06, dy + 0.02], [cx + 0.07, dy + 0.15]], arcPts(cx + 0.09, dy + 0.09, 0.035, 90, -90, 20)], 'warm', 'work.cup', { fil: 0.01, D: 0.011 });
    const steam = [0, 1].map(k => T([[0, 1, 2, 3, 4, 5, 6].map(i => [cx - 0.03 + k * 0.05 + 0.018 * Math.sin(i * 1.3 + k * 2), dy + 0.2 + i * 0.03])], 'warm', 'work.steam' + k, { D: 0.007, ties: false }));
    board('work', [W.x0, W.y0, W.x1, W.y1], '#0c1018', '#2a3040', [desk, chair, lap, ...keys, cup, ...steam]);
    const P = POS.dhuhr;
    const outer = archHalves(P.cx, P.y0, P.w, P.h, 'warm', 'dhuhr.outer', { D: 0.014 });
    const inner = archHalves(P.cx, P.y0, P.w - 0.13, P.h - 0.09, 'warm', 'dhuhr.inner', { D: 0.012 });
    const h = 0.16, w = wordWidth('DHUHR', h), n = word('DHUHR', P.cx - w / 2, 3.27, h, { D: 0.011 }); tag(n.tubes, 'warm', 'dhuhr.name');
    board('dhuhr', P.board, '#161210', '#3a3028', [...outer, ...inner, ...n.tubes], { name: { text: 'DHUHR', bb: n.bb }, door: P, xf: [30.1, 3.5] });
  }
  // ------------------------------------------------ the couch: sofa, TV with chasing pixels; the ASR door
  {
    const C = POS.couch, [hx, hy, hs] = POS.gamer;
    const sofa = T([[[30.9, hy + 0.0], [30.95, hy + 0.2 * hs], [30.85, hy + 0.58 * hs], [31.0, hy + 0.62 * hs], [31.12, hy + 0.24 * hs], [31.75, hy + 0.24 * hs], [31.8, hy + 0.38 * hs], [31.92, hy + 0.36 * hs], [31.9, hy + 0.0]]], 'purple', 'couch.sofa', { fil: 0.03, D: 0.014 });
    const tv = T([rrect(32.55, hy + 0.42, 33.35, hy + 0.92, 0.03), [[32.95, hy + 0.42], [32.95, hy + 0.3]], [[32.8, hy + 0.3], [33.1, hy + 0.3]]], 'ice', 'couch.tv', { fil: 0.01, D: 0.013 });
    const px = []; for (let k = 0; k < 4; k++) { const x = 32.7 + k * 0.15, y = hy + 0.62; px.push(T([[[x, y], [x + 0.08, y], [x + 0.08, y + 0.08], [x, y + 0.08], [x, y + 0.02]]], 'pink', 'couch.px' + k, { fil: 0.004, D: 0.009, ties: false })); }
    board('couch', [C.x0, C.y0, C.x1, C.y1], '#120c08', '#382c24', [sofa, tv, ...px]);
    const P = POS.asr;
    const outer = archHalves(P.cx, P.y0, P.w, P.h, 'gold', 'asr.outer', { D: 0.014 });
    const inner = archHalves(P.cx, P.y0, P.w - 0.13, P.h - 0.09, 'gold', 'asr.inner', { D: 0.012 });
    const h = 0.18, w = wordWidth('ASR', h), n = word('ASR', P.cx - w / 2, 3.28, h, { D: 0.012 }); tag(n.tubes, 'gold', 'asr.name');
    board('asr', P.board, '#1a1206', '#3a3020', [...outer, ...inner, ...n.tubes], { name: { text: 'ASR', bb: n.bb }, door: P });
  }
  // ------------------------------------------------ the sunset: a red neon sun of stacked levels; the MAGHRIB door
  {
    const S = POS.sun, lv = [];
    const hz = T([[[S.cx - 1.25, S.cy], [S.cx + 1.25, S.cy]]], 'neon', 'sun.hz', { D: 0.014 });
    for (let k = 0; k < 6; k++) {
      const y = S.cy + 0.1 + k * 0.15, hw = Math.sqrt(Math.max(0, S.r * S.r - (y - S.cy) ** 2));
      if (hw < 0.08) continue;
      lv.push(T([[[S.cx - hw, y], [S.cx + hw, y]]], 'neon', 'sun.l' + k, { D: 0.014 }));
    }
    board('sun', S.board, '#1e0806', '#4a2420', [hz, ...lv]);
    const P = POS.maghrib;
    const outer = archHalves(P.cx, P.y0, P.w, P.h, 'coral', 'maghrib.outer', { D: 0.014 });
    const inner = archHalves(P.cx, P.y0, P.w - 0.13, P.h - 0.09, 'coral', 'maghrib.inner', { D: 0.012 });
    const h = 0.15, w = wordWidth('MAGHRIB', h), n = word('MAGHRIB', P.cx - w / 2, 3.26, h, { D: 0.011 }); tag(n.tubes, 'coral', 'maghrib.name');
    board('maghrib', P.board, '#1e0c06', '#4a3020', [...outer, ...inner, ...n.tubes], { name: { text: 'MAGHRIB', bb: n.bb }, door: P, xf: [40.75, 3.4] });
  }
  // ------------------------------------------------ the title, a rooftop sign over his home: FIVE
  {
    const P = POS.title, n = word('FIVE', P.x0, P.top, P.h, { D: 0.038, track: 3.2 });
    n.glyphs.forEach((g, i) => tag(g.tubes, 'title', 'title.' + i));
    signs.push({ id: 'title', tubes: n.tubes, name: { text: 'FIVE', bb: n.bb }, roof: [P.x0 - 0.35, P.top - P.h - 0.35, n.bb[2] + 0.35] });
  }
  for (const sg of signs) for (const t of sg.tubes) if (t.z === undefined || t.z === 0.05) t.z = (sg.z ?? 0) + 0.05;
  const all = signs.flatMap(s => s.tubes);
  return { signs, all, byId: Object.fromEntries(signs.map(s => [s.id, s])) };
}

// buildings: [x0, x1, type (0 brick, 1 mosaic tile, 2 plaster), roof height], tint
export const BUILDINGS = [
  [[-14, 0, 0, 8.6], [0.2, 0.13, 0.12]], [[0, 6.0, 2, 7.0], [0.42, 0.39, 0.35]], [[6.0, 10.6, 0, 8.9], [0.24, 0.15, 0.13]],
  [[10.6, 16.0, 1, 9.4], [0.34, 0.38, 0.44]], [[16.0, 19.2, 2, 8.2], [0.33, 0.31, 0.29]], [[19.2, 25.0, 0, 8.05], [0.22, 0.14, 0.12]],
  [[25.0, 30.2, 1, 9.0], [0.38, 0.4, 0.37]], [[30.2, 35.2, 2, 8.4], [0.38, 0.34, 0.3]], [[35.2, 41.0, 0, 9.2], [0.25, 0.16, 0.13]],
  [[41.0, 70.0, 2, 7.6], [0.12, 0.12, 0.13]], [[-40, -14, 2, 7.2], [0.12, 0.12, 0.13]], [[70, 99, 2, 7.2], [0.12, 0.12, 0.13]],
];
// shopfronts: [x0, y0, x1, y1, kind, light colour, group]
export const FRONTS = [
  [0.45, 0.6, 1.55, 2.2, 'win', [0.2, 0.13, 0.06], 'mosque'], [4.45, 0.6, 5.55, 2.2, 'win', [0.2, 0.13, 0.06], 'mosque'],
  [6.5, 0.35, 10.2, 2.4, 'win', [0.26, 0.3, 0.33], 'open24'],
  [10.9, 0.0, 11.9, 2.35, 'door', [0.2, 0.06, 0.18], 'later'], [12.1, 0.35, 15.6, 2.35, 'win', [0.18, 0.05, 0.16], 'later'],
  [16.2, 0.0, 19.0, 2.4, 'shutter', null, 'none'],
  [19.6, 0.0, 20.6, 2.3, 'door', [0.12, 0.09, 0.06], 'home'], [20.9, 0.35, 24.6, 2.4, 'shutter', null, 'none'],
  [25.4, 0.35, 28.4, 2.4, 'win', [0.16, 0.18, 0.2], 'work'], [28.7, 0.0, 29.8, 2.4, 'door', [0.14, 0.15, 0.16], 'work'],
  [30.6, 0.0, 34.9, 2.4, 'shutter', null, 'none'],
  [35.6, 0.35, 38.8, 2.4, 'win', [0.26, 0.11, 0.05], 'sun'], [39.1, 0.0, 40.3, 2.4, 'door', [0.2, 0.09, 0.04], 'sun'],
  [-9.5, 0.0, -3.5, 2.4, 'shutter', null, 'none'], [42.0, 0.0, 48.0, 2.4, 'shutter', null, 'none'],
];
export const UPPER = [];
{
  const xs = [[-12.6, -11.4], [-9.8, -8.6], [-6.4, -5.2], [-3.2, -2.0], [6.8, 8.0], [8.9, 10.1], [16.6, 17.8], [25.6, 26.8], [27.4, 28.6],
    [30.6, 31.8], [33.2, 34.4], [35.8, 37.0], [37.8, 39.0], [39.6, 40.8], [42.5, 43.7], [45.0, 46.2]];
  xs.forEach(([a, b], i) => {
    for (const [y0, y1] of [[5.05, 6.15], [6.85, 7.75]]) {
      if (a > 30 && a < 41 && y0 < 6) continue;
      if (a > 25 && a < 30 && y0 < 6) continue;
      const lit = (i * 7 + Math.round(y0)) % 5 === 1 ? [0.3, 0.2, 0.1] : (i * 3 + Math.round(y0)) % 7 === 2 ? [0.12, 0.16, 0.2] : null;
      UPPER.push([a, y0, b, y1, lit, i]);
    }
  });
}
export const AC = [[-6.0, 4.6], [9.2, 5.6], [17.4, 5.0], [24.4, 5.9], [29.6, 5.5], [40.2, 5.4], [44.0, 4.7]];
export const PIPES = [-0.05, 5.95, 10.62, 16.02, 19.22, 25.02, 30.22, 35.22, 41.0];
