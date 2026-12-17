// The hero's skeleton, shared by every medium. Poses are angle sets, blended with easing; each medium draws the same joints its own way.
// Units: the hero is ~200 tall, origin between the feet, facing +x. Angles: 0 = straight down, positive = forward.
import { lerp, clamp } from '/core/lib.js';
const S = Math.sin, PI = Math.PI;
const BASE = { lean: 0, hip: 0, tL: 0, kL: 0, tR: 0, kR: 0, sL: .1, eL: .2, sR: -.1, eR: .2, head: 0, crouch: 0 };
const POSES = {
  stand: () => ({}),
  walk: ph => ({ tL: .45 * S(ph), tR: -.45 * S(ph), kL: -.5 * Math.max(0, -S(ph)), kR: -.5 * Math.max(0, S(ph)), sL: -.35 * S(ph), sR: .35 * S(ph), eL: .3, eR: .3, hip: -3 * Math.abs(S(ph)) }),
  tiptoe: ph => ({ lean: .22, tL: .35 * S(ph) + .1, tR: -.35 * S(ph) + .1, kL: -.9 * Math.max(0, -S(ph)) - .2, kR: -.9 * Math.max(0, S(ph)) - .2, sL: .9, eL: 1.6, sR: 1.2, eR: 1.4, hip: 10, head: .1 }),
  run: ph => ({ lean: .38, tL: .9 * S(ph), tR: -.9 * S(ph), kL: -1.5 * Math.max(0, -S(ph)) - .3, kR: -1.5 * Math.max(0, S(ph)) - .3, sL: -.9 * S(ph), sR: .9 * S(ph), eL: 1.4, eR: 1.4, hip: -10 * Math.abs(S(ph)) + 4, head: -.1 }),
  crouch: () => ({ lean: .5, tL: 1.4, kL: -2.4, tR: 1.1, kR: -2.2, sL: 1.2, eL: 1.2, sR: 1.0, eR: 1.4, hip: 58, head: -.15 }),
  reach: () => ({ lean: .3, tL: .5, kL: -.4, tR: -.2, kR: -.1, sR: 1.9, eR: .1, sL: .4, eL: .6, hip: 6 }),
  grab: () => ({ lean: .55, tL: .8, kL: -1, tR: .1, kR: -.4, sR: 1.2, eR: .2, sL: .3, eL: .8, hip: 26, head: .2 }),
  dive: () => ({ lean: 1.35, tL: -.4, kL: -.3, tR: -.7, kR: -.6, sR: 2.9, eR: .1, sL: 2.6, eL: .2, hip: -20 }),
  sprawl: () => ({ lean: 1.57, tL: -.1, kL: -.2, tR: .1, kR: -.4, sR: 2.9, eR: 0, sL: 2.7, eL: .3, hip: 80, head: .3 }),
  climb: ph => ({ lean: 0, tL: .6 + .5 * S(ph), kL: -1.2 - .4 * S(ph), tR: .6 - .5 * S(ph), kR: -1.2 + .4 * S(ph), sL: 2.9 + .25 * S(ph), eL: -.3, sR: 2.9 - .25 * S(ph), eR: .3, head: -.25 }),
  slip: () => ({ lean: -.4, tL: -.6, kL: -.3, tR: .4, kR: -.9, sL: 3.0, eL: .1, sR: 2.2, eR: -.4, head: -.4 }),
  swipe: () => ({ lean: .1, tL: .25, kL: -.2, tR: -.15, kR: -.1, sR: 1.5, eR: .25, sL: .2, eL: .5 }),
  push: () => ({ lean: .45, tL: .6, kL: -.6, tR: -.5, kR: -.1, sR: 1.6, eR: .3, sL: 1.5, eL: .4, hip: 8 }),
  sit: () => ({ lean: -.08, tL: 1.57, kL: -1.57, tR: 1.57, kR: -1.57, sL: .6, eL: 1.0, sR: .7, eR: 1.0, hip: 46 }),
  shock: () => ({ lean: -.2, tL: .1, kL: -.1, tR: -.1, kR: -.1, sL: .9, eL: 1.8, sR: .9, eR: 1.8, head: -.15 }),
};
export function pose(name, ph = 0) { return { ...BASE, ...(POSES[name] || POSES.stand)(ph) }; }
export function mix(a, b, u) { const o = {}; for (const k in BASE) o[k] = lerp(a[k], b[k], clamp(u)); return o; }
function lim(x, y, l1, l2, a1, a2) {
  const ex = x + S(a1) * l1, ey = y + Math.cos(a1) * l1, a = a1 + a2;
  return [[x, y], [ex, ey], [ex + S(a) * l2, ey + Math.cos(a) * l2]];
}
// joints of a pose. Torso leans forward around the hip.
export function joints(a) {
  const hipY = -96 + a.hip;
  const hip = [0, hipY];
  const ch = [hip[0] + S(a.lean) * 62, hipY - Math.cos(a.lean) * 62];          // shoulder line
  const neck = [hip[0] + S(a.lean) * 72, hipY - Math.cos(a.lean) * 72];
  const hd = [neck[0] + S(a.lean + a.head) * 26, neck[1] - Math.cos(a.lean + a.head) * 26];
  const L = lim(hip[0] - 4, hipY, 48, 48, a.tL, a.kL), R = lim(hip[0] + 4, hipY, 48, 48, a.tR, a.kR);
  const AL = lim(ch[0] - 3, ch[1], 38, 36, a.sL, a.eL), AR = lim(ch[0] + 3, ch[1], 38, 36, a.sR, a.eR);
  return { hip, ch, neck, hd, hr: 24, L, R, AL, AR, lean: a.lean, head: a.head };
}
