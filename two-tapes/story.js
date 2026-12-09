// Timeline: the single source of truth for camera, words, sounds, captions and the OSD.
// Coordinates in metres; x east, −z north (down the corridor). yaw 0 = facing north, +π/2 = facing west.
import { track, monotone } from '/core/lib.js';

const PI = Math.PI;
export const DUR = 72.8;

export const T = {
  rollIn: .35,             // picture rolls in (the operator is already talking)
  title: [1.3, 6.4],       // camcorder title generator: TAPE 1 / ROOM 108
  walk1: [.9, 8.4],
  zoom: [8.9, 9.9], unzoom: [11.0, 11.6],
  read1: [14.8, 21.4],     // notice fully framed and steady
  door1: 25.0,
  droop: [25.8, 26.3], marker: [26.6, 27.0, 27.5], noteOn: 27.9, tilt: [28.0, 28.9],
  hush1: [30.8, 32.4],     // breath held, digital silence
  tear: [32.4, 33.4],      // the tape breaks: one year removed
  tape2: 33.4,
  walk2: [35.2, 44.0],
  read2: [46.2, 52.6],
  push: [53.6, 57.4],
  hush2: [55.6, 59.8],
  lampOff: 62.6,
  back: [64.2, 65.7],
  setDown: [65.8, 66.8],
  leave: [67.2, 71.2],
  batBlink: 69.0,
  recOff: 71.9,
};
export const tapeOf = t => t < T.tape2 ? 1 : 2;
// tape time: the handheld noise of tape 2 restarts where tape 1's walk began, so its first frame matches tape 1's
export const tau = t => t < T.tape2 ? t : t - T.tape2 + T.walk1[0];

export const LINES = [
  { id: 'o1', t: .25, who: 'ME' },
  { id: 'p1', t: 4.0, who: 'PA' },
  { id: 'o2', t: 19.6, who: 'ME' },
  { id: 'o3', t: 25.3, who: 'ME' },
  { id: 'p2', t: 34.8, who: 'PA' },
  { id: 'o4', t: 37.4, who: 'ME' },
  { id: 'o5', t: 50.4, who: 'ME' },
  { id: 'o6', t: 59.9, who: 'ME' },
  { id: 'p3', t: 64.4, who: 'PA' },
];
export const CHIMES = [{ t: 3.2, tape: 1 }, { t: 34.0, tape: 2 }];   // "Class dismissed" comes without one: the lamp click is its cue

const S0 = [0.15, 2.0];
const N1 = [-0.62, -10.8];        // reading position, tape 1
const N2 = [-0.73, -10.95];       // tape 2: closer, and to the right, on the column of handwritten notes
export const POS = track([
  [0, S0], [.9, S0], [8.4, [0.1, -7.4]], [11.6, [0.1, -7.45]], [13.0, [-0.3, -9.6]], [13.7, N1], [21.5, N1],
  [22.4, [-0.2, -11.9]], [25.0, [0.08, -15.6]], [28.0, [0.08, -15.62]], [28.9, [0.1, -15.82]], [32.4, [0.1, -15.82]],
  [33.39, [0.1, -15.82]], [33.4, S0], [35.2, S0], [44.0, [0.0, -9.6]], [45.4, N2], [52.7, N2],
  [53.6, [-0.25, -11.3]], [57.4, [0.14, -15.88]], [64.2, [0.14, -15.88]], [65.7, [0.1, -14.3]], [73, [0.1, -14.3]],
]);
export const YAW = monotone([
  [0, 0], [12.6, 0], [13.9, PI / 2], [21.5, PI / 2], [22.6, 0.02], [33.39, 0.0],
  [33.4, 0], [44.0, 0], [45.4, PI / 2], [52.8, PI / 2], [53.9, 0.01], [72, 0.0],
]);
export const PITCH = monotone([
  [0, -0.03], [8.4, -0.03], [8.9, 0.0], [11.6, -0.02], [14.0, -0.02], [21.4, -0.02], [25.0, -0.04],
  [25.8, -0.04], [26.3, -0.6], [28.0, -0.58], [28.9, 0.0], [33.39, 0.0],
  [33.4, -0.03], [44.0, -0.03], [46.2, -0.02], [52.6, -0.02], [57.4, 0.0], [64.2, 0.0], [65.7, -0.02],
  [65.8, -0.02], [66.8, 0.47], [73, 0.47],
]);
// camera height offset from 1.56 m: crouch to be parallel with the notice, lower to the notes on the door, set down on the floor
export const CAMH = monotone([
  [0, 0], [13.7, 0], [14.4, -0.26], [21.4, -0.26], [22.1, 0], [25.8, 0], [26.3, -0.14], [28.0, -0.14], [28.9, -0.06], [33.39, -0.06],
  [33.4, 0], [45.4, 0], [46.2, -0.24], [52.6, -0.24], [53.3, 0], [55.0, 0], [57.4, -0.16], [64.2, -0.16], [65.7, -0.05],
  [65.8, -0.05], [66.65, -1.47], [66.8, -1.46], [73, -1.46],
]);
// horizontal field of view (degrees)
export const FOV = monotone([[0, 52], [8.9, 52], [9.9, 22], [11.0, 22], [11.6, 52], [55.5, 52], [57.4, 44], [64.2, 44], [65.7, 52], [73, 52]]);
// autofocus distance (m): the lamp hunt, the notices, the door
export const FOCUS = monotone([
  [0, .3], [.5, .4], [1.0, 6], [1.3, 3.4], [8.9, 3.4], [9.9, 5], [10.1, 30], [10.35, 8.6], [10.6, 5.2], [10.85, 9.1], [11.6, 4],
  [13.3, 2], [13.9, .35], [14.2, .55], [14.5, .47], [21.4, .47], [22.2, 4], [25.0, 1.2], [26.3, 1.0], [28.6, .4], [28.9, .78], [29.2, .72], [33.39, .72],
  [33.4, 3.4], [44.0, 3.4], [45.6, 1], [45.9, .38], [46.2, .52], [52.6, .52], [53.4, 4], [56.5, 1.2], [57.4, .5], [57.7, .62], [58.0, .55], [64.2, .55],
  [65.7, 1.8], [66.9, .4], [67.3, 2.6], [67.6, 2.2], [73, 2.2],
]);
export const APER = monotone([[0, 3], [8.9, 3], [9.9, 12], [11.0, 12], [11.6, 3], [55.5, 3], [57.4, 4.5], [64.2, 4.5], [65.7, 3], [73, 3]]);
// hand tremor / unease (0 calm … 1 shaking): tape 1 impatient, tape 2 calm
export const FEAR = monotone([[0, .35], [8, .3], [14, .25], [22, .4], [25, .5], [30.8, .55], [33.39, .55], [33.4, .12], [72, .12]]);
// gait size: tape 1 brisk, tape 2 slow and steady
export const GAIT = t => t < T.tape2 ? 1.0 : 0.62;
export const HOLD = t => (t > T.hush1[0] - .1 && t < T.hush1[1] + .2) || t > T.setDown[1] - .05 ? 0 : 1;

export function clock(t) {
  if (t < T.tape2) return t < 18.0 ? 'AM  2:11' : 'AM  2:12';
  return t < 52.0 ? 'AM  2:11' : 'AM  2:12';
}
export const date = t => t < T.tape2 ? 'OCT.14.1996' : 'OCT.14.1997';
export const battery = t => t < T.tape2 ? 3 : 1;
