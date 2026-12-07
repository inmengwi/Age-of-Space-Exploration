// Pictures for fleet battles: the battlefield (space, the system's real planets, gravity wells,
// asteroids) painted once, and ship silhouettes drawn every frame.
import { type Ctx, glow, makeCanvas, nebula, rad, rng, stars } from '../art/paint/kit';
import { drawPlanet, lookForBody, renderPlanet } from '../art/paint/planet';
import { rock } from '../art/paint/exterior';
import type { FleetBattle } from './engine';
import { HULLS, type HullId } from './ships';

/** Paints the field with a one-cell margin around it (the "leaving the battle" zone). */
export function paintField(b: FleetBattle, T: number): HTMLCanvasElement {
  const cw = (b.w + 2) * T, ch = (b.h + 2) * T;
  const [c, x] = makeCanvas(cw, ch);
  const seed = [...b.system].reduce((h, ch2) => h * 31 + ch2.charCodeAt(0), 7) % 100000;
  const r = rng(seed);
  x.fillStyle = '#04060d';
  x.fillRect(0, 0, cw, ch);
  nebula(x, 0, 0, cw, ch, ['#2a3a7a', '#5a2a6a', '#1a4a5a'], seed, 0.16);
  stars(x, 0, 0, cw, ch, Math.round((cw * ch) / 900), seed, 1);
  // the system's star lights the field from one side
  const sx = r() < 0.5 ? -cw * 0.15 : cw * 1.15, sy = ch * (0.2 + r() * 0.6);
  x.fillStyle = rad(x, sx, sy, cw * 0.9, [[0, 'rgba(255,230,190,0.22)'], [0.4, 'rgba(255,200,150,0.06)'], [1, 'rgba(0,0,0,0)']]);
  x.fillRect(0, 0, cw, ch);
  const ox = T, oy = T; // grid origin inside the margin
  // margin: the edge of the battle
  x.fillStyle = 'rgba(0,0,0,0.45)';
  x.fillRect(0, 0, cw, T);
  x.fillRect(0, ch - T, cw, T);
  x.fillRect(0, T, T, ch - 2 * T);
  x.fillRect(cw - T, T, T, ch - 2 * T);
  x.strokeStyle = 'rgba(143,233,255,0.25)';
  x.setLineDash([6, 6]);
  x.strokeRect(ox + 0.5, oy + 0.5, b.w * T - 1, b.h * T - 1);
  x.setLineDash([]);
  // grid
  x.strokeStyle = 'rgba(140,170,230,0.06)';
  x.lineWidth = 1;
  for (let i = 1; i < b.w; i++) { x.beginPath(); x.moveTo(ox + i * T + 0.5, oy); x.lineTo(ox + i * T + 0.5, oy + b.h * T); x.stroke(); }
  for (let j = 1; j < b.h; j++) { x.beginPath(); x.moveTo(ox, oy + j * T + 0.5); x.lineTo(ox + b.w * T, oy + j * T + 0.5); x.stroke(); }
  // gravity wells
  for (const o of b.bodies) {
    const cx = ox + (o.x + 0.5) * T, cy = oy + (o.y + 0.5) * T;
    const R = (o.r + o.well + 0.5) * T;
    x.fillStyle = rad(x, cx, cy, R, [[0, 'rgba(150,120,255,0.22)'], [0.6, 'rgba(110,100,230,0.10)'], [1, 'rgba(90,90,200,0.02)']]);
    x.fillRect(cx - R, cy - R, R * 2, R * 2);
    x.strokeStyle = 'rgba(180,160,255,0.35)';
    x.setLineDash([4, 5]);
    x.strokeRect(cx - R, cy - R, R * 2, R * 2);
    x.setLineDash([]);
    for (let dy = -(o.r + o.well); dy <= o.r + o.well; dy++) {
      for (let dx = -(o.r + o.well); dx <= o.r + o.well; dx++) {
        const d = Math.max(Math.abs(dx), Math.abs(dy));
        if (d <= o.r) continue;
        const gx = o.x + dx, gy = o.y + dy;
        if (gx < 0 || gy < 0 || gx >= b.w || gy >= b.h) continue;
        const strong = (o.kind === 'gas' || o.kind === 'browndwarf' || o.kind === 'blackhole') && d <= o.r + (o.kind === 'blackhole' ? 2 : 1);
        chevron(x, ox + (gx + 0.5) * T, oy + (gy + 0.5) * T, Math.atan2(-dy, -dx), T * 0.16, strong);
      }
    }
  }
  // asteroids
  for (const k of b.rocks) {
    const [gx, gy] = k.split(',').map(Number);
    const n = 2 + Math.floor(r() * 3);
    for (let i = 0; i < n; i++) {
      rock(x, ox + (gx + 0.2 + r() * 0.6) * T, oy + (gy + 0.2 + r() * 0.6) * T, T * (0.1 + r() * 0.14), seed + gx * 97 + gy * 13 + i, '#9a8a78');
    }
  }
  // planets
  for (const o of b.bodies) {
    const cx = ox + (o.x + 0.5) * T, cy = oy + (o.y + 0.5) * T;
    const size = (o.r * 2 + 1) * T * (o.r ? 1.05 : 0.85);
    const lightX = sx < 0 ? -0.7 : 0.7;
    const sprite = renderPlanet(Math.max(64, Math.round(size * 1.4)), lookForBody(o.id, o.kind, seed + o.x), seed + o.y, [lightX, -0.3, 0.65]);
    glow(x, cx, cy, size * 0.9, '#9fb4ff', 0.12);
    drawPlanet(x, sprite, cx, cy, size);
    x.font = `600 ${Math.max(11, T * 0.26)}px Pretendard, 'Noto Sans KR', sans-serif`;
    x.textAlign = 'center';
    x.fillStyle = 'rgba(0,0,0,0.6)';
    x.fillText(o.name, cx + 1, cy + size / 2 + T * 0.34 + 1);
    x.fillStyle = 'rgba(220,226,255,0.85)';
    x.fillText(o.name, cx, cy + size / 2 + T * 0.34);
  }
  return c;
}

