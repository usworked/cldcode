// FLOOR SEVEN · whole-film assembly: segments → picture; monitor transitions, home stage, slot reels, boss tile flip, the reveal, the loop, events.
import { P, K, setCtx, part, line, circ, rrect, poly, outlined } from './toon.js';
import { hero, hostBack, head } from './chars.js';
import { drawStage, TV, tvCam, BTN, PHONE, BULBS, bulb, button, hostArm, phone, tally, floorDial } from './stage.js';
import { timer, command, stamp } from './hud.js';
import { pose, mix } from './rig.js';
import { SEGS, S, find, bt, DUR } from './timeline.js';
import * as INK from './g_ink.js';
import * as CRY from './g_crayon.js';
import * as TRM from './g_term.js';
import * as RS from './g_riso.js';
import * as BL from './g_blue.js';
import * as SW from './g_swiss.js';
import * as BOSS from './g_boss.js';
import { clamp, seg, eo, ei, ss, lerp, mulberry, back } from '/core/lib.js';
const TAU = Math.PI * 2;
export { DUR };
const SCENE = { G1: INK.sceneSneak, G2: CRY.sceneGrab, G3: TRM.sceneAnswer, G4: RS.sceneHide, G5: BL.sceneClimb, G6: SW.sceneRun, BOSS: BOSS.sceneBoss };
const GAMES = ['G1', 'G2', 'G3', 'G4', 'G5', 'G6'];
let MAIN = null;
const canvas = () => { const c = new OffscreenCanvas(1920, 1080); return [c, c.getContext('2d')]; };
function renderTo(ctx, fn) { setCtx(ctx); ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, 1920, 1080); fn(ctx); ctx.restore(); setCtx(MAIN); K.s = 1; }
const CACHE = {};
function still(key, fn) { if (CACHE[key]) return CACHE[key]; const [c, x] = canvas(); renderTo(x, fn); return (CACHE[key] = c); }
const gameAt = (id, lt) => still(`${id}_${lt.toFixed(3)}`, x => SCENE[id](x, lt));
const lastFrame = id => gameAt(id, S[id].t1 - S[id].t0 - (S[id].replay ? 2.2 : 0) - 1e-3);
const firstFrame = id => gameAt(id, .02);
const beatOf = s => s.beat || (s.t1 - s.t0) / s.beats;

