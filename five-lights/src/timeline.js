// FIVE LIGHTS: the single source of truth. Tempo grid, scenes, every shot, every pose,
// and every sound event (music sections, heartbeat, the calls, vocals, foley, ambience).
// Pure data + pure functions: imported by the page and by tools/*.mjs in Node.
export const BPM = 120, BT = 60 / BPM, BAR = 4 * BT;
export const at = (b, beat = 0) => +(b * BAR + beat * BT).toFixed(4);
export const END_BAR = 73;
export const DUR_ALL = at(END_BAR);

export const SCENES = [
  { id: 'hook', b0: 0, b1: 6, set: 'hook' },
  { id: 'fajr', b0: 6, b1: 16, set: 'fajr' },
  { id: 'dhuhr', b0: 16, b1: 26, set: 'dhuhr' },
  { id: 'asr', b0: 26, b1: 36, set: 'asr' },
  { id: 'maghrib', b0: 36, b1: 48, set: 'maghrib' },
  { id: 'isha', b0: 48, b1: 64, set: 'isha' },
  { id: 'coda', b0: 64, b1: 73, set: 'coda' },
];
export const sceneAt = t => SCENES.find(s => t >= at(s.b0) && t < at(s.b1)) || SCENES[SCENES.length - 1];

// ——— performance tracks (absolute seconds): poses and faces, shared by every shot of a scene ———
const A = at;
export const TRACKS = {
  fajr: {
    mom: [[0, 'stand'], [A(11, 0), 'takbir'], [A(11, 2), 'qiyam'], [A(12, 0), 'ruku'], [A(12, 2), 'qiyam'], [A(13, 0), 'sujud'], [A(13, 2), 'jalsa'], [A(14, 0), 'sujud'], [A(14, 2), 'jalsa'], [A(15, 0), 'salamR'], [A(15, 1), 'salamL'], [A(15, 2), 'jalsa']],
    boy: [[0, 'stand'], [A(11, 1), 'takbir'], [A(11, 3), 'qiyam'], [A(12, 1), 'ruku'], [A(12, 3), 'qiyam'], [A(13, 1), 'sujud'], [A(13, 3), 'jalsa'], [A(14, 1), 'sujud'], [A(14, 3), 'jalsa'], [A(15, 0), 'salamR'], [A(15, 1), 'salamL'], [A(15, 2), 'jalsa']],
    momF: [[0, 'soft'], [A(11, 0), 'calm'], [A(15, 0), 'smile']],
    boyF: [[0, 'smile'], [A(11, 1), 'lookR'], [A(11, 3), 'lookDown'], [A(12, 1), 'peekR'], [A(12, 3), 'lookDown'], [A(15, 0), 'bigsmile']],
  },
  dhuhr: {
    mom: [[0, 'stand'], [A(23, 0), 'takbir'], [A(23, 1), 'qiyam'], [A(23, 2), 'ruku'], [A(23, 3), 'qiyam'], [A(24, 0), 'sujud'], [A(24, 1), 'jalsa'], [A(24, 2), 'sujud'], [A(24, 3), 'jalsa'], [A(25, 0), 'salamR'], [A(25, 1), 'salamL'], [A(25, 2), 'jalsa']],
    boy: [[0, 'stand'], [A(23, 1), 'takbir'], [A(23, 2), 'qiyam'], [A(23, 3), 'ruku'], [A(24, 0), 'qiyam'], [A(24, 1), 'sujud'], [A(24, 2), 'jalsa'], [A(24, 3), 'sujud'], [A(25, 0), 'kneelUp', 0.12], [A(25, 0.5), 'walk', 0.1]],
    momF: [[0, 'calm'], [A(25, 1), 'smile'], [A(25, 2.5), 'sigh']],
    boyF: [[0, 'lookDown'], [A(23, 1.5), 'lookL'], [A(23, 3), 'lookDown'], [A(25, 0), 'lookL']],
  },
  asr: {
    mom: [[0, 'qiyam'], [A(30, 3), 'ruku'], [A(31, 0), 'sujud', 0.12], [A(31, 2), 'jalsa'], [A(32, 0), 'ruku'], [A(32, 1), 'qiyam'], [A(32, 2), 'sujud'], [A(33, 3), 'jalsa', 0.4], [A(34, 0), 'salamR'], [A(34, 1), 'salamL'], [A(34, 2), 'jalsa']],
    momF: [[0, 'calm'], [A(33, 0), 'wince'], [A(33, 3.4), 'calm'], [A(34, 1), 'soft']],
  },
  maghrib: {
    mom: [[0, 'stand'], [A(38, 2), 'knock', 0.12], [A(38, 2.5), 'stand', 0.12], [A(38, 3), 'knock', 0.12], [A(38, 3.5), 'stand'], [A(39, 0), 'knock', 0.12], [A(39, 0.5), 'stand'], [A(39, 1), 'knock', 0.12], [A(39, 1.5), 'lean', 0.4],
      [A(40, 1), 'cSit', 0.45], [A(40, 3), 'cTakbir'], [A(41, 1), 'cQiyam'], [A(42, 1), 'cRuku', 0.4], [A(42, 3), 'cQiyam', 0.4], [A(43, 1), 'cSujud', 0.4], [A(43, 3), 'cSit', 0.4], [A(44, 2), 'cSlump', 0.7]],
    momF: [[0, 'wait'], [A(39, 1.5), 'sigh'], [A(40, 3), 'pale'], [A(44, 0), 'wince'], [A(44, 2), 'shut']],
  },
  isha: {
    boy: [[0, 'stand'], [A(54, 2), 'takbir'], [A(55, 0), 'qiyam'], [A(55, 2), 'ruku'], [A(55, 3), 'qiyam'], [A(56, 0), 'sujud'], [A(56, 2), 'jalsa'], [A(57, 0), 'sujud'], [A(60, 0), 'jalsa', 0.6], [A(60, 2), 'salamR', 0.3], [A(61, 0), 'salamL', 0.3], [A(62, 0), 'bentBed', 0.5]],
    boyF: [[0, 'swollen'], [A(54, 2), 'shut'], [A(60, 2), 'stunned'], [A(61, 0), 'crumple']],
  },
  coda: {
    boy: [[0, 'stand'], [A(67, 0), 'takbir'], [A(67, 1), 'qiyam'], [A(67, 2), 'ruku'], [A(67, 3), 'qiyam'], [A(68, 0), 'sujud'], [A(68, 1), 'jalsa'], [A(68, 2), 'sujud'], [A(68, 3), 'jalsa'], [A(69, 0), 'salamR'], [A(69, 1), 'salamL'], [A(70, 0), 'jalsa']],
    boyF: [[0, 'calm'], [A(69, 0), 'soft'], [A(69, 1), 'tearsmile']],
  },
};

