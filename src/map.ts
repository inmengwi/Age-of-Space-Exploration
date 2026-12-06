import type { GameState, StarSystem } from './types';
import { FACTIONS, SYSTEMS, SYSTEM_BY_ID } from './data/world';

const W = 1000;
const H = 600;

const KIND_COLOR: Record<StarSystem['kind'], string> = {
  port: '#ffffff',
  star: '#ffe7a8',
  nebula: '#f08bd6',
  anomaly: '#8fe9ff',
  ruin: '#c9b6ff',
  hazard: '#ff8a6a',
};

interface Travel {
  from: StarSystem;
  to: StarSystem;
  start: number;
  duration: number;
  done: () => void;
}

/** Canvas star map: draws revealed systems and lanes, handles hover/click. */
export class StarMap {
  private ctx: CanvasRenderingContext2D;
  private stars: { x: number; y: number; r: number; p: number }[] = [];
  private scale = 1;
  private ox = 0;
  private oy = 0;
  private hover: string | null = null;
  private travel: Travel | null = null;
  selected: string | null = null;
  onSelect: (id: string | null) => void = () => {};

  constructor(
    private canvas: HTMLCanvasElement,
    private getState: () => GameState,
  ) {
    this.ctx = canvas.getContext('2d')!;
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 260; i++) this.stars.push({ x: rnd() * W, y: rnd() * H, r: rnd() * 1.3 + 0.2, p: rnd() * 6.28 });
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

