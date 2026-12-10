// Props on and around the family roof, and small actors (pigeons, crowds, kites in the sky).
import * as THREE from 'three';
import { clamp, lerp, mulberry, hash } from '/core/lib.js';
import { HOME } from './town.js';
import { ACT } from './people.js';

const Hh = HOME.h;
const std = (c, r = .7, extra = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, ...extra });
const shadowAll = g => { g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return g; };
const canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

// roof layout (world coordinates)
export const ROOF = {
  y: Hh,
  qiblaYaw: Math.PI / 2,                    // everyone prays facing +x (east)
  matM: { x: .2, z: 1.15 },                 // centre of the mother's red mat
  matB: { x: .05, z: 2.1 },                 // centre of the boy's green mat (to her right, +z)
  bed: { x0: .5, x1: 2.45, z0: -4.6, z1: -3.6 },
  mattress: { x0: -4.6, x1: -3.65, z0: -1.95, z1: .05 },
  tap: { x: -2.2, y: Hh + .78, z: -3.55 },
  basin: { x: -1.85, z: -3.55 },
  door: { x: -4.25, z: -2.4, w: 1.05, h: 2.05 },
  stick: { x: 3.85, z: 3.75 },
  clock: { x: -3.25, z: -2.15 },
  bulbA: [-2.2, Hh + 2.38, -2.4], bulbB: [4.55, Hh + 2.55, 4.55],
};

