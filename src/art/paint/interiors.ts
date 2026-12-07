// Painted interiors of station facilities, 1200×450.
import { type Ctx, cone, floor, glow, hex, lin, makeCanvas, nebula, neon, person, poly, post, rad, rect, reflect, rgba, rng, rrect, spaceWindow, stars, wall } from './kit';
import { drawPlanet, lookFor, renderPlanet } from './planet';

export const W = 1200;
export const H = 450;

const FONT = '"Pretendard", "Noto Sans KR", "Apple SD Gothic Neo", system-ui, sans-serif';

function ceiling(x: Ctx, h: number, strip: string, xs: number[]): void {
  rect(x, 0, 0, W, h, lin(x, 0, 0, 0, h, [[0, '#04060b'], [1, '#0b101c']]));
  for (const sx of xs) {
    neon(x, [sx - 70, h - 6, sx + 70, h - 6], strip, 3, 0.9);
    glow(x, sx, h, 160, strip, 0.18);
  }
}

function crate(x: Ctx, px: number, py: number, w: number, h: number, base: string, mark: string, seed: number, label = ''): void {
  const d = w * 0.28;
  const [r, g, b] = hex(base);
  const shade = (k: number) => `rgb(${(r * k) | 0},${(g * k) | 0},${(b * k) | 0})`;
  poly(x, [px, py - h, px + d, py - h - d * 0.55, px + w + d, py - h - d * 0.55, px + w, py - h], shade(1.15)); // top
  poly(x, [px + w, py, px + w, py - h, px + w + d, py - h - d * 0.55, px + w + d, py - d * 0.55], shade(0.55)); // side
  x.fillStyle = lin(x, px, py - h, px, py, [[0, shade(0.95)], [1, shade(0.7)]]);
  x.fillRect(px, py - h, w, h);
  x.strokeStyle = 'rgba(0,0,0,0.35)';
  x.lineWidth = 2;
  x.strokeRect(px + 5, py - h + 5, w - 10, h - 10);
  x.fillStyle = mark;
  x.fillRect(px, py - h * 0.62, w, h * 0.1);
  if (label) {
    x.fillStyle = 'rgba(255,255,255,0.55)';
    x.font = `700 ${Math.round(h * 0.16)}px ${FONT}`;
    x.textAlign = 'center';
    x.fillText(label, px + w / 2, py - h * 0.25);
  }
  const rr = rng(seed);
  x.fillStyle = 'rgba(0,0,0,0.18)';
  for (let i = 0; i < 3; i++) x.fillRect(px + rr() * w * 0.8, py - rr() * h, 4 + rr() * 20, 2);
}

function tank(x: Ctx, cx: number, bottom: number, w: number, h: number, band: string, label: string): void {
  const top = bottom - h;
  const body = lin(x, cx - w / 2, 0, cx + w / 2, 0, [[0, '#2a303c'], [0.22, '#c9d0dc'], [0.38, '#8a93a6'], [0.75, '#3c4352'], [1, '#161a22']]);
  x.fillStyle = body;
  x.fillRect(cx - w / 2, top, w, h);
  x.fillStyle = lin(x, cx - w / 2, 0, cx + w / 2, 0, [[0, '#3a4150'], [0.3, '#e8edf5'], [1, '#2a303c']]);
  x.beginPath();
  x.ellipse(cx, top, w / 2, w * 0.14, 0, 0, Math.PI * 2);
  x.fill();
  // hazard band
  x.save();
  x.beginPath();
  x.rect(cx - w / 2, top + h * 0.55, w, h * 0.13);
  x.clip();
  x.fillStyle = band;
  x.fillRect(cx - w / 2, top + h * 0.55, w, h * 0.13);
  x.fillStyle = 'rgba(10,10,14,0.85)';
  for (let i = -6; i < 12; i++) poly(x, [cx - w / 2 + i * 22, top + h * 0.55, cx - w / 2 + i * 22 + 11, top + h * 0.55, cx - w / 2 + i * 22 - 8, top + h * 0.68, cx - w / 2 + i * 22 - 19, top + h * 0.68]);
  x.fillStyle = lin(x, cx - w / 2, 0, cx + w / 2, 0, [[0, 'rgba(0,0,0,0.6)'], [0.25, 'rgba(255,255,255,0.15)'], [0.8, 'rgba(0,0,0,0.4)'], [1, 'rgba(0,0,0,0.7)']]);
  x.fillRect(cx - w / 2, top + h * 0.55, w, h * 0.13);
  x.restore();
  // rings and label
  for (const k of [0.12, 0.88]) rect(x, cx - w / 2, top + h * k, w, 4, 'rgba(0,0,0,0.35)');
  x.fillStyle = 'rgba(20,24,32,0.85)';
  x.font = `800 ${Math.round(w * 0.32)}px ${FONT}`;
  x.textAlign = 'center';
  x.fillText(label, cx, top + h * 0.42);
  // gauge light
  glow(x, cx + w * 0.3, top + h * 0.8, 16, '#7dffb0', 0.9);
  rect(x, cx + w * 0.3 - 2, top + h * 0.8 - 2, 4, 4, '#d8ffe8');
  // pipe to ceiling
  rect(x, cx - 7, 0, 14, top - w * 0.1, lin(x, cx - 7, 0, cx + 7, 0, [[0, '#2a303c'], [0.4, '#9aa3b6'], [1, '#1a1e28']]));
}

