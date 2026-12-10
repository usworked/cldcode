// timeline.js → out/timeline.json (for the Python score, mix and subtitles)
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const T = await import(path.join(here, 'timeline.js'));
fs.mkdirSync(path.join(here, 'out'), { recursive: true });
fs.writeFileSync(path.join(here, 'out/timeline.json'), JSON.stringify({ DUR: T.DUR, SHOTS: T.SHOTS, SCENES: T.SCENES, LINES: T.LINES, GRID: T.GRID, HIT: T.HIT }, null, 1));
console.log('out/timeline.json');
