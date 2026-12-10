// THE TOWN: a river running west to east past his door. North bank: his house (door and window facing the water, a stone
// step down into it), a row of riverside houses, the promenade, the north road, the office tower. South bank: the mosque
// (dome, minaret, wudu fountain, plaza), the café terrace by the road bridge. Hills all around for the sun to rise and set behind.
import * as THREE from 'three';
import { flat, mesh, box, setNight, setDusk, setLamps, setRing, setWave } from '../engine/memphis.js';
import { V3, lerp, c01, sm, io, seg, backOut, hash, rng, lt, M, canvasTex, rbox } from '../lib.js';
import { person, walk } from '../engine/people.js';
import { phoneTex } from '../screens.js';
import { buildMan, applyPose, POSE, walkPose, poseAt, mixPose } from '../man.js';

export const zr = (x) => 2.0 * Math.sin(x / 34 + 0.4);       // river centre line
export const RW = 6;                                         // half-width
export const HOUSE = V3(-4, 0, -13.5);                       // his house (centre of footprint)
export const DOOR = V3(-5.2, 0, -10.45);                     // his front door (south facade)
export const WIN = V3(-2.7, 1.55, -10.45);                   // his window
export const STEP = V3(-5.2, 0, -6.6);                       // the stone step into the water
export const MINARET = V3(-5, 0, 12.5);
export const MOSQUE = V3(7, 0, 21);
export const MOSQUE_DOOR = V3(7, 0.6, 12.7);
export const CAFE = V3(22, 0, 11.5);
export const TOWER = V3(52, 0, -42);
export const BRIDGE_X = 31;

