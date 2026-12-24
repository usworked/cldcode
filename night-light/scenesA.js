// NIGHT LIGHT — shots 1–6: the window, the boarded door, the lobby, the lift dial, waking, the stairs.
import { PAL, shape, ink, ellipse, spline, xform, move, rrect, rect, TAU, clamp, lerp, seg, ss, eo, eio, back, twos, hash, path, starPts, sparkle, kidney, boomerang } from './engine/toon.js';
import { COL, RIG, drawYoung, tinyMan } from './engine/cast.js';
import { LT, tallClock, clockFace, liftDial, liftDoors, winPos, tower, snow, toyRocket, radiator } from './engine/props.js';
import { W, H, night, lit, conePts, glow, flick, callout, burst, whip } from './engine/fx.js';
import { walkPose, climbPose, blinkAt, shiver, mixPose, bodyPt, aimAt } from './anim.js';

const Y = RIG.young;
export const eyesOnly = (f, c) => (f === 11 && (c === 3 || c === 7) ? 1 : 0);

// ======================================================================= the street, in tower-world units
export function streetLayer(ctx, t, lights, o = {}) {
  const lw = o.lw ?? 3;
  shape(ctx, rect(-6000, -6000, 12000, 6600), { fill: '#3B3558', line: 0, off: [0, 0], grain: 0.15 });
  // moon and a few atomic sparkles
  shape(ctx, ellipse(-1300, -1350, 92, 92, 40), { fill: '#EDE4C8', line: lw, seed: 900, grain: 0.2 });
  shape(ctx, ellipse(-1268, -1376, 74, 74, 40), { fill: '#3B3558', line: 0, seed: 901, grain: 0, off: [0, 0] });
  [[-1700, -1500, 26], [-900, -1700, 18], [-600, -1250, 14], [700, -1650, 22], [1100, -1300, 16], [-1550, -1050, 12], [1500, -1550, 20]].forEach(([x, y, r], i) =>
    sparkle(ctx, x, y, r * (0.8 + 0.25 * Math.sin(twos(t) * 3 + i)), { rot: twos(t) * 0.4 + i, fill: '#E9E1C9', alpha: 0.9 }));
  // neighbours: dark silhouettes, unlit windows (the street is abandoned), a water tower
  const blocks = [[-2100, -620, 560], [-1560, -900, 940], [560, -760, 760], [1320, -560, 700]];
  blocks.forEach(([x, y, w], i) => {
    shape(ctx, rect(x, y, w, -y + 10), { fill: i % 2 ? '#2F2A48' : '#342E50', line: lw, seed: 910 + i, grain: 0.2, breaks: 0.15 });
    for (let r = 0; r < Math.floor(-y / 120) - 1; r++) for (let c = 0; c < Math.floor(w / 110); c++)
      shape(ctx, rect(x + 30 + c * 110, y + 50 + r * 120, 50, 64), { fill: '#262139', line: 0, seed: 920 + r * 7 + c, grain: 0, off: [0, 0] });
  });
  // water tower on the big left block
  shape(ctx, rect(-1230, -1060, 120, 110), { fill: '#2F2A48', line: lw, seed: 930, grain: 0.2 });
  shape(ctx, [[-1250, -1060], [-1170, -1110], [-1090, -1060]], { fill: '#2F2A48', line: lw, seed: 931, grain: 0.2 });
  [[-1220, -950], [-1120, -950]].forEach(([x, y], i) => ink(ctx, [[x, y], [x + (i ? 14 : -14), -900]], lw * 1.2, { seed: 932 + i, taper: false }));
  tower(ctx, lights, { lw, gap: o.gap, detail: o.detail, regK: o.regK });
  // the street: far pavement, road, snow
  shape(ctx, rect(-6000, 0, 12000, 70), { fill: '#C9C3DA', line: 0, off: [0, 0], grain: 0.2 });
  shape(ctx, rect(-6000, 70, 12000, 260), { fill: '#8F88AE', line: 0, off: [0, 0], grain: 0.2 });
  ink(ctx, [[-6000, 70], [6000, 70]], lw, { seed: 940, taper: false, breaks: 0.25 });
  shape(ctx, rect(-6000, 330, 12000, 400), { fill: '#D6D0E6', line: 0, off: [0, 0], grain: 0.15 });
  // two street lamps on the far pavement, warm
  [-720, 720].forEach((x, i) => {
    ink(ctx, [[x, 40], [x, -300]], lw * 2.2, { seed: 950 + i, taper: false });
    ink(ctx, spline([[x, -300], [x + 10, -330], [x + 44, -332]], false, 5), lw * 2, { seed: 952 + i, taper: false });
    shape(ctx, [[x + 24, -336], [x + 66, -336], [x + 58, -318], [x + 32, -318]], { fill: '#3B4766', line: lw, seed: 954 + i, grain: 0 });
    shape(ctx, [[x + 34, -318], [x + 56, -318], [x + 110, 40], [x - 20, 40]], { fill: LT.light, line: 0, seed: 956 + i, grain: 0, alpha: 0.12 });
    shape(ctx, ellipse(x + 45, -316, 12, 6, 12), { fill: LT.lightL, line: 0, seed: 958 + i, grain: 0 });
  });
  if (o.walker) { const { x, ph } = o.walker; tinyMan(ctx, x, 34, 74, ph, 1); }
}

