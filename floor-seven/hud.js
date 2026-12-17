// Game UI over every medium: the beat timer (a strip of LED cells, a spark runs across, one cell per beat), command word, ✓/✗ stamp.
import { P, K, part, line, circ, rrect, poly, outlined } from './toon.js';
import { clamp, eo, lerp, mulberry } from '/core/lib.js';
const TAU = Math.PI * 2;

export function timer(g, p, beats, t, o = {}) {
  const x0 = 240, x1 = 1680, y = 1028, h = 26, n = beats;
  g.save(); K.s = 1;
  part(rrect(x0 - 26, y - h / 2 - 14, x1 - x0 + 52, h + 28, 18), P.panel, P.panelD, { sh: 6, lw: 6 });
  const w = (x1 - x0) / n;
  for (let i = 0; i < n; i++) {
    const a = x0 + i * w + 5, on = (i + 1) / n > p + 1e-4;
    const last = n - i <= 2;
    g.fillStyle = on ? (last ? P.red : P.lemon) : '#2a2440';
    g.fillRect(a, y - h / 2, w - 10, h);
    if (on) { g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(a, y - h / 2, w - 10, 6); }
  }
  if (p > 0 && p < 1) {
    const sx = lerp(x0, x1, p), r = mulberry(Math.floor(t * 24) + 3);
    for (let i = 0; i < 9; i++) { const a = r() * TAU, l = 12 + r() * 24; g.strokeStyle = i % 3 ? P.lemon : '#fff'; g.lineWidth = 3.5; g.beginPath(); g.moveTo(sx + Math.cos(a) * 6, y + Math.sin(a) * 6); g.lineTo(sx + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
    g.fillStyle = '#fff'; g.beginPath(); g.arc(sx, y, 9, 0, TAU); g.fill();
  }
  g.restore();
}

export function command(g, txt, lt, hold = .75, o = {}) {
  if (lt < 0) return;
  const inT = .125, shrink = .22, big = o.size || (txt.length > 7 ? 200 : 240);
  const tagX = 70 + big * .3 * txt.length * .3, tagY = 96;
  let s, x = 960, y = o.y ?? 560;
  if (lt < inT) s = lerp(1.9, .92, eo(lt / inT));
  else if (lt < inT + .08) s = lerp(.92, 1, (lt - inT) / .08);
  else if (lt < hold) s = 1 + (lt - inT) * .03;
  else if (lt < hold + shrink) { const u = eo((lt - hold) / shrink); s = lerp(1.02, .3, u); x = lerp(960, tagX, u); y = lerp(y, tagY, u); }
  else { s = .3; x = tagX; y = tagY; }
  const tag = lt >= hold + shrink;
  g.save();
  if (o.noTag && lt >= hold) { const u = (lt - hold) / .15; if (u >= 1) { g.restore(); return; } s = lerp(1.02, 1.6, u); x = 960; g.globalAlpha = 1 - u; }
  g.translate(x, y); g.rotate(-.07); g.transform(1, 0, -.12, 1, 0, 0); g.scale(s, s);
  if (!tag) {
    g.save(); g.fillStyle = o.burst || P.blue; g.strokeStyle = P.ink; g.lineWidth = 10; g.beginPath();
    const w = big * txt.length * .36 + 140, h = big * .85;
    for (let i = 0; i <= 28; i++) { const a = i / 28 * TAU, r = i % 2 ? .78 : 1.04; g.lineTo(Math.cos(a) * w * .5 * r, Math.sin(a) * h * r - big * .3); }
    g.closePath(); g.fill(); g.stroke(); g.restore();
  }
  outlined(g, txt, 0, 0, { font: `${big}px Titan`, lw: 22, fill: P.white, shadow: tag ? P.ink : P.orange, sd: [8, 14] });
  g.restore();
}

export function stamp(g, ok, x, y, lt, s = 1) {
  if (lt < 0) return;
  const k = lt < .1 ? lerp(2.2, .95, eo(lt / .1)) : lt < .18 ? lerp(.95, 1, (lt - .1) / .08) : 1;
  g.save(); g.translate(x, y); g.scale(s * k, s * k); g.rotate(ok ? -.12 : .1); K.s = s * k;
  if (ok) { part(circ(0, 0, 110), P.green, P.greenD, { sh: 12, lw: 12 }); line([[-50, 4], [-14, 44], [56, -40]], 40, P.ink); line([[-50, 4], [-14, 44], [56, -40]], 24, P.white); }
  else { part(circ(0, 0, 110), P.red, P.redD, { sh: 12, lw: 12 }); line([[-48, -48], [48, 48]], 36, P.ink); line([[48, -48], [-48, 48]], 36, P.ink); line([[-48, -48], [48, 48]], 22, P.white); line([[48, -48], [-48, 48]], 22, P.white); }
  g.restore(); K.s = 1;
}
// Instant-replay frame: letterbox + caption in the medium's own type
export function replayBars(g, cap, font, col) {
  g.save(); g.fillStyle = '#000'; g.fillRect(0, 0, 1920, 120); g.fillRect(0, 960, 1920, 120);
  g.font = font; g.fillStyle = col; g.textAlign = 'left'; g.fillText(cap, 70, 1036); g.restore();
}
