// Lobby · Lift
import { clamp, lerp, seg, ss, sss, eio, eo, ei, eo5, back, hash, vnoise, twos, ignite, shake, add, sub, mul, nrm, cam, TAU, RAD, mv, mm, euler } from './util.js';
import { HIT, HB, at, pulse, SECTIONS } from './timeline.js';
import { K, gl, gold, grad, rgrad, air, path, addTo, fillP, glow, rgba, mixc, dimc, starPath, steppedArch, sparkle, vignette, bb } from './deco.js';
import { plane, mirror, night } from './world.js';
import { LB, lobby, liftFront, carInside, floorLight, dust, shaft, tl, quad3, box3 } from './sets.js';
import { walk, run, mixPose, poses } from './move.js';
import { rig } from './rig.js';
import { sculpt } from './sculpt.js';
import { fig, tipHat, hold, hang, LOOK } from './cast.js';
import { glassDrop } from './act1.js';

const thuds = (a, b, k = 1) => HB.filter(h => h.t >= a - 2.6 && h.t < b).map(h => ({ t: h.t, k: k * h.k }));
const jolt = (t, k = 3) => { let v = 0; for (const h of HB) { const d = t - h.t; if (d < 0) break; if (d < .4) v = Math.exp(-d * 14) * Math.cos(d * 60) * k * h.k; } return v; };
export const PRONE = { hip: [0, .17, 0], pel: [0, 86, 3], chest: [5, -8, 0], head: [8, -26, 0], fR: [.12, .06, -.92, 70, 0], fL: [-.12, .05, -.98, 66, 0], hR: { p: [.29, .06, .10], y: [-.15, 1, -.05], z: [0, 0, 1] }, hL: { p: [-.27, -.06, .12], y: [.15, 1, -.05], z: [0, 0, 1] }, gR: 'open', gL: 'open', eR: [1, -.4, -.3], eL: [-1, -.4, -.3], skirt: [0, 86, 0], flare: .3, collar: .6 };
export const KNEEL = { hip: [0, .52, -.06], pel: [0, 22, 0], chest: [0, 20, 0], head: [0, -12, 0], fR: [.12, 0, .34, 0, 6], fL: [-.12, .05, -.46, 58, 0], kR: [.2, .4, 1], hR: { p: [.22, -.46, .30], y: [0, -.9, .4], z: [-.5, 0, -.6] }, hL: { p: [-.22, -.52, .22], y: [0, -.9, .4], z: [.5, 0, -.6] }, skirt: [0, 20, 0], flare: .3, collar: .6 };
const STAND = { hip: [0, .945, 0], fR: [.10, 0, .04, 0, 9], fL: [-.09, 0, -.06, 0, -9], collar: .5 };

// ---------------------------------------------------------------- 7 · the lobby
const s7 = { id: 7, t0: HIT.slam, vig: .6, bloom: .5, draw(g, t, lt) {
  const w = twos(t), j = shake(lt, 15, 5, 30), p = lt / 2.3, C = cam({ pos: [0, lerp(.95, 1.35, ss(p)), lerp(-18.6, -17.2, eio(p))], look: [0, lerp(3.5, 3.9, p), 13], fov: 52, ox: 960 + j[0], oy: 540 + j[1] + jolt(t) }), jd = sss(t, 22.95, 23.3);
  lobby(g, C, { lit: .62, sway: .10 * Math.sin(t * 2.6) * Math.exp(-lt * .3) + .02 * Math.sin(t * 1.7), dial: 0, floor: () => floorLight(g, C, { ks: i => { const m = sss(t, 23.05 - i * .05 - .2, 23.2 - i * .05); return [mixc('#E9D9B8', '#1FA88A', m), .15 + .16 * m]; } }) });
  const up = poses(w, [[21.25, PRONE], [21.65, { ...KNEEL, head: [0, -20, 0] }], [21.95, KNEEL], [22.35, { ...STAND, chest: [0, 8, 0], head: [0, -8, 0] }], [22.6, { ...STAND, head: [0, -14, 0], chest: [0, -2, 0] }]]);
  const wk = sss(w, 22.5, 22.7), pose = { ...mixPose(up, walk((w - 22.5) * .95, { s: .26 }), wk), at: [0, 0, -14.2 + Math.max(0, w - 22.5) * .95] }; if (wk > 0) pose.head = [lerp(0, 0, wk), -16, 0];
  fig(g, C, pose, { lights: [{ d: [-.42, .55, -.72], c: [mixc('#FFEBC8', '#7FE0C8', jd * .8)].map(h => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255])[0], k: .74, wrap: .12, rim: 1 }, { d: [.7, .4, .5], c: [1, .76, .42], k: .30, wrap: .05, rim: 1.8 }], amb: [.5, .38, .48, .10] }, { ss: 1.5, reflect: .22, floorShadow: .7 });
  dust(g, C, t, [{ t: HIT.slam, k: 2.4 }, ...thuds(HIT.slam + .1, t)], { z0: -15, n: 26 });
} };