// ======================================================================= the hospital room around the window (screen space)
const OPEN = [240, 100, 1680, 860], MUL = 700, TRANS = 690;
export function roomFrame(ctx, t, o = {}) {
  const on = o.ward !== false;
  const wall = on ? '#6F8A82' : '#36424C', wallD = on ? '#5E7870' : '#2E3842', wood = on ? '#D9CCAE' : '#6E6880', woodD = on ? '#B9AC8E' : '#5A546C';
  const [x0, y0, x1, y1] = OPEN;
  const ring = [[-400, -400], [W + 400, -400], [W + 400, H + 400], [-400, H + 400], [-400, -400], [x0, y0], [x0, y1], [x1, y1], [x1, y0], [x0, y0]];
  ctx.save(); path(ctx, ring); ctx.fillStyle = wall; ctx.fill('evenodd'); ctx.restore();
  shape(ctx, rect(-400, 940, W + 800, 600), { fill: wallD, line: 0, off: [0, 0], grain: 0.2 });
  // frame
  const fr = 26;
  [[x0 - fr, y0 - fr, x1 - x0 + 2 * fr, fr], [x0 - fr, y0, fr, y1 - y0], [x1, y0, fr, y1 - y0], [MUL - 12, y0, 24, y1 - y0], [x0, TRANS - 11, x1 - x0, 22]].forEach((r, i) =>
    shape(ctx, rect(...r), { fill: wood, line: 3.4, seed: 960 + i, grain: 0.3, shade: [{ pts: rect(r[0], r[1] + r[3] - 6, r[2], 6), color: woodD, alpha: 0.9 }] }));
  // glass: faint flat reflection streaks
  ctx.save(); ctx.globalAlpha = on ? 0.07 : 0.05; ctx.fillStyle = '#FFFFFF';
  [[300, 1], [820, 1], [1180, 0.7]].forEach(([x, k]) => { path(ctx, [[x, y0], [x + 90 * k, y0], [x - 160, TRANS - 11], [x - 250 * k, TRANS - 11]]); ctx.fill(); });
  ctx.restore();
  // breath fog on the glass
  if (o.fog > 0) {
    const k = o.fog;
    shape(ctx, kidney(1030, 590, 150 * k, 0.15), { fill: '#EEF2F4', line: 0, seed: 970, grain: 0.1, alpha: 0.34 });
    shape(ctx, kidney(1040, 596, 92 * k, -0.2), { fill: '#FFFFFF', line: 0, seed: 971, grain: 0, alpha: 0.22 });
  }
  // sill, radiator, curtain, toy
  shape(ctx, rect(x0 - 60, y1, x1 - x0 + 120, 34), { fill: wood, line: 3.6, seed: 975, grain: 0.3 });
  shape(ctx, rect(x0 - 50, y1 + 34, x1 - x0 + 100, 22), { fill: woodD, line: 3, seed: 976, grain: 0.3 });
  radiator(ctx, 540, 960, 840, 150);
  const cur = on ? COL.kPj : '#56688A', dot = on ? PAL.white : '#8592AE';
  const cx0 = 120, wave = i => Math.sin(i * 1.7 + 0.4) * 16;
  const cpts = [[cx0, 40]]; for (let i = 0; i <= 12; i++) cpts.push([cx0 + 210 + wave(i), 40 + i * 80]); cpts.push([cx0 - 40, 1000]);
  shape(ctx, cpts, { fill: cur, line: 3.6, seed: 977, grain: 0.3 });
  ctx.save(); path(ctx, cpts); ctx.clip(); ctx.fillStyle = dot;
  for (let r = 0; r < 14; r++) for (let c = 0; c < 4; c++) { ctx.beginPath(); ctx.arc(cx0 - 20 + c * 66 + (r % 2) * 33, 70 + r * 70, 9, 0, TAU); ctx.fill(); }
  ctx.restore();
  for (let i = 1; i < 4; i++) ink(ctx, [[cx0 + i * 52, 60], [cx0 + i * 52 + 10, 980]], 2.4, { seed: 978 + i, color: on ? COL.kPjD : '#46587A', taper: true });
  toyRocket(ctx, 1560, y1 + 2, 0.9);
}

// screen ↔ street transform for the window view: world (0,-720) sits at (1150,485), zoom 0.47
export const WV = { ox: 1150, oy: 485, z: 0.47, wx: 0, wy: -720 };
export function windowView(ctx, t, o = {}) {
  const [x0, y0, x1, y1] = OPEN;
  ctx.save(); path(ctx, rect(x0, y0, x1 - x0, y1 - y0)); ctx.clip();
  ctx.save(); ctx.translate(WV.ox, WV.oy); ctx.scale(WV.z, WV.z); ctx.translate(-WV.wx, -WV.wy);
  streetLayer(ctx, t, o.lights || eyesOnly, { lw: 3 / WV.z, walker: o.walker, detail: o.detail });
  ctx.restore();
  snow(ctx, t, x0, y0, x1, y1, { n: 90, seed: 3, size: 2.4, speed: 60, wind: 18, alpha: 0.85 });
  snow(ctx, t, x0, y0, x1, y1, { n: 40, seed: 4, size: 4.2, speed: 110, wind: 30, alpha: 0.9 });
  ctx.restore();
  roomFrame(ctx, t, o);
}

