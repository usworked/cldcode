// FIVE DOORS — the director's file. Every shot is repainted from knife strokes each frame.
// ?shot=S07 or ?scene=asr renders only that span: window.DUR becomes its length and time is offset.
import { Impasto, Strokes, KNIFE, BRUSH, DAB, LINE, hex, shade, mixc } from './engine/impasto.js';
import { Ref, paintRef } from './engine/plate.js';
import { DUR as FILM_DUR, SHOTS, LINES, HIT, GRID, beat } from './timeline.js';
import { plate as buildPlate, lerp, clamp, ss, seg, eo, ei, eio, back, hash, key, mul, TR, SC, RO, NEVER, P as PATH } from './scenes/util.js';
import * as S from './scenes/sets.js';
import { man, POSE, blend, walkPose, bob, manBack, topPerson, oldManTop, OUTFIT } from './scenes/man.js';

const W = 1920, H = 1080;
let E, dyn, OV, subEl, titleSub, phoneEl, carEl, endEl, LINEDUR = {}, LINETXT = {};
const PL = {};

// ---------------- plates, built lazily (each worker builds only what its frames need)
const RECIPES = {
  eye: () => buildPlate(S.drawEye, S.EYE.w, S.EYE.h, { scale: .5, R: [60, 30, 15, 7, 4], T: 11, seed: 3 }),
  phone: () => buildPlate(S.drawPhoneFloor, S.PHONE.w, S.PHONE.h, { scale: .5, R: [56, 28, 14, 7, 4.5], T: 12, seed: 5 }),
  room: () => buildPlate(S.drawRoom, S.ROOM.w, S.ROOM.h, { scale: .5, R: [56, 28, 14, 7, 4.5], T: 12, seed: 7, rev: (x, y) => Math.hypot(x - S.ROOM.mat[0], (y - S.ROOM.mat[1]) * 1.5) / 1000 }),
  win: () => buildPlate(S.drawWindow, S.WIN.w, S.WIN.h, { scale: .5, R: [56, 28, 14, 7, 4.5], T: 12, seed: 9 }),
  city: () => buildPlate(S.drawCity, S.CITY.w, S.CITY.h, { scale: .45, R: [60, 30, 15, 8, 5], T: 13, seed: 11 }),
  desk: () => buildPlate(S.drawDesk, S.DESK.w, S.DESK.h, { scale: .5, R: [56, 28, 14, 7, 4.5], T: 12, seed: 13 }),
  clock: () => buildPlate(S.drawClock, S.CLOCK.w, S.CLOCK.h, { scale: .5, R: [56, 28, 14, 7, 4.5], T: 12, seed: 15 }),
  car: () => buildPlate(S.drawCar, S.CAR.w, S.CAR.h, { scale: .5, R: [56, 28, 14, 7, 4.5], T: 12, seed: 17 }),
  gate: () => buildPlate(S.drawGate, S.GATE.w, S.GATE.h, { scale: .5, R: [56, 28, 14, 7, 4.5], T: 12, seed: 19 }),
  street: () => buildPlate(R => S.drawStreet(R, { dusk: 0 }), S.STREET.w, S.STREET.h, { scale: .45, R: [60, 30, 15, 8, 5], T: 13, seed: 21 }),
  dusk: () => buildPlate(R => S.drawStreet(R, { dusk: 1 }), S.STREET.w, S.STREET.h, { scale: .45, R: [60, 30, 15, 8, 5], T: 13, seed: 23 }),
  roof: () => buildPlate(S.drawRoof, S.ROOF.w, S.ROOF.h, { scale: .45, R: [60, 30, 15, 8, 5], T: 12, seed: 25 }),
  top: () => buildPlate(S.drawTop, S.TOP.w, S.TOP.h, { scale: .35, R: [70, 36, 18, 10], T: 12, seed: 27 }),
  face: () => buildPlate(S.drawFace, S.FACE.w, S.FACE.h, { scale: .5, R: [60, 30, 15, 7, 4], T: 11, seed: 29 }),
  basin: () => buildPlate(S.drawBasin, S.BASIN.w, S.BASIN.h, { scale: .5, R: [56, 28, 14, 7, 4.5], T: 12, seed: 31 }),
  pray: () => buildPlate(S.drawPray, S.PRAY.w, S.PRAY.h, { scale: .5, R: [56, 28, 14, 7, 4.5], T: 12, seed: 33 }),
  title: () => {
    const R = new Ref(1500, 330, 1);
    R.text('FIVE DOORS', 750, 250, '600 250px "Cormorant Garamond"', '#3f9a68', { dir: 0, maxR: 10, group: 'ti', fallback: 0, aj: .3 });
    R.tint(c => c.rect(0, 0, 1500, 330), c => { const g = c.createLinearGradient(0, 60, 0, 260); g.addColorStop(0, '#d8b860'); g.addColorStop(.45, '#4aa070'); g.addColorStop(1, '#22603e'); return g; });
    return { strokes: paintRef(R, { R: [7, 3.5, 2], T: 10, seed: 41, app: (x, y) => x / 1500 * 1.0 + (y / 330) * .05 }), ref: R, w: 1500, h: 330 };
  },
};
function get(name) {
  if (!PL[name]) { const b = RECIPES[name](); PL[name] = { b: E.batch(b.strokes.data()), tex: E.texture(b.ref.ctx.canvas), w: b.w, h: b.h }; }
  return PL[name];
}
function plate(name, o) {
  const pl = get(name), M = o.M || [1, 0, 0, 1, 0, 0];
  const inTrans = o.appear !== undefined && o.t < o.appear + (o.appDur ?? .5);
  const ua = o.appear === undefined ? 1 : seg(o.t, o.appear + (o.appDur ?? .5) * .55, o.appear + (o.appDur ?? .5));
  if (!o.noUnder && ua > 0) E.under(pl.tex, pl.w, pl.h, { ...o, M, alpha: (o.alpha ?? 1) * ua, revC: o.revC });
  E.draw(pl.b, { ...o, M, appear: inTrans ? o.appear : -1e6, appDur: .14 });
}
const flush = o => { if (dyn.n) E.drawNow(dyn.data(), o); dyn.clear(); };
const C = (x, y, zoom, rot = 0) => ({ x, y, zoom, rot });
// world → screen for a camera (for DOM overlays that ride on the painting)
const toScreen = (cam, x, y) => { const cr = Math.cos(cam.rot || 0), sr = Math.sin(cam.rot || 0), qx = x - cam.x, qy = y - cam.y; return [(cr * qx - sr * qy) * cam.zoom + W / 2, (sr * qx + cr * qy) * cam.zoom + H / 2]; };
// keep the camera inside a plate
const inside = (cam, w, h) => { const hx = W / 2 / cam.zoom, hy = H / 2 / cam.zoom; return { ...cam, x: clamp(cam.x, hx, w - hx), y: clamp(cam.y, hy, h - hy) }; };
const jit = (t, a, f = 1, s = 1) => [Math.sin(t * 1.7 * f + s) * a + Math.sin(t * 3.1 * f + s * 2) * a * .4, Math.cos(t * 1.3 * f + s * 3) * a * .7 + Math.sin(t * 2.6 * f) * a * .3];

