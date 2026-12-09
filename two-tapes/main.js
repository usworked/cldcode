// Two Tapes — a film in the Liminal Found Footage style.
// three.js scene at 720×540 (4:3) → GTAO + physical depth of field (autofocus) + bloom → VHS camcorder pass → 1920×1080 pillarboxed.
import * as THREE from 'three';
import { makePost } from '/core/three/post.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { clamp, seg, ss, lerp, hash, vnoise } from '/core/lib.js';
import { DUR, T, LINES, CHIMES, POS, YAW, PITCH, CAMH, FOV, FOCUS, APER, FEAR, GAIT, HOLD, tapeOf, tau, clock, date, battery } from './story.js';
import { buildWorld, buildProps, updateLights, U, NOTICE, DOOR108 } from './world.js';
import { VHS } from './vhs.js';
import { drawOSD } from './osd.js';
import { buildCaps, drawCaps } from './subs.js';

const Q = new URLSearchParams(location.search);
const NOSUB = Q.has('nosub');
for (const f of ["700 30px 'IBM Plex Sans Condensed'", "600 30px 'IBM Plex Sans Condensed'", "400 30px 'IBM Plex Sans'", "600 30px 'IBM Plex Sans'", "700 30px 'IBM Plex Sans'", "600 30px 'IBM Plex Mono'", "700 30px 'Caveat'", "600 30px 'Caveat'"]) await document.fonts.load(f);

