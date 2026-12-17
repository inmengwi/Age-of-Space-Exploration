// Story event illustrations (1200×450): one painter per kind of moment
// (a departure at the pier, a council, a memorial, a wreck field, a precursor ring…),
// parameterised by colours, place and seed so each key scene gets its own picture.
import type { BodyKind } from '../../types';
import { type Ctx, cone, floor, glow, hex, lin, makeCanvas, nebula, neon, person, poly, post, rad, rect, rgba, rng, spaceWindow, stars, wall } from './kit';
import { deepScene, rock } from './exterior';
import { drawPlanet, lookFor, lookForBody, renderPlanet } from './planet';

export type Motif =
  | 'dock' | 'hall' | 'memorial' | 'bell' | 'wreck' | 'ring' | 'tower' | 'crystal' | 'signal'
  | 'echo' | 'deep' | 'battle' | 'horizon' | 'cavern' | 'ringshadow';

export interface EventLook {
  m: Motif;
  seed: number;
  /** main accent and secondary colour */
  a?: string;
  b?: string;
  /** planet or deep-sky object in view */
  kind?: BodyKind;
  body?: string;
  /** hall centrepiece: map, wave, mirror, crystal, crown or none */
  holo?: string;
  /** motif variants */
  v?: string;
  /** a count: figures, suns, enemy ships… */
  n?: number;
  lit?: boolean;
}

const W = 1200, H = 450;
const TAU = Math.PI * 2;

// ───────────────────────────── shared pieces

function sky(x: Ctx, seed: number, cols: string[], top = '#03050c', bottom = '#0a0f20', n = 520, neb = 0.1): void {
  rect(x, 0, 0, W, H, lin(x, 0, 0, 0, H, [[0, top], [1, bottom]]));
  nebula(x, 0, 0, W, H, cols, seed, neb);
  stars(x, 0, 0, W, H, n, seed + 1);
}

function planet(x: Ctx, kind: BodyKind, seed: number, px: number, py: number, size: number, body = '', light: [number, number, number] = [-0.7, -0.3, 0.6]): void {
  const look = body ? lookForBody(body, kind, seed) : lookFor(kind, seed);
  drawPlanet(x, renderPlanet(Math.min(560, Math.round(size * 1.2)), look, seed, light), px, py, size);
}

/** Explorer-ship silhouette pointing right, `s` ≈ half length in px. */
function ship(x: Ctx, cx: number, cy: number, s: number, ang = 0, o: { hull?: string; engine?: string; lights?: string; broken?: boolean; hostile?: boolean } = {}): void {
  const k = s / 60;
  x.save();
  x.translate(cx, cy);
  x.rotate(ang);
  x.scale(k, k);
  const hull = o.hull ?? '#9aa6bc';
  const shape = o.hostile
    ? [64, 0, 20, -10, -10, -26, -40, -26, -30, -10, -56, -8, -56, 8, -30, 10, -40, 26, -10, 26, 20, 10]
    : [62, 0, 40, -9, 0, -13, -28, -15, -40, -30, -52, -30, -48, -12, -60, -10, -60, 10, -48, 12, -52, 30, -40, 30, -28, 15, 0, 13, 40, 9];
  if (o.broken) {
    x.save();
    x.beginPath();
    x.rect(-80, -40, 70, 80);
    x.clip();
    x.translate(-12, 8);
    x.rotate(0.35);
    poly(x, shape, lin(x, 0, -30, 0, 30, [[0, hull], [0.5, rgba(hull, 0.55)], [1, '#14161c']]));
    x.restore();
    x.save();
    x.beginPath();
    x.rect(-10, -40, 90, 80);
    x.clip();
    poly(x, shape, lin(x, 0, -30, 0, 30, [[0, hull], [0.5, rgba(hull, 0.55)], [1, '#14161c']]));
    x.restore();
    glow(x, -8, 4, 16, '#ff7a3a', 0.6);
  } else {
    poly(x, shape, lin(x, 0, -30, 0, 30, [[0, hull], [0.45, rgba(hull, 0.75)], [1, '#14161c']]));
    x.strokeStyle = 'rgba(255,255,255,0.18)';
    x.lineWidth = 1.2 / k;
    x.beginPath();
    x.moveTo(-26, -6);
    x.lineTo(40, -4);
    x.stroke();
    x.fillStyle = rgba(o.lights ?? '#9feaff', 0.9);
    x.fillRect(30, -3, 10, 2);
    glow(x, -62, 0, 26, o.engine ?? '#6fd8ff', 0.9);
    glow(x, -62, 0, 8, '#ffffff', 0.9);
    glow(x, 46, 0, 5, o.lights ?? '#9feaff', 0.8);
  }
  x.restore();
}

/** Ragged horizon: fills from a noisy ridge line down to the bottom. */
function ridge(x: Ctx, y0: number, amp: number, fill: string | CanvasGradient, seed: number, freq = 0.006): void {
  const r = rng(seed);
  const ph = r() * 100;
  x.beginPath();
  x.moveTo(0, H);
  for (let px = 0; px <= W; px += 6) {
    const n = Math.sin(px * freq + ph) * 0.5 + Math.sin(px * freq * 2.7 + ph * 2) * 0.3 + Math.sin(px * freq * 7.3 + ph * 3) * 0.12;
    x.lineTo(px, y0 - n * amp);
  }
  x.lineTo(W, H);
  x.closePath();
  x.fillStyle = fill;
  x.fill();
}

/** Row of standing figures between x0 and x1 at baseline y. */
function crowd(x: Ctx, x0: number, x1: number, y: number, h: number, n: number, seed: number, body: string, rim: string): void {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const px = x0 + ((i + 0.5) / n) * (x1 - x0) + (r() - 0.5) * 14;
    person(x, px, y + (r() - 0.5) * 6, h * (0.88 + r() * 0.22), body, rim, { side: px < W / 2 ? 1 : -1, hood: r() < 0.25, wide: 0.9 + r() * 0.3 });
  }
}

