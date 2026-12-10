// Every screen in the film is a canvas texture redrawn when its state changes: the phone, the laptop, the alarm clock,
// the painted views through windows. Flat Memphis UI: rounded pills, dots, one typeface (Inter Tight), no gradients.
import { canvasTex, rrect } from './lib.js';

const F = (w, px) => `${w} ${px}px IT, AR, sans-serif`;
const INK = '#25214A';

// ---------- Phone (portrait 540 × 1080 canvas, the screen of the phone mesh) ----------
export const phoneTex = canvasTex(540, 1080);
let phoneKey = '';
export function drawPhone(s) {
  const key = JSON.stringify(s); if (key === phoneKey) return; phoneKey = key;
  const g = phoneTex.userData.g, W = 540, H = 1080;
  g.save(); g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  const bg = s.bg || '#2C2752';
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  const status = (light) => {
    g.fillStyle = light ? '#FFFFFF' : INK; g.font = F(600, 30); g.textAlign = 'left'; g.fillText(s.clock || '05:12', 44, 66);
    g.textAlign = 'right';
    const pct = s.battery ?? 62; const bx = W - 120, by = 42;
    g.strokeStyle = light ? '#FFFFFF' : INK; g.lineWidth = 4; rrect(g, bx, by, 66, 30, 8); g.stroke();
    g.fillStyle = pct <= 5 ? '#FF5A5F' : light ? '#FFFFFF' : INK; g.fillRect(bx + 6, by + 6, Math.max(3, 54 * pct / 100), 18);
    g.fillRect(bx + 68, by + 10, 6, 10); g.textAlign = 'center';
  };
  const pill = (x, y, w, h, fill, text, tc, size = 34) => { g.fillStyle = fill; rrect(g, x - w / 2, y - h / 2, w, h, h / 2); g.fill(); g.fillStyle = tc; g.font = F(600, size); g.fillText(text, x, y + size * 0.36); };
  switch (s.mode) {
    case 'alarm': {   // the Fajr alarm: big time, label, snooze / stop
      status(true);
      g.fillStyle = '#FFD234'; g.beginPath(); g.arc(W / 2, 300, 120 + (s.pulse || 0) * 26, 0, 7); g.fill();
      g.fillStyle = '#2C2752'; g.beginPath(); g.arc(W / 2 + 46, 270, 104, 0, 7); g.fill();     // crescent
      g.fillStyle = '#FFFFFF'; g.font = F(600, 150); g.fillText(s.time || '05:12', W / 2, 600);
      g.fillStyle = '#B9A0FF'; g.font = F(500, 40); g.fillText(s.label || 'Fajr', W / 2, 670);
      if (s.sub) { g.fillStyle = '#8D86C0'; g.font = F(400, 30); g.fillText(s.sub, W / 2, 720); }
      pill(W / 2, 850, 380, 104, s.tap === 'snooze' ? '#FFFFFF' : '#FFD234', 'Snooze', INK, 40);
      g.fillStyle = '#8D86C0'; g.font = F(500, 32); g.fillText('Stop', W / 2, 970);
      break;
    }
    case 'snoozed': {
      status(true);
      g.fillStyle = '#B9A0FF'; g.font = F(500, 40); g.fillText('Snoozed', W / 2, 380);
      g.fillStyle = '#FFFFFF'; g.font = F(600, 150); g.fillText(s.time, W / 2, 560);
      g.fillStyle = '#8D86C0'; g.font = F(400, 32); g.fillText(s.sub || 'Fajr alarm', W / 2, 630);
      break;
    }
    case 'sunrise': {
      g.fillStyle = '#FFE9A8'; g.fillRect(0, 0, W, H); status(false);
      g.fillStyle = '#FF9C6B'; g.beginPath(); g.arc(W / 2, 620, 170, Math.PI, 0); g.fill();
      g.fillStyle = '#FFD234'; g.fillRect(0, 620, W, 12);
      g.fillStyle = INK; g.font = F(600, 120); g.fillText(s.time || '05:43', W / 2, 360);
      g.font = F(500, 42); g.fillText('Sunrise', W / 2, 760);
      g.fillStyle = '#8D6E9E'; g.font = F(400, 30); g.fillText('Fajr ended', W / 2, 812);
      break;
    }
    case 'note': {    // his own words, typed into a chat to himself
      g.fillStyle = s.light ? '#FFF7E6' : '#2C2752'; g.fillRect(0, 0, W, H); status(!s.light);
      g.fillStyle = s.light ? '#8D86C0' : '#8D86C0'; g.font = F(500, 30); g.fillText('Notes to self', W / 2, 150);
      const txt = s.text.slice(0, Math.round(s.text.length * (s.typed ?? 1)));
      let fs = 44; g.font = F(600, fs); while (g.measureText(s.text).width > W - 150 && fs > 26) { fs -= 2; g.font = F(600, fs); } const tw = Math.max(g.measureText(s.text).width, 120);
      const bw = Math.min(tw + 70, W - 60), bx = W - 40 - bw, by = 520;
      g.fillStyle = s.bubble || '#FF5A5F'; rrect(g, bx, by, bw, 100, 50); g.fill();
      g.fillStyle = '#FFFFFF'; g.textAlign = 'left'; g.fillText(txt, bx + 35, by + 50 + fs * 0.36); g.textAlign = 'center';
      if (s.old) { g.fillStyle = '#4A4468'; rrect(g, 40, 330, 330, 86, 43); g.fill(); g.fillStyle = '#B9A0FF'; g.font = F(500, 34); g.textAlign = 'left'; g.fillText(s.old, 72, 386); g.textAlign = 'center'; }
      g.fillStyle = s.light ? '#E8DDF6' : '#3B3466'; rrect(g, 30, 940, W - 60, 90, 45); g.fill();
      break;
    }
    case 'banner': {  // a prayer-time notification sliding away
      g.fillStyle = s.bgc || '#5CC8FF'; g.fillRect(0, 0, W, H); status(false);
      g.fillStyle = 'rgba(255,255,255,0.35)'; for (let y = 0; y < H; y += 60) for (let x = (y / 60) % 2 * 30; x < W; x += 60) { g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); }
      const dx = (s.swipe || 0) * 620;
      g.fillStyle = '#FFFFFF'; rrect(g, 30 + dx, 200, W - 60, 170, 34); g.fill();
      g.fillStyle = '#FFD234'; g.beginPath(); g.arc(100 + dx, 285, 36, 0, 7); g.fill();
      g.fillStyle = INK; g.textAlign = 'left'; g.font = F(600, 38); g.fillText(s.title, 160 + dx, 270);
      g.fillStyle = '#8D86C0'; g.font = F(400, 30); g.fillText(s.text, 160 + dx, 320); g.textAlign = 'center';
      g.fillStyle = INK; g.font = F(600, 110); g.fillText(s.clock || '12:52', W / 2, 640);
      break;
    }
    case 'game': {    // a falling-shapes puzzle, then "one more game?"
      g.fillStyle = '#FFF1D6'; g.fillRect(0, 0, W, H); status(false);
      const cols = ['#FF5A5F', '#FFD234', '#5CC8FF', '#5EDFB0', '#B9A0FF', '#FF7EB3'];
      for (let r = 0; r < 9; r++) for (let c = 0; c < 6; c++) {
        const k = (r * 7 + c * 3 + (s.seed || 0)) % 6, x = 50 + c * 74, y = 330 + r * 74 + ((r === 0) ? (s.fall || 0) * 40 : 0);
        if ((r + c + (s.seed || 0)) % 5 === 0 && r < 3) continue;
        g.fillStyle = cols[k]; if (k % 3 === 0) { g.beginPath(); g.arc(x + 32, y + 32, 30, 0, 7); g.fill(); } else if (k % 3 === 1) { rrect(g, x + 2, y + 2, 60, 60, 12); g.fill(); } else { g.beginPath(); g.moveTo(x + 32, y + 2); g.lineTo(x + 62, y + 62); g.lineTo(x + 2, y + 62); g.closePath(); g.fill(); }
      }
      g.fillStyle = INK; g.font = F(600, 44); g.fillText('Level ' + (s.level || 41), W / 2, 200);
      if (s.over) {
        g.fillStyle = 'rgba(37,33,74,0.82)'; g.fillRect(0, 0, W, H);
        g.fillStyle = '#FFFFFF'; g.font = F(600, 54); g.fillText('one more game?', W / 2, 520);
        pill(W / 2, 650, 300, 104, s.tap ? '#FFFFFF' : '#FFD234', 'PLAY', INK, 44);
      }
      break;
    }
    case 'nav': {     // car mount: the route home
      g.fillStyle = '#E8F7EF'; g.fillRect(0, 0, W, H); status(false);
      g.strokeStyle = '#FFFFFF'; g.lineWidth = 40; g.lineCap = 'round';
      g.beginPath(); g.moveTo(-20, 860); g.lineTo(200, 700); g.lineTo(220, 380); g.lineTo(560, 260); g.stroke();
      g.strokeStyle = '#2F5BFF'; g.lineWidth = 18; g.beginPath(); g.moveTo(200, 700); g.lineTo(220, 380); g.lineTo(560, 260); g.stroke();
      g.strokeStyle = '#FF5A5F'; g.lineWidth = 18; g.beginPath(); g.moveTo(-20, 860); g.lineTo(200, 700); g.stroke();
      g.fillStyle = '#5CC8FF'; g.fillRect(0, 520, W, 50);
      g.fillStyle = '#FFFFFF'; rrect(g, 30, 880, W - 60, 160, 32); g.fill();
      g.fillStyle = INK; g.textAlign = 'left'; g.font = F(600, 44); g.fillText(s.text || 'when I get home', 70, 950);
      g.fillStyle = '#FF5A5F'; g.font = F(500, 32); g.fillText(s.eta || 'arrive 20:39 · heavy traffic', 70, 1002); g.textAlign = 'center';
      break;
    }
    case 'battery': {
      g.fillStyle = '#16132E'; g.fillRect(0, 0, W, H);
      const p = s.battery;
      g.strokeStyle = '#FFFFFF'; g.lineWidth = 12; rrect(g, 150, 380, 240, 400, 30); g.stroke(); g.fillStyle = '#FFFFFF'; rrect(g, 225, 340, 90, 44, 12); g.fill();
      g.fillStyle = p <= 1 ? '#FF5A5F' : '#FFD234'; const hh = Math.max(10, 370 * p / 100); g.fillRect(165, 765 - hh, 210, hh);
      g.fillStyle = '#FFFFFF'; g.font = F(600, 64); g.fillText(p + '%', W / 2, 900);
      break;
    }
    case 'dark': { g.fillStyle = '#100E22'; g.fillRect(0, 0, W, H); break; }
    case 'lock': {
      g.fillStyle = s.bg || '#2C2752'; g.fillRect(0, 0, W, H); status(true);
      g.fillStyle = '#FFFFFF'; g.font = F(600, 150); g.fillText(s.time, W / 2, 420);
      g.fillStyle = '#B9A0FF'; g.font = F(400, 36); g.fillText(s.sub || '', W / 2, 480);
      break;
    }
  }
  g.restore();
  phoneTex.needsUpdate = true;
}