const W = 1920, H = 1080, SW = 720, SH = 540;
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 0.85;
document.getElementById('stage').appendChild(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color(0, 0, 0);
const camera = new THREE.PerspectiveCamera(40, 4 / 3, .03, 120); camera.rotation.order = 'YXZ';
const post = makePost(renderer, scene, camera, SW, SH, { ssaa: 1, ao: true, aoRadius: .5, aoThickness: 1.2, aoScale: 1.6, aoAmt: .7 });
post.bloom.strength = .5; post.bloom.radius = .55; post.bloom.threshold = 1.1;
post.vig.uniforms.amt.value = 0; post.vig.uniforms.contrast.value = 0; post.vig.uniforms.sat.value = 1;
post.dof.maxCoc = 14;
const osdCv = document.createElement('canvas'); osdCv.width = SW; osdCv.height = SH;
const osdTex = new THREE.CanvasTexture(osdCv); osdTex.minFilter = osdTex.magFilter = THREE.LinearFilter; osdTex.generateMipmaps = false;
const vhs = new ShaderPass(VHS);
vhs.uniforms.tOSD.value = osdTex; vhs.uniforms.res.value = [W, H]; vhs.uniforms.src.value = [SW, SH];
post.composer.addPass(vhs);

const world = buildWorld(scene);
const props = buildProps(scene);

const ov = document.getElementById('ov'), ox = ov.getContext('2d');
const fetchJ = async (p, d) => { try { const r = await fetch(p); return r.ok ? await r.json() : d; } catch { return d; } };
const DURS = await fetchJ('voices/dur.json', {}), WORDS = await fetchJ('voices/words.json', null);
const CAPS = buildCaps(DURS, WORDS);

// —— Gait: phase from distance walked (one step per 0.7 m); the jump between tapes is not walking ——
const DT = 1 / 240, NS = Math.ceil(DUR / DT) + 2, DIST = new Float32Array(NS);
for (let k = 1; k < NS; k++) {
  const a = POS((k - 1) * DT), b = POS(k * DT), d = Math.hypot(b[0] - a[0], b[1] - a[1]);
  DIST[k] = DIST[k - 1] + (d / DT > 4 ? 0 : d);
}
const distAt = t => { const f = clamp(t / DT, 0, NS - 1.001), i = Math.floor(f); return lerp(DIST[i], DIST[i + 1], f - i); };
const speedAt = t => (distAt(t + .15) - distAt(t - .15)) / .3;
const STRIDE = .7;

// —— Handheld camera ——
const nz = (t, f, s) => vnoise(t * f + s * 17.3) - .5;
function camPose(t) {
  const [x, z] = POS(t), u = tau(t);
  let yaw = YAW(t), pitch = PITCH(t), roll = 0;
  const sp = speedAt(t), amp = clamp(sp / 1.25) * GAIT(t), ph = distAt(t) / STRIDE * Math.PI, fear = FEAR(t), hold = HOLD(t);
  let y = 1.56 + CAMH(t);
  const down = t > T.setDown[0];                       // being set down / resting on the floor
  const k = down ? 1 - seg(t, T.setDown[0], T.setDown[0] + .5) : 1;
  y += .03 * amp * (Math.abs(Math.sin(ph)) - .6) * k;
  const sway = .018 * amp * Math.sin(ph) * k;
  const br = Math.sin(u * Math.PI * 2 * (t < T.tape2 ? .3 : .24));
  const h = hold * k;
  pitch += (nz(u, 1.1, 1) * .016 + nz(u, 3.7, 2) * .005 * (1 + 2 * fear) + nz(u, 9.5, 3) * .0022 * fear + br * .006) * h;
  yaw += (nz(u, .9, 4) * .018 + nz(u, 3.3, 5) * .005 * (1 + 2 * fear) + .011 * amp * Math.sin(ph)) * h;
  roll = (nz(u, .6, 6) * .035 + .014 * amp * Math.sin(ph) + nz(u, 7, 7) * .003 * fear) * h + .012;
  y += br * .006 * h;
  // marker strokes: the one-handed camera shudders with the writing hand
  for (const m of T.marker) if (t > m && t < m + .45) { const e = Math.sin(seg(t, m, m + .45) * Math.PI); pitch += Math.sin(t * 70) * .006 * e; yaw += Math.sin(t * 53 + 1) * .008 * e; }
  // set down: a slight roll on the floor, and one small bounce at contact
  if (down) {
    const c = T.setDown[0] + .85;
    roll = lerp(roll, .045, seg(t, T.setDown[0], c));
    if (t > c) { const b = Math.exp(-(t - c) * 9) * Math.sin((t - c) * 45); y += .006 * b; pitch += .01 * b; }
  }
  const rx = Math.cos(yaw), rz = -Math.sin(yaw);
  return { x: x + rx * sway, y, z: z + rz * sway, yaw, pitch, roll, amp, ph };
}
function applyCam(t) {
  const cp = camPose(t);
  camera.position.set(cp.x, cp.y, cp.z); camera.rotation.set(cp.pitch, cp.yaw, cp.roll);
  const hf = FOV(t) * Math.PI / 180; camera.fov = 2 * Math.atan(Math.tan(hf / 2) / (4 / 3)) * 180 / Math.PI; camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  return cp;
}

// —— Light state ——
function lightExtra(L, t) { return 1; }
const lampOn = t => t < T.lampOff ? 1 : t < T.lampOff + .05 ? .4 : 0;

// —— Picture ——
function render(t) {
  const tv = Math.min(t, T.recOff + .02);               // picture freezes when REC stops
  const tape = tapeOf(tv);
  applyCam(tv);
  props.qNote.visible = tape === 2 || tv >= T.noteOn;
  props.aNote.visible = tape === 2;
  props.notes2.visible = tape === 2;
  updateLights(tv, tape, 1, lightExtra);
  const lamp = lampOn(tv) * (tape === 2 ? 1.08 : 1) * (0.97 + .03 * Math.sin(tv * 120));
  U.uLampI.value = .3 * lamp;
  props.lampMat.uniforms.emit.value = .15 + 9 * lamp;
  props.lampMat.uniforms.color.value.setRGB(lamp > .1 ? 1 : .45, lamp > .1 ? 1 : .4, lamp > .1 ? 1 : .4);
  U.uFogG.value = 1;
  scene.background.copy(U.uFogCol.value).multiplyScalar(.15);
  post.dof.focus = FOCUS(tv); post.dof.aper = APER(tv);
  // VHS
  const u = vhs.uniforms, f = Math.floor(t * 30);
  u.frame.value = f;
  const awb = ss(seg(t, T.rollIn, T.rollIn + 1.6));
  const awb2 = ss(seg(t, T.tape2, T.tape2 + 1.2));
  const drift = 1 + .04 * Math.sin(t * .29);
  if (tape === 1) u.tint.value = [lerp(.8, .98, awb), lerp(.95, 1.02, awb), lerp(1.4, .93, awb) * drift];
  else u.tint.value = [lerp(1.06, .95, awb2), 1.02, lerp(.8, .98, awb2) * drift];   // a year later: the white balance lands cooler
  const lampDark = tv > T.lampOff ? seg(tv, T.lampOff, T.lampOff + .1) * (1 - seg(tv, T.lampOff + .2, T.lampOff + .65)) : 0;
  u.expo.value = (1 + .25 * lampDark) * (0.97 + .03 * Math.sin(t * .47));
  const zoomed = seg(FOV(tv), 52, 22);
  u.gain.value = .034 + .02 * zoomed + .012 * FEAR(tv) + .04 * lampDark;
  let trk = 0, roll = 0;
  if (t < T.rollIn + .6) { const k = 1 - seg(t, T.rollIn, T.rollIn + .6); trk = k; roll = k * k * .4; }
  if (t > T.tear[0] && t < T.tear[1]) {
    trk = Math.max(trk, Math.min(seg(t, T.tear[0], T.tear[0] + .08), 1 - seg(t, T.tear[1] - .3, T.tear[1])));
    roll = (hash(Math.floor(t * 30) * .7) - .5) * .14 * (1 - seg(t, T.tear[1] - .25, T.tear[1]));
  }
  if (t > T.recOff) trk = Math.max(trk, seg(t, T.recOff, T.recOff + .15));
  u.track.value = trk; u.roll.value = roll;
  // tear: blank snow in the middle (no picture), then tape 2 rolls in
  u.off.value = t < T.rollIn ? 1 : t > T.recOff + .22 ? 1 : 0;
  const midTear = t > T.tear[0] + .35 && t < T.tear[1] - .3;
  u.dropout.value = midTear ? 0 : 1;
  // OSD
  const rec = t >= T.rollIn && t < T.recOff && !midTear;
  const tTitle = t >= T.title[0] && t < T.title[1];
  drawOSD(osdCv, {
    hide: t < T.rollIn || t > T.recOff + .22 || midTear, t, rec,
    clock: clock(tv), date: date(tv), bat: battery(tv), batBlink: t > T.batBlink,
    title: tTitle ? ['TAPE 1', 'ROOM 108'] : null, titleN: Math.floor((t - T.title[0]) * 14),
  });
  if (midTear) { const x = osdCv.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, SW, SH); }
  osdTex.needsUpdate = true;
  U.uTime.value = t;
  post.composer.render();
  ox.clearRect(0, 0, W, H);
  if (!NOSUB) drawCaps(ox, CAPS, t);
}