// ——— HUD lamps: state per lamp over time ———
export function lampStates(t) {
  if (t < at(6)) return null;
  if (t >= at(64)) {   // the new day: all reset, then light one by one on the win
    const s = [0, 0, 0, 0, 0];
    for (let i = 0; i < 5; i++) if (t >= at(70, 0.5 + i * 0.5)) s[i] = 1;
    return s;
  }
  const s = [0, 0, 0, 0, 0];
  if (t >= at(15, 2.5)) s[0] = 1;
  if (t >= at(25, 3.2)) s[1] = 0.5;
  if (t >= at(35, 1)) s[2] = -1;
  if (t >= at(47, 3)) s[3] = -2;
  if (t >= at(62, 2) && t < at(62, 3)) s[4] = 2;
  if (t >= at(62, 3)) s[4] = 1;
  return s;
}
export const LAMP_POPS = [at(15, 2.5), at(25, 3.2), at(35, 1), at(47, 3), at(62, 3)];
export const LAMP_POPS_CODA = [0, 1, 2, 3, 4].map(i => at(70, 0.5 + i * 0.5));

// ——— shots ———
// sh(bar, beat, kind, params, events): a shot runs until the next one starts.
// events: [type, beatOffsetFromShotStart, {params}] — sound (music/vocal/sfx/amb) and picture (punch, flash)
export const SHOTS = [];
const sh = (b, bt, kind, p = {}, ev = []) => SHOTS.push({ t0: at(b, bt), kind, p, ev });

// ═══ HOOK (bars 0–5): fragments from the end ═══
sh(0, 0, 'black', { amb: 'wind' });
sh(0, 1, 'eye', { who: 'boy', mode: 'snap', set: 'navyI', young: 0.2, amb: 'wind' }, [['pop', 0, { f: 420 }], ['punch', 0, { a: 0.05 }], ['v:gasp', 0, { g: 0.5 }]]);
sh(0, 2, 'black', { amb: 'wind' });
sh(0, 3, 'monitor', { mode: 'beat', set: 'ink', amb: 'hospital' }, [['beep', 0, { f: 988 }]]);
sh(1, 0, 'beads', { mode: 'snap', set: 'redI', amb: 'wind' }, [['snap', 0], ['punch', 0, { a: 0.05 }], ['beadrain', 0.2, { n: 6 }]]);
sh(1, 1, 'thumbs', { set: 'yellowI', amb: 'none' }, [['click', 0], ['click', 0.5]]);
sh(1, 1.5, 'screen', { mode: 'star', set: 'yellowI', amb: 'none' }, [['blip', 0, { f: 1568 }], ['punch', 0, { a: 0.02 }]]);
sh(1, 2, 'hands', { mode: 'slip', set: 'navyI', amb: 'hospital' }, [['sheet', 0.2]]);
sh(1, 3, 'black', { amb: 'wind' });
sh(2, 0, 'minaret', { tod: 'night', rings: 1, set: 'isha', amb: 'wind' }, [['whoosh', 0, { d: 0.4, g: 0.5 }]]);
sh(2, 0.5, 'door', { mode: 'slam', set: 'maghrib', amb: 'none' }, [['doorbang', 0], ['punch', 0, { a: 0.05 }]]);
sh(2, 1, 'phones', { mode: 'fall', set: 'redI', amb: 'none' }, [['thud', 0.6, { g: 0.6 }]]);
sh(2, 1.5, 'beads', { mode: 'bounce', set: 'redI', amb: 'none' }, [['bead', 0.1, { f: 2093 }], ['bead', 0.6, { f: 1760 }]]);
sh(2, 2, 'face', { who: 'boy', ex: 'cry', set: 'navyI', amb: 'hospital' }, [['v:sob1', 0, { g: 0.7 }], ['punch', 0, { a: 0.02 }]]);
sh(2, 2.5, 'face', { who: 'mom', ex: 'dead', set: 'navyI', amb: 'hospital', bed: 1 });
sh(2, 3, 'face', { who: 'boy', ex: 'cry', set: 'navyI', zoom: 1.18, amb: 'hospital' }, [['punch', 0, { a: 0.02 }]]);
sh(2, 3.5, 'face', { who: 'mom', ex: 'dead', set: 'navyI', zoom: 1.18, amb: 'hospital', bed: 1 });
{ // bar 3: sixteenth-note stutter of pictograms, sets flicker through the day backwards
  const icons = ['lamps', 'clock', 'pause', 'drop', 'sunset', 'bead', 'crescent', 'star', 'lamps', 'pause', 'drop', 'clock', 'bead', 'sunset', 'crescent', 'lampcrack'];
  const sets = ['navyI', 'redI', 'yellowI', 'pinkI', 'orangeI', 'redI', 'navyI', 'yellowI', 'pinkI', 'redI', 'navyI', 'orangeI', 'redI', 'orangeI', 'navyI', 'ink'];
  icons.forEach((ic, i) => sh(3, i * 0.25, 'glyph', { icon: ic, set: sets[i], amb: 'none', hud: 0 }, [['tick', 0, { f: 1200 + i * 90, g: 0.35 }]]));
}
sh(4, 0, 'solo', { set: 'hook', amb: 'none', hud: 0 });   // the first silence: boy alone in prostration, one shaft of light
{ // bar 5: rewind montage, 16ths, the day backwards: night → sunset → afternoon → noon → dawn
  const R = ['isha', 'isha', 'maghrib', 'maghrib', 'maghrib', 'asr', 'asr', 'asr', 'dhuhr', 'dhuhr', 'dhuhr', 'fajr', 'fajr', 'fajr'];
  R.forEach((s, i) => sh(5, i * 0.25, 'rewind', { set: s, i, amb: 'none', hud: 0 }, i === 0 ? [['rewind', 0, { d: 3.5 }]] : []));
  sh(5, 3.5, 'white', { amb: 'none' });
}

