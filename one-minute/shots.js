// ONE MINUTE — the cut. Every shot is its own little stop-motion set-up: run(lt, u, la, f) poses the world for local time lt
// (u = 0…1 through the shot, la = local time stepped on twos for acting, f = global 24 fps frame).
// Times follow TREATMENT.md: a 120 BPM grid (beat 0.5 s); the wall clock ticks every second.
import { P as POSE, mix, walkPose, FACES } from './actors.js';
import { L, FLOOR } from './set.js';
import { clamp, lerp, seg, ss, eio, eo, ei, hash, mulberry } from '/core/lib.js';

const PI = Math.PI, D = PI / 180;
export const DUR = 154;
export const SCENES = { cold: [0, 6], fajr: [6, 34], dhuhr: [34, 52], asr: [52, 68], maghrib: [68, 110], isha: [110, 132], dawn: [132, 154] };
const sceneOf = t => Object.keys(SCENES).find(k => t >= SCENES[k][0] - 1e-6 && t < SCENES[k][1] - 1e-6) ?? 'dawn';

export function SHOTS(ctx) {
  const { V, boy, mom, f1, f2, props: PR, set, camera } = ctx;
  const list = [];
  const S = (t0, t1, name, run, o = {}) => list.push({ n: list.length + 1, t0, t1, scene: sceneOf(t0), name, run, moving: !!o.moving, black: !!o.black, ev: o.ev || [] });

  // ── helpers ──
  const pz = (name, o = {}) => ({ ...POSE.stand(), ...(name ? POSE[name]() : {}), ...o });
  const seq = (t, keys, tr = .3) => {
    if (t <= keys[0][0]) return keys[0][1];
    for (let i = 0; i < keys.length - 1; i++) { const [, A] = keys[i], [tb, B] = keys[i + 1]; if (t < tb) return mix(A, B, ss(seg(t, tb - tr, tb))); }
    return keys[keys.length - 1][1];
  };
  const blink = (face, la, seed = 0) => { const k = Math.floor(la * 12 + 1e-6); return hash(k * 1.37 + seed * 9.1) < .04 ? { ...(typeof face === 'string' ? FACES[face] : face), eye: 0, happyEye: 0 } : face; };
  const fwd = ry => V(Math.sin(ry), 0, Math.cos(ry));
  const MAT_Y = FLOOR + .22;
  const HER = { x: L.matHer.x, y: MAT_Y, z: L.matHer.z + 2.0, ry: PI, ground: true };
  const HIS = { x: L.matHis.x, y: MAT_Y, z: L.matHis.z + 1.4, ry: PI, ground: true };
  const DOOR = { x: 4.0, y: FLOOR, z: -.6, ry: PI / 2, ground: true };                   // mother at the A–B doorway, facing into B
  const BED = { x: 24.2, y: 3.67, z: -4.2, ry: PI, pitch: PI / 2 };                        // boy prone in bed, head on the pillow (-z)
  const RUG = { x: 13.2, y: FLOOR + .14, z: -2.2, ry: PI / 2, ground: true };                // boy on the rug facing the doorway side (+x)
  const CUSH = { x: 19.4, y: FLOOR + 1.2, z: 4.2, ry: PI / 2, ground: true };              // boy on the cushion facing the TV (+x)
  const SINK = { x: -26.5, y: FLOOR, z: -8.6, ry: PI, ground: true };
  const WATER = V(-26.5, FLOOR + 7.95, -10.9);
  const look = (n, o) => ctx.look(n, o);
  const cam = (c, u = 0) => ctx.cam(c, u, ctx.frame);
  const sun = (x, y, s = 1, col) => { set.sun.position.set(x, y, -90); set.sun.scale.setScalar(s); set.sunMat.color.set(col || '#ffd35a'); set.rays.forEach(r => r.material.color.set(col ? col : '#ffb02e')); };
  const moon = (x, y) => { set.sun.visible = false; set.moon.visible = true; set.moon.position.set(x, y, -90); };
  // the five window "chapter cards" share one camera: only the sun and the light change (match cuts)
  const WIN = { pos: [-6.4, 7.0, -2.6], at: [-7.1, 10.3, -14.5], fov: 38, focus: [-7, 9.6, -14.5], aper: 140, span: 30, shadowAt: [-7, 6, -12] };
  const winCard = (lk, sx, sy, s = 1, col, o = {}) => { look(lk, o); sun(sx, sy, s, col); cam(WIN); };
  // thesis shot: behind the two mats, the window ahead
  const THESIS = { pos: [-6.7, 10.8, 8.6], at: [-6.7, 6.6, -12], fov: 38, focus: [-6.7, 4.5, -7], aper: 260, span: 18 };
  const clockInsert = (sec, min = 12, hr = 5, o = {}) => { PR.setClock(sec, min, hr); const c = V(L.clock.x, L.clock.y, L.clock.z); cam({ pos: c.clone().add(V(o.dx ?? 1.4, o.dy ?? -.8, (o.dist ?? 10) * 1.0)), at: c.clone().add(V(0, 0, 0)), fov: o.fov ?? 34, focus: c.clone().add(V(0, 0, .4)), aper: 220, span: 10 }); };
  const closeOn = (p, o = {}) => {
    const h = p.headW(o.dy ?? 1.25), ry = p.root.rotation.y + (o.side ?? 0), f = fwd(ry);
    const pos = h.clone().addScaledVector(f, o.dist ?? 6.5).add(V(o.dx ?? 0, o.up ?? 0, o.dz ?? 0));
    const c = { pos, at: h.clone().add(V(0, o.atUp ?? 0, 0)), fov: o.fov ?? 30, focus: h.clone().addScaledVector(f, .9), aper: o.aper ?? 230, span: o.span ?? 12, shake: o.shake };
    if (o.push) c.pos2 = h.clone().addScaledVector(f, (o.dist ?? 6.5) - o.push).add(V(o.dx ?? 0, o.up ?? 0, o.dz ?? 0));
    return c;
  };
  // knock: the right hand (arm 0) taps the doorframe at each time in taps
  const knockArm = (la, taps, soft = 0) => {
    let jab = 0;
    for (const tt of taps) { const d = la - tt; if (d > -.17 && d < .25) jab = Math.max(jab, d < 0 ? 1 + d / .17 : 1 - d / .25); }
    jab = clamp(jab) * (1 - soft * .5);
    return { sh: [[(62 + 10 * jab) * D, -.12], [0, .08]], elbow: [(98 - 30 * jab) * D, .2] };
  };
  const momDoor = (la, taps = [], o = {}) => mom.pose({ ...pz(null), ...DOOR, ...knockArm(la, taps, o.soft ?? 0), face: blink(o.face ?? 'neutral', la, 3), head: o.head ?? [.05, 0, 0], ...o.extra });
  const knuckle = (la, taps, o = {}) => {   // insert: the knuckle on the white jamb
    look(o.look ?? 'predawn', o.lk); momDoor(la, taps, { face: o.face ?? 'neutral', soft: o.soft });
    if (o.tremor) { const a = mom.arms[0]; a.el.rotation.x += (hash(Math.floor(la * 24)) - .5) * .06; }
    const hp = mom.handW(0);
    cam({ pos: hp.clone().add(V(5.2, .9, -3.6)), at: hp.clone().add(V(-.6, -.2, .2)), fov: 30, focus: hp, aper: 220, span: 8 });
  };
  const boyBed = (o = {}) => boy.pose({ ...pz(null, { hip: [-.05, -.05], sh: [[0, .15], [0, .15]] }), ...BED, face: o.face ?? 'sleep', head: o.head ?? [0, -1.45, 0], ...o.extra });
  const faceCam = (p, o = {}) => { const h = p.headW(1.2), f = p.world(p.head, 0, 1.2, 1).sub(h).normalize(); return { pos: h.clone().addScaledVector(f, o.dist ?? 6).add(V(o.dx ?? 0, o.up ?? 0, o.dz ?? 0)), at: h.clone().add(V(0, o.atUp ?? 0, 0)), fov: o.fov ?? 30, focus: h.clone().addScaledVector(f, .9), aper: o.aper ?? 200, span: o.span ?? 10 }; };
  const blanket = (overHead, extra = {}) => { const b = PR.blanket; b.position.set(BED.x + .4, FLOOR + 2.0, -.7 + (extra.dz ?? 0)); PR.duvShort.visible = !overHead; PR.duvLong.visible = !!overHead; PR.duvShort.scale.y = PR.duvLong.scale.y = extra.puff ?? 1; };
  const momPray = (pose, o = {}) => mom.pose({ ...pose, ...HER, ...o });
  const boyPray = (pose, o = {}) => boy.pose({ ...pose, ...HIS, kufi: true, ...o });
  // prayer postures with the mother's own face
  const Pst = n => pz(n, { face: 'pray' === n ? 'prayer' : undefined });
  const PRAYF = { eye: .45, lookY: 1, brow: .15 };
  const STAND = pz('qiyam', { face: PRAYF }), RUKU = pz('ruku', { face: PRAYF }), SUJ = pz('sujood', { face: { eye: 0, brow: .1 } }), JUL = pz('julus', { face: PRAYF }), TAKB = pz('takbir', { face: { eye: .7, lookY: .6 } });
  // the tasbih: a strand draped from her left hand onto the mat (her left hand is world -x when facing -z, so use the hand nearer his mat: arm 0)
  const strand = (h, n = 33) => {
    const c = h.clone().add(V(.55, 0, 1.15)), pts = [];
    for (let i = 0; i < n; i++) { const a = .35 + i / (n - 1) * (2 * PI - .7); const x = c.x + Math.cos(a) * 1.55, z = c.z + Math.sin(a) * 1.35; pts.push(V(x, MATF(x, z) + .17, z)); }
    pts[0].y = Math.max(pts[0].y, h.y - .3);
    return pts;
  };
  function MATF(x, z) { return (Math.abs(x - L.matHer.x) < 2.5 && Math.abs(z - L.matHer.z) < 4.2) || (Math.abs(x - L.matHis.x) < 2 && Math.abs(z - L.matHis.z) < 3.5) ? MAT_Y : FLOOR; }
  // simple deterministic bead physics: ballistic hops with restitution, then rolling friction, stopped by the mats' edges
  const beadSim = (p0, v0, T = 6, stopX = null) => {
    const out = [], p = p0.clone(), v = v0.clone(), dt = 1 / 240, g = 420, r = .17;
    for (let k = 0; k <= T * 240; k++) {
      if (k % 10 === 0) out.push(p.clone());
      v.y -= g * dt; p.addScaledVector(v, dt);
      const fy = MATF(p.x, p.z) + r;
      if (p.y < fy) { p.y = fy; if (v.y < -8) v.y = -v.y * .32; else v.y = 0; v.x *= .86; v.z *= .86; }
      if (p.y <= fy + .001) { v.x *= 1 - 2.6 * dt; v.z *= 1 - 2.6 * dt; }
      if (stopX != null && p.x > stopX && v.x > 0) { p.x = stopX; v.x = -v.x * .15; }
    }
    return t => out[clamp(Math.round(t * 24), 0, out.length - 1)];
  };

  // ── the mother in sujood, used by the cold open, montage and the turn ──
  const sujoodHand = () => { momPray(SUJ, { face: 'peace' }); return mom.handW(0, -.2); };
  // single bead falling off the strand end (cold open and its return at 93–95): end point → floor → rolls to the blue mat
  let BEAD = null;
  const beadFall = () => { if (BEAD) return BEAD; ctx.reset(); const h = sujoodHand(); const pts = strand(h); const end = pts[pts.length - 1]; BEAD = { h, pts, end, sim: beadSim(end.clone().add(V(.15, .05, .1)), V(5.5, 1.5, .6), 3, L.matHis.x - 2 - .18) }; return BEAD; };

  // =========================================================================================
  // COLD OPEN — dusk (0–6)
  // =========================================================================================
  const coldLook = () => look('sunset', { k: 2.2, env: .22, sky: ['#2a1f45', '#8a3a5a', '#e0703a'] });
  S(0, 2, 'still hand, a bead slides', (lt, u, la) => {
    coldLook(); sun(16, 5.5, 1.3, '#ff6a2a'); const B = beadFall(); momPray(SUJ, { face: 'peace' });
    const pts = B.pts.map(p => p.clone()); const sl = ss(seg(la, .4, 1.0)); pts[32] = pts[32].clone().add(V(.25 * sl, 0, 0));
    PR.setBeads(pts.slice(0, 33), pts.slice(0, 33).map(p => p.clone()), { p: B.h.clone().add(V(-.3, -.1, .3)), rz: 1.3 });
    const h = B.h; cam({ pos: h.clone().add(V(5.2, 1.7, 5.4)), pos2: h.clone().add(V(4.0, 1.3, 4.2)), at: h.clone().add(V(1.0, -.25, .9)), fov: 32, focus: h.clone().add(V(.8, 0, .6)), aper: 150, span: 7 }, eio(u));
  }, { moving: true, ev: [[1.0, 'bead', { v: .7 }]] });
  S(2, 2.5, 'the cord slips', (lt, u, la) => {
    coldLook(); const B = beadFall(); momPray(SUJ, { face: 'peace' });
    const pts = B.pts.map(p => p.clone()); const k = Math.floor(la * 12); for (let i = 28; i < 33; i++) pts[i] = pts[i].clone().add(V(.18 * Math.max(0, k - (32 - i)), 0, 0));
    PR.setBeads(pts.slice(0, 33), pts.slice(0, 30), { p: pts[33 - 1].clone().add(V(.5, .1, .1)), rz: 1.4 });
    const e = B.end; cam({ pos: e.clone().add(V(1.4, 2.2, 3.6)), at: e.clone().add(V(-.6, -.1, -.4)), fov: 30, focus: e, aper: 180, span: 6 });
  }, { ev: [[0, 'bead', { v: .55 }], [.25, 'bead', { v: .5 }]] });
  S(2.5, 3, 'a boy\'s eye, wide, red', (lt, u, la, f) => {
    look('dusk'); set.amb1.intensity = 900; set.amb1.position.set(-3, 9, 3);
    boy.pose({ ...pz(null), x: -2, y: FLOOR, z: -1, ry: -PI / 2, face: 'shock', ground: true });
    const e = boy.eyesW(); cam({ pos: e.clone().add(V(-2.4, .1, .35)), at: e.clone().add(V(0, -.05, .35)), fov: 24, focus: e.clone().add(V(-.9, 0, .35)), aper: 200, span: 5, shake: .05 });
  }, { moving: true, ev: [[0, 'hit', { v: .5 }]] });
  S(3, 4, 'a bead hits the floor', (lt) => {
    coldLook(); const B = beadFall(); momPray(SUJ, { face: 'peace' });
    const p = B.sim(lt); PR.setBeads([p], null, null);
    const q = B.sim(.6); cam({ pos: q.clone().add(V(.2, 4.6, .6)), at: q.clone().add(V(0, -.1, 0)), fov: 32, focus: q, aper: 150, span: 6 });
  }, { moving: false, ev: [[.06, 'beadfall', { v: 1 }], [.29, 'beadbounce', { v: .6 }], [.45, 'beadbounce', { v: .35 }]] });
  S(4, 5.5, 'rolls to an empty mat', (lt, u) => {
    coldLook(); const B = beadFall(); momPray(SUJ, { face: 'peace' });
    const p = B.sim(1 + lt); PR.setBeads([p], null, null);
    const q = B.sim(3), edge = V(L.matHis.x - 2, MAT_Y, q.z); cam({ pos: q.clone().add(V(2.4, .75, 2.6)), at: q.clone().add(V(-.5, .05, -.5)), fov: 30, focus: p, focus2: edge.clone().add(V(.1, .1, .3)), rack: ss(seg(lt, .8, 1.3)), aper: 140, span: 6 });
  }, { moving: true, ev: [[0, 'roll', { d: .9, v: .5 }], [.9, 'bead', { v: .4 }]] });
  S(5.5, 6, 'black', () => { ctx.black = true; }, { black: true });

  // =========================================================================================
  // FAJR — dawn (6–34)
  // =========================================================================================
  S(6, 7, 'alarm bells', (lt, u, la, f) => {
    look('predawn'); boyBed(); blanket(false); PR.ringAlarm(true, f);
    const a = PR.alarm.position; cam({ pos: a.clone().add(V(3.0, 3.6, 6.4)), at: a.clone().add(V(0, 1.8, 0)), fov: 30, focus: a.clone().add(V(0, 1.8, .4)), aper: 180, span: 8, shake: .14 });
  }, { moving: true, ev: [[0, 'alarm', { d: 1.25, v: 1 }]] });
  S(7, 8, 'slap, blanket over the head', (lt, u, la, f) => {
    look('predawn');
    const reach = ss(seg(la, 0, .2)), back = ss(seg(la, .42, .62));
    boyBed({ face: 'groan', head: [0, .9, 0], extra: { sh: [[0, .15], [lerp(.15, -1.25, reach * (1 - back)), lerp(.15, 1.25, reach * (1 - back))]], elbow: [0, .3] } });
    if (la >= .5) { boy.root.visible = true; }
    blanket(la >= .58); PR.ringAlarm(la < .25, f);
    if (la >= .25 && la < .42) PR.alarm.rotation.z = .08;
    cam({ pos: [21.0, 17.5, -4.6], at: [22.8, 3.4, -9.8], fov: 40, focus: [22.4, 4.8, -10.6], aper: 160, span: 12 });
  }, { ev: [[.25, 'slap', { v: 1 }], [.58, 'rustle', { v: .9 }], [.45, 'groan_b', { v: .6 }]] });
  S(8, 10, 'she enters as light', (lt, u, la) => {
    look('predawn', { hall: 420 }); boyBed(); blanket(true);
    const w = seg(la, .25, 1.15), p = V(lerp(-.5, DOOR.x, w), FLOOR, DOOR.z);
    mom.pose({ ...pz(null, w < 1 ? walkPose(w * 2.4 * PI, .4) : {}), ...DOOR, x: p.x, face: blink('softSmile', la, 2) });
    cam({ pos: [27.4, 6.6, -9.8], pos2: [26.2, 6.8, -9.0], at: [5.0, 7.4, -1.0], fov: 36, focus: [4.5, 8, -.6], aper: 260, span: 26 }, eio(u));
  }, { moving: true, ev: [[.4, 'step', { v: .25 }], [.75, 'step', { v: .25 }], [1.1, 'step', { v: .25 }]] });
  S(10, 10.5, 'knock 1', (lt, u, la) => knuckle(la, [0]), { ev: [[0, 'knock', { v: .8 }]] });
  S(10.5, 11, 'the lump', (lt, u, la) => {
    look('predawn', { hall: 420 }); boyBed(); blanket(true); if (la > .1 && la < .25) PR.hump.scale.y *= 1.04;
    cam({ pos: [16.4, 7.6, 1.8], at: [24.4, 4.2, -7.0], fov: 34, focus: [24.4, 4.8, -6.6], aper: 200, span: 12 });
  }, { ev: [[0, 'knock', { v: .8 }]] });
  S(11, 11.5, 'knock 3', (lt, u, la) => knuckle(la, [0]), { ev: [[0, 'knock', { v: 1.1 }]] });
  S(11.5, 13, 'one finger', (lt, u, la) => {
    look('predawn', { hall: 420 }); blanket(true);
    const r = ss(seg(la, .35, .75));
    boyBed({ face: 'sleep', extra: { sh: [[lerp(0, -95 * D, r), .2], [0, .15]], elbow: [0, .3], finger: r > .6 } });
    const hp = boy.handW(0); cam({ pos: hp.clone().add(V(-6.6, 1.6, 6.2)), at: hp.clone().add(V(-.4, -1.2, .2)), fov: 30, focus: hp, aper: 200, span: 12 });
  }, { ev: [[.4, 'rustle', { v: .35 }]] });
  S(13, 14.5, 'her patience, her pain', (lt, u, la) => {
    look('predawn', { hall: 420 });
    const turn = ss(seg(la, .9, 1.35));
    const face = la < .3 ? 'softSmile' : la < .7 ? { eye: 0, smile: .4, brow: .3 } : la < .95 ? 'softSmile' : 'wince';
    mom.pose({ ...pz(null), ...DOOR, ry: DOOR.ry - turn * 1.6, face, head: [.08, -turn * .2, 0] });
    cam(closeOn(mom, { dist: 6.4, side: 0, up: .3, fov: 30, aper: 230, push: .5 }), u);
  }, { moving: true, ev: [[.3, 'sigh_m', { v: .8 }], [1.0, 'pain_m', { v: .35 }]] });
  S(14.5, 15, 'hand to chest', (lt, u, la) => {
    look('predawn', { hall: 420 });
    mom.pose({ ...pz(null, { sh: [[55 * D, -.1], [0, .08]], elbow: [105 * D, .15], shYaw: [1.1, 0] }), ...DOOR, x: 2.5, ry: -PI / 2, face: 'wince' });
    const c = mom.world(mom.torso, 0, 1.7, 1.2); cam({ pos: c.clone().add(V(-6.4, 1.3, 1.9)), at: c.clone().add(V(0, .3, 0)), fov: 30, focus: c.clone().add(V(-.6, 0, 0)), aper: 200, span: 8 });
  });
  S(15, 18, 'she prays alone (thesis)', (lt, u, la) => {
    look('predawn'); sun(-30, -6);
    const w = seg(la, 0, .8);
    if (la < .8) mom.pose({ ...pz(null, walkPose(w * 2 * PI, .35)), ...HER, z: lerp(HER.z + 3.5, HER.z, w), face: 'neutral' });
    else momPray(seq(la, [[.8, pz(null, { face: PRAYF })], [1.7, TAKB], [2.4, STAND]], .3));
    cam(THESIS);
  }, { ev: [[.2, 'step', { v: .25 }], [.55, 'step', { v: .25 }], [1.0, 'mat', { v: .3 }], [1.55, 'cloth', { v: .3 }]] });
  S(18, 19, 'window, no sun yet', () => winCard('predawn', -30, -1), { ev: [[0, 'tick', { v: .9 }]] });
  S(19, 20, 'second hand', (lt, u, la) => { look('predawn', { lamp: 160 }); clockInsert(46 + (la >= 0 ? 1 : 0), 21, 5); }, { ev: [[0, 'tick', { v: 1 }]] });
  S(20, 21, 'her bow, a wince', (lt, u, la) => {
    look('predawn', { lamp: 160 });
    momPray(seq(la, [[0, STAND], [.45, { ...RUKU, face: 'wince' }]], .35), { face: la > .55 && la < .85 ? 'wince' : PRAYF });
    const h = mom.headW(1.1); cam({ pos: h.clone().add(V(9.6, 1.4, 2.6)), at: h.clone().add(V(0, -1.2, 0)), fov: 34, focus: h, aper: 200, span: 12 });
  }, { ev: [[.5, 'pain_m', { v: .25 }], [.0, 'tick', { v: .6 }]] });
  S(21, 22, 'he sleeps', (lt, u, la) => {
    look('predawn'); boyBed({ face: 'sleepOpen', head: [0, -1.45, 0] }); blanket(false);
    const h = boy.headW(1.2); cam({ pos: h.clone().add(V(4.2, 1.9, .6)), at: h.clone().add(V(0, -.2, 0)), fov: 30, focus: h.clone().add(V(.9, 0, 0)), aper: 200, span: 10 });
  }, { ev: [[.2, 'breath_b', { v: .4 }]] });
  // match cut: her forehead to the mat  ↔  his face into the pillow — same lens, same screen place
  const MC = (h) => ({ pos: h.clone().add(V(-8.4, 1.2, 1.6)), at: h.clone().add(V(0, -.1, 1.4)), fov: 32, focus: h, aper: 180, span: 10 });
  S(22, 23, 'her sujood (match A)', (lt, u, la) => {
    look('predawn', { lamp: 160 });
    momPray(seq(la, [[0, JUL], [.5, SUJ]], .45), { face: { eye: 0, brow: .1 } });
    const h = (() => { const keep = mom.root.visible; momPray(SUJ); const x = mom.headW(1.2); momPray(seq(la, [[0, JUL], [.5, SUJ]], .45), { face: { eye: 0, brow: .1 } }); return x; })();
    cam(MC(h));
  }, { ev: [[.3, 'cloth', { v: .35 }]] });
  S(23, 24, 'his face in the pillow (match B)', (lt, u, la) => {
    look('predawn'); boyBed({ face: 'sleep', head: [0, 0, 0] }); blanket(false);
    const h = boy.headW(1.2); cam(MC(h.clone().add(V(0, 0, 0))));
  }, { ev: [[.1, 'breath_b', { v: .45 }]] });
  S(24, 25, 'window glow', (lt, u) => { winCard('dawn', -30, 1.5); cam({ ...WIN, pos2: [-6.4, 7.2, -4.2] }, eio(u)); }, { moving: true, ev: [[0, 'tick', { v: .7 }]] });
  S(25, 25.5, 'second hand', () => { look('dawn', { lamp: 140 }); clockInsert(53, 21, 5, { dist: 7.6 }); }, { ev: [[0, 'tick', { v: 1 }]] });
  S(25.5, 26, 'her hand, alive', () => {
    look('dawn', { lamp: 140 }); const h = sujoodHand();
    const pts = strand(h); PR.setBeads(pts, pts.map(p => p.clone()), { p: h.clone().add(V(-.2, -.1, .5)), rz: 1.3 });
    cam({ pos: h.clone().add(V(5.2, 1.7, 5.4)), at: h.clone().add(V(1.0, -.25, .9)), fov: 32, focus: h.clone().add(V(.8, 0, .6)), aper: 150, span: 7 });
  }, { ev: [[0, 'tick', { v: .8 }]] });
  S(26, 27.5, 'the sun breaks the horizon', (lt, u, la) => {
    const up = ss(seg(lt, 0, 1.3)); winCard(lt < .25 ? 'dawn' : 'sunrise', -30, lerp(2.2, 6.5, up), 1, '#ffc24a');
  }, { moving: true, ev: [[.2, 'swell', { d: 1.6, v: .7 }]] });
  S(27.5, 29, 'he wakes too late', (lt, u, la) => {
    look('sunrise', { k: 3.6 }); blanket(false, { puff: .42, dz: -1.2 });
    const up = ss(seg(la, .1, .3)), turn = ss(seg(la, .45, .7)) * (1 - ss(seg(la, 1.0, 1.2)));
    const face = la < .1 ? 'sleep' : la < .45 ? { ...FACES.alert, eye: 1.3 } : la < 1.0 ? { ...FACES.alert, lookX: -.8, lookY: -.5 } : 'guilty';
    boy.pose({ ...pz('sitFloor', { waist: lerp(-1.2, 0, up), sh: [[20 * D, .15], [20 * D, .15]], elbow: [30 * D, 30 * D] }), x: BED.x, y: FLOOR + 2.0, z: -9.4, ry: 0, ground: true, face, head: [lerp(-.2, .05, up), turn * 1.5, 0] });
    const h = boy.headW(1.2); cam({ pos: h.clone().add(V(.7, .5, 6.4)), at: h.clone().add(V(0, -.5, 0)), fov: 32, focus: h.clone().add(V(0, 0, .9)), aper: 200, span: 10 });
  }, { ev: [[.12, 'rustle', { v: .4 }], [.15, 'gasp_b', { v: .3 }]] });
  S(29, 31, 'her salam: right, to his empty mat… then left', (lt, u, la) => {
    look('sunrise', { k: 3.6 });
    const r = ss(seg(la, .3, .55)), l = ss(seg(la, 1.55, 1.8));
    momPray(JUL, { head: [.05, lerp(0, -1.15, r) + l * 2.3, 0], face: la > .6 && la < 1.5 ? { eye: .6, lookY: .7, brow: .55, smile: -.1 } : PRAYF });
    const h = mom.headW(1.2); cam({ pos: h.clone().add(V(.8, .6, -7.6)), at: h.clone().add(V(0, -.3, 0)), fov: 32, focus: h, aper: 210, span: 10 });
  }, { ev: [[.35, 'cloth', { v: .15 }], [1.6, 'cloth', { v: .15 }]] });
  S(31, 32, 'his empty mat in first light', () => {
    look('sunrise', { k: 4 });
    cam({ pos: [L.matHis.x + 2.4, 4.4, -1.6], at: [L.matHis.x, FLOOR, -8.6], fov: 36, focus: [L.matHis.x, FLOOR, -7.4], aper: 160, span: 10 });
  }, { ev: [[0, 'tick', { v: .7 }]] });
  const momTurned = (la, face) => momPray(JUL, { ry: PI - 1.9, face, head: [0, -.25, 0] });
  const peekBoy = (peek) => boy.pose({ ...pz(null), x: lerp(8.4, 6.6, peek), y: FLOOR, z: .45, ry: -PI / 2, face: 'guilty', head: [.1, -.3, -.25 * peek], ground: true, roll: -.12 * peek });
  S(32, 33, 'he peeks round the door', (lt, u, la) => {
    look('sunrise', { k: 3.6 }); momTurned(la, PRAYF); peekBoy(ss(seg(la, .1, .4)));
    const h = mom.headW(1.4); cam({ pos: h.clone().add(V(-2.6, .9, 2.4)), at: [6.2, 6.0, -.4], fov: 30, focus: [6.6, 6.2, .3], aper: 220, span: 18 });
  });
  S(33, 34, 'she smiles; he ducks back', (lt, u, la) => {
    look('sunrise', { k: 3.6 }); momTurned(la, blink('love', la, 4)); peekBoy(1 - ss(seg(la, .45, .7)));
    cam(closeOn(mom, { dist: 7.2, up: .3, fov: 30, side: 0 }));
  }, { ev: [[.5, 'step', { v: .3 }], [.62, 'step', { v: .25 }]] });

  // =========================================================================================
  // DHUHR — noon (34–52)
  // =========================================================================================
  const gameHands = (la, o = {}) => {
    const k = Math.floor(la * 12), tap = (hash(k * 3.1) - .5) * .08;
    boy.pose({ ...pz('sitFloor', { sh: [[38 * D + tap, .05], [38 * D - tap, .05]], elbow: [92 * D, 92 * D], shYaw: [.55, -.55] }), ...RUG, face: blink(o.face ?? 'absorbed', la, 7), head: o.head ?? [.42, 0, 0] });
    const m = boy.handW(0).add(boy.handW(1)).multiplyScalar(.5);
    PR.game.visible = true; PR.game.position.copy(m.add(V(.15, .15, 0))); PR.game.rotation.set(0, PI / 2, -.65);
    const R = mulberry(k + 5), c = o.fail ? '#ff2a2a' : ['#7fe08a', '#6fd0ff', '#ffe36a', '#ff8adf'][Math.floor(R() * 4)];
    PR.gameScreen.material.color.set(c);
    set.tvL.position.copy(m.clone().add(V(.6, 1, 0))); set.tvL.color.set(c); set.tvL.intensity = 18;
  };
  S(34, 35, 'window: noon', () => winCard('noon', -10, 44), { ev: [[0, 'tick', { v: .5 }]] });
  S(35, 36, 'thumbs', (lt, u, la) => {
    look('noon'); gameHands(la); const g = PR.game.position;
    cam({ pos: g.clone().add(V(4.4, 3.0, 2.6)), at: g.clone().add(V(0, .2, 0)), fov: 30, focus: g, aper: 190, span: 8 });
  }, { ev: [[0, 'game', { d: 1.5, v: .5 }], [.08, 'btn'], [.25, 'btn'], [.42, 'btn'], [.58, 'btn'], [.75, 'btn'], [.92, 'btn']] });
  S(36, 36.5, 'screen light in his eyes', (lt, u, la) => {
    look('noon'); gameHands(la); const e = boy.eyesW();
    cam({ pos: e.clone().add(V(4.6, -.5, .3)), at: e.clone().add(V(0, -.2, 0)), fov: 26, focus: e.clone().add(V(.95, 0, 0)), aper: 190, span: 6 });
  }, { ev: [[.1, 'btn'], [.3, 'btn']] });
  S(36.5, 37, 'buttons', (lt, u, la) => {
    look('noon'); gameHands(la); const g = PR.game.position;
    cam({ pos: g.clone().add(V(.9, 4.6, -2.8)), at: g, fov: 28, focus: g, aper: 190, span: 8 });
  }, { ev: [[0, 'btn'], [.17, 'btn'], [.33, 'btn']] });
  S(37, 39, 'she appears behind him', (lt, u, la) => {
    look('noon'); gameHands(la);
    const w = seg(la, .5, 1.3); mom.pose({ ...pz(null, w > 0 && w < 1 ? walkPose(w * 2 * PI, .35) : {}), ...DOOR, x: lerp(-1, DOOR.x, w), face: 'neutral' });
    cam({ pos: [23.5, 3.4, -1.4], at: [11, 4.6, -2.2], fov: 32, focus: boy.headW(1.2), focus2: mom.headW(1.2), rack: ss(seg(lt, 1.0, 1.6)), aper: 300, span: 22 });
  }, { moving: true, ev: [[.2, 'btn'], [.5, 'btn'], [.7, 'btn']] });
  S(39, 39.5, 'knock', (lt, u, la) => knuckle(la, [0], { look: 'noon' }), { ev: [[0, 'knock', { v: .9 }]] });
  S(39.5, 40, 'his eyes don\'t move', (lt, u, la) => {
    look('noon'); gameHands(la); const e = boy.eyesW();
    cam({ pos: e.clone().add(V(3.8, -.2, 1.4)), at: e, fov: 24, focus: e.clone().add(V(.9, 0, 0)), aper: 190, span: 6 });
  }, { ev: [[0, 'knock', { v: .9 }]] });
  S(40, 40.5, 'KNOCK', (lt, u, la) => knuckle(la, [0], { look: 'noon' }), { ev: [[0, 'knock', { v: 1.15 }]] });
  S(40.5, 41.5, 'the finger, without looking', (lt, u, la) => {
    look('noon');
    const r = ss(seg(la, .15, .4));
    gameHands(la); boy.pose({ ...pz('sitFloor', { sh: [[lerp(38, 30, r) * D, lerp(.05, .5, r)], [38 * D, .05]], elbow: [lerp(92, 150, r) * D, 92 * D], shYaw: [lerp(.55, 0, r), -.55], finger: r > .5 }), ...RUG, face: 'absorbed', head: [.42, 0, 0] });
    const h = boy.headW(1.1); cam({ pos: h.clone().add(V(5.4, .3, -1.4)), at: h.clone().add(V(0, -.6, -.6)), fov: 32, focus: h, aper: 220, span: 8 });
  }, { ev: [[.2, 'btn', { v: .4 }]] });
  S(41.5, 42.5, 'no smile this time', (lt, u, la) => {
    look('noon');
    mom.pose({ ...pz(null), ...DOOR, face: la < .45 ? 'tired' : { ...FACES.tired, eye: .3 }, head: [la > .5 && la < .8 ? .25 : .05, 0, 0] });
    cam(closeOn(mom, { dist: 6, up: .2, fov: 28, side: -.25 }));
  }, { ev: [[.2, 'breath_m', { v: .7 }]] });
  const sinkPose = (o = {}) => {
    mom.pose({ ...pz(null, { sh: [[62 * D, -.12], [62 * D, -.12]], elbow: [48 * D, 48 * D], shYaw: [.35, -.35] }), ...SINK, face: o.face ?? 'softSmile', head: [.45, 0, 0], ...o.extra });
    const m = mom.handW(0).add(mom.handW(1)).multiplyScalar(.5); return m;
  };
  const water = (on, la, base = WATER) => {
    if (!on) return; const k = Math.floor(la * 12);
    PR.water.forEach((w, i) => { w.visible = true; const j = hash(k * 13 + i); w.position.set(base.x + (j - .5) * .08, base.y - .1 - i * .42, base.z + (hash(k * 7 + i) - .5) * .08); });
    PR.drops.forEach((d, i) => { d.visible = true; const a = hash(k * 5 + i) * 6.28, r = .4 + hash(k * 3 + i) * .6; d.position.set(base.x + Math.cos(a) * r, base.y - 3.6 + hash(k + i * 9) * .5, base.z + Math.sin(a) * r * .6); });
  };
  S(42.5, 43.5, 'water, her hum', (lt, u, la) => {
    look('noon'); sinkPose({ face: { eye: .3, smile: .35, lookY: .8 } }); water(true, la);
    cam({ pos: [-22.4, 10.6, -12.2], at: [-26.4, 7.0, -10.0], fov: 34, focus: [-26.5, 7.4, -10.4], aper: 180, span: 10 });
  }, { ev: [[0, 'water', { d: 2.2, v: .7 }], [-.1, 'hum_m', { d: 1.12, v: .7 }]] });
  S(43.5, 44, 'the cup slips', (lt, u, la) => {
    look('noon'); const m = sinkPose({ face: 'wince' }); water(true, la);
    const a = mom.arms[1]; a.el.rotation.x += (hash(Math.floor(la * 24)) - .5) * .15;
    const fall = ss(seg(la, .05, .3)); PR.cup.visible = true; PR.cup.position.set(m.x + .5, lerp(m.y - .1, FLOOR + 5.9, fall * fall), m.z + .3); PR.cup.rotation.set(fall * 1.4, 0, fall * .8);
    cam({ pos: m.clone().add(V(3.8, 2.4, -2.6)), at: m.clone().add(V(.3, -.8, 0)), fov: 30, focus: m.clone().add(V(.4, -.6, .2)), aper: 180, span: 8, shake: la > .3 ? .06 : 0 });
  }, { moving: true, ev: [[.3, 'cupclack', { v: 1 }]] });
  S(44, 45, 'she grips the basin', (lt, u, la) => {
    look('noon'); mom.pose({ ...pz(null, { sh: [[45 * D, .25], [45 * D, .25]], elbow: [30 * D, 30 * D], waist: .2 }), ...SINK, z: SINK.z + .2, face: { eye: 0, brow: .9, smile: -.5, open: .15 }, head: [.35, 0, 0] });
    cam(closeOn(mom, { dist: 5.0, up: .3, fov: 34, side: -.6, push: .5, atUp: -.3 }), u);
  }, { moving: true, ev: [[.1, 'breath_m', { v: .9 }], [.6, 'breath_m', { v: .7 }]] });
  S(45, 46, 'a pill', (lt, u, la) => {
    look('noon'); const T = V(L.table.x, FLOOR + 3.62, L.table.z);
    PR.pills.visible = true; PR.pills.position.copy(T.clone().add(V(.4, 0, .2)));
    mom.pose({ ...pz(null, { sh: [[52 * D, -.1], [35 * D, -.1]], elbow: [30 * D, 40 * D] }), x: T.x + .3, y: FLOOR, z: T.z + 3.4, ry: PI, ground: true, face: 'tired' });
    const shake = ss(seg(la, .15, .5)); PR.pills.rotation.set(0, 0, -shake * 1.5); PR.pills.position.y += shake * .8;
    PR.pill.visible = la > .5; const hp = mom.handW(1); PR.pill.position.copy(hp.clone().add(V(0, .3, 0)));
    cam({ pos: T.clone().add(V(4.4, 3.6, 4.8)), at: T.clone().add(V(.2, .8, .8)), fov: 30, focus: T.clone().add(V(.3, .7, .4)), aper: 180, span: 8 });
  }, { ev: [[.2, 'pillrattle', { v: .8 }], [.5, 'pillrattle', { v: .5 }]] });
  S(46, 48, 'she prays; he plays', (lt, u, la) => {
    look('noon'); momPray(seq(la, [[0, STAND], [1.4, RUKU]], .4));
    gameHands(la, { head: [.45, 0, 0] });
    cam({ pos: [-16.5, 7.4, 5.2], at: [-2, 4.6, -4.6], fov: 40, focus: mom.headW(1), aper: 220, span: 22 });
  }, { ev: [[0, 'game', { d: 2, v: .2 }], [1.3, 'cloth', { v: .25 }]] });
  S(48, 48.5, 'game over', (lt, u, la) => {
    look('noon'); gameHands(la, { fail: true }); const g = PR.game.position;
    cam({ pos: g.clone().add(V(2.6, 3.8, .7)), at: g, fov: 28, focus: g, aper: 190, span: 7 });
  }, { ev: [[0, 'fail', { v: .8 }]] });
  S(48.5, 49.5, 'he groans, restarts', (lt, u, la) => {
    look('noon'); gameHands(la, { face: la < .6 ? 'groan' : 'annoyed', head: [la < .6 ? -.45 : .4, 0, 0] });
    const h = boy.headW(1.1); cam({ pos: h.clone().add(V(5.2, .2, .8)), at: h.clone().add(V(0, -.2, 0)), fov: 32, focus: h, aper: 220, span: 8 });
  }, { ev: [[.05, 'groan_b', { v: .8 }], [.7, 'btn']] });
  S(49.5, 50.5, 'her hand trembles in sujood', (lt, u, la) => {
    look('noon'); const h = sujoodHand(); mom.arms[0].el.rotation.x += (hash(Math.floor(la * 24)) - .5) * .05;
    cam({ pos: h.clone().add(V(5.2, 1.7, 5.4)), at: h.clone().add(V(1.0, -.25, .9)), fov: 32, focus: h.clone().add(V(.3, 0, .2)), aper: 150, span: 7 });
  }, { ev: [[0, 'tick', { v: .5 }]] });
  S(50.5, 52, 'the clock runs; whip', (lt, u, la) => {
    look('noon');
    const spin = ei(seg(lt, 0, 1.1)); PR.setClock((lt * 60 * 4) % 60, 20 + spin * 210, 12 + spin * 3.5);
    const c = V(L.clock.x, L.clock.y, L.clock.z), whip = ss(seg(lt, 1.05, 1.5));
    cam({ pos: c.clone().add(V(1.2, -.8, 9.5)).lerp(V(-6.6, 7.4, -3.2), whip), at: c.clone().lerp(V(-7, 10, -14.5), whip), fov: 34, focus: c, aper: 200, span: 12 });
  }, { moving: true, ev: [[0, 'clockrun', { d: 1.1, v: .6 }], [1.0, 'whoosh', { v: .8 }]] });

  // =========================================================================================
  // ASR — afternoon (52–68)
  // =========================================================================================
  S(52, 53, 'window: afternoon', () => winCard('asr', 6, 24, 1, '#ffd04a'), { ev: [[0, 'tick', { v: .5 }]] });
  S(53, 53.5, 'the ball hits the window', (lt, u, la, f) => {
    look('asr'); const tb = .1; const k = la;
    const p = k < tb ? V(20.5, lerp(5, 9.6, k / tb), lerp(-24, -14.95, k / tb)) : V(20.5, 9.6 - (k - tb) * 6, -14.95 - (k - tb) * 16);
    PR.ball.visible = true; PR.ball.position.copy(p);
    cam({ pos: [21.6, 7.4, -5.6], at: [20.5, 9.2, -14.5], fov: 34, focus: [20.5, 9.2, -14.4], aper: 200, span: 12, shake: la >= tb && la < .3 ? .22 : 0 });
  }, { moving: true, ev: [[.1, 'ball', { v: 1 }], [.12, 'glass', { v: .5 }]] });
  S(53.5, 54.5, 'he looks up: a grin', (lt, u, la) => {
    look('asr'); const t = ss(seg(la, 0, .2));
    boy.pose({ ...pz('sitFloor'), ...RUG, face: la < .2 ? 'alert' : 'grin', head: [-.2 * t, .9 * t, 0] });
    cam(closeOn(boy, { dist: 5.6, up: .2, fov: 30, side: .3 }));
  }, { ev: [[.25, 'laugh_b', { v: .35 }]] });
  S(54.5, 55.5, 'he runs out', (lt, u, la) => {
    look('asr');
    const r = seg(la, 0, .85), A = V(13.2, FLOOR, -2.2), B = V(11.3, FLOOR, -15.5), p = A.clone().lerp(B, r);
    const ry = Math.atan2(B.x - A.x, B.z - A.z);
    boy.pose({ ...pz(null, walkPose(r * 3.4 * PI, .75)), x: p.x, y: FLOOR, z: p.z, ry, face: 'grin', ground: true });
    PR.door.rotation.y = -1.6 * ss(seg(la, .25, .55));
    cam({ pos: [21, 9, 7.5], at: p.clone().add(V(0, 3.5, 0)), fov: 42, focus: p.clone().add(V(0, 4, 0)), aper: 160, span: 18 });
  }, { moving: true, ev: [[.1, 'run', { v: .6 }], [.3, 'run', { v: .6 }], [.5, 'run', { v: .6 }], [.32, 'doorcreak', { v: .4 }]] });
  S(55.5, 56, 'the door slams', (lt, u, la) => {
    look('asr'); PR.door.rotation.y = -1.6 * (1 - ss(seg(la, 0, .1)));
    cam({ pos: [12.4, 6.2, -6.4], at: [11.2, 6, -14.5], fov: 34, focus: [11.2, 6, -14.2], aper: 200, span: 10, shake: la >= .08 ? .2 : 0 });
  }, { moving: true, ev: [[.08, 'slam', { v: 1 }]] });
  S(56, 57.5, 'she knocks into an empty room', (lt, u, la) => {
    look('asr'); const w = seg(la, 0, .35);
    momDoor(la, [.5, 1.0], { face: la < 1.2 ? 'neutral' : 'hurt', extra: { x: lerp(1.5, DOOR.x, w) } });
    cam({ pos: [14.5, 6.6, -1.2], at: [4.8, 7, -.4], fov: 32, focus: mom.headW(1.2), aper: 220, span: 16 });
  }, { ev: [[.5, 'knock', { v: .8 }], [1.0, 'knock', { v: .8 }]] });
  S(57.5, 59, 'her hand lowers, slowly', (lt, u, la) => {
    look('asr'); const d = ss(seg(la, .2, 1.3));
    mom.pose({ ...pz(null, mix(knockArm(.6, []), pz(null), d)), ...DOOR, face: 'hurt', head: [.12 + d * .15, 0, 0] });
    cam(closeOn(mom, { dist: 6.6, up: -.3, fov: 32, side: .35, push: .7 }), u);
  }, { moving: true });
  // the courtyard game
  const kids = (la, o = {}) => {
    const ph = la * 2.2 * PI;
    boy.pose({ ...pz(null, walkPose(ph, .55)), x: 19 + Math.sin(la * 1.4) * 1.2, y: .3, z: -25, ry: .5, face: blink('grin', la, 1), ground: true });
    f1.pose({ ...pz(null, walkPose(ph + 1, .55)), x: 23.5, y: .3, z: -29 + Math.sin(la * 1.7) * 1, ry: -2.4, face: 'laugh', ground: true });
    f2.pose({ ...pz(null, walkPose(ph + 2, .5)), x: 15.5, y: .3, z: -29.5, ry: 2.6, face: 'grin', ground: true });
    const bp = V(19 + Math.sin(la * 3) * 3.5, .3 + .8 + Math.abs(Math.sin(la * 5)) * 2, -27 + Math.cos(la * 3) * 2.2); PR.ball.visible = true; PR.ball.position.copy(o.ball ?? bp);
  };
  S(59, 61, 'through the window: he plays', (lt, u, la) => {
    look('asr'); kids(la);
    cam({ pos: [20.8, 11.8, -11.8], pos2: [20.6, 11.2, -13.0], at: [19.6, 2, -27], fov: 34, focus: boy.headW(1), aper: 120, span: 22 }, eio(u));
  }, { moving: true, ev: [[.3, 'kick', { v: .35 }], [1.3, 'kick', { v: .3 }], [.8, 'kids_laugh', { v: .35 }]] });
  S(61, 62, 'his foot kicks the ball', (lt, u, la) => {
    look('asr'); kids(la + 1);
    const k = ss(seg(la, .2, .4)); boy.pose({ ...pz(null, { hip: [lerp(-.3, .9, k), -.1], knee: [lerp(.6, 0, k), .1], sh: [[-.4, .3], [.4, .3]] }), x: 19, y: .3, z: -25, ry: .5, face: 'grin', ground: true });
    const bp = la < .35 ? V(19.3, 1.1, -23.6) : V(19.3 + (la - .35) * 6, 1.1 + (la - .35) * 9, -23.6 + (la - .35) * 10); PR.ball.position.copy(bp);
    cam({ pos: [25.4, 2.6, -19.4], at: [19.4, 1.8, -24.2], fov: 32, focus: [19.3, 1.4, -23.8], aper: 160, span: 10 });
  }, { ev: [[.35, 'kick', { v: 1 }]] });
  S(62, 64, 'she prays seated', (lt, u, la) => {
    look('asr'); sun(6, 24, 1, '#ffd04a');
    PR.stool.visible = true; PR.stool.position.set(L.matHer.x, MAT_Y, L.matHer.z + 2.4);
    const bow = ss(seg(la, 1.1, 1.5));
    mom.pose({ ...pz('sitChair', { sh: [[42 * D, -.12], [48 * D, -.12]], elbow: [88 * D, 92 * D], shYaw: [1.2, -1.2], waist: bow * .5 }), x: L.matHer.x, y: MAT_Y, z: L.matHer.z + 2.9, ry: PI, ground: true, face: PRAYF });
    cam(THESIS);
  }, { ev: [[1.2, 'cloth', { v: .2 }]] });
  S(64, 64.5, 'a cough into a cloth', (lt, u, la) => {
    look('asr'); PR.stool.visible = true; PR.stool.position.set(L.matHer.x, MAT_Y, L.matHer.z + 2.4);
    mom.pose({ ...pz('sitChair', { sh: [[95 * D, -.2], [30 * D, .05]], elbow: [105 * D, 50 * D], shYaw: [.6, 0], waist: .25 + (la > .1 && la < .3 ? .12 : 0) }), x: L.matHer.x, y: MAT_Y, z: L.matHer.z + 2.9, ry: PI, ground: true, face: { squeeze: 1, brow: .8, open: .4, smile: -.4 }, head: [.25, 0, 0] });
    const hp = mom.handW(0); PR.cloth.visible = true; PR.cloth.position.copy(hp.clone().add(V(0, .2, -.35))); PR.cloth.rotation.set(-1.3, 0, 0);
    cam(closeOn(mom, { dist: 7.2, up: -.4, fov: 30, side: .5, shake: .05, atUp: -.4 }));
  }, { moving: true, ev: [[0, 'cough_m', { v: 1 }]] });
  S(64.5, 65, 'the cloth: a red speck', () => {
    look('asr');
    mom.pose({ ...pz('sitChair', { sh: [[38 * D, -.1], [0, .05]], elbow: [80 * D, .2], shYaw: [.5, 0] }), x: L.matHer.x, y: MAT_Y, z: L.matHer.z + 2.9, ry: PI, ground: true, face: 'pain', head: [.5, 0, 0] });
    const c = mom.handW(0, -.05).add(V(0, .5, 0));
    PR.cloth.visible = true; PR.cloth.position.copy(c); PR.cloth.rotation.set(0, .3, 0);
    PR.stool.visible = true; PR.stool.position.set(L.matHer.x, MAT_Y, L.matHer.z + 2.4);
    cam({ pos: c.clone().add(V(.6, 4.2, -2.2)), at: c, fov: 28, focus: c, aper: 180, span: 7 });
  }, { ev: [[0, 'sting', { v: .55 }]] });
  S(65, 66, 'she hides it, composes her face', (lt, u, la) => {
    look('asr'); PR.stool.visible = true; PR.stool.position.set(L.matHer.x, MAT_Y, L.matHer.z + 2.4);
    const t = ss(seg(la, 0, .45));
    mom.pose({ ...pz('sitChair', { sh: [[lerp(70, 40, t) * D, -.1], [lerp(20, 45, t) * D, -.1]], elbow: [lerp(80, 90, t) * D, lerp(40, 90, t) * D], shYaw: [1.2 * t, -1.2 * t] }), x: L.matHer.x, y: MAT_Y, z: L.matHer.z + 2.9, ry: PI, ground: true, face: la < .5 ? 'pain' : la < .8 ? { eye: 0, brow: .5, smile: 0 } : PRAYF });
    cam(closeOn(mom, { dist: 5.8, up: .1, fov: 30, side: -.3 }));
  }, { ev: [[.1, 'cloth', { v: .35 }], [.5, 'breath_m', { v: .5 }]] });
  S(66, 67, 'the boy laughing in the low sun', (lt, u, la) => {
    look('asr', { k: 4.8 }); kids(la + 2);
    boy.pose({ ...pz(null, { sh: [[-.2, .6], [-.2, .6]] }), x: 19, y: .3, z: -25, ry: .9, face: 'laugh', head: [-.15, 0, .1], ground: true });
    cam(closeOn(boy, { dist: 5.2, up: .1, fov: 30, side: .35 }));
  }, { ev: [[0, 'laugh_b', { v: .8 }], [.2, 'kids_laugh', { v: .5 }]] });
  S(67, 68, 'the sun at the minaret; whip', (lt, u) => {
    winCard('asr', -3, 21, 1, '#ffb84a', { key: '#ffb06a' }); const w = ss(seg(lt, .55, 1));
    cam({ ...WIN, at: [lerp(-7.1, 4, w), 10.3, -14.5] });
  }, { moving: true, ev: [[.55, 'whoosh', { v: .8 }]] });

  // =========================================================================================
  // MAGHRIB — sunset (68–110)
  // =========================================================================================
  const tvOn = (la, I = 26) => { const k = Math.floor(la * 12 + 1e-6) + 3000, c = PR.setTV(k, true); set.tvL.position.set(27.4, FLOOR + 4.6, 4.2); set.tvL.color.set(c); set.tvL.intensity = I; };
  const boyTV = (la, o = {}) => boy.pose({ ...pz('sitFloor', o.pose ?? { sh: [[30 * D, .1], [30 * D, .1]], elbow: [60 * D, 60 * D] }), ...CUSH, face: blink(o.face ?? 'absorbed', la, 11), head: o.head ?? [.05, 0, 0] });
  S(68, 69, 'window: sunset', () => winCard('sunset', 16, 9.5, 1.3, '#ff6a2a'), { ev: [[0, 'tick', { v: .5 }]] });
  S(69, 71, 'TV; she comes', (lt, u, la) => {
    look('sunset'); tvOn(la); boyTV(la, { face: { ...FACES.absorbed, lookY: 0 } });
    const w = seg(la, .5, 1.6); mom.pose({ ...pz(null, w > 0 && w < 1 ? walkPose(w * 2 * PI, .3) : {}), ...DOOR, x: lerp(-1, DOOR.x, w), face: 'tired' });
    cam({ pos: [27.2, 5.4, 6.8], at: [18.8, 5.0, 3.2], fov: 32, focus: boy.headW(1.2), aper: 230, span: 22 });
  }, { ev: [[0, 'tv', { d: 24, v: .55 }]] });
  S(71, 71.5, 'tap', (lt, u, la) => knuckle(la, [0], { look: 'sunset', face: 'tired' }), { ev: [[0, 'knock', { v: .7 }]] });
  S(71.5, 72, 'tap, weaker', (lt, u, la) => knuckle(la, [0], { look: 'sunset', face: 'tired', soft: .5 }), { ev: [[0, 'knock', { v: .45 }]] });
  S(72, 73.5, 'no third tap', (lt, u, la) => knuckle(la, [], { look: 'sunset', face: 'pain', tremor: true }), { moving: true });
  S(73.5, 74.5, 'the third, barely', (lt, u, la) => {
    look('sunset'); momDoor(la, [.15], { face: 'pain', soft: 1, head: [.2, 0, 0] });
    cam(closeOn(mom, { dist: 5.6, up: .1, fov: 30, side: .5 }));
  }, { ev: [[.15, 'knock', { v: .25 }], [0, 'pain_m', { v: .5 }]] });
  S(74.5, 76, 'the finger, a third time', (lt, u, la) => {
    look('sunset'); tvOn(la); const r = ss(seg(la, .5, .8));
    boyTV(la, { pose: { sh: [[lerp(30, 32, r) * D, lerp(.1, .5, r)], [30 * D, .1]], elbow: [lerp(60, 150, r) * D, 60 * D], finger: r > .5 } });
    const h = boy.headW(1.0); cam({ pos: h.clone().add(V(5.6, .1, .6)), at: h.clone().add(V(0, -.6, -.4)), fov: 32, focus: h, aper: 220, span: 8 });
  });
  S(76, 78, 'she looks at him a long time, and smiles', (lt, u, la) => {
    look('sunset'); const reach = ss(seg(la, .9, 1.3)) * (1 - ss(seg(la, 1.45, 1.85)));
    mom.pose({ ...pz(null, { sh: [[0, .08], [lerp(0, 55, reach) * D, .1]], elbow: [.15, lerp(.15, .5, reach)] }), ...DOOR, face: la < .5 ? 'sad' : blink('love', la, 9), head: [.12, 0, 0] });
    cam(closeOn(mom, { dist: 6.6, up: .1, fov: 28, side: .28, push: 1.2 }), eio(u));
  }, { moving: true, ev: [[1.5, 'breath_m', { v: .4 }]] });
  S(78, 79, 'she steps onto her mat (thesis)', (lt, u, la) => {
    look('sunset'); sun(16, 9.5, 1.3, '#ff6a2a');
    const w = seg(la, 0, .9); mom.pose({ ...pz(null, walkPose(w * 1.5 * PI, .25)), ...HER, z: lerp(HER.z + 2.4, HER.z, w), face: 'tired' });
    cam(THESIS);
  }, { ev: [[.2, 'step', { v: .25 }], [.6, 'step', { v: .25 }], [.9, 'mat', { v: .25 }]] });
  // ── the montage: 1 s, then ½ s, then ¼ s ──
  const M_hands = (lt, u, la) => { look('sunset'); momPray(seq(la * 2, [[0, STAND], [.6, TAKB]], .4)); cam(closeOn(mom, { dist: 6.8, up: -.6, fov: 34, atUp: -.6 })); };
  const M_tvEyes = (lt, u, la) => { look('sunset'); tvOn(la); boyTV(la); const e = boy.eyesW(); cam({ pos: e.clone().add(V(3.8, 0, .6)), at: e, fov: 24, focus: e.clone().add(V(.9, 0, 0)), aper: 190, span: 6 }); };
  const M_sun = (y, s = 1.3) => () => winCard('sunset', 16, y, s, '#ff5a22');
  const M_clock = sec => () => { look('sunset', { lamp: 60 }); clockInsert(sec, 4, 6, { dist: 7.4 }); };
  const M_ruku = (lt, u, la) => { look('sunset'); momPray(seq(la, [[0, STAND], [.4, { ...RUKU, face: 'wince' }]], .35)); const h = mom.headW(1.1); cam({ pos: h.clone().add(V(9.6, 1.4, 2.6)), at: h.clone().add(V(0, -1.2, 0)), fov: 34, focus: h, aper: 200, span: 12 }); };
  const M_remote = (lt, u, la) => { look('sunset'); tvOn(la); boyTV(la); const hp = boy.handW(0); PR.remote.visible = true; PR.remote.position.copy(hp.clone().add(V(0, .1, 0))); PR.remote.rotation.set(0, PI / 2, -.4); cam({ pos: hp.clone().add(V(3.2, 2.4, 2.8)), at: hp, fov: 28, focus: hp, aper: 180, span: 7 }); };
  const M_sway = (lt, u, la) => { look('sunset'); momPray(pz(null, { sh: [[55 * D, -.1], [42 * D, -.12]], elbow: [105 * D, 92 * D], shYaw: [1.1, -1.2] }), { roll: Math.sin(la * 5) * .05, face: 'pain' }); cam(closeOn(mom, { dist: 9, up: -1.6, fov: 34, side: .2, atUp: -1.2 })); };
  const M_sujood = (lt, u, la) => { look('sunset'); momPray(SUJ, { face: { eye: 0, brow: .1 } }); const h = mom.headW(1.2); cam(MC(h)); };
  const M_tv = (lt, u, la) => { look('sunset'); tvOn(la); cam({ pos: [22.8, 5.4, 5.6], at: [28.6, 4.6, 4.2], fov: 30, focus: [28.6, 4.6, 4.2], aper: 140, span: 8 }); };
  const M_beads = (lt, u, la) => { look('sunset'); const h = sujoodHand(); const pts = strand(h); PR.setBeads(pts, pts.map(p => p.clone()), { p: h.clone().add(V(-.2, -.1, .5)), rz: 1.3 }); cam({ pos: h.clone().add(V(3.6, 3.4, 4.4)), at: h.clone().add(V(1, -.2, 1)), fov: 30, focus: h.clone().add(V(.8, 0, .8)), aper: 150, span: 7 }); };
  const M_laugh = (lt, u, la) => { look('sunset'); tvOn(la); boyTV(la, { face: 'laugh', head: [-.1, 0, 0] }); cam(closeOn(boy, { dist: 5, up: .1, fov: 30, side: 0 })); };
  const M_herEyes = (lt, u, la) => { look('sunset'); momPray(SUJ, { face: { eye: 0, brow: .05, smile: .15 } }); const h = mom.headW(1.2); cam({ pos: h.clone().add(V(-4.2, -.3, -3.6)), at: h, fov: 30, focus: h, aper: 170, span: 8 }); };
  const M_peace = (lt, u, la) => { look('sunset'); momPray(SUJ, { face: 'peace' }); const h = mom.headW(1.2); cam({ pos: h.clone().add(V(4.4, .1, -3.4)), at: h, fov: 30, focus: h, aper: 170, span: 8 }); };
  const M_hand = (lt, u, la) => { look('sunset'); const h = sujoodHand(); const pts = strand(h); PR.setBeads(pts, pts.map(p => p.clone()), { p: h.clone().add(V(-.2, -.1, .5)), rz: 1.3 }); cam({ pos: h.clone().add(V(5.2, 1.7, 5.4)), at: h.clone().add(V(1.0, -.25, .9)), fov: 32, focus: h.clone().add(V(.8, 0, .6)), aper: 150, span: 7 }); };
  const M_bead = (lt, u, la) => { look('sunset'); const B = beadFall(); momPray(SUJ, { face: 'peace' }); PR.setBeads(B.pts, B.pts.map(p => p.clone()), null); const e = B.end; cam({ pos: e.clone().add(V(1.4, 2.2, 3.6)), at: e, fov: 28, focus: e, aper: 180, span: 6 }); };
  const mont = [
    [79, 80, 'M1 her hands rise', M_hands, [[0, 'cloth', { v: .25 }]]], [80, 81, 'M1 TV in his eyes', M_tvEyes, []], [81, 82, 'M1 the sun touches the horizon', M_sun(8.4), []],
    [82, 83, 'M1 second hand', M_clock(22), []], [83, 84, 'M1 her bow, wince', M_ruku, [[.5, 'pain_m', { v: .3 }]]], [84, 85, 'M1 thumb on the remote', M_remote, [[.2, 'remote', { v: .7 }]]],
    [85, 86, 'M1 she sways', M_sway, [[.2, 'breath_m', { v: .6 }]]], [86, 87, 'M1 the sun half gone', M_sun(4.4), []],
    [87, 87.5, 'M2 her sujood', M_sujood, []], [87.5, 88, 'M2 TV', M_tv, []], [88, 88.5, 'M2 beads beside her hand', M_beads, []], [88.5, 89, 'M2 he laughs', M_laugh, [[0, 'laugh_b', { v: .5 }]]],
    [89, 89.5, 'M2 her back, still', (lt, u, la) => { look('sunset'); sun(16, 2.6, 1.3, '#ff5a22'); momPray(SUJ, { face: 'peace' }); cam({ ...THESIS, pos: [-8.2, 7.6, 3.4], at: [-8.6, 3.0, -9.0], fov: 34 }); }, []], [89.5, 90, 'M2 clock', M_clock(31), []], [90, 90.5, 'M2 a quarter of the sun', M_sun(2.4), []], [90.5, 91, 'M2 the beads beside her hand', M_beads, []],
    [91, 91.25, 'M3 TV', M_tv, []], [91.25, 91.5, 'M3 sun', M_sun(1.6), []], [91.5, 91.75, 'M3 clock', M_clock(33), []], [91.75, 92, 'M3 her hand', M_hand, []],
    [92, 92.25, 'M3 his eyes', M_tvEyes, []], [92.25, 92.5, 'M3 a bead', M_bead, []], [92.5, 92.75, 'M3 a sliver of sun', M_sun(.8), []], [92.75, 93, 'M3 her hand, still', M_hand, []],
  ];
  for (const [a, b, n, fn, ev] of mont) S(a, b, n, fn, { ev: [[0, 'cut', { v: b - a < .4 ? .7 : .45 }], ...ev] });
  S(93, 95, 'the cold-open shot, in its place', (lt, u, la) => {
    coldLook(); sun(16, .5, 1.3, '#ff5a22'); const B = beadFall(); momPray(SUJ, { face: 'peace' });
    const pts = B.pts.map(p => p.clone()); const sl = ss(seg(la, .3, 1.35)); pts[32] = pts[32].clone().add(V(.35 * sl, 0, 0));
    if (la >= 1.5) { const p = B.sim(la - 1.5); pts[32] = p; }
    PR.setBeads(pts.slice(0, 33), pts.slice(0, 32).map(p => p.clone()), { p: B.h.clone().add(V(-.3, -.1, .3)), rz: 1.3 });
    const h = B.h; cam({ pos: h.clone().add(V(5.2, 1.7, 5.4)), pos2: h.clone().add(V(4.0, 1.3, 4.2)), at: h.clone().add(V(1.0, -.25, .9)), fov: 32, focus: h.clone().add(V(.8, 0, .6)), aper: 150, span: 7 }, eio(u));
  }, { moving: true, ev: [[1.5, 'beadfall', { v: .9 }]] });
  S(95, 96.5, 'silence: he lifts his head', (lt, u, la) => {
    look('sunset', { k: 2.6 }); const off = la >= 1.15; if (!off) tvOn(la, 22); else PR.setTV(0, false);
    const t = ss(seg(la, .2, .6));
    boyTV(la, { face: la < .2 ? 'absorbed' : { ...FACES.alert, lookX: -.5 }, head: [-.1 * t, -.35 * t, 0], pose: { sh: [[30 * D, .1], [lerp(30, 55, ss(seg(la, .8, 1.05))) * D, .1]], elbow: [60 * D, 70 * D] } });
    const hp = boy.handW(1); PR.remote.visible = true; PR.remote.position.copy(hp.clone().add(V(0, .1, 0))); PR.remote.rotation.set(0, PI / 2, -.4);
    cam(closeOn(boy, { dist: 6, up: .2, fov: 30, side: .15 }));
  }, { ev: [[1.15, 'remote', { v: .5 }], [1.18, 'tvoff', { v: .4 }]] });
  S(96.5, 97.5, 'his eyes slide to the doorway', (lt, u, la) => {
    look('sunset', { k: 2.4 }); PR.setTV(0, false);
    const t = ss(seg(la, .2, .7)); boyTV(la, { face: { ...FACES.alert, eye: 1.05, lookX: -1 * t, brow: .35 * t }, head: [-.05, -.35 - .4 * t, 0] });
    const e = boy.eyesW(); cam({ pos: e.clone().add(V(3.8, .1, -.9)), at: e, fov: 24, focus: e.clone().add(V(.9, 0, 0)), aper: 190, span: 6 });
  });
  S(97.5, 101.5, 'the long take: he comes, he sits beside her', (lt, u, la) => {
    look('sunset', { k: lerp(2.4, 1.7, u) }); sun(16, lerp(.4, -1.6, u), 1.3, '#ff5a22');
    momPray(SUJ, { face: 'peace' }); const B = beadFall();
    const pts = B.pts.slice(0, 32); PR.setBeads([...pts, B.sim(3)], pts.map(p => p.clone()), { p: B.h.clone().add(V(-.3, -.1, .3)), rz: 1.3 });
    const A = V(7.5, FLOOR, -2.2), M = V(L.matHis.x, MAT_Y, -4.6), Bp = V(L.matHis.x, MAT_Y, HIS.z);
    let p, ry, pose, face = { eye: .9, smile: .25, brow: .2 };
    if (la < 2.2) { const w = seg(la, 0, 2.2); p = w < .8 ? A.clone().lerp(M, w / .8) : M.clone().lerp(Bp, (w - .8) / .2); ry = w < .8 ? Math.atan2(M.x - A.x, M.z - A.z) : lerp(Math.atan2(M.x - A.x, M.z - A.z), PI, (w - .8) / .2); pose = pz(null, walkPose(w * 5 * PI, .3)); }
    else { p = Bp; ry = PI; pose = mix(pz(null), JUL, ss(seg(la, 2.3, 2.9))); }
    if (la > 1.0 && la < 1.8) face = { eye: 1, smile: .3, lookX: .6 };
    boy.pose({ ...pose, x: p.x, y: p.y, z: p.z, ry, ground: true, face, head: [la > 3 ? .1 : 0, la > 3 ? .7 : 0, 0] });
    cam({ pos: [-16.2, 3.2, 4.4], pos2: [-14.6, 3.1, 2.8], at: [-3.2, 3.4, -6.2], fov: 40, focus: [-6.4, 2.8, -7], aper: 200, span: 18 }, eio(u));
  }, { moving: true, ev: [[.3, 'step', { v: .3 }], [.75, 'step', { v: .3 }], [1.2, 'step', { v: .3 }], [1.65, 'step', { v: .3 }], [2.1, 'step', { v: .3 }], [2.6, 'mat', { v: .3 }], [3.0, 'tick', { v: .6 }], [4.0, 'tick', { v: .6 }]] });
  S(101.5, 102.5, 'the last sliver of sun goes', (lt, u, la) => { const g = ss(seg(lt, .2, .7)); winCard(g < .5 ? 'sunset' : 'dusk', 16, lerp(.6, -2.6, g), 1.3, '#ff4a1a', { k: lerp(1.6, 1, g) }); }, { moving: true, ev: [[0, 'tick', { v: .6 }]] });
  S(102.5, 103.5, 'his hand to her shoulder', (lt, u, la) => {
    look('dusk', { lamp: 30 }); momPray(SUJ, { face: 'peace' });
    const r = ss(seg(la, .1, .8));
    boyPray(pz('julus', { sh: [[lerp(30, 70, r) * D, .05], [30 * D, .05]], elbow: [lerp(55, 20, r) * D, 55 * D], shYaw: [lerp(0, -.6, r), 0], twist: -.35 * r }), { kufi: false, face: { eye: .9, brow: .3 }, head: [.25, .6, 0] });
    const s = mom.world(mom.torso, 1.4, 2.2, 0); cam({ pos: [-5.6, 5.4, 2.6], at: [-6.6, 2.2, -8.2], fov: 32, focus: boy.handW(0), aper: 180, span: 12 });
  }, { ev: [[.85, 'cloth', { v: .25 }]] });
  // she tips over, rigid as a toy; the beads scatter
  let SCAT = null;
  const scatter = () => {
    if (SCAT) return SCAT; ctx.reset(); momPray(SUJ); const h = mom.handW(0, -.2); const pts = strand(h); const R = mulberry(77);
    SCAT = pts.map((p, i) => { const a = R() * PI * 2, sp = 4 + R() * 12; return beadSim(p.clone().add(V(0, .05, 0)), V(Math.cos(a) * sp + 3, 6 + R() * 10, Math.sin(a) * sp), 8); });
    return SCAT;
  };
  const fallAngle = t => { if (t < 0) return 0; const a = .5 * 24 * t * t; if (a < 1.32) return a; const tb = Math.sqrt(2 * 1.32 / 24), d = t - tb; return 1.32 - Math.max(0, Math.sin(d * 14) * .12 * Math.exp(-d * 9)); };
  const momFallen = (t) => { momPray(SUJ, { face: { eye: 0, brow: 0, smile: 0 }, roll: -fallAngle(t), ground: true }); };
  S(103.5, 104, 'she tips over; the beads scatter', (lt, u, la) => {
    look('dusk', { lamp: 30 }); const S2 = scatter(); momFallen(lt); const tb = Math.max(0, lt - .33);
    PR.setBeads(S2.map(s => s(tb)), null, { p: S2[0](tb).clone().add(V(.2, 0, 0)), rz: 1.4 });
    boyPray(pz('julus', { sh: [[70 * D, .05], [30 * D, .05]], elbow: [20 * D, 55 * D], shYaw: [-.6, 0], twist: -.35 }), { kufi: false, face: 'shock', head: [.25, .6, 0] });
    cam({ pos: [-14.6, 3.1, 2.8], at: [-3.2, 3.4, -6.2], fov: 40, focus: [-6.4, 2.8, -7], aper: 200, span: 18, shake: lt > .08 ? .3 : 0 });
  }, { moving: true, ev: [[.33, 'thud', { v: 1 }], [.35, 'scatter', { v: 1 }]] });
  S(104, 105, 'his face', (lt, u, la) => {
    look('dusk', { lamp: 30 }); const S2 = scatter(); momFallen(.5 + lt); PR.setBeads(S2.map(s => s(.17 + lt)), null, null);
    boyPray(pz('julus', { sh: [[60 * D, .2], [50 * D, .2]], elbow: [40 * D, 40 * D] }), { kufi: false, face: { ...FACES.shock, lookX: .6, lookY: .5 }, head: [.35, .7, 0] });
    const e = boy.eyesW(); cam({ pos: e.clone().add(V(-3.4, .2, -3.0)), at: e.clone().add(V(0, -.4, 0)), fov: 26, focus: e.clone().add(V(-.6, 0, -.6)), aper: 190, span: 7 });
  }, { ev: [[.15, 'gasp_b', { v: 1 }]] });
  // smash cut: red/blue fragments
  const flash = (red, f) => { const on = f % 4 < 3; set.amb1.intensity = red && on ? 1200 : 0; set.amb2.intensity = !red && on ? 1200 : 0; set.amb1.position.set(-7, 12, -18); set.amb2.position.set(-2, 12, -18); };
  const frags = [
    ['F his face, red', true, (la) => { boyPray(pz('julus'), { kufi: false, face: 'shock', head: [.2, .5, 0] }); const e = boy.eyesW(); cam({ pos: e.clone().add(V(-2.8, 0, -2.6)), at: e, fov: 26, focus: e.clone().add(V(-.6, 0, -.6)), aper: 190, span: 7 }); }],
    ['F the doorway', false, () => { cam({ pos: [-3, 6.5, 2], at: [6, 6, -2], fov: 34, focus: [6, 6, -2], aper: 200, span: 12, shake: .2 }); }],
    ['F beads on the floor', true, () => { const S2 = scatter(); PR.setBeads(S2.map(s => s(6)), null, null); cam({ pos: [-6.5, 3.6, -4.5], at: [-6.8, FLOOR, -8], fov: 34, focus: [-6.8, FLOOR, -7.6], aper: 180, span: 8 }); }],
    ['F her slipper', false, () => { PR.slipper.visible = true; PR.slipper.position.set(-7.2, FLOOR, -2.4); PR.slipper.rotation.set(0, .6, .25); cam({ pos: [-4.4, 3.0, 1.4], at: [-7.2, FLOOR + .4, -2.4], fov: 30, focus: [-7.2, FLOOR + .5, -2.4], aper: 180, span: 8 }); }],
    ['F a stretcher wheel', true, (la) => { PR.wheel.visible = true; const x = lerp(-2, -10, la * 4); PR.wheel.position.set(x, FLOOR + 1.55, -1.5); PR.tire.rotation.z = la * 20; cam({ pos: [-6, 2.4, 3.5], at: [-6, 1.8, -1.5], fov: 34, focus: [-6, 1.8, -1.5], aper: 160, span: 8 }); }],
    ['F his face, crying', false, () => { boyPray(pz('julus', { sh: [[40 * D, .2], [40 * D, .2]], elbow: [60 * D, 60 * D] }), { kufi: false, face: 'cry', head: [.1, .3, 0] }); cam(closeOn(boy, { dist: 5.2, fov: 30, side: .25 })); }],
    ['F the clock', true, () => { clockInsert(41, 9, 6, { dist: 7.4 }); }],
    ['F two empty mats', false, () => { cam({ pos: [-6.8, 17, -6.6], at: [-6.8, FLOOR, -8.4], fov: 38, focus: [-6.8, FLOOR, -8.4], aper: 100, span: 12 }); }],
  ];
  frags.forEach(([n, red, fn], i) => S(105 + i * .25, 105.25 + i * .25, n, (lt, u, la, f) => { look('dusk', { lamp: 0, env: .1, k: .4 }); flash(red, f); fn(la); }, { moving: true, ev: i === 0 ? [[0, 'stab', { v: 1 }], [0, 'siren', { d: 3.2, v: .9 }]] : [[0, 'cut', { v: .5 }]] }));
  S(107, 108, 'outside: red and blue on the walls; the siren leaves', (lt, u, la, f) => {
    look('dusk', { lamp: 40, k: .6 }); const red = Math.floor(lt * 6) % 2 === 0;
    set.amb1.intensity = red ? 1600 : 0; set.amb2.intensity = red ? 0 : 1600; set.amb1.position.set(-2, 6, -24); set.amb2.position.set(2, 6, -24);
    PR.lightbar.visible = true; PR.lightbar.position.set(lerp(0, 14, u), 3.6, -26); PR.lbR.material.emissiveIntensity = red ? 3 : .2; PR.lbB.material.emissiveIntensity = red ? .2 : 3;
    cam({ pos: [-4, 7.5, -44], at: [-3, 8, -14], fov: 40, focus: [-4, 8, -15], aper: 120, span: 30 });
  }, { moving: true });
  S(108, 110, 'black', () => { ctx.black = true; }, { black: true });

  // =========================================================================================
  // ISHA — night (110–132)
  // =========================================================================================
  const nightLook = (o) => { look('night', o); moon(-18, 34); };
  const BOYSIT = { x: -6.75, y: FLOOR, z: -2.6, ry: PI, ground: true };
  S(110, 114, 'alone', (lt, u, la) => {
    nightLook(); boy.pose({ ...pz('hug'), ...BOYSIT, face: { eye: .6, brow: .9, smile: -.4, lookY: .8, tears: .5 } });
    const S2 = scatter(); PR.setBeads(S2.map(s => s(8)), null, null);
    cam({ pos: [3.8, 15.5, 12.5], at: [-9.5, 3.5, -7.5], fov: 40, focus: boy.headW(1), aper: 160, span: 26 });
  }, { ev: [[0, 'tick', { v: .6 }], [1, 'tick', { v: .6 }], [2, 'tick', { v: .6 }], [3, 'tick', { v: .6 }], [2.4, 'sob_b', { d: .8, v: .3 }]] });
  S(114, 115, 'the beads in moonlight', (lt, u) => {
    nightLook(); const S2 = scatter(); PR.setBeads(S2.map(s => s(8)), null, null);
    cam({ pos: [-4.8, 2.6, -3.6], pos2: [-5.4, 2.1, -4.6], at: [-7.2, FLOOR, -7.6], fov: 34, focus: [-7, FLOOR, -7.2], aper: 160, span: 8 }, eio(u));
  }, { moving: true, ev: [[0, 'tick', { v: .6 }]] });
  // picking up the beads: each one a note of her lullaby
  const pickPose = (la, reach) => boy.pose({ ...pz('sitKnees', { sh: [[lerp(50, 85, reach) * D, .1], [50 * D, .1]], elbow: [lerp(60, 20, reach) * D, 60 * D], waist: .2 + reach * .5 }), ...BOYSIT, z: -4.2, face: { eye: .7, brow: .8, smile: -.3, lookY: 1, tears: .6 }, head: [.5, 0, 0] });
  S(115, 116, 'he picks up one bead', (lt, u, la) => {
    nightLook(); const S2 = scatter(); const r = ss(seg(la, 0, .4)) * (1 - ss(seg(la, .55, .95)));
    pickPose(la, r); const hp = boy.handW(0, -.3);
    const bs = S2.map(s => s(8)); const near = bs.reduce((b, p, i) => p.distanceTo(V(-6.8, FLOOR, -7)) < bs[b].distanceTo(V(-6.8, FLOOR, -7)) ? i : b, 0);
    if (la > .45) bs[near] = hp.clone(); PR.setBeads(bs, null, null);
    cam({ pos: hp.clone().add(V(3.6, 2.6, 2.8)), at: hp.clone().add(V(0, -.6, 0)), fov: 32, focus: hp, aper: 180, span: 8 });
  }, { ev: [[.45, 'bead', { v: .8, note: 0 }]] });
  const threadShot = (k) => (lt, u, la) => {
    nightLook({ lamp: 80 }); pickPose(la, .3);
    const hp = boy.handW(0, -.2), hp2 = boy.handW(1, -.2);
    const pts = []; for (let i = 0; i < 6 + k * 6; i++) pts.push(hp.clone().lerp(hp2, i / 30).add(V(0, -Math.sin(i / 30 * PI) * .6, 0)));
    PR.setBeads(pts, pts.map(p => p.clone()), null);
    if (k === 2) { const e = boy.eyesW(); cam({ pos: e.clone().add(V(.5, -.4, -3.8)), at: e, fov: 26, focus: e.clone().add(V(0, 0, -.9)), aper: 190, span: 6 }); return; }
    const m = hp.clone().lerp(hp2, .5); cam({ pos: m.clone().add(V([2.8, -2.2, 0, 2.4][k], 2.4, -3.2)), at: m, fov: 28, focus: m, aper: 180, span: 7 });
  };
  S(116, 116.5, 'threading', threadShot(0), { ev: [[0, 'bead', { v: .8, note: 1 }]] });
  S(116.5, 117, 'threading', threadShot(1), { ev: [[0, 'bead', { v: .8, note: 2 }]] });
  S(117, 117.5, 'his wet eyes', threadShot(2), { ev: [[0, 'bead', { v: .7, note: 3 }], [.1, 'sob_b', { d: .4, v: .35 }]] });
  S(117.5, 118, 'the knot', threadShot(3), { ev: [[0, 'bead', { v: .8, note: 4 }]] });
  S(118, 119, 'whole again', (lt, u, la) => {
    nightLook({ lamp: 90 }); boy.pose({ ...pz('sitKnees', { sh: [[95 * D, .1], [50 * D, .1]], elbow: [30 * D, 60 * D] }), ...BOYSIT, z: -4.2, face: { eye: .8, brow: .7, tears: .6 }, head: [-.1, 0, 0] });
    const hp = boy.handW(0, -.1); const sw = Math.sin(la * 7) * .15;
    const pts = []; for (let i = 0; i < 33; i++) { const a = i / 33 * PI * 2; pts.push(hp.clone().add(V(Math.sin(a) * .95 + sw * Math.sin(a), -.95 - Math.cos(a) * .95, Math.sin(a) * .2))); }
    PR.setBeads(pts, [...pts, pts[0]].map(p => p.clone()), { p: hp.clone().add(V(sw, -2.25, 0)), rz: sw });
    cam({ pos: hp.clone().add(V(.4, -.7, 4.4)), pos2: hp.clone().add(V(.3, -.8, 3.7)), at: hp.clone().add(V(0, -1.0, 0)), fov: 30, focus: hp.clone().add(V(0, -1, 0)), aper: 200, span: 6 }, eio(u));
  }, { moving: true, ev: [[0, 'bead', { v: .9, note: 5 }]] });
  const boySink = (o = {}) => { boy.pose({ ...pz(null, o.pose ?? { sh: [[75 * D, -.12], [75 * D, -.12]], elbow: [35 * D, 35 * D], shYaw: [.35, -.35] }), ...SINK, z: SINK.z - .4, y: FLOOR + 1.6, face: o.face ?? { eye: .6, brow: .7, lookY: 1, tears: .4 }, head: o.head ?? [.45, 0, 0], kufi: !!o.kufi }); PR.stool.visible = true; PR.stool.position.set(SINK.x, FLOOR - .4, SINK.z - .2); };
  S(119, 120, 'the tap; water', (lt, u, la) => {
    nightLook({ lamp: 70 }); boySink({ pose: { sh: [[95 * D, -.1], [40 * D, -.1]], elbow: [30 * D, 40 * D] } }); if (la > .3) water(true, la);
    cam({ pos: [-22.4, 10.6, -12.2], at: [-26.4, 7.0, -10.0], fov: 34, focus: [-26.5, 7.6, -10.8], aper: 180, span: 10 });
  }, { ev: [[.3, 'water', { d: 3.2, v: .75 }], [.2, 'tap', { v: .6 }]] });
  const wudu = [
    ['wudu: hands', { sh: [[75 * D, -.12], [75 * D, -.12]], elbow: [35 * D, 35 * D], shYaw: [.35, -.35] }, [.45, 0, 0], 'hands'],
    ['wudu: face', { sh: [[120 * D, .1], [120 * D, .1]], elbow: [120 * D, 120 * D], shYaw: [.4, -.4] }, [.1, 0, 0], 'face'],
    ['wudu: arms', { sh: [[70 * D, -.1], [55 * D, .2]], elbow: [70 * D, 40 * D], shYaw: [1.0, 0] }, [.4, 0, 0], 'arms'],
    ['wudu: head', { sh: [[150 * D, .2], [150 * D, .2]], elbow: [95 * D, 95 * D] }, [.2, 0, 0], 'head'],
  ];
  wudu.forEach(([n, pose, head, what], i) => S(120 + i * .5, 120.5 + i * .5, n, (lt, u, la) => {
    nightLook({ lamp: 70 }); boySink({ pose, head, face: what === 'face' ? { eye: 0, brow: .5, tears: 0 } : undefined }); water(true, la);
    if (what === 'face') { const e = boy.eyesW(); PR.drops.forEach((d, k) => { d.position.copy(e.clone().add(V((hash(k + la * 12) - .5) * 1.6, -(hash(k * 3 + la * 12)) * 1.6, .9))); }); cam({ pos: e.clone().add(V(2.2, .5, -3.6)), at: e, fov: 30, focus: e.clone().add(V(0, 0, -.9)), aper: 180, span: 8 }); }
    else { const m = what === 'head' ? boy.headW(2.2) : boy.handW(0).add(boy.handW(1)).multiplyScalar(.5); cam({ pos: m.clone().add(V(4.0, 2.6, -2.2)), at: m, fov: 30, focus: m, aper: 180, span: 8 }); }
  }, { ev: [[0, 'splash', { v: .7 }]] }));
  S(122, 123, 'the kufi', (lt, u, la) => {
    nightLook({ lamp: 110 }); const d = ss(seg(la, .1, .55));
    boy.pose({ ...pz(null, { sh: [[150 * D, .2], [150 * D, .2]], elbow: [95 * D, 95 * D] }), x: -6.2, y: FLOOR, z: -2.6, ry: PI * .85, ground: true, face: { eye: .7, brow: .6, smile: -.1, lookY: -.3 }, kufi: true });
    boy.kufi.position.y = 2.1 + (1 - d) * .7;
    const h = boy.headW(1.4); cam({ pos: h.clone().add(V(-1.0, .3, -6.6)), at: h.clone().add(V(0, -.2, 0)), fov: 30, focus: h, aper: 200, span: 8 });
  }, { ev: [[.3, 'cloth', { v: .4 }]] });
  S(123, 124, 'he lays the beads on her mat', (lt, u, la) => {
    nightLook({ lamp: 110 }); const r = ss(seg(la, 0, .6));
    boy.pose({ ...pz('sitKnees', { sh: [[lerp(70, 85, r) * D, .1], [50 * D, .1]], elbow: [lerp(40, 10, r) * D, 60 * D], waist: .3 + r * .4 }), x: L.matHer.x + .2, y: MAT_Y, z: L.matHer.z + 5.6, ry: PI, ground: true, face: { eye: .6, brow: .6, lookY: 1, tears: .3 }, head: [.5, 0, 0], kufi: true });
    const c = V(L.matHer.x, MAT_Y + .17, L.matHer.z - 1.2), hp = boy.handW(0, -.2);
    const at = la < .65 ? hp.clone().lerp(c, r) : c;
    const pts = []; for (let i = 0; i < 33; i++) { const a = i / 33 * PI * 2; pts.push(V(at.x + Math.sin(a) * 1.0, la < .65 ? at.y - .9 - Math.cos(a) * .9 * (1 - r) : c.y, at.z + Math.cos(a) * (la < .65 ? .2 + r * .7 : .9))); }
    PR.setBeads(pts, [...pts, pts[0]].map(p => p.clone()), { p: V(at.x, la < .65 ? at.y - 2 * (1 - r) : c.y, at.z + 1.2), rx: la < .65 ? 0 : PI / 2 });
    cam({ pos: [L.matHer.x + 4.2, 5.6, L.matHer.z + 2.8], at: [L.matHer.x, MAT_Y + .4, L.matHer.z - .4], fov: 34, focus: c, aper: 200, span: 10 });
  }, { ev: [[.6, 'bead', { v: .5 }]] });
  const herBeads = () => { const c = V(L.matHer.x, MAT_Y + .17, L.matHer.z - 1.2); const pts = []; for (let i = 0; i < 33; i++) { const a = i / 33 * PI * 2; pts.push(V(c.x + Math.sin(a) * 1.0, c.y, c.z + Math.cos(a) * .9)); } PR.setBeads(pts, [...pts, pts[0]].map(p => p.clone()), { p: V(c.x, c.y, c.z + 1.6), rx: PI / 2 }); };
  S(124, 126, 'he stands and raises his hands (thesis, night)', (lt, u, la) => {
    nightLook({ lamp: 110 }); herBeads(); boyPray(seq(la, [[0, pz(null, { face: PRAYF })], [.8, pz('takbir', { face: { eye: .6, brow: .4 } })], [1.6, pz('qiyam', { face: PRAYF })]], .35));
    cam(THESIS);
  }, { ev: [[.6, 'cloth', { v: .3 }]] });
  S(126, 127, 'his face, eyes closed', (lt, u, la) => {
    nightLook({ lamp: 110 }); herBeads(); boyPray(pz('qiyam'), { face: { eye: 0, brow: .55, smile: -.15, tears: .5 } });
    const h = boy.headW(1.2); cam({ pos: h.clone().add(V(.5, .3, -5.6)), at: h, fov: 28, focus: h, aper: 220, span: 6 });
  }, { ev: [[.2, 'breath_b', { v: .6 }]] });
  S(127, 128, 'his bow', (lt, u, la) => {
    nightLook({ lamp: 110 }); herBeads(); boyPray(seq(la, [[0, pz('qiyam')], [.45, pz('ruku')]], .35), { face: PRAYF });
    const h = boy.headW(1.0); cam({ pos: h.clone().add(V(8.4, 1.3, 2.2)), at: h.clone().add(V(0, -1.0, 0)), fov: 34, focus: h, aper: 190, span: 12 });
  }, { ev: [[.2, 'cloth', { v: .25 }]] });
  S(128, 132, 'his sujood; he weeps', (lt, u, la) => {
    nightLook({ lamp: 110 }); herBeads();
    const shake = la > 1.2 ? Math.sin(la * 22) * .045 * seg(la, 1.2, 1.8) : 0;
    boyPray(seq(la, [[0, pz('julus')], [.5, pz('sujood')]], .45), { face: { squeeze: la > 1.2 ? 1 : 0, eye: 0, brow: .9, smile: -.6, open: .2, tears: .8 }, pz: shake });
    boy.torso.rotation.z = shake * 1.5;
    const h = (() => { boyPray(pz('sujood')); const x = boy.headW(1.2); boyPray(seq(la, [[0, pz('julus')], [.5, pz('sujood')]], .45), { face: { squeeze: la > 1.2 ? 1 : 0, eye: 0, brow: .9, smile: -.6, open: .2, tears: .8 } }); boy.torso.rotation.z = shake * 1.5; return x; })();
    const c = MC(h); c.pos2 = c.pos.clone().lerp(h, .3); cam(c, eio(u));
  }, { moving: true, ev: [[1.2, 'sob_b', { d: 2.6, v: .8 }], [0, 'tick', { v: .4 }], [2, 'tick', { v: .4 }]] });

  // =========================================================================================
  // FAJR again — dawn (132–154)
  // =========================================================================================
  S(132, 133, 'black: one ring', () => { ctx.black = true; }, { black: true, ev: [[.5, 'alarm', { d: .22, v: .9 }]] });
  S(133, 134, 'his hand already on the clock', (lt, u, la) => {
    look('predawn'); PR.blanket.visible = false;
    boy.pose({ ...pz('sitChair', { sh: [[0, .1], [55 * D, -.6]], elbow: [.3, 20 * D] }), x: 22.4, y: FLOOR, z: -9.6, ry: -PI / 2 + .3, ground: true, face: { eye: .7, brow: .5 }, head: [.2, -.3, 0], kufi: true });
    const a = PR.alarm.position; cam({ pos: a.clone().add(V(-3.8, 3.4, 5.4)), at: a.clone().add(V(.6, 1.4, 0)), fov: 32, focus: a.clone().add(V(0, 1.6, .2)), aper: 160, span: 10 });
  });
  S(134, 136, 'the doorway, empty; no knock', (lt, u, la) => {
    look('predawn', { hall: 0 }); PR.blanket.visible = false;
    const t = ss(seg(la, .2, .7)); boy.pose({ ...pz('sitChair'), x: 22.4, y: FLOOR, z: -9.6, ry: -PI / 2 + .3, ground: true, face: { eye: .8, brow: .7, smile: -.1, lookX: -.3 }, head: [.05, -.2 - t * .5, 0], kufi: true });
    cam({ pos: [24.8, 7.8, -12.2], at: [6, 6, -1.8], fov: 34, focus: [6, 6.5, -1.8], aper: 220, span: 22 });
  }, { ev: [[0, 'tick', { v: .7 }], [1, 'tick', { v: .7 }]] });
  S(136, 138, 'he prays alone (thesis, dawn)', (lt, u, la) => {
    look('dawn'); sun(-30, -1); herBeads(); boyPray(seq(la, [[0, pz('qiyam', { face: PRAYF })], [.6, pz('takbir', { face: PRAYF })], [1.4, pz('qiyam', { face: PRAYF })]], .35));
    cam(THESIS);
  }, { ev: [[.4, 'cloth', { v: .3 }]] });
  S(138, 139, 'window: the rim close', () => winCard('dawn', -30, 2.6), { ev: [[0, 'tick', { v: .6 }]] });
  S(139, 140, 'his sujood', (lt, u, la) => { look('dawn'); herBeads(); boyPray(pz('sujood'), { face: { eye: 0, brow: .3 } }); const h = boy.headW(1.2); cam(MC(h)); }, { ev: [[.3, 'breath_b', { v: .4 }]] });
  S(140, 143, 'his salam: right… then left, to her empty mat', (lt, u, la) => {
    look(la < 2.9 ? 'dawn' : 'sunrise'); herBeads();
    const r = ss(seg(la, .35, .6)), l = ss(seg(la, 1.4, 1.75));
    boyPray(pz('julus'), { head: [.05, lerp(0, -1.15, r) + l * 2.35, 0], face: la < 1.75 ? PRAYF : { eye: .75, brow: .75, smile: -.2, lookY: .55, tears: ss(seg(la, 1.9, 2.7)) } });
    const h = boy.headW(1.2); cam({ pos: h.clone().add(V(-.4, .4, -5.8)), pos2: h.clone().add(V(-.3, .35, -4.8)), at: h.clone().add(V(0, -.1, 0)), fov: 30, focus: h, aper: 230, span: 8 }, eio(seg(la, 1.6, 3)));
  }, { moving: true, ev: [[.4, 'cloth', { v: .15 }], [1.45, 'cloth', { v: .15 }]] });
  S(143, 144, 'sunrise on her empty mat', (lt, u, la) => {
    look('sunrise', { k: lerp(1.5, 4.6, ss(seg(lt, 0, .6))) }); herBeads(); boyPray(pz('julus'), { head: [.05, 1.2, 0], face: 'resolve' });
    cam({ pos: [L.matHer.x - 2.4, 3.6, L.matHer.z + 3.6], at: [L.matHer.x, MAT_Y, L.matHer.z - .8], fov: 34, focus: [L.matHer.x, MAT_Y, L.matHer.z - 1.2], aper: 180, span: 10 });
  }, { moving: true, ev: [[0, 'swell', { d: 2.5, v: .9 }]] });
  S(144, 150, 'the crane: a small house on a desk', (lt, u, la) => {
    look('sunrise', { k: 4.4, env: lerp(.4, .5, u), bg: lerp(.2, .3, u) }); sun(-30, 9); herBeads();
    boyPray(pz('julus'), { head: [.1, 0, 0], face: { eye: 0, brow: .25, smile: .1, tears: .3 } });
    const w = eio(seg(lt, .3, 6));
    const h = boy.headW(1.0);
    const pos = h.clone().add(V(0, 1.2, 6)).lerp(V(28, 92, 150), w), at = h.clone().lerp(V(-2, 2, -12), ss(w));
    cam({ pos, at, fov: lerp(32, 36, w), focus: camera.position.distanceTo(at) > 0 ? at : at, aper: lerp(260, 60, w), span: lerp(12, 60, w) });
  }, { moving: true });
  S(150, 154, 'black: three soft taps', () => { ctx.black = true; }, { black: true, ev: [[.5, 'knock', { v: .45 }], [1.0, 'knock', { v: .45 }], [1.5, 'knock', { v: .6 }]] });

  // pre-simulate the beads once, then leave the world clean
  beadFall(); scatter(); ctx.reset();
  // make sure the cut is contiguous
  for (let i = 1; i < list.length; i++) if (Math.abs(list[i].t0 - list[i - 1].t1) > 1e-6) console.error('gap/overlap at shot', list[i].n, list[i - 1].t1, list[i].t0);
  return { list, dur: DUR };
}

// sound and cue events, absolute film time
export function events(sr) {
  const ev = [];
  for (const s of sr.list) for (const [t, type, o] of s.ev) ev.push({ t: +(s.t0 + t).toFixed(4), type, shot: s.n, ...(o || {}) });
  return ev.sort((a, b) => a.t - b.t);
}
