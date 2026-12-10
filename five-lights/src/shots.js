// Every shot kind: draw(t, shot). Each reads only t and the shot's params (pure function of time).
import { K, SETS, W, H, ctx, push, pop, shape, fillP, strokeP, line, limb, rr, circ, ell, poly, bg, setBG, floor, stripes, dots,
  lerp, clamp, seg, ss, eo, ei, eio, back, wob, popS, hash, TAU, D2R, lw, beanP, starPath, dropPath, crescentPath,
  sunIcon, crescent, smallStar, minaret, pauseIcon, playIcon, judgeIcon, hud } from './kit.js';
import { front, side, faceCU, mitten, exAt, exF, mixFace, poseAt, POSE, drawFace, CAST, shade } from './chars.js';
import { mat, consoleBody, noteHighway, windowFrame, sky, door, bed, couch, chair, clockFace, ball, monitorScreen, tasbihLoop, bead, hospitalBed } from './props.js';
import { at, BT, TRACKS, buildEvents, SHOTS } from './timeline.js';

const AGE = { 1: { s: 0.8, y: 1 }, 2: { s: 0.92, y: 0.6 }, 3: { s: 1.02, y: 0.3 }, 4: { s: 1.1, y: 0 } };
const SCENE_AGE = { hook: 4, fajr: 1, dhuhr: 2, asr: 3, maghrib: 4, isha: 4, coda: 4 };
const ageOf = s => s.p.age ?? SCENE_AGE[s.scene] ?? 4;
const LUBS = buildEvents().filter(e => e.type === 'heart' && e.kind === 'lub');
const lt = (t, s) => t - s.t0;
const setb = (s, t, opt) => setBG(s.p.set ?? s.scene, t, opt);
const absK = (s, keys) => typeof keys === 'string' ? keys : keys.map(([b, n]) => [s.t0 + b * BT, n]);
function cam(z, cx, cy) { push(W / 2, H / 2, z); ctx.translate(-cx, -cy); }
const camOf = (s, t, z0 = 1) => { const z = s.p.z ?? [z0, z0]; return lerp(z[0], z[1], ss(seg(t, s.t0, s.t1))); };
const hop = (t, h = 10, ph = 0) => { const f = ((t / BT + ph) % 1 + 1) % 1; return 4 * h * f * (1 - f); };
const sleeve = who => who === 'mom' ? K.mom : who === 'boy' ? K.boy : who;

// ——— small shared pieces ———
function wallBand(y0, y1, col) { ctx.fillStyle = col; ctx.fillRect(-4000, y0, 9920, y1 - y0); }
function speedLines(n, col, t, dir = -1) { for (let i = 0; i < n; i++) { const y = H * hash(i * 9.1), x = ((hash(i * 2.3) * W + dir * t * 2600) % (W + 400) + W + 400) % (W + 400) - 200; line(x, y, x + 260, y, col, 10); } }
function judgeOver(s, t) { const j = s.p.judge; if (j) judgeIcon(j.kind, j.tx ?? 960, j.ty ?? 300, j.r ?? 120, t, j.t, { rot: -8 }); }

// ═══ basic ═══
function D_black() { bg('#0B0B10'); }
function D_white() { bg('#FFFFFF'); }

// ═══ faces ═══
function D_face(t, s) {
  const p = s.p, l = lt(t, s), dur = s.t1 - s.t0;
  setb(s, t);
  const who = p.who, age = who === 'boy' ? ageOf(s) : 0;
  const young = who === 'boy' ? (p.young ?? AGE[age].y) : 0;
  let z = p.zoom ?? 1;
  if (p.push) z *= lerp(p.push[0], p.push[1], ss(l / dur));
  else if (!p.still) z *= 1 + l * 0.03;
  let f = exAt(absK(s, p.ex), t);
  if (p.wet) f = { ...f };
  let acc;
  if (who === 'mom') acc = 'hijab';
  else if (who === 'boy') acc = p.kufi ? 'kufi' : p.phones === 1 ? 'phones' : p.phones === 'neck' ? 'neck' : null;
  else acc = undefined;
  let fx = 0, tilt = p.tilt ?? 0;
  if (p.turn) fx = lerp(40, 0, eo(seg(l, 0, 0.18)));
  if (p.bed) { tilt = -14; }
  push(0, 0);
  if (p.bed) {   // pillow behind the head
    push(960, 600, z, tilt * D2R); shape(rr(-760, -380, 1520, 900, 160), '#EEF2FA', 10); pop();
  }
  // headphones sliding off (drawn separately so they can move)
  let phOff = null;
  if (p.phonesOff) { phOff = ss(seg(t, p.phonesOff[0], p.phonesOff[1])); acc = phOff < 0.5 ? 'phones' : 'neck'; }
  const S = 5.2 * z;
  faceCU({ who, face: f, x: 960, y: 560, s: S, acc, t, glow: p.glow, glowCol: p.glowCol, young, fx, tilt });
  if (p.wet) {   // droplets on the face
    push(960, 560, S);
    for (let i = 0; i < 6; i++) { const x = -70 + hash(i * 3) * 140, y = -60 + hash(i * 7) * 90 + l * 40 * hash(i); push(x, y, 0.16); shape(dropPath(30), K.tear, 5); pop(); }
    pop();
  }
  pop();
}
function D_eye(t, s) {
  const p = s.p, l = lt(t, s);
  setb(s, t);
  let f;
  if (p.mode === 'snap') { f = l < 0.05 ? exF('shut') : { ...exF('stunned'), tr: 0.5, wd: 1 }; }
  else { const o = ss(seg(l, 0.3, 0.75)); f = { ...exF('calm'), eo: o, ly: 0.2, sm: 0, br: 0.3 }; }
  const S = 13 * (1 + l * 0.04) * (p.mode === 'snap' ? 1 + wob(l - 0.05, 0.05) : 1);
  faceCU({ who: p.who, face: f, x: 960 + 27 * S, y: 560, s: S, t, young: p.young ?? 0 });
  if (p.mode === 'self') { ctx.save(); ctx.globalAlpha = 0.22; ctx.fillStyle = '#FFE2D0'; ctx.beginPath(); ctx.moveTo(0, 300); ctx.lineTo(W, 120); ctx.lineTo(W, 520); ctx.lineTo(0, 700); ctx.fill(); ctx.restore(); }
}

// ═══ hook pieces ═══
function D_monitor(t, s) {
  setb(s, t);
  const l = lt(t, s);
  const z = 1 + l * 0.04;
  push(960, 540, z); monitorScreen(0, 0, 1300, 620, t, LUBS, s.p.flatAt ?? 1e9); pop();
}
function D_glyph(t, s) {
  setb(s, t, { speed: 80 });
  const l = lt(t, s), sc = popS(t, s.t0, 0.08), ic = s.p.icon;
  push(960, 540, sc * 1.0);
  icon(ic, t, l);
  pop();
}
export function icon(ic, t, l = 0) {
  switch (ic) {
    case 'lamps': for (let i = 0; i < 5; i++) shape(circ(-400 + i * 200, 0, 70), i < 1 ? K.gold : i < 2 ? K.goldD : K.gray, 12, 12); break;
    case 'clock': clockFace(0, 0, 300, l * 6, 1.2); break;
    case 'pause': pauseIcon(0, 0, 420, K.white, 12); break;
    case 'drop': push(0, 60, 4.5); shape(dropPath(30), K.water, 12); pop(); break;
    case 'sunset': push(0, 60); shape(circ(0, 0, 200), K.yellow, 12); pop(); fillP(rr(-1400, 66, 2800, 600, 0), '#B7363F'); line(-1400, 60, 1400, 60, K.ink, 14); break;
    case 'bead': bead(0, 0, 160); break;
    case 'crescent': crescent(0, 0, 260, K.gold); break;
    case 'star': shape(starPath(5, 300, 140), K.yellow, 14, 14); break;
    case 'lampcrack': {
      const k = clamp(l / 0.12);
      shape(circ(0, 0, 260), lerp(0, 1, k) > 0.5 ? '#7E8597' : K.gold, 14, 16);
      if (l > 0.02) { const c = new Path2D(); c.moveTo(-40, -260); c.lineTo(30, -90); c.lineTo(-50, 10); c.lineTo(40, 120); c.lineTo(0, 260); c.moveTo(30, -90); c.lineTo(170, -150); c.moveTo(-50, 10); c.lineTo(-190, 60); strokeP(c, K.ink, 14); }
      for (let i = 0; i < 7; i++) { const a = hash(i * 4.4) * TAU, d = l * (500 + hash(i) * 600); if (l > 0.05) shape(poly([[0, -18], [16, 10], [-14, 12]]), K.gold, 6), push(Math.cos(a) * d, Math.sin(a) * d + l * l * 1200, 1, l * 8 + i), shape(poly([[0, -22], [20, 12], [-16, 14]]), K.gold, 6), pop(); }
      break;
    }
    case 'console': consoleBody(0, 0, 2.4, (w, h) => noteHighway(w, h, t)); break;
    case 'ball': ball(0, 0, 200, t * 6); break;
    case 'mat': mat(-500, 500, 80, 300, 1); break;
    case 'phones': { const b = new Path2D(); b.moveTo(-200, 60); b.bezierCurveTo(-220, -280, 220, -280, 200, 60); strokeP(b, K.ink, 60); strokeP(b, K.phones, 34); shape(rr(-270, -20, 120, 200, 50), K.phones, 12); shape(rr(150, -20, 120, 200, 50), K.phones, 12); break; }
    case 'monitor': monitorScreen(0, 0, 1000, 460, t, LUBS); break;
  }
}
function D_solo(t, s) {
  setBG('hook', t, { speed: 0 });
  floor(800, '#141330');
  // a dim bed silhouette behind
  fillP(rr(1250, 560, 560, 120, 30), '#2C2B58'); fillP(rr(1220, 470, 40, 330, 16), '#2C2B58');
  // the shaft of light
  ctx.save(); ctx.globalAlpha = 0.22; ctx.fillStyle = '#E8E1FF';
  ctx.beginPath(); ctx.moveTo(1180, -40); ctx.lineTo(1420, -40); ctx.lineTo(1160, 980); ctx.lineTo(560, 980); ctx.closePath(); ctx.fill(); ctx.restore();
  push(960, 600, 1.7); ctx.translate(-760, -870);
  mat(560, 1060, 905, 70, 1);
  side({ who: 'boy', x: 700, y: 905, s: AGE[4].s * 1.15, pose: poseAt([[0, 'sujud']], 0), face: exF('shut'), acc: 'kufi', t });
  pop();
}
function D_rewind(t, s) {
  setBG(s.p.set, t, { speed: -900, kind: 'stripes' });
  const l = lt(t, s);
  speedLines(9, '#FFFFFF66', t, 1);
  const ic = { isha: 'monitor', maghrib: 'phones', asr: 'ball', dhuhr: 'console', fajr: 'drop' }[s.p.set];
  push(960 - l * 600, 540, 0.62 + (s.p.i % 3) * 0.08, ((s.p.i % 2) ? 0.08 : -0.08));
  icon(ic, t * -1, l);
  pop();
  // ◀◀ pictogram
  push(170, 150, 0.9); const a = poly([[0, 0], [70, -50], [70, 50]]), b = poly([[70, 0], [140, -50], [140, 50]]); shape(a, K.white, 9); shape(b, K.white, 9); pop();
}

