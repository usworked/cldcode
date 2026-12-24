// WebGL2 renderer for the statuette: ray-marches one body into an offscreen canvas and stamps it into the 2D picture.
import { VERT, FRAG } from './sculpt.glsl.js';
import { sub, add, len, mv, clamp } from './util.js';

const GW = 2560, GH = 1600;
let cv, gl, cache = {};
function init() {
  cv = document.createElement('canvas'); cv.width = GW; cv.height = GH;
  gl = cv.getContext('webgl2', { antialias: false, preserveDrawingBuffer: true, alpha: true, premultipliedAlpha: true });
  if (!gl) throw new Error('WebGL2 is needed for the figure');
  gl.bindVertexArray(gl.createVertexArray()); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
}
function prog(o) {
  const key = JSON.stringify(o); if (cache[key]) return cache[key];
  const sh = (t, src) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error('shader: ' + gl.getShaderInfoLog(s) + '\n' + src.split('\n').map((l, i) => (i + 1) + ' ' + l).slice(0, 0).join('\n')); return s; };
  const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FRAG(o))); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('link: ' + gl.getProgramInfoLog(p));
  const loc = {}; return cache[key] = { p, u: n => n in loc ? loc[n] : (loc[n] = gl.getUniformLocation(p, n)) };
}
const flat = a => a.flat();

