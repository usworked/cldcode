// THE TIMELINE: the single source of truth for picture, sound, subtitles and checks.
// 120 bpm, 4/4: a beat is 0.5 s, a bar is 2 s. Every cut lands on a beat or a subdivision of it.
// SHOTS: [t0, kind, params]; a shot lasts until the next one starts. params.ev: [[local seconds, event type, extra?], ...]
export const BPM = 120, BEAT = 0.5, BAR = 2, FPS = 60;
export const DUR = 140;

export const SCENES = [
  { id: 'hook', t0: 0, t1: 18, name: 'Hook: thirty-one minutes' },
  { id: 'dawn', t0: 18, t1: 24, name: 'Title: the town at sunrise' },
  { id: 'dhuhr', t0: 24, t1: 34, name: 'Dhuhr: after this email' },
  { id: 'asr', t0: 34, t1: 42, name: 'Asr: one more game' },
  { id: 'maghrib', t0: 42, t1: 54, name: 'Maghrib: when I get home' },
  { id: 'isha', t0: 54, t1: 60, name: 'Isha: tomorrow' },
  { id: 'montage', t0: 60, t1: 74, name: 'Montage: 1,825 a year' },
  { id: 'silence', t0: 74, t1: 77, name: 'Silence' },
  { id: 'river', t0: 77, t1: 98, name: 'The river' },
  { id: 'prayer', t0: 98, t1: 120, name: 'Prayer: one step' },
  { id: 'coda', t0: 120, t1: 140, name: 'Coda: a river at your door' },
];

// ---- narration: line id, start time (durations come from audio/voice/dur.json)
export const LINES = [
  ['L01', 0.75], ['L02', 3.25], ['L03', 7.75], ['L04', 11.5], ['L05', 15.6],
  ['L06', 27.25], ['L07', 37.25], ['L08', 46.0], ['L09', 50.75],
  ['L10', 60.5], ['L11', 64.0], ['L12', 68.0],
  ['L13', 79.0], ['L14', 83.25], ['L15', 88.75], ['L16', 92.0],
  ['L17', 102.0], ['L18a', 104.75], ['L18b', 108.5], ['L19', 111.25], ['L20', 114.5],
  ['L21', 123.5], ['L22', 127.0], ['L23', 131.0],
];

// ---- line 1 extras (titles) and line 3 (small data): [t0, t1, text, opts]
export const TITLES = [
  [18.25, 23.6, 'The River at His Door'],
  [134.65, 136.45, 'The River at His Door', { pass: true }],   // the opening title returning (already read), then it turns
  [136.45, 140, 'The River at Your Door'],
];
export const DATA = [
  [0.3, 11.4, 'FAJR · 05:12 · الفجر · SUNRISE 05:43'],
  [11.45, 18.1, 'AṢ-ṢALĀTU KHAYRUN MINA-N-NAWM · الصلاة خير من النوم'],
  [24.1, 33.9, 'DHUHR · 12:52 · الظهر'],
  [34.1, 41.9, 'ASR · 16:44 · العصر'],
  [42.1, 45.9, 'MAGHRIB · 20:01 · المغرب'],
  [46.0, 53.9, 'ALLĀHU AKBAR · الله أكبر'],
  [54.1, 59.9, 'ISHA · 21:27 · العشاء'],
  [60.5, 63.95, '5 A DAY · 35 A WEEK'],
  [64.0, 67.5, '@counter'],
  [67.5, 73.9, '1,825 A YEAR'],
  [78.5, 91.4, 'ṢAḤĪḤ AL-BUKHĀRĪ 528 · ṢAḤĪḤ MUSLIM 667'],
  [91.5, 104.5, 'ISHA · 00:41 · العشاء'],
  [104.6, 110.9, 'ḤADĪTH QUDSĪ · AL-BUKHĀRĪ 7405'],
  [111.0, 115.0, 'ṢAḤĪḤ MUSLIM 482'],
  [115.05, 119.95, '21.4225° N · 39.8262° E · MAKKAH'],
  [120.05, 124.2, 'FAJR · 05:12 · الفجر · SUNRISE 05:43'],
  [124.25, 130.0, 'ARIḤNĀ BIHĀ YĀ BILĀL · SUNAN ABĪ DĀWŪD 4985'],
];

