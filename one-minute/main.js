// ONE MINUTE — a Brick Toy film. The page contract: window.DUR, window.render(t), window.EV, window.READY.
// Extra: window.KEY(t) names what a frame shows, so the renderer can reuse identical frames (stop-motion holds on twos);
// window.SHOTS / window.SPAN describe the cut, so one shot or one scene can be rendered alone:
//   index.html?shot=27   ·   ?scene=maghrib   ·   ?from=68&to=110   (times are film seconds)
import * as THREE from 'three';
import { makePost } from './post.js';
import { buildSet, LOOKS, skyTexture, FLOOR, L } from './set.js';
import { makeProps } from './props.js';
import { makePerson } from './actors.js';
import { clamp, lerp, hash } from '/core/lib.js';

const Q = new URLSearchParams(location.search);
const W = 1920, H = 1080, SS = +(Q.get('ss') || 1);
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(SS); renderer.setSize(W, H);
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.getElementById('stage').appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(32, W / H, .3, 3000);
const post = makePost(renderer, scene, camera, W, H, { ssaa: SS, ao: Q.get('ao') !== '0', aoRadius: 2.6, aoThickness: 2.2, aoAmt: .85 });
post.bloom.strength = .16; post.bloom.threshold = 1.15;
const grade = post.vig.uniforms;
grade.amt.value = .38; grade.warm.value = -.3; grade.contrast.value = .26; grade.sat.value = 1.1;

const set = await buildSet(scene);
const props = makeProps(scene);
const boy = makePerson('boy'), mom = makePerson('mother'), f1 = makePerson('friend1'), f2 = makePerson('friend2');
for (const p of [boy, mom, f1, f2]) scene.add(p.root);

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const skyCache = {};
const ctx = { THREE, scene, camera, post, set, props, boy, mom, f1, f2, V, FLOOR, L, grade };

// ── look: time of day ──
ctx.look = (name, o = {}) => {
  const lk = { ...LOOKS[name], ...o }; const s = set;
  s.key.color.set(lk.key); s.key.intensity = lk.k;
  ctx._keyDir = V(...lk.dir).normalize();
  scene.environmentIntensity = lk.env; scene.backgroundIntensity = lk.bg;
  s.fill.intensity = lk.fill; s.softKey.intensity = 4 * lk.soft; s.softRim.intensity = 5 * lk.soft;
  s.lamp.intensity = lk.lamp; s.hall.intensity = lk.hall;
  const sk = lk.sky.join() + lk.stars; if (!skyCache[sk]) skyCache[sk] = skyTexture(...lk.sky, lk.stars); s.skyMat.map = skyCache[sk]; s.skyMat.needsUpdate = true;
  s.winGlow.color.set(lk.glow[0]); s.winGlow.intensity = lk.glow[1]; s.winGlowB.color.set(lk.glow[0]); s.winGlowB.intensity = lk.glow[1] * .8;
  grade.warm.value = o.warm ?? -.3; grade.fade.value = o.fade ?? 1; grade.sat.value = o.sat ?? 1.1; grade.contrast.value = o.contrast ?? .26;
  ctx.lookName = name;
};
// ── camera: pos/at/focus are arrays or Vector3; u (0…1) blends to pos2/at2; shake adds handheld jitter ──
const v3 = a => a.isVector3 ? a.clone() : V(...a);
ctx.cam = (c, u = 0, frame = 0) => {
  const pos = v3(c.pos), at = v3(c.at);
  if (c.pos2) pos.lerp(v3(c.pos2), u); if (c.at2) at.lerp(v3(c.at2), u);
  if (c.shake) { const s = c.shake; pos.add(V(hash(frame) - .5, hash(frame + 99) - .5, hash(frame + 7) - .5).multiplyScalar(s)); at.add(V(hash(frame + 3) - .5, hash(frame + 51) - .5, 0).multiplyScalar(s * .5)); }
  camera.position.copy(pos); camera.fov = c.fov2 ? lerp(c.fov ?? 32, c.fov2, u) : (c.fov ?? 32); camera.updateProjectionMatrix(); camera.lookAt(at);
  if (c.roll) camera.rotateZ(c.roll);
  const f = c.focus ? (typeof c.focus === 'number' ? c.focus : camera.position.distanceTo(c.focus2 ? v3(c.focus).lerp(v3(c.focus2), c.rack ?? u) : v3(c.focus))) : camera.position.distanceTo(at);
  post.dof.focus = f; post.dof.aper = c.aper ?? 600; post.dof.maxCoc = c.maxCoc ?? 16;
  // fit the key light's shadow to the shot (tighter = crisper)
  const k = set.key, tgt = c.shadowAt ? v3(c.shadowAt) : (c.focus && typeof c.focus !== 'number' ? v3(c.focus) : at), span = c.span ?? 22;
  k.target.position.copy(tgt); k.position.copy(tgt).addScaledVector(ctx._keyDir ?? V(-.3, .8, -.5), 150); k.target.updateMatrixWorld();
  Object.assign(k.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: 20, far: 320 }); k.shadow.camera.updateProjectionMatrix();
};

