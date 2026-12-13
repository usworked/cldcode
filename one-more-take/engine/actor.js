// The actor: a geometric 1950s figure (egg head, nose in one hook, thin moustache, slate suit, mustard tie).
// Limited animation: the head and torso are held drawings; eyes, brows, mouth, hands and props move.
// Local units: head centre at (0,0); head ≈ 270 tall; shoulders at y≈180; table edge at y≈470.
import { PAL, shape, ink, ellipse, spline, xform, move, rrect, rect, TAU, clamp, lerp, reg, path, hash, sparkle } from './toon.js';
import { drawHand } from './chars.js';

export const C = {
  skin: '#C48A60', skinD: '#A26E48', hair: '#2A1E1A', suit: '#5B789E', suitD: '#465F80', shirt: '#FBF6EA',
  tie: '#E8B43A', tieD: '#C08A1E', tear: '#8ACFC6', cloth: '#E4613F', clothD: '#B8452B', thread: '#E8B43A',
};

const HEAD = spline([[-92, -40], [-84, -112], [-26, -146], [46, -138], [90, -86], [98, 0], [84, 66], [42, 116], [-6, 128], [-54, 106], [-86, 56]], true, 8);
const HAIR = spline([[-100, -24], [-100, -108], [-44, -162], [44, -164], [100, -106], [104, -36], [90, -56], [74, -98], [22, -114], [-34, -104], [-82, -76], [-88, -26]], true, 8);

// pose fields: look [dx,dy], blink 0..1, brow −1 (grief) … 0 … 1 (raised), browIn 0..1 (knit),
// mouth 'smile'|'grin'|'flat'|'frown'|'tight', open 0..1, sweat 0..1, tear 0..1, tie 0..1 (loosened),
// armL/armR {a1,a2,hand,k} (angles: 0 right, π/2 down), propR/propL callbacks drawn in the hand, noBody
export function drawActor(ctx, o = {}) {
  ctx.save(); ctx.translate(o.x ?? 0, o.y ?? 0); const s = o.s ?? 1; ctx.scale(s, s);
  if (!o.noBody) body(ctx, o);
  if (o.armBehind) arms(ctx, o);
  head(ctx, o);
  if (!o.noBody && !o.armBehind) arms(ctx, o);
  ctx.restore();
}

function body(ctx, o) {
  // neck
  shape(ctx, rect(-34, 96, 68, 90), { fill: C.skin, line: 0, seed: 101, grain: 0.1 });
  shape(ctx, rect(-34, 112, 68, 40), { fill: C.skinD, line: 0, seed: 101, grain: 0, alpha: 0.5 });
  // jacket
  const J = spline([[-240, 660], [-232, 250], [-176, 188], [-52, 164], [52, 164], [176, 188], [232, 250], [240, 660]], true, 6);
  shape(ctx, J, { fill: C.suit, line: 4.5, seed: 102, grain: 0.35, breaks: 0.2, shade: [{ pts: [[90, 150], [260, 150], [260, 700], [130, 700]], color: C.suitD, alpha: 0.7 }] });
  // shirt V + collar
  shape(ctx, [[-60, 166], [60, 166], [0, 380]], { fill: C.shirt, line: 3.4, seed: 103, grain: 0.15 });
  const lo = o.tie ?? 0;
  shape(ctx, [[-54, 160], [-6, 176], [-30, 214]], { fill: C.shirt, line: 3, seed: 104, grain: 0.1 });
  shape(ctx, [[54, 160], [6, 176], [30 + lo * 10, 214 + lo * 8]], { fill: C.shirt, line: 3, seed: 105, grain: 0.1 });
  // tie (loosening drops the knot)
  const ty = 176 + lo * 46, tx = lo * 10;
  shape(ctx, [[tx - 15, ty], [tx + 15, ty], [tx + 9, ty + 26], [tx - 9, ty + 26]], { fill: C.tie, line: 3, seed: 106, grain: 0.2 });
  shape(ctx, [[tx - 9, ty + 26], [tx + 9, ty + 26], [tx + 24, ty + 190], [tx, ty + 224], [tx - 22, ty + 190]], { fill: C.tie, line: 3.4, seed: 107, grain: 0.25, shade: [{ pts: [[tx, ty], [tx + 40, ty], [tx + 40, ty + 260], [tx, ty + 260]], color: C.tieD, alpha: 0.6 }] });
  // lapels
  ink(ctx, spline([[-56, 168], [-96, 290], [-60, 330], [-12, 420]], false, 6), 4, { seed: 108 });
  ink(ctx, spline([[56, 168], [96, 290], [60, 330], [12, 420]], false, 6), 4, { seed: 109 });
  // pocket square (the price tag goes here)
  shape(ctx, [[-196, 300], [-130, 300], [-130, 312], [-196, 312]], { fill: PAL.paperD, line: 2.6, seed: 110, grain: 0 });
}