/** Precursor ring: a thick torus with glyph segments, lit or dead. */
function ringGate(x: Ctx, cx: number, cy: number, rr: number, col: string, lit: boolean, tilt = 0.32): void {
  x.save();
  x.translate(cx, cy);
  x.scale(1, tilt + 0.55);
  x.lineWidth = rr * 0.16;
  x.strokeStyle = lin(x, 0, -rr, 0, rr, [[0, '#5a6070'], [0.5, '#2a2d36'], [1, '#0c0d12']]);
  x.beginPath();
  x.arc(0, 0, rr, 0, TAU);
  x.stroke();
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * TAU;
    const on = lit || i % 9 === 0;
    x.strokeStyle = rgba(on && lit ? col : '#8a90a0', on ? (lit ? 0.95 : 0.25) : 0.12);
    x.lineWidth = 3;
    x.beginPath();
    x.arc(0, 0, rr, a, a + 0.09);
    x.stroke();
  }
  x.restore();
  if (lit) {
    x.save();
    x.globalCompositeOperation = 'lighter';
    x.translate(cx, cy);
    x.scale(1, tilt + 0.55);
    x.fillStyle = rad(x, 0, 0, rr * 0.92, [[0, rgba(col, 0.55)], [0.6, rgba(col, 0.18)], [1, rgba(col, 0)]]);
    x.beginPath();
    x.arc(0, 0, rr * 0.92, 0, TAU);
    x.fill();
    x.strokeStyle = rgba(col, 0.6);
    x.lineWidth = 4;
    x.beginPath();
    x.arc(0, 0, rr * 0.84, 0, TAU);
    x.stroke();
    x.restore();
    glow(x, cx, cy - rr * (tilt + 0.55), rr * 0.3, col, 0.4);
  } else {
    x.save();
    x.translate(cx, cy);
    x.scale(1, tilt + 0.55);
    x.fillStyle = 'rgba(0,0,0,0.75)';
    x.beginPath();
    x.arc(0, 0, rr * 0.86, 0, TAU);
    x.fill();
    x.restore();
  }
}

/** Expanding radio-wave arcs from a point. */
function waves(x: Ctx, cx: number, cy: number, col: string, n = 6, step = 40, a0 = -0.9, a1 = 0.9): void {
  x.save();
  x.globalCompositeOperation = 'lighter';
  for (let i = 1; i <= n; i++) {
    x.strokeStyle = rgba(col, 0.55 * (1 - i / (n + 1)));
    x.lineWidth = 2.2;
    x.beginPath();
    x.arc(cx, cy, i * step, a0, a1);
    x.stroke();
  }
  x.restore();
}

/** Floating holographic display above a point. */
function holo(x: Ctx, cx: number, cy: number, w: number, kind: string, col: string, seed: number): void {
  const r = rng(seed);
  x.save();
  x.globalCompositeOperation = 'lighter';
  x.fillStyle = lin(x, 0, cy + w * 0.5, 0, cy - w * 0.5, [[0, rgba(col, 0.28)], [1, rgba(col, 0)]]);
  poly(x, [cx - 14, cy + w * 0.6, cx + 14, cy + w * 0.6, cx + w * 0.6, cy - w * 0.4, cx - w * 0.6, cy - w * 0.4]);
  x.fill();
  x.restore();
  if (kind === 'wave') {
    const pts: number[] = [];
    for (let i = 0; i <= 60; i++) {
      const t = i / 60;
      pts.push(cx - w / 2 + t * w, cy - w * 0.12 + Math.sin(t * 22 + seed) * Math.sin(t * Math.PI) * w * 0.12 * (0.6 + r() * 0.5));
    }
    neon(x, pts, col, 2);
  } else if (kind === 'map') {
    for (let i = 0; i < 26; i++) glow(x, cx + (r() - 0.5) * w, cy - w * 0.12 + (r() - 0.5) * w * 0.36, 4 + r() * 5, col, 0.9);
    x.save();
    x.strokeStyle = rgba(col, 0.4);
    x.setLineDash([4, 6]);
    x.beginPath();
    x.ellipse(cx, cy - w * 0.12, w * 0.5, w * 0.16, 0, 0, TAU);
    x.stroke();
    x.restore();
  } else if (kind === 'mirror' || kind === 'crystal') {
    const s = w * 0.18;
    poly(x, [cx, cy - w * 0.12 - s * 1.6, cx + s, cy - w * 0.12, cx, cy - w * 0.12 + s * 1.2, cx - s, cy - w * 0.12], lin(x, cx - s, 0, cx + s, 0, [[0, rgba(col, 0.25)], [0.5, rgba('#ffffff', 0.7)], [1, rgba(col, 0.35)]]));
    glow(x, cx, cy - w * 0.12, w * 0.5, col, 0.55);
  } else if (kind === 'crown') {
    neon(x, [cx - w * 0.3, cy - w * 0.05, cx - w * 0.3, cy - w * 0.3, cx - w * 0.15, cy - w * 0.15, cx, cy - w * 0.36, cx + w * 0.15, cy - w * 0.15, cx + w * 0.3, cy - w * 0.3, cx + w * 0.3, cy - w * 0.05, cx - w * 0.3, cy - w * 0.05], col, 2.4);
  }
}

// ───────────────────────────── motifs

