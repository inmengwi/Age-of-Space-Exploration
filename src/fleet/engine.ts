// Fleet battle rules: ships keep their momentum (vector movement), planets bend courses with
// gravity, planets block fire, asteroids give cover, formations give bonuses, and the flagship
// can charge its jump drive to leave. Pure logic: no DOM. The UI animates the returned events.
import type { FleetSpec } from '../data/fleets';
import { SYSTEM_BY_ID } from '../data/stars';
import type { Body } from '../types';
import { type CmdId, COMMANDS, FORMATIONS, type FormationId, HULLS, type HullDef, type HullId, type Weapon } from './ships';

export type Side = 'ally' | 'enemy';
export const W = 22;
export const H = 14;
const MAX_TURNS = 20;
const CHARGE_NEED = 3;

export interface FieldBody { id: string; name: string; kind: Body['kind']; x: number; y: number; r: number; well: number }

export interface Ship {
  uid: number;
  cls: HullId;
  side: Side;
  npc: boolean; // fights on our side under its own command
  name: string;
  flag: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hx: number; // heading, for drawing when the ship is still
  hy: number;
  hull: number;
  maxHull: number;
  shield: number;
  maxShield: number;
  regen: number;
  thrust: number;
  speed: number;
  evade: number;
  pd: number;
  weapons: Weapon[];
  moved: boolean;
  fired: boolean;
  gone?: 'sunk' | 'fled' | 'left' | 'jumped';
  escort?: string; // id of the escort in the save
  jam: number;
  flee: boolean;
  from?: { x: number; y: number; vx: number; vy: number; hull: number; shield: number };
}

export interface MoveResult {
  x: number;
  y: number;
  vx: number;
  vy: number;
  path: [number, number][];
  crash: boolean;
  left: boolean; // flew off the edge of the battlefield
  pulls: { body: FieldBody; dx: number; dy: number }[];
  rocks: number; // asteroid cells crossed at speed
}

export type FEv =
  | { t: 'move'; uid: number; path: [number, number][]; crash: boolean; left: boolean; pulls: { body: string; dx: number; dy: number }[]; crashDmg: number; rockDmg: number }
  | { t: 'fire'; a: number; d: number; weapon: 'beam' | 'torpedo'; hit: boolean; dmg: number; shieldDmg: number; crit: boolean; sunk: boolean }
  | { t: 'cmd'; id: CmdId; text: string; uid?: number }
  | { t: 'phase'; side: Side; turn: number }
  | { t: 'charge'; n: number; need: number; stalled: boolean }
  | { t: 'flee' }
  | { t: 'jump' }
  | { t: 'end'; result: 'win' | 'lose' | 'retreat' };

export interface FleetBattle {
  spec: FleetSpec;
  system: string;
  w: number;
  h: number;
  bodies: FieldBody[];
  rocks: Set<string>;
  ships: Ship[];
  turn: number;
  phase: Side;
  result: null | 'win' | 'lose' | 'retreat';
  rnd: () => number;
  seq: number;
  formation: Record<Side, FormationId>;
  cmdUsed: boolean;
  cd: Partial<Record<CmdId, number>>;
  crew: CmdId[]; // crew commands available (crew aboard)
  boost: number; // ally thrust bonus this turn
  aim: number; // ally accuracy bonus this turn
  power: number; // ally damage bonus this turn (fraction)
  dodge: number; // ally evasion bonus until the next ally phase
  /** Who gives each crew command (names for the panel). */
  crewBy: Partial<Record<CmdId, string>>;
  charging: boolean;
  charge: number;
  chargeNeed: number;
  routed: boolean;
  log: string[];
}

export interface ShipInit {
  cls: HullId;
  name?: string;
  hull?: number;
  flag?: boolean;
  escort?: string;
  mods?: Partial<HullDef>;
}

const key = (x: number, y: number) => `${x},${y}`;
export const cheb = (ax: number, ay: number, bx: number, by: number) => Math.max(Math.abs(ax - bx), Math.abs(ay - by));
export const euclid = (ax: number, ay: number, bx: number, by: number) => Math.hypot(ax - bx, ay - by);
const sign = (v: number) => (v > 0 ? 1 : v < 0 ? -1 : 0);
export const speedOf = (s: { vx: number; vy: number }) => Math.max(Math.abs(s.vx), Math.abs(s.vy));
export const active = (s: Ship) => !s.gone;
export const activeShips = (b: FleetBattle) => b.ships.filter(active);
export const onMap = (b: FleetBattle, x: number, y: number) => x >= 0 && y >= 0 && x < b.w && y < b.h;

/** Grid cells on the straight line between two cells (both ends included). */
export function line(x0: number, y0: number, x1: number, y1: number): [number, number][] {
  const out: [number, number][] = [];
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx + dy, x = x0, y = y0;
  for (;;) {
    out.push([x, y]);
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x += sx; }
    if (e2 <= dx) { err += dx; y += sy; }
  }
  return out;
}

// ───────────────────────────── the battlefield, built from the real bodies of the system

const SIZE: Partial<Record<Body['kind'], { r: number; well: number; rank: number }>> = {
  gas: { r: 1, well: 3, rank: 5 },
  browndwarf: { r: 1, well: 3, rank: 5 },
  ice: { r: 1, well: 2, rank: 4 },
  superearth: { r: 0, well: 2, rank: 3 },
  rocky: { r: 0, well: 1, rank: 2 },
  candidate: { r: 0, well: 1, rank: 1 },
  moon: { r: 0, well: 1, rank: 1 },
  dwarf: { r: 0, well: 1, rank: 1 },
  neutron: { r: 0, well: 2, rank: 4 },
  blackhole: { r: 0, well: 4, rank: 6 },
};

