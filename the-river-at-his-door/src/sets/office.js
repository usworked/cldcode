// HIS DESK at the office tower: a cutaway corner. He sits with his back to us, the laptop open; through the window behind the
// screen, far away, the minaret. A mug of coffee (the call ripples across it), his phone, his bag with the travel mat, a clock.
import * as THREE from 'three';
import { flat, mesh, box } from '../engine/memphis.js';
import { V3, lerp, c01, sm, hash, M, rbox, canvasTex } from '../lib.js';
import { phoneTex, laptopTex, makeView, drawView } from '../screens.js';
import { buildMan, applyPose, POSE } from '../man.js';

export function buildOffice() {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#F3E9D6');
  const S = (geo, mat, x, y, z, p = scene) => mesh(geo, mat, x, y, z, p);
  // floor and walls (back wall with a wide window, left wall with the clock)
  S(box(6, 0.25, 5), M('#C9B6FF', { pat: 5, patCol: '#8F7BD0', patScale: 0.08 }), 0, -0.25, 0);
  S(new THREE.BoxGeometry(6, 0.02, 5), M('#E6DCFF', { pat: 7, patCol: '#FF7EB3', patScale: 0.35 }), 0, 0, 0);
  const WZ = -2.5, wl = M('#FFFFFF', { pat: 1, patCol: '#F0ECFA', patScale: 0.2 });
  S(box(6.12, 0.85, 0.12), wl, -0.06, 0, WZ); S(box(6.12, 0.35, 0.12), wl, -0.06, 2.45, WZ);
  S(box(0.5, 1.6, 0.12), wl, -2.81, 0.85, WZ); S(box(0.5, 1.6, 0.12), wl, 2.75, 0.85, WZ);
  for (const x of [-2.5, -0.8, 0.9, 2.5]) S(box(0.08, 1.6, 0.16), M('#25214A'), x, 0.85, WZ);
  S(box(5.1, 0.08, 0.16), M('#25214A'), -0.03, 0.85, WZ); S(box(5.1, 0.08, 0.16), M('#25214A'), -0.03, 2.41, WZ);
  S(box(6.12, 0.012, 0.13), M('#8F7BD0', { pat: 5, patCol: '#5C4E9A', patScale: 0.05 }), -0.06, 2.8, WZ);
  const view = makeView('office');
  const vp = S(new THREE.PlaneGeometry(6.2, 2.6), flat('#FFFFFF', { map: view, mapEmit: true, shadow: false }), 0, 1.65, WZ - 0.8); vp.castShadow = false;
  S(box(0.12, 2.8, 5), M('#5EDFB0', { pat: 4, patCol: '#4CCB9E', patScale: 0.25 }), -3.06, 0, 0);
  S(box(0.13, 0.012, 5), M('#2FA67C', { pat: 5, patCol: '#1B7A58', patScale: 0.05 }), -3.06, 2.8, 0);
  // wall clock
  const wc = new THREE.Group(); wc.position.set(-2.99, 2.0, -0.6); wc.rotation.y = Math.PI / 2; scene.add(wc);
  S(new THREE.CylinderGeometry(0.34, 0.34, 0.05, 32).rotateX(Math.PI / 2), M('#FFFFFF', { pat: 1, patCol: '#FFE2B8', patScale: 0.05 }), 0, 0, 0.03, wc);
  S(new THREE.TorusGeometry(0.34, 0.03, 8, 32), M('#FF5A5F'), 0, 0, 0.05, wc);
  for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; S(box(0.02, 0.05, 0.01), M('#25214A'), Math.sin(a) * 0.28, Math.cos(a) * 0.28 - 0.025, 0.06, wc); }
  const hHand = S(box(0.03, 0.17, 0.012), M('#25214A'), 0, 0, 0.07, wc), mHand = S(box(0.02, 0.25, 0.012), M('#2F5BFF'), 0, 0, 0.075, wc);
  S(new THREE.CylinderGeometry(0.025, 0.025, 0.03, 10).rotateX(Math.PI / 2), M('#FFD234'), 0, 0, 0.085, wc);
  // pinboard with notes
  S(box(0.04, 0.8, 1.2), M('#FFC9A3', { pat: 1, patCol: '#F4B48A', patScale: 0.05 }), -2.98, 1.25, 1.2);
  for (let k = 0; k < 5; k++) S(box(0.01, 0.18, 0.18), M(['#FFD234', '#FF7EB3', '#5CC8FF', '#5EDFB0', '#B9A0FF'][k]), -2.955, 1.35 + (k % 2) * 0.25, 0.8 + k * 0.2);
  // desk facing the window
  const desk = new THREE.Group(); desk.position.set(0.2, 0, -1.55); scene.add(desk);
  S(box(1.8, 0.05, 0.8), M('#FFFFFF', { pat: 7, patCol: '#5CC8FF', patScale: 0.12 }), 0, 0.73, 0, desk);
  for (const [lx, lz] of [[-0.85, -0.35], [0.85, -0.35], [-0.85, 0.35], [0.85, 0.35]]) S(box(0.05, 0.73, 0.05), M('#FF5A5F'), lx, 0, lz, desk);
  // laptop: base + screen (tilted back), screen texture
  const lap = new THREE.Group(); lap.position.set(0.05, 0.78, -0.08); desk.add(lap);
  S(rbox(0.36, 0.02, 0.25, 0.02), M('#B9B4CC'), 0, 0, 0, lap);
  const lid = new THREE.Group(); lid.position.set(0, 0.02, -0.12); lid.rotation.x = -0.32; lap.add(lid);
  S(rbox(0.36, 0.012, 0.24, 0.02).rotateX(Math.PI / 2).translate(0, 0.12, 0), M('#B9B4CC'), 0, 0, -0.006, lid);
  S(new THREE.PlaneGeometry(0.33, 0.21), flat('#FFFFFF', { map: laptopTex, mapEmit: true, shadow: false }), 0, 0.122, 0.0005, lid).castShadow = false;
  // mug with coffee (the ring crosses its surface)
  const mug = new THREE.Group(); mug.position.set(0.55, 0.755, 0.05); desk.add(mug);
  S(new THREE.CylinderGeometry(0.048, 0.044, 0.11, 20, 1, true).translate(0, 0.055, 0), flat('#FFD234', { pat: 1, patCol: '#FF5A5F', patScale: 0.022, side: THREE.DoubleSide }), 0, 0, 0, mug);
  S(new THREE.CylinderGeometry(0.044, 0.044, 0.006, 20), M('#FFD234'), 0, 0.003, 0, mug);
  S(new THREE.TorusGeometry(0.03, 0.009, 8, 14, Math.PI), M('#FFD234'), 0.05, 0.06, 0, mug).rotation.z = -Math.PI / 2;
  const coffee = S(new THREE.CircleGeometry(0.046, 28).rotateX(-Math.PI / 2), M('#7A4A35', { pat: 1, patCol: '#8E5A42', patScale: 0.012 }), 0, 0.095, 0, mug); coffee.castShadow = false;
  const ripM = new THREE.MeshBasicMaterial({ color: '#FFF3B0', transparent: true, depthWrite: false });
  const ripples = [0, 1, 2].map(() => { const r = S(new THREE.RingGeometry(0.85, 1, 40).rotateX(-Math.PI / 2), ripM.clone(), 0, 0.097, 0, mug); r.userData.noOutline = true; r.castShadow = false; return r; });
  // his phone, face up
  const ph = new THREE.Group(); ph.position.set(-0.45, 0.755, 0.12); ph.rotation.y = 0.25; desk.add(ph);
  S(rbox(0.078, 0.009, 0.158, 0.012), flat('#25214A'), 0, 0, 0, ph);
  S(new THREE.PlaneGeometry(0.07, 0.148).rotateX(-Math.PI / 2), flat('#FFFFFF', { map: phoneTex, mapEmit: true, shadow: false }), 0, 0.0096, 0, ph).castShadow = false;
  // pen pot, notebook, plant
  S(new THREE.CylinderGeometry(0.04, 0.04, 0.1, 12).translate(0, 0.05, 0), M('#2F5BFF', { pat: 6, patCol: '#5C80FF', patScale: 0.02 }), -0.75, 0.755, -0.2, desk);
  for (let k = 0; k < 3; k++) S(new THREE.CylinderGeometry(0.006, 0.006, 0.14, 6).translate(0, 0.07, 0), M(['#FF5A5F', '#FFD234', '#5EDFB0'][k]), -0.75 + (k - 1) * 0.015, 0.8, -0.2, desk).rotation.z = (k - 1) * 0.15;
  S(box(0.2, 0.02, 0.28), M('#FF7EB3', { pat: 6, patCol: '#FFA5CB', patScale: 0.03 }), -0.6, 0.755, 0.15, desk).rotation.y = -0.2;
  const plant = new THREE.Group(); plant.position.set(2.3, 0, -2.0); scene.add(plant);
  S(new THREE.CylinderGeometry(0.22, 0.17, 0.4, 14).translate(0, 0.2, 0), M('#FF9C6B', { pat: 6, patCol: '#FFB98F', patScale: 0.06 }), 0, 0, 0, plant);
  for (let k = 0; k < 7; k++) { const l = S(new THREE.SphereGeometry(0.06, 8, 6).scale(1, 9, 0.4), M('#1F9C64', { pat: 4, patCol: '#FFD234', patScale: 0.04 }), Math.cos(k * 2.4) * 0.08, 0.75, Math.sin(k * 2.4) * 0.08, plant); l.rotation.set(Math.sin(k) * 0.25, k, Math.cos(k * 1.7) * 0.25); }
  // the chair and the man
  const chair = new THREE.Group(); chair.position.set(0.2, 0, -0.75); scene.add(chair);
  S(new THREE.CylinderGeometry(0.03, 0.03, 0.4, 8).translate(0, 0.08, 0), M('#25214A'), 0, 0, 0, chair);
  for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; const l = S(box(0.04, 0.04, 0.3), M('#25214A'), Math.sin(a) * 0.15, 0.05, Math.cos(a) * 0.15, chair); l.rotation.y = a; }
  S(rbox(0.48, 0.07, 0.46, 0.06), M('#2F5BFF'), 0, 0.42, 0, chair);
  S(rbox(0.46, 0.5, 0.06, 0.05), M('#2F5BFF', { pat: 6, patCol: '#5C80FF', patScale: 0.05 }), 0, 0.55, 0.24, chair);
  const man = buildMan(scene); man.root.position.set(0.2, 0, -0.78); man.root.rotation.y = Math.PI; applyPose(man, POSE.sit);
  // his bag on the floor with the rolled travel mat poking out
  const bag = new THREE.Group(); bag.position.set(1.05, 0, -0.9); bag.rotation.y = -0.5; scene.add(bag);
  S(rbox(0.38, 0.46, 0.22, 0.1), M('#4A4468', { pat: 6, patCol: '#5C5480', patScale: 0.05 }), 0, 0, 0, bag);
  S(rbox(0.3, 0.2, 0.06, 0.06), M('#FFD234'), 0, 0.08, 0.12, bag);
  const matEdge = canvasTex(256, 64, (g) => { g.fillStyle = '#2F5BFF'; g.fillRect(0, 0, 256, 64); g.fillStyle = '#FFD234'; g.fillRect(0, 8, 256, 10); g.fillRect(0, 46, 256, 10); g.strokeStyle = '#FF7EB3'; g.lineWidth = 5; g.beginPath(); for (let i = 0; i <= 16; i++) g.lineTo(i * 16, i % 2 ? 26 : 38); g.stroke(); });
  const tm = S(new THREE.CylinderGeometry(0.05, 0.05, 0.42, 18).rotateZ(Math.PI / 2), flat('#FFFFFF', { map: matEdge }), 0.0, 0.53, 0.0, bag);
  for (const s of [-1, 1]) S(new THREE.CircleGeometry(0.05, 18).rotateY(s * Math.PI / 2), M('#FF5A5F', { pat: 3, patCol: '#FFD234', patScale: 0.01 }), s * 0.211, 0.53, 0, bag);
  const P = { mug: V3(0.75, 0.86, -1.5), coffee: V3(0.75, 0.85, -1.5), phone: V3(-0.25, 0.76, -1.43), laptop: V3(0.25, 0.92, -1.75), bag: V3(1.05, 0.4, -0.9), clock: V3(-2.99, 2.0, -0.6), win: V3(0.6, 1.6, -2.5), desk: V3(0.2, 0.75, -1.55) };
  function update(st, t) {
    drawView(view, { tod: st.tod || 'noon', ring: st.viewRing });
    // coffee ripples: rings spreading from the centre after st.rippleT (seconds since the call reached the cup)
    ripples.forEach((r, i) => { const k = (st.rippleT ?? -1) - i * 0.22; const on = k > 0 && k < 1.2; r.visible = on; if (on) { r.scale.setScalar(0.004 + 0.044 * Math.min(1, k / 0.9)); r.material.opacity = 0.95 * (1 - k / 1.2); } });
    const [hh, mm] = (st.wallTime || '12:52').split(':').map(Number);
    const mins = st.wallMins ?? (hh * 60 + mm);
    mHand.rotation.z = -(mins % 60) / 60 * Math.PI * 2; hHand.rotation.z = -((mins / 60) % 12) / 12 * Math.PI * 2;
    applyPose(man, st.pose || POSE.sit);
    man.head.rotation.y = st.headTurn || 0;
  }
  return { scene, update, P };
}
