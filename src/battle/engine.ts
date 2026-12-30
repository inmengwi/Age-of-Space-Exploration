// Tactical battle rules: grid movement, hit/damage forecasts with counterattacks,
// skills, terrain, objectives and an AI used for enemies (and for the bot's allies).
// Pure logic: no DOM. The UI animates the events these functions return.
import type { BattleSpec } from '../data/battles';
import { MAPS, type MapDef } from './maps';
import { CLASSES, MACHINES, SKILLS, SPECIALS, STRIKE_SKILLS, type ClassId, type SkillId, type SpecialId, type Stats, type UnitKey, statsAt } from './units';

export type Side = 'ally' | 'enemy';

export interface Unit {
  uid: number;
  cls: ClassId;
  side: Side;
  key?: UnitKey;
  name: string;
  lv: number;
  x: number;
  y: number;
  hp: number;
  s: Stats;
  moved: boolean;
  acted: boolean;
  cd: number;
  stun: number;
  mark: number;
  /** Defence bonus from a shield, until the unit's next phase. */
  guard: number;
  boss?: boolean;
  escaped?: boolean;
  alerted: boolean;
  kills: number;
  hits: number;
  from?: [number, number]; // start of this turn's move, for undo
  /** A move announced for the start of this unit's next phase (enemy specials). */
  plan?: Plan;
  /** Enemy phases until its special can be announced again. */
  scd: number;
  /** Waiting with a gun raised: fires at the first foe that walks into range. */
  watch: boolean;
  /** Fired this phase (soldiers that didn't go on watch). */
  fired: boolean;
  /** Spurred on by a boss's order this phase: attack +3, move +1. */
  rage: boolean;
}

export type PlanKind = 'ring' | 'blast' | 'boom' | 'order';
export interface Plan { kind: PlanKind; tiles: [number, number][]; target?: number }

export type Ev =
  | { t: 'move'; uid: number; path: [number, number][] }
  | { t: 'attack'; a: number; d: number; hit: boolean; dmg: number; crit: boolean; kill: boolean; counter?: boolean; skill?: SkillId; watch?: boolean; flank?: boolean; cover?: boolean }
  | { t: 'skill'; uid: number; skill: SkillId; target?: number; x?: number; y?: number; text: string }
  | { t: 'hazard'; uid: number; dmg: number; kill: boolean }
  | { t: 'escape'; uid: number }
  | { t: 'phase'; side: Side; turn: number }
  | { t: 'stunned'; uid: number }
  | { t: 'push'; uid: number; by: number; from: [number, number]; to: [number, number]; crash: boolean; space: boolean; dmg: number; kill: boolean }
  | { t: 'plan'; uid: number; kind: PlanKind; tiles: [number, number][] }
  | { t: 'unleash'; uid: number; kind: PlanKind; tiles: [number, number][]; hits: { uid: number; dmg: number; kill: boolean }[] }
  | { t: 'cancel'; uid: number; kind: PlanKind }
  | { t: 'watch'; uid: number }
  | { t: 'end'; result: 'win' | 'lose' };

export interface Battle {
  spec: BattleSpec;
  map: MapDef;
  w: number;
  h: number;
  tiles: string[][];
  units: Unit[];
  turn: number;
  phase: Side;
  result: null | 'win' | 'lose' | 'retreat';
  rnd: () => number;
  seq: number;
  log: string[];
}

export interface PartyMember { key: UnitKey; lv: number }

const k = (x: number, y: number) => `${x},${y}`;
export const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

export function createBattle(spec: BattleSpec, party: PartyMember[], gear: number, enemyLv: number, rnd: () => number, maxEnemies = 99): Battle {
  const map = MAPS[spec.map];
  const tiles = map.rows.map((r) => r.split(''));
  const b: Battle = { spec, map, w: tiles[0].length, h: tiles.length, tiles, units: [], turn: 1, phase: 'ally', result: null, rnd, seq: 1, log: [] };
  const spots = (ch: string) => {
    const out: [number, number][] = [];
    tiles.forEach((row, y) => row.forEach((c, x) => c === ch && out.push([x, y])));
    return out;
  };
  const P = spots('P');
  const E = spots('E');
  const B = spots('B');
  party.slice(0, P.length).forEach((m, i) => {
    const [x, y] = P[i];
    b.units.push(makeUnit(b, m.key, 'ally', m.lv, x, y, gear, m.key));
  });
  let ei = 0;
  for (const type of spec.enemies.slice(0, maxEnemies)) {
    const boss = type === 'boss' || type === 'sentinel';
    const at = boss && B.length ? B.shift()! : E[ei++];
    if (!at) continue;
    const u = makeUnit(b, type, 'enemy', Math.max(1, enemyLv + (boss ? 1 : 0)), at[0], at[1], 0);
    u.boss = boss;
    b.units.push(u);
  }
  // spawn markers become floor
  for (const row of tiles) for (let x = 0; x < row.length; x++) if ('PEB'.includes(row[x])) row[x] = '.';
  b.log.push(`${spec.title} · ${objectiveText(b)}`);
  return b;
}

