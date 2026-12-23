// 별지식 rules: which stories of the sky can be heard where, the port quiz and the academies' riddles.
// Everything is kept in GameState.flags, so old saves need no migration:
//   sky:<card> heard · sqz:<card> quiz answered · sq:<quest> taken · sqh:<quest> hint bought · sqd:<quest> solved · sqg:<quest>:<n> goal told
import type { CrewId, GameState, Scene } from './types';
import { BODY_BY_ID, STATIONS, SYSTEM_OF, lightYears, regionOf } from './data/stars';
import { SKY, SKY_BY_ID } from './data/skycards';
import { CHART_LINE, QUIZ_ASKERS, SKY_QUESTS, SKY_TITLES, TELLERS, type SkyCard, type SkyQuest } from './data/skylore';

const flag = (s: GameState, f: string) => s.flags.includes(f);
const pick = <T>(list: T[], rnd: () => number): T => list[Math.min(list.length - 1, Math.floor(rnd() * list.length))];
const hash = (t: string) => [...t].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 2147483647, 7);

// ───── stories

export const skyHeard = (s: GameState, id: string) => flag(s, `sky:${id}`);
export const skyKnown = (s: GameState) => SKY.filter((c) => skyHeard(s, c.id));

/** The unheard story a surveyed body raises: its own first, then the one about its kind. */
export function skyOfBody(s: GameState, body: string): SkyCard | undefined {
  if (!s.surveyed.includes(body)) return undefined;
  const open = SKY.filter((c) => !skyHeard(s, c.id));
  return open.find((c) => 'survey' in c.on && c.on.survey === body) ?? open.find((c) => 'kind' in c.on && c.on.kind === BODY_BY_ID[body].kind);
}

/** The unheard story of the star the ship is at. */
export const skyOfStar = (s: GameState) => SKY.find((c) => 'arrive' in c.on && c.on.arrive === s.system && !skyHeard(s, c.id));

/** Every question the captain could ask right here: the star's, and those of the bodies already surveyed. */
export function skyHere(s: GameState): SkyCard[] {
  const surveyed = s.surveyed.filter((b) => SYSTEM_OF[b] === s.system);
  const kinds = new Set(surveyed.map((b) => BODY_BY_ID[b].kind));
  return SKY.filter((c) => !skyHeard(s, c.id) && (
    'arrive' in c.on ? c.on.arrive === s.system : 'survey' in c.on ? surveyed.includes(c.on.survey) : 'kind' in c.on ? kinds.has(c.on.kind) : false));
}

/** A story for a quiet night watch, or for the first time fuel is skimmed (`skim`). */
export function skyWatch(s: GameState, when: 'jump' | 'deep' | 'skim', rnd = Math.random): SkyCard | undefined {
  const open = SKY.filter((c) => 'watch' in c.on && !skyHeard(s, c.id) && (when === 'skim' ? c.on.need === 'skim' : !c.on.need || c.on.need === when));
  return pick(open.filter((c) => when === 'deep' && 'watch' in c.on && c.on.need === 'deep'), rnd) ?? pick(open, rnd);
}

/** Who tells it: a shipmate aboard who knows this kind of thing, or the notes in the chart's margin. */
export function skyTeller(s: GameState, card: SkyCard, rnd = Math.random): { who?: CrewId; line: string } {
  const t = pick(TELLERS.filter((x) => s.crew.includes(x.id) && x.cats.includes(card.cat)), rnd);
  return t ? { who: t.id, line: pick(t.lines, rnd) } : { line: CHART_LINE };
}

/** The story as a one-page scene. `before` puts a page in front whose question opens it (survey reports). */
export function skyScene(s: GameState, card: SkyCard, before?: { title: string; text: string }, rnd = Math.random): Scene {
  const t = skyTeller(s, card, rnd);
  const told = { ...(t.who ? { speaker: t.who } : {}), text: `${t.line}\n${card.text}`, effect: { set: [`sky:${card.id}`] } };
  return {
    id: `_sky_${card.id}`, title: before?.title ?? `별 이야기 · ${card.title}`, trigger: 'travel', once: false, start: before ? 'a' : 'b',
    nodes: { ...(before ? { a: { text: before.text, choices: [{ text: card.ask, next: 'b' }, { text: '기록만 남기고 넘어간다' }] } } : {}), b: told },
  };
}

