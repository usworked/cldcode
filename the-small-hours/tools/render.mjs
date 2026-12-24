// Renders the film in two-second pieces taken from one queue (the ray-marched finale costs ten times more per frame than the street,
// so fixed thirds would leave most cores idle), then joins them without re-encoding.
//   LIB=<library> node tools/render.mjs [--out out/video.mp4] [--workers 4] [--first 114] [--redo "24-29,110-114.5"] [--all]
// A finished piece is kept in out/parts and reused; --redo names the seconds whose pictures have changed, --all starts over.
import fs from 'fs'; import path from 'path'; import { spawn, execFileSync } from 'child_process'; import { fileURLToPath, pathToFileURL } from 'url';
const LIB = process.env.LIB || '/root/lemo-opuscar', HERE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), { openDemo, closeServer, glLost } = await import(pathToFileURL(path.join(LIB, 'core/render/page.mjs')));
const A = process.argv.slice(2), opt = (k, d) => { const i = A.indexOf(k); return i < 0 ? d : A[i + 1]; }, FPS = 24, N = 48, WK = +opt('--workers', 4), out = path.resolve(HERE, opt('--out', 'out/video.mp4')), dir = path.join(HERE, 'out/parts'); fs.mkdirSync(dir, { recursive: true });
const first = Math.floor(+opt('--first', 0) * FPS / N), redo = opt('--redo', '').split(',').filter(Boolean).map(s => s.split('-').map(Number)), name = i => path.join(dir, `p_${String(i).padStart(3, '0')}.mp4`), t0 = Date.now();
let ready = null, queue = null, total = 0, left = 0; const say = s => console.log(`${((Date.now() - t0) / 1000).toFixed(0)}s  ${s}`);
await Promise.all([...Array(WK)].map(async (_, w) => {
  const { browser, page } = await openDemo(HERE, {});
  ready ??= (async () => {      // the first worker to get here builds the queue, the others wait for it: two queues would render the same piece twice, into the same file
    total = Math.round(await page.evaluate(() => window.DUR) * FPS); const n = Math.ceil(total / N), all = [...Array(n).keys()], stale = i => A.includes('--all') || !fs.existsSync(name(i)) || redo.some(([a, b]) => a * FPS < (i + 1) * N && b * FPS > i * N);
    queue = [...all.slice(first), ...all.slice(0, first)].filter(stale); left = queue.length; for (const i of queue) fs.rmSync(name(i), { force: true }); say(`${left} of ${n} pieces to render, ${WK} workers`);
  })(); await ready;
  while (queue.length) {
    const i = queue.shift(), a = i * N, b = Math.min(total, a + N), tmp = name(i) + '.part', ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '14', '-pix_fmt', 'yuv420p', '-f', 'mp4', tmp], { stdio: ['pipe', 'inherit', 'inherit'] }), closed = new Promise(r => ff.on('close', r)), s0 = Date.now();
    for (let f = a; f < b; f++) { await page.evaluate(t => window.render(t), f / FPS); if (!ff.stdin.write(await page.screenshot({ type: 'jpeg', quality: 95 }))) await new Promise(r => ff.stdin.once('drain', r)); }
    ff.stdin.end(); if (await closed) throw new Error(`ffmpeg failed on piece ${i}`); const lost = await glLost(page); if (lost) throw new Error(`WebGL context lost in piece ${i}`); fs.renameSync(tmp, name(i)); say(`piece ${i} (${(a / FPS).toFixed(0)}-${(b / FPS).toFixed(0)} s) in ${((Date.now() - s0) / 1000).toFixed(0)} s, ${--left} left`);
  }
  await browser.close();
}));
const n = Math.ceil(total / N), list = path.join(dir, 'list.txt'); fs.writeFileSync(list, [...Array(n).keys()].map(i => `file '${path.basename(name(i))}'`).join('\n'));
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', out], { stdio: 'inherit' }); say(`done: ${out}, ${total} frames`); closeServer(); process.exit(0);