function makeUnit(b: Battle, cls: ClassId, side: Side, lv: number, x: number, y: number, gear: number, key?: UnitKey): Unit {
  const s = statsAt(cls, lv, side === 'ally' ? gear : 0);
  return { uid: b.seq++, cls, side, key, name: CLASSES[cls].name, lv, x, y, hp: s.hp, s, moved: false, acted: false, cd: 0, stun: 0, mark: 0, guard: 0, alerted: side === 'ally', kills: 0, hits: 0, scd: 1, watch: false, fired: false, rage: false };
}

export function objectiveText(b: Battle): string {
  if (b.spec.objective === 'boss') return `목표: ${b.units.find((u) => u.boss)?.name ?? '두목'} 쓰러뜨리기`;
  if (b.spec.objective === 'escape') return '목표: 모두 출구(초록 칸)로 탈출';
  return '목표: 적 전멸';
}

// ───────────────────────────── queries

export const alive = (b: Battle) => b.units.filter((u) => u.hp > 0 && !u.escaped);
export const unitAt = (b: Battle, x: number, y: number) => alive(b).find((u) => u.x === x && u.y === y);
export const tile = (b: Battle, x: number, y: number) => (x < 0 || y < 0 || x >= b.w || y >= b.h ? '#' : b.tiles[y][x]);
export const isCover = (b: Battle, x: number, y: number) => tile(b, x, y) === 'c';
const flying = (u: Unit) => !!CLASSES[u.cls].flying;
export const specialOf = (u: Unit): SpecialId | undefined => CLASSES[u.cls].special;
export const movOf = (u: Unit) => u.s.mov + (u.rage && u.s.mov > 0 ? 1 : 0);
/** Melee-only units shove what they hit. */
export const shoves = (u: Unit) => u.s.rmax === 1 && u.cls !== 'turret';

/** Walls block shots. The line runs centre to centre; grazing a corner is allowed. */
export function clearShot(b: Battle, ax: number, ay: number, dx: number, dy: number): boolean {
  const n = Math.max(Math.abs(dx - ax), Math.abs(dy - ay)) * 6;
  for (let i = 1; i < n; i++) {
    const t = i / n;
    const px = ax + 0.5 + (dx - ax) * t, py = ay + 0.5 + (dy - ay) * t;
    const e = 0.08; // a ray along a wall's edge or through its corner gets past
    let blocked = true;
    for (const [ox, oy] of [[-e, -e], [e, -e], [-e, e], [e, e]]) {
      if (tile(b, Math.floor(px + ox), Math.floor(py + oy)) !== '#') { blocked = false; break; }
    }
    if (blocked) return false;
  }
  return true;
}

/** Tiles any announced plan will strike, with the unit that announced it. */
export function dangerTiles(b: Battle): Map<string, Unit> {
  const m = new Map<string, Unit>();
  for (const u of alive(b)) for (const [x, y] of u.plan?.tiles ?? []) m.set(k(x, y), u);
  return m;
}

function passable(b: Battle, u: Unit, x: number, y: number): boolean {
  const t = tile(b, x, y);
  if (t === '#') return false;
  if (t === 'v') return flying(u);
  return true;
}

/** Tiles a unit can end its move on, with the path to each. */
export function moveRange(b: Battle, u: Unit): Map<string, { x: number; y: number; path: [number, number][] }> {
  const out = new Map<string, { x: number; y: number; path: [number, number][] }>();
  const mov = movOf(u);
  if (u.moved || mov === 0) {
    out.set(k(u.x, u.y), { x: u.x, y: u.y, path: [[u.x, u.y]] });
    return out;
  }
  const seen = new Map<string, [number, number][]>([[k(u.x, u.y), [[u.x, u.y]]]]);
  let frontier: [number, number][] = [[u.x, u.y]];
  for (let step = 0; step < mov; step++) {
    const next: [number, number][] = [];
    for (const [x, y] of frontier) {
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy;
        if (seen.has(k(nx, ny)) || !passable(b, u, nx, ny)) continue;
        const occ = unitAt(b, nx, ny);
        if (occ && occ.side !== u.side) continue; // can't pass through foes
        seen.set(k(nx, ny), [...seen.get(k(x, y))!, [nx, ny]]);
        next.push([nx, ny]);
      }
    }
    frontier = next;
  }
  for (const [key, path] of seen) {
    const [x, y] = path[path.length - 1];
    const occ = unitAt(b, x, y);
    if (occ && occ !== u) continue;
    out.set(key, { x, y, path });
  }
  return out;
}

