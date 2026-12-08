// Tactical battle rules: grid movement, hit/damage forecasts with counterattacks,
// skills, terrain, objectives and an AI used for enemies (and for the bot's allies).
// Pure logic: no DOM. The UI animates the events these functions return.
import type { BattleSpec } from '../data/battles';
import { MAPS, type MapDef } from './maps';
import { CLASSES, MACHINES, SKILLS, STRIKE_SKILLS, type ClassId, type SkillId, type Stats, type UnitKey, statsAt } from './units';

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
}

export type Ev =
  | { t: 'move'; uid: number; path: [number, number][] }
  | { t: 'attack'; a: number; d: number; hit: boolean; dmg: number; crit: boolean; kill: boolean; counter?: boolean; skill?: SkillId }
  | { t: 'skill'; uid: number; skill: SkillId; target?: number; x?: number; y?: number; text: string }
  | { t: 'hazard'; uid: number; dmg: number; kill: boolean }
  | { t: 'escape'; uid: number }
  | { t: 'phase'; side: Side; turn: number }
  | { t: 'stunned'; uid: number }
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
  return { uid: b.seq++, cls, side, key, name: CLASSES[cls].name, lv, x, y, hp: s.hp, s, moved: false, acted: false, cd: 0, stun: 0, mark: 0, guard: 0, alerted: side === 'ally', kills: 0, hits: 0 };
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

function passable(b: Battle, u: Unit, x: number, y: number): boolean {
  const t = tile(b, x, y);
  if (t === '#') return false;
  if (t === 'v') return flying(u);
  return true;
}

