// The film, shot by shot. One timeline: every shot's time range, camera, lens, light and choreography,
// plus the sound events (EV) the mixer reads. 120 BPM grid: one beat = .5 s, one 16th = .125 s = 3 frames.
// Time-lapse shots update the world in steps (8 Hz = 16ths, 4 Hz = 8ths); real-time (×1) shots are smooth.
import * as THREE from 'three';
import { clamp, lerp, seg, ss, eio, eo, ei, hash, mulberry, vnoise } from '/core/lib.js';
import { P, seq, rakah, gait, bounce, lib } from './acting.js';
import { HOME, LOT, MOSQUE, KITE_SNAG, SNAG_ROOF, STREET, AVE, PLAZA } from './town.js';
import { ROOF, scatterBeads } from './props.js';
import { ACT } from './people.js';
import { skyState } from './sky.js';

export const BPM = 120, BEAT = 60 / BPM;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const D2R = Math.PI / 180, Hh = HOME.h, Q = ROOF.qiblaYaw, FY = Hh + .006;
const MX = -.2, MZ = 1.15, BX = -.25, BZ = 2.1;
const st = (t, hz) => hz ? Math.floor(t * hz + 1e-6) / hz : t;
const E_PRAY = { open: .2, lookY: .7, smile: .12, brow: .1 };
const E_PEACE = { open: 0, closedArc: 1, smile: .22 };

// ——— camera helpers ———
function orbit(c, dist, yawDeg, pitchDeg, fov = 30, o = {}) {
  const y = yawDeg * D2R, p = pitchDeg * D2R;
  return { pos: V(c.x + dist * Math.sin(y) * Math.cos(p), c.y + dist * Math.sin(p), c.z + dist * Math.cos(y) * Math.cos(p)), look: c.clone(), fov, ...o };
}
const camAt = (pos, look, fov = 30, o = {}) => ({ pos, look, fov, ...o });
function mixCam(a, b, u) { return { ...a, pos: a.pos.clone().lerp(b.pos, u), look: a.look.clone().lerp(b.look, u), fov: lerp(a.fov, b.fov, u) }; }
function shake(c, t, amp = .01, seed = 1) {
  const n = k => (vnoise(t * 2.3 + seed * 13 + k * 7) - .5) * 2 + (vnoise(t * 7.1 + seed * 5 + k * 3) - .5) * .5;
  c.pos = c.pos.clone().add(V(n(1), n(2), n(3)).multiplyScalar(amp)); c.look = c.look.clone().add(V(n(4), n(5), n(6)).multiplyScalar(amp * .6)); return c;
}
const topDown = (c, h, fov = 30, up = V(1, 0, 0)) => ({ pos: V(c.x + .001, c.y + h, c.z), look: c.clone(), fov, up });

// ——— actor helpers ———
function show(w, C, pose, face) { C.root.visible = true; w.pose(C, pose); if (face) C.setFace(face); return C; }
const momMat = (w, keys, t, over = {}) => show(w, w.mom, seq(w.mom.D, keys, t, { x: MX, y: FY, z: MZ, yaw: Q, ...over }));
const boyMat = (w, keys, t, over = {}) => show(w, w.boy, seq(w.boy.D, keys, t, { x: BX, y: FY, z: BZ, yaw: Q, ...over }));
const mats = (w, m = 1, b = 1) => { w.matM.g.visible = m > 0; w.matB.g.visible = b > 0; w.matM.set(m); w.matB.set(b); };
const headOf = C => C.head.localToWorld(V(0, 0, 0));
const handPt = (w, C, s, off = [0, -.05, .01]) => w.jointWorld(C, 'hand' + s, off);

// the boy asleep in his bed (head west on the pillow); cover: 0 chest … 1 over the head
function boyInBed(w, cover = 0, o = {}) {
  const B = ROOF.bed;
  show(w, w.boy, P(w.boy.D, 'lie', { x: 1.42, y: Hh + .5, z: (B.z0 + B.z1) / 2, yaw: Q, lift: .07, headY: o.headY ?? .3, headP: o.headP ?? -.15, ...o.pose }));
  const bl = w.roof.blanket; bl.visible = true;
  bl.position.set(lerp(1.62, 1.45, cover), Hh + .5, (B.z0 + B.z1) / 2); bl.scale.set(lerp(.78, .98, cover), lerp(.2, .26, cover) + (o.lump || 0), .44);
}
// the mother asleep on her floor mattress, head north
function momInBed(w, o = {}) {
  const M = ROOF.mattress;
  show(w, w.mom, P(w.mom.D, 'lie', { x: (M.x0 + M.x1) / 2, y: Hh + .12, z: -.75, yaw: 0, lift: .09, headY: o.headY ?? 0, headP: -.1, ...o.pose }));
}
// the tasbih looped around a hand's wrist
function tasbihWrist(w, T, C, s, o = {}) {
  const hd = C.arms[s].hd; hd.updateMatrixWorld(true);
  const r = C.D.rF * 1.35 * ACT * .95, n = o.n ?? 33;
  return T.loop(u => hd.localToWorld(V(Math.cos(u * Math.PI * 2) * r / ACT, .012 + Math.sin(u * Math.PI * 4) * .004, Math.sin(u * Math.PI * 2) * r / ACT)), { n });
}
// the tasbih hanging from the fingers (dhikr); shift moves the beads round the loop (counting)
function tasbihHang(w, T, C, s, shift = 0, o = {}) {
  const a = handPt(w, C, s, [0, -.06, .02]); const n = o.n ?? 33;
  const yaw = C.root.rotation.y, ax = V(Math.cos(yaw), 0, -Math.sin(yaw));
  return T.loop(u => { const v = (u + shift / (n + 3)) % 1, th = v * Math.PI * 2; return a.clone().add(ax.clone().multiplyScalar(Math.sin(th) * .045)).add(V(0, -(1 - Math.cos(th)) * .07, 0)).add(V(0, 0, 0)); }, { n });
}
// fixed start ring for the scatter (the snap): around her wrist where she lies
const SNAP = V(.5, Hh + .07, .58);
const BEAD0 = [...Array(33)].map((_, i) => { const a = i / 36 * Math.PI * 2; return SNAP.clone().add(V(Math.cos(a) * .04, Math.sin(a * 2) * .01 + .01, Math.sin(a) * .04)); });
const SCAT = { spread: 1.5, bias: -.15, seed: 3 };

// ——— the town's walkers: from alley crossings to the mosque, along the alleys ———
const WALK = (() => {
  const R = mulberry(909), L = [];
  for (let i = 0; i < 230; i++) {
    let gx = Math.floor(R() * 22) - 11, gz = Math.floor(R() * 22) - 11;
    const x0 = (gx + .5) * 13, z0 = (gz + .5) * 13;
    if (Math.hypot(x0, z0) > 140) { i--; continue; }
    L.push({ x0, z0, zx: PLAZA.z0 + 2 + R() * (PLAZA.z1 - PLAZA.z0 - 4), d: R(), sp: .8 + R() * .5, s: .9 + R() * .2 });
  }
  return L;
})();
// flow 0..1: where each walker is on its way (beyond 1: inside the mosque); mill: wander amplitude
function walkers(f, o = {}) {
  const out = [], ax = (AVE.x0 + AVE.x1) / 2, door = V(-47, 0, 27.2);
  for (let i = 0; i < WALK.length; i++) {
    const w = WALK[i], k = clamp((f - w.d * .45) * 1.9 * w.sp);
    if (o.only && i >= o.only) break;
    if (k >= 1) { if (!o.keep) continue; }
    // path: x along the alley to the avenue, z along the avenue to the plaza row, then x to the door
    const L1 = Math.abs(ax - w.x0), L2 = Math.abs(w.zx - w.z0), L3 = Math.abs(door.x - ax), Lt = L1 + L2 + L3; let d = k * Lt, x, z, yaw;
    if (d < L1) { x = w.x0 + Math.sign(ax - w.x0) * d; z = w.z0; yaw = Math.sign(ax - w.x0) * Math.PI / 2; }
    else if (d < L1 + L2) { x = ax + (hash(i) - .5) * 3; z = w.z0 + Math.sign(w.zx - w.z0) * (d - L1); yaw = w.zx > w.z0 ? 0 : Math.PI; }
    else { x = ax + Math.sign(door.x - ax) * (d - L1 - L2); z = lerp(w.zx, door.z, clamp((d - L1 - L2) / L3)); yaw = -Math.PI / 2; }
    const m = o.mill || 0; x += Math.sin(i * 3.1 + (o.t || 0) * .7) * m; z += Math.cos(i * 1.7 + (o.t || 0) * .5) * m;
    out.push({ x, z, yaw, s: w.s, bob: Math.abs(Math.sin((o.t || 0) * 9 + i)) * .04 });
  }
  return out;
}

// ——— shots ———
const SH = [], EVL = [];
function shot(id, t0, t1, sec, run, ev = []) { SH.push({ id, t0, t1, sec, run }); for (const e of ev) EVL.push({ t: +(t0 + e[0]).toFixed(4), type: e[1], shot: id, ...(e[2] || {}) }); }
const black = () => ({ cam: camAt(V(0, 500, 0), V(0, 0, 0), 30), clock: 20.6, grade: { fade: 0 } });

// common night setting
const NIGHT = 20.7;

// ===================== HOOK (0–8): the night, in fragments =====================
shot('H0', 0, .4, 'hook', black, [[.02, 'heart', { v: .8 }]]);
function beadsInsert(w, t, camVar = 0) {
  const P2 = scatterBeads(BEAD0, t, SCAT); w.tasbih2.setBeads(P2, {});
  mats(w, 1, 1);
  const c = camVar === 0 ? camAt(V(SNAP.x + .55, Hh + .13, SNAP.z + .5), V(SNAP.x + .05, Hh + .02, SNAP.z + .12), 30, { near: .02 })
    : camVar === 1 ? camAt(V(SNAP.x - .25, Hh + .09, SNAP.z + 1.05), V(SNAP.x + .05, Hh + .01, SNAP.z + .35), 26, { near: .02 })
      : camAt(V(SNAP.x + .42, Hh + .1, SNAP.z + .62), V(SNAP.x + .3, Hh + .006, SNAP.z + .5), 22, { near: .01 });
  return c;
}
shot('H1', .4, 1.2, 'hook', (w, lt) => {
  const c = beadsInsert(w, lt + .18, 0); c.pos.x += lt * .04;
  return { cam: c, clock: NIGHT, ao: .6, band: { follow: V(SNAP.x + .08, Hh + .01, SNAP.z + .15), w: .035, aperK: 16, mix: .45 }, grade: { expo: 1.25 } };
}, [[0, 'beads', { v: 1 }], [.45, 'heart', { v: .9 }]]);
shot('H2', 1.2, 2.4, 'hook', (w, lt) => {
  mats(w, 1, 1); momMat(w, [[0, 'sujud', .1]], 1, {}); w.mom.setFace(E_PEACE);
  return { cam: topDown(V(0, 0, 0), lerp(175, 150, lt / 1.2), 22), clock: NIGHT, band: { follow: V(.2, Hh, 1.2), w: .05, aperK: 45 }, grade: { expo: 1.15 } };
}, [[.3, 'heart', { v: .9 }], [0, 'wind', { d: 1.2 }]]);
// the boy running home at night (stepped 12 Hz): along the street westward toward the house
function boyRun(w, t, o = {}) {
  const ph = t * 10.5, x = (o.x0 ?? 30) - t * (o.v ?? 5.2), z = o.z ?? 20.2;
  const g = gait(ph, 1); const p = { ...P(w.boy.D, 'stand'), ...g, x, y: 0, z, yaw: -Math.PI / 2 + (o.yaw || 0) };
  p.y = bounce(ph, 1) * ACT;
  if (o.kite) { p.flexR = .5 + Math.sin(ph) * .5; p.elbR = 1.6; p.gripR = 1; }
  show(w, w.boy, p, o.face || { open: 1.25, brow: 1, mouthOpen: .55, smile: -.55, pupil: .75, sweat: .5 });
  if (o.kite) { const h = handPt(w, w.boy, 'R', [0, -.06, .03]); w.kite.set(h, [.3, ph * .2, 1.2], t, { crumple: .75, scale: .5 }); }
  return { x, z, ph };
}
shot('H3', 2.4, 2.8, 'hook', (w, lt) => {
  const s = st(lt, 12), r = boyRun(w, 1.3 + s, { kite: 1 });
  const f = V(r.x, .1, r.z);
  return { cam: camAt(V(r.x - .35, .16, r.z + 1.25), V(r.x - .2, .12, r.z), 30, { near: .03 }), clock: NIGHT, ao: .5, lampsOn: 1, band: { follow: f, w: .06, aperK: 10 } };
}, [[.02, 'step', { v: 1 }], [.12, 'step', { v: .9 }], [.22, 'step', { v: 1 }], [.32, 'step', { v: .9 }], [0, 'pant', { d: .9 }]]);
shot('H4', 2.8, 3.3, 'hook', (w, lt) => {
  const s = st(lt, 12), r = boyRun(w, 1.7 + s, { kite: 1 });
  const h = headOf(w.boy);
  w.flick.position.set(h.x - .6 + Math.sin(lt * 9) * .5, h.y + .7, h.z + .4); w.flick.intensity = 3 + 3 * Math.max(0, Math.sin(lt * 20));
  return { cam: shake(camAt(h.clone().add(V(-.95, .02, .12)), h.clone().add(V(0, -.02, 0)), 24, { near: .03 }), lt, .012, 4), clock: NIGHT, ao: .6, lampsOn: 1, band: { follow: h, w: .1, aperK: 6 } };
}, [[0, 'pant', { d: .5, v: 1 }]]);
shot('H5', 3.3, 3.6, 'hook', (w, lt) => {
  const s = st(lt, 12), r = boyRun(w, 2.2 + s, { kite: 1 });
  const h = handPt(w, w.boy, 'R', [0, -.06, .03]);
  return { cam: camAt(h.clone().add(V(-.15, .12, .5)), h, 28, { near: .02 }), clock: NIGHT, ao: .5, lampsOn: 1, band: { follow: h, w: .08, aperK: 8 } };
}, [[0, 'flutter', { d: .3 }]]);
// the stair-hut door bangs open; o: { t (s since the bang) }
function doorBang(w, t) {
  const a = t < 0 ? 0 : -1.85 * eo(clamp(t / .18)) + Math.sin(clamp((t - .18) / .5) * Math.PI * 3) * .12 * (1 - clamp((t - .18) / .5));
  w.roof.doorPivot.rotation.y = a;
  if (t > 0) w.roof.well.material.color.set('#c88a4a');
}
shot('H6', 3.6, 4.0, 'hook', (w, lt) => {
  doorBang(w, lt - .03); mats(w, 1, 1);
  if (lt > .14) { const p = { ...P(w.boy.D, 'stand'), ...gait(2.6, .6), x: -3.72, y: 0 + Hh, z: -2.55 + (lt - .14) * 1.2, yaw: 0, flexR: .9, elbR: 1.3, gripR: 1 }; show(w, w.boy, p, { open: 1.25, brow: 1, mouthOpen: .5, smile: -.5 }); }
  return { cam: camAt(V(-3.25, Hh + .22, -.6), V(-3.72, Hh + 1.05, -2.4), 34, { near: .03 }), clock: NIGHT, ao: .5, band: { follow: V(-3.7, Hh + 1, -2.4), w: .12, aperK: 12 } };
}, [[.03, 'door', { v: 1 }]]);
// the roof at night: she lies prostrate, he stands at the stairs (H7 / I8)
function roofNight(w, lt, o = {}) {
  mats(w, 1, 1); doorBang(w, 3); w.roof.bulbPivot.rotation.z = Math.sin(lt * 2.1) * .05;
  momMat(w, [[0, 'sujud', .1]], 1); w.mom.setFace(E_PEACE);
  tasbihWrist(w, w.tasbih, w.mom, 'R');
  const b = { ...P(w.boy.D, 'stand'), x: -3.62, y: FY, z: -1.85 + (o.step || 0), yaw: .55, flexR: .35, elbR: 1.1, gripR: 1, headP: .25, headY: -.2 };
  show(w, w.boy, b, o.face || { open: 1.15, brow: .7, mouthOpen: .2, smile: -.2 });
  const h = handPt(w, w.boy, 'R', [0, -.06, .03]); w.kite.set(h, [.2, .3, 1.6], 3, { crumple: .7, scale: .5 });
}
shot('H7', 4.0, 6.0, 'hook', (w, lt) => {
  roofNight(w, lt);
  const c = orbit(V(-.9, Hh + .4, .2), lerp(30, 23, eio(lt / 2)), 218, 42, 24);
  return { cam: c, clock: NIGHT, band: { follow: V(-1.1, Hh + .3, .4), w: .07, aperK: 40 } };
}, [[0, 'bulbHum', { d: 2 }], [.6, 'heart', { v: .6 }], [1.6, 'heart', { v: .55 }]]);
shot('H8', 6.0, 6.4, 'hook', (w, lt) => {
  mats(w, 1, 1); w.matB.set(1, .4 + .4 * Math.sin(lt * 14));
  const c0 = V(BX + .55, Hh + .02, BZ + .2);
  return { cam: camAt(c0.clone().add(V(.35, .12, .4)), c0, 30, { near: .02 }), clock: NIGHT, ao: .5, band: { follow: c0, w: .05, aperK: 14 } };
}, [[0, 'cloth', { v: .5 }]]);
shot('H9', 6.4, 6.9, 'hook', (w, lt) => {
  roofNight(w, 0, { face: { open: lerp(1.05, 1.32, eo(lt / .35)), brow: lerp(.6, 1.1, lt / .4), mouthOpen: .25, smile: -.3, pupil: lerp(1, .6, lt / .4), tear: .25 * lt } });
  const h = headOf(w.boy), f = V(Math.sin(w.boy.root.rotation.y + w.boy.head.rotation.y), 0, Math.cos(w.boy.root.rotation.y + w.boy.head.rotation.y));
  return { cam: camAt(h.clone().add(f.clone().multiplyScalar(.34)).add(V(0, .01, 0)), h.clone().add(V(0, .006, 0)), 17, { near: .01 }), clock: NIGHT, ao: .6, band: { follow: h, w: .06, aperK: 2.4 } };
}, []);
shot('H10', 6.9, 7.3, 'hook', (w, lt) => {
  mats(w, 1, 1);
  const base = V(SNAP.x + .2, Hh + .011, SNAP.z + .3), Pts = [];
  for (let i = 0; i < 6; i++) Pts.push(base.clone().add(V(i * .011, 0, Math.sin(i * .6) * .006)));
  const slide = eo(clamp(lt / .35)); Pts.push(base.clone().add(V(6 * .011 + slide * .05, 0, slide * .01)));
  w.tasbih2.setBeads(Pts, { string: [base.clone().add(V(-.02, -.004, 0)), ...Pts.slice(0, 6).map(p => p.clone().add(V(0, -.004, 0))), base.clone().add(V(.075, -.002, .004))] });
  return { cam: camAt(base.clone().add(V(.1, .06, .13)), base.clone().add(V(.04, 0, 0)), 24, { near: .005 }), clock: NIGHT, ao: .6, band: { follow: base.clone().add(V(.05, 0, 0)), w: .04, aperK: 6 } };
}, [[.1, 'bead', { v: .7 }]]);
shot('H11', 7.3, 8.0, 'hook', black, [[0, 'boom', { v: 1 }]]);

