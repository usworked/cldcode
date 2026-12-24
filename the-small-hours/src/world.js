// The set: one room, one tower, and the rule that the room is the top of a tower in the next room.
// Everything here is in the small world's metres; the giant's metres are the same numbers times S.
import { clamp, lerp, TAU, hash, add, sub, mul, dot, V, ss, seg } from './util.js';
import { K, gl, gold, grad, rgrad, air, path, addTo, fillP, glow, rgba, mixc, starPath, steppedArch, sparkle, bb } from './deco.js';

export const S = 120;                                   // one giant metre = 120 of ours
export const TABLE = .60;                               // height of the plinth in the giant's room
// The room at the top of the tower, in its own metres (origin: middle of the floor; +z = the wall with the round window)
export const ROOM = { hw: 8.5, z0: -8.5, z1: 8.5, h: 13, O: { y: 6.5, r: 2.9 }, F: { w: 9, h: 11, y: .6 } };
const Y0 = -TABLE * S;                                  // the giant's floor, seen from the street

// ---------------------------------------------------------------- frames in space
// A drawing plane in 3D: p(u, v) = o + u·U + v·Vv
export const plane = (C, o, U, W) => { const at = (u, v) => [o[0] + U[0] * u + W[0] * v, o[1] + U[1] * u + W[1] * v, o[2] + U[2] * u + W[2] * v]; return { at, P: (u, v) => C.P(at(u, v)), poly: pts => C.poly(pts.map(q => at(q[0], q[1]))), line: (a, b) => C.line(at(...a), at(...b)), px: (u, v) => C.scaleAt(at(u, v)) }; };

// ---------------------------------------------------------------- the round window (the moon)
// k: 0..1 how brightly the moonlight stands in it; lod: number of rays
export function roundWindow(g, F, r, { lit = 1, rays = 24, warm = 0, clipBelow = null, ring = 1, glass = true, hole = null, a = 1 } = {}) {
  const c = F.P(0, 0), px = F.px(0, 0), R = r * px; if (R < .4) return; const circ = (k, n = 72) => { const o = []; for (let i = 0; i < n; i++) { const t = i / n * TAU; o.push([Math.cos(t) * r * k, Math.sin(t) * r * k]); } return F.poly(o); };
  const outer = circ(1); if (outer.length < 3) return; const b = bb(outer), cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2, rr = Math.max(b[2] - b[0], b[3] - b[1]) / 2;
  g.save(); g.globalAlpha *= a;
  if (glass) {
    const A = warm ? '#FFE2A0' : '#F6EBD0', B = warm ? '#F0B24A' : '#D9BE8E', D = warm ? '#8E4E17' : '#8A6A55';
    fillP(g, outer, K.plum0); g.save(); g.globalAlpha *= lit;
    g.fillStyle = rgrad(g, cx - rr * .12, cy - rr * .16, 0, rr * 1.12, [[0, A], [.45, mixc(A, B, .45)], [.8, B], [1, D]]); g.fill(path(outer, true)); g.restore();
    if (hole) { g.save(); g.clip(path(outer, true)); hole(circ); g.restore(); }
  }
  // glazing bars: a sunburst
  const w = clamp(R * .012, .35, 9), bars = (n, k0, k1, ww, off = 0) => { const p = new Path2D(); for (let i = 0; i < n; i++) { const t = (i + off) / n * TAU, l = F.line([Math.cos(t) * r * k0, Math.sin(t) * r * k0], [Math.cos(t) * r * k1, Math.sin(t) * r * k1]); if (l) addTo(p, l); } gl(g, p, ww, { box: [b[0], b[1], b[2], b[3]], sheen: .3, dim: glass && lit > .3 ? .28 : 0 }); };
  if (R > 9) { bars(rays, .30, 1, w); if (R > 60) bars(rays, .62, 1, w * .55, .5); }
  if (R > 14) { gl(g, circ(.30), w * 1.3, { close: true, dim: .15 }); gl(g, circ(.62), w * .9, { close: true, dim: .2 }); }
  if (R > 40) { const q = 8, p = new Path2D(); for (let i = 0; i < q; i++) { const t = i / q * TAU, l = F.line([0, 0], [Math.cos(t) * r * .30, Math.sin(t) * r * .30]); if (l) addTo(p, l); } gl(g, p, w * .8, { box: b, dim: .2 }); }
  if (ring) { gl(g, circ(1.0), w * 3.2, { close: true, sheen: .3 }); if (R > 22) { gl(g, circ(1.055), w * 1.1, { close: true }); gl(g, circ(1.10), w * 2.0, { close: true, sheen: .42 }); } }
  g.restore();
}

