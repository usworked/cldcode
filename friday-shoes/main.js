// Friday Shoes — a Pop Art screen-print film. No voice, no dialogue. render(t) is pure; one shot list drives picture and sound.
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
  if (o.kufi) { const k = 'M -112 -96 C -110 -196 110 -196 112 -96 C 60 -112 -60 -112 -112 -96 Z'; pop.fill(k, T.white); pop.over(k, { b: .06 }); for (let n = -3; n <= 3; n++) pop.black(circ(n * 26, -132 + Math.abs(n) * 4, 4, 10)); pop.outline(k, 6); }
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
    const by = -44 - (lids > .5 ? -4 : 0) - (o.up || 0) * 16, inner = s < 0 ? 1 : -1;
    const bi = brow * 12, bo = -brow * 3;
    pop.fill(pop.ribbon([[ex - 26 * inner * -1 * -1 + 0, by + bo], [ex, by - 6 + (bi + bo) / 2], [ex + 24 * inner, by + bi]], 13, { taper: .4, tmin: .4 }), T.white);
    ln([[ex - 26 * inner * -1 * -1, by + bo], [ex, by - 6 + (bi + bo) / 2], [ex + 24 * inner, by + bi]], 12, { taper: .45, tmin: .35 });
  }
  // nose
  ln([[4 + tx, -2], [-6 + tx, 44], [8 + tx, 52]], 5, { taper: .3 });
  // mouth
  const mw = 28 - mouth * 6;
  const sm = o.smile || 0, op = o.open || 0;
  if (op > 0) sh(ellipsePts(tx, 96, 16, 14 * op, 24), { r: .7, b: .5 }, 5);
  else ln([[-mw - sm * 6 + tx, 92 - sm * 10], [tx, 94 + mouth * -2 + sm * 6], [mw + sm * 6 + tx, 92 - mouth * 2 - sm * 10]], 5.5, { taper: .4 });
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


// ---------------------------------------------------------------- new palette entries ----
Object.assign(C, { pave: { y: .34, r: .22, b: .18 }, cubby: { y: .8, r: .78, b: .58 }, boySkin: { r: .2, y: .32 }, sandal: { y: .7, r: .55, b: .3 }, tee: { y: 1 } });
const SHOE_INKS = [T.blue, C.navy, T.yellow, C.green, C.grey, C.sky, { y: .55, r: .45, b: .35 }, C.chair];

// ---------------------------------------------------------------- shoes ----
// side view, origin at the sole's bottom centre, toe to the right, ~310 long
function shoe(ink = T.red, o = {}) {
  const up = 'M -150 4 C -158 -40 -142 -94 -98 -98 L -40 -94 C -22 -62 10 -56 42 -52 C 102 -46 150 -24 152 4 Z';
  sh(up, ink, 6);
  pop.over('M -128 -88 C -96 -102 -62 -100 -44 -92 C -62 -78 -102 -76 -128 -88 Z', { r: .55, b: .75, y: .3 });
  pop.outline('M -128 -88 C -96 -102 -62 -100 -44 -92 C -62 -78 -102 -76 -128 -88 Z', 4);
  pop.fill(pop.ribbon([[64, -38], [112, -24], [138, -6]], 11), T.white);
  for (let k = 0; k < 3; k++) ln([[-30 + k * 26, -82 + k * 9], [-12 + k * 26, -66 + k * 9]], 5);
  sh(rr(-160, -2, 320, 28, 12), T.white, 6);
  if (o.bow) { sh(poly([-20, -70], [-70, -110], [-70, -30]), C.gold, 4); sh(poly([-20, -70], [30, -110], [30, -30]), C.gold, 4); sh(circ(-20, -70, 14), C.goldDk, 4); }
}
function pair(ink, x, y, s = 1, o = {}) {
  pop.save(); pop.translate(x, y); pop.scale(s);
  pop.save(); pop.translate(46, -16); shoe({ y: Math.min(1, (ink.y || 0) + .1), r: Math.min(1, (ink.r || 0) + .15), b: Math.min(1, (ink.b || 0) + .25) }); pop.restore();
  shoe(ink, o);
  pop.restore();
}

