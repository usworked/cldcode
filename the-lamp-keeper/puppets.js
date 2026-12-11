// Carved hide puppets, props and scenery. All drawn facing right in local units, then placed.
import { S, INK, DYE, poly, blob, piece, rivet, cut, clamp, lerp, mulberry, vnoise, hash } from './engine.js';
const sin = Math.sin, cos = Math.cos, PI = Math.PI;
const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
const dir = (a, l) => [sin(a) * l, cos(a) * l];          // 0 = straight down, + swings forward

// ---------------- poses ----------------
export const POSE = {
  stand: { tl: .03, hd: 0, lf: [.06, .02], lb: [-.06, -.04], af: [.15, .3], ab: [-.12, .05] },
  kneel: { tl: .04, hd: .05, lf: [1.45, -1.55], lb: [1.4, -1.6], af: [.25, 1.2], ab: [.2, 1.15] },
  sujood: { tl: 2.0, hd: -.15, lf: [.15, -1.57], lb: [.1, -1.57], af: [1.15, 2.7], ab: [1.05, 2.6] },
  slump: { tl: 1.25, hd: .35, lf: [1.5, 0], lb: [1.45, -.05], af: [1.5, 2.1], ab: [1.4, 2.0] },
  crouch: { tl: .55, hd: -.3, lf: [.9, -.5], lb: [.5, -.9], af: [.9, 1.6], ab: [.3, .6] },
  reach: { tl: .12, hd: -.05, lf: [.2, .05], lb: [-.15, -.1], af: [1.45, 1.5], ab: [-.2, .1] },
  hunch: { tl: .45, hd: -.2, lf: [.1, 0], lb: [-.08, -.05], af: [.8, 1.3], ab: [.1, .3] },
  carry: { tl: .06, hd: .05, lf: [.06, .02], lb: [-.06, -.04], af: [.9, 1.9], ab: [-.1, .1] },
  turnAway: { tl: -.05, hd: .35, lf: [.06, .02], lb: [-.06, -.04], af: [0, .1], ab: [-.1, 0] },
};
export function walk(ph, amp = .38, lean = .06) {
  const s = sin(ph), s2 = sin(ph + PI);
  return { tl: lean, hd: 0, lf: [s * amp, s * amp - Math.max(0, cos(ph)) * .7], lb: [s2 * amp, s2 * amp - Math.max(0, cos(ph + PI)) * .7],
    af: [s2 * amp * .8 + .1, s2 * amp * .8 + .35], ab: [s * amp * .8 - .05, s * amp * .8 + .15] };
}
export const run = ph => { const p = walk(ph, .75, .32); p.af[1] += .9; p.ab[1] += .9; return p; };
export function mix(a, b, k) {
  const o = {};
  for (const key in a) o[key] = Array.isArray(a[key]) ? a[key].map((v, i) => lerp(v, b[key][i], k)) : lerp(a[key], b[key], k);
  return o;
}

