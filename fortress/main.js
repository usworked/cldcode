import * as film from './film.js';
const draw = await film.setup(document.getElementById('c'));
window.DUR = film.DUR; window.EV = film.events(); window.TEXTS = [];
window.render = t => draw(t);
render(0); window.READY = true;
const q = new URLSearchParams(location.search);
if (q.get('plates')) window.render = t => film.platePreview(Math.floor(t));
