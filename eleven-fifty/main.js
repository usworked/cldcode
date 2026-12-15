// 11:50 — a Pop Art screen-print film. No voice, no dialogue. render(t) is pure; one shot list drives picture and sound.
import { createPop, T, rectPts, ellipsePts } from './engine/pop.js';
import { clamp, lerp, seg, ss, eio, eo, ei, hash } from '/core/lib.js';

const pop = createPop(document.getElementById('c'));
await document.fonts.load('100px Anton');
const W = 1920, H = 1080;
const h2 = (i, j, k = 0) => hash(i * 17.13 + j * 91.7 + k * 7.31);

// ---------------------------------------------------------------- palette (all overprints of the three plates) ----
const C = {
  orange: { r: .62, y: 1 }, orangeLt: { r: .38, y: .9 }, navy: { b: 1, r: .5 }, jacket: { b: 1, r: .72 }, jacketHi: { b: .8, r: .45 },
  shirt: { b: .34 }, shirtSh: { b: .55 }, skin: { r: .12, y: .2 }, skinSh: { r: .28, y: .32 }, lip: { r: .35, y: .25 },
  wood: { y: .72, r: .62, b: .4 }, woodDk: { y: .8, r: .8, b: .55 }, chair: { y: 1, b: .3 }, grey: { b: .16, r: .08 },
  silver: { b: .1, r: .05 }, silverSh: { b: .26, r: .14 }, gold: { y: 1, r: .3 }, goldDk: { y: 1, r: .55 }, green: { y: 1, b: .62 },
  quran: { b: 1, r: .48 }, pale: { b: .2 }, sky: { b: .38 }, floor: { y: .4, r: .26, b: .22 }, cream: { y: .14, r: .04 },
  beard: { r: .55, b: .6, y: .25 }, white: T.white, red: T.red, yellow: T.yellow, blue: T.blue,
};