function head(ctx, o) {
  const look = o.look || [0, 0], blink = clamp(o.blink ?? 0), brow = o.brow ?? 0, bin = o.browIn ?? 0;
  // ears
  shape(ctx, ellipse(-98, 6, 16, 26, 16), { fill: C.skin, line: 3.4, seed: 120, grain: 0.1 });
  shape(ctx, ellipse(100, 6, 16, 26, 16), { fill: C.skin, line: 3.4, seed: 121, grain: 0.1 });
  shape(ctx, HEAD, { fill: C.skin, line: 4.4, seed: 122, grain: 0.18, breaks: 0.22, shade: [{ pts: [[40, -160], [140, -160], [140, 140], [30, 140], [70, 0]], color: C.skinD, alpha: 0.45 }] });
  shape(ctx, HAIR, { fill: C.hair, line: 0, seed: 123, grain: 0.3 });
  ink(ctx, spline([[-30, -104], [10, -138], [60, -128]], false, 6), 3, { seed: 124, color: '#4a3a33' });
  // eyes
  [-38, 40].forEach((ex, i) => {
    const ey = -16, rx = 21, ry = Math.max(1.2, 15 * (1 - blink));
    if (blink < 0.92) {
      shape(ctx, ellipse(ex, ey, rx, ry, 24), { fill: PAL.white, line: 3, seed: 130 + i, grain: 0, breaks: 0.1, off: [0, 0] });
      const px = ex + clamp(look[0], -1, 1) * 9, py = ey + clamp(look[1], -1, 1) * 5;
      ctx.save(); path(ctx, ellipse(ex, ey, rx, ry, 24)); ctx.clip();
      ctx.fillStyle = PAL.ink; ctx.beginPath(); ctx.arc(px, py, 8.5, 0, TAU); ctx.fill();
      ctx.fillStyle = PAL.white; ctx.beginPath(); ctx.arc(px + 3, py - 3, 2.4, 0, TAU); ctx.fill();
      // heavy lid when tired/grieving
      const lid = clamp(o.lid ?? 0);
      if (lid > 0) { ctx.fillStyle = C.skinD; ctx.fillRect(ex - rx, ey - ry, rx * 2, ry * 2 * lid); }
      ctx.restore();
      if (o.wet) { ctx.save(); ctx.globalAlpha = 0.55 * o.wet; ctx.fillStyle = C.tear; path(ctx, ellipse(ex, ey + ry - 3, rx * 0.8, 3.5, 16)); ctx.fill(); ctx.restore(); }
    } else ink(ctx, [[ex - rx, ey], [ex, ey + 4], [ex + rx, ey]], 3.4, { seed: 132 + i, taper: true });
    // brows: brow<0 = inner ends up (grief); browIn knits them
    const side = i ? 1 : -1, inner = ex - side * 18 - side * bin * 4, outer = ex + side * 20;
    const yi = -46 - brow * 10 + (brow < 0 ? brow * 12 : 0) + bin * 6, yo = -44 - brow * 8 + (brow < 0 ? -brow * 8 : 0);
    ink(ctx, [[inner, yi], [(inner + outer) / 2, Math.min(yi, yo) - 5], [outer, yo]], 6, { seed: 134 + i, taper: true });
  });
  // nose: one hook
  ink(ctx, spline([[6, -18], [-12, 30], [0, 40], [14, 34]], false, 6), 3.6, { seed: 140 });
  // moustache
  shape(ctx, spline([[-38, 58], [-14, 48], [0, 52], [14, 48], [38, 58], [22, 62], [0, 57], [-22, 62]], true, 4), { fill: C.hair, line: 0, seed: 141, grain: 0.2 });
  mouth(ctx, o);
  // sweat
  if ((o.sweat ?? 0) > 0) {
    const sw = o.sweat;
    [[-74, -70], [70, -86], [86, -40]].forEach(([x, y], i) => {
      if (sw < i * 0.3) return;
      const dy = ((o.t ?? 0) * 6 + i * 9) % 22 * sw;
      const d = xform(spline([[0, -12], [7, 2], [0, 9], [-7, 2]], true, 5), x, y + dy, 0, 1.1);
      shape(ctx, d, { fill: PAL.white, line: 2.4, seed: 150 + i, grain: 0, off: [2, 2] });
    });
  }
  // tears run down the cheek (grow with o.tear)
  if ((o.tear ?? 0) > 0) {
    [[-44, 2], [46, 2]].forEach(([x, y], i) => {
      const L = clamp(o.tear * (i ? 0.8 : 1)) * 110; if (L < 4) return;
      const pts = []; for (let k = 0; k <= 10; k++) pts.push([x + Math.sin(k * 0.6 + i) * 4 - i * k * 0.8, y + k / 10 * L]);
      ink(ctx, pts, 6, { color: C.tear, seed: 160 + i, taper: true, wob: 0.2 });
      const e = pts[pts.length - 1]; shape(ctx, ellipse(e[0], e[1] + 5, 6, 8, 12), { fill: C.tear, line: 2, seed: 162 + i, grain: 0, off: [1, 1] });
    });
  }
}