/** Where an unheard story waits, for the journal. Never spoils an unvisited star's story. */
export function skyWhere(s: GameState, c: SkyCard, names: { system: (id: string) => string; kind: (k: string) => string }): string {
  if ('arrive' in c.on) return `${names.system(c.on.arrive)}에서`;
  if ('survey' in c.on) return s.visited.includes(SYSTEM_OF[c.on.survey]) ? `${BODY_BY_ID[c.on.survey].name}을(를) 탐사하면` : `${names.system(SYSTEM_OF[c.on.survey])}의 천체를 탐사하면`;
  if ('kind' in c.on) return `${names.kind(c.on.kind)} 종류의 천체를 탐사하면`;
  return c.on.need === 'skim' ? '연료를 채집할 때' : c.on.need === 'deep' ? '심우주 도약의 항해 당직에' : '도약 중의 조용한 항해 당직에';
}

// ───── quiz at the ports

export const QUIZ_EVERY = 6;
const QUIZ_PAY = { first: 45, again: 15 };

export interface PortQuiz { card: SkyCard; who: string; line: string; options: string[] }

/** Someone at the port has a question about a story the captain already heard. */
export function portQuiz(s: GameState, station: string): PortQuiz | undefined {
  const last = s.tally[`quiz:${station}`];
  if (last !== undefined && s.day - last < QUIZ_EVERY) return undefined;
  const known = skyKnown(s);
  if (known.length < 3) return undefined;
  const fresh = known.filter((c) => !flag(s, `sqz:${c.id}`));
  const pool = fresh.length ? fresh : known;
  // the same question waits until it is answered: seeded by the port and its last quiz, not by the redraw
  const seed = hash(`${station}:${last ?? 0}:${Math.floor(s.day / QUIZ_EVERY)}`);
  const card = pool[seed % pool.length];
  const options = [card.quiz.a, ...card.quiz.wrong].sort((a, b) => hash(`${a}${seed}`) - hash(`${b}${seed}`));
  return { card, ...QUIZ_ASKERS[seed % QUIZ_ASKERS.length], options };
}

export function answerQuiz(s: GameState, station: string, card: SkyCard, answer: string): { ok: boolean; notes: string[] } {
  s.tally[`quiz:${station}`] = s.day;
  if (answer !== card.quiz.a) return { ok: false, notes: [] };
  const first = !flag(s, `sqz:${card.id}`);
  const pay = first ? QUIZ_PAY.first : QUIZ_PAY.again;
  s.res.credits += pay;
  if (first) {
    s.flags.push(`sqz:${card.id}`);
    s.fame += 1;
  }
  return { ok: true, notes: [`크레딧 +${pay}`, ...(first ? ['명성 +1'] : [])] };
}

// ───── riddles of the academies

export const QUEST_MAX = 3;
export const HINT_PRICE = 40;

export const questTaken = (s: GameState, q: SkyQuest) => flag(s, `sq:${q.id}`) && !questSolved(s, q);
export const questSolved = (s: GameState, q: SkyQuest) => flag(s, `sqd:${q.id}`);
export const questHinted = (s: GameState, q: SkyQuest) => flag(s, `sqh:${q.id}`);
export const goalMet = (s: GameState, g: SkyQuest['goals'][number]) => (g.visit ? s.visited.includes(g.visit) : s.surveyed.includes(g.survey!));
export const questReady = (s: GameState, q: SkyQuest) => questTaken(s, q) && q.goals.every((g) => goalMet(s, g));
export const questsOpen = (s: GameState) => SKY_QUESTS.filter((q) => questTaken(s, q));
export const questOffers = (s: GameState) =>
  SKY_QUESTS.filter((q) => !flag(s, `sq:${q.id}`) && (!q.deep || s.up.deep > 0 || regionOf(s.system) !== 'local')).slice(0, 3);

