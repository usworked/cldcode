// Floor 5 · blueprint: white lines in four weights on blue paper, centre lines, dimension lines, hand lettering, one red mark.
// CLIMB! — up the elevator cable; a slip, and the keycard drops five floors down the shaft.
import { pose, mix, joints } from './rig.js';
import { clamp, seg, eo, ei, ss, lerp, mulberry } from '/core/lib.js';
const TAU = Math.PI * 2;
const W = 'rgba(235,245,255,.95)';
let PAPER = null;
function paper() {
  if (PAPER) return PAPER;
  const c = new OffscreenCanvas(1920, 1080), x = c.getContext('2d');
  const gr = x.createLinearGradient(0, 0, 1920, 1080); gr.addColorStop(0, '#1d4f9c'); gr.addColorStop(1, '#163f82'); x.fillStyle = gr; x.fillRect(0, 0, 1920, 1080);
  x.strokeStyle = 'rgba(255,255,255,.07)'; x.lineWidth = 1; for (let i = 0; i < 1920; i += 40) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 1080); x.stroke(); } for (let j = 0; j < 1080; j += 40) { x.beginPath(); x.moveTo(0, j); x.lineTo(1920, j); x.stroke(); }
  const r = mulberry(4); for (let i = 0; i < 1500; i++) { x.fillStyle = `rgba(255,255,255,${r() * .05})`; x.fillRect(r() * 1920, r() * 1080, 2, 2); }
  return (PAPER = c);
}
const L = (g, pts, w, dash) => { g.lineWidth = w; g.setLineDash(dash || []); g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.stroke(); g.setLineDash([]); };
function dim(g, x, y0, y1, label) {   // vertical dimension line with arrows and a label
  g.strokeStyle = W; L(g, [[x, y0], [x, y1]], 2); for (const [yy, d] of [[y0, 1], [y1, -1]]) { L(g, [[x - 10, yy + 18 * d], [x, yy], [x + 10, yy + 18 * d]], 2); L(g, [[x - 26, yy], [x + 26, yy]], 1.5); }
  g.save(); g.translate(x - 16, (y0 + y1) / 2); g.rotate(-Math.PI / 2); g.font = '34px Arch'; g.fillStyle = W; g.textAlign = 'center'; g.fillText(label, 0, 0); g.restore();
}
export function blueHero(g, x, y, s, a, o = {}) {
  const J = joints(a);
  g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = W; g.lineCap = 'round'; g.lineJoin = 'round';
  const limb = (l, w, dash) => L(g, l, w / s, dash);
  limb(J.L, 3, [8 / s, 6 / s]); limb(J.AL, 3, [8 / s, 6 / s]);               // far limbs: hidden lines (dashed)
  g.beginPath(); g.moveTo(J.hip[0] - 20, J.hip[1] + 6); g.lineTo(J.ch[0] - 22, J.ch[1]); g.quadraticCurveTo(J.ch[0], J.ch[1] - 14, J.ch[0] + 22, J.ch[1]); g.lineTo(J.hip[0] + 20, J.hip[1] + 6); g.closePath();
  g.fillStyle = 'rgba(255,140,60,.55)'; g.fill(); g.lineWidth = 4 / s; g.stroke();   // hoodie: the one warm wash
  const [hx, hy] = J.hd; g.beginPath(); g.arc(hx, hy, 24, 0, TAU); g.lineWidth = 4 / s; g.stroke();
  g.beginPath(); g.arc(hx, hy, 24, Math.PI * 1.05, Math.PI * 1.95); g.lineTo(hx + 12, hy - 6); g.lineTo(hx + 2, hy - 15); g.lineTo(hx - 8, hy - 5); g.lineTo(hx - 18, hy - 12); g.closePath(); g.fillStyle = W; g.fill();
  limb(J.R, 5); limb(J.AR, 5);
  { const [bx, by] = J.AL[2]; g.beginPath(); g.arc(bx, by, 9, 0, TAU); g.fillStyle = '#fff'; g.fill(); for (let k = -1; k <= 1; k++) L(g, [[bx - 8, by + k * 4], [bx + 8, by + k * 4 - 2]], 1.5 / s); }
  // centre line through the body
  g.strokeStyle = 'rgba(235,245,255,.5)'; L(g, [[J.hip[0], 20], [J.hd[0], J.hd[1] - 50]], 1.5 / s, [20 / s, 5 / s, 4 / s, 5 / s]);
  g.restore();
  return J;
}
export const CLIMB = { c0: .7, slip: 2.25, catch: 2.75, card: 2.3 };
export function sceneClimb(g, lt) {
  const step = Math.floor(lt * 12) / 12;
  g.save(); g.drawImage(paper(), 0, 0);
  // hero climbs from y=0 up to -700 in world; camera tilts with him, then holds
  const climbU = ss(seg(step, CLIMB.c0, CLIMB.slip));
  let hy = lerp(820, 300, climbU);
  if (step > CLIMB.slip) hy += 160 * eo(seg(step, CLIMB.slip, CLIMB.catch));
  const camY = lerp(0, -380, ss(seg(lt, CLIMB.c0, CLIMB.slip + .2))) + (lt > CLIMB.slip ? 60 * eo(seg(lt, CLIMB.slip, CLIMB.catch)) : 0);
  g.translate(0, -camY);
  // shaft walls, floor slabs every 360 px with floor numbers
  g.strokeStyle = W; g.lineCap = 'butt';
  L(g, [[620, -1200], [620, 2200]], 6); L(g, [[1300, -1200], [1300, 2200]], 6);
  for (let f = 0; f < 9; f++) {
    const y = 1000 - f * 380; L(g, [[300, y], [620, y]], 4); L(g, [[1300, y], [1640, y]], 4); L(g, [[300, y + 30], [620, y + 30]], 2); L(g, [[1300, y + 30], [1640, y + 30]], 2);
    g.font = '40px Arch'; g.fillStyle = W; g.fillText(String(f + 3) + 'F', 340, y - 20);
    for (let k = 0; k < 6; k++) L(g, [[300 + k * 54, y + 30], [330 + k * 54, y]], 1.2);   // section hatch
  }
  // cable: centre line + double line
  L(g, [[960, -1300], [960, 2200]], 3); L(g, [[948, -1300], [948, 2200]], 1); L(g, [[972, -1300], [972, 2200]], 1);
  dim(g, 1420, 1000 - 2 * 380, 1000 - 380, '3.80 m');
  // hero on the cable
  let a = pose('climb', step * 9);
  if (step >= CLIMB.slip && step < CLIMB.catch) a = mix(a, pose('slip'), eo(seg(step, CLIMB.slip, CLIMB.slip + .15)));
  if (step >= CLIMB.catch) a = mix(pose('slip'), { ...pose('climb', 0), head: .5 }, eo(seg(step, CLIMB.catch, CLIMB.catch + .2)));
  blueHero(g, 940, hy, 2.3, a);
  // the keycard drops out of the pocket and falls down the shaft; red circle marks it
  if (lt >= CLIMB.card) {
    const u = lt - CLIMB.card, cy = hy - 120 + 1800 * u * u, cx = 1000 + u * 60, rot = u * 9;
    g.save(); g.translate(cx, cy); g.rotate(rot); g.strokeStyle = W; g.lineWidth = 4; g.strokeRect(-36, -24, 72, 48); g.fillStyle = 'rgba(43,140,255,.6)'; g.fillRect(-36, -24, 72, 48); g.strokeRect(-24, -14, 26, 18); g.restore();
    g.strokeStyle = 'rgba(235,245,255,.6)'; L(g, [[1000, hy - 120], [cx, cy]], 2, [6, 10]);   // trajectory
    if (u > .25) { g.strokeStyle = '#ff3b30'; g.lineWidth = 6; g.beginPath(); g.ellipse(cx, Math.min(cy, hy + 500), 70, 60, -.2, 0, TAU * seg(u, .25, .45)); g.stroke(); }
    if (u > .4) dim(g, 1150, hy - 120, Math.min(cy, hy + 760), '↓ 5 FL');
  }
  g.restore();
  // title block
  g.save(); g.strokeStyle = W; g.lineWidth = 3; g.strokeRect(1500, 900, 360, 130); L(g, [[1500, 950], [1860, 950]], 2); g.font = '34px Arch'; g.fillStyle = W; g.fillText('SHAFT B · SEC A-A', 1520, 938); g.fillText('SHEET 5 / 7', 1520, 1000); g.restore();
}
