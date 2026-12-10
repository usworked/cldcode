// The River at His Door: page contract (window.render(t), DUR, EV, TEXTS, READY).
// Render a part on its own: ?shot=24 · ?scene=maghrib · ?from=46&to=50.5 (seconds of the film). Frame numbers, grain and
// every animation stay those of the whole film, so parts cut back together seamlessly.
import * as THREE from 'three';
import { Diorama, resetGlobals, setHalftone, FRAME, PAPER } from './engine/memphis.js';
import { DUR as FILM_DUR, FPS, SCENES, SHOT_LIST, LINES, TITLES, DATA, FRAME_KEYS, shotAt } from './timeline.js';
import { KINDS } from './shots.js';
import { buildRoom } from './sets/room.js';
import { buildTown } from './sets/town.js';
import { buildOffice } from './sets/office.js';
import { buildDash } from './sets/dash.js';
import { buildPlanet } from './sets/planet.js';
import { buildPaper } from './sets/paper.js';
import { c01, sm, io } from './lib.js';

const ctx = document.getElementById('c').getContext('2d');
const dio = new Diorama(document.getElementById('gl'), ctx);
const base = new URL('..', import.meta.url).href;   // the film folder
const [durs, lines] = await Promise.all([fetch(base + 'audio/voice/dur.json').then((r) => r.json()), fetch(base + 'audio/lines.json').then((r) => r.json())]);
const WORLD = { room: buildRoom(), town: buildTown(), office: buildOffice(), dash: buildDash(), planet: await buildPlanet(base + 'data/ne_110m_land.geojson'), paper: buildPaper() };

// ---------- the part to render ----------
const q = new URLSearchParams(location.search);
let A = 0, B = FILM_DUR;
if (q.has('shot')) { const s = SHOT_LIST[+q.get('shot') - 1]; if (!s) throw new Error('no shot ' + q.get('shot')); A = s.t0; B = s.t1; }
else if (q.has('scene')) { const s = SCENES.find((x) => x.id === q.get('scene')); if (!s) throw new Error('no scene ' + q.get('scene')); A = s.t0; B = s.t1; }
if (q.has('from')) A = +q.get('from'); if (q.has('to')) B = +q.get('to');

// ---------- subtitles (line 1), titles, data (line 3) ----------
const SUB = LINES.map(([id, t], i) => {
  const L = lines.find((x) => x.id === id), d = durs[id];
  const next = LINES[i + 1] ? LINES[i + 1][1] - 0.12 : 1e9;
  const t0 = t - 0.12, t1 = Math.min(next, Math.max(t0 + 1.8, t + d + 0.5));
  return { t0, t1, text: L.sub, id, start: t, dur: d };
});
const L1 = [...SUB.map((s) => [s.t0, s.t1, s.text, { sub: true }]), ...TITLES].sort((a, b) => a[0] - b[0]);
const FADE = 0.3;
const alphaIn = (t, a, b) => (t < a || t > b ? 0 : Math.min(c01((t - a) / FADE), c01((b - t) / FADE)));
function counterText(t) { const k = sm(c01((t - 64.0) / 2.6)); const n = Math.round(35 + (1825 - 35) * k); return n.toLocaleString('en-US') + ' A YEAR'; }
function frameGrow(t) {
  const O = 1400, { open, shut, reopen, close } = FRAME_KEYS;
  if (t < open[1]) return O * Math.pow(c01((t - open[0]) / (open[1] - open[0])), 0.7);
  if (t >= shut[0] && t < reopen[0]) return O * (1 - c01((t - shut[0]) / (shut[1] - shut[0])));
  if (t >= reopen[0] && t < reopen[1]) return O * io((t - reopen[0]) / (reopen[1] - reopen[0]));
  if (t >= close[0]) return O * (1 - io((t - close[0]) / (close[1] - close[0])));
  return 1e9;
}
const typeAlpha = (t) => { const g = frameGrow(t); return g >= 1e8 ? 1 : c01(g / 900); };
const F1 = '600 25px IT, AR, sans-serif', F3 = '400 15px PM, IT, AR, monospace';
const Y0 = FRAME.cy + FRAME.hh + 64;
function drawType(t) {
  const a = typeAlpha(t); if (a <= 0) return;
  const g = ctx; g.save(); g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  // the three Memphis marks: full strength whenever the frame is open
  g.globalAlpha = a;
  const mx = 960, my = Y0;
  g.fillStyle = '#FFC93C'; g.beginPath(); g.arc(mx - 24, my, 5, 0, 7); g.fill();
  g.fillStyle = '#FF7FAA'; g.beginPath(); g.moveTo(mx - 5.5, my + 4.5); g.lineTo(mx, my - 5.5); g.lineTo(mx + 5.5, my + 4.5); g.closePath(); g.fill();
  g.strokeStyle = '#2E5BE6'; g.lineWidth = 2.2; g.lineCap = 'round'; g.beginPath(); g.moveTo(mx + 16, my); g.lineTo(mx + 20, my - 3.5); g.lineTo(mx + 24.5, my + 3.5); g.lineTo(mx + 29, my); g.stroke();
  for (const [t0, t1, text] of L1) { const k = alphaIn(t, t0, t1); if (k > 0) { g.globalAlpha = a * k; g.fillStyle = '#2B2840'; g.font = F1; g.fillText(text, 960, Y0 + 34); } }
  for (const [t0, t1, text0] of DATA) { const k = alphaIn(t, t0, t1); if (k > 0) { const text = text0 === '@counter' ? counterText(t) : text0; g.globalAlpha = a * k; g.fillStyle = '#A9A5BC'; g.font = F3; g.fillText(text, 960, Y0 + 91); } }
  g.restore();
}

