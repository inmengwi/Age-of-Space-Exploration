import type { GameState, StarSystem } from './types';
import { SYSTEMS, SYSTEM_BY_ID, lightYears } from './data/stars';
import { jumpRange } from './state';

// Sun-centred polar star chart: angle = right ascension, radius = true distance.
// Distances up to 13 ly are drawn to scale over the inner 75% of the chart;
// farther stars are compressed into the outer ring so TRAPPIST-1 still fits.

const INNER = 13;
const MAX = 42;
const radial = (d: number) => (d <= INNER ? 0.75 * (d / INNER) : 0.75 + 0.25 * ((d - INNER) / (MAX - INNER)));

/** Hand-placed label offsets where neighbours would collide. */
const LABEL: Record<string, [number, number]> = {
  luyten: [0, -14], procyon: [0, 18], yzceti: [-34, 4], tauceti: [34, 4], uvceti: [0, 18],
  groombridge34: [0, -14], ross248: [16, -12], lacaille9352: [-18, 18], epsind: [0, -14], gj1061: [30, 4], kapteyn: [0, -14],
  wolf359: [0, -14], ross128: [0, 18], lalande: [0, 18], barnard: [0, -14], ross154: [0, 18],
};
/** Shorter names for crowded labels on the chart. */
const SHORT: Record<string, string> = {
  epseri: '엡실론 에리다니', epsind: '엡실론 인디', tauceti: '타우 세티', uvceti: 'UV 고래', lalande: '랄랑드', alphacen: '알파 센타우리',
};

function starColor(spectral: string): string {
  const c = spectral[0];
  if (c === 'A') return '#cfe0ff';
  if (c === 'F') return '#f4f1ff';
  if (c === 'G') return '#ffe9a8';
  if (c === 'K') return '#ffc477';
  return '#ff8f6b';
}
function starSize(s: StarSystem): number {
  const c = s.spectral[0];
  return c === 'A' ? 5.5 : c === 'F' ? 5 : c === 'G' ? 4.6 : c === 'K' ? 4 : 3.2;
}

interface Travel { from: StarSystem; to: StarSystem; start: number; duration: number; done: () => void }

export class StarMap {
  private ctx: CanvasRenderingContext2D;
  private bg: { x: number; y: number; r: number; p: number }[] = [];
  private cx = 0;
  private cy = 0;
  private R = 100;
  private hover: string | null = null;
  private travel: Travel | null = null;
  selected: string | null = null;
  hint: Set<string> = new Set(); // systems marked ✦
  onSelect: (id: string | null) => void = () => {};

