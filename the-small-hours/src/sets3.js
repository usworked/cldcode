// The ledge under the lit window, and what fire does to a façade.
import { clamp, lerp, TAU, RAD, hash, vnoise, ss, sss, seg, eo, eio, ei, add, sub, mul, len, cam } from './util.js';
import { K, gl, gold, grad, rgrad, air, path, addTo, fillP, glow, rgba, mixc, dimc, starPath, steppedArch, sparkle, bb } from './deco.js';
import { plane, mirror, night, blocks, street, tower, archWindow, S, T, ROOM } from './world.js';
import { tl, quad3, box3 } from './sets.js';
import { flame, embers } from './sets2.js';

// Local frame of the ledge: x along the façade, y up from the ledge, z = 0 the wall, z < 0 the drop.
export const LG = { y: 83, z: -14, hw: 12.6, d: .78, top: 3.0, wx: i => -10.5 + 3 * i, n: 8, ww: 1.75, wh: 2.12, wy: .10 };
export const W = (x, y, z) => Array.isArray(x) ? [x[0], x[1] + LG.y, x[2] + LG.z] : [x, y + LG.y, z + LG.z];
export const lcam = o => cam({ ...o, pos: W(o.pos), look: W(o.look) });

// o: { light: the great window above, fire: i => 0..1 per window, heat: glow from below, broken: index of the window he came through, sky }
export function ledge(g, C, o = {}) {
  const { light = 1, fire = null, heat = 0, broken = -1, sky = true, t = 0, amb = 1, inside = null, below = true } = o, { hw, d, top } = LG, up = C.F[1] > -.35, side = Math.abs(C.F[0]) > .7;
  if (sky) night(g, C, { moon: .9, k: .85 });
  if (below && C.F[1] < .25) { blocks(g, C, { warm: heat * .5 }); street(g, C, { warm: heat * .55 }); const c = C.P(9, 0, -58); if (c[2] > 1 && heat > 0) glow(g, c[0], c[1], 46 * C.f / c[2], '#FF8A1E', .9 * heat); }
  // the crown, set back on the terrace: its great window
  if (C.pos[1] < LG.y + 40) tower(g, C, { light, only: [3, 4, 5, 6] });
  const F = plane(C, W(0, 0, 0), [1, 0, 0], [0, 1, 0]), px = F.px(clamp(C.pos[0], -hw, hw), 1.2), wc = (c, k) => mixc(dimc(c, amb), '#C4601E', .45 * heat * k);
  // the wall
  const wall = F.poly([[-hw, -60], [hw, -60], [hw, top], [-hw, top]]); if (wall.length > 2) { const a = F.P(0, top), b = F.P(0, -6); g.fillStyle = grad(g, 0, clamp(a[1], -2000, 2000), 0, clamp(b[1], -2000, 4000), [[0, mixc(wc('#3A2620', .3), '#B9742E', .40 * light)], [.30, wc('#2A1B1B', .6)], [1, wc('#150D10', 1)]]); g.fill(path(wall, true)); }
  // piers and storeys
  for (let i = 0; i <= LG.n; i++) { const x = -12 + 3 * i; for (const e of [-.42, -.30, .30, .42]) tl(g, C, W(x + e, -30, 0), W(x + e, top - .62, 0), Math.abs(e) > .4 ? .045 : .018, { dim: .12 }); }
  for (let f = 1; f < 9; f++) for (let i = 0; i < LG.n; i++) { const x = LG.wx(i), y = -3.6 * f + .1, q = F.poly([[x - .88, y], [x + .88, y], [x + .88, y + 2.2], [x - .88, y + 2.2]]); if (q.length < 3) continue; const k = heat * hash(f * 13 + i) ; fillP(g, q, k > .25 ? mixc('#C4601E', '#FFB23E', k) : '#0A0607'); gl(g, q, clamp(.03 * px, .5, 3), { close: true, dim: .35 }); }
  for (let f = 0; f < 9; f++) { tl(g, C, W(-hw, -3.6 * f - .62, 0), W(hw, -3.6 * f - .62, 0), .05, { dim: .25 }); tl(g, C, W(-hw, -3.6 * f - .80, 0), W(hw, -3.6 * f - .80, 0), .018, { dim: .4 }); }
  // windows of this floor
  for (let i = 0; i < LG.n; i++) { const x = LG.wx(i), A = steppedArch(LG.ww, LG.wh, 2, { sh: .13, sw: .16, cap: .10 }).map(p => [p[0] + x, p[1] + LG.wy]), q = F.poly(A); if (q.length < 3) continue; const f = fire ? clamp(fire(i)) : 0, b = bb(q), pw = F.px(x, 1);
    g.save(); g.clip(path(q, true)); g.fillStyle = grad(g, 0, b[1], 0, b[3], [[0, mixc('#0B0709', '#C4481A', f)], [.6, mixc('#120A0C', '#FF8A2E', f)], [1, mixc('#1B1012', '#FFC65A', f)]]); g.fillRect(b[0], b[1], b[2] - b[0], b[3] - b[1]); if (inside && inside.i === i) inside.draw(b, F); g.restore();
    if (i !== broken) { const p = new Path2D(); for (const u of [-.29, .29]) { const l = F.line([x + u, LG.wy], [x + u, LG.wy + LG.wh]); if (l) addTo(p, l); } for (const v of [.72, 1.42]) { const l = F.line([x - .87, LG.wy + v], [x + .87, LG.wy + v]); if (l) addTo(p, l); } g.save(); g.clip(path(q, true)); g.strokeStyle = '#0A0607'; g.lineWidth = clamp(.06 * pw, 1, 14); g.stroke(p); gl(g, p, clamp(.018 * pw, .5, 4), { box: b, dim: .2 }); g.restore(); }
    else { g.save(); g.fillStyle = '#EBDCC4'; for (let k = 0; k < 9; k++) { const a = hash(k * 3.3), e = k % 2 ? 1 : -1, P0 = F.P(x + e * .87, LG.wy + .2 + a * 1.7), P1 = F.P(x + e * (.87 - .10 - .18 * hash(k * 7)), LG.wy + .15 + a * 1.7), P2 = F.P(x + e * .87, LG.wy + .02 + a * 1.7); g.globalAlpha = .55; g.beginPath(); g.moveTo(P0[0], P0[1]); g.lineTo(P1[0], P1[1]); g.lineTo(P2[0], P2[1]); g.fill(); } g.restore(); }
    gl(g, q, clamp(.055 * pw, .8, 10), { close: true, sheen: .34 }); gl(g, F.poly(A.map(p => [x + (p[0] - x) * 1.13, p[1] + (p[1] > 1 ? .10 : -.04)])), clamp(.018 * pw, .5, 4), { close: true, dim: .2 }); }
  // the parapet: chevrons under the edge, and the light spilling over it
  { const p = new Path2D(), z = []; for (let i = 0; i <= 44; i++) z.push([-hw + i * 2 * hw / 44, i % 2 ? top - .14 : top - .46]); for (let i = 0; i < 44; i++) { const l = F.line(z[i], z[i + 1]); if (l) addTo(p, l); } gl(g, p, clamp(.022 * px, .5, 4), { box: bb(F.poly([[-hw, top - .6], [hw, top - .6], [hw, top], [-hw, top]]).concat([[0, 0]])), dim: .05 }); tl(g, C, W(-hw, top - .58, 0), W(hw, top - .58, 0), .035); }
  quad3(g, C, [W(-hw, top - .02, -.28), W(hw, top - .02, -.28), W(hw, top - .02, 0), W(-hw, top - .02, 0)], '#150C0B'); quad3(g, C, [W(-hw, top - .02, -.28), W(hw, top - .02, -.28), W(hw, top + .20, -.28), W(-hw, top + .20, -.28)], [[0, mixc('#6B4520', '#FFD98A', .55 * light)], [1, '#3A2313']], -Math.PI / 2); tl(g, C, W(-hw, top - .02, -.28), W(hw, top - .02, -.28), .035); tl(g, C, W(-hw, top + .20, -.28), W(hw, top + .20, -.28), .06, { sheen: .45 });
  { const c = C.P(W(0, top + .4, 0)); if (c[2] > .3 && light > 0) { g.save(); g.globalCompositeOperation = 'lighter'; const w = 6.4 * C.f / c[2], y = c[1]; g.fillStyle = rgrad(g, c[0], y, 0, w, [[0, '#FFB84E', .42 * light], [.4, '#E9A24A', .15 * light], [1, '#7A4417', 0]]); g.fillRect(0, 0, 1920, 1080); g.restore(); } }
  // the ledge itself
  quad3(g, C, [W(-hw - .2, 0, -d), W(hw + .2, 0, -d), W(hw + .2, 0, 0), W(-hw - .2, 0, 0)], [[0, wc('#4A322A', .5)], [1, wc('#2A1B1A', .8)]], Math.PI / 2);
  if (C.pos[2] < LG.z - d) quad3(g, C, [W(-hw - .2, -.34, -d), W(hw + .2, -.34, -d), W(hw + .2, 0, -d), W(-hw - .2, 0, -d)], [[0, wc('#5A3E2C', .5)], [1, wc('#1D1213', 1)]], -Math.PI / 2);
  if (C.pos[1] < LG.y - .34) quad3(g, C, [W(-hw - .2, -.34, -d), W(hw + .2, -.34, -d), W(hw + .2, -.34, 0), W(-hw - .2, -.34, 0)], '#1A0F10');
  tl(g, C, W(-hw - .2, 0, -d), W(hw + .2, 0, -d), .045, { sheen: .42 }); tl(g, C, W(-hw - .2, -.34, -d), W(hw + .2, -.34, -d), .03); tl(g, C, W(-hw - .2, -.10, -d), W(hw + .2, -.10, -d), .014, { dim: .2 }); tl(g, C, W(-hw, .002, 0), W(hw, .002, 0), .025, { dim: .2 });
  return F;
}
// Flames leaning out of the windows. k(i) = size, lean = −1..1 along the façade, out = metres towards the street
export function windowFires(g, C, t, k, { lean = 0, out = 0, only = null, line = 1 } = {}) {
  for (let i = 0; i < LG.n; i++) { if (only && !only(i)) continue; const f = k(i); if (f <= .02) continue; const x = LG.wx(i); for (const [dx, s, h] of [[-.42, .75, .8], [.40, .8, .9], [0, 1.1, 1.25]]) { const p = C.P(W(x + dx, .45, -.10 - out)); if (p[2] < .4) continue; const u = C.f / p[2]; flame(g, p[0], p[1], .78 * s * u, 2.5 * h * f * u, t + i * 1.7 + dx, { lean: lean, seed: i * 3 + dx * 5, k: clamp(f * 2.5), line }); } }
}
