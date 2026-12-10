// The town: flat-roofed houses on a jittered plot grid with alleys, a mosque with dome and minaret, a market lane,
// the dusty football lot, palms, power lines, distant hills. Static geometry, merged.
// The family's house (HOME) sits at the origin; its roof terrace props live in props.js.
import * as THREE from 'three';
import { GB } from './geo.js';
import { mulberry, clamp } from '/core/lib.js';
import { U } from './sky.js';

export const HOME = { x0: -5, x1: 5, z0: -5, z1: 5, h: 6.6, par: 1.0 };
export const LOT = { x0: 7, x1: 33, z0: -9, z1: 9 };
export const MOSQUE = { x0: -58, x1: -36, z0: 28, z1: 46, h: 7.5, dome: { x: -47, z: 37, r: 6.4 }, min: { x: -33, z: 24, r: 1.7, h: 31, bal: 23.5 } };
export const PLAZA = { x0: -62, x1: -22, z0: 10, z1: 27 };
export const STREET = { z0: 17, z1: 23 };            // main east-west street
export const AVE = { x0: -15, x1: -10 };              // north-south street
export const POLES = [-40, -14, 12, 38, 64, 90].map(x => ({ x, z: 17.6, h: 8.2 }));
export const WIRE_Y = 7.6;
export const KITE_SNAG = { x: 51, z: 17.6, y: 7.25 };  // where the kite catches on the wire (between poles 38 and 64)
export const SNAG_ROOF = { x0: 44, x1: 58, z0: 9.5, z1: 16, h: 6.2 };   // the roof the boy climbs to reach it

const FACADE = ['#f1e9da', '#efe4cf', '#e6d3b0', '#ead9bf', '#dcc29a', '#e8c9a8', '#d9b48a', '#f3efe6', '#e2c7b8', '#d7e0dc', '#cfdde0', '#e9d6a8', '#c98d62', '#e4b98e'];
const SHUT = ['#2f6f8f', '#3a7d5c', '#2a4f8f', '#7a4a2a', '#4f7f8a', '#8a3a2a', '#2e6b6b'];
const ROOFC = ['#cbbfa8', '#c4b79e', '#d3c7b0', '#bfb29a', '#d8cdb8'];

