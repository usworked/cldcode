// Brick Princess Drop — abstract brick-toy music video cut to the user's track
import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { makePost } from '/core/three/post.js';
import { clamp, seg, eio, eo, ss, lerp, hash, TAU } from '/core/lib.js';
import { COL, PLATE, BRICK, brickGeo, plastic, mesh, roundGeo } from './bricks.js';
import { makePrincess } from './princess.js';

const S = await (await fetch('shots.json')).json();
const { D1, BRK, D2, OUT } = S, DUR = S.dur, BEAT = 60 / 122.45;
const W = 1920, H = 1080, QS = new URLSearchParams(location.search);
const q = t => Math.floor(t * 12 + 1e-6) / 12;   // characters on twos
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.getElementById('stage').appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(32, W / H, .3, 3000);
const SSAA = +(QS.get('ssaa') ?? 2);
const post = makePost(renderer, scene, camera, W, H, { ssaa: SSAA, ao: true, aoRadius: 2.5, aoThickness: 2, aoAmt: .9 });
post.bloom.strength = .22; post.bloom.threshold = 1.1;
post.vig.uniforms.amt.value = .38; post.vig.uniforms.warm.value = -.3; post.vig.uniforms.contrast.value = .24; post.vig.uniforms.sat.value = 1.32;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// —— set: real desk, studio HDRI, a teacup and a lamp at true scale ——
const PH = '/core/assets/polyhaven/', M = 125;
const hdr = await new RGBELoader().loadAsync(PH + 'photo_studio_loft_hall_2k.hdr');
hdr.mapping = THREE.EquirectangularReflectionMapping;
scene.environment = hdr; scene.background = hdr; scene.backgroundBlurriness = .5; scene.backgroundIntensity = .16; scene.environmentIntensity = .45;
const tl = new THREE.TextureLoader(), tex = (f, srgb) => { const t = tl.load(PH + f); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3.5, 3.5); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
const desk = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), new THREE.MeshStandardMaterial({ map: tex('walnut_diff.jpg', true), normalMap: tex('walnut_nor.jpg'), roughnessMap: tex('walnut_rough.jpg'), roughness: 1 }));
desk.rotation.x = -Math.PI / 2; desk.receiveShadow = true;   // not shown: replaced by the gradient cyclorama
// —— luxe gradient cyclorama: a seamless sky dome + a glossy lacquer floor, palette per shot ——
scene.background = null;
const PAL = [   // [top, horizon, glow, floor]
  ['#2a0845', '#ff2e88', '#ffd36e', '#3a0a3f'],   // magenta dusk, gold glow
  ['#021b3a', '#00c2d1', '#c6fff5', '#04223b'],   // deep teal
  ['#3b0a1f', '#ff6a3d', '#ffe3a1', '#40101c'],   // coral to plum
  ['#071f17', '#18c77a', '#f4ff9e', '#082a1d'],   // emerald
  ['#1a0b3d', '#8f5bff', '#ff9ee5', '#1d0e40'],   // violet, rose glow
  ['#2b1400', '#ffb21e', '#fff3c4', '#2e1804'],   // liquid gold
  ['#06001a', '#ff3cac', '#2b86c5', '#0b0424'],   // neon duo
];
const domeMat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { cTop: { value: new THREE.Color() }, cHor: { value: new THREE.Color() }, cGlow: { value: new THREE.Color() }, gDir: { value: new THREE.Vector3(0, .15, -1).normalize() }, k: { value: 1 } },
  vertexShader: `varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
  fragmentShader: `varying vec3 vD; uniform vec3 cTop, cHor, cGlow, gDir; uniform float k;
    void main(){ float h = clamp(vD.y * 1.6 + .1, 0., 1.); vec3 c = mix(cHor, cTop, smoothstep(0., 1., pow(h, .8)));
      float g = pow(max(dot(vD, gDir), 0.), 6.); c = mix(c, cGlow, g * .75);
      float r = 1. - smoothstep(.3, 1.4, length(vD.xz) * (1. - vD.y)); c += cGlow * r * .04;
      gl_FragColor = vec4(c * k, 1.); }` });
const dome = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 24), domeMat); dome.renderOrder = -1; scene.add(dome);
const lacq = new THREE.MeshPhysicalMaterial({ color: '#300a3a', roughness: .22, metalness: .1, clearcoat: 1, clearcoatRoughness: .05, envMapIntensity: 1.4 });
const floorM = new THREE.Mesh(new THREE.CircleGeometry(700, 96), lacq); floorM.rotation.x = -Math.PI / 2; floorM.receiveShadow = true; scene.add(floorM);
scene.fog = new THREE.Fog('#300a3a', 70, 420);
const gl = new GLTFLoader(), load = async n => (await gl.loadAsync(`${PH}${n}/${n}.gltf`)).scene;
const tea = await load('tea_set_01');
const keep = { tea_set_01_teapot_01: [-46, -40, .6], tea_set_01_teapot_01_lid: [-46, -40, .6], tea_set_01_cup_small_01: [38, -34, 2.4], tea_set_01_saucer_circular_04: [38, -34, 0] };
const dead = []; tea.traverse(o => { if (!o.name.startsWith('tea_set_01_')) return; const k = keep[o.name]; if (!k) dead.push(o); else { o.position.set(k[0] / M, o.position.y + (o.name.includes('cup_small') ? .012 : 0), k[1] / M); o.rotation.y = k[2]; } });
dead.forEach(o => o.parent.remove(o)); tea.scale.setScalar(M);
const lamp = await load('desk_lamp_arm_01'); lamp.scale.setScalar(M); lamp.position.set(90, 0, -70); lamp.rotation.y = -2.3;
for (const o of [tea, lamp]) o.traverse(m => { if (m.isMesh) m.castShadow = m.receiveShadow = true; });

// —— ballroom floor: matte white baseplate with concentric coloured dance rings (flat round tiles) ——
const FLOOR = .3;
const bp = new THREE.Mesh(brickGeo(48, 48, .3), new THREE.MeshPhysicalMaterial({ color: '#f1eef4', roughness: .6, clearcoat: .1, clearcoatRoughness: .5 }));
bp.receiveShadow = true; scene.add(bp);
const ringCols = ['#e3127b', '#36aebf', '#f2cd37', '#8e44c8'];
[[19, '#8e44c8'], [14.5, '#f2cd37'], [9.5, '#36aebf'], [4.2, '#e3127b']].forEach(([r, c], i) => {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, PLATE * .5, 72), new THREE.MeshPhysicalMaterial({ color: c, roughness: .5, clearcoat: .15 }));
  m.position.y = FLOOR + PLATE * .25 + i * .02; m.receiveShadow = true; scene.add(m);
  if (i < 3) { const inner = new THREE.Mesh(new THREE.CylinderGeometry(r - 1.6, r - 1.6, PLATE * .5 + .01, 72), new THREE.MeshPhysicalMaterial({ color: '#f1eef4', roughness: .6 })); inner.position.y = m.position.y + .005; inner.receiveShadow = true; scene.add(inner); }
});
const DANCE_Y = FLOOR + PLATE * .5 + .08;
// dark mirror floor: the white baseplate and coloured rings are hidden, so only the dancers carry colour
bp.visible = false; scene.children.filter(o => o.isMesh && o.geometry?.type === 'CylinderGeometry' && o.position.y < 1).forEach(o => o.visible = false);
const mirror = new Reflector(new THREE.CircleGeometry(140, 96), { textureWidth: 1920, textureHeight: 1080, color: '#77737e', clipBias: .003 });
{ const ob = mirror.onBeforeRender; mirror.onBeforeRender = function (...a) { const v = dome.visible; dome.visible = false; ob.apply(this, a); dome.visible = v; }; }   // reflect only the dancers: no backdrop in the mirror
mirror.rotation.x = -Math.PI / 2; mirror.position.y = DANCE_Y; scene.add(mirror);
// a brick disco ball: round bricks of translucent clear + light blue stacked over the floor on a black column
const disco = new THREE.Group(); disco.position.set(0, 0, -30); scene.add(disco);
for (let i = 0; i < 12; i++) { const b = mesh(roundGeo(.5), COL.black); b.position.y = i * BRICK; disco.add(b); }
const ballG = new THREE.Group(); ballG.position.y = 12 * BRICK + 2.4; disco.add(ballG);
for (let k = 0; k < 70; k++) { const a = k * 2.39996, yy = 1 - 2 * (k + .5) / 70, rr = Math.sqrt(1 - yy * yy); const tle = new THREE.Mesh(new THREE.BoxGeometry(.7, .7, .25), new THREE.MeshPhysicalMaterial({ color: k % 3 ? '#dfe8ff' : '#9fd6ff', metalness: .9, roughness: .08, clearcoat: 1 })); tle.position.set(Math.cos(a) * rr * 2.3, yy * 2.3, Math.sin(a) * rr * 2.3); tle.lookAt(0, 0, 0); ballG.add(tle); }

// —— lights: toy-photo key + softboxes + coloured beat rims ——
RectAreaLightUniformsLib.init();
const key = new THREE.DirectionalLight('#fff4e8', 3.0); key.position.set(-50, 100, 60); key.castShadow = true;
key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -.0004; key.shadow.normalBias = .03; key.shadow.radius = 4;
Object.assign(key.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 10, far: 300 }); scene.add(key, key.target);
const box = (col, I, w, h, p, at) => { const l = new THREE.RectAreaLight(col, I, w, h); l.position.set(...p); l.lookAt(...at); scene.add(l); return l; };
const softKey = box('#fff6ee', 5, 60, 40, [-45, 50, 50], [0, 4, 0]);
const rimA = box('#ff3fa4', 10, 50, 25, [45, 35, -55], [0, 5, 0]);
const rimB = box('#3fd2ff', 10, 50, 25, [-50, 35, -45], [0, 5, 0]);
const spot = new THREE.SpotLight('#fff1dc', 0, 120, .16, .5, 1.2); spot.position.set(0, 70, 12); spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024); scene.add(spot, spot.target);

// —— the crowd ——
const GOWNS = [['#c91a09', '#f2cd37', '#5a2b12'], ['#0055bf', '#f4f4f1', '#f2cd37'], ['#e3127b', '#f4f4f1', '#1b2a34'], ['#f2cd37', '#c91a09', '#7a3e17'],
  ['#237841', '#f2cd37', '#1b2a34'], ['#fe8a18', '#8e44c8', '#5a2b12'], ['#36aebf', '#e3127b', '#f2cd37'], ['#8e44c8', '#f2cd37', '#1b2a34'],
  ['#bbe90b', '#0055bf', '#7a3e17'], ['#ff8fc8', '#36aebf', '#f2cd37']];
const RINGS = [[0, 1, 0], [6.6, 6, .3], [11.8, 10, 0], [16.6, 14, .2]];
const crowd = [];
RINGS.forEach(([r, n, a0], ring) => { for (let k = 0; k < n; k++) {
  const gi = ring === 0 ? 0 : (k * 3 + ring * 2 + 1) % GOWNS.length, [g, tr, hr] = GOWNS[gi];
  const P = makePrincess(g, tr, hr); scene.add(P.root);
  crowd.push({ P, ring, ang: a0 + k / n * TAU, r, i: crowd.length, col: g });
} });
const N = crowd.length;
{ const seen = new Set(); scene.traverse(o => { const m = o.material; if (!o.isMesh || !m || seen.has(m) || !m.isMeshPhysicalMaterial || m.transmission > 0 || m === lacq) return; seen.add(m);
  if (m.metalness > .5) { m.iridescence = .25; return; }   // gold crowns stay gold
  m.iridescence = .55; m.iridescenceIOR = 1.45; m.iridescenceThicknessRange = [180, 520]; m.sheen = .4; m.sheenColor = new THREE.Color('#ffffff'); m.sheenRoughness = .35; m.envMapIntensity = 1.5; }); }
// reveal order for the build: hero first, then by hash
const order = crowd.map((c, i) => i).sort((a, b) => (a === 0 ? -1 : b === 0 ? 1 : hash(a * 3.1) - hash(b * 3.1)));
const rank = []; order.forEach((ci, k) => rank[ci] = k);
const buildCuts = S.shots.filter(s => s.sec === 'build').map(s => s.t0);
function visibleCount(t) {
  if (t < 3.15) return 1;
  if (t < D1) { const n = buildCuts.filter(c => c <= t).length; return Math.min(N, 2 + n * 3); }
  return N;
}

const ringDir = r => (r % 2 ? 1 : -1);
function posOf(c, t) {
  let a = c.ang;
  if (t >= D2 && t < OUT + 1.5) a += ringDir(c.ring) * .55 * eio(seg(t, D2, D2 + .6)) * (t - D2) * (1 - seg(t, OUT, OUT + 1.5) * 0);
  if (t >= OUT + 1.5) a += ringDir(c.ring) * .55 * (OUT + 1.5 - D2);
  return V(Math.cos(a) * c.r, DANCE_Y, Math.sin(a) * c.r);
}
const POSES = [
  { armL: [-.2, 2.6], armR: [-.2, 2.6], nod: -.15, tilt: .1 },      // V of arms
  { armL: [0, 1.45], armR: [0, 1.45], nod: .05, tilt: -.15 },       // arms out
  { armL: [-.1, 2.9], armR: [-.5, .25], nod: -.1, tilt: .2, lean: -.12 }, // one up
  { armL: [-1.3, .35], armR: [-1.3, .35], nod: .15 },               // reach forward
  { armL: [-.2, 2.9], armR: [-.1, 2.2], nod: -.25, tilt: -.2, lean: .12 },
];
function poseOf(c, t0) {
  const t = q(t0), p = posOf(c, t0), face = Math.atan2(-p.x, -p.z) + Math.PI;   // face outward by default
  const out = { x: p.x, y: p.y, z: p.z, ry: c.i === 0 ? 0 : face, spin: 0 };
  const ph = hash(c.i * 7.7);
  if (t < D1) {   // intro / build: sway and small skirt turn
    const s = Math.sin((t / BEAT) * Math.PI + ph * 3);
    Object.assign(out, { armL: [-.1, .6 + .3 * s], armR: [-.1, .6 - .3 * s], tilt: .12 * s, spin: t * .8 + ph * 6, nod: -.05 });
    if (t >= 3.15 && c.i === 0) { const k = Math.floor((t - 3.15) / (2 * BEAT)); Object.assign(out, POSES[k % 2 ? 1 : 0]); out.hop = Math.max(0, 1 - ((t - 3.15) / (2 * BEAT) % 1) * 4) * .5; }
    if (t >= 11.75) Object.assign(out, { armL: [-.1, .15], armR: [-.1, .15], nod: .3, tilt: 0 });   // crouch before drop
  } else if (t < BRK || (t >= D2 && t < OUT)) {   // the drops: beat poses, rippling outward ring by ring
    const T0 = t < BRK ? D1 : D2, b = (t - T0) / BEAT - c.ring * .25, k = Math.floor(b), f = b - k;
    Object.assign(out, POSES[(k + (c.i % 2) * 2 + 100) % POSES.length]);
    out.hop = b > 0 ? Math.max(0, 1 - f * 3.5) * .9 : 0;
    out.spin = Math.floor(b) * Math.PI / 3 + ph;
    if (t >= D2) out.ry += Math.floor(b / 2) * Math.PI / 2;   // quarter turns every two beats
    if (k % 8 === 7) out.ry += f * TAU;                          // full twirl at the end of each bar pair
  } else if (t < D2) {   // breakdown: crowd frozen low, hero spins in the spotlight
    Object.assign(out, POSES[3], { nod: .35, armL: [-.4, .2], armR: [-.4, .2] });
    if (c.i === 0) { const u = t - BRK; Object.assign(out, POSES[0]); out.ry = u * 2.2; out.spin = u * 3; out.hop = Math.max(0, Math.sin(u * 1.6)) * .3; }
    if (t > 33 && c.i !== 0) { const w = seg(t, 33, D2); Object.assign(out, { armL: [-.2, lerp(.2, 2.6, w)], armR: [-.2, lerp(.2, 2.6, w)], nod: lerp(.35, -.2, w) }); }
  } else {   // outro: freeze, outer rings first; hero keeps a slow turn
    const freezeAt = OUT + (3 - c.ring) * 1.3, tt = Math.min(t, freezeAt), b = (tt - D2) / BEAT - c.ring * .25, k = Math.floor(b);
    Object.assign(out, POSES[(k + (c.i % 2) * 2 + 100) % POSES.length]); out.spin = k * Math.PI / 3 + ph;
    out.ry += Math.floor(b / 2) * Math.PI / 2;
    if (c.i === 0) { Object.assign(out, POSES[1]); out.ry = 0; out.spin = t * .6; out.hop = 0; }
  }
  return out;
}

// —— camera ——
const BASS = S.bass;
function shotAt(t) { let s = S.shots[0]; for (const x of S.shots) if (x.t0 <= t + 1e-6) s = x; return s; }
function headOf(c, t) { const p = posOf(c, t); return p.add(V(0, 8.4, 0)); }
function shakeAmt(t) {
  if (!((t >= D1 && t < BRK) || (t >= D2 && t < OUT))) return 0;
  let a = 0; for (const b of BASS) if (t >= b && t < b + .18) a = Math.max(a, 1 - (t - b) / .18);
  return a;
}
function natural(t, st) {
  const u = seg(t, st.t0, st.t1), ty = st.type;
  const who = WHO[st.i];
  const c = crowd[who], hd = headOf(c, t), bp0 = posOf(c, t), ry0 = poseOf(c, st.t0).ry, out = V(Math.sin(ry0), 0, Math.cos(ry0));
  const side = V(out.z, 0, -out.x), sd = hash(st.seed) < .5 ? 1 : -1;
  let pos, look, fov = 32, focus, aper = 700, up = V(0, 1, 0);
  switch (ty) {
    case 'macroFace': pos = hd.clone().addScaledVector(out, lerp(7.5, 6.2, eio(u))).addScaledVector(side, 1.2 * sd).add(V(0, -.6, 0)); look = hd.clone().add(V(0, -.8, 0)); fov = 28; focus = hd.clone().addScaledVector(out, 1); aper = 1200; break;
    case 'macroCrown': pos = hd.clone().addScaledVector(out, 5).addScaledVector(side, lerp(-2, 2, u) * sd).add(V(0, 1.0, 0)); look = hd.clone().add(V(0, .5, 0)); fov = 26; focus = hd.clone().add(V(0, 1.6, .5)); aper = 1400; break;
    case 'gown': pos = bp0.clone().addScaledVector(out, 7).addScaledVector(side, lerp(3, -3, u) * sd).add(V(0, 1.2, 0)); look = bp0.clone().add(V(0, 1.6, 0)); fov = 30; focus = bp0.clone().addScaledVector(out, 1.6).add(V(0, 1.2, 0)); aper = 1100; break;
    case 'stud': pos = bp0.clone().addScaledVector(out, 6).addScaledVector(side, 2 * sd).add(V(0, .45, 0)); look = bp0.clone().add(V(0, .6, 0)); fov = 30; focus = bp0.clone().addScaledVector(out, 3.5); aper = 1500; break;
    case 'lowHero': pos = bp0.clone().addScaledVector(out, lerp(13, 10.5, eio(u))).addScaledVector(side, 2 * sd).add(V(0, .9, 0)); look = bp0.clone().add(V(0, 6.5, 0)); fov = 42; focus = hd; aper = 700; break;
    case 'rack': { const near = V(0, 12 * BRICK + 2.4, -30), far = headOf(crowd[0], t); pos = V(3.5, 17, -46).lerp(V(2.5, 16, -44), u); look = near.clone().lerp(far, .75); fov = 30; focus = near.clone().lerp(far, ss(seg(u, .3, .75))); aper = 1100; break; }
    case 'plan': { const a = st.seed + u * .6 * sd + (t - st.t0) * .1; pos = V(Math.cos(a) * .01, 62, Math.sin(a) * .01); up = V(Math.cos(a), 0, Math.sin(a)); look = V(0, 0, 0); fov = 40; focus = V(0, 6, 0); aper = 300; break; }
    case 'orbit': { const a = st.seed * 1.3 + u * 1.1 * sd; pos = V(Math.cos(a) * 34, 13, Math.sin(a) * 34); look = V(0, 4, 0); fov = 36; focus = V(Math.cos(a) * 12, 5, Math.sin(a) * 12); aper = 500; break; }
    case 'track': { const z = 21, x = lerp(-18, 18, u) * sd; pos = V(x, 5, z); look = V(x * .8, 5, 0); fov = 34; focus = V(x * .9, 5, 16.6); aper = 700; break; }
    case 'crane': pos = V(4, lerp(6, 44, eio(u)), lerp(34, 44, u)); look = V(0, lerp(6, 0, u), 0); fov = 40; focus = V(0, 5, 6); aper = lerp(700, 300, u); break;
    case 'wide': pos = V(26, 28, 46).lerp(V(20, 24, 40), u); look = V(0, 3, 0); fov = 38; focus = V(0, 4, 4); aper = 320; break;
    case 'spot': { const h0 = headOf(crowd[0], t); pos = V(0, lerp(20, 12.5, eio(u)), lerp(26, 10, eio(u))); look = h0.clone().add(V(0, -2.4, 0)); fov = 34; focus = h0; aper = lerp(500, 900, u); break; }
    case 'echo': { const h0 = headOf(crowd[0], t); pos = h0.clone().add(V(1.2, -.6, lerp(7.5, 6.6, eio(u)))); look = h0.clone().add(V(0, -.8, 0)); fov = 28; focus = h0.clone().add(V(0, 0, 1)); aper = 1200; break; }
    default: pos = V(0, 10, 40); look = V(0, 4, 0); focus = look;
  }
  const subj = ['macroFace', 'macroCrown', 'lowHero', 'spot', 'echo'].includes(ty) ? (ty === 'spot' || ty === 'echo' ? headOf(crowd[0], t) : hd) : ['gown', 'stud'].includes(ty) ? bp0.clone().add(V(0, 1.6, 0)) : (focus || look).clone();
  return { pos, look, up, fov, focus: focus || look, aper, anchor: subj, ty, who, part: ['gown', 'stud'].includes(ty) ? 'skirt' : 'head' };
}
// subject per shot, chosen so each cut matches the previous subject's gown colour (colour match)
S.shots.forEach((s, i) => s.i = i);
const OVER = s => s.type === 'flash' || s.type === 'black';
const CHAR = ['macroFace', 'macroCrown', 'gown', 'stud', 'lowHero'];
const WHO = []; let lastCol = null;
for (const st of S.shots) {
  const vis = visibleCount(st.t0 + 1e-3);
  let w = st.sec === 'break' || st.sec === 'intro' ? 0 : order[st.who % Math.max(1, vis)];
  if (lastCol && CHAR.includes(st.type) && st.sec !== 'break' && st.sec !== 'intro') {
    const cand = order.slice(0, vis).filter(ci => crowd[ci].col === lastCol);
    if (cand.length) w = cand[st.who % cand.length];
  }
  WHO[st.i] = w; if (!OVER(st)) lastCol = CHAR.includes(st.type) || ['spot', 'echo'].includes(st.type) ? crowd[w].col : lastCol;
}
const _o = new THREE.Object3D();
function orient(n) { _o.position.copy(n.pos); _o.up.copy(n.up); _o.lookAt(n.look); return _o.quaternion.clone(); }
const partOf = (ci, part, t) => part === 'skirt' ? posOf(crowd[ci], t).add(V(0, 1.6, 0)) : headOf(crowd[ci], t);
function centreSubject(n, t) {   // the visible dancer nearest the middle of this camera's frame
  const d = n.look.clone().sub(n.pos).normalize(), vis = visibleCount(t); let best = 0, bs = -9;
  for (const ci of order.slice(0, vis)) { const h = headOf(crowd[ci], t).sub(n.pos), l = h.length(); if (l < 3) continue; const sc = h.dot(d) / l - l * .002; if (sc > bs) { bs = sc; best = ci; } }
  return best;
}
const subjOf = (n, st, t) => CHAR.includes(st.type) || st.type === 'spot' || st.type === 'echo' ? (st.type === 'spot' || st.type === 'echo' ? 0 : n.who) : centreSubject(n, t);
function prevShot(st) { for (let i = st.i - 1; i >= 0; i--) if (!OVER(S.shots[i])) return S.shots[i]; return null; }
// graphic match: the incoming shot opens with its subject at the same screen point and size as the outgoing shot's last frame, then settles into its own move
function matched(t, st) {
  const N = natural(t, st), pv = OVER(st) ? null : prevShot(st);
  if (!pv || st.t0 < .01) return N;
  const E = natural(pv.t1 - 1 / 240, pv), qE = orient(E);
  const part = E.part, eA = partOf(subjOf(E, pv, pv.t1 - 1 / 240), part, pv.t1 - 1 / 240);
  const ndc = eA.sub(E.pos).applyQuaternion(qE.clone().invert());   // anchor in outgoing camera space
  const dE = ndc.length(), dirCam = ndc.normalize();
  const S0 = natural(st.t0, st), qS = orient(S0);
  const sA = partOf(subjOf(S0, st, st.t0), part, st.t0), sAf = sA.clone();
  const mpos = sA.sub(dirCam.applyQuaternion(qS).multiplyScalar(dE));
  mpos.y = Math.max(mpos.y, DANCE_Y + .5);
  const off = mpos.sub(S0.pos), w = eio(seg(t, st.t0, st.t0 + .75 * (st.t1 - st.t0))), k = 1 - w;
  N.pos.addScaledVector(off, k); N.look.addScaledVector(off, k); N.focus = sAf.add(off.clone().multiplyScalar(k)).lerp(N.focus, w);
  N.fov = lerp(E.fov, N.fov, w);
  return N;
}
function cam(t, st) {
  const M = matched(t, st); let { pos, look, fov, focus, aper, ty } = M; camera.up.copy(M.up);
  const sh = shakeAmt(t), fr = Math.floor(t * 24);
  if (sh > 0 && ty !== 'plan') pos.add(V(hash(fr) - .5, hash(fr + 99) - .5, hash(fr + 7) - .5).multiplyScalar(sh * (ty.startsWith('macro') || ty === 'stud' || ty === 'gown' ? .25 : .9)));
  pos.y = Math.max(pos.y, DANCE_Y + .4);
  camera.position.copy(pos); camera.fov = fov; camera.updateProjectionMatrix(); camera.lookAt(look);
  const fc = focus || look, span = ['wide', 'plan', 'orbit', 'crane', 'track', 'rack'].includes(ty) ? 26 : 12;
  key.target.position.copy(ty === 'rack' ? V(0, 0, -14) : fc); key.position.copy(key.target.position).add(V(-50, 100, 60)); key.target.updateMatrixWorld();
  Object.assign(key.shadow.camera, { left: -span * (ty === 'rack' ? 2.2 : 1), right: span * (ty === 'rack' ? 2.2 : 1), top: span * (ty === 'rack' ? 2.2 : 1), bottom: -span * (ty === 'rack' ? 2.2 : 1) }); key.shadow.camera.updateProjectionMatrix();
  post.dof.focus = camera.position.distanceTo(fc); post.dof.aper = aper * .55; post.dof.maxCoc = 16;
}

// —— lighting state per section ——
const HUES = ['#ff2d95', '#2de0ff', '#ffd52d', '#a52dff', '#3dff7a', '#ff6a2d'];
const _c = new THREE.Color();
function palette(t) {
  const st = shotAt(t), brk = t >= BRK && t < D2;
  const P = brk ? ['#05010f', '#2a0d4a', '#ffcf7a', '#0a0318'] : PAL[(st.seed * 3 + (st.sec === 'drop2' ? 1 : 0)) % PAL.length];
  domeMat.uniforms.cTop.value.set(P[0]); domeMat.uniforms.cHor.value.set(P[1]); domeMat.uniforms.cGlow.value.set(P[2]);
  // glow sits behind the subject from this camera's point of view
  const f = new THREE.Vector3(); camera.getWorldDirection(f); f.y = Math.max(f.y, -.1) + .12; domeMat.uniforms.gDir.value.copy(f.normalize());
  const inDrop = (t >= D1 && t < BRK) || (t >= D2 && t < OUT);
  domeMat.uniforms.k.value = inDrop ? 1 + .25 * Math.max(0, 1 - ((t - (t >= D2 ? D2 : D1)) / BEAT % 1) * 4) : 1;   // breathes on the beat
  lacq.color.set('#060409'); scene.fog.color.set(P[3]);
  return P;
}
function lights(t) {
  const inDrop = (t >= D1 && t < BRK) || (t >= D2 && t < OUT);
  const b = Math.floor((t - (t >= D2 ? D2 : D1)) / BEAT);
  if (inDrop) { rimA.color.set(HUES[(b + 600) % 6]); rimB.color.set(HUES[(b + 603) % 6]); rimA.intensity = rimB.intensity = 16; }
  else { rimA.color.set(palette(t)[1]); rimB.color.set(palette(t)[2]); rimA.intensity = rimB.intensity = 9; }
  const brk = t >= BRK && t < D2, dim = brk ? 1 - seg(t, 33.0, D2) * .6 : 0;
  key.intensity = lerp(3.0, .25, dim); softKey.intensity = lerp(5, .4, dim); scene.environmentIntensity = lerp(.5, .1, dim);
  if (brk) { rimA.intensity = rimB.intensity = 3; }
  const h0 = posOf(crowd[0], t); spot.target.position.copy(h0); spot.target.updateMatrixWorld();
  spot.intensity = brk ? 3200 * ss(seg(t, BRK, BRK + .3)) : 0;
  ballG.rotation.y = t * .7;
}

// —— 2D layer: flash inserts and blackout ——
const ov = document.getElementById('ov'), g = ov.getContext('2d');
function hud(t, st) {
  g.clearRect(0, 0, W, H);
  if (st.type === 'black') { g.fillStyle = '#000'; g.fillRect(0, 0, W, H); return true; }
  if (st.type === 'flash') {   // a full-frame brick insert: one giant plate seen from above, studs in rows, colour of the beat
    const b = Math.floor((t - (t >= D2 ? D2 : D1)) / BEAT), col = HUES[(b + 600) % 6], u = seg(t, st.t0, st.t1);
    g.fillStyle = col; g.fillRect(0, 0, W, H);
    const s = 240 * lerp(1.15, 1, eo(u)), ox = (W / 2) % s - s / 2, oy = (H / 2) % s - s / 2;
    for (let y = oy; y < H + s; y += s) for (let x = ox; x < W + s; x += s) {
      const cx = x + s / 2, cy = y + s / 2, r = s * .3;
      g.fillStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.arc(cx + 10, cy + 14, r, 0, TAU); g.fill();
      g.fillStyle = col; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.fill();
      const gr = g.createLinearGradient(cx - r, cy - r, cx + r, cy + r); gr.addColorStop(0, 'rgba(255,255,255,.55)'); gr.addColorStop(.5, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(0,0,0,.18)');
      g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.fill();
    }
    return true;
  }
  return false;
}

function render(t) {
  const st = shotAt(t), vis = visibleCount(t);
  for (const c of crowd) {
    const r = rank[c.i]; c.P.root.visible = r < vis;
    c.P.pose(poseOf(c, t));
    if (t < D1 && r === vis - 1 && r > 0) {   // newest arrival snaps in from above with overshoot
      const cut = buildCuts.filter(x => x <= t).pop() ?? 0, u = seg(q(t), cut, cut + 4 / 24);
      c.P.root.position.y += (1 - u) * 3 - (u > .6 && u < 1 ? .15 : 0);
    }
  }
  cam(t, st); lights(t); palette(t);
  // clear the foreground: hide any dancer (other than the subject) the lens would sit inside
  for (const c of crowd) { if (c.i === WHO[st.i] || !c.P.root.visible) continue; const p = c.P.root.position; if (Math.hypot(camera.position.x - p.x, camera.position.z - p.z) < 3.0 && camera.position.y < 11) c.P.root.visible = false; }
  if (!hud(t, st)) post.composer.render();
}

// —— sound events for mix.py ——
function events() {
  const ev = [], add = (type, t, o = {}) => ev.push({ type, t: +t.toFixed(3), ...o });
  for (const s of S.shots) {
    if (s.sec === 'build') add('click', s.t0 + 4 / 24, { v: 1.0 });
    if (s.type === 'flash') add('clack', s.t0, { v: .8 });
    if (s.type === 'orbit' || s.type === 'track' || s.type === 'crane') add('whoosh', Math.max(0, s.t0 - .12), { v: .5 });
  }
  add('click', 3.15, { v: 1.2, pitch: .8 });
  add('crash', D1, { v: 1 }); for (let k = 0; k < 22; k++) add('clack', D1 + .05 + Math.pow(k / 22, 1.5) * 1.4 + hash(k) * .05, { v: .9 - k / 30 });
  add('crash', D2, { v: 1 }); for (let k = 0; k < 18; k++) add('clack', D2 + .05 + Math.pow(k / 18, 1.5) * 1.2 + hash(k + 50) * .05, { v: .9 - k / 25 });
  for (let k = 0; k < 4; k++) add('ding', BRK + .3 + k * 1.3, { v: .35 - k * .05, pitch: [1, 1.26, 1.5, 1.33][k] });
  for (let ring = 3; ring >= 0; ring--) add('click', OUT + (3 - ring) * 1.3, { v: .8 });
  add('click', 47.42, { v: 1.1 });
  return ev.sort((a, b) => a.t - b.t);
}

window.render = render; window.DUR = DUR; window.EV = events(); window.DBG = { camera, crowd, post };
render(parseFloat(QS.get('t') ?? '14'));
window.READY = true;