// ───────── events (sound + cues), exported to events.json ─────────
export function events() {
  const E = [], ev = (t, type, o = {}) => E.push({ t: +t.toFixed(4), type, ...o });
  for (const s of SEGS) {
    if (s.kind === 'game' || s.kind === 'boss') ev(s.kind === 'boss' ? bt('BOSS', 4) : s.t0, 'cmd_slam', { medium: s.medium || 'boss' });
    if (s.kind === 'home' && s.prev) ev(s.t0, 'tv_out', { ok: S[s.prev].ok });
    if (s.kind === 'home' && s.next) { ev(s.t1 - .55, 'button'); ev(s.t1 - .3, 'tv_in'); }
  }
  ev(bt('OPEN', 0), 'bulb', { i: 0 }); ev(bt('OPEN', 1), 'bulb', { i: 1 }); ev(bt('OPEN', 2), 'bulb', { i: 2 }); ev(bt('OPEN', 3), 'whoosh'); ev(bt('OPEN', 5), 'button_big'); ev(S.OPEN.t1 - .12, 'tv_in');
  ev(S.H3.t0 + .2, 'crack'); ev(S.H5.t0 + .2, 'crack');
  ev(S.H4.t0 + .5, 'whoosh'); ev(S.H4.t0 + .9, 'sting');
  for (const id of ['SPEED1', 'SPEED2']) { const s = S[id]; ev(s.t0, 'reels_spin', { dur: s.beatT[3] - s.t0 }); for (let k = 1; k <= 3; k++) ev(s.beatT[k], 'reel_stop', { k }); }
  ev(S.H6.t0, 'lights_off'); for (let k = 1; k < 5; k++) ev(bt('H6', k), 'heartbeat');
  // game foley
  const g = id => S[id].t0;
  for (let k = 0; k < 18; k++) { const tt = INK.SNEAK.snag - 1.2 + k * .14; if (tt > .55 && tt < INK.SNEAK.door) ev(g('G1') + tt, 'tiptoe', { k }); }
  ev(g('G1') + INK.SNEAK.snag, 'glass'); ev(g('G1') + INK.SNEAK.snag + .45, 'drip'); ev(g('G1') + INK.SNEAK.wrap, 'cloth'); ev(g('G1') + INK.SNEAK.shut, 'door_shut');
  for (let k = 0; k < 7; k++) ev(g('G2') + .6 + k * .13, 'step', { k }); ev(g('G2') + CRY.GRAB.dig + .3, 'dig', { dur: .6 }); ev(g('G2') + CRY.GRAB.pull, 'card_snap'); ev(g('G2') + CRY.GRAB.hold, 'twinkle'); ev(g('G2') + CRY.GRAB.push, 'whoosh_soft');
  ev(g('G3') + .2, 'ring', { dur: TRM.ANS.dead - .2 }); for (let k = 0; k < 20; k++) ev(g('G3') + TRM.ANS.run0 + k * .14, 'blip', { k }); ev(g('G3') + TRM.ANS.dive, 'dive'); ev(g('G3') + TRM.ANS.dead, 'hangup'); ev(g('G3') + TRM.ANS.grab, 'thud'); ev(g('G3') + TRM.ANS.grab + .1, 'dialtone', { dur: .9 }); ev(g('G3') + TRM.ANS.rep0, 'replay_in');
  ev(g('G4') + RS.HIDE.beam0, 'beam_hum', { dur: RS.HIDE.beam1 - RS.HIDE.beam0 }); for (let k = 0; k < 6; k++) ev(g('G4') + RS.HIDE.run0 + k * .14, 'step', { k }); ev(g('G4') + RS.HIDE.duck, 'scrape'); ev(g('G4') + RS.HIDE.peek, 'breath');
  for (let k = 0; k < 6; k++) ev(g('G5') + BL.CLIMB.c0 + k * .26, 'creak', { k }); ev(g('G5') + BL.CLIMB.slip, 'slip'); ev(g('G5') + BL.CLIMB.card + .55, 'clatter'); ev(g('G5') + BL.CLIMB.catch, 'grip');
  for (const k of [3, 4, 5, 6]) ev(g('G6') + k * S.G6.beat, 'slam', { k }); ev(g('G6') + 7 * S.G6.beat, 'slam', { k: 7, big: true }); ev(g('G6') + SW.RUN.slide, 'slide');
  // boss
  const bb = k => bt('BOSS', k);
  for (let k = 0; k < 6; k++) ev(bt('BOSS', k * .5), 'tile_flip', { k }); for (let k = 0; k < 6; k++) ev(bt('BOSS', 2.5 + k * .25), 'tile_flip', { k: k + 6, soft: true });
  ev(bb(BOSS.BT.pat), 'pat'); ev(bb(BOSS.BT.deny - .4), 'rattle'); ev(bb(BOSS.BT.deny), 'denied'); for (let k = 0; k < 3; k++) ev(bb(BOSS.BT.still + 1 + k), 'heartbeat');
  ev(bb(BOSS.BT.slide), 'card_slide'); ev(bb(BOSS.BT.pick), 'step'); ev(bb(BOSS.BT.ok), 'granted'); ev(bb(BOSS.BT.open), 'door_open');
  // reveal
  const r = t => S.REVEAL.t0 + t;
  for (let k = 0; k < 5; k++) ev(r(.5 + k * .36), 'step', { k }); ev(r(R.turn0), 'chair'); ev(r(R.turn0 + .4), 'sting_low'); ev(r(R.stand), 'chair'); ev(r(R.cap0 + .3), 'cloth');
  ev(r(R.scratch0), 'scratch', { dur: R.scratch1 - R.scratch0 }); ev(r(R.lift), 'pickup'); for (let k = 0; k < 4; k++) ev(r(R.dial0 + k * .22), 'dial', { k }); ev(r(R.ring0), 'ring', { dur: R.hang - R.ring0, far: true }); ev(r(R.hang), 'hangup'); ev(r(R.cam1), 'cam_switch'); ev(r(R.ring0 - .1), 'cam_switch');
  for (let k = 0; k < 4; k++) ev(r(R.exit0 + k * .3), 'step', { k }); ev(r(R.sit), 'chair'); for (let i = 0; i < 3; i++) ev(r(R.bulbs + i * .43), 'bulb', { i }); ev(r(R.hover), 'tick');
  ev(S.LOOP.t0, 'button_big'); ev(S.LOOP.t0 + .2, 'tv_in'); ev(bt('LOOP', 1), 'cmd_slam', { medium: 'ink', loop: true });
  ev(S.END.t0 + .2, 'tv_out'); ev(S.END.t0 + R.off, 'crt_off'); ev(S.END.t0 + R.title, 'title');
  E.sort((a, b) => a.t - b.t); return E;
}
// reveal + end local times (s)
export const R = { walk0: .3, walk1: 2.0, turn0: 2.3, turn1: 2.75, stand: 3.6, cap0: 4.2, cap1: 5.0, scratch0: 5.5, scratch1: 6.4, lift: 6.8, dial0: 7.1, ring0: 8.0, hang: 8.9, cam1: 9.15, exit0: 9.9, exit1: 11.0, sit: 11.3, bulbs: 12.0, hover: 13.3, off: 1.6, title: 2.0 };
export function srtCues() {
  const c = [];
  for (const s of SEGS) if (s.kind === 'game') c.push({ t0: s.t0, t1: s.t0 + .9, text: s.cmd });
  c.push({ t0: bt('BOSS', 4), t1: bt('BOSS', 4) + .9, text: 'UNLOCK!' });
  for (const id of ['SPEED1', 'SPEED2']) c.push({ t0: S[id].beatT[1], t1: S[id].t1, text: 'SPEED UP!' });
  c.push({ t0: bt('LOOP', 1), t1: bt('LOOP', 1) + .9, text: 'SNEAK!' });
  c.push({ t0: S.END.t0 + R.title, t1: S.END.t1, text: 'FLOOR SEVEN' });
  return c.sort((a, b) => a.t0 - b.t0);
}
export function texts(t) {   // for readcheck: the end title is the only text meant to be read at length
  if (t >= S.END.t0 + R.title + .3) return [{ id: 'title', text: 'FLOOR SEVEN', x0: 420, y0: 380, x1: 1500, y1: 620 }];
  return [];
}

