// The young man (and the old man): a side-view 2.5D rig painted as knife strokes every frame,
// from fixed seeds so the paint never boils. Angles are world angles from straight down
// (positive = toward the way he faces); torso: 0 upright, + leaning forward.
import { KNIFE, BRUSH, DAB, LINE, hex, mixc, shade } from '../engine/impasto.js';
import { lerp, clamp, hash, mixObj } from './util.js';

// proportions, in units of standing height
const L = { torso: .3, neck: .035, head: .066, ua: .165, fa: .15, hand: .055, th: .245, sh: .235, foot: .075 };

export const OUTFIT = {
  day: { top: '#3f4e58', top2: '#2e3a42', pants: '#2a2c36', skin: '#a3755a', hair: '#17120f', beard: '#221812', shoe: '#1a1a1e', cap: null, long: 0 },
  prayer: { top: '#ece4d2', top2: '#cfc5ae', pants: '#d9d0ba', skin: '#a3755a', hair: '#17120f', beard: '#221812', shoe: null, cap: '#f4f0e4', long: 1 },
  old: { top: '#dfe2dc', top2: '#b9beb8', pants: '#c8ccc4', skin: '#8e6448', hair: '#d8d4cc', beard: '#e4e0d8', shoe: null, cap: '#ece8dc', long: 1 },
};

const dirA = (a, f) => [Math.sin(a) * f, Math.cos(a)];
const add2 = (p, d, l) => [p[0] + d[0] * l, p[1] + d[1] * l];

// forward kinematics: pose → joints (relative to hip at 0,0, height 1)
export function joints(p) {
  const f = p.f ?? 1, J = {};
  J.hip = [0, 0];
  const td = [Math.sin(p.torso) * f, -Math.cos(p.torso)];
  J.sh = add2(J.hip, td, L.torso);
  const ha = p.torso + (p.neck ?? 0), hd = [Math.sin(ha) * f, -Math.cos(ha)];
  J.neck = add2(J.sh, hd, L.neck * .4);
  J.head = add2(J.sh, hd, L.neck + L.head);
  J.headAng = ha;
  for (const s of ['n', 'b']) {                     // near / far limbs
    const leg = p.legs[s === 'n' ? 0 : 1], arm = p.arms[s === 'n' ? 0 : 1];
    const knee = add2(J.hip, dirA(leg[0], f), L.th), shinA = leg[0] - leg[1];
    const ank = add2(knee, dirA(shinA, f), L.sh);
    J[s + 'knee'] = knee; J[s + 'ank'] = ank; J[s + 'shinA'] = shinA;
    J[s + 'toe'] = add2(ank, dirA(shinA + Math.PI / 2 + (leg[2] ?? 0), f), L.foot);
    const shp = add2(J.sh, [-td[0] * .02, -td[1] * .02], 1);
    const elb = add2(shp, dirA(arm[0], f), L.ua), faA = arm[0] + arm[1];
    const wr = add2(elb, dirA(faA, f), L.fa);
    J[s + 'shp'] = shp; J[s + 'elb'] = elb; J[s + 'wr'] = wr; J[s + 'faA'] = faA;
    J[s + 'hand'] = add2(wr, dirA(faA + (arm[2] ?? 0), f), L.hand * .6);
  }
  return J;
}
// lowest point of the legs (and optionally the head / hands): used to stand a pose on the ground
export function lowest(J, withHead = false) {
  let m = Math.max(J.nknee[1], J.bknee[1], J.nank[1] + .02, J.bank[1] + .02, J.ntoe[1], J.btoe[1]);
  if (withHead) m = Math.max(m, J.head[1] + L.head);
  return m;
}

