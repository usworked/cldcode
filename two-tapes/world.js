// The evening wing: a school corridor (lockers both sides, classroom doors) ending in a cross corridor,
// with Room 108 on its far wall. Lighting technique: every fluorescent panel stored in one float DataTexture,
// each fragment sums the nearest 5×5 panels (no occlusion), fog follows local light.
import * as THREE from 'three';
import { mulberry, hash } from '/core/lib.js';
import * as TX from './tex.js';

export const H = 2.75;                 // ceiling height
export const LX = 2.4, LZ = 2.4;       // light grid spacing
export const LOX = 0.0, LOZ = -0.35;   // grid origin: a row on the corridor centre line and one on the cross corridor's
const WT = 0.16;
const LN = 128, LOFF = 64;

// ———————————————— Layout ————————————————  (x east, −z north = down the corridor)
export const CW = 1.5;                 // half width of the main corridor (wall faces at x = ±1.5)
export const XZ0 = -13.0, XZ1 = -16.5; // cross corridor: z from −13.0 to −16.5; Room 108 on its north wall
export const DOOR108 = { x: 0, z: XZ1, w: 0.9, h: 2.1 };
export const NOTICE = { x: -CW + 0.3, z: -10.8, y: 1.30, w: 0.216, h: 0.279 };
export const WALLS = [];
const wx = (z, x0, x1) => WALLS.push({ a: 'x', c: z, s0: Math.min(x0, x1), s1: Math.max(x0, x1) });
const wz = (x, z0, z1) => WALLS.push({ a: 'z', c: x, s0: Math.min(z0, z1), s1: Math.max(z0, z1) });
wx(4.0, -CW, CW);                                       // behind the start
wz(-CW - WT / 2, 4.0, -4.0); wz(-CW - WT / 2, -6.4, XZ0);   // west wall, gap = side corridor
wz(CW + WT / 2, 4.0, XZ0);                               // east wall
wx(-4.0 + WT / 2, -CW, -40); wx(-6.4 - WT / 2, -CW, -40);   // side corridor west
wx(XZ0 + WT / 2, -CW, -44); wx(XZ0 + WT / 2, CW, 44);       // cross corridor, south walls
wx(XZ1 - WT / 2, -44, -10.4); wx(XZ1 - WT / 2, -8.0, 44);   // north wall (a gap into another hall at x≈−9)
wx(-19.6, -10.6, -7.8); wz(-10.5, XZ1, -30); wz(-7.9, XZ1, -30);   // that hall's walls, going into the dark
// side-corridor stubs further out (so the dark has edges)
[[-7.6, -4.0, -2.4], [-13.2, -6.4, -8.0], [-17.9, -4.0, -1.0], [-22.4, -6.4, -9.0]].forEach(([x, a, b]) => wz(x, a, b));
// lockers: [x face, z0, z1, side] (side −1 = west wall, +1 = east wall)
export const LOCKERS = [
  [-1, 3.0, -0.5], [-1, -1.9, -3.7], [-1, -6.7, -12.7],
  [1, 3.0, -2.3], [1, -3.7, -8.3], [1, -9.7, -12.7],
];
// classroom doors: [x, z, facing (+1 = faces +x), number]  (on the cross corridor's north wall: [x, z, 0, num])
export const DOORS = [[-CW, -1.2, 1, '103'], [CW, -3.0, -1, '104'], [CW, -9.0, -1, '106'],
  [-4.8, XZ1, 0, '107'], [4.8, XZ1, 0, '109'], [-14.4, XZ1, 0, '105'], [12.0, XZ1, 0, '111'], [19.2, XZ1, 0, '113']];