// ---------------------------------------------------------------- the rack: a wall of cubbies ----
const CW = 560, CH = 330;
function cubby(i, j, o = {}) {
  pop.save(); pop.translate(i * CW, j * CH); if (o.s) pop.scale(o.s);
  pop.fill(rectPts(-CW / 2, -CH / 2, CW, CH), C.wood);
  sh(rectPts(-CW / 2 + 26, -CH / 2 + 22, CW - 52, CH - 44), C.cubby, 6);
  ln([[-CW / 2 + 26, CH / 2 - 22], [CW / 2 - 26, CH / 2 - 22]], 7);
  const st = o.state || 'pair';
  if (st === 'pair') pair(SHOE_INKS[Math.floor(h2(i, j, 3) * SHOE_INKS.length)], -20, CH / 2 - 26, .9);
  else if (st === 'red') pair(T.red, -20 + (o.dx || 0), CH / 2 - 26 - (o.dy || 0), .9);
  else if (st === 'both') { pair(T.red, -70, CH / 2 - 26, .82); pair(T.red, 150, CH / 2 - 26, .46, { bow: o.bow }); }
  else if (st === 'empty' && o.wob) { const k = o.wob; for (let n = 0; n < 3; n++) ln([[-120 + n * 110, 40 - 30 * k], [-80 + n * 110, 10 - 50 * k]], 7 * k + .1); }
  pop.restore();
}
function rackWall(cam, t, o = {}) {
  const hw = W / 2 / cam.zoom + CW, hh = H / 2 / cam.zoom + CH;
  ground(C.woodDk, cam);
  const i0 = Math.floor((cam.x - hw) / CW), i1 = Math.ceil((cam.x + hw) / CW), j0 = Math.floor((cam.y - hh) / CH), j1 = Math.ceil((cam.y + hh) / CH);
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const st = o.stamp ? o.stamp(i, j) : -1;
    if (t < st) continue;
    const ap = o.stamp ? seg(t, st, st + .12) : 1;
    if (i === 0 && j === 0) cubby(0, 0, { state: o.center || 'pair', s: 1 + .14 * (1 - eo(ap)), dy: o.dy, wob: o.wob, bow: o.bow });
    else cubby(i, j, { s: 1 + .14 * (1 - eo(ap)) });
  }
}
const ORDER = []; for (let j = -5; j <= 5; j++) for (let i = -6; i <= 6; i++) if (i || j) ORDER.push([i, j]);
ORDER.sort((a, b) => (Math.max(Math.abs(a[0]), Math.abs(a[1])) - Math.max(Math.abs(b[0]), Math.abs(b[1]))) || (Math.atan2(a[1], a[0]) - Math.atan2(b[1], b[0])));
const STAMP = new Map(); ORDER.forEach(([i, j], n) => STAMP.set(i + ',' + j, .05 + 1.5 * Math.pow((n + 1) / ORDER.length, .55)));
const stampAt = (i, j) => (i || j) ? (STAMP.get(i + ',' + j) ?? 1.6) : 0;

// ---------------------------------------------------------------- the masjid ----
function masjid() {
  ground(C.sky);
  sh(circ(-700, -360, 90), T.yellow, 6);
  sh(rectPts(-1100, 300, 2200, 400), C.pave, 6);
  for (let k = -6; k <= 6; k++) ln([[k * 190, 300], [k * 320, 700]], 3);
  // minaret
  sh(rectPts(560, -420, 120, 720), T.white, 6); sh(rectPts(540, -300, 160, 30), C.gold, 5); sh(rectPts(570, -470, 100, 50), T.white, 5);
  sh('M 570 -470 C 570 -540 670 -540 670 -470 Z', C.gold, 5); ln([[620, -548], [620, -590]], 6); sh(circ(620, -600, 10), C.gold, 3);
  // hall
  sh(rectPts(-520, -160, 1040, 460), T.white, 7);
  pop.over(rectPts(-520, -160, 1040, 40), C.pale);
  for (let k = 0; k < 12; k++) sh(star(-470 + k * 85, -140, 18, 9, 4, Math.PI / 4), C.gold, 3);
  // dome
  sh('M -300 -160 C -300 -420 300 -420 300 -160 Z', C.gold, 7); pop.over('M 120 -350 C 260 -320 300 -240 300 -160 L 200 -160 C 200 -250 170 -310 120 -350 Z', { r: .55 });
  ln([[0, -385], [0, -440]], 7); sh('M -16 -440 C -26 -470 0 -490 10 -484 C -6 -476 -8 -454 6 -444 C -2 -440 -10 -440 -16 -440 Z', C.gold, 4);
  // door and windows
  sh('M -110 300 L -110 20 C -110 -80 110 -80 110 20 L 110 300 Z', C.navy, 7);
  sh(star(0, 40, 40, 20, 8), C.gold, 4); ln([[0, 100], [0, 300]], 5);
  for (const x of [-380, -230, 230, 380]) { sh(`M ${x - 50} 200 L ${x - 50} 40 C ${x - 50} -20 ${x + 50} -20 ${x + 50} 40 L ${x + 50} 200 Z`, C.navy, 6); sh(star(x, 80, 30, 15, 8), C.gold, 3); }
}
// the man, full figure (legs + socks/shoes), small, walking
function walker(x, y, s, o = {}) {
  pop.save(); pop.translate(x, y); pop.scale(s);
  const ph = o.ph || 0;
  for (const sgn of [-1, 1]) { const sw = Math.sin(ph) * 30 * sgn; sh(poly([-60 * sgn - 30 + sw * .3, 600], [-60 * sgn + 30 + sw * .3, 600], [-60 * sgn + 36 + sw, 1060], [-60 * sgn - 36 + sw, 1060]), C.navy, 6);
    pop.save(); pop.translate(-60 * sgn + sw + 40, 1080); pop.scale(.55); if (o.socks) { sh(rr(-140, -60, 290, 70, 34), T.white, 6); } else shoe(T.red); pop.restore(); }
  torso(); head({ kufi: true, gaze: o.gaze || [1, 0], turn: .5, brow: o.brow ?? .2 });
  pop.restore();
}

