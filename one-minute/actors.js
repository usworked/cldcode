// Brick-built people: a jointed rig (hips, knees, waist, shoulders, elbows, neck) and a printed face that is
// redrawn like a stop-motion replacement face. Characters face +z in their own space.
import * as THREE from 'three';
import { COL, BRICK, PLATE, mesh, plastic, brickGeo, roundGeo, domeGeo, shellGeo, cached, clean } from './bricks.js';

const cyl = (rt, rb, h, seg = 28) => cached(`cy${rt}x${rb}x${h}`, () => { const g = new THREE.CylinderGeometry(rt, rb, h, seg, 1); g.translate(0, -h / 2, 0); return clean(g); });
const cylUp = (rt, rb, h, seg = 28) => cached(`cu${rt}x${rb}x${h}`, () => { const g = new THREE.CylinderGeometry(rt, rb, h, seg, 1); g.translate(0, h / 2, 0); return clean(g); });
const boxDown = (w, h, d) => cached(`bd${w}x${h}x${d}`, () => { const g = brickGeo(w, d, h, { tile: true }).clone(); g.translate(0, -h, 0); return g; });

// ── printed face ──────────────────────────────────────────────────────────
// expression parameters (all optional): eye (0 closed … 1 open … 1.4 wide), happyEye (closed eyes curve up), lookX/lookY (-1…1),
// brow (inner ends: + worried/sad, − angry), browUp (both up), smile (-1…1), open (0…1 mouth), mouthW, tears (0…1), blush, squint
export const FACES = {
  neutral: {}, sleep: { eye: 0, smile: .1, open: .15 }, sleepOpen: { eye: 0, open: .45, smile: 0 },
  smile: { smile: .7, blush: .3 }, softSmile: { smile: .45, eye: .85, blush: .2 }, grin: { smile: 1, open: .5, blush: .3 },
  laugh: { happyEye: 1, eye: 0, smile: 1, open: .8, blush: .4 }, bored: { eye: .55, smile: -.1, brow: -.1, mouthW: .7 },
  absorbed: { eye: .9, lookY: .5, smile: .05, brow: -.25, open: .1 }, guilty: { brow: .6, smile: -.3, lookY: .6, lookX: -.4, eye: .8 },
  annoyed: { brow: -.5, smile: -.4, eye: .75 }, groan: { brow: .5, eye: 0, open: .55, smile: -.6 },
  wince: { squeeze: 1, brow: .8, smile: -.7, open: .25, mouthW: .8 }, pain: { eye: .3, brow: .9, smile: -.7, open: .35, squint: .6 },
  tired: { eye: .5, brow: .45, smile: -.15 }, hurt: { eye: .75, brow: .8, smile: -.35, lookY: .4 },
  love: { eye: .8, brow: .45, smile: .55, blush: .3 }, peace: { eye: 0, smile: .3, brow: .2 },
  alert: { eye: 1.15, brow: .1, browUp: .5, open: .1 }, shock: { eye: 1.45, browUp: 1, brow: .3, open: 1, mouthW: .5, smile: 0 },
  cry: { squeeze: 1, brow: 1, smile: -.9, open: .6, tears: 1 }, weep: { eye: 0, brow: 1, smile: -.8, open: .3, tears: 1 },
  resolve: { eye: .8, brow: .35, smile: -.05, tears: .35 }, prayer: { eye: 0, smile: 0, brow: .15 }, sad: { eye: .7, brow: .85, smile: -.45, lookY: .3 },
};
function drawFace(g, f, kind) {
  const W = 256, H = 232; g.clearRect(0, 0, W, H);
  const cx = 128, ey = 112, ex = 38, ink = '#16120f';
  const eye = f.eye ?? 1, lx = (f.lookX ?? 0) * 7, ly = (f.lookY ?? 0) * 6, brow = f.brow ?? 0, bu = (f.browUp ?? 0) * 10;
  g.lineCap = 'round'; g.lineJoin = 'round';
  if (f.blush) { for (const s of [-1, 1]) { const gr = g.createRadialGradient(cx + s * 62, ey + 42, 2, cx + s * 62, ey + 42, 26); gr.addColorStop(0, `rgba(222,96,96,${.45 * f.blush})`); gr.addColorStop(1, 'rgba(222,96,96,0)'); g.fillStyle = gr; g.fillRect(cx + s * 62 - 30, ey + 12, 60, 60); } }
  // eyes
  for (const s of [-1, 1]) {
    const x = cx + s * ex + lx, y = ey + ly;
    if (f.squeeze) {
      g.strokeStyle = ink; g.lineWidth = 6; g.beginPath(); g.moveTo(x - s * 13, y - 10); g.lineTo(x + s * 11, y); g.lineTo(x - s * 13, y + 9); g.stroke();
    } else if (eye < .08) {
      g.strokeStyle = ink; g.lineWidth = 6; g.beginPath();
      if (f.happyEye) g.arc(x, y + 6, 12, Math.PI * 1.15, Math.PI * 1.85); else g.arc(x, y - 8, 13, Math.PI * .2, Math.PI * .8);
      g.stroke();
      if (kind === 'mother') { g.lineWidth = 3; g.beginPath(); g.moveTo(x + s * 12, y + 1); g.lineTo(x + s * 18, y - 3); g.stroke(); }
    } else {
      const ry = 17 * Math.min(eye, 1.45), rx = 12.5 * (eye > 1.05 ? .9 + eye * .12 : 1);
      if (eye > 1.1) { g.fillStyle = '#fbfbf6'; g.beginPath(); g.ellipse(x, y, rx + 7, ry + 6, 0, 0, 7); g.fill(); g.strokeStyle = ink; g.lineWidth = 2.5; g.stroke(); }
      g.fillStyle = ink; g.beginPath(); g.ellipse(x, y, rx * (eye > 1.1 ? .62 : 1), ry * (eye > 1.1 ? .62 : 1), 0, 0, 7); g.fill();
      g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(x - 4, y - ry * .38, 3.8, 4.6, 0, 0, 7); g.fill();
      if (f.squint) { g.fillStyle = 'rgba(0,0,0,0)'; }
      if (eye < 1) {   // upper lid: a straight skin-coloured cut
        g.save(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000';
        g.fillRect(x - 22, y - 30, 44, 30 * (1 - eye) + (f.squint ? 4 : 0)); g.restore();
        g.strokeStyle = ink; g.lineWidth = 4; g.beginPath(); g.moveTo(x - 15, y - 17 + 34 * (1 - eye) * .55); g.lineTo(x + 15, y - 17 + 34 * (1 - eye) * .55); g.stroke();
      }
      if (kind === 'mother') { g.strokeStyle = ink; g.lineWidth = 3; g.beginPath(); g.moveTo(x + s * 11, y - ry * .55); g.lineTo(x + s * 18, y - ry * .8 - 3); g.stroke(); }
    }
    // brows: inner end raised by +brow
    const bx0 = cx + s * 16, bx1 = cx + s * 58, by = ey - 36 - bu - (eye > 1.1 ? 8 : 0);
    g.strokeStyle = kind === 'mother' ? '#2a1a12' : ink; g.lineWidth = kind === 'mother' ? 6 : 8;
    g.beginPath(); g.moveTo(bx0, by - brow * 13 + (f.squint ? 5 : 0)); g.quadraticCurveTo((bx0 + bx1) / 2, by - 7 - brow * 4, bx1, by + brow * 6); g.stroke();
  }
  // tears
  if (f.tears) {
    g.fillStyle = `rgba(150,205,255,${.85 * f.tears})`; g.strokeStyle = `rgba(90,160,230,${.9 * f.tears})`; g.lineWidth = 2;
    for (const s of [-1, 1]) { const x = cx + s * (ex + 6) + lx, y = ey + 18 + ly; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + s * 6, y + 30 * f.tears, x, y + 46 * f.tears); g.quadraticCurveTo(x - s * 7, y + 30 * f.tears, x, y); g.fill(); g.stroke(); }
  }
  // mouth
  const my = 178, mw = 34 * (f.mouthW ?? 1), sm = f.smile ?? 0, op = f.open ?? 0;
  g.strokeStyle = ink; g.lineWidth = 6;
  if (op > .08) {
    const top = my - 6 * sm - op * 4, bot = my + 4 + op * 26 + Math.max(sm, 0) * 6;
    g.fillStyle = '#3b0f0c'; g.beginPath(); g.moveTo(cx - mw, my - sm * 12); g.quadraticCurveTo(cx, top - sm * 4, cx + mw, my - sm * 12);
    g.quadraticCurveTo(cx, bot + sm * 10, cx - mw, my - sm * 12); g.fill(); g.stroke();
    if (op > .45) { g.fillStyle = '#c4423b'; g.beginPath(); g.ellipse(cx, bot - 6 + sm * 6, mw * .45, 6 * op, 0, 0, 7); g.fill(); }
    if (sm > .5) { g.fillStyle = '#fff'; g.fillRect(cx - mw * .6, top - sm * 2, mw * 1.2, 6); }
  } else {
    g.beginPath(); g.moveTo(cx - mw, my - sm * 10); g.quadraticCurveTo(cx, my + sm * 18, cx + mw, my - sm * 10); g.stroke();
  }
  if (kind === 'mother' && op <= .08) { g.strokeStyle = 'rgba(120,40,40,.5)'; g.lineWidth = 3; g.beginPath(); g.moveTo(cx - 12, my + 7 + Math.max(sm, 0) * 8); g.lineTo(cx + 12, my + 7 + Math.max(sm, 0) * 8); g.stroke(); }
}