function hazardStripe(x: Ctx, y: number, h: number, x0 = 0, x1 = W): void {
  x.save();
  x.beginPath();
  x.rect(x0, y, x1 - x0, h);
  x.clip();
  rect(x, x0, y, x1 - x0, h, '#d8a920');
  x.fillStyle = '#16161a';
  for (let i = x0 - 40; i < x1 + 40; i += 36) poly(x, [i, y, i + 18, y, i + 18 - h, y + h, i - h, y + h]);
  rect(x, x0, y, x1 - x0, h, lin(x, 0, y, 0, y + h, [[0, 'rgba(255,255,255,0.1)'], [1, 'rgba(0,0,0,0.45)']]));
  x.restore();
}

function haze(x: Ctx, y: number, h: number, color: string, a = 0.18): void {
  x.save();
  x.globalCompositeOperation = 'lighter';
  rect(x, 0, y, W, h, lin(x, 0, y, 0, y + h, [[0, rgba(color, 0)], [0.5, rgba(color, a)], [1, rgba(color, 0)]]));
  x.restore();
}

function sign(x: Ctx, cx: number, cy: number, text: string, color: string, size = 26): void {
  x.save();
  x.font = `800 ${size}px ${FONT}`;
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  const w = x.measureText(text).width + size;
  rrect(x, cx - w / 2, cy - size * 0.8, w, size * 1.6, 6);
  x.fillStyle = 'rgba(6,10,20,0.85)';
  x.fill();
  x.strokeStyle = rgba(color, 0.9);
  x.lineWidth = 2;
  x.stroke();
  glow(x, cx, cy, w * 0.6, color, 0.1);
  x.shadowColor = color;
  x.shadowBlur = 6;
  x.fillStyle = rgba(color, 1);
  x.fillText(text, cx, cy + 1);
  x.restore();
}

// ───────────────────────────── scenes

export function supply(): HTMLCanvasElement {
  const [c, x] = makeCanvas(W, H);
  wall(x, W, 0, 300, '#1c2538', '#0d1320', 5, 150);
  spaceWindow(x, 520, 54, 640, 170, 21, (ctx) => {
    nebula(ctx, 520, 54, 640, 170, ['#3a5aa8', '#a85a8a'], 4, 0.08);
    drawPlanet(ctx, renderPlanet(300, lookFor('gas', 1), 5), 1010, 250, 300);
  }, { bars: 3 });
  ceiling(x, 34, '#ffc26b', [140, 420, 760, 1060]);
  floor(x, W, H, 300, 620, '#1d2434', '#05070c', '#8fb0ff');
  for (const sx of [140, 420, 760, 1060]) {
    cone(x, sx, 34, 120, 420, 300, '#ffc26b', 0.07);
    reflect(x, sx, 300, H, 60, '#ffc26b', 0.12);
  }
  tank(x, 90, 318, 120, 250, '#d8a920', 'H₂');
  tank(x, 230, 322, 120, 236, '#4fa8e8', 'O₂');
  tank(x, 370, 326, 110, 210, '#d8a920', 'H₂');
  // fuel hose with flowing light
  x.save();
  x.strokeStyle = '#151a24';
  x.lineWidth = 14;
  x.lineCap = 'round';
  x.beginPath();
  x.moveTo(420, 300);
  x.bezierCurveTo(470, 380, 560, 400, 700, 385);
  x.stroke();
  x.setLineDash([10, 18]);
  x.strokeStyle = 'rgba(120,230,255,0.85)';
  x.lineWidth = 3;
  x.stroke();
  x.restore();
  glow(x, 700, 385, 30, '#78e6ff', 0.5);
  // crates
  crate(x, 640, 400, 110, 90, '#3f6a4a', '#9be38a', 1, '식량');
  crate(x, 760, 400, 110, 90, '#3f6a4a', '#9be38a', 2, '식량');
  crate(x, 700, 310, 110, 88, '#6a5a3a', '#ffcf6b', 3, '부품');
  crate(x, 900, 410, 90, 72, '#3a4a6a', '#8fd0ff', 4, '물');
  // cargo drone with headlight
  rrect(x, 990, 350, 110, 46, 8);
  x.fillStyle = lin(x, 0, 350, 0, 396, [[0, '#f0b83a'], [1, '#8a5a12']]);
  x.fill();
  rect(x, 1000, 340, 70, 14, '#2a2f3a');
  for (const wx of [1010, 1080]) {
    x.fillStyle = '#0b0d12';
    x.beginPath();
    x.arc(wx, 400, 12, 0, Math.PI * 2);
    x.fill();
  }
  rect(x, 960, 320, 8, 80, '#5a5f6a');
  rect(x, 930, 380, 40, 6, '#8a8f9a');
  glow(x, 1100, 368, 26, '#ffffff', 0.9);
  x.save();
  x.globalCompositeOperation = 'lighter';
  poly(x, [1100, 362, 1200, 330, 1200, 420], lin(x, 1100, 0, 1200, 0, [[0, 'rgba(255,250,230,0.35)'], [1, 'rgba(255,250,230,0)']]));
  x.restore();
  person(x, 560, 410, 120, '#0a0d14', '#ffc26b', { side: -1 });
  person(x, 880, 330, 76, '#0a0d14', '#8fd0ff', { side: 1 });
  sign(x, 330, 70, '보급소 · SUPPLY', '#ffc26b', 22);
  haze(x, 220, 140, '#ffb050', 0.06);
  post(c, { bloom: 0.55, tint: hex('#0e1c34') });
  return c;
}

