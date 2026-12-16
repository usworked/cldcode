// Macro insert set: jewellery and textile vignettes on a gradient void. Each returns { group, anchor(u, st) → {p: Vector3, r}, view: {yaw,pitch,roll,fov}, update(u, st) }
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PAL, GOLD, gradMat, setGrad } from './world.js';
import { mulberry } from '/core/lib.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const C = h => new THREE.Color(h);
export const goldMat = () => new THREE.MeshStandardMaterial({ color: GOLD, roughness: .22, metalness: 1, envMapIntensity: 1.3 });
function instGrad(geo, n, o) {
  for (const [k, s] of [['aColA', 3], ['aColB', 3], ['aFlare', 1], ['aSpin', 1]]) geo.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(n * s), s));
  return new THREE.InstancedMesh(geo, gradMat(o), n);
}
// gradient void backdrop (inside of a sphere), colours set per shot
export function makeBackdrop() {
  const mat = new THREE.ShaderMaterial({
    uniforms: { a: { value: C('#30104a') }, b: { value: C('#ff7a3a') }, c: { value: C('#ffd27a') }, t: { value: 0 } },
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `varying vec3 vD; uniform vec3 a, b, c; uniform float t;
      void main(){ float y = vD.y * .5 + .5; float sw = .5 + .5 * sin(atan(vD.z, vD.x) * 2. + t * .3);
        vec3 col = mix(a, b, smoothstep(.0, .75, y + .12 * sw)); col = mix(col, c, smoothstep(.6, 1., y) * .7);
        gl_FragColor = vec4(col, 1.); }`,
    side: THREE.BackSide, depthWrite: false,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(400, 48, 24), mat); m.renderOrder = -1;
  return m;
}

export function buildInserts(scene) {
  const S = {};
  const gold = goldMat();
  // —— bangles: a stack of glass and gold bangles around a wrist (axis Y) ——
  {
    const g = new THREE.Group();
    const n = 11, geo = new THREE.TorusGeometry(.46, .055, 16, 72).rotateX(Math.PI / 2);
    const glass = instGrad(geo.clone(), n, { y0: -.06, y1: .06, sheen: 1, rough: .12, env: 1.4 });
    const golds = new THREE.InstancedMesh(new THREE.TorusGeometry(.47, .035, 12, 72).rotateX(Math.PI / 2), gold, n);
    const studs = new THREE.InstancedMesh(new THREE.SphereGeometry(.03, 8, 6), gold, n * 24);
    const wrist = new THREE.Mesh(new THREE.CylinderGeometry(.33, .38, 4, 32), new THREE.MeshStandardMaterial({ color: '#a86c47', roughness: .5 }));
    wrist.position.y = -1.6;
    g.add(glass, golds, studs);
    S.bangles = { g, n, glass, golds, studs,
      anchor: (u, st) => ({ p: V(0, .62 + st.jig * .05, 0), r: .5 }),
      view: (u, rnd) => ({ yaw: rnd() * 6.28 + u * .6, pitch: -1.05 - rnd() * .35, roll: 0, fov: 30 }),
      update(u, st) {
        const m = new THREE.Matrix4();
        for (let i = 0; i < n; i++) {
          const y = -i * .125 + .62 + Math.max(0, st.jig) * .05 * Math.sin(i * 1.7 + st.t * 9) ;
          m.makeRotationY(i * .7 + st.t * (i % 2 ? .3 : -.2)).setPosition(Math.sin(i * 2.3 + st.t * 3) * .012 * st.jig, y, 0);
          glass.setMatrixAt(i, m); golds.setMatrixAt(i, new THREE.Matrix4().makeRotationY(st.t * .2).setPosition(0, y - .062, 0));
          for (let k = 0; k < 24; k++) { const a = k / 24 * 6.283 + i; studs.setMatrixAt(i * 24 + k, new THREE.Matrix4().setPosition(Math.cos(a) * .5, y, Math.sin(a) * .5)); }
          const ca = C(PAL[st.c0][i % 2]), cb = C(PAL[st.c0][(i + 1) % 2]);
          setGrad(glass, i, ca, cb);
        }
        glass.instanceMatrix.needsUpdate = golds.instanceMatrix.needsUpdate = studs.instanceMatrix.needsUpdate = true;
      } };
  }
  // —— ghungroo: an anklet of tiny gold bells on a cord ——
  {
    const g = new THREE.Group(), n = 30;
    const cord = instGrad(new THREE.TorusGeometry(.6, .05, 12, 80).rotateX(Math.PI / 2), 1, { y0: -.05, y1: .05, sheen: .8 });
    const bellGeo = mergeGeometries([new THREE.SphereGeometry(.07, 14, 10), new THREE.TorusGeometry(.03, .01, 6, 10).translate(0, .07, 0)]);
    const bells = new THREE.InstancedMesh(bellGeo, gold, n);
    const slit = new THREE.InstancedMesh(new THREE.BoxGeometry(.1, .012, .02), new THREE.MeshStandardMaterial({ color: '#2a1408' }), n);
    const ankle = new THREE.Mesh(new THREE.CylinderGeometry(.4, .46, 1.6, 32), new THREE.MeshStandardMaterial({ color: '#94593a', roughness: .5 })); ankle.position.y = .55;
    // a painted alta red line at the foot edge
    g.add(cord, bells, slit);
    S.bells = { g, anchor: (u, st) => ({ p: V(0, 0, 0), r: .66 }),
      view: (u, rnd) => ({ yaw: rnd() * 6.28 + u * .8, pitch: -.75 - rnd() * .4, roll: 0, fov: 32 }),
      update(u, st) {
        setGrad(cord, 0, C(PAL[st.c0][0]), C(PAL[st.c0][1])); cord.setMatrixAt(0, new THREE.Matrix4()); cord.instanceMatrix.needsUpdate = true;
        for (let i = 0; i < n; i++) {
          const a = i / n * 6.283, j = st.hi * .09 * Math.sin(i * 2.1 + st.t * 23), sw = st.bass * .5 * Math.sin(i + st.t * 8);
          const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(sw, -a, j * 4)).setPosition(Math.cos(a) * .66, -.08 + j, Math.sin(a) * .66);
          bells.setMatrixAt(i, m); slit.setMatrixAt(i, m.clone().multiply(new THREE.Matrix4().makeTranslation(.0, -.035, .055)));
        }
        bells.instanceMatrix.needsUpdate = slit.instanceMatrix.needsUpdate = true;
      } };
  }
  // —— jhumka: a gold bell earring with a pearl fringe, swinging ——
  {
    const g = new THREE.Group(), piv = new THREE.Group(); g.add(piv);
    const dome = new THREE.Mesh(new THREE.LatheGeometry([...Array(20)].map((_, i) => { const v = i / 19; return new THREE.Vector2(.03 + .42 * Math.pow(Math.sin(v * Math.PI / 2), 1.6), .6 - v * .6); }), 64).translate(0, -.9, 0), gold);
    const gem = instGrad(new THREE.SphereGeometry(.1, 20, 14).translate(0, -.22, 0), 1, { y0: -.32, y1: -.12, sheen: 1, rough: .1 });
    const stud = new THREE.Mesh(new THREE.TorusGeometry(.16, .045, 12, 40).translate(0, -.22, 0), gold);
    const chain = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, .55, 8).translate(0, -.5, 0), gold);
    const np = 28, pearls = new THREE.InstancedMesh(new THREE.SphereGeometry(.038, 12, 8), new THREE.MeshStandardMaterial({ color: '#fff8ee', roughness: .15, metalness: .1, envMapIntensity: 1.5 }), np * 2);
    piv.add(dome, gem, stud, chain, pearls);
    S.jhumka = { g, anchor: (u, st) => { const p = V(0, -.9, 0); p.applyMatrix4(piv.matrixWorld); return { p, r: .45 }; },
      view: (u, rnd) => ({ yaw: rnd() * 6.28, pitch: .55 + rnd() * .5, roll: (rnd() - .5) * .6, fov: 30 }),
      update(u, st) {
        piv.rotation.set(Math.sin(st.t * 3.1) * .25 * (.4 + st.bass), 0, Math.cos(st.t * 2.3) * .2 * (.4 + st.bass)); piv.updateMatrixWorld(true);
        setGrad(gem, 0, C(PAL[st.c0][0]), C(PAL[st.c0][1])); gem.setMatrixAt(0, new THREE.Matrix4()); gem.instanceMatrix.needsUpdate = true;
        for (let i = 0; i < np; i++) for (let k = 0; k < 2; k++) { const a = i / np * 6.283; pearls.setMatrixAt(i * 2 + k, new THREE.Matrix4().setPosition(Math.cos(a) * .44, -.94 - k * .08 - Math.sin(st.t * 6 + i) * .01 * st.hi, Math.sin(a) * .44)); }
        pearls.instanceMatrix.needsUpdate = true;
      } };
  }
  // —— maang tikka: a kundan disc pendant ——
  {
    const g = new THREE.Group();
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(.5, .5, .06, 64).rotateX(Math.PI / 2), gold);
    const stone = instGrad(new THREE.SphereGeometry(.26, 32, 20).scale(1, 1, .45).translate(0, 0, .04), 1, { y0: -.26, y1: .26, sheen: 1, rough: .08, env: 1.5 });
    const rimP = new THREE.InstancedMesh(new THREE.SphereGeometry(.045, 12, 8), new THREE.MeshStandardMaterial({ color: '#fffaf0', roughness: .15 }), 24);
    for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283; rimP.setMatrixAt(i, new THREE.Matrix4().setPosition(Math.cos(a) * .52, Math.sin(a) * .52, .02)); }
    const pet = instGrad(new THREE.SphereGeometry(.09, 12, 8).scale(.6, 1.4, .4), 8, { y0: -.12, y1: .12, sheen: 1, rough: .1 });
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; pet.setMatrixAt(i, new THREE.Matrix4().makeRotationZ(a - Math.PI / 2).setPosition(Math.cos(a) * .37, Math.sin(a) * .37, .04)); }
    const chain = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, 3, 8).translate(0, 2, 0), gold);
    const drop = new THREE.Mesh(new THREE.SphereGeometry(.07, 12, 8), new THREE.MeshStandardMaterial({ color: '#fffaf0', roughness: .15 })); drop.position.y = -.6;
    g.add(disc, stone, rimP, pet, chain, drop);
    S.tikka = { g, anchor: () => ({ p: V(0, 0, 0), r: .56 }),
      view: (u, rnd) => ({ yaw: (rnd() - .5) * .7 + u * .25, pitch: (rnd() - .5) * .4, roll: (rnd() - .5) * .5, fov: 28 }),
      update(u, st) {
        g.rotation.z = Math.sin(st.t * 2) * .05; drop.position.y = -.62 - st.bass * .05;
        setGrad(stone, 0, C(PAL[st.c0][0]), C(PAL[st.c0][1])); stone.setMatrixAt(0, new THREE.Matrix4()); stone.instanceMatrix.needsUpdate = true;
        for (let i = 0; i < 8; i++) setGrad(pet, i, C(PAL[(st.c0 + 2) % 7][1]), C(PAL[(st.c0 + 2) % 7][0]));
      } };
  }
  // —— textile: shisha mirror-work / zari silk (a waving cloth plane, shader pattern; anchor = a mirror or a zari medallion at the origin) ——
  for (const kind of ['mirror', 'silk']) {
    const mat = new THREE.MeshStandardMaterial({ roughness: .5, metalness: 0, side: THREE.DoubleSide, envMapIntensity: 1.3 });
    const u = { ca: { value: C('#e8157c') }, cb: { value: C('#ff8a3a') }, t: { value: 0 } };
    mat.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, u);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float t; varying vec2 vP;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          vP = position.xy; float w = sin(position.x * .9 + t * 1.4) * .25 + sin(position.y * .7 - t * 1.1 + position.x * .3) * .3;
          w *= smoothstep(.6, 3., length(position.xy)); transformed.z += w;`)
        .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
          float dwx = cos(position.x * .9 + t * 1.4) * .225 + cos(position.y * .7 - t * 1.1 + position.x * .3) * .09;
          float dwy = cos(position.y * .7 - t * 1.1 + position.x * .3) * .21;
          objectNormal = normalize(vec3(-dwx, -dwy, 1.) * mix(vec3(0,0,1), vec3(1), smoothstep(.6, 3., length(position.xy))) + vec3(0,0,.001));`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
          uniform vec3 ca, cb; uniform float t; varying vec2 vP; float vMir; float vZ;`)
        .replace('#include <color_fragment>', `#include <color_fragment>
          vec2 p = vP; float r = length(p);
          vec3 base = mix(ca, cb, smoothstep(-6., 6., p.y + p.x * .4));
          float weave = .93 + .07 * sin(p.x * 140.) * sin(p.y * 140.);
          ${kind === 'mirror' ? `
          vec2 cell = p / 1.35; vec2 id = floor(cell + .5); vec2 f = cell - id;
          if (mod(id.y, 2.) > .5) { f.x = fract(cell.x) - .5; }
          float d = length(f) * 1.35; float sz = .42;
          vMir = 1. - smoothstep(sz - .01, sz, d);
          float frame = (1. - smoothstep(.0, .025, abs(d - sz - .05))) + (1. - smoothstep(.0, .02, abs(d - sz - .13)));
          float st = step(.5, fract(atan(f.y, f.x) * 3.82)) * (1. - smoothstep(.0, .04, abs(d - sz - .09)));
          vZ = clamp(frame + st * .8, 0., 1.);
          base = mix(base, mix(cb, vec3(1., .9, .55), .5), st);
          base = mix(base, mix(vec3(.85, .92, 1.), cb, .25) * (1.1 + .4 * sin(f.x * 9. + t)), vMir);` : `
          float a = atan(p.y, p.x);
          // zari silk: a gold medallion (the anchor), scattered gold butis, a broad woven border, sheen bands across the folds
          float med = (1. - smoothstep(.0, .03, abs(r - .5))) + (1. - smoothstep(.0, .02, abs(r - .64))) + step(r, .36) * step(.5, fract(a * 1.91 + r * 3.));
          vec2 bc = p / 1.6; vec2 bi = floor(bc); vec2 bf = fract(bc) - .5; bf.x += mod(bi.y, 2.) * .5 - .25;
          float buti = (1. - smoothstep(.07, .09, length(bf * vec2(1., .7)))) * step(1.2, r);
          float border = step(abs(p.y + 3.8), .55) * (.55 + .45 * step(.5, fract(p.x * 1.4 + abs(p.y + 3.8) * 2.)));
          vZ = clamp(med + buti + border, 0., 1.); vMir = 0.;
          base *= .8 + .35 * (.5 + .5 * sin(p.x * .6 + p.y * .9));
`}
          diffuseColor.rgb = mix(base * weave, vec3(.92, .66, .24), vZ);`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(mix(roughnessFactor, .25, vZ), .12, vMir);')
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = max(vZ, vMir * .5);');
    };
    mat.customProgramCacheKey = () => 'cloth-' + kind;
    const cloth = new THREE.Mesh(new THREE.PlaneGeometry(26, 16, 160, 100), mat);
    const g = new THREE.Group(); g.add(cloth);
    S[kind] = { g, anchor: () => ({ p: V(0, 0, .02), r: kind === 'mirror' ? .5 : .64 }),
      view: (uu, rnd) => ({ yaw: (rnd() - .5) * .9 + uu * .2, pitch: (rnd() - .5) * .6, roll: (rnd() - .5) * 1.2 + uu * .15, fov: 34 }),
      update(uu, st) { u.t.value = st.t; u.ca.value.set(PAL[st.c0][0]); u.cb.value.set(PAL[st.c0][1]); } };
  }
  // —— diya: a clay lamp with a living flame ——
  {
    const g = new THREE.Group();
    const lamp = new THREE.Mesh(new THREE.LatheGeometry([[0, -.3], [.55, -.26], [.75, .02], [.7, .06], [.55, -.05], [0, -.1]].map(p => new THREE.Vector2(p[0], p[1])), 48), new THREE.MeshStandardMaterial({ color: '#c2552c', roughness: .75 }));
    const paint = instGrad(new THREE.TorusGeometry(.72, .03, 8, 64).rotateX(Math.PI / 2).translate(0, .03, 0), 1, { y0: -.03, y1: .03, sheen: 1 });
    const oil = new THREE.Mesh(new THREE.CircleGeometry(.6, 32).rotateX(-Math.PI / 2).translate(0, -.04, 0), new THREE.MeshStandardMaterial({ color: '#5a3008', roughness: .05, metalness: .3 }));
    const flame = new THREE.Mesh(new THREE.SphereGeometry(.12, 20, 14).scale(1, 2.6, 1).translate(0, .3, 0), new THREE.MeshBasicMaterial({ color: '#fff1b0' }));
    const halo = new THREE.Mesh(new THREE.SphereGeometry(.24, 20, 14).scale(1, 2.2, 1).translate(0, .3, 0), new THREE.MeshBasicMaterial({ color: '#ff9a2a', transparent: true, opacity: .45 }));
    const light = new THREE.PointLight('#ffb050', 6, 6, 1.5); light.position.y = .5;
    g.add(lamp, paint, oil, flame, halo, light);
    S.diya = { g, anchor: () => ({ p: V(0, .3, 0), r: .42 }),
      view: (u, rnd) => ({ yaw: rnd() * 6.28 + u * .4, pitch: -.15 - rnd() * .35, roll: 0, fov: 30 }),
      update(u, st) {
        const fl = 1 + Math.sin(st.t * 17) * .06 + Math.sin(st.t * 29) * .04 + st.bass * .25;
        flame.scale.set(1, fl, 1); halo.scale.set(1 + st.bass * .3, fl * (1 + st.bass * .2), 1 + st.bass * .3);
        flame.rotation.z = Math.sin(st.t * 5) * .08; light.intensity = 5 + st.bass * 6;
        setGrad(paint, 0, C(PAL[st.c0][0]), C(PAL[st.c0][1])); paint.setMatrixAt(0, new THREE.Matrix4()); paint.instanceMatrix.needsUpdate = true;
      } };
  }
  // —— petals: rose and marigold petals tumbling through the void; anchor = one petal ——
  {
    const g = new THREE.Group(), n = 160, rnd = mulberry(5);
    const geo = new THREE.SphereGeometry(.3, 16, 10).scale(1, .12, .8);
    const pet = instGrad(geo, n, { y0: -.04, y1: .04, sheen: 1, rough: .35, side: THREE.DoubleSide });
    const P = [...Array(n)].map((_, i) => ({ x: (rnd() - .5) * 12, y: (rnd() - .5) * 8, z: -rnd() * 10 + (i === 0 ? 10 : 0), s: rnd(), w: rnd() * 6, c: (rnd() * 7) | 0 }));
    P[0].x = 0; P[0].y = 0; P[0].z = 0;
    g.add(pet);
    S.petals = { g, anchor: (u, st) => ({ p: V(0, -st.t * .0, 0), r: .32 }),
      view: (u, rnd2) => ({ yaw: (rnd2() - .5) * .5, pitch: (rnd2() - .5) * .4, roll: (rnd2() - .5) * .6, fov: 34 }),
      update(u, st) {
        for (let i = 0; i < n; i++) {
          const q = P[i], y = i === 0 ? 0 : ((q.y - st.t * (.6 + q.s * .6) + 40) % 8) - 4;
          const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(st.t * (1 + q.s) + q.w, q.w, Math.sin(st.t + q.w) * .8 + (i === 0 ? -1.2 : 0)));
          if (i === 0) m.makeRotationFromEuler(new THREE.Euler(Math.PI / 2 + Math.sin(st.t * 2) * .25, st.t * .8, 0));
          m.setPosition(q.x + Math.sin(st.t * .7 + q.w) * .4 * (i ? 1 : 0), y, q.z);
          pet.setMatrixAt(i, m);
          const c = i === 0 ? st.c0 : q.c; setGrad(pet, i, C(PAL[c][0]), C(PAL[c][1]));
        }
        pet.instanceMatrix.needsUpdate = true;
      } };
  }
  // —— kaleido: an abstract rosette of silk, gold and light (a disc shader in 3D, ring-for-ring match with the mandala) ——
  {
    const u = { ca: { value: C('#e8157c') }, cb: { value: C('#ff8a3a') }, cc: { value: C('#0a86b4') }, bg: { value: C('#200830') }, t: { value: 0 }, bass: { value: 0 } };
    const mat = new THREE.ShaderMaterial({ uniforms: u, side: THREE.DoubleSide,
      vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: `varying vec2 vP; uniform vec3 ca, cb, cc, bg; uniform float t, bass;
        void main(){ vec2 p = vP; float r = length(p), a = atan(p.y, p.x);
          float q = r * (1. - bass * .06);
          float n1 = 12., s1 = abs(mod(a + t * .12, 6.2832 / n1) - 3.1416 / n1) * n1 / 3.1416;
          float n2 = 24., s2 = abs(mod(a - t * .08 + 3.1416 / 24., 6.2832 / n2) - 3.1416 / n2) * n2 / 3.1416;
          float band1 = fract(q * .55 - t * .05), band2 = fract(q * .55 - t * .05 + .5);
          float pet1 = step(s1, 1. - band1) * step(1.05, q);
          float pet2 = step(s2, (1. - band2) * .8) * step(1.6, q);
          vec3 col = bg;
          col = mix(col, cb, pet2);
          col = mix(col, mix(ca, cb, band1 * .6), pet1);
          float rings = 1. - smoothstep(.0, .025 * max(q, 1.), abs(fract(q * .55 - t * .05) - .0) * 1.8);
          col = mix(col, vec3(1., .78, .32), rings * step(1.1, q) * .9);
          float core = 1. - smoothstep(.985, 1.0, r);
          col = mix(col, mix(cb, ca, smoothstep(0., 1., r)) * (1. + .3 * (1. - r)), core);
          col = mix(col, vec3(1., .8, .35), 1. - smoothstep(.0, .035, abs(r - 1.03)));
          col *= 1. - .45 * smoothstep(3., 9., r);
          gl_FragColor = vec4(col * (1.0 + bass * .25), 1.); }` });
    const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.CircleGeometry(40, 128), mat));
    S.kaleido = { g, anchor: () => ({ p: V(0, 0, 0), r: 1 }),
      view: (uu, rnd) => ({ yaw: 0, pitch: 0, roll: rnd() * 6.28 + uu * (rnd() > .5 ? .8 : -.8), fov: 30 }),
      update(uu, st) { u.t.value = st.t; u.bass.value = st.bass; u.ca.value.set(PAL[st.c0][0]); u.cb.value.set(PAL[st.c0][1]); u.cc.value.set(PAL[(st.c0 + 3) % 7][0]); u.bg.value.set(st.bg || '#200830'); } };
  }
  for (const k in S) { S[k].g.visible = false; scene.add(S[k].g); S[k].g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); }
  return S;
}
