// FIVE · a neon-tube film, about 94 s. render(t) depends on t only (any frame, any order, any worker).
// A young man lets five neon doors close on him all day with one word, "later"; racing the last one through the rain,
// he stops, washes in the rain, and prays on the wet street while the city of LATER goes dark.
// Canvas 2D draws every tube's cross-section profile, gas colour and emission plus the painted / built surfaces;
// gl.js shades the tubes as glass, lights the walls with the blurred emission and adds the wet street, puddles and rain.
// The young man moves like an animated neon sign: one bent tube per pose, switched on the beat grid, never tweened.
//
// Per-shot / per-scene rendering: index.html?shot=2.07 or ?scene=3 (or ?from=a&to=b) renders only that span.
import { clamp, lerp, seg, ss, eio, eo, hsh, track, at, sub, cumlen, tubeFromStrokes } from './lib.js';
import { buildStreet, BUILDINGS, FRONTS, UPPER, AC, PIPES, GAS, CLEAR, POS, GROUND_S } from './world.js';
import { word, wordWidth } from './glyphs.js';
import { makeGL } from './gl.js';
import { b, BEAT, BAR, DUR as FILM_DUR, SHOTS, SCENES, K } from './timeline.js';

const W = innerWidth, H = innerHeight, S = W / 1920;
const F = 1.3 * W;                                       // focal length, px
const ART = (await (await fetch('src/art.json')).json()).hero;
const ST = buildStreet(ART);
const SG = ST.byId;
const E8 = BEAT / 2, E16 = BEAT / 4;

// ================================================================== the span this page renders
const Q = new URLSearchParams(location.search);
let RANGE = [0, FILM_DUR];
if (Q.get('shot')) { const s = SHOTS.find(x => x.id === Q.get('shot')); if (!s) throw new Error('no shot ' + Q.get('shot')); RANGE = [s.t0, s.t1]; }
else if (Q.get('scene')) { const sc = SCENES.find(x => x.id === +Q.get('scene')); if (!sc) throw new Error('no scene ' + Q.get('scene')); RANGE = [sc.t0, sc.t1]; }
else if (Q.get('from')) RANGE = [+Q.get('from'), +(Q.get('to') ?? FILM_DUR)];
window.DUR = +(RANGE[1] - RANGE[0]).toFixed(4);
window.RANGE = RANGE;

// ================================================================== power: strike, off, mains shimmer, failing flicker
function strike(t, t0, sd = 0) {
  const d = t - t0; if (d < 0) return 0;
  const j = hsh(sd) * 0.03;
  if (d < 0.05 + j) return 1.0; if (d < 0.12 + j) return 0.0; if (d < 0.17 + j) return 0.7; if (d < 0.23 + j) return 0.08;
  return Math.min(1, 0.6 + (d - 0.23 - j) * 5);
}
function offAt(t, t1) { if (t1 == null) return 1; const d = t - t1; return d < 0 ? 1 : d < 0.04 ? 0.25 : d < 0.07 ? 0.7 : 0; }
const hum = (t, sd) => 1 - 0.03 * hsh(Math.floor(t * 30) * 1.7 + sd);
const fl = (t, sd, a = 0.28, rate = 24) => hsh(Math.floor(t * rate) * 3.7 + sd) > a ? 1 : 0.12;
const mixc = (a, b, w) => [lerp(a[0], b[0], w), lerp(a[1], b[1], w), lerp(a[2], b[2], w)];
const VIOLET0 = [0.55, 0.3, 0.85];
const inAny = (t, iv) => iv.some(([a, z]) => t >= a && t < z);
function onOff(t, on, off, sd, argon) {
  if (t < on) return { p: 0 };
  let p = strike(t, on, sd), col = null;
  if (argon) { const w = seg(t, on, on + 1.1); p *= 0.35 + 0.65 * w; col = mixc(VIOLET0, GAS.argon, w); }
  return { p: p * offAt(t, off), col };
}
const NIGHT_END = K.dawn;            // scene 6 is a new morning: night signs are simply off

// ================================================================== the clock
function clockStr(t) {
  if (t < K.minute) return '04:59'; if (t < K.dayIn) return '05:00';
  if (t < b(7)) return '12:31'; if (t < b(10)) return '15:47'; if (t < K.clock2341) return '18:52';
  if (t < K.dawn) {
    if (t < b(16, 1.5)) return '23:41'; if (t < b(19)) return '23:42'; if (t < b(19, 2)) return '23:54'; if (t < b(20)) return '23:55';
    if (t < b(21)) return '23:57'; if (t < b(23)) return '23:58'; return '23:59';
  }
  return t < K.minute2 ? '04:59' : '05:00';
}
const CLOCK_STRIKES = [K.reflStrike, K.dayIn, b(7), b(10), K.clock2341, K.dawnRefl];
function clockPower(t) {
  if (t < K.reflStrike) return 0;
  let last = 0; for (const s of CLOCK_STRIKES) if (t >= s) last = s;
  let p = strike(t, last, last * 3.1);
  if (t >= K.cityOff[2] && t < K.dawn) p *= offAt(t, K.cityOff[2]);
  if (t >= K.dawn && t < K.dawnRefl) p = 0;
  if (t >= K.dawn) p *= offAt(t, K.wide);
  return p;
}
const clockCache = new Map();
function clockTubes(str) {
  if (clockCache.has(str)) return clockCache.get(str);
  const h = 0.55, w = wordWidth(str, h), C = POS.clock, cx = (C.x0 + C.x1) / 2;
  const n = word(str, cx - w / 2, 3.83, h, { D: 0.016, col: GAS.neon, coat: false, circ: 'clock', gas: 'neon', z: 0.05 });
  const r = { tubes: n.tubes, glyphs: n.glyphs, bb: n.bb };
  clockCache.set(str, r); return r;
}
const SEC = []; for (let k = 0; k < 12; k++) { const x = 16.62 + k * 0.165; SEC.push(tubeFromStrokes([[[x, 3.2], [x + 0.11, 3.2]]], { D: 0.01, col: GAS.neon, coat: false, circ: 'clock.sec', ties: false, z: 0.05 })); }

// ================================================================== circuits
function circuit(name, t, tb) {
  const [grp, part] = name.split('.');
  switch (grp) {
    case 'fajr': {
      if (part === 'mat') return onOff(t, K.mat, null, 7);
      if (t >= K.dawn) { const r = onOff(t, K.fajrStay + (part === 'inner' ? 0.06 : part === 'name' ? 0.12 : 0), null, 3, true); return r; }
      const r = onOff(t, K.fajrOn + (part === 'inner' ? 0.06 : part === 'name' ? 0.14 : 0), part === 'name' ? K.fajrClose1 + 0.05 : null, 3, true);
      if (part !== 'name' && t >= K.fajrClose0) { const f = 1 - Math.floor(seg(t, K.fajrClose0, K.fajrClose1 - (part === 'inner' ? 0.2 : 0)) * 9) / 9; r.fill = f; if (f <= 0) r.p = 0; }
      if (part === 'name' && t > K.fajrClose1 - 0.25) r.p *= fl(t, 11, 0.45);
      return r;
    }
    case 'dhuhr': {
      const r = onOff(t, K.dhuhrOn + (part === 'inner' ? 0.06 : part === 'name' ? 0.03 : 0), part === 'name' ? K.dhuhrClose1 : null, 5);
      if (part !== 'name' && t >= K.dhuhrClose0) { const f = 1 - Math.floor(seg(t, K.dhuhrClose0, K.dhuhrClose1 - (part === 'inner' ? 0.15 : 0)) * 8) / 8; r.fill = f; if (f <= 0) r.p = 0; }
      if (part === 'name' && t > K.dhuhrClose1 - 0.45) r.p *= fl(t, 13, 0.4);
      return r;
    }
    case 'asr': {
      const off = part === 'outer' ? K.crack + 0.53 : part === 'inner' ? K.crack + 1.07 : K.crack + 1.33;
      const r = onOff(t, K.asrOn + (part === 'inner' ? 0.06 : part === 'name' ? 0.03 : 0), off, 9);
      if (t >= K.crack) { r.col = mixc(GAS.gold, GAS.leak, seg(t, K.crack + 0.05, K.crack + 0.4)); r.p *= fl(t, part.length * 3, 0.3); }
      return r;
    }
    case 'maghrib': {
      const off = part === 'outer' ? b(11, 2) : part === 'name' ? b(11, 3) : b(12, 0.78);
      const r = onOff(t, K.maghribOn + (part === 'inner' ? 0.06 : part === 'name' ? 0.03 : 0), off, 12);
      if (t > off - 0.3) r.p *= fl(t, 17 + part.length, 0.4);
      return r;
    }
    case 'sun': {
      if (part === 'hz') return onOff(t, b(10), K.laterOn, 21);
      const k = +part.slice(1), n = 5;
      return onOff(t, b(10) + 0.04 * k, K.sunSink0 + (n - 1 - k) * (K.sunSink1 - K.sunSink0) / n, 22 + k);
    }
    case 'isha': {
      if (t >= NIGHT_END) return { p: 0 };
      if (part === 'moon') return onOff(t, K.ishaOn + 0.08, null, 31);
      const on = K.ishaOn + (part === 'inner' ? 0.05 : part === 'name' ? 0.12 : 0);
      if (t >= K.takbir) return onOff(t, K.takbir + (part === 'inner' ? 0.03 : part === 'name' ? 0.06 : 0), null, 33);
      const r = onOff(t, on, null, 32);
      if (t >= K.flick0) {
        const f = seg(t, K.flick0, b(22, 3));
        r.p *= fl(t, part.length * 5, 0.08 + 0.5 * f, 18 + 12 * f) * (1 - 0.45 * seg(t, b(22, 3), K.stop));
        r.col = mixc(GAS.violet, GAS.leak, seg(t, b(21), b(22, 3)));
      }
      if (t >= K.hush) r.p = 0;                       // the breath before the strike: cold glass
      return r;
    }
    case 'later': {
      const r = onOff(t, K.laterOn, K.laterOff, 41);
      if (inAny(t, [[b(17, 2.5), b(17, 3)], [b(21, 2), b(21, 2.5)], [b(22), b(23)]])) r.p *= fl(t, 41, 0.35, 30);
      return r;
    }
    case 'open24': return onOff(t, K.city[0], K.openOff, 42);
    case 'onemore': return onOff(t, K.city[1], K.cityOff[1], 43);
    case 'next': {
      const r = onOff(t, K.city[2] + (part ? 0.06 : 0), K.cityOff[0], 44);
      if (part && part.startsWith('ar') && t > K.city[2] + 0.25) { const k = +part.slice(2), ph = Math.floor((t - K.city[2]) / E16) % 6; r.p *= ph === 5 ? 0 : (k <= ph ? 1 : 0); }
      if (part === 'head' && t > K.city[2] + 0.25) { const ph = Math.floor((t - K.city[2]) / E16) % 6; r.p *= ph >= 4 ? 1 : 0.1; }
      return r;
    }
    case 'clock': {
      if (part === 'sec') { const p = clockPower(t), k = +tb.k, n = Math.floor(t / E16) % 13; return { p: p * (k < n ? 1 : 0) }; }
      return { p: clockPower(t) };
    }
    case 'phone': {
      let p = 0;
      if (inAny(t, [[K.alarm0, K.slam], [K.dayIn, K.phoneOff], [K.minute2, K.off2]])) p = t < K.dayIn ? strike(t, K.alarm0, 51) : t < K.dawn ? strike(t, K.dayIn, 52) : strike(t, K.minute2, 53);
      if (t >= K.phoneOff && t < K.phoneOff + 0.07) p = offAt(t, K.phoneOff);
      if (t >= K.off2 && t < K.off2 + 0.07) p = offAt(t, K.off2);
      if (!part) return { p };
      if (part === 'bub') return { p: inAny(t, [[b(5, 3.5), b(6)]]) ? strike(t, b(5, 3.5), 54) : 0 };
      const A = part === 'arcA';
      if (inAny(t, [[K.alarm0, K.slam], [K.minute2, K.off2], [b(20, 2), b(20, 3)]])) return { p: p * ((Math.floor(t / E16) % 2 === 0) === A ? 1 : 0) };
      if (inAny(t, [[K.ring0, b(9, 1)]])) return { p: p * ((Math.floor(t / E8) % 2 === 0) === A ? 1 : 0) };
      return { p: 0 };
    }
    case 'bed': return { p: inAny(t, [[K.alarm0, K.dayIn], [K.dawn, K.mat]]) ? (t >= K.dawn ? strike(t, K.dawn, 61) : strike(t, K.alarm0, 60)) : (t >= K.mat && t < K.mat + 0.07 ? offAt(t, K.mat) : 0) };
    case 'work': {
      const live = inAny(t, [[K.dayIn, b(7)]]);
      if (!live) return { p: 0 };
      let p = strike(t, K.dayIn + 0.1, 62);
      if (part.startsWith('key')) { const k = +part.slice(3); p *= inAny(t, [[b(5, 1), b(6)]]) ? (Math.floor((t - b(5, 1)) / E16) % 6 === k ? 1 : 0.15) : 0.15; }
      if (part.startsWith('steam')) { const k = +part.slice(5); p *= (Math.floor(t / E8) % 2) === k ? 1 : 0; }
      return { p };
    }
    case 'couch': {
      if (!inAny(t, [[b(7), b(10)]])) return { p: 0 };
      let p = strike(t, b(7) + 0.1, 63);
      if (part.startsWith('px')) { const k = +part.slice(2); p *= Math.floor(t / E8) % 4 === k ? 1 : (b(8, 3) <= t && t < b(9) ? 0.6 : 0.12); }
      return { p };
    }
    case 'title': { const i = +part; return onOff(t, K.titleOn + i * BEAT, null, 70 + i); }
    case 'prop': {
      if (part === 'phone') return { p: inAny(t, [[K.dayIn, K.phoneOff]]) ? 1 : 0 };
      if (part === 'pad') { let p = inAny(t, [[b(7), b(10)]]) ? 1 : 0; return { p }; }
      return { p: 0 };
    }
  }
  return { p: 0 };
}
SEC.forEach((s, k) => { s.k = k; });