export function foesInRange(b: Battle, u: Unit, x = u.x, y = u.y, rmin = u.s.rmin, rmax = u.s.rmax): Unit[] {
  return alive(b).filter((t) => {
    if (t.side === u.side) return false;
    const d = dist({ x, y }, t);
    return d >= rmin && d <= rmax && (d === 1 || clearShot(b, x, y, t.x, t.y));
  });
}

export interface Strike {
  hit: number;
  dmg: number;
  crit: number;
  /** another of the attacker's side stands next to the target */
  flank: boolean;
  /** the target's cover counts (ranged shots only) */
  cover: boolean;
  /** a hit shoves the target back a tile */
  push: boolean;
  /** an ambusher catching someone alone */
  alone: boolean;
}
export interface Forecast { atk: Strike; counter?: Strike }

/** Damage after defence: defence takes a share off instead of a flat amount, so early hits still bite. */
export const mitigate = (atk: number, def: number) => Math.max(1, Math.round((atk * 1.25 * 8) / (8 + Math.max(0, def))));

function strike(b: Battle, a: Unit, d: Unit, bonusAtk = 0, bonusAcc = 0): Strike {
  const range = dist(a, d);
  const cover = range > 1 && isCover(b, d.x, d.y);
  const flank = alive(b).some((o) => o !== a && o.side === a.side && o.cls !== 'turret' && dist(o, d) === 1);
  const alone = specialOf(a) === 'ambush' && !alive(b).some((o) => o !== d && o.side === d.side && dist(o, d) === 1);
  let dmg = mitigate(a.s.atk + bonusAtk + (a.rage ? 3 : 0), d.s.def + d.guard);
  if (cover) dmg = Math.max(1, Math.round(dmg * 0.75));
  if (flank) dmg = Math.round(dmg * 1.2);
  if (alone) dmg = Math.round(dmg * 1.5);
  if (d.mark) dmg = Math.ceil(dmg * 1.5);
  const hit = Math.max(5, Math.min(99, a.s.acc + bonusAcc - d.s.eva - (cover ? 20 : 0) + (flank ? 15 : 0) + (d.mark ? 15 : 0)));
  const crit = a.key === 'seoyun' ? 10 : 5;
  const push = range === 1 && shoves(a) && !CLASSES[d.cls].heavy;
  return { hit, dmg, crit, flank, cover, push, alone };
}

/** Forecast of `a` attacking `d` from (x, y). */
export function forecast(b: Battle, a: Unit, d: Unit, x = a.x, y = a.y, skill?: SkillId): Forecast {
  const ox = a.x, oy = a.y;
  a.x = x;
  a.y = y;
  const bonus = skill ? STRIKE_SKILLS[skill] : undefined;
  const atk = strike(b, a, d, bonus?.atk ?? 0, bonus?.acc ?? 0);
  let counter: Strike | undefined;
  const dd = dist(a, d);
  if (!bonus && d.stun === 0 && d.s.rmax > 0 && dd >= d.s.rmin && dd <= d.s.rmax && (dd === 1 || clearShot(b, d.x, d.y, a.x, a.y))) counter = strike(b, d, a);
  a.x = ox;
  a.y = oy;
  return { atk, counter };
}

// ───────────────────────────── actions

export function moveUnit(b: Battle, u: Unit, x: number, y: number): Ev | null {
  const r = moveRange(b, u).get(k(x, y));
  if (!r) return null;
  u.from = [u.x, u.y];
  u.x = x;
  u.y = y;
  u.moved = true;
  return { t: 'move', uid: u.uid, path: r.path };
}

/** Foes on watch fire at a unit that just ended its move in their range. The move can't be undone after that. */
export function watchFire(b: Battle, u: Unit): Ev[] {
  const out: Ev[] = [];
  for (const w of alive(b).filter((o) => o.side !== u.side && o.watch && o.stun === 0)) {
    if (u.hp <= 0 || b.result) break;
    const d = dist(w, u);
    if (d < w.s.rmin || d > w.s.rmax || (d > 1 && !clearShot(b, w.x, w.y, u.x, u.y))) continue;
    w.watch = false;
    u.from = undefined;
    const f = strike(b, w, u);
    out.push({ ...resolve(b, w, u, { ...f, push: false }, false), watch: true });
    checkResult(b, out);
  }
  return out;
}