// ── the rig ───────────────────────────────────────────────────────────────
const SPEC = {
  boy: { shin: 1.25, thigh: 1.25, torso: 2.1, upper: 1.05, fore: 1.0, skin: COL.nougat, shirt: COL.yellow, sleeve: 'short', pants: COL.blue, feet: COL.white, legR: .48, armR: .42 },
  mother: { shin: 1.85, thigh: 1.85, torso: 2.5, upper: 1.45, fore: 1.3, skin: COL.lnougat, shirt: COL.dgreen, sleeve: 'long', pants: COL.dgreen, feet: COL.black, legR: .5, armR: .44, dress: true },
  friend1: { shin: 1.25, thigh: 1.25, torso: 2.1, upper: 1.05, fore: 1.0, skin: COL.lnougat, shirt: COL.red, sleeve: 'short', pants: COL.dgray, feet: COL.black, legR: .48, armR: .42 },
  friend2: { shin: 1.3, thigh: 1.3, torso: 2.1, upper: 1.05, fore: 1.0, skin: COL.brown, shirt: COL.azure, sleeve: 'short', pants: COL.tan, feet: COL.white, legR: .48, armR: .42 },
};
export const HEAD_H = 2.4, NECK = .3, PELVIS = .4;

export function makePerson(kind) {
  const S = SPEC[kind];
  const root = new THREE.Group(); root.rotation.order = 'YXZ';
  const body = new THREE.Group(); root.add(body);   // whole-body offset (ground solve, bob)
  const pelvis = new THREE.Group(); body.add(pelvis);
  const hipH = PLATE + S.shin + S.thigh;
  const pel = mesh(brickGeo(2, 2, PELVIS, { tile: true }), S.pants); pel.position.y = -PELVIS * .5; pelvis.add(pel);
  // legs
  const legs = [-.5, .5].map(x => {
    const hip = new THREE.Group(); hip.position.set(x, -PELVIS * .5, 0); pelvis.add(hip);
    const th = S.dress ? mesh(cyl(.62, .78, S.thigh), S.pants) : mesh(boxDown(1, S.thigh, 1), S.pants); hip.add(th);
    const knee = new THREE.Group(); knee.position.y = -S.thigh; hip.add(knee);
    const sh = S.dress ? mesh(cyl(.78, .92, S.shin), S.pants) : mesh(boxDown(1, S.shin, 1), S.pants); knee.add(sh);
    const ankle = new THREE.Group(); ankle.position.y = -S.shin; knee.add(ankle);
    const foot = mesh(brickGeo(1, 1.7, PLATE, { tile: true }), S.feet); foot.position.set(0, -PLATE, .3); ankle.add(foot);
    return { hip, knee, ankle };
  });
  // torso
  const torso = new THREE.Group(); torso.position.y = 0; pelvis.add(torso);
  const tb = mesh(brickGeo(2, 2, S.torso, { tile: true }), S.shirt); torso.add(tb);
  if (kind === 'boy') {   // a little brick print: a white stripe across the shirt
    const st = mesh(brickGeo(2.04, .1, .28, { tile: true }), COL.white); st.position.set(0, S.torso * .55, 1.0); torso.add(st);
  }
  if (S.dress) { const belt = mesh(brickGeo(2.06, 2.06, .22, { tile: true }), COL.dtan); belt.position.y = .1; torso.add(belt); }
  const shY = S.torso - .35;
  const arms = [-1, 1].map(s => {
    const sh = new THREE.Group(); sh.position.set(s * (1 + S.armR), shY, 0); torso.add(sh);
    const cap = mesh(cached('cap' + S.armR, () => clean(new THREE.SphereGeometry(S.armR + .02, 18, 12))), S.shirt); sh.add(cap);
    const up = mesh(cyl(S.armR, S.armR, S.upper), S.shirt); sh.add(up);
    const el = new THREE.Group(); el.position.y = -S.upper; sh.add(el);
    const elb = mesh(cached('elb' + S.armR, () => clean(new THREE.SphereGeometry(S.armR - .01, 16, 10))), S.sleeve === 'long' ? S.shirt : S.skin); el.add(elb);
    const fo = mesh(cyl(S.armR - .02, S.armR - .04, S.fore), S.sleeve === 'long' ? S.shirt : S.skin); el.add(fo);
    const hand = new THREE.Group(); hand.position.y = -S.fore - .05; el.add(hand);
    const hm = mesh(cached('hand' + S.armR, () => { const g = new THREE.SphereGeometry(S.armR + .03, 18, 12); g.scale(1, 1.05, .8); return clean(g); }), S.skin); hm.position.y = -.12; hand.add(hm);
    let finger = null;
    if (s === -1) { finger = mesh(cyl(.13, .12, .7, 12), S.skin); finger.position.y = -.25; hand.add(finger); finger.visible = false; }
    return { sh, el, hand, finger };
  });
  // head
  const neck = new THREE.Group(); neck.position.y = S.torso; torso.add(neck);
  const nk = mesh(roundGeo(.6, NECK, { tile: true }), S.skin); neck.add(nk);
  const head = new THREE.Group(); head.rotation.order = 'YXZ'; head.position.y = NECK; neck.add(head);
  const hd = mesh(roundGeo(1, HEAD_H), S.skin); head.add(hd);
  // face print
  const fc = document.createElement('canvas'); fc.width = 256; fc.height = 232; const fg = fc.getContext('2d');
  const ftex = new THREE.CanvasTexture(fc); ftex.colorSpace = THREE.SRGBColorSpace; ftex.anisotropy = 4;
  const faceM = new THREE.Mesh(new THREE.CylinderGeometry(1.012, 1.012, 2.18, 32, 1, true, -1.15, 2.3),
    new THREE.MeshPhysicalMaterial({ map: ftex, transparent: true, roughness: .35, clearcoat: .7, clearcoatRoughness: .1, depthWrite: false }));
  faceM.position.y = HEAD_H * .5 + .02; faceM.renderOrder = 2; head.add(faceM);
  // hair / hijab / kufi
  const extra = {};
  if (kind === 'mother') {
    const hij = COL.sand;
    const back = mesh(shellGeo(1.14, HEAD_H + .75, -Math.PI / 2 + .8, Math.PI * 1.5 - .8, .16), hij); back.position.y = -.6; head.add(back);
    const top = mesh(domeGeo(1.14), hij); top.position.y = HEAD_H + .12; top.scale.y = .62; head.add(top);
    const band = mesh(shellGeo(1.14, .42, -Math.PI / 2 - .9, -Math.PI / 2 + .9, .16), hij); band.position.y = HEAD_H - .3; head.add(band);
    const chin = mesh(shellGeo(1.1, .5, -Math.PI / 2 - .95, -Math.PI / 2 + .95, .26), hij); chin.position.y = -.38; head.add(chin);
    const drape = mesh(cached('drape', () => { const g = new THREE.CylinderGeometry(1.12, 1.4, .55, 32, 1, true); g.translate(0, -.27, 0); return clean(g); }), hij);
    drape.material = plastic(hij); drape.material.side = THREE.DoubleSide; drape.position.y = S.torso + .3; torso.add(drape);
    const drTop = mesh(cached('drtop', () => { const g = new THREE.RingGeometry(.6, 1.13, 32); g.rotateX(-Math.PI / 2); return clean(g); }), hij); drTop.position.y = S.torso + .31; torso.add(drTop);
    extra.hijab = [back, top, band, chin, drape];
  } else {
    const hc = kind === 'friend2' ? '#111' : COL.hair;
    const hair = mesh(domeGeo(1.07), hc); hair.position.y = HEAD_H - .18; hair.scale.y = .7; head.add(hair);
    const fr = mesh(shellGeo(1.07, .55, -Math.PI / 2 - 1.1, -Math.PI / 2 + 1.1, .12), hc); fr.position.y = HEAD_H - .55; head.add(fr);
    const sides = mesh(shellGeo(1.07, 1.1, -Math.PI / 2 + 1.0, Math.PI * 1.5 - 1.0, .12), hc); sides.position.y = HEAD_H - 1.2; head.add(sides);
    extra.hair = [hair, fr, sides];
    if (kind === 'boy') {
      const kufi = new THREE.Group(); kufi.position.y = HEAD_H - .3; head.add(kufi);
      const kb = mesh(cylUp(1.1, 1.1, .62, 32), COL.white); kufi.add(kb);
      const kt = mesh(cached('kt', () => { const g = new THREE.CylinderGeometry(1.1, 1.1, .08, 32); g.translate(0, .66, 0); return clean(g); }), COL.white); kufi.add(kt);
      const kr = mesh(cached('kr', () => { const g = new THREE.TorusGeometry(1.1, .05, 6, 40); g.rotateX(Math.PI / 2); g.translate(0, .3, 0); return clean(g); }), COL.tan); kufi.add(kr);
      kufi.visible = false; extra.kufi = kufi;
    }
  }
  root.traverse(o => { if (o.isMesh && o !== faceM) { o.castShadow = true; o.receiveShadow = true; } });

  let faceKey = '';
  function setFace(f, extraF) {
    const F = typeof f === 'string' ? { ...FACES[f] } : { ...(f || {}) };
    if (extraF) Object.assign(F, extraF);
    const k = JSON.stringify(F); if (k === faceKey) return; faceKey = k;
    drawFace(fg, F, kind); ftex.needsUpdate = true;
  }
  setFace('neutral');

  const _v = new THREE.Vector3();
  // p: {x,y,z, ry, pitch, roll, hip:[l,r], knee:[l,r], ankle:[l,r], waist, sh:[[flex,abd],[flex,abd]], elbow:[l,r], head:[nod,turn,tilt],
  //     finger:0/1, face, faceX:{}, bob, ground: true|false|'knees', kufi, vis}
  function pose(p) {
    root.visible = p.vis !== false;
    root.position.set(p.x ?? 0, p.y ?? 0, p.z ?? 0);
    root.rotation.set(p.pitch ?? 0, p.ry ?? 0, p.roll ?? 0);
    body.position.set(0, 0, 0);
    pelvis.position.set(0, hipH + PELVIS * .5 + (p.bob ?? 0), p.pz ?? 0);
    pelvis.rotation.set(p.pelvis ?? 0, 0, 0);
    const hip = p.hip ?? [0, 0], knee = p.knee ?? [0, 0];
    legs.forEach((L, i) => {
      L.hip.rotation.set(-hip[i], 0, (i ? 1 : -1) * (p.spread ?? 0));
      L.knee.rotation.set(knee[i], 0, 0);
      const flat = hip[i] - knee[i] - (p.pelvis ?? 0);   // keep the foot level with the pelvis frame unless told otherwise
      L.ankle.rotation.set(p.ankle ? p.ankle[i] : flat, 0, 0);
    });
    torso.rotation.set(p.waist ?? 0, p.twist ?? 0, 0);
    const sh = p.sh ?? [[0, 0], [0, 0]], el = p.elbow ?? [0, 0];
    arms.forEach((A, i) => {
      const s = i ? 1 : -1;
      A.sh.rotation.set(-sh[i][0], (p.shYaw ? p.shYaw[i] : 0), s * sh[i][1]);
      A.el.rotation.set(-el[i], 0, 0);
      A.hand.rotation.set(p.wrist ? -p.wrist[i] : 0, 0, 0);
    });
    if (arms[0].finger) arms[0].finger.visible = !!p.finger;
    const h = p.head ?? [0, 0, 0];
    head.rotation.set(h[0], h[1], h[2] ?? 0);
    if (extra.kufi) extra.kufi.visible = !!p.kufi;
    setFace(p.face ?? 'neutral', p.faceX);
    if (p.ground) {   // drop or lift the body so its lowest part rests on the floor (y = p.y)
      root.updateMatrixWorld(true);
      let lo = Infinity; const pts = [];
      legs.forEach(L => { L.ankle.updateMatrixWorld(true); pts.push(L.ankle.localToWorld(_v.set(0, -PLATE, .3)).y); pts.push(L.ankle.localToWorld(_v.set(0, -PLATE, 1.15)).y); pts.push(L.ankle.localToWorld(_v.set(0, -PLATE, -.55)).y); pts.push(L.knee.localToWorld(_v.set(0, 0, .55)).y); pts.push(L.knee.localToWorld(_v.set(0, -.2, .7)).y); });
      if (p.ground === 'all') arms.forEach(A => pts.push(A.hand.localToWorld(_v.set(0, -.5, 0)).y));
      for (const y of pts) lo = Math.min(lo, y);
      body.position.y = (p.y ?? 0) - lo + (p.lift ?? 0);
    }
  }
  const world = (obj, x = 0, y = 0, z = 0) => { root.updateMatrixWorld(true); return obj.localToWorld(new THREE.Vector3(x, y, z)); };
  return { root, body, pelvis, torso, head, arms, legs, pose, setFace, world, hipH, spec: S, kind, kufi: extra.kufi,
    handW: (i, dy = -.15) => world(arms[i].hand, 0, dy, 0), headW: (dy = 1.2, dz = 0) => world(head, 0, dy, dz), eyesW: () => world(head, 0, 1.3, .9) };
}