// —— Texts on screen, for the reading-time check ——
const v3 = new THREE.Vector3();
function boxOf(pts) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const p of pts) {
    v3.copy(p).project(camera);
    if (v3.z > 1) return null;
    const sx = 240 + (v3.x + 1) / 2 * 1440, sy = (1 - v3.y) / 2 * 1080;
    x0 = Math.min(x0, sx); y0 = Math.min(y0, sy); x1 = Math.max(x1, sx); y1 = Math.max(y1, sy);
  }
  if (x0 < 240 || x1 > 1680 || y0 < 0 || y1 > 1080) return null;   // not fully in frame
  if (x1 - x0 < 260) return null;                                    // too small to read
  return { x0, y0, x1, y1 };
}
function meshBox(m) {
  m.updateMatrixWorld();
  const g = m.geometry; g.computeBoundingBox(); const b = g.boundingBox;
  return boxOf([[b.min.x, b.min.y], [b.max.x, b.min.y], [b.min.x, b.max.y], [b.max.x, b.max.y]].map(([a, c]) => new THREE.Vector3(a, c, 0).applyMatrix4(m.matrixWorld)));
}
const noticeMesh = props.notice.children[0];
function TEXTS(t) {
  const out = [], tape = tapeOf(t);
  if (t > T.recOff) return out;
  applyCam(t);
  if (t >= T.title[0] + .6 && t < T.title[1]) out.push({ id: 'title', text: 'TAPE 1 ROOM 108', x0: 700, y0: 300, x1: 1220, y1: 470 });
  const nb = meshBox(noticeMesh);
  if (nb) out.push({ id: 'notice' + tape, text: tape === 1 ? 'EVENING COURSE 1. Do not run. You are not late. 2. Questions in writing only. 3. No answers are given here.' : 'rules (read on tape 1)', pass: tape === 2, ...nb });
  if (tape === 2) {
    const ids = ['you stopped running in March', 'you wrote a lot', 'true. you make them.'];
    props.notes2.children.forEach((m, i) => { const b = meshBox(m); if (b) out.push({ id: 'n' + i, text: ids[i], ...b, x1: Math.max(b.x1, b.x0 + 260) }); });
  }
  if (props.qNote.visible || tape === 2 || t >= T.noteOn) {
    const b = meshBox(props.qNote);
    if (b) out.push({ id: 'q', text: 'What am I supposed to do with my life?', ...b });
  }
  if (tape === 2) { const b = meshBox(props.aNote); if (b) out.push({ id: 'a', text: "You've been answering it all year. (you won't remember writing this)", ...b }); }
  return out;
}

