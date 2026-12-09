// timeline.js -> out/timeline.json, for the score and the mixer
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
const m = await import(path.join(here, '..', 'timeline.js'));
const out = { T: m.T, DUR: m.DUR, LINES: m.LINES, CITES: m.CITES, G96: m.G96, G132: m.G132, G60: m.G60, RAMP: m.RAMP, rampBeats: m.rampBeats() };
fs.mkdirSync(path.join(here, '..', 'out'), { recursive: true });
fs.writeFileSync(path.join(here, '..', 'out', 'timeline.json'), JSON.stringify(out, null, 1));
console.log('out/timeline.json');