// ── postures (angles in radians). Prayer postures follow the real positions. ──
const D = Math.PI / 180;
export const P = {
  stand: () => ({ hip: [0, 0], knee: [0, 0], sh: [[0, .08], [0, .08]], elbow: [.15, .15] }),
  takbir: () => ({ sh: [[20 * D, 40 * D], [20 * D, 40 * D]], elbow: [150 * D, 150 * D], wrist: [-.4, -.4] }),
  qiyam: () => ({ sh: [[42 * D, -.12], [48 * D, -.12]], elbow: [88 * D, 92 * D], shYaw: [1.2, -1.2] }),
  ruku: () => ({ waist: 85 * D, hip: [-8 * D, -8 * D], sh: [[60 * D, .02], [60 * D, .02]], elbow: [0, 0], head: [-.25, 0, 0] }),
  sujood: () => ({ hip: [22 * D, 22 * D], knee: [108 * D, 108 * D], ankle: [-1.2, -1.2], waist: 112 * D, sh: [[128 * D, .38], [128 * D, .38]], elbow: [62 * D, 62 * D], head: [.15, 0, 0], ground: true }),
  julus: () => ({ hip: [90 * D, 90 * D], knee: [170 * D, 170 * D], ankle: [-.25, -.25], sh: [[30 * D, .05], [30 * D, .05]], elbow: [55 * D, 55 * D], ground: true }),
  sitChair: () => ({ hip: [90 * D, 90 * D], knee: [90 * D, 90 * D], sh: [[30 * D, .05], [30 * D, .05]], elbow: [50 * D, 50 * D] }),
  sitFloor: () => ({ hip: [85 * D, 85 * D], knee: [15 * D, 15 * D], spread: .1, sh: [[20 * D, .1], [20 * D, .1]], elbow: [40 * D, 40 * D], ground: true }),
  sitKnees: () => ({ hip: [55 * D, 55 * D], knee: [120 * D, 120 * D], waist: .15, sh: [[50 * D, .1], [50 * D, .1]], elbow: [60 * D, 60 * D], ground: true }),
  hug: () => ({ hip: [92 * D, 92 * D], knee: [125 * D, 125 * D], waist: .35, sh: [[55 * D, .3], [55 * D, .3]], elbow: [80 * D, 80 * D], head: [.35, 0, 0], ground: true }),
  lie: () => ({ hip: [0, 0], knee: [0, 0], sh: [[0, .1], [0, .1]] }),
  knock: () => ({ sh: [[70 * D, -.1], [0, .08]], elbow: [85 * D, .15] }),
  finger: () => ({ sh: [[40 * D, .15], [0, .08]], elbow: [120 * D, .15] }),
};
// blend two pose objects (numbers and arrays, recursively); non-numeric fields come from b when u ≥ .5
export function mix(a, b, u) {
  if (u <= 0) return a; if (u >= 1) return b;
  const o = {};
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const x = a[k], y = b[k];
    if (typeof x === 'number' || typeof y === 'number') o[k] = (x ?? 0) + ((y ?? 0) - (x ?? 0)) * u;
    else if (Array.isArray(x) || Array.isArray(y)) {
      const xa = x ?? y.map(v => Array.isArray(v) ? v.map(() => 0) : 0), ya = y ?? x.map(v => Array.isArray(v) ? v.map(() => 0) : 0);
      o[k] = xa.map((v, i) => Array.isArray(v) ? v.map((w, j) => w + (ya[i][j] - w) * u) : v + (ya[i] - v) * u);
    } else o[k] = u < .5 ? (x ?? y) : (y ?? x);
  }
  return o;
}
export function walkPose(phi, amp = .5) {
  const s = Math.sin(phi);
  return { hip: [s * amp, -s * amp], knee: [Math.max(0, -s) * amp * .9, Math.max(0, s) * amp * .9], sh: [[-s * amp * .6, .08], [s * amp * .6, .08]], elbow: [.25, .25], bob: Math.abs(Math.cos(phi)) * .14 };
}