// ================================================================== the young man: one tube per pose, switched on the grid
const HK = [];
const hk = (t, pose, x, y, s, face, o = {}) => HK.push({ t, pose, x, y, s, face, ...o });
const [SLX, SLY, SLS] = POS.sleeper, [DX, DY, DS] = POS.desker, [GX, GY, GS] = POS.gamer;
const FJ = POS.fajr;
// run path along the base of the wall, right to left (toward the mosque)
const RUNX = track([[K.run0, 23.6], [b(16, 2), 22.4], [b(17, 2), 17.9], [b(17, 3), 16.6], [b(18, 3), 11.6], [b(21), 7.0], [b(22), 5.2], [K.stop, 3.0]]);
{
  hk(0, 'sleep', SLX, SLY, SLS, 1); hk(K.slam, 'sleep_slam', SLX, SLY, SLS, 1, { mv: 1 }); hk(K.slam + BEAT, 'sleep', SLX, SLY, SLS, 1, { mv: 1 });
  hk(K.dayIn, 'type_a', DX, DY, DS, 1);
  for (let t = b(5, 1), i = 0; t < b(6, 1) - 1e-6; t += E8, i++) hk(t, i % 2 ? 'type_b' : 'type_a', DX, DY, DS, 1, { mv: 1 });
  hk(b(6, 1), 'type_a', DX, DY, DS, 1);
  hk(b(7), 'game_a', GX, GY, GS, 1);
  for (let t = b(8, 1), i = 0; t < b(9) - 1e-6; t += E8, i++) hk(t, i % 2 ? 'game_b' : 'game_a', GX, GY, GS, 1, { mv: 1 });
  hk(b(9), 'phone_ear', GX + 0.45, GY, GS, 1, { mv: 1 });
  // sunset: he walks away (screen right), head down to the phone, one step per 8th
  for (let i = 0; b(10) + i * E8 < b(14) - 1e-6; i++) hk(b(10) + i * E8, i % 2 ? 'walk_b' : 'walk_a', 34.4 + i * 0.27, 0.02, GROUND_S, 1, { mv: 1, step: 1 });
  // night: walking back slowly, head down; looks up; the crouch; the run on 16ths
  for (let i = 0; b(14) + i * E8 < K.lookUp - 1e-6; i++) hk(b(14) + i * E8, i % 2 ? 'walk_b' : 'walk_a', 25.6 - i * 0.12, 0.02, GROUND_S, -1, { mv: 1, step: 1 });
  hk(K.lookUp, 'look_up', 23.95, 0.02, GROUND_S, -1, { mv: 1 }); hk(K.crouch, 'crouch', 23.85, 0.02, GROUND_S, -1, { mv: 1 });
  for (let i = 0; K.run0 + i * E16 < K.stop - 1e-6; i++) { const t = K.run0 + i * E16; hk(t, 'run_' + (1 + i % 4), RUNX(t)[0], 0.02, GROUND_S, -1, { mv: 1, run: 1, foot: i % 2 === 1 }); }
  // the stop, the river, the prayer: all at the mosque door, facing screen-left
  const X = POS.isha.cx;
  hk(K.stop, 'stop_a', X, 0.02, GROUND_S, -1, { mv: 1, land: 1 }); hk(b(23, 2), 'stop_b', X, 0.02, GROUND_S, -1, { mv: 1 });
  hk(K.look, 'look_down', X, 0.02, GROUND_S, -1, { mv: 1 });
  hk(K.wudu, 'wudu_up', X, 0.02, GROUND_S, -1, { mv: 1 }); hk(b(25, 3), 'wudu_face', X, 0.02, GROUND_S, -1, { mv: 1 });
  hk(b(26, 0), 'wudu_arm', X, 0.02, GROUND_S, -1, { mv: 1 }); hk(b(26, 1), 'wudu_head', X, 0.02, GROUND_S, -1, { mv: 1 });
  hk(K.refill, 'stand', X, 0.02, GROUND_S, -1, { mv: 1 });
  hk(K.takbir, 'takbir', X, 0.02, GROUND_S, -1, { mv: 1, big: 1 }); hk(K.qiyam, 'qiyam', X, 0.02, GROUND_S, -1, { mv: 1 });
  hk(K.ruku, 'ruku', X, 0.02, GROUND_S, -1, { mv: 1 }); hk(K.itidal, 'itidal', X, 0.02, GROUND_S, -1, { mv: 1 });
  hk(K.sujud, 'sujud', X, 0.02, GROUND_S, -1, { mv: 1, land: 1 }); hk(K.sit, 'sit', X, 0.02, GROUND_S, -1, { mv: 1 });
  hk(K.salamR, 'salam_r', X, 0.02, GROUND_S, -1, { mv: 1 }); hk(K.salamL, 'salam_l', X, 0.02, GROUND_S, -1, { mv: 1 });
  // dawn: awake before the alarm; switches it off; stands on the mat in the FAJR door
  hk(K.dawn, 'sleep_open', SLX, SLY, SLS, 1); hk(K.off2 - E8, 'sleep_wake', SLX, SLY, SLS, 1, { mv: 1 });
  hk(K.mat, 'stand', FJ.cx, FJ.y0 + 0.1, 0.74, -1, { mv: 1 }); hk(K.fajrStay, 'takbir', FJ.cx, FJ.y0 + 0.1, 0.74, -1, { mv: 1, big: 1 });
  hk(K.wide, 'qiyam', FJ.cx, FJ.y0 + 0.1, 0.74, -1, { mv: 1 });
}
HK.sort((a, b2) => a.t - b2.t);
const hkAt = t => { let i = 0; while (i + 1 < HK.length && HK[i + 1].t <= t + 1e-9) i++; return i; };
const heroCache = new Map();
const HERO_D = s => s >= 1.5 ? 0.017 : s >= 1.1 ? 0.02 : s >= 0.9 ? 0.016 : 0.014;
function place(P, k) { return P.map(([x, y]) => [k.x + x * k.s * k.face, k.y + y * k.s]); }
function heroTubes(i) {
  if (heroCache.has(i)) return heroCache.get(i);
  const k = HK[i], A = ART[k.pose], D = HERO_D(k.s);
  const mk = (P, circ, d, o = {}) => tubeFromStrokes([place(P, k)], { col: GAS.hero, coat: true, circ, gas: 'hero', D: d, fil: 0.004, z: 0.05, ...o });
  const r = { body: mk(A.body.p, 'hero', D), arm: A.arm ? mk(A.arm.p, 'hero', D * 0.92) : null,
    eyes: A.eye.map(e => mk(e.p, 'hero.eye', D * 0.62, { ties: false })), props: [] };
  const P1 = ([x, y]) => [k.x + x * k.s * k.face, k.y + y * k.s];
  r.head = P1(A.head); r.hand = P1(A.hand); r.hand2 = P1(A.hand2); r.feet = A.feet.map(P1);
  r.bb = [Math.min(P1([A.bb[0], 0])[0], P1([A.bb[2], 0])[0]), k.y + A.bb[1] * k.s, Math.max(P1([A.bb[0], 0])[0], P1([A.bb[2], 0])[0]), k.y + A.bb[3] * k.s];
  if (A.prop?.phone) {
    const [hx, hy] = r.hand, w = 0.055 * k.s / 0.95, h = 0.1 * k.s / 0.95;
    r.props.push(tubeFromStrokes([[[hx - w / 2 + 0.01, hy - h / 2], [hx + w / 2, hy - h / 2], [hx + w / 2, hy + h / 2], [hx - w / 2, hy + h / 2], [hx - w / 2, hy - h / 2 + 0.01]]], { col: GAS.pink, coat: true, circ: 'prop.phone', gas: 'pink', D: 0.009, fil: 0.008, ties: false, z: 0.05 }));
  }
  if (A.prop?.pad) {
    const [hx, hy] = r.hand, w = 0.14 * k.s, h = 0.05 * k.s;
    r.props.push(tubeFromStrokes([[[hx - w / 2, hy - h / 2 + 0.01], [hx - w / 2, hy + h / 2], [hx + w / 2, hy + h / 2], [hx + w / 2, hy - h / 2], [hx - w / 2 + 0.01, hy - h / 2]]], { col: GAS.pink, coat: true, circ: 'prop.pad', gas: 'pink', D: 0.009, fil: 0.012, ties: false, z: 0.05 }));
  }
  heroCache.set(i, r); return r;
}
function heroKey(t) { return HK[hkAt(t)]; }
function heroPos(t) { const i = hkAt(t); return heroTubes(i); }

