// THE PLANET: a Memphis globe (Natural Earth 1:110m land, public domain; coastlines only, no borders). Regional view from the
// Atlantic to Arabia (China stays out of frame). Day and night split by a hard terminator with halftone in the shade; rings of
// prayer pulse outward from Makkah; his town is one small dot that flashes as a ring passes it.
import * as THREE from 'three';
import { V3, canvasTex } from '../lib.js';

export const R_EARTH = 10;
export const ll = (lat, lon, r = R_EARTH) => { const a = lat * Math.PI / 180, b = lon * Math.PI / 180; return V3(r * Math.cos(a) * Math.cos(b), r * Math.sin(a), -r * Math.cos(a) * Math.sin(b)); };
export const MAKKAH = [21.4225, 39.8262];
export const HOMETOWN = [48.6, 5.2];     // a small town somewhere in western Europe (fictional, unlabelled)

const VS = `varying vec3 vN; varying vec2 vUv; varying vec3 vWP;
void main(){ vN = normalize(mat3(modelMatrix) * normal); vUv = uv; vec4 wp = modelMatrix * vec4(position, 1.0); vWP = wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp; }`;
const FS = `uniform sampler2D uMap, uLights; uniform vec3 uSun, uMak, uTown; uniform float uRingT, uRingK, uTownFlash, uNight;
varying vec3 vN; varying vec2 vUv; varying vec3 vWP;
float aaStep(float e, float x){ float w = fwidth(x) * 0.75; return smoothstep(e - w, e + w, x); }
void main(){
  vec3 n = normalize(vN);
  vec3 c = texture2D(uMap, vUv).rgb;
  float d = dot(n, uSun);
  float night = (1.0 - aaStep(0.0, d)) * uNight;
  float dawn = aaStep(-0.04, d) * (1.0 - aaStep(0.1, d));
  c = mix(c, c * vec3(1.0, 0.72, 0.7) + vec3(0.12, 0.03, 0.02), dawn * 0.7 * uNight);
  float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
  vec3 nc = mix(vec3(0.016, 0.013, 0.058), vec3(0.26, 0.21, 0.6), pow(clamp(lum, 0.0, 1.0), 0.85)) + (c - vec3(lum)) * 0.1;
  // halftone in the night side
  vec2 q = vUv * vec2(520.0, 260.0); q.x += 0.5 * mod(floor(q.y), 2.0);
  float dot1 = 1.0 - aaStep(0.18, length(fract(q) - 0.5));
  nc = mix(nc, nc * 1.35 + vec3(0.02, 0.02, 0.05), dot1 * 0.6);
  c = mix(c, nc, night * 0.88);
  // lights of towns on the night side
  float L = texture2D(uLights, vUv).r;
  c = mix(c, vec3(1.0, 0.83, 0.43), L * night);
  // rings of prayer around Makkah
  float ang = acos(clamp(dot(n, uMak), -1.0, 1.0));
  float dd = uRingT - ang;
  if (dd > 0.0 && uRingK > 0.0) {
    float m = mod(dd, 0.11);
    float band = (1.0 - aaStep(0.018, m)) * aaStep(0.0, m);
    float fade = (1.0 - smoothstep(0.55, 1.1, ang)) * uRingK;
    c = mix(c, vec3(1.0, 0.92, 0.6), band * fade * 0.9);
  }
  // Makkah: a gold point with a halo
  float km = acos(clamp(dot(n, uMak), -1.0, 1.0));
  c = mix(c, vec3(1.0, 0.75, 0.15), 1.0 - aaStep(0.012, km));
  c = mix(c, vec3(1.0, 0.95, 0.7), (1.0 - aaStep(0.028, km)) * aaStep(0.02, km) * 0.9);
  // his town: a small dot that flashes when a ring passes it
  float kt = acos(clamp(dot(n, uTown), -1.0, 1.0));
  c = mix(c, mix(vec3(1.0, 0.82, 0.2), vec3(1.0), uTownFlash), 1.0 - aaStep(0.008 + 0.006 * uTownFlash, kt));
  c = mix(c, vec3(1.0, 0.36, 0.37), (1.0 - aaStep(0.02 + 0.012 * uTownFlash, kt)) * aaStep(0.014 + 0.012 * uTownFlash, kt));
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`;

