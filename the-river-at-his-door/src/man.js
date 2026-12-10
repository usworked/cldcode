// The young man: a small figure, never seen close. Capsule limbs on a hierarchical rig; poses blend by eased keyframes.
// Facing +z in his own frame (x = his left, y up). Heights in metres. Arms are solved with a two-bone IK to hand targets,
// so palms land where prayer puts them (on the knees in ruku', flat on the floor in sujood, on the thighs in jalsa).
import * as THREE from 'three';
import { mesh } from './engine/memphis.js';
import { M, lerp, io } from './lib.js';

const SKIN = '#B9774E', HAIR = '#2B2840';
export const MAN_COLS = { hoodie: '#FF5A5F', hood2: '#E04449', jeans: '#2F5BFF', shoe: '#FFFFFF', cap: '#FFFFFF' };
const UA = 0.28, FA = 0.27;   // upper arm, forearm (to the hand's centre)

const cap = (r, len, seg = 8) => new THREE.CapsuleGeometry(r, len, 4, seg);
export function buildMan(parent, o = {}) {
  const C = { ...MAN_COLS, ...o };
  const root = new THREE.Group(); parent.add(root);
  const hips = new THREE.Group(); root.add(hips);
  mesh(cap(0.12, 0.07, 10).rotateZ(Math.PI / 2), M(C.jeans), 0, 0, 0, hips);
  const spine = new THREE.Group(); hips.add(spine);
  mesh(cap(0.14, 0.36, 12).translate(0, 0.3, 0), M(C.hoodie, { pat: 6, patCol: C.hood2, patScale: 0.09 }), 0, 0, 0, spine);
  mesh(new THREE.TorusGeometry(0.095, 0.032, 6, 14).rotateX(Math.PI / 2), M(C.hood2), 0, 0.555, -0.03, spine);
  const head = new THREE.Group(); head.position.set(0, 0.6, 0); spine.add(head);
  mesh(cap(0.04, 0.05, 6), M(SKIN), 0, 0.02, 0, head);
  mesh(new THREE.SphereGeometry(0.112, 16, 12), M(SKIN), 0, 0.15, 0.01, head);
  mesh(new THREE.SphereGeometry(0.119, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), M(HAIR), 0, 0.165, -0.008, head);
  const kufi = mesh(new THREE.SphereGeometry(0.125, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.42), M(C.cap, { pat: 1, patCol: '#E9E4F7', patScale: 0.035 }), 0, 0.18, 0, head);
  kufi.visible = false;
  const arm = (s) => {
    const sh = new THREE.Group(); sh.position.set(s * 0.18, 0.47, 0); spine.add(sh);
    mesh(cap(0.047, UA - 0.06).translate(0, -UA / 2, 0), M(C.hoodie), 0, 0, 0, sh);
    const el = new THREE.Group(); el.position.set(0, -UA, 0); sh.add(el);
    mesh(cap(0.042, FA - 0.08).translate(0, -FA / 2 + 0.01, 0), M(C.hoodie), 0, 0, 0, el);
    mesh(new THREE.SphereGeometry(0.048, 10, 8), M(SKIN), 0, -FA, 0, el);
    return { sh, el, s };
  };
  const leg = (s) => {
    const hp = new THREE.Group(); hp.position.set(s * 0.085, -0.02, 0); hips.add(hp);
    mesh(cap(0.064, 0.32).translate(0, -0.21, 0), M(C.jeans), 0, 0, 0, hp);
    const kn = new THREE.Group(); kn.position.set(0, -0.43, 0); hp.add(kn);
    mesh(cap(0.054, 0.32).translate(0, -0.2, 0), M(C.jeans), 0, 0, 0, kn);
    const an = new THREE.Group(); an.position.set(0, -0.42, 0); kn.add(an);
    mesh(new THREE.BoxGeometry(0.095, 0.065, 0.21).translate(0, -0.02, 0.05), M(C.shoe), 0, 0, 0, an);
    return { hp, kn, an };
  };
  return { root, hips, spine, head, kufi, aL: arm(1), aR: arm(-1), lL: leg(1), lR: leg(-1) };
}

