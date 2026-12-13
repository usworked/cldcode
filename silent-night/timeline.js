// Timeline: shots, narration cues, scenes. Plain data (no imports) so build tools can read it in node.
// [id, scene, dur, sound events [[t, type]...]]
const eyes5 = (p, d, ty) => ['gpa', 'gma', 'dad', 'mom', 'kid'].map((k, i) => [p + (i + 1), 'x', d, [[0, ty]]]);
const SHOTS_ = [
  ['A1', 'OPEN', 1.0, []], ['A2', 'OPEN', 2.2, []], ['A3', 'OPEN', .7, []], ['A4', 'OPEN', .6, []], ['A5', 'OPEN', .6, []], ['A6', 'OPEN', .6, []],
  ['A7', 'OPEN', .4, [[0, 'fart']]], ['A8', 'OPEN', 1.2, [[.05, 'freeze']]],
  ...eyes5('B', .35, 'eyes'), ['B6', 'x', .5, [[0, 'eyes']]], ['B7', 'x', 4.0, [[0, 'stamp'], [2.6, 'tick']]],
  ['C1', 'x', 2.6, [[0, 'stamp']]], ['C1i', 'x', 1.3, [[0, 'squelch']]], ['C1r', 'x', 1.3, [[0, 'shake']]],
  ['C2', 'x', 2.6, [[0, 'stamp']]], ['C2i', 'x', 1.3, [[0, 'switch']]], ['C2r', 'x', 1.3, [[0, 'eh']]],
  ['C3', 'x', 2.6, [[0, 'stamp']]], ['C3i', 'x', 1.3, [[0, 'squeak']]], ['C3r', 'x', 1.3, [[0, 'ding']]],
  ['C4', 'x', 2.6, [[0, 'stamp']]], ['C4i', 'x', 1.3, [[0, 'wag']]], ['C4r', 'x', 1.3, [[0, 'whimper']]],
  ['D1', 'x', 1.6, [[0, 'gas']]], ['D2', 'x', .5, [[0, 'sizzle']]], ['D3', 'x', .4, [[0, 'poof']]], ['D4', 'x', .6, [[0, 'wilt']]], ['D5', 'x', .6, [[0, 'droop']]],
  ...Array.from({ length: 8 }, (_, k) => ['D6' + 'abcdefgh'[k], 'x', .3, [[0, 'whip']]]),
  ['D14', 'x', 1.0, [[0, 'hit']]], ['D15', 'x', .6, [[0, 'gulp']]], ['D16', 'x', .5, [[0, 'slam']]], ['D17', 'x', 1.2, []], ['D18', 'x', 2.2, [[0, 'windowopen'], [.1, 'blizzard']]],
  ['E1', 'x', 2.0, []], ['E2', 'x', .4, []], ['E3', 'x', .4, []], ['E4', 'x', .4, []], ['E5', 'x', 1.6, [[1.25, 'pft']]], ['E6', 'x', .6, []],
  ...eyes5('E7', .35, 'eyes').map((s, i) => ['E7' + 'abcde'[i], 'x', .35, s[3]]), ['E8', 'x', 2.6, []],
  ['F1', 'x', 1.2, [[.1, 'wink']]], ['F2', 'x', 2.8, []], ['F3', 'x', 2.2, [[0, 'iris']]], ['F4', 'x', 2.5, [[0, 'stamp']]],
];
const SCN = { A: 'OPEN', B: 'FREEZE', C: 'SUSPECTS', D: 'CHAOS', E: 'ENCORE', F: 'GRANDMA' };
export const SHOTS = SHOTS_.map(([id, , d, ev]) => [id, SCN[id[0]], d, ev]);
export const LINES = [['L01', 'A1', .3], ['L02', 'B7', .2], ['L03', 'C1', .2], ['L04', 'C2', .2], ['L05', 'C3', .2], ['L06', 'C4', .2], ['L07', 'D1', .05],
  ['L08', 'D6a', .0], ['L09', 'D16', .35], ['L10', 'E8', .2], ['L11', 'F2', .1]];
export const TEXT = {
  L01: 'Christmas Eve. The Baker family sings, as they have for forty years.', L02: 'Then, somewhere between calm and bright, someone added a verse.',
  L03: 'Suspect one. Dad. Three helpings of sprouts.', L04: 'Suspect two. Grandpa. Hearing aid off. Claims he heard nothing.',
  L05: 'Suspect three. Zara, age eight. Previous convictions.', L06: 'Suspect four. Biscuit. Always blamed. Never charged.',
  L07: 'The evidence was spreading.', L08: 'Peace on earth was no longer on the table.', L09: 'Mother made a ruling. Nobody would speak of it. They would sing on.',
  L10: 'Nobody ever suspected Grandma.', L11: 'Grandma had been doing this for forty years.',
};
export const SHOT = {}; let acc = 0;
for (const [id, scene, d, ev] of SHOTS) { SHOT[id] = { id, scene, d, ev, t0: +acc.toFixed(3) }; acc += d; }
export const DUR = +acc.toFixed(3);
export const SCENES = {}; for (const s of Object.values(SHOT)) { const b = SCENES[s.scene] ||= { id: s.scene, t0: s.t0, t1: s.t0 }; b.t1 = +(s.t0 + s.d).toFixed(3); }