// ═══ ROUND 1 · FAJR (bars 6–15): dawn, the boy at six ═══
sh(6, 0, 'card', { round: 1, set: 'fajr', amb: 'birds' }, [['flash', 0], ['land', 1], ['pip', 2, { f: 1319 }], ['punch', 1, { a: 0.03 }]]);
sh(7, 0, 'bedroom', { amb: 'birds' }, [['creak', 2, { g: 0.6 }], ['step', 3, { g: 0.4 }]]);
sh(8, 0, 'tickle', { set: 'pinkI', amb: 'birds' }, [['tickle', 0.1], ['pip', 0.3, { f: 1568, g: 0.4 }], ['pip', 0.6, { f: 1760, g: 0.4 }]]);
sh(8, 1, 'toes', { set: 'pinkI', amb: 'birds' }, [['pop', 0, { f: 880 }], ['v:giggle', 0.1], ['punch', 0, { a: 0.02 }]]);
sh(8, 2, 'face', { who: 'boy', ex: [[0, 'sleep'], [0.5, 'sleep'], [0.55, 'soft'], [0.9, 'smile']], set: 'fajr', young: 1, oneEye: [0.25, 0.5], amb: 'birds' }, [['blink', 0.5], ['blink', 1.0, { g: 0.6 }]]);
sh(8, 3, 'face', { who: 'mom', ex: 'smile', set: 'fajr', amb: 'birds' }, [['v:hum', 0]]);
sh(9, 0, 'tap', { set: 'tealI', amb: 'birds' }, [['squeak', 0], ['water', 0.1, { d: 0.6 }]]);
sh(9, 0.5, 'drop', { mode: 'wudu', set: 'tealI', amb: 'birds' }, [['drip', 0.85, { f: 1760 }]]);
sh(9, 1, 'cup', { set: 'tealI', young: 1, amb: 'birds' }, [['splash', 0, { g: 0.5 }]]);
sh(9, 1.5, 'drop', { mode: 'wudu', set: 'pinkI', x: 1100, amb: 'birds' }, [['drip', 0.85, { f: 1976 }]]);
sh(9, 2, 'splash', { set: 'tealI', young: 1, amb: 'birds' }, [['splash', 0], ['punch', 0, { a: 0.03 }]]);
sh(9, 2.5, 'face', { who: 'boy', ex: 'squeeze', set: 'tealI', young: 1, wet: 1, amb: 'birds' });
sh(9, 3, 'drop', { mode: 'chin', set: 'pinkI', young: 1, amb: 'birds' }, [['drip', 0.85, { f: 2349 }]]);
sh(9, 3.5, 'feet', { set: 'tealI', young: 1, amb: 'birds' }, [['water', 0, { d: 0.3, g: 0.6 }]]);
sh(10, 0, 'prayer', { scene: 'fajr', cam: 'wide', unroll: [at(10, 0), at(10, 1)], step: [at(10, 2), at(10, 3)], amb: 'birds' }, [['whump', 0], ['whump', 1, { g: 0.7 }], ['step', 2, { g: 0.5 }], ['step', 3, { g: 0.4 }]]);
sh(11, 0, 'prayer', { scene: 'fajr', cam: 'wide', amb: 'birds' }, [['swish', 0], ['swish', 1, { g: 0.6 }]]);
sh(11, 2, 'hands', { mode: 'ears2', set: 'pinkI', amb: 'birds' }, [['punch', 0, { a: 0.015 }]]);
sh(11, 3, 'prayer', { scene: 'fajr', cam: 'wide', amb: 'birds' }, [['swish', 0, { g: 0.6 }]]);
sh(12, 0, 'prayer', { scene: 'fajr', cam: 'push', z: [1.0, 1.12], amb: 'birds' }, [['swish', 0], ['swish', 1, { g: 0.6 }]]);
sh(12, 1.5, 'face', { who: 'boy', ex: 'peekR', set: 'fajr', young: 1, kufi: 1, tilt: 22, amb: 'birds' });
sh(12, 2, 'prayer', { scene: 'fajr', cam: 'push', z: [1.12, 1.18], amb: 'birds' }, [['swish', 0], ['swish', 1, { g: 0.6 }]]);
sh(13, 0, 'prayer', { scene: 'fajr', cam: 'wide', amb: 'birds' }, [['thump', 0], ['thump', 1, { g: 0.55 }], ['punch', 0, { a: 0.02 }]]);
sh(13, 1.5, 'foreheads', { set: 'tealI', amb: 'birds' });
sh(13, 2, 'prayer', { scene: 'fajr', cam: 'wide', amb: 'birds' }, [['swish', 0, { g: 0.5 }], ['swish', 1, { g: 0.4 }]]);
sh(14, 0, 'prayer', { scene: 'fajr', cam: 'push', z: [1.0, 1.08], amb: 'birds' }, [['thump', 0], ['thump', 1, { g: 0.55 }], ['swish', 2, { g: 0.5 }], ['swish', 3, { g: 0.4 }]]);
sh(15, 0, 'prayer', { scene: 'fajr', cam: 'wide', amb: 'birds' }, [['swish', 0, { g: 0.5 }], ['swish', 1, { g: 0.5 }]]);
sh(15, 1.5, 'kiss', { set: 'fajr', judge: { kind: 'star', t: at(15, 2) }, amb: 'birds' }, [['kiss', 0.4], ['stamp', 1], ['punch', 1, { a: 0.04 }], ['lamp', 2, { f: 1760 }]]);
sh(15, 3, 'silhouette', { n: 2, set: 'fajr', amb: 'birds', hud: 0 });

