import type { Body, Choice, Cond, Contract, CrewId, Effect, FactionId, FaultId, GameState, GoodId, HeroId, PerkKind, Place, ResourceId, Roll, Scene, TraitId, UnitKey, UpgradeId } from './types';
import { PLACES, PLACE_BY_ID, PLACE_LEADS, PLACE_SCENES } from './data/places';
import { tierOf } from './data/civ';
import { CREW, CREW_ORDER, FLAG_PERKS, WHOLE_PERKS } from './data/crew';
import { MATE_SCENES } from './data/mates';
import { DEEP_STORY } from './data/deepstory';
import { DISCOVERIES, FACTIONS, GOODS, PRICES, RANKS, UPGRADES } from './data/economy';
import { COMMON, GOOD_ORDER, MARKETS } from './data/trade';
import { BODY_BY_ID, STATIONS, SYSTEMS, SYSTEM_BY_ID, SYSTEM_OF, lightYears, regionOf } from './data/stars';
import { STORY } from './data/story';
import { EVENTS, TALKS } from './data/talks';
import { FIGHTS } from './data/fights';
import { SHIP_FITS } from './data/ships';
import { LORE_SCENES } from './data/lorestory';
import { ALIEN_SCENES } from './data/alienstory';
import { LORE, anyOf, type LoreEntry } from './data/lore';
import { HEROES, type HeroStep } from './data/heroes';
import { HERO_SCENES } from './data/herostory';
import { GATED, METERS, STYLES, type MeterId, type TallyId } from './data/styles';
import { DANGER_PAY, FAULTS, HAZARDS, HAZARD_FAULTS, PLAIN_MAX, TRAITS, TROUBLES } from './data/hazards';
import { questLeads } from './almanac';

export const ALL_SCENES: Scene[] = [...STORY, ...TALKS, ...EVENTS, ...FIGHTS, ...DEEP_STORY, ...MATE_SCENES, ...LORE_SCENES, ...ALIEN_SCENES, ...HERO_SCENES, ...PLACE_SCENES, ...HAZARDS, ...TROUBLES];
export const SCENE_BY_ID: Record<string, Scene> = Object.fromEntries(ALL_SCENES.map((s) => [s.id, s]));

/** The single save of earlier versions; moved into slot 1 on first boot. */
const LEGACY_KEY = 'aose-save-v2';
const SLOT_KEY = (n: number) => `aose-slot-v2-${n}`;
const ACTIVE_KEY = 'aose-active-slot';
export const SLOT_COUNT = 6;

/** What a save slot holds beside the game itself. */
interface SlotFile {
  savedAt: number; // wall-clock ms
  playMs: number; // time spent playing this voyage
  state: GameState;
}

/** Summary of a filled slot for the save/load screens. */
export interface SlotInfo {
  slot: number;
  savedAt: number;
  playMs: number;
  hero: HeroId;
  day: number;
  system: string;
  body: string | null;
  fame: number;
}

let activeSlot = 1;
let playMs = 0;
let clockFrom = Date.now();
/** Longest stretch counted as play between two saves: an idle tab is not play. */
const MAX_TICK = 10 * 60_000;

