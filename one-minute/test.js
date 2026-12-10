// development views: ?test=set&t=<view index>, ?test=poses&t=<0|1>
import { P, mix } from './actors.js';
export function test(ctx, mode, t, renderer, post) {
  const { V, L, FLOOR, boy, mom, props } = ctx;
  ctx.reset();
  const i = Math.floor(t + 1e-6);
  if (mode === 'set') {
    const looks = ['noon', 'asr', 'sunset', 'night', 'predawn', 'sunrise', 'dusk', 'noon', 'noon', 'noon'];
    ctx.look(looks[i % looks.length]);
    ctx.set.sun.position.set(-8, [40, 26, 10, 0, 4, 9, 4, 40, 40, 40][i % 10], -80);
    const views = [
      { pos: [-2, 42, 75], at: [-2, 4, -8], fov: 40, aper: 200, span: 50 },
      { pos: [-7, 9, 6], at: [-7, 8, -14], fov: 40, aper: 300, span: 30 },
      { pos: [-7, 9, 6], at: [-7, 8, -14], fov: 40, aper: 300, span: 30 },
      { pos: [-7, 9, 6], at: [-7, 8, -14], fov: 40, aper: 300, span: 30 },
      { pos: [-7, 12, 9], at: [-7, 4, -10], fov: 38, aper: 400 },
      { pos: [-7, 9, 6], at: [-7, 8, -14], fov: 40, aper: 300, span: 30 },
      { pos: [18, 10, 9], at: [22, 3, -6], fov: 40, aper: 400 },
      { pos: [-26, 10, 6], at: [-26, 6, -12], fov: 40, aper: 400 },
      { pos: [60, 90, 160], at: [0, 0, -20], fov: 34, aper: 120, span: 90 },
      { pos: [18, 12, -10], at: [18, 0, -30], fov: 40, aper: 200, span: 40 },
    ];
    ctx.cam(views[i % views.length]);
    if (i === 4 || i === 1) { mom.pose({ ...P.stand(), ...P.qiyam(), x: L.matHer.x, y: FLOOR + .22, z: L.matHer.z + 1.5, ry: Math.PI, face: 'prayer' }); }
  } else if (mode === 'poses') {
    ctx.look('noon');
    const list = i === 0 ? ['stand', 'takbir', 'qiyam', 'ruku', 'sujood', 'julus'] : ['knock', 'finger', 'sitChair', 'sitFloor', 'sitKnees', 'lie'];
    const who = i === 0 ? mom : boy, other = i === 0 ? boy : mom;
    // side view row: put six copies by re-posing the same rig is impossible, so render one rig per call; use t fraction to pick
    const k = Math.round((t - i) * 10) % 6;
    const name = list[k];
    who.pose({ ...P[name](), x: -7, y: FLOOR, z: -4, ry: 0, face: ['smile', 'wince', 'prayer', 'cry', 'shock', 'love'][k], finger: name === 'finger', kufi: i === 1 && k === 2 });
    ctx.cam({ pos: [4.5, 5.2, -2], at: [-7, 4.0, -4], fov: 50, aper: 120 });
  } else if (mode === 'bed') {
    ctx.look('noon');
    const PI = Math.PI;
    boy.pose({ ...P.stand(), hip: [-.05, -.05], sh: [[0, .15], [0, .15]], x: 23.6, y: 3.95, z: -4.2, ry: PI, pitch: PI / 2, face: 'sleep', head: [0, .9, 0] });
    const b = props.blanket; b.position.x = 23.6; b.children[0].visible = false; b.children[1].visible = false; props.hump.visible = true;
    props.hump.scale.set(1.05, 1.35, i % 2 ? 1.02 : .86); props.hump.position.set(0, .2, i % 2 ? -2.4 : -.9); b.position.z = L.bed.z + 1.0;
    ctx.cam(i < 2 ? { pos: [14, 12, 6], at: [24, 3, -7], fov: 38, aper: 100 } : { pos: [34, 5, -6], at: [24, 4, -7], fov: 38, aper: 100 });
  } else if (mode === 'faces') {
    ctx.look('noon');
    const names = ['neutral', 'sleep', 'smile', 'grin', 'laugh', 'bored', 'absorbed', 'guilty', 'annoyed', 'groan', 'wince', 'pain', 'tired', 'hurt', 'love', 'peace', 'alert', 'shock', 'cry', 'weep', 'resolve', 'sad'];
    const k = Math.round(t * 10) % names.length, who = i % 2 ? boy : mom;
    who.pose({ ...P.stand(), x: -7, y: FLOOR, z: -4, ry: 0, face: names[k] });
    ctx.cam({ pos: [-7, who === mom ? 8.4 : 6.6, 4.5], at: [-7, who === mom ? 8.1 : 6.3, -4], fov: 26, aper: 300 });
  }
  post.composer.render();
}
export function bedTest(ctx, t) {}