// ═══ ROUND 2 · DHUHR (bars 16–25): noon, the boy at nine ═══
sh(16, 0, 'screen', { mode: 'pause2play', set: 'ink', match: 1, amb: 'room' }, [['click', 1], ['playblip', 1], ['punch', 1, { a: 0.03 }], ['blip', 2, { f: 1175 }], ['blip', 2.5, { f: 1397 }], ['blip', 3, { f: 1760 }]]);
sh(17, 0, 'card', { round: 2, set: 'dhuhr', amb: 'street' }, [['flash', 0], ['land', 1], ['pip', 2, { f: 1319 }], ['pip', 2.5, { f: 1568 }], ['punch', 1, { a: 0.03 }]]);
sh(18, 0, 'living', { amb: 'street' }, [['punch', 0, { a: 0.02 }]]);
sh(18, 1, 'thumbs', { set: 'yellowI', age: 2, amb: 'street' }, [['click', 0], ['click', 0.5], ['click', 0.75]]);
sh(18, 1.5, 'screen', { mode: 'notes', set: 'yellowI', amb: 'street' }, [['blip', 0, { f: 1568 }], ['blip', 0.5, { f: 1760 }]]);
sh(18, 2, 'face', { who: 'boy', ex: 'tongue', set: 'dhuhr', glow: 1, age: 2, amb: 'street' }, [['punch', 0, { a: 0.015 }]]);
sh(18, 3, 'living', { amb: 'street' }, [['punch', 0, { a: 0.02 }]]);
sh(19, 0, 'minaret', { tod: 'noon', rings: 1, set: 'dhuhr', amb: 'street' });
sh(19, 2, 'face', { who: 'boy', ex: 'focus', set: 'dhuhr', glow: 1, age: 2, amb: 'street' }, [['click', 0.3], ['click', 0.7]]);
sh(19, 3, 'living', { momDoor: 1, amb: 'street' }, [['step', 0, { g: 0.4 }]]);
sh(20, 0, 'knock', { set: 'yellowI', amb: 'street' }, [['knock', 0], ['knock', 1], ['punch', 0, { a: 0.012 }], ['punch', 1, { a: 0.012 }]]);
sh(20, 2, 'finger', { set: 'yellowI', age: 2, amb: 'street' }, [['pop', 0, { f: 660 }], ['punch', 0, { a: 0.02 }]]);
sh(20, 3, 'face', { who: 'mom', ex: 'patient', set: 'dhuhr', amb: 'street' });
sh(21, 0, 'clock', { step: 0, set: 'cream', amb: 'street' }, [['tick', 0, { f: 2600 }]]);
sh(21, 0.5, 'face', { who: 'mom', ex: 'patient', set: 'dhuhr', zoom: 1.05, amb: 'street' });
sh(21, 1, 'clock', { step: 1, set: 'cream', amb: 'street' }, [['tick', 0, { f: 2600 }]]);
sh(21, 1.5, 'foottap', { set: 'yellowI', amb: 'street' }, [['tap', 0], ['tap', 0.5, { g: 0.7 }]]);
sh(21, 2, 'clock', { step: 2, set: 'cream', amb: 'street' }, [['tick', 0, { f: 2600 }]]);
sh(21, 2.5, 'face', { who: 'mom', ex: 'wait', set: 'dhuhr', zoom: 1.1, amb: 'street' });
sh(21, 3, 'clock', { step: 3, set: 'cream', amb: 'street' }, [['tick', 0, { f: 2600 }]]);
sh(21, 3.5, 'face', { who: 'mom', ex: 'sigh', set: 'dhuhr', zoom: 1.15, amb: 'street' }, [['v:sigh', 0]]);
sh(22, 0, 'face', { who: 'boy', ex: [[0, 'focus'], [0.35, 'guilt']], set: 'dhuhr', glow: 1, age: 2, amb: 'street' });
sh(22, 1, 'screen', { mode: 'pause', set: 'ink', amb: 'street' }, [['click', 0], ['pauseblip', 0], ['punch', 0, { a: 0.04 }]]);
sh(22, 2, 'living', { boyRun: at(22, 2), amb: 'street' }, [['jump', 0], ['step', 0.5], ['step', 1], ['step', 1.5]]);
sh(23, 0, 'prayer', { scene: 'dhuhr', cam: 'wide', amb: 'room' }, [['swish', 0, { g: 0.6 }], ['swish', 1, { g: 0.5 }]]);
sh(23, 1.5, 'face', { who: 'boy', ex: 'lookL', set: 'dhuhr', age: 2, kufi: 1, amb: 'room' });
sh(23, 2, 'couch', { set: 'yellowI', amb: 'room' }, [['pauseblip', 0, { g: 0.25 }]]);
sh(23, 2.5, 'prayer', { scene: 'dhuhr', cam: 'wide', amb: 'room' }, [['swish', 0.5, { g: 0.5 }], ['swish', 1, { g: 0.5 }]]);
sh(24, 0, 'prayer', { scene: 'dhuhr', cam: 'wide', amb: 'room' }, [['thump', 0], ['thump', 1, { g: 0.5 }]]);
sh(24, 1.5, 'fingers', { set: 'tealI', amb: 'room' }, [['ghost', 0], ['ghost', 0.25], ['ghost', 0.5], ['ghost', 0.75], ['ghost', 1.0], ['ghost', 1.25]]);
sh(24, 3, 'prayer', { scene: 'dhuhr', cam: 'wide', amb: 'room' }, [['thump', 0, { g: 0.5 }]]);
sh(25, 0, 'prayer', { scene: 'dhuhr', cam: 'wide', amb: 'room' }, [['step', 0.6], ['step', 0.85], ['jump', 0.95]]);
sh(25, 1, 'face', { who: 'mom', ex: [[0, 'smile']], set: 'dhuhr', turn: 1, amb: 'room' });
sh(25, 1.5, 'prayer', { scene: 'dhuhr', cam: 'push', z: [1.0, 1.1], judge: { kind: 'half', t: at(25, 3) }, amb: 'room' }, [['click', 0.5, { g: 0.4 }], ['click', 0.75, { g: 0.4 }], ['stamp', 1.5, { g: 0.6 }], ['wah', 1.5], ['punch', 1.5, { a: 0.03 }], ['lamp', 1.7, { f: 880, g: 0.6 }]]);

