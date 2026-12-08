// Small canvas painting toolkit: gradients, glows, light cones, star fields, noise,
// silhouettes and a post-process pass (bloom, vignette, grain).

export type Ctx = CanvasRenderingContext2D;

export function makeCanvas(w: number, h: number): [HTMLCanvasElement, Ctx] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

export function rng(seed: number): () => number {
  let s = (Math.abs(Math.floor(seed)) % 2147483646) + 1;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

// ── value noise (3D) for textures

function hash3(x: number, y: number, z: number, seed: number): number {
  let h = (x * 374761393 + y * 668265263 + z * 2147483647 + seed * 144269504) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h & 0xffff) / 0xffff;
}
const fade = (t: number) => t * t * (3 - 2 * t);

export function noise3(x: number, y: number, z: number, seed = 0): number {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const xf = fade(x - xi), yf = fade(y - yi), zf = fade(z - zi);
  const l = (a: number, b: number, t: number) => a + (b - a) * t;
  const c = (dx: number, dy: number, dz: number) => hash3(xi + dx, yi + dy, zi + dz, seed);
  return l(
    l(l(c(0, 0, 0), c(1, 0, 0), xf), l(c(0, 1, 0), c(1, 1, 0), xf), yf),
    l(l(c(0, 0, 1), c(1, 0, 1), xf), l(c(0, 1, 1), c(1, 1, 1), xf), yf),
    zf,
  );
}

export function fbm(x: number, y: number, z: number, oct = 5, seed = 0): number {
  let a = 0.5, f = 1, s = 0, n = 0;
  for (let i = 0; i < oct; i++) {
    s += a * noise3(x * f, y * f, z * f, seed + i * 17);
    n += a;
    a *= 0.5;
    f *= 2.03;
  }
  return s / n;
}

// ── colour helpers

export type RGB = [number, number, number];
export const hex = (h: string): RGB => {
  const v = parseInt(h.slice(1), 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
};
export const rgba = (c: string | RGB, a: number) => {
  const [r, g, b] = typeof c === 'string' ? hex(c) : c;
  return `rgba(${r | 0},${g | 0},${b | 0},${a})`;
};
export const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

// ── shapes and fills

export function lin(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, stops: [number, string][]): CanvasGradient {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [o, c] of stops) g.addColorStop(o, c);
  return g;
}

export function rad(ctx: Ctx, x: number, y: number, r: number, stops: [number, string][], r0 = 0): CanvasGradient {
  const g = ctx.createRadialGradient(x, y, r0, x, y, r);
  for (const [o, c] of stops) g.addColorStop(o, c);
  return g;
}

export function rect(ctx: Ctx, x: number, y: number, w: number, h: number, fill: string | CanvasGradient): void {
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w, h);
}

export function rrect(ctx: Ctx, x: number, y: number, w: number, h: number, r: number | number[]): void {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

export function poly(ctx: Ctx, pts: number[], fill?: string | CanvasGradient): void {
  ctx.beginPath();
  ctx.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
  ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
}

/** Additive soft light. */
export function glow(ctx: Ctx, x: number, y: number, r: number, color: string, a = 1): void {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = rad(ctx, x, y, r, [[0, rgba(color, a)], [0.25, rgba(color, a * 0.45)], [1, rgba(color, 0)]]);
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.restore();
}

/** Additive cone of light falling from (x, y) downwards. */
export function cone(ctx: Ctx, x: number, y: number, top: number, bottom: number, h: number, color: string, a = 0.25): void {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  poly(ctx, [x - top / 2, y, x + top / 2, y, x + bottom / 2, y + h, x - bottom / 2, y + h], lin(ctx, 0, y, 0, y + h, [[0, rgba(color, a)], [1, rgba(color, 0)]]));
  ctx.restore();
}

/** Glowing line (neon tube, light strip). */
export function neon(ctx: Ctx, pts: number[], color: string, width = 3, a = 1): void {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.globalCompositeOperation = 'lighter';
  for (const [w, al] of [[width * 6, 0.08], [width * 3, 0.18], [width * 1.4, 0.55]] as const) {
    ctx.strokeStyle = rgba(color, al * a);
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
    ctx.stroke();
  }
  ctx.strokeStyle = rgba('#ffffff', 0.9 * a);
  ctx.lineWidth = Math.max(1, width * 0.45);
  ctx.beginPath();
  ctx.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
  ctx.stroke();
  ctx.restore();
}

export function stars(ctx: Ctx, x: number, y: number, w: number, h: number, n: number, seed: number, bright = 1): void {
  const r = rng(seed);
  ctx.save();
  for (let i = 0; i < n; i++) {
    const px = x + r() * w, py = y + r() * h;
    const m = Math.pow(r(), 3);
    const tint = r();
    const col = tint < 0.15 ? '#ffd2a8' : tint < 0.3 ? '#bcd4ff' : '#ffffff';
    ctx.fillStyle = rgba(col, (0.25 + m * 0.75) * bright);
    const s = 0.6 + m * 1.8;
    ctx.fillRect(px, py, s, s);
    if (m > 0.75) glow(ctx, px + s / 2, py + s / 2, 6 + m * 8, col, 0.35 * bright);
  }
  ctx.restore();
}

/** Soft coloured nebula clouds made from many faint blobs. */
export function nebula(ctx: Ctx, x: number, y: number, w: number, h: number, colors: string[], seed: number, a = 0.12): void {
  const r = rng(seed);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 70; i++) {
    const t = r();
    const px = x + w * (0.15 + 0.7 * t + (r() - 0.5) * 0.35);
    const py = y + h * (0.5 + Math.sin(t * 5 + seed) * 0.25 + (r() - 0.5) * 0.35);
    const rr = (0.06 + r() * 0.16) * Math.max(w, h);
    const c = colors[Math.floor(r() * colors.length)];
    ctx.fillStyle = rad(ctx, px, py, rr, [[0, rgba(c, a * (0.4 + r() * 0.6))], [1, rgba(c, 0)]]);
    ctx.fillRect(px - rr, py - rr, rr * 2, rr * 2);
  }
  ctx.restore();
}

