// Sky and time of day. Story clock in hours (5.0 = before dawn … 12.3 noon … 18.2 sunset … 20 night)
// → sun elevation/azimuth, sky gradient, fog, hemisphere fill, night factor (lit windows), moon at night.
import * as THREE from 'three';
import { clamp, lerp } from '/core/lib.js';

export const SHADOW = +(new URLSearchParams(location.search).get('shadow') || 2048);
export const U = { night: { value: 0 }, sky: { value: new THREE.Color('#8fb4d8') }, lit: { value: 1 } };

const skyMat = new THREE.ShaderMaterial({
  uniforms: { zen: { value: new THREE.Color() }, horS: { value: new THREE.Color() }, horA: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3(1, .1, 0) }, sunCol: { value: new THREE.Color() }, glow: { value: 1 }, stars: { value: 0 } },
  vertexShader: `varying vec3 vD; void main(){ vD = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_Position = p.xyww; }`,
  fragmentShader: `varying vec3 vD; uniform vec3 zen, horS, horA, sunDir, sunCol; uniform float glow, stars;
    float h3(vec3 p){ p = fract(p*vec3(.1031,.1030,.0973)); p += dot(p, p.yxz+33.33); return fract((p.x+p.y)*p.z); }
    void main(){ vec3 d = normalize(vD); float t = max(d.y, 0.);
      vec2 hd = normalize(d.xz + 1e-5), hs = normalize(sunDir.xz + 1e-5); float side = dot(hd, hs) * .5 + .5;
      vec3 hor = mix(horA, horS, pow(side, 2.2));
      vec3 c = mix(hor, zen, pow(t, .42));
      float s = max(dot(d, normalize(sunDir)), 0.);
      c += sunCol * (pow(s, 6.) * .32 + pow(s, 60.) * .6) * glow;
      c += sunCol * smoothstep(.99955, .9998, s) * 9. * glow;
      if (stars > 0.) { vec3 q = floor(d * 900.); float st = step(.9985, h3(q)) * smoothstep(.05, .4, d.y); c += vec3(.8,.85,1.) * st * stars * (.4 + .6*h3(q+7.)); }
      if (d.y < 0.) c = mix(hor, hor * .7, min(-d.y * 4., 1.));
      gl_FragColor = vec4(c, 1.); }`,
  side: THREE.BackSide, depthWrite: false, fog: false,
});

