import type { Body, Cond, Contract, CrewId, Effect, FactionId, GameState, GoodId, ResourceId, Scene, UpgradeId } from './types';
import { CREW, CREW_ORDER } from './data/crew';
import { DISCOVERIES, ECON, FACTIONS, GOODS, RANKS, UPGRADES } from './data/economy';
import { BODY_BY_ID, STATIONS, SYSTEMS, SYSTEM_BY_ID, SYSTEM_OF, lightYears } from './data/stars';
import { STORY } from './data/story';
import { EVENTS, TALKS } from './data/talks';
import { FIGHTS } from './data/fights';

export const ALL_SCENES: Scene[] = [...STORY, ...TALKS, ...EVENTS, ...FIGHTS];
export const SCENE_BY_ID: Record<string, Scene> = Object.fromEntries(ALL_SCENES.map((s) => [s.id, s]));

const SAVE_KEY = 'aose-save-v2';

export function newGame(): GameState {
  return {
    version: 2,
    day: 1,
    system: 'sol',
    body: 'luna',
    lastStation: 'luna',
    res: { credits: 800, fuel: 30, food: 60, hull: 100 },
    cargo: { water: 0, alloy: 0, medicine: 0, electronics: 0, he3: 0, relic: 0 },
    up: { drive: 0, tank: 0, cargo: 0, sensor: 0, hull: 0, arms: 0, guns: 0 },
    crew: [],
    affinity: { seoyun: 0, miro: 0, elias: 0, noa: 0 },
    rep: { earth: 0, mars: 0, jupiter: 0, pirate: 0 },
    fame: 0,
    flags: [],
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
    fleet: [],
  };
}

export function save(s: GameState): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(s));
  } catch {
    /* storage may be unavailable; the game still plays */
  }
}

export function load(): GameState | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as GameState;
    if (s.version !== 2) return null;
    // saves from before battles existed
    const fresh = newGame();
    s.up.arms ??= 0;
    s.up.guns ??= 0;
    s.fleet ??= [];
    s.lv ??= fresh.lv;
    return s;
  } catch {
    return null;
  }
}

export function clearSave(): void {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    /* ignore */
  }
}

// ───────────────────────────── basics

export const has = (s: GameState, flag: string) => s.flags.includes(flag);
export const aboard = (s: GameState, id: CrewId) => s.crew.includes(id);
export const upValue = (s: GameState, id: UpgradeId) => UPGRADES[id].levels[s.up[id]].value;
export const caps = (s: GameState) => ({ fuel: upValue(s, 'tank'), food: 120, hull: upValue(s, 'hull'), cargo: upValue(s, 'cargo') });
export const rank = (s: GameState) => [...RANKS].reverse().find((r) => s.fame >= r.fame)!;
export const foodPerDay = (s: GameState) => 1 + Math.ceil(s.crew.length / 2) + s.fleet.length; // escort crews eat too

