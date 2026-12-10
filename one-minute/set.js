// The set: a real walnut desk, a studio HDRI, and an open brick dollhouse built on it.
// Rooms along x: C wash nook [-32,-20] · A prayer room [-20,6] · B the boy's room [6,30]. Back wall at z=-14, front open (z=+10).
// Outside the back wall: a courtyard, a skyline with a dome and a minaret, a brick sun and moon, and a painted sky card.
import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { COL, BRICK, PLATE, plastic, brickGeo, roundGeo, domeGeo, sphereGeo, mesh, brick, plate, tile, round, at } from './bricks.js';
import { mulberry, lerp, clamp } from '/core/lib.js';

const PH = '/core/assets/polyhaven/';
export const M = 125;                     // 1 metre = 125 studs
export const FLOOR = .62;                 // top of the floorboards
export const WALL_H = 15.6;               // 13 courses
export const L = {                        // landmarks
  xC: [-32, -20], xA: [-20, 6], xB: [6, 30], zBack: -14, zFront: 10,
  winA: { x0: -12, x1: -2, y0: FLOOR + 4.8, y1: FLOOR + 13.2 }, winB: { x0: 17, x1: 24, y0: FLOOR + 5.2, y1: FLOOR + 12.4 },
  doorAB: { z0: -4.5, z1: .5, h: 11.2 }, doorCA: { z0: 1, z1: 5, h: 11.2 }, doorOut: { x0: 9, x1: 13.5, h: 11.2 },
  matHer: { x: -9.3, z: -8.2 }, matHis: { x: -3.6, z: -8.4 },
  clock: { x: 2.2, y: FLOOR + 10.2, z: -13.45 }, sink: { x: -26.5, z: -12 }, table: { x: -16.8, z: -2.2 },
  bed: { x: 25.6, z: -7 }, night: { x: 20.6, z: -12.2 }, tv: { x: 29, z: 4.2 }, cushion: { x: 19.6, z: 4.2 }, rug: { x: 16, z: -3.5 },
  stool: { x: -9.3, z: -6.8 }, lamp: { x: -14, z: 5.5 },
};

// merge static pieces per material: far fewer draw calls (the renderer is software)
class Batch {
  constructor() { this.g = new Map(); }
  add(geo, color, o = {}, x = 0, y = 0, z = 0, ry = 0, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0) {
    const key = color + JSON.stringify(o);
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(sx, sy, sz));
    if (!this.g.has(key)) this.g.set(key, { color, o, list: [] });
    this.g.get(key).list.push(geo.clone().applyMatrix4(m)); return this;
  }
  build(parent, shadow = true) {
    const out = [];
    for (const { color, o, list } of this.g.values()) {
      for (let i = 0; i < list.length; i += 400) {
        const m = new THREE.Mesh(mergeGeometries(list.slice(i, i + 400)), plastic(color, o));
        m.castShadow = shadow && !o.trans; m.receiveShadow = true; parent.add(m); out.push(m);
      }
    }
    return out;
  }
}

function wall(B, color, axis, fixed, a0, a1, holes = [], courses = 13, trim) {
  // a wall one stud thick in running bond: each course is split into the spans between holes, then filled with
  // 4-long bricks (offset by 2 on odd courses) cut at the span ends. Studs only on the top course.
  for (let c = 0; c < courses; c++) {
    const y = FLOOR + c * BRICK, yc = y + BRICK / 2, off = c % 2 ? 2 : 0;
    let spans = [[a0, a1]];
    for (const h of holes) if (yc > h.y0 && yc < h.y1) spans = spans.flatMap(([s, e]) => e <= h.a0 || s >= h.a1 ? [[s, e]] : [[s, h.a0], [h.a1, e]].filter(([p, q]) => q - p > .3));
    const cc = trim && trim(c) ? trim(c) : color;
    for (const [s, e] of spans) {
      let a = s;
      while (a < e - .3) {
        const grid = Math.floor((a - a0 - off) / 4) * 4 + a0 + off + 4;   // next joint on the bond grid
        let b = Math.min(grid > a + .3 ? grid : grid + 4, e);
        if (e - b < .3) b = e;
        const len = b - a;
        const geo = brickGeo(axis === 'x' ? len : 1, axis === 'x' ? 1 : len, BRICK, { tile: c < courses - 1 });
        if (axis === 'x') B.add(geo, cc, {}, (a + b) / 2, y, fixed); else B.add(geo, cc, {}, fixed, y, (a + b) / 2);
        a = b;
      }
    }
  }
}
function floorboards(B, x0, x1, z0, z1, cols, seed) {
  const R = mulberry(seed);
  for (let z = z0; z < z1 - .01; z += 1) {
    let x = x0 - Math.floor(R() * 5);
    while (x < x1) {
      const len = 4 + Math.floor(R() * 4), s = Math.max(x, x0), e = Math.min(x + len, x1);
      if (e - s >= 1) B.add(brickGeo(e - s, 1, .32, { tile: true }), cols[Math.floor(R() * cols.length)], { matte: 1 }, (s + e) / 2, .3, z + .5);
      x += len;
    }
  }
}