function dock(x: Ctx, o: EventLook): void {
  const a = o.a ?? '#5ee7ff';
  wall(x, W, 0, 300, '#141b2c', '#0b101c', o.seed, 140);
  spaceWindow(x, 120, 30, 960, 230, o.seed, (c) => {
    nebula(c, 120, 30, 960, 230, ['#2a4aa8', '#7a3a8a'], o.seed, 0.1);
    planet(c, o.kind ?? 'superearth', o.seed, 820, 330, 520, o.body ?? '', [-0.4, -0.6, 0.6]);
    ship(c, 520, 140, 150, -0.02, { hull: '#b8c2d6', engine: a });
  }, { r: 6, bars: 5, frame: '#1c2436' });
  floor(x, W, H, 300, 600, '#18203a', '#06080f', a);
  rect(x, 0, 292, W, 10, lin(x, 0, 0, W, 0, [[0, rgba(a, 0.1)], [0.5, rgba(a, 0.5)], [1, rgba(a, 0.1)]]));
  for (let i = 0; i < 6; i++) cone(x, 160 + i * 180, 0, 20, 160, 300, '#cfe8ff', 0.05);
  const n = o.n ?? 1;
  for (let i = 0; i < n; i++) {
    const px = 520 + i * 70 - (n - 1) * 35;
    person(x, px, 420, 120 - i * 6, '#05070c', i === 0 ? a : '#ffc46b', { side: i % 2 ? 1 : -1 });
    if (o.v === 'android' && i === 0) {
      glow(x, px + 3, 420 - 108, 10, a, 0.9);
      neon(x, [px - 6, 420 - 70, px - 6, 420 - 30], a, 1.2, 0.7);
    }
  }
}

function hall(x: Ctx, o: EventLook): void {
  const a = o.a ?? '#ffc46b', b = o.b ?? '#3a2a24';
  const r = rng(o.seed);
  rect(x, 0, 0, W, H, lin(x, 0, 0, 0, H, [[0, '#07080e'], [1, '#120e12']]));
  // vaulted back wall with tall windows or banners
  wall(x, W, 0, 300, b, '#0a0a10', o.seed, 160);
  for (let i = 0; i < 5; i++) {
    const bx = 180 + i * 210;
    if (o.v === 'ropes') {
      for (let k = 0; k < 14; k++) {
        const rx = bx - 80 + k * 12 + r() * 6;
        x.strokeStyle = rgba(k === 7 && i === 2 ? '#ffffff' : a, k === 7 && i === 2 ? 0.25 : 0.45);
        x.lineWidth = 2;
        x.beginPath();
        x.moveTo(rx, 0);
        x.quadraticCurveTo(rx + 8, 120, rx + (r() - 0.5) * 10, 160 + r() * 100);
        x.stroke();
      }
    } else if (o.v === 'cave') {
      for (let k = 0; k < 9; k++) {
        const ix = bx - 100 + k * 24 + r() * 10, ih = 40 + r() * 130;
        poly(x, [ix - 8, 0, ix + 8, 0, ix, ih], lin(x, 0, 0, 0, ih, [[0, rgba(a, 0.35)], [1, rgba('#ffffff', 0.05)]]));
      }
    } else if (o.v === 'windows') {
      spaceWindow(x, bx - 50, 26, 100, 220, o.seed + i, (c) => {
        nebula(c, bx - 50, 26, 100, 220, ['#2a4aa8', '#7a3a8a'], o.seed + i, 0.12);
        if (i === 2) glow(c, bx, 110, 60, '#cfe0ff', 0.5);
      }, { r: 46, bars: 1, frame: '#1c2232' });
      cone(x, bx, 240, 100, 260, 120, a, 0.08);
    } else {
      x.fillStyle = lin(x, 0, 30, 0, 240, [[0, rgba(a, 0.55)], [1, rgba(a, 0.12)]]);
      poly(x, [bx - 34, 30, bx + 34, 30, bx + 34, 210, bx, 240, bx - 34, 210]);
      x.fill();
      x.strokeStyle = rgba(a, 0.8);
      x.lineWidth = 2;
      x.stroke();
      glow(x, bx, 120, 70, a, 0.12);
    }
  }
  // tiered seats in a ring with silhouettes
  floor(x, W, H, 300, 600, '#151420', '#050508', a);
  for (let t = 0; t < 3; t++) {
    const y = 300 + t * 38;
    x.fillStyle = lin(x, 0, y - 10, 0, y + 20, [[0, '#2a2632'], [1, '#0a090e']]);
    x.beginPath();
    x.ellipse(600, y + 220, 640 - t * 40, 230, 0, Math.PI * 1.08, Math.PI * 1.92);
    x.lineTo(600, y + 20);
    x.fill();
  }
  const n = o.n ?? 14;
  crowd(x, 60, 470, 345, 74, Math.ceil(n / 2), o.seed + 3, '#07070b', a);
  crowd(x, 730, 1140, 345, 74, Math.floor(n / 2), o.seed + 4, '#07070b', a);
  // the centre: a lit table and a figure standing at it
  cone(x, 600, 0, 40, 260, 400, a, 0.16);
  x.fillStyle = lin(x, 0, 360, 0, 390, [[0, '#3a3440'], [1, '#0a0a0e']]);
  x.beginPath();
  x.ellipse(600, 380, 150, 26, 0, 0, TAU);
  x.fill();
  neon(x, [460, 380, 740, 380], a, 1.2, 0.55);
  const show = o.holo ?? 'map';
  if (show !== 'none') holo(x, 600, 300, 160, show, show === 'crown' ? a : '#5ee7ff', o.seed);
  person(x, 600, 440, 118, '#030305', a, { side: -1 });
}

