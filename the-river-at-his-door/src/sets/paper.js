// PAPER: abstract Memphis inserts, the film's visual punctuation. A flat field seen from straight above, carrying the style's
// own marks: a yellow dot (the sun), a blue zigzag (the river), a pink triangle; flat, outlined, hard-shadowed like the rest.
import * as THREE from 'three';
import { flat, mesh, box } from '../engine/memphis.js';
import { V3, M } from '../lib.js';

export function buildPaper() {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#FFFCF6');
  const S = (geo, mat, x, y, z, p = scene) => mesh(geo, mat, x, y, z, p);
  const fields = {
    cream: flat('#FFF1D6', { pat: 1, patCol: '#FFE2B8', patScale: 0.9 }),
    sky: flat('#5CC8FF', { pat: 3, patCol: '#8ED8F7', patScale: 1.6 }),
    night: flat('#2C2752', { pat: 1, patCol: '#3B3470', patScale: 0.9 }),
    pink: flat('#FF7EB3', { pat: 2, patCol: '#FFA5CB', patScale: 1.4 }),
    lilac: flat('#B9A0FF', { pat: 7, patCol: '#FFFFFF', patScale: 1.2 }),
    grey: flat('#C9C3D9', { pat: 1, patCol: '#B5AFC8', patScale: 0.9 }),
  };
  const field = S(new THREE.PlaneGeometry(120, 70).rotateX(-Math.PI / 2), fields.cream, 0, 0, 0); field.castShadow = false;
  const sun = S(new THREE.CylinderGeometry(6, 6, 0.8, 48), M('#FFD234', { pat: 1, patCol: '#FFE98A', patScale: 0.9 }), 0, 0.4, 0);
  const horizon = new THREE.Group(); scene.add(horizon);
  S(box(120, 0.6, 30), M('#5EDFB0', { pat: 6, patCol: '#4CCB9E', patScale: 1.2 }), 0, 0, 20, horizon);
  const zig = (() => { const pts = []; for (let i = 0; i <= 24; i++) pts.push(V3(-60 + i * 5, 0, i % 2 ? -2.2 : 2.2)); return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0), 240, 0.9, 8); })();
  const river = S(zig, M('#2F5BFF'), 0, 1.2, 0);
  const tri = S(new THREE.CylinderGeometry(7, 7, 0.8, 3), M('#FF7EB3', { pat: 1, patCol: '#FFA5CB', patScale: 0.9 }), 0, 0.4, 0);
  const SHAPES = { sun, horizon, river, tri };
  function update(st, t) {
    field.material = fields[st.field || 'cream'];
    for (const k in SHAPES) SHAPES[k].visible = !!st[k];
    if (st.sun) { sun.position.set(st.sun.x ?? 0, 0.4, st.sun.z ?? 0); sun.scale.setScalar(st.sun.s ?? 1); }
    if (st.horizon) horizon.position.z = st.horizon.z ?? 0;
    if (st.river) { river.position.x = ((st.river.x ?? 0) % 10); river.position.z = st.river.z ?? 0; }
    if (st.tri) { tri.position.set(st.tri.x ?? 0, 0.4, st.tri.z ?? 0); tri.rotation.y = st.tri.a ?? 0; tri.scale.setScalar(st.tri.s ?? 1); }
  }
  return { scene, update };
}