export function dock(): HTMLCanvasElement {
  const [c, x] = makeCanvas(W, H);
  // open bay onto space with a freighter alongside
  rect(x, 0, 0, W, H, '#02040a');
  stars(x, 0, 0, W, 300, 260, 51);
  nebula(x, 0, 0, W, 300, ['#2a4a9a', '#6a3a8a'], 9, 0.07);
  // freighter hull
  x.save();
  poly(x, [-40, 110, 980, 90, 1120, 140, 1120, 230, 980, 260, -40, 250], lin(x, 0, 90, 0, 260, [[0, '#6a7488'], [0.35, '#3a4152'], [1, '#141820']]));
  x.clip();
  for (let i = 0; i < 14; i++) rect(x, i * 80, 90, 3, 180, 'rgba(0,0,0,0.3)');
  for (let i = 0; i < 9; i++) {
    const cx = 60 + i * 110;
    rect(x, cx, 150, 70, 60, ['#8a3a2a', '#2a5a8a', '#8a7a2a', '#3a6a4a'][i % 4]);
    rect(x, cx, 150, 70, 60, lin(x, 0, 150, 0, 210, [[0, 'rgba(255,255,255,0.15)'], [1, 'rgba(0,0,0,0.45)']]));
  }
  x.restore();
  for (let i = 0; i < 10; i++) glow(x, 80 + i * 100, 118, 10, i % 3 ? '#ffd38a' : '#ff5a5a', 0.9);
  x.fillStyle = 'rgba(255,255,255,0.7)';
  x.font = `800 26px ${FONT}`;
  x.fillText('KS-0417  여울', 640, 132);
  // bay frame
  rect(x, 0, 0, W, 40, '#0b0f18');
  rect(x, 0, 0, 40, 330, '#0b0f18');
  rect(x, W - 40, 0, 40, 330, '#0b0f18');
  hazardStripe(x, 36, 10);
  // gantry crane
  rect(x, 0, 52, W, 16, lin(x, 0, 52, 0, 68, [[0, '#5a6274'], [1, '#232834']]));
  rect(x, 560, 60, 70, 30, '#d8a920');
  x.strokeStyle = '#1a1d24';
  x.lineWidth = 3;
  x.beginPath();
  x.moveTo(580, 90);
  x.lineTo(580, 190);
  x.moveTo(610, 90);
  x.lineTo(610, 190);
  x.stroke();
  crate(x, 545, 260, 110, 70, '#2a5a8a', '#8fd0ff', 9, '');
  glow(x, 595, 92, 40, '#ffb347', 0.5);
  cone(x, 595, 92, 30, 220, 200, '#ffe0a0', 0.08);
  // deck
  floor(x, W, H, 330, 600, '#232a3a', '#06080e', '#9ab0d0');
  hazardStripe(x, 326, 12);
  // forcefield shimmer at bay mouth
  x.save();
  x.globalCompositeOperation = 'lighter';
  rect(x, 40, 40, W - 80, 290, lin(x, 0, 40, 0, 330, [[0, 'rgba(110,190,255,0.02)'], [1, 'rgba(110,190,255,0.12)']]));
  x.restore();
  // container stacks on deck
  crate(x, 70, 430, 150, 100, '#8a3a2a', '#ffb08a', 11, '');
  crate(x, 110, 330, 120, 80, '#3a6a4a', '#9be38a', 12, '');
  crate(x, 930, 440, 160, 104, '#2a4a7a', '#8fd0ff', 13, '');
  // floodlights
  for (const fx of [200, 1000]) {
    glow(x, fx, 70, 50, '#ffffff', 0.7);
    cone(x, fx, 70, 40, 360, 380, '#e8f0ff', 0.06);
  }
  // workers carrying boxes
  person(x, 380, 420, 110, '#0a0d14', '#ffd38a', { carry: true, side: 1 });
  person(x, 470, 400, 96, '#0a0d14', '#ffd38a', { carry: true, side: 1 });
  person(x, 760, 410, 104, '#0a0d14', '#8fd0ff', { side: -1 });
  reflect(x, 200, 330, H, 80, '#e8f0ff', 0.12);
  reflect(x, 1000, 330, H, 80, '#e8f0ff', 0.12);
  sign(x, 820, 300, '하역장 3번', '#ffd38a', 20);
  post(c, { bloom: 0.6, tint: hex('#0c1830') });
  return c;
}