// ---------------- characters ----------------
export const CAST = {
  amin: { robe: DYE.jade, sleeve: DYE.hide, vest: DYE.cream, sash: DYE.ochre, cap: 'kufi', face: 'open', beard: true },
  idris: { robe: DYE.ochre, sleeve: DYE.indigo, vest: DYE.indigo, sash: DYE.verm, cap: 'wrap', face: 'solid', beard: false },
  idrisOpen: { robe: DYE.ochre, sleeve: DYE.indigo, vest: DYE.indigo, sash: DYE.verm, cap: 'wrap', face: 'open', beard: false },
  oldwoman: { robe: DYE.plum, sleeve: DYE.ochre, vest: DYE.plum, sash: DYE.ochre, cap: 'shawl', face: 'open', beard: false },
  thug: { robe: DYE.dark, sleeve: DYE.verm, vest: DYE.soot, sash: DYE.verm, cap: 'wrap', face: 'solid', beard: true },
  guard: { robe: DYE.verm, sleeve: DYE.dark, vest: DYE.soot, sash: DYE.gold, cap: 'helm', face: 'solid', beard: true },
  amash: { robe: DYE.soot, sleeve: DYE.soot, vest: DYE.soot, sash: DYE.soot, cap: 'kufi', face: 'solid', beard: true },
};
function ik(sh, tg, a, b, bendSign = 1) {
  const dx = tg[0] - sh[0], dy = tg[1] - sh[1], d = clamp(Math.hypot(dx, dy), 1, a + b - .01);
  const base = Math.atan2(dx, dy), k = Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1));
  const ua = base + k * bendSign, el = add(sh, dir(ua, a));
  return [ua, Math.atan2(tg[0] - el[0], tg[1] - el[1])];
}
function limb(c, p0, a0, l0, w0, w1, dye) {
  const p1 = add(p0, dir(a0, l0)), nx = cos(a0), ny = -sin(a0);
  piece(c, x => blob(x, [[p0[0] + nx * w0, p0[1] + ny * w0], [p1[0] + nx * w1, p1[1] + ny * w1], [p1[0] - nx * w1, p1[1] - ny * w1], [p0[0] - nx * w0, p0[1] - ny * w0]]), dye);
  return p1;
}
function slipper(c, at, a) {
  c.save(); c.translate(at[0], at[1]); c.rotate(-a);
  piece(c, x => blob(x, [[-10, -6], [6, -9], [30, -2], [40, 6], [8, 9], [-12, 6]]), INK);
  c.restore();
}
function hand(c, at, a, dye = DYE.hide, open = false) {
  c.save(); c.translate(at[0], at[1]); c.rotate(-a);
  piece(c, x => blob(x, open ? [[-9, -4], [9, -4], [12, 14], [10, 30], [3, 34], [-6, 28], [-12, 12]] : [[-9, -2], [9, -2], [12, 14], [6, 22], [-6, 22], [-11, 12]]), dye);
  piece(c, x => blob(x, [[8, 4], [18, 10], [16, 16], [8, 12]]), dye, .8);
  c.restore();
}
function head(c, who, tSwing) {
  const W = who;
  // headwear behind
  if (W.cap === 'shawl') piece(c, x => blob(x, [[-46, 48], [-52, 0], [-30, -40], [12, -50], [40, -32], [44, -6], [32, 4], [10, -30], [-26, -10], [-28, 50]]), W.robe);
  // head shape
  const prof = [[-14, 50], [-22, 26], [-34, -4], [-28, -28], [0, -40], [24, -30], [32, -12], [34, -4], [46, 8], [36, 13], [37, 18], [33, 22], [36, 27], [28, 36], [12, 40], [9, 54]];
  if (W.face === 'solid') {
    piece(c, x => blob(x, prof), '#3c2516');
    cut(c, x => { x.beginPath(); x.ellipse(20, -2, 7, 3.2, -.1, 0, 6.283); x.fill(); x.beginPath(); x.moveTo(8, -10); x.quadraticCurveTo(20, -14, 30, -9); x.lineWidth = 2.2; x.stroke(); });
  } else {
    piece(c, x => blob(x, prof), DYE.hide);
    cut(c, x => { blob(x, [[-6, 42], [-14, 22], [-20, -2], [-12, -18], [4, -22], [20, -16], [26, -6], [30, 2], [34, 9], [26, 14], [26, 22], [22, 30], [8, 32], [2, 44]]); x.fill(); });
    // eye and brow strips
    c.strokeStyle = INK; c.lineWidth = 2.6; c.beginPath(); c.moveTo(10, -9); c.quadraticCurveTo(20, -14, 29, -8); c.stroke();
    c.fillStyle = DYE.hide; c.beginPath(); c.ellipse(20, -1, 7, 3.4, -.1, 0, 6.283); c.fill(); c.stroke();
    c.beginPath(); c.arc(22, -1, 1.8, 0, 6.283); c.fillStyle = INK; c.fill();
    c.beginPath(); c.moveTo(20, 2); c.lineTo(31, 12); c.lineWidth = 3; c.strokeStyle = DYE.hide; c.stroke();
    c.beginPath(); c.moveTo(28, 22); c.lineTo(35, 22); c.lineWidth = 2; c.strokeStyle = INK; c.stroke();
  }
  if (W.beard) piece(c, x => blob(x, [[-4, 30], [8, 34], [28, 34], [30, 44], [14, 54], [-2, 48]]), INK, .6);
  // headwear front
  if (W.cap === 'kufi') {
    piece(c, x => blob(x, [[-32, -10], [-30, -32], [-6, -46], [20, -40], [30, -24], [26, -16], [-30, -6]]), DYE.cream);
    cut(c, x => { for (let k = 0; k < 7; k++) { x.beginPath(); x.arc(-22 + k * 8, -20, 2.4, 0, 6.283); x.fill(); } for (let k = 0; k < 5; k++) { x.beginPath(); x.arc(-14 + k * 8, -32, 2, 0, 6.283); x.fill(); } });
  } else if (W.cap === 'wrap') {
    piece(c, x => blob(x, [[-40, 4], [-44, -26], [-22, -52], [10, -54], [32, -36], [34, -18], [24, -14], [-20, -12], [-30, 14]]), W.vest === DYE.soot ? DYE.dark : '#1f2a55');
    c.strokeStyle = DYE.ochre; c.lineWidth = 3;
    for (let k = 0; k < 3; k++) { c.beginPath(); c.moveTo(-38 + k * 4, -14 - k * 12); c.quadraticCurveTo(-4, -30 - k * 12, 28, -22 - k * 8); c.stroke(); }
    // tail of the wrap swings
    c.save(); c.translate(-40, -6); c.rotate(tSwing * .35);
    piece(c, x => blob(x, [[0, 0], [-10, 20], [-14, 52], [-4, 56], [4, 22]]), '#1f2a55'); c.restore();
  } else if (W.cap === 'helm') {
    piece(c, x => blob(x, [[-36, -4], [-30, -40], [0, -62], [28, -40], [34, -14], [-36, -4]]), DYE.gold);
    cut(c, x => { for (let k = 0; k < 4; k++) { x.beginPath(); x.moveTo(-20 + k * 13, -12); x.lineTo(-14 + k * 13, -36); x.lineTo(-8 + k * 13, -12); x.fill(); } });
  } else if (W.cap === 'shawl') {
    piece(c, x => blob(x, [[-30, 60], [-40, 10], [-30, -30], [4, -46], [30, -32], [34, -18], [10, -26], [-14, -10], [-10, 60]]), W.robe);
    cut(c, x => { for (let k = 0; k < 5; k++) { x.beginPath(); x.arc(-22 + k * 3, 30 - k * 14, 3, 0, 6.283); x.fill(); } });
  }
}
// draw a jointed puppet. o: {x, y (ground), s, f (±1), pose, who, t, seed, rod}
export function figure(c, o) {
  const P = o.pose, W = typeof o.who === 'string' ? CAST[o.who] : o.who, t = o.t || 0, sd = o.seed || 1;
  const tr = (o.tremor ?? 1);
  const jx = (vnoise(t * .9 + sd * 7) - .5) * 6 * tr, jy = (vnoise(t * .8 + sd * 3 + 9) - .5) * 4 * tr, jr = (vnoise(t * .7 + sd) - .5) * .04 * tr;
  const TH = 84, SH = 84, TO = 118, UA = 60, FA = 56;
  const hip = [0, 0];
  const kF = add(hip, dir(P.lf[0], TH)), aF = add(kF, dir(P.lf[1], SH));
  const kB = add(hip, dir(P.lb[0], TH)), aB = add(kB, dir(P.lb[1], SH));
  const up = [sin(P.tl), -cos(P.tl)], nn = [cos(P.tl), sin(P.tl)];
  const sh = [up[0] * TO, up[1] * TO], neck = [up[0] * (TO + 14), up[1] * (TO + 14)];
  const ha = P.tl + P.hd, hc = add(neck, [sin(ha) * 40 - cos(ha) * 4, -cos(ha) * 40 - sin(ha) * 4]);
  let af = P.af, ab = P.ab;
  if (o.hf) af = ik(sh, o.hf, UA, FA, -1); if (o.hb) ab = ik(sh, o.hb, UA, FA, -1);
  const eF = add(sh, dir(af[0], UA)), wF = add(eF, dir(af[1], FA)), eB = add(sh, dir(ab[0], UA)), wB = add(eB, dir(ab[1], FA));
  // ground contact: lowest of feet, knees, forehead, hands
  const fh = add(hc, [sin(ha + 1.1) * 42, -cos(ha + 1.1) * 42]);
  let low = Math.max(aF[1] + 8, aB[1] + 8, kF[1] + 14, kB[1] + 14);
  if (o.headGround) low = Math.max(low, fh[1]);
  c.save(); c.translate(o.x + jx, o.y + jy - (o.lift || 0)); c.rotate(jr); c.scale(o.s * o.f, o.s); c.translate(0, -low);
  const sw = (vnoise(t * 2.1 + sd) - .5) * 2;
  // rods (behind)
  if (o.rod !== false) { c.save(); c.globalAlpha = .28; c.strokeStyle = INK; c.lineWidth = 2.2 / o.s * S.lw / 2.3;
    c.beginPath(); c.moveTo(neck[0], neck[1]); c.lineTo(neck[0] - 120, neck[1] + 900); c.stroke();
    c.beginPath(); c.moveTo(wF[0], wF[1]); c.lineTo(wF[0] - 40, wF[1] + 900); c.stroke(); c.restore(); }
  // back arm
  limb(c, sh, ab[0], UA, 15, 13, shade(W.sleeve)); hand(c, limb(c, eB, ab[1], FA, 13, 17, shade(W.sleeve)), ab[1], DYE.hide);
  // back leg
  limb(c, hip, P.lb[0], TH, 17, 13, INK); limb(c, kB, P.lb[1], SH, 13, 10, INK); slipper(c, aB, P.lb[1] < -1 ? -PI / 2 : 0);
  // robe skirt
  const hem = (k, a, l) => add(k, dir(a, l));
  const wb = add(hip, [-nn[0] * 30, -nn[1] * 30]), wf = add(hip, [nn[0] * 30, nn[1] * 30]);
  piece(c, x => blob(x, [wb, wf, add(kF, [nn[0] * 14 + 6, 6]), hem(kF, P.lf[1], 46), hem(kB, P.lb[1], 46 + sw * 4), add(kB, [-14, 6])]), W.robe);
  cut(c, x => { for (let k = 0; k < 4; k++) { const p = [lerp(kF[0], kB[0], .5) + (k - 1.5) * 9, lerp(kF[1], kB[1], .5) + 14]; x.beginPath(); x.ellipse(p[0], p[1], 3, 7, P.tl, 0, 6.283); x.fill(); } });
  // torso
  const tp = (u, v) => [up[0] * u + nn[0] * v, up[1] * u + nn[1] * v];
  piece(c, x => blob(x, [tp(-8, -32), tp(-8, 30), tp(60, 36), tp(TO - 6, 28), tp(TO + 6, 8), tp(TO + 6, -20), tp(TO - 10, -32), tp(50, -36)]), W.robe);
  piece(c, x => blob(x, [tp(10, -10), tp(10, 22), tp(TO - 10, 26), tp(TO, 4), tp(TO - 8, -18)]), W.vest);
  cut(c, x => { for (let k = 0; k < 5; k++) { const p = tp(28 + k * 16, 6); x.beginPath(); x.moveTo(p[0] - 6, p[1]); x.lineTo(p[0], p[1] - 5); x.lineTo(p[0] + 6, p[1]); x.lineTo(p[0], p[1] + 5); x.fill(); } });
  piece(c, x => poly(x, [tp(4, -33), tp(4, 31), tp(20, 33), tp(20, -35)]), W.sash);
  // sash tassel swings
  c.save(); const ts = tp(10, -32); c.translate(ts[0], ts[1]); c.rotate(sw * .3 - P.tl * .5);
  piece(c, x => blob(x, [[-4, 0], [4, 0], [5, 34], [-5, 34]]), W.sash); c.restore();
  rivet(c, hip[0], hip[1], 5);
  // head
  c.save(); c.translate(hc[0], hc[1]); c.rotate(ha); head(c, W, sw); c.restore();
  rivet(c, neck[0], neck[1], 4);
  // front leg (shin + foot below the robe)
  limb(c, kF, P.lf[1], SH, 13, 10, INK); slipper(c, aF, P.lf[1] < -1 ? -PI / 2 : 0); rivet(c, kF[0], kF[1], 4);
  // front arm
  limb(c, sh, af[0], UA, 16, 14, W.sleeve); rivet(c, sh[0], sh[1], 5);
  const wr = limb(c, eF, af[1], FA, 14, 20, W.sleeve); rivet(c, eF[0], eF[1], 4);
  hand(c, wr, af[1], DYE.hide, !!o.openHand);
  const out = { hand: wr, handB: wB };
  if (o.hold) { c.save(); c.translate(wr[0], wr[1] + 10); c.scale(1 / o.s, 1 / o.s); c.scale(o.f, 1); o.hold(c); c.restore(); }
  c.restore();
  return out;
}
const shade = d => d === DYE.hide ? '#b88f5a' : d;