// ---------------- painted props
const MAT = { g: '#2f7a52', g2: '#24603f', b: '#b8462e', gold: '#e0b450' };
// the prayer mat, rolled and standing in a corner (x,y = bottom centre)
function matRolled(x, y, h, w, o = {}) {
  dyn.push({ x, y: y - h / 2, ang: Math.PI / 2, len: h, wid: w, c: hex(MAT.g), c2: hex(MAT.g2), seed: 501, type: KNIFE, hgt: 1.2, ...o });
  dyn.push({ x: x - w * .22, y: y - h / 2, ang: Math.PI / 2, len: h * .92, wid: w * .18, c: hex('#4aa070'), seed: 502, type: KNIFE, alpha: .8, ...o });
  for (const v of [.12, .88]) dyn.push({ x, y: y - h * v, ang: 0, len: w * 1.02, wid: h * .05, c: hex(MAT.b), c2: hex(MAT.gold), seed: 503 + v, type: KNIFE, ...o });
  dyn.push({ x, y: y - h, ang: 0, len: w * .9, wid: w * .35, c: hex(MAT.g2), seed: 505, type: DAB, ...o });
}
// the mat lying on a floor in perspective (x0..x1 along the floor at depth y, thickness d), unrolled fraction u
function matFlat(x0, x1, y, d, u = 1, o = {}) {
  const xe = lerp(x0, x1, u), L = xe - x0;
  if (L > 4) {
    dyn.push({ x: x0 + L / 2, y, ang: 0, len: L, wid: d, c: hex(MAT.g), c2: hex(MAT.g2), seed: 511, type: KNIFE, hgt: .9, ...o });
    dyn.push({ x: x0 + L / 2, y: y - d * .18, ang: 0, len: L * .9, wid: d * .3, c: hex('#3f9a68'), seed: 512, type: KNIFE, alpha: .7, ...o });
    for (const s of [-1, 1]) dyn.push({ x: x0 + L / 2, y: y + s * d * .42, ang: 0, len: L, wid: d * .12, c: hex(MAT.b), c2: hex(MAT.gold), seed: 513 + s, type: KNIFE, ...o });
    dyn.push({ x: x0 + d * .1, y, ang: Math.PI / 2, len: d, wid: d * .14, c: hex(MAT.gold), seed: 515, type: KNIFE, ...o });
    // a pointed arch woven in the middle (mihrab motif)
    if (u > .7) dyn.push({ x: lerp(x0, x1, .82), y, ang: 0, len: L * .14, wid: d * .55, c: hex(MAT.gold), c2: hex(MAT.b), seed: 516, type: KNIFE, taper: .9, alpha: clamp((u - .7) * 3), ...o });
  }
  if (u < .99) { const r = d * .35 * (1 - u * .6) + 4; dyn.push({ x: xe, y: y - r * .4, ang: Math.PI / 2, len: d * 1.05, wid: r * 2, c: hex(MAT.g2), c2: hex(MAT.g), seed: 517, type: KNIFE, hgt: 1.3, ...o }); }
}
// a hand (overhead), wrist at (x,y), pointing ang, size s; press 0..1 curls the thumb down
function handTop(x, y, ang, s, { sleeve = '#2e3a42', skin = '#a3755a', press = 0, seed = 1 } = {}) {
  const d = [Math.cos(ang), Math.sin(ang)], n = [-d[1], d[0]], p = (u, v) => [x + d[0] * u * s + n[0] * v * s, y + d[1] * u * s + n[1] * v * s];
  const push = (q, a, l, w, c, sd, type = KNIFE, extra = {}) => dyn.push({ x: q[0], y: q[1], ang: a, len: l * s, wid: w * s, c: hex(c), c2: hex(c), seed: seed * 20 + sd, type, hgt: 1.1, ...extra });
  push(p(-.9, 0), ang, 1.3, .55, sleeve, 1);
  push(p(-.15, 0), ang, .5, .5, '#2a3238', 2);
  push(p(.25, 0), ang, .6, .46, skin, 3, DAB);
  for (let k = 0; k < 4; k++) push(p(.62 + (k === 1 || k === 2 ? .05 : 0), -.17 + k * .115), ang + (k - 1.5) * .05, .42, .1, skin, 4 + k);
  const th = p(.35 - press * .1, .3 - press * .12); push(th, ang + .7 - press * .6, .36, .12, skin, 9);
}

// ================= SHOTS =================
const POST = {
  hook: { expo: .95, sat: 1, contrast: 1.12, vig: .55, spec: .25, lift: [.0, .01, .03], light: [.2, .8, .6], ground: [.03, .03, .04] },
  dawn: { expo: .78, sat: .9, contrast: 1.05, vig: .42, spec: .18, lift: [.02, .03, .06], gain: [.9, .95, 1.06], light: [.7, -.4, .6] },
  sun: { expo: .9, sat: 1, contrast: 1.06, vig: .36, spec: .2, light: [.8, -.3, .5], lightCol: [1, .9, .75] },
  noon: { expo: 1.08, sat: 1, contrast: 1.14, vig: .24, spec: .2, light: [-.1, -.85, .6] },
  office: { expo: 1.0, sat: 1, contrast: 1.06, vig: .3, spec: .16, light: [-.7, -.4, .6] },
  rain: { expo: .9, sat: 1, contrast: 1.08, vig: .4, spec: .32, shin: 26, light: [-.4, -.7, .7], lift: [.01, .015, .03] },
  dusk: { expo: 1.0, sat: 1.05, contrast: 1.06, vig: .36, spec: .26, light: [-.9, -.2, .45], lightCol: [1, .8, .6], norm: 4.2, ground: [.11, .07, .12], weave: .05 },
  night: { expo: 1.0, sat: 1.04, contrast: 1.04, vig: .4, spec: .2, light: [-.6, -.5, .7], lightCol: [1, .88, .7] },
  water: { expo: 1.02, sat: 1, contrast: 1.04, vig: .3, spec: .34, shin: 40, light: [-.3, -.8, .7] },
  title: { expo: 1.05, sat: 1, contrast: 1.05, vig: .5, spec: .3, light: [-.7, -.5, .55], ground: [.05, .04, .04], weave: .25 },
  dawnC: { expo: .92, sat: .95, contrast: 1.04, vig: .38, spec: .18, light: [.7, -.4, .6], lightCol: [1, .94, .82], gain: [1, .98, .96] },
};

