// Print the film's shot list (id, start, end, section) as JSON: node tools/shotlist.mjs [--out shots.json]
// Needs LIB (the Lemo-Opuscar library folder) in the environment.
import fs from 'fs'; import path from 'path'; import url from 'url';
const LIB = process.env.LIB; if (!LIB) { console.error('set LIB'); process.exit(2); }
const { openDemo, closeServer } = await import(path.join(LIB, 'core/render/page.mjs'));
const here = path.dirname(path.dirname(url.fileURLToPath(import.meta.url)));
const { browser, page } = await openDemo(here, { w: 320, h: 180, q: '' });
const list = await page.evaluate(() => ({ shots: window.SHOTLIST, sections: window.SECTIONS, dur: window.DUR }));
await browser.close(); closeServer();
const i = process.argv.indexOf('--out');
const txt = JSON.stringify(list, null, 1);
if (i > 0) fs.writeFileSync(process.argv[i + 1], txt); else console.log(txt);