// ===================== FAJR (8–24) =====================
shot('F1', 8.0, 10.0, 'fajr', (w, lt) => {
  const s = st(lt, 8), clock = 5.38 + s * .16;
  w.crowd.set(walkers(.15 + s * .3, { t: s * 30 }));
  const c = orbit(V(-40, 12, 20), lerp(150, 140, lt / 2), 150 - lt * 2, 47, 27);
  return { cam: c, clock, band: { follow: V(MOSQUE.min.x, 20, MOSQUE.min.z), w: .055, aperK: 45 }, lampsOn: 1 };
}, [[.0, 'tl', { d: 2 }], [.5, 'call', { prayer: 'fajr', d: 5.5 }]]);
// alarm clock rings; her hand stops it
shot('F2', 10.0, 10.5, 'fajr', (w, lt) => {
  const ring = lt < .3 ? lt + .001 : 0; w.clock.set(5.42, ring);
  momInBed(w, { pose: { handR: lt > .18 ? toLocalW(w, w.mom, V(ROOF.clock.x - .05, Hh + .3 + .2 * ACT - lerp(.0, .02, seg(lt, .25, .3)), ROOF.clock.z + .02).add(V(0, lerp(.25, 0, eo(seg(lt, .18, .3))), 0))) : null, poleR: [-1, 0, 1] } });
  const c0 = V(ROOF.clock.x - .05, Hh + .38, ROOF.clock.z + .02);
  return { cam: camAt(c0.clone().add(V(.28, .03, .3)), c0, 30, { near: .02 }), clock: 5.42, az: 100, ao: .6, band: { follow: c0, w: .06, aperK: 10 } };
}, [[0, 'alarm', { d: .3 }], [.3, 'clack', { v: .8 }]]);
function toLocalW(w, C, p) { return { world: p.clone() }; }
shot('F3', 10.5, 11.0, 'fajr', (w, lt) => {
  momInBed(w); w.mom.setFace({ open: lerp(0, .85, eo(seg(lt, .05, .35))), closedArc: -1, smile: .18, lookY: -.2 });
  const h = headOf(w.mom);
  return { cam: camAt(h.clone().add(V(.04, .52, .1)), h, 26, { near: .02, up: V(0, 0, -1) }), clock: 5.43, az: 95, ao: .6, band: { follow: h, w: .1, aperK: 3 } };
}, [[.1, 'breath', { who: 'mom', v: .6 }]]);
// wudu inserts. who: mom|boy; part: tap|hands|arm|feet; slow: 1 = epilogue pacing
function wudu(w, C, part, t, o = {}) {
  const T = ROOF.tap, spout = V(T.x + .12, T.y - .06, T.z);
  const base = { ...P(C.D, 'crouch'), lean: .42, headP: .35, x: C.kind === 'boy' ? -1.56 : -1.5, y: FY, z: T.z + .02, yaw: -Math.PI / 2 };
  let cam, foc, water = 1, splash = null, len = .5;
  if (part === 'tap') {
    const a = -eo(clamp(t / (o.tw || .2))) * (o.wrench ? 2.6 : 1.3); w.roof.tapHandle.rotation.y = a;
    const hp = V(T.x + .1, T.y + .05, T.z);
    show(w, C, { ...base, handR: toLocalW(w, C, hp), poleR: [-1, 0, -.5], gripR: .7 }, o.face);
    water = clamp((t - .12) * 4); foc = hp; cam = camAt(hp.clone().add(V(.15, .1, .8)), hp.clone().add(V(0, -.04, 0)), 26, { near: .02 });
  } else if (part === 'hands') {
    w.roof.tapHandle.rotation.y = -1.3;
    const hp = spout.clone().add(V(.02, -.2, 0));
    show(w, C, { ...base, handL: toLocalW(w, C, hp.clone().add(V(.02, -.01, .03))), handR: toLocalW(w, C, hp.clone().add(V(.02, -.01, -.03))), poleL: [1, -.5, -.3], poleR: [-1, -.5, -.3], handRotL: [-1.4, 0, .3], handRotR: [-1.4, 0, -.3] }, o.face);
    splash = hp.clone().add(V(0, .02, 0)); len = .17; foc = hp; cam = camAt(hp.clone().add(V(.15, .12, .82)), hp.clone().add(V(0, .02, 0)), 26, { near: .02 });
  } else if (part === 'arm') {
    w.roof.tapHandle.rotation.y = -1.3;
    const hp = spout.clone().add(V(.06, -.2, 0));
    show(w, C, { ...base, handL: toLocalW(w, C, hp.clone().add(V(-.06, 0, .12))), poleL: [1, -.6, .1], handR: toLocalW(w, C, hp.clone().add(V(.1, .04, -.06))), poleR: [-1, -.3, -.3] }, o.face);
    splash = hp.clone().add(V(0, .03, 0)); len = .16; foc = hp; cam = camAt(hp.clone().add(V(.2, .14, .85)), hp, 26, { near: .02 });
  } else if (part === 'feet') {
    w.roof.tapHandle.rotation.y = -1.3; water = 0;
    show(w, C, { ...P(C.D, 'stand'), x: -1.5, y: FY, z: T.z + .3, yaw: -Math.PI / 2, ankL: -.2 }, o.face);
    const f = w.jointWorld(C, 'footL', [0, -.03, .06]); foc = f; w.wet.visible = true; w.wet.position.set(f.x, Hh + .007, f.z); w.wet.scale.setScalar(.22);
    splash = f.clone().add(V(0, .0, 0)); len = 0; cam = camAt(f.clone().add(V(.3, .16, .9)), f.clone().add(V(0, .05, 0)), 26, { near: .02 });
  }
  if (C.kind === 'mother' && part !== 'tap') { C.skirt.visible = false; C.torso.children[0].visible = false; C.drape.visible = false; C.head.visible = false; }
  w.water.set(spout, len, t + (o.seed || 0), splash, water, o.spread ?? .12);
  return { cam, foc };
}
const wuduShot = (who, part, o = {}) => (w, lt) => {
  const C = who === 'mom' ? w.mom : w.boy;
  const r = wudu(w, C, part, st(lt, o.hz || 0), o);
  if (o.shake) shake(r.cam, lt, o.shake, 3);
  return { cam: r.cam, clock: o.clock ?? 5.45, az: o.az ?? 110, ao: .55, band: { follow: r.foc, w: .07, aperK: 7 }, grade: o.grade };
};
shot('F4', 11.0, 11.25, 'fajr', wuduShot('mom', 'tap'), [[0, 'squeak', { v: .6 }], [.12, 'water', { d: 1.25 }]]);
shot('F5', 11.25, 11.75, 'fajr', wuduShot('mom', 'hands'), [[0, 'splash', { v: .6 }]]);
shot('F6', 11.75, 12.0, 'fajr', wuduShot('mom', 'arm'), [[0, 'splash', { v: .45 }]]);
shot('F7', 12.0, 12.25, 'fajr', wuduShot('mom', 'feet'), [[0, 'drip', { v: .6 }]]);
// she tries to wake him; he pulls the blanket over his head, twice
shot('F8', 12.25, 14.0, 'fajr', (w, lt) => {
  const B = ROOF.bed; w.roof.net.visible = false;
  const pull1 = eio(seg(lt, .55, .8)), pull2 = eio(seg(lt, 1.15, 1.35));
  boyInBed(w, .55 * pull1 + .45 * pull2, { headY: lerp(.3, -.6, pull1), lump: .03 * pull2 });
  w.boy.setFace({ squeeze: lt > .45 ? 1 : 0, open: .0, closedArc: -1, smile: lt > .45 ? -.6 : -.1, brow: lt > .45 ? -.4 : 0 });
  const shakeA = (lt < .5 ? Math.sin(lt * 26) : lt > .85 && lt < 1.1 ? Math.sin(lt * 30) : 0) * .025;
  const shoulder = V(1.0 + shakeA, Hh + .62, (B.z0 + B.z1) / 2 + .1);
  const back = eio(seg(lt, 1.35, 1.7));
  show(w, w.mom, { ...P(w.mom.D, 'kneel'), x: 1.15, y: FY, z: -2.95, yaw: Math.PI + .15, lean: lerp(.5, .15, back), handR: back < .5 ? toLocalW(w, w.mom, shoulder) : null, poleR: [-1, .2, -.2], flexR: .2, elbR: .5, headP: .35, headY: back > .5 ? Math.sin(lt * 9) * .18 : 0 },
    { smile: lerp(.25, .55, back), brow: .15, open: .8, lookY: .5, cheekUp: back * .5 });
  const look = V(1.1, Hh + .62, -3.55);
  return { cam: camAt(V(3.35, Hh + .95, -3.15), V(1.0, Hh + .6, -3.55), 32), clock: 5.48, az: 95, ao: .6, band: { follow: V(1.0, Hh + .62, -3.5), w: .14, aperK: 5 } };
}, [[.1, 'cloth', { v: .4 }], [.55, 'grumble', { v: .8 }], [.6, 'rustle', { v: .8 }], [1.15, 'rustle', { v: .9 }], [1.18, 'grumble', { v: .9 }], [1.45, 'laugh', { who: 'mom', v: .5 }]]);
shot('F9', 14.0, 14.5, 'fajr', (w, lt) => {
  w.roof.net.visible = false; boyInBed(w, 0, { headY: .1, headP: -.2 }); w.roof.blanket.position.x = 1.9; w.roof.blanket.scale.x = .72;
  w.boy.setFace({ squeeze: 1, smile: -.7, brow: -.6, knit: 1 });
  const h = headOf(w.boy);
  return { cam: camAt(h.clone().add(V(.05, .52, .03)), h.clone().add(V(-.03, -.01, 0)), 28, { near: .02, up: V(-1, 0, 0) }), clock: 5.48, az: 70, ao: .6, band: { follow: h, w: .08, aperK: 2.5 } };
}, [[.05, 'grumble', { v: .6 }]]);
shot('F10', 14.5, 15.5, 'fajr', (w, lt) => {
  const um = eo(seg(lt, .02, .45)), ub = eo(seg(lt, .5, .95));
  mats(w, um, ub);
  show(w, w.mom, { ...P(w.mom.D, 'crouch'), x: lerp(-.65, -.65, 0), y: FY, z: lerp(1.15, 2.05, seg(lt, .4, .55)), yaw: Q, handL: [.12, .12, lerp(.35, .55, lt < .5 ? um : ub)], handR: [-.12, .12, lerp(.35, .55, lt < .5 ? um : ub)], poleL: [1, 1, -.3], poleR: [-1, 1, -.3] }, { open: .5, lookY: .8, smile: .2 });
  return { cam: topDown(V(.05, Hh, 1.6), 3.6, 32, V(1, 0, 0)), clock: 5.5, az: 100, ao: .5, band: { follow: V(.1, Hh, 1.6), w: .2, aperK: 4 } };
}, [[.02, 'mat', { v: .8 }], [.5, 'mat', { v: .6 }]]);
const R_FAJR = rakah(.05, .82);
shot('F11', 15.5, 18.5, 'fajr', (w, lt) => {
  mats(w, 1, 1); momMat(w, R_FAJR, lt); w.mom.setFace(E_PRAY);
  boyInBed(w, .9, { headY: -.4 });
  return { cam: topDown(V(-.1, Hh, -.9), 12, 30, V(1, 0, 0)), clock: 5.55, az: 105, band: { follow: V(MX, Hh, MZ), w: .1, aperK: 18 } };
}, R_FAJR.map(k => [k[0] + .1, 'cloth', { v: .25 }]));
shot('F12', 18.5, 19.0, 'fajr', (w, lt) => {
  mats(w, 1, 1); momMat(w, [[0, 'itidal', .1], [.0, 'sujud', .38]], lt); w.mom.setFace({ ...E_PRAY, open: .1 });
  const h = headOf(w.mom);
  return { cam: camAt(V(1.45, Hh + .3, MZ - 1.35), V(.3, Hh + .2, MZ), 30, { near: .02 }), clock: 5.56, az: 140, ao: .6, band: { follow: V(.45, Hh + .1, MZ), w: .1, aperK: 4 } };
}, [[.36, 'thud', { v: .3 }]]);
shot('F13', 19.0, 19.5, 'fajr', (w, lt) => {
  mats(w, 1, 1); w.matB.set(1, .15 + .1 * Math.sin(lt * 9)); momMat(w, [[0, 'sujud', .1]], 1); w.mom.setFace(E_PRAY);
  const c0 = V(BX + .15, Hh + .02, BZ);
  return { cam: camAt(c0.clone().add(V(.95, .2, .35)), c0.clone().add(V(-.15, 0, 0)), 30, { near: .02 }), clock: 5.57, az: 120, ao: .5, band: { follow: c0, w: .07, aperK: 8 } };
}, [[0, 'wind', { d: .6, v: .4 }]]);
shot('F14', 19.5, 20.5, 'fajr', (w, lt) => {
  mats(w, 1, 1);
  const cough = seg(lt, .62, .8), after = seg(lt, .8, 1);
  const p = { ...P(w.mom.D, 'dhikr'), x: MX, y: FY, z: MZ, yaw: Q, headY: lerp(1.0, .6, cough), headP: lerp(.15, .5, cough) - after * .3 };
  if (cough > 0 && after < 1) { p.handL = { j: 'chest', off: [0, -.06, .1] }; p.poleL = [1, -.8, 0]; }
  show(w, w.mom, p, cough > 0 && after < .6 ? { squeeze: 1, brow: .5, smile: -.4 } : { open: .75, lookX: -.5, smile: .55, cheekUp: .4, brow: .2 });
  tasbihHang(w, w.tasbih, w.mom, 'R', Math.floor(lt * 4));
  boyInBed(w, .9, { headY: -.4 });
  const h = headOf(w.mom);
  return { cam: camAt(h.clone().add(V(1.45, -.12, -.75)), h.clone().add(V(0, -.18, 0)), 26), clock: 5.6, az: 85, ao: .6, band: { follow: h, w: .12, aperK: 3.5 } };
}, [[0, 'bead', { v: .4 }], [.25, 'bead', { v: .4 }], [.5, 'bead', { v: .4 }], [.66, 'cough', { v: .7 }], [.05, 'hum', { d: 2.6, v: .5 }]]);
shot('F15', 20.5, 22.0, 'fajr', (w, lt) => {
  const s = st(lt, 8), clock = 6.05 + s * .7;
  w.crowd.set(walkers(.7 + s * .5, { mill: 6, keep: 1, t: s * 40 }));
  const c = orbit(V(-25, 8, 10), 175, 300 + lt * 3, 33, 30);
  return { cam: c, clock, band: { follow: V(-20, 5, 12), w: .06, aperK: 45 } };
}, [[0, 'tl', { d: 1.5 }], [.2, 'birds', { d: 1.3 }]]);
shot('F16', 22.0, 24.0, 'fajr', (w, lt) => {
  const s = st(lt, 8);
  const B = ROOF.bed, bz = (B.z0 + B.z1) / 2;
  if (s < .5) boyInBed(w, .2, { headY: -.4 });
  else if (s < 1.25) { w.roof.blanket.visible = true; w.roof.blanket.position.set(1.9, Hh + .5, bz); w.roof.blanket.scale.set(.5, .16, .44); show(w, w.boy, P(w.boy.D, s < .875 ? 'sitBed' : 'stretch', { x: 1.15, y: Hh + .48, z: bz, yaw: Math.PI, ground: 0, lift: .0, crouch: 0 }), { open: s < .875 ? .3 : 0, mouthOpen: s < .875 ? 0 : .9, smile: 0 }); }
  else { const u = (s - 1.25) / .75; const x = lerp(1.0, -3.4, u), z = lerp(-3.0, -2.6, u); show(w, w.boy, { ...P(w.boy.D, 'stand'), ...gait(s * 22, 1), x, y: FY, z, yaw: -Math.PI / 2 - .2 }, { smile: .5, open: 1 }); }
  return { cam: topDown(V(-.5, Hh, -2.2), 9.5, 30, V(1, 0, 0)), clock: 7.1 + s * .4, az: 120, band: { follow: V(.8, Hh, -3.4), w: .12, aperK: 14 } };
}, [[.5, 'yawn', { v: .5 }], [1.25, 'step', { v: .4 }], [1.375, 'step', { v: .4 }], [1.5, 'step', { v: .4 }], [1.625, 'step', { v: .4 }], [1.85, 'door', { v: .35 }]]);

