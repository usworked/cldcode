// List scenes and shots with their time ranges, or print one range.
//   node tools/ranges.mjs                 → every scene and shot
//   node tools/ranges.mjs scene <id>      → "t0 t1"
//   node tools/ranges.mjs shot <id>       → "t0 t1"
//   node tools/ranges.mjs ids scenes|shots → ids, one per line
//   node tools/ranges.mjs mids [scene]    → the middle time of every shot (for contact sheets)
import { SCENES, SHOTS, at } from '../src/timeline.js';
const [cmd, id] = process.argv.slice(2);
if (cmd === 'scene') { const s = SCENES.find(x => x.id === id); if (!s) { console.error('unknown scene ' + id); process.exit(2); } console.log(at(s.b0), at(s.b1)); }
else if (cmd === 'shot') { const s = SHOTS.find(x => x.id === id); if (!s) { console.error('unknown shot ' + id); process.exit(2); } console.log(s.t0, s.t1); }
else if (cmd === 'ids') console.log((id === 'shots' ? SHOTS : SCENES).map(s => s.id).join('\n'));
else if (cmd === 'mids') console.log(SHOTS.filter(s => !id || s.scene === id).map(s => ((s.t0 + s.t1) / 2).toFixed(3)).join(' '));
else { for (const sc of SCENES) { console.log(`${sc.id.padEnd(8)} ${at(sc.b0).toFixed(2)}–${at(sc.b1).toFixed(2)} s`); for (const s of SHOTS.filter(x => x.scene === sc.id)) console.log(`   ${s.id.padEnd(12)} ${s.t0.toFixed(3)}–${s.t1.toFixed(3)}  ${s.kind}`); } console.log(`${SHOTS.length} shots`); }
