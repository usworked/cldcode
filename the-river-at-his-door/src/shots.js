// SHOT KINDS: each one poses a set (its state) and the camera, for local time tl (seconds) and progress u (0..1).
// Returns { set, cam: { pos, look, fov, near, far, up }, sh: [target, radius], ht }.
import * as THREE from 'three';
import { setNight, setDusk, setLamps, setRing, setSeason, setHalftone } from './engine/memphis.js';
import { V3, lerp, c01, sm, io, eo, ei, seg, backOut, spring, hash } from './lib.js';
import { drawPhone, drawClock, drawLaptop } from './screens.js';
import { POSE, poseAt, walkPose, mixPose } from './man.js';
import { MAT_C, QIBLA_YAW } from './sets/room.js';
import { zr, RW, HOUSE, DOOR, WIN, STEP, MINARET, MOSQUE, MOSQUE_DOOR, CAFE, TOWER, BRIDGE_X } from './sets/town.js';
import { ll, MAKKAH, HOMETOWN, R_EARTH } from './sets/planet.js';

const ROOM_TOD = {
  night: { n: 0.82, d: 0, bg: '#2C2752' }, predawn: { n: 0.8, d: 0.1, bg: '#2C2752' }, dawn: { n: 0.3, d: 0.55, bg: '#E7D3EC' },
  morning: { n: 0, d: 0, bg: '#F3E9D6' }, noon: { n: 0, d: 0, bg: '#F3E9D6' }, afternoon: { n: 0, d: 0, bg: '#F6E6CF' }, dusk: { n: 0.4, d: 1, bg: '#E8C6C6' }, evening: { n: 0.6, d: 0.3, bg: '#463A7A' },
};
// his room loses its colour with every missed prayer; the wave from the mat brings it back
export function drainAt(t) {
  if (t < 54) return 0.08 + 0.22 * (t / 54);
  if (t < 60) return 0.3 + 0.05 * ((t - 54) / 6);
  if (t < 74) return 0.35 + 0.55 * sm((t - 60) / 12);
  if (t < 109.5) return 0.9;
  return 0;
}
export function dustAt(t) { if (t < 60) return 0.3 + 0.25 * (t / 60); if (t < 74) return 0.55 + 0.45 * sm((t - 60) / 12); if (t < 101.2) return 1; return 0; }

const ph = (p, tl, u) => {   // the phone screen for this moment (optional switch to `then` at a fraction)
  let s = p.screen;
  if (p.then && u >= p.then[0]) s = { ...s, ...p.then[1], tap: undefined };
  if (s.mode === 'alarm') s = { ...s, pulse: 0.5 + 0.5 * Math.sin(tl * 9) };
  if (s.mode === 'note') s = { ...s, typed: p.typed ? sm(seg(u, p.typed[0], p.typed[1] || 0.0001)) : 1 };
  if (s.mode === 'game' && s.over && p.tapAt !== undefined) s = { ...s, tap: u > p.tapAt };
  if (s.mode === 'banner' && p.swipe) s = { ...s, swipe: io(seg(u, p.swipe[0], p.swipe[1])) };
  if (p.dieAt !== undefined && u > p.dieAt) s = { mode: 'dark' };
  return s;
};
const roomBase = (p, t, W, extra = {}) => {
  const td = ROOM_TOD[p.tod || 'night'];
  setNight(td.n); setDusk(td.d); W.room.scene.background.set(td.bg);
  return { tod: p.tod || 'night', drain: p.drain ?? drainAt(t), dust: p.dust ?? dustAt(t), bed: 'sleep', mat: { mode: 'rolled' }, ...extra };
};
const roomLamps = (st, W, extra = []) => {
  const L = [...extra];
  if (st.phoneGlow) { const p = st.phoneOnBed ? W.room.P.bedPhone() : W.room.P.phone(); L.push([p.x, 0.6, p.z, 0.3]); }
  if (st.lamp) L.push([-0.77, 0.8, -1.9, 1.5]);
  setLamps(L);
};
const look = (pos, lk, fov = 30, o = {}) => ({ pos, look: lk, fov, near: o.near ?? 0.02, far: o.far ?? 80, up: o.up });

