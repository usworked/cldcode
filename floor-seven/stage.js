// The home stage: a security desk at night that plays like a game show. CRT monitor (frame within the frame), three caged bulbs (lives),
// a floor dial (stage badge), a red button (trigger), a black phone, tally marks scratched into the desk, the host in his chair.
import { P, K, setCtx, part, tube, line, dot, circ, ell, rrect, poly } from './toon.js';
import { hostBack, head } from './chars.js';
import { clamp, seg, eo, lerp, mulberry } from '/core/lib.js';
const TAU = Math.PI * 2;
export const TV = { cx: 860, cy: 420, w: 768, h: 432 };
export const BTN = { x: 1215, y: 846 };
export const PHONE = { x: 560, y: 868 };
export const BULBS = [{ x: 150, y: 640 }, { x: 150, y: 470 }, { x: 150, y: 300 }];   // lamp column on the left wall

// push into the monitor: u = 0 home frame, 1 = screen fills the frame
export function tvCam(g, u) {
  if (u <= 0) return;
  const k = lerp(1, 1920 / TV.w, u), cx = lerp(960, TV.cx, u), cy = lerp(540, TV.cy, u);
  g.translate(960, 540); g.scale(k, k); g.translate(-cx, -cy);
}
function rays(g, t, a = 1) {
  g.save(); g.translate(TV.cx, 120); g.globalAlpha = a;
  const rot = t * .35;
  for (let i = 0; i < 18; i += 2) { const a0 = rot + i / 18 * TAU; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 2200, a0, a0 + TAU / 18); g.fillStyle = 'rgba(43,140,255,.13)'; g.fill(); }
  g.restore();
}
function tally(g, n, x, y, sc = 1, scratch = 1) {   // groups of IIII + slash
  g.save(); g.translate(x, y); g.scale(sc, sc); g.strokeStyle = P.cream; g.lineWidth = 5; g.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const grp = Math.floor(i / 5), k = i % 5, ox = grp * 90;
    const u = i === n - 1 ? scratch : 1; if (u <= 0) continue;
    g.beginPath();
    if (k < 4) { g.moveTo(ox + k * 16, 0); g.lineTo(ox + k * 16 + 3, -48 * u); }
    else { g.moveTo(ox - 8, -8); g.lineTo(ox - 8 + 72 * u, -40 * u); }
    g.stroke();
  }
  g.restore();
}
export { tally };
export function bulb(g, x, y, st = {}) {    // st: on 0..1, crack 0..1, blink
  g.save(); g.translate(x, y); K.s = 1;
  part(rrect(-34, -90, 68, 26, 6), P.steel, P.steelD, { sh: 4, lw: 6 });     // socket
  const c = st.crack || 0;
  const on = (st.on ?? 1) * (st.blink ?? 1);
  if (c < .3) {
    if (on > 0) { const gr = g.createRadialGradient(0, -20, 4, 0, -20, 150); gr.addColorStop(0, `rgba(255,210,63,${.55 * on})`); gr.addColorStop(1, 'rgba(255,210,63,0)'); g.fillStyle = gr; g.fillRect(-160, -170, 320, 300); }
    part(ell(0, -22, 42, 50), on > .5 ? '#fff2b0' : '#4a4560', on > .5 ? P.lemon : '#36324a', { sh: 7, lw: 6 });
    if (on > .5) { line([[-10, -40], [-4, -20], [4, -36], [10, -18]], 4, P.orangeD); }
  }
  if (c > 0) {   // shards fly
    const r = mulberry(x | 0);
    for (let i = 0; i < 9; i++) { const a = r() * TAU, sp = 120 + r() * 220, tt = c; const px = Math.cos(a) * sp * tt, py = -22 + Math.sin(a) * sp * tt * .6 + 900 * tt * tt;
      g.save(); g.translate(px, py); g.rotate(tt * 9 * (r() - .5)); g.globalAlpha = 1 - seg(c, .7, 1); part(poly([[-8, -6], [10, -2], [-2, 10]]), '#fff2b0', null, { lw: 3 }); g.restore(); }
    if (c >= .3) part(poly([[-20, -64], [-14, -40], [-4, -56], [6, -38], [16, -60], [20, -64]]), '#4a4560', null, { lw: 5 });
  }
  // cage
  g.strokeStyle = P.ink; g.lineWidth = 5;
  for (const dx of [-28, 0, 28]) { g.beginPath(); g.moveTo(dx * .9, -66); g.quadraticCurveTo(dx * 1.7, -20, dx * .3, 32); g.stroke(); }
  g.beginPath(); g.ellipse(0, -18, 46, 12, 0, 0, TAU); g.stroke();
  g.restore();
}
export function floorDial(g, f, x, y, sc = 1) {    // f = needle position 1..7 (fractional ok)
  g.save(); g.translate(x, y); g.scale(sc, sc); K.s = sc;
  part(g2 => { g2.arc(0, 0, 130, Math.PI, 0); g2.lineTo(130, 20); g2.lineTo(-130, 20); g2.closePath(); }, P.lemon, P.lemonD, { sh: 8 });
  part(g2 => { g2.arc(0, 0, 104, Math.PI, 0); g2.lineTo(104, 4); g2.lineTo(-104, 4); g2.closePath(); }, P.cream, null, { lw: 5 });
  g.font = '34px Titan'; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let i = 1; i <= 7; i++) { const a = Math.PI + (i - .5) / 7 * Math.PI; g.fillStyle = i === 7 ? P.red : P.ink; g.fillText(String(i), Math.cos(a) * 78, Math.sin(a) * 78 + 4); }
  const a = Math.PI + (f - .5) / 7 * Math.PI;
  line([[0, 0], [Math.cos(a) * 60, Math.sin(a) * 60]], 9, P.ink); line([[0, 0], [Math.cos(a) * 60, Math.sin(a) * 60]], 4, P.red);
  part(circ(0, 0, 13), P.ink, null, {});
  g.restore(); K.s = 1;
}
export function phone(g, x, y, o = {}) {
  g.save(); g.translate(x, y); K.s = 1;
  const ring = o.ring ? Math.sin(o.ring * 70) * 4 : 0, lift = o.lift || 0;
  part(g2 => { g2.moveTo(-90, 30); g2.lineTo(-70, -30); g2.lineTo(70, -30); g2.lineTo(90, 30); g2.closePath(); }, P.panel, P.ink, { sh: 6 });
  part(circ(0, 0, 26), P.cream, null, { lw: 5 });
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU * .85 - 1.2; dot(Math.cos(a) * 17, Math.sin(a) * 17, 3.5, P.ink); }
  g.save(); g.translate(ring, -42 - lift * 260); g.rotate(lift * -.6);
  part(g2 => { g2.moveTo(-92, 0); g2.quadraticCurveTo(-92, -26, -60, -26); g2.lineTo(60, -26); g2.quadraticCurveTo(92, -26, 92, 0); g2.lineTo(70, 6); g2.quadraticCurveTo(0, -10, -70, 6); g2.closePath(); }, '#1b1726', P.ink, { sh: 4 });
  g.restore();
  if (o.ring) { g.save(); g.strokeStyle = P.lemon; g.lineWidth = 6; g.lineCap = 'round'; const k = (o.ring * 6) % 1; for (const s of [-1, 1]) for (let j = 0; j < 2; j++) { g.beginPath(); g.arc(s * 60, -50, 70 + j * 26 + k * 10, s > 0 ? -.9 : Math.PI - .4, s > 0 ? -.1 + 0 : Math.PI + .5); g.stroke(); } g.restore(); }
  g.restore();
}
export function button(g, x, y, press = 0, sc = 1) {
  g.save(); g.translate(x, y); g.scale(sc, sc); K.s = sc;
  part(ell(0, 22, 96, 32), P.steel, P.steelD, { sh: 6 });
  part(rrect(-80, -8 + press * 14, 160, 30, 10), P.redD, null, {});
  part(ell(0, -10 + press * 16, 80, 34), P.red, P.redD, { sh: 8 });
  part(ell(-22, -20 + press * 16, 22, 8, -.2), '#ff8a8a', null, { stroke: false });
  g.restore(); K.s = 1;
}
// the host's bandaged left hand (screen-left arm), resting near or pressing the button. press 0..1 lifts and slams
export function hostArm(g, hx, hy, bx, by, lift = 0, tick = 0, sleeve = P.guard) {
  K.s = 1;
  const handX = bx + 10, handY = by - 40 - lift * 120;
  const el = [lerp(hx, handX, .55) + 30, lerp(hy, handY, .55) + 40];
  tube([[hx, hy], el, [handX, handY]], 46, sleeve, { lw: 7 });
  // bandaged hand: mitten + wraps, index finger ticks
  g.save(); g.translate(handX, handY); g.rotate(-.2);
  part(rrect(-38, -26, 76, 54, 22), P.bandage, P.bandageD, { sh: 6 });
  line([[-34, -6], [34, -14]], 4, P.bandageD); line([[-34, 12], [34, 4]], 4, P.bandageD);
  g.save(); g.translate(-30, -12); g.rotate(-1.2 - tick * .5); part(rrect(-9, -44, 18, 44, 9), P.skin, P.skinD, { sh: 3, lw: 6 }); g.restore();
  g.restore();
}
// whole stage. st: lives, crack:[i,u], blink, dark, floor, screen(canvas|fn), host:{lift,tick,turn,hide}, tallies, scratch, ring, lift, chair
export function drawStage(g, t, st = {}) {
  K.s = 1;
  g.fillStyle = P.ground; g.fillRect(-400, -400, 2720, 1880);
  if (!st.dark) rays(g, t, st.rays ?? 1);
  // back wall: a grid of small dead monitors around the main one
  for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) {
    const x = 300 + c * 240 + (r % 2) * 0, y = 70 + r * 230; if (x > 380 && x < 1300 && y > 120 && y < 700) continue;
    part(rrect(x, y, 200, 150, 14), P.panel, P.panelD, { sh: 6, lw: 6 });
    g.fillStyle = '#0a1426'; g.fillRect(x + 16, y + 16, 168, 112);
    g.fillStyle = 'rgba(43,140,255,.18)'; for (let k = 0; k < 112; k += 6) g.fillRect(x + 16, y + 16 + k, 168, 2);
  }
  // main CRT
  const { cx, cy, w, h } = TV;
  part(rrect(cx - w / 2 - 46, cy - h / 2 - 46, w + 92, h + 92, 40), P.cream, '#c9b994', { sh: 10 });
  part(rrect(cx - w / 2 - 10, cy - h / 2 - 10, w + 20, h + 20, 22), P.ink, null, {});
  g.save(); g.beginPath(); g.roundRect(cx - w / 2, cy - h / 2, w, h, 16); g.clip();
  if (st.screen) { if (typeof st.screen === 'function') { g.save(); g.translate(cx - w / 2, cy - h / 2); g.scale(w / 1920, h / 1080); st.screen(g); g.restore(); } else g.drawImage(st.screen, cx - w / 2, cy - h / 2, w, h); }
  else { g.fillStyle = '#0a1a2e'; g.fillRect(cx - w / 2, cy - h / 2, w, h); }
  g.fillStyle = 'rgba(0,0,0,.18)'; for (let k = 0; k < h; k += 5) g.fillRect(cx - w / 2, cy - h / 2 + k, w, 2);
  const vg = g.createRadialGradient(cx, cy, h * .3, cx, cy, w * .7); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.45)'); g.fillStyle = vg; g.fillRect(cx - w / 2, cy - h / 2, w, h);
  g.restore();
  g.save(); g.font = '30px VT'; g.fillStyle = P.red; g.fillText('● REC', cx - w / 2 + 18, cy - h / 2 + 34); g.fillStyle = '#e8f4ff'; g.fillText('CAM ' + String(st.cam ?? (st.floor ? Math.round(st.floor) : 7)).padStart(2, '0'), cx + w / 2 - 110, cy - h / 2 + 34); g.restore();
  // floor dial on top of the monitor
  floorDial(g, st.floor ?? 1, cx, cy - h / 2 - 80, .8);
  // lives column on the left wall
  part(rrect(80, 200, 140, 520, 30), P.panel, P.panelD, { sh: 8 });
  for (let i = 0; i < 3; i++) {
    const b = BULBS[i], lit = i < st.lives, cr = st.crack && st.crack[0] === i ? st.crack[1] : 0;
    bulb(g, b.x, b.y, { on: lit || cr > 0 ? 1 : 0, crack: cr, blink: st.lives === 1 && i === 0 && st.blink != null ? st.blink : 1 });
  }
  // desk
  part(poly([[-60, 760], [1980, 760], [1980, 1140], [-60, 1140]]), P.desk, P.deskD, { sh: 10 });
  part(rrect(-60, 742, 2040, 34, 10), '#4c3f5a', null, {});
  tally(g, st.tallies ?? 3, 760, 980, 1, st.scratch ?? 1);
  phone(g, PHONE.x, PHONE.y, { ring: st.ring, lift: st.lift });
  // coffee mug
  part(rrect(330, 800, 70, 84, 12), P.cream, '#c9b994', { sh: 5 }); g.fillStyle = '#2b1a10'; g.fillRect(338, 806, 54, 10);
  button(g, BTN.x, BTN.y, st.host?.press || 0);
  // host
  const H = st.host || {};
  if (!H.hide) {
    const hx = H.x ?? 1560;
    hostBack(hx, 1050, 1.05, { turn: H.turn || 0, face: H.face, hoodie: H.hoodie });
    if (!H.noArm) hostArm(g, hx - 80, 820, BTN.x, BTN.y, H.lift || 0, H.tick || 0, H.hoodie ? P.orange : P.guard);
  }
  if (st.dark) {   // one top spot on the desk
    g.save(); g.fillStyle = 'rgba(2,1,6,.82)'; g.beginPath(); g.rect(-400, -400, 2720, 1880);
    g.ellipse(st.spotX ?? 1100, 820, 620, 360, 0, 0, TAU, true); g.fill('evenodd');
    const gr = g.createRadialGradient(st.spotX ?? 1100, 820, 200, st.spotX ?? 1100, 820, 640); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(2,1,6,.82)');
    g.fillStyle = gr; g.beginPath(); g.ellipse(st.spotX ?? 1100, 820, 620, 360, 0, 0, TAU); g.fill(); g.restore();
    // the blinking last bulb still glows through the dark
    bulb(g, BULBS[0].x, BULBS[0].y, { on: 1, blink: st.blink ?? 1 });
  }
}
