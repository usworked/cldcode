// Every shot: sets camera + lamps, draws its pieces, and lists its sound events [localTime, type, gain].
import { cam, lamps, layer, cut, piece, blob, poly, FX, INK, DYE, S, clamp, lerp, mulberry, vnoise } from './engine.js';
import * as P from './puppets.js';
const { figure, POSE, walk, run, mix } = P;
import { ss, eo, ei, eio, back, spring, seg } from '/core/lib.js';
const sin = Math.sin, cos = Math.cos;
const row = (n, i = 1, y = 330, x0 = 360, x1 = 1560, r = 680) => Array.from({ length: n }, (_, k) => ({ x: n === 1 ? (x0 + x1) / 2 : lerp(x0, x1, k / (n - 1)), y, i, r, seed: k }));
const crash = (t, z0, z1, dur = .25) => lerp(z0, z1, back(t / dur, 1.4));
const GY = 860;
const darkScreen = c => piece(c, z => { z.beginPath(); z.rect(-4000, -4000, 10000, 10000); }, '#24160d');

export const SH = {};
// ================= HOOK =================
SH.S01 = { ev: [[0, 'heart'], [.8, 'heart'], [1.35, 'lamphiss']], f(t, d) {
  cam(960, 540, 1 + t * .12); lamps([{ x: 960, y: 520, i: 1.6, r: 260 }]);
  layer(c => { darkScreen(c); cut(c, z => { P.arch(z, 960, 600, 90 + t * 20, 120 + t * 20); z.fill(); }); P.lattice(c, 900, 470, 120, 140, 14); });
} };
SH.S02 = { ev: [[0, 'smash'], [0, 'slap'], [.3, 'scrape']], f(t) {
  cam(980, 520, crash(t, 2.6, 1.9)); lamps(row(2, 1.1, 420, 700, 1250, 500));
  layer(c => { P.ground(c, 700); P.oilLamp(c, 1040 + t * 60, 600 + t * t * 260, 1.6, .2 + t * 1.6); P.bigHand(c, 820, 520 - t * 20, .9, -.3 - t * .4, 'open', DYE.hide); });
} };
SH.S03 = { ev: [[0, 'oil']], f(t) {
  cam(960, 720, 2.2); lamps(row(2, 1.2, 600, 700, 1300, 520));
  layer(c => { P.ground(c, 760, DYE.dark); const L = 120 + t * 500;
    piece(c, z => blob(z, [[800, 762], [800 + L * .5, 752 - 6 * sin(t * 30)], [800 + L, 760], [800 + L * .6, 772], [820, 770]]), '#3d200e');
    P.flameTongue(c, 800 + L, 760, 40 + t * 90, 40, Math.floor(t * 12) + 3); });
} };
SH.S04 = { ev: [[0, 'fwoomp'], [0, 'fireroar'], [.2, 'whoosh'], [.4, 'stepsrun']], f(t, d, g) {
  const px = lerp(500, 1150, eo(t / d)); cam(px + 120, 540, 1.05); lamps([...row(4, 1.4, 380, 600, 1600, 600)]);
  layer(c => { P.house(c, 1300, GY, 520, 380, { dye: DYE.hide, dome: true, doorOpen: true, seed: 3 }); P.ground(c, GY); P.fire(c, 1300, GY - 380, 560, 300, g, 4); P.fire(c, 1100, GY, 220, 220, g, 7); });
  layer(c => figure(c, { x: px, y: GY, s: .9, f: 1, pose: run(t * 14), who: 'amash', t: g, rod: false }));
  FX.flash = Math.max(0, 1 - t * 6) * .8;
} };
SH.S05 = { ev: [[0, 'snap'], [.1, 'beads']], f(t) {
  cam(960, 520, crash(t, 2.4, 1.7)); lamps(row(1, 1.4, 500, 960, 960, 520));
  layer(c => P.beads(c, 960, 560, 2, { broken: clamp(t * 2.2), rot: .2 }));
} };
SH.S06 = { ev: [[0, 'biggong'], [0, 'cut'], [.25, 'lampon'], [5.0, 'lift']], f(t, d) {
  const on = clamp(t / .5), off = clamp((t - (d - .6)) / .6), s = lerp(1.35, 1, eo(on)) + off * .3;
  cam(960, 540, 1); lamps([{ x: 960, y: 480, i: lerp(0, 1.3, back(clamp((t - .25) / .5), 2.5)) * (1 - off * .4), r: 720 }]);
  layer(c => P.plaque(c, 960, 500, 1040, 260, 'THE LAMP KEEPER', 100), { sc: s, blur: (1 - on) * 14 + off * 16, alpha: 1 - off });
} };
// ================= BROTHERS =================
SH.S07 = { ev: [[0, 'cut'], [0, 'night'], [1.5, 'dog']], f(t, d, g) {
  cam(lerp(780, 1300, ss(t / d)), 520, .92); lamps(row(2, .85, 300, 500, 1700, 700));
  layer(c => { P.skyBand(c, -800, 3400, -200, 260); P.moon(c, 1500, 160, 60); });
  layer(c => { P.minaret(c, 1220, GY, 620); P.house(c, 560, GY, 360, 260, { seed: 2, dome: true }); P.house(c, 900, GY, 280, 330, { seed: 5, dye: DYE.ochre });
    P.house(c, 1560, GY, 420, 240, { seed: 7 }); P.house(c, 1960, GY, 300, 300, { seed: 8, dye: DYE.ochre, dome: true, domeDye: DYE.indigo });
    P.palm(c, 260, GY, 360, sin(g) * .5); P.palm(c, 1800, GY, 300, sin(g + 1) * .5); P.ground(c, GY); });
} };
SH.S08 = { ev: [[0, 'cut'], [0, 'dawnroom'], [1.2, 'cloth'], [2.6, 'kneel']], f(t, d, g) {
  cam(940, 560, lerp(1.1, 1.22, t / d)); lamps([{ x: 1380, y: 330, i: 1.0, r: 560 }, { x: 600, y: 420, i: .45, r: 500 }]);
  layer(c => { piece(c, z => { z.beginPath(); z.rect(-500, -500, 3000, 2000); }, DYE.dark);
    cut(c, z => { P.arch(z, 1380, 520, 220, 280); z.fill(); }); P.lattice(c, 1270, 250, 220, 270, 22); P.moon(c, 1380, 330, 40); P.ground(c, GY, DYE.dark); P.rug(c, 900, GY, 420); });
  const k = ss(seg(t, .8, 2.8)); layer(c => figure(c, { x: 830, y: GY - 14, s: 1.05, f: 1, pose: mix(POSE.kneel, POSE.sujood, k), who: 'amin', t: g, headGround: k > .5 }));
} };
const bowClose = (who, t, g, k) => {
  cam(1090, 818, 3.2); lamps([{ x: 1250, y: 650, i: 1.1, r: 300 }]);
  layer(c => { P.ground(c, GY, DYE.dark); P.rug(c, 900, GY, 520); });
  layer(c => figure(c, { x: 830, y: GY - 14, s: 1.05, f: 1, pose: mix(POSE.kneel, POSE.sujood, k), who, t: g, headGround: true, rod: false }));
};
SH.S09 = { ev: [[0, 'cut'], [.45, 'touch']], f(t, d, g) { bowClose('amin', t, g, lerp(.75, 1, eo(t / .5))); } };
SH.S10 = { ev: [[0, 'thud'], [0, 'tavern']], f(t, d, g) {
  cam(1090, 760, 2.6); lamps([{ x: 1300, y: 560, i: 1.3, r: 320, seed: 9 }]);
  layer(c => { piece(c, z => { z.beginPath(); z.rect(980, 800, 900, 26); }, DYE.dark); P.die(c, 1270, 770, .4, .3, 6); P.die(c, 1340, 780, .35, -.2, 1); P.coin(c, 1420, 790, 14); });
  layer(c => figure(c, { x: 800, y: 1010, s: 1.05, f: 1, pose: mix(POSE.hunch, POSE.slump, eo(t / .25)), who: 'idris', t: g, rod: false }));
} };
SH.S11a = { ev: [[0, 'dice']], f(t) { cam(960, 540, 1.6); lamps(row(2, 1.2, 420, 700, 1200, 480));
  layer(c => { P.ground(c, 700, DYE.dark); P.die(c, 820 + t * 300, 600 - sin(t * 9) * 60, 1, t * 9, 5); P.die(c, 1060 + t * 200, 620 - sin(t * 8 + 1) * 40, .9, -t * 7, 3); }); } };