export const KINDS = {
  // ---------------- ROOM ----------------
  phone(p, tl, u, t, W) {
    const st = roomBase(p, t, W, { buzz: p.buzz === true || (typeof p.buzz === 'number' && u < p.buzz), clockBuzz: false, phoneGlow: false, bed: p.bed || 'sleep' });
    if (p.tod === 'dawn') st.bed = t > 119 ? 'made' : 'sleep';
    drawPhone(ph(p, tl, u)); drawClock(p.screen.clock || p.screen.time || '05:12', true, true);
    W.room.update(st, t); roomLamps(st, W);
    const c = W.room.P.phone();
    const off = V3(0.11, 0.36, 0.2).multiplyScalar(1 - 0.06 * u);
    return { set: 'room', cam: look(c.clone().add(off), c.clone().add(V3(0, 0, 0.005)), 26, { near: 0.01, far: 12 }), sh: [c, 0.6], ht: 0.05 };
  },
  phoneBed(p, tl, u, t, W) {   // the phone glowing on the blanket next to his head
    const st = roomBase(p, t, W, { bed: 'phone', phoneOnBed: true, phoneGlow: true });
    drawPhone(ph(p, tl, u));
    W.room.update(st, t); roomLamps(st, W);
    const c = W.room.P.bedPhone();
    const off = V3(0.1, 0.34, 0.2).multiplyScalar(1 - 0.08 * u);
    return { set: 'room', cam: look(c.clone().add(off), c.clone(), 26, { near: 0.01, far: 12 }), sh: [c, 0.7], ht: 0.05 };
  },
  clock(p, tl, u, t, W) {
    const st = roomBase(p, t, W, { clockBuzz: !!p.buzz });
    let time = p.time; if (p.then && u >= p.then[0]) time = p.then[1];
    drawClock(time, p.blink ? Math.floor(tl * 4) % 2 === 0 : true, true);
    W.room.update(st, t); roomLamps(st, W);
    const c = W.room.P.clock(), f = V3(Math.sin(0.42), 0, Math.cos(0.42));
    return { set: 'room', cam: look(c.clone().addScaledVector(f, 0.34 - 0.04 * u).add(V3(0.02, 0.09, 0)), c.clone().add(V3(0, 0.05, 0)), 26, { near: 0.01, far: 12 }), sh: [c, 0.6], ht: 0.05 };
  },
  tap(p, tl, u, t, W) {
    const st = roomBase(p, t, W, { dripPh: c01((p.drip || 0) + u * 0.5 / 1) });
    W.room.update(st, t); roomLamps(st, W, [[-2.0, 1.0, 0.9, 0.8]]);
    const c = W.room.P.tap;
    return { set: 'room', cam: look(c.clone().add(V3(0.02, 0.05, 0.3)), c.clone().add(V3(-0.06, -0.035, 0)), 30, { near: 0.01, far: 12 }), sh: [c, 0.6], ht: 0.04 };
  },
  window(p, tl, u, t, W) {
    const st = roomBase(p, t, W, { sun: p.sun !== undefined ? p.sun + 0.15 * u : undefined });
    W.room.update(st, t); roomLamps(st, W);
    const k = (p.push || 0.1) * io(u);
    const pos = V3(0.45, 1.3, 0.7).lerp(V3(0.25, 1.45, -0.6), k);
    return { set: 'room', cam: look(pos, V3(0.15, 1.62, -2.2), 32), sh: [V3(0, 1, -1.5), 3], ht: 0.25 };
  },
  windowMoon(p, tl, u, t, W) {
    const st = roomBase(p, t, W, { moon: true, moonX: 300, moonY: 170 });
    W.room.update(st, t); roomLamps(st, W);
    const pos = V3(0.2, 1.38, -0.5).lerp(V3(0.28, 1.5, -1.2), io(u) * (p.push || 0.2) * 3);
    return { set: 'room', cam: look(pos, V3(0.5, 1.84, -3.0), 30), sh: [V3(0, 1, -1.5), 3], ht: 0.2 };
  },
  matCorner(p, tl, u, t, W) {
    const st = roomBase(p, t, W, { stripe: p.stripe ?? true, motes: true });
    W.room.update(st, t); roomLamps(st, W);
    const k = (p.push || 0.08) * io(u);
    const pos = V3(1.75, 0.95, -0.8).lerp(V3(1.2, 0.55, -1.75), k);
    return { set: 'room', cam: look(pos, V3(1.12, 0.38, -1.98), 32, { near: 0.01 }), sh: [V3(1.1, 0.3, -1.8), 1.2], ht: 0.12 };
  },
  roomWide(p, tl, u, t, W) {
    const st = roomBase(p, t, W, { bed: p.bed || 'sleep', buzz: !!p.buzz, phoneGlow: p.tod !== 'dawn' && (p.buzz || p.bed === 'phone'), lamp: false });
    if (p.turn) st.turn = sm(seg(u, p.turn[0], p.turn[1]));
    if (p.bed === 'phone') { st.phoneOnBed = true; drawPhone({ mode: 'note', text: 'tomorrow', clock: '23:40', light: false }); }
    if (p.mat === 'flat') st.mat = { mode: 'flat' };
    if (p.manAt === 'mat') st.man = { pose: POSE.jalsa, x: MAT_C.x - Math.sin(QIBLA_YAW) * 0.38, z: MAT_C.z + Math.cos(QIBLA_YAW) * 0.38, yaw: Math.PI + QIBLA_YAW, kufi: true };
    if (p.sitUp) {   // he sits up on the edge of the bed, the bedside lamp clicks on
      st.bed = 'empty'; st.lamp = u > (p.lampAt ?? 0.5);
      const k = sm(seg(u, 0.05, 0.45));
      st.man = { pose: mixPose(POSE.bedEdge, POSE.stand, sm(seg(u, 0.7, 1))), x: lerp(-1.15, -0.95, k), z: -0.75, y: 0, yaw: Math.PI / 2 + 0.25 };
    }
    if (p.tod === 'dawn') st.minaretLit = false;
    if (p.buzz) drawPhone(ph({ screen: { mode: 'alarm', time: '05:12', clock: '05:12', label: 'Fajr', sub: 'Sunrise 05:43' } }, tl, u));
    if (p.tod === 'night' && !p.buzz && p.bed !== 'phone') drawPhone({ mode: 'dark' });
    W.room.update(st, t); roomLamps(st, W, p.tod === 'night' ? [[0.2, 0.3, -1.3, 0.0]] : []);
    let pos = V3(3.55, 3.45, 4.35), lk = V3(-0.45, 0.72, -0.85);
    if (p.push) pos = pos.lerp(lk, p.push * io(u));
    if (p.pan) { pos = V3(3.0, 2.6, 3.4); lk = V3(lerp(-1.6, -0.2, io(u) * 1.0), 0.6, -1.1); }
    return { set: 'room', cam: look(pos, lk, 36), sh: [V3(-0.2, 0, -0.4), 3.6], ht: 0.4 };
  },
  matDrop(p, tl, u, t, W) {
    const st = roomBase(p, t, W, { mat: { mode: 'drop', u: lerp(p.u[0], p.u[1], u) }, dust: 1, bed: 'empty', lamp: true });
    W.room.update(st, t); roomLamps(st, W);
    return { set: 'room', cam: look(V3(1.45, 0.85, 0.15), V3(0.7, 0.15, -1.35), 32), sh: [V3(0.6, 0, -1.2), 1.6], ht: 0.12 };
  },
  roomMat(p, tl, u, t, W) {
    const st = roomBase(p, t, W, { bed: p.cam === 'dawn' ? 'made' : 'empty', lamp: p.tod === 'night', mat: { mode: 'flat' }, dust: 0 });
    if (p.unroll) st.mat = { mode: 'drop', u: lerp(p.unroll[0], p.unroll[1], sm(seg(tl, 0, p.unroll[2]))) };
    const fwd = V3(Math.sin(Math.PI + QIBLA_YAW), 0, Math.cos(Math.PI + QIBLA_YAW));   // the direction he faces
    const spot = V3(MAT_C.x, 0, MAT_C.z).addScaledVector(fwd, -0.38);                   // where he stands on the mat
    let pose = p.pose ? poseAt(p.pose, tl) : POSE.qiyam, pos = spot.clone(), yaw = Math.PI + QIBLA_YAW;
    if (p.walk) {   // walks in from the right, onto the mat
      const from = V3(1.6, 0, -0.1), k = seg(tl, p.walk[0], p.walk[1] + 0.35);
      if (tl < p.walk[1] + 0.35) { pos = from.clone().lerp(spot, sm(k)); yaw = Math.atan2(spot.x - from.x, spot.z - from.z) * (1 - sm(seg(tl, p.walk[1], p.walk[1] + 0.35))) + yaw * sm(seg(tl, p.walk[1], p.walk[1] + 0.35)); pose = tl < p.walk[0] ? POSE.stand : (k < 1 ? walkPose(tl * 7.5, 0.8) : POSE.stand); }
      if (tl < p.walk[0]) pos = from;
    }
    st.man = { pose, x: pos.x, z: pos.z, yaw, kufi: !!p.kufi };
    W.room.update(st, t); roomLamps(st, W);
    if (p.cam === 'side') return { set: 'room', cam: look(V3(3.1, 1.75, 0.2), V3(MAT_C.x - 0.15, 0.55, MAT_C.z - 0.1), 34), sh: [MAT_C, 2.4], ht: 0.2 };
    if (p.cam === 'dawn') return { set: 'room', cam: look(V3(2.9, 2.3, 2.3).lerp(V3(2.55, 2.05, 1.9), io(u)), V3(MAT_C.x - 0.25, 0.65, MAT_C.z - 0.45), 32), sh: [MAT_C, 2.4], ht: 0.2 };
    return { set: 'room', cam: look(V3(3.35, 2.6, 2.95), V3(MAT_C.x - 0.1, 0.72, MAT_C.z - 0.15), 34), sh: [MAT_C, 2.8], ht: 0.22 };
  },
  roomWave(p, tl, u, t, W) {   // the colour comes back, from the mat outward
    const st = roomBase(p, t, W, { bed: 'empty', lamp: true, mat: { mode: 'flat' }, dust: 0 });
    const r = 0.05 + 6.5 * eo(u);
    st.man = { pose: POSE.qiyam, x: MAT_C.x - Math.sin(QIBLA_YAW) * 0.38, z: MAT_C.z + Math.cos(QIBLA_YAW) * 0.38, yaw: Math.PI + QIBLA_YAW };
    W.room.update(st, t); roomLamps(st, W);
    setSeason(MAT_C.x, MAT_C.z, r);
    setRing(MAT_C.x, MAT_C.z, r, 0.35, 0.9, '#FFE38A');
    setNight(lerp(0.82, 0.55, eo(u)));
    return { set: 'room', cam: look(V3(3.2, 3.9, 3.7), V3(-0.2, 0.5, -0.9), 36), sh: [V3(-0.2, 0, -0.4), 3.6], ht: 0.4 };
  },
  sujoodTop(p, tl, u, t, W) {
    const st = roomBase(p, t, W, { bed: 'empty', lamp: true, mat: { mode: 'flat' }, dust: 0, drain: 0 });
    st.man = { pose: POSE.sujood, x: MAT_C.x - Math.sin(QIBLA_YAW) * 0.38, z: MAT_C.z + Math.cos(QIBLA_YAW) * 0.38, yaw: Math.PI + QIBLA_YAW };
    W.room.update(st, t); roomLamps(st, W);
    setNight(0.55);
    const h = lerp(p.rise[0], p.rise[1], ei(u) * 0.55 + u * 0.45);
    return { set: 'room', cam: look(V3(MAT_C.x, h, MAT_C.z + 0.05), V3(MAT_C.x, 0, MAT_C.z + 0.049), 40, { up: V3(Math.sin(QIBLA_YAW), 0, -Math.cos(QIBLA_YAW)), far: 40 }), sh: [MAT_C, 3.5], ht: 0.3 };
  },
  // ---------------- TOWN ----------------
  townWide(p, tl, u, t, W) {
    const st = { tod: p.tod, camTarget: V3(0, 0, 0) };
    if (p.ring !== undefined) st.ring = ringAt(t - p.ring);
    if (p.faithful !== undefined) st.faithful = t - p.faithful;
    if (p.birds !== undefined) st.birds = t - p.birds;
    if (p.tod === 'night') st.litFrac = 0.6;
    let pos, lk = V3(0, 0, 2), fov = 30;
    const C = V3(2, 0, 2);
    if (p.cam === 'calm') { pos = V3(72, 52, 70).lerp(V3(66, 47, 64), io(u)); lk = V3(-2, 0, 0); }
    else if (p.cam === 'title' || p.cam === 'titleEnd') {
      const a = lerp(0.62, 0.74, io(u)) + (p.cam === 'titleEnd' ? 0.02 : 0), R0 = 98 - 6 * io(u), Hh = 64 - 4 * io(u);
      pos = V3(C.x + Math.sin(a) * R0, Hh, C.z + Math.cos(a) * R0); lk = C;
      st.sunPos = V3(330, 14 + 26 * eo(u), -60); st.sunEl = 1;
      if (p.cam === 'titleEnd') { st.sunPos = V3(330, 8 + 24 * eo(u), -60); }
    }
    else if (p.cam === 'noon') { pos = V3(-62, 58, 70).lerp(V3(-56, 54, 64), u); lk = V3(8, 0, 0); }
    else if (p.cam === 'night') { pos = V3(-70, 50, 66).lerp(V3(-64, 46, 60), u); lk = V3(4, 0, -2); st.myWindow = false; }
    else { pos = V3(80, 60, 85); lk = C; }
    W.town.update(st, t);
    return { set: 'town', cam: look(pos, lk, fov, { near: 0.5, far: 1400 }), sh: [V3(4, 0, 2), 95], ht: 1 };
  },
  minaretLamp(p, tl, u, t, W) {
    W.town.update({ tod: p.tod, camTarget: MINARET }, t);
    const c = W.town.P.minTop;
    const pos = c.clone().add(V3(6.5, 0.6, -6.5)).lerp(c.clone().add(V3(5.5, 0.4, -5.5)), u);
    return { set: 'town', cam: look(pos, c.clone().add(V3(0, 0.6, 0)), 30, { near: 0.1, far: 1400 }), sh: [c, 8], ht: 0.3 };
  },
  houseWindow(p, tl, u, t, W) {
    const st = { tod: p.tod, camTarget: WIN, myWindow: false };
    if (p.ring !== undefined) st.ring = ringAt(t - p.ring);
    W.town.update(st, t);
    return { set: 'town', cam: look(WIN.clone().add(V3(2.6, 1.4, 7.6)).lerp(WIN.clone().add(V3(2.2, 1.2, 6.6)), u), WIN.clone().add(V3(-0.6, 0.3, 0)), 30, { near: 0.1, far: 1400 }), sh: [WIN, 8], ht: 0.25 };
  },
  sunHills(p, tl, u, t, W) {
    const east = p.side !== 'west';
    const pos = east ? V3(-34, 3.6, -3) : V3(19, 3.6, 1.0), dir = east ? V3(1, 0.06, -0.08).normalize() : V3(-1, 0.06, 0.05).normalize();
    const el = lerp(p.el[0], p.el[1], u);
    const sunPos = pos.clone().addScaledVector(dir, 330); sunPos.y = 18 + el * 30;
    W.town.update({ tod: p.tod, sunPos, sunEl: el, camTarget: pos, boat: false }, t);
    return { set: 'town', cam: look(pos, pos.clone().addScaledVector(dir, 100), 28, { near: 0.5, far: 1400 }), sh: [pos.clone().addScaledVector(dir, 40), 60], ht: 1 };
  },
  mosqueDoor(p, tl, u, t, W) {
    const [s0, s1, at] = p.shut; const k = tl < at * (1) ? 0 : 0;
    const uu = seg(u, 0, p.shut[2]);
    let shut = lerp(s0, s1, ei(uu));
    if (u > p.shut[2]) shut = 1 - 0.04 * Math.exp(-14 * (u - p.shut[2])) * Math.cos(40 * (u - p.shut[2]));
    W.town.update({ tod: p.tod, mosqueShut: Math.min(shut, 1), camTarget: MOSQUE_DOOR }, t);
    return { set: 'town', cam: look(MOSQUE_DOOR.clone().add(V3(2.6, 1.9, -9.5)), MOSQUE_DOOR.clone().add(V3(0, 2.6, 0)), 32, { near: 0.1, far: 1400 }), sh: [MOSQUE_DOOR, 9], ht: 0.3 };
  },
  officeTower(p, tl, u, t, W) {
    W.town.update({ tod: p.tod, camTarget: TOWER }, t);
    const pos = TOWER.clone().add(V3(-52, 24, 62)).lerp(TOWER.clone().add(V3(-46, 22, 55)), io(u));
    return { set: 'town', cam: look(pos, TOWER.clone().add(V3(-6, 16, 2)), 30, { near: 0.5, far: 1400 }), sh: [TOWER.clone().add(V3(-12, 0, 10)), 50], ht: 1 };
  },
  squareTop(p, tl, u, t, W) {
    const k = lerp(p.shadow[0], p.shadow[1], u);
    W.town.update({ tod: p.tod, minShadow: k, camTarget: MINARET }, t);
    const c = MINARET.clone().add(V3(9, 0, -3)), a = 0.4 + 0.12 * u;
    return { set: 'town', cam: look(V3(c.x, 42, c.z + 0.01), c, 36, { near: 0.5, far: 1400, up: V3(Math.sin(a), 0, -Math.cos(a)) }), sh: [c, 26], ht: 0.6 };
  },
  shadowTip(p, tl, u, t, W) {
    const k = lerp(p.shadow[0], p.shadow[1], u);
    W.town.update({ tod: p.tod, minShadow: k, camTarget: MINARET }, t);
    const tip = W.town.P.shadowTip(k);
    return { set: 'town', cam: look(V3(tip.x - 1.2, 11, tip.z + 0.01), V3(tip.x - 1.2, 0, tip.z), 34, { near: 0.1, far: 1400, up: V3(0.2, 0, -1) }), sh: [tip, 8], ht: 0.2 };
  },
  cafeRing(p, tl, u, t, W) {
    W.town.update({ tod: p.tod, ring: ringAt(t - p.ring, 60), faithful: t - p.faithful, camTarget: CAFE }, t);
    return { set: 'town', cam: look(CAFE.clone().add(V3(-9, 9.5, -17)).lerp(CAFE.clone().add(V3(-8, 8.8, -15.5)), u), CAFE.clone().add(V3(0.5, 1.6, -1)), 32, { near: 0.1, far: 1400 }), sh: [CAFE, 16], ht: 0.5 };
  },
  cafePhone(p, tl, u, t, W) {
    const st = { tod: p.tod, camTarget: CAFE };
    if (p.ring !== undefined) st.ring = ringAt(t - p.ring, 40);
    drawPhone(ph(p, tl, u));
    W.town.update(st, t);
    const c = W.town.P.cafePhone;
    return { set: 'town', cam: look(c.clone().add(V3(0.13, 0.36, 0.2)).lerp(c.clone().add(V3(0.11, 0.31, 0.17)), u), c.clone().add(V3(0.03, 0, 0)), 28, { near: 0.01, far: 900 }), sh: [c, 0.7], ht: 0.05 };
  },
  cafeTerrace(p, tl, u, t, W) {
    drawPhone({ mode: 'game', seed: 2, level: 41, clock: '16:48' });
    W.town.update({ tod: p.tod, camTarget: CAFE }, t);
    const c = W.town.P.myTable;
    return { set: 'town', cam: look(c.clone().add(V3(3.6, 2.1, -3.8)).lerp(c.clone().add(V3(3.1, 1.85, -3.3)), io(u)), c.clone().add(V3(-0.5, -0.1, 0)), 30, { near: 0.05, far: 900 }), sh: [c, 4.5], ht: 0.15 };
  },
  bridgeCar(p, tl, u, t, W) {
    const creep = lerp(0, -1.4, sm(seg(tl, p.creep[0], p.creep[1])));
    W.town.update({ tod: p.tod, jam: true, carCreep: creep, sunPos: V3(-330, 10, 60), sunEl: 0.2, camTarget: V3(BRIDGE_X, 0, -6) }, t);
    const car = W.town.P.myCar.position;
    const pos = car.clone().add(V3(3.6, 2.9, 8.2)).lerp(car.clone().add(V3(3.0, 2.5, 7.0)), u);
    return { set: 'town', cam: look(pos, car.clone().add(V3(0, 0.8, -3)), 32, { near: 0.1, far: 1400 }), sh: [car, 14], ht: 0.4 };
  },
  brakeLight(p, tl, u, t, W) {
    W.town.update({ tod: p.tod, jam: true, brakePulse: 0.65 + 0.35 * Math.sin(tl * 9), camTarget: V3(BRIDGE_X, 0, -6) }, t);
    const car = W.town.P.myCar.position, L = car.clone().add(V3(0.66, 0.68, 2.08));
    return { set: 'town', cam: look(L.clone().add(V3(0.7, 0.45, 1.9)), L.clone().add(V3(-0.45, 0.1, 0)), 30, { near: 0.02, far: 900 }), sh: [L, 2.5], ht: 0.08 };
  },
  turnSignal(p, tl, u, t, W) {
    W.town.update({ tod: p.tod, jam: true, blink: Math.floor(tl * 4) % 2 === 0, camTarget: V3(BRIDGE_X, 0, -6) }, t);
    const car = W.town.P.myCar.position, L = car.clone().add(V3(-0.92, 0.7, 2.07));
    return { set: 'town', cam: look(L.clone().add(V3(-0.55, 0.15, 0.85)), L.clone().add(V3(0.1, 0, 0)), 30, { near: 0.02, far: 900 }), sh: [L, 2], ht: 0.08 };
  },
  trafficWide(p, tl, u, t, W) {
    W.town.update({ tod: p.tod, jam: true, ring: ringAt(t - p.ring, 30), sunPos: V3(-330, 6, 60), sunEl: 0.1, camTarget: V3(BRIDGE_X, 0, -6) }, t);
    const pos = V3(BRIDGE_X + 42, 46, 34).lerp(V3(BRIDGE_X + 36, 38, 28), io(u));
    return { set: 'town', cam: look(pos, V3(BRIDGE_X - 6, 0, -4), 30, { near: 0.5, far: 1400 }), sh: [V3(BRIDGE_X - 6, 0, -4), 45], ht: 1 };
  },
  riverBank(p, tl, u, t, W) {
    W.town.update({ tod: p.tod, camTarget: HOUSE }, t);
    const x = lerp(HOUSE.x + 13, HOUSE.x + 1, io(u) * 0.8 + u * 0.2);
    return { set: 'town', cam: look(V3(x, 2.2, 0.8), V3(x - 8, 0.9, -9.5), 32, { near: 0.1, far: 1400 }), sh: [V3(x - 6, 0, -7), 12], ht: 0.4 };
  },
  waterStep(p, tl, u, t, W) {
    W.town.update({ tod: p.tod, camTarget: STEP }, t);
    return { set: 'town', cam: look(STEP.clone().add(V3(3.2, 1.7, 3.9)).lerp(STEP.clone().add(V3(2.8, 1.5, 3.4)), u), STEP.clone().add(V3(0, 0, 0.6)), 32, { near: 0.05, far: 900 }), sh: [STEP, 5], ht: 0.15 };
  },
  houseDoorOut(p, tl, u, t, W) {
    const open = lerp(p.open[0], p.open[1], sm(seg(u, 0.1, 0.8)));
    W.town.update({ tod: p.tod, doorOpen: open, myWindow: !!p.myWindow, camTarget: DOOR }, t);
    return { set: 'town', cam: look(DOOR.clone().add(V3(1.9, 1.5, 4.6)), DOOR.clone().add(V3(0, 1.35, 0)), 30, { near: 0.05, far: 900 }), sh: [DOOR, 6], ht: 0.25 };
  },
  riverSurface(p, tl, u, t, W) {
    W.town.update({ tod: p.tod, camTarget: STEP }, t);
    const c = V3(STEP.x + 0.6 + 0.8 * u, 0.1, STEP.z + 3.2);
    return { set: 'town', cam: look(c.clone().add(V3(1.2, 2.2, -3.6)), c.clone().add(V3(-0.3, 0, 0.8)), 36, { near: 0.05, far: 900 }), sh: [c, 6], ht: 0.2 };
  },
  houseRiverWide(p, tl, u, t, W) {
    W.town.update({ tod: p.tod, myWindow: false, camTarget: HOUSE }, t);
    const pos = V3(HOUSE.x + 15, 9, 13).lerp(V3(HOUSE.x + 21, 12.5, 19), io(u) * (p.pull || 0.3) * 3);
    return { set: 'town', cam: look(pos, V3(HOUSE.x - 0.5, 1.2, -8.5), 30, { near: 0.1, far: 1400 }), sh: [V3(HOUSE.x, 0, -8), 16], ht: 0.5 };
  },
  houseRiver(p, tl, u, t, W) {   // he walks out to the step and kneels at the water
    const from = DOOR.clone().add(V3(0, 0.45, 0.9)), to = STEP.clone().add(V3(0, 0, -0.35));
    const k = sm(seg(tl, 0.1, 1.45));
    const pos = from.clone().lerp(to, k);
    let pose = k < 1 ? walkPose(tl * 7, 1) : mixPose(POSE.stand, POSE.crouch, sm(seg(tl, 1.45, 1.95)));
    const yOff = k < 0.55 ? 0.45 : lerp(0.45, 0.0, sm(seg(k, 0.55, 1)));
    W.town.update({ tod: p.tod, doorOpen: 0.9, myWindow: true, man: { pose, x: pos.x, z: pos.z, y: yOff, yaw: 0 }, camTarget: STEP }, t);
    return { set: 'town', cam: look(V3(HOUSE.x + 7.5, 4.6, 1.8), V3(DOOR.x + 0.3, 0.8, -8.0), 32, { near: 0.1, far: 1400 }), sh: [V3(DOOR.x, 0, -8), 7], ht: 0.25 };
  },
  ripple(p, tl, u, t, W) {
    W.town.update({ tod: p.tod, doorOpen: 0.9, myWindow: true, ripple: tl - (p.at || 0), rippleWide: !!p.wide, man: { pose: POSE.crouch, x: STEP.x, z: STEP.z - 0.35, y: 0, yaw: 0 }, camTarget: STEP }, t);
    const c = STEP.clone().add(V3(0, 0, 1.75));
    return { set: 'town', cam: look(c.clone().add(V3(0.7, p.wide ? 2.6 : 1.6, 1.6)), c.clone().add(V3(0, 0, -0.1)), 32, { near: 0.05, far: 900 }), sh: [c, 3], ht: 0.1 };
  },
  townWave(p, tl, u, t, W) {
    const r = 6 + 175 * eo(seg(tl, p.wave[0], p.wave[1]));
    W.town.update({ tod: p.tod, myWindow: true, doorOpen: 0.9, wave: { x: HOUSE.x, z: HOUSE.z + 2, r }, minaretLit: r > Math.hypot(MINARET.x - HOUSE.x, MINARET.z - HOUSE.z - 2), litFrac: 0.15, camTarget: HOUSE }, t);
    const pos = V3(HOUSE.x + 66, 46, 58).lerp(V3(HOUSE.x + 74, 60, 66), io(u));
    return { set: 'town', cam: look(pos, V3(HOUSE.x + 6, 0, 0), 30, { near: 0.5, far: 1400 }), sh: [V3(HOUSE.x + 10, 0, 0), 95], ht: 1 };
  },
  roofTop(p, tl, u, t, W) {
    W.town.update({ tod: p.tod, myWindow: true, doorOpen: 0.9, wave: { x: HOUSE.x, z: HOUSE.z + 2, r: 400, show: false }, minaretLit: true, litFrac: 0.15, camTarget: HOUSE }, t);
    const h = lerp(p.rise[0], p.rise[1], ei(u) * 0.5 + u * 0.5);
    return { set: 'town', cam: look(V3(HOUSE.x, h, HOUSE.z + 0.02), V3(HOUSE.x, 0, HOUSE.z), 40, { near: 0.5, far: 1600, up: V3(Math.sin(QIBLA_YAW), 0, Math.cos(QIBLA_YAW)) }), sh: [HOUSE, Math.max(10, h * 0.6)], ht: Math.min(1, h / 40) };
  },
  townTop(p, tl, u, t, W) {
    const lit = !!p.lit;
    W.town.update({ tod: p.tod, myWindow: lit, wave: lit ? { x: HOUSE.x, z: HOUSE.z + 2, r: 400, show: false } : undefined, minaretLit: lit, litFrac: lit ? 0.15 : 0.55, camTarget: HOUSE }, t);
    const h = Array.isArray(p.h) ? lerp(p.h[0], p.h[1], ei(u) * 0.5 + u * 0.5) : p.h;
    return { set: 'town', cam: look(V3(HOUSE.x, h, HOUSE.z + 0.02), V3(HOUSE.x, 0, HOUSE.z), 40, { near: 0.5, far: 2000, up: V3(Math.sin(QIBLA_YAW), 0, Math.cos(QIBLA_YAW)) }), sh: [HOUSE, Math.min(160, h * 0.55)], ht: 1 };
  },
  riverDoor(p, tl, u, t, W) {
    W.town.update({ tod: p.tod, myWindow: false, camTarget: STEP, boat: false }, t);
    return { set: 'town', cam: look(V3(DOOR.x - 3.2, 2.9, 4.6), V3(DOOR.x + 0.6, 0.9, -7.6), 32, { near: 0.1, far: 1400 }), sh: [V3(DOOR.x, 0, -7), 9], ht: 0.3 };
  },
  // ---------------- OFFICE ----------------
  officeDesk(p, tl, u, t, W) {
    drawLaptop({ subject: 'Q3 report — final', cursor: (tl * 0.8) % 1 });
    W.office.update({ tod: 'noon' }, t);
    const pos = V3(2.7, 2.3, 1.9).lerp(V3(2.3, 2.05, 1.45), io(u) * (p.push || 0.1) * 3);
    return { set: 'office', cam: look(pos, V3(0.05, 1.0, -1.85), 32), sh: [V3(0, 0, -1.2), 3.2], ht: 0.25 };
  },
  coffee(p, tl, u, t, W) {
    W.office.update({ tod: 'noon', rippleT: tl - (p.ripple || 0) }, t);
    const c = W.office.P.coffee;
    return { set: 'office', cam: look(c.clone().add(V3(0.1, 0.24, 0.15)), c.clone().add(V3(0, -0.01, 0)), 26, { near: 0.01 }), sh: [c, 0.6], ht: 0.05 };
  },
  laptop(p, tl, u, t, W) {
    drawLaptop({ subject: 'Q3 report — final', banner: p.banner, swipe: io(seg(u, p.swipe[0], p.swipe[1])), cursor: (tl * 0.8) % 1 });
    W.office.update({ tod: 'noon' }, t);
    const c = W.office.P.laptop;
    return { set: 'office', cam: look(c.clone().add(V3(0.04, 0.08, 0.48)), c.clone().add(V3(0, 0.02, 0)), 28, { near: 0.01 }), sh: [c, 0.8], ht: 0.06 };
  },
  bag(p, tl, u, t, W) {
    W.office.update({ tod: 'noon' }, t);
    const c = W.office.P.bag;
    return { set: 'office', cam: look(c.clone().add(V3(0.35, 0.75, 0.95)).lerp(c.clone().add(V3(0.3, 0.66, 0.82)), u), c.clone().add(V3(0, 0.25, 0)), 30, { near: 0.01 }), sh: [c, 1], ht: 0.08 };
  },
  officeWindow(p, tl, u, t, W) {
    W.office.update({ tod: 'noon', viewRing: p.ring ? c01(u * 1.2) : 0 }, t);
    return { set: 'office', cam: look(V3(0.7, 1.45, -0.7), V3(1.0, 1.72, -3.3), 30), sh: [V3(0.6, 1, -2), 2], ht: 0.2 };
  },
  officePhone(p, tl, u, t, W) {
    drawPhone({ mode: 'note', text: p.note, typed: p.typed[1] > 0 ? sm(seg(u, p.typed[0], p.typed[1])) : 1, clock: '12:58', light: true, bubble: '#2F5BFF' });
    W.office.update({ tod: 'noon' }, t);
    const c = W.office.P.phone;
    return { set: 'office', cam: look(c.clone().add(V3(0.08, 0.32, 0.17)).lerp(c.clone().add(V3(0.07, 0.27, 0.14)), u), c.clone(), 26, { near: 0.01 }), sh: [c, 0.6], ht: 0.05 };
  },
  wallClock(p, tl, u, t, W) {
    W.office.update({ tod: 'noon', wallMins: lerp(p.from, p.to, io(u)) }, t);
    const c = W.office.P.clock;
    return { set: 'office', cam: look(c.clone().add(V3(0.85, -0.05, 0.08)), c.clone(), 30, { near: 0.02 }), sh: [c, 1], ht: 0.1 };
  },
  // ---------------- DASH ----------------
  dashPhone(p, tl, u, t, W) {
    drawPhone(ph(p, tl, u));
    W.dash.update({ sun: 0.3 - 0.2 * u }, t);
    const c = W.dash.P.phone;
    return { set: 'dash', cam: look(c.clone().add(V3(-0.08, 0.06, 0.46)).lerp(c.clone().add(V3(-0.07, 0.05, 0.4)), u), c.clone().add(V3(0, 0, 0)), 30, { near: 0.01 }), sh: [c, 1.2], ht: 0.06 };
  },
  // ---------------- PLANET ----------------
  planet(p, tl, u, t, W) {
    const T = ll(...HOMETOWN).normalize(), Mk = ll(...MAKKAH).normalize();
    const mid = T.clone().lerp(Mk, 0.56).normalize();
    const k = eo(seg(tl, 0, 3.8));
    const dir = T.clone().lerp(mid, k).normalize();
    const alt = lerp(0.35, 16, Math.pow(k, 1.3));
    const north = V3(0, 1, 0).sub(dir.clone().multiplyScalar(dir.y)).normalize();
    const pos = dir.clone().multiplyScalar(R_EARTH + alt).addScaledVector(north, -alt * 0.12 * k);
    const lk = dir.clone().multiplyScalar(R_EARTH * (1 - 0.05 * k));
    const ringT = Math.max(0, (tl - 0.6) * 0.32);
    const ang = Math.acos(T.dot(Mk)); const m = ((ringT - ang) % 0.11 + 0.11) % 0.11;
    W.planet.update({ ringT, ringK: sm(seg(tl, 0.6, 1.4)), townFlash: ringT > ang && m < 0.03 ? 1 - m / 0.03 : 0, night: 1 }, t);
    return { set: 'planet', cam: look(pos, lk, 34, { near: 0.05, far: 400, up: north }), sh: [V3(0, 0, 0), 12], ht: 1 };
  },
  // ---------------- PAPER ----------------
  paperSun(p, tl, u, t, W) {
    const z = lerp(p.sunZ[0], p.sunZ[1], u);
    W.paper.update({ field: p.field, sun: { z, x: -4 + 8 * u, s: 1 }, horizon: { z: 0 } }, t);
    return { set: 'paper', cam: look(V3(0, 70, 0.01), V3(0, 0, 0), 38, { near: 1, far: 200, up: V3(0, 0, -1) }), sh: [V3(0, 0, 0), 40], ht: 1 };
  },
  paperRiver(p, tl, u, t, W) {
    W.paper.update({ field: p.field, river: { x: 10 * u, z: 0 } }, t);
    return { set: 'paper', cam: look(V3(0, 70, 0.01), V3(0, 0, 0), 38, { near: 1, far: 200, up: V3(0, 0, -1) }), sh: [V3(0, 0, 0), 40], ht: 1 };
  },
  paperTri(p, tl, u, t, W) {
    W.paper.update({ field: p.field, tri: { a: 0.5 + u * 0.6, s: 1.1 } }, t);
    return { set: 'paper', cam: look(V3(0, 70, 0.01), V3(0, 0, 0), 38, { near: 1, far: 200, up: V3(0, 0, -1) }), sh: [V3(0, 0, 0), 40], ht: 1 };
  },
  black() { return { set: null }; },
};

// the call: a ring of light spreading from the minaret (radius over time), fading as it widens
export function ringAt(dt, max = 170) {
  if (dt < 0) return undefined;
  const r = 2 + 62 * dt;
  if (r > max + 40) return undefined;
  return { r, w: 14, k: 1 - c01((r - max * 0.6) / (max * 0.6)) };
}