// ---------------------------------------------------------------- the star lattice (jali) ----
function jali(cam, o = {}) {
  const R = o.R || 230, hw = W / 2 / cam.zoom + R * 2, hh = H / 2 / cam.zoom + R * 2;
  const i0 = Math.floor((cam.x - hw) / R / 2), i1 = Math.ceil((cam.x + hw) / R / 2), j0 = Math.floor((cam.y - hh) / R / 2), j1 = Math.ceil((cam.y + hh) / R / 2);
  // gold field with an 8-point star window cut where we look through (hole at the origin)
  const hole = star(o.hx || 0, o.hy || 0, o.hr || 380, (o.hr || 380) * .76, 8, Math.PI / 8);
  pop.save();
  const outer = new Path2D(); outer.rect(cam.x - hw, cam.y - hh, hw * 2, hh * 2);
  hole.forEach((q, k) => k ? outer.lineTo(q[0], q[1]) : outer.moveTo(q[0], q[1])); outer.closePath();
  pop.P.save(); pop.L.save(); pop.S.save();
  [pop.P, pop.L, pop.S].forEach(c => c.clip(outer, 'evenodd'));
  pop.fill(rectPts(cam.x - hw, cam.y - hh, hw * 2, hh * 2), C.goldDk);
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const x = i * R * 2 + (j % 2 ? R : 0), y = j * R * 1.7;
    sh(star(x, y, R * .8, R * .55, 8, Math.PI / 8), C.gold, 5);
    sh(circ(x, y, R * .22), C.quran, 4);
  }
  pop.P.restore(); pop.L.restore(); pop.S.restore();
  pop.outline(hole, 10);
  pop.restore();
}