export function skyTexture(top, mid, bot, stars = 0) {
  const c = document.createElement('canvas'); c.width = 64; c.height = 512; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, top); gr.addColorStop(.55, mid); gr.addColorStop(1, bot);
  g.fillStyle = gr; g.fillRect(0, 0, 64, 512);
  if (stars) { const R = mulberry(5); g.fillStyle = '#fff'; for (let i = 0; i < 60 * stars; i++) g.fillRect(R() * 64, R() * 300, 1, 1); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export async function buildSet(scene) {
  const hdr = await new RGBELoader().loadAsync(PH + 'photo_studio_loft_hall_2k.hdr');
  hdr.mapping = THREE.EquirectangularReflectionMapping;
  scene.environment = hdr; scene.background = hdr;
  scene.backgroundBlurriness = .55; scene.backgroundIntensity = .2; scene.environmentIntensity = .45;
  scene.environmentRotation.y = scene.backgroundRotation.y = 2.4;

  const tl = new THREE.TextureLoader(), tex = (f, srgb) => { const t = tl.load(PH + f); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3.5, 3.5); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const desk = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), new THREE.MeshStandardMaterial({ map: tex('walnut_diff.jpg', true), normalMap: tex('walnut_nor.jpg'), roughnessMap: tex('walnut_rough.jpg'), roughness: 1 }));
  desk.rotation.x = -Math.PI / 2; desk.position.set(0, 0, -40); desk.receiveShadow = true; scene.add(desk);

  // ── lights (driven per shot by setLight) ──
  const key = new THREE.DirectionalLight('#fff4e8', 3.0); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -.0004; key.shadow.normalBias = .03; key.shadow.radius = 3;
  Object.assign(key.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 5, far: 400 }); scene.add(key, key.target);
  const fill = new THREE.DirectionalLight('#cfe0ff', .4); fill.position.set(60, 40, 80); scene.add(fill);
  RectAreaLightUniformsLib.init();
  const softKey = new THREE.RectAreaLight('#fff6ee', 4, 60, 40); softKey.position.set(-30, 50, 70); softKey.lookAt(-5, 4, 0); scene.add(softKey);
  const softRim = new THREE.RectAreaLight('#e4eeff', 5, 60, 30); softRim.position.set(30, 40, -60); softRim.lookAt(0, 6, -10); scene.add(softRim);
  const lamp = new THREE.PointLight('#ffb36b', 0, 60, 1.6); lamp.position.set(L.lamp.x, FLOOR + 10.5, L.lamp.z); scene.add(lamp);
  const hall = new THREE.PointLight('#ffc98a', 0, 40, 1.6); hall.position.set(.5, FLOOR + 13.5, -2.5); scene.add(hall);
  const tvL = new THREE.PointLight('#7fb6ff', 0, 30, 1.8); tvL.position.set(27.5, FLOOR + 4.5, 4.2); scene.add(tvL);
  const amb1 = new THREE.PointLight('#ff2a2a', 0, 70, 1.3), amb2 = new THREE.PointLight('#2a5bff', 0, 70, 1.3); scene.add(amb1, amb2);
  const winGlow = new THREE.RectAreaLight('#ffd7a0', 0, 10, 8.4); winGlow.position.set(-7, FLOOR + 9, -13.4); winGlow.lookAt(-7, FLOOR + 6, 0); scene.add(winGlow);
  const winGlowB = new THREE.RectAreaLight('#ffd7a0', 0, 7, 7.2); winGlowB.position.set(20.5, FLOOR + 8.8, -13.4); winGlowB.lookAt(20.5, FLOOR + 6, 0); scene.add(winGlowB);

  const house = new THREE.Group(); scene.add(house);
  const B = new Batch();
  // base: a thin grey baseplate under the house + floorboards
  B.add(brickGeo(62, 25, .3, { tile: true }), COL.dgray, { matte: 1 }, -1, 0, -2);
  floorboards(B, -20, 6, -14, 10, [COL.rbrown, COL.brown, '#8a4b26'], 3);
  floorboards(B, 6, 30, -14, 10, ['#b07a4f', '#9c6640', '#c08a5a'], 4);
  for (let x = -32; x < -20; x += 2) for (let z = -14; z < 10; z += 2) B.add(brickGeo(2, 2, .32, { tile: true }), ((x + z) / 2) % 2 ? COL.white : '#cfe3e8', { matte: 1 }, x + 1, .3, z + 1);
  // walls
  const wA = L.winA, wB = L.winB, dO = L.doorOut;
  const backHoles = [{ a0: wA.x0, a1: wA.x1, y0: wA.y0, y1: wA.y1 }, { a0: wB.x0, a1: wB.x1, y0: wB.y0, y1: wB.y1 }, { a0: dO.x0, a1: dO.x1, y0: 0, y1: FLOOR + dO.h }];
  const backCol = x => x;
  // back wall split into three rooms with their own colours
  wall(B, COL.white, 'x', -14.5, -32, -20, [], 13, c => c === 3 ? '#9fd3dc' : null);
  wall(B, COL.cream, 'x', -14.5, -20, 6, backHoles.slice(0, 1), 13, c => c === 0 ? COL.dtan : null);
  wall(B, '#b9cfe0', 'x', -14.5, 6, 30, backHoles.slice(1), 13, c => c === 0 ? COL.white : null);
  // partitions and outer side walls
  const dAB = L.doorAB, dCA = L.doorCA;
  wall(B, COL.white, 'z', -32.5, -15, 10, [], 13);
  wall(B, COL.cream, 'z', -20, -14, 10, [{ a0: dCA.z0, a1: dCA.z1, y0: 0, y1: FLOOR + dCA.h }], 13, c => c === 0 ? COL.dtan : null);
  wall(B, COL.cream, 'z', 6, -14, 10, [{ a0: dAB.z0, a1: dAB.z1, y0: 0, y1: FLOOR + dAB.h }], 13, c => c === 0 ? COL.dtan : null);
  wall(B, '#b9cfe0', 'z', 30.5, -15, 10, [], 13);
  // door frames (white trims) for A–B and C–A, and the outside door frame
  const trim = (x, z, w, d, h) => B.add(brickGeo(w, d, h, { tile: true }), COL.white, {}, x, FLOOR, z);
  for (const z of [dAB.z0 - .3, dAB.z1 + .3]) trim(6, z, 1.5, .6, dAB.h);
  B.add(brickGeo(1.5, dAB.z1 - dAB.z0 + 1.2, .6, { tile: true }), COL.white, {}, 6, FLOOR + dAB.h - .6, (dAB.z0 + dAB.z1) / 2);
  for (const z of [dCA.z0 - .3, dCA.z1 + .3]) trim(-20, z, 1.5, .6, dCA.h);
  for (const x of [dO.x0 - .3, dO.x1 + .3]) trim(x, -14.5, .6, 1.5, dO.h);
  // windows: frames, sills, mullions
  for (const w of [wA, wB]) {
    const cx = (w.x0 + w.x1) / 2, W = w.x1 - w.x0, Hh = w.y1 - w.y0;
    B.add(brickGeo(W + 1.2, 2.0, PLATE), COL.white, {}, cx, w.y0 - PLATE, -14.1);                       // sill (studs up)
    B.add(brickGeo(W, 1.0, .5, { tile: true }), COL.white, {}, cx, w.y1 - .5, -14.5);                     // head
    for (const x of [w.x0 + .25, w.x1 - .25]) B.add(brickGeo(.5, 1.0, Hh, { tile: true }), COL.white, {}, x, w.y0, -14.5);   // jambs
    B.add(brickGeo(.4, .5, Hh - .5, { tile: true }), COL.white, {}, cx, w.y0, -14.6);                      // mullion
    B.add(brickGeo(W - .5, .5, .4, { tile: true }), COL.white, {}, cx, w.y0 + Hh * .52, -14.6);            // transom
  }
  // ── furniture (static) ──
  // A: bookshelf on the left wall, plant, small table, floor lamp
  const sx = -19, sz = 6.5;
  for (let i = 0; i < 4; i++) B.add(brickGeo(2, 6, PLATE), COL.rbrown, {}, sx + 1, FLOOR + i * 3, sz);
  for (const z of [sz - 2.6, sz + 2.6]) B.add(brickGeo(2, .8, 9.4, { tile: true }), COL.rbrown, {}, sx + 1, FLOOR, z);
  const R = mulberry(9), bk = [COL.red, COL.blue, COL.green, COL.tan, COL.dred, COL.yellow, COL.teal];
  for (let i = 0; i < 3; i++) { let z = sz - 2.1; while (z < sz + 2) { const w = .4 + R() * .45; const h = 1.6 + R() * .9; B.add(brickGeo(1.4, w, h, { tile: true }), bk[Math.floor(R() * bk.length)], {}, sx + 1, FLOOR + i * 3 + PLATE, z + w / 2); z += w + .04; } }
  const T = L.table;
  B.add(brickGeo(4, 4, PLATE), COL.rbrown, {}, T.x, FLOOR + 3.2, T.z);
  for (const [dx, dz] of [[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5]]) B.add(roundGeo(.5, 3.2, { tile: true }), COL.rbrown, {}, T.x + dx, FLOOR, T.z + dz);
  B.add(roundGeo(1, BRICK * 2), COL.orange, {}, -18.2, FLOOR, -12.4);
  for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28, r = .6 + R() * .5; B.add(roundGeo(.5, PLATE), COL.green, {}, -18.2 + Math.cos(a) * r, FLOOR + BRICK * 2 + (i % 3) * .4, -12.4 + Math.sin(a) * r); }
  B.add(roundGeo(.5, BRICK * 2), '#5c9e3a', {}, -18.2, FLOOR + BRICK * 2, -12.4);
  // floor lamp
  B.add(roundGeo(1, PLATE), COL.black, {}, L.lamp.x, FLOOR, L.lamp.z);
  B.add(roundGeo(.25, 9.4, { tile: true }), COL.dgray, {}, L.lamp.x, FLOOR + .4, L.lamp.z);
  // B: bed, nightstand, rug, TV cabinet, cushion, toy box
  const bd = L.bed;
  B.add(brickGeo(7, 13, BRICK), COL.rbrown, {}, bd.x, FLOOR, bd.z);
  B.add(brickGeo(7, 1, BRICK * 4, { tile: true }), COL.rbrown, {}, bd.x, FLOOR, bd.z - 6.6);
  B.add(brickGeo(6.4, 12, PLATE * 2, { tile: true }), COL.white, {}, bd.x, FLOOR + BRICK, bd.z + .3);
  B.add(brickGeo(4.6, 2.4, PLATE, { tile: true }), COL.white, {}, bd.x - .8, FLOOR + BRICK + PLATE * 2, bd.z - 4.7);
  const ns = L.night;
  B.add(brickGeo(3, 3, BRICK * 3), COL.tan, {}, ns.x, FLOOR, ns.z);
  B.add(brickGeo(3, 3, PLATE), COL.dtan, {}, ns.x, FLOOR + BRICK * 3, ns.z);
  for (let r = 0; r < 3; r++) B.add(roundGeo(4.5 - r * 1.3, .14, { tile: true }), [COL.blue, COL.white, COL.yellow][r], { matte: 1 }, L.rug.x, .62 + r * .01, L.rug.z);
  const tv = L.tv;
  B.add(brickGeo(2, 7, BRICK * 2), COL.black, {}, tv.x, FLOOR, tv.z);
  B.add(brickGeo(1, 6.4, 4.4, { tile: true }), COL.black, {}, tv.x + .2, FLOOR + BRICK * 2, tv.z);
  B.add(roundGeo(2, BRICK, { tile: false }), COL.red, {}, L.cushion.x, FLOOR, L.cushion.z);
  B.add(brickGeo(4, 3, BRICK * 2), COL.yellow, {}, 9.5, FLOOR, 7.5);
  B.add(brickGeo(4, 3, PLATE), COL.red, {}, 9.5, FLOOR + BRICK * 2, 7.5);
  // C: sink pedestal + basin, tap, towel rail
  const sk = L.sink;
  B.add(roundGeo(1, BRICK * 4, { tile: true }), COL.white, {}, sk.x, FLOOR, sk.z + .5);
  B.add(brickGeo(5, 4, BRICK), COL.white, {}, sk.x, FLOOR + BRICK * 4, sk.z + .5);
  B.add(brickGeo(3.6, 2.6, .3, { tile: true }), '#d8e4ea', {}, sk.x, FLOOR + BRICK * 5 - .05, sk.z + .6);
  B.add(roundGeo(.3, 2.2, { tile: true }), COL.lgray, {}, sk.x, FLOOR + BRICK * 5, sk.z - 1.2);
  B.add(brickGeo(.5, 1.6, .5, { tile: true }), COL.lgray, {}, sk.x, FLOOR + BRICK * 5 + 1.8, sk.z - .5);
  B.add(brickGeo(4, .4, 5, { tile: true }), '#9fd3dc', {}, sk.x, FLOOR + BRICK * 6.5, -13.9);
  B.add(brickGeo(4, .5, 3.2, { tile: true }), COL.teal, {}, -22, FLOOR + 6, -13.7);

  // ── outside: courtyard, low wall, skyline with dome and minaret ──
  B.add(brickGeo(64, 30, .3, { tile: true }), '#4f9e3a', { matte: 1 }, -1, 0, -31);
  for (let x = -32; x < 30; x += 4) B.add(brickGeo(4, 1, BRICK * 2, { tile: false }), COL.tan, {}, x + 2, .3, -46.5);
  B.add(roundGeo(1, BRICK * 4, { tile: true }), COL.rbrown, {}, 26, .3, -24);
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; B.add(roundGeo(1, BRICK), COL.green, {}, 26 + Math.cos(a) * 1.4, .3 + BRICK * 4 + (i % 3) * .6, -24 + Math.sin(a) * 1.4); }
  B.add(sphereGeo(2.2), COL.green, {}, 26, .3 + BRICK * 6.5, -24);
  // skyline: buildings at z=-58…-70 standing on the desk, so a horizon line sits behind the low wall in the window view
  const sk2 = mulberry(21), bcol = [COL.tan, COL.sand, COL.white, '#d6b98c', COL.cream, '#c9a77a'];
  for (let x = -70; x < 60; ) {
    const w = 4 + Math.floor(sk2() * 5), h = 3 + Math.floor(sk2() * 4);
    B.add(brickGeo(w, 4, h * BRICK, { tile: false }), bcol[Math.floor(sk2() * bcol.length)], {}, x + w / 2, 0, -74 - sk2() * 6);
    for (let k = 1; k < h; k += 2) for (let j = 0; j < w - 1; j += 2) if (sk2() < .45) B.add(brickGeo(1, .3, BRICK * .8, { tile: true }), '#3c4a5a', {}, x + 1 + j, k * BRICK, -71.8);
    x += w + 1;
  }
  // mosque: dome and minaret (left of window centre in the A-window view)
  const mq = { x: -16, z: -78 };
  B.add(brickGeo(14, 8, BRICK * 6, { tile: false }), COL.white, {}, mq.x, 0, mq.z);
  B.add(roundGeo(4.5, BRICK, { tile: true }), COL.white, {}, mq.x, BRICK * 6, mq.z);
  B.add(domeGeo(4.4), '#2f8f83', {}, mq.x, BRICK * 7, mq.z);
  B.add(roundGeo(.3, 1.6, { tile: true }), COL.yellow, {}, mq.x, BRICK * 7 + 4.2, mq.z);
  const mn = { x: -3, z: -76 };
  B.add(roundGeo(1.2, BRICK * 14, { tile: true }), COL.white, {}, mn.x, 0, mn.z);
  B.add(roundGeo(1.7, PLATE, { tile: true }), COL.tan, {}, mn.x, BRICK * 10, mn.z);
  B.add(roundGeo(1.7, PLATE, { tile: true }), COL.tan, {}, mn.x, BRICK * 14, mn.z);
  B.add(roundGeo(1, BRICK * 2, { tile: true }), COL.white, {}, mn.x, BRICK * 14 + PLATE, mn.z);
  B.add(domeGeo(1.05), '#2f8f83', {}, mn.x, BRICK * 16 + PLATE, mn.z);
  B.add(roundGeo(.18, 1.6, { tile: true }), COL.yellow, {}, mn.x, BRICK * 16 + PLATE + .9, mn.z);
  B.build(house);

  // minaret crescent finials (small yellow crescents)
  const cres = (r, x, y, z, th = .22) => {
    const g = new THREE.TorusGeometry(r, th, 8, 24, Math.PI * 1.35); const m = new THREE.Mesh(g, plastic(COL.yellow)); m.position.set(x, y, z); m.rotation.z = Math.PI * .82; m.castShadow = true; scene.add(m); return m;
  };
  cres(.55, mn.x, BRICK * 16 + PLATE + 3.0, mn.z, .14); cres(.7, mq.x, BRICK * 7 + 6.3, mq.z, .16);

  // painted sky card on the desk behind the skyline (a real backdrop, lit by its own emissive paint)
  const skyMat = new THREE.MeshBasicMaterial({ map: skyTexture('#1d2b52', '#4a66a8', '#d9a983'), toneMapped: true });
  const skyCard = new THREE.Mesh(new THREE.PlaneGeometry(220, 110), skyMat); skyCard.position.set(-5, 55, -100); scene.add(skyCard);

  // brick sun: a disc of translucent yellow and orange round plates (rebuilt per time of day)
  const sun = new THREE.Group(); scene.add(sun);
  const sunMat = new THREE.MeshBasicMaterial({ color: '#ffd35a' });
  const sunCore = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.2, .4, 40), sunMat); sunCore.rotation.x = Math.PI / 2; sun.add(sunCore);
  const rays = [];
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * Math.PI * 2, r = new THREE.Mesh(roundGeo(.5, PLATE, { tile: false }), new THREE.MeshBasicMaterial({ color: '#ffb02e', transparent: true, opacity: .85 }));
    r.rotation.x = Math.PI / 2; r.position.set(Math.cos(a) * 5.2, Math.sin(a) * 5.2, -.1); sun.add(r); rays.push(r);
  }
  const studsS = [];
  for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) if (i * i + j * j <= 12) { const s = new THREE.Mesh(roundGeo(.26, .18, { tile: true }), new THREE.MeshBasicMaterial({ color: '#ffe48a' })); s.rotation.x = Math.PI / 2; s.position.set(i * 1.1, j * 1.1, .25); sun.add(s); studsS.push(s); }
  // brick crescent moon
  const moon = new THREE.Group(); scene.add(moon);
  for (let i = 0; i < 11; i++) {
    const a = -1.9 + i / 10 * 3.8, r = new THREE.Mesh(roundGeo(.9 - Math.abs(i - 5) * .1, PLATE, { tile: false }), new THREE.MeshBasicMaterial({ color: '#fff2b0' }));
    r.rotation.x = Math.PI / 2; r.position.set(Math.cos(a) * 3.2, Math.sin(a) * 3.2, 0); moon.add(r);
  }
  moon.visible = false;

  // real props: the tea set (a cup the size of a building) and a desk lamp, off to the sides of the house
  const gl = new GLTFLoader(), load = async n => (await gl.loadAsync(`${PH}${n}/${n}.gltf`)).scene;
  const tea = await load('tea_set_01');
  const keep = { tea_set_01_teapot_01: [72, -52, .6], tea_set_01_teapot_01_lid: [72, -52, .6], tea_set_01_cup_small_01: [52, 22, 2.2], tea_set_01_saucer_circular_04: [52, 22, 0] };
  const dead = [];
  tea.traverse(o => { if (!o.name.startsWith('tea_set_01_')) return; const k = keep[o.name]; if (!k) dead.push(o); else { o.position.set(k[0] / M, o.position.y + (o.name.includes('cup_small') ? .012 : 0), k[1] / M); o.rotation.y = k[2]; } });
  dead.forEach(o => o.parent.remove(o));
  tea.scale.setScalar(M); scene.add(tea);
  const dl = await load('desk_lamp_arm_01'); dl.scale.setScalar(M); dl.position.set(-150, 0, -90); dl.rotation.y = 1.2; scene.add(dl);
  for (const o of [tea, dl]) o.traverse(m => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; } });

  return { key, fill, softKey, softRim, lamp, hall, tvL, amb1, amb2, winGlow, winGlowB, skyMat, skyCard, sun, sunMat, rays, moon, house, tea, deskLamp: dl };
}

