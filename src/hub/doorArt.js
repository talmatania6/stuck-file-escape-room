import * as THREE from 'three';

// Door faces for the hub. Each door carries its layer number and English name as
// part of the door itself, plus a line-drawn motif hinting at what the layer does.

export const LAYERS = [
  { n: 1, en: 'PHYSICAL', accent: '#F08A24' },
  { n: 2, en: 'DATA LINK', accent: '#6FA8DC' },
  { n: 3, en: 'NETWORK', accent: '#3FC48F' },
  { n: 4, en: 'TRANSPORT', accent: '#F2763A' },
  { n: 5, en: 'SESSION', accent: '#E0975A' },
  { n: 6, en: 'PRESENTATION', accent: '#9B7BFF' },
  { n: 7, en: 'APPLICATION', accent: '#F2C14E' },
];

function motif(g, n, x, y, w, h, color) {
  g.save();
  g.strokeStyle = color;
  g.fillStyle = color;
  g.lineWidth = 5;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  const cx = x + w / 2, cy = y + h / 2;
  if (n === 1) {
    // plug + square-wave signal
    g.strokeRect(cx - 40, y + 20, 80, 70);
    g.beginPath(); g.moveTo(cx - 18, y + 20); g.lineTo(cx - 18, y - 6); g.moveTo(cx + 18, y + 20); g.lineTo(cx + 18, y - 6); g.stroke();
    g.beginPath(); g.moveTo(cx, y + 90); g.bezierCurveTo(cx, y + 140, cx - 120, y + 120, cx - 140, y + 170); g.stroke();
    g.beginPath();
    let px = x + 20; const base = y + 260, top = y + 200;
    g.moveTo(px, base);
    [1, 0, 1, 1, 0, 0, 1, 0].forEach((b) => {
      const len = b ? 52 : 20;
      g.lineTo(px, top); g.lineTo(px + len, top); g.lineTo(px + len, base); px += len + 14; g.lineTo(px, base);
    });
    g.stroke();
  } else if (n === 2) {
    // a chain of frames: header | payload | trailer, and a MAC address
    for (let i = 0; i < 3; i++) {
      const fy = y + 20 + i * 78;
      g.globalAlpha = 1 - i * 0.25;
      g.strokeRect(x + 30, fy, w - 60, 56);
      g.beginPath(); g.moveTo(x + 120, fy); g.lineTo(x + 120, fy + 56); g.moveTo(x + w - 110, fy); g.lineTo(x + w - 110, fy + 56); g.stroke();
    }
    g.globalAlpha = 1;
    g.font = '500 30px "Courier New", monospace';
    g.textAlign = 'center';
    g.fillText('F0:18:98:4D:7A:02', cx, y + 285);
  } else if (n === 3) {
    // nodes and routes
    const pts = [[x + 50, y + 60], [x + 170, y + 30], [x + 300, y + 90], [x + 110, y + 180], [x + 250, y + 220], [x + 380, y + 170]];
    const links = [[0, 1], [1, 2], [0, 3], [3, 4], [4, 5], [2, 5], [1, 4]];
    g.lineWidth = 3;
    g.globalAlpha = 0.6;
    links.forEach(([a, b]) => { g.beginPath(); g.moveTo(...pts[a]); g.lineTo(...pts[b]); g.stroke(); });
    g.globalAlpha = 1;
    g.lineWidth = 6;
    g.beginPath(); g.moveTo(...pts[0]); g.lineTo(...pts[3]); g.lineTo(...pts[4]); g.lineTo(...pts[5]); g.stroke();
    pts.forEach(([px, py]) => { g.beginPath(); g.arc(px, py, 13, 0, Math.PI * 2); g.fill(); });
  } else if (n === 4) {
    // numbered segments on a conveyor
    g.font = '700 40px Rubik, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    [1, 2, 3, 4].forEach((k, i) => {
      const bx = x + 20 + i * 98, by = y + 90;
      g.strokeRect(bx, by, 80, 80);
      g.fillText(String(k), bx + 40, by + 42);
    });
    g.beginPath(); g.moveTo(x + 10, y + 200); g.lineTo(x + w - 10, y + 200); g.stroke();
    for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(x + 30 + i * 46, y + 216, 10, 0, Math.PI * 2); g.stroke(); }
    g.beginPath(); g.moveTo(x + w - 70, y + 260); g.lineTo(x + w - 20, y + 260); g.lineTo(x + w - 40, y + 245); g.moveTo(x + w - 20, y + 260); g.lineTo(x + w - 40, y + 275); g.stroke();
  } else if (n === 5) {
    // two endpoints, a held connection
    g.strokeRect(x + 20, y + 90, 90, 110);
    g.strokeRect(x + w - 110, y + 90, 90, 110);
    g.setLineDash([14, 12]);
    g.beginPath(); g.moveTo(x + 110, y + 125); g.bezierCurveTo(cx - 40, y + 20, cx + 40, y + 20, x + w - 110, y + 125); g.stroke();
    g.beginPath(); g.moveTo(x + 110, y + 165); g.bezierCurveTo(cx - 40, y + 270, cx + 40, y + 270, x + w - 110, y + 165); g.stroke();
    g.setLineDash([]);
    g.beginPath(); g.arc(cx, y + 145, 16, 0, Math.PI * 2); g.fill();
  } else if (n === 6) {
    // cipher wheel
    g.beginPath(); g.arc(cx, cy, 140, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.arc(cx, cy, 92, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.arc(cx, cy, 20, 0, Math.PI * 2); g.fill();
    g.font = '700 28px Rubik, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const outer = ['A', '▲', 'B', '●', 'C', '■', 'D', '◆'];
    outer.forEach((s, i) => {
      const a = (i / outer.length) * Math.PI * 2;
      g.fillText(s, cx + Math.cos(a) * 116, cy + Math.sin(a) * 116);
      g.beginPath(); g.moveTo(cx + Math.cos(a + 0.39) * 92, cy + Math.sin(a + 0.39) * 92); g.lineTo(cx + Math.cos(a + 0.39) * 140, cy + Math.sin(a + 0.39) * 140); g.stroke();
    });
  } else if (n === 7) {
    // a service terminal with request lines + envelope
    g.strokeRect(x + 30, y + 20, w - 60, 200);
    g.beginPath(); g.moveTo(x + 30, y + 60); g.lineTo(x + w - 30, y + 60); g.stroke();
    [0, 1, 2].forEach((i) => { g.beginPath(); g.arc(x + w - 60 - i * 26, y + 40, 6, 0, Math.PI * 2); g.fill(); });
    g.font = '500 28px "Courier New", monospace';
    g.textAlign = 'left';
    ['GET /course', 'MAIL FROM:', 'STOR file.pdf'].forEach((t, i) => g.fillText(t, x + 50, y + 100 + i * 40));
    g.strokeRect(cx - 50, y + 240, 100, 60);
    g.beginPath(); g.moveTo(cx - 50, y + 240); g.lineTo(cx, y + 275); g.lineTo(cx + 50, y + 240); g.stroke();
  }
  g.restore();
}

/** Full door face as a canvas texture (512 x 1024). Flat, typographic, one accent colour. */
export function doorTexture(layer, state) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 1024;
  const g = c.getContext('2d');
  const locked = state === 'locked';
  const done = state === 'done';
  const accent = done ? '#5fd3a8' : locked ? '#7d8893' : layer.accent;
  // flat dark face, a little lighter at the top
  const bg = g.createLinearGradient(0, 0, 0, 1024);
  bg.addColorStop(0, locked ? '#171b20' : '#161d23');
  bg.addColorStop(1, '#0d1115');
  g.fillStyle = bg;
  g.fillRect(0, 0, 512, 1024);
  // centre seam where the leaves meet
  g.fillStyle = 'rgba(0,0,0,0.55)';
  g.fillRect(255, 0, 2, 1024);
  // edge light along the outer edge, in the layer colour (brighter on the open door)
  g.fillStyle = accent;
  g.globalAlpha = locked ? 0.35 : 1;
  g.fillRect(0, 0, 10, 1024);
  g.globalAlpha = 1;

  const L = 54; // left margin – the type hangs off this line
  g.textAlign = 'left';
  g.textBaseline = 'alphabetic';
  g.direction = 'ltr';
  g.fillStyle = accent;
  g.font = '600 30px Rubik, sans-serif';
  g.fillText('L A Y E R', L, 96);
  // the number, big
  g.fillStyle = locked ? '#8a96a2' : done ? '#5fd3a8' : '#ffffff';
  g.font = '700 250px Rubik, sans-serif';
  g.fillText(String(layer.n).padStart(2, '0'), L - 10, 318);
  // the English name
  g.fillStyle = locked ? '#9aa5b0' : '#ffffff';
  let size = 60;
  g.font = `700 ${size}px Rubik, sans-serif`;
  while (g.measureText(layer.en).width > 410 && size > 28) {
    size -= 2;
    g.font = `700 ${size}px Rubik, sans-serif`;
  }
  g.fillText(layer.en, L, 404);
  g.fillStyle = accent;
  g.fillRect(L, 436, 120, 6);
  // the motif, quieter, as an illustration under the title
  g.globalAlpha = locked ? 0.4 : 0.85;
  motif(g, layer.n, 36, 520, 440, 300, accent);
  g.globalAlpha = 1;
  // status
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.direction = 'rtl';
  g.font = '700 42px Heebo, sans-serif';
  if (state === 'active') {
    g.fillStyle = '#22C3D3';
    g.fillRect(36, 880, 440, 92);
    g.fillStyle = '#04191c';
    g.fillText('פתוח · היכנסו', 256, 928);
  } else if (done) {
    g.strokeStyle = '#5fd3a8';
    g.lineWidth = 4;
    g.strokeRect(38, 882, 436, 88);
    g.fillStyle = '#5fd3a8';
    g.fillText('✓ תוקן', 256, 928);
  } else {
    g.strokeStyle = 'rgba(255,181,71,0.55)';
    g.lineWidth = 3;
    g.strokeRect(38, 882, 436, 88);
    g.fillStyle = '#FFB547';
    g.fillText('נעול', 256, 928);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Splits a door texture into the two sliding leaves. */
export function leafTextures(tex) {
  const l = tex.clone();
  const r = tex.clone();
  l.repeat.set(0.5, 1);
  r.repeat.set(0.5, 1);
  r.offset.set(0.5, 0);
  l.needsUpdate = r.needsUpdate = true;
  return [l, r];
}

/** Rotating status band around the hub's file hologram. */
export function statusBandTexture(solved) {
  const c = document.createElement('canvas');
  c.width = 2048;
  c.height = 96;
  const g = c.getContext('2d');
  g.clearRect(0, 0, 2048, 96);
  g.font = '700 40px Rubik, sans-serif';
  g.textBaseline = 'middle';
  g.textAlign = 'center';
  LAYERS.forEach((l, i) => {
    const ok = solved.includes(l.n);
    g.fillStyle = ok ? '#9ff0d6' : '#ffbf73';
    g.fillText(`${String(l.n).padStart(2, '0')} ${l.en} · ${ok ? 'ONLINE' : 'OFFLINE'}`, (i + 0.5) * (2048 / 7), 48);
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.repeat.x = -1; // read from inside the ring, where the player stands
  return t;
}
