// Painted station exteriors (1600×360) and planet portraits (1200×450).
import type { BodyKind, Economy } from '../../types';
import { type Ctx, glow, hex, lin, makeCanvas, nebula, poly, post, rad, rect, rgba, rng, stars } from './kit';
import { type Look, drawPlanet, lookFor, lookForBody, renderPlanet } from './planet';

/** Irregular shaded asteroid lit from the upper left. */
export function rock(x: Ctx, cx: number, cy: number, r: number, seed: number, tint = '#8a7a6a'): void {
  const rr = rng(seed);
  const n = 9 + Math.floor(rr() * 5);
  x.beginPath();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const d = r * (0.7 + rr() * 0.35);
    const px = cx + Math.cos(a) * d, py = cy + Math.sin(a) * d * 0.85;
    if (i) x.lineTo(px, py);
    else x.moveTo(px, py);
  }
  x.closePath();
  const [tr, tg, tb] = hex(tint);
  x.fillStyle = rad(x, cx - r * 0.45, cy - r * 0.45, r * 1.6, [[0, `rgb(${tr},${tg},${tb})`], [0.5, `rgb(${tr * 0.45},${tg * 0.45},${tb * 0.45})`], [1, 'rgb(6,6,8)']]);
  x.fill();
  x.save();
  x.clip();
  for (let i = 0; i < 4; i++) {
    const px = cx + (rr() - 0.5) * r, py = cy + (rr() - 0.5) * r, s = r * (0.1 + rr() * 0.2);
    x.fillStyle = 'rgba(0,0,0,0.3)';
    x.beginPath();
    x.arc(px, py, s, 0, Math.PI * 2);
    x.fill();
  }
  x.restore();
}

function asteroidField(x: Ctx, W: number, H: number, seed: number, count: number, tint: string): void {
  const r = rng(seed);
  const items: [number, number, number][] = [];
  for (let i = 0; i < count; i++) {
    const t = r();
    const px = r() * W;
    const py = H * (0.55 + (r() - 0.5) * 0.5 + Math.sin(px / W * 3 + seed) * 0.08);
    items.push([px, py, 1 + Math.pow(t, 5) * 46]);
  }
  items.sort((a, b) => a[2] - b[2]);
  for (const [px, py, s] of items) {
    if (s < 3) {
      x.fillStyle = rgba(tint, 0.5);
      x.fillRect(px, py, s, s);
    } else rock(x, px, py, s, Math.floor(px * 7 + py), tint);
  }
}

const ECON_LOOK: Record<Economy, BodyKind> = { core: 'superearth', mining: 'rocky', agri: 'superearth', research: 'gas', frontier: 'rocky' };
const ECON_LIGHT: Record<Economy, string> = { core: '#ffd38a', mining: '#ffb060', agri: '#b8ff9a', research: '#c9b6ff', frontier: '#ff9a7a' };