function store(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

/** Move the old single save into slot 1 so nobody loses a voyage. */
function migrateLegacy(ls: Storage) {
  const old = ls.getItem(LEGACY_KEY);
  if (!old) return;
  if (!ls.getItem(SLOT_KEY(1))) {
    try {
      JSON.parse(old);
    } catch {
      return; // unreadable: leave it alone
    }
    ls.setItem(SLOT_KEY(1), `{"savedAt":${Date.now()},"playMs":0,"state":${old}}`);
    ls.setItem(ACTIVE_KEY, '1');
  }
  ls.removeItem(LEGACY_KEY);
}

function readSlot(n: number): SlotFile | null {
  const ls = store();
  if (!ls) return null;
  try {
    migrateLegacy(ls);
    const raw = ls.getItem(SLOT_KEY(n));
    if (!raw) return null;
    const f = JSON.parse(raw) as SlotFile;
    if (!f || !f.state || f.state.version !== 2) return null;
    return f;
  } catch {
    return null;
  }
}

/** Every slot, filled or empty, in order. */
export function listSlots(): (SlotInfo | null)[] {
  const out: (SlotInfo | null)[] = [];
  for (let n = 1; n <= SLOT_COUNT; n++) {
    const f = readSlot(n);
    out.push(
      f ? { slot: n, savedAt: f.savedAt ?? 0, playMs: f.playMs ?? 0, hero: f.state.hero ?? 'voyager', day: f.state.day, system: f.state.system, body: f.state.body, fame: f.state.fame ?? 0 } : null,
    );
  }
  return out;
}

/** The slot saved most recently, for "continue". */
export function latestSlot(): number | null {
  let best: SlotInfo | null = null;
  for (const s of listSlots()) if (s && (!best || s.savedAt > best.savedAt)) best = s;
  return best?.slot ?? null;
}

export const currentSlot = () => activeSlot;
/** Play time of the running voyage, including the stretch since the last save. */
export const playTime = () => playMs + Math.min(Date.now() - clockFrom, MAX_TICK);

/** Point autosave at a slot and start its play clock (new voyage or after load). */
export function useSlot(n: number, startMs = 0): void {
  activeSlot = n;
  playMs = startMs;
  clockFrom = Date.now();
  try {
    store()?.setItem(ACTIVE_KEY, String(n));
  } catch {
    /* ignore */
  }
}

/** A slot nobody uses, or null when all are full. */
export function freeSlot(): number | null {
  const all = listSlots();
  const i = all.findIndex((s) => !s);
  return i < 0 ? null : i + 1;
}

export function newGame(hero: HeroId = 'voyager'): GameState {
  const h = HEROES[hero];
  const s: GameState = {
    version: 2,
    hero,
    ship: SHIP_FITS[hero].ship,
    day: 1,
    system: SYSTEM_OF[h.startBody],
    body: h.startBody,
    lastStation: h.startBody,
    res: { credits: 800, fuel: 30, food: 60, hull: 100 },
    cargo: Object.fromEntries(GOOD_ORDER.map((g) => [g, 0])) as Record<GoodId, number>,
    up: { drive: 0, deep: 0, tank: 0, cargo: 0, sensor: 0, hull: 0, quarters: 0, arms: 0, guns: 0 },
    crew: [],
    affinity: { seoyun: 0, miro: 0, elias: 0, noa: 0 },
    rep: { earth: 0, mars: 0, jupiter: 0, pirate: 0, deep: 0, nomad: 0, numa: 0, arsel: 0, silen: 0 },
    fame: 0,
    flags: [`landed:${h.startBody}`], // the home port needs no first-landing scene
    visited: ['sol'],
    surveyed: [],
    scenesDone: [],
    discoveries: [],
    dataUnsold: 0,
    contracts: [],
    board: {},
    journal: [],
    chapterEnded: false,
    seq: 1,
    lv: { captain: { lv: 1, xp: 0 }, seoyun: { lv: 1, xp: 0 }, miro: { lv: 1, xp: 0 }, elias: { lv: 1, xp: 0 }, noa: { lv: 1, xp: 0 } },
    reserve: [],
    squad: [],
    fleet: [],
    hour: 8,
    wagesOwed: 0,
    market: {},
    jobs: {},
    heroPaid: [],
    tally: {},
    basis: {},
    faults: [],
    care: false,
    hazardsMet: [],
  };
  for (const [k, v] of Object.entries(h.start.res ?? {}) as [ResourceId, number][]) s.res[k] = v;
  for (const [k, v] of Object.entries(h.start.up ?? {}) as [UpgradeId, number][]) s.up[k] = v;
  for (const [k, v] of Object.entries(h.start.rep ?? {}) as [FactionId, number][]) s.rep[k] = v;
  if (s.system !== 'sol') s.visited.push(s.system);
  // captains of the other civilizations have never been to the Sun
  if (h.alien) s.visited = [s.system];
  s.res.hull = caps(s).hull;
  styleStart(s);
  return s;
}

/** Autosave into the active slot, or into slot n (which then becomes active). */
export function save(s: GameState, n = activeSlot): void {
  const now = Date.now();
  playMs += Math.min(now - clockFrom, MAX_TICK);
  clockFrom = now;
  if (n !== activeSlot) useSlot(n, playMs);
  try {
    store()?.setItem(SLOT_KEY(n), JSON.stringify({ savedAt: now, playMs, state: s } satisfies SlotFile));
  } catch {
    /* storage may be unavailable; the game still plays */
  }
}

/** Read slot n and make it the active slot. */
export function load(n: number): GameState | null {
  const f = readSlot(n);
  if (!f) return null;
  const s = upgradeSave(f.state);
  if (s) useSlot(n, f.playMs ?? 0);
  return s;
}

function upgradeSave(s: GameState): GameState | null {
  try {
    if (s.version !== 2) return null;
    // saves from before battles existed
    const fresh = newGame();
    s.up.arms ??= 0;
    s.up.guns ??= 0;
    s.fleet ??= [];
    s.lv ??= fresh.lv;
    // saves from before the galaxy opened
    s.up.deep ??= 0;
    s.up.quarters ??= 0;
    s.rep.deep ??= 0;
    s.rep.nomad ??= 0;
    s.reserve ??= [];
    s.squad ??= [];
    // saves from before time and the wider market
    for (const g of GOOD_ORDER) s.cargo[g] ??= 0;
    s.hour ??= 8;
    s.wagesOwed ??= 0;
    s.market ??= {};
    s.jobs ??= {};
    // saves from before the ways of play
    s.tally ??= {};
    s.basis ??= {};
    // saves from before the hardships of the road
    s.faults ??= [];
    s.care ??= false;
    s.hazardsMet ??= [];
    delete s.trouble;
    for (const id of [...s.crew, ...s.reserve]) keepBond(s, id);
    // saves from before the protagonists: the original captain
    s.hero ??= 'voyager';
    // saves from before the hero's steps paid: what is already behind the captain stays unpaid
    s.heroPaid ??= heroProgress(s).steps.flatMap((st, i) => (st.ok ? [i] : []));
    // saves from before every captain had a ship of their own: they kept 여명호
    s.ship ??= '여명호';
    // saves from before the other civilizations
    s.rep.numa ??= 0;
    s.rep.arsel ??= 0;
    s.rep.silen ??= 0;
    // saves from before the ship fits: shipmates past the new berth count wait ashore
    while (s.crew.length > berths(s)) {
      const id = s.crew.pop()!;
      s.squad = s.squad.filter((c) => c !== id);
      s.reserve.push(id);
    }
    return s;
  } catch {
    return null;
  }
}

export function deleteSlot(n: number): void {
  try {
    store()?.removeItem(SLOT_KEY(n));
  } catch {
    /* ignore */
  }
}

// ───────────────────────────── basics

export const has = (s: GameState, flag: string) => s.flags.includes(flag);
export const aboard = (s: GameState, id: CrewId) => s.crew.includes(id);
/** Joined the Dawn: aboard or waiting ashore for a free berth. */
export const hired = (s: GameState, id: CrewId) => s.crew.includes(id) || s.reserve.includes(id);
export const trust = (s: GameState, id: CrewId) => s.affinity[id] ?? 0;
export const upValue = (s: GameState, id: UpgradeId) => UPGRADES[id].levels[s.up[id]].value;
/** Battle level record of the captain or a crew member (created on first use). */
export const lvOf = (s: GameState, k: UnitKey) => (s.lv[k] ??= { lv: 1, xp: 0 });

/** A shipmate's own story is done: their perk grows by half. The four of chapter 1 bond at trust 6,
 *  and keep the bond if trust dips later: a reach that shrinks could trap the ship among stars it can no longer leave. */
export const bonded = (s: GameState, id: CrewId) => (CREW[id].core && trust(s, id) >= 6) || has(s, `bond_${id}`);

/** Notes the bond of a chapter 1 friend once it is reached. */
function keepBond(s: GameState, id: CrewId): void {
  if (CREW[id].core && trust(s, id) >= 6 && !has(s, `bond_${id}`)) s.flags.push(`bond_${id}`);
}

const PERK_CAP: Partial<Record<PerkKind, number>> = { fuel: 0.45, food: 0.5, deep: 0.45, repair: 0.6, shipyard: 0.3, flare: 0.9, trade: 0.15, xp: 0.5 };
/** The best value of a perk among the crew aboard (perks of one kind do not stack). */
export function perk(s: GameState, kind: PerkKind): number {
  let best = 0;
  for (const id of s.crew) {
    for (const p of CREW[id]?.perks ?? []) {
      if (p.kind !== kind || (p.minTrust !== undefined && trust(s, id) < p.minTrust)) continue;
      let v = p.value;
      if (bonded(s, id) && !FLAG_PERKS.has(kind)) v = WHOLE_PERKS.has(kind) ? v + Math.ceil(v * 0.5) : v * 1.5;
      best = Math.max(best, v);
    }
  }
  // the captain's own talent counts like a crew member's (not boosted by bonds)
  for (const p of HEROES[s.hero]?.perks ?? []) if (p.kind === kind) best = Math.max(best, p.value);
  const cap = PERK_CAP[kind];
  return cap === undefined ? best : Math.min(cap, best);
}
/** Who gives a perk its current value (for the UI). */
export function perkSource(s: GameState, kind: PerkKind): CrewId | undefined {
  const v = perk(s, kind);
  if (!v) return undefined;
  return s.crew.find((id) => CREW[id]?.perks.some((p) => p.kind === kind && (p.minTrust === undefined || trust(s, id) >= p.minTrust)));
}

/** The way this captain's 여명호 is fitted out (berths at the start, small bonuses). */
export const shipFit = (s: GameState) => SHIP_FITS[s.hero] ?? SHIP_FITS.voyager;
/** Berths for crew: the ship's own plus the quarters upgrade. */
export const berths = (s: GameState) => shipFit(s).berths + upValue(s, 'quarters');
export const caps = (s: GameState) => ({
  fuel: upValue(s, 'tank') + (shipFit(s).tank ?? 0) + perk(s, 'tank'),
  food: 120 + 30 * s.up.quarters,
  hull: upValue(s, 'hull') + (shipFit(s).hull ?? 0),
  cargo: upValue(s, 'cargo') + (shipFit(s).cargo ?? 0) + perk(s, 'cargo'),
});
export const rank = (s: GameState) => [...RANKS].reverse().find((r) => s.fame >= r.fame)!;
/** The captain, one ration per three crew, and escort crews. */
export const foodPerDay = (s: GameState) => Math.max(1, Math.round(((HEROES[s.hero]?.noFood ? 0 : 1) + Math.ceil(s.crew.length / 3) + s.fleet.length) * (1 - perk(s, 'food')) * (faulty(s, 'life') ? 1.5 : 1)));

/** Where a travel event happens: the destination region and whether it is a deep-space jump. */
export interface TravelCtx { region: string; deep: boolean }

export function check(s: GameState, c?: Cond, ctx?: TravelCtx): boolean {
  if (!c) return true;
  if (c.hero && s.hero !== c.hero) return false;
  if (c.notHero && s.hero === c.notHero) return false;
  if (c.hired && !hired(s, c.hired)) return false;
  if (c.notHired && hired(s, c.notHired)) return false;
  if (c.region && (ctx?.region ?? regionOf(s.system)) !== c.region) return false;
  if (c.deep !== undefined && (ctx?.deep ?? false) !== c.deep) return false;
  if (c.flag && !has(s, c.flag)) return false;
  if (c.notFlag && has(s, c.notFlag)) return false;
  if (c.crew && !aboard(s, c.crew)) return false;
  if (c.notCrew && aboard(s, c.notCrew)) return false;
  if (c.affinity && (!aboard(s, c.affinity.id) || trust(s, c.affinity.id) < c.affinity.min)) return false;
  if (c.min) for (const [k, v] of Object.entries(c.min) as [ResourceId, number][]) if (s.res[k] < v) return false;
  if (c.system && s.system !== c.system) return false;
  if (c.visited && !s.visited.includes(c.visited)) return false;
  if (c.surveyed && !s.surveyed.includes(c.surveyed)) return false;
  if (c.done && !s.scenesDone.includes(c.done)) return false;
  if (c.fame !== undefined && s.fame < c.fame) return false;
  if (c.upgrade && s.up[c.upgrade.id] < c.upgrade.min) return false;
  if (c.cargo && s.cargo[c.cargo] < 1) return false;
  if (c.hold && cargoUsed(s) - contractUnits(s) < c.hold) return false;
  if (c.rep && ((c.rep.min !== undefined && (s.rep[c.rep.id] ?? 0) < c.rep.min) || (c.rep.max !== undefined && (s.rep[c.rep.id] ?? 0) > c.rep.max))) return false;
  return true;
}

const RES_NAME: Record<ResourceId, string> = { credits: '크레딧', fuel: '연료', food: '식량', hull: '선체' };
const sign = (n: number) => (n > 0 ? `+${n}` : `${n}`);

export function addLog(s: GameState, text: string): void {
  s.journal.push({ day: s.day, text });
}

export const contractUnits = (s: GameState) => s.contracts.reduce((a, c) => a + (c.kind === 'cargo' ? c.units ?? 0 : 0), 0);
export const cargoUsed = (s: GameState) => Object.values(s.cargo).reduce((a, b) => a + b, 0) + contractUnits(s);
export const cargoFree = (s: GameState) => caps(s).cargo - cargoUsed(s);

/** Applies an effect and returns short notices for the player. */
export function apply(s: GameState, e?: Effect): string[] {
  if (!e) return [];
  const out: string[] = [];
  if (e.upgrade) {
    for (const [k, v] of Object.entries(e.upgrade) as [UpgradeId, number][]) {
      if (s.up[k] < v) {
        s.up[k] = v;
        out.push(`${UPGRADES[k].name} → ${UPGRADES[k].levels[v].label}`);
      }
    }
  }
  if (e.res) {
    for (const [k, v] of Object.entries(e.res) as [ResourceId, number][]) {
      const before = s.res[k];
      const max = k === 'credits' ? Infinity : caps(s)[k];
      s.res[k] = Math.max(0, Math.min(max, before + v));
      const diff = s.res[k] - before;
      if (diff) out.push(`${RES_NAME[k]} ${sign(diff)}`);
    }
  }
  if (e.recruit && !aboard(s, e.recruit)) {
    s.reserve = s.reserve.filter((c) => c !== e.recruit);
    if (s.crew.length < berths(s)) {
      s.crew.push(e.recruit);
      out.push(`${CREW[e.recruit].name} 합류`);
    } else {
      s.reserve.push(e.recruit);
      out.push(`${CREW[e.recruit].name} 합류 (선실이 꽉 차 정거장에서 대기)`);
    }
  }
  if (e.leave && hired(s, e.leave)) {
    s.crew = s.crew.filter((c) => c !== e.leave);
    s.reserve = s.reserve.filter((c) => c !== e.leave);
    s.squad = s.squad.filter((c) => c !== e.leave);
    out.push(`${CREW[e.leave].name} 하선`);
  }
  if (e.affinity) {
    for (const [k, v] of Object.entries(e.affinity) as [CrewId, number][]) {
      if (!hired(s, k) || !v) continue;
      s.affinity[k] = Math.max(-5, Math.min(10, trust(s, k) + v));
      keepBond(s, k);
      out.push(`${CREW[k].name} 신뢰 ${v > 0 ? '▲' : '▼'}`);
    }
  }
  if (e.rep) {
    for (const [k, v] of Object.entries(e.rep) as [FactionId, number][]) {
      s.rep[k] = (s.rep[k] ?? 0) + v;
      out.push(`${FACTIONS[k].name} 평판 ${sign(v)}`);
    }
  }
  for (const f of e.set ?? []) if (!has(s, f)) s.flags.push(f);
  for (const f of e.unset ?? []) s.flags = s.flags.filter((x) => x !== f);
  if (e.discover && !s.discoveries.includes(e.discover)) {
    s.discoveries.push(e.discover);
    out.push(`기록: ${DISCOVERIES[e.discover].name}`);
  }
  if (e.cargo) {
    for (const [k, v] of Object.entries(e.cargo) as [GoodId, number][]) {
      const before = s.cargo[k];
      s.cargo[k] = Math.max(0, before + Math.min(v, cargoFree(s)));
      const diff = s.cargo[k] - before;
      if (diff) out.push(`${GOODS[k].name} ${sign(diff)}`);
    }
  }
  if (e.fame) {
    s.fame += e.fame;
    out.push(`명성 ${sign(e.fame)}`);
  }
  if (e.log) addLog(s, e.log);
  if (e.morale && s.crew.length) {
    for (const id of s.crew) {
      s.affinity[id] = Math.max(-5, Math.min(10, trust(s, id) + e.morale));
      keepBond(s, id);
    }
    out.push(`모두의 신뢰 ${e.morale > 0 ? '▲' : '▼'}`);
  }
  if (e.spill) out.push(...spillCargo(s, e.spill));
  if (e.fault && !faulty(s, e.fault)) {
    s.faults.push({ id: e.fault, day: s.day });
    out.push(`${FAULTS[e.fault].name}! ${FAULTS[e.fault].effect}`);
  }
  if (e.contract) out.push(...hurtContracts(s, e.contract));
  if (e.days) {
    passDays(s, e.days, out);
    out.push(`${e.days}일이 지났다`);
  }
  if (e.data) {
    s.dataUnsold += e.data;
    out.push(`탐사 자료 +${e.data}`);
  }
  if (e.endChapter) s.chapterEnded = true;
  return out;
}

/** Spend days: food is eaten, contracts may expire. `eat` < 1 while the crew hibernate. */
function passDays(s: GameState, days: number, out: string[], eat = 1): void {
  const before = s.day;
  s.day += days;
  s.wagesOwed += days * dailyWages(s);
  if (Math.floor(s.day / PAYDAY) > Math.floor(before / PAYDAY)) payWages(s, out);
  spoil(s, days, out);
  for (const f of [...s.faults]) {
    const heals = FAULTS[f.id].heals;
    if (heals && s.day - f.day >= heals) {
      s.faults = s.faults.filter((x) => x !== f);
      out.push(`${FAULTS[f.id].name}이(가) 가라앉았다`);
    }
  }
  // markets the captain pushed drift back to normal
  const fade = Math.pow(MARKET_FADE, days);
  for (const k of Object.keys(s.market)) {
    s.market[k] *= fade;
    if (Math.abs(s.market[k]) < 0.3) delete s.market[k];
  }
  const need = Math.ceil(days * foodPerDay(s) * eat);
  if (s.res.food >= need) s.res.food -= need;
  else {
    s.res.food = 0;
    if (perk(s, 'trust')) {
      addLog(s, '식량이 떨어져 굶주린 채 버텼다. 동료들이 서로를 다독이며 견뎠다.');
      out.push('식량 부족! (동료들이 서로를 다독였다)');
    } else {
      for (const id of s.crew) s.affinity[id] = Math.max(-5, trust(s, id) - 2);
      addLog(s, '식량이 떨어져 굶주린 채 버텼다. 승무원들의 신뢰가 떨어졌다.');
      out.push('식량 부족! 모두의 신뢰 ▼');
    }
  }
  for (const c of [...s.contracts]) {
    if (s.day > c.deadline) {
      s.contracts = s.contracts.filter((x) => x !== c);
      s.rep[c.faction] -= 1;
      addLog(s, `의뢰 기한을 넘겼다: ${c.title}`);
      out.push(`의뢰 실패: ${c.title}`);
    }
  }
}

// ───────────────────────────── time: hours at the station, wages, spoilage

/** Hours that station work takes. A day passes every 24 hours, with food and wages. */
export const HOURS = {
  tradeUnit: 0.25, // loading or unloading one unit of cargo
  supply: 1, // refuelling or buying rations
  repairPer: 20, // hull points mended per hour
  scene: 2, // a talk in the tavern or a piece of news
  contract: 1, // signing a contract
  data: 2, // haggling over survey data
  swap: 1, // moving a shipmate's things between ship and station
  shift: 8, // a shift of dock work
  fault: 4, // a breakdown mended by the station's hands
  quiz: 0.5, // answering someone's question about the stars
};

/** Spend hours at the station (or in the system). Every full day eats food and earns wages. */
export function spendHours(s: GameState, hours: number): string[] {
  const out: string[] = [];
  s.hour += hours;
  let days = 0;
  while (s.hour >= 24) {
    s.hour -= 24;
    days++;
  }
  if (days) {
    passDays(s, days, out);
    out.push(`${days}일이 지났다`);
  }
  return out;
}
export const clock = (s: GameState) => `${String(Math.floor(s.hour)).padStart(2, '0')}:${String(Math.round((s.hour % 1) * 60)).padStart(2, '0')}`;

// ───────────────────────────── calendar
// Ships keep Earth standard time (the Gregorian calendar, UTC). Voyage day 1 is 1 March 2341,
// leap year 40 (도약력: years since the first phase jump of 2301, see lore.ts).
export const START_DATE = Date.UTC(2341, 2, 1);
export const LEAP_EPOCH = 2301;
const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];
export interface CalendarDate { year: number; month: number; date: number; weekday: string; leap: number }
export function calendar(day: number): CalendarDate {
  const d = new Date(START_DATE + (day - 1) * 86_400_000);
  const year = d.getUTCFullYear();
  return { year, month: d.getUTCMonth() + 1, date: d.getUTCDate(), weekday: WEEKDAYS[d.getUTCDay()], leap: year - LEAP_EPOCH };
}
const pad = (n: number) => String(n).padStart(2, '0');
/** "2341.03.01" */
export const dateStamp = (day: number) => { const c = calendar(day); return `${c.year}.${pad(c.month)}.${pad(c.date)}`; };
/** "2341년 3월 1일" */
export const dateLabel = (day: number) => { const c = calendar(day); return `${c.year}년 ${c.month}월 ${c.date}일`; };

