// Paints a battle map as one image: themed floors, raised walls, cover, hazards, exits and open space.
import { type Ctx, glow, hex, lin, makeCanvas, post, rad, rgba, rng, stars } from '../art/paint/kit';
import type { Theme } from './maps';

interface Pal { floor: string; floor2: string; seam: string; wall: string; wallTop: string; accent: string; hazard: string; cover: string }

const PAL: Record<Theme, Pal> = {
  ship: { floor: '#2a3448', floor2: '#232c3e', seam: '#141a28', wall: '#121826', wallTop: '#3e4a64', accent: '#8fe9ff', hazard: '#ff8a3a', cover: '#5a6a8a' },
  den: { floor: '#3a2f27', floor2: '#30261f', seam: '#1a130e', wall: '#1c1410', wallTop: '#54402f', accent: '#ffb347', hazard: '#ff7a2a', cover: '#6a5440' },
  derelict: { floor: '#302a26', floor2: '#28231f', seam: '#14100e', wall: '#151210', wallTop: '#463a32', accent: '#ff5a5a', hazard: '#ff4a3a', cover: '#5e4c40' },
  ruins: { floor: '#2a2438', floor2: '#231e30', seam: '#120e1c', wall: '#120e1e', wallTop: '#3e3258', accent: '#c9b6ff', hazard: '#b48cff', cover: '#4e4268' },
  alley: { floor: '#1f2824', floor2: '#1a221e', seam: '#0c120f', wall: '#0e1411', wallTop: '#2c3c34', accent: '#7dffb0', hazard: '#ffb347', cover: '#3a4a42' },
  hangar: { floor: '#30343e', floor2: '#2a2e38', seam: '#16181e', wall: '#15171d', wallTop: '#454a58', accent: '#ffd38a', hazard: '#ff8a3a', cover: '#5a5f6e' },
  bar: { floor: '#3e2a1c', floor2: '#352316', seam: '#1a0e08', wall: '#1a0e08', wallTop: '#55341f', accent: '#ffb347', hazard: '#ff8a3a', cover: '#6a4428' },
};

export function paintBoard(rows: string[], theme: Theme, T: number): HTMLCanvasElement {
  const h = rows.length, w = rows[0].length;
  const [c, x] = makeCanvas(w * T, h * T);
  const p = PAL[theme];
  const r = rng(w * 31 + h * 7 + theme.length * 13);
  const at = (cx: number, cy: number) => (cy < 0 || cy >= h || cx < 0 || cx >= w ? '#' : rows[cy][cx]);
  // floors everywhere first
  for (let cy = 0; cy < h; cy++) {
    for (let cx = 0; cx < w; cx++) floorTile(x, cx * T, cy * T, T, p, theme, r, (cx + cy) % 2 === 0);
  }
  // open space
  for (let cy = 0; cy < h; cy++) for (let cx = 0; cx < w; cx++) if (at(cx, cy) === 'v') voidTile(x, cx * T, cy * T, T, r);
  // shadows cast by walls onto the floor (down and right)
  for (let cy = 0; cy < h; cy++) {
    for (let cx = 0; cx < w; cx++) {
      if (at(cx, cy) !== '#') continue;
      x.fillStyle = lin(x, 0, (cy + 1) * T, 0, (cy + 1) * T + T * 0.45, [[0, 'rgba(0,0,0,0.55)'], [1, 'rgba(0,0,0,0)']]);
      x.fillRect(cx * T, (cy + 1) * T, T, T * 0.45);
    }
  }
  for (let cy = 0; cy < h; cy++) {
    for (let cx = 0; cx < w; cx++) {
      const t = at(cx, cy);
      const X = cx * T, Y = cy * T;
      if (t === '#') wallTile(x, X, Y, T, p, at(cx, cy + 1) !== '#', r);
      else if (t === 'c') coverTile(x, X, Y, T, p, theme, r);
      else if (t === 'h') hazardTile(x, X, Y, T, p, theme, r);
      else if (t === 'x') exitTile(x, X, Y, T);
    }
  }
  // ambient lights along the walls
  for (let i = 0; i < 6; i++) glow(x, r() * w * T, r() < 0.5 ? T * 0.6 : (h - 0.6) * T, T * 2.5, p.accent, 0.12);
  post(c, { bloom: 0.5, vignette: 0.45, grain: 6 });
  return c;
}

