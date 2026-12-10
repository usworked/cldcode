// Characters: a 2.5D-style code rig (FK legs/torso/head, two-bone IK arms) with a painted face drawn on a canvas
// (eyes, lids, brows, mouth, tears) so every expression reads at miniature-figure scale.
// Character space: +Z forward, +X the character's left, +Y up; root sits on the ground.
import * as THREE from 'three';
import { clamp, lerp } from '/core/lib.js';

export const ACT = 1.15;   // actors are built ~15 % larger than life so they read in the model town

const DIM = {
  mother: { thigh: .42, shin: .41, foot: .19, hipW: .085, torso: .5, neck: .075, headR: .102, ua: .29, fa: .25, hand: .08, shW: .165, rT: .062, rS: .05, rU: .04, rF: .034 },
  boy: { thigh: .31, shin: .30, foot: .155, hipW: .065, torso: .37, neck: .05, headR: .1, ua: .215, fa: .185, hand: .062, shW: .125, rT: .05, rS: .04, rU: .032, rF: .027 },
};
DIM.kid = DIM.boy;

const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: o.r ?? .75, metalness: 0, ...o.extra });
const sheen = (c, s, r = .8) => new THREE.MeshPhysicalMaterial({ color: c, roughness: r, sheen: .8, sheenRoughness: .6, sheenColor: new THREE.Color(s) });

function capsule(r, len, mat, seg = 10) {
  const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, Math.max(len - 2 * r, .001), 4, seg), mat);
  m.position.y = -len / 2; m.castShadow = true; m.receiveShadow = true; return m;
}
function lathe(profile, mat, seg = 18) {
  const pr = profile[0][1] > profile[profile.length - 1][1] ? [...profile].reverse() : profile;
  const g = new THREE.LatheGeometry(pr.map(([r, y]) => new THREE.Vector2(r, y)), seg);
  const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; return m;
}

// ——— the face, painted on a canvas ———
export const NEUTRAL = { open: 1, lookX: 0, lookY: 0, brow: 0, browY: 0, smile: .15, mouthOpen: 0, mouthW: 1, tear: 0, drop: -1, blush: 0, squeeze: 0, closedArc: 1, sweat: 0, red: 0, pupil: 1, cheekUp: 0, knit: 0 };

