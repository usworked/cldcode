// Home-look characters: the hero (orange hoodie, bandaged left hand, round head with a dark fringe) and the host (the same man, one loop later, in a guard's cap).
import { P, K, part, tube, line, dot, circ, ell, rrect, poly, smooth } from './toon.js';
import { joints } from './rig.js';
const TAU = Math.PI * 2;

// face: 'neutral' | 'alert' | 'scared' | 'tired' | 'shock' | 'calm'
export function head(cx, cy, r, o = {}) {
  const g = K.g, face = o.face || 'neutral', cap = o.cap, older = o.older;
  // hood behind head
  if (o.hood !== false) part(ell(cx - r * .25, cy + r * .35, r * 1.05, r * .9), P.orange, P.orangeD, { sh: 6 });
  part(circ(cx, cy, r), P.skin, P.skinD, { sh: 7 });
  // fringe: dark cap of hair with three jagged points over the forehead
  if (!cap) part(g2 => { g2.moveTo(cx - r * 1.02, cy + r * .05); g2.arc(cx, cy, r * 1.02, Math.PI * 1.02, Math.PI * 1.98); g2.lineTo(cx + r * .95, cy - r * .1); g2.lineTo(cx + r * .55, cy - r * .32); g2.lineTo(cx + r * .4, cy - r * .1); g2.lineTo(cx + r * .1, cy - r * .42); g2.lineTo(cx - r * .1, cy - r * .12); g2.lineTo(cx - r * .45, cy - r * .45); g2.lineTo(cx - r * .7, cy - r * .1); g2.closePath(); }, P.hair, P.hairD, { sh: 5 });
  // eyes (facing right: both eyes shifted to +x)
  const ex = cx + r * .28, ey = cy + r * .05;
  if (face === 'shock') { part(circ(ex - r * .22, ey, r * .17), P.white, null, { lw: 4 }); part(circ(ex + r * .3, ey, r * .17), P.white, null, { lw: 4 }); dot(ex - r * .2, ey, r * .07, P.ink); dot(ex + r * .32, ey, r * .07, P.ink); }
  else if (face === 'tired') { line([[ex - r * .36, ey], [ex - r * .1, ey]], 5); line([[ex + r * .18, ey], [ex + r * .44, ey]], 5); line([[ex - r * .34, ey + r * .14], [ex - r * .12, ey + r * .16]], 3, P.skinD); line([[ex + r * .2, ey + r * .16], [ex + r * .42, ey + r * .14]], 3, P.skinD); }
  else { dot(ex - r * .22, ey, r * .1, P.ink); dot(ex + r * .3, ey, r * .1, P.ink); }
  // brows: worried = inner ends up
  const bw = face === 'scared' || face === 'shock' ? .14 : face === 'alert' ? -.1 : face === 'tired' ? .06 : 0;
  line([[ex - r * .38, ey - r * .26 + bw * r], [ex - r * .08, ey - r * .3 - bw * r]], 5);
  line([[ex + r * .14, ey - r * .3 - bw * r], [ex + r * .46, ey - r * .26 + bw * r]], 5);
  // mouth
  if (face === 'shock' || face === 'scared') part(ell(ex + r * .05, cy + r * .5, r * .12, face === 'shock' ? r * .16 : r * .08), P.ink, null, { lw: 3 });
  else if (face === 'calm') { g.beginPath(); g.arc(ex + r * .05, cy + r * .38, r * .16, .4, Math.PI - .4); g.lineWidth = 5 / K.s; g.strokeStyle = P.ink; g.stroke(); }
  else line([[ex - r * .1, cy + r * .5], [ex + r * .2, cy + r * .48]], 5);
  if (older) for (let i = 0; i < 14; i++) dot(ex - r * .3 + (i % 7) * r * .1, cy + r * .66 + Math.floor(i / 7) * r * .1, 1.6 / K.s * 1.6, P.skinD);
  if (cap) drawCap(cx, cy, r);
}
export function drawCap(cx, cy, r) {
  part(g2 => { g2.moveTo(cx - r * 1.05, cy - r * .2); g2.bezierCurveTo(cx - r * 1.0, cy - r * 1.35, cx + r * .9, cy - r * 1.35, cx + r * 1.05, cy - r * .2); g2.closePath(); }, P.guard, P.guardD, { sh: 5 });
  part(poly([[cx + r * .3, cy - r * .25], [cx + r * 1.65, cy - r * .1], [cx + r * 1.5, cy + r * .05], [cx + r * .2, cy - r * .05]]), P.ink, null, { lw: 4 });
  part(circ(cx + r * .1, cy - r * .7, r * .18), P.lemon, P.lemonD, { sh: 2, lw: 4 });
}
function hand(x, y, r, band) {
  part(circ(x, y, r), band ? P.bandage : P.skin, band ? P.bandageD : P.skinD, { sh: 3 });
  if (band) { line([[x - r * .8, y - r * .3], [x + r * .8, y - r * .5]], 3, P.bandageD); line([[x - r * .8, y + r * .3], [x + r * .8, y + r * .1]], 3, P.bandageD); }
}
// hero in the home look. a = pose angles; o.band (bandage on), o.face, o.flip, o.cap
export function hero(x, y, s, a, o = {}) {
  const g = K.g; g.save(); g.translate(x, y); g.scale(o.flip ? -s : s, s); const ks = K.s; K.s = s;
  const J = joints(a);
  const legC = o.guard ? P.guard : P.jeans;
  // far limbs
  tube(J.L, 15, P.jeansD); part(ell(J.L[2][0] + 6, J.L[2][1] + 2, 12, 6), P.ink, null, { lw: 3 });
  tube(J.AL, 13, P.orangeD); hand(J.AL[2][0], J.AL[2][1], 8, o.band !== false);
  // torso (hoodie)
  const [hx, hy] = J.hip, [cx2, cy2] = J.ch;
  part(g2 => { g2.moveTo(hx - 18, hy + 6); g2.lineTo(cx2 - 22, cy2 + 4); g2.quadraticCurveTo(cx2, cy2 - 10, cx2 + 22, cy2 + 4); g2.lineTo(hx + 18, hy + 6); g2.closePath(); }, o.guard ? P.guard : P.orange, o.guard ? P.guardD : P.orangeD, { sh: 7 });
  if (!o.guard) { line([[(hx + cx2) / 2 + 6, (hy + cy2) / 2 - 8], [(hx + cx2) / 2 + 2, (hy + cy2) / 2 + 12]], 3, P.white); line([[(hx + cx2) / 2 + 12, (hy + cy2) / 2 - 8], [(hx + cx2) / 2 + 10, (hy + cy2) / 2 + 10]], 3, P.white); }
  head(J.hd[0], J.hd[1], J.hr, { face: o.face, cap: o.cap, older: o.older, hood: !o.guard });
  // near limbs
  tube(J.R, 16, legC); part(ell(J.R[2][0] + 6, J.R[2][1] + 2, 13, 6.5), P.ink, null, { lw: 3 });
  tube(J.AR, 14, o.guard ? P.guard : P.orange); hand(J.AR[2][0], J.AR[2][1], 8.5, false);
  K.s = ks; g.restore();
}
// The host at the desk, seen from behind and a little to the side (face hidden). o.turn 0..1 turns him to face camera; o.tick = finger angle
export function hostBack(x, y, s, o = {}) {
  const g = K.g; g.save(); g.translate(x, y); g.scale(s, s); const ks = K.s; K.s = s;
  const turn = o.turn || 0;
  // chair
  part(rrect(-95, -250, 190, 230, 40), P.panel, P.panelD, { sh: 8 });
  part(rrect(-20, -20, 40, 70, 6), P.steelD, null, {});
  // shoulders / back
  part(g2 => { g2.moveTo(-88, -40); g2.bezierCurveTo(-96, -190, -60, -230, 0, -232); g2.bezierCurveTo(60, -230, 96, -190, 88, -40); g2.closePath(); }, o.hoodie ? P.orange : P.guard, o.hoodie ? P.orangeD : P.guardD, { sh: 8 });
  // left arm reaching to the button (screen-left), bandaged hand: drawn by the stage at the button
  if (turn < .5) {
    part(circ(0, -280, 58), P.hair, P.hairD, { sh: 6 });           // back of head, under the cap
    part(ell(-52, -276, 10, 18), P.skin, P.skinD, { sh: 2 });        // ear
    part(ell(52, -276, 10, 18), P.skin, P.skinD, { sh: 2 });
    part(g2 => { g2.moveTo(-64, -296); g2.bezierCurveTo(-62, -372, 62, -372, 64, -296); g2.closePath(); }, P.guard, P.guardD, { sh: 5 });
    part(circ(0, -350, 10), P.lemon, P.lemonD, { sh: 2, lw: 4 });
  } else {
    g.save(); g.translate(0, -282); K.s = s; head(0, 0, 58, { face: o.face || 'tired', cap: true, older: true, hood: true }); g.restore();
  }
  K.s = ks; g.restore();
}