// ── reset everything that moves to its rest state ──
ctx.reset = () => {
  for (const p of [boy, mom, f1, f2]) { p.root.visible = false; }
  const pr = props;
  for (const o of pr.all) o.visible = false;
  pr.setBeads([], null, null, false);
  pr.alarm.position.copy(pr.alarmHome); pr.alarm.rotation.set(0, -.5, 0); pr.ringAlarm(false, 0);
  pr.setClock(0, 10, 5);
  pr.setTV(0, false);
  pr.door.rotation.y = 0; pr.blanket.visible = true; pr.blanket.position.set(L.bed.x - .6, FLOOR + 2.0, -.7); pr.duvShort.visible = true; pr.duvLong.visible = false;
  set.sun.visible = true; set.moon.visible = false; set.sun.position.set(-30, -30, -90); set.sun.scale.setScalar(1);
  if (boy.kufi) boy.kufi.position.y = 2.1; set.rays.forEach(r => r.visible = true);
  set.tvL.intensity = 0; set.amb1.intensity = 0; set.amb2.intensity = 0;
  pr.lightbar.visible = false;
  ctx.black = false;
};
const BRICK2 = 1.2;

// ── the cut ──
const { SHOTS, SCENES, events } = await import('./shots.js');
const shotsReady = SHOTS(ctx);
const FULL = shotsReady.dur;
let span = [0, FULL];
if (Q.get('shot')) { const s = shotsReady.list.find(s => String(s.n) === Q.get('shot')); if (s) span = [s.t0, s.t1]; }
else if (Q.get('scene')) { const sc = shotsReady.list.filter(s => s.scene === Q.get('scene')); if (sc.length) span = [sc[0].t0, sc[sc.length - 1].t1]; }
else if (Q.get('from') || Q.get('to')) span = [+(Q.get('from') ?? 0), +(Q.get('to') ?? FULL)];
const shotAt = t => { const l = shotsReady.list; let lo = 0, hi = l.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (l[m].t0 <= t + 1e-6) lo = m; else hi = m - 1; } return l[lo]; };

function renderAt(T) {
  const sh = shotAt(T), lt = T - sh.t0, frame = Math.round(T * 24);
  ctx.reset();
  ctx.frame = frame; ctx.T = T;
  sh.run(lt, clamp(lt / (sh.t1 - sh.t0)), Math.floor(lt * 12 + 1e-6) / 12, frame);
  if (ctx.black) { renderer.setRenderTarget(null); renderer.setClearColor(0x000000, 1); renderer.clear(); return; }
  post.composer.render();
}
window.KEY = t => {
  const T = span[0] + t, sh = shotAt(T), lt = T - sh.t0;
  if (sh.black) return 'black';
  return sh.n + ':' + (sh.moving ? Math.round(T * 24) : Math.floor(lt * 12 + 1e-6));
};
window.render = t => renderAt(span[0] + t);
window.DUR = span[1] - span[0];
window.SPAN = span; window.FULL = FULL;
window.SHOTS = shotsReady.list.map(s => ({ n: s.n, t0: s.t0, t1: s.t1, scene: s.scene, name: s.name }));
window.SCENES = SCENES;
window.EV = events(shotsReady).filter(e => e.t >= span[0] - 1e-6 && e.t < span[1]).map(e => ({ ...e, t: +(e.t - span[0]).toFixed(4) }));
window.DBG = { ctx, renderAt, shotAt };

// test modes (development only): ?test=poses
if (Q.get('test')) { const m = await import('./test.js'); window.render = t => m.test(ctx, Q.get('test'), t, renderer, post); window.DUR = 10; }
window.render(+(Q.get('t') ?? 0));
window.READY = true;
