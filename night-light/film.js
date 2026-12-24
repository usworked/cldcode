// NIGHT LIGHT — the film: timeline, events for the mixer, on-screen text boxes, render.
import { setClock, paperFinish, PAL, text } from './engine/toon.js';
import { W, H } from './engine/fx.js';
import * as A from './scenesA.js';
import * as B from './scenesB.js';
import * as C from './scenesC.js';

export const DUR = 102;
const ph = name => (g, t) => { g.fillStyle = '#43385A'; g.fillRect(0, 0, W, H); text(g, name + ' ' + t.toFixed(2), 960, 540, { font: '60px Jost', fill: PAL.paper, align: 'center' }); };
export const SHOTS = [
  [0, 6, A.sWindow], [6, 10, A.sBoard], [10, 16, A.sLobby], [16, 18, A.sDial], [18, 20, A.sWake], [20, 26, A.sStairs],
  [26, 29, B.sDoor], [29, 33, B.sOffice], [33, 38, B.sRelight], [38, 46, B.sRow], [46, 54, B.sClimb], [54, 56, B.sCorr11], [56, 60, B.sHide], [60, 66, B.sPOV],
  [66, 70, C.sReveal], [70, 73, C.sClock], [73, 77, C.sHospital], [77, 80, C.sChoice], [80, 90, C.sPull], [90, 94, C.sTea], [94, 96, C.sWink], [96, 102, C.sTitle],
];
// ---------------------------------------------------------------- events: every sound the picture makes, on its exact time
// type → mix.py makes the sound; v = level 0..1; pan −1..1; d = length (s); kind = material/variant.
export function events() {
  const E = [], ev = (t, type, o = {}) => E.push({ t: Math.round(t * 1000) / 1000, type, ...o });
  const steps = (ts, o) => ts.forEach(t => ev(t, 'step', o));
  // 1 · window: the child's breath on the glass; the tiny figure's far steps in the snow
  ev(1.0, 'breath', { v: 0.35 });
  for (let t = 2.0; t < 5.5; t += 1 / 3.4) ev(t, 'step', { kind: 'snow', v: 0.12, pan: -0.5 + (t - 2) / 3.5 * 0.5 });
  // 2 · the boarded door
  steps([7.3, 7.575, 7.85], { kind: 'snow', v: 0.5 });
  ev(8.2, 'creak', { kind: 'board', d: 0.8, v: 0.55 }); ev(9.0, 'crack', { v: 1 }); ev(9.4, 'whoosh', { v: 0.3 }); ev(9.55, 'thump', { kind: 'snow', v: 0.45, pan: -0.4 });
  // 3 · lobby
  ev(10.0, 'click', { kind: 'torch', v: 0.9 }); ev(12.0, 'thump', { kind: 'bundle', v: 0.6, pan: -0.3 }); ev(15.6, 'thump', { kind: 'sit', v: 0.3 });
  for (let t = 10; t < 16; t += 1) ev(t, 'tick', { kind: 'tall', v: 0.35, pan: 0.3 });
  // 4 · the lift climbs by itself
  ev(16.0, 'ding', { v: 1 }); ev(16.05, 'hum', { d: 1.9, v: 0.35 });
  for (let k = 0; k < 8; k++) ev(16.29 + 0.2 * k, 'needle', { v: 0.45 });
  // 5–6 · whip to the stairs; up the stairs
  ev(19.55, 'whoosh', { v: 0.5 });
  steps([20.5, 21.0, 21.5, 22.0, 24.875, 25.25, 25.625], { kind: 'wood', v: 0.5 });
  // 7–9 · the lit office
  steps([26.0, 26.91, 27.82], { kind: 'tile', v: 0.45 }); ev(28.4, 'knob', { v: 0.6, pan: 0.3 });
  ev(29.0, 'creak', { kind: 'door', d: 0.5, v: 0.35 }); steps([29.0, 29.31, 31.5, 31.81], { kind: 'tile', v: 0.4 });
  ev(32.0, 'click', { kind: 'chain', v: 0.8 }); steps([32.15, 32.46, 32.78], { kind: 'tile', v: 0.35 });
  ev(33.4, 'latch', { v: 0.7 }); steps([33.55, 33.95, 34.35], { kind: 'tile', v: 0.35 });
  ev(34.5, 'click', { kind: 'chain', v: 1, muffled: 1, pan: 0.3 }); ev(36.5, 'creak', { kind: 'door', d: 0.45, v: 0.45, pan: 0.3 }); ev(37.95, 'latch', { v: 0.35, pan: 0.3 });
  // 10 · the row of doors; the torch dies; taps above
  [38, 39, 40, 41].forEach((t, i) => ev(t, 'click', { kind: 'switch', v: 0.55 + 0.12 * i, muffled: 1, pan: 0.7 - 0.45 * i }));
  [38.5, 39.5, 40.5].forEach((t, i) => ev(t, 'tap', { v: 0.35, muffled: 1, pan: 0.5 - 0.4 * i }));
  steps([38.55, 39.09, 39.64, 40.18, 40.73], { kind: 'tile', v: 0.4 });
  ev(41.8, 'flicker', { d: 0.2, v: 0.6 }); ev(43.0, 'slap', { v: 0.7 }); ev(43.5, 'slap', { v: 0.8 }); ev(44.0, 'flicker', { d: 0.15, v: 0.5 });
  ev(44.5, 'tap', { v: 0.5, above: 1 }); ev(45.5, 'tap', { v: 0.6, above: 1 });
  // 11 · the stairwell: run, a tread breaks, he hangs, hauls himself up
  for (let k = 1; k <= 8; k++) ev(46 + k / 3, 'step', { kind: 'run', v: 0.65 });
  ev(49.0, 'crack', { v: 1 }); ev(49.0, 'splinter', { v: 0.9 }); ev(49.05, 'scrabble', { d: 0.3, v: 0.7 });
  [49.6, 50.4, 51.2].forEach(t => ev(t, 'whoosh', { v: 0.28, kind: 'swing' }));
  ev(52.0, 'scrabble', { d: 0.6, v: 0.8 }); steps([52.8, 53.0], { kind: 'run', v: 0.5 });
  ev(53.0, 'tap', { v: 0.7, above: 1 }); ev(53.5, 'tap', { v: 0.75, above: 1 });
  // 12 · floor 11: a door swings open, cane taps, whip, he darts into the end office
  ev(54.0, 'creak', { kind: 'door', d: 0.35, v: 0.6, pan: 0.6 }); ev(54.5, 'tap', { v: 0.6, pan: 0.6 }); ev(55.0, 'tap', { v: 0.65, pan: 0.5 });
  ev(54.8, 'whoosh', { v: 0.6 }); steps([55.05, 55.3, 55.55], { kind: 'run', v: 0.5 }); ev(55.25, 'creak', { kind: 'door', d: 0.3, v: 0.35, pan: -0.4 });
  // 13 · he yanks the cord: the lamp shatters; under the desk; torch off
  ev(56.1, 'yank', { v: 0.7 }); ev(56.5, 'shatter', { v: 1 }); ev(57.0, 'whoosh', { v: 0.45 }); ev(57.5, 'thump', { kind: 'body', v: 0.55 }); ev(58.0, 'click', { kind: 'torch', v: 0.7 });
  // 14 · silence 60–64; the creak is the first sound
  ev(64.0, 'creak', { kind: 'door', d: 1.0, v: 0.8 }); ev(65.0, 'tap', { v: 0.7 }); ev(65.5, 'tap', { v: 0.8 }); steps([65.25, 65.75], { kind: 'shuffle', v: 0.35 });
  // 15 · the reveal
  ev(66.0, 'click', { kind: 'torch', v: 1 }); ev(66.0, 'whoosh', { v: 0.7 }); ev(66.12, 'flutter', { d: 0.45, v: 0.5 }); ev(66.12, 'slide', { d: 0.4, v: 0.45 });
  ev(66.5, 'bonk', { v: 1 }); ev(66.5, 'jingle', { v: 0.6 }); ev(66.5, 'clatter', { v: 0.6, pan: 0.2 });
  ev(68.75, 'click', { kind: 'torch', v: 0.6 }); steps([69.1, 69.45], { kind: 'tile', v: 0.3 });
  // 16–18 · 8:59: the wall clock, the hobble to the window, pockets, the torch on the desk
  for (let t = 70; t < 80; t += 1) ev(t, 'tick', { kind: 'wall', v: t < 77 ? 0.5 : 0.65 });
  [72.0, 72.33, 72.67].forEach(t => ev(t, 'tap', { v: 0.45 })); steps([72.15, 72.5, 72.85], { kind: 'shuffle', v: 0.3 });
  [77.25, 77.75, 78.25].forEach(t => ev(t, 'pat', { v: 0.5, pan: -0.3 }));
  ev(78.6, 'clunk', { v: 0.6 }); ev(79.0, 'click', { kind: 'torch', v: 1 }); ev(79.3, 'flicker', { d: 0.15, v: 0.5 }); ev(79.6, 'flicker', { d: 0.15, v: 0.5 });
  // 19 · the pull-back: nine o'clock; the child claps on the ninth bell; the ward light goes out
  for (let k = 0; k < 9; k++) ev(82 + 0.5 * k, 'bell', { v: 0.75 + 0.03 * k, n: k + 1 });
  ev(86.0, 'clap', { v: 0.5 }); ev(86.5, 'clap', { v: 0.45 }); ev(86.0, 'click', { kind: 'switch', v: 0.4, pan: 0.5 });
  // 20 · tea
  ev(90.5, 'pour', { d: 1.0, v: 0.6 }); ev(92.0, 'clink', { v: 0.5 });
  // 21 · the face winks
  ev(94.5, 'click', { kind: 'tiny', v: 0.3 }); ev(94.75, 'click', { kind: 'tiny', v: 0.3 });
  // 22 · title
  ev(96.0, 'swish', { v: 0.6 }); ev(96.5, 'pop', { v: 0.5 });
  return E.sort((a, b) => a.t - b.t);
}

// ---------------------------------------------------------------- the only words on screen: the title
let _mg = null;
export function texts(t) {
  if (t < 96.8 || t > DUR) return [];
  _mg ??= new OffscreenCanvas(8, 8).getContext('2d');
  _mg.font = C.TITLE.font; const w = _mg.measureText(C.TITLE.str).width;
  return [{ id: 'title', text: C.TITLE.str, x0: Math.round(960 - w / 2), y0: C.TITLE.y - 112, x1: Math.round(960 + w / 2), y1: C.TITLE.y + 12 }];
}
export function renderFilm(g, t, Q) {
  setClock(t);
  const sh = SHOTS.find(s => t >= s[0] && t < s[1]) || SHOTS[SHOTS.length - 1];
  g.save(); sh[2](g, t - sh[0]); g.restore();
  g.setTransform(1, 0, 0, 1, 0, 0);
  paperFinish(g, W, H, 0.9);
}