/** Crew wages are paid every week. */
export const PAYDAY = 7;
/** Daily wages: the four friends of chapter 1 take 1 (they sail for the Echo), other shipmates aboard 2, each escort crew 4. Shipmates waiting ashore are not paid. */
export const dailyWages = (s: GameState) => s.crew.reduce((a, id) => a + (CREW[id]?.core ? 1 : 2), 0) + s.fleet.length * 4;
export const nextPayday = (s: GameState) => (Math.floor(s.day / PAYDAY) + 1) * PAYDAY;

function payWages(s: GameState, out: string[]): void {
  const owed = Math.round(s.wagesOwed);
  if (!owed) return;
  if (s.res.credits >= owed) {
    s.res.credits -= owed;
    s.wagesOwed = 0;
    out.push(`급료일: 급료 -${owed}`);
    return;
  }
  const short = owed - s.res.credits;
  s.res.credits = 0;
  // what cannot be paid is written off, but the crew remember it
  s.wagesOwed = 0;
  if (perk(s, 'trust') || short * 2 < owed) {
    addLog(s, `급료를 ${short} 덜 주었다. ${perk(s, 'trust') ? '동료들이 서로를 다독이며 참아 주었다.' : '승무원들이 투덜댔지만 참아 주었다.'}`);
    out.push(`급료 체불 ${short} (이번엔 참아 준다)`);
  } else {
    for (const id of s.crew) s.affinity[id] = Math.max(-5, trust(s, id) - 1);
    addLog(s, `급료를 ${short} 덜 주었다. 승무원들의 신뢰가 떨어졌다.`);
    out.push(`급료 체불 ${short}! 모두의 신뢰 ▼`);
  }
}

/** Share of perishable cargo lost per day. */
export const SPOIL = 0.04;
function spoil(s: GameState, days: number, out: string[]): void {
  for (const g of GOOD_ORDER) {
    if (!GOODS[g].perishable || !s.cargo[g]) continue;
    const lost = Math.floor(s.cargo[g] * (1 - Math.pow(1 - SPOIL, days)));
    if (lost > 0) {
      s.cargo[g] -= lost;
      out.push(`${GOODS[g].name} ${lost}칸이 상했다`);
    }
  }
}

// ───────────────────────────── jumping between stars

export const jumpRange = (s: GameState) => upValue(s, 'drive') + perk(s, 'range');
/** How far the deep-space drive reaches in one jump (0 without one). */
export const deepRange = (s: GameState) => upValue(s, 'deep');
/** Share of the food eaten while the crew hibernate on a deep-space jump. */
export const HIBERNATE = 0.25;

/** Extra share of time a careful voyage takes. */
export const CARE = 0.4;
/** Jump days with a skewed compass and at the careful pace. */
const slowed = (s: GameState, days: number) => {
  const d = faulty(s, 'nav') ? Math.ceil(days * 1.3) : days;
  return s.care ? Math.ceil(d * (1 + CARE)) : d;
};
/** Jump fuel with a cracked coil or a leaking pipe, never past a full tank (a breakdown must not maroon the ship). */
const worn = (s: GameState, fuel: number) =>
  Math.max(fuel, Math.min(caps(s).fuel, Math.ceil(fuel * (faulty(s, 'drive') ? 1.2 : 1)) + (faulty(s, 'leak') ? 2 : 0)));

export interface JumpCost { ly: number; days: number; fuel: number; food: number; deep: boolean }

export function jumpCost(s: GameState, to: string, from = s.system): JumpCost {
  const ly = lightYears(from, to);
  // inside the 41 ly zone ships use the ordinary drive; the deep drive is for leaving or crossing the deep sky
  const inZone = regionOf(from) === 'local' && regionOf(to) === 'local';
  if (ly <= jumpRange(s) || !deepRange(s) || inZone) {
    const days = slowed(s, Math.max(1, Math.round(ly * 0.8)));
    const fuel = worn(s, Math.ceil(ly * 1.2 * (1 - perk(s, 'fuel'))));
    return { ly, days, fuel, food: days * foodPerDay(s), deep: false };
  }
  // deep-space jump: fuel grows with the logarithm of the distance, time with its square root
  const cut = 1 - perk(s, 'deep');
  const days = slowed(s, Math.max(3, Math.round((4 + Math.sqrt(ly) * 0.45) * cut)));
  const fuel = worn(s, Math.max(8, Math.round((10 + 9 * Math.log10(ly)) * cut * (1 - perk(s, 'fuel') / 2))));
  return { ly, days, fuel, food: Math.ceil(days * foodPerDay(s) * HIBERNATE), deep: true };
}

const lyText = (ly: number) => (ly >= 100 ? Math.round(ly).toLocaleString('ko-KR') : ly.toFixed(1));

export function canJump(s: GameState, to: string): { ok: boolean; reason?: string } {
  if (to === s.system) return { ok: false, reason: '이미 이 항성계에 있다.' };
  const c = jumpCost(s, to);
  if (!c.deep && c.ly > jumpRange(s)) {
    return {
      ok: false,
      reason: deepRange(s)
        ? `도약 거리 밖이다. (${lyText(c.ly)}광년, 심우주 엔진 한계 ${lyText(deepRange(s))}광년)`
        : `도약 거리 밖이다. (${lyText(c.ly)}광년, 엔진 한계 ${jumpRange(s)}광년${c.ly > 41 ? ' · 심우주 도약 엔진이 필요하다' : ''})`,
    };
  }
  if (c.deep && to === 'trappist1' && !s.chapterEnded) return { ok: false, reason: '트라피스트-1을 감싼 공명장이 심우주 도약을 튕겨 낸다. 위상 도약 엔진으로 다가가야 한다.' };
  if (c.deep && c.ly > deepRange(s)) return { ok: false, reason: `심우주 도약 거리 밖이다. (${lyText(c.ly)}광년, 엔진 한계 ${lyText(deepRange(s))}광년)` };
  if (s.res.fuel < c.fuel) return { ok: false, reason: `연료가 부족하다. (필요 ${c.fuel})` };
  return { ok: true };
}

/** Within one jump of the drives fitted, fuel aside. */
export function inRange(s: GameState, to: string, from = s.system): boolean {
  if (to === from) return false;
  const c = jumpCost(s, to, from);
  if (c.deep && to === 'trappist1' && !s.chapterEnded) return false;
  return c.ly <= (c.deep ? deepRange(s) : jumpRange(s));
}
export const reachable = (s: GameState) => SYSTEMS.filter((x) => inRange(s, x.id)).map((x) => x.id);

/** Pays and performs a jump. Returns notices. */
export function jump(s: GameState, to: string, rnd = Math.random): string[] {
  const c = jumpCost(s, to);
  const out: string[] = [];
  s.res.fuel -= c.fuel;
  count(s, 'ly', Math.round(c.ly * 10) / 10);
  passDays(s, c.days, out, c.deep ? HIBERNATE : 1);
  sailTo(s, to);
  s.body = null;
  if (!s.visited.includes(to)) {
    s.visited.push(to);
    const fame = c.deep ? 4 : 2;
    s.fame += fame;
    out.push(`첫 방문: ${SYSTEM_BY_ID[to].name} · 명성 +${fame}`);
    addLog(s, `${SYSTEM_BY_ID[to].name}에 처음 도착했다. (${lyText(c.ly)}광년 ${c.deep ? '심우주 ' : ''}도약)`);
  }
  const mend = perk(s, 'mend');
  if (mend && s.res.hull < caps(s).hull) {
    const before = s.res.hull;
    s.res.hull = Math.min(caps(s).hull, s.res.hull + mend);
    out.push(`도약 중 수리: 선체 +${s.res.hull - before}`);
  }
  if (SYSTEM_BY_ID[to].flare && rnd() < 0.45) {
    const dmg = Math.round((6 + rnd() * 8) * (s.up.hull ? 0.6 : 1) * (1 - perk(s, 'flare')));
    if (dmg > 0) {
      s.res.hull = Math.max(0, s.res.hull - dmg);
      out.push(`항성 플레어! 선체 -${dmg}`, ...joltCargo(s, dmg));
    } else out.push('항성 플레어를 미리 읽고 피했다.');
  }
  return out;
}

// ───────────────────────────── inside a system

export function moveTo(s: GameState, body: string): string[] {
  const out: string[] = [];
  if (s.body === body) return out;
  passDays(s, 1, out);
  s.body = body;
  if (BODY_BY_ID[body].station) {
    s.lastStation = body;
    out.push(...completeDeliveries(s, body));
  }
  return out;
}

export const surveyDays = (s: GameState, b: Body) => Math.max(1, b.surveyDays - (s.up.sensor > 0 ? 1 : 0) - perk(s, 'surveyDays'));
export const surveyValue = (s: GameState, b: Body) => Math.round(b.value * upValue(s, 'sensor') * (1 + perk(s, 'survey')) * (faulty(s, 'sensor') ? 0.75 : 1));

export function survey(s: GameState, bodyId: string): string[] {
  const body = BODY_BY_ID[bodyId];
  const out: string[] = [];
  if (s.surveyed.includes(bodyId)) return out;
  passDays(s, surveyDays(s, body), out);
  s.body = bodyId;
  s.surveyed.push(bodyId);
  const v = surveyValue(s, body);
  s.dataUnsold += v;
  const fame = Math.max(1, Math.round(body.value / 60)) + perk(s, 'fame');
  s.fame += fame;
  out.push(`탐사 자료 +${v}`, `명성 +${fame}`);
  addLog(s, `${body.name} 탐사를 마쳤다.`);
  for (const c of [...s.contracts]) {
    if (c.kind === 'survey' && c.body === bodyId) {
      s.contracts = s.contracts.filter((x) => x !== c);
      out.push(...payContract(s, c));
    }
  }
  return out;
}

export const skimDays = (b: Body) => (b.skim === 'gas' ? 2 : 3);
export const skimAmount = (s: GameState, b: Body) => Math.round((b.skim === 'gas' ? 16 : 10) * (1 + perk(s, 'skim')));

export function skim(s: GameState, bodyId: string, rnd = Math.random): string[] {
  const body = BODY_BY_ID[bodyId];
  const out: string[] = [];
  if (!body.skim) return out;
  passDays(s, skimDays(body), out);
  s.body = bodyId;
  const before = s.res.fuel;
  s.res.fuel = Math.min(caps(s).fuel, s.res.fuel + skimAmount(s, body));
  count(s, 'skim', s.res.fuel - before);
  out.push(`연료 +${s.res.fuel - before}`);
  if (body.skim === 'gas' && s.up.hull === 0 && rnd() < 0.25) {
    s.res.hull = Math.max(0, s.res.hull - 5);
    out.push('대기 마찰로 선체 -5');
  }
  return out;
}

/** True when the ship cannot leave and cannot harvest or buy fuel here. */
export function isStranded(s: GameState): boolean {
  const sys = SYSTEM_BY_ID[s.system];
  if (sys.bodies.some((b) => b.skim || b.station)) return false;
  return reachable(s).every((id) => s.res.fuel < jumpCost(s, id).fuel);
}