// S01 · ECU eye in the dark
const BUZZ = [0.25, 1.05, 1.8, 2.7, 3.35, 3.9, 4.32];          // phone buzz onsets (accelerating)
const buzzEnv = t => BUZZ.reduce((m, b) => Math.max(m, t >= b && t < b + .38 ? Math.sin(Math.PI * (t - b) / .38) : 0), 0);
function S01(t, tr) {
  const [ex, ey] = S.EYE.eye, k = ss(seg(t, 0, 2.6));
  const cam = inside(C(lerp(1056, ex + 20, k), lerp(594, ey + 10, k), lerp(.95, 1.32, k)), S.EYE.w, S.EYE.h);
  plate('eye', { t, cam, grey: .45, reveal: NEVER, ...tr });
  // the upper lid: shut, a flutter at the first buzz, then it opens wide on the second
  const open = Math.max(.18 * Math.sin(Math.PI * seg(t, .3, .55)), eo(seg(t, 1.05, 1.5)));
  const edge = lerp(ey + 40, ey - 175, open);
  if (open < .97) {
    // the lid covers the almond of the eye from its upper curve down to the lash line
    const q = (a, c, b, u) => (1 - u) * (1 - u) * a + 2 * u * (1 - u) * c + u * u * b;
    const top = u => [q(ex - 280, ex - 40, ex + 290, u), q(ey + 10, ey - 150, ey - 10, u)];
    const bot = u => [q(ex - 280, ex + 20, ex + 290, u), q(ey + 10, ey + 140, ey, u)];
    const lash = [];
    for (let i = 0; i <= 22; i++) {
      const u = i / 22, [xt, yt] = top(u), [xb, yb] = bot(u), yl = lerp(yb, yt, open), x = (xt + xb) / 2;
      lash.push([x, yl]);
      if (yl - yt > 2) dyn.push({ x, y: (yt - 14 + yl) / 2, ang: Math.PI / 2, len: yl - yt + 18, wid: 34, c: hex(i % 2 ? '#34425a' : '#2e3a50'), c2: hex('#45567a'), seed: 900 + i, type: KNIFE, hgt: .9 });
    }
    for (let i = 0; i < lash.length - 1; i++) { const [x0, y0] = lash[i], [x1, y1] = lash[i + 1]; dyn.push({ x: (x0 + x1) / 2, y: (y0 + y1) / 2, ang: Math.atan2(y1 - y0, x1 - x0), len: Math.hypot(x1 - x0, y1 - y0) * 1.4, wid: 13, c: hex('#08070a'), seed: 930 + i, type: KNIFE }); }
  }
  flush({ t, cam, grey: .45, reveal: NEVER, run: 0 });
}
// S02 · the phone buzzing on the floor; a hand reaches in… and slams snooze
function phoneShake(t) { const b = buzzEnv(t); return [Math.sin(t * 190) * 7 * b, Math.cos(t * 170) * 5 * b, Math.sin(t * 150) * .012 * b]; }
function drawPhone(t, cam, { lit = 1, x = S.PHONE.at[0], y = S.PHONE.at[1], ang = S.PHONE.ang, shake = [0, 0, 0] } = {}) {
  const px = x + shake[0], py = y + shake[1], a = ang + shake[2];
  dyn.push({ x: px, y: py, ang: a + Math.PI / 2, len: S.PHONE.ph, wid: S.PHONE.pw, c: hex('#141416'), c2: hex('#1e1e22'), seed: 700, type: KNIFE, hgt: 1.2, skew: 0 });
  if (lit > 0) {
    dyn.push({ x: px, y: py, ang: a + Math.PI / 2, len: S.PHONE.ph * .9, wid: S.PHONE.pw * .84, c: mixc(hex('#141416'), hex('#c8dcf0'), lit), c2: mixc(hex('#141416'), hex('#e8f2ff'), lit), seed: 701, type: KNIFE, hgt: .5 });
  }
  return [px, py, a];
}
function setPhoneText(cam, px, py, a, lit, txt) {
  if (lit < .05) { phoneEl.style.opacity = 0; return; }
  const [sx, sy] = toScreen(cam, px, py);
  phoneEl.style.opacity = lit;
  phoneEl.style.transform = `translate(${sx}px,${sy}px) rotate(${a}rad) scale(${cam.zoom})`;
  phoneEl.innerHTML = `<div style="font-size:92px;font-weight:500;letter-spacing:.02em">${txt.time}</div><div style="font-size:30px;letter-spacing:.3em;margin-top:6px;opacity:.85">${txt.label}</div><div style="margin-top:150px;display:flex;gap:26px;justify-content:center;font-size:24px;letter-spacing:.12em"><span style="padding:10px 18px;border-radius:30px;background:rgba(90,100,112,.55)">SNOOZE</span><span style="padding:10px 18px;border-radius:30px;background:rgba(47,122,82,.7)">STOP</span></div>`;
}
function S02(t, tr) {
  if (t >= HIT.slam + .05) { setPhoneText(C(0, 0, 1), 0, 0, 0, 0); return 'black'; }   // hard silence: black
  const cam = C(1080, 600, lerp(1.0, 1.12, ss(seg(t, 2.6, 4.7))));
  plate('phone', { t, cam, grey: .5, reveal: NEVER, ...tr });
  const sh = phoneShake(t), [px, py, a] = drawPhone(t, cam, { shake: sh });
  // the hand: enters, hovers trembling, then slams down on SNOOZE
  const enter = eo(seg(t, 3.0, 3.75)), slam = ei(seg(t, 4.42, HIT.slam));
  const bx = px + Math.cos(a) * -62 - Math.sin(a) * 152, by = py + Math.sin(a) * -62 + Math.cos(a) * 152;   // the SNOOZE button
  const sx0 = 1950, sy0 = 1300, dl = Math.hypot(bx - sx0, by - sy0), dx = (bx - sx0) / dl, dy = (by - sy0) / dl, hs = 210;
  const hover = Math.sin(t * 23) * 5 * seg(t, 3.6, 4.4), back_ = lerp(70, 0, slam);
  const wx = lerp(sx0, bx - dx * (.8 * hs + back_), enter) + hover, wy = lerp(sy0, by - dy * (.8 * hs + back_), enter) + hover * .6;
  if (enter > 0) handTop(wx, wy, Math.atan2(dy, dx), hs, { press: slam, seed: 3 });
  flush({ t, cam, grey: .5, reveal: NEVER, run: 0 });
  setPhoneText(cam, px, py - 120, a, 1, { time: '4:51', label: 'FAJR' });
}
// S03 · title
function S03(t, tr) {
  const cam = C(W / 2, H / 2, 1);
  if (t > HIT.titleIn) plate('title', { t, cam, M: TR(210, 300), grey: 0, appear: HIT.titleIn, appDur: 1.4, noUnder: true });
  titleSub.style.opacity = String(ss(seg(t, 7.2, 7.9)) * (1 - ss(seg(t, 9.5, 9.9))));
}
// the sleeper: a blanket hill on the bed that breathes, hair on the pillow
function sleeper(t, o) {
  const br = Math.sin(t * Math.PI * 2 / 4.2) * 5;
  const pts = [[620, 708], [760, 686 - br], [900, 690 - br * .6], [1040, 700], [1180, 716]];
  for (let i = 0; i < pts.length; i++) dyn.push({ x: pts[i][0], y: pts[i][1] + 22, ang: (i - 2) * .03, len: 190, wid: 110 - Math.abs(i - 1) * 10, c: hex('#9aa6b8'), c2: hex('#6e7a8c'), seed: 600 + i, type: KNIFE, hgt: 1.1 });
  dyn.push({ x: 900, y: 790, ang: 0, len: 760, wid: 90, c: hex('#7a8698'), c2: hex('#5a6678'), seed: 606, type: KNIFE });
  dyn.push({ x: 590, y: 668, ang: -.3, len: 90, wid: 70, c: hex('#17120f'), seed: 607, type: DAB, hgt: 1.2 });
  flush(o);
}
function roomPost(base, extra = {}) { return { ...POST[base], ...extra }; }
// S04 · grey dawn bedroom, the one coloured thing in the corner
function S04(t, tr) {
  const k = ss(seg(t, 10, 20));
  const cam = inside(C(lerp(1056, 1180, k), lerp(600, 640, k), lerp(.93, 1.04, k)), S.ROOM.w, S.ROOM.h);
  const o = { t, cam, grey: 1, reveal: NEVER };
  plate('room', { ...o, ...tr });
  sleeper(t, o);
  // the phone's faint glow on the floor by the bed
  dyn.push({ x: S.ROOM.phone[0], y: S.ROOM.phone[1], ang: -.1, len: 70, wid: 34, c: hex('#141416'), seed: 610, type: KNIFE });
  flush(o);
  matRolled(1900, 905, 300, 62, {}); flush({ t, cam, grey: 0, run: 0 });
}
// S05 · the phone again: snooze, and the minutes roll
function S05(t, tr) {
  const cam = C(1100, 620, lerp(1.08, 1.16, seg(t, 20, 26)));
  const day = ss(seg(t, 22.8, 25.8));
  plate('phone', { t, cam, grey: .8, reveal: NEVER, ...tr });
  const ring = t < HIT.snooze2 ? buzzEnv(t - 19.3) : 0;
  const lit = t < HIT.snooze2 + .05 ? 1 : t < 23 ? .25 : .8;
  const [px, py, a] = drawPhone(t, cam, { lit, shake: [Math.sin(t * 190) * 6 * ring, Math.cos(t * 170) * 4 * ring, 0] });
  const enter = eo(seg(t, 20.9, 21.6)) * (1 - ei(seg(t, 22.4, 23.0))), press = Math.sin(Math.PI * seg(t, 21.75, 22.2));
  if (enter > 0) handTop(lerp(1900, px + 140, enter), lerp(1250, py + 470, enter), -2.05, 210, { press, seed: 4 });
  flush({ t, cam, grey: .8, reveal: NEVER, run: 0 });
  // morning light creeps across the boards
  for (let i = 0; i < 6; i++) dyn.push({ x: lerp(300, 900, day) + i * 120, y: 900 + i * 30, ang: -.5, len: 500, wid: 120, c: hex('#f4dcae'), seed: 620 + i, type: BRUSH, alpha: .14 * day, hgt: .05 });
  flush({ t, cam, grey: 0, run: 0 });
  const m = Math.floor(lerp(2, 48, ei(seg(t, 23.0, 25.6))));
  setPhoneText(cam, px, py - 120, a, lit, { time: '5:' + String(m).padStart(2, '0'), label: t < 23 ? 'FAJR · SNOOZED' : 'FAJR · MISSED' });
}
// S06 · sunrise through the window: locked frame, the light moves
function S06(t, tr) {
  const cam = C(1056, 600, .96);
  const k = seg(t, 26, 38);
  plate('win', { t, cam, grey: 1, reveal: NEVER, ...tr });
  const sx = S.WIN.sunX, sy = lerp(S.WIN.roofY - 200, S.WIN.roofY - 380, ss(seg(t, 26.3, 38)));
  const a = ss(seg(t, 26.3, 27.5));
  dyn.push({ x: sx, y: sy, ang: 0, len: 110, wid: 110, c: hex('#fff6dc'), seed: 630, type: DAB, alpha: a, hgt: .3 });
  for (let i = 0; i < 14; i++) { const r = 90 + (i % 5) * 40, th = i * 2.4; dyn.push({ x: sx + Math.cos(th) * r, y: sy + Math.sin(th) * r * .8, ang: th + Math.PI / 2, len: 150, wid: 60, c: hex('#f8e8c8'), seed: 631 + i, type: KNIFE, alpha: a * .22 * (1 - (i % 5) / 6), hgt: .2 }); }
  flush({ t, cam, grey: .55, reveal: NEVER });
  // the beam crosses the floor and climbs the wall, touching the rolled mat on its way
  const bx = lerp(-200, 2300, ss(seg(t, 26.5, 38))), bw = 420;
  for (let i = 0; i < 9; i++) dyn.push({ x: bx + i * 40 - 160, y: 1000 + (i % 3) * 50, ang: -.62, len: 560, wid: bw * .35, c: hex('#f6e0b8'), c2: hex('#f8e8c8'), seed: 640 + i, type: BRUSH, alpha: .16 * a, hgt: .03 });
  flush({ t, cam, grey: .3, reveal: NEVER });
  const glow = Math.exp(-Math.pow((bx - S.WIN.mat[0]) / 300, 2));
  matRolled(S.WIN.mat[0], S.WIN.mat[1], 330, 66, { alpha: 1 }); flush({ t, cam, grey: 0, run: 0 });
  if (glow > .02) { for (let i = 0; i < 4; i++) dyn.push({ x: S.WIN.mat[0] + (i - 1.5) * 18, y: S.WIN.mat[1] - 170, ang: Math.PI / 2, len: 300, wid: 24, c: hex('#ffe8a0'), seed: 650 + i, type: KNIFE, alpha: .3 * glow, hgt: .4 }); flush({ t, cam, grey: 0, run: 0 }); }
  return { expo: lerp(.74, 1.0, ss(k)), lightCol: [1, lerp(.85, .94, k), lerp(.68, .86, k)] };
}
// a crowd of side-view walkers for the city
const GREYS = ['#4a4a52', '#6a5a50', '#3a4048', '#7a7068', '#2e3036', '#5a5048', '#8a8278'];
function crowdSide(t, list, cam, o) {
  for (const w of list) {
    const x = w.x0 + (t - w.t0) * w.v, ph = (t - w.t0) * Math.abs(w.v) / (w.s * .33);
    const pose = { ...walkPose(ph, 0), f: Math.sign(w.v) };
    man(dyn, pose, x, w.y + bob(ph) * w.s, w.s, { outfit: { ...OUTFIT.day, top: w.c, top2: w.c, pants: w.seed % 3 ? '#2a2a30' : '#4a4440', beard: w.seed % 2 ? null : OUTFIT.day.beard, hair: w.seed % 4 === 1 ? '#5a4a40' : OUTFIT.day.hair, scarf: w.seed % 5 === 2 ? '#6a5a58' : null, long: w.seed % 5 === 2 ? 1 : 0 }, seed: w.seed });
  }
  flush(o);
}
const CITYWALK = Array.from({ length: 16 }, (_, i) => {
  const y = 640 + (i % 6) * 90 + hash(i) * 40, s = lerp(150, 560, (y - 600) / 600), dir = hash(i * 3) > .5 ? 1 : -1;
  return { x0: 300 + hash(i * 7) * 2100, y, s, v: dir * (60 + hash(i * 5) * 50) * s / 300, t0: 38, c: GREYS[i % GREYS.length], seed: 30 + i };
}).sort((a, b) => a.y - b.y);
// whip-pan: horizontal paint smears sweep across the frame
function whip(t, t0, dir = 1, dur = .4) {
  const k = seg(t, t0 - dur / 2, t0 + dur / 2); if (k <= 0 || k >= 1) return;
  const a = Math.sin(Math.PI * k);
  for (let i = 0; i < 36; i++) dyn.push({ x: (hash(i) * 2400 - 240) + dir * (k - .5) * 1400, y: (i + .5) / 36 * H, ang: 0, len: 600 + hash(i * 2) * 600, wid: 46, c: hex(['#8a8478', '#5a5650', '#b8b0a0', '#3a3a40'][i % 4]), seed: 960 + i, type: KNIFE, alpha: a * .95, hgt: .5 });
  flush({ t, grey: 1, reveal: NEVER, run: .4 });
}
// S07 · the city at noon
function S07(t, tr) {
  const k = eo(seg(t, 38, 38.45)), tr2 = seg(t, 38.45, 44);
  const cam = inside(C(lerp(500, 1250, k) + tr2 * 260, 640, 1.0), S.CITY.w, S.CITY.h);
  const o = { t, cam, grey: 1, reveal: NEVER };
  plate('city', { ...o, ...tr });
  crowdSide(t, CITYWALK, cam, { ...o, run: .2 });
  whip(t, 38.0, -1);
}
// S08 · the desk: the phone lights up, he flips it face down on the beat
function S08(t, tr) {
  const k = ss(seg(t, 44, 56));
  const cam = inside(C(lerp(1080, 1010, k), lerp(560, 600, k), lerp(1.16, 1.0, k)), S.DESK.w, S.DESK.h);
  const o = { t, cam, grey: 1, reveal: NEVER };
  plate('desk', { ...o, ...tr });
  // the phone, propped by the monitor; lights at phoneLight, flipped at phoneFlip
  const [qx, qy] = S.DESK.phone, flip = ss(seg(t, HIT.phoneFlip - .18, HIT.phoneFlip + .05));
  const lit = t > HIT.phoneLight ? (1 - flip) * (.8 + .2 * Math.sin((t - HIT.phoneLight) * 9)) : 0;
  const ang = lerp(-1.32, 0, flip), cy = lerp(qy - 60, qy - 6, flip);
  dyn.push({ x: qx, y: cy, ang, len: 130, wid: lerp(60, 14, flip), c: hex('#18181c'), seed: 660, type: KNIFE, hgt: 1.2 });
  if (lit > 0) { dyn.push({ x: qx - 6, y: cy, ang, len: 112, wid: 46, c: hex('#d8ecff'), seed: 661, type: KNIFE, alpha: lit, hgt: .5 }); dyn.push({ x: qx - 40, y: cy, ang: 0, len: 260, wid: 220, c: hex('#bcd8f0'), seed: 662, type: DAB, alpha: .12 * lit, hgt: .1 }); }
  flush(o);
  // him: seated in profile, typing; reaches and flips the phone
  const reach = ss(seg(t, 50.3, 50.95)) * (1 - ss(seg(t, 51.6, 52.4)));
  let pose = blend(POSE.desk, POSE.deskReach, reach);
  const typing = t < 50.2 || t > 52.4 ? Math.sin(t * 17) * .05 : 0;
  pose.arms[0][1] += typing; pose.arms[1][1] -= typing;
  if (t > HIT.phoneLight && t < 50.3) pose.neck += .12 * ss(seg(t, HIT.phoneLight, HIT.phoneLight + .4));   // a glance
  man(dyn, pose, S.DESK.seat[0], S.DESK.seat[1], S.DESK.s, { seed: 5, hipAt: true });
  flush({ ...o, run: 0 });
  // a colleague crosses close to the lens
  if (t > 53.6 && t < 54.9) { const kk = (t - 53.6) / 1.3, ph = (t - 53.6) * 8; man(dyn, { ...walkPose(ph), f: -1 }, lerp(2400, -400, kk), 1420, 1250, { outfit: { ...OUTFIT.day, top: '#3a3c44', pants: '#24242a' }, seed: 9 }); flush({ ...o, run: 0, grey: 1 }); }
}
// S09 · the clock eats the day
function S09(t, tr) {
  const k = ss(seg(t, 56, 68));
  const [cx, cy] = S.CLOCK.c, cam = inside(C(lerp(1056, cx, k), lerp(594, cy, k), lerp(.96, 1.45, ei(seg(t, 56, 68)))), S.CLOCK.w, S.CLOCK.h);
  const o = { t, cam, grey: 1, reveal: NEVER };
  plate('clock', { ...o, ...tr });
  // blind shadows sweep and lengthen across the wall as the afternoon goes
  const sh = ei(seg(t, 56.5, 67.8)), ang = lerp(-1.1, -.35, sh);
  for (let i = 0; i < 9; i++) dyn.push({ x: lerp(-200, 900, sh) + i * 150, y: 300 + i * 60, ang, len: 2600, wid: 46, c: hex('#3a3430'), seed: 670 + i, type: BRUSH, alpha: .22, hgt: .02 });
  flush(o);
  const m = 41 + 249 * ei(seg(t, 56.6, 67.6));          // 12:41 → 16:50, accelerating
  const am = m / 60 * Math.PI * 2, ah = (12 + m / 60) / 12 * Math.PI * 2;
  for (const [a, l, w, c, sd] of [[ah, 190, 26, '#1e1a18', 1], [am, 280, 16, '#1e1a18', 2]]) dyn.push({ x: cx + Math.sin(a) * l * .4, y: cy - Math.cos(a) * l * .4, ang: a - Math.PI / 2, len: l, wid: w, c: hex(c), seed: 680 + sd, type: KNIFE, taper: .5, hgt: 1.3 });
  const sa = (t - 56) * Math.PI * 2 / 60 * (1 + 40 * ei(seg(t, 56, 68)));
  dyn.push({ x: cx + Math.sin(sa) * 120, y: cy - Math.cos(sa) * 120, ang: sa - Math.PI / 2, len: 320, wid: 6, c: hex('#8a2a22'), seed: 683, type: LINE, hgt: 1.2 });
  dyn.push({ x: cx, y: cy, ang: 0, len: 34, wid: 34, c: hex('#1e1a18'), seed: 684, type: DAB });
  flush({ ...o, run: 0 });
  return { light: [lerp(-.2, -.9, sh), lerp(-.8, -.2, sh), lerp(.7, .4, sh)], expo: lerp(1.05, .86, sh), lightCol: [1, lerp(.97, .84, sh), lerp(.92, .7, sh)] };
}
// rain streaks over a frame
function rain(t, { n = 160, alpha = .45, seed = 1, slant = .12, speed = 2200, len = 70 } = {}) {
  for (let i = 0; i < n; i++) { const ph = ((t * speed / 1300 + hash(i * 1.7 + seed)) % 1), x = hash(i * 3.3 + seed) * 2100 - 90 + ph * slant * 1300, y = ph * 1300 - 110; dyn.push({ x, y, ang: Math.PI / 2 - slant, len: len * (.7 + hash(i) * .6), wid: 2.2, c: [.86, .88, .94], seed: i + seed * 300, type: LINE, alpha: alpha * (.5 + hash(i * 9) * .5), hgt: .2 }); }
  flush({ t, grey: 1, reveal: NEVER, hgt: .3 });
}
// S10 · in the car: rain, wipers, the dome ahead
const WIPE = Array.from({ length: 12 }, (_, i) => beat('asr', 2 + i * 2));
function S10(t, tr) {
  const j = jit(t, 8, 1.3, 2), k = ss(seg(t, 68, 80));
  const cam = inside(C(1056 + j[0] + k * 60, 594 + j[1], lerp(1.0, 1.1, k)), S.CAR.w, S.CAR.h);
  const o = { t, cam, grey: 1, reveal: NEVER };
  plate('car', { ...o, ...tr });
  // the dome catches the last green-gold light: the one colour on the road
  const [dx, dy] = S.CAR.dome, gl = .6 + .4 * Math.sin(t * 1.3);
  for (let i = 0; i < 6; i++) dyn.push({ x: dx - 70 + i * 22, y: dy - 50 + Math.abs(i - 2.5) * 14, ang: -.9 + i * .3, len: 70, wid: 18, c: hex(i % 2 ? '#e8c860' : '#5ab088'), seed: 690 + i, type: KNIFE, alpha: .85 * gl, hgt: 1.2 });
  flush({ ...o, grey: 0, run: 0 });
  // brake lights pulse
  for (const [x, y] of [[520, 610], [760, 610], [990, 588], [1130, 588], [1360, 625], [1640, 625]]) dyn.push({ x, y, ang: 0, len: 40, wid: 22, c: hex('#e8dcd8'), seed: 695 + x, type: DAB, alpha: .7 + .3 * Math.sin(t * 2 + x), hgt: .6 });
  flush({ ...o, run: 0 });
  // drops gather on the glass; the wipers clear them on the beat
  const lastW = WIPE.filter(w => w <= t).pop() ?? 66;
  for (let i = 0; i < 120; i++) { const born = lastW + hash(i * 1.3) * 1.2; if (t < born) continue; const x = 100 + hash(i * 2.1) * 1900, y = 100 + hash(i * 5.7) * 560; dyn.push({ x, y, ang: 1.4, len: 10 + hash(i) * 14, wid: 9 + hash(i * 3) * 8, c: hex('#c8ccd4'), c2: hex('#5a5c66'), seed: 700 + i, type: DAB, alpha: .75, hgt: 1.3 }); }
  for (const w of WIPE) { const kk = seg(t, w - .25, w + .25); if (kk <= 0 || kk >= 1) continue; for (const [px, s] of [[620, 1], [1420, 1]]) { const a = -Math.PI + Math.PI * Math.sin(Math.PI * kk) * .95; dyn.push({ x: px + Math.cos(a) * 380, y: 700 + Math.sin(a) * 380, ang: a, len: 760, wid: 16, c: hex('#0e0e10'), seed: 830 + px, type: KNIFE, hgt: 1.2 }); } }
  flush({ ...o, run: 0, wet: 1 });
  rain(t, { n: 60, alpha: .25, seed: 3, slant: .05, speed: 1600 });
  // the back of his head and his shoulder, dark against the windscreen
  manBack(dyn, 360, 1400, 950, { seed: 11, look: .25 + .1 * Math.sin(t * .7) }); flush({ ...o, run: 0 });
  const [csx, csy] = toScreen(cam, 1510, 795);
  carEl.style.opacity = 1; carEl.style.transform = `translate(${csx}px,${csy}px) translate(-50%,-50%) scale(${cam.zoom})`;
}
// S11 · at the gate: the closest refusal
function S11(t, tr) {
  const k = ss(seg(t, 80, 90.0));
  const cam = inside(C(1056, lerp(660, 600, k), lerp(.98, 1.32, k)), S.GATE.w, S.GATE.h);
  const o = { t, cam, grey: 1, reveal: NEVER };
  plate('gate', { ...o, ...tr });
  // the doorway's warm light spills onto the wet stone (painted light, not colour)
  for (let i = 0; i < 7; i++) dyn.push({ x: 1056 + (i - 3) * 60, y: 1000 + i * 22, ang: Math.PI / 2, len: 260, wid: 40, c: hex('#f0d0a0'), seed: 720 + i, type: BRUSH, alpha: .25, hgt: .1 });
  flush(o);
  const look = ss(seg(t, 88.4, 89.6)) * .9, sway = Math.sin(t * .9) * .4;
  manBack(dyn, 1056, 1130, 640, { sway, breath: Math.sin(t * 1.5), seed: 13, look });
  flush({ ...o, run: 0 });
  rain(t, { n: 110, alpha: .32, seed: 5, slant: .1 });
}
// S12 · he walks away, the gate light behind him
function S12(t, tr) {
  const x = lerp(820, 1900, seg(t, 90, 98)), ph = (t - 90) * 3.2;
  const cam = inside(C(x + 120, 620, 1.04), S.STREET.w, S.STREET.h);
  const o = { t, cam, grey: 1, reveal: NEVER };
  plate('street', { ...o, ...tr });
  for (let i = 0; i < 8; i++) dyn.push({ x: 180 + (i % 2) * 40, y: 600 + i * 50, ang: Math.PI / 2, len: 160, wid: 80, c: hex('#f4d4a0'), seed: 740 + i, type: BRUSH, alpha: .3, hgt: .1 });
  // his reflection in the wet street, then him
  man(dyn, { ...walkPose(ph), f: 1 }, x, S.STREET.ground + 6 - bob(ph) * 520, 520, { seed: 15, alpha: .25 });
  flush({ ...o, M: [1, 0, 0, -1, 0, 2 * S.STREET.ground + 30], run: .6 });
  const pose = { ...walkPose(ph), f: 1 }; pose.neck = .35; pose.torso = .14;
  man(dyn, pose, x, S.STREET.ground + bob(ph) * 520, 520, { seed: 15 });
  flush({ ...o, run: 0 });
  rain(t, { n: 120, alpha: .3, seed: 7 });
}
// S13 · the rooftop at sunset: tilt up from the puddle
function S13(t, tr) {
  const up = eio(seg(t, 98, 102.6)), push = ss(seg(t, 102.6, 110));
  const cam = inside(C(lerp(1100, 1150, up), lerp(1760, 960, up), lerp(1.0, 1.16, push)), S.ROOF.w, S.ROOF.h);
  const o = { t, cam, grey: .5, reveal: NEVER };
  plate('roof', { ...o, ...tr });
  const look = ss(seg(t, 107.6, 109.2));
  const pose = blend(POSE.ledgeUp, POSE.ledge, Math.max(.35, look)); pose.f = -1;
  man(dyn, pose, S.ROOF.man[0], S.ROOF.man[1] - 4, 600, { seed: 17, hipAt: true });
  flush({ ...o, run: 0 });
  // swifts wheel across the sky
  for (let i = 0; i < 7; i++) { const a = t * .9 + i; dyn.push({ x: 900 + Math.cos(a) * (300 + i * 40), y: 380 + Math.sin(a * 1.3) * 120 + i * 20, ang: a, len: 26, wid: 8, c: hex('#1a1220'), seed: 760 + i, type: KNIFE, taper: .6 }); }
  flush({ ...o, run: 0 });
}
// S14 · overhead: the crowd flows around an old man praying on cardboard
const OLD = [[110, 0], [112.2, 0], [113.0, 1], [114.4, 1], [115.2, 2], [117.4, 2], [118.0, 3], [118.8, 3], [119.4, 2], [121.4, 2], [122.0, 3], [124, 3]];
const oldState = t => key(t, OLD.map(([a, b]) => [a, b, ss]));
const CROWD = Array.from({ length: 64 }, (_, i) => ({ lane: 1140 + hash(i * 1.1) * 560, v: (hash(i * 2.3) > .5 ? 1 : -1) * (150 + hash(i * 3.7) * 90), x0: hash(i * 4.9) * 2700, c: GREYS[i % GREYS.length], seed: 100 + i, r: 50 + hash(i * 6.1) * 12 }));
function S14(t, tr) {
  const k = ss(seg(t, 110, 124));
  const [ox, oy] = S.TOP.old;
  const kp = eio(seg(t, 110, 124));
  const cam = { x: lerp(1350, ox, kp), y: lerp(1400, oy, kp), zoom: lerp(.86, 1.75, kp), rot: lerp(.45, 0, kp) };   // descend and settle on him
  const o = { t, cam, grey: 1, reveal: NEVER };
  plate('top', { ...o, ...tr });
  oldManTop(dyn, ox, oy, 150, oldState(t), { seed: 5 });
  flush({ ...o, grey: 0, reveal: -1e6, run: 0 });
  for (const p of CROWD) {
    let x = ((p.x0 + (t - 110) * p.v) % 2900 + 2900) % 2900 - 100, y = p.lane;
    const dx = x - ox, dy = y - oy, d = Math.hypot(dx, dy * 1.4), R0 = 230;
    if (d < R0 + 160) y += Math.sign(dy || 1) * (R0 + 160 - d) * .9;          // parting around him
    topPerson(dyn, x, y, p.r, { ang: p.v > 0 ? 0 : Math.PI, coat: p.c, seed: p.seed, ph: (t - 110) * Math.abs(p.v) / 40 });
  }
  flush({ ...o, run: 0 });
  // cars crossing on the road above
  for (let i = 0; i < 3; i++) { const x = ((300 + i * 900 + (t - 110) * 420 * (i % 2 ? -1 : 1)) % 3200 + 3200) % 3200 - 250; dyn.push({ x, y: 620 + i * 160, ang: 0, len: 320, wid: 150, c: hex(['#3a3a42', '#5a5a62', '#2a2a30'][i]), c2: hex('#1e1e24'), seed: 790 + i, type: KNIFE, hgt: 1.2 }); }
  flush({ ...o, run: 0 });
}
// eyelid over the profile eye (0 open, 1 closed)
function lid(c, close, o) {
  const [ex, ey] = S.FACE.eye;
  if (close <= .02) return;
  dyn.push({ x: ex - 4, y: lerp(ey - 36, ey - 6, close), ang: -.14, len: 160, wid: lerp(18, 62, close), c: hex(c), c2: hex(c), seed: 810, type: DAB, hgt: 1 });
  dyn.push({ x: ex - 6, y: lerp(ey - 14, ey + 22, close), ang: -.12 + close * .1, len: 140, wid: 10, c: hex('#2a1812'), seed: 811, type: KNIFE, bend: close * .25 });
  flush(o);
}
// S15 · his face; the silence; he rises
function S15(t, tr) {
  const [ex, ey] = S.FACE.eye, push = ss(seg(t, 124, 127)), rise = ei(seg(t, HIT.rise, 131.05));
  const cam = inside(C(lerp(1000, ex + 200, push), lerp(560, ey + 60, push), lerp(1.0, 1.32, push)), S.FACE.w, S.FACE.h);
  const M = TR(-rise * 260, -rise * 1100);
  const o = { t, cam, M, grey: .35, reveal: NEVER };
  plate('face', { ...o, ...tr });
  const close = Math.max(Math.sin(Math.PI * seg(t, 125.3, 125.55)), ss(seg(t, 127.3, 128.0)) * (1 - ss(seg(t, 128.45, 128.75))));
  lid('#b87048', close, o);
  // after the rise: the empty frame, sunset light
  const kk = { light: [lerp(-.95, -.98, push), -.12, lerp(.35, .2, push)], norm: lerp(4.5, 7.5, push), lightCol: [1, .78, .56], expo: lerp(1.02, 1.1, push) };
  if (t >= HIT.silence0 && t < HIT.silence1) kk.expo = 1.0;
  return kk;
}
// S16 · he runs
function S16(t, tr) {
  const x = lerp(300, 2350, seg(t, 131, 136)), ph = (t - 131) * 9.4;
  const cam = inside(C(x + 140, 640, 1.0), S.STREET.w, S.STREET.h);
  const o = { t, cam, grey: .3, reveal: NEVER };
  plate('dusk', { ...o, ...tr });
  man(dyn, { ...walkPose(ph, 1), f: 1 }, x, S.STREET.ground + bob(ph, 1) * 540, 540, { seed: 19 });
  flush({ ...o, run: 0 });
}
// S17 · wudu: water over his hands. The water is the first colour he touches
function S17(t, tr) {
  const cam = inside(C(1056, lerp(640, 680, seg(t, 136, 140)), lerp(1.0, 1.1, ss(seg(t, 136, 140)))), S.BASIN.w, S.BASIN.h);
  const o = { t, cam, grey: 1, reveal: NEVER };
  plate('basin', { ...o, ...tr });
  const [tx, ty] = S.BASIN.tap, on = ss(seg(t, HIT.water - .05, HIT.water + .25));
  if (on > 0) for (let i = 0; i < 14; i++) { const ph = (t * 3 + i / 14) % 1; dyn.push({ x: tx + Math.sin(i * 2.1 + t * 9) * 5, y: ty + 40 + ph * 520, ang: Math.PI / 2, len: 70, wid: 26 * on, c: hex(i % 3 ? '#9ad6e6' : '#e8f8ff'), c2: hex('#5ab0cc'), seed: 840 + i, type: KNIFE, alpha: .85, hgt: .9 }); }
  // hands rub under the stream, one over the other
  const r = Math.sin((t - 136) * 7.5), hy = 620 + Math.sin((t - 136) * 3.7) * 12;
  for (const [s, sd] of [[-1, 1], [1, 2]]) {
    const hx = tx + s * (70 + r * 30 * s), y = hy + (s > 0 ? 18 : 0);
    const ax = tx + s * 760, ay = 1260, ang = Math.atan2(y + 40 - ay, hx + s * 120 - ax);
    dyn.push({ x: (ax + hx + s * 120) / 2, y: (ay + y + 40) / 2, ang, len: Math.hypot(hx + s * 120 - ax, y + 40 - ay) + 40, wid: 170, c: hex('#3f4e58'), c2: hex('#2e3a42'), seed: 850 + sd, type: KNIFE, hgt: 1.1 });
    dyn.push({ x: hx + s * 120, y: y + 40, ang, len: 120, wid: 100, c: hex('#8e624a'), seed: 852 + sd, type: KNIFE, hgt: 1.1 });   // wrist
    dyn.push({ x: hx + s * 30, y, ang: ang + Math.PI, len: 190, wid: 130, c: hex('#a3755a'), c2: hex('#8a604a'), seed: 853 + sd, type: DAB, hgt: 1.2 });   // palm
    for (let f = 0; f < 4; f++) dyn.push({ x: hx - s * 80, y: y - 36 + f * 24, ang: s > 0 ? Math.PI + (f - 1.5) * .08 : (f - 1.5) * .08, len: 120, wid: 26, c: hex('#b07e62'), c2: hex('#9a6a50'), seed: 856 + sd * 10 + f, type: KNIFE, taper: .3, hgt: 1.1 });
    dyn.push({ x: hx + s * 10, y: y - 70, ang: s > 0 ? Math.PI + .6 : -.6, len: 90, wid: 30, c: hex('#b07e62'), seed: 866 + sd, type: KNIFE, hgt: 1.1 });   // thumb
  }
  flush({ ...o, grey: 1, reveal: HIT.water + .3, revDur: .6, run: 0 });
  if (on > 0) { for (let i = 0; i < 26; i++) { const a = (t * 2 + hash(i)) % 1, th = -Math.PI * (.15 + .7 * hash(i * 3)); dyn.push({ x: tx + Math.cos(th) * a * 260, y: 650 + Math.sin(th) * a * 160 + a * a * 300, ang: th, len: 18, wid: 14, c: hex(i % 2 ? '#bfe8f4' : '#ffffff'), seed: 870 + i, type: DAB, alpha: (1 - a) * on, hgt: .8 }); } flush({ t, cam, grey: 0, run: 0 }); }
}
// S18 · the room at night: the mat unrolls and lays colour back into the room
function S18(t, tr) {
  const cam = inside(C(1150, 640, lerp(1.0, 1.06, ss(seg(t, 140, 152)))), S.ROOM.w, S.ROOM.h);
  const rv = HIT.matUnroll;
  const o = { t, cam, grey: 1, reveal: rv, revDur: .25, revC: [S.ROOM.mat[0], S.ROOM.mat[1], 1000] };
  plate('room', { ...o, ...tr });
  dyn.push({ x: 900, y: 760, ang: 0, len: 780, wid: 70, c: hex('#c8b8a0'), c2: hex('#a89880'), seed: 870, type: KNIFE });   // made bed
  flush(o);
  const u = eo(seg(t, rv - .4, rv + .7));
  matFlat(1380, 1950, S.ROOM.mat[1], 92, u); flush({ t, cam, grey: 0, run: 0 });
  // him: kneeling with the rolled mat, he pushes it open, then stands at its edge
  const push = ss(seg(t, rv - 1.0, rv - .2)) * (1 - ss(seg(t, rv + .3, rv + 1.2)));
  const up = ss(seg(t, 147.2, 149.2));
  let pose = blend(blend(POSE.kneel, POSE.kneelPush, push), POSE.stand, up); pose.f = 1;
  if (up > .9) pose = blend(pose, POSE.qiyam, ss(seg(t, 150.2, 151.4)));
  man(dyn, pose, lerp(1260, 1330, up), S.ROOM.mat[1] + 30, 520, { outfit: 'prayer', seed: 21 });
  flush({ t, cam, grey: 1, reveal: rv + .35, revDur: .3, run: 0 });
  return { light: [-.5, -.5, .7], lightCol: [1, .86, .66], expo: lerp(.86, 1.0, ss(seg(t, rv, rv + 1.5))), sat: lerp(.9, 1.06, ss(seg(t, rv, rv + 1.5))) };
}
// S19 · prayer: a long, still take. The light drops to a grazing angle at the prostration
const PRAYK = [[152, 'qiyam'], [153.6, 'qiyam'], [154.3, 'ruku'], [155.2, 'ruku'], [155.8, 'stand'], [155.95, 'stand'], [156.8, 'sujud'], [159.5, 'sujud'], [160.3, 'jalsa'], [161.0, 'jalsa'], [161.8, 'sujud'], [164, 'sujud']];
function prayPose(t) {
  for (let i = 0; i < PRAYK.length - 1; i++) { const [a, pa] = PRAYK[i], [b, pb] = PRAYK[i + 1]; if (t < b) return blend(POSE[pa], POSE[pb], eio(seg(t, a, b))); }
  return POSE.sujud;
}
function S19(t, tr) {
  const cam = C(1056, 594, .99);
  const o = { t, cam, grey: 0, reveal: -1e6 };
  plate('pray', { ...o, ...tr });
  matFlat(560, 1500, S.PRAY.ground + 26, 36, 1); flush({ ...o, run: 0 });
  const p = prayPose(t); p.f = 1;
  const down = p.torso > 1.7;
  man(dyn, p, 760, S.PRAY.ground + 14, S.PRAY.s, { outfit: 'prayer', seed: 23, headDown: down });
  flush({ ...o, run: 0 });
  const g = ss(seg(t, 156.4, 157.6)) * (1 - ss(seg(t, 160.2, 162)));
  return { light: [lerp(-.6, -.97, g), lerp(-.5, -.08, g), lerp(.7, .22, g)], norm: lerp(3.4, 7.5, g), expo: lerp(1.0, 1.12, g), lightCol: [1, lerp(.88, .8, g), lerp(.7, .55, g)] };
}
// S20 · peace: eyes closed, lamp light; pull back
function S20(t, tr) {
  const [ex, ey] = S.FACE.eye, k = ss(seg(t, 164, 170));
  const cam = inside(C(lerp(ex + 180, 1056, k), lerp(ey + 40, 594, k), lerp(1.35, 1.0, k)), S.FACE.w, S.FACE.h);
  const o = { t, cam, grey: 0, reveal: -1e6 };
  plate('face', { ...o, ...tr });
  lid('#c07850', 1, { ...o, run: 0 });
  return { light: [-.7, -.4, .6], lightCol: [1, .86, .66], expo: 1.0 };
}
// S21 · next dawn, in colour: awake before it calls. Then the light goes out.
function S21(t, tr) {
  const k = ss(seg(t, 170, 176));
  const cam = inside(C(lerp(1000, 780, k), lerp(620, 700, k), lerp(.95, 1.32, k)), S.ROOM.w, S.ROOM.h);
  const o = { t, cam, grey: 0, reveal: -1e6 };
  if (t < HIT.endTitle) {
    plate('room', { ...o, ...tr });
    for (let i = 0; i < 7; i++) dyn.push({ x: 1700, y: 200 + i * 52, ang: 0, len: 330, wid: 62, c: hex(['#b8b0d0', '#d8b8c8', '#f0c8b0', '#f8d8a8', '#f8e0b8', '#f4d0a0', '#e8c098'][i]), seed: 890 + i, type: KNIFE, alpha: 1, hgt: .4 });
    flush({ ...o, run: 0 });
    dyn.push({ x: 1700, y: 370, ang: Math.PI / 2, len: 390, wid: 14, c: hex('#3a2a20'), seed: 897, type: KNIFE }); dyn.push({ x: 1700, y: 371, ang: 0, len: 350, wid: 12, c: hex('#3a2a20'), seed: 898, type: KNIFE });
    flush({ ...o, run: 0 });
    matFlat(1380, 1950, S.ROOM.mat[1], 92, 1); flush({ ...o, run: 0 });
    // him, sitting up in bed; reaches down and turns the alarm off before it rings
    const reach = ss(seg(t, 171.6, 172.5)) * (1 - ss(seg(t, 173.0, 173.8)));
    const pose = blend(POSE.bedSit, POSE.bedReach, reach); pose.f = 1;
    man(dyn, pose, 700, 735, 430, { outfit: 'prayer', seed: 25, hipAt: true });
    dyn.push({ x: 860, y: 745, ang: 0, len: 560, wid: 90, c: hex('#b8a6c0'), c2: hex('#8a7a98'), seed: 895, type: KNIFE, hgt: 1.1 });
    const lit = t > 172.0 && t < HIT.alarmOff ? 1 : 0;
    dyn.push({ x: S.ROOM.phone[0], y: S.ROOM.phone[1], ang: -.1, len: 70, wid: 34, c: hex(lit ? '#d8ecff' : '#141416'), seed: 896, type: KNIFE });
    flush({ ...o, run: 0 });
  }
  if (t > HIT.endTitle) plate('title', { t, cam: C(W / 2, H / 2, 1), M: TR(210, 300), grey: 0, appear: HIT.endTitle, appDur: 1.4, noUnder: true });
  const out = ss(seg(t, HIT.lightsOut, HIT.lightsOut + 1.0)), back = t > HIT.endTitle ? 1 : 0;
  return { light: [.7, -.4, .6], expo: lerp(.95, back ? 1.05 : .02, back ? 1 : out), ground: [.04, .035, .035] };
}

