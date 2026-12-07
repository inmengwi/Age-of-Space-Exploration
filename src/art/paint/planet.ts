// Per-pixel planet rendering: noise textures mapped on a lit sphere with an atmosphere rim.
import type { BodyKind } from '../../types';
import { type RGB, fbm, hex, makeCanvas, mix, noise3, rng } from './kit';

export interface Look {
  palette: RGB[]; // low → high
  bands?: number; // gas giant banding strength
  ocean?: RGB; // water below sea level
  sea?: number;
  clouds?: number;
  atmo?: RGB;
  atmoA?: number;
  emissive?: boolean; // stars glow on their own
  lava?: boolean;
  craters?: number;
  scale?: number;
  dim?: number; // candidate worlds are drawn faint
}

const P = (...h: string[]) => h.map(hex);

export function lookFor(kind: BodyKind, seed: number): Look {
  const r = rng(seed * 7 + 3);
  const v = Math.floor(r() * 4);
  switch (kind) {
    case 'gas':
      return [
        { palette: P('#7a4e2c', '#c9925a', '#efd5a8', '#f7ead2'), bands: 1, atmo: hex('#ffd9a0'), atmoA: 0.35, scale: 1 },
        { palette: P('#5a4a3a', '#a8865a', '#e6cf9a', '#fff1d0'), bands: 1, atmo: hex('#fff0c0'), atmoA: 0.3, scale: 1 },
        { palette: P('#3a4a6a', '#7f9ac0', '#c8d8ec', '#f0f4ff'), bands: 1, atmo: hex('#bcd8ff'), atmoA: 0.35, scale: 1 },
        { palette: P('#6a3a2a', '#b8704a', '#e8b07a', '#ffe0c0'), bands: 1, atmo: hex('#ffc090'), atmoA: 0.3, scale: 1 },
      ][v];
    case 'ice':
      return { palette: P('#2a5a7a', '#5aa0c0', '#a8e0ee', '#e8fbff'), bands: 0.5, atmo: hex('#a8f0ff'), atmoA: 0.45 };
    case 'browndwarf':
      return { palette: P('#1a0608', '#5a1a1a', '#a03a2a', '#e07040'), bands: 1.3, atmo: hex('#ff5a3a'), atmoA: 0.4, emissive: true };
    case 'superearth':
      return [
        { palette: P('#4a5a3a', '#7a8a5a', '#b8b08a', '#f0f0f0'), ocean: hex('#123a6a'), sea: 0.52, clouds: 0.6, atmo: hex('#8fc8ff'), atmoA: 0.55 },
        { palette: P('#5a4a3a', '#8a6a4a', '#c0a070', '#e8e0d0'), ocean: hex('#0e3050'), sea: 0.45, clouds: 0.45, atmo: hex('#a0d0ff'), atmoA: 0.5 },
        { palette: P('#3a4a4a', '#6a8070', '#a8b8a0', '#ffffff'), ocean: hex('#0a2a40'), sea: 0.6, clouds: 0.7, atmo: hex('#c0e8ff'), atmoA: 0.6 },
        { palette: P('#6a3a2a', '#9a5a3a', '#c89060', '#f0d8b0'), clouds: 0.3, atmo: hex('#ffc8a0'), atmoA: 0.45 },
      ][v];
    case 'rocky':
      return [
        { palette: P('#2a1a14', '#6a3a24', '#a8643a', '#e0a070'), craters: 0.6, atmo: hex('#ffb080'), atmoA: 0.18 },
        { palette: P('#1a1210', '#3a2018', '#7a3a1a', '#ff8a3a'), lava: true, craters: 0.2, atmo: hex('#ff7040'), atmoA: 0.25 },
        { palette: P('#2a2a30', '#5a5a64', '#8a8a92', '#c8c8cc'), craters: 0.9, atmo: hex('#c0c8ff'), atmoA: 0.1 },
        { palette: P('#3a2a20', '#7a5a40', '#b89070', '#e8d0b0'), ocean: hex('#1a3a5a'), sea: 0.38, clouds: 0.35, atmo: hex('#a0c8ff'), atmoA: 0.4 },
      ][v];
    case 'moon':
      return { palette: P('#2a2a2e', '#56565c', '#8e8e94', '#d0d0d4'), craters: 1 };
    case 'dwarf':
      return { palette: P('#2a2824', '#5a5650', '#8a847a', '#e8e4dc'), craters: 0.8 };
    case 'whitedwarf':
      return { palette: P('#9ab8ff', '#cfe0ff', '#ffffff', '#ffffff'), emissive: true, atmo: hex('#cfe0ff'), atmoA: 0.8, scale: 3 };
    case 'star':
      return { palette: P('#ff8a3a', '#ffc070', '#fff0c0', '#ffffff'), emissive: true, atmo: hex('#ffd38a'), atmoA: 0.8, scale: 3 };
    case 'giant':
      return [
        { palette: P('#5a0a04', '#b0300c', '#ff7a2a', '#ffd08a'), emissive: true, atmo: hex('#ff6a2a'), atmoA: 0.9, scale: 1.6 },
        { palette: P('#2a3a8a', '#6a8aff', '#c8d8ff', '#ffffff'), emissive: true, atmo: hex('#9ab8ff'), atmoA: 0.9, scale: 2.2 },
        { palette: P('#7a3a08', '#d0802a', '#ffd08a', '#fff8e0'), emissive: true, atmo: hex('#ffc070'), atmoA: 0.85, scale: 1.8 },
        { palette: P('#6a1a08', '#c04a1a', '#ff9a4a', '#ffe0b0'), emissive: true, atmo: hex('#ff8a4a'), atmoA: 0.9, scale: 1.4 },
      ][v];
    case 'neutron':
      return { palette: P('#6a8aff', '#b8ccff', '#ffffff', '#ffffff'), emissive: true, atmo: hex('#a8c0ff'), atmoA: 1, scale: 4 };
    case 'blackhole':
      return { palette: P('#000000', '#020204', '#050508', '#0a0a10'), atmo: hex('#ffb060'), atmoA: 0.9 };
    case 'nebula':
      return { palette: P('#3a1a4a', '#8a3a7a', '#e07aa8', '#ffd0e0'), clouds: 1, atmo: hex('#ff9ac8'), atmoA: 0.6, dim: 0.8 };
    case 'cluster':
      return { palette: P('#8aa0ff', '#c8d4ff', '#fff4e0', '#ffffff'), emissive: true, atmo: hex('#e0e8ff'), atmoA: 0.9, scale: 5 };
    case 'candidate':
      return { palette: P('#141820', '#2a3040', '#4a5468', '#7a8498'), clouds: 0.2, atmo: hex('#8a94ad'), atmoA: 0.25, dim: 0.55 };
    default:
      return { palette: P('#2a2a2a', '#5a5a5a', '#8a8a8a', '#c0c0c0') };
  }
}

