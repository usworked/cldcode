import { Impasto, Strokes, hex } from '../engine/impasto.js';
import { Ref, paintRef } from '../engine/plate.js';
import { man, POSE, gait, mixPose } from '../scenes/figure.js';
import { lin } from '../scenes/common.js';
export async function setup(canvas) {
  const E = new Impasto(canvas), s = new Strokes(4096);
  const R = new Ref(1920, 1080, .5);
  R.fill(c => c.rect(0, 0, 1920, 1080), lin(0, 0, 0, 1080, [[0, '#6a6e78'], [.7, '#8a8478'], [.71, '#5a4a40'], [1, '#4a3c34']]), { dir: 0, maxR: 40 });
  const bg = paintRef(R, { R: [30, 15, 8] }); const b = E.batch(bg.data()); const tx = E.texture(R.ctx.canvas);
  window.DUR = 1;
  return t => {
    E.begin(); E.under(tx, 1920, 1080, { grey: 0 }); E.draw(b, { grey: 0 });
    s.clear();
    const H = 380, y = 760, list = [['stand', 'day', 1], ['qiyam', 'night', 1], ['takbir', 'night', 1], ['ruku', 'night', 1], ['sujood', 'night', 1], ['sit', 'night', 1]];
    list.forEach(([k, look, f], i) => man(s, 150 + i * 300, y, H, POSE[k], { look, f, seed: i * 100 }));
    man(s, 200, 1060, 240, gait(.0, 1), { look: 'day', f: 1, seed: 900 });
    man(s, 400, 1060, 240, gait(1.6, 1), { look: 'day', f: 1, seed: 900 });
    man(s, 600, 1060, 240, gait(0, 0), { look: 'day', f: -1, seed: 900 });
    man(s, 800, 1060, 240, POSE.bedSit, { look: 'night', f: 1, seed: 901 });
    man(s, 1100, 1060, 240, POSE.desk, { look: 'day', f: -1, seed: 902 });
    man(s, 1400, 1060, 240, POSE.lie, { look: 'sleep', f: 1, seed: 903 });
    man(s, 1750, 1060, 240, POSE.holdPole, { look: 'day', f: 1, seed: 904 });
    E.drawNow(s.data(), { grey: 0, run: 0 });
    E.finish({ vig: .1 });
  };
}