// ═══ cards (round cards without words: the sun's position, five pips) ═══
const CARD = {
  1: { set: 'fajr', panel: '#FFE3EE', tod: 'dawn' }, 2: { set: 'dhuhr', panel: '#FFF4C2', tod: 'noon' }, 3: { set: 'asr', panel: '#FFE6CC', tod: 'aft' },
  4: { set: 'maghrib', panel: '#FFD9D0', tod: 'set' }, 5: { set: 'isha', panel: '#DCDBF5', tod: 'night' },
};
const PAST = ['star', 'half', 'ring', 'cross'];
function D_card(t, s) {
  const n = s.p.round, c = CARD[n], l = lt(t, s);
  setBG(c.set, t, { speed: 60 });
  const land = s.p.silent ? 0.9 : BT;
  const y = l < land ? lerp(-700, 0, ei(l / land)) : 40 * Math.exp(-(l - land) * 10) * Math.cos((l - land) * 30) * (l < land + 0.5 ? 1 : 0);
  const sq = l >= land ? 1 + wob(l - land, 0.08) : 1;
  push(960, 540 + y, 1, -1.2 * D2R); ctx.scale(1 / sq, sq);
  shape(rr(-620, -260, 1240, 460, 50), K.cream, 10, 14);
  // the little landscape: sky, horizon, sun/crescent, a minaret
  ctx.save(); const win = rr(-560, -210, 1120, 300, 30); ctx.clip(win);
  const sk = { dawn: ['#C9B6F5', '#FFC9A8'], noon: ['#8FD8FF', '#C6EEFF'], aft: ['#9CCBF2', '#FFD9A0'], set: ['#7A4AA8', '#FF8A66'], night: ['#16163E', '#24245A'] }[c.tod];
  ctx.fillStyle = sk[0]; ctx.fillRect(-600, -260, 1200, 360); ctx.fillStyle = sk[1]; ctx.fillRect(-600, -40, 1200, 200);
  const hy = 40, tt = t;
  if (c.tod === 'dawn') { sunIcon(120, hy + 30, 70, tt * 0.3); crescent(-300, -110, 46, K.white); }
  if (c.tod === 'noon') sunIcon(0, -120, 66, tt * 0.3);
  if (c.tod === 'aft') { sunIcon(300, -60, 60, tt * 0.3); }
  if (c.tod === 'set') { push(160, hy); shape(circ(0, 0, 90), K.yellow, 8); pop(); }
  if (c.tod === 'night') { crescent(220, -110, 62, K.gold); for (let i = 0; i < 9; i++) smallStar(-500 + hash(i * 2.2) * 1000, -190 + hash(i * 5.5) * 160, 8 + hash(i) * 6, '#FFF6C9'); }
  ctx.fillStyle = c.tod === 'night' ? '#0E0E2A' : '#00000038'; ctx.fillRect(-600, hy, 1200, 200);
  minaret(-330, hy + 4, 0.44, c.tod === 'night' ? '#0E0E2A' : '#00000055');
  if (c.tod === 'aft') {   // Asr: a stick whose shadow is as long as the stick
    line(140, hy, 140, hy - 90, K.ink, 10); const sh_ = new Path2D(); sh_.moveTo(140, hy); sh_.lineTo(40, hy + 22); strokeP(sh_, '#00000066', 12);
  }
  ctx.restore();
  strokeP(rr(-560, -210, 1120, 300, 30), K.ink, 8);
  line(-560, hy, 560, hy, K.ink, 6);
  // five pips: past results, the current one lit
  for (let i = 0; i < 5; i++) {
    const x = -320 + i * 160, yy = 150, tp = s.t0 + BT * 2 + i * BT * 0.16;
    const ps = s.p.silent ? 1 : popS(t, Math.min(tp, s.t0 + BT * 2), 0.2);
    push(x, yy, ps || 0.0001);
    if (i < n - 1) { judgeIcon(PAST[i], 0, 0, 46, t, -1, { noBurst: true, rot: 0 }); }
    else if (i === n - 1) { const pl = 1 + 0.08 * Math.sin(t * TAU * 2); push(0, 0, pl); shape(circ(0, 0, 44), n === 5 ? K.gold : K.yellow, 9, 8); if (n === 5) crescent(0, 0, 26, K.navy); else sunIcon(0, 0, 20, t, K.white); pop(); }
    else shape(circ(0, 0, 36), K.gray, 8);
    pop();
  }
  pop();
}