// ---------------------------------------------------------------- the painted room, which is also the night
// o: { s: scale (S in the small world, 1 in the giant's), y0: floor height, hide: fn(x,y,z)->0..1 star visibility, k: star brightness, moon: 0..1 }
export function night(g, C, { s = S, y0 = Y0, k = 1, moon = 1, hide = null, wall = 1, twinkle = 0, sides = true, front = false, moonHole = null, ceiling = true, floorFade = 1.6, glowK = 1, rays = 24, open = 1, frontStars = 0, frontWin = 0, warm = 0 } = {}) {
  const R = ROOM, X = R.hw * s, Z0 = R.z0 * s, Z1 = R.z1 * s, Yt = y0 + R.h * s, Yb = y0;
  // walls
  const wallFill = (pts, c0, c1) => { const q = C.poly(pts); if (q.length > 2) { const b = bb(q); g.fillStyle = grad(g, 0, clamp(b[1], -4000, 4000), 0, clamp(b[3], -4000, 5000), [[0, c0], [.55, c1], [1, K.lac]]); g.fill(path(q, true)); } };
  if (wall) {
    g.save(); g.globalAlpha *= wall;
    if (ceiling && C.pos[1] < Yt) { const q = C.poly([[-X, Yt, Z0], [X, Yt, Z0], [X, Yt, Z1], [-X, Yt, Z1]]); if (q.length > 2) { const b = bb(q); g.fillStyle = grad(g, 0, clamp(b[1], -3000, 3000), 0, clamp(b[3], -3000, 3000), [[0, '#160A14'], [1, '#2B1526']]); g.fill(path(q, true)); } }
    wallFill([[-X, Yb, Z1], [X, Yb, Z1], [X, Yt, Z1], [-X, Yt, Z1]], '#2E1629', '#241120');
    if (sides) { wallFill([[-X, Yb, Z0], [-X, Yb, Z1], [-X, Yt, Z1], [-X, Yt, Z0]], '#1C0D19', '#160B14'); wallFill([[X, Yb, Z0], [X, Yb, Z1], [X, Yt, Z1], [X, Yt, Z0]], '#1C0D19', '#160B14'); }
    if (front) wallFill([[-X, Yb, Z0], [X, Yb, Z0], [X, Yt, Z0], [-X, Yt, Z0]], frontStars ? '#271224' : '#1C0D19', frontStars ? '#1E0F1B' : '#160B14');
    g.restore();
  }
  const oc = [0, y0 + R.O.y * s, Z1], op = C.P(oc), vis = op[2] > 0, mr = vis ? R.O.r * s * C.f / op[2] : 0;
  if (vis && moon > 0) { glow(g, op[0], op[1], mr * 3.1, '#8A4A5E', .34 * moon * glowK); glow(g, op[0], op[1], mr * 1.9, '#E9B870', .24 * moon * glowK); }
  // ranks of four-point stars
  if (k > 0) {
    const st = .95, bins = [new Path2D(), new Path2D(), new Path2D(), new Path2D()], put = (x, y, z, r0, e) => {
      const p = C.view(x, y, z); if (p[2] <= .02 * s) return; const f = C.f / p[2], sx = C.ox + p[0] * f, sy = C.oy - p[1] * f, r = r0 * s * f; if (sx < -r || sx > C.W + r || sy < -r || sy > C.H + r || r < .25) return;
      let q = e; if (hide) q *= hide(x, y, z); if (q <= .04) return; starPath(bins[Math.min(3, Math.floor(q * 3.999))], sx, sy, r, .12); };
    const e0 = (y) => clamp((y / s - y0 / s - floorFade) / 2.4);
    for (let i = 0; i < 17; i++) for (let j = 0; j < 13; j++) for (let h = 0; h < 2; h++) {
      const x = (i - 8 + h * .5) * st, y = .7 + (j + h * .5) * st, r = h ? .055 : .150; if (Math.abs(x) > R.hw - .3 || y > R.h - .3) continue;
      const e = e0(y0 + y * s) * (h ? .8 : 1); if (e <= 0) continue;
      if (Math.hypot(x, y - R.O.y) > R.O.r * 1.10 + (h ? .12 : .22)) put(x * s, y0 + y * s, Z1, r, e);
      if (frontStars && !(frontWin && Math.abs(x) < R.F.w / 2 + .5 && y < R.F.h + R.F.y + .5)) put(x * s, y0 + y * s, Z0, r, e * frontStars);
      if (sides && Math.abs(C.pos[0] - X) > 1e-3) { put(-X, y0 + y * s, x * s, r, e * .8); put(X, y0 + y * s, x * s, r, e * .8); }
    }
    if (ceiling) for (let i = 0; i < 17; i++) for (let j = 0; j < 17; j++) for (let h = 0; h < 2; h++) { const x = (i - 8 + h * .5) * st, z = (j - 8 + h * .5) * st; if (Math.abs(x) > R.hw - .3 || Math.abs(z) > R.hw - .3) continue; put(x * s, Yt, z * s, h ? .055 : .150, h ? .8 : 1); }
    [.22, .45, .72, 1].forEach((a, i) => { g.globalAlpha = a * k; g.fillStyle = i > 1 ? '#F4D58C' : '#D9A94E'; g.fill(bins[i]); g.globalAlpha = 1; });
  }
  if (vis && moon > 0 && open > .01) roundWindow(g, plane(C, oc, [1, 0, 0], [0, 1, 0]), R.O.r * s * open, { lit: moon, rays, hole: moonHole });
  return { oc, op, mr };
}