// brightness: every missed prayer dims him a step toward grey; at night he flickers like a failing tube
const DIMS = [[K.fajrClose1, 0.9], [b(7), 0.8], [K.crack + 1.33, 0.68], [b(12, 0.5), 0.56], [K.night, 0.46]];
function heroLight(t) {
  let p = 1; for (const [tt, v] of DIMS) if (t >= tt) p = v;
  if (t >= K.dawn) p = 1.12;
  const r = { p, col: mixc(GAS.hero, GAS.heroGrey, clamp((1 - p) * 0.85)), fill: 1, extra: [] };
  if (t >= K.night && t < K.refill) {
    const f = seg(t, b(19), b(23));
    r.p *= fl(t, 5.5, 0.05 + 0.18 * f, 20);
    r.col = mixc(r.col, GAS.leak, 0.22 * f);
  }
  if (t >= K.refill && t < K.takbir) {                    // the refill: emerald climbs back from the electrode, a section at a time
    const k = Math.floor(seg(t, K.refill, K.alive) * 9) / 9;
    r.base = { p: 0.42, col: mixc(GAS.hero, GAS.heroGrey, 0.8) };
    r.p = 0.85; r.col = GAS.hero; r.fill = k;
    if (t >= K.alive) {                                   // light runs the whole outline, electrode to electrode
      const u = seg(t, K.alive, K.hush - 0.05);
      r.run = u;
    }
  }
  if (t >= K.takbir && t < K.dawn) {
    const d = t - K.takbir, s = strike(t, K.takbir, 99);
    r.p = (0.85 + 0.4 * Math.exp(-d * 2.2)) * (d < 0.25 ? s : 1); r.white = Math.exp(-d * 3.0);
    r.col = mixc(GAS.hero, [0.8, 1.0, 0.92], 0.7 * r.white);
  }
  if (t >= K.mat && t < K.mat + 0.3) r.p *= strike(t, K.mat, 77);
  return r;
}

// ================================================================== cameras
// a camera: wall point (lx, ly) at the frame centre, K px per metre on the wall, eye height E (lens shifted: verticals stay vertical)
const cw = (lx, ly, h, E) => ({ lx, ly, K: H / h, E: E ?? ly });
function keys(list) {             // [[dt, x, y, h, E], ...] relative seconds -> f(dt)
  const f = track(list.map(([d, x, y, h, E]) => [d, x, y, Math.log(h), E ?? y]));
  return dt => { const [x, y, lh, E] = f(dt); return cw(x, y, Math.exp(lh), E); };
}
const fixed = (x, y, h, E) => () => cw(x, y, h, E);
const SHOT = Object.fromEntries(SHOTS.map(s => [s.id, s]));
const dur = id => SHOT[id].t1 - SHOT[id].t0;
const HX = t => heroPos(t).head[0], HY = t => heroPos(t).head[1];
const eyeOf = t => { const k = heroKey(t), i = hkAt(t), A = ART[k.pose]; const e = A.eye[0]?.p; if (!e) return heroPos(t).head; const m = e[Math.floor(e.length / 2)]; return [k.x + m[0] * k.s * k.face, k.y + m[1] * k.s]; };
const PH = [POS.phone[0], POS.phone[1] + 0.17];
// a smooth x for following him while he runs (the figure itself still switches; the camera mustn't jump with it)
const RX = t => (t >= K.run0 && t < K.stop) ? RUNX(t)[0] - 0.04 : heroKey(t).x;
const stepped = c => ({ ...c, step: true });
const CLK = [(POS.clock.x0 + POS.clock.x1) / 2, 3.52];
// match cut: the sleeper's head and blanket dome land where the sujud's head and hips are
const MATCH = (() => {
  const sj = ART.sujud, X = POS.isha.cx, s = GROUND_S;
  const camS = cw(X - 0.05, 0.36, 1.5, 0.3);
  const hS = [X - sj.head[0] * s, sj.head[1] * s], dS = [X + 0.1 * s, 0.33 * s + 0.08];
  const sl = ART.sleep, hL = [SLX + sl.head[0] * SLS, SLY + sl.head[1] * SLS], dL = [SLX + 0.53 * SLS, SLY + (0.12 + 0.1) * SLS];
  const sc = Math.abs(dS[0] - hS[0]) / Math.abs(dL[0] - hL[0]);          // wall metres of sujud per metre of sleeper
  const Kl = camS.K * sc;
  const pxH = [(hS[0] - camS.lx) * camS.K, (hS[1] - camS.ly) * camS.K];
  const ly = hL[1] - pxH[1] / Kl - 110 / Kl;                              // split the difference in height between the two domes
  return { sujud: camS, sleep: { lx: hL[0] - pxH[0] / Kl, ly, K: Kl, E: ly } };
})();
// montage fragments: [length in 16ths, camera(t), options]
const FR = {
  clock: t => cw(CLK[0] + 0.25, CLK[1] + 0.02, 0.9),
  clockSec: t => cw(17.5, 3.32, 0.55),
  run: t => cw(RX(t) - 0.15, 0.62, 1.75, 0.62),
  runLow: t => cw(RX(t) - 0.35, 0.15, 2.3, 0.22),
  splash: t => { const k = heroPos(t); return stepped(cw(Math.min(...k.feet.map(f => f[0])) + 0.05, 0.12, 0.42, 0.14)); },
  eye: t => { const e = eyeOf(t); return stepped(cw(e[0] - 0.02, e[1], 0.24)); },
  door: t => cw(POS.isha.cx, 1.75, 3.7, 1.75),
  phone: t => cw(PH[0], PH[1], 0.75),
  later: t => cw(13.3, 5.12, 1.35),
  glass: t => cw(12.55, 5.05, 0.3),
  xf: t => cw(POS.moon[0] + 0.02, POS.moon[1], 0.85),
  electrode: t => cw(POS.isha.cx - POS.isha.w / 2 + 0.05, 2.05, 0.42),
  puddle: t => cw(RX(t) - 0.2, -0.55, 2.4, 0.12),
};
const CAMS = {
  '1.01': () => keys([[0, CLK[0] - 0.2, -3.5, 3.1, 0.1], [dur('1.01'), CLK[0] - 0.2, -3.38, 2.9, 0.11]]),
  '1.02': () => keys([[0, CLK[0], CLK[1], 1.35], [dur('1.02'), CLK[0], CLK[1], 1.28]]),
  '1.03': () => fixed(CLK[0] + 0.52, 3.56, 0.62),
  '1.04': () => keys([[0, PH[0], PH[1], 0.8], [dur('1.04'), PH[0], PH[1], 0.74]]),
  '1.05': () => { const e = [SLX - 0.0245, SLY + 0.1 * SLS + 0.0595]; return keys([[0, e[0] + 0.02, e[1], 0.34], [dur('1.05'), e[0] + 0.01, e[1], 0.24]]); },
  '1.06': () => keys([[0, FJ.cx, 3.86, 1.95], [dur('1.06'), FJ.cx, 3.86, 1.85]]),
  '1.07': () => fixed(21.35, 4.92, 1.6),
  '1.08': () => fixed(20.42, 4.83, 0.72),
  '1.09': () => keys([[0, 22.55, 4.35, 3.7], [dur('1.09'), 22.9, 4.2, 3.0]]),
  '1.10': () => keys([[0, FJ.cx - FJ.w / 2, FJ.y0 + 0.01, 0.16], [dur('1.10'), FJ.cx - FJ.w / 2, FJ.y0 + 0.01, 0.13]]),
  '2.01': () => fixed(CLK[0], CLK[1], 1.15),
  '2.02': () => keys([[0, POS.dhuhr.cx, 3.82, 1.95], [dur('2.02'), POS.dhuhr.cx, 3.82, 1.72]]),
  '2.03': () => fixed(DX + 0.55, 3.72, 1.45),
  '2.04': () => fixed(26.74, 3.66, 0.27),
  '2.05': () => fixed(PH[0] + 0.09, PH[1] + 0.2, 0.82),
  '2.06': () => fixed(DX + 1.2, DY + 0.42 * DS + 0.17, 0.45),
  '2.07': () => fixed(POS.dhuhr.cx, 3.82, 1.8),
  '2.08': () => fixed(CLK[0] - 0.05, CLK[1] + 0.05, 1.3),
  '2.09': () => keys([[0, POS.asr.cx, 3.82, 1.95], [dur('2.09'), POS.asr.cx, 3.82, 1.72]]),
  '2.10': () => fixed(GX + 0.45, 3.72, 1.55),
  '2.11': () => fixed(GX + 1.45, GY + 0.66, 0.55),
  '2.12': () => fixed(PH[0], PH[1], 0.85),
  '2.13': () => fixed(GX + 0.42, 3.75, 1.3),
  '2.14': () => fixed(POS.asr.cx, 3.82, 1.8),
  '2.15': () => fixed(CLK[0] + 0.05, CLK[1] - 0.04, 1.2),
  '2.16': () => keys([[0, POS.maghrib.cx, 3.82, 1.95], [dur('2.16'), POS.maghrib.cx, 3.82, 1.72]]),
  '2.17': () => keys([[0, POS.sun.cx + 0.3, 3.78, 2.6], [dur('2.17'), POS.sun.cx + 0.3, 3.74, 2.45]]),
  '2.18': () => (dt, t) => cw(heroKey(t).x + 0.35, 0.72, 2.1, 0.95),
  '2.19': () => (dt, t) => { const k = heroPos(t), h = k.head, p = k.hand; return cw((h[0] + p[0]) / 2 + 0.02, (h[1] + p[1]) / 2, 0.62); },
  '2.20': () => fixed(POS.maghrib.cx, 3.9, 1.15),
  '2.21': () => { const t0 = SHOT['2.21'].t0; return (dt, t) => { const u = (t - t0) / dur('2.21'), h = heroPos(t).head; return cw(h[0] - 0.05, lerp(0.75, h[1] - 0.12, eio(u)), lerp(2.2, 1.05, eio(u)), lerp(0.95, 1.0, u)); }; },
  '2.22': () => fixed(13.3, 5.12, 1.6),
  '2.23': () => keys([[0, 13.0, 4.6, 2.9, 3.0], [0.7, 11.4, 4.12, 7.4, 2.45], [dur('2.23'), 11.3, 4.1, 7.6, 2.4]]),
  '3.01': () => keys([[0, 11.6, 3.6, 7.4, 1.6], [dur('3.01'), 10.9, 3.6, 7.2, 1.6]]),
  '3.02': () => fixed(CLK[0], CLK[1], 1.1),
  '3.03': () => { const d = dur('3.03'); return keys([[0, 19.5, 3.4, 5.4, 1.7], [0.08, 19.0, 3.4, 5.4, 1.7], [0.34, 4.2, 2.9, 5.6, 1.7], [0.5, 3.2, 2.85, 5.5, 1.7], [d, 3.0, 2.8, 5.0, 1.7]]); },
  '3.04': () => keys([[0, 23.85, 0.68, 1.95, 0.85], [dur('3.04'), 23.8, 0.64, 1.8, 0.85]]),
  '3.05': () => (dt, t) => FR.splash(t),
  '3.06': () => fixed(CLK[0] + 0.5, CLK[1], 0.75),
  '3.07': () => (dt, t) => cw(RX(t) - 0.42, 0.42, 2.5, 0.28),
  '3.08': () => (dt, t) => { const h = heroPos(t).head; return stepped(cw(h[0] - 0.12, h[1] - 0.03, 0.5)); },
  '3.09': () => fixed(13.3, 5.12, 1.4),
  '3.10': () => (dt, t) => cw(RX(t) - 0.6, 1.95, 4.1, 1.5),
  '3.11': () => (dt, t) => FR.eye(t),
  '3.16': () => keys([[0, POS.isha.cx - 0.1, 1.05, 2.45, 1.0], [dur('3.16'), POS.isha.cx - 0.12, 1.0, 2.25, 1.0]]),
  '4.01': () => keys([[0, POS.isha.cx, 1.2, 2.8, 1.0], [0.35, POS.isha.cx, 1.0, 2.8, 0.9], [dur('4.01'), POS.isha.cx, -0.95, 2.6, 0.22]]),
  '4.02': () => (dt, t) => { const k = heroPos(t); return cw((k.hand[0] + k.hand2[0]) / 2 - 0.02, k.hand[1] + 0.02, 0.36); },
  '4.03': () => fixed(POS.isha.cx - 0.05, 0.95, 2.0, 0.95),
  '4.04': () => keys([[0, POS.isha.cx + 0.08, 0.3, 0.34], [dur('4.04'), POS.isha.cx + 0.08, 0.32, 0.3]]),
  '4.05': () => keys([[0, POS.isha.cx, 1.15, 2.5, 1.0], [dur('4.05'), POS.isha.cx, 1.12, 2.3, 1.0]]),
  '4.06': () => keys([[0, POS.isha.cx - POS.isha.w / 2, 1.6, 0.16], [dur('4.06'), POS.isha.cx - POS.isha.w / 2, 1.6, 0.14]]),
  '5.01': () => fixed(POS.isha.cx, 1.3, 2.7, 1.0),
  '5.02': () => fixed(13.3, 5.12, 1.5),
  '5.03': () => keys([[0, POS.isha.cx, 1.12, 2.25, 1.0], [dur('5.03'), POS.isha.cx, 1.08, 2.0, 1.0]]),
  '5.04': () => fixed(8.3, 3.5, 1.3),
  '5.05': () => fixed(PH[0], PH[1], 0.7),
  '5.06': () => fixed(POS.isha.cx, 0.95, 2.2, 0.95),
  '5.07': () => fixed(8.6, 3.35, 8.6, 1.6),
  '5.08': () => () => MATCH.sujud,
  '5.09': () => keys([[0, POS.isha.cx - 0.38, 0.06, 0.42, 0.1], [dur('5.09'), POS.isha.cx - 0.38, 0.05, 0.36, 0.09]]),
  '5.10': () => keys([[0, POS.isha.cx, -0.75, 2.4, 0.2], [dur('5.10'), POS.isha.cx, 1.55, 3.7, 1.1]]),
  '5.11': () => fixed(POS.isha.cx, 0.62, 1.5, 0.62),
  '5.12': () => fixed(POS.isha.cx + 0.02, 0.5, 0.95, 0.5),
  '5.13': () => fixed(POS.isha.cx + 0.02, 0.5, 0.95, 0.5),
  '6.01': () => keys([[0, CLK[0] - 0.2, -3.5, 3.1, 0.1], [dur('6.01'), CLK[0] - 0.2, -3.4, 2.95, 0.11]]),
  '6.02': () => { const e = [SLX - 0.0245, SLY + 0.1 * SLS + 0.0595]; return keys([[0, e[0] + 0.015, e[1], 0.28], [dur('6.02'), e[0] + 0.01, e[1], 0.24]]); },
  '6.03': () => fixed(CLK[0] + 0.52, 3.56, 0.62),
  '6.04': () => fixed(20.42, 4.83, 0.72),
  '6.05': () => keys([[0, FJ.cx, 3.9, 1.95], [dur('6.05'), FJ.cx, 3.92, 1.8]]),
  '6.06': () => keys([[0, FJ.cx, 3.95, 1.95, 3.9], [dur('6.06'), 22.6, 5.9, 9.8, 3.0]]),
  '6.07': () => keys([[0, 22.6, 5.9, 9.8, 3.0], [dur('6.07'), 22.55, 6.0, 9.4, 3.0]]),
};
// montages (scene 3): one fragment per beat, then 8ths, then 16ths
const MONT = {
  '3.12': [[4, FR.clockSec], [4, FR.run], [4, FR.glass], [4, FR.door]],
  '3.13': [[2, FR.splash], [2, FR.puddle], [2, FR.phone], [2, FR.clock], [2, FR.glass], [2, FR.run], [2, FR.xf], [2, FR.door]],
  '3.14': [[2, FR.eye], [2, FR.run], [2, FR.clock], [2, FR.splash], [2, FR.later], [2, FR.electrode], [1, FR.door], [1, FR.eye], [1, FR.clock], [1, FR.run]],
  '3.15': [[1, FR.door], [1, FR.eye], [1, FR.clock], [1, FR.run], [1, FR.phone], [1, FR.splash], [1, FR.later], [1, FR.puddle],
    [1, FR.glass], [1, FR.electrode], [1, FR.door], [1, FR.eye], [4, t => cw(POS.isha.cx, 1.85, 3.5, 1.2)]],
};
for (const s of SHOTS) {
  if (MONT[s.id]) { let acc = s.t0; s.frags = MONT[s.id].map(([n, f]) => { const fr = { t0: acc, t1: acc + n * E16, cam: f }; acc += n * E16; return fr; }); }
  else s.cam = CAMS[s.id] ? CAMS[s.id]() : (() => cw(10, 3, 6));
}
// world time: the 4-frame flash of the hook's sleeping curl that opens the match cut
const FLASH = [K.sujud, K.sujud + 4 / 30];
function shotAt(t) { let i = SHOTS.findIndex(s => t >= s.t0 - 1e-9 && t < s.t1 - 1e-9); if (i < 0) i = SHOTS.length - 1; return SHOTS[i]; }
function cam(t) {
  const s = shotAt(t);
  let c, key = s.id;
  if (s.frags) { let j = s.frags.findIndex(f => t >= f.t0 - 1e-9 && t < f.t1 - 1e-9); if (j < 0) j = s.frags.length - 1; c = { ...s.frags[j].cam(t) }; key += ':' + j; }
  else if (s.id === '5.08' && t < FLASH[1]) { c = { ...MATCH.sleep }; key += ':flash'; }
  else c = { ...s.cam(t - s.t0, t) };
  if (['3.07', '3.10', '2.18', '2.21', '3.01'].includes(s.id)) { c.lx += 0.008 * Math.sin(t * 1.7); c.ly += 0.006 * Math.sin(t * 2.3 + 1); }   // hand-held breath
  if (c.step) key += ':k' + hkAt(t);
  c.D = F / c.K; c.shot = key; c.sid = s.id;
  return c;
}
const worldT = t => (t >= FLASH[0] && t < FLASH[1]) ? 4.75 : t;