function rngFrom(seed: number) {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

/** Spawn cells that must stay clear of planets. */
function spawnCells(spec: FleetSpec): Set<string> {
  const out = new Set<string>();
  const add = (x: number, y: number) => {
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) out.add(key(x + dx, y + dy));
  };
  for (const [x, y] of [...allySpawns(spec, 6), ...enemySpawns(spec, 6), ...npcSpawns(spec)]) add(x, y);
  return out;
}

export function makeField(spec: FleetSpec, system: string, seed: number): { bodies: FieldBody[]; rocks: Set<string> } {
  const r = rngFrom(seed);
  const sys = SYSTEM_BY_ID[system];
  const keep = spawnCells(spec);
  const cands = (sys?.bodies ?? []).filter((x) => SIZE[x.kind]).sort((a, b) => SIZE[b.kind]!.rank - SIZE[a.kind]!.rank || a.id.localeCompare(b.id));
  const bodies: FieldBody[] = [];
  const solidOk = (x: number, y: number, rad: number) => {
    for (let dy = -rad; dy <= rad; dy++) for (let dx = -rad; dx <= rad; dx++) if (keep.has(key(x + dx, y + dy))) return false;
    return x - rad >= 1 && y - rad >= 1 && x + rad < W - 1 && y + rad < H - 1;
  };
  for (const c of cands.slice(0, 2)) {
    const sz = SIZE[c.kind]!;
    for (let tries = 0; tries < 60; tries++) {
      const first = bodies.length === 0;
      const x = first ? 8 + Math.floor(r() * 6) : 4 + Math.floor(r() * 14);
      const y = first ? 4 + Math.floor(r() * 6) : 2 + Math.floor(r() * 10);
      if (!solidOk(x, y, sz.r)) continue;
      if (bodies.some((o) => cheb(o.x, o.y, x, y) < o.r + o.well + sz.r + sz.well)) continue;
      bodies.push({ id: c.id, name: c.name.split(' · ')[0], kind: c.kind, x, y, r: sz.r, well: sz.well });
      break;
    }
  }
  const rocks = new Set<string>();
  const solid = (x: number, y: number) => bodies.some((o) => cheb(o.x, o.y, x, y) <= o.r);
  const place = (x: number, y: number) => {
    if (x < 4 || x > W - 5 || y < 0 || y >= H || solid(x, y) || keep.has(key(x, y))) return;
    rocks.add(key(x, y));
  };
  if (sys?.bodies.some((x) => x.kind === 'belt' || x.kind === 'nebula')) {
    // an asteroid band crossing the field at a random angle
    const ang = (r() - 0.5) * 1.6 + Math.PI / 2;
    const cx = 8 + r() * 6, cy = 4 + r() * 6;
    const nx = Math.cos(ang), ny = Math.sin(ang);
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const d = Math.abs((x - cx) * ny - (y - cy) * nx);
        if (d < 1.4 && r() < 0.38 - d * 0.15) place(x, y);
      }
    }
  }
  if (spec.debris || !bodies.length) {
    for (let i = 0; i < 16; i++) place(5 + Math.floor(r() * (W - 10)), 1 + Math.floor(r() * (H - 2)));
  }
  return { bodies, rocks };
}

const OFFS = [0, -2, 2, -4, 4, -6];

function allySpawns(spec: FleetSpec, n: number): [number, number][] {
  const out: [number, number][] = [];
  const cx = spec.deploy === 'pincer' ? 9 : spec.objective === 'convoy' ? 3 : 3;
  for (let i = 0; i < n; i++) out.push([cx - (i % 2 ? 1 : 0), 7 + OFFS[i]]);
  return out;
}

function enemySpawns(spec: FleetSpec, n: number): [number, number][] {
  if (spec.deploy === 'pincer') return ([[W - 6, 7], [9, 1], [9, H - 2], [2, 4], [2, H - 5], [W - 3, 2]] as [number, number][]).slice(0, n);
  if (spec.objective === 'convoy') return ([[W - 4, 7], [W - 6, 1], [W - 6, H - 2], [W - 3, 3], [W - 3, H - 4], [W - 2, 7]] as [number, number][]).slice(0, n);
  const out: [number, number][] = [];
  for (let i = 0; i < n; i++) out.push([W - 4 + (i % 2 ? 1 : 0), 7 + OFFS[i]]);
  return out;
}

function npcSpawns(spec: FleetSpec): [number, number][] {
  return (spec.allies ?? []).map((cls, i) => (cls === 'freighter' ? [2, 7] : [12, 7 + i * 2]) as [number, number]);
}

// ───────────────────────────── setup

function makeShip(b: FleetBattle, init: ShipInit, side: Side, npc: boolean, x: number, y: number, lv = 1): Ship {
  const d = { ...HULLS[init.cls], ...init.mods };
  const k = 1 + 0.1 * (lv - 1);
  const maxHull = Math.round(d.hull * (side === 'enemy' ? k : 1));
  const maxShield = Math.round(d.shield * (side === 'enemy' ? k : 1));
  const plus = side === 'enemy' ? Math.floor((lv - 1) * 0.8) : 0;
  const dir = side === 'ally' ? 1 : -1;
  return {
    uid: b.seq++, cls: init.cls, side, npc, name: init.name ?? d.name, flag: !!init.flag, x, y, vx: 0, vy: 0, hx: dir, hy: 0,
    hull: Math.min(maxHull, init.hull ?? maxHull), maxHull, shield: maxShield, maxShield, regen: d.regen, thrust: d.thrust, speed: d.speed, evade: d.evade, pd: d.pd,
    weapons: d.weapons.map((w) => ({ ...w, dmg: w.dmg + plus })), moved: false, fired: false, escort: init.escort, jam: 0, flee: false,
  };
}

