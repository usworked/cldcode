// write timeline.json for the score and the mixer
import { SEGS, DUR } from './timeline.js';
import { writeFileSync } from 'fs';
writeFileSync(new URL('./timeline.json', import.meta.url), JSON.stringify({ dur: DUR, segs: SEGS }, null, 1));
