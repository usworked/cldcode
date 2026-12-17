// Page contract: window.READY, window.render(t), window.DUR, window.EV
import { textures } from './engine/toon.js';
const cv = document.getElementById('c'), g = cv.getContext('2d');
textures();
const cuts = await (await fetch('cuts.json')).json();
const film = await import('./film.js');
film.setup(cuts);
window.DUR = film.DUR(); window.EV = film.events();
window.SHOT = t => film.shots().find(s => t >= s.t0 && t < s.t1);
window.render = async t => { g.setTransform(1, 0, 0, 1, 0, 0); film.renderFilm(g, t); };
window.READY = true;