// ===================== DHUHR (24–42) =====================
// football: the boy (red) and five kids, choreographed loosely round the ball
function football(w, t, o = {}) {
  const cx = (LOT.x0 + LOT.x1) / 2, R = 6;
  const bx = cx + Math.sin(t * .9) * 8, bz = Math.sin(t * 1.7) * 4;
  const ball = V(bx + Math.sin(t * 6) * .4, .11 + Math.abs(Math.sin(t * 5)) * .25, bz);
  w.ball.visible = true; w.ball.position.copy(ball); w.ball.rotation.set(t * 9, t * 5, 0);
  const pl = [w.boy, ...w.kids];
  pl.forEach((C, i) => {
    if (o.skip && o.skip.includes(i)) return;
    const a = i * 1.3 + t * (.7 + i * .1), r = i === 0 ? 1.1 : 2.2 + i * .7;
    const x = ball.x + Math.cos(a) * r, z = ball.z + Math.sin(a) * r * .7;
    const yaw = Math.atan2(ball.x - x, ball.z - z);
    const g = gait(t * 11 + i, .9);
    show(w, C, { ...P(C.D, 'stand'), ...g, x, y: bounce(t * 11 + i, .9) * ACT, z, yaw }, i === 0 ? { smile: .9, mouthOpen: .4, cheekUp: .6, sweat: .4 } : { smile: .6, open: 1 });
  });
  return ball;
}
shot('D1', 24.0, 26.0, 'dhuhr', (w, lt) => {
  const s = st(lt, 8), ball = football(w, 3 + s * 1.6);
  return { cam: topDown(V((LOT.x0 + LOT.x1) / 2, 0, 0), 25, 30, V(0, 0, -1)), clock: 12.35, az: 200, band: { follow: w.boy.root.position.clone(), w: .07, aperK: 40 } };
}, [[0, 'tl', { d: 2 }], [0, 'kick', { v: .7 }], [.5, 'kick', { v: .5 }], [1.0, 'kick', { v: .7 }], [1.5, 'kick', { v: .5 }]]);
shot('D2', 26.0, 26.25, 'dhuhr', (w, lt) => {
  const x = 18, z = 1.5;
  const k = eo(clamp(lt / .1));
  show(w, w.boy, { ...P(w.boy.D, 'stand'), x, y: 0, z, yaw: Math.PI / 2, hipR: lerp(-.7, 1.1, k), kneeR: lerp(1.2, .1, k), lean: -.1, flexL: .8, abdL2: .5, flexR: -.4 });
  w.ball.visible = true; w.ball.position.set(x + .35 + k * .8, .11 + k * .25, z - .08);
  const f = V(x + .3, .12, z);
  return { cam: camAt(V(x + .75, .3, z + 1.7), f.clone().add(V(.2, .05, 0)), 30, { near: .02 }), clock: 12.36, az: 160, ao: .5, band: { follow: f, w: .1, aperK: 9 } };
}, [[.04, 'kick', { v: 1 }]]);
function dustPuff(w, c, t, n = 30, r = .5) {
  const d = new THREE.Object3D(); w.dust.count = n;
  for (let i = 0; i < n; i++) { const a = hash(i) * 6.28, sp = (.3 + hash(i * 3) * .7) * r * eo(clamp(t * 2)); d.position.set(c.x + Math.cos(a) * sp, c.y + .05 + hash(i * 7) * .25 * eo(clamp(t * 2)), c.z + Math.sin(a) * sp); d.scale.setScalar((.6 + hash(i * 5)) * (1 + t * 2) * (1 - clamp(t * .8))); d.updateMatrix(); w.dust.setMatrixAt(i, d.matrix); }
  w.dust.instanceMatrix.needsUpdate = true;
}
shot('D3', 26.25, 26.5, 'dhuhr', (w, lt) => {
  const c0 = V(18.4, 0, 1.4); dustPuff(w, c0, .15 + lt * 1.2, 30, .6);
  show(w, w.boy, { ...P(w.boy.D, 'stand'), ...gait(4, 1), x: 18.2, y: 0, z: 1.6, yaw: Math.PI / 2 });
  return { cam: camAt(V(19.4, .25, 2.4), c0.clone().add(V(0, .15, 0)), 30, { near: .02 }), clock: 12.36, az: 160, ao: .4, band: { follow: c0, w: .1, aperK: 10 } };
}, [[0, 'puff', { v: .6 }]]);
shot('D4', 26.5, 27.0, 'dhuhr', (w, lt) => {
  const s = st(lt, 8);
  show(w, w.boy, { ...P(w.boy.D, 'stand'), ...gait(s * 11, 1), x: 20 + s * 2, y: bounce(s * 11, 1) * ACT, z: 1.2, yaw: Math.PI / 2 }, { smile: 1, mouthOpen: .6, cheekUp: .8, sweat: .7, open: .9 });
  const h = headOf(w.boy);
  return { cam: shake(camAt(h.clone().add(V(.85, .02, .25)), h, 24), lt, .01, 6), clock: 12.37, az: 120, ao: .6, band: { follow: h, w: .1, aperK: 4 } };
}, [[.1, 'laugh', { who: 'boy', v: .7 }]]);
shot('D5', 27.0, 27.5, 'dhuhr', (w, lt) => {
  const gx = LOT.x1 - 1.5, k = eo(clamp(lt / .35));
  w.ball.visible = true; w.ball.position.set(lerp(gx - 3, gx + 1.2, k), .11, lerp(-.3, .1, k)); w.ball.rotation.z = -k * 12;
  const f = V(gx, .2, 0);
  return { cam: camAt(V(gx + 1.6, .3, -.25), f.clone().add(V(-.5, -.05, 0)), 30, { near: .02 }), clock: 12.37, az: 240, ao: .5, band: { follow: f, w: .09, aperK: 8 } };
}, [[.25, 'goal', { v: .7 }]]);
shot('D6', 27.5, 28.0, 'dhuhr', (w, lt) => {
  const s = st(lt, 8);
  [w.boy, ...w.kids].forEach((C, i) => { const j = Math.abs(Math.sin(s * 9 + i * 1.7)); show(w, C, { ...P(C.D, 'holdUp'), x: 26 + i * .9 - 2, y: j * .3 * ACT, z: -1 + (i % 3) * .9, yaw: Math.PI / 2 + (i - 2) * .3, gripL: 0, gripR: 0 }, i === 0 ? { smile: 1, mouthOpen: .7, cheekUp: .8 } : { smile: .8, mouthOpen: .5 }); });
  const f = V(26, .9, -.2);
  return { cam: camAt(V(32.5, 1.2, 1.5), f, 32), clock: 12.38, az: 250, ao: .5, band: { follow: f, w: .12, aperK: 8 } };
}, [[0, 'clap', { v: .8 }], [.12, 'clap', { v: .6 }], [.25, 'clap', { v: .7 }]]);
// the minaret's loudspeaker; pigeons burst
function horns(w, t, clock, o = {}) {
  const N = MOSQUE.min, c0 = V(N.x, N.h - 4.2, N.z);
  if (o.birds) { w.pigeons.g.visible = true; w.pigeons.birds.forEach((b, i) => { const a = i / 14 * 6.28, u = Math.max(0, t - hash(i) * .1); b.b.position.set(N.x + Math.cos(a) * (2 + u * 7), N.bal + 1 + u * 3 + Math.sin(i) * .5, N.z + Math.sin(a) * (2 + u * 7)); b.b.rotation.y = a + Math.PI / 2; const fl = Math.sin(t * 60 + i) * .9; b.wl.rotation.z = fl; b.wr.rotation.z = -fl; }); }
  return { cam: camAt(c0.clone().add(V(6.5, -2.2, 6.5)), c0.clone().add(V(0, 1.2, 0)), 30), clock, az: o.az ?? 150, ao: .4, band: { follow: c0, w: .12, aperK: 10 } };
}
shot('D7', 28.0, 28.5, 'dhuhr', (w, lt) => horns(w, lt, 12.4, { birds: 1 }), [[0, 'call', { prayer: 'dhuhr', d: 5 }], [.05, 'wings', { v: .9 }]]);
shot('D8', 28.5, 30.0, 'dhuhr', (w, lt) => {
  const s = st(lt, 8);
  w.kids.forEach((C, i) => { const u = s / 1.5; show(w, C, { ...P(C.D, 'stand'), ...gait(s * 11 + i, .3), x: lerp(16 + i * 2, 4 - i * 1.5, u), y: 0, z: lerp(-2 + i, 7 + i * .4, u), yaw: -.6 }); });
  const bx = 21 + Math.sin(s * 4) * .3;
  show(w, w.boy, { ...P(w.boy.D, 'stand'), hipR: Math.abs(Math.sin(s * 12)) * .8, kneeR: .4, x: bx, y: 0, z: 1, yaw: -1.2 }, { smile: .7 });
  w.ball.visible = true; w.ball.position.set(bx + .3, .11 + Math.abs(Math.sin(s * 12)) * .5, 1.2);
  w.crowd.set(walkers(.35 + s * .2, { t: s * 20, only: 140 }));
  return { cam: orbit(V(8, 2, 3), 55, 120, 46, 30), clock: 12.42, az: 200, band: { follow: V(bx, 0, 1), w: .06, aperK: 40 } };
}, [[0, 'tl', { d: 1.5 }]]);
shot('D9', 30.0, 31.0, 'dhuhr', (w, lt) => {
  const rise = eo(seg(lt, 0, .35));
  const p = seq(w.mom.D, [[0, 'stand', .1], [.35, 'beckon', .2], [.55, { ...lib(w.mom.D).beckon, elbR: 1.5 }, .15], [.7, 'beckon', .15], [.85, { ...lib(w.mom.D).beckon, elbR: 1.5 }, .15]], lt, { x: lerp(3.0, 4.25, rise), y: FY, z: .35, yaw: Q });
  show(w, w.mom, p, { smile: .45, open: .9, brow: .2 });
  const f = headOf(w.mom);
  return { cam: camAt(V(19, 1.1, 1.8), f.clone().add(V(0, -.25, 0)), 12), clock: 12.43, az: 110, band: { follow: f, w: .08, aperK: 12 } };
}, [[.4, 'cloth', { v: .3 }]]);
shot('D10', 31.0, 31.75, 'dhuhr', (w, lt) => {
  const u = eo(seg(lt, .05, .35));
  const p = { ...P(w.boy.D, 'stand'), ...lib(w.boy.D).finger, x: 16, y: 0, z: 1.5, yaw: -Math.PI / 2, flexR: lerp(.1, 1.75, u), elbR: lerp(.2, 1.15, u), pointR: u > .4 ? 1 : 0, headP: -.35 };
  show(w, w.boy, p, { smile: .95, mouthOpen: .35, cheekUp: .7, open: .9, lookY: -.6, sweat: .3 });
  w.ball.visible = true; w.ball.position.set(16.3, .11, 1.9);
  const h = headOf(w.boy);
  return { cam: camAt(h.clone().add(V(-1.15, -.05, .35)), h.clone().add(V(0, -.05, 0)), 28), clock: 12.44, az: 290, ao: .6, band: { follow: h, w: .14, aperK: 4 } };
}, [[.2, 'tick', { v: .5 }]]);
shot('D11', 31.75, 32.0, 'dhuhr', (w) => {
  show(w, w.boy, { ...P(w.boy.D, 'finger'), x: 16, y: 0, z: 1.5, yaw: -Math.PI / 2 }, { smile: .9 });
  const h = handPt(w, w.boy, 'R', [0, -.07, 0]);
  return { cam: camAt(h.clone().add(V(-.28, -.22, .12)), h.clone().add(V(0, .03, 0)), 30, { near: .02 }), clock: 12.44, az: 290, ao: .5, band: { follow: h, w: .1, aperK: 4 } };
}, []);
shot('D12', 32.0, 33.0, 'dhuhr', (w, lt) => {
  const turn = eio(seg(lt, .55, 1));
  show(w, w.mom, { ...P(w.mom.D, 'stand'), x: 4.25, y: FY, z: .35, yaw: Q + turn * 2.4, headY: -turn * .4, flexR: .1 }, { smile: lerp(.35, .2, turn), brow: .35, open: lerp(.85, .6, seg(lt, .15, .4)) });
  const h = headOf(w.mom);
  return { cam: camAt(h.clone().add(V(1.25, -.08, .2)), h, 22), clock: 12.45, az: 100, ao: .6, band: { follow: h, w: .12, aperK: 3 } };
}, [[.15, 'sigh', { who: 'mom', v: .6 }]]);
const R_DHUHR = rakah(0, .8, { takbir: true });
shot('D13', 33.0, 35.0, 'dhuhr', (w, lt) => {
  mats(w, 1, 1); momMat(w, R_DHUHR, lt); w.mom.setFace(E_PRAY);
  return { cam: topDown(V(-.2, Hh, 1.0), 12, 30, V(1, 0, 0)), clock: 12.47, az: 200, band: { follow: V(MX, Hh, MZ), w: .1, aperK: 18 } };
}, [[.05, 'cloth', { v: .25 }], [1.3, 'cloth', { v: .25 }]]);
// his frantic wudu: eight stills on 8ths
const FR = [['tap', { wrench: 1, tw: .05 }, 'squeak'], ['hands', {}, 'splash'], ['hands', { spread: .35 }, 'splash'], ['feet', {}, 'skid'], ['feet', {}, 'thump'], ['arm', {}, 'splash'], ['hands', { spread: .25 }, 'splash'], ['feet', {}, 'step']];
FR.forEach(([part, o, snd], i) => {
  shot('D14' + 'abcdefgh'[i], 35 + i * .25, 35.25 + i * .25, 'dhuhr', (w, lt) => {
    const r = wudu(w, w.boy, part, .2 + i * .07, { ...o, seed: i * 3.3, face: { squeeze: 1, smile: -.3 } });
    if (part === 'feet' && i === 3) { w.boy.legs.L.hp.rotation.x = -.7; }
    if (i === 4) { w.dust.count = 0; }
    const c = shake(r.cam, i * 1.3, .03, i);
    return { cam: c, clock: 12.55, az: 120, ao: .5, band: { follow: r.foc, w: .08, aperK: 6 } };
  }, [[0, snd, { v: .9 }]]);
});
// two clocks in one frame: she at ×1, he at ×4 stepped
const R_D15M = [[0, 'ruku', .1], ...rakah(.3, .8, { takbir: false, stand: .2, end: true, tash: .3 }).slice(2)];
const R_D15B = rakah(0, .24, { end: true, tash: .2 });
shot('D15', 37.0, 39.0, 'dhuhr', (w, lt) => {
  mats(w, 1, 1); momMat(w, R_D15M, lt); w.mom.setFace(E_PRAY);
  boyMat(w, R_D15B, st(lt, 8) * 1.0); w.boy.setFace({ open: .8, lookY: .3, smile: .1 });
  return { cam: topDown(V(-.1, Hh, 1.6), 6.2, 30, V(1, 0, 0)), clock: 12.6, az: 200, band: { follow: V(MX, Hh, 1.6), w: .14, aperK: 10 } };
}, [[0, 'cloth', { v: .25 }], ...[...Array(16)].map((_, i) => [i * .125, 'thump', { v: .25 }])]);
shot('D16', 39.0, 39.5, 'dhuhr', (w, lt) => {
  mats(w, 1, 1);
  show(w, w.boy, P(w.boy.D, 'jalsa', { x: BX, y: FY, z: BZ, yaw: Q, headY: .5, headP: .15 }), { smile: .6, cheekUp: .5, open: .7, lookX: -.6 });
  const hb = headOf(w.boy).add(V(-.02, .1 + Math.sin(lt * 12) * .01, Math.sin(lt * 10) * .03));
  show(w, w.mom, P(w.mom.D, 'jalsa', { x: MX, y: FY, z: MZ + .42, yaw: Q + .35, side: -.15, headY: -.5, handR: toLocalW(w, w.mom, hb), poleR: [-1, .3, 0], handRotR: [-1.3, 0, 0] }), { smile: .6, cheekUp: .5, open: .7, lookX: .6 });
  return { cam: camAt(V(1.4, Hh + .75, 1.85), hb.clone().add(V(0, -.1, -.3)), 28), clock: 12.62, az: 120, ao: .6, band: { follow: hb, w: .12, aperK: 4 } };
}, [[.1, 'rustle', { v: .3 }]]);
shot('D17', 39.5, 40.0, 'dhuhr', (w, lt) => {
  mats(w, 1, 1); w.matB.g.rotation.y = Q + .35; w.matB.g.position.x += .1;
  show(w, w.mom, P(w.mom.D, 'jalsa', { x: MX, y: FY, z: MZ, yaw: Q, headY: -.7 }), { open: .7, smile: .2 });
  return { cam: topDown(V(-.1, Hh, 1.6), 6.2, 30, V(1, 0, 0)), clock: 12.63, az: 200, band: { follow: V(BX, Hh, BZ), w: .14, aperK: 10 } };
}, [[.05, 'door', { v: .3 }]]);
shot('D18', 40.0, 41.0, 'dhuhr', (w, lt) => {
  mats(w, 1, 1);
  const up = eio(seg(lt, 0, .45)), wince = seg(lt, .4, .55);
  const p = blendPoses(w.mom, 'jalsa', 'clutch', up, { x: lerp(MX, 3.9, up * .0), y: FY, z: MZ, yaw: Q });
  if (wince > 0) { p.handL = { j: 'chest', off: [.02, -.08, .1] }; p.poleL = [1, -.8, 0]; p.lean = .35; }
  show(w, w.mom, p, wince > 0 ? { squeeze: 1, brow: .8, smile: -.7, knit: 1 } : { open: .7, smile: .1 });
  const h = headOf(w.mom);
  return { cam: camAt(h.clone().add(V(1.6, -.3, .7)), h.clone().add(V(0, -.25, 0)), 26), clock: 12.66, az: 130, ao: .6, band: { follow: h, w: .14, aperK: 4 } };
}, [[.45, 'gasp', { who: 'mom', v: .7 }], [.45, 'heartThump', { v: .6 }]]);
function blendPoses(C, a, b, u, over) { const L = lib(C.D); return { ...seq(C.D, [[0, a, .1], [0, b, 1]], u), ...over }; }
// pills: in her right hand, one tipped into the left palm, then the bottle into her sleeve
function pillsShot(w, lt, phase) {
  show(w, w.mom, { ...P(w.mom.D, 'stand'), x: 3.7, y: FY, z: .3, yaw: Q + .4, handR: [-.04, 1.12, .3], handL: [.05, 1.05, .3], poleR: [-1, -.5, -.3], poleL: [1, -.5, -.3], handRotR: [-.6, 0, 1.2], handRotL: [-1.6, 0, 0], headP: .5 }, { open: .5, lookY: .8, brow: .5, smile: -.1 });
  const hr = handPt(w, w.mom, 'R', [0, -.06, .02]), hl = handPt(w, w.mom, 'L', [0, -.05, .02]);
  w.pills.g.visible = true;
  if (phase === 0) {
    w.pills.g.position.copy(hr); w.pills.g.rotation.set(0, 0, lerp(.2, 2.1, eo(seg(lt, 0, .25))));
    const k = seg(lt, .22, .42); w.pills.loose.visible = k > 0; w.pills.loose.position.set(0, lerp(.05, .0, k) - k * k * .0, 0);
    if (k > 0) { w.pills.loose.visible = false; const lp = hr.clone().lerp(hl.clone().add(V(0, .015, 0)), eo(k)); w.dust.count = 0; w.knot.visible = true; w.knot.material.color.set('#ffffff'); w.knot.position.copy(lp); w.knot.scale.setScalar(1.3); }
    return { foc: hr.clone().lerp(hl, .5) };
  } else {
    const u = eo(seg(lt, .05, .4)); const cuff = w.jointWorld(w.mom, 'handL', [0, .05, 0]);
    w.pills.g.position.copy(hr.clone().lerp(cuff, u)); w.pills.g.rotation.set(0, 0, lerp(.3, 1.5, u)); w.pills.g.scale.setScalar(ACT * (1 - u * .15));
    if (u > .95) w.pills.g.visible = false;
    return { foc: cuff };
  }
}
shot('D19', 41.0, 41.5, 'dhuhr', (w, lt) => { const r = pillsShot(w, lt, 0); return { cam: camAt(r.foc.clone().add(V(.24, .12, .2)), r.foc, 28, { near: .02 }), clock: 12.67, az: 130, ao: .6, band: { follow: r.foc, w: .07, aperK: 5 } }; }, [[0, 'rattle', { v: .7 }], [.25, 'tick', { v: .3 }]]);
shot('D20', 41.5, 42.0, 'dhuhr', (w, lt) => { const r = pillsShot(w, lt, 1); return { cam: camAt(r.foc.clone().add(V(.26, .1, .2)), r.foc, 28, { near: .02 }), clock: 12.67, az: 130, ao: .6, band: { follow: r.foc, w: .07, aperK: 5 } }; }, [[.05, 'cloth', { v: .5 }]]);