function memorial(x: Ctx, o: EventLook): void {
  const a = o.a ?? '#ffb36b';
  const r = rng(o.seed);
  wall(x, W, 0, 340, '#1a1a22', '#0b0b10', o.seed, 200);
  if (o.v === 'photos') {
    // a wall of portraits of captains who never came back, one empty cup
    for (let i = 0; i < 46; i++) {
      const fx = 70 + (i % 23) * 47 + r() * 6, fy = 50 + Math.floor(i / 23) * 80 + r() * 10;
      x.fillStyle = '#2a2622';
      x.fillRect(fx, fy, 36, 46);
      x.fillStyle = lin(x, 0, fy, 0, fy + 46, [[0, rgba('#d8c8a8', 0.35)], [1, rgba('#4a3a2a', 0.3)]]);
      x.fillRect(fx + 3, fy + 3, 30, 40);
      x.fillStyle = 'rgba(10,8,6,0.7)';
      x.beginPath();
      x.ellipse(fx + 18, fy + 20, 7, 8, 0, 0, TAU);
      x.fill();
      x.fillRect(fx + 8, fy + 30, 20, 13);
    }
    rect(x, 0, 255, W, 18, lin(x, 0, 255, 0, 273, [[0, '#4a3a2c'], [1, '#1a120c']]));
    for (let i = 0; i < 9; i++) {
      const cx = 140 + i * 115;
      x.fillStyle = rgba('#e8f0ff', 0.32);
      poly(x, [cx - 10, 222, cx + 10, 222, cx + 7, 255, cx - 7, 255]);
      x.fill();
    }
    glow(x, 600, 230, 90, a, 0.35);
  } else {
    // a stone slab or wall cut with rows of names
    const slab = o.v === 'wall' ? [80, 40, 1040, 280] : [420, 40, 360, 300];
    const [sx, sy, sw, sh] = slab;
    x.fillStyle = lin(x, sx, sy, sx + sw, sy + sh, [[0, '#2c2c34'], [0.5, '#141418'], [1, '#08080a']]);
    poly(x, o.v === 'wall' ? [sx, sy, sx + sw, sy, sx + sw, sy + sh, sx, sy + sh] : [sx + 20, sy, sx + sw - 20, sy, sx + sw, sy + 30, sx + sw, sy + sh, sx, sy + sh, sx, sy + 30]);
    x.fill();
    for (let row = 0; row < Math.floor((sh - 50) / 14); row++) {
      const cols = o.v === 'wall' ? 7 : 2;
      for (let cI = 0; cI < cols; cI++) {
        const cw = (sw - 60) / cols;
        const lx = sx + 30 + cI * cw, ly = sy + 50 + row * 14;
        const len = cw * (0.4 + r() * 0.5);
        x.fillStyle = o.v === 'wall' && cI % 2 ? rgba('#ff8a5a', 0.35) : rgba('#c8d0e0', 0.3);
        x.fillRect(lx, ly, len, 2.5);
      }
    }
    x.fillStyle = rgba('#e0e6f0', 0.5);
    x.fillRect(sx + sw * 0.25, sy + 22, sw * 0.5, 4);
  }
  floor(x, W, H, 340, 600, '#141218', '#050406', a);
  // candles / grain offerings at the base
  for (let i = 0; i < 18; i++) {
    const cx = 360 + r() * 480, cy = 350 + r() * 30;
    x.fillStyle = '#d8ccb0';
    x.fillRect(cx - 2, cy - 10, 4, 10);
    glow(x, cx, cy - 13, 14, a, 0.75);
  }
  glow(x, 600, 360, 260, a, 0.12);
  person(x, 600 + (o.n ?? 0) * 80, 446, 132, '#040406', a, { side: 1 });
}

function bell(x: Ctx, o: EventLook): void {
  const a = o.a ?? '#8fe8ff';
  const r = rng(o.seed);
  rect(x, 0, 0, W, H, lin(x, 0, 0, 0, H, [[0, '#0a1622'], [1, '#04070c']]));
  // ice cavern walls
  for (let i = 0; i < 4; i++) ridge(x, 60 + i * 10, 40, rgba(['#1a3a4a', '#12303e', '#0c2230', '#081620'][i], 0.85), o.seed + i, 0.012);
  x.save();
  x.scale(1, -1);
  x.translate(0, -H);
  for (let i = 0; i < 3; i++) ridge(x, 70 + i * 22, 36, rgba(['#10283a', '#0a1c2a', '#061018'][i], 0.95), o.seed + 10 + i, 0.009);
  x.restore();
  for (let i = 0; i < 40; i++) {
    const sx = r() * W, sy = 280 + r() * 60;
    glow(x, sx, sy, 3 + r() * 8, r() < 0.5 ? '#ffc46b' : a, 0.6);
  }
  // the bell on a gantry
  x.strokeStyle = '#2a3440';
  x.lineWidth = 10;
  x.beginPath();
  x.moveTo(380, 0);
  x.lineTo(600, 70);
  x.lineTo(820, 0);
  x.stroke();
  x.fillStyle = lin(x, 520, 0, 680, 0, [[0, '#3a2c1c'], [0.35, '#b08a4a'], [0.55, '#e8c47a'], [1, '#2a1c10']]);
  x.beginPath();
  x.moveTo(570, 80);
  x.quadraticCurveTo(560, 90, 556, 150);
  x.quadraticCurveTo(550, 200, 520, 220);
  x.lineTo(680, 220);
  x.quadraticCurveTo(650, 200, 644, 150);
  x.quadraticCurveTo(640, 90, 630, 80);
  x.closePath();
  x.fill();
  rect(x, 516, 216, 168, 8, '#5a4428');
  waves(x, 600, 160, '#ffd38a', 5, 70, 0, TAU);
  floor(x, W, H, 330, 600, '#0c1a24', '#03060a', a);
  crowd(x, 80, 1120, 440, 80, o.n ?? 22, o.seed + 2, '#020407', '#ffc46b');
}