// ================= EDIT =================
// [shot id, fn, transition-in (0 = hard cut), look]
const EDIT = [
  ['S01', S01, 0, 'hook'], ['S02', S02, 0, 'hook'], ['S03', S03, 0, 'title'], ['S04', S04, .6, 'dawn'], ['S05', S05, 0, 'dawn'], ['S06', S06, .35, 'sun'],
  ['S07', S07, 0, 'noon'], ['S08', S08, .3, 'office'], ['S09', S09, 0, 'office'], ['S10', S10, .4, 'rain'], ['S11', S11, 0, 'rain'], ['S12', S12, 0, 'rain'],
  ['S13', S13, .5, 'dusk'], ['S14', S14, 0, 'dusk'], ['S15', S15, 0, 'dusk'], ['S16', S16, 0, 'dusk'], ['S17', S17, 0, 'water'],
  ['S18', S18, .5, 'night'], ['S19', S19, .35, 'night'], ['S20', S20, 0, 'night'], ['S21', S21, .5, 'dawnC'],
].map(([id, fn, d, look]) => ({ id, fn, d, look, t0: SHOTS.find(s => s.id === id).t0, t1: SHOTS.find(s => s.id === id).t1 }));

// ---------------- sound / cue events for the mixer (exported by events.mjs)
function events() {
  const ev = [];
  BUZZ.forEach(b => ev.push({ t: b, type: 'buzz' })); ev.push({ t: HIT.slam, type: 'slam' });
  ev.push({ t: HIT.drum1, type: 'drum' }); ev.push({ t: HIT.titleIn, type: 'knife', d: 1.4 });
  for (const s of EDIT) if (s.d > 0) ev.push({ t: s.t0, type: 'knife', d: s.d });
  ev.push({ t: 13.5, type: 'rustle' }); ev.push({ t: 17.8, type: 'rustle' });
  [19.3, 19.68, 20.06, 20.44, 20.82, 21.2].forEach(b => ev.push({ t: b, type: 'buzz', v: .6 })); ev.push({ t: HIT.snooze2, type: 'tap' }); ev.push({ t: 22.6, type: 'rustle' });
  ev.push({ t: HIT.whip1 - .2, type: 'whoosh' });
  ev.push({ t: HIT.phoneLight, type: 'ping' }); ev.push({ t: HIT.phoneFlip, type: 'flip' }); ev.push({ t: 53.6, type: 'steps', n: 4, dt: .3 });
  WIPE.forEach(w => ev.push({ t: w - .2, type: 'wiper' }));
  ev.push({ t: 76.5, type: 'horn' });
  for (let k = 0; k < 10; k++) ev.push({ t: 92.1 + k * .62, type: 'step', wet: 1, v: .8 - k * .04 });
  ev.push({ t: HIT.heart, type: 'heart' }); ev.push({ t: HIT.rise, type: 'rise' });
  for (let k = 0; k < 15; k++) ev.push({ t: 131.1 + k * (Math.PI / 9.4), type: 'step', run: 1 });
  ev.push({ t: HIT.water, type: 'water', d: 4.0 });
  ev.push({ t: HIT.matUnroll - .4, type: 'unroll' }); ev.push({ t: 147.4, type: 'rustle' }); ev.push({ t: 150.3, type: 'rustle', v: .5 });
  for (const [a] of PRAYK.slice(1)) ev.push({ t: a, type: 'cloth' });
  ev.push({ t: 156.75, type: 'knee' }); ev.push({ t: 161.75, type: 'knee' });
  ev.push({ t: 171.6, type: 'rustle' }); ev.push({ t: HIT.alarmOff, type: 'tap' });
  ev.push({ t: HIT.lightsOut, type: 'click' });
  return ev.sort((a, b) => a.t - b.t);
}