SH.S11b = { ev: [[0, 'coins']], f(t) { cam(960, 560, 1.8); lamps(row(2, 1.3, 480, 700, 1200, 480));
  layer(c => { P.ground(c, 700, DYE.dark); for (let k = 0; k < 7; k++) P.coin(c, 700 + k * 70 + t * 200, 660 - k * 6 - (k % 2) * 20, 34, t * 6 + k); }); } };
SH.S11c = { ev: [[0, 'blade']], f(t) { cam(960, 540, 1.7); lamps([...row(1, 1.2, 520, 960, 960, 400), { x: 1140, y: 520, i: 2.2 * Math.max(0, 1 - Math.abs(t - .25) * 7), r: 120 }]);
  layer(c => P.knife(c, 860, 560, 1.3, -.25 + t * .1)); } };
SH.S11d = { ev: [[0, 'grab']], f(t) { cam(960, 520, 1.5); lamps(row(2, 1.1, 420, 700, 1200, 480));
  layer(c => { P.oilLamp(c, 1010, 620 - eo(t / .4) * 120, 1.7, -.1); P.bigHand(c, 900, 520 - eo(t / .4) * 120, .8, .1, 'fist'); }); } };
SH.S11e = { ev: [[0, 'whoosh'], [.45, 'tile']], f(t, d, g) { cam(960, 520, .95); lamps(row(2, .7, 300, 500, 1500, 700));
  layer(c => { P.skyBand(c, -500, 2500, -200, 220, 9); P.moon(c, 400, 150, 50); P.house(c, 520, 1060, 640, 380, { seed: 11, windows: 1, door: false }); P.house(c, 1500, 1060, 600, 360, { seed: 12, windows: 1, door: false, dye: DYE.ochre }); });
  const x = lerp(700, 1300, t / d), y = 680 - sin(t / d * Math.PI) * 140; layer(c => figure(c, { x, y, s: .7, f: 1, pose: mix(run(2), POSE.crouch, .3), who: 'idris', t: g, rod: false })); } };