// ================================================================== layers
const mkc = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const TOP = 2 * H, CHT = H + TOP;
const EW = W >> 1, EH = CHT >> 1;
const C = { prof: mkc(W, CHT), tcol: mkc(W, CHT), ovl: mkc(W, CHT), add: mkc(W, CHT), emit: mkc(EW, EH), rain: mkc(W, H) };
const X = Object.fromEntries(Object.entries(C).map(([k, c]) => [k, c.getContext('2d')]));
const rgb = (c, m = 1) => `rgb(${Math.round(clamp(c[0] * m) * 255)},${Math.round(clamp(c[1] * m) * 255)},${Math.round(clamp(c[2] * m) * 255)})`;
function tfStreet(c, z) {
  const d = c.D - z; if (d < 0.02) return null;
  const Kz = F / d;
  return { m: [Kz, 0, 0, -Kz, W / 2 - c.lx * Kz, TOP + H / 2 + c.K * (c.ly - c.E) + Kz * c.E], K: Kz };
}
function setT(ctx, tf) { const m = tf.m; ctx.setTransform(m[0], m[1], m[2], m[3], m[4], m[5]); }
function setE(tf) { const m = tf.m; X.emit.setTransform(m[0] / 2, m[1] / 2, m[2] / 2, m[3] / 2, m[4] / 2, m[5] / 2); }
function proj(tf, x, y) { const m = tf.m; return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5] - TOP]; }
function rect(ctx, x0, y0, x1, y1) { ctx.fillRect(x0, y0, x1 - x0, y1 - y0); }

// ---------------------------------------------------------------- tube drawing (cross-section profile + gas colour + emission)
const MAT = { clear: 0, coat: 85, paint: 170, metal: 255 };
function bands(ctx, path, D, K, mat) {
  const N = clamp(Math.round(D * K / 2.2), 2, 28);
  for (let i = 0; i < N; i++) {
    const f = 1 - i / N, r = 1 - (i + 0.5) / N, h = Math.sqrt(Math.max(0, 1 - r * r));
    ctx.strokeStyle = `rgb(${Math.round((0.1 + 0.9 * h) * 255)},${mat},0)`;
    ctx.lineWidth = Math.max(D * f, (i ? 0.6 : 1.3) / K); ctx.stroke(path);
  }
}
function dome(ctx, x, y, R, K, mat) {
  const N = clamp(Math.round(R * 2 * K / 2.2), 2, 24);
  for (let i = 0; i < N; i++) {
    const f = 1 - i / N, r = 1 - (i + 0.5) / N, h = Math.sqrt(Math.max(0, 1 - r * r));
    ctx.fillStyle = `rgb(${Math.round((0.1 + 0.9 * h) * 255)},${mat},0)`;
    ctx.beginPath(); ctx.arc(x, y, Math.max(R * f, 0.7 / K), 0, 6.2832); ctx.fill();
  }
}
// st: {p, col, fill (lit from the start), from (lit from the end), win: [a, b] (lit only between two arc lengths)}
function drawTube(Tb, tf, st, pass, opt = {}) {
  const K = tf.K, D = Tb.D, P = X.prof, Cc = X.tcol, E = X.emit;
  const p = st.p ?? 0, col = st.col || Tb.col, fill = st.fill ?? 1;
  let lit0 = st.from ? Tb.len * (1 - fill) : 0, lit1 = st.from ? Tb.len : Tb.len * fill;
  if (st.win) { lit0 = st.win[0]; lit1 = st.win[1]; }
  setT(P, tf); setT(Cc, tf); setE(tf);
  P.lineCap = Cc.lineCap = E.lineCap = 'round'; P.lineJoin = Cc.lineJoin = E.lineJoin = 'round';
  for (const g of Tb.paths) {
    if (g.paint !== (pass === 0)) continue;
    const mat = g.paint ? MAT.paint : Tb.coat ? MAT.coat : MAT.clear;
    if (!opt.noProf) bands(P, g.path, D, K, mat);
    if (!opt.overlay) { Cc.setLineDash([]); Cc.strokeStyle = '#000'; Cc.lineWidth = D + 1 / K; Cc.stroke(g.path); }
    if (g.paint) continue;
    const a = Math.max(g.a, lit0), b2 = Math.min(g.b, lit1);
    if (b2 <= a || p < 0.003) continue;
    const dash = (a > g.a || b2 < g.b) ? [0, a - g.a, b2 - a, 1e4] : [];
    Cc.setLineDash(dash); Cc.strokeStyle = rgb(col, p); Cc.lineWidth = D + 0.5 / K; Cc.stroke(g.path);
    E.setLineDash(dash); E.globalAlpha = clamp(p);
    E.strokeStyle = rgb(col, 0.55 * Math.max(1, p)); E.lineWidth = Math.max(D * 1.9, 2.4 / K); E.stroke(g.path);
    E.strokeStyle = rgb(col, Math.max(1, p)); E.lineWidth = Math.max(D * 0.8, 1.2 / K); E.stroke(g.path);
    E.globalAlpha = 1;
  }
  Cc.setLineDash([]); E.setLineDash([]);
  if (pass === 1 && !opt.overlay) {
    if (Tb.ties && !opt.noTies) {
      P.strokeStyle = `rgb(150,255,0)`; P.lineWidth = Math.max(D * 0.11, 0.7 / K); P.lineCap = 'butt';
      P.beginPath();
      for (const [x, y, tx, ty] of Tb.tiesAt) { P.moveTo(x - ty * D * 0.62, y + tx * D * 0.62); P.lineTo(x + ty * D * 0.62, y - tx * D * 0.62); }
      P.stroke(); P.lineCap = 'round';
    }
    if (Tb.ends) [Tb.pts[0], Tb.pts[Tb.pts.length - 1]].forEach((q, i) => {
      if (!Tb.caps[i]) return;
      const cr = D * (D < 0.013 ? 0.62 : 0.78); dome(P, q[0], q[1], cr, K, MAT.paint);
      Cc.fillStyle = '#000'; Cc.beginPath(); Cc.arc(q[0], q[1], cr * 1.02, 0, 6.2832); Cc.fill();
    });
    // rain beading on cold glass, visible only close up
    if (K > 2500 && Tb.len > 0.05) {
      X.add.save(); setT(X.add, tf); X.add.globalCompositeOperation = 'lighter';
      const n = Math.min(40, Math.floor(Tb.len / 0.035));
      for (let k = 0; k < n; k++) {
        const hs = hsh(k * 7.31 + Tb.len * 91); if (hs > 0.55) continue;
        const [x, y] = at(Tb.pts, Tb.cum, Tb.len * (k + 0.5) / n);
        const r = D * (0.12 + 0.12 * hsh(k * 3.3 + Tb.len));
        X.add.fillStyle = `rgba(200,215,235,${0.05 + 0.05 * hs})`; X.add.beginPath(); X.add.arc(x + D * 0.2, y + D * 0.25, r, 0, 6.3); X.add.fill();
        X.add.fillStyle = `rgba(255,255,255,${0.25})`; X.add.beginPath(); X.add.arc(x + D * 0.15, y + D * 0.32, r * 0.3, 0, 6.3); X.add.fill();
      }
      X.add.restore();
    }
  }
}

