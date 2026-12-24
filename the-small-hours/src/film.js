// Shots on a timeline → one deterministic picture for any second.
import { DUR, HIT, HB, SECTIONS } from './timeline.js';
import { vignette, bloom, ground } from './deco.js';
import { ACT1 } from './act1.js';
import { ACT1B } from './act1b.js';
import { ACT2 } from './act2.js';
import { ACT3 } from './act3.js';
import { ACT3B } from './act3b.js';
import { ACT3C, titleBox } from './act3c.js';

export const SHOTS = [...ACT1, ...ACT1B, ...ACT2, ...ACT3, ...ACT3B, ...ACT3C].sort((a, b) => a.t0 - b.t0);
for (let i = 0; i < SHOTS.length; i++) SHOTS[i].t1 = SHOTS[i].t1 ?? (SHOTS[i + 1] ? SHOTS[i + 1].t0 : DUR);
export function frame(g, t) {
  const s = SHOTS.findLast(s => t >= s.t0 - 1e-6 && t < s.t1 - 1e-6);
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.filter = 'none'; ground(g, s ? s.bg || '#0A0706' : '#060404');
  if (!s) return; g.save(); s.draw(g, t, t - s.t0, (t - s.t0) / (s.t1 - s.t0)); g.restore();
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  if (s.vig !== 0) vignette(g, s.vig ?? .55); if (s.bloom !== 0) bloom(g, s.bloom ?? .5);
}
export const EVENTS = [...Object.entries(HIT).map(([type, t]) => ({ t, type })), ...HB.map(h => ({ t: h.t, type: 'heart', k: h.k })), ...Object.values(SECTIONS).map(s => ({ t: s.t0, type: 'section', id: s.id, bpm: s.bpm, bars: s.bars }))].sort((a, b) => a.t - b.t);
export { DUR };
// On-screen words, for the reading-time check. Boxes are filled in by the shots that show them.
export const TEXT = [{ id: 'title', text: 'THE SMALL HOURS', t0: 167.6, t1: HIT.end, box: titleBox }];
export const texts = t => TEXT.filter(x => t >= x.t0 && t < x.t1).map(({ id, text, box, pass }) => { const b = typeof box === 'function' ? box(t) : box; return { id, text, x0: b[0], y0: b[1], x1: b[2], y1: b[3], pass }; });