export function createFleetBattle(spec: FleetSpec, system: string, allies: ShipInit[], crew: CmdId[], enemyLv: number, rnd: () => number, maxEnemies = 99): FleetBattle {
  const field = makeField(spec, system, Math.floor(rnd() * 1e9));
  const b: FleetBattle = {
    spec, system, w: W, h: H, bodies: field.bodies, rocks: field.rocks, ships: [], turn: 1, phase: 'ally', result: null, rnd, seq: 1,
    formation: { ally: 'none', enemy: spec.formation }, cmdUsed: false, cd: {}, crew, boost: 0, aim: 0, power: 0, dodge: 0, crewBy: {},
    charging: false, charge: 0, chargeNeed: spec.objective === 'escape' ? CHARGE_NEED + 1 : CHARGE_NEED, routed: false, log: [],
  };
  const as = allySpawns(spec, allies.length);
  allies.forEach((a, i) => b.ships.push(makeShip(b, a, 'ally', false, as[i][0], as[i][1])));
  const ns = npcSpawns(spec);
  (spec.allies ?? []).forEach((cls, i) => b.ships.push(makeShip(b, { cls }, 'ally', true, ns[i][0], ns[i][1])));
  const list = spec.enemies.slice(0, maxEnemies);
  const es = enemySpawns(spec, list.length);
  list.forEach((cls, i) => b.ships.push(makeShip(b, { cls, flag: i === 0 }, 'enemy', false, es[i][0], es[i][1], enemyLv)));
  for (const s of b.ships) {
    // everyone starts drifting toward the fight, except in a chase where the Dawn is caught still
    if (spec.deploy === 'pincer') {
      if (s.side === 'enemy') { s.vx = s.x > W / 2 ? -1 : 1; s.hx = s.vx; }
    } else if (s.cls === 'freighter') { s.vx = 1; } else if (!s.npc) { s.vx = s.side === 'ally' ? 1 : -1; }
    s.hx = s.vx || s.hx;
  }
  b.log.push(`${spec.title} · ${objectiveText(b)}`);
  return b;
}

export function objectiveText(b: FleetBattle): string {
  switch (b.spec.objective) {
    case 'flagship': return `목표: 적 기함 ${b.ships.find((s) => s.side === 'enemy' && s.flag)?.name ?? ''} 격파`;
    case 'escape': return `목표: 도약 엔진 충전(중력 우물 밖에서 ${b.chargeNeed}턴) 또는 기함을 전장 밖으로 이탈`;
    case 'convoy': return '목표: 화물선이 오른쪽 가장자리 밖으로 빠져나갈 때까지 호위';
    default: return '목표: 적 함대를 격침하거나 쫓아내기';
  }
}

// ───────────────────────────── queries

export const flagOf = (b: FleetBattle, side: Side) => b.ships.find((s) => s.side === side && s.flag && active(s));
export const solidAt = (b: FleetBattle, x: number, y: number) => b.bodies.find((o) => cheb(o.x, o.y, x, y) <= o.r);
export const wellAt = (b: FleetBattle, x: number, y: number) => b.bodies.find((o) => { const d = cheb(o.x, o.y, x, y); return d > o.r && d <= o.r + o.well; });
export const shipAt = (b: FleetBattle, x: number, y: number) => activeShips(b).find((s) => s.x === x && s.y === y);
export const rockAt = (b: FleetBattle, x: number, y: number) => b.rocks.has(key(x, y));

export function inFormation(b: FleetBattle, s: Ship): boolean {
  const f = b.formation[s.side];
  if (f === 'none' || s.npc) return false;
  const flag = flagOf(b, s.side);
  if (!flag) return false;
  if (s === flag) return activeShips(b).some((o) => o !== s && o.side === s.side && !o.npc && cheb(o.x, o.y, s.x, s.y) <= 2);
  return cheb(flag.x, flag.y, s.x, s.y) <= 2;
}

/** Dispersed: alone enough to get the evasion bonus. */
function dispersed(b: FleetBattle, s: Ship): boolean {
  return b.formation[s.side] === 'none' && !s.npc && !activeShips(b).some((o) => o !== s && o.side === s.side && cheb(o.x, o.y, s.x, s.y) <= 2);
}

export function thrustOf(b: FleetBattle, s: Ship): number {
  return s.thrust + (b.formation[s.side] === 'column' && inFormation(b, s) ? 1 : 0) + (s.side === 'ally' && !s.npc ? b.boost : 0);
}

export function evadeOf(b: FleetBattle, s: Ship): number {
  let e = s.evade;
  if (dispersed(b, s)) e += 10;
  if (b.formation[s.side] === 'wedge' && inFormation(b, s)) e -= 10;
  if (rockAt(b, s.x, s.y)) e += 10;
  if (s.side === 'ally' && !s.npc) e += b.dodge;
  return e;
}

