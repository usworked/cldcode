// The hero on set: light rigs, reflections, the hat trick.
import { add, sub, mul, mv, mm, nrm, rotX, rotZ, rotY, RAD, lerp, clamp, mixM, mixV, euler, twos } from './util.js';
import { rig, REST, HANDS } from './rig.js';
import { frameYZ } from './util.js';
import { sculpt } from './sculpt.js';
import { mixPose } from './move.js';

export const LOOK = {
  // moonlight from behind the tower, a breath of fill from the left
  street: { lights: [{ d: [.10, .62, .80], c: [1, .90, .70], k: .95, wrap: .12, rim: 1.5, spec: .9 }, { d: [-.80, .45, -.45], c: [.80, .66, .92], k: .30, wrap: .4, rim: .5, spec: .3 }], amb: [.55, .42, .58, .12], rim: [1, .80, .42, 1.1] },
  front: { lights: [{ d: [-.55, .62, .60], c: [1, .92, .76], k: .98, wrap: .16, rim: 1.0, spec: 1 }, { d: [.8, .2, -.4], c: [.75, .55, .85], k: .22, wrap: .3, rim: 1.2, spec: .3 }], amb: [.50, .38, .52, .11], rim: [1, .80, .42, 1.0] },
};
export function fig(g, C, pose, look, o = {}) {
  const b = pose.Mc ? pose : rig(pose), fy = o.floor ?? b.s.at[1];
  if (o.reflect) sculpt(g, C, b, look, { fine: false, shadow: false, ss: 1, ...o, flip: true, floor: fy, floorShadow: 0, alpha: o.reflect });
  b.img = sculpt(g, C, b, look, { fine: true, ss: 1.5, ...o, floor: o.floorShadow ? fy : null }); return b;
}
// Raise the hat with one hand. k: 0 on the head → 1 fully raised. Returns a pose with `hat` and the hand set in world space.
// up = where the hat goes, relative to where it sits, in head-yaw space (right, up, forward); tilt = degrees the brim tips.
export function tipHat(pose, k, { side = 'R', up = [.16, .34, .10], tilt = [-10, -16], reachK = 1, grip = [.108, .010, .098] } = {}) {
  const sg = side === 'R' ? 1 : -1, b0 = rig({ ...pose, hat: true }), on = b0.hat, root = b0.root;
  let p = add(on.p, mul(mv(root, [up[0] * sg, up[1], up[2]]), k)); const M = mm(mixM(on.M, mm(root, euler(0, tilt[0], tilt[1] * sg)), clamp(k * 1.3)), [[1, 0, 0], [0, 1, 0], [0, 0, 1]]);
  const fd = nrm(mv(M, [-.62 * sg, .28, -.55])), pn = nrm(mv(M, [-.25 * sg, -.92, -.15]));
  let wp = sub(add(p, mv(M, [grip[0] * sg, grip[1], grip[2]])), mul(fd, .150)); const sh = (side === 'R' ? b0.r : b0.l).S, v = sub(wp, sh), L = Math.hypot(...v), REACH = .528; if (L > REACH) { const e = mul(v, 1 - REACH / L); p = sub(p, e); wp = sub(wp, e); } // the hat never leaves the hand
  const W = { s: 'w', p: wp, y: fd, z: pn }, key = 'h' + side;
  const out = { ...pose, hat: k > .001 ? { p, M } : true, ['g' + side]: 'brim', ['e' + side]: [.9 * sg, -.5, .1] };
  if (reachK < 1) { // the hand on its way to the brim, blended in world space
    const h0 = side === 'R' ? b0.r : b0.l, q = reachK; out[key] = { s: 'w', p: add(mixV(h0.W, W.p, q), mul(mv(root, [sg * .10, 0, .10]), Math.sin(q * Math.PI))), y: nrm(mixV(h0.M[1], W.y, q)), z: nrm(mixV(h0.M[2], W.z, q)) }; }
  else out[key] = W;
  return out;
}

// World-space hand target whose grip point (given in the hand's own frame) sits on `p`. y = finger direction, z = palm normal.
export function hold(p, y, z, off = [0, .150, .050]) { const M = frameYZ(nrm(y), nrm(z)); return { s: 'w', p: sub(p, mv(M, off)), y: M[1], z: M[2] }; }
// A hat hanging from the pinch of hand `side`: its crown is where the fingertips meet.
export function hang(b, side, M, off = [0, .160, .046], at = [0, .108, .030]) { const h = side === 'R' ? b.r : b.l; return { p: sub(add(h.W, mv(h.M, off)), mv(M, at)), M }; }
