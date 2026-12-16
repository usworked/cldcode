// Rani Mahal — a tilt-shift miniature music film. render(t) is deterministic; cues.json is the edit.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { makePost } from './post.js';
import { clamp, lerp, ss, eio, mulberry } from '/core/lib.js';
import { buildCourt, buildCrowd, crowdPose, applyCrowd, PAL, RINGS, RING_N, N, HSCALE, gradMat, setGrad, R_FLOOR } from './world.js';
import { buildInserts, makeBackdrop } from './inserts.js';

const W = innerWidth || 1920, H = innerHeight || 1080, QS = new URLSearchParams(location.search);
const CUES = await (await fetch('cues.json')).json();
const AUD = await (await fetch('audio.json')).json();
const SH = CUES.shots, P = 60 / CUES.bpm, B0 = CUES.b0;
window.DUR = CUES.dur;

const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.getElementById('stage').appendChild(renderer.domElement);
const pmrem = new THREE.PMREMGenerator(renderer);
const envTex = pmrem.fromScene(new RoomEnvironment(), .04).texture;

// —— two worlds: the court, and the macro insert void ——
const court = new THREE.Scene(); court.environment = envTex; court.environmentIntensity = .3;
const macro = new THREE.Scene(); macro.environment = envTex; macro.environmentIntensity = .9;
const camera = new THREE.PerspectiveCamera(30, W / H, .05, 40000);
const post = makePost(renderer, court, camera, W, H, { ssaa: +(QS.get('ssaa') || 1), taps: +(QS.get('taps') || 64), msaa: 4 });
post.bloom.strength = +(QS.get('bloom') ?? .18); post.bloom.threshold = 1.6; post.bloom.radius = .4;
const EXPO = +(QS.get('expo') ?? .82);

// court sky
const skyU = { zen: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3() }, sunCol: { value: new THREE.Color() } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(30000, 32, 16), new THREE.ShaderMaterial({ uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.); gl_Position = p.xyww; }',
  fragmentShader: `varying vec3 vD; uniform vec3 zen, hor, sunDir, sunCol; void main(){ vec3 d = normalize(vD); float t = max(d.y, 0.);
    vec3 c = mix(hor, zen, pow(t, .5)); float s = max(dot(d, normalize(sunDir)), 0.); c += sunCol * (pow(s, 6.) * .3 + pow(s, 200.) * 2.);
    gl_FragColor = vec4(c, 1.); }` }));
court.add(sky);
const hemi = new THREE.HemisphereLight('#bcd0f0', '#c89a70', .9); court.add(hemi);
const sun = new THREE.DirectionalLight('#fff0d8', 4); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .03;
court.add(sun, sun.target);
const C0 = buildCourt(court);
const CR = buildCrowd(court);
// outer ring alternates all colours (CU subjects can match any colour); inner rings are monochrome
{
  const C = h => new THREE.Color(h);
  for (const d of CR.D) {
    d.col = d.ring < 6 ? d.ring : d.j % 7;
    const pa = PAL[d.col];
    setGrad(CR.M.skirt, d.i, C(pa[0]), C(pa[1])); setGrad(CR.M.torso, d.i, C(pa[1]), C(pa[0]).lerp(C('#ffffff'), .1));
    setGrad(CR.M.veil, d.i, C(pa[1]).lerp(C('#ffe6b0'), .3), C(PAL[(d.col + 3) % 7][1]));
  }
}
// court petals (falling over the floor) and sky lanterns (the last act)
const NPET = 260, petRnd = mulberry(3);
const courtPet = (() => {
  const geo = new THREE.SphereGeometry(.18, 8, 5).scale(1, .15, .75);
  for (const [k, s] of [['aColA', 3], ['aColB', 3], ['aFlare', 1], ['aSpin', 1]]) geo.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(NPET * s), s));
  const m = new THREE.InstancedMesh(geo, gradMat({ y0: -.03, y1: .03, sheen: 1, side: THREE.DoubleSide }), NPET);
  const D = [...Array(NPET)].map(() => ({ x: (petRnd() - .5) * 64, z: (petRnd() - .5) * 64, h: petRnd() * 14, s: .5 + petRnd(), w: petRnd() * 6, c: petRnd() < .5 ? 0 : (petRnd() < .5 ? 1 : 6) }));
  D.forEach((d, i) => setGrad(m, i, new THREE.Color(PAL[d.c][0]), new THREE.Color(PAL[d.c][1])));
  m.frustumCulled = false; court.add(m); return { m, D };
})();
const NLAN = 140, lanRnd = mulberry(9);
const lanterns = (() => {
  const m = new THREE.InstancedMesh(new THREE.CylinderGeometry(.42, .3, .9, 12), new THREE.MeshBasicMaterial({ color: '#ffb44a' }), NLAN);
  const D = [...Array(NLAN)].map(() => ({ a: lanRnd() * 6.283, r: lanRnd() * 30, t0: 139.7 + lanRnd() * 36, v: 1.6 + lanRnd() * 1.6, w: lanRnd() * 6 }));
  m.frustumCulled = false; court.add(m); return { m, D };
})();