// ---------------------------------------------------------------- shapes ----
const rr = (x, y, w, h, r) => { // rounded rect polygon
  const o = [], n = 8; r = Math.min(r, w / 2, h / 2);
  const cs = [[x + w - r, y + r, -Math.PI / 2], [x + w - r, y + h - r, 0], [x + r, y + h - r, Math.PI / 2], [x + r, y + r, Math.PI]];
  for (const [cx, cy, a0] of cs) for (let k = 0; k <= n; k++) { const a = a0 + k / n * Math.PI / 2; o.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
  o.push(o[0]); return o;
};
const circ = (x, y, r, n = 56) => ellipsePts(x, y, r, r, n);
const poly = (...p) => [...p, p[0]];
const star = (x, y, r1, r2, n, a0 = 0) => { const o = []; for (let k = 0; k <= n * 2; k++) { const a = a0 + k * Math.PI / n, r = k % 2 ? r2 : r1; o.push([x + Math.cos(a) * r, y + Math.sin(a) * r]); } return o; };
const sh = (s, ink, w = 5) => pop.shape(s, ink, w);
const ln = (pts, w = 5, o = {}) => pop.line(pts, w, o);
// full-sheet ground
const ground = (ink, cam = { x: 0, y: 0, zoom: 1 }) => { const hw = W / cam.zoom, hh = H / cam.zoom; pop.fill(rectPts(cam.x - hw, cam.y - hh, hw * 2, hh * 2), ink); };

// ---------------------------------------------------------------- the man ----
// head: local origin at face centre, face ~ 210 × 300. o: gaze [x,y], brow (−1 soft … 1 strained), lids (0 open … 1 down), mouth (0 neutral, 1 tight), turn (−1…1 small 3/4 turn)
function head(o = {}) {
  const g = o.gaze || [0, 0], brow = o.brow ?? 0, lids = o.lids ?? 0, turn = o.turn ?? .25, mouth = o.mouth ?? 0;
  const tx = turn * 14;
  // neck
  sh(rr(-52, 90, 104, 150, 20), C.skinSh, 0);
  // ears
  sh(ellipsePts(-104, 2, 18, 30), C.skin, 4); sh(ellipsePts(104, 2, 18, 30), C.skin, 4);
  // face
  const face = 'M -100 -60 C -102 -150 102 -150 100 -60 L 98 30 C 90 110 40 152 0 152 C -40 152 -90 110 -98 30 Z';
  pop.fill(face, C.skin);
  // light shading on the shadow side (dots)
  pop.save(); pop.clip(face); pop.over(rectPts(55 + tx, -160, 80, 330), { r: .22, y: .3 }); pop.restore();
  // beard stubble: dots of red + blue on jaw and upper lip
  const beard = 'M -96 40 C -86 112 -40 150 0 150 C 40 150 86 112 96 40 C 80 70 60 82 40 92 C 20 74 -20 74 -40 92 C -60 82 -80 70 -96 40 Z';
  pop.over(beard, C.beard);
  pop.over('M -34 70 C -18 60 18 60 34 70 C 24 76 -24 76 -34 70 Z', { r: .7, b: .75, y: .3 });
  pop.outline(face, 6);
  // hair (black key, with blue highlight strokes)
  const hair = 'M -110 -40 C -122 -130 -80 -192 -10 -192 C 40 -200 112 -170 116 -100 C 120 -70 112 -50 106 -36 C 100 -80 80 -108 40 -112 C 10 -100 -30 -112 -60 -104 C -84 -96 -100 -70 -110 -40 Z';
  pop.black(hair);
  pop.fill(pop.ribbon([[-60, -160], [-20, -172], [30, -168]], 10), C.blue);
  pop.fill(pop.ribbon([[40, -150], [74, -140], [96, -116]], 8), C.blue);
  // eyes
  for (const s of [-1, 1]) {
    const ex = s * 42 + tx, ey = -8;
    const eye = ellipsePts(ex, ey, 22, 12 * (1 - lids * .85), 28);
    pop.fill(eye, T.white);
    if (lids < .7) { pop.save(); pop.clip(eye); pop.black(circ(ex + g[0] * 10, ey + g[1] * 5, 8, 20)); pop.restore(); }
    pop.outline(eye, 3.5);
    // upper lid line heavier
    ln(ellipsePts(ex, ey - 1, 23, 12 * (1 - lids * .85), 16, Math.PI, Math.PI * 2), 6);
    // brow
    const by = -44 - (lids > .5 ? -4 : 0), inner = s < 0 ? 1 : -1;
    const bi = brow * 12, bo = -brow * 3;
    pop.fill(pop.ribbon([[ex - 26 * inner * -1 * -1 + 0, by + bo], [ex, by - 6 + (bi + bo) / 2], [ex + 24 * inner, by + bi]], 13, { taper: .4, tmin: .4 }), T.white);
    ln([[ex - 26 * inner * -1 * -1, by + bo], [ex, by - 6 + (bi + bo) / 2], [ex + 24 * inner, by + bi]], 12, { taper: .45, tmin: .35 });
  }
  // nose
  ln([[4 + tx, -2], [-6 + tx, 44], [8 + tx, 52]], 5, { taper: .3 });
  // mouth
  const mw = 28 - mouth * 6;
  ln([[-mw + tx, 92], [tx, 94 + mouth * -2], [mw + tx, 92 - mouth * 2]], 5.5, { taper: .4 });
  // glasses: thin round frames, a sky glint
  for (const s of [-1, 1]) {
    const gx = s * 42 + tx, gy = -8;
    pop.over(ellipsePts(gx - 8, gy - 10, 10, 6), C.pale);
    pop.outline(circ(gx, gy, 36, 48), 4.5);
  }
  ln([[-8 + tx, -12], [tx, -18], [8 + tx, -12]], 4);
  ln([[-78 + tx, -12], [-104, -16]], 4); ln([[78 + tx, -12], [104, -16]], 4);
}
// torso: jacket + shirt, below the head (origin = head origin)
function torso(o = {}) {
  const jacket = 'M -300 640 C -300 420 -280 300 -230 262 C -180 228 -110 214 -60 206 L 60 206 C 110 214 180 228 230 262 C 280 300 300 420 300 640 Z';
  sh(jacket, C.jacket, 7);
  // shirt (band collar, light blue) in the open jacket
  const shirt = 'M -78 206 L 78 206 C 64 300 40 420 0 520 C -40 420 -64 300 -78 206 Z';
  sh(shirt, C.shirt, 5);
  sh('M -60 200 C -30 222 30 222 60 200 L 66 226 C 30 246 -30 246 -66 226 Z', C.shirtSh, 4);
  // jacket collar flaps
  sh('M -90 206 C -120 250 -110 330 -60 420 L -38 300 C -50 260 -62 230 -90 206 Z', C.jacketHi, 5);
  sh('M 90 206 C 120 250 110 330 60 420 L 38 300 C 50 260 62 230 90 206 Z', C.jacketHi, 5);
  // zip line + fold lines
  ln([[-150, 360], [-170, 520]], 5); ln([[160, 340], [182, 520]], 5);
}
function man(o = {}) { pop.save(); pop.translate(o.x || 0, o.y || 0); pop.scale(o.s || 1); torso(o); head(o); pop.restore(); }

// a hand: simplified pop hand (palm + four fingers), local origin at wrist, pointing up (−y)
function hand(o = {}) {
  const curl = o.curl ?? 0, sleeve = o.sleeve ?? true;
  if (sleeve) sh(rr(-70, 40, 140, 300, 30), C.jacket, 6);
  const fs = [];
  for (let k = 0; k < 4; k++) { const fx = -35 + k * 23, len = (k === 1 || k === 2 ? 96 : 80) * (1 - curl * .45) - (k === 3 ? 10 : 0); fs.push(rr(fx - 12.5, -54 - len, 25, len + 20, 12.5)); }
  const th = rr(34, -44, 26, 72, 13).map(([x, y]) => [x + (y + 10) * .45, y]);
  pop.fill(th, C.skin); pop.outline(th, 4);
  pop.fill(rr(-48, -66, 96, 118, 36), C.skin);
  fs.forEach(f => pop.fill(f, C.skin));
  fs.forEach(f => pop.outline(f, 3.5));
  pop.fill(rr(-45, -50, 90, 98, 32), C.skin);
  pop.over(rr(-45, -14, 90, 60, 26), C.skinSh);
  pop.outline(rr(-48, -66, 96, 118, 36).slice(4, 32), 5);
  ln([[-48, -20], [-48, 40]], 5); ln([[48, -30], [48, 40]], 5);
  if (o.watch) { sh(rr(-52, 10, 104, 30, 6), C.silverSh, 4); }
}

// ---------------------------------------------------------------- props ----
function laptopBack(x, y, s = 1) { // the lid seen from behind, globe sticker
  pop.save(); pop.translate(x, y); pop.scale(s);
  sh(rr(-200, -140, 400, 260, 14), C.silver, 6);
  pop.over(rectPts(120, -140, 80, 260), C.silverSh);
  globe(0, -10, 34);
  sh(rr(-230, 120, 460, 22, 8), C.silverSh, 5);
  pop.restore();
}
function globe(x, y, r) {
  sh(circ(x, y, r), C.blue, Math.max(3, r * .1));
  ln(ellipsePts(x, y, r * .45, r, 30), Math.max(2, r * .06)); ln([[x - r, y], [x + r, y]], Math.max(2, r * .06));
  ln(ellipsePts(x, y - r * .5, r * .86, r * .12, 24), Math.max(2, r * .05));
}
function quranCover(x, y, s = 1, o = {}) { // navy cover, gold frame and medallion, local 300 × 420
  pop.save(); pop.translate(x, y); pop.scale(s);
  sh(rr(-150, -210, 300, 420, 10), C.quran, 7);
  pop.outline(rr(-128, -188, 256, 376, 6), 4);
  pop.fill(rr(-124, -184, 248, 368, 4), C.quran);
  // gold border band of lozenges
  for (let k = -5; k <= 5; k++) { sh(poly([k * 22, -176], [k * 22 + 8, -168], [k * 22, -160], [k * 22 - 8, -168]), C.gold, 2); sh(poly([k * 22, 176], [k * 22 + 8, 168], [k * 22, 160], [k * 22 - 8, 168]), C.gold, 2); }
  medallion(0, 0, 92);
  // corner pieces
  for (const [cx, cy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) sh(poly([cx * 116, cy * 176], [cx * 70, cy * 176], [cx * 116, cy * 120]), C.gold, 3);
  pop.restore();
}
function medallion(x, y, r) {
  sh(star(x, y, r, r * .78, 16, 0), C.gold, Math.max(2, r * .05));
  sh(circ(x, y, r * .7), C.goldDk, Math.max(2, r * .04));
  sh(star(x, y, r * .62, r * .44, 8, Math.PI / 8), C.gold, Math.max(2, r * .04));
  sh(circ(x, y, r * .3), C.quran, Math.max(2, r * .035));
  sh(star(x, y, r * .26, r * .12, 8, 0), C.gold, Math.max(1.5, r * .03));
}
function phone(x, y, s, o = {}) { // top-down phone; o.time, o.icon, o.btn
  pop.save(); pop.translate(x, y); pop.rotate(o.rot || 0); pop.scale(s);
  sh(rr(-120, -250, 240, 500, 40), C.goldDk, 7);
  sh(rr(-108, -238, 216, 476, 30), C.navy, 4);
  if (o.time) pop.text(o.time, 0, -110, { size: 118, fill: T.white, outline: 6, shadow: { dx: 5, dy: 6, ink: C.orange, steps: 4 } });
  if (o.icon) medallion(0, 40, 46);
  if (o.btn !== false) { sh(rr(-80, 120, 160, 52, 26), C.orange, 4); pop.text('SNOOZE', 0, 147, { size: 30, fill: T.white, outline: 0 }); }
  pop.restore();
}
function keyboard(x0, y0, cols, rows, k = 120, o = {}) {
  sh(rectPts(x0 - 20, y0 - 20, cols * k + 40, rows * k + 40), C.silverSh, 0);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const off = (j % 2) * k * .3, x = x0 + i * k + off, y = y0 + j * k;
    sh(rr(x + 6, y + 6, k - 12, k - 12, 14), (o.hot && o.hot[0] === i && o.hot[1] === j) ? C.orange : C.white, 4);
  }
}

// ---------------------------------------------------------------- the office mural (wide) ----
function mural() {
  // hangar lattice: fan of triangles from a vanishing point
  pop.fill(rectPts(-1100, -620, 2200, 760), C.pale);
  const vx = -240, vy = -60;
  for (let k = 0; k < 18; k++) {
    const a0 = -Math.PI + k * Math.PI / 18 * 1.0 - .02, a1 = a0 + Math.PI / 18;
    const R = 1800, ink = k % 3 === 0 ? C.navy : k % 3 === 1 ? C.white : C.sky;
    sh(poly([vx, vy], [vx + Math.cos(a0) * R, vy + Math.sin(a0) * R], [vx + Math.cos(a1) * R, vy + Math.sin(a1) * R]), ink, 4);
  }
  // right side big navy/white geometric triangles
  sh(poly([300, -620], [1100, -620], [1100, 140], [620, 140]), C.white, 5);
  sh(poly([520, -620], [1100, -300], [760, 140], [420, 140]), C.navy, 5);
  sh(poly([820, -620], [1100, -620], [1100, -120]), C.sky, 4);
  // orange floor band of the mural
  sh(rectPts(-1100, 40, 2200, 120), C.orange, 5);
  // the airliner
  pop.save(); pop.translate(-260, -40);
  sh('M -560 -70 L -620 -240 L -560 -240 L -460 -70 Z', C.white, 6); // tail fin
  sh('M -540 -60 C -560 -30 -560 10 -540 40 L 300 40 C 380 40 420 10 420 -10 C 420 -40 360 -70 280 -70 L -500 -70 Z', C.white, 7);
  pop.over('M -540 10 L 400 10 C 380 30 340 40 300 40 L -540 40 Z', C.pale);
  sh('M -120 20 L -360 150 L -300 150 L 0 30 Z', C.white, 6); // wing
  sh(rr(-250, 60, 120, 56, 26), C.white, 5); // engine
  pop.fill(circ(-136, 88, 18), C.navy);
  for (let k = 0; k < 22; k++) pop.black(rr(-440 + k * 30, -40, 12, 16, 5));
  pop.black('M 330 -48 L 380 -48 L 396 -30 L 338 -30 Z');
  ln([[60, 40], [60, 110]], 6); pop.black(circ(60, 116, 14)); ln([[-160, 40], [-160, 120]], 6); pop.black(circ(-160, 124, 14));
  pop.fill(rectPts(-30, -60, 8, 20), T.red);
  pop.restore();
}
function office(t, o = {}) {
  mural();
  // floor
  sh(rectPts(-1100, 160, 2200, 500), C.floor, 5);
  for (let k = -6; k <= 6; k++) ln([[k * 180, 160], [k * 320, 660]], 3);
  // grey door + EXIT
  sh(rectPts(430, -330, 190, 490), C.grey, 6); ln([[452, -60], [490, -60]], 6);
  sh(rectPts(500, -400, 70, 34), T.white, 4); pop.text('EXIT', 535, -382, { size: 26, fill: T.red, outline: 0 });
  // chairs (yellow-green)
  for (const cx of [-760, -600]) { sh(rr(cx - 60, 120, 120, 90, 16), C.chair, 5); ln([[cx - 50, 210], [cx - 60, 300]], 5); ln([[cx + 50, 210], [cx + 60, 300]], 5); }
  // the man, small, behind the table
  man({ x: 80, y: -40, s: .42, gaze: [0, 1], brow: o.brow ?? .3, turn: 0 });
  // table
  sh(poly([-420, 200], [620, 200], [700, 300], [-480, 300]), C.wood, 6);
  for (let k = 0; k < 6; k++) ln([[-400 + k * 160, 230 + (k % 2) * 30], [-300 + k * 160, 232 + (k % 2) * 30]], 2.5);
  ln([[-440, 300], [-440, 520]], 9); ln([[660, 300], [660, 520]], 9);
  laptopBack(80, 140, .42);
  if (o.book !== false) quranCover(380, 230, .22);
  sh(rr(-140, 214, 46, 80, 10).map(([x, y]) => [x + (y - 250) * .6, y]), C.navy, 4); // phone on the table
}

// ---------------------------------------------------------------- inserts ----
const INS = {
  keys(u) { ground(C.silverSh); keyboard(-760, -360, 7, 6, 230, { hot: [3, 2] }); pop.save(); pop.translate(130 + 30 * Math.sin(u * 20), 420 - eo(seg(u, 0, .3)) * 40); pop.rotate(-.35); hand({ watch: false }); pop.restore(); },
  cells(u) {
    ground(T.white);
    for (let j = 0; j < 9; j++) for (let i = 0; i < 7; i++) {
      const x = -900 + i * 260, y = -520 + j * 120, hot = i === 3 && j === 4;
      sh(rectPts(x, y, 260, 120), hot ? C.orange : (j === 0 ? C.pale : T.white), 4);
      if (!hot && j > 0) pop.black(rectPts(x + 24, y + 50, 40 + h2(i, j) * 150, 20));
    }
    const cx = -900 + 3 * 260 + 40 + (seg(u, 0, .5) * 170), cy = -520 + 4 * 120 + 30;
    pop.black(rectPts(cx, cy, 10, 60));
  },
  greenScreen(u) {
    ground(C.wood); sh(rr(-760, -460, 1520, 900, 30), C.silverSh, 7); sh(rectPts(-700, -410, 1400, 800), C.green, 5);
    sh(circ(0, 0, 70), { b: 1, r: .5, y: .5 }, 5); pop.fill(rectPts(-22, -28, 14, 56), T.white); pop.fill(rectPts(8, -28, 14, 56), T.white);
    pop.text('11:5' + (u < .5 ? '2' : '3'), 560, -360, { size: 60, fill: T.white, outline: 4 });
  },
  eyes(u, o = {}) { ground(C.orange); pop.save(); pop.scale(o.z || 3.2); pop.translate(0, o.z ? 8 : 6); head({ gaze: o.gaze || [0, 0], brow: o.brow ?? .4, lids: o.lids ?? 0, turn: 0 }); pop.restore(); },
  bookCorner(u) { // cutaway: the table edge, a navy corner with gold just entering frame — the planted loop
    ground(C.wood); for (let k = 0; k < 9; k++) ln([[-1000, -400 + k * 110], [1000, -380 + k * 110 + (k % 3) * 10]], 3);
    quranCover(720, 300, 1.8);
    laptopBack(-500, -120, 1.6);
  },
  fingers(u) {
    ground(C.silverSh); keyboard(-900, -200, 9, 4, 210);
    for (const [hx, ph] of [[-260, 0], [260, 1.7]]) { pop.save(); pop.translate(hx, 520 - 30 * Math.abs(Math.sin(u * 22 + ph))); pop.rotate(hx < 0 ? .2 : -.2); hand({ curl: .3 }); pop.restore(); }
  },
  watch(u) {
    ground(C.wood); pop.save(); pop.rotate(-.5); sh(rr(-1200, -110, 1300, 220, 40), C.jacket, 7); sh(rr(60, -100, 700, 200, 80), C.skin, 6);
    sh(rectPts(220, -130, 160, 260), C.silverSh, 5); sh(circ(300, 0, 120), C.silver, 7); pop.fill(circ(300, 0, 100), T.white); pop.outline(circ(300, 0, 100), 4);
    const m = 52 + u, a1 = (m / 60) * Math.PI * 2 - Math.PI / 2, a2 = ((11 + m / 60) / 12) * Math.PI * 2 - Math.PI / 2;
    ln([[300, 0], [300 + Math.cos(a1) * 88, Math.sin(a1) * 88]], 7); ln([[300, 0], [300 + Math.cos(a2) * 56, Math.sin(a2) * 56]], 10);
    pop.restore();
  },
  trackpad(u) { ground(C.silver); sh(rr(-560, -300, 1120, 640, 30), C.silverSh, 6); pop.save(); pop.translate(-80 + u * 160, 360); pop.rotate(-.1); hand({ curl: .55 }); pop.restore(); },
  send(u) { ground(C.navy); const p = eo(seg(u, 0, .4)); sh(rr(-420, -200 + p * 20, 840, 400, 40), C.orange, 10); pop.text('SEND', 0, p * 20, { size: 230, fill: T.white, outline: 8, shadow: { dx: 10, dy: 10, ink: C.red } }); },
  bar(u, o = {}) { ground(C.sky); sh(rr(-760, -80, 1520, 160, 80), T.white, 8); pop.fill(rr(-748, -68, 1496 * (o.p ?? .7) + 10, 136, 68), C.orange); pop.outline(rr(-760, -80, 1520, 160, 80), 8); },
  planeNose(u) {
    ground(C.pale); for (let k = 0; k < 6; k++) sh(poly([-1000 + k * 420, -600], [-700 + k * 420, -600], [-900 + k * 420, 600]), k % 2 ? C.navy : C.sky, 5);
    pop.save(); pop.translate(-200 + u * 80, 40); pop.scale(2.6);
    sh('M -600 -90 L 160 -90 C 300 -90 360 -40 360 0 C 360 50 300 80 160 80 L -600 80 Z', T.white, 4);
    pop.black('M 220 -64 L 300 -64 L 322 -40 L 230 -40 Z'); pop.black('M 150 -64 L 206 -64 L 212 -40 L 152 -40 Z');
    for (let k = 0; k < 6; k++) pop.black(rr(-500 + k * 90, -40, 30, 40, 12));
    pop.over('M -600 30 L 340 30 C 320 60 260 80 160 80 L -600 80 Z', C.pale);
    pop.restore();
  },
  medallion(u) { ground(C.quran); pop.save(); pop.scale(1 + u * .12); medallion(0, 0, 360); pop.restore(); },
  lidLogo(u) { ground(C.silver); pop.over(rectPts(300, -600, 700, 1200), C.silverSh); globe(0, 0, 260); },
  ornament(u) {
    ground(C.quran);
    for (let j = -3; j <= 3; j++) for (let i = -7; i <= 7; i++) {
      const x = i * 140 + (j % 2) * 70 + u * 60, y = j * 140;
      sh(star(x, y, 60, 30, 4, Math.PI / 4), C.gold, 4); sh(circ(x, y, 14), C.goldDk, 3);
    }
  },
  cover(u) { ground(C.wood); quranCover(0, 0, 2.3 + u * .1); },
  clock(u, o = {}) { ground(C.orange); pop.text(o.txt || '11:57', 0, 20, { size: 520, fill: T.white, outline: 12, shadow: { dx: 16, dy: 16, ink: C.red } }); },
  pageTex(u) {
    ground(C.cream); sh(rectPts(-860, -480, 1720, 960), C.cream, 0);
    for (let k = 0; k < 3; k++) pop.outline(rectPts(-860 + k * 16, -480 + k * 16, 1720 - k * 32, 960 - k * 32), k === 1 ? 6 : 3);
    pop.over(rectPts(-820, -440, 1640, 40), C.gold);
    for (let r = 0; r < 7; r++) { // abstract calligraphic rows (not text)
      const y = -320 + r * 110, pts = [];
      for (let x = 760; x >= -760; x -= 12) pts.push([x, y + Math.sin(x * .05 + r) * 14 + Math.sin(x * .013 + r * 2) * 10]);
      ln(pts, 7, { taper: .05 });
      for (let k = 0; k < 9; k++) pop.black(circ(700 - k * 170 - r * 13, y - 34, 7, 12));
    }
    pop.save(); pop.translate(300 - u * 140, 560); pop.rotate(-.4); hand({ curl: .2 }); pop.restore();
  },
  phoneDown(u) { ground(C.wood); for (let k = 0; k < 9; k++) ln([[-1000, -400 + k * 110], [1000, -380 + k * 110]], 3); const p = eo(seg(u, 0, .3)); pop.save(); pop.rotate(.18); pop.translate(0, (1 - p) * -60); pop.scale(1.55 + (1 - p) * .25); sh(rr(-120, -250, 240, 500, 40), C.silver, 8); sh(rr(-90, -220, 90, 120, 30), C.silverSh, 5); pop.black(circ(-60, -180, 18)); pop.black(circ(-30, -140, 18)); globe(0, 60, 28); pop.restore(); },
};

// ---------------------------------------------------------------- bigger shots ----
function phoneShot(u, o) { // top-down on the wood, buzzing
  ground(C.wood); for (let k = 0; k < 9; k++) ln([[-1000, -400 + k * 110], [1000, -380 + k * 110 + (k % 3) * 10]], 3);
  const buzz = o.buzz ? Math.sin(u * 140) * 7 * (Math.sin(u * 12) > 0 ? 1 : .2) : 0;
  phone(buzz, o.y ?? 0, o.s ?? 2, { time: o.time, icon: o.icon, rot: -.14 + buzz * .002, btn: o.btn });
  if (o.thumb != null) { pop.save(); pop.translate(160 - o.thumb * 120, 640 - o.thumb * 150); pop.rotate(-.5); pop.scale(1.6); hand({ curl: .8 }); pop.restore(); }
  if (o.buzz) for (const s of [-1, 1]) for (let k = 0; k < 3; k++) ln([[s * (520 + k * 40), -200 + k * 60], [s * (560 + k * 40), -160 + k * 60]], 7);
}
function typingShot(u, o = {}) { // medium, 3/4 front: him behind the laptop lid
  ground(o.bg || C.orange);
  if (!o.bg) { sh(poly([-1100, -600], [-200, -600], [-700, 600], [-1100, 600]), C.navy, 6); sh(poly([500, -600], [1100, -600], [1100, 100]), C.pale, 5); }
  man({ x: 0, y: -120, s: 1.05, gaze: o.gaze || [0, .8], brow: o.brow ?? .5, turn: .2, mouth: o.mouth ?? .5 });
  sh(rectPts(-1100, 330, 2200, 400), C.wood, 6);
  laptopBack(0, 240, 1.35);
  if (o.book) quranCover(760, 420, .6);
}
function faceCU(u, o = {}) { ground(o.bg || C.orange); if (!o.bg) sh(poly([600, -600], [1100, -600], [1100, 600], [850, 600]), C.navy, 6); man({ x: 0, y: 40, s: 2.25, ...o }); }
function hoverShot(t, u, dark) { // over the shoulder: laptop left, Quran right, his hand between
  ground(C.wood);
  for (let k = 0; k < 7; k++) ln([[-1000, -200 + k * 120], [1000, -190 + k * 120]], 3);
  // laptop (open, screen glowing a spreadsheet)
  pop.save(); pop.translate(-470, -40);
  sh(rr(-380, -420, 760, 470, 22), C.silverSh, 7); sh(rectPts(-350, -390, 700, 410), T.white, 4);
  for (let j = 0; j < 6; j++) for (let i = 0; i < 5; i++) { pop.outline(rectPts(-340 + i * 136, -380 + j * 66, 136, 66), 2.5); if (j && (i + j) % 2) pop.black(rectPts(-330 + i * 136, -352 + j * 66, 60 + h2(i, j) * 50, 12)); }
  pop.fill(rectPts(-340 + 136 * 2, -380 + 66 * 3, 136, 66), C.orange);
  sh(poly([-420, 60], [420, 60], [470, 260], [-470, 260]), C.silver, 7);
  for (let j = 0; j < 3; j++) for (let i = 0; i < 10; i++) pop.outline(rr(-380 + i * 76 + j * 8, 84 + j * 52, 62, 42, 8), 2.5);
  pop.restore();
  // Quran on the right
  pop.save(); pop.translate(560, 60); pop.rotate(.08); quranCover(0, 0, 1.15); pop.restore();
  // the hand: drifts toward the book, hesitates, back, then hovers in the middle
  const hx = lerp(-300, 330, (Math.sin(u * 1.9 - .6) * .5 + .5) * .8 + seg(u, .75, 1) * .2) * (1 - seg(t, 27.5, 27.55)) + 40 * seg(t, 27.5, 27.55);
  pop.save(); pop.translate(hx, 400 - 50 * Math.sin(u * 3)); pop.rotate(-.1); pop.scale(1.7); hand({ curl: .25, watch: true }); pop.restore();
  // shoulder in the foreground (over-the-shoulder)
  sh('M -1000 220 C -800 160 -620 260 -560 600 L -1000 600 Z', C.jacket, 8);
}
function lidShot(u) { // side view: the lid shuts — the turn
  ground(C.navy);
  sh(rectPts(-1100, 200, 2200, 500), C.wood, 7);
  const a = lerp(-1.62, -Math.PI + .015, ei(seg(u, 0, .16)));
  sh(rr(-560, 150, 900, 50, 12), C.silver, 7); // base
  pop.save(); pop.translate(330, 140); pop.rotate(a);
  sh(rr(-6, -20, 860, 40, 14), C.silver, 7);
  if (a > -2.6) pop.fill(rectPts(30, 14, 790, 10), C.green); // the screen's glow on its inner face
  pop.restore();
  if (u > .16) { const k = 1 - seg(u, .16, .7); for (const s of [-1, 1]) for (let n = 0; n < 3; n++) ln([[-110 + s * (540 + n * 70), 120 - n * 70 * k], [-110 + s * (600 + n * 80), 90 - n * 90 * k]], 10 * k + .1); }
}
function quranFlip(u) { // hands on the cover, card flip to open pages
  ground(C.wood);
  const p = seg(u, .45, .75), sx = Math.max(.02, Math.abs(Math.cos(p * Math.PI)));
  pop.save(); pop.scale(sx, 1);
  if (p < .5) { quranCover(0, -30, 2.2); }
  else openBook(0, -30, 1.6);
  pop.restore();
  for (const s of [-1, 1]) { pop.save(); pop.translate(s * 520, 520 - 40 * eo(seg(u, 0, .3))); pop.rotate(s * -.35); pop.scale(1.3); hand({ curl: .1 }); pop.restore(); }
}
function openBook(x, y, s) {
  pop.save(); pop.translate(x, y); pop.scale(s);
  sh(rr(-560, -330, 1120, 640, 16), C.quran, 7);
  for (const side of [-1, 1]) {
    const px = side < 0 ? -530 : 10;
    sh(rectPts(px, -300, 520, 580), C.cream, 4);
    pop.outline(rectPts(px + 24, -276, 472, 532), 5); pop.over(rectPts(px + 24, -276, 472, 20), C.gold);
    for (let r = 0; r < 8; r++) { const yy = -220 + r * 62, pts = []; for (let xx = px + 470; xx >= px + 50; xx -= 10) pts.push([xx, yy + Math.sin(xx * .07 + r * 1.3) * 8]); ln(pts, 4, { taper: .05 }); }
  }
  ln([[0, -300], [0, 280]], 6);
  pop.restore();
}
function readingShot(u, o = {}) { // MCU, eyes down, calm; the breath
  ground(o.bg || C.sky);
  sh(poly([-1100, 200], [1100, 120], [1100, 600], [-1100, 600]), C.pale, 0);
  man({ x: 0, y: -60, s: 1.25, gaze: [0, 1], lids: .82, brow: -.6, mouth: 0, turn: .1 });
  // the open book held up, lower frame
  pop.save(); pop.translate(0, 470); pop.rotate(-.03); openBook(0, 0, .72);
  for (const s of [-1, 1]) { pop.save(); pop.translate(s * 440, 160); pop.rotate(s * -.9); pop.scale(.8); hand({ curl: .5 }); pop.restore(); }
  pop.restore();
}

// ---------------------------------------------------------------- wall of copies ----
const TS = 600;
function laptopTile(i, j, o = {}) {
  const mis = [(h2(i, j, 1) - .5) * 14, (h2(i, j, 2) - .5) * 10];
  pop.save(); pop.translate(i * TS, j * TS);
  if (o.s) pop.scale(o.s);
  pop.fill(rectPts(-TS / 2, -TS / 2, TS, TS), C.orange);
  pop.save(); pop.translate(mis[0], mis[1]); pop.fill(circ(0, 0, 236, 48), T.white); pop.restore();
  if (o.lite) { pop.fill(rr(-150, -110, 300, 190, 10), C.green); pop.fill(poly([-170, 90], [170, 90], [200, 140], [-200, 140]), C.silver); }
  else {
    sh(rr(-160, -120, 320, 210, 12), C.silverSh, 6); pop.fill(rectPts(-140 + mis[0] * .5, -102 + mis[1] * .5, 280, 172), C.green); pop.outline(rectPts(-140, -102, 280, 172), 4);
    sh(poly([-180, 96], [180, 96], [214, 146], [-214, 146]), C.silver, 6);
    pop.text('11:5' + Math.floor(h2(i, j, 9) * 9), 0, -16, { size: 70, fill: T.white, outline: 3 });
  }
  pop.restore();
}
function readTile(o = {}) { // the one print in another colourway: him reading
  pop.save(); if (o.s) pop.scale(o.s);
  pop.fill(rectPts(-TS / 2, -TS / 2, TS, TS), C.sky);
  pop.fill(circ(0, 0, 236, 48), T.white);
  pop.save(); pop.clip(circ(0, 0, 236, 48)); man({ x: 0, y: -40, s: .62, gaze: [0, 1], lids: .82, brow: -.6, turn: .1 }); pop.restore();
  pop.save(); pop.translate(0, 150); openBook(0, 0, .3); pop.restore();
  pop.outline(circ(0, 0, 236, 48), 6);
  pop.restore();
}
function wall(cam, t, o = {}) {
  const hw = W / 2 / cam.zoom + TS, hh = H / 2 / cam.zoom + TS;
  const i0 = Math.floor((cam.x - hw) / TS), i1 = Math.ceil((cam.x + hw) / TS), j0 = Math.floor((cam.y - hh) / TS), j1 = Math.ceil((cam.y + hh) / TS);
  ground(T.white, cam);
  const lite = cam.zoom < .2;
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    if (o.center && i === 0 && j === 0) { readTile(); continue; }
    const st = o.stamp ? o.stamp(i, j) : -1;
    if (t < st) continue;
    const ap = o.stamp ? seg(t, st, st + .12) : 1;
    laptopTile(i, j, { lite, s: 1 + .14 * (1 - eo(ap)) });
  }
}
const ORDER = []; for (let j = -6; j <= 6; j++) for (let i = -9; i <= 9; i++) if (i || j) ORDER.push([i, j]);
ORDER.sort((a, b) => (Math.max(Math.abs(a[0]), Math.abs(a[1])) - Math.max(Math.abs(b[0]), Math.abs(b[1]))) || (Math.atan2(a[1], a[0]) - Math.atan2(b[1], b[0])));
const STAMP = new Map(); ORDER.forEach(([i, j], n) => STAMP.set(i + ',' + j, 10.25 + 1.6 * Math.pow((n + 1) / ORDER.length, .55)));
const stampAt = (i, j) => (i || j) ? (STAMP.get(i + ',' + j) ?? 11.9) : -1;

