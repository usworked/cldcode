// The top room, seen at last: one room, one table, one tower, and the same three again on either side of it.
import { clamp, lerp, TAU, RAD, hash, vnoise, ss, sss, seg, eo, eio, add, sub, mul, nrm, len, mv, cam } from './util.js';
import { K, gl, gold, grad, rgrad, air, path, addTo, fillP, glow, rgba, mixc, dimc, starPath, steppedArch, sparkle, bb } from './deco.js';
import { plane, mirror, night, blocks, street, tower, archWindow, roundWindow, S, T, ROOM, TABLE, EDGE } from './world.js';
import { tl, quad3, box3 } from './sets.js';
import { rig, handJoints } from './rig.js';
import { sculpt } from './sculpt.js';
import { frameYZ } from './util.js';

// ---------------------------------------------------------------- four frames for one place
// room metres → the tower whose crown this room is (and the street outside); → the model on the table; → the room that tower stands in
export const TOP = 86;
export const toOut = p => add(p, [0, TOP, 0]), toModel = p => mul(sub(p, [0, TABLE, 0]), S), fromModel = p => add(mul(p, 1 / S), [0, TABLE, 0]), toNext = p => fromModel(toOut(p));
const lift = (o, f) => ({ ...o, pos: f(o.pos), ...(o.look ? { look: f(o.look) } : {}) });
export const rcam = o => { const c = { o, C: cam(o) }; const lazy = (k, f) => { let v; Object.defineProperty(c, k, { get: () => v ??= cam(lift(o, f)) }); }; lazy('O', toOut); lazy('K', toModel); lazy('G', toNext); return c; };
export const outCam = o => ({ o, C: cam(o), G: cam(lift(o, fromModel)) });       // for a camera given in the small street's metres

