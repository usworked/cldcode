// Model sheet: ?test=sheet — the cast in their key poses, hands, props and colours.
import { PAL, setClock, text, shape, rect, paperFinish, ink } from './engine/toon.js';
import { COL, drawYoung, drawOld, caneProp, kidFace, kidBack, tinyMan, drawHand, drawTorch } from './engine/cast.js';

export function drawSheet(g, t) {
  setClock(t);
  g.fillStyle = PAL.paper; g.fillRect(0, 0, 1920, 1080);
  shape(g, rect(0, 520, 1920, 6), { fill: PAL.paperDD, line: 0, off: [0, 0] });
  const lab = (s, x, y) => text(g, s, x, y, { font: '500 22px Jost', fill: PAL.inkSoft, align: 'center' });
  // ---- the young man
  const ys = 0.82, base = 500;
  drawYoung(g, { x: 170, y: base, s: ys, dir: 1, face: 'neutral', shadow: true, torch: { on: true }, arms: { F: [1.2, 0.2], B: [1.8, 1.7] } });
  lab('drifter · torch', 170, 515);
  drawYoung(g, { x: 430, y: base, s: ys, dir: 1, face: 'worried', lean: 0.12, legs: { F: [0.45, 0.25], B: [-0.35, 0.6, -0.3] }, arms: { F: [1.0, 1.9], B: [2.2, 2.0] }, scarf: 2.9, shadow: true });
  lab('walk · worried', 430, 515);
  drawYoung(g, { x: 690, y: base, s: ys, dir: 1, face: 'scared', crouch: 60, lean: -0.18, legs: { F: [0.5, 1.1], B: [0.1, 1.0] }, arms: { F: [-0.9, -1.8], B: [-1.2, -2.0] }, hands: { F: 'open', B: 'open' }, shadow: true });
  lab('fright', 690, 515);
  drawYoung(g, { x: 950, y: base, s: ys, dir: -1, face: 'tender', tilt: 0.12, arms: { F: [1.3, 0.4], B: [1.6, 0.2] }, hands: { F: 'flat', B: 'flat' }, shadow: true });
  lab('tender', 950, 515);
  // ---- the watchman
  const os = ys * 0.86;
  drawOld(g, { x: 1210, y: base, s: os, dir: -1, face: 'neutral', glint: true, prop: caneProp(150 * 1, 0.1), arms: { F: [1.5, 1.15], B: [1.7, 1.65] }, shadow: true });
  lab('watchman · cane', 1210, 515);
  drawOld(g, { x: 1450, y: base, s: os, dir: 1, face: 'shock', crouch: 70, lean: -0.35, legs: { F: [-1.3, -0.3], B: [-1.1, -0.5] }, arms: { F: [-0.6, -1.0], B: [-2.4, -2.6] }, capOff: { dx: -20, dy: -60, rot: -0.5 }, shadow: true });
  lab('watchman · fall', 1450, 515);
  drawOld(g, { x: 1700, y: base, s: os, dir: -1, face: 'happy', arms: { F: [0.9, 0.3], B: [1.6, 1.5] }, hands: { F: 'open' }, shadow: true });
  lab('watchman · warm', 1700, 515);
  // ---- the child
  kidFace(g, 120, 700, 60, 'hope'); lab('hope', 120, 860);
  kidFace(g, 290, 700, 60, 'droop'); lab('droop', 290, 860);
  kidFace(g, 460, 700, 60, 'joy'); lab('joy', 460, 860);
  kidFace(g, 630, 700, 60, 'giggle'); lab('giggle', 630, 860);
  kidBack(g, 830, 990, { s: 0.55, arms: 'clap', k: t * 2 }); lab('clap', 830, 1050);
  kidBack(g, 1040, 990, { s: 0.55, arms: 'wave', k: t * 2, lit: COL.light }); lab('wave · rim', 1040, 1050);
  // ---- hands, torch, tiny man, swatches
  ['open', 'flat', 'point', 'grip'].forEach((k, i) => { drawHand(g, 1200 + i * 90, 640, -0.3, k, -1, 1.2); });
  lab('hands', 1330, 720);
  drawTorch(g, 1200, 820, 0, 1.3, true); drawTorch(g, 1200, 900, 0, 1.3, false); lab('torch on / off', 1270, 960);
  tinyMan(g, 1460, 900, 90, 0.2, 1); tinyMan(g, 1520, 900, 90, 0.7, 1); lab('far figure', 1490, 960);
  const sw = [COL.coat, COL.scarf, COL.cap, COL.trousers, COL.oCoat, COL.oCap, COL.badge, COL.kPj, COL.kCap, COL.light, '#43385A', '#34405E', '#2F4D52', '#5A3E44'];
  sw.forEach((c, i) => shape(g, rect(1590 + (i % 7) * 44, 620 + Math.floor(i / 7) * 52, 38, 44), { fill: c, line: 2.5, seed: 900 + i, grain: 0.2 }));
  lab('palette', 1740, 740);
  text(g, 'NIGHT LIGHT · model sheet', 1900, 1060, { font: '28px Slab', fill: PAL.ink, plate: PAL.mustard, align: 'right' });
  paperFinish(g, 1920, 1080, 0.8);
}