// ======================================================================= SHOT 1 · 0–6 · the window
export function sWindow(ctx, t) {
  const z = 1 + 0.04 * ss(t / 6);
  ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(z, z); ctx.translate(-W / 2, -H / 2);
  const fog = t < 1 ? 0 : t < 2.8 ? back(seg(t, 1.0, 1.3), 1.6) : 1 - ss(seg(t, 2.8, 3.5));
  const wx = t < 2 ? -900 : lerp(-900, -8, seg(t, 2.0, 5.5));
  windowView(ctx, t, { lights: eyesOnly, fog, walker: t >= 2 ? { x: wx, ph: t < 5.5 ? t * 1.7 : 0.25 } : null });
  ctx.restore();
}

// ======================================================================= SHOT 2 · 6–10 · the boarded door
const BOARDS = [320, 430, 540, 650, 760];
function boardPts(i, pull = 0, fly = null) {
  const y = BOARDS[i], tilt = [-0.04, 0.05, -0.03, 0.04, -0.05][i];
  if (fly) return xform(rect(-200, -23, 400, 46), fly.x, fly.y, fly.r);
  // pull: the left end swings out around the right nails
  return xform(rect(-200, -23, 400, 46), 1180 + Math.cos(tilt) * 0, y, tilt + pull * -0.16);
}
export function sBoard(ctx, t) {
  const gapC = [1180, 652];
  const zk = t < 3.45 ? 1 : Math.exp(Math.log(16) * eio(seg(t, 3.45, 4.0)));
  ctx.save(); ctx.translate(gapC[0], gapC[1]); ctx.scale(zk, zk); ctx.translate(-gapC[0], -gapC[1]);
  // wall with brick courses
  shape(ctx, rect(-200, -200, 2400, 1035), { fill: '#6A6390', line: 0, off: [0, 0], grain: 0.3 });
  for (let r = 0; r < 16; r++) { const y = -100 + r * 62; ink(ctx, [[-200, y], [2200, y]], 2.2, { seed: 1000 + r, color: '#5A5380', breaks: 0.45, taper: false }); }
  // doorway: stone surround, dark recess
  shape(ctx, rect(960, 200, 440, 640), { fill: '#4C4670', line: 4, seed: 1020, grain: 0.3 });
  shape(ctx, [[1130, 186], [1230, 186], [1214, 240], [1146, 240]], { fill: '#5D5680', line: 3.4, seed: 1021, grain: 0.3 });
  shape(ctx, rect(1010, 250, 340, 590), { fill: '#1C1828', line: 3.6, seed: 1022, grain: 0.1 });
  // the pulled board's state
  const A = t + 6, pullU = seg(t, 2.2, 3.0), torn = t >= 3.0;
  let flyB = null;
  if (torn) { const u = seg(t, 3.0, 3.55), bx = lerp(1060, 520, eo(u)), by = lerp(650, 905, u * u), br = lerp(0.1, -1.1, u); flyB = { x: bx, y: by, r: br }; }
  // the young man
  let P = { x: 720, y: 838, s: 1.0, dir: 1, face: 'worried', shadow: true, scarf: 2.0 };
  let hidePart = 0;
  if (t < 0.55) { P.reach = { F: [-6, -376, 1], B: [26, -392, 1] }; P.x += shiver(t, 2.5); P.face = 'worried'; }
  else if (t < 1.3) { P.reach = { F: [-6, -376, 1], B: [26, -392, 1] }; P.tilt = -0.42 * ss(seg(twos(t), 0.55, 0.75)); P.look = [2, -5]; P.x += shiver(t, 1.2, 4); }
  else if (t < 1.85) { const u = seg(t, 1.3, 1.85), wp = walkPose(u * 1.0); Object.assign(P, wp); P.hy = wp.hy; P.x = lerp(720, 880, u); P.face = 'determined'; }
  else if (t < 3.0) {
    P.x = 880; const pu = ss(seg(t, 2.2, 3.0));
    const end = xform([[-192, 0]], 1180, 650, -0.04 + pullU * -0.16)[0];
    P.reach = { F: bodyPt(P, end[0] - 4, end[1] - 8, 1), B: bodyPt(P, end[0] + 10, end[1] + 10, 1) };
    P.lean = lerp(-0.06, -0.26, pu); P.crouch = 30 * pu; P.x += shiver(t, 2 * pu, 7); P.face = t < 2.2 ? 'determined' : 'scared';
  } else if (t < 3.2) {
    const u = seg(t, 3.0, 3.2); P.x = 880 - 50 * eo(u); P.lean = -0.34; P.face = 'shock';
    P.reach = { F: bodyPt(P, flyB.x + 160, flyB.y - 30, 1), B: bodyPt(P, flyB.x + 180, flyB.y, 1) };
  } else {
    const u = seg(t, 3.2, 3.6); P.x = lerp(830, 1165, ss(u)); P.crouch = 210 * ss(seg(t, 3.2, 3.4)); P.lean = 0.45 * ss(seg(t, 3.2, 3.4));
    P.face = 'determined'; P.legs = { F: [0.6, 1.3], B: [-0.2, 1.1] }; P.arms = { F: [0.5, 0.2], B: [0.9, 0.4] }; hidePart = 1;
  }
  // order: boards behind? no — he is in front of the wall; the recess darkness swallows what goes inside it
  for (let i = 0; i < 5; i++) if (i !== 3) shape(ctx, boardPts(i), { fill: '#A2713F', line: 3.6, seed: 1030 + i, grain: 0.35, shade: [{ pts: move(boardPts(i), 0, 30), color: '#86592E', alpha: 0.7 }] });
  if (!torn) shape(ctx, boardPts(3, pullU), { fill: '#A2713F', line: 3.6, seed: 1033, grain: 0.35 });
  drawYoung(ctx, P);
  if (hidePart) { ctx.save(); path(ctx, rect(1013, 253, 334, 584)); ctx.clip(); ctx.globalAlpha = 0.94; ctx.fillStyle = '#1C1828'; ctx.fillRect(1013, 253, 334, 584); ctx.restore();
    for (let i = 0; i < 5; i++) if (i !== 3) shape(ctx, boardPts(i), { fill: '#A2713F', line: 3.6, seed: 1030 + i, grain: 0.35, shade: [{ pts: move(boardPts(i), 0, 30), color: '#86592E', alpha: 0.7 }] }); }
  if (flyB) shape(ctx, boardPts(3, 0, flyB), { fill: '#A2713F', line: 3.6, seed: 1033, grain: 0.35 });
  // nails
  for (let i = 0; i < 5; i++) if (!(i === 3 && torn)) [[1010, 0], [1350, 0]].forEach(([x], j) => shape(ctx, ellipse(x + (j ? -14 : 14), BOARDS[i], 4, 4, 8), { fill: PAL.ink, line: 0, off: [0, 0], grain: 0 }));
  // pavement + snow drift
  shape(ctx, rect(-200, 835, 2400, 400), { fill: '#D8D2E6', line: 0, off: [0, 0], grain: 0.2 });
  ink(ctx, [[-200, 836], [2200, 836]], 3.4, { seed: 1040, breaks: 0.2, taper: false });
  shape(ctx, spline([[-200, 840], [100, 818], [400, 830], [700, 812], [960, 826], [1400, 820], [1800, 806], [2200, 830], [2200, 860], [-200, 860]], true, 6), { fill: '#EEE9F4', line: 2.6, seed: 1041, grain: 0.1, breaks: 0.4 });
  // breath puffs
  if (t > 0.65 && t < 1.25) { const u = seg(t, 0.65, 1.25), k = Math.sin(u * Math.PI);
    shape(ctx, kidney(P.x + 70 + u * 40, 838 - 500 - u * 30, 26 * k + 8, 0.3), { fill: '#F4F1F8', line: 2.2, seed: 1045, grain: 0, alpha: 0.85 }); }
  // night: a streetlamp cone from the top-left
  night(ctx, '#5A5290', g => {
    lit(g, [[300, -200], [470, -200], [1560, 900], [160, 900]], 0.78);
    lit(g, ellipse(860, 870, 640, 70, 40), 1);
    if (t >= 3.4) { g.save(); g.globalCompositeOperation = 'source-over'; g.fillStyle = '#2A2440'; g.fillRect(1013, 563, 334, 174); g.restore(); }
  });
  glow(ctx, [[300, -200], [470, -200], [1560, 900], [160, 900]], 0.1);
  ctx.restore();
  snow(ctx, t, 0, 0, W, H, { n: 160, seed: 6, size: 3.6, speed: 120, wind: 36, alpha: 0.9 * (1 - seg(t, 3.45, 3.8)) });
  if (t > 3.92) { ctx.fillStyle = '#100D18'; ctx.fillRect(0, 0, W, H); }
}

