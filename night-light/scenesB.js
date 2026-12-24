// NIGHT LIGHT — shots 7–14: the glowing door, the office, the relight, the row of doors, the climb, floor 11, hiding, under the desk.
import { PAL, shape, ink, ellipse, spline, xform, move, rrect, rect, TAU, clamp, lerp, seg, ss, eo, eio, back, twos, hash, path, starPts, kidney, boomerang } from './engine/toon.js';
import { COL, RIG, drawYoung, drawHand, drawTorch, toWorld } from './engine/cast.js';
import { LT, deskLamp, desk, chair, cup, steamCurls, door, watchShadow, clockFace, snow, hospital } from './engine/props.js';
import { W, H, night, lit, unlit, conePts, glow, flick, callout, burst, shards, whip } from './engine/fx.js';
import { walkPose, climbPose, blinkAt, shiver, mixPose, bodyPt, aimAt } from './anim.js';
import { beamLights, beamTint, stairSet, ST } from './scenesA.js';

const Y = RIG.young;
const STRIDE = 400;
// walk from x0 to x1 between t0 and t1; returns x and the cycle phase
function walkX(t, t0, t1, x0, x1, s = 1) { const u = clamp((t - t0) / (t1 - t0)), x = lerp(x0, x1, u); return { x, ph: Math.abs(x - x0) / (STRIDE * s), moving: u > 0 && u < 1 }; }
// eyes in the dark: two white ovals at the young man's eye positions (drawn after the night plate)
export function darkEyes(ctx, P, out, blink = 0) {
  const J = out.J, hp = J.head, ha = J.headA;
  [[6, -8, 1], [36, -10, 0.78]].forEach(([ex, ey, k]) => {
    const bx = hp[0] + ex * Math.cos(ha) - ey * Math.sin(ha), by = hp[1] + ex * Math.sin(ha) + ey * Math.cos(ha);
    const [x, y] = toWorld(P, [bx, by]), s = P.s ?? 1;
    if (blink) ink(ctx, [[x - 9 * s * k, y], [x + 9 * s * k, y]], 3, { seed: 77, taper: false, color: PAL.paper });
    else { shape(ctx, ellipse(x, y, 10 * s * k, 13 * s, 14), { fill: PAL.paper, line: 0, off: [0, 0], grain: 0, seed: 78 }); shape(ctx, ellipse(x + 3 * (P.dir ?? 1), y + 2, 4.5 * s, 5.5 * s, 10), { fill: PAL.ink, line: 0, off: [0, 0], grain: 0, seed: 79 }); }
  });
}
// a cast shadow lying on the floor inside a light wedge (drawn as darkness inside the light mask)
export function floorShadow(g, tint, x, y, h, o = {}) {
  unlit(g, tint, gg => { gg.translate(x, y); gg.transform(1, 0, o.shear ?? 0.8, -(o.flat ?? 0.5), 0, 0); watchShadow(gg, 0, 0, h, { color: tint, alpha: o.alpha ?? 0.9, dir: o.dir ?? -1, ph: o.ph ?? 0 }); });
}

// ------------------------------------------------------------ corridor (floor 6: dusty rose; floor 11: slate)
function corridorSet(ctx, o = {}) {
  const wall = o.wall ?? '#C99A92', wallD = o.wallD ?? '#B98A84', floor = o.floor ?? '#9C6E6A', floorD = o.floorD ?? '#8A5E5A';
  shape(ctx, rect(-3000, -1200, 9000, 2031), { fill: wall, line: 0, off: [0, 0], grain: 0.3 });
  shape(ctx, rect(-3000, 560, 9000, 270), { fill: wallD, line: 0, off: [0, 0], grain: 0.25 });
  ink(ctx, [[-3000, 560], [6000, 560]], 3, { seed: 1500, breaks: 0.3, taper: false });
  ink(ctx, [[-3000, 168], [6000, 168]], 2.6, { seed: 1501, breaks: 0.4, taper: false });
  shape(ctx, rect(-3000, 830, 9000, 700), { fill: floor, line: 0, off: [0, 0], grain: 0.3 });
  shape(ctx, rect(-3000, 818, 9000, 14), { fill: floorD, line: 2.6, seed: 1502, grain: 0 });
  for (let i = 0; i < 4; i++) ink(ctx, [[-3000, 880 + i * 70 + i * i * 12], [6000, 880 + i * 70 + i * i * 12]], 2, { seed: 1503 + i, color: floorD, breaks: 0.5, taper: false });
}
function waterCooler(ctx, x, y) {
  shape(ctx, rect(x - 40, y - 250, 80, 250), { fill: '#C9C4CF', line: 3.4, seed: 1510, grain: 0.25, shade: [{ pts: rect(x + 18, y - 260, 30, 270), color: '#A8A2B0', alpha: 0.9 }] });
  shape(ctx, rrect(x - 46, y - 400, 92, 150, 34), { fill: '#A9C4E2', line: 3.4, seed: 1511, grain: 0.15, alpha: 0.9 });
  shape(ctx, rect(x - 52, y - 260, 104, 16), { fill: '#A8A2B0', line: 3, seed: 1512, grain: 0 });
  shape(ctx, rect(x + 20, y - 200, 16, 12), { fill: COL.scarf, line: 2.4, seed: 1513, grain: 0 });
}
const doorSpill = (x, w) => [[x + 10, 832], [x + w - 10, 832], [x + w + 120, 1300], [x - 110, 1300]];
// the office seen through a door (the peek call-out)
function officeInside(g, r, t) {
  shape(g, rect(-r, -r, 2 * r, 2 * r), { fill: '#E6C99A', line: 0, off: [0, 0], grain: 0.3 });
  shape(g, rect(-r, 40, 2 * r, r), { fill: '#C9A878', line: 0, off: [0, 0], grain: 0.3 });
  shape(g, rect(-r, 60, 2 * r, 22), { fill: '#C9955D', line: 4, seed: 1521, grain: 0.3 });
  chair(g, 80, 160, { k: 0.8, turn: 0.4, seed: 1520 });
  deskLamp(g, -90, 60, { on: true, k: 0.9, seed: 1522 });
  cup(g, 10, 60, t, { k: 1.1, seed: 1525 });
}

