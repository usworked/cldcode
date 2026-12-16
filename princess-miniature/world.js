// The palace court (marble dance floor with inlay, lotus fountain, arcades, cypress gardens, diyas)
// and the crowd of princesses (instanced, gradient-silk shader, flaring skirts).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mulberry, clamp, lerp, ss } from '/core/lib.js';

// —— palette: [hem colour, waist colour] per costume; anchor colour = hem ——
export const PAL = [
  ['#e8157c', '#ff8a3a'],   // rani pink → marigold
  ['#ff8a12', '#e3155e'],   // saffron → magenta
  ['#0fa36a', '#0a5fa0'],   // emerald → peacock
  ['#0a86b4', '#1bc4a0'],   // peacock blue → jade
  ['#e9301a', '#ffb21e'],   // vermilion → turmeric
  ['#4a2fc0', '#d6248a'],   // indigo → fuchsia
  ['#f5c518', '#ff5a1e'],   // turmeric → saffron red
];
export const GOLD = new THREE.Color('#e0a83a');
const C = h => new THREE.Color(h);

// —— gradient shader injected into MeshStandardMaterial ——
// local Y gradient from aColA (y=y0) to aColB (y=y1), gold zari bands, velvet sheen rim, optional skirt flare
export function gradMat(o = {}) {
  const m = new THREE.MeshStandardMaterial({ roughness: o.rough ?? .55, metalness: 0, envMapIntensity: o.env ?? .7, transparent: !!o.transparent, opacity: o.opacity ?? 1, side: o.side ?? THREE.FrontSide });
  m.userData.u = { y0: { value: o.y0 ?? 0 }, y1: { value: o.y1 ?? 1 }, sheen: { value: o.sheen ?? .5 }, bands: { value: o.bands ?? 0 }, flareOn: { value: o.flare ? 1 : 0 }, emis: { value: o.emis ?? 0 } };
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, m.userData.u);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
        attribute vec3 aColA; attribute vec3 aColB; attribute float aFlare; attribute float aSpin;
        uniform float y0, y1, flareOn; varying float vG; varying vec3 vA; varying vec3 vB; varying vec3 vVN; varying vec3 vVP; varying float vAng;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vG = clamp((position.y - y0) / (y1 - y0), 0., 1.); vA = aColA; vB = aColB;
        vAng = atan(position.z, position.x);
        if (flareOn > .5) {
          float k = pow(1. - vG, 1.6);
          float wave = sin(vAng * 9. + aSpin * 3.) * .5 + .5;
          float grow = 1. + aFlare * k * (.8 + .3 * wave);
          transformed.xz *= grow;
          transformed.y += aFlare * k * (.32 + .1 * wave) * 1.;
        }`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        vVP = -mvPosition.xyz;`)
      .replace('#include <defaultnormal_vertex>', `#include <defaultnormal_vertex>
        vVN = normalize(transformedNormal);`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform float sheen, bands, emis; varying float vG; varying vec3 vA; varying vec3 vB; varying vec3 vVN; varying vec3 vVP; varying float vAng;
        float zari(float g){ float b = 0.;
          b += smoothstep(.0, .012, g - .035) * (1. - smoothstep(.0, .012, g - .085));
          b += smoothstep(.0, .008, g - .15) * (1. - smoothstep(.0, .008, g - .17));
          b += smoothstep(.0, .008, g - .965); return clamp(b, 0., 1.); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 gcol = mix(vA, vB, smoothstep(0., 1., vG));
        float zb = bands > .5 ? zari(vG) : 0.;
        float butis = bands > .5 ? step(.92, sin(vAng * 18.) * sin(vG * 60.)) * step(.2, vG) * step(vG, .9) : 0.;
        zb = max(zb, butis);
        diffuseColor.rgb *= mix(gcol, vec3(.88, .62, .2), zb);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, .28, zb);`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
        metalnessFactor = mix(metalnessFactor, 1., zb);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float fr = pow(1. - abs(dot(normalize(vVN), normalize(vVP))), 2.2);
        totalEmissiveRadiance += mix(gcol, vec3(1., .85, .6), .35) * fr * sheen * .55 + gcol * emis;`);
  };
  m.customProgramCacheKey = () => 'grad' + (o.flare ? 'f' : '') + (o.bands ? 'b' : '');
  return m;
}
function instAttrs(geo, n) {
  geo.setAttribute('aColA', new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3));
  geo.setAttribute('aColB', new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3));
  geo.setAttribute('aFlare', new THREE.InstancedBufferAttribute(new Float32Array(n), 1));
  geo.setAttribute('aSpin', new THREE.InstancedBufferAttribute(new Float32Array(n), 1));
  return geo;
}
export function setGrad(mesh, i, a, b) {
  const g = mesh.geometry; g.attributes.aColA.setXYZ(i, a.r, a.g, a.b); g.attributes.aColB.setXYZ(i, b.r, b.g, b.b);
  g.attributes.aColA.needsUpdate = g.attributes.aColB.needsUpdate = true;
}

