// Pose library and choreography helpers. Angles in radians; IK hand targets in character space
// (array = root-local point; {j, off} = relative to a joint after grounding).
import { clamp, lerp, eio, ss } from '/core/lib.js';
import { POSE0, blendPose } from './people.js';

const hipH = D => D.thigh + D.shin + .045;

export function lib(D) {
  const H = hipH(D), chest = H + D.torso * .56, ear = H + D.torso + D.neck + D.headR * .95;
  const stand = { lean: .02, headP: .04 };
  const P = {
    stand,
    standArms: { ...stand, flexL: .05, flexR: .05, abdL2: .1, abdR2: .1, elbL: .12, elbR: .12 },
    // standing in prayer: right hand over left on the chest, gaze down to the place of prostration
    qiyam: { lean: .03, headP: .38, handL: [.025, chest - .01, D.torso * .34 + .015], handR: [-.012, chest + .012, D.torso * .37 + .02], poleL: [1, -.6, -.5], poleR: [-1, -.6, -.5], handRotL: [0, -1.25, 0], handRotR: [0, -1.25, 0] },
    // opening: hands raised beside the ears, palms toward the qibla
    takbir: { lean: .02, headP: .1, handL: [D.shW + .035, ear, .05], handR: [-D.shW - .035, ear, .05], poleL: [1, -1, -.15], poleR: [-1, -1, -.15], handRotL: [0, 0, 0], handRotR: [0, 0, 0] },
    // bowing: back flat, hands on the knees
    ruku: { lean: 1.5, headP: .05, hipL: -.06, hipR: -.06, handL: { j: 'kneeL', off: [0, .055, .045] }, handR: { j: 'kneeR', off: [0, .055, .045] }, poleL: [1, .2, -.4], poleR: [-1, .2, -.4], handRotL: [-.3, 0, 0], handRotR: [-.3, 0, 0] },
    itidal: { lean: .02, headP: .2, flexL: .04, flexR: .04, abdL2: .08, abdR2: .08, elbL: .1, elbR: .1 },
    // prostration: knees, hands, forehead on the ground
    sujud: { lean: 2.18, headP: -.62, hipL: .12, hipR: .12, kneeL: 1.69, kneeR: 1.69, ankL: .15, ankR: .15, abdL: .025, abdR: .025, handL: { j: 'head', off: [.16, -.06, -.02] }, handR: { j: 'head', off: [-.16, -.06, -.02] }, poleL: [1, 1, .2], poleR: [-1, 1, .2], handRotL: [-1.2, 0, 0], handRotR: [-1.2, 0, 0], sujudTouch: 1 },
    // sitting on the heels between prostrations / for the testimony
    jalsa: { lean: .08, headP: .28, hipL: 1.5, hipR: 1.5, kneeL: 2.95, kneeR: 2.95, ankL: -1.2, ankR: -1.2, abdL: .1, abdR: .1, handL: { j: 'kneeL', off: [0, .07, -.07] }, handR: { j: 'kneeR', off: [0, .07, -.07] }, poleL: [1, -.3, -.3], poleR: [-1, -.3, -.3], handRotL: [-1.35, 0, 0], handRotR: [-1.35, 0, 0] },
    tash: { lean: .08, headP: .3, hipL: 1.5, hipR: 1.5, kneeL: 2.95, kneeR: 2.95, ankL: -1.2, ankR: -1.2, abdL: .1, abdR: .1, handL: { j: 'kneeL', off: [0, .07, -.07] }, handR: { j: 'kneeR', off: [0, .09, -.03] }, poleL: [1, -.3, -.3], poleR: [-1, -.3, -.3], handRotL: [-1.35, 0, 0], handRotR: [-1.0, 0, 0], pointR: 1 },
    salamR: { lean: .08, headP: .1, headY: -1.05, hipL: 1.5, hipR: 1.5, kneeL: 2.95, kneeR: 2.95, ankL: -1.2, ankR: -1.2, abdL: .1, abdR: .1, handL: { j: 'kneeL', off: [0, .07, -.07] }, handR: { j: 'kneeR', off: [0, .07, -.07] }, poleL: [1, -.3, -.3], poleR: [-1, -.3, -.3], handRotL: [-1.35, 0, 0], handRotR: [-1.35, 0, 0] },
    salamL: { lean: .08, headP: .1, headY: 1.05, hipL: 1.5, hipR: 1.5, kneeL: 2.95, kneeR: 2.95, ankL: -1.2, ankR: -1.2, abdL: .1, abdR: .1, handL: { j: 'kneeL', off: [0, .07, -.07] }, handR: { j: 'kneeR', off: [0, .07, -.07] }, poleL: [1, -.3, -.3], poleR: [-1, -.3, -.3], handRotL: [-1.35, 0, 0], handRotR: [-1.35, 0, 0] },
    // sitting on the heels holding the tasbih in the lap
    dhikr: { lean: .12, headP: .45, hipL: 1.5, hipR: 1.5, kneeL: 2.95, kneeR: 2.95, ankL: -1.2, ankR: -1.2, abdL: .14, abdR: .14, handL: { j: 'pelvis', off: [.05, .1, .24] }, handR: { j: 'pelvis', off: [-.04, .12, .26] }, poleL: [1, -.5, -.3], poleR: [-1, -.5, -.3], handRotL: [-.8, -.6, 0], handRotR: [-.8, -.6, 0], gripR: .5 },
    // kneeling on one knee (beside the bed)
    kneel: { lean: .45, headP: .3, hipL: 1.35, kneeL: 1.45, hipR: .05, kneeR: 1.65, ankL: .1, ankR: .2, abdL: .1, abdR: .05 },
    // lying on the back
    lie: { lie: -Math.PI / 2, ground: 0, lean: 0, headP: -.1, flexL: .1, flexR: .1, abdL2: .25, abdR2: .25, elbL: .4, elbR: .4 },
    // curled on the side under the blanket
    curl: { lie: -Math.PI / 2, ground: 0, lean: .3, headP: .3, hipL: 1.1, hipR: 1.0, kneeL: 1.6, kneeR: 1.5, flexL: 1.2, flexR: 1.0, elbL: 1.6, elbR: 1.5 },
    // a step back from the parapet, beckoning
    beckon: { lean: .02, headP: -.15, flexR: 2.2, abdR2: .55, elbR: .9, handRotR: [.5, 0, 0], flexL: .05, abdL2: .1, elbL: .15 },
    wave: { lean: .02, headP: -.1, flexR: 2.7, abdR2: .7, elbR: .5, flexL: .05, abdL2: .1, elbL: .15 },
    // "one minute": right index finger raised
    finger: { lean: -.05, headP: -.35, flexR: 1.75, abdR2: .32, elbR: 1.15, twR: .2, pointR: 1, handRotR: [.25, 0, 0], flexL: .1, abdL2: .12, elbL: .3 },
    // waving someone off without looking (palm flick)
    waveOff: { lean: .05, headP: -.5, flexR: 1.1, abdR2: .9, elbR: 1.4, handRotR: [.4, .8, 0] },
    // flying the kite: left holds the spool at the belly, right hand up on the line
    kite: { lean: -.08, headP: -.85, handL: [.05, H + D.torso * .25, .2], handR: [-.05, H + D.torso + .2, .32], poleL: [1, -.6, -.4], poleR: [-1, -.3, -.4], gripL: .8, gripR: .8, hipL: .06, hipR: -.1 },
    holdUp: { lean: -.12, headP: -.55, flexR: 2.95, abdR2: .2, elbR: .2, gripR: .9, flexL: 2.7, abdL2: .3, elbL: .4, gripL: .9 },
    reach: { lean: -.05, headP: -.95, flexR: 3.0, abdR2: .15, elbR: .05, flexL: .4, abdL2: .4, elbL: .5, hipR: .1 },
    sitBed: { lean: .1, headP: .2, hipL: 1.4, hipR: 1.4, kneeL: 1.45, kneeR: 1.45, flexL: .3, flexR: .3, elbL: .6, elbR: .6 },
    stretch: { lean: -.12, headP: -.3, flexL: 3.0, flexR: 3.0, abdL2: .35, abdR2: .35, elbL: .2, elbR: .2, hipL: 1.4, hipR: 1.4, kneeL: 1.45, kneeR: 1.45 },
    crouch: { lean: .55, headP: -.2, hipL: 1.6, hipR: 1.6, kneeL: 2.4, kneeR: 2.4, ankL: -.6, ankR: -.6, flexL: .9, flexR: .9, elbL: .9, elbR: .9 },
    // washing: bent over the basin, hands cupped under the tap
    wash: { lean: .7, headP: .2, hipL: .5, hipR: .5, kneeL: .7, kneeR: .7, ankL: -.2, ankR: -.2, flexL: .9, flexR: .9, abdL2: -.05, abdR2: -.05, elbL: 1.3, elbR: 1.3, twL: -.4, twR: -.4, handRotL: [0, -1, 0], handRotR: [0, -1, 0] },
    clutch: { lean: .3, headP: .35, flexL: .5, abdL2: .1, elbL: 1.9, twL: -.6, flexR: .2, elbR: .4, abdR2: .15 },
  };
  return P;
}