SH.S11f = { ev: [[0, 'door']], f(t) { cam(960 + sin(t * 90) * 8 * clamp(1 - t * 3), 540, 1.3); lamps(row(1, 1.2, 440, 960, 960, 600));
  layer(c => { piece(c, z => { z.beginPath(); z.rect(-200, -200, 2400, 1600); }, DYE.dark); cut(c, z => { P.arch(z, 960, 900, 360, 520); z.fill(); });
    const k = clamp(1 - t * 5); piece(c, z => poly(z, [[780, 900], [780 + 360 * (1 - k * .7), 900 + k * 30], [780 + 360 * (1 - k * .7), 360 - k * 40], [780, 380]]), DYE.verm); P.lattice(c, 800, 420, 300 * (1 - k * .7), 180, 18); }); } };
SH.S12 = { ev: [[0, 'cut'], [.6, 'beads'], [2.2, 'cloth'], [3.0, 'steps']], f(t, d, g) {
  cam(960, 560, lerp(1.0, 1.12, t / d)); lamps([{ x: 600, y: 360, i: .9, r: 600 }, { x: 1350, y: 360, i: .9, r: 600 }]);
  layer(c => { P.arcade(c, -200, 2200, GY - 340, 200, DYE.hide); P.ground(c, GY); });
  const off = Math.max(0, t - 2.4) * 140;
  layer(c => figure(c, { x: 560, y: GY, s: 1.05, f: 1, pose: mix(POSE.stand, POSE.reach, ss(seg(t, .2, 1))), who: 'amin', t: g,
    hold: z => P.beads(z, 18, 10, .35, { rot: 0 }) }));
  const tp = mix(POSE.stand, POSE.turnAway, ss(seg(t, 1.2, 2.2)));
  layer(c => figure(c, { x: 1320 + off, y: GY, s: 1.05, f: t > 2.2 ? 1 : -1, pose: t > 2.4 ? walk((t - 2.4) * 7) : tp, who: 'idris', t: g, seed: 2 }));
} };
// ================= THEFT =================
SH.S13 = { ev: [[0, 'cut'], [0, 'night'], [.4, 'stepsoft'], [3.6, 'creak']], f(t, d, g) {
  const x = lerp(400, 1500, t / d); cam(x + 150, 560, 1.15); lamps([{ x: x + 160, y: 500, i: .9, r: 360, seed: 3 }, { x: 1500, y: 240, i: .6, r: 900 }]);
  layer(c => { P.skyBand(c, -800, 3400, -200, 320, 6); P.moon(c, 1700, 140, 50); P.minaret(c, 2100, 980, 760); });
  layer(c => { for (let k = 0; k < 6; k++) P.house(c, -200 + k * 520, 1180, 500, 420, { seed: 20 + k, door: false, windows: 2, dye: k % 2 ? DYE.ochre : DYE.hide }); });
  layer(c => { figure(c, { x: x - 220, y: 760, s: .8, f: 1, pose: walk(t * 6, .3, .4), who: 'thug', t: g, seed: 5 });
    figure(c, { x, y: 760, s: .85, f: 1, pose: mix(walk(t * 6 + 1, .3, .35), POSE.carry, .4), who: 'idris', t: g, hold: z => P.oilLamp(z, 0, 30, .9) });
    figure(c, { x: x + 200, y: 760, s: .8, f: 1, pose: walk(t * 6 + 2, .3, .4), who: 'thug', t: g, seed: 8 }); });
} };
SH.S14 = { ev: [[0, 'smash'], [.1, 'creak'], [.5, 'crack']], f(t) { cam(960, 540, crash(t, 2.0, 1.5)); lamps(row(1, 1.3, 560, 960, 960, 520));
  layer(c => { piece(c, z => { z.beginPath(); z.rect(400, 200, 1100, 700); }, DYE.ochre); P.lattice(c, 440, 240, 1020, 620, 46); P.knife(c, 1500, 560 - t * 40, 1.1, Math.PI - .15 - t * .3); }); } };