// ---------------------------------------------------------------- the tower
export const T = {
  // half-width, z front, z back, y0, y1, window columns on the front, columns on the side
  blocks: [
    { hw: 20, z0: -20, z1: 20, y0: 0, y1: 36, nf: 5, ns: 11, id: 0 },
    { hw: 16.2, z0: -16.6, z1: 17, y0: 36, y1: 62, nf: 4, ns: 9, id: 1 },
    { hw: 12.6, z0: -14, z1: 14, y0: 62, y1: 86, nf: 3, ns: 7, id: 2 },
    { hw: 9, z0: -9, z1: 9, y0: 86, y1: 100, id: 3 },
    { hw: 7, z0: -7, z1: 7, y0: 100, y1: 104.4, id: 4 },
    { hw: 4.9, z0: -4.9, z1: 4.9, y0: 104.4, y1: 108.6, id: 5 },
    { hw: 2.8, z0: -2.8, z1: 2.8, y0: 108.6, y1: 112.6, id: 6 },
  ], tip: 118.5, fh: 3.6,
};
export const PORTAL = { w: 9.4, h: 13 };

// o: { at:[x,y,z], s: scale, light: 0..1 crown window, moon: 0..1 rim from behind, yCut: only draw above this height (engraving), fire: 0..1, fireTop: height reached, warm: 0..1 light falling down the front, back: draw facing us from behind }
export function tower(g, C, o = {}) {
  const { at = [0, 0, 0], s = 1, light = 1, moon = 1, yCut = null, fire = 0, fireTop = 0, t = 0, detail = 1, lw = 1, dark = 0, sign = 1, a = 1, inside = null, insideO = null, portalOpen = 0, only = null, street = .0 } = o;
  const L = (x, y, z) => [at[0] + x * s, at[1] + y * s, at[2] + z * s], cl = [(C.pos[0] - at[0]) / s, (C.pos[1] - at[1]) / s, (C.pos[2] - at[2]) / s];
  g.save(); g.globalAlpha *= a;
  if (yCut !== null) { const [lo, hi] = Array.isArray(yCut) ? yCut : [yCut, 200], p = C.P(L(0, lo, -20)), q = C.P(L(0, hi, -9)); g.beginPath(); g.rect(0, hi >= T.tip ? -10 : q[1], C.W, lo <= 0 ? 4000 : Math.max(0, p[1] - (hi >= T.tip ? -10 : q[1]))); g.clip(); }
  const order = T.blocks.map((b, i) => i).sort((i, j) => { const ai = T.blocks[i].y0 >= cl[1], aj = T.blocks[j].y0 >= cl[1]; if (ai && aj) return j - i; if (!ai && !aj) return i - j; return ai ? -1 : 1; });
  // finial first when seen from below
  const fin = () => { const y0 = 112.6, y1 = T.tip, p0 = C.P(L(0, y0, 0)), p1 = C.P(L(0, y1, 0)), w = C.scaleAt(L(0, y0, 0)) * s; if (p0[2] < .02) return; const q = [[p0[0] - .85 * w, p0[1]], [p0[0] - .35 * w, lerp(p0[1], p1[1], .45)], [p1[0], p1[1]], [p0[0] + .35 * w, lerp(p0[1], p1[1], .45)], [p0[0] + .85 * w, p0[1]]]; g.fillStyle = gold(g, p0[0] - w, 0, p0[0] + w, 0, .3); g.fill(path(q, true)); };
  if (cl[1] < 112) fin();
  for (const i of order) block(T.blocks[i]);
  if (cl[1] >= 112) fin();
  g.restore();

  function block(b) {
    if (only && !only.includes(b.id)) return;
    const { hw, z0, z1, y0, y1 } = b, H = y1 - y0;
    // horizontal faces
    if (cl[1] > y1) { const q = C.poly([L(-hw, y1, z0), L(hw, y1, z0), L(hw, y1, z1), L(-hw, y1, z1)]); air(g, q, [[0, '#2B1C1C'], [1, '#120C0D']], Math.PI / 2); if (b.id === 2 && light > 0) { const c = C.P(L(0, y1, z0 + 2.4)), r = 9 * s * C.f / Math.max(c[2], .01); g.save(); g.clip(path(q, true)); glow(g, c[0], c[1], r * 1.6, '#FFB84E', .75 * light); g.restore(); } edge(q, .9); }
    const sides = [];
    if (cl[2] < z0) sides.push('f'); if (cl[2] > z1) sides.push('b'); if (cl[0] < -hw) sides.push('l'); if (cl[0] > hw) sides.push('r');
    for (const sd of sides) face(b, sd);
  }
  function edge(q, k = 1, dim = 0) { if (q.length > 1) gl(g, q, clamp(k * lw * 1.2, .5, 4), { close: true, dim }); }
  function face(b, sd) {
    const { hw, z0, z1, y0, y1 } = b, W = (sd === 'f' || sd === 'b') ? hw : (z1 - z0) / 2, zc = (z0 + z1) / 2;
    const F = sd === 'f' ? plane(C, L(0, y0, z0), [s, 0, 0], [0, s, 0]) : sd === 'b' ? plane(C, L(0, y0, z1), [-s, 0, 0], [0, s, 0]) : sd === 'l' ? plane(C, L(-hw, y0, zc), [0, 0, -s], [0, s, 0]) : plane(C, L(hw, y0, zc), [0, 0, s], [0, s, 0]);
    const H = y1 - y0, q = F.poly([[-W, 0], [W, 0], [W, H], [-W, H]]); if (q.length < 3) return; const B = bb(q); if (B[2] < -20 || B[0] > C.W + 20 || B[3] < -20 || B[1] > C.H + 20) return;
    const front = sd === 'f', back = sd === 'b', pm = C.scaleAt(F.at(0, H / 2)) * s, yA = clamp(B[1], -3000, 3000), yB = clamp(B[3], -3000, 4000);
    // body: warm where the crown window spills, plum below; sides darker with a moonlit back edge
    const w0 = front ? light * [.10, .22, .42, .30, .2, .14, .1][b.id] : 0, w1 = front ? light * [.03, .08, .16, .30, .3, .2, .14][b.id] : 0;
    let c0 = mixc(front ? '#251A1B' : back ? '#20181C' : '#18111A', '#A5682A', w0), c1 = mixc(front ? '#191112' : '#110B0F', '#7A4417', w1);
    if (street > 0 && b.id === 0) c1 = mixc(c1, '#8A5A26', street);
    if (fire > 0 && front) { const f = clamp((fireTop - y0) / H); c1 = mixc(c1, '#C4551A', fire * .75 * Math.min(1, f + .15)); c0 = mixc(c0, '#A8501C', fire * .55 * f); }
    g.fillStyle = grad(g, 0, yA, 0, yB, [[0, c0], [1, c1]]); g.fill(path(q, true));
    if (!front && !back) { const e = F.P((sd === 'l' ? -1 : 1) * W, H / 2), i0 = F.P((sd === 'l' ? 1 : -1) * W, H / 2); g.fillStyle = grad(g, e[0], 0, i0[0], 0, [[0, '#D9A65A', .30 * moon], [.35, '#8A4A5E', .12 * moon], [1, '#8A4A5E', 0]]); g.fill(path(q, true)); }
    if (b.id <= 2) shaft(b, F, W, H, sd, pm, B); else if (b.id === 3) crown(b, F, W, H, sd, pm, B); else top(b, F, W, H, sd, pm, B);
    if (dark > 0) { g.fillStyle = rgba(K.lac, dark); g.fill(path(q, true)); }
  }
  // the long shafts: piers, windows, a decorated parapet
  function shaft(b, F, W, H, sd, pm, B) {
    const fh = T.fh, n = Math.round(H / fh), front = sd === 'f', base = b.id === 0, bay = front || sd === 'b' ? 5.4 : 0, nc = front || sd === 'b' ? b.nf : b.ns;
    const wn = new Path2D(), wl = new Path2D(), sill = new Path2D(), lit = new Path2D(); const y00 = base ? (front ? 15 : 12.6) : 1.2;
    const rows = []; for (let y = y00; y < H - 2.6; y += fh) rows.push(y);
    const cols = []; if (bay) { const span = W - bay - 1.1, st = span / nc; for (let i = 0; i < nc; i++) { const x = bay + .75 + st * (i + .5); cols.push([x, Math.min(1.75, st * .56)], [-x, Math.min(1.75, st * .56)]); } for (const x of [-3.1, 0, 3.1]) cols.push([x, 2.1, 1]); } else { const st = (2 * W - 1.6) / nc; for (let i = 0; i < nc; i++) cols.push([-W + .8 + st * (i + .5), Math.min(1.75, st * .56)]); }
    const small = pm * fh < 3.2;
    if (!small) for (const y of rows) for (const [x, w, c] of cols) {
      if (base && c && front && y < 15.5) continue; const h = c ? 2.9 : 2.15, q = F.poly([[x - w / 2, y], [x + w / 2, y], [x + w / 2, y + h], [x - w / 2, y + h]]); if (q.length < 3) continue; const e = hash(b.id * 91 + Math.round(x * 7) * 13 + Math.round(y * 10) * 7 + (sd === 'f' ? 0 : 500));
      addTo(fire > 0 && front && y + b.y0 < fireTop ? lit : e > .80 ? wl : wn, q, true); if (pm > 3 && !c) { const l = F.line([x - w / 2 - .15, y - .1], [x + w / 2 + .15, y - .1]); if (l) addTo(sill, l); }
    }
    g.fillStyle = '#0B0709'; g.fill(wn); g.fillStyle = '#3A2230'; g.fill(wl);
    if (fire > 0 && front) { const yb = B[3], yt = B[1]; g.save(); g.fillStyle = grad(g, 0, yt, 0, yb, [[0, '#FF7A1A'], [.6, '#FFB23E'], [1, '#FFE29A']]); g.globalAlpha *= fire * (.86 + .14 * Math.sin(t * 31)); g.fill(lit); g.restore(); }
    if (pm > 3) { g.strokeStyle = rgba('#B9862F', .55); g.lineWidth = clamp(pm * .08, .5, 2.4); g.stroke(sill); }
    // piers
    const v = (x, w, k, ya = 0, yb = H) => { const l = F.line([x, ya], [x, yb]); if (l) gl(g, l, clamp(w * pm, .35, 7), { box: [l[0][0] - 3, Math.min(l[0][1], l[1][1]), l[0][0] + 3, Math.max(l[0][1], l[1][1])], sheen: k, dim: front ? .10 : .42 }); };
    const yb = base && front ? 14.6 : 0;
    if (bay) { for (const x of [-bay + .15, bay - .15]) v(x, .30, .18, yb); for (const x of [-1.55, 1.55, -4.65, 4.65]) v(x, .15, .12, yb); if (pm > 2.2) { const st = (W - bay - 1.1) / nc; for (let i = 1; i < nc; i++) for (const sg of [-1, 1]) v(sg * (bay + .75 + st * i), .09, .22, yb); } } else if (pm > 2.2) { const st = (2 * W - 1.6) / nc; for (let i = 1; i < nc; i++) v(-W + .8 + st * i, .08, .25); }
    // corners: twin lines, moonlit
    for (const sg of [-1, 1]) { v(sg * (W - .02), .26, .3); if (pm > 2.5) v(sg * (W - .62), .09, .3); }
    // spandrels of the central bay
    if (bay && pm > 5) { const p = new Path2D(); for (const y of rows) { if (base && front && y < 15.5) continue; for (const x of [-3.1, 0, 3.1]) { const l1 = F.line([x - .85, y - .55], [x, y - .12]), l2 = F.line([x, y - .12], [x + .85, y - .55]); if (l1 && l2) { addTo(p, l1); addTo(p, l2); } } } gl(g, p, clamp(pm * .07, .4, 2), { box: B, dim: .25 }); }
    // parapet: band, chevrons, cap
    const hl = (y, w, dim = 0) => { const l = F.line([-W, y], [W, y]); if (l) gl(g, l, clamp(w * pm, .4, 8), { box: [l[0][0], l[0][1] - 3, l[1][0], l[1][1] + 3], sheen: .5, dim }); };
    hl(H - .12, .34); hl(H - .75, .10); hl(H - 2.2, .12, .1);
    if (pm > 4) { const p = new Path2D(), m = Math.round(W * 2 / 1.7), stp = 2 * W / m, z = []; for (let i = 0; i <= m; i++) z.push([-W + i * stp, i % 2 ? H - .95 : H - 2.0]); for (let i = 0; i < m; i++) { const l = F.line(z[i], z[i + 1]); if (l) addTo(p, l); } gl(g, p, clamp(pm * .10, .5, 3), { box: B }); }
    if (base && front) portal(F, pm, B, W);
    else if (base) { hl(12, .2); }
  }
  // three-storey entrance with lobby windows either side
  function portal(F, pm, B, W) {
    const hl = (y, w) => { for (const sg of [-1, 1]) { const l = F.line([sg * (PORTAL.w / 2 + 1.2), y], [sg * W, y]); if (l) gl(g, l, clamp(w * pm, .4, 7), { box: [Math.min(l[0][0], l[1][0]), l[0][1] - 3, Math.max(l[0][0], l[1][0]), l[0][1] + 3], sheen: .5 }); } }; hl(13.4, .3); hl(1.1, .16); hl(12.6, .1);
    for (const sg of [-1, 1]) for (const i of [0, 1, 2]) { const cx = sg * (7.6 + i * 4.35), A = steppedArch(2.5, 9.6, 3).map(p => [p[0] + cx, p[1] + 1.9]), q = F.poly(A); if (q.length < 3) continue; g.fillStyle = grad(g, 0, bb(q)[1], 0, bb(q)[3], [[0, '#1B1016'], [.7, '#0A0607'], [1, '#150D10']]); g.fill(path(q, true)); gl(g, q, clamp(pm * .13, .5, 4), { close: true, sheen: .3 }); if (pm > 6) { const p = new Path2D(); for (const x of [-.42, .42]) { const l = F.line([cx + x, 1.9], [cx + x, 10.6]); if (l) addTo(p, l); } for (const y of [4.1, 6.3, 8.5]) { const l = F.line([cx - 1.25, y], [cx + 1.25, y]); if (l) addTo(p, l); } gl(g, p, clamp(pm * .05, .4, 2), { box: bb(q), dim: .2 }); } }
    for (let i = 0; i < 4; i++) { const w = PORTAL.w + 2.2 - i * .95, h = PORTAL.h + 1.1 - i * .55, A = steppedArch(w, h, 4), q = F.poly(A); if (q.length < 3) continue; if (i === 0) { fillP(g, q, '#0C0808'); } gl(g, q, clamp(pm * (i ? .11 : .22), .5, 6), { close: true, sheen: .3 + i * .08 }); if (i === 3) { const b = bb(q); g.fillStyle = grad(g, 0, b[1], 0, b[3], [[0, '#1A0F0C'], [1, '#080506']]); g.fill(path(q, true)); } }
    // leaves
    const dw = 2.6, dh = 6.4, op = portalOpen; for (const sg of [-1, 1]) { const x0 = sg * (.04 + op * 2.3), x1 = sg * (dw + op * .25), q = F.poly([[x0, 0], [x1, 0], [x1, dh], [x0, dh]]); if (q.length < 3) continue; const b = bb(q); g.fillStyle = grad(g, b[0], 0, b[2], 0, sg < 0 ? [[0, '#2A1A0E'], [1, '#5A3A16']] : [[0, '#4A2E12'], [1, '#22140B']]); g.fill(path(q, true)); gl(g, q, clamp(pm * .09, .5, 4), { close: true }); if (pm > 7) for (const r of [.9, 1.5, 2.1]) { const p = []; for (let k = 0; k <= 12; k++) { const a = Math.PI / 2 + sg * -Math.PI / 2 * k / 12 * -1; p.push([x0 + sg * Math.cos(k / 12 * Math.PI / 2) * r, 3.1 + Math.sin(k / 12 * Math.PI / 2) * r]); } const qq = F.poly(p); if (qq.length > 1) gl(g, qq, clamp(pm * .05, .4, 2.5)); } }
    if (op > .02) { const q = F.poly([[-op * 2.3, 0], [op * 2.3, 0], [op * 2.3, dh], [-op * 2.3, dh]]); fillP(g, q, '#050303'); }
    // fan over the doors
    if (pm > 4) { const p = new Path2D(); for (let k = 0; k <= 10; k++) { const a = Math.PI * k / 10, l = F.line([Math.cos(a) * .7, 6.7 + Math.sin(a) * .7], [Math.cos(a) * 2.9, 6.7 + Math.sin(a) * 2.9]); if (l) addTo(p, l); } gl(g, p, clamp(pm * .07, .4, 3), { box: B }); }
  }
  // the room at the top, from outside
  function crown(b, F, W, H, sd, pm, B) {
    const v = (x, w, ya = 0, yb = H, k = .3) => { const l = F.line([x, ya], [x, yb]); if (l) gl(g, l, clamp(w * pm, .4, 7), { box: [l[0][0] - 3, Math.min(l[0][1], l[1][1]), l[0][0] + 3, Math.max(l[0][1], l[1][1])], sheen: k }); }, hl = (y, w) => { const l = F.line([-W, y], [W, y]); if (l) gl(g, l, clamp(w * pm, .4, 7), { box: [l[0][0], l[0][1] - 3, l[1][0], l[1][1] + 3], sheen: .5 }); };
    if (sd === 'f') {
      const A = steppedArch(ROOM.F.w, ROOM.F.h, 3).map(p => [p[0], p[1] + ROOM.F.y]);
      archWindow(g, F, A, { light, pm, inside, t });
      for (const k of [1, 2]) { const A2 = steppedArch(ROOM.F.w + k * 1.25, ROOM.F.h + k * .62, 3).map(p => [p[0], Math.max(0, p[1] + ROOM.F.y)]); const q = F.poly(A2); if (q.length > 2) gl(g, q, clamp(pm * (k === 1 ? .10 : .20), .5, 6), { close: true, sheen: .32, glow: light * .5 }); }
    } else if (sd === 'b') {
      const c = F.at(0, ROOM.O.y); const FO = plane(C, c, [-s, 0, 0], [0, s, 0]);
      const p = FO.P(0, 0), rr = ROOM.O.r * s * C.f / Math.max(p[2], .001); if (light > 0) glow(g, p[0], p[1], rr * 2.6, '#FFB84E', .42 * light);
      roundWindow(g, FO, ROOM.O.r, { lit: light, warm: 1, rays: 24, hole: insideO });
    } else for (const x of [-5.4, -1.8, 1.8, 5.4]) { const q = F.poly(steppedArch(1.9, 9, 2).map(p => [p[0] + x, p[1] + 1.6])); if (q.length > 2) { fillP(g, q, light > 0 ? mixc('#0C0708', '#8A4E18', light * .7) : '#0C0708'); gl(g, q, clamp(pm * .10, .4, 4), { close: true }); } }
    for (const sg of [-1, 1]) { v(sg * (W - .02), .26); v(sg * (W - .55), .10); v(sg * (W - 1.05), .07); }
    hl(H - .1, .34); hl(H - .65, .12); if (sd !== 'f') { hl(.4, .16); }
  }
  // stepped cap: fluted
  function top(b, F, W, H, sd, pm, B) {
    const n = Math.round(W * 1.6), p = new Path2D(); for (let i = 0; i <= n * 2; i++) { const x = -W + i * W / n, l = F.line([x, 0], [x, H - .55]); if (l) addTo(p, l); } if (pm > 1.4) gl(g, p, clamp(pm * .09, .35, 3), { box: B, dim: sd === 'f' ? .05 : .3 });
    const l = F.line([-W, H - .1], [W, H - .1]), l2 = F.line([-W, H - .55], [W, H - .55]); if (l) gl(g, l, clamp(pm * .32, .5, 6), { box: [l[0][0], l[0][1] - 3, l[1][0], l[1][1] + 3], sheen: .5 }); if (l2) gl(g, l2, clamp(pm * .10, .4, 3), { box: [l2[0][0], l2[0][1] - 3, l2[1][0], l2[1][1] + 3] });
    for (const sg of [-1, 1]) { const e = F.line([sg * W, 0], [sg * W, H]); if (e) gl(g, e, clamp(pm * .22, .5, 5), { box: [e[0][0] - 3, e[1][1], e[0][0] + 3, e[0][1]] }); }
  }
}
// The great stepped window. A = outline in plane coordinates.
export function archWindow(g, F, A, { light = 1, pm = 10, inside = null, t = 0, dark = '#0B0709', bars = 1 } = {}) {
  const q = F.poly(A); if (q.length < 3) return; const b = bb(q), P = path(q, true), cx = (b[0] + b[2]) / 2;
  fillP(g, q, dark);
  if (inside) { g.save(); g.clip(P); inside(b); g.restore(); }
  else if (light > 0) { g.save(); g.globalAlpha *= clamp(light); g.fillStyle = rgrad(g, cx, lerp(b[1], b[3], .62), 0, Math.max(b[2] - b[0], b[3] - b[1]) * .78, [[0, '#FFF6D8'], [.32, '#FFE3A0'], [.7, '#F2B04A'], [1, '#C4701E']]); g.fill(P); g.restore(); }
  if (!bars) return;
  const xs = A.map(p => p[0]), ys = A.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), w = x1 - x0, h = y1 - y0, m = (x0 + x1) / 2, p = new Path2D(), p2 = new Path2D(), ln = (o, a, c) => { const l = F.line(a, c); if (l) addTo(o, l); };
  g.save(); g.clip(P);
  for (const k of [-.30, -.12, .12, .30]) ln(p, [m + k * w, y0], [m + k * w, y0 + h * .56]);
  for (const k of [.14, .28, .42]) ln(p2, [x0, y0 + h * k], [x1, y0 + h * k]);
  ln(p, [x0, y0 + h * .56], [x1, y0 + h * .56]);
  for (let i = 0; i <= 12; i++) { const a = Math.PI * i / 12; ln(p2, [m + Math.cos(a) * w * .09, y0 + h * .56 + Math.sin(a) * w * .09], [m + Math.cos(a) * w * .9, y0 + h * .56 + Math.sin(a) * w * .9]); }
  const d = light > .3 ? .45 : 0; gl(g, p, clamp(pm * .11, .4, 7), { box: b, dim: d }); gl(g, p2, clamp(pm * .07, .3, 5), { box: b, dim: d });
  const arcp = []; for (let i = 0; i <= 14; i++) { const a = Math.PI * i / 14; arcp.push([m + Math.cos(a) * w * .09, y0 + h * .56 + Math.sin(a) * w * .09]); } const aq = F.poly(arcp); if (aq.length > 2) gl(g, aq, clamp(pm * .10, .4, 6), { dim: d });
  g.restore();
}