// ===================== ASR (42–58) =====================
const KB = V(2.3, Hh, 3.2);           // where the boy flies his kite
const kitePos = (t, h = 1) => V(KB.x + 18 + Math.sin(t * .9) * 1.5, Hh + 22 * h + Math.sin(t * 1.3) * 1.2, KB.z + 16 + Math.cos(t * .7) * 1.5);
function boyKite(w, t, o = {}) {
  const k = o.kite || kitePos(t);
  const yaw = Math.atan2(k.x - KB.x, k.z - KB.z);
  show(w, w.boy, { ...P(w.boy.D, 'kite'), x: KB.x, y: FY, z: KB.z, yaw, headP: -.9 + Math.sin(t * 2) * .05, ...(o.pose || {}) }, o.face || { smile: .95, mouthOpen: .3, cheekUp: .7, open: .95, lookY: -.8 });
  const hR = handPt(w, w.boy, 'R', [0, -.06, .02]), hL = handPt(w, w.boy, 'L', [0, -.05, .03]);
  w.kite.set(k, [-.5, yaw + Math.PI, Math.sin(t * 1.9) * .2], t, {});
  w.kite.setString(hR, k, .25, true, t);
  w.spool.g.visible = true; w.spool.g.position.copy(hL); w.spool.g.rotation.set(o.spin || 0, yaw, 0);
  return { k, hR, hL };
}
function skyK(w, t) {
  const L = []; for (let i = 0; i < 9; i++) { const a = i * 2.1; L.push({ x: -60 + i * 17 + Math.sin(t + i) * 2, y: 28 + (i % 4) * 6 + Math.sin(t * 1.3 + i) * 1.5, z: -40 + (i * 37) % 90, rx: -.6, ry: a, rz: Math.sin(t * 2 + i) * .3, s: 1.4 }); }
  w.skyKites.set(L);
}
shot('A1', 42.0, 44.0, 'asr', (w, lt) => {
  const s = st(lt, 8), clock = 15.9 + s * .35; skyK(w, s * 3);
  boyKite(w, s * 3, {});
  w.crowd.set(walkers(0, { mill: 8, keep: 1, t: s * 30, only: 120 }));
  return { cam: orbit(V(-14, 6, 10), 125, 140 + lt * 2, 44, 30), clock, band: { follow: V(2, Hh, 3), w: .06, aperK: 45 } };
}, [[0, 'tl', { d: 2 }], [0, 'kiteWind', { d: 2 }]]);
shot('A2', 44.0, 45.0, 'asr', (w, lt) => {
  const r = boyKite(w, 3 + lt, { pose: { headP: -.5 } }); skyK(w, 3 + lt);
  const h = headOf(w.boy), yaw = w.boy.root.rotation.y, f = V(Math.sin(yaw), 0, Math.cos(yaw)), sd = V(Math.cos(yaw), 0, -Math.sin(yaw));
  return { cam: camAt(h.clone().add(f.clone().multiplyScalar(1.35)).add(sd.clone().multiplyScalar(.7)).add(V(0, .05, 0)), h.clone().add(V(0, -.15, 0)), 30), clock: 16.3, az: 200, ao: .6, band: { follow: h, w: .14, aperK: 4 } };
}, [[0, 'flutter', { d: 1 }], [.3, 'laugh', { who: 'boy', v: .5 }]]);
shot('A3', 45.0, 45.5, 'asr', (w, lt) => {
  const r = boyKite(w, 4 + lt, { spin: lt * 40 });
  return { cam: camAt(r.hL.clone().add(V(.25, .1, -.18)), r.hL, 28, { near: .02 }), clock: 16.32, az: 200, ao: .6, band: { follow: r.hL, w: .07, aperK: 5 } };
}, [[0, 'spool', { d: .5 }]]);
shot('A4', 45.5, 46.0, 'asr', (w, lt) => {
  const r = boyKite(w, 4.5 + lt, {}); skyK(w, 4.5 + lt);
  return { cam: camAt(r.k.clone().add(V(-2.2, -1.6, -2.6)), r.k.clone().add(V(0, -.3, 0)), 30), clock: 16.35, az: 220, band: { follow: r.k, w: .1, aperK: 10 } };
}, [[0, 'flutter', { d: .5, v: 1 }]]);
shot('A5', 46.0, 46.5, 'asr', (w, lt) => {
  const S = ROOF.stick, c0 = V(S.x + .3, Hh, S.z - .25);
  return { cam: camAt(V(S.x - .7, Hh + .8, S.z + .5), V(S.x + .25, Hh + .1, S.z - .05), 34, { near: .02 }), clock: 15.6 + st(lt, 8) * .6, az: 278, ao: .5, band: { follow: c0, w: .12, aperK: 8 } };
}, [[0, 'tick', { v: .4 }]]);
shot('A6', 46.5, 47.0, 'asr', (w, lt) => horns(w, lt, 16.4, { az: 230 }), [[0, 'call', { prayer: 'asr', d: 5 }]]);
shot('A7', 47.0, 48.0, 'asr', (w, lt) => {
  const r = boyKite(w, 5 + lt, { pose: lt > .45 ? { flexL: lerp(.3, 1.2, eo(seg(lt, .45, .6))) * (lt < .75 ? 1 : 0) } : {} });
  doorBang(w, 3); w.roof.well.material.color.set('#2a1c12');
  const bk = seg(lt, .1, .4);
  show(w, w.mom, { ...seq(w.mom.D, [[0, 'stand', .1], [.1, 'beckon', .2], [.3, { ...lib(w.mom.D).beckon, elbR: 1.5 }, .1], [.4, 'beckon', .1], [.6, 'stand', .3]], lt), x: -3.6, y: FY, z: -1.7, yaw: .75 }, { smile: .4, brow: .2, open: .9 });
  const hb = headOf(w.boy), hm = headOf(w.mom);
  return { cam: camAt(hb.clone().add(V(1.0, .25, 1.3)), hm.clone().add(V(0, -.4, 0)), 26), clock: 16.45, az: 200, ao: .5, band: { follow: hm, w: .1, aperK: 6 } };
}, [[.5, 'cloth', { v: .4 }]]);
shot('A8', 48.0, 49.0, 'asr', (w, lt) => {
  doorBang(w, 3); w.roof.well.material.color.set('#2a1c12');
  show(w, w.mom, { ...P(w.mom.D, 'stand'), x: -3.6, y: FY, z: -1.7, yaw: .75, headP: .1 }, { smile: .38, brow: .65, open: lerp(.85, .7, lt), tear: .15 * lt });
  const h = headOf(w.mom);
  return { cam: camAt(h.clone().add(V(.5, -.05, .72)), h, 22), clock: 16.47, az: 160, ao: .6, band: { follow: h, w: .12, aperK: 2.5 } };
}, []);
const R_ASR = rakah(0, .85, { takbir: true });
function kiteShadowAt(w, t) { const u = (t % 2.4) / 2.4; w.kiteShadow.visible = true; w.kiteShadow.position.set(lerp(1.4, -1.6, u), Hh + .012, lerp(2.9, 1.6, u)); w.kiteShadow.rotation.y = .5 + Math.sin(t * 2) * .2; w.kiteShadow.scale.setScalar(1.1); }
shot('A9', 49.0, 51.0, 'asr', (w, lt) => {
  mats(w, 1, 1); momMat(w, R_ASR, lt + 1.2); w.mom.setFace(E_PRAY);
  boyKite(w, 6 + st(lt, 8), {}); kiteShadowAt(w, lt);
  return { cam: topDown(V(.3, Hh, 1.9), 9, 30, V(1, 0, 0)), clock: 16.5, az: 235, band: { follow: V(BX, Hh, BZ), w: .12, aperK: 14 } };
}, [[.2, 'cloth', { v: .25 }], [1.2, 'cloth', { v: .25 }]]);
shot('A10', 51.0, 51.5, 'asr', (w, lt) => {
  mats(w, 1, 1); kiteShadowAt(w, .9 + lt * 1.6);
  const c0 = V(BX + .1, Hh, BZ);
  return { cam: camAt(c0.clone().add(V(.7, .45, .55)), c0, 30, { near: .02 }), clock: 16.5, az: 235, ao: .5, band: { follow: c0, w: .09, aperK: 8 } };
}, [[0, 'flutter', { d: .5, v: .4 }]]);
function tasbihInHands(w, lt, o = {}) {
  mats(w, 1, 1);
  show(w, w.mom, { ...P(w.mom.D, 'dhikr'), x: MX, y: FY, z: MZ, yaw: Q, handL: { j: 'pelvis', off: [.05, .12, .3] }, handR: { j: 'pelvis', off: [-.05, .12, .3] }, handRotL: [-1.0, -.6, .4], handRotR: [-1.0, .6, -.4], gripL: .5, gripR: .5 }, { open: .5, lookY: .9, brow: .3, smile: 0 });
  const hl = handPt(w, w.mom, 'L', [0, -.05, .02]), hr = handPt(w, w.mom, 'R', [0, -.05, .02]), m = hl.clone().lerp(hr, .5);
  const P2 = w.tasbih.loop(u => { const th = u * Math.PI * 2; return m.clone().add(V(Math.cos(th) * .05, -Math.abs(Math.sin(th)) * .05 - .01, Math.sin(th) * .03)); });
  const fp = m.clone().add(V(.05, -.012, 0));
  return { m, fp };
}
shot('A11', 51.5, 52.0, 'asr', (w, lt) => {
  const r = tasbihInHands(w, lt); w.fray.visible = true; w.fray.position.copy(r.fp); w.fray.scale.setScalar(1.4);
  return { cam: camAt(r.fp.clone().add(V(.1, .05, .08)), r.fp, 24, { near: .005 }), clock: 16.55, az: 200, ao: .6, band: { follow: r.fp, w: .06, aperK: 2 } };
}, [[.1, 'creak', { v: .3 }]]);
shot('A12', 52.0, 53.0, 'asr', (w, lt) => {
  const r = tasbihInHands(w, lt); const k = eio(seg(lt, .25, .8));
  w.fray.visible = k < .9; w.fray.position.copy(r.fp); w.fray.scale.setScalar(1.4 * (1 - k * .8));
  w.knot.visible = true; w.knot.material.color.set('#e6dcc0'); w.knot.position.copy(r.fp); w.knot.scale.setScalar(.3 + k * 1.1);
  const hr = w.mom.arms.R.hd; w.mom.arms.R.hd.rotation.y += Math.sin(lt * 14) * .25;
  return { cam: camAt(r.fp.clone().add(V(.13, .07, .1)), r.fp, 26, { near: .005 }), clock: 16.57, az: 200, ao: .6, band: { follow: r.fp, w: .07, aperK: 2 } };
}, [[.3, 'string', { v: .5 }], [.65, 'string', { v: .6 }]]);
shot('A13', 53.0, 54.0, 'asr', (w, lt) => {
  mats(w, 1, 1);
  const cough = seg(lt, .2, .45), after = seg(lt, .45, 1);
  const p = { ...P(w.mom.D, 'dhikr'), x: MX, y: FY, z: MZ, yaw: Q, headY: -.75, headP: lerp(.1, .45, cough * (1 - after)) };
  if (cough > 0 && after < .7) { p.handL = { j: 'chest', off: [0, -.06, .1] }; p.poleL = [1, -.8, 0]; }
  show(w, w.mom, p, cough > 0 && after < .2 ? { squeeze: 1, brow: .6, smile: -.5 } : { open: .7, lookX: .6, brow: .75, smile: .25, tear: after * .7, red: after * .4 });
  tasbihHang(w, w.tasbih, w.mom, 'R', 0);
  const h = headOf(w.mom);
  return { cam: camAt(h.clone().add(V(.9, -.05, .75)), h.clone().add(V(0, -.05, 0)), 24), clock: 16.62, az: 170, ao: .6, band: { follow: h, w: .12, aperK: 2.5 } };
}, [[.22, 'cough', { v: .9 }], [.6, 'breath', { who: 'mom', v: .5 }]]);
shot('A14', 54.0, 55.0, 'asr', (w, lt) => {
  mats(w, 1, 1);
  const u = eio(seg(lt, .05, .9)), hp = V(lerp(BX - .25, BX + .35, u), Hh + .03, BZ - .05 + Math.sin(u * 3) * .04);
  show(w, w.mom, { ...P(w.mom.D, 'dhikr'), x: MX, y: FY, z: MZ, yaw: Q, lean: .45, handR: toLocalW(w, w.mom, hp), poleR: [-1, .6, 0], handRotR: [-1.5, 0, 0], headY: -.6, headP: .6 }, { open: .6, brow: .6, smile: .2 });
  return { cam: topDown(V(BX + .05, Hh, BZ - .1), 1.5, 34, V(1, 0, 0)), clock: 16.65, az: 200, ao: .5, band: { follow: hp, w: .14, aperK: 2.5 } };
}, [[.1, 'rub', { d: .8, v: .5 }]]);
shot('A15', 55.0, 58.0, 'asr', (w, lt) => {
  const acc = lt / 3, hz = lt < 1.5 ? 8 : 12, s = st(lt, hz), clock = 16.8 + s * s * .1;
  const r = boyKite(w, 7 + s * 2, { kite: kitePos(7 + s * 2, 1 + s * .15) }); skyK(w, 7 + s * 2);
  const u = eio(lt / 3), look = r.hR.clone().lerp(r.k, u);
  const c = camAt(KB.clone().add(V(-2.5 - u * 3, 1.2 + u * 8, -2.0 - u * 2)), look, lerp(34, 22, u));
  return { cam: c, clock, az: 240, band: { follow: look, w: .1, aperK: lerp(6, 25, u) } };
}, [[0, 'riser', { d: 3 }], [0, 'kiteWind', { d: 3 }]]);