// ---------------- props ----------------
export function oilLamp(c, x, y, s = 1, ang = 0) {
  c.save(); c.translate(x, y); c.rotate(ang); c.scale(s, s);
  piece(c, z => blob(z, [[-46, 0], [-30, -22], [10, -26], [40, -14], [70, -18], [78, -12], [44, 6], [10, 16], [-30, 14]]), DYE.gold);
  piece(c, z => blob(z, [[-56, -6], [-66, -24], [-58, -30], [-48, -12]]), DYE.gold, .8);
  piece(c, z => blob(z, [[-16, -24], [-10, -40], [4, -42], [8, -26]]), DYE.ochre);
  cut(c, z => { for (let k = 0; k < 6; k++) { z.beginPath(); z.arc(-28 + k * 11, -4, 3.5, 0, 6.283); z.fill(); } z.beginPath(); z.arc(-2, -32, 3, 0, 6.283); z.fill(); });
  c.restore();
}
export function flameTongue(c, x, y, h, w, seed, dye = DYE.verm, inner = DYE.gold) {
  const r = mulberry(seed | 0), b = (r() - .5) * .5, hook = (r() - .5) * 1.2;
  const pts = [[x - w / 2, y], [x - w * .55, y - h * .3], [x - w * .2 + b * w, y - h * .6], [x + hook * w * .5, y - h], [x + w * .3 + b * w, y - h * .55], [x + w * .55, y - h * .25], [x + w / 2, y]];
  piece(c, z => blob(z, pts), dye);
  piece(c, z => blob(z, [[x - w * .25, y], [x - w * .2, y - h * .35], [x + hook * w * .2, y - h * .62], [x + w * .2, y - h * .3], [x + w * .25, y]]), inner, .7);
  cut(c, z => { z.beginPath(); z.ellipse(x, y - h * .2, w * .08, h * .12, 0, 0, 6.283); z.fill(); });
}
export function fire(c, x, y, w, h, t, seed = 1, k = 1) {
  const fr = Math.floor(t * 12), n = Math.max(2, Math.round(w / 70));
  for (let i = 0; i < n; i++) {
    const r = mulberry(seed * 101 + i * 7 + fr * 13), hh = h * (.55 + r() * .5) * k, ww = w / n * (1.3 + r() * .5);
    flameTongue(c, x - w / 2 + (i + .5) * w / n + (r() - .5) * 20, y, hh, ww, seed * 31 + i * 17 + fr * 5, i % 2 ? DYE.verm : '#d7561c', i % 3 ? DYE.gold : DYE.ochre);
  }
}
export function smoke(c, x, y, t, n = 5, seed = 3, sc = 1) {
  c.save(); c.globalAlpha = .4;
  for (let i = 0; i < n; i++) { const r = mulberry(seed + i), ph = (t * .25 + r()) % 1, px = x + (r() - .5) * 120 * sc + sin(t + i) * 30 * sc, py = y - ph * 500 * sc;
    piece(c, z => blob(z, [[px - 14 * sc, py + 40 * sc], [px - 30 * sc, py - 40 * sc], [px + 10 * sc, py - 120 * sc], [px + 22 * sc, py - 60 * sc], [px + 8 * sc, py + 20 * sc]]), DYE.soot, .5); }
  c.restore();
}
export function beads(c, x, y, s, o = {}) {
  const n = o.n || 33, burnt = o.burnt, br = o.broken || 0, dye = burnt ? '#2a1d16' : DYE.jade;
  c.save(); c.translate(x, y); c.scale(s, s); c.rotate(o.rot || 0);
  const pts = [];
  for (let i = 0; i < n; i++) { const a = PI / 2 + (i / n) * 2 * PI * (1 - br * .25); const rr = 80 + sin(i * .7) * 4; let p = [cos(a) * rr, sin(a) * rr * .9 - 40];
    if (br && i > n * .7) { const k = (i - n * .7) / (n * .3); p = [p[0] + k * br * 160 * cos(i * 2.1), p[1] + k * br * 220 * sin(i * 1.3) + br * 60]; }
    pts.push(p); }
  c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); pts.slice(0, br ? Math.floor(n * .7) : n).forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); if (!br) c.closePath(); c.stroke();
  for (const p of pts) { piece(c, z => { z.beginPath(); z.arc(p[0], p[1], 9, 0, 6.283); }, dye, .7); cut(c, z => { z.beginPath(); z.arc(p[0] + 2, p[1] - 2, burnt ? 1.5 : 3, 0, 6.283); z.fill(); }); }
  if (!br) { piece(c, z => blob(z, [[-10, 46], [10, 46], [14, 80], [0, 96], [-14, 80]]), burnt ? '#2a1d16' : DYE.ochre);
    c.strokeStyle = INK; for (let k = -2; k <= 2; k++) { c.beginPath(); c.moveTo(k * 3, 92); c.lineTo(k * 6, 130); c.stroke(); } }
  c.restore();
}
export function coin(c, x, y, r, rot = 0) {
  c.save(); c.translate(x, y); c.scale(cos(rot) * .9 + .1, 1);
  piece(c, z => { z.beginPath(); z.arc(0, 0, r, 0, 6.283); }, DYE.gold);
  cut(c, z => { z.beginPath(); z.arc(r * .05, 0, r * .45, 0, 6.283); z.fill(); });
  c.fillStyle = DYE.gold; c.beginPath(); c.arc(r * .25, -r * .05, r * .42, 0, 6.283); c.fill(); c.strokeStyle = INK; c.lineWidth = S.lw; c.stroke();
  c.restore();
}
export function die(c, x, y, s, rot, face = 5) {
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s);
  piece(c, z => { z.beginPath(); z.roundRect(-40, -40, 80, 80, 12); }, DYE.cream);
  const P = { 1: [[0, 0]], 3: [[-20, -20], [0, 0], [20, 20]], 4: [[-20, -20], [20, -20], [-20, 20], [20, 20]], 5: [[-20, -20], [20, -20], [0, 0], [-20, 20], [20, 20]], 6: [[-20, -22], [20, -22], [-20, 0], [20, 0], [-20, 22], [20, 22]] }[face];
  cut(c, z => P.forEach(p => { z.beginPath(); z.arc(p[0], p[1], 8, 0, 6.283); z.fill(); }));
  c.restore();
}
export function knife(c, x, y, s, rot) {
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s);
  piece(c, z => blob(z, [[0, -8], [200, -12], [260, 0], [200, 10], [0, 8]]), '#3a3a40');
  cut(c, z => { z.beginPath(); z.moveTo(30, -2); z.lineTo(220, -4); z.lineWidth = 4; z.stroke(); });
  piece(c, z => { z.beginPath(); z.roundRect(-110, -14, 100, 28, 8); }, DYE.verm);
  piece(c, z => { z.beginPath(); z.roundRect(-14, -30, 18, 60, 6); }, DYE.gold);
  cut(c, z => { for (let k = 0; k < 4; k++) { z.beginPath(); z.arc(-90 + k * 22, 0, 5, 0, 6.283); z.fill(); } });
  c.restore();
}
export function bigHand(c, x, y, s, rot, pose = 'open', dye = DYE.hide) {
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s);
  // sleeve
  piece(c, z => blob(z, [[-260, -70], [-40, -60], [-20, 60], [-260, 80]]), DYE.indigo);
  cut(c, z => { for (let k = 0; k < 5; k++) { z.beginPath(); z.moveTo(-230 + k * 40, -40); z.lineTo(-215 + k * 40, -10); z.lineTo(-230 + k * 40, 20); z.lineTo(-245 + k * 40, -10); z.fill(); } });
  if (pose === 'open') {
    piece(c, z => blob(z, [[-40, -50], [40, -46], [70, -40], [170, -50], [176, -36], [80, -20], [180, -16], [182, 0], [84, 4], [176, 22], [170, 36], [80, 26], [150, 56], [140, 66], [60, 50], [-40, 54]]), dye);
    piece(c, z => blob(z, [[20, -46], [60, -90], [80, -92], [76, -76], [50, -40]]), dye);
  } else if (pose === 'cup') {
    piece(c, z => blob(z, [[-40, -40], [60, -20], [140, -30], [190, -70], [200, -56], [160, 10], [100, 40], [0, 50], [-40, 50]]), dye);
    piece(c, z => blob(z, [[40, -30], [90, -70], [110, -66], [80, -20]]), dye);
  } else if (pose === 'fist') {
    piece(c, z => blob(z, [[-40, -50], [80, -56], [120, -30], [124, 20], [90, 50], [-40, 54]]), dye);
    c.strokeStyle = INK; c.lineWidth = 3; for (let k = 0; k < 3; k++) { c.beginPath(); c.moveTo(80, -30 + k * 24); c.lineTo(120, -26 + k * 24); c.stroke(); }
  }
  cut(c, z => { z.beginPath(); z.moveTo(0, -20); z.quadraticCurveTo(40, 0, 10, 30); z.lineWidth = 3; z.stroke(); });
  rivet(c, -40, 0, 8);
  c.restore();
}

