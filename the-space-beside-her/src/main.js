// The Space Beside Her — main page: world, camera, lens, render(t).
// URL options: ?shot=<id> or ?scene=<section> or ?from=<s>&to=<s> renders only that range (render-per-shot/scene);
// ?lab=<name> renders a look-development board instead of the film; nodof, noao debug flags.
import * as THREE from 'three';
import { makePost } from './post.js';
import { makeSky, U } from './sky.js';
import { buildTown, HOME, MOSQUE } from './town.js';
import { makePerson, pose, ACT, jointWorld, toLocal } from './people.js';
import { buildRoof, makeMat, makeTasbih, makeClock, makeWater, makeKite, makeSpool, makeBall, makePills, makePigeons, makeCrowd, makeSkyKites, ROOF } from './props.js';
import { SHOTS, DUR, SECTIONS, rangeFor, EV } from './shots.js';
import { LAB } from './lab.js';
import { clamp, lerp } from '/core/lib.js';

const QS = new URLSearchParams(location.search);
const W = innerWidth, H = innerHeight;
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, W / H, .05, 20000);
const post = makePost(renderer, scene, camera, W, H, { ssaa: +(QS.get('ssaa') || 1.5), msaa: 0, ao: !QS.has('noao'), aoRadius: 1.2, aoThickness: 1.5, aoScale: 1.2, aoAmt: 0, taps: +(QS.get('taps') || 80) });
post.bloom.strength = .3; post.bloom.threshold = .95; post.bloom.radius = .45;

const town = buildTown(scene);
const sky = makeSky(scene, renderer);
const roof = buildRoof(scene);
const mom = makePerson('mother'), boy = makePerson('boy');
const KC = [['#2a7fc0', '#24325a'], ['#f2c230', '#3a3a3a'], ['#3a9a5a', '#24325a'], ['#ffffff', '#5a4a3a'], ['#7a4ab0', '#24325a']];
const kids = KC.map(([sh, pa], i) => makePerson('kid', { shirt: sh, pants: pa, skin: ['#9c7a64', '#b08c76', '#8e6c58', '#b89a84', '#a07c68'][i] }));
for (const p of [mom, boy, ...kids]) scene.add(p.root);
const matM = makeMat('red'), matB = makeMat('green');
scene.add(matM.g, matB.g);
const tasbih = makeTasbih(33), tasbih2 = makeTasbih(33);
scene.add(tasbih.g, tasbih2.g);
const clock = makeClock(); scene.add(clock.g);
const water = makeWater(); scene.add(water.g);
const kite = makeKite(); scene.add(kite.g, kite.string);
const spool = makeSpool(); scene.add(spool.g);
const ball = makeBall(); scene.add(ball);
const pills = makePills(); scene.add(pills.g);
const pigeons = makePigeons(14); scene.add(pigeons.g);
const crowd = makeCrowd(260); scene.add(crowd.bodies, crowd.heads);
const skyKites = makeSkyKites(9); scene.add(skyKites.im);
const flick = new THREE.PointLight('#ffb060', 0, 8, 1.8); scene.add(flick);
const lamps = [[-12.6, 4.2, 26], [8, 4.2, 15.5], [30, 4.2, 15.5], [-12.6, 4.2, -8]].map(([x, y, z]) => {
  const l = new THREE.PointLight('#ffb35a', 0, 26, 1.6); l.position.set(x, y, z); scene.add(l);
  const m = new THREE.Mesh(new THREE.SphereGeometry(.18, 10, 8), new THREE.MeshStandardMaterial({ color: '#fff0c8', emissive: '#ffb35a', emissiveIntensity: 0 })); m.position.set(x, y + .1, z); scene.add(m);
  const p = new THREE.Mesh(new THREE.CylinderGeometry(.06, .08, y, 6), new THREE.MeshStandardMaterial({ color: '#3a3a3a' })); p.position.set(x, y / 2, z); p.castShadow = true; scene.add(p);
  return { l, m };
});