// ---------------------------------------------------------------- the room
// moon: the round window; lit: the lamp in the ceiling; out(R): whoever stands outside the great window
export function room(g, R, { k = 1, moon = 1, lit = 0, hide = null, win = true, out = null, floor = true, trim = 1, wall = 1, outK = 1, outHide = null, glowK = 1, moonHole = null } = {}) {
  const { C } = R, X = ROOM.hw, Z0 = ROOM.z0, Z1 = ROOM.z1, H = ROOM.h, back = C.F[2] < .1;
  night(g, C, { s: 1, y0: 0, k: k * (1 + .2 * lit), moon, hide, front: true, frontStars: 1, frontWin: win ? 1 : 0, wall, floorFade: 1.5, glowK, moonHole });
  if (lit > 0) { g.save(); g.globalCompositeOperation = 'lighter'; const c = C.P(0, 9.5, 0), r = 13 * C.f / Math.max(1.5, c[2]); g.fillStyle = rgrad(g, clamp(c[0], -900, 2800), clamp(c[1], -900, 1900), 0, clamp(r, 400, 4200), [[0, '#C98A3A', .50 * lit], [.5, '#8A4E22', .30 * lit], [1, '#4A2436', .10 * lit]]); g.fillRect(0, 0, 1920, 1080); g.restore(); }
  if (win) { // the great stepped window towards the street
    const F = plane(C, [0, 0, Z0], [1, 0, 0], [0, 1, 0]), A = steppedArch(ROOM.F.w, ROOM.F.h, 3).map(p => [p[0], p[1] + ROOM.F.y]), q = F.poly(A); if (q.length > 2 && C.F[2] < .9) {
      const pm = F.px(clamp(C.pos[0], -4, 4), 5); let who = null; archWindow(g, F, A, { light: 0, pm, dark: '#1A0C18', inside: () => { night(g, R.O, { front: true, frontStars: 1, moon: 0, k: outK, hide: outHide }); blocks(g, R.O, {}); if (out) who = out(R); }, bars: 0 });
      winBars(g, F, A, pm); if (who) { const m = who.img; g.save(); g.clip(path(q, true)); g.globalAlpha = who.k; g.imageSmoothingQuality = 'high'; g.drawImage(m.cv, m.sx, m.sy, m.sw, m.sh, m.x0, m.y0, m.w, m.h); g.restore(); }      // his own light washes over the glazing bars: they may not cut his smile
      for (const j of [1, 2]) { const Q = F.poly(steppedArch(ROOM.F.w + j * 1.1, ROOM.F.h + j * .55, 3).map(p => [p[0], Math.max(0, p[1] + ROOM.F.y)])); if (Q.length > 2) gl(g, Q, clamp(pm * (j === 1 ? .07 : .15), .5, 14), { close: true, sheen: .34, dim: .1 * (1 - lit) }); } gl(g, q, clamp(pm * .16, .6, 16), { close: true, sheen: .36 }); } }
  if (trim) { const o = { dim: .25 * (1 - lit), a: trim }; for (const x of [-X, X]) for (const z of [Z0, Z1]) { tl(g, C, [x, 0, z], [x, H, z], .07, o); tl(g, C, [x * .985, 0, z], [x * .985, H, z], .02, o); } for (const y of [H - .04, H - .30]) { tl(g, C, [-X, y, Z1], [X, y, Z1], y > H - .1 ? .09 : .03, o); tl(g, C, [-X, y, Z0], [X, y, Z0], y > H - .1 ? .09 : .03, o); for (const x of [-X, X]) tl(g, C, [x, y, Z0], [x, y, Z1], y > H - .1 ? .09 : .03, o); }
    for (const [y, w] of [[1.18, .06], [1.30, .02], [.16, .04]]) { tl(g, C, [-X, y, Z1], [X, y, Z1], w, o); for (const x of [-X, X]) tl(g, C, [x, y, Z0], [x, y, Z1], w, o); if (Math.abs(C.F[2]) < .98 || back) for (const s of [-1, 1]) tl(g, C, [s * (ROOM.F.w / 2 + 1.2), y, Z0], [s * X, y, Z0], w, o); } }
  if (floor) { const q = C.poly([[-X, 0, Z0], [X, 0, Z0], [X, 0, Z1], [-X, 0, Z1]]); if (q.length > 2) { const b = bb(q); g.save(); g.clip(path(q, true)); g.globalAlpha *= +floor; g.fillStyle = grad(g, 0, clamp(b[1], -1000, 1080), 0, clamp(b[3], 0, 2500), [[0, mixc('#22121C', '#7A4A24', .6 * lit)], [1, mixc('#0A0607', '#2A1712', .7 * lit)]]); g.fillRect(0, 0, 1920, 1080);
      if (moon > 0) { const m = C.P(0, -ROOM.O.y, Z1); if (m[2] > .2) glow(g, m[0], m[1], ROOM.O.r * 1.8 * C.f / m[2], '#E9C98A', .42 * moon, 1.25); }
      for (let i = 0; i < 48; i++) { const a = i / 48 * TAU, r1 = Math.min(X / Math.max(.001, Math.abs(Math.cos(a))), Z1 / Math.max(.001, Math.abs(Math.sin(a)))) * .97; tl(g, C, [Math.cos(a) * 2.6, 0, Math.sin(a) * 2.6], [Math.cos(a) * r1, 0, Math.sin(a) * r1], i % 4 ? .012 : .03, { dim: i % 4 ? .45 : .2 }); } for (const r of [2.6, 2.75, 5.2]) { const P = []; for (let i = 0; i <= 72; i++) P.push([Math.cos(i / 72 * TAU) * r, 0, Math.sin(i / 72 * TAU) * r]); for (let i = 0; i < 72; i++) tl(g, C, P[i], P[i + 1], r === 2.75 ? .014 : .035, { dim: .25 }); }
      g.restore(); } }
}
function winBars(g, F, A, pm) { // the same sunburst he saw from the street, from the other side of the glass
  const q = F.poly(A), P = path(q, true), w = ROOM.F.w, y0 = ROOM.F.y, h = ROOM.F.h, a = new Path2D(), b = new Path2D(), ln = (o, u, v) => { const l = F.line(u, v); if (l) addTo(o, l); }; g.save(); g.clip(P); for (const k of [-.30, -.12, .12, .30]) ln(a, [k * w, y0], [k * w, y0 + h * .56]); for (const k of [.14, .28, .42]) ln(b, [-w / 2, y0 + h * k], [w / 2, y0 + h * k]); ln(a, [-w / 2, y0 + h * .56], [w / 2, y0 + h * .56]); for (let i = 0; i <= 12; i++) { const t = Math.PI * i / 12; ln(b, [Math.cos(t) * w * .09, y0 + h * .56 + Math.sin(t) * w * .09], [Math.cos(t) * w * .9, y0 + h * .56 + Math.sin(t) * w * .9]); }
  g.strokeStyle = '#0A0607'; g.lineWidth = clamp(pm * .13, 1, 14); g.stroke(a); g.lineWidth = clamp(pm * .09, .8, 9); g.stroke(b); const B = bb(q); gl(g, a, clamp(pm * .045, .5, 5), { box: B }); gl(g, b, clamp(pm * .028, .4, 3.4), { box: B, dim: .1 }); g.restore();
}