export function exterior(bodyId: string, kind: BodyKind, economy: Economy, accent: string, seed: number): HTMLCanvasElement {
  const W = 1600, H = 360;
  const [c, x] = makeCanvas(W, H);
  rect(x, 0, 0, W, H, lin(x, 0, 0, W, H, [[0, '#04060e'], [1, '#080512']]));
  nebula(x, 0, 0, W, H, economy === 'research' ? ['#6a3aa8', '#3a6ad8'] : economy === 'frontier' ? ['#a83a3a', '#d8803a'] : ['#2a4aa8', '#7a3a8a'], seed, 0.09);
  stars(x, 0, 0, W, H, 520, seed + 1);
  const light: [number, number, number] = [0.75, -0.4, 0.55];
  glow(x, W - 60, 30, 260, '#fff0d0', 0.35);
  // background companions
  if (bodyId === 'luna') drawPlanet(x, renderPlanet(180, { palette: [hex('#3a5a3a'), hex('#7a8a5a'), hex('#c0b890'), hex('#ffffff')], ocean: hex('#0e3a7a'), sea: 0.55, clouds: 0.65, atmo: hex('#8fc8ff'), atmoA: 0.6 }, 4, light), 820, 96, 110);
  if (bodyId === 'callisto') drawPlanet(x, renderPlanet(320, lookFor('gas', 0), 2, light), 760, 120, 260);
  // host world or field
  if (kind === 'belt') {
    asteroidField(x, W, H, seed + 5, 260, economy === 'research' ? '#8a8aa8' : '#9a8a78');
  } else if (DEEP_KINDS.includes(kind)) {
    // deep-sky stations hang in front of nebulae, clusters, pulsars and giant stars
    x.save();
    x.translate(-120, -45);
    x.scale(1.1, 1);
    deepScene(x, 1200, 450, kind, seed);
    x.restore();
  } else if (kind === 'gas' || kind === 'superearth') {
    drawPlanet(x, renderPlanet(620, lookFor(kind, seed), seed, light), 380, 900, 1500);
  } else {
    let look: Look;
    if (kind === 'moon') look = lookFor('moon', seed);
    else if (bodyId === 'mars' || bodyId === 'proxima_b') look = lookForBody(bodyId, kind, seed);
    else look = lookFor(kind === 'rocky' && economy === 'agri' ? 'superearth' : kind === 'rocky' ? 'rocky' : ECON_LOOK[economy], seed);
    drawPlanet(x, renderPlanet(620, look, seed, light), 380, 900, 1500);
  }
  // the station: a rotating ring habitat
  const sx = 1180, sy = 170;
  const lights = ECON_LIGHT[economy];
  x.save();
  x.translate(sx, sy);
  x.rotate(-0.12);
  // solar arrays
  for (const side of [-1, 1]) {
    for (let k = 0; k < 2; k++) {
      const px = side * (210 + k * 90) - 40, py = -18;
      x.fillStyle = lin(x, px, py, px + 80, py + 36, [[0, '#2a4a8a'], [0.5, '#4a7ac8'], [1, '#1a2a5a']]);
      x.fillRect(px, py, 80, 36);
      x.strokeStyle = 'rgba(150,190,255,0.5)';
      x.lineWidth = 1;
      for (let g = 1; g < 4; g++) {
        x.beginPath();
        x.moveTo(px + g * 20, py);
        x.lineTo(px + g * 20, py + 36);
        x.stroke();
      }
      x.strokeRect(px, py, 80, 36);
    }
    x.fillStyle = '#5a6276';
    x.fillRect(side > 0 ? 150 : -340, -3, 190, 6);
  }
  // back half of ring
  const ring = (front: boolean) => {
    x.lineWidth = 26;
    x.strokeStyle = lin(x, 0, -60, 0, 60, [[0, '#d8dee8'], [0.5, '#7a8296'], [1, '#2a2f3a']]);
    x.beginPath();
    x.ellipse(0, 0, 160, 46, 0, front ? 0 : Math.PI, front ? Math.PI : Math.PI * 2);
    x.stroke();
    x.lineWidth = 2;
    x.strokeStyle = 'rgba(0,0,0,0.35)';
    x.beginPath();
    x.ellipse(0, 0, 160, 46, 0, front ? 0 : Math.PI, front ? Math.PI : Math.PI * 2);
    x.stroke();
    const r = rng(seed + (front ? 1 : 2));
    for (let i = 0; i < 40; i++) {
      const a = (front ? 0 : Math.PI) + (i / 40) * Math.PI;
      const px = Math.cos(a) * 160, py = Math.sin(a) * 46;
      if (r() < 0.75) {
        x.fillStyle = rgba(lights, front ? 0.95 : 0.5);
        x.fillRect(px - 2, py - 3, 4, 3);
      }
    }
  };
  ring(false);
  // spokes and hub
  x.strokeStyle = '#5a6276';
  x.lineWidth = 6;
  for (const a of [0.4, 1.2, 2.0, 2.75, 3.55, 4.35, 5.1, 5.9]) {
    x.beginPath();
    x.moveTo(0, 0);
    x.lineTo(Math.cos(a) * 156, Math.sin(a) * 44);
    x.stroke();
  }
  x.fillStyle = lin(x, -26, 0, 26, 0, [[0, '#3a4052'], [0.4, '#e6ebf3'], [1, '#262b36']]);
  x.beginPath();
  x.roundRect(-24, -90, 48, 180, 14);
  x.fill();
  for (let i = -70; i <= 70; i += 20) {
    x.fillStyle = rgba(lights, 0.85);
    x.fillRect(-14, i, 28, 3);
  }
  // economy modules
  if (economy === 'agri') for (const a of [-1, 1]) { glow(x, a * 110, 30, 50, '#9be38a', 0.35); x.fillStyle = 'rgba(160,255,170,0.4)'; x.beginPath(); x.arc(a * 110, 34, 18, Math.PI, 0); x.fill(); }
  if (economy === 'research') { x.strokeStyle = '#c8cdd8'; x.lineWidth = 4; x.beginPath(); x.arc(0, -120, 34, 0.2, Math.PI - 0.2); x.stroke(); x.fillRect(-2, -120, 4, 30); glow(x, 0, -100, 30, '#c9b6ff', 0.6); }
  if (economy === 'mining') { x.fillStyle = '#4a3a2e'; x.fillRect(30, 70, 60, 40); glow(x, 60, 110, 60, '#ff8a3a', 0.6); }
  if (economy === 'frontier') { x.fillStyle = '#5a4a3e'; x.fillRect(-90, -70, 40, 26); x.fillRect(60, -60, 30, 20); }
  if (economy === 'core') { x.lineWidth = 14; x.strokeStyle = '#a8b0c0'; x.beginPath(); x.ellipse(0, -60, 100, 28, 0, 0, Math.PI * 2); x.stroke(); }
  ring(true);
  // antenna beacon
  x.fillStyle = '#8a94ad';
  x.fillRect(-2, -130, 4, 40);
  glow(x, 0, -132, 26, accent, 1);
  x.restore();
  // shuttle approaching with engine trail
  x.save();
  x.translate(900, 250);
  x.rotate(-0.35);
  x.globalCompositeOperation = 'lighter';
  x.fillStyle = lin(x, -160, 0, 0, 0, [[0, 'rgba(110,190,255,0)'], [1, 'rgba(110,190,255,0.5)']]);
  x.fillRect(-160, -2, 160, 4);
  x.restore();
  x.save();
  x.translate(900, 250);
  x.rotate(-0.35);
  poly(x, [0, -6, 26, -4, 36, 0, 26, 4, 0, 6], '#d8dee8');
  x.restore();
  glow(x, 900, 250, 22, '#8fd0ff', 0.8);
  post(c, { bloom: 0.6, vignette: 0.35, tint: hex('#0a1428') });
  return c;
}