// ---------------------------------------------------------------- 8 · a wall of jade
// Inner side of the street front: doors shut, six tall windows. out(b) paints what is outside.
function front(g, C, out, lit = 1) {
  const z = LB.z0, F = plane(C, [0, 0, z], [1, 0, 0], [0, 1, 0]), px = F.px(0, 4), wall = F.poly([[-20, 0], [20, 0], [20, 13], [-20, 13]]); air(g, wall, [[0, '#191013'], [1, '#0A0607']], -Math.PI / 2, { box: [0, -200, 1920, 900] });
  const wins = []; for (const sg of [-1, 1]) for (const i of [0, 1, 2]) wins.push(steppedArch(2.9, 9.8, 3).map(p => [p[0] + sg * (5.6 + i * 4.0), p[1] + 1.5]));
  const all = new Path2D(); for (const A of wins) addTo(all, F.poly(A), true); g.save(); g.clip(all); out(F); g.restore();
  for (const A of wins) { const q = F.poly(A), b = bb(q), xs = A.map(p => p[0]), x0 = Math.min(...xs), x1 = Math.max(...xs), p = new Path2D(), m = (x0 + x1) / 2; for (const u of [-.48, .48]) { const l = F.line([m + u, 1.5], [m + u, 10.5]); if (l) addTo(p, l); } for (const v of [3.7, 5.9, 8.1]) { const l = F.line([x0, v], [x1, v]); if (l) addTo(p, l); } g.save(); g.clip(path(q, true)); g.strokeStyle = '#0A0607'; g.lineWidth = clamp(.12 * px, 1, 10); g.stroke(p); gl(g, p, clamp(.035 * px, .6, 3), { box: b, dim: .35 }); g.restore(); gl(g, q, clamp(.13 * px, 1, 9), { close: true, sheen: .4, dim: .15 }); gl(g, F.poly(A.map(p => [m + (p[0] - m) * 1.16, p[1] + (p[1] > 5 ? .24 : -.12)])), clamp(.04 * px, .6, 3), { close: true, dim: .4 }); }
  for (let i = 2; i >= 0; i--) gl(g, F.poly([[-2.6 - i * .32, 0], [-2.6 - i * .32, 6.4 + i * .32], [2.6 + i * .32, 6.4 + i * .32], [2.6 + i * .32, 0]]), clamp((i % 2 ? .05 : .10) * px, .6, 7), { dim: .3 });
  for (const sg of [-1, 1]) { const q = F.poly([[0, 0], [sg * 2.6, 0], [sg * 2.6, 6.4], [0, 6.4]]); air(g, q, [[0, '#4A2F14'], [1, '#1B100A']], sg > 0 ? 0 : Math.PI); gl(g, q, clamp(.05 * px, .6, 4), { close: true, dim: .35 }); for (const r of [.55, 1.05, 1.55, 2.05]) { const p = []; for (let i = 0; i <= 24; i++) { const a = -Math.PI / 2 + Math.PI * i / 24; p.push([sg * Math.cos(a) * r, 3.1 + Math.sin(a) * r]); } gl(g, F.poly(p), clamp(.045 * px, .5, 3), { dim: .3 }); } }
  for (const [y, w] of [[12.3, .12], [.9, .05]]) for (const sg of [-1, 1]) { const l = F.line([sg * (y < 2 ? 4 : 0), y], [sg * 20, y]); if (l) gl(g, l, clamp(w * px, .6, 6), { dim: .3 }); }
  return F;
}
// The sleeve as a landscape: a horizontal cylinder of cloth. bx = where the button is, in the plane's metres.
export function sleeveWall(g, F, bx, { tip = 34, dir = 1 } = {}) {
  const X = u => bx + dir * u, y0 = -1, y1 = 17, edge = []; for (let i = 0; i <= 20; i++) { const a = -Math.PI / 2 + Math.PI * i / 20; edge.push([X(tip - 5 + Math.cos(a) * 7), 8 + Math.sin(a) * 9.2]); }
  const body = [[X(-70), y0 - .4], ...edge, [X(-70), y1 + .4]], q = F.poly(body); if (q.length < 3) return; const b = bb(q), top = F.P(X(0), y1)[1], bot = F.P(X(0), y0)[1]; g.save(); g.clip(path(q, true));
  g.fillStyle = grad(g, 0, top, 0, bot, [[0, '#6FE0C0'], [.16, '#35BE9E'], [.42, '#17806A'], [.74, '#0B4F47'], [1, '#04211F']]); g.fillRect(-50, top - 60, 2100, bot - top + 200);
  // folds: crescents of light and shade gathered towards the elbow
  for (let i = 0; i < 11; i++) { const u = 4.5 + i * 2.75 + hash(i) * 1.1, bend = 2.6 + 1.6 * hash(i * 3), P = []; for (let k = 0; k <= 14; k++) { const v = k / 14; P.push([X(u + Math.sin(v * Math.PI) * bend), lerp(y0, y1, v)]); } for (let k = 14; k >= 0; k--) { const v = k / 14; P.push([X(u + Math.sin(v * Math.PI) * (bend + 1.5 + hash(i * 7)) + .1), lerp(y0, y1, v)]); } const s = F.poly(P); if (s.length < 3) continue; const sb = bb(s); g.fillStyle = grad(g, sb[0], 0, sb[2], 0, dir > 0 ? [[0, '#03201D', .55], [1, '#8FF0D4', .16]] : [[0, '#8FF0D4', .16], [1, '#03201D', .55]]); g.fill(path(s, true)); }
  // cuff: a turned-back band between two pipings
  const c = F.poly([[X(-3.4), y0 - 1], [X(3.4), y0 - 1], [X(3.4), y1 + 1], [X(-3.4), y1 + 1]]); if (c.length > 2) { const cb = bb(c); g.fillStyle = grad(g, cb[0], 0, cb[2], 0, [[0, '#8FF0D4', .22], [.5, '#8FF0D4', .06], [1, '#03201D', .35]]); g.fill(path(c, true)); }
  const pp = F.px(X(0), 6); for (const u of [-3.4, 3.4]) { const l = F.line([X(u), y0 - 1], [X(u), y1 + 1]); if (l) gl(g, l, clamp(.42 * pp, 1, 40), { sheen: .3 }); }
  g.restore(); gl(g, q, clamp(.30 * pp, 1, 26), { sheen: .4 });
  button(g, F, X(0), 6.2, 2.05);
}
export function button(g, F, x, y, r, a = 1) { const c = F.P(x, y), R = r * F.px(x, y); if (c[2] < .02) return; g.save(); g.globalAlpha *= a; g.fillStyle = rgba('#021412', .6); g.beginPath(); g.arc(c[0] + R * .10, c[1] + R * .14, R * 1.06, 0, TAU); g.fill(); g.fillStyle = gold(g, c[0] - R, c[1] - R, c[0] + R, c[1] + R, .32); g.beginPath(); g.arc(c[0], c[1], R, 0, TAU); g.fill(); g.fillStyle = rgrad(g, c[0] - R * .3, c[1] - R * .35, 0, R * 1.1, [[0, '#0F5F55'], [1, '#03201E']]); g.beginPath(); g.arc(c[0], c[1], R * .82, 0, TAU); g.fill(); const p = new Path2D(); starPath(p, c[0], c[1], R * .74, .15); g.fillStyle = gold(g, c[0] - R, c[1] - R, c[0] + R, c[1] + R, .38); g.fill(p); g.strokeStyle = '#FFF1C0'; g.lineWidth = Math.max(.6, R * .02); g.stroke(p); g.lineWidth = Math.max(.7, R * .035); g.strokeStyle = '#FFF1C0'; g.beginPath(); g.arc(c[0], c[1], R * .985, Math.PI * .95, Math.PI * 1.6); g.stroke(); g.restore(); return [c[0], c[1], R]; }
const s8 = { id: 8, t0: 23.30, vig: .6, bloom: .55, draw(g, t, lt) {
  const w = twos(t), C = cam({ pos: [0, 1.25, lerp(-7.4, -6.9, lt / 2.7)], look: [0, 3.95, -19.6], fov: 53, oy: 540 + jolt(t, 4) });
  const bx = t < 25.35 ? lerp(-66, -9.6, eo(seg(t, 23.42, HIT.button))) : lerp(-9.6, -76, ei(seg(t, 25.35, 26.25))), jd = clamp(Math.min(sss(t, 23.6, 24.1), 1 - sss(t, 25.6, 26.05)));
  const F = front(g, C, () => { night(g, C, { moon: 0, k: .9, front: true, floorFade: 1.2 }); const q = plane(C, [0, 0, -23.2], [1, 0, 0], [0, 1, 0]); sleeveWall(g, q, bx, { tip: 36 }); });
  // floor with the colour of what goes by
  quad3(g, C, [[-14, 0, LB.z0], [14, 0, LB.z0], [14, 0, -6], [-14, 0, -6]], [[0, '#1A1013'], [1, '#080506']], -Math.PI / 2);
  { const M = mirror(C), q = C.poly([[-14, 0, LB.z0], [14, 0, LB.z0], [14, 0, -7.2], [-14, 0, -7.2]]); g.save(); g.clip(path(q, true)); g.globalAlpha = .26; const FM = plane(M, [0, 0, LB.z0], [1, 0, 0], [0, 1, 0]); for (const sg of [-1, 1]) for (const i of [0, 1, 2]) { const s = FM.poly(steppedArch(2.9, 9.8, 3).map(p => [p[0] + sg * (5.6 + i * 4), p[1] + 1.5])); if (s.length < 3) continue; const on = clamp((bx + 36 + 2 - sg * (5.6 + i * 4)) / 3); g.fillStyle = rgba(mixc('#2A1424', '#1FA88A', on), .9); g.fill(path(s, true)); gl(g, s, 2, { close: true, dim: .3 }); } g.restore(); }
  for (const sg of [-1, 1]) { tl(g, C, [sg * 2.5, .001, LB.z0], [sg * 2.5, .001, -7.2], .09, { dim: .2 }); tl(g, C, [sg * 2.85, .001, LB.z0], [sg * 2.85, .001, -7.2], .035, { dim: .4 }); }
  // light through each window, fanning towards us
  g.save(); g.globalCompositeOperation = 'lighter'; for (const sg of [-1, 1]) for (const i of [0, 1, 2]) { const cx = sg * (5.6 + i * 4), on = clamp((bx + 38 - cx) / 3), bt = clamp(1 - Math.abs(bx - cx) / 3.2), q = C.poly([[cx - 1.2, .004, LB.z0 + .2], [cx + 1.2, .004, LB.z0 + .2], [cx * .55 + 2.0, .004, -7.6], [cx * .55 - 2.0, .004, -7.6]]); if (q.length < 3) continue; const b = bb(q); g.fillStyle = grad(g, 0, b[1], 0, b[3], [[0, mixc('#8A7A90', '#35D0AC', on), .10 + .26 * on], [1, mixc('#8A7A90', '#1FA88A', on), 0]]); g.fill(path(q, true)); if (bt > 0) { g.fillStyle = grad(g, 0, b[1], 0, b[3], [[0, '#E9C46A', .5 * bt], [1, '#E9C46A', 0]]); g.fill(path(q, true)); } } g.restore();
  if (t > HIT.button - .3 && t < 26) { const c = plane(C, [0, 0, -23.2], [1, 0, 0], [0, 1, 0]).P(bx, 6.2), k = Math.exp(-Math.abs(t - HIT.button) * 3.0); glow(g, c[0], c[1], 620, '#E9A24A', .42 * k); sparkle(g, c[0], c[1], 120 * k, .7 * k, '#FFD98A'); }
  // he backs away
  const u = clamp((w - 23.6) / 2.4), z = lerp(-13.0, -11.1, ss(u)), wk = sss(w, 23.7, 23.95) * (1 - sss(w, 24.7, 24.95)) + sss(w, 25.5, 25.7), P = mixPose({ ...STAND, head: [0, -16, 0] }, walk(-(w - 23.6) * 1.0, { s: .22 }), clamp(wk));
  const pose = { ...P, at: [0, 0, z], yaw: 180, head: [lerp(0, 20, sss(w, 24.55, 24.85)), -18, 0], hR: { p: [.34, -.44, -.06], y: [.35, -.9, -.1], z: [-.5, 0, -1] }, hL: { p: [-.36, -.40, .02], y: [-.4, -.9, 0], z: [.5, 0, -1] }, gR: 'open', gL: 'open' };
  fig(g, C, pose, { lights: [{ d: [.25, .45, -.86], c: [lerp(.6, .30, jd), lerp(.52, 1, jd), lerp(.66, .80, jd)], k: lerp(.22, .55, jd), wrap: .02, rim: 2.2 }, { d: [.8, .4, -.5], c: [1, .8, .45], k: .55 * Math.exp(-Math.abs(t - HIT.button) * 3), wrap: .02, rim: 2 }], amb: [.42, .38, .48, .035], rim: [.75, .85, .55, 1] }, { ss: 1.5, reflect: .3, floorShadow: .5 });
} };