// ======================================================================= SHOT 7 · 26–29 · a frosted door glows warm
export function sDoor(ctx, t) {
  const z = 1 + 0.06 * ss(t / 3);
  ctx.save(); ctx.translate(1000, 560); ctx.scale(z, z); ctx.translate(-1000, -560);
  corridorSet(ctx);
  waterCooler(ctx, 260, 832);
  shape(ctx, rect(1460, 280, 200, 150), { fill: '#8C6A4C', line: 3.4, seed: 1530, grain: 0.3 });
  shape(ctx, rect(1476, 296, 168, 118), { fill: '#7FA8A6', line: 2.6, seed: 1531, grain: 0.3 });
  shape(ctx, boomerang(1560, 356, 50, 0.3), { fill: COL.badge, line: 0, seed: 1532, grain: 0 });
  const D = door(ctx, 1000, 830, 260, 560, { lit: 1, seed: 1540 });
  const tt = twos(t);
  const w = walkX(tt, 0, 2.0, 380, 820, 1);
  const P = { x: w.x, y: 838, s: 1, dir: 1, face: 'worried', shadow: true, torch: { on: true }, scarf: 2.3, look: [4, -3] };
  if (w.moving) Object.assign(P, walkPose(w.ph));
  const tg = t < 2.4 ? [1130, 470] : [1100, 860];
  if (t < 2.4) P.reach = { F: aimAt(P, tg[0], tg[1], Y, 0.7) };
  else { P.reach = { F: aimAt(P, tg[0], tg[1], Y, 0.55), B: bodyPt(P, D.knob[0] - 6, D.knob[1] + 4, 1) }; P.lean = 0.1; P.face = 'scared'; }
  const out = drawYoung(ctx, P), lens = out.lens;
  let b;
  night(ctx, '#6A4A64', g => { lit(g, D.glass, 1); lit(g, doorSpill(1000, 260), 0.45); b = beamLights(g, lens, tg, { spread: 0.15 }); });
  glow(ctx, D.glass, 0.25, LT.lightL); beamTint(ctx, lens, tg, b);
  ctx.restore();
}

// ======================================================================= SHOT 8 · 29–33 · a lit, empty office with a steaming cup
function officeSet(ctx, t, lampOn) {
  shape(ctx, rect(-200, -200, 2400, 1062), { fill: '#D8B98C', line: 0, off: [0, 0], grain: 0.3 });
  shape(ctx, rect(-200, 600, 2400, 262), { fill: '#C9A878', line: 0, off: [0, 0], grain: 0.25 });
  ink(ctx, [[-200, 600], [2200, 600]], 3, { seed: 1600, breaks: 0.3, taper: false });
  shape(ctx, rect(-200, 860, 2400, 400), { fill: '#9C7A5A', line: 0, off: [0, 0], grain: 0.3 });
  shape(ctx, rect(-200, 850, 2400, 12), { fill: '#86664A', line: 2.6, seed: 1601, grain: 0 });
  // the facade window: snow outside, the hospital's windows across the street
  shape(ctx, rect(780, 150, 500, 440), { fill: '#6C4F37', line: 4, seed: 1602, grain: 0.3 });
  shape(ctx, rect(800, 170, 460, 400), { fill: '#2E2A48', line: 3, seed: 1603, grain: 0.15 });
  ctx.save(); path(ctx, rect(800, 170, 460, 400)); ctx.clip();
  shape(ctx, rect(800, 470, 460, 120), { fill: '#3E3A5E', line: 0, off: [0, 0], grain: 0 });
  for (let c = 0; c < 6; c++) shape(ctx, rect(820 + c * 74, 490, 40, 34), { fill: c === 3 ? '#EBD9A6' : '#4A4668', line: 2, seed: 1604 + c, grain: 0 });
  snow(ctx, t, 800, 170, 1260, 570, { n: 30, seed: 8, size: 3, speed: 70, wind: 20 });
  ctx.restore();
  ink(ctx, [[1030, 170], [1030, 570]], 8, { seed: 1610, color: '#6C4F37', taper: false });
  // filing cabinet, a coat stand
  shape(ctx, rect(1440, 520, 200, 340), { fill: '#7FA8A6', line: 3.6, seed: 1611, grain: 0.3, shade: [{ pts: rect(1600, 510, 50, 360), color: '#5E8584', alpha: 0.9 }] });
  for (let i = 0; i < 3; i++) { ink(ctx, [[1450, 630 + i * 112], [1630, 630 + i * 112]], 3, { seed: 1612 + i, taper: false }); shape(ctx, rrect(1510, 560 + i * 112, 60, 14, 5), { fill: COL.chrome, line: 2.2, seed: 1615 + i, grain: 0 }); }
  ink(ctx, [[1760, 860], [1760, 380]], 9, { seed: 1620, taper: false, color: '#5A3520' });
  [[-1, 0], [1, 0]].forEach(([d], i) => ink(ctx, [[1760, 400], [1760 + d * 46, 370]], 7, { seed: 1621 + i, taper: false, color: '#5A3520' }));
  // door (open) at the far left
  shape(ctx, rect(80, 250, 280, 610), { fill: '#6C4F37', line: 3.6, seed: 1625, grain: 0.3 });
  shape(ctx, rect(100, 270, 240, 590), { fill: '#2A2230', line: 2.6, seed: 1626, grain: 0.1 });
  desk(ctx, 640, 640, 600, 220, { seed: 1640 });
  const L = deskLamp(ctx, 720, 640, { on: lampOn, k: 1.05, seed: 1650 });
  cup(ctx, 960, 640, t, { k: 1.0, seed: 1660, steam: 1 });
  // the swivel chair, pulled out and still turning: someone just got up
  chair(ctx, 1000, 862, { k: 1.05, turn: 0.9 - 0.6 * eo(seg(t, 0, 4)), seed: 1630 });
  return L;
}
export function sOffice(ctx, t) {
  const A = t + 29, tt = twos(t);
  const lampOn = A < 32.0;
  const L = officeSet(ctx, t, lampOn);
  const pull = A >= 31.9 && A < 32.1 ? 14 : 0, chainX = L.rim[0] - 8, chainY = L.rim[1] + 6;
  ink(ctx, [[chainX, chainY], [chainX, chainY + 46 + pull]], 2.4, { seed: 1670, taper: false, color: COL.chromeD });
  shape(ctx, ellipse(chainX, chainY + 50 + pull, 5, 5, 8), { fill: COL.badge, line: 2, seed: 1671, grain: 0 });
  let x;
  if (tt < 0.6) x = lerp(420, 500, ss(tt / 0.6));
  else if (tt < 2.5) x = 500;
  else if (tt < 2.9) x = lerp(500, 560, ss(seg(tt, 2.5, 2.9)));
  else if (tt < 3.15) x = 560;
  else x = lerp(560, 380, ss(seg(tt, 3.15, 4.0)));
  const P = { x, y: 868, s: 1, dir: 1, face: 'worried', shadow: true, torch: { on: true }, scarf: 2.2, look: [5, 2] };
  const walking = (tt < 0.6) || (tt >= 2.5 && tt < 2.9) || (tt >= 3.15);
  if (walking) Object.assign(P, walkPose((tt * 1.6) % 1 * (tt >= 3.15 ? -1 : 1)));
  let tg = [960, 610];
  if (tt >= 2.5 && tt < 3.2) { tg = [900, 700]; P.reach = { F: aimAt(P, tg[0], tg[1], Y, 0.6), B: bodyPt(P, chainX, chainY + 50, 1) }; P.face = 'determined'; }
  else { if (tt < 0.6) tg = [lerp(700, 960, ss(tt / 0.6)), 610]; if (tt >= 3.15) { tg = [lerp(900, 1100, seg(tt, 3.15, 4)), 700]; P.face = 'scared'; }
    P.reach = { F: aimAt(P, tg[0], tg[1], Y, 0.72) }; }
  const out = drawYoung(ctx, P), lens = out.lens;
  let b;
  const cone = conePts(L.rim[0], L.rim[1] - 6, L.ang, 120, 0.62, 40);
  night(ctx, lampOn ? '#A08A84' : '#5C4A60', g => {
    if (lampOn) { lit(g, cone, 0.85); lit(g, ellipse(L.rim[0] + 50, 644, 280, 38, 30), 1); }
    lit(g, rect(800, 170, 460, 400), 0.3);
    b = beamLights(g, lens, tg, { spread: 0.14 });
  });
  if (lampOn) glow(ctx, cone, 0.18, LT.lightL);
  beamTint(ctx, lens, tg, b);
  // call-out: the cup is still steaming
  callout(ctx, t, 0.5, 2.5, 1480, 300, 180, (g, r) => {
    shape(g, rect(-r, -r, 2 * r, 2 * r), { fill: '#E6C99A', line: 0, off: [0, 0], grain: 0.3 });
    shape(g, rect(-r, 70, 2 * r, r), { fill: '#C9955D', line: 4, seed: 1680, grain: 0.3 });
    cup(g, 0, 74, t, { k: 2.6, seed: 1681, steam: 0 });
    steamCurls(g, 0, -60, t, { k: 2.2, seed: 1685 });
  }, { leader: [960, 596] });
}

