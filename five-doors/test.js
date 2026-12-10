// Model sheet: the rig in its key poses, both outfits, plus the old man from above.
import { Impasto, Strokes, hex } from './engine/impasto.js';
import { man, POSE, walkPose, manBack, oldManTop, topPerson } from './scenes/man.js';
export async function setup(canvas) {
  const E = new Impasto(canvas), s = new Strokes(8192);
  return t => {
    E.begin([.82, .78, .7]); s.clear();
    const names = ['stand', 'qiyam', 'ruku', 'sujud', 'jalsa', 'kneel', 'ledge', 'desk', 'bedSit'];
    names.forEach((n, i) => man(s, POSE[n], 120 + i * 205, 470, 380, { outfit: i < 5 ? 'prayer' : 'day', seed: i + 1 }));
    [0, 1.2, 2.4].forEach((ph, i) => man(s, walkPose(ph, 1), 200 + i * 220, 1000, 380, { seed: 20 + i }));
    [0, 1.5].forEach((ph, i) => man(s, walkPose(ph, 0), 900 + i * 200, 1000, 380, { seed: 30 + i }));
    manBack(s, 1350, 1000, 400, {});
    [0, 1, 2, 3].forEach((k, i) => oldManTop(s, 1560 + (i % 2) * 220, 650 + Math.floor(i / 2) * 200, 70, k, { seed: 40 + i }));
    topPerson(s, 1600, 960, 50, { ang: 0, seed: 50 }); topPerson(s, 1750, 960, 50, { ang: 1.5, seed: 51, coat: '#5a4038' });
    E.drawNow(s.data(), { grey: 0, run: 0 }); E.finish();
  };
}