function mouth(ctx, o) {
  const m = o.mouth || 'flat', op = clamp(o.open ?? 0), y = 84;
  if (op > 0.08) {
    const w = m === 'grin' ? 40 : m === 'frown' ? 22 : 28, h = 6 + op * 22;
    shape(ctx, ellipse(0, y + h * 0.3, w, h, 24), { fill: '#5A2A22', line: 3.4, seed: 170, grain: 0, off: [0, 0] });
    if (m === 'grin' || m === 'smile') shape(ctx, [[-w * 0.8, y + h * 0.3 - h * 0.7], [w * 0.8, y + h * 0.3 - h * 0.7], [w * 0.6, y + h * 0.3 - h * 0.25], [-w * 0.6, y + h * 0.3 - h * 0.25]], { fill: PAL.white, line: 0, seed: 171, grain: 0, off: [0, 0] });
    return;
  }
  if (m === 'grin') {
    const P = spline([[-50, 74], [0, 82], [50, 74], [30, 104], [0, 112], [-30, 104]], true, 6);
    shape(ctx, P, { fill: PAL.white, line: 3.6, seed: 172, grain: 0, off: [0, 0] });
    ink(ctx, [[-44, 80], [0, 88], [44, 80]], 2.2, { seed: 173 });
    ink(ctx, [[-56, 68], [-50, 76]], 3, { seed: 174 }); ink(ctx, [[56, 68], [50, 76]], 3, { seed: 175 });
  } else if (m === 'smile') ink(ctx, spline([[-36, 78], [0, 94], [36, 78]], false, 6), 4.4, { seed: 176 });
  else if (m === 'frown') ink(ctx, spline([[-30, 96], [0, 84], [30, 96]], false, 6), 4.4, { seed: 177 });
  else if (m === 'tight') ink(ctx, [[-22, 88], [22, 88]], 3.6, { seed: 178 });
  else ink(ctx, spline([[-28, 88], [0, 90], [28, 87]], false, 6), 4, { seed: 179 });
}

// arms: shoulder → elbow → hand. a1/a2 angles. k = hand scale.
const SH = { L: [-196, 236], R: [196, 236] };
export function armPts(o, w) {
  const A = o['arm' + w] || (w === 'L' ? { a1: 1.9, a2: 0.2 } : { a1: 1.24, a2: Math.PI - 0.2 });
  const sh = SH[w], ua = A.ua ?? 190, fa = A.fa ?? 170;
  const el = [sh[0] + Math.cos(A.a1) * ua, sh[1] + Math.sin(A.a1) * ua];
  const ha = [el[0] + Math.cos(A.a2) * fa, el[1] + Math.sin(A.a2) * fa];
  return { sh, el, ha, A };
}
function arms(ctx, o) {
  for (const w of ['L', 'R']) {
    const { sh, el, ha, A } = armPts(o, w);
    if (A.hide) continue;
    const P = spline([sh, el, ha], false, 8);
    ink(ctx, P, 62, { seed: 180 + (w === 'L' ? 0 : 5), taper: false, wob: 0.06 });
    const off = reg(181, 1);
    ink(ctx, move(P, off[0] * 0.6, off[1] * 0.6), 52, { seed: 182, taper: false, wob: 0.04, color: C.suit });
    // white cuff
    const a = Math.atan2(ha[1] - el[1], ha[0] - el[0]);
    ink(ctx, [[ha[0] - Math.cos(a) * 8, ha[1] - Math.sin(a) * 8], [ha[0] - Math.cos(a) * 4, ha[1] - Math.sin(a) * 4]], 50, { color: C.shirt, taper: false, seed: 183 });
    if (A.watch) {
      const wx = ha[0] - Math.cos(a) * 18, wy = ha[1] - Math.sin(a) * 18;
      shape(ctx, ellipse(wx, wy, 20, 20, 18), { fill: PAL.chrome, line: 3, seed: 184, grain: 0 });
    }
    if (A.back && A.prop) A.prop(ctx, ha, a);
    drawHand(ctx, ha[0], ha[1], a, A.hand || 'open', w === 'L' ? 1 : -1, A.k ?? 1.9, C.skin);
    if (!A.back && A.prop) A.prop(ctx, ha, a);
  }
}