// ---------------------------------------------------------------- the shot list ----
// each: [start, kind, params]. Every cut is a new print stamped down (scale settle + plates sliding into register).
const S = [];
const add = (t, k, p = {}) => S.push({ t, k, p });
add(0.0, 'title0');
add(1.5, 'phone', { time: '11:50', buzz: 1, s: 2.4, y: 180 });
add(2.5, 'eyes', { gaze: [.2, 1], brow: .2 });
add(3.0, 'thumb');
add(4.0, 'office');
const mont = ['keys', 'cells', 'greenScreen', 'eyesF', 'bookCorner', 'fingers', 'watch', 'trackpad'];
mont.forEach((k, n) => add(6.0 + n * .5, k));
add(10.0, 'wallPull');
[0, 1, 2, 3].forEach(n => add(12.0 + n * .5, 'typing', { n }));
['send', 'bar', 'planeNose', 'cells', 'keys', 'eyesF', 'send', 'bar2'].forEach((k, n) => add(14.0 + n * .25, k));
add(16.0, 'medallion');
add(17.0, 'lidLogo');
add(17.5, 'faceTorn');
add(19.0, 'phone2', { time: '11:55', buzz: 1, icon: 1, s: 1.5, y: 0, btn: true });
const tug = ['keys', 'ornament', 'greenScreen', 'cover', 'eyesF', 'medallion', 'clock', 'cells'];
for (let n = 0; n < 8; n++) add(20.0 + n * .25, tug[n]);
for (let n = 0; n < 16; n++) add(22.0 + n * .125, tug[(n * 3) % 8]);
add(24.0, 'hover');
add(28.3, 'lid');
add(30.0, 'flip');
add(32.0, 'reading');
add(38.0, 'pageTex');
add(39.0, 'phoneDown');
add(40.0, 'wallEnd');
add(46.0, 'titleEnd');
const DUR = 50.0;
S.forEach((s, n) => s.e = n + 1 < S.length ? S[n + 1].t : DUR);

