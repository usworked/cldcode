// A River at the Door: director's timeline. Every frame is repainted from knife strokes.
import { Impasto, Strokes, hex, shade, mixc, KNIFE, BRUSH, DAB, LINE, F as SF, S as SO } from './engine/impasto.js';
import { T, DUR, LINES, CITES, GREY, G132, beat, rampBeats, SHOTS } from './timeline.js';
import * as Hm from './scenes/home.js';
import * as Wd from './scenes/world.js';
import { man, person, POSE, gait, mixPose, track, joints } from './scenes/figure.js';
import { clamp, lerp, ss, seg, eo, eio, back, hash } from './scenes/common.js';

const W = 1920, H = 1080, NEVER = 1e6, PI = Math.PI;
const mul = (A, B) => [A[0] * B[0] + A[2] * B[1], A[1] * B[0] + A[3] * B[1], A[0] * B[2] + A[2] * B[3], A[1] * B[2] + A[3] * B[3], A[0] * B[4] + A[2] * B[5] + A[4], A[1] * B[4] + A[3] * B[5] + A[5]];
const TR = (x, y) => [1, 0, 0, 1, x, y], SC = (s, s2 = s) => [s, 0, 0, s2, 0, 0], RO = a => [Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0];
const key = (t, ks) => { if (t <= ks[0][0]) return ks[0][1]; for (let i = 0; i < ks.length - 1; i++) { const [t0, v0] = ks[i], [t1, v1, e] = ks[i + 1]; if (t < t1) { const k = (e || eio)((t - t0) / (t1 - t0)); return Array.isArray(v0) ? v0.map((v, j) => lerp(v, v1[j], k)) : lerp(v0, v1, k); } } return ks[ks.length - 1][1]; };
const lin1 = x => x;
const shake = (t, t0, a) => t < t0 ? 0 : a * Math.exp(-(t - t0) * 9) * Math.sin((t - t0) * 70);
const scr = (cam, x, y) => [(x - cam.x) * cam.zoom + W / 2, (y - cam.y) * cam.zoom + H / 2];

// ---------------------------------------------------------------- plates (built lazily, deterministic)
const BUILD = {
  phone: () => Hm.buildPhone('night'), phoneDay: () => Hm.buildPhone('day'), dawn: () => Hm.buildRoom('dawn'), night: () => Hm.buildRoom('night'),
  mat: Hm.buildMatFlat, roll: Hm.buildMatRolled, tap: Hm.buildTap, sink: Hm.buildSink, hands: Hm.buildHands, title: Hm.buildTitle,
  street: Wd.buildStreet, train: Wd.buildTrain, office: Wd.buildOffice, floor: Wd.buildFloor, d1: Wd.buildDoorOffice, d2: Wd.buildDoorLift, d3: Wd.buildDoorTrain,
  face: Wd.buildFace, sky: Wd.buildRoofSky, roof: Wd.buildRoofCity, river: Wd.buildRiver, city: Wd.buildCity,
};
let E, dyn, CACHE = {}, DOM = {}, SUBS = [], TA = 1;   // TA: fade-in of live strokes while a shot is being painted over the last
function PL(name) {
  if (CACHE[name]) return CACHE[name];
  const p = BUILD[name](), d = p.strokes.data();
  // any plate without a baked sweep gets a left-to-right knife sweep for paint-over transitions
  let any = false; for (let i = 0; i < p.strokes.n; i++) if (d[i * SF + SO.app]) { any = true; break; }
  if (!any) for (let i = 0; i < p.strokes.n; i++) d[i * SF + SO.app] = d[i * SF + SO.x] / p.w * .45;
  return (CACHE[name] = { b: E.batch(d), tex: E.texture(p.ref.ctx.canvas), w: p.w, h: p.h });
}
function plate(name, o) {
  if (o.reveal === undefined && o.grey > 0) o = { ...o, reveal: NEVER };   // grey means grey: no colour sweep unless asked
  const pl = PL(name), M = o.M || [1, 0, 0, 1, 0, 0], d = o.appDur ?? .6;
  const inTrans = o.appear !== undefined && o.t < o.appear + d + .2;
  const ua = o.appear === undefined ? 1 : seg(o.t, o.appear + d * .5, o.appear + d);
  if (o.appear === undefined && TA < 1) o = { ...o, alpha: (o.alpha ?? 1) * TA };
  if (!o.noUnder && ua > 0) E.under(pl.tex, pl.w, pl.h, { ...o, M, alpha: (o.alpha ?? 1) * ua });
  E.draw(pl.b, { ...o, M, appear: inTrans ? o.appear : -1e6, appDur: .14 });
}
const flush = o => { if (o.reveal === undefined && o.grey > 0) o = { ...o, reveal: NEVER }; if (TA < 1) o = { ...o, alpha: (o.alpha ?? 1) * TA }; if (dyn.n && TA > 0) E.drawNow(dyn.data(), o); dyn.clear(); };
const inside = (cam, pw, ph) => { const hw = W / 2 / cam.zoom, hh = H / 2 / cam.zoom; return { ...cam, x: clamp(cam.x, hw, pw - hw), y: clamp(cam.y, hh, ph - hh) }; };

// ---------------------------------------------------------------- live paint helpers
function lightBeam(out, a, b, wid, col, alpha, seed, n = 6) {   // a shaft of light laid as long translucent knife strokes
  for (let i = 0; i < n; i++) { const u = (i + .5) / n - .5, nx = -(b[1] - a[1]), ny = b[0] - a[0], L = Math.hypot(nx, ny); out.push({ x: (a[0] + b[0]) / 2 + nx / L * u * wid, y: (a[1] + b[1]) / 2 + ny / L * u * wid, ang: Math.atan2(b[1] - a[1], b[0] - a[0]), len: Math.hypot(b[0] - a[0], b[1] - a[1]), wid: wid / n * 1.6, c: hex(col), c2: shade(hex(col), 1.06), seed: seed + i, type: KNIFE, alpha, hgt: .3 }); }
}
function patch(out, quad, col, alpha, seed, k = 1, arch = true) {   // a light patch on a floor: many translucent knife strokes filling a quad [far0, far1, near1, near0]
  const [a, b, c, d] = quad, rows = 10, cols = 7;
  for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) {
    const v = (r + .5) / rows, u = (q + .5) / cols;
    if (arch && v < .26) { const du = Math.abs(u - .5) * 2, lim = Math.sqrt(Math.max(0, 1 - Math.pow(1 - v / .26, 2))); if (du > lim * 1.02) continue; }
    const top = [lerp(a[0], b[0], u), lerp(a[1], b[1], u)], bot = [lerp(d[0], c[0], u), lerp(d[1], c[1], u)];
    const p = [lerp(top[0], bot[0], v), lerp(top[1], bot[1], v)], cw = Math.hypot(b[0] - a[0], b[1] - a[1]) / cols, ch = Math.hypot(bot[0] - top[0], bot[1] - top[1]) / rows;
    if (seg(k, 0, 1) < hash(seed + r * 13 + q * 7) * .999) continue;
    const edge = Math.min(u, 1 - u, v * 1.5, 1 - v) * 2;
    out.push({ x: p[0], y: p[1], ang: Math.atan2(b[1] - a[1], b[0] - a[0]) + (hash(seed + r * 7 + q) - .5) * .25, len: cw * 2.1, wid: ch * 1.5, c: hex(col), c2: mixc(hex(col), [1, .98, .9], .3), seed: seed + r * 11 + q, type: KNIFE, alpha: alpha * (.55 + .45 * clamp(edge * 3)), hgt: .35 });
  }
}
const drizzle = (out, t, n, seed, alpha = .3) => { for (let i = 0; i < n; i++) { const ph = (t * (1.4 + hash(i + seed) * .5) + hash(i * 3.3 + seed)) % 1; out.push({ x: hash(i * 7.1 + seed) * (W + 200) - 100 - ph * 120, y: ph * (H + 200) - 100, ang: 1.75, len: 40 + hash(i) * 40, wid: 2.2, c: [.82, .84, .88], seed: i + seed, type: LINE, alpha: alpha * (.5 + hash(i * 1.9) * .5), hgt: .2 }); } };

