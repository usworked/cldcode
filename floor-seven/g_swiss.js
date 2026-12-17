// Floor 6 · Swiss typography: a strict 12-column grid, one sans (Inter), black and white plus one signal colour (the hoodie).
// RUN! — the corridor shuts behind him door by door, on the beat; he slides under the last one.
import { pose, mix, joints } from './rig.js';
import { clamp, seg, eo, ei, ss, lerp } from '/core/lib.js';
import { S } from './timeline.js';
const TAU = Math.PI * 2, SIG = '#ff4a12';
const col = i => 80 + i * 146.7;    // 12 columns, 80 px margins
export const RUN = { r0: .55, slide: 2.55, out: 3.08 };
const beat = () => S.G6.beat;
export function swissHero(g, x, y, s, a) {
  const J = joints(a);
  g.save(); g.translate(x, y); g.scale(s, s); g.lineCap = 'butt'; g.strokeStyle = '#111';
  const limb = (l, w) => { g.lineWidth = w; g.beginPath(); g.moveTo(...l[0]); g.lineTo(...l[1]); g.lineTo(...l[2]); g.stroke(); };
  limb(J.L, 12); limb(J.AL, 10);
  g.save(); g.translate(...J.hip); g.rotate(J.lean); g.fillStyle = SIG; g.fillRect(-21, -66, 42, 66); g.restore();
  g.fillStyle = '#111'; g.beginPath(); g.arc(...J.hd, 24, 0, TAU); g.fill();
  limb(J.R, 12); limb(J.AR, 10);
  g.fillStyle = '#fff'; g.fillRect(J.AL[2][0] - 9, J.AL[2][1] - 9, 18, 18); g.lineWidth = 3; g.strokeRect(J.AL[2][0] - 9, J.AL[2][1] - 9, 18, 18);
  g.restore();
  return J;
}
export function sceneRun(g, lt) {
  const b = beat(), step = Math.floor(lt * 24) / 24;   // on ones now: the frenzy is at full speed
  g.fillStyle = '#f4f4f0'; g.fillRect(0, 0, 1920, 1080);
  // grid guides
  g.strokeStyle = 'rgba(0,0,0,.08)'; g.lineWidth = 1; for (let i = 0; i <= 12; i++) { g.beginPath(); g.moveTo(col(i), 0); g.lineTo(col(i), 1080); g.stroke(); }
  // giant numeral and running header
  g.fillStyle = '#111'; g.font = '900 520px Inter'; g.fillText('6', col(8), 560);
  g.font = '700 40px Inter'; g.fillText('06', col(4), 120); g.font = '400 40px Inter'; g.fillText('Corridor — East wing', col(5), 120);
  g.fillStyle = SIG; g.fillRect(col(0), 140, col(12) - col(0), 8);
  // floor rule
  g.fillStyle = '#111'; g.fillRect(col(0), 880, col(12) - col(0), 10);
  // hero x: runs across the grid
  const hx = lerp(-100, 2000, clamp((step - RUN.r0) / (RUN.out + .45 - RUN.r0)));
  // doors drop on beats 3..6 just behind him; the last (beat 7) is ahead and he slides under
  const doors = [[3, 2], [4, 4], [5, 6], [6, 8], [7, 10.6]];
  let a = pose('run', step * 14);
  const sl = seg(step, RUN.slide, RUN.slide + .18), so = seg(step, RUN.out - .1, RUN.out + .1);
  if (sl > 0) a = mix(a, pose('sprawl'), sl * (1 - so));
  for (const [k, c] of doors) {
    const td = k * b, x = col(c);
    const u = clamp((lt - td) / .09);    // slam over ~2 frames
    const h = k === 7 ? lerp(0, 740, ei(seg(lt, td - .35, td))) : 740 * ei(u);
    if (h <= 0) continue;
    g.fillStyle = '#111'; g.fillRect(x, 140, 70, h);
    if (u > 0 && u < 1.5 && k < 7) { g.fillStyle = SIG; g.fillRect(x - 20, 880 - 6, 110, 6); }
  }
  swissHero(g, hx, 880, 2.3, a);
  // beat counter in the margin
  const bn = Math.min(8, Math.floor(lt / b) + 1);
  g.fillStyle = '#111'; g.font = '700 36px Inter'; g.fillText(`${bn}/8`, col(11), 1000);
}
