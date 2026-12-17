// Floor 3 · green-phosphor terminal: ANSWER! — a top-down cubicle maze drawn in glyphs, a ringing phone, the line goes dead a hair too early.
// Hero = hand-authored glyph sprite; the orange hoodie becomes the one inverse glyph block.
import { clamp, seg, eo, ss, lerp, mulberry } from '/core/lib.js';
const CW = 24, CH = 36, COLS = 80, ROWS = 30;
const MAP = (() => {
  const m = Array.from({ length: ROWS }, () => Array(COLS).fill(' '));
  const put = (x, y, s) => { for (let i = 0; i < s.length; i++) if (x + i >= 0 && x + i < COLS && y >= 0 && y < ROWS) m[y][x + i] = s[i]; };
  // outer walls
  put(0, 1, '+' + '-'.repeat(78) + '+'); put(0, 28, '+' + '-'.repeat(78) + '+'); for (let y = 2; y < 28; y++) { put(0, y, '|'); put(79, y, '|'); }
  put(0, 24, ' '); put(0, 25, ' '); put(0, 26, ' ');       // entry door bottom-left
  // cubicles: 4 rows of 5, each 12 wide x 4 tall, with an opening
  for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) {
    const x = 6 + c * 15, y = 3 + r * 6;
    put(x, y, '+----------+'); put(x, y + 4, '+---  -----+'); for (let k = 1; k < 4; k++) { put(x, y + k, '|'); put(x + 11, y + k, '|'); }
    put(x + 2, y + 1, '[==]'); put(x + 7, y + 2, 'o');     // desk + chair
  }
  return m;
})();
// path in cells (entry bottom-left → phone in the top-right cubicle)
const PATH = [[1, 25], [4, 25], [4, 26], [36, 26], [36, 20], [65, 20], [65, 14], [65, 8], [72, 8], [72, 5]];
const PHONE = [73, 4];
const plen = (() => { let L = 0; for (let i = 1; i < PATH.length; i++) L += Math.abs(PATH[i][0] - PATH[i - 1][0]) + Math.abs(PATH[i][1] - PATH[i - 1][1]); return L; })();
function along(d) { d = clamp(d, 0, plen); for (let i = 1; i < PATH.length; i++) { const [ax, ay] = PATH[i - 1], [bx, by] = PATH[i], L = Math.abs(bx - ax) + Math.abs(by - ay); if (d <= L) { const u = L ? d / L : 0; return [Math.round(lerp(ax, bx, u)), Math.round(lerp(ay, by, u)), Math.sign(bx - ax), Math.sign(by - ay)]; } d -= L; } const e = PATH[PATH.length - 1]; return [e[0], e[1], 0, -1]; }
export const ANS = { run0: .8, arrive: 3.55, dead: 3.78, dive: 3.62, grab: 3.86, rep0: 4.286, rep1: 6.43 };
const SPR = {   // 3x3 glyph sprites; 'H' marks the inverse (orange hoodie) cell, '%' = bandaged hand
  run0: [' ^ ', '%H\\', '/ \\'], run1: [' ^ ', '%H/', ' |\\'], dive: ['  ^', '%H=', '/  '], sprawl: ['%_^', ' H=', '   '],
};
function glyphs(g, x, y, rows, col, inv) {
  g.save(); g.translate((x + 1.5) * CW, (y + 1) * CH); g.scale(1.8, 1.8); g.translate(-(x + 1.5) * CW, -(y + 1) * CH);
  rows.forEach((row, j) => [...row].forEach((ch, i) => {
    if (ch === ' ') return;
    const px = (x + i) * CW, py = (y + j) * CH;
    if (ch === 'H') { g.fillStyle = inv; g.fillRect(px, py - CH + 8, CW, CH); g.fillStyle = '#031208'; g.fillText('#', px, py); return; }
    g.fillStyle = col; g.fillText(ch, px, py);
  }));
  g.restore();
}
function frame(g, lt, o = {}) {
  g.fillStyle = '#031208'; g.fillRect(0, 0, 1920, 1080);
  g.font = '40px VT'; g.textBaseline = 'alphabetic';
  const ph = '#5cff8a';
  g.fillStyle = 'rgba(92,255,138,.55)';
  for (let y = 0; y < ROWS; y++) g.fillText(MAP[y].join(''), 0, (y + 1) * CH);
  g.fillStyle = ph; g.fillText('FLOOR 03 :: CUBICLES          SYS> trace line 3 ...', CW * 1, CH * 1 - 6);
  // phone: [T] with ring waves until the line dies
  const ring = lt < ANS.dead;
  g.fillStyle = ph; g.fillText('[☎]', PHONE[0] * CW, (PHONE[1] + 1) * CH);
  if (ring && Math.floor(lt * 8) % 2 === 0) { g.fillText(')))', (PHONE[0] + 3) * CW, (PHONE[1] + 1) * CH); g.fillText('(((', (PHONE[0] - 3) * CW, (PHONE[1] + 1) * CH); }
  if (!ring) { g.fillStyle = '#031208'; g.fillRect((PHONE[0] - 9) * CW, (PHONE[1] + 1) * CH - 30, CW * 22, CH); g.fillStyle = ph; g.fillText('[☎] NO CARRIER', (PHONE[0] - 7) * CW, (PHONE[1] + 1) * CH); }
  // hero
  const step = Math.floor(lt * 12) / 12;
  const d = plen * ss(seg(step, ANS.run0, ANS.arrive)) ;
  let [hx, hy, dx] = along(d);
  let spr = SPR[Math.floor(step * 12) % 2 ? 'run0' : 'run1'];
  if (step >= ANS.dive) { const u = seg(step, ANS.dive, ANS.grab); hy = Math.round(lerp(5, 4, u)); hx = 71; spr = u < 1 ? SPR.dive : SPR.sprawl; }
  glyphs(g, hx - 1, hy - 1, spr, ph, '#ff8a2a');
  // trail of footsteps
  g.fillStyle = 'rgba(92,255,138,.35)'; for (let k = 2; k < 14; k += 2) { const [tx, ty] = along(d - k * 1.6); if (d - k * 1.6 > 0) g.fillText('.', tx * CW, (ty + 1) * CH); }
  // cursor block blinking
  if (Math.floor(lt * 3) % 2) { g.fillStyle = ph; g.fillRect(CW * 52, CH * 1 - 30, CW, 30); }
}
let CRT = null;
export function sceneAnswer(g, lt) {
  const R = ANS;
  let t = lt, rep = false, push = 1;
  if (lt >= R.rep0) {           // instant replay: freeze 3 frames, then the dive again at half speed, pushed in
    rep = true; const u = lt - R.rep0;
    t = u < .125 ? R.grab : lerp(R.dive - .3, R.grab + .1, clamp((u - .125) / (R.rep1 - R.rep0 - .3)));
    push = 1.35;
  }
  if (!CRT) CRT = new OffscreenCanvas(1920, 1080);
  const x = CRT.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); frame(x, t);
  g.save(); g.fillStyle = '#000'; g.fillRect(0, 0, 1920, 1080);
  if (rep) { g.translate(960, 540); g.scale(push, push); g.translate(-1209, -400); }
  // phosphor bloom: blurred copy under a sharp one
  g.filter = 'blur(6px)'; g.globalAlpha = .7; g.drawImage(CRT, 0, 0); g.filter = 'none'; g.globalAlpha = 1; g.globalCompositeOperation = 'lighter'; g.drawImage(CRT, 0, 0); g.globalCompositeOperation = 'source-over';
  g.restore();
  // scanlines + vignette
  g.fillStyle = 'rgba(0,0,0,.28)'; for (let y = 0; y < 1080; y += 4) g.fillRect(0, y, 1920, 2);
  const vg = g.createRadialGradient(960, 540, 300, 960, 540, 1150); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.7)'); g.fillStyle = vg; g.fillRect(0, 0, 1920, 1080);
  if (rep) { g.fillStyle = '#000'; g.fillRect(0, 0, 1920, 110); g.fillRect(0, 970, 1920, 110); g.font = '52px VT'; g.fillStyle = '#5cff8a'; g.fillText('> REPLAY  x0.5', 70, 1040); if (Math.floor(lt * 3) % 2) g.fillRect(470, 1002, 22, 40); }
}
