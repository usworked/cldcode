// NIGHT LIGHT — camera, darkness plate with hard-edged light cut-outs, call-outs and transitions.
import { PAL, shape, ink, ellipse, xform, move, rect, TAU, clamp, lerp, seg, back, eo, path, reg, dashed, rays, starPts, sparkle, hash, twos } from './toon.js';
import { LT } from './props.js';

export const W = 1920, H = 1080;

// the camera is "the stand": translate the world point (cx,cy) to the frame centre, zoom z, roll r
export function cam(ctx, cx, cy, z = 1, r = 0) { ctx.translate(W / 2, H / 2); ctx.scale(z, z); ctx.rotate(r); ctx.translate(-cx, -cy); }

// ---------- night: a flat multiply plate with the lit shapes cut out of it (hard edges, flat steps)
const DK = new OffscreenCanvas(W, H), dg = DK.getContext('2d');
// lights(dg) fills shapes in the current camera transform; a shape's alpha is how much light it lets through.
export function night(ctx, tint, lights, o = {}) {
  const m = ctx.getTransform();
  dg.setTransform(1, 0, 0, 1, 0, 0); dg.globalCompositeOperation = 'source-over'; dg.globalAlpha = 1;
  dg.clearRect(0, 0, W, H); dg.fillStyle = tint; dg.fillRect(0, 0, W, H);
  dg.globalCompositeOperation = 'destination-out'; dg.setTransform(m);
  if (lights) lights(dg);
  dg.setTransform(1, 0, 0, 1, 0, 0); dg.globalCompositeOperation = 'source-over';
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = o.k ?? 1; ctx.drawImage(DK, 0, 0); ctx.restore();
}
export function lit(g, pts, a = 1) { if (a <= 0) return; g.save(); g.globalAlpha = clamp(a); path(g, pts); g.fillStyle = '#000'; g.fill(); g.restore(); }
// a beam cone from (x,y) along ang, half-angle spread, with a round far end
export function conePts(x, y, ang, len, spread, w0 = 14) {
  const nx = -Math.sin(ang), ny = Math.cos(ang), pts = [[x - nx * w0, y - ny * w0]];
  for (let i = 0; i <= 18; i++) { const a = ang - spread + 2 * spread * i / 18; pts.push([x + Math.cos(a) * len, y + Math.sin(a) * len]); }
  pts.push([x + nx * w0, y + ny * w0]);
  return pts;
}
// warm flat tint inside a light shape, printed off-register (the light is a cel too)
export function glow(ctx, pts, a = 0.16, color = LT.light, seed = 31) {
  if (a <= 0) return; const [ox, oy] = reg(seed, 0.8);
  ctx.save(); ctx.globalAlpha *= a; path(ctx, move(pts, ox, oy)); ctx.fillStyle = color; ctx.fill(); ctx.restore();
}
// the torch's flicker as it dies: 1 = on, 0 = off (stepped, on twos)
export function flick(t, t0, t1, seed = 3) {
  if (t < t0 || t > t1) return 1;
  const f = Math.floor(twos(t) * 12); return hash(f, seed) > 0.45 ? 1 : 0;
}