// ---------------------------------------------------------------- the boy ----
function boyHead(o = {}) {
  const g = o.gaze || [0, 0];
  sh(rr(-40, 80, 80, 90, 16), C.boySkin, 0);
  sh(ellipsePts(-112, 10, 20, 30), C.boySkin, 4); sh(ellipsePts(112, 10, 20, 30), C.boySkin, 4);
  const face = ellipsePts(0, 0, 112, 124, 60);
  pop.fill(face, C.boySkin); pop.outline(face, 6);
  pop.black('M -116 -20 C -126 -110 -60 -150 0 -146 C 70 -150 128 -100 116 -20 C 100 -70 60 -86 20 -80 C -10 -92 -60 -84 -90 -64 C -104 -50 -112 -36 -116 -20 Z');
  pop.fill(pop.ribbon([[-40, -124], [0, -134], [40, -128]], 9), T.blue);
  for (const s of [-1, 1]) {
    const ex = s * 44, ey = 6, e = ellipsePts(ex, ey, 24, 26 * (o.wide ? 1.15 : 1), 28);
    pop.fill(e, T.white); pop.save(); pop.clip(e); pop.black(circ(ex + g[0] * 8, ey + g[1] * 8, 14, 24)); pop.fill(circ(ex + g[0] * 8 - 5, ey + g[1] * 8 - 6, 4, 10), T.white); pop.restore(); pop.outline(e, 4);
    const by = -36 - (o.up || 0) * 12; ln([[ex - 22, by + s * (o.sad ? 6 : 0)], [ex + 22, by - s * (o.sad ? 6 : 0)]], 9, { taper: .4 });
  }
  pop.over(ellipsePts(-70, 54, 22, 12), { r: .45 }); pop.over(ellipsePts(70, 54, 22, 12), { r: .45 });
  ln([[2, 30], [-6, 54], [6, 58]], 4);
  if (o.open) sh(ellipsePts(0, 86, 14, 14 * o.open, 20), { r: .7, b: .5 }, 4);
  else { const sm = o.smile || 0; ln([[-22 - sm * 8, 86 - sm * 8], [0, 90 + sm * 8], [22 + sm * 8, 86 - sm * 8]], 5, { taper: .3 }); }
}
function boy(x, y, s, o = {}) { // full figure, big red shoes (or new small ones)
  pop.save(); pop.translate(x, y); pop.scale(s);
  for (const sgn of [-1, 1]) {
    sh(rr(-50 * sgn - 18, 440, 36, 280, 14), C.boySkin, 5);
    pop.save(); pop.translate(-50 * sgn + 30, 740); pop.scale(o.fit ? .5 : .95); shoe(T.red); pop.restore();
  }
  sh(rr(-130, 380, 260, 120, 20), C.navy, 6);
  const tee = 'M -150 400 L -140 200 C -130 160 -80 150 -40 146 L 40 146 C 80 150 130 160 140 200 L 150 400 Z';
  pop.fill(tee, C.tee); pop.save(); pop.clip(tee); for (let k = 0; k < 6; k++) pop.fill(rectPts(-160, 170 + k * 44, 320, 18), T.blue); pop.restore(); pop.outline(tee, 6);
  if (o.sandal) { pop.save(); pop.translate(170, 360); pop.rotate(-.2); sandal(.5); pop.restore(); }
  boyHead(o);
  pop.restore();
}
function sandal(s = 1, o = {}) {
  pop.save(); pop.scale(s);
  sh(rr(-80, -200, 160, 400, 70), C.sandal, 6);
  pop.over(rr(-60, -170, 120, 340, 56), { r: .7, y: .8, b: .45 });
  sh(pop.ribbon([[-74, -60], [-30, -90], [-6, -110]], 26, { taper: .1, tmin: .8 }), C.navy, 4);
  sh(pop.ribbon([[74, -60], [40, -84], [22, -96]], 26, { taper: .1, tmin: .8 }), C.navy, 4);
  ln([[-8, -116], [-2, -104], [-12, -98]], 3); ln([[20, -100], [14, -92], [24, -86]], 3);
  pop.restore();
}