export function contracts(): HTMLCanvasElement {
  const [c, x] = makeCanvas(W, H);
  wall(x, W, 0, 320, '#141c2e', '#0a0f1a', 8, 110);
  ceiling(x, 30, '#8fe9ff', [200, 1000]);
  floor(x, W, H, 320, 600, '#141a28', '#04060a', '#8fe9ff');
  // big holographic board
  const bx = 300, by = 60, bw = 600, bh = 220;
  x.save();
  x.globalCompositeOperation = 'lighter';
  rrect(x, bx, by, bw, bh, 10);
  x.fillStyle = lin(x, 0, by, 0, by + bh, [[0, 'rgba(60,170,255,0.22)'], [1, 'rgba(60,170,255,0.08)']]);
  x.fill();
  x.restore();
  x.strokeStyle = 'rgba(143,233,255,0.8)';
  x.lineWidth = 2;
  rrect(x, bx, by, bw, bh, 10);
  x.stroke();
  x.fillStyle = 'rgba(200,245,255,0.95)';
  x.font = `800 22px ${FONT}`;
  x.textAlign = 'left';
  x.fillText('의뢰 게시판  CONTRACTS', bx + 22, by + 34);
  const r = rng(77);
  const kinds = ['화물', '승객', '탐사', '화물', '구조', '탐사'];
  for (let i = 0; i < 6; i++) {
    const y = by + 56 + i * 26;
    x.fillStyle = 'rgba(143,233,255,0.12)';
    x.fillRect(bx + 16, y, bw - 32, 20);
    x.fillStyle = ['#ffd38a', '#9be38a', '#c9b6ff'][i % 3];
    x.font = `700 14px ${FONT}`;
    x.fillText(kinds[i], bx + 26, y + 15);
    x.fillStyle = 'rgba(210,240,255,0.75)';
    for (let k = 0; k < 4; k++) x.fillRect(bx + 80 + k * 110 + r() * 10, y + 8, 50 + r() * 40, 4);
    x.fillStyle = '#8fe9ff';
    x.fillText(`${(300 + r() * 600) | 0}`, bx + bw - 70, y + 15);
  }
  // scan lines
  x.save();
  x.globalCompositeOperation = 'lighter';
  for (let y = by; y < by + bh; y += 4) rect(x, bx, y, bw, 1, 'rgba(143,233,255,0.05)');
  x.restore();
  glow(x, bx + bw / 2, by + bh / 2, 420, '#3aa8ff', 0.22);
  // projector beam from floor
  cone(x, bx + bw / 2, by + bh, 600, 60, 70, '#3aa8ff', 0.0);
  x.save();
  x.globalCompositeOperation = 'lighter';
  poly(x, [bx + 40, by + bh, bx + bw - 40, by + bh, bx + bw / 2 + 30, 340, bx + bw / 2 - 30, 340], lin(x, 0, by + bh, 0, 340, [[0, 'rgba(80,190,255,0.16)'], [1, 'rgba(80,190,255,0.02)']]));
  x.restore();
  rrect(x, bx + bw / 2 - 50, 330, 100, 24, 6);
  x.fillStyle = '#1a2234';
  x.fill();
  glow(x, bx + bw / 2, 334, 60, '#8fe9ff', 0.6);
  reflect(x, bx + bw / 2, 330, H, 260, '#3aa8ff', 0.12);
  // side kiosks
  for (const kx of [70, 1010]) {
    rrect(x, kx, 170, 120, 170, 10);
    x.fillStyle = lin(x, kx, 0, kx + 120, 0, [[0, '#1a2234'], [1, '#0c1120']]);
    x.fill();
    rect(x, kx + 14, 186, 92, 60, 'rgba(143,233,255,0.25)');
    glow(x, kx + 60, 216, 70, '#8fe9ff', 0.25);
  }
  // crowd
  const crowd: [number, number, number][] = [[380, 420, 130], [470, 430, 140], [560, 414, 120], [660, 432, 146], [760, 418, 126], [840, 436, 150], [250, 440, 150], [960, 444, 156]];
  for (const [px, py, ph] of crowd) person(x, px, py, ph, '#05070c', '#6fc8ff', { side: px < 600 ? 1 : -1, hood: px === 840 });
  post(c, { bloom: 0.7, tint: hex('#0a1a30') });
  return c;
}