// ---- the frame: snaps open at 0, blinks shut when the phone dies, grows open on the moon, draws in at the end
export const FRAME_KEYS = { open: [0, 0.22], shut: [73.9, 74.05], reopen: [77.0, 78.3], close: [138.4, 139.9] };

// ---- shots
const A = (time, label = 'Fajr', o = {}) => ({ mode: 'alarm', time, clock: time, label, ...o });
export const SHOTS = [
  // ===== HOOK =====
  [0.00, 'phone', { tod: 'night', screen: A('05:12', 'Fajr', { sub: 'Sunrise 05:43' }), buzz: true, drain: 0.1, ev: [[0, 'open'], [0, 'buzz', 1.0], [0.02, 'alarm', 1.0]] }],
  [1.00, 'clock', { tod: 'night', time: '05:12', blink: true, ev: [[0, 'tick']] }],
  [1.50, 'tap', { tod: 'night', drip: 0.15, ev: [[0.36, 'drip']] }],
  [2.00, 'window', { tod: 'predawn', sun: -0.35, push: 0.25 }],
  [3.00, 'matCorner', { tod: 'night', dust: 0.35, stripe: true, motes: true }],
  [3.50, 'minaretLamp', { tod: 'predawn' }],
  [4.00, 'roomWide', { tod: 'night', bed: 'sleep', buzz: true, push: 0.06, ev: [[0, 'buzz', 2.5]] }],
  [6.50, 'phone', { tod: 'night', screen: A('05:12', 'Fajr', { sub: 'Sunrise 05:43', tap: 'snooze' }), then: [0.25, { mode: 'snoozed', time: '05:21', clock: '05:12', sub: 'Fajr alarm' }], buzz: 0.25, ev: [[0, 'buzz', 0.12], [0.12, 'tap']] }],
  [7.00, 'clock', { tod: 'night', time: '05:21', ev: [[0, 'tick']] }],
  [7.50, 'window', { tod: 'predawn', sun: -0.25 }],
  [8.00, 'roomWide', { tod: 'night', bed: 'turn', turn: [0.15, 0.55], ev: [[0.3, 'rustle']] }],
  [10.50, 'phone', { tod: 'night', screen: A('05:21', 'Fajr', { sub: 'Sunrise 05:43', tap: 'snooze' }), then: [0.25, { mode: 'snoozed', time: '05:30', clock: '05:21', sub: 'Fajr alarm' }], buzz: 0.25, ev: [[0, 'buzz', 0.12], [0.12, 'tap']] }],
  [11.00, 'clock', { tod: 'night', time: '05:30' }],
  [11.25, 'tap', { tod: 'night', drip: 0.62, ev: [[0.08, 'drip']] }],
  [11.50, 'townWide', { tod: 'predawn', cam: 'calm', ring: 11.55, faithful: 11.6, ev: [[0, 'call']] }],
  [14.00, 'houseWindow', { tod: 'predawn', ring: 11.55 }],
  [15.00, 'phone', { tod: 'night', screen: A('05:30', 'Fajr', { sub: 'Sunrise 05:43', tap: 'snooze' }), then: [0.25, { mode: 'snoozed', time: '05:39', clock: '05:30', sub: 'Fajr alarm' }], buzz: 0.25, ev: [[0, 'buzz', 0.12], [0.12, 'tap']] }],
  [15.50, 'clock', { tod: 'night', time: '05:39', ev: [[0, 'tick']] }],
  [16.00, 'sunHills', { tod: 'dawn', side: 'east', el: [-0.55, -0.2] }],
  [16.50, 'roomWide', { tod: 'dawn', bed: 'sleep' }],
  [17.00, 'phone', { tod: 'dawn', screen: { mode: 'sunrise', time: '05:43', clock: '05:43' }, ev: [[0, 'notif']] }],
  [17.50, 'sunHills', { tod: 'dawn', side: 'east', el: [0.05, 0.3], ev: [[0, 'shine']] }],
  [17.75, 'mosqueDoor', { tod: 'dawn', shut: [0.35, 1, 0.6], ev: [[0.15, 'thud']] }],
  // ===== DAWN: the title =====
  [18.00, 'townWide', { tod: 'morning', cam: 'title', birds: 18.6, ev: [[0, 'smash'], [0.6, 'wings']] }],
  // ===== DHUHR =====
  [24.00, 'officeTower', { tod: 'noon', ev: [[0, 'cut']] }],
  [25.50, 'townWide', { tod: 'noon', cam: 'noon', ring: 25.5, faithful: 25.6, ev: [[0, 'call']] }],
  [26.50, 'coffee', { ripple: 0.05, ev: [[0.05, 'ripple']] }],
  [27.00, 'officeDesk', { push: 0.1, ev: [[0.2, 'typing', 1.8]] }],
  [29.00, 'laptop', { banner: 'Dhuhr · 12:52', swipe: [0.15, 0.45], ev: [[0, 'notif'], [0.15, 'swipe']] }],
  [29.50, 'bag', {}],
  [30.00, 'officeWindow', { ring: true }],
  [30.50, 'officePhone', { note: 'after this email', typed: [0.05, 0.6], ev: [[0.1, 'type', 1.2]] }],
  [33.00, 'wallClock', { from: 12 * 60 + 52, to: 16 * 60 + 40, ev: [[0, 'spin', 1]] }],
  // ===== ASR =====
  [34.00, 'squareTop', { tod: 'afternoon', shadow: [0.45, 0.62], ev: [[0, 'cut']] }],
  [35.50, 'cafeRing', { tod: 'afternoon', ring: 35.62, faithful: 35.6, ev: [[0, 'call']] }],
  [36.50, 'cafePhone', { tod: 'afternoon', screen: { mode: 'game', seed: 2, level: 41, clock: '16:47' }, ring: 36.33 }],
  [37.00, 'cafeTerrace', { tod: 'afternoon', ev: [[0.3, 'cup']] }],
  [38.00, 'cafePhone', { tod: 'afternoon', screen: { mode: 'game', seed: 5, level: 41, over: true, clock: '16:52' }, tapAt: 0.86, text: 'one more game?', ev: [[0, 'gameover'], [2.15, 'tap']] }],
  [40.50, 'shadowTip', { tod: 'afternoon', shadow: [0.72, 0.8] }],
  [41.00, 'paperSun', { field: 'cream', sunZ: [-6, 8], ev: [[0, 'whoosh'], [0.7, 'horn']] }],
  // ===== MAGHRIB =====
  [42.00, 'sunHills', { tod: 'dusk', side: 'west', el: [0.35, 0.25], ev: [[0, 'cut']] }],
  [43.00, 'bridgeCar', { tod: 'dusk', creep: [0, 1.2], ev: [[0, 'idle', 2], [1.2, 'horn']] }],
  [45.00, 'brakeLight', { tod: 'dusk', ev: [[0, 'brake']] }],
  [45.50, 'turnSignal', { tod: 'dusk', ev: [[0, 'blink', 0.5]] }],
  [46.00, 'trafficWide', { tod: 'dusk', ring: 46.0, ev: [[0, 'call']] }],
  [48.50, 'dashPhone', { screen: { mode: 'banner', title: 'Maghrib · 20:01', text: 'time to pray', clock: '20:01', bgc: '#FF9E7A' }, swipe: [0.1, 0.5], ev: [[0, 'notif'], [0.1, 'swipe']] }],
  [49.00, 'dashPhone', { screen: { mode: 'nav', text: 'when I get home', clock: '20:02' }, text: 'when I get home', ev: [[0.1, 'type', 0.9]] }],
  [51.50, 'sunHills', { tod: 'dusk', side: 'west', el: [0.05, -0.65] }],
  [53.00, 'mosqueDoor', { tod: 'evening', shut: [0.2, 1, 0.5], ev: [[0.25, 'thud']] }],
  // ===== ISHA =====
  [54.00, 'townWide', { tod: 'night', cam: 'night', ring: 54.0, faithful: 54.1, ev: [[0, 'call']] }],
  [55.00, 'roomWide', { tod: 'night', bed: 'phone', drain: 0.35 }],
  [55.50, 'phoneBed', { tod: 'night', screen: { mode: 'note', text: 'tomorrow, in shā’ Allāh', clock: '23:41' }, text: 'tomorrow, in shā’ Allāh', typed: [0.05, 0.55], ev: [[0.1, 'type', 1.4]] }],
  [58.50, 'matCorner', { tod: 'night', dust: 0.55, drain: 0.4 }],
  [59.00, 'clock', { tod: 'night', time: '23:59', then: [0.5, '00:00'], ev: [[0.5, 'tick']] }],
];