/** Where a move toward (qx, qy) really ends: crashes, flying off the field, gravity pulls. */
export function simulate(b: FleetBattle, s: Ship, qx: number, qy: number): MoveResult {
  const full = line(s.x, s.y, qx, qy);
  const path: [number, number][] = [full[0]];
  let crash = false, left = false;
  for (const [x, y] of full.slice(1)) {
    if (solidAt(b, x, y)) { crash = true; break; }
    path.push([x, y]);
    if (!onMap(b, x, y)) { left = true; break; }
  }
  const [ex, ey] = path[path.length - 1];
  let vx = crash ? 0 : qx - s.x, vy = crash ? 0 : qy - s.y;
  const pulls: MoveResult['pulls'] = [];
  if (!left && !crash) {
    const steps = path.length > 1 ? path.slice(1) : path;
    for (const body of b.bodies) {
      let best: [number, number] | null = null, bd = 99;
      for (const [x, y] of steps) {
        const d = cheb(body.x, body.y, x, y);
        if (d > body.r && d <= body.r + body.well && d < bd) { bd = d; best = [x, y]; }
      }
      if (!best) continue;
      const m = (body.kind === 'gas' || body.kind === 'browndwarf' || body.kind === 'blackhole') && bd <= body.r + (body.kind === 'blackhole' ? 2 : 1) ? 2 : 1;
      const dx = sign(body.x - best[0]) * m, dy = sign(body.y - best[1]) * m;
      vx += dx;
      vy += dy;
      pulls.push({ body, dx, dy });
    }
    const cap = s.speed + 2;
    vx = Math.max(-cap, Math.min(cap, vx));
    vy = Math.max(-cap, Math.min(cap, vy));
  }
  const fast = cheb(s.x, s.y, qx, qy) >= 3;
  const rocks = fast ? path.slice(1).filter(([x, y]) => rockAt(b, x, y)).length : 0;
  return { x: ex, y: ey, vx, vy, path, crash, left, pulls, rocks };
}

/** Cells a ship may steer to this turn: within its thrust of where momentum carries it. */
export function moveOptions(b: FleetBattle, s: Ship): { x: number; y: number; res: MoveResult }[] {
  const out: { x: number; y: number; res: MoveResult }[] = [];
  if (s.moved || !active(s)) return out;
  const px = s.x + s.vx, py = s.y + s.vy;
  const t = thrustOf(b, s);
  const lim = Math.max(s.speed, speedOf(s)); // speed gained from gravity may be kept
  for (let y = py - t; y <= py + t; y++) {
    for (let x = px - t; x <= px + t; x++) {
      if (cheb(x, y, s.x, s.y) > lim) continue;
      if (solidAt(b, x, y)) continue;
      const occ = shipAt(b, x, y);
      if (occ && occ !== s) continue;
      out.push({ x, y, res: simulate(b, s, x, y) });
    }
  }
  // nowhere to steer (momentum points into a planet): the ship goes where it must
  if (!out.length) out.push({ x: px, y: py, res: simulate(b, s, px, py) });
  return out;
}

export function lineOfFire(b: FleetBattle, ax: number, ay: number, dx: number, dy: number): { blocked: boolean; rocks: number } {
  let rocks = 0;
  const cells = line(ax, ay, dx, dy);
  for (const [x, y] of cells.slice(1, -1)) {
    if (solidAt(b, x, y)) return { blocked: true, rocks };
    if (rockAt(b, x, y)) rocks++;
  }
  return { blocked: false, rocks };
}

/** Torpedoes leave through the bow: the target must lie within 60° of the ship's course. */
export function inArc(vx: number, vy: number, hx: number, hy: number, ax: number, ay: number, dx: number, dy: number): boolean {
  const fx = vx || vy ? vx : hx, fy = vx || vy ? vy : hy;
  if (!fx && !fy) return true;
  const tx = dx - ax, ty = dy - ay;
  const n = Math.hypot(fx, fy) * Math.hypot(tx, ty);
  return n === 0 || (fx * tx + fy * ty) / n >= 0.5;
}

export interface Shot { ok: boolean; why?: string; hit: number; dmg: number; crit: number }

/** Can `a` fire weapon `w` at `d` from (ax, ay) with course (vx, vy), and with what odds. */
export function shot(b: FleetBattle, a: Ship, w: Weapon, d: Ship, ax = a.x, ay = a.y, vx = a.vx, vy = a.vy): Shot {
  const no = (why: string): Shot => ({ ok: false, why, hit: 0, dmg: 0, crit: 0 });
  if (!fireable(b, a)) return no('도약 충전 중');
  if (w.kind === 'torpedo' && !w.ammo) return no('어뢰 소진');
  if (w.kind === 'torpedo' && a.jam) return no('교란당함');
  const dist = euclid(ax, ay, d.x, d.y);
  if (dist > w.range + 0.5) return no('사거리 밖');
  const lof = lineOfFire(b, ax, ay, d.x, d.y);
  if (lof.blocked) return no('행성에 가려짐');
  if (w.kind === 'torpedo' && !inArc(vx, vy, a.hx, a.hy, ax, ay, d.x, d.y)) return no('어뢰는 앞쪽으로만');
  let hit = w.acc - 3 * Math.max(0, dist - 3) - evadeOf(b, d) - Math.min(2, lof.rocks) * 8;
  const fast = Math.max(0, speedOf(d) - 1);
  if (w.kind === 'beam') hit -= 3 * fast;
  else {
    hit -= 2 * fast;
    let pd = d.pd;
    if (b.formation[d.side] === 'box' && inFormation(b, d)) {
      pd += activeShips(b).filter((o) => o !== d && o.side === d.side && cheb(o.x, o.y, d.x, d.y) <= 2).reduce((n, o) => n + o.pd, 0);
    }
    hit -= Math.min(4, pd) * 10;
  }
  if (w.kind === 'beam' && b.formation[a.side] === 'line' && inFormation(b, a)) hit += 15;
  if (a.side === 'ally' && !a.npc) hit += b.aim;
  if (a.jam) hit -= 30;
  let dmg = w.dmg;
  if (b.formation[a.side] === 'wedge' && inFormation(b, a)) dmg = Math.round(dmg * 1.25);
  if (a.side === 'ally' && !a.npc && b.power) dmg = Math.round(dmg * (1 + b.power));
  return { ok: true, hit: Math.max(5, Math.min(95, Math.round(hit))), dmg, crit: w.kind === 'beam' ? 5 : 0 };
}