// ---------------- scenery ----------------
export function ground(c, y, dye = DYE.dark, x0 = -3000, x1 = 6000, seed = 1) {
  piece(c, z => { const r = mulberry(seed); z.beginPath(); z.moveTo(x0, y + 400); z.lineTo(x0, y); for (let x = x0; x <= x1; x += 60) z.lineTo(x, y + (r() - .5) * 8); z.lineTo(x1, y + 400); z.closePath(); }, dye);
  cut(c, z => { const r = mulberry(seed + 5); for (let x = x0; x < x1; x += 46) { z.beginPath(); z.ellipse(x + r() * 20, y + 26 + r() * 10, 12, 4, 0, 0, 6.283); z.fill(); } for (let x = x0; x < x1; x += 90) { z.beginPath(); z.moveTo(x, y + 60); z.lineTo(x + 30, y + 56); z.lineTo(x + 60, y + 62); z.lineWidth = 3; z.stroke(); } });
}
export function lattice(c, x, y, w, h, cell = 22) {
  cut(c, z => { z.save(); z.beginPath(); z.rect(x, y, w, h); z.clip();
    for (let j = -1; j < h / cell + 1; j++) for (let i = -1; i < w / cell + 1; i++) { const cx = x + i * cell + (j % 2) * cell / 2, cy = y + j * cell * .6;
      z.beginPath(); z.moveTo(cx, cy - cell * .26); z.lineTo(cx + cell * .38, cy); z.lineTo(cx, cy + cell * .26); z.lineTo(cx - cell * .38, cy); z.fill(); }
    z.restore(); });
}
export function arch(z, x, y, w, h) { z.beginPath(); z.moveTo(x - w / 2, y); z.lineTo(x - w / 2, y - h + w * .55); z.quadraticCurveTo(x - w / 2, y - h, x, y - h - w * .25); z.quadraticCurveTo(x + w / 2, y - h, x + w / 2, y - h + w * .55); z.lineTo(x + w / 2, y); z.closePath(); }
export function house(c, x, gy, w, h, o = {}) {
  const dye = o.dye || DYE.hide, seed = o.seed || 1;
  piece(c, z => { z.beginPath(); z.rect(x - w / 2, gy - h, w, h); }, dye);
  piece(c, z => { z.beginPath(); z.rect(x - w / 2 - 10, gy - h - 14, w + 20, 16); }, DYE.dark);
  cut(c, z => { for (let i = 0; i < w / 24; i++) { z.beginPath(); z.moveTo(x - w / 2 + i * 24 + 4, gy - h - 6); z.lineTo(x - w / 2 + i * 24 + 16, gy - h - 6); z.lineWidth = 4; z.stroke(); } });
  if (o.dome) { piece(c, z => { z.beginPath(); z.moveTo(x - w * .32, gy - h); z.bezierCurveTo(x - w * .34, gy - h - w * .5, x + w * .34, gy - h - w * .5, x + w * .32, gy - h); z.closePath(); }, o.domeDye || DYE.jade);
    cut(c, z => { for (let k = 0; k < 6; k++) { z.beginPath(); z.arc(x - w * .2 + k * w * .08, gy - h - w * .12, 4, PI, 0); z.fill(); } }); }
  // arched door
  if (o.door !== false) { piece(c, z => arch(z, x + (o.doorX || 0), gy, w * .22, h * .45), DYE.dark); if (o.doorOpen) cut(c, z => arch(z, x + (o.doorX || 0), gy, w * .18, h * .42)); }
  // lattice windows
  const nw = o.windows ?? 2;
  for (let k = 0; k < nw; k++) { const wx = x - w / 2 + w * (k + .5) / nw - w * .1, wy = gy - h * .85; c.save(); arch(c, wx + w * .1, wy + h * .3, w * .18, h * .3); c.restore();
    cut(c, z => { arch(z, wx + w * .1, wy + h * .3, w * .18, h * .3); z.save(); z.clip(); z.restore(); });
    piece(c, z => { arch(z, wx + w * .1, wy + h * .3, w * .18, h * .3); }, DYE.ochre, .7);
    lattice(c, wx + w * .02, wy - h * .05, w * .16, h * .34, 16); }
  // wall texture
  cut(c, z => { const r = mulberry(seed); for (let k = 0; k < w * h / 7000; k++) { const bx = x - w / 2 + 14 + r() * (w - 40), by = gy - 20 - r() * h * .35; z.beginPath(); z.moveTo(bx, by); z.lineTo(bx + 18, by); z.lineWidth = 3; z.stroke(); } });
}
export function minaret(c, x, gy, h, dye = DYE.hide) {
  piece(c, z => poly(z, [[x - 34, gy], [x - 26, gy - h * .78], [x + 26, gy - h * .78], [x + 34, gy]]), dye);
  piece(c, z => { z.beginPath(); z.rect(x - 52, gy - h * .8, 104, 18); }, DYE.dark);
  cut(c, z => { for (let k = 0; k < 6; k++) { z.beginPath(); z.rect(x - 46 + k * 16, gy - h * .8 + 5, 8, 8); z.fill(); } });
  piece(c, z => poly(z, [[x - 22, gy - h * .79], [x - 18, gy - h * .92], [x + 18, gy - h * .92], [x + 22, gy - h * .79]]), dye);
  lattice(c, x - 14, gy - h * .91, 28, h * .1, 10);
  piece(c, z => { z.beginPath(); z.moveTo(x - 26, gy - h * .92); z.quadraticCurveTo(x, gy - h * 1.02, x + 26, gy - h * .92); z.closePath(); }, DYE.jade);
  piece(c, z => { z.beginPath(); z.rect(x - 2, gy - h * 1.07, 4, h * .06); }, INK);
  // crescent finial
  piece(c, z => { z.beginPath(); z.arc(x, gy - h * 1.09, 14, 0, 6.283); }, DYE.gold);
  cut(c, z => { z.beginPath(); z.arc(x + 6, gy - h * 1.1, 11, 0, 6.283); z.fill(); });
  cut(c, z => { for (let k = 0; k < 7; k++) { z.beginPath(); arch(z, x, gy - 60 - k * h * .1, 12, 30); z.fill(); } });
}
export function palm(c, x, gy, h, sway = 0) {
  piece(c, z => { z.beginPath(); z.moveTo(x - 12, gy); z.quadraticCurveTo(x + 20, gy - h * .5, x + 10 + sway * 10, gy - h); z.lineTo(x + 22 + sway * 10, gy - h); z.quadraticCurveTo(x + 34, gy - h * .5, x + 12, gy); z.closePath(); }, DYE.dark);
  for (let k = 0; k < 7; k++) { const a = -PI / 2 + (k - 3) * .5 + sway * .1, tx = x + 16 + sway * 10, ty = gy - h;
    piece(c, z => { z.beginPath(); z.moveTo(tx, ty); z.quadraticCurveTo(tx + cos(a) * 90, ty + sin(a) * 90 - 30, tx + cos(a) * 170, ty + sin(a) * 120 + 40); z.quadraticCurveTo(tx + cos(a) * 80, ty + sin(a) * 70, tx, ty + 6); }, DYE.jade, .8);
    cut(c, z => { for (let i = 1; i < 6; i++) { z.beginPath(); z.ellipse(tx + cos(a) * i * 26, ty + sin(a) * i * 18 - 10 + i * 4, 6, 2, a, 0, 6.283); z.fill(); } }); }
}
export function moon(c, x, y, r) {
  piece(c, z => { z.beginPath(); z.arc(x, y, r, 0, 6.283); }, DYE.dark);
  cut(c, z => { z.beginPath(); z.arc(x, y, r * .86, 0, 6.283); z.fill(); });
  piece(c, z => { z.beginPath(); z.arc(x + r * .35, y - r * .1, r * .8, 0, 6.283); }, DYE.dark);
}
export function skyBand(c, x0, x1, y0, y1, seed = 4) {
  piece(c, z => { z.beginPath(); z.rect(x0, y0, x1 - x0, y1 - y0); }, '#2a1e30');
  cut(c, z => { const r = mulberry(seed); for (let k = 0; k < (x1 - x0) / 30; k++) { const sx = x0 + r() * (x1 - x0), sy = y0 + r() * (y1 - y0), s = 2 + r() * 4;
    z.beginPath(); z.moveTo(sx, sy - s * 2); z.lineTo(sx + s * .6, sy); z.lineTo(sx, sy + s * 2); z.lineTo(sx - s * .6, sy); z.fill(); } });
}
export function dunes(c, gy, x0, x1, seed = 2, dye = DYE.ochre) {
  piece(c, z => { const r = mulberry(seed); z.beginPath(); z.moveTo(x0, gy + 400); for (let x = x0; x <= x1; x += 40) z.lineTo(x, gy - 60 - 70 * sin(x * .004 + r()) * sin(x * .0013 + 1)); z.lineTo(x1, gy + 400); z.closePath(); }, dye);
  cut(c, z => { for (let x = x0; x < x1; x += 70) for (let k = 0; k < 3; k++) { z.beginPath(); z.moveTo(x, gy + 30 + k * 40); z.quadraticCurveTo(x + 30, gy + 20 + k * 40, x + 55, gy + 32 + k * 40); z.lineWidth = 3; z.stroke(); } });
}
export function hangingLamp(c, x, y, s = 1, swing = 0) {
  c.save(); c.translate(x, y); c.rotate(swing); c.scale(s, s);
  c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -900); c.lineTo(0, -60); c.stroke();
  for (const sx of [-28, 28]) { c.beginPath(); c.moveTo(0, -60); c.lineTo(sx, 0); c.stroke(); }
  piece(c, z => blob(z, [[-36, 0], [36, 0], [44, 30], [26, 70], [0, 84], [-26, 70], [-44, 30]]), DYE.gold);
  lattice(c, -34, 6, 68, 64, 14);
  piece(c, z => { z.beginPath(); z.rect(-40, -4, 80, 10); }, DYE.dark);
  c.restore();
}
export function arcade(c, x0, x1, gy, h, dye = DYE.hide) {
  piece(c, z => { z.beginPath(); z.rect(x0, gy - h, x1 - x0, h); }, dye);
  cut(c, z => { for (let x = x0 + 150; x < x1 - 100; x += 300) arch(z, x, gy, 200, h * .72), z.fill(); });
  for (let x = x0 + 150; x < x1 - 100; x += 300) { piece(c, z => { z.beginPath(); z.rect(x - 112, gy - h * .55, 24, h * .55); }, DYE.dark); }
  cut(c, z => { for (let x = x0 + 20; x < x1; x += 40) { z.beginPath(); z.arc(x, gy - h + 30, 8, 0, 6.283); z.fill(); } });
}
export function rug(c, x, gy, w) {
  piece(c, z => poly(z, [[x - w / 2, gy], [x + w / 2, gy], [x + w / 2 - 20, gy - 18], [x - w / 2 + 20, gy - 18]]), DYE.verm);
  cut(c, z => { for (let k = 0; k < w / 26; k++) { z.beginPath(); z.arc(x - w / 2 + 20 + k * 26, gy - 9, 4, 0, 6.283); z.fill(); } });
}
export function plaque(c, x, y, w, h, text, size, font = 'Cormorant Garamond') {
  c.strokeStyle = INK; c.globalAlpha = .4; c.lineWidth = 3; c.beginPath(); c.moveTo(x - w * .3, y + h / 2); c.lineTo(x - w * .35, y + 1200); c.moveTo(x + w * .3, y + h / 2); c.lineTo(x + w * .35, y + 1200); c.stroke(); c.globalAlpha = 1;
  piece(c, z => { z.beginPath(); z.roundRect(x - w / 2, y - h / 2, w, h, 18); }, '#2c1a10', 1.5);
  cut(c, z => { z.lineWidth = 4; z.beginPath(); z.roundRect(x - w / 2 + 16, y - h / 2 + 16, w - 32, h - 32, 10); z.stroke();
    for (let k = 0; k < 8; k++) { z.beginPath(); z.arc(x - w / 2 + 34 + k * ((w - 68) / 7), y - h / 2 + 34, 4, 0, 6.283); z.fill(); z.beginPath(); z.arc(x - w / 2 + 34 + k * ((w - 68) / 7), y + h / 2 - 34, 4, 0, 6.283); z.fill(); }
    z.font = `600 ${size}px "${font}"`; z.textAlign = 'center'; z.textBaseline = 'middle'; z.fillText(text, x, y + 4); });
}