// macro void
const backdrop = makeBackdrop(); macro.add(backdrop);
const mHemi = new THREE.HemisphereLight('#ffffff', '#40204a', 1.0); macro.add(mHemi);
const key = new THREE.DirectionalLight('#fff2dc', 3.4); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -.0005;
key.shadow.camera.left = key.shadow.camera.bottom = -4; key.shadow.camera.right = key.shadow.camera.top = 4; key.shadow.camera.far = 40;
const rim = new THREE.DirectionalLight('#ffd0f0', 2.2);
macro.add(key, key.target, rim);
const INS = buildInserts(macro);

// —— time helpers ——
const FPS = 24;
const aud = (k, t) => { const a = AUD[k], f = clamp(t * FPS, 0, a.length - 1), i = Math.floor(f), u = f - i; return lerp(a[i], a[Math.min(i + 1, a.length - 1)], u); };
const shotIndexAt = t => { let lo = 0, hi = SH.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (SH[m].t0 <= t + 1e-6) lo = m; else hi = m - 1; } return lo; };
const SEC = []; for (const s of SH) if (!SEC.length || SEC[SEC.length - 1].kind !== s.kind || s.kind === 'drop' && SH[s.i - 1] && SH[s.i - 1].kind !== 'drop') SEC.push({ t0: s.t0, kind: s.kind });
const kindAt = t => { let k = SEC[0].kind; for (const s of SEC) if (s.t0 <= t + 1e-6) k = s.kind; return k; };
const LAPSE = k => k === 'intro' || k === 'grooveA' || k === 'groove';
// crowd clock: time-lapse (×8, stepped on sixteenths) in the grooves, real time (smooth) in the drops; precomputed
const CLK = [0], SPIN = [0];
for (let f = 1; f <= Math.ceil(window.DUR * FPS) + 2; f++) {
  const t = f / FPS, k = kindAt(t), dt = 1 / FPS;
  const sp = k === 'intro' ? 3 : LAPSE(k) ? 8 : k === 'break' ? .8 : 2.2;
  const spin = k === 'intro' ? .6 : LAPSE(k) ? 1.4 : k === 'break' ? 1.2 : 7.5;
  CLK.push(CLK[f - 1] + sp * dt); SPIN.push(SPIN[f - 1] + spin * dt);
}
const clockAt = (A, t) => { const f = clamp(t * FPS, 0, A.length - 1), i = Math.floor(f); return lerp(A[i], A[Math.min(i + 1, A.length - 1)], f - i); };
const STEP = P / 4;   // a sixteenth: the time-lapse frame rate, on the musical grid
function worldTime(t) { return LAPSE(kindAt(t)) ? Math.floor((t + 1e-4) / STEP) * STEP : t; }