// ======================================================================= the lobby set (world ≈ screen)
export function bundle(ctx, x, y, a = 0, k = 1) {
  const pts = xform(spline([[-46, -20], [0, -30], [46, -18], [52, 12], [0, 24], [-50, 14]], true, 6), x, y, a, k);
  shape(ctx, pts, { fill: '#8C5E7E', line: 3.4, seed: 1101, grain: 0.35, shade: [{ pts: xform(rect(-60, 4, 120, 30), x, y, a, k), color: '#6E4A6B', alpha: 0.8 }] });
  ink(ctx, xform([[-14, -28], [-10, 22]], x, y, a, k), 5, { seed: 1102, color: '#5A3520', taper: false });
  ink(ctx, xform([[18, -26], [22, 22]], x, y, a, k), 5, { seed: 1103, color: '#5A3520', taper: false });
}
function lobbySet(ctx, t, o = {}) {
  shape(ctx, rect(-600, -300, 3200, 1131), { fill: '#9C97C4', line: 0, off: [0, 0], grain: 0.3 });
  shape(ctx, rect(-600, 560, 3200, 270), { fill: '#8C87B6', line: 0, off: [0, 0], grain: 0.25 });
  ink(ctx, [[-600, 560], [2600, 560]], 3, { seed: 1110, breaks: 0.3, taper: false });
  [[330, 210, 0.2], [1010, 150, -0.3], [1720, 230, 0.5]].forEach(([x, y, r], i) => shape(ctx, boomerang(x, y, 70, r), { fill: '#B6B0DA', line: 0, seed: 1111 + i, grain: 0.1 }));
  shape(ctx, rect(-600, 830, 3200, 400), { fill: '#6F6A9A', line: 0, off: [0, 0], grain: 0.3 });
  shape(ctx, rect(-600, 818, 3200, 14), { fill: '#5E5988', line: 2.6, seed: 1115, grain: 0 });
  for (let i = 0; i < 26; i++) shape(ctx, ellipse(-500 + hash(i, 3) * 3000, 860 + hash(i, 4) * 200, 6, 3, 8), { fill: '#837EAE', line: 0, off: [0, 0], grain: 0 });
  // the entrance from inside: boards, the torn gap glowing with snowlight
  shape(ctx, rect(-60, 250, 250, 580), { fill: '#1C1828', line: 3.6, seed: 1120, grain: 0.1 });
  shape(ctx, rect(-20, 590, 190, 150), { fill: '#BFC8DE', line: 0, seed: 1121, grain: 0.1 });
  [320, 430, 540, 760].forEach((y, i) => shape(ctx, xform(rect(-110, -22, 220, 44), 64, y, [0.04, -0.05, 0.03, 0.05][i]), { fill: '#86592E', line: 3.2, seed: 1122 + i, grain: 0.3 }));
  // lift with its dial
  liftDoors(ctx, 620, 830, 280, 420, { seed: 1130 });
  liftDial(ctx, 760, 345, 82, o.floor ?? 1, { seed: 1140, lit: o.dialLit ?? 0, lamp: o.dialLit ?? 0 });
  // dead plant
  shape(ctx, [[1000, 830], [1060, 830], [1072, 760], [988, 760]], { fill: '#C9955D', line: 3.2, seed: 1150, grain: 0.3 });
  [[-0.7, 1], [-0.2, 0.8], [0.4, 1.1], [0.9, 0.7]].forEach(([a, k], i) => ink(ctx, spline([[1030, 760], [1030 + Math.sin(a) * 50 * k, 700], [1030 + Math.sin(a) * 110 * k, 720 + 30 * k]], false, 6), 4, { seed: 1151 + i, color: '#7E8538', taper: true }));
  // tall clock (running!)
  const sec = (o.clockS ?? 0);
  tallClock(ctx, 1180, 832, 8, 47 + sec / 60, Math.sin(sec * Math.PI) * 0.16, { seed: 1160, k: 0.92 });
  // stairs rising to the right
  const st = [];
  for (let i = 0; i < 14; i++) { const x = 1420 + i * 56, y = 830 - i * 40; st.push([x, y], [x, y - 40]); }
  shape(ctx, [...st, [2300, 270], [2300, 830]], { fill: '#5E5988', line: 3.4, seed: 1170, grain: 0.3 });
  for (let i = 0; i < 14; i++) { const x = 1420 + i * 56, y = 830 - i * 40; shape(ctx, rect(x - 2, y - 44, 60, 9), { fill: '#B5B0D6', line: 2.4, seed: 1171 + i, grain: 0.1 }); }
  ink(ctx, [[1400, 700], [2260, 86]], 7, { seed: 1190, taper: false, color: '#5A3520' });
  for (let i = 0; i < 14; i += 2) { const x = 1430 + i * 56, y = 790 - i * 40; ink(ctx, [[x, y], [x, y - 92]], 3, { seed: 1191 + i, taper: false }); }
}
// the beam: a cone at partial light, a full pool where it lands
export function beamLights(g, lens, tgt, o = {}) {
  const a = Math.atan2(tgt[1] - lens[1], tgt[0] - lens[0]), d = Math.hypot(tgt[0] - lens[0], tgt[1] - lens[1]);
  const sp = o.spread ?? 0.15, k = o.k ?? 1;
  lit(g, conePts(lens[0], lens[1], a, d + 40, sp, 12), 0.5 * k);
  lit(g, ellipse(tgt[0], tgt[1], Math.max(60, d * sp * 1.15), Math.max(46, d * sp * (o.flat ?? 0.9)), 36), 1 * k);
  if (o.spill !== 0) lit(g, ellipse(lens[0], lens[1], (o.spill ?? 150) * 0.45, (o.spill ?? 150) * 0.45, 28), 0.2 * k);
  return { a, d, sp };
}
export function beamTint(ctx, lens, tgt, b, k = 1) {
  glow(ctx, conePts(lens[0], lens[1], b.a, b.d + 40, b.sp, 12), 0.12 * k);
  glow(ctx, ellipse(tgt[0], tgt[1], Math.max(60, b.d * b.sp * 1.15), Math.max(46, b.d * b.sp * 0.9), 36), 0.18 * k, LT.lightL);
}