function wreck(x: Ctx, o: EventLook): void {
  const a = o.a ?? '#ff6a3a';
  const r = rng(o.seed);
  sky(x, o.seed, ['#6a1a2a', '#3a1a4a'], '#06030a', '#0a0508', 460, 0.08);
  glow(x, 140, 90, 260, a, 0.45);
  glow(x, 140, 90, 50, '#ffe0c0', 1);
  if (o.v === 'cylinder') {
    planet(x, o.kind ?? 'rocky', o.seed, 1020, 380, 520);
    x.save();
    x.translate(560, 220);
    x.rotate(-0.22);
    x.fillStyle = lin(x, 0, -60, 0, 60, [[0, '#8a8e98'], [0.4, '#4a4c54'], [1, '#0e0f12']]);
    x.fillRect(-380, -60, 760, 120);
    for (let i = -360; i < 380; i += 40) {
      x.fillStyle = 'rgba(0,0,0,0.35)';
      x.fillRect(i, -60, 3, 120);
      if (r() < 0.25) glow(x, i + 20, -20 + r() * 40, 5, '#ffd38a', 0.4);
    }
    x.fillStyle = '#222328';
    x.beginPath();
    x.ellipse(-380, 0, 22, 60, 0, 0, TAU);
    x.fill();
    x.restore();
  } else {
    for (let i = 0; i < 7; i++) {
      const s = 40 + r() * 120, sx = 260 + r() * 820, sy = 90 + r() * 280;
      ship(x, sx, sy, s, (r() - 0.5) * 2.4, { hull: i === 0 ? '#5a5e68' : '#3a3e48', broken: i > 0 || r() < 0.5 });
      // hull breaches still smouldering
      for (let k = 0; k < 3; k++) glow(x, sx + (r() - 0.5) * s, sy + (r() - 0.5) * s * 0.4, 4 + r() * 10, r() < 0.5 ? '#ff7a3a' : '#ffb060', 0.55);
    }
  }
  for (let i = 0; i < 140; i++) {
    const s = 1 + Math.pow(r(), 4) * 9;
    if (s < 3) {
      x.fillStyle = rgba('#a8a0a0', 0.6);
      x.fillRect(r() * W, r() * H, s, s);
    } else rock(x, r() * W, r() * H, s, i + o.seed, '#6a6a70');
  }
  if (o.lit) ship(x, 980, 380, 70, -0.25, { engine: '#5ee7ff' });
}

function ring(x: Ctx, o: EventLook): void {
  const a = o.a ?? '#7affd0';
  sky(x, o.seed, ['#1a3a6a', '#3a1a5a'], '#02040a', '#080c1a', 560);
  glow(x, 1080, 70, 220, '#ff7a4a', 0.3);
  planet(x, o.kind ?? 'rocky', o.seed, 230, 330, 420, o.body ?? '', [0.7, -0.4, 0.6]);
  ringGate(x, 720, 210, 170, a, !!o.lit);
  if (o.v === 'disc') {
    x.fillStyle = rad(x, 720, 210, 120, [[0, '#000'], [0.9, '#05050a'], [1, 'rgba(0,0,0,0)']]);
    x.beginPath();
    x.ellipse(720, 210, 120, 100, 0, 0, TAU);
    x.fill();
  }
  ship(x, 1040, 360, 60, -2.6, { engine: '#5ee7ff' });
  if (o.lit) waves(x, 720, 210, a, 5, 60, 0, TAU);
}

function tower(x: Ctx, o: EventLook): void {
  const a = o.a ?? '#9ab8ff';
  sky(x, o.seed, ['#1a2a4a', '#2a1a3a'], '#02030a', '#060a18', 620);
  planet(x, o.kind ?? 'gas', o.seed, 840, 760, 1000, '', [-0.5, -0.6, 0.6]);
  const small = o.v === 'small';
  const tx = 460, top = small ? 150 : 30, bottom = small ? 300 : 400, w = small ? 26 : 40;
  x.fillStyle = lin(x, tx - w, 0, tx + w, 0, [[0, '#050608'], [0.6, '#1a1c24'], [1, '#040406']]);
  poly(x, [tx - w * 0.3, top, tx + w * 0.3, top, tx + w, bottom, tx, bottom + 30, tx - w, bottom]);
  x.fill();
  if (small) {
    // ice crust
    x.fillStyle = rgba('#dff0ff', 0.7);
    poly(x, [tx - w * 0.4, top + 6, tx + w * 0.4, top + 6, tx + w * 0.5, top + 26, tx - w * 0.5, top + 30]);
    x.fill();
  }
  for (let i = 0; i < 14; i++) {
    const y = top + 30 + i * ((bottom - top - 40) / 14);
    x.fillStyle = rgba(a, o.lit ? 0.6 : 0.12);
    x.fillRect(tx - 6, y, 12, 2);
  }
  if (o.lit) {
    glow(x, tx, top, 80, a, 0.9);
    waves(x, tx, top, a, 7, 55, -Math.PI, 0);
  } else glow(x, tx, top, 30, a, 0.15);
  ship(x, 760, 180, 46, Math.PI + 0.15, { engine: '#5ee7ff' });
}