// ---------------------------------------------------------------- the table
// its top is the street; sw = the lever (0 night, 1 day); title: 0..1 the maker's plate on the side towards the moon, sheen = 0..1 sweep of light across it
export function table(g, R, { lit = 0, sw = 0, title = 0, sheen = -1, top = true, refl = null, k = 1, warm = 0 } = {}) {
  const { C, K: M } = R, c = (h, w = .5) => mixc(h, '#6B3F1E', lit * w), X = 1.25, a = -1.267, b = .75, o = { dim: .15 };
  box3(g, C, [-X, 0, a], [X, .075, b], c('#1B1114'), .012, o); box3(g, C, [-X + .05, .075, a + .05], [X - .05, .13, b - .05], c('#160D10'), .008, o); box3(g, C, [-X + .10, .13, a + .10], [X - .10, .545, b - .10], c('#1D1216'), .008, o);
  for (const [z, s] of [[a + .10, -1], [b - .10, 1]]) if ((C.pos[2] - z) * s > 0) { const F = plane(C, [0, .13, z + s * .001], [1, 0, 0], [0, 1, 0]), px = F.px(0, .2), p = new Path2D(), W = X - .10; for (let i = -14; i <= 14; i++) { const x = i * W / 14.5; if (Math.abs(x) < (s > 0 ? .50 : .13)) continue; for (const d of [-.012, .012]) { const l = F.line([x + d, .02], [x + d, .395]); if (l) addTo(p, l); } } gl(g, p, clamp(.006 * px, .4, 3), { box: bb(F.poly([[-W, 0], [W, 0], [W, .415], [-W, .415]]).concat([[0, 0]])), dim: .2 * (1 - lit) }); }
  for (const x of [-X + .10, X - .10]) if ((C.pos[0] - x) * x > 0) { const F = plane(C, [x, .13, (a + b) / 2], [0, 0, 1], [0, 1, 0]), px = F.px(0, .2), p = new Path2D(), W = (b - a) / 2 - .1; for (let i = -10; i <= 10; i++) for (const d of [-.012, .012]) { const l = F.line([i * W / 10.5 + d, .02], [i * W / 10.5 + d, .395]); if (l) addTo(p, l); } gl(g, p, clamp(.006 * px, .4, 3), { box: bb(F.poly([[-W, 0], [W, 0], [W, .415], [-W, .415]]).concat([[0, 0]])), dim: .3 }); }
  box3(g, C, [-X, .545, a], [X, .598, b], c('#221519'), .016, { dim: .05 });
  if (C.pos[2] < a) switchPlate(g, R, sw); if (C.pos[2] > b && title > 0) titlePlate(g, R, title, sheen);
  if (top && C.pos[1] > TABLE) street(g, M, { k, reflect: refl, warm });
}
// the little lever: night sky above, sunrise below. sw 0 = night, 1 = day
export function switchPlate(g, R, sw) {
  const F = plane(R.C, [0, .335, -1.170], [1, 0, 0], [0, 1, 0]), px = F.px(0, 0), w = .080, h = .125, A = [[-w, -h], [w, -h], [w, h * .52], [w * .80, h * .52], [w * .80, h * .70], [w * .58, h * .70], [w * .58, h * .86], [w * .34, h * .86], [w * .34, h], [-w * .34, h], [-w * .34, h * .86], [-w * .58, h * .86], [-w * .58, h * .70], [-w * .80, h * .70], [-w * .80, h * .52], [-w, h * .52]], q = F.poly(A); if (q.length < 3 || px < 60) return; const b = bb(q), P = (x, y) => F.P(x, y), sc = k => F.poly(A.map(p => [p[0] * k, p[1] * (1 - (1 - k) * w / h)]));
  g.save(); g.shadowColor = 'rgba(0,0,0,.7)'; g.shadowBlur = .016 * px; g.shadowOffsetY = .006 * px; g.shadowOffsetX = .003 * px; g.fillStyle = grad(g, b[0], b[1], b[2], b[3], [[0, '#FFE9A8'], [.16, '#C9973C'], [.42, '#7A5320'], [.64, '#D9A94E'], [.82, '#7A5320'], [1, '#4A2F10']]); g.fill(path(q, true)); g.restore();
  gl(g, q, clamp(.0026 * px, .8, 6), { close: true, sheen: .36 }); const inn = sc(.88); g.save(); g.fillStyle = grad(g, 0, b[1], 0, b[3], [[0, '#1C0E1A'], [.5, '#160B12'], [1, mixc('#1A0D0C', '#7A3E14', sw)]]); g.fill(path(inn, true)); g.clip(path(inn, true));
  // the sun at the foot, its rays climbing
  const c = P(0, -.108), r = .030 * px, k = .45 + .55 * sw; if (sw > 0) glow(g, c[0], c[1], r * 5.5, '#FFB23E', .85 * sw); for (let i = 0; i <= 18; i++) { const t0 = Math.PI * (i - .28) / 18, t1 = Math.PI * (i + .28) / 18, r0 = r * 1.22, r1 = r * (i % 2 ? 1.95 : 2.75); g.beginPath(); g.moveTo(c[0] + Math.cos(t0) * r0, c[1] - Math.sin(t0) * r0); g.lineTo(c[0] + Math.cos(t0) * r1, c[1] - Math.sin(t0) * r1); g.lineTo(c[0] + Math.cos(t1) * r1, c[1] - Math.sin(t1) * r1); g.lineTo(c[0] + Math.cos(t1) * r0, c[1] - Math.sin(t1) * r0); g.closePath(); g.fillStyle = rgrad(g, c[0], c[1], r0, r * 2.75, [[0, mixc('#B9862F', '#FFF1C0', sw), k + .2], [1, mixc('#5E3F14', '#E9C46A', sw), k]]); g.fill(); }
  g.fillStyle = rgrad(g, c[0] - r * .3, c[1] - r * .6, 0, r * 1.1, [[0, mixc('#C9973C', '#FFFBE8', sw)], [1, mixc('#7A5320', '#FFC95E', sw)]]); g.beginPath(); g.arc(c[0], c[1], r, Math.PI, TAU); g.closePath(); g.fill(); gl(g, [P(-.070, -.108), P(.070, -.108)], .0022 * px); for (const [y, x] of [[-.113, .064], [-.117, .056]]) gl(g, [P(-x, y), P(x, y)], .0012 * px, { dim: .3 });
  // moon and stars at the head
  const m = P(0, .083), R0 = .0155 * px, night = 1 - .6 * sw, mo = new Path2D(); mo.arc(m[0], m[1], R0, Math.PI * .28, Math.PI * 1.44); const e0 = [m[0] + R0 * Math.cos(Math.PI * 1.44), m[1] + R0 * Math.sin(Math.PI * 1.44)], e1 = [m[0] + R0 * Math.cos(Math.PI * .28), m[1] + R0 * Math.sin(Math.PI * .28)]; mo.bezierCurveTo(e0[0] - R0 * .75, e0[1] + R0 * .75, e1[0] - R0 * 1.20, e1[1] - R0 * .30, e1[0], e1[1]); if (night > .5) glow(g, m[0], m[1], R0 * 3.4, '#E9B870', .30 * night); g.fillStyle = grad(g, m[0] - R0, m[1] - R0, m[0] + R0, m[1] + R0, [[0, '#FFF6D8'], [.5, '#E9C46A'], [1, '#8A5E22']]); g.globalAlpha = night; g.fill(mo); for (const [x, y, z] of [[-.038, .072, .0085], [.036, .086, .0065], [.052, .056, .0085], [-.058, .050, .0060], [-.024, .052, .0045], [.026, .050, .0050], [-.050, .024, .0045], [.050, .026, .0045]]) { const p = new Path2D(), u = P(x, y); starPath(p, u[0], u[1], z * px, .14); g.fillStyle = '#F4D58C'; g.fill(p); } g.restore();
  gl(g, inn, clamp(.0016 * px, .6, 4), { close: true, dim: .1 }); gl(g, sc(.835), clamp(.0008 * px, .4, 2), { close: true, dim: .35 });
  for (const [x, y] of [[-.0725, .053], [.0725, .053], [-.0725, -.1165], [.0725, -.1165]]) { const z = P(x, y), r1 = .0034 * px; g.fillStyle = rgrad(g, z[0] - r1 * .4, z[1] - r1 * .4, 0, r1 * 1.2, [[0, '#FFF6D8'], [.6, '#C9973C'], [1, '#5E3F14']]); g.beginPath(); g.arc(z[0], z[1], r1, 0, TAU); g.fill(); g.strokeStyle = '#3A220A'; g.lineWidth = Math.max(.6, r1 * .28); g.beginPath(); g.moveTo(z[0] - r1 * .7, z[1] - r1 * .35); g.lineTo(z[0] + r1 * .7, z[1] + r1 * .35); g.stroke(); }
  // slot and lever
  const cap = (x0, y0, x1, y1) => { const o = [], rr = x1 - x0; for (let i = 0; i <= 10; i++) { const t = Math.PI * i / 10; o.push([Math.cos(t) * rr / 2, y1 - rr / 2 + Math.sin(t) * rr / 2]); } for (let i = 0; i <= 10; i++) { const t = Math.PI + Math.PI * i / 10; o.push([Math.cos(t) * rr / 2, y0 + rr / 2 + Math.sin(t) * rr / 2]); } return F.poly(o); };
  const ho = cap(-.0135, -.040, .0135, .040), hi = cap(-.0095, -.036, .0095, .036); g.fillStyle = grad(g, ho[0][0], 0, ho[10][0], 0, [[0, '#8A5E22'], [.5, '#F4D58C'], [1, '#6B4515']]); g.fill(path(ho, true)); gl(g, ho, Math.max(.6, .0012 * px), { close: true }); g.fillStyle = '#080404'; g.fill(path(hi, true));
  const a0 = P(0, 0), lv = leverAt(sw), e = R.C.P(lv[0], lv[1], lv[2]), dx = e[0] - a0[0], dy = e[1] - a0[1], n = Math.hypot(dx, dy) || 1, nx = -dy / n, ny = dx / n, wa = .0032 * px, wb = .0052 * px, stem = [[a0[0] + nx * wa, a0[1] + ny * wa], [e[0] + nx * wb, e[1] + ny * wb], [e[0] - nx * wb, e[1] - ny * wb], [a0[0] - nx * wa, a0[1] - ny * wa]]; g.fillStyle = grad(g, e[0] - nx * wb, e[1] - ny * wb, e[0] + nx * wb, e[1] + ny * wb, [[0, '#4A2F10'], [.35, '#FFF1C0'], [.6, '#C9973C'], [1, '#4A2F10']]); g.fill(path(stem, true)); const rr = .0115 * px; g.fillStyle = 'rgba(0,0,0,.4)'; g.beginPath(); g.arc(e[0] + rr * .25, e[1] + rr * .4, rr, 0, TAU); g.fill(); g.fillStyle = rgrad(g, e[0] - rr * .35, e[1] - rr * .4, 0, rr * 1.25, [[0, '#FFFDF0'], [.28, '#F4D58C'], [.7, '#B9862F'], [1, '#4A2F10']]); g.beginPath(); g.arc(e[0], e[1], rr, 0, TAU); g.fill();
}
export const leverAt = sw => [0, .335 + lerp(.027, -.027, sw), -1.202];
export function titlePlate(g, R, a, sheen) {
  const w = .80, h = .112, F = plane(R.C, [0, .335, .655], [1, 0, 0], [0, 1, 0]), px = F.px(0, 0), A = [[-w, -h], [w, -h], [w, h * .55], [w - .03, h * .55], [w - .03, h], [-w + .03, h], [-w + .03, h * .55], [-w, h * .55]], q = F.poly(A); if (q.length < 3) return; const b = bb(q), H = b[3] - b[1];
  g.save(); g.globalAlpha *= a; g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = .02 * px; g.fillStyle = grad(g, b[0], b[1], b[2], b[3], [[0, '#7A5320'], [.18, '#C9973C'], [.42, '#8A5E22'], [.70, '#D9A94E'], [1, '#6B4515']]); g.fill(path(q, true)); g.shadowBlur = 0; g.fillStyle = '#140C08'; g.fill(path(F.poly(A.map(p => [p[0] * .985, p[1] * .90])), true)); gl(g, q, clamp(.005 * px, .8, 6), { close: true, sheen: .4 }); gl(g, F.poly(A.map(p => [p[0] * .965, p[1] * .78])), clamp(.0022 * px, .6, 3), { close: true });
  const c = F.P(0, 0), set = z => { g.font = `${z}px Limelight`; g.letterSpacing = `${z * .10}px`; }; g.textAlign = 'center'; g.textBaseline = 'middle'; set(100); const wide = g.measureText('THE SMALL HOURS').width, fs = 100 * 1.30 * px / wide; set(fs); g.translate(c[0] + fs * .05, c[1] + fs * .045); g.fillStyle = grad(g, 0, -fs * .40, 0, fs * .40, [[0, '#FFF6D8'], [.42, '#F4D58C'], [.55, '#D9A94E'], [1, '#F1CB78']]); g.fillText('THE SMALL HOURS', 0, 0);
  if (sheen > 0 && sheen < 1) { g.globalCompositeOperation = 'source-atop'; } g.restore();
  if (sheen > 0 && sheen < 1) { g.save(); g.clip(path(q, true)); g.globalCompositeOperation = 'lighter'; const x = lerp(b[0] - H * 2, b[2] + H * 2, sheen); g.fillStyle = grad(g, x - H * 1.3, 0, x + H * 1.3, 0, [[0, '#FFF1C0', 0], [.5, '#FFF8E0', .42], [1, '#FFF1C0', 0]]); g.transform(1, 0, -.5, 1, .5 * (b[1] + b[3]) / 2, 0); g.fillRect(x - H * 1.3, b[1] - 4, H * 2.6, H + 8); g.restore(); }
  return b;
}
// the model itself, on the table
export function city(g, R, { light = 1, tw = {}, bk = 1, warm = 0, moon = 1, blk = {} } = {}) { if (+bk > 0) { g.save(); g.globalAlpha *= +bk; blocks(g, R.K, { warm, ...blk }); g.restore(); } tower(g, R.K, { light, moon, ...tw }); }
export const cityRefl = (g, R, { light = 1, tw = {} } = {}) => () => { const M = mirror(R.K); g.save(); g.globalAlpha *= .28; blocks(g, M, { k: .5 }); tower(g, M, { light, lw: .8, ...tw }); g.restore(); };

