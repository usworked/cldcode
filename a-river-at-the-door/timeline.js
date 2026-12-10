// A River at the Door: the single source of truth for picture, score, foley and subtitles.
// Every cut, hit and line is here; tools/dump_timeline.mjs exports it to out/timeline.json for the mixer.

// ---- tempo grids
export const G96 = { t0: 15.2, bpm: 96 };          // the rush and noon (darbuka ostinato)
export const RAMP = { t0: 55.2, t1: 68.4, b0: 96, b1: 132 };   // afternoon: the clock accelerates
export const G132 = { t0: 68.4, bpm: 132 };        // doors and sunset
export const G60 = { t0: 122.4, bpm: 60 };         // water and prayer: a slow heart
export const beat = g => 60 / g.bpm;
export const on = (g, n) => g.t0 + n * beat(g);    // time of beat n on grid g

// beats inside the tempo ramp (tempo rises linearly): returns every beat time in [t0, t1)
export function rampBeats() {
  const { t0, t1, b0, b1 } = RAMP, out = []; let t = t0;
  while (t < t1 - 1e-6) { out.push(t); const bpm = b0 + (b1 - b0) * (t - t0) / (t1 - t0); t += 60 / bpm; }
  return out;
}

export const T = {
  // hook
  phoneIn: 0.8, hover1: 1.6, drift: 2.7, lift: 3.55, snooze: 4.2, black: 4.25,
  // title / dawn
  title: 4.9, dawn: 10.0, sunCrest: 10.6,
  // rush
  late: on(G96, 0),          // 15.2 phone 7:41
  bolt: 17.0,                // he bolts upright (after the 7:41 phone can be read)
  street: on(G96, 4),        // 17.7
  train: on(G96, 16),        // 25.2
  // noon
  office: on(G96, 40),       // 40.2
  buzz: on(G96, 41),         // 40.825 phone buzz on the desk
  stand: on(G96, 46),        // 44.95 he stands
  stepCut: on(G96, 48),      // 45.2 floor-level insert
  step: on(G96, 50),         // 46.45 the shoe crosses the light
  backWide: on(G96, 54),     // 48.95 back to the office wide: he walks into the meeting
  doorShut: on(G96, 58),     // 51.45 meeting-room door closes behind him
  // afternoon
  lapse: RAMP.t0,            // 55.2 time-lapse
  doors: G132.t0,            // 68.4 three doors
  slam: [on(G132, 2), on(G132, 6), on(G132, 10)],
  doorCut: [on(G132, 0), on(G132, 4), on(G132, 8)],
  face: on(G132, 12),        // 73.85
  roof: on(G132, 30),        // 82.04 rooftop sunset
  fast: on(G132, 48),        // 90.22 fast cuts (2 beats each)
  fastEnd: on(G132, 64),     // 97.49 back to the wide: the sun goes down
  coin: on(G132, 70),        // 100.22 the last sliver vanishes: dead stop
  // night
  night: 105.8, pushMat: 111.5, tap: 118.6, drip: 121.2, tapOn: 122.15,
  hands: G60.t0,             // 122.4 wudu
  colourHands: on(G60, 1),   // 123.4
  river: 127.8,
  // prayer (on the 60 bpm grid)
  room: on(G60, 19),         // 141.4
  unroll: 141.7, unrollEnd: 142.9,
  standAt: on(G60, 21),      // 143.4 he stands at the head of the mat
  takbir: on(G60, 24),       // 146.4 hands raised
  ruku: on(G60, 28),         // 150.4 bow
  itidal: on(G60, 30),       // 152.4 rise
  sujood: on(G60, 33),       // 155.4 forehead touches the floor
  pullBack: on(G60, 36),     // 158.4
  city: on(G60, 38),         // 160.4 crane out over the city
  end: on(G60, 44),          // 166.4 dawn
  endSun: 167.2, salamR: 170.6, lightOut: 173.4, endTitle: 175.0,
};
export const DUR = 180.0;

// ---- narration: start times (durations come from voice/dur.json)
export const LINES = [
  ['n01', 4.6], ['n02', 10.0], ['n03', 18.0], ['n04', 23.95], ['n05', 27.55], ['n06', 30.55], ['n07', 37.55],
  ['n08', 42.3], ['n09', 46.8], ['n10', 52.3], ['n11', 56.4], ['n12', 60.6], ['n13', 65.0],
  ['n14', 74.3], ['n15', 78.75], ['n16', 82.9], ['n17', 86.7], ['n18', 91.0], ['n19', 101.8],
  ['n20', 106.6], ['n21', 111.8], ['n22', 123.2], ['n23', 128.3], ['n24', 135.9], ['n25', 138.55],
  ['n26', 144.0], ['n27', 147.05], ['n28', 157.0], ['n29', 168.2], ['n30', 171.5],
];
// citations shown top-right while a quotation is spoken
export const CITES = [
  { t0: 30.55, t1: 36.9, text: 'Qur’an 2:45' },
  { t0: 60.6, t1: 65.0, text: 'Qur’an 103:1–2' },
  { t0: 128.3, t1: 135.3, text: 'Sahih al-Bukhari 528' },
];
// colour of the world through the day: 0 = full colour, 1 = grey
export const GREY = { morning: .5, noon: .62, after0: .66, after1: .86, dusk: .86, night: 1 };

// ---- named shots and scenes (the edit in film.js follows this list one to one; the page checks it)
// [name, scene, start]; a shot ends where the next one starts
export const SHOTS = [
  ['open', 'hook', 0], ['phone', 'hook', T.phoneIn], ['black', 'hook', T.black],
  ['title', 'title', T.title], ['dawn', 'dawn', T.dawn],
  ['late', 'rush', T.late], ['bolt', 'rush', T.bolt], ['street', 'rush', T.street], ['train', 'rush', T.train],
  ['office', 'noon', T.office], ['step', 'noon', T.stepCut], ['meeting', 'noon', T.backWide],
  ['lapse', 'afternoon', T.lapse],
  ['door1', 'doors', T.doorCut[0]], ['door2', 'doors', T.doorCut[1]], ['door3', 'doors', T.doorCut[2]],
  ['face', 'face', T.face],
  ['roof', 'sunset', T.roof], ['fastcuts', 'sunset', T.fast], ['sundown', 'sunset', T.fastEnd],
  ['night', 'night', T.night], ['tap', 'water', T.tap], ['hands', 'water', T.hands], ['river', 'river', T.river],
  ['prayer', 'prayer', T.room], ['city', 'city', T.city], ['end', 'end', T.end], ['endtitle', 'end', T.endTitle],
].map(([name, scene, t0], i, a) => ({ n: i + 1, name, scene, t0, t1: i + 1 < a.length ? a[i + 1][2] : DUR }));
export const SCENES = [...new Set(SHOTS.map(s => s.scene))].map(scene => {
  const s = SHOTS.filter(x => x.scene === scene); return { name: scene, t0: s[0].t0, t1: s[s.length - 1].t1, shots: s.map(x => x.name) };
});
// a shot, scene or 'all' by number or name -> [from, to] in seconds, snapped to the frame grid
export function span(key, fps = 24) {
  const k = String(key).toLowerCase(), f = x => Math.round(x * fps) / fps;
  if (k === 'all') return [0, DUR];
  const s = SHOTS.find(x => String(x.n) === k || x.name === k) || SCENES.find(x => x.name === k);
  if (!s) throw new Error(`no shot or scene "${key}": try ${SHOTS.map(x => x.name).join(', ')} or ${SCENES.map(x => x.name).join(', ')}`);
  return [f(s.t0), f(s.t1)];
}