// facade shader: small punched windows with painted shutters, a door, grime toward the ground, lit windows at night
export function buildingMaterial() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, metalness: 0 });
  m.onBeforeCompile = sh => {
    sh.uniforms.uNight = U.night; sh.uniforms.uSky = U.sky; sh.uniforms.uLit = U.lit;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 wp; varying vec3 vWp; varying vec2 vFac; varying vec3 vWP;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvWp = wp; vFac = uv; vWP = (modelMatrix * vec4(position, 1.)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vWp; varying vec2 vFac; varying vec3 vWP; uniform float uNight; uniform vec3 uSky; uniform float uLit;
      float hh(vec3 p){ p = fract(p*vec3(.1031,.1030,.0973)); p += dot(p, p.yxz+33.33); return fract((p.x+p.y)*p.z); }
      float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); float a = hh(vec3(i,1.)), b = hh(vec3(i+vec2(1,0),1.)), c = hh(vec3(i+vec2(0,1),1.)), d = hh(vec3(i+vec2(1,1),1.)); return mix(mix(a,b,f.x), mix(c,d,f.x), f.y); }
      vec3 shutCol(float r){ return r < .17 ? vec3(.18,.43,.56) : r < .34 ? vec3(.23,.49,.36) : r < .5 ? vec3(.16,.31,.56) : r < .64 ? vec3(.48,.29,.16) : r < .78 ? vec3(.31,.5,.54) : r < .9 ? vec3(.54,.23,.16) : vec3(.18,.42,.42); }
      float gWin = 0.; float gLit = 0.;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      { float gn = vn(vWP.xz * .9 + vWP.y * .2) * .6 + vn(vWP.xz * 4.1 - vWP.y * 1.3) * .4; diffuseColor.rgb *= .9 + .16 * gn;
        diffuseColor.rgb *= mix(.72, 1., smoothstep(0., 2.2, vWP.y)); }
      if (vFac.x >= 0. && vWp.x > 0.) {
        vec2 cs = vWp.xy; vec2 q = vFac / cs; vec2 id = floor(q); vec2 f = fract(q);
        float seed = fract(vWp.z / 1000.) * 97.;
        float ty = floor(vWp.z / 1000.);
        float r = hh(vec3(id, seed));
        float wx = .36, wy0 = .36, wy1 = .74;
        if (ty == 1.) { wx = .40; wy0 = .44; wy1 = .70; }
        float ground = step(id.y, .5);
        float doorBay = floor(hh(vec3(seed, 2.1, 4.)) * 3.);
        float isDoor = ground * step(abs(id.x - doorBay), .5);
        float skip = step(.72, r) * (1. - isDoor);
        if (isDoor > .5) { wx = .3; wy0 = .0; wy1 = .72; }
        vec2 fw = fwidth(q) * 1.2;
        float win = smoothstep(wx-fw.x, wx+fw.x, f.x) * (1.-smoothstep(1.-wx-fw.x, 1.-wx+fw.x, f.x))
                  * smoothstep(wy0-fw.y, wy0+fw.y, f.y) * (1.-smoothstep(wy1-fw.y, wy1+fw.y, f.y)) * (1. - skip);
        float lod = clamp(max(fw.x, fw.y) * 2.5 - .35, 0., 1.);
        win = mix(win, (1.-2.*wx)*(wy1-wy0)*.8, lod);
        float sr = hh(vec3(seed, 1.7, 9.));
        vec3 sc = shutCol(sr);
        float inX = (f.x - wx) / (1. - 2.*wx), inY = (f.y - wy0) / (wy1 - wy0);
        float open = step(.45, hh(vec3(id.yx, seed + 3.)));
        vec3 glass = mix(vec3(.05,.05,.06), uSky * .5, .25);
        vec3 slat = sc * (.85 + .15 * step(.5, fract(inY * 9.)));
        vec3 wc = open > .5 ? glass : slat;
        if (isDoor > .5) wc = mix(sc * .8, vec3(.35,.22,.13), step(.5, sr));
        // shutter leaves beside an open window
        float leaf = (1. - isDoor) * open * (1. - skip) * (1. - lod) * (smoothstep(wx - .18, wx - .17, f.x) * (1. - smoothstep(wx - .01, wx, f.x)) + smoothstep(1. - wx, 1. - wx + .01, f.x) * (1. - smoothstep(1. - wx + .17, 1. - wx + .18, f.x))) * step(wy0, f.y) * step(f.y, wy1);
        diffuseColor.rgb = mix(diffuseColor.rgb, slat, leaf);
        // reveal: dark rim inside the opening
        float rim = win * (1. - smoothstep(0., .06, min(min(inX, 1.-inX) * (1.-2.*wx) * cs.x, min(inY, 1.-inY) * (wy1-wy0) * cs.y) )) * (1. - lod);
        diffuseColor.rgb = mix(diffuseColor.rgb, wc, win);
        diffuseColor.rgb *= 1. - rim * .45;
        // a little stain under each window sill
        float st = (1. - skip) * (1. - isDoor) * smoothstep(wy0, wy0 - .25, f.y) * step(wy0 - .25, f.y) * smoothstep(wx, wx + .1, f.x) * (1. - smoothstep(1. - wx - .1, 1. - wx, f.x));
        diffuseColor.rgb *= 1. - st * .1 * (1. - lod);
        gWin = win * open * (1. - isDoor);
        gLit = win * (1. - isDoor) * step(hh(vec3(id.yx, seed * 1.3)), uLit) * step(.35, hh(vec3(id, seed + 11.))) * (1. - lod * .5);
      }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      roughnessFactor = mix(roughnessFactor, .25, gWin);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      totalEmissiveRadiance += gLit * uNight * vec3(1.0, .66, .34) * 1.5;`);
  };
  return m;
}

function groundMaterial() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .97 });
  m.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvWP = (modelMatrix * vec4(position, 1.)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vWP;
      float hh(vec3 p){ p = fract(p*vec3(.1031,.1030,.0973)); p += dot(p, p.yxz+33.33); return fract((p.x+p.y)*p.z); }
      float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); float a = hh(vec3(i,1.)), b = hh(vec3(i+vec2(1,0),1.)), c = hh(vec3(i+vec2(0,1),1.)), d = hh(vec3(i+vec2(1,1),1.)); return mix(mix(a,b,f.x), mix(c,d,f.x), f.y); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      { float n = vn(vWP.xz * .08) * .5 + vn(vWP.xz * .6) * .3 + vn(vWP.xz * 3.7) * .2;
        diffuseColor.rgb *= .84 + .3 * n;
        float pebble = step(.93, hh(vec3(floor(vWP.xz * 6.), 3.))); diffuseColor.rgb *= 1. - pebble * .12; }`);
  };
  return m;
}

