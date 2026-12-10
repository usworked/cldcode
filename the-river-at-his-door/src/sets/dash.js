// HIS CAR, from the driver's seat: the dashboard, the wheel, the phone on its vent mount; through the windscreen, the jam on
// the bridge at sunset (a painted view: brake lights, railings, the sun going down beside the minaret).
import * as THREE from 'three';
import { flat, mesh, box } from '../engine/memphis.js';
import { V3, M, rbox, canvasTex } from '../lib.js';
import { phoneTex } from '../screens.js';

export function buildDash() {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#FF9E7A');
  const S = (geo, mat, x, y, z, p = scene) => mesh(geo, mat, x, y, z, p);
  const viewTex = canvasTex(1024, 512); let key = '';
  const drawV = (s) => {
    const k = JSON.stringify(s); if (k === key) return; key = k;
    const g = viewTex.userData.g, W = 1024, H = 512;
    g.fillStyle = '#7D5FB8'; g.fillRect(0, 0, W, H); g.fillStyle = '#FF9E7A'; g.fillRect(0, H * 0.32, W, H * 0.3);
    const sy = H * 0.56 - (s.sun ?? 0.3) * 120; g.fillStyle = '#FFB347'; g.beginPath(); g.arc(W * 0.72, sy, 54, 0, 7); g.fill();
    g.fillStyle = '#B98BD6'; g.beginPath(); g.moveTo(0, H * 0.6); for (let x = 0; x <= W; x += 20) g.lineTo(x, H * 0.6 - 30 * Math.sin(x / 90) - 12 * Math.sin(x / 31)); g.lineTo(W, H); g.lineTo(0, H); g.fill();
    g.fillStyle = '#9F86F0'; g.fillRect(W * 0.62 - 9, H * 0.22, 18, H * 0.4); g.fillRect(W * 0.62 - 15, H * 0.28, 30, 8); g.beginPath(); g.arc(W * 0.62, H * 0.22, 9, Math.PI, 0); g.fill();
    g.fillStyle = '#5C5480'; g.beginPath(); g.moveTo(W * 0.5 - 40, H * 0.62); g.lineTo(W * 0.5 + 40, H * 0.62); g.lineTo(W, H); g.lineTo(0, H); g.fill();
    g.fillStyle = '#FF5A5F'; for (let k = 0; k < 5; k++) { const y = H * 0.63 + k * k * 9 + k * 12; for (const sx of [-1, 1]) g.fillRect(W * 0.5 + sx * (8 + k * 12) - 6, y, 12, 6 + k * 2); }
    g.fillStyle = '#FF3B5C'; for (let k = 0; k < 4; k++) { const y = H * 0.65 + k * k * 12 + k * 16, w = 30 + k * 30; g.fillRect(W * 0.5 - w - 10, y, 16 + k * 6, 10 + k * 3); g.fillRect(W * 0.5 + w - 6, y, 16 + k * 6, 10 + k * 3); }
    viewTex.needsUpdate = true;
  };
  const view = S(new THREE.PlaneGeometry(4.2, 2.1), flat('#FFFFFF', { map: viewTex, mapEmit: true, shadow: false }), 0, 1.45, -2.2); view.castShadow = false;
  // windscreen frame (pillars + roof edge), dashboard, wheel
  for (const s of [-1, 1]) { const p = S(box(0.12, 1.2, 0.12), M('#25214A'), s * 1.05, 0.95, -0.95); p.rotation.x = -0.35; }
  S(box(2.3, 0.12, 0.3), M('#25214A'), 0, 2.02, -0.55);
  const dash = S(rbox(2.4, 0.4, 0.9, 0.18), M('#4A4468', { pat: 1, patCol: '#5C5480', patScale: 0.05 }), 0, 0.55, -0.6);
  S(rbox(2.3, 0.05, 0.3, 0.05), M('#FF5A5F'), 0, 0.96, -0.26);
  for (const sx of [-0.55, 0.1, 0.55]) S(box(0.22, 0.08, 0.04), M('#25214A', { pat: 6, patCol: '#4A4468', patScale: 0.012 }), sx, 0.82, -0.14);
  const wheel = new THREE.Group(); wheel.position.set(-0.45, 0.95, -0.05); wheel.rotation.x = -1.15; scene.add(wheel);
  S(new THREE.TorusGeometry(0.19, 0.025, 10, 32), M('#25214A'), 0, 0, 0, wheel);
  S(new THREE.CylinderGeometry(0.06, 0.06, 0.04, 14).rotateX(Math.PI / 2), M('#FFD234'), 0, 0, 0, wheel);
  for (const a of [0, 2.1, 4.2]) { const sp = S(box(0.02, 0.18, 0.02), M('#25214A'), 0, 0, 0, wheel); sp.rotation.z = a; }
  // vent mount + phone (portrait, screen to the driver)
  const mount = new THREE.Group(); mount.position.set(0.1, 0.92, -0.1); scene.add(mount);
  S(box(0.03, 0.05, 0.05), M('#25214A'), 0, -0.02, 0, mount);
  const ph = new THREE.Group(); ph.position.set(0, 0.03, 0.03); ph.rotation.x = -0.25; mount.add(ph);
  S(rbox(0.078, 0.158, 0.009, 0.012).rotateX(Math.PI / 2).translate(0, 0.079, 0), flat('#25214A'), 0, -0.079, 0, ph);
  S(new THREE.PlaneGeometry(0.07, 0.148), flat('#FFFFFF', { map: phoneTex, mapEmit: true, shadow: false }), 0, 0, 0.0055, ph).castShadow = false;
  // a tiny prayer-bead string hanging from the mirror: a gift he never uses
  const mirror = S(rbox(0.3, 0.08, 0.04, 0.03), M('#B9B4CC'), 0.0, 1.86, -0.62);
  const beads = new THREE.Group(); beads.position.set(0.0, 1.84, -0.62); scene.add(beads);
  const beadM = M('#14B8A0'), beadM2 = M('#FFD234');
  for (let k = 0; k < 15; k++) { const a = (k / 14) * Math.PI; S(new THREE.SphereGeometry(0.011, 8, 6), k === 7 ? beadM2 : beadM, Math.cos(a) * 0.05, -0.05 - Math.sin(a) * 0.09, 0, beads); }
  S(new THREE.ConeGeometry(0.016, 0.05, 8), beadM2, 0, -0.17, 0, beads).rotation.x = Math.PI;
  const P = { phone: V3(0.1, 0.95, -0.07), view: V3(0, 1.4, -2.2) };
  function update(st, t) { drawV({ sun: st.sun }); beads.rotation.z = 0.08 * Math.sin(t * 2.2); beads.rotation.x = 0.05 * Math.sin(t * 1.7); }
  return { scene, update, P };
}