// ———————————————— Light grid ————————————————
export const lightData = new Float32Array(LN * LN * 4);
export const lightTex = new THREE.DataTexture(lightData, LN, LN, THREE.RGBAFormat, THREE.FloatType);
lightTex.magFilter = lightTex.minFilter = THREE.NearestFilter;
export const LIGHTS = [];
const zRow = j => LZ * j + LOZ;
{
  const R = mulberry(108);
  const add = (i, j, kind) => {
    const x = LX * i + LOX, z = zRow(j);
    const warm = (R() - .5) * 0.12, green = R() * 0.06;
    const base = kind === 'dead' ? 0 : kind === 'dim' ? 0.1 + R() * 0.12 : 0.85 + R() * 0.25;
    LIGHTS.push({ i, j, x, z, base, col: [0.98 + warm, 1.02 + green, 0.92 - warm * 0.6], kind, ph: R() * 100 });
  };
  for (let j = -6; j <= 1; j++) {             // main corridor, centre line (z from 2.05 to −14.75)
    const z = zRow(j);
    if (z > XZ0) add(0, j, z === zRow(-3) ? 'flicker' : 'ok');
  }
  for (let i = -16; i <= 16; i++) {           // cross corridor: lit near the T, dying off into the dark both ways
    const d = Math.abs(i), r = R();
    add(i, -6, d <= 2 ? 'ok' : d <= 5 ? (r < .2 ? 'dead' : 'ok') : d <= 9 ? (r < .45 ? 'dead' : r < .7 ? 'dim' : 'ok') : (r < .7 ? 'dead' : 'dim'));
  }
  for (let i = -12; i <= -1; i++) {           // side corridor (west), row z = −5.15
    const d = -i, r = R();
    add(i, -2, d <= 2 ? 'ok' : d <= 5 ? (r < .3 ? 'dead' : 'ok') : (r < .65 ? 'dead' : 'dim'));
  }
  for (let j = -12; j <= -7; j++) {           // the hall beyond the gap in the north wall (x ≈ −9.2)
    const r = R(); LIGHTS.push(...[]); add(-4, j, j >= -8 ? (r < .3 ? 'dim' : 'ok') : (r < .6 ? 'dead' : 'dim'));
  }
}
const isAt = (L, x, z) => Math.abs(L.x - x) < .3 && Math.abs(L.z - z) < .3;
// tape: 1 or 2 (tape 2 has one more dead panel). g = global brightness. extra(L, t) → multiplier
export function updateLights(t, tape, g = 1, extra = null) {
  lightData.fill(0);
  for (const L of LIGHTS) {
    let k = L.base;
    if (L.kind === 'flicker') {
      const s = Math.floor(t * 24 + L.ph), h1 = hash(s * 1.7 + L.ph), h2 = hash(Math.floor(t * 1.1 + L.ph));
      k *= h2 < 0.3 ? (h1 < 0.5 ? 0.12 : 0.85) : 1.0;
    }
    if (tape === 2 && isAt(L, 0, zRow(0))) k = 0;          // a year later: the panel at z = −2.75 is dead
    if (extra) k *= extra(L, t);
    const o = ((L.j + LOFF) * LN + (L.i + LOFF)) * 4;
    lightData[o] = L.col[0] * k * g; lightData[o + 1] = L.col[1] * k * g; lightData[o + 2] = L.col[2] * k * g; lightData[o + 3] = 1;
  }
  lightTex.needsUpdate = true;
}

// ———————————————— Shaders ————————————————
export const U = {
  uLights: { value: lightTex }, uAmb: { value: 0.15 }, uI: { value: 2.1 },
  uLampPos: { value: new THREE.Vector3(DOOR108.x, 2.33, DOOR108.z + 0.12) }, uLampI: { value: 0.0 },
  uFogCol: { value: new THREE.Color(0.115, 0.135, 0.095) }, uFogD: { value: 0.036 }, uFogG: { value: 1 },
  uTime: { value: 0 },
};
const VS = `
varying vec3 vW; varying vec3 vN; varying vec2 vUv;
void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vUv = uv;
  gl_Position = projectionMatrix * viewMatrix * w; }`;