// ======================================================================= SHOT 9 · 33–38 · the lamp clicks back on behind him
export function sRelight(ctx, t) {
  const A = t + 33, tt = twos(t);
  const relit = A >= 34.5;
  const focus = [760, 340], z = 1 + 0.16 * ss(seg(t, 0.3, 5));
  ctx.save(); ctx.translate(focus[0], focus[1]); ctx.scale(z, z); ctx.translate(-focus[0], -focus[1]);
  corridorSet(ctx);
  waterCooler(ctx, 160, 832);
  const open = tt < 0.4 ? 0.55 * (1 - ss(tt / 0.4)) : (tt >= 3.5 && tt < 4.95 ? 0.16 * ss(seg(tt, 3.5, 3.7)) : 0);
  const D = door(ctx, 1000, 830, 260, 560, { lit: relit ? 1 : 0, seed: 1540, open, inside: (g, x, y, w, h) => { shape(g, rect(x, y, w, h), { fill: relit ? '#E6C99A' : '#2A2230', line: 0, off: [0, 0], grain: 0.2 }); } });
  // him: shut the door, walk away, freeze on the click, slow turn (eyes first), peek
  const P = { x: 900, y: 838, s: 1, dir: 1, face: 'worried', shadow: true, torch: { on: true }, scarf: 2.2 };
  let tg = [1100, 700];
  if (tt < 0.4) { P.x = lerp(960, 900, ss(tt / 0.4)); P.reach = { F: aimAt(P, 1100, 700, Y, 0.6), B: bodyPt(P, D.knob[0] - 4, D.knob[1], 1) }; }
  else if (tt < 1.4) { P.dir = -1; const w = walkX(tt, 0.5, 1.4, 900, 740); P.x = w.x; if (w.moving) Object.assign(P, walkPose(w.ph)); tg = [300, 880]; P.look = [-3, 2]; }
  else if (tt < 2.0) { P.dir = -1; P.x = 740; tg = [300, 880]; if (relit) { P.face = 'scared'; P.hy = tt < 1.6 ? -12 : 0; P.scarf = 1.4; P.look = [2, -2]; } }
  else if (tt < 3.0) { const u = seg(tt, 2.0, 3.0); P.x = 740; P.face = 'scared';
    if (u < 0.55) { P.dir = -1; P.look = [-8, -1]; P.tilt = -0.06; tg = [300, 880]; }
    else { P.dir = 1; P.sq = u < 0.65 ? 0.86 : 1; P.look = [5, -2]; tg = [1100, 560]; } }
  else { P.dir = 1; P.x = lerp(740, 860, ss(seg(tt, 3.0, 3.5))); P.face = 'scared'; tg = [1080, 760];
    P.reach = { F: aimAt(P, tg[0], tg[1], Y, 0.5), B: bodyPt(P, D.knob[0] - 4, D.knob[1], 1) }; P.lean = tt > 3.5 ? 0.16 : 0.06; P.look = [6, 0]; }
  if (!P.reach) P.reach = { F: aimAt(P, tg[0], tg[1], Y, 0.6) };
  P.blink = blinkAt(A, [36.2]);
  const out = drawYoung(ctx, P), lens = out.lens;
  let b;
  night(ctx, '#6A4A64', g => {
    if (relit) { lit(g, D.glass, 1); lit(g, doorSpill(1000, 260), 0.45); }
    b = beamLights(g, lens, tg, { spread: 0.15 });
  });
  if (relit) glow(ctx, D.glass, 0.25, LT.lightL);
  beamTint(ctx, lens, tg, b);
  ctx.restore();
  // call-out: the peek — lamp on, cup steaming, nobody there
  callout(ctx, t, 3.6, 4.85, 1500, 330, 200, (g, r) => officeInside(g, r, A), { leader: [1060, 440] });
}