export function market(): HTMLCanvasElement {
  const [c, x] = makeCanvas(W, H);
  wall(x, W, 0, 300, '#22182a', '#100c16', 12, 160);
  // arched ceiling with hanging lanterns
  rect(x, 0, 0, W, 40, '#07050a');
  for (let i = 0; i < 9; i++) {
    const lx = 70 + i * 135, ly = 70 + (i % 2) * 16;
    x.strokeStyle = 'rgba(20,16,24,0.9)';
    x.lineWidth = 2;
    x.beginPath();
    x.moveTo(lx, 40);
    x.lineTo(lx, ly - 10);
    x.stroke();
    const col = ['#ffb347', '#ff6f8f', '#ffd38a'][i % 3];
    rrect(x, lx - 9, ly - 10, 18, 24, 7);
    x.fillStyle = col;
    x.fill();
    glow(x, lx, ly, 70, col, 0.45);
  }
  floor(x, W, H, 300, 600, '#2a2026', '#08060a', '#ffb08a');
  // stalls
  const stalls: [number, string, string][] = [[40, '#b83a4a', '#ffe0c0'], [300, '#2a7a8a', '#d8fff8'], [560, '#c88a2a', '#fff0c8'], [820, '#6a3aa8', '#f0e0ff']];
  stalls.forEach(([sx, awn, light], k) => {
    const w = 240;
    // back booth
    rect(x, sx, 140, w, 170, lin(x, 0, 140, 0, 310, [[0, '#1a1418'], [1, '#0c0a0e']]));
    // shelves of goods
    const r = rng(k * 13 + 5);
    for (let s = 0; s < 3; s++) {
      rect(x, sx + 12, 180 + s * 38, w - 24, 4, '#3a2e2a');
      for (let g = 0; g < 9; g++) {
        const gx = sx + 18 + g * 24, gh = 12 + r() * 16;
        x.fillStyle = ['#e8c06a', '#8fd0ff', '#9be38a', '#ff8f6b', '#c9b6ff'][Math.floor(r() * 5)];
        rrect(x, gx, 180 + s * 38 - gh, 16, gh, 3);
        x.fill();
      }
    }
    glow(x, sx + w / 2, 200, 140, light, 0.2);
    // counter
    rect(x, sx - 6, 270, w + 12, 50, lin(x, 0, 270, 0, 320, [[0, '#5a3a2a'], [1, '#22140e']]));
    rect(x, sx - 6, 268, w + 12, 6, '#8a5a3a');
    // striped awning
    x.save();
    poly(x, [sx - 14, 120, sx + w + 14, 120, sx + w + 24, 150, sx - 24, 150]);
    x.clip();
    for (let i = 0; i < 12; i++) rect(x, sx - 30 + i * 26, 110, 13, 50, i % 2 ? awn : '#f2ead8');
    rect(x, sx - 30, 110, w + 60, 50, lin(x, 0, 120, 0, 150, [[0, 'rgba(255,255,255,0.15)'], [1, 'rgba(0,0,0,0.4)']]));
    x.restore();
    for (let i = 0; i < 10; i++) {
      x.fillStyle = i % 2 ? awn : '#f2ead8';
      x.beginPath();
      x.arc(sx - 24 + i * ((w + 48) / 9.5) + 12, 150, 12, 0, Math.PI);
      x.fill();
    }
  });
  // neon signs
  neon(x, [120, 96, 210, 96], '#ff6f8f', 3);
  neon(x, [380, 92, 470, 92, 470, 104], '#5affd8', 3);
  neon(x, [640, 98, 720, 98], '#ffd38a', 3);
  neon(x, [900, 94, 990, 94], '#c9b6ff', 3);
  sign(x, 1100, 210, '교역소', '#ff6f8f', 22);
  // steam
  x.save();
  x.globalCompositeOperation = 'lighter';
  const r = rng(3);
  for (let i = 0; i < 26; i++) {
    const sx = 600 + (r() - 0.5) * 140, sy = 260 - r() * 160, sr = 20 + r() * 40;
    x.fillStyle = rad(x, sx, sy, sr, [[0, 'rgba(255,230,210,0.07)'], [1, 'rgba(255,230,210,0)']]);
    x.fillRect(sx - sr, sy - sr, sr * 2, sr * 2);
  }
  x.restore();
  // shopkeepers and crowd
  person(x, 160, 300, 70, '#0a070c', '#ffe0c0', { side: 1 });
  person(x, 690, 300, 66, '#0a070c', '#fff0c8', { side: -1, wide: 1.3 });
  const crowd: [number, number, number, string][] = [[90, 440, 150, '#ffb347'], [250, 420, 128, '#ff6f8f'], [420, 446, 160, '#5affd8'], [540, 416, 120, '#ffd38a'], [780, 436, 148, '#ffb347'], [930, 424, 136, '#c9b6ff'], [1100, 446, 160, '#ff6f8f']];
  for (const [px, py, ph, rim] of crowd) person(x, px, py, ph, '#06040a', rim, { side: px % 2 ? 1 : -1, carry: px === 540 });
  haze(x, 160, 200, '#ff9a6a', 0.07);
  post(c, { bloom: 0.75, tint: hex('#2a1020') });
  return c;
}

export function shipyard(): HTMLCanvasElement {
  const [c, x] = makeCanvas(W, H);
  rect(x, 0, 0, W, H, '#03050b');
  // huge viewport onto space and a planet
  stars(x, 0, 0, W, H, 300, 61);
  nebula(x, 0, 0, W, 300, ['#2a4aa8', '#3a8aa8'], 14, 0.07);
  drawPlanet(x, renderPlanet(520, lookFor('superearth', 0), 3, [-0.3, -0.6, 0.7]), 980, 470, 760);
  // scaffold dock frame
  x.strokeStyle = '#2a3244';
  x.lineWidth = 8;
  for (let i = 0; i <= 6; i++) {
    x.beginPath();
    x.moveTo(120 + i * 160, 30);
    x.lineTo(120 + i * 160, 360);
    x.stroke();
  }
  x.lineWidth = 6;
  for (const y of [40, 360]) {
    x.beginPath();
    x.moveTo(60, y);
    x.lineTo(1140, y);
    x.stroke();
  }
  x.lineWidth = 2;
  x.strokeStyle = 'rgba(70,84,110,0.8)';
  for (let i = 0; i < 6; i++) {
    x.beginPath();
    x.moveTo(120 + i * 160, 40);
    x.lineTo(280 + i * 160, 360);
    x.moveTo(280 + i * 160, 40);
    x.lineTo(120 + i * 160, 360);
    x.stroke();
  }
  // the ship on its cradle
  const hull = lin(x, 0, 140, 0, 270, [[0, '#aab2c0'], [0.35, '#737c8e'], [0.7, '#3e4556'], [1, '#1a1e28']]);
  poly(x, [180, 205, 260, 160, 760, 145, 930, 175, 1010, 205, 930, 238, 760, 262, 260, 252], hull);
  poly(x, [520, 150, 600, 100, 720, 100, 740, 148], lin(x, 0, 100, 0, 150, [[0, '#9aa2b2'], [1, '#4a5266']]));
  rect(x, 640, 108, 70, 14, '#7fd8ff');
  glow(x, 675, 115, 40, '#7fd8ff', 0.5);
  for (let i = 0; i < 9; i++) rect(x, 300 + i * 60, 200, 30, 4, 'rgba(255,214,140,0.85)');
  // engine nozzles
  for (const ey of [180, 228]) {
    x.fillStyle = '#20242e';
    x.beginPath();
    x.ellipse(180, ey, 14, 22, 0, 0, Math.PI * 2);
    x.fill();
    glow(x, 172, ey, 26, '#5ab0ff', 0.4);
  }
  // panel removed: exposed red primer section
  rect(x, 420, 168, 90, 60, '#8a3a2a');
  x.strokeStyle = 'rgba(0,0,0,0.5)';
  x.strokeRect(420, 168, 90, 60);
  // robotic arms with welding sparks
  const arm = (bx: number, by: number, ex: number, ey: number) => {
    x.strokeStyle = '#d8a920';
    x.lineWidth = 12;
    x.lineCap = 'round';
    const mx = (bx + ex) / 2 + 30, my = Math.min(by, ey) - 40;
    x.beginPath();
    x.moveTo(bx, by);
    x.lineTo(mx, my);
    x.lineTo(ex, ey);
    x.stroke();
    x.fillStyle = '#2a2f3a';
    x.beginPath();
    x.arc(mx, my, 9, 0, Math.PI * 2);
    x.fill();
    glow(x, ex, ey, 22, '#ffffff', 0.9);
    glow(x, ex, ey, 90, '#8fd0ff', 0.25);
    const r = rng(bx);
    x.save();
    x.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 40; i++) {
      const a = r() * Math.PI * 1.2 + Math.PI * 0.4, len = 10 + r() * 50;
      x.strokeStyle = rgba(r() < 0.5 ? '#ffd38a' : '#ffffff', 0.4 + r() * 0.5);
      x.lineWidth = 1.5;
      x.beginPath();
      x.moveTo(ex, ey);
      x.lineTo(ex + Math.cos(a) * len, ey + Math.sin(a) * len);
      x.stroke();
    }
    x.restore();
  };
  arm(440, 360, 470, 230);
  arm(840, 40, 800, 150);
  // pressurised gallery foreground
  rect(x, 0, 360, W, 90, lin(x, 0, 360, 0, H, [[0, '#121826'], [1, '#05070c']]));
  rect(x, 0, 356, W, 6, '#3a4458');
  hazardStripe(x, 362, 8);
  for (let i = 0; i < 6; i++) rect(x, 40 + i * 200, 380, 120, 40, 'rgba(143,233,255,0.12)');
  person(x, 200, 450, 120, '#05070c', '#8fd0ff', { side: 1 });
  person(x, 290, 446, 110, '#05070c', '#8fd0ff', { side: 1, wide: 1.2 });
  sign(x, 1040, 400, '조선소 · 3번 도크', '#8fd0ff', 20);
  post(c, { bloom: 0.75, tint: hex('#0a1830') });
  return c;
}