SH.S15a = { ev: [[0, 'coins'], [.2, 'coins']], f(t) { cam(960, 600, 1.7); lamps(row(1, 1.3, 520, 960, 960, 480));
  layer(c => { const r = mulberry(4); for (let k = 0; k < 22; k++) P.coin(c, 760 + r() * 400, 520 + r() * 220 + t * 120 * r(), 26, r() * 6 + t * 5); }); } };
SH.S15b = { ev: [[0, 'silk']], f(t) { cam(960, 540, 1.4); lamps(row(2, 1.2, 420, 700, 1250, 500));
  layer(c => { const L = 300 + eo(t / .5) * 900; piece(c, z => blob(z, [[500, 480], [500 + L, 460 + sin(t * 9) * 20], [500 + L, 620], [500, 600]]), DYE.jade); P.lattice(c, 520, 480, L - 40, 120, 30); piece(c, z => { z.beginPath(); z.ellipse(500, 540, 40, 80, 0, 0, 6.283); }, DYE.jade); }); } };
SH.S15c = { ev: [[0, 'clunk']], f(t) { cam(960, 560, 1.9); lamps(row(1, 1.3, 460, 1000, 1000, 420));
  layer(c => { piece(c, z => { z.beginPath(); z.rect(700, 620, 560, 400); }, DYE.dark); P.lattice(c, 720, 660, 520, 340, 40); P.oilLamp(c, 1110, 610 - Math.max(0, .2 - t) * 200, 1.4); P.flameTongue(c, 1012, 570, 70, 30, Math.floor(t * 12)); }); } };