// body = rig(...) result. look = { lights: [{ p|d, c:[r,g,b], k, wrap, r, rim, spec }], amb:[r,g,b,k], rim:[r,g,b,k], gobo, dark, mist }
// opt = { fine: detailed hands, legs, body, shadow: self shadow, floor: floor height or null, floorShadow: 0..1, ss: supersampling, flip: draw the mirror image under `floor`, hands:[R,L], alpha, only:'hand' }
export function sculpt(g, C, body, look, opt = {}) {
  if (!gl) init();
  const o = { fine: false, legs: true, body: true, shadow: true, floor: null, floorShadow: 0, ss: 1.5, flip: false, hands: [1, 1], alpha: 1, head: 1, ...opt };
  const B = body, A = prog({ legs: !!(o.legs && o.body), fine: !!o.fine, body: !!o.body, floor: o.floor != null && o.floorShadow > 0 && !o.flip, shadow: !!o.shadow });
  // screen box from the joints
  const pts = [];
  if (o.head) { pts.push([B.head, .20]); }
  if (B.hat && !o.noHat) pts.push([B.hat.p, .20]);
  if (o.body) { pts.push([B.neck, .24], [B.pel, .24], [B.r.S, .1], [B.r.E, .1], [B.r.W, .1], [B.l.S, .1], [B.l.E, .1], [B.l.W, .1], [add(B.pel, mv(B.Ms, [0, -.54, 0])), .36]); }
  if (o.legs && o.body) pts.push([B.fr.K, .12], [B.fr.A, .18], [B.fl.K, .12], [B.fl.A, .18]);
  if (o.hands[0]) pts.push([add(B.r.W, mv(B.r.M, [0, .09, 0])), .14]); if (o.hands[1]) pts.push([add(B.l.W, mv(B.l.M, [0, .09, 0])), .14]);
  let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; for (const [p, r] of pts) for (let i = 0; i < 3; i++) { mn[i] = Math.min(mn[i], p[i] - r); mx[i] = Math.max(mx[i], p[i] + r); }
  const bc = [(mn[0] + mx[0]) / 2, (mn[1] + mx[1]) / 2, (mn[2] + mx[2]) / 2]; let br = 0; for (const [p, r] of pts) br = Math.max(br, len(sub(p, bc)) + r);
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, full = false; const fy = o.floor ?? 0;
  const grow = (p, r) => { if (o.flip) p = [p[0], 2 * fy - p[1], p[2]]; const v = C.view(p[0], p[1], p[2]); if (v[2] < r * 1.3) { if (v[2] > -r) full = true; return; } const k = C.f / Math.sqrt(Math.max(v[2] * v[2] - r * r, 1e-4)), sx = C.ox + v[0] * C.f / v[2], sy = C.oy - v[1] * C.f / v[2]; x0 = Math.min(x0, sx - r * k * 1.1); x1 = Math.max(x1, sx + r * k * 1.1); y0 = Math.min(y0, sy - r * k * 1.1); y1 = Math.max(y1, sy + r * k * 1.1); };
  for (const [p, r] of pts) grow(p, r);
  if (o.floor != null && o.floorShadow > 0 && !o.flip) { const m = o.shadowReach ?? 1.2; for (const s of [[-m, -m], [m, -m], [-m, m], [m, m]]) grow([B.pel[0] + s[0], fy, B.pel[2] + s[1]], .02); }
  if (full) { x0 = 0; y0 = 0; x1 = C.W; y1 = C.H; }
  x0 = Math.floor(clamp(x0 - 2, 0, C.W)); y0 = Math.floor(clamp(y0 - 2, 0, C.H)); x1 = Math.ceil(clamp(x1 + 2, 0, C.W)); y1 = Math.ceil(clamp(y1 + 2, 0, C.H));
  const w = x1 - x0, h = y1 - y0; if (w < 2 || h < 2) return null;
  const ss = Math.min(o.ss, GW / w, GH / h), pw = Math.min(GW, Math.ceil(w * ss)), ph = Math.min(GH, Math.ceil(h * ss));
  gl.useProgram(A.p); gl.viewport(0, 0, pw, ph); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, Math.min(GW, pw + 16), Math.min(GH, ph + 16)); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.scissor(0, 0, pw, ph);
  const u = A.u, m3 = (n, M) => gl.uniformMatrix3fv(u(n), false, flat(M)), f4 = (n, a) => gl.uniform4f(u(n), a[0], a[1], a[2], a[3]);
  f4('uBox', [x0, y0, ss, h]); gl.uniform3fv(u('uCam'), C.pos); m3('uCR', [C.R, C.U, C.F]); gl.uniform3f(u('uF'), C.f, C.ox, C.oy);
  gl.uniform1f(u('uFlip'), o.flip ? 1 : 0); gl.uniform1f(u('uFloorY'), fy); gl.uniform1f(u('uSh'), o.floorShadow);
  const hat = o.noHat ? null : B.hat, hp = hat ? hat.p : [0, 1e3, 0];
  gl.uniform3fv(u('uJ[0]'), flat([B.pel, B.neck, o.head ? B.head : [0, 1e3, 0], hp, B.r.S, B.r.E, B.r.W, B.l.S, B.l.E, B.l.W, B.fr.H, B.fr.K, B.fr.A, B.fl.H, B.fl.K, B.fl.A]));
  m3('uMc', B.Mc); m3('uMp', B.Mp); m3('uMs', B.Ms); m3('uMh', B.Mh); m3('uMt', hat ? hat.M : B.Mh); m3('uMhR', B.r.M); m3('uMhL', B.l.M); m3('uMfR', B.fr.M); m3('uMfL', B.fl.M);
  { const mid = (a, b, k = .5) => a.map((v, i) => v + (b[i] - v) * k), ball = (ps, m) => { const c = mid(ps[0], ps[ps.length - 1]); return [...c, Math.max(...ps.map(q => len(sub(q, c)))) + m]; }, fl = B.s.flare ?? 0;
    const sk = add(B.pel, mv(B.Ms, [0, -.21, 0])), leg = l => [ball([l.H, l.K, mid(l.K, l.A, .35)], .13), ball([l.H, l.K, l.A], .11), [...l.A, .24]], R = leg(B.fr), Lg = leg(B.fl);
    gl.uniform4fv(u('uCull[0]'), flat([[...mid(B.neck, B.pel, .46), .43], [...sk, Math.hypot(.36, .24 + .14 * fl) + .02], ball([B.r.S, B.r.E, B.r.W], .11), ball([B.l.S, B.l.E, B.l.W], .11), R[0], Lg[0], R[1], Lg[1], R[2], Lg[2]])); }
  const F = B.face, S = B.s;
  f4('uFa', [F.gaze[0], F.gaze[1], F.lidU, F.lidL]); f4('uFb', [F.brow, F.tilt, F.open, F.smile]); f4('uFc', [F.purse, hat ? 1 : 0, S.hair ?? 1, F.pupil]);
  f4('uGrip', [S.cR, S.cL, 0, 0]); f4('uCoat', [S.flare, S.slit, S.collar, 0]);
  if (o.fine) { gl.uniform3fv(u('uFg[0]'), flat([...B.FR.J, [0, 0, 0], [0, 0, 0], ...B.FL.J, [0, 0, 0], [0, 0, 0]])); gl.uniform3fv(u('uFn[0]'), flat([...B.FR.N, ...B.FL.N])); }
  gl.uniform2f(u('uHands'), o.hands[0], o.hands[1]); f4('uBS', [...bc, br]);
  const LP = [], LC = [], LQ = []; for (let i = 0; i < 3; i++) { const l = look.lights[i]; if (!l) { LP.push([0, 1, 0, 0]); LC.push([0, 0, 0, 0]); LQ.push([0, 0, 0, 0]); continue; }
    if (l.p) LP.push([...l.p, 1]); else { const n = Math.hypot(...l.d); LP.push([l.d[0] / n, l.d[1] / n, l.d[2] / n, 0]); }
    LC.push([...l.c, l.k]); LQ.push([l.wrap ?? .25, l.r ?? 0, l.rim ?? 1, l.spec ?? 1]); }
  gl.uniform4fv(u('uLp[0]'), flat(LP)); gl.uniform4fv(u('uLc[0]'), flat(LC)); gl.uniform4fv(u('uLq[0]'), flat(LQ));
  f4('uAmb', look.amb ?? [.5, .4, .5, .10]); f4('uRim', look.rim ?? [1, .78, .38, .9]); f4('uGobo', look.gobo ?? [0, 1, 1, 0]); f4('uGobo2', look.gobo2 ?? [0, 0, 0, 0]);
  gl.uniform1f(u('uDark'), look.dark ?? 0); f4('uMist', look.mist ?? [0, 0, 0, 0]); gl.uniform1f(u('uSoft'), look.soft ?? 0); f4('uCut', o.cut ?? [0, 0, 0, -1e6]); gl.uniform1f(u('uHatOn'), S.hat === true ? 1 : 0);
  gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.SCISSOR_TEST);
  if (g) { g.save(); g.globalAlpha *= o.alpha; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; if (o.filter) g.filter = o.filter; g.drawImage(cv, 0, GH - ph, pw, ph, x0, y0, pw / ss, ph / ss); g.restore(); }
  return { x0, y0, x1, y1, cv, sx: 0, sy: GH - ph, sw: pw, sh: ph, w: pw / ss, h: ph / ss };
}
