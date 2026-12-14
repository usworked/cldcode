// FORTRESS — painted plates. Each plate is a flat, value-planned illustration (1920 x 1080 units)
// converted into palette-knife strokes by paintRef. Night palette: cobalt + umber, candle amber, one red.
import { Ref, paintRef } from './engine/plate.js';
import { KNIFE, DAB } from './engine/impasto.js';

export const W = 1920, H = 1080;
const P = pts => c => { c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); c.closePath(); };
const E = (x, y, rx, ry, rot = 0) => c => c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
const RR = (x, y, w, h, r) => c => c.roundRect(x, y, w, h, r);
const lin = (x0, y0, x1, y1, st) => c => { const g = c.createLinearGradient(x0, y0, x1, y1); st.forEach(([o, k]) => g.addColorStop(o, k)); return g; };
const rad = (x, y, r0, r1, st) => c => { const g = c.createRadialGradient(x, y, r0, x, y, r1); st.forEach(([o, k]) => g.addColorStop(o, k)); return g; };
const glow = (R, x, y, r, col) => R.tint(E(x, y, r, r), rad(x, y, 2, r, [[0, col], [1, col.replace(/[\d.]+\)$/, '0)')]]));
const PATH = f => c => f(c);

export const RED = '#d4202c', GOLD = '#e8b84a', SKY = '#141c34';
const SKIN = '#7a4a32', SKINL = '#a8704a', SKINH = '#d89a68', HER = '#b07850', HERL = '#dca07a';

// ---------- figure helpers ----------
function standing(R, x, y, h, col, o = {}) {      // x = centre, y = feet, h = height
  const s = h / 100, g = o.group || 'fig' + x;
  // legs / gown
  if (o.gown) R.fill(PATH(c => { c.moveTo(x - 9 * s, y - 62 * s); c.bezierCurveTo(x - 12 * s, y - 40 * s, x - 22 * s, y - 10 * s, x - 30 * s, y); c.lineTo(x + 34 * s, y); c.bezierCurveTo(x + 24 * s, y - 14 * s, x + 12 * s, y - 40 * s, x + 9 * s, y - 62 * s); c.closePath(); }), col, { dir: 90, group: g, maxR: 10 * s, detail: .9 });
  else { R.fill(P([[x - 11 * s, y - 50 * s], [x - 1 * s, y - 50 * s], [x - 3 * s, y], [x - 12 * s, y]]), col, { dir: 90, group: g, maxR: 8 * s }); R.fill(P([[x + 1 * s, y - 50 * s], [x + 11 * s, y - 50 * s], [x + 12 * s, y], [x + 3 * s, y]]), col, { dir: 90, group: g, maxR: 8 * s }); }
  // torso
  const sh = o.gown ? 10 : 15;
  R.fill(PATH(c => { c.moveTo(x - sh * s, y - 84 * s); c.quadraticCurveTo(x, y - 87 * s, x + sh * s, y - 84 * s); c.lineTo(x + (o.gown ? 8 : 12) * s, y - 48 * s); c.lineTo(x - (o.gown ? 8 : 12) * s, y - 48 * s); c.closePath(); }), col, { dir: 90, group: g, maxR: 8 * s });
  // arms
  R.fill(P([[x - sh * s, y - 84 * s], [x - (sh - 5) * s, y - 84 * s], [x - (sh - 2) * s, y - 50 * s], [x - (sh + 3) * s, y - 50 * s]]), col, { dir: 90, group: g, maxR: 5 * s });
  R.fill(P([[x + (sh - 5) * s, y - 84 * s], [x + sh * s, y - 84 * s], [x + (sh + 3) * s, y - 50 * s], [x + (sh - 2) * s, y - 50 * s]]), col, { dir: 90, group: g, maxR: 5 * s });
  // neck + head
  R.fill(P([[x - 3 * s, y - 90 * s], [x + 3 * s, y - 90 * s], [x + 3.5 * s, y - 84 * s], [x - 3.5 * s, y - 84 * s]]), o.skin || col, { dir: 90, group: g, maxR: 3 * s });
  R.fill(E(x, y - 94 * s, 6 * s, 7.5 * s), o.skin || col, { dir: 90, group: g, maxR: 4 * s });
  if (o.bun) R.fill(E(x, y - 103 * s, 5 * s, 4 * s), '#0e0a0c', { dir: 0, group: g, maxR: 3 * s });
  if (o.rim) R.tint(P([[x - 40 * s, y - 110 * s], [x - 40 * s + o.rim * 6 * s, y - 110 * s], [x - 40 * s + o.rim * 6 * s, y], [x - 40 * s, y]]), 'rgba(0,0,0,0)');
}
function seated(R, x, y, s, col, skin) {          // y = table line, s scale
  R.fill(PATH(c => { c.moveTo(x - 30 * s, y); c.lineTo(x - 26 * s, y - 50 * s); c.quadraticCurveTo(x, y - 58 * s, x + 26 * s, y - 50 * s); c.lineTo(x + 30 * s, y); c.closePath(); }), col, { dir: 90, maxR: 10 * s });
  R.fill(P([[x - 5 * s, y - 64 * s], [x + 5 * s, y - 64 * s], [x + 5 * s, y - 52 * s], [x - 5 * s, y - 52 * s]]), skin, { dir: 90, maxR: 4 * s });
  R.fill(E(x, y - 72 * s, 10 * s, 12.5 * s), skin, { dir: 90, maxR: 5 * s });
}
function hand(R, x, y, s, ang, skin, light) {     // a closed hand reaching along ang (radians)
  const ca = Math.cos(ang), sa = Math.sin(ang), T = (u, v) => [x + ca * u * s - sa * v * s, y + sa * u * s + ca * v * s];
  R.fill(P([T(-240, -34), T(0, -40), T(30, -46), T(70, -40), T(84, -14), T(80, 24), T(50, 40), T(0, 36), T(-240, 30)]), skin, { dir: ang * 57.3, maxR: 10 * s });
  for (let k = 0; k < 4; k++) R.fill(P([T(70, -36 + k * 18), T(98, -32 + k * 17), T(100, -20 + k * 17), T(72, -22 + k * 18)]), light, { dir: ang * 57.3, maxR: 4 * s });
  R.fill(P([T(-240, -44), T(-120, -46), T(-120, 40), T(-240, 40)]), '#141016', { dir: ang * 57.3, maxR: 10 * s });   // sleeve
}