function crowdState(t) {
  const tw = worldTime(t), k = kindAt(t), bass = aud('low', tw);
  const nVis = t < 23.66 ? lerp(14, 34, ss(clamp((t - 6) / 17.6, 0, 1))) : lerp(34, N + 1, ss(clamp((t - 23.66) / 38, 0, 1)));
  let scatter = 0, rings = 0, mandala = 0;
  const gA = clamp((t - 12.27) / (23.66 - 12.27), 0, 1);
  if (k === 'intro' || k === 'hit') scatter = 1;
  else if (k === 'grooveA') { rings = ss(gA); scatter = 1 - rings; }
  else if (k === 'groove' || k === 'break') rings = 1;
  else mandala = 1;
  // the first beat of a groove after a drop eases from mandala back to rings
  const tot = scatter + rings + mandala;
  const fl = k === 'intro' ? .2 : LAPSE(k) ? .32 + bass * .35 : k === 'break' ? .12 : .62 + bass * .4;
  const beats = (tw - B0) / P;
  return { c: clockAt(CLK, tw), spin: clockAt(SPIN, tw), form: { scatter: scatter / tot, rings: rings / tot, mandala: mandala / tot }, nVis, flare: fl, bass, armPh: beats * Math.PI * (LAPSE(k) ? .5 : 1), tw };
}

// —— time of day: dawn gold → bright day → sunset → dusk lamps ——
const TOD = [
  { t: 0, zen: '#5d86cf', hor: '#ffc994', sun: '#ffd49a', si: 2.31, hs: '#a9c0e8', hg: '#d39d6e', hi: 0.60, el: 30, glow: 0, sat: 1.4, warm: .4 },
  { t: 40, zen: '#3f86dc', hor: '#e6f0f6', sun: '#fff2dc', si: 2.86, hs: '#b8cae8', hg: '#c9a27a', hi: 0.57, el: 48, glow: 0, sat: 1.38, warm: .15 },
  { t: 125, zen: '#3c74cf', hor: '#ffdcb0', sun: '#ffdca6', si: 2.72, hs: '#b0c2e6', hg: '#d29870', hi: 0.57, el: 40, glow: .1, sat: 1.4, warm: .35 },
  { t: 150, zen: '#3b3f9e', hor: '#ff9a66', sun: '#ffa060', si: 2.31, hs: '#9c9ad6', hg: '#d2785a', hi: 0.60, el: 24, glow: .6, sat: 1.4, warm: .5 },
  { t: 182.4, zen: '#1c2460', hor: '#ff6f78', sun: '#ff8050', si: 1.63, hs: '#7a78c8', hg: '#a2506a', hi: 0.63, el: 16, glow: 1, sat: 1.3, warm: .45 },
];
const todAt = t => { let i = 0; while (i < TOD.length - 2 && t > TOD[i + 1].t) i++; const a = TOD[i], b = TOD[i + 1], u = ss(clamp((t - a.t) / (b.t - a.t), 0, 1));
  const c = k => new THREE.Color(a[k]).lerp(new THREE.Color(b[k]), u); const n = k => lerp(a[k], b[k], u);
  return { zen: c('zen'), hor: c('hor'), sun: c('sun'), si: n('si'), hs: c('hs'), hg: c('hg'), hi: n('hi'), el: n('el'), glow: n('glow'), sat: n('sat'), warm: n('warm') }; };