// ---------- render ----------
const _up = new THREE.Vector3(0, 1, 0);
function renderAt(t) {
  const sh = shotAt(t), tl = t - sh.t0, u = c01((t - sh.t0) / (sh.t1 - sh.t0));
  resetGlobals();
  const grow = frameGrow(t), frame = Math.round(t * FPS);
  if (grow < 2 || sh.kind === 'black') { ctx.fillStyle = PAPER; ctx.fillRect(0, 0, 1920, 1080); drawType(t); return; }
  const r = KINDS[sh.kind](sh.p, tl, u, t, WORLD);
  dio.use(WORLD[r.set].scene);
  setHalftone(r.ht ?? 1);
  const c = dio.cam, cm = r.cam;
  c.fov = cm.fov; c.near = cm.near; c.far = cm.far; c.up.copy(cm.up || _up); c.position.copy(cm.pos); c.lookAt(cm.look); c.updateProjectionMatrix();
  dio.fitShadow(r.sh[0], r.sh[1]);
  dio.render(t, frame, { grow });
  drawType(t);
}

// ---------- events for the sound (whole film) ----------
const EV = [];
for (const s of SHOT_LIST) {
  EV.push({ t: s.t0, type: 'cut', kind: s.kind, n: s.n, montage: s.p.montage || 0 });
  for (const [lt, type, x] of s.p.ev || []) EV.push({ t: +(s.t0 + lt).toFixed(4), type, dur: x, shot: s.n, kind: s.kind });
}
for (const s of SUB) EV.push({ t: s.start, type: 'line', id: s.id, dur: s.dur, t0: s.t0, t1: s.t1, text: s.text });
for (const s of SCENES) EV.push({ t: s.t0, type: 'scene', id: s.id, t1: s.t1 });
EV.sort((a, b) => a.t - b.t);

// ---------- every on-screen text for the reading check (subtitles are checked from the .srt) ----------
function TEXTS(tt) {
  const t = A + tt, out = [];
  const box = (text, font, dy, size) => { ctx.save(); ctx.font = font; const w = ctx.measureText(text).width; ctx.restore(); return { x0: 960 - w / 2, x1: 960 + w / 2, y0: Y0 + dy - size, y1: Y0 + dy + size * 0.3 }; };
  if (typeAlpha(t) <= 0) return out;
  for (const [t0, t1, text, o] of TITLES) if (t >= t0 + FADE && t <= t1 - FADE) out.push({ id: 'title' + t0, text, ...box(text, F1, 34, 25), pass: !!(o && o.pass) });
  for (const [t0, t1, text0] of DATA) if (t >= t0 + FADE && t <= t1 - FADE) { const counting = text0 === '@counter'; const text = counting ? counterText(t) : text0; out.push({ id: 'data' + t0, text, ...box(text, F3, 91, 15), pass: counting }); }
  const sh = shotAt(t);
  if (sh.p.text && sh.kind !== 'black') out.push({ id: 'screen' + sh.n, text: sh.p.text, x0: 760, x1: 1160, y0: 300, y1: 360, pass: !!sh.p.pass || sh.p.montage > 0 });
  return out;
}

window.DUR = +(B - A).toFixed(4);
window.render = q.has('textcheck') ? () => {} : (tt) => renderAt(A + tt);   // ?textcheck: the reading check needs only TEXTS
window.EV = EV;
window.TEXTS = TEXTS;
window.SHOTS = SHOT_LIST.map((s) => ({ n: s.n, t0: s.t0, t1: s.t1, kind: s.kind }));
window.SCENES = SCENES;
await Promise.all([F1, F3, '400 15px AR'].map((f) => document.fonts.load(f, 'Aa 05:12 ṢḤā الفجر')));
renderAt(A);
window.READY = true;