const COMMON = `
uniform sampler2D uLights; uniform float uAmb, uI, uLampI, uFogD, uFogG, uTime; uniform vec3 uLampPos, uFogCol;
varying vec3 vW; varying vec3 vN; varying vec2 vUv;
float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float a = .5, s = 0.; for (int k = 0; k < 5; k++){ s += a * vn(p); p = p * 2.03 + 17.1; a *= .5; } return s; }
void lightAt(vec3 P, vec3 N, vec3 V, float shin, out vec3 dif, out vec3 spc, out vec3 amb){
  dif = vec3(0); spc = vec3(0); amb = vec3(0);
  float gi = floor((P.x - ${LOX.toFixed(2)}) / ${LX.toFixed(2)} + .5), gj = floor((P.z - (${LOZ.toFixed(2)})) / ${LZ.toFixed(2)} + .5);
  for (int di = -2; di <= 2; di++) for (int dj = -2; dj <= 2; dj++) {
    float i = gi + float(di), j = gj + float(dj);
    vec4 L = texture2D(uLights, (vec2(i, j) + ${LOFF}.5) / ${LN}.);
    if (L.a < .5) continue;
    vec3 lp = vec3(i * ${LX.toFixed(2)} + ${LOX.toFixed(2)}, ${(H - 0.02).toFixed(2)}, j * ${LZ.toFixed(2)} + (${LOZ.toFixed(2)}));
    vec3 d = lp - P; float d2 = dot(d, d); vec3 l = d * inversesqrt(d2);
    float emit = .3 + .7 * max(l.y, 0.);
    float ndl = max(dot(N, l), 0.);
    dif += L.rgb * ndl * emit / (d2 + .3);
    if (shin > 0.) { vec3 hv = normalize(l + V); spc += L.rgb * pow(max(dot(N, hv), 0.), shin) * emit / (d2 * .35 + .3); }
    vec2 dh = d.xz; amb += L.rgb / (dot(dh, dh) + 3.);
  }
  dif *= uI; spc *= uI; amb *= uAmb;
  if (uLampI > 0.) { vec3 d = uLampPos - P; float d2 = dot(d, d); vec3 l = d * inversesqrt(d2);
    dif += vec3(1., .07, .03) * uLampI * (max(dot(N, l), 0.) * .9 + .05) / (d2 + .12); }
}
vec3 fogA(vec3 c, vec3 P, vec3 a){ float d = length(P - cameraPosition); float f = 1. - exp(-d * uFogD);
  float k = clamp(dot(a, vec3(.333)) / (.2 * uAmb / .15), .12, 1.25); return mix(c, uFogCol * uFogG * k, f); }
vec3 fog(vec3 c, vec3 P){ float d = length(P - cameraPosition); float f = 1. - exp(-d * uFogD); return mix(c, uFogCol * uFogG, f); }
`;
function mat(frag, extraU = {}) { return new THREE.ShaderMaterial({ uniforms: { ...U, ...extraU }, vertexShader: VS, fragmentShader: COMMON + frag }); }