// ---------------------------------------------------------------- the ASR door, cracked: the outer arch's left half breaks open
const ASR_OUT = ST.all.filter(t => t.circ === 'asr.outer');
const CRACKP = (() => { const T0 = ASR_OUT[0], q = at(T0.pts, T0.cum, T0.len * 0.62); return [q[0], q[1]]; })();
const ASR_BROKEN = (() => {
  const T0 = ASR_OUT[0], sc = T0.len * 0.62, gap = 0.03;
  const mk = (P, caps) => tubeFromStrokes([P], { col: GAS.gold, coat: true, circ: 'asr.outer', gas: 'gold', D: T0.D, fil: 0.004, z: 0.05, caps });
  return [mk(sub(T0.pts, T0.cum, 0, sc - gap), [true, false]), mk(sub(T0.pts, T0.cum, sc + gap, T0.len).reverse(), [true, false])];
})();
const SHARDS = [0, 1, 2, 3].map(i => ({ a: hsh(i * 3.1) * 6.28, v: [(hsh(i * 5.7) - 0.3) * 1.2, 0.3 + hsh(i * 2.3) * 0.8], len: 0.012 + hsh(i * 9.1) * 0.015, spin: (hsh(i * 4.4) - 0.5) * 18 }));

// ---------------------------------------------------------------- facade: shopfronts, windows, the mosque door, boards, rooftop frame
function lightOf(grp, t) {
  const night = t >= K.night && t < K.dawn;
  switch (grp) {
    case 'mosque': return 0.75;
    case 'open24': case 'later': return t < K.cityOff[3] || t >= K.dawn ? (t >= K.dawn ? 0 : 0.6) : 0;
    case 'work': return t >= K.dayIn && t < b(7) ? 0.6 : 0.12;
    case 'sun': return t >= b(10) && t < b(14) ? 0.6 : 0.1;
    case 'home': return 0.3;
  }
  return 0;
}
function drawFacade(c, t) {
  const tf = tfStreet(c, 0); if (!tf) return;
  const O = X.ovl, Ad = X.add; setT(O, tf); setT(Ad, tf); setE(tf);
  const vx0 = c.lx - W / 2 / tf.K - 1, vx1 = c.lx + W / 2 / tf.K + 1, vy1 = c.ly + (TOP + H / 2) / tf.K + 1;
  const vis = (a, b2) => b2 > vx0 && a < vx1;
  for (const [x0, y0, x1, y1, kind, lc, grp] of FRONTS) {
    if (!vis(x0, x1)) continue;
    O.fillStyle = '#26262a'; rect(O, x0 - 0.06, y0 - 0.02, x1 + 0.06, y1 + 0.06);
    if (kind !== 'shutter' && grp !== 'mosque') { O.fillStyle = '#3a3a3e'; rect(O, x0 - 0.1, 2.42, x1 + 0.1, 2.68); O.fillStyle = '#2a2a2e'; rect(O, x0 - 0.1, 2.42, x1 + 0.1, 2.45); }
    if (kind === 'shutter') {
      O.fillStyle = '#4e4e50'; rect(O, x0, 0, x1, y1);
      for (let y = 0.04; y < y1; y += 0.075) { O.fillStyle = 'rgba(20,20,22,0.55)'; rect(O, x0, y, x1, y + 0.012); O.fillStyle = 'rgba(160,160,165,0.22)'; rect(O, x0, y + 0.014, x1, y + 0.022); }
      O.fillStyle = '#3c3c3e'; rect(O, x0, 0, x1, 0.06);
      continue;
    }
    O.fillStyle = '#050608';
    if (grp === 'mosque') {          // arched windows
      O.beginPath(); O.moveTo(x0, y0); O.lineTo(x0, y1 - 0.35); O.quadraticCurveTo(x0, y1, (x0 + x1) / 2, y1 + 0.15); O.quadraticCurveTo(x1, y1, x1, y1 - 0.35); O.lineTo(x1, y0); O.fill();
    } else rect(O, x0, y0, x1, y1);
    O.fillStyle = '#2c2c30';
    if (kind === 'win' && grp !== 'mosque') { const n = Math.max(1, Math.round((x1 - x0) / 1.3)); for (let k = 1; k < n; k++) { const xx = x0 + (x1 - x0) * k / n; rect(O, xx - 0.03, y0, xx + 0.03, y1); } rect(O, x0, y0 + (y1 - y0) * 0.78, x1, y0 + (y1 - y0) * 0.78 + 0.04); }
    else if (grp === 'mosque') { rect(O, (x0 + x1) / 2 - 0.02, y0, (x0 + x1) / 2 + 0.02, y1); }
    else { rect(O, x0 + 0.04, 1.0, x1 - 0.04, 1.06); }
    const on = lightOf(grp, t);
    if (lc && on > 0) {
      const gr = Ad.createLinearGradient(0, y1, 0, y0); gr.addColorStop(0, rgb(lc, 0.42 * on)); gr.addColorStop(0.3, rgb(lc, 0.2 * on)); gr.addColorStop(1, rgb(lc, 0.06 * on));
      Ad.fillStyle = gr; rect(Ad, x0 + 0.03, y0 + 0.03, x1 - 0.03, Math.min(y1, y1) - 0.03);
      Ad.fillStyle = '#000';
      if (grp === 'open24') { for (let y = 0.75; y < 2.2; y += 0.45) rect(Ad, x0 + 0.05, y, x1 - 0.05, y + 0.05); }
      if (grp === 'mosque') rect(Ad, (x0 + x1) / 2 - 0.02, y0, (x0 + x1) / 2 + 0.02, y1);
      setE(tf); X.emit.globalCompositeOperation = 'lighter'; X.emit.fillStyle = rgb(lc, 0.22 * on); rect(X.emit, x0, y0, x1, y1);
    }
    O.fillStyle = 'rgba(120,130,150,0.05)'; O.beginPath(); O.moveTo(x0 + 0.2, y0); O.lineTo(x0 + 0.6, y0); O.lineTo(x0 + 1.1, y1); O.lineTo(x0 + 0.7, y1); O.fill();
  }
  // the mosque doorway inside the ISHA arch: a dark wooden door, a little warm light at its threshold
  {
    const P = POS.isha, w = P.w - 0.42, x0 = P.cx - w / 2, x1 = P.cx + w / 2, ys = P.h - 0.32 - 0.707 * w;
    if (vis(x0, x1)) {
      O.fillStyle = '#5a554e'; O.beginPath(); O.moveTo(x0 - 0.08, 0); O.lineTo(x0 - 0.08, ys); O.quadraticCurveTo(x0 - 0.08, ys + 0.75 * w, P.cx, ys + 0.707 * w + 0.1); O.quadraticCurveTo(x1 + 0.08, ys + 0.75 * w, x1 + 0.08, ys); O.lineTo(x1 + 0.08, 0); O.fill();
      O.fillStyle = '#1b130d'; O.beginPath(); O.moveTo(x0, 0); O.lineTo(x0, ys); O.quadraticCurveTo(x0, ys + 0.7 * w, P.cx, ys + 0.707 * w); O.quadraticCurveTo(x1, ys + 0.7 * w, x1, ys); O.lineTo(x1, 0); O.fill();
      O.fillStyle = '#120c08'; rect(O, P.cx - 0.012, 0, P.cx + 0.012, ys + 0.45);
      O.strokeStyle = 'rgba(70,50,35,0.6)'; O.lineWidth = 0.02;
      for (const xx of [x0 + 0.12, P.cx + 0.12]) { O.strokeRect(xx, 0.25, w / 2 - 0.24, 0.8); O.strokeRect(xx, 1.25, w / 2 - 0.24, 0.6); }
      const g = Ad.createLinearGradient(0, 0, 0, 0.6); g.addColorStop(0, 'rgba(120,80,40,0.35)'); g.addColorStop(1, 'rgba(120,80,40,0)');
      Ad.fillStyle = g; rect(Ad, x0 + 0.05, 0, x1 - 0.05, 0.6);
    }
  }
  for (const [x0, y0, x1, y1, lit, i] of UPPER) {
    if (!vis(x0, x1)) continue;
    O.fillStyle = '#323034'; rect(O, x0 - 0.08, y0 - 0.1, x1 + 0.08, y1 + 0.06);
    O.fillStyle = '#07080b'; rect(O, x0, y0, x1, y1);
    O.fillStyle = '#2a2a2e'; rect(O, (x0 + x1) / 2 - 0.025, y0, (x0 + x1) / 2 + 0.025, y1); rect(O, x0, y0 + 0.62, x1, y0 + 0.66);
    const offT = K.cityOff[3] + hsh(i * 3.3) * 0.5;
    const on = lit && (t < offT || (t >= K.dawn && hsh(i * 9.1) > 0.6));
    if (on) {
      const gr = Ad.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, rgb(lit, 0.18)); gr.addColorStop(1, rgb(lit, 0.32));
      Ad.fillStyle = gr; rect(Ad, x0 + 0.03, y0 + 0.03, x1 - 0.03, y1 - 0.03);
      Ad.fillStyle = '#000'; rect(Ad, x0 + 0.03, y0 + 0.03, x0 + 0.03 + (x1 - x0) * 0.28, y1 - 0.03);
      X.emit.fillStyle = rgb(lit, 0.16); rect(X.emit, x0, y0, x1, y1);
    }
  }
  // the mosque's upper floor: three tall arched windows, warm
  for (const xa of [0.9, 2.55, 4.2]) {
    if (!vis(xa - 0.5, xa + 1.5)) continue;
    const x0 = xa, x1 = xa + 0.7, y0 = 4.95, y1 = 6.2;
    O.fillStyle = '#4a463f'; O.beginPath(); O.moveTo(x0 - 0.07, y0 - 0.07); O.lineTo(x0 - 0.07, y1 - 0.3); O.quadraticCurveTo(x0 - 0.07, y1 + 0.1, (x0 + x1) / 2, y1 + 0.22); O.quadraticCurveTo(x1 + 0.07, y1 + 0.1, x1 + 0.07, y1 - 0.3); O.lineTo(x1 + 0.07, y0 - 0.07); O.fill();
    O.fillStyle = '#07070a'; O.beginPath(); O.moveTo(x0, y0); O.lineTo(x0, y1 - 0.3); O.quadraticCurveTo(x0, y1 + 0.02, (x0 + x1) / 2, y1 + 0.13); O.quadraticCurveTo(x1, y1 + 0.02, x1, y1 - 0.3); O.lineTo(x1, y0); O.fill();
    const gr = Ad.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, 'rgba(110,70,30,0.3)'); gr.addColorStop(1, 'rgba(70,45,20,0.12)');
    Ad.fillStyle = gr; rect(Ad, x0 + 0.03, y0 + 0.03, x1 - 0.03, y1 - 0.32);
    X.emit.fillStyle = 'rgba(60,40,18,1)'; rect(X.emit, x0, y0, x1, y1 - 0.3);
  }
  for (const [x, y] of AC) {
    if (!vis(x - 1, x + 1)) continue;
    O.fillStyle = '#8a8a86'; rect(O, x - 0.4, y - 0.28, x + 0.4, y + 0.28);
    O.fillStyle = '#5a5a58'; O.beginPath(); O.arc(x + 0.12, y, 0.2, 0, 6.3); O.fill();
    O.strokeStyle = '#3a3a38'; O.lineWidth = 0.012; for (let k = -3; k <= 3; k++) { O.beginPath(); O.moveTo(x + 0.12 + k * 0.05, y - 0.2); O.lineTo(x + 0.12 + k * 0.05, y + 0.2); O.stroke(); }
  }
  O.fillStyle = '#3a3836';
  for (const x of PIPES) { if (vis(x, x)) { rect(O, x - 0.05, 0, x + 0.05, 8.2); O.fillStyle = '#2a2826'; for (let y = 0.6; y < 8; y += 1.2) rect(O, x - 0.07, y, x + 0.07, y + 0.05); O.fillStyle = '#3a3836'; } }
  for (const sg of ST.signs) {
    const bk = sg.backer;
    if (bk && !bk.hang && vis(bk.x0, bk.x1)) {
      O.fillStyle = bk.trim; rect(O, bk.x0 - 0.035, bk.y0 - 0.035, bk.x1 + 0.035, bk.y1 + 0.035);
      O.fillStyle = bk.col; rect(O, bk.x0, bk.y0, bk.x1, bk.y1);
      O.fillStyle = 'rgba(0,0,0,0.25)'; for (let k = 0; k < 5; k++) { const xx = bk.x0 + (bk.x1 - bk.x0) * hsh(k * 2.1 + bk.x0); rect(O, xx, bk.y0, xx + 0.012, bk.y0 + (bk.y1 - bk.y0) * (0.3 + 0.5 * hsh(k + bk.y0))); }
      O.fillStyle = 'rgba(200,200,200,0.35)'; for (const [rx, ry] of [[bk.x0 + 0.05, bk.y0 + 0.05], [bk.x1 - 0.05, bk.y0 + 0.05], [bk.x0 + 0.05, bk.y1 - 0.05], [bk.x1 - 0.05, bk.y1 - 0.05]]) { O.beginPath(); O.arc(rx, ry, 0.012, 0, 6.3); O.fill(); }
    }
    if (sg.xf && vis(sg.xf[0] - 0.3, sg.xf[0] + 0.3)) {
      const [x, y] = sg.xf; O.fillStyle = '#4c4e50'; rect(O, x - 0.13, y - 0.2, x + 0.13, y + 0.2); O.fillStyle = '#2c2e30'; rect(O, x - 0.13, y + 0.16, x + 0.13, y + 0.2);
      O.fillStyle = '#6a6c6e'; rect(O, x - 0.1, y - 0.12, x + 0.1, y - 0.1); rect(O, x - 0.1, y - 0.04, x + 0.1, y - 0.02);
      O.strokeStyle = '#121212'; O.lineWidth = 0.02; O.beginPath(); O.moveTo(x, y + 0.2); O.lineTo(x, y + 0.45); O.stroke();
    }
    if (sg.roof && vis(sg.roof[0], sg.roof[2]) && vy1 > 8) {      // the rooftop sign's steel frame
      const [x0, y0, x1] = sg.roof;
      O.strokeStyle = '#3a3a3c'; O.lineWidth = 0.05;
      O.beginPath(); O.moveTo(x0, y0); O.lineTo(x1, y0); O.moveTo(x0, y0 + 0.25); O.lineTo(x1, y0 + 0.25);
      for (let x = x0; x <= x1 + 1e-6; x += 0.6) { O.moveTo(x, 8.05); O.lineTo(x, y0 + 1.3); }
      for (let x = x0; x < x1 - 0.1; x += 0.6) { O.moveTo(x, 8.05); O.lineTo(x + 0.6, y0); }
      O.stroke();
    }
  }
}
function hangingBox(c, sg) {
  const bk = sg.backer, z = sg.z;
  const tf = tfStreet(c, z); if (!tf) return;
  setT(X.prof, tf); setT(X.tcol, tf); setE(tf);
  X.prof.fillStyle = `rgb(${Math.round(0.32 * 255)},${MAT.paint},0)`; rect(X.prof, bk.x0, bk.y0, bk.x1, bk.y1);
  X.prof.strokeStyle = `rgb(${Math.round(0.6 * 255)},${MAT.metal},0)`; X.prof.lineWidth = 0.025; X.prof.strokeRect(bk.x0, bk.y0, bk.x1 - bk.x0, bk.y1 - bk.y0);
  X.prof.lineWidth = 0.02; X.prof.beginPath(); X.prof.moveTo(bk.x0 + 0.1, bk.y1); X.prof.lineTo(bk.x0 + 0.1, 5.7); X.prof.moveTo(bk.x1 - 0.1, bk.y1); X.prof.lineTo(bk.x1 - 0.1, 5.7); X.prof.stroke();
  X.tcol.fillStyle = '#000'; rect(X.tcol, bk.x0 - 0.02, bk.y0 - 0.02, bk.x1 + 0.02, bk.y1 + 0.02);
  X.emit.globalCompositeOperation = 'destination-out'; X.emit.fillStyle = 'rgba(0,0,0,0.9)'; rect(X.emit, bk.x0, bk.y0, bk.x1, bk.y1); X.emit.globalCompositeOperation = 'lighter';
}
function cables(c) {
  for (const [z, ys] of [[4.6, [6.55, 6.85]], [7.5, [7.4]]]) {
    const tf = tfStreet(c, z); if (!tf) continue;
    setT(X.prof, tf); setT(X.tcol, tf);
    const x0 = c.lx - W / 2 / tf.K - 1, x1 = c.lx + W / 2 / tf.K + 1;
    for (const y of ys) {
      X.prof.strokeStyle = `rgb(${Math.round(0.55 * 255)},${MAT.paint},0)`; X.prof.lineWidth = Math.max(0.014, 1.2 / tf.K);
      X.prof.beginPath();
      for (let x = Math.floor(x0); x <= x1; x += 0.25) { const u = ((x % 9) + 9) % 9 / 9; const yy = y - 0.35 * 4 * u * (1 - u); x === Math.floor(x0) ? X.prof.moveTo(x, yy) : X.prof.lineTo(x, yy); }
      X.prof.stroke();
    }
  }
}
// a white-blue flash with a few streaks (the crack, a strike's electrode)
function spark(c, [ex, ey], age, life, R = 0.02, n = 14) {
  const tf = tfStreet(c, 0.05); if (!tf || age < 0 || age > life) return;
  const a = 1 - age / life;
  setT(X.add, tf); X.add.globalCompositeOperation = 'lighter';
  const g = X.add.createRadialGradient(ex, ey, 0, ex, ey, R); g.addColorStop(0, `rgba(235,245,255,${a})`); g.addColorStop(0.4, `rgba(170,190,255,${0.5 * a})`); g.addColorStop(1, 'rgba(100,120,255,0)');
  X.add.fillStyle = g; X.add.beginPath(); X.add.arc(ex, ey, R, 0, 6.3); X.add.fill();
  X.add.strokeStyle = `rgba(255,240,210,${a})`; X.add.lineWidth = Math.max(0.0012, 1 / tf.K); X.add.lineCap = 'round';
  for (let i = 0; i < n; i++) { const an = hsh(i * 3.1 + ex) * 6.28, v = (0.3 + hsh(i * 7.7) * 0.5) * R / 0.02, dt = age + 0.02, x = ex + Math.cos(an) * v * dt, y = ey + Math.sin(an) * v * dt - 4.9 * dt * dt; X.add.beginPath(); X.add.moveTo(x, y); X.add.lineTo(x - Math.cos(an) * 0.4 * R, y - Math.sin(an) * 0.4 * R); X.add.stroke(); }
  setE(tf); X.emit.fillStyle = `rgba(200,220,255,${a})`; X.emit.beginPath(); X.emit.arc(ex, ey, R * 0.6, 0, 6.3); X.emit.fill();
  X.add.globalCompositeOperation = 'source-over';
}
// small clear tubes for splashes (a crown) and breath (two puffs)
function crown(c, cx, cy, t0, t, gas = 'argon', R = 0.08) {
  const age = t - t0; if (age < 0 || age > 0.26) return;
  const tf = tfStreet(c, 0.05); if (!tf) return;
  const fr = age < 0.13 ? 0 : 1;
  for (let i = 0; i < 7; i++) {
    const an = Math.PI * (0.1 + 0.8 * i / 6), r0 = R * (0.4 + fr * 0.5), r1 = R * (0.9 + fr * 0.7);
    const tb = tubeFromStrokes([[[cx + Math.cos(an) * r0 * 1.3, cy + Math.sin(an) * r0], [cx + Math.cos(an) * r1 * 1.3, cy + Math.sin(an) * r1]]], { D: 0.008, z: 0.05, ties: false, ends: false, col: GAS[gas], coat: false });
    for (const pass of [0, 1]) drawTube(tb, tf, { p: fr ? 0.55 : 1 }, pass);
  }
}