export function damage(d: Ship, dmg: number, torpedo: boolean): { shieldDmg: number; hullDmg: number } {
  const soak = torpedo ? Math.min(d.shield, Math.floor(dmg / 2)) : Math.min(d.shield, dmg);
  d.shield -= soak;
  const hullDmg = Math.min(d.hull, dmg - soak);
  d.hull -= hullDmg;
  return { shieldDmg: soak, hullDmg };
}

// ───────────────────────────── actions

export function moveShip(b: FleetBattle, s: Ship, qx: number, qy: number): FEv[] {
  const opt = moveOptions(b, s).find((o) => o.x === qx && o.y === qy);
  if (!opt) return [];
  const r = opt.res;
  s.from = { x: s.x, y: s.y, vx: s.vx, vy: s.vy, hull: s.hull, shield: s.shield };
  if (qx !== s.x || qy !== s.y) { s.hx = qx - s.x; s.hy = qy - s.y; }
  s.x = r.x;
  s.y = r.y;
  s.vx = r.vx;
  s.vy = r.vy;
  s.moved = true;
  let crashDmg = 0, rockDmg = 0;
  if (r.crash) {
    crashDmg = damage(s, Math.round(s.maxHull * 0.35), false).hullDmg;
    b.log.push(`${s.name} 행성에 충돌!`);
  }
  if (r.rocks) rockDmg = damage(s, r.rocks * 4, false).hullDmg;
  if (r.left) {
    s.gone = s.side === 'enemy' ? 'fled' : 'left';
    s.from = undefined;
  }
  if (s.hull <= 0) s.gone = 'sunk';
  const out: FEv[] = [{ t: 'move', uid: s.uid, path: r.path, crash: r.crash, left: r.left, pulls: r.pulls.map((p) => ({ body: p.body.name, dx: p.dx, dy: p.dy })), crashDmg, rockDmg }];
  if (s.gone) morale(b, out);
  checkResult(b, out);
  return out;
}

/** Takes back a move that has not been followed by firing (and did no damage). */
export function undoMove(s: Ship): boolean {
  if (!s.from || s.fired || s.hull !== s.from.hull || s.gone) return false;
  Object.assign(s, { x: s.from.x, y: s.from.y, vx: s.from.vx, vy: s.from.vy });
  s.moved = false;
  s.from = undefined;
  return true;
}

export function fire(b: FleetBattle, a: Ship, wi: number, d: Ship): FEv[] {
  const w = a.weapons[wi];
  const f = shot(b, a, w, d);
  if (!f.ok || a.fired || !active(a) || !fireable(b, a)) return [];
  if (w.kind === 'torpedo') w.ammo = (w.ammo ?? 1) - 1;
  const hit = b.rnd() * 100 < f.hit;
  const crit = hit && b.rnd() * 100 < f.crit;
  let dmg = 0, shieldDmg = 0;
  if (hit) {
    const r = damage(d, crit ? Math.ceil(f.dmg * 1.5) : f.dmg, w.kind === 'torpedo');
    dmg = r.hullDmg;
    shieldDmg = r.shieldDmg;
    // a hit through the shields knocks the jump drive's charge back
    if (d.side === 'ally' && d.flag && b.charging && dmg > 0 && b.charge > 0) {
      b.charge--;
      b.log.push('피격! 도약 충전이 한 단계 흐트러졌다');
    }
  }
  a.fired = true;
  a.moved = true;
  a.from = undefined;
  const sunk = d.hull <= 0;
  if (sunk) {
    d.gone = 'sunk';
    b.log.push(`${d.name} 격침`);
  }
  const out: FEv[] = [{ t: 'fire', a: a.uid, d: d.uid, weapon: w.kind, hit, dmg, shieldDmg, crit, sunk }];
  if (sunk) morale(b, out);
  checkResult(b, out);
  return out;
}

export function hold(s: Ship): void {
  s.moved = true;
  s.fired = true;
  s.from = undefined;
}

export function cmdReady(b: FleetBattle, id: CmdId): boolean {
  if (b.cmdUsed || b.phase !== 'ally' || b.result) return false;
  if (id !== 'formation' && !b.crew.includes(id)) return false;
  return !(b.cd[id] ?? 0);
}

