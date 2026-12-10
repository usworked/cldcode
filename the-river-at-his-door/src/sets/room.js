// HIS ROOM: a cutaway (back wall + left wall, section-hatched cut faces). The back wall faces the river (south):
// window (the minaret across the water) and the door to the terrace. Qibla is toward the back wall, a little left.
// Every material here can drain toward lilac-grey (missed prayers) and be restored by the colour wave from the mat.
import * as THREE from 'three';
import { flat, mesh, box } from '../engine/memphis.js';
import { V3, lerp, c01, sm, io, seg, backOut, spring, hash, rr, R, drainInto, canvasTex, rrect, rbox, M } from '../lib.js';
import { phoneTex, clockTex, makeView, drawView } from '../screens.js';
import { buildMan, applyPose, POSE, mixPose, walkPose } from '../man.js';

export const ROOM = { x0: -2.6, x1: 2.6, z0: -2.1, z1: 2.1, h: 2.7, wall: 0.12 };
export const QIBLA_YAW = -0.18;      // radians: the mat and the man face −z turned slightly to −x (south-south-east)
export const MAT_C = V3(0.25, 0, -1.05);   // centre of the unrolled mat

export function buildRoom() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#2C2752');
  const own = [];   // this room's own materials (not shared), so they can drain and come back
  const RM = (hex, o = {}) => { const m = flat(hex, { ...o, col2: hex }); m.userData.patBase = o.patCol || '#FFFFFF'; own.push(m); return m; };
  const S = (geo, mat, x, y, z, p = scene) => mesh(geo, mat, x, y, z, p);
  const { x0, x1, z0, z1, h, wall } = ROOM;

  // ---- floor slab (cut faces hatched) and planks
  const floorM = RM('#FFC9A3', { pat: 4, patCol: '#F4B48A', patScale: 0.22 });
  S(box(x1 - x0, 0.25, z1 - z0), RM('#E9A27C', { pat: 5, patCol: '#C77E5E', patScale: 0.08 }), 0, -0.25, 0);
  S(new THREE.BoxGeometry(x1 - x0, 0.02, z1 - z0), floorM, 0, 0.0, 0);
  // ---- walls (back: lilac dots; left: pink stripes); cut tops hatched
  const backM = RM('#C9B6FF', { pat: 1, patCol: '#DCCFFF', patScale: 0.18 });
  const leftM = RM('#FFC2DC', { pat: 4, patCol: '#FFD4E6', patScale: 0.16 });
  const cutM = RM('#8F7BD0', { pat: 5, patCol: '#5C4E9A', patScale: 0.05 });
  const cutP = RM('#E58FB3', { pat: 5, patCol: '#A85C7E', patScale: 0.05 });
  const WZ = z0 - wall / 2;
  const win = { x0: -0.55, x1: 0.85, y0: 0.95, y1: 2.15 }, door = { x0: 1.45, x1: 2.35, y1: 2.12 };
  // back wall pieces around the window and the door
  const bw = (a, b, y0, y1) => S(box(b - a, y1 - y0, wall), backM, (a + b) / 2, y0, WZ);
  bw(x0 - wall, win.x0, 0, h); bw(win.x0, win.x1, 0, win.y0); bw(win.x0, win.x1, win.y1, h); bw(win.x1, door.x0, 0, h); bw(door.x0, door.x1, door.y1, h); bw(door.x1, x1, 0, h);
  S(box(x1 - x0 + wall, 0.012, wall + 0.006), cutM, (x0 - wall + x1) / 2, h, WZ);                  // hatched top of the back wall
  S(box(0.012, h + 0.012, wall + 0.006), cutM, x1 + 0.006, 0, WZ);                                  // its cut end
  S(box(wall, h, z1 - z0), leftM, x0 - wall / 2, 0, (z0 + z1) / 2);
  S(box(wall + 0.006, 0.012, z1 - z0), cutP, x0 - wall / 2, h, (z0 + z1) / 2);
  S(box(wall + 0.006, h + 0.012, 0.012), cutP, x0 - wall / 2, 0, z1 + 0.006);
  // skirting
  S(box(x1 - x0, 0.09, 0.025), RM('#FFFFFF'), 0, 0.01, z0 + 0.012);
  S(box(0.025, 0.09, z1 - z0), RM('#FFFFFF'), x0 + 0.012, 0.01, 0);

  // ---- window: frame, cross, sill, plant; the painted view behind
  const view = makeView('room');
  const viewM = flat('#FFFFFF', { map: view, mapEmit: true, shadow: false });
  const vp = S(new THREE.PlaneGeometry(2.6, 1.95), viewM, (win.x0 + win.x1) / 2 + 0.15, 1.52, WZ - 0.9); vp.castShadow = false; vp.receiveShadow = false;
  const frameM = RM('#FFFFFF');
  const wx = (win.x0 + win.x1) / 2, ww = win.x1 - win.x0, wh = win.y1 - win.y0;
  S(box(ww + 0.12, 0.07, wall + 0.06), frameM, wx, win.y0 - 0.06, WZ + 0.02);
  S(box(ww + 0.12, 0.07, wall + 0.03), frameM, wx, win.y1 - 0.01, WZ);
  for (const sx of [-1, 1]) S(box(0.07, wh, wall + 0.03), frameM, wx + sx * (ww / 2 + 0.025), win.y0, WZ);
  S(box(0.045, wh, 0.05), frameM, wx, win.y0, WZ); S(box(ww, 0.045, 0.05), frameM, wx, win.y0 + wh * 0.55, WZ);
  S(box(ww + 0.3, 0.05, 0.22), RM('#FFFFFF'), wx, win.y0 - 0.08, WZ + 0.12);                      // sill
  S(new THREE.CylinderGeometry(0.07, 0.055, 0.12, 12).translate(0, 0.06, 0), RM('#FF9C6B', { pat: 6, patCol: '#FFB98F', patScale: 0.03 }), wx + 0.45, win.y0 - 0.03, WZ + 0.14);
  S(new THREE.SphereGeometry(0.085, 10, 8), RM('#2FCB7A', { pat: 1, patCol: '#FF7EB3', patScale: 0.05 }), wx + 0.45, win.y0 + 0.16, WZ + 0.14);

  // ---- door (cobalt planks, fanlight above), hinged on its right edge, opens inward
  const doorPiv = new THREE.Group(); doorPiv.position.set(door.x1 - 0.02, 0, WZ + 0.02); scene.add(doorPiv);
  const dW = door.x1 - door.x0 - 0.04;
  const doorM = RM('#2F5BFF', { pat: 4, patCol: '#2A50E0', patScale: 0.12 });
  S(box(dW, door.y1 - 0.02, 0.05), doorM, -dW / 2, 0, 0, doorPiv);
  S(new THREE.SphereGeometry(0.035, 10, 8), RM('#FFD234'), -dW + 0.1, 1.02, 0.05, doorPiv);
  const dframe = RM('#FFFFFF');
  for (const sx of [door.x0, door.x1]) S(box(0.06, door.y1 + 0.45, wall + 0.04), dframe, sx, 0, WZ);
  S(box(door.x1 - door.x0 + 0.06, 0.06, wall + 0.04), dframe, (door.x0 + door.x1) / 2, door.y1, WZ);
  const fanM = flat('#BFE4FF', { col2: '#BFE4FF' });
  S(new THREE.CircleGeometry(0.43, 24, 0, Math.PI), RM('#FFFFFF'), (door.x0 + door.x1) / 2, door.y1 + 0.04, WZ + wall / 2 + 0.003);
  const fan = S(new THREE.CircleGeometry(0.37, 24, 0, Math.PI), fanM, (door.x0 + door.x1) / 2, door.y1 + 0.06, WZ + wall / 2 + 0.006); fan.castShadow = false;
  const doorOut = S(new THREE.PlaneGeometry(dW, door.y1), flat('#1C1840', { shadow: false }), (door.x0 + door.x1) / 2, door.y1 / 2, WZ - 0.08); doorOut.castShadow = false;
  // shoes by the door
  for (const [dx, a] of [[0, 0.15], [0.16, -0.1]]) {
    const sh = new THREE.Group(); sh.position.set(1.25 + dx, 0, z0 + 0.45); sh.rotation.y = a; scene.add(sh);
    S(rbox(0.1, 0.07, 0.27, 0.04), RM('#FFFFFF'), 0, 0.005, 0, sh); S(box(0.105, 0.025, 0.2), RM('#FF5A5F'), 0, 0.03, 0.02, sh);
  }

  // ---- bed along the left wall, head at the back
  const bed = new THREE.Group(); bed.position.set(-1.9, 0, -1.03); scene.add(bed);
  S(box(1.3, 0.3, 2.05), RM('#2F5BFF', { pat: 6, patCol: '#5C80FF', patScale: 0.08 }), 0, 0.08, 0, bed);
  for (const [sx, sz] of [[-0.6, -0.97], [0.6, -0.97], [-0.6, 0.97], [0.6, 0.97]]) S(new THREE.CylinderGeometry(0.04, 0.04, 0.1, 8).translate(0, 0.05, 0), RM('#FFD234'), sx, 0, sz, bed);
  S(box(1.32, 0.75, 0.08), RM('#2F5BFF', { pat: 1, patCol: '#FFD234', patScale: 0.1 }), 0, 0.08, -1.04, bed);      // headboard
  S(rbox(1.24, 0.18, 1.98, 0.08), RM('#FFFFFF'), 0, 0.38, 0, bed);                                                      // mattress
  const pillow = S(rbox(0.62, 0.13, 0.38, 0.12), RM('#FFF4DD', { pat: 1, patCol: '#FFE2B8', patScale: 0.05 }), 0, 0.56, -0.72, bed);
  const blanketM = RM('#FF5A5F', { pat: 4, patCol: '#FF7A7E', patScale: 0.14 });
  const blanket = new THREE.Group(); bed.add(blanket);
  S(rbox(1.3, 0.07, 1.45, 0.06), blanketM, 0, 0.55, 0.27, blanket);
  const lump = S(new THREE.CapsuleGeometry(0.21, 1.05, 6, 14).rotateX(Math.PI / 2), blanketM, 0.02, 0.6, 0.22, blanket); lump.scale.set(1.15, 0.62, 1);
  S(rbox(1.3, 0.035, 0.22, 0.03), RM('#FFFFFF'), 0, 0.6, -0.36, blanket);                                               // folded sheet edge
  // his head on the pillow (hair, a turn of the neck): the only part of him we see in bed
  const sleeper = new THREE.Group(); sleeper.position.set(0.02, 0.68, -0.62); bed.add(sleeper);
  S(new THREE.SphereGeometry(0.115, 16, 12), M('#B9774E'), 0, 0, 0, sleeper);
  S(new THREE.SphereGeometry(0.122, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), M('#2B2840'), 0, 0.012, -0.02, sleeper).rotation.x = -1.1;
  const madeBlanket = new THREE.Group(); bed.add(madeBlanket);                                                           // the bed, made (coda)
  S(rbox(1.3, 0.06, 1.55, 0.05), blanketM, 0, 0.55, 0.2, madeBlanket);
  S(rbox(1.3, 0.05, 0.3, 0.04), RM('#FFFFFF'), 0, 0.585, -0.45, madeBlanket);

  // ---- nightstand: phone, alarm clock, lamp
  const ns = new THREE.Group(); ns.position.set(-0.92, 0, -1.78); scene.add(ns);
  S(box(0.5, 0.55, 0.42), RM('#FFD234', { pat: 6, patCol: '#F5C21E', patScale: 0.06 }), 0, 0, 0, ns);
  S(box(0.44, 0.16, 0.02), RM('#FFFFFF'), 0, 0.3, 0.215, ns); S(new THREE.SphereGeometry(0.025, 8, 6), RM('#FF5A5F'), 0, 0.38, 0.235, ns);
  const NS_TOP = 0.55;
  const phone = new THREE.Group(); phone.position.set(0.07, NS_TOP, 0.07); phone.rotation.y = 0.32; ns.add(phone);
  S(rbox(0.078, 0.009, 0.158, 0.012), flat('#25214A'), 0, 0, 0, phone);
  const screen = S(new THREE.PlaneGeometry(0.07, 0.148).rotateX(-Math.PI / 2), flat('#FFFFFF', { map: phoneTex, mapEmit: true, shadow: false }), 0, 0.0095, 0, phone);
  screen.castShadow = false;
  const bedPhone = new THREE.Group(); bedPhone.position.set(0.33, 0.645, -0.42); bedPhone.rotation.set(-0.12, 0.5, 0.05); bed.add(bedPhone);
  S(rbox(0.078, 0.009, 0.158, 0.012), flat('#25214A'), 0, 0, 0, bedPhone);
  S(new THREE.PlaneGeometry(0.07, 0.148).rotateX(-Math.PI / 2), flat('#FFFFFF', { map: phoneTex, mapEmit: true, shadow: false }), 0, 0.0096, 0, bedPhone).castShadow = false;
  bedPhone.visible = false;
  const clock = new THREE.Group(); clock.position.set(-0.13, NS_TOP, -0.06); clock.rotation.y = 0.42; ns.add(clock);
  S(rbox(0.17, 0.095, 0.075, 0.03), RM('#FF7EB3', { pat: 1, patCol: '#FFA5CB', patScale: 0.02 }), 0, 0, 0, clock);
  const cscr = S(new THREE.PlaneGeometry(0.135, 0.062), flat('#FFFFFF', { map: clockTex, mapEmit: true, shadow: false }), 0, 0.048, 0.0385, clock); cscr.castShadow = false;
  for (const sx of [-0.05, 0.05]) S(new THREE.SphereGeometry(0.018, 10, 8), RM('#FFD234'), sx, 0.1, 0, clock);
  const lampG = new THREE.Group(); lampG.position.set(0.15, NS_TOP, -0.12); ns.add(lampG);
  S(new THREE.CylinderGeometry(0.05, 0.065, 0.04, 14), RM('#2F5BFF'), 0, 0.02, 0, lampG); S(new THREE.CylinderGeometry(0.012, 0.012, 0.22, 8).translate(0, 0.11, 0), RM('#FFFFFF'), 0, 0.03, 0, lampG);
  const shadeM = flat('#B9A0FF', { col2: '#B9A0FF', pat: 1, patCol: '#D9CCFF', patScale: 0.03 }); own.push(shadeM);
  const shade = S(new THREE.CylinderGeometry(0.06, 0.1, 0.12, 16, 1, true).translate(0, 0.06, 0), shadeM, 0, 0.22, 0, lampG); shade.material.side = THREE.DoubleSide;
  // shelf above with a book on its stand, and a small plant
  const shelf = new THREE.Group(); shelf.position.set(-0.95, 1.55, z0 + 0.12); scene.add(shelf);
  S(box(0.7, 0.035, 0.22), RM('#FFFFFF'), 0, 0, 0, shelf);
  const stand = new THREE.Group(); stand.position.set(-0.12, 0.035, 0.02); shelf.add(stand);
  for (const s of [-1, 1]) { const b = S(box(0.2, 0.012, 0.16), RM('#D98A4E', { pat: 4, patCol: '#C47A42', patScale: 0.02 }), 0, 0.04, 0, stand); b.rotation.x = s * 0.55; }
  for (const s of [-1, 1]) { const b = S(box(0.17, 0.018, 0.12), RM('#1F9C64', { pat: 1, patCol: '#FFD234', patScale: 0.03 }), 0, 0.075, s * 0.035, stand); b.rotation.x = s * 0.42; }
  S(new THREE.CylinderGeometry(0.045, 0.035, 0.08, 10).translate(0, 0.04, 0), RM('#FFFFFF', { pat: 6, patCol: '#5CC8FF', patScale: 0.02 }), 0.22, 0.035, 0, shelf);
  for (let i = 0; i < 5; i++) { const l = S(new THREE.SphereGeometry(0.035, 8, 6).scale(0.6, 1.6, 0.6), RM('#2FCB7A'), 0.22 + 0.025 * Math.cos(i * 1.3), 0.15, 0.025 * Math.sin(i * 1.3), shelf); l.rotation.z = (i - 2) * 0.35; }

  // ---- counter with a sink and the dripping tap (left wall, front); kettle, mug
  const ct = new THREE.Group(); ct.position.set(-2.22, 0, 1.05); scene.add(ct);
  S(box(0.7, 0.86, 1.1), RM('#5EDFB0', { pat: 6, patCol: '#4CCB9E', patScale: 0.1 }), 0, 0, 0, ct);
  S(box(0.74, 0.04, 1.14), RM('#FFF4DD', { pat: 7, patCol: '#FF7EB3', patScale: 0.06 }), 0, 0.86, 0, ct);
  S(box(0.42, 0.02, 0.46), RM('#E7E2F5'), 0.05, 0.895, -0.18, ct);                           // basin rim
  const puddle = S(new THREE.CircleGeometry(0.12, 24).rotateX(-Math.PI / 2), RM('#8ED8F7'), 0.05, 0.907, -0.18, ct); puddle.castShadow = false;
  const tap = new THREE.Group(); tap.position.set(-0.22, 0.9, -0.18); ct.add(tap);
  S(new THREE.CylinderGeometry(0.022, 0.026, 0.2, 10).translate(0, 0.1, 0), RM('#2F5BFF'), 0, 0, 0, tap);
  const spout = S(new THREE.TorusGeometry(0.09, 0.016, 8, 16, Math.PI * 0.9), RM('#2F5BFF'), 0.09, 0.2, 0, tap); spout.rotation.z = 0.05;
  S(new THREE.CylinderGeometry(0.03, 0.03, 0.03, 10), RM('#FFD234'), 0, 0.2, 0.05, tap).rotation.x = Math.PI / 2;
  const TAP_TIP = V3(-2.22 - 0.22 + 0.18, 0.9 + 0.2 - 0.005, 1.05 - 0.18);
  const dropM = flat('#5CC8FF', { lit: true, shadow: false });
  const drop = S(new THREE.SphereGeometry(0.012, 10, 8), dropM, 0, 0, 0); drop.castShadow = false;
  const ripM = new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, depthWrite: false });
  const rip = S(new THREE.RingGeometry(0.8, 1, 28).rotateX(-Math.PI / 2), ripM, TAP_TIP.x, 0.909, TAP_TIP.z); rip.userData.noOutline = true; rip.castShadow = false;
  const kettle = S(new THREE.SphereGeometry(0.1, 14, 10).scale(1, 0.9, 1), RM('#FF7EB3'), 0.05, 0.98, 0.25, ct);
  S(new THREE.CylinderGeometry(0.035, 0.035, 0.04, 10), RM('#25214A'), 0.05, 1.08, 0.25, ct);
  S(new THREE.CylinderGeometry(0.045, 0.04, 0.1, 12).translate(0, 0.05, 0), RM('#FFD234', { pat: 1, patCol: '#FF5A5F', patScale: 0.02 }), 0.12, 0.88, 0.42, ct);
  // wall clock (analog) above the counter, poster above the bed
  const wc = new THREE.Group(); wc.position.set(x0 + 0.01, 1.95, 1.05); wc.rotation.y = Math.PI / 2; scene.add(wc);
  S(new THREE.CylinderGeometry(0.2, 0.2, 0.04, 28).rotateX(Math.PI / 2), RM('#FFFFFF', { pat: 1, patCol: '#FFD4E6', patScale: 0.04 }), 0, 0, 0.02, wc);
  const hHand = S(box(0.018, 0.11, 0.01), RM('#25214A'), 0, 0, 0.045, wc), mHand = S(box(0.012, 0.16, 0.01), RM('#FF5A5F'), 0, 0, 0.05, wc);
  const poster = canvasTex(256, 320, (g) => {
    g.fillStyle = '#FFF4DD'; g.fillRect(0, 0, 256, 320);
    g.fillStyle = '#FFD234'; g.beginPath(); g.arc(90, 110, 62, 0, 7); g.fill();
    g.fillStyle = '#2F5BFF'; g.beginPath(); g.moveTo(140, 250); g.lineTo(230, 250); g.lineTo(185, 160); g.closePath(); g.fill();
    g.strokeStyle = '#FF5A5F'; g.lineWidth = 12; g.beginPath(); for (let i = 0; i <= 6; i++) g.lineTo(30 + i * 30, 270 + (i % 2 ? -18 : 18)); g.stroke();
    g.fillStyle = '#25214A'; for (let i = 0; i < 18; i++) { g.beginPath(); g.arc(160 + (i % 6) * 14, 40 + Math.floor(i / 6) * 14, 3.5, 0, 7); g.fill(); }
  });
  const pM = flat('#FFFFFF', { map: poster, col2: '#FFFFFF' }); own.push(pM);
  S(box(0.03, 0.8, 0.64), RM('#25214A'), x0 + 0.015, 1.25, -1.0);
  S(new THREE.PlaneGeometry(0.58, 0.74).rotateY(Math.PI / 2), pM, x0 + 0.035, 1.65, -1.0);

  // ---- the prayer mat: rolled in the corner (dusty), then down, squash, spring, unroll toward him
  const matTex = canvasTex(512, 820, (g, W, H) => {
    g.fillStyle = '#2F5BFF'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#FFD234'; g.fillRect(16, 16, W - 32, H - 32); g.fillStyle = '#2F5BFF'; g.fillRect(40, 40, W - 80, H - 80);
    g.strokeStyle = '#FF7EB3'; g.lineWidth = 8; g.beginPath(); for (let i = 0; i <= 26; i++) g.lineTo(28 + i * (W - 56) / 26, (i % 2 ? 22 : 34)); g.stroke();
    g.beginPath(); for (let i = 0; i <= 26; i++) g.lineTo(28 + i * (W - 56) / 26, H - (i % 2 ? 22 : 34)); g.stroke();
    // mihrab arch, pointing to the head of the mat (top = qibla)
    const ax = W / 2, aw = 300, ay0 = 150, ay1 = H - 110;
    g.fillStyle = '#FF5A5F'; g.beginPath(); g.moveTo(ax - aw / 2, ay1); g.lineTo(ax - aw / 2, ay0 + 150); g.quadraticCurveTo(ax - aw / 2, ay0 + 20, ax, ay0 - 30); g.quadraticCurveTo(ax + aw / 2, ay0 + 20, ax + aw / 2, ay0 + 150); g.lineTo(ax + aw / 2, ay1); g.closePath(); g.fill();
    g.fillStyle = '#B9A0FF'; g.beginPath(); g.moveTo(ax - aw / 2 + 34, ay1 - 30); g.lineTo(ax - aw / 2 + 34, ay0 + 160); g.quadraticCurveTo(ax - aw / 2 + 34, ay0 + 60, ax, ay0 + 16); g.quadraticCurveTo(ax + aw / 2 - 34, ay0 + 60, ax + aw / 2 - 34, ay0 + 160); g.lineTo(ax + aw / 2 - 34, ay1 - 30); g.closePath(); g.fill();
    g.fillStyle = '#FFFFFF'; for (let y = ay0 + 200; y < ay1 - 40; y += 46) for (let x = ax - aw / 2 + 62; x < ax + aw / 2 - 40; x += 46) { g.beginPath(); g.arc(x + ((y / 46) % 2) * 23, y, 7, 0, 7); g.fill(); }
    g.fillStyle = '#FFD234'; g.beginPath(); g.arc(ax, ay0 + 120, 26, 0, 7); g.fill();
    g.fillStyle = '#5EDFB0'; for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(ax + sx * 205, 300); g.lineTo(ax + sx * 230, 340); g.lineTo(ax + sx * 205, 380); g.lineTo(ax + sx * 180, 340); g.closePath(); g.fill(); }
  });
  const MAT_W = 0.72, MAT_L = 1.18;
  const matFlatM = flat('#FFFFFF', { map: matTex, col2: '#FFFFFF' }); own.push(matFlatM);
  const matGeo = new THREE.PlaneGeometry(MAT_W, MAT_L).rotateX(-Math.PI / 2);
  const matG = new THREE.Group(); matG.position.copy(MAT_C); matG.rotation.y = QIBLA_YAW; scene.add(matG);
  const matFlat = S(matGeo, matFlatM, 0, 0.012, 0, matG); matFlat.castShadow = false;
  const fringes = [-1, 1].map((sz) => { const fr = S(box(MAT_W, 0.006, 0.05), RM('#FFFFFF', { pat: 4, patCol: '#E9E4F7', patScale: 0.02 }), 0, 0.012, sz * (MAT_L / 2 + 0.025), matG); fr.castShadow = false; return fr; });
  const backTex = canvasTex(256, 256); const drawBack = (dust) => {
    const g = backTex.userData.g; g.fillStyle = '#FFF1D6'; g.fillRect(0, 0, 256, 256);
    g.fillStyle = '#2F5BFF'; g.fillRect(0, 0, 256, 18); g.fillRect(0, 238, 256, 18);
    g.strokeStyle = '#FFD234'; g.lineWidth = 6; for (let y = 50; y < 230; y += 40) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); }
    const rr2 = (n) => hash(n * 7.13);
    g.fillStyle = 'rgba(150,140,170,0.9)'; for (let i = 0; i < Math.round(dust * 420); i++) { g.beginPath(); g.arc(rr2(i) * 256, rr2(i + 500) * 256, 1.5 + rr2(i + 900) * 3.2, 0, 7); g.fill(); }
    g.fillStyle = 'rgba(205,198,220,0.85)'; for (let i = 0; i < Math.round(dust * 160); i++) { g.beginPath(); g.ellipse(rr2(i + 70) * 256, rr2(i + 300) * 256, 5 + rr2(i) * 9, 2 + rr2(i + 40) * 3, rr2(i + 11) * 3, 0, 7); g.fill(); }
    backTex.needsUpdate = true;
  };
  drawBack(0.2); let lastDust = 0.2;
  const rollM = flat('#FFFFFF', { map: backTex, col2: '#FFFFFF' }); own.push(rollM);
  const roll = new THREE.Group(); scene.add(roll);
  const rollMesh = S(new THREE.CylinderGeometry(1, 1, MAT_W, 24, 1).rotateZ(Math.PI / 2), rollM, 0, 0, 0, roll);
  const rollEnds = [-1, 1].map((s) => S(new THREE.CircleGeometry(1, 24).rotateY(s * Math.PI / 2), RM('#2F5BFF', { pat: 3, patCol: '#FFD234', patScale: 0.012 }), s * (MAT_W / 2 + 0.001), 0, 0, roll));
  const CORNER = V3(1.12, 0, z0 + 0.12);
  // dust burst particles + motes in the lamp stripe
  const dustM = flat('#D6CFE6', { lit: true, shadow: false });
  const DUST = Array.from({ length: 70 }, (_, i) => { const m = S(new THREE.IcosahedronGeometry(0.008 + hash(i) * 0.01, 0), dustM, 0, 0, 0); m.castShadow = false; m.userData.noOutline = true; return { m, a: hash(i + 3) * 6.28, v: 0.3 + hash(i + 9) * 0.9, up: 0.2 + hash(i + 17) * 0.8, ph: hash(i + 23) }; });
  const stripe = S(new THREE.PlaneGeometry(0.5, 1.6).rotateX(-Math.PI / 2), flat('#FFE3A3', { lit: true, shadow: false }), 1.05, 0.013, -1.2); stripe.rotation.y = 0.5; stripe.castShadow = false; stripe.userData.noOutline = true;

  // ---- the man
  const man = buildMan(scene);
  man.root.visible = false;

  const MATS = own;
  const base = new Map(MATS.map((m) => [m, m.uniforms.uCol.value.clone()]));
  const basePat = new Map(MATS.map((m) => [m, m.uniforms.uPatCol.value.clone()]));

  // state: { drain 0..1, wave {x,z,r} | null, tod, view{}, phone{}, clock, bed: 'sleep'|'turn'|'phone'|'made'|'empty', turn,
  //          door 0..1, mat {mode:'rolled'|'drop'|'flat', u}, dust 0..1, man {pose, x, z, yaw} | null, dripPh, lamp, stripe }
  function update(st, t) {
    // colour: drained (and the wave from the mat restoring it)
    const k = st.drain || 0;
    for (const m of MATS) {
      drainInto(m.uniforms.uCol.value, '#' + base.get(m).getHexString(), k);
      drainInto(m.uniforms.uPatCol.value, '#' + basePat.get(m).getHexString(), k);
      m.uniforms.uCol2.value.copy(base.get(m)); m.uniforms.uPatCol2.value.copy(basePat.get(m)); m.uniforms.uHasC2.value = 1;
    }
    drawView(view, { tod: st.tod || 'night', sun: st.sun, moon: st.moon, moonX: st.moonX, moonY: st.moonY, minaretLit: st.minaretLit, flow: Math.floor(t * 6) / 6 });
    // bed states
    const bs = st.bed || 'sleep';
    blanket.visible = bs !== 'made'; madeBlanket.visible = bs === 'made';
    sleeper.visible = bs === 'sleep' || bs === 'turn' || bs === 'phone';
    lump.visible = blanket.visible && bs !== 'empty';
    const turn = st.turn || 0;   // turning over: the lump squashes and rolls, the head turns
    lump.rotation.set(0, 0, 0.35 * Math.sin(Math.PI * turn)); lump.scale.set(1.15 + 0.12 * Math.sin(Math.PI * turn), 0.62 - 0.08 * Math.sin(Math.PI * turn), 1);
    sleeper.rotation.set(0, (st.headYaw ?? 0.4) + lerp(0, -1.2, sm(turn)), 0.2);
    // phone + clock (the phone is either on the nightstand or in bed with him)
    bedPhone.visible = !!st.phoneOnBed; phone.visible = !st.phoneOnBed;
    phone.position.x = 0.07 + (st.buzz ? 0.0016 * Math.sin(t * 190) : 0); phone.rotation.y = 0.32 + (st.buzz ? 0.03 * Math.sin(t * 150) : 0);
    phone.position.y = NS_TOP + (st.buzz ? 0.0012 * Math.abs(Math.sin(t * 95)) : 0);
    // clock buzz squash
    const cb = st.clockBuzz ? 0.06 * Math.abs(Math.sin(t * 40)) : 0; clock.scale.set(1 + cb, 1 - cb, 1 + cb);
    // door
    doorPiv.rotation.y = -1.35 * (st.door || 0); doorOut.visible = (st.door || 0) > 0.01;
    // tap drip: a drop grows at the spout, falls, rings the basin (period 1 s)
    const dp = st.dripPh ?? ((t * 1.0) % 1);
    if (dp < 0.7) { const s = 0.4 + 0.8 * dp; drop.position.set(TAP_TIP.x, TAP_TIP.y - 0.006 * s, TAP_TIP.z); drop.scale.set(s, s * (1 + 0.6 * dp), s); }
    else { const f = (dp - 0.7) / 0.3; drop.position.set(TAP_TIP.x, TAP_TIP.y - 0.01 - f * f * (TAP_TIP.y - 0.92), TAP_TIP.z); drop.scale.set(0.9, 1.5, 0.9); }
    drop.visible = dp < 0.98;
    const rp = (dp + 0.0) % 1; rip.scale.setScalar(0.004 + 0.06 * rp); ripM.opacity = 0.9 * (1 - rp) * (dp < 0.3 ? 1 : 0.6);
    // wall clock hands
    const [hh, mm] = (st.wallTime || '05:12').split(':').map(Number);
    mHand.rotation.z = -mm / 60 * Math.PI * 2; hHand.rotation.z = -((hh % 12) + mm / 60) / 12 * Math.PI * 2;
    // the mat
    const dust = st.dust ?? 0.3;
    if (Math.abs(dust - lastDust) > 0.02) { drawBack(dust); lastDust = dust; }
    const mm2 = st.mat || { mode: 'rolled' };
    const R0 = 0.075;
    let unroll = 0;
    if (mm2.mode === 'rolled') {
      roll.visible = true; matFlat.visible = false;
      roll.position.set(CORNER.x, MAT_W / 2 * Math.cos(0.18) + 0.0, CORNER.z + 0.02); roll.rotation.set(0, 0, Math.PI / 2 - 0.18);
      rollMesh.scale.set(1, R0, R0); rollEnds.forEach((e) => e.scale.set(R0, R0, R0));
    } else {
      // drop: from the corner to the head of the mat (0–0.35), squash (0.35–0.5), spring, unroll (0.55–1)
      const u = mm2.u ?? 1;
      const head = V3(MAT_C.x + Math.sin(QIBLA_YAW) * -MAT_L / 2, 0, MAT_C.z - Math.cos(QIBLA_YAW) * MAT_L / 2);
      const fall = io(seg(u, 0, 0.32));
      const p = V3(lerp(CORNER.x, head.x, fall), lerp(MAT_W / 2 + 0.05, R0, fall) + 0.18 * Math.sin(Math.PI * fall), lerp(CORNER.z + 0.02, head.z, fall));
      const sq = seg(u, 0.32, 0.55);
      const squash = sq > 0 && sq < 1 ? 0.42 * Math.exp(-5 * sq) * Math.cos(sq * 14) : 0;
      unroll = sm(seg(u, 0.55, 1));
      const rad = R0 * Math.sqrt(Math.max(1 - unroll, 0.02));
      const along = unroll * MAT_L;
      const dir = V3(Math.sin(QIBLA_YAW), 0, Math.cos(QIBLA_YAW));
      roll.position.set(p.x + dir.x * along, rad * (1 - squash) + 0.003, p.z + dir.z * along);
      roll.rotation.set(0, QIBLA_YAW, lerp(Math.PI / 2 - 0.18, 0, fall));
      roll.rotateX(along / (R0 * 0.6));
      rollMesh.scale.set(1, rad * (1 - squash), rad * (1 + squash * 0.8)); rollEnds.forEach((e) => e.scale.set(rad, rad * (1 - squash), rad));
      roll.visible = unroll < 0.985;
      matFlat.visible = unroll > 0.01;
      // the revealed part of the mat: from its head to `along`
      const pos = matGeo.attributes.position, uv = matGeo.attributes.uv;
      for (let i = 0; i < pos.count; i++) {
        const front = i >= 2;             // PlaneGeometry: vertices 2, 3 are the v = 0 row → the +z (front) end
        pos.setZ(i, front ? -MAT_L / 2 + Math.max(along, 0.001) : -MAT_L / 2);
        uv.setY(i, front ? 1 - Math.max(unroll, 0.001) : 1);
      }
      pos.needsUpdate = true; uv.needsUpdate = true;
      // dust bursts off in a ring at the squash
      const bt = seg(u, 0.34, 0.95);
      DUST.forEach((d, i) => {
        const r = 0.05 + d.v * 0.6 * eoQ(bt), y = 0.02 + d.up * 0.25 * Math.sin(Math.PI * Math.min(bt * 1.2, 1));
        d.m.position.set(head.x + Math.cos(d.a) * r, y, head.z + Math.sin(d.a) * r * 0.8);
        d.m.visible = bt > 0 && bt < 1 && hash(i + 1) < dust + 0.15; d.m.scale.setScalar(1 - bt * 0.7);
      });
    }
    fringes[0].visible = mm2.mode !== 'rolled' && unroll > 0.02; fringes[1].visible = mm2.mode === 'flat' || unroll > 0.97;
    if (mm2.mode === 'flat') { roll.visible = false; matFlat.visible = true; fringes[0].visible = fringes[1].visible = true;
      const pos = matGeo.attributes.position, uv = matGeo.attributes.uv;
      for (let i = 0; i < pos.count; i++) { const front = i >= 2; pos.setZ(i, front ? MAT_L / 2 : -MAT_L / 2); uv.setY(i, front ? 0 : 1); }
      pos.needsUpdate = true; uv.needsUpdate = true; }
    if (mm2.mode !== 'drop') DUST.forEach((d, i) => {   // motes drifting in the lamp stripe
      const on = st.motes; d.m.visible = !!on && i < 40;
      if (on) { const u = (t * 0.05 + d.ph) % 1; d.m.position.set(0.9 + 0.5 * Math.sin(d.a + t * 0.2), 0.2 + 1.5 * u, -1.5 + 0.4 * Math.cos(d.a * 2 + t * 0.15)); d.m.scale.setScalar(0.8); }
    });
    stripe.visible = !!st.stripe;
    // nightstand lamp
    shadeM.uniforms.uEmit.value = st.lamp ? 1 : 0; if (st.lamp) shadeM.uniforms.uCol.value.set('#FFD36E');
    // the man
    if (st.man) {
      man.root.visible = true; man.kufi.visible = !!st.man.kufi;
      man.root.position.set(st.man.x, st.man.y || 0, st.man.z); man.root.rotation.set(0, st.man.yaw ?? Math.PI + QIBLA_YAW, 0);
      applyPose(man, st.man.pose);
    } else man.root.visible = false;
  }
  const eoQ = (x) => 1 - Math.pow(1 - c01(x), 3);
  const P = {   // anchor points for cameras
    phone: () => phone.getWorldPosition(V3(0, 0, 0)), clock: () => clock.getWorldPosition(V3(0, 0, 0)), bedPhone: () => bedPhone.getWorldPosition(V3(0, 0, 0)),
    tap: TAP_TIP, corner: CORNER, mat: MAT_C, win: V3(wx, (win.y0 + win.y1) / 2, WZ), door: V3((door.x0 + door.x1) / 2, 1, WZ),
  };
  return { scene, update, P, man, MAT_L, MAT_W };
}