// ---- Poses: hip height y, hip forward z, spine bend sp, head nod hd; hands hL/hR (targets in his frame) with elbow poles pL/pR;
//      legs {f hip flexion, k knee bend, a ankle}
const L = (f = 0, k = 0, a = 0) => ({ f, k, a });
const v = (x, y, z) => [x, y, z];
export const POSE = {
  stand:  { y: 0.93, z: 0, sp: 0, hd: 0, hL: v(0.23, 0.74, 0.02), hR: v(-0.23, 0.74, 0.02), pL: v(0.3, 0, -1), pR: v(-0.3, 0, -1), lL: L(), lR: L() },
  // qiyam: standing, right hand over the left on the chest, gaze lowered
  qiyam:  { y: 0.93, z: 0, sp: 0.03, hd: 0.3, hL: v(0.03, 1.2, 0.16), hR: v(-0.01, 1.23, 0.18), pL: v(1, -1, -0.3), pR: v(-1, -1, -0.3), lL: L(), lR: L() },
  // takbir: hands raised beside the ears
  takbir: { y: 0.93, z: 0, sp: 0, hd: 0.08, hL: v(0.19, 1.52, 0.07), hR: v(-0.19, 1.52, 0.07), pL: v(0.6, -1, 0), pR: v(-0.6, -1, 0), lL: L(), lR: L() },
  // ruku': back flat and level with the head, hands on the knees
  ruku:   { y: 0.9, z: -0.1, sp: 1.5, hd: -0.05, hL: v(0.11, 0.5, 0.0), hR: v(-0.11, 0.5, 0.0), pL: v(0.4, 0, -1), pR: v(-0.4, 0, -1), lL: L(0.05, 0.06, 0), lR: L(0.05, 0.06, 0) },
  // sujood: knees, toes, palms and forehead on the ground; elbows lifted away from the sides
  sujood: { y: 0.47, z: -0.06, sp: 2.12, hd: 0.25, hL: v(0.17, 0.04, 0.52), hR: v(-0.17, 0.04, 0.52), pL: v(1, 1.2, -0.4), pR: v(-1, 1.2, -0.4), lL: L(0.38, 1.98, 0.9), lR: L(0.38, 1.98, 0.9) },
  // jalsa: sitting back on the heels, hands resting on the thighs near the knees
  jalsa:  { y: 0.27, z: -0.08, sp: 0.06, hd: 0.3, hL: v(0.11, 0.33, 0.27), hR: v(-0.11, 0.33, 0.27), pL: v(1, 0, -1), pR: v(-1, 0, -1), lL: L(1.55, 2.95, 1.25), lR: L(1.55, 2.95, 1.25) },
  // seated on a chair, hands on a desk
  sit:    { y: 0.5, z: 0, sp: 0.18, hd: 0.25, hL: v(0.16, 0.76, 0.42), hR: v(-0.16, 0.76, 0.42), pL: v(1, -0.6, -0.4), pR: v(-1, -0.6, -0.4), lL: L(1.5, 1.5, 0), lR: L(1.5, 1.5, 0) },
  // seated, holding a phone low in both hands, head bowed over it
  sitPhone: { y: 0.5, z: 0, sp: 0.3, hd: 0.6, hL: v(0.05, 0.82, 0.34), hR: v(-0.05, 0.82, 0.34), pL: v(1, -1, 0), pR: v(-1, -1, 0), lL: L(1.5, 1.45, 0), lR: L(1.45, 1.55, 0) },
  // crouching at the water's edge, hands down in the water
  crouch: { y: 0.36, z: -0.06, sp: 0.7, hd: 0.3, hL: v(0.12, 0.03, 0.56), hR: v(-0.12, 0.03, 0.56), pL: v(1, 0.3, 0), pR: v(-1, 0.3, 0), lL: L(2.05, 2.5, 0.45), lR: L(2.05, 2.5, 0.45) },
  // sitting on the edge of the bed, hands on the mattress
  bedEdge: { y: 0.5, z: 0, sp: 0.12, hd: 0.35, hL: v(0.26, 0.5, -0.05), hR: v(-0.26, 0.5, -0.05), pL: v(1, 0, -1), pR: v(-1, 0, -1), lL: L(1.45, 1.35, 0), lR: L(1.4, 1.45, 0) },
};
const mixA = (a, b, u) => a.map((x, i) => lerp(x, b[i], u));
export function mixPose(a, b, u) {
  if (u <= 0) return a; if (u >= 1) return b;
  const m = (x, y) => lerp(x, y, u);
  const ml = (p, q) => ({ f: m(p.f, q.f), k: m(p.k, q.k), a: m(p.a, q.a) });
  return { y: m(a.y, b.y), z: m(a.z, b.z), sp: m(a.sp, b.sp), hd: m(a.hd, b.hd), hL: mixA(a.hL, b.hL, u), hR: mixA(a.hR, b.hR, u),
    pL: mixA(a.pL, b.pL, u), pR: mixA(a.pR, b.pR, u), lL: ml(a.lL, b.lL), lR: ml(a.lR, b.lR) };
}
// a pose track: [[t, poseName, blend?], ...]: each key is reached at its time, blending over `blend` seconds before it
export function poseAt(track, t, bl = 0.6) {
  let p = POSE[track[0][1]];
  for (let i = 1; i < track.length; i++) {
    const [tk, name, b = bl] = track[i];
    if (t >= tk) p = POSE[name]; else if (t > tk - b) { p = mixPose(p, POSE[name], io((t - (tk - b)) / b)); break; } else break;
  }
  return p;
}
export function walkPose(ph, k = 1) {
  const s = Math.sin(ph), c = Math.cos(ph);
  return { y: 0.93 + 0.022 * Math.abs(c) * k, z: 0, sp: 0.05 * k, hd: 0.08,
    hL: v(0.22, 0.76, -0.2 * s * k), hR: v(-0.22, 0.76, 0.2 * s * k), pL: v(0.3, 0, -1), pR: v(-0.3, 0, -1),
    lL: L(0.48 * s * k, 0.45 * Math.max(0, -c) * k + 0.08, 0), lR: L(-0.48 * s * k, 0.45 * Math.max(0, c) * k + 0.08, 0) };
}

