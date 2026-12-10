// List the film's shots and scenes, or print the frame-aligned span of one: node tools/shots.mjs [list | <shot|scene|all>]
import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
const { SHOTS, SCENES, span } = await import(path.join(here, '..', 'timeline.js'));
const arg = process.argv[2] || 'list';
if (arg === 'list') {
  console.log('shots:'); for (const s of SHOTS) console.log(`  ${String(s.n).padStart(2)}  ${s.name.padEnd(9)} ${s.scene.padEnd(10)} ${s.t0.toFixed(2).padStart(7)} - ${s.t1.toFixed(2).padStart(7)} s`);
  console.log('scenes:'); for (const s of SCENES) console.log(`      ${s.name.padEnd(10)} ${s.t0.toFixed(2).padStart(7)} - ${s.t1.toFixed(2).padStart(7)} s  (${s.shots.join(', ')})`);
} else if (arg === 'names') { console.log([...SHOTS.map(s => s.name), ...SCENES.map(s => s.name)].join(' ')); }
else { const [a, b] = span(arg); const s = SHOTS.find(x => String(x.n) === arg || x.name === arg); console.log(`${a.toFixed(6)} ${b.toFixed(6)} ${s ? String(s.n).padStart(2, '0') + '-' + s.name : arg}`); }