SH.S16 = { ev: [[0, 'smash'], [0, 'growl'], [.1, 'heavystep']], f(t, d, g) {
  cam(960, 540, 1); lamps(row(2, 1.0, 400, 600, 1300, 600));
  layer(c => { P.ground(c, GY); P.house(c, 960, GY, 900, 520, { seed: 33, windows: 3, door: false }); });
  const k = eo(clamp(t / .6)); layer(c => figure(c, { x: lerp(1500, 1150, k), y: GY + 400, s: 2.6, f: -1, pose: POSE.stand, who: 'guard', t: g, rod: false }), { blur: lerp(26, 6, k), alpha: .95 });
} };
SH.S17 = { ev: [[0, 'cut'], [.15, 'bump'], [.4, 'tipgong']], f(t, d, g) {
  const k = ss(seg(t, .3, 1.6)); cam(1060, 600, 2.1); lamps([{ x: 1030, y: 560, i: 1.3, r: 380 }]);
  layer(c => { piece(c, z => { z.beginPath(); z.rect(700, 640, 520, 400); }, DYE.dark); P.lattice(c, 720, 680, 480, 300, 40);
    c.save(); c.translate(1190, 640); c.rotate(k * 1.9); P.oilLamp(c, -60, -14 + k * 30, 1.3); c.restore();
    P.bigHand(c, 760 + eo(t / .3) * 140, 560, .7, .3, 'fist'); });
} };
SH.S18 = { ev: [[0, 'silence'], [.4, 'clatter'], [1.2, 'oil']], f(t, d, g) {
  cam(1000, 760, 1.6); lamps([{ x: 1000, y: 720, i: lerp(.9, .5, t / d), r: 380 }]);
  layer(c => { P.ground(c, 820, DYE.dark); P.oilLamp(c, 760, 800, 1.1, 2.6); const L = eo(t / d) * 600;
    piece(c, z => blob(z, [[740, 822], [740 + L * .5, 814], [740 + L, 820], [740 + L * .5, 832]]), '#3d200e');
    piece(c, z => blob(z, [[1240, 822], [1300, 700], [1420, 690], [1500, 822]]), DYE.jade); P.lattice(c, 1290, 720, 190, 90, 18);
    if (t > 2.4) P.flameTongue(c, 740 + L, 820, (t - 2.4) * 160, 40, Math.floor(t * 12)); });
} };
SH.S19 = { ev: [[0, 'smashfire'], [0, 'biggong'], [0, 'fireroar'], [1.2, 'crackle']], f(t, d, g) {
  cam(960, 560, crash(t, 1.7, 1.0, .5)); lamps(row(6, lerp(2.4, 1.3, eo(t / .6)), 380, 300, 1620, 560));
  layer(c => { P.ground(c, GY); P.house(c, 960, GY, 900, 520, { seed: 33, windows: 3, door: false }); P.fire(c, 960, GY, 1500, 640, g, 9, lerp(.4, 1, eo(t / .4))); });
  layer(c => P.fire(c, 960, 1100, 2200, 260, g, 12), { blur: 10 });
  FX.flash = Math.max(0, 1 - t * 4);
} };
SH.S20 = { ev: [[0, 'cut'], [0, 'stepsrun'], [.2, 'whoosh'], [1.5, 'tile']], f(t, d, g) {
  const x = lerp(1600, 300, t / d); cam(x - 100 + sin(t * 3) * 20, 560, 1.05); lamps([...row(4, 1.3, 380, x + 300, x + 1300, 560), { x: x - 300, y: 380, i: .4, r: 500 }]);
  layer(c => { for (let k = 0; k < 5; k++) P.house(c, -400 + k * 520, 1180, 500, 420, { seed: 40 + k, door: false, dye: k % 2 ? DYE.ochre : DYE.hide }); P.fire(c, x + 900, 760, 900, 420, g, 13); });
  layer(c => figure(c, { x, y: 760, s: .9, f: -1, pose: run(t * 13), who: 'idris', t: g, tremor: 2 }));
} };
// ================= FIRE =================
SH.S21 = { ev: [[0, 'cut'], [0, 'fireroar'], [.5, 'crackle'], [1.8, 'beam']], f(t, d, g) {
  cam(lerp(600, 1500, t / d), 520, .9); lamps(row(6, 1.4, 360, 200, 1900, 560));
  layer(c => { P.minaret(c, 2300, GY, 700); for (let k = 0; k < 5; k++) P.house(c, 100 + k * 480, GY, 420, 300 + (k % 2) * 60, { seed: 50 + k, dome: k === 2 });
    for (let k = 0; k < 5; k++) P.fire(c, 100 + k * 480, GY - 300 - (k % 2) * 60, 420, 220 + k * 30, g, 60 + k); P.ground(c, GY); });
  layer(c => P.smoke(c, 1000, 400, g, 7, 4, 1.4));
} };
SH.S22 = { ev: [[0, 'cut'], [.4, 'cloth'], [.9, 'gasp']], f(t, d, g) {
  cam(900, 700, 2.0); lamps([{ x: 1300, y: 600, i: 1.3 + sin(g * 9) * .3, r: 420 }, { x: 700, y: 500, i: .4, r: 400 }]);
  layer(c => { P.ground(c, GY, DYE.dark); P.rug(c, 900, GY, 420); });
  const k = ss(seg(t, .2, 1.0)); layer(c => figure(c, { x: 830, y: GY - 14, s: 1.05, f: 1, pose: { ...mix(POSE.sujood, POSE.kneel, k), hd: lerp(-.15, -.45, k) }, who: 'amin', t: g, headGround: k < .5 }));
} };
SH.S23 = { ev: [[0, 'cut'], [0, 'crackle'], [.3, 'cry']], f(t, d, g) {
  cam(960, 520, 1.5); lamps(row(3, 1.5, 420, 700, 1250, 400));
  layer(c => { piece(c, z => { z.beginPath(); z.rect(400, 100, 1100, 900); }, DYE.hide); cut(c, z => { P.arch(z, 960, 760, 380, 420); z.fill(); }); });
  layer(c => figure(c, { x: 920, y: 900, s: 1.1, f: 1, pose: mix(POSE.hunch, POSE.reach, .5 + sin(t * 6) * .2), who: 'oldwoman', t: g, tremor: 3, openHand: true }));
  layer(c => { P.fire(c, 960, 780, 700, 300, g, 70); P.fire(c, 960, 1100, 1200, 300, g, 71); });
} };
SH.S24 = { ev: [[0, 'cut'], [0, 'fireroar'], [.1, 'stepsrun'], [1.4, 'reed'], [2.6, 'whoosh']], f(t, d, g) {
  const px = lerp(400, 1220, eio(t / d)); cam(px + 160, 540, 1.1); lamps(row(5, 1.6, 380, 500, 1700, 600));
  layer(c => { P.house(c, 1300, GY, 520, 380, { dye: DYE.hide, dome: true, doorOpen: true, seed: 3 }); P.ground(c, GY); P.fire(c, 1300, GY - 380, 560, 300, g, 4); P.fire(c, 1560, GY, 220, 220, g, 8); });
  layer(c => figure(c, { x: px, y: GY, s: .95, f: 1, pose: run(t * 12), who: 'amin', t: g, tremor: 2 }));
} };
const quick = (fn, ev) => ({ ev, f: fn });
SH.S25a = quick((t, d, g) => { cam(960, 520, 2.2); lamps(row(2, 1.8, 420, 700, 1200, 500)); layer(c => P.fire(c, 960, 800, 900, 560, g, 81)); }, [[0, 'crackle'], [0, 'drumhit']]);
SH.S25b = quick((t, d, g) => { cam(960, 540, 1.3); lamps(row(3, 1.7, 360, 500, 1400, 500));
  layer(c => { P.fire(c, 960, 1000, 1600, 400, g, 82); c.save(); c.translate(400, 200 + ei(t / d) * 500); c.rotate(.35 + t * 1.2); piece(c, z => { z.beginPath(); z.rect(0, -30, 1100, 60); }, DYE.dark); P.lattice(c, 20, -24, 1000, 48, 24); c.restore(); }); }, [[0, 'beam'], [0, 'drumhit']]);