// ---------------------------------------------------------------- 9 · the dial, then the doors
const FL = ['24', '21', '18', '15', '12', '9', '6', '3', 'G'];
const dialPos = t => { let v = 0; [HIT.dial1, HIT.dial2, HIT.dial3, HIT.dial4].forEach(h => { const d = t - h; if (d > 0) v += 2 * (1 - Math.exp(-d * 16) * Math.cos(d * 38)); }); return v > 8 ? 8 - (v - 8) * .55 : v; };      // the needle bounces off its stop pin
const s9a = { id: 9, t0: 26.0, vig: .6, bloom: .5, draw(g, t, lt) {
  const v = dialPos(t), j = jolt(t, 3), cx = 960, cy = 800 + j, R = lerp(560, 600, lt / 2.8), lamp = 0;
  g.fillStyle = rgrad(g, cx, cy, 80, 1250, [[0, '#2A1A14'], [.6, '#160E10'], [1, '#080506']]); g.fillRect(0, 0, 1920, 1080);
  // moonlight, with something passing in front of it
  g.save(); g.globalCompositeOperation = 'lighter'; const s = ((t * .8) % 3) - .6; g.fillStyle = grad(g, 1920 * s - 500, 0, 1920 * s + 500, 0, [[0, '#1FA88A', 0], [.5, '#1FA88A', .12], [1, '#1FA88A', 0]]); g.fillRect(0, 0, 1920, 1080); g.restore();
  const semi = r => { const p = new Path2D(); p.arc(cx, cy, r, Math.PI, 0); return p; }, box = [cx - R, cy - R, cx + R, cy];
  for (const [k, w] of [[1.42, 5], [1.34, 2], [1.24, 12]]) gl(g, semi(R * k), w, { box, sheen: .3 + k * .1 });
  { const p = semi(R * 1.2); p.closePath(); g.fillStyle = rgrad(g, cx, cy, 60, R * 1.2, [[0, '#6B4520'], [.6, '#3E2611'], [1, '#22140B']]); g.fill(p); }
  for (let i = 0; i < 36; i++) { const a = Math.PI * (1 + i / 36), p = new Path2D(); p.moveTo(cx + Math.cos(a) * R * .22, cy + Math.sin(a) * R * .22); p.lineTo(cx + Math.cos(a) * R * .70, cy + Math.sin(a) * R * .70); gl(g, p, i % 4 ? 1.2 : 3, { box, dim: .3 }); }
  gl(g, semi(R * .72), 3, { box }); gl(g, semi(R * 1.16), 3, { box }); gl(g, semi(R * .22), 4, { box });
  g.textAlign = 'center'; g.textBaseline = 'middle'; for (let i = 0; i < 9; i++) { const a = Math.PI * (1 + (i + .5) / 9), x = cx + Math.cos(a) * R * .95, y = cy + Math.sin(a) * R * .95, on = clamp(1 - Math.abs(v - i) * 1.4); g.save(); g.translate(x, y); g.rotate(a + Math.PI / 2); g.font = `${Math.round(R * .20)}px "Italiana"`; g.fillStyle = '#120A05'; g.fillText(FL[i], 2, 3); g.fillStyle = on > .05 ? mixc('#C9963E', '#FFF6D8', on) : gold(g, -60, -40, 60, 40, .4); g.fillText(FL[i], 0, 0); g.restore(); if (on > .1) glow(g, x, y, R * .30, '#FFB84E', .35 * on); const b = Math.PI * (1 + i / 9); if (i) { const p = new Path2D(); p.moveTo(cx + Math.cos(b) * R * .80, cy + Math.sin(b) * R * .80); p.lineTo(cx + Math.cos(b) * R * 1.12, cy + Math.sin(b) * R * 1.12); gl(g, p, 2, { box, dim: .2 }); } }
  const a = Math.PI * (1 + (v + .5) / 9); g.save(); g.translate(cx, cy); g.rotate(a); g.fillStyle = 'rgba(0,0,0,.45)'; g.beginPath(); g.moveTo(-90, -6); g.lineTo(R * .80, 9); g.lineTo(-90, 26); g.fill(); g.fillStyle = grad(g, 0, -14, 0, 14, [[0, '#FFF6D8'], [.45, '#E9C46A'], [1, '#5E3F14']]); g.beginPath(); g.moveTo(-110, -9); g.lineTo(R * .66, -5); g.lineTo(R * .66, -20); g.lineTo(R * .84, 0); g.lineTo(R * .66, 20); g.lineTo(R * .66, 5); g.lineTo(-110, 9); g.closePath(); g.fill(); g.restore();
  g.fillStyle = rgrad(g, cx - 18, cy - 20, 2, 74, [[0, '#FFF1C0'], [.4, '#B9862F'], [1, '#3E2611']]); g.beginPath(); g.arc(cx, cy, 62, 0, TAU); g.fill();
  g.fillStyle = grad(g, 0, cy, 0, 1080, [[0, '#1B110E'], [1, '#0A0607']]); g.fillRect(0, cy + 2, 1920, 300); gl(g, [[0, cy + 4], [1920, cy + 4]], 9, { sheen: .5 }); gl(g, [[0, cy + 24], [1920, cy + 24]], 2.4, { sheen: .5 }); { const p = new Path2D(); for (let i = -14; i <= 14; i++) { const x = cx + i * 84; p.moveTo(x - 42, cy + 118); p.lineTo(x, cy + 52); p.lineTo(x + 42, cy + 118); } gl(g, p, 3, { box: [0, cy, 1920, cy + 120], dim: .1, sheen: .5 }); } gl(g, [[0, cy + 142], [1920, cy + 142]], 5, { sheen: .5 });
} };
const goldLook = (z, k = 1) => ({ lights: [{ p: [0, 3.4, z], c: [1, .80, .46], k: 1.15 * k, wrap: .02, r: 9, rim: 2.0 }, { d: [-.5, .6, -.6], c: [.86, .80, .82], k: .36, wrap: .25, rim: .6 }], amb: [.5, .38, .46, .08] });
const s9b = { id: 9.5, t0: 28.66, vig: .55, bloom: .6, draw(g, t, lt) {
  const w = twos(t), k = eo(seg(t, 29.05, 30.3)), C = cam({ pos: [0, 1.0, lerp(-7.0, -5.4, eio(lt / 2.5))], look: [0, 3.55, 13], fov: 47, oy: 540 + jolt(t, 3) }), lamp = ignite(t - HIT.ding);
  lobby(g, C, { lit: .66 + .25 * k, sway: .03 * Math.sin(t * 1.7), dial: 8, lamp, k, warm: 0, car: () => carInside(g, C, { light: 1, hw: 2.0, h: 6.6 }), floor: () => {
    if (k <= 0) return; const q = C.poly([[-2.2 * k, .003, 13], [2.2 * k, .003, 13], [1.0 + 5.2 * k, .003, -5], [-1.0 - 5.2 * k, .003, -5]]); if (q.length > 2) { const b = bb(q); g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = grad(g, 0, b[1], 0, b[3], [[0, '#E8963E', .62 * k], [.35, '#A8642A', .34 * k], [1, '#5E3014', .03]]); g.fill(path(q, true)); g.restore(); } } });
  const go = seg(w, 30.15, 31.2), z = lerp(2.4, 10.6, Math.pow(go, 1.35)), P = mixPose({ ...STAND, head: [0, -14, 0] }, run((w - 30.15) * 1.9, { lean: 11 }), sss(w, 30.15, 30.32)), peek = sss(w, 29.72, 29.9) * (1 - sss(w, 30.05, 30.2));
  // his shadow comes all the way to us
  if (k > 0) { const s = C.poly([[-.15, .005, z], [.15, .005, z], [.40, .005, z - 4.0], [.46, .005, z - 4.7], [.14, .005, z - 5.0], [.17, .005, z - 5.35], [.56, .005, z - 5.45], [.54, .005, z - 5.62], [.27, .005, z - 5.66], [.24, .005, z - 6.3], [-.24, .005, z - 6.3], [-.27, .005, z - 5.66], [-.54, .005, z - 5.62], [-.56, .005, z - 5.45], [-.17, .005, z - 5.35], [-.14, .005, z - 5.0], [-.46, .005, z - 4.7], [-.40, .005, z - 4.0]]); if (s.length > 2) { const b = bb(s); g.fillStyle = grad(g, 0, b[1], 0, b[3], [[0, '#050303', .85 * k], [1, '#050303', .2 * k]]); g.fill(path(s, true)); } }
  fig(g, C, { ...P, at: [0, 0, z], head: add(P.head, [-70 * peek, 0, 0]), chest: add(P.chest || [0, 0, 0], [-22 * peek, 0, 0]) }, goldLook(13.6, .12 + .9 * k), { ss: 1.6, reflect: .3 });
  dust(g, C, t, thuds(HIT.ding, t), { z0: -4, n: 18 });
} };
// ---------------------------------------------------------------- 10 · bronze hands
const s10 = { id: 10, t0: 31.05, vig: .55, bloom: .5, draw(g, t, lt) {
  const w = twos(t), z1 = LB.z1, cl = eio(seg(t, 32.35, HIT.shut)), k = 1 - cl, push = eio(seg(t, 31.6, 34)), C = cam({ pos: [0, lerp(1.42, 1.50, push), lerp(z1 - 5.2, z1 - 3.05, push)], look: [0, lerp(1.62, 1.66, push), z1], fov: 41, oy: 540 + jolt(t, 3) + (t > HIT.shut - .03 ? 6 * Math.exp(-(t - HIT.shut) * 20) : 0) });
  const li = .55 + .45 * k, bnk = 1 - .12 * pulse(t);
  quad3(g, C, [[-9, 0, z1 - 8], [9, 0, z1 - 8], [9, 0, z1], [-9, 0, z1]], [[0, '#2A1A16'], [1, '#0C0708']], -Math.PI / 2);
  if (k > 0) { const q = C.poly([[-2.2 * k, .003, z1], [2.2 * k, .003, z1], [3.6 * k, .003, z1 - 6], [-3.6 * k, .003, z1 - 6]]); const b = bb(q); g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = grad(g, 0, b[1], 0, b[3], [[0, '#E8963E', .5], [1, '#5E3014', .05]]); g.fill(path(q, true)); g.restore(); }
  tl(g, C, [-9, .002, z1 - .9], [9, .002, z1 - .9], .05, { dim: .2 });
  const wide = lerp(1, .0, 0), enter = seg(w, 31.05, 31.5), zz = lerp(z1 - .6, z1 + .95, ss(enter)), turn = 180 * ss(seg(w, 31.35, 31.85));
  const S0 = { ...STAND, head: [0, -4, 0], face: { open: .30, lidU: 1.0, brow: .3, tilt: -.3 }, hR: { p: [.30, -.52, .10], y: [.1, -1, .1], z: [-.6, 0, .6] }, hL: { p: [-.30, -.52, .10], y: [-.1, -1, .1], z: [.6, 0, .6] }, gR: 'open', gL: 'open' }, S1 = { ...S0, head: [0, -7, 0], face: { open: .42, lidU: 1.4, lidL: 1.05, brow: 1.0, tilt: -.5, gaze: [.05, .10] }, chest: [0, -4, 0] }, S2 = { ...S1, head: [0, 0, 0], face: { open: .18, lidU: 1.1, brow: .7, tilt: -.6, gaze: [0, .02] } };
  const P = poses(w, [[31.85, S0], [32.4, S0], [32.7, S1], [33.4, S1], [33.75, S2]]), wk = 1 - sss(w, 31.4, 31.6), br = Math.sin(t * 5.2) * .6;
  const body = { ...mixPose(P, walk((w - 31.05) * 1.6, { s: .3 }), wk), at: [0, 0, zz], yaw: turn }; body.chest = add(body.chest || [0, 0, 0], [0, br, 0]);
  liftFront(g, C, { z: z1, k: k, dial: 8, lamp: .7, lit: li, car: () => { carInside(g, C, { light: bnk, hw: 2.0, h: 6.6 }); fig(g, C, body, { lights: [{ d: [-.55, .60, -.58], c: [1, .92, .76], k: .86 * lerp(1, .82, cl), wrap: .10, rim: .8 }, { d: [.6, .5, .7], c: [1, .78, .42], k: .8, wrap: .05, rim: 2 }], amb: [.55, .42, .40, .13] }, { ss: 1.35 }); const b = [[-2.2, 0], [2.2, 0]]; } });
} };

