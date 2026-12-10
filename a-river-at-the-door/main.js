const q = new URLSearchParams(location.search);
const mod = await import(q.get('test') ? `./tests/${q.get('test')}.js` : './film.js');
const draw = await mod.setup(document.getElementById('c'));
// one part of the film: ?shot=<number|name>, ?scene=<name>, or ?from=a&to=b (seconds; keep them on the 24 fps grid)
let from = +(q.get('from') || 0), to = q.get('to') ? +q.get('to') : null;
const part = q.get('shot') || q.get('scene');
if (part) { const { span } = await import('./timeline.js'); [from, to] = span(part); }
window.render = t => draw(t + from);
if (to !== null) { window.DUR = to - from; window.EV = (window.EV || []).filter(e => e.t >= from && e.t < to).map(e => ({ ...e, t: e.t - from })); }
window.PART = { from, to: to ?? window.DUR };
render(0); window.READY = true;