// ═══ FAJR ═══
function D_bedroom(t, s) {
  const l = lt(t, s);
  cam(1.3 + l * 0.02, 860, 640);
  setBG('fajr', t);
  floor(860, SETS.fajr.floor);
  windowFrame(1360, 200, 360, 380, 'dawn', t, { ms: 0.8 });
  // door at the left: opens on beat 2
  const op = back(seg(t, at(7, 2), at(7, 2.4)), 1.4);
  door(170, 380, 260, 480, op, {
    light: '#FFF1C9', inside: () => {
      if (t >= at(7, 2.1)) { const k = ss(seg(t, at(7, 2.1), at(7, 3.2))); front({ who: 'mom', x: 300, y: 860 + (1 - k) * 0, s: 1.35, face: exF('soft'), t, hop: t > at(7, 3) ? hop(t, 6) * 0 : 0, arms: 'down' }); }
    }
  });
  // bed + sleeping boy
  bed(620, 860, 700);
  const br = 1 + 0.03 * Math.sin(t * 2.4);
  shape(rr(630, 600, 200, 130, 50), K.white, 8);   // pillow
  push(840, 720, 0.95, -82 * D2R); front({ who: 'boy', x: 0, y: 0, s: 1, face: exF('sleep'), young: 1, t, noFeet: true, arms: [[-60, -20], [60, -20]] }); pop();
  // blanket with stars
  push(1040, 770, 1, 0); ctx.scale(1, br);
  const bl = rr(-270, -70, 560, 150, 50); shape(bl, '#7B6CF0', 8);
  ctx.save(); ctx.clip(bl); for (let i = 0; i < 8; i++) smallStar(-230 + i * 70, -30 + (i % 2) * 50, 12, K.yellow); ctx.restore();
  pop();
  // boy's foot sticking out
  shape(ell(1345, 760, 30, 18), K.boy, 7);
  pop();
}
function D_tickle(t, s) {
  const l = lt(t, s);
  setb(s, t);
  // blanket edge + a foot sticking out
  shape(rr(-100, 420, 820, 700, 90), '#7B6CF0', 10);
  for (let i = 0; i < 4; i++) smallStar(120 + i * 150, 560 + (i % 2) * 120, 26, K.yellow);
  push(880, 640, 1 + wob(l - 0.15, 0.06), 0.1 * Math.sin(l * 40));
  shape(ell(0, 0, 220, 130), K.boy, 10);
  for (let i = 0; i < 3; i++) shape(circ(150 + i * 2, -70 + i * 60, 34), K.boy, 8);
  pop();
  // mom's mitten tickling (wiggles)
  const wg = Math.sin(l * 70) * 18;
  mitten(1320 + wg, 520 - wg * 0.6, 70, Math.PI + 0.6, K.mom, { len: 520 });
  for (let i = 0; i < 3; i++) { const a = -0.8 + i * 0.4; line(1180 + Math.cos(a) * 120, 420 + Math.sin(a) * 120, 1180 + Math.cos(a) * 170, 420 + Math.sin(a) * 170, K.ink, 9); }
}
function D_toes(t, s) {
  const l = lt(t, s);
  setb(s, t);
  const curl = back(seg(l, 0, 0.12), 3);
  push(960, 600, 2.2, -0.2 * curl);
  shape(ell(0, 0, 220, 130 * (1 - 0.15 * curl)), K.boy, 10);
  for (let i = 0; i < 3; i++) { push(170, -80 + i * 70, 1, curl * 0.8); shape(circ(0, 0, 38), K.boy, 8); pop(); }
  pop();
  for (let i = 0; i < 6; i++) { const a = i * TAU / 6, r1 = 420 + l * 300; ctx.save(); ctx.globalAlpha = 1 - l * 2; line(960 + Math.cos(a) * r1, 600 + Math.sin(a) * r1, 960 + Math.cos(a) * (r1 + 80), 600 + Math.sin(a) * (r1 + 80), K.white, 14); ctx.restore(); }
}
function D_tap(t, s) {
  const l = lt(t, s);
  setb(s, t);
  // faucet
  shape(rr(700, 180, 520, 120, 50), K.gray, 10, 12);
  shape(rr(1080, 260, 120, 260, 50), K.gray, 10);
  push(960, 230, 1, -0.6 * back(seg(l, 0, 0.12)));
  shape(rr(-30, -150, 60, 150, 26), K.grayD, 9); shape(rr(-110, -170, 220, 50, 25), K.grayD, 9);
  pop();
  if (l > 0.08) { const len = clamp((l - 0.08) / 0.15) * 520; shape(rr(1110, 500, 60, len, 30), K.water, 9); }
}
function D_drop(t, s) {
  const l = lt(t, s), p = s.p, dur = s.t1 - s.t0;
  setb(s, t);
  const x = p.x ?? 960;
  if (p.mode === 'chin') {
    faceCU({ who: 'boy', face: exF('squeeze'), x: 960, y: -200, s: 5.6, young: AGE[ageOf(s)].y, t });
  }
  if (p.mode === 'iv') {   // an IV bag and tube
    shape(rr(760, -120, 400, 420, 60), '#E8F6FF', 10, 12); shape(rr(820, 120, 280, 140, 30), '#BFE6FF', 0);
    shape(rr(900, 300, 120, 120, 20), '#E8F6FF', 9); line(960, 420, 960, 470, K.ink, 10);
    shape(rr(915, 470, 90, 230, 30), '#E8F6FF', 9); fillP(rr(925, 620, 70, 70, 20), '#BFE6FF');
  }
  const y0 = p.mode === 'iv' ? 520 : p.mode === 'chin' ? 330 : 150, y1 = p.mode === 'iv' ? 680 : 980;
  const k = ei(seg(l, 0.05, dur * 0.85));
  const y = lerp(y0, y1, k);
  const sq = l > dur * 0.85 ? 1.4 : 1;
  push(x, y, 3.2 * (p.mode === 'iv' ? 0.4 : 1), 0, 3.2 * (p.mode === 'iv' ? 0.4 : 1) / sq);
  shape(dropPath(30), K.water, 10); fillP(ell(-10, -14, 7, 11, 0.3), '#FFFFFFAA');
  pop();
  if (l > dur * 0.85 && p.mode !== 'iv') { const r = (l - dur * 0.85) * 2400; strokeP(ell(x, y1 + 40, r, r * 0.25), K.white, 10); }
}
function D_cup(t, s) {
  const l = lt(t, s);
  setb(s, t);
  const yo = ageOf(s) >= 4 ? 1.2 : 1;
  const r = 130 * yo;
  // water pouring into cupped mittens
  shape(rr(930, -40, 70, 520, 35), K.water, 9);
  for (const sg of [-1, 1]) mitten(960 + sg * r * 0.72, 640, r, sg < 0 ? -1.2 : Math.PI + 1.2, K.boy, { len: r * 5 });
  shape(ell(960, 600, r * 1.25, r * 0.42), K.water, 8);
  for (let i = 0; i < 6; i++) { const a = -Math.PI * hash(i), d = 60 + l * 700 * hash(i * 3); push(960 + Math.cos(a) * d, 520 + Math.sin(a) * d * 0.6 + l * l * 800, 0.4); shape(dropPath(30), K.water, 5); pop(); }
}
function D_splash(t, s) {
  const l = lt(t, s);
  setb(s, t);
  const age = ageOf(s);
  faceCU({ who: 'boy', face: exF('squeeze'), x: 960, y: 520, s: 4.6 * (1 + wob(l, 0.05)), young: AGE[age].y, t });
  // a sheet of water hitting the face
  const k = eo(seg(l, 0, 0.12));
  for (let i = 0; i < 14; i++) { const a = -Math.PI * 0.95 + hash(i * 1.7) * Math.PI * 0.9, d = 300 + k * 520 * (0.5 + hash(i)); push(960 + Math.cos(a) * d, 520 + Math.sin(a) * d + l * l * 900, 0.9 * (1 - l)); shape(dropPath(30), K.water, 10); pop(); }
  for (const sg of [-1, 1]) mitten(960 + sg * 560, 760 - (1 - k) * 200, 150, sg < 0 ? -0.6 : Math.PI + 0.6, K.boy, { len: 600 });
}
function D_feet(t, s) {
  const l = lt(t, s);
  setb(s, t);
  floor(780, '#E8F6FF');
  for (const x of [760, 1160]) { shape(ell(x, 740, 170, 80), K.boy, 10); }
  for (let i = 0; i < 9; i++) { const x = 600 + i * 80, y = 300 + ((l * 1600 + i * 130) % 480); push(x, y, 0.6); shape(dropPath(30), K.water, 6); pop(); }
  strokeP(ell(960, 800, 520 + l * 200, 40), K.white, 8);
}