// ═══ ROUND 3 · ASR (bars 26–35): afternoon, the boy at twelve ═══
sh(26, 0, 'card', { round: 3, set: 'asr', amb: 'park' }, [['flash', 0], ['land', 1], ['pip', 2, { f: 1319 }], ['pip', 2.33, { f: 1568 }], ['pip', 2.66, { f: 1760 }], ['punch', 1, { a: 0.03 }]]);
const ballBeats = (n0, n1) => { const e = []; for (let i = n0; i < n1; i++) e.push(['wall', i], ['ball', i + 0.5, { g: 0.7 }]); return e; };
sh(27, 0, 'street', { amb: 'park', tilt: 1 }, [...ballBeats(0, 4)]);
sh(28, 0, 'ballwall', { set: 'orangeI', amb: 'park' }, [['wall', 0], ['punch', 0, { a: 0.025 }]]);
sh(28, 0.5, 'sneaker', { set: 'tealI', amb: 'park' }, [['kickball', 0, { g: 0.6 }]]);
sh(28, 1, 'friend', { who: 'f1', set: 'orangeI', amb: 'park' }, [['wall', 0], ['pop', 0.1, { f: 990, g: 0.4 }]]);
sh(28, 1.5, 'street', { amb: 'park' }, [['ball', 0, { g: 0.7 }]]);
sh(28, 2, 'ballwall', { set: 'purpleI', amb: 'park' }, [['wall', 0], ['punch', 0, { a: 0.025 }]]);
sh(28, 2.5, 'sneaker', { set: 'tealI', amb: 'park' }, [['kickball', 0, { g: 0.6 }]]);
sh(28, 3, 'friend', { who: 'f2', set: 'orangeI', amb: 'park' }, [['wall', 0], ['pop', 0.1, { f: 1175, g: 0.4 }]]);
sh(28, 3.5, 'street', { amb: 'park' }, [['ball', 0, { g: 0.7 }]]);
sh(29, 0, 'minaret', { tod: 'aft', rings: 1, set: 'asr', amb: 'park' }, [['wall', 0, { g: 0.5 }]]);
sh(29, 1, 'street', { trap: at(29, 1), amb: 'park' }, [['trap', 0], ['punch', 0, { a: 0.02 }]]);
sh(29, 2, 'face', { who: 'boy', ex: 'lookoff', set: 'asr', age: 3, amb: 'park' });
sh(29, 3, 'friend', { who: 'f1', beckon: 1, set: 'orangeI', amb: 'park' });
sh(30, 0, 'face', { who: 'boy', ex: 'torn', set: 'asr', age: 3, zoom: 1.12, amb: 'park' }, [['v:breath', 0.3, { g: 0.5 }]]);
sh(30, 1, 'house', { set: 'asr', amb: 'park' });
sh(30, 2, 'football', { set: 'tealI', amb: 'park' }, [['creak', 0.4, { g: 0.25, f: 1.6 }]]);
sh(30, 3, 'street', { kick: at(30, 3), amb: 'park' }, [['kickball', 0], ['whoosh', 0.1, { d: 0.45 }], ['punch', 0, { a: 0.05 }], ['v:effort', 0, { g: 0.5 }]]);
sh(31, 0, 'prayer', { scene: 'asr', cam: 'match', amb: 'room' }, [['thump', 0], ['punch', 0, { a: 0.02 }]]);
sh(31, 1, 'emptymat', { set: 'asr', amb: 'room' });
sh(31, 2, 'prayer', { scene: 'asr', cam: 'wide', amb: 'room' }, [['swish', 0, { g: 0.5 }]]);
sh(32, 0, 'prayer', { scene: 'asr', cam: 'wide', amb: 'room' }, [['swish', 0, { g: 0.5 }]]);
sh(32, 0.5, 'ballwall', { set: 'orangeI', amb: 'park' }, [['wall', 0]]);
sh(32, 1, 'prayer', { scene: 'asr', cam: 'wide', amb: 'room' }, [['swish', 0, { g: 0.5 }]]);
sh(32, 1.5, 'street', { amb: 'park' }, [['ball', 0]]);
sh(32, 2, 'prayer', { scene: 'asr', cam: 'match', amb: 'room' }, [['thump', 0]]);
sh(32, 2.5, 'ballground', { set: 'orangeI', amb: 'park' }, [['ball', 0], ['punch', 0, { a: 0.02 }]]);
sh(32, 3, 'prayer', { scene: 'asr', cam: 'close', amb: 'room' });
sh(32, 3.5, 'street', { amb: 'park' }, [['wall', 0, { g: 0.7 }]]);
sh(33, 0, 'prayer', { scene: 'asr', cam: 'close', amb: 'room' }, [['v:cough', 0], ['v:cough2', 0.7, { g: 0.7 }]]);
sh(33, 1, 'chest', { set: 'asr', amb: 'room' }, [['cloth', 0.1, { g: 0.6 }]]);
sh(33, 2, 'prayer', { scene: 'asr', cam: 'close', amb: 'room' });
sh(33, 3, 'face', { who: 'mom', ex: [[0, 'wince'], [0.45, 'calm']], set: 'asr', amb: 'room' }, [['v:breath', 0.4, { g: 0.4, who: 'mom' }]]);
sh(34, 0, 'prayer', { scene: 'asr', cam: 'wide', amb: 'room' }, [['swish', 0, { g: 0.5 }], ['swish', 1, { g: 0.5 }]]);
sh(34, 2, 'smooth', { set: 'tealI', amb: 'room' }, [['cloth', 0, { d: 0.6 }], ['cloth', 1, { d: 0.6, g: 0.7 }]]);
sh(35, 0, 'prayer', { scene: 'asr', cam: 'wide', judge: { kind: 'ring', t: at(35, 0) }, amb: 'room' }, [['buzzer', 0], ['punch', 0, { a: 0.03 }], ['lampoff', 1]]);
sh(35, 2, 'street', { goal: at(35, 2), amb: 'park' }, [['wall', 0], ['cheer', 0.1], ['punch', 0, { a: 0.03 }]]);
sh(35, 3, 'sun', { tod: 'aft', sink: 1, set: 'asr', amb: 'park' }, [['pip', 0, { f: 784, g: 0.4 }]]);