// ---------- plates ----------
const D = {};
D.street = R => {
  R.fill(P([[0, 0], [W, 0], [W, 560], [0, 560]]), lin(0, 0, 0, 560, [[0, '#0a0e1e'], [1, '#26304e']]), { dir: 0, maxR: 40, detail: 2 });
  [[0, 160, 300], [300, 240, 260], [560, 120, 220], [780, 280, 200]].forEach(([x, y, w], i) => R.fill(P([[x, y], [x + w, y], [x + w, 560], [x, 560]]), ['#1a1e30', '#222438', '#181c2c', '#20223a'][i], { dir: 90, maxR: 30 }));
  [[60, 220], [140, 300], [380, 300], [620, 200], [680, 330], [860, 360]].forEach(([x, y], i) => R.fill(RR(x, y, 34, 50, 2), i % 2 ? '#e0a050' : '#3a3450', { dir: 90, maxR: 10 }));
  // brick wall + club door on the right
  R.fill(P([[1000, 60], [W, 0], [W, 760], [1000, 640]]), lin(1000, 0, W, 0, [[0, '#3a2224'], [1, '#5a2e28']]), { dir: 0, maxR: 30, detail: 1.5 });
  for (let r = 0; r < 14; r++) R.tint(P([[1000, 90 + r * 44], [W, 40 + r * 52], [W, 44 + r * 52], [1000, 93 + r * 44]]), 'rgba(20,10,12,.6)');
  R.fill(P([[1380, 300], [1560, 290], [1560, 690], [1380, 660]]), '#0c0a10', { dir: 90, maxR: 14 });           // door
  R.fill(RR(1330, 180, 280, 80, 8), '#2a1e30', { dir: 0, maxR: 10 });                                              // neon box (tubes drawn live)
  // lamp on the left
  R.fill(P([[300, 120], [312, 120], [316, 700], [296, 700]]), '#0c0c14', { dir: 90, maxR: 6 });
  R.fill(E(306, 118, 30, 16), '#ffd690', { dir: 0, maxR: 8 });
  glow(R, 306, 130, 420, 'rgba(255,190,110,.42)');
  // wet asphalt with reflections
  R.fill(P([[0, 560], [1000, 640], [W, 760], [W, H], [0, H]]), lin(0, 560, 0, H, [[0, '#2a2e44'], [1, '#0e1018']]), { dir: 0, fallback: 0, maxR: 36, detail: 1.6 });
  for (let k = 0; k < 18; k++) R.fill(RR(276 + Math.sin(k * 3.1) * 20, 720 + k * 20, 60 - k * 2, 8, 3), k % 3 ? '#c89058' : '#f0c080', { dir: 0, maxR: 5 });
  for (let k = 0; k < 12; k++) R.fill(RR(1400 + Math.sin(k * 2.3) * 30, 800 + k * 22, 140 - k * 7, 7, 3), k % 2 ? '#a02a40' : '#d04060', { dir: 0, maxR: 5 });
};
D.boots = R => {
  R.fill(P([[0, 0], [W, 0], [W, 560], [0, 620]]), lin(0, 0, 0, 600, [[0, '#0a0c18'], [1, '#2a2a40']]), { dir: 0, maxR: 40, detail: 2 });
  glow(R, 1500, 300, 600, 'rgba(255,180,100,.3)');
  R.fill(P([[0, 620], [W, 560], [W, H], [0, H]]), lin(0, 560, 0, H, [[0, '#3a3a50'], [.4, '#1c1c2a'], [1, '#0c0c14']]), { dir: 0, fallback: 0, maxR: 36, detail: 1.5 });
  R.fill(E(980, 920, 640, 70), '#40425e', { dir: 0, maxR: 20 });   // puddle
  for (let k = 0; k < 10; k++) R.fill(RR(1350 + k * 8, 880 + k * 12, 200 - k * 14, 6, 3), '#e0a060', { dir: 0, maxR: 4 });
  // jeans + boot
  R.fill(P([[620, 0], [1100, 0], [1080, 520], [640, 540]]), lin(620, 0, 1100, 0, [[0, '#121a2c'], [.6, '#24304c'], [1, '#101626']]), { dir: 90, maxR: 24 });
  R.fill(PATH(c => { c.moveTo(600, 500); c.lineTo(1100, 480); c.lineTo(1120, 640); c.bezierCurveTo(1300, 650, 1460, 690, 1490, 780); c.lineTo(1500, 850); c.lineTo(560, 860); c.lineTo(570, 700); c.closePath(); }), lin(0, 480, 0, 860, [[0, '#a8783e'], [.5, '#8a5c2a'], [1, '#5a3a1c']]), { dir: 10, fallback: 10, maxR: 18, detail: .8 });
  R.fill(P([[560, 840], [1500, 830], [1510, 890], [550, 895]]), '#2a1a10', { dir: 0, maxR: 8 });                  // sole
  R.fill(P([[600, 500], [1100, 480], [1104, 530], [600, 550]]), '#5a3a1c', { dir: 0, maxR: 8 });                    // collar
  for (let k = 0; k < 6; k++) R.fill(E(1150 + k * 40, 600 + k * 18, 9, 6), GOLD, { dir: 0, maxR: 3 });          // eyelets
  R.fill(E(1360, 735, 36, 22, -.2), RED, { dir: 0, maxR: 6, group: 'drop' });                                      // the red
  R.fill(E(1320, 760, 14, 10), RED, { dir: 0, maxR: 4, group: 'drop2' });
};
D.shadow = R => {
  R.fill(P([[0, 0], [W, 0], [W, 820], [0, 820]]), rad(1500, 200, 20, 1500, [[0, '#d8a060'], [.4, '#8a5a3a'], [1, '#2a1a1c']]), { dir: 90, fallback: 90, maxR: 40, detail: 1.6 });
  R.fill(P([[0, 820], [W, 820], [W, H], [0, H]]), '#18121a', { dir: 0, maxR: 30 });
  standing(R, 760, 820, 720, '#1a1018', { group: 'shad' });
  R.fill(P([[600, 820], [930, 820], [1400, H], [200, H]]), 'rgba(14,10,16,1)', { dir: 0, maxR: 14 });
};
const clubPlate = on => R => {
  R.fill(P([[0, 0], [W, 0], [W, H], [0, H]]), lin(0, 0, W, H, [[0, '#4a2626'], [1, '#2a1416']]), { dir: 0, maxR: 40 });
  for (let r = 0; r < 12; r++) R.tint(P([[0, 40 + r * 92], [W, 40 + r * 92], [W, 46 + r * 92], [0, 46 + r * 92]]), 'rgba(18,8,10,.6)');
  R.fill(RR(300, 300, 1320, 420, 30), '#1c1220', { dir: 0, maxR: 20 });
  R.text('CLUB', 960, 640, '700 330px serif', on ? '#ff4a7a' : '#4a3040', { maxR: 6, dir: 0 });
  if (on) glow(R, 960, 520, 900, 'rgba(255,60,120,.35)');
};
D.clubOn = clubPlate(true); D.clubOff = clubPlate(false);
D.table = R => {   // top-down: a table, hands passing things out
  R.fill(P([[0, 0], [W, 0], [W, H], [0, H]]), lin(0, 0, W, H, [[0, '#4a2a1a'], [.5, '#6a3e24'], [1, '#3a2014']]), { dir: 0, fallback: 0, maxR: 40, detail: 1.4 });
  for (let k = 0; k < 9; k++) R.tint(P([[0, 60 + k * 120], [W, 80 + k * 118], [W, 84 + k * 118], [0, 64 + k * 120]]), 'rgba(30,14,8,.5)');
  glow(R, 960, 500, 800, 'rgba(255,200,130,.35)');
  R.fill(P([[260, 180], [760, 160], [780, 520], [270, 540]]), '#a8865a', { dir: 0, maxR: 16 });                     // TV box
  R.fill(P([[330, 240], [700, 226], [712, 450], [340, 462]]), '#101420', { dir: 0, maxR: 10 });
  R.text('52"', 520, 380, '700 90px serif', '#e8d8b0', { maxR: 4 });
  R.fill(RR(1240, 260, 300, 170, 40), '#14141a', { dir: 0, maxR: 10 });                                             // car fob
  R.fill(E(1390, 345, 46, 46), '#c8ccd8', { dir: 0, maxR: 6 });
  R.fill(PATH(c => { c.arc(1100, 700, 70, 0, 6.3); }), GOLD, { dir: 0, maxR: 6 });                                  // key ring
  R.fill(P([[1160, 690], [1420, 680], [1420, 720], [1160, 716]]), GOLD, { dir: 0, maxR: 5 });
  R.fill(P([[1360, 716], [1380, 716], [1380, 760], [1360, 760]]), GOLD, { dir: 0, maxR: 4 });
  hand(R, 1060, 820, 1.4, -1.2, SKIN, SKINL);
  hand(R, 1600, 260, 1.1, 2.6, SKINL, SKINH);
  hand(R, 380, 680, 1.1, -.3, '#8a5a3e', '#b07a54');
};
D.door = R => {
  R.fill(P([[0, 0], [W, 0], [W, H], [0, H]]), '#0c0a10', { dir: 90, maxR: 40 });
  R.fill(P([[700, 60], [1220, 60], [1220, 1000], [700, 1000]]), rad(960, 300, 30, 900, [[0, '#f6c880'], [.5, '#c8783a'], [1, '#5a2a1a']]), { dir: 90, maxR: 30 });
  R.fill(P([[600, 1000], [1320, 1000], [W, H], [0, H]]), lin(0, 1000, 0, H, [[0, '#6a3a22'], [1, '#1a0e0c']]), { dir: 0, maxR: 20 });
  standing(R, 960, 1000, 780, '#08060a', { gown: true, bun: true, group: 'her' });
  R.fill(E(944, 290, 6, 3), '#f0d090', { maxR: 2, group: 'eye1' }); R.fill(E(976, 290, 6, 3), '#f0d090', { maxR: 2, group: 'eye2' });
  R.fill(E(918, 318, 4, 8), GOLD, { maxR: 2 }); R.fill(E(1002, 318, 4, 8), GOLD, { maxR: 2 });
};
D.coupe = R => {
  R.fill(P([[0, 0], [W, 0], [W, 600], [0, 600]]), lin(0, 0, 0, 600, [[0, '#080a16'], [1, '#2a2e4a']]), { dir: 0, maxR: 40, detail: 2 });
  glow(R, 1500, 120, 700, 'rgba(255,190,110,.35)');
  R.fill(P([[0, 600], [W, 600], [W, H], [0, H]]), lin(0, 600, 0, H, [[0, '#30324a'], [1, '#0c0c16']]), { dir: 0, fallback: 0, maxR: 36 });
  R.fill(PATH(c => { c.moveTo(260, 760); c.lineTo(300, 640); c.bezierCurveTo(500, 600, 640, 590, 760, 500); c.bezierCurveTo(900, 420, 1200, 420, 1340, 510); c.bezierCurveTo(1500, 560, 1640, 580, 1680, 640); c.lineTo(1700, 760); c.closePath(); }), lin(0, 420, 0, 760, [[0, '#3a3e52'], [.3, '#16161e'], [1, '#08080c']]), { dir: 0, fallback: 0, maxR: 14, detail: .8 });
  R.fill(PATH(c => { c.moveTo(800, 510); c.bezierCurveTo(920, 450, 1160, 450, 1280, 515); c.lineTo(800, 520); c.closePath(); }), '#4a5270', { dir: 0, maxR: 8 });
  R.fill(RR(300, 620, 1380, 10, 4), '#c8ccd8', { dir: 0, maxR: 4 });    // chrome line
  R.fill(E(520, 770, 108, 108), '#0a0a0e', { maxR: 10 }); R.fill(E(520, 770, 56, 56), '#9aa0b0', { maxR: 6 });
  R.fill(E(1420, 770, 108, 108), '#0a0a0e', { maxR: 10 }); R.fill(E(1420, 770, 56, 56), '#9aa0b0', { maxR: 6 });
  R.fill(E(1660, 660, 30, 14), '#ffe8b0', { maxR: 4 }); R.fill(E(290, 668, 22, 12), RED, { maxR: 4 });
  for (let k = 0; k < 9; k++) R.fill(RR(400 + k * 6, 900 + k * 16, 1200 - k * 120, 6, 3), '#5a6080', { dir: 0, maxR: 4 });
};
D.villa = R => {
  R.fill(P([[0, 0], [W, 0], [W, 640], [0, 640]]), lin(0, 0, 0, 640, [[0, '#0a1030'], [1, '#2a3a6a']]), { dir: 0, maxR: 40, detail: 2 });
  R.fill(E(1580, 160, 56, 56), '#f0e8d0', { maxR: 8 }); glow(R, 1580, 160, 240, 'rgba(240,230,200,.25)');
  R.fill(P([[200, 380], [960, 220], [1720, 380]]), '#7a3424', { dir: 0, maxR: 14 });                                 // roof
  R.fill(P([[260, 380], [1660, 380], [1660, 860], [260, 860]]), lin(0, 380, 0, 860, [[0, '#d8d0c0'], [1, '#a89a8a']]), { dir: 90, maxR: 30 });
  for (let k = 0; k < 6; k++) { const x = 330 + k * 222; R.fill(PATH(c => { c.moveTo(x, 860); c.lineTo(x, 620); c.arc(x + 80, 620, 80, Math.PI, 0); c.lineTo(x + 160, 860); c.closePath(); }), rad(x + 80, 700, 10, 200, [[0, '#ffd080'], [1, '#c06a2a']]), { dir: 90, maxR: 14 }); }
  for (let k = 0; k < 5; k++) R.fill(RR(380 + k * 260, 450, 70, 100, 30), '#f0b060', { dir: 90, maxR: 8 });
  R.fill(P([[0, 860], [W, 860], [W, H], [0, H]]), lin(0, 860, 0, H, [[0, '#3a3a40'], [1, '#14141a']]), { dir: 0, maxR: 30 });
  R.fill(P([[90, 900], [110, 900], [130, 300], [116, 300]]), '#0e0e14', { dir: 90, maxR: 6 });                       // palm
  for (let k = 0; k < 7; k++) { const a = -2.8 + k * .45; R.fill(P([[123, 300], [123 + Math.cos(a) * 240, 300 + Math.sin(a) * 120 + 40], [123 + Math.cos(a) * 200, 300 + Math.sin(a) * 120 + 70]]), '#0e1014', { dir: a * 57, maxR: 6 }); }
};
const hallPlate = (stand) => R => {
  R.fill(P([[0, 0], [W, 0], [W, H], [0, H]]), rad(960, 360, 40, 1300, [[0, '#7a4a2a'], [.5, '#3a2218'], [1, '#100a0c']]), { dir: 90, maxR: 40, detail: 1.6 });
  for (let k = 0; k < 3; k++) { const x = 560 + k * 300; R.fill(PATH(c => { c.moveTo(x, 520); c.lineTo(x, 300); c.arc(x + 100, 300, 100, Math.PI, 0); c.lineTo(x + 200, 520); c.closePath(); }), '#1a2240', { dir: 90, maxR: 14 }); }
  // table in perspective
  R.fill(P([[820, 520], [1100, 520], [1500, H], [420, H]]), lin(0, 520, 0, H, [[0, '#8a5a34'], [1, '#2a160e']]), { dir: 90, maxR: 26 });
  R.fill(P([[818, 520], [1102, 520], [1106, 530], [814, 530]]), '#f0d0a0', { maxR: 3 });
  // head chair
  R.fill(PATH(c => { c.moveTo(880, 520); c.lineTo(880, 300); c.quadraticCurveTo(960, 240, 1040, 300); c.lineTo(1040, 520); c.closePath(); }), '#3a0e14', { dir: 90, maxR: 10, group: 'throne' });
  const sideL = [[700, 600, .9], [560, 760, 1.25], [360, 960, 1.7]], sideR = [[1220, 600, .9], [1360, 760, 1.25], [1560, 960, 1.7]];
  const suits = ['#141418', '#1a1820', '#16141a'];
  if (!stand) {
    seated(R, 960, 520, 1.5, '#121016', SKIN);                                            // him at the head
    R.fill(P([[946, 470], [974, 470], [966, 500], [954, 500]]), GOLD, { maxR: 3 });         // chain
    sideL.forEach(([x, y, s], i) => seated(R, x, y, s * 1.2, suits[i], ['#6a4430', '#b08060', '#4a3022'][i]));
    sideR.forEach(([x, y, s], i) => seated(R, x, y, s * 1.2, suits[2 - i], ['#a07050', '#5a3828', '#8a5a40'][i]));
  } else {
    seated(R, 960, 520, 1.45, '#0a080c', HER);                                            // HER at the head
    R.fill(E(960, 418, 12, 9), '#0a080c', { maxR: 3 });                                    // bun
    R.fill(E(946, 450, 3, 6), GOLD, { maxR: 2 }); R.fill(E(974, 450, 3, 6), GOLD, { maxR: 2 });
    standing(R, 1110, 560, 300, '#121016', { skin: SKIN, group: 'him' });                  // him, standing aside
    sideL.forEach(([x, y, s], i) => standing(R, x - 30, y + 40, 330 * s, suits[i], { skin: ['#6a4430', '#b08060', '#4a3022'][i], group: 'bl' + i }));
    sideR.forEach(([x, y, s], i) => standing(R, x + 30, y + 40, 330 * s, suits[2 - i], { skin: ['#a07050', '#5a3828', '#8a5a40'][i], group: 'br' + i }));
  }
  for (const [x, y] of [[880, 600], [1040, 600], [800, 760], [1120, 760], [700, 960], [1220, 960]]) {
    R.fill(RR(x - 7, y - 60, 14, 60, 3), '#f0e6d0', { dir: 90, maxR: 3 });
  }
};
D.hall = hallPlate(false); D.throne = hallPlate(true);
D.glasses = R => {
  R.fill(P([[0, 0], [W, 0], [W, H], [0, H]]), '#140c0e', { dir: 0, maxR: 40 });
  [[300, 300, 140], [1500, 250, 180], [800, 180, 90], [1200, 860, 120], [200, 860, 110]].forEach(([x, y, r]) => R.fill(E(x, y, r, r), 'rgba(240,160,70,.5)', { maxR: 30, dir: 0 }));
  const gl = (x, a) => { const ca = Math.cos(a), sa = Math.sin(a), T = (u, v) => [x + ca * u - sa * v, 620 + sa * u + ca * v];
    R.fill(PATH(c => { const p = [T(-110, -260), T(110, -260), T(90, -60), T(14, 20), T(14, 280), T(110, 320), T(-110, 320), T(-14, 280), T(-14, 20), T(-90, -60)]; c.moveTo(...p[0]); p.slice(1).forEach(q => c.lineTo(...q)); c.closePath(); }), 'rgba(200,210,230,.35)', { dir: 90 + a * 57, maxR: 8 });
    R.fill(PATH(c => { const p = [T(-100, -150), T(100, -150), T(88, -64), T(14, 10), T(-14, 10), T(-88, -64)]; c.moveTo(...p[0]); p.slice(1).forEach(q => c.lineTo(...q)); c.closePath(); }), '#8a0e1c', { dir: 0, maxR: 8 });
    R.fill(P([T(-110, -262), T(-96, -262), T(-80, -80), T(-90, -80)]), '#f0f0ff', { maxR: 3 }); };
  gl(560, .22); gl(860, .08); gl(1080, -.08); gl(1380, -.22);
  glow(R, 970, 360, 120, 'rgba(255,240,200,.8)');
};
D.him = R => {
  R.fill(P([[0, 0], [W, 0], [W, H], [0, H]]), rad(500, 400, 20, 1300, [[0, '#6a3a22'], [.6, '#24161a'], [1, '#0a080c']]), { dir: 90, maxR: 40 });
  R.fill(PATH(c => { c.moveTo(480, H); c.bezierCurveTo(520, 820, 700, 760, 960, 750); c.bezierCurveTo(1220, 760, 1400, 820, 1440, H); c.closePath(); }), '#0e0c12', { dir: 90, maxR: 20 });
  R.fill(P([[870, 640], [1050, 640], [1070, 790], [960, 830], [850, 790]]), SKIN, { dir: 90, maxR: 10 });
  R.fill(PATH(c => c.ellipse(960, 460, 170, 215, 0, 0, 6.3)), lin(790, 0, 1130, 0, [[0, SKINH], [.4, SKIN], [1, '#2a160e']]), { dir: 90, maxR: 10, detail: .7 });
  R.fill(PATH(c => { c.moveTo(790, 420); c.bezierCurveTo(800, 220, 1120, 220, 1130, 420); c.bezierCurveTo(1100, 300, 820, 300, 790, 420); }), '#0e0a0a', { dir: 0, maxR: 6 });  // hairline
  R.fill(PATH(c => { c.moveTo(800, 470); c.bezierCurveTo(800, 640, 880, 690, 960, 690); c.bezierCurveTo(1040, 690, 1120, 640, 1120, 470); c.lineTo(1090, 480); c.bezierCurveTo(1080, 560, 1040, 570, 960, 560); c.bezierCurveTo(880, 570, 840, 560, 830, 480); c.closePath(); }), '#120c0a', { dir: 90, maxR: 5 });  // beard
  R.fill(PATH(c => { c.moveTo(900, 575); c.quadraticCurveTo(960, 545, 1020, 575); c.lineTo(1016, 586); c.quadraticCurveTo(960, 565, 904, 586); c.closePath(); }), '#120c0a', { dir: 0, maxR: 3 });   // moustache
  for (const x of [895, 1025]) { R.fill(E(x, 450, 34, 13), '#f0e0c8', { maxR: 3, group: 'w' + x }); R.fill(E(x, 450, 12, 12), '#140c08', { maxR: 2, group: 'p' + x }); R.fill(P([[x - 44, 412], [x + 40, 404], [x + 40, 414], [x - 44, 422]]), '#140c0a', { maxR: 3 }); }
  R.fill(P([[950, 470], [975, 470], [990, 545], [935, 545]]), '#5a3424', { maxR: 4 });
  R.fill(PATH(c => { c.moveTo(915, 600); c.quadraticCurveTo(960, 612, 1005, 600); c.quadraticCurveTo(960, 625, 915, 600); }), '#5a2a22', { maxR: 3 });
  for (let k = 0; k < 14; k++) { const a = .4 + k * .17; R.fill(E(960 - Math.cos(a) * 160, 760 + Math.sin(a) * 90, 14, 10), GOLD, { maxR: 3, group: 'ch' + k }); }
};
D.heels = R => {
  for (let i = 0; i < 12; i++) for (let j = 0; j < 7; j++) { const x0 = i * 180 - 60, y0 = 300 + j * 120; R.fill(P([[x0, y0], [x0 + 180, y0], [x0 + 180, y0 + 120], [x0, y0 + 120]]), (i + j) % 2 ? '#e8dcc8' : '#1a1418', { dir: 0, maxR: 26 }); }
  R.fill(P([[0, 0], [W, 0], [W, 300], [0, 300]]), lin(0, 0, 0, 300, [[0, '#0a080c'], [1, '#2a1a1a']]), { dir: 0, maxR: 30 });
  R.fill(PATH(c => { c.moveTo(500, 0); c.bezierCurveTo(560, 200, 560, 380, 520, 560); c.lineTo(1500, 600); c.bezierCurveTo(1440, 400, 1400, 200, 1440, 0); c.closePath(); }), lin(500, 0, 1440, 0, [[0, '#0a080c'], [.5, '#2a2430'], [1, '#08060a']]), { dir: 80, maxR: 20 });   // gown hem
  R.fill(P([[1180, 380], [1290, 380], [1300, 640], [1200, 660]]), HER, { dir: 90, maxR: 8 });                       // ankle
  R.fill(PATH(c => { c.moveTo(520, 860); c.bezierCurveTo(600, 800, 760, 790, 900, 760); c.bezierCurveTo(1040, 730, 1150, 640, 1190, 600); c.lineTo(1300, 620); c.bezierCurveTo(1340, 640, 1350, 700, 1330, 740); c.lineTo(1300, 760); c.bezierCurveTo(1140, 790, 900, 860, 640, 880); c.closePath(); }), '#0a080c', { dir: 10, maxR: 8, group: 'shoe' });
  R.fill(PATH(c => { c.moveTo(640, 880); c.bezierCurveTo(900, 870, 1140, 800, 1300, 760); c.lineTo(1304, 778); c.bezierCurveTo(1140, 822, 900, 892, 640, 900); c.closePath(); }), RED, { dir: 0, maxR: 4, group: 'sole' });
  R.fill(P([[1270, 760], [1300, 756], [1296, 960], [1284, 960]]), '#0a080c', { dir: 90, maxR: 4, group: 'heel' });
  R.fill(PATH(c => { c.moveTo(560, 850); c.bezierCurveTo(700, 800, 880, 790, 1000, 770); }), 'rgba(0,0,0,0)', {});
  R.tint(PATH(c => { c.moveTo(600, 840); c.bezierCurveTo(760, 800, 940, 770, 1100, 700); c.lineTo(1104, 712); c.bezierCurveTo(940, 786, 760, 816, 604, 852); c.closePath(); }), 'rgba(200,190,220,.5)');
};
D.gown = R => {
  R.fill(P([[0, 0], [W, 0], [W, H], [0, H]]), '#100a0c', { dir: 90, maxR: 40 });
  R.fill(PATH(c => { c.moveTo(560, H); c.lineTo(560, 380); c.arc(960, 380, 400, Math.PI, 0); c.lineTo(1360, H); c.closePath(); }), rad(960, 500, 40, 700, [[0, '#f8d498'], [.5, '#d0803e'], [1, '#6a2e1c']]), { dir: 90, maxR: 30 });
  standing(R, 960, 1060, 900, '#060408', { gown: true, bun: true, skin: '#3a2218', group: 'her' });
  R.fill(PATH(c => { c.moveTo(960 - 81, 304); c.bezierCurveTo(800, 360, 820, 520, 880, 600); c.lineTo(950, 600); c.closePath(); }), '#060408', { dir: 80, maxR: 6, group: 'her' });  // sculpted shoulder
  R.fill(E(905, 220, 4, 10), GOLD, { maxR: 2 }); R.fill(E(1015, 220, 4, 10), GOLD, { maxR: 2 });
};
D.faces = R => {
  R.fill(P([[0, 0], [W, 0], [W, H], [0, H]]), lin(0, 0, W, 0, [[0, '#d88a44'], [.3, '#4a2618'], [1, '#0c080a']]), { dir: 90, maxR: 40 });
  const prof = (x, y, s, skin, lit) => {
    R.fill(PATH(c => { c.moveTo(x + 60 * s, y - 120 * s); c.bezierCurveTo(x - 10 * s, y - 130 * s, x - 50 * s, y - 80 * s, x - 52 * s, y - 30 * s); c.lineTo(x - 72 * s, y + 8 * s); c.lineTo(x - 54 * s, y + 18 * s); c.lineTo(x - 58 * s, y + 38 * s); c.lineTo(x - 50 * s, y + 52 * s); c.bezierCurveTo(x - 50 * s, y + 80 * s, x - 20 * s, y + 96 * s, x + 20 * s, y + 92 * s); c.lineTo(x + 30 * s, y + 160 * s); c.lineTo(x + 120 * s, y + 160 * s); c.bezierCurveTo(x + 110 * s, y + 40 * s, x + 130 * s, y - 100 * s, x + 60 * s, y - 120 * s); c.closePath(); }), lin(x - 70 * s, 0, x + 120 * s, 0, [[0, lit], [.25, skin], [1, '#0c0808']]), { dir: 90, maxR: 8 * s, detail: .7 });
    R.fill(PATH(c => { c.moveTo(x + 60 * s, y - 122 * s); c.bezierCurveTo(x - 10 * s, y - 132 * s, x - 46 * s, y - 90 * s, x - 44 * s, y - 64 * s); c.bezierCurveTo(x, y - 90 * s, x + 80 * s, y - 70 * s, x + 110 * s, y - 40 * s); c.bezierCurveTo(x + 130 * s, y - 90 * s, x + 100 * s, y - 120 * s, x + 60 * s, y - 122 * s); }), '#0c0808', { dir: 0, maxR: 6 * s });
    R.fill(E(x - 30 * s, y - 24 * s, 7 * s, 4 * s), '#f0e0c8', { maxR: 2 * s });
    R.fill(P([[x - 40 * s, y + 150 * s], [x + 200 * s, y + 150 * s], [x + 260 * s, H], [x - 140 * s, H]]), '#0e0c12', { dir: 90, maxR: 14 * s });
    R.fill(P([[x - 10 * s, y + 150 * s], [x + 30 * s, y + 150 * s], [x + 10 * s, y + 250 * s]]), '#e8e0d0', { maxR: 4 * s });
  };
  prof(1500, 360, 2.1, '#5a3828', '#c08a5a'); prof(960, 430, 2.0, '#8a5a40', '#e0a070'); prof(420, 500, 1.9, '#4a2e20', '#b07a50');
};
D.eyes = R => {
  R.fill(P([[0, 0], [W, 0], [W, H], [0, H]]), lin(0, 0, W, 0, [[0, HERL], [.5, HER], [1, '#4a2818']]), { dir: 0, maxR: 40, detail: 1.2 });
  R.fill(P([[0, 0], [W, 0], [W, 200], [0, 260]]), '#0a0608', { dir: 0, maxR: 20 });               // hair line
  for (const [x, f] of [[620, 1], [1300, -1]]) {
    R.fill(PATH(c => { c.moveTo(x - 260, 360); c.bezierCurveTo(x - 160, 300, x + 40, 260, x + 220, 340); c.lineTo(x + 230, 346); c.bezierCurveTo(x + 40, 290, x - 160, 320, x - 260, 380); c.closePath(); }), '#1a0e0c', { dir: 0, maxR: 6 });   // brow
    R.fill(PATH(c => { c.moveTo(x - 240, 560); c.bezierCurveTo(x - 120, 400, x + 160, 400, x + 260, 520); c.bezierCurveTo(x + 160, 640, x - 120, 650, x - 240, 560); }), '#f4ece0', { dir: 0, maxR: 8 });
    R.fill(E(x + 10, 530, 105, 105), '#3a2210', { maxR: 6, group: 'iris' + x }); R.fill(E(x + 10, 530, 52, 52), '#060404', { maxR: 4, group: 'pup' + x });
    R.fill(E(x + 46, 494, 18, 14), '#fff4e0', { maxR: 3, group: 'hl' + x });
    R.fill(PATH(c => { c.moveTo(x - 260, 560); c.bezierCurveTo(x - 120, 380, x + 160, 380, x + 300, 470); c.lineTo(x + 330, 440); c.bezierCurveTo(x + 160, 340, x - 120, 360, x - 260, 540); c.closePath(); }), '#060404', { dir: 0, maxR: 4 });   // liner
  }
  R.fill(PATH(c => { c.moveTo(1000, 640); c.bezierCurveTo(1010, 780, 1040, 880, 1060, 960); c.lineTo(1030, 980); c.bezierCurveTo(1000, 880, 990, 780, 985, 640); c.closePath(); }), '#8a5232', { dir: 90, maxR: 6 });
};
const jacketPlate = key => R => {
  R.fill(P([[0, 0], [W, 0], [W, H], [0, H]]), '#100c10', { dir: 0, maxR: 40 });
  glow(R, 300, 200, 900, 'rgba(240,160,80,.35)');
  R.fill(P([[200, 0], [1720, 0], [1800, H], [120, H]]), lin(200, 0, 1720, 0, [[0, '#3a3440'], [.5, '#22202a'], [1, '#0e0c12']]), { dir: 90, maxR: 26 });
  for (let k = 0; k < 9; k++) R.fill(P([[260 + k * 170, 0], [266 + k * 170, 0], [276 + k * 174, H], [270 + k * 174, H]]), '#6a6478', { dir: 90, maxR: 3 });   // pinstripes
  R.fill(P([[760, 0], [1160, 0], [1060, 640], [860, 640]]), '#e8e2d8', { dir: 90, maxR: 14 });       // shirt
  R.fill(P([[900, 0], [1020, 0], [1000, 600], [920, 600]]), '#5a0c14', { dir: 90, maxR: 8 });         // tie
  R.fill(P([[620, 0], [800, 0], [1000, 700], [960, 1080], [700, H]]), '#18161e', { dir: 70, maxR: 14, group: 'lapL' });
  R.fill(P([[1120, 0], [1300, 0], [1240, H], [980, 1080], [960, 700]]), '#1c1a22', { dir: 110, maxR: 14, group: 'lapR' });
  if (!key) hand(R, 1180, 560, 1.7, 2.6, '#8a5a3e', '#b07a54');                                          // hand slipping in
  else {
    hand(R, 1500, 520, 1.7, -2.9, '#8a5a3e', '#b07a54');
    R.fill(E(1180, 480, 54, 54), GOLD, { maxR: 6, group: 'kb' }); R.fill(E(1180, 480, 22, 22), '#100c10', { maxR: 3, group: 'kh' });
    R.fill(P([[1120, 470], [760, 466], [760, 496], [1120, 494]]), GOLD, { dir: 0, maxR: 6, group: 'ks' });
    R.fill(P([[800, 494], [830, 494], [830, 560], [800, 560]]), GOLD, { maxR: 4, group: 'kt1' }); R.fill(P([[860, 494], [886, 494], [886, 540], [860, 540]]), GOLD, { maxR: 4, group: 'kt2' });
    glow(R, 960, 480, 380, 'rgba(255,220,120,.35)');
  }
};
D.jacket = jacketPlate(false); D.keyhand = jacketPlate(true);
D.rose = R => {
  R.fill(P([[0, 0], [W, 0], [W, H], [0, H]]), rad(960, 540, 20, 1100, [[0, '#4a2418'], [1, '#0a0608']]), { dir: 0, maxR: 40 });
  hand(R, 820, 560, 1.6, .05, SKIN, SKINL);
  R.fill(P([[880, 540], [1220, 520], [1222, 534], [882, 552]]), '#1e4a1e', { dir: 0, maxR: 4 });
  R.fill(E(1030, 500, 40, 18, -.4), '#2a6a2a', { maxR: 4 });
  hand(R, 1580, 470, 1.25, 3.2, HER, HERL);
  R.fill(PATH(c => { c.moveTo(1220, 530); c.bezierCurveTo(1200, 400, 1300, 360, 1360, 420); c.bezierCurveTo(1440, 360, 1480, 480, 1400, 540); c.bezierCurveTo(1340, 600, 1240, 600, 1220, 530); }), RED, { dir: 0, maxR: 8, group: 'rose' });
  R.tint(E(1320, 470, 60, 40), 'rgba(90,0,10,.5)');
};
D.roseEnd = R => {
  R.fill(P([[0, 0], [W, 0], [W, H], [0, H]]), '#0a0808', { dir: 0, maxR: 40 });
  R.fill(P([[720, 560], [1160, 540], [1162, 556], [722, 576]]), '#1e4a1e', { dir: 0, maxR: 4 });
  R.fill(E(900, 528, 40, 16, -.4), '#2a6a2a', { maxR: 4 });
  R.fill(PATH(c => { c.moveTo(1160, 550); c.bezierCurveTo(1140, 420, 1240, 380, 1300, 440); c.bezierCurveTo(1380, 380, 1420, 500, 1340, 560); c.bezierCurveTo(1280, 620, 1180, 620, 1160, 550); }), RED, { dir: 0, maxR: 8, group: 'rose' });
  R.tint(E(1260, 490, 60, 40), 'rgba(90,0,10,.5)');
};
D.title = R => {
  R.fill(P([[0, 0], [W, 0], [W, H], [0, H]]), '#0c0a0e', { dir: 0, maxR: 40 });
  R.text('FORTRESS', 960, 620, '600 250px "Cormorant SC"', '#e8c070', { maxR: 6, dir: 0 });
  R.fill(P([[560, 680], [1360, 676], [1360, 690], [560, 694]]), RED, { dir: 0, maxR: 4 });
};