// paint the figure. x,y = point on the ground under the hip (or hip itself if o.hipAt); s = standing height in px
export function man(out, pose, x, y, s, o = {}) {
  const W = typeof o.outfit === 'object' ? o.outfit : OUTFIT[o.outfit || 'day'], f = pose.f ?? 1, seed = (o.seed ?? 1) * 100, alpha = o.alpha ?? 1, rev = o.rev ?? 0;
  const J = joints(pose);
  const hy = o.hipAt ? y : y - lowest(J, o.headDown) * s;
  const T = p => [x + p[0] * s, hy + p[1] * s];
  const seg = (a, b, w, c, c2, sd, taper = 0, extra = 1.12) => {
    const A = T(a), B = T(b), len = Math.hypot(B[0] - A[0], B[1] - A[1]);
    out.push({ x: (A[0] + B[0]) / 2, y: (A[1] + B[1]) / 2, ang: Math.atan2(B[1] - A[1], B[0] - A[0]), len: len * extra + w * s * .5, wid: w * s, c: hex(c), c2: hex(c2 || c), seed: seed + sd, type: KNIFE, taper, alpha, rev, hgt: 1.05 });
  };
  const dab = (p, rx, ry, ang, c, sd, c2) => { const q = T(p); out.push({ x: q[0], y: q[1], ang, len: rx * s, wid: ry * s, c: hex(c), c2: hex(c2 || c), seed: seed + sd, type: DAB, alpha, rev, hgt: 1.1 }); };
  const dk = (c, k) => { const h = hex(c); return '#' + h.map(v => Math.round(clamp(v * k) * 255).toString(16).padStart(2, '0')).join(''); };
  const legC = W.long && o.longLegs !== false ? W.pants : W.pants;
  // far leg + far arm (darker: away from the light)
  seg(J.hip, J.bknee, .088, dk(legC, .72), null, 1);
  seg(J.bknee, J.bank, .068, dk(legC, .7), null, 2);
  if (W.shoe) seg(J.bank, J.btoe, .045, W.shoe, null, 3, 0, 1); else seg(J.bank, J.btoe, .035, dk(W.skin, .75), null, 3, .3, 1);
  seg(J.bshp, J.belb, .062, dk(W.top, .7), null, 4);
  seg(J.belb, J.bwr, .052, dk(W.top, .68), null, 5);
  dab(J.bhand, .05, .036, Math.atan2(J.bhand[1] - J.bwr[1], J.bhand[0] - J.bwr[0]), dk(W.skin, .75), 6);
  // torso (hoodie / kurta): a tapered block from hip to shoulder, chest forward
  const tm = [(J.hip[0] + J.sh[0]) / 2, (J.hip[1] + J.sh[1]) / 2];
  seg(J.hip, J.sh, .145, W.top, W.top2, 7, -.15, 1.0);
  // chest plane: lighter knife on the lit side
  const nrm = [-(J.sh[1] - J.hip[1]), J.sh[0] - J.hip[0]], nl = Math.hypot(nrm[0], nrm[1]) || 1;
  const lit = [tm[0] - nrm[0] / nl * .03 * f, tm[1] - nrm[1] / nl * .03 * f];
  seg([lit[0], lit[1] + .05], [lit[0] + (J.sh[0] - J.hip[0]) * .5, lit[1] + (J.sh[1] - J.hip[1]) * .5], .07, dk(W.top, 1.18), W.top, 8, 0, 1.0);
  if (W.long) {     // kurta skirt over the thighs
    const kh = [(J.nknee[0] + J.hip[0]) / 2 * 1.0, (J.nknee[1] + J.hip[1]) / 2];
    seg(J.hip, [lerp(J.hip[0], J.nknee[0], .85), lerp(J.hip[1], J.nknee[1], .85)], .13, W.top, W.top2, 9, -.2, 1);
    seg(J.hip, [lerp(J.hip[0], J.bknee[0], .8), lerp(J.hip[1], J.bknee[1], .8)], .13, dk(W.top, .85), null, 10, -.2, 1);
  }
  // near leg
  seg(J.hip, J.nknee, .092, legC, dk(legC, .85), 11);
  seg(J.nknee, J.nank, .07, legC, dk(legC, .85), 12);
  if (W.shoe) seg(J.nank, J.ntoe, .048, W.shoe, null, 13, 0, 1); else seg(J.nank, J.ntoe, .036, W.skin, null, 13, .3, 1);
  if (W.long) seg(J.hip, [lerp(J.hip[0], J.nknee[0], .8), lerp(J.hip[1], J.nknee[1], .8)], .13, W.top, W.top2, 14, -.1, 1);
  // neck + head
  seg(J.sh, J.neck, .045, dk(W.skin, .9), null, 15, 0, 1.15);
  const ha = J.headAng, hd = [Math.sin(ha) * f, -Math.cos(ha)], hn = [Math.cos(ha) * f, Math.sin(ha) * f * f];   // head up / forward
  const fw = [Math.cos(ha) * f, Math.sin(ha)];
  const hp = (u, v) => [J.head[0] + hd[0] * u + fw[0] * v, J.head[1] + hd[1] * u + fw[1] * v];
  const hang = Math.atan2(hd[1], hd[0]);
  dab(J.head, .14, .118, hang, W.skin, 16, dk(W.skin, .9));
  dab(hp(-.004, .03), .07, .045, hang, dk(W.skin, 1.12), 17);              // lit face plane
  dab(hp(-.002, .066), .03, .022, hang, dk(W.skin, .95), 18);              // nose
  if (W.beard) { dab(hp(-.04, .022), .05, .085, hang, W.beard, 19); dab(hp(-.058, .042), .032, .04, hang, W.beard, 26); }
  dab(hp(.014, .04), .012, .013, 0, '#100c0a', 20);                        // eye
  dab(hp(.03, .042), .008, .03, hang + Math.PI / 2, W.beard || W.hair, 27);          // brow
  if (W.scarf) { dab(hp(.012, -.02), .17, .14, hang, W.scarf, 21, dk(W.scarf, .85)); dab(hp(-.06, -.03), .09, .12, hang, dk(W.scarf, .9), 30); dab(hp(0, .03), .085, .05, hang, dk(W.skin, 1.1), 31); dab(hp(.014, .04), .012, .013, 0, '#100c0a', 32); }
  else if (W.cap) dab(hp(.052, -.012), .052, .128, hang, W.cap, 21, dk(W.cap, .85));
  else { dab(hp(.046, -.018), .07, .122, hang, W.hair, 21); dab(hp(.012, -.05), .07, .045, hang, W.hair, 28); }
  dab(hp(.0, -.014), .028, .03, hang, dk(W.skin, .82), 22);                // ear
  if (!W.long) dab(add2(J.sh, [-Math.cos(J.headAng) * f, -Math.sin(J.headAng)], .055), .07, .06, hang, W.top2, 29);   // hood behind the neck
  // near arm
  seg(J.nshp, J.nelb, .066, W.top, dk(W.top, .9), 23);
  seg(J.nelb, J.nwr, .055, W.top, dk(W.top, .9), 24);
  dab(J.nhand, .056, .04, Math.atan2(J.nhand[1] - J.nwr[1], J.nhand[0] - J.nwr[0]), W.skin, 25, dk(W.skin, .88));
  return { J, T };
}

