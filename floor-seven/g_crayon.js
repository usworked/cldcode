// Floor 2 · wax crayon on rough paper: GRAB! the keycard from a dead office plant. The wall shows a red arrow and tally marks II.
import { pose, mix, joints } from './rig.js';
import { clamp, seg, eo, ss, lerp, mulberry } from '/core/lib.js';
const TAU = Math.PI * 2;
let TOOTH = null;
function tooth() {   // paper tooth mask: crayon only deposits where this is "high"
  if (TOOTH) return TOOTH;
  const c = new OffscreenCanvas(256, 256), x = c.getContext('2d'), d = x.createImageData(256, 256), r = mulberry(3);
  for (let i = 0; i < 256 * 256; i++) { const v = r(); d.data[i * 4 + 3] = v > .32 ? 255 : 0; d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = 255; }
  x.putImageData(d, 0, 0); return (TOOTH = c);
}
let BUF = null;
// wax fill: scribble hatch over a shape, then knocked through the paper tooth so paper shows through
function wax(g, path, col, seed, dens = 1, ang = .6) {
  if (!BUF) BUF = new OffscreenCanvas(1920, 1080);
  const x = BUF.getContext('2d'); x.setTransform(g.getTransform()); x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, 1920, 1080); x.restore();
  x.save(); x.beginPath(); path(x); x.clip();
  const r = mulberry(seed); x.strokeStyle = col; x.lineCap = 'round';
  const b = 1400;
  for (let k = -b; k < b; k += 9 / dens) { x.lineWidth = 7 + r() * 4; x.beginPath(); x.moveTo(-b, k); x.lineTo(b, k + Math.tan(ang) * 2 * b * .0 + (r() - .5) * 8); x.stroke(); }
  x.restore();
  x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'destination-in'; x.fillStyle = x.createPattern(tooth(), 'repeat'); x.fillRect(0, 0, 1920, 1080); x.restore();
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(BUF, 0, 0); g.restore();
}
// wobbly crayon outline: the line boils on 12 fps
function wob(g, pts, col, w, seed, closed = false) {
  const r = mulberry(seed);
  g.save(); g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round';
  for (let pass = 0; pass < 2; pass++) {
    g.globalAlpha = pass ? .55 : .95; g.beginPath();
    pts.forEach(([px, py], i) => { const jx = (r() - .5) * w * .7, jy = (r() - .5) * w * .7; i ? g.lineTo(px + jx, py + jy) : g.moveTo(px + jx, py + jy); });
    if (closed) g.closePath(); g.stroke();
  }
  g.restore();
}
const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
export function crayonHero(g, x, y, s, a, boil, o = {}) {
  const J = joints(a);
  g.save(); g.translate(x, y); g.scale(o.flip ? -s : s, s);
  const ln = (l, c, w, sd) => wob(g, l, c, w, sd + boil);
  ln(J.L, '#24306b', 15, 1); ln(J.AL, '#c4541a', 13, 2);
  const tor = [[J.hip[0] - 20, J.hip[1] + 6], [J.ch[0] - 22, J.ch[1]], [J.ch[0] + 22, J.ch[1]], [J.hip[0] + 20, J.hip[1] + 6]];
  wax(g, g2 => { g2.moveTo(...tor[0]); tor.forEach(p => g2.lineTo(...p)); g2.closePath(); }, '#ff7a1a', 70 + boil, 1.2);
  wob(g, [...tor, tor[0]], '#7a2e0a', 4, 3 + boil);
  const [hx, hy] = J.hd;
  wax(g, g2 => g2.arc(hx, hy, 24, 0, TAU), '#f3b48c', 80 + boil, 1.1);
  wax(g, g2 => { g2.arc(hx, hy, 25, Math.PI * 1.05, Math.PI * 1.95); g2.lineTo(hx + 12, hy - 6); g2.lineTo(hx + 2, hy - 15); g2.lineTo(hx - 8, hy - 5); g2.lineTo(hx - 18, hy - 12); g2.closePath(); }, '#2a1d1a', 90 + boil, 1.6);
  wob(g, Array.from({ length: 13 }, (_, i) => [hx + Math.cos(i / 12 * TAU) * 24, hy + Math.sin(i / 12 * TAU) * 24]), '#3a2418', 4, 5 + boil);
  g.fillStyle = '#1a1030'; g.beginPath(); g.arc(hx + 9, hy + 2, 3.5, 0, TAU); g.arc(hx + 18, hy + 2, 3.5, 0, TAU); g.fill();
  ln(J.R, '#3a4f8a', 16, 6); ln(J.AR, '#ff7a1a', 14, 7);
  { const [bx, by] = J.AL[2]; g.fillStyle = '#fffdf6'; g.beginPath(); g.arc(bx, by, 10, 0, TAU); g.fill(); wob(g, Array.from({ length: 9 }, (_, i) => [bx + Math.cos(i / 8 * TAU) * 10, by + Math.sin(i / 8 * TAU) * 10]), '#8a7a60', 3, 9 + boil); }
  g.restore();
  return J;
}
export const GRAB = { dig: 1.5, pull: 2.4, hold: 2.8, push: 3.2 };
export function sceneGrab(g, lt) {
  const boil = Math.floor(lt * 12);
  g.save();
  // paper
  g.fillStyle = '#f6f0e1'; g.fillRect(0, 0, 1920, 1080);
  // push in toward the tally marks at the end
  const pu = ss(seg(lt, GRAB.push, GRAB.push + .9));
  g.translate(960, 540); g.scale(1 + pu * .9, 1 + pu * .9); g.translate(-960 - pu * -380, -540 - pu * 230);
  // wall + floor
  wax(g, g2 => g2.rect(0, 0, 1920, 760), '#9fb7c9', 11, .55);
  wax(g, g2 => g2.rect(0, 760, 1920, 320), '#b59a7a', 12, .7);
  wob(g, [[0, 760], [1920, 762]], '#3a2a20', 6, 13 + boil);
  // a window grid, dark outside
  wax(g, g2 => g2.rect(140, 140, 380, 300), '#2b2f55', 14, 1.4); wob(g, [...rect(140, 140, 380, 300), [140, 140]], '#1a1030', 6, 15 + boil);
  wob(g, [[330, 140], [330, 440]], '#1a1030', 5, 16 + boil); wob(g, [[140, 290], [520, 290]], '#1a1030', 5, 17 + boil);
  // RED ARROW pointing up + tally II scratched beside it
  wax(g, g2 => { g2.moveTo(1380, 520); g2.lineTo(1380, 330); g2.lineTo(1330, 330); g2.lineTo(1420, 220); g2.lineTo(1510, 330); g2.lineTo(1460, 330); g2.lineTo(1460, 520); g2.closePath(); }, '#e0201a', 18, 1.5);
  for (let i = 0; i < 2; i++) wob(g, [[1560 + i * 34, 300], [1566 + i * 34, 420]], '#1a1030', 9, 19 + i + boil);
  // desk + dead plant
  wax(g, g2 => g2.rect(760, 560, 620, 50), '#8a5a34', 20, 1.2); wob(g, [...rect(760, 560, 620, 50), [760, 560]], '#3a2410', 5, 21 + boil);
  wob(g, [[790, 610], [790, 770]], '#3a2410', 8, 22 + boil); wob(g, [[1350, 610], [1350, 770]], '#3a2410', 8, 23 + boil);
  wax(g, g2 => { g2.moveTo(980, 560); g2.lineTo(1000, 470); g2.lineTo(1120, 470); g2.lineTo(1140, 560); g2.closePath(); }, '#c2602e', 24, 1.3);
  wob(g, [[980, 560], [1000, 470], [1120, 470], [1140, 560]], '#5a2410', 5, 25 + boil);
  for (let i = 0; i < 5; i++) wob(g, [[1060, 470], [1040 + i * 12 - 20, 380 - i * 8], [1000 + i * 30 - 30, 330 + (i % 2) * 30]], '#7a6a3a', 6, 26 + i + boil);
  // the keycard: buried in the pot, pulled out and held up
  const pull = seg(lt, GRAB.pull, GRAB.pull + .3);
  const step = Math.floor(lt * 8) / 8;
  const hx = lerp(-160, 860, ss(seg(step, .6, GRAB.dig)));
  let a = pose('walk', step * 8);
  if (step >= GRAB.dig) a = mix(pose('stand'), pose('grab'), ss(seg(step, GRAB.dig, GRAB.dig + .25)));
  if (step >= GRAB.dig + .3 && step < GRAB.pull) { a = { ...pose('grab'), eR: .2 + Math.sin(step * 40) * .25 }; }
  if (step >= GRAB.pull) a = mix(pose('grab'), { ...pose('reach'), sR: 2.6, eR: .1 }, eo(seg(step, GRAB.pull, GRAB.hold)));
  const J = crayonHero(g, hx, 900, 2.0, a, boil);
  // soil flicks while digging
  if (step >= GRAB.dig + .3 && step < GRAB.pull) { const r = mulberry(boil); for (let i = 0; i < 6; i++) { g.fillStyle = '#4a2a14'; g.beginPath(); g.arc(1060 + (r() - .5) * 120, 470 - r() * 90, 6, 0, TAU); g.fill(); } }
  // card in hand
  const cx = pull > 0 ? hx + J.AR[2][0] * 2 : 1060, cy = pull > 0 ? 900 + J.AR[2][1] * 2 : 520;
  if (pull > 0) {
    g.save(); g.translate(cx, cy - 20); g.rotate(-.2);
    wax(g, g2 => g2.rect(-46, -64, 92, 60), '#2b8cff', 27 + boil, 1.6); wob(g, [...rect(-46, -64, 92, 60), [-46, -64]], '#0b2a6a', 5, 28 + boil);
    g.fillStyle = '#fff'; g.fillRect(-30, -50, 34, 26);
    if (lt > GRAB.hold) { g.strokeStyle = '#ffd23f'; g.lineWidth = 6; for (let i = 0; i < 6; i++) { const aa = i / 6 * TAU + boil * .2; g.beginPath(); g.moveTo(Math.cos(aa) * 70, -34 + Math.sin(aa) * 70); g.lineTo(Math.cos(aa) * 100, -34 + Math.sin(aa) * 100); g.stroke(); } }
    g.restore();
  }
  g.restore();
}
