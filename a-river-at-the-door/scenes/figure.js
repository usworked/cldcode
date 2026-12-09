// The painted figure: a 2.5D side-view rig rebuilt from knife strokes every frame, with fixed seeds (no boiling).
// Units: H = standing height in scene units; (x, y) = the ground point under the hips; f = facing (+1 right, -1 left).
// Angles: limbs 0 = hanging down, + = swung forward; torso / neck 0 = upright, + = leaning forward.
import { KNIFE, BRUSH, DAB, LINE, hex, shade, mixc } from '../engine/impasto.js';
import { lerp, clamp } from './common.js';

const PI = Math.PI;
export const BASE = {
  hip: [0, -.52], tor: .02, nk: .04,
  thL: .03, shL: 0, ftL: PI / 2, thR: -.03, shR: -.03, ftR: PI / 2,
  uaL: .06, faL: .14, hdL: .16, uaR: -.04, faR: .08, hdR: .1,
  fuL: 1, ffL: 1, fuR: 1, ffR: 1, lid: 0, jaw: 0,
};
const P_ = o => ({ ...BASE, ...o });
export const POSE = {
  stand: P_({}),
  qiyam: P_({ uaL: .14, faL: 2.15, hdL: 2.5, uaR: .18, faR: 2.25, hdR: 2.6, fuL: .92, fuR: .92, ffL: .5, ffR: .52, nk: .2, lid: .55 }),
  takbir: P_({ uaL: .62, faL: 2.92, hdL: 3.02, uaR: .7, faR: 2.98, hdR: 3.08, ffL: .95, ffR: .95, nk: .06 }),
  ruku: P_({ hip: [-.05, -.512], tor: PI / 2 - .04, nk: PI / 2 + .02, thL: .13, shL: .02, thR: .1, shR: 0,
    uaL: -.78, faL: -.84, hdL: -.6, uaR: -.8, faR: -.86, hdR: -.6 }),
  sujood: P_({ hip: [-.03, -.262], tor: 2.0, nk: 2.25, thL: .24, shL: -PI / 2 - .2, ftL: -.35, thR: .2, shR: -PI / 2 - .2, ftR: -.3,
    uaL: .95, faL: -.75, hdL: PI / 2, fuL: .8, ffL: .55, uaR: .9, faR: -.8, hdR: PI / 2, fuR: .82, ffR: .55, lid: 1 }),
  sit: P_({ hip: [-.112, -.125], tor: .02, nk: .16, thL: 1.25, shL: -PI / 2 - .08, ftL: -PI / 2, thR: 1.23, shR: -PI / 2 - .06, ftR: -PI / 2,
    uaL: .3, faL: 1.4, hdL: 1.55, uaR: .27, faR: 1.36, hdR: 1.5, lid: .4 }),
  bedSit: P_({ hip: [0, -.27], tor: .34, nk: .72, thL: PI / 2 - .04, shL: .06, thR: PI / 2 - .1, shR: .02,
    uaL: .5, faL: 1.85, hdL: 2.1, uaR: .45, faR: 1.95, hdR: 2.2, lid: .45 }),
  desk: P_({ hip: [0, -.26], tor: .14, nk: .18, thL: PI / 2 - .08, shL: .1, thR: PI / 2 - .12, shR: .05,
    uaL: .55, faL: 1.42, hdL: 1.55, uaR: .5, faR: 1.38, hdR: 1.5 }),
  lie: P_({ hip: [0, -.27], tor: -PI / 2 + .06, nk: -PI / 2 + .1, thL: PI / 2, shL: PI / 2, ftL: PI, thR: PI / 2, shR: PI / 2, ftR: PI,
    uaL: -PI / 2, faL: -PI / 2, uaR: -PI / 2 + .3, faR: -PI / 2 + .3, lid: 1 }),
  holdPole: P_({ uaR: 2.75, faR: 3.05, hdR: 3.1, uaL: .1, faL: .5, nk: .1, tor: .03 }),
};
export function mixPose(a, b, k) {
  const o = {};
  for (const key in a) { const va = a[key], vb = b[key] ?? va; o[key] = Array.isArray(va) ? va.map((v, i) => lerp(v, vb[i], k)) : lerp(va, vb, k); }
  return o;
}
// keyed pose track: [[t, pose, ease?], ...]
export function track(t, ks, ease = x => x * x * (3 - 2 * x)) {
  if (t <= ks[0][0]) return ks[0][1];
  for (let i = 0; i < ks.length - 1; i++) { const [t0, p0] = ks[i], [t1, p1, e] = ks[i + 1]; if (t < t1) return mixPose(p0, p1, (e || ease)(clamp((t - t0) / (t1 - t0)))); }
  return ks[ks.length - 1][1];
}
// walk / run cycles (phase in radians)
export function gait(phase, run = 0) {
  const A = lerp(.36, .72, run), K = lerp(.75, 1.7, run), lean = lerp(.05, .26, run);
  const leg = q => { const th = A * Math.sin(q) + run * .15; const sh = th - K * Math.max(0, Math.cos(q + .5)) * .85 - run * .25 * Math.max(0, -Math.sin(q)); return [th, sh, PI / 2 + (th - sh) * .3]; };
  const [thR, shR, ftR] = leg(phase), [thL, shL, ftL] = leg(phase + PI);
  const bob = -Math.abs(Math.cos(phase)) * lerp(.012, .03, run);
  const arm = q => { const ua = -lerp(.32, .75, run) * Math.sin(q) + run * .1; return [ua, ua + lerp(.28, 1.6, run)]; };
  const [uaR, faR] = arm(phase), [uaL, faL] = arm(phase + PI);
  return P_({ hip: [0, -.505 + bob + run * .02], tor: lean, nk: lean * .6, thR, shR, ftR, thL, shL, ftL, uaR, faR, hdR: faR + .1, uaL, faL, hdL: faL + .1 });
}