/** Tiles a unit can end its move on, with the path to each. */
export function moveRange(b: Battle, u: Unit): Map<string, { x: number; y: number; path: [number, number][] }> {
  const out = new Map<string, { x: number; y: number; path: [number, number][] }>();
  if (u.moved || u.s.mov === 0) {
    out.set(k(u.x, u.y), { x: u.x, y: u.y, path: [[u.x, u.y]] });
    return out;
  }
  const seen = new Map<string, [number, number][]>([[k(u.x, u.y), [[u.x, u.y]]]]);
  let frontier: [number, number][] = [[u.x, u.y]];
  for (let step = 0; step < u.s.mov; step++) {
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
  return alive(b).filter((t) => t.side !== u.side && dist({ x, y }, t) >= rmin && dist({ x, y }, t) <= rmax);
}

export interface Strike { hit: number; dmg: number; crit: number }
export interface Forecast { atk: Strike; counter?: Strike }

function strike(b: Battle, a: Unit, d: Unit, bonusAtk = 0, bonusAcc = 0): Strike {
  const cover = isCover(b, d.x, d.y);
  const def = d.s.def + (cover ? 1 : 0) + d.guard;
  let dmg = Math.max(1, a.s.atk + bonusAtk - def);
  if (d.mark) dmg = Math.ceil(dmg * 1.5);
  const hit = Math.max(5, Math.min(99, a.s.acc + bonusAcc - d.s.eva - (cover ? 20 : 0) + (d.mark ? 15 : 0)));
  const crit = a.key === 'seoyun' ? 10 : 5;
  return { hit, dmg, crit };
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
  if (!bonus && d.stun === 0 && d.s.rmax > 0 && dd >= d.s.rmin && dd <= d.s.rmax) counter = strike(b, d, a);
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

export function undoMove(u: Unit): void {
  if (!u.from || u.acted) return;
  [u.x, u.y] = u.from;
  u.moved = false;
  u.from = undefined;
}

function resolve(b: Battle, a: Unit, d: Unit, s: Strike, counter: boolean, skill?: SkillId): Ev {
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
  }
  return { t: 'attack', a: a.uid, d: d.uid, hit, dmg, crit, kill, counter, skill };
}

export function attack(b: Battle, a: Unit, d: Unit, skill?: SkillId): Ev[] {
  const f = forecast(b, a, d, a.x, a.y, skill);
  const out: Ev[] = [resolve(b, a, d, f.atk, false, skill)];
  if (d.hp > 0 && f.counter) out.push(resolve(b, d, a, f.counter, true));
  a.moved = true;
  a.acted = true;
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
      if (def.target === 'enemy' && t && t.side !== u.side) out.push({ x, y, unit: t });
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
    out.push({ t: 'skill', uid: u.uid, skill: sk, target: target.uid, text: '감전!' });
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
    if (u.cd > 0) u.cd--;
    if (tile(b, u.x, u.y) === 'h' && !flying(u)) {
      u.hp = Math.max(0, u.hp - 4);
      out.push({ t: 'hazard', uid: u.uid, dmg: 4, kill: u.hp <= 0 });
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

/** Ends the player's phase, plays the enemy phase and opens the next player phase. */
export function endAllyPhase(b: Battle): Ev[] {
  const out: Ev[] = [];
  if (b.result) return out;
  beginPhase(b, 'enemy', out);
  if (!b.result) out.push(...aiPhase(b, 'enemy'));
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

function tileScore(b: Battle, x: number, y: number): number {
  return (isCover(b, x, y) ? 3 : 0) - (tile(b, x, y) === 'h' ? 6 : 0);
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
    if (best && (best.x !== u.x || best.y !== u.y)) out.push(moveUnit(b, u, best.x, best.y)!);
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
        if (opt.x !== u.x || opt.y !== u.y) out.push(moveUnit(b, u, opt.x, opt.y)!);
        out.push(...useSkill(b, u, hurt.x, hurt.y));
        return out;
      }
    }
  }
  // allies: shield a friend in trouble
  if (u.side === 'ally' && sk === 'shield' && u.cd === 0) {
    for (const opt of moveRange(b, u).values()) {
      const hurt = alive(b).find((t) => t.side === 'ally' && t !== u && t.cls !== 'turret' && !t.guard && dist(opt, t) <= 2 && t.hp < t.s.hp * 0.6);
      if (hurt) {
        if (opt.x !== u.x || opt.y !== u.y) out.push(moveUnit(b, u, opt.x, opt.y)!);
        out.push(...useSkill(b, u, hurt.x, hurt.y));
        return out;
      }
    }
  }
  let best: { x: number; y: number; t: Unit; score: number; skill?: SkillId } | null = null;
  const range = moveRange(b, u);
  for (const opt of range.values()) {
    const tries: { rmin: number; rmax: number; skill?: SkillId }[] = [{ rmin: u.s.rmin, rmax: u.s.rmax }];
    if (sk === 'snipe' && u.cd === 0) tries.push({ rmin: 2, rmax: 6, skill: 'snipe' });
    if (sk === 'charge' && u.cd === 0) tries.push({ rmin: 1, rmax: 1, skill: 'charge' });
    for (const tr of tries) {
      for (const t of foesInRange(b, u, opt.x, opt.y, tr.rmin, tr.rmax)) {
        const f = forecast(b, u, t, opt.x, opt.y, tr.skill);
        const exp = (f.atk.hit / 100) * f.atk.dmg;
        const kill = f.atk.dmg >= t.hp ? 40 * (f.atk.hit / 100) : 0;
        const back = f.counter ? (f.counter.hit / 100) * f.counter.dmg : 0;
        const score = exp * 2 + kill - back + tileScore(b, opt.x, opt.y) + (t.key === 'captain' ? 2 : 0) + (t.boss ? 3 : 0) - (opt.path.length - 1) * 0.05;
        if (!best || score > best.score) best = { x: opt.x, y: opt.y, t, score, skill: tr.skill };
      }
    }
  }
  if (best) {
    if (best.x !== u.x || best.y !== u.y) out.push(moveUnit(b, u, best.x, best.y)!);
    out.push(...attack(b, u, best.t, best.skill));
    return out;
  }
  if (u.s.mov > 0 && foes.length) {
    const field = distanceField(b, u, foes.map((f) => [f.x, f.y] as [number, number]));
    let pick: { x: number; y: number; v: number } | null = null;
    for (const opt of range.values()) {
      const v = (field.get(k(opt.x, opt.y)) ?? 999) - tileScore(b, opt.x, opt.y) * 0.1;
      if (!pick || v < pick.v) pick = { x: opt.x, y: opt.y, v };
    }
    if (pick && (pick.x !== u.x || pick.y !== u.y)) out.push(moveUnit(b, u, pick.x, pick.y)!);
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