// ---------------------------------------------------------------- street signs and the hero
function drawSigns(c, t) {
  const groups = [ST.all.filter(x => x.z < 1), ST.all.filter(x => x.z >= 1)];
  for (const [gi, list] of groups.entries()) {
    if (gi === 1) hangingBox(c, SG.onemore);
    const tf = tfStreet(c, list[0]?.z ?? 0.05); if (!tf) continue;
    const vx0 = c.lx - W / 2 / tf.K - 0.5, vx1 = c.lx + W / 2 / tf.K + 0.5;
    const vy0 = c.ly - 1.5 * H / tf.K - 1, vy1 = c.ly + (TOP + H) / tf.K + 1;
    const inView = tb => tb.bb[2] > vx0 && tb.bb[0] < vx1 && tb.bb[3] > vy0 && tb.bb[1] < vy1;
    const cache = new Map(); const st = tb => { if (!cache.has(tb.circ)) cache.set(tb.circ, circuit(tb.circ, t, tb)); return cache.get(tb.circ); };
    for (const pass of [0, 1]) {
      for (const tb of list) {
        if (!inView(tb)) continue;
        const s = st(tb), sh = { ...s, p: (s.p ?? 0) * hum(t, tb.circ.length * 7.3) };
        if (tb === ASR_OUT[0] && t >= K.crack) { for (const half of ASR_BROKEN) drawTube(half, tf, sh, pass); continue; }
        drawTube(tb, tf, sh, pass);
      }
      if (gi === 0) {
        const cs = clockTubes(clockStr(t)), cp = clockPower(t) * hum(t, 3.3);
        for (const tb of cs.tubes) if (inView(tb)) drawTube(tb, tf, { p: cp }, pass);
        for (const tb of SEC) if (inView(tb)) drawTube(tb, tf, circuit('clock.sec', t, tb), pass, { noTies: true });
      }
    }
  }
}
function drawHero(c, t) {
  const i = hkAt(t), k = HK[i], ht = heroTubes(i);
  const tf = tfStreet(c, 0.05); if (!tf) return;
  const L = heroLight(t), h = hum(t, 5.1);
  const parts = [ht.body, ht.arm].filter(Boolean);
  for (const pass of [0, 1]) {
    for (const tb of parts) {
      if (L.base) {
        drawTube(tb, tf, { p: L.base.p * h, col: L.base.col }, pass);
        if (pass === 1) drawTube(tb, tf, { p: L.p * h, col: L.col, fill: L.fill }, 1, { overlay: true, noProf: true });
      } else drawTube(tb, tf, { p: L.p * h, col: L.col }, pass);
    }
    for (const e of ht.eyes) drawTube(e, tf, { p: Math.min(1.2, L.p * 1.05) * h, col: mixc(GAS.heroEye, L.col, 0.3) }, pass, { noTies: true });
    for (const pr of ht.props) drawTube(pr, tf, { p: circuit(pr.circ, t).p * h }, pass, { noTies: true });
  }
  // the phone's screen: a pink glow that lights his face
  for (const pr of ht.props) {
    if (pr.circ !== 'prop.phone' || circuit(pr.circ, t).p < 0.5) continue;
    const [x0, y0, x1, y1] = pr.bb, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, R = 0.2 * k.s;
    setT(X.add, tf); X.add.globalCompositeOperation = 'lighter';
    const g = X.add.createRadialGradient(cx, cy, 0, cx, cy, R); g.addColorStop(0, 'rgba(255,80,170,0.35)'); g.addColorStop(0.25, 'rgba(255,60,150,0.12)'); g.addColorStop(1, 'rgba(255,40,140,0)');
    X.add.fillStyle = g; X.add.beginPath(); X.add.arc(cx, cy, R, 0, 6.3); X.add.fill(); X.add.globalCompositeOperation = 'source-over';
    setE(tf); X.emit.fillStyle = 'rgba(255,60,160,0.9)'; X.emit.fillRect(x0, y0, x1 - x0, y1 - y0);
  }
  // light running through his outline, electrode to electrode (he comes alive)
  if (L.run != null) for (const tb of parts) { const s = tb.len * L.run; drawTube(tb, tf, { p: 1.6, col: [0.7, 1.0, 0.85], win: [s - 0.22, s] }, 1, { overlay: true, noProf: true }); }
  // wudu: blue water light runs along him
  if (t >= b(25, 2) && t < K.refill) for (const tb of parts) for (let j = 0; j < 3; j++) {
    const s = ((t - b(25, 2)) * 0.9 + j / 3) % 1 * tb.len;
    drawTube(tb, tf, { p: 1.2, col: GAS.argon, win: [s - 0.12, s] }, 1, { overlay: true, noProf: true });
  }
  return ht;
}

