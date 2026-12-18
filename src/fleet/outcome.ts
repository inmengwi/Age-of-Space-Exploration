// Connects fleet battles to the voyage: the Dawn's stats come from its upgrades, escorts are
// bought at shipyards and keep their damage, and battles end with rewards, losses or a retreat.
import { FLEETS } from '../data/fleets';
import { FACTIONS, GOODS } from '../data/economy';
import { BODY_BY_ID } from '../data/stars';
import { CREW } from '../data/crew';
import { shipText } from '../data/ships';
import { addLog, apply, count, caps, crewSorted, lvOf, perk, repairPrice, shipFit } from '../state';
import type { GameState, GoodId } from '../types';
import { type FleetBattle, type ShipInit, createFleetBattle } from './engine';
import { type CmdId, ESCORT_NAMES, type EscortId, HULLS, type Weapon } from './ships';

/** How many escorts the captain's reputation lets them command. */
export const maxEscorts = (s: GameState) => (s.fame >= 40 ? 3 : s.fame >= 15 ? 2 : s.fame >= 5 ? 1 : 0);
export const nextEscortFame = (s: GameState) => (s.fame < 5 ? 5 : s.fame < 15 ? 15 : s.fame < 40 ? 40 : null);

export function escortBlock(s: GameState, station: string, cls: EscortId): string | undefined {
  const st = BODY_BY_ID[station].station!;
  if ((HULLS[cls].tier ?? 1) > (st.shipyardTier ?? 0)) return '이 조선소에선 팔지 않는다';
  if (s.fleet.length >= maxEscorts(s)) return nextEscortFame(s) ? `명성 ${nextEscortFame(s)}부터 더 거느릴 수 있다` : '함대가 가득 찼다';
  if (s.res.credits < HULLS[cls].price!) return '크레딧이 부족하다';
  return undefined;
}

export function buyEscort(s: GameState, station: string, cls: EscortId): string | undefined {
  const block = escortBlock(s, station, cls);
  if (block) return block;
  const used = new Set(s.fleet.map((e) => e.name));
  const name = ESCORT_NAMES.find((n) => !used.has(n)) ?? `${HULLS[cls].name} ${s.seq}`;
  s.res.credits -= HULLS[cls].price!;
  s.fleet.push({ id: `e${s.seq++}`, cls, name, hull: HULLS[cls].hull });
  addLog(s, `${HULLS[cls].name} 「${name}」을(를) 함대에 들였다.`);
  return undefined;
}

export const escortRepairCost = (s: GameState, id: string) => {
  const e = s.fleet.find((x) => x.id === id);
  return e ? Math.ceil((HULLS[e.cls].hull - e.hull) * repairPrice(s)) : 0;
};

export function repairEscort(s: GameState, id: string): string | undefined {
  const e = s.fleet.find((x) => x.id === id);
  if (!e) return '없는 함선이다';
  const pts = Math.min(HULLS[e.cls].hull - e.hull, Math.floor(s.res.credits / repairPrice(s)));
  if (pts < 1) return '크레딧이 부족하다';
  s.res.credits -= Math.ceil(pts * repairPrice(s));
  e.hull += pts;
  return undefined;
}

export function sellEscort(s: GameState, id: string): number {
  const e = s.fleet.find((x) => x.id === id);
  if (!e) return 0;
  const v = Math.round(HULLS[e.cls].price! * 0.4 * (e.hull / HULLS[e.cls].hull));
  s.fleet = s.fleet.filter((x) => x !== e);
  s.res.credits += v;
  addLog(s, `${HULLS[e.cls].name} 「${e.name}」을(를) 팔았다.`);
  return v;
}

/** The Dawn as a warship: hull from its armour, thrust from its drive, guns from the gun deck. */
export function dawnInit(s: GameState): ShipInit {
  const g = s.up.guns ?? 0;
  const aim = Math.min(10, (lvOf(s, 'captain').lv - 1) * 2) + perk(s, 'gunnery');
  const weapons: Weapon[] = [{ kind: 'beam', name: '함포', range: 5, dmg: [10, 13, 17][g] + (shipFit(s).guns ?? 0), acc: 80 + aim }];
  if (g >= 1) weapons.push({ kind: 'torpedo', name: '어뢰', range: 5, dmg: 24, acc: 72 + Math.floor(aim / 2), ammo: g + 1 });
  return {
    cls: 'dawn', flag: true, name: s.ship, hull: s.res.hull,
    mods: { hull: caps(s).hull, shield: 15 + 8 * s.up.hull, regen: 3 + s.up.hull, thrust: 1 + (s.up.drive >= 2 ? 1 : 0), speed: 4 + Math.floor(s.up.drive / 2), evade: HULLS.dawn.evade + (shipFit(s).evade ?? 0) + perk(s, 'evasion'), weapons },
  };
}