// ---------------------------------------------------------------- inserts and other prints ----
function slip(txt, num, u) { // calendar slip, card-flip entrance
  ground(C.navy); const p = seg(u, 0, .35), sx = Math.max(.02, Math.abs(Math.cos((1 - p) * Math.PI / 2)));
  pop.save(); pop.rotate(-.04); pop.scale(sx, 1);
  pop.fill(rectPts(-400 + 28, -300 + 28, 800, 600), T.red);
  sh(rectPts(-400, -300, 800, 600), T.white, 9);
  pop.fill(rectPts(-400, -300, 800, 130), C.orange); pop.outline(rectPts(-400, -300, 800, 130), 8);
  pop.text(txt, 0, -232, { size: 96, fill: T.white, outline: 5, read: 'slip' + num });
  pop.text(String(num), 0, 90, { size: 340, fill: C.navy, outline: 10, shadow: { dx: 14, dy: 14, ink: C.gold }, read: 'slipn' + num });
  pop.restore();
}
function faceCU(o = {}) { ground(o.bg || C.orange); sh(poly([600, -600], [1100, -600], [1100, 600], [850, 600]), C.navy, 6); man({ x: 0, y: 60, s: 2.2, kufi: true, ...o }); }
function eyeCU(o = {}) { ground(C.orange); pop.save(); pop.scale(o.z || 4.6); pop.translate(-(o.ex || 0), 10); head({ kufi: true, turn: 0, ...o }); pop.restore(); }
function hotFeet(u) {
  ground(C.pave); for (let k = -5; k <= 5; k++) ln([[k * 240, -600], [k * 240 + 80, 600]], 4);
  for (let k = 0; k < 7; k++) { const y = 300 - k * 120 + (u * 200) % 120; pop.over(rectPts(-1100, y, 2200, 50), { r: .55 + .3 * Math.sin(k + u * 4) }); }
  for (const [x, ph] of [[-260, 0], [260, Math.PI]]) {
    const lift = Math.max(0, Math.sin(u * 22 + ph)) * 120;
    pop.save(); pop.translate(x, 260 - lift);
    sh(rectPts(-90, -700, 180, 520), C.navy, 7);
    sh('M -100 -200 L 100 -200 L 100 -40 C 180 -40 240 -10 240 30 C 240 70 180 70 100 70 L -110 70 C -130 70 -130 20 -100 -40 Z', T.white, 7);
    pop.over('M -100 -200 L 100 -200 L 100 -150 L -100 -150 Z', C.pale);
    pop.restore();
    if (lift > 60) for (let n = 0; n < 3; n++) ln([[x - 80 + n * 80, 360 - n * 10], [x - 70 + n * 80, 320 - n * 10]], 6);
  }
}
function placeShoes(u) { // insert: the red pair slides into its slot
  ground(C.woodDk); pop.save(); pop.scale(2.4); cubby(0, 0, { state: 'red', dy: 60 * (1 - eo(seg(u, 0, .5))) }); pop.restore();
}
function doorInsert() { ground(C.navy); sh(star(0, 0, 360, 180, 8), C.gold, 9); sh(circ(0, 0, 120), C.navy, 7); sh(star(0, 0, 100, 50, 8, Math.PI / 8), C.gold, 6); }
function domeStar() { ground(C.sky); pop.translate(0, 230); sh('M -900 800 C -900 -500 900 -500 900 800 Z', C.gold, 10); ln([[0, -320], [0, -540]], 14); sh('M -50 -540 C -80 -640 0 -700 40 -680 C -20 -650 -20 -580 30 -550 C 0 -536 -30 -536 -50 -540 Z', C.gold, 8); }
function feetPass(u, k) {
  ground(C.pave); for (let n = -5; n <= 5; n++) ln([[n * 240, -600], [n * 240, 600]], 3);
  const x = lerp(-1300, 1300, u);
  for (const [dx, ph] of [[0, 0], [240, Math.PI]]) { pop.save(); pop.translate(x + dx, 200 - Math.max(0, Math.sin(u * 18 + ph)) * 60); pop.scale(1.6); sh(rectPts(-60, -500, 120, 440), k % 2 ? C.grey : T.white, 6); shoe(SHOE_INKS[(k * 3) % SHOE_INKS.length]); pop.restore(); }
}
function takePair(u, ink) { // a hand lifts another pair out of a cubby
  ground(C.woodDk); pop.save(); pop.scale(2.2); cubby(0, 0, { state: 'empty' }); pair(ink, -20, CH / 2 - 26 - 140 * eo(seg(u, .2, 1)), .9); pop.restore();
  pop.save(); pop.translate(-80, -260 - 300 * eo(seg(u, .2, 1))); pop.rotate(Math.PI); pop.scale(1.5); hand({ curl: .6 }); pop.restore();
}
function sandalInsert(u) { ground(T.yellow); pop.save(); pop.rotate(-.3); pop.translate(0, -60); sandal(2.1); pop.restore(); pop.save(); pop.translate(200, 420); pop.rotate(-.5); pop.scale(1.6); hand({ curl: .7, sleeve: false }); sh(rr(-70, 40, 140, 300, 30), C.boySkin, 6); pop.restore(); }
function street(cam, t) { // the long print the chase tracks along
  ground(T.white, cam);
  const x0 = cam.x - W / cam.zoom, x1 = cam.x + W / cam.zoom;
  pop.fill(rectPts(x0, -600, x1 - x0, 520), C.cream);
  for (let k = Math.floor(x0 / 420); k <= Math.ceil(x1 / 420); k++) { const x = k * 420; sh(`M ${x - 120} -80 L ${x - 120} -330 C ${x - 120} -460 ${x + 120} -460 ${x + 120} -330 L ${x + 120} -80 Z`, k % 3 ? C.navy : C.orange, 6); sh(star(x, -300, 40, 20, 8), C.gold, 3); }
  sh(rectPts(x0, -80, x1 - x0, 700), C.pave, 6);
  for (let k = Math.floor(x0 / 300); k <= Math.ceil(x1 / 300); k++) ln([[k * 300, -80], [k * 300 - 80, 600]], 3);
}
function boyLegs(x, y, u, s = 1, fit = false) {
  for (const ph of [0, Math.PI]) {
    const st = Math.sin(u * 16 + ph), lift = Math.max(0, st) * 80, fx = x + st * 70;
    pop.save(); pop.translate(fx, y - lift); pop.scale(s);
    sh(rr(-20, -420, 40, 380, 16), C.boySkin, 5);
    pop.save(); pop.translate(fit ? 20 : 70, 0); pop.rotate(fit ? 0 : -lift / 400); pop.scale(fit ? .5 : .95); shoe(T.red); pop.restore();
    pop.restore();
  }
  pop.save(); pop.translate(x, y - 440 * s); pop.scale(s); sh(rr(-110, -100, 220, 110, 20), C.navy, 6); pop.restore();
}
function manLegs(x, y, u, socks = true) {
  for (const ph of [0, Math.PI]) {
    const st = Math.sin(u * 14 + ph), lift = Math.max(0, st) * 90, fx = x + st * 110;
    pop.save(); pop.translate(fx, y - lift);
    sh(poly([-60, -900], [60, -900], [70, -60], [-70, -60]), C.navy, 7);
    if (socks) sh('M -70 -70 L 70 -70 L 70 -10 C 160 -10 220 10 220 40 C 220 70 160 70 80 70 L -80 70 C -100 70 -100 20 -70 -10 Z', T.white, 7);
    else { pop.save(); pop.translate(70, 70); pop.scale(1.05); shoe(T.red); pop.restore(); }
    pop.restore();
  }
}
function title(u) {
  ground(C.navy);
  pop.fill(circ(0, -20, 430, 72), T.white); pop.outline(circ(0, -20, 430, 72), 10);
  pop.text('FRIDAY', 0, -60, { size: 250, fill: T.red, outline: 11, shadow: { dx: 14, dy: 14, ink: C.gold }, read: 'title' });
  pair(T.red, -70, 250, .72); pair(T.red, 160, 250, .4);
}