// ---------------------------------------------------------------- DOM: subtitles, citations, phone screen text
function el(css, html = '') { const d = document.createElement('div'); d.style.cssText = css; d.innerHTML = html; document.body.appendChild(d); return d; }
function setupDom() {
  DOM.subw = el('position:fixed;left:120px;right:120px;bottom:50px;text-align:center;opacity:0');
  DOM.sub = document.createElement('span'); DOM.subw.appendChild(DOM.sub);
  DOM.sub.style.cssText = 'display:inline-block;text-wrap:balance;max-width:1500px;padding:4px 26px 8px;border-radius:14px;background:rgba(14,11,9,.46);box-shadow:0 0 26px 14px rgba(14,11,9,.46);font:600 48px/1.22 "Cormorant Garamond",serif;color:#f8eed8;text-shadow:0 2px 6px rgba(0,0,0,.7)';
  DOM.cite = el('position:fixed;right:58px;top:46px;padding:2px 16px 6px;border-radius:10px;background:rgba(14,11,9,.42);box-shadow:0 0 20px 10px rgba(14,11,9,.42);font:italic 600 34px "Cormorant Garamond",serif;color:#f4e8cc;letter-spacing:.03em;opacity:0');
  DOM.phone = el('position:fixed;left:0;top:0;transform-origin:0 0;opacity:0;color:#18203a;font-family:"Cormorant Garamond",serif;text-align:center');
  DOM.phone.innerHTML = `<div id="pclock" style="position:absolute;left:-160px;top:-322px;width:320px;font-weight:600;font-size:124px;line-height:1">6:08</div>
    <div id="pname" style="position:absolute;left:-160px;top:-170px;width:320px;font-weight:700;font-size:56px;line-height:1">Fajr</div>
    <div id="pnote" style="position:absolute;left:-160px;top:-104px;width:320px;font-weight:600;font-size:31px;line-height:1.1">ends at sunrise, 6:12</div>
    <div id="pb1" style="position:absolute;left:-128px;top:136px;width:256px;font-weight:700;font-size:40px;line-height:50px;color:#f4f2ee">Snooze</div>
    <div id="pb2" style="position:absolute;left:-128px;top:248px;width:256px;font-weight:700;font-size:40px;line-height:50px;color:#2a1c08">Stop</div>`;
}
const subAt = t => { for (const s of SUBS) if (t >= s.t0 && t < s.t1) return s; return null; };

// ---------------------------------------------------------------- shots
const ROOM_WIDE = { x: 1150, y: 640, zoom: .885 };
const LOOK = {
  black: { expo: 0 },
  card: { light: [-.7, -.55, .45], norm: 4.2, amb: .78, dif: .36, spec: .22, expo: 1.02, vig: .3, lightCol: [1, .94, .84], ground: [0, 0, 0], weave: 0 },
  night: { light: [-.45, -.6, .72], amb: .8, dif: .3, spec: .14, expo: .98, contrast: 1.05, vig: .36, lightCol: [.85, .9, 1], weave: .08 },
  phone: { light: [-.4, -.65, .7], amb: .82, dif: .3, spec: .2, expo: 1.0, contrast: 1.06, vig: .42, lightCol: [.9, .95, 1] },
  dawn: { light: [.6, -.45, .68], amb: .82, dif: .3, spec: .16, expo: 1.03, sat: 1.04, contrast: 1.03, vig: .26, lightCol: [1, .92, .8] },
  day: { light: [-.5, -.6, .7], amb: .82, dif: .28, spec: .15, expo: 1.02, contrast: 1.03, vig: .24, lightCol: [.96, .97, 1] },
  dusk: { light: [.75, -.3, .6], amb: .8, dif: .32, spec: .2, expo: 1.02, sat: 1.05, contrast: 1.05, vig: .3, lightCol: [1, .82, .68] },
  warm: { light: [-.4, -.6, .72], amb: .82, dif: .3, spec: .18, expo: 1.03, sat: 1.04, contrast: 1.03, vig: .25, lightCol: [1, .93, .82] },
};

// 1 · hook: the phone in the dark, the thumb hovers, SNOOZE
const THUMB = [[0.8, [210, 380, 0]], [1.6, [22, 262, 1]], [2.6, [14, 270, 1]], [3.3, [8, 170, 1.05]], [3.55, [10, 160, 1.4]], [4.05, [6, 158, 1.25]], [4.2, [2, 162, 0]]];
function shotPhone(t, tr) {
  const late = t >= T.late, name = late ? 'phoneDay' : 'phone';
  const z = late ? lerp(1.12, 1.18, seg(t, T.late, T.bolt)) : lerp(1.0, 1.2, eio(seg(t, T.phoneIn, T.snooze)));
  const cam = { x: Hm.PH.cx + (late ? 0 : 20 - 40 * seg(t, 0, 4.2)), y: Hm.PH.cy + 10, zoom: z };
  plate(name, { t, cam, grey: 0, ...tr });
  // dawn: a sliver of gold at the blind's edge, widening
  if (!late) { const k = seg(t, .8, 4.2); lightBeam(dyn, [-100, 210], [1100, -60], 14 + k * 26, '#f2b454', .25 + k * .45, 500, 3); flush({ t, cam, grey: 0, run: .5 }); }
  else { lightBeam(dyn, [-100, 300], [1500, -80], 220, '#f6e2b8', .35, 510, 6); flush({ t, cam, grey: 0, run: .5 }); }
  // the thumb: shadow, then thumb + nail
  if (!late) {
    const [tx, ty, lift] = key(t, THUMB.map(([a, b]) => [a, b]));
    const tremble = (t > 1.6 && t < 4.0) ? Math.sin(t * 31) * 2.5 + Math.sin(t * 17) * 2 : 0;
    const tip = Hm.phonePt(tx + tremble, ty), base = Hm.phonePt(330, 520), sh = Hm.phonePt(tx + 26 + lift * 34, ty + 22 + lift * 30);
    dyn.push({ x: sh[0], y: sh[1], ang: Math.atan2(tip[1] - base[1], tip[0] - base[0]), len: 120, wid: 92, c: [.05, .06, .1], seed: 1, type: DAB, alpha: .38 - lift * .1, hgt: .1 });
    const ang = Math.atan2(tip[1] - base[1], tip[0] - base[0]), L = Math.hypot(tip[0] - base[0], tip[1] - base[1]), s2 = 1 + lift * .06;
    const at = u => [base[0] + (tip[0] - base[0]) * u, base[1] + (tip[1] - base[1]) * u];
    // thumb: a broad base narrowing to a rounded pad, a knuckle crease, a pale nail
    const m = at(.42); dyn.push({ x: m[0], y: m[1], ang, len: L * .95, wid: 132 * s2, c: hex('#5a4038'), c2: hex('#6e5a64'), seed: 2, type: KNIFE, taper: -.32, alpha: 1, hgt: 1.1, bend: .08 });
    const k1 = at(.62); dyn.push({ x: k1[0], y: k1[1], ang: ang + PI / 2, len: 70 * s2, wid: 12, c: hex('#3a2826'), seed: 4, type: KNIFE, alpha: .55 });
    const pd = at(.86); dyn.push({ x: pd[0], y: pd[1], ang, len: 150 * s2, wid: 104 * s2, c: hex('#5e4640'), c2: hex('#7c6e7c'), seed: 5, type: DAB, alpha: 1, hgt: 1.2 });
    const nl = at(.93); dyn.push({ x: nl[0], y: nl[1], ang, len: 66 * s2, wid: 54 * s2, c: hex('#b4aebe'), c2: hex('#948ea0'), seed: 3, type: DAB, alpha: .95, hgt: 1.3 });
    flush({ t, cam, grey: 0, run: 0, alpha: seg(t, T.phoneIn + .3, T.phoneIn + .5) });
  }
  return cam;
}
function phoneDom(t, cam, vis, late) {
  if (!vis) { DOM.phone.style.opacity = 0; return; }
  const p = Hm.phonePt(0, 0), [sx, sy] = scr(cam, p[0], p[1]);
  DOM.phone.style.transform = `translate(${sx}px,${sy}px) rotate(${Hm.PH.rot}rad) scale(${cam.zoom})`;
  DOM.phone.style.opacity = String(vis);
  document.getElementById('pclock').textContent = late ? '7:41' : '6:08';
  for (const id of ['pname', 'pnote', 'pb1', 'pb2']) document.getElementById(id).style.display = late ? 'none' : 'block';
  document.getElementById('pb1').style.color = t > T.snooze - .02 ? '#ffffff' : '#f4f2ee';
}

// 2 · dawn wide: he sleeps through the sunrise; the title is laid in, then taken by the light
function sleeper(t, o, rise = 0, lookCols = 'sleep') {
  const p = mixPose(POSE.lie, { ...POSE.lie, tor: .12, nk: .18, thL: PI / 2 - .05, thR: PI / 2 - .08, uaL: .1, faL: .6, uaR: .2, faR: .7, lid: 0 }, rise);
  man(dyn, 560, 915, Hm.RM.H, p, { look: lookCols, f: 1, seed: 11, rev: 0 });
  flush({ ...o, run: 0 });
  // the duvet over his legs (and over his body while he sleeps)
  const cover = lerp(1, .25, rise);
  for (let i = 0; i < 9; i++) { const u = i / 8, x = lerp(lerp(370, 640, 1 - cover), 1010, u), top = 770 - Math.sin(u * PI) * 26 * cover - 30 * (1 - u) * cover; dyn.push({ x, y: (top + 880) / 2, ang: PI / 2 + (hash(i) - .5) * .2, len: 880 - top + 10, wid: 92, c: hex('#7a8cac'), c2: hex('#5a6c8e'), seed: 40 + i, type: KNIFE, alpha: 1, hgt: .9 }); }
  flush({ ...o, run: .2 });
}
function shotDawn(t, tr) {
  const cam = { ...ROOM_WIDE };
  plate('dawn', { t, cam, grey: 0, ...tr });
  sleeper(t, { t, cam, grey: 0 });
  // the sun crests the roofs; its light is laid in stroke by stroke across the room
  const k = seg(t, T.sunCrest, T.sunCrest + 3.5);
  dyn.push({ x: 1590, y: lerp(660, 612, eo(seg(t, T.sunCrest - .5, T.late))), ang: 0, len: 58, wid: 58, c: hex('#fff2c8'), c2: hex('#ffd880'), seed: 7, type: DAB, alpha: seg(t, T.sunCrest - .5, T.sunCrest + .3), hgt: 1.3 });
  if (k > 0) { lightBeam(dyn, [1420, 300], [520, 840], 300 * eo(k), '#f8d488', .16 * eo(k), 600, 5); patch(dyn, [[520, 770], [920, 770], [900, 850], [470, 850]], '#f6c870', .34, 620, k, false); patch(dyn, [[1260, 915], [1620, 915], [1500, 1190], [1000, 1190]], '#f4c060', .28, 640, seg(k, .2, 1), false); }
  flush({ t, cam, grey: 0, run: .4 });
  return cam;
}
// title card on black: laid in with the knife (the dawn is painted over it; at the end it stays to the last frame)
function shotTitle(t, tr) {
  const t0 = t < 100 ? T.title : T.endTitle;
  plate('title', { t, cam: { x: W / 2, y: H / 2, zoom: 1 }, M: TR(110, 380), grey: 0, appear: t0, appDur: 1.1, noUnder: true });
  return null;
}

