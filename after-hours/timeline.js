// Timeline: shots, narration cues, blocks. Plain data (no imports) so build tools can read it in node.
// [id, block, dur, sound events [[t, type]...]]
export const SHOTS = [
  ['H1', 1, 1.0, [[0, 'tick'], [.5, 'tick']]], ['H2', 1, .5, [[0, 'eyes']]], ['H3', 1, 1.0, [[0, 'creak'], [.5, 'needle']]], ['H4', 1, .5, [[0, 'buzz']]],
  ['H5', 1, 1.0, [[0, 'tap'], [.25, 'tap'], [.5, 'tap'], [.75, 'tap']]], ['H6', 1, .5, [[0, 'eyes']]], ['H7', 1, .5, [[0, 'ding']]],
  ['T1', 2, 5.0, [[0, 'stamp'], [.3, 'room']]],
  ['W1', 3, 2.5, [[0, 'cartroll']]], ['W2', 3, .5, [[0, 'squeak']]], ['W3', 3, 1.5, [[.2, 'doors'], [1.3, 'thunk']]], ['W4', 3, .5, [[0, 'cloth']]],
  ['R1', 4, 2.5, [[0, 'stamp']]], ['R1b', 4, .5, [[0, 'tickloud']]], ['R1c', 4, .5, [[0, 'eyes']]], ['R1d', 4, .5, [[0, 'eyes']]], ['R1e', 4, 1.0, [[0, 'creak']]],
  ['R2', 5, 2.5, [[0, 'stamp']]], ['R2b', 5, 1.0, [[0, 'ring']]], ['R2c', 5, .5, [[0, 'whip']]], ['R2d', 5, 1.0, [[0, 'tickloud']]],
  ['R3', 6, 2.5, [[0, 'stamp']]], ['R3b', 6, .5, [[0, 'buzz'], [.2, 'flick']]], ['R3c', 6, 1.0, [[0, 'clunk'], [.3, 'clunk'], [.6, 'clunk']]], ['R3d', 6, 1.0, [[.2, 'gulp']]],
  ['M1', 7, .5, [[0, 'typing']]], ['M2', 7, .5, [[0, 'papers']]], ['M3', 7, .5, [[0, 'glug']]], ['M4', 7, .5, [[0, 'fan']]], ['M5', 7, .5, [[0, 'wind']]],
  ['M6', 7, .5, [[0, 'whip']]], ['M7', 7, .5, [[0, 'eyes']]], ['M8', 7, .5, [[0, 'tickloud']]], ['M9', 7, .5, [[0, 'papers']]], ['M10', 7, .5, [[0, 'creak']]],
  ['X1', 8, 1.0, [[0, 'ringall']]], ['X2', 8, .25, [[0, 'ring']]], ['X3', 8, .25, [[0, 'ring']]], ['X4', 8, .25, [[0, 'ring']]], ['X5', 8, .25, [[0, 'ring']]],
  ['X6', 8, .5, [[0, 'chair']]], ['X7', 8, 1.0, [[0, 'crack']]], ['X8', 8, 1.5, [[0, 'run']]],
  ['E1', 9, .5, [[0, 'button']]], ['E2', 9, 1.0, [[0, 'spin']]], ['E3', 9, 1.5, [[0, 'ding'], [.2, 'doors']]], ['E4', 9, 1.0, [[0, 'crack']]], ['E5', 9, 1.0, [[0, 'step']]],
  ['C1', 10, .5, [[0, 'run']]], ['C2', 10, .5, [[0, 'run']]], ['C3', 10, .5, [[0, 'run']]], ['C4', 10, .5, [[0, 'run']]], ['C5', 10, 1.0, [[0, 'shadow']]],
  ['C6', 10, .25, [[0, 'eyes']]], ['C7', 10, .25, [[0, 'shadow']]], ['C8', 10, .25, [[0, 'eyes']]], ['C9', 10, .25, [[0, 'shadow']]], ['C10', 10, 1.0, [[0, 'thud']]],
  ['D1', 11, 1.0, [[0, 'off']]], ...Array.from({ length: 10 }, (_, k) => ['D' + (k + 2), 11, .3, [[0, 'pip' + k]]]), ['D12', 11, 1.0, [[.2, 'breath']]],
  ['F1', 12, 2.5, [[0, 'click']]], ['F2', 12, .5, [[0, 'steps']]], ['F3', 12, 2.0, [[0, 'kneel']]],
  ['G1', 13, 2.0, [[0, 'hug']]], ['G2', 13, 1.0, []], ['G3', 13, 1.0, [[0, 'cloth']]], ['G4', 13, 1.0, [[0, 'squeak']]],
  ['Z1', 14, 6.5, [[.6, 'stamp']]], ['Z2', 14, 4.5, [[1.0, 'iris'], [3.6, 'tick']]],
];
export const LINES = [['L01', 'T1', 1.0], ['L02', 'W1', .2], ['L03', 'R1', .3], ['L04', 'R2', .3], ['L05', 'R3', .3], ['L06', 'M1', .3], ['L07', 'X7', .1], ['L08', 'E4', .1],
  ['L09', 'D1', .2], ['L10', 'F1', .6], ['L11', 'G1', .3], ['L12', 'G3', .0], ['L13', 'Z1', 1.2]];
export const TEXT = {
  L01: 'This is Yusuf. He is nine. He is not afraid.', L02: 'His father cleans this building at night. Yusuf waits at desk 40.',
  L03: 'Rule one. Stay at the desk.', L04: 'Rule two. Never touch the elevator.', L05: 'Rule three. If the lights go out, count to ten.',
  L06: 'Yusuf thinks he wants to be brave.', L07: 'Rule one is broken.', L08: 'Rule two is broken.', L09: 'Rule three.',
  L10: 'What Yusuf really wanted was never to be brave.', L11: 'He wanted not to be alone.', L12: 'And his father had been looking for him too.', L13: 'Rule four. Nobody is brave alone.',
};
export const SHOT = {}; let acc = 0;
for (const [id, block, d, ev] of SHOTS) { SHOT[id] = { id, block, d, ev, t0: +acc.toFixed(3) }; acc += d; }
export const DUR = +acc.toFixed(3);
export const BLOCKS = {}; for (const s of Object.values(SHOT)) { const b = BLOCKS['B' + s.block] ||= { id: 'B' + s.block, t0: s.t0, t1: s.t0 }; b.t1 = +(s.t0 + s.d).toFixed(3); }