// Painted block wall: world-space mapping, rubber cove base, a few scuffs, the paint a little yellowed near the ceiling
const WALL_FS = `
uniform sampler2D map;
void main(){
  vec3 N = normalize(vN); vec3 V = normalize(cameraPosition - vW);
  float u = abs(N.x) > .5 ? vW.z * sign(N.x) : -vW.x * sign(N.z);
  vec3 alb = texture2D(map, vec2(u / 1.2, vW.y / 1.2)).rgb;
  alb *= .94 + .1 * fbm(vec2(u * .4, vW.y * .3) + 3.);
  alb *= mix(vec3(1.), vec3(.9, .88, .74), smoothstep(${(H - 0.5).toFixed(2)}, ${H.toFixed(2)}, vW.y) * .55);
  float scuff = smoothstep(.72, .8, fbm(vec2(u * 2.2, vW.y * 3.) + 9.)) * smoothstep(1.2, .3, vW.y);
  alb *= 1. - .25 * scuff;
  float tide = smoothstep(.55, .7, fbm(vec2(u * .25, 2.))) * smoothstep(.32, .18, vW.y + .1 * fbm(vec2(u * 1.5, 5.)));
  alb *= mix(vec3(1.), vec3(.8, .78, .62), tide * .5);
  if (vW.y < .11) alb = vec3(.19, .19, .16) * (.9 + .1 * vn(vec2(u * 30., 1.)));
  vec3 d, s, a; lightAt(vW + N * .02, N, V, vW.y < .11 ? 30. : 0., d, s, a);
  vec3 c = alb * (d + a) + s * .04;
  gl_FragColor = vec4(fogA(c, vW, a), 1.);
}`;
// Lockers: front faces textured (one locker per 0.38 m), tops and ends plain
const LOCKER_FS = `
uniform sampler2D map;
void main(){
  vec3 N = normalize(vN); vec3 V = normalize(cameraPosition - vW);
  vec3 alb = vec3(.43, .5, .4);
  float shin = 25.;
  if (abs(N.x) > .5 && vW.y > .1 && vW.y < 1.9) {
    float u = vW.z * sign(N.x);
    alb = texture2D(map, vec2(u / .38, (vW.y - .1) / 1.8)).rgb;
    float dent = smoothstep(.78, .86, fbm(vec2(u * 1.7, vW.y * 2.3) + 4.));
    alb *= 1. - .18 * dent;
  } else if (vW.y <= .1) { alb = vec3(.16, .17, .14); shin = 0.; }
  vec3 d, s, a; lightAt(vW + N * .02, N, V, shin, d, s, a);
  vec3 c = alb * (d + a) + s * .05;
  gl_FragColor = vec4(fogA(c, vW, a), 1.);
}`;
// Polished linoleum: tiles, wax swirls, long glossy streaks of every panel
const FLOOR_FS = `
uniform sampler2D map;
void main(){
  vec3 N = vec3(0, 1, 0); vec3 V = normalize(cameraPosition - vW);
  vec3 alb = texture2D(map, vW.xz / 1.2).rgb;
  alb *= .92 + .14 * vn(vW.xz * 1.1);
  float wax = fbm(vW.xz * .7 + 2.);
  alb *= 1. - .1 * smoothstep(.55, .75, fbm(vW.xz * 1.9 + 8.));
  float edge = smoothstep(.9, 1.45, abs(vW.x)) * step(vW.z, ${XZ0.toFixed(1)}) * 0. + smoothstep(1.05, 1.45, abs(vW.x)) * step(${XZ0.toFixed(1)}, vW.z);
  alb *= 1. - .15 * edge;                                      // grimier along the lockers
  vec3 d, s, a; lightAt(vW, N, V, 90., d, s, a);
  vec3 c = alb * (d + a * .7) + s * (.09 + .07 * wax) * vec3(.95, 1., .9);
  gl_FragColor = vec4(fogA(c, vW, a), 1.);
}`;
const CEIL_FS = `
uniform sampler2D map;
void main(){
  vec3 N = vec3(0, -1, 0); vec3 V = normalize(cameraPosition - vW);
  vec2 q = vec2((vW.x + .3) / 1.2, (vW.z - .25) / 1.2);
  vec3 alb = texture2D(map, q).rgb;
  vec2 tile = floor(vec2((vW.x + .3) / .6, (vW.z - .25) / .6));
  vec2 f0 = fract(vec2((vW.x + .3) / .6, (vW.z - .25) / .6));
  float hs = h21(tile), kind = h21(tile + 71.);
  alb *= .95 + .07 * hs;
  bool inner = f0.x > .03 && f0.x < .97 && f0.y > .03 && f0.y < .97;
  bool missing = kind > .993 && inner, yell = kind > .95 && kind <= .993;
  if (yell) alb *= mix(vec3(.93, .9, .74), vec3(.8, .74, .5), smoothstep(.15, .5, length(f0 - .5)));
  vec3 d, s, a; lightAt(vW - vec3(0, .05, 0), N, V, 0., d, s, a);
  vec3 c = alb * (d * .55 + a * 1.05);
  if (missing) c = vec3(.01) * (1. + 2. * smoothstep(.3, .0, min(min(f0.x, 1. - f0.x), min(f0.y, 1. - f0.y))));
  gl_FragColor = vec4(fogA(c, vW, a), 1.);
}`;
const TROF_FS = `
uniform sampler2D map; uniform float uEmit;
void main(){
  vec2 cell = vec2(floor((vW.x - ${LOX.toFixed(2)}) / ${LX.toFixed(2)} + .5), floor((vW.z - (${LOZ.toFixed(2)})) / ${LZ.toFixed(2)} + .5));
  vec4 L = texture2D(uLights, (cell + ${LOFF}.5) / ${LN}.);
  vec3 tx = texture2D(map, vUv).rgb;
  float glow = smoothstep(.75, .95, dot(tx, vec3(.33)));
  vec3 c = mix(tx * .25 * (L.rgb * .3 + .05), tx * L.rgb * uEmit, glow);
  gl_FragColor = vec4(fog(c, vW), 1.);
}`;
const PAINT_FS = `
uniform sampler2D map; uniform vec3 color; uniform float useMap, shin, spec, emit, alphaTest;
void main(){
  vec3 N = normalize(vN); if (!gl_FrontFacing) N = -N; vec3 V = normalize(cameraPosition - vW);
  vec4 tx = useMap > .5 ? texture2D(map, vUv) : vec4(1.);
  vec3 alb = color * tx.rgb;
  vec3 d, s, a; lightAt(vW + N * .02, N, V, shin, d, s, a);
  vec3 c = alb * (d + a) + s * spec + alb * emit;
  gl_FragColor = vec4(fogA(c, vW, a), 1.);
}`;
export function paint(o = {}) {
  return mat(PAINT_FS, {
    map: { value: o.map || null }, color: { value: new THREE.Color(o.color ?? '#ffffff') }, useMap: { value: o.map ? 1 : 0 },
    shin: { value: o.shin ?? 0 }, spec: { value: o.spec ?? 0 }, emit: { value: o.emit ?? 0 }, alphaTest: { value: 0 },
  });
}