/** Move, then take any watch fire. */
export function step(b: Battle, u: Unit, x: number, y: number): Ev[] {
  const ev = moveUnit(b, u, x, y);
  if (!ev) return [];
  return [ev, ...watchFire(b, u)];
}

export function undoMove(u: Unit): void {
  if (!u.from || u.acted) return;
  [u.x, u.y] = u.from;
  u.moved = false;
  u.from = undefined;
}

type AttackEv = Extract<Ev, { t: 'attack' }>;

function resolve(b: Battle, a: Unit, d: Unit, s: Strike, counter: boolean, skill?: SkillId): AttackEv {
  const hit = b.rnd() * 100 < s.hit;
  let dmg = 0;
  let crit = false;
  if (hit) {
    crit = b.rnd() * 100 < s.crit;
    dmg = crit ? Math.ceil(s.dmg * 1.5) : s.dmg;
    d.hp = Math.max(0, d.hp - dmg);
    d.mark = 0;
    d.alerted = true;
    a.hits++;
    if (a.key === 'elias' && d.hp > 0) d.mark = 1; // analysis rounds expose a weak point
  }
  const kill = d.hp <= 0;
  if (kill) {
    a.kills++;
    b.log.push(`${d.name} 쓰러짐`);
    if (d.plan) d.plan = undefined;
  }
  return { t: 'attack', a: a.uid, d: d.uid, hit, dmg, crit, kill, counter, skill, flank: s.flank, cover: s.cover };
}

function hurt(b: Battle, d: Unit, dmg: number): boolean {
  d.hp = Math.max(0, d.hp - dmg);
  d.alerted = true;
  if (d.hp <= 0) {
    d.plan = undefined;
    b.log.push(`${d.name} 쓰러짐`);
  }
  return d.hp <= 0;
}

/** Shoves `d` one tile straight away from `a`. */
function shove(b: Battle, a: Unit, d: Unit): Ev {
  const sx = Math.sign(d.x - a.x), sy = Math.sign(d.y - a.y);
  const from: [number, number] = [d.x, d.y];
  const nx = d.x + sx, ny = d.y + sy;
  const t = tile(b, nx, ny);
  const blocked = t === '#' || !!unitAt(b, nx, ny);
  if (blocked) {
    const kill = hurt(b, d, 3);
    return { t: 'push', uid: d.uid, by: a.uid, from, to: from, crash: true, space: false, dmg: 3, kill };
  }
  d.x = nx;
  d.y = ny;
  if (t === 'v' && !flying(d)) {
    const dmg = d.hp;
    hurt(b, d, dmg);
    return { t: 'push', uid: d.uid, by: a.uid, from, to: [nx, ny], crash: false, space: true, dmg, kill: true };
  }
  if (t === 'h' && !flying(d)) {
    const kill = hurt(b, d, 4);
    return { t: 'push', uid: d.uid, by: a.uid, from, to: [nx, ny], crash: false, space: false, dmg: 4, kill };
  }
  return { t: 'push', uid: d.uid, by: a.uid, from, to: [nx, ny], crash: false, space: false, dmg: 0, kill: false };
}

export function attack(b: Battle, a: Unit, d: Unit, skill?: SkillId): Ev[] {
  const f = forecast(b, a, d, a.x, a.y, skill);
  const first = resolve(b, a, d, f.atk, false, skill);
  const out: Ev[] = [first];
  let pushed = false;
  if (first.hit && d.hp > 0 && f.atk.push) {
    const p = shove(b, a, d);
    out.push(p);
    pushed = !(p.t === 'push' && p.crash);
    if (p.t === 'push' && p.kill) a.kills++;
  }
  // a shoved target is off balance and can't hit back
  if (d.hp > 0 && f.counter && !pushed) out.push(resolve(b, d, a, { ...f.counter, push: false }, true));
  a.moved = true;
  a.acted = true;
  a.fired = true;
  if (skill) a.cd = SKILLS[skill].cd;
  checkResult(b, out);
  return out;
}

