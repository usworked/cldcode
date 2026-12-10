// Story props. Everything that moves or matters to the plot lives here.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { COL, BRICK, PLATE, plastic, brickGeo, roundGeo, domeGeo, sphereGeo, mesh, brick, plate, tile, round, cached, clean } from './bricks.js';
import { FLOOR, L } from './set.js';
import { mulberry, hash, clamp } from '/core/lib.js';

const G = () => new THREE.Group();
const shadow = g => { g.traverse(o => { if (o.isMesh && !o.material.transparent) { o.castShadow = true; o.receiveShadow = true; } }); return g; };

// prayer mat: a smooth tile field, a border, and an arch (mihrab) at the qibla end (-z)
function prayerMat(w, d, field, border, arch) {
  const g = G();
  g.add(mesh(brickGeo(w, d, .2, { tile: true }), border));
  const f = mesh(brickGeo(w - 1, d - 1.2, .22, { tile: true }), field); g.add(f);
  // arch: a half-disc + two pillars in the trim colour, slightly raised
  const a = new THREE.Mesh(cached(`arch${w}`, () => { const s = new THREE.Shape(); const r = (w - 2) / 2; s.moveTo(-r, 0); s.absarc(0, 0, r, Math.PI, 0, true); s.lineTo(r, 0); s.lineTo(r - .35, 0); s.absarc(0, 0, r - .35, 0, Math.PI, false); s.lineTo(-r, 0);
    const e = new THREE.ExtrudeGeometry(s, { depth: .06, bevelEnabled: false }); e.rotateX(-Math.PI / 2); return clean(e); }), plastic(arch));
  a.position.set(0, .23, -d / 2 + 1.1 + (w - 2) / 2); a.rotation.y = Math.PI; g.add(a);
  for (const s of [-1, 1]) { const p = mesh(brickGeo(.35, d * .45, .06, { tile: true }), arch); p.position.set(s * ((w - 2) / 2 - .17), .22, -d / 2 + 1.1 + (w - 2) / 2 + d * .225); g.add(p); }
  for (let i = 0; i < 3; i++) { const dt = mesh(roundGeo(.22, .06, { tile: true }), arch); dt.position.set(0, .22, d * .18 + i * .9 - .9); g.add(dt); }
  // fringe at the foot
  for (let i = 0; i < w * 2 - 1; i++) { const fr = mesh(brickGeo(.12, .5, .06, { tile: true }), COL.white); fr.position.set(-w / 2 + .5 + i * .5, .02, d / 2 + .2); g.add(fr); }
  return shadow(g);
}