// ---------------------------------------------------------------- the shot list ----
const S = [];
const add = (t, k, p = {}) => S.push({ t, k, p });
const RACK = { zoom: .95, x: 0, y: 30 };
add(0.0, 'rackOpen');
add(2.5, 'door');
add(3.0, 'rack', { center: 'empty' });
add(4.5, 'face', { up: 1, open: .8, gaze: [0, 0], brow: -.6 });
add(5.5, 'hot');
add(7.0, 'slip', { n: 2 });
add(8.0, 'masjid');
add(10.0, 'place'); add(10.5, 'eyeBack'); add(11.0, 'door'); add(11.5, 'dome');
add(12.0, 'rack', { center: 'empty' });
add(13.0, 'face', { brow: 1, lids: .35, mouth: 1, gaze: [.3, 0] });
add(14.0, 'slip', { n: 3 });
add(15.0, 'peepEye', { gx: -1 }); add(16.0, 'peepRack', { center: 'red' }); add(17.0, 'feet', { k: 0 }); add(18.0, 'peepEye', { gx: 1 });
const STAKE = ['feet', 'take', 'peepEye', 'peepRack', 'feet', 'take2', 'peepEye', 'peepRack', 'feet', 'peepEye', 'take3', 'peepRack'];
STAKE.forEach((k, n) => add(19.0 + n * .25, k, { k: n, gx: n % 2 ? 1 : -1, center: 'red' }));
add(22.0, 'grab');
add(23.0, 'eyeWide');
add(23.5, 'rack', { center: 'empty', wob: 1 });
add(24.5, 'chase');
add(28.5, 'stop');
add(29.3, 'reveal');
add(31.5, 'sandal');
add(33.0, 'soften');
add(36.0, 'slip', { n: 4 });
add(37.0, 'twoPairs');
add(40.0, 'boyFinds');
add(42.0, 'smallFeet');
add(44.0, 'together');
add(46.0, 'wallEnd');
add(52.0, 'titleEnd');
const DUR = 56.0;
S.forEach((s, n) => s.e = n + 1 < S.length ? S[n + 1].t : DUR);

