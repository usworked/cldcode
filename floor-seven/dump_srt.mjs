// srt cues without a browser: film.js needs the canvas, so the cue list is rebuilt here from the timeline
import { SEGS, S, bt } from './timeline.js';
import { writeFileSync } from 'fs';
const c = [];
for (const s of SEGS) if (s.kind === 'game') c.push({ t0: s.t0, t1: s.t0 + .9, text: s.cmd });
c.push({ t0: bt('BOSS', 4), t1: bt('BOSS', 4) + .9, text: 'UNLOCK!' });
for (const id of ['SPEED1', 'SPEED2']) c.push({ t0: S[id].beatT[1], t1: S[id].t1, text: 'SPEED UP!' });
c.push({ t0: bt('LOOP', 1), t1: bt('LOOP', 1) + .9, text: 'SNEAK!' });
c.push({ t0: S.END.t0 + 2.0, t1: S.END.t1, text: 'FLOOR SEVEN' });
c.sort((a, b) => a.t0 - b.t0);
writeFileSync(new URL('./srt_cues.json', import.meta.url), JSON.stringify(c, null, 1));