export function skillTargets(b: Battle, u: Unit): { x: number; y: number; unit?: Unit }[] {
  const sk = CLASSES[u.cls].skill;
  if (!sk || u.cd > 0 || u.acted) return [];
  const def = SKILLS[sk];
  const out: { x: number; y: number; unit?: Unit }[] = [];
  for (let y = 0; y < b.h; y++) {
    for (let x = 0; x < b.w; x++) {
      const d = dist(u, { x, y });
      if (d < def.range[0] || d > def.range[1]) continue;
      const t = unitAt(b, x, y);
      if (def.target === 'enemy' && t && t.side !== u.side && (d === 1 || clearShot(b, u.x, u.y, x, y))) out.push({ x, y, unit: t });
      if (def.target === 'ally' && t && t.side === u.side && t !== u && CLASSES[t.cls].mov > 0) {
        if (sk === 'aid' && t.hp >= t.s.hp) continue;
        if (sk === 'rally' && !t.acted) continue;
        if (sk === 'shield' && t.guard) continue;
        out.push({ x, y, unit: t });
      }
      if (def.target === 'empty' && !t && passable(b, u, x, y) && tile(b, x, y) !== 'v') out.push({ x, y });
    }
  }
  return out;
}

export function useSkill(b: Battle, u: Unit, x: number, y: number): Ev[] {
  const sk = CLASSES[u.cls].skill!;
  const target = unitAt(b, x, y);
  if (!skillTargets(b, u).some((t) => t.x === x && t.y === y)) return [];
  if (STRIKE_SKILLS[sk] && target) return attack(b, u, target, sk);
  const out: Ev[] = [];
  if (sk === 'rally' && target) {
    target.moved = false;
    target.acted = false;
    target.from = undefined;
    out.push({ t: 'skill', uid: u.uid, skill: sk, target: target.uid, text: `${target.name}, 다시 움직여!` });
  } else if (sk === 'aid' && target) {
    const heal = Math.min(target.s.hp - target.hp, 10 + u.lv * 2);
    target.hp += heal;
    out.push({ t: 'skill', uid: u.uid, skill: sk, target: target.uid, text: `+${heal}` });
  } else if (sk === 'jam' && target) {
    target.stun = MACHINES.includes(target.cls) ? 2 : 1;
    target.alerted = true;
    target.watch = false;
    out.push({ t: 'skill', uid: u.uid, skill: sk, target: target.uid, text: '감전!' });
    if (target.plan) {
      out.push({ t: 'cancel', uid: target.uid, kind: target.plan.kind });
      target.plan = undefined;
    }
  } else if (sk === 'shield' && target) {
    target.guard = 4;
    out.push({ t: 'skill', uid: u.uid, skill: sk, target: target.uid, text: '방어 +4' });
  } else if (sk === 'turret') {
    const t = makeUnit(b, 'turret', u.side, u.lv, x, y, 0);
    t.moved = true;
    t.acted = true;
    b.units.push(t);
    out.push({ t: 'skill', uid: u.uid, skill: sk, target: t.uid, x, y, text: '포탑 설치' });
  }
  u.moved = true;
  u.acted = true;
  u.cd = SKILLS[sk].cd;
  return out;
}

export function canEscape(b: Battle, u: Unit): boolean {
  return b.spec.objective === 'escape' && u.side === 'ally' && tile(b, u.x, u.y) === 'x' && u.cls !== 'turret';
}

export function escape(b: Battle, u: Unit): Ev[] {
  u.escaped = true;
  u.acted = true;
  const out: Ev[] = [{ t: 'escape', uid: u.uid }];
  checkResult(b, out);
  return out;
}

export function wait(u: Unit): void {
  u.moved = true;
  u.acted = true;
}

export function checkResult(b: Battle, out: Ev[]): void {
  if (b.result) return;
  const crew = b.units.filter((u) => u.side === 'ally' && u.cls !== 'turret');
  const standing = crew.filter((u) => u.hp > 0 && !u.escaped);
  const foes = alive(b).filter((u) => u.side === 'enemy');
  let r: 'win' | 'lose' | null = null;
  if (b.spec.objective === 'escape') {
    if (!standing.length) r = crew.some((u) => u.escaped) ? 'win' : 'lose';
  } else if (!standing.length) r = 'lose';
  else if (b.spec.objective === 'boss' && !foes.some((u) => u.boss)) r = 'win';
  else if (!foes.length) r = 'win';
  if (r) {
    b.result = r;
    out.push({ t: 'end', result: r });
  }
}