// ---- wardrobe
export const LOOK = {
  day: { top: '#45503f', top2: '#5d6a52', shirt: '#d9d0bd', legs: '#2b2d36', feet: '#e8e4dc', sole: '#bdb6aa' },
  night: { top: '#e8decb', top2: '#f6efe0', shirt: '#e8decb', legs: '#3b3b42', feet: '#2c2c32', sole: '#2c2c32' },
  sleep: { top: '#6e7682', top2: '#8a93a0', shirt: '#6e7682', legs: '#4a4e58', feet: '#a8724f', sole: '#a8724f' },
};
export const SKIN = { skin: '#a8724f', skinL: '#c48c64', skinD: '#7a4f34', hair: '#1d1613', beard: '#261b16' };

const dn = (a, f) => [Math.sin(a) * f, Math.cos(a)];
const up = (a, f) => [Math.sin(a) * f, -Math.cos(a)];
const fwd = (a, f) => [Math.cos(a) * f, Math.sin(a)];
const add = (p, d, s) => [p[0] + d[0] * s, p[1] + d[1] * s];

export function joints(x, y, H, p, f = 1) {
  const hip = [x + p.hip[0] * H * f, y + p.hip[1] * H];
  const shT = add(hip, up(p.tor, f), .3 * H), sh = add(hip, up(p.tor, f), .265 * H);
  const neck = add(shT, up(p.nk, f), .04 * H), head = add(neck, up(p.nk, f), .068 * H);
  const leg = (th, s, ft) => { const k = add(hip, dn(th, f), .245 * H), a = add(k, dn(s, f), .24 * H), t = add(a, dn(ft, f), .08 * H); return { k, a, t }; };
  const arm = (ua, fa, hd, fu, ff) => { const e = add(sh, dn(ua, f), .165 * H * fu), w = add(e, dn(fa, f), .15 * H * ff), h = add(w, dn(hd, f), .07 * H); return { e, w, h }; };
  return { hip, shT, sh, neck, head, L: leg(p.thL, p.shL, p.ftL), R: leg(p.thR, p.shR, p.ftR), aL: arm(p.uaL, p.faL, p.hdL, p.fuL, p.ffL), aR: arm(p.uaR, p.faR, p.hdR, p.fuR, p.ffR) };
}

// a limb segment from a to b as one knife stroke
function seg(out, a, b, w, c, c2, seed, o = {}) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  out.push({ x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, ang: Math.atan2(b[1] - a[1], b[0] - a[0]), len: L + w * (o.over ?? .55), wid: w, c, c2: c2 || c, seed, type: o.type ?? KNIFE, taper: o.taper || 0, alpha: o.alpha ?? 1, hgt: o.hgt ?? 1, rev: o.rev ?? 0, bend: o.bend || 0 });
}