// ---- poses (legs: [near, far] as [thigh, knee, foot]; arms: [near, far] as [upper, elbow, hand])
export const POSE = {
  stand: { torso: 0, neck: 0, legs: [[.02, 0], [-.02, 0]], arms: [[.05, .1], [-.04, .12]] },
  qiyam: { torso: 0, neck: .12, legs: [[.02, 0], [-.02, 0]], arms: [[.3, -2.85], [.26, -2.8]] },
  ruku: { torso: 1.5, neck: .05, legs: [[.12, 0], [.08, 0]], arms: [[.2, -.02], [.16, 0]] },
  sujud: { torso: 2.05, neck: .25, legs: [[.42, 1.98, .3], [.38, 1.98, .3]], arms: [[.32, 1.25], [.26, 1.25]] },
  jalsa: { torso: .08, neck: .15, legs: [[1.5, 3.05, .5], [1.48, 3.05, .5]], arms: [[.3, 1.1], [.25, 1.1]] },
  kneel: { torso: .55, neck: .2, legs: [[.05, 1.6, .3], [.02, 1.6, .3]], arms: [[.8, .3], [.7, .35]] },
  kneelPush: { torso: .95, neck: .15, legs: [[.12, 1.68, .3], [.08, 1.68, .3]], arms: [[1.25, .15], [1.15, .2]] },
  ledge: { torso: .32, neck: .35, legs: [[1.45, 1.4], [1.4, 1.35]], arms: [[.75, .55], [.7, .6]] },
  ledgeUp: { torso: .05, neck: -.25, legs: [[1.45, 1.4], [1.4, 1.35]], arms: [[.45, .55], [.4, .6]] },
  desk: { torso: .12, neck: .12, legs: [[1.5, 1.45], [1.46, 1.42]], arms: [[.62, .85], [.55, .9]] },
  deskReach: { torso: .2, neck: .2, legs: [[1.5, 1.45], [1.46, 1.42]], arms: [[1.0, .35], [.55, .9]] },
  bedSit: { torso: .18, neck: .1, legs: [[1.57, 0, -.2], [1.55, 0, -.2]], arms: [[.35, .5], [.3, .55]] },
  bedReach: { torso: .55, neck: .25, legs: [[1.57, 0, -.2], [1.55, 0, -.2]], arms: [[-.2, .45], [.3, .55]] },
};
export const blend = (a, b, k) => ({
  torso: lerp(a.torso, b.torso, k), neck: lerp(a.neck ?? 0, b.neck ?? 0, k), f: a.f ?? b.f ?? 1,
  legs: [0, 1].map(i => [0, 1, 2].map(j => lerp(a.legs[i][j] ?? 0, b.legs[i][j] ?? 0, k))),
  arms: [0, 1].map(i => [0, 1, 2].map(j => lerp(a.arms[i][j] ?? 0, b.arms[i][j] ?? 0, k))),
});
export const facing = (p, f) => ({ ...p, f });