// ═══ the prayer stage (side view) — used by Fajr, Dhuhr, Asr ═══
const STAGE = {
  fajr: { mom: { x: 1120, y: 880, mat: [960, 1420, 880, 80] }, boy: { x: 770, y: 942, mat: [640, 960, 942, 66] } },
  dhuhr: { mom: { x: 1160, y: 880, mat: [1000, 1460, 880, 80] }, boy: { x: 820, y: 942, mat: [690, 1010, 942, 66] } },
  asr: { mom: { x: 1120, y: 880, mat: [960, 1420, 880, 80] }, boy: { x: 770, y: 942, mat: [640, 960, 942, 66] } },
  coda: { mom: { x: 1120, y: 880, mat: [960, 1420, 880, 80] }, boy: { x: 770, y: 942, mat: [640, 960, 942, 66] } },
};
function stageCam(s, t, sc, momPose) {
  const c = s.p.cam ?? 'wide';
  const st = STAGE[sc];
  if (c === 'match') {   // her forehead at the ball's landing point (960, 600)
    const z = 1.9, hx = st.mom.x + 1.25 * 164, hy = st.mom.y;
    push(0, 0); ctx.translate(960, 640); ctx.scale(z, z); ctx.translate(-hx, -hy); return () => pop();
  }
  if (c === 'close') { push(0, 0); const z = 1.75; ctx.translate(960, 560); ctx.scale(z, z); ctx.translate(-(st.mom.x + 90), -(st.mom.y - 150)); return () => pop(); }
  const z = camOf(s, t, 1) * 1.6;
  cam(z, 1000, 700); return () => pop();
}
function D_prayer(t, s) {
  const sc = s.p.scene, st = STAGE[sc], tr = TRACKS[sc];
  const end = stageCam(s, t, sc);
  setBG(sc, t);
  // back wall props
  if (sc === 'fajr') { windowFrame(1380, 180, 320, 340, 'dawn', t, { ms: 0.7 }); }
  if (sc === 'dhuhr') {
    windowFrame(1420, 160, 300, 300, 'noon', t, { ms: 0.6 });
    couch(170, 820, 420, '#FF8C42');
    // the boy on the couch after he leaves (bar 25)
    const leave = at(25, 0.5), arrive = at(25, 1.0);
    if (t >= arrive) {
      front({ who: 'boy', x: 380, y: 700 - hop(t, 14), s: 0.8, face: exF('focus'), young: AGE[2].y, t, arms: [[-40, -60], [40, -60]] });
      consoleBody(380, 652 - hop(t, 14) * 0.8, 0.3, (w, h) => noteHighway(w, h, t));
    } else consoleBody(330, 600, 0.3, (w, h) => { ctx.fillStyle = '#26234A'; ctx.fillRect(-w / 2, -h / 2, w, h); if (Math.sin(t * TAU * 2) > 0) pauseIcon(0, 0, h * 0.5, K.white, 3); });
  }
  if (sc === 'asr') windowFrame(1400, 170, 320, 340, 'aft', t, { ms: 0.7 });
  floor(800, SETS[sc].floor);
  // mats
  const un = s.p.unroll;
  const u0 = un ? eo(seg(t, un[0], un[0] + 0.35)) : 1, u1 = un ? eo(seg(t, un[1], un[1] + 0.3)) : 1;
  mat(st.mom.mat[0], st.mom.mat[1], st.mom.mat[2], st.mom.mat[3], u0);
  mat(st.boy.mat[0], st.boy.mat[1], st.boy.mat[2], st.boy.mat[3], u1);
  // characters (mom behind, boy in front)
  const stp = s.p.step;
  const momX = stp ? lerp(st.mom.x - 240, st.mom.x, back(seg(t, stp[0], stp[0] + 0.3))) : st.mom.x;
  const momHop = stp ? Math.max(0, Math.sin(seg(t, stp[0], stp[0] + 0.3) * Math.PI)) * 30 : 0;
  side({ who: 'mom', x: momX, y: st.mom.y - momHop, s: 1.25, pose: poseAt(tr.mom, t), face: exAt(tr.momF, t), t });
  if (tr.boy) {
    const age = SCENE_AGE[sc];
    let bx = stp ? lerp(st.boy.x - 200, st.boy.x, back(seg(t, stp[1], stp[1] + 0.3))) : st.boy.x;
    const bhop = stp ? Math.max(0, Math.sin(seg(t, stp[1], stp[1] + 0.3) * Math.PI)) * 26 : 0;
    let show = true, by = st.boy.y - bhop;
    if (sc === 'dhuhr') { const k = seg(t, at(25, 0.5), at(25, 1.0)); bx = lerp(st.boy.x, 300, ss(k)); by -= Math.sin(k * Math.PI) * 60; show = t < at(25, 1.0); }
    if (show) side({ who: 'boy', x: bx, y: by, s: AGE[age].s * 1.25, f: sc === 'dhuhr' && t > at(25, 0.5) ? -1 : 1, pose: poseAt(tr.boy, t), face: exAt(tr.boyF, t), acc: 'kufi', young: AGE[age].y, t });
  }
  end();
  judgeOver(s, t);
}
function D_foreheads(t, s) {
  setb(s, t);
  floor(700, K.teal);
  strokeP(rr(-50, 740, 2100, 400, 0), K.gold, 10);
  // two bean heads touching the mat (the tops of the beans), big and small, kufi + hijab
  push(640, 700, 3.2, 108 * D2R); push(0, -2); shape(beanP, K.mom, 8); ctx.save(); ctx.clip(beanP); drawFace(exF('shut'), { dx: 40, col: K.mom, mom: true, squash: 0.8 }); ctx.restore();
  const p = new Path2D(); p.moveTo(-96, -24); p.bezierCurveTo(-104, -128, -62, -188, 0, -188); p.bezierCurveTo(62, -188, 100, -128, 94, -40); p.bezierCurveTo(70, -26, 40, -36, 10, -30); p.bezierCurveTo(-30, -24, -70, 0, -96, -24); p.closePath(); p.moveTo(92, -102); p.ellipse(40, -102, 52, 52, 0, 0, TAU);
  ctx.fillStyle = K.hijab; ctx.fill(p, 'evenodd'); strokeP(p, K.ink, 8);
  pop(); pop();
  push(1420, 700, 2.1, 108 * D2R); push(0, -2); shape(beanP, K.boy, 8); ctx.save(); ctx.clip(beanP); drawFace(exF('shut'), { dx: 40, col: K.boy, young: 1, squash: 0.8 }); ctx.restore();
  const k = new Path2D(); k.moveTo(-58, -150); k.bezierCurveTo(-56, -196, 56, -196, 58, -150); k.quadraticCurveTo(0, -140, -58, -150); k.closePath(); shape(k, K.white, 7);
  pop(); pop();
}
function D_hands(t, s) {
  const l = lt(t, s), p = s.p, m = p.mode;
  setb(s, t);
  if (m === 'slip') {
    floor(760, '#EEF2FA', true);
    const k = ss(l / 0.5);
    mitten(900, 660, 120, -0.4, K.boy, { len: 900 });
    mitten(1060 + k * 140, 620 + k * 160, 140, Math.PI + 0.5, K.mom, { len: 900 });
  } else if (m === 'ears2') {
    // her head (left) and his head (right), hands raised beside them
    push(560, 640, 2.4); front({ who: 'mom', x: 0, y: 160, s: 1, face: exF('calm'), arms: [[-118, -150], [118, -150]], t, noFeet: true }); pop();
    push(1420, 720, 1.6); front({ who: 'boy', x: 0, y: 160, s: 1, face: exF('lookR'), young: 1, acc: 'kufi', arms: [[-112, -150], [112, -150]], t, noFeet: true }); pop();
  } else if (m === 'hold') {
    bg('#E9EEF7'); stripes('#DDE3F0', 60, -20, t * 10);
    const sq = 1 + 0.02 * Math.sin(t * 9);
    mitten(1040, 560, 150, Math.PI - 0.3, K.mom, { len: 1000 });
    fillP(rr(980, 470, 80, 40, 10), '#FFFFFFCC'); strokeP(rr(980, 470, 80, 40, 10), K.ink, 4);
    mitten(880, 600 * sq, 118, -0.1, K.boy, { len: 900, thumb: 0.2 });
  } else if (m === 'raiseHers') {
    // her face at the top, her hands lifted by his
    faceCU({ who: 'mom', face: exAt([[s.t0, 'pale'], [s.t0 + 1.0, 'soft']], t), x: 960, y: 210, s: 3.4, t });
    const k = eio(seg(l, 0.1, 1.2));
    for (const sg of [-1, 1]) {
      const hx = 960 + sg * lerp(260, 420, k), hy = lerp(980, 330, k);
      mitten(hx, hy, 92, sg < 0 ? -1.2 : Math.PI + 1.2, K.mom, { len: 700 });
      mitten(hx + sg * 30, hy + 150, 80, sg < 0 ? -0.5 : Math.PI + 0.5, K.boy, { len: 700 });
    }
  } else if (m === 'headOnHand') {
    bg('#E9EEF7'); stripes('#DDE3F0', 60, -20, t * 10);
    mitten(1180, 700, 150, Math.PI - 0.3, K.mom, { len: 1000 });
    const sh_ = Math.sin(t * 34) * 6 * (l > 0.2 ? 1 : 0);
    push(840, 690 + sh_, 3.4, 100 * D2R); push(0, -2); shape(beanP, K.boy, 8); ctx.save(); ctx.clip(beanP); drawFace(exF('cry'), { dx: 30, t, col: K.boy, squash: 0.8 }); ctx.restore(); pop(); pop();
  }
}
function D_kiss(t, s) {
  const l = lt(t, s);
  setb(s, t);
  const k = eo(seg(l, 0, 0.25));
  push(0, 0);
  faceCU({ who: 'boy', face: exF(l > 0.2 ? 'giggle' : 'shut'), x: 1240, y: 640, s: 3.4, young: 1, acc: 'kufi', t });
  faceCU({ who: 'mom', face: exF('kiss'), x: lerp(560, 700, k), y: 420, s: 4.2, t, tilt: 16, fx: 30 });
  pop();
  if (l > 0.25) for (let i = 0; i < 3; i++) { const a = -0.9 + i * 0.5, d = 120 + (l - 0.25) * 400; push(1180 + Math.cos(a) * d, 300 + Math.sin(a) * d, 0.6); shape(starPath(4, 40, 14), K.white, 6); pop(); }
  judgeOver(s, t);
}
function D_silhouette(t, s) {
  const p = s.p, l = lt(t, s);
  setb(s, t, { speed: 0 });
  floor(900, SETS[s.scene === 'coda' ? 'coda' : 'fajr'].floor);
  // the window: a big pale rectangle
  shape(rr(560, 80, 800, 820, 30), K.cream, 10, 14);
  ctx.save(); ctx.clip(rr(560, 80, 800, 820, 30)); sky(560, 80, 800, 820, p.n === 1 ? 'dawn2' : 'dawn', t, { noCity: true }); ctx.restore();
  strokeP(rr(560, 80, 800, 820, 30), K.ink, 10);
  const sil = (x, h, kind) => {
    const sc = h / 300;
    push(x, 900, sc);
    const bp = new Path2D(BEAN_TALL); fillP(bp, K.ink);
    if (kind === 'mom') { const hood = new Path2D(); hood.ellipse(0, -270, 74, 52, 0, Math.PI, TAU); fillP(hood, K.ink); fillP(ell(0, -255, 78, 60), K.ink); }
    if (kind === 'boy') fillP(ell(0, -294, 50, 26), K.ink);
    pop();
  };
  if (p.n === 2) { sil(860, 520, 'mom'); sil(1060, 400, 'boy'); }
  else { sil(860, 500, 'boy'); }
}
const BEAN_TALL = 'M -55 -10 C -60 -200 -40 -300 0 -300 C 40 -300 60 -200 55 -10 C 50 0 -50 0 -55 -10 Z';