// ═══ ROUND 4 · MAGHRIB (bars 36–47): sunset, the boy at fourteen ═══
sh(36, 0, 'card', { round: 4, set: 'maghrib', amb: 'roomIn' }, [['flash', 0], ['land', 1], ['pip', 2, { f: 1319 }], ['pip', 2.25, { f: 1568 }], ['pip', 2.5, { f: 1760 }], ['pip', 2.75, { f: 2093 }], ['punch', 1, { a: 0.04 }]]);
sh(37, 0, 'myroom', { amb: 'roomIn', persp: 'in' }, [['punch', 0, { a: 0.02 }], ['punch', 1, { a: 0.015 }]]);
sh(37, 2, 'phones', { mode: 'cushion', set: 'redI', amb: 'roomIn', persp: 'in' }, [['punch', 0, { a: 0.02 }]]);
sh(37, 2.5, 'screen', { mode: 'notes', set: 'ink', fast: 1, amb: 'roomIn', persp: 'in' }, [['blip', 0, { f: 1760 }]]);
sh(37, 3, 'myroom', { amb: 'roomIn', persp: 'in' });
sh(38, 0, 'hallway', { amb: 'hall', persp: 'out' }, [['knock', 2, { g: 0.8 }], ['knock', 3, { g: 0.8 }], ['v:cough', 1.5, { g: 0.5 }]]);
sh(39, 0, 'myroom', { amb: 'roomIn', persp: 'in' }, [['knock', 0, { g: 0.12, muffle: 1 }], ['knock', 1, { g: 0.12, muffle: 1 }]]);
sh(39, 2, 'face', { who: 'boy', ex: 'grin', set: 'maghrib', glow: 1, glowCol: '#B8F3FF', age: 4, phones: 1, amb: 'roomIn', persp: 'in' });
sh(39, 3, 'screen', { mode: 'stack', set: 'ink', amb: 'roomIn', persp: 'in' }, [['blip', 0, { f: 2093 }], ['blip', 0.5, { f: 2349 }]]);
sh(40, 0, 'hallway', { amb: 'hall', persp: 'out' }, [['creak', 1, { g: 0.8 }], ['v:breath', 0.4, { g: 0.5, who: 'mom' }]]);
sh(40, 2, 'chairmat', { set: 'redI', amb: 'hall', persp: 'out' }, [['whump', 0.2, { g: 0.5 }]]);
sh(40, 3, 'hallway', { cam: 'close', amb: 'hall', persp: 'out' }, [['swish', 0, { g: 0.4 }]]);
{ // bar 41: quarters · bar 42: eighths · bar 43: sixteenths — the cross-cut accelerates
  const Q = [['thumbs', { set: 'redI', age: 4 }, 'in'], ['tremble', { set: 'maghrib' }, 'out'], ['screen', { mode: 'notes', set: 'ink', fast: 1 }, 'in'], ['tasbih', { set: 'redI' }, 'out']];
  Q.forEach(([k, p, ps], i) => sh(41, i, k, { ...p, amb: ps === 'in' ? 'roomIn' : 'hall', persp: ps }, k === 'thumbs' ? [['click', 0], ['click', 0.5]] : k === 'tasbih' ? [['bead', 0.1, { f: 2637, g: 0.4 }], ['bead', 0.6, { f: 2637, g: 0.4 }]] : k === 'screen' ? [['blip', 0, { f: 1760 }]] : []));
  const E = [['thumbs', { set: 'redI', age: 4 }, 'in'], ['face', { who: 'mom', ex: 'pale', set: 'maghrib' }, 'out'], ['screen', { mode: 'star', set: 'ink' }, 'in'], ['sun', { tod: 'set', sink: 1, set: 'maghrib' }, 'out'],
    ['thumbs', { set: 'purpleI', age: 4 }, 'in'], ['hallway', { cam: 'close' }, 'out'], ['face', { who: 'boy', ex: 'grin', set: 'maghrib', glow: 1, age: 4, phones: 1 }, 'in'], ['face', { who: 'mom', ex: 'wince', set: 'maghrib', zoom: 1.12 }, 'out']];
  E.forEach(([k, p, ps], i) => sh(42, i * 0.5, k, { ...p, amb: ps === 'in' ? 'roomIn' : 'hall', persp: ps }, k === 'thumbs' ? [['click', 0]] : k === 'screen' ? [['blip', 0, { f: 2093 }], ['punch', 0, { a: 0.02 }]] : []));
  const S = ['thumbs', 'tasbih', 'screen', 'facemom', 'thumbs', 'tremble', 'screen', 'faceboy', 'thumbs', 'tasbih', 'screen', 'facemom', 'thumbs', 'tremble', 'faceboy', 'facemom'];
  const sets = ['redI', 'maghrib', 'ink', 'maghrib', 'purpleI', 'redI', 'ink', 'maghrib', 'redI', 'maghrib', 'ink', 'redI', 'purpleI', 'maghrib', 'redI', 'ink'];
  S.forEach((k, i) => {
    const ps = /thumbs|screen|faceboy/.test(k) ? 'in' : 'out';
    const p = k === 'facemom' ? { kind: 'face', who: 'mom', ex: i > 12 ? 'wince' : 'pale', zoom: 1 + i * 0.02 } : k === 'faceboy' ? { kind: 'face', who: 'boy', ex: 'grin', glow: 1, age: 4, phones: 1, zoom: 1 + i * 0.02 } : { kind: k, mode: k === 'screen' ? 'notes' : undefined, fast: 1, age: 4 };
    const kind = p.kind || k; delete p.kind;
    sh(43, i * 0.25, kind, { ...p, set: sets[i], amb: ps === 'in' ? 'roomIn' : 'hall', persp: ps }, [[ps === 'in' ? 'click' : 'bead', 0, { f: 2000 + i * 60, g: 0.35 }]]);
  });
}
sh(44, 0, 'beads', { mode: 'snap', set: 'redI', amb: 'hall', persp: 'out' }, [['snap', 0], ['punch', 0, { a: 0.06 }]]);
sh(44, 1, 'beads', { mode: 'scatter', set: 'maghrib', amb: 'hall', persp: 'out' }, [0, 0.5, 1, 1.5, 2, 2.5].map((b, i) => ['bead', b, { f: [2637, 2349, 2093, 1760, 1568, 1319][i], g: 0.7 }]));
sh(45, 0, 'beads', { mode: 'door', set: 'maghrib', amb: 'hall', persp: 'out' }, [['bead', 0.3, { f: 1175, g: 0.5 }], ['roll', 0, { d: 1 }]]);
sh(45, 1, 'beads', { mode: 'toe', set: 'redI', amb: 'roomIn', persp: 'in' }, [['bead', 0.5, { f: 1047, g: 0.8 }], ['punch', 0.5, { a: 0.015 }]]);
sh(45, 2, 'face', { who: 'boy', ex: [[0, 'grin'], [0.4, 'notice']], set: 'maghrib', glow: 1, age: 4, phonesOff: [at(45, 3.25), at(46, 0)], amb: 'roomIn', persp: 'in' }, [['cloth', 1.3, { g: 0.6 }]]);
sh(46, 0, 'face', { who: 'boy', ex: 'stunned', set: 'redI', age: 4, phones: 'neck', still: 1, amb: 'none', persp: 'silent', hud: 0 }, [['bead', 2, { f: 880, g: 0.5, settle: 1 }], ['thud', 3, { g: 0.55, muffle: 1 }]]);
sh(47, 0, 'door', { mode: 'open', set: 'maghrib', amb: 'hall' }, [['doorbang', 0], ['punch', 0, { a: 0.06 }]]);
sh(47, 1, 'collapse', { amb: 'hall' }, [['step', 0, { g: 0.6 }]]);
sh(47, 2, 'face', { who: 'boy', ex: 'horror', set: 'redI', age: 4, phones: 'neck', amb: 'hall' }, [['v:gasp', 0], ['punch', 0, { a: 0.03 }]]);
sh(47, 3, 'glyph', { icon: 'lampcrack', set: 'ink', amb: 'hall', hud: 0 }, [['crack', 0], ['punch', 0, { a: 0.04 }]]);