// 3 · he bolts upright
function shotBolt(t, tr) {
  const cam = { x: 640, y: 700, zoom: 1.65 + shake(t, T.bolt + .22, .03) };
  plate('dawn', { t, cam, grey: .2, ...tr });
  const r = clamp(back(seg(t, T.bolt + .02, T.bolt + .32), 1.4));
  sleeper(t, { t, cam, grey: .2 }, r, 'sleep');
  lightBeam(dyn, [1100, 300], [300, 900], 500, '#f6e2b8', .16, 700, 4); flush({ t, cam, grey: 0 });
  return cam;
}

// 4 · the street: he runs, right to left, through a grey morning
const RUN = { x0: 4300, x1: 520, t0: T.street - .2, t1: T.train + .2 };
const runX = t => lerp(RUN.x0, RUN.x1, seg(t, RUN.t0, RUN.t1));
const RUN_CYC = 1.45;    // strides per second
const WALKERS = [[4500, -1, 110, 1, 0], [3900, 1, 125, 2, 1], [3350, -1, 115, 3, 0], [2800, 1, 130, 4, 1], [2250, -1, 120, 5, 0], [1700, 1, 120, 6, 1], [1150, -1, 110, 7, 0], [600, 1, 125, 8, 1], [3600, 1, 100, 9, 2], [1900, -1, 105, 10, 2]];
const COATS = [['#3a3a44', '#4c4c58'], ['#2e3440', '#404a58'], ['#4a3e3a', '#5e4e48'], ['#30343a', '#444a52'], ['#3e3a46', '#524c5c'], ['#44403a', '#58524a']];
function shotStreet(t, tr) {
  const hx = runX(t);
  const cam = inside({ x: hx - 260, y: 560, zoom: 1.0 }, Wd.ST.w, Wd.ST.h);
  const o = { t, cam, grey: GREY.morning };
  plate('street', { ...o, ...tr });
  // commuters (one slightly behind him, the rest crossing)
  const walker = (x0, f, sp, s, depth) => {
    const x = x0 + f * sp * (t - T.street), sc = [.86, .9, 1.12][depth], hh = (440 + hash(s) * 40) * sc, y = Wd.ST.ground + [-70, -50, 60][depth];
    if (Math.abs(x - cam.x) > 1300) return;
    const c = COATS[s % COATS.length];
    person(dyn, x, y, hh, gait((t - T.street) * 2 * PI * .9 + s, 0), { f, seed: 300 + s * 13, cols: { top: c[0], top2: c[1], shirt: '#8a8a90', legs: '#22242a', feet: '#141416', sole: '#141416' }, hair: s % 3 === 0 ? 'scarf' : s % 3 === 1 ? 'cap' : 'short', scarf: '#4a4a5a', beard: s % 2 === 0, skin: s % 4 === 1 ? { skin: '#d8b090', skinL: '#e8c4a4', skinD: '#a88468' } : s % 4 === 2 ? { skin: '#6a4430', skinL: '#84583e', skinD: '#4a2e20' } : undefined });
  };
  for (const w of WALKERS) if (w[4] < 2) walker(...w);
  flush({ ...o, run: .2 });
  man(dyn, hx, Wd.ST.ground, Wd.ST.H, gait((t - RUN.t0) * 2 * PI * RUN_CYC, 1), { look: 'day', f: -1, seed: 21 });
  flush({ ...o, run: 0 });
  for (const w of WALKERS) if (w[4] === 2) walker(...w);
  flush({ ...o, run: .2 });
  drizzle(dyn, t, 120, 1, .28); flush({ t, grey: 0, hgt: .3 });
  return cam;
}

// 5 · the train: stillness inside motion; push in on his face
const TRAIN_X = 1230;
function shotTrain(t, tr) {
  const sway = Math.sin(t * 1.7) * 5 + Math.sin(t * 3.1) * 2;
  const z = key(t, [[T.train, 1.0], [T.train + 7, 1.06, lin1], [T.office - .6, 1.85]]);
  const hy = Wd.TR.ground - .52 * Wd.TR.H - .37 * Wd.TR.H;
  const cam = inside({ x: lerp(1200, TRAIN_X + 60, seg(z, 1.0, 1.85)), y: lerp(560, hy + 60, seg(z, 1.0, 1.85)) + sway, zoom: z, rot: Math.sin(t * 1.1) * .004 }, Wd.TR.w, Wd.TR.h);
  const o = { t, cam, grey: GREY.morning };
  plate('train', { ...o, ...tr });
  // the tunnel outside: warm lamps streaking past each window
  for (let w = 0; w < 4; w++) for (let i = 0; i < 4; i++) { const ph = (t * 1.9 + hash(i * 3 + w) + i * .25) % 1, x = 90 + w * 600 + 460 - ph * 460, y = 300 + hash(i * 7 + w) * 220; dyn.push({ x, y, ang: 0, len: 140, wid: 10, c: hex('#f0c070'), seed: w * 10 + i, type: BRUSH, alpha: Math.sin(ph * PI) * .8, hgt: .2 }); }
  flush({ ...o, grey: 0 });
  // passengers: seated with phones, two standing
  const seatY = 846 + Wd.TR.H * .26;
  for (const [x, f, s] of [[360, 1, 1], [700, -1, 2], [1900, 1, 3], [2180, -1, 4]]) person(dyn, x, seatY, Wd.TR.H, { ...POSE.desk, nk: .5, uaL: .4, faL: 2.1, uaR: .45, faR: 2.2, tor: .2 + Math.sin(t * 1.7 + s) * .01 }, { f, seed: 400 + s * 11, cols: { top: COATS[s][0], top2: COATS[s][1], shirt: '#9a9aa0', legs: '#26262e', feet: '#18181c', sole: '#18181c' }, hair: s === 2 ? 'scarf' : s === 3 ? 'long' : 'short', scarf: '#5a4a52', beard: s === 4 });
  for (const [x, f, s] of [[880, 1, 5], [1640, -1, 6]]) { const J = person(dyn, x, Wd.TR.ground, Wd.TR.H * .97, { ...POSE.holdPole, tor: Math.sin(t * 1.7 + s) * .03 }, { f, seed: 450 + s * 11, cols: { top: COATS[s % 6][0], top2: COATS[s % 6][1], shirt: '#9a9aa0', legs: '#26262e', feet: '#18181c', sole: '#18181c' }, hair: s === 5 ? 'cap' : 'short' }); const h = J.aR.h; dyn.push({ x: h[0], y: (h[1] + 196) / 2, ang: PI / 2, len: h[1] - 196, wid: 10, c: hex('#3a3a40'), seed: 9 + s, type: LINE, alpha: 1 }); }
  flush({ ...o, run: .2 });
  // him, holding a strap
  const p = { ...POSE.holdPole, tor: Math.sin(t * 1.7) * .03, nk: .14 + seg(t, T.train + 9, T.train + 12) * .12, lid: t > 36 ? .55 : .2 };
  const J = man(dyn, TRAIN_X, Wd.TR.ground, Wd.TR.H, p, { look: 'day', f: 1, seed: 31, blink: (t % 4.3) < .12 ? 1 : 0 });
  const hand = J.aR.h; dyn.push({ x: hand[0], y: (hand[1] + 196) / 2, ang: PI / 2, len: hand[1] - 196, wid: 10, c: hex('#3a3a40'), seed: 9, type: LINE, alpha: 1 });
  flush({ ...o, run: 0 });
  return cam;
}