// the mother's cloth: coral with a mustard embroidered border, a little stain, loose threads
export function drawCloth(ctx, x, y, w, h, o = {}) {
  const { rot = 0, fold = 0, seed = 300 } = o;
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  const hh = h * (1 - fold * 0.75);
  const P = spline([[-w / 2, -hh / 2], [0, -hh / 2 - 6], [w / 2, -hh / 2], [w / 2 + 6, 0], [w / 2, hh / 2], [0, hh / 2 + 5], [-w / 2, hh / 2], [-w / 2 - 4, 0]], true, 4);
  shape(ctx, P, { fill: C.cloth, line: 3.6, seed, grain: 0.4, shade: [{ pts: [[-w, hh * 0.1], [w, -hh * 0.2], [w, hh], [-w, hh]], color: C.clothD, alpha: 0.4 }] });
  // embroidered border: a row of little mustard diamonds
  const n = Math.max(4, Math.floor(w / 34));
  for (let i = 0; i < n; i++) {
    const bx = -w / 2 + (i + 0.5) * w / n, by = hh / 2 - 18;
    shape(ctx, [[bx, by - 9], [bx + 8, by], [bx, by + 9], [bx - 8, by]], { fill: C.thread, line: 1.6, seed: seed + i, grain: 0.1, off: [1.5, 1.5] });
  }
  ink(ctx, [[-w / 2 + 8, hh / 2 - 34], [w / 2 - 8, hh / 2 - 34]], 2, { color: C.thread, seed: seed + 40, taper: false });
  // the stain and loose threads
  shape(ctx, ellipse(w * 0.18, -hh * 0.1, 14, 9, 14), { fill: '#9C4A2E', line: 0, seed: seed + 41, grain: 0, alpha: 0.55 });
  ink(ctx, spline([[w / 2 - 4, hh * 0.2], [w / 2 + 14, hh * 0.28], [w / 2 + 10, hh * 0.4]], false, 6), 2, { color: C.thread, seed: seed + 42 });
  ctx.restore();
}

export function drawPhone(ctx, x, y, o = {}) {
  const { rot = 0, s = 1, label = '', lit = 0, buzz = 0 } = o;
  ctx.save(); ctx.translate(x + buzz * Math.sin((o.t ?? 0) * 90) * 4, y); ctx.rotate(rot); ctx.scale(s, s);
  shape(ctx, rrect(-46, -86, 92, 172, 14), { fill: '#3A3F4A', line: 3.6, seed: 320, grain: 0.2 });
  shape(ctx, rrect(-38, -72, 76, 140, 8), { fill: lit ? PAL.tealL : '#262A31', line: 0, seed: 321, grain: 0, off: [0, 0] });
  if (lit && label) {
    ctx.save(); ctx.fillStyle = PAL.ink; ctx.font = '600 22px Jost'; ctx.textAlign = 'center'; ctx.fillText(label, 0, -26); ctx.restore();
    shape(ctx, ellipse(-18, 40, 12, 12, 14), { fill: PAL.coral, line: 2, seed: 322, grain: 0, off: [1, 1] });
    shape(ctx, ellipse(18, 40, 12, 12, 14), { fill: PAL.avocado, line: 2, seed: 323, grain: 0, off: [1, 1] });
  }
  ctx.restore();
}