function drawShot(s, t) {
  const u = t - s.t, d = s.e - s.t, p = s.p;
  let cam = { x: 0, y: 0, zoom: 1, rot: 0 };
  const stampIn = 1 + .06 * (1 - eo(seg(u, 0, .14)));
  const cut = (c) => { cam = { ...cam, ...c }; cam.zoom *= stampIn; pop.begin(cam); };
  switch (s.k) {
    case 'rackOpen': {
      const z = Math.exp(lerp(Math.log(1.8), Math.log(RACK.zoom), eio(seg(u, 0, 1.7))));
      cut({ zoom: z / stampIn, y: RACK.y * seg(u, 0, 1.7) });
      rackWall(cam, t, { stamp: stampAt, center: u > 1.75 ? 'red' : 'empty', dy: 120 * (1 - eo(seg(u, 1.75, 2.0))) });
      if (u > .4) label('FRIDAY 1', cam, u - .4);
      break;
    }
    case 'rack': cut(RACK); rackWall(cam, t, { center: p.center, wob: p.wob ? 1 - seg(u, 0, .8) : 0 }); break;
    case 'door': cut({ zoom: 1 + u * .2 }); doorInsert(); break;
    case 'dome': cut({ zoom: 1 + u * .2 }); domeStar(); break;
    case 'face': cut({ zoom: 1 + u * .06 }); faceCU(p); break;
    case 'hot': { const j = Math.floor(u / .5); cut({ zoom: [1, 1.3, 1.1][j] || 1, x: [0, 120, -80][j] || 0 }); hotFeet(u); break; }
    case 'slip': cut(); slip('FRIDAY', p.n, u); break;
    case 'masjid': cut({ zoom: 1 + .1 * ss(u / d), y: 40 * ss(u / d) }); masjid(); walker(lerp(-700, -180, u / d), 70, .22, { ph: u * 9 }); sh(rectPts(-470, 180, 180, 120), C.wood, 5); for (let k = 0; k < 3; k++) sh(rectPts(-460 + k * 56, 190, 50, 46), C.cubby, 3); break;
    case 'place': cut(); placeShoes(u); break;
    case 'eyeBack': cut(); eyeCU({ gaze: [1, 0], brow: .5, z: 4.2, ex: 42 }); break;
    case 'peepEye': { cut(); eyeCU({ gaze: [p.gx || 0, .2], brow: .8, lids: .3, z: 4.4, ex: 42 }); jali(cam, { hx: 0, hy: 0, hr: 420 }); break; }
    case 'peepRack': { cut({ zoom: .85 }); rackWall(cam, t, { center: p.center }); jali(cam, { hr: 520 }); break; }
    case 'feet': cut(); feetPass(u / d, p.k || 0); break;
    case 'take': case 'take2': case 'take3': cut(); takePair(u / d, [T.blue, T.yellow, C.green][['take', 'take2', 'take3'].indexOf(s.k)]); break;
    case 'grab': { // through the lattice: a small hand enters and takes the red pair
      cut({ zoom: .85 * (1 + .15 * ss(u / d)) }); rackWall(cam, t, { center: u < .7 ? 'red' : 'empty', dy: 0 });
      const hx = lerp(-1200, -60, eo(seg(u, .1, .6))) + (u > .7 ? -900 * ei(seg(u, .7, 1)) : 0);
      if (u > .7) { pop.save(); pop.translate(hx + 60, 140); pop.scale(.9); pair(T.red, 0, 0, 1); pop.restore(); }
      pop.save(); pop.translate(hx, 40); pop.rotate(Math.PI / 2); pop.scale(1.2); sh(rr(-46, 40, 92, 500, 30), C.boySkin, 6); hand({ curl: u > .55 ? .7 : .2, sleeve: false }); pop.restore();
      jali(cam, { hr: 520 }); break;
    }
    case 'eyeWide': cut(); eyeCU({ gaze: [0, 0], up: 1, brow: -.5, z: 4.4, ex: 0 }); break;
    case 'chase': {
      cut({ x: u * 900, y: 80, zoom: .62 }); street(cam, t);
      boyLegs(u * 900 + 300, 420, u, 1); manLegs(u * 900 - 600 + 120 * Math.sin(u * 2), 420, u);
      break;
    }
    case 'stop': cut({ zoom: 1.4, y: 300 }); street(cam, t); pop.save(); pop.translate(0, 420); pair(T.red, 0, 0, 1.3); pop.restore(); for (const sgn of [-1, 1]) sh(rr(sgn * 60 - 16, -60, 32, 370, 14), C.boySkin, 5); break;
    case 'reveal': {
      cut({ zoom: 1.3 + .05 * u, y: 200 }); ground(C.sky);
      sh('M -460 900 L -460 -60 C -460 -560 460 -560 460 -60 L 460 900 Z', C.navy, 8);
      sh(star(0, -300, 90, 45, 8), C.gold, 5);
      boy(0, -120, .9, { gaze: [0, 0], up: .8, open: u < 1 ? .6 : 0, sad: u > 1, sandal: true });
      break;
    }
    case 'sandal': cut({ zoom: 1 + u * .05 }); sandalInsert(u); break;
    case 'soften': {
      cut({ zoom: 1 + .12 * ss(u / d), y: -30 * ss(u / d) }); const k = ss(seg(u, .4, 2.2));
      faceCU({ bg: C.sky, brow: lerp(1, -.6, k), lids: lerp(.35, .2, k), mouth: lerp(1, 0, k), smile: k, gaze: [0, .5] }); break;
    }
    case 'twoPairs': {
      cut({ zoom: 2.3, y: 30 }); ground(C.woodDk); cubby(0, 0, { state: 'both', bow: true });
      return { mask: [u > .45 ? 1 : 0, 1, u > .9 ? 1 : 0, u > 1.35 ? 1 : 0] };
    }
    case 'boyFinds': {
      cut({ zoom: .9 * (1 + .1 * ss(u / d)) }); rackWall(cam, t, { center: 'both', bow: true });
      pop.save(); pop.translate(lerp(-900, -330, eo(seg(u, 0, .8))), -40); pop.scale(.9); boyHead({ gaze: [1, .6], up: seg(u, .8, 1.2), smile: seg(u, 1, 1.5), wide: true }); pop.restore();
      jali(cam, { hr: 560 }); break;
    }
    case 'smallFeet': cut({ zoom: 1.2, y: 260 }); street(cam, t); boyLegs(0, 420, u * .4, 1, true); break;
    case 'together': cut({ x: u * 500, y: 160, zoom: .8 }); street(cam, t); manLegs(u * 500 - 220, 420, u, false); boyLegs(u * 500 + 260, 420, u * 1.2, .9, true); break;
    case 'wallEnd': {
      const z = Math.exp(lerp(Math.log(2.2), Math.log(.34), eio(seg(u, .3, 5.6))));
      cut({ zoom: z, y: RACK.y * (z > 1 ? 0 : 1) }); rackWall(cam, t, { center: 'both', bow: false }); break;
    }
    case 'titleEnd': cut(); title(u); return { mask: [u > .25 ? 1 : 0, 1, u > .5 ? 1 : 0, u > .75 ? 1 : 0] };
    default: cut(); ground(T.white);
  }
  return {};
}
function label(txt, cam, u) { // paper slip, top-left of the frame, printed in place
  const [x, y] = [cam.x - (W / 2 - 60) / cam.zoom, cam.y - (H / 2 - 60) / cam.zoom];
  pop.save(); pop.translate(x, y); pop.scale(1 / cam.zoom); pop.rotate(-.03);
  pop.fill(rectPts(14, 14, 420, 120), T.blue); sh(rectPts(0, 0, 420, 120), T.white, 6);
  pop.text(txt, 210, 62, { size: 84, fill: T.red, outline: 4, read: 'label' });
  pop.restore();
}