// 6 · the office: noon light lays a mat on the floor
const OFX = 1130;
function officePeople(t, lapse, o) {
  // colleagues at the far desks; in the time-lapse they flicker in and out on the beat
  const seats = [[300, 0], [700, 1], [1060, 2], [1440, 3]];
  const RB = lapse ? rampBeats() : [];
  for (const [x, s] of seats) {
    let on = true;
    if (lapse) { const n = RB.filter(b => b <= t).length; on = hash(n * 7 + s * 3) > .4; }
    if (!on) continue;
    person(dyn, x + 140, 850, 250, { ...POSE.desk, nk: .3 }, { f: s % 2 ? -1 : 1, seed: 600 + s * 9, cols: { top: COATS[s][0], top2: COATS[s][1], shirt: '#a0a0a8', legs: '#2a2a32', feet: '#1a1a1e', sole: '#1a1a1e' }, hair: s === 1 ? 'long' : 'short', beard: s === 2, detail: .2 });
  }
  flush({ ...o, run: .2 });
}
function deskPhone(t, o) {
  const buzz = t > T.buzz && t < T.buzz + 1.2, j = buzz ? Math.sin(t * 90) * 2 : 0, gl = buzz ? 1 : seg(t, T.buzz, T.buzz + .1) * (1 - seg(t, T.buzz + 2.5, T.buzz + 3));
  dyn.push({ x: Wd.OF.desk[0] + 355 + j, y: Wd.OF.deskTop - 6, ang: 0, len: 66, wid: 10, c: hex(gl > .2 ? '#d8e4f4' : '#2a2a30'), seed: 5, type: KNIFE, alpha: 1 });
  if (gl > .05) dyn.push({ x: Wd.OF.desk[0] + 355, y: Wd.OF.deskTop - 20, ang: 0, len: 120, wid: 50, c: hex('#d8e4f4'), seed: 6, type: DAB, alpha: .25 * gl, hgt: .1 });
  flush({ ...o, grey: 0 });
}
function officeClock(t, hrs, o) {
  const [cx, cy] = Wd.OF.clock;
  for (const [len, wid, a] of [[30, 7, hrs / 12 * 2 * PI], [42, 5, (hrs % 1) * 2 * PI]]) dyn.push({ x: cx + Math.sin(a) * len / 2, y: cy - Math.cos(a) * len / 2, ang: a - PI / 2, len, wid, c: hex('#1e1a1a'), seed: len, type: KNIFE, alpha: 1 });
  flush(o);
}
function officePatchDraw(k, col, alpha, o) {
  const P0 = Wd.officePatch(k);
  patch(dyn, [P0.far[0], P0.far[1], P0.near[1], P0.near[0]], col, alpha, 800, 1, true);
  flush({ ...o, grey: 0, run: .3 });
}
function shotOffice(t, tr) {
  const cam = { x: 1100, y: 640, zoom: .93 };
  const o = { t, cam, grey: GREY.noon };
  plate('office', { ...o, ...tr });
  officePatchDraw(0, '#f4c86a', .62, o);
  officeClock(t, 12.97 + (t - T.office) / 3600, o);
  officePeople(t, false, o);
  deskPhone(t, o);
  // colleague comes over and points to the meeting room
  const ck = seg(t, 43.2, 44.2), cx = lerp(1700, 1330, ck);
  if (t < T.backWide) person(dyn, cx, Wd.OF.ground, Wd.OF.H * .98, t < 44.2 ? gait((t - 43.2) * 2 * PI * 1.1, 0) : { ...POSE.stand, uaR: lerp(0, 1.4, seg(t, 44.3, 44.6)), faR: lerp(0, 1.5, seg(t, 44.3, 44.6)) }, { f: t < 44.2 ? -1 : (t > 44.9 ? 1 : -1), seed: 650, cols: { top: '#4a4a5a', top2: '#5e5e70', shirt: '#c8c8d0', legs: '#2a2a32', feet: '#1a1a1e', sole: '#1a1a1e' }, hair: 'short', beard: false });
  // him: at the desk, then up
  if (t < T.backWide) {
    const up = seg(t, T.stand - .1, T.stand + .45);
    const p = up > 0 ? mixPose(POSE.desk, POSE.stand, ss(up)) : { ...POSE.desk, nk: .18 + (t > T.buzz && t < 43 ? -.12 : 0), uaR: POSE.desk.uaR + Math.sin(t * 9) * .03 };
    man(dyn, OFX, Wd.OF.ground, Wd.OF.H, p, { look: 'day', f: up > .6 ? 1 : -1, seed: 41 });
  } else {
    // he walks into the meeting room; the door closes behind him
    const wk = seg(t, T.backWide, 51.0), x = lerp(1300, 1800, wk);
    if (t < 51.2) man(dyn, x, Wd.OF.ground, Wd.OF.H, wk < 1 ? gait((t - T.backWide) * 2 * PI * .95, 0) : POSE.stand, { look: 'day', f: 1, seed: 41, alpha: 1 - seg(t, 50.9, 51.2) });
    if (t < 50.6) person(dyn, x + 160, Wd.OF.ground, Wd.OF.H * .98, gait((t - T.backWide) * 2 * PI * .95 + 1, 0), { f: 1, seed: 650, cols: { top: '#4a4a5a', top2: '#5e5e70', shirt: '#c8c8d0', legs: '#2a2a32', feet: '#1a1a1e', sole: '#1a1a1e' }, hair: 'short', beard: false, alpha: 1 - seg(t, 50.3, 50.6) });
    // glass door sliding shut
    const dk = eio(seg(t, T.doorShut - .5, T.doorShut));
    dyn.push({ x: lerp(1960, Wd.OF.door[0] + 80, dk), y: 650, ang: PI / 2, len: 880, wid: 160, c: hex('#c8d2d6'), c2: hex('#aab6bc'), seed: 77, type: KNIFE, alpha: .55, hgt: .4 });
  }
  flush({ ...o, run: 0 });
  return cam;
}

// 7 · floor level: he stops at the edge of the light, then steps over it (planted feet, two-bone IK)
const FLR = { ground: 1150, H: 1500, p0: 900, p1: 1260 };
// foot plants: [lift time, land time, from x, to x, lift height (in H)]
const STEPS_R = [[-1, 45.2, 560, 560, 0], [45.7, 46.0, 560, 800, .08], [46.12, T.step, 800, 1360, .24], [47.12, 47.55, 1360, 2240, .1], [47.95, 48.4, 2240, 3100, .1]];
const STEPS_L = [[45.2, 45.62, 180, 840, .1], [46.62, 47.05, 840, 1760, .22], [47.55, 48.0, 1760, 2680, .1]];
function footAt(t, steps) {
  let x = steps[0][2], lift = 0, u = 0;
  for (const [t0, t1, x0, x1, h] of steps) {
    if (t >= t1) { x = x1; lift = 0; }
    else if (t >= t0) { u = (t - t0) / (t1 - t0); x = lerp(x0, x1, eio(u)); lift = h * Math.sin(PI * u); break; }
    else break;
  }
  return { x, lift, u };
}
function legIK(hip, ank, l1, l2, f) {
  const dx = ank[0] - hip[0], dy = ank[1] - hip[1], d = Math.min(Math.hypot(dx, dy), (l1 + l2) * .999);
  const base = Math.atan2(dx * f, dy);
  const a = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), b = Math.acos(clamp((l2 * l2 + d * d - l1 * l1) / (2 * l2 * d), -1, 1));
  return [base + a, base - b];
}
function shotFloor(t, tr) {
  const cam = { x: 1100, y: 900, zoom: 1.38 };
  const o = { t, cam, grey: GREY.noon };
  plate('floor', { ...o, ...tr });
  patch(dyn, [[FLR.p0, 1096], [FLR.p1, 1096], [FLR.p1 + 30, 1186], [FLR.p0 - 30, 1186]], '#f6ca6c', .66, 900, 1, true); flush({ ...o, grey: 0, run: .3 });
  const { ground: G, H: Hh } = FLR, l1 = .245 * Hh, l2 = .24 * Hh, ah = .035 * Hh;
  const R = footAt(t, STEPS_R), L = footAt(t, STEPS_L);
  const hx = (R.x + L.x) / 2 + 40, spread = Math.abs(R.x - L.x) / 2 + 40;
  const hy = G - ah - Math.sqrt(Math.max(0, Math.pow((l1 + l2) * .985, 2) - spread * spread)) + (R.lift + L.lift) * Hh * .12;
  const hip = [hx, hy];
  const [thR, shR] = legIK(hip, [R.x, G - ah - R.lift * Hh], l1, l2, 1), [thL, shL] = legIK(hip, [L.x, G - ah - L.lift * Hh], l1, l2, 1);
  const sw = Math.sin((R.x - L.x) / 600) * .35;
  const p = { ...POSE.stand, hip: [0, (hy - G) / Hh], thR, shR, thL, shL, ftR: PI / 2 + R.lift * 1.2, ftL: PI / 2 + L.lift * 1.2, tor: .05, uaR: -sw, faR: -sw + .25, uaL: sw, faL: sw + .25 };
  man(dyn, hx, G, Hh, p, { look: 'day', f: 1, seed: 51, detail: 0 });
  flush({ ...o, run: 0 });
  return cam;
}

