// FIVE · neon lettering: monoline capitals and numerals bent from glass, drawn for this film.
// Grid: cap height 10, y down. One letter = one tube (its strokes joined by black-painted double-backs routed behind).
import { tubeFromStrokes } from './lib.js';

const D2R = Math.PI / 180;
// arc on the grid (y down): angles in degrees, 90 = up; from a0 to a1 (either direction)
function arc(cx, cy, rx, ry, a0, a1, step = 8) {
  const n = Math.max(2, Math.ceil(Math.abs(a1 - a0) / step)), P = [];
  for (let i = 0; i <= n; i++) { const a = (a0 + (a1 - a0) * i / n) * D2R; P.push([cx + rx * Math.cos(a), cy - ry * Math.sin(a)]); }
  return P;
}
const cat = (...parts) => parts.flat();

export const GL = {
  A: { w: 6.4, u: [[[0, 10], [3.2, 0], [6.4, 10]], [[1.25, 6.4], [5.15, 6.4]]] },
  B: { w: 5.6, u: [cat([[0, 10], [0, 0], [3.1, 0]], arc(3.1, 2.4, 2.3, 2.4, 90, -90), [[0, 4.8]]), cat([[0, 4.8], [3.4, 4.8]], arc(3.4, 7.4, 2.2, 2.6, 90, -90), [[0, 10]])] },
  D: { w: 6.0, u: [cat([[0, 10], [0, 0], [2.4, 0]], arc(2.4, 5, 3.6, 5, 90, -90), [[0, 10]])] },
  E: { w: 5.0, u: [[[5, 0], [0, 0], [0, 10], [5, 10]], [[0, 4.9], [4.2, 4.9]]] },
  F: { w: 4.8, u: [[[4.8, 0], [0, 0], [0, 10]], [[0, 4.9], [4.0, 4.9]]] },
  G: { w: 6.4, u: [cat(arc(3.3, 5, 3.2, 5, 42, 360), [[6.5, 5.3], [3.7, 5.3]])] },
  H: { w: 6.0, u: [[[0, 10], [0, 0]], [[0, 5], [6, 5]], [[6, 0], [6, 10]]] },
  I: { w: 0, u: [[[0, 0], [0, 10]]] },
  J: { w: 4.4, u: [cat([[4.4, 0], [4.4, 7.6]], arc(2.2, 7.6, 2.2, 2.4, 0, -180))] },
  L: { w: 4.6, u: [[[0, 0], [0, 10], [4.6, 10]]] },
  M: { w: 7.2, u: [[[0, 10], [0, 0], [3.6, 6.6], [7.2, 0], [7.2, 10]]] },
  N: { w: 6.0, u: [[[0, 10], [0, 0], [6, 10], [6, 0]]] },
  O: { w: 6.6, u: [arc(3.3, 5, 3.3, 5, -84, 264)] },
  P: { w: 5.4, u: [cat([[0, 10], [0, 0], [3.0, 0]], arc(3.0, 2.6, 2.4, 2.6, 90, -90), [[0, 5.2]])] },
  R: { w: 5.8, u: [cat([[0, 10], [0, 0], [3.0, 0]], arc(3.0, 2.6, 2.4, 2.6, 90, -90), [[0, 5.2]]), [[2.7, 5.2], [5.8, 10]]] },
  S: { w: 5.4, u: [cat(arc(2.7, 2.5, 2.6, 2.5, 25, 270), arc(2.7, 7.5, 2.7, 2.5, 90, -160))] },
  T: { w: 6.0, u: [[[0, 0], [6, 0]], [[3, 0], [3, 10]]] },
  U: { w: 6.0, u: [cat([[0, 0], [0, 7]], arc(3, 7, 3, 3, 180, 360), [[6, 0]])] },
  V: { w: 6.4, u: [[[0, 0], [3.2, 10], [6.4, 0]]] },
  X: { w: 6.0, u: [[[0, 0], [6, 10]], [[6, 0], [0, 10]]] },
  '+': { w: 4.4, u: [[[0, 5], [4.4, 5]], [[2.2, 2.8], [2.2, 7.2]]] },
  // numerals, all 5.4 wide so the clock doesn't jump
  '0': { w: 5.4, u: [arc(2.7, 5, 2.7, 5, -84, 264)] },
  '1': { w: 5.4, u: [[[1.2, 2.2], [3.3, 0], [3.3, 10]]] },
  '2': { w: 5.4, u: [cat(arc(2.7, 2.7, 2.6, 2.7, 160, -25), [[0, 10], [5.5, 10]])] },
  '3': { w: 5.4, u: [cat(arc(2.6, 2.5, 2.5, 2.5, 155, -90), arc(2.6, 7.5, 2.8, 2.5, 90, -155))] },
  '4': { w: 5.4, u: [[[4.0, 10], [4.0, 0], [0, 7.0], [5.6, 7.0]]] },
  '5': { w: 5.4, u: [cat([[5.1, 0], [0.8, 0], [0.4, 4.6]], arc(2.6, 6.9, 2.8, 3.1, 135, -155))] },
  '6': { w: 5.4, u: [cat(arc(5.4, 6.8, 5.1, 6.8, 108, 180), arc(2.75, 6.9, 2.6, 3.1, 180, -180))] },
  '7': { w: 5.4, u: [[[0, 0], [5.4, 0], [1.8, 10]]] },
  '8': { w: 5.4, u: [cat(arc(2.7, 2.45, 2.25, 2.45, -90, 270), arc(2.7, 7.4, 2.7, 2.6, 90, -270))] },
  ':': { w: 0.6, u: null, dots: true },
};
// 9 = 6 turned round
GL['9'] = { w: 5.4, u: GL['6'].u.map(st => st.map(([x, y]) => [5.4 - x, 10 - y])) };

const TRACK = 2.6;
export function wordWidth(str, h, track = TRACK) {
  let x = 0; for (const ch of str) x += ch === ' ' ? 4.2 : GL[ch].w + track; return (x - track) * h / 10;
}
// a word as neon tubes: top-left (x0, ytop) in metres (y up), cap height h. Returns {tubes, w, bb, glyphs:[{ch, tubes}]}
export function word(str, x0, ytop, h, opt = {}) {
  const tubes = [], glyphs = []; let x = x0; const track = opt.track ?? TRACK;
  const D = opt.D ?? Math.min(0.016, Math.max(0.008, h * 0.045));
  for (const ch of str) {
    if (ch === ' ') { x += 4.2 * h / 10; continue; }
    const L = GL[ch]; if (!L) throw new Error('no glyph ' + ch);
    const gt = [];
    if (L.dots) {
      for (const [a, b] of [[2.6, 3.6], [6.4, 7.4]]) gt.push(tubeFromStrokes([[[x, ytop - a * h / 10], [x, ytop - b * h / 10]]], { fil: h * 0.05, D, ties: false, ...opt }));
    } else gt.push(tubeFromStrokes(L.u.map(st => st.map(([gx, gy]) => [x + gx / 10 * h, ytop - gy / 10 * h])), { fil: h * 0.06, D, ...opt }));
    tubes.push(...gt); glyphs.push({ ch, tubes: gt });
    x += (L.w + track) * h / 10;
  }
  const w = x - x0 - track * h / 10;
  return { tubes, glyphs, w, bb: [x0, ytop - h, x0 + w, ytop] };
}