// ===================== MAGHRIB (58–74) =====================
const CLK_M = 18.02;
function stringEdge(w, lt, snapT) {
  const edge = V(4.75, Hh + HOME.par + .07, 3.4);
  const k = kitePos(9); show(w, w.boy, { ...P(w.boy.D, 'kite'), x: 3.6, y: FY, z: 3.0, yaw: .95, headP: -.9 }, { smile: .6, open: .95, lookY: -.8 });
  const hR = handPt(w, w.boy, 'R', [0, -.06, .02]);
  if (snapT === undefined || lt < snapT) { w.kite.setString(hR, edge, .02, true, lt); w.stringEnds[0].visible = true; const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([edge, edge.clone().lerp(k, .02)]), 4, .0045, 4); w.stringEnds[0].geometry.dispose(); w.stringEnds[0].geometry = g; }
  else { const u = lt - snapT; w.kite.setString(hR, edge.clone().add(V(-.3 * eo(clamp(u * 4)), -.2 * eo(clamp(u * 4)), 0)), .4, true, lt); }
  w.fray.visible = true; w.fray.position.copy(edge.clone().add(V(0, .004, 0))); w.fray.scale.setScalar(2.5 + lt * 2);
  return edge;
}
shot('M1', 58.0, 59.0, 'maghrib', (w, lt) => {
  const e = stringEdge(w, lt);
  return { cam: camAt(e.clone().add(V(-.12, .05, .14)), e, 26, { near: .005 }), clock: CLK_M, az: 250, ao: .6, band: { follow: e, w: .06, aperK: 1.8 } };
}, [[0, 'rub', { d: 1, v: .8 }]]);
shot('M2', 59.0, 59.25, 'maghrib', (w, lt) => {
  const e = stringEdge(w, lt, .01);
  return { cam: shake(camAt(e.clone().add(V(-.16, .08, .2)), e, 30, { near: .005 }), lt, .01, 2), clock: CLK_M, az: 250, ao: .6, band: { follow: e, w: .07, aperK: 2 } };
}, [[0, 'snap', { v: 1 }]]);
shot('M3', 59.25, 60.0, 'maghrib', (w, lt) => {
  const s = st(lt, 8), u = s / .75;
  show(w, w.boy, { ...P(w.boy.D, 'reach'), x: 4.2, y: FY, z: 3.1, yaw: .9 }, { open: 1.3, mouthOpen: .6, brow: 1, smile: -.5 });
  const k = kitePos(9).add(V(u * 14, -u * 9 + Math.sin(s * 20) * 1.5, u * 10)); w.kite.set(k, [s * 7, s * 5, s * 9], s * 3, {});
  const hb = headOf(w.boy);
  return { cam: camAt(hb.clone().add(V(-1.1, .35, -.9)), k, 15), clock: CLK_M, az: 240, band: { follow: k, w: .12, aperK: 20 } };
}, [[0, 'whoosh', { v: .7 }]]);
shot('M4', 60.0, 60.5, 'maghrib', (w, lt) => {
  const u = eo(seg(lt, .15, .4));
  show(w, w.boy, { ...P(w.boy.D, 'stand'), x: 4.2, y: FY, z: 3.1, yaw: .9, headP: lerp(-.4, -.1, u) }, { open: lerp(1.3, .9, u), mouthOpen: lerp(.55, 0, u), brow: lerp(1, -.7, u), smile: lerp(-.5, -.25, u), knit: u });
  const h = headOf(w.boy);
  return { cam: camAt(h.clone().add(V(.5, -.05, .65)), h, 24), clock: CLK_M, az: 220, ao: .6, band: { follow: h, w: .12, aperK: 2.5 } };
}, [[0, 'gasp', { who: 'boy', v: .8 }]]);
// the chase: street door, the street, feet
shot('M5a', 60.5, 61.0, 'maghrib', (w, lt) => {
  const s = st(lt, 8); const a = -eo(clamp(s / .15)) * 1.8; w.roof.sdPivot.rotation.y = a;
  const z = HOME.z1 + .2 + s * 4;
  show(w, w.boy, { ...P(w.boy.D, 'stand'), ...gait(s * 11, 1), x: 0, y: bounce(s * 11, 1) * ACT, z, yaw: .5 }, { brow: -.7, open: .95, smile: -.3, knit: .6 });
  return { cam: camAt(V(3.2, .45, 9.6), V(0, 1.1, 6.0), 32), clock: CLK_M + .01, az: 240, ao: .4, band: { follow: V(0, 1, z), w: .12, aperK: 10 } };
}, [[.0, 'door', { v: .8 }], [.25, 'step', { v: .7 }], [.375, 'step', { v: .7 }]]);
function boyStreetRun(w, s, x0, x1, dur) {
  const u = clamp(s / dur), x = lerp(x0, x1, u), z = 20.0;
  show(w, w.boy, { ...P(w.boy.D, 'stand'), ...gait(s * 11, 1), x, y: bounce(s * 11, 1) * ACT, z, yaw: Math.PI / 2 }, { brow: -.7, open: .95, smile: -.3, knit: .6, mouthOpen: .25 });
  return V(x, .9, z);
}
shot('M5b', 61.0, 61.5, 'maghrib', (w, lt) => {
  const s = st(lt, 8), p = boyStreetRun(w, s, 4, 9, .5);
  const k = kitePos(9).add(V(14 + s * 4, -9 + Math.sin(s * 20), 10)); w.kite.set(k, [s * 7, s * 5, s * 9], s * 3, {});
  return { cam: orbit(V(16, 2, 18), 48, 150, 44, 30), clock: CLK_M + .02, az: 245, band: { follow: p, w: .07, aperK: 40 } };
}, [[0, 'step', { v: .6 }], [.25, 'step', { v: .6 }]]);
shot('M5c', 61.5, 62.0, 'maghrib', (w, lt) => {
  const s = st(lt, 8), p = boyStreetRun(w, s, 14, 17, .5);
  const f = w.jointWorld(w.boy, 'footR');
  return { cam: camAt(V(p.x - .6, .18, p.z + 1.1), V(p.x - .1, .15, p.z), 30, { near: .02 }), clock: CLK_M + .02, az: 250, ao: .4, band: { follow: V(p.x, .1, p.z), w: .07, aperK: 8 } };
}, [[0, 'step', { v: .8 }], [.125, 'step', { v: .7 }], [.25, 'step', { v: .8 }], [.375, 'step', { v: .7 }]]);
// cross-cut: her real-time prayer against his stepped chase
const R_MAG = [[0, 'stand', .1], [2.5, 'takbir', .45], [3.0, 'qiyam', .4], [3.5, 'ruku', .5], [4.1, 'itidal', .4], [4.5, 'sujud', .6], [5.9, 'jalsa', .5], [7.45, 'sujud', .5]];
// t_m(T): her prayer clock = film time since 62.0
const momM = (w, T) => { mats(w, 1, 1); momMat(w, R_MAG, T - 62.0); };
shot('M6', 62.0, 62.5, 'maghrib', (w, lt) => {
  const um = eo(seg(lt, .0, .3)), ub = eo(seg(lt, .2, .48)); mats(w, um, ub);
  show(w, w.mom, { ...P(w.mom.D, 'crouch'), x: -.65, y: FY, z: lerp(1.15, 2.05, seg(lt, .18, .25)), yaw: Q, handL: [.12, .12, .45], handR: [-.12, .12, .45], poleL: [1, 1, -.3], poleR: [-1, 1, -.3] }, { open: .5, lookY: .8 });
  return { cam: topDown(V(.05, Hh, 1.6), 3.6, 32, V(1, 0, 0)), clock: CLK_M + .03, az: 250, ao: .5, band: { follow: V(.1, Hh, 1.6), w: .2, aperK: 4 } };
}, [[0, 'mat', { v: .8 }], [.22, 'mat', { v: .6 }]]);
shot('M7', 62.5, 63.0, 'maghrib', (w, lt) => {
  mats(w, 1, 1); show(w, w.mom, { ...P(w.mom.D, 'stand'), x: MX, y: FY, z: MZ, yaw: Q + 2.2 * eio(seg(lt, 0, .3)), headY: .15 }, { open: .95, brow: .55, smile: -.1, lookX: .3 });
  const h = headOf(w.mom);
  return { cam: camAt(h.clone().add(V(-.62, -.02, -.62)), h, 22), clock: CLK_M + .03, az: 260, ao: .6, band: { follow: h, w: .12, aperK: 2.5 } };
}, []);
shot('M8', 63.0, 63.5, 'maghrib', (w, lt) => {
  const clock = 17.93 + lt * .03, d = skyState(clock).dir, cp = V(20, 26, 10);
  return { cam: camAt(cp, cp.clone().add(d.clone().multiplyScalar(1000)), 7), clock, band: { y: .5, w: .25, aperK: 3, mix: .15 }, grade: { sat: 1.6 } };
}, []);
shot('M9', 63.5, 64.0, 'maghrib', (w, lt) => horns(w, lt, 18.14, { az: 275 }), [[0, 'call', { prayer: 'maghrib', d: 5 }]]);
shot('M10', 64.0, 64.5, 'maghrib', (w, lt) => {
  const s = st(lt, 8), p = boyStreetRun(w, s, 24, 27, .5);
  return { cam: camAt(V(p.x + 3.2, 1.3, p.z - .5), p, 30), clock: 18.15, az: 265, ao: .4, band: { follow: p, w: .1, aperK: 8 } };
}, [[0, 'step', { v: .7 }], [.25, 'step', { v: .7 }]]);
const momShot = (T0, camF, o = {}) => (w, lt) => {
  momM(w, T0 + lt); w.mom.setFace(o.face || E_PRAY);
  const h = headOf(w.mom), c = camF(h);
  return { cam: c, clock: 18.16, az: 280, ao: .6, band: { follow: o.follow ? o.follow(w) : h, w: .12, aperK: 3.5 } };
};
shot('M11', 64.5, 65.0, 'maghrib', momShot(64.5, h => camAt(h.clone().add(V(1.5, -.25, -.4)), h.clone().add(V(0, -.2, 0)), 30)), [[.0, 'cloth', { v: .35 }]]);
shot('M12', 65.0, 65.5, 'maghrib', (w, lt) => {
  const s = st(lt, 8), u = s / .5, x = lerp(30, 33.5, u), y = Math.sin(u * Math.PI) * .7;
  show(w, w.boy, { ...P(w.boy.D, 'stand'), hipL: 1.2, kneeL: 1.3, hipR: -.5, kneeR: .6, flexL: 1.4, flexR: -.4, lean: .3, x, y: y + .0, z: 20, yaw: Math.PI / 2, ground: 0, lift: .62 }, { brow: -.8, open: 1, mouthOpen: .3, smile: -.3 });
  return { cam: camAt(V(31.8, .25, 22.6), V(31.8, .9, 20), 34), clock: 18.17, az: 260, ao: .4, band: { follow: V(x, .8, 20), w: .14, aperK: 8 } };
}, [[.375, 'land', { v: .8 }]]);
shot('M13', 65.5, 66.0, 'maghrib', momShot(65.5, h => camAt(V(MX + .45, Hh + 1.0, MZ + 3.0), V(MX + .3, Hh + .8, MZ), 38), { follow: w => V(MX + .3, Hh + .75, MZ) }), [[0, 'cloth', { v: .35 }]]);
shot('M14', 66.0, 66.5, 'maghrib', (w, lt) => {
  const k = V(KITE_SNAG.x, KITE_SNAG.y - .25, KITE_SNAG.z);
  w.kite.set(k, [-.2 + Math.sin(lt * 9) * .1, .3, 2.4 + Math.sin(lt * 7) * .15], lt * 3, { crumple: .35 });
  return { cam: camAt(k.clone().add(V(-1.4, -1.6, 3.2)), k, 30), clock: 18.18, az: 265, band: { follow: k, w: .12, aperK: 6 } };
}, [[0, 'twang', { v: .8 }]]);
shot('M15', 66.5, 67.0, 'maghrib', momShot(66.5, h => camAt(V(MX + .5, Hh + .9, MZ + 3.0), V(MX + .35, Hh + .65, MZ), 38), { follow: w => V(MX + .35, Hh + .45, MZ) }), [[.3, 'cloth', { v: .4 }]]);
// the ladder against the sunset roof
function boyLadder(w, s, up = 1) {
  const L = w.ladder.position, y = lerp(.4, 5.0, clamp(s)) * up;
  const ph = s * 14;
  show(w, w.boy, { ...P(w.boy.D, 'stand'), x: L.x - .38 + y * .17 * 0, y, z: L.z, yaw: Math.PI / 2, ground: 0, lift: .66, hipL: .9 + Math.sin(ph) * .5, kneeL: 1.4 + Math.sin(ph) * .4, hipR: .9 - Math.sin(ph) * .5, kneeR: 1.4 - Math.sin(ph) * .4, flexL: 2.3 + Math.sin(ph) * .4, flexR: 2.3 - Math.sin(ph) * .4, elbL: .9, elbR: .9, lean: .15 }, { brow: -.6, squeeze: 0, open: .8, smile: -.6, mouthOpen: .2, knit: .8, sweat: .6 });
}
shot('M16', 67.0, 68.0, 'maghrib', (w, lt) => {
  const s = st(lt, 8); boyLadder(w, .35 + s * .35);
  const h = headOf(w.boy);
  return { cam: shake(camAt(h.clone().add(V(-.9, .1, .95)), h.clone().add(V(0, -.1, 0)), 28), lt, .01, 9), clock: 18.19, az: 250, ao: .6, band: { follow: h, w: .12, aperK: 3 } };
}, [[0, 'ladder', { v: .7 }], [.25, 'ladder', { v: .6 }], [.5, 'ladder', { v: .7 }], [.75, 'ladder', { v: .6 }], [.1, 'effort', { v: .7 }]]);
shot('M17', 68.0, 68.5, 'maghrib', momShot(68.0, h => camAt(V(MX + 1.6, Hh + .7, MZ + 2.1), V(MX + .3, Hh + .4, MZ), 30), { follow: w => V(MX + .3, Hh + .4, MZ) }), [[.1, 'cloth', { v: .3 }]]);
// on the sunset roof, reaching for the tail
const SR = SNAG_ROOF;
function boyReach(w, lt, grab = 0) {
  show(w, w.boy, { ...P(w.boy.D, 'reach'), x: 51.0, y: SR.h + .01, z: SR.z1 - .45, yaw: 0, lean: .2, headP: -.8 }, { brow: -.6, open: .9, smile: -.4, mouthOpen: .25, knit: .7 });
  const k = V(KITE_SNAG.x, KITE_SNAG.y - .25, KITE_SNAG.z); w.kite.set(k, [-.2 + Math.sin(lt * 9) * .1, .3, 2.4 + Math.sin(lt * 7) * .15], 2 + lt * 3, { crumple: .35 });
  const h = handPt(w, w.boy, 'R', [0, -.07, 0]);
  return h;
}
shot('M18', 68.5, 69.0, 'maghrib', (w, lt) => {
  const h = boyReach(w, lt); w.boy.arms.R.hand.fingers.scale.y = 1.1; const kk = V(KITE_SNAG.x, KITE_SNAG.y - .6, KITE_SNAG.z), mm = h.clone().lerp(kk, .5);
  return { cam: camAt(mm.clone().add(V(1.3, -.6, 1.9)), mm, 30, { near: .02 }), clock: 18.2, az: 250, ao: .5, band: { follow: h, w: .1, aperK: 3 } };
}, [[0, 'effort', { v: .8 }]]);
shot('M19', 69.0, 69.5, 'maghrib', (w, lt) => {
  momM(w, 69.0 + lt); w.mom.setFace({ open: lerp(.3, 0, eo(seg(lt, .05, .35))), closedArc: 1, smile: lerp(.12, .34, seg(lt, .1, .4)), brow: -.05 });
  const h = headOf(w.mom);
  return { cam: camAt(h.clone().add(V(.5, -.03, -.3)), h.clone().add(V(0, -.02, 0)), 24, { near: .02 }), clock: 18.21, az: 280, ao: .6, band: { follow: h, w: .1, aperK: 1.5 }, grade: { warm: .45 } };
}, [[.05, 'bell', { v: .5 }]]);
shot('M20', 69.5, 70.0, 'maghrib', (w, lt) => {
  const h = boyReach(w, lt); const g = eo(seg(lt, .1, .25)); w.boy.arms.R.hand.fingers.scale.y = lerp(1.1, .55, g); const kk = V(KITE_SNAG.x, KITE_SNAG.y - .6, KITE_SNAG.z), mm = h.clone().lerp(kk, .5);
  return { cam: camAt(mm.clone().add(V(1.3, -.6, 1.9)), mm, 30, { near: .02 }), clock: 18.22, az: 250, ao: .5, band: { follow: h, w: .1, aperK: 3 } };
}, [[.12, 'grab', { v: .8 }]]);
shot('M21', 70.0, 70.5, 'maghrib', (w, lt) => {
  momM(w, 72); w.mom.setFace(E_PEACE); tasbihWrist(w, w.tasbih, w.mom, 'R');
  const hd = handPt(w, w.mom, 'R', [0, .02, 0]); w.knot.visible = true; w.knot.material.color.set('#e6dcc0'); w.knot.position.copy(w.tasbih.im ? hd.clone().add(V(0, .015, .02)) : hd); w.knot.scale.setScalar(1.4);
  return { cam: camAt(hd.clone().add(V(.18, .1, -.2)), hd, 26, { near: .01 }), clock: 18.23, az: 280, ao: .6, band: { follow: hd, w: .08, aperK: 2.5 } };
}, []);
shot('M22', 70.5, 72.0, 'maghrib', (w, lt) => {
  const u = eo(seg(lt, 0, .3));
  show(w, w.boy, { ...P(w.boy.D, 'holdUp'), x: 51.0, y: SR.h + .01, z: SR.z1 - .6, yaw: -2.6, flexR: lerp(1.2, 2.95, u), flexL: lerp(.6, 2.7, u) }, { smile: 1, mouthOpen: .55, cheekUp: .9, open: .85, lookY: -.6 });
  const h = handPt(w, w.boy, 'R', [0, -.06, 0]); w.kite.set(h.clone().add(V(0, .35, 0)), [0, -2.6, 0], lt * 3, { crumple: .25 });
  const c = V(51.0, SR.h + 1.0, SR.z1 - .6);
  return { cam: camAt(c.clone().add(V(1.5, -.85, -2.6)), c.clone().add(V(0, .35, 0)), 30), clock: 18.26, az: 250, ao: .5, band: { follow: c, w: .14, aperK: 4 }, grade: { warm: .5, sat: 1.6 } };
}, [[0, 'whoosh', { v: .5 }]]);
shot('M23', 72.0, 74.0, 'maghrib', (w, lt) => {
  const s = st(lt, 8), clock = 18.35 + s * .45;
  w.crowd.set(walkers(.05 + s * .25, { t: s * 30, only: 160 }));
  return { cam: orbit(V(-5, 5, 12), 150, 205 - lt * 2, 40, 30), clock, band: { follow: V(0, Hh, 0), w: .06, aperK: 45 } };
}, [...[...Array(16)].map((_, i) => [i * .125, 'lightOn', { v: .4 + hash(i) * .4, n: i }]), [0, 'tl', { d: 2 }]]);

