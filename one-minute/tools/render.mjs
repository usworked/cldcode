// Frame renderer for ONE MINUTE (uses the library's page server and browser setup).
//   node tools/render.mjs frames  [--shot N | --scene NAME | --from S --to S] [--workers 3] [--out DIR]
//       → DIR/f_00000.jpg … one JPEG per 24 fps frame. Resumable: existing frames are kept. Frames whose window.KEY
//         matches the previous frame (stop-motion holds on twos, black) are copied instead of rendered.
//   node tools/render.mjs stills  [--mid | t t t …] [--workers 3] [--out DIR]   → review stills (--mid: the middle of every shot)
//   node tools/render.mjs list                                                   → the shot list
//   node tools/render.mjs span [--shot N | --scene NAME]                          → prints "from to" in film seconds
// Run from anywhere; LIB must point at the Lemo-Opuscar library.
import fs from 'fs'; import path from 'path'; import { fileURLToPath, pathToFileURL } from 'url';
const LIB = process.env.LIB; if (!LIB) { console.error('set LIB to the library folder'); process.exit(2); }
const { openDemo, closeServer } = await import(pathToFileURL(path.join(LIB, 'core/render/page.mjs')).href);
const FILM = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2), mode = args[0];
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const has = k => args.includes(k);
const WK = +opt('--workers', 3), FPS = 24;
let q = '';
if (opt('--shot')) q = `shot=${opt('--shot')}`; else if (opt('--scene')) q = `scene=${opt('--scene')}`;
else if (opt('--from') || opt('--to')) q = `from=${opt('--from', 0)}&to=${opt('--to', 154)}`;
if (opt('--q')) q = (q ? q + '&' : '') + opt('--q');

const probe = await openDemo(FILM, { q });
const info = await probe.page.evaluate(() => ({ dur: window.DUR, span: window.SPAN, shots: window.SHOTS }));
await probe.browser.close();

if (mode === 'span') { console.log(info.span.map(x => +x.toFixed(4)).join(' ')); closeServer(); process.exit(0); }
if (mode === 'list') {
  for (const s of info.shots) console.log(String(s.n).padStart(3), s.t0.toFixed(2).padStart(7), s.t1.toFixed(2).padStart(7), s.scene.padEnd(8), s.name);
  closeServer(); process.exit(0);
}

async function pool(items, fn) {
  const per = Math.ceil(items.length / WK);
  await Promise.all([...Array(WK)].map(async (_, w) => {
    const mine = items.slice(w * per, (w + 1) * per); if (!mine.length) return;
    const { browser, page } = await openDemo(FILM, { q });
    for (const it of mine) await fn(page, it, w);
    await browser.close();
  }));
}

if (mode === 'stills') {
  const out = path.resolve(opt('--out', path.join(FILM, 'stills'))); fs.mkdirSync(out, { recursive: true });
  let times = args.slice(1).filter(a => /^[0-9.]+$/.test(a) && !['--workers'].includes(args[args.indexOf(a) - 1])).map(Number);
  if (has('--mid')) times = info.shots.map(s => +((s.t0 + s.t1) / 2 - info.span[0]).toFixed(3));
  if (has('--start')) times = info.shots.map(s => +(s.t0 - info.span[0] + .02).toFixed(3));
  if (opt('--shots')) { const want = opt('--shots').split(',').map(Number); times = info.shots.filter(s => want.includes(s.n)).map(s => +((s.t0 + s.t1) / 2 - info.span[0]).toFixed(3)); }
  const t0 = Date.now();
  await pool(times, async (page, t) => {
    await page.evaluate(t => window.render(t), t);
    const name = has('--mid') || has('--start') || opt('--shots') ? `s_${String(info.shots.find(s => s.t0 - info.span[0] <= t + 1e-6 && s.t1 - info.span[0] > t).n).padStart(3, '0')}.jpg` : `t_${t}.jpg`;
    await page.screenshot({ path: path.join(out, name), type: 'jpeg', quality: 90 });
  });
  console.log('stills', times.length, ((Date.now() - t0) / 1000).toFixed(0) + 's', out);
}

if (mode === 'frames') {
  const out = path.resolve(opt('--out', path.join(FILM, 'out', 'frames' + (q ? '_' + q.replace(/[^a-z0-9]+/gi, '_') : ''))));
  fs.mkdirSync(out, { recursive: true });
  const N = Math.round(info.dur * FPS), fname = f => path.join(out, `f_${String(f).padStart(5, '0')}.jpg`);
  // contiguous chunks per worker keep the frame-reuse effective
  const per = Math.ceil(N / WK), t0 = Date.now(); let done = 0, copied = 0, rendered = 0;
  await Promise.all([...Array(WK)].map(async (_, w) => {
    const a = w * per, b = Math.min(N, a + per); if (a >= b) return;
    const todo = []; for (let f = a; f < b; f++) if (!fs.existsSync(fname(f))) todo.push(f);
    if (!todo.length) return;
    const { browser, page } = await openDemo(FILM, { q });
    let lastKey = null, lastFile = null;
    for (let f = a; f < b; f++) {
      const t = f / FPS;
      if (fs.existsSync(fname(f))) { lastKey = await page.evaluate(t => window.KEY(t), t); lastFile = fname(f); continue; }
      const key = await page.evaluate(t => window.KEY(t), t);
      if (key === lastKey && lastFile) { fs.copyFileSync(lastFile, fname(f)); copied++; }
      else {
        await page.evaluate(t => window.render(t), t);
        const buf = await page.screenshot({ type: 'jpeg', quality: 94 });
        fs.writeFileSync(fname(f) + '.tmp', buf); fs.renameSync(fname(f) + '.tmp', fname(f)); rendered++;
      }
      lastKey = key; lastFile = fname(f); done++;
      if (done % 48 === 0) console.log(`${done}/${N}  rendered ${rendered} reused ${copied}  ${((Date.now() - t0) / 1000).toFixed(0)}s`);
    }
    await browser.close();
  }));
  console.log('frames done', N, 'rendered', rendered, 'reused', copied, ((Date.now() - t0) / 1000).toFixed(0) + 's', out);
}
closeServer();