// ═══ DHUHR ═══
function D_screen(t, s) {
  const l = lt(t, s), p = s.p, m = p.mode;
  setb(s, t);
  // the console filling the frame, screen in the middle
  shape(rr(140, 40, 1640, 1000, 120), K.console, 12, 16);
  const sx = 260, sy = 150, sw = 1400, sh_ = 780;
  shape(rr(sx, sy, sw, sh_, 40), K.screen, 10);
  ctx.save(); ctx.clip(rr(sx, sy, sw, sh_, 40)); push(960, 540);
  if (m === 'pause2play') {
    const press = at(16, 1);
    if (t < press) { ctx.fillStyle = '#26234A'; ctx.fillRect(-700, -400, 1400, 800); pauseIcon(0, 0, 420, K.white, 10, 90); }
    else if (t < press + BT) { ctx.fillStyle = '#26234A'; ctx.fillRect(-700, -400, 1400, 800); push(0, 0, popS(t, press, 0.15)); playIcon(0, 0, 420, K.yellow, 10); pop(); }
    else { push(0, 0, 1); noteHighway(1400, 780, t); pop(); const k = seg(t, press + BT, press + BT + 0.3); if (k < 1) { ctx.save(); ctx.globalAlpha = 1 - k; strokeP(circ(0, 0, 200 + k * 700), K.white, 30); ctx.restore(); } }
  } else if (m === 'notes') noteHighway(1400, 780, t, { fast: p.fast });
  else if (m === 'star') { noteHighway(1400, 780, t); push(0, -40, popS(t, s.t0, 0.15) * 1.1, -0.15); shape(starPath(5, 230, 105), K.yellow, 12, 12); pop(); }
  else if (m === 'pause') { push(0, 0, 1); noteHighway(1400, 780, s.t0); pop(); ctx.fillStyle = '#00000088'; ctx.fillRect(-700, -400, 1400, 800); push(0, 0, popS(t, s.t0, 0.18)); pauseIcon(0, 0, 420, K.white, 10, 90); pop(); }
  else if (m === 'stack') {
    ctx.fillStyle = '#26234A'; ctx.fillRect(-700, -400, 1400, 800);
    const n = Math.min(22, Math.floor((t - at(37)) / BT) + 6);
    for (let i = 0; i < n; i++) { const c = i % 6, r = Math.floor(i / 6); push(-420 + c * 168, 300 - r * 150, i === n - 1 ? popS(t, s.t0 + (i - n + 1) * BT, 0.15) + 0.0001 : 1); shape(starPath(5, 64, 28), [K.yellow, K.pink, K.sky][r % 3], 8); pop(); }
    for (let i = 0; i < 3; i++) { const y = -330 + ((t * 600 + i * 260) % 780); fillP(rr(520, y, 40, 120, 20), K.red); }
  }
  pop(); ctx.restore();
  // d-pad / buttons
  const dp = new Path2D(); dp.rect(170, 480, 70, 24); dp.rect(193, 457, 24, 70); fillP(dp, K.ink);
  shape(circ(1740, 470, 22), K.red, 7); shape(circ(1740, 560, 22), K.yellow, 7);
  if (m === 'pause2play') { const press = at(16, 1), k = seg(t, press - 0.25, press), k2 = seg(t, press, press + 0.2); if (k > 0 && k2 < 1) mitten(1700 - k * 40, 700 - k * 120 + k2 * 260, 120, -2.3, K.boy, { len: 600, thumb: 1 - k }); }
  if (m === 'pause') { mitten(1720, 560 + (1 - eo(seg(l, 0, 0.1))) * 60, 110, -2.4, K.boy, { len: 600 }); }
}
function D_thumbs(t, s) {
  const l = lt(t, s), p = s.p;
  setb(s, t);
  const step = p.fast ? BT / 4 : BT / 2;
  const ph = ((t / step) % 1), press = ph < 0.35 ? 1 - ph / 0.35 : 0;
  consoleBody(960, 880, 3.6, (w, h) => noteHighway(w, h, t, { fast: p.fast }));
  for (const sg of [-1, 1]) {
    const pr = sg < 0 ? press : (((t / step) + 0.5) % 1) < 0.35 ? 1 : 0;
    mitten(960 + sg * 520, 800 + pr * 14, 120, sg < 0 ? 0.9 : Math.PI - 0.9, K.boy, { len: 700, thumb: pr });
  }
  ctx.save(); ctx.globalAlpha = 0.12; ctx.fillStyle = '#C9F3FF'; ctx.fillRect(0, 0, W, H); ctx.restore();
}
function D_living(t, s) {
  const p = s.p, l = lt(t, s);
  cam(1.45 + l * 0.02, 1150, 640);
  setBG('dhuhr', t);
  floor(860, SETS.dhuhr.floor);
  windowFrame(1130, 190, 280, 280, 'noon', t, { ms: 0.75 });
  // doorway at the right
  shape(rr(1520, 300, 260, 560, 10), K.cream, 8);
  if (p.momDoor) { const k = back(seg(l, 0, 0.25), 1.4); push(lerp(1900, 1650, k), 860); front({ who: 'mom', x: 0, y: 0, s: 1.25, face: exF('patient'), t, arms: [[-80, -60], [40, -40]] }); mat(-130, 100, -200, 46, 0, {}); pop(); }
  couch(520, 860, 560, '#FF8C42');
  // boy on the couch, bouncing on the beat, console in hand
  let bx = 800, by = 740 - hop(t, 16, 0), bf = exF('grin');
  if (p.boyRun) { const k = seg(t, p.boyRun, p.boyRun + 1.2); bx = lerp(800, 2200, ei(k)); by = 740 - Math.sin(Math.min(1, k * 3) * Math.PI) * 140; bf = exF('guilt'); }
  front({ who: 'boy', x: bx, y: by, s: 1.0, face: bf, young: AGE[2].y, t, arms: [[-46, -66], [46, -66]], glow: 1 });
  consoleBody(bx, by - 34, 0.34, (w, h) => p.boyRun ? (ctx.fillStyle = '#26234A', ctx.fillRect(-w / 2, -h / 2, w, h), pauseIcon(0, 0, h * 0.5, K.white, 3)) : noteHighway(w, h, t));
  pop();
}
function D_knock(t, s) {
  const l = lt(t, s);
  setb(s, t);
  shape(rr(1100, -40, 260, 1200, 10), K.woodD, 10); shape(rr(1360, -40, 600, 1200, 0), K.cream, 0);
  const kk = (b) => { const d = l - b * BT; return d >= -0.08 && d < 0.15 ? (d < 0 ? (d + 0.08) / 0.08 : 1 - d / 0.15) : 0; };
  const k = Math.max(kk(0), kk(1));
  mitten(1010 + k * 60, 520, 130, 0.1, K.mom, { len: 900, fold: 1 });
  if (k > 0.8) for (let i = 0; i < 3; i++) line(1120, 420 + i * 100, 1180 - i * 10, 400 + i * 100, K.ink, 10);
}
function D_finger(t, s) {
  const l = lt(t, s);
  setb(s, t);
  consoleBody(1100, 900, 2.4, (w, h) => noteHighway(w, h, t));
  const k = back(seg(l, 0, 0.15), 2);
  mitten(700, 560 + (1 - k) * 260, 120, -Math.PI / 2 - 0.1, K.boy, { len: 700, finger: true });
}
function D_clock(t, s) {
  const l = lt(t, s), st = s.p.step;
  setb(s, t);
  const jump = back(seg(l, 0, 0.12), 2.5);
  const m = -0.2 + (st + jump) * 0.9, h = 1.1 + (st + jump) * 0.075;
  clockFace(960, 540, 380, m, h);
}
function D_foottap(t, s) {
  const l = lt(t, s);
  setb(s, t);
  floor(760, SETS.dhuhr.floor);
  const tap = Math.max(0, Math.sin(l / BT * Math.PI * 2)) ;
  push(960, 740, 2.6, -tap * 0.25); shape(ell(60, -10, 120, 52), K.mom, 9); pop();
  shape(rr(700, -100, 260, 760, 120), K.mom, 10);
}
function D_couch(t, s) {
  setb(s, t);
  shape(rr(-60, 380, 2040, 760, 120), '#FF8C42', 12);
  line(960, 420, 960, 1080, K.ink, 10);
  consoleBody(960, 660, 2.6, (w, h) => { ctx.fillStyle = '#26234A'; ctx.fillRect(-w / 2, -h / 2, w, h); if (((t / BT) % 1) < 0.5) pauseIcon(0, 0, h * 0.5, K.white, 4); });
}
function D_fingers(t, s) {
  const l = lt(t, s);
  setb(s, t, { speed: 0 });
  floor(380, K.teal, true);
  strokeP(rr(80, 440, 1760, 580, 30), K.gold, 10);
  for (const [x, sg, ph] of [[640, -1, 0], [1280, 1, 0.5]]) {
    const pr = (((t / (BT / 2)) + ph) % 1) < 0.4 ? 1 : 0;
    mitten(x, 700, 160, sg < 0 ? -1.2 : Math.PI + 1.2, K.boy, { len: 800, thumb: pr });
    ctx.save(); ctx.globalAlpha = 0.35 * pr; shape(circ(x + sg * -150, 600, 50), sg < 0 ? K.red : K.yellow, 8); ctx.restore();
  }
}