// 8 · afternoon time-lapse: the light slides and stretches, his shadow outgrows him
function shotLapse(t, tr) {
  const k = seg(t, T.lapse, T.doors), push = eio(seg(t, T.doors - 4, T.doors));
  const cam = { x: lerp(1100, OFX - 60, push), y: lerp(640, 820, push), zoom: lerp(.93, 1.35, push) };
  const g = lerp(GREY.after0, GREY.after1, k), o = { t, cam, grey: g };
  plate('office', { ...o, ...tr });
  officePatchDraw(k, k < .5 ? '#f4c060' : '#ee9a46', lerp(.62, .7, k), o);
  // his shadow: his own figure, sheared and stretched across the floor to the right, growing as the sun sinks
  const RB0 = rampBeats(), n0 = RB0.filter(b => b <= t).length;
  const poses0 = [POSE.desk, { ...POSE.desk, tor: -.12, nk: -.1, uaR: 2.5, faR: 2.9, uaL: 2.4, faL: 2.8 }, { ...POSE.desk, nk: .45, tor: .3 }, POSE.desk, { ...POSE.desk, nk: .05, uaR: 1.2, faR: 2.6 }];
  const gy = Wd.OF.ground, dark = { top: '#1c1a1e', top2: '#1c1a1e', shirt: '#1c1a1e', legs: '#1c1a1e', feet: '#1c1a1e', sole: '#1c1a1e' };
  man(dyn, OFX, gy, Wd.OF.H, poses0[n0 % poses0.length], { f: -1, seed: 41, cols: dark, skin: { skin: '#1c1a1e', skinL: '#1c1a1e', skinD: '#1c1a1e', hair: '#1c1a1e', beard: '#1c1a1e' }, detail: 0 });
  const L = lerp(.5, 2.6, eio(k)), gx = OFX;   // height -> length along the floor to the right, body width -> depth
  flush({ ...o, M: [.25, .5, -L, -.12, gx * .75 + L * gy, gy * 1.12 - .5 * gx], alpha: .42, run: .2, grey: 0, hgt: .2 });
  officeClock(t, 13 + k * 4.6 + (t - T.lapse) * 0, o);
  officePeople(t, true, o);
  const RB = rampBeats(), n = RB.filter(b => b <= t).length;
  const poses = [POSE.desk, { ...POSE.desk, tor: -.12, nk: -.1, uaR: 2.5, faR: 2.9, uaL: 2.4, faL: 2.8 }, { ...POSE.desk, nk: .45, tor: .3 }, POSE.desk, { ...POSE.desk, nk: .05, uaR: 1.2, faR: 2.6 }];
  man(dyn, OFX, Wd.OF.ground, Wd.OF.H, poses[n % poses.length], { look: 'day', f: -1, seed: 41 });
  flush({ ...o, run: 0 });
  return cam;
}

// 9 · three doors, three slams
function shotDoor(t, tr) {
  const i = t < T.doorCut[1] ? 0 : t < T.doorCut[2] ? 1 : 2, t0 = T.doorCut[i], slam = T.slam[i];
  const cam = { x: 1000 + shake(t, slam, 14), y: 565 + shake(t, slam + .01, 8), zoom: lerp(1.0, 1.06, seg(t, t0, t0 + 1.8)) };
  const o = { t, cam, grey: GREY.after1 };
  plate(['d1', 'd2', 'd3'][i], { ...o, ...(t < t0 + .4 ? tr : {}) });
  const k = clamp(Math.pow(seg(t, t0 + .05, slam), 2.2)) - (t > slam ? .015 * Math.exp(-(t - slam) * 12) * Math.sin((t - slam) * 50) : 0);
  if (i === 0) {   // a wooden door swings shut (seen as a slab widening from its hinge)
    const x0 = 710, wd = lerp(40, 540, k);
    dyn.push({ x: x0 + wd / 2, y: 575, ang: PI / 2, len: 890, wid: wd, c: hex('#7a5a3e'), c2: hex('#8e6c4c'), seed: 1, type: KNIFE, alpha: 1, hgt: 1 });
    if (wd > 200) dyn.push({ x: x0 + wd * .5, y: 420, ang: PI / 2, len: 380, wid: wd * .45, c: hex('#c8ccc8'), seed: 2, type: KNIFE, alpha: .9 });
    dyn.push({ x: x0 + wd - 40, y: 600, ang: 0, len: 60, wid: 16, c: hex('#c8b070'), seed: 3, type: KNIFE, alpha: wd > 120 ? 1 : 0 });
  } else {         // sliding leaves meet in the middle
    const [l0, r1, top, bot, col, col2] = i === 1 ? [640, 1320, 150, 1040, '#b8bcc4', '#8a8e96'] : [660, 1300, 120, 980, '#6a6e78', '#4a4e58'];
    const mid = (l0 + r1) / 2, open = lerp((r1 - l0) / 2 - 20, 0, k), lw = (r1 - l0) / 2 - open;
    for (const s of [-1, 1]) {
      const cx = s < 0 ? l0 + lw / 2 : r1 - lw / 2;
      if (lw > 2) dyn.push({ x: cx, y: (top + bot) / 2, ang: PI / 2, len: bot - top, wid: lw, c: hex(col), c2: hex(col2), seed: 10 + s, type: KNIFE, alpha: 1, hgt: .8 });
      if (i === 2 && lw > 120) dyn.push({ x: cx, y: top + 260, ang: PI / 2, len: 300, wid: lw * .6, c: hex('#1a1e26'), seed: 20 + s, type: KNIFE, alpha: 1 });
    }
    void mid;
  }
  flush({ ...o, run: .1 });
  return cam;
}

// 10 · his face in profile, the low sun on its edge
function shotFace(t, tr) {
  const z = lerp(1.0, 1.28, eio(seg(t, T.face, T.roof)));
  const cam = inside({ x: lerp(1050, 960, seg(z, 1, 1.28)), y: lerp(590, 520, seg(z, 1, 1.28)), zoom: z }, Wd.FC.w, Wd.FC.h);
  const br = 1 + Math.sin((t - T.face) * 1.3) * .004, M = mul(TR(1100, 900), mul(SC(br), TR(-1100, -900)));
  const o = { t, cam, grey: .78, M };
  plate('face', { ...o, ...tr });
  // rim light along the profile (the low sun, in colour)
  const rim = Wd.FC.rim;
  for (let i = 0; i < rim.length - 1; i++) { const a = rim[i], b = rim[i + 1]; dyn.push({ x: (a[0] + b[0]) / 2 + 9, y: (a[1] + b[1]) / 2, ang: Math.atan2(b[1] - a[1], b[0] - a[0]), len: Math.hypot(b[0] - a[0], b[1] - a[1]) * 1.25, wid: 18, c: hex('#e0a06a'), c2: hex('#f0c08a'), seed: i, type: KNIFE, alpha: .55, hgt: .6 }); }
  for (const [x, y, w] of [[930, 330, 110], [915, 560, 90], [905, 700, 70]]) dyn.push({ x, y, ang: PI / 2, len: w * 2.2, wid: w, c: hex('#e89a50'), seed: x + y, type: KNIFE, alpha: .28, hgt: .2 });
  flush({ ...o, grey: 0, run: 0 });
  // blinks, and the eyes close on "except me"
  const [ex, ey] = Wd.FC.eye, cl = Math.max(seg(t, 80.7, 81.0), (Math.abs(t - 76.3) < .07 || Math.abs(t - 78.4) < .07) ? 1 : 0);
  if (cl > 0) { dyn.push({ x: ex + 2, y: ey, ang: -.08, len: 64, wid: 20 * cl, c: hex('#9a6444'), seed: 1, type: KNIFE, alpha: 1 }); dyn.push({ x: ex + 2, y: ey + 8 * cl, ang: -.05, len: 58, wid: 4, c: hex('#2a1a14'), seed: 2, type: LINE, alpha: cl }); }
  flush({ ...o, run: 0 });
  return cam;
}