// ── time-of-day looks ──
export const LOOKS = {
  //            key colour, key intensity, key direction (from target), env, bg, fill, softbox scale, lamp, hall, sky (top, mid, horizon), stars, window glow
  predawn: { key: '#6f86c6', k: .55, dir: [-10, 30, -60], env: .12, bg: .06, fill: .08, soft: .12, lamp: 60, hall: 150, sky: ['#0b1433', '#233a7a', '#6a6fa8'], stars: .6, glow: ['#8fa6ff', 1.2] },
  dawn: { key: '#93a6dc', k: .9, dir: [-10, 25, -60], env: .18, bg: .09, fill: .12, soft: .2, lamp: 70, hall: 90, sky: ['#13204a', '#3d5aa0', '#e3a37c'], stars: .2, glow: ['#c6b5ff', 1.6] },
  sunrise: { key: '#ffc48a', k: 4.2, dir: [-12, 14, -60], env: .4, bg: .2, fill: .25, soft: .6, lamp: 40, hall: 60, sky: ['#3a5fa8', '#8fb0d8', '#ffc48a'], stars: 0, glow: ['#ffc48a', 5] },
  noon: { key: '#fff6ea', k: 4.4, dir: [-8, 70, -30], env: .6, bg: .26, fill: .45, soft: 1, lamp: 0, hall: 0, sky: ['#2f6fcf', '#6fa7e8', '#cfe4f5'], stars: 0, glow: ['#e8f2ff', 3] },
  asr: { key: '#ffcf86', k: 4.2, dir: [-24, 34, -50], env: .48, bg: .22, fill: .35, soft: .8, lamp: 0, hall: 0, sky: ['#3f6fb8', '#9bb8d6', '#f5cf8e'], stars: 0, glow: ['#ffd08a', 4] },
  sunset: { key: '#ff7a3c', k: 4.6, dir: [-14, 10, -60], env: .32, bg: .16, fill: .2, soft: .45, lamp: 25, hall: 0, sky: ['#3b2a5c', '#c4506a', '#ff9a4a'], stars: 0, glow: ['#ff8a4a', 5] },
  dusk: { key: '#7a6fb0', k: .8, dir: [-14, 10, -60], env: .14, bg: .07, fill: .1, soft: .16, lamp: 60, hall: 0, sky: ['#141a3a', '#3e3a70', '#8a5a7a'], stars: .2, glow: ['#9c8ad0', 1.2] },
  night: { key: '#6a80bf', k: .5, dir: [-10, 40, -60], env: .07, bg: .04, fill: .05, soft: .08, lamp: 110, hall: 0, sky: ['#04081a', '#0b1838', '#1e2c58'], stars: 1, glow: ['#7d98ff', .8] },
};