export function rescue(s: GameState): void {
  sailTo(s, SYSTEM_OF[s.lastStation]);
  s.body = s.lastStation;
  s.res.credits = Math.floor(s.res.credits * 0.7);
  s.res.hull = Math.max(s.res.hull, Math.round(caps(s).hull * 0.4));
  s.res.fuel = Math.max(s.res.fuel, 15);
  s.res.food = Math.max(s.res.food, 20);
  s.faults = []; // the towing crew patch what they can
  s.day += 8;
  if (!perk(s, 'trust')) for (const id of s.crew) s.affinity[id] = Math.max(-5, trust(s, id) - 1);
  addLog(s, `조난 끝에 화물선에 예인되어 ${BODY_BY_ID[s.lastStation].station!.name}(으)로 돌아왔다. 예인비로 크레딧 30%를 잃었다.`);
}

// ───────────────────────────── market

function hash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return ((h >>> 0) % 10000) / 10000;
}

/** Price multiplier for a good at a station, or undefined if it is not traded there. */
export function baseMult(station: string, good: GoodId): number | undefined {
  const mk = MARKETS[station];
  return mk?.exports[good] ?? mk?.imports[good] ?? GOODS[good].econ[BODY_BY_ID[station].station!.economy];
}
export const exportsOf = (station: string) => Object.keys(MARKETS[station]?.exports ?? {}) as GoodId[];
export const importsOf = (station: string) => Object.keys(MARKETS[station]?.imports ?? {}) as GoodId[];

/** Prices drift, and market news (a shortage or a glut) lasts, for one period of this many days. */
export const MARKET_PERIOD = 12;
/** Price change per unit the captain buys (+) or sells (−) at one station. */
export const PRESSURE = 0.04;
/** Share of that pressure left after each day. */
export const MARKET_FADE = 0.85;

export interface MarketNews { station: string; good: GoodId; mult: number; until: number; kind: 'shortage' | 'glut' }

/** This period's market news at a station, if any: a shortage of something it imports or a glut of something it makes. */
export function marketNews(station: string, day: number): MarketNews | undefined {
  const period = Math.floor(day / MARKET_PERIOD);
  const roll = hash(`${station}:news:${period}`);
  if (roll > 0.4) return undefined;
  const shortage = roll < 0.25;
  const pool = shortage ? importsOf(station) : exportsOf(station);
  if (!pool.length) return undefined;
  const good = pool[Math.floor(hash(`${station}:pick:${period}`) * pool.length)];
  return { station, good, mult: shortage ? 1.6 : 0.65, until: (period + 1) * MARKET_PERIOD - 1, kind: shortage ? 'shortage' : 'glut' };
}
export const newsText = (n: MarketNews) =>
  `${BODY_BY_ID[n.station].station!.name}: ${GOODS[n.good].name} ${n.kind === 'shortage' ? '품귀, 값이 뛰었다' : '과잉, 값이 떨어졌다'} (${n.until}일째까지)`;

/** Market news at other stations within `ly` light years (deep-space stations: in the same region). */
export function marketRumours(s: GameState, station: string, ly = 14): MarketNews[] {
  const here = SYSTEM_OF[station];
  const far = regionOf(here) !== 'local';
  return STATIONS.filter((x) => x !== station && (far ? regionOf(SYSTEM_OF[x]) === regionOf(here) || lightYears(here, SYSTEM_OF[x]) <= 2500 : regionOf(SYSTEM_OF[x]) === 'local' && lightYears(here, SYSTEM_OF[x]) <= ly))
    .map((x) => marketNews(x, s.day))
    .filter((n): n is MarketNews => !!n)
    .sort((a, b) => lightYears(here, SYSTEM_OF[a.station]) - lightYears(here, SYSTEM_OF[b.station]));
}

const pressureMult = (s: GameState | undefined, station: string, good: GoodId) =>
  Math.min(1.8, Math.max(0.55, 1 + PRESSURE * (s?.market[`${station}:${good}`] ?? 0)));

/**
 * Station buy price for a good, or undefined if not traded. Drifts every period, jumps with market news,
 * and climbs as the captain buys (falls as they sell). `edge` is a trader's discount.
 */
export function price(s: GameState | undefined, station: string, good: GoodId, edge = 0, day = s?.day ?? 1): number | undefined {
  const m = baseMult(station, good);
  if (m === undefined) return undefined;
  const drift = 0.8 + hash(`${station}:${good}:${Math.floor(day / MARKET_PERIOD)}`) * 0.4;
  const news = marketNews(station, day);
  const ev = news?.good === good ? news.mult : 1;
  return Math.max(1, Math.round(GOODS[good].base * m * drift * ev * pressureMult(s, station, good) * (1 - edge)));
}
export function sellPrice(s: GameState | undefined, station: string, good: GoodId, edge = 0, day = s?.day ?? 1): number | undefined {
  const p = price(s, station, good, 0, day);
  return p === undefined ? undefined : Math.round(p * 0.85 * (1 + edge));
}
export const canBuyGood = (good: GoodId) => good !== 'relic';
/** Specialties are on sale only where they are made; everyday goods wherever they are traded. */
/** A camp (tier 1, data/civ) only sells what it makes, plus water and food. */
const BARTER_COMMON = new Set<GoodId>(['water', 'produce']);
export const forSale = (station: string, good: GoodId) =>
  canBuyGood(good) && baseMult(station, good) !== undefined &&
  (MARKETS[station]?.exports[good] !== undefined || (COMMON.has(good) && (tierOf(station).market !== 'barter' || BARTER_COMMON.has(good))));

/** Buy (n > 0) or sell (n < 0) cargo one unit at a time; each unit moves the price and takes a quarter hour. */
export function trade(s: GameState, station: string, good: GoodId, n: number): string[] {
  const edge = perk(s, 'trade');
  let done = 0, money = 0;
  for (let i = 0; i < Math.abs(n); i++) {
    if (n > 0) {
      const p = price(s, station, good, edge);
      if (p === undefined || !forSale(station, good) || s.res.credits < p || cargoFree(s) < 1) break;
      s.res.credits -= p;
      s.basis[good] = ((s.basis[good] ?? 0) * s.cargo[good] + p) / (s.cargo[good] + 1);
      s.cargo[good]++;
      money -= p;
      s.market[`${station}:${good}`] = (s.market[`${station}:${good}`] ?? 0) + 1;
    } else {
      const p = sellPrice(s, station, good, edge);
      if (p === undefined || s.cargo[good] < 1) break;
      s.res.credits += p;
      // the ledger counts what was gained over what was paid (finds and gifts cost nothing)
      const gain = p - (s.basis[good] ?? 0);
      if (gain > 0) { count(s, 'profit', Math.round(gain)); count(s, 'haul'); }
      s.cargo[good]--;
      if (!s.cargo[good]) delete s.basis[good];
      money += p;
      s.market[`${station}:${good}`] = (s.market[`${station}:${good}`] ?? 0) - 1;
    }
    done++;
  }
  if (!done) return [n > 0 ? (cargoFree(s) < 1 ? '화물칸이 꽉 찼다' : '크레딧이 부족하다') : '팔 물건이 없다'];
  const out = [`${GOODS[good].name} ${n > 0 ? '+' : '-'}${done} (${money > 0 ? '+' : ''}${money})`];
  out.push(...spendHours(s, done * HOURS.tradeUnit));
  return out;
}

/** Repair price per hull point. */
export const repairPrice = (s: GameState, station = s.body ?? s.lastStation) =>
  Math.max(1, Math.round(PRICES.repair * tierOf(station).supply * (1 - perk(s, 'repair')) * 10) / 10);
/** Fuel or food at this port: dear at a frontier camp, cheap at a capital (data/civ). */
export const supplyPrice = (station: string, kind: 'fuel' | 'food') => Math.max(1, Math.round(PRICES[kind] * tierOf(station).supply));

/** The level the shipyard would install next. The resonance blueprint skips straight to the top drive. */
export function nextLevel(s: GameState, id: UpgradeId): number {
  if (id === 'drive' && has(s, 'resonance_blueprint') && s.up.drive < 4) return 4;
  return s.up[id] + 1;
}

/** Days in dock to fit the next level of an upgrade. */
export const installDays = (s: GameState, id: UpgradeId) => Math.min(4, Math.max(1, nextLevel(s, id) - (id === 'drive' && nextLevel(s, id) === 4 ? 1 : 0)));

export function upgradePrice(s: GameState, id: UpgradeId): number | undefined {
  const next = UPGRADES[id].levels[nextLevel(s, id)];
  if (!next) return undefined;
  return Math.round(next.price * (1 - perk(s, 'shipyard')));
}

export function upgradeBlock(s: GameState, station: string, id: UpgradeId): string | undefined {
  const st = BODY_BY_ID[station].station!;
  const lvl = nextLevel(s, id);
  if (!UPGRADES[id].levels[lvl]) return '최고 단계';
  const tier = st.shipyardTier ?? 0;
  if (id === 'drive' && lvl === 4) {
    if (!has(s, 'resonance_blueprint')) return '설계도가 필요하다';
    if (tier < 3) return '이 조선소로는 설치할 수 없다';
    return undefined;
  }
  if (id === 'deep') {
    const far = regionOf(SYSTEM_OF[station]) !== 'local';
    if (lvl === 1) return tier >= 3 || (far && tier >= 2) ? undefined : 'Mk3 이상을 다루는 고급 조선소에서만 판다';
    if (!far) return '41광년 바깥 개척 조선소에서만 판다';
    if (lvl === 2) return tier >= 2 ? undefined : '이 조선소에선 팔지 않는다';
    if (!has(s, 'galactic_chart')) return '은하 성도가 필요하다';
    return tier >= 3 ? undefined : '대형 조선소(등급 3)에서만 설치할 수 있다';
  }
  if (lvl > tier) return '이 조선소에선 팔지 않는다';
  return undefined;
}

export function buyUpgrade(s: GameState, station: string, id: UpgradeId): string | undefined {
  const block = upgradeBlock(s, station, id);
  if (block) return block;
  const p = upgradePrice(s, id)!;
  if (s.res.credits < p) return '크레딧이 부족하다';
  s.res.credits -= p;
  const days = installDays(s, id);
  s.up[id] = nextLevel(s, id);
  passDays(s, days, []);
  if (id === 'hull') s.res.hull = Math.min(caps(s).hull, s.res.hull + 40);
  addLog(s, `${UPGRADES[id].name}을(를) ${UPGRADES[id].levels[s.up[id]].label}(으)로 개조했다.`);
  return undefined;
}

// ───────────────────────────── contracts

function rng(seed: number) {
  return () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
}

/**
 * Contracts are the captain's living. The pay grows with the trouble: plain deliveries least,
 * then surveys off the lanes, then escorts and bounties, which mean a battle. Whatever pays above
 * PLAIN_MAX comes with a catch (data/hazards TRAITS), and a catch raises the pay (DANGER_PAY).
 */