// 11 · the rooftop at sunset
const FRIENDS = [
  { x: 600, f: 1, pose: { ...POSE.desk, nk: .08, uaR: .3, faR: .9 }, y: 1150, seed: 1, top: '#5a3a3a', top2: '#7a4e4a', hair: 'cap' },
  { x: 900, f: 1, pose: POSE.stand, y: 1170, seed: 2, top: '#2e4a5a', top2: '#406478', hair: 'short' },
  { x: 1140, f: -1, pose: { ...POSE.stand, uaR: .5, faR: 1.6 }, y: 1170, seed: 3, top: '#6a2e3a', top2: '#86404e', hair: 'short' },
];
const sunY = t => key(t, [[T.roof, 650], [T.fastEnd, 735, lin1], [T.coin, 800, ei2]]);
function ei2(x) { return x * x; }
function roofScene(t, cam, o, him = {}) {
  const drained = T.coin - .95;
  plate('sky', { t, cam, grey: 0, ...(o.tr || {}) });
  if (t > drained) plate('sky', { t, cam, grey: 1, appear: drained, appDur: .9, noUnder: t < T.coin });
  // the sun: a disc of thick paint with a glow, sinking behind the skyline
  const sy = sunY(t), sg = t > T.coin ? 1 : 0;
  for (let i = 0; i < 5; i++) dyn.push({ x: Wd.RF.sunX, y: sy, ang: i * .6, len: 320 - i * 40, wid: 300 - i * 40, c: hex('#f8a850'), c2: hex('#fcd080'), seed: 30 + i, type: DAB, alpha: .08, hgt: .1 });
  dyn.push({ x: Wd.RF.sunX, y: sy, ang: 0, len: 128, wid: 128, c: hex('#fff0c0'), c2: hex('#ffd070'), seed: 36, type: DAB, alpha: 1 - sg, hgt: 1.2 });
  flush({ t, cam, grey: 0, run: .2 });
  plate('roof', { t, cam, grey: GREY.dusk, ...(o.tr || {}) });
  // string lights over the roof
  for (let i = 0; i < 24; i++) { const u = i / 23, x = u * Wd.RF.w, y = 470 + Math.sin(u * PI) * 90 + Math.sin(u * PI * 3) * 14; dyn.push({ x, y, ang: 0, len: 13, wid: 13, c: hex('#ffcc70'), c2: hex('#ffe8b0'), seed: 60 + i, type: DAB, alpha: .95, hgt: .8 }); }
  flush({ t, cam, grey: t > T.coin ? 1 : 0 });
  const laugh = (s, a) => Math.max(0, Math.sin((t - T.roof) * 6.5 + s * 1.7)) * a * (t < T.coin ? 1 : 0);
  for (const fr of FRIENDS) { const l = laugh(fr.seed, fr.seed === 2 ? .2 : .12); person(dyn, fr.x, fr.y, Wd.RF.H, { ...fr.pose, nk: (fr.pose.nk ?? .04) - l * 1.4, tor: (fr.pose.tor ?? 0) - l * .4 }, { f: fr.f, seed: 700 + fr.seed * 17, cols: { top: fr.top, top2: fr.top2, shirt: '#c8c0b0', legs: '#26262e', feet: '#e0ddd6', sole: '#b8b4ac' }, hair: fr.hair, beard: fr.seed !== 1, capCol: '#2a2a30' }); }
  // him, with his phone; he looks up at the minaret late in the cuts
  const look = him.look ?? 0;
  const p = { ...POSE.stand, uaR: .45, faR: 1.95, hdR: 2.1, uaL: .35, faL: 1.8, nk: lerp(.5, -.35, look), tor: lerp(.08, -.03, look) };
  const J = man(dyn, 1450, 1170, Wd.RF.H, p, { look: 'day', f: look > .5 ? 1 : -1, seed: 61 });
  if (look < .5) { const h = J.aR.h; dyn.push({ x: h[0], y: h[1] - 6, ang: .4, len: 34, wid: 20, c: hex('#d8e4f4'), seed: 62, type: KNIFE, alpha: 1 }); }
  flush({ t, cam, grey: GREY.dusk, run: 0 });
  if (look < .5) { const h = J.aR.h; dyn.push({ x: h[0] - 6, y: h[1] - 18, ang: 0, len: 46, wid: 36, c: hex('#c8dcf4'), seed: 63, type: DAB, alpha: .2, hgt: .1 }); flush({ t, cam, grey: 0 }); }
}
function shotRoof(t, tr) {
  const after = t >= T.fastEnd;
  const cam = after ? { x: 1320, y: 660, zoom: 1.0 } : { x: lerp(1480, 1240, seg(t, T.roof, T.fast)), y: 660, zoom: 1.0 };
  roofScene(t, inside(cam, Wd.RF.w, Wd.RF.h), { tr }, { look: after ? 1 : 0 });
  return cam;
}
const FAST = [[1140, 900, 2.0, 0], [1980, 700, 2.1, 0], [1450, 860, 2.2, 0], [1780, 560, 2.3, 0], [900, 900, 2.0, 0], [1980, 740, 2.2, 0], [1450, 860, 2.3, 1], [1000, 880, 1.5, 0]];
function shotFast(t, tr) {
  const i = Math.min(7, Math.floor((t - T.fast) / (2 * beat(G132)))), [x, y, z, look] = FAST[i];
  const u = (t - T.fast - i * 2 * beat(G132)) / (2 * beat(G132));
  const cam = inside({ x: x + (u - .5) * 30, y, zoom: z * (1 + u * .03) }, Wd.RF.w, Wd.RF.h);
  roofScene(t, cam, { tr: i === 0 ? tr : {} }, { look });
  return cam;
}

// 12 · night: the room in grey; only the rolled mat keeps its colour
const ROLL_M = (s = .36) => mul(TR(Hm.RM.matRoll[0] - 100 * s, Hm.RM.matRoll[1] - 640 * s), SC(s));
function shotNight(t, tr) {
  const k = eio(seg(t, T.pushMat, T.tap - .1));
  const cam = inside({ x: lerp(ROOM_WIDE.x, 1830, k), y: lerp(ROOM_WIDE.y, 790, k), zoom: lerp(ROOM_WIDE.zoom, 2.25, k) }, Hm.RM.w, Hm.RM.h);
  const o = { t, cam, grey: GREY.night, reveal: NEVER };
  plate('night', { ...o, ...tr });
  plate('roll', { t, cam, M: ROLL_M(), grey: 0 });
  const p = { ...POSE.bedSit, nk: .72 + Math.sin(t * .7) * .02, lid: .5 };
  const J = man(dyn, Hm.RM.sitX, 940, Hm.RM.H, p, { look: 'night', f: 1, seed: 71 });
  flush({ ...o, run: 0 });
  // the phone glow in his hands and on his face, then it goes dark as he puts it down
  const off = seg(t, 116.2, 116.6), ph = J.aR.h;
  if (off < 1) { dyn.push({ x: ph[0] + 6, y: ph[1] - 8, ang: -.9, len: 40, wid: 22, c: hex('#e0ecff'), seed: 1, type: KNIFE, alpha: 1 - off }); dyn.push({ x: ph[0], y: ph[1] - 16, ang: 0, len: 90, wid: 70, c: hex('#b8ccf0'), seed: 2, type: DAB, alpha: .2 * (1 - off), hgt: .05 }); dyn.push({ x: J.head[0] + 26, y: J.head[1] + 8, ang: 0, len: 40, wid: 46, c: hex('#c8d8f8'), seed: 3, type: DAB, alpha: .3 * (1 - off), hgt: .05 }); }
  flush({ t, cam, grey: 0 });
  return cam;
}

// 13 · the tap: one drop
function shotTap(t, tr) {
  const cam = { x: 1060, y: 580, zoom: lerp(1.12, 1.2, seg(t, T.tap, T.hands)) };
  const o = { t, cam, grey: 1, reveal: NEVER };
  plate('tap', { ...o, ...tr });
  const [tx, ty] = Hm.TP.tip, grow = seg(t, T.tap + .2, T.drip - .25), fall = seg(t, T.drip - .25, T.drip);
  if (t < T.drip) dyn.push({ x: tx, y: ty + 6 + grow * 10 + fall * fall * 420, ang: PI / 2, len: 10 + grow * 22 + fall * 14, wid: 8 + grow * 16, c: hex('#d8e4f0'), c2: hex('#ffffff'), seed: 1, type: DAB, alpha: .95, hgt: 1.3 });
  if (t > T.drip && t < T.drip + .5) { const a = t - T.drip; for (let i = 0; i < 6; i++) { const th = -PI * (.15 + .7 * hash(i)), v = 300 + hash(i * 3) * 200; dyn.push({ x: tx + Math.cos(th) * v * a, y: ty + 420 + Math.sin(th) * v * a + 900 * a * a, ang: 0, len: 8, wid: 7, c: hex('#d8e4f0'), seed: 10 + i, type: DAB, alpha: 1 - a / .5 }); } }
  if (t > T.tapOn) for (let i = 0; i < 8; i++) { const ph = (t * 3 + i / 8) % 1; dyn.push({ x: tx + (hash(i) - .5) * 6, y: ty + 10 + ph * 420, ang: PI / 2, len: 70, wid: 14, c: hex('#e0eaf4'), seed: 20 + i, type: LINE, alpha: .8 }); }
  flush({ t, cam, grey: 0, run: 0 });
  return cam;
}

// 14 · wudu: the water re-lays the colour on his hands
function shotHands(t, tr) {
  const cam = { x: 1000, y: 580, zoom: lerp(1.0, 1.12, seg(t, T.hands, T.river)) };
  const o = { t, cam, grey: 1 };
  plate('sink', { ...o, reveal: T.colourHands + .6, revDur: .3, revC: [Hm.HN.hit[0], Hm.HN.hit[1], 700], ...tr });
  const rub = Math.sin((t - T.hands) * 5.2), s = .95;
  const M = mul(TR(Hm.HN.hit[0] + rub * 14, Hm.HN.hit[1] - 300 * s + 40 + Math.abs(rub) * 6), mul(SC(s), mul(RO(rub * .025), TR(-700, 0))));
  plate('hands', { t, cam, M, grey: 1, reveal: T.colourHands, revDur: .25, revC: [700, 300, 500] });
  // the stream and its splashes; the water itself catches gold as the colour returns
  const gold = seg(t, T.colourHands, T.colourHands + 1.5);
  for (let i = 0; i < 12; i++) { const ph = (t * 2.6 + i / 12) % 1; dyn.push({ x: Hm.HN.hit[0] + (hash(i) - .5) * 26, y: 360 + ph * 220, ang: PI / 2, len: 90, wid: 16 + hash(i * 3) * 10, c: mixc(hex('#dfe8f2'), hex('#f8dc98'), gold * hash(i * 5)), seed: 30 + i, type: BRUSH, alpha: .75, hgt: .5 }); }
  for (let i = 0; i < 18; i++) { const ph = (t * 1.8 + hash(i * 1.3)) % 1, th = hash(i * 2.2) * 2 * PI, r = 60 + ph * 260; dyn.push({ x: Hm.HN.hit[0] + Math.cos(th) * r, y: Hm.HN.hit[1] + 40 + Math.sin(th) * r * .6, ang: th, len: 14, wid: 9, c: mixc(hex('#e8eef4'), hex('#ffe0a0'), gold), seed: 60 + i, type: DAB, alpha: .7 * (1 - ph) }); }
  flush({ t, cam, grey: 0, run: 0 });
  return cam;
}