// —— the match-cut camera solver: put a world anchor (centre + radius) at screen point p (NDC) with apparent radius s (fraction of half-height) ——
const _q = new THREE.Quaternion(), _e = new THREE.Euler();
function solveCam(view, anchor, p, s) {
  camera.fov = view.fov; camera.updateProjectionMatrix();
  _q.setFromEuler(_e.set(view.pitch, view.yaw, view.roll, 'YXZ'));
  const th = Math.tan(view.fov * Math.PI / 360), z = anchor.r / (s * th);
  const local = new THREE.Vector3(p[0] * th * camera.aspect * z, p[1] * th * z, -z).applyQuaternion(_q);
  camera.position.copy(anchor.p).sub(local); camera.quaternion.copy(_q);
  camera.near = Math.max(.02, z * .02); camera.far = Math.max(2000, z * 30); camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
  return z;
}
// shot-local interpolation: first frame u=0, last frame u=1 (so the cut matches exactly)
function shotU(sh, t) {
  const f0 = Math.round(sh.t0 * FPS), f1 = Math.round(sh.t1 * FPS), f = Math.round(t * FPS);
  return f1 - f0 > 1 ? clamp((f - f0) / (f1 - f0 - 1), 0, 1) : 0;
}
const shotRnd = sh => mulberry(sh.seed);
function pickDancer(sh, st, poses, outer) {
  const rnd = shotRnd(sh); rnd();
  let c = poses.filter(p => p.vis && p.d.col === sh.c0 && (!outer || p.d.ring === 6));
  if (!c.length) c = poses.filter(p => p.vis && p.d.col === sh.c0);
  if (!c.length) c = poses.filter(p => p.vis);
  return c[Math.floor(rnd() * c.length)];
}
const VEC = (x, y, z) => new THREE.Vector3(x, y, z);
// court shot: returns { view, anchor, band, lightYaw }
function courtShot(sh, u, t, st, poses) {
  const rnd = shotRnd(sh); const r1 = rnd(), r2 = rnd(), r3 = rnd(), r4 = rnd();
  const ringOK = sh.anc === 'ring';
  const ringAnchor = () => { if (st.form.scatter > .5) return { p: VEC(0, .45, 0), r: 4.15 }; const ri = sh.c0 < 6 ? sh.c0 : 6; return { p: VEC(0, .5, 0), r: RINGS[ri] + .9, ring: ri }; };
  const dancer = (outer) => { const p = pickDancer(sh, st, poses, outer); return { p: VEC(p.x, .62 * HSCALE, p.z), r: .78 * HSCALE * (1 + p.flare * .4), pose: p }; };
  const sgn = r4 < .5 ? -1 : 1;
  switch (sh.type) {
    case 'top': {
      const a = ringOK ? ringAnchor() : dancer(false);
      const rot = (st.real ? 1.1 : .25) * sgn;
      return { view: { yaw: r2 * 6.28 + rot * (t - sh.t0), pitch: -Math.PI / 2 + .001, roll: 0, fov: 30 }, anchor: a, band: { w: .12, amp: 16, mix: .55 } };
    }
    case 'wide': case 'rise': {
      if (sh.type === 'rise') return { view: { yaw: r2 * 6.28 + .3 * (t - sh.t0), pitch: -Math.PI / 2 + .001, roll: 0, fov: 30 }, anchor: { p: VEC(0, 0, 0), r: RINGS[6] + 2 }, band: { w: .2, amp: 10, mix: .5 } };
      const a = ringOK ? ringAnchor() : dancer(false);
      return { view: { yaw: r2 * 6.28 + .05 * sgn * (t - sh.t0), pitch: -.82 - r3 * .18, roll: 0, fov: 26 }, anchor: a, band: { w: .05, amp: 24, mix: .6 } };
    }
    case 'follow': {
      const a = dancer(false);
      return { view: { yaw: r2 * 6.28 + .12 * sgn * (t - sh.t0), pitch: -.62 - r3 * .15, roll: 0, fov: 22 }, anchor: a, band: { w: .035, amp: 26, mix: .6 } };
    }
    case 'cu': {
      const a = dancer(true), ang = Math.atan2(a.p.z, a.p.x);
      const yaw = Math.atan2(Math.cos(ang), Math.sin(ang)) + (r2 - .5) * .9 + .18 * sgn * (t - sh.t0);
      const narrow = sh.kind === 'break' ? .012 : .04;
      return { view: { yaw, pitch: -.12 - r3 * .14, roll: 0, fov: 28 }, anchor: a, band: { w: narrow, amp: 22, mix: .45 } };
    }
    case 'atmos': {
      if (sh.sub === 'lanterns' && t > 141) {
        const L = lanterns.D[Math.floor(r1 * NLAN)]; const lp = lanternPos(L, t);
        if (lp) return { view: { yaw: r2 * 6.28, pitch: .22, roll: 0, fov: 30 }, anchor: { p: lp, r: .7 }, band: { w: .05, amp: 20, mix: .5 } };
      }
      if (sh.sub === 'petals_court') { const a = dancer(false); return { view: { yaw: r2 * 6.28, pitch: -.55, roll: 0, fov: 26 }, anchor: a, band: { w: .04, amp: 24, mix: .6 } }; }
      return { view: { yaw: r2 * 6.28 + .08 * (t - sh.t0), pitch: -1.0, roll: 0, fov: 26 }, anchor: { p: VEC(0, .45, 0), r: 4.15 }, band: { w: .06, amp: 22, mix: .6 } };
    }
  }
}
function lanternPos(L, t) {
  const age = t - L.t0; if (age < 0) return null;
  return VEC(Math.cos(L.a) * L.r + Math.sin(age * .5 + L.w) * .6, .8 + age * L.v + age * age * .02, Math.sin(L.a) * L.r);
}