export function academy(): HTMLCanvasElement {
  const [c, x] = makeCanvas(W, H);
  wall(x, W, 0, 320, '#2a1e1a', '#140e0c', 4, 200);
  // tall arched windows with a nebula
  for (const wx of [70, 930]) {
    x.save();
    x.beginPath();
    x.moveTo(wx, 300);
    x.lineTo(wx, 120);
    x.arc(wx + 100, 120, 100, Math.PI, 0);
    x.lineTo(wx + 200, 300);
    x.closePath();
    x.clip();
    rect(x, wx, 0, 200, 300, '#05060f');
    stars(x, wx, 0, 200, 300, 80, wx);
    nebula(x, wx - 50, 0, 300, 300, ['#a85a8a', '#5a6ad8', '#ffb37a'], wx + 3, 0.12);
    x.restore();
    x.strokeStyle = '#5a4030';
    x.lineWidth = 10;
    x.beginPath();
    x.moveTo(wx, 300);
    x.lineTo(wx, 120);
    x.arc(wx + 100, 120, 100, Math.PI, 0);
    x.lineTo(wx + 200, 300);
    x.stroke();
    rect(x, wx + 97, 20, 6, 280, '#5a4030');
    rect(x, wx, 180, 200, 6, '#5a4030');
  }
  // archive shelves glowing with data crystals
  for (const sx of [300, 760]) {
    rect(x, sx, 90, 140, 230, lin(x, 0, 90, 0, 320, [[0, '#3a2a22'], [1, '#1a120e']]));
    const r = rng(sx);
    for (let s = 0; s < 6; s++) {
      rect(x, sx + 8, 110 + s * 34, 124, 3, '#6a4a36');
      for (let k = 0; k < 10; k++) {
        const col = r() < 0.3 ? '#8fe9ff' : r() < 0.5 ? '#c9b6ff' : '#e8c88a';
        rect(x, sx + 12 + k * 12, 110 + s * 34 - 18, 8, 18, col);
        if (r() < 0.2) glow(x, sx + 16 + k * 12, 100 + s * 34, 14, col, 0.5);
      }
    }
  }
  floor(x, W, H, 320, 600, '#3a2a22', '#0c0806', '#e8c88a');
  // central holographic star chart
  const cx = 600, cy = 190;
  glow(x, cx, cy, 260, '#3aa8ff', 0.25);
  x.save();
  x.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 4; i++) {
    x.strokeStyle = rgba('#8fe9ff', 0.55 - i * 0.1);
    x.lineWidth = 1.6;
    x.beginPath();
    x.ellipse(cx, cy, 60 + i * 36, 18 + i * 10, -0.15, 0, Math.PI * 2);
    x.stroke();
  }
  const r = rng(5);
  for (let i = 0; i < 70; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 150;
    const px = cx + Math.cos(a) * d, py = cy + Math.sin(a) * d * 0.45 - 30 + r() * 40;
    rect(x, px, py, 2, 2, 'rgba(200,240,255,0.9)');
  }
  poly(x, [cx - 30, 330, cx + 30, 330, cx + 160, cy, cx - 160, cy], lin(x, 0, 330, 0, cy, [[0, 'rgba(80,190,255,0.18)'], [1, 'rgba(80,190,255,0)']]));
  x.restore();
  glow(x, cx, cy, 30, '#ffffff', 0.9);
  glow(x, cx, cy, 70, '#ffd38a', 0.4);
  // projector plinth and desk
  rrect(x, cx - 60, 322, 120, 30, 8);
  x.fillStyle = '#4a3428';
  x.fill();
  glow(x, cx, 326, 70, '#8fe9ff', 0.5);
  reflect(x, cx, 330, H, 200, '#3aa8ff', 0.15);
  rect(x, 780, 360, 260, 22, lin(x, 0, 360, 0, 382, [[0, '#7a5a40'], [1, '#3a2a1e']]));
  rect(x, 800, 382, 12, 60, '#2a1e16');
  rect(x, 1010, 382, 12, 60, '#2a1e16');
  glow(x, 960, 352, 40, '#ffd38a', 0.6);
  rect(x, 950, 340, 6, 20, '#2a1e16');
  person(x, 900, 370, 72, '#0a0806', '#ffd38a', { side: 1 });
  person(x, 470, 440, 150, '#060404', '#8fe9ff', { side: 1 });
  person(x, 400, 452, 162, '#060404', '#8fe9ff', { side: 1, hood: false, wide: 1.1 });
  sign(x, 600, 46, '화성 성간학회 · 자료 접수', '#e8c88a', 20);
  haze(x, 120, 200, '#ffd8a8', 0.05);
  post(c, { bloom: 0.7, tint: hex('#201410') });
  return c;
}