function crystal(x: Ctx, o: EventLook): void {
  const a = o.a ?? '#8affff';
  const r = rng(o.seed);
  sky(x, o.seed, ['#3a2a6a', '#1a4a6a'], '#04040c', '#0e1424', 480);
  glow(x, 980, 110, 200, '#ff8a5a', 0.5);
  glow(x, 980, 110, 34, '#ffe0c0', 1);
  ridge(x, 300, 30, lin(x, 0, 260, 0, H, [[0, '#1a2a3a'], [1, '#05080c']]), o.seed, 0.004);
  // crystal spires catching the old red light
  const spires: [number, number, number][] = [];
  for (let i = 0; i < 46; i++) spires.push([r() * W, 300 + r() * 160, 20 + Math.pow(r(), 2) * 200]);
  spires.sort((p, q) => p[1] - q[1]);
  for (const [sx, sy, h] of spires) {
    const w = h * 0.16 + 4;
    const lean = (r() - 0.5) * h * 0.3;
    poly(x, [sx - w, sy, sx + lean, sy - h, sx + w, sy], lin(x, sx - w, 0, sx + w, 0, [[0, rgba(a, 0.15)], [0.45, rgba('#ffffff', 0.55)], [0.55, rgba(a, 0.4)], [1, rgba('#ff8a5a', 0.25)]]));
    x.strokeStyle = rgba('#ffffff', 0.35);
    x.lineWidth = 1;
    x.stroke();
    if (h > 120) glow(x, sx + lean, sy - h, 18, a, 0.5);
  }
  // glyph light crawling along the ground
  neon(x, [100, 420, 340, 395, 600, 410, 860, 392, 1120, 418], a, 1.6, 0.6);
  person(x, 300, 440, 70, '#05060a', a, { side: -1 });
}

function signal(x: Ctx, o: EventLook): void {
  const a = o.a ?? '#ffd38a';
  sky(x, o.seed, ['#2a3a8a', '#5a2a6a'], '#02040a', '#080a1a', 560);
  if (o.v === 'song') {
    glow(x, 1080, 220, 220, '#ff6a4a', 0.5);
    glow(x, 1080, 220, 46, '#ffd0b0', 1);
    planet(x, 'rocky', o.seed, 430, 230, 230, o.body ?? '', [0.8, -0.1, 0.55]);
    // magnetic field lines between the star and the planet
    x.save();
    x.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 9; i++) {
      x.strokeStyle = rgba(a, 0.22);
      x.lineWidth = 1.5;
      x.beginPath();
      x.moveTo(430, 230);
      x.bezierCurveTo(620, 230 - 160 + i * 40, 880, 230 - 120 + i * 30, 1080, 220);
      x.stroke();
    }
    x.restore();
    waves(x, 430, 230, '#9ab8ff', 7, 48, Math.PI * 0.55, Math.PI * 1.45);
    // the song: a melody trace laid over the pulses
    const pts: number[] = [];
    for (let i = 0; i <= 80; i++) pts.push(60 + i * 3.4, 380 - Math.round(Math.sin(i * 0.7) * 3 + Math.sin(i * 0.23) * 4) * 6);
    neon(x, pts, a, 1.6, 0.8);
  } else {
    planet(x, o.kind ?? 'rocky', o.seed, 900, 560, 760, o.body ?? '', [-0.6, -0.5, 0.6]);
    // the old buoy and the older thing beside it
    const bx = 470, by = 200;
    x.fillStyle = lin(x, bx - 20, by - 40, bx + 20, by + 40, [[0, '#c8ccd6'], [1, '#2a2c34']]);
    poly(x, [bx, by - 40, bx + 22, by, bx, by + 40, bx - 22, by]);
    x.fill();
    x.strokeStyle = '#8a90a0';
    x.lineWidth = 2;
    x.beginPath();
    x.moveTo(bx, by - 40);
    x.lineTo(bx, by - 80);
    x.stroke();
    glow(x, bx, by - 82, 18, '#ff5a5a', 1);
    waves(x, bx, by, '#ff8a8a', 6, 40, -0.6, 0.6);
    const ox = 650, oy = 150;
    x.fillStyle = '#0b0b10';
    x.beginPath();
    x.ellipse(ox, oy, 40, 14, 0.4, 0, TAU);
    x.fill();
    x.strokeStyle = rgba(a, 0.8);
    x.lineWidth = 1.5;
    x.stroke();
    for (let i = 0; i < 6; i++) glow(x, ox - 30 + i * 12, oy - 10 + i * 4, 3, a, 0.9);
    ship(x, 220, 330, 70, -0.15, { engine: '#5ee7ff' });
  }
}

function echo(x: Ctx, o: EventLook): void {
  const a = o.a ?? '#7affd0';
  sky(x, o.seed, ['#4a1a3a', '#1a2a6a'], '#04020a', '#0a0612', 620);
  glow(x, 120, 225, 360, '#ff5a3a', 0.5);
  glow(x, 120, 225, 80, '#ffb08a', 1);
  // seven worlds in a row, ever smaller towards the far side
  for (let i = 0; i < 7; i++) {
    const t = i / 6;
    const px = 290 + t * 820, py = 225 + Math.sin(t * 2.4) * 30, size = 92 - t * 46;
    planet(x, i % 3 === 0 ? 'rocky' : i % 3 === 1 ? 'superearth' : 'ice', o.seed + i * 11, px, py, size, '', [-1, 0, 0.3]);
  }
  ringGate(x, 600, 230, 230, a, o.lit !== false, 0.05);
  waves(x, 600, 230, a, 6, 60, 0, TAU);
  ship(x, 600, 400, 50, -Math.PI / 2 + 0.1, { engine: '#5ee7ff' });
}

function deep(x: Ctx, o: EventLook): void {
  rect(x, 0, 0, W, H, '#020309');
  stars(x, 0, 0, W, H, 620, o.seed + 3);
  x.save();
  x.globalAlpha = o.kind === 'nebula' ? 0.3 : o.kind === 'neutron' ? 0.7 : 1;
  deepScene(x, W, H, o.kind ?? 'nebula', o.seed);
  x.restore();
  if (o.v === 'monks') {
    rect(x, 0, 330, W, H - 330, lin(x, 0, 330, 0, H, [[0, 'rgba(8,8,12,0.92)'], [1, '#020204']]));
    crowd(x, 120, 1080, 440, 70, 16, o.seed, '#06060a', '#c8c8d8');
  } else ship(x, 230, 340, 70, -0.35, { engine: o.a ?? '#5ee7ff' });
}