// ---------------------------------------------------------------- rain: far streaks through the street, near streaks for close-ups
const NR = 2600;
const RAIN = Array.from({ length: NR }, (_, i) => [lerp(-4, 46, hsh(i * 1.13)), lerp(0.05, 14, Math.pow(hsh(i * 2.71 + 5), 0.9)), hsh(i * 3.97 + 1) * 6, 6.5 + hsh(i * 5.3) * 1.8]);
function rainAmt(t) {
  if (t < K.dayIn) return 0.35;
  if (t < K.rainIn) return 0;
  if (t < K.stop) return seg(t, K.rainIn, K.rainIn + 1.0);
  if (t < K.takbir) return 0.75;
  if (t < K.rainStop) return lerp(0.55, 0.25, seg(t, K.takbir, K.rainStop));
  return 0;
}
function drawRain(c, t) {
  const R = X.rain; R.setTransform(1, 0, 0, 1, 0, 0); R.clearRect(0, 0, W, H);
  const amt = rainAmt(t); if (amt <= 0) return;
  const c0 = H / 2 + c.K * (c.ly - c.E);
  R.lineCap = 'round';
  const buckets = [[], [], []], n = Math.floor(NR * amt);
  const put = (x, z, y, v) => {
    const dist = c.D - z; if (dist < 0.08) return;
    const kd = F / dist;
    const sx = W / 2 + (x - c.lx) * kd; if (sx < -20 || sx > W + 20) return;
    const sy = c0 - (y - c.E) * kd, len = v * 0.018 * kd;
    if (sy < -len || sy - len > H) return;
    const wpx = 0.0025 * kd, bk = wpx < 1.6 ? 0 : wpx < 5 ? 1 : 2;
    buckets[bk].push(sx, sy - len, sx, sy);
  };
  for (let i = 0; i < n; i++) { const [x, z, y0, v] = RAIN[i]; put(x, z, 5.8 - ((y0 + v * t) % 6), v); }
  if (c.D < 4) {                    // close up: drops falling between the lens and the wall, in a box that moves with the camera
    const hw = W / 2 / c.K * 1.2, hh = H / 2 / c.K * 1.2, m = Math.floor(260 * amt);
    for (let i = 0; i < m; i++) {
      const x = c.lx + (hsh(i * 1.7 + 3) - 0.5) * 2 * hw, z = 0.06 + hsh(i * 2.9) * (c.D * 0.85), v = 6.5 + hsh(i * 4.1) * 1.5;
      const span = 2 * hh + 0.4, y = c.ly + hh + 0.2 - ((hsh(i * 7.7) * span + v * t * 0.35) % span);
      put(x, z, y, v * 0.35);
    }
  }
  const al = [0.42, 0.22, 0.1];
  buckets.forEach((B, bi) => {
    if (!B.length) return;
    R.strokeStyle = `rgba(255,255,255,${al[bi]})`; R.lineWidth = bi === 0 ? Math.max(S, 0.6) : bi === 1 ? 3 * S + 1 : 7 * S + 2;
    R.beginPath(); for (let i = 0; i < B.length; i += 4) { R.moveTo(B[i], B[i + 1]); R.lineTo(B[i + 2], B[i + 3]); } R.stroke();
  });
}

// ================================================================== frame
const cvs = document.getElementById('c'); cvs.width = W; cvs.height = H;
const gl = makeGL(cvs, W, H, TOP);
const bldU = new Float32Array(48), bldC = new Float32Array(36);
BUILDINGS.forEach(([bb, cc], i) => { bldU.set(bb, i * 4); bldC.set(cc, i * 3); });
function clearLayers() {
  for (const k of ['prof', 'tcol', 'add']) { const x = X[k]; x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.fillStyle = '#000'; x.fillRect(0, 0, W, CHT); }
  X.ovl.setTransform(1, 0, 0, 1, 0, 0); X.ovl.clearRect(0, 0, W, CHT);
  X.emit.setTransform(1, 0, 0, 1, 0, 0); X.emit.globalCompositeOperation = 'source-over'; X.emit.fillStyle = '#000'; X.emit.fillRect(0, 0, EW, EH); X.emit.globalCompositeOperation = 'lighter';
}
function mirrorFloor(c, x, y) {          // the floor point where the reflection of wall point (x, y) lands for camera c
  const sy = H / 2 + c.K * c.ly + c.K * y, c0 = H / 2 + c.K * (c.ly - c.E), tf = c.E / ((sy - c0) / F);
  const sx = W / 2 + (x - c.lx) * c.K;
  return [c.lx + (sx - W / 2) / F * tf, c.D - tf];
}
const camOf = id => { const s = SHOT[id]; return { ...s.cam(0), D: F / s.cam(0).K }; };
const DROP1 = mirrorFloor(camOf('1.01'), CLK[0] - 0.2, 3.5);
const PUD_OPEN = mirrorFloor(camOf('1.01'), CLK[0], 3.5);
const PUD_DAWN = mirrorFloor(camOf('6.01'), CLK[0], 3.5);
function sky(t) {      // [sky, sky glow near the roofs, ambient on walls, floor ambient]
  const nightS = [[0.006, 0.007, 0.014], [0.02, 0.012, 0.016], [0.012, 0.014, 0.028], [0.008, 0.01, 0.016]];
  if (t < K.dayIn) return [[0.008, 0.01, 0.02], [0.02, 0.02, 0.035], [0.013, 0.015, 0.03], [0.009, 0.011, 0.018]];
  if (t < b(7)) return [[0.05, 0.06, 0.08], [0.05, 0.05, 0.06], [0.03, 0.032, 0.04], [0.02, 0.022, 0.028]];
  if (t < b(10)) return [[0.05, 0.045, 0.045], [0.07, 0.05, 0.03], [0.034, 0.03, 0.028], [0.022, 0.02, 0.018]];
  if (t < K.night) return [[0.05, 0.02, 0.02], [0.16, 0.06, 0.02], [0.04, 0.024, 0.02], [0.024, 0.016, 0.012]];
  if (t < K.dawn) return nightS;
  const u = seg(t, b(39, 3), b(42));
  return [mixc([0.02, 0.025, 0.045], [0.12, 0.13, 0.18], u), mixc([0.04, 0.03, 0.04], [0.22, 0.13, 0.1], u), mixc([0.02, 0.024, 0.04], [0.05, 0.05, 0.065], u), mixc([0.012, 0.015, 0.025], [0.04, 0.04, 0.05], u)];
}
function uniformsFor(c, t) {
  const [skyC, skyH, amb, floorAmb] = sky(t);
  const u = { mode: 0, K: c.K, t, F, gain: 2.5, envC: [0.1, 0.11, 0.14], bld: bldU, bldC, exposure: 1, lift: [0, 0, 0], vig: 0.55, bloomGain: 1, lightGain: 1.35, tubeD: 0.015,
    drop: [0, 0, -9, 0], floorAmb, skyC, skyH, amb, pud1: [9.0, 1.1, 9.0, 0.9], pud2: [POS.isha.cx - 0.2, 0.9, 1.3, 0.55], wet: 0.9, rain: rainAmt(t), calm: 0 };
  u.A = [1 / c.K, 0, 0, -1 / c.K]; u.B = [c.lx - W / 2 / c.K, c.ly + (TOP + H / 2) / c.K]; u.lx = c.lx; u.ly = c.ly; u.E = c.E;
  u.wet = t < K.dayIn ? 0.85 : t < K.night ? 0.45 : t < K.dawn ? 1.0 : 0.9;
  if (c.E < 0.6) u.wet += 0.3;
  if (c.sid === '1.01') { u.pud2 = [PUD_OPEN[0], PUD_OPEN[1], 3.0, 1.2]; u.drop = [DROP1[0], DROP1[1], SHOT['1.01'].t0 + 0.12, 1.4]; u.dropS = 0.3; }
  if (c.sid === '6.01') { u.pud2 = [PUD_DAWN[0], PUD_DAWN[1], 3.0, 1.2]; u.rain = 0; }
  if (c.sid === '5.09' || c.sid === '5.10' || c.sid === '5.08') { u.drop = [POS.isha.cx - 0.39, 0.12, K.sujud + 0.05, 0.9]; u.dropS = 0.18; }
  if (c.sid === '4.01') u.drop = [POS.isha.cx - 0.1, 0.5, b(24, 2), 0.8];
  if (t >= K.dawn) { u.lightGain = 1.25; }
  // flashes: the crack, the takbir strike
  if (t >= K.crack && t < K.crack + 0.1) { u.exposure = 1.2; u.bloomGain = 1.6; }
  if (t >= K.takbir && t < K.takbir + 0.06) { u.exposure = 1.35; u.bloomGain = 1.9; }
  if (c.sid === '4.06' || (c.sid === '1.10' && t > SHOT['1.10'].t0 + 0.3)) { u.exposure = 0.9; }
  return u;
}
function motion(c, cp) {
  if (c.shot !== cp.shot) return { mT: [0, 0], mS: 0, mR: 0 };
  return { mT: [(c.lx - cp.lx) * cp.K, -(c.ly - cp.ly) * cp.K], mS: 1 - cp.K / c.K, mR: 0 };
}
function renderAbs(T) {
  T = clamp(T, 0, FILM_DUR - 1e-6);
  const c = cam(T), cp = cam(Math.max(0, T - 0.5 / 30));
  const t = worldT(T);
  clearLayers();
  drawFacade(c, t);
  X.emit.globalCompositeOperation = 'lighter';
  drawSigns(c, t);
  const ht = drawHero(c, t);
  // the crack, the shards, splashes, breath, rain on his hands
  spark(c, CRACKP, t - K.crack, 0.3, 0.045, 18);
  if (t >= K.crack && t < K.crack + 0.8) {
    const tf = tfStreet(c, 0.05);
    if (tf) for (const s of SHARDS) {
      const a = t - K.crack, x = CRACKP[0] + s.v[0] * a * 0.3, y = CRACKP[1] + s.v[1] * a * 0.3 - 4.9 * a * a, an = s.a + s.spin * a;
      const tb = tubeFromStrokes([[[x - Math.cos(an) * s.len, y - Math.sin(an) * s.len], [x + Math.cos(an) * s.len, y + Math.sin(an) * s.len]]], { D: 0.008, z: 0.05, ties: false, ends: false, col: GAS.gold, coat: false });
      for (const pass of [0, 1]) drawTube(tb, tf, { p: 0 }, pass);
    }
  }
  const k = HK[hkAt(t)];
  if (k.run && k.foot) { const f = Math.min(...ht.feet.map(q => q[0])); crown(c, f, 0.03, k.t, t); }
  if (k.pose === 'stop_a' || k.pose === 'stop_b' || (k.run && Math.floor((t - K.run0) / E8) % 4 === 0)) {
    const tf = tfStreet(c, 0.05), ph = Math.floor(t / E8) % 2;
    if (tf && t >= K.night && (k.pose.startsWith('stop') || c.sid === '3.08')) {
      const [hx, hy] = ht.head, dir = k.face;
      const tb = tubeFromStrokes([[[hx + dir * 0.1, hy - 0.04], [hx + dir * (0.16 + ph * 0.05), hy - 0.02 + ph * 0.02], [hx + dir * (0.2 + ph * 0.07), hy - 0.05]]], { D: 0.006, z: 0.05, ties: false, ends: false, col: [0.8, 0.85, 0.95], coat: true });
      for (const pass of [0, 1]) drawTube(tb, tf, { p: 0.5 }, pass);
    }
  }
  if (t >= K.wudu && t < b(25, 3)) { for (let j = 0; j < 6; j++) { const tt = K.wudu + (j + hsh(j * 3.3)) * E16 * 1.5; const hd = j % 2 ? ht.hand : ht.hand2; crown(c, hd[0] + (hsh(j) - 0.5) * 0.06, hd[1] + 0.03, tt, t, 'argon', 0.04); } }
  if (t >= K.sujud && t < K.sujud + 1.2) { const fh = ht.head; spark(c, [fh[0] - 0.05, 0.02], t - K.sujud - 0.03, 0.12, 0.02, 0); }
  // the electrode's last glow (1.10)
  if (c.sid === '1.10') {
    const tf = tfStreet(c, 0.05), a = 1 - seg(T, SHOT['1.10'].t0, SHOT['1.10'].t1 - 0.05);
    if (tf && a > 0) { setT(X.add, tf); X.add.globalCompositeOperation = 'lighter'; const ex = FJ.cx - FJ.w / 2, ey = FJ.y0; const g = X.add.createRadialGradient(ex, ey, 0, ex, ey, 0.03); g.addColorStop(0, `rgba(255,140,60,${0.8 * a})`); g.addColorStop(1, 'rgba(255,100,40,0)'); X.add.fillStyle = g; X.add.beginPath(); X.add.arc(ex, ey, 0.03, 0, 6.3); X.add.fill(); setE(tf); X.emit.fillStyle = `rgba(255,120,50,${0.6 * a})`; X.emit.beginPath(); X.emit.arc(ex, ey, 0.02, 0, 6.3); X.emit.fill(); X.add.globalCompositeOperation = 'source-over'; }
  }
  if (!['6.06', '6.07'].includes(c.sid)) cables(c);
  drawRain(c, t);
  const u = uniformsFor(c, t);
  Object.assign(u, motion(c, cp));
  gl.frame(C, u);
}
window.render = t => renderAbs(RANGE[0] + t);
window.renderAbs = renderAbs;