// ======================================================================= SHOT 10 · 38–46 · the doors light one by one toward him
const DOORX = [300, 700, 1100, 1500, 1900];
const doorLitAt = [41, 40, 39, 38, -1];
export function shadowX(A) { if (A < 38) return 2010; if (A < 41) return 1610 - 400 * (A - 38); return 410; }
export function sRow(ctx, t) {
  const A = t + 38, tt = twos(t);
  // him: walks left (toward the stairs) as the light overtakes him; stops; torch dies; slaps; back; taps above
  const w = walkX(tt, 0, 3.0, 1760, 660, 1);
  const P = { x: w.x, y: 838, s: 0.95, dir: -1, face: 'scared', shadow: true, torch: { on: true }, scarf: 2.6 };
  if (w.moving) Object.assign(P, walkPose(w.ph, 0.9));
  const tOn = A < 41.8 ? 1 : A < 42 ? flick(A, 41.8, 42, 5) : A < 44 ? 0 : A < 44.15 ? flick(A, 44, 44.15, 7) : 1;
  P.torch.on = tOn > 0;
  let tg = [P.x - 420, 700];
  const lookDoor = i => [DOORX[i] + 110, 430];
  if (A < 41) { tg = [P.x - 380, 820]; P.look = [4, -7]; P.tilt = -0.12; }
  else if (A < 42) { tg = lookDoor(0); P.face = 'shock'; P.look = [-2, -6]; P.lean = -0.08; }
  else if (A < 44) { tg = lookDoor(0); const sl = (A >= 43 && A < 43.15) || (A >= 43.5 && A < 43.65); P.reach = { F: aimAt(P, tg[0], tg[1], Y, 0.5), B: bodyPt(P, P.x + 150 + (sl ? -30 : 20), 838 - 420 * 0.95, 1) }; }
  else { tg = [lookDoor(0)[0], 460]; if (A >= 44.5) { P.tilt = -0.42; P.look = [0, -6]; } }
  if (!P.reach) P.reach = { F: aimAt(P, tg[0], tg[1], Y, 0.66) };
  const cx = lerp(1500, 700, eio(seg(A, 38, 42.2))), z = 0.84;
  ctx.save(); ctx.translate(960, 560); ctx.scale(z, z); ctx.translate(-cx, -560);
  corridorSet(ctx);
  // the stairwell doorway at the far left
  shape(ctx, rect(-260, 250, 300, 580), { fill: '#6C4F37', line: 3.6, seed: 1700, grain: 0.3 });
  shape(ctx, rect(-240, 270, 260, 560), { fill: '#241C28', line: 2.6, seed: 1701, grain: 0.1 });
  const sx = shadowX(A), sdir = A >= 41.4 && A < 44 ? 1 : -1;
  const onAt = i => doorLitAt[i] < 0 || A >= doorLitAt[i];
  const Ds = DOORX.map((x, i) => {
    let shadow = null;
    const gx0 = x + 220 * 0.14, gx1 = x + 220 * 0.86;
    if (onAt(i) && A < 44 && sx > gx0 - 60 && sx < gx1 + 60) shadow = { u: (sx - gx0) / (gx1 - gx0), h: 1.15, ph: A * 1.6, dir: sdir };
    return door(ctx, x, 830, 220, 520, { lit: onAt(i) ? 1 : 0, seed: 1710 + i * 10, shadow });
  });
  const out = drawYoung(ctx, P), lens = out.lens;
  let b = null;
  night(ctx, '#5E425A', g => {
    DOORX.forEach((x, i) => { if (onAt(i)) { lit(g, Ds[i].glass, 1); lit(g, doorSpill(x, 220), 0.45); } });
    if (P.torch.on) b = beamLights(g, lens, tg, { spread: 0.15 });
  });
  DOORX.forEach((x, i) => { if (onAt(i)) glow(ctx, Ds[i].glass, 0.22, LT.lightL, 40 + i); });
  if (b) beamTint(ctx, lens, tg, b);
  // plaster dust falling at each tap above
  [44.5, 45.5].forEach((ta, j) => { if (A > ta && A < ta + 1.2) for (let i = 0; i < 9; i++) { const u = A - ta, x = P.x - 160 + hash(i, j + 50) * 320, y = -100 + u * 700 * (0.7 + hash(i, j + 60) * 0.5) + u * u * 200;
    shape(ctx, ellipse(x, y, 4, 4, 6), { fill: '#E6D8D0', line: 0, off: [0, 0], grain: 0, alpha: 0.9 }); } });
  ctx.restore();
}