export async function buildPlanet(url) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#1B1838');
  const geo = await (await fetch(url)).json();
  const W = 4096, H = 2048;
  const px = (lon, lat) => [(lon + 180) / 360 * W, (90 - lat) / 180 * H];
  const map = canvasTex(W, H, (g) => {
    g.fillStyle = '#5CC8FF'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#8ED8F7'; for (let y = 6; y < H; y += 14) for (let x = (y / 14) % 2 * 7; x < W; x += 14) { g.beginPath(); g.arc(x, y, 2.4, 0, 7); g.fill(); }
    const path = () => { g.beginPath(); for (const f of geo.features) { const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates; for (const poly of polys) for (const ring of poly) { ring.forEach(([lo, la], i) => { const [x, y] = px(lo, la); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.closePath(); } } };
    path(); g.fillStyle = '#7BE0A8'; g.fill('evenodd');
    g.save(); path(); g.clip('evenodd');
    g.fillStyle = '#62CC92'; for (let y = 5; y < H; y += 12) for (let x = (y / 12) % 2 * 6; x < W; x += 12) { g.beginPath(); g.arc(x, y, 2.2, 0, 7); g.fill(); }
    // warm deserts: a band of sand across North Africa and Arabia
    g.fillStyle = '#FFE08A'; g.beginPath(); g.ellipse(...px(15, 23), 230, 70, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(...px(47, 22), 120, 60, -0.4, 0, 7); g.fill();
    g.fillStyle = '#FFD054'; for (let y = 5; y < H; y += 12) for (let x = (y / 12) % 2 * 6; x < W; x += 12) { const [lx, ly] = [x / W * 360 - 180, 90 - y / H * 180]; const inA = ((lx - 15) / 32) ** 2 + ((ly - 23) / 9.8) ** 2 < 1, inB = ((lx - 47) / 17) ** 2 + ((ly - 22) / 8.5) ** 2 < 1; if (inA || inB) { g.beginPath(); g.arc(x, y, 2.2, 0, 7); g.fill(); } }
    g.restore();
    path(); g.strokeStyle = '#25214A'; g.lineWidth = 3; g.lineJoin = 'round'; g.stroke();
  });
  map.anisotropy = 8;
  // town lights: tiny points scattered over land (deterministic), denser in Europe and the Middle East
  const lights = canvasTex(2048, 1024, (g) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, 2048, 1024);
    const land = document.createElement('canvas'); land.width = 2048; land.height = 1024; const lg = land.getContext('2d');
    lg.fillStyle = '#000'; lg.fillRect(0, 0, 2048, 1024); lg.beginPath();
    for (const f of geo.features) { const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates; for (const poly of polys) for (const ring of poly) { ring.forEach(([lo, la], i) => { const x = (lo + 180) / 360 * 2048, y = (90 - la) / 180 * 1024; i ? lg.lineTo(x, y) : lg.moveTo(x, y); }); lg.closePath(); } }
    lg.fillStyle = '#fff'; lg.fill('evenodd');
    const id = lg.getImageData(0, 0, 2048, 1024).data;
    let s = 99; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    g.fillStyle = '#fff';
    for (let i = 0; i < 26000; i++) { const x = Math.floor(rnd() * 2048), y = Math.floor(rnd() * 1024); if (id[(y * 2048 + x) * 4] < 128) continue; const lat = 90 - y / 1024 * 180; if (lat < -50 || lat > 68) continue; if (rnd() > 0.55) continue; g.fillRect(x, y, 2, 2); }
  });
  const mat = new THREE.ShaderMaterial({
    uniforms: { uMap: { value: map }, uLights: { value: lights }, uSun: { value: V3(1, 0, 0) }, uMak: { value: ll(...MAKKAH).normalize() }, uTown: { value: ll(...HOMETOWN).normalize() },
      uRingT: { value: 0 }, uRingK: { value: 0 }, uTownFlash: { value: 0 }, uNight: { value: 1 } },
    vertexShader: VS, fragmentShader: FS,
  });
  const globe = new THREE.Mesh(new THREE.SphereGeometry(R_EARTH, 160, 80), mat); scene.add(globe);
  // a thin atmosphere ring behind the limb
  const stars = new THREE.Group(); scene.add(stars);
  for (let i = 0; i < 160; i++) { const v = V3(Math.sin(i * 12.9898) * 43758.5453 % 1 - 0.5, Math.sin(i * 78.233) * 12345.678 % 1 - 0.5, Math.sin(i * 39.425) * 9876.54 % 1 - 0.5).normalize().multiplyScalar(140); const st = new THREE.Mesh(new THREE.CircleGeometry(0.18 + (i % 4) * 0.08, 6), new THREE.MeshBasicMaterial({ color: '#FFFFFF' })); st.position.copy(v); st.lookAt(0, 0, 0); st.userData.noOutline = true; stars.add(st); }
  function update(st, t) {
    // the sun: set so his town is in the night and the dawn line approaches from the east
    const sunLon = st.sunLon ?? -95, sunLat = st.sunLat ?? 20;
    mat.uniforms.uSun.value.copy(ll(sunLat, sunLon).normalize());
    mat.uniforms.uRingT.value = st.ringT ?? 0; mat.uniforms.uRingK.value = st.ringK ?? 0; mat.uniforms.uTownFlash.value = st.townFlash ?? 0; mat.uniforms.uNight.value = st.night ?? 1;
  }
  return { scene, update, globe };
}