// 15 · the river at the door
function shotRiver(t, tr) {
  const k = eio(seg(t, T.river + .3, 136.0)), z = lerp(1.0, 1.08, seg(t, 136, T.room));
  const cam = inside({ x: 960, y: lerp(540, 1480, k), zoom: z }, Wd.RV.w, Wd.RV.h);
  const o = { t, cam, grey: 0 };
  plate('river', { ...o, ...tr });
  // the water flows: short horizontal knife dabs drifting right; under the doorway a stacked reflection of its gold light
  for (let i = 0; i < 70; i++) { const ph = (t * (.08 + hash(i) * .05) + hash(i * 3.7)) % 1, y = Wd.RV.water + 20 + hash(i * 1.9) * 330; dyn.push({ x: -100 + ph * 2120, y, ang: 0, len: 60 + hash(i * 5) * 120, wid: 7 + (y - Wd.RV.water) / 50, c: hex(hash(i * 2.9) > .5 ? '#6ab0b0' : '#2a6a78'), seed: i, type: KNIFE, alpha: .7, hgt: .5 }); }
  for (let j = 0; j < 9; j++) { const y = Wd.RV.water + 30 + j * 36, w = 150 - j * 8, x = 960 + Math.sin(t * 2 + j) * 14; dyn.push({ x, y, ang: 0, len: w, wid: 10, c: hex('#fce4a0'), c2: hex('#f4c060'), seed: 100 + j, type: KNIFE, alpha: .85 - j * .07, hgt: .6 }); }
  flush({ ...o, run: .2 });
  return cam;
}

// 16 · prayer: he unrolls the mat and prays; at the prostration the colour is re-laid from the mat outward
const MAT_Y = 1052, MAT_H = 64;   // the mat on the floor, squashed into the floor plane
const STOOP = { ...POSE.ruku, hip: [-.04, -.42], thL: .55, shL: -.35, thR: .5, shR: -.38, tor: 1.25, nk: 1.35, uaR: .3, faR: .5, uaL: .25, faL: .45 };
const HOLD = { ...POSE.stand, uaR: .5, faR: 1.4, uaL: .45, faL: 1.35 };
const KNEEL = { ...POSE.sujood, hip: [-.05, -.29], tor: .95, nk: 1.15, uaL: .35, faL: .2, uaR: .3, faR: .15, lid: .5, fuL: 1, ffL: 1, fuR: 1, ffR: 1 };
function prayerPose(t) {
  return track(t, [
    [T.room, HOLD], [141.6, STOOP], [141.95, STOOP], [142.5, POSE.stand], [T.standAt, POSE.stand],
    [145.85, { ...POSE.stand, uaR: .1, uaL: .08 }], [T.takbir, POSE.takbir], [146.9, POSE.takbir], [147.5, POSE.qiyam],
    [149.8, POSE.qiyam], [T.ruku, POSE.ruku], [151.8, POSE.ruku], [T.itidal, POSE.stand], [153.6, POSE.stand],
    [154.5, KNEEL], [T.sujood, POSE.sujood], [157.4, POSE.sujood], [158.1, POSE.sit],
  ]);
}
function shotPrayer(t, tr) {
  const push = eio(seg(t, T.room, T.sujood)), pull = eio(seg(t, T.pullBack, T.city));
  let cam = { x: lerp(1360, 1420, push), y: lerp(830, 880, push), zoom: lerp(1.3, 1.55, push) };
  cam = { x: lerp(cam.x, 1300, pull), y: lerp(cam.y, 600, pull), zoom: lerp(cam.zoom, .885, pull) };
  cam = inside(cam, Hm.RM.w, Hm.RM.h);
  const rv = T.sujood, o = { t, cam, grey: 1, reveal: rv, revDur: .22, revC: [1420, MAT_Y, 900] };
  plate('night', { ...o, ...tr });
  // the mat: unrolled from the foot (left) to the head (right)
  const [m0, m1] = Hm.RM.mat, mw = m1 - m0, sx = mw / 1200, sy = MAT_H / 420;
  const M = [sx, 0, -.35 * sy * 0, sy, m0, MAT_Y - MAT_H / 2];
  const ut = T.unroll + (t - T.unroll) / (T.unrollEnd - T.unroll);    // time remapped so the baked sweep (0..1 s) spans the unroll
  if (t > T.unroll) plate('mat', { t: ut, cam, M, grey: 0, appear: T.unroll, appDur: 1.0, noUnder: ut < T.unroll + 1.0 });
  // the roll travelling ahead of the unrolled part
  const ru = eo(seg(t, T.unroll, T.unrollEnd)), rx = lerp(m0, m1, ru) + 20, rr = lerp(44, 14, ru);
  if (t < T.unrollEnd + .05) {
    const held = t < 141.65, hx = held ? null : rx;
    if (!held) { dyn.push({ x: hx, y: MAT_Y - rr + 4, ang: 0, len: rr * 2.1, wid: rr * 2.1, c: hex('#a82428'), c2: hex('#6e141a'), seed: 1, type: DAB, alpha: 1, hgt: 1.2 }); dyn.push({ x: hx, y: MAT_Y - rr + 4, ang: 0, len: rr * 1.1, wid: rr * 1.1, c: hex('#d8a848'), seed: 2, type: DAB, alpha: 1 }); dyn.push({ x: hx, y: MAT_Y - rr + 4, ang: 0, len: rr * .45, wid: rr * .45, c: hex('#7a1418'), seed: 4, type: DAB, alpha: 1 }); flush({ t, cam, grey: 0, run: 0 }); }
  }
  const p = prayerPose(t);
  const x0 = t < 142.5 ? lerp(1120, 1180, seg(t, T.room, 141.6)) : lerp(1180, Hm.RM.pray, seg(t, 142.5, 143.2));
  const J = man(dyn, x0, Hm.RM.ground, Hm.RM.H, p, { look: 'night', f: 1, seed: 81, rev: 0 });
  flush({ ...o, run: 0, revC: undefined });
  if (t < 141.65) { const h = J.aR.h; dyn.push({ x: h[0] + 14, y: h[1] - 4, ang: 0, len: 66, wid: 66, c: hex('#a82428'), c2: hex('#6e141a'), seed: 3, type: DAB, alpha: 1 }); dyn.push({ x: h[0] + 14, y: h[1] - 4, ang: 0, len: 34, wid: 34, c: hex('#d8a848'), seed: 5, type: DAB, alpha: 1 }); flush({ t, cam, grey: 0, run: 0 }); }
  return cam;
}

// 17 · the city: colour returns street by street; crane out
function shotCity(t, tr) {
  const k = eio(seg(t, T.city, T.end));
  const cam = inside({ x: Wd.CN.home[0], y: Wd.CN.home[1], zoom: lerp(2.1, .8, k) }, Wd.CN.w, Wd.CN.h);
  plate('city', { t, cam, grey: 1, reveal: T.city + .3, revDur: .3, revC: [Wd.CN.home[0], Wd.CN.home[1], 650], ...tr });
  return cam;
}

// 18 · dawn again: he is already on the mat when the sun comes up
function shotEnd(t, tr) {
  const cam = { ...ROOM_WIDE };
  const o = { t, cam, grey: 0 };
  plate('dawn', { ...o, ...tr });
  const [m0, m1] = Hm.RM.mat, sx = (m1 - m0) / 1200, sy = MAT_H / 420;
  plate('mat', { t, cam, M: [sx, 0, 0, sy, m0, MAT_Y - MAT_H / 2], grey: 0 });
  const k = seg(t, T.endSun, T.endSun + 3.5);
  dyn.push({ x: 1590, y: lerp(662, 600, eo(seg(t, T.endSun - .4, 178))), ang: 0, len: 58, wid: 58, c: hex('#fff2c8'), c2: hex('#ffd880'), seed: 7, type: DAB, alpha: seg(t, T.endSun - .4, T.endSun + .3), hgt: 1.3 });
  if (k > 0) { lightBeam(dyn, [1420, 300], [1250, 1000], 320 * eo(k), '#f8d488', .15 * eo(k), 610, 5); patch(dyn, [[1180, 960], [1560, 960], [1500, 1200], [1050, 1200]], '#f4c060', .24, 640, k, false); }
  flush({ ...o, run: .4 });
  const lift = ss(seg(t, T.salamR, T.salamR + 1.2));
  man(dyn, Hm.RM.pray, Hm.RM.ground, Hm.RM.H, { ...POSE.sit, nk: lerp(.18, -.08, lift), lid: lerp(.4, 1, lift) }, { look: 'night', f: 1, seed: 81 });
  flush({ ...o, run: 0 });
  return cam;
}