// ======================================================================= SHOT 3 · 10–16 · the lobby
export function sLobby(ctx, t) {
  const A = t + 10;
  const cx = t < 0.3 ? 960 : t < 2.3 ? lerp(960, 1010, eio(seg(t, 0.3, 2.3))) : t < 5 ? 1010 : lerp(1010, 980, eio(seg(t, 5, 6)));
  ctx.save(); ctx.translate(960 - cx, 0);
  lobbySet(ctx, t, { clockS: A - 10 });
  // beam target path
  let tg;
  if (t < 0.3) tg = [560, 880];
  else if (t < 1.5) { const u = eio(seg(t, 0.3, 1.5)); tg = [lerp(560, 760, u), lerp(880, 440, u)]; }
  else if (t < 2.3) { const u = eio(seg(t, 1.5, 2.3)); tg = [lerp(760, 1180, u), lerp(440, 455, u)]; }
  else if (t < 5.0) tg = [1180 + Math.sin(t * 2) * 4, 455];
  else { const u = eio(seg(t, 5.0, 5.7)); tg = [lerp(1180, 560, u), lerp(455, 905, u)]; }
  const tt = twos(t);
  let P = { x: 300, y: 838, s: 0.95, dir: 1, face: 'worried', shadow: true, scarf: 2.1, torch: { on: true } };
  const stand = { arms: { B: [1.75, 1.55] } }, sit = { crouch: 205, legs: { F: [1.35, 1.45], B: [1.15, 1.7] }, lean: -0.04, arms: { B: [2.2, 1.6] }, tilt: 0.12 };
  const su = ss(seg(tt, 5.0, 5.6));
  if (su > 0) { Object.assign(P, mixPose(stand, sit, su)); P.face = t > 5.6 ? 'sleepy' : 'worried'; }
  P.reach = { F: aimAt(P, tg[0], tg[1], Y) };
  const holding = t < 1.8;
  if (holding) P.prop = { hand: 'B', draw: (g, Ar) => bundle(g, Ar.ha[0] + 6, Ar.ha[1] + 34, 0.3, 1) };
  const fl = flick(t, 0.0, 0.36, 11);
  P.torch.on = fl > 0;
  if (t < 1.8) P.look = [6, -2];
  // the bundle on the floor
  if (!holding) { const u = seg(t, 1.8, 2.0); bundle(ctx, lerp(270, 262, u), lerp(640, 806, u * u), lerp(0.3, 0, u), 0.95); }
  const out = drawYoung(ctx, P);
  const lens = out.lens || [P.x + 120, P.y - 380];
  let b = null;
  night(ctx, '#463F6C', g => {
    lit(g, [[-20, 590], [170, 590], [560, 900], [-60, 900]], 0.32);
    if (P.torch.on && t >= 0.04) b = beamLights(g, lens, tg, { spread: 0.15 });
  });
  if (b) beamTint(ctx, lens, tg, b);
  // dust motes in the beam
  if (b) for (let i = 0; i < 16; i++) { const u = hash(i, 21), v = hash(i, 22) - 0.5, d = u * b.d, a = b.a + v * b.sp * 1.6;
    shape(ctx, ellipse(lens[0] + Math.cos(a) * d + Math.sin(tt * 2 + i) * 6, lens[1] + Math.sin(a) * d + Math.cos(tt * 1.7 + i) * 6, 2.4, 2.4, 6), { fill: LT.lightL, line: 0, off: [0, 0], grain: 0, alpha: 0.8 }); }
  ctx.restore();
  if (t < 0.04) { ctx.fillStyle = '#100D18'; ctx.fillRect(0, 0, W, H); }
  // call-out: the clock is running — 8:47
  callout(ctx, t, 2.5, 5.0, 1560, 270, 172, (g, r) => {
    shape(g, rect(-r, -r, 2 * r, 2 * r), { fill: '#7B4B2E', line: 0, off: [0, 0], grain: 0.3 });
    clockFace(g, 0, 0, r * 0.78, 8, 47 + (A - 12.5) / 60, { seed: 1180, rim: '#5A3520' });
    const sa = (A % 60) / 60 * TAU * 1.0 + 4.2;
    ink(g, [[0, 0], [Math.cos(Math.floor(A * 2) / 2 * 0.6 + 4.2) * r * 0.66, Math.sin(Math.floor(A * 2) / 2 * 0.6 + 4.2) * r * 0.66]], 3, { color: COL.scarf, seed: 1181, taper: false });
  }, { leader: [1180 - (cx - 960), 452] });
}