export function broker(): HTMLCanvasElement {
  const [c, x] = makeCanvas(W, H);
  wall(x, W, 0, 330, '#101814', '#070a08', 22, 90);
  // pipes and cables across the ceiling
  for (let i = 0; i < 5; i++) {
    x.strokeStyle = ['#1a221e', '#24302a', '#0e1410'][i % 3];
    x.lineWidth = 10 + i * 3;
    x.beginPath();
    x.moveTo(0, 20 + i * 14);
    x.bezierCurveTo(300, 60 + i * 20, 800, 10 + i * 10, W, 40 + i * 12);
    x.stroke();
  }
  floor(x, W, H, 330, 600, '#121a16', '#030504', '#7dffb0');
  // wall of monitors
  const r = rng(9);
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 6; col++) {
      const mx = 300 + col * 100 + (row % 2) * 20, my = 80 + row * 68;
      rrect(x, mx, my, 88, 58, 4);
      x.fillStyle = '#050806';
      x.fill();
      const tint = r() < 0.2 ? '#ffb347' : r() < 0.15 ? '#ff5a6a' : '#7dffb0';
      x.save();
      x.globalCompositeOperation = 'lighter';
      rect(x, mx + 4, my + 4, 80, 50, rgba(tint, 0.18));
      for (let l = 0; l < 6; l++) rect(x, mx + 8, my + 10 + l * 7, 20 + r() * 56, 2, rgba(tint, 0.7));
      x.restore();
      glow(x, mx + 44, my + 29, 70, tint, 0.12);
    }
  }
  // counter with the broker
  person(x, 600, 330, 150, '#030504', '#7dffb0', { hood: true, side: -1, wide: 1.2 });
  glow(x, 606, 238, 6, '#c9b6ff', 1);
  rect(x, 240, 320, 720, 70, lin(x, 0, 320, 0, 390, [[0, '#26302a'], [1, '#0a0e0c']]));
  rect(x, 240, 316, 720, 8, '#3a4a40');
  neon(x, [250, 322, 950, 322], '#7dffb0', 1.5, 0.7);
  // data chips on the counter
  for (let i = 0; i < 6; i++) {
    rect(x, 420 + i * 40, 306, 24, 10, '#1a2a22');
    glow(x, 432 + i * 40, 308, 10, i % 2 ? '#8fe9ff' : '#7dffb0', 0.8);
  }
  // neon sign
  x.save();
  x.font = `900 46px ${FONT}`;
  x.textAlign = 'center';
  x.shadowColor = '#ff5ad8';
  x.shadowBlur = 24;
  x.fillStyle = '#ffd8f4';
  x.fillText('DATA', 1060, 120);
  x.restore();
  glow(x, 1060, 104, 120, '#ff5ad8', 0.25);
  x.save();
  x.font = `700 18px ${FONT}`;
  x.textAlign = 'center';
  x.fillStyle = '#ffd8f4';
  x.fillText('자료 삽니다 · 묻지 않음', 1060, 150);
  x.restore();
  // dripping condensation and a hanging bulb
  x.strokeStyle = '#111';
  x.lineWidth = 2;
  x.beginPath();
  x.moveTo(160, 0);
  x.lineTo(160, 140);
  x.stroke();
  glow(x, 160, 146, 90, '#ffb347', 0.5);
  cone(x, 160, 146, 20, 260, 280, '#ffb347', 0.06);
  for (let i = 0; i < 30; i++) rect(x, r() * W, r() * 300, 1, 6 + r() * 14, 'rgba(160,255,200,0.12)');
  reflect(x, 600, 390, H, 300, '#7dffb0', 0.1);
  reflect(x, 1060, 330, H, 60, '#ff5ad8', 0.15);
  person(x, 120, 452, 170, '#020302', '#ffb347', { side: 1, hood: true });
  post(c, { bloom: 0.8, vignette: 0.7, tint: hex('#06180e') });
  return c;
}