// ---------------------------------------------------------------- 11 · up the shaft
const carY = t => t < 34.04 ? 0 : 4.2 * Math.pow(t - 34.04, 1.75);
function carBottom(g, C, y, a = 1.62, light = 1) { const q = C.poly([[-a, y, -a], [a, y, -a], [a, y, a], [-a, y, a]]); if (q.length < 4) return; const c = C.P(0, y, 0), u = C.f / c[2]; glow(g, c[0], c[1], 5.2 * u, '#FFB84E', .55 * light); g.fillStyle = '#FFE3A0'; g.fill(path(q, true)); const q2 = C.poly([[-a * .93, y, -a * .93], [a * .93, y, -a * .93], [a * .93, y, a * .93], [-a * .93, y, a * .93]]); air(g, q2, [[0, '#4A2F14'], [1, '#1B100A']], -2.2); for (const r of [.86, .60, .30]) gl(g, C.poly([0, 1, 2, 3, 4, 5, 6, 7].map(i => { const s = i % 2 ? .72 : 1, th = Math.PI / 4 * (i + 1); return [Math.cos(th) * a * r * s * 1.3, y, Math.sin(th) * a * r * s * 1.3]; })), clamp(.05 * u, .6, 6), { close: true }); const p = new Path2D(); for (let i = 0; i < 16; i++) { const th = i / 16 * TAU, l = C.line([Math.cos(th) * .28 * a, y, Math.sin(th) * .28 * a], [Math.cos(th) * a * .86, y, Math.sin(th) * a * .86]); if (l) addTo(p, l); } gl(g, p, clamp(.028 * u, .5, 4), { box: bb(q2) }); }
const s11 = { id: 11, t0: HIT.shut, vig: .5, bloom: .6, draw(g, t, lt) {
  const y = 2.6 + carY(t), cy = lt < .55 ? .2 : .2 + 5.6 * Math.pow(lt - .55, 2.1), j = [Math.sin(t * 61) * 1.6 * ss(lt), Math.sin(t * 53) * 1.6 * ss(lt)], C = cam({ pos: [.25, cy, -.2], look: [.25, cy + 10, -.2001], up: [0, 0, 1], fov: 72, ox: 960 + j[0], oy: 540 + j[1], roll: lerp(0, 7, ss(lt / 2.3)) });
  shaft(g, C, { a: 1.9 }); { const c = C.P(0, 88, 0); glow(g, c[0], c[1], 170, '#FFB84E', .55); }
  // counterweight comes down past us
  { const yw = 74 - carY(t) * 1.02; if (yw > cy + .4) { const b = [[-1.86, yw, -.42], [-1.5, yw, -.42], [-1.5, yw, .42], [-1.86, yw, .42]], q = C.poly(b); if (q.length > 3) { fillP(g, q, '#2A1A12'); gl(g, q, clamp(.05 * C.f / (yw - cy), .6, 7), { close: true }); } } }
  for (const x of [-.12, .12]) tl(g, C, [x, y + .1, 0], [x, 88, 0], .03, { dim: .2 }); const l = C.P(0, y, 0); carBottom(g, C, y);
  // light from the car slides down the walls
  const u = C.f / l[2]; g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = rgrad(g, l[0], l[1], 1.6 * u, 1.6 * u + 620, [[0, '#FFB84E', .30], [.4, '#B9702F', .10], [1, '#7A4417', 0]]); g.fillRect(0, 0, 1920, 1080); g.restore();
  for (let i = 0; i < 30; i++) { const a = hash(i * 3.1) * TAU, q = ((t * (1.2 + hash(i)) + hash(i * 7)) % 1), r = 60 + 1000 * q * q; g.globalAlpha = .28 * q * ss(lt * 1.2); g.strokeStyle = '#E9C46A'; g.lineWidth = .7 + 2 * q; g.beginPath(); g.moveTo(960 + Math.cos(a) * r, 540 + Math.sin(a) * r); g.lineTo(960 + Math.cos(a) * r * (1 + .16 * q), 540 + Math.sin(a) * r * (1 + .16 * q)); g.stroke(); } g.globalAlpha = 1;
} };