/** Start of a side's phase: hazards, cooldowns, stuns. */
function beginPhase(b: Battle, side: Side, out: Ev[]): void {
  b.phase = side;
  if (side === 'ally') b.turn++;
  out.push({ t: 'phase', side, turn: b.turn });
  for (const u of alive(b).filter((x) => x.side === side)) {
    u.moved = false;
    u.acted = false;
    u.from = undefined;
    u.guard = 0;
    u.fired = false;
    u.rage = false;
    u.watch = false;
    if (u.cd > 0) u.cd--;
    if (u.scd > 0) u.scd--;
    if (tile(b, u.x, u.y) === 'h' && !flying(u)) {
      const kill = hurt(b, u, 4);
      out.push({ t: 'hazard', uid: u.uid, dmg: 4, kill });
    }
    if (u.stun > 0 && u.hp > 0) {
      u.stun--;
      u.moved = true;
      u.acted = true;
      out.push({ t: 'stunned', uid: u.uid });
    }
  }
  checkResult(b, out);
}

// ───────────────────────────── enemy specials

const around = (b: Battle, cx: number, cy: number, test: (dx: number, dy: number) => boolean): [number, number][] => {
  const out: [number, number][] = [];
  for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) if (tile(b, x, y) !== '#' && test(x - cx, y - cy)) out.push([x, y]);
  return out;
};

/** Damage a special deals to one unit: no dodge roll, since it was announced. */
function blastDmg(u: Unit, d: Unit, kind: PlanKind): number {
  if (kind === 'boom') return mitigate(8 + Math.round(u.lv * 1.5), d.s.def + d.guard);
  if (kind === 'ring') return mitigate(u.s.atk + 3, d.s.def + d.guard);
  return mitigate(u.s.atk + 1, d.s.def + d.guard);
}

/** Plays every special announced last turn. Runs before the side's units move. */
function unleash(b: Battle, side: Side, out: Ev[]): void {
  for (const u of alive(b).filter((x) => x.side === side && x.plan)) {
    if (b.result) return;
    // An earlier blast this turn may have dropped this unit (and its plan).
    const plan = u.plan;
    if (!plan || u.hp <= 0) continue;
    u.plan = undefined;
    if (plan.kind === 'order') {
      const led = alive(b).filter((o) => o.side === side && o !== u && o.cls !== 'turret');
      for (const o of led) o.rage = true;
      out.push({ t: 'unleash', uid: u.uid, kind: 'order', tiles: led.map((o) => [o.x, o.y]), hits: [] });
      u.scd = SPECIALS.order.cd;
      continue;
    }
    const hits: { uid: number; dmg: number; kill: boolean }[] = [];
    for (const [x, y] of plan.tiles) {
      const t = unitAt(b, x, y);
      if (!t || t === u) continue;
      if (plan.kind === 'ring' && t.side === u.side) continue; // the guardian's light spares its own
      const dmg = blastDmg(u, t, plan.kind);
      const kill = hurt(b, t, dmg);
      if (kill && t.side !== u.side) u.kills++;
      hits.push({ uid: t.uid, dmg, kill });
    }
    if (plan.kind === 'boom') hurt(b, u, u.hp);
    else {
      u.acted = true;
      u.moved = true;
      u.scd = SPECIALS[plan.kind].cd;
    }
    out.push({ t: 'unleash', uid: u.uid, kind: plan.kind, tiles: plan.tiles, hits });
    checkResult(b, out);
  }
}

/** After a side has moved: its units announce next turn's specials, and soldiers who held fire go on watch. */
function announce(b: Battle, side: Side, out: Ev[]): void {
  const foes = alive(b).filter((x) => x.side !== side && x.cls !== 'turret');
  if (!foes.length) return;
  for (const u of alive(b).filter((x) => x.side === side && !x.plan && x.stun === 0)) {
    const sp = specialOf(u);
    if (!sp || !u.alerted) continue;
    let plan: Plan | undefined;
    if (sp === 'ring' && u.scd === 0 && foes.some((f) => dist(f, u) <= 4)) {
      plan = { kind: 'ring', tiles: around(b, u.x, u.y, (dx, dy) => Math.abs(dx) + Math.abs(dy) >= 1 && Math.abs(dx) + Math.abs(dy) <= 2) };
    } else if (sp === 'blast' && u.scd === 0) {
      const t = foes.filter((f) => dist(f, u) <= 5 && clearShot(b, u.x, u.y, f.x, f.y)).sort((p, q) => p.hp - q.hp)[0];
      if (t) plan = { kind: 'blast', target: t.uid, tiles: around(b, t.x, t.y, (dx, dy) => Math.abs(dx) + Math.abs(dy) <= 1) };
    } else if (sp === 'boom' && u.hp <= u.s.hp * 0.5) {
      plan = { kind: 'boom', tiles: around(b, u.x, u.y, (dx, dy) => Math.abs(dx) <= 1 && Math.abs(dy) <= 1 && (dx !== 0 || dy !== 0)) };
    } else if (sp === 'order' && u.scd === 0 && alive(b).some((o) => o.side === side && o !== u && o.cls !== 'turret')) {
      plan = { kind: 'order', tiles: [] };
    } else if (sp === 'watch' && !u.fired) {
      u.watch = true;
      out.push({ t: 'watch', uid: u.uid });
    }
    if (plan) {
      u.plan = plan;
      out.push({ t: 'plan', uid: u.uid, kind: plan.kind, tiles: plan.tiles });
    }
  }
}