export function contractBoard(s: GameState, station: string): Contract[] {
  const b = s.board[station];
  if (b && s.day - b.day < 15) return b.list;
  const r = rng(Math.floor(hash(`${station}:${s.day}:${s.seq}`) * 2147483646) + 1);
  const st = BODY_BY_ID[station].station!;
  const here = SYSTEM_OF[station];
  const list: Contract[] = [];
  // the 41 ly zone trades within 13 ly; deep-space stations within a deep jump (up to 2,500 ly) outside the zone
  const far = regionOf(here) !== 'local';
  const near = (sys: string, max = 13) =>
    far ? regionOf(sys) !== 'local' && lightYears(here, sys) <= Math.min(deepRange(s) || 1500, 2500) : regionOf(sys) === 'local' && lightYears(here, sys) <= max;
  /** Distance as contracts pay for it: deep-space distances count by their square root. */
  const pay = (sys: string) => {
    const ly = lightYears(here, sys);
    return far ? 6 + Math.sqrt(ly) * 0.35 : ly;
  };
  const others = STATIONS.filter((x) => x !== station && near(SYSTEM_OF[x]));
  const abroad = others.filter((x) => SYSTEM_OF[x] !== here); // a convoy that never jumps needs no escort
  const targets = Object.values(BODY_BY_ID).filter(
    (x) => !x.station && !s.surveyed.includes(x.id) && SYSTEM_OF[x.id] !== 'trappist1' && SYSTEM_OF[x.id] !== 'sgra' && near(SYSTEM_OF[x.id]),
  );
  const hideouts = SYSTEMS.filter((x) => x.id !== here && x.id !== 'trappist1' && x.id !== 'sol' && x.id !== 'sgra' && !x.bodies.some((b) => b.station) && near(x.id, 12)).map((x) => x.id);
  /** Danger, catch, pay and deadline of a job: the further and better paid, the likelier it is dangerous. */
  const graded = (kind: Contract['kind'], base: number, days: number, away = true) => {
    const fights = kind === 'escort' || kind === 'bounty';
    const score = r() + base / 2600;
    let danger: 1 | 2 | 3 = score > 1.15 ? 3 : score > 0.7 ? 2 : 1;
    if (base >= PLAIN_MAX && danger === 1) danger = 2;
    if (fights) danger = score > 1.05 ? 3 : 2; // a battle is danger enough
    if (!away) danger = 1; // no jump, no trouble
    const pool = (Object.keys(TRAITS) as TraitId[]).filter((t) => TRAITS[t].kind === kind && TRAITS[t].danger === danger);
    const trait = pool.length ? pool[Math.floor(r() * pool.length)] : undefined;
    const more = fights ? (trait ? 1.2 : 1) : DANGER_PAY[danger];
    return { danger, trait, reward: Math.round(base * more), deadline: s.day + Math.round(days * ((trait && TRAITS[trait].haste) || 1)) };
  };
  for (let i = 0; i < 3; i++) {
    const roll = r();
    const id = `c${s.seq++}`;
    if (roll < 0.4 && others.length) {
      const to = others[Math.floor(r() * others.length)];
      const ly = pay(SYSTEM_OF[to]);
      const units = 3 + Math.floor(r() * 6);
      list.push({
        id, kind: 'cargo', from: station, to, units, faction: st.faction,
        title: `화물 ${units}칸 → ${BODY_BY_ID[to].station!.name}`,
        ...graded('cargo', 70 + ly * 70 + units * 30, 14 + ly * 3, SYSTEM_OF[to] !== here),
      });
    } else if (roll < 0.6 && others.length) {
      const to = others[Math.floor(r() * others.length)];
      const ly = pay(SYSTEM_OF[to]);
      list.push({
        id, kind: 'passenger', from: station, to, faction: st.faction,
        title: `승객 수송 → ${BODY_BY_ID[to].station!.name}`,
        ...graded('passenger', 80 + ly * 85, 12 + ly * 2.5, SYSTEM_OF[to] !== here),
      });
    } else if (roll < 0.7 && abroad.length) {
      const to = abroad[Math.floor(r() * abroad.length)];
      const ly = pay(SYSTEM_OF[to]);
      list.push({
        id, kind: 'escort', from: station, to, faction: st.faction,
        title: `호송: 화물선 → ${BODY_BY_ID[to].station!.name}`,
        ...graded('escort', 300 + ly * 110 + s.fame * 4, 12 + ly * 2.5),
      });
    } else if (roll > (STYLES[s.hero]?.meters.includes('wins') ? 0.7 : 0.86) && hideouts.length) {
      const sys = hideouts[Math.floor(r() * hideouts.length)];
      const ly = pay(sys);
      const name = BOUNTY_NAMES[Math.floor(r() * BOUNTY_NAMES.length)];
      list.push({
        id, kind: 'bounty', from: station, system: sys, faction: st.faction,
        title: `현상금: 해적 두목 「${name}」 (${SYSTEM_BY_ID[sys].name})`,
        ...graded('bounty', 480 + ly * 70 + s.fame * 5, 25 + ly * 3),
      });
    } else if (targets.length) {
      const t = targets[Math.floor(r() * targets.length)];
      const ly = pay(SYSTEM_OF[t.id]);
      list.push({
        id, kind: 'survey', from: station, body: t.id, faction: st.faction,
        title: `탐사 의뢰: ${t.name} (${SYSTEM_BY_ID[SYSTEM_OF[t.id]].name})`,
        ...graded('survey', t.value * 1.8 + ly * 60, 25 + ly * 3, SYSTEM_OF[t.id] !== here),
      });
    }
  }
  s.board[station] = { day: s.day, list };
  return list;
}

const BOUNTY_NAMES = ['붉은 송곳니', '검은 갈매기', '외눈 하탄', '녹슨 닻', '유령 바란', '쇳소리 무겸', '늪의 오르카'];

/** An escort contract whose convoy gets ambushed on this jump (once per contract; surely by the destination). */
export function convoyAmbush(s: GameState, rnd = Math.random): Contract | undefined {
  const c = s.contracts.find((x) => x.kind === 'escort' && !x.ambushed);
  if (!c) return undefined;
  return SYSTEM_OF[c.to!] === s.system || rnd() < 0.45 ? c : undefined;
}

export function convoyLost(s: GameState, c: Contract): string[] {
  s.contracts = s.contracts.filter((x) => x !== c);
  s.rep[c.faction] -= 1;
  addLog(s, `호송 실패: ${c.title}`);
  return [`의뢰 실패: ${c.title}`, `${FACTIONS[c.faction].name} 평판 -1`];
}

/** A bounty contract whose hideout is in the current system. */
export const bountyHere = (s: GameState) => s.contracts.find((c) => c.kind === 'bounty' && c.system === s.system);

export function completeBounty(s: GameState, c: Contract): string[] {
  s.contracts = s.contracts.filter((x) => x !== c);
  return payContract(s, c);
}

export function acceptContract(s: GameState, station: string, id: string): string | undefined {
  const board = s.board[station];
  const c = board?.list.find((x) => x.id === id);
  if (!c) return '의뢰를 찾을 수 없다';
  if (s.contracts.length >= 5) return '동시에 맡을 수 있는 의뢰는 5개까지다';
  if (c.kind === 'cargo' && cargoFree(s) < (c.units ?? 0)) return '화물칸이 부족하다';
  board.list = board.list.filter((x) => x !== c);
  s.contracts.push(c);
  spendHours(s, HOURS.contract);
  addLog(s, `의뢰를 맡았다: ${c.title} (기한 ${c.deadline}일째, 보수 ${c.reward})`);
  return undefined;
}

function payContract(s: GameState, c: Contract): string[] {
  const reward = Math.round(c.reward * (1 + Math.max(0, s.rep[c.faction] ?? 0) * 0.03 + perk(s, 'contract')) * intactOf(c) / 100);
  const fame = dangerOf(c);
  s.res.credits += reward;
  s.rep[c.faction] += 1;
  s.fame += fame;
  count(s, 'contracts');
  addLog(s, `의뢰 완료: ${c.title} (+${reward})`);
  return [`의뢰 완료 +${reward}`, `${FACTIONS[c.faction].name} 평판 +1`, `명성 +${fame}`];
}

function completeDeliveries(s: GameState, station: string): string[] {
  const out: string[] = [];
  for (const c of [...s.contracts]) {
    if ((c.kind === 'cargo' || c.kind === 'passenger' || c.kind === 'escort') && c.to === station) {
      s.contracts = s.contracts.filter((x) => x !== c);
      out.push(...payContract(s, c));
    }
  }
  return out;
}

/** Academies pay full value; a data broker at any other station pays 60%. */
export const BROKER_RATE = 0.6;
export const brokerRate = (s: GameState) => Math.min(0.95, BROKER_RATE + perk(s, 'broker'));
export function sellData(s: GameState, broker = false): number {
  const v = Math.round(s.dataUnsold * (broker ? brokerRate(s) : 1));
  if (!v) return 0;
  s.res.credits += v;
  if (!broker) s.rep.mars += Math.max(1, Math.floor(v / 300));
  s.dataUnsold = 0;
  count(s, 'data', v);
  spendHours(s, HOURS.data);
  addLog(s, broker ? `자료 중개상에게 탐사 자료를 넘기고 ${v} 크레딧을 받았다.` : `학회에 탐사 자료를 넘기고 ${v} 크레딧을 받았다.`);
  return v;
}

/**
 * Dock work: pocket money between voyages, never a living. A port's shifts run out, and new ones pile up
 * only while the ship is away among other stars (one per `regen` days), so nobody gets rich by staying put.
 */
export const ODD_JOB = { regen: 6, pay: 40 };
/** A day's errand for a captain with nothing left to sell: enough for the fuel to sail out, open only while under `below` credits. */
export const ERRAND = { below: 120, pay: 45, hours: 24 };
/** Shifts of dock work open now at a station. */
export function jobsLeft(s: GameState, station: string): number {
  const j = s.jobs[station];
  const max = jobsMax(s, station);
  if (!j) return max;
  const away = SYSTEM_OF[station] === s.system ? 0 : Math.floor((s.day - j.day) / ODD_JOB.regen);
  return Math.min(max, j.left + away);
}
/** Dock shifts a port can offer at most: few at a camp, more at a capital (data/civ). */
export const jobsMax = (s: GameState, station: string) => tierOf(station).shifts + perk(s, 'labor');
export function jobPay(s: GameState, station: string): number {
  const eco = BODY_BY_ID[station].station!.economy;
  return Math.round(ODD_JOB.pay * (eco === 'mining' || eco === 'frontier' ? 1.25 : 1) * tierOf(station).pay * (perk(s, 'labor') ? 1.2 : 1));
}
/** Moves the ship to another star. Ports left behind start gathering dock work; those ahead stop at what they have. */
function sailTo(s: GameState, to: string): void {
  if (to === s.system) return;
  for (const [station, j] of Object.entries(s.jobs)) {
    if (SYSTEM_OF[station] === to) s.jobs[station] = { left: jobsLeft(s, station), day: s.day };
    else if (SYSTEM_OF[station] === s.system) j.day = s.day;
  }
  s.system = to;
}
/** Out of shifts, money and anything this port would buy. */
export const errandOpen = (s: GameState, station: string) =>
  jobsLeft(s, station) < 1 && s.res.credits < ERRAND.below && !s.dataUnsold && !GOOD_ORDER.some((g) => s.cargo[g] > 0 && sellPrice(s, station, g) !== undefined);
/** A shift of dock work, or an errand when the captain is broke. Nothing happens when the port has neither. */
export function oddJob(s: GameState, station = s.body ?? s.lastStation): string[] {
  const left = jobsLeft(s, station);
  if (left < 1) {
    if (!errandOpen(s, station)) return ['남은 일감이 없다'];
    s.res.credits += ERRAND.pay;
    return [`크레딧 +${ERRAND.pay}`, ...spendHours(s, ERRAND.hours)];
  }
  const pay = jobPay(s, station);
  s.res.credits += pay;
  count(s, 'shifts');
  s.jobs[station] = { left: left - 1, day: s.day };
  return [`크레딧 +${pay}`, `${HOURS.shift}시간 일했다`, ...spendHours(s, HOURS.shift)];
}

// ───────────────────────────── scene selection

const isOnce = (sc: Scene) => sc.once ?? !['travel', 'hazard', 'contract'].includes(sc.trigger);
export const sceneAvailable = (s: GameState, sc: Scene, ctx?: TravelCtx) =>
  !(isOnce(sc) && s.scenesDone.includes(sc.id)) && check(s, sc.cond, ctx) && !heldBack(s, sc.id);
const byPriority = (a: Scene, b: Scene) => (b.priority ?? 0) - (a.priority ?? 0);

export const arrivalScenes = (s: GameState) =>
  ALL_SCENES.filter((sc) => sc.trigger === 'arrive' && sc.at === s.system && sceneAvailable(s, sc)).sort(byPriority);

export const dockAutoScenes = (s: GameState) =>
  ALL_SCENES.filter((sc) => sc.trigger === 'dock' && sc.at === s.body && (sc.priority ?? 0) >= 50 && sceneAvailable(s, sc)).sort(byPriority);

export const dockNews = (s: GameState) =>
  ALL_SCENES.filter((sc) => sc.trigger === 'dock' && !sc.recruit && sc.at === s.body && (sc.priority ?? 0) < 50 && sceneAvailable(s, sc)).sort(byPriority);

/** Shipmates who can be met at this station's tavern (joined ones excluded). */
export const tavernScenes = (s: GameState) =>
  ALL_SCENES.filter((sc) => sc.trigger === 'dock' && sc.recruit && sc.at === s.body && sceneAvailable(s, sc));