function floorTile(x: Ctx, X: number, Y: number, T: number, p: Pal, theme: Theme, r: () => number, alt: boolean): void {
  x.fillStyle = alt ? p.floor : p.floor2;
  x.fillRect(X, Y, T, T);
  if (theme === 'bar') {
    for (let i = 0; i < 4; i++) {
      x.fillStyle = i % 2 ? 'rgba(0,0,0,0.12)' : 'rgba(255,200,150,0.04)';
      x.fillRect(X, Y + (i * T) / 4, T, T / 4 - 1);
      x.fillStyle = p.seam;
      x.fillRect(X + ((i * 37 + 11) % T), Y + (i * T) / 4, 2, T / 4);
    }
  } else if (theme === 'den') {
    for (let i = 0; i < 5; i++) {
      x.fillStyle = `rgba(0,0,0,${0.08 + r() * 0.1})`;
      x.beginPath();
      x.ellipse(X + r() * T, Y + r() * T, T * (0.1 + r() * 0.2), T * (0.06 + r() * 0.12), r() * 3, 0, Math.PI * 2);
      x.fill();
    }
  } else if (theme === 'ruins') {
    x.strokeStyle = 'rgba(201,182,255,0.10)';
    x.lineWidth = Math.max(1, T / 40);
    if (r() < 0.35) {
      x.beginPath();
      x.arc(X + T / 2, Y + T / 2, T * 0.22, r() * 3, r() * 3 + 4);
      x.moveTo(X + T * 0.3, Y + T * 0.5);
      x.lineTo(X + T * 0.7, Y + T * 0.5);
      x.stroke();
    }
  } else {
    // metal plates with bolts
    x.fillStyle = 'rgba(255,255,255,0.035)';
    x.fillRect(X + 3, Y + 3, T - 6, T * 0.12);
    for (const [bx, by] of [[0.12, 0.12], [0.88, 0.12], [0.12, 0.88], [0.88, 0.88]]) {
      x.fillStyle = 'rgba(0,0,0,0.35)';
      x.fillRect(X + bx * T - 2, Y + by * T - 2, 4, 4);
    }
    if (theme === 'hangar' && r() < 0.18) {
      x.fillStyle = 'rgba(255,211,138,0.35)';
      x.fillRect(X, Y + T * 0.46, T, T * 0.08);
    }
    if (theme === 'alley' && r() < 0.3) {
      x.fillStyle = 'rgba(120,200,255,0.06)';
      x.beginPath();
      x.ellipse(X + T * r(), Y + T * r(), T * 0.3, T * 0.12, 0, 0, Math.PI * 2);
      x.fill();
    }
  }
  for (let i = 0; i < 10; i++) {
    x.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,255,255'},${0.03 + r() * 0.05})`;
    x.fillRect(X + r() * T, Y + r() * T, 1 + r() * 3, 1 + r() * 2);
  }
  x.strokeStyle = p.seam;
  x.lineWidth = Math.max(1, T / 48);
  x.strokeRect(X + 0.5, Y + 0.5, T - 1, T - 1);
}

