// Brick princess: a figure built only from bricks. Gown = stacked round bricks widening downward (spins), torso brick, round-brick arms, round head, hair plates, crown of cones.
import * as THREE from 'three';
import { BRICK, PLATE, brick, plate, mesh, roundGeo, coneGeo, plastic } from './bricks.js';
export const SKIN = '#f2cd37';
export function makePrincess(gown, trim, hair) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const skirt = new THREE.Group(); body.add(skirt);
  // tiered skirt: wide round tiers, alternating trim plate
  const tiers = [[1.9, BRICK, gown], [1.9, PLATE, trim], [1.5, BRICK, gown], [1.15, BRICK, gown]];
  let y = 0;
  for (const [r, h, c] of tiers) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r * .86, r, h - .01, 36), plastic(c)); m.position.y = y + h / 2; m.castShadow = m.receiveShadow = true; skirt.add(m); y += h; }
  // studs ring on the trim tier for texture
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; const s = mesh(roundGeo(.25, .2), trim); s.position.set(Math.cos(a) * 1.55, BRICK + PLATE * .5 - .1 + BRICK, Math.sin(a) * 1.55); s.scale.setScalar(.9); skirt.add(s); }
  const waist = plate(2, 2, trim); waist.position.y = y; body.add(waist); y += PLATE;
  const torso = brick(2, 1, gown); torso.position.y = y; body.add(torso); y += BRICK;
  const SH = y;
  const arms = [-1.25, 1.25].map(x => {
    const g = new THREE.Group(); g.position.set(x, SH - .25, 0); body.add(g);
    const puff = mesh(roundGeo(.5, BRICK * .7), gown); puff.position.y = -BRICK * .7; g.add(puff);
    for (let i = 0; i < 2; i++) { const b = mesh(roundGeo(.5, BRICK * .9), SKIN); b.scale.set(.7, 1, .7); b.position.y = -BRICK * .7 - (i + 1) * BRICK * .9; g.add(b); }
    return g;
  });
  const neck = plate(1, 1, SKIN); neck.position.y = SH; body.add(neck);
  const head = new THREE.Group(); head.position.y = SH + PLATE; body.add(head);
  const face = mesh(roundGeo(1, BRICK * 1.25), SKIN); head.add(face);
  const eyeM = new THREE.MeshStandardMaterial({ color: '#111', roughness: .3 });
  for (const ex of [-.35, .35]) { const e = new THREE.Mesh(new THREE.SphereGeometry(.13, 12, 8), eyeM); e.position.set(ex, BRICK * .75, .95); e.scale.z = .4; head.add(e); }
  const lips = new THREE.Mesh(new THREE.SphereGeometry(.14, 12, 8), plastic('#d01d5c')); lips.scale.set(1.6, .6, .4); lips.position.set(0, BRICK * .42, .97); head.add(lips);
  const hairTop = mesh(roundGeo(1, PLATE * 1.5), hair); hairTop.scale.set(1.12, 1, 1.12); hairTop.position.y = BRICK * 1.25; head.add(hairTop);
  const hairBack = brick(2, 1, hair, { h: BRICK * 1.6 }); hairBack.position.set(0, -.2, -.75); head.add(hairBack);
  const crown = new THREE.Group(); crown.position.y = BRICK * 1.25 + PLATE * 1.5; head.add(crown);
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(.78, .82, .3, 28, 1, true), new THREE.MeshPhysicalMaterial({ color: '#ffcf3a', metalness: .85, roughness: .18, clearcoat: 1, side: THREE.DoubleSide })); ring.position.y = .15; crown.add(ring);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; const c = new THREE.Mesh(new THREE.ConeGeometry(.17, .55, 12), ring.material); c.position.set(Math.cos(a) * .76, .55, Math.sin(a) * .76); crown.add(c); }
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(.2), plastic(trim === '#f4f4f1' ? '#e3127b' : trim, { trans: true })); gem.position.set(0, .3, .82); crown.add(gem);
  root.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  // p: { x,z, ry, spin (skirt), armL:[fwd, side], armR, nod, tilt, hop, lean }
  function pose(p) {
    root.position.set(p.x, (p.y ?? 0) + (p.hop ?? 0), p.z); root.rotation.y = p.ry ?? 0;
    skirt.rotation.y = p.spin ?? 0; body.rotation.z = p.lean ?? 0;
    const aL = p.armL ?? [0, .15], aR = p.armR ?? [0, .15];
    arms[0].rotation.set(aL[0], 0, -aL[1]); arms[1].rotation.set(aR[0], 0, aR[1]);
    head.rotation.set(p.nod ?? 0, p.look ?? 0, p.tilt ?? 0);
  }
  return { root, head, crown, pose, H: SH + PLATE + BRICK * 2 };
}