// ---- two-bone IK for an arm, everything in the spine's frame
const _T = new THREE.Vector3(), _P = new THREE.Vector3(), _U = new THREE.Vector3(), _F = new THREE.Vector3(), _X = new THREE.Vector3(), _Y = new THREE.Vector3(), _Z = new THREE.Vector3();
const _M = new THREE.Matrix4(), _Mi = new THREE.Matrix4(), _B = new THREE.Matrix4();
function solveArm(arm, toSpine, target, pole) {
  _T.set(target[0], target[1], target[2]).applyMatrix4(toSpine).sub(arm.sh.position);
  _P.set(pole[0], pole[1], pole[2]).transformDirection(toSpine);
  const d = Math.min(Math.max(_T.length(), 0.03), UA + FA - 1e-4);
  const tn = _T.normalize();
  const cosA = Math.min(1, Math.max(-1, (UA * UA + d * d - FA * FA) / (2 * UA * d)));
  const pp = _P.sub(tn.clone().multiplyScalar(_P.dot(tn)));
  if (pp.lengthSq() < 1e-8) pp.set(0, 0, -1).sub(tn.clone().multiplyScalar(-tn.z));
  pp.normalize();
  _U.copy(tn).multiplyScalar(cosA).addScaledVector(pp, Math.sqrt(1 - cosA * cosA)).normalize();   // upper arm direction
  _F.copy(tn).multiplyScalar(d).addScaledVector(_U, -UA).normalize();                              // forearm direction
  _Y.copy(_U).negate();
  _Z.copy(_F).addScaledVector(_U, -_F.dot(_U));
  if (_Z.lengthSq() < 1e-8) _Z.copy(pp).negate(); _Z.normalize();
  _X.crossVectors(_Y, _Z).normalize();
  _B.makeBasis(_X, _Y, _Z);
  arm.sh.quaternion.setFromRotationMatrix(_B);
  arm.el.rotation.set(-Math.acos(Math.min(1, Math.max(-1, _U.dot(_F)))), 0, 0);
}
export function applyPose(r, p) {
  r.hips.position.set(0, p.y, p.z);
  r.spine.rotation.set(p.sp, 0, 0);
  r.head.rotation.set(p.hd, 0, 0);
  for (const k of ['lL', 'lR']) { const l = p[k], leg = r[k]; leg.hp.rotation.set(-l.f, 0, 0); leg.kn.rotation.set(l.k, 0, 0); leg.an.rotation.set(-l.a, 0, 0); }
  r.hips.updateMatrix(); r.spine.updateMatrix();
  _M.multiplyMatrices(r.hips.matrix, r.spine.matrix);      // spine frame → his frame
  _Mi.copy(_M).invert();                                   // his frame → spine frame
  solveArm(r.aL, _Mi, p.hL, p.pL);
  solveArm(r.aR, _Mi, p.hR, p.pR);
}