// ===================== ISHA (74–98) =====================
shot('I1', 74.0, 75.0, 'isha', (w, lt) => {
  const N = MOSQUE.min, c0 = V(N.x, N.bal + 2, N.z);
  w.town.lampM.emissiveIntensity = lt > .2 ? 3 : 0;
  return { cam: orbit(c0, 26, 200, 8, 30), clock: 19.5, az: 250, band: { follow: c0, w: .1, aperK: 20 } };
}, [[.2, 'click', { v: .6 }], [.1, 'call', { prayer: 'isha', d: 6 }]]);
function boyOnSnagRoof(w, face, o = {}) {
  show(w, w.boy, { ...P(w.boy.D, 'stand'), x: 50.5, y: SR.h + .01, z: SR.z1 - .9, yaw: -Math.PI / 2 - .15, flexR: .55, elbR: 1.0, gripR: 1, headP: -.05, ...(o.pose || {}) }, face);
  const h = handPt(w, w.boy, 'R', [0, -.06, .03]); w.kite.set(h, [.1, -1.6, 1.7], 1, { crumple: .3, scale: .7 });
}
shot('I2', 75.0, 76.0, 'isha', (w, lt) => {
  boyOnSnagRoof(w, { smile: .7, cheekUp: .5, open: .95, lookX: .1 });
  const h = headOf(w.boy);
  return { cam: camAt(h.clone().add(V(-1.0, -.05, .45)), h, 24), clock: 19.6, az: 250, ao: .6, band: { follow: h, w: .12, aperK: 3 } };
}, []);
shot('I3', 76.0, 78.0, 'isha', (w, lt) => {
  w.roof.bulbPivot.rotation.z = Math.sin(lt * 2.4) * .08; mats(w, 1, 1);
  const tg = V(4.4, Hh + 1.0, 0);
  return { cam: camAt(V(50.5, SR.h + 1.3, SR.z1 - 1.2), tg, lerp(9, 7, lt / 2)), clock: 19.65, band: { follow: tg, w: .06, aperK: 30 } };
}, [[0, 'bulbHum', { d: 2, v: .3 }]]);
shot('I4', 78.0, 78.5, 'isha', (w, lt) => {
  boyOnSnagRoof(w, { smile: lerp(.6, -.25, eo(lt / .4)), brow: lerp(.1, .85, lt / .4), open: 1.05, cheekUp: 0 });
  const h = headOf(w.boy);
  return { cam: camAt(h.clone().add(V(-.7, -.03, .3)), h, 22), clock: 19.66, az: 250, ao: .6, band: { follow: h, w: .12, aperK: 2.5 } };
}, []);
shot('I5', 78.5, 79.0, 'isha', (w, lt) => {
  w.roof.bulbPivot.rotation.z = Math.sin(lt * 5) * .22; w.roof.bulbPivot.rotation.x = Math.cos(lt * 4) * .08;
  const b = w.roof.bulbPivot.localToWorld(V(0, -.3, 0));
  return { cam: camAt(b.clone().add(V(.6, -.25, .5)), b, 30), clock: 19.7, ao: .4, band: { follow: b, w: .1, aperK: 5 } };
}, [[0, 'creak', { v: .5 }]]);
// the run home, accelerating
const RUN = [
  ['feetLadder', .5], ['street', .5], ['face', .5], ['kite', .5], ['feet', .375], ['street2', .375], ['sdoor', .375], ['face2', .375],
  ['feet', .25], ['eyes', .25], ['kite', .25], ['town', .25], ['feet', .125], ['face', .125], ['bulb', .125], ['black', .125]];
{
  let t = 79.0;
  RUN.forEach(([k, d], i) => {
    const t0 = t; t += d;
    shot('I6' + String.fromCharCode(97 + i), t0, t, 'isha', (w, lt) => {
      const s = st(lt, 12), T = t0 - 79 + s;
      const c = { clock: 19.75, lampsOn: 1, ao: .5 };
      if (k === 'black') return { ...black(), clock: 19.8 };
      if (k === 'feetLadder') { boyLadder(w, 1 - (s / d), 1); const f = w.jointWorld(w.boy, 'footL'); return { ...c, cam: camAt(f.clone().add(V(-.9, .1, .7)), f, 30), band: { follow: f, w: .1, aperK: 4 } }; }
      if (k === 'street') { const r = boyRun(w, 1 + T, { x0: 40, kite: 1 }); const p = V(r.x, .9, r.z); return { ...c, cam: orbit(p, 34, 75, 36, 30), band: { follow: p, w: .08, aperK: 30 } }; }
      if (k === 'street2') { const r = boyRun(w, 3.5 + T, { x0: 22, kite: 1 }); const p = V(r.x, .9, r.z); return { ...c, cam: camAt(V(r.x - 4.5, 1.4, r.z + 1.2), p, 32), band: { follow: p, w: .1, aperK: 6 } }; }
      if (k === 'face' || k === 'face2') { const r = boyRun(w, 2 + T, { x0: 30, kite: 1 }); const h = headOf(w.boy); w.flick.position.set(h.x - .5, h.y + .6, h.z + .4); w.flick.intensity = 2 + 4 * hash(Math.floor(T * 12)); return { ...c, cam: shake(camAt(h.clone().add(k === 'face' ? V(-.95, .02, .12) : V(-.6, .1, -.6)), h, 24), lt, .015, i), band: { follow: h, w: .1, aperK: 3 } }; }
      if (k === 'kite') { const r = boyRun(w, 2.4 + T, { x0: 30, kite: 1 }); const h = handPt(w, w.boy, 'R', [0, -.06, .03]); return { ...c, cam: camAt(h.clone().add(V(-.15, .12, .5)), h, 28, { near: .02 }), band: { follow: h, w: .08, aperK: 6 } }; }
      if (k === 'feet') { const r = boyRun(w, 3 + T, { x0: 25, kite: 1 }); return { ...c, cam: camAt(V(r.x - .35, .16, r.z + 1.25), V(r.x - .2, .12, r.z), 30, { near: .03 }), band: { follow: V(r.x, .1, r.z), w: .06, aperK: 8 } }; }
      if (k === 'lot') { const u = s / d; show(w, w.boy, { ...P(w.boy.D, 'stand'), ...gait(T * 10.5, 1), x: lerp(18, 9, u), y: 0, z: lerp(10, 3, u), yaw: -2.2 }); return { ...c, cam: topDown(V(14, 0, 4), 30, 30, V(0, 0, -1)), band: { follow: w.boy.root.position.clone(), w: .08, aperK: 30 } }; }
      if (k === 'sdoor') { w.roof.sdPivot.rotation.y = -eo(clamp(s / .1)) * 1.8; w.roof.sdwell.material.color.set('#b07a40'); show(w, w.boy, { ...P(w.boy.D, 'stand'), ...gait(T * 10.5, 1), x: 0, y: 0, z: HOME.z1 + .8 - s * 3, yaw: Math.PI }); return { ...c, cam: camAt(V(1.8, .5, 8.5), V(0, 1.1, 5), 32), band: { follow: V(0, 1, 5.2), w: .12, aperK: 8 } }; }
      if (k === 'eyes') { const r = boyRun(w, 2 + T, { x0: 30, kite: 1, face: { open: 1.32, brow: 1.1, mouthOpen: .5, smile: -.6, pupil: .6, sweat: .7 } }); const h = headOf(w.boy); return { ...c, cam: camAt(h.clone().add(V(-.32, .01, .03)), h.clone().add(V(0, .008, 0)), 18, { near: .01 }), band: { follow: h, w: .08, aperK: 2 } }; }
      if (k === 'town') { mats(w, 1, 1); momMat(w, [[0, 'sujud', .1]], 1); return { ...c, cam: topDown(V(0, 0, 0), 160 - T * 20, 22), band: { follow: V(.2, Hh, 1.2), w: .05, aperK: 45 } }; }
      if (k === 'bulb') { w.roof.bulbPivot.rotation.z = Math.sin(T * 5) * .22; const b = w.roof.bulbPivot.localToWorld(V(0, -.3, 0)); return { ...c, cam: camAt(b.clone().add(V(.5, -.2, .45)), b, 30), band: { follow: b, w: .1, aperK: 5 } }; }
    }, k === 'black' ? [] : [[0, 'step', { v: .9 }], [0, 'hit', { v: .5 + i * .03 }]]);
  });
}
shot('I7', 84.0, 84.5, 'isha', (w, lt) => {
  doorBang(w, lt - .03); mats(w, 1, 1); momMat(w, [[0, 'sujud', .1]], 1); w.mom.setFace(E_PEACE);
  if (lt > .14) { const p = { ...P(w.boy.D, 'stand'), ...gait(2.6, .6), x: -3.72, y: Hh, z: -2.55 + (lt - .14) * 1.2, yaw: 0, flexR: .9, elbR: 1.3, gripR: 1 }; show(w, w.boy, p, { open: 1.25, brow: 1, mouthOpen: .5, smile: -.5 }); }
  return { cam: camAt(V(-3.25, Hh + .22, -.6), V(-3.72, Hh + 1.05, -2.4), 34, { near: .03 }), clock: 19.85, ao: .5, band: { follow: V(-3.7, Hh + 1, -2.4), w: .12, aperK: 12 } };
}, [[.03, 'door', { v: 1 }]]);
// the speed drop: everything ×1 from here
shot('I8', 84.5, 86.5, 'isha', (w, lt) => {
  roofNight(w, lt + 2, { step: eo(seg(lt, 0, .6)) * .35 });
  const c = orbit(V(-.9, Hh + .4, .2), lerp(23, 19, eio(lt / 2)), 218, 42, 24);
  return { cam: c, clock: 19.9, band: { follow: V(-1.1, Hh + .3, .4), w: lerp(.07, .05, lt / 2), aperK: 40 } };
}, [[0, 'tapeStop', { v: 1 }], [0, 'bulbHum', { d: 7.5, v: .5 }], [.3, 'cricket', { d: 7 }], [.2, 'pantSlow', { d: 1.6, v: .7 }]]);
shot('I9', 86.5, 87.5, 'isha', (w, lt) => {
  const u = eo(seg(lt, .1, .55));
  roofNight(w, lt + 4, { step: .35, face: { smile: lerp(0, .65, u), cheekUp: u * .5, open: .95, brow: lerp(.4, 0, u), lookY: .4 } });
  const b = w.boy; const p = { ...P(b.D, 'stand'), x: -3.62, y: FY, z: -1.5, yaw: .55, flexR: lerp(.35, 1.9, u), elbR: lerp(1.1, .6, u), gripR: 1, headP: .3, headY: -.2 }; show(w, b, p);
  const h = handPt(w, b, 'R', [0, -.06, .03]); w.kite.set(h.clone().add(V(0, .1, 0)), [.2, .3, 1.6], 3, { crumple: .7, scale: .6 });
  const hd = headOf(b);
  return { cam: camAt(hd.clone().add(V(.55, -.02, .5)), hd.clone().add(V(0, -.05, 0)), 28), clock: 19.9, ao: .6, band: { follow: hd, w: .12, aperK: 2.5 } };
}, [[.15, 'breath', { who: 'boy', v: .6 }]]);
shot('I10', 87.5, 88.5, 'isha', (w, lt) => {
  roofNight(w, lt + 5, { step: .35 });
  const c0 = V(MX + .2, Hh + .45, MZ);
  return { cam: camAt(V(-1.9, Hh + .28, MZ + 1.25), c0, 28), clock: 19.9, ao: .6, band: { follow: c0, w: .1, aperK: 4 } };
}, []);
shot('I11', 88.5, 89.0, 'isha', (w, lt) => {
  roofNight(w, lt + 6, { step: .35, face: { smile: lerp(.6, -.2, eo(lt / .45)), brow: lerp(0, .75, lt / .45), open: 1.0, cheekUp: 0, lookY: .4 } });
  const b = w.boy; show(w, b, { ...P(b.D, 'stand'), x: -3.62, y: FY, z: -1.5, yaw: .55, flexR: lerp(1.9, .5, eo(lt / .5)), elbR: .9, gripR: 1, headP: .3, headY: -.2 });
  const hd = headOf(b);
  return { cam: camAt(hd.clone().add(V(.6, -.1, .5)), hd.clone().add(V(0, .03, 0)), 24), clock: 19.9, ao: .6, band: { follow: hd, w: .12, aperK: 2.5 } };
}, []);
// he kneels on his green mat beside her and touches her shoulder
const KNEEL = (w, lt, o = {}) => {
  mats(w, 1, 1); w.roof.bulbPivot.rotation.z = Math.sin((lt + 7) * 2.1) * .04;
  const walk = clamp(lt / .7), kneel = eio(seg(lt, .6, 1.1));
  let p;
  if (lt < .6) p = { ...P(w.boy.D, 'stand'), ...gait(lt * 9, .2), x: lerp(-1.3, BX, walk), y: FY, z: lerp(1.0, BZ, walk), yaw: lerp(1.2, Q, walk) };
  else p = { ...seq(w.boy.D, [[0, 'stand', .1], [0, 'jalsa', 1]], kneel), x: BX, y: FY, z: BZ, yaw: Q };
  const touch = seg(lt, 1.05, 1.4);
  if (touch > 0) { const sh = w.jointWorld(w.mom, 'chest', [-.12, -.02, -.05]); p.handL = toLocalW(w, w.boy, sh.add(V(0, .02 + (o.shake ? Math.sin(lt * 30) * .012 : 0), 0))); p.poleL = [1, .5, 0]; p.handRotL = [-1, 0, 0]; p.headY = .25; }
  show(w, w.boy, p, o.face || { open: 1, brow: .6, smile: -.1, lookX: .5 });
};
shot('I12', 89.0, 90.5, 'isha', (w, lt) => {
  momMat(w, [[0, 'sujud', .1]], 1); w.mom.setFace(E_PEACE); tasbihWrist(w, w.tasbih, w.mom, 'R');
  KNEEL(w, lt);
  w.kite.set(V(-1.6, Hh + .03, .6), [-Math.PI / 2, 0, .4], 0, { crumple: .6, scale: .6 });
  return { cam: topDown(V(-.3, Hh, 1.5), 5.8, 30, V(1, 0, 0)), clock: 19.92, band: { follow: V(-.1, Hh, 1.6), w: .12, aperK: 10 } };
}, [[.1, 'step', { v: .25 }], [.35, 'step', { v: .25 }], [.75, 'cloth', { v: .35 }]]);
shot('I13', 90.5, 91.0, 'isha', (w, lt) => {
  momMat(w, [[0, 'sujud', .1]], 1); w.mom.setFace(E_PEACE); tasbihWrist(w, w.tasbih, w.mom, 'R');
  KNEEL(w, 1.5 + lt, { shake: 1 });
  const hp = handPt(w, w.boy, 'L', [0, -.04, 0]);
  return { cam: camAt(hp.clone().add(V(.3, .2, .32)), hp, 28, { near: .02 }), clock: 19.92, ao: .6, band: { follow: hp, w: .09, aperK: 3 } };
}, [[.05, 'rustle', { v: .4 }], [.3, 'rustle', { v: .4 }]]);
// she tips onto her side
function momTip(w, u) {
  const p = seq(w.mom.D, [[0, 'sujud', .1]], 1, { x: MX, y: FY, z: MZ, yaw: Q });
  p.tip = -1.25 * eio(u); p.lean = lerp(2.18, 1.7, u); p.sujudTouch = 0; p.hipL = lerp(.12, .6, u); p.hipR = lerp(.12, .5, u); p.kneeL = lerp(1.69, 1.9, u); p.kneeR = lerp(1.69, 2.0, u);
  p.y = FY + lerp(0, -.05, u);
  show(w, w.mom, p, E_PEACE); return p;
}
shot('I14', 91.0, 92.0, 'isha', (w, lt) => {
  mats(w, 1, 1); momTip(w, eio(seg(lt, .05, .95)));
  KNEEL(w, 2.0, { face: { open: 1.1, brow: .9, smile: -.3, mouthOpen: .2 } }); w.boy.root.visible = true;
  const c0 = V(MX + .25, Hh + .35, MZ);
  return { cam: camAt(V(.9, Hh + .55, MZ - 1.9), c0, 30), clock: 19.92, ao: .6, band: { follow: c0, w: .12, aperK: 4 } };
}, [[.9, 'thud', { v: .5 }]]);
shot('I15', 92.0, 92.5, 'isha', (w, lt) => {
  mats(w, 1, 1); momTip(w, 1);
  const wrist = handPt(w, w.mom, 'R', [0, .01, 0]);
  if (lt < .05) tasbihWrist(w, w.tasbih, w.mom, 'R');
  else { const P2 = scatterBeads(BEAD0, lt - .05, SCAT).map(p => p.clone().sub(SNAP).add(wrist)); w.tasbih.setBeads(P2, {}); }
  KNEEL(w, 2.0, { face: { open: 1.2, brow: 1, smile: -.4, mouthOpen: .3 } }); w.boy.root.visible = false;
  return { cam: camAt(wrist.clone().add(V(.22, .14, .25)), wrist, 28, { near: .01 }), clock: 19.93, ao: .6, band: { follow: wrist, w: .08, aperK: 2.5 } };
}, [[.05, 'snap', { v: .9, soft: 1 }], [.08, 'beads', { v: .9 }]]);
shot('I16a', 92.5, 93.0, 'isha', (w, lt) => { const c = beadsInsert(w, .45 + lt, 0); return { cam: c, clock: 19.93, ao: .6, band: { follow: V(SNAP.x + .08, Hh + .01, SNAP.z + .15), w: .035, aperK: 16, mix: .45 }, grade: { expo: 1.25 } }; }, [[0, 'beadNotes', { d: 1.5 }]]);
shot('I16b', 93.0, 93.5, 'isha', (w, lt) => { const c = beadsInsert(w, .95 + lt, 1); return { cam: c, clock: 19.93, ao: .6, band: { follow: V(SNAP.x + .05, Hh + .01, SNAP.z + .4), w: .05, aperK: 12 }, grade: { expo: 1.25 } }; }, []);
shot('I16c', 93.5, 94.0, 'isha', (w, lt) => {
  mats(w, 1, 1); const P2 = scatterBeads(BEAD0, 2.0 + lt * .5, SCAT); const tgt = V(SNAP.x + .3, Hh + .0105, SNAP.z + .5);
  const u = eo(clamp(lt / .4)); P2[0] = tgt.clone().add(V(-.03 * (1 - u), 0, -.02 * (1 - u))); w.tasbih2.setBeads(P2, {});
  return { cam: camAt(tgt.clone().add(V(.09, .05, .08)), tgt, 22, { near: .005 }), clock: 19.93, ao: .6, band: { follow: tgt, w: .05, aperK: 3 }, grade: { expo: 1.25 } };
}, [[.35, 'bead', { v: .4 }]]);
shot('I17', 94.0, 95.0, 'isha', (w, lt) => {
  mats(w, 1, 1); momTip(w, 1); KNEEL(w, 2.0, { face: { open: lerp(1.3, .9, seg(lt, .6, 1)), brow: 1.1, mouthOpen: lerp(.35, .5, seg(lt, .6, 1)), smile: -.6, pupil: .6, drop: seg(lt, .15, .95), tear: seg(lt, .4, 1) * .6, red: seg(lt, .4, 1) } });
  const h = headOf(w.boy), yaw = w.boy.root.rotation.y + w.boy.head.rotation.y, f = V(Math.sin(yaw), 0, Math.cos(yaw));
  return { cam: camAt(h.clone().add(f.clone().multiplyScalar(.34)).add(V(0, -.09, 0)), h.clone().add(V(0, -.02, 0)), 22, { near: .01 }), clock: 19.93, ao: .6, band: { follow: h, w: .08, aperK: 2 } };
}, [[.65, 'sob', { v: .8 }]]);
shot('I18', 95.0, 98.0, 'isha', (w, lt) => {
  mats(w, 1, 1); momTip(w, 1); KNEEL(w, 2.0, { face: { open: .3, brow: 1, smile: -.7, tear: 1, red: 1 } });
  const sP = scatterBeads(BEAD0, 4, SCAT); w.tasbih2.setBeads(sP, {});
  const u = lt / 3, h = 4 * Math.pow(70, eio(u));
  return { cam: topDown(V(.0, Hh, 1.6), h, 30, V(1, 0, 0)), clock: 19.95, band: { follow: V(-.1, Hh, 1.6), w: lerp(.12, .05, u), aperK: lerp(10, 45, u) } };
}, [[0, 'chord', { d: 3 }], [.4, 'sob', { v: .5 }], [1.6, 'sob', { v: .35 }]]);