// ---------------------------------------------------------------- 12 · inside the car
const CAR = { hw: 1.35, h: 3.0, d: 2.1 };
function carRoom(g, C, light, { hatOff = false } = {}) {
  const { hw, h, d } = CAR, W = c => dimc(c, .05 + .95 * light);
  quad3(g, C, [[-hw, 0, -.6], [hw, 0, -.6], [hw, 0, d], [-hw, 0, d]], [[0, W('#5A3A18')], [1, W('#22140B')]], -Math.PI / 2);
  quad3(g, C, [[-hw, h, -.6], [hw, h, -.6], [hw, h, d], [-hw, h, d]], [[0, W('#3E2611')], [1, W('#8A5F28')]], Math.PI / 2);
  for (const sg of [-1, 1]) { quad3(g, C, [[sg * hw, 0, -.6], [sg * hw, 0, d], [sg * hw, h, d], [sg * hw, h, -.6]], [[0, W('#8E5A2B')], [.5, W('#5A361A')], [1, W('#28170B')]], -Math.PI / 2); for (const z of [.35, 1.25]) for (const k of [0, .06]) { tl(g, C, [sg * hw, .95 + k, z - .36 + k], [sg * hw, .95 + k, z + .36 - k], .012, { dim: 1 - light }); tl(g, C, [sg * hw, 2.6 - k, z - .36 + k], [sg * hw, 2.6 - k, z + .36 - k], .012, { dim: 1 - light }); for (const e of [-.36 + k, .36 - k]) tl(g, C, [sg * hw, .95 + k, z + e], [sg * hw, 2.6 - k, z + e], .012, { dim: 1 - light }); } tl(g, C, [sg * hw, .84, -.6], [sg * hw, .84, d], .035, { dim: 1 - light }); }
  quad3(g, C, [[-hw, 0, d], [hw, 0, d], [hw, h, d], [-hw, h, d]], [[0, W('#D79E58')], [.45, W('#93602D')], [1, W('#3A2210')]], -Math.PI / 2);
  const F = plane(C, [0, 0, d], [1, 0, 0], [0, 1, 0]), px = F.px(0, 1.5), D = { dim: 1 - light }, p = new Path2D(), cy = 1.35, R = 3; for (let i = 0; i < 32; i++) { const a = i / 32 * TAU, c = Math.cos(a), s = Math.sin(a), m = Math.min(1.12 / Math.max(.001, Math.abs(c)), (s > 0 ? 1.35 : .42) / Math.max(.001, Math.abs(s))); if (m < .34) continue; const l = F.line([c * .34, cy + s * .34], [c * m, cy + s * m]); if (l) addTo(p, l); } gl(g, p, clamp(.010 * px, .5, 3), { box: bb(F.poly([[-hw, 0], [hw, 0], [hw, h], [-hw, h]])), ...D });
  gl(g, F.poly([[-1.12, .93], [1.12, .93], [1.12, 2.7], [-1.12, 2.7]]), clamp(.026 * px, .8, 6), { close: true, ...D }); gl(g, F.poly([[-1.19, .86], [1.19, .86], [1.19, 2.77], [-1.19, 2.77]]), clamp(.010 * px, .5, 3), { close: true, ...D }); for (const y of [.80, .40, .07]) gl(g, F.line([-hw, y], [hw, y]), clamp(.022 * px, .7, 5), D);
  // lamp: three stepped tiers of glass
  for (let i = 0; i < 3; i++) { const a = .62 - i * .17, y = h - .06 - i * .10; for (const s of [quad3(g, C, [[-a, y, .75 - a * .7], [a, y, .75 - a * .7], [a, y, .75 + a * .7], [-a, y, .75 + a * .7]], dimc('#FFF1C0', .10 + .90 * light)), quad3(g, C, [[-a, y, .75 - a * .7], [a, y, .75 - a * .7], [a, y + .09, .75 - a * .7], [-a, y + .09, .75 - a * .7]], dimc('#F2C874', .10 + .90 * light))]) if (s.length > 2) gl(g, s, 1.6, { close: true, ...D }); } const c = C.P(0, h - .3, .75); if (c[2] > .05) glow(g, c[0], c[1], 1.5 * C.f / c[2], '#FF9A48', .34 * light);
}
// The lamp dies and catches again exactly where its buzz drops out (foley, 'jolt2'): a long gap, a short one, a last one.
const GAPS = [[.141, .382], [.424, .533], [.961, 1.107]];
const stutter = t => { const d = t - HIT.jolt2; if (d < 0) return 1; let k = lerp(.92, .62, ss((d - 1.1) / .5)); for (const [a, b] of GAPS) if (d >= a) k *= d < b ? .17 : lerp(.55, 1, clamp((d - b) / .08)); return k; };
const lamplight = (k, x = 0) => ({ lights: [{ p: [-1.05 + x, 2.25, -.35], c: [1, .88, .68], k: 1.45 * k, wrap: .10, r: 2.4, rim: .9 }, { d: [.5, -.45, -.7], c: [.95, .66, .46], k: .26 * k, wrap: .45, rim: .4 }, { d: [.6, .5, .7], c: [1, .78, .42], k: .55 * k, wrap: .05, rim: 2 }], amb: [.55, .42, .38, .06 + .08 * k] });
const breathe = (t, k = 1) => Math.sin(t * 6.2) * 2.0 * k;
const s12a = { id: 12, t0: 36.35, vig: .55, bloom: .45, draw(g, t, lt) {
  const w = twos(t), sh = [Math.sin(t * 57) * 1.3, Math.sin(t * 49) * 1.6 + jolt(t, 2)], p = lt / 2.3, C = cam({ pos: [lerp(.34, .12, p), 1.50, -.18], look: [lerp(-.05, 0, p), 1.53, 1.6], fov: lerp(42, 34, eio(p)), ox: 960 + sh[0], oy: 540 + sh[1] }); carRoom(g, C, .94);
  const lean = { ...STAND, hip: [0, .925, .06], pel: [0, -8, 0], chest: [0, -3, 0], fR: [.13, 0, -.18, 0, 14], fL: [-.12, 0, -.10, 0, -10], hR: { p: [.27, -.50, -.12], y: [.2, -.9, -.4], z: [0, .2, -1] }, hL: { p: [-.27, -.50, -.12], y: [-.2, -.9, -.4], z: [0, .2, -1] }, gR: 'open', gL: 'open' };
  const A = { ...lean, head: [6, -16, 4], face: { open: .55, lidU: .05, lidL: .2, brow: .5, tilt: -.7 } }, B = { ...lean, head: [-6, 5, -3], face: { open: .34, lidU: .55, brow: .2, tilt: -.7, gaze: [-.05, -.1] } };
  // the back of his wrist across the brow, under the brim
  const Cc = { ...B, head: [-3, 7, -5], chest: [-6, 2, 0], hR: { s: 'h', p: [.17, .030, .115], y: [-.92, .20, .22], z: [.05, .62, .75] }, eR: [.9, -.7, .5], gR: 'relax', face: { open: .22, lidU: -.1, brow: .1, tilt: -.7 } }, Dd = { ...lean, head: [0, -20, 0], face: { open: .30, lidU: 1.05, brow: .7, tilt: -.5, gaze: [0, .20] } };
  const P = poses(w, [[36.55, A], [36.85, A], [37.05, B], [37.15, B], [37.40, Cc], [37.72, Cc], [37.95, B], [38.2, Dd]]), pose = { ...P, at: [0, 0, 1.62], yaw: 180 }; pose.chest = add(pose.chest, [0, breathe(t), 0]);
  // floors go by: bars of light through the gate
  const bar = Math.max(0, Math.sin((t - 36.35) * 11 + 6 * Math.pow(lt, 1.2))), L = lamplight(.92, 2.1); L.lights[1] = { d: [.1, .1, -1], c: [1, .92, .78], k: .16 + .20 * bar, wrap: .45, rim: .3 };
  const b = fig(g, C, pose, L, { ss: 1.25, legs: false });
  // one bead lets go of his chin
  { const d = t - 37.98; if (d > -.5) { const c = add(b.head, mv(b.Mh, [0, -.121, .075])), y = d > 0 ? 4.9 * d * d : 0, q = C.P(c[0], c[1] - .008 - y, c[2]); if (y < 1.2) { const r = .0095 * ss((d + .5) / .4) * C.f / q[2]; glassDrop(g, q[0], q[1], r, null, .3 + Math.min(1, y * 6)); if (d > -.2 && d < .3) sparkle(g, q[0] - r * .3, q[1] - r * .3, r * 2.4, .7); } } }
  g.save(); g.globalCompositeOperation = 'lighter'; const y = ((t * 3.4) % 1) * 1600 - 260; g.fillStyle = grad(g, 0, y - 170, 0, y + 170, [[0, '#E9C46A', 0], [.5, '#E9C46A', .10], [1, '#E9C46A', 0]]); g.fillRect(0, y - 170, 1920, 340); g.restore();
} };
const s12b = { id: 12.5, t0: HIT.jolt2, vig: .6, bloom: .5, draw(g, t, lt) {
  const w = twos(t), li = stutter(t), j = shake(lt, 42, 5, 30), sn = t - HIT.snap, j2 = sn > 0 ? shake(sn, 46, 6, 30) : [0, 0], tilt = (sn > 0 ? 5.5 * back(clamp(sn / .25), 1.6) : 0) + 1.2 * Math.exp(-lt * 2) * Math.sin(lt * 20), dy = sn > 0 ? 40 * eo(sn / .3) : 0;
  const C = cam({ pos: [-.35, .32, -.42], look: [.05, 1.62, 1.35], fov: 62, roll: tilt, ox: 960 + j[0] + j2[0], oy: 540 + j[1] + j2[1] + dy }); carRoom(g, C, li);
  const hit = { hip: [.10, .86, .12], pel: [10, -10, 10], chest: [6, -4, 12], head: [10, 6, 14], fR: [.30, 0, -.10, 0, 20], fL: [-.22, 0, .12, 0, -16], hR: { s: 'w', p: [1.22, 1.45, 1.35], y: [.05, 1, .1], z: [1, 0, 0] }, hL: { s: 'w', p: [-.62, 1.30, 1.98], y: [-.1, 1, 0], z: [0, 0, 1] }, gR: 'splay', gL: 'splay', face: { open: .7, lidU: 1.4, brow: 1, tilt: -.5, gaze: [.2, .1] }, flare: .2, collar: .5 };
  const up = { ...hit, hip: [.04, .92, .06], pel: [4, -4, 2], chest: [0, -8, 2], head: [-4, -30, 0], face: { open: .35, lidU: 1.45, lidL: 1.1, brow: 1.1, tilt: -.5, gaze: [0, .28] } }, drop = { ...hit, hip: [-.08, .74, .04], pel: [-8, 4, -8], chest: [-4, 6, -10], head: [-6, -26, -10], fL: [-.30, 0, .12, 0, -20], face: { open: .8, lidU: 1.5, brow: 1.2, tilt: -.6, gaze: [0, .2] } };
  const P = poses(w, [[HIT.jolt2 - .05, up], [HIT.jolt2 + .10, hit], [HIT.jolt2 + .45, hit], [HIT.jolt2 + .85, up], [HIT.snap, up], [HIT.snap + .16, drop], [HIT.snap + .5, drop]]);
  fig(g, C, { ...P, at: [0, 0, 1.30], yaw: 180 }, lamplight(li), { ss: 1.3 });
  if (sn > 0) { // the cable's shadow whips across the ceiling, and dust comes down
    for (let i = 0; i < 40; i++) { const s = i * 1.7, x = hash(s) * 1920, y = -60 + (hash(s * 3) * 300 + sn * (900 + 800 * hash(s * 5))) ; g.globalAlpha = clamp(1 - sn / .9) * .7; g.fillStyle = '#E9C46A'; g.beginPath(); g.ellipse(x, y, 1.6 + 2 * hash(i), 8 + 14 * hash(i * 2), 0, 0, TAU); g.fill(); } g.globalAlpha = 1; }
} };