// ======================================================================= SHOT 11 · 46–54 · the climb; a tread breaks over the well
const tread = i => [ST.x0 + ST.run * (i + 0.5), ST.y0 - ST.rise * (i + 1)];
const NOSE10 = [ST.x0 + ST.run * 10, ST.y0 - ST.rise * 11];   // front edge of tread 10 (960, 394)
const underY = x => ST.y0 + 60 + (x - ST.x0 - 60) * (-ST.rise * 14) / (ST.run * 14 - 60);   // the flight's underside
function wellVoid(ctx) {
  const { x0, y0, run, rise } = ST, n = 14, lx = x0 + run * n, ly = y0 - rise * n;
  const V = [[x0 + 40, y0 + 56], [lx, ly + 60], [lx + 296, ly + 38], [lx + 296, 3200], [x0 + 40, 3200]];
  shape(ctx, V, { fill: '#1C2C32', line: 0, off: [0, 0], grain: 0.25 });
  ctx.save(); path(ctx, V); ctx.clip();
  // flights further down the well, darker the deeper they are
  [[520, '#2C434B'], [1180, '#263B42'], [1840, '#22343A']].forEach(([dy, col], j) => {
    const pts = []; for (let i = 0; i <= n; i++) { const x = x0 + run * i, y = y0 + dy - rise * i; pts.push([x, y], [x, y - rise]); }
    shape(ctx, [...pts, [lx, ly + dy + 50], [x0 + 60, y0 + dy + 50]], { fill: col, line: 2.4, seed: 1860 + j, grain: 0.2 });
    shape(ctx, rect(lx - 4, ly + dy - 6, 300, 34), { fill: col, line: 2.4, seed: 1865 + j, grain: 0.2 });
  });
  ctx.restore();
  ink(ctx, [[x0 + 40, y0], [x0 + 40, 3200]], 3.4, { seed: 1869, taper: false });
}
function holeAt9(ctx) {   // the broken tread: a ragged gap through the flight
  const a = tread(9), x0 = a[0] - ST.run / 2 - 4, x1 = a[0] + ST.run / 2 + 4;
  shape(ctx, [[x0, a[1] - 12], [x0 + 18, a[1] - 2], [x0 + 34, a[1] - 14], [x1 - 20, a[1] - 4], [x1, a[1] - 14], [x1, underY(x1) + 6], [x1 - 26, underY(x1 - 26) + 14], [x0 + 22, underY(x0 + 22) + 4], [x0, underY(x0) + 8]], { fill: '#1A262C', line: 3, seed: 1870, grain: 0 });
  // splintered stubs of the tread at both ends
  [[x0 - 2, a[1] - 10, 1], [x1 + 2, a[1] - 10, -1]].forEach(([x, y, d], i) => shape(ctx, [[x, y - 6], [x + d * 26, y - 2], [x + d * 12, y + 3], [x + d * 22, y + 8], [x, y + 8]], { fill: '#C7D6D0', line: 2.4, seed: 1871 + i, grain: 0 }));
}
export function sClimb(ctx, t) {
  const A = t + 46, Ad = twos(A);
  if (A >= 50 && A < 52) { wellPlan(ctx, A); return; }
  const broken = A >= 49 ? { i: 9 } : null;
  let P, cx, cy, z = 1, tg = null;
  if (A < 49) {
    const s = (Ad - 46) / 0.333, C = climbPose(s, ST, 1);
    P = { x: C.x, y: C.y, s: 0.95, dir: 1, ik: { F: [C.ik.F[0] / 0.95, C.ik.F[1] / 0.95], B: [C.ik.B[0] / 0.95, C.ik.B[1] / 0.95] }, lean: 0.24, face: 'determined', scarf: 2.9, torch: { on: true } };
    tg = tread(Math.floor(s) + 4); P.reach = { F: aimAt(P, tg[0], tg[1], Y, 0.7), B: [60, -300, 1] };
    cx = P.x + 100; cy = P.y - 280;
  } else if (A < 52.0) {
    // hanging one-handed from the edge of tread 10; the torch hand flails over the drop
    P = { x: NOSE10[0] - 2, y: NOSE10[1] + 627, s: 0.95, dir: 1, face: 'scared', scarf: 1.2, torch: { on: true, hand: 'B' }, hands: { F: 'grip' } };
    const kick = Math.sin(Ad * 9) * 0.22, sw = Math.sin((Ad - 49) * 3.3) * 0.8;
    P.legs = { F: [0.1 + kick, 0.18], B: [-0.06 - kick, 0.3] };
    P.reach = { F: bodyPt(P, NOSE10[0] + 6, NOSE10[1] + 76, -1), B: [-12 + Math.sin(sw) * 150, -406 + Math.cos(sw) * 150, 1] };
    P.tilt = 0.32; P.look = [2, 6];
    cx = 950; cy = 660; z = 1.2;
    if (A < 49.3) { const k = (1 - (A - 49) / 0.3) * 14; cx += Math.sin(Ad * 70) * k; cy += Math.cos(Ad * 53) * k; }
  } else if (A < 52.6) {
    // the haul: the torch hand grabs the edge too, then he pulls up and rolls onto tread 11
    const u1 = ss(seg(Ad, 52.0, 52.3)), u2 = ss(seg(Ad, 52.3, 52.6));
    const hang = [NOSE10[0] - 2, NOSE10[1] + 627], top = tread(11);
    P = { x: lerp(hang[0], top[0] - 20, u2), y: lerp(hang[1], hang[1] - 340, u1) * (1 - u2) + (top[1] + 10) * u2, s: 0.95, dir: 1, face: 'determined', scarf: 1.6, torch: { on: true, hand: 'B' }, hands: { F: 'grip' } };
    P.crouch = 160 * u2; P.lean = 0.35 * u2;
    if (u2 < 1) P.reach = { F: bodyPt(P, NOSE10[0] + 6, lerp(NOSE10[1] + 76, NOSE10[1] - 2, u1), -1), B: bodyPt(P, NOSE10[0] - 16, NOSE10[1] - 2, -1) };
    P.legs = { F: [0.4 + u1, 0.6 + u1], B: [0.1, 0.9] };
    cx = lerp(950, P.x + 100, u2); cy = lerp(660, P.y - 280, u2); z = lerp(1.2, 1, u2);
  } else {
    const s = Math.min(13, 11 + (Ad - 52.6) / 0.2), C = climbPose(s, ST, 1);
    P = { x: C.x, y: C.y, s: 0.95, dir: 1, ik: { F: [C.ik.F[0] / 0.95, C.ik.F[1] / 0.95], B: [C.ik.B[0] / 0.95, C.ik.B[1] / 0.95] }, lean: 0.12, face: 'determined', scarf: 2.2, torch: { on: true } };
    tg = [P.x + 400, P.y - 200];
    if (A >= 53) { P.tilt = -0.42; P.look = [0, -6]; P.face = 'scared'; P.lean = 0; tg = [P.x + 260, P.y - 620]; }
    P.reach = { F: aimAt(P, tg[0], tg[1], Y, 0.7) };
    cx = lerp(P.x + 100, P.x + 60, ss(seg(A, 52.6, 53.4))); cy = P.y - 280;
  }
  ctx.save(); ctx.translate(960, 540); ctx.scale(z, z); ctx.translate(-cx, -cy);
  stairSet(ctx, A, { wall: '#6F96A0', wallD: '#5E8490', broken, n: 14 });
  wellVoid(ctx);
  if (broken) holeAt9(ctx);
  // splinters falling into the well
  if (A >= 49 && A < 50) { const u = A - 49, tr = tread(9); for (let i = 0; i < 6; i++) shape(ctx, xform(rect(-30, -5, 60, 10), tr[0] + (i - 3) * 16 + Math.sin(i) * 30 * u, tr[1] + 520 * u * u + i * 8 * u, u * (i - 2.5) * 2), { fill: '#C7D6D0', line: 2.4, seed: 1800 + i, grain: 0 }); }
  const out = drawYoung(ctx, P), lens = out.lens;
  if (!tg && lens) tg = [lens[0] + Math.cos(out.lensA) * 520, lens[1] + Math.sin(out.lensA) * 520];
  let b = null;
  const above = [[ST.x0 - 900, ST.y0 + 400], [ST.x0 + 40, ST.y0 + 400], [ST.x0 + 40, ST.y0 + 56], [ST.x0 + ST.run * 14, ST.y0 - ST.rise * 14 + 60], [ST.x0 + ST.run * 14 + 296, ST.y0 - ST.rise * 14 + 38], [ST.x0 + ST.run * 14 + 296, -3000], [ST.x0 - 900, -3000]];
  night(ctx, '#2F4A54', g => { lit(g, above, 0.16); if (lens) b = beamLights(g, lens, tg, { spread: 0.16, spill: 160 }); });
  if (b) beamTint(ctx, lens, tg, b);
  ctx.restore();
}
// top-down: looking straight down the square well. He hangs one-handed from the edge; the beam spins down the spiral.
function wellPlan(ctx, A) {
  const Ad = twos(A), u = seg(A, 50, 52), rot = 0.1 * u - 0.05, z = 1 + 0.07 * u;
  const C = [960, 380], cols = ['#7FA8A6', '#6C9492', '#5A8080', '#4A6C6E', '#3C5A5E', '#2E4A4E', '#223A3E', '#1A2E32'];
  const frame = () => { ctx.translate(960, 540); ctx.rotate(rot); ctx.scale(z, z); ctx.translate(-960, -540); };
  ctx.save(); frame();
  shape(ctx, rect(-400, -400, 2720, 1880), { fill: '#3E5E66', line: 0, off: [0, 0], grain: 0.3 });
  for (let k = 0; k < 8; k++) {
    const r = 600 * Math.pow(0.72, k), r2 = r * 0.68, ox = C[0], oy = C[1] + 160 * Math.pow(0.72, k);
    const ring = [[ox - r, oy - r], [ox + r, oy - r], [ox + r, oy + r], [ox - r, oy + r], [ox - r, oy - r], [ox - r2, oy - r2], [ox - r2, oy + r2], [ox + r2, oy + r2], [ox + r2, oy - r2], [ox - r2, oy - r2]];
    ctx.save(); path(ctx, ring); ctx.fillStyle = cols[k]; ctx.fill('evenodd'); ctx.restore();
    ink(ctx, rect(ox - r, oy - r, 2 * r, 2 * r), Math.max(1.5, 4 * Math.pow(0.82, k)), { closed: true, seed: 1820 + k, breaks: 0.15 });
    ink(ctx, rect(ox - r2, oy - r2, 2 * r2, 2 * r2), Math.max(1.2, 3 * Math.pow(0.82, k)), { closed: true, seed: 1828 + k, breaks: 0.2 });
    const side = k % 4, n = 8;   // treads across one side of each ring: the spiral
    for (let i = 1; i < n; i++) { const f = -r + (2 * r) * i / n, a = side * Math.PI / 2;
      const seg2 = [[f, -r], [f, -r2]].map(([x, y]) => [ox + x * Math.cos(a) - y * Math.sin(a), oy + x * Math.sin(a) + y * Math.cos(a)]);
      ink(ctx, seg2, Math.max(1, 2.6 * Math.pow(0.82, k)), { seed: 1840 + k * 10 + i, taper: false, color: '#22302E' }); }
  }
  const rc = 600 * Math.pow(0.72, 8);
  shape(ctx, rect(C[0] - rc, C[1] + 160 * Math.pow(0.72, 8) - rc, 2 * rc, 2 * rc), { fill: '#101820', line: 0, off: [0, 0], grain: 0 });
  // the near flight he hangs from: treads across the bottom of frame
  shape(ctx, rect(-400, 930, 2720, 600), { fill: '#7FA8A6', line: 4, seed: 1850, grain: 0.3 });
  for (let i = 0; i < 2; i++) ink(ctx, [[-400, 990 + i * 60], [2320, 990 + i * 60]], 3, { seed: 1851 + i, taper: false, color: '#4E6E6E' });
  // him from above: feet far below (small, kicking), shoulders, the flat cap, one arm up to the edge, the torch arm swinging
  const kick = Math.sin(Ad * 9) * 10, sw = Math.sin((Ad - 49) * 3.3) * 0.85;
  [[-44 + kick, 0], [40 - kick, 6]].forEach(([dx, dy], i) => shape(ctx, ellipse(960 + dx, 700 + dy, 20, 13, 12), { fill: PAL.ink, line: 0, off: [0, 0], grain: 0, seed: 1852 + i }));
  shape(ctx, ellipse(960, 800, 128, 74, 30), { fill: COL.coat, line: 4, seed: 1854, grain: 0.3, shade: [{ pts: rect(820, 800, 280, 80), color: COL.coatD, alpha: 0.7 }] });
  shape(ctx, ellipse(960, 828, 56, 24, 20), { fill: COL.scarf, line: 3, seed: 1855, grain: 0.3 });
  const ha = [1000, 948], sh = [1010, 812];   // the gripping arm: shoulder below, hand at the edge (nearer, bigger)
  shape(ctx, [[sh[0] - 22, sh[1]], [sh[0] + 22, sh[1]], [ha[0] + 30, ha[1] - 20], [ha[0] - 30, ha[1] - 20]], { fill: COL.coat, line: 3.6, seed: 1856, grain: 0.3 });
  drawHand(ctx, ha[0], ha[1] - 6, Math.PI / 2, 'grip', 1, 2.3);
  const tp = [900 - 90 * Math.cos(sw), 790 - 70 * Math.sin(sw)];   // torch hand swinging out over the drop
  shape(ctx, [[930, 800], [920, 776], [tp[0] + 10, tp[1] - 14], [tp[0] - 10, tp[1] + 14]], { fill: COL.coat, line: 3.4, seed: 1857, grain: 0.3 });
  const capC = [962, 772];
  shape(ctx, spline([[capC[0] - 52, capC[1] + 30], [capC[0], capC[1] + 78], [capC[0] + 52, capC[1] + 30]], false, 6).concat([[capC[0], capC[1] + 40]]), { fill: COL.capD, line: 3.4, seed: 1859, grain: 0.3 });
  shape(ctx, ellipse(capC[0], capC[1], 64, 56, 28), { fill: COL.cap, line: 4, seed: 1858, grain: 0.35 });
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + 0.3; ink(ctx, [[capC[0], capC[1]], [capC[0] + Math.cos(a) * 58, capC[1] + Math.sin(a) * 50]], 2.2, { seed: 1861 + i, taper: false, color: COL.capD }); }
  shape(ctx, ellipse(capC[0], capC[1], 8, 8, 10), { fill: COL.capD, line: 2, seed: 1860, grain: 0 });
  const ta = Math.atan2(C[1] - tp[1], C[0] - tp[0]) + Math.sin(Ad * 2.6) * 0.9;
  const lens = drawTorch(ctx, tp[0], tp[1], ta, 0.9, true);
  // the beam spinning down the spiral: a pool racing round the lower landings
  const ang = Ad * 2.6, pool = [C[0] + Math.cos(ang) * 230, C[1] + 60 + Math.sin(ang) * 200];
  const a = Math.atan2(pool[1] - lens[1], pool[0] - lens[0]), d = Math.hypot(pool[0] - lens[0], pool[1] - lens[1]);
  const cone = conePts(lens[0], lens[1], a, d, 0.2, 8);
  night(ctx, '#46626C', g => { lit(g, cone, 0.5); lit(g, ellipse(pool[0], pool[1], 110, 92, 28), 1); lit(g, rect(-400, 930, 2720, 600), 0.3); });
  glow(ctx, cone, 0.14);
  ctx.restore();
}

