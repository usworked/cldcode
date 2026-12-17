// Floor 4 · risograph, three plates (blue, fluoro pink, yellow) overprinted with multiply, halftone for tones, fixed misregistration.
// HIDE! — a sweeping light hunts the open-plan office; he dives under a desk. The hoodie = yellow + pink overprint (orange).
import { pose, mix, joints } from './rig.js';
import { clamp, seg, eo, ss, lerp, mulberry } from '/core/lib.js';
const TAU = Math.PI * 2;
const INK = { b: '#1f6fc4', p: '#ff4fa8', y: '#ffe23a' };
const OFF = { b: [0, 0], p: [7, -4], y: [-5, 6] };
const HT = {};
function halftone(col, r, ang) {
  const k = col + r + ang; if (HT[k]) return HT[k];
  const c = new OffscreenCanvas(16, 16), x = c.getContext('2d'); x.fillStyle = col; x.beginPath(); x.arc(8, 8, r, 0, TAU); x.fill();
  return (HT[k] = c);
}
function plate(g, key, fn) {
  g.save(); g.globalCompositeOperation = 'multiply'; g.translate(...OFF[key]); fn(g, INK[key], (r, ang = .3) => { const p = g.createPattern(halftone(INK[key], r, ang), 'repeat'); p.setTransform(new DOMMatrix().rotate(ang * 57.3)); return p; }); g.restore();
}
function rheroPlates(g, x, y, s, a, key) {
  const J = joints(a);
  g.save(); g.translate(x, y); g.scale(s, s);
  const limb = (l, w) => { g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(...l[0]); g.lineTo(...l[1]); g.lineTo(...l[2]); g.stroke(); };
  const torso = () => { g.beginPath(); g.moveTo(J.hip[0] - 20, J.hip[1] + 6); g.lineTo(J.ch[0] - 23, J.ch[1]); g.quadraticCurveTo(J.ch[0], J.ch[1] - 14, J.ch[0] + 23, J.ch[1]); g.lineTo(J.hip[0] + 20, J.hip[1] + 6); g.closePath(); };
  const [hx, hy] = J.hd;
  if (key === 'b') { g.strokeStyle = INK.b; limb(J.L, 16); limb(J.R, 17); g.fillStyle = INK.b; g.beginPath(); g.arc(hx, hy, 25, Math.PI * 1.05, Math.PI * 1.95); g.lineTo(hx + 12, hy - 6); g.lineTo(hx - 16, hy - 12); g.fill(); g.beginPath(); g.arc(hx + 10, hy + 2, 3.5, 0, TAU); g.fill(); }
  if (key === 'p') { g.fillStyle = INK.p; torso(); g.fill(); g.strokeStyle = INK.p; limb(J.AL, 14); limb(J.AR, 15); g.globalAlpha = .45; g.beginPath(); g.arc(hx, hy, 24, 0, TAU); g.fill(); }
  if (key === 'y') { g.fillStyle = INK.y; torso(); g.fill(); g.strokeStyle = INK.y; limb(J.AL, 14); limb(J.AR, 15); g.beginPath(); g.arc(hx, hy, 24, 0, TAU); g.fill(); }
  g.restore();
  return J;
}
export const HIDE = { run0: .75, duck: 1.6, beam0: 1.2, beam1: 3.3, peek: 3.35 };
export function sceneHide(g, lt) {
  const step = Math.floor(lt * 12) / 12;
  g.save(); g.fillStyle = '#f5f1e6'; g.fillRect(0, 0, 1920, 1080);
  // beam angle: sweeps from left to right, passes over the desk 2.0–2.9
  const bu = ss(seg(lt, HIDE.beam0, HIDE.beam1)), ba = lerp(.2, 1.75, bu) ;
  const cam = [180, 140];
  const hx = step < HIDE.duck ? lerp(-120, 1120, ss(seg(step, HIDE.run0, HIDE.duck))) : 1120;
  let a = pose('run', step * 10);
  if (step >= HIDE.duck) a = mix(pose('run', step * 10), pose('crouch'), eo(seg(step, HIDE.duck, HIDE.duck + .2)));
  if (step >= HIDE.peek) a = { ...pose('crouch'), head: .3, lean: .35 };
  // blue plate: room lines, desks, chairs, the camera
  plate(g, 'b', (x, c, ht) => {
    x.fillStyle = ht(3.2); x.fillRect(0, 0, 1920, 700);                          // back wall tone
    x.fillStyle = c; x.fillRect(0, 760, 1920, 14);
    for (let i = 0; i < 4; i++) { x.fillRect(80 + i * 500, 250, 340, 220); }        // windows dark
    x.fillStyle = '#f5f1e6'; for (let i = 0; i < 4; i++) x.fillRect(96 + i * 500, 266, 308, 188);
    x.fillStyle = ht(4.6, .8); for (let i = 0; i < 4; i++) x.fillRect(96 + i * 500, 266, 308, 188);
    // desks
    x.fillStyle = c; for (const dx of [260, 1000, 1640]) { x.fillRect(dx, 640, 420, 34); x.fillRect(dx + 20, 674, 22, 150); x.fillRect(dx + 378, 674, 22, 150); x.fillRect(dx + 60, 540, 150, 100); }
    x.fillStyle = ht(3.6); x.fillRect(1000, 674, 420, 150);                         // under-desk shadow (the hiding place)
    // CCTV camera with lamp
    x.fillStyle = c; x.save(); x.translate(...cam); x.rotate(ba - .9); x.fillRect(-20, -26, 110, 52); x.fillRect(90, -18, 30, 36); x.restore(); x.fillRect(cam[0] - 8, 0, 16, cam[1]);
  });
  // yellow plate: the light beam (halftone cone) + hoodie
  const beam = (x, fill) => { x.save(); x.translate(cam[0], cam[1]); x.rotate(ba - .9 + Math.PI / 2 - Math.PI / 2); x.beginPath(); x.moveTo(110, 0); x.lineTo(2400, -340); x.lineTo(2400, 340); x.closePath(); x.fillStyle = fill; x.fill(); x.restore(); };
  plate(g, 'y', (x, c, ht) => { beam(x, ht(5.4, .2)); });
  plate(g, 'p', (x, c, ht) => { beam(x, ht(2.2, .6)); x.fillStyle = c; x.fillRect(1700, 560, 70, 80); });   // a pink mug
  // hero plates (knocked out of the beam: paper-white halo first)
  g.save(); g.globalCompositeOperation = 'source-over';
  { const J = joints(a); g.save(); g.translate(hx, 825); g.scale(1.9, 1.9); g.strokeStyle = '#f5f1e6'; g.lineWidth = 34; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(...J.L[2]); g.lineTo(...J.L[1]); g.lineTo(...J.hip); g.lineTo(...J.ch); g.lineTo(...J.hd); g.stroke(); g.beginPath(); g.moveTo(...J.R[2]); g.lineTo(...J.R[1]); g.lineTo(...J.hip); g.stroke(); g.beginPath(); g.moveTo(...J.AR[2]); g.lineTo(...J.AR[1]); g.lineTo(...J.ch); g.lineTo(...J.AL[1]); g.lineTo(...J.AL[2]); g.stroke(); g.fillStyle = '#f5f1e6'; g.beginPath(); g.arc(...J.hd, 36, 0, TAU); g.fill(); g.restore(); }
  g.restore();
  for (const k of ['y', 'p', 'b']) plate(g, k, x => rheroPlates(x, hx, 825, 1.9, a, k));
  // the desk front edge over the crouched hero (he is under it)
  if (step >= HIDE.duck + .1) plate(g, 'b', (x, c) => { x.fillStyle = c; x.fillRect(1000, 640, 420, 34); x.fillRect(1020, 674, 22, 150); x.fillRect(1378, 674, 22, 150); });
  // bandaged hand: paper white with blue wraps
  { const J = joints(a); const [bx, by] = J.AL[2]; g.fillStyle = '#fffdf6'; g.beginPath(); g.arc(hx + bx * 1.9, 825 + by * 1.9, 15, 0, TAU); g.fill(); plate(g, 'b', x => { x.lineWidth = 3; x.strokeStyle = INK.b; x.beginPath(); x.arc(hx + bx * 1.9, 825 + by * 1.9, 15, 0, TAU); x.stroke(); }); }
  // paper grain
  const r = mulberry(Math.floor(lt * 12)); g.fillStyle = 'rgba(80,60,40,.07)'; for (let i = 0; i < 300; i++) g.fillRect(r() * 1920, r() * 1080, 2, 2);
  g.restore();
}
