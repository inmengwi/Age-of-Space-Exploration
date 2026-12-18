import type { Body, GameState, StarSystem } from './types';
import { LOCAL_IDS, SYSTEMS, SYSTEM_BY_ID, lightYears } from './data/stars';
import { COMPANIONS, CONTEXT, DISK_RADIUS_LY, LANDMARKS, LOCAL_BUBBLE_LY, ORBITS, RADCLIFFE, SUN_TO_CENTER_LY, toGalactic, toXY, ARMS } from './data/cosmos';
import { REGIONS, type RegionId } from './data/galaxy';
import { deepRange, inRange, jumpRange } from './state';
import { shipName } from './data/ships';
import { GALAXY_HALF_LY, galaxyImage } from './art/paint/galaxy';
import { lookForBody, renderPlanet } from './art/paint/planet';

// A zoomable chart across four scales:
//   은하 (the Milky Way, ~100,000 ly) → 성간 항로 (~2,000 ly) → 항해 구역 (41 ly) → 항성계 (AU).
// Ports of call beyond 41 ly sit on the wide charts at their real galactic positions; the wide
// charts pan (drag) so any part of the galaxy can be brought to the centre.
// The 41 ly chart is Sun-centred and polar: angle = right ascension, radius = true distance.
// Distances up to 13 ly are to scale over the inner 75%; farther stars are compressed into the outer ring.
// The wider views are seen from above the galactic plane, galactic centre up.

const INNER = 13;
const MAX = 42;
const radial = (d: number) => (d <= INNER ? 0.75 * (d / INNER) : 0.75 + 0.25 * ((d - INNER) / (MAX - INNER)));

const LABEL: Record<string, [number, number]> = {
  luyten: [0, -14], procyon: [0, 18], yzceti: [-34, 4], tauceti: [34, 4], uvceti: [0, 18],
  groombridge34: [0, -14], ross248: [16, -12], lacaille9352: [-18, 18], epsind: [0, -14], gj1061: [30, 4], kapteyn: [0, -14],
  wolf359: [0, -14], ross128: [0, 18], lalande: [0, 18], barnard: [0, -14], ross154: [0, 18],
};
const SHORT: Record<string, string> = {
  epseri: '엡실론 에리다니', epsind: '엡실론 인디', tauceti: '타우 세티', uvceti: 'UV 고래', lalande: '랄랑드', alphacen: '알파 센타우리',
};

/** Approximate luminosity (Sun = 1) of the star the planets circle, for the habitable zone. */
const LUM: Record<string, number> = {
  sol: 1, alphacen: 1.52, proxima: 0.0017, barnard: 0.0035, wolf359: 0.0011, lalande: 0.021, sirius: 25.4, uvceti: 0.0006,
  ross154: 0.0038, ross248: 0.0018, epseri: 0.34, lacaille9352: 0.036, ross128: 0.0036, procyon: 6.9, '61cyg': 0.15,
  groombridge34: 0.022, epsind: 0.22, tauceti: 0.52, gj1061: 0.0017, yzceti: 0.0022, luyten: 0.0088, teegarden: 0.00073,
  kapteyn: 0.012, wolf1061: 0.01, gj876: 0.0122, altair: 10.6, gj581: 0.012, gj667: 0.14, gj667_c: 0.0137, vega: 40,
  fomalhaut: 16.6, trappist1: 0.00055,
};

/** Position in the wide charts (ly, galactic plane seen from the north, galactic centre up). */
const WIDE: Record<string, [number, number]> = Object.fromEntries(
  SYSTEMS.map((s) => [s.id, s.dist ? toXY(...toGalactic(s.ra, s.dec), s.dist) : [0, 0]] as [string, [number, number]]),
);
export const widePos = (id: string) => WIDE[id];
const isLocal = (id: string) => LOCAL_IDS.has(id);
const DEEP = SYSTEMS.filter((s) => !isLocal(s.id));
/** Centre of each region on the wide charts, for its label. */
const REGION_AT: [RegionId, number, number][] = (Object.keys(REGIONS) as RegionId[]).filter((r) => r !== 'local').map((r) => {
  const list = DEEP.filter((s) => s.region === r);
  const x = list.reduce((a, s) => a + WIDE[s.id][0], 0) / list.length;
  const y = list.reduce((a, s) => a + WIDE[s.id][1], 0) / list.length;
  return [r, x, y];
});