// —— render ——
let curScene = null;
function useScene(sc) { if (curScene === sc) return; curScene = sc; post.dof.scene = sc; }
// complementary jewel-tone voids per anchor colour
const BG = [['#06303d', '#0d8a8f'], ['#1a0d4a', '#4a2fc0'], ['#4a0730', '#d6248a'], ['#4a1004', '#ff8a12'], ['#032e2a', '#0fa36a'], ['#4a1400', '#ffae1a'], ['#2a0640', '#9b2fc0']];
const MACRO = new Set(['insert', 'texture', 'kaleido']);
window.render = (t) => {
  const sh = SH[shotIndexAt(t)], u = shotU(sh, t), ue = u;   // linear drift keeps the eye's motion continuous across the cut
  const p = [lerp(sh.p0[0], sh.p1[0], ue), lerp(sh.p0[1], sh.p1[1], ue)];
  const s = sh.type === 'rise' ? Math.exp(lerp(Math.log(sh.s0), Math.log(sh.s1), eio(u))) : Math.exp(lerp(Math.log(sh.s0), Math.log(sh.s1), ue));
  const tod = todAt(t), bass = aud('low', t), hi = aud('high', t);
  const g = post.grade.material.uniforms;
  g.sat.value = tod.sat; g.warm.value = tod.warm; g.contrast.value = .32; g.amt.value = .38; g.expo.value = EXPO * (1.0 + bass * .05);
  let zAnchor, band;
  const colMix = clamp(u * 1.2 - .1, 0, 1);
  if (MACRO.has(sh.type)) {
    useScene(macro);
    const sub = sh.type === 'kaleido' ? 'kaleido' : sh.sub;
    for (const k in INS) INS[k].g.visible = k === sub;
    const I = INS[sub], rnd = shotRnd(sh);
    // insert colour: hand c0 → c1 mid-shot only for textiles/kaleido (dye shift); jewels keep c0 to the cut, then the next shot inherits
    const cc = sh.type !== 'insert' && colMix > .5 ? sh.c1 : sh.c0;
    const ist = { t: t - sh.t0 + (sh.seed % 100), bass, hi, jig: bass, c0: sh.type === 'insert' ? sh.c0 : cc, bg: BG[cc][0] };
    I.update(u, ist);
    I.g.updateMatrixWorld(true);
    const view = I.view(u, rnd), anchor = I.anchor(u, ist);
    zAnchor = solveCam(view, anchor, p, s);
    const bc = sh.c0;
    backdrop.material.uniforms.a.value.set(BG[bc][0]);
    backdrop.material.uniforms.b.value.set(BG[bc][1]);
    backdrop.material.uniforms.c.value.set('#ffe7b8');
    backdrop.material.uniforms.t.value = t;
    backdrop.position.copy(camera.position);
    key.position.copy(anchor.p).add(VEC(Math.sin(view.yaw + .9) * 6, 7, Math.cos(view.yaw + .9) * 6)); key.target.position.copy(anchor.p); key.target.updateMatrixWorld();
    rim.position.copy(anchor.p).add(VEC(-Math.sin(view.yaw) * 6, 2, -Math.cos(view.yaw) * 6));
    key.intensity = 3.2 + bass * 1.2;
    band = { w: .09, amp: 18, mix: .35 };
    post.dof.aper = anchor.r * 9; post.dof.maxCoc = 26;
    g.sat.value = 1.32;
  } else {
    useScene(court);
    const st = crowdState(t); st.real = !LAPSE(sh.kind);
    const poses = crowdPose(CR.D, st); applyCrowd(CR.M, poses);
    const sc = shotCourt(sh, u, t, st, poses, p, s, tod, bass);
    zAnchor = sc.z; band = sc.band;
  }
  const b = post.dof.band;
  b.y = (p[1] + 1) / 2; b.w = band.w; b.amp = band.amp; b.mix = band.mix; b.tilt = 0; b.pow = 1.25;
  post.dof.focus = zAnchor;
  post.composer.render();
};
function shotCourt(sh, u, t, st, poses, p, s, tod, bass) {
  const cs = courtShot(sh, u, t, st, poses);
  const z = solveCam(cs.view, cs.anchor, p, s);
  // sky, light: the sun is cheated per shot to front-light what the camera sees
  skyU.zen.value.copy(tod.zen); skyU.hor.value.copy(tod.hor); skyU.sunCol.value.copy(tod.sun);
  const el = tod.el * Math.PI / 180, az = cs.view.yaw + .75;
  const sd = VEC(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
  skyU.sunDir.value.copy(sd);
  hemi.color.copy(tod.hs); hemi.groundColor.copy(tod.hg); hemi.intensity = tod.hi;
  sun.color.copy(tod.sun); sun.intensity = tod.si;
  const ext = clamp(cs.anchor.r / s * 1.6, 6, 140);
  const ctr = cs.anchor.p.clone(); ctr.y = 0;
  sun.target.position.copy(ctr); sun.position.copy(ctr).addScaledVector(sd, 160); sun.target.updateMatrixWorld();
  const sc = sun.shadow.camera; sc.left = sc.bottom = -ext; sc.right = sc.top = ext; sc.near = 1; sc.far = 400; sc.updateProjectionMatrix();
  // water, fountain jet, lamps
  C0.landMat.color.set('#2f8a3a').lerp(new THREE.Color('#123a30'), tod.glow);
  C0.water.userData.t.value = t; C0.jet.scale.y = 1.6 + bass * 2.4;
  C0.flames.material.color.setRGB(1, .82, .42).multiplyScalar(.6 + tod.glow * 1.6 + bass * .4);
  // petals fall in the drops and the last act
  const k = sh.kind, petOn = (k === 'drop' || k === 'final' || sh.sub === 'petals_court') ? 1 : (t > 64 ? .35 : 0);
  const pm = new THREE.Matrix4(), tw = st.tw;
  courtPet.D.forEach((d, i) => {
    const on = i / NPET < petOn;
    const y = ((d.h - tw * (1.1 + d.s * .5)) % 14 + 14) % 14;
    pm.makeRotationFromEuler(new THREE.Euler(tw * 2 * d.s + d.w, d.w, Math.sin(tw + d.w))).setPosition(d.x + Math.sin(tw * .6 + d.w) * 1.2, on ? y : -50, d.z);
    courtPet.m.setMatrixAt(i, pm);
  });
  courtPet.m.instanceMatrix.needsUpdate = true;
  lanterns.D.forEach((L, i) => { const lp = lanternPos(L, t); pm.makeScale(1, 1, 1).setPosition(lp ? lp : VEC(0, -80, 0)); lanterns.m.setMatrixAt(i, pm); });
  lanterns.m.instanceMatrix.needsUpdate = true;
  post.dof.aper = cs.anchor.r * (sh.type === 'cu' ? 14 : 6); post.dof.maxCoc = sh.type === 'rise' ? 18 : 26;
  return { z, band: cs.band };
}

// cut events for review tooling
window.EV = SH.map(s => ({ t: s.t0, type: 'cut', shot: s.type, sub: s.sub }));
window.SHOT = t => SH[shotIndexAt(t)];
window.READY = true;