// extras: dust puffs, the kite's shadow on the roof, frayed fibres and the knot on the tasbih string, a ladder, a wet patch
const dustM = new THREE.MeshStandardMaterial({ color: '#d8b88a', roughness: 1, transparent: true, opacity: .55, depthWrite: false });
const dust = new THREE.InstancedMesh(new THREE.SphereGeometry(.08, 8, 6), dustM, 40); dust.frustumCulled = false; scene.add(dust);
const kiteShadow = new THREE.Mesh(new THREE.PlaneGeometry(.75, .95), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: .32, depthWrite: false }));
kiteShadow.geometry.rotateX(-Math.PI / 2); { const p = kiteShadow.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setX(i, x === 0 ? 0 : x); } }
kiteShadow.scale.set(1, 1, 1); scene.add(kiteShadow);
const kshape = new THREE.Shape(); kshape.moveTo(0, .45); kshape.lineTo(.33, .1); kshape.lineTo(0, -.5); kshape.lineTo(-.33, .1); kshape.closePath();
kiteShadow.geometry = new THREE.ShapeGeometry(kshape); kiteShadow.geometry.rotateX(-Math.PI / 2);
const fray = new THREE.Group(); scene.add(fray);
for (let i = 0; i < 9; i++) { const f = new THREE.Mesh(new THREE.CylinderGeometry(.00025, .00025, .012 + (i % 3) * .004, 3), new THREE.MeshStandardMaterial({ color: '#efe6cc', roughness: .9 })); f.rotation.set(i * .7, i * 1.3, i * .9); f.position.set(Math.sin(i) * .002, Math.cos(i * 2) * .002, 0); fray.add(f); }
const knot = new THREE.Mesh(new THREE.SphereGeometry(.0028, 10, 8), new THREE.MeshStandardMaterial({ color: '#e6dcc0', roughness: .85 })); scene.add(knot);
const ladder = new THREE.Group(); { const wm = new THREE.MeshStandardMaterial({ color: '#8a6a44', roughness: .8 }); for (const s2 of [-.22, .22]) { const r = new THREE.Mesh(new THREE.BoxGeometry(.06, 6.9, .05), wm); r.position.set(s2, 3.45, 0); ladder.add(r); } for (let k = 0; k < 20; k++) { const r = new THREE.Mesh(new THREE.BoxGeometry(.44, .04, .04), wm); r.position.set(0, .3 + k * .33, 0); ladder.add(r); } ladder.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } }); }
ladder.position.set(43.35, 0, 12.6); ladder.rotation.set(0, Math.PI / 2, -.17); scene.add(ladder);
const wet = new THREE.Mesh(new THREE.CircleGeometry(1, 24), new THREE.MeshStandardMaterial({ color: '#000', transparent: true, opacity: .18, roughness: .1, depthWrite: false })); wet.rotation.x = -Math.PI / 2; scene.add(wet);
const stringEnds = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(), new THREE.Vector3(0, .1, 0)]), 2, .004, 3), new THREE.MeshStandardMaterial({ color: '#f4f1ea', roughness: .7 })); m.frustumCulled = false; scene.add(m); return m; });
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const world = { THREE, scene, camera, town, roof, mom, boy, kids, matM, matB, tasbih, tasbih2, clock, water, kite, spool, ball, pills, pigeons, crowd, skyKites, flick, lamps, dust, kiteShadow, fray, knot, ladder, wet, stringEnds, ROOF, HOME, MOSQUE, ACT, V, pose, jointWorld, toLocal, sky, U };

// everything back to its default state before each frame (any frame renders alone, in any order)
function reset() {
  mom.skirt.visible = true; mom.torso.children[0].visible = true; mom.drape.visible = true; mom.head.visible = true;
  for (const p of [mom, boy, ...kids]) { p.root.visible = false; if (p.kufi) p.kufi.visible = false; p.setFace({}); p.root.scale.setScalar(ACT); }
  matB.g.rotation.set(0, 0, 0);
  matM.g.visible = matB.g.visible = false;
  matM.g.position.set(ROOF.matM.x, HOME.h + .002, ROOF.matM.z); matM.g.rotation.set(0, ROOF.qiblaYaw, 0); matM.set(1);
  matB.g.position.set(ROOF.matB.x, HOME.h + .003, ROOF.matB.z); matB.g.rotation.set(0, ROOF.qiblaYaw, 0); matB.set(1);
  tasbih.hide(); tasbih2.hide();
  clock.g.visible = true; clock.g.position.set(ROOF.clock.x - .05, HOME.h + .3, ROOF.clock.z + .02); clock.g.rotation.set(0, .5, 0); clock.set(5.1, 0);
  water.set(V(0, 0, 0), 0, 0, null, 0);
  kite.hide(); spool.g.visible = false; ball.visible = false; pills.g.visible = false; pills.loose.visible = false;
  pigeons.g.visible = false; crowd.set([]); skyKites.set([]);
  flick.intensity = 0;
  dust.count = 0; kiteShadow.visible = false; fray.visible = false; knot.visible = false; wet.visible = false; for (const e of stringEnds) e.visible = false;
  roof.sdPivot.rotation.y = 0; roof.well.material.color.set('#2a1c12'); roof.sdwell.material.color.set('#2a1c12'); roof.mblanket.visible = true;
  for (const k of kids) k.root.visible = false;
  roof.doorPivot.rotation.y = 0; roof.tapHandle.rotation.y = 0; roof.bulbPivot.rotation.set(0, 0, 0);
  roof.blanket.visible = false; roof.net.visible = true;
  town.horns.visible = true;
  scene.fog.density = .0011;
}