// walking / running cycles
export function walkPose(ph, run = 0) {
  const s = Math.sin(ph), c = Math.cos(ph), A = lerp(.42, .85, run);
  const kn = k => lerp(.12, .2, run) + Math.max(0, Math.sin(ph + k + .9)) * lerp(.55, 1.6, run);
  return {
    torso: lerp(.06, .28, run), neck: lerp(.02, -.15, run),
    legs: [[s * A + run * .2, kn(0)], [-s * A + run * .2, kn(Math.PI)]],
    arms: [[-s * lerp(.35, .9, run), lerp(.3, 1.5, run)], [s * lerp(.35, .9, run), lerp(.3, 1.5, run)]],
  };
}
export const bob = (ph, run = 0) => -Math.abs(Math.cos(ph)) * lerp(.014, .05, run);

// ---- back view (at the gate): shoulders, hood, head from behind; sway = weight shift; turn 0..1 starts to show profile
export function manBack(out, x, y, s, { sway = 0, breath = 0, seed = 7, look = 0 } = {}) {
  const W = OUTFIT.day, P = (u, v) => [x + u * s, y + v * s];
  const k = (a, b, w, c, sd, c2) => { const A = P(...a), B = P(...b); out.push({ x: (A[0] + B[0]) / 2, y: (A[1] + B[1]) / 2, ang: Math.atan2(B[1] - A[1], B[0] - A[0]), len: Math.hypot(B[0] - A[0], B[1] - A[1]) + w * s * .4, wid: w * s, c: hex(c), c2: hex(c2 || c), seed: seed * 50 + sd, type: KNIFE, hgt: 1.05 }); };
  const d = (p, rx, ry, c, sd, c2) => { const q = P(...p); out.push({ x: q[0], y: q[1], ang: Math.PI / 2, len: ry * s, wid: rx * s, c: hex(c), c2: hex(c2 || c), seed: seed * 50 + sd, type: DAB, hgt: 1.1 }); };
  const sw = sway * .02;
  k([-.045 + sw, -.5], [-.05, -.03], .085, W.pants, 1, '#22242c'); k([.045 + sw, -.5], [.055, -.03], .085, '#30323c', 2);
  d([-.05, -.01], .07, .04, W.shoe, 3); d([.055, -.01], .07, .04, W.shoe, 4);
  k([sw, -.52], [sw * .5, -.8 - breath * .004], .25, W.top, 5, W.top2);                       // back
  k([-.12 + sw, -.78], [-.15 + sw, -.52], .062, W.top2, 6); k([.12 + sw, -.78], [.15 + sw, -.52], .062, W.top, 7);   // arms
  d([-.155 + sw, -.49], .045, .05, W.skin, 8); d([.155 + sw, -.49], .045, .05, W.skin, 9);
  k([-.09 + sw, -.79], [.09 + sw, -.79], .07, W.top, 10, W.top2);                                // shoulders
  d([sw * .5 + look * .015, -.875], .115, .135, W.hair, 11, '#241c18');                           // head (from behind)
  d([sw * .5 - .06 + look * .03, -.87], .028, .04, W.skin, 12);                                   // ear
  if (look > .1) d([sw * .5 - .07 * look, -.86], .04 * look, .07, W.skin, 13);                    // cheek as he turns
  d([sw * .5, -.8], .16, .06, W.top2, 14);                                                         // hood fold
}

