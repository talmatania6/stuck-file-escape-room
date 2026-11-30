import * as THREE from 'three';

// Door faces for the hub: the layer number and English name, printed on the door itself.

export const LAYERS = [
  { n: 1, en: 'PHYSICAL', accent: '#F08A24' },
  { n: 2, en: 'DATA LINK', accent: '#6FA8DC' },
  { n: 3, en: 'NETWORK', accent: '#3FC48F' },
  { n: 4, en: 'TRANSPORT', accent: '#F2763A' },
  { n: 5, en: 'SESSION', accent: '#E0975A' },
  { n: 6, en: 'PRESENTATION', accent: '#9B7BFF' },
  { n: 7, en: 'APPLICATION', accent: '#F2C14E' },
];

/**
 * Full door face as a canvas texture (512 x 1024).
 * Poster-like and flat: the layer name small at the top, the number very large at the
 * bottom, a single status line. Locked doors stay quiet, the open door carries the colour.
 */
export function doorTexture(layer, state) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 1024;
  const g = c.getContext('2d');
  const locked = state === 'locked';
  const done = state === 'done';
  const active = state === 'active';
  const accent = done ? '#5fd3a8' : locked ? '#6f7a85' : layer.accent;

  // face: open door in a deep tint of its own colour, the others near-black
  g.fillStyle = locked ? '#14181c' : '#11161b';
  g.fillRect(0, 0, 512, 1024);
  if (active) {
    const tint = g.createLinearGradient(0, 0, 0, 1024);
    tint.addColorStop(0, 'rgba(0,0,0,0)');
    tint.addColorStop(1, hexA(layer.accent, 0.28));
    g.fillStyle = tint;
    g.fillRect(0, 0, 512, 1024);
  }
  // the seam where the two leaves meet
  g.fillStyle = 'rgba(0,0,0,0.6)';
  g.fillRect(255, 0, 2, 1024);

  const L = 48;
  g.direction = 'ltr';
  g.textAlign = 'left';
  g.textBaseline = 'alphabetic';
  // top: LAYER · name
  g.fillStyle = accent;
  g.font = '600 26px Rubik, sans-serif';
  g.fillText('L A Y E R', L, 92);
  g.fillStyle = locked ? '#8d97a1' : '#ffffff';
  let size = 54;
  g.font = `700 ${size}px Rubik, sans-serif`;
  while (g.measureText(layer.en).width > 416 && size > 26) {
    size -= 2;
    g.font = `700 ${size}px Rubik, sans-serif`;
  }
  g.fillText(layer.en, L, 156);
  g.fillStyle = accent;
  g.fillRect(L, 182, 56, 5);

  // the number, poster size, sitting on the bottom area
  const num = String(layer.n).padStart(2, '0');
  g.font = '700 400px Rubik, sans-serif';
  if (done) {
    g.lineWidth = 7;
    g.strokeStyle = '#5fd3a8';
    g.strokeText(num, L - 22, 790);
  } else {
    g.fillStyle = locked ? '#252c33' : layer.accent;
    g.fillText(num, L - 22, 790);
  }

  // status line
  g.textBaseline = 'middle';
  g.direction = 'rtl';
  if (active) {
    g.fillStyle = '#22C3D3';
    roundRect(g, 40, 868, 432, 96, 48);
    g.fill();
    g.fillStyle = '#04191c';
    g.textAlign = 'center';
    g.font = '700 40px Heebo, sans-serif';
    g.fillText('פתוח · היכנסו', 256, 918);
  } else {
    g.textAlign = 'left';
    g.direction = 'ltr';
    g.fillStyle = done ? '#5fd3a8' : '#c99a52';
    g.beginPath();
    g.arc(L + 12, 916, 12, 0, Math.PI * 2);
    g.fill();
    g.direction = 'rtl';
    g.textAlign = 'left';
    g.font = '700 40px Heebo, sans-serif';
    g.fillText(done ? 'תוקן' : 'נעול', L + 40, 918);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

function hexA(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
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