// interest points per plate: [x, y, maxZoom] (where close framings go)
export const SPOTS = {
  street: [[1470, 230, 2], [306, 400, 1.8], [960, 900, 1.6], [1450, 520, 1.8]],
  boots: [[1360, 740, 3], [1000, 700, 1.8], [800, 300, 1.6], [1200, 860, 2.4]],
  shadow: [[740, 200, 2.2], [700, 500, 1.6], [1300, 300, 1.5]],
  clubOn: [[960, 520, 2.2], [700, 520, 2.4], [1250, 520, 2.4]], clubOff: [[960, 520, 2.2], [700, 520, 2.4], [1250, 520, 2.4]],
  table: [[520, 350, 2], [1300, 700, 2], [1390, 345, 2.4], [960, 600, 1.4]],
  door: [[960, 300, 3], [960, 600, 1.6], [960, 820, 1.8]],
  coupe: [[960, 560, 1.4], [1420, 770, 2.4], [1660, 660, 3], [1040, 480, 2]],
  villa: [[960, 600, 1.3], [1580, 160, 2.4], [700, 700, 2]],
  hall: [[960, 440, 3], [960, 600, 1.4], [560, 680, 2.2], [1360, 680, 2.2], [960, 700, 1.1]],
  throne: [[960, 440, 3], [960, 600, 1.4], [1110, 440, 2.6], [560, 680, 2], [960, 700, 1.1]],
  glasses: [[970, 360, 2.4], [960, 600, 1.3], [700, 460, 2], [1250, 460, 2]],
  him: [[960, 450, 2.6], [960, 560, 1.5], [895, 450, 3.4], [960, 780, 2.2]],
  heels: [[1000, 800, 2.2], [1290, 860, 2.6], [960, 640, 1.3], [700, 860, 2.6]],
  gown: [[960, 250, 2.6], [960, 600, 1.2], [960, 900, 2]],
  faces: [[1440, 340, 2.2], [900, 410, 2.2], [370, 480, 2.2], [960, 540, 1.1]],
  eyes: [[630, 530, 2.6], [1310, 530, 2.6], [960, 540, 1.2]],
  jacket: [[1100, 560, 2.2], [960, 400, 1.4], [800, 700, 2]],
  keyhand: [[1000, 490, 2.4], [960, 520, 1.4], [1180, 480, 3]],
  rose: [[1330, 470, 2.6], [1050, 520, 1.5], [1500, 480, 2.2]],
  roseEnd: [[1260, 500, 2.4], [960, 540, 1]], title: [[960, 560, 1.3]],
};

export function buildAll() {
  const out = {};
  for (const [k, draw] of Object.entries(D)) {
    const R = new Ref(W, H, 1); draw(R);
    const fine = ['eyes', 'him', 'faces', 'title', 'rose', 'roseEnd', 'keyhand', 'heels', 'boots'].includes(k);
    const st = paintRef(R, { R: fine ? [40, 20, 10, 5, 2.4] : [40, 20, 10, 5, 2.8], T: 13, seed: k.length * 13 + k.charCodeAt(0), app: (x, y, lv) => (x / W) * .55 + lv * .06 + Math.sin(y * .01) * .02 });
    out[k] = { strokes: st, ref: R };
  }
  return out;
}