// ---- top view figure (overhead street): head + shoulders + a hint of stride
export function topPerson(out, x, y, r, { ang = 0, coat = '#3a3a44', hair = '#1c1816', seed = 1, ph = 0, alpha = 1, rev = 0 } = {}) {
  const ca = Math.cos(ang), sa = Math.sin(ang), Rr = (u, v) => [x + ca * u - sa * v, y + sa * u + ca * v];
  const st = Math.sin(ph) * r * .35;
  for (const sd of [1, -1]) { const p = Rr(st * sd, sd * r * .3); out.push({ x: p[0], y: p[1], ang, len: r * .5, wid: r * .26, c: hex('#1e1c22'), seed: seed * 9 + sd, type: DAB, alpha, rev }); }
  const s0 = Rr(0, 0); out.push({ x: s0[0], y: s0[1], ang: ang + Math.PI / 2, len: r * 1.25, wid: r * .62, c: hex(coat), c2: shade(hex(coat), .8), seed: seed * 9 + 3, type: KNIFE, alpha, rev, hgt: 1.1 });
  const h0 = Rr(r * .05, 0); out.push({ x: h0[0], y: h0[1], ang, len: r * .46, wid: r * .42, c: hex(hair), seed: seed * 9 + 4, type: DAB, alpha, rev, hgt: 1.2 });
}

// ---- the old man from above, praying on cardboard: k = 0 stand, 1 bow, 2 prostrate, 3 sit
export function oldManTop(out, x, y, r, st, { seed = 3, rev = 0 } = {}) {
  const W = OUTFIT.old;
  // cardboard (warm ochre, a few torn planes)
  for (let i = 0; i < 5; i++) out.push({ x: x + (i - 2) * r * .32 + (hash(i) - .5) * r * .1, y: y + (hash(i + 4) - .5) * r * .2, ang: (hash(i + 9) - .5) * .12, len: r * .45, wid: r * 1.1, c: hex(i % 2 ? '#b98a52' : '#c49660'), c2: hex('#a87a46'), seed: seed * 40 + i, type: KNIFE, rev, hgt: .8 });
  out.push({ x: x - r * .1, y: y - r * .5, ang: 0, len: r * 1.5, wid: r * .05, c: hex('#8a6438'), seed: seed * 40 + 9, type: LINE, rev, alpha: .7 });
  // body: stands at the back of the cardboard, extends forward as he bows / prostrates (facing +x)
  const ext = st <= 1 ? st * .45 : st <= 2 ? .45 + (st - 1) * .55 : 1 - (st - 2) * .45;
  const bx = x - r * .55, len = r * (.55 + ext * 1.05), cx = bx + len / 2;
  out.push({ x: cx, y, ang: 0, len, wid: r * .62, c: hex(W.top), c2: hex(W.top2), seed: seed * 40 + 20, type: KNIFE, rev, hgt: 1.15 });
  out.push({ x: cx - len * .1, y: y - r * .05, ang: 0, len: len * .5, wid: r * .25, c: shade(hex(W.top), 1.15), seed: seed * 40 + 21, type: KNIFE, rev, alpha: .8 });
  const hx = bx + len - r * .05;
  out.push({ x: hx, y, ang: 0, len: r * .4, wid: r * .38, c: hex(W.cap), seed: seed * 40 + 22, type: DAB, rev, hgt: 1.3 });
  if (st > 1.3) { const k = clamp((st - 1.3) / .7) * (st > 2 ? clamp(1 - (st - 2) * 2) : 1); for (const s of [1, -1]) out.push({ x: hx + r * .05, y: y + s * r * .32, ang: 0, len: r * .3 * (.5 + k * .5), wid: r * .16, c: hex(W.skin), seed: seed * 40 + 23 + s, type: DAB, rev, alpha: k }); }
}