export const surveyScenes = (s: GameState, body: string) =>
  ALL_SCENES.filter((sc) => sc.trigger === 'survey' && sc.at === body && sceneAvailable(s, sc)).sort(byPriority);

// ───────────────────────────── special places (data/places)

/** Places on the charts of this system: hidden ones show once their rumour is heard. */
export const placesIn = (s: GameState, system: string): Place[] =>
  PLACES.filter((p) => SYSTEM_OF[p.body] === system && check(s, p.cond));

/** Someone waiting at the place: the once scene a visit would play now. */
export const placeStory = (s: GameState, id: string): Scene | undefined =>
  ALL_SCENES.filter((sc) => sc.trigger === 'visit' && sc.at === id && isOnce(sc) && sceneAvailable(s, sc)).sort(byPriority)[0];

/** What happens on a visit: whoever waits there first, else now and then a small event of the place. */
export function placeEvent(s: GameState, id: string, rnd = Math.random): Scene | undefined {
  const story = placeStory(s, id);
  if (story) return story;
  const pool = ALL_SCENES.filter((sc) => sc.trigger === 'visit' && sc.at === id && !isOnce(sc) && sceneAvailable(s, sc));
  if (!pool.length || rnd() > 0.6) return undefined;
  const total = pool.reduce((a, sc) => a + (sc.weight ?? 1), 0);
  let r = rnd() * total;
  for (const sc of pool) {
    r -= sc.weight ?? 1;
    if (r <= 0) return sc;
  }
  return pool[pool.length - 1];
}

/** Go to the place (moving to its body first) and spend the hours of the visit. */
export function visitPlace(s: GameState, id: string): string[] {
  const p = PLACE_BY_ID[id];
  const out = moveTo(s, p.body);
  out.push(...spendHours(s, p.hours), `${p.hours}시간 머물렀다`);
  if (!has(s, `seen:${id}`)) {
    s.flags.push(`seen:${id}`);
    s.fame += 1;
    out.push('명성 +1');
    addLog(s, `${BODY_BY_ID[p.body].name.split(' · ')[0]}의 ${p.name}에 처음 들렀다.`);
  }
  return out;
}

/** Bodies where a story still waits (Noa's perk). She senses it, so scene conditions are ignored. */
export const storyBodies = (s: GameState) =>
  new Set(ALL_SCENES.filter((sc) => sc.trigger === 'survey' && sc.at && !s.scenesDone.includes(sc.id)).map((sc) => sc.at!));

export function crewTalk(s: GameState, id: CrewId): Scene | undefined {
  if (!aboard(s, id)) return undefined;
  return ALL_SCENES.find((sc) => sc.trigger === 'crew' && sc.crew === id && sceneAvailable(s, sc));
}

/**
 * A random event for the jump to `to`. Deep-space jumps draw from deep events only; the events of the
 * 41 ly zone (pirates, the Union…) happen on ordinary jumps there, and region events where they belong.
 */
export function pickTravelEvent(s: GameState, rnd = Math.random, to?: string): Scene | undefined {
  const deep = to ? jumpCost(s, to).deep : false;
  const ctx: TravelCtx = { region: to ? regionOf(to) : regionOf(s.system), deep };
  const pool = ALL_SCENES.filter(
    (sc) => sc.trigger === 'travel' && (deep ? sc.cond?.deep === true : sc.cond?.region !== undefined || ctx.region === 'local') && sceneAvailable(s, sc, ctx),
  );
  const forced = pool.filter((sc) => (sc.priority ?? 0) > 0).sort(byPriority)[0];
  if (forced) return forced;
  if (rnd() > 0.45) return undefined;
  const total = pool.reduce((a, sc) => a + (sc.weight ?? 1), 0);
  let r = rnd() * total;
  for (const sc of pool) {
    r -= sc.weight ?? 1;
    if (r <= 0) return sc;
  }
  return pool[pool.length - 1];
}

// ───────────────────────────── hardships of the road (data/hazards)

/** Is this breakdown still aboard? */
export const faulty = (s: GameState, id: FaultId) => s.faults.some((f) => f.id === id);

function spillCargo(s: GameState, n: number): string[] {
  const lost: Partial<Record<GoodId, number>> = {};
  for (let i = 0; i < n; i++) {
    const g = GOOD_ORDER.reduce((a, b) => (s.cargo[b] > s.cargo[a] ? b : a));
    if (!s.cargo[g]) break;
    s.cargo[g]--;
    lost[g] = (lost[g] ?? 0) + 1;
  }
  return (Object.entries(lost) as [GoodId, number][]).map(([g, v]) => `${GOODS[g].name} -${v}`);
}

/** Danger of a contract; old saves know only that escorts and bounties mean a battle. */
export const dangerOf = (c: Contract): 1 | 2 | 3 => c.danger ?? (c.kind === 'escort' || c.kind === 'bounty' ? 2 : 1);
export const intactOf = (c: Contract) => c.intact ?? 100;
export const gaugeOf = (c: Contract) => (c.trait ? TRAITS[c.trait].gauge : '화물 상태');

function failContract(s: GameState, c: Contract): string[] {
  s.contracts = s.contracts.filter((x) => x !== c);
  s.rep[c.faction] = (s.rep[c.faction] ?? 0) - 1;
  addLog(s, `의뢰를 망쳤다: ${c.title}`);
  return [`의뢰 실패: ${c.title}`, `${FACTIONS[c.faction].name} 평판 -1`];
}

function hurt(s: GameState, c: Contract, by: number): string[] {
  c.intact = Math.max(0, intactOf(c) + by);
  return c.intact ? [`${gaugeOf(c)} ${c.intact}% (보수가 그만큼 준다)`] : failContract(s, c);
}
/** A mishap costs the contract in trouble, or any cargo carried for others, part of its pay. */
function hurtContracts(s: GameState, by: number): string[] {
  const list = s.trouble ? s.contracts.filter((c) => c.id === s.trouble) : s.contracts.filter((c) => c.kind === 'cargo');
  return list.flatMap((c) => hurt(s, c, by));
}
/** Touchy cargo suffers with the hull: a percent for every point lost on the way. */
export function joltCargo(s: GameState, hullLost: number): string[] {
  if (hullLost <= 0) return [];
  return s.contracts.filter((c) => c.trait && TRAITS[c.trait].jolts).flatMap((c) => hurt(s, c, -Math.round(hullLost)));
}

export interface Odds { p: number; why: string[] }
/** Chance (percent) of a risky choice, with what moves it. */
export function odds(s: GameState, roll: Roll): Odds {
  let p = roll.base;
  const why: string[] = [];
  const used = new Set<string>();
  for (const h of roll.helps) {
    if (h.upgrade) {
      const lv = s.up[h.upgrade];
      if (lv) { p += h.add * lv; why.push(`${UPGRADES[h.upgrade].name} +${h.add * lv}`); }
      continue;
    }
    // each companion helps once, so a second kind of skill needs a second pair of hands
    const kind = h.perks?.find((k) => perk(s, k) > 0 && !used.has(perkSource(s, k) ?? 'captain'));
    const who = h.crew && aboard(s, h.crew) && !used.has(h.crew) ? h.crew : kind ? perkSource(s, kind) ?? 'captain' : undefined;
    if (!who) continue;
    used.add(who);
    p += h.add;
    why.push(`${CREW[who]?.name ?? '함장'} +${h.add}`);
  }
  if (s.care) { p += 5; why.push('신중 항해 +5'); }
  if (faulty(s, 'sick')) { p -= 15; why.push('선내 열병 -15'); }
  return { p: Math.max(5, Math.min(95, Math.round(p))), why };
}
/** Tries a risky choice. */
export const tryRoll = (s: GameState, ch: Choice, rnd = Math.random): boolean => !ch.roll || rnd() * 100 < odds(s, ch.roll).p;

export interface Risk { p: number; level: 0 | 1 | 2 | 3; name: string; why: string[] }
const RISK_NAMES = ['낮음', '보통', '높음', '매우 높음'];
/** How likely a hazard strikes on the jump to `to`, and what makes it so. */
export function jumpRisk(s: GameState, to: string): Risk {
  const c = jumpCost(s, to);
  const why: string[] = [];
  let p = c.deep ? 0.32 : 0.08 + Math.min(c.ly, 16) * 0.012;
  const add = (v: number, text: string) => { p += v; why.push(text); };
  if (c.deep) why.push('심우주');
  const job = Math.max(1, ...s.contracts.map(dangerOf));
  if (job > 1) add(job === 3 ? 0.25 : 0.12, job === 3 ? '매우 위험한 의뢰' : '위험한 의뢰');
  if (!s.visited.includes(to)) add(0.06, '처음 가는 별');
  if (SYSTEM_BY_ID[to].flare) add(0.05, '플레어 별');
  if (regionOf(to) === 'core') add(0.1, '은하 중심');
  if (s.res.hull < caps(s).hull * 0.4) add(0.1, '상한 선체');
  if (faulty(s, 'sensor')) add(0.08, '흐린 센서');
  p -= s.up.sensor * 0.03;
  if (s.care) p *= 0.5;
  p = Math.max(0.03, Math.min(0.85, p));
  const level = p < 0.18 ? 0 : p < 0.34 ? 1 : p < 0.55 ? 2 : 3;
  return { p, level, name: RISK_NAMES[level], why };
}

/** The hazard of this jump, if one strikes. The very first jump of a voyage is always calm. */
export function pickHazard(s: GameState, to: string, rnd = Math.random): Scene | undefined {
  if (!s.tally.ly || rnd() >= jumpRisk(s, to).p) return undefined;
  const ctx: TravelCtx = { region: regionOf(to), deep: jumpCost(s, to).deep };
  const pool = HAZARDS.filter((sc) => check(s, sc.cond, ctx) && !s.hazardsMet.includes(sc.id) && !HAZARD_FAULTS[sc.id].some((f) => faulty(s, f)));
  if (!pool.length) return undefined;
  let r = rnd() * pool.reduce((a, sc) => a + (sc.weight ?? 1), 0);
  const sc = pool.find((x) => (r -= x.weight ?? 1) < 0) ?? pool[pool.length - 1];
  s.hazardsMet = [...s.hazardsMet, sc.id].slice(-3);
  return sc;
}

/** Where a contract ends: star system of the destination. */
export const contractGoal = (c: Contract) => (c.to ? SYSTEM_OF[c.to] : c.body ? SYSTEM_OF[c.body] : c.system!);
/** Contracts whose catch strikes on arriving here: surely at the destination, sometimes on the way (one at a time). */
export function contractTroubles(s: GameState, rnd = Math.random): { contract: Contract; scene: Scene }[] {
  const open = s.contracts.filter((c) => c.trait && !c.struck);
  const due = open.filter((c) => contractGoal(c) === s.system);
  if (!due.length) {
    const early = open.find((c) => !TRAITS[c.trait!].atGoal);
    if (early && rnd() < 0.5) due.push(early);
  }
  return due.map((contract) => ({ contract, scene: SCENE_BY_ID[`ct_${contract.trait}`] }));
}

/** Hands aboard who know how to mend this: the ship's engineers, or a healer for the fever. */
const mender = (s: GameState, id: FaultId) =>
  id === 'sick' ? perk(s, 'food') > 0 || perk(s, 'trust') > 0 : aboard(s, 'miro') || perk(s, 'mend') > 0 || perk(s, 'repair') > 0;
/** Days to mend a breakdown with the ship's own hands, anywhere. */
export const fieldDays = (s: GameState, id: FaultId) => (mender(s, id) ? 2 : 3);
/** Price of the repair at a station (done in hours). */
export const faultPrice = (s: GameState, id: FaultId) => Math.round(FAULTS[id].price * (id === 'sick' ? 1 : 1 - perk(s, 'repair')));
export const docked = (s: GameState) => !!s.body && !!BODY_BY_ID[s.body].station;
/** Mend a breakdown: for credits at a station, for days with own hands, or medicine for the fever. */
export function mendFault(s: GameState, id: FaultId, how: 'station' | 'field' | 'medicine'): string[] {
  if (!faulty(s, id)) return [];
  const out: string[] = [];
  if (how === 'station') {
    const price = faultPrice(s, id);
    if (!docked(s)) return ['정거장에서만 맡길 수 있다'];
    if (s.res.credits < price) return ['크레딧이 부족하다'];
    s.res.credits -= price;
    out.push(`크레딧 -${price}`, ...spendHours(s, HOURS.fault));
  } else if (how === 'medicine') {
    if (id !== 'sick' || s.cargo.medicine < 1) return ['의약품이 없다'];
    s.cargo.medicine--;
    out.push(`${GOODS.medicine.name} -1`);
  } else {
    const days = fieldDays(s, id);
    passDays(s, days, out);
    out.push(`${days}일이 지났다`);
  }
  s.faults = s.faults.filter((f) => f.id !== id);
  return [`${FAULTS[id].name} 해결`, ...out];
}