function drawFace(ctx, S, E, kind) {
  const boy = kind !== 'mother';
  ctx.clearRect(0, 0, S, S);
  const k = S / 512;
  ctx.save(); ctx.scale(k, k);
  const cx = 256, eyY = boy ? 250 : 246, eyDX = boy ? 64 : 60, erx = boy ? 40 : 34, ery = boy ? 46 : 35;
  const skinD = boy ? '#9a6440' : '#9c6644';
  // blush / flush
  if (E.blush > 0 || E.red > 0) {
    for (const s of [-1, 1]) {
      const g = ctx.createRadialGradient(cx + s * 98, 318, 4, cx + s * 98, 318, 62);
      g.addColorStop(0, `rgba(214,92,84,${.5 * clamp(E.blush + E.red * .5)})`); g.addColorStop(1, 'rgba(214,92,84,0)');
      ctx.fillStyle = g; ctx.fillRect(cx + s * 98 - 70, 250, 140, 140);
    }
  }
  // nose: soft shadow curve
  ctx.strokeStyle = 'rgba(110,60,36,.55)'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(cx - 12, 326); ctx.quadraticCurveTo(cx, 338, cx + 12, 326); ctx.stroke();
  // eyes
  for (const s of [-1, 1]) {
    const ex = cx + s * eyDX, ey = eyY;
    const open = clamp(E.open, 0, 1.35), sq = clamp(E.squeeze);
    if (E.red > 0) { ctx.fillStyle = `rgba(196,70,70,${.35 * E.red})`; ctx.beginPath(); ctx.ellipse(ex, ey + 4, erx + 9, ery + 7, 0, 0, Math.PI * 2); ctx.fill(); }
    if (sq > .5) {   // squeezed shut: > <
      ctx.strokeStyle = '#2a1810'; ctx.lineWidth = 9;
      ctx.beginPath(); ctx.moveTo(ex + s * 24, ey - 16); ctx.lineTo(ex - s * 16, ey); ctx.lineTo(ex + s * 24, ey + 14); ctx.stroke();
      continue;
    }
    if (open < .1) {   // closed: a soft arc with lashes
      ctx.strokeStyle = '#2a1810'; ctx.lineWidth = boy ? 8 : 7;
      ctx.beginPath();
      const arc = E.closedArc;   // 1 = peaceful ‿ , -1 = ⌒ (sleepy / pain)
      ctx.moveTo(ex - erx, ey + 4); ctx.quadraticCurveTo(ex, ey + 4 + arc * 16, ex + erx, ey + 4); ctx.stroke();
      if (!boy) for (const u of [.25, .5, .75]) { const x = ex - erx + 2 * erx * u, y = ey + 4 + arc * 16 * 2 * u * (1 - u) * 2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (u - .5) * 10, y + 9); ctx.stroke(); }
      continue;
    }
    const ry = ery * Math.min(open, 1.3), lidY = ey - ery * open, lowY = ey + ery * Math.min(1, open * 1.1) - E.cheekUp * 14;
    ctx.save();
    ctx.beginPath(); ctx.ellipse(ex, ey, erx * (open > 1 ? 1 + (open - 1) * .35 : 1), Math.max(ery * Math.max(open, .2), 2), 0, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = '#fbf7f0'; ctx.fillRect(ex - 50, lidY, 100, lowY - lidY);
    // iris + pupil
    const ix = ex + E.lookX * erx * .45, iy = ey + E.lookY * ery * .35 + 3;
    ctx.fillStyle = boy ? '#3a2416' : '#3e2716'; ctx.beginPath(); ctx.arc(ix, iy, erx * .66, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#100906'; ctx.beginPath(); ctx.arc(ix, iy, erx * .36 * E.pupil, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.95)'; ctx.beginPath(); ctx.arc(ix - erx * .22, iy - erx * .25, erx * .17, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(ix + erx * .2, iy + erx * .18, erx * .07, 0, Math.PI * 2); ctx.fill();
    // wet shine when crying
    if (E.tear > .2) { ctx.fillStyle = `rgba(190,220,255,${.35 * E.tear})`; ctx.fillRect(ex - 40, lowY - 8, 80, 8); }
    ctx.restore();
    // upper lid line + lashes
    ctx.strokeStyle = '#24140c'; ctx.lineWidth = boy ? 7 : 8;
    ctx.beginPath(); ctx.moveTo(ex - erx - 3, ey - ery * open * .55 + 4); ctx.quadraticCurveTo(ex, lidY - 6, ex + erx + 3, ey - ery * open * .55 + 4); ctx.stroke();
    if (!boy) { ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(ex + s * (erx + 2), ey - ery * open * .55 + 4); ctx.lineTo(ex + s * (erx + 12), ey - ery * open * .55 - 4); ctx.stroke(); }
    if (E.cheekUp > .3) { ctx.strokeStyle = 'rgba(90,50,30,.5)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(ex - erx * .8, lowY + 6); ctx.quadraticCurveTo(ex, lowY - 2, ex + erx * .8, lowY + 6); ctx.stroke(); }
  }
  // brows: brow > 0 = inner ends up (sad/worried), < 0 = inner ends down (angry/determined); knit pulls them together
  ctx.strokeStyle = boy ? '#20140d' : '#2a1a10'; ctx.lineWidth = boy ? 16 : 12;
  for (const s of [-1, 1]) {
    const bx = cx + s * (eyDX + 4) - s * E.knit * 10, by = eyY - (boy ? 78 : 66) - E.browY * 20 - Math.max(0, E.open - 1) * 14;
    const inner = [bx - s * 36, by - E.brow * 18], outer = [bx + s * 38, by + E.brow * 11];
    ctx.beginPath(); ctx.moveTo(inner[0], inner[1]); ctx.quadraticCurveTo(bx, by - 10 - E.brow * 2, outer[0], outer[1]); ctx.stroke();
  }
  // mouth
  const my = boy ? 398 : 392, w = (boy ? 62 : 54) * E.mouthW, sm = E.smile, op = clamp(E.mouthOpen);
  if (op > .05) {
    ctx.fillStyle = '#4a1c18';
    ctx.beginPath(); ctx.moveTo(cx - w, my - sm * 14);
    ctx.quadraticCurveTo(cx, my + sm * 12 - op * 6, cx + w, my - sm * 14);
    ctx.quadraticCurveTo(cx, my + sm * 20 + op * 70, cx - w, my - sm * 14); ctx.fill();
    if (sm > .4 && op > .2) { ctx.fillStyle = '#fbf6ee'; ctx.beginPath(); ctx.moveTo(cx - w * .8, my - sm * 10); ctx.quadraticCurveTo(cx, my + sm * 12 + 4, cx + w * .8, my - sm * 10); ctx.quadraticCurveTo(cx, my + sm * 12 + 16, cx - w * .8, my - sm * 10); ctx.fill(); }
    if (op > .35) { ctx.fillStyle = '#b04848'; ctx.beginPath(); ctx.ellipse(cx, my + sm * 16 + op * 44, w * .42, op * 13, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.strokeStyle = 'rgba(90,30,26,.7)'; ctx.lineWidth = 4; ctx.stroke();
  } else {
    ctx.strokeStyle = '#5b2a22'; ctx.lineWidth = boy ? 11 : 10;
    ctx.beginPath(); ctx.moveTo(cx - w, my - sm * 16); ctx.quadraticCurveTo(cx, my + sm * 22, cx + w, my - sm * 16); ctx.stroke();
    if (!boy) { ctx.strokeStyle = 'rgba(150,60,60,.35)'; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(cx - w * .6, my + 12 + sm * 8); ctx.quadraticCurveTo(cx, my + 18 + sm * 10, cx + w * .6, my + 12 + sm * 8); ctx.stroke(); }
  }
  // tears: streaks down the cheeks and a travelling drop
  if (E.tear > 0) {
    for (const s of [-1, 1]) {
      const x0 = cx + s * (eyDX - 18), y0 = eyY + ery * .8, len = 150 * clamp(E.tear);
      ctx.strokeStyle = `rgba(200,228,255,${.55 * clamp(E.tear * 1.5)})`; ctx.lineWidth = 9;
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(x0 + s * 6, y0 + len * .5, x0 + s * 2, y0 + len); ctx.stroke();
      ctx.strokeStyle = `rgba(255,255,255,${.6 * clamp(E.tear * 1.5)})`; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(x0 - 2, y0 + 6); ctx.quadraticCurveTo(x0 + s * 4, y0 + len * .5, x0, y0 + len * .9); ctx.stroke();
    }
  }
  if (E.drop >= 0 && E.drop <= 1) {
    const s = 1, x = cx + s * (eyDX - 20) + s * 4 * E.drop, y = eyY + ery * .8 + E.drop * 170;
    ctx.fillStyle = 'rgba(205,232,255,.92)'; ctx.beginPath(); ctx.moveTo(x, y - 18); ctx.quadraticCurveTo(x + 12, y + 2, x, y + 10); ctx.quadraticCurveTo(x - 12, y + 2, x, y - 18); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x - 3, y - 2, 3, 0, Math.PI * 2); ctx.fill();
  }
  if (E.sweat > 0) {
    ctx.fillStyle = `rgba(205,232,255,${.85 * E.sweat})`; const x = cx + 150, y = 140;
    ctx.beginPath(); ctx.moveTo(x, y - 20); ctx.quadraticCurveTo(x + 13, y + 2, x, y + 11); ctx.quadraticCurveTo(x - 13, y + 2, x, y - 20); ctx.fill();
  }
  ctx.restore();
}

// ——— hands ———
function makeHand(D, skinM, side) {
  const g = new THREE.Group();
  const palm = new THREE.Mesh(new THREE.SphereGeometry(D.hand * .5, 12, 8), skinM); palm.scale.set(1, 1.25, .5); palm.position.y = -D.hand * .45; palm.castShadow = true; g.add(palm);
  const fingers = new THREE.Mesh(new THREE.CapsuleGeometry(D.hand * .22, D.hand * .4, 3, 8), skinM); fingers.scale.set(1.9, 1, .9); fingers.position.y = -D.hand * .98; fingers.castShadow = true; g.add(fingers);
  const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(D.hand * .12, D.hand * .3, 3, 6), skinM); thumb.position.set(side * D.hand * .3, -D.hand * .55, D.hand * .12); thumb.rotation.z = side * .6; thumb.castShadow = true; g.add(thumb);
  const index = new THREE.Mesh(new THREE.CapsuleGeometry(D.hand * .1, D.hand * .55, 3, 6), skinM); index.position.set(-side * D.hand * .22, -D.hand * 1.25, 0); index.castShadow = true; index.visible = false; g.add(index);
  return { g, palm, fingers, thumb, index };
}

// ——— build a person ———
// kind: 'mother' | 'boy' | 'kid'; opt: colours
export function makePerson(kind, opt = {}) {
  const D = DIM[kind];
  const mom = kind === 'mother';
  const skin = opt.skin || (mom ? '#a8846c' : '#a47e66');
  const skinM = std(skin, { r: .62 });
  const shirtM = sheen(opt.shirt || (mom ? '#2a3c78' : '#d8362a'), mom ? '#6a80c8' : '#ff8a7a', .85);
  const pantsM = sheen(opt.pants || (mom ? '#2a3c78' : '#24325a'), '#5a6ab0', .85);
  const hijabM = sheen(opt.hijab || '#e3a12c', '#ffe0a0', .8);
  const hairM = std(opt.hair || '#1c120c', { r: .92 });
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body); root.scale.setScalar(ACT);
  const pelvis = new THREE.Group(); body.add(pelvis);
  const torso = new THREE.Group(); torso.rotation.order = 'YXZ'; pelvis.add(torso);
  // torso shell
  const tp = mom
    ? [[.001, -.1], [.14, -.09], [.175, -.02], [.17, .1], [.145, .22], [.16, .34], [.17, .42], [.15, .48], [.09, .52], [.05, .54], [.001, .545]]
    : [[.001, -.08], [.12, -.07], [.13, 0], [.125, .1], [.12, .2], [.13, .28], [.13, .33], [.1, .37], [.05, .39], [.001, .395]];
  const tm = lathe(tp, shirtM); tm.scale.z = mom ? .72 : .75; torso.add(tm);
  if (!mom) { const shorts = lathe([[.001, -.085], [.125, -.08], [.135, 0], [.128, .07], [.001, .075]], pantsM); shorts.scale.z = .76; pelvis.add(shorts); }
  // neck + head
  const neck = new THREE.Group(); neck.position.y = D.torso; torso.add(neck);
  const nm = new THREE.Mesh(new THREE.CylinderGeometry(D.headR * .36, D.headR * .42, D.neck + .04, 10), skinM); nm.position.y = D.neck / 2; nm.castShadow = true; neck.add(nm);
  const head = new THREE.Group(); head.position.y = D.neck + D.headR * .92; head.rotation.order = 'YXZ'; neck.add(head);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(D.headR, 32, 24), skinM); skull.scale.set(.9, 1.07, .96);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(D.headR * .13, 10, 8), skinM); nose.scale.set(.85, 1.1, .9); nose.position.set(0, -D.headR * .2, D.headR * .93); head.add(nose); skull.castShadow = true; head.add(skull);
  // face canvas
  const S = kind === 'kid' ? 128 : 512;
  const cv = document.createElement('canvas'); cv.width = cv.height = S; const ctx = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const faceM = new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: .55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const face = new THREE.Mesh(new THREE.SphereGeometry(D.headR * 1.004, 40, 32, Math.PI / 2 - .95, 1.9, .72, 1.6), faceM);
  face.scale.copy(skull.scale); face.renderOrder = 2; head.add(face);
  // ears
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(D.headR * .22, 10, 8), skinM); e.scale.set(.5, 1, .8); e.position.set(s * D.headR * .93, -D.headR * .05, -D.headR * .05); head.add(e); }
  let hijab = null, hair = null, kufi = null, drape = null;
  if (mom) {
    // hijab: a shell over the head with the face cut out, and a drape over the shoulders
    const hg = new THREE.SphereGeometry(D.headR * 1.16, 36, 28);
    const hm = hijabM.clone();
    hm.onBeforeCompile = sh => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOP = position;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vOP;').replace('void main() {', `void main() {
        { vec3 p = vOP / ${(D.headR * 1.16).toFixed(4)}; if (p.z > .2 && (p.x*p.x)/(.6*.6) + ((p.y+.06)*(p.y+.06))/(.78*.78) < 1.) discard; }`);
    };
    hm.side = THREE.DoubleSide;
    hijab = new THREE.Mesh(hg, hm); hijab.scale.set(1, 1.08, 1.04); hijab.position.set(0, .005, -.006); hijab.castShadow = true; head.add(hijab);
    drape = lathe([[.045, .06], [.085, .025], [.135, -.03], [.165, -.09], [.172, -.14], [.001, -.145]], hijabM, 22);
    drape.scale.z = .82; drape.position.y = D.torso + .02; torso.add(drape);
    // a band under the chin joining the shell to the drape
    const chin = new THREE.Mesh(new THREE.SphereGeometry(D.headR * .75, 16, 12), hijabM); chin.scale.set(1.15, .7, 1); chin.position.set(0, -D.headR * .82, -.01); head.add(chin);
  } else {
    // short hair: one cap over the top and back, hairline at the forehead
    const R0 = D.headR * 1.05, hg = new THREE.SphereGeometry(R0, 40, 28), hm = hairM.clone();
    hm.onBeforeCompile = sh => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOP = position;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vOP;').replace('void main() {', `void main() {
        { vec3 p = vOP / ${(D.headR * 1.05).toFixed(4)}; float hl = .32 + .1 * cos(p.x * 3.2) - .06 * abs(p.x) * 4.; if (p.z > -.05 && p.y < hl) discard; if (p.y < -.25 && abs(p.x) > .55) discard; if (p.y < -.55) discard; }`);
    };
    hair = new THREE.Mesh(hg, hm); hair.scale.set(skull.scale.x * 1.01, skull.scale.y, skull.scale.z * 1.01); hair.castShadow = true; hair.receiveShadow = false; head.add(hair);
    if (kind === 'boy') { kufi = new THREE.Mesh(new THREE.SphereGeometry(D.headR * 1.07, 24, 12, 0, Math.PI * 2, 0, .95), std('#f4f1ea', { r: .9 })); kufi.rotation.x = -.15; kufi.visible = false; head.add(kufi); }
  }
  // arms
  const arms = {};
  for (const [nm2, s] of [['L', 1], ['R', -1]]) {
    const sh = new THREE.Group(); sh.position.set(s * D.shW, D.torso - .045, -.005); torso.add(sh);
    const up = new THREE.Group(); sh.add(up);
    up.add(capsule(D.rU, D.ua, mom ? shirtM : skinM));
    if (!mom) { const sleeve = capsule(D.rU * 1.35, D.ua * .5, shirtM); sleeve.position.y = -D.ua * .22; up.add(sleeve); }
    const shoulderBall = new THREE.Mesh(new THREE.SphereGeometry(D.rU * (mom ? 1.25 : 1.4), 10, 8), shirtM); up.add(shoulderBall);
    const el = new THREE.Group(); el.position.y = -D.ua; up.add(el);
    el.add(capsule(D.rF, D.fa, mom ? shirtM : skinM));
    if (mom) { const cuff = capsule(D.rF * .92, .05, skinM); cuff.position.y = -D.fa + .015; el.add(cuff); }
    const hd = new THREE.Group(); hd.position.y = -D.fa; el.add(hd);
    const hand = makeHand(D, skinM, s); hd.add(hand.g);
    arms[nm2] = { sh, up, el, hd, hand, s };
  }
  // legs
  const legs = {};
  for (const [nm2, s] of [['L', 1], ['R', -1]]) {
    const hp = new THREE.Group(); hp.position.set(s * D.hipW, 0, 0); hp.rotation.order = 'ZXY'; pelvis.add(hp);
    hp.add(capsule(D.rT, D.thigh + .02, mom ? pantsM : skinM));
    if (!mom) { const sh2 = capsule(D.rT * 1.28, D.thigh * .45, pantsM); sh2.position.y = -D.thigh * .2; hp.add(sh2); }
    const kn = new THREE.Group(); kn.position.y = -D.thigh; hp.add(kn);
    kn.add(capsule(D.rS, D.shin + .02, mom ? pantsM : skinM));
    const an = new THREE.Group(); an.position.y = -D.shin; kn.add(an);
    const foot = new THREE.Mesh(new THREE.CapsuleGeometry(D.rS * .82, D.foot - D.rS * 1.6, 3, 8), skinM); foot.rotation.x = Math.PI / 2; foot.position.set(0, -.022, D.foot * .36); foot.scale.set(1.12, 1, .78); foot.castShadow = true; an.add(foot);
    legs[nm2] = { hp, kn, an, foot, s };
  }
  // the mother's skirt: follows the thighs
  let skirt = null;
  if (mom) {
    skirt = new THREE.Group(); pelvis.add(skirt);
    const sk = lathe([[.17, .02], [.2, -.12], [.24, -.4], [.27, -.7], [.29, -.86], [.001, -.865]], pantsM, 24); sk.scale.z = .8;
    skirt.add(sk); skirt.userData.mesh = sk;
  }
  root.traverse(o => { if (o.isMesh && o !== face) { o.castShadow = true; o.receiveShadow = true; } });
  const P = { root, body, pelvis, torso, neck, head, face, faceTex: tex, ctx, S, arms, legs, skirt, hijab, hair, kufi, drape, D, kind, skinM, lastFace: '' };
  P.setFace = E => { const e = { ...NEUTRAL, ...E }; const key = JSON.stringify(e); if (key === P.lastFace) return; P.lastFace = key; drawFace(ctx, S, e, kind); tex.needsUpdate = true; };
  P.setFace({});
  return P;
}

// ——— posing ———
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4();
// default pose values
export const POSE0 = {
  x: 0, y: 0, z: 0, yaw: 0, lie: 0, tip: 0, tipAxis: 1, ground: 1, lift: 0, sujudTouch: 0,
  lean: 0, twist: 0, side: 0, crouch: 0,
  hipL: 0, hipR: 0, abdL: .03, abdR: .03, kneeL: 0, kneeR: 0, ankL: 0, ankR: 0,
  headP: 0, headY: 0, headR: 0,
  // FK arms (used when no IK target): flex forward, abduct, twist, elbow
  flexL: .08, abdL2: .12, twL: 0, elbL: .18, flexR: .08, abdR2: .12, twR: 0, elbR: .18,
  handL: null, handR: null, poleL: [1, -.2, -1], poleR: [-1, -.2, -1],
  handRotL: [0, 0, 0], handRotR: [0, 0, 0], gripL: 0, gripR: 0, pointL: 0, pointR: 0,
};

export function blendPose(a, b, u) {
  const o = { ...a };
  for (const k in b) {
    const va = a[k], vb = b[k];
    if (typeof vb === 'number' && typeof va === 'number') o[k] = va + (vb - va) * u;
    else if (Array.isArray(vb) && Array.isArray(va)) o[k] = va.map((x, i) => x + (vb[i] - x) * u);
    else o[k] = u < .5 ? va : vb;
  }
  return o;
}

function setIK(P, side, targetLocal, poleLocal) {
  const A = P.arms[side], D = P.D;
  // target and pole in character (root) space → torso space
  P.root.updateMatrixWorld(true);
  const Tw = P.root.localToWorld(_v.set(...targetLocal).multiplyScalar(1));
  const T = P.torso.worldToLocal(Tw.clone());
  const S = A.sh.position.clone();
  const qT = new THREE.Quaternion(); P.torso.getWorldQuaternion(qT); const qR = new THREE.Quaternion(); P.root.getWorldQuaternion(qR);
  const pole = new THREE.Vector3(...poleLocal).applyQuaternion(qR).applyQuaternion(qT.clone().invert()).normalize();
  const a = D.ua, b = D.fa + D.hand * .55;
  const dv = T.clone().sub(S); let d = dv.length(); d = clamp(d, Math.abs(a - b) + 1e-3, (a + b) * .999);
  const u = dv.normalize();
  const cosA = clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1), sinA = Math.sqrt(1 - cosA * cosA);
  let p = pole.clone().sub(u.clone().multiplyScalar(pole.dot(u))); if (p.lengthSq() < 1e-6) p.set(0, 0, -1); p.normalize();
  const E = S.clone().add(u.clone().multiplyScalar(a * cosA)).add(p.clone().multiplyScalar(a * sinA));
  const dir = E.clone().sub(S).normalize();
  const tgt = S.clone().add(u.clone().multiplyScalar(d));
  let z = tgt.clone().sub(E); z.sub(dir.clone().multiplyScalar(z.dot(dir))); if (z.lengthSq() < 1e-8) z = p.clone().negate(); z.normalize();
  const y = dir.clone().negate(), x = new THREE.Vector3().crossVectors(y, z).normalize(); z.crossVectors(x, y);
  _m.makeBasis(x, y, z); A.up.quaternion.setFromRotationMatrix(_m);
  const cosB = clamp((a * a + b * b - d * d) / (2 * a * b), -1, 1);
  A.el.rotation.set(-(Math.PI - Math.acos(cosB)), 0, 0);
}

// world point → character space (for IK targets defined in the world)
export function toLocal(P, w) { P.root.updateMatrixWorld(true); return P.root.worldToLocal(w.clone()).toArray(); }

export function pose(P, Q) {
  const D = P.D, o = { ...POSE0, ...Q };
  P.root.position.set(o.x, o.y, o.z); P.root.rotation.set(0, o.yaw, 0);
  P.body.rotation.set(o.lie, 0, o.tip * o.tipAxis); P.body.position.set(0, 0, 0);
  P.torso.rotation.set(o.lean, o.twist, o.side);
  P.head.rotation.set(o.headP, o.headY, o.headR);
  for (const [s, k] of [['L', 1], ['R', -1]]) {
    const L = P.legs[s];
    L.hp.rotation.set(-o['hip' + s], 0, k * o['abd' + s]);
    L.kn.rotation.set(o['knee' + s], 0, 0);
    L.an.rotation.set(-o['ank' + s], 0, 0);
  }
  // pelvis height: auto-ground on the legs (lowest of knee, ankle, toe, heel) unless lying
  P.pelvis.position.set(0, 0, 0);
  if (o.ground && !o.lie) {
    P.root.updateMatrixWorld(true);
    let lo = Infinity;
    for (const s of ['L', 'R']) {
      const L = P.legs[s];
      const pts = [L.kn.localToWorld(_v.set(0, 0, 0)).y - D.rS * ACT, L.an.localToWorld(_v.set(0, -.04, -.02)).y, L.an.localToWorld(_v.set(0, -.04, D.foot * .8)).y, L.kn.localToWorld(_v.set(0, -D.shin * .5, 0)).y - D.rS * ACT];
      for (const y of pts) lo = Math.min(lo, y);
    }
    const dy = (o.y - lo) / ACT + .004;
    P.pelvis.position.y = dy;
  } else P.pelvis.position.y = o.lift;
  P.pelvis.position.y += o.crouch;
  // skirt follows the mean thigh direction
  if (P.skirt) {
    const kL = o.kneeL, kR = o.kneeR, bent = clamp(((kL + kR) / 2 - .3) / 1.0);
    const fl = (o.hipL + o.hipR) / 2;
    P.skirt.rotation.set(-fl * .92, 0, 0);
    const len = lerp(1, .58, bent);
    P.skirt.userData.mesh.scale.set(lerp(1, .78, bent), len, .8 * lerp(1, .85, bent));
  }
  // prostration: bend the torso until the forehead meets the ground
  if (o.sujudTouch > .001) {
    let lo = 1.5, hi = 2.7;
    for (let i = 0; i < 12; i++) {
      const m = (lo + hi) / 2; P.torso.rotation.x = m; P.root.updateMatrixWorld(true);
      const hy = P.head.localToWorld(_v.set(0, 0, P.D.headR * .55)).y - P.D.headR * ACT * .78;
      if (hy > o.y + .002) lo = m; else hi = m;
    }
    P.torso.rotation.x = lerp(o.lean, (lo + hi) / 2, clamp(o.sujudTouch));
  }
  // arms
  P.root.updateMatrixWorld(true);
  const qR = new THREE.Quaternion(); P.root.getWorldQuaternion(qR);
  for (const [s, k] of [['L', 1], ['R', -1]]) {
    const A = P.arms[s];
    let tgt = o['hand' + s];
    if (tgt && tgt.world) tgt = toLocal(P, tgt.world);
    else if (tgt && !Array.isArray(tgt)) { const w = jointWorld(P, tgt.j).add(new THREE.Vector3(...tgt.off).multiplyScalar(ACT).applyQuaternion(qR)); tgt = toLocal(P, w); }
    if (tgt) setIK(P, s, tgt, o['pole' + s]);
    else {
      A.up.quaternion.identity(); A.up.rotation.order = 'XZY';
      A.up.rotation.set(-o['flex' + s], o['tw' + s] * k, k * o[s === 'L' ? 'abdL2' : 'abdR2']);
      A.el.rotation.set(-o['elb' + s], 0, 0);
    }
    const hr = o['handRot' + s]; A.hd.rotation.set(hr[0], hr[1] * k, hr[2] * k);
    const g = o['grip' + s], pt = o['point' + s];
    A.hand.fingers.scale.y = lerp(1, .55, g); A.hand.fingers.position.y = -P.D.hand * lerp(.98, .78, g); A.hand.fingers.position.z = P.D.hand * .12 * g;
    A.hand.index.visible = pt > .5;
    if (pt > .5) { A.hand.fingers.scale.y = .5; A.hand.fingers.position.y = -P.D.hand * .74; }
  }
  P.root.updateMatrixWorld(true);
}

// world position of a named joint (for cameras, props, the focus band)
export function jointWorld(P, name, off = [0, 0, 0]) {
  P.root.updateMatrixWorld(true);
  const m = { head: P.head, chest: P.neck, pelvis: P.pelvis, handL: P.arms.L.hd, handR: P.arms.R.hd, footL: P.legs.L.an, footR: P.legs.R.an, kneeL: P.legs.L.kn, kneeR: P.legs.R.kn, elbowL: P.arms.L.el, elbowR: P.arms.R.el }[name];
  return m.localToWorld(new THREE.Vector3(...off));
}
