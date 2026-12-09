// Closed captions in the CEA-608 manner: monospace white on a black box per row, ≤ 32 characters a row,
// centred inside the 4:3 frame above the OSD. [PA] marks announcements, the operator is in italics,
// sounds go in brackets. Untouched by the tape pass (the TV decodes them).
import { T, LINES } from './story.js';

const COLS = 32;
function wrap(s) {
  const out = []; let cur = '';
  for (const w of s.split(' ')) { const t = cur ? cur + ' ' + w : w; if (t.length > COLS && cur) { out.push(cur); cur = w; } else cur = t; }
  if (cur) out.push(cur); return out;
}
export function buildCaps(dur, words) {
  const L = Object.fromEntries(LINES.map(l => [l.id, l.t]));
  const end = (id, pad = .65, min = 1.9) => L[id] + Math.max(min, (dur[id] || 2) + pad);
  const at = (id, word, fallback) => {
    const w = (words && words[id]) || []; const k = w.findIndex(x => x[0].toLowerCase().replace(/[^a-z]/g, '') === word);
    return k >= 0 ? L[id] + w[k][1] - .05 : L[id] + fallback;
  };
  const sp = at('p1', 'please', 2.9);
  const C = [
    { t0: T.rollIn, t1: Math.max(end('o1', .6), T.rollIn + 1.9), text: '...just get the answer and get out.', it: true },
    { t0: L.p1, t1: sp, text: '[PA] Good evening. The evening course is now in session.' },
    { t0: sp, t1: end('p1', .6), text: 'Please proceed to Room 108.' },
    { t0: L.o2, t1: end('o2', .7), text: 'No answers. Great.', it: true },
    { t0: L.o3, t1: end('o3', .6), text: 'Fine. In writing.', it: true },
    { t0: T.marker[0] + .6, t1: T.marker[0] + 2.5, text: '[MARKER SQUEAKS]' },
    { t0: T.hush1[0], t1: T.hush1[1] + .25, text: '[SILENCE]' },
    { t0: L.p2, t1: end('p2', .7), text: '[PA] Good evening. Welcome back.' },
    { t0: L.o4, t1: end('o4', .8), text: 'Same hall.', it: true },
    { t0: L.o5, t1: end('o5', .7), text: "That's my handwriting.", it: true },
    { t0: T.hush2[0], t1: T.hush2[0] + 2.2, text: '[SILENCE]' },
    { t0: L.o6, t1: end('o6', .9, 2.2), text: "I don't remember writing this.", it: true },
    { t0: T.lampOff - .05, t1: T.lampOff + 1.85, text: '[LAMP CLICKS OFF]' },
    { t0: L.p3, t1: end('p3', .8), text: '[PA] Class dismissed.' },
    { t0: T.leave[0], t1: T.leave[0] + 2.4, text: '[FOOTSTEPS WALK AWAY]' },
  ];
  C.sort((a, b) => a.t0 - b.t0);
  for (let k = 0; k < C.length - 1; k++) C[k].t1 = Math.min(C[k].t1, C[k + 1].t0);
  C.forEach(c => c.rows = wrap(c.text));
  return C;
}
export function drawCaps(x, caps, t) {
  const c = caps.find(c => t >= c.t0 && t < c.t1); if (!c) return;
  const fs = 42, cw = fs * .6, rh = 54, cx = 960;
  x.font = `600 ${fs}px 'IBM Plex Mono'`; x.textBaseline = 'middle';
  const n = c.rows.length, yb = 1080 - 222;
  c.rows.forEach((r, i) => {
    const y = yb - (n - 1 - i) * rh, w = (r.length + 2) * cw, x0 = Math.round(cx - w / 2);
    x.fillStyle = '#000'; x.fillRect(x0, y - rh / 2, w, rh);
    x.fillStyle = '#f2f2f2';
    x.save();
    if (c.it && !r.startsWith('[')) { x.translate(x0 + cw, y); x.transform(1, 0, -.2, 1, 0, 0); x.fillText(r, 0, 2); }
    else x.fillText(r, x0 + cw, y + 2);
    x.restore();
  });
}