// ═══ ROUND 5 · ISHA (bars 48–63): night ═══
sh(48, 0, 'card', { round: 5, set: 'isha', silent: 1, amb: 'hospital' }, [['flash', 0, { a: 0.5 }]]);
sh(49, 0, 'hospital', { cam: 'push', z: [1.0, 1.08], amb: 'hospital' });
sh(50, 0, 'hands', { mode: 'hold', set: 'navyI', age: 4, amb: 'hospital' }, [['sheet', 0.3, { g: 0.4 }]]);
sh(50, 1, 'monitor', { mode: 'beat', set: 'ink', amb: 'hospital' });
sh(50, 2, 'drop', { mode: 'iv', set: 'navyI', amb: 'hospital' }, [['drip', 0.85, { f: 1760, g: 0.6 }]]);
sh(50, 3, 'face', { who: 'boy', ex: 'swollen', set: 'isha', age: 4, amb: 'hospital' });
sh(51, 0, 'minaret', { tod: 'night', rings: 1, set: 'isha', window: 1, amb: 'hospital' });
sh(51, 1, 'face', { who: 'mom', ex: [[0, 'window'], [1.4, 'soft']], set: 'isha', bed: 1, amb: 'hospital' });
sh(52, 0, 'hospital', { cam: 'bed', tryRaise: at(52, 0), amb: 'hospital' }, [['sheet', 0.2, { g: 0.5 }], ['sheet', 2, { g: 0.4 }], ['v:breath', 0.4, { g: 0.4, who: 'mom' }]]);
sh(52, 3, 'face', { who: 'boy', ex: 'realize', set: 'isha', age: 4, amb: 'hospital' });
sh(53, 0, 'hands', { mode: 'raiseHers', set: 'navyI', amb: 'hospital' }, [['sheet', 0.1, { g: 0.4 }]]);
sh(53, 3, 'face', { who: 'mom', ex: 'tear', set: 'isha', bed: 1, amb: 'hospital' }, [['v:breath', 0.2, { g: 0.35, who: 'mom' }]]);
sh(54, 0, 'matunroll', { set: 'tealI', amb: 'hospital' }, [['whump', 0.3]]);
sh(54, 1, 'kufi', { set: 'navyI', age: 4, amb: 'hospital' }, [['cloth', 0.2, { g: 0.6 }], ['v:breath', 0.6, { g: 0.45 }]]);
sh(54, 2, 'hospray', { amb: 'hospital' }, [['swish', 0, { g: 0.5 }]]);
sh(55, 0, 'hospray', { amb: 'hospital' }, [['swish', 0, { g: 0.5 }], ['swish', 2, { g: 0.5 }], ['swish', 3, { g: 0.4 }]]);
sh(56, 0, 'hospray', { cam: 'push', z: [1.0, 1.1], amb: 'hospital' }, [['thump', 0, { g: 0.8 }], ['swish', 2, { g: 0.4 }]]);
sh(57, 0, 'hospray', { cam: 'push', z: [1.1, 1.14], amb: 'hospital' }, [['thump', 0, { g: 0.8 }]]);
sh(57, 1, 'monitor', { mode: 'flat', flatAt: at(57, 1), set: 'ink', amb: 'hospital' });
sh(58, 0, 'hospray', { cam: 'locked', z: [1.22, 1.22], still: 1, amb: 'hospital', hud: 0 });
sh(60, 0, 'hospray', { cam: 'locked', z: [1.22, 1.22], amb: 'hospital', hud: 0 }, [['cloth', 0, { d: 0.9, g: 0.8 }], ['v:breath', 0.2, { g: 0.6 }]]);
sh(60, 2, 'monitor', { mode: 'flat', flatAt: at(57, 1), set: 'ink', amb: 'hospital', hud: 0 });
sh(61, 0, 'face', { who: 'mom', ex: 'dead', set: 'isha', bed: 1, amb: 'hospital', hud: 0 });
sh(61, 1, 'face', { who: 'boy', ex: [[0, 'stunned'], [0.8, 'crumple'], [1.6, 'cry']], set: 'isha', age: 4, push: [1.0, 1.15], amb: 'hospital', hud: 0 }, [['v:sob2', 1.6]]);
sh(62, 0, 'hands', { mode: 'headOnHand', set: 'navyI', amb: 'hospital' }, [['sheet', 0.1, { g: 0.5 }], ['v:sob3', 0.4, { g: 0.7 }]]);
sh(62, 2, 'hospital', { cam: 'pull', z: [1.25, 0.92], boyBent: 1, amb: 'hospital' }, [['lamp', 1, { f: 1175, g: 0.35 }]]);
sh(63, 0, 'palm', { set: 'navyI', amb: 'hospital', close: at(63, 2) }, [['bead', 0.5, { f: 1319, g: 0.4 }], ['cloth', 2, { g: 0.5 }]]);
sh(63, 3, 'black', { amb: 'none' });

// ═══ CODA (bars 64–72): the next dawn ═══
sh(64, 0, 'black', { amb: 'birds' });
sh(64, 2, 'eye', { who: 'boy', mode: 'self', set: 'fajr', amb: 'birds' }, [['blink', 0.8, { g: 0.6 }]]);
sh(65, 0, 'tap', { set: 'tealI', amb: 'birds' }, [['squeak', 0], ['water', 0.1, { d: 0.6 }]]);
sh(65, 0.5, 'drop', { mode: 'wudu', set: 'tealI', amb: 'birds' }, [['drip', 0.85, { f: 1760 }]]);
sh(65, 1, 'cup', { set: 'tealI', amb: 'birds' }, [['splash', 0, { g: 0.5 }]]);
sh(65, 1.5, 'drop', { mode: 'wudu', set: 'pinkI', x: 1100, amb: 'birds' }, [['drip', 0.85, { f: 1976 }]]);
sh(65, 2, 'splash', { set: 'tealI', age: 4, amb: 'birds' }, [['splash', 0], ['punch', 0, { a: 0.02 }]]);
sh(65, 3, 'drop', { mode: 'chin', set: 'pinkI', age: 4, amb: 'birds' }, [['drip', 0.85, { f: 2349 }]]);
sh(65, 3.5, 'feet', { set: 'tealI', age: 4, amb: 'birds' }, [['water', 0, { d: 0.3, g: 0.6 }]]);
sh(66, 0, 'codapray', { cam: 'wide', unroll: [at(66, 0)], amb: 'birds' }, [['whump', 0]]);
sh(66, 2, 'beadplace', { set: 'tealI', amb: 'birds' }, [['bead', 0.5, { f: 1319, g: 0.6 }]]);
sh(66, 3, 'codapray', { cam: 'wide', amb: 'birds' }, [['step', 0, { g: 0.4 }]]);
sh(67, 0, 'codapray', { cam: 'wide', amb: 'birds' }, [['swish', 0, { g: 0.5 }], ['swish', 1, { g: 0.4 }], ['swish', 2, { g: 0.5 }], ['swish', 3, { g: 0.4 }]]);
sh(68, 0, 'codapray', { cam: 'push', z: [1.0, 1.06], amb: 'birds' }, [['thump', 0], ['punch', 0, { a: 0.03 }]]);
sh(68, 1, 'foreheadbead', { set: 'tealI', amb: 'birds' });
sh(68, 2, 'codapray', { cam: 'push', z: [1.06, 1.1], amb: 'birds' }, [['thump', 0], ['punch', 0, { a: 0.03 }], ['swish', 1, { g: 0.4 }]]);
sh(69, 0, 'codapray', { cam: 'wide', amb: 'birds' }, [['swish', 0, { g: 0.5 }], ['swish', 1, { g: 0.5 }]]);
sh(69, 1.5, 'face', { who: 'boy', ex: [[0, 'soft'], [0.6, 'tearsmile']], set: 'coda', age: 4, kufi: 1, push: [1.0, 1.1], amb: 'birds' }, [['v:breath', 0.5, { g: 0.5 }]]);
sh(70, 0, 'codapray', { cam: 'wide', judge: { kind: 'star', t: at(70, 0), tx: 720, ty: 860 }, amb: 'birds' }, [['stamp', 0, { big: 1 }], ['punch', 0, { a: 0.05 }],
  ...[0, 1, 2, 3, 4].map(i => ['lamp', 0.5 + i * 0.5, { f: [1175, 1319, 1480, 1760, 2349][i] }])]);