function starColor(spectral: string): string {
  const c = spectral[0];
  if (c === 'O' || c === 'B') return '#a8c0ff';
  if (c === 'A') return '#cfe0ff';
  if (c === 'F') return '#f4f1ff';
  if (c === 'G') return '#ffe9a8';
  if (c === 'K') return '#ffc477';
  if (c === 'T') return '#c0503a';
  return '#ff8f6b';
}
function starSize(s: StarSystem): number {
  const c = s.spectral[0];
  return c === 'A' ? 5.5 : c === 'F' ? 5 : c === 'G' ? 4.6 : c === 'K' ? 4 : 3.2;
}

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
/** 0 at e0, 1 at e1 (either order), smooth. */
const ramp = (v: number, e0: number, e1: number) => {
  const t = clamp((v - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};
const fmtLy = (n: number) => (n >= 10000 ? `${(n / 10000).toLocaleString('ko-KR')}만` : n.toLocaleString('ko-KR'));

export const ZOOM = { galaxy: -3.12, neighborhood: -1.64, local: 0, localMax: 0.5 } as const;
export type Level = 'galaxy' | 'neighborhood' | 'local' | 'system';
const LEVEL_NAME: Record<Level, string> = { galaxy: '우리 은하', neighborhood: '성간 항로', local: '항해 구역', system: '항성계' };
const LEVEL_NOTE: Record<Level, string> = {
  galaxy: '우리 은하를 위에서 본 도식 · 지름 약 10만 광년 · 태양은 중심에서 약 2만 7천 광년 (GRAVITY 2021) · 끌어서 둘러보기',
  neighborhood: '은하면 위에서 본 실제 은하좌표와 거리 · 점선 원: 심우주 도약 한계 · 별을 누르면 정보, 끌어서 둘러보기',
  local: '별의 위치: 실제 적경(방향)과 태양으로부터의 거리 · 점선: 지금 도약할 수 있는 별 · 네모: 정거장 · 별을 두 번 누르면 항성계로',
  system: '실제 궤도 반지름(AU)을 로그 축척으로 · 초록 띠: 거주가능영역 추정 · 천체를 누르면 정보',
};

interface Travel { from: StarSystem; to: StarSystem; start: number; duration: number; done: () => void; wide: boolean }
interface Hit { id: string; x: number; y: number; r: number }

export class StarMap {
  private ctx: CanvasRenderingContext2D;
  private bg: { x: number; y: number; r: number; p: number }[] = [];
  private field: { x: number; y: number; m: number }[] = [];
  private cx = 0;
  private cy = 0;
  private R = 100;
  private hover: string | null = null;
  private hoverMark: number | null = null;
  private travel: Travel | null = null;
  private sprites = new Map<string, HTMLCanvasElement>();
  private sysHits: Hit[] = [];
  private markHits: Hit[] = [];
  private wideHits: Hit[] = [];
  /** Focus of the wide charts (ly): F for the interstellar chart, G for the galaxy view. */
  private F: [number, number] = [0, 0];
  private G: [number, number] = [0, -SUN_TO_CENTER_LY];
  private dragF: { F: [number, number]; G: [number, number] } | null = null;
  private lastSystem: string | null = null;
  // camera
  private z: number = ZOOM.local;
  private zt: number = ZOOM.local;
  private ox = 0; // chart-space point (px at m = 1) shown at the screen centre
  private oy = 0;
  private anchor: { qx: number; qy: number; px: number; py: number } | null = null;
  private sys: string | null = null;
  private st = 0;
  private stT = 0;
  private pushIn = 0; // wheel accumulation past the closest local zoom
  private drag: { x: number; y: number; ox: number; oy: number; moved: boolean } | null = null;
  /** Fingers on the chart (touch screens) and the pinch they make. */
  private pointers = new Map<number, [number, number]>();
  private pinch: { d: number; z: number } | null = null;
  private pinchEnd = 0;
  /** Touch screens get larger tap targets. */
  private coarse = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  private levelEls: Partial<Record<Level, HTMLButtonElement>> = {};
  private legend: HTMLElement | null = null;
  private shownLevel: Level | null = null;
  selected: string | null = null;
  hint: Set<string> = new Set(); // systems marked ✦
  hintBodies: Set<string> = new Set();
  onSelect: (id: string | null) => void = () => {};
  onBody: (id: string) => void = () => {};

  constructor(private canvas: HTMLCanvasElement, private getState: () => GameState) {
    this.ctx = canvas.getContext('2d')!;
    let seed = 11;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 320; i++) this.bg.push({ x: rnd(), y: rnd(), r: rnd() * 1.1 + 0.2, p: rnd() * 6.28 });
    // field stars of the solar neighbourhood, thinning with distance, denser towards the galactic plane
    for (let i = 0; i < 2200; i++) {
      const d = 45 + Math.pow(rnd(), 0.7) * 3200;
      const a = rnd() * Math.PI * 2;
      this.field.push({ x: Math.cos(a) * d, y: Math.sin(a) * d, m: rnd() });
    }
    this.buildControls();
    new ResizeObserver(() => this.resize()).observe(canvas.parentElement!);
    canvas.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch') this.coarse = true;
      this.pointers.set(e.pointerId, [e.clientX, e.clientY]);
      if (this.pointers.size === 2) {
        // two fingers: pinch to zoom, no panning
        const [a, b] = [...this.pointers.values()];
        this.pinch = { d: Math.max(20, Math.hypot(a[0] - b[0], a[1] - b[1])), z: this.zt };
        this.drag = null;
        return;
      }
      this.drag = { x: e.clientX, y: e.clientY, ox: this.ox, oy: this.oy, moved: false };
      this.dragF = { F: [...this.F], G: [...this.G] };
    });
    const release = (e: PointerEvent) => {
      this.pointers.delete(e.pointerId);
      if (this.pinch && this.pointers.size < 2) {
        this.pinch = null;
        this.pinchEnd = performance.now();
      }
      setTimeout(() => (this.drag = null), 0);
    };
    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', release);
    canvas.addEventListener('pointermove', (e) => {
      if (this.pointers.has(e.pointerId)) this.pointers.set(e.pointerId, [e.clientX, e.clientY]);
      if (this.pinch && this.pointers.size >= 2) {
        if (this.travel) return;
        const [a, b] = [...this.pointers.values()];
        const ratio = Math.hypot(a[0] - b[0], a[1] - b[1]) / this.pinch.d;
        if (this.st > 0.5 || this.stT > 0) {
          if (ratio < 0.8) this.leaveSystem();
          return;
        }
        this.zt = clamp(this.pinch.z + Math.log10(ratio) * 1.4, ZOOM.galaxy, ZOOM.localMax);
        const rect = canvas.getBoundingClientRect();
        const qx = (a[0] + b[0]) / 2 - rect.left, qy = (a[1] + b[1]) / 2 - rect.top;
        if (this.zt > 0) {
          const m = Math.pow(10, this.z);
          this.anchor = { qx, qy, px: this.ox + (qx - this.cx) / m, py: this.oy + (qy - this.cy) / m };
        } else this.anchor = null;
        return;
      }
      if (this.drag && e.buttons) {
        const dx = e.clientX - this.drag.x, dy = e.clientY - this.drag.y;
        if (Math.hypot(dx, dy) > 4) this.drag.moved = true;
        if (this.drag.moved && this.st < 0.5) {
          if (this.level() === 'local' && this.nearSun() > 0.5) {
            const m = Math.pow(10, this.z);
            this.anchor = null;
            this.ox = this.drag.ox - dx / Math.max(1, m);
            this.oy = this.drag.oy - dy / Math.max(1, m);
            this.clampPan();
          } else if (this.dragF) {
            // pan the wide charts
            const k = this.sunScreen()[2];
            const t = this.galaxyT();
            if (t > 0.5) this.G = [this.dragF.G[0] - dx / k, this.dragF.G[1] - dy / k];
            else this.F = [this.dragF.F[0] - dx / k, this.dragF.F[1] - dy / k];
            this.clampWide();
          }
        }
      }
      const [mx, my] = this.mouse(e);
      this.hover = this.hitStar(mx, my) ?? this.hitList(this.sysHits, mx, my) ?? this.hitList(this.wideHits, mx, my);
      const mk = this.hitList(this.markHits, mx, my);
      this.hoverMark = mk === null ? null : Number(mk);
      canvas.style.cursor = this.drag?.moved && e.buttons ? 'grabbing' : this.hover ? 'pointer' : 'default';
    });
    canvas.addEventListener('mouseleave', () => {
      this.hover = null;
      this.hoverMark = null;
    });
    canvas.addEventListener('click', (e) => {
      if (this.travel || this.drag?.moved || performance.now() - this.pinchEnd < 350) return;
      const [mx, my] = this.mouse(e);
      if (this.st > 0.5) {
        const b = this.hitList(this.sysHits, mx, my);
        if (b) this.onBody(b);
        return;
      }
      const local = this.hitStar(mx, my);
      const wide = local ? null : this.hitList(this.wideHits, mx, my);
      if (wide === '_sun') {
        // the 41 ly zone: dive into it
        this.F = [0, 0];
        this.goLevel('local');
        return;
      }
      if (wide) {
        this.selected = wide;
        this.onSelect(wide);
        return;
      }
      if (this.level() !== 'local') return;
      const id = this.hitStar(mx, my);
      // a tap on empty space keeps the target on touch screens (fingers miss), clears it with a mouse
      if (!id && this.coarse) return;
      this.selected = id;
      this.onSelect(this.selected);
    });
    canvas.addEventListener('dblclick', (e) => {
      if (this.travel || this.st > 0.5) return;
      const [mx, my] = this.mouse(e);
      const id = this.hitStar(mx, my) ?? this.hitList(this.wideHits, mx, my);
      if (id && id !== '_sun') this.focusSystem(id);
    });
    canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      if (this.travel) return;
      const dz = -e.deltaY * (e.deltaMode === 1 ? 0.05 : 0.0016);
      if (this.st > 0.5 || this.stT > 0) {
        if (dz < 0) this.leaveSystem();
        return;
      }
      if (dz > 0 && this.zt >= ZOOM.localMax - 1e-3) {
        this.pushIn += dz;
        if (this.pushIn > 0.35) {
          const id = this.nearestToCentre();
          if (id) this.focusSystem(id);
          this.pushIn = 0;
        }
        return;
      }
      this.pushIn = 0;
      this.zt = clamp(this.zt + dz, ZOOM.galaxy, ZOOM.localMax);
      const [qx, qy] = this.mouse(e);
      if (this.zt > 0) {
        const m = Math.pow(10, this.z);
        this.anchor = { qx, qy, px: this.ox + (qx - this.cx) / m, py: this.oy + (qy - this.cy) / m };
      } else this.anchor = null;
    }, { passive: false });
    this.resize();
    const loop = (t: number) => {
      this.update();
      this.draw(t);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  // ───────────────────────────── public

  animateJump(fromId: string, toId: string, done: () => void): void {
    const ly = lightYears(fromId, toId);
    if (isLocal(fromId) && isLocal(toId)) {
      this.F = [0, 0];
      this.goLevel('local');
      this.travel = { from: SYSTEM_BY_ID[fromId], to: SYSTEM_BY_ID[toId], start: performance.now(), duration: Math.min(2200, 700 + ly * 80), done, wide: false };
      return;
    }
    // a deep-space jump: frame both ends on the wide chart
    this.leaveSystem();
    const [ax, ay] = WIDE[fromId], [bx, by] = WIDE[toId];
    this.F = [(ax + bx) / 2, (ay + by) / 2];
    this.G = [...this.F];
    this.zt = this.fitZoom(Math.max(60, ly));
    this.anchor = null;
    this.travel = { from: SYSTEM_BY_ID[fromId], to: SYSTEM_BY_ID[toId], start: performance.now(), duration: Math.min(3400, 1600 + Math.log10(ly) * 400), done, wide: true };
  }

  /** Zoom at which a span of `ly` light years fills most of the chart. */
  private fitZoom(ly: number): number {
    return clamp(Math.log10((0.75 * 41) / ly), ZOOM.galaxy, -0.6);
  }

  /** Picks a star from outside the chart (the destination list) and brings it into view. */
  select(id: string | null): void {
    this.selected = id;
    if (id && !this.travel) {
      if (isLocal(id) && isLocal(this.getState().system)) {
        if (this.level() !== 'local') this.goLevel('local');
        else this.leaveSystem();
        if (this.zt > 0.05) {
          const [px, py] = this.chartPos(SYSTEM_BY_ID[id]);
          this.anchor = { qx: this.cx, qy: this.cy, px, py };
        }
      } else {
        // frame the ship and the target together on the interstellar chart
        this.leaveSystem();
        const here = WIDE[this.getState().system] ?? [0, 0];
        const there = WIDE[id];
        this.F = [(here[0] + there[0]) / 2, (here[1] + there[1]) / 2];
        this.G = [...this.F];
        this.zt = this.fitZoom(Math.max(90, Math.hypot(there[0] - here[0], there[1] - here[1]) * 1.3));
        this.anchor = null;
      }
    }
    this.onSelect(id);
  }

  /** Brings the chart to where the ship is (after a jump, on load). */
  followShip(): void {
    const id = this.getState().system;
    if (isLocal(id)) {
      this.F = [0, 0];
      if (this.level() !== 'local' && this.zt > ZOOM.neighborhood) this.goLevel('local');
      return;
    }
    this.F = [...WIDE[id]];
    this.G = [...WIDE[id]];
    if (this.zt > -0.9 || this.zt < -2.4) this.zt = -1.35;
    this.anchor = null;
  }

  get traveling(): boolean {
    return this.travel !== null;
  }

  focusSystem(id: string): void {
    this.sys = id;
    this.stT = 1;
    if (!isLocal(id)) {
      this.F = [...WIDE[id]];
      return;
    }
    const [px, py] = this.chartPos(SYSTEM_BY_ID[id]);
    this.anchor = { qx: this.cx, qy: this.cy, px, py };
    this.zt = ZOOM.localMax;
  }

  goLevel(l: Level): void {
    if (l === 'system') return this.focusSystem(this.selected ?? this.getState().system);
    this.leaveSystem();
    this.zt = ZOOM[l];
    this.anchor = null;
    if (l === 'local') {
      this.ox = 0;
      this.oy = 0;
      this.F = [0, 0];
    }
    if (l === 'galaxy') this.G = [0, -SUN_TO_CENTER_LY];
    if (l === 'neighborhood' && !isLocal(this.getState().system) && Math.hypot(...this.F) < 50) this.F = [...WIDE[this.getState().system]];
  }

  /** 1 when the wide focus sits on the Sun (the polar 41 ly chart shows), 0 far away. */
  private nearSun(): number {
    const [fx, fy] = this.focus();
    return 1 - ramp(Math.hypot(fx, fy), 20, 80);
  }

  /** 0 in the interstellar chart, 1 in the galaxy view. */
  private galaxyT(): number {
    return ramp(this.z, -2.2, -3.0);
  }

  /** Effective focus of the wide charts. */
  private focus(): [number, number] {
    const t = this.galaxyT();
    return [this.F[0] + (this.G[0] - this.F[0]) * t, this.F[1] + (this.G[1] - this.F[1]) * t];
  }

  private clampWide(): void {
    const lim = 60000;
    for (const P of [this.F, this.G]) {
      P[0] = clamp(P[0], -lim, lim);
      P[1] = clamp(P[1], -lim - SUN_TO_CENTER_LY, lim);
    }
  }

  level(): Level {
    if (this.st > 0.5 || this.stT > 0.5) return 'system';
    if (this.z > -0.8) return 'local';
    if (this.z > -2.4) return 'neighborhood';
    return 'galaxy';
  }

  // ───────────────────────────── camera

  private leaveSystem(): void {
    if (this.stT === 0 && this.st === 0) return;
    this.stT = 0;
    this.zt = Math.min(this.zt, 0.25);
  }

  private update(): void {
    const sysNow = this.getState().system;
    if (sysNow !== this.lastSystem && !this.travel) {
      const first = this.lastSystem === null;
      this.lastSystem = sysNow;
      if (first || !isLocal(sysNow)) this.followShip();
    }
    this.z += (this.zt - this.z) * 0.14;
    if (Math.abs(this.zt - this.z) < 1e-3) this.z = this.zt;
    this.st += (this.stT - this.st) * 0.12;
    if (Math.abs(this.stT - this.st) < 1e-3) this.st = this.stT;
    const m = this.mag();
    if (this.anchor) {
      this.ox = this.anchor.px - (this.anchor.qx - this.cx) / m;
      this.oy = this.anchor.py - (this.anchor.qy - this.cy) / m;
      if (this.z === this.zt && this.st === this.stT) this.anchor = null;
    } else if (this.z < 0 && this.nearSun() > 0.5) {
      this.ox *= 0.85;
      this.oy *= 0.85;
    }
    if (!this.anchor) this.clampPan();
    const lv = this.level();
    if (lv !== this.shownLevel) {
      this.shownLevel = lv;
      for (const [k, el] of Object.entries(this.levelEls)) el!.classList.toggle('on', k === lv);
      if (this.legend) this.legend.textContent = LEVEL_NOTE[lv];
    }
  }

  /** Chart magnification, including the extra push while diving into a system. */
  private mag(): number {
    return Math.pow(10, this.z) * (1 + this.st * 7);
  }

  private clampPan(): void {
    const lim = this.R * 1.05;
    const d = Math.hypot(this.ox, this.oy);
    if (d > lim) {
      this.ox *= lim / d;
      this.oy *= lim / d;
    }
  }

  private chartPos(s: StarSystem): [number, number] {
    const a = (s.ra / 24) * Math.PI * 2 - Math.PI / 2; // 0h at the top, increasing clockwise
    const r = radial(s.dist) * this.R;
    return [Math.cos(a) * r, Math.sin(a) * r];
  }

  /** Sun's screen position and px per ly in the wide views (chart rim = 41 ly). The wide focus sits at the centre. */
  private sunScreen(): [number, number, number] {
    const m = this.mag();
    const k = (this.R * m) / 41;
    const [fx, fy] = this.focus();
    return [this.cx - fx * k, this.cy - fy * k, k];
  }

  /** Screen position of a point of the wide charts (ly). */
  private wideXY(p: [number, number]): [number, number] {
    const [sx, sy, k] = this.sunScreen();
    return [sx + p[0] * k, sy + p[1] * k];
  }

  xy(s: StarSystem): [number, number] {
    const [px, py] = this.chartPos(s);
    const m = this.mag();
    const [sx, sy] = this.sunScreen();
    return [sx + (px - this.ox) * m, sy + (py - this.oy) * m];
  }

  private mouse(e: MouseEvent): [number, number] {
    const rect = this.canvas.getBoundingClientRect();
    return [e.clientX - rect.left, e.clientY - rect.top];
  }

  private hitStar(mx: number, my: number): string | null {
    if (this.level() !== 'local' || this.nearSun() < 0.5) return null;
    let best: string | null = null;
    let bestD = this.coarse ? 28 : 16;
    for (const s of SYSTEMS) {
      if (!isLocal(s.id)) continue;
      const [x, y] = this.xy(s);
      const d = Math.hypot(x - mx, y - my);
      if (d < bestD) {
        bestD = d;
        best = s.id;
      }
    }
    return best;
  }

  private hitList(list: Hit[], mx: number, my: number): string | null {
    let best: string | null = null;
    let bestD = Infinity;
    for (const h of list) {
      const d = Math.hypot(h.x - mx, h.y - my);
      if (d < Math.max(this.coarse ? 24 : 12, h.r + 6) && d < bestD) {
        bestD = d;
        best = h.id;
      }
    }
    return best;
  }

  private nearestToCentre(): string | null {
    if (this.selected) return this.selected;
    let best: string | null = null;
    let bestD = Infinity;
    for (const s of SYSTEMS) {
      const [x, y] = isLocal(s.id) ? this.xy(s) : this.wideXY(WIDE[s.id]);
      const d = Math.hypot(x - this.cx, y - this.cy);
      if (d < bestD) {
        bestD = d;
        best = s.id;
      }
    }
    return best;
  }

  private buildControls(): void {
    const wrap = this.canvas.parentElement!;
    const box = document.createElement('div');
    box.className = 'zoom-ctl';
    const levels: Level[] = ['galaxy', 'neighborhood', 'local', 'system'];
    box.innerHTML = `<button class="zbtn" data-z="in" title="확대">＋</button>${levels.map((l) => `<button class="zlvl" data-l="${l}">${LEVEL_NAME[l]}</button>`).join('')}<button class="zbtn" data-z="out" title="축소">－</button>`;
    wrap.appendChild(box);
    box.querySelectorAll<HTMLButtonElement>('.zlvl').forEach((b) => {
      this.levelEls[b.dataset.l as Level] = b;
      b.onclick = () => this.goLevel(b.dataset.l as Level);
    });
    const order: Level[] = ['galaxy', 'neighborhood', 'local', 'system'];
    box.querySelectorAll<HTMLButtonElement>('.zbtn').forEach((b) => {
      b.onclick = () => {
        const i = order.indexOf(this.level());
        if (b.dataset.z === 'in') {
          if (this.level() === 'local' && this.zt < ZOOM.localMax - 0.05) this.zt = ZOOM.localMax;
          else if (i < 3) this.goLevel(order[i + 1]);
        } else if (this.level() === 'local' && this.zt > 0.05) this.goLevel('local');
        else if (i > 0) this.goLevel(order[i - 1]);
      };
    });
    this.legend = document.querySelector('.map-legend');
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

  // ───────────────────────────── drawing

  private placed: [number, number, number, number][] = [];

  /** Draw a label at the first candidate offset that does not collide with earlier labels. */
  private place(text: string, x: number, y: number, offsets: [number, number][], font: string, color: string, force = false, sub?: { text: string; font: string; color: string }): boolean {
    const ctx = this.ctx;
    if (sub) ctx.font = sub.font;
    const sw = sub ? ctx.measureText(sub.text).width : 0;
    ctx.font = font;
    const tw = Math.max(ctx.measureText(text).width, sw);
    const th = sub ? 26 : 14;
    const free = offsets.find(([dx, dy]) => {
      const bx = x + dx - tw / 2, by = y + dy - 11;
      return !this.placed.some(([px, py, pw, ph]) => bx < px + pw && bx + tw > px && by < py + ph && by + th > py);
    });
    for (const [dx, dy] of free ? [free] : force ? offsets.slice(0, 1) : []) {
      const bx = x + dx - tw / 2, by = y + dy - 11;
      this.placed.push([bx - 2, by - 1, tw + 4, th + 2]);
      ctx.textAlign = 'center';
      ctx.shadowColor = 'rgba(0,0,0,0.9)';
      ctx.shadowBlur = 4;
      ctx.fillStyle = color;
      ctx.fillText(text, x + dx, y + dy);
      if (sub) {
        ctx.font = sub.font;
        ctx.fillStyle = sub.color;
        ctx.fillText(sub.text, x + dx, y + dy + 13);
      }
      ctx.shadowBlur = 0;
      return true;
    }
    return false;
  }

  private font(px: number, weight = 400): string {
    return `${weight} ${px}px "Pretendard", "Noto Sans KR", system-ui, sans-serif`;
  }

  private draw(t: number): void {
    const ctx = this.ctx;
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    ctx.clearRect(0, 0, w, h);
    this.sysHits = [];
    this.markHits = [];
    this.wideHits = [];
    this.placed = [];
    const z = this.z;
    const near = this.nearSun();
    const aGal = ramp(z, -2.05, -2.7);
    const aNei = Math.max(ramp(z, -0.45, -1.0), 1 - near) * ramp(z, -2.95, -2.35);
    const aLoc = ramp(z, -1.15, -0.55) * (1 - this.st) * near;
    const aWide = (1 - ramp(z, -1.15, -0.55) * near) * (1 - this.st);

    // twinkling backdrop, fading as the galaxy takes over
    ctx.globalAlpha = 1 - aGal * 0.7;
    for (const b of this.bg) {
      ctx.fillStyle = `rgba(210,222,255,${0.25 + 0.25 * Math.sin(t / 1100 + b.p)})`;
      ctx.beginPath();
      ctx.arc(b.x * w, b.y * h, b.r, 0, 6.29);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    if (aGal > 0.01) this.drawGalaxy(aGal);
    if (aNei > 0.01) this.drawNeighborhood(aNei);
    if (aWide > 0.01 || this.travel?.wide) this.drawWide(t, Math.max(aWide, this.travel?.wide ? 1 : 0));
    if (aLoc > 0.01) {
      ctx.globalAlpha = aLoc;
      this.drawLocal(t);
      ctx.globalAlpha = 1;
    } else if (this.travel && !this.travel.wide) this.drawLocal(t);
    if (this.st > 0.01 && this.sys) this.drawSystem(t, this.st);
    this.drawScale(w, h);
  }

  private drawScale(w: number, h: number): void {
    const ctx = this.ctx;
    if (this.st > 0.5) return;
    const m = this.mag();
    const lv = this.level();
    const polar = lv === 'local' && this.nearSun() > 0.5;
    const pxPerLy = polar ? (0.75 * this.R * m) / INNER : (this.R * m) / 41;
    const target = 110 / pxPerLy;
    const p = Math.pow(10, Math.floor(Math.log10(target)));
    const nice = [1, 2, 5, 10].map((f) => f * p).reduce((a, b) => (Math.abs(b - target) < Math.abs(a - target) ? b : a));
    const len = nice * pxPerLy;
    const x1 = w - 24, x0 = x1 - len, y = h - 22;
    ctx.strokeStyle = 'rgba(200,215,245,0.7)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x0, y - 4);
    ctx.lineTo(x0, y);
    ctx.lineTo(x1, y);
    ctx.lineTo(x1, y - 4);
    ctx.stroke();
    ctx.fillStyle = 'rgba(200,215,245,0.85)';
    ctx.font = this.font(11, 600);
    ctx.textAlign = 'center';
    ctx.fillText(`${fmtLy(nice)}광년${polar ? ' (13광년 안쪽 기준)' : ''}`, (x0 + x1) / 2, y - 8);
  }

  private drawGalaxy(alpha: number): void {
    const ctx = this.ctx;
    const [sx, sy, k] = this.sunScreen();
    const gx = sx, gy = sy - SUN_TO_CENTER_LY * k;
    const img = galaxyImage();
    ctx.save();
    ctx.globalAlpha = alpha;
    const half = GALAXY_HALF_LY * k;
    ctx.drawImage(img, gx - half, gy - half, half * 2, half * 2);
    // labels
    ctx.textAlign = 'left';
    ctx.font = this.font(11);
    const armLabels: [string, number, number][] = [];
    for (const arm of ARMS) {
      if (arm.at === SUN_TO_CENTER_LY) continue;
      const y = gy + arm.at * k;
      ctx.strokeStyle = 'rgba(190,210,255,0.35)';
      ctx.beginPath();
      ctx.moveTo(gx - 4, y);
      ctx.lineTo(gx - 40, y - 10);
      ctx.stroke();
      armLabels.push([arm.name, gx - 44 - ctx.measureText(arm.name).width / 2, y - 12]);
    }
    this.place('은하 중심 · 궁수자리 A*', gx, gy - 12500 * k - 14, [[0, 0]], this.font(12, 700), 'rgba(255,236,200,0.95)', true,
      { text: '태양 질량 약 400만 배의 블랙홀이 있다', font: this.font(10), color: 'rgba(255,236,200,0.6)' });
    // the Sun, here
    const pulse = 6 + 3 * Math.sin(performance.now() / 300);
    ctx.strokeStyle = '#8fe9ff';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(sx, sy, pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.arc(sx, sy, 2.5, 0, Math.PI * 2);
    ctx.fill();
    {
      const sunText = isLocal(this.getState().system) ? '태양 · 우리가 있는 곳' : '태양 · 인류의 고향';
      const subText = '인류가 가 본 41광년은 이 점보다 작다';
      ctx.font = this.font(10);
      const half = ctx.measureText(subText).width / 2;
      this.place(sunText, sx + 14 + half, sy + 4, [[0, 0], [-28 - half * 2, 0], [-half - 14, -22]], this.font(12, 700), '#8fe9ff', true,
        { text: subText, font: this.font(10), color: 'rgba(143,233,255,0.75)' });
    }
    for (const [name, x, y] of armLabels) this.place(name, x, y, [[0, 0], [0, -14], [0, 14]], this.font(11), 'rgba(210,222,250,0.85)');
    // disk scale
    ctx.strokeStyle = 'rgba(200,215,245,0.18)';
    ctx.setLineDash([3, 6]);
    ctx.beginPath();
    ctx.arc(gx, gy, DISK_RADIUS_LY * k, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  private drawNeighborhood(alpha: number): void {
    const ctx = this.ctx;
    const [sx, sy, k] = this.sunScreen();
    const P = (lx: number, ly: number): [number, number] => [sx + lx * k, sy + ly * k];
    ctx.save();
    ctx.globalAlpha = alpha;
    // glow of the Milky Way towards the galactic centre (up)
    const g = ctx.createLinearGradient(0, sy - 3000 * k, 0, sy + 3000 * k);
    g.addColorStop(0, 'rgba(255,220,180,0.10)');
    g.addColorStop(0.5, 'rgba(160,180,255,0.03)');
    g.addColorStop(1, 'rgba(120,140,220,0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, this.canvas.clientWidth, this.canvas.clientHeight);
    // field stars
    for (const f of this.field) {
      const [x, y] = P(f.x, f.y);
      ctx.fillStyle = `rgba(220,230,255,${0.15 + f.m * 0.5})`;
      ctx.fillRect(x, y, f.m > 0.9 ? 1.6 : 1, f.m > 0.9 ? 1.6 : 1);
    }
    // Local Bubble
    let bubbleLabel: number[] = [];
    ctx.beginPath();
    for (let i = 0; i <= 64; i++) {
      const a = (i / 64) * Math.PI * 2;
      const rr = LOCAL_BUBBLE_LY * (1 + 0.18 * Math.sin(a * 3 + 1) + 0.1 * Math.sin(a * 5 + 2));
      const [x, y] = P(Math.cos(a) * rr - 60, Math.sin(a) * rr + 40);
      if (i) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
    }
    ctx.fillStyle = 'rgba(110,170,255,0.05)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(140,190,255,0.35)';
    ctx.setLineDash([2, 5]);
    ctx.stroke();
    ctx.setLineDash([]);
    {
      const [x, y] = P(-60, 40 + LOCAL_BUBBLE_LY * 1.22);
      const [x2, y2] = P(-60, 40 - LOCAL_BUBBLE_LY * 1.12);
      bubbleLabel = [x, y, x2, y2];
    }
    // Radcliffe Wave
    ctx.beginPath();
    RADCLIFFE.forEach(([l, d], i) => {
      const [x, y] = P(...toXY(l, 0, d));
      if (i) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
    });
    ctx.strokeStyle = 'rgba(255,150,190,0.22)';
    ctx.lineWidth = 3;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.lineWidth = 1;
    {
      const [x, y] = P(...toXY(150, 0, 1050));
      ctx.fillStyle = 'rgba(255,170,200,0.8)';
      ctx.font = this.font(11);
      ctx.textAlign = 'center';
      ctx.fillText('래드클리프 파동 · 길이 약 9천 광년, 출렁이는 별 탄생 구름 띠', x, y + 22);
    }
    // reserve the Sun's label first so landmarks avoid it
    {
      const reach = Math.max(3, 41 * k);
      this.place('태양 · 항해 구역 (41광년)', sx + reach + 76, sy + 4, [[0, 0]], this.font(11, 700), '#8fe9ff', true);
    }
    // landmarks
    LANDMARKS.forEach((lm, i) => {
      const [x, y] = P(...toXY(lm.l, lm.b, lm.d));
      const size = Math.max(3, (lm.size ?? 0) * k);
      if (lm.kind === 'nebula' || lm.kind === 'cloud') {
        const gg = ctx.createRadialGradient(x, y, 0, x, y, size * 1.4);
        gg.addColorStop(0, lm.color + '88');
        gg.addColorStop(1, lm.color + '00');
        ctx.fillStyle = gg;
        ctx.fillRect(x - size * 1.4, y - size * 1.4, size * 2.8, size * 2.8);
      } else if (lm.kind === 'darkcloud') {
        ctx.fillStyle = 'rgba(10,6,14,0.55)';
        ctx.beginPath();
        ctx.arc(x, y, size, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(160,140,180,0.3)';
        ctx.stroke();
      } else if (lm.kind === 'cluster') {
        for (let j = 0; j < 9; j++) {
          const a = j * 2.4, d = (j % 3) * 2 + 2;
          ctx.fillStyle = lm.color;
          ctx.fillRect(x + Math.cos(a) * d, y + Math.sin(a) * d, 1.6, 1.6);
        }
      } else {
        const gg = ctx.createRadialGradient(x, y, 0, x, y, 9);
        gg.addColorStop(0, lm.color);
        gg.addColorStop(1, lm.color + '00');
        ctx.fillStyle = gg;
        ctx.fillRect(x - 9, y - 9, 18, 18);
      }
      const hov = this.hoverMark === i;
      const off = Math.max(10, size * 0.6);
      this.place(lm.name, x, y, [[0, -off - 4], [0, off + 14], [off + 34, 4], [-off - 34, 4]], this.font(11, hov ? 700 : 500), hov ? '#ffffff' : 'rgba(225,232,250,0.88)', hov,
        { text: `${lm.d.toLocaleString('ko-KR')}광년`, font: this.font(10), color: 'rgba(180,195,230,0.6)' });
      if (hov) {
        ctx.font = this.font(11);
        const tw = ctx.measureText(lm.note).width + 16;
        ctx.fillStyle = 'rgba(10,16,32,0.92)';
        ctx.fillRect(x - tw / 2, y + off + 22, tw, 22);
        ctx.fillStyle = '#e6ecff';
        ctx.textAlign = 'center';
        ctx.fillText(lm.note, x, y + off + 37);
      }
      this.markHits.push({ id: String(i), x, y, r: Math.max(8, size * 0.6) });
    });
    if (bubbleLabel.length) {
      const [bx, by, bx2, by2] = bubbleLabel;
      this.place('국부 거품 · 초신성들이 비운 지름 약 1,000광년의 공간', bx, by, [[0, 0], [bx2 - bx, by2 - by], [0, 16]], this.font(11), 'rgba(160,200,255,0.8)');
    }
    // distance rings around the Sun
    ctx.textAlign = 'left';
    for (const d of [100, 500, 1000, 2000]) {
      ctx.strokeStyle = 'rgba(150,170,220,0.12)';
      ctx.beginPath();
      ctx.arc(sx, sy, d * k, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(170,185,225,0.45)';
      ctx.font = this.font(10);
      ctx.fillText(`${d.toLocaleString('ko-KR')}광년`, sx + 4, sy - d * k - 3);
    }
    // where humanity has reached
    const reach = 41 * k;
    ctx.strokeStyle = '#8fe9ff';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(sx, sy, Math.max(3, reach), 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 1;
    // direction hints
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,225,190,0.6)';
    ctx.font = this.font(11);
    ctx.fillText('▲ 은하 중심 방향 (궁수자리)', this.cx, 18);
    ctx.fillText('▼ 은하 바깥쪽 (마차부자리)', this.cx, this.canvas.clientHeight - 44);
    ctx.restore();
  }

  /** Ports of call beyond the 41 ly zone, the deep-jump range, the route and deep-space travel. */
  private drawWide(t: number, alpha: number): void {
    const ctx = this.ctx;
    const st = this.getState();
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    const [sx, sy, k] = this.sunScreen();
    const P = (id: string) => this.wideXY(WIDE[id]);
    const shipId = st.system;
    const shipLocal = isLocal(shipId);
    const [shx, shy] = shipLocal ? [sx, sy] : P(shipId);
    const off = (x: number, y: number, pad = 60) => x < -pad || x > w + pad || y < -pad || y > h + pad;
    ctx.save();
    ctx.globalAlpha = alpha;

    // deep-jump range around the ship
    const dr = deepRange(st);
    if (dr && dr * k > 14 && dr * k < 8000) {
      ctx.strokeStyle = 'rgba(95,224,192,0.45)';
      ctx.setLineDash([5, 7]);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(shx, shy, dr * k, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      const ly = shy - dr * k - 6;
      if (ly > 14) this.place(`심우주 도약 한계 · ${fmtLy(dr)}광년`, shx, ly, [[0, 0], [0, 16]], this.font(10, 600), 'rgba(95,224,192,0.75)');
    }

    // route to the selected star
    const sel = this.selected;
    if (sel && sel !== shipId && !(shipLocal && isLocal(sel))) {
      const [tx, ty] = P(sel);
      const ok = inRange(st, sel);
      ctx.strokeStyle = ok ? 'rgba(143,233,255,0.85)' : 'rgba(255,150,130,0.6)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash(ok ? [] : [4, 6]);
      ctx.beginPath();
      ctx.moveTo(shx, shy);
      ctx.lineTo(tx, ty);
      ctx.stroke();
      ctx.setLineDash([]);
      const mx = (shx + tx) / 2, my = (shy + ty) / 2;
      if (Math.hypot(tx - shx, ty - shy) > 90) this.place(`${fmtLy(Math.round(lightYears(shipId, sel)))}광년`, mx, my - 6, [[0, 0], [0, 16]], this.font(11, 700), ok ? '#8fe9ff' : '#ff9a82');
    }

    // the 41 ly zone: clicking it dives into the sailing chart
    if (41 * k < 60) this.wideHits.push({ id: '_sun', x: sx, y: sy, r: Math.max(10, 41 * k) });

    // ports of call, most important labels first
    const rank = (id: string) => (id === shipId ? 0 : id === sel ? 1 : id === this.hover ? 2 : SYSTEM_BY_ID[id].bodies.some((b) => b.station) ? 3 : st.visited.includes(id) ? 4 : 5);
    const order = [...DEEP].sort((a, b) => rank(a.id) - rank(b.id));
    const zoomedOut = k < 0.02;
    for (const s of order) {
      const [x, y] = P(s.id);
      if (off(x, y)) continue;
      const visited = st.visited.includes(s.id);
      const reach = s.id === shipId || inRange(st, s.id);
      const col = s.look === 'nebula' ? '#ff8fb8' : s.look === 'remnant' ? '#c8a8ff' : s.look === 'cluster' ? '#cfe0ff' : starColor(s.spectral);
      const dim = reach || visited ? 1 : 0.55;
      ctx.globalAlpha = alpha * dim;
      if (s.look === 'nebula' || s.look === 'remnant') {
        const g = ctx.createRadialGradient(x, y, 0, x, y, 13);
        g.addColorStop(0, col + 'aa');
        g.addColorStop(1, col + '00');
        ctx.fillStyle = g;
        ctx.fillRect(x - 13, y - 13, 26, 26);
        if (s.look === 'remnant') {
          ctx.strokeStyle = col + 'cc';
          ctx.beginPath();
          ctx.arc(x, y, 5, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(x - 1, y - 1, 2, 2);
      } else if (s.look === 'cluster') {
        for (let j = 0; j < 9; j++) {
          const a = j * 2.4, d = (j % 3) * 2 + 1.5;
          ctx.fillStyle = j % 2 ? '#ffffff' : col;
          ctx.fillRect(x + Math.cos(a) * d - 0.8, y + Math.sin(a) * d - 0.8, 1.7, 1.7);
        }
      } else if (s.look === 'blackhole') {
        const g = ctx.createRadialGradient(x, y, 2, x, y, 12);
        g.addColorStop(0, 'rgba(255,170,90,0.9)');
        g.addColorStop(1, 'rgba(255,170,90,0)');
        ctx.fillStyle = g;
        ctx.fillRect(x - 12, y - 12, 24, 24);
        ctx.fillStyle = '#000';
        ctx.beginPath();
        ctx.arc(x, y, 3.2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const g = ctx.createRadialGradient(x, y, 0, x, y, 10);
        g.addColorStop(0, col + 'cc');
        g.addColorStop(1, col + '00');
        ctx.fillStyle = g;
        ctx.fillRect(x - 10, y - 10, 20, 20);
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(x, y, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = alpha;
      if (s.bodies.some((b) => b.station)) {
        ctx.strokeStyle = 'rgba(255,211,138,0.8)';
        ctx.lineWidth = 1.1;
        ctx.strokeRect(x - 6, y - 6, 12, 12);
      }
      if (s.id === sel || s.id === this.hover) {
        ctx.strokeStyle = s.id === sel ? '#8fe9ff' : 'rgba(255,255,255,0.55)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(x, y, 11, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (this.hint.has(s.id)) {
        ctx.fillStyle = `rgba(242,139,211,${0.6 + 0.4 * Math.sin(t / 300)})`;
        ctx.font = this.font(13, 700);
        ctx.textAlign = 'center';
        ctx.fillText('✦', x + 12, y - 9);
      }
      const r0 = rank(s.id);
      if (!zoomedOut || r0 <= 2) {
        const name = s.name.replace(/ \(.+\)/, '');
        const strong = r0 <= 2;
        this.place(name, x, y, [[0, 20], [0, -12], [name.length * 6 + 10, 4], [-name.length * 6 - 10, 4]], this.font(strong ? 12 : 11, strong || visited ? 700 : 500),
          strong ? '#ffffff' : visited ? 'rgba(235,240,255,0.92)' : 'rgba(200,212,240,0.7)', strong,
          strong ? { text: `${fmtLy(s.dist)}광년 · ${REGIONS[s.region as RegionId].name}`, font: this.font(10), color: 'rgba(180,195,230,0.7)' } : undefined);
      }
      this.wideHits.push({ id: s.id, x, y, r: 10 });
    }
    // region names
    if (k < 0.5 && this.galaxyT() < 0.5) {
      for (const [r, rx0, ry0] of REGION_AT) {
        const [rx, ry] = this.wideXY([rx0, ry0]);
        if (off(rx, ry, 0)) continue;
        if (Math.hypot(rx - sx, ry - 30 - sy) < 70 || Math.hypot(rx - shx, ry - 30 - shy) < 70) continue;
        this.place(REGIONS[r].name, rx, ry - 30, [[0, 0], [0, -18], [0, 22], [80, 0], [-80, 0]], this.font(12, 800), REGIONS[r].color + 'dd');
      }
    }

    // the ship
    let px = shx, py = shy - 16, angle = Math.PI / 2;
    const tr = this.travel;
    if (tr?.wide) {
      const q = Math.min(1, (t - tr.start) / tr.duration);
      const e = q < 0.5 ? 2 * q * q : 1 - Math.pow(-2 * q + 2, 2) / 2;
      const [ax, ay] = P(tr.from.id);
      const [bx, by] = P(tr.to.id);
      px = ax + (bx - ax) * e;
      py = ay + (by - ay) * e;
      angle = Math.atan2(by - ay, bx - ax);
      const g = ctx.createLinearGradient(ax, ay, px, py);
      g.addColorStop(0, 'rgba(95,224,192,0)');
      g.addColorStop(1, 'rgba(143,233,255,0.9)');
      ctx.strokeStyle = g;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(px, py);
      ctx.stroke();
      ctx.fillStyle = 'rgba(143,233,255,0.85)';
      ctx.font = this.font(12, 700);
      ctx.textAlign = 'center';
      ctx.fillText(`심우주 도약 중 · ${fmtLy(Math.round(lightYears(tr.from.id, tr.to.id) * e))}광년`, px, py - 22);
      if (q >= 1) {
        const done = tr.done;
        this.travel = null;
        this.lastSystem = tr.to.id;
        this.F = [...WIDE[tr.to.id]];
        this.G = [...WIDE[tr.to.id]];
        done();
      }
    } else if (shipLocal && this.level() === 'local') {
      ctx.restore();
      return;
    }
    ctx.save();
    ctx.translate(px, py);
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
    ctx.restore();
  }

  private drawLocal(t: number): void {
    const ctx = this.ctx;
    const st = this.getState();
    const m = this.mag();
    const [sunX, sunY] = this.sunScreen();
    const cx = sunX - this.ox * m, cy = sunY - this.oy * m; // chart centre (Sun) on screen
    const R = this.R * m;
    const base = ctx.globalAlpha;

    // distance rings and RA spokes
    ctx.textAlign = 'left';
    for (const d of [5, 10, 13, 25, 40]) {
      const r = radial(d) * R;
      ctx.strokeStyle = d === 13 ? 'rgba(143,233,255,0.16)' : 'rgba(150,170,220,0.12)';
      ctx.setLineDash(d === 13 ? [4, 6] : []);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, 6.29);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(170,185,225,0.45)';
      ctx.font = this.font(10);
      ctx.fillText(d === 13 ? '13광년 · 이 바깥은 압축' : `${d}광년`, cx + 4, cy - r - 3);
    }
    ctx.textAlign = 'center';
    for (let hr = 0; hr < 24; hr += 6) {
      const a = (hr / 24) * Math.PI * 2 - Math.PI / 2;
      ctx.fillStyle = 'rgba(170,185,225,0.35)';
      ctx.font = this.font(10);
      ctx.fillText(`적경 ${hr}h`, cx + Math.cos(a) * (R + 18), cy + Math.sin(a) * (R + 18) + 3);
    }

    const here = SYSTEM_BY_ID[st.system];
    const shipHere = isLocal(st.system); // the polar chart only shows the ship inside the 41 ly zone
    const range = shipHere ? jumpRange(st) : -1;
    const [hx, hy] = this.xy(here);
    const labelScale = clamp(1 + (m - 1) * 0.12, 1, 1.3);
    const LOCAL = SYSTEMS.filter((s) => isLocal(s.id));

    for (const s of LOCAL) {
      if (s.id === st.system || !shipHere) continue;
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
    // the chosen target: its course and distance, amber when the drive can't reach it
    const tgt = this.selected && this.selected !== st.system && isLocal(this.selected) && shipHere && !this.travel ? SYSTEM_BY_ID[this.selected] : null;
    if (tgt) {
      const [x, y] = this.xy(tgt);
      const d = lightYears(st.system, tgt.id);
      const ok = d <= range;
      ctx.strokeStyle = ok ? 'rgba(143,233,255,0.95)' : 'rgba(255,196,107,0.8)';
      ctx.lineWidth = 2;
      ctx.setLineDash(ok ? [] : [6, 5]);
      ctx.beginPath();
      ctx.moveTo(hx, hy);
      ctx.lineTo(x, y);
      ctx.stroke();
      ctx.setLineDash([]);
      const label = `${d.toFixed(2)}광년${ok ? '' : ` · 한계 ${range}`}`;
      ctx.font = this.font(11, 700);
      const tw = ctx.measureText(label).width;
      // beside the course line, clear of both stars' labels
      const len = Math.max(1, Math.hypot(x - hx, y - hy));
      const side = (x - hx) / len >= 0 ? -1 : 1;
      const mx2 = (hx + x) / 2 + ((y - hy) / len) * 14 * side, my2 = (hy + y) / 2 - ((x - hx) / len) * 14 * side;
      ctx.fillStyle = 'rgba(3,6,13,0.85)';
      ctx.fillRect(mx2 - tw / 2 - 5, my2 - 9, tw + 10, 17);
      ctx.fillStyle = ok ? '#8fe9ff' : '#ffc46b';
      ctx.textAlign = 'center';
      ctx.fillText(label, mx2, my2 + 4);
    }

    for (const s of LOCAL) {
      const [x, y] = this.xy(s);
      const visited = st.visited.includes(s.id);
      const ly = lightYears(st.system, s.id);
      const inRange = s.id === st.system || ly <= range;
      const r = starSize(s) * clamp(Math.sqrt(m), 1, 1.8);
      const col = starColor(s.spectral);
      const g = ctx.createRadialGradient(x, y, 0, x, y, r * 4);
      g.addColorStop(0, col + (inRange ? 'aa' : '44'));
      g.addColorStop(1, col + '00');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r * 4, 0, 6.29);
      ctx.fill();
      ctx.fillStyle = col;
      ctx.globalAlpha = base * (inRange ? 1 : 0.45);
      ctx.beginPath();
      ctx.arc(x, y, r, 0, 6.29);
      ctx.fill();
      ctx.globalAlpha = base;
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
      ctx.font = this.font(11 * labelScale, visited ? 600 : 400);
      ctx.fillStyle = visited ? 'rgba(235,240,255,0.95)' : inRange ? 'rgba(200,212,240,0.75)' : 'rgba(170,180,210,0.42)';
      ctx.fillText(m > 1.6 ? s.name.replace(/ \(.+\)/, '') : SHORT[s.id] ?? s.name.replace(/ \(.+\)/, ''), x + lx * labelScale, y + ly2 * labelScale);
      if (m > 1.8) {
        ctx.font = this.font(10);
        ctx.fillStyle = 'rgba(170,185,225,0.55)';
        ctx.fillText(`${s.spectral} · ${s.dist}광년`, x + lx * labelScale, y + ly2 * labelScale + 13);
      }
      if (this.hint.has(s.id)) {
        ctx.fillStyle = `rgba(242,139,211,${0.6 + 0.4 * Math.sin(t / 300)})`;
        ctx.font = this.font(13, 700);
        ctx.fillText('✦', x + r + 8, y - r - 2);
      }
    }

    // ship
    if (!shipHere && !this.travel) return;
    let sx = hx;
    let sy = hy - 14;
    let angle = Math.PI / 2;
    if (this.travel && !this.travel.wide) {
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

  // ───────────────────────────── system view

  private sprite(id: string, kind: Body['kind'] | 'rocky' | 'gas' | 'ice', size: number): HTMLCanvasElement {
    const key = `${id}:${size}`;
    let s = this.sprites.get(key);
    if (!s) {
      let seed = 7;
      for (const ch of id) seed = (seed * 31 + ch.charCodeAt(0)) % 100000;
      s = renderPlanet(size * 2, lookForBody(id, kind as Body['kind'], seed), seed, [-1, -0.2, 0.5]);
      this.sprites.set(key, s);
    }
    return s;
  }

  private drawSystem(t: number, a: number): void {
    const ctx = this.ctx;
    const sys = SYSTEM_BY_ID[this.sys!];
    const st = this.getState();
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    const sc = 0.35 + 0.65 * a;
    const cx = this.cx, cy = this.cy;
    const Rmax = Math.min(w * 0.46, h * 0.44) * sc;
    const R0 = 46 * sc;
    const comps = COMPANIONS[sys.id] ?? [];
    const ctxPlanets = (CONTEXT[sys.id] ?? []).filter((c) => !c.host);
    const prim = sys.bodies.filter((b) => !ORBITS[b.id]?.host && !ORBITS[b.id]?.parent);
    const auOf = (b: Body) => ORBITS[b.id]?.au ?? b.au ?? 1;
    const aus = [...prim.map(auOf), ...ctxPlanets.map((c) => c.au)];
    const near = comps.filter((c) => c.au < Math.max(...aus, 1) * 15);
    for (const c of near) aus.push(c.au);
    const lo = Math.min(...aus) * 0.6, hi = Math.max(...aus) * 1.25;
    const rOf = (au: number) => R0 + (Rmax - R0) * (Math.log(au / lo) / Math.log(hi / lo));
    const angleOf = (id: string, au: number) => {
      let s = 0;
      for (const ch of id) s = (s * 33 + ch.charCodeAt(0)) % 6283;
      const speed = 0.00012 / Math.pow(au / lo, 0.6);
      return s / 1000 + t * speed;
    };
    ctx.save();
    ctx.globalAlpha = a;
    // dim the chart behind
    ctx.fillStyle = 'rgba(4,7,16,0.82)';
    ctx.fillRect(0, 0, w, h);
    // habitable zone of the primary
    const L = LUM[sys.id] ?? sys.lum ?? 0.01;
    const hzIn = 0.95 * Math.sqrt(L), hzOut = 1.67 * Math.sqrt(L);
    if (hzOut > lo && hzIn < hi) {
      const r1 = rOf(Math.max(lo, hzIn)), r2 = rOf(Math.min(hi, hzOut));
      ctx.fillStyle = 'rgba(120,230,150,0.08)';
      ctx.beginPath();
      ctx.arc(cx, cy, r2, 0, Math.PI * 2);
      ctx.arc(cx, cy, r1, 0, Math.PI * 2, true);
      ctx.fill();
    }
    // decade rings
    ctx.textAlign = 'left';
    ctx.font = this.font(10);
    for (let e = -3; e <= 3; e++) {
      const au = Math.pow(10, e);
      if (au < lo || au > hi) continue;
      const r = rOf(au);
      ctx.strokeStyle = 'rgba(150,170,220,0.12)';
      ctx.setLineDash([2, 6]);
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(170,185,225,0.45)';
      ctx.fillText(`${au >= 1 ? au : au.toString()} AU`, cx + r + 3, cy - 3);
    }
    // the deep sky behind nebulae and clusters
    if (sys.look === 'nebula' || sys.look === 'remnant') {
      for (let i = 0; i < 5; i++) {
        const an = i * 1.3 + 0.4, rr = Rmax * (0.35 + (i % 3) * 0.2);
        const col = sys.look === 'remnant' ? ['#c8a8ff', '#ff9a7a', '#8fe9ff'][i % 3] : ['#ff7fb0', '#ff9a6a', '#7fd8ff'][i % 3];
        const g = ctx.createRadialGradient(cx + Math.cos(an) * rr * 0.6, cy + Math.sin(an) * rr * 0.5, 0, cx + Math.cos(an) * rr * 0.6, cy + Math.sin(an) * rr * 0.5, rr);
        g.addColorStop(0, col + '30');
        g.addColorStop(1, col + '00');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      }
    } else if (sys.look === 'cluster') {
      let seed = 3;
      const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      for (let i = 0; i < 260; i++) {
        const an = rnd() * Math.PI * 2, rr = Math.pow(rnd(), 1.6) * Rmax * 1.1;
        ctx.fillStyle = `rgba(${rnd() < 0.3 ? '255,210,170' : '210,225,255'},${0.25 + rnd() * 0.5})`;
        ctx.fillRect(cx + Math.cos(an) * rr, cy + Math.sin(an) * rr, 1.5, 1.5);
      }
    }
    // central star (or black hole)
    const scol = starColor(sys.spectral);
    const sp = sys.spectral[0];
    const sr = (sp === 'O' || sp === 'B' ? 18 : sp === 'A' ? 16 : sp === 'F' ? 14 : sp === 'G' ? 13 : sp === 'K' ? 11 : 9) * sc;
    if (sys.look === 'blackhole') {
      const g = ctx.createRadialGradient(cx, cy, sr * 0.6, cx, cy, sr * 4);
      g.addColorStop(0, 'rgba(255,190,110,0.9)');
      g.addColorStop(0.35, 'rgba(255,140,70,0.35)');
      g.addColorStop(1, 'rgba(255,140,70,0)');
      ctx.fillStyle = g;
      ctx.fillRect(cx - sr * 4, cy - sr * 4, sr * 8, sr * 8);
      ctx.strokeStyle = 'rgba(255,210,150,0.8)';
      ctx.lineWidth = 3 * sc;
      ctx.beginPath();
      ctx.ellipse(cx, cy, sr * 1.9, sr * 0.55, -0.2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 1;
      ctx.fillStyle = '#000';
      ctx.beginPath();
      ctx.arc(cx, cy, sr * 0.8, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const sg = ctx.createRadialGradient(cx, cy, 0, cx, cy, sr * 5);
      sg.addColorStop(0, scol);
      sg.addColorStop(0.2, scol + 'aa');
      sg.addColorStop(1, scol + '00');
      ctx.fillStyle = sg;
      ctx.fillRect(cx - sr * 5, cy - sr * 5, sr * 10, sr * 10);
      ctx.fillStyle = '#fffaf0';
      ctx.beginPath();
      ctx.arc(cx, cy, sr * 0.7, 0, Math.PI * 2);
      ctx.fill();
    }
    const label = (text: string, x: number, y: number, col: string, size = 11, weight = 500) => {
      ctx.font = this.font(size, weight);
      ctx.fillStyle = col;
      ctx.textAlign = 'center';
      ctx.fillText(text, x, y);
    };
    // context planets
    const posOf: Record<string, [number, number]> = {};
    for (const c of ctxPlanets) {
      const r = rOf(c.au);
      ctx.strokeStyle = 'rgba(150,170,220,0.10)';
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
      if (c.id === 'epseri_outer') {
        ctx.strokeStyle = 'rgba(200,190,170,0.25)';
        ctx.lineWidth = 6 * sc;
        ctx.stroke();
        ctx.lineWidth = 1;
        label(c.name, cx, cy - r - 8, 'rgba(200,190,170,0.6)', 10);
        continue;
      }
      const an = angleOf(c.id, c.au);
      const x = cx + Math.cos(an) * r, y = cy + Math.sin(an) * r;
      posOf[c.id] = [x, y];
      const size = (c.kind === 'gas' ? 14 : c.kind === 'ice' ? 11 : 7) * sc;
      ctx.globalAlpha = a * 0.55;
      ctx.drawImage(this.sprite(c.id, c.kind, 16), x - size, y - size, size * 2, size * 2);
      if (c.id === 'saturn') {
        ctx.strokeStyle = 'rgba(230,210,170,0.6)';
        ctx.beginPath();
        ctx.ellipse(x, y, size * 1.9, size * 0.5, -0.3, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = a;
      label(c.name, x, y + size + 12, 'rgba(170,185,225,0.55)', 10);
    }
    // companions
    const compPos: Record<string, [number, number, number]> = {};
    for (const c of comps) {
      const inside = near.includes(c);
      const r = inside ? rOf(c.au) : Rmax + 34 * sc;
      const an = (c.angle * Math.PI) / 180;
      const x = cx + Math.cos(an) * r, y = cy + Math.sin(an) * r;
      compPos[c.id] = [x, y, r];
      ctx.strokeStyle = inside ? 'rgba(255,200,150,0.18)' : 'rgba(255,200,150,0.12)';
      ctx.setLineDash(inside ? [] : [4, 8]);
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      const col = starColor(c.spectral);
      const cg = ctx.createRadialGradient(x, y, 0, x, y, 22 * sc);
      cg.addColorStop(0, col);
      cg.addColorStop(1, col + '00');
      ctx.fillStyle = cg;
      ctx.fillRect(x - 22 * sc, y - 22 * sc, 44 * sc, 44 * sc);
      ctx.fillStyle = '#fff6ea';
      ctx.beginPath();
      ctx.arc(x, y, 3.5 * sc, 0, Math.PI * 2);
      ctx.fill();
      const hasPlanets = sys.bodies.some((b) => ORBITS[b.id]?.host === c.id);
      const ly = y - (hasPlanets ? 64 : 16) * sc;
      label(c.name, x, ly - 12, 'rgba(255,220,190,0.9)', 11, 600);
      label(`${c.au.toLocaleString('ko-KR')} AU${inside ? '' : ' · 축척 밖'}`, x, ly, 'rgba(255,220,190,0.55)', 10);
      const Lc = LUM[c.id];
      if (Lc) {
        // tiny habitable zone ring around the companion's own planets
        ctx.strokeStyle = 'rgba(120,230,150,0.25)';
        ctx.lineWidth = 6 * sc;
        ctx.beginPath();
        ctx.arc(x, y, 40 * sc, 0, Math.PI * 2);
        ctx.stroke();
        ctx.lineWidth = 1;
      }
    }
    // bodies
    const hosted: Record<string, Body[]> = {};
    for (const b of sys.bodies) {
      const host = ORBITS[b.id]?.host;
      if (host) (hosted[host] ??= []).push(b);
    }
    const drawBody = (b: Body, x: number, y: number) => {
      const surveyed = st.surveyed.includes(b.id);
      const here = st.system === sys.id && st.body === b.id;
      if (b.kind === 'belt') return;
      const size = ({ gas: 15, ice: 13, browndwarf: 11, superearth: 10, rocky: 8, candidate: 8, moon: 6, dwarf: 6, whitedwarf: 6, star: 8, giant: 16, nebula: 14, cluster: 13, neutron: 6, blackhole: 10 } as Record<string, number>)[b.kind] * sc * 1.2;
      if (b.kind === 'whitedwarf' || b.kind === 'neutron') {
        const wg = ctx.createRadialGradient(x, y, 0, x, y, size * 3);
        wg.addColorStop(0, '#ffffff');
        wg.addColorStop(0.3, b.kind === 'neutron' ? '#9ab8ffcc' : '#cfe0ffaa');
        wg.addColorStop(1, '#cfe0ff00');
        ctx.fillStyle = wg;
        ctx.fillRect(x - size * 3, y - size * 3, size * 6, size * 6);
        if (b.kind === 'neutron') {
          ctx.strokeStyle = 'rgba(190,210,255,0.6)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(x - size * 2.6, y + size * 1.6);
          ctx.lineTo(x + size * 2.6, y - size * 1.6);
          ctx.stroke();
          ctx.lineWidth = 1;
        }
      } else if (b.kind === 'blackhole') {
        const g = ctx.createRadialGradient(x, y, size * 0.5, x, y, size * 2.4);
        g.addColorStop(0, 'rgba(255,180,100,0.85)');
        g.addColorStop(1, 'rgba(255,140,70,0)');
        ctx.fillStyle = g;
        ctx.fillRect(x - size * 2.4, y - size * 2.4, size * 4.8, size * 4.8);
        ctx.fillStyle = '#000';
        ctx.beginPath();
        ctx.arc(x, y, size * 0.7, 0, Math.PI * 2);
        ctx.fill();
      } else if (b.kind === 'nebula') {
        const g = ctx.createRadialGradient(x, y, 0, x, y, size * 2.2);
        g.addColorStop(0, 'rgba(255,150,190,0.7)');
        g.addColorStop(0.5, 'rgba(200,120,255,0.25)');
        g.addColorStop(1, 'rgba(200,120,255,0)');
        ctx.fillStyle = g;
        ctx.fillRect(x - size * 2.2, y - size * 2.2, size * 4.4, size * 4.4);
      } else if (b.kind === 'cluster') {
        for (let j = 0; j < 14; j++) {
          const a2 = j * 2.4, d2 = (j % 4) * size * 0.3 + 2;
          ctx.fillStyle = j % 3 ? '#e8f0ff' : '#ffd8a8';
          ctx.fillRect(x + Math.cos(a2) * d2 - 1, y + Math.sin(a2) * d2 - 1, 2, 2);
        }
      } else {
        ctx.drawImage(this.sprite(b.id, b.kind, 18), x - size * 1.36, y - size * 1.36, size * 2.72, size * 2.72);
      }
      if (b.kind === 'candidate') {
        ctx.setLineDash([2, 3]);
        ctx.strokeStyle = 'rgba(200,210,240,0.5)';
        ctx.beginPath();
        ctx.arc(x, y, size + 4, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      this.afterBody(b, x, y, size, surveyed, here, t, label);
    };
    for (const b of prim) {
      const au = auOf(b);
      const r = rOf(au);
      if (b.kind === 'belt') {
        const rng2 = (n: number) => Math.abs(Math.sin(n * 12.9898) * 43758.5453) % 1;
        ctx.strokeStyle = 'rgba(200,180,150,0.12)';
        ctx.lineWidth = 10 * sc;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.lineWidth = 1;
        for (let i = 0; i < 160; i++) {
          const an = (i / 160) * Math.PI * 2 + t * 0.00002 + rng2(i) * 0.05;
          const rr = r + (rng2(i + 99) - 0.5) * 12 * sc;
          ctx.fillStyle = `rgba(220,200,170,${0.3 + rng2(i + 7) * 0.5})`;
          ctx.fillRect(cx + Math.cos(an) * rr, cy + Math.sin(an) * rr, 1.6, 1.6);
        }
        const an = angleOf(b.id, au) * 0.2;
        const x = cx + Math.cos(an) * r, y = cy + Math.sin(an) * r;
        ctx.fillStyle = 'rgba(220,200,170,0.9)';
        ctx.beginPath();
        ctx.arc(x, y, 3 * sc, 0, Math.PI * 2);
        ctx.fill();
        this.afterBody(b, x, y, 5 * sc, st.surveyed.includes(b.id), st.system === sys.id && st.body === b.id, t, label);
        continue;
      }
      ctx.strokeStyle = 'rgba(160,190,240,0.22)';
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
      const an = angleOf(b.id, au);
      const x = cx + Math.cos(an) * r, y = cy + Math.sin(an) * r;
      posOf[b.id] = [x, y];
      drawBody(b, x, y);
    }
    // moons around their planets
    for (const b of sys.bodies) {
      const parent = ORBITS[b.id]?.parent;
      if (!parent || !posOf[parent]) continue;
      const [px, py] = posOf[parent];
      const mr = 22 * sc;
      ctx.strokeStyle = 'rgba(160,190,240,0.18)';
      ctx.beginPath();
      ctx.arc(px, py, mr, 0, Math.PI * 2);
      ctx.stroke();
      const an = angleOf(b.id, 0.002) * 3;
      drawBody(b, px + Math.cos(an) * mr, py + Math.sin(an) * mr);
    }
    // planets of companion stars
    for (const [host, list] of Object.entries(hosted)) {
      const cp = compPos[host];
      if (!cp) continue;
      const [hx, hy] = cp;
      list.sort((p, q) => (ORBITS[p.id].au || 0) - (ORBITS[q.id].au || 0)).forEach((b, i) => {
        const au = ORBITS[b.id].au;
        if (!au) {
          drawBody(b, hx, hy);
          return;
        }
        const mr = (24 + i * 22) * sc;
        ctx.strokeStyle = 'rgba(160,190,240,0.2)';
        ctx.beginPath();
        ctx.arc(hx, hy, mr, 0, Math.PI * 2);
        ctx.stroke();
        const an = angleOf(b.id, au) + i * 2.4;
        drawBody(b, hx + Math.cos(an) * mr, hy + Math.sin(an) * mr);
      });
    }
    // header
    ctx.textAlign = 'left';
    ctx.fillStyle = '#e8eeff';
    ctx.font = this.font(18, 800);
    ctx.fillText(sys.name, 18, 30);
    ctx.font = this.font(11);
    ctx.fillStyle = 'rgba(180,195,230,0.8)';
    ctx.fillText(`${sys.nameEn} · ${sys.spectral} · 태양에서 ${fmtLy(sys.dist)}광년 · ${sys.constellation}${sys.region ? ` · ${REGIONS[sys.region as RegionId].name}` : ''}`, 18, 48);
    ctx.fillStyle = 'rgba(120,230,150,0.75)';
    ctx.fillText(`거주가능영역 약 ${hzIn < 0.1 ? hzIn.toFixed(3) : hzIn.toFixed(2)}~${hzOut < 0.1 ? hzOut.toFixed(3) : hzOut.toFixed(2)} AU`, 18, 64);
    ctx.restore();
  }

  private afterBody(b: Body, x: number, y: number, size: number, surveyed: boolean, here: boolean, t: number, label: (text: string, x: number, y: number, col: string, size?: number, weight?: number) => void): void {
    const ctx = this.ctx;
    if (b.station) {
      ctx.strokeStyle = 'rgba(255,211,138,0.9)';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(x - size - 4, y - size - 4, (size + 4) * 2, (size + 4) * 2);
    }
    if (this.hover === b.id) {
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(x, y, size + 9, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (this.hintBodies.has(b.id)) label('✦', x + size + 8, y - size - 2, `rgba(242,139,211,${0.6 + 0.4 * Math.sin(t / 300)})`, 13, 700);
    const name = b.name.split(' · ')[0];
    const text = `${name}${surveyed ? '' : ' ?'}`;
    this.ctx.font = this.font(11);
    const half = this.ctx.measureText(text).width / 2 + size + 6;
    this.place(text, x, y, [[0, size + 14], [half, 4], [-half, 4], [0, -size - 8], [0, size + 28]], this.font(11, b.station ? 700 : 500), surveyed ? 'rgba(235,240,255,0.95)' : 'rgba(200,212,240,0.7)', true);
    if (here) {
      ctx.save();
      ctx.translate(x + size + 10, y - size - 6);
      ctx.shadowColor = '#8fe9ff';
      ctx.shadowBlur = 10;
      ctx.fillStyle = '#e8fbff';
      ctx.beginPath();
      ctx.moveTo(0, 8);
      ctx.lineTo(-5, -6);
      ctx.lineTo(0, -3);
      ctx.lineTo(5, -6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      label(shipName(), x + size + 10, y - size - 14, '#8fe9ff', 10, 700);
    }
    this.sysHits.push({ id: b.id, x, y, r: size + 4 });
  }
}
