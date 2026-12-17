// FLOOR SEVEN: single source of truth. Tempo grid + segment table; picture, score, foley and srt all read this.
const segs = [];
let T = 0;
function add(id, beats, bpm, extra = {}) {
  const beatT = [];
  if (Array.isArray(bpm)) {
    let t = T; for (let k = 0; k < beats; k++) { beatT.push(t); t += 60 / (bpm[0] + (bpm[1] - bpm[0]) * (k + .5) / beats); }
    segs.push({ id, t0: T, t1: t, beats, bpm, beatT, ...extra }); T = t;
  } else {
    const b = 60 / bpm; for (let k = 0; k < beats; k++) beatT.push(T + k * b);
    segs.push({ id, t0: T, t1: T + beats * b, beats, bpm, beat: b, beatT, ...extra }); T += beats * b;
  }
}
// Round 1 · 112 BPM · floors 1–3
add('OPEN', 6, 112, { kind: 'open' });                                                    // bulbs light, bandaged hand slams the button
add('G1', 8, 112, { kind: 'game', floor: 1, medium: 'ink', cmd: 'SNEAK!', ok: true });
add('H1', 6, 112, { kind: 'home', prev: 'G1', next: 'G2', lives: 3 });
add('G2', 8, 112, { kind: 'game', floor: 2, medium: 'crayon', cmd: 'GRAB!', ok: true });
add('H2', 4, 112, { kind: 'home', prev: 'G2', next: 'G3', lives: 3 });
add('G3', 12, 112, { kind: 'game', floor: 3, medium: 'term', cmd: 'ANSWER!', ok: false, replay: [8, 12] });
add('H3', 4, 112, { kind: 'home', prev: 'G3', lives: 3, crack: 2 });
add('SPEED1', 4, [112, 126], { kind: 'speed', n: 1 });
// Round 2 · 126 BPM · floors 4–5
add('G4', 8, 126, { kind: 'game', floor: 4, medium: 'riso', cmd: 'HIDE!', ok: true });
add('H4', 8, 126, { kind: 'home', prev: 'G4', next: 'G5', lives: 2, mirror: true });   // push into the host's bandaged hand
add('G5', 8, 126, { kind: 'game', floor: 5, medium: 'blue', cmd: 'CLIMB!', ok: false });
add('H5', 3, 126, { kind: 'home', prev: 'G5', lives: 2, crack: 1 });
add('SPEED2', 4, [126, 140], { kind: 'speed', n: 2 });
// Round 3 · 140 BPM · floor 6, last life, boss
add('G6', 8, 140, { kind: 'game', floor: 6, medium: 'swiss', cmd: 'RUN!', ok: true });
add('H6', 6, 140, { kind: 'home', prev: 'G6', lives: 1, dark: true });                  // tick stops, heartbeat, silence
add('BOSS', 16, 140, { kind: 'boss', floor: 7, cmd: 'UNLOCK!', ok: true });
// Twist · free time on a slow 70 BPM pulse
add('REVEAL', 16, 70, { kind: 'reveal' });
add('LOOP', 4, 112, { kind: 'loop', cmd: 'SNEAK!' });
add('END', 12, 112, { kind: 'end' });
export const SEGS = segs;
export const DUR = T;
export const S = Object.fromEntries(segs.map(s => [s.id, s]));
export const find = t => { for (const s of segs) if (t < s.t1) return s; return segs[segs.length - 1]; };
export const bt = (id, k) => { const s = S[id]; const i = Math.floor(k), f = k - i; const a = i < s.beats ? s.beatT[i] : s.t1; const b = i + 1 < s.beats ? s.beatT[i + 1] : s.t1; return a + (b - a) * f; };
// beat length at segment (for animation stepping)
export const beatLen = s => s.beat || (s.t1 - s.t0) / s.beats;