/** Standing figure silhouette with a coloured rim light. */
export function person(ctx: Ctx, x: number, y: number, h: number, body: string, rim: string, opts: { hood?: boolean; carry?: boolean; side?: number; wide?: number } = {}): void {
  const s = h / 100;
  const w = (opts.wide ?? 1) * s;
  ctx.save();
  ctx.translate(x, y);
  const draw = () => {
    ctx.beginPath();
    // head
    ctx.ellipse(0, -88 * s, 8 * s, 9.5 * s, 0, 0, Math.PI * 2);
    if (opts.hood) ctx.ellipse(0, -86 * s, 11 * s, 12 * s, 0, 0, Math.PI * 2);
    // torso
    ctx.moveTo(-15 * w, -74 * s);
    ctx.quadraticCurveTo(0, -80 * s, 15 * w, -74 * s);
    ctx.lineTo(17 * w, -40 * s);
    ctx.lineTo(12 * w, -38 * s);
    ctx.lineTo(10 * w, 0);
    ctx.lineTo(2 * s, 0);
    ctx.lineTo(0, -34 * s);
    ctx.lineTo(-2 * s, 0);
    ctx.lineTo(-10 * w, 0);
    ctx.lineTo(-12 * w, -38 * s);
    ctx.lineTo(-17 * w, -40 * s);
    ctx.closePath();
    if (opts.carry) ctx.rect(-14 * s, -66 * s, 28 * s, 20 * s);
  };
  draw();
  ctx.fillStyle = body;
  ctx.fill();
  // rim light on one side
  ctx.save();
  ctx.clip();
  const side = opts.side ?? 1;
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = lin(ctx, side * 20 * s, 0, side * 4 * s, 0, [[0, rgba(rim, 0.55)], [1, rgba(rim, 0)]]);
  ctx.fillRect(-25 * s, -110 * s, 50 * s, 112 * s);
  ctx.restore();
  ctx.restore();
}

/** Glossy floor with perspective seams. */
export function floor(ctx: Ctx, W: number, H: number, top: number, vx: number, base: string, deep: string, seam: string): void {
  rect(ctx, 0, top, W, H - top, lin(ctx, 0, top, 0, H, [[0, base], [1, deep]]));
  ctx.save();
  ctx.strokeStyle = rgba(seam, 0.22);
  ctx.lineWidth = 1.2;
  for (let i = -14; i <= 14; i++) {
    ctx.beginPath();
    ctx.moveTo(vx + i * 40, top);
    ctx.lineTo(vx + i * 190, H);
    ctx.stroke();
  }
  for (let k = 1; k < 7; k++) {
    const y = top + (H - top) * Math.pow(k / 7, 1.7);
    ctx.strokeStyle = rgba(seam, 0.1 + k * 0.02);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }
  ctx.restore();
}

/** Vertical reflection streak on a glossy floor below a light. */
export function reflect(ctx: Ctx, x: number, top: number, H: number, w: number, color: string, a = 0.25): void {
  const h = H - top;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.translate(x, top);
  ctx.scale(w / h, 1);
  ctx.fillStyle = rad(ctx, 0, 0, h, [[0, rgba(color, a)], [0.5, rgba(color, a * 0.3)], [1, rgba(color, 0)]]);
  ctx.fillRect(-h, 0, h * 2, h);
  ctx.restore();
}