// —— court ——
export const R_FLOOR = 36;
export function buildCourt(scene) {
  const G = new THREE.Group(); scene.add(G);
  // floor: marble with pietra-dura inlay (procedural, world xz)
  const floorMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .32, metalness: 0, envMapIntensity: .6 });
  floorMat.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = (modelMatrix * vec4(position,1.)).xz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec2 vW;
      float ring(float r, float a, float w){ return 1. - smoothstep(w*.5, w*.5 + .06, abs(r - a)); }
      float hsh(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      vec2 p = vW; float r = length(p), a = atan(p.y, p.x);
      vec3 marble = vec3(.97, .93, .86);
      float vein = sin(p.x * .7 + sin(p.y * .9) * 2. + sin((p.x + p.y) * 2.7) * .4); marble -= vec3(.05, .05, .045) * smoothstep(.93, 1., vein);
      vec3 lapis = vec3(.07, .16, .55), carn = vec3(.78, .12, .14), mala = vec3(.04, .45, .3), gold = vec3(.86, .6, .2), rose = vec3(.95, .45, .58);
      vec3 col = marble; float met = 0.;
      if (r < ${R_FLOOR}.) {
        float n = 16.; float sa = mod(a + 3.14159 / n, 6.28318 / n) - 3.14159 / n; float k = cos(sa * n * .5);
        float n2 = 32.; float sb = mod(a, 6.28318 / n2) - 3.14159 / n2; float k2 = cos(sb * n2 * .5);
        float petal = step(r, 3.2 + 5.6 * pow(k, 1.4)) * step(2.6, r);
        float petIn = step(r, 3.4 + 4.4 * pow(k, 1.8)) * step(2.6, r);
        float alt = step(.5, fract((a + 3.14159 / n) / 6.28318 * n * .5));
        col = mix(col, mix(rose, vec3(1., .55, .12), alt), petal);
        col = mix(col, vec3(1., .86, .7), petIn * .55);
        col = mix(col, lapis, step(9.3, r) * step(r, 10.3));
        float star = step(r, 10.3 + 3.8 * pow(k2, 5.)) * step(10.3, r);
        col = mix(col, mala, star);
        col = mix(col, carn, step(14.5, r) * step(r, 15.3));
        col = mix(col, lapis, step(30.2, r) * step(r, 31.4));
        float dia = step(abs(fract(a / 6.28318 * 96.) - .5) * 2.4 + abs(r - 30.8) * 1.6, 1.);
        col = mix(col, vec3(1., .78, .3), dia);
        float chev = step(33.2, r) * step(r, 35.6);
        float cv = step(.5, fract(a / 6.28318 * 64. + (r - 33.) * .35));
        col = mix(col, mix(carn, vec3(1., .6, .1), cv), chev);
        float gl = ring(r, 2.6, .3) + ring(r, 9.3, .14) + ring(r, 10.3, .14) + ring(r, 14.5, .12) + ring(r, 15.3, .12) + ring(r, 30.2, .12) + ring(r, 31.4, .12) + ring(r, 33.2, .14) + ring(r, 35.6, .2)
          + (1. - smoothstep(.0, .06, abs(r - 3.2 - 5.6 * pow(k, 1.4)))) * step(2.6, r) * step(r, 9.)
          + (ring(r, 5.6, .05) + ring(r, 9.2, .05) + ring(r, 12.8, .05) + ring(r, 16.4, .05) + ring(r, 20.2, .05) + ring(r, 24., .05) + ring(r, 27.8, .05)) * step(15.3, r) * .7;
        gl = clamp(gl, 0., 1.);
        col = mix(col, gold, gl); met = gl;
        col = mix(col, gold * 1.1, step(r, 2.6));  met = max(met, step(r, 2.6));
      } else {
        vec2 c = fract(p / 8.) - .5;
        col = vec3(.96, .8, .74);
        float gr = 1. - smoothstep(.0, .02, min(abs(c.x), abs(c.y)));
        col = mix(col, vec3(.85, .55, .5), gr * .6);
        float d = abs(c.x) + abs(c.y); col = mix(col, vec3(.98, .92, .84), step(d, .18));
      }
      diffuseColor.rgb *= col; vMet = met;`)
      .replace('#include <common>', '#include <common>\nfloat vMet;')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = vMet * .9; roughnessFactor = mix(roughnessFactor, .25, vMet);');
  };
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(130, 130).rotateX(-Math.PI / 2), floorMat); floor.receiveShadow = true; G.add(floor);
  // the land beyond the walls (gardens): a big saturated plane, plus a raised dais step around the floor
  const landMat = new THREE.MeshStandardMaterial({ color: '#3f8f3a', roughness: .9 });
  const land = new THREE.Mesh(new THREE.PlaneGeometry(30000, 30000).rotateX(-Math.PI / 2), landMat);
  land.position.y = -.6; land.receiveShadow = true; G.add(land);
  const sand = new THREE.MeshStandardMaterial({ color: '#f2c9a0', roughness: .7 });
  const pinkStone = new THREE.MeshStandardMaterial({ color: '#f2a2a8', roughness: .6 });
  const white = new THREE.MeshStandardMaterial({ color: '#fbf3e8', roughness: .45 });
  const goldM = new THREE.MeshStandardMaterial({ color: GOLD, roughness: .3, metalness: 1 });
  const step = new THREE.Mesh(new THREE.CylinderGeometry(R_FLOOR + 1.2, R_FLOOR + 1.6, .5, 96), white); step.position.y = -.28; step.receiveShadow = true; G.add(step);
  // arcade around a square at ±60: columns + cusped arches + parapet + chhatris
  const S = 60, colGeo = [], archGeo = [], domeGeo = [], wallGeo = [];
  for (let side = 0; side < 4; side++) {
    for (let k = -14; k <= 14; k++) {
      const u = k * 4.2, rot = side * Math.PI / 2;
      const pos = new THREE.Vector3(u, 0, -S).applyAxisAngle(new THREE.Vector3(0, 1, 0), rot);
      const c = new THREE.CylinderGeometry(.38, .46, 6, 10).translate(pos.x, 3, pos.z); colGeo.push(c);
      if (k < 14) {
        const mid = new THREE.Vector3(u + 2.1, 0, -S).applyAxisAngle(new THREE.Vector3(0, 1, 0), rot);
        const a = new THREE.TorusGeometry(2.1, .3, 6, 14, Math.PI).rotateY(rot).translate(mid.x, 6, mid.z); archGeo.push(a);
        for (let q = 0; q < 3; q++) {   // cusps
          const ang = Math.PI * (q + 1) / 4, cp = new THREE.Vector3(Math.cos(ang) * 1.75, 6 + Math.sin(ang) * 1.75, 0);
          const cg = new THREE.SphereGeometry(.42, 8, 6).translate(cp.x, cp.y, 0).rotateY(rot).translate(mid.x, 0, mid.z); archGeo.push(cg);
        }
      }
    }
    const rot = side * Math.PI / 2;
    const w = new THREE.BoxGeometry(122, 3.2, 3).translate(0, 9.2, -S).rotateY(rot); wallGeo.push(w);
    const back = new THREE.BoxGeometry(122, 10.8, 1).translate(0, 5.4, -S - 4).rotateY(rot); wallGeo.push(back);
    // gateway pavilion with onion dome
    const gp = new THREE.Vector3(0, 0, -S - 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), rot);
    wallGeo.push(new THREE.BoxGeometry(14, 15, 7).rotateY(rot).translate(gp.x, 7.5, gp.z));
    const onion = new THREE.LatheGeometry([...Array(16)].map((_, i) => { const v = i / 15; return new THREE.Vector2(Math.max(.02, 5.2 * Math.sin(Math.PI * Math.pow(v, .8)) * (1 - v * .55)), v * 9); }), 24);
    domeGeo.push(onion.clone().translate(gp.x, 15, gp.z));
    // corner chhatris
    const cp = new THREE.Vector3(S, 0, -S).applyAxisAngle(new THREE.Vector3(0, 1, 0), rot);
    for (let q = 0; q < 4; q++) { const ox = (q & 1 ? 1.6 : -1.6), oz = (q & 2 ? 1.6 : -1.6); colGeo.push(new THREE.CylinderGeometry(.25, .25, 3.4, 8).translate(cp.x + ox, 12.5, cp.z + oz)); }
    domeGeo.push(onion.clone().scale(.48, .5, .48).translate(cp.x, 14.2, cp.z));
    wallGeo.push(new THREE.BoxGeometry(5, .6, 5).translate(cp.x, 14.2, cp.z));
  }
  const cols = new THREE.Mesh(mergeGeometries(colGeo), white); cols.castShadow = cols.receiveShadow = true; G.add(cols);
  const arches = new THREE.Mesh(mergeGeometries(archGeo.map(g => g.index ? g.toNonIndexed() : g)), pinkStone); arches.castShadow = true; G.add(arches);
  const walls = new THREE.Mesh(mergeGeometries(wallGeo), sand); walls.castShadow = walls.receiveShadow = true; G.add(walls);
  const domes = new THREE.Mesh(mergeGeometries(domeGeo), white); domes.castShadow = true; G.add(domes);
  // finials
  // channels (char bagh) beyond the floor, with turquoise water and cypresses
  const water = waterMat();
  const chG = [], cyG = [];
  for (let side = 0; side < 4; side++) {
    const rot = side * Math.PI / 4 * 2 + Math.PI / 4;
    chG.push(new THREE.PlaneGeometry(2.6, 20).rotateX(-Math.PI / 2).translate(0, .03, -(R_FLOOR + 12)).rotateY(rot));
    for (let k = 0; k < 4; k++) for (const sx of [-2.6, 2.6]) {
      const p = new THREE.Vector3(sx, 0, -(R_FLOOR + 4.5 + k * 4.6)).applyAxisAngle(new THREE.Vector3(0, 1, 0), rot);
      cyG.push(new THREE.ConeGeometry(.9, 5.6, 10).translate(p.x, 2.8, p.z));
    }
  }
  const ch = new THREE.Mesh(mergeGeometries(chG), water); G.add(ch);
  const cy = new THREE.Mesh(mergeGeometries(cyG), new THREE.MeshStandardMaterial({ color: '#0b7a3a', roughness: .8 })); cy.castShadow = true; G.add(cy);
  // lotus fountain
  const fount = new THREE.Group(); G.add(fount);
  const basin = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [3.9, 0], [4.1, .25], [4.15, .6], [3.85, .62], [3.7, .3], [0, .3]].map(p => new THREE.Vector2(p[0], p[1])), 64), white);
  basin.castShadow = basin.receiveShadow = true; fount.add(basin);
  const pool = new THREE.Mesh(new THREE.CircleGeometry(3.72, 64).rotateX(-Math.PI / 2), water); pool.position.y = .42; fount.add(pool);
  const petGeo = new THREE.SphereGeometry(1, 14, 8).scale(.45, .18, 1.3).translate(0, 0, 1.2).rotateX(-.55);
  const petals = new THREE.InstancedMesh(petGeo, new THREE.MeshStandardMaterial({ color: '#ff6aa0', roughness: .4, emissive: '#601030' }), 16);
  for (let i = 0; i < 16; i++) { const m = new THREE.Matrix4().makeRotationY(i / 16 * Math.PI * 2 + (i % 2) * .2).setPosition(0, .55 + (i % 2) * .25, 0); m.multiply(new THREE.Matrix4().makeScale(i % 2 ? .8 : 1.1, 1, i % 2 ? .8 : 1.1)); petals.setMatrixAt(i, m); }
  petals.castShadow = true; fount.add(petals);
  const jet = new THREE.Mesh(new THREE.CylinderGeometry(.06, .22, 1, 12, 1, true).translate(0, .5, 0), new THREE.MeshBasicMaterial({ color: '#dffcff', transparent: true, opacity: .75 })); fount.add(jet);
  const gb = new THREE.Mesh(new THREE.SphereGeometry(.38, 20, 12), goldM); gb.position.y = 1.15; fount.add(gb);
  // diyas around the floor edge
  const ND = 120, dGeo = new THREE.LatheGeometry([[0, 0], [.22, .02], [.3, .12], [.26, .14], [0, .1]].map(p => new THREE.Vector2(p[0], p[1])), 12);
  const diyas = new THREE.InstancedMesh(dGeo, new THREE.MeshStandardMaterial({ color: '#b5502a', roughness: .8 }), ND);
  const flames = new THREE.InstancedMesh(new THREE.SphereGeometry(.09, 8, 6).scale(1, 1.9, 1), new THREE.MeshBasicMaterial({ color: '#ffd26a' }), ND);
  for (let i = 0; i < ND; i++) {
    const a = i / ND * Math.PI * 2, r = R_FLOOR + .8;
    const m = new THREE.Matrix4().setPosition(Math.cos(a) * r, 0, Math.sin(a) * r); diyas.setMatrixAt(i, m);
    flames.setMatrixAt(i, new THREE.Matrix4().setPosition(Math.cos(a) * r, .3, Math.sin(a) * r));
  }
  G.add(diyas); G.add(flames);
  return { G, jet, pool, water, flames, fount, landMat };
}
export function waterMat() {
  const m = new THREE.MeshStandardMaterial({ color: '#2fd6d0', roughness: .08, metalness: .1, envMapIntensity: 1.2 });
  m.userData.t = { value: 0 };
  m.onBeforeCompile = sh => {
    sh.uniforms.wt = m.userData.t;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = (modelMatrix * vec4(position,1.)).xz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vW; uniform float wt;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        float r = length(vW); vec2 g = vec2(sin(r * 7. - wt * 5.) * .18, cos(vW.x * 3. + wt * 2.) * .08 + sin(vW.y * 2.3 - wt * 1.7) * .08);
        normal = normalize(normal + vec3(g.x * vW.x / max(r, .1), 0., g.y));`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        diffuseColor.rgb = mix(vec3(.05, .62, .72), vec3(.4, .95, .9), .5 + .5 * sin(length(vW) * 3. - wt * 4.));`);
  };
  return m;
}

// —— crowd ——
export const RINGS = [5.6, 9.2, 12.8, 16.4, 20.2, 24.0, 27.8];
export const RING_N = [6, 10, 14, 18, 22, 26, 30];
export const N = RING_N.reduce((a, b) => a + b, 0);   // 126
export const HSCALE = 1.25;   // princesses made larger than life so they read
export function buildCrowd(scene) {
  const rnd = mulberry(11);
  const skirtGeo = instAttrs(new THREE.LatheGeometry([...Array(18)].map((_, i) => { const v = i / 17; return new THREE.Vector2(.18 + .5 * Math.pow(1 - v, 1.35), v * .95); }), 40), N);
  const torsoGeo = instAttrs(new THREE.LatheGeometry([[0.0, .94], [.18, .95], [.2, 1.12], [.17, 1.28], [.2, 1.42], [.08, 1.5], [0, 1.5]].map(p => new THREE.Vector2(p[0], p[1])), 20), N);
  const headGeo = new THREE.SphereGeometry(.13, 18, 14).scale(1, 1.12, 1).translate(0, 1.66, 0);
  const hairGeo = new THREE.SphereGeometry(.14, 16, 10, 0, Math.PI * 2, 0, Math.PI * .55).translate(0, 1.69, -.015);
  const crownGeo = mergeGeometries([new THREE.CylinderGeometry(.11, .1, .07, 14, 1, true).translate(0, 1.8, 0),
    ...[...Array(7)].map((_, i) => new THREE.ConeGeometry(.025, .09, 5).translate(Math.cos(i / 7 * 6.283) * .105, 1.87, Math.sin(i / 7 * 6.283) * .105))]);
  const veilGeo = instAttrs(new THREE.LatheGeometry([[.16, 1.83], [.21, 1.7], [.3, 1.45], [.36, 1.2], [.4, 1.02]].map(p => new THREE.Vector2(p[0], p[1])), 24, Math.PI * .25, Math.PI * 1.5), N);
  const armGeo = new THREE.CapsuleGeometry(.055, .48, 4, 8).translate(0, -.29, 0);
  const skinMat = new THREE.MeshStandardMaterial({ roughness: .55 });
  const M = {
    skirt: new THREE.InstancedMesh(skirtGeo, gradMat({ y0: 0, y1: .95, flare: true, bands: true, sheen: .6, side: THREE.DoubleSide }), N),
    torso: new THREE.InstancedMesh(torsoGeo, gradMat({ y0: .94, y1: 1.5, bands: false, sheen: .5 }), N),
    veil: new THREE.InstancedMesh(veilGeo, gradMat({ y0: 1.02, y1: 1.83, sheen: .9, transparent: true, opacity: .55, side: THREE.DoubleSide }), N),
    head: new THREE.InstancedMesh(headGeo, skinMat, N),
    hair: new THREE.InstancedMesh(hairGeo, new THREE.MeshStandardMaterial({ color: '#1a0f12', roughness: .45 }), N),
    crown: new THREE.InstancedMesh(crownGeo, new THREE.MeshStandardMaterial({ color: GOLD, roughness: .25, metalness: 1 }), N),
    armL: new THREE.InstancedMesh(armGeo, skinMat, N),
    armR: new THREE.InstancedMesh(armGeo, skinMat, N),
  };
  const G = new THREE.Group(); scene.add(G);
  for (const k in M) { M[k].castShadow = true; M[k].receiveShadow = k !== 'veil'; M[k].frustumCulled = false; G.add(M[k]); M[k].instanceMatrix.setUsage(THREE.DynamicDrawUsage); }
  M.veil.castShadow = false;
  const SKIN = ['#8d5a3b', '#a8714b', '#c48d64', '#6e4329', '#b97c55', '#d6a07a'].map(C);
  const D = [];
  let idx = 0;
  for (let r = 0; r < RINGS.length; r++) for (let j = 0; j < RING_N[r]; j++) {
    const col = r % PAL.length;
    D.push({ i: idx, ring: r, j, col, ang0: j / RING_N[r] * Math.PI * 2 + r * .3,
      sx: (rnd() * 2 - 1) * 30, sz: (rnd() * 2 - 1) * 30, wph: rnd() * 6.28, wsp: .3 + rnd() * .5, h: .94 + rnd() * .1,
      spinDir: (r % 2 ? -1 : 1), spinPh: rnd() * 6.28, arr: rnd() });
    const pa = PAL[col]; setGrad(M.skirt, idx, C(pa[0]), C(pa[1])); setGrad(M.torso, idx, C(pa[1]), C(pa[0]).lerp(C('#ffffff'), .1));
    const vc = C(PAL[(col + 3) % PAL.length][1]); setGrad(M.veil, idx, C(pa[1]).lerp(C('#ffe6b0'), .3), vc);
    M.head.setColorAt(idx, SKIN[idx % SKIN.length]); M.armL.setColorAt(idx, SKIN[idx % SKIN.length]); M.armR.setColorAt(idx, SKIN[idx % SKIN.length]);
    idx++;
  }
  // arrival order: the intro has a few, the court fills up through the groove
  const order = D.map(d => d.i).sort((a, b) => D[a].arr - D[b].arr);
  order.forEach((id, k) => D[id].rank = k);
  return { M, D, G };
}

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _p = new THREE.Vector3();
// st = { c: crowd clock, form: {scatter, rings, mandala}, nVis, spinRate, flare, beatPh, bass, hide: id to hide (none) }
export function crowdPose(D, st) {
  const out = [];
  for (const d of D) {
    const vis = d.rank < st.nVis ? 1 : 0;
    const R = RINGS[d.ring], dir = d.ring % 2 ? -1 : 1;
    // scatter: slow wander
    const sx = d.sx + Math.sin(st.c * d.wsp * .3 + d.wph) * 3, sz = d.sz + Math.cos(st.c * d.wsp * .27 + d.wph) * 3;
    // rings: rotating concentric rings
    const a1 = d.ang0 + dir * st.c * .05 * (1 + d.ring * .08);
    const rx = Math.cos(a1) * R, rz = Math.sin(a1) * R;
    // mandala: rosette — epicycle petals breathing with the bass
    const lobes = 3 + (d.ring % 3);
    const a2 = d.ang0 + dir * st.c * .09;
    const rr = R + Math.sin(a2 * RING_N[d.ring] / lobes * 0 + lobes * a2 + st.c * .8) * (.5 + st.bass * .6);
    const mx = Math.cos(a2) * rr, mz = Math.sin(a2) * rr;
    const f = st.form;
    let x = sx * f.scatter + rx * f.rings + mx * f.mandala, z = sz * f.scatter + rz * f.rings + mz * f.mandala;
    // arrival: walk in from the arcade
    const arrive = clamp(st.nVis - d.rank, 0, 1);
    if (arrive < 1) { const k = 1 - arrive; x = lerp(x, x * 2.2, k); z = lerp(z, z * 2.2, k); }
    const spin = d.spinPh + st.spin * (d.spinDir) + Math.sin(st.c * 1.3 + d.wph) * .3;
    const flare = clamp(st.flare * (.85 + .3 * Math.sin(d.wph + st.c * 2)), 0, 1.6);
    out.push({ d, vis, x, z, spin, flare, armPh: st.armPh + d.ring * .5 });
  }
  return out;
}
export function applyCrowd(M, poses) {
  const sa = M.skirt.geometry.attributes;
  for (const p of poses) {
    const i = p.d.i, sc = p.vis ? HSCALE * p.d.h : 0;
    _q.setFromEuler(_e.set(0, p.spin, 0)); _s.set(sc, sc, sc); _p.set(p.x, 0, p.z);
    _m.compose(_p, _q, _s);
    for (const k of ['skirt', 'torso', 'veil', 'head', 'hair', 'crown']) M[k].setMatrixAt(i, _m);
    sa.aFlare.setX(i, p.flare); sa.aSpin.setX(i, p.spin);
    // arms: classical poses, raised overhead / out in mudra, swinging with the arm phase
    const up = .5 + .5 * Math.sin(p.armPh), side = 1.2 + .9 * up;
    for (const [k, sgn] of [['armL', -1], ['armR', 1]]) {
      const sh = new THREE.Vector3(sgn * .2, 1.42, 0);
      const local = new THREE.Matrix4().compose(sh, new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.sin(p.armPh * .5 + sgn) * .4, 0, sgn * side)), new THREE.Vector3(1, 1, 1));
      M[k].setMatrixAt(i, _m.clone().multiply(local));
    }
  }
  for (const k in M) M[k].instanceMatrix.needsUpdate = true;
  sa.aFlare.needsUpdate = sa.aSpin.needsUpdate = true;
}