export function makeProps(scene) {
  const P = {};
  // ── mats ──
  P.matHer = prayerMat(5, 8.4, COL.green, COL.dgreen, COL.tan); P.matHer.position.set(L.matHer.x, FLOOR, L.matHer.z); scene.add(P.matHer);
  P.matHis = prayerMat(4, 7, COL.blue, COL.dblue, COL.white); P.matHis.position.set(L.matHis.x, FLOOR, L.matHis.z); scene.add(P.matHis);

  // ── wall clock: a white dish, a red rim, twelve tile marks, three hands ──
  const ck = G(); ck.position.set(L.clock.x, L.clock.y, L.clock.z); scene.add(ck);
  const face = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, .5, 48), plastic(COL.white)); face.rotation.x = Math.PI / 2; ck.add(face);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(2.62, .3, 10, 48), plastic(COL.dred)); rim.position.z = .1; ck.add(rim);
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * Math.PI * 2, big = i % 3 === 0;
    const m = new THREE.Mesh(new THREE.BoxGeometry(big ? .3 : .16, big ? .62 : .34, .12), plastic(COL.black));
    m.position.set(Math.sin(a) * (big ? 1.95 : 2.05), Math.cos(a) * (big ? 1.95 : 2.05), .31); m.rotation.z = -a; ck.add(m);
  }
  const hand = (len, w, col, z) => { const h = G(); const g = new THREE.BoxGeometry(w, len, .08); g.translate(0, len / 2 - .25, 0); const b = new THREE.Mesh(g, plastic(col)); b.castShadow = true; h.add(b); h.position.z = z; ck.add(h); return h; };
  P.hHour = hand(1.35, .3, COL.black, .34); P.hMin = hand(1.95, .2, COL.black, .44); P.hSec = hand(2.15, .09, COL.red, .54);
  const pin = new THREE.Mesh(new THREE.CylinderGeometry(.2, .2, .3, 16), plastic(COL.red)); pin.rotation.x = Math.PI / 2; pin.position.z = .62; ck.add(pin);
  P.clock = ck;
  P.setClock = (sec, min = 10, hr = 5) => { P.hSec.rotation.z = -sec / 60 * Math.PI * 2; P.hMin.rotation.z = -min / 60 * Math.PI * 2; P.hHour.rotation.z = -(hr % 12 + min / 60) / 12 * Math.PI * 2; };

  // ── alarm clock (on the nightstand) ──
  const ac = G(); scene.add(ac);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.35, 1.1, 40), plastic(COL.red)); body.rotation.x = Math.PI / 2; body.position.y = 1.55; ac.add(body);
  const af = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, .1, 40), plastic(COL.white)); af.rotation.x = Math.PI / 2; af.position.set(0, 1.55, .56); ac.add(af);
  for (let i = 0; i < 12; i += 3) { const a = i / 12 * 6.283, m = mesh(brickGeo(.14, .1, .3, { tile: true }), COL.black); m.rotation.x = Math.PI / 2; m.position.set(Math.sin(a) * .85, 1.55 + Math.cos(a) * .85, .62); ac.add(m); }
  const ah1 = mesh(brickGeo(.12, .06, .7, { tile: true }), COL.black); ah1.rotation.x = Math.PI / 2; ah1.position.set(0, 1.55 + .35, .64); ac.add(ah1);
  const ah2 = mesh(brickGeo(.12, .06, .5, { tile: true }), COL.black); ah2.rotation.set(Math.PI / 2, 0, -1.2); ah2.position.set(.22, 1.55 + .1, .64); ac.add(ah2);
  const bells = [-1, 1].map(s => { const b = mesh(domeGeo(.62), COL.lgray); b.position.set(s * .78, 2.45, 0); b.rotation.z = -s * .5; ac.add(b); return b; });
  const hammer = mesh(roundGeo(.12, .7, { tile: true }), COL.dgray); hammer.position.set(0, 2.6, 0); ac.add(hammer);
  for (const s of [-1, 1]) { const lg = mesh(roundGeo(.18, .45, { tile: true }), COL.dgray); lg.position.set(s * .8, .05, 0); lg.rotation.z = s * .3; ac.add(lg); }
  ac.position.set(L.night.x, FLOOR + BRICK * 3 + PLATE, L.night.z + .3); ac.rotation.y = -.5;
  P.alarm = shadow(ac); P.alarmHome = ac.position.clone();
  P.ringAlarm = (on, f) => { const j = on ? (f % 2 ? 1 : -1) : 0; ac.rotation.z = j * .05; hammer.position.x = j * .35; bells.forEach((b, i) => b.position.y = 2.45 + (on && (f + i) % 2 ? .05 : 0)); };

  // ── prayer beads: 33 small beads on a cord, a marker bead and a tassel ──
  P.beads = [];
  const beadGeo = cached('bead', () => clean(new THREE.SphereGeometry(.17, 12, 8)));
  const beadMat = plastic('#7a2e1a'), beadMat2 = plastic(COL.tan);
  for (let i = 0; i < 34; i++) { const b = new THREE.Mesh(beadGeo, i === 33 ? beadMat2 : beadMat); b.castShadow = b.receiveShadow = true; scene.add(b); P.beads.push(b); }
  const tassel = G(); scene.add(tassel);
  const tq = mesh(roundGeo(.22, .5, { tile: true }), COL.tan); tassel.add(tq);
  const tf = new THREE.Mesh(new THREE.ConeGeometry(.35, 1.1, 14, 1, true), plastic(COL.tan)); tf.position.y = -.5; tf.rotation.x = Math.PI; tassel.add(tf);
  P.tassel = shadow(tassel);
  const cordMat = new THREE.MeshStandardMaterial({ color: '#c9b48a', roughness: .8 });
  P.cord = new THREE.Mesh(new THREE.BufferGeometry(), cordMat); scene.add(P.cord);
  // pts: array of bead centres (Vector3); cordPts: cord path (or null)
  P.setBeads = (pts, cordPts, tasselAt, vis = true) => {
    P.beads.forEach((b, i) => { b.visible = vis && !!pts[i]; if (pts[i]) b.position.copy(pts[i]); });
    tassel.visible = vis && !!tasselAt; if (tasselAt) { tassel.position.copy(tasselAt.p); tassel.rotation.set(tasselAt.rx ?? 0, 0, tasselAt.rz ?? 0); }
    P.cord.visible = vis && !!cordPts && cordPts.length > 1;
    if (P.cord.visible) { P.cord.geometry.dispose(); P.cord.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cordPts), Math.max(8, cordPts.length * 3), .05, 5, false); }
  };
  // a loop of beads around a centre (ellipse in a plane), n beads starting at index i0
  P.loop = (c, rx, rz, n = 33, tilt = 0, rot = 0) => {
    const pts = [];
    for (let i = 0; i < n; i++) { const a = rot + i / n * Math.PI * 2; pts.push(new THREE.Vector3(c.x + Math.cos(a) * rx, c.y + Math.sin(a) * rx * tilt, c.z + Math.sin(a) * rz)); }
    return pts;
  };

  // ── handheld game ──
  const gm = G(); scene.add(gm);
  gm.add(mesh(brickGeo(3, 1.6, .5, { tile: true }), COL.lgray));
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.4, .95), new THREE.MeshBasicMaterial({ color: '#7fe08a' })); scr.rotation.x = -Math.PI / 2; scr.position.set(-.15, .52, 0); gm.add(scr);
  for (const [x, z, c] of [[.9, -.25, COL.red], [1.2, .15, COL.blue], [-1.1, 0, COL.dgray]]) { const b = mesh(roundGeo(.17, .2, { tile: true }), c); b.position.set(x, .5, z); gm.add(b); }
  P.game = shadow(gm); P.gameScreen = scr;
  // ── TV screen (a mosaic of glowing tiles that changes on twos) ──
  const tvs = G(); tvs.position.set(L.tv.x - .35, FLOOR + BRICK * 2 + .3, L.tv.z); tvs.rotation.y = -Math.PI / 2; scene.add(tvs);
  P.tvTiles = [];
  for (let i = 0; i < 8; i++) for (let j = 0; j < 5; j++) { const t = new THREE.Mesh(new THREE.PlaneGeometry(.74, .74), new THREE.MeshBasicMaterial({ color: '#335' })); t.position.set(-2.95 + i * .78 + .39, .4 + j * .78, 0); tvs.add(t); P.tvTiles.push(t); }
  P.tvPal = ['#ff5a4a', '#ffd23a', '#3aa0ff', '#7cff8a', '#ffffff', '#ff8adf', '#22305a', '#ff9a2a'];
  P.setTV = (f, on = true) => { const R = mulberry(f * 7 + 3); const base = Math.floor(R() * 8); P.tvTiles.forEach((t, k) => { t.material.color.set(on ? P.tvPal[(base + (R() < .7 ? 0 : 1 + Math.floor(R() * 7)) + (k % 3 === 0 ? 1 : 0)) % 8] : '#0b0d12'); }); return on ? P.tvPal[base] : '#000'; };
  // remote
  const rm = G(); rm.add(mesh(brickGeo(.8, 2, .35, { tile: true }), COL.black)); for (let i = 0; i < 3; i++) { const b = mesh(roundGeo(.12, .1, { tile: true }), i ? COL.lgray : COL.red); b.position.set(0, .35, -.6 + i * .5); rm.add(b); } scene.add(rm); P.remote = shadow(rm);

  // ── wash things: water column (translucent plates rebuilt each drawing), cup, pills, cloth ──
  P.water = []; for (let i = 0; i < 9; i++) { const w = mesh(roundGeo(.28 - i * .006, .42, { tile: true }), '#7fc4ff', { trans: 1, opacity: .55, glow: .25 }); scene.add(w); P.water.push(w); }
  P.drops = []; for (let i = 0; i < 10; i++) { const d = mesh(sphereGeo(.13), '#9fd4ff', { trans: 1, opacity: .7, glow: .3 }); scene.add(d); P.drops.push(d); }
  P.cup = G(); P.cup.add(mesh(roundGeo(.5, 1.0, { tile: true }), COL.azure)); scene.add(P.cup);
  const pb = G(); pb.add(mesh(roundGeo(.5, 1.3, { tile: true }), COL.white)); const cap = mesh(roundGeo(.52, .4), COL.orange); cap.position.y = 1.3; pb.add(cap); scene.add(pb); P.pills = shadow(pb); P.pillCap = cap;
  P.pill = mesh(roundGeo(.18, .1, { tile: true }), COL.white); scene.add(P.pill);
  const cl = G(); cl.add(mesh(brickGeo(1.6, 1.6, .08, { tile: true }), COL.white)); const spk = mesh(roundGeo(.16, .02, { tile: true }), COL.red); spk.position.set(.2, .08, -.15); cl.add(spk); scene.add(cl); P.cloth = shadow(cl); P.speck = spk;
  // stool
  const st = G(); const seat = mesh(roundGeo(1.3, PLATE), COL.rbrown); seat.position.y = 2.0; st.add(seat);
  for (const [x, z] of [[-.8, -.8], [.8, -.8], [-.8, .8], [.8, .8]]) { const l = mesh(roundGeo(.18, 2.0, { tile: true }), COL.rbrown); l.position.set(x, 0, z); st.add(l); }
  scene.add(st); P.stool = shadow(st);
  // ball
  P.ball = mesh(sphereGeo(.8), COL.red); scene.add(P.ball);
  const ballStripe = new THREE.Mesh(new THREE.TorusGeometry(.8, .08, 6, 30), plastic(COL.white)); P.ball.add(ballStripe);
  // outside door (red), hinged at x0
  const door = G(); const dslab = mesh(brickGeo(4.4, .5, 11, { tile: true }), COL.red); dslab.position.x = 2.2; door.add(dslab);
  const knob = mesh(sphereGeo(.25), COL.yellow); knob.position.set(3.8, 5.4, .4); door.add(knob);
  door.position.set(L.doorOut.x0 + .05, FLOOR, -14.5); scene.add(door); P.door = shadow(door);
  // window pane for the boy's room (the ball hits it)
  P.pane = new THREE.Mesh(new THREE.PlaneGeometry(L.winB.x1 - L.winB.x0 - .4, L.winB.y1 - L.winB.y0 - .2), new THREE.MeshPhysicalMaterial({ color: '#dfefff', transparent: true, opacity: .1, roughness: .03, clearcoat: 1, metalness: 0, depthWrite: false }));
  P.pane.position.set((L.winB.x0 + L.winB.x1) / 2, (L.winB.y0 + L.winB.y1) / 2, -14.4); scene.add(P.pane);
  // duvet: a puffy rounded cover in two lengths (to the shoulders / over the head)
  const bl = G();
  const duv = (len) => { const g = new RoundedBoxGeometry(6.2, 2.5, len, 5, 1.05); g.translate(0, 1.25, -len / 2); const m = new THREE.Mesh(g, plastic(COL.red)); m.castShadow = m.receiveShadow = true; return m; };
  P.duvShort = duv(8.4); P.duvLong = duv(11.8); bl.add(P.duvShort, P.duvLong);
  const stripeS = mesh(brickGeo(6.24, .7, 2.52, { tile: true }), COL.white); stripeS.position.set(0, -.01, -7.3); P.duvShort.add(stripeS);
  const stripeL = mesh(brickGeo(6.24, .7, 2.52, { tile: true }), COL.white); stripeL.position.set(0, -.01, -10.6); P.duvLong.add(stripeL);
  scene.add(bl); P.blanket = bl; P.hump = P.duvShort;
  // slipper (hers), stretcher wheel
  const sl = G(); sl.add(mesh(brickGeo(1, 2, .3, { tile: true }), COL.dgreen)); const sl2 = mesh(brickGeo(1, 1, .4, { tile: true }), COL.green); sl2.position.set(0, .3, -.4); sl.add(sl2); scene.add(sl); P.slipper = shadow(sl);
  const wh = G(); const tire = new THREE.Mesh(new THREE.TorusGeometry(1.1, .45, 14, 30), plastic(COL.black)); wh.add(tire); const hub = new THREE.Mesh(new THREE.CylinderGeometry(.6, .6, .5, 20), plastic(COL.lgray)); hub.rotation.x = Math.PI / 2; wh.add(hub);
  const fork = mesh(brickGeo(.3, .9, 2.6, { tile: true }), COL.lgray); fork.position.set(0, 0, 0); wh.add(fork); scene.add(wh); P.wheel = shadow(wh); P.tire = tire;
  // ambulance light bar (seen through the window / outside)
  const lb = G(); const lr = mesh(brickGeo(2, 1, .8, { tile: true }), '#ff2020', { trans: 1, opacity: .85, glow: 2.5 }); lr.position.x = -1; lb.add(lr);
  const lbb = mesh(brickGeo(2, 1, .8, { tile: true }), '#2050ff', { trans: 1, opacity: .85, glow: 2.5 }); lbb.position.x = 1; lb.add(lbb); scene.add(lb); P.lightbar = lb; P.lbR = lr; P.lbB = lbb;

  P.all = [P.game, P.remote, P.cup, P.pills, P.pill, P.cloth, P.stool, P.ball, P.slipper, P.wheel, P.lightbar, ...P.water, ...P.drops];
  return P;
}
