import { Impasto } from '../engine/impasto.js';
import * as H from '../scenes/home.js';
import * as W from '../scenes/world.js';
const B = { phone: () => H.buildPhone('night'), phoneDay: () => H.buildPhone('day'), dawn: () => H.buildRoom('dawn'), night: () => H.buildRoom('night'), mat: H.buildMatFlat, roll: H.buildMatRolled, tap: H.buildTap, sink: H.buildSink, hands: H.buildHands, title: H.buildTitle, street: W.buildStreet, train: W.buildTrain, office: W.buildOffice, floor: W.buildFloor, d1: W.buildDoorOffice, d2: W.buildDoorLift, d3: W.buildDoorTrain, face: W.buildFace, sky: W.buildRoofSky, roof: W.buildRoofCity, river: W.buildRiver, city: W.buildCity };
export async function setup(canvas) {
  await document.fonts.load('600 100px "Cormorant Garamond"');
  const q = new URLSearchParams(location.search), name = q.get('p'), grey = +(q.get('grey') || 0);
  const E = new Impasto(canvas);
  const t0 = performance.now(); const pl = (window.__mods?.[name] || B[name])(); const ms = performance.now() - t0;
  const b = E.batch(pl.strokes.data()), tx = E.texture(pl.ref.ctx.canvas);
  const z = Math.min(1920 / pl.w, 1080 / pl.h);
  console.log('plate', name, pl.strokes.n, 'strokes', Math.round(ms), 'ms');
  window.DUR = 1;
  return t => { E.begin([.1, .1, .1]); const cam = { x: pl.w / 2, y: pl.h / 2, zoom: z }; E.under(tx, pl.w, pl.h, { cam, grey }); E.draw(b, { cam, grey }); E.finish({ vig: .1 }); };
}