// keyframes by story hour
const K = [
  { h: 4.6, zen: '#060b1e', horS: '#18203e', horA: '#0c132c', sun: '#ff7a3c', sunI: 0, hemS: '#40568f', hemG: '#17181f', hemI: .55, night: 1, fog: '#121a32', expo: 1.55, glow: .2, stars: 1 },
  { h: 5.35, zen: '#1b2c5e', horS: '#6a5986', horA: '#2b3a6a', sun: '#ff8a60', sunI: 0, hemS: '#5068a8', hemG: '#262833', hemI: .95, night: .85, fog: '#3a4676', expo: 1.45, glow: .6, stars: .5 },
  { h: 5.85, zen: '#33509a', horS: '#f2a07e', horA: '#7480ae', sun: '#ff8a50', sunI: 0, hemS: '#7c8cc4', hemG: '#46404a', hemI: 1.0, night: .6, fog: '#8a88aa', expo: 1.3, glow: .9, stars: 0 },
  { h: 6.3, zen: '#3d62a3', horS: '#f7a766', horA: '#8591b8', sun: '#ff9950', sunI: 2.4, hemS: '#7288c0', hemG: '#4a4038', hemI: .8, night: .3, fog: '#9aa0bc', expo: 1.12, glow: 1, stars: 0 },
  { h: 7.6, zen: '#4a88d4', horS: '#f0dcc0', horA: '#c3d3e6', sun: '#ffd9a8', sunI: 4.3, hemS: '#b3c6dc', hemG: '#8a7a62', hemI: .62, night: 0, fog: '#c8d4e2', expo: 1.0, glow: .9, stars: 0 },
  { h: 12.3, zen: '#3a80d8', horS: '#e4ebef', horA: '#d0dfee', sun: '#fff3df', sunI: 4.8, hemS: '#bccde2', hemG: '#a08e72', hemI: .66, night: 0, fog: '#d3dfea', expo: .96, glow: .8, stars: 0 },
  { h: 15.8, zen: '#4282d4', horS: '#f2e2c4', horA: '#c8d8ea', sun: '#ffe2b0', sunI: 4.5, hemS: '#b4c6de', hemG: '#9a8366', hemI: .62, night: 0, fog: '#d0d8e2', expo: 1.0, glow: .9, stars: 0 },
  { h: 17.55, zen: '#4a6fb4', horS: '#ffb070', horA: '#b0b8d4', sun: '#ffa860', sunI: 3.7, hemS: '#9aa8d0', hemG: '#7a5a44', hemI: .62, night: 0, fog: '#d0b8a8', expo: 1.05, glow: 1, stars: 0 },
  { h: 18.15, zen: '#3a5090', horS: '#ff7442', horA: '#8a7aa0', sun: '#ff6a30', sunI: 2.0, hemS: '#7a7cb4', hemG: '#5a3a34', hemI: .75, night: .2, fog: '#b07a78', expo: 1.15, glow: 1.1, stars: 0 },
  { h: 18.6, zen: '#1f2e62', horS: '#c0605a', horA: '#4a4a78', sun: '#ff5a30', sunI: 0, hemS: '#4a5a98', hemG: '#2a2430', hemI: .85, night: .7, fog: '#4a4a70', expo: 1.4, glow: .8, stars: .1 },
  { h: 19.3, zen: '#060b1e', horS: '#1a2142', horA: '#0c132c', sun: '#ff7a3c', sunI: 0, hemS: '#40568f', hemG: '#17181f', hemI: .55, night: 1, fog: '#121a32', expo: 1.55, glow: .2, stars: 1 },
];
const _a = new THREE.Color(), _b = new THREE.Color();
const cl = (k0, k1, u, f) => _a.set(k0[f]).lerp(_b.set(k1[f]), u).clone();

// sun: rises ~6.2 h in the east (+x), noon ~12.2 h high in the south (+z), sets ~18.2 h in the west (-x)
export const sunElev = h => clamp(72 * Math.sin(Math.PI * (h - 6.2) / 12), -25, 90);
export const sunAzDeg = h => 90 + 180 * (h - 6.2) / 12;   // degrees from north (-z) clockwise: 90 = east (+x), 180 = south (+z)

export function skyState(h, azDeg) {
  let hh = h; if (hh > 19.3) hh = 19.3; if (hh < 4.6) hh = 4.6;
  let i = 0; while (i < K.length - 2 && hh > K[i + 1].h) i++;
  const k0 = K[i], k1 = K[i + 1], u = clamp((hh - k0.h) / (k1.h - k0.h));
  const e = sunElev(h), az = (azDeg ?? sunAzDeg(h)) * Math.PI / 180, er = e * Math.PI / 180;
  return {
    e, az, u,
    dir: new THREE.Vector3(Math.sin(az) * Math.cos(er), Math.sin(er), -Math.cos(az) * Math.cos(er)),
    zen: cl(k0, k1, u, 'zen'), horS: cl(k0, k1, u, 'horS'), horA: cl(k0, k1, u, 'horA'), sun: cl(k0, k1, u, 'sun'), hemS: cl(k0, k1, u, 'hemS'), hemG: cl(k0, k1, u, 'hemG'), fog: cl(k0, k1, u, 'fog'),
    sunI: lerp(k0.sunI, k1.sunI, u), hemI: lerp(k0.hemI, k1.hemI, u), night: lerp(k0.night, k1.night, u), expo: lerp(k0.expo, k1.expo, u), glow: lerp(k0.glow, k1.glow, u), stars: lerp(k0.stars, k1.stars, u),
  };
}