// ——— render range: whole film, one shot, one section, or from/to ———
const RANGE = rangeFor(QS);
window.DUR = RANGE.t1 - RANGE.t0;
window.EV = EV.filter(e => e.t >= RANGE.t0 && e.t < RANGE.t1).map(e => ({ ...e, t: +(e.t - RANGE.t0).toFixed(4) }));
window.RANGE = RANGE;

const shotAt = t => { for (let i = SHOTS.length - 1; i >= 0; i--) if (t >= SHOTS[i].t0) return SHOTS[i]; return SHOTS[0]; };

function frame(c) {
  // camera (?cam=x,y,z,lx,ly,lz,fov overrides it, for debugging)
  if (QS.has('cam')) { const a = QS.get('cam').split(',').map(Number); c.cam = { pos: new THREE.Vector3(a[0], a[1], a[2]), look: new THREE.Vector3(a[3], a[4], a[5]), fov: a[6] || 30 }; c.band = { ...(c.band || {}), follow: null, y: .5, w: .5, mix: 0, aperK: .1 }; }
  const cam = c.cam;
  camera.position.copy(cam.pos); camera.up.set(0, 1, 0); if (cam.up) camera.up.copy(cam.up);
  camera.lookAt(cam.look); if (cam.roll) camera.rotateZ(cam.roll);
  camera.fov = cam.fov ?? 30; const dist = cam.pos.distanceTo(cam.look);
  camera.near = cam.near ?? clamp(dist * .02, .01, 5); camera.far = 20000; camera.updateProjectionMatrix();
  camera.updateMatrixWorld(true);
  // light + sky
  const focusPt = c.lightFocus || cam.look;
  const s = sky.apply(c.clock, focusPt, { az: c.az, span: c.span ?? clamp(dist * .9, 3, 260), sunMul: c.sunMul, fog: c.fog, hemMul: c.hemMul, moonMul: c.moonMul });
  const night = s.night;
  roof.bulbM.emissiveIntensity = c.bulb ?? (night > .5 ? 2.2 : 0); roof.bulbLight.intensity = (c.bulb ?? (night > .5 ? 2.2 : 0)) * 1.6;
  town.lampM.emissiveIntensity = night > .45 ? 2.4 : 0;
  for (const L of lamps) { const on = c.lampsOn ?? (night > .55 ? 1 : 0); L.l.intensity = on * 8; L.m.material.emissiveIntensity = on * 3; }
  // lens: tilt-shift band + physical depth of field
  const b = { y: .5, w: .06, amp: 28, mix: .6, aperK: 45, tilt: 0, pow: 1.25, ...(c.band || {}) };
  let focus = dist;
  if (b.follow) { const p = b.follow.clone().project(camera); b.y = clamp((p.y + 1) / 2 + (b.dy || 0), .12, .88); focus = camera.position.distanceTo(b.follow); }
  if (b.focus) focus = b.focus;
  const d = post.dof;
  d.aoAmt = QS.has('noao') ? 0 : (c.ao ?? 0);
  d.focus = focus; d.aper = b.aper ?? b.aperK * focus; d.maxCoc = QS.has('nodof') ? 0 : (b.maxCoc ?? 30);
  Object.assign(d.band, { y: b.y, w: b.w, amp: b.amp, mix: b.mix, tilt: b.tilt, pow: b.pow });
  // grade
  const g = post.grade.material.uniforms, G = { sat: 1.45, contrast: .38, warm: .25, amt: .32, fade: 1, lift: 0, expo: 1, ...(c.grade || {}) };
  g.sat.value = G.sat * lerp(1, .72, night); g.contrast.value = G.contrast; g.warm.value = G.warm; g.amt.value = G.amt; g.fade.value = G.fade; g.lift.value = G.lift; g.expo.value = G.expo * s.expo;
  if (G.tint) g.tint.value.set(...G.tint); else g.tint.value.set(1, 1, 1);
  post.composer.render();
}

window.render = t => {
  const T = RANGE.t0 + t;
  reset();
  let c;
  if (QS.has('lab')) c = LAB[QS.get('lab')](world, t);
  else { const sh = shotAt(T); c = sh.run(world, T - sh.t0, sh, T); }
  frame(c);
};
window.TEXTS = () => [];
window.SHOTLIST = SHOTS.map(s => ({ id: s.id, t0: s.t0, t1: s.t1, sec: s.sec }));
window.SECTIONS = SECTIONS;
window.READY = true;