function wallTile(x: Ctx, X: number, Y: number, T: number, p: Pal, face: boolean, r: () => number): void {
  x.fillStyle = p.wall;
  x.fillRect(X, Y, T, T);
  // top surface, lit from above
  const top = face ? T * 0.72 : T;
  x.fillStyle = lin(x, 0, Y, 0, Y + top, [[0, p.wallTop], [1, mixHex(p.wallTop, p.wall, 0.45)]]);
  x.fillRect(X, Y, T, top);
  x.fillStyle = 'rgba(255,255,255,0.10)';
  x.fillRect(X, Y, T, Math.max(1, T / 30));
  x.fillStyle = 'rgba(0,0,0,0.25)';
  x.fillRect(X + T * 0.18, Y + T * 0.2, T * 0.64, Math.max(1, T / 24));
  if (face) {
    // front face of the wall, facing the viewer
    x.fillStyle = lin(x, 0, Y + top, 0, Y + T, [[0, mixHex(p.wall, '#000000', 0.2)], [1, '#06070a']]);
    x.fillRect(X, Y + top, T, T - top);
    if (r() < 0.35) {
      x.fillStyle = rgba(p.accent, 0.8);
      x.fillRect(X + T * 0.4, Y + top + (T - top) * 0.35, T * 0.2, Math.max(2, T / 32));
      glow(x, X + T * 0.5, Y + top + (T - top) * 0.4, T * 0.5, p.accent, 0.35);
    }
  }
}

function coverTile(x: Ctx, X: number, Y: number, T: number, p: Pal, theme: Theme, r: () => number): void {
  const cx = X + T / 2, cy = Y + T / 2;
  x.fillStyle = 'rgba(0,0,0,0.4)';
  x.beginPath();
  x.ellipse(cx + T * 0.06, cy + T * 0.22, T * 0.36, T * 0.14, 0, 0, Math.PI * 2);
  x.fill();
  if (theme === 'bar') {
    // round table
    x.fillStyle = lin(x, 0, cy - T * 0.3, 0, cy + T * 0.2, [[0, '#8a5a36'], [1, '#4a2e1a']]);
    x.beginPath();
    x.ellipse(cx, cy - T * 0.02, T * 0.36, T * 0.28, 0, 0, Math.PI * 2);
    x.fill();
    x.fillStyle = 'rgba(255,220,180,0.25)';
    x.beginPath();
    x.ellipse(cx - T * 0.08, cy - T * 0.1, T * 0.16, T * 0.08, 0, 0, Math.PI * 2);
    x.fill();
    glow(x, cx + T * 0.1, cy - T * 0.06, T * 0.2, '#ffb347', 0.5);
    return;
  }
  if (theme === 'den' || theme === 'ruins') {
    // boulder or broken pillar
    const col = theme === 'ruins' ? '#6a5a8a' : '#7a6248';
    x.fillStyle = rad(x, cx - T * 0.12, cy - T * 0.15, T * 0.5, [[0, col], [1, mixHex(col, '#000000', 0.7)]]);
    x.beginPath();
    const n = 8;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const d = T * (0.3 + r() * 0.08);
      x.lineTo(cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.85);
    }
    x.closePath();
    x.fill();
    if (theme === 'ruins') glow(x, cx, cy, T * 0.25, '#c9b6ff', 0.25);
    return;
  }
  // crate / barrier
  const s = T * 0.62, d = T * 0.14;
  const bx = cx - s / 2, by = cy - s / 2 + d / 2;
  const base = hex(p.cover);
  const sh = (k: number) => `rgb(${base[0] * k | 0},${base[1] * k | 0},${base[2] * k | 0})`;
  x.fillStyle = sh(0.5);
  x.fillRect(bx, by + s - d, s, d);
  x.fillStyle = lin(x, 0, by - d, 0, by + s - d, [[0, sh(1.25)], [1, sh(0.85)]]);
  x.fillRect(bx, by - d, s, s);
  x.strokeStyle = 'rgba(0,0,0,0.45)';
  x.lineWidth = Math.max(1, T / 40);
  x.strokeRect(bx + 3, by - d + 3, s - 6, s - 6);
  x.beginPath();
  x.moveTo(bx + 3, by - d + 3);
  x.lineTo(bx + s - 3, by - d + s - 3);
  x.stroke();
  x.fillStyle = theme === 'hangar' || theme === 'derelict' ? 'rgba(216,169,32,0.8)' : rgba(p.accent, 0.5);
  x.fillRect(bx, by - d + s * 0.42, s, Math.max(2, T / 26));
}