// ---------- Alarm clock digits (wide 512 × 256) ----------
export const clockTex = canvasTex(512, 256);
let clockKey = '';
export function drawClock(time, colonOn = true, night = true) {
  const key = time + colonOn + night; if (key === clockKey) return; clockKey = key;
  const g = clockTex.userData.g;
  g.fillStyle = night ? '#1E1A3A' : '#3A3366'; g.fillRect(0, 0, 512, 256);
  g.fillStyle = night ? '#FF6F61' : '#FF9C8F'; g.font = F(600, 170); g.textAlign = 'center'; g.textBaseline = 'middle';
  const [h, m] = time.split(':');
  g.fillText(h, 140, 136); g.fillText(m, 372, 136);
  if (colonOn) { g.beginPath(); g.arc(256, 96, 13, 0, 7); g.arc(256, 176, 13, 0, 7); g.fill(); }
  clockTex.needsUpdate = true;
}

// ---------- Laptop (1024 × 640) ----------
export const laptopTex = canvasTex(1024, 640);
let lapKey = '';
export function drawLaptop(s) {
  const key = JSON.stringify(s); if (key === lapKey) return; lapKey = key;
  const g = laptopTex.userData.g, W = 1024, H = 640;
  g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#E8E2F7'; g.fillRect(0, 0, 250, H);
  g.fillStyle = '#2F5BFF'; rrect(g, 24, 24, 200, 54, 27); g.fill(); g.fillStyle = '#FFFFFF'; g.font = F(600, 26); g.textAlign = 'center'; g.fillText('Compose', 124, 60);
  g.textAlign = 'left';
  for (let i = 0; i < 6; i++) { g.fillStyle = i === 0 ? '#FFD234' : '#CFC6EA'; rrect(g, 30, 110 + i * 56, 180, 30, 15); g.fill(); }
  g.fillStyle = INK; g.font = F(600, 34); g.fillText(s.subject || 'Q3 report — final', 290, 80);
  for (let i = 0; i < 9; i++) { g.fillStyle = '#DAD3EE'; rrect(g, 290, 130 + i * 44, 640 - (i * 53) % 240, 18, 9); g.fill(); }
  g.fillStyle = '#FF5A5F'; g.fillRect(290 + (s.cursor || 0) * 300, 130 + 8 * 44, 4, 24);
  if (s.banner) {
    const dx = (s.swipe || 0) * 460;
    g.fillStyle = INK; rrect(g, 630 + dx, 24, 370, 110, 22); g.fill();
    g.fillStyle = '#FFD234'; g.beginPath(); g.arc(682 + dx, 79, 24, 0, 7); g.fill();
    g.fillStyle = '#FFFFFF'; g.font = F(600, 28); g.fillText(s.banner, 722 + dx, 72);
    g.fillStyle = '#B9A0FF'; g.font = F(400, 22); g.fillText(s.bannerSub || 'time to pray', 722 + dx, 106);
  }
  laptopTex.needsUpdate = true;
}