// ═══ ASR ═══
const BALL = { foot: [700, 880], wall: [1420, 640], ground: [1060, 900] };
function ballPos(t) {   // wall on each beat, ground on the half beat, back at the foot just before the next beat
  const f = ((t / BT) % 1 + 1) % 1;
  if (f < 0.5) { const k = f / 0.5; return [lerp(BALL.wall[0], BALL.ground[0], k), lerp(BALL.wall[1], BALL.ground[1], k) - Math.sin(k * Math.PI) * 120]; }
  const k = (f - 0.5) / 0.5; return [lerp(BALL.ground[0], BALL.foot[0] + 40, k), lerp(BALL.ground[1], BALL.foot[1], k) - Math.sin(k * Math.PI) * 180];
}
function D_street(t, s) {
  const p = s.p, l = lt(t, s), dur = s.t1 - s.t0;
  const tilt = p.tilt ? (1 - eo(seg(l, 0, 0.9))) * 520 : 0;
  push(0, tilt); cam(1.5, 900, 690);
  setBG('asr', t);
  // skyline with the minaret, a wall at right, the street
  ctx.fillStyle = '#E58E4F'; for (let i = 0; i < 9; i++) { const bh = 180 + hash(i * 3.3) * 200; ctx.fillRect(i * 220 - 40, 620 - bh, 200, bh + 200); }
  minaret(300, 640, 0.75, '#C8693A', p.trap && t > p.trap ? (t * 1.2) % 1 : -1, K.white);
  shape(rr(1380, 260, 700, 640, 10), K.cream, 10);
  for (let r = 0; r < 8; r++) for (let c = 0; c < 5; c++) strokeP(rr(1380 + c * 140 + (r % 2) * 70, 260 + r * 80, 140, 80, 4), '#E9D3B0', 4);
  // a chalk goal on the wall
  strokeP(rr(1440, 470, 300, 260, 4), K.white, 10);
  floor(880, SETS.asr.floor);
  // friends hopping on the off-beat
  const fr = (who, x, ph, cheer) => front({ who, x, y: 900 - hop(t, 18, ph), s: 0.8, face: exF(cheer ? 'bigsmile' : 'smile'), t, arms: cheer ? 'up' : 'down' });
  fr('f1', 140, 0.5, p.goal && t > p.goal); fr('f2', 1880, 0.5, p.goal && t > p.goal);
  // the boy
  let bp = [BALL.foot[0], BALL.foot[1]], face = exF('grin'), arms = 'down', lean = 0;
  const kickPh = ((t / BT) % 1 + 1) % 1;
  lean = kickPh > 0.85 ? -8 : kickPh < 0.12 ? 10 : 0;
  let bpos = ballPos(t);
  if (p.trap && t >= p.trap) { bpos = [BALL.foot[0] + 70, BALL.foot[1] - 30]; face = exF('lookoff'); lean = 0; }
  if (p.kick) {
    const k = t - p.kick;
    lean = k < 0.15 ? 14 : 4; face = exF('torn');
    if (k < 0.18) bpos = [lerp(770, 1100, k / 0.18), lerp(850, -200, k / 0.18)];
    else bpos = [960, lerp(-260, 600, ei(seg(k, 0.3, dur)))];
  }
  if (p.goal && t >= p.goal) { arms = 'up'; face = exF('bigsmile'); bpos = [1590, 600]; }
  front({ who: 'boy', x: BALL.foot[0] - 60, y: 900 - (p.goal && t >= p.goal ? hop(t, 30) : 0), s: 1.12, face, young: AGE[3].y, t, arms, lean });
  ball(bpos[0], bpos[1], 46, t * 9);
  pop(); pop();
}
function D_ballwall(t, s) {
  const l = lt(t, s);
  setb(s, t);
  shape(rr(1100, -40, 900, 1160, 0), K.cream, 10);
  for (let r = 0; r < 10; r++) for (let c = 0; c < 6; c++) strokeP(rr(1100 + c * 160 + (r % 2) * 80, -40 + r * 120, 160, 120, 4), '#E9D3B0', 6);
  const k = seg(l, 0, 0.18), sqz = 1 - 0.35 * Math.sin(Math.min(1, l / 0.12) * Math.PI);
  const x = l < 0.06 ? lerp(700, 940, l / 0.06) : lerp(940, 560, eo(seg(l, 0.06, 0.25)));
  ball(x, 540, 200, l * 3, sqz, 1 / sqz);
  if (l < 0.2) for (let i = 0; i < 5; i++) line(1090, 360 + i * 90, 1040 - i * 5, 340 + i * 90, K.ink, 10);
}
function D_ballground(t, s) {
  const l = lt(t, s);
  setb(s, t);
  floor(760, SETS.asr.floor);
  const sqz = 1 - 0.3 * Math.sin(Math.min(1, l / 0.1) * Math.PI);
  const y = l < 0.05 ? lerp(300, 560, l / 0.05) : 560 - eo(seg(l, 0.05, 0.25)) * 380;
  ball(960, y, 200, l * 4, 1 / sqz, sqz);
  for (let i = 0; i < 6; i++) { const d = l * 900; push(960 + (i - 2.5) * d * 0.4, 750 - l * 120, 0.8 + l); shape(circ(0, 0, 30), '#F0B07A', 6, 0, 1 - l * 2.5); pop(); }
}
function D_sneaker(t, s) {
  const l = lt(t, s);
  setb(s, t);
  const k = eo(seg(l, 0, 0.12));
  push(720 + k * 120, 600, 2.0, -0.4 + k * 0.5);
  shape(rr(-220, -80, 400, 170, 80), K.white, 10); fillP(rr(-220, 40, 400, 50, 25), K.red); strokeP(rr(-220, -80, 400, 170, 80), K.ink, 10);
  line(-40, -60, 60, -30, K.ink, 7); line(-60, -30, 40, 0, K.ink, 7);
  pop();
  ball(1300 + l * 1400, 520 - l * 600, 190, l * 10);
}
function D_friend(t, s) {
  const l = lt(t, s), p = s.p;
  setb(s, t);
  const arms = p.beckon ? [[-110, -150], [100 + Math.sin(t * 18) * 40, -230]] : 'up';
  front({ who: p.who, x: 960, y: 1250 - hop(t, 24, 0.5), s: 3.4, face: exF(p.beckon ? 'bigsmile' : 'giggle'), t, arms });
}
function D_house(t, s) {
  setb(s, t);
  sky(0, 0, W, 760, 'aft', t, { noCity: true });
  floor(760, '#E58E4F');
  minaret(1300, 760, 1.1, '#C8693A', (t * 1.2) % 1, K.white);
  push(760, 760, 1.6);
  shape(rr(-200, -260, 400, 260, 10), K.cream, 10);
  shape(poly([[-240, -250], [0, -420], [240, -250]]), K.red, 10);
  shape(rr(-150, -200, 110, 110, 8), '#FFE27A', 8); shape(rr(40, -170, 100, 170, 8), K.wood, 8);
  pop();
}
function D_football(t, s) {
  const l = lt(t, s);
  setb(s, t);
  floor(820, SETS.asr.floor);
  const press = 0.06 * Math.sin(l * 30) + 0.06;
  ball(960, 640, 240, 0, 1 + press, 1 - press);
  push(980, 360 + press * 200, 2.1, 0.08);
  shape(rr(-220, -80, 400, 170, 80), K.white, 10); fillP(rr(-220, 40, 400, 50, 25), K.red); strokeP(rr(-220, -80, 400, 170, 80), K.ink, 10);
  pop();
}
function D_emptymat(t, s) {
  setb(s, t, { speed: 0 });
  floor(300, SETS.asr.floor);
  mat(260, 1660, 700, 520, 1);
  ctx.save(); ctx.globalAlpha = 0.16; ctx.fillStyle = '#FFF6C9'; ctx.beginPath(); ctx.moveTo(400, 300); ctx.lineTo(1000, 300); ctx.lineTo(1500, 1080); ctx.lineTo(700, 1080); ctx.fill(); ctx.restore();
}
function D_chest(t, s) {
  const l = lt(t, s);
  setb(s, t);
  push(960, 1500, 5.2); shape(beanP, K.mom, 8); fillP(ell(0, -48, 44, 30), K.momBelly); pop();
  const press = 0.5 + 0.5 * Math.sin(Math.min(1, l / 0.3) * Math.PI / 2);
  mitten(1040, 640 + press * 20, 150, Math.PI / 2 + 0.6, K.mom, { len: 800 });
}
function D_smooth(t, s) {
  const l = lt(t, s), dur = s.t1 - s.t0;
  setb(s, t, { speed: 0 });
  floor(260, SETS.asr.floor);
  mat(160, 1760, 700, 560, 1);
  const k = ss(seg(l, 0, dur));
  mitten(lerp(520, 1400, k), 640 + Math.sin(k * Math.PI * 2) * 20, 150, -0.4, K.mom, { len: 900 });
}
function D_sun(t, s) {
  const l = lt(t, s), p = s.p;
  setb(s, t);
  const tod = p.tod === 'set' ? 'set' : 'aft';
  sky(0, 0, W, H, tod, t, { noCity: true, noSun: true });
  const notch = Math.floor(l / 0.12);
  const y = tod === 'set' ? 760 + notch * 30 : 380 + notch * 40;
  ctx.fillStyle = tod === 'set' ? '#3A1E4A' : '#C8693A'; ctx.fillRect(0, 820, W, 400);
  push(960, y); shape(circ(0, 0, 180), K.yellow, 12); pop();
  ctx.fillStyle = tod === 'set' ? '#3A1E4A' : '#C8693A'; ctx.fillRect(0, 820, W, 400); line(0, 820, W, 820, K.ink, 10);
  minaret(1500, 820, 0.9, tod === 'set' ? '#2A1238' : '#A4552C');
}

