// Home look (the security-room stage): thick outline flat toon + one hard-edged shadow. Adapted from the Lemo-Opuscar microgame demo helpers.
export const P = {
  ink: '#0b0812', ground: '#0d0b14', night: '#05040a', panel: '#1d1830', panelD: '#120f20',
  orange: '#ff7a1a', orangeD: '#c9500a', blue: '#2b8cff', blueD: '#1a5fc0', blueL: '#9fd0ff', lemon: '#ffd23f', lemonD: '#d9a400',
  green: '#36d67a', greenD: '#1e9a50', red: '#ff3b3b', redD: '#b81c26', white: '#ffffff', paper: '#f4efe2',
  skin: '#f2b48f', skinD: '#cf8a66', hair: '#2a1d1a', hairD: '#140c0a', guard: '#2e3a5c', guardD: '#1c2440',
  steel: '#8a8fa8', steelD: '#5a5f78', desk: '#3a2f45', deskD: '#251d2e', cream: '#efe3c8', gray: '#6c6680', grayD: '#47425a',
  bandage: '#f7f3ea', bandageD: '#cfc6b2', jeans: '#3a4f8a', jeansD: '#26366a',
};

// Current canvas and the "screen line width → local line width" conversion: characters are drawn at scale s, line width = LW/s, so it stays constant on screen
export const K = { g: null, s: 1, lw: 7 };
export const setCtx = g => { K.g = g; };
export const lw = (px = K.lw) => px / K.s;

// One "part": fill with the shadow colour → inside a clip, shift the shape up-left by sh and fill the light colour (the crescent left at bottom-right = hard shadow) → outline
export function part(path, fill, shade, o = {}) {
  const g = K.g, sh = o.sh ?? 9;
  g.save();
  g.beginPath(); path(g); g.fillStyle = shade || fill; g.fill(o.rule || 'nonzero');
  if (shade) {
    g.save(); g.clip(o.rule || 'nonzero');
    g.translate(-(o.shx ?? sh) / K.s, -(o.shy ?? sh) / K.s);
    g.beginPath(); path(g); g.fillStyle = fill; g.fill(o.rule || 'nonzero');
    g.restore();
  }
  if (o.hi) { g.save(); g.beginPath(); path(g); g.clip(); o.hi(g); g.restore(); }
  if (o.stroke !== false) { g.beginPath(); path(g); g.lineWidth = lw(o.lw); g.strokeStyle = o.stroke || P.ink; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(); }
  g.restore();
}
// Outlined tube (arms/legs): thick ink line first, then a thinner fill-colour line
export function tube(pts, w, fill, o = {}) {
  const g = K.g;
  const path = () => { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); };
  g.save(); g.lineCap = o.cap || 'round'; g.lineJoin = 'round';
  path(); g.strokeStyle = o.stroke || P.ink; g.lineWidth = w + 2 * lw(o.lw); g.stroke();
  path(); g.strokeStyle = fill; g.lineWidth = w; g.stroke();
  g.restore();
}
export function line(pts, px, col = P.ink, cap = 'round') {
  const g = K.g; g.save(); g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
  g.lineWidth = lw(px); g.strokeStyle = col; g.lineCap = cap; g.lineJoin = 'round'; g.stroke(); g.restore();
}
export function dot(x, y, r, col) { const g = K.g; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = col; g.fill(); }
export const circ = (x, y, r) => g => g.arc(x, y, r, 0, Math.PI * 2);
export const ell = (x, y, rx, ry, rot = 0) => g => g.ellipse(x, y, Math.abs(rx), Math.abs(ry), rot, 0, Math.PI * 2);
export const rrect = (x, y, w, h, r) => g => { if (w < 0) { x += w; w = -w; } g.roundRect(x, y, w, h, r); };
export const poly = pts => g => { g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); g.closePath(); };
// Smooth closed curve (Catmull-Rom → Bézier)
export const smooth = (pts, closed = true) => g => {
  const n = pts.length, p = i => pts[closed ? (i + n) % n : Math.max(0, Math.min(n - 1, i))];
  g.moveTo(p(0)[0], p(0)[1]);
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = p(i - 1), b = p(i), c = p(i + 1), d = p(i + 2);
    g.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]);
  }
  if (closed) g.closePath();
};
// Two-segment limb: shoulder point, two segment lengths, angles (0 = straight down, positive = forward/turning right), returns [shoulder, elbow, hand]
export function limb(x, y, l1, l2, a1, a2) {
  const ex = x + Math.sin(a1) * l1, ey = y + Math.cos(a1) * l1;
  const a = a1 + a2, hx = ex + Math.sin(a) * l2, hy = ey + Math.cos(a) * l2;
  return [[x, y], [ex, ey], [hx, hy], a];
}
// Outlined bold text (UI, command words)
export function outlined(g, txt, x, y, o = {}) {
  g.save();
  g.font = o.font || '80px Titan'; g.textAlign = o.align || 'center'; g.textBaseline = o.base || 'alphabetic';
  if (o.ls) g.letterSpacing = o.ls + 'px';
  g.lineJoin = 'round'; g.miterLimit = 2;
  if (o.shadow) { g.fillStyle = o.shadow; g.strokeStyle = o.shadow; g.lineWidth = o.lw || 10; const [dx, dy] = o.sd || [0, 8]; g.strokeText(txt, x + dx, y + dy); g.fillText(txt, x + dx, y + dy); }
  if (o.lw !== 0) { g.strokeStyle = o.stroke || P.ink; g.lineWidth = o.lw || 10; g.strokeText(txt, x, y); }
  g.fillStyle = o.fill || P.white; g.fillText(txt, x, y);
  g.restore();
}
