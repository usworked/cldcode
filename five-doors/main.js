// Page entry. ?test=model renders the model sheet; ?shot=S07 or ?scene=asr renders only that span
// (window.DUR becomes its length and time is offset), so video.mjs renders one shot / scene at a time.
const q = new URLSearchParams(location.search);
const mod = await import(q.get('test') ? './test.js' : './film.js');
const draw = await mod.setup(document.getElementById('c'), document.getElementById('ov'), q);
window.render = t => draw(t);
render(0); window.READY = true;