export function takeQuest(s: GameState, q: SkyQuest): string | undefined {
  if (questsOpen(s).length >= QUEST_MAX) return `수수께끼는 한 번에 ${QUEST_MAX}개까지 맡을 수 있다`;
  s.flags.push(`sq:${q.id}`);
  // a goal reached before the riddle was heard counts, without announcing it
  q.goals.forEach((g, i) => { if (goalMet(s, g)) s.flags.push(`sqg:${q.id}:${i}`); });
  return undefined;
}

export function buyHint(s: GameState, q: SkyQuest): string | undefined {
  if (s.res.credits < HINT_PRICE) return '크레딧이 부족하다';
  s.res.credits -= HINT_PRICE;
  s.flags.push(`sqh:${q.id}`);
  return undefined;
}

export function solveQuest(s: GameState, q: SkyQuest): string[] {
  if (!questReady(s, q)) return [];
  s.flags.push(`sqd:${q.id}`);
  s.res.credits += q.reward;
  s.fame += q.fame;
  s.journal.push({ day: s.day, text: `학회의 별 수수께끼 「${q.title}」을(를) 풀었다.` });
  return [`크레딧 +${q.reward}`, `명성 +${q.fame}`];
}

const academies = STATIONS.filter((b) => BODY_BY_ID[b].station!.services.includes('academy'));
export const nearestAcademy = (s: GameState) =>
  [...academies].sort((a, b) => lightYears(s.system, SYSTEM_OF[a]) - lightYears(s.system, SYSTEM_OF[b]))[0];

/** One line per riddle for the mission panel; it only points at a star once the hint is bought or the answer is ready. */
export function questLeads(s: GameState): { text: string; at?: string }[] {
  return questsOpen(s).map((q) => {
    if (questReady(s, q)) return { text: `별 수수께끼 「${q.title}」: 답을 찾았다. 학회에 알리자.`, at: nearestAcademy(s) };
    const left = q.goals.filter((g) => !goalMet(s, g));
    const n = q.goals.length > 1 ? ` (${q.goals.length - left.length}/${q.goals.length})` : '';
    const place = (g: SkyQuest['goals'][number]) => g.visit ?? g.survey!;
    const next = questHinted(s, q)
      ? [...left].sort((a, b) => lightYears(s.system, SYSTEM_OF[place(a)] ?? place(a)) - lightYears(s.system, SYSTEM_OF[place(b)] ?? place(b)))[0]
      : left[0];
    return { text: `별 수수께끼 「${q.title}」${n}: ${next.clue}`, ...(questHinted(s, q) ? { at: place(next) } : {}) };
  });
}

/** What changed since the last look: riddle goals reached, and titles for the stories heard. */
export function skyNews(s: GameState): string[] {
  const out: string[] = [];
  for (const q of questsOpen(s)) {
    q.goals.forEach((g, i) => {
      if (!goalMet(s, g) || flag(s, `sqg:${q.id}:${i}`)) return;
      s.flags.push(`sqg:${q.id}:${i}`);
      out.push(questReady(s, q) ? `별 수수께끼 「${q.title}」의 답을 찾았다! 학회에 알리자` : `별 수수께끼 「${q.title}」의 단서를 찾았다`);
    });
  }
  const n = skyKnown(s).length;
  for (const t of SKY_TITLES) {
    if (n < t.n || flag(s, `skt:${t.n}`)) continue;
    s.flags.push(`skt:${t.n}`);
    s.fame += t.fame;
    s.journal.push({ day: s.day, text: `별 이야기 ${t.n}편을 모아 「${t.name}」(이)라 불리게 되었다.` });
    out.push(`별 이야기 ${t.n}편 · 칭호 「${t.name}」 · 명성 +${t.fame}`);
  }
  return out;
}

export const skyTitle = (s: GameState) => [...SKY_TITLES].reverse().find((t) => skyKnown(s).length >= t.n);
export { SKY, SKY_BY_ID };