// ======================================================================= SHOT 12 · 54–56 · floor 11: a door swings open, light and a tall shadow pour out — he darts left
export function sCorr11(ctx, t) {
  const A = t + 54, tt = twos(t);
  const pan = A < 54.8 ? 0 : 520 * eio(seg(A, 54.8, 55.2));
  const tint = '#3E4A6E', openR = 0.85 * ss(seg(A, 54.0, 54.25));
  ctx.save(); ctx.translate(-80 + pan, 0);
  corridorSet(ctx, { wall: '#8E9CC0', wallD: '#7E8CB0', floor: '#66729A', floorD: '#56628A' });
  const openL = A >= 55.25 ? 0.7 * ss(seg(A, 55.25, 55.45)) : 0;
  const D = door(ctx, 140, 830, 250, 540, { lit: 1, seed: 1900, open: openL, inside: (g, x, y, w, h) => shape(g, rect(x, y, w, h), { fill: '#E6C99A', line: 0, off: [0, 0], grain: 0.2 }) });
  const bob = Math.abs(Math.sin(A * Math.PI * 2)) * 14;
  const R = door(ctx, 1500, 830, 260, 560, { lit: 1, seed: 1910, open: openR, inside: (g, x, y, w, h) => {
    shape(g, rect(x, y, w, h), { fill: '#E6C99A', line: 0, off: [0, 0], grain: 0.2 });
    shape(g, rect(x, y + h - 60, w, 60), { fill: '#C9A878', line: 0, off: [0, 0], grain: 0.2 });
    if (openR > 0.05) watchShadow(g, x + w * 0.66, y + h - 30 - bob * 0.3, h * 1.05, { ph: A * 1.4, dir: -1, alpha: 0.85 }); } });
  const rx0 = 1500 + 260 * (1 - openR * 0.82);
  const wedge = [[rx0, 832], [1760, 832], [1500, 1300], [rx0 - 620, 1300]];
  // him
  const P = { x: 880, y: 838, s: 0.95, dir: 1, face: 'determined', shadow: true, torch: { on: true }, scarf: 2.4 };
  let tg = [1300, 860];
  if (A < 54.3) { P.hy = Math.sin(tt * 18) * 3; P.face = 'worried'; }
  else if (A < 54.6) { P.face = 'shock'; P.hy = -12; tg = [1600, 600]; P.scarf = 1.5; }
  else { P.dir = -1; const w = walkX(tt, 0.6, 1.4, 880, 330, 0.95); P.x = w.x; Object.assign(P, walkPose(w.ph, 1, 1)); P.face = 'scared'; P.scarf = 0.2; tg = [100, 700]; }
  P.reach = { F: aimAt(P, tg[0], tg[1], Y, 0.6) };
  const out = A < 55.6 ? drawYoung(ctx, P) : null;
  let b = null;
  night(ctx, tint, g => {
    lit(g, D.glass, 1); lit(g, doorSpill(140, 250), 0.4);
    lit(g, R.glass, 1);
    if (openR > 0.05) { lit(g, rect(rx0, 270, 1760 - rx0, 560), 1); lit(g, wedge, 0.8); floorShadow(g, tint, 1660, 834, 640 + bob * 3, { shear: 0.6, flat: 0.66, ph: A * 1.4 }); }
    else lit(g, doorSpill(1500, 260), 0.4);
    if (out && out.lens) b = beamLights(g, out.lens, tg, { spread: 0.15 });
  });
  if (openR > 0.05) glow(ctx, wedge, 0.12);
  if (b) beamTint(ctx, out.lens, tg, b);
  ctx.restore();
  whip(ctx, seg(A, 54.8, 55.2), 1);
}