// ———————————————— Geometry ————————————————
function boxInto(pos, nor, uv, x0, y0, z0, x1, y1, z1) {
  const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  const ni = g.toNonIndexed();
  pos.push(...ni.attributes.position.array); nor.push(...ni.attributes.normal.array); uv.push(...ni.attributes.uv.array);
}
function merged(pos, nor, uv) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

export function buildWorld(scene) {
  const T = { wall: TX.blockWall(), lino: TX.lino(), ceil: TX.ceiling(), trof: TX.troffer(), locker: TX.locker() };
  const P = [], N = [], UV = [];
  for (const w of WALLS) {
    if (w.a === 'x') boxInto(P, N, UV, w.s0, 0, w.c - WT / 2, w.s1, H, w.c + WT / 2);
    else boxInto(P, N, UV, w.c - WT / 2, 0, w.s0, w.c + WT / 2, H, w.s1);
  }
  scene.add(new THREE.Mesh(merged(P, N, UV), mat(WALL_FS, { map: { value: T.wall } })));
  // lockers
  const lp = [], ln = [], lu = [];
  for (const [s, z0, z1] of LOCKERS) {
    const xf = s * CW, xi = s * (CW - 0.3);
    boxInto(lp, ln, lu, Math.min(xf, xi), 0, Math.min(z0, z1), Math.max(xf, xi), 1.9, Math.max(z0, z1));
  }
  scene.add(new THREE.Mesh(merged(lp, ln, lu), mat(LOCKER_FS, { map: { value: T.locker } })));
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), mat(FLOOR_FS, { map: { value: T.lino } }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, -20); scene.add(floor);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), mat(CEIL_FS, { map: { value: T.ceil } }));
  ceil.rotation.x = Math.PI / 2; ceil.position.set(0, H, -20); scene.add(ceil);
  const tp = [], tn = [], tu = [];
  for (const L of LIGHTS) {
    // panels run along the corridor (1.2 m in z) in the main corridor, across it in the cross corridor
    const along = L.z > XZ0 && Math.abs(L.x) < 1 || L.x < -8 && L.x > -11 && L.z < XZ1;
    const hx = along ? .3 : .6, hz = along ? .6 : .3, x0 = L.x - hx, x1 = L.x + hx, z0 = L.z - hz, z1 = L.z + hz, y = H - .004;
    tp.push(x0, y, z0, x1, y, z0, x1, y, z1, x0, y, z0, x1, y, z1, x0, y, z1);
    for (let k = 0; k < 6; k++) tn.push(0, -1, 0);
    if (along) tu.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1); else tu.push(0, 0, 0, 1, 1, 1, 0, 0, 1, 1, 1, 0);
  }
  const trofMat = mat(TROF_FS, { map: { value: T.trof }, uEmit: { value: 4.6 } });
  scene.add(new THREE.Mesh(merged(tp, tn, tu), trofMat));
  return { trofMat, T };
}