// darkness: red + blue dots growing over the work, 20 → 27.5, gone after the turn
const darkAt = t => t < 20 || t >= 28.3 ? 0 : .08 + .38 * ss(seg(t, 20, 27.5));

function drawShot(s, t) {
  const u = t - s.t, d = s.e - s.t, p = s.p;
  let cam = { x: 0, y: 0, zoom: 1, rot: 0 };
  const stampIn = 1 + .06 * (1 - eo(seg(u, 0, .14)));
  const cut = (c) => { cam = { ...cam, ...c }; cam.zoom *= stampIn; pop.begin(cam); };
  switch (s.k) {
    case 'title0': { // empty sheet → 11:50 printed plate by plate
      cut({ zoom: 1 + u * .03 }); ground(C.orange);
      pop.fill(circ(0, 0, 470, 72), T.white); pop.outline(circ(0, 0, 470, 72), 10);
      pop.text('11:50', 0, 24, { size: 400, fill: C.navy, outline: 12, shadow: { dx: 18, dy: 18, ink: T.red } });
      return { mask: [u > .3 ? 1 : 0, 1, u > .55 ? 1 : 0, u > .8 ? 1 : 0] };
    }
    case 'phone': cut({ zoom: 1 + u * .05 }); phoneShot(u, { ...p, btn: false }); break;
    case 'phone2': cut({ zoom: 1 }); phoneShot(u, p); break;
    case 'eyes': cut({ zoom: 1 }); INS.eyes(u, p); break;
    case 'eyesF': cut({ zoom: 1 }); INS.eyes(u, { gaze: [(h2(s.t, 1) - .5) * .6, .9], brow: .7, z: 5.6 }); break;
    case 'thumb': cut({ zoom: 1.2, y: 150 }); phoneShot(u, { time: '11:50', s: 2.4, y: 180, thumb: eo(seg(u, 0, .35)), buzz: u < .4 ? 1 : 0 }); break;
    case 'office': cut({ zoom: .95 + .12 * ss(u / d), x: 40 * (u / d), y: 20 }); office(t); break;
    case 'wallPull': {
      const z = Math.exp(lerp(Math.log(1.6), Math.log(.24), eio(seg(u, 0, 1.9))));
      cut({ zoom: z, rot: .04 * (1 - u / d) }); wall(cam, t, { stamp: stampAt }); break;
    }
    case 'typing': { const z = [1, 1.25, 1.6, 2.05][p.n], y = [0, -40, -140, -260][p.n]; cut({ zoom: z, y, x: [0, 30, -20, 10][p.n] }); typingShot(u, { brow: .4 + p.n * .15, book: p.n === 0 }); break; }
    case 'bar2': cut(); INS.bar(u, { p: .92 }); break;
    case 'medallion': cut({ zoom: 1 + u * .1 }); INS.medallion(u); break;
    case 'lidLogo': cut({ zoom: 1 }); INS.lidLogo(u); break;
    case 'faceTorn': { // eyes slide right (the book) then back left (the screen) — two jump cuts
      const ph = u < .5 ? 0 : u < 1 ? 1 : 2;
      cut({ zoom: [1, 1.18, 1.36][ph], y: [0, -60, -110][ph] });
      faceCU(u, { gaze: [[1, .3], [1, .3], [-1, .4]][ph], brow: [.5, .7, 1][ph], mouth: 1, turn: [.2, .35, -.1][ph] }); break;
    }
    case 'hover': cut({ zoom: 1 + .1 * ss(seg(t, 24, 27.5)), y: 40 * ss(seg(t, 24, 27.5)) }); hoverShot(t, u, darkAt(t)); break;
    case 'lid': cut({ zoom: 1.45, x: -110, y: 120 }); lidShot(u); break;
    case 'flip': cut({ zoom: 1 }); quranFlip(u); break;
    case 'reading': cut({ zoom: 1 + .16 * ss(u / d), y: -30 * ss(u / d) }); readingShot(u); break;
    case 'wallEnd': {
      const z = Math.exp(lerp(Math.log(1.75), Math.log(.2), eio(seg(u, .4, 5.4))));
      cut({ zoom: z }); wall(cam, t, { center: true }); break;
    }
    case 'titleEnd': {
      cut({ zoom: 1 }); ground(C.sky);
      pop.fill(circ(0, -30, 400, 72), T.white); pop.outline(circ(0, -30, 400, 72), 10);
      pop.text('11:50', 0, -10, { size: 330, fill: C.gold, outline: 12, shadow: { dx: 16, dy: 16, ink: C.navy }, read: 'title' });
      // the last small loop left open: the laptop is still there, waiting
      pop.save(); pop.translate(760, 400); laptopTile(0, 0, { s: .36 }); pop.restore();
      return { mask: [u > .25 ? 1 : 0, 1, u > .5 ? 1 : 0, u > .75 ? 1 : 0] };
    }
    default: cut(); (INS[s.k] || (() => ground(T.white)))(u / d, p);
  }
  return {};
}