  /** Animates the ship along a lane, then calls done. */
  animateTravel(fromId: string, toId: string, done: () => void): void {
    const from = SYSTEM_BY_ID[fromId];
    const to = SYSTEM_BY_ID[toId];
    const dist = Math.hypot(from.x - to.x, from.y - to.y);
    this.travel = { from, to, start: performance.now(), duration: Math.min(1800, 500 + dist * 6), done };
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
    const pad = 50;
    this.scale = Math.min((w - pad * 2) / W, (h - pad * 2) / H);
    this.ox = (w - W * this.scale) / 2;
    this.oy = (h - H * this.scale) / 2;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  private px(x: number) {
    return this.ox + x * this.scale;
  }
  private py(y: number) {
    return this.oy + y * this.scale;
  }

  private hit(e: MouseEvent): string | null {
    const rect = this.canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const s = this.getState();
    let best: string | null = null;
    let bestD = 22;
    for (const id of s.revealed) {
      const sys = SYSTEM_BY_ID[id];
      const d = Math.hypot(this.px(sys.x) - mx, this.py(sys.y) - my);
      if (d < bestD) {
        bestD = d;
        best = id;
      }
    }
    return best;
  }

  private draw(t: number): void {
    const ctx = this.ctx;
    const s = this.getState();
    const cw = this.canvas.clientWidth;
    const ch = this.canvas.clientHeight;
    ctx.clearRect(0, 0, cw, ch);

    // background stars (stretched over the whole canvas)
    for (const st of this.stars) {
      const a = 0.35 + 0.35 * Math.sin(t / 900 + st.p);
      ctx.fillStyle = `rgba(220,230,255,${a})`;
      ctx.beginPath();
      ctx.arc((st.x / W) * cw, (st.y / H) * ch, st.r, 0, 6.29);
      ctx.fill();
    }

    // the unknown: a soft grey veil over the uncharted east
    const veil = ctx.createLinearGradient(this.px(430), 0, this.px(1000), 0);
    veil.addColorStop(0, 'rgba(120,130,160,0)');
    veil.addColorStop(1, 'rgba(120,130,160,0.10)');
    ctx.fillStyle = veil;
    ctx.fillRect(this.px(430), 0, cw, ch);
    ctx.textAlign = 'center';
    ctx.font = `600 ${Math.round(13 * Math.max(0.8, this.scale))}px "Pretendard", "Noto Sans KR", system-ui, sans-serif`;
    ctx.fillStyle = 'rgba(170,180,215,0.22)';
    ctx.fillText('미 확 인   영 역', this.px(800), this.py(40));

    const revealed = new Set(s.revealed);
    const visited = new Set(s.visited);

    // nebula glows
    for (const sys of SYSTEMS) {
      if (!revealed.has(sys.id) || sys.kind !== 'nebula') continue;
      const g = ctx.createRadialGradient(this.px(sys.x), this.py(sys.y), 0, this.px(sys.x), this.py(sys.y), 70 * this.scale);
      g.addColorStop(0, 'rgba(240,120,210,0.28)');
      g.addColorStop(1, 'rgba(240,120,210,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(this.px(sys.x), this.py(sys.y), 70 * this.scale, 0, 6.29);
      ctx.fill();
    }

    // lanes
    const drawn = new Set<string>();
    for (const id of s.revealed) {
      const a = SYSTEM_BY_ID[id];
      for (const bid of a.links) {
        const key = [id, bid].sort().join('-');
        if (drawn.has(key)) continue;
        drawn.add(key);
        const b = SYSTEM_BY_ID[bid];
        const fromHere = id === s.location || bid === s.location;
        if (revealed.has(bid)) {
          ctx.strokeStyle = fromHere ? 'rgba(140,220,255,0.75)' : 'rgba(140,170,220,0.25)';
          ctx.lineWidth = fromHere ? 1.6 : 1;
          ctx.setLineDash([]);
          ctx.beginPath();
          ctx.moveTo(this.px(a.x), this.py(a.y));
          ctx.lineTo(this.px(b.x), this.py(b.y));
          ctx.stroke();
        } else if (!b.storyOnly || visited.has(id)) {
          // a lane fading into the unknown
          const ex = a.x + (b.x - a.x) * 0.35;
          const ey = a.y + (b.y - a.y) * 0.35;
          const g = ctx.createLinearGradient(this.px(a.x), this.py(a.y), this.px(ex), this.py(ey));
          g.addColorStop(0, 'rgba(160,170,200,0.45)');
          g.addColorStop(1, 'rgba(160,170,200,0)');
          ctx.strokeStyle = g;
          ctx.lineWidth = 1;
          ctx.setLineDash([3, 5]);
          ctx.beginPath();
          ctx.moveTo(this.px(a.x), this.py(a.y));
          ctx.lineTo(this.px(ex), this.py(ey));
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }
    }

    // systems
    ctx.textAlign = 'center';
    for (const id of s.revealed) {
      const sys = SYSTEM_BY_ID[id];
      const x = this.px(sys.x);
      const y = this.py(sys.y);
      const isVisited = visited.has(id);
      const uncharted = !isVisited && !!sys.hidden;
      const r = sys.kind === 'port' ? 7 : 5.5;
      if (id === this.selected || id === this.hover) {
        ctx.strokeStyle = id === this.selected ? '#8fe9ff' : 'rgba(255,255,255,0.5)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(x, y, r + 7, 0, 6.29);
        ctx.stroke();
      }
      ctx.fillStyle = KIND_COLOR[sys.kind];
      ctx.globalAlpha = uncharted ? 0.55 + 0.25 * Math.sin(t / 400) : 1;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, 6.29);
      ctx.fill();
      ctx.globalAlpha = 1;
      if (sys.kind === 'port' && sys.faction) {
        ctx.strokeStyle = FACTIONS[sys.faction].color;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(x, y, r + 2.5, 0, 6.29);
        ctx.stroke();
      }
      ctx.font = '12px "Pretendard", "Noto Sans KR", system-ui, sans-serif';
      ctx.fillStyle = uncharted ? 'rgba(200,210,235,0.6)' : 'rgba(230,236,255,0.92)';
      ctx.fillText(uncharted ? `${sys.name} ?` : sys.name, x, y + r + 16);
    }

    // ship
    let sx = this.px(SYSTEM_BY_ID[s.location].x);
    let sy = this.py(SYSTEM_BY_ID[s.location].y);
    let angle = -Math.PI / 2;
    if (this.travel) {
      const tr = this.travel;
      const k = Math.min(1, (t - tr.start) / tr.duration);
      const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      sx = this.px(tr.from.x + (tr.to.x - tr.from.x) * e);
      sy = this.py(tr.from.y + (tr.to.y - tr.from.y) * e);
      angle = Math.atan2(tr.to.y - tr.from.y, tr.to.x - tr.from.x);
      if (k >= 1) {
        const done = tr.done;
        this.travel = null;
        done();
      }
    } else {
      sy -= 18;
      angle = Math.PI / 2;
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