/** Ends the player's phase, plays the enemy phase and opens the next player phase. */
export function endAllyPhase(b: Battle): Ev[] {
  const out: Ev[] = [];
  if (b.result) return out;
  beginPhase(b, 'enemy', out);
  if (!b.result) unleash(b, 'enemy', out);
  if (!b.result) out.push(...aiPhase(b, 'enemy'));
  if (!b.result) announce(b, 'enemy', out);
  if (!b.result) beginPhase(b, 'ally', out);
  return out;
}

// ───────────────────────────── AI

function distanceField(b: Battle, u: Unit, goals: [number, number][]): Map<string, number> {
  const d = new Map<string, number>();
  const q: [number, number][] = [];
  for (const g of goals) {
    d.set(k(...g), 0);
    q.push(g);
  }
  while (q.length) {
    const [x, y] = q.shift()!;
    const v = d.get(k(x, y))!;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (d.has(k(nx, ny)) || !passable(b, u, nx, ny)) continue;
      d.set(k(nx, ny), v + 1);
      q.push([nx, ny]);
    }
  }
  return d;
}

function tileScore(b: Battle, x: number, y: number, danger?: Map<string, Unit>, u?: Unit): number {
  let v = (isCover(b, x, y) ? 3 : 0) - (tile(b, x, y) === 'h' ? 6 : 0);
  const by = danger?.get(k(x, y));
  if (by && u && !(by.plan?.kind === 'ring' && by.side === u.side)) v -= 12;
  return v;
}