export function markDone(s: GameState, sc: Scene): void {
  if (isOnce(sc) && !s.scenesDone.includes(sc.id)) s.scenesDone.push(sc.id);
}

// ───────────────────────────── leads (open threads, in no particular order)

/** Kind of lead: main story, shipmates' stories, quests of the setting, things to fit or note. */
export type LeadKind = 'main' | 'crew' | 'world' | 'ship' | 'note';
/** An open story lead. `at` is where it waits (a body or a system id), when the story says. */
export interface Lead { text: string; done?: boolean; kind: LeadKind; at?: string; who?: CrewId }

export function leads(s: GameState): Lead[] {
  const out: Lead[] = [];
  const done = (id: string) => s.scenesDone.includes(id);
  const add = (kind: LeadKind, text: string, at?: string, isDone?: boolean) => out.push({ kind, text, at, ...(isDone === undefined ? {} : { done: isDone }) });
  if (s.chapterEnded) add('note', '1장 완료. 이제 별지도의 빈칸을 마음껏 채워 보자.');
  if (!done('mars_academy')) add('main', '화성 아레스 항의 성간학회가 에코 신호에 대해 할 말이 있다고 한다.', 'mars');
  if (!aboard(s, 'miro') && !done('callisto_miro')) add('main', '목성의 칼리스토 자유항에 솜씨 좋은 기관사가 있다는 소문.', 'callisto');
  if (has(s, 'seoyun_secret_known') && !done('fleet_wreck')) add('main', '서윤의 함대가 사라진 곳, 궁수자리 방향의 로스 154.', 'ross154');
  if (!done('bori_tavern') && done('mars_academy')) add('main', '로스 128의 끝등불 전초기지에 강 함장을 아는 노파가 산다.', 'ross128_b');
  if (has(s, 'heard_luyten') && !s.discoveries.includes('kang_buoy')) add('main', '강 함장의 마지막 항로: 2017년 인류의 메시지가 향했던 행성.', 'luyten_b');
  if (s.discoveries.includes('kang_buoy') && !s.chapterEnded) {
    add('main', '고래자리의 노래', 'yzceti_b', has(s, 'key_song'));
    add('main', '가장 늙은 별의 문법', 'kapteyn_b', has(s, 'key_grammar'));
    add('main', '인디언자리의 등대', 'epsind_ab', has(s, 'key_path'));
  }
  if (has(s, 'resonance_blueprint') && s.up.drive < 4) add('ship', '공명 드라이브 설계도: 고급 조선소(Mk3 이상 취급)에서 설치할 수 있다.');
  if (s.up.drive >= 4 && !s.chapterEnded) add('main', '물병자리 방향 40.7광년, 트라피스트-1. 포말하우트에서라면 닿는다.', 'trappist1');
  // the galaxy
  if (!s.up.deep && (s.chapterEnded || s.fame >= 25)) add('ship', '41광년 바깥: 심우주 도약 엔진은 Mk3 이상을 다루는 고급 조선소(루나·프록시마·고래자리 타우)에서 판다.');
  if (s.up.deep && !has(s, 'galactic_chart')) add('main', '백조자리 방향 1,470광년, 태비의 별. 별빛을 가리는 먼지 구름을 탐사해 보자.', 'tabby_dust');
  if (s.up.deep === 1) add('ship', '나선팔 Mk2 엔진은 41광년 바깥 개척 조선소(알데바란 관문항 등)에서 판다.');
  if (has(s, 'galactic_chart') && s.up.deep < 3) add('ship', '은하 성도가 있으니 은하 횡단 Mk3 엔진을 맞출 수 있다. (용골·이중성단 등 대형 개척 조선소)');
  if (has(s, 'galactic_chart') && !has(s, 'galaxy_heart')) {
    add('main', '게 성운의 필라멘트 속 고리 (페르세우스 팔, 약 6,500광년)', 'crab_web', has(s, 'key_pulsar'));
    add('main', '오메가 센타우리 중심의 은둔자 (헤일로, 약 17,700광년)', 'omegacen_core', has(s, 'key_hermit'));
    add('main', '모든 선이 모이는 곳, 은하 중심 궁수자리 A* (약 27,000광년)', 'sgra');
  }
  if (has(s, 'galaxy_heart')) add('note', '은하의 심장에 대답했다. 이제 은하 전체가 여명호의 바다다.');
  // quests of the setting
  if (has(s, 'heard_echo_ship') && !has(s, 'echo_ship_found')) add('world', '메아리호: "노래하는 별 쪽으로 방향을 튼다." 고래자리 타우 근처의 노래하는 별.', 'yzceti');
  if (has(s, 'echo_ship_found') && !has(s, 'echo_ship_returned')) add('world', '메아리호의 항해일지를 고래자리 자유항의 할라 메이에게 가져가자.', 'tauceti_disk');
  if (has(s, 'heard_mute') && !has(s, 'mute_done')) {
    add('world', '울프 359의 침묵석', 'wolf359', has(s, 'mute_wolf'));
    add('world', 'GJ 1061의 침묵석', 'gj1061', has(s, 'mute_gj'));
    add('world', '티가든 별의 침묵석', 'teegarden', has(s, 'mute_tee'));
  }
  // riddles of the academies
  for (const l of questLeads(s)) add('world', l.text, l.at);
  // errands from the special places
  for (const l of PLACE_LEADS) if (check(s, l.cond)) add('world', l.text, l.at);
  // shipmates' own stories, nearest first (the panel folds the rest away)
  const waiting = s.crew
    .map((id) => CREW[id])
    .filter((c) => c.quest && !has(s, `bond_${c.id}`) && !s.scenesDone.includes(`story_${c.id}`))
    .sort((a, b) => lightYears(s.system, a.quest!) - lightYears(s.system, b.quest!));
  for (const c of waiting) out.push({ kind: 'crew', text: `${c.name}의 이야기가 ${SYSTEM_BY_ID[c.quest!].name}에서 기다린다.`, at: c.quest!, who: c.id as CrewId });
  if (!out.length) add('note', '의뢰를 맡거나, 아직 아무도 가 보지 않은 천체를 탐사해 보자.');
  return out;
}

/** Shortest chain of jumps (fewest jumps, then least distance) to a system, fuel aside; null when the drives can't get there. */
export function routeTo(s: GameState, to: string): string[] | null {
  const prev: Record<string, string | null> = { [s.system]: null };
  let frontier = [s.system];
  for (let n = 1; frontier.length && n <= 12 && !(to in prev); n++) {
    const next: string[] = [];
    // nearest first, so ties go to the shorter hop
    for (const from of frontier) {
      for (const x of SYSTEMS) {
        if (x.id in prev || !inRange(s, x.id, from)) continue;
        prev[x.id] = from;
        next.push(x.id);
      }
    }
    frontier = next;
  }
  if (!(to in prev)) return null;
  const path: string[] = [];
  for (let at: string | null = to; at && at !== s.system; at = prev[at]) path.unshift(at);
  return path;
}

/** Fewest jumps from where the ship is to every system it can reach, fuel aside (0 = here). */
export function hopMap(s: GameState): Record<string, number> {
  const hops: Record<string, number> = { [s.system]: 0 };
  let frontier = [s.system];
  for (let n = 1; frontier.length && n <= 12; n++) {
    const next: string[] = [];
    for (const from of frontier) {
      for (const x of SYSTEMS) {
        if (hops[x.id] !== undefined || !inRange(s, x.id, from)) continue;
        hops[x.id] = n;
        next.push(x.id);
      }
    }
    frontier = next;
  }
  return hops;
}

export const crewSorted = (s: GameState) => CREW_ORDER.filter((id) => aboard(s, id));

/** Who fights beside the captain in boarding battles: the picked squad, or the first four aboard. */
export const squadOf = (s: GameState): CrewId[] => {
  const picked = s.squad.filter((id) => aboard(s, id));
  return (picked.length ? picked : crewSorted(s)).slice(0, 4);
};

/** Swap a crew member aboard with one waiting ashore (or send one ashore / bring one aboard). Docked only. */
export function swapCrew(s: GameState, ashore?: CrewId, aboardId?: CrewId): string | undefined {
  if (!s.body || !BODY_BY_ID[s.body].station) return '정거장에 정박해 있어야 한다';
  if (aboardId && !aboard(s, aboardId)) return '배에 없는 동료다';
  if (ashore && !s.reserve.includes(ashore)) return '대기 중인 동료가 아니다';
  if (ashore && !aboardId && s.crew.length >= berths(s)) return '선실이 꽉 찼다';
  if (aboardId) {
    s.crew = s.crew.filter((c) => c !== aboardId);
    s.squad = s.squad.filter((c) => c !== aboardId);
    s.reserve.push(aboardId);
  }
  if (ashore) {
    s.reserve = s.reserve.filter((c) => c !== ashore);
    s.crew.push(ashore);
  }
  spendHours(s, HOURS.swap);
  return undefined;
}

// ───────────────────────────── the world's codex (data/lore)
export const loreOpen = (s: GameState, e: LoreEntry) => anyOf(e.when, (c) => check(s, c));
export const loreMore = (s: GameState, e: LoreEntry) => !!e.more && anyOf(e.more.when, (c) => check(s, c));
/** Codex entries known now (opened, or with more of the story found). */
export const loreKnown = (s: GameState) => LORE.filter((e) => loreOpen(s, e));
/** Entries opened or extended since the captain last looked; marks them seen with flags. */
export function loreNews(s: GameState): string[] {
  const out: string[] = [];
  for (const e of LORE) {
    if (loreOpen(s, e) && !has(s, `lore:${e.id}`)) {
      s.flags.push(`lore:${e.id}`);
      if (e.when !== undefined) out.push(`세계관 기록: ${e.title}`);
    }
    if (loreMore(s, e) && !has(s, `lore+:${e.id}`)) {
      s.flags.push(`lore+:${e.id}`);
      out.push(`세계관 기록 갱신: ${e.title}`);
    }
  }
  return out;
}

// ───────────────────────────── the protagonist's own story

/** The steps of the protagonist's main story and which are done; `next` is the first open one. */
export function heroProgress(s: GameState): { steps: (HeroStep & { ok: boolean })[]; next?: HeroStep; done: boolean } {
  const h = HEROES[s.hero];
  const steps = h.arc.map((st) => ({ ...st, ok: st.done.every((c) => check(s, c)) }));
  const next = steps.find((st) => !st.ok);
  return { steps, next, done: !next };
}
/** Credits for each step of the protagonist's story, the last one for every step past it. */
const HERO_PAY = [200, 400, 700, 1000, 1500];
export const heroPay = (index: number) => HERO_PAY[Math.min(index, HERO_PAY.length - 1)];
/** Pays for the steps finished since the last look, once each. Returns notices. */
export function payHeroSteps(s: GameState): string[] {
  const out: string[] = [];
  heroProgress(s).steps.forEach((st, i) => {
    if (!st.ok || s.heroPaid.includes(i)) return;
    s.heroPaid.push(i);
    s.res.credits += heroPay(i);
    addLog(s, `주인공의 길 ${i + 1}단계를 마쳤다: ${st.goal} (+${heroPay(i)})`);
    out.push(`주인공의 길 ${i + 1}단계 완료 · 크레딧 +${heroPay(i)}`);
  });
  return out;
}
/** The ending the protagonist reached, once their story is over (the voyager's is chapter 1 itself). */
export function heroEnding(s: GameState) {
  const h = HEROES[s.hero];
  const id = Object.keys(h.endings).find((k) => has(s, k));
  return id ? { id, ...h.endings[id] } : undefined;
}

// ───────────────────────────── the protagonist's way of play (data/styles)