// ——— prayer mats (unroll toward +local z) ———
function matTexture(kind) {
  return canvasTex(512, 896, (g, w, h) => {
    const red = kind === 'red';
    const field = red ? '#9c1f2a' : '#0f5a3a', border = red ? '#d8a23c' : '#e0942a', inner = red ? '#6d1420' : '#0a3f28', accent = red ? '#1f5a7a' : '#c8302a';
    g.fillStyle = field; g.fillRect(0, 0, w, h);
    // weave noise
    const R = mulberry(red ? 3 : 4);
    for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${R() < .5 ? '0,0,0' : '255,255,255'},${R() * .05})`; g.fillRect(R() * w, R() * h, 2, 2); }
    if (!red) { g.strokeStyle = 'rgba(224,148,42,.35)'; g.lineWidth = 3; for (let k = -h; k < w + h; k += 46) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + h, h); g.stroke(); g.beginPath(); g.moveTo(k + h, 0); g.lineTo(k, h); g.stroke(); } }
    // borders
    g.strokeStyle = border; g.lineWidth = 26; g.strokeRect(30, 54, w - 60, h - 108);
    g.strokeStyle = accent; g.lineWidth = 6; g.strokeRect(52, 76, w - 104, h - 152);
    g.strokeStyle = border; g.lineWidth = 4; g.strokeRect(14, 38, w - 28, h - 76);
    // little lozenges in the border band
    g.fillStyle = accent; for (let y = 70; y < h - 70; y += 34) for (const x of [30, w - 30]) { g.beginPath(); g.moveTo(x, y - 8); g.lineTo(x + 7, y); g.lineTo(x, y + 8); g.lineTo(x - 7, y); g.fill(); }
    // mihrab arch at the head end (top of the canvas = far end, +z)
    g.fillStyle = inner; g.beginPath(); g.moveTo(90, h - 160); g.lineTo(90, 300); g.quadraticCurveTo(90, 150, w / 2, 110); g.quadraticCurveTo(w - 90, 150, w - 90, 300); g.lineTo(w - 90, h - 160); g.closePath(); g.fill();
    g.strokeStyle = border; g.lineWidth = 8; g.stroke();
    // lamp motif and a medallion
    g.strokeStyle = border; g.lineWidth = 5; g.beginPath(); g.moveTo(w / 2, 120); g.lineTo(w / 2, 220); g.stroke();
    g.fillStyle = border; g.beginPath(); g.ellipse(w / 2, 250, 26, 34, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = accent; g.beginPath(); g.ellipse(w / 2, 250, 12, 18, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = border; g.lineWidth = 4;
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; g.beginPath(); g.moveTo(w / 2, h * .62); g.lineTo(w / 2 + Math.cos(a) * 60, h * .62 + Math.sin(a) * 60); g.stroke(); }
    g.beginPath(); g.arc(w / 2, h * .62, 62, 0, Math.PI * 2); g.stroke();
    // fringe at both ends
    g.fillStyle = '#f3ead6'; g.fillRect(0, 0, w, 36); g.fillRect(0, h - 36, w, 36);
    g.strokeStyle = 'rgba(120,100,70,.5)'; g.lineWidth = 2; for (let x = 4; x < w; x += 9) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 2, 36); g.moveTo(x, h - 36); g.lineTo(x - 2, h); g.stroke(); }
  });
}
export function makeMat(kind) {
  const W = (kind === 'red' ? .7 : .55) * ACT, L = (kind === 'red' ? 1.2 : .92) * ACT;
  const tex = matTexture(kind); tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  const g = new THREE.Group();
  const flatGeo = new THREE.PlaneGeometry(W, 1); flatGeo.rotateX(-Math.PI / 2);
  const flatM = new THREE.MeshStandardMaterial({ map: tex, roughness: .95 });
  const flat = new THREE.Mesh(flatGeo, flatM); flat.position.y = .006; flat.receiveShadow = true; g.add(flat);
  const rollM = new THREE.MeshStandardMaterial({ color: kind === 'red' ? '#6a1520' : '#1a5434', roughness: .95 });
  const roll = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, W, 20), rollM); roll.rotation.z = Math.PI / 2; roll.castShadow = roll.receiveShadow = true; g.add(roll);
  const corner = new THREE.Mesh(new THREE.PlaneGeometry(W * .22, W * .22), new THREE.MeshStandardMaterial({ color: kind === 'red' ? '#d8a23c' : '#e0942a', roughness: .95, side: THREE.DoubleSide })); corner.visible = false; g.add(corner);
  const api = { g, W, L, u: 1 };
  // u: 0 = rolled, 1 = flat; lift: corner flutter (0..1)
  api.set = (u, lift = 0) => {
    u = clamp(u); api.u = u;
    const lu = Math.max(u, .001) * L;
    flat.scale.set(1, 1, lu); flat.position.z = -L / 2 + lu / 2; flat.visible = u > .01;
    tex.repeat.set(1, Math.max(u, .001)); tex.offset.set(0, 0);
    const r = .028 * ACT * Math.sqrt(1 - u) + .004;
    roll.scale.set(r, 1, r); roll.position.set(0, r, -L / 2 + lu); roll.visible = u < .985;
    flat.rotation.x = 0; flat.position.y = .006 + (lift > 0 ? 0 : 0);
    api.lift = lift;
    if (lift > 0) { corner.visible = true; corner.rotation.set(-Math.PI / 2 + lift * 1.1, 0, .785); corner.position.set(W / 2 - W * .08, .012 + lift * .04, -L / 2 + W * .08); }
    else corner.visible = false;
  };
  api.set(1);
  return api;
}

// ——— tasbih: 33 beads + an elongated head bead + tassel ———
export function makeTasbih(n = 33) {
  const r = .0055 * ACT;
  const beadM = new THREE.MeshPhysicalMaterial({ color: '#7a3e1c', roughness: .28, clearcoat: .8, clearcoatRoughness: .2 });
  const im = new THREE.InstancedMesh(new THREE.SphereGeometry(r, 12, 10), beadM, 40); im.frustumCulled = false; im.castShadow = true; im.receiveShadow = true;
  const head = new THREE.Mesh(new THREE.CylinderGeometry(r * .8, r * .8, r * 4, 10), beadM); head.castShadow = true;
  const tassel = new THREE.Mesh(new THREE.ConeGeometry(r * 1.6, r * 7, 10), std('#2f7f5f', .9)); tassel.castShadow = true;
  const string = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(), new THREE.Vector3(0, .01, 0)]), 2, .0006, 3), std('#e6dcc0', .8));
  const g = new THREE.Group(); g.add(im, head, tassel, string);
  const api = { g, im, head, tassel, n, r, string };
  const d = new THREE.Object3D();
  // P: array of n THREE.Vector3 (world); headPos, tasselPos optional; drawString
  api.setBeads = (P, o = {}) => {
    api.g.visible = true;
    for (let i = 0; i < 40; i++) {
      if (i < P.length && P[i]) { d.position.copy(P[i]); d.scale.setScalar(1); } else { d.position.set(0, -999, 0); d.scale.setScalar(0); }
      d.updateMatrix(); im.setMatrixAt(i, d.matrix);
    }
    im.instanceMatrix.needsUpdate = true; im.count = 40;
    head.visible = !!o.head; if (o.head) { head.position.copy(o.head); head.quaternion.copy(o.headQ || new THREE.Quaternion()); }
    tassel.visible = !!o.tassel; if (o.tassel) { tassel.position.copy(o.tassel); tassel.quaternion.copy(o.tasselQ || new THREE.Quaternion()); }
    string.visible = !!o.string;
    if (o.string && o.string.length > 1) { string.geometry.dispose(); string.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(o.string, !!o.closed), Math.min(120, o.string.length * 3), .00065 * ACT, 4, !!o.closed); }
  };
  // a closed loop through a curve function c(u) (u 0..1), world space
  api.loop = (c, o = {}) => {
    const P = [], n = o.n ?? api.n;
    for (let i = 0; i < n; i++) P.push(c((i + .5) / (n + 3)));
    const hd = c((n + 1.5) / (n + 3)), tq = c((n + 2.4) / (n + 3));
    const dir = new THREE.Vector3(0, -1, 0);
    api.setBeads(P, { head: hd, tassel: hd.clone().add(dir.clone().multiplyScalar(api.r * 5)), string: [...Array(48)].map((_, i) => c(i / 48)), closed: true });
    return P;
  };
  api.hide = () => { api.g.visible = false; };
  return api;
}
// deterministic scatter: beads fall from a start set, bounce on the roof floor (y0), roll with friction
export function scatterBeads(start, t, o = {}) {
  const y0 = o.y0 ?? Hh + .005, r = .0055 * ACT;
  return start.map((p, i) => {
    const R = mulberry(1000 + i * 17 + (o.seed || 0));
    const vx = (R() - .5) * (o.spread ?? 1.6), vz = (R() - .5) * (o.spread ?? 1.6) + (o.bias ?? 0), vy = R() * .9 + .2;
    const delay = (o.delays ? o.delays[i] : R() * .08);
    let tt = Math.max(0, t - delay), x = p.x, y = p.y, z = p.z, vY = vy, vX = vx, vZ = vz;
    const g = 9.8, dt = 1 / 240; let steps = Math.floor(tt / dt);
    for (let s = 0; s < steps; s++) {
      vY -= g * dt; x += vX * dt; y += vY * dt; z += vZ * dt;
      if (y < y0 + r) { y = y0 + r; if (vY < 0) { vY = -vY * .45; vX *= .8; vZ *= .8; if (Math.abs(vY) < .15) vY = 0; } const f = Math.max(0, 1 - 2.2 * dt); vX *= f; vZ *= f; }
    }
    return new THREE.Vector3(x, y, z);
  });
}

// ——— alarm clock ———
export function makeClock() {
  const g = new THREE.Group(), red = new THREE.MeshPhysicalMaterial({ color: '#c8352b', roughness: .35, clearcoat: .7 }), chrome = std('#d8d8d8', .2, { metalness: .9 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, .045, 32), red); body.rotation.x = Math.PI / 2; body.position.y = .075; g.add(body);
  const faceT = canvasTex(256, 256, (c, w) => { c.fillStyle = '#f7f2e6'; c.beginPath(); c.arc(128, 128, 126, 0, Math.PI * 2); c.fill(); c.strokeStyle = '#222'; for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2, r0 = i % 5 ? 112 : 98; c.lineWidth = i % 5 ? 2 : 6; c.beginPath(); c.moveTo(128 + Math.cos(a) * r0, 128 + Math.sin(a) * r0); c.lineTo(128 + Math.cos(a) * 120, 128 + Math.sin(a) * 120); c.stroke(); } });
  const face = new THREE.Mesh(new THREE.CircleGeometry(.052, 32), new THREE.MeshStandardMaterial({ map: faceT, roughness: .4 })); face.position.set(0, .075, .0231); g.add(face);
  const glass = new THREE.Mesh(new THREE.TorusGeometry(.055, .004, 8, 32), chrome); glass.position.set(0, .075, .023); g.add(glass);
  const hands = [];
  for (const [l, wdt] of [[.03, .004], [.044, .003]]) { const h = new THREE.Mesh(new THREE.BoxGeometry(wdt, l, .002), std('#151515', .5)); h.geometry.translate(0, l / 2, 0); h.position.set(0, .075, .026); g.add(h); hands.push(h); }
  const bells = [];
  for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.SphereGeometry(.03, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), chrome); b.position.set(s * .04, .128, -.004); b.rotation.z = -s * .5; g.add(b); bells.push(b); }
  const hammer = new THREE.Group(); hammer.position.set(0, .12, -.01); g.add(hammer);
  const hs = new THREE.Mesh(new THREE.CylinderGeometry(.003, .003, .03, 6), chrome); hs.position.y = .015; hammer.add(hs);
  const hb = new THREE.Mesh(new THREE.SphereGeometry(.007, 8, 6), chrome); hb.position.y = .03; hammer.add(hb);
  for (const s of [-1, 1]) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(.004, .006, .03, 6), chrome); leg.position.set(s * .035, .015, 0); leg.rotation.z = s * .4; g.add(leg); }
  const handle = new THREE.Mesh(new THREE.TorusGeometry(.03, .003, 6, 20, Math.PI), chrome); handle.position.set(0, .14, -.004); g.add(handle);
  g.scale.setScalar(ACT);
  shadowAll(g);
  return { g, hands, hammer, set(hr, ring) { hands[0].rotation.z = -hr / 12 * Math.PI * 2; hands[1].rotation.z = -(hr % 1) * Math.PI * 2; hammer.rotation.z = ring ? Math.sin(ring * 180) * .5 : 0; g.position.x = this.base?.x ?? g.position.x; } };
}

// ——— water stream (tap) ———
export function makeWater() {
  const mat = new THREE.MeshPhysicalMaterial({ color: '#cfe8ff', roughness: .05, transmission: 0, transparent: true, opacity: .55, metalness: 0, clearcoat: 1, emissive: '#3a5a7a', emissiveIntensity: .15 });
  mat.onBeforeCompile = sh => {
    sh.uniforms.uT = { value: 0 }; mat.userData.sh = sh;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vU;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvU = uv;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vU; uniform float uT;').replace('#include <color_fragment>', `#include <color_fragment>
      float s = sin(vU.y * 60. + uT * 40. + sin(vU.x * 6.28) * 2.) * .5 + .5; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.), s * .35); diffuseColor.a *= .7 + .3 * s;`);
  };
  const stream = new THREE.Mesh(new THREE.CylinderGeometry(.006, .009, 1, 10, 8, true), mat); stream.geometry.translate(0, -.5, 0);
  const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(.004, 8, 6), mat, 40); drops.frustumCulled = false;
  const g = new THREE.Group(); g.add(stream, drops);
  const d = new THREE.Object3D();
  return {
    g, stream, drops, mat,
    // from: spout (world), len: stream length, t: time (s), splash: point where it hits (world) or null, on: 0..1
    set(from, len, t, splash, on = 1, spread = .12) {
      g.visible = on > 0;
      stream.position.copy(from); stream.scale.set(on, len, on);
      if (mat.userData.sh) mat.userData.sh.uniforms.uT.value = t;
      for (let i = 0; i < 40; i++) {
        if (splash && on > 0) {
          const ph = (t * 2.3 + hash(i) * 7) % 1, R = hash(i * 3.1 + Math.floor(t * 2.3 + hash(i) * 7));
          const a = R * Math.PI * 2, sp = spread * (.4 + hash(i * 7.7) * .8);
          d.position.set(splash.x + Math.cos(a) * sp * ph, splash.y + ph * .12 - ph * ph * .3, splash.z + Math.sin(a) * sp * ph);
          d.scale.setScalar((1 - ph) * (.6 + hash(i) * .8));
        } else { d.position.set(0, -999, 0); d.scale.setScalar(0); }
        d.updateMatrix(); drops.setMatrixAt(i, d.matrix);
      }
      drops.instanceMatrix.needsUpdate = true;
    },
  };
}

// ——— the roof set: furniture fixed to the family roof ———
export function buildRoof(scene) {
  const g = new THREE.Group(); scene.add(g);
  // tiled roof floor (canvas texture)
  const tile = canvasTex(1024, 1024, (c, w, h) => {
    const R = mulberry(77); const n = 25, s = w / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const v = 196 + R() * 30, wv = R() * 12; c.fillStyle = `rgb(${v + 22},${v + 2 - wv},${v - 30 - wv})`; c.fillRect(i * s, j * s, s, s); if (R() < .12) { c.fillStyle = 'rgba(80,60,40,.08)'; c.beginPath(); c.arc(i * s + R() * s, j * s + R() * s, R() * s * .6, 0, Math.PI * 2); c.fill(); } }
    c.strokeStyle = 'rgba(120,95,70,.55)'; c.lineWidth = 3; for (let i = 0; i <= n; i++) { c.beginPath(); c.moveTo(i * s, 0); c.lineTo(i * s, h); c.stroke(); c.beginPath(); c.moveTo(0, i * s); c.lineTo(w, i * s); c.stroke(); }
    // a crack across a few tiles (beads roll into it)
    c.strokeStyle = 'rgba(60,45,30,.7)'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(w * .62, h * .7); for (let k = 1; k < 9; k++) c.lineTo(w * .62 + k * 9 + Math.sin(k * 1.7) * 6, h * .7 + k * 5); c.stroke();
  });
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(9.56, 9.56), new THREE.MeshStandardMaterial({ map: tile, roughness: .86 })); fl.rotation.x = -Math.PI / 2; fl.position.set(0, Hh + .004, 0); fl.receiveShadow = true; g.add(fl);
  // stair-hut door (hinged at its west edge)
  const D = ROOF.door;
  const doorPivot = new THREE.Group(); doorPivot.position.set(D.x, Hh, D.z + .02); g.add(doorPivot);
  const doorT = canvasTex(256, 512, (c, w, h) => { c.fillStyle = '#2f6f9f'; c.fillRect(0, 0, w, h); c.strokeStyle = '#24577f'; c.lineWidth = 10; c.strokeRect(24, 24, w - 48, h * .42); c.strokeRect(24, h * .5, w - 48, h * .44); const R = mulberry(5); for (let i = 0; i < 400; i++) { c.fillStyle = `rgba(255,255,255,${R() * .06})`; c.fillRect(R() * w, R() * h, 3, 1); } c.fillStyle = '#c9a24a'; c.beginPath(); c.arc(w - 40, h * .5, 9, 0, Math.PI * 2); c.fill(); });
  const door = new THREE.Mesh(new THREE.BoxGeometry(D.w, D.h, .05), new THREE.MeshStandardMaterial({ map: doorT, roughness: .7 })); door.position.set(D.w / 2, D.h / 2, 0); doorPivot.add(door);
  // warm light spill inside the stairwell (seen when the door is open)
  const well = new THREE.Mesh(new THREE.PlaneGeometry(D.w, D.h), new THREE.MeshBasicMaterial({ color: '#2a1c12' })); well.position.set(D.x + D.w / 2, Hh + D.h / 2, D.z - .01); g.add(well);
  // tap on the stair hut's east wall + basin
  const T = ROOF.tap;
  const chrome = std('#c8c8c4', .25, { metalness: .85 });
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, .12, 10), chrome); pipe.rotation.z = Math.PI / 2; pipe.position.set(T.x + .06, T.y, T.z); g.add(pipe);
  const spout = new THREE.Mesh(new THREE.CylinderGeometry(.01, .01, .06, 10), chrome); spout.position.set(T.x + .12, T.y - .03, T.z); g.add(spout);
  const tapHandle = new THREE.Group(); tapHandle.position.set(T.x + .1, T.y + .035, T.z); g.add(tapHandle);
  for (const r of [0, Math.PI / 2]) { const b = new THREE.Mesh(new THREE.BoxGeometry(.07, .008, .008), chrome); b.rotation.y = r; tapHandle.add(b); }
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(.005, .005, .03, 6), chrome); stem.position.y = -.015; tapHandle.add(stem);
  const basin = new THREE.Mesh(new THREE.CylinderGeometry(.24, .2, .16, 24, 1, true), std('#2f7fc0', .4)); basin.position.set(ROOF.basin.x, Hh + .08, ROOF.basin.z); g.add(basin);
  const basinB = new THREE.Mesh(new THREE.CircleGeometry(.2, 24), std('#2a6fa8', .5)); basinB.rotation.x = -Math.PI / 2; basinB.position.set(ROOF.basin.x, Hh + .01, ROOF.basin.z); g.add(basinB);
  const basinW = new THREE.Mesh(new THREE.CircleGeometry(.22, 24), new THREE.MeshPhysicalMaterial({ color: '#9cc8e8', roughness: .05, transparent: true, opacity: .6 })); basinW.rotation.x = -Math.PI / 2; basinW.position.set(ROOF.basin.x, Hh + .1, ROOF.basin.z); g.add(basinW);
  // wudu stool
  const stool = new THREE.Mesh(new THREE.CylinderGeometry(.14, .14, .22, 16), std('#3a8a5a', .5)); stool.position.set(ROOF.basin.x + .45, Hh + .11, ROOF.basin.z + .05); g.add(stool);
  // the boy's bed with mosquito net
  const B = ROOF.bed, wood = std('#8a5a34', .75);
  const bx = (B.x0 + B.x1) / 2, bz = (B.z0 + B.z1) / 2, bw = B.x1 - B.x0, bd = B.z1 - B.z0;
  for (const [x, z] of [[B.x0, B.z0], [B.x1, B.z0], [B.x0, B.z1], [B.x1, B.z1]]) { const p = new THREE.Mesh(new THREE.BoxGeometry(.05, 1.75, .05), wood); p.position.set(x, Hh + .875, z); g.add(p); }
  const frame = new THREE.Mesh(new THREE.BoxGeometry(bw, .08, bd), wood); frame.position.set(bx, Hh + .36, bz); g.add(frame);
  const mattT = canvasTex(256, 128, (c, w, h) => { c.fillStyle = '#f2efe6'; c.fillRect(0, 0, w, h); c.fillStyle = '#7fa6c8'; for (let x = 0; x < w; x += 20) c.fillRect(x, 0, 8, h); });
  const matt = new THREE.Mesh(new THREE.BoxGeometry(bw - .06, .1, bd - .06), new THREE.MeshStandardMaterial({ map: mattT, roughness: .9 })); matt.position.set(bx, Hh + .45, bz); g.add(matt);
  const pillow = new THREE.Mesh(new THREE.SphereGeometry(.2, 16, 10), std('#f4f0e8', .9)); pillow.scale.set(.75, .35, 1.6); pillow.position.set(B.x0 + .22, Hh + .54, bz); g.add(pillow);
  const netM = new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: .2, roughness: 1, side: THREE.DoubleSide, depthWrite: false });
  const net = new THREE.Group(); g.add(net);
  for (const [w, h, x, y, z, ry] of [[bw, 1.3, bx, Hh + 1.1, B.z0, 0], [bw, 1.3, bx, Hh + 1.1, B.z1, 0], [bd, 1.3, B.x0, Hh + 1.1, bz, Math.PI / 2], [bd, 1.3, B.x1, Hh + 1.1, bz, Math.PI / 2]]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), netM); p.position.set(x, y, z); p.rotation.y = ry; net.add(p); }
  const netTop = new THREE.Mesh(new THREE.PlaneGeometry(bw, bd), netM); netTop.rotation.x = -Math.PI / 2; netTop.position.set(bx, Hh + 1.75, bz); net.add(netTop);
  // the boy's blanket (a soft lump the code reshapes)
  const blanketT = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#e07a2e'; c.fillRect(0, 0, w, h); c.strokeStyle = '#2f6f5f'; c.lineWidth = 10; for (let i = -w; i < w * 2; i += 40) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i + h, h); c.stroke(); } c.fillStyle = '#f2d06b'; for (let x = 20; x < w; x += 40) for (let y = 20; y < h; y += 40) { c.beginPath(); c.arc(x, y, 5, 0, Math.PI * 2); c.fill(); } });
  const blanket = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ map: blanketT, roughness: .95 }));
  g.add(blanket);
  // the mother's floor mattress + pillow + a crate with the clock, a teapot and glass
  const MM = ROOF.mattress;
  const mm = new THREE.Mesh(new THREE.BoxGeometry(MM.x1 - MM.x0, .12, MM.z1 - MM.z0), new THREE.MeshStandardMaterial({ map: mattT, roughness: .9 })); mm.position.set((MM.x0 + MM.x1) / 2, Hh + .06, (MM.z0 + MM.z1) / 2); g.add(mm);
  const mp = new THREE.Mesh(new THREE.SphereGeometry(.2, 16, 10), std('#efe6d6', .9)); mp.scale.set(1.6, .35, .75); mp.position.set((MM.x0 + MM.x1) / 2, Hh + .15, MM.z0 + .25); g.add(mp);
  const mblanket = new THREE.Mesh(new THREE.BoxGeometry(MM.x1 - MM.x0 + .02, .04, 1.0), std('#6a3d7a', .95)); mblanket.position.set((MM.x0 + MM.x1) / 2, Hh + .14, MM.z1 - .55); g.add(mblanket);
  const crate = new THREE.Mesh(new THREE.BoxGeometry(.4, .3, .3), wood); crate.position.set(ROOF.clock.x, Hh + .15, ROOF.clock.z); g.add(crate);
  const teapot = new THREE.Group(); const tpb = new THREE.Mesh(new THREE.SphereGeometry(.07, 16, 12), chrome); tpb.scale.y = .8; teapot.add(tpb); const tps = new THREE.Mesh(new THREE.CylinderGeometry(.008, .014, .1, 8), chrome); tps.position.set(.07, .03, 0); tps.rotation.z = -.9; teapot.add(tps); const tpl = new THREE.Mesh(new THREE.ConeGeometry(.04, .05, 12), chrome); tpl.position.y = .07; teapot.add(tpl);
  teapot.position.set(-2.55, Hh + .056, -2.0); g.add(teapot);
  const tglass = new THREE.Mesh(new THREE.CylinderGeometry(.025, .02, .08, 16), new THREE.MeshPhysicalMaterial({ color: '#b8662a', roughness: .05, transparent: true, opacity: .75 })); tglass.position.set(-2.4, Hh + .04, -1.85); g.add(tglass);
  // water tank on a stand (NE corner)
  for (const [x, z] of [[3.5, -4.5], [4.5, -4.5], [3.5, -3.5], [4.5, -3.5]]) { const p = new THREE.Mesh(new THREE.BoxGeometry(.06, 1.1, .06), std('#5a5650', .6)); p.position.set(x, Hh + .55, z); g.add(p); }
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(.58, .58, 1.2, 20), std('#2a2a2c', .55)); tank.position.set(4, Hh + 1.7, -4); g.add(tank);
  // pots: basil, geraniums, and the shadow-clock stick
  const potM = std('#b4583a', .85);
  for (const [x, z, fl2] of [[-3.6, 4.4, 1], [-2.7, 4.45, 0], [1.9, 4.45, 1], [-.6, 4.45, 0]]) {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(.17, .12, .26, 14), potM); pot.position.set(x, Hh + .13, z); g.add(pot);
    const leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(.22, 1), std('#4f8f3a', .8)); leaf.scale.set(1, .8, 1); leaf.position.set(x, Hh + .4, z); g.add(leaf);
    if (fl2) for (let k = 0; k < 6; k++) { const f = new THREE.Mesh(new THREE.SphereGeometry(.035, 8, 6), std('#e0303a', .6)); f.position.set(x + Math.cos(k * 1.3) * .15, Hh + .5 + (k % 2) * .05, z + Math.sin(k * 1.3) * .15); g.add(f); }
  }
  const S = ROOF.stick;
  const spot = new THREE.Mesh(new THREE.CylinderGeometry(.13, .1, .2, 14), potM); spot.position.set(S.x, Hh + .1, S.z); g.add(spot);
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(.016, .02, .7, 8), std('#c9a96a', .7)); stick.position.set(S.x, Hh + .2 + .35, S.z); g.add(stick);
  // laundry line along the west parapet
  const lineP = [[-4.55, Hh + 1.75, .5], [-4.55, Hh + 1.75, 4.5]];
  const lineM = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, 4, 4), std('#444', .6)); lineM.rotation.x = Math.PI / 2; lineM.position.set(-4.55, Hh + 1.75, 2.5); g.add(lineM);
  for (const z of [.5, 4.5]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, 1.75, 6), std('#666', .5)); p.position.set(-4.55, Hh + .875, z); g.add(p); }
  const cloths = [];
  for (const [z, c, h] of [[1.0, '#e8c33a', .55], [1.8, '#ffffff', .7], [2.7, '#3a6fb0', .5], [3.5, '#d84a6a', .62]]) { const cl = new THREE.Mesh(new THREE.PlaneGeometry(.6, h, 4, 4), std(c, .95, { side: THREE.DoubleSide })); cl.geometry.translate(0, -h / 2, 0); cl.position.set(-4.55, Hh + 1.74, z); cl.rotation.y = Math.PI / 2; g.add(cl); cloths.push(cl); }
  // sandals by the door
  const sand = (x, z, c, s) => { const m = new THREE.Mesh(new THREE.BoxGeometry(.1 * s, .02, .26 * s), std(c, .8)); m.position.set(x, Hh + .01, z); return m; };
  g.add(sand(-3.55, -2.15, '#6a4a2a', 1), sand(-3.4, -2.12, '#6a4a2a', 1), sand(-3.0, -2.1, '#2a6fc0', .8), sand(-2.88, -2.06, '#2a6fc0', .8));
  // the bulb on a wire across the roof
  const A = new THREE.Vector3(...ROOF.bulbA), Bp = new THREE.Vector3(...ROOF.bulbB);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(.03, .035, 2.6, 8), std('#5a5650', .6)); pole.position.set(Bp.x, Hh + 1.3, Bp.z); g.add(pole);
  const mid = A.clone().lerp(Bp, .5); mid.y -= .25;
  const wire = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(A, mid.clone().setY(mid.y - .2), Bp), 20, .005, 4), std('#222', .6)); g.add(wire);
  const bulbPivot = new THREE.Group(); bulbPivot.position.copy(A.clone().lerp(Bp, .5)).setY(mid.y - .07); g.add(bulbPivot);
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(.004, .004, .3, 4), std('#222', .6)); cord.position.y = -.15; bulbPivot.add(cord);
  const bulbM = new THREE.MeshStandardMaterial({ color: '#fff4d8', emissive: '#ffcf7a', emissiveIntensity: 0, roughness: .2 });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(.045, 16, 12), bulbM); bulb.position.y = -.33; bulbPivot.add(bulb);
  const bulbLight = new THREE.PointLight('#ffc070', 0, 14, 1.6); bulbLight.position.y = -.36; bulbPivot.add(bulbLight);
  shadowAll(g); net.traverse(o => { o.castShadow = false; }); bulb.castShadow = false; fl.castShadow = false; well.castShadow = false;
  // the house's street door (south face) and a warm stairwell glow
  const sdPivot = new THREE.Group(); sdPivot.position.set(-.55, 0, HOME.z1 + .02); g.add(sdPivot);
  const sdoor = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.15, .06), new THREE.MeshStandardMaterial({ map: doorT, roughness: .7 })); sdoor.position.set(.55, 1.075, 0); sdoor.castShadow = true; sdPivot.add(sdoor);
  const sdwell = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 2.15), new THREE.MeshBasicMaterial({ color: '#2a1c12' })); sdwell.position.set(0, 1.075, HOME.z1 + .005); g.add(sdwell);
  return { g, doorPivot, door, tapHandle, blanket, net, bulbPivot, bulbM, bulbLight, cloths, stick, teapot, tglass, well, sdPivot, sdwell, mblanket };
}

// ——— kite, tail and string ———
export function makeKite() {
  const g = new THREE.Group();
  const kt = canvasTex(256, 320, (c, w, h) => { c.fillStyle = '#d8362a'; c.beginPath(); c.moveTo(w / 2, 0); c.lineTo(w, h * .38); c.lineTo(w / 2, h); c.lineTo(0, h * .38); c.closePath(); c.fill(); c.fillStyle = '#f2c230'; c.beginPath(); c.moveTo(w / 2, 0); c.lineTo(w, h * .38); c.lineTo(w / 2, h * .38); c.closePath(); c.fill(); c.beginPath(); c.moveTo(w / 2, h); c.lineTo(0, h * .38); c.lineTo(w / 2, h * .38); c.closePath(); c.fill(); c.strokeStyle = '#6a3a1a'; c.lineWidth = 5; c.beginPath(); c.moveTo(w / 2, 0); c.lineTo(w / 2, h); c.moveTo(0, h * .38); c.lineTo(w, h * .38); c.stroke(); });
  const sail = new THREE.Mesh(new THREE.PlaneGeometry(.62, .78), new THREE.MeshStandardMaterial({ map: kt, transparent: true, alphaTest: .5, side: THREE.DoubleSide, roughness: .7 }));
  g.add(sail);
  const tailM = std('#f2c230', .8, { side: THREE.DoubleSide });
  const bows = []; for (let i = 0; i < 7; i++) { const b = new THREE.Mesh(new THREE.PlaneGeometry(.12, .05), i % 2 ? tailM : std('#d8362a', .8, { side: THREE.DoubleSide })); g.add(b); bows.push(b); }
  const tailLine = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(), new THREE.Vector3(0, -.1, 0)]), 2, .003, 3), std('#eee', .8)); g.add(tailLine);
  const string = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(), new THREE.Vector3(0, .1, 0)]), 2, .004, 3), std('#f4f1ea', .7)); string.frustumCulled = false;
  const sg = new THREE.Group(); sg.add(string);
  shadowAll(g); sail.castShadow = true;
  const api = { g, sail, bows, tailLine, string: sg };
  // pos: world, yaw/pitch/roll, t for tail waving; crumple 0..1 (folds the sail)
  api.set = (pos, rot, t, o = {}) => {
    g.visible = true; g.position.copy(pos); g.rotation.set(rot[0], rot[1], rot[2]);
    const cr = o.crumple || 0; sail.scale.set(1 - cr * .55, 1 - cr * .3, 1); sail.rotation.y = cr * .9; sail.rotation.x = cr * .4;
    const sc = o.scale ?? 1; g.scale.setScalar(sc * ACT);
    const pts = []; for (let i = 0; i <= 10; i++) { const u = i / 10; pts.push(new THREE.Vector3(Math.sin(t * 7 + u * 5) * .12 * u * (1 + cr), -.39 - u * 1.4 * (1 - cr * .6), Math.cos(t * 5.3 + u * 4) * .08 * u)); }
    tailLine.geometry.dispose(); tailLine.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, .004, 3);
    bows.forEach((b, i) => { const p = pts[Math.min(10, 1 + i * 1.4 | 0)]; b.position.copy(p); b.rotation.set(0, Math.sin(t * 9 + i) * .8, Math.sin(t * 11 + i * 2) * .6); });
  };
  // a sagging string between two world points (hand → kite); slack 0..1
  api.setString = (a, b, slack = .15, on = true, t = 0) => {
    sg.visible = on; if (!on) return;
    const pts = []; for (let i = 0; i <= 24; i++) { const u = i / 24; const p = a.clone().lerp(b, u); p.y -= Math.sin(u * Math.PI) * slack * a.distanceTo(b) * .12; p.x += Math.sin(u * 9 + t * 6) * .02 * slack; pts.push(p); }
    string.geometry.dispose(); string.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, .004, 3);
  };
  api.hide = () => { g.visible = false; sg.visible = false; };
  return api;
}

export function makeSpool() {
  const g = new THREE.Group(), wood = std('#a8743a', .6);
  const core = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, .1, 16), std('#f4f1ea', .8)); core.rotation.z = Math.PI / 2; g.add(core);
  for (const s of [-1, 1]) { const f = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, .012, 20), wood); f.rotation.z = Math.PI / 2; f.position.x = s * .055; g.add(f); for (let k = 0; k < 4; k++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(.008, .1, .008), wood); sp.rotation.x = k * Math.PI / 4; sp.position.x = s * .062; g.add(sp); } }
  g.scale.setScalar(ACT); shadowAll(g);
  return { g };
}

export function makeBall() {
  const t = canvasTex(256, 128, (c, w, h) => { c.fillStyle = '#f4f2ec'; c.fillRect(0, 0, w, h); c.fillStyle = '#2a2a30'; for (let i = 0; i < 12; i++) { const x = (i % 6) * w / 6 + (i > 5 ? w / 12 : 0), y = i > 5 ? h * .72 : h * .28; c.beginPath(); for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; c.lineTo(x + Math.cos(a) * 14, y + Math.sin(a) * 14 * 1.6); } c.fill(); } c.fillStyle = 'rgba(140,110,70,.25)'; c.fillRect(0, h * .45, w, h * .1); });
  const m = new THREE.Mesh(new THREE.SphereGeometry(.11, 24, 16), new THREE.MeshStandardMaterial({ map: t, roughness: .5 }));
  m.castShadow = true; return m;
}

export function makePills() {
  const g = new THREE.Group();
  const bottle = new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, .06, 16), new THREE.MeshPhysicalMaterial({ color: '#b8641a', roughness: .15, transparent: true, opacity: .85 })); g.add(bottle);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(.019, .019, .016, 16), std('#f4f4f0', .5)); cap.position.y = .038; g.add(cap);
  const pills = []; for (let i = 0; i < 6; i++) { const p = new THREE.Mesh(new THREE.CapsuleGeometry(.003, .007, 3, 6), std('#ffffff', .4)); p.position.set((i % 3 - 1) * .008, -.015 + Math.floor(i / 3) * .008, 0); p.rotation.z = i; g.add(p); pills.push(p); }
  const loose = new THREE.Mesh(new THREE.CapsuleGeometry(.0035, .008, 3, 6), std('#ffffff', .4)); g.add(loose);
  g.scale.setScalar(ACT); shadowAll(g);
  return { g, bottle, cap, loose };
}

// ——— pigeons ———
export function makePigeons(n = 14) {
  const g = new THREE.Group(), body = std('#8a8f9a', .8), wing = std('#7a808c', .8, { side: THREE.DoubleSide });
  const birds = [];
  for (let i = 0; i < n; i++) {
    const b = new THREE.Group();
    const bd = new THREE.Mesh(new THREE.SphereGeometry(.12, 10, 8), body); bd.scale.set(.75, .7, 1.4); b.add(bd);
    const hd = new THREE.Mesh(new THREE.SphereGeometry(.06, 8, 6), body); hd.position.set(0, .06, .15); b.add(hd);
    const wl = new THREE.Group(), wr = new THREE.Group();
    const wm = new THREE.Mesh(new THREE.PlaneGeometry(.32, .16), wing); wm.rotation.x = -Math.PI / 2; wm.position.x = .16; wl.add(wm);
    const wm2 = wm.clone(); wm2.position.x = -.16; wr.add(wm2);
    b.add(wl, wr); g.add(b); birds.push({ b, wl, wr });
  }
  shadowAll(g);
  return { g, birds };
}

// ——— crowds: instanced capsule people ———
export function makeCrowd(n = 260) {
  const bodyG = new THREE.CapsuleGeometry(.24, .9, 3, 8); bodyG.translate(0, .69, 0);
  const headG = new THREE.SphereGeometry(.15, 10, 8); headG.translate(0, 1.42, 0);
  const bodyM = new THREE.MeshStandardMaterial({ roughness: .8 }), headM = new THREE.MeshStandardMaterial({ roughness: .7 });
  const bodies = new THREE.InstancedMesh(bodyG, bodyM, n), heads = new THREE.InstancedMesh(headG, headM, n);
  bodies.castShadow = heads.castShadow = true; bodies.receiveShadow = true; bodies.frustumCulled = heads.frustumCulled = false;
  const COL = ['#f4f1ea', '#e8e4da', '#2a3f8f', '#c0392b', '#e8a33a', '#3a7d5c', '#6a3a8a', '#d8d0c0', '#4a4a52', '#2f7f9f', '#b8562a', '#f2c14e'];
  const HEADC = ['#2a1c14', '#f4f1ea', '#e3a12c', '#3a2a5a', '#1a1a1a', '#c84a3a', '#ffffff'];
  const R = mulberry(31);
  for (let i = 0; i < n; i++) { bodies.setColorAt(i, new THREE.Color(COL[Math.floor(R() * COL.length)])); heads.setColorAt(i, new THREE.Color(HEADC[Math.floor(R() * HEADC.length)])); }
  const d = new THREE.Object3D();
  const api = { bodies, heads, n };
  // list: [{x, z, yaw, s, bob}]
  api.set = (list, y = 0) => {
    for (let i = 0; i < n; i++) {
      const p = list[i];
      if (p) { d.position.set(p.x, (p.y ?? y) + (p.bob || 0), p.z); d.rotation.set(0, p.yaw || 0, p.lean || 0); d.scale.setScalar((p.s ?? 1) * ACT * .95); }
      else { d.position.set(0, -999, 0); d.scale.setScalar(0); }
      d.updateMatrix(); bodies.setMatrixAt(i, d.matrix); heads.setMatrixAt(i, d.matrix);
    }
    bodies.instanceMatrix.needsUpdate = heads.instanceMatrix.needsUpdate = true;
  };
  api.set([]);
  return api;
}

// kites in the afternoon sky (instanced diamonds)
export function makeSkyKites(n = 9) {
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute([0, .5, 0, .4, 0, 0, 0, -.6, 0, 0, .5, 0, 0, -.6, 0, -.4, 0, 0], 3)); geo.computeVertexNormals();
  const im = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .7 }), n);
  const COL = ['#2a6fc0', '#3a9a5a', '#f2c230', '#8a3ab0', '#e07a2e', '#20a0a0', '#e04a7a', '#ffffff', '#3050a0'];
  for (let i = 0; i < n; i++) im.setColorAt(i, new THREE.Color(COL[i % COL.length]));
  im.castShadow = true; im.frustumCulled = false;
  const d = new THREE.Object3D();
  return { im, set(list) { for (let i = 0; i < n; i++) { const p = list[i]; if (p) { d.position.set(p.x, p.y, p.z); d.rotation.set(p.rx || 0, p.ry || 0, p.rz || 0); d.scale.setScalar(p.s || 1.3); } else { d.position.set(0, -999, 0); d.scale.setScalar(0); } d.updateMatrix(); im.setMatrixAt(i, d.matrix); } im.instanceMatrix.needsUpdate = true; } };
}