SH.S25c = quick((t, d, g) => { cam(960, 560, 1.2); lamps(row(4, 1.6, 380, 400, 1600, 520)); layer(c => { P.ground(c, GY); P.fire(c, 1500, GY, 700, 500, g, 83); });
  layer(c => figure(c, { x: lerp(500, 800, t / d), y: GY, s: 1, f: 1, pose: run(t * 14), who: 'idris', t: g, tremor: 3 })); }, [[0, 'stepsrun'], [0, 'drumhit']]);
SH.S25d = quick((t, d, g) => { cam(960, 520, 1.8); lamps(row(3, 1.7, 420, 600, 1300, 460));
  layer(c => { P.bigHand(c, 760, 460, 1, .2 + sin(t * 30) * .05, 'fist', DYE.soot); P.bigHand(c, 1260, 600, 1, Math.PI - .3, 'fist', DYE.soot); P.bigHand(c, 980, 560, .9, -.6 + t, 'open'); }); }, [[0, 'struggle'], [0, 'drumhit']]);
SH.S25e = quick((t, d, g) => { cam(960, 520, 2); lamps(row(2, 1.9, 420, 700, 1200, 500)); layer(c => P.beads(c, 960, 560, 1.7, { broken: .6 + t, rot: -.3 })); }, [[0, 'beads'], [0, 'drumhit']]);
SH.S25f = quick((t, d, g) => { cam(960, 520, 1); lamps(row(5, 2.0, 380, 300, 1600, 500));
  layer(c => { darkScreen(c); cut(c, z => { const r = mulberry(Math.floor(t * 24) + 5); for (let k = 0; k < 90; k++) { const x = r() * 1920, y = 1080 - ((r() * 1080 + t * 900) % 1100); z.beginPath(); z.ellipse(x, y, 3, 10, r(), 0, 6.283); z.fill(); } }); }); }, [[0, 'sparks'], [0, 'drumhit']]);
SH.S25g = quick((t, d, g) => { cam(960, 600, 1.5); lamps(row(3, 1.8, 420, 700, 1300, 460));
  layer(c => { piece(c, z => { z.beginPath(); z.rect(200, 0, 1500, 1200); }, DYE.hide); cut(c, z => { P.arch(z, 900, GY, 420, 520); z.fill(); }); P.ground(c, GY); P.fire(c, 700, 500, 800, 300, g, 85); });
  layer(c => { figure(c, { x: lerp(980, 1300, eo(t / d)), y: GY, s: 1.1, f: 1, pose: mix(POSE.hunch, run(1), .5), who: 'oldwoman', t: g });
    figure(c, { x: 820, y: GY, s: 1.1, f: 1, pose: POSE.reach, who: 'amin', t: g, openHand: true }); }); }, [[0, 'push'], [0, 'drumhit']]);
SH.S25h = quick((t, d, g) => { cam(960, 560, 1.4); lamps(row(4, 2.0, 380, 500, 1400, 500));
  layer(c => { P.fire(c, 960, GY, 1800, 700, g, 86); }); layer(c => figure(c, { x: 900, y: GY, s: 1.2, f: -1, pose: POSE.stand, who: 'amash', t: g })); layer(c => P.fire(c, 960, 1200, 2000, 420, g, 87), { blur: 6 }); }, [[0, 'drumhit'], [0, 'roll']]);