/** Looks for bodies whose appearance is known (or described in the story). */
const KNOWN: Record<string, Look> = {
  mars: { palette: P('#3a1a10', '#8a3a1e', '#c8643a', '#e8b08a'), craters: 0.4, atmo: hex('#ffb08a'), atmoA: 0.25 },
  luna: { palette: P('#2a2a2e', '#5a5a60', '#9a9aa0', '#d8d8dc'), craters: 1 },
  callisto: { palette: P('#1a1612', '#3a3228', '#6a5e4e', '#b0a490'), craters: 1 },
  titan: { palette: P('#6a3a10', '#a8601e', '#d89040', '#f0c070'), clouds: 0.9, atmo: hex('#ffb050'), atmoA: 0.7 },
  ceres: { palette: P('#2a2824', '#4a4640', '#6a665e', '#f0f0ea'), craters: 0.9 },
  jupiter: { palette: P('#7a4e2c', '#c9925a', '#efd5a8', '#f7ead2'), bands: 1, atmo: hex('#ffd9a0'), atmoA: 0.35, scale: 1 },
  barnard_b: { palette: P('#1a1210', '#3a2018', '#7a3a1a', '#ff8a3a'), lava: true, craters: 0.2, atmo: hex('#ff7040'), atmoA: 0.25 },
  proxima_d: { palette: P('#1a1210', '#3a2018', '#7a3a1a', '#ff8a3a'), lava: true, craters: 0.2, atmo: hex('#ff7040'), atmoA: 0.2 },
  proxima_b: { palette: P('#3a2a20', '#7a5a40', '#b89070', '#e8d0b0'), ocean: hex('#1a3a5a'), sea: 0.4, clouds: 0.4, atmo: hex('#ffb0a0'), atmoA: 0.4 },
  trappist_e: { palette: P('#2a3a3a', '#5a6a5a', '#9aa08a', '#e8f0f0'), ocean: hex('#0e2a4a'), sea: 0.55, clouds: 0.5, atmo: hex('#ffb0a0'), atmoA: 0.45 },
};

