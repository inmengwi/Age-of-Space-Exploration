// Connects battles to the voyage: who fights, how strong the enemy is, and what winning or losing costs.
import { BATTLES } from '../data/battles';
import { FACTIONS, GOODS } from '../data/economy';
import { addLog, apply, count, lvOf, perk, squadOf } from '../state';
import type { GameState, GoodId, UnitKey } from '../types';
import { type Battle, type PartyMember, createBattle } from './engine';
import { CLASSES, MAX_LEVEL, XP_PER_LEVEL } from './units';

/** The captain and up to four crew (the picked squad, or the first four aboard). */
export const partyOf = (s: GameState): PartyMember[] => [
  { key: 'captain', lv: lvOf(s, 'captain').lv },
  ...squadOf(s).map((id) => ({ key: id as UnitKey, lv: lvOf(s, id).lv })),
];
/** Crew gear level: the shipyard's upgrade plus a quartermaster's perk. */
export const gearOf = (s: GameState) => s.up.arms + perk(s, 'gear');

export const enemyLevel = (s: GameState, id: string) => Math.max(1, Math.min(12, 1 + Math.floor(s.fame / 15) + (BATTLES[id].lvAdd ?? 0)));

export function startBattle(s: GameState, id: string, rnd: () => number = Math.random): Battle {
  const party = partyOf(s);
  // a small crew faces a smaller band
  return createBattle(BATTLES[id], party, gearOf(s), enemyLevel(s, id), rnd, Math.max(2, party.length + 1));
}

export interface Outcome {
  win: boolean;
  notes: string[];
  growth: { key: UnitKey; name: string; xp: number; lv: number; up: boolean }[];
}

export function settleBattle(s: GameState, b: Battle): Outcome {
  const win = b.result === 'win';
  const spec = b.spec;
  const notes: string[] = [];
  if (win) count(s, 'wins');
  if (win) notes.push(...apply(s, spec.reward));
  else {
    const p = spec.penalty;
    if (p.hull) {
      const before = s.res.hull;
      s.res.hull = Math.max(1, s.res.hull - p.hull);
      notes.push(`선체 -${before - s.res.hull}`);
    }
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
    addLog(s, `${spec.title}에서 물러났다.`);
  }
  const growth: Outcome['growth'] = [];
  for (const u of b.units) {
    if (u.side !== 'ally' || !u.key) continue;
    const rec = lvOf(s, u.key);
    const xp = Math.round((15 + u.kills * 20 + u.hits * 4 + (win ? 20 : 0)) * (1 + perk(s, 'xp')));
    rec.xp += xp;
    let up = false;
    while (rec.xp >= XP_PER_LEVEL && rec.lv < MAX_LEVEL) {
      rec.xp -= XP_PER_LEVEL;
      rec.lv++;
      up = true;
    }
    if (rec.lv >= MAX_LEVEL) rec.xp = 0;
    growth.push({ key: u.key, name: CLASSES[u.key].name, xp, lv: rec.lv, up });
    if (up) notes.push(`${CLASSES[u.key].name} 레벨 ${rec.lv}!`);
  }
  return { win, notes, growth };
}
