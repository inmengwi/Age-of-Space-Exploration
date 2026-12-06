import type { Cond, CrewId, Effect, GameState, GoodId, ResourceId, Scene, StarSystem } from './types';
import { CREW, CREW_ORDER } from './data/crew';
import { CAPS, DISCOVERIES, FACTIONS, GOODS, SYSTEM_BY_ID } from './data/world';
import { STORY } from './data/story';
import { EVENTS, TALKS } from './data/talks';

export const ALL_SCENES: Scene[] = [...STORY, ...TALKS, ...EVENTS];
export const SCENE_BY_ID: Record<string, Scene> = Object.fromEntries(ALL_SCENES.map((s) => [s.id, s]));

const SAVE_KEY = 'aose-save-v1';

export function newGame(): GameState {
  return {
    version: 1,
    day: 1,
    location: 'luna',
    lastPort: 'luna',
    res: { credits: 600, fuel: 40, food: 50, hull: 100 },
    cargo: { water: 0, alloy: 0, medicine: 0, relic: 0 },
    crew: [],
    affinity: { seoyun: 0, miro: 0, elias: 0, noa: 0 },
    rep: { earth: 0, mars: 0, jupiter: 0 },
    flags: [],
    revealed: ['luna', 'ares', 'belt', 'callisto', 'gate'],
    visited: ['luna'],
    scenesDone: [],
    discoveries: [],
    reported: [],
    journal: [],
    chapterEnded: false,
  };
}

export function save(s: GameState): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(s));
  } catch {
    /* storage may be unavailable (private mode); the game still plays */
  }
}

export function load(): GameState | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as GameState;
    return s.version === 1 ? s : null;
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

export const has = (s: GameState, flag: string) => s.flags.includes(flag);
export const aboard = (s: GameState, id: CrewId) => s.crew.includes(id);

export function check(s: GameState, c?: Cond): boolean {
  if (!c) return true;
  if (c.flag && !has(s, c.flag)) return false;
  if (c.notFlag && has(s, c.notFlag)) return false;
  if (c.crew && !aboard(s, c.crew)) return false;
  if (c.notCrew && aboard(s, c.notCrew)) return false;
  if (c.affinity && (!aboard(s, c.affinity.id) || s.affinity[c.affinity.id] < c.affinity.min)) return false;
  if (c.min) {
    for (const [k, v] of Object.entries(c.min) as [ResourceId, number][]) if (s.res[k] < v) return false;
  }
  if (c.at && s.location !== c.at) return false;
  if (c.visited && !s.visited.includes(c.visited)) return false;
  return true;
}

const RES_NAME: Record<ResourceId, string> = { credits: '크레딧', fuel: '연료', food: '식량', hull: '선체' };
const sign = (n: number) => (n > 0 ? `+${n}` : `${n}`);

export function addLog(s: GameState, text: string): void {
  s.journal.push({ day: s.day, text });
}

