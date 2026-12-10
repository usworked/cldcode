// FIVE LIGHTS: page entry. render(t) is a pure function of t.
// Render a part on its own with the query string:  ?scene=<id>  ·  ?shot=<id>  ·  ?from=<s>&to=<s>
// (scene ids: hook fajr dhuhr asr maghrib isha coda · shot ids: <scene>-NN, listed by tools/ranges.mjs)
import { W, H, setCtx, resetStack, push, pop, flash, hud } from './kit.js';
import { SHOTS, SCENES, at, DUR_ALL, buildEvents, shotAt, lampStates, LAMP_POPS, LAMP_POPS_CODA } from './timeline.js';
import { DRAW } from './shots.js';

const cv = document.getElementById('c'); cv.width = W; cv.height = H;
const ctx = cv.getContext('2d'); setCtx(ctx);
const q = new URLSearchParams(location.search);
let T0 = 0, T1 = DUR_ALL;
if (q.get('scene')) { const sc = SCENES.find(s => s.id === q.get('scene')); if (!sc) throw new Error('unknown scene ' + q.get('scene')); T0 = at(sc.b0); T1 = at(sc.b1); }
if (q.get('shot')) { const s = SHOTS.find(x => x.id === q.get('shot')); if (!s) throw new Error('unknown shot ' + q.get('shot')); T0 = s.t0; T1 = s.t1; }
if (q.get('from')) T0 = +q.get('from');
if (q.get('to')) T1 = +q.get('to');
const ALL = buildEvents();
window.DUR = +(T1 - T0).toFixed(4);
window.RANGE = { t0: T0, t1: T1 };
window.EV = ALL.filter(e => e.t >= T0 && e.t < T1).map(e => ({ ...e, t: +(e.t - T0).toFixed(4) }));
window.SHOTS = SHOTS.map(s => ({ id: s.id, kind: s.kind, t0: s.t0, t1: s.t1 }));
window.TEXTS = () => [];   // the film has no on-screen text
const PUNCH = ALL.filter(e => e.type === 'punch'), FLASH = ALL.filter(e => e.type === 'flash');
const NOHUD = new Set(['black', 'white', 'card', 'glyph', 'rewind', 'solo', 'silhouette']);

function renderAbs(t) {
  const s = shotAt(t);
  ctx.setTransform(1, 0, 0, 1, 0, 0); resetStack();
  ctx.clearRect(0, 0, W, H);
  // beat punches: zoom around the centre, decaying in ~0.16 s (sum kept small so the edge never shows)
  let z = 0;
  for (const p of PUNCH) { const d = t - p.t; if (d >= 0 && d < 0.4) z += p.a * Math.exp(-d * 18); }
  z = Math.min(z, 0.07);
  push(W / 2, H / 2, 1 + z); ctx.translate(-W / 2, -H / 2);
  ctx.save();
  DRAW[s.kind](t, s);
  ctx.restore();
  pop();
  resetStack();
  // the five lamps
  const st = lampStates(t);
  if (st && s.p.hud !== 0 && !NOHUD.has(s.kind)) hud(st, t, { pops: t >= at(64) ? LAMP_POPS_CODA : LAMP_POPS });
  // white flash on round cuts (2 frames)
  for (const f of FLASH) { const d = t - f.t; if (d >= 0 && d < 0.084) flash((f.a ?? 1) * (1 - d / 0.084)); }
}
window.render = tt => renderAbs(Math.min(T1 - 1e-4, tt + T0));
if (q.get('t') != null) window.render(+q.get('t'));
window.READY = true;