// ---------------------------------------------------------------- the street, i.e. the table top
export const EDGE = -152;                              // the table ends here
const BL = [[34, 72, -120, -90, 44], [36, 74, -84, -58, 68], [39, 72, -52, -26, 52], [46, 84, -16, 26, 88]];
export function blocks(g, C, { k = 1, at = [0, 0, 0], s = 1, list = BL, warm = 0 } = {}) {
  const L = (x, y, z) => [at[0] + x * s, at[1] + y * s, at[2] + z * s], cz = (C.pos[2] - at[2]) / s, cx = (C.pos[0] - at[0]) / s, cy = (C.pos[1] - at[1]) / s;
  const all = []; for (const b of list) for (const sg of [-1, 1]) all.push([sg, ...b]); all.sort((p, q) => (Math.abs((q[3] + q[4]) / 2 - cz)) - Math.abs((p[3] + p[4]) / 2 - cz));
  for (const [sg, a, b, z0, z1, h] of all) {
    const xi = sg * a, xo = sg * b, faces = [];
    if (cy > h) faces.push([[[xi, h, z0], [xo, h, z0], [xo, h, z1], [xi, h, z1]], '#1E1517', '#120C0E', 0]);
    if (sg > 0 ? cx < xi : cx > xi) faces.push([[[xi, 0, z0], [xi, 0, z1], [xi, h, z1], [xi, h, z0]], '#1D1418', '#0C0809', 1]);
    if (cz < z0) faces.push([[[xi, 0, z0], [xo, 0, z0], [xo, h, z0], [xi, h, z0]], '#130D10', '#0A0707', 2]); else if (cz > z1) faces.push([[[xi, 0, z1], [xo, 0, z1], [xo, h, z1], [xi, h, z1]], '#1A1216', '#0C0809', 2]);
    if (sg > 0 ? cx > xo : cx < xo) faces.push([[[xo, 0, z0], [xo, 0, z1], [xo, h, z1], [xo, h, z0]], '#1D1418', '#0C0809', 1]);
    for (const [p, c0, c1, kind] of faces) { const q = C.poly(p.map(v => L(...v))); if (q.length < 3) continue; const B = bb(q); g.fillStyle = grad(g, 0, clamp(B[1], -2000, 2000), 0, clamp(B[3], -2000, 3000), [[0, mixc(c0, '#6A3A1C', warm * .5)], [1, mixc(c1, '#A8551C', warm * .8)]]); g.fill(path(q, true)); }
    const e = (p, r, w, dim) => { const l = C.line(L(...p), L(...r)); if (l) { const d = (l[0][2] + l[1][2]) / 2; gl(g, l, clamp(w * C.f * s / d, .4, 3.2), { box: [Math.min(l[0][0], l[1][0]) - 2, Math.min(l[0][1], l[1][1]) - 2, Math.max(l[0][0], l[1][0]) + 2, Math.max(l[0][1], l[1][1]) + 2], dim, a: k }); } };
    e([xi, h, z0], [xi, h, z1], .16, .15); e([xi, h, z0], [xo, h, z0], .14, .45); e([xi, 0, z1], [xi, h, z1], .13, .35); e([xi, 0, z0], [xi, h, z0], .13, .55); if (cy > h) e([xi, h, z1], [xo, h, z1], .14, .3);
  }
}
// Pavement: lacquer that mirrors, with gold inlay running to the portal.
export function street(g, C, { reflect = null, at = [0, 0, 0], s = 1, k = 1, wet = 1, glowAt = null, edge = true, warm = 0 } = {}) {
  const L = (x, y, z) => [at[0] + x * s, at[1] + y * s, at[2] + z * s], X = 150;
  const q = C.poly([L(-X, 0, EDGE), L(X, 0, EDGE), L(X, 0, 90), L(-X, 0, 90)]); if (q.length < 3) return; const B = bb(q);
  g.save(); g.clip(path(q, true)); g.fillStyle = grad(g, 0, clamp(B[1], -2000, 2000), 0, clamp(B[3], -2000, 3000), [[0, mixc('#1D1217', '#7A3A16', warm)], [.35, mixc('#120C0E', '#5A2A12', warm)], [1, '#0A0707']]); g.fill(path(q, true));
  if (reflect) reflect();
  const ln = (a, b, w, o = {}) => { const l = C.line(L(...a), L(...b)); if (!l) return; const d = Math.max(.3 * s, (l[0][2] + l[1][2]) / 2), near = Math.min(l[0][2], l[1][2]); gl(g, l, clamp(w * C.f * s / Math.max(near * 1.6, .2 * s), .5, 9) * .8, { box: [Math.min(l[0][0], l[1][0]) - 2, Math.min(l[0][1], l[1][1]) - 2, Math.max(l[0][0], l[1][0]) + 2, Math.max(l[0][1], l[1][1]) + 2], a: k * .9, ...o }); };
  for (const sg of [-1, 1]) { ln([sg * 5.2, 0, EDGE + 3], [sg * 5.2, 0, -21], .10); ln([sg * 5.9, 0, EDGE + 3], [sg * 5.9, 0, -21], .045); ln([sg * 13, 0, EDGE + 3], [sg * 13, 0, -21], .06, { dim: .2 }); ln([sg * 32, 0, EDGE + 3], [sg * 32, 0, 60], .09, { dim: .25 }); }
  for (let z = -144; z < -24; z += 12) { const w = Math.abs(z % 24) < 1 ? .06 : .035; ln([-32, 0, z], [-13, 0, z], w, { dim: .45 }); ln([13, 0, z], [32, 0, z], w, { dim: .45 }); ln([-5.2, 0, z], [0, 0, z + 5.2], .05, { dim: .15 }); ln([0, 0, z + 5.2], [5.2, 0, z], .05, { dim: .15 }); }
  if (edge) { ln([-X, 0, EDGE + 3], [X, 0, EDGE + 3], .30); ln([-X, 0, EDGE + 1.6], [X, 0, EDGE + 1.6], .10); }
  g.restore();
}
export const mirror = C => ({ ...C, P: (x, y, z) => { if (Array.isArray(x)) [x, y, z] = x; return C.P(x, -y, z); }, view: (x, y, z) => C.view(x, -y, z), poly: (p, n) => C.poly(p.map(v => [v[0], -v[1], v[2]]), n), line: (a, b, n) => C.line([a[0], -a[1], a[2]], [b[0], -b[1], b[2]], n), scaleAt: (x, y, z) => { if (Array.isArray(x)) [x, y, z] = x; return C.scaleAt(x, -y, z); } });