function chevron(x: Ctx, cx: number, cy: number, ang: number, s: number, strong: boolean) {
  x.save();
  x.translate(cx, cy);
  x.rotate(ang);
  x.strokeStyle = strong ? 'rgba(220,190,255,0.55)' : 'rgba(190,170,255,0.32)';
  x.lineWidth = strong ? 2 : 1.4;
  const draw = (off: number) => {
    x.beginPath();
    x.moveTo(-s * 0.6 + off, -s);
    x.lineTo(s * 0.4 + off, 0);
    x.lineTo(-s * 0.6 + off, s);
    x.stroke();
  };
  draw(0);
  if (strong) draw(s * 0.8);
  x.restore();
}

const PAINT: Record<HullId, { hull: string; trim: string; light: string }> = {
  dawn: { hull: '#d8e2f2', trim: '#4f7fb8', light: '#8fe9ff' },
  corvette: { hull: '#b8c8e0', trim: '#3a6aa0', light: '#8fe9ff' },
  frigate: { hull: '#c2cfe4', trim: '#335e94', light: '#8fe9ff' },
  gunship: { hull: '#a9b6cc', trim: '#2c4f80', light: '#8fe9ff' },
  raider: { hull: '#8a4a3a', trim: '#3a1a14', light: '#ff8a5a' },
  gunboat: { hull: '#7a4434', trim: '#2a1410', light: '#ffb347' },
  crowship: { hull: '#2c2638', trim: '#7a5aa8', light: '#c9a6ff' },
  cutter: { hull: '#e8ecf2', trim: '#2a5ad8', light: '#ffffff' },
  ufrigate: { hull: '#dfe5ee', trim: '#2349b8', light: '#ffffff' },
  drone: { hull: '#3a3e4a', trim: '#1a1c22', light: '#ff4a5a' },
  freighter: { hull: '#b0a070', trim: '#5a4a2a', light: '#ffd38a' },
  patrol: { hull: '#d9895a', trim: '#7a3a1a', light: '#ffd38a' },
};

