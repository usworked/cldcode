// Single source of truth for picture and sound: ten sections in bars, and every cue as section·bar·beat.
const SEC = [
  ['street', 7, 80], ['lobby', 5, 92], ['lift', 6, 104], ['office', 5, 60], ['fire', 7, 152],
  ['ledge', 4, 80], ['top', 4, 69], ['model', 12, 120], ['hat', 4, 66], ['greet', 10, 84],
];
export const SECTIONS = {}; let acc = 0;
for (const [id, bars, bpm] of SEC) { const beat = 60 / bpm; SECTIONS[id] = { id, t0: acc, bars, bpm, beat, bar: beat * 4, t1: acc + bars * 4 * beat }; acc += bars * 4 * beat; }
export const DUR = Math.round(acc * 24) / 24;
// at('lobby', 2, 3) = time of bar 2, beat 3 (both counted from 1)
export const at = (id, bar, beat = 1) => SECTIONS[id].t0 + (bar - 1) * SECTIONS[id].bar + (beat - 1) * SECTIONS[id].beat;
export const HIT = {
  light: at('street', 1, 3), engrave: at('street', 1, 4), stop: at('street', 2, 4), hatUp: at('street', 3, 2), hatOn: at('street', 4, 1) + .35, drop: at('street', 4, 1) + .55, burst: at('street', 4, 3), sit: at('street', 4, 3) + .75, eyes: at('street', 5, 3),
  star1: at('street', 6, 1), star2: at('street', 6, 2), star3: at('street', 6, 3), star4: at('street', 6, 4), jolt: at('street', 6, 4), slam: at('street', 8, 1),
  jade: at('lobby', 2, 1), button: at('lobby', 2, 3), dial1: at('lobby', 3, 1), dial2: at('lobby', 3, 2), dial3: at('lobby', 3, 3), dial4: at('lobby', 3, 4), ding: at('lobby', 4, 1), shut: at('lobby', 6, 1),
  jolt2: at('lift', 3, 1), snap: at('lift', 3, 4), out: at('lift', 5, 1), fall: at('lift', 5, 3), crash: at('lift', 6, 4),
  tok1: at('office', 1, 4), tok2: at('office', 1, 4) + .34, scratch: at('office', 2, 1), flare: at('office', 2, 2), eye: at('office', 4, 2), lose: at('office', 5, 2), impact: at('office', 6, 1),
  stairs: at('fire', 3, 1), window: at('fire', 7, 1), reach: at('ledge', 1, 4), inhale: at('ledge', 2, 1), hush: at('ledge', 2, 3), gale: at('ledge', 2, 4), land: at('ledge', 4, 2), black: at('ledge', 4, 3),
  off: at('top', 1, 3), hatThere: at('top', 2, 1), room: at('top', 3, 1), finger: at('top', 4, 3),
  again: at('model', 1, 1), face: at('model', 2, 1), hat2: at('model', 3, 3), burst2: at('model', 4, 3), table: at('model', 5, 3), crank: at('model', 6, 1), snap2: at('model', 7, 1), scratch2: at('model', 7, 3), eye2: at('model', 8, 3), fire2: at('model', 9, 3), blow: at('model', 10, 3), chest: at('model', 11, 1), catch: at('model', 13, 1),
  tiny: at('hat', 2, 2), twin: at('hat', 2, 4), hatBack: at('hat', 3, 3), off2: at('hat', 4, 4),
  starsOut: at('greet', 1, 3), giant: at('greet', 2, 1), turn: at('greet', 2, 4), hat3: at('greet', 3, 3), answer: at('greet', 4, 1), pull: at('greet', 4, 3), last: at('greet', 8, 1), us: at('greet', 8, 2), hat4: at('greet', 8, 4), end: at('greet', 10, 3),
};
// The double thud that never stops: lub on the beat, dub a little after. Returns [{t, k}] over the film; `k` is its loudness.
export function heartbeats() {
  const o = [], add = (id, step, k, from = 0, to = 1e9) => { const s = SECTIONS[id]; for (let b = 0; b < s.bars * 4; b += step) { const t = s.t0 + b * s.beat; if (t >= from - 1e-6 && t < to) o.push({ t, k }); } };
  add('street', 1, 1); add('lobby', 1, .8); add('lift', 1, .8, 0, HIT.crash); add('office', 1, .55, HIT.scratch); add('fire', 1, .9); add('ledge', 1, .9, 0, HIT.hush); add('top', 1, .45, HIT.black); add('model', 1, .7, 0, HIT.catch - .3); add('hat', 1, .35, HIT.tiny); add('greet', 1, .5); return o.sort((a, b) => a.t - b.t);
}
export const HB = heartbeats();
// 0..1 pulse of the heart at time t (for light and dust).
export const pulse = t => { let v = 0; for (const h of HB) { const d = t - h.t; if (d < 0) break; if (d < .7) v = Math.max(v, h.k * (Math.exp(-d / .07) + (d > .2 ? .6 * Math.exp(-(d - .2) / .08) : 0))); } return Math.min(1, v); };