// ───────── home segments ─────────
function hostTick(t) { return Math.max(0, Math.cos((t % S.G1.beat) / S.G1.beat * TAU)) ; }
function homeSeg(g, s, lt, t) {
  const dur = s.t1 - s.t0, bl = beatOf(s);
  const tin = bl > .5 ? .33 : .25, tout = .3;
  let u = 0, screen = lastFrame(s.prev), showStamp = true;
  if (lt < tin) u = 1 - eo(lt / tin);
  const goNext = s.next && lt > dur - tout;
  if (goNext) { u = ei((lt - (dur - tout)) / tout); screen = firstFrame(s.next); showStamp = false; }
  const press = s.next ? seg(lt, dur - .62, dur - .55) * (1 - seg(lt, dur - .45, dur - .35)) : 0;
  const lift = s.next ? Math.sin(seg(lt, dur - .9, dur - .55) * Math.PI / 2) * (1 - seg(lt, dur - .55, dur - .5)) : 0;
  const prevLives = s.lives, crackI = s.crack;
  const st = {
    lives: crackI != null ? (lt < .2 ? prevLives : prevLives - 1) : prevLives,
    crack: crackI != null && lt >= .2 && lt < 1.1 ? [crackI, seg(lt, .2, 1.1)] : null,
    floor: S[s.prev].floor + (s.next ? ss(seg(lt, dur * .5, dur - .4)) : 0),
    screen, tallies: 3, dark: !!s.dark && lt > .05, blink: s.dark ? .5 + .5 * Math.cos(lt * 9) : null,
    host: { tick: s.dark ? 0 : hostTick(t), lift, press },
  };
  if (s.dark) { st.host.tick = 0; st.lives = 1; st.spotX = 1250; }
  g.save(); tvCam(g, u);
  // mirror moment: push into the host's bandaged hand and hold
  let mk = 0;
  if (s.mirror) { mk = ss(seg(lt, .45, 1.05)) * (1 - ss(seg(lt, dur - 1.0, dur - .45))); if (mk > 0) { const k = 1 + mk * 2.1, cx = lerp(960, BTN.x + 10, mk), cy = lerp(540, BTN.y - 60, mk); g.translate(960, 540); g.scale(k, k); g.translate(-cx, -cy); } }
  drawStage(g, t, st);
  if (s.prev && showStamp && lt > tin * .6 && mk < .3) stamp(g, S[s.prev].ok, TV.cx + 300, TV.cy + 150, lt - tin * .6, .8);
  g.restore();
}
// ───────── SPEED UP: slot reels of earlier floors ─────────
function speedSeg(g, s, lt) {
  const done = GAMES.filter(id => S[id].t1 <= s.t0), items = done.map(lastFrame), w = 640;
  const stops = [1, 2, 3].map(k => s.beatT[k] - s.t0);
  for (let k = 0; k < 3; k++) {
    const x0 = k * w; g.save(); g.beginPath(); g.rect(x0, 0, w, 1080); g.clip();
    if (lt >= stops[k]) { const b2 = lt - stops[k]; g.translate(0, Math.sin(b2 * 30) * 60 * Math.exp(-b2 * 12)); reelTile(g, k, x0, w, s.n); g.restore(); continue; }
    const pos = 5200 * lt + k * 500, n = items.length + 1, off = ((pos % (n * 1080)) + n * 1080) % (n * 1080), idx = Math.floor(off / 1080), fy = -(off - idx * 1080);
    for (let m = 0; m < 2; m++) { const ii = (idx + m) % n, yy = fy + m * 1080; if (ii === items.length) { g.save(); g.translate(0, yy); reelTile(g, k, x0, w, s.n); g.restore(); } else { g.drawImage(items[ii], x0, 0, w, 1080, x0, yy, w, 1080); g.globalAlpha = .35; g.drawImage(items[ii], x0, 0, w, 1080, x0, yy - 80, w, 1080); g.globalAlpha = 1; } }
    g.restore();
  }
  g.fillStyle = P.ink; for (const x of [0, 640, 1280, 1920]) g.fillRect(x - 12, 0, 24, 1080);
  const gr = g.createLinearGradient(0, 0, 0, 1080); gr.addColorStop(0, 'rgba(5,4,10,.6)'); gr.addColorStop(.2, 'rgba(5,4,10,0)'); gr.addColorStop(.8, 'rgba(5,4,10,0)'); gr.addColorStop(1, 'rgba(5,4,10,.6)'); g.fillStyle = gr; g.fillRect(0, 0, 1920, 1080);
  const zu = seg(lt, s.t1 - s.t0 - .2, s.t1 - s.t0); if (zu > 0) { g.fillStyle = `rgba(255,255,255,${zu * .55})`; g.fillRect(0, 0, 1920, 1080); }
}
function reelTile(g, k, x0, w, n) {
  g.fillStyle = [P.orange, P.blue, P.lemon][k]; g.fillRect(x0, 0, w, 1080);
  g.save(); g.translate(x0 + w / 2, 540); g.fillStyle = 'rgba(255,255,255,.16)'; for (let i = 0; i < 16; i += 2) { g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 1400, i / 16 * TAU, (i + 1) / 16 * TAU); g.fill(); }
  outlined(g, ['SPEED', 'UP', '!'][k], 0, 70, { font: `${k === 0 ? 170 : 230}px Titan`, lw: 22, fill: P.white, shadow: P.ink, sd: [10, 14] });
  g.restore();
}
// ───────── opening: the lives board alone, then the bandaged hand slams the button ─────────
function openSeg(g, lt, t) {
  const s = S.OPEN, b = s.beat;
  g.fillStyle = P.night; g.fillRect(0, 0, 1920, 1080);
  if (lt < 3 * b) {   // extreme close on the bulb column, lighting one by one; slow push
    const k = 2.2 + lt * .08;
    g.save(); g.translate(960, 540); g.scale(k, k); g.translate(-150, -470);
    const n = lt >= 2 * b ? 3 : lt >= b ? 2 : 1;
    part(rrect(80, 200, 140, 520, 30), P.panel, P.panelD, { sh: 8 });
    for (let i = 0; i < 3; i++) bulb(g, BULBS[i].x, BULBS[i].y, { on: i < n ? 1 : 0 });
    tally(g, 3, 250, 520, .8);
    g.restore();
    g.fillStyle = 'rgba(5,4,10,.25)'; g.fillRect(0, 0, 1920, 1080);
    return;
  }
  // insert on the button: the host's bandaged hand rises and slams on beat 5
  const u = lt - 3 * b, slam = 2 * b;
  g.save(); g.translate(960, 600); g.scale(3, 3); g.translate(-BTN.x, -BTN.y + 20);
  drawStage(g, t, { lives: 3, floor: 1, host: { hide: true } });
  const lift = u < slam ? Math.sin(seg(u, 0, slam * .8) * Math.PI / 2) * (1 - seg(u, slam - .08, slam)) : 0, press = u >= slam ? 1 : 0;
  button(g, BTN.x, BTN.y, press);
  hostArm(g, BTN.x + 260, BTN.y - 260, BTN.x, BTN.y, lift, 0);
  g.restore();
  if (u >= slam) { g.fillStyle = `rgba(255,255,255,${.55 * Math.max(0, 1 - (u - slam) / .15)})`; g.fillRect(0, 0, 1920, 1080); }
  // speed lines
  g.save(); g.globalAlpha = .4 * seg(u, .2, slam); g.strokeStyle = P.blue; g.lineWidth = 8; for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; g.beginPath(); g.moveTo(960 + Math.cos(a) * 760, 560 + Math.sin(a) * 760); g.lineTo(960 + Math.cos(a) * 1400, 560 + Math.sin(a) * 1400); g.stroke(); } g.restore();
}
// ───────── boss: tiles of every floor flip in, then flip into the boss frame ─────────
function bossSeg(g, s, lt, t) {
  const b = s.beat, kb = lt / b;
  if (kb < 4) {
    g.fillStyle = P.night; g.fillRect(0, 0, 1920, 1080);
    const bossF = gameAt('BOSS', 4 * b + .01), tw = 640, th = 540;
    for (let k = 0; k < 6; k++) {
      const c = k % 3, r = Math.floor(k / 3), x = c * tw, y = r * th;
      const tIn = k * .5, tOut = 2.5 + (c + r) * .25;
      if (kb < tIn) continue;
      let sx = eo(seg(kb, tIn, tIn + .2)), face = 0;
      if (kb >= tOut) { const u = seg(kb, tOut, tOut + .3); sx = Math.abs(Math.cos(u * Math.PI)); face = u >= .5 ? 1 : 0; }
      g.save(); g.translate(x + tw / 2, y + th / 2); g.scale(Math.max(.02, sx), 1); g.translate(-(x + tw / 2), -(y + th / 2));
      if (face) g.drawImage(bossF, x, y, tw, th, x, y, tw, th);
      else { g.drawImage(lastFrame(GAMES[k]), 0, 0, 1920, 1080, x + 10, y + 10, tw - 20, th - 20); g.strokeStyle = P.lemon; g.lineWidth = 8; g.strokeRect(x + 10, y + 10, tw - 20, th - 20); }
      g.restore();
    }
    // floor dial swings to 7 in the middle
    floorDial(g, 6 + seg(kb, 1, 2.5), 960, 600, 1.3 * (1 - seg(kb, 2.4, 2.6)));
    return;
  }
  BOSS.sceneBoss(g, lt); setCtx(g); K.s = 1;
  command(g, 'UNLOCK!', lt - 4 * b, .64);
  const p = clamp((kb - 4) / 9.5);
  if (kb < BOSS.BT.still || kb > BOSS.BT.pick) timer(g, p, 10, t);
}
// ───────── the twist ─────────
let ROOM = null;
function roomShot() {   // what CAM 07 sees: the room itself, from above the door (cached)
  if (ROOM) return ROOM;
  const [c, x] = canvas(); renderTo(x, xx => { drawStage(xx, 0, { lives: 1, floor: 7, tallies: 3, host: {} }); xx.fillStyle = 'rgba(20,60,120,.35)'; xx.fillRect(0, 0, 1920, 1080); });
  return (ROOM = c);
}
function revealSeg(g, lt, t) {
  const T12 = Math.floor(lt * 12) / 12;
  // monitor feed
  let screen = roomShot();
  if (lt >= R.ring0 - .1 && lt < R.cam1) screen = gameAt('G3', lt >= R.hang ? 4.0 : 1.0 + (lt - R.ring0) % .5);
  if (lt >= R.cam1) screen = gameAt('G1', .6 + Math.floor((lt - R.cam1) * 8) / 8 * .9);
  const hostSeated = lt < R.stand;
  const turn = ss(seg(lt, R.turn0, R.turn1));
  const lift = lt >= R.lift && lt < R.hang ? eo(seg(lt, R.lift, R.lift + .3)) : 0;
  const bulbsOn = lt < R.bulbs ? 1 : 1 + Math.min(2, Math.floor((lt - R.bulbs) / .43) + 1);
  const heroSeated = lt >= R.sit;
  const st = {
    lives: heroSeated ? Math.min(3, bulbsOn) : 1, floor: 7, screen, tallies: lt >= R.scratch0 ? 4 : 3, scratch: seg(lt, R.scratch0, R.scratch1),
    lift, ring: 0, cam: lt >= R.cam1 ? 1 : lt >= R.ring0 - .1 ? 3 : 7,
    host: hostSeated ? { turn, face: 'tired', tick: 0, noArm: turn > .5 } : heroSeated ? { hoodie: true, tick: lt > R.hover ? hostTick(t) : 0, lift: seg(lt, R.hover, R.hover + .35) } : { hide: true },
  };
  // camera: wide → push to the faces for the turn → out for the handover → insert on the tally → out
  let cam = { k: 1, x: 960, y: 540 };
  const faces = ss(seg(lt, R.turn0 - .2, R.turn1)) * (1 - ss(seg(lt, R.stand - .2, R.stand + .3)));
  const ins = ss(seg(lt, R.scratch0 - .3, R.scratch0)) * (1 - ss(seg(lt, R.scratch1, R.scratch1 + .3)));
  const mon = ss(seg(lt, R.ring0 - .3, R.ring0)) * (1 - ss(seg(lt, R.exit0 - .2, R.exit0 + .3))) * .55;
  if (faces > 0) cam = { k: lerp(1, 1.7, faces), x: lerp(960, 1640, faces), y: lerp(540, 640, faces) };
  if (ins > 0) cam = { k: lerp(1, 2.8, ins), x: lerp(960, 860, ins), y: lerp(540, 950, ins) };
  if (mon > 0) cam = { k: lerp(1, 1.9, mon), x: lerp(960, TV.cx, mon), y: lerp(540, TV.cy + 40, mon) };
  g.save(); g.translate(960, 540); g.scale(cam.k, cam.k); g.translate(-cam.x, -cam.y);
  drawStage(g, t, st);
  // door light from the right edge
  const gr = g.createLinearGradient(2000, 0, 1500, 0); gr.addColorStop(0, 'rgba(180,225,255,.55)'); gr.addColorStop(1, 'rgba(180,225,255,0)'); g.fillStyle = gr; g.fillRect(1500, -200, 600, 1400);
  // the standing host (same rig as the hero, guard jacket) after he gets up
  const capOnHero = lt >= R.cap1, capMove = seg(lt, R.cap0, R.cap1);
  if (!hostSeated && lt < R.exit1) {
    let hx = 1500, a = pose('stand');
    if (lt < R.cap0) a = mix(pose('sit'), pose('stand'), eo(seg(lt, R.stand, R.stand + .4)));
    else if (lt < R.cap1) a = { ...pose('stand'), sR: lerp(.1, 2.6, Math.sin(capMove * Math.PI)), eR: .4 };
    else if (lt < R.scratch1) a = { ...pose('grab'), lean: .3 };
    else if (lt < R.hang + .2) { hx = 1200; a = { ...pose('stand'), sR: 1.2, eR: 1.6, head: .1 }; }
    else { a = pose('walk', T12 * 9); hx = lerp(1200, 2150, seg(lt, R.exit0, R.exit1)); }
    if (lt >= R.scratch0 && lt < R.scratch1 + .2) hx = 900;
    if (lt >= R.lift && lt < R.exit0) hx = 760;
    if (lt >= R.exit0) { a = pose('walk', T12 * 9); hx = lerp(760, 2150, ss(seg(lt, R.exit0, R.exit1))); }
    const fade = 1 - seg(lt, R.exit1 - .4, R.exit1);
    g.save(); g.globalAlpha = fade;
    hero(hx, 1050, 2.3, a, { guard: true, cap: !capOnHero && lt < R.cap0 + capMove * 0, face: 'tired', older: true, band: true, flip: false });
    g.restore();
    if (lt >= R.cap0 && lt < R.cap1) { const cx = lerp(1530, 1735, capMove), cy = lerp(625, 610, capMove) - Math.sin(capMove * Math.PI) * 140; g.save(); g.translate(cx, cy); K.s = 2.3; g.scale(2.3, 2.3); const { drawCap } = CHARS; drawCap(0, 0, 24); g.restore(); K.s = 1; }
  }
  // the hero: walks in from the door, freezes, gets the cap, later walks to the chair
  if (!heroSeated) {
    let hx = lerp(2150, 1760, eo(seg(T12, R.walk0, R.walk1))), a = lt < R.walk1 ? pose('walk', T12 * 9) : pose('stand'), face = lt < R.turn1 ? 'alert' : 'shock';
    if (lt > R.cap1) face = 'scared';
    if (lt > R.exit1) { face = 'calm'; a = pose('walk', T12 * 9); hx = lerp(1760, 1560, seg(lt, R.exit1, R.sit)); }
    if (lt > R.turn1 && lt < R.stand) a = pose('shock');
    hero(hx, 1050, 2.3, a, { band: true, face, cap: capOnHero, flip: true });
  }
  // the turned host's face in the chair (close shot) is drawn by hostBack(turn)
  g.restore();
  if (lt < .5) { g.fillStyle = `rgba(225,242,255,${.6 * (1 - lt / .5)})`; g.fillRect(0, 0, 1920, 1080); }
  if (lt >= R.ring0 && lt < R.hang) { /* phone at the far end rings inside the monitor */ }
}
import * as CHARS from './chars.js';
function loopSeg(g, lt, t) {
  const b = S.LOOP.beat;
  if (lt < b) {   // insert: the hero's bandaged hand in the orange sleeve slams the button
    g.save(); g.translate(960, 600); g.scale(3, 3); g.translate(-BTN.x, -BTN.y + 20);
    drawStage(g, t, { lives: 3, floor: 1, tallies: 4, host: { hide: true } });
    button(g, BTN.x, BTN.y, lt > .12 ? 1 : 0);
    hostArm(g, BTN.x + 260, BTN.y - 260, BTN.x, BTN.y, lt < .12 ? 1 - lt / .12 : 0, 0, P.orange);
    g.restore();
    if (lt > .12) { g.fillStyle = `rgba(255,255,255,${.55 * Math.max(0, 1 - (lt - .12) / .15)})`; g.fillRect(0, 0, 1920, 1080); }
    // push into the monitor over the last 0.2 s
    return;
  }
  INK.sceneSneak(g, lt - b + .2); setCtx(g); K.s = 1;
  command(g, 'SNEAK!', lt - b, .75);
  timer(g, (lt - b) / (S.G1.t1 - S.G1.t0), 8, t);
}
function endSeg(g, lt, t) {
  // pull out of the monitor: the new host (the hero, cap on) at the desk; then the monitor dies to a dot; title
  const u = 1 - eo(seg(lt, 0, .45));
  const off = seg(lt, R.off, R.off + .35);
  const scr = off < 1 ? gameAt('G1', 2.2 + lt * .4) : null;
  g.save(); tvCam(g, u);
  drawStage(g, t, { lives: 3, floor: 1, tallies: 4, screen: off > 0 ? (x => { x.fillStyle = '#000'; x.fillRect(0, 0, 1920, 1080); const h = lerp(1080, 6, ss(seg(off, 0, .6))), w = lerp(1920, 20, ss(seg(off, .5, 1))); x.fillStyle = '#eaf6ff'; x.fillRect(960 - w / 2, 540 - h / 2, w, h); }) : scr, host: { hoodie: true, tick: hostTick(t), cap: true }, dark: lt > R.off + .3, spotX: 1450 });
  g.restore();
  const tt = lt - R.title;
  if (tt > 0) {
    const pop = back(seg(tt, 0, .3), 2);
    g.save(); g.translate(960, 500); g.scale(pop, pop);
    outlined(g, 'FLOOR SEVEN', 0, 40, { font: '190px Titan', lw: 24, fill: P.white, shadow: P.orange, sd: [10, 16] });
    g.restore();
    g.save(); g.globalAlpha = seg(tt, .3, .6); tally(g, 4, 900, 660, 1.2); g.restore();
  }
}
// ───────── main ─────────
export function renderFilm(g, t, Q) {
  MAIN = g; setCtx(g); K.s = 1;
  const s = find(t), lt = t - s.t0;
  g.save();
  if (s.kind === 'game') {
    SCENE[s.id](g, lt); setCtx(g); K.s = 1;
    const rep = s.replay && lt >= TRM.ANS.rep0;
    if (!rep) { command(g, s.cmd, lt, s.bpm >= 126 ? .64 : .75); const live = s.replay ? s.beatT[s.replay[0]] - s.t0 : s.t1 - s.t0; timer(g, lt / live, s.replay ? s.replay[0] : s.beats, t); }
    // the first .12 s: push out of the monitor (we are falling into the screen)
    if (s.id !== 'G1' && lt < .12) { /* handled by the stage's push-in */ }
  } else if (s.kind === 'home') homeSeg(g, s, lt, t);
  else if (s.kind === 'speed') speedSeg(g, s, lt);
  else if (s.kind === 'open') openSeg(g, lt, t);
  else if (s.kind === 'boss') bossSeg(g, s, lt, t);
  else if (s.kind === 'reveal') revealSeg(g, lt, t);
  else if (s.kind === 'loop') loopSeg(g, lt, t);
  else if (s.kind === 'end') endSeg(g, lt, t);
  g.restore();
}