function battle(x: Ctx, o: EventLook): void {
  const a = o.a ?? '#ff5a5a';
  const r = rng(o.seed);
  sky(x, o.seed, ['#4a1a2a', '#1a2a5a'], '#03030a', '#0a0610', 520, 0.08);
  if (o.kind) planet(x, o.kind, o.seed, 1060, 420, 460, o.body ?? '');
  if (o.v === 'belt') for (let i = 0; i < 40; i++) rock(x, r() * W, 280 + r() * 170, 4 + Math.pow(r(), 3) * 40, i + o.seed, '#6a5a50');
  const me: [number, number] = [300, 270];
  ship(x, me[0], me[1], 90, -0.1, { engine: '#5ee7ff' });
  const n = o.n ?? 3;
  for (let i = 0; i < n; i++) {
    const ex = 760 + r() * 360, ey = 70 + (i / Math.max(1, n - 1)) * 260 + (r() - 0.5) * 40;
    ship(x, ex, ey, 34 + r() * 30, Math.PI + (r() - 0.5) * 0.4, { hull: o.b ?? '#4a4048', engine: a, lights: a, hostile: true });
    if (r() < 0.75) neon(x, [ex - 30, ey, me[0] + 70 + r() * 80, me[1] + (r() - 0.5) * 60], a, 1.6, 0.8);
  }
  neon(x, [380, 262, 760 + r() * 200, 130 + r() * 150], '#5ee7ff', 1.8, 0.9);
  for (let i = 0; i < 4; i++) {
    const ex = 420 + r() * 620, ey = 80 + r() * 300;
    glow(x, ex, ey, 30 + r() * 50, '#ffb060', 0.7);
    glow(x, ex, ey, 10, '#ffffff', 0.9);
  }
  // shield shimmer around our ship
  x.save();
  x.strokeStyle = rgba('#5ee7ff', 0.35);
  x.lineWidth = 2;
  x.beginPath();
  x.ellipse(me[0], me[1], 120, 52, -0.1, -1.2, 1.2);
  x.stroke();
  x.restore();
}

function horizon(x: Ctx, o: EventLook): void {
  const a = o.a ?? '#ff8a5a';
  const r = rng(o.seed);
  const skyTop = o.b ?? '#1a0a1a';
  rect(x, 0, 0, W, H, lin(x, 0, 0, 0, H, [[0, skyTop], [0.65, rgba(a, 0.55)], [1, '#0a0608']]));
  stars(x, 0, 0, W, 160, 160, o.seed, 0.5);
  const n = o.n ?? 1;
  for (let i = 0; i < n; i++) {
    const sx = n === 1 ? 820 : 420 + i * 180, sy = 250 - (n === 1 ? 10 : Math.abs(i - (n - 1) / 2) * -6);
    const col = n > 1 && i === n - 1 ? '#ff5a3a' : '#ffb060';
    glow(x, sx, sy, n === 1 ? 260 : 140, col, 0.55);
    x.fillStyle = rad(x, sx, sy, n === 1 ? 50 : 30, [[0, '#fff2d8'], [0.7, col], [1, rgba(col, 0)]]);
    x.beginPath();
    x.arc(sx, sy, n === 1 ? 50 : 30, 0, TAU);
    x.fill();
  }
  if (o.v === 'haze') rect(x, 0, 0, W, H, rgba('#c8783a', 0.35));
  if (o.v === 'sea' || o.v === 'lake') {
    const top = 300;
    rect(x, 0, top, W, H - top, lin(x, 0, top, 0, H, [[0, rgba(o.v === 'lake' ? '#3a2a14' : '#0a3a4a', 1)], [1, '#020608']]));
    for (let i = 0; i < 60; i++) {
      const y = top + Math.pow(r(), 1.6) * (H - top), w = 20 + r() * 140;
      x.fillStyle = rgba(a, 0.25 * (1 - (y - top) / (H - top)));
      x.fillRect(820 - w / 2 + (r() - 0.5) * 200, y, w, 2);
    }
    ridge(x, 300, 18, '#08060a', o.seed, 0.01);
  } else {
    ridge(x, 320, 40, lin(x, 0, 280, 0, H, [[0, '#2a1410'], [1, '#080404']]), o.seed);
    ridge(x, 380, 30, '#050304', o.seed + 3, 0.009);
  }
  if (o.v === 'domes') {
    for (let i = 0; i < 4; i++) {
      const dx = 180 + i * 140, dr = 60 + i * 8;
      x.fillStyle = rgba('#9ad8ff', 0.18);
      x.beginPath();
      x.arc(dx, 380, dr, Math.PI, 0);
      x.fill();
      x.strokeStyle = rgba('#cfe8ff', 0.45);
      x.lineWidth = 2;
      x.stroke();
      glow(x, dx, 370, dr * 0.5, '#ffd38a', 0.4);
      for (let k = 0; k < 8; k++) {
        x.fillStyle = rgba('#d8b860', 0.5);
        x.fillRect(dx - dr * 0.8 + k * dr * 0.2, 372 - r() * 6, 2, 8);
      }
    }
  }
  if (o.v === 'sanctuary') {
    // an orbital sanctuary hangs over the sea, its windows all open
    x.strokeStyle = rgba('#cfe0ff', 0.6);
    x.lineWidth = 6;
    x.beginPath();
    x.ellipse(300, 110, 150, 24, -0.05, 0, TAU);
    x.stroke();
    for (let i = 0; i < 18; i++) glow(x, 300 + Math.cos((i / 18) * TAU) * 150, 110 + Math.sin((i / 18) * TAU) * 24, 5, '#7affd0', 0.9);
    person(x, 980, 440, 150, '#03060a', '#7affd0', { side: -1, hood: true });
  }
  if (o.v === 'shuttle' || o.lit) {
    ship(x, 380, 150, 46, 0.5, { engine: '#ffd38a' });
    cone(x, 380, 170, 10, 70, 200, '#ffd38a', 0.08);
  }
  if (o.v === 'lake') {
    // the fallen rotorcraft on the shore
    x.save();
    x.translate(420, 330);
    x.rotate(0.3);
    rect(x, -60, -14, 120, 28, lin(x, 0, -14, 0, 14, [[0, '#8a7a5a'], [1, '#2a2418']]));
    x.strokeStyle = '#3a3226';
    x.lineWidth = 4;
    for (const dx of [-70, 70]) {
      x.beginPath();
      x.moveTo(dx - 40, -26);
      x.lineTo(dx + 40, -22);
      x.stroke();
    }
    x.restore();
    person(x, 520, 420, 90, '#0a0806', '#ffb060', { side: -1 });
  }
  if (!o.v || o.v === 'shuttle') crowd(x, 640, 900, 440, 80, o.v === 'shuttle' ? 3 : 1, o.seed, '#050304', a);
}

