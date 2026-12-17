// Floor 1 · ink wash on rice paper: SNEAK! through the shattered lobby. One ink + vermilion (the hoodie). Wet wash layer (blurred) + dry brush strokes.
import { pose, mix, joints } from './rig.js';
import { clamp, seg, eo, ss, lerp, mulberry, vnoise } from '/core/lib.js';
const TAU = Math.PI * 2;
let PAPER = null, WET = null;
function paper() {
  if (PAPER) return PAPER;
  const c = new OffscreenCanvas(1920, 1080), x = c.getContext('2d');
  x.fillStyle = '#efe7d4'; x.fillRect(0, 0, 1920, 1080);
  const r = mulberry(11);
  for (let i = 0; i < 2600; i++) { x.fillStyle = `rgba(120,100,70,${r() * .06})`; x.fillRect(r() * 1920, r() * 1080, 1 + r() * 30, 1); }
  for (let i = 0; i < 600; i++) { x.strokeStyle = `rgba(150,130,100,${r() * .12})`; x.lineWidth = .8; x.beginPath(); const a = r() * 1920, b = r() * 1080; x.moveTo(a, b); x.quadraticCurveTo(a + r() * 30, b + r() * 10, a + r() * 60 - 30, b + r() * 20); x.stroke(); }
  return (PAPER = c);
}
// dry brush stroke: varying width along a polyline, broken by paper grain at the tail
export function brush(g, pts, w0, w1, col = '#15110d', seed = 1, dry = .3) {
  const r = mulberry(seed);
  const n = pts.length;
  for (let k = 0; k < 4; k++) {          // bristle passes
    g.beginPath(); g.strokeStyle = col; g.lineCap = 'round'; g.lineJoin = 'round'; g.globalAlpha = k === 0 ? .9 : .35;
    for (let i = 0; i < n - 1; i++) {
      const u = i / (n - 1), [ax, ay] = pts[i], [bx, by] = pts[i + 1];
      const w = lerp(w0, w1, u) * (k === 0 ? 1 : .5 + r() * .4);
      if (k > 0 && u > 1 - dry && r() < .5) continue;
      g.lineWidth = Math.max(1, w); g.beginPath(); g.moveTo(ax + (k ? (r() - .5) * w * .6 : 0), ay + (k ? (r() - .5) * w * .6 : 0)); g.lineTo(bx, by); g.stroke();
    }
  }
  g.globalAlpha = 1;
}
const curve = (a, b, c, n = 10) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [(1 - t) ** 2 * a[0] + 2 * (1 - t) * t * b[0] + t * t * c[0], (1 - t) ** 2 * a[1] + 2 * (1 - t) * t * b[1] + t * t * c[1]]; });
function wash(fn) {   // draw soft ink wash shapes blurred
  if (!WET) WET = new OffscreenCanvas(960, 540);
  const x = WET.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, 960, 540); x.scale(.5, .5); fn(x); return WET;
}
// hero in ink: vermilion hoodie as a single wet blot; limbs as quick strokes; bandage = paper-white wrap
export function inkHero(g, x, y, s, a, o = {}) {
  const J = joints(a);
  g.save(); g.translate(x, y); g.scale(o.flip ? -s : s, s);
  const st = (l, w, sd) => brush(g, curve(l[0], l[1], l[2], 6), w, w * .6, '#15110d', sd, .25);
  st(J.L, 9, 3); st(J.AL, 8, 4);
  // hoodie: vermilion blot
  g.fillStyle = 'rgba(214,58,32,.92)'; g.beginPath();
  g.moveTo(J.hip[0] - 18, J.hip[1] + 6); g.lineTo(J.ch[0] - 22, J.ch[1] + 2); g.quadraticCurveTo(J.ch[0], J.ch[1] - 14, J.ch[0] + 22, J.ch[1] + 2); g.lineTo(J.hip[0] + 18, J.hip[1] + 6); g.closePath(); g.fill();
  brush(g, [[J.hip[0] - 18, J.hip[1] + 6], [J.ch[0] - 22, J.ch[1] + 2], [J.ch[0] + 4, J.ch[1] - 8]], 5, 2, '#15110d', 7, .4);
  // head: a round ink ring, fringe as three flicks
  const [hx, hy] = J.hd;
  g.fillStyle = '#efe7d4'; g.beginPath(); g.arc(hx, hy, 23, 0, TAU); g.fill();
  brush(g, Array.from({ length: 15 }, (_, i) => [hx + Math.cos(i / 14 * TAU + 2) * 23, hy + Math.sin(i / 14 * TAU + 2) * 23]), 6, 3, '#15110d', 9, .2);
  g.fillStyle = '#15110d'; g.beginPath(); g.arc(hx, hy, 23, Math.PI * 1.05, Math.PI * 1.95); g.lineTo(hx + 14, hy - 6); g.lineTo(hx + 4, hy - 14); g.lineTo(hx - 6, hy - 4); g.lineTo(hx - 16, hy - 12); g.closePath(); g.fill();
  g.beginPath(); g.arc(hx + 10, hy + 2, 3, 0, TAU); g.fill();
  st(J.R, 10, 5); st(J.AR, 9, 6);
  if (o.band) { const [bx, by] = J.AL[2]; g.fillStyle = '#fbf7ee'; g.beginPath(); g.ellipse(bx, by, 10, 8, 0, 0, TAU); g.fill(); g.strokeStyle = '#15110d'; g.lineWidth = 2.5; g.stroke(); g.beginPath(); g.moveTo(bx - 8, by - 2); g.lineTo(bx + 8, by - 4); g.stroke(); }
  g.restore();
  return J;
}
export const SNEAK = { snag: 2.0, door: 3.15, wrap: 3.25, shut: 3.95 };
export function sceneSneak(g, lt, o = {}) {
  g.save(); g.drawImage(paper(), 0, 0);
  const cam = lerp(0, 120, ss(seg(lt, .6, 3.6)));   // slight track
  g.translate(-cam, 0);
  // wash: floor band, the dark stairwell doorway, distant revolving door
  const W = wash(x => {
    x.fillStyle = 'rgba(20,16,12,.18)'; x.fillRect(0, 820, 2400, 300);
    x.fillStyle = 'rgba(20,16,12,.55)'; x.fillRect(1580, 380, 230, 450);
    x.fillStyle = 'rgba(20,16,12,.12)'; x.beginPath(); x.ellipse(500, 560, 320, 300, 0, 0, TAU); x.fill();
  });
  g.save(); g.filter = 'blur(10px)'; g.drawImage(W, 0, 0, 1920, 1080); g.filter = 'none'; g.restore();
  // architecture: floor line, broken glass doors (two tall frames, cracked panes), stairwell frame with "1"
  brush(g, [[-100, 830], [700, 826], [1400, 832], [2300, 828]], 7, 3, '#15110d', 21, .3);
  for (const fx of [300, 700]) { brush(g, [[fx, 830], [fx, 300]], 10, 6, '#15110d', fx, .2); brush(g, [[fx + 360, 830], [fx + 360, 300]], 10, 6, '#15110d', fx + 1, .2); }
  brush(g, [[300, 300], [1060, 300]], 9, 5, '#15110d', 33, .2);
  // shattered pane: jagged teeth hanging from the top and a gap the hero squeezes through
  const r = mulberry(5);
  g.strokeStyle = '#15110d'; g.lineWidth = 3;
  for (let i = 0; i < 9; i++) { const x0 = 720 + i * 36; g.beginPath(); g.moveTo(x0, 300); g.lineTo(x0 + 18, 300 + 60 + r() * 220); g.lineTo(x0 + 36, 300); g.stroke(); }
  for (let i = 0; i < 6; i++) { const x0 = 730 + i * 50; g.beginPath(); g.moveTo(x0, 830); g.lineTo(x0 + 22, 830 - 40 - r() * 120); g.lineTo(x0 + 44, 830); g.stroke(); }
  // glass shards on the floor
  for (let i = 0; i < 40; i++) { const sx = 360 + r() * 1100, sy = 836 + r() * 70; g.fillStyle = 'rgba(21,17,13,.7)'; g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + 8 + r() * 14, sy + 2); g.lineTo(sx + 4, sy - 5); g.fill(); }
  brush(g, [[1580, 830], [1580, 370], [1810, 370], [1810, 830]], 11, 7, '#15110d', 44, .2);
  g.font = '64px Arch'; g.fillStyle = '#15110d'; g.fillText('1', 1675, 350);
  // stair door swings shut at the end
  const shut = seg(lt, SNEAK.shut, SNEAK.shut + .2);
  // hero: tiptoe in from the left, squeeze through the broken pane, snag the left hand, wrap it, slip through the stairwell door
  const step = Math.floor(lt * 8) / 8;   // 8 fps character stepping
  const xx = step < SNEAK.door ? lerp(120, 1560, ss(seg(step, .55, SNEAK.door))) : lerp(1560, 1700, seg(step, SNEAK.wrap + .35, SNEAK.shut));
  let a = pose('tiptoe', step * 7);
  const sn = seg(step, SNEAK.snag, SNEAK.snag + .35);
  if (sn > 0 && sn < 1) a = mix(a, { ...pose('shock'), sL: 2.2, eL: .4 }, Math.sin(sn * Math.PI));
  if (step >= SNEAK.door && step < SNEAK.shut) a = mix(pose('stand'), { ...pose('stand'), sL: .9, eL: 1.5, sR: .8, eR: 1.6, head: .35 }, ss(seg(step, SNEAK.door, SNEAK.wrap)));
  if (shut < 1) inkHero(g, xx, 830, 2.1, a, { band: step >= SNEAK.wrap + .2 });
  // snag: a single drop of ink falls from the left hand
  if (lt > SNEAK.snag) { const dx = lerp(120, 1560, ss(seg(SNEAK.snag, .55, SNEAK.door))) + 30, u = seg(lt, SNEAK.snag + .05, SNEAK.snag + .45); g.fillStyle = '#15110d'; g.beginPath(); g.ellipse(dx, lerp(700, 836, u * u), 6, u < 1 ? 9 : 4, 0, 0, TAU); g.fill(); if (u >= 1) { g.beginPath(); g.ellipse(dx, 838, 18, 5, 0, 0, TAU); g.fill(); } }
  // wrap: a white strip spirals around the hand
  if (lt > SNEAK.wrap && lt < SNEAK.shut) { const u = seg(lt, SNEAK.wrap, SNEAK.wrap + .4); g.strokeStyle = '#fbf7ee'; g.lineWidth = 7; g.beginPath(); for (let k = 0; k <= 20 * u; k++) g.lineTo(1585 + Math.cos(k * .9) * 18, 690 + k * .6 + Math.sin(k * .9) * 7); g.stroke(); }
  if (shut > 0) { g.fillStyle = '#15110d'; g.fillRect(1584, 374, 222 * shut, 452); }
  g.restore();
  // vermilion seal (the hero's colour) in the corner, as in a signed scroll
  g.fillStyle = 'rgba(214,58,32,.9)'; g.fillRect(1800, 940, 64, 64); g.fillStyle = '#efe7d4'; g.font = '40px Arch'; g.fillText('1F', 1808, 986);
  g.restore();
}