// ---------------------------------------------------------------- the edit: [start, shot, transition-in (0 = cut), look]
const EDIT = [
  [0, null, 0, 'black'], [T.phoneIn, shotPhone, .35, 'phone'], [T.black, null, 0, 'black'], [T.title, shotTitle, 0, 'card'], [T.dawn, shotDawn, .7, 'dawn'],
  [T.late, shotPhone, 0, 'day'], [T.bolt, shotBolt, 0, 'dawn'], [T.street, shotStreet, 0, 'day'], [T.train, shotTrain, .5, 'day'],
  [T.office, shotOffice, .5, 'day'], [T.stepCut, shotFloor, 0, 'day'], [T.backWide, shotOffice, 0, 'day'], [T.lapse, shotLapse, 0, 'warm'],
  [T.doorCut[0], shotDoor, .3, 'day'], [T.doorCut[1], shotDoor, 0, 'day'], [T.doorCut[2], shotDoor, 0, 'day'], [T.face, shotFace, 0, 'warm'],
  [T.roof, shotRoof, .5, 'dusk'], [T.fast, shotFast, 0, 'dusk'], [T.fastEnd, shotRoof, 0, 'dusk'], [T.night, shotNight, .6, 'night'],
  [T.tap, shotTap, 0, 'night'], [T.hands, shotHands, 0, 'night'], [T.river, shotRiver, .8, 'warm'], [T.room, shotPrayer, .5, 'night'],
  [T.city, shotCity, .9, 'night'], [T.end, shotEnd, .8, 'dawn'], [T.endTitle, shotTitle, 0, 'card'],
];
export const CUTS = EDIT.map(e => e[0]);
// the named shot list in timeline.js must match this edit one to one (per-shot renders rely on it)
if (SHOTS.length !== EDIT.length || SHOTS.some((s, i) => Math.abs(s.t0 - EDIT[i][0]) > 1e-9)) throw new Error('timeline.js SHOTS and the EDIT in film.js disagree: update both');

function frame(t) {
  let i = 0; while (i < EDIT.length - 1 && t >= EDIT[i + 1][0]) i++;
  const [t0, fn, d, look] = EDIT[i];
  const trans = d > 0 && t < t0 + d && i > 0, prevLook = i > 0 ? EDIT[i - 1][3] : 'black';
  const blackGround = ['black', 'card', 'phone'].includes(look) || (trans && ['black', 'card'].includes(prevLook));
  E.begin(blackGround ? [0, 0, 0] : undefined);
  let cam = null;
  if (fn) {
    if (trans) { if (EDIT[i - 1][1]) EDIT[i - 1][1](t, {}); TA = seg(t, t0 + d * .55, t0 + d); cam = fn(t, { appear: t0, appDur: d }); TA = 1; }
    else cam = fn(t, {});
  }
  let post = { ...LOOK[look] };
  // prostration: the light drops to a grazing angle so every ridge catches it, then settles
  if (fn === shotPrayer && t > T.sujood) { const k = ss(seg(t, T.sujood, T.sujood + 2.6)); post = { ...post, light: [lerp(.95, -.45, k), lerp(-.12, -.6, k), lerp(.2, .72, k)], norm: lerp(7.5, 3.2, k), expo: lerp(1.18, 1.03, k), lightCol: [1, lerp(.86, .95, k), lerp(.7, .9, k)], spec: .28, vig: .3 }; }
  if (fn === shotCity) post = { ...post, expo: lerp(.95, 1.04, seg(t, T.city, T.city + 3)), lightCol: [1, .93, .82] };
  if (fn === shotLapse) { const k = seg(t, T.lapse, T.doors); post = { ...post, light: [lerp(-.5, -.92, k), lerp(-.6, -.25, k), lerp(.7, .32, k)], lightCol: [1, lerp(.93, .8, k), lerp(.84, .62, k)], norm: lerp(3.2, 4.6, k) }; }
  // the end: the light goes out; only the ridges glow, then black
  if (fn === shotEnd && t > T.lightOut) { const k = seg(t, T.lightOut, T.endTitle); post = { ...post, light: [.95, -.1, lerp(.68, .05, k)], norm: lerp(3.2, 9, k), expo: lerp(1.03, 0, ss(k)) }; }
  if (fn === shotTitle && t > DUR - .7) post.expo = lerp(1.02, 0, ss(seg(t, DUR - .7, DUR - .05)));
  if (t < T.phoneIn || (t >= T.black && t < T.title)) post = { expo: 0 };
  if (blackGround) post = { ...post, ground: [0, 0, 0], weave: 0 };
  E.finish(post);
  // DOM layers
  phoneDom(t, cam, fn === shotPhone ? (t < T.black ? seg(t, T.phoneIn + .45, T.phoneIn + .62) : 1) : 0, t >= T.late);
  const s = subAt(t); DOM.subw.style.opacity = s ? '1' : '0'; if (s) DOM.sub.textContent = s.text;
  const c = CITES.find(c => t >= c.t0 && t < c.t1); DOM.cite.style.opacity = c ? String(Math.min(seg(t, c.t0, c.t0 + .3), 1 - seg(t, c.t1 - .3, c.t1))) : '0'; if (c) DOM.cite.textContent = c.text;
  window.__cam = cam;
}

// ---------------------------------------------------------------- texts for the reading-time check
function texts(t) {
  const out = [];
  let i = 0; while (i < EDIT.length - 1 && t >= EDIT[i + 1][0]) i++;
  const fn = EDIT[i][1];
  if (fn === shotPhone && t >= T.phoneIn + .62 && t < T.black) {
    for (const [id, txt, y, h, w] of [['clock', '6:08', -322, 124, 320], ['name', 'Fajr', -170, 56, 200], ['note', 'ends at sunrise, 6:12', -104, 31, 320], ['b1', 'Snooze', 136, 50, 200], ['b2', 'Stop', 248, 50, 140]]) out.push({ id, text: txt, ...box(t, 0, y + h / 2, w, h) });
  }
  if (fn === shotPhone && t >= T.late) out.push({ id: 'clock2', text: '7:41', ...box(t, 0, -260, 320, 124) });
  const c = CITES.find(c => t >= c.t0 + .3 && t < c.t1 - .3); if (c) out.push({ id: 'cite' + c.t0, text: c.text, x0: 1500, y0: 50, x1: 1856, y1: 92 });
  if (fn === shotTitle && ((t < 100 && t >= T.title + 1.1) || (t > 100 && t >= T.endTitle + 1.1 && t < DUR - .7))) out.push({ id: 'title' + (t > 100 ? 2 : 1), text: 'A RIVER AT THE DOOR', x0: 160, y0: 430, x1: 1760, y1: 600 });
  return out;
}
function box(t, lx, ly, w, h) {
  const late = t >= T.late, z = late ? lerp(1.12, 1.18, seg(t, T.late, T.bolt)) : lerp(1.0, 1.2, eio(seg(t, T.phoneIn, T.snooze)));
  const cam = { x: Hm.PH.cx + (late ? 0 : 20 - 40 * seg(t, 0, 4.2)), y: Hm.PH.cy + 10, zoom: z };
  const p = Hm.phonePt(lx, ly), [sx, sy] = scr(cam, p[0], p[1]);
  return { x0: sx - w / 2 * z, y0: sy - h / 2 * z, x1: sx + w / 2 * z, y1: sy + h / 2 * z };
}

// ---------------------------------------------------------------- sound events for the mixer
function events(dur) {
  const ev = [];
  const add = (t, type, o = {}) => ev.push({ t: +t.toFixed(4), type, ...o });
  for (const [t0, , d] of EDIT) if (d > 0) add(t0, 'scrape', { d });
  add(T.snooze, 'tap'); add(T.late, 'alarm'); add(T.bolt + .02, 'rustle');
  for (let t = RUN.t0; t < T.train; t += .5 / RUN_CYC) if (t > T.street) add(t, 'run', { pan: clamp((runX(t) - (runX(t) - 260)) / 960, -1, 1) * 0 });
  add(T.buzz, 'buzz'); add(T.stand, 'chair');
  for (const t of [45.62, 46.0, T.step, 47.05, 47.55, 48.0]) add(t, 'step', { big: t === T.step ? 1 : 0 });
  for (let t = T.backWide + .2; t < 51; t += .55) add(t, 'step', { big: 0, far: 1 });
  add(T.doorShut, 'glassdoor');
  T.slam.forEach((t, i) => add(t, 'slam', { kind: i }));
  add(T.slam[2] - .9, 'beep');
  add(T.coin, 'coin');
  add(T.drip, 'drip'); add(T.tapOn, 'tapon');
  add(T.unroll, 'unroll'); add(T.sujood, 'forehead');
  for (const t of [T.standAt, T.takbir, T.ruku, T.itidal, 154.5]) add(t, 'cloth');
  add(T.endTitle, 'scrape', { d: 1.1 }); add(T.title, 'scrape', { d: 1.1 });
  return ev.sort((a, b) => a.t - b.t);
}

export async function setup(canvas) {
  await document.fonts.load('600 100px "Cormorant Garamond"'); await document.fonts.load('500 40px "Cormorant Garamond"'); await document.fonts.load('italic 500 32px "Cormorant Garamond"');
  E = new Impasto(canvas); dyn = new Strokes(8192);
  const lines = await (await fetch('voice/lines.json')).json(), dur = await (await fetch('voice/dur.json')).json();
  const byId = Object.fromEntries(lines.map(l => [l.id, l]));
  SUBS = LINES.map(([id, t0], i) => { const d = dur[id], next = LINES[i + 1] ? LINES[i + 1][1] : DUR; return { id, t0, t1: Math.min(next - .05, t0 + Math.max(1.8, d + .6)), text: byId[id].sub || byId[id].text, d }; });
  window.SUBS = SUBS;
  setupDom();
  window.DUR = DUR; window.EV = events(dur); window.TEXTS = texts;
  return frame;
}