// ======================================================================= the end office (floor 11): the right eye of the face
export function endOffice(ctx, t, o = {}) {
  shape(ctx, rect(-300, -300, 2600, 1180), { fill: '#7FA0B4', line: 0, off: [0, 0], grain: 0.3 });
  shape(ctx, rect(-300, 620, 2600, 260), { fill: '#7090A4', line: 0, off: [0, 0], grain: 0.25 });
  ink(ctx, [[-300, 620], [2300, 620]], 3, { seed: 2000, breaks: 0.3, taper: false });
  shape(ctx, rect(-300, 880, 2600, 500), { fill: '#5A7488', line: 0, off: [0, 0], grain: 0.3 });
  shape(ctx, rect(-300, 868, 2600, 14), { fill: '#4A6478', line: 2.6, seed: 2001, grain: 0 });
  // the big facade window: snow, the hospital across the street with one lit window (planted)
  shape(ctx, rect(880, 120, 640, 540), { fill: '#3B4766', line: 4.5, seed: 2002, grain: 0.3 });
  shape(ctx, rect(904, 144, 592, 492), { fill: '#2E2A48', line: 3, seed: 2003, grain: 0.1 });
  ctx.save(); path(ctx, rect(904, 144, 592, 492)); ctx.clip();
  ctx.save(); ctx.translate(o.hosp?.[0] ?? 1200, o.hosp?.[1] ?? 640); ctx.scale(0.36, 0.36);
  hospital(ctx, 0, 300, { lw: 8, lit: o.hlit || ((r, c) => (r === 2 && c === 4 ? 1 : (hash(r, c, 3) > 0.7 ? 1 : 0))), child: o.child });
  ctx.restore();
  snow(ctx, t, 904, 144, 1496, 636, { n: 40, seed: 9, size: 3, speed: 70, wind: 22 });
  ctx.restore();
  ink(ctx, [[1200, 144], [1200, 636]], 10, { seed: 2004, color: '#3B4766', taper: false });
  shape(ctx, rect(860, 660, 680, 26), { fill: '#3B4766', line: 3.6, seed: 2005, grain: 0.2 });
  clockFace(ctx, 560, 300, 64, o.clockH ?? 8, o.clockM ?? 59, { seed: 2010 });
  if (o.door !== false) shape(ctx, rect(60, 300, 290, 580), { fill: '#3B4766', line: 3.6, seed: 2015, grain: 0.3 });
  shape(ctx, rrect(640, 800, 34, 46, 6), { fill: PAL.paperD, line: 2.6, seed: 2016, grain: 0 });
}
export const DESK = { x: 860, y: 612, w: 620, h: 268 };
// huddled under the desk, knees up, facing the door (left)
export function huddle(P, k = 1) {
  return Object.assign(P, { dir: -1, crouch: 212 * k, lean: 0.8 * k, tilt: 0.28 * k, legs: { F: [2.05 * k, 2.05 * k, 0.15], B: [1.85 * k, 1.95 * k, 0.15] } });
}

