const q = new URLSearchParams(location.search);
const mod = await import(q.get('test') ? `./tests/${q.get('test')}.js` : './film.js');
const draw = await mod.setup(document.getElementById('c'));
// ?from=a&to=b renders one segment of the film (frames stay on the 24 fps grid when a and b are)
const from = +(q.get('from') || 0), to = q.get('to') ? +q.get('to') : null;
window.render = t => draw(t + from);
if (to !== null) { window.DUR = to - from; window.EV = (window.EV || []).filter(e => e.t >= from && e.t < to).map(e => ({ ...e, t: e.t - from })); }
render(0); window.READY = true;
