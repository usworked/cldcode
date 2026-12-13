// The Baker family, Biscuit the dog, and the living-room props. Held bodies; eyes, brows, mouths and hands act.
import { shape, ink, P, C, INK, G, text, star4, clamp, lerp, mulberry } from './toon.js';
const sin = Math.sin, cos = Math.cos;
function arm(c, sh, hd, sleeve, lw = 26) {
  const mid = [(sh[0] + hd[0]) / 2 + (hd[0] > sh[0] ? 8 : -8), (sh[1] + hd[1]) / 2 + 14];
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(...sh); c.quadraticCurveTo(...mid, ...hd); c.strokeStyle = INK; c.lineWidth = lw + 8; c.stroke();
  c.translate(G.rx, G.ry); c.beginPath(); c.moveTo(...sh); c.quadraticCurveTo(...mid, ...hd); c.strokeStyle = sleeve; c.lineWidth = lw; c.stroke(); c.restore();
}
export function glove(c, x, y, r = 22, rot = 0, pose = 'open') {
  c.save(); c.translate(x, y); c.rotate(rot);
  if (pose === 'fist') shape(c, P.blob([[-r, -r * .7], [r, -r * .8], [r * 1.1, r * .6], [-r, r * .8]]), C.white, { lw: 3.5 });
  else if (pose === 'point') { shape(c, P.blob([[-r, -r * .7], [r * .6, -r * .8], [r * 2.6, -r * .5], [r * 2.6, r * .05], [r * .8, r * .1], [r * .9, r * .8], [-r, r * .8]]), C.white, { lw: 3.5 }); }
  else { shape(c, P.blob([[-r, -r * .5], [-r * .5, -r * 1.6], [0, -r * 1.7], [r * .5, -r * 1.6], [r * .9, -r * 1.2], [r * 1.2, 0], [r, r * .8], [-r, r * .8]]), C.white, { lw: 3.5 });
    c.strokeStyle = INK; c.lineWidth = 2.5; for (const k of [-.3, .2]) { c.beginPath(); c.moveTo(r * k, -r * 1.4); c.lineTo(r * k, -r * .4); c.stroke(); } }
  c.restore();
}
// mouths: flat | o | sing | smile | grin | wobble | tight | frown
function mouth(c, m, x, y, w = 1) {
  c.save(); c.strokeStyle = INK; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath();
  if (m === 'o') { c.ellipse(x, y, 9 * w, 12 * w, 0, 0, 6.283); c.fillStyle = INK; c.fill(); }
  else if (m === 'sing') { c.ellipse(x, y + 4, 16 * w, 22 * w, 0, 0, 6.283); c.fillStyle = INK; c.fill(); c.fillStyle = C.berry; c.beginPath(); c.ellipse(x, y + 16 * w, 9 * w, 6 * w, 0, 0, 6.283); c.fill(); }
  else if (m === 'smile') { c.moveTo(x - 20, y - 4); c.quadraticCurveTo(x, y + 14, x + 20, y - 4); c.stroke(); }
  else if (m === 'grin') { c.moveTo(x - 26, y - 6); c.quadraticCurveTo(x, y + 26, x + 26, y - 6); c.closePath(); c.fillStyle = C.white; c.fill(); c.stroke(); }
  else if (m === 'wobble') { c.moveTo(x - 18, y); for (let k = 1; k <= 4; k++) c.lineTo(x - 18 + k * 9, y + (k % 2 ? -5 : 5)); c.stroke(); }
  else if (m === 'tight') { c.moveTo(x - 10, y); c.lineTo(x + 10, y); c.stroke(); }
  else if (m === 'frown') { c.moveTo(x - 18, y + 6); c.quadraticCurveTo(x, y - 10, x + 18, y + 6); c.stroke(); }
  else { c.moveTo(x - 15, y); c.lineTo(x + 15, y); c.stroke(); }
  c.restore();
}
function eyes(c, o, hx, hy, rx, ry, glasses) {
  const lx = (o.look?.[0] || 0) * 8, ly = (o.look?.[1] || 0) * 8, wide = o.wide ? 1.3 : 1;
  for (const sx of [-1, 1]) {
    const ex = hx + sx * rx * .36, ey = hy - ry * .1;
    const shut = o.blink || (o.wink && sx > 0) || o.serene;
    if (shut) { c.save(); c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); o.serene ? c.arc(ex, ey + 4, 11, Math.PI * 1.1, Math.PI * 1.9) : (c.moveTo(ex - 12, ey), c.lineTo(ex + 12, ey)); c.stroke(); c.restore(); }
    else { shape(c, P.ell(ex, ey, 13 * wide, 17 * wide * (o.squint ? .5 : 1)), C.white, { lw: 3, noreg: true });
      c.fillStyle = INK; c.beginPath(); c.arc(ex + lx, ey + 2 + ly, 6.5, 0, 6.283); c.fill(); }
    const w = o.worry ?? 0, an = o.angry ?? 0; c.save(); c.strokeStyle = INK; c.lineWidth = 4.5; c.lineCap = 'round';
    c.beginPath(); c.moveTo(ex - sx * 14, ey - 30 - w * 10 + an * 10); c.lineTo(ex + sx * 16, ey - 28 + w * 4 - an * 6); c.stroke(); c.restore();
    if (glasses) { c.save(); c.strokeStyle = INK; c.lineWidth = 3.5; c.beginPath(); c.arc(ex, ey, 22, 0, 6.283); c.stroke(); c.restore(); }
  }
  if (glasses) ink(c, P.line([[hx - rx * .36 + 22, hy - ry * .1], [hx + rx * .36 - 22, hy - ry * .1]]), 3);
}
// ---------- the family. k: gpa | gma | dad | mom | kid. Origin = feet on the floor.
const SPEC = {
  gpa: { skin: C.fleshA, top: C.mustard, bot: C.greyD, rx: 64, ry: 74, h: 1, hair: 'bald', glasses: 1, stache: 1 },
  gma: { skin: C.fleshB, top: C.plum, bot: C.plum, rx: 58, ry: 70, h: .93, hair: 'bun', glasses: 1, pearls: 1, dress: 1 },
  dad: { skin: C.fleshC, top: C.berry, bot: C.navy, rx: 62, ry: 80, h: 1.06, hair: 'short', jumper: 1 },
  mom: { skin: C.fleshA, top: C.teal, bot: C.teal, rx: 56, ry: 72, h: 1, hair: 'bob', dress: 1 },
  kid: { skin: C.fleshB, top: C.tomato, bot: C.tomato, rx: 60, ry: 64, h: .72, hair: 'pigtails', dress: 1 },
};
export function member(c, o) {
  const S = SPEC[o.k], s = (o.s || 1);
  c.save(); c.translate(o.x, o.y + (o.hop || 0)); c.scale(s * (o.flip ? -1 : 1), s); if (o.rot) c.rotate(o.rot);
  const hgt = S.h, wY = -150 * hgt, shY = -290 * hgt, hy = shY - S.ry - 4;
  // legs / dress
  if (S.dress) shape(c, P.poly([[-58, shY + 40], [58, shY + 40], [90, -40], [-90, -40]]), S.bot);
  shape(c, P.rect(-40, wY + (S.dress ? 80 : 0), 30, -wY - (S.dress ? 80 : 0) - 14), S.dress ? S.skin : S.bot); shape(c, P.rect(10, wY + (S.dress ? 80 : 0), 30, -wY - (S.dress ? 80 : 0) - 14), S.dress ? S.skin : S.bot);
  shape(c, P.ell(-28, -12, 32, 15), INK, { lw: 2 }); shape(c, P.ell(28, -12, 32, 15), INK, { lw: 2 });
  if (S.dress) shape(c, P.poly([[-58, shY + 40], [58, shY + 40], [96, -30], [-96, -30]]), S.bot);
  // torso
  shape(c, P.blob([[-64, shY], [64, shY], [72, wY], [-72, wY]]), S.top, { shade: x => { x.fillStyle = 'rgba(0,0,0,.12)'; x.fillRect(12, shY - 20, 100, 300); } });
  if (S.jumper) { c.save(); c.strokeStyle = C.white; c.lineWidth = 7; c.beginPath(); for (let k = 0; k <= 8; k++) c.lineTo(-64 + k * 16 + G.rx, shY + 60 + (k % 2 ? -14 : 0) + G.ry); c.stroke(); c.restore(); star4(c, 0, shY + 104, 18, 0, C.white); }
  if (o.k === 'gpa') { c.fillStyle = INK; c.fillRect(-3, shY, 6, wY - shY); for (let k = 0; k < 3; k++) { c.beginPath(); c.arc(14, shY + 30 + k * 40, 5, 0, 6.283); c.fill(); } }
  // neck, head
  shape(c, P.rect(-14, hy + S.ry - 12, 28, shY - (hy + S.ry) + 18), S.skin, { lw: 3 });
  if (S.hair === 'bob') shape(c, P.blob([[-S.rx - 18, hy + 50], [-S.rx - 12, hy - 50], [0, hy - S.ry - 22], [S.rx + 12, hy - 50], [S.rx + 18, hy + 50]]), INK, { lw: 2 });
  if (S.hair === 'pigtails') for (const sx of [-1, 1]) { shape(c, P.ell(sx * (S.rx + 26), hy - 10, 26, 38, sx * .4), C.coral); shape(c, P.ell(sx * (S.rx + 4), hy - 34, 10, 10), C.pine, { lw: 2 }); }
  if (S.hair === 'bun') shape(c, P.ell(0, hy - S.ry - 18, 34, 28), C.grey);
  shape(c, P.ell(0, hy, S.rx, S.ry), S.skin, { shade: x => { x.fillStyle = 'rgba(0,0,0,.1)'; x.beginPath(); x.ellipse(30, hy + 10, S.rx, S.ry, 0, 0, 6.283); x.fill(); } });
  if (o.flush) { c.save(); c.globalAlpha = .5 * o.flush; c.fillStyle = C.berry; for (const sx of [-1, 1]) { c.beginPath(); c.ellipse(sx * S.rx * .55, hy + S.ry * .25, 16, 10, 0, 0, 6.283); c.fill(); } c.restore(); }
  if (o.green) { c.save(); c.globalAlpha = .55 * o.green; c.fillStyle = C.lime; c.beginPath(); c.ellipse(0, hy, S.rx, S.ry, 0, 0, 6.283); c.fill(); c.restore(); }
  eyes(c, o, 0, hy, S.rx, S.ry, S.glasses);
  c.save(); c.strokeStyle = INK; c.lineWidth = 3.5; c.beginPath(); c.moveTo(-4, hy + S.ry * .08); c.quadraticCurveTo(12, hy + S.ry * .2, -2, hy + S.ry * .28); c.stroke(); c.restore();
  if (S.stache) shape(c, P.blob([[-40, hy + S.ry * .42], [0, hy + S.ry * .3], [40, hy + S.ry * .42], [20, hy + S.ry * .5], [0, hy + S.ry * .44], [-20, hy + S.ry * .5]]), C.white, { lw: 2.5 });
  mouth(c, o.mouth || 'flat', 0, hy + S.ry * .58, o.k === 'kid' ? .8 : 1);
  if (S.hair === 'bald') for (const sx of [-1, 1]) shape(c, P.blob([[sx * S.rx * .8, hy - 30], [sx * (S.rx + 18), hy - 20], [sx * (S.rx + 10), hy + 10], [sx * S.rx, hy + 5]]), C.white, { lw: 2.5 });
  if (S.hair === 'short') shape(c, P.blob([[-S.rx - 4, hy - 10], [-S.rx + 6, hy - S.ry + 4], [0, hy - S.ry - 18], [S.rx - 6, hy - S.ry + 4], [S.rx + 4, hy - 10], [S.rx - 14, hy - S.ry + 24], [-S.rx + 14, hy - S.ry + 24]]), C.dad, { lw: 3 });
  if (S.hair === 'bob') shape(c, P.blob([[-S.rx - 8, hy - 8], [-S.rx + 4, hy - S.ry + 4], [0, hy - S.ry - 12], [S.rx - 4, hy - S.ry + 4], [S.rx + 8, hy - 8], [S.rx - 20, hy - S.ry + 30], [-S.rx + 10, hy - S.ry + 36]]), INK, { lw: 2 });
  if (S.hair === 'pigtails') shape(c, P.blob([[-S.rx, hy - 14], [0, hy - S.ry - 14], [S.rx, hy - 14], [S.rx - 10, hy - S.ry + 24], [-S.rx + 10, hy - S.ry + 24]]), C.coral, { lw: 3 });
  if (S.hair === 'bun') shape(c, P.blob([[-S.rx - 2, hy - 6], [0, hy - S.ry - 8], [S.rx + 2, hy - 6], [S.rx - 14, hy - S.ry + 22], [-S.rx + 14, hy - S.ry + 22]]), C.grey, { lw: 3 });
  if (o.hat) { shape(c, P.poly([[-S.rx + 4, hy - S.ry + 16], [S.rx - 4, hy - S.ry + 16], [S.rx + 20, hy - S.ry - 110], [-S.rx + 10, hy - S.ry - 10]]), C.berry); shape(c, P.rect(-S.rx, hy - S.ry + 4, S.rx * 2, 26), C.snow, { lw: 3 }); shape(c, P.ell(S.rx + 20, hy - S.ry - 110, 18, 18), C.snow, { lw: 3 }); }
  if (S.pearls) { c.fillStyle = C.snow; for (let k = -3; k <= 3; k++) { c.beginPath(); c.arc(k * 13 + G.rx * .5, shY + 16 + (9 - k * k) * 1.3 * 0 + Math.abs(k) * -2 + 10, 6, 0, 6.283); c.fill(); } }
  if (o.sweat) shape(c, P.blob([[S.rx * .7, hy - 30], [S.rx * .86, hy - 4], [S.rx * .7, hy + 6], [S.rx * .56, hy - 4]]), C.powder, { lw: 2.5 });
  if (o.cup) { shape(c, P.ell(S.rx + 6, hy, 14, 22), S.skin, { lw: 3 }); }   // ear cupped
  // arms + hands. default: holding a hymn book
  const hl = o.hl || [-40, shY + 80], hr = o.hr || [40, shY + 80];
  if (o.book !== false && !o.hl && !o.hr) shape(c, P.poly([[-56, shY + 50], [56, shY + 50], [50, shY + 120], [-50, shY + 120]]), C.berry, { lw: 4, shade: x => { x.fillStyle = C.cream; x.fillRect(-50, shY + 54, 100, 8); } });
  arm(c, [-60, shY + 16], hl, S.top); arm(c, [60, shY + 16], hr, S.top);
  glove(c, hl[0], hl[1], 20, o.hlr || 0, o.hlp || 'fist'); glove(c, hr[0], hr[1], 20, o.hrr || 0, o.hrp || 'fist');
  c.restore();
}
// head-and-shoulders anchor (for close-ups): world y of a member's head centre
export const headY = (k, y, s = 1) => y + s * (-290 * SPEC[k].h - SPEC[k].ry - 4);
// ---------- Biscuit, sitting
export function dog(c, o) {
  const s = o.s || 1; c.save(); c.translate(o.x, o.y + (o.hop || 0)); c.scale(s * (o.flip ? -1 : 1), s);
  const wag = sin((o.t || 0) * (o.wag || 0) * 6.283) * .5;
  c.save(); c.translate(70, -40); c.rotate(-.8 + wag); shape(c, P.blob([[0, -10], [70, -30], [80, -18], [4, 10]]), C.sand); c.restore();
  shape(c, P.blob([[-70, 0], [-60, -140], [0, -170], [60, -140], [76, 0]]), C.sand, { shade: x => { x.fillStyle = 'rgba(0,0,0,.1)'; x.fillRect(10, -200, 100, 200); } });
  shape(c, P.ell(-30, -8, 26, 14), C.sand); shape(c, P.ell(30, -8, 26, 14), C.sand);
  const hy = -210;
  for (const sx of [-1, 1]) { c.save(); c.translate(sx * 52, hy - 30); c.rotate(sx * (.3 + (o.ears || 0) * -.9)); shape(c, P.ell(0, 40, 22, 52), C.dad); c.restore(); }
  shape(c, P.ell(0, hy, 66, 60), C.sand);
  shape(c, P.ell(0, hy + 34, 38, 26), C.cream);
  eyes(c, { look: o.look, wide: o.wide, blink: o.blink, worry: o.worry ?? .5, squint: o.squint }, 0, hy - 6, 60, 54, false);
  shape(c, P.ell(0, hy + 22, 14, 10), INK, { lw: 2 });
  if (o.paws) { shape(c, P.ell(-22, hy + 30, 22, 16), C.sand); shape(c, P.ell(22, hy + 30, 22, 16), C.sand); }
  else mouth(c, o.mouth || 'smile', 0, hy + 42, .7);
  shape(c, P.rect(-46, hy + 56, 92, 14), C.berry, { lw: 3 }); shape(c, P.ell(0, hy + 78, 10, 10), C.mustard, { lw: 2.5 });
  c.restore();
}
// ---------- the room ----------
export function tree(c, x, y, s = 1, droop = 0, t = 0) {
  c.save(); c.translate(x, y); c.scale(s, s);
  shape(c, P.rect(-24, -60, 48, 60), C.dad); shape(c, P.poly([[-60, 0], [60, 0], [50, -70], [-50, -70]]), C.berry);
  for (const [w, yy] of [[260, -70], [210, -230], [150, -370]]) shape(c, P.poly([[-w, yy], [w, yy], [0, yy - 230]]), C.pine, { shade: x => { x.fillStyle = 'rgba(0,0,0,.15)'; x.fillRect(0, yy - 240, 300, 240); } });
  const r = mulberry(5); const cols = [C.tomato, C.mustard, C.powder, C.coral, C.snow];
  for (let k = 0; k < 16; k++) { const yy = -90 - r() * 480, w = 230 * (1 - (-yy - 60) / 620); const bx = (r() * 2 - 1) * w * .8;
    const on = Math.floor(t * 3 + k) % 3; shape(c, P.ell(bx, yy, 13, 13), on || !t ? cols[k % 5] : C.cream, { lw: 2.5 }); }
  c.save(); c.translate(0, -605); c.rotate(droop * 1.3); star4(c, droop * 60, droop * 20, 50, 0, C.mustard); c.restore();
  c.restore();
}
export function candle(c, x, y, s = 1, o = {}) {
  c.save(); c.translate(x, y); c.scale(s, s);
  shape(c, P.ell(0, 0, 50, 14), C.mustard); shape(c, P.rect(-18, -150, 36, 150), C.snow);
  if (!o.out) { const b = o.bend || 0, fl = 1 + sin(G.tick * 2.1) * .08;
    c.save(); c.translate(0, -156); c.rotate(b); shape(c, P.blob([[-12, 0], [-14 * fl, -30], [0, -64 * fl], [14 * fl, -30], [12, 0]]), o.green ? C.lime : C.mustard, { lw: 3 }); shape(c, P.ell(0, -14, 5, 10), o.green ? C.pine : C.tomato, { lw: 0 }); c.restore(); }
  else { c.save(); c.globalAlpha = .6; c.strokeStyle = C.grey; c.lineWidth = 6; c.beginPath(); c.moveTo(0, -160); for (let k = 1; k < 6; k++) c.lineTo(sin(k * 1.8 + G.t * 4) * 14, -160 - k * 30); c.stroke(); c.restore(); }
  c.restore();
}
export function piano(c, x, y, s = 1) {
  c.save(); c.translate(x, y); c.scale(s, s);
  shape(c, P.rect(-260, -400, 520, 400), C.dad, { shade: x => { x.fillStyle = 'rgba(0,0,0,.15)'; x.fillRect(100, -400, 160, 400); } });
  shape(c, P.rect(-250, -210, 500, 46), C.snow); c.fillStyle = INK; for (let k = 0; k < 14; k++) if (k % 7 !== 2 && k % 7 !== 6) c.fillRect(-236 + k * 35 + 22, -210, 16, 28);
  for (let k = 0; k < 15; k++) { c.fillRect(-250 + k * 34, -210, 2, 46); }
  shape(c, P.rect(-120, -360, 240, 110), C.snow, { lw: 3 }); c.fillStyle = INK; for (let k = 0; k < 5; k++) c.fillRect(-100, -340 + k * 18, 200, 2);
  c.restore();
}
export function window_(c, x, y, w, h, open = 0, t = 0) {
  shape(c, P.rect(x - 16, y - 16, w + 32, h + 32), C.snow);
  c.fillStyle = C.navy; c.fillRect(x, y, w, h);
  const r = mulberry(11); c.fillStyle = C.snow; for (let k = 0; k < 40; k++) { const sx = x + ((r() * w + t * (20 + open * 300)) % w), sy = y + ((r() * h + t * (60 + open * 160)) % h); c.beginPath(); c.arc(sx, sy, 3 + r() * 4, 0, 6.283); c.fill(); }
  shape(c, P.rect(x - 20, y + h * .78, w + 40, h * .22 + 18), C.snow);
  if (open) { c.save(); c.translate(x, y); c.scale(1 - open * .85, 1); shape(c, P.rect(0, 0, w / 2, h), null, { lw: 8 }); c.restore(); c.save(); c.translate(x + w, y); c.scale(1 - open * .85, 1); shape(c, P.rect(-w / 2, 0, w / 2, h), null, { lw: 8 }); c.restore(); }
  else { ink(c, P.rect(x, y, w, h), 8); ink(c, P.line([[x + w / 2, y], [x + w / 2, y + h]]), 6); ink(c, P.line([[x, y + h / 2], [x + w, y + h / 2]]), 6); }
}
export function wreath(c, x, y, r = 90, wilt = 0) {
  c.save(); c.translate(x, y);
  for (let k = 0; k < 14; k++) { const a = k / 14 * 6.283, dy = wilt * (1 + sin(a)) * 40; shape(c, P.ell(cos(a) * r, sin(a) * r + dy, 34, 22, a + 1.57 + wilt * .8), wilt > .5 ? C.olive : C.pine, { lw: 2.5 }); }
  for (let k = 0; k < 5; k++) { const a = k / 5 * 6.283 + .3; shape(c, P.ell(cos(a) * r, sin(a) * r + wilt * 60, 11, 11), C.berry, { lw: 2 }); }
  c.translate(0, r + wilt * 60); c.rotate(wilt * .9); shape(c, P.poly([[0, 0], [-40, -20], [-40, 20]]), C.tomato); shape(c, P.poly([[0, 0], [40, -20], [40, 20]]), C.tomato); shape(c, P.ell(0, 0, 12, 12), C.tomato);
  c.restore();
}
export function cloud(c, x, y, s = 1, a = 1, t = 0) {
  c.save(); c.globalAlpha = a; c.translate(x, y); c.scale(s, s);
  const r = mulberry(21); for (let k = 0; k < 9; k++) { const bx = (r() - .5) * 360 + sin(t * 2 + k) * 14, by = (r() - .5) * 120 + cos(t * 1.6 + k) * 10; shape(c, P.ell(bx, by, 70 + r() * 50, 50 + r() * 30), k % 3 ? C.lime : C.olive, { lw: 3, noreg: k % 2 === 0 }); }
  c.restore();
}
export function sprouts(c, x, y, s = 1) {
  c.save(); c.translate(x, y); c.scale(s, s); const r = mulberry(4);
  for (let k = 0; k < 14; k++) { const bx = (r() - .5) * 300, by = -30 - r() * 70 - (1 - Math.abs(bx) / 160) * 40; shape(c, P.ell(bx, by, 34, 30), k % 2 ? C.pine : C.lime, { lw: 3 }); ink(c, P.line([[bx - 14, by], [bx + 12, by - 6]]), 2.5); }
  shape(c, P.blob([[-200, -40], [200, -40], [150, 60], [-150, 60]]), C.snow, { shade: x => { x.fillStyle = C.powder; x.fillRect(-200, -10, 400, 12); } });
  c.restore();
}
export function hearingAid(c, x, y, s = 1, on = 0) {
  c.save(); c.translate(x, y); c.scale(s, s);
  shape(c, P.blob([[-40, -120], [30, -140], [60, -60], [40, 60], [-20, 80], [-50, 0]]), C.pink);
  shape(c, P.rect(-30, -30, 60, 90), C.cream, { lw: 3 }); shape(c, P.rect(-14, on ? -20 : 14, 28, 34), on ? C.lime : C.tomato, { lw: 3 });
  text(c, on ? 'ON' : 'OFF', 0, 110, { size: 46, fill: C.cream, plate: INK });
  c.restore();
}
export function cushion(c, x, y, s = 1, tag = true) {
  c.save(); c.translate(x, y); c.scale(s, s);
  shape(c, P.blob([[-140, -20], [-100, -90], [60, -100], [130, -40], [120, 40], [-120, 50]]), C.pink, { shade: x => { x.fillStyle = 'rgba(0,0,0,.1)'; x.fillRect(0, -100, 200, 200); } });
  shape(c, P.rect(130, -24, 90, 40), C.pink);
  if (tag) { ink(c, P.line([[200, -10], [260, -110]]), 3); c.save(); c.translate(270, -150); c.rotate(-.2); shape(c, P.rect(-90, -40, 180, 80), C.cream, { lw: 3 }); text(c, 'SEALED', 0, 4, { size: 36, fill: C.berry, plate: null, font: 'Alfa Slab One' }); c.restore(); }
  c.restore();
}
export function stocking(c, x, y, s = 1, col = C.tomato) { c.save(); c.translate(x, y); c.scale(s, s); shape(c, P.blob([[-30, 0], [30, 0], [30, 120], [70, 150], [60, 190], [-10, 190], [-30, 140]]), col); shape(c, P.rect(-40, -20, 80, 36), C.snow, { lw: 3 }); c.restore(); }