// ═══ MAGHRIB ═══
function gameLight(t) { const i = Math.floor(t / (BT / 2)); return [K.pink, K.sky, K.yellow, K.lime][i % 4]; }
function D_myroom(t, s) {
  cam(1.4 + lt(t, s) * 0.03, 980, 600);
  setBG('maghrib', t, { speed: 40 });
  floor(860, SETS.maghrib.floor);
  windowFrame(160, 180, 320, 320, 'set', t, { ms: 0.7 });
  door(1480, 340, 280, 520, 0, {});
  // under-door gap (outside light)
  fillP(rr(1480, 852, 280, 10, 2), '#FFF1C9');
  // the bed and the boy with headphones
  shape(rr(560, 700, 760, 120, 30), K.white, 8); shape(rr(540, 560, 40, 300, 12), K.wood, 8); shape(rr(1300, 640, 40, 220, 12), K.wood, 8);
  const bang = hop(t, 12) * 0.8, lean = Math.sin(t / BT * Math.PI) * 6;
  front({ who: 'boy', x: 920, y: 730 - bang, s: 1.15, face: exF('grin'), young: 0, t, acc: 'phones', arms: [[-50, -66], [50, -66]], lean, glow: 1, glowCol: gameLight(t) });
  consoleBody(920, 690 - bang, 0.36, (w, h) => noteHighway(w, h, t, { fast: 1 }));
  // sound waves leaking from the headphones
  for (let i = 0; i < 3; i++) { const ph = ((t / BT) + i / 3) % 1; ctx.save(); ctx.globalAlpha = 1 - ph; const a = new Path2D(); a.arc(1035, 560, 40 + ph * 120, -0.6, 0.6); strokeP(a, K.white, 8); ctx.restore(); }
  pop();
}
function D_hallway(t, s) {
  const p = s.p;
  const c = p.cam === 'close';
  push(0, 0);
  if (c) { ctx.translate(960, 560); ctx.scale(2.1, 2.1); ctx.translate(-900, -650); }
  else { ctx.translate(960, 560); ctx.scale(1.4, 1.4); ctx.translate(-1080, -620); }
  setBG('maghrib', t, { speed: 20, kind: 'dots' });
  wallBand(0, 860, '#E0474F'); dots('#EA5A60', 96, 14, 0);
  floor(860, SETS.maghrib.floor);
  // his door at the right, game light flickering in the gap
  door(1380, 300, 300, 560, 0, { col: K.wood });
  fillP(rr(1380, 850, 300, 12, 2), gameLight(t));
  ctx.save(); ctx.globalAlpha = 0.35; ctx.fillStyle = gameLight(t); ctx.beginPath(); ctx.moveTo(1380, 862); ctx.lineTo(1680, 862); ctx.lineTo(1760, 1080); ctx.lineTo(1300, 1080); ctx.fill(); ctx.restore();
  // a small window: the sunset
  windowFrame(260, 200, 240, 240, 'set', t, { ms: 0.5 });
  const tr = TRACKS.maghrib, pose = poseAt(tr.mom, t);
  const seated = t >= at(40, 1);
  if (t >= at(40, 2.5)) mat(980, 1300, 880, 60, 1);
  chair(seated ? 820 : 700, 860, 1.25);
  side({ who: 'mom', x: seated ? 830 : 1180, y: 860, s: 1.25, pose, face: exAt(tr.momF, t), t });
  pop();
}
function D_chairmat(t, s) {
  const l = lt(t, s);
  setb(s, t);
  floor(600, SETS.maghrib.floor);
  shape(rr(260, -40, 60, 680, 20), K.woodD, 9); shape(rr(1600, -40, 60, 680, 20), K.woodD, 9);
  const k = eo(seg(l, 0.05, 0.4));
  mat(380, 1560, 820, 300, k);
  const tr = Math.sin(t * 60) * 8;
  mitten(820 + tr, 560 + k * 80, 120, Math.PI / 2 + 0.3, K.mom, { len: 700 });
  mitten(1140 - tr, 560 + k * 80, 120, Math.PI / 2 - 0.3, K.mom, { len: 700 });
}
function D_tremble(t, s) {
  setb(s, t);
  push(960, 1550, 5.0); shape(beanP, K.mom, 8); fillP(ell(0, -48, 44, 30), K.momBelly); pop();
  const tr = Math.sin(t * 64) * 10;
  mitten(860 + tr, 640, 150, 0.4, K.mom, { len: 700 });
  mitten(1060 - tr, 610 + tr * 0.5, 150, Math.PI - 0.4, K.mom, { len: 700 });
}
function D_tasbih(t, s) {
  setb(s, t);
  const n = 16, rot = Math.floor(t / BT) * (TAU / n) + eo(((t / BT) % 1) / 0.2) * (TAU / n);
  tasbihLoop(960, 520, 520, 300, n, { rot, r: 38 });
  mitten(960, 860, 160, -Math.PI / 2, K.mom, { len: 600, thumb: ((t / BT) % 1) < 0.2 ? 1 : 0 });
}
function D_beads(t, s) {
  const l = lt(t, s), m = s.p.mode;
  setb(s, t);
  if (m === 'snap') {
    const brk = 0.06, n = 18;
    if (l < brk) { tasbihLoop(960, 540, 640, 200, n, { r: 34 }); }
    for (let i = 0; i < n; i++) {
      const a = i * TAU / n, x0 = 960 + Math.cos(a) * 640, y0 = 540 + Math.sin(a) * 200;
      if (l < brk) continue;
      const d = l - brk, vx = Math.cos(a) * 900 + (hash(i) - 0.5) * 600, vy = -500 - hash(i * 3) * 700;
      bead(x0 + vx * d, y0 + vy * d + 2200 * d * d, 34);
    }
    for (const sg of [-1, 1]) mitten(960 + sg * (700 + (l > brk ? 120 * eo((l - brk) / 0.2) : 0)), 540, 130, sg < 0 ? 0 : Math.PI, K.mom, { len: 700 });
    if (l >= brk && l < brk + 0.1) { ctx.save(); ctx.globalAlpha = 1 - (l - brk) / 0.1; fillP(starPath(8, 300, 120), K.white); ctx.restore(); }
  } else if (m === 'bounce') {
    floor(820, '#B7363F');
    for (let i = 0; i < 3; i++) { const tt = l + i * 0.12, y = 820 - 34 - Math.abs(Math.sin(tt * 11)) * 400 * Math.exp(-tt * 3); bead(700 + i * 260 + l * 200, y, 34); }
  } else if (m === 'scatter') {
    floor(760, SETS.maghrib.floor);
    shape(rr(160, 300, 30, 460, 10), K.woodD, 7); shape(rr(420, 300, 30, 460, 10), K.woodD, 7); shape(rr(140, 280, 330, 30, 10), K.wood, 7);
    for (let i = 0; i < 6; i++) {
      const tl = i * BT, d = l - tl + 0.25; if (d < 0) continue;
      const x0 = 500 + i * 60;
      const fall = Math.min(d, 0.25), y = d < 0.25 ? lerp(-60, 730, (fall / 0.25) ** 2) : 730 - Math.abs(Math.sin((d - 0.25) * 12)) * 180 * Math.exp(-(d - 0.25) * 4);
      const x = x0 + (d - 0.25 > 0 ? (d - 0.25) * 600 : 0);
      bead(x, y, 44);
    }
  } else if (m === 'door') {
    floor(780, SETS.maghrib.floor);
    shape(rr(600, -40, 1400, 800, 0), K.wood, 10);
    fillP(rr(600, 760, 1400, 22, 0), gameLight(t));
    const x = lerp(-60, 900, eo(seg(l, 0, 0.45)));
    if (x < 880) bead(x, 730, 50);
  } else if (m === 'toe') {
    floor(760, '#C9393F');
    shape(rr(-40, -40, 2000, 320, 40), K.white, 10);
    const tap = l > BT ? wob(l - BT, 0.3) : 0;
    push(1060, 470, 3.0, tap); shape(ell(0, 0, 120, 70), K.boy, 9); pop();
    const x = l < BT ? lerp(1960, 1440, l / BT) : 1440 + (l - BT) * 200;
    bead(x, 710, 50);
  }
}
function D_collapse(t, s) {
  const l = lt(t, s);
  push(960, 560, 1.9 + l * 0.08); ctx.translate(-930, -660);
  setBG('maghrib', t, { kind: 'dots', speed: 0 });
  floor(640, SETS.maghrib.floor);
  chair(1300, 720, 1.1, 82);
  mat(600, 1100, 760, 120, 1);
  push(980, 690, 1.2, -88 * D2R);
  front({ who: 'mom', x: 0, y: 0, s: 1, face: exF('shut'), t, arms: [[-80, -40], [120, -200]] });
  pop();
  for (let i = 0; i < 9; i++) bead(500 + hash(i * 3) * 1000, 680 + hash(i * 7) * 160, 18);
  // door frame in the foreground (his point of view)
  shape(rr(-60, -40, 200, 1200, 0), K.wood, 10); shape(rr(1780, -40, 200, 1200, 0), K.wood, 10);
  pop();
}

// ═══ ISHA ═══
const HOSP = { bedX: 520, bedY: 860, bedW: 820 };
function momInBed(t, opt = {}) {
  // reclined on the raised back of the bed: a front bean tilted back, blanket over the lower half
  push(700, 760, 1.25, -18 * D2R);
  front({ who: 'mom', x: 0, y: 0, s: 1, face: opt.face ?? exF('window'), t, arms: opt.arms ?? [[-60, -40], [80, -10]], noFeet: true });
  pop();
  shape(rr(520, 690, 860, 160, 60), '#B9C6E8', 8);
  strokeP(rr(560, 720, 780, 4, 2), '#97A6CF', 6);
}
function D_hospital(t, s) {
  const p = s.p, l = lt(t, s);
  const z = camOf(s, t, 1);
  const c = p.cam;
  push(0, 0);
  if (c === 'bed') { ctx.translate(960, 560); ctx.scale(2.1, 2.1); ctx.translate(-760, -600); }
  else { ctx.translate(960, 560); ctx.scale(z * 1.4, z * 1.4); ctx.translate(-1000, -620); }
  setBG('isha', t, { speed: 6 });
  floor(860, SETS.isha.floor);
  windowFrame(160, 140, 340, 380, 'night', t, { ms: 0.8, frame: '#C3CAD9', rings: t >= at(51) && t < at(53) ? (t * 1.2) % 1 : -1 });
  // IV pole
  line(460, 120, 460, 860, K.grayD, 12); shape(rr(400, 120, 120, 150, 30), '#E8F6FF', 8);
  hospitalBed(HOSP.bedX, HOSP.bedY, HOSP.bedW);
  // raising hands attempt
  let arms;
  if (p.tryRaise) { const k = seg(t, p.tryRaise, p.tryRaise + 0.9), f = seg(t, p.tryRaise + 1.0, p.tryRaise + 1.2); const up = eio(k) * 0.6 * (1 - ei(f)); arms = [[lerp(-60, -110, up), lerp(-40, -150, up)], [lerp(80, 110, up), lerp(-10, -150, up)]]; }
  momInBed(t, { face: exF(p.tryRaise && t > p.tryRaise + 1.0 ? 'sigh' : 'window'), arms });
  // monitor on the right
  line(1500, 860, 1500, 520, K.grayD, 12);
  monitorScreen(1500, 420, 300, 170, t, LUBS, at(57, 1), {});
  // the boy on a stool, holding her hand / bent over the bed
  if (p.boyBent) {
    push(1180, 760, 1.15, -60 * D2R); front({ who: 'boy', x: 0, y: 0, s: 1, face: exF('cry'), t, acc: 'kufi', arms: [[-120, -40], [-100, 0]] }); pop();
  } else if (!p.tryRaise || true) {
    shape(rr(1100, 780, 160, 80, 20), K.grayD, 7);
    front({ who: 'boy', x: 1180, y: 790, s: 1.05, face: exF('swollen'), t, acc: c === 'bed' ? null : null, arms: [[-120, -40], [40, -30]], lean: -6 });
  }
  pop();
}
function D_hospray(t, s) {
  const p = s.p;
  const z = camOf(s, t, 1);
  const cx = p.cam === 'locked' ? 820 : 960, cy = p.cam === 'locked' ? 760 : 700;
  push(0, 0); ctx.translate(960, 560); ctx.scale(z * 1.45, z * 1.45); ctx.translate(-cx, -cy);
  setBG('isha', t, { speed: p.still ? 0 : 6 });
  floor(860, SETS.isha.floor);
  windowFrame(1380, 140, 320, 340, 'night', t, { ms: 0.7, frame: '#C3CAD9' });
  hospitalBed(1080, 860, 620);
  push(0, 0); ctx.translate(560, 0); momInBedSmall(t); pop();
  line(1820, 860, 1820, 560, K.grayD, 12);
  monitorScreen(1820, 470, 220, 130, t, LUBS, at(57, 1), {});
  mat(420, 900, 920, 70, 1);
  side({ who: 'boy', x: 560, y: 920, s: AGE[4].s * 1.2, pose: poseAt(TRACKS.isha.boy, t), face: exAt(TRACKS.isha.boyF, t), acc: 'kufi', t });
  pop();
}
function momInBedSmall(t) {
  push(700, 760, 1.0, -18 * D2R);
  front({ who: 'mom', x: 0, y: 0, s: 1, face: exF(t >= at(57, 1) ? 'dead' : 'soft'), t, arms: [[-60, -40], [80, -10]], noFeet: true });
  pop();
  shape(rr(560, 700, 600, 140, 50), '#B9C6E8', 8);
}
function D_matunroll(t, s) {
  const l = lt(t, s);
  setb(s, t, { speed: 0 });
  floor(300, SETS.isha.floor);
  mat(160, 1760, 700, 520, eo(seg(l, 0.1, 0.45)));
}
function D_kufi(t, s) {
  const l = lt(t, s);
  setb(s, t);
  const k = eo(seg(l, 0.05, 0.3));
  faceCU({ who: 'boy', face: exF('swollen'), x: 960, y: 640, s: 4.0, t, acc: null });
  push(960, 640, 4.0); push(0, 112 - lerp(150, 0, k));
  const kp = new Path2D(); kp.moveTo(-58, -150); kp.bezierCurveTo(-56, -196, 56, -196, 58, -150); kp.quadraticCurveTo(0, -140, -58, -150); kp.closePath(); shape(kp, K.white, 7);
  pop(); pop();
  for (const sg of [-1, 1]) mitten(960 + sg * 330, lerp(80, 260, k), 90, sg < 0 ? 0.6 : Math.PI - 0.6, K.boy, { len: 500 });
}
function D_palm(t, s) {
  const l = lt(t, s);
  setb(s, t);
  const cl = t >= s.p.close ? eo(seg(t, s.p.close, s.p.close + 0.2)) : 0;
  limb([[960, 1300], [960, 760]], K.boy, 260, 12);
  push(960, 560, 1 - cl * 0.15);
  shape(circ(0, 0, 260), K.white, 12);
  if (cl < 0.5) bead(0, -10, 50);
  if (cl > 0.3) { const f = new Path2D(); f.moveTo(-200, -60); f.quadraticCurveTo(0, 40, 200, -60); strokeP(f, K.ink, 12); line(-80, -80, -60, 40, K.ink, 10); line(60, -80, 70, 40, K.ink, 10); }
  pop();
}