SH.S26 = { ev: [[0, 'collapse'], [0, 'biggong'], [0, 'cymbal']], f(t, d, g) {
  const k = ei(clamp(t / .5)); cam(960, 540 + sin(t * 70) * 14 * clamp(1 - t), crash(t, 1.6, 1.1, .4)); lamps(row(6, lerp(2.4, 1.3, t / d), 380, 300, 1620, 560));
  layer(c => { P.ground(c, GY); c.save(); c.translate(960, GY); c.rotate(k * .25); c.translate(0, k * 220); P.house(c, 0, 0, 640, 420, { dome: true, seed: 3, doorOpen: true }); c.restore(); P.fire(c, 960, GY, 1300, 520 + k * 200, g, 88); });
  layer(c => P.smoke(c, 960, 700, g, 9, 9, 2));
  FX.flash = Math.max(0, 1 - t * 3) * .9;
} };
SH.S27 = { ev: [[0, 'cut'], [0, 'embers'], [.6, 'snuff'], [1.4, 'snuff'], [2.1, 'snuff'], [2.7, 'snuff'], [3.2, 'snuff'], [3.7, 'snuff']], f(t, d, g) {
  cam(960, 540, lerp(1.05, .98, t / d)); const offs = [.6, 1.4, 2.1, 2.7, 3.2, 3.7];
  lamps(row(6, 1, 380, 300, 1620, 560).map((l, k) => ({ ...l, i: t < offs[k] ? 1.2 : Math.max(0, .6 - (t - offs[k]) * 3) * (1 + sin(t * 60) * .5) })).concat([{ x: 960, y: 760, i: .25, r: 500 }]));
  layer(c => { P.ground(c, GY); piece(c, z => blob(z, [[500, GY], [600, GY - 140], [760, GY - 90], [900, GY - 220], [1080, GY - 120], [1300, GY - 180], [1440, GY]]), DYE.soot); P.lattice(c, 860, GY - 180, 200, 120, 22); P.fire(c, 960, GY, 600, 90 * (1 - t / d), g, 90); });
  layer(c => P.smoke(c, 960, 700, g, 7, 21, 1.3));
  layer(c => figure(c, { x: 1500, y: GY + 10, s: .8, f: -1, pose: mix(POSE.stand, POSE.kneel, ss(seg(t, 1, 2.6))), who: 'idris', t: g, tremor: .6 }));
} };
// ================= ASH =================
SH.S28 = { ev: [[.3, 'breath']], f() { cam(960, 540, 1); lamps([]); layer(c => darkScreen(c)); } };
SH.S29 = { ev: [[0, 'room'], [.3, 'beadclick'], [3.5, 'beadclick']], f(t, d, g) {
  cam(1000, 540, lerp(1.3, 1.7, ss(t / d))); lamps([{ x: 1000, y: 470, i: lerp(0, .9, ss(t / 1.2)), r: 420 }]);
  layer(c => { P.bigHand(c, 640, 640, 1.8, -.15, 'cup'); P.beads(c, 880, 600, .8, { burnt: true, rot: .1, n: 33 }); });
} };
SH.S30 = { ev: [[0, 'wind'], [.4, 'sandsteps']], f(t, d, g) {
  cam(lerp(1200, 900, t / d), 540, .85); lamps([{ x: 600, y: 260, i: .55, r: 900 }]);
  layer(c => { P.skyBand(c, -900, 3200, -300, 330, 17); P.moon(c, 520, 160, 46); });
  layer(c => P.dunes(c, 900, -1000, 3200, 4));
  layer(c => figure(c, { x: lerp(1500, 1180, t / d), y: 850, s: .5, f: -1, pose: { ...walk(t * 4, .25), tl: .25, hd: .3 }, who: 'idris', t: g }));
} };
// ================= DAWN =================
SH.S31 = { ev: [[0, 'wind'], [.6, 'call']], f(t, d, g) {
  const k = ss(t / d); cam(1100, lerp(820, 300, k), lerp(1.4, .95, k)); lamps([{ x: 1300, y: lerp(900, 330, k), i: lerp(.3, 1.3, k), r: 700 }]);
  layer(c => { P.dunes(c, 1000, -600, 2600, 9); P.minaret(c, 1100, 1000, 900); P.house(c, 740, 1000, 420, 300, { dome: true, domeDye: DYE.jade, seed: 61 }); });
} };
SH.S32 = { ev: [[0, 'cut'], [.6, 'kneelash'], [1.8, 'cloth']], f(t, d, g) {
  cam(940, 640, lerp(1.0, 1.35, ss(t / d))); lamps([{ x: 1200, y: 380, i: 1.0, r: 640 }]);
  layer(c => { P.minaret(c, 1500, GY, 700); P.house(c, 1150, GY, 380, 260, { dome: true, seed: 62 }); P.ground(c, GY, DYE.ash); });
  layer(c => figure(c, { x: 830, y: GY - 6, s: 1.05, f: 1, pose: mix(POSE.hunch, POSE.kneel, ss(seg(t, .2, 1.4))), who: 'idris', t: g, hold: z => P.beads(z, 10, 10, .3, { burnt: true }) }));
} };
SH.S33 = { ev: [[0, 'cut'], [.9, 'touch'], [.9, 'gongsoft']], f(t, d, g) {
  cam(1090, 818, 3.2); lamps([{ x: 1250, y: 650, i: 1.1, r: 300 }]);
  layer(c => { P.ground(c, GY, DYE.ash); });
  const k = lerp(.6, 1, eo(clamp(t / .9))); layer(c => figure(c, { x: 830, y: GY - 6, s: 1.05, f: 1, pose: mix(POSE.kneel, POSE.sujood, k), who: 'idris', t: g, headGround: true, rod: false }));
  FX.flash = t > .9 ? Math.max(0, .5 - (t - .9) * 1.5) : 0;
} };
SH.S34 = { ev: [[0, 'cut'], [.5, 'lampon'], [1.2, 'lampon'], [1.8, 'lampon'], [2.3, 'lampon'], [2.8, 'lampon'], [3.2, 'lampon'], [3.6, 'lampon'], [4.0, 'lampon']], f(t, d, g) {
  cam(960, 560, lerp(1.4, 1.0, ss(t / d))); const on = [.5, 1.2, 1.8, 2.3, 2.8, 3.2, 3.6, 4.0];
  lamps(on.map((s, k) => ({ x: 960 + (k % 2 ? 1 : -1) * (100 + Math.floor(k / 2) * 230), y: 300 + (k % 3) * 70, r: 560, seed: k, i: t < s ? 0 : back(clamp((t - s) / .35), 2.2) * 1.0 })).concat([{ x: 960, y: 500, i: .35, r: 600 }]));
  layer(c => { P.minaret(c, 1500, GY, 700); P.minaret(c, 420, GY, 600); P.house(c, 960, GY, 560, 300, { dome: true, domeDye: DYE.jade, seed: 64, door: false }); P.ground(c, GY, DYE.ash); });
  layer(c => figure(c, { x: 830, y: GY - 6, s: 1.05, f: 1, pose: POSE.sujood, who: 'idrisOpen', t: g, headGround: true }));
} };
// ================= CODA =================
SH.S35 = { ev: [[0, 'cut'], [0, 'room'], [.6, 'steps'], [1.3, 'lampon'], [3.3, 'lampon'], [5.2, 'lampon']], f(t, d, g) {
  const x = lerp(500, 1500, t / d); cam(lerp(700, 1300, t / d), 560, 1.05); const hl = [700, 1100, 1500, 1900];
  lamps([{ x: 300, y: 380, i: 1, r: 500 }, ...hl.map((hx, k) => ({ x: hx, y: 380, r: 420, seed: k, i: t > 1.3 + k * 2 ? back(clamp((t - 1.3 - k * 2) / .3), 2) : 0 }))]);
  layer(c => { P.arcade(c, -400, 2600, GY, 640, DYE.hide); P.ground(c, GY); P.hangingLamp(c, 300, 380, 1, sin(g) * .02); hl.forEach((hx, k) => P.hangingLamp(c, hx, 380, 1, sin(g + k) * .02)); });
  layer(c => figure(c, { x, y: GY, s: 1.05, f: 1, pose: mix(walk(t * 5, .3), POSE.reach, .55), who: 'idrisOpen', t: g, hold: z => { z.strokeStyle = INK; z.lineWidth = 6; z.beginPath(); z.moveTo(0, 0); z.lineTo(110, -170); z.stroke(); P.flameTongue(z, 112, -170, 34, 16, Math.floor(g * 12)); } }));
} };
SH.S36 = { ev: [[0, 'cut'], [.4, 'beadclick'], [1.8, 'chain']], f(t, d, g) {
  cam(960, 560, lerp(1.7, 2.0, t / d)); lamps([{ x: 960, y: 520, i: 1.4, r: 360 }]);
  layer(c => { P.hangingLamp(c, 960, 420, 1.5, sin(t * 1.8) * .04); c.save(); c.translate(960, 420); c.rotate(sin(t * 1.8 - .6) * .09); P.beads(c, 0, 290, .7, { burnt: true }); c.restore(); });
} };
SH.S37 = { ev: [[0, 'cut'], [.3, 'steps'], [3.8, 'gongsoft'], [8.6, 'tap']], f(t, d, g) {
  const k = ss(seg(t, 0, 7)); cam(lerp(960, 820, k), 560, lerp(1, .9, k));
  const lx = lerp(1300, -400, ss(seg(t, .5, 7.5)));
  lamps([{ x: lx, y: 520, i: 1.1 * (1 - seg(t, 7.8, 8.9)), r: 600 }, { x: 960, y: 260, i: .5 * (1 - seg(t, 6.5, 8.6)), r: 500 }]);
  layer(c => { P.arcade(c, -1200, 2600, GY, 640, DYE.hide); P.ground(c, GY); });
  layer(c => figure(c, { x: lx - 20, y: GY, s: 1.05, f: -1, pose: mix(walk(t * 4, .28), POSE.carry, .5), who: 'idrisOpen', t: g, hold: z => P.hangingLamp(z, 0, 70, .8, 0) }));
  const p = clamp((t - 3.8) / .5); FX.fade = 1 - ss(seg(t, 7.4, 8.9)); if (t > 3.8) layer(c => P.plaque(c, 960, 300, 760, 180, 'THE LAMP KEEPER', 72), { sc: lerp(1.3, 1, eo(p)), blur: (1 - p) * 12 });
} };