function hazardTile(x: Ctx, X: number, Y: number, T: number, p: Pal, theme: Theme, r: () => number): void {
  const cx = X + T / 2, cy = Y + T / 2;
  if (theme === 'ruins') {
    x.strokeStyle = rgba(p.hazard, 0.9);
    x.lineWidth = Math.max(1.5, T / 28);
    x.beginPath();
    x.arc(cx, cy, T * 0.3, 0, Math.PI * 2);
    x.moveTo(cx, cy - T * 0.3);
    x.lineTo(cx, cy + T * 0.3);
    x.moveTo(cx - T * 0.26, cy - T * 0.15);
    x.lineTo(cx + T * 0.26, cy + T * 0.15);
    x.stroke();
    glow(x, cx, cy, T * 0.7, p.hazard, 0.55);
    return;
  }
  // vent grate with heat glow
  x.fillStyle = '#0c0a08';
  x.fillRect(X + T * 0.12, Y + T * 0.12, T * 0.76, T * 0.76);
  x.fillStyle = rad(x, cx, cy, T * 0.45, [[0, rgba('#fff0c0', 0.95)], [0.3, rgba(p.hazard, 0.85)], [1, rgba(p.hazard, 0.1)]]);
  x.fillRect(X + T * 0.14, Y + T * 0.14, T * 0.72, T * 0.72);
  x.fillStyle = 'rgba(20,16,14,0.9)';
  for (let i = 0; i < 5; i++) x.fillRect(X + T * 0.14, Y + T * (0.2 + i * 0.13), T * 0.72, T * 0.05);
  glow(x, cx, cy, T * 0.8, p.hazard, 0.45);
  void r;
}

function voidTile(x: Ctx, X: number, Y: number, T: number, r: () => number): void {
  x.fillStyle = '#02030a';
  x.fillRect(X, Y, T, T);
  stars(x, X, Y, T, T, 8, Math.floor(r() * 99999));
  x.fillStyle = rad(x, X + T / 2, Y + T / 2, T * 0.8, [[0, 'rgba(60,90,200,0.12)'], [1, 'rgba(60,90,200,0)']]);
  x.fillRect(X, Y, T, T);
  // jagged hull edge
  x.strokeStyle = 'rgba(140,150,170,0.6)';
  x.lineWidth = Math.max(1, T / 32);
  x.setLineDash([T / 10, T / 14]);
  x.strokeRect(X + 2, Y + 2, T - 4, T - 4);
  x.setLineDash([]);
}

function exitTile(x: Ctx, X: number, Y: number, T: number): void {
  x.fillStyle = 'rgba(40,120,80,0.45)';
  x.fillRect(X + 2, Y + 2, T - 4, T - 4);
  x.strokeStyle = '#7dffb0';
  x.lineWidth = Math.max(1.5, T / 26);
  for (let i = 0; i < 2; i++) {
    const ox = X + T * (0.3 + i * 0.22);
    x.beginPath();
    x.moveTo(ox, Y + T * 0.3);
    x.lineTo(ox + T * 0.16, Y + T * 0.5);
    x.lineTo(ox, Y + T * 0.7);
    x.stroke();
  }
  glow(x, X + T / 2, Y + T / 2, T * 0.8, '#7dffb0', 0.4);
}

function mixHex(a: string, b: string, t: number): string {
  const A = hex(a), B = hex(b);
  return `rgb(${(A[0] + (B[0] - A[0]) * t) | 0},${(A[1] + (B[1] - A[1]) * t) | 0},${(A[2] + (B[2] - A[2]) * t) | 0})`;
}