/** Crew commands available, and who gives each (the first aboard in roster order). */
export function crewCommands(s: GameState): Partial<Record<CmdId, string>> {
  const out: Partial<Record<CmdId, string>> = {};
  for (const id of crewSorted(s)) {
    const c = CREW[id].cmd as CmdId | undefined;
    if (c && !out[c]) out[c] = CREW[id].name;
  }
  return out;
}

export const fleetEnemyLevel = (s: GameState, id: string) => Math.max(1, Math.min(8, 1 + Math.floor(s.fame / 15) + (FLEETS[id].lvAdd ?? 0)));

export function startFleet(s: GameState, id: string, rnd: () => number = Math.random): FleetBattle {
  const ships: ShipInit[] = [dawnInit(s), ...s.fleet.filter((e) => e.hull > 0).map((e) => ({ cls: e.cls as EscortId, name: e.name, hull: e.hull, escort: e.id }))];
  // a bigger fleet draws a bigger enemy; convoy raiders stay a little fewer so the freighter has a chance
  const cap = Math.max(2, ships.length + (FLEETS[id].objective === 'convoy' ? 0 : 1));
  const by = crewCommands(s);
  const b = createFleetBattle(FLEETS[id], s.system, ships, Object.keys(by) as CmdId[], fleetEnemyLevel(s, id), rnd, cap);
  b.crewBy = by;
  return b;
}

export interface FleetOutcome {
  win: boolean;
  result: 'win' | 'lose' | 'retreat';
  notes: string[];
  ships: { name: string; before: number; after: number; max: number; fate: '' | 'sunk' | 'lost' | 'towed' }[];
}

export function settleFleet(s: GameState, b: FleetBattle): FleetOutcome {
  const result = b.result ?? 'retreat';
  const win = result === 'win';
  const notes: string[] = [];
  if (win) count(s, 'wins');
  if (win) notes.push(...apply(s, b.spec.reward));
  else {
    const p = b.spec.penalty;
    if (p.creditsPct) {
      const lost = Math.round(s.res.credits * p.creditsPct);
      s.res.credits -= lost;
      if (lost) notes.push(`크레딧 -${lost}`);
    }
    for (const [g, v] of Object.entries(p.cargo ?? {}) as [GoodId, number][]) {
      const lost = Math.min(s.cargo[g], -v);
      if (lost > 0) {
        s.cargo[g] -= lost;
        notes.push(`${GOODS[g].name} -${lost}`);
      }
    }
    for (const [f, v] of Object.entries(p.rep ?? {}) as [keyof typeof FACTIONS, number][]) {
      s.rep[f] = (s.rep[f] ?? 0) + v;
      notes.push(`${FACTIONS[f].name} 평판 ${v > 0 ? '+' : ''}${v}`);
    }
    addLog(s, result === 'retreat' ? `${b.spec.title}에서 물러났다.` : `${b.spec.title}에서 패했다.`);
  }
  const ships: FleetOutcome['ships'] = [];
  const dawn = b.ships.find((x) => x.side === 'ally' && x.cls === 'dawn')!;
  const before = s.res.hull;
  if (dawn.gone === 'sunk') {
    s.res.hull = Math.max(1, Math.round(caps(s).hull * 0.1));
    notes.push(shipText('여명호 대파! 기관이 겨우 살아났다'));
  } else s.res.hull = Math.max(1, dawn.hull);
  ships.push({ name: s.ship, before, after: s.res.hull, max: caps(s).hull, fate: dawn.gone === 'sunk' ? 'sunk' : '' });
  for (const sh of b.ships.filter((x) => x.escort)) {
    const e = s.fleet.find((x) => x.id === sh.escort);
    if (!e) continue;
    const prev = e.hull;
    if (sh.gone === 'sunk') {
      if (win) {
        e.hull = 1;
        ships.push({ name: e.name, before: prev, after: 1, max: sh.maxHull, fate: 'towed' });
        notes.push(`「${e.name}」 격침, 잔해를 예인했다`);
      } else {
        s.fleet = s.fleet.filter((x) => x !== e);
        ships.push({ name: e.name, before: prev, after: 0, max: sh.maxHull, fate: 'lost' });
        notes.push(`「${e.name}」을(를) 잃었다`);
        addLog(s, `호위함 「${e.name}」이(가) ${b.spec.title}에서 격침되었다.`);
      }
    } else {
      e.hull = Math.max(1, sh.hull);
      ships.push({ name: e.name, before: prev, after: e.hull, max: sh.maxHull, fate: '' });
    }
  }
  return { win, result, notes, ships };
}