/** Adds to a running count of how the captain plays. */
export function count(s: GameState, id: TallyId, n = 1): void {
  s.tally[id] = Math.round(((s.tally[id] ?? 0) + n) * 10) / 10;
}

const ALLY_REP = 5;
/** Current value of a meter a hero's step can wait on. */
export function meter(s: GameState, id: MeterId): number {
  switch (id) {
    case 'visited': return s.visited.length;
    case 'surveys': return s.surveyed.length;
    case 'crew': return CREW_ORDER.filter((c) => !CREW[c].core && hired(s, c)).length;
    case 'allies': return (Object.keys(s.rep) as FactionId[]).filter((f) => f !== 'pirate' && (s.rep[f] ?? 0) >= ALLY_REP).length;
    default: return Math.floor(s.tally[id] ?? 0);
  }
}

export interface NeedRow { id: MeterId; label: string; unit: string; have: number; want: number; ok: boolean }
/** What a step of the captain's story still waits on (empty when it waits on nothing). */
export function stepNeeds(s: GameState, index: number): { rows: NeedRow[]; why: string; ok: boolean } {
  const st = STYLES[s.hero]?.steps[index];
  if (!st) return { rows: [], why: '', ok: true };
  const rows = (Object.entries(st.need) as [MeterId, number][]).map(([id, want]) => {
    const have = meter(s, id);
    return { id, label: METERS[id].label, unit: METERS[id].unit, have, want, ok: have >= want };
  });
  return { rows, why: st.why, ok: rows.every((r) => r.ok) };
}

/** A step of the captain's own story whose scene waits until the captain has played their way enough. */
export function heldBack(s: GameState, sceneId: string): boolean {
  const g = GATED[sceneId];
  return !!g && g[0] === s.hero && !stepNeeds(s, g[1]).ok;
}

/** The open step's index and what it waits on, when it waits on something. */
export function nextNeeds(s: GameState) {
  const pr = heroProgress(s);
  if (!pr.next) return undefined;
  const i = pr.steps.indexOf(pr.next as (typeof pr.steps)[number]);
  const n = stepNeeds(s, i);
  return n.rows.length ? { index: i, ...n } : undefined;
}

/** A first taste of the hero's way of play: something to sell, a contract in hand, a tank to fill (STYLES[].starter). */
function styleStart(s: GameState): void {
  const load = (g: GoodId, n: number) => {
    s.cargo[g] += n;
    s.basis[g] = price(undefined, s.body!, g, 0, 1) ?? GOODS[g].base;
  };
  const st = BODY_BY_ID[s.body!].station!;
  switch (s.hero) {
    case 'empire': load('perchlorate', 6); break;
    case 'clan': load('gravsteel', 8); break;
    case 'nomad': s.res.fuel = Math.round(caps(s).fuel / 2); break;
    case 'union':
      s.contracts.push({ id: `c${s.seq++}`, kind: 'passenger', from: s.body!, to: 'luna', faction: st.faction, title: '승객 수송 → 루나 정거장 (약속호 후손 대표단)', reward: 450, deadline: 45 });
      break;
    case 'freeport':
      s.contracts.push({ id: `c${s.seq++}`, kind: 'bounty', from: s.body!, system: 'wolf359', faction: st.faction, title: '현상금: 해적 두목 「녹슨 닻」 (울프 359)', reward: 900, deadline: 70 });
      break;
  }
}

/** The best trade run from a station right now: good, where to sell it and the gain per unit. */
export function bestTrade(s: GameState, from: string): { good: GoodId; to: string; gain: number } | undefined {
  let best: { good: GoodId; to: string; gain: number } | undefined;
  const here = SYSTEM_OF[from];
  for (const g of GOOD_ORDER) {
    if (!forSale(from, g) || GOODS[g].perishable) continue;
    const p = price(s, from, g, perk(s, 'trade'));
    if (p === undefined) continue;
    for (const to of STATIONS) {
      if (to === from || regionOf(SYSTEM_OF[to]) !== regionOf(here)) continue;
      if (SYSTEM_OF[to] !== s.system && !routeTo(s, SYSTEM_OF[to])) continue;
      const sp = sellPrice(s, to, g, perk(s, 'trade'));
      if (sp === undefined) continue;
      const gain = sp - p;
      // nearer markets win small differences
      if (gain > 0 && (!best || gain / (1 + lightYears(here, SYSTEM_OF[to]) / 10) > best.gain / (1 + lightYears(here, SYSTEM_OF[best.to]) / 10))) best = { good: g, to, gain };
    }
  }
  return best;
}

/** One concrete thing to do next for the hero's way of play, with the place it points at. */
export function styleHint(s: GameState): { text: string; at?: string } | undefined {
  const nn = nextNeeds(s);
  if (!nn || nn.ok) return undefined;
  const want = nn.rows.find((r) => !r.ok)!.id;
  const nearest = <T extends string>(ids: T[], sys: (id: T) => string) =>
    ids.filter((id) => sys(id) === s.system || routeTo(s, sys(id))).sort((a, b) => lightYears(s.system, sys(a)) - lightYears(s.system, sys(b)))[0];
  const stName = (b: string) => BODY_BY_ID[b].station!.name;
  const docked = s.body && BODY_BY_ID[s.body]?.station ? s.body : undefined;
  switch (want) {
    case 'profit': case 'haul': {
      const held = GOOD_ORDER.filter((g) => s.cargo[g] > 0 && g !== 'relic');
      if (held.length) {
        const g = held[0];
        const to = nearest(STATIONS.filter((x) => (sellPrice(s, x, g) ?? 0) > (s.basis[g] ?? 0) && x !== docked), (x) => SYSTEM_OF[x]);
        if (to) return { text: `싣고 있는 ${GOODS[g].name}을(를) ${stName(to)}에 팔면 칸당 약 +${(sellPrice(s, to, g, perk(s, 'trade')) ?? 0) - Math.round(s.basis[g] ?? 0)} 남는다.`, at: to };
      }
      const from = docked ?? s.lastStation;
      const bt = bestTrade(s, from);
      if (bt) return { text: `${stName(from)} 교역소에서 ${GOODS[bt.good].name}을(를) 사서 ${stName(bt.to)}에 팔면 지금 시세로 칸당 약 +${bt.gain}.`, at: bt.to };
      return { text: '정거장 교역소에서 「특산」을 사서 그 물건을 「수요」로 사 주는 곳에 팔자.' };
    }
    case 'contracts': case 'allies': {
      const c = s.contracts.find((x) => x.to || x.system || x.body);
      if (c) return { text: `맡은 의뢰 「${c.title}」를 끝내자.`, at: c.to ?? c.system ?? c.body };
      if (want === 'allies') {
        const f = (['earth', 'mars', 'jupiter', 'nomad', 'numa', 'arsel', 'silen'] as FactionId[]).filter((x) => (s.rep[x] ?? 0) < 5).sort((a, b) => (s.rep[b] ?? 0) - (s.rep[a] ?? 0))[0];
        const at = f ? nearest(STATIONS.filter((x) => BODY_BY_ID[x].station!.faction === f && BODY_BY_ID[x].station!.services.includes('contracts')), (x) => SYSTEM_OF[x]) : undefined;
        if (f && at) return { text: `${FACTIONS[f].name} 평판이 ${s.rep[f] ?? 0}. ${stName(at)}에서 의뢰를 맡으면 5에 가까워진다.`, at };
      }
      const at = docked && BODY_BY_ID[docked].station!.services.includes('contracts') ? docked : nearest(STATIONS.filter((x) => BODY_BY_ID[x].station!.services.includes('contracts')), (x) => SYSTEM_OF[x]);
      return { text: '정거장 「의뢰 게시판」에서 의뢰를 맡아 기한 안에 끝내자.', at };
    }
    case 'shifts': {
      if (docked && jobsLeft(s, docked) > 0) return { text: `지금 이 정거장 「부두 일거리」에 일감이 ${jobsLeft(s, docked)}교대 남아 있다.` };
      const at = nearest(STATIONS.filter((x) => regionOf(SYSTEM_OF[x]) === regionOf(s.system) && x !== docked && jobsLeft(s, x) > 0), (x) => SYSTEM_OF[x]);
      return { text: at ? `${stName(at)}에 일감이 남아 있다. 들러서 「부두 일거리」로 일하자.` : `일감은 다른 별에 다녀오는 동안 ${ODD_JOB.regen}일마다 하나씩 다시 생긴다.`, at };
    }
    case 'crew': {
      const at = nearest(STATIONS.filter((x) => CREW_ORDER.some((c) => CREW[c].home === x && !hired(s, c))), (x) => SYSTEM_OF[x]);
      return { text: at ? `${stName(at)} 술집에 동료가 될 만한 사람이 있다. 술집에서 만나 보자.` : '정거장 술집에서 새 동료를 만나 보자.', at };
    }
    case 'skim': {
      const here = SYSTEM_BY_ID[s.system].bodies.find((b) => b.skim);
      if (here) return { text: `이 항성계의 ${here.name}에서 연료를 채집할 수 있다. (탱크가 빌수록 많이 걷힌다)`, at: here.id };
      const sys = nearest(SYSTEMS.filter((x) => x.bodies.some((b) => b.skim)).map((x) => x.id), (x) => x);
      const b = sys ? SYSTEM_BY_ID[sys].bodies.find((x) => x.skim)! : undefined;
      return { text: b ? `가장 가까운 채집지: ${SYSTEM_BY_ID[sys!].name}의 ${b.name}.` : '가스 행성이나 얼음 천체가 있는 항성계를 찾자.', at: b?.id };
    }
    case 'wins': {
      const c = s.contracts.find((x) => x.kind === 'bounty' || x.kind === 'escort');
      if (c) return { text: `맡은 「${c.title}」. ${c.kind === 'bounty' ? '그 항성계로 도약하면 은신처를 습격할 수 있다.' : '호송 중 습격을 막아 내자.'}${c.system && !routeTo(s, c.system) && c.system !== s.system ? ' (도약 엔진을 올려야 닿는다)' : ''}`, at: c.system ?? c.to };
      const at = docked && BODY_BY_ID[docked].station!.services.includes('contracts') ? docked : nearest(STATIONS.filter((x) => BODY_BY_ID[x].station!.services.includes('contracts')), (x) => SYSTEM_OF[x]);
      return { text: '「의뢰 게시판」에서 현상금이나 호송 의뢰를 맡자.', at };
    }
    case 'surveys': case 'data': {
      if (want === 'data' && s.dataUnsold > 0) {
        const at = nearest(STATIONS.filter((x) => BODY_BY_ID[x].station!.services.includes('academy')), (x) => SYSTEM_OF[x]);
        return { text: `팔지 않은 자료 ${s.dataUnsold}크레딧어치. ${at ? `${stName(at)} 학회에 넘기자.` : '학회나 자료 중개상에 넘기자.'}`, at };
      }
      const here = SYSTEM_BY_ID[s.system].bodies.find((b) => !b.station && !s.surveyed.includes(b.id));
      if (here) return { text: `이 항성계의 ${here.name}을(를) 아직 탐사하지 않았다.`, at: here.id };
      const sys = nearest(SYSTEMS.filter((x) => regionOf(x.id) === regionOf(s.system) && x.bodies.some((b) => !b.station && !s.surveyed.includes(b.id))).map((x) => x.id), (x) => x);
      return { text: sys ? `${SYSTEM_BY_ID[sys].name}에 아직 탐사하지 않은 천체가 있다.` : '탐사하지 않은 천체를 찾아 더 멀리 가자.', at: sys };
    }
    case 'visited': {
      const sys = nearest(SYSTEMS.filter((x) => !s.visited.includes(x.id) && x.id !== 'trappist1').map((x) => x.id), (x) => x);
      return { text: sys ? `가장 가까운 미지의 별: ${SYSTEM_BY_ID[sys].name}.` : '도약 엔진을 올리면 새 별에 닿는다.', at: sys };
    }
    case 'ly': {
      const far = SYSTEMS.filter((x) => x.id !== s.system && regionOf(x.id) === regionOf(s.system) && inRange(s, x.id)).sort((a, b) => lightYears(s.system, b.id) - lightYears(s.system, a.id))[0];
      return { text: far ? `지금 닿는 가장 먼 별: ${far.name} (${lightYears(s.system, far.id).toFixed(1)}광년).` : '연료를 채워 멀리 도약하자.', at: far?.id };
    }
  }
  return undefined;
}