export function makeSky(scene, renderer) {
  const dome = new THREE.Mesh(new THREE.SphereGeometry(9000, 32, 16), skyMat); dome.frustumCulled = false; dome.renderOrder = -1; scene.add(dome);
  const sun = new THREE.DirectionalLight('#fff', 3); sun.castShadow = true;
  sun.shadow.mapSize.set(SHADOW, SHADOW); sun.shadow.bias = -.0004; sun.shadow.normalBias = .04; sun.shadow.radius = 2;
  scene.add(sun, sun.target);
  const moon = new THREE.DirectionalLight('#8ea6e8', 0); scene.add(moon, moon.target);
  const hemi = new THREE.HemisphereLight('#9cbce6', '#6b6356', .9); scene.add(hemi);
  const glow = new THREE.DirectionalLight('#ffb48c', 0); scene.add(glow, glow.target);   // low pink-orange dawn/dusk fill
  scene.fog = new THREE.FogExp2('#c8d4e2', .0012);
  const envScene = new THREE.Scene(); envScene.add(new THREE.Mesh(new THREE.SphereGeometry(100, 32, 16), skyMat));
  const pm = new THREE.PMREMGenerator(renderer); const cache = new Map();
  function env(h) {
    const key = Math.round(h * 2) / 2;
    if (!cache.has(key)) { const s = skyState(key); setU(s); cache.set(key, pm.fromScene(envScene, 0, .1, 200).texture); }
    return cache.get(key);
  }
  function setU(s) {
    const U2 = skyMat.uniforms;
    U2.zen.value.copy(s.zen); U2.horS.value.copy(s.horS); U2.horA.value.copy(s.horA); U2.sunDir.value.copy(s.dir); U2.sunCol.value.copy(s.sun); U2.glow.value = s.glow; U2.stars.value = s.stars;
  }
  // o: { az: sun azimuth cheat (deg), sunMul, fog, span (shadow half-size, m), shadowFar }
  function apply(h, focus, o = {}) {
    const s = skyState(h, o.az);
    const ev = env(h); setU(s);
    const span = o.span ?? 60;
    const d = s.dir.clone(); if (d.y < .08) { d.y = .08; d.normalize(); }
    sun.color.copy(s.sun); sun.intensity = s.sunI * (o.sunMul ?? 1);
    const dist = Math.max(span * 3, 60);
    sun.position.copy(focus).addScaledVector(d, dist); sun.target.position.copy(focus); sun.target.updateMatrixWorld();
    Object.assign(sun.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: .5, far: dist * 2 + 60 }); sun.shadow.camera.updateProjectionMatrix();
    sun.castShadow = s.sunI > .05;
    // moon at night: high in the south-west, cool, soft; shadows from the moon when the sun is down
    const mI = clamp((s.night - .5) * 2) * (o.moonMul ?? .55);
    moon.intensity = mI; moon.castShadow = false;
    const md = new THREE.Vector3(-.35, .8, .45).normalize();
    moon.position.copy(focus).addScaledVector(md, dist); moon.target.position.copy(focus); moon.target.updateMatrixWorld();
    hemi.color.copy(s.hemS); hemi.groundColor.copy(s.hemG); hemi.intensity = s.hemI * (o.hemMul ?? 1);
    scene.fog.color.copy(s.fog); scene.fog.density = o.fog ?? .0011;
    U.night.value = s.night; U.sky.value.copy(s.horA).lerp(s.zen, .5); U.lit.value = clamp(.35 + (s.night - .6) * 1.6, .15, 1);
    // dawn/dusk fill from the low sun side
    const gi = clamp((3 - s.e) / 4) * (1 - clamp((s.night - .6) * 2.5)) * 1.1; glow.intensity = gi;
    const ga = s.az; glow.color.copy(s.horS);
    glow.position.copy(focus).add(new THREE.Vector3(Math.sin(ga), .25, -Math.cos(ga)).multiplyScalar(80)); glow.target.position.copy(focus); glow.target.updateMatrixWorld();
    scene.environment = ev; scene.environmentIntensity = .3 + .3 * (1 - s.night);
    return s;
  }
  return { dome, sun, moon, hemi, glow, apply, skyMat };
}