// —— Events → events.json (sound, captions) ——
const EV = [];
LINES.forEach(l => EV.push({ t: l.t, type: 'line', id: l.id, who: l.who }));
CHIMES.forEach(c => EV.push({ t: c.t, type: 'chime', tape: c.tape }));
{
  let last = 0;
  for (let t = 0; t < T.setDown[0]; t += 1 / 120) {
    const n = Math.floor(distAt(t) / STRIDE);
    if (n > last) { last = n; EV.push({ t, type: 'step', v: clamp(speedAt(t) / 1.3, .35, 1.1) * (tapeOf(t) === 2 ? .7 : 1), tape: tapeOf(t) }); }
  }
  for (let k = 0; k < 8; k++) EV.push({ t: T.leave[0] + k * .58, type: 'step', v: .7 * Math.pow(.72, k), far: k / 7, tape: 2 });
}
EV.push({ t: T.rollIn - .3, type: 'recOn' }, { t: T.recOff, type: 'recOff' });
EV.push({ t: T.tear[0], type: 'tear', d: T.tear[1] - T.tear[0] });
EV.push({ t: T.hush1[0], type: 'hush', d: T.hush1[1] - T.hush1[0] }, { t: T.hush2[0], type: 'hush', d: T.hush2[1] - T.hush2[0] });
EV.push({ t: T.zoom[0], type: 'zoom', d: T.zoom[1] - T.zoom[0] }, { t: T.unzoom[0], type: 'zoom', d: T.unzoom[1] - T.unzoom[0] }, { t: 55.5, type: 'zoom', d: 1.9 });
for (const a of [1.3, 10.1, 10.6, 14.5, 28.9, 45.9, 57.7, 66.9]) EV.push({ t: a, type: 'af' });
T.marker.forEach((m, i) => EV.push({ t: m, type: 'marker', d: i === 2 ? .45 : .28 }));
EV.push({ t: T.noteOn, type: 'tap' });
EV.push({ t: T.lampOff, type: 'lampOff' });
EV.push({ t: T.setDown[0] + .85, type: 'setDown' });
EV.push({ t: T.leave[1] + .4, type: 'exhale' });
for (const [t, v] of [[12.9, .6], [14.0, .8], [21.4, .7], [22.4, .5], [25.8, .6], [28.0, .6], [44.2, .5], [45.4, .7], [52.6, .6], [53.6, .5], [64.2, .5], [65.7, .7]]) EV.push({ t, type: 'rustle', v });
CAPS.forEach(c => EV.push({ t: c.t0, type: 'cap', t1: c.t1, text: c.text }));
EV.sort((a, b) => a.t - b.t);

window.DUR = DUR; window.EV = EV; window.render = render; window.TEXTS = TEXTS; window.CAPS = CAPS;
window.dbg = { camera, scene, post, vhs, U, props, camPose };
render(0);
window.READY = true;