export function useCommand(b: FleetBattle, id: CmdId, arg?: FormationId | Ship): FEv[] {
  if (!cmdReady(b, id)) return [];
  const allies = activeShips(b).filter((s) => s.side === 'ally' && !s.npc);
  let text = '';
  let uid: number | undefined;
  if (id === 'formation') {
    const f = arg as FormationId;
    if (!f || f === b.formation.ally) return [];
    b.formation.ally = f;
    text = `대형 변경 → ${FORMATIONS[f].name}`;
  } else if (id === 'course') {
    b.boost += 1;
    text = '항로 계산: 이번 턴 추력 +1';
  } else if (id === 'analysis') {
    b.aim += 15;
    text = '궤적 분석: 이번 턴 명중 +15';
  } else if (id === 'repair') {
    const t = [...allies].sort((p, q) => p.hull / p.maxHull - q.hull / q.maxHull)[0];
    if (!t) return [];
    const heal = Math.min(15, t.maxHull - t.hull);
    t.hull += heal;
    t.shield = t.maxShield;
    uid = t.uid;
    text = `긴급 수리: ${t.name} 선체 +${heal}, 보호막 회복`;
  } else if (id === 'volley') {
    b.power += 0.2;
    text = '일제 사격: 이번 턴 피해 +20%';
  } else if (id === 'evade') {
    b.dodge += 15;
    text = '회피 기동: 다음 차례까지 회피 +15';
  } else if (id === 'jam') {
    const t = arg as Ship;
    const flag = flagOf(b, 'ally');
    if (!t || !flag || t.side !== 'enemy' || !active(t) || euclid(flag.x, flag.y, t.x, t.y) > 7.5) return [];
    t.jam = 1;
    uid = t.uid;
    text = `전자 교란: ${t.name}의 사격 관제 마비`;
  }
  b.cmdUsed = true;
  b.cd[id] = COMMANDS[id].cd;
  b.log.push(text);
  return [{ t: 'cmd', id, text, uid }];
}

export function jamTargets(b: FleetBattle): Ship[] {
  const flag = flagOf(b, 'ally');
  if (!flag) return [];
  return activeShips(b).filter((t) => t.side === 'enemy' && euclid(flag.x, flag.y, t.x, t.y) <= 7.5);
}

export function toggleCharge(b: FleetBattle): void {
  if (b.result) return;
  b.charging = !b.charging;
  if (!b.charging) b.charge = 0;
}

/** Enemies lose heart when their flagship falls or two thirds of them are gone. */
function morale(b: FleetBattle, out: FEv[]): void {
  if (b.routed) return;
  const foes = b.ships.filter((s) => s.side === 'enemy');
  const sunk = foes.filter((s) => s.gone === 'sunk').length;
  const flagSunk = foes.some((s) => s.flag && s.gone === 'sunk');
  if (flagSunk || sunk >= Math.ceil((foes.length * 2) / 3)) {
    b.routed = true;
    for (const s of foes) if (active(s)) s.flee = true;
    if (foes.some(active)) {
      out.push({ t: 'flee' });
      b.log.push('적 함대가 무너져 달아나기 시작한다');
    }
  }
}

export function checkResult(b: FleetBattle, out: FEv[]): void {
  if (b.result) return;
  const ours = b.ships.filter((s) => s.side === 'ally');
  const flag = ours.find((s) => s.flag)!;
  const freighter = ours.find((s) => s.cls === 'freighter');
  let r: FleetBattle['result'] = null;
  if (flag.gone === 'sunk') r = 'lose';
  else if (b.spec.objective === 'convoy' && freighter?.gone === 'sunk') r = 'lose';
  else if (b.spec.objective === 'convoy' && freighter?.gone === 'left') r = 'win';
  else if (flag.gone === 'left' || flag.gone === 'jumped') r = b.spec.objective === 'escape' ? 'win' : 'retreat';
  else if (b.spec.objective === 'flagship' && b.ships.some((s) => s.side === 'enemy' && s.flag && s.gone === 'sunk')) r = 'win';
  else if (b.spec.objective !== 'escape' && b.spec.objective !== 'convoy' && !b.ships.some((s) => s.side === 'enemy' && active(s))) r = 'win';
  else if (!b.ships.some((s) => s.side === 'enemy' && active(s))) r = 'win';
  if (r) {
    b.result = r;
    out.push({ t: 'end', result: r });
  }
}

function beginPhase(b: FleetBattle, side: Side, out: FEv[]): void {
  b.phase = side;
  if (side === 'ally') {
    b.turn++;
    b.cmdUsed = false;
    b.boost = 0;
    b.aim = 0;
    b.power = 0;
    b.dodge = 0;
    for (const k of Object.keys(b.cd) as CmdId[]) if (b.cd[k]) b.cd[k]!--;
  }
  out.push({ t: 'phase', side, turn: b.turn });
  for (const s of activeShips(b).filter((x) => x.side === side)) {
    s.moved = false;
    s.fired = false;
    s.from = undefined;
    const extra = b.formation[side] === 'box' && inFormation(b, s) ? 3 : 0;
    s.shield = Math.min(s.maxShield, s.shield + s.regen + extra);
  }
  // a jam lasts through the jammed ship's next turn
  for (const s of activeShips(b).filter((x) => x.side !== side)) if (s.jam) s.jam = 0;
  if (side === 'ally' && b.charging) {
    const flag = flagOf(b, 'ally');
    const stalled = !flag || !!wellAt(b, flag.x, flag.y);
    if (!stalled) b.charge++;
    out.push({ t: 'charge', n: b.charge, need: b.chargeNeed, stalled });
    if (b.charge >= b.chargeNeed) {
      for (const s of activeShips(b).filter((x) => x.side === 'ally')) s.gone = 'jumped';
      out.push({ t: 'jump' });
      b.log.push('도약 엔진 가동. 함대가 빛 속으로 사라진다.');
    }
  }
  if (side === 'ally' && b.turn > MAX_TURNS && !b.result) {
    b.result = b.spec.objective === 'escape' ? 'lose' : 'retreat';
    b.log.push('적의 증원이 도착했다. 더 버틸 수 없다.');
    out.push({ t: 'end', result: b.result });
  }
  checkResult(b, out);
}