// a pose by name, mixed with overrides
export function P(D, name, over) { const L = lib(D); return { ...POSE0, ...(L[name] || {}), ...(over || {}) }; }

// keys: [[t, name|poseObj, dur], ...] — from time t the pose blends into `name` over `dur` (eased)
export function seq(D, keys, t, over = {}) {
  const L = lib(D), get = k => typeof k[1] === 'string' ? { ...POSE0, ...L[k[1]] } : { ...POSE0, ...k[1] };
  let cur = get(keys[0]);
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i]; if (t < k[0]) break;
    const u = eio(clamp((t - k[0]) / (k[2] || .5)));
    cur = blendPose(cur, get(k), u);
  }
  return { ...cur, ...over };
}

// a full rak'ah cycle at a given tempo: returns keys starting at t0 (seconds), scale s (1 = real-time film tempo)
export function rakah(t0, s = 1, o = {}) {
  const k = []; let t = t0;
  const add = (name, dur, hold) => { k.push([t, name, dur * s]); t += (dur + hold) * s; };
  if (o.takbir !== false) { add('takbir', .45, .35); }
  add('qiyam', .5, o.stand ?? .9);
  add('takbir', .35, .05);
  add('ruku', .65, o.bow ?? .7);
  add('itidal', .55, .35);
  add('sujud', .85, o.pros ?? .8);
  add('jalsa', .6, .35);
  add('sujud', .6, o.pros2 ?? .8);
  if (o.end) { add('tash', .6, o.tash ?? 1.0); add('salamR', .45, .35); add('salamL', .55, .35); add('dhikr', .5, 0); }
  else add('qiyam', .8, .2);
  k.end = t;
  return k;
}

// walking / running cycles (phase in radians); amplitude a (0 walk .. 1 run)
export function gait(phase, a = 0, o = {}) {
  const s = Math.sin(phase), c = Math.cos(phase), A = lerp(.42, .85, a);
  return {
    hipL: A * s + lerp(0, .25, a), hipR: -A * s + lerp(0, .25, a),
    kneeL: lerp(.25, .5, a) + lerp(.55, 1.6, a) * Math.max(0, -c), kneeR: lerp(.25, .5, a) + lerp(.55, 1.6, a) * Math.max(0, c),
    ankL: .1 * s, ankR: -.1 * s,
    flexL: -lerp(.35, .8, a) * s + lerp(0, .3, a), flexR: lerp(.35, .8, a) * s + lerp(0, .3, a), abdL2: .12, abdR2: .12,
    elbL: lerp(.25, 1.5, a), elbR: lerp(.25, 1.5, a), lean: lerp(.04, .32, a) + (o.lean || 0), headP: lerp(.02, -.15, a),
    twist: .08 * s * (1 - a * .5), side: .03 * c,
  };
}
export const bounce = (phase, a = 0) => Math.abs(Math.sin(phase)) * lerp(.02, .09, a);