// ======================================================================= SHOT 4 · 16–18 · the lift dial (inciting incident)
export function liftFloorAt(A) {
  if (A < 16.2) return 1;
  const u = seg(A, 16.2, 17.8) * 8, n = Math.floor(u), f = u - n;
  return Math.min(9, 1 + n + back(clamp(f / 0.45), 2.2));
}
export function sDial(ctx, t) {
  const A = t + 16, z = 1 + 0.1 * eo(seg(t, 0, 0.15));
  ctx.save(); ctx.translate(W / 2, 600); ctx.scale(z, z); ctx.translate(-W / 2, -600);
  shape(ctx, rect(-200, -200, W + 400, H + 400), { fill: '#9C97C4', line: 0, off: [0, 0], grain: 0.3 });
  [[300, 220, 0.3], [1620, 300, -0.4]].forEach(([x, y, r], i) => shape(ctx, boomerang(x, y, 110, r), { fill: '#B6B0DA', line: 0, seed: 1200 + i, grain: 0.1 }));
  shape(ctx, rect(330, 930, 1260, 300), { fill: '#5E4A3E', line: 4.5, seed: 1205, grain: 0.3 });
  shape(ctx, rect(400, 990, 560, 200), { fill: '#B08A3E', line: 4, seed: 1206, grain: 0.3 });
  shape(ctx, rect(960, 990, 560, 200), { fill: '#B08A3E', line: 4, seed: 1207, grain: 0.3 });
  const fl = liftFloorAt(A);
  liftDial(ctx, 960, 690, 330, fl, { seed: 1210, lit: 1, lamp: 1, line: 6 });
  burst(ctx, 960, 690 - 330 - 54, A, 16.0, 0.45, { r: 90, n: 10 });
  night(ctx, '#463F6C', g => { lit(g, ellipse(960, 690, 480, 480, 48), 0.42); lit(g, [...ellipse(960, 690, 330, 330, 40, Math.PI, TAU), [1290, 730], [630, 730]], 1); lit(g, ellipse(960, 306, 40, 40, 16), 1); });
  ctx.restore();
}

