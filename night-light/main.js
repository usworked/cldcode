// Page contract: window.READY, window.render(t), window.DUR, window.EV, window.TEXTS
import { textures } from './engine/toon.js';
const Q = new URLSearchParams(location.search);
const cv = document.getElementById('c'), g = cv.getContext('2d');
await Promise.all(['80px Slab', '500 40px Jost', '700 40px Jost'].map(f => document.fonts.load(f)));
textures();
const film = await import('./film.js');
const sheet = Q.get('test') === 'sheet' ? await import('./sheet.js') : null;
window.DUR = sheet ? 2 : film.DUR;
window.EV = film.events();
window.TEXTS = t => (sheet ? [] : film.texts(t));
window.render = t => {
  g.setTransform(1, 0, 0, 1, 0, 0);
  if (sheet) sheet.drawSheet(g, t);
  else film.renderFilm(g, t, Q);
};
window.READY = true;
