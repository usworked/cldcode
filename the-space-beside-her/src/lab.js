// Look-development boards (model sheet, expressions, style frames): ?lab=<name>, t = panel index.
import * as THREE from 'three';
import { P } from './acting.js';
import { HOME } from './town.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const Hh = HOME.h;
const POSES = ['stand', 'takbir', 'qiyam', 'ruku', 'sujud', 'jalsa', 'tash', 'salamR', 'dhikr', 'kneel', 'beckon', 'finger', 'kite', 'holdUp', 'wash', 'clutch'];
const FACES = [
  ['neutral', {}], ['smile', { smile: .9, cheekUp: .6 }], ['grin', { smile: 1, mouthOpen: .6, cheekUp: .8 }], ['scrunch', { squeeze: 1, smile: -.6, brow: -.6 }],
  ['worried', { brow: .9, smile: -.4, open: 1.05 }], ['terrified', { open: 1.3, brow: 1, mouthOpen: .6, smile: -.6, pupil: .7 }], ['crying', { brow: 1, open: .45, tear: 1, mouthOpen: .45, smile: -.9, red: 1, blush: .5 }], ['peace', { open: 0, closedArc: 1, smile: .25 }],
  ['sad smile', { brow: .7, smile: .35, open: .8, tear: .3 }], ['wince', { squeeze: 1, brow: .8, smile: -.7, knit: 1 }], ['determined', { brow: -.7, open: .9, smile: -.2, knit: .6 }], ['realize', { open: 1.32, brow: 1.1, mouthOpen: .35, smile: -.3, pupil: .6, drop: .4 }],
];
export const LAB = {
  // studio: one character, 3/4 front-left view; t = pose index (+100 = boy)
  studio(w, t) {
    const i = Math.round(t) % 100, name = POSES[i % POSES.length], isBoy = t >= 100;
    const C = isBoy ? w.boy : w.mom; C.root.visible = true;
    const x = -1.2, z = .2;
    w.pose(C, P(C.D, name, { x, y: Hh + .006, z, yaw: Math.PI / 2 }));
    C.setFace({ open: name === 'sujud' ? 0 : .85, smile: .2 });
    const look = V(x + .25, Hh + (isBoy ? .62 : .85), z);
    return { cam: { pos: look.clone().add(V(2.4, .45, -3.1)), look, fov: 30 }, clock: 10, az: 120, ao: .6, band: { follow: look, w: .4, aperK: .5 } };
  },
  // model sheet: pose index t on the roof, mother left / boy right, side view
  pose(w, t) {
    const i = Math.round(t) % POSES.length, name = POSES[i];
    const { mom, boy, matM, matB, ROOF } = w;
    matM.g.visible = matB.g.visible = true;
    mom.root.visible = boy.root.visible = true;
    w.pose(mom, P(mom.D, name, { x: ROOF.matM.x - .45, y: Hh + .006, z: ROOF.matM.z, yaw: ROOF.qiblaYaw }));
    w.pose(boy, P(boy.D, name, { x: ROOF.matB.x - .35, y: Hh + .007, z: ROOF.matB.z, yaw: ROOF.qiblaYaw }));
    mom.setFace({ open: name === 'sujud' ? 0 : .8, smile: .2 }); boy.setFace({ open: .9, smile: .3 });
    const ang = (t % 1) * Math.PI * 2;
    const look = V(.1, Hh + .55, 1.6);
    return { cam: { pos: look.clone().add(V(Math.sin(ang) * 0 + .3, 1.0, 4.6)), look, fov: 30 }, clock: 9.5, az: 160, band: { follow: look, w: .3, aperK: 2 } };
  },
  face(w, t) {
    const i = (Math.round(t) % 100) % FACES.length, which = Math.floor(t / 100);
    const P0 = which ? w.mom : w.boy; P0.root.visible = true;
    w.pose(P0, P(P0.D, 'stand', { x: 0, y: Hh, z: 0, yaw: 0 }));
    P0.setFace(FACES[i][1]);
    const h = w.jointWorld(P0, 'head');
    return { cam: { pos: h.clone().add(V(.08, .03, .62)), look: h.clone().add(V(0, -.01, 0)), fov: 24, near: .02 }, clock: 9.5, az: 150, band: { follow: h, w: .2, aperK: 1.5 } };
  },
  wide(w, t) {
    const i = Math.round(t);
    const hours = [5.6, 12.3, 15.9, 18.1, 20.5][i] ?? 9;
    const tgt = V(-6, 3, 4);
    return { cam: { pos: tgt.clone().add(V(95, 120, 130)), look: tgt, fov: 28 }, clock: hours, band: { follow: V(0, Hh, 0), w: .05, aperK: 45 } };
  },
  roof(w, t) {
    const { mom, boy, matM, matB, ROOF } = w; matM.g.visible = matB.g.visible = true; mom.root.visible = true;
    w.pose(mom, P(mom.D, 'sujud', { x: ROOF.matM.x - .3, y: Hh + .006, z: ROOF.matM.z, yaw: ROOF.qiblaYaw }));
    w.roof.blanket.visible = true; w.roof.blanket.position.set(1.4, Hh + .5, -4.1); w.roof.blanket.scale.set(.8, .22, .42);
    const look = V(0, Hh, 0);
    return { cam: { pos: V(0.01, Hh + 26, 0.01), look, fov: 26, up: V(0, 0, -1) }, clock: [5.9, 12.3, 20.5][Math.round(t)] ?? 12, band: { follow: V(ROOF.matM.x, Hh, ROOF.matM.z), w: .08, aperK: 30 } };
  },
};