// ===== MONTAGE: the day repeats, faster each cycle (generated) =====
const M1 = [
  ['phone', { tod: 'night', screen: A('04:58', 'Fajr', { tap: 'snooze' }), buzz: 0.3, drain: 0.45, ev: [[0, 'buzz', 0.2], [0.2, 'tap']] }],
  ['sunHills', { tod: 'dawn', side: 'east', el: [0.0, 0.3], ev: [[0, 'shine']] }],
  ['coffee', { ripple: 0.0, ev: [[0, 'ripple']] }],
  ['laptop', { banner: 'Dhuhr · 12:49', swipe: [0.2, 0.7], ev: [[0.1, 'swipe']] }],
  ['squareTop', { tod: 'afternoon', shadow: [0.5, 0.65], ev: [[0, 'cut']] }],
  ['cafePhone', { tod: 'afternoon', screen: { mode: 'game', seed: 7, level: 58, clock: '16:31' }, ev: [[0, 'game']] }],
  ['brakeLight', { tod: 'dusk', ev: [[0, 'brake']] }],
  ['mosqueDoor', { tod: 'evening', shut: [0.5, 1, 0.5], ev: [[0.25, 'thud']] }],
];
const M2 = [
  ['clock', { tod: 'night', time: '04:51', ev: [[0, 'tick']] }],
  ['phone', { tod: 'night', screen: { mode: 'snoozed', time: '05:00', clock: '04:51' }, drain: 0.55, ev: [[0, 'tap']] }],
  ['window', { tod: 'morning', sun: 0.9 }],
  ['officePhone', { note: 'after this email', typed: [0, 0], pass: true, ev: [[0, 'type', 0.2]] }],
  ['laptop', { banner: 'Dhuhr · 12:47', swipe: [0, 0.6], ev: [[0, 'swipe']] }],
  ['cafePhone', { tod: 'afternoon', screen: { mode: 'game', seed: 9, level: 77, over: true, clock: '16:20' }, pass: true, ev: [[0, 'gameover']] }],
  ['dashPhone', { screen: { mode: 'nav', text: 'when I get home', clock: '19:44' }, pass: true }],
  ['phoneBed', { tod: 'night', screen: { mode: 'note', text: 'tomorrow, in shā’ Allāh', clock: '23:12' }, pass: true, ev: [[0, 'type', 0.2]] }],
  ['matCorner', { tod: 'night', dust: 0.72, drain: 0.6 }],
  ['townTop', { tod: 'morning', h: 120 }],
  ['mosqueDoor', { tod: 'evening', shut: [0.6, 1, 0.6], ev: [[0.12, 'thud']] }],
  ['clock', { tod: 'night', time: '00:00', ev: [[0, 'tick']] }],
];
const M3 = [
  ['paperSun', { field: 'cream', sunZ: [0, 0] }], ['townTop', { tod: 'night', h: 140 }], ['clock', { tod: 'night', time: '04:44' }], ['townTop', { tod: 'morning', h: 150 }],
  ['phone', { tod: 'night', screen: { mode: 'snoozed', time: '04:53', clock: '04:44' }, drain: 0.7 }], ['paperRiver', { field: 'sky' }], ['matCorner', { tod: 'night', dust: 0.8, drain: 0.7 }], ['townTop', { tod: 'night', h: 160 }],
  ['coffee', { ripple: 0.1 }], ['paperTri', { field: 'pink' }], ['townTop', { tod: 'noon', h: 170 }], ['laptop', { banner: 'Asr · 16:38', swipe: [0, 0.5] }],
  ['townTop', { tod: 'night', h: 180 }], ['brakeLight', { tod: 'dusk' }], ['paperSun', { field: 'night', sunZ: [10, 10] }], ['townTop', { tod: 'morning', h: 190 }],
  ['mosqueDoor', { tod: 'evening', shut: [1, 1, 1] }], ['roomWide', { tod: 'night', bed: 'phone', drain: 0.8 }], ['townTop', { tod: 'night', h: 200 }], ['clock', { tod: 'night', time: '03:17' }],
  ['matCorner', { tod: 'night', dust: 0.95, drain: 0.85 }], ['townTop', { tod: 'dusk', h: 210 }], ['phoneBed', { tod: 'night', screen: { mode: 'note', text: 'tomorrow', clock: '01:09' }, pass: true }], ['paperRiver', { field: 'grey' }],
];
{
  let t = 60;
  for (const [k, p] of M1) { SHOTS.push([t, k, { ...p, montage: 1 }]); t += 0.5; }
  for (const [k, p] of M2) { SHOTS.push([t, k, { ...p, montage: 2, ev: [[0, 'cut2'], ...(p.ev || [])] }]); t += 0.25; }
  M3.forEach(([k, p], i) => { SHOTS.push([t, k, { ...p, montage: 3, ev: [[0, i % 2 ? 'tick' : 'cut3']] }]); t += 0.125; });
}
SHOTS.push(
  [70.00, 'phoneBed', { tod: 'night', screen: { mode: 'battery', battery: 5 }, drain: 0.85, ev: [[0, 'lowbat']] }],
  [71.00, 'roomWide', { tod: 'night', bed: 'phone', drain: 0.9, dust: 1, push: 0.05, ev: [[0, 'heart']] }],
  [72.00, 'phoneBed', { tod: 'night', screen: { mode: 'battery', battery: 3 }, ev: [[0, 'lowbat']] }],
  [72.50, 'matCorner', { tod: 'night', dust: 1, drain: 0.9, ev: [[0, 'heart']] }],
  [73.00, 'phoneBed', { tod: 'night', screen: { mode: 'battery', battery: 1 }, dieAt: 0.85, ev: [[0, 'lowbat'], [0.85, 'die']] }],
  // ===== SILENCE =====
  [74.00, 'black', { ev: [[2.0, 'riverIn']] }],
  // ===== THE RIVER =====
  [77.00, 'windowMoon', { tod: 'night', push: 0.25, drain: 0.9 }],
  [80.00, 'riverBank', { tod: 'night' }],
  [83.00, 'waterStep', { tod: 'night' }],
  [85.00, 'houseDoorOut', { tod: 'night', open: [0, 0] }],
  [86.00, 'riverSurface', { tod: 'night' }],
  [88.50, 'matCorner', { tod: 'night', dust: 1, drain: 0.9, push: 0.35, stripe: true }],
  [91.50, 'houseRiverWide', { tod: 'night', pull: 0.25 }],
  [95.50, 'roomWide', { tod: 'night', bed: 'empty', drain: 0.9, sitUp: true, lampAt: 0.5, ev: [[0.15, 'rustle'], [0.75, 'click']] }],
  [97.00, 'houseDoorOut', { tod: 'night', open: [0.2, 0.9], myWindow: true, ev: [[0.15, 'door']] }],
  // ===== PRAYER =====
  [98.00, 'houseRiver', { tod: 'night', ev: [[0.1, 'steps', 1.3], [1.5, 'kneel']] }],
  [100.00, 'ripple', { tod: 'night', at: 0.05, ev: [[0.05, 'water']] }],
  [100.50, 'ripple', { tod: 'night', at: 0.0, wide: true, ev: [[0.02, 'water2']] }],
  [101.00, 'matDrop', { tod: 'night', drain: 0.9, u: [0, 0.52], ev: [[0.17, 'matland'], [0.2, 'dust']] }],
  [101.50, 'roomMat', { tod: 'night', drain: 0.9, unroll: [0.52, 1, 0.8], walk: [0.9, 1.3], pose: [[1.6, 'stand'], [2.0, 'takbir', 0.35], [2.4, 'qiyam', 0.35]], ev: [[0.05, 'unroll'], [1.0, 'step'], [1.4, 'step']] }],
  [104.00, 'roomWave', { tod: 'night', drain: 0.9, wave: [0, 1], ev: [[0, 'wave']] }],
  [105.00, 'townWave', { tod: 'night', wave: [0, 4.5], ev: [[0, 'wave2'], [0.3, 'tings', 4]] }],
  [109.50, 'roomMat', { tod: 'night', drain: 0, pose: [[0, 'qiyam'], [0.55, 'ruku', 0.5], [1.0, 'ruku'], [1.5, 'sujood', 0.5]], cam: 'side', ev: [[0.1, 'cloth'], [1.1, 'cloth']] }],
  [111.00, 'sujoodTop', { tod: 'night', drain: 0, rise: [2.0, 7.5] }],
  [112.50, 'roofTop', { tod: 'night', rise: [14, 48] }],
  [114.00, 'townTop', { tod: 'night', h: [60, 260], lit: true }],
  [115.50, 'planet', { rise: true, ev: [[0, 'planet'], [4.25, 'buzz', 0.25]] }],
  // ===== CODA =====
  [120.00, 'phone', { tod: 'dawn', screen: A('05:12', 'Fajr', { sub: 'Sunrise 05:43' }), buzz: true, drain: 0, dust: 0, ev: [[0, 'buzz', 3.0], [0.02, 'alarm', 3.0]] }],
  [120.50, 'roomWide', { tod: 'dawn', bed: 'made', buzz: true, drain: 0, dust: 0, mat: 'flat', manAt: 'mat', pan: 0.08, emptyBed: true }],
  [123.00, 'roomMat', { tod: 'dawn', drain: 0, kufi: true, pose: [[0, 'sujood'], [1.4, 'jalsa', 0.6], [2.6, 'jalsa']], cam: 'dawn', ev: [[1.0, 'cloth']] }],
  [126.50, 'townWide', { tod: 'dawn', cam: 'titleEnd', birds: 128.2, sunRise: true, ev: [[0, 'cut']] }],
  [130.00, 'riverDoor', { tod: 'morning', ev: [[0, 'silence']] }],
);
SHOTS.sort((a, b) => a[0] - b[0]);

// shot lookup with start/end
export const SHOT_LIST = SHOTS.map(([t0, kind, p], i) => ({ n: i + 1, t0, t1: i + 1 < SHOTS.length ? SHOTS[i + 1][0] : DUR, kind, p }));
export function shotAt(t) {
  let lo = 0, hi = SHOT_LIST.length - 1;
  while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (SHOT_LIST[mid].t0 <= t + 1e-9) lo = mid; else hi = mid - 1; }
  return SHOT_LIST[lo];
}
export const sceneAt = (t) => SCENES.find((s) => t >= s.t0 && t < s.t1) || SCENES[SCENES.length - 1];