// ======================================================================= SHOT 13 · 56–60 · he yanks the cord: the lamp shatters
export function sHide(ctx, t) {
  const A = t + 56, Ad = twos(A);
  const z = 1 + 0.08 * ss(t / 4);
  ctx.save(); ctx.translate(1100, 700); ctx.scale(z, z); ctx.translate(-1100, -700);
  endOffice(ctx, A, { clockM: 58.6 });
  shape(ctx, rect(80, 320, 250, 560), { fill: '#2A2A40', line: 2.6, seed: 2017, grain: 0.1 });
  desk(ctx, DESK.x, DESK.y, DESK.w, DESK.h, { seed: 2020 });
  // the lamp on the desk's left end: yanked by its cord it flies off and shatters at 56.5
  const yank = Ad >= 56.1, lampOn = A < 56.5;
  let lx = 930, ly = DESK.y, tip = 0;
  if (yank && A < 56.5) { const u = seg(Ad, 56.1, 56.5); tip = -1.6 * u * u; lx = 930 - 170 * u; ly = DESK.y + 272 * u * u; }
  const cordEnd = yank ? [lerp(700, 560, seg(Ad, 56.0, 56.15)), 870] : [690, 830];
  if (A < 56.5) {
    ink(ctx, spline([[lx - 20, ly - 6], [lx - 60, ly + 60], [cordEnd[0] + 40, 876], cordEnd], false, 6), 3.4, { seed: 2030, taper: false });
    deskLamp(ctx, lx, ly, { on: lampOn, k: 1.05, tip, seed: 2040 });
  } else {
    deskLamp(ctx, 760, 884, { on: false, k: 1.05, tip: -1.45, seed: 2040 });
    ink(ctx, spline([[740, 870], [700, 880], [620, 878], [570, 872]], false, 6), 3.4, { seed: 2030, taper: false });
    shards(ctx, 720, 884, A, 56.5, { n: 14 });
  }
  // him
  const P = { x: 470, y: 888, s: 0.92, dir: 1, face: 'scared', shadow: true, torch: { on: A < 58.0 }, scarf: 2.2 };
  let tg = [200, 700];
  if (A < 56.45) { P.crouch = 90; P.lean = Ad >= 56.15 ? -0.12 : 0.3; P.reach = { F: aimAt(P, 930, 600, Y, 0.6), B: bodyPt(P, cordEnd[0], cordEnd[1] - 4, 1) }; P.face = 'determined'; tg = [930, 600]; }
  else if (A < 57.0) { P.face = 'shock'; P.crouch = 50; P.lean = -0.2; tg = [740, 880]; P.scarf = 1.4; P.hy = Math.sin(Ad * 40) * 3; }
  else if (A < 57.5) { const u = ss(seg(Ad, 57.0, 57.5)); P.x = lerp(470, 1080, u); P.crouch = lerp(50, 200, u); P.lean = lerp(0.2, 0.95, u); P.legs = { F: [1.2 * u, 1.6 * u], B: [-0.6 * u, 1.2 * u] }; P.tilt = 0.2 * u; tg = [1300, 880]; P.scarf = 3.1; }
  else { P.x = 1080; huddle(P); P.hy = shiver(A, 2.5, 3); tg = [700, 880]; P.reach = { F: [150, -70, 1], B: [125, -58, 1] }; P.hands = { B: 'grip' }; P.look = [3, 1]; }
  if (!P.reach) P.reach = { F: aimAt(P, tg[0], tg[1], Y, 0.6) };
  const out = drawYoung(ctx, P);
  if (A >= 57.4) shape(ctx, rect(DESK.x - 8, DESK.y, DESK.w + 16, 16), { fill: '#C9955D', line: 3.6, seed: 2029, grain: 0.3 });
  burst(ctx, 760, 862, A, 56.5, 0.5, { r: 150, n: 14 });
  const tint = lampOn ? '#6E8AA4' : '#2C3C52';
  let b = null;
  night(ctx, tint, g => {
    lit(g, rect(904, 144, 592, 492), 0.45); lit(g, [[904, 882], [1496, 882], [1700, 1300], [760, 1300]], 0.32);
    if (lampOn) { const L = conePts(lx + 36, ly - 92, Math.PI / 2 + 0.3 + tip, 110, 0.6, 30); lit(g, L, 0.85); lit(g, ellipse(lx + 60, ly, 260, 36, 26), 1); }
    if (P.torch.on && out.lens) b = beamLights(g, out.lens, tg, { spread: 0.15 });
    if (A >= 56.5 && A < 56.75) lit(g, ellipse(760, 860, 220, 160, 30), 0.8);
  });
  if (b) beamTint(ctx, out.lens, tg, b);
  if (A >= 58.0) darkEyes(ctx, P, out, blinkAt(A, [58.9, 59.6]));
  ctx.restore();
}

// ======================================================================= SHOT 14 · 60–66 · under the desk: silence; a glow, a shadow, the knob, the creak
export function sPOV(ctx, t) {
  const A = t + 60, tint = '#2C3C52';
  const z = 1 + 0.03 * (t / 6);
  ctx.save(); ctx.translate(960, 560); ctx.scale(z, z); ctx.translate(-960, -560);
  shape(ctx, rect(-200, -200, 2400, 980), { fill: '#7FA0B4', line: 0, off: [0, 0], grain: 0.3 });
  shape(ctx, rect(-200, 780, 2400, 500), { fill: '#5A7488', line: 0, off: [0, 0], grain: 0.3 });
  shape(ctx, rect(-200, 770, 2400, 12), { fill: '#4A6478', line: 2.6, seed: 2101, grain: 0 });
  const glowK = A < 61 ? 0 : A < 61.5 ? 0.55 : 1;
  const open = A < 64 ? 0 : 0.8 * eo(seg(A, 64.0, 64.9));
  const knob = A < 63 ? 0 : -1.3 * ss(seg(A, 63.0, 63.4));
  const sh = A >= 61.5 && A < 64 ? { u: 0.5 + Math.sin(A * 1.3) * 0.08, h: lerp(0.7, 1.25, ss(seg(A, 61.5, 63.5))), ph: A * 1.2, dir: -1, alpha: 0.85 } : null;
  const D = door(ctx, 830, 770, 260, 520, { lit: glowK >= 0.5 ? 1 : 0, seed: 2110, open, knob, shadow: sh, inside: (g, x, y, w, h) => shape(g, rect(x, y, w, h), { fill: '#E6C99A', line: 0, off: [0, 0], grain: 0.2 }) });
  // the broken lamp on the floor
  deskLamp(ctx, 420, 900, { on: false, k: 1.1, tip: -1.45, seed: 2120 });
  [[520, 905], [580, 918], [470, 930], [640, 900]].forEach(([x, y], i) => shape(ctx, xform([[0, -10], [9, 7], [-8, 5]], x, y, i), { fill: '#D9A23A', line: 2.2, seed: 2125 + i, grain: 0 }));
  const wedge = open > 0 ? [[830, 772], [830 + 260 * open, 772], [1400 + 600 * open, 1300], [500, 1300]] : null;
  const step = A < 65 ? 0 : A < 65.5 ? 1 : 2;
  night(ctx, tint, g => {
    lit(g, [[900, 782], [1500, 782], [1800, 1200], [700, 1200]], 0.3);
    if (glowK > 0) lit(g, D.glass, glowK);
    if (wedge) { lit(g, rect(830, 250, 260 * open + 2, 520), 1); lit(g, wedge, 0.85);
      floorShadow(g, tint, 1010, 776, 420 + step * 90, { shear: -0.15, flat: 0.95, dir: -1, ph: step * 0.5 }); }
  });
  if (wedge) glow(ctx, wedge, 0.14);
  ctx.restore();
  // the desk's underside framing the view (a dark foreground silhouette)
  shape(ctx, [[-20, -20], [1940, -20], [1940, 150], [-20, 190]], { fill: '#2E2119', line: 4.5, seed: 2130, grain: 0.3 });
  shape(ctx, [[-20, 150], [120, 150], [100, 1100], [-20, 1100]], { fill: '#261B14', line: 4.5, seed: 2131, grain: 0.3 });
  shape(ctx, [[1640, 130], [1940, 120], [1940, 1100], [1700, 1100]], { fill: '#261B14', line: 4.5, seed: 2132, grain: 0.3 });
  for (let i = 0; i < 3; i++) ink(ctx, [[1660, 300 + i * 240], [1940, 296 + i * 240]], 3, { seed: 2133 + i, taper: false, color: '#4A3A30' });
}