/** Plays one unit's turn. Used for enemies, and for allies when the bot or the auto button plays. */
export function aiAct(b: Battle, u: Unit): Ev[] {
  const out: Ev[] = [];
  if (u.hp <= 0 || u.escaped || u.acted || b.result) return out;
  const foes = alive(b).filter((t) => t.side !== u.side);
  const ai = CLASSES[u.cls].ai;
  if (u.side === 'enemy' && ai === 'guard' && !u.alerted) {
    if (foes.some((f) => dist(f, u) <= u.s.mov + u.s.rmax + 1)) u.alerted = true;
    else {
      wait(u);
      return out;
    }
  }
  // allies: escape missions head for the exit
  if (u.side === 'ally' && b.spec.objective === 'escape' && u.cls !== 'turret') {
    if (canEscape(b, u)) return escape(b, u);
    const exits: [number, number][] = [];
    b.tiles.forEach((row, y) => row.forEach((c, x) => c === 'x' && exits.push([x, y])));
    const field = distanceField(b, u, exits);
    const opts = [...moveRange(b, u).values()].sort((p, q) => (field.get(k(p.x, p.y)) ?? 99) - (field.get(k(q.x, q.y)) ?? 99));
    const best = opts[0];
    if (best && (best.x !== u.x || best.y !== u.y)) out.push(...step(b, u, best.x, best.y));
    if (u.hp <= 0 || b.result) return out;
    if (canEscape(b, u)) out.push(...escape(b, u));
    else {
      const t = foesInRange(b, u)[0];
      if (t) out.push(...attack(b, u, t));
      else wait(u);
    }
    return out;
  }
  // allies: heal a hurt friend when possible
  const sk = CLASSES[u.cls].skill;
  if (u.side === 'ally' && sk === 'aid' && u.cd === 0) {
    for (const opt of moveRange(b, u).values()) {
      const hurt = alive(b).find((t) => t.side === 'ally' && t !== u && t.cls !== 'turret' && dist(opt, t) === 1 && t.hp < t.s.hp * 0.5);
      if (hurt) {
        if (opt.x !== u.x || opt.y !== u.y) out.push(...step(b, u, opt.x, opt.y));
        if (u.hp > 0 && !b.result) out.push(...useSkill(b, u, hurt.x, hurt.y));
        return out;
      }
    }
  }
  // allies: shield a friend in trouble
  if (u.side === 'ally' && sk === 'shield' && u.cd === 0) {
    for (const opt of moveRange(b, u).values()) {
      const hurt = alive(b).find((t) => t.side === 'ally' && t !== u && t.cls !== 'turret' && !t.guard && dist(opt, t) <= 2 && t.hp < t.s.hp * 0.6);
      if (hurt) {
        if (opt.x !== u.x || opt.y !== u.y) out.push(...step(b, u, opt.x, opt.y));
        if (u.hp > 0 && !b.result) out.push(...useSkill(b, u, hurt.x, hurt.y));
        return out;
      }
    }
  }
  const danger = dangerTiles(b);
  let best: { x: number; y: number; t: Unit; score: number; skill?: SkillId } | null = null;
  const range = moveRange(b, u);
  for (const opt of range.values()) {
    const tries: { rmin: number; rmax: number; skill?: SkillId }[] = [{ rmin: u.s.rmin, rmax: u.s.rmax }];
    if (sk === 'snipe' && u.cd === 0) tries.push({ rmin: 2, rmax: 6, skill: 'snipe' });
    if (sk === 'charge' && u.cd === 0) tries.push({ rmin: 1, rmax: 1, skill: 'charge' });
    if (sk === 'jam' && u.cd === 0) tries.push({ rmin: 1, rmax: 3, skill: 'jam' });
    for (const tr of tries) {
      for (const t of foesInRange(b, u, opt.x, opt.y, tr.rmin, tr.rmax)) {
        if (tr.skill === 'jam') {
          // cut off an announced special, or a guard about to fire
          if (!t.plan && !t.watch) continue;
          const score = 14 + (t.plan?.kind === 'ring' ? 6 : 0) + tileScore(b, opt.x, opt.y, danger, u) - (opt.path.length - 1) * 0.05;
          if (!best || score > best.score) best = { x: opt.x, y: opt.y, t, score, skill: 'jam' };
          continue;
        }
        const f = forecast(b, u, t, opt.x, opt.y, tr.skill);
        const exp = (f.atk.hit / 100) * f.atk.dmg;
        const kill = f.atk.dmg >= t.hp ? 40 * (f.atk.hit / 100) : 0;
        const back = f.counter ? (f.counter.hit / 100) * f.counter.dmg : 0;
        const stop = t.plan && t.plan.kind !== 'order' ? 5 : t.plan ? 3 : 0; // killing a planner calls its move off
        const score = exp * 2 + kill * (stop ? 1.5 : 1) + stop - back + tileScore(b, opt.x, opt.y, danger, u) + (t.key === 'captain' ? 2 : 0) + (t.boss ? 3 : 0) - (opt.path.length - 1) * 0.05;
        if (!best || score > best.score) best = { x: opt.x, y: opt.y, t, score, skill: tr.skill };
      }
    }
  }
  if (best) {
    if (best.x !== u.x || best.y !== u.y) out.push(...step(b, u, best.x, best.y));
    if (u.hp > 0 && !b.result && best.t.hp > 0) {
      if (best.skill === 'jam') out.push(...useSkill(b, u, best.t.x, best.t.y));
      else out.push(...attack(b, u, best.t, best.skill));
    } else if (u.hp > 0) wait(u);
    return out;
  }
  if (u.s.mov > 0 && foes.length) {
    const field = distanceField(b, u, foes.map((f) => [f.x, f.y] as [number, number]));
    let pick: { x: number; y: number; v: number } | null = null;
    for (const opt of range.values()) {
      const v = (field.get(k(opt.x, opt.y)) ?? 999) - tileScore(b, opt.x, opt.y, danger, u) * 0.1;
      if (!pick || v < pick.v) pick = { x: opt.x, y: opt.y, v };
    }
    if (pick && (pick.x !== u.x || pick.y !== u.y)) out.push(...step(b, u, pick.x, pick.y));
  }
  wait(u);
  return out;
}

export function aiPhase(b: Battle, side: Side): Ev[] {
  const out: Ev[] = [];
  const units = alive(b).filter((u) => u.side === side).sort((p, q) => (CLASSES[p.cls].ai === 'guard' ? 1 : 0) - (CLASSES[q.cls].ai === 'guard' ? 1 : 0) || p.uid - q.uid);
  for (const u of units) {
    if (b.result) break;
    out.push(...aiAct(b, u));
  }
  return out;
}

/** Plays a whole battle with the AI on both sides (bot and quick resolve). */
export function autoBattle(b: Battle, maxTurns = 30): 'win' | 'lose' {
  while (!b.result && b.turn <= maxTurns) {
    aiPhase(b, 'ally');
    if (b.result) break;
    endAllyPhase(b);
  }
  if (!b.result) b.result = 'lose';
  return b.result === 'win' ? 'win' : 'lose';
}