// ---------- Painted window views (512 × 512), redrawn per state ----------
// kind: 'room' (his window: river, minaret, hills), 'office' (city, minaret far away)
export function makeView(kind) {
  const t = canvasTex(512, 512); t.userData.key = ''; t.userData.kind = kind; return t;
}
const SKY = { night: ['#211D45', '#2C2752'], predawn: ['#2E2A5E', '#8A5E9E'], dawn: ['#B6A6E8', '#FFC8A8'], morning: ['#9FDBFF', '#D8F2FF'], noon: ['#7FCBFF', '#BDE8FF'], afternoon: ['#9ED5FF', '#FFE6B8'], dusk: ['#7D5FB8', '#FF9E7A'], evening: ['#3A3170', '#6E4F9A'] };
export function drawView(t, s) {
  const key = JSON.stringify(s); if (key === t.userData.key) return; t.userData.key = key;
  const g = t.userData.g, W = 512, H = 512;
  const [top, low] = SKY[s.tod] || SKY.night;
  g.fillStyle = top; g.fillRect(0, 0, W, H);
  g.fillStyle = low; g.fillRect(0, H * 0.42, W, H * 0.2);           // a flat band of light near the horizon
  const night = ['night', 'predawn', 'evening'].includes(s.tod);
  if (night) { g.fillStyle = 'rgba(255,255,255,0.8)'; for (let i = 0; i < 26; i++) { const x = (i * 97) % W, y = (i * 53) % (H * 0.4); g.beginPath(); g.arc(x, y, i % 3 ? 2 : 3.5, 0, 7); g.fill(); } }
  if (s.moon) {   // crescent: the last sliver of a battery, in the sky
    g.fillStyle = '#FFE38A'; g.beginPath(); g.arc(s.moonX ?? 360, s.moonY ?? 120, 46, 0, 7); g.fill();
    g.fillStyle = top; g.beginPath(); g.arc((s.moonX ?? 360) + 22, (s.moonY ?? 120) - 10, 42, 0, 7); g.fill();
  }
  if (s.sun !== undefined) {   // sun disc: 0 = below the hills, 1 = clear of them
    const y = H * 0.62 + 70 - s.sun * 140;
    g.fillStyle = '#FFD234'; g.beginPath(); g.arc(W * 0.5, y, 52, 0, 7); g.fill();
  }
  // hills
  g.fillStyle = night ? '#3B3470' : s.tod === 'dawn' ? '#C9A6E0' : '#A8E6C2';
  g.beginPath(); g.moveTo(0, H * 0.62); for (let x = 0; x <= W; x += 16) g.lineTo(x, H * 0.62 - 26 * Math.sin(x / 70) - 14 * Math.sin(x / 23)); g.lineTo(W, H); g.lineTo(0, H); g.fill();
  if (kind(t) === 'room') {
    // the minaret across the river
    const mc = night ? '#4C4384' : '#B9A0FF', mx = 150;
    g.fillStyle = mc; g.fillRect(mx - 16, H * 0.3, 32, H * 0.42); g.fillRect(mx - 24, H * 0.36, 48, 12);
    g.beginPath(); g.arc(mx, H * 0.3, 16, Math.PI, 0); g.fill();
    g.fillStyle = s.minaretLit ? '#FFD36E' : mc; g.fillRect(mx - 7, H * 0.32, 14, 20);
    // dome
    g.fillStyle = night ? '#55498F' : '#FFD234'; g.beginPath(); g.arc(mx + 90, H * 0.66, 52, Math.PI, 0); g.fill();
    // river
    g.fillStyle = night ? '#2F3C7A' : '#72C9F3'; g.fillRect(0, H * 0.72, W, H * 0.16);
    g.strokeStyle = night ? 'rgba(255,227,138,0.85)' : '#FFFFFF'; g.lineWidth = 4;
    for (let i = 0; i < 6; i++) { const x = (i * 83 + (s.flow || 0) * 40) % W, y = H * 0.76 + (i % 3) * 18; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 10, y - 8, x + 20, y); g.quadraticCurveTo(x + 30, y + 8, x + 40, y); g.stroke(); }
    g.fillStyle = night ? '#2A2650' : '#FFF4DD'; g.fillRect(0, H * 0.88, W, H * 0.12);
  } else {
    // office: city blocks and a far minaret
    const bc = night ? '#3B3470' : '#C9C0F0';
    for (let i = 0; i < 9; i++) { const x = i * 60 - 10, h = 90 + ((i * 37) % 120); g.fillStyle = i % 2 ? bc : (night ? '#463E80' : '#E0D8FF'); g.fillRect(x, H * 0.62 - h, 52, h + 60); }
    const mx = 380; g.fillStyle = night ? '#4C4384' : '#9F86F0'; g.fillRect(mx - 9, H * 0.2, 18, H * 0.45); g.fillRect(mx - 14, H * 0.26, 28, 8);
    g.beginPath(); g.arc(mx, H * 0.2, 9, Math.PI, 0); g.fill();
    g.fillStyle = '#FFD234'; g.beginPath(); g.arc(mx + 40, H * 0.6, 28, Math.PI, 0); g.fill();
    if (s.ring) {   // the call reaches the office as a widening ring from the far minaret
      g.strokeStyle = 'rgba(255,243,176,0.95)'; g.lineWidth = 10; g.beginPath(); g.ellipse(mx, H * 0.6, 30 + s.ring * 260, 10 + s.ring * 80, 0, 0, 7); g.stroke();
    }
  }
  t.needsUpdate = true;
}
const kind = (t) => t.userData.kind;