// ---------------- setup
export async function setup(canvas, ov, q) {
  await document.fonts.load('600 100px "Cormorant Garamond"'); await document.fonts.load('italic 500 40px "Cormorant Garamond"');
  E = new Impasto(canvas); dyn = new Strokes(8192); OV = ov;
  const dur = await (await fetch('audio/voice/dur.json')).json(), lines = await (await fetch('audio/lines.json')).json();
  for (const l of lines) { LINEDUR[l.id] = dur[l.id]; LINETXT[l.id] = l.text; }
  const css = (el, s) => { el.style.cssText = s; ov.appendChild(el); return el; };
  subEl = css(document.createElement('div'), 'position:absolute;left:0;right:0;bottom:64px;text-align:center;font-family:"Cormorant Garamond",serif;font-size:46px;font-weight:500;color:#f4ecdc;opacity:0;text-shadow:0 2px 10px rgba(0,0,0,.85),0 0 2px rgba(0,0,0,.9)');
  titleSub = css(document.createElement('div'), 'position:absolute;left:0;right:0;top:680px;text-align:center;font-family:"Cormorant Garamond",serif;font-style:italic;font-size:44px;letter-spacing:.14em;color:#d8c8a0;opacity:0');
  titleSub.textContent = 'one day · five prayers';
  phoneEl = css(document.createElement('div'), 'position:absolute;left:0;top:0;width:300px;margin-left:-150px;text-align:center;font-family:"Cormorant Garamond",serif;color:#1a2430;opacity:0;transform-origin:150px 0');
  carEl = css(document.createElement('div'), 'position:absolute;left:0;top:0;font-family:"Cormorant Garamond",serif;font-size:44px;color:#d8e0e8;opacity:0;letter-spacing:.06em');
  carEl.textContent = '5:14';
  // range: one shot, one scene, or the whole film
  let T0 = 0, T1 = FILM_DUR;
  if (q.get('shot')) { const s = SHOTS.find(s => s.id === q.get('shot').toUpperCase()); if (!s) throw new Error('unknown shot ' + q.get('shot')); T0 = s.t0; T1 = s.t1; }
  if (q.get('scene')) { const ss_ = SHOTS.filter(s => s.scene === q.get('scene').toLowerCase()); if (!ss_.length) throw new Error('unknown scene ' + q.get('scene')); T0 = ss_[0].t0; T1 = ss_[ss_.length - 1].t1; }
  window.DUR = +(T1 - T0).toFixed(3); window.T0 = T0;
  window.EV = events().filter(e => e.t >= T0 && e.t < T1).map(e => ({ ...e, t: +(e.t - T0).toFixed(4) }));
  window.TEXTS = tt => texts(tt + T0);
  return tt => frame(tt + T0);
}
function subtitleAt(t) {
  for (const [id, t0] of Object.entries(LINES)) { const t1 = t0 + Math.max(1.8, LINEDUR[id] + .6); if (t >= t0 && t < t1) return { id, text: LINETXT[id].replace('...', '…'), t0, t1 }; }
  return null;
}
function texts(t) {
  const out = [];
  if (t > 7.3 && t < 9.5) out.push({ id: 'titleSub', text: 'one day · five prayers', x0: 660, y0: 680, x1: 1260, y1: 740 });
  if ((t > 6.0 && t < 10) || t > HIT.endTitle + 1.0) out.push({ id: 'title', text: 'FIVE DOORS', x0: 260, y0: 330, x1: 1660, y1: 560 });
  if ((t > 2.6 && t < HIT.slam) || (t > 20 && t < 26)) out.push({ id: 'phone' + (t < 10 ? 1 : 2), text: 'phone screen', x0: 900, y0: 300, x1: 1300, y1: 800, pass: true });
  if (t > 68 && t < 80) out.push({ id: 'car', text: '5:14', x0: 1300, y0: 700, x1: 1500, y1: 800, pass: true });
  return out;
}
function frame(t) {
  let i = 0; while (i < EDIT.length - 1 && t >= EDIT[i + 1].t0) i++;
  const s = EDIT[i];
  E.begin(POST[s.look].ground || [.06, .05, .05]);
  phoneEl.style.opacity = 0; carEl.style.opacity = 0; titleSub.style.opacity = 0;
  let extra;
  if (s.d > 0 && t < s.t0 + s.d && i > 0) { EDIT[i - 1].fn(t, {}); extra = s.fn(t, { appear: s.t0, appDur: s.d }); }
  else extra = s.fn(t, {});
  let post = { ...POST[s.look], ...(typeof extra === 'object' ? extra : {}) };
  if (s.id === 'S01' || s.id === 'S02') post.expo = (post.expo ?? 1) * (1 + .22 * buzzEnv(t));
  if (extra === 'black') post = { ...post, expo: 0 };
  if (s.id === 'S21' && t >= HIT.endTitle) post = { ...POST.title };
  E.finish(post);
  const sub = subtitleAt(t);
  subEl.style.opacity = sub ? String(ss(seg(t, sub.t0, sub.t0 + .25)) * (1 - ss(seg(t, sub.t1 - .25, sub.t1)))) : '0';
  if (sub) subEl.textContent = sub.text;
}
export const _EDIT = EDIT;