sh(71, 0, 'silhouette', { n: 1, set: 'coda', amb: 'birds', hud: 0 });
sh(72, 0, 'black', { amb: 'none' });

SHOTS.forEach((s, i) => { s.t1 = i + 1 < SHOTS.length ? SHOTS[i + 1].t0 : DUR_ALL; s.scene = sceneAt(s.t0).id; });
{ const n = {}; SHOTS.forEach(s => { n[s.scene] = (n[s.scene] || 0) + 1; s.id = `${s.scene}-${String(n[s.scene]).padStart(2, '0')}`; }); }
export const shotAt = t => { let lo = 0, hi = SHOTS.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (SHOTS[m].t0 <= t) lo = m; else hi = m - 1; } return SHOTS[lo]; };

// ——— music plan: one section per bar (the score is built from this, so picture and music can't drift) ———
export const MUSIC = {};
const span = (a, b, mode) => { for (let i = a; i < b; i++) MUSIC[i] = mode; };
span(0, 4, 'hook'); span(4, 5, 'silence'); span(5, 6, 'rewind');
span(6, 7, 'card1'); span(7, 16, 'lullaby');
span(16, 17, 'start'); span(17, 18, 'card2'); span(18, 22, 'pop'); span(22, 23, 'pause'); span(23, 26, 'canon');
span(26, 27, 'card3'); span(27, 29, 'funk'); span(29, 30, 'break'); span(30, 31, 'build'); span(31, 36, 'split');
span(36, 37, 'card4'); span(37, 41, 'electro'); span(41, 43, 'electro2'); span(43, 44, 'frenzy'); span(44, 46, 'snap'); span(46, 47, 'silence'); span(47, 48, 'stab');
span(48, 49, 'card5'); span(49, 54, 'night'); span(54, 57, 'answer'); span(57, 59, 'flat'); span(59, 60, 'silence'); span(60, 64, 'grief');
span(64, 66, 'dawnCall'); span(66, 68, 'dawnSparse'); span(68, 72, 'dawn'); span(72, 73, 'end');

// ——— heartbeat: lub on a beat, dub an eighth later (the film's kick) ———
function heartEvents() {
  const E = [], hb = (t, g = 1, dub = true) => { E.push({ t, type: 'heart', kind: 'lub', g }); if (dub) E.push({ t: t + 0.25, type: 'heart', kind: 'dub', g: g * 0.7 }); };
  for (let b = 0; b < 3; b++) { hb(at(b, 0), 1); hb(at(b, 2), b === 2 ? 0.8 : 1); }
  hb(at(3, 0), 0.9, false); hb(at(3, 1.5), 0.6); hb(at(3, 3.25), 0.45, false);   // the stutter: irregular, failing
  for (let b = 6; b < 16; b++) { hb(at(b, 0), 0.5); hb(at(b, 2), 0.5); }
  for (let b = 16; b < 31; b++) for (const k of [0, 2]) { if (b === 16 && k === 0) continue; hb(at(b, k), MUSIC[b] === 'canon' ? 0.55 : 0.85); }
  for (let b = 31; b < 36; b++) for (const k of [0, 2]) { if (b === 33 && k === 2) continue; hb(at(b, k), 0.6); }   // the skip at bar 33
  for (let b = 36; b < 43; b++) for (const k of [0, 2]) hb(at(b, k), 1);
  // frenzy: irregular, faster
  [0, 0.75, 1.5, 2, 2.75, 3.25].forEach((k, i) => hb(at(43, k), 0.9, i % 2 === 0));
  [0, 1.25, 2, 3.5].forEach(k => hb(at(44, k), 0.85, false));
  [0, 1.5, 3].forEach(k => hb(at(45, k), 0.7, k !== 3));
  for (let b = 48; b < 54; b++) for (const k of [0, 2]) hb(at(b, k), 0.45);
  hb(at(54, 0), 0.45); hb(at(54, 3), 0.45);   // the answers: his move, then her heart
  hb(at(55, 1), 0.42); hb(at(55, 3), 0.38); hb(at(56, 1), 0.3); hb(at(56, 3), 0.2, false);
  // reborn in the coda from his forehead
  for (let b = 68; b < 72; b++) for (const k of [0, 2]) hb(at(b, k), b === 68 ? 0.7 : 0.55);
  hb(at(72, 1), 0.6);
  return E;
}

// ——— vocal: the calls (wordless), hum ———
const CALLS = [
  { t: at(4, 2), v: 'note', g: 0.55, dist: 1 },
  { t: at(7, 0), v: 'call', g: 0.6, dist: 1 },
  { t: at(19, 0), v: 'call', g: 0.75, dist: 1 },
  { t: at(29, 0), v: 'call', g: 0.75, dist: 1 },
  { t: at(38, 0), v: 'call', g: 0.85, dist: 0.6 },
  { t: at(51, 0), v: 'call', g: 0.6, dist: 1.2 },
  { t: at(64, 0), v: 'call', g: 0.55, dist: 1.3 },
];

// ——— all events, absolute time ———
export function buildEvents() {
  const E = [];
  for (let b = 0; b < END_BAR; b++) E.push({ t: at(b), type: 'bar', bar: b, mode: MUSIC[b] });
  E.push(...heartEvents());
  CALLS.forEach(c => E.push({ t: c.t, type: 'v:' + c.v, g: c.g, dist: c.dist }));
  // monitor beeps in the hospital: on each lub while she lives
  E.filter(e => e.type === 'heart' && e.kind === 'lub' && e.t >= at(48) && e.t < at(57)).forEach(e => E.push({ t: e.t, type: 'beep', f: 988, g: 0.35 }));
  E.push({ t: at(57, 1), type: 'flatline', d: at(59) - at(57, 1) });
  for (const s of SHOTS) {
    E.push({ t: s.t0, type: 'shot', id: s.id, kind: s.kind, amb: s.p.amb ?? 'room', persp: s.p.persp ?? null });
    for (const [type, off, p = {}] of s.ev) E.push({ t: +(s.t0 + off * BT).toFixed(4), type, ...p });
  }
  E.sort((a, b) => a.t - b.t);
  return E;
}
