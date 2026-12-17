import { setCtx, K } from './toon.js';
const Q = new URLSearchParams(location.search);
const cv = document.getElementById('c'), g = cv.getContext('2d');
setCtx(g);
await Promise.all(['80px Titan', '40px Lilita', '40px VT', '40px Gochi', '40px Arch', '400 40px Inter', '700 40px Inter', '900 40px Inter'].map(f => document.fonts.load(f)));
const film = await import('./film.js');
window.EV = film.events(); window.SRT = film.srtCues(); window.TEXTS = film.texts;
const mods = {};
window.render = async t => {
  g.setTransform(1, 0, 0, 1, 0, 0); setCtx(g); K.s = 1;
  if (Q.has('scene')) {   // ?scene=file.fn  : render one scene function alone (review)
    const [file, fn] = Q.get('scene').split('.');
    const m = mods[file] || (mods[file] = await import('./' + file + '.js'));
    g.fillStyle = '#fff'; g.fillRect(0, 0, 1920, 1080); m[fn](g, t, Object.fromEntries(Q)); return;
  }
  film.renderFilm(g, t, Q);
};
window.DUR = film.DUR;
window.READY = true;
