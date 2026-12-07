// Top-down Milky Way, painted from particles along logarithmic spiral arms.
// Schematic but built on measured structure: Sun 27,000 ly from the centre in the Orion Spur,
// a central bar tilted ~27° to the Sun–centre line, arms with ~12° pitch.
import { ARMS } from '../../data/cosmos';
import { makeCanvas, rad, rng } from './kit';

/** Half-width of the painted square in light years. */
export const GALAXY_HALF_LY = 60000;

let cached: HTMLCanvasElement | null = null;

export function galaxyImage(): HTMLCanvasElement {
  if (cached) return cached;
  const S = 1600;
  const [c, x] = makeCanvas(S, S);
  const k = S / (GALAXY_HALF_LY * 2); // px per ly
  const cx = S / 2, cy = S / 2;
  const r = rng(2024);
  const gauss = () => {
    let u = 0;
    for (let i = 0; i < 4; i++) u += r();
    return (u - 2) / 0.58;
  };
  // diffuse old-star disk
  x.fillStyle = rad(x, cx, cy, 52000 * k, [[0, 'rgba(255,226,180,0.55)'], [0.12, 'rgba(255,214,170,0.32)'], [0.45, 'rgba(190,190,220,0.10)'], [1, 'rgba(120,140,200,0)']]);
  x.fillRect(0, 0, S, S);
  x.globalCompositeOperation = 'lighter';
  const sunAngle = Math.PI / 2; // the Sun lies straight below the centre on screen
  const pitch = Math.tan((12 * Math.PI) / 180);
  const dot = (px: number, py: number, size: number, color: string, a: number) => {
    x.globalAlpha = a;
    x.fillStyle = color;
    x.fillRect(px - size / 2, py - size / 2, size, size);
  };
  // arms (the Orion Spur is short, the others wind until they fade at the disk's edge)
  ARMS.forEach((arm, i) => {
    const spur = i === 2;
    const n = spur ? 6000 : 44000;
    const span = spur ? [-0.5, 0.45] : [-6, 11];
    for (let j = 0; j < n; j++) {
      const t = span[0] + r() * (span[1] - span[0]);
      const rr = arm.at * Math.exp(-pitch * t);
      if (rr < 9000 || rr > 58000) continue;
      // taper towards both ends so arms fade instead of stopping
      const taper = spur ? 1 - Math.abs(t) / 0.5 : Math.min(1, (rr - 9000) / 7000) * Math.min(1, (58000 - rr) / 14000);
      if (r() > taper) continue;
      const a = sunAngle + t;
      const w = (spur ? 650 : 1000) + rr * 0.035;
      const off = gauss() * w;
      const px = cx + (Math.cos(a) * (rr + off)) * k;
      const py = cy + (Math.sin(a) * (rr + off)) * k;
      const fall = Math.exp(-rr / 32000);
      const roll = r();
      if (roll < 0.006) {
        // star-forming knot
        x.globalAlpha = 0.4 * fall + 0.1;
        x.fillStyle = rad(x, px, py, 4, [[0, 'rgba(255,150,190,0.9)'], [1, 'rgba(255,150,190,0)']]);
        x.fillRect(px - 4, py - 4, 8, 8);
      } else if (roll < 0.66) dot(px, py, 1.2, '#c4d8ff', 0.1 + 0.3 * fall);
      else dot(px, py, 1, '#fff2dc', 0.08 + 0.2 * fall);
    }
  });
  // soft glow of the arms: blur the particles by scaling a copy down and up again
  {
    x.globalAlpha = 1;
    const [sm, sx] = makeCanvas(S / 8, S / 8);
    sx.drawImage(c, 0, 0, S / 8, S / 8);
    const [md, mx] = makeCanvas(S / 4, S / 4);
    mx.imageSmoothingQuality = 'high';
    mx.drawImage(sm, 0, 0, S / 4, S / 4);
    x.globalAlpha = 0.7;
    x.imageSmoothingQuality = 'high';
    x.drawImage(md, 0, 0, S, S);
    x.globalAlpha = 1;
  }
  // inter-arm field
  for (let j = 0; j < 30000; j++) {
    const rr = Math.abs(gauss()) * 18000 + r() * 6000;
    const a = r() * Math.PI * 2;
    dot(cx + Math.cos(a) * rr * k, cy + Math.sin(a) * rr * k, 1, '#ffe8c8', 0.09 * Math.exp(-rr / 26000));
  }
  // bulge and bar
  x.globalAlpha = 1;
  x.save();
  x.translate(cx, cy);
  x.rotate(sunAngle - Math.PI / 2 + (27 * Math.PI) / 180);
  x.scale(1, 0.38);
  x.fillStyle = rad(x, 0, 0, 15000 * k, [[0, 'rgba(255,236,200,0.95)'], [0.4, 'rgba(255,214,160,0.45)'], [1, 'rgba(255,200,140,0)']]);
  x.fillRect(-15000 * k, -15000 * k, 30000 * k, 30000 * k);
  x.restore();
  x.fillStyle = rad(x, cx, cy, 7000 * k, [[0, 'rgba(255,250,235,1)'], [0.3, 'rgba(255,230,190,0.6)'], [1, 'rgba(255,210,160,0)']]);
  x.fillRect(cx - 7000 * k, cy - 7000 * k, 14000 * k, 14000 * k);
  // dust lanes on the inner edge of each major arm
  x.globalCompositeOperation = 'source-over';
  ARMS.forEach((arm, i) => {
    if (i === 2) return;
    for (let j = 0; j < 9000; j++) {
      const t = -3.2 + r() * 5.4;
      const rr = arm.at * Math.exp(-pitch * t) - 900;
      if (rr < 6000 || rr > 50000) continue;
      const a = sunAngle + t;
      const off = gauss() * 450;
      x.globalAlpha = 0.07;
      x.fillStyle = '#1a0e08';
      const px = cx + Math.cos(a) * (rr + off) * k, py = cy + Math.sin(a) * (rr + off) * k;
      x.fillRect(px - 1.5, py - 1.5, 3, 3);
    }
  });
  x.globalAlpha = 1;
  cached = c;
  return c;
}