// ===================== EPILOGUE (98–121.5): the next dawn =====================
const CLK_E = 5.32;
function boyOnHerMattress(w, face) {
  const M = ROOF.mattress; w.roof.mblanket.visible = true;
  show(w, w.boy, P(w.boy.D, 'lie', { x: (M.x0 + M.x1) / 2, y: Hh + .12, z: -.95, yaw: 0, lift: .08, headY: -.35, headP: -.1 }), face);
}
shot('E1', 98.0, 99.5, 'epilogue', (w, lt) => {
  boyOnHerMattress(w, { open: lt > .9 && lt < 1.05 ? 0 : .82, closedArc: -1, red: .7, brow: .55, smile: -.15, lookY: -.3 });
  const h = headOf(w.boy);
  return { cam: camAt(h.clone().add(V(-.03, .34, .04)), h, 20, { near: .01, up: V(0, 0, -1) }), clock: CLK_E, az: 95, ao: .6, band: { follow: h, w: .09, aperK: 2 }, grade: { expo: 1.15 } };
}, [[.4, 'rooster', { v: .35 }]]);
shot('E2', 99.5, 100.0, 'epilogue', (w, lt) => {
  boyOnHerMattress(w, { open: .8, red: .6, brow: .4 });
  w.clock.set(5.33, lt > .2 && lt < .26 ? .01 : 0);
  const top = V(ROOF.clock.x - .05, Hh + .3 + .17 * ACT, ROOF.clock.z + .02);
  const hand = lt < .15 ? top.clone().add(V(-.05, .25 - lt * 1.6, .02)) : top.clone().add(V(-.0, .005, .0));
  const c0 = V(ROOF.clock.x - .05, Hh + .38, ROOF.clock.z + .02);
  // his hand reaching from the mattress
  w.boy.root.visible = true; const p = P(w.boy.D, 'lie', { x: -4.12, y: Hh + .12, z: -.95, yaw: 0, lift: .08, headY: -.35, handR: toLocalW(w, w.boy, hand), poleR: [-1, 0, 1] }); w.pose(w.boy, p);
  return { cam: camAt(c0.clone().add(V(.28, .03, .3)), c0, 30, { near: .02 }), clock: CLK_E + .01, az: 100, ao: .6, band: { follow: c0, w: .06, aperK: 10 } };
}, [[.2, 'clack', { v: .4 }]]);
shot('E3a', 100.0, 100.75, 'epilogue', wuduShot('boy', 'tap', { clock: 5.36, az: 105, tw: .5 }), [[.1, 'squeak', { v: .4 }], [.3, 'water', { d: 2.4 }]]);
shot('E3b', 100.75, 101.5, 'epilogue', wuduShot('boy', 'hands', { clock: 5.37, az: 105 }), [[.1, 'splash', { v: .4 }]]);
shot('E3c', 101.5, 102.25, 'epilogue', wuduShot('boy', 'arm', { clock: 5.38, az: 105 }), [[.1, 'splash', { v: .35 }]]);
shot('E3d', 102.25, 103.0, 'epilogue', wuduShot('boy', 'feet', { clock: 5.39, az: 105 }), [[.2, 'drip', { v: .4 }]]);
shot('E4', 103.0, 104.0, 'epilogue', (w, lt) => {
  const um = eo(seg(lt, .02, .45)), ub = eo(seg(lt, .5, .95)); mats(w, um, ub);
  show(w, w.boy, { ...P(w.boy.D, 'crouch'), x: -.6, y: FY, z: lerp(1.15, 2.05, seg(lt, .4, .55)), yaw: Q, handL: [.1, .1, .3], handR: [-.1, .1, .3], poleL: [1, 1, -.3], poleR: [-1, 1, -.3] }, { open: .5, lookY: .8, red: .4 });
  return { cam: topDown(V(.05, Hh, 1.6), 3.6, 32, V(1, 0, 0)), clock: 5.4, az: 100, ao: .5, band: { follow: V(.1, Hh, 1.6), w: .2, aperK: 4 } };
}, [[.02, 'mat', { v: .7 }], [.5, 'mat', { v: .5 }]]);
// the re-strung tasbih (fewer beads) on the red mat
function shortTasbih(w, o = {}) {
  const c = V(MX + .95, Hh + .012, MZ - .05), n = 24;
  return w.tasbih2.loop(u => { const th = u * Math.PI * 2; return c.clone().add(V(Math.cos(th) * .07, 0, Math.sin(th) * .045)); }, { n });
}
shot('E5', 104.0, 105.0, 'epilogue', (w, lt) => {
  mats(w, 1, 1); shortTasbih(w);
  const c = V(MX + .95, Hh + .012, MZ - .05);
  const out = eo(seg(lt, .3, .9));
  show(w, w.boy, { ...P(w.boy.D, 'crouch'), x: MX + .35, y: FY, z: MZ, yaw: Q, handR: toLocalW(w, w.boy, c.clone().add(V(-out * .3, .03 + out * .2, 0))), poleR: [-1, 1, 0], handRotR: [-1.4, 0, 0] });
  return { cam: topDown(c, .9, 30, V(1, 0, 0)), clock: 5.41, az: 100, ao: .6, band: { follow: c, w: .14, aperK: 2 } };
}, [[.1, 'bead', { v: .35 }]]);
const R_EPI = [[0, 'qiyam', .1], [.55, 'takbir', .55], [1.6, 'qiyam', .5]];
shot('E6', 105.0, 107.0, 'epilogue', (w, lt) => {
  mats(w, 1, 1); shortTasbih(w);
  boyMat(w, R_EPI, lt); w.boy.setFace({ ...E_PRAY, red: .4 });
  return { cam: topDown(V(-.1, Hh, -.9), 12, 30, V(1, 0, 0)), clock: 5.45, az: 105, band: { follow: V(BX, Hh, BZ), w: .1, aperK: 18 } };
}, [[.2, 'call', { prayer: 'fajr2', d: 6 }], [.55, 'cloth', { v: .25 }]]);
shot('E7', 107.0, 108.0, 'epilogue', (w, lt) => {
  mats(w, 1, 1); boyMat(w, [[0, 'qiyam', .1], [.05, 'takbir', .4], [.65, 'qiyam', .35]], lt); w.boy.setFace({ open: 0, closedArc: 1, smile: .05, brow: .3, red: .35 });
  const h = headOf(w.boy);
  return { cam: camAt(h.clone().add(V(.95, -.05, .12)), h.clone().add(V(0, -.05, 0)), 26), clock: 5.5, az: 100, ao: .6, band: { follow: h, w: .14, aperK: 2.5 } };
}, [[.1, 'breath', { who: 'boy', v: .4 }]]);
const R_EPI2 = [[0, 'qiyam', .1], [.05, 'ruku', .7], [.9, 'itidal', .5], [1.25, 'sujud', .7]];
shot('E8', 108.0, 110.0, 'epilogue', (w, lt) => {
  mats(w, 1, 1); shortTasbih(w);
  boyMat(w, R_EPI2, lt); w.boy.setFace(E_PRAY);
  const s = st(lt, 8); w.crowd.set(walkers(.25 + s * .3, { t: s * 30 }));
  return { cam: topDown(V(0, Hh, 1.0), lerp(34, 40, lt / 2), 30, V(1, 0, 0)), clock: 5.6, az: 100, band: { follow: V(BX, Hh, BZ), w: .08, aperK: 30 } };
}, [[.1, 'cloth', { v: .25 }], [1.3, 'cloth', { v: .25 }]]);
shot('E9', 110.0, 111.0, 'epilogue', (w, lt) => {
  mats(w, 1, 1); boyMat(w, [[0, 'jalsa', .1], [0, 'sujud', .5]], lt + .1); w.boy.setFace({ open: 0, closedArc: 1, smile: .1 });
  return { cam: camAt(V(BX + 1.6, Hh + .28, BZ - 1.25), V(BX + .5, Hh + .15, BZ), 30, { near: .02 }), clock: 5.7, az: 100, ao: .6, band: { follow: V(.35, Hh + .07, BZ), w: .09, aperK: 4 } };
}, [[.45, 'thud', { v: .2 }]]);
shot('E10', 111.0, 112.5, 'epilogue', (w, lt) => {
  mats(w, 1, 1); boyMat(w, [[0, 'tash', .1]], 1, { handRotR: [-.35, 0, 0] }); w.boy.setFace({ open: .3, lookY: .6, smile: .1 });
  const h = handPt(w, w.boy, 'R', [0, -.06, 0]);
  return { cam: camAt(h.clone().add(V(.3, .07, .14)), h.clone().add(V(0, .04, 0)), 24, { near: .02 }), clock: 6.18 + lt * .03, az: 92, ao: .5, band: { follow: h, w: .1, aperK: 3 }, grade: { warm: .55, sat: 1.55 } };
}, [[.2, 'theme', { v: .6 }]]);
shot('E11', 112.5, 113.5, 'epilogue', (w, lt) => {
  mats(w, 1, 1); boyMat(w, [[0, 'dhikr', .1]], 1); w.boy.setFace({ open: .5, lookY: .8, smile: .2, red: .3 });
  const sh = lt > .5 ? 1 : 0; tasbihHang(w, w.tasbih2, w.boy, 'R', sh + eo(seg(lt, .45, .55)) * 0, { n: 24 });
  const h = handPt(w, w.boy, 'R', [0, -.06, .02]);
  return { cam: camAt(h.clone().add(V(.2, .04, .22)), h.clone().add(V(0, -.04, 0)), 26, { near: .02 }), clock: 6.22, az: 95, ao: .6, band: { follow: h, w: .08, aperK: 2.5 }, grade: { warm: .5 } };
}, [[.5, 'bead', { v: .6 }]]);
shot('E12', 113.5, 120.0, 'epilogue', (w, lt) => {
  mats(w, 1, 1); shortTasbih(w);
  boyMat(w, [[0, 'dhikr', .1], [2.0, 'sujud', 1.2]], lt); w.boy.setFace({ open: .4, lookY: .8, smile: .15 });
  w.crowd.set(walkers(.55 + lt * .02, { t: lt, mill: 2 }));
  const u = eio(clamp(lt / 6.5)), un = eio(seg(lt, 2.2, 6.2));
  const c0 = V(lerp(-.1, -25, u), lerp(Hh + .3, 5, u), lerp(1.6, 10, u));
  const c = orbit(c0, lerp(5, 230, Math.pow(u, 1.6)), lerp(250, 300, u), lerp(40, 38, u), lerp(30, 34, u));
  return { cam: c, clock: 6.28 + lt * .008, az: 95, band: { follow: V(-.1, Hh, 1.6), w: lerp(.1, .7, un), mix: lerp(.6, 0, un), aperK: lerp(8, .3, un) }, grade: { warm: .4 } };
}, [[0, 'musicBox', { d: 6.5 }], [.5, 'birds', { d: 6 }]]);
shot('E13', 120.0, 121.5, 'epilogue', black, [[.6, 'bead', { v: .55 }]]);

