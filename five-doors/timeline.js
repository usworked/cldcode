// FIVE DOORS — the single source of truth: shots, scenes, narration, tempo grids and hit points.
// Picture (film.js), score (audio/score.py), mix (audio/mix.py) and subtitles all read these numbers
// (tools/dump_timeline.mjs writes them to out/timeline.json for the Python side).

export const DUR = 180.0;

// every shot: id, scene, start, end, what it is
export const SHOTS = [
  { id: 'S01', scene: 'hook',    t0: 0.0,   t1: 2.6,   name: 'ECU eye in the dark' },
  { id: 'S02', scene: 'hook',    t0: 2.6,   t1: 5.0,   name: 'Phone buzzing, hand slams snooze' },
  { id: 'S03', scene: 'title',   t0: 5.0,   t1: 10.0,  name: 'Title: FIVE DOORS' },
  { id: 'S04', scene: 'fajr',    t0: 10.0,  t1: 20.0,  name: 'Grey bedroom, the green mat' },
  { id: 'S05', scene: 'fajr',    t0: 20.0,  t1: 26.0,  name: 'Phone: snooze, time rolls' },
  { id: 'S06', scene: 'fajr',    t0: 26.0,  t1: 38.0,  name: 'Sunrise through the window' },
  { id: 'S07', scene: 'dhuhr',   t0: 38.0,  t1: 44.0,  name: 'City at noon' },
  { id: 'S08', scene: 'dhuhr',   t0: 44.0,  t1: 56.0,  name: 'Desk: he flips the phone' },
  { id: 'S09', scene: 'dhuhr',   t0: 56.0,  t1: 68.0,  name: 'The clock eats the day' },
  { id: 'S10', scene: 'asr',     t0: 68.0,  t1: 80.0,  name: 'Car in the rain, the dome ahead' },
  { id: 'S11', scene: 'asr',     t0: 80.0,  t1: 92.0,  name: 'At the mosque gate' },
  { id: 'S12', scene: 'asr',     t0: 92.0,  t1: 98.0,  name: 'Walking away' },
  { id: 'S13', scene: 'maghrib', t0: 98.0,  t1: 110.0, name: 'Rooftop at sunset' },
  { id: 'S14', scene: 'maghrib', t0: 110.0, t1: 124.0, name: 'Overhead: the old man and the crowd' },
  { id: 'S15', scene: 'maghrib', t0: 124.0, t1: 131.0, name: 'His face; the silence' },
  { id: 'S16', scene: 'wudu',    t0: 131.0, t1: 136.0, name: 'He runs' },
  { id: 'S17', scene: 'wudu',    t0: 136.0, t1: 140.0, name: 'Wudu: water over hands' },
  { id: 'S18', scene: 'isha',    t0: 140.0, t1: 152.0, name: 'The mat unrolls; colour returns' },
  { id: 'S19', scene: 'isha',    t0: 152.0, t1: 164.0, name: 'Prayer' },
  { id: 'S20', scene: 'isha',    t0: 164.0, t1: 170.0, name: 'Peace' },
  { id: 'S21', scene: 'coda',    t0: 170.0, t1: 180.0, name: 'Next dawn: awake before it calls' },
];
export const SCENES = ['hook', 'title', 'fajr', 'dhuhr', 'asr', 'maghrib', 'wudu', 'isha', 'coda'];

// narration: id → start time (durations come from audio/voice/dur.json)
export const LINES = {
  L01: 0.5, L02: 11.0, L03: 15.0, L04: 28.5, L05: 39.0, L06: 45.0, L07: 50.5,
  L08: 69.0, L09: 81.0, L10: 88.5, L11: 100.0, L12: 111.0, L13: 117.5,
  L14: 131.5, L15: 141.0, L16: 153.0, L17: 158.5, L18: 171.0, L19: 175.0,
};

// tempo grids (section start, bpm)
export const GRID = {
  dhuhr: { t: 38.0, bpm: 96 },
  asr: { t: 68.0, bpm: 112 },
  maghrib: { t: 98.0, bpm: 72 },
  run: { t: 129.0, bpm: 120 },
  isha: { t: 140.0, bpm: 66 },
};
export const beat = (g, n) => GRID[g].t + n * 60 / GRID[g].bpm;

// hit points: picture and sound both land here
export const HIT = {
  slam: 4.70,                 // thumb hits snooze → digital silence
  drum1: 5.60,                // first sound after the silence: frame drum, title begins
  titleIn: 5.65,
  snooze2: 22.0,              // second snooze tap
  sunrise: 27.0,              // sun clears the rooftops
  whip1: 38.0,
  phoneLight: beat('dhuhr', 17),   // 48.625 phone lights up "DHUHR"
  phoneFlip: beat('dhuhr', 21),    // 51.125 he flips it face down
  clockFast: 58.0,
  wipers: 68.0,
  turnAway: 90.0,             // he turns from the gate
  sitLedge: 101.0,
  silence0: 127.0, silence1: 129.0, heart: 128.0,
  rise: 129.0,                // first sound after the silence: knife scrape + drum + strings
  water: 136.0,
  matUnroll: 142.0,           // mat flops open → colour wave starts
  ruku: 155.0, sujud: 157.5, rise2: 161.0, sujud2: 162.2,
  coda: 170.0,
  alarmOff: 172.6,            // he turns it off before it rings
  lightsOut: 175.4,
  endTitle: 176.2,
};