function cavern(x: Ctx, o: EventLook): void {
  const a = o.a ?? '#ffa04a';
  const r = rng(o.seed);
  rect(x, 0, 0, W, H, lin(x, 0, 0, 0, H, [[0, '#0e0a08'], [1, '#1a100a']]));
  // a vertical shaft city: tiers of lit ledges falling away into the dark
  for (let t = 0; t < 9; t++) {
    const y = 40 + t * 42, inset = 120 + t * 34;
    x.fillStyle = rgba('#2a1e16', 0.9 - t * 0.05);
    x.fillRect(0, y, inset, 18);
    x.fillRect(W - inset, y, inset, 18);
    for (let k = 0; k < 10; k++) {
      const side = k % 2 ? -1 : 1;
      const lx = side > 0 ? r() * inset : W - r() * inset;
      glow(x, lx, y + 8, 6 + r() * 8, r() < 0.2 ? '#7affd0' : a, 0.7 - t * 0.05);
    }
  }
  // the deep below glows
  glow(x, 600, 520, 420, a, 0.35);
  // heavy steel beams
  for (const bx of [260, 940]) {
    rect(x, bx - 18, 0, 36, H, lin(x, bx - 18, 0, bx + 18, 0, [[0, '#0a0a0c'], [0.5, '#3a3a40'], [1, '#08080a']]));
  }
  rect(x, 0, 380, W, H - 380, lin(x, 0, 380, 0, H, [[0, '#24180e'], [1, '#080402']]));
  if (o.v === 'banners') {
    for (let i = 0; i < 9; i++) {
      const bx = 330 + i * 68;
      x.fillStyle = rgba(i === 4 ? '#ffc46b' : ['#8a3a2a', '#3a5a4a', '#5a4a7a'][i % 3], 0.85);
      poly(x, [bx - 20, 90, bx + 20, 90, bx + 20, 200, bx, 220, bx - 20, 200]);
      x.fill();
    }
  }
  // stocky, broad figures (the 1.5 g people)
  const n = o.n ?? 5;
  for (let i = 0; i < n; i++) person(x, 420 + i * (360 / Math.max(1, n - 1)), 440, 78, '#060403', a, { wide: 1.6, side: i < n / 2 ? 1 : -1 });
}

function ringshadow(x: Ctx, o: EventLook): void {
  const a = o.a ?? '#c8a8ff';
  const r = rng(o.seed);
  sky(x, o.seed, ['#2a2a6a', '#4a2a5a'], '#02030a', '#070a16', 600);
  // a young white star wrapped in a huge ice ring, like an eye
  glow(x, 600, 140, 300, '#dfe8ff', 0.5);
  glow(x, 600, 140, 40, '#ffffff', 1);
  x.save();
  x.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 12; i++) {
    x.strokeStyle = rgba(i % 3 ? '#c8d8ff' : '#ffffff', 0.12);
    x.lineWidth = 6;
    x.beginPath();
    x.ellipse(600, 140, 520 + i * 6, 150 + i * 2, -0.08, 0, TAU);
    x.stroke();
  }
  x.restore();
  // dark cylinders sheltering in the ring's shadow
  const n = o.n ?? 6;
  for (let i = 0; i < n; i++) {
    const cx = 160 + i * (880 / Math.max(1, n - 1)) + (r() - 0.5) * 30, cy = 330 + (r() - 0.5) * 60, len = 70 + r() * 50;
    x.save();
    x.translate(cx, cy);
    x.rotate(-0.2 + (r() - 0.5) * 0.2);
    rect(x, -len, -16, len * 2, 32, lin(x, 0, -16, 0, 16, [[0, '#3a3a4a'], [1, '#08080c']]));
    for (let k = -len + 10; k < len; k += 14) {
      x.fillStyle = rgba(a, o.lit ? 0.85 : 0.35);
      x.fillRect(k, 10, 6, 2);
    }
    x.restore();
  }
}

const PAINT: Record<Motif, (x: Ctx, o: EventLook) => void> = {
  dock, hall, memorial, bell, wreck, ring, tower, crystal, signal, echo, deep, battle, horizon, cavern, ringshadow,
};

export function eventScene(o: EventLook): HTMLCanvasElement {
  const [c, x] = makeCanvas(W, H);
  PAINT[o.m](x, o);
  post(c, { bloom: 0.6, vignette: 0.6, tint: hex('#08122a') });
  return c;
}
