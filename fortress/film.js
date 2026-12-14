// FORTRESS — a 5-minute music-locked montage in palette-knife oil. No words.
// The edit is generated from a seeded shot list on the beat grid (96 bpm); the stakes rise act by act.
import { Impasto, Strokes, hex, LINE, DAB, KNIFE } from './engine/impasto.js';
import { buildAll, SPOTS, W, H, RED } from './scenes.js';

export const BPM = 96, B = 60 / BPM, DUR = 300;
export const ACT = { a2: 36, a3: 84, a4: 144, a5: 192, drop: 264, key: 267.5, scrape: 290 };
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lerp = (a, b, k) => a + (b - a) * k;
const ss = k => { k = clamp(k); return k * k * (3 - 2 * k); };
let seedv = 7; const rnd = () => { seedv = (seedv * 16807) % 2147483647; return (seedv - 1) / 2147483646; };
const pick = (pool, prev) => { let k, n = 0; do { const tot = pool.reduce((s, p) => s + p[1], 0); let r = rnd() * tot; k = pool.find(p => (r -= p[1]) < 0)[0]; } while (k === prev && ++n < 8); return k; };

// ---------- the edit ----------
function framing(plate, cls) {
  const sp = SPOTS[plate], s = sp[Math.floor(rnd() * sp.length)];
  let z = cls === 0 ? 1 + rnd() * .1 : cls === 1 ? lerp(1.25, 1.7, rnd()) : lerp(Math.min(1.8, s[2]), s[2], rnd());
  const rot = z > 1.2 && rnd() < .35 ? (rnd() - .5) * .14 : 0;
  const k = cls === 0 ? .25 : 1, x = lerp(W / 2, s[0], k), y = lerp(H / 2, s[1], k);
  const push = (rnd() < .5 ? 1 : -1) * (.03 + rnd() * .07), drift = (rnd() - .5) * 60;
  return { plate, x, y, z, rot, push, drift };
}
function buildEdit() {
  const S = []; let t = 0, prev = '', n = 0;
  const add = (t0, d, plate, cls, extra = {}) => { S.push({ t0, d, ...framing(plate, cls), ...extra }); prev = plate; };
  // act 1: the title is laid on a bare canvas, then the street; cuts every 2 beats
  add(0, 4 * B, 'boots', 1, { appear: 0, push: .02 });
  add(4 * B, 8 * B, 'title', 0, { appear: 4 * B + .1, push: .04, rot: 0, z: 1.02, x: 960, y: 560 });
  t = 12 * B;
  while (t < ACT.drop - 1e-6) {
    let d, pool, cls = n % 3;
    if (t < ACT.a2) { d = 2 * B; pool = [['boots', 3], ['street', 3], [t < 20 ? 'clubOn' : 'clubOff', 2], ['shadow', 2], ['coupe', .6]]; }
    else if (t < ACT.a3) { d = B; pool = [['table', 4], ['door', 3], ['coupe', 2], ['boots', 1.5], ['street', 1], ['clubOff', .6], ['shadow', 1]]; }
    else if (t < ACT.a4) { const bt = Math.round(t / B); d = bt % 4 === 3 ? B / 2 : B; pool = [['villa', 2], ['hall', 4], ['glasses', 3], ['him', 3], ['table', 1], ['coupe', 1], ['door', 1]]; if (t > 110 && bt % 8 === 0) pool = [['jacket', 1]]; }
    else if (t < ACT.a5) { d = B / 2; pool = [['heels', 3], ['gown', 3], ['faces', 3], ['eyes', 2], ['hall', 1.5], ['him', 1.5], ['glasses', 1], ['jacket', .8]]; }
    else { const bt = Math.round(t / (B / 4)); d = (bt % 16 >= 12) ? B / 4 : B / 2; pool = [['eyes', 3], ['him', 3], ['jacket', 2.5], ['rose', 3], ['faces', 2], ['heels', 1], ['gown', 1], ['hall', 1.5]]; if (t > ACT.drop - 8) { d = B / 4; pool = [['jacket', 3], ['him', 2], ['eyes', 2], ['rose', 1]]; } }
    if (t + d > ACT.drop) d = ACT.drop - t;
    add(t, d, pick(pool, prev), cls); t += d; n++;
  }
  // the twist (fixed): silence, the hand, the key, the room stands for her
  const fix = [
    [ACT.drop, 3.5, 'jacket', { x: 1100, y: 560, z: 1.7, rot: 0, push: .12, drift: 0 }],
    [ACT.key, 1.9, 'keyhand', { x: 1000, y: 490, z: 1.9, rot: 0, push: .08, drift: 0, flash: 1 }],
    [ACT.key + 1.9, 2.6, 'throne', { x: 960, y: 560, z: 1.02, rot: 0, push: .05, drift: 0 }],
    [ACT.key + 4.5, 1.25, 'eyes', { x: 960, y: 540, z: 1.25, rot: 0, push: .06, drift: 0 }],
    [ACT.key + 5.75, 1.75, 'him', { x: 960, y: 470, z: 1.9, rot: 0, push: -.1, drift: 0 }],
  ];
  for (const [t0, d, p, o] of fix) S.push({ t0, d, plate: p, ...o });
  t = ACT.key + 7.5; prev = 'him'; n = 0;
  while (t < 285 - 1e-6) { const d = Math.min(B / 2, 285 - t); add(t, d, pick([['throne', 4], ['keyhand', 2], ['eyes', 2], ['him', 2], ['rose', 2], ['faces', 1]], prev), n++ % 3); t += d; }
  S.push({ t0: 285, d: 5, plate: 'throne', x: 960, y: 520, z: 1.5, rot: 0, push: -.32, drift: 0 });
  S.push({ t0: ACT.scrape, d: DUR - ACT.scrape, plate: 'roseEnd', x: 1100, y: 530, z: 1.1, rot: 0, push: .12, drift: 0, over: 'throne', appear: ACT.scrape + .3 });
  return S;
}
export const EDIT = buildEdit();

