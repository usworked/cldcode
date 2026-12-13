// Yusuf, his father, and the office props. Held bodies; eyes, hands and mouths do the acting.
import { shape, shadow, ink, P, C, INK, G, text, star4, clamp, lerp, mulberry } from './toon.js';
const sin = Math.sin, cos = Math.cos;
const tw = t => Math.floor(t * 12) / 12;           // on twos
function arm(c, sh, hd, sleeve, lw = 28) {
  const mid = [(sh[0] + hd[0]) / 2 + (hd[0] > sh[0] ? 8 : -8), (sh[1] + hd[1]) / 2 + 14];
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(...sh); c.quadraticCurveTo(...mid, ...hd); c.strokeStyle = INK; c.lineWidth = lw + 8; c.stroke();
  c.translate(G.rx, G.ry); c.beginPath(); c.moveTo(...sh); c.quadraticCurveTo(...mid, ...hd); c.strokeStyle = sleeve; c.lineWidth = lw; c.stroke(); c.restore();
}
export function glove(c, x, y, r = 22, rot = 0, pose = 'open') {
  c.save(); c.translate(x, y); c.rotate(rot);
  if (pose === 'fist') shape(c, P.blob([[-r, -r * .7], [r, -r * .8], [r * 1.1, r * .6], [-r, r * .8]]), C.white, { lw: 3.5 });
  else { shape(c, P.blob([[-r, -r * .5], [-r * .5, -r * 1.6], [0, -r * 1.7], [r * .5, -r * 1.6], [r * .9, -r * 1.2], [r * 1.2, 0], [r, r * .8], [-r, r * .8]]), C.white, { lw: 3.5 });
    c.strokeStyle = INK; c.lineWidth = 2.5; for (const k of [-.3, .2]) { c.beginPath(); c.moveTo(r * k, -r * 1.4); c.lineTo(r * k, -r * .4); c.stroke(); } }
  c.restore();
}
function face(c, o, hx, hy, rx, ry) {
  const lx = (o.look?.[0] || 0) * 8, ly = (o.look?.[1] || 0) * 8, bl = o.blink ? .12 : 1, wide = o.wide ? 1.3 : 1;
  for (const sx of [-1, 1]) {
    shape(c, P.ell(hx + sx * rx * .36, hy - ry * .08, 13 * wide, 17 * wide * bl), C.white, { lw: 3, noreg: true });
    if (bl > .5) { c.fillStyle = INK; c.beginPath(); c.arc(hx + sx * rx * .36 + lx, hy - ry * .04 + ly, 6.5, 0, 6.283); c.fill(); }
    // brows: worried = inner end up
    const w = o.worry ?? 0; c.strokeStyle = INK; c.lineWidth = 4; c.lineCap = 'round';
    c.beginPath(); c.moveTo(hx + sx * rx * .2, hy - ry * .38 - w * 10); c.lineTo(hx + sx * rx * .55, hy - ry * .34 + w * 4); c.stroke();
  }
  c.strokeStyle = INK; c.lineWidth = 3.5; c.beginPath(); c.moveTo(hx - 4, hy + ry * .05); c.quadraticCurveTo(hx + 10, hy + ry * .18, hx - 2, hy + ry * .26); c.stroke();
  const m = o.mouth || 'flat';
  c.beginPath();
  if (m === 'o') { c.ellipse(hx, hy + ry * .52, 8, 11, 0, 0, 6.283); c.fillStyle = INK; c.fill(); }
  else if (m === 'smile') { c.moveTo(hx - 18, hy + ry * .45); c.quadraticCurveTo(hx, hy + ry * .62, hx + 18, hy + ry * .45); c.stroke(); }
  else if (m === 'wobble') { c.moveTo(hx - 16, hy + ry * .52); for (let k = 1; k <= 4; k++) c.lineTo(hx - 16 + k * 8, hy + ry * .52 + (k % 2 ? -4 : 4)); c.stroke(); }
  else { c.moveTo(hx - 14, hy + ry * .5); c.lineTo(hx + 14, hy + ry * .5); c.stroke(); }
}
function kufi(c, hx, top, rx) {
  shape(c, P.blob([[hx - rx * .92, top + 34], [hx - rx * .8, top - 6], [hx, top - 22], [hx + rx * .8, top - 6], [hx + rx * .92, top + 34]]), C.white, { lw: 3.5 });
  c.fillStyle = C.sand; for (let k = 0; k < 5; k++) { c.beginPath(); c.arc(hx - rx * .6 + k * rx * .3 + G.rx, top + 14 + G.ry, 4, 0, 6.283); c.fill(); }
}
// ---------- front view figure: who = 'boy' | 'dad'. origin = feet on ground (or waist when seated)
export function person(c, o) {
  const dad = o.who === 'dad', s = o.s || 1;
  c.save(); c.translate(o.x, o.y); c.scale(s * (o.flip ? -1 : 1), s);
  const skin = dad ? C.dad : C.skin, top = dad ? C.olive : C.tomato, bottom = dad ? C.olive : C.navy;
  const seated = o.pose === 'sit', kneel = o.pose === 'kneel';
  const base = seated ? 150 : kneel ? 70 : 0;     // lift the body when the legs are hidden
  const hy = -330 + base - (dad ? 40 : 0), hrx = dad ? 58 : 62, hry = dad ? 78 : 72;
  const shY = -250 + base - (dad ? 30 : 0), wY = -130 + base;
  if (!seated && !kneel) {
    shape(c, P.rect(-46, wY, 38, 110 - (dad ? 0 : 0)), bottom); shape(c, P.rect(8, wY, 38, 110), bottom);
    shape(c, P.ell(-30, -12, 34, 16), INK, { lw: 2 }); shape(c, P.ell(30, -12, 34, 16), INK, { lw: 2 });
  }
  if (kneel) { shape(c, P.blob([[-70, wY], [70, wY], [80, 0], [-80, 0]]), bottom); }
  // arms behind torso? hands are targets (local units)
  const hl = o.hl || [-80, wY + 40], hr = o.hr || [80, wY + 40];
  if (o.armsBehind) { arm(c, [-56, shY + 14], hl, top); arm(c, [56, shY + 14], hr, top); }
  // torso
  shape(c, P.blob([[-62, shY], [62, shY], [70, wY - 10], [56, wY + 6], [-56, wY + 6], [-70, wY - 10]]), top,
    { shade: x => { x.fillStyle = 'rgba(0,0,0,.12)'; x.fillRect(10, shY - 20, 100, 300); } });
  if (!dad) { c.fillStyle = C.mustard; c.fillRect(-66 + G.rx, shY + 50 + G.ry, 132, 14); c.fillRect(-66 + G.rx, shY + 76 + G.ry, 132, 8); }
  else { shape(c, P.rect(-30, shY + 30, 26, 30), C.sand, { lw: 3 }); c.fillStyle = INK; c.fillRect(-2, shY + 5, 4, wY - shY); }
  // neck + head
  shape(c, P.rect(-16, hy + hry - 14, 32, shY - (hy + hry) + 22), skin, { lw: 3 });
  if (o.back) {
    shape(c, P.ell(0, hy, hrx, hry), skin);
  } else {
    shape(c, P.ell(0, hy, hrx, hry), skin, { shade: x => { x.fillStyle = 'rgba(0,0,0,.1)'; x.beginPath(); x.ellipse(30, hy + 10, hrx, hry, 0, 0, 6.283); x.fill(); } });
    if (dad) shape(c, P.blob([[-hrx + 4, hy + 6], [-hrx * .6, hy + hry + 18], [0, hy + hry + 30], [hrx * .6, hy + hry + 18], [hrx - 4, hy + 6], [hrx * .5, hy + hry * .7], [-hrx * .5, hy + hry * .7]]), C.ink, { lw: 2 });
    face(c, o, 0, hy, hrx, hry);
  }
  kufi(c, 0, hy - hry + 6, hrx);
  if (o.sweat) { shape(c, P.blob([[hrx * .7, hy - 30], [hrx * .85, hy - 6], [hrx * .7, hy + 4], [hrx * .58, hy - 6]]), C.powder, { lw: 2.5 }); }
  if (!o.armsBehind) { arm(c, [-58, shY + 16], hl, top); arm(c, [58, shY + 16], hr, top); }
  if (!o.back || o.handsShow) { glove(c, hl[0], hl[1], 22, o.hlr || 0, o.hlp || 'open'); glove(c, hr[0], hr[1], 22, o.hrr || 0, o.hrp || 'open'); }
  c.restore();
}
// ---------- profile run (on twos)
export function runner(c, o) {
  const ph = tw(o.t) * (o.speed || 11), s = o.s || 1, dad = o.who === 'dad';
  c.save(); c.translate(o.x, o.y); c.scale(s * (o.f || 1), s);
  const top = dad ? C.olive : C.tomato, skin = dad ? C.dad : C.skin, bounce = Math.abs(sin(ph)) * 16;
  c.translate(0, -bounce);
  const leg = (a, col) => { const k = [sin(a) * 50, -120 + 70], f = [sin(a) * 90 + (cos(a) < 0 ? -20 : 0), -10 - Math.max(0, cos(a)) * 30];
    c.save(); c.lineCap = 'round'; c.strokeStyle = INK; c.lineWidth = 40; c.beginPath(); c.moveTo(0, -130); c.lineTo(...k); c.lineTo(...f); c.stroke();
    c.translate(G.rx, G.ry); c.strokeStyle = col; c.lineWidth = 30; c.beginPath(); c.moveTo(0, -130); c.lineTo(...k); c.lineTo(...f); c.stroke(); c.restore();
    shape(c, P.ell(f[0] + 18, f[1] + 6, 30, 14), INK, { lw: 2 }); };
  leg(ph + Math.PI, '#253048'); arm(c, [0, -240], [sin(ph) * 70 - 10, -170 + Math.abs(cos(ph)) * 20], top);
  leg(ph, C.navy);
  c.save(); c.rotate(.18);
  shape(c, P.blob([[-50, -260], [50, -255], [58, -130], [-50, -126]]), top);
  if (!dad) { c.fillStyle = C.mustard; c.fillRect(-54 + G.rx, -210 + G.ry, 110, 12); }
  shape(c, P.blob([[-50, -410], [30, -420], [70, -380], [86, -340], [64, -320], [60, -280], [-10, -270], [-60, -330]]), skin);
  c.fillStyle = C.white; c.beginPath(); c.ellipse(40, -365, 12, 16, 0, 0, 6.283); c.fill(); c.fillStyle = INK; c.beginPath(); c.arc(46, -364, 6, 0, 6.283); c.fill();
  c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.moveTo(30, -395 - (o.worry ? 8 : 0)); c.lineTo(54, -388); c.stroke();
  c.beginPath(); c.ellipse(62, -300, 7, 9, 0, 0, 6.283); c.fillStyle = INK; c.fill();
  shape(c, P.blob([[-56, -380], [-40, -430], [20, -440], [56, -414], [40, -394]]), C.white, { lw: 3.5 });
  c.restore();
  glove(c, sin(ph + Math.PI) * 70 - 10, -165, 20, 0, 'fist'); arm(c, [0, -240], [sin(ph + Math.PI) * 70 - 10, -170], top);
  glove(c, sin(ph + Math.PI) * 70 - 10, -168, 20, 0, 'fist');
  c.restore();
}
// ---------- props ----------
export function desk(c, x, y, w = 520, col = C.teal) {
  shadow(c, P.rect(x - w / 2, y, w, 240));
  shape(c, P.rect(x - w / 2 - 20, y - 26, w + 40, 30), C.sand);
  shape(c, P.rect(x - w / 2, y, w, 240), col);
  shape(c, P.rect(x + w / 2 - 170, y + 30, 140, 60, 6), C.oat, { lw: 3 }); shape(c, P.rect(x + w / 2 - 170, y + 110, 140, 60, 6), C.oat, { lw: 3 });
  c.fillStyle = INK; c.fillRect(x + w / 2 - 115, y + 56, 30, 7); c.fillRect(x + w / 2 - 115, y + 136, 30, 7);
}
export function lamp(c, x, y, on = 1, flick = 0) {
  if (on > 0) { c.save(); c.globalAlpha = .28 * on * (1 - flick); c.fillStyle = '#fff2b8'; c.beginPath(); c.moveTo(x + 70, y - 150); c.lineTo(x + 270, y + 20); c.lineTo(x - 60, y + 20); c.closePath(); c.fill(); c.restore(); }
  shape(c, P.ell(x, y - 6, 60, 14), INK, { lw: 2 });
  ink(c, P.line([[x, y - 10], [x - 20, y - 150], [x + 40, y - 210]]), 8);
  shape(c, P.poly([[x + 10, y - 230], [x + 80, y - 200], [x + 130, y - 120], [x + 20, y - 150]]), C.mustard);
}
export function phone(c, x, y, s = 1, ring = 0, col = C.tomato) {
  c.save(); c.translate(x, y); c.scale(s, s); const j = ring ? (G.tick % 2 ? -8 : 8) : 0;
  shape(c, P.blob([[-90, 0], [-70, -80], [70, -80], [90, 0]]), col);
  shape(c, P.ell(0, -40, 44, 30), C.cream, { lw: 3 }); c.fillStyle = INK; for (let k = 0; k < 8; k++) { const a = k * .7 - 1; c.beginPath(); c.arc(cos(a) * 30, -40 + sin(a) * 20, 4, 0, 6.283); c.fill(); }
  c.translate(0, -ring * 26 + (ring ? Math.abs(j) : 0)); c.rotate(ring ? j * .01 : 0);
  shape(c, P.blob([[-110, -96], [-80, -120], [80, -120], [110, -96], [80, -84], [-80, -84]]), col);
  c.restore();
  if (ring) for (let k = 0; k < 3; k++) ink(c, P.line([[x + (k - 1) * 70 * s, y - 150 * s], [x + (k - 1) * 100 * s, y - 210 * s]]), 5);
}
export function clock(c, x, y, r, mins = 58, secs = 0) {
  shadow(c, P.ell(x, y, r, r)); shape(c, P.ell(x, y, r, r), C.cream, { lw: 6 });
  c.fillStyle = INK; for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; c.beginPath(); c.arc(x + cos(a) * r * .82, y + sin(a) * r * .82, r * .04, 0, 6.283); c.fill(); }
  const hand = (a, l, w, col = INK) => { c.save(); c.strokeStyle = col; c.lineCap = 'round'; c.lineWidth = w; c.beginPath(); c.moveTo(x, y); c.lineTo(x + sin(a) * l, y - cos(a) * l); c.stroke(); c.restore(); };
  hand((9 + mins / 60) / 12 * 6.283, r * .5, r * .07); hand(mins / 60 * 6.283, r * .75, r * .05); hand(Math.floor(secs) / 60 * 6.283, r * .82, r * .02, C.tomato);
  c.fillStyle = INK; c.beginPath(); c.arc(x, y, r * .06, 0, 6.283); c.fill();
}
export function elevator(c, x, y, open = 0, needle = 0, light = 0) {
  shape(c, P.rect(x - 220, y - 560, 440, 560), C.greyD, { lw: 6 });
  c.fillStyle = '#151a28'; c.fillRect(x - 190 + G.rx, y - 520 + G.ry, 380, 520);
  const d = 190 * open;
  shape(c, P.rect(x - 190 - d, y - 520, 190, 520), C.grey); shape(c, P.rect(x + d, y - 520, 190, 520), C.grey);
  // indicator dial
  shape(c, P.blob([[x - 120, y - 580], [x, y - 680], [x + 120, y - 580]]), C.mustard);
  c.fillStyle = INK; c.font = '22px "Jost"'; c.textAlign = 'center'; for (let k = 0; k < 7; k++) { const a = -Math.PI + k * Math.PI / 6; c.fillText(String(k * 2 + 1), x + cos(a) * 82, y - 585 + sin(a) * 70); }
  const a = -Math.PI + needle * Math.PI; c.strokeStyle = C.tomato; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y - 590); c.lineTo(x + cos(a) * 80, y - 590 + sin(a) * 80); c.stroke();
  shape(c, P.ell(x + 280, y - 280, 30, 30), light ? '#ffe680' : C.oat, { lw: 4 });
  if (light) star4(c, x + 280, y - 280, 70 * light, G.t * 2, '#fff4b0');
}
export function lightRow(c, x0, x1, y, on = [1, 1, 1, 1, 1]) {
  const n = on.length; for (let k = 0; k < n; k++) { const x = lerp(x0, x1, k / (n - 1));
    if (on[k] > .5) { c.save(); c.globalAlpha = .18 * on[k]; c.fillStyle = '#fff6c8'; c.beginPath(); c.moveTo(x - 90, y + 20); c.lineTo(x + 90, y + 20); c.lineTo(x + 230, y + 700); c.lineTo(x - 230, y + 700); c.fill(); c.restore(); }
    shape(c, P.rect(x - 100, y, 200, 26, 8), on[k] > .5 ? C.white : C.greyD, { lw: 4 }); ink(c, P.line([[x, y], [x, y - 400]]), 3); }
}
export function deskRow(c, y, s, col, n = 6, x0 = 0, gap = 340) {
  for (let k = 0; k < n; k++) { const x = x0 + k * gap; c.save(); c.translate(x, y); c.scale(s, s);
    shape(c, P.rect(-160, -20, 320, 22), C.sand, { lw: 3 }); shape(c, P.rect(-150, 2, 300, 130), col, { lw: 3 });
    phone(c, -60, -20, .45, 0, k % 2 ? C.tomato : C.mustard); shape(c, P.rect(40, -80, 90, 60, 4), C.oat, { lw: 3 }); c.restore(); }
}
export function typewriter(c, x, y, s, t, keys = true) {
  c.save(); c.translate(x, y); c.scale(s, s);
  shape(c, P.blob([[-260, 0], [-220, -140], [220, -140], [260, 0]]), C.olive);
  shape(c, P.rect(-160, -260, 320, 140, 4), C.white, { lw: 3 });
  for (let r = 0; r < 3; r++) for (let k = 0; k < 9; k++) { const dn = keys && ((k * 7 + r * 3 + G.tick) % 5 === 0) ? 8 : 0;
    shape(c, P.ell(-190 + k * 48 + r * 12, -96 + r * 30 + dn, 18, 12), C.cream, { lw: 2.5, noreg: true }); }
  c.restore();
}
export function paper(c, x, y, rot, s = 1) { c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s); shape(c, P.poly([[-70, -90], [70, -84], [64, 92], [-76, 86]]), C.white, { lw: 3 });
  c.strokeStyle = C.greyD; c.lineWidth = 3; for (let k = 0; k < 5; k++) { c.beginPath(); c.moveTo(-50, -60 + k * 28); c.lineTo(46, -58 + k * 28); c.stroke(); } c.restore(); }