// ---------------------------------------------------------------- 13 · half a floor of light
const ZD = 0;                                          // plane of the landing doors; corridor on the −z side
function landing(g, C, { k = 1, light = 1, carDy = 0, carOn = true, inside = null }) {
  const W = 1.12, H = 2.62, F = plane(C, [0, 0, ZD], [1, 0, 0], [0, 1, 0]), px = F.px(0, 1);
  quad3(g, C, [[-9, 0, ZD], [9, 0, ZD], [9, 4.4, ZD], [-9, 4.4, ZD]], [[0, '#241719'], [1, '#110B0D']], -Math.PI / 2);
  const hole = F.poly([[-W, 0], [W, 0], [W, H], [-W, H]]); fillP(g, hole, '#050303'); g.save(); g.clip(path(hole, true));
  if (carOn) { const y = -.92 + carDy; carInside(g, C, { x: 0, y, z: ZD + .12, light, d: 1.9, hw: 1.2, h: 2.95 }); const q = F.poly([[-W, y + 2.95], [W, y + 2.95], [W, y + 3.12], [-W, y + 3.12]]); fillP(g, q, dimc('#6B4520', light)); gl(g, F.line([-W, y + 2.95], [W, y + 2.95]), clamp(.03 * px, .8, 6), { dim: 1 - light }); }
  inside && inside();
  for (const sg of [-1, 1]) { const x0 = sg * W * k, q = F.poly([[x0, 0], [x0 + sg * W, 0], [x0 + sg * W, H], [x0, H]]); if (q.length < 3) continue; air(g, q, [[0, mixc('#2A1A10', '#7A5222', .35 * light)], [1, '#150C08']], sg > 0 ? Math.PI : 0); for (let i = 0; i < 6; i++) { const y = .15 + i * .42, l = [F.P(x0 + sg * .08, y), F.P(x0 + sg * W * .52, y + .30), F.P(x0 + sg * (W - .06), y)]; gl(g, l, clamp(.018 * px, .6, 4), { dim: .3 }); } const e = F.line([x0, 0], [x0, H]); if (e) gl(g, e, clamp(.035 * px, .8, 7), { sheen: .4 }); }
  g.restore(); for (let i = 0; i < 3; i++) gl(g, F.poly([[-W - .10 - i * .14, 0], [-W - .10 - i * .14, H + .10 + i * .14], [W + .10 + i * .14, H + .10 + i * .14], [W + .10 + i * .14, 0]]), clamp([.07, .022, .045][i] * px, .7, 8), { dim: .1 });
  for (const sg of [-1, 1]) for (const x of [2.3, 2.42, 4.6, 4.72]) tl(g, C, [sg * x, .1, ZD], [sg * x, 4.3, ZD], .022, { dim: .4 });
  quad3(g, C, [[-9, 0, ZD - 6], [9, 0, ZD - 6], [9, 0, ZD], [-9, 0, ZD]], [[0, '#1D1214'], [1, '#090607']], -Math.PI / 2);
  if (carOn && k > 0) { const q = C.poly([[-W * k, .002, ZD], [W * k, .002, ZD], [W * k * 1.5 + .2, .002, ZD - 4], [-W * k * 1.5 - .2, .002, ZD - 4]]); if (q.length > 2) { const b = bb(q); g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = grad(g, 0, b[1], 0, b[3], [[0, '#FFC65A', .62 * light], [1, '#7A4417', .04]]); g.fill(path(q, true)); g.restore(); } }
  tl(g, C, [-9, .003, ZD - .03], [9, .003, ZD - .03], .035, { dim: .1 }); return hole;
}
const crawl = { hip: [0, .46, -.42], pel: [0, 58, 0], chest: [0, 40, 0], head: [0, -52, 0], fR: [.14, .06, -.98, 60, 0], fL: [-.14, .05, -.98, 60, 0], kR: [.1, -1, .3], kL: [-.1, -1, .3], skirt: [0, 50, 0], flare: .25, collar: .6 };
const s13a = { id: 13, t0: 40.95, vig: .55, bloom: .55, draw(g, t, lt) {
  const w = twos(t), li = .80 + .20 * Math.sin(t * 19) * (vnoise(t * 9) > .2 ? 1 : 0), k = t < 41.55 ? .07 * ss(lt / .25) + .04 * Math.sin(t * 30) * .3 : lerp(.07, .92, back(seg(t, 41.55, 42.0), .8)), sway = .05 * Math.sin(t * 3.1), C = cam({ pos: [0, .70, lerp(-3.0, -2.7, ss(lt / 2.2))], look: [0, .95, 0], fov: 45 });
  const cy = -.92 + sway * .3, zi = ZD + .52, onF = (x, z) => ({ s: 'w', p: [x, .030, z], y: [0, 0, -1], z: [0, -1, 0] });
  const pry = (x) => ({ hR: { s: 'w', p: [-x + .02, .60, ZD + .13], y: [-.5, .5, -.7], z: [-1, 0, .1] }, hL: { s: 'w', p: [x - .02, .72, ZD + .13], y: [.5, .5, -.7], z: [1, 0, .1] }, gR: 'grip', gL: 'grip' });
  const kk = clamp(k, .02, 1), A = { ...STAND, ...pry(kk * 1.12), pel: [0, 6, 0], chest: [0, 6, 3 * Math.sin(t * 23)], head: [0, -10, 0], face: { open: .22, lidU: .6, brow: -.6, tilt: .8, smile: -.2 }, at: [0, cy, zi] };
  const B = { ...STAND, hR: onF(-.40, ZD - .03), hL: onF(.40, ZD - .03), gR: 'flat', gL: 'flat', eR: [1, .4, -.8], eL: [-1, .4, -.8], hip: [0, 1.0, .02], pel: [0, 14, 0], chest: [0, 10, 0], head: [0, -20, 0], face: { open: .4, lidU: 1, brow: .4, tilt: -.2 }, at: [0, cy, zi] };
  const D = { ...crawl, hip: [0, 1.32, -.06], pel: [0, 40, 0], chest: [0, 26, 0], head: [0, -40, 0], hR: onF(-.42, ZD - .03), hL: onF(.42, ZD - .03), gR: 'flat', gL: 'flat', eR: [1, .6, -.4], eL: [-1, .6, -.4], fR: [.12, .62, -.20, 40, 0], fL: [-.12, .34, -.35, 50, 0], face: { open: .5, lidU: .9, brow: .2, tilt: .3 }, at: [0, cy, zi] };
  const E = { ...KNEEL, hip: [0, .40, 0], pel: [0, 44, 0], chest: [0, 26, 0], head: [0, -40, 0], hR: onF(-.36, ZD - 1.12), hL: onF(.36, ZD - 1.12), gR: 'flat', gL: 'flat', fR: [.12, .05, -.52, 60, 0], fL: [-.12, .05, -.56, 60, 0], skirt: [0, 40, 0], face: { open: .55, lidU: .8, brow: .3, tilt: -.4 }, at: [0, 0, ZD - .62] };
  const lost = w > 42.62; const P = { ...poses(w, [[41.95, A], [42.2, B], [42.36, B], [42.66, D], [42.76, D], [43.10, E]]), yaw: 180 }; P.at = w < 42.7 ? [0, cy, zi] : [0, lerp(cy, 0, seg(w, 42.70, 43.06)), lerp(zi, ZD - .62, ss(seg(w, 42.70, 43.10)))]; if (w >= 42.7) P.hip = [0, lerp(1.32, .40, ss(seg(w, 42.70, 43.10))), 0];
  const out = w >= 42.92, hatP = lost ? add([0, lerp(.95, -.95, ei(seg(w, 42.62, 43.1))), lerp(.42, .75, seg(w, 42.62, 43.1))], [0, 0, 0]) : null;
  P.hat = lost ? { p: hatP, M: euler(180, -30 - 90 * seg(w, 42.62, 43.1), 20) } : true;
  const L = { lights: [{ p: [-.5, 1.7, .55], c: [1, .80, .46], k: 1.35 * li, wrap: .06, r: 2.4, rim: 1.8 }, { d: [-.55, .55, -.62], c: [.95, .84, .74], k: .56, wrap: .12, rim: .5 }], amb: [.5, .38, .42, .10] };
  const D1 = () => fig(g, C, P, L, { ss: 1.35, floorShadow: out ? .7 : 0, shadowReach: .9 });
  landing(g, C, { k: clamp(k, 0, 1), light: li, carDy: sway * .3, inside: out ? null : D1 }); if (!out && w > 42.1) sculpt(g, C, rig(P), L, { fine: true, ss: 1.35, body: false, legs: false, head: 0, noHat: true }); if (out) D1();
} };
const floorHat = [-.05, -.905, .70];
const s13b = { id: 13.5, t0: 43.18, vig: .55, bloom: .5, draw(g, t, lt) {
  // from the floor of the car: the hat in front of us, the doorway above it
  const w = twos(t), sn = t - HIT.fall, fallY = sn > 0 ? 26 * sn * sn + 2 * sn : 0, tr = sss(t, 43.9, 44.4), j = [Math.sin(t * 47) * 2.2 * tr, Math.sin(t * 59) * 2.6 * tr], li = (.82 + .18 * vnoise(t * 17)) * (sn > 0 ? .8 : 1);
  const C0 = { pos: [.10, -.72, 1.78], look: [-.02, -.30, .2], fov: 56, roll: -5, ox: 960 + j[0], oy: 540 + j[1] }, C = cam(C0), cy = -.92;
  // inside of the car, seen towards the door
  g.fillStyle = '#080505'; g.fillRect(0, 0, 1920, 1080); const D = [[-1.2, cy, .12], [1.2, cy, .12], [1.2, cy + 2.95, .12], [-1.2, cy + 2.95, .12]]; quad3(g, C, [[-1.2, cy, 2.1], [1.2, cy, 2.1], [1.2, cy, .12], [-1.2, cy, .12]], [[0, dimc('#6B4220', li)], [1, dimc('#331D0E', li)]], -Math.PI / 2);
  for (const sg of [-1, 1]) { quad3(g, C, [[sg * 1.2, cy, 2.1], [sg * 1.2, cy, .12], [sg * 1.2, cy + 2.95, .12], [sg * 1.2, cy + 2.95, 2.1]], [[0, dimc('#96602F', li)], [1, dimc('#3E2411', li)]], -Math.PI / 2); for (const y of [.3, .84, .95]) tl(g, C, [sg * 1.2, cy + y, 2.1], [sg * 1.2, cy + y, .12], .02, { dim: .1 }); }
  // the doorway: a wall below the sill, the dark corridor above it (they fly up when the car goes)
  const up = v => [v[0], v[1] + fallY, v[2]]; quad3(g, C, [[-1.2, cy - 4, .02], [1.2, cy - 4, .02], [1.2, 0 + fallY, .02], [-1.2, 0 + fallY, .02]], [[0, '#2E1F1A'], [1, '#150D0D']], -Math.PI / 2); for (let y = -.32; y > -12; y -= .34) if (y + fallY < 2.2 && y + fallY > cy) tl(g, C, [-1.2, y + fallY, .02], [1.2, y + fallY, .02], .012, { dim: .5 });
  quad3(g, C, [[-1.12, fallY, .02], [1.12, fallY, .02], [1.12, 2.62 + fallY, .02], [-1.12, 2.62 + fallY, .02]], [[0, '#120B0E'], [1, '#060404']], -Math.PI / 2); { const F = plane(C, [0, fallY, -3.2], [1, 0, 0], [0, 1, 0]); g.save(); const c = C.poly([[-1.12, fallY, .02], [1.12, fallY, .02], [1.12, 2.62 + fallY, .02], [-1.12, 2.62 + fallY, .02]]); if (c.length > 2) { g.clip(path(c, true)); for (const x of [-1.6, -.8, 0, .8, 1.6]) { const l = F.line([x, 0], [x, 4.2]); if (l) gl(g, l, 2.4, { dim: .55 }); } const l = F.line([-4, 3.2], [4, 3.2]); if (l) gl(g, l, 3, { dim: .4 }); } g.restore(); }
  for (const x of [-1.12, 1.12]) tl(g, C, [x, fallY, .02], [x, 2.62 + fallY, .02], .045); tl(g, C, [-1.2, fallY, .02], [1.2, fallY, .02], .05);
  // he hangs in over the sill, bare-headed
  const reach = eio(seg(w, 43.45, 44.10)), grab = w > 44.20, lift = ss(seg(w, 44.24, 44.5)), base = [0, 0, -.16];
  const lunge = ss(seg(w, 44.02, 44.18)), hp = grab ? add(floorHat, [.02 * lift, .60 * lift, -.42 * lift]) : floorHat, hM = mm(euler(10, 14 * lift, 6), [[1, 0, 0], [0, 1, 0], [0, 0, 1]]), gp = add(hp, mv(hM, [0, .108, .030]));
  const near = hold(gp, [-.06, -.94, lerp(.30, .16, lift)], [.10, -.30, -.94], [0, .160, .046]), e = Math.sin(t * 34) * .004 * (reach > .9 && !grab ? 1 : 0), far = { s: 'w', p: [.20, -.16, .50], y: [-.05, -.50, .86], z: [.05, -.86, -.5] }, short = add(near.p, mul([0, .085, -.05], 1 - lunge));
  const mixH = k => ({ s: 'w', p: [0, 1, 2].map(i => lerp(far.p[i], short[i], k)), y: nrm([0, 1, 2].map(i => lerp(far.y[i], near.y[i], k))), z: nrm([0, 1, 2].map(i => lerp(far.z[i], near.z[i], k))) });
  const P = { at: base, yaw: 0, hip: [0, .15, lerp(-.16, .02, reach) + .06 * lunge], pel: [0, lerp(92, 106, reach) - 14 * lift, 0], chest: [lerp(0, 8, reach), lerp(-6, 8, reach) - 14 * lift, lerp(4, 18, reach)], head: [lerp(0, -6, reach), lerp(-50, -66, reach), lerp(0, -10, reach)], fR: [.12, .06, -.95, 74, 0], fL: [-.12, .05, -1.0, 70, 0], kR: [0, -1, .1], kL: [0, -1, .1], hR: mixH(reach), gR: grab ? 'pinch' : 'open', hL: { s: 'w', p: [-.50, .035, .00], y: [.1, -.35, .9], z: [0, -.9, -.35] }, gL: 'grip', eR: [1, .3, -.3], eL: [-1, .5, -.6], skirt: [0, 92, 0], collar: .7, hat: null, face: grab ? { open: .5, lidU: 1.35, brow: .9, tilt: -.5, gaze: [0, .10] } : { open: .28, lidU: .85, brow: -.2, tilt: .4, gaze: [-.05, -.14] } }; P.hR.p = add(P.hR.p, [0, -e, e]);
  const R = rig(P); if (fallY) for (const o of [R.pel, R.neck, R.head]) o[1] += fallY; const lift3 = v => { v[1] += fallY; }; if (fallY) { [R.r, R.l].forEach(a => { lift3(a.S); lift3(a.E); lift3(a.W); }); [R.fr, R.fl].forEach(a => { lift3(a.H); lift3(a.K); lift3(a.A); }); [R.FR, R.FL].forEach(h => h.J.forEach(lift3)); }
  const L = { lights: [{ p: [-.85, .75, 1.55], c: [1, .86, .62], k: 1.50 * li, wrap: .12, r: 2.0, rim: 1 }, { d: [.6, -.5, .6], c: [.95, .68, .5], k: .34 * li, wrap: .45, rim: .5 }], amb: [.55, .42, .40, .13] };
  // the hat itself
  const hat = { ...R, hat: grab ? hang(R, 'R', hM) : { p: hp, M: hM } }, H = () => sculpt(g, C, hat, L, { body: false, legs: false, head: 0, hands: [0, 0], ss: 1.4, fine: false });
  { const c = C.P(floorHat[0], cy + .002, floorHat[2]), u = C.f / c[2]; if (!grab) { g.fillStyle = 'rgba(5,3,3,.55)'; g.beginPath(); g.ellipse(c[0] + .03 * u, c[1], .19 * u, .055 * u, 0, 0, TAU); g.fill(); } }
  if (!(sn > .2)) { if (!grab) H(); sculpt(g, C, R, L, { fine: true, ss: 1.3, legs: false, noHat: true }); if (grab) H(); }
  if (sn > 0) { for (let i = 0; i < 26; i++) { const x = hash(i * 3.7) * 1920, y = (hash(i * 1.9) + t * 5) % 1 * 1400 - 200; g.globalAlpha = .4 * ss(sn / .1); g.fillStyle = '#FFE3A0'; g.fillRect(x, y, 2, 220); } g.globalAlpha = 1; }
} };
// ---------------------------------------------------------------- 14 · down the shaft
const s14 = { id: 14, t0: 44.62, vig: .45, bloom: .6, draw(g, t, lt) {
  const w = twos(t), d = t - HIT.fall, y = -1.2 - 2 * d - 9.0 * d * d, crash = t - HIT.crash, j = crash > 0 ? shake(crash, 26, 5, 30) : [0, 0], C = cam({ pos: [0, 2.05, -.80], look: [0, -10, -.7999], up: [0, 0, 1], fov: 66, ox: 960 + j[0], oy: 540 + j[1] }), dead = crash > 0, yy = Math.max(y, -80);
  shaft(g, C, { a: 1.9, y0: -80, slits: 0 }); const c = C.P(0, yy, 0), u = C.f / c[2], li = dead ? 0 : .75 + .25 * vnoise(t * 23);
  if (!dead) { g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = rgrad(g, c[0], c[1], 1.5 * u, 1.5 * u + lerp(900, 200, ss(lt / 2.2)), [[0, '#FFB84E', .42 * li], [.4, '#B9702F', .14 * li], [1, '#7A4417', 0]]); g.fillRect(0, 0, 1920, 1080); g.restore(); const q = C.poly([[-1.62, yy, -1.62], [1.62, yy, -1.62], [1.62, yy, 1.62], [-1.62, yy, 1.62]]); air(g, q, [[0, '#FFF1C0'], [.6, '#F2B04A'], [1, '#C4701E']], -2.2); gl(g, q, clamp(.10 * u, .7, 9), { close: true }); for (const k of [.72, .45]) gl(g, C.poly([[-1.62 * k, yy, -1.62 * k], [1.62 * k, yy, -1.62 * k], [1.62 * k, yy, 1.62 * k], [-1.62 * k, yy, 1.62 * k]]), clamp(.05 * u, .6, 5), { close: true, dim: .5 }); glow(g, c[0], c[1], 4 * u + 40, '#FFC65A', .5 * li);
    // the parted cable follows it down
    const p = []; for (let i = 0; i <= 40; i++) { const v = i / 40, a = t * 9 + v * 13; p.push(C.P(Math.sin(a) * .5 * v, lerp(yy + .2, Math.min(.4, yy + 34), v), Math.cos(a * 1.1) * .5 * v)); } const vis = p.filter(q => q[2] > .15); if (vis.length > 2) gl(g, vis, 2.6, { dim: .1 }); }
  else { const k = Math.exp(-crash * 6); glow(g, 960, 540, 260 + 900 * eo(crash / .3), '#FFB23E', .9 * k); for (let i = 0; i < 46; i++) { const a = hash(i * 2.7) * TAU, r = (30 + 520 * hash(i * 5.1)) * eo(crash / .55); g.globalAlpha = clamp(1 - crash / .55); g.fillStyle = i % 3 ? '#FFB23E' : '#FFF1C0'; g.beginPath(); g.arc(960 + Math.cos(a) * r, 540 + Math.sin(a) * r, 2 + 3 * hash(i), 0, TAU); g.fill(); } g.globalAlpha = 1; if (crash > .28) { g.fillStyle = rgba('#050303', ss((crash - .28) / .25)); g.fillRect(0, 0, 1920, 1080); } }
  // his arm over the edge, the hat in his hand
  { const e = C.poly([[-6, 0, -1.9], [6, 0, -1.9], [6, 0, -6], [-6, 0, -6]]); if (e.length > 2) { const b = bb(e); g.fillStyle = grad(g, 0, b[1], 0, b[3], [[0, '#1F1416'], [1, '#0B0708']]); g.fill(path(e, true)); for (const [z, ww] of [[-1.92, .05], [-2.02, .016]]) tl(g, C, [-6, .002, z], [6, .002, z], ww); } }
  if (crash < .5) { const bob = Math.sin(w * 7) * .006, hp = [.10, -.02 + bob, -1.40], hM = mm(euler(24, 12, 4), [[1, 0, 0], [0, 1, 0], [0, 0, 1]]), gpt = add(hp, mv(hM, [0, .108, .030])), P = { at: [.02, .02, -2.52], yaw: 0, hip: [0, .15, .02], pel: [0, 88, 0], chest: [4, 0, 6], head: [4, 4 - 16 * ss(lt / .7), 0], fR: [.12, .06, -.95, 74, 0], fL: [-.12, .05, -1.0, 70, 0], hR: hold(gpt, [-.10, -.62, .78], [.05, -.78, -.62], [0, .160, .046]), gR: 'pinch', hL: { s: 'w', p: [-.34, .035, -1.99], y: [.05, -.1, 1], z: [0, -1, -.1] }, gL: 'grip', eR: [1, .2, 0], eL: [-1, .6, -.3], skirt: [0, 90, 0], collar: .6, hat: { p: hp, M: hM } };
    const f = dead ? .9 * Math.exp(-crash * 5) : 1; const R = rig(P); R.hat = hang(R, 'R', hM); sculpt(g, C, R, { lights: [{ p: [0, Math.max(yy, -5), -.6], c: [1, .78, .44], k: 1.25 * f * lerp(1, .30, ss(lt / 2.2)) * (dead ? 1 : li), wrap: .04, r: 7, rim: 2.2 }, { d: [-.55, .8, .2], c: [.98, .90, .82], k: .52, wrap: .12, rim: .6 }], amb: [.50, .40, .46, .08] }, { fine: true, ss: 1.25 }); }
} };
export const ACT1B = [s7, s8, s9a, s9b, s10, s11, s12a, s12b, s13a, s13b, s14];