/** Deep-sky portraits: nebulae, clusters, black holes, pulsars and giant stars. */
export function deepScene(x: Ctx, W: number, H: number, kind: BodyKind, seed: number): void {
  const r = rng(seed * 13 + 5);
  const px = 760, py = 225;
  if (kind === 'nebula') {
    const sets = [['#ff6a8a', '#ffb060'], ['#4ad0c0', '#3a6aff'], ['#ff7ad0', '#7a5aff'], ['#ff9a4a', '#ff4a6a']];
    for (let i = 0; i < 5; i++) nebula(x, 0, 0, W, H, sets[(seed + i) % sets.length], seed + i * 7, 0.16);
    // dark dust pillars rising into the glow
    for (let i = 0; i < 3; i++) {
      const bx = 420 + i * 180 + r() * 60, top = 90 + r() * 120, w = 40 + r() * 50;
      x.fillStyle = lin(x, 0, top, 0, H, [[0, 'rgba(10,6,14,0.55)'], [0.25, 'rgba(14,8,18,0.9)'], [1, 'rgba(8,4,10,0.95)']]);
      x.beginPath();
      x.moveTo(bx - w, H);
      x.quadraticCurveTo(bx - w * 0.7, top + 60, bx - w * 0.2, top);
      x.quadraticCurveTo(bx + w * 0.3, top - 12, bx + w * 0.5, top + 40);
      x.quadraticCurveTo(bx + w * 0.8, top + 140, bx + w, H);
      x.fill();
      glow(x, bx, top + 4, 26, '#ffe0c0', 0.5);
    }
    for (let i = 0; i < 7; i++) glow(x, 300 + r() * 800, 60 + r() * 330, 6 + r() * 14, '#e8f0ff', 0.9);
  } else if (kind === 'cluster') {
    glow(x, px, py, 320, '#fff0d0', 0.25);
    for (let i = 0; i < 420; i++) {
      const a = r() * Math.PI * 2, d = Math.pow(r(), 1.8) * 300;
      const sx = px + Math.cos(a) * d * 1.2, sy = py + Math.sin(a) * d * 0.8;
      const s = 1 + r() * (d < 80 ? 3 : 2);
      glow(x, sx, sy, s * 3, r() < 0.3 ? '#ffd0a0' : r() < 0.6 ? '#c8d8ff' : '#ffffff', 0.85);
    }
  } else if (kind === 'blackhole') {
    // accretion disk behind, the shadow, the disk in front, and the lensed far side above
    const disk = (from: number, to: number, a: number) => {
      for (let i = 0; i < 9; i++) {
        x.save();
        x.globalCompositeOperation = 'lighter';
        x.strokeStyle = `rgba(255,${150 + i * 10},${60 + i * 15},${a * (1 - i / 10)})`;
        x.lineWidth = 10 - i * 0.6;
        x.beginPath();
        x.ellipse(px, py, 150 + i * 14, 34 + i * 3.4, -0.12, from, to);
        x.stroke();
        x.restore();
      }
    };
    glow(x, px, py, 330, '#ff9a4a', 0.25);
    disk(Math.PI, Math.PI * 2, 0.55);
    x.save();
    x.globalCompositeOperation = 'lighter';
    x.strokeStyle = 'rgba(255,200,140,0.5)';
    x.lineWidth = 16;
    x.beginPath();
    x.ellipse(px, py - 8, 112, 100, -0.12, Math.PI * 1.05, Math.PI * 1.95);
    x.stroke();
    x.restore();
    x.fillStyle = '#000';
    x.beginPath();
    x.arc(px, py, 92, 0, Math.PI * 2);
    x.fill();
    x.strokeStyle = 'rgba(255,230,200,0.85)';
    x.lineWidth = 2.5;
    x.beginPath();
    x.arc(px, py, 95, 0, Math.PI * 2);
    x.stroke();
    disk(0, Math.PI, 0.85);
  } else if (kind === 'neutron') {
    nebula(x, 0, 0, W, H, ['#4a8aff', '#ff8a4a'], seed, 0.16);
    nebula(x, 0, 0, W, H, ['#8a4aff', '#4affd0'], seed + 3, 0.1);
    x.save();
    x.translate(px, py);
    x.rotate(-0.5 + r() * 0.3);
    for (const dir of [1, -1]) {
      x.fillStyle = lin(x, 0, 0, 0, dir * 260, [[0, 'rgba(200,220,255,0.75)'], [1, 'rgba(160,190,255,0)']]);
      x.beginPath();
      x.moveTo(0, 0);
      x.lineTo(-38, dir * 260);
      x.lineTo(38, dir * 260);
      x.closePath();
      x.fill();
    }
    x.restore();
    glow(x, px, py, 90, '#c8d8ff', 0.9);
    glow(x, px, py, 18, '#ffffff', 1);
  } else {
    // giant star filling the sky
    const look = lookFor('giant', seed);
    glow(x, px, py, 420, seed % 2 ? '#ff7a3a' : '#9ab8ff', 0.5);
    drawPlanet(x, renderPlanet(520, look, seed), px + 60, py + 40, 400);
  }
}