export function check(s: GameState, c?: Cond): boolean {
  if (!c) return true;
  if (c.flag && !has(s, c.flag)) return false;
  if (c.notFlag && has(s, c.notFlag)) return false;
  if (c.crew && !aboard(s, c.crew)) return false;
  if (c.notCrew && aboard(s, c.notCrew)) return false;
  if (c.affinity && (!aboard(s, c.affinity.id) || s.affinity[c.affinity.id] < c.affinity.min)) return false;
  if (c.min) for (const [k, v] of Object.entries(c.min) as [ResourceId, number][]) if (s.res[k] < v) return false;
  if (c.system && s.system !== c.system) return false;
  if (c.visited && !s.visited.includes(c.visited)) return false;
  if (c.surveyed && !s.surveyed.includes(c.surveyed)) return false;
  if (c.done && !s.scenesDone.includes(c.done)) return false;
  if (c.fame !== undefined && s.fame < c.fame) return false;
  if (c.upgrade && s.up[c.upgrade.id] < c.upgrade.min) return false;
  if (c.cargo && s.cargo[c.cargo] < 1) return false;
  if (c.rep && ((c.rep.min !== undefined && s.rep[c.rep.id] < c.rep.min) || (c.rep.max !== undefined && s.rep[c.rep.id] > c.rep.max))) return false;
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
    s.crew.push(e.recruit);
    out.push(`${CREW[e.recruit].name} 합류`);
  }
  if (e.leave && aboard(s, e.leave)) {
    s.crew = s.crew.filter((c) => c !== e.leave);
    out.push(`${CREW[e.leave].name} 하선`);
  }
  if (e.affinity) {
    for (const [k, v] of Object.entries(e.affinity) as [CrewId, number][]) {
      if (!aboard(s, k) || !v) continue;
      s.affinity[k] = Math.max(-5, Math.min(10, s.affinity[k] + v));
      out.push(`${CREW[k].name} 신뢰 ${v > 0 ? '▲' : '▼'}`);
    }
  }
  if (e.rep) {
    for (const [k, v] of Object.entries(e.rep) as [FactionId, number][]) {
      s.rep[k] += v;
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
  if (e.endChapter) s.chapterEnded = true;
  return out;
}

/** Spend days: food is eaten, contracts may expire. */
function passDays(s: GameState, days: number, out: string[]): void {
  s.day += days;
  const need = days * foodPerDay(s);
  if (s.res.food >= need) s.res.food -= need;
  else {
    s.res.food = 0;
    for (const id of s.crew) s.affinity[id] = Math.max(-5, s.affinity[id] - 2);
    addLog(s, '식량이 떨어져 굶주린 채 버텼다. 승무원들의 신뢰가 떨어졌다.');
    out.push('식량 부족! 모두의 신뢰 ▼');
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

// ───────────────────────────── jumping between stars

export const jumpRange = (s: GameState) => upValue(s, 'drive') + (aboard(s, 'seoyun') ? 1 : 0);

export function jumpCost(s: GameState, to: string) {
  const ly = lightYears(s.system, to);
  const days = Math.max(1, Math.round(ly * 0.8));
  const fuel = Math.ceil(ly * 1.2 * (aboard(s, 'miro') ? 0.8 : 1));
  return { ly, days, fuel, food: days * foodPerDay(s) };
}

export function canJump(s: GameState, to: string): { ok: boolean; reason?: string } {
  if (to === s.system) return { ok: false, reason: '이미 이 항성계에 있다.' };
  const c = jumpCost(s, to);
  if (c.ly > jumpRange(s)) return { ok: false, reason: `도약 거리 밖이다. (${c.ly.toFixed(1)}광년, 엔진 한계 ${jumpRange(s)}광년)` };
  if (s.res.fuel < c.fuel) return { ok: false, reason: `연료가 부족하다. (필요 ${c.fuel})` };
  return { ok: true };
}

export const reachable = (s: GameState) =>
  SYSTEMS.filter((x) => x.id !== s.system && lightYears(s.system, x.id) <= jumpRange(s)).map((x) => x.id);

/** Pays and performs a jump. Returns notices. */
export function jump(s: GameState, to: string, rnd = Math.random): string[] {
  const c = jumpCost(s, to);
  const out: string[] = [];
  s.res.fuel -= c.fuel;
  passDays(s, c.days, out);
  s.system = to;
  s.body = null;
  if (!s.visited.includes(to)) {
    s.visited.push(to);
    s.fame += 2;
    out.push(`첫 방문: ${SYSTEM_BY_ID[to].name} · 명성 +2`);
    addLog(s, `${SYSTEM_BY_ID[to].name}에 처음 도착했다. (${c.ly.toFixed(1)}광년 도약)`);
  }
  if (SYSTEM_BY_ID[to].flare && rnd() < 0.45) {
    const dmg = Math.round((6 + rnd() * 8) * (s.up.hull ? 0.6 : 1));
    s.res.hull = Math.max(0, s.res.hull - dmg);
    out.push(`항성 플레어! 선체 -${dmg}`);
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

export const surveyDays = (s: GameState, b: Body) => Math.max(1, b.surveyDays - (s.up.sensor > 0 ? 1 : 0));
export const surveyValue = (s: GameState, b: Body) => Math.round(b.value * upValue(s, 'sensor') * (aboard(s, 'elias') ? 1.4 : 1));

export function survey(s: GameState, bodyId: string): string[] {
  const body = BODY_BY_ID[bodyId];
  const out: string[] = [];
  if (s.surveyed.includes(bodyId)) return out;
  passDays(s, surveyDays(s, body), out);
  s.body = bodyId;
  s.surveyed.push(bodyId);
  const v = surveyValue(s, body);
  s.dataUnsold += v;
  const fame = Math.max(1, Math.round(body.value / 60));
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
export const skimAmount = (s: GameState, b: Body) => Math.round((b.skim === 'gas' ? 16 : 10) * (aboard(s, 'miro') ? 1.5 : 1));

export function skim(s: GameState, bodyId: string, rnd = Math.random): string[] {
  const body = BODY_BY_ID[bodyId];
  const out: string[] = [];
  if (!body.skim) return out;
  passDays(s, skimDays(body), out);
  s.body = bodyId;
  const before = s.res.fuel;
  s.res.fuel = Math.min(caps(s).fuel, s.res.fuel + skimAmount(s, body));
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
  s.system = SYSTEM_OF[s.lastStation];
  s.body = s.lastStation;
  s.res.credits = Math.floor(s.res.credits * 0.7);
  s.res.hull = Math.max(s.res.hull, Math.round(caps(s).hull * 0.4));
  s.res.fuel = Math.max(s.res.fuel, 15);
  s.res.food = Math.max(s.res.food, 20);
  s.day += 8;
  for (const id of s.crew) s.affinity[id] = Math.max(-5, s.affinity[id] - 1);
  addLog(s, `조난 끝에 화물선에 예인되어 ${BODY_BY_ID[s.lastStation].station!.name}(으)로 돌아왔다. 예인비로 크레딧 30%를 잃었다.`);
}

// ───────────────────────────── market

function hash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return ((h >>> 0) % 10000) / 10000;
}

/** Station buy price for a good, or undefined if not traded. Drifts every 12 days. */
export function price(station: string, good: GoodId, day: number): number | undefined {
  const st = BODY_BY_ID[station].station!;
  const m = ECON[st.economy].mult[good];
  if (m === undefined) return undefined;
  const drift = 0.8 + hash(`${station}:${good}:${Math.floor(day / 12)}`) * 0.4;
  return Math.max(1, Math.round(GOODS[good].base * m * drift));
}
export function sellPrice(station: string, good: GoodId, day: number): number | undefined {
  const p = price(station, good, day);
  return p === undefined ? undefined : Math.round(p * 0.85);
}
export const canBuyGood = (good: GoodId) => good !== 'relic';

/** The level the shipyard would install next. The resonance blueprint skips straight to the top drive. */
export function nextLevel(s: GameState, id: UpgradeId): number {
  if (id === 'drive' && has(s, 'resonance_blueprint') && s.up.drive < 4) return 4;
  return s.up[id] + 1;
}

export function upgradePrice(s: GameState, id: UpgradeId): number | undefined {
  const next = UPGRADES[id].levels[nextLevel(s, id)];
  if (!next) return undefined;
  return Math.round(next.price * (aboard(s, 'miro') && s.affinity.miro >= 4 ? 0.8 : 1));
}

export function upgradeBlock(s: GameState, station: string, id: UpgradeId): string | undefined {
  const st = BODY_BY_ID[station].station!;
  const lvl = nextLevel(s, id);
  if (!UPGRADES[id].levels[lvl]) return '최고 단계';
  if (id === 'drive' && lvl === 4) {
    if (!has(s, 'resonance_blueprint')) return '설계도가 필요하다';
    if ((st.shipyardTier ?? 0) < 3) return '이 조선소로는 설치할 수 없다';
    return undefined;
  }
  if (lvl > (st.shipyardTier ?? 0)) return '이 조선소에선 팔지 않는다';
  return undefined;
}

export function buyUpgrade(s: GameState, station: string, id: UpgradeId): string | undefined {
  const block = upgradeBlock(s, station, id);
  if (block) return block;
  const p = upgradePrice(s, id)!;
  if (s.res.credits < p) return '크레딧이 부족하다';
  s.res.credits -= p;
  s.up[id] = nextLevel(s, id);
  if (id === 'hull') s.res.hull = Math.min(caps(s).hull, s.res.hull + 40);
  addLog(s, `${UPGRADES[id].name}을(를) ${UPGRADES[id].levels[s.up[id]].label}(으)로 개조했다.`);
  return undefined;
}

// ───────────────────────────── contracts

function rng(seed: number) {
  return () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
}

export function contractBoard(s: GameState, station: string): Contract[] {
  const b = s.board[station];
  if (b && s.day - b.day < 15) return b.list;
  const r = rng(Math.floor(hash(`${station}:${s.day}:${s.seq}`) * 2147483646) + 1);
  const st = BODY_BY_ID[station].station!;
  const here = SYSTEM_OF[station];
  const list: Contract[] = [];
  const others = STATIONS.filter((x) => x !== station && lightYears(here, SYSTEM_OF[x]) <= 13);
  const targets = Object.values(BODY_BY_ID).filter(
    (x) => !x.station && !s.surveyed.includes(x.id) && SYSTEM_OF[x.id] !== 'trappist1' && lightYears(here, SYSTEM_OF[x.id]) <= 13,
  );
  const hideouts = SYSTEMS.filter((x) => x.id !== here && x.id !== 'trappist1' && x.id !== 'sol' && !x.bodies.some((b) => b.station) && lightYears(here, x.id) <= 12).map((x) => x.id);
  for (let i = 0; i < 3; i++) {
    const roll = r();
    const id = `c${s.seq++}`;
    if (roll < 0.4 && others.length) {
      const to = others[Math.floor(r() * others.length)];
      const ly = lightYears(here, SYSTEM_OF[to]);
      const units = 3 + Math.floor(r() * 6);
      list.push({
        id, kind: 'cargo', from: station, to, units, faction: st.faction,
        title: `화물 ${units}칸 → ${BODY_BY_ID[to].station!.name}`,
        reward: Math.round(90 + ly * 55 + units * 25), deadline: s.day + Math.round(14 + ly * 3),
      });
    } else if (roll < 0.6 && others.length) {
      const to = others[Math.floor(r() * others.length)];
      const ly = lightYears(here, SYSTEM_OF[to]);
      list.push({
        id, kind: 'passenger', from: station, to, faction: st.faction,
        title: `승객 수송 → ${BODY_BY_ID[to].station!.name}`,
        reward: Math.round(110 + ly * 65), deadline: s.day + Math.round(12 + ly * 2.5),
      });
    } else if (roll < 0.7 && others.length) {
      const to = others[Math.floor(r() * others.length)];
      const ly = lightYears(here, SYSTEM_OF[to]);
      list.push({
        id, kind: 'escort', from: station, to, faction: st.faction,
        title: `호송: 화물선 → ${BODY_BY_ID[to].station!.name}`,
        reward: Math.round(220 + ly * 75 + s.fame * 3), deadline: s.day + Math.round(12 + ly * 2.5),
      });
    } else if (roll > 0.86 && hideouts.length) {
      const sys = hideouts[Math.floor(r() * hideouts.length)];
      const ly = lightYears(here, sys);
      const name = BOUNTY_NAMES[Math.floor(r() * BOUNTY_NAMES.length)];
      list.push({
        id, kind: 'bounty', from: station, system: sys, faction: st.faction,
        title: `현상금: 해적 두목 「${name}」 (${SYSTEM_BY_ID[sys].name})`,
        reward: Math.round(280 + ly * 40 + s.fame * 4), deadline: s.day + Math.round(25 + ly * 3),
      });
    } else if (targets.length) {
      const t = targets[Math.floor(r() * targets.length)];
      const ly = lightYears(here, SYSTEM_OF[t.id]);
      list.push({
        id, kind: 'survey', from: station, body: t.id, faction: st.faction,
        title: `탐사 의뢰: ${t.name} (${SYSTEM_BY_ID[SYSTEM_OF[t.id]].name})`,
        reward: Math.round(t.value * 1.5 + ly * 35), deadline: s.day + Math.round(25 + ly * 3),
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
  addLog(s, `의뢰를 맡았다: ${c.title} (기한 ${c.deadline}일째, 보수 ${c.reward})`);
  return undefined;
}

function payContract(s: GameState, c: Contract): string[] {
  const reward = Math.round(c.reward * (1 + Math.max(0, s.rep[c.faction]) * 0.03));
  s.res.credits += reward;
  s.rep[c.faction] += 1;
  s.fame += 1;
  addLog(s, `의뢰 완료: ${c.title} (+${reward})`);
  return [`의뢰 완료 +${reward}`, `${FACTIONS[c.faction].name} 평판 +1`];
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
export function sellData(s: GameState, broker = false): number {
  const v = Math.round(s.dataUnsold * (broker ? BROKER_RATE : 1));
  if (!v) return 0;
  s.res.credits += v;
  if (!broker) s.rep.mars += Math.max(1, Math.floor(v / 300));
  s.dataUnsold = 0;
  addLog(s, broker ? `자료 중개상에게 탐사 자료를 넘기고 ${v} 크레딧을 받았다.` : `학회에 탐사 자료를 넘기고 ${v} 크레딧을 받았다.`);
  return v;
}

/** Dock work: a safety net so a broke captain can always earn their way back out. */
export const ODD_JOB = { days: 2, pay: 100 };
export function oddJob(s: GameState): string[] {
  const out: string[] = [];
  passDays(s, ODD_JOB.days, out);
  s.res.credits += ODD_JOB.pay;
  out.unshift(`크레딧 +${ODD_JOB.pay}`, `${ODD_JOB.days}일이 지났다`);
  return out;
}

// ───────────────────────────── scene selection

const isOnce = (sc: Scene) => sc.once ?? sc.trigger !== 'travel';
export const sceneAvailable = (s: GameState, sc: Scene) => !(isOnce(sc) && s.scenesDone.includes(sc.id)) && check(s, sc.cond);
const byPriority = (a: Scene, b: Scene) => (b.priority ?? 0) - (a.priority ?? 0);

export const arrivalScenes = (s: GameState) =>
  ALL_SCENES.filter((sc) => sc.trigger === 'arrive' && sc.at === s.system && sceneAvailable(s, sc)).sort(byPriority);

export const dockAutoScenes = (s: GameState) =>
  ALL_SCENES.filter((sc) => sc.trigger === 'dock' && sc.at === s.body && (sc.priority ?? 0) >= 50 && sceneAvailable(s, sc)).sort(byPriority);

export const dockNews = (s: GameState) =>
  ALL_SCENES.filter((sc) => sc.trigger === 'dock' && sc.at === s.body && (sc.priority ?? 0) < 50 && sceneAvailable(s, sc)).sort(byPriority);

export const surveyScenes = (s: GameState, body: string) =>
  ALL_SCENES.filter((sc) => sc.trigger === 'survey' && sc.at === body && sceneAvailable(s, sc)).sort(byPriority);

/** Bodies where a story still waits (Noa's perk). She senses it, so scene conditions are ignored. */
export const storyBodies = (s: GameState) =>
  new Set(ALL_SCENES.filter((sc) => sc.trigger === 'survey' && sc.at && !s.scenesDone.includes(sc.id)).map((sc) => sc.at!));

export function crewTalk(s: GameState, id: CrewId): Scene | undefined {
  if (!aboard(s, id)) return undefined;
  return ALL_SCENES.find((sc) => sc.trigger === 'crew' && sc.crew === id && sceneAvailable(s, sc));
}

export function pickTravelEvent(s: GameState, rnd = Math.random): Scene | undefined {
  const pool = ALL_SCENES.filter((sc) => sc.trigger === 'travel' && sceneAvailable(s, sc));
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

export function markDone(s: GameState, sc: Scene): void {
  if (isOnce(sc) && !s.scenesDone.includes(sc.id)) s.scenesDone.push(sc.id);
}

// ───────────────────────────── leads (open threads, in no particular order)

export interface Lead { text: string; done?: boolean }

export function leads(s: GameState): Lead[] {
  const out: Lead[] = [];
  const done = (id: string) => s.scenesDone.includes(id);
  if (s.chapterEnded) out.push({ text: '1장 완료. 이제 별지도의 빈칸을 마음껏 채워 보자.' });
  if (!done('mars_academy')) out.push({ text: '화성 아레스 항의 성간학회가 에코 신호에 대해 할 말이 있다고 한다.' });
  if (!aboard(s, 'miro') && !done('callisto_miro')) out.push({ text: '목성의 칼리스토 자유항에 솜씨 좋은 기관사가 있다는 소문.' });
  if (has(s, 'seoyun_secret_known') && !done('fleet_wreck')) out.push({ text: '서윤의 함대가 사라진 곳, 궁수자리 방향의 로스 154.' });
  if (!done('bori_tavern') && done('mars_academy')) out.push({ text: '로스 128의 끝등불 전초기지에 강 함장을 아는 노파가 산다.' });
  if (has(s, 'heard_luyten') && !s.discoveries.includes('kang_buoy')) out.push({ text: '강 함장의 마지막 항로: 2017년 인류의 메시지가 향했던 행성.' });
  if (s.discoveries.includes('kang_buoy') && !s.chapterEnded) {
    out.push({ text: '고래자리의 노래', done: has(s, 'key_song') });
    out.push({ text: '가장 늙은 별의 문법', done: has(s, 'key_grammar') });
    out.push({ text: '인디언자리의 등대', done: has(s, 'key_path') });
  }
  if (has(s, 'resonance_blueprint') && s.up.drive < 4) out.push({ text: '공명 드라이브 설계도: 고급 조선소(Mk3 이상 취급)에서 설치할 수 있다.' });
  if (s.up.drive >= 4 && !s.chapterEnded) out.push({ text: '물병자리 방향 40.7광년, 트라피스트-1. 포말하우트에서라면 닿는다.' });
  if (!out.length) out.push({ text: '의뢰를 맡거나, 아직 아무도 가 보지 않은 천체를 탐사해 보자.' });
  return out;
}

export const crewSorted = (s: GameState) => CREW_ORDER.filter((id) => aboard(s, id));