// ================================================================== readable text (readcheck) and sound cues
const READ = {      // shots where a sign is meant to be read: id -> text ids
  '1.09': ['fajr'], '2.02': ['dhuhr'], '2.09': ['asr'], '2.16': ['maghrib'], '2.22': ['later'], '2.23': ['later', 'open24', 'next'], '3.01': ['later', 'open24', 'next'],
  '5.07': ['isha'], '3.10': ['next'], '6.05': ['fajr'], '6.06': ['fajr'], '6.07': ['title'],
};
const NAMEC = { isha: 'isha.name', fajr: 'fajr.name', dhuhr: 'dhuhr.name', asr: 'asr.name', maghrib: 'maghrib.name', later: 'later', open24: 'open24', next: 'next', title: 'title.3' };
function textsAbs(T) {
  const c = cam(T), t = worldT(T), out = [];
  const tf = tfStreet(c, 0.05); if (!tf) return out;
  const s = shotAt(T), want = READ[s.id] || [];
  for (const sg of ST.signs) {
    if (!sg.name) continue;
    const lit = dt => (circuit(NAMEC[sg.id] || sg.id, t - dt, sg.tubes[0]).p ?? 0) >= 0.5;
    if (!(lit(0) && lit(0.1))) continue;
    const [x0, y0, x1, y1] = sg.name.bb, a = proj(tf, x0, y1), b2 = proj(tf, x1, y0);
    if (b2[0] < 0 || a[0] > W || b2[1] < 0 || a[1] > H) continue;
    out.push({ id: sg.id, text: sg.name.text, x0: a[0], y0: a[1], x1: b2[0], y1: b2[1], ...(want.includes(sg.id) ? {} : { pass: true }) });
  }
  if (clockPower(t) > 0.5) { const cb = clockTubes(clockStr(t)).bb, a = proj(tf, cb[0], cb[3]), b2 = proj(tf, cb[2], cb[1]); if (b2[0] > 0 && a[0] < W && b2[1] > 0 && a[1] < H) out.push({ id: 'clock', text: clockStr(t), x0: a[0], y0: a[1], x1: b2[0], y1: b2[1], pass: true }); }
  return out;
}
window.TEXTS = t => textsAbs(RANGE[0] + t).map(o => ({ ...o, x0: clamp(o.x0, -1e4, 1e4), x1: clamp(o.x1, -1e4, 1e4) }));

function evList() {
  const ev = [];
  const panAt = (t, x, y = 2) => { const c = cam(t), tf = tfStreet(c, 0.05); return tf ? clamp((proj(tf, x, y)[0] / W) * 2 - 1, -1, 1) : 0; };
  const visAt = (t, x, y) => { const c = cam(t), tf = tfStreet(c, 0.05); if (!tf) return false; const [sx, sy] = proj(tf, x, y); return sx > -200 && sx < W + 200 && sy > -200 && sy < H + 200; };
  // strikes and offs of every sign circuit (sampled on the frame grid)
  const circs = new Map(); for (const tb of ST.all) if (!circs.has(tb.circ)) circs.set(tb.circ, tb);
  circs.set('clock', SG.clock);
  for (const [name, tb] of circs) {
    if (/^(next\.ar|next\.head|work\.key|work\.steam|couch\.px|phone\.arc)/.test(name)) continue;
    const cx = tb.bb ? (tb.bb[0] + tb.bb[2]) / 2 : (POS.clock.x0 + POS.clock.x1) / 2, cy = tb.bb ? (tb.bb[1] + tb.bb[3]) / 2 : 3.5;
    let lit = false, dark = 0;
    for (let f = 0; f <= Math.round(FILM_DUR * 30); f++) {
      const t = f / 30, p = name === 'clock' ? clockPower(t) : (circuit(name, t, tb).p ?? 0);
      if (!lit && p >= 0.3) { ev.push({ t: +t.toFixed(3), type: 'strike', circ: name, gas: tb.gas || 'neon', pan: panAt(t, cx, cy), seen: visAt(t, cx, cy) }); lit = true; dark = 0; }
      else if (lit) { dark = p < 0.05 ? dark + 1 : 0; if (dark >= 6) { const t0 = t - 5 / 30; ev.push({ t: +t0.toFixed(3), type: 'off', circ: name, pan: panAt(t0, cx, cy), seen: visAt(t0, cx, cy) }); lit = false; } }
    }
  }
  // clock flips (relay clack)
  let ps = clockStr(0); for (let f = 1; f <= Math.round(FILM_DUR * 30); f++) { const t = f / 30, s = clockStr(t); if (s !== ps) ev.push({ t, type: 'flip', from: ps, to: s }); ps = s; }
  // the hero: every pose switch is a relay click; runs are wet footsteps; landings thump
  HK.forEach((k, i) => {
    if (!k.mv || i === 0) return;
    const pan = panAt(k.t, k.x, k.y + 0.5);
    if (k.run) ev.push({ t: k.t, type: k.foot ? 'foot' : 'stride', pan, wet: true });
    else if (k.step) ev.push({ t: k.t, type: 'step', pan, wet: k.t >= K.night });
    else ev.push({ t: k.t, type: k.big ? 'takbir' : k.land ? 'land' : 'pose', pose: k.pose, pan });
  });
  const add = (t, type, o = {}) => ev.push({ t, type, ...o });
  add(K.alarm0, 'buzz', { dur: K.slam - K.alarm0, rate: 16 }); add(K.slam, 'slam'); add(b(5, 3.5), 'blip'); add(K.ring0, 'ring', { dur: b(9, 1) - K.ring0 });
  add(b(20, 2), 'buzz', { dur: E8, rate: 16 }); add(K.minute2, 'buzz', { dur: K.off2 - K.minute2, rate: 16, soft: 1 }); add(K.off2, 'click', { soft: 1 });
  add(K.crack, 'crack', { pan: panAt(K.crack, CRACKP[0], CRACKP[1]) });
  for (let k = 0; k < 5; k++) add(K.sunSink0 + k * (K.sunSink1 - K.sunSink0) / 5, 'level', { i: k });
  add(b(6), 'steam', { dur: BEAT }); add(b(5, 3), 'keys', { dur: E8 }); add(b(8, 3), 'pixels', { dur: E8 });
  add(K.fajrClose0, 'drain', { dur: K.fajrClose1 - K.fajrClose0, door: 'fajr' }); add(K.dhuhrClose0, 'drain', { dur: K.dhuhrClose1 - K.dhuhrClose0, door: 'dhuhr' });
  add(b(13, 3) + 0.3, 'chaser', { dur: K.cityOff[0] - b(13, 3) - 0.3 });
  add(K.rainIn, 'rain'); add(K.stop, 'hush', { dur: BAR }); add(K.hush, 'hush', { dur: BEAT });
  add(b(25, 2), 'water', { dur: K.refill - b(25, 2) }); add(K.refill, 'refill', { dur: K.alive - K.refill }); add(K.alive, 'run_light', { dur: K.hush - K.alive });
  for (let j = 0; j < 6; j++) add(K.wudu + (j + hsh(j * 3.3)) * E16 * 1.5, 'drop', { i: j });
  add(K.sujud + 0.03, 'plop'); add(K.rainStop, 'rainstop'); add(K.dawn, 'dawn');
  add(SHOT['1.01'].t0 + 0.12, 'drop', { i: 9, big: 1 });
  // cuts (a soft tick of the editing), the whip pan
  for (const s of SHOTS) { if (s.frags) for (const f of s.frags) add(f.t0, 'cut', { shot: s.id, frag: 1 }); else add(s.t0, 'cut', { shot: s.id }); }
  add(SHOT['3.03'].t0 + 0.06, 'whip', { dur: 0.32 });
  return ev.sort((a, z) => a.t - z.t);
}
const EVALL = evList();
window.EV_ALL = EVALL;
window.EV = EVALL.filter(e => e.t >= RANGE[0] && e.t < RANGE[1]).map(e => ({ ...e, t: +(e.t - RANGE[0]).toFixed(4) }));
window.SHOTS = SHOTS.map(({ id, scene, t0, t1, what }) => ({ id, scene, t0, t1, what }));
window.HEROKEYS = HK.map(k => ({ t: k.t, pose: k.pose }));
render(0);
window.READY = true;