// The letting sign, hanging by one chain (local: metres, hung at the portal).
export function sign(g, C, { at = [6.9, 0, -20.4], s = 1, ang = .42, swing = 0, a = 1 } = {}) {
  const o = add(at, [0, 11.2 * s, 0]), F = plane(C, o, [s, 0, 0], [0, s, 0]), px = F.px(0, 0); if (px * s < 2) return; const th = ang + swing, c = Math.cos(th), n = Math.sin(th), R = (x, y) => [x * c + y * n, -x * n + y * c];
  const w = 3.9, h = 1.55, pv = [-w * .5 + .25, -1.2], loc = (x, y) => { const q = R(x - pv[0], y - pv[1]); return [q[0] + pv[0], q[1] + pv[1]]; };
  const ch = F.line([pv[0], 0], [pv[0], pv[1]]); if (ch) gl(g, ch, clamp(px * .06, .5, 3)); const lo = F.line([w * .5 - .25, 0], [w * .5 - .20, -.62]); if (lo) gl(g, lo, clamp(px * .06, .5, 3), { dim: .3 });
  const box = [[-w / 2, -1.15], [w / 2, -1.15], [w / 2, -1.15 - h], [-w / 2, -1.15 - h]].map(p => loc(...p)), q = F.poly(box); if (q.length < 3) return; fillP(g, q, '#120C0A'); gl(g, q, clamp(px * .10, .6, 5), { close: true });
  const p0 = F.P(...loc(-w / 2, -1.15)), p1 = F.P(...loc(w / 2, -1.15)), p2 = F.P(...loc(-w / 2, -1.15 - h)); g.save(); g.globalAlpha *= a; g.transform((p1[0] - p0[0]) / 390, (p1[1] - p0[1]) / 390, (p2[0] - p0[0]) / 155, (p2[1] - p0[1]) / 155, p0[0], p0[1]);
  g.fillStyle = gold(g, 0, 0, 390, 155, .4); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '62px "Poiret One"'; g.lineWidth = 1.6; g.strokeStyle = g.fillStyle; g.fillText('OFFICES', 195, 50); g.strokeText('OFFICES', 195, 50); g.font = '56px "Poiret One"'; g.fillText('TO LET', 195, 113); g.strokeText('TO LET', 195, 113); g.restore();
}