function shotAt(t) { let s = S[0]; for (const x of S) if (x.t <= t) s = x; return s; }
window.DUR = DUR;
window.render = (t) => {
  const s = shotAt(t), u = t - s.t;
  const fx = drawShot(s, t) || {};
  const reg = 1 - eo(seg(u, 0, .16));
  const j = (hash(Math.floor(t * 24) * .37) - .5) * 1.2;
  pop.present({ cell: 5.6, off: [[0, 0], [1.2 + 26 * reg, -.8 - 10 * reg], [-1 - 18 * reg, 1 + 22 * reg + j]], offMax: 7 + 24 * reg, mask: fx.mask, age: .1, rough: .1 });
  window.__texts = pop.reads.slice();
};
window.TEXTS = (t) => { window.render(t); return window.__texts; };

// ---------------------------------------------------------------- events for the mix ----
const EV = [];
const ev = (t, type, o = {}) => EV.push({ t: +t.toFixed(3), type, ...o });
for (const s of S) {
  if (['rackOpen', 'titleEnd', 'twoPairs'].includes(s.k)) continue;
  if (s.k === 'slip') { ev(s.t, 'flick', { v: 1.1 }); ev(s.t + .3, 'stamp', { v: .8 }); continue; }
  ev(s.t, s.t >= 19 && s.t < 22 ? 'snap' : 'stamp', { v: s.t >= 10 && s.t < 12 ? .7 : 1 });
}
ORDER.forEach(([i, j], n) => { if (n < 30 || n % 4 === 0) ev(stampAt(i, j), 'copy', { v: n < 8 ? .8 : .45, pan: clamp(i / 6, -1, 1) * .6 }); });
ev(1.8, 'drop'); ev(10.15, 'drop'); ev(.4, 'stamp', { v: .7 });
ev(5.5, 'sizzle', { d: 1.5 });
for (let n = 0; n < 6; n++) ev(5.5 + n * .28, 'sock');
ev(8.0, 'pull', { d: 2 });
ev(22.6, 'grab');
for (let n = 0; n < 16; n++) ev(24.5 + n * .2 + .05, n % 2 ? 'flop' : 'sock');
ev(29.3, 'flick', { v: 1.3 });
[0, .45, .9, 1.35].forEach((dd, k) => ev(37 + dd, 'plate', { k }));
ev(46.3, 'pull', { d: 5.3 });
for (let n = 0; n < 8; n++) ev(44 + n * .25, n % 2 ? 'flop' : 'tap');
[0, .25, .5, .75].forEach((dd, k) => ev(52 + dd, 'plate', { k }));
window.EV = EV;
window.READY = true;