function shotAt(t) { let s = S[0]; for (const x of S) if (x.t <= t) s = x; return s; }
window.DUR = DUR;
window.render = (t) => {
  const s = shotAt(t), u = t - s.t;
  const fx = drawShot(s, t) || {};
  const dk = darkAt(t);
  if (dk > 0) { const c = pop.cam(); pop.over(rectPts(c.x - W / c.zoom, c.y - H / c.zoom, 2 * W / c.zoom, 2 * H / c.zoom), { r: dk, b: dk * .9 }); }
  const reg = 1 - eo(seg(u, 0, .16)); // plates slide into register after every cut
  const j = (hash(Math.floor(t * 24) * .37) - .5) * 1.2;
  pop.present({ cell: 5.6, off: [[0, 0], [1.2 + 26 * reg, -.8 - 10 * reg], [-1 - 18 * reg, 1 + 22 * reg + j]], offMax: 7 + 24 * reg, mask: fx.mask, age: .1, rough: .1, seed: 1 + Math.floor(t * 12) % 3 * .01 });
  window.__texts = pop.reads.slice();
};
window.TEXTS = (t) => { window.render(t); return window.__texts; };

// ---------------------------------------------------------------- events for the mix ----
const EV = [];
const ev = (t, type, o = {}) => EV.push({ t: +t.toFixed(3), type, ...o });
for (const s of S) {
  if (['title0', 'titleEnd'].includes(s.k)) continue;
  ev(s.t, s.t >= 20 && s.t < 24 ? 'snap' : 'stamp', { v: s.t >= 14 && s.t < 16 ? .6 : 1 });
}
[0, .3, .55, .8].forEach((d, k) => ev(0 + d, 'plate', { k }));
[0, .25, .5, .75].forEach((d, k) => ev(46 + d, 'plate', { k }));
ev(1.5, 'buzz', { d: 1.0 }); ev(3.0, 'buzz', { d: .38 }); ev(3.35, 'tap'); ev(19.0, 'buzz', { d: 1.0 });
for (let n = 0; n < 8; n++) ev(6.0 + n * .5 + .06, 'key', { v: .8 });
ev(10.0, 'pull', { d: 1.9 }); ORDER.forEach(([i, j], n) => { if (n < 30 || n % 4 === 0) ev(stampAt(i, j), 'copy', { v: n < 8 ? .8 : .45, pan: clamp(i / 9, -1, 1) * .6 }); });
ev(17.0, 'flick');
ev(20.0, 'crackle', { d: 7.5 });
ev(28.46, 'slam');
ev(30.45, 'flick', { v: 1.2 }); ev(30.5, 'page');
ev(38.2, 'page'); ev(39.0 + .3 * 1, 'thud');
ev(40.4, 'pull', { d: 5.0 });
window.EV = EV;
window.READY = true;