/** Ends the player's turn: ships under their own command act, then the enemy, then a new turn starts. */
export function endPlayerPhase(b: FleetBattle): FEv[] {
  const out: FEv[] = [];
  if (b.result) return out;
  for (const s of activeShips(b).filter((x) => x.side === 'ally' && x.npc)) {
    out.push(...aiShip(b, s));
    if (b.result) return out;
  }
  for (const s of activeShips(b).filter((x) => x.side === 'ally')) hold(s);
  beginPhase(b, 'enemy', out);
  for (const s of activeShips(b).filter((x) => x.side === 'enemy').sort((p, q) => (p.flag ? 1 : 0) - (q.flag ? 1 : 0) || p.uid - q.uid)) {
    if (b.result) break;
    out.push(...aiShip(b, s));
  }
  if (!b.result) beginPhase(b, 'ally', out);
  return out;
}

// ───────────────────────────── AI

const fireable = (b: FleetBattle, s: Ship) => !(s.side === 'ally' && s.flag && b.charging);

/** Best expected damage `s` could deal from (x, y) with course (vx, vy). */
function bestShot(b: FleetBattle, s: Ship, x: number, y: number, vx: number, vy: number): { score: number; wi: number; t: Ship | null } {
  let best = { score: 0, wi: -1, t: null as Ship | null };
  if (!fireable(b, s)) return best;
  const reach = Math.max(0, ...s.weapons.map((w) => w.range)) + 0.5;
  for (const t of activeShips(b)) {
    if (t.side === s.side || euclid(x, y, t.x, t.y) > reach) continue;
    s.weapons.forEach((w, wi) => {
      const f = shot(b, s, w, t, x, y, vx, vy);
      if (!f.ok) return;
      let v = (f.hit / 100) * f.dmg * (w.kind === 'torpedo' ? (t.shield > f.dmg / 2 ? 0.8 : 1) * 0.85 : 1);
      if (f.dmg >= t.hull + (w.kind === 'torpedo' ? Math.min(t.shield, f.dmg / 2) : t.shield)) v += 12 * (f.hit / 100);
      if (t.flag) v += 2;
      if (t.flag && s.side === 'ally' && b.spec.objective === 'flagship') v *= 1.7;
      if (t.cls === 'freighter' && s.side === 'enemy') v += 8;
      if (v > best.score) best = { score: v, wi, t };
    });
  }
  return best;
}

/** Rough damage the other side could put on (x, y) next turn. */
function danger(b: FleetBattle, s: Ship, x: number, y: number, vx: number, vy: number): number {
  let sum = 0;
  const sp = Math.max(Math.abs(vx), Math.abs(vy));
  for (const f of activeShips(b)) {
    if (f.side === s.side || f.flee) continue;
    const fx = f.x + f.vx, fy = f.y + f.vy;
    const d = euclid(fx, fy, x, y);
    for (const w of f.weapons) {
      if (w.kind === 'torpedo' && !w.ammo) continue;
      if (d > w.range + f.thrust + 0.5) continue;
      const hit = Math.max(5, Math.min(95, w.acc - s.evade - 3 * Math.max(0, sp - 1) - (rockAt(b, x, y) ? 10 : 0))) / 100;
      sum += hit * w.dmg * (w.kind === 'torpedo' ? 0.7 : 1);
    }
  }
  return sum;
}

/** After this move, would next turn's momentum carry the ship into a planet no matter how it steers? */
function doomed(b: FleetBattle, s: Ship, r: MoveResult): boolean {
  if (r.left || r.crash) return false;
  const px = r.x + r.vx, py = r.y + r.vy;
  const t = s.thrust;
  for (let y = py - t; y <= py + t; y++) {
    for (let x = px - t; x <= px + t; x++) {
      if (solidAt(b, x, y)) continue;
      if (!line(r.x, r.y, x, y).some(([cx, cy]) => solidAt(b, cx, cy))) return false;
    }
  }
  return true;
}

function edgeDist(b: FleetBattle, x: number, y: number) {
  return Math.min(x + 1, y + 1, b.w - x, b.h - y);
}

