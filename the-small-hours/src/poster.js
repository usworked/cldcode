// The poster: one frame of the film (he lifts his hat to the only lit window), with the title cut into the night sky above the tower.
import { frame } from './film.js';
import { grad, path } from './deco.js';
export function poster(g, t = 9.2) {
  frame(g, t); g.save();
  g.save(); g.clip(path([[499, 0], [525, 58], [510, 122], [1410, 122], [1395, 58], [1421, 0]], true)); g.fillStyle = grad(g, 0, 0, 0, 122, [[0, '#2B1329', 1], [.80, '#361A30', 1], [1, '#40202F', 0]]); g.fillRect(480, 0, 960, 122); g.restore();
  const set = z => { g.font = `${z}px Limelight`; g.letterSpacing = `${z * .16}px`; }, W = 790; g.textAlign = 'center'; g.textBaseline = 'middle'; set(100); const z = 100 * W / g.measureText('THE SMALL HOURS').width; set(z);
  g.shadowColor = '#FFB84E'; g.shadowBlur = 26; g.fillStyle = grad(g, 0, 61 - z * .40, 0, 61 + z * .40, [[0, '#FFF6D8'], [.42, '#F4D58C'], [.55, '#D9A94E'], [1, '#F1CB78']]); g.globalAlpha = .55; g.fillText('THE SMALL HOURS', 960 + z * .08, 61); g.shadowBlur = 0; g.globalAlpha = 1; g.fillText('THE SMALL HOURS', 960 + z * .08, 61); g.restore();
}