  constructor(private canvas: HTMLCanvasElement, private getState: () => GameState) {
    this.ctx = canvas.getContext('2d')!;
    let seed = 11;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 320; i++) this.bg.push({ x: rnd(), y: rnd(), r: rnd() * 1.1 + 0.2, p: rnd() * 6.28 });
    new ResizeObserver(() => this.resize()).observe(canvas.parentElement!);
    canvas.addEventListener('mousemove', (e) => {
      this.hover = this.hit(e);
      canvas.style.cursor = this.hover ? 'pointer' : 'default';
    });
    canvas.addEventListener('mouseleave', () => (this.hover = null));
    canvas.addEventListener('click', (e) => {
      if (this.travel) return;
      this.selected = this.hit(e);
      this.onSelect(this.selected);
    });
    this.resize();
    const loop = (t: number) => {
      this.draw(t);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  animateJump(fromId: string, toId: string, done: () => void): void {
    const ly = lightYears(fromId, toId);
    this.travel = { from: SYSTEM_BY_ID[fromId], to: SYSTEM_BY_ID[toId], start: performance.now(), duration: Math.min(2200, 700 + ly * 80), done };
  }

  get traveling(): boolean {
    return this.travel !== null;
  }

  private resize(): void {
    const parent = this.canvas.parentElement!;
    const dpr = window.devicePixelRatio || 1;
    const w = parent.clientWidth;
    const h = parent.clientHeight;
    this.canvas.width = w * dpr;
    this.canvas.height = h * dpr;
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    this.cx = w / 2;
    this.cy = h / 2;
    this.R = Math.max(80, Math.min(w, h) / 2 - 34);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  xy(s: StarSystem): [number, number] {
    const a = (s.ra / 24) * Math.PI * 2 - Math.PI / 2; // 0h at the top, increasing clockwise
    const r = radial(s.dist) * this.R;
    return [this.cx + Math.cos(a) * r, this.cy + Math.sin(a) * r];
  }

  private hit(e: MouseEvent): string | null {
    const rect = this.canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    let best: string | null = null;
    let bestD = 16;
    for (const s of SYSTEMS) {
      const [x, y] = this.xy(s);
      const d = Math.hypot(x - mx, y - my);
      if (d < bestD) {
        bestD = d;
        best = s.id;
      }
    }
    return best;
  }

  private draw(t: number): void {
    const ctx = this.ctx;
    const st = this.getState();
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    ctx.clearRect(0, 0, w, h);
    const font = (px: number, weight = 400) => `${weight} ${px}px "Pretendard", "Noto Sans KR", system-ui, sans-serif`;

    for (const b of this.bg) {
      ctx.fillStyle = `rgba(210,222,255,${0.25 + 0.25 * Math.sin(t / 1100 + b.p)})`;
      ctx.beginPath();
      ctx.arc(b.x * w, b.y * h, b.r, 0, 6.29);
      ctx.fill();
    }

    // distance rings and RA spokes
    ctx.textAlign = 'left';
    for (const d of [5, 10, 13, 25, 40]) {
      const r = radial(d) * this.R;
      ctx.strokeStyle = d === 13 ? 'rgba(143,233,255,0.16)' : 'rgba(150,170,220,0.12)';
      ctx.setLineDash(d === 13 ? [4, 6] : []);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(this.cx, this.cy, r, 0, 6.29);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(170,185,225,0.45)';
      ctx.font = font(10);
      ctx.fillText(d === 13 ? '13광년 · 이 바깥은 압축' : `${d}광년`, this.cx + 4, this.cy - r - 3);
    }
    ctx.textAlign = 'center';
    for (let hr = 0; hr < 24; hr += 6) {
      const a = (hr / 24) * Math.PI * 2 - Math.PI / 2;
      ctx.fillStyle = 'rgba(170,185,225,0.35)';
      ctx.font = font(10);
      ctx.fillText(`적경 ${hr}h`, this.cx + Math.cos(a) * (this.R + 18), this.cy + Math.sin(a) * (this.R + 18) + 3);
    }

    const here = SYSTEM_BY_ID[st.system];
    const range = jumpRange(st);
    const [hx, hy] = this.xy(here);

    // reachable jumps from here (true 3D distance, so the chart can't show it as a circle)
    for (const s of SYSTEMS) {
      if (s.id === st.system) continue;
      const ly = lightYears(st.system, s.id);
      if (ly > range) continue;
      const [x, y] = this.xy(s);
      ctx.strokeStyle = s.id === this.selected ? 'rgba(143,233,255,0.85)' : 'rgba(143,233,255,0.22)';
      ctx.lineWidth = s.id === this.selected ? 1.6 : 1;
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.moveTo(hx, hy);
      ctx.lineTo(x, y);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // stars
    for (const s of SYSTEMS) {
      const [x, y] = this.xy(s);
      const visited = st.visited.includes(s.id);
      const ly = lightYears(st.system, s.id);
      const inRange = s.id === st.system || ly <= range;
      const r = starSize(s);
      const col = starColor(s.spectral);
      const g = ctx.createRadialGradient(x, y, 0, x, y, r * 4);
      g.addColorStop(0, col + (inRange ? 'aa' : '44'));
      g.addColorStop(1, col + '00');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r * 4, 0, 6.29);
      ctx.fill();
      ctx.fillStyle = col;
      ctx.globalAlpha = inRange ? 1 : 0.45;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, 6.29);
      ctx.fill();
      ctx.globalAlpha = 1;
      if (s.bodies.some((b) => b.station)) {
        ctx.strokeStyle = 'rgba(255,211,138,0.8)';
        ctx.lineWidth = 1.2;
        ctx.strokeRect(x - r - 3, y - r - 3, (r + 3) * 2, (r + 3) * 2);
      }
      if (s.id === this.selected || s.id === this.hover) {
        ctx.strokeStyle = s.id === this.selected ? '#8fe9ff' : 'rgba(255,255,255,0.55)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(x, y, r + 8, 0, 6.29);
        ctx.stroke();
      }
      const [lx, ly2] = LABEL[s.id] ?? [0, 16];
      ctx.font = font(11, visited ? 600 : 400);
      ctx.fillStyle = visited ? 'rgba(235,240,255,0.95)' : inRange ? 'rgba(200,212,240,0.75)' : 'rgba(170,180,210,0.42)';
      ctx.fillText(SHORT[s.id] ?? s.name.replace(/ \(.+\)/, ''), x + lx, y + ly2);
      if (this.hint.has(s.id)) {
        ctx.fillStyle = `rgba(242,139,211,${0.6 + 0.4 * Math.sin(t / 300)})`;
        ctx.font = font(13, 700);
        ctx.fillText('✦', x + r + 8, y - r - 2);
      }
    }

    // ship
    let sx = hx;
    let sy = hy - 14;
    let angle = Math.PI / 2;
    if (this.travel) {
      const tr = this.travel;
      const k = Math.min(1, (t - tr.start) / tr.duration);
      const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      const [ax, ay] = this.xy(tr.from);
      const [bx, by] = this.xy(tr.to);
      sx = ax + (bx - ax) * e;
      sy = ay + (by - ay) * e;
      angle = Math.atan2(by - ay, bx - ax);
      ctx.strokeStyle = 'rgba(143,233,255,0.6)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(sx, sy);
      ctx.stroke();
      if (k >= 1) {
        const done = tr.done;
        this.travel = null;
        done();
      }
    }
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(angle);
    ctx.shadowColor = '#8fe9ff';
    ctx.shadowBlur = 12;
    ctx.fillStyle = '#e8fbff';
    ctx.beginPath();
    ctx.moveTo(8, 0);
    ctx.lineTo(-6, -5);
    ctx.lineTo(-3, 0);
    ctx.lineTo(-6, 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}