/** Plays one ship's turn: picks a course, then fires. Used for enemies, NPC allies and auto-play. */
export function aiShip(b: FleetBattle, s: Ship): FEv[] {
  const out: FEv[] = [];
  if (!active(s) || s.fired || b.result) return out;
  const escapee = s.side === 'ally' && s.flag && (b.charging || b.spec.objective === 'escape');
  const foes = activeShips(b).filter((t) => t.side !== s.side);
  const flag = flagOf(b, s.side);
  const freighter = s.side === 'enemy' && b.spec.objective === 'convoy' ? activeShips(b).find((t) => t.cls === 'freighter') : undefined;
  let pick: { x: number; y: number; score: number } | null = null;
  for (const o of moveOptions(b, s)) {
    const r = o.res;
    let score = 0;
    if (r.crash) score -= 300;
    score -= r.rocks * 3;
    const nx = r.x + r.vx, ny = r.y + r.vy;
    const driftCrash = doomed(b, s, r);
    if (s.cls === 'freighter') {
      score += r.left ? (r.x >= b.w ? 1000 : -1000) : r.x * 4 + r.vx * 3 - Math.abs(r.y - 7) * 0.5 - danger(b, s, r.x, r.y, r.vx, r.vy) * 0.4;
      if (driftCrash) score -= 150;
    } else if (s.flee) {
      score += r.left ? 1000 : -edgeDist(b, r.x, r.y) * 5 + speedOf(r) * 2;
    } else if (escapee) {
      if (r.left) score += b.spec.objective === 'escape' ? 1000 : 400;
      score -= danger(b, s, r.x, r.y, r.vx, r.vy) * 1.2;
      if (b.charging && !wellAt(b, r.x, r.y) && !wellAt(b, nx, ny)) score += 25;
      score -= edgeDist(b, r.x, r.y) * (b.charging ? 1 : 4);
      if (driftCrash) score -= 150;
    } else {
      if (r.left) score -= 400;
      const best = bestShot(b, s, r.x, r.y, r.vx, r.vy);
      score += best.score * 2;
      score -= danger(b, s, r.x, r.y, r.vx, r.vy) * (s.hull < s.maxHull * 0.35 ? 0.8 : 0.3);
      // keep next turn's drift within reach of the enemy instead of overshooting
      const reach = Math.max(0, ...s.weapons.map((w) => w.range));
      if (reach && foes.length) {
        const nf = Math.min(...foes.map((t) => euclid(nx, ny, t.x + t.vx, t.y + t.vy)));
        score -= Math.max(0, nf - reach) * 1.2;
      }
      // don't let momentum carry us off the field
      const m = thrustOf(b, s);
      if (!onMap(b, nx, ny)) score -= 40 + 25 * Math.max(0, -nx - 1 + m, -ny - 1 + m, nx - b.w + m, ny - b.h + m);
      else if (!onMap(b, nx + r.vx, ny + r.vy) && speedOf(r) > m) score -= 15;
      if (driftCrash) score -= 150;
      const sp = speedOf(r);
      score += Math.min(sp, 2) * 1.2 - Math.max(0, sp - 3) * 3;
      const target = s.side === 'ally' && b.spec.objective === 'flagship' ? foes.find((t) => t.flag) : undefined;
      if (target) score -= euclid(r.x, r.y, target.x, target.y) * 0.8;
      if (best.score === 0) {
        const goal = freighter ?? foes.reduce<Ship | null>((m, t) => (!m || euclid(r.x, r.y, t.x, t.y) < euclid(r.x, r.y, m.x, m.y) ? t : m), null);
        if (goal) score -= euclid(r.x, r.y, goal.x, goal.y) * 1.3;
      }
      const f = b.formation[s.side];
      if (flag && flag !== s && f !== 'none') score += cheb(flag.x, flag.y, r.x, r.y) <= 2 ? 4 : -cheb(flag.x, flag.y, r.x, r.y) * 0.4;
      if (f === 'none' && !activeShips(b).some((x) => x !== s && x.side === s.side && cheb(x.x, x.y, r.x, r.y) <= 2)) score += 2;
      if (s.npc) score -= cheb(r.x, r.y, 12, 7) * 0.2;
    }
    if (!pick || score > pick.score) pick = { x: o.x, y: o.y, score };
  }
  if (pick) {
    out.push(...moveShip(b, s, pick.x, pick.y));
    if (!active(s) || b.result) return out;
  }
  if (s.flee) {
    hold(s);
    return out;
  }
  const best = bestShot(b, s, s.x, s.y, s.vx, s.vy);
  if (best.t && best.wi >= 0) out.push(...fire(b, s, best.wi, best.t));
  else hold(s);
  return out;
}

/** The bot's and quick-battle captain: picks a formation and plays every turn. */
export function autoFormation(b: FleetBattle): FormationId {
  const n = b.ships.filter((s) => s.side === 'ally' && !s.npc).length;
  if (n <= 1) return 'none';
  if (b.spec.objective === 'escape') return 'column';
  const torps = b.ships.filter((s) => s.side === 'enemy' && s.weapons.some((w) => w.kind === 'torpedo')).length;
  return torps >= 2 ? 'box' : 'line';
}

export function autoTurn(b: FleetBattle): FEv[] {
  const out: FEv[] = [];
  if (b.result) return out;
  const flag = flagOf(b, 'ally');
  if (!b.charging && flag && (b.spec.objective === 'escape' || flag.hull < flag.maxHull * 0.3)) toggleCharge(b);
  const hurt = activeShips(b).some((s) => s.side === 'ally' && !s.npc && s.hull < s.maxHull * 0.6);
  if (cmdReady(b, 'analysis')) out.push(...useCommand(b, 'analysis'));
  else if (cmdReady(b, 'repair') && hurt) out.push(...useCommand(b, 'repair'));
  else if (cmdReady(b, 'evade') && hurt) out.push(...useCommand(b, 'evade'));
  else if (cmdReady(b, 'volley')) out.push(...useCommand(b, 'volley'));
  else if (cmdReady(b, 'course')) out.push(...useCommand(b, 'course'));
  for (const s of activeShips(b).filter((x) => x.side === 'ally' && !x.npc)) {
    out.push(...aiShip(b, s));
    if (b.result) return out;
  }
  out.push(...endPlayerPhase(b));
  return out;
}

export function autoFleet(b: FleetBattle): 'win' | 'lose' | 'retreat' {
  if (b.turn === 1 && b.formation.ally === 'none') b.formation.ally = autoFormation(b);
  let guard = 0;
  while (!b.result && guard++ < 60) autoTurn(b);
  if (!b.result) b.result = 'retreat';
  return b.result;
}
