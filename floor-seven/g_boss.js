// Floor 7 · the boss: one frame built from pieces of every floor. Riso wall, blueprint door, terminal card reader, crayon floor and keycard, ink hero.
// UNLOCK! — no keycard (it fell down the shaft). Denied. Silence. Then the card slides out under the door, from the inside.
import { pose, mix, joints } from './rig.js';
import { inkHero, brush } from './g_ink.js';
import { clamp, seg, eo, ei, ss, lerp, mulberry } from '/core/lib.js';
import { S } from './timeline.js';
const TAU = Math.PI * 2;
const b = () => S.BOSS.beat;
export const BT = { frame: 4, pat: 4.5, deny: 6, still: 7, slide: 10, pick: 11.5, ok: 12.5, open: 13.5 };   // in beats
const tB = k => k * b();
function rheroWall(g) {   // riso wall: blue halftone + pink stripe, multiply
  g.fillStyle = '#f2ede2'; g.fillRect(0, 0, 1920, 1080);
  g.save(); g.globalCompositeOperation = 'multiply';
  const dot = new OffscreenCanvas(14, 14), d = dot.getContext('2d'); d.fillStyle = '#1f6fc4'; d.beginPath(); d.arc(7, 7, 3.6, 0, TAU); d.fill();
  g.fillStyle = g.createPattern(dot, 'repeat'); g.fillRect(0, 0, 1920, 820);
  g.fillStyle = '#ff4fa8'; g.globalAlpha = .55; g.fillRect(0, 610, 1920, 46); g.globalAlpha = 1;
  g.restore();
}
function crayonFloor(g, boil) {
  const r = mulberry(boil + 7); g.strokeStyle = '#8a6a48'; g.lineCap = 'round';
  g.fillStyle = '#c9ad86'; g.fillRect(0, 820, 1920, 260);
  for (let i = 0; i < 70; i++) { g.lineWidth = 8 + r() * 4; g.globalAlpha = .5; const y = 830 + i * 4 + r() * 3; g.beginPath(); g.moveTo(0, y); g.lineTo(1920, y + (r() - .5) * 10); g.stroke(); }
  g.globalAlpha = 1; g.strokeStyle = '#3a2410'; g.lineWidth = 7; g.beginPath(); g.moveTo(0, 822 + (r() - .5) * 4); g.lineTo(1920, 820 + (r() - .5) * 4); g.stroke();
}
function door(g, open, glow) {   // blueprint door: blue panel with white line work
  const x = 900, y = 180, w = 560, h = 640;
  // light from inside, through the gap under the door and the opening
  g.save();
  if (glow > 0) { const gr = g.createLinearGradient(0, 820, 0, 1000); gr.addColorStop(0, `rgba(170,220,255,${.9 * glow})`); gr.addColorStop(1, 'rgba(170,220,255,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(x, 820); g.lineTo(x + w, 820); g.lineTo(x + w + 260, 1080); g.lineTo(x - 260, 1080); g.fill(); }
  g.fillStyle = '#dff1ff'; g.fillRect(x, y, w, h);                 // the room's light behind the door
  const ow = w * open;
  g.fillStyle = '#1d4f9c'; g.fillRect(x + ow, y, w - ow, h - 12);
  g.strokeStyle = 'rgba(235,245,255,.95)'; g.lineWidth = 6; g.strokeRect(x + ow, y, w - ow, h - 12);
  g.lineWidth = 2; g.strokeRect(x + ow + 40, y + 40, w - ow - 80, 260); g.strokeRect(x + ow + 40, y + 340, w - ow - 80, 240);
  g.setLineDash([22, 6, 4, 6]); g.beginPath(); g.moveTo(x + ow + (w - ow) / 2, y - 40); g.lineTo(x + ow + (w - ow) / 2, y + h + 20); g.stroke(); g.setLineDash([]);
  g.font = '40px Arch'; g.fillStyle = 'rgba(235,245,255,.95)'; if (open < .6) g.fillText('7F · SECURITY', x + ow + 60, y + 330);
  g.lineWidth = 10; g.strokeStyle = '#efe3c8'; g.strokeRect(x - 10, y - 10, w + 20, h + 10);   // frame
  g.restore();
}
function reader(g, state, lt) {   // terminal panel next to the door
  const x = 1500, y = 380, w = 190, h = 250;
  g.fillStyle = '#222'; g.fillRect(x, y, w, h); g.fillStyle = '#031208'; g.fillRect(x + 16, y + 16, w - 32, 120);
  g.font = '40px VT';
  const c = state === 'deny' ? '#ff4a3a' : state === 'ok' ? '#5cff8a' : '#5cff8a';
  g.fillStyle = c; g.shadowColor = c; g.shadowBlur = 14;
  g.fillText(state === 'deny' ? 'DENIED' : state === 'ok' ? 'OPEN' : 'CARD?', x + 30, y + 90);
  if (state === 'wait' && Math.floor(lt * 3) % 2) g.fillRect(x + 140, y + 62, 14, 30);
  g.shadowBlur = 0;
  g.fillStyle = '#444'; g.fillRect(x + 40, y + 160, w - 80, 60); g.fillStyle = '#111'; g.fillRect(x + 50, y + 186, w - 100, 8);
  g.fillStyle = state === 'deny' ? '#ff3b30' : state === 'ok' ? '#36d67a' : '#555'; g.beginPath(); g.arc(x + w / 2, y + 236, 9, 0, TAU); g.fill();
}
function crayonCard(g, x, y, rot, boil) {
  g.save(); g.translate(x, y); g.rotate(rot); const r = mulberry(boil);
  g.fillStyle = '#2b8cff'; g.fillRect(-46, -30, 92, 60); g.strokeStyle = '#0b2a6a'; g.lineWidth = 5; g.strokeRect(-46 + (r() - .5) * 3, -30 + (r() - .5) * 3, 92, 60);
  g.fillStyle = '#fff'; g.fillRect(-32, -18, 34, 26); g.restore();
}
export function sceneBoss(g, lt) {
  const boil = Math.floor(lt * 12), step = Math.floor(lt * 24) / 24;
  const kb = lt / b();
  // camera: push to the gap under the door when the card appears, then push through the opening
  const pushCard = ss(seg(kb, BT.slide - .5, BT.slide + .8)) * (1 - ss(seg(kb, BT.pick, BT.ok)));
  const pushDoor = ei(seg(kb, BT.open, 16));
  g.save();
  g.translate(960, 540);
  const k = 1 + pushCard * .9 + pushDoor * 2.6;
  g.scale(k, k);
  g.translate(-lerp(960, 1080, pushCard) - (1180 - 960) * pushDoor, -lerp(540, 760, pushCard) - (500 - 540) * pushDoor);
  rheroWall(g); crayonFloor(g, boil);
  const glow = seg(kb, BT.still, BT.slide) * .7 + seg(kb, BT.open, 15) * .3;
  door(g, ss(seg(kb, BT.open, 15.2)), glow);
  reader(g, kb >= BT.ok ? 'ok' : kb >= BT.deny && kb < BT.still + .5 ? 'deny' : 'wait', lt);
  // hero (ink): pats pockets, rattles the handle, slumps; picks up the card, swipes
  let a = pose('stand'), hx = 640;
  if (kb < BT.deny) { a = { ...pose('stand'), sL: .3 + .2 * Math.sin(step * 30), eL: 1.4, sR: .3 + .2 * Math.sin(step * 30 + 1), eR: 1.4, head: .3 }; }
  else if (kb < BT.still) { a = mix(pose('stand'), pose('push'), eo(seg(kb, BT.deny - .5, BT.deny))); hx = 760 + Math.sin(step * 60) * 6 * (1 - seg(kb, BT.deny, BT.still)); }
  else if (kb < BT.slide) { a = mix(pose('push'), { ...pose('crouch'), head: .4 }, eo(seg(kb, BT.still, BT.still + 1))); hx = 760; }
  else if (kb < BT.pick) { a = { ...pose('crouch'), head: .55 }; hx = 760; }
  else if (kb < BT.ok) { a = mix({ ...pose('crouch'), head: .55 }, pose('swipe'), eo(seg(kb, BT.pick, BT.pick + .8))); hx = lerp(760, 1290, ss(seg(kb, BT.pick, BT.ok))); }
  else { a = mix(pose('swipe'), pose('shock'), eo(seg(kb, BT.ok, BT.open))); hx = 1290; }
  const J = inkHero(g, hx, 830, 2.4, a, { band: true });
  // the keycard slides out from under the door, into the light
  if (kb >= BT.slide && kb < BT.pick + .4) { const u = eo(seg(kb, BT.slide, BT.slide + 1.1)); crayonCard(g, lerp(1100, 960, u), 842, 0, boil); }
  if (kb >= BT.pick + .4 && kb < BT.open) crayonCard(g, hx + J.AR[2][0] * 2.4, 830 + J.AR[2][1] * 2.4, -.3, boil);
  if (kb >= BT.deny && kb < BT.deny + .6) { g.strokeStyle = '#ff3b30'; g.lineWidth = 10; g.beginPath(); g.moveTo(1460, 340); g.lineTo(1730, 660); g.moveTo(1730, 340); g.lineTo(1460, 660); g.stroke(); }
  // light flood as the door opens (capped at 60 % white)
  g.restore();
  const fl = seg(kb, BT.open + .6, 16) * .6;
  if (fl > 0) { g.fillStyle = `rgba(225,242,255,${fl})`; g.fillRect(0, 0, 1920, 1080); }
}