export function tavern(): HTMLCanvasElement {
  const [c, x] = makeCanvas(W, H);
  wall(x, W, 0, 300, '#2a1a14', '#140c08', 31, 180);
  // panoramic window with a ringed planet
  spaceWindow(x, 620, 40, 540, 200, 33, (ctx) => {
    nebula(ctx, 620, 40, 540, 200, ['#d86a5a', '#6a5ad8', '#ffb37a'], 2, 0.12);
    const sprite = renderPlanet(220, lookFor('gas', 2), 7, [-0.7, -0.2, 0.68]);
    ctx.save();
    ctx.strokeStyle = 'rgba(240,220,190,0.45)';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.ellipse(950, 150, 190, 34, -0.2, Math.PI, Math.PI * 2);
    ctx.stroke();
    drawPlanet(ctx, sprite, 950, 150, 200);
    ctx.beginPath();
    ctx.ellipse(950, 150, 190, 34, -0.2, 0, Math.PI);
    ctx.stroke();
    ctx.restore();
  }, { bars: 2, frame: '#3a261c' });
  // back bar shelves with bottles
  rect(x, 40, 60, 520, 200, lin(x, 0, 60, 0, 260, [[0, '#1a100c'], [1, '#0c0806']]));
  const r = rng(12);
  for (let s = 0; s < 3; s++) {
    const sy = 120 + s * 56;
    neon(x, [50, sy + 4, 550, sy + 4], '#ffb347', 1.4, 0.6);
    rect(x, 50, sy, 500, 6, '#4a2e1e');
    for (let b = 0; b < 16; b++) {
      const bx = 62 + b * 30 + r() * 6, bh = 26 + r() * 20;
      const col = ['#5affb0', '#ff6f8f', '#ffd38a', '#8fd0ff', '#c9b6ff', '#ff9a4a'][Math.floor(r() * 6)];
      x.save();
      x.globalAlpha = 0.85;
      rrect(x, bx, sy - bh, 14, bh, [4, 4, 2, 2]);
      x.fillStyle = lin(x, bx, 0, bx + 14, 0, [[0, rgba(col, 0.5)], [0.4, rgba(col, 0.95)], [1, rgba(col, 0.35)]]);
      x.fill();
      x.restore();
      rect(x, bx + 4, sy - bh - 10, 6, 12, rgba(col, 0.6));
      glow(x, bx + 7, sy - bh / 2, 18, col, 0.18);
    }
  }
  // pendant lamps
  for (const lx of [150, 330, 510]) {
    x.strokeStyle = '#0a0604';
    x.lineWidth = 2;
    x.beginPath();
    x.moveTo(lx, 0);
    x.lineTo(lx, 50);
    x.stroke();
    poly(x, [lx - 22, 64, lx + 22, 64, lx + 10, 48, lx - 10, 48], '#3a2418');
    glow(x, lx, 66, 110, '#ffb347', 0.45);
    cone(x, lx, 64, 44, 200, 250, '#ffb347', 0.08);
  }
  floor(x, W, H, 300, 600, '#2a1a12', '#080402', '#ffb37a');
  // bar counter
  rect(x, 0, 300, 700, 80, lin(x, 0, 300, 0, 380, [[0, '#6a3e26'], [0.2, '#3a2214'], [1, '#160c06']]));
  rect(x, 0, 294, 700, 10, lin(x, 0, 294, 0, 304, [[0, '#c88a5a'], [1, '#6a4028']]));
  for (const gx of [120, 260, 420, 560]) {
    rrect(x, gx, 274, 16, 22, 3);
    x.fillStyle = 'rgba(255,200,120,0.6)';
    x.fill();
    glow(x, gx + 8, 286, 20, '#ffb347', 0.4);
  }
  // bartender and patrons on stools
  person(x, 300, 300, 120, '#0a0604', '#ffb347', { side: 1 });
  for (const [px, ph, rim] of [[140, 170, '#ffb347'], [420, 176, '#ff6f8f'], [560, 166, '#ffb347']] as [number, number, string][]) {
    person(x, px, 420, ph, '#050302', rim, { side: px < 300 ? 1 : -1 });
    rect(x, px - 3, 420, 6, 30, '#1a0e08');
  }
  // jukebox
  rrect(x, 800, 250, 90, 150, [40, 40, 6, 6]);
  x.fillStyle = lin(x, 800, 250, 890, 400, [[0, '#8a2a4a'], [0.5, '#4a3a7a'], [1, '#1a6a5a']]);
  x.fill();
  rrect(x, 812, 268, 66, 70, 30);
  x.fillStyle = 'rgba(10,6,10,0.7)';
  x.fill();
  glow(x, 845, 300, 110, '#ff6f8f', 0.18);
  neon(x, [812, 300, 812, 268], '#ff6f8f', 2, 0.7);
  neon(x, [878, 300, 878, 268], '#5affd8', 2, 0.7);
  // table with two figures in the window light
  rect(x, 940, 340, 160, 12, '#4a2e1e');
  rect(x, 1015, 352, 10, 70, '#2a1a10');
  person(x, 930, 440, 140, '#050302', '#a8b8ff', { side: 1 });
  person(x, 1120, 440, 140, '#050302', '#a8b8ff', { side: -1, hood: true });
  reflect(x, 330, 380, H, 260, '#ffb347', 0.1);
  sign(x, 330, 26, '주점 · 마지막 정박', '#ffb347', 18);
  haze(x, 40, 260, '#ffb070', 0.07);
  post(c, { bloom: 0.8, tint: hex('#201006') });
  return c;
}