// ======================================================================= SHOT 5 · 18–20 · he wakes, chooses the stairs
export function sWake(ctx, t) {
  const pan = t < 1.55 ? 0 : 1300 * eio(seg(t, 1.55, 2.0));
  ctx.save(); ctx.translate(-pan, 0);
  ctx.save(); ctx.translate(960, 540); ctx.scale(1.55, 1.55); ctx.translate(-960, -540);
  // lobby wall + floor, the entrance gap at the left with snow blowing in
  ctx.translate(570, -107);
  lobbySet(ctx, t, { clockS: t + 18 });
  bundle(ctx, 236, 808, -0.1, 0.95);
  ctx.restore();
  const tt = twos(t);
  let P = { x: 820, y: 836, s: 1.55, dir: 1, face: 'neutral', scarf: 2.2, torch: { on: true }, crouch: 205, legs: { F: [1.35, 1.45], B: [1.15, 1.7] }, lean: -0.04, arms: { B: [2.2, 1.6] } };
  P.blink = t < 0.08 ? 1 : 0;
  if (t >= 0.08 && t < 0.3) { P.face = 'shock'; P.hy = t < 0.25 ? -14 : 0; }
  else if (t < 0.75) { P.face = 'scared'; P.look = [-9, 0]; P.tilt = -0.05; }
  else if (t < 1.0) { P.face = 'worried'; P.look = [9, -3]; }
  else { const u = ss(seg(tt, 1.0, 1.4)); Object.assign(P, mixPose({ crouch: 205, legs: { F: [1.35, 1.45], B: [1.15, 1.7] }, lean: -0.04, arms: { B: [2.2, 1.6] } }, { crouch: 0, legs: { F: [0.05, 0.05], B: [-0.05, 0.05] }, lean: 0.06, arms: { B: [1.75, 1.6] } }, u)); P.face = 'determined'; P.look = [6, 0]; }
  const tg = t < 1.0 ? [1500, 900] : [lerp(1500, 2100, ss(seg(t, 1.0, 1.4))), lerp(900, 520, ss(seg(t, 1.0, 1.4)))];
  P.reach = { F: aimAt(P, tg[0], tg[1], Y, t < 1.0 ? 0.55 : 0.85) };
  const out = drawYoung(ctx, P);
  const lens = out.lens || [P.x + 200, P.y - 300];
  // snow streaks blowing in along the floor from the gap (left)
  for (let i = 0; i < 14; i++) { const ph = (tt * 0.9 + hash(i, 31)) % 1, x = -40 + ph * 900, y = 700 + hash(i, 32) * 220;
    ink(ctx, [[x, y], [x + 70, y + 6]], 4, { color: '#E8ECF4', alpha: Math.sin(ph * Math.PI) * 0.9, seed: 1300 + i, taper: true }); }
  let b;
  night(ctx, '#463F6C', g => { lit(g, [[-200, 520], [140, 520], [900, 1100], [-200, 1100]], 0.35); b = beamLights(g, lens, tg, { spread: 0.16, spill: 300 }); });
  beamTint(ctx, lens, tg, b);
  ctx.restore();
  whip(ctx, seg(t, 1.55, 2.0), -1);
}

// ======================================================================= the stairwell (side elevation), shared with the climb
export const ST = { x0: 260, y0: 900, run: 70, rise: 46 };
export function stairSet(ctx, t, o = {}) {
  const { x0, y0, run, rise } = ST, n = o.n ?? 12;
  const wall = o.wall ?? '#7FA8A6', wallD = o.wallD ?? '#6C9492';
  shape(ctx, rect(-600, -2400, 3000, 3400), { fill: wall, line: 0, off: [0, 0], grain: 0.3 });
  // vertical shadow plane where the well drops
  shape(ctx, rect(1240, -2400, 1400, 3400), { fill: wallD, line: 0, off: [0, 0], grain: 0.25 });
  shape(ctx, rect(-600, ST.y0, 3000, 1400), { fill: '#4E6E6E', line: 0, off: [0, 0], grain: 0.3 });
  ink(ctx, [[-600, ST.y0], [2400, ST.y0]], 3.4, { seed: 1399, taper: false, breaks: 0.2 });
  // floor numbers on the landings (diegetic)
  // flight B behind (darker), going back up-left from the landing
  const lx = x0 + run * n, ly = y0 - rise * n;
  const back = []; for (let i = 0; i <= n; i++) { const x = lx - run * i, y = ly - rise * i; back.push([x, y], [x - run, y]); }
  shape(ctx, [...back, [x0 - 200, ly - rise * n - 260], [lx + 60, ly - 60]], { fill: '#5C7F7E', line: 3, seed: 1400, grain: 0.25 });
  // landing
  shape(ctx, rect(lx - 4, ly - 6, 300, 44), { fill: '#4E6E6E', line: 3.6, seed: 1401, grain: 0.3 });
  shape(ctx, rect(lx - 4, ly - 12, 300, 12), { fill: '#C7D6D0', line: 2.6, seed: 1402, grain: 0.15 });
  // flight A: stringer + treads with a dusty top face
  const pts = []; for (let i = 0; i < n; i++) { const x = x0 + run * i, y = y0 - rise * i; pts.push([x, y], [x, y - rise]); }
  shape(ctx, [...pts, [lx, ly], [lx, ly + 60], [x0 + 60, y0 + 60]], { fill: '#4E6E6E', line: 3.6, seed: 1403, grain: 0.3 });
  for (let i = 0; i < n; i++) {
    const x = x0 + run * i, y = y0 - rise * (i + 1);
    if (o.broken && o.broken.i === i) continue;
    shape(ctx, rect(x - 3, y - 10, run + 6, 12), { fill: '#C7D6D0', line: 2.6, seed: 1410 + i, grain: 0.15 });
    if (o.prints && i >= 3 && i <= 10) {   // a footprint and a round cane dot on every tread
      shape(ctx, ellipse(x + run * 0.42, y - 4, 13, 4, 10), { fill: '#7E9896', line: 0, off: [0, 0], grain: 0 });
      shape(ctx, ellipse(x + run * 0.8, y - 4, 4, 3, 8), { fill: '#6A8482', line: 0, off: [0, 0], grain: 0 });
    }
  }
  // handrail with balusters
  const rail = [[x0 - 30, y0 - 120], [lx + 40, ly - 120]];
  for (let i = 0; i < n; i += 1) { const x = x0 + run * (i + 0.5), y = y0 - rise * (i + 1); ink(ctx, [[x, y - 10], [x, y - 10 - 108 + 0]], 3, { seed: 1430 + i, taper: false, color: '#3E4E4E' }); }
  ink(ctx, rail, 8, { seed: 1450, taper: false, color: '#5A3520' });
  if (o.label) shape(ctx, ellipse(lx + 200, ly - 200, 34, 34, 24), { fill: PAL.paperD, line: 3, seed: 1460, grain: 0.2 });
}