// ---------------------------------------------------------------- light on somebody in this room
export const rlook = ({ moon = 1, lamp = 0, lit = 0, fire = 0, at = [0, 1.385, -.13], from = [.10, .50, .86] } = {}) => {
  const L = []; if (lamp > .01) L.push({ p: at, c: [1, .84, .60], k: .88 * lamp, wrap: .08, r: .62, rim: 1.0 }); if (fire > .01) L.push({ p: [0, .95, -.42], c: [1, .56, .22], k: 1.15 * fire, wrap: .10, r: .8, rim: 1.4 });
  if (lit > .01) L.push({ d: [-.30, .88, .36], c: [1, .90, .70], k: .92 * lit, wrap: .20, rim: 1.0 }); const o = Math.min(1, lamp + fire + lit); if (L.length < 3 && moon > 0) L.push({ d: from, c: [.98, .88, .76], k: lerp(.72, .16, o) * moon, wrap: .16, rim: 1.3 }); if (L.length < 3) L.push({ d: lerp(0, 1, o) > .4 ? [-.62, .66, -.55] : [-.85, .30, -.30], c: [.86, .70, .90], k: lerp(.22, .34, o), wrap: .3, rim: 1.4 });
  return { lights: L.slice(0, 3), amb: [.56, .40, .50, .11 + .04 * lit] };
};
export const BLACK = { lights: [], amb: [0, 0, 0, 0], rim: [0, 0, 0, 0], dark: 1 };
// Move a pose so that its head lands on a point (room metres). For close shots, where only the head is in the picture.
export function headAt(pose, p) { const b = rig({ ...pose, at: [0, 0, 0] }); return { ...pose, at: sub(p, b.head) }; }
export function shoulderAt(pose, p, side = 'R') { const b = rig({ ...pose, at: [0, 0, 0] }), q = side === 'R' ? b.r.S : b.l.S; return { ...pose, at: sub(p, q) }; }
// Everything outside the band y0..y1 falls out of focus: the world becomes something you could pick up.
let tc = null; export function miniature(g, y0, y1, r = 8, soft = 260) {
  const W = 1920, H = 1080; if (!tc) { tc = document.createElement('canvas'); tc.width = W / 2; tc.height = H / 2; } const c = tc.getContext('2d'); c.globalCompositeOperation = 'copy'; c.filter = `blur(${r / 2}px)`; c.drawImage(g.canvas, 0, 0, W / 2, H / 2); c.filter = 'none'; c.globalCompositeOperation = 'destination-in'; const G = c.createLinearGradient(0, 0, 0, H / 2), a = v => clamp(v / H); G.addColorStop(0, '#000'); G.addColorStop(a(y0 - soft), '#000'); G.addColorStop(a(y0), 'rgba(0,0,0,0)'); G.addColorStop(a(y1), 'rgba(0,0,0,0)'); G.addColorStop(a(y1 + soft), '#000'); G.addColorStop(1, '#000'); c.fillStyle = G; c.fillRect(0, 0, W / 2, H / 2); c.globalCompositeOperation = 'source-over'; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.imageSmoothingQuality = 'high'; g.drawImage(tc, 0, 0, W, H); g.restore();
}