export function buildTown(scene) {
  const R = mulberry(7114);
  const bld = new GB(), plain = new GB(), gnd = new GB(), green = new GB(), dark = new GB();
  const houses = [];

  // —— ground: town area dirt + streets + plaza paving ——
  const G0 = -420, G1 = 420, step = 20;
  for (let x = G0; x < G1; x += step) for (let z = G0; z < G1; z += step) gnd.flat(x, x + step, z, z + step, 0, '#c9ad84');
  gnd.flat(-420, 420, STREET.z0, STREET.z1, .02, '#b59a76');
  gnd.flat(AVE.x0, AVE.x1, -420, 420, .021, '#b59a76');
  gnd.flat(PLAZA.x0, PLAZA.x1, PLAZA.z0, PLAZA.z1, .03, '#ddd0b4');
  for (let x = PLAZA.x0; x < PLAZA.x1; x += 2) gnd.flat(x, x + .06, PLAZA.z0, PLAZA.z1, .035, '#c8b996');
  gnd.flat(LOT.x0, LOT.x1, LOT.z0, LOT.z1, .025, '#d0a878');
  // goal stones on the lot
  for (const gx of [LOT.x0 + 1.5, LOT.x1 - 1.5]) for (const gz of [-1.4, 1.4]) plain.box(gx - .25, gx + .25, 0, .4, gz - .25, gz + .25, '#a49a8c');

  // —— houses on a jittered plot grid ——
  const reserved = [
    [HOME.x0 - 1.6, HOME.x1 + 1.6, HOME.z0 - 1.6, HOME.z1 + 1.6],
    [LOT.x0 - .5, LOT.x1 + .5, LOT.z0 - .5, LOT.z1 + .5],
    [MOSQUE.x0 - 3, MOSQUE.x1 + 3, MOSQUE.z0 - 3, MOSQUE.z1 + 3],
    [PLAZA.x0, PLAZA.x1, PLAZA.z0, PLAZA.z1],
    [-420, 420, STREET.z0 - 1, STREET.z1 + 1],
    [AVE.x0 - 1, AVE.x1 + 1, -420, 420],
    [SNAG_ROOF.x0 - 2, SNAG_ROOF.x1 + 2, SNAG_ROOF.z0 - 1, SNAG_ROOF.z1 + .2],
  ];
  const hit = (x0, x1, z0, z1) => reserved.some(r => x1 > r[0] && x0 < r[1] && z1 > r[2] && z0 < r[3]);
  const P = 13;
  function house(x0, x1, z0, z1, storeys, o = {}) {
    const fh = 3.1 + R() * .3, h = o.h ?? storeys * fh + .3;
    const wall = o.wall || FACADE[Math.floor(R() * FACADE.length)], roof = o.roof || ROOFC[Math.floor(R() * ROOFC.length)];
    const ty = R() < .7 ? 0 : 1, bay = 2.6 + R() * 1.0;
    bld.box(x0, x1, 0, h, z0, z1, wall, roof, { facade: true, wp: [bay, fh, ty * 1000 + R() * 97] });
    houses.push({ x0, x1, z0, z1, h, wall });
    const w = x1 - x0, d = z1 - z0, pw = .25, ph = .55 + R() * .5;
    if (!o.noParapet) {
      plain.box(x0, x1, h, h + ph, z0, z0 + pw, wall); plain.box(x0, x1, h, h + ph, z1 - pw, z1, wall);
      plain.box(x0, x0 + pw, h, h + ph, z0 + pw, z1 - pw, wall); plain.box(x1 - pw, x1, h, h + ph, z0 + pw, z1 - pw, wall);
      // crenellated top on some
      if (R() < .25) for (let x = x0 + .6; x < x1 - .6; x += 1.2) plain.box(x, x + .5, h + ph, h + ph + .25, z1 - pw, z1, wall);
    }
    if (o.bare) return;
    // roof clutter: stair hut, water tanks, dishes, plants, laundry
    if (w > 6 && d > 6 && R() < .6) { const s = 2.2 + R() * .8, px = x0 + .4 + R() * (w - s - .8), pz = z0 + .4 + R() * (d - s - .8); plain.box(px, px + s, h, h + 2.3, pz, pz + s * 1.1, wall, roof); dark.box(px + .5, px + 1.3, h, h + 1.95, pz + s * 1.1, pz + s * 1.1 + .03, SHUT[Math.floor(R() * SHUT.length)]); }
    const tanks = R() < .7 ? 1 + Math.floor(R() * 2) : 0;
    for (let k = 0; k < tanks; k++) {
      const px = x0 + 1 + R() * (w - 2), pz = z0 + 1 + R() * (d - 2), r = .45 + R() * .25, col = R() < .6 ? '#2b2b2e' : R() < .5 ? '#e8e8e4' : '#3a6fa8';
      for (const [ox, oz] of [[-r * .7, -r * .7], [r * .7, -r * .7], [-r * .7, r * .7], [r * .7, r * .7]]) plain.box(px + ox - .04, px + ox + .04, h, h + .7, pz + oz - .04, pz + oz + .04, '#6a6660');
      plain.cyl(px, pz, r, h + .7, h + .7 + r * 2.2, col, 12);
    }
    if (R() < .35) { const px = x0 + 1 + R() * (w - 2), pz = z0 + 1 + R() * (d - 2); plain.cyl(px, pz, .45, h + .4, h + .48, '#eeeeea', 12); plain.box(px - .03, px + .03, h, h + .45, pz - .03, pz + .03, '#888'); }
    if (R() < .3) { const px = x0 + .8 + R() * (w - 1.6), pz = z0 + .8; for (let k = 0; k < 4; k++) { const c = ['#d83a2e', '#f2c14e', '#3a7dc4', '#ffffff', '#4caf7a', '#e57fa8'][Math.floor(R() * 6)]; plain.box(px + k * .6, px + k * .6 + .45, h + .9, h + 1.6, pz + 1.5, pz + 1.52, c); } plain.box(px - .2, px + 2.6, h + 1.6, h + 1.62, pz + 1.5, pz + 1.52, '#555'); }
    if (R() < .3) { const px = x0 + .6 + R() * (w - 1.2), pz = z0 + .6 + R() * (d - 1.2); plain.cyl(px, pz, .25, h, h + .35, '#b4583a', 8); green.cyl(px, pz, .35, h + .35, h + .8, '#4f8f3a', 8); }
  }
  for (let gx = -16; gx <= 16; gx++) for (let gz = -16; gz <= 16; gz++) {
    const cx = gx * P + (R() - .5) * 2, cz = gz * P + (R() - .5) * 2;
    const dist = Math.hypot(cx, cz);
    if (dist > 215 + R() * 20) continue;
    // a plot holds 1–2 houses
    const w = 9.5 + R() * 1.6, d = 9.5 + R() * 1.6;
    const x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2;
    if (hit(x0, x1, z0, z1)) continue;
    const storeys = dist < 60 ? 1 + Math.floor(R() * 2.6) : 1 + Math.floor(R() * 2.2);
    if (R() < .25) {
      const xm = x0 + w * (.4 + R() * .2);
      house(x0, xm - .05, z0, z1, storeys); house(xm + .05, x1, z0, z1, Math.max(1, storeys + (R() < .5 ? 1 : -1)));
    } else house(x0, x1, z0, z1, storeys);
  }
  // the roof the boy climbs at sunset, next to the wire
  house(SNAG_ROOF.x0, SNAG_ROOF.x1, SNAG_ROOF.z0, SNAG_ROOF.z1, 2, { h: SNAG_ROOF.h, wall: '#e6d3b0', bare: true });
  // houses lining the lot (north and south walls of the lot) are from the grid; add a low wall where gaps are
  plain.box(LOT.x0, LOT.x1, 0, 1.2, LOT.z0 - .3, LOT.z0, '#e2cfac'); plain.box(LOT.x0, LOT.x1, 0, 1.2, LOT.z1, LOT.z1 + .3, '#e2cfac');
  plain.box(LOT.x1, LOT.x1 + .3, 0, 1.2, LOT.z0, LOT.z1, '#e2cfac');

  // —— the family house (roof terrace detail in props.js) ——
  bld.box(HOME.x0, HOME.x1, 0, HOME.h, HOME.z0, HOME.z1, '#f2ebdd', '#d9c6a4', { facade: true, wp: [3.2, 3.2, 0 * 1000 + 41.3] });
  houses.push({ ...HOME, home: true });
  const ph = HOME.par, pw = .22, Hh = HOME.h;
  plain.box(HOME.x0, HOME.x1, Hh, Hh + ph, HOME.z0, HOME.z0 + pw, '#f2ebdd'); plain.box(HOME.x0, HOME.x1, Hh, Hh + ph, HOME.z1 - pw, HOME.z1, '#f2ebdd');
  plain.box(HOME.x0, HOME.x0 + pw, Hh, Hh + ph, HOME.z0 + pw, HOME.z1 - pw, '#f2ebdd'); plain.box(HOME.x1 - pw, HOME.x1, Hh, Hh + ph, HOME.z0 + pw, HOME.z1 - pw, '#f2ebdd');
  plain.box(HOME.x0 - .05, HOME.x1 + .05, Hh + ph, Hh + ph + .06, HOME.z0 - .05, HOME.z0 + pw + .05, '#3f86a8');   // painted coping, blue
  plain.box(HOME.x0 - .05, HOME.x1 + .05, Hh + ph, Hh + ph + .06, HOME.z1 - pw - .05, HOME.z1 + .05, '#3f86a8');
  plain.box(HOME.x0 - .05, HOME.x0 + pw + .05, Hh + ph, Hh + ph + .06, HOME.z0, HOME.z1, '#3f86a8'); plain.box(HOME.x1 - pw - .05, HOME.x1 + .05, Hh + ph, Hh + ph + .06, HOME.z0, HOME.z1, '#3f86a8');
  // stair hut (NW corner of the roof)
  const SH = { x0: -5 + pw, x1: -2.2, z0: -5 + pw, z1: -2.4, h: 2.45 };
  plain.box(SH.x0, SH.x1, Hh, Hh + SH.h, SH.z0, SH.z1, '#efe6d4', '#cdbb9a');
  plain.box(SH.x0 - .08, SH.x1 + .08, Hh + SH.h, Hh + SH.h + .1, SH.z0 - .08, SH.z1 + .08, '#3f86a8');
  dark.box(-4.25, -3.2, Hh, Hh + 2.1, SH.z1, SH.z1 + .01, '#1a1612');   // door opening (the door itself is a prop)

  // —— the mosque ——
  const M = MOSQUE;
  bld.box(M.x0, M.x1, 0, M.h, M.z0, M.z1, '#f6f1e6', '#e9e1d0', { facade: true, wp: [3.0, 3.6, 1 * 1000 + 13.7] });
  const pm = '#f6f1e6';
  plain.box(M.x0, M.x1, M.h, M.h + .8, M.z0, M.z0 + .3, pm); plain.box(M.x0, M.x1, M.h, M.h + .8, M.z1 - .3, M.z1, pm);
  plain.box(M.x0, M.x0 + .3, M.h, M.h + .8, M.z0, M.z1, pm); plain.box(M.x1 - .3, M.x1, M.h, M.h + .8, M.z0, M.z1, pm);
  for (let x = M.x0 + .3; x < M.x1 - .3; x += 1.1) { plain.box(x, x + .5, M.h + .8, M.h + 1.15, M.z0, M.z0 + .3, pm); plain.box(x, x + .5, M.h + .8, M.h + 1.15, M.z1 - .3, M.z1, pm); }
  // arcade of arches on the plaza side (north face)
  for (let x = M.x0 + 1.4; x < M.x1 - 2; x += 2.6) dark.box(x, x + 1.4, 0, 3.4, M.z0 - .01, M.z0, '#3a2e24');
  plain.box(M.x0, M.x1, 3.9, 4.15, M.z0 - .12, M.z0, '#2f8c8a');   // turquoise tile band
  // drum + dome + finial
  const D = M.dome;
  plain.cyl(D.x, D.z, D.r * .82, M.h, M.h + 2.4, '#f6f1e6', 28);
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; dark.box(D.x + Math.cos(a) * D.r * .83 - .2, D.x + Math.cos(a) * D.r * .83 + .2, M.h + .7, M.h + 1.8, D.z + Math.sin(a) * D.r * .83 - .2, D.z + Math.sin(a) * D.r * .83 + .2, '#2a2a33'); }
  const domeM = new THREE.Mesh(new THREE.SphereGeometry(D.r * .86, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#43a7a0', roughness: .45, metalness: .1 }));
  domeM.scale.y = 1.15; domeM.position.set(D.x, M.h + 2.4, D.z); domeM.castShadow = domeM.receiveShadow = true; scene.add(domeM);
  const gold = new THREE.MeshStandardMaterial({ color: '#d9a640', roughness: .3, metalness: .8 });
  const fin = new THREE.Mesh(new THREE.CylinderGeometry(.06, .08, 2.2, 8), gold); fin.position.set(D.x, M.h + 2.4 + D.r * .86 * 1.15 + 1.0, D.z); scene.add(fin);
  for (const k of [0, 1]) { const b = new THREE.Mesh(new THREE.SphereGeometry(.28 - k * .08, 12, 8), gold); b.position.set(D.x, M.h + 2.4 + D.r * 1.0 + .4 + k * .7, D.z); scene.add(b); }
  const cres = new THREE.Mesh(new THREE.TorusGeometry(.42, .08, 8, 24, Math.PI * 1.35), gold); cres.position.set(D.x, M.h + 2.4 + D.r * 1.0 + 2.25, D.z); cres.rotation.z = Math.PI * .83; scene.add(cres);
  // minaret: square base, octagonal shaft, balcony, upper shaft, small dome; loudspeakers
  const N = M.min;
  plain.box(N.x - 2.1, N.x + 2.1, 0, 6, N.z - 2.1, N.z + 2.1, '#f6f1e6', '#e9e1d0');
  plain.cyl(N.x, N.z, N.r * 1.1, 6, N.bal, '#f6f1e6', 8);
  plain.box(N.x - 1.8, N.x + 1.8, 13.8, 14.2, N.z - 1.8, N.z + 1.8, '#2f8c8a');
  for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * Math.PI * 2; dark.box(N.x + Math.cos(a) * N.r * 1.06 - .12, N.x + Math.cos(a) * N.r * 1.06 + .12, 16, 17.6, N.z + Math.sin(a) * N.r * 1.06 - .12, N.z + Math.sin(a) * N.r * 1.06 + .12, '#2a2a33'); }
  plain.cyl(N.x, N.z, N.r * 1.75, N.bal, N.bal + .35, '#efe7d6', 16);
  for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; plain.box(N.x + Math.cos(a) * N.r * 1.68 - .05, N.x + Math.cos(a) * N.r * 1.68 + .05, N.bal + .35, N.bal + 1.25, N.z + Math.sin(a) * N.r * 1.68 - .05, N.z + Math.sin(a) * N.r * 1.68 + .05, '#efe7d6'); }
  plain.cyl(N.x, N.z, N.r * 1.75, N.bal + 1.2, N.bal + 1.32, '#2f8c8a', 16, true);
  plain.cyl(N.x, N.z, N.r * .9, N.bal + .35, N.h - 2, '#f6f1e6', 8);
  plain.cyl(N.x, N.z, N.r * 1.15, N.h - 2, N.h - 1.7, '#2f8c8a', 8);
  const mdome = new THREE.Mesh(new THREE.ConeGeometry(N.r * 1.05, 3.4, 16), new THREE.MeshStandardMaterial({ color: '#43a7a0', roughness: .45 })); mdome.position.set(N.x, N.h - .05, N.z); mdome.castShadow = true; scene.add(mdome);
  const mfin = new THREE.Mesh(new THREE.CylinderGeometry(.04, .05, 1.6, 6), gold); mfin.position.set(N.x, N.h + 2.3, N.z); scene.add(mfin);
  const mcres = new THREE.Mesh(new THREE.TorusGeometry(.26, .05, 6, 18, Math.PI * 1.35), gold); mcres.position.set(N.x, N.h + 3.25, N.z); mcres.rotation.z = Math.PI * .83; scene.add(mcres);
  // loudspeaker horns on the upper shaft
  const horns = new THREE.Group(); const hornM = new THREE.MeshStandardMaterial({ color: '#d8d8d2', roughness: .5, metalness: .2 });
  for (let i = 0; i < 4; i++) {
    const a = i / 4 * Math.PI * 2 + Math.PI / 4, hg = new THREE.Group();
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(.34, .09, .7, 16, 1, true), hornM); cone.rotation.x = Math.PI / 2; cone.position.z = .35; hg.add(cone);
    const back = new THREE.Mesh(new THREE.CylinderGeometry(.12, .12, .22, 12), hornM); back.rotation.x = Math.PI / 2; hg.add(back);
    const inner = new THREE.Mesh(new THREE.CircleGeometry(.32, 16), new THREE.MeshStandardMaterial({ color: '#1b1b1e', roughness: .9 })); inner.position.z = .69; hg.add(inner);
    hg.position.set(N.x + Math.cos(a) * N.r * 1.0, N.h - 4.2, N.z + Math.sin(a) * N.r * 1.0); hg.rotation.y = Math.atan2(Math.cos(a), Math.sin(a)); hg.rotation.x = .25;
    horns.add(hg);
  }
  horns.traverse(o => { if (o.isMesh) o.castShadow = true; });
  scene.add(horns);
  // minaret lantern ring (lit at night), green
  const lampM = new THREE.MeshStandardMaterial({ color: '#103a2a', emissive: '#3dff9a', emissiveIntensity: 0 });
  const lampRing = new THREE.Mesh(new THREE.TorusGeometry(N.r * 1.78, .06, 6, 48), lampM); lampRing.rotation.x = Math.PI / 2; lampRing.position.set(N.x, N.bal + 1.33, N.z); scene.add(lampRing);

  // —— market lane awnings along the avenue near the plaza ——
  const AWN = ['#2a3f8f', '#e8a33a', '#c0392b', '#2f7f6f', '#e2c044', '#6a3a8a'];
  for (let z = -60; z < 80; z += 6.5) {
    if (z > STREET.z0 - 4 && z < STREET.z1 + 4) continue;
    for (const side of [-1, 1]) {
      if (R() < .35) continue;
      const x = side < 0 ? AVE.x0 : AVE.x1, c = AWN[Math.floor(R() * AWN.length)];
      const xa = side < 0 ? x - .1 : x + 1.6, xb = side < 0 ? x - 1.6 : x + .1;
      plain.box(Math.min(xa, xb), Math.max(xa, xb), 2.4, 2.55, z, z + 4.6, c);
      for (let k = 0; k < 3; k++) { const cc = ['#e0503a', '#f0b030', '#7aa83a', '#d8722a', '#b03a5a'][Math.floor(R() * 5)]; const px = side < 0 ? x - 1.3 : x + .4; plain.box(px, px + .9, 0, .55, z + .4 + k * 1.4, z + 1.4 + k * 1.4, '#8a6a48', cc); }
    }
  }

  // —— palms ——
  const palms = [[-26, 14], [-20, 22], [-60, 12], [-30, 48], [-62, 30], [-8, 30], [14, 25], [36, -14], [-24, -22], [60, -30], [-80, -10], [80, 40], [26, 30], [-44, 52], [3, -18], [44, 40], [-100, 60], [110, -60], [-130, -90], [70, 100]];
  const trunkM = new THREE.MeshStandardMaterial({ color: '#7a5f44', roughness: .95 }), frondM = new THREE.MeshStandardMaterial({ color: '#4f8a3c', roughness: .8, side: THREE.DoubleSide });
  const tg = new GB(), fg = new GB();
  for (const [px, pz] of palms) {
    const H = 7 + R() * 5, lean = (R() - .5) * .3, leanD = R() * Math.PI * 2;
    const top = [px + Math.cos(leanD) * lean * H, H, pz + Math.sin(leanD) * lean * H];
    for (let k = 0; k < 8; k++) {
      const u0 = k / 8, u1 = (k + 1) / 8, r = .26 - u0 * .08;
      const cx0 = px + (top[0] - px) * u0 * u0, cz0 = pz + (top[2] - pz) * u0 * u0, cx1 = px + (top[0] - px) * u1 * u1, cz1 = pz + (top[2] - pz) * u1 * u1;
      tg.cyl((cx0 + cx1) / 2, (cz0 + cz1) / 2, r, H * u0, H * u1 + .05, k % 2 ? '#7a5f44' : '#6c533c', 8, false);
    }
    const nf = 11;
    for (let f = 0; f < nf; f++) {
      const a = f / nf * Math.PI * 2 + R() * .3, L = 3 + R() * 1.4, droop = .5 + R() * .5;
      const pts = []; for (let i = 0; i <= 6; i++) { const u = i / 6; pts.push([top[0] + Math.cos(a) * L * u, top[1] + .3 + Math.sin(u * 1.6) * .9 - u * u * droop * 2.2, top[2] + Math.sin(a) * L * u]); }
      for (let i = 0; i < 6; i++) {
        const w0 = .5 * Math.sin((i / 6) * Math.PI) + .08, w1 = .5 * Math.sin(((i + 1) / 6) * Math.PI) + .08, p0 = pts[i], p1 = pts[i + 1];
        const nx = -Math.sin(a), nz = Math.cos(a);
        fg.quad([p0[0] - nx * w0, p0[1] - .05, p0[2] - nz * w0], [p0[0] + nx * w0, p0[1] - .05, p0[2] + nz * w0], [p1[0] + nx * w1, p1[1] - .05, p1[2] + nz * w1], [p1[0] - nx * w1, p1[1] - .05, p1[2] - nz * w1], [0, 1, 0], i % 2 ? '#4f8a3c' : '#5c9a44');
      }
    }
  }
  const trunks = new THREE.Mesh(tg.build(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95 }));
  const fronds = new THREE.Mesh(fg.build(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, side: THREE.DoubleSide }));
  for (const m of [trunks, fronds]) { m.castShadow = m.receiveShadow = true; scene.add(m); }

  // —— power poles + wires along the main street ——
  for (const p of POLES) {
    plain.box(p.x - .13, p.x + .13, 0, p.h, p.z - .13, p.z + .13, '#5a4a3a');
    plain.box(p.x - .1, p.x + .1, p.h - .7, p.h - .55, p.z - .9, p.z + .9, '#5a4a3a');
  }
  const wireM = new THREE.MeshStandardMaterial({ color: '#1c1c1e', roughness: .6 });
  for (let i = 0; i < POLES.length - 1; i++) for (const dz of [-.75, .75]) {
    const a = POLES[i], b = POLES[i + 1], pts = [];
    for (let k = 0; k <= 16; k++) { const u = k / 16; pts.push(new THREE.Vector3(a.x + (b.x - a.x) * u, a.h - .62 - Math.sin(u * Math.PI) * .7, a.z + dz)); }
    const w = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, .022, 4), wireM); w.castShadow = true; scene.add(w);
  }

  // —— distant hills (sunrise and sunset silhouettes) ——
  const hill = new GB();
  for (let i = 0; i < 70; i++) {
    const a = i / 70 * Math.PI * 2 + R() * .05, d = 650 + R() * 900, r = 160 + R() * 260, hgt = 30 + R() * 110 * (Math.cos(a) > .3 ? 1.4 : 1);
    const cx = Math.cos(a) * d, cz = Math.sin(a) * d, seg = 10;
    const col = ['#b89a6e', '#a88d64', '#9b8a62', '#8f8a5e', '#c2a578'][Math.floor(R() * 5)];
    for (let k = 0; k < seg; k++) {
      const a0 = k / seg * Math.PI * 2, a1 = (k + 1) / seg * Math.PI * 2;
      const p0 = [cx + Math.cos(a0) * r, 0, cz + Math.sin(a0) * r * .7], p1 = [cx + Math.cos(a1) * r, 0, cz + Math.sin(a1) * r * .7], tp = [cx, hgt, cz];
      const n = new THREE.Vector3().crossVectors(new THREE.Vector3(p1[0] - p0[0], 0, p1[2] - p0[2]), new THREE.Vector3(tp[0] - p0[0], hgt, tp[2] - p0[2])).normalize();
      hill.tri(p1, p0, tp, [-n.x, -n.y, -n.z].map(v => -v), col);
    }
  }
  const hills = new THREE.Mesh(hill.build(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true }));
  hills.receiveShadow = false; scene.add(hills);
  // olive groves / scrub outside the town
  const scrub = new GB();
  for (let i = 0; i < 900; i++) { const a = R() * Math.PI * 2, d = 235 + R() * 380, x = Math.cos(a) * d, z = Math.sin(a) * d, r = .8 + R() * 1.6; scrub.cyl(x, z, r, 0, r * 1.3, R() < .5 ? '#6f7f44' : '#7d8a4c', 6); }

  const matB = buildingMaterial();
  const meshes = [
    new THREE.Mesh(bld.build(), matB),
    new THREE.Mesh(plain.build(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9 })),
    new THREE.Mesh(gnd.build(), groundMaterial()),
    new THREE.Mesh(green.build(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85 })),
    new THREE.Mesh(dark.build(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7 })),
    new THREE.Mesh(scrub.build(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, flatShading: true })),
  ];
  for (const m of meshes) { m.castShadow = true; m.receiveShadow = true; scene.add(m); }
  meshes[2].castShadow = false;
  return { houses, horns, lampM, lampRing, mats: { matB } };
}