SH.sort((a, b) => a.t0 - b.t0);
export const SHOTS = SH;
export const DUR = 121.5;
export const SECTIONS = [
  { id: 'hook', t0: 0, t1: 8 }, { id: 'fajr', t0: 8, t1: 24 }, { id: 'dhuhr', t0: 24, t1: 42 }, { id: 'asr', t0: 42, t1: 58 },
  { id: 'maghrib', t0: 58, t1: 74 }, { id: 'isha', t0: 74, t1: 98 }, { id: 'epilogue', t0: 98, t1: 121.5 },
];
export const EV = EVL.sort((a, b) => a.t - b.t);
// render range: ?shot=F11 | ?scene=asr | ?from=10&to=20 (seconds) | whole film
export function rangeFor(QS) {
  if (QS.has('shot')) { const s = SH.find(x => x.id === QS.get('shot')); if (s) return { t0: s.t0, t1: s.t1, id: s.id }; }
  if (QS.has('scene')) { const s = SECTIONS.find(x => x.id === QS.get('scene')); if (s) return { t0: s.t0, t1: s.t1, id: s.id }; }
  if (QS.has('from') || QS.has('to')) return { t0: +(QS.get('from') || 0), t1: +(QS.get('to') || DUR), id: 'range' };
  return { t0: 0, t1: DUR, id: 'film' };
}