// ---------- rendering ----------
let E, PL = {}, dyn;
const plate = (name, o) => { const p = PL[name]; const ua = o.appear === undefined ? 1 : clamp((o.t - o.appear - .45) / .5); if (ua > 0) E.under(p.tex, W, H, { ...o, alpha: ua, grey: 0 }); E.draw(p.b, { ...o, grey: 0, appDur: .14 }); };
const hash = n => { n = Math.sin(n * 127.1 + 311.7) * 43758.5453; return n - Math.floor(n); };
function rain(t, n, a) { for (let i = 0; i < n; i++) { const x = hash(i) * W, sp = 900 + hash(i + 7) * 700, y = ((hash(i + 3) * H + t * sp) % (H + 200)) - 100; dyn.push({ x, y, ang: 1.68, len: 40 + hash(i + 9) * 50, wid: 2.2, c: hex('#9aa6c8'), type: LINE, alpha: a, seed: i }); } }
function flames(t, pts, s = 1) { pts.forEach(([x, y], i) => { const f = 1 + .25 * Math.sin(t * 23 + i * 5) + .15 * Math.sin(t * 41 + i); dyn.push({ x, y: y - 14 * s * f, ang: -1.57, len: 30 * s * f, wid: 14 * s, c: hex('#ffd070'), c2: hex('#ff8a30'), type: DAB, seed: i * 3 }); }); }
const CANDLES = [[880, 540], [1040, 540], [800, 700], [1120, 700], [700, 900], [1220, 900]];
function neon(t) { // live tubes on the street sign; flicker, die at "club closes"
  if (t > 20.4) return; const on = t < 19.2 || (hash(Math.floor(t * 24)) > .5);
  if (!on) return; for (let k = 0; k < 4; k++) dyn.push({ x: 1380 + k * 60, y: 220, ang: 0, len: 46, wid: 10, c: hex('#ff4a7a'), c2: hex('#ffb0c8'), type: KNIFE, seed: k });
}