// the man. o: { look, f, seed, alpha, rev, detail (0..1: face detail), blink, light (+1 = lit from the facing side) }
export function man(out, x, y, H, p, o = {}) {
  const f = o.f ?? 1, s = o.seed ?? 1, A = o.alpha ?? 1, rev = o.rev ?? 0;
  const W = { ...LOOK[o.look || 'day'], ...(o.cols || {}) }, S = { ...SKIN, ...(o.skin || {}) };
  const J = joints(x, y, H, p, f);
  const far = .66, near = 1.06;
  const C = (h, k = 1) => shade(hex(h), k);
  const so = { alpha: A, rev };
  // far arm, far leg
  const joint = (p0, w, c, sd) => out.push({ x: p0[0], y: p0[1], ang: 0, len: w, wid: w, c, seed: s + sd, type: DAB, alpha: A, rev, hgt: .9 });
  const arm = (a, k, sd) => {
    seg(out, a.e, J.sh, H * .066, C(W.top, k), C(W.top2, k * .92), s + sd, { ...so, taper: .28, over: .45 });
    joint(a.e, H * .05, C(W.top, k * .95), sd + 3);
    seg(out, a.w, a.e, H * .054, C(W.top, k * .96), C(W.top2, k * .9), s + sd + 1, { ...so, taper: .3, over: .4 });
    out.push({ x: (a.w[0] + a.h[0]) / 2, y: (a.w[1] + a.h[1]) / 2, ang: Math.atan2(a.h[1] - a.w[1], a.h[0] - a.w[0]), len: H * .072, wid: H * .036, c: C(S.skin, k), c2: C(S.skinL, k), seed: s + sd + 2, type: DAB, alpha: A, rev });
  };
  const leg = (l, k, sd) => {
    seg(out, l.k, J.hip, H * .098, C(W.legs, k), C(W.legs, k * 1.14), s + sd, { ...so, taper: .3, over: .35 });
    joint(l.k, H * .068, C(W.legs, k * 1.02), sd + 3);
    seg(out, l.a, l.k, H * .07, C(W.legs, k * .95), C(W.legs, k * 1.1), s + sd + 1, { ...so, taper: .32, over: .35 });
    const d = [l.t[0] - l.a[0], l.t[1] - l.a[1]], n = Math.hypot(...d);
    out.push({ x: l.a[0] + d[0] * .42, y: l.a[1] + d[1] * .42 + H * .004, ang: Math.atan2(d[1], d[0]), len: n * 1.3, wid: H * .04, c: C(W.feet, k), c2: C(W.sole, k), seed: s + sd + 2, type: KNIFE, alpha: A, rev, taper: -.25 });
  };
  arm(J.aL, far, 10); leg(J.L, far, 20);
  // torso: tapered back plane + lit chest plane + rounded shoulder
  const u = up(p.tor, f), fw = fwd(p.tor, f);
  out.push({ x: J.hip[0] - fw[0] * H * .018 + u[0] * H * .01, y: J.hip[1] - fw[1] * H * .018 + u[1] * H * .01, ang: Math.atan2(fw[1], fw[0]), len: H * .15, wid: H * .1, c: C(W.legs, .92), seed: s + 32, type: DAB, alpha: A, rev });
  seg(out, add(J.hip, fw, -.008 * H), add(J.shT, fw, -.01 * H), H * .17, C(W.top, .8), C(W.top, .94), s + 30, { ...so, taper: .22, over: .2, bend: .06 * f });
  seg(out, add(add(J.hip, u, .03 * H), fw, .03 * H), add(add(J.shT, u, -.035 * H), fw, .038 * H), H * .1, C(W.top2, 1.02), C(W.top, 1.1), s + 31, { ...so, taper: .15, over: .15 });
  out.push({ x: J.shT[0] - u[0] * H * .03, y: J.shT[1] - u[1] * H * .03, ang: Math.atan2(fw[1], fw[0]), len: H * .15, wid: H * .085, c: C(W.top, .95), c2: C(W.top2, 1), seed: s + 34, type: DAB, alpha: A, rev });
  if (o.look !== 'night' && o.look !== 'sleep') seg(out, add(J.shT, fw, .035 * H), add(add(J.shT, u, -.08 * H), fw, .06 * H), H * .026, C(W.shirt, 1), C(W.shirt, .9), s + 33, so);
  leg(J.R, near, 40);
  // neck + head
  const nu = up(p.nk, f), nf = fwd(p.nk, f), hd = J.head;
  seg(out, J.shT, add(hd, nu, -.03 * H), H * .05, C(S.skin, .85), C(S.skinD, 1), s + 50, { ...so, over: .3 });
  out.push({ x: hd[0], y: hd[1], ang: Math.atan2(nu[1], nu[0]), len: H * .132, wid: H * .118, c: C(S.skin), c2: C(S.skinL), seed: s + 51, type: DAB, alpha: A, rev, hgt: 1.1 });
  // jaw and nose
  out.push({ x: hd[0] + nf[0] * H * .03 - nu[0] * H * .036, y: hd[1] + nf[1] * H * .03 - nu[1] * H * .036, ang: Math.atan2(nf[1], nf[0]), len: H * .066, wid: H * .045, c: C(S.skin, .97), seed: s + 52, type: DAB, alpha: A, rev });
  const nose = add(add(hd, nf, .061 * H), nu, -.002 * H);
  out.push({ x: nose[0], y: nose[1], ang: Math.atan2(-nu[1], -nu[0]), len: H * .028, wid: H * .02, c: C(S.skinL, 1), seed: s + 53, type: DAB, alpha: A, rev });
  // hair: a rounded cap over crown and back, then a short fringe edge
  const hc = add(add(hd, nu, .03 * H), nf, -.016 * H);
  out.push({ x: hc[0], y: hc[1], ang: Math.atan2(nf[1], nf[0]) + .35 * f, len: H * .125, wid: H * .078, c: C(S.hair), c2: C(S.hair, 1.5), seed: s + 56, type: DAB, alpha: A, rev, hgt: 1.15 });
  seg(out, add(add(hd, nu, .052 * H), nf, -.03 * H), add(add(hd, nu, .045 * H), nf, .04 * H), H * .03, C(S.hair, 1.3), C(S.hair), s + 57, { ...so, bend: -.3 * f, over: .2 });
  // beard: a short trimmed line along the jaw, fuller at the chin
  if (o.beard !== false) {
    const jb = add(add(hd, nf, -.006 * H), nu, -.012 * H), ch = add(add(hd, nf, .048 * H), nu, -.06 * H);
    seg(out, jb, ch, H * .024, C(S.beard), C(S.hair), s + 54, { ...so, over: .25 });
    out.push({ x: ch[0], y: ch[1], ang: Math.atan2(nf[1], nf[0]), len: H * .032, wid: H * .026, c: C(S.beard), seed: s + 55, type: DAB, alpha: A, rev });
    seg(out, add(add(hd, nf, .04 * H), nu, -.024 * H), add(add(hd, nf, .06 * H), nu, -.028 * H), H * .009, C(S.beard), null, s + 61, { ...so, over: .15 });
  }
  // ear
  const ear = add(add(hd, nf, -.014 * H), nu, .002 * H);
  out.push({ x: ear[0], y: ear[1], ang: Math.atan2(nu[1], nu[0]), len: H * .03, wid: H * .02, c: C(S.skinD), seed: s + 58, type: DAB, alpha: A, rev });
  // eye + brow (closed eye = a short dark line)
  const lid = Math.max(p.lid || 0, o.blink || 0), eye = add(add(hd, nf, .042 * H), nu, .012 * H);
  if ((o.detail ?? 1) > .3) {
    if (lid < .75) out.push({ x: eye[0], y: eye[1], ang: 0, len: H * .012, wid: H * .01 * (1 - lid * .6), c: C('#141010'), seed: s + 59, type: DAB, alpha: A, rev });
    else seg(out, add(eye, nf, -.008 * H), add(eye, nf, .008 * H), H * .004, C('#2a1a14'), null, s + 59, { ...so, type: LINE, over: .1 });
    seg(out, add(add(eye, nu, .016 * H), nf, -.01 * H), add(add(eye, nu, .018 * H), nf, .012 * H), H * .007, C(S.hair), null, s + 60, { ...so, type: LINE, over: .1 });
  }
  // near arm in front of everything
  arm(J.aR, near, 70);
  return J;
}