/** Applies an effect and returns short notices for the player ("+300 크레딧"). */
export function apply(s: GameState, e?: Effect): string[] {
  if (!e) return [];
  const out: string[] = [];
  if (e.res) {
    for (const [k, v] of Object.entries(e.res) as [ResourceId, number][]) {
      const cap = k === 'credits' ? Infinity : CAPS[k];
      const before = s.res[k];
      s.res[k] = Math.max(0, Math.min(cap, before + v));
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
    for (const [k, v] of Object.entries(e.rep) as [keyof typeof FACTIONS, number][]) {
      s.rep[k] += v;
      out.push(`${FACTIONS[k].name} 평판 ${sign(v)}`);
    }
  }
  for (const f of e.set ?? []) if (!has(s, f)) s.flags.push(f);
  for (const f of e.unset ?? []) s.flags = s.flags.filter((x) => x !== f);
  for (const id of e.reveal ?? []) {
    if (!s.revealed.includes(id)) {
      s.revealed.push(id);
      out.push(`새 항로: ${SYSTEM_BY_ID[id].name}`);
    }
  }
  if (e.discover && !s.discoveries.includes(e.discover)) {
    s.discoveries.push(e.discover);
    out.push(`발견: ${DISCOVERIES[e.discover].name}`);
  }
  if (e.cargo) {
    for (const [k, v] of Object.entries(e.cargo) as [GoodId, number][]) {
      const before = s.cargo[k];
      s.cargo[k] = Math.max(0, before + Math.min(v, cargoFree(s)));
      const diff = s.cargo[k] - before;
      if (diff) out.push(`${GOODS[k].name} ${sign(diff)}`);
    }
  }
  if (e.log) addLog(s, e.log);
  if (e.endChapter) s.chapterEnded = true;
  return out;
}

export const cargoUsed = (s: GameState) => Object.values(s.cargo).reduce((a, b) => a + b, 0);
export const cargoFree = (s: GameState) => CAPS.cargo - cargoUsed(s);

// ───────────────────────────── travel

export function distance(a: StarSystem, b: StarSystem): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/** Captain plus crew; two crew eat like one ration unit (keeps long voyages affordable). */
export const foodPerDay = (s: GameState) => 1 + Math.ceil(s.crew.length / 2);

export function travelCost(s: GameState, toId: string) {
  const from = SYSTEM_BY_ID[s.location];
  const to = SYSTEM_BY_ID[toId];
  const days = Math.max(1, Math.round(distance(from, to) / 60));
  return { days, fuel: days * 2, food: days * foodPerDay(s) };
}

export function canTravel(s: GameState, toId: string): { ok: boolean; reason?: string } {
  const from = SYSTEM_BY_ID[s.location];
  const to = SYSTEM_BY_ID[toId];
  if (!from.links.includes(toId) || !s.revealed.includes(toId)) return { ok: false, reason: '직접 이어진 항로가 없다.' };
  if (to.enter && !check(s, to.enter.cond)) return { ok: false, reason: to.enter.hint };
  const c = travelCost(s, toId);
  if (s.res.fuel < c.fuel) return { ok: false, reason: '연료가 부족하다.' };
  return { ok: true };
}

/** True when the ship cannot reach any neighbour on its current fuel. */
export function isStranded(s: GameState): boolean {
  const here = SYSTEM_BY_ID[s.location];
  return here.links.filter((id) => s.revealed.includes(id)).every((id) => s.res.fuel < travelCost(s, id).fuel);
}

/** Moves the ship and pays the trip. Returns notices. */
export function arrive(s: GameState, toId: string): string[] {
  const c = travelCost(s, toId);
  const out: string[] = [];
  s.res.fuel -= c.fuel;
  s.day += c.days;
  if (s.res.food >= c.food) {
    s.res.food -= c.food;
  } else {
    s.res.food = 0;
    for (const id of s.crew) s.affinity[id] = Math.max(-5, s.affinity[id] - 2);
    addLog(s, '식량이 떨어져 굶주린 채 항해했다. 승무원들의 신뢰가 떨어졌다.');
    out.push('식량 부족! 모두의 신뢰 ▼');
  }
  s.location = toId;
  const sys = SYSTEM_BY_ID[toId];
  if (sys.kind === 'port') s.lastPort = toId;
  if (!s.visited.includes(toId)) s.visited.push(toId);
  // Arriving somewhere shows the lanes leading on from it (story-only systems stay hidden).
  for (const id of sys.links) if (!SYSTEM_BY_ID[id].storyOnly && !s.revealed.includes(id)) s.revealed.push(id);
  return out;
}

/** Dock work: a safety net so a broke captain can always earn their way back out. */
export const ODD_JOB = { days: 2, pay: 90 };
export function oddJob(s: GameState): void {
  s.day += ODD_JOB.days;
  s.res.credits += ODD_JOB.pay;
  s.res.food = Math.max(0, s.res.food - ODD_JOB.days * foodPerDay(s));
}

export function rescue(s: GameState): void {
  s.location = s.lastPort;
  s.res.credits = Math.floor(s.res.credits * 0.7);
  s.res.hull = Math.max(s.res.hull, 35);
  s.res.fuel = Math.max(s.res.fuel, 12);
  s.res.food = Math.max(s.res.food, 15);
  s.day += 6;
  for (const id of s.crew) s.affinity[id] = Math.max(-5, s.affinity[id] - 1);
  addLog(s, `조난 끝에 화물선에 예인되어 ${SYSTEM_BY_ID[s.lastPort].name}(으)로 돌아왔다. 예인비로 크레딧 30%를 잃었다.`);
}

// ───────────────────────────── scene selection

const isOnce = (sc: Scene) => sc.once ?? sc.trigger !== 'travel';
export const sceneAvailable = (s: GameState, sc: Scene) =>
  !(isOnce(sc) && s.scenesDone.includes(sc.id)) && check(s, sc.cond) && (!sc.at || sc.at === s.location);

const byPriority = (a: Scene, b: Scene) => (b.priority ?? 0) - (a.priority ?? 0);

/** Scenes that play automatically when arriving: arrive scenes plus major (priority ≥ 50) port scenes. */
export function arrivalScenes(s: GameState): Scene[] {
  return ALL_SCENES.filter(
    (sc) => (sc.trigger === 'arrive' || (sc.trigger === 'port' && (sc.priority ?? 0) >= 50)) && sc.at === s.location && sceneAvailable(s, sc),
  ).sort(byPriority);
}

export function portScenes(s: GameState): Scene[] {
  return ALL_SCENES.filter((sc) => sc.trigger === 'port' && sc.at === s.location && sceneAvailable(s, sc)).sort(byPriority);
}

export function crewTalk(s: GameState, id: CrewId): Scene | undefined {
  if (!aboard(s, id)) return undefined;
  return ALL_SCENES.find((sc) => sc.trigger === 'crew' && sc.crew === id && sceneAvailable(s, sc));
}

export function pickTravelEvent(s: GameState, toId: string, rnd = Math.random): Scene | undefined {
  const pool = ALL_SCENES.filter((sc) => sc.trigger === 'travel' && sceneAvailable(s, sc));
  const forced = pool.filter((sc) => (sc.priority ?? 0) > 0).sort(byPriority)[0];
  if (forced) return forced;
  const chance = 0.4 + (SYSTEM_BY_ID[toId].danger ?? 0);
  if (rnd() > chance) return undefined;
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

// ───────────────────────────── objective

export function objective(s: GameState): { main: string; hints: string[] } {
  const hints: string[] = [];
  let main: string;
  if (s.chapterEnded) main = '1장 완료! 자유롭게 항해하며 남은 이야기를 찾아보자.';
  else if (!s.scenesDone.includes('ares_academy')) main = '아레스 항의 화성 성간학회를 찾아가자.';
  else if (!has(s, 'gate_permit')) main = '관문 통행 허가를 구하자. 칼리스토 자유항에 방법이 있을지 모른다.';
  else if (!has(s, 'crossed_gate')) {
    main = '헬리오포즈 관문을 넘자.';
    if (!aboard(s, 'miro')) hints.push('칼리스토 자유항에 실력 좋은 기관사가 있다는 소문이 있다.');
  } else if (!has(s, 'kang_chip')) main = '끝등불 전초기지를 찾아가자.';
  else if (!has(s, 'echo_route')) {
    main = has(s, 'nebula_drive') ? '경계성운을 건너 에코의 근원을 찾자.' : '경계성운에 들어갈 엔진 개조를 구하자.';
    if (!has(s, 'nebula_drive')) hints.push('제7함대의 잔해나 해적들의 소굴에 성운용 위상 코일이 있을지 모른다.');
  } else main = '에코 지점으로 가자.';

  if (has(s, 'kang_chip') && !s.chapterEnded) {
    const mark = (ok: boolean) => (ok ? '✓' : '·');
    hints.push(`${mark(has(s, 'whale_song'))} 고래의 노래   ${mark(has(s, 'echo_grammar'))} 정원의 문법   ${mark(has(s, 'beacon_lit'))} 등대의 길`);
  }
  return { main, hints };
}

export function crewSorted(s: GameState): CrewId[] {
  return CREW_ORDER.filter((id) => aboard(s, id));
}