export async function setup(canvas) {
  await document.fonts.load('500 100px "Cormorant SC"');
  E = new Impasto(canvas); dyn = new Strokes(4096);
  const built = buildAll();
  for (const [k, v] of Object.entries(built)) PL[k] = { b: E.batch(v.strokes.data()), tex: E.texture(v.ref.ctx.canvas) };
  return frame;
}
const POST = { expo: 1.0, sat: 1.08, contrast: 1.08, vig: .42, spec: .3, shin: 26 };
export function frame(t) {
  let i = 0, lo = 0, hi = EDIT.length - 1; while (lo <= hi) { const m = (lo + hi) >> 1; if (EDIT[m].t0 <= t) { i = m; lo = m + 1; } else hi = m - 1; }
  const s = EDIT[i], u = clamp((t - s.t0) / s.d);
  // camera: push + drift, plus a kick shake in the last two acts
  const beatPh = ((t % B) + B) % B, shakeOn = t >= ACT.a4 && t < ACT.drop || (t > ACT.key && t < 285);
  const shk = shakeOn ? Math.exp(-beatPh * 18) * 7 : 0;
  const z = s.z * (1 + s.push * ss(u)), half = [W / 2 / z, H / 2 / z], m = Math.abs(s.rot) * 600 / z;
  const cam = { x: clamp(s.x + s.drift * u + Math.sin(t * 91) * shk, half[0] + m, W - half[0] - m), y: clamp(s.y + Math.cos(t * 77) * shk, half[1] + m, H - half[1] - m), zoom: z, rot: s.rot };
  E.begin();
  const o = { t, cam };
  if (s.over) plate(s.over, { ...o, cam: { x: 960, y: 520, zoom: 1.02 } });
  plate(s.plate, { ...o, appear: s.appear });
  dyn.clear();
  if (['street', 'boots', 'coupe'].includes(s.plate) && t < ACT.a3) rain(t, s.plate === 'boots' ? 60 : 140, .45);
  if (s.plate === 'street') neon(t);
  if (s.plate === 'boots' && t < ACT.a2 && t > 3) { const k = clamp((t - s.t0) / .5); if (k < 1) dyn.push({ x: 1360, y: lerp(-40, 720, k * k), ang: 1.57, len: 40, wid: 26, c: hex(RED), type: DAB, seed: 3 }); }
  if (s.plate === 'hall' || s.plate === 'throne') flames(t, CANDLES, 1);
  if (dyn.n) E.drawNow(dyn.data(), { t, cam, grey: 0, run: 0 });
  // post: flashes on hits; the light goes out at the end
  const post = { ...POST };
  if (s.flash) post.expo = 1 + 1.4 * Math.exp(-(t - s.t0) * 6);
  else if (t >= ACT.a4 && t < ACT.drop && Math.round(s.t0 / B) % 8 === 0 && Math.abs(s.t0 / B - Math.round(s.t0 / B)) < .01) post.expo = 1 + .6 * Math.exp(-(t - s.t0) * 10);
  if (t >= ACT.drop && t < ACT.key) post.sat = .55;               // the silence drains the colour
  if (t > 296) post.expo = 1 - .9 * ss((t - 296) / 3.6);
  E.finish(post);
}
// cuts as sound events (for the mix): each cut is a hit; the twist and the scrape are named
export function events() {
  const ev = EDIT.map(s => ({ t: +s.t0.toFixed(4), type: 'cut', plate: s.plate, d: s.d }));
  ev.push({ t: ACT.drop, type: 'drop' }, { t: ACT.key, type: 'key' }, { t: ACT.scrape + .3, type: 'scrape' }, { t: 0.05, type: 'scrape' }, { t: 4 * B + .1, type: 'scrape' });
  return ev;
}
export const PLATES = () => Object.keys(PL);
export function platePreview(i) { const k = Object.keys(PL)[i % Object.keys(PL).length]; E.begin(); plate(k, { t: 0, cam: { x: 960, y: 540, zoom: 1 } }); E.finish(POST); }