// other people: same rig, simpler colours. cols = {top, top2, legs, feet}; hair = 'short' | 'long' | 'cap' | 'scarf'
export function person(out, x, y, H, p, o = {}) {
  const cols = o.cols || { top: '#3a3a44', top2: '#4c4c58', shirt: '#9a9aa2', legs: '#26262e', feet: '#1c1c20', sole: '#1c1c20' };
  const J = man(out, x, y, H, p, { ...o, cols, skin: o.skin, detail: o.detail ?? .5 });
  const f = o.f ?? 1, nu = up(p.nk, f), nf = fwd(p.nk, f), hd = J.head, s = (o.seed ?? 1) + 200;
  if (o.hair === 'long') seg(out, add(add(hd, nu, .045 * H), nf, -.03 * H), add(add(hd, nu, -.09 * H), nf, -.06 * H), H * .07, hex(o.hairCol || '#2a1c16'), null, s, { alpha: o.alpha ?? 1, taper: -.3 });
  if (o.hair === 'scarf') { out.push({ x: hd[0] - nf[0] * H * .01, y: hd[1] - nf[1] * H * .01 - H * .005, ang: Math.atan2(nu[1], nu[0]), len: H * .16, wid: H * .13, c: hex(o.scarf || '#5a4a5a'), c2: shade(hex(o.scarf || '#5a4a5a'), 1.15), seed: s + 1, type: DAB, alpha: o.alpha ?? 1 }); out.push({ x: hd[0] + nf[0] * H * .035, y: hd[1] + nf[1] * H * .035 + H * .005, ang: 0, len: H * .055, wid: H * .07, c: hex(o.skin?.skin || SKIN.skin), seed: s + 2, type: DAB, alpha: o.alpha ?? 1 }); }
  if (o.hair === 'cap') seg(out, add(add(hd, nu, .05 * H), nf, -.05 * H), add(add(hd, nu, .045 * H), nf, .08 * H), H * .045, hex(o.capCol || '#30343c'), null, s + 3, { alpha: o.alpha ?? 1 });
  return J;
}