// ---------- round call-out with a dashed leader (pops in with a back ease, shrinks out)
export function callout(ctx, t, t0, t1, cx, cy, r, inner, o = {}) {
  if (t < t0 || t > t1 + 0.25) return;
  const kIn = back(seg(t, t0, t0 + 0.28), 1.9), kOut = 1 - eo(seg(t, t1, t1 + 0.22)), k = kIn * kOut;
  if (k <= 0.01) return;
  const R = r * k;
  if (o.leader) {
    const [lx, ly] = o.leader, a = Math.atan2(cy - ly, cx - lx), ex = cx - Math.cos(a) * (R + 12), ey = cy - Math.sin(a) * (R + 12);
    const line = []; for (let i = 0; i <= 48; i++) line.push([lerp(lx, ex, i / 48), lerp(ly, ey, i / 48)]);
    if (kOut > 0.5) dashed(ctx, line, 4.5, 16, 11, 0, PAL.ink, seg(t, t0, t0 + 0.22));
    shape(ctx, ellipse(lx, ly, 9, 9, 14), { fill: o.dot || PAL.paper, line: 3, seed: 611, grain: 0 });
  }
  shape(ctx, ellipse(cx, cy, R + 13, R + 13, 64), { fill: o.ring || PAL.paper, line: 0, seed: 612, grain: 0.2 });
  ctx.save(); path(ctx, ellipse(cx, cy, R, R, 64)); ctx.clip();
  ctx.translate(cx, cy); ctx.scale(k, k); inner(ctx, r); ctx.restore();
  ink(ctx, ellipse(cx, cy, R, R, 64), 5, { closed: true, seed: 613, breaks: 0.1 });
  ink(ctx, ellipse(cx, cy, R + 13, R + 13, 64), 3, { closed: true, seed: 614, breaks: 0.22 });
}

// ---------- sunburst flash behind a comic beat
export function burst(ctx, cx, cy, t, t0, d = 0.6, o = {}) {
  const u = seg(t, t0, t0 + d); if (u <= 0 || u >= 1) return;
  const k = back(seg(t, t0, t0 + 0.18), 2.2) * (1 - eo(seg(t, t0 + d * 0.6, t0 + d)));
  shape(ctx, starPts(cx, cy, (o.r ?? 320) * k, o.n ?? 14, 0.55, twos(t) * 0.6), { fill: o.fill || LT.lightL, line: 4, seed: 620, grain: 0.15, alpha: o.alpha ?? 1 });
}

// ---------- shards of a broken lamp (flat triangles fanning out, landing)
export function shards(ctx, x, y, t, t0, o = {}) {
  if (t < t0) return; const u = Math.min(t - t0, 0.7), n = o.n ?? 12;
  for (let i = 0; i < n; i++) {
    const a = -Math.PI * (0.1 + 0.8 * hash(i, 9)), sp = 260 + 380 * hash(i, 10), vx = Math.cos(a) * sp, vy = Math.sin(a) * sp;
    let px = x + vx * u, py = y + vy * u + 900 * u * u; if (py > y + 10) py = y + 6 + hash(i, 11) * 8;
    const s = 9 + 12 * hash(i, 12), r = hash(i, 13) * 6 + u * 9 * (hash(i, 14) - 0.5);
    shape(ctx, xform([[0, -s], [s * 0.8, s * 0.6], [-s * 0.7, s * 0.4]], px, py, r), { fill: i % 3 ? (o.col || '#D9A23A') : LT.lightL, line: 2.4, seed: 630 + i, grain: 0 });
  }
}

// ---------- transitions
export function irisClip(ctx, cx, cy, r) { ctx.beginPath(); ctx.arc(cx, cy, Math.max(0.1, r), 0, TAU); ctx.clip(); }
export function irisRing(ctx, cx, cy, r, w = 6) { if (r > 2) ink(ctx, ellipse(cx, cy, r, r, 72), w, { closed: true, seed: 641, breaks: 0.05 }); }

// a speed-lines smear for whip pans (flat streaks, no blur)
export function whip(ctx, u, dir = 1, color = '#2B2420') {
  if (u <= 0 || u >= 1) return; const k = Math.sin(u * Math.PI);
  ctx.save(); ctx.globalAlpha = 0.85 * k; ctx.fillStyle = color;
  for (let i = 0; i < 22; i++) { const y = hash(i, 4) * H, h = 6 + hash(i, 5) * 26, x = (hash(i, 6) * W * 1.4 - W * 0.2) + dir * u * 300; ctx.fillRect(x, y, 300 + hash(i, 7) * 700, h); }
  ctx.restore();
}
// inside a night() lights callback: put darkness back (a shadow inside a light shape)
export function unlit(g, tint, fn) { g.save(); g.globalCompositeOperation = 'source-over'; fn(g, tint); g.restore(); }