export function cooler(c, x, y, s, glug = 0) { c.save(); c.translate(x, y); c.scale(s, s);
  shape(c, P.rect(-90, -300, 180, 300, 10), C.cream); shape(c, P.blob([[-80, -300], [-90, -470], [0, -520], [90, -470], [80, -300]]), C.powder);
  for (let k = 0; k < 4; k++) { const by = -320 - ((glug * 400 + k * 60) % 200); shape(c, P.ell(-20 + k * 12, by, 14, 14), C.white, { lw: 2.5, noreg: true }); } c.restore(); }
export function fan(c, x, y, s, a) { c.save(); c.translate(x, y); c.scale(s, s); ink(c, P.line([[0, 0], [0, 200]]), 10); shape(c, P.ell(0, 220, 90, 20), C.greyD);
  shape(c, P.ell(0, 0, 160, 160), null, { lw: 6 }); for (let k = 0; k < 3; k++) { c.save(); c.rotate(a + k * 2.094); shape(c, P.ell(0, -80, 40, 74), C.powder); c.restore(); } shape(c, P.ell(0, 0, 24, 24), C.mustard); c.restore(); }
export function city(c, x0, x1, gy, lit = .5, seed = 3) {
  const r = mulberry(seed); for (let x = x0; x < x1;) { const w = 80 + r() * 140, h = 120 + r() * 380, col = [C.navy, C.plumD, C.tealD][Math.floor(r() * 3)];
    shape(c, P.rect(x, gy - h, w, h), col, { lw: 3 });
    for (let j = gy - h + 20; j < gy - 20; j += 34) for (let i = x + 14; i < x + w - 20; i += 30) if (r() < lit) { c.fillStyle = '#ffe28a'; c.fillRect(i + G.rx, j + G.ry, 14, 18); }
    x += w + 10; }
}
export function moon(c, x, y, r) { shape(c, P.ell(x, y, r, r), C.cream); c.fillStyle = C.navy; c.beginPath(); c.arc(x + r * .45, y - r * .15, r * .85, 0, 6.283); c.fill(); }
export function cart(c, x, y, s) { c.save(); c.translate(x, y); c.scale(s, s);
  shape(c, P.rect(-140, -170, 280, 130, 8), C.mustard); shape(c, P.ell(-90, -20, 26, 26), INK, { lw: 2 }); shape(c, P.ell(90, -20, 26, 26), INK, { lw: 2 });
  ink(c, P.line([[60, -170], [140, -560]]), 12); shape(c, P.blob([[100, -620], [180, -600], [200, -520], [110, -530]]), C.grey); c.restore(); }
export function flashlight(c, x, y, s, rot) { c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s); shape(c, P.rect(-120, -24, 160, 48, 10), C.tomato); shape(c, P.poly([[40, -36], [90, -54], [90, 54], [40, 36]]), C.greyD); shape(c, P.ell(92, 0, 12, 54), '#fff3b0', { lw: 3 }); c.restore(); }
