// Single source of truth: every shot, its scene, its duration, and where narration lands.
// [id, scene, duration (s)]
export const SHOTS = [
  ['S01', 'HOOK', 1.6], ['S02', 'HOOK', 0.6], ['S03', 'HOOK', 0.5], ['S04', 'HOOK', 1.6], ['S05', 'HOOK', 0.6],
  ['S06', 'TITLE', 5.6],
  ['S07', 'BROTHERS', 4.0], ['S08', 'BROTHERS', 4.5], ['S09', 'BROTHERS', 1.0], ['S10', 'BROTHERS', 1.0],
  ['S11a', 'BROTHERS', .55], ['S11b', 'BROTHERS', .55], ['S11c', 'BROTHERS', .55], ['S11d', 'BROTHERS', .55], ['S11e', 'BROTHERS', .55], ['S11f', 'BROTHERS', .9],
  ['S12', 'BROTHERS', 5.0],
  ['S13', 'THEFT', 4.6], ['S14', 'THEFT', .8], ['S15a', 'THEFT', .6], ['S15b', 'THEFT', .6], ['S15c', 'THEFT', .6],
  ['S16', 'THEFT', 1.2], ['S17', 'THEFT', 1.6], ['S18', 'THEFT', 3.2], ['S19', 'THEFT', 3.0], ['S20', 'THEFT', 3.0],
  ['S21', 'FIRE', 3.0], ['S22', 'FIRE', 1.5], ['S23', 'FIRE', 1.2], ['S24', 'FIRE', 3.6],
  ['S25a', 'FIRE', .7], ['S25b', 'FIRE', .6], ['S25c', 'FIRE', .55], ['S25d', 'FIRE', .5], ['S25e', 'FIRE', .45], ['S25f', 'FIRE', .4], ['S25g', 'FIRE', .35], ['S25h', 'FIRE', .3],
  ['S26', 'FIRE', 1.5], ['S27', 'FIRE', 4.5],
  ['S28', 'ASH', 1.6], ['S29', 'ASH', 7.0], ['S30', 'ASH', 5.0],
  ['S31', 'DAWN', 5.5], ['S32', 'DAWN', 3.0], ['S33', 'DAWN', 2.0], ['S34', 'DAWN', 7.0],
  ['S35', 'CODA', 6.0], ['S36', 'CODA', 4.0], ['S37', 'CODA', 9.0],
];
// narration: [line id, shot id, offset into shot]
export const LINES = [
  ['L01', 'S06', .5], ['L02', 'S08', .1], ['L03', 'S11a', .05], ['L04', 'S13', .2], ['L05', 'S18', .2], ['L06', 'S19', .6],
  ['L07', 'S24', .1], ['L08', 'S27', .8], ['L09', 'S29', .6], ['L10', 'S30', .8], ['L11', 'S31', .6], ['L12', 'S34', 2.0],
  ['L13', 'S35', .8], ['L14', 'S37', 1.0],
];
export const TEXT = {
  L01: 'Every fire begins as a small light that nobody watched.',
  L02: 'My brother rose before the sun. I came home after the moon.',
  L03: 'He bowed to what he could not see. I bowed to nothing at all.',
  L04: 'I took what was not mine, by the light of a stolen lamp.',
  L05: 'A lamp knocked over makes no sound.',
  L06: 'The fire makes all of it.',
  L07: 'He went back for a woman who was not his blood.',
  L08: 'He did not come out.',
  L09: 'They gave me what was left of him. 99 beads. Blackened. Unbroken.',
  L10: 'I walked until the desert ran out of night.',
  L11: 'Then the call came, the same one he had answered every dawn.',
  L12: 'I had searched for God in the light. I found Him in the ash.',
  L13: 'Now I keep the lamps. Every one I light, I light for him.',
  L14: 'The heart is a lamp. Grief only shows you where the wick is.',
};
let acc = 0;
export const SHOT = {};
for (const [id, scene, d] of SHOTS) { SHOT[id] = { id, scene, t0: acc, d }; acc += d; }
export const DUR = +acc.toFixed(3);
export const SCENES = {};
for (const s of Object.values(SHOT)) { const c = SCENES[s.scene] ||= { id: s.scene, t0: s.t0, t1: s.t0 }; c.t1 = s.t0 + s.d; }