export const lookForBody = (id: string, kind: BodyKind, seed: number): Look => KNOWN[id] ?? lookFor(kind, seed);

function ramp(p: RGB[], t: number): RGB {
  t = Math.max(0, Math.min(0.999, t)) * (p.length - 1);
  const i = Math.floor(t);
  return mix(p[i], p[i + 1], t - i);
}

/**
 * Render a lit sphere of the given look into a square canvas.
 * `light` is the direction towards the star in view space (x right, y down, z towards viewer).
 */
export function renderPlanet(size: number, look: Look, seed: number, light: [number, number, number] = [-0.65, -0.35, 0.68]): HTMLCanvasElement {
  const pad = Math.round(size * 0.18);
  const S = size + pad * 2;
  const [c, ctx] = makeCanvas(S, S);
  const img = ctx.createImageData(S, S);
  const d = img.data;
  const R = size / 2;
  const cx = S / 2, cy = S / 2;
  const L = Math.hypot(...light);
  const lx = light[0] / L, ly = light[1] / L, lz = light[2] / L;
  const tilt = (rng(seed)() - 0.5) * 0.5;
  const ct = Math.cos(tilt), st = Math.sin(tilt);
  const sc = (look.scale ?? 2.2) * (0.9 + rng(seed + 9)() * 0.4);
  const atmo = look.atmo ?? [255, 255, 255];
  const atmoA = look.atmoA ?? 0;
  for (let py = 0; py < S; py++) {
    for (let px = 0; px < S; px++) {
      const x = (px + 0.5 - cx) / R, y = (py + 0.5 - cy) / R;
      const rr = x * x + y * y;
      const i = (py * S + px) * 4;
      if (rr > 1) {
        // atmosphere halo outside the limb
        if (atmoA > 0 && rr < 1.32) {
          const dist = Math.sqrt(rr) - 1;
          const nx = x / Math.sqrt(rr), ny = y / Math.sqrt(rr);
          const lit = Math.max(0, nx * lx + ny * ly + 0.35);
          const a = Math.pow(1 - dist / 0.32, 3) * atmoA * (look.emissive ? 1 : lit) * 255;
          d[i] = atmo[0];
          d[i + 1] = atmo[1];
          d[i + 2] = atmo[2];
          d[i + 3] = Math.min(255, a);
        }
        continue;
      }
      const z = Math.sqrt(1 - rr);
      // rotate by axial tilt for texture lookup
      const tx = x * ct - y * st, ty = x * st + y * ct;
      const ux = tx * sc, uy = ty * sc, uz = z * sc;
      let col: RGB;
      if (look.bands !== undefined) {
        const warp = fbm(ux * 1.2, uy * 1.2, uz * 1.2, 4, seed) - 0.5;
        const lat = ty + warp * 0.18 * look.bands;
        const band = Math.sin(lat * 14 + Math.sin(lat * 5 + seed) * 1.5) * 0.5 + 0.5;
        const fine = fbm(ux * 0.6, uy * 6, uz * 0.6, 3, seed + 5);
        col = ramp(look.palette, band * 0.7 + fine * 0.3);
        // a great storm
        const sx = tx - 0.25, sy = ty - 0.3;
        const sd = (sx * sx) / 0.03 + (sy * sy) / 0.008;
        if (sd < 1 && look.bands >= 1) col = mix(col, ramp(look.palette, 0.05), (1 - sd) * 0.6);
      } else {
        const h = fbm(ux, uy, uz, 6, seed);
        if (look.ocean && h < (look.sea ?? 0.5)) {
          const depth = (look.sea! - h) / look.sea!;
          col = mix(look.ocean, mix(look.ocean, [0, 0, 0], 0.5), Math.min(1, depth * 3));
        } else {
          col = ramp(look.palette, (h - 0.25) * 1.6);
        }
        if (look.craters) {
          const cr = noise3(ux * 5, uy * 5, uz * 5, seed + 31);
          if (cr > 0.72) col = mix(col, [0, 0, 0], (cr - 0.72) * look.craters * 1.8);
          else if (cr > 0.66) col = mix(col, [255, 255, 255], (cr - 0.66) * look.craters * 1.5);
        }
        if (look.lava) {
          const crack = Math.abs(fbm(ux * 2, uy * 2, uz * 2, 4, seed + 77) - 0.5);
          if (crack < 0.03) col = mix([255, 120, 30], [255, 220, 120], 1 - crack / 0.03);
        }
      }
      if (look.clouds) {
        const cl = fbm(ux * 1.6 + 3, uy * 2.4, uz * 1.6, 5, seed + 101);
        const k = Math.max(0, (cl - (1 - look.clouds * 0.6)) * 3);
        col = mix(col, [245, 248, 255], Math.min(0.9, k));
      }
      let r: number, g: number, b: number;
      if (look.emissive) {
        const limb = 0.55 + 0.45 * z;
        r = col[0] * limb;
        g = col[1] * limb;
        b = col[2] * limb;
        if (look.palette[0][0] < 60) {
          // brown dwarf: faint own glow plus starlight
          const ndl = Math.max(0, x * lx + y * ly + z * lz);
          const k = 0.35 + 0.65 * ndl;
          r *= k;
          g *= k;
          b *= k;
        }
      } else {
        const ndl = x * lx + y * ly + z * lz;
        const lit = Math.max(0, Math.min(1, ndl * 1.05 + 0.03)) * 0.88;
        const amb = 0.035;
        r = col[0] * (lit + amb);
        g = col[1] * (lit + amb);
        b = col[2] * (lit + amb);
        // specular glint on oceans
        if (look.ocean) {
          const hx = lx, hy = ly, hz = lz + 1;
          const hl = Math.hypot(hx, hy, hz);
          const spec = Math.pow(Math.max(0, (x * hx + y * hy + z * hz) / hl), 60) * 0.6;
          r += 255 * spec;
          g += 245 * spec;
          b += 230 * spec;
        }
        // atmospheric rim scattering on the lit side
        if (atmoA > 0) {
          const rim = Math.pow(1 - z, 2.2) * atmoA * Math.max(0, ndl + 0.3);
          r += (atmo[0] - r) * Math.min(1, rim * 1.4);
          g += (atmo[1] - g) * Math.min(1, rim * 1.4);
          b += (atmo[2] - b) * Math.min(1, rim * 1.4);
        }
      }
      const dim = look.dim ?? 1;
      d[i] = r * dim;
      d[i + 1] = g * dim;
      d[i + 2] = b * dim;
      // anti-aliased edge
      d[i + 3] = Math.min(255, (1 - Math.sqrt(rr)) * R * 255 * 1.5);
    }
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

/** Planet sprite with padding stripped: drawn centred, `size` across the sphere itself. */
export function drawPlanet(ctx: CanvasRenderingContext2D, sprite: HTMLCanvasElement, x: number, y: number, size: number): void {
  const S = sprite.width;
  const scale = size / (S / 1.36);
  ctx.drawImage(sprite, x - (S * scale) / 2, y - (S * scale) / 2, S * scale, S * scale);
}