export function buildTown() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#9FDBFF');
  const W = new THREE.Group(); scene.add(W);
  const R = rng(77), rr = (a, b) => a + (b - a) * R();
  const S = (geo, mat, x, y, z, p = W) => mesh(geo, mat, x, y, z, p);
  const LITS = [];     // emissive things that switch on at night: { m: material, on: (state) => bool, day, night }
  const WINDOWS = [];  // house windows: { m, p, T }   (lit at night; the climax wave lights them by distance)
  const LAMPS = [];    // street lamps: { p, head }

  // ---------- ground, river, banks ----------
  const grassM = flat('#8EE292', { pat: 1, patCol: '#74D886', patScale: 2.2 });
  S(new THREE.CircleGeometry(300, 64).rotateX(-Math.PI / 2), grassM, 0, 0, 0).castShadow = false;
  for (let i = 0; i < 70; i++) {   // grass patches
    const m = new THREE.Mesh(new THREE.CircleGeometry(rr(3, 8), 24).rotateX(-Math.PI / 2).scale(rr(1, 1.9), 1, rr(0.7, 1.2)), i % 2 ? M('#B3F0A8', { pat: 1, patCol: '#95E596', patScale: 2.2 }) : M('#7BD98C', { pat: 1, patCol: '#62CC78', patScale: 2.2 }));
    const x = rr(-140, 140), z = rr(-120, 120); if (Math.abs(z - zr(x)) < RW + 6) continue;
    m.position.set(x, 0.012 + i * 0.0001, z); m.rotation.y = rr(0, 6.28); m.receiveShadow = true; W.add(m);
  }
  function ribbon(halfW, y, mat, off = 0, wob = 0, x0 = -200, x1 = 200, n = 400) {
    const pos = [], idx = [], uv = [];
    for (let i = 0; i <= n; i++) { const x = lerp(x0, x1, i / n), z = zr(x) + off + wob * Math.sin(x * 0.9 + off * 3); pos.push(x, y, z - halfW, x, y, z + halfW); uv.push(i / n, 0, i / n, 1); }
    for (let i = 0; i < n; i++) { const a = 2 * i; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; W.add(m); return m;
  }
  const stoneM = flat('#FFF4DD', { pat: 1, patCol: '#F2DFC2', patScale: 0.6 });
  ribbon(RW + 3.2, 0.05, stoneM);                                     // stone promenade edges both sides
  ribbon(RW + 0.7, 0.07, flat('#DCD4EE', { pat: 5, patCol: '#C9C0E3', patScale: 0.4 }));   // embankment wall top
  const waterM = flat('#72C9F3', { pat: 1, patCol: '#8ED8F7', patScale: 1.1 });
  const water = ribbon(RW, 0.09, waterM); water.castShadow = false;
  const deep = ribbon(RW * 0.45, 0.1, flat('#4FB3EC', { pat: 3, patCol: '#6CC4F2', patScale: 1.4 }), -0.4, 0.4); deep.castShadow = false;
  const foamM = new THREE.MeshBasicMaterial({ color: '#FFFFFF' });
  for (const sd of [-1, 1]) { const f = ribbon(0.16, 0.115, foamM, sd * (RW - 0.3), 0.14); f.userData.noOutline = true; f.castShadow = false; }
  // squiggles drifting downstream (+x)
  const squigGeo = (() => { const pts = []; for (let i = 0; i <= 8; i++) pts.push(V3((i - 4) * 0.26, 0, Math.sin(i * 1.5) * 0.14)); return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 28, 0.065, 5); })();
  const squigM = new THREE.MeshBasicMaterial({ color: '#FFFFFF' }), moonSquigM = new THREE.MeshBasicMaterial({ color: '#FFE38A' });
  const MOONPATH = Array.from({ length: 14 }, (_, i) => { const m = new THREE.Mesh(squigGeo, moonSquigM); m.userData.noOutline = true; W.add(m); return { m, i, ph: hash(i * 9.1) }; });
  const GLINTS = Array.from({ length: 150 }, (_, i) => { const m = new THREE.Mesh(squigGeo, squigM); m.userData.noOutline = true; W.add(m); return { m, x0: rr(-150, 150), off: rr(-0.85, 0.85), sp: rr(1.2, 2.2), ph: R() }; });

  // ---------- trees ----------
  const CROWN = {
    pink: ['#FFB8D9', '#FFD4E8'], white: ['#FFF1F7', '#FFFFFF'], green: ['#3CBE7E', '#62D69A'], teal: ['#14B8A0', '#4FD3BE'],
    yellow: ['#FFD21F', '#FFE36B'], lime: ['#A4E35F', '#C2F08A'], dark: ['#1F9C64', '#3CBE7E'],
  };
  const TREES = [];
  function tree(x, z, kind, cs, s = 1) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); W.add(g);
    const trunk = M('#B77A52', { pat: 6, patCol: '#A3694A', patScale: 0.3 });
    const th = kind === 'column' ? 1.2 : 2.0;
    S(new THREE.CylinderGeometry(0.15, 0.3, th, 8).translate(0, th / 2, 0), trunk, 0, 0, 0, g);
    const br = S(new THREE.CylinderGeometry(0.06, 0.1, 1.0, 6).translate(0, 0.5, 0), trunk, 0.05, th * 0.55, 0, g); br.rotation.z = -0.75;
    const c = new THREE.Group(); c.position.y = th; g.add(c);
    const main = M(cs[0], { pat: 1, patCol: lt(cs[0], -0.08), patScale: 0.75 }), hi = M(cs[1], { pat: 1, patCol: lt(cs[1], -0.06), patScale: 0.6 });
    const L = (geo, mat, px, py, pz) => S(geo, mat, px, py, pz, c);
    if (kind === 'cloud') { for (const [dx, dy, dz, r] of [[0, 1.7, 0, 1.45], [1.15, 1.05, 0.35, 1.1], [-1.05, 1.15, -0.3, 1.15], [0.25, 2.5, -0.35, 1.0], [-0.4, 1.0, 0.95, 0.95]]) L(new THREE.SphereGeometry(r, 16, 12), main, dx, dy, dz); L(new THREE.SphereGeometry(0.6, 12, 10), hi, -0.75, 2.35, 0.6); }
    if (kind === 'round') { L(new THREE.SphereGeometry(1.8, 20, 14).scale(1, 0.92, 1), main, 0, 1.5, 0); L(new THREE.SphereGeometry(0.85, 14, 10), hi, -0.85, 2.3, 0.78); }
    if (kind === 'egg') { L(new THREE.SphereGeometry(1.4, 18, 12).scale(0.85, 1.35, 0.85), main, 0, 1.8, 0); L(new THREE.SphereGeometry(0.6, 12, 10).scale(0.85, 1.25, 0.85), hi, -0.55, 2.5, 0.5); }
    if (kind === 'cone') { for (const [r, h, y] of [[1.8, 2.0, 0.9], [1.4, 1.8, 2.0], [1.0, 1.6, 3.0]]) L(new THREE.ConeGeometry(r, h, 16), main, 0, y, 0); L(new THREE.SphereGeometry(0.3, 10, 8), hi, 0, 3.85, 0); }
    if (kind === 'column') { L(new THREE.CapsuleGeometry(0.75, 3.4, 6, 12), main, 0, 2.6, 0); L(new THREE.CapsuleGeometry(0.32, 1.6, 6, 10), hi, -0.45, 3.0, 0.38); }
    TREES.push({ c, ph: R() * 6.28, p: g.position }); return g;
  }

  // ---------- houses ----------
  const WALLS = ['#FFEFA8', '#FFB8D9', '#5EDFB0', '#B9A0FF', '#FF9C6B', '#FFFFFF', '#5CC8FF'];
  const ROOFS = [['#FF5A5F', '#FFE0DF'], ['#2F5BFF', '#FFFFFF'], ['#14B8A0', '#B8F0DC'], ['#FFD234', '#F39C12'], ['#4A4468', '#8D86C0']];
  const winMat = () => flat('#BFE4FF', { lit: true });
  function house(x, z, face, w, d, i, o = {}) {
    // face: +1 front looks +z (south), -1 looks -z (north)
    const g = new THREE.Group(); g.position.set(x, 0, z); W.add(g);
    const wc = o.wall || WALLS[i % WALLS.length], two = o.two ?? (i % 3 === 1), h = two ? 6.2 : 3.8, B = 0.45, F = face * (d / 2);
    S(box(w + 0.5, B, d + 0.5), M('#DCD4EE', { pat: 1, patCol: '#C9C0E3', patScale: 0.32 }), 0, 0, 0, g);
    S(box(w, h, d), M(wc, { pat: 6, patCol: lt(wc, -0.07), patScale: 0.5 }), 0, B, 0, g);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) S(box(0.24, h, 0.24), M('#FFFFFF'), sx * (w / 2 - 0.04), B, sz * (d / 2 - 0.04), g);
    const [rc, rp] = o.roof || ROOFS[(i * 3 + 1) % ROOFS.length], run = d / 2 + 0.7, rise = 2.4, Ls = Math.hypot(run, rise), th = Math.atan2(rise, run);
    const roofM = M(rc, { pat: 6, patCol: rp, patScale: 0.55 });
    for (const sd of [-1, 1]) { const sl = S(new THREE.BoxGeometry(w + 1.1, 0.3, Ls), roofM, 0, B + h + rise / 2 + 0.05, sd * run / 2, g); sl.rotation.x = sd * th; }
    S(new THREE.CylinderGeometry(0.2, 0.2, w + 1.25, 10).rotateZ(Math.PI / 2), M(lt(rc, -0.15)), 0, B + h + rise + 0.12, 0, g);
    const gs = new THREE.Shape(); gs.moveTo(-d / 2, 0); gs.lineTo(d / 2, 0); gs.lineTo(0, rise - 0.15); gs.closePath();
    S(new THREE.ExtrudeGeometry(gs, { depth: w - 0.02, bevelEnabled: false }).translate(0, 0, -(w - 0.02) / 2).rotateY(Math.PI / 2), M(wc), 0, B + h, 0, g);
    const gw = S(new THREE.CircleGeometry(0.42, 18).rotateY(Math.PI / 2), winMat(), w / 2 + 0.01, B + h + 0.8, 0, g);
    WINDOWS.push({ m: gw.material, p: V3(x + w / 2, B + h + 0.8, z), T: hash(i * 3.1) });
    const shut = o.shut || ['#2F5BFF', '#FF5A5F', '#14B8A0', '#FFD234', '#FF7EB3'][i % 5];
    const floors = two ? [B + 1.55, B + 4.0] : [B + 1.55];
    const winXs = o.winXs || [-w / 4 - 0.15, w / 4 + 0.15];
    const wins = [];
    for (const fy of floors) for (const sx of winXs) {
      if (o.door !== undefined && fy < B + 2 && Math.abs(sx - o.door) < 1.2) continue;
      S(box(1.25, 1.3, 0.1), M('#FFFFFF'), sx, fy - 0.08, F + face * 0.03, g);
      const wm = winMat(); const wmesh = S(box(0.98, 1.05, 0.14), wm, sx, fy + 0.04, F + face * 0.05, g);
      const rec = { m: wm, p: V3(x + sx, fy, z + F), T: hash(i * 7.3 + sx + fy) }; WINDOWS.push(rec); wins.push(rec);
      S(box(0.07, 1.05, 0.16), M('#FFFFFF'), sx, fy + 0.04, F + face * 0.06, g);
      for (const ss of [-1, 1]) S(box(0.38, 1.15, 0.08), M(shut, { pat: 6, patCol: lt(shut, -0.2), patScale: 0.18 }), sx + ss * 0.85, fy - 0.03, F + face * 0.04, g);
      if (fy < B + 2) {
        S(box(1.35, 0.32, 0.45), M('#FFFFFF'), sx, fy - 0.42, F + face * 0.24, g);
        [-0.42, -0.14, 0.14, 0.42].forEach((k, j) => S(new THREE.SphereGeometry(0.17, 8, 6), M(['#FF5A5F', '#FFD234', '#FF7EB3', '#7FB2FF'][(i + j) % 4]), sx + k, fy - 0.05, F + face * 0.28, g));
      }
    }
    const dx = o.door ?? 0, dc = o.doorCol || ['#2F5BFF', '#FF5A5F', '#14B8A0'][i % 3];
    S(box(1.25, 2.15, 0.1), M('#FFFFFF'), dx, B, F + face * 0.03, g);
    const doorPiv = new THREE.Group(); doorPiv.position.set(dx + 0.475, B, F + face * 0.07); g.add(doorPiv);
    S(box(0.95, 1.95, 0.1), M(dc, { pat: 4, patCol: lt(dc, -0.12), patScale: 0.12 }), -0.475, 0, 0, doorPiv);
    S(new THREE.SphereGeometry(0.07, 8, 6), M('#FFD234'), -0.82, 1.0, face * 0.07, doorPiv);
    const doorLight = S(box(0.95, 1.95, 0.02), flat('#FFD36E', { emit: true }), dx, B, F - face * 0.02, g); doorLight.visible = false;   // warm light inside, seen when the door opens
    S(box(1.6, 0.18, 0.7), M('#DCD4EE'), dx, 0, F + face * 0.5, g);
    const aw = S(box(1.7, 0.1, 0.8), M(['#FF5A5F', '#2F5BFF', '#FFD234'][(i + 1) % 3], { pat: 4, patCol: '#FFFFFF', patScale: 0.28 }), dx, B + 2.3, F + face * 0.42, g); aw.rotation.x = face * 0.3;
    const dl = S(new THREE.SphereGeometry(0.16, 10, 8), flat('#FFE38A', { lit: true }), dx + 0.85, B + 2.0, F + face * 0.12, g);
    LITS.push({ m: dl.material, p: V3(x + dx + 0.85, B + 2.0, z + F + face * 2.3), lamp: true, T: hash(i * 5.7) });
    for (const sx of [-1.0, 1.0]) { S(new THREE.CylinderGeometry(0.22, 0.16, 0.38, 10).translate(0, 0.19, 0), M('#FF9C6B'), dx + sx, B, F + face * 0.55, g); S(new THREE.SphereGeometry(0.32, 10, 8), M('#3CBE7E', { pat: 1, patCol: '#FF7EB3', patScale: 0.18 }), dx + sx, B + 0.62, F + face * 0.55, g); }
    if (two) {
      S(box(2.4, 0.16, 0.9), M('#FFFFFF'), 0, B + 2.95, F + face * 0.45, g);
      for (let k = -1.1; k <= 1.11; k += 0.37) S(box(0.07, 0.6, 0.07), M('#FFFFFF'), k, B + 3.11, F + face * 0.85, g);
      S(box(2.4, 0.08, 0.08), M('#FFFFFF'), 0, B + 3.71, F + face * 0.85, g);
    }
    const ch = S(box(0.7, 1.7, 0.7), M('#FF7EB3', { pat: 6, patCol: '#E8679C', patScale: 0.3 }), w / 2 - 1.1, B + h + 1.0, -face * 0.7, g);
    S(box(0.9, 0.16, 0.9), M('#4A4468'), w / 2 - 1.1, B + h + 2.7, -face * 0.7, g);
    return { g, doorPiv, doorLight, wins, B, F };
  }

  // his house: peach walls, cobalt roof and door, the window on the river side (his room is the ground floor)
  const mine = house(HOUSE.x, HOUSE.z, 1, 7.2, 6, 4, { wall: '#FF9C6B', roof: ['#2F5BFF', '#FFFFFF'], doorCol: '#2F5BFF', door: DOOR.x - HOUSE.x, winXs: [WIN.x - HOUSE.x, -3.0 + 0.5], two: false, shut: '#FFD234' });
  // the fanlight over his door (matches the room) and the terrace + steps into the river
  S(new THREE.CircleGeometry(0.47, 20, 0, Math.PI), M('#FFFFFF'), DOOR.x, 0.45 + 2.15, -10.45 + 0.06);
  const myFan = S(new THREE.CircleGeometry(0.4, 20, 0, Math.PI), flat('#BFE4FF', { lit: true }), DOOR.x, 0.45 + 2.17, -10.45 + 0.08);
  S(box(5.2, 0.3, 3.6), M('#FFF4DD', { pat: 7, patCol: '#FF9C6B', patScale: 0.6 }), DOOR.x + 0.2, 0, -8.6);
  for (let k = 0; k < 3; k++) S(box(1.8, 0.3 - k * 0.1, 0.55), M('#EDE3CC', { pat: 5, patCol: '#D8CBB0', patScale: 0.2 }), STEP.x, -0.1 * k, -6.85 + k * 0.5);
  // the outdoor tap by the step (dripping into the river in the hook)
  const myRow = [[-21, 1, 6.6, 6, 0], [10, 1, 7.5, 6, 2], [20, 1, 6.8, 6, 5], [-32, 1, 7, 6, 3], [40, 1, 7.2, 6, 6]];
  const riverHouses = myRow.map(([x, f, w, d, i]) => house(x, -13.5 - (i % 2), f, w, d, i));
  // north road + houses facing it
  S(box(330, 0.12, 7), M('#5C5480', { pat: 6, patCol: '#6B6390', patScale: 1.3 }), 0, 0, -28).castShadow = false;
  for (let x = -150; x < 150; x += 6.5) S(box(2.6, 0.13, 0.3), M('#FFFFFF'), x, 0.005, -28).castShadow = false;
  let hi = 7;
  for (const x of [-58, -46, -34, -22, -10, 2, 14, 26, 70]) house(x, -36.5, 1, rr(7, 8.5), 6, hi++);
  // south road and houses
  S(box(330, 0.12, 7), M('#5C5480', { pat: 6, patCol: '#6B6390', patScale: 1.3 }), 0, 0, 33).castShadow = false;
  for (const x of [-56, -44, -32, -20, 42, 54, 66, 78]) house(x, 41, -1, rr(7, 8.5), 6, hi++);
  // road bridge: north road → south road across the river
  const bridgeM = M('#FFF4DD', { pat: 1, patCol: '#F2DFC2', patScale: 0.6 });
  S(box(8, 0.5, 60), M('#5C5480', { pat: 6, patCol: '#6B6390', patScale: 1.3 }), BRIDGE_X, 1.9, 2.5);
  for (const sx of [-1, 1]) {
    S(box(0.5, 1.1, 60), bridgeM, BRIDGE_X + sx * 4.25, 1.9, 2.5);
    for (let z = -26; z <= 31; z += 2.2) S(box(0.22, 0.9, 0.22), M('#FF5A5F'), BRIDGE_X + sx * 4.25, 3.0, z);
    S(box(0.3, 0.16, 60), M('#FF5A5F'), BRIDGE_X + sx * 4.25, 3.85, 2.5);
  }
  for (const zz of [zr(BRIDGE_X) - 3.5, zr(BRIDGE_X) + 3.5]) S(new THREE.CylinderGeometry(0.9, 1.1, 2, 12), bridgeM, BRIDGE_X, 0, zz);
  // footbridge (single arch, mint rail) west of his house
  const FB = -26;
  { const pts = []; for (let i = 0; i <= 20; i++) { const u = i / 20, z = lerp(zr(FB) - RW - 3, zr(FB) + RW + 3, u); pts.push(V3(FB, 0.2 + 1.8 * Math.sin(Math.PI * u), z)); }
    for (let i = 0; i < 20; i++) { const a = pts[i], b = pts[i + 1], m = S(box(2.4, 0.22, a.distanceTo(b) + 0.05), M('#FFF4DD', { pat: 1, patCol: '#F2DFC2', patScale: 0.4 }), FB, (a.y + b.y) / 2, (a.z + b.z) / 2); m.rotation.x = -Math.atan2(b.y - a.y, b.z - a.z); m.geometry.translate(0, -0.11, 0); }
    for (const sx of [-1, 1]) for (let i = 0; i <= 20; i += 2) S(new THREE.CylinderGeometry(0.06, 0.06, 0.8, 6).translate(0, 0.4, 0), M('#5EDFB0'), FB + sx * 1.1, pts[i].y, pts[i].z);
  }
  // promenade lamps + benches (north bank) and south bank
  for (let x = -60; x <= 60; x += 11) for (const sd of [-1, 1]) {
    if (sd > 0 && x > -12 && x < 26) continue;
    const z = zr(x) + sd * (RW + 2.3);
    if (Math.abs(x - BRIDGE_X) < 6 || Math.abs(x - FB) < 3 || (sd < 0 && Math.abs(x - DOOR.x) < 2.5)) continue;
    S(new THREE.CylinderGeometry(0.08, 0.11, 3.6, 8).translate(0, 1.8, 0), M('#25214A'), x, 0, z);
    const head = S(new THREE.SphereGeometry(0.32, 12, 10), flat('#FFF1D6', { lit: true }), x, 3.75, z);
    LAMPS.push({ p: V3(x, 3.75, z), head: head.material });
  }

  // ---------- the mosque ----------
  const mq = new THREE.Group(); mq.position.copy(MOSQUE); W.add(mq);
  const mWall = M('#E6DCFF', { pat: 7, patCol: '#B9A0FF', patScale: 0.9 });
  S(box(20, 0.6, 16), M('#DCD4EE', { pat: 1, patCol: '#C9C0E3', patScale: 0.4 }), 0, 0, 0, mq);
  S(box(18, 7, 14), mWall, 0, 0.6, 0, mq);
  S(box(18.4, 0.5, 14.4), M('#FFD234', { pat: 3, patCol: '#FF9C6B', patScale: 0.5 }), 0, 7.6, 0, mq);            // zigzag cornice
  S(new THREE.CylinderGeometry(5.4, 5.4, 1.6, 32), M('#FFFFFF', { pat: 4, patCol: '#E6DCFF', patScale: 0.5 }), 0, 8.8, 0, mq);   // drum
  const dome = S(new THREE.SphereGeometry(5.5, 32, 18, 0, Math.PI * 2, 0, Math.PI / 2), M('#FFD234', { pat: 1, patCol: '#FFE98A', patScale: 0.55 }), 0, 9.6, 0, mq);
  S(new THREE.CylinderGeometry(0.12, 0.12, 2.0, 8).translate(0, 1, 0), M('#FFB020'), 0, 15.0, 0, mq);
  const crescent = (p, x, y, z, r) => { const c = S(new THREE.TorusGeometry(r, r * 0.16, 8, 24, Math.PI * 1.35), M('#FFB020'), x, y, z, p); c.rotation.z = Math.PI * 0.82; return c; };
  crescent(mq, 0, 17.6, 0, 0.55);
  for (const [sx, sz] of [[-7, -5], [7, -5], [-7, 5], [7, 5]]) { S(new THREE.CylinderGeometry(1.1, 1.1, 0.6, 16), M('#FFFFFF'), sx, 7.9, sz, mq); S(new THREE.SphereGeometry(1.2, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), M('#5EDFB0', { pat: 1, patCol: '#9DF0D0', patScale: 0.3 }), sx, 8.5, sz, mq); }
  // arched windows on all sides
  const archShape = (w, h) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(-w / 2, h - w / 2); s.absarc(0, h - w / 2, w / 2, Math.PI, 0, true); s.lineTo(w / 2, 0); s.closePath(); return s; };
  const archGeo = (w, h, d = 0.12) => new THREE.ExtrudeGeometry(archShape(w, h), { depth: d, bevelEnabled: false, curveSegments: 12 });
  const mWin = [];
  for (const [side, n, len] of [[0, 5, 18], [1, 4, 14], [2, 5, 18], [3, 4, 14]]) for (let k = 0; k < n; k++) {
    const u = (k + 0.5) / n * len - len / 2;
    const fr = S(archGeo(1.5, 3.2, 0.1), M('#FFFFFF'), 0, 0, 0, mq), gl = S(archGeo(1.1, 2.9, 0.14), flat('#7FB2FF', { lit: true }), 0, 0, 0, mq);
    for (const m of [fr, gl]) {
      if (side === 0) { m.position.set(u, 2.6, -7.02); m.rotation.y = Math.PI; }
      if (side === 2) { m.position.set(u, 2.6, 7.0); }
      if (side === 1) { m.position.set(9.0, 2.6, u); m.rotation.y = Math.PI / 2; }
      if (side === 3) { m.position.set(-9.02, 2.6, u); m.rotation.y = -Math.PI / 2; }
    }
    gl.position.y += 0.15; mWin.push(gl.material);
  }
  // entrance portal (north side, toward the river): a tall arch with tiles and the double door
  const portal = new THREE.Group(); portal.position.set(0, 0.6, -7); mq.add(portal);
  S(box(6.4, 8.0, 1.4), M('#FFFFFF', { pat: 7, patCol: '#5CC8FF', patScale: 0.5 }), 0, 0, -0.5, portal);
  const archFr = S(archGeo(4.3, 6.1, 0.02), M('#FFD234', { pat: 3, patCol: '#FF9C6B', patScale: 0.3 }), 0, -0.01, -1.2, portal); archFr.rotation.y = Math.PI;
  const archIn = S(archGeo(3.6, 5.7, 0.02), M('#2F5BFF', { pat: 3, patCol: '#5C80FF', patScale: 0.35 }), 0, 0, -1.225, portal); archIn.rotation.y = Math.PI;
  const DOORS = [];
  for (const s of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(s * 1.4, 0, -1.33); portal.add(piv);
    const leaf = S(box(1.4, 4.2, 0.16), M('#D98A4E', { pat: 5, patCol: '#B86E36', patScale: 0.28 }), -s * 0.7, 0, 0, piv);
    S(new THREE.TorusGeometry(0.16, 0.035, 6, 14), M('#FFB020'), -s * 1.15, 2.1, -0.12, piv);
    for (const yy of [0.6, 2.0, 3.4]) S(box(1.25, 0.1, 0.05), M('#FFD234'), -s * 0.7, yy, -0.1, piv);
    DOORS.push({ piv, s });
  }
  const doorGlow = S(box(2.8, 4.2, 0.02), flat('#FFD36E', { emit: true }), 0, 0, -1.24, portal); doorGlow.visible = true;
  // the plaza in front, the wudu fountain
  S(box(30, 0.08, 9), M('#FFF4DD', { pat: 7, patCol: '#FF7EB3', patScale: 0.8 }), MOSQUE.x + 2, 0, 9.2).castShadow = false;
  const ftn = new THREE.Group(); ftn.position.set(MOSQUE.x + 9, 0, 9.0); W.add(ftn);
  S(new THREE.CylinderGeometry(1.6, 1.75, 0.6, 8), M('#FFFFFF', { pat: 6, patCol: '#5CC8FF', patScale: 0.2 }), 0, 0.3, 0, ftn);
  S(new THREE.CylinderGeometry(1.35, 1.35, 0.05, 8), M('#72C9F3', { pat: 1, patCol: '#8ED8F7', patScale: 0.4 }), 0, 0.58, 0, ftn);
  S(new THREE.CylinderGeometry(0.3, 0.4, 1.3, 8).translate(0, 0.65, 0), M('#5EDFB0'), 0, 0.6, 0, ftn);
  S(new THREE.SphereGeometry(0.45, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), M('#FFD234'), 0, 1.9, 0, ftn);
  // the minaret: square base, octagonal shaft in banded segments, balcony with rail, lamp gallery, cap, crescent
  const mn = new THREE.Group(); mn.position.copy(MINARET); W.add(mn);
  S(box(3.2, 6.0, 3.2), M('#E6DCFF', { pat: 7, patCol: '#B9A0FF', patScale: 0.9 }), 0, 0, 0, mn);
  S(box(3.5, 0.4, 3.5), M('#FFD234', { pat: 3, patCol: '#FF9C6B', patScale: 0.4 }), 0, 6.0, 0, mn);
  const bandCols = [['#FFFFFF', '#B9A0FF'], ['#FF7EB3', '#FFFFFF'], ['#FFFFFF', '#5CC8FF']];
  for (let k = 0; k < 6; k++) { const [c1, c2] = bandCols[k % 3]; S(new THREE.CylinderGeometry(1.15, 1.2, 2.2, 8).translate(0, 1.1, 0), M(c1, { pat: k % 2 ? 3 : 6, patCol: c2, patScale: 0.45 }), 0, 6.4 + k * 2.2, 0, mn); }
  const BAL = 6.4 + 6 * 2.2;   // 19.6
  S(new THREE.CylinderGeometry(2.0, 1.3, 0.8, 8), M('#FFD234', { pat: 6, patCol: '#F5C21E', patScale: 0.2 }), 0, BAL, 0, mn);
  for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; S(new THREE.CylinderGeometry(0.05, 0.05, 0.8, 6).translate(0, 0.4, 0), M('#FFFFFF'), Math.cos(a) * 1.9, BAL + 0.8, Math.sin(a) * 1.9, mn); }
  S(new THREE.TorusGeometry(1.9, 0.06, 6, 24).rotateX(Math.PI / 2), M('#FFFFFF'), 0, BAL + 1.6, 0, mn);
  const gallery = S(new THREE.CylinderGeometry(0.95, 0.95, 2.2, 8).translate(0, 1.1, 0), flat('#FFE9B8', { lit: true }), 0, BAL + 0.8, 0, mn);
  for (let k = 0; k < 8; k++) { const a = (k + 0.5) / 8 * Math.PI * 2; S(box(0.18, 2.2, 0.18), M('#B9A0FF'), Math.cos(a) * 0.95, BAL + 0.8, Math.sin(a) * 0.95, mn); }
  S(new THREE.CylinderGeometry(1.3, 1.0, 0.4, 8), M('#B9A0FF'), 0, BAL + 3.0, 0, mn);
  S(new THREE.ConeGeometry(1.15, 3.2, 8), M('#5EDFB0', { pat: 1, patCol: '#9DF0D0', patScale: 0.3 }), 0, BAL + 5.0, 0, mn);
  S(new THREE.CylinderGeometry(0.06, 0.06, 1.2, 6).translate(0, 0.6, 0), M('#FFB020'), 0, BAL + 6.5, 0, mn);
  crescent(mn, 0, BAL + 8.0, 0, 0.45);
  const MIN_TOP = V3(MINARET.x, BAL + 1.9, MINARET.z);
  // Asr: the minaret's shadow stretching across the plaza (a hard purple decal; the real cast shadow is switched off meanwhile)
  const SH_ANG = -0.2;
  const minShadow = new THREE.Group(); minShadow.position.set(MINARET.x, 0.095, MINARET.z); minShadow.rotation.y = -SH_ANG; W.add(minShadow);
  const shM = flat('#B39CDB', { lit: true, shadow: false, pat: 1, patCol: '#C9B6E4', patScale: 0.5 });
  const shBody = S(new THREE.PlaneGeometry(1, 2.4).rotateX(-Math.PI / 2).translate(0.5, 0, 0), shM, 0, 0, 0, minShadow); shBody.castShadow = false;
  const shTip = S(new THREE.CircleGeometry(1.2, 20).rotateX(-Math.PI / 2), shM, 0, 0.001, 0, minShadow); shTip.castShadow = false;
  const minMeshes = []; mn.traverse((o) => { if (o.isMesh) minMeshes.push(o); });
  // ripples where he cups the water at the step
  const ripMat = new THREE.MeshBasicMaterial({ color: '#FFF6D0', transparent: true, depthWrite: false });
  const RIPS = Array.from({ length: 5 }, () => { const m = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 40).rotateX(-Math.PI / 2), ripMat.clone()); m.userData.noOutline = true; m.castShadow = false; W.add(m); return m; });
  // pigeons on the balcony (they lift off at sunrise)
  const BIRDS = Array.from({ length: 7 }, (_, i) => {
    const g = new THREE.Group(); W.add(g);
    S(new THREE.SphereGeometry(0.18, 10, 8).scale(1.5, 1, 1), M('#B9B4CC'), 0, 0, 0, g);
    S(new THREE.SphereGeometry(0.11, 8, 6), M('#8D86C0'), 0.24, 0.1, 0, g);
    const wl = S(new THREE.BoxGeometry(0.3, 0.03, 0.42).translate(0, 0, 0.21), M('#D6D1E6'), 0, 0.04, 0.05, g), wr = S(new THREE.BoxGeometry(0.3, 0.03, 0.42).translate(0, 0, -0.21), M('#D6D1E6'), 0, 0.04, -0.05, g);
    const a = i / 7 * Math.PI * 2; return { g, wl, wr, a, ph: R() * 6.28, home: V3(MINARET.x + Math.cos(a) * 1.85, BAL + 0.92, MINARET.z + Math.sin(a) * 1.85) };
  });

  // ---------- the café terrace (south bank, by the road bridge), his table detailed for close-ups ----------
  const cafe = new THREE.Group(); cafe.position.copy(CAFE); W.add(cafe);
  S(box(9, 4.2, 6), M('#FFEFA8', { pat: 6, patCol: '#F5E08A', patScale: 0.45 }), 0, 0, 3, cafe);
  S(box(9.4, 0.4, 6.4), M('#FF5A5F'), 0, 4.2, 3, cafe);
  const awn = S(box(9.6, 0.12, 2.6), M('#FF5A5F', { pat: 4, patCol: '#FFFFFF', patScale: 0.55 }), 0, 3.4, -1.1, cafe); awn.rotation.x = 0.28;
  for (let k = -4; k <= 4; k++) S(new THREE.SphereGeometry(0.28, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI), M(k % 2 ? '#FF5A5F' : '#FFFFFF'), k * 1.07, 3.05, -2.35, cafe);
  S(box(7, 2.4, 0.1), M('#BFE4FF', { lit: true }), 0, 0.5, -0.02, cafe);
  S(box(9, 0.08, 5), M('#FFFFFF', { pat: 1, patCol: '#FFD4E6', patScale: 0.5 }), 0, 0, -2.5, cafe).castShadow = false;
  const TABLES = [[-2.6, -3.2], [0.6, -3.6], [3.4, -2.8], [-3.6, -1.2]];
  const tableTop = [];
  for (const [tx, tz] of TABLES) {
    S(new THREE.CylinderGeometry(0.06, 0.06, 0.72, 8).translate(0, 0.36, 0), M('#25214A'), tx, 0, tz, cafe);
    S(new THREE.CylinderGeometry(0.3, 0.3, 0.04, 12), M('#25214A'), tx, 0, tz, cafe);
    tableTop.push(S(new THREE.CylinderGeometry(0.42, 0.42, 0.04, 24), M('#FFFFFF', { pat: 7, patCol: '#5CC8FF', patScale: 0.15 }), tx, 0.72, tz, cafe));
    for (const s of [-1, 1]) { const ch = new THREE.Group(); ch.position.set(tx + s * 0.75, 0, tz); ch.rotation.y = s * Math.PI / 2; cafe.add(ch);
      S(box(0.42, 0.05, 0.42), M('#FFD234'), 0, 0.45, 0, ch); S(box(0.42, 0.45, 0.05), M('#FFD234', { pat: 4, patCol: '#F5C21E', patScale: 0.08 }), 0, 0.45, -0.2, ch);
      for (const [lx, lz] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) S(new THREE.CylinderGeometry(0.02, 0.02, 0.45, 6).translate(0, 0.225, 0), M('#25214A'), lx, 0, lz, ch); }
  }
  // his table (front-left): phone, tea in a tulip glass on a saucer
  const myT = V3(CAFE.x + TABLES[0][0], 0.74, CAFE.z + TABLES[0][1]);
  const cphone = new THREE.Group(); cphone.position.set(myT.x - 0.08, 0.745, myT.z - 0.12); cphone.rotation.y = -0.4; W.add(cphone);
  S(rbox(0.078, 0.009, 0.158, 0.012), flat('#25214A'), 0, 0, 0, cphone);
  S(new THREE.PlaneGeometry(0.07, 0.148).rotateX(-Math.PI / 2), flat('#FFFFFF', { map: phoneTex, mapEmit: true, shadow: false }), 0, 0.0096, 0, cphone).castShadow = false;
  const tea = new THREE.Group(); tea.position.set(myT.x + 0.16, 0.745, myT.z + 0.04); W.add(tea);
  S(new THREE.CylinderGeometry(0.06, 0.06, 0.012, 20), M('#FF5A5F', { pat: 1, patCol: '#FFFFFF', patScale: 0.02 }), 0, 0, 0, tea);
  const tg = new THREE.LatheGeometry([[0.0, 0], [0.025, 0], [0.028, 0.01], [0.02, 0.04], [0.019, 0.055], [0.026, 0.085], [0.03, 0.1], [0.0, 0.1]].map(([r, y]) => new THREE.Vector2(r, y)), 20);
  S(tg, M('#E2552E', { lit: true }), 0, 0.012, 0, tea);
  S(new THREE.CylinderGeometry(0.0305, 0.0285, 0.016, 20), M('#FFFFFF', { lit: true }), 0, 0.104, 0, tea);
  const manCafe = buildMan(W, {}); manCafe.root.position.set(CAFE.x + TABLES[0][0] - 0.72, 0, CAFE.z + TABLES[0][1]); manCafe.root.rotation.y = Math.PI / 2;
  applyPose(manCafe, POSE.sitPhone);
  const friend = person(W, { col: '#14B8A0', hat: '#FFD234' }); friend.g.position.set(CAFE.x + TABLES[1][0] + 0.72, 0.0, CAFE.z + TABLES[1][1]); friend.g.rotation.y = Math.PI;
  friend.legs.forEach((l) => { l.rotation.z = 1.4; }); friend.g.position.y = -0.05;

  // ---------- the office tower (north-east) ----------
  const tw = new THREE.Group(); tw.position.copy(TOWER); W.add(tw);
  S(box(15, 38, 15), M('#5CC8FF', { win: true, y0: 0, y1: 38, seed: 3 }), 0, 0, 0, tw);
  S(box(16, 1, 16), M('#FFFFFF'), 0, 38, 0, tw);
  S(box(4, 3, 4), M('#FF7EB3', { pat: 6, patCol: '#E8679C', patScale: 0.3 }), 3, 39, 2, tw);
  S(box(22, 10, 12), M('#B9A0FF', { win: true, y0: 0, y1: 10, seed: 7 }), -16, 0, 4, tw);
  const towerWins = [];

  // ---------- trees placed by area ----------
  for (let x = -70; x <= 70; x += 8.5) for (const sd of [-1, 1]) {
    const z = zr(x) + sd * (RW + 4.6);
    if (Math.abs(x - BRIDGE_X) < 7 || Math.abs(x - FB) < 4) continue;
    if (sd < 0 && Math.abs(x - HOUSE.x) < 7) continue;
    if (sd > 0 && x > -11 && x < 30) continue;
    tree(x + rr(-1, 1), z + sd * rr(0, 1.5), ['round', 'cloud', 'egg', 'cone', 'column'][Math.floor(R() * 5)], [CROWN.pink, CROWN.green, CROWN.white, CROWN.teal, CROWN.lime][Math.floor(R() * 5)], rr(0.8, 1.05));
  }
  for (const [x, z] of [[-10, 6.5], [-10, 16], [20, 17], [20, 26], [-8, 27], [-14, 22]]) tree(x, z, 'column', CROWN.dark, 1.1);   // cypresses round the mosque
  for (let i = 0; i < 40; i++) { const x = rr(-110, 110), z = rr(-90, 90); if (Math.abs(z - zr(x)) < RW + 8 || Math.abs(z + 28) < 6 || Math.abs(z - 33) < 6 || (Math.abs(x - MOSQUE.x) < 22 && Math.abs(z - MOSQUE.z) < 16) || (Math.abs(x - TOWER.x) < 22 && Math.abs(z - TOWER.z) < 14) || Math.abs(x - BRIDGE_X) < 7) continue;
    if ((z < -30 && z > -42) || (z > 37 && z < 46)) continue;
    tree(x, z, ['round', 'cloud', 'egg', 'cone', 'column'][i % 5], [CROWN.green, CROWN.pink, CROWN.yellow, CROWN.teal, CROWN.lime, CROWN.white][i % 6], rr(0.85, 1.15)); }

  // ---------- hills, sun, clouds ----------
  const hillCols = ['#C9B6FF', '#A8E6C2', '#FFC8A8', '#B3E0FF', '#FFB8D9'];
  for (let i = 0; i < 26; i++) {
    const a = i / 26 * Math.PI * 2 + rr(-0.05, 0.05), r = rr(175, 215), s = rr(26, 48);
    const hm = S(new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(s * rr(1.3, 2.0), s * rr(0.28, 0.42), s), M(hillCols[i % 5], { pat: 1, patCol: lt(hillCols[i % 5], -0.06), patScale: 4 }), Math.cos(a) * r, -1, Math.sin(a) * r);
    hm.rotation.y = -a; hm.castShadow = false;
  }
  const sunDisc = new THREE.Mesh(new THREE.CircleGeometry(16, 48), new THREE.MeshBasicMaterial({ color: '#FFD234' })); sunDisc.userData.noOutline = true; scene.add(sunDisc);
  const sunRing = new THREE.Mesh(new THREE.RingGeometry(18, 21, 48), new THREE.MeshBasicMaterial({ color: '#FFE98A' })); sunRing.userData.noOutline = true; scene.add(sunRing);
  const moon = new THREE.Group(); scene.add(moon);
  moon.add(new THREE.Mesh(new THREE.CircleGeometry(9, 40), new THREE.MeshBasicMaterial({ color: '#FFE38A' })));
  const moonCut = new THREE.Mesh(new THREE.CircleGeometry(8.4, 40), new THREE.MeshBasicMaterial({ color: '#211D45' })); moonCut.position.set(4.4, 2.2, 0.1); moon.add(moonCut);
  moon.children.forEach((c) => { c.userData.noOutline = true; });
  const STARS = new THREE.Group(); scene.add(STARS);
  for (let i = 0; i < 120; i++) { const a = rr(0, 6.28), e = rr(0.12, 0.9), d = 380; const s = new THREE.Mesh(new THREE.CircleGeometry(rr(0.6, 1.4), 6), new THREE.MeshBasicMaterial({ color: '#FFFFFF' })); s.position.set(Math.cos(a) * Math.cos(e) * d, Math.sin(e) * d, Math.sin(a) * Math.cos(e) * d); s.lookAt(0, 0, 0); s.userData.noOutline = true; STARS.add(s); }
  const CLOUDS = [[-60, 42, -40, 1.0], [40, 48, -70, 1.3], [90, 44, 40, 1.1], [-110, 46, 60, 1.2]].map(([x, y, z, s]) => {
    const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); W.add(g);
    for (const [dx, dy, dz, r] of [[0, 0, 0, 4], [4.5, -0.5, 1, 3], [-4.2, -0.6, -0.5, 3.2], [1.5, 1.8, -0.5, 2.8]]) S(new THREE.SphereGeometry(r, 16, 10), M('#FFFFFF', { pat: 1, patCol: '#F0ECFA', patScale: 1.2 }), dx, dy, dz, g);
    return { g, x0: x };
  });

  // ---------- moving life: boat, ducks, walkers, cars ----------
  const boat = new THREE.Group(); W.add(boat);
  S(rbox(3.2, 0.5, 1.2, 0.5), M('#FF7EB3', { pat: 6, patCol: '#FFFFFF', patScale: 0.25 }), 0, 0, 0, boat);
  const rower = person(boat, { col: '#FFD234', hat: '#2F5BFF' }); rower.g.position.set(-0.5, 0.15, 0); rower.g.scale.setScalar(0.75);
  const DUCKS = [0, 1, 2].map((i) => { const g = new THREE.Group(); W.add(g); S(new THREE.SphereGeometry(0.3, 10, 8).scale(1.4, 0.8, 1), M('#FFFFFF'), 0, 0.1, 0, g); S(new THREE.SphereGeometry(0.17, 8, 6), M(i ? '#FFFFFF' : '#2FCB7A'), 0.35, 0.35, 0, g); S(new THREE.ConeGeometry(0.06, 0.18, 6).rotateZ(-Math.PI / 2), M('#FF9C6B'), 0.55, 0.33, 0, g); return g; });
  const WALKERS = Array.from({ length: 9 }, (_, i) => { const p = person(W, { col: ['#FF7EB3', '#5EDFB0', '#FFD234', '#B9A0FF', '#5CC8FF', '#FF9C6B', '#14B8A0', '#FFFFFF', '#2F5BFF'][i], hat: i % 3 === 0 ? '#FFFFFF' : undefined }); p.g.scale.setScalar(0.92); return { p, i, ph: R() * 66, dir: i % 2 ? 1 : -1, bank: i % 3 === 2 ? 1 : -1 }; });
  // worshippers walking to the mosque when the call sounds
  const FAITHFUL = Array.from({ length: 8 }, (_, i) => { const p = person(W, { col: ['#FFFFFF', '#5EDFB0', '#B9A0FF', '#FFFFFF', '#FFD234', '#5CC8FF', '#FFFFFF', '#FF9C6B'][i], hat: i % 2 === 0 ? '#FFFFFF' : undefined }); p.g.scale.setScalar(0.92); p.g.visible = false;
    const from = [V3(-18, 0, 24), V3(26, 0, 30), V3(-12, 0, 31), V3(16, 0, 31), V3(BRIDGE_X, 2.3, -6), V3(-26, 2, zr(-26)), V3(35, 0, 18), V3(-20, 0, 12)][i];
    return { p, from, delay: hash(i * 3.3) * 1.5 }; });
  function car(col, roof, my = false) {
    const g = new THREE.Group(); W.add(g);
    S(rbox(2.0, 0.75, 4.1, 0.38), M(col, { pat: my ? 6 : 0, patCol: lt(col, -0.06), patScale: 0.2 }), 0, 0.28, 0, g);
    S(rbox(1.7, 0.62, 2.2, 0.3), M(roof), 0, 1.0, -0.2, g);
    S(box(1.72, 0.42, 1.9), M('#2C2752', { lit: true }), 0, 1.07, -0.2, g);
    for (const [wx, wz] of [[-0.95, 1.3], [0.95, 1.3], [-0.95, -1.3], [0.95, -1.3]]) S(new THREE.CylinderGeometry(0.36, 0.36, 0.28, 14).rotateZ(Math.PI / 2), M('#25214A'), wx, 0.36, wz, g);
    const head = [-0.62, 0.62].map((sx) => S(new THREE.CylinderGeometry(0.15, 0.15, 0.06, 12).rotateX(Math.PI / 2), flat('#FFF4DD', { lit: true }), sx, 0.68, 2.06, g));
    const brake = [-0.66, 0.66].map((sx) => S(rbox(0.36, 0.16, 0.06, 0.05), flat('#B3213A', { lit: true }), sx, 0.62, -2.07, g));
    const ind = S(rbox(0.16, 0.12, 0.06, 0.04), flat('#B36B1E', { lit: true }), 0.92, 0.66, -2.06, g);
    const plate = S(box(0.6, 0.18, 0.03), M('#FFFFFF'), 0, 0.42, -2.08, g);
    return { g, head: head.map((m) => m.material), brake: brake.map((m) => m.material), ind: ind.material };
  }
  const CARS = [];
  const COLS = [['#FFD234', '#FFFFFF'], ['#2F5BFF', '#FFFFFF'], ['#FF7EB3', '#FFFFFF'], ['#B9A0FF', '#FFFFFF'], ['#FF5A5F', '#FFFFFF'], ['#14B8A0', '#FFFFFF'], ['#FF9C6B', '#FFFFFF'], ['#5CC8FF', '#FFFFFF']];
  for (let i = 0; i < 10; i++) CARS.push({ ...car(...COLS[i % 8]), k: i });
  const myCar = car('#5EDFB0', '#FFFFFF', true);

  // ---------- the man (walks out to the river at night) ----------
  const man = buildMan(W); man.root.visible = false;

  // ---------- per-frame state ----------
  const sunPos = V3(), _v = V3();
  function update(st, t) {
    const tod = st.tod || 'morning';
    const night = { night: 0.78, predawn: 0.74, dawn: 0.32, morning: 0, noon: 0, afternoon: 0, dusk: 0.42, evening: 0.66 }[tod];
    const dusk = { night: 0, predawn: 0.15, dawn: 0.75, morning: 0, noon: 0, afternoon: 0, dusk: 1, evening: 0.35 }[tod];
    setNight(st.night ?? night); setDusk(st.dusk ?? dusk);
    const sky = st.sky || { night: '#211D45', predawn: '#2E2A5E', dawn: '#FFC4A8', morning: '#9FDBFF', noon: '#86CFFF', afternoon: '#A6D6FF', dusk: '#FF9E7A', evening: '#4A3B86' }[tod];
    scene.background.set(sky); moonCut.material.color.set(sky);
    const isNight = (st.night ?? night) > 0.5;
    // sun disc: east at dawn, west at dusk, given as elevation 0 (centre on the hill line) → 1
    const sunAz = st.sunAz ?? (tod === 'dusk' || tod === 'afternoon' ? Math.PI * 1.06 : -0.12);
    const el = st.sunEl ?? (tod === 'dawn' ? 0.25 : tod === 'dusk' ? 0.15 : 1);
    if (st.sunPos) sunPos.copy(st.sunPos); else sunPos.set(Math.cos(sunAz) * 360, -6 + el * 40, Math.sin(sunAz) * 360);
    sunDisc.position.copy(sunPos); sunDisc.lookAt(0, 0, 0); sunRing.position.copy(sunPos); sunRing.lookAt(0, 0, 0);
    sunDisc.visible = sunRing.visible = !isNight && (st.sunEl !== undefined || !!st.sunPos); sunRing.visible = sunDisc.visible && tod !== 'dawn' && tod !== 'dusk';
    sunDisc.material.color.set(tod === 'dusk' ? '#FFB347' : '#FFD234');
    moon.visible = isNight; moon.position.set(-150, 130, 300); moon.lookAt(0, 0, 0);
    STARS.visible = isNight;
    // windows and lamps
    const ws = st.wave;   // { x, z, r }: the climax wave lights windows as it passes
    for (const w of WINDOWS) {
      let on = isNight && w.T < (st.litFrac ?? 0.55);
      if (ws) on = on || Math.hypot(w.p.x - ws.x, w.p.z - ws.z) < ws.r;
      w.m.uniforms.uEmit.value = on ? 1 : 0; w.m.uniforms.uCol.value.set(on ? '#FFD36E' : isNight ? '#3B3470' : '#BFE4FF');
    }
    for (const wm of mine.wins) { const on = st.myWindow ?? false; wm.m.uniforms.uEmit.value = on ? 1 : 0; wm.m.uniforms.uCol.value.set(on ? '#FFD36E' : isNight ? '#2E2A5C' : '#BFE4FF'); }
    myFan.material.uniforms.uEmit.value = st.myWindow ? 1 : 0; myFan.material.uniforms.uCol.value.set(st.myWindow ? '#FFD36E' : isNight ? '#2E2A5C' : '#BFE4FF');
    const pools = [];
    for (const L of LAMPS) { L.head.uniforms.uEmit.value = isNight ? 1 : 0; L.head.uniforms.uCol.value.set(isNight ? '#FFD36E' : '#FFF1D6'); }
    for (const L of LITS) { const on = isNight && (ws ? Math.hypot(L.p.x - ws.x, L.p.z - ws.z) < ws.r || L.T < 0.4 : L.T < 0.4); L.m.uniforms.uEmit.value = on ? 1 : 0; L.m.uniforms.uCol.value.set(on ? '#FFD36E' : '#FFE38A'); }
    if (isNight) {
      const cp = st.camTarget || V3(0, 0, 0);
      const cand = LAMPS.map((L) => [L.p.distanceTo(cp), [L.p.x, L.p.y, L.p.z, 3.2]]);
      cand.sort((a, b) => a[0] - b[0]); for (const c of cand.slice(0, 18)) pools.push(c[1]);
      if (st.doorOpen) pools.push([DOOR.x, 2.2, DOOR.z + 1.8, 2.6 * c01(st.doorOpen)]);
    }
    setLamps(pools);
    for (const m of mWin) { m.uniforms.uEmit.value = isNight ? 1 : 0; m.uniforms.uCol.value.set(isNight ? '#FFD36E' : '#7FB2FF'); }
    gallery.material.uniforms.uEmit.value = (isNight || st.minaretLit) ? 1 : 0; gallery.material.uniforms.uCol.value.set((isNight || st.minaretLit) ? '#FFD36E' : '#FFE9B8');
    // the call: a ring of light from the minaret
    if (st.ring) setRing(st.ring.x ?? MINARET.x, st.ring.z ?? MINARET.z, st.ring.r, st.ring.w ?? 16, st.ring.k ?? 1, st.ring.col || '#FFF3B0');
    if (st.wave && st.wave.show !== false) setRing(st.wave.x, st.wave.z, st.wave.r, 22, 0.9, '#FFD36E');
    // mosque doors: 0 open, 1 shut (swing, slam, settle)
    const shut = st.mosqueShut ?? 0;
    for (const d of DOORS) d.piv.rotation.y = d.s * lerp(1.45, 0, shut);
    doorGlow.visible = shut < 0.98;
    // his door
    mine.doorPiv.rotation.y = 1.4 * (st.doorOpen || 0); mine.doorLight.visible = (st.doorOpen || 0) > 0.02;
    // water
    for (const g of GLINTS) {
      const x = ((g.x0 + g.sp * t + 150) % 300) - 150, u = (t * 0.35 + g.ph) % 1;
      g.m.position.set(x, 0.125, zr(x) + g.off * RW); g.m.rotation.y = Math.atan2(-(zr(x + 1) - zr(x)), 1);
      g.m.scale.setScalar(Math.max(Math.sin(Math.PI * u), 0.001) * 1.25); g.m.material = isNight ? (hash(g.x0) < 0.5 ? moonSquigM : squigM) : squigM;
    }
    for (const mp of MOONPATH) {   // the moon's broken reflection, a column of squiggles off his step
      mp.m.visible = isNight; if (!isNight) continue;
      const row = mp.i, x = STEP.x + 1.2 + Math.sin(t * 0.9 + mp.ph * 6) * 0.35 + (row % 2 ? 0.5 : -0.4), z = STEP.z + 1.6 + row * 0.62;
      mp.m.position.set(x, 0.128, z); mp.m.rotation.y = 0.1 * Math.sin(t + mp.ph * 4);
      mp.m.scale.setScalar(0.9 + 0.35 * Math.sin(t * 1.7 + mp.ph * 9) - row * 0.02);
    }
    for (const tr of TREES) { tr.c.rotation.z = 0.03 * Math.sin(t * 1.3 + tr.ph); tr.c.rotation.x = 0.015 * Math.sin(t * 1.1 + tr.ph * 2); }
    for (const c of CLOUDS) c.g.position.x = c.x0 + 1.0 * t;
    CLOUDS.forEach((c) => { c.g.visible = !isNight; });
    // boat + ducks
    { const x = -80 + ((2.2 * t) % 160), z = zr(x) + 2.2; boat.position.set(x, 0.12 + 0.05 * Math.sin(t * 2), z); boat.rotation.set(0.03 * Math.sin(t * 1.7), Math.atan2(-(zr(x + 1) - zr(x)), 1), 0); boat.visible = !isNight && st.boat !== false; }
    rower.arms.forEach((a, i) => a.rotation.set(0, 0, (i ? 1 : -1) * (0.9 + 0.5 * Math.sin(t * 2.4))));
    DUCKS.forEach((d, i) => { const a = 0.15 * t + i * 0.5, x = 8 + Math.cos(a) * 6, z = zr(8) - 3 + Math.sin(a) * 1.6; d.position.set(x, 0.1, z); d.rotation.y = -a; d.visible = !isNight; });
    // walkers on the promenades
    for (const w of WALKERS) {
      const s = ((w.ph + w.dir * 1.15 * t) % 90 + 90) % 90, x = -45 + s, z = zr(x) + w.bank * (RW + 2.0 + (w.i % 2) * 0.6);
      walk(w.p, x, z, w.dir > 0 ? 0 : Math.PI, t * 2.8 + w.i); w.p.g.position.y = 0.12; w.p.g.visible = st.walkers !== false && (!isNight || w.i < 2) && Math.hypot(x - (st.camTarget?.x ?? 999), z - (st.camTarget?.z ?? 999)) > 9;
    }
    // worshippers heading for the mosque door after the call
    for (const f of FAITHFUL) {
      const k = st.faithful ?? -1; f.p.g.visible = k >= 0;
      if (k < 0) continue;
      const u = c01((k - f.delay) / 6), to = V3(MOSQUE_DOOR.x + (hash(f.delay) - 0.5) * 2, 0.6, MOSQUE_DOOR.z - 1.5);
      const p = f.from.clone().lerp(to, sm(u)); const a = Math.atan2(to.z - f.from.z, to.x - f.from.x);
      walk(f.p, p.x, p.z, a, t * 3 + f.delay * 5); f.p.g.position.y = p.y + 0.12; f.p.g.visible = u < 0.98;
    }
    // birds: on the balcony, then lift off (st.birds = seconds since lift-off)
    for (const b of BIRDS) {
      const k = st.birds ?? -1;
      if (k < 0) { b.g.position.copy(b.home); b.g.rotation.set(0, -b.a, 0); b.wl.rotation.x = 0; b.wr.rotation.x = 0; continue; }
      const u = k - hash(b.a) * 0.4, a = b.a + u * 0.6, r = 1.85 + u * 9;
      b.g.position.set(MINARET.x + Math.cos(a) * r, BAL + 0.92 + u * 6 + Math.sin(u * 2 + b.ph), MINARET.z + Math.sin(a) * r);
      b.g.rotation.set(0, -a - Math.PI / 2, 0); const f = 0.8 * Math.sin(t * 16 + b.ph); b.wl.rotation.x = f; b.wr.rotation.x = -f;
    }
    // traffic: moving in daytime, the jam on the bridge at Maghrib (his car third in the queue)
    const jam = !!st.jam;
    CARS.forEach((c, i) => {
      if (jam && i < 6) { const z = -18 + i * 5.2; c.g.position.set(BRIDGE_X - 1.9, 2.4, z); c.g.rotation.y = Math.PI; }
      else if (i < 6) { const z = ((i * 13 + 5 * t) % 70) - 30; c.g.position.set(BRIDGE_X + (i % 2 ? 1.9 : -1.9), 2.4, i % 2 ? -z : z); c.g.rotation.y = i % 2 ? 0 : Math.PI; }
      else { const x = ((i * 31 + 7 * t) % 260) - 130; c.g.position.set(i % 2 ? x : -x, 0.06, -28 + (i % 2 ? 1.8 : -1.8)); c.g.rotation.y = i % 2 ? Math.PI / 2 : -Math.PI / 2; }
      const lights = isNight || jam || (st.dusk ?? dusk) > 0.5;
      c.head.forEach((m) => { m.uniforms.uEmit.value = lights ? 1 : 0; m.uniforms.uCol.value.set(lights ? '#FFF1B8' : '#FFF4DD'); });
      c.brake.forEach((m) => { m.uniforms.uEmit.value = jam ? 1 : 0; m.uniforms.uCol.value.set(jam ? '#FF3B5C' : '#B3213A'); });
      c.ind.uniforms.uEmit.value = 0; c.ind.uniforms.uCol.value.set('#B36B1E');
    });
    myCar.g.visible = jam || !!st.myCar;
    if (jam) {
      myCar.g.position.set(BRIDGE_X - 1.9, 2.4, -18 + 2 * 5.2 + 0.0 - 5.2 * 0.0 + (st.carCreep || 0)); myCar.g.rotation.y = Math.PI;
      const brk = st.brakePulse ?? 1; myCar.brake.forEach((m) => { m.uniforms.uEmit.value = 1; m.uniforms.uCol.value.set(new THREE.Color('#B3213A').lerp(new THREE.Color('#FF3B5C'), brk)); });
      const blink = (st.blink ?? (Math.floor(t * 2.5) % 2 === 0)) ? 1 : 0; myCar.ind.uniforms.uEmit.value = blink; myCar.ind.uniforms.uCol.value.set(blink ? '#FFB020' : '#B36B1E');
      myCar.head.forEach((m) => { m.uniforms.uEmit.value = 1; m.uniforms.uCol.value.set('#FFF1B8'); });
      CARS[2].g.visible = false;
    } else CARS[2].g.visible = true;
    // the man outside
    if (st.man) { man.root.visible = true; man.root.position.set(st.man.x, st.man.y || 0, st.man.z); man.root.rotation.set(0, st.man.yaw || 0, 0); applyPose(man, st.man.pose); man.kufi.visible = !!st.man.kufi; }
    else man.root.visible = false;
    manCafe.root.visible = st.cafeMan !== false;
    // Asr shadow decal
    const ms = st.minShadow;
    minShadow.visible = ms !== undefined;
    for (const m of minMeshes) m.castShadow = ms === undefined;
    if (ms !== undefined) { const L = lerp(8, 27, ms); shBody.scale.set(L, 1, 1); shTip.position.set(L, 0.001, 0); }
    // ripples at the step
    const rt = st.ripple;
    RIPS.forEach((m, i) => {
      const k = (rt ?? -1) - i * 0.16; const on = k > 0 && k < 1.6 && (st.rippleWide || i < 3);
      m.visible = on; if (!on) return;
      m.position.set(STEP.x + (i % 2 ? 0.3 : -0.25), 0.135, STEP.z + 1.75 + (i % 3) * 0.14);
      m.scale.setScalar(0.05 + (st.rippleWide ? 1.4 : 0.8) * Math.min(1, k / 1.3)); m.material.opacity = 0.95 * (1 - k / 1.6);
    });
  }
  const P = { shadowTip: (k) => V3(MINARET.x + Math.cos(SH_ANG) * lerp(8, 27, k), 0, MINARET.z + Math.sin(SH_ANG) * lerp(8, 27, k)), minTop: MIN_TOP, cafePhone: cphone.position, tea: tea.position, myTable: myT, myCar: myCar.g, mosqueDoor: MOSQUE_DOOR, step: STEP, door: DOOR, win: WIN, house: HOUSE, ftn: ftn.position, BAL };
  return { scene, update, P, man };
}