const SHAPES: Record<string, number[]> = {
  // points in ship units, nose pointing +x, length about 2 units
  dawn: [1.1, 0, 0.3, -0.28, -0.2, -0.62, -0.75, -0.55, -0.55, -0.18, -0.9, -0.16, -0.9, 0.16, -0.55, 0.18, -0.75, 0.55, -0.2, 0.62, 0.3, 0.28],
  dart: [1.0, 0, -0.5, -0.42, -0.25, 0, -0.5, 0.42],
  arrow: [1.0, 0, 0.2, -0.3, -0.1, -0.5, -0.8, -0.38, -0.65, 0, -0.8, 0.38, -0.1, 0.5, 0.2, 0.3],
  brick: [0.9, -0.2, 0.9, 0.2, 0.3, 0.45, -0.85, 0.45, -0.85, -0.45, 0.3, -0.45],
  claw: [1.0, -0.12, 0.3, -0.5, -0.6, -0.55, -0.3, -0.1, -0.6, 0.55, 0.3, 0.5, 1.0, 0.12, 0.2, 0],
  blade: [1.0, 0, 0.1, -0.5, -0.8, -0.35, -0.55, 0, -0.8, 0.35, 0.1, 0.5],
  wing: [1.15, 0, 0.3, -0.25, -0.3, -0.95, -0.7, -0.7, -0.45, -0.15, -0.9, 0, -0.45, 0.15, -0.7, 0.7, -0.3, 0.95, 0.3, 0.25],
  box: [0.8, -0.3, 0.8, 0.3, -0.8, 0.4, -0.8, -0.4],
};

/** Draws a ship centred at (cx, cy) facing `ang`, about `size` px long. */
export function drawShip(x: Ctx, cls: HullId, cx: number, cy: number, ang: number, size: number, thrusting: boolean) {
  const p = PAINT[cls];
  const shape = HULLS[cls].shape;
  const u = size / 2;
  x.save();
  x.translate(cx, cy);
  x.rotate(ang);
  // engine plume
  if (shape !== 'orb') {
    const back = shape === 'brick' || shape === 'box' ? -0.85 : -0.8;
    x.fillStyle = rad(x, back * u, 0, u * (thrusting ? 0.9 : 0.55), [[0, 'rgba(255,255,255,0.9)'], [0.3, p.light], [1, 'rgba(0,0,0,0)']]);
    x.globalAlpha = 0.75;
    x.beginPath();
    x.ellipse(back * u - u * 0.25, 0, u * (thrusting ? 0.7 : 0.4), u * 0.2, 0, 0, Math.PI * 2);
    x.fill();
    x.globalAlpha = 1;
  }
  if (shape === 'orb') {
    x.fillStyle = rad(x, -u * 0.2, -u * 0.2, u * 0.7, [[0, '#6a7080'], [1, p.hull]]);
    x.beginPath();
    x.arc(0, 0, u * 0.48, 0, Math.PI * 2);
    x.fill();
    x.strokeStyle = '#8a94ad';
    x.lineWidth = Math.max(1, u * 0.08);
    x.beginPath();
    x.ellipse(0, 0, u * 0.8, u * 0.22, 0, 0, Math.PI * 2);
    x.stroke();
    x.fillStyle = p.light;
    x.beginPath();
    x.arc(u * 0.15, 0, u * 0.17, 0, Math.PI * 2);
    x.fill();
    glow(x, u * 0.15, 0, u * 0.6, p.light, 0.5);
    x.restore();
    return;
  }
  const pts = SHAPES[shape];
  x.beginPath();
  for (let i = 0; i < pts.length; i += 2) {
    if (i) x.lineTo(pts[i] * u, pts[i + 1] * u);
    else x.moveTo(pts[i] * u, pts[i + 1] * u);
  }
  x.closePath();
  x.fillStyle = rad(x, u * 0.2, -u * 0.4, u * 1.6, [[0, p.hull], [1, p.trim]]);
  x.fill();
  x.strokeStyle = 'rgba(0,0,0,0.55)';
  x.lineWidth = Math.max(1, u * 0.05);
  x.stroke();
  // spine stripe and running lights
  x.strokeStyle = p.trim;
  x.lineWidth = Math.max(1, u * 0.1);
  x.beginPath();
  x.moveTo(-u * 0.5, 0);
  x.lineTo(u * 0.55, 0);
  x.stroke();
  x.fillStyle = p.light;
  for (const [lx, ly] of [[0.45, 0], [-0.4, -0.3], [-0.4, 0.3]]) {
    x.beginPath();
    x.arc(lx * u, ly * u, Math.max(1.2, u * 0.06), 0, Math.PI * 2);
    x.fill();
  }
  if (shape === 'brick') {
    x.fillStyle = '#5a6478';
    x.fillRect(u * 0.1, -u * 0.12, u * 1.05, u * 0.24);
  }
  if (shape === 'box') {
    x.fillStyle = 'rgba(0,0,0,0.25)';
    for (let i = -2; i <= 1; i++) x.fillRect(i * u * 0.35, -u * 0.36, u * 0.28, u * 0.72);
  }
  x.restore();
}