// Props: classroom doors and plates, Room 108 with its lamp, the notice (and tape 2's sticky notes), the question/answer notes
export function buildProps(scene) {
  const out = {};
  const trim = paint({ color: '#4f5a45', shin: 25, spec: .05 });
  function doorAt(x, z, face, num, seed) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = face === 1 ? Math.PI / 2 : face === -1 ? -Math.PI / 2 : 0;   // local +z = into the corridor
    const d = new THREE.Mesh(new THREE.PlaneGeometry(.9, 2.1), paint({ map: TX.door({ seed, glass: true }), shin: 30, spec: .05 }));
    d.position.set(0, 1.05, .006); g.add(d);
    for (const sx of [-1, 1]) { const j = new THREE.Mesh(new THREE.BoxGeometry(.07, 2.16, .04), trim); j.position.set(sx * .485, 1.08, .02); g.add(j); }
    const hd = new THREE.Mesh(new THREE.BoxGeometry(1.04, .07, .04), trim); hd.position.set(0, 2.135, .02); g.add(hd);
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(.16, .08), paint({ map: TX.plate(num) })); pl.position.set(.68, 1.62, .004); g.add(pl);
    scene.add(g); return g;
  }
  DOORS.forEach(([x, z, f, n], k) => {
    const off = f === 0 ? .005 : 0;
    doorAt(f === 1 ? x + .001 : f === -1 ? x - .001 : x, f === 0 ? z + off : z, f, n, 10 + k);
  });
  out.door108 = doorAt(DOOR108.x, DOOR108.z + .005, 0, '108', 7);
  // IN SESSION lamp above Room 108
  {
    const g = new THREE.Group(); g.position.set(DOOR108.x, 2.33, DOOR108.z + .005);
    const box = new THREE.Mesh(new THREE.BoxGeometry(.42, .14, .09), paint({ color: '#cfcfc2', shin: 20, spec: .1 })); box.position.z = .045;
    out.lampMat = paint({ map: TX.lampFace(), color: '#ffffff', emit: 9 });
    const face = new THREE.Mesh(new THREE.PlaneGeometry(.38, .11), out.lampMat); face.position.z = .0905;
    g.add(box, face); scene.add(g);
  }
  // The rules notice, taped to a locker door on the west side (facing +x)
  {
    const g = new THREE.Group(); g.position.set(NOTICE.x + .002, 0, NOTICE.z); g.rotation.y = Math.PI / 2;
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(NOTICE.w, NOTICE.h), paint({ map: TX.notice() })); sheet.position.set(0, NOTICE.y, .001); sheet.rotation.z = .012;
    g.add(sheet);
    for (const [px, py, r] of [[-.09, NOTICE.y + .135, .5], [.09, NOTICE.y + .138, -.4], [-.092, NOTICE.y - .133, -.5], [.094, NOTICE.y - .136, .6]]) {
      const tape = new THREE.Mesh(new THREE.PlaneGeometry(.05, .017), paint({ color: '#dcd3a4', spec: .02 })); tape.position.set(px, py, .003); tape.rotation.z = r; g.add(tape);
    }
    // tape 2: sticky notes beside each rule (to the right of the sheet as seen from the corridor)
    const notes = [[['you stopped', 'running', 'in March'], 84, .168, 1.392], [['you wrote', 'a lot'], 100, .184, 1.302], [['true.', 'you make', 'them.'], 88, .164, 1.212]];
    out.notes2 = new THREE.Group();
    notes.forEach(([ln, big, nx, ny], i) => {
      const n = new THREE.Mesh(new THREE.PlaneGeometry(.08, .08), paint({ map: TX.sticky(ln, { seed: 40 + i, big, tilt: (i - 1) * .04 }) }));
      n.position.set(nx, ny, .004 + i * .0005); n.rotation.z = (i - 1) * -.05 + .02; out.notes2.add(n);
    });
    g.add(out.notes2); scene.add(g); out.notice = g;
  }
  // On Room 108's door: the question (both tapes) and the answer (tape 2)
  {
    const g = new THREE.Group(); g.position.set(DOOR108.x, 0, DOOR108.z + .012);
    out.qNote = new THREE.Mesh(new THREE.PlaneGeometry(.127, .127), paint({ map: TX.sticky(['What am I', 'supposed to do', 'with my life?'], { seed: 3, big: 80, tilt: -.03 }) }));
    out.qNote.position.set(.17, 1.50, 0); out.qNote.rotation.z = .03;
    out.aNote = new THREE.Mesh(new THREE.PlaneGeometry(.127, .127), paint({ map: TX.sticky(["You've been", 'answering it', 'all year.', "(you won't remember", 'writing this)'], { seed: 4, big: 66, tilt: .02 }) }));
    out.aNote.position.set(.165, 1.355, .001); out.aNote.rotation.z = -.02;
    g.add(out.qNote, out.aNote); scene.add(g);
  }
  return out;
}