/** Metal wall with panels and rails. */
export function wall(ctx: Ctx, W: number, top: number, bottom: number, a: string, b: string, seed: number, panel = 120): void {
  rect(ctx, 0, top, W, bottom - top, lin(ctx, 0, top, 0, bottom, [[0, a], [1, b]]));
  const r = rng(seed);
  ctx.save();
  for (let x = (r() * panel) | 0; x < W; x += panel) {
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(x, top, 2, bottom - top);
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    ctx.fillRect(x + 2, top, 1, bottom - top);
    if (r() < 0.5) {
      ctx.fillStyle = 'rgba(0,0,0,0.12)';
      ctx.fillRect(x + 12, top + (bottom - top) * (0.2 + r() * 0.4), panel - 24, 3 + r() * 10);
    }
  }
  ctx.restore();
}

/** Window onto space with frame, mullions and glare. */
export function spaceWindow(ctx: Ctx, x: number, y: number, w: number, h: number, seed: number, inner: (c: Ctx) => void, opts: { r?: number; bars?: number; frame?: string } = {}): void {
  ctx.save();
  rrect(ctx, x, y, w, h, opts.r ?? 14);
  ctx.clip();
  rect(ctx, x, y, w, h, lin(ctx, 0, y, 0, y + h, [[0, '#03050c'], [1, '#0a1022']]));
  stars(ctx, x, y, w, h, Math.floor((w * h) / 900), seed);
  inner(ctx);
  // glass glare
  ctx.globalCompositeOperation = 'lighter';
  poly(ctx, [x + w * 0.1, y, x + w * 0.28, y, x + w * 0.05, y + h, x - w * 0.13, y + h], 'rgba(160,200,255,0.05)');
  poly(ctx, [x + w * 0.32, y, x + w * 0.36, y, x + w * 0.13, y + h, x + w * 0.09, y + h], 'rgba(160,200,255,0.04)');
  ctx.restore();
  const bars = opts.bars ?? 3;
  ctx.save();
  ctx.strokeStyle = opts.frame ?? '#2a3550';
  ctx.lineWidth = 10;
  rrect(ctx, x, y, w, h, opts.r ?? 14);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 2;
  rrect(ctx, x - 4, y - 4, w + 8, h + 8, (opts.r ?? 14) + 4);
  ctx.stroke();
  for (let i = 1; i <= bars; i++) rect(ctx, x + (w / (bars + 1)) * i - 3, y, 6, h, opts.frame ?? '#2a3550');
  ctx.restore();
}

/** Bloom from bright areas, cinematic grade, vignette and film grain. */
export function post(c: HTMLCanvasElement, opts: { bloom?: number; vignette?: number; grain?: number; tint?: RGB } = {}): void {
  const ctx = c.getContext('2d')!;
  const W = c.width, H = c.height;
  const bloom = (opts.bloom ?? 0.7) * 0.6;
  if (bloom > 0) {
    // threshold on a small copy, then blur by repeated up-scaling
    const sw = Math.max(16, W >> 3), sh = Math.max(8, H >> 3);
    const [s, sx] = makeCanvas(sw, sh);
    sx.drawImage(c, 0, 0, sw, sh);
    const d = sx.getImageData(0, 0, sw, sh);
    for (let i = 0; i < d.data.length; i += 4) {
      const l = (d.data[i] * 0.3 + d.data[i + 1] * 0.59 + d.data[i + 2] * 0.11) / 255;
      const k = Math.max(0, (l - 0.7) / 0.3);
      d.data[i] *= k;
      d.data[i + 1] *= k;
      d.data[i + 2] *= k;
    }
    sx.putImageData(d, 0, 0);
    const [m, mx] = makeCanvas(sw >> 1, sh >> 1);
    mx.drawImage(s, 0, 0, sw >> 1, sh >> 1);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.imageSmoothingQuality = 'high';
    ctx.globalAlpha = bloom;
    ctx.drawImage(s, 0, 0, W, H);
    ctx.globalAlpha = bloom * 0.8;
    ctx.drawImage(m, 0, 0, W, H);
    ctx.restore();
  }
  const v = opts.vignette ?? 0.55;
  ctx.save();
  ctx.fillStyle = rad(ctx, W / 2, H / 2, Math.hypot(W, H) / 2, [[0.45, 'rgba(0,0,0,0)'], [1, `rgba(0,0,0,${v})`]]);
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
  const grain = opts.grain ?? 7;
  const tint = opts.tint;
  if (grain > 0 || tint) {
    const d = ctx.getImageData(0, 0, W, H);
    const p = d.data;
    let s = 1234567;
    for (let i = 0; i < p.length; i += 4) {
      s = (s * 1103515245 + 12345) & 0x7fffffff;
      const n = ((s >> 16) / 32768 - 0.5) * grain;
      let r = p[i] + n, g = p[i + 1] + n, b = p[i + 2] + n;
      if (tint) {
        // lift shadows towards the tint (teal/orange style grading)
        const l = (r + g + b) / 765;
        const k = (1 - l) * 0.12;
        r += (tint[0] - r) * k;
        g += (tint[1] - g) * k;
        b += (tint[2] - b) * k;
      }
      p[i] = r;
      p[i + 1] = g;
      p[i + 2] = b;
    }
    ctx.putImageData(d, 0, 0);
  }
}