// ═══ CODA ═══
function D_codapray(t, s) {
  const st = STAGE.coda, tr = TRACKS.coda;
  const z = camOf(s, t, 1) * 1.6;
  cam(z, 1000, 700);
  setBG('coda', t);
  windowFrame(1380, 180, 320, 340, 'dawn2', t, { ms: 0.7 });
  floor(800, SETS.coda.floor);
  const un = s.p.unroll; const u0 = un ? eo(seg(t, un[0], un[0] + 0.35)) : 1;
  mat(st.mom.mat[0], st.mom.mat[1], st.mom.mat[2], st.mom.mat[3], u0);
  mat(st.boy.mat[0], st.boy.mat[1], st.boy.mat[2], st.boy.mat[3], 1);
  if (t >= at(66, 2.5)) bead(st.boy.mat[0] + 200, st.boy.mat[2] - 4, 16);
  side({ who: 'boy', x: st.mom.x, y: st.mom.y, s: AGE[4].s * 1.25, pose: poseAt(tr.boy, t), face: exAt(tr.boyF, t), acc: 'kufi', t });
  if (s.p.judge) judgeIcon('star', 820, 900, 90, t, s.p.judge.t, { rot: -10 });
  pop();
}
function D_beadplace(t, s) {
  const l = lt(t, s);
  setb(s, t, { speed: 0 });
  floor(300, SETS.coda.floor);
  mat(160, 1760, 700, 520, 1);
  const k = eo(seg(l, 0, 0.25));
  bead(960, lerp(380, 640, k), 60);
  mitten(1080, lerp(300, 520, k), 140, Math.PI / 2 + 0.5, K.boy, { len: 700 });
}
function D_foreheadbead(t, s) {
  setb(s, t, { speed: 0 });
  floor(640, K.teal);
  strokeP(rr(-40, 700, 2000, 500, 0), K.gold, 10);
  push(860, 680, 2.6, 108 * D2R); push(0, -2); shape(beanP, K.boy, 8); ctx.save(); ctx.clip(beanP); drawFace(exF('shut'), { dx: 40, col: K.boy, squash: 0.8 }); ctx.restore();
  const k = new Path2D(); k.moveTo(-58, -150); k.bezierCurveTo(-56, -196, 56, -196, 58, -150); k.quadraticCurveTo(0, -140, -58, -150); k.closePath(); shape(k, K.white, 7);
  pop(); pop();
  bead(1500, 690, 44);
}

export const DRAW = {
  black: D_black, white: D_white, face: D_face, eye: D_eye, monitor: D_monitor, glyph: D_glyph, solo: D_solo, rewind: D_rewind, card: D_card,
  bedroom: D_bedroom, tickle: D_tickle, toes: D_toes, tap: D_tap, drop: D_drop, cup: D_cup, splash: D_splash, feet: D_feet,
  prayer: D_prayer, foreheads: D_foreheads, hands: D_hands, kiss: D_kiss, silhouette: D_silhouette,
  screen: D_screen, thumbs: D_thumbs, living: D_living, knock: D_knock, finger: D_finger, clock: D_clock, foottap: D_foottap, couch: D_couch, fingers: D_fingers,
  street: D_street, ballwall: D_ballwall, ballground: D_ballground, sneaker: D_sneaker, friend: D_friend, house: D_house, football: D_football,
  emptymat: D_emptymat, chest: D_chest, smooth: D_smooth, sun: D_sun,
  myroom: D_myroom, hallway: D_hallway, chairmat: D_chairmat, tremble: D_tremble, tasbih: D_tasbih, beads: D_beads, collapse: D_collapse,
  phones: D_phones, door: D_door, minaret: D_minaret,
  hospital: D_hospital, hospray: D_hospray, matunroll: D_matunroll, kufi: D_kufi, palm: D_palm,
  codapray: D_codapray, beadplace: D_beadplace, foreheadbead: D_foreheadbead,
};
function D_phones(t, s) {
  const l = lt(t, s), m = s.p.mode;
  setb(s, t);
  if (m === 'fall') {
    floor(820, '#B7363F');
    const y = l < 0.3 ? lerp(-200, 700, (l / 0.3) ** 2) : 700 - Math.abs(Math.sin((l - 0.3) * 14)) * 80 * Math.exp(-(l - 0.3) * 6);
    push(960, y, 1.2, l * 4); icon('phones', t, l); pop();
  } else {
    push(700, 1500, 7.0); shape(beanP, K.boy, 8); pop();
    push(1180, 560, 2.6); shape(rr(-80, -140, 160, 280, 70), K.phones, 10); fillP(rr(-50, -110, 30, 200, 15), '#FFFFFF55'); pop();
    const b = new Path2D(); b.moveTo(1180, 200); b.quadraticCurveTo(900, -200, 500, -100); strokeP(b, K.ink, 80); strokeP(b, K.phones, 50);
    for (let i = 0; i < 4; i++) { const ph = ((t / BT) * 2 + i / 4) % 1; ctx.save(); ctx.globalAlpha = 1 - ph; const a = new Path2D(); a.arc(1180, 560, 300 + ph * 500, -0.7, 0.7); strokeP(a, K.white, 16); ctx.restore(); }
  }
}
function D_door(t, s) {
  const l = lt(t, s);
  setb(s, t);
  const op = back(seg(l, 0, 0.14), 1.6);
  door(640, 100, 640, 1000, op, { light: s.p.mode === 'open' ? '#FFE0D6' : '#FFF1C9' });
  if (l < 0.2) for (let i = 0; i < 8; i++) { const a = i * TAU / 8; line(960 + Math.cos(a) * (500 + l * 1500), 600 + Math.sin(a) * (400 + l * 1200), 960 + Math.cos(a) * (620 + l * 1500), 600 + Math.sin(a) * (500 + l * 1200), K.white, 14); }
}
function D_minaret(t, s) {
  const l = lt(t, s), p = s.p;
  setb(s, t);
  sky(0, 0, W, H, p.tod, t, { noCity: true, sx: 0.3 });
  const cs = p.tod === 'night' ? '#0B0B22' : p.tod === 'noon' ? '#E9A81E' : '#C8693A';
  ctx.fillStyle = cs; for (let i = 0; i < 10; i++) { const bh = 120 + hash(i * 3.1) * 160; ctx.fillRect(i * 200 - 20, 1080 - bh, 200, bh); }
  minaret(1240, 1080, 1.9 * (1 + l * 0.03), cs, p.rings ? (t * 1.1) % 1 : -1, K.white);
  if (p.window) { shape(rr(-100, -100, 2120, 160, 0), '#C3CAD9', 10); shape(rr(-100, 1020, 2120, 160, 0), '#C3CAD9', 10); shape(rr(-100, -100, 220, 1300, 0), '#C3CAD9', 10); shape(rr(1800, -100, 220, 1300, 0), '#C3CAD9', 10); line(960, 0, 960, 1080, '#C3CAD9', 26); line(960, 0, 960, 1080, K.ink, 6); }
}