// ======================================================================= SHOT 6 · 20–26 · footprints with a dot beside each one
function stairS(t) { if (t < 2) return 4 * (t / 2); if (t < 4.5) return 4; return 4 + (t - 4.5) / 0.375; }
export function sStairs(ctx, t) {
  const cy = lerp(540, 380, eio(seg(t, 0, 6))), cx = lerp(900, 1000, eio(seg(t, 0, 6)));
  ctx.save(); ctx.translate(960 - cx, 540 - cy);
  stairSet(ctx, t, { prints: true });
  const s = stairS(twos(t));
  const C = climbPose(s, ST, 1);
  const P = { x: C.x, y: C.y, s: 0.95, dir: 1, ik: { F: [C.ik.F[0] / 0.95, C.ik.F[1] / 0.95], B: [C.ik.B[0] / 0.95, C.ik.B[1] / 0.95] }, lean: 0.1, face: 'worried', scarf: 2.4, torch: { on: true } };
  const looking = t >= 2 && t < 4.5;
  const ahead = Math.floor(s) + (looking ? 3 : 4);
  const tg = [ST.x0 + ST.run * (ahead + 0.5), ST.y0 - ST.rise * (ahead + 1) - 6];
  if (looking) { P.face = t < 2.3 ? 'worried' : 'scared'; P.look = [6, 6]; P.tilt = 0.18; P.lean = 0.16; }
  P.reach = { F: aimAt(P, tg[0], tg[1], Y, 0.7) };
  const out = drawYoung(ctx, P);
  const lens = out.lens || [P.x + 100, P.y - 300];
  let b;
  night(ctx, '#3A5A5E', g => { b = beamLights(g, lens, tg, { spread: 0.17, flat: 0.55, spill: 220 }); });
  beamTint(ctx, lens, tg, b);
  ctx.restore();
  // call-out: a shoe print, and a round dot beside it
  const tp = [ST.x0 + ST.run * 6.5 + (960 - cx), ST.y0 - ST.rise * 7 + (540 - cy)];
  callout(ctx, t, 2.0, 4.5, 1470, 330, 200, (g, r) => {
    shape(g, rect(-r, -r, 2 * r, 2 * r), { fill: '#C7D6D0', line: 0, off: [0, 0], grain: 0.4 });
    for (let i = 0; i < 40; i++) shape(g, ellipse((hash(i, 41) - 0.5) * 2 * r, (hash(i, 42) - 0.5) * 2 * r, 3, 2, 6), { fill: '#A9BDB8', line: 0, off: [0, 0], grain: 0 });
    shape(g, rect(-r, 120, 2 * r, 120), { fill: '#4E6E6E', line: 4, seed: 1480, grain: 0.3 });
    const print = (x, y, a, k, sd) => {
      const sole = xform(spline([[0, -64], [26, -52], [30, -14], [18, 8], [20, 30], [-14, 32], [-20, 6], [-28, -30]], true, 6), x, y, a, k);
      const heel = xform(spline([[-16, 50], [18, 48], [20, 80], [-14, 84]], true, 5), x, y, a, k);
      shape(g, sole, { fill: '#7E9896', line: 0, off: [0, 0], grain: 0.25 }); shape(g, heel, { fill: '#7E9896', line: 0, off: [0, 0], grain: 0.25 });
      for (let i = 0; i < 3; i++) ink(g, xform([[-16, -40 + i * 18], [20, -44 + i * 18]], x, y, a, k), 3, { seed: sd + i, color: '#C7D6D0', taper: false });
    };
    print(-40, -10, -0.35, 1.25, 1483); print(-150, -150, -0.35, 0.9, 1486);
    [[60, 20, 17], [-70, -170, 12]].forEach(([x, y, r], i) => { shape(g, ellipse(x, y, r, r, 18), { fill: '#4E6866', line: 0, off: [0, 0], grain: 0.1 });
      ink(g, ellipse(x, y, r + 10, r + 10, 24), 3, { closed: true, seed: 1490 + i, breaks: 0.35, color: COL.scarf }); });
  }, { leader: tp });
}