const DEEP_KINDS: BodyKind[] = ['nebula', 'cluster', 'blackhole', 'neutron', 'giant'];

export function planetScene(kind: BodyKind, seed: number, id = ''): HTMLCanvasElement {
  const W = 1200, H = 450;
  const [c, x] = makeCanvas(W, H);
  rect(x, 0, 0, W, H, '#03050b');
  const r = rng(seed);
  if (DEEP_KINDS.includes(kind)) {
    stars(x, 0, 0, W, H, 520, seed + 3);
    deepScene(x, W, H, kind, seed);
    post(c, { bloom: 0.6, vignette: 0.5, tint: hex('#08122a') });
    return c;
  }
  nebula(x, 0, 0, W, H, [['#2a4aa8', '#7a3a8a'], ['#a83a5a', '#3a5ad8'], ['#2a8a8a', '#3a3aa8']][seed % 3], seed, 0.1);
  stars(x, 0, 0, W, H, 420, seed + 3);
  // the host star off to the left
  glow(x, -40, 120 + r() * 200, 520, kind === 'whitedwarf' ? '#cfe0ff' : '#ffd38a', 0.35);
  if (kind === 'belt') {
    glow(x, 260, 210, 70, '#fff0c0', 0.9);
    glow(x, 260, 210, 220, '#ffd38a', 0.3);
    x.save();
    x.globalCompositeOperation = 'lighter';
    x.fillStyle = lin(x, 0, 160, 0, 320, [[0, 'rgba(255,210,160,0)'], [0.5, 'rgba(255,210,160,0.12)'], [1, 'rgba(255,210,160,0)']]);
    x.fillRect(0, 160, W, 160);
    x.restore();
    asteroidField(x, W, H, seed, 340, '#a89480');
  } else {
    const look = lookForBody(id, kind, seed);
    const size = kind === 'whitedwarf' ? 120 : kind === 'candidate' ? 230 : 300;
    const light: [number, number, number] = [-0.8, -0.25, 0.55];
    const sprite = renderPlanet(Math.round(size * 1.3), look, seed, light);
    const ringed = id !== 'jupiter' && ((kind === 'gas' && seed % 2 === 1) || kind === 'ice');
    const px = 760, py = 225;
    const ringPath = (from: number, to: number) => {
      x.beginPath();
      x.ellipse(px, py, size * 0.95, size * 0.2, -0.28, from, to);
    };
    if (ringed) {
      x.save();
      x.strokeStyle = rgba(look.palette[2], 0.55);
      x.lineWidth = size * 0.07;
      ringPath(Math.PI, Math.PI * 2);
      x.stroke();
      x.restore();
    }
    drawPlanet(x, sprite, px, py, size);
    if (ringed) {
      x.save();
      x.strokeStyle = rgba(look.palette[2], 0.6);
      x.lineWidth = size * 0.07;
      ringPath(0, Math.PI);
      x.stroke();
      x.strokeStyle = rgba(look.palette[3], 0.35);
      x.lineWidth = 2;
      x.beginPath();
      x.ellipse(px, py, size * 0.8, size * 0.165, -0.28, 0, Math.PI);
      x.stroke();
      x.restore();
    }
    if (kind === 'whitedwarf' || kind === 'browndwarf') glow(x, px, py, size * 1.4, kind === 'whitedwarf' ? '#cfe0ff' : '#ff5a3a', 0.35);
    if (kind === 'candidate') {
      x.save();
      x.setLineDash([6, 10]);
      x.strokeStyle = 'rgba(200,210,240,0.35)';
      x.lineWidth = 2;
      x.beginPath();
      x.arc(px, py, size * 0.62, 0, Math.PI * 2);
      x.stroke();
      x.restore();
    }
    // a small moon for variety
    if (kind !== 'whitedwarf' && seed % 3 === 0) drawPlanet(x, renderPlanet(60, lookFor('moon', seed + 1), seed + 1, light), px - size * 0.9, py - size * 0.35, 44);
  }
  post(c, { bloom: 0.55, vignette: 0.5, tint: hex('#08122a') });
  return c;
}
