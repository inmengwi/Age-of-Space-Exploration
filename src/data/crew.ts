import type { CrewDef, CrewId, Perk, PerkKind } from '../types';
import { MATES } from './mates';

/** How each perk reads in the crew panel. Fractions are shown as percent. */
export const PERK_TEXT: Record<PerkKind, (v: number) => string> = {
  range: (v) => `도약 거리 +${v}광년`,
  fuel: (v) => `도약 연료 -${pct(v)}%`,
  skim: (v) => `연료 채집량 +${pct(v)}%`,
  survey: (v) => `탐사 자료 가치 +${pct(v)}%`,
  story: () => '이야기가 숨은 천체를 알아챈다 (✦ 표시)',
  trade: (v) => `교역 시세 ${pct(v)}% 유리`,
  repair: (v) => `수리비 -${pct(v)}%`,
  food: (v) => `식량 소비 -${pct(v)}%`,
  surveyDays: (v) => `탐사 기간 -${v}일`,
  contract: (v) => `의뢰 보수 +${pct(v)}%`,
  deep: (v) => `심우주 도약 연료·기간 -${pct(v)}%`,
  flare: (v) => `항성 플레어 피해 -${pct(v)}%`,
  fame: (v) => `탐사할 때 명성 +${v}`,
  broker: (v) => `자료 중개상 값 +${pct(v)}%p`,
  shipyard: (v) => `조선소 개조비 -${pct(v)}%`,
  gear: (v) => `백병전 대원 장비 +${v}단계`,
  xp: (v) => `전투 경험치 +${pct(v)}%`,
  mend: (v) => `도약할 때마다 선체 +${v}`,
  tank: (v) => `연료 탱크 +${v}`,
  cargo: (v) => `화물칸 +${v}칸`,
  gunnery: (v) => `함대전 명중 +${v}`,
  evasion: (v) => `함대전 회피 +${v}`,
  trust: () => '굶주림·조난에도 동료들의 신뢰가 흔들리지 않는다',
  labor: (v) => `정거장 부두 일감 +${v}교대 · 품삯 +20%`,
};
const pct = (v: number) => Math.round(v * 100);

/** Perks that count whole steps (days, cells, hull points…): a bond adds half again, rounded up. */
export const WHOLE_PERKS = new Set<PerkKind>(['surveyDays', 'fame', 'gear', 'mend', 'tank', 'cargo', 'gunnery', 'evasion', 'labor']);
/** On/off perks: a bond changes nothing. */
export const FLAG_PERKS = new Set<PerkKind>(['story', 'trust']);

export const perkText = (perks: Perk[]) =>
  perks.map((p) => PERK_TEXT[p.kind](p.value) + (p.minTrust ? ` (신뢰 ${p.minTrust} 이상)` : '')).join(', ');

const core = (c: Omit<CrewDef, 'perk' | 'core'>): CrewDef => ({ ...c, perk: perkText(c.perks), core: true });

const CORE: CrewDef[] = [
  core({
    id: 'seoyun', name: '한서윤', role: '항해사', color: '#6fc3ff', portrait: '서', cmd: 'course',
    perks: [{ kind: 'range', value: 1 }],
    bio: '지구연합 제7함대의 전직 조종사. 함대가 로스 154에서 사라졌을 때 유일하게 살아 돌아왔고, "전선 이탈" 혐의로 불명예 제대했다. 말수가 적고 별을 읽는 눈이 정확하다.',
  }),
  core({
    id: 'miro', name: '미로 카탄', role: '기관사', color: '#ffb35c', portrait: '미', cmd: 'repair',
    perks: [{ kind: 'fuel', value: 0.2 }, { kind: 'skim', value: 0.5 }, { kind: 'shipyard', value: 0.2, minTrust: 4 }],
    bio: '목성권 칼리스토 자유항 뒷골목에서 자란 정비공. 엔진 소리만 듣고도 고장을 맞힌다. 언젠가 자기 손으로 만든 배를 띄우는 게 꿈이지만, 지금은 고리상회에 진 빚부터 갚아야 한다.',
  }),
  core({
    id: 'elias', name: '엘리아스 벤', role: '언어학자', color: '#9be38a', portrait: '엘', cmd: 'analysis',
    perks: [{ kind: 'survey', value: 0.4 }],
    bio: '화성 성간학회의 젊은 언어학자. "에코 신호는 잡음이 아니라 언어다"라고 주장했다가 학회의 웃음거리가 됐다. 낡은 노트와 끝없는 질문을 들고 다닌다.',
  }),
  core({
    id: 'noa', name: '노아', role: '밀항자', color: '#f28bd3', portrait: '노', cmd: 'jam',
    perks: [{ kind: 'story', value: 1 }],
    bio: '로스 128의 끝등불 전초기지에서 할머니와 사는 열다섯 살 소녀. 꿈속에서 들리는 노래를 흥얼거린다. 그 노래가 에코 신호와 같은 선율이라는 걸 아는 사람은 아직 없다.',
  }),
];

const MATE_DEFS: CrewDef[] = MATES.map((m) => {
  const perks: Perk[] = [{ kind: m.perk[0], value: m.perk[1] }];
  return {
    id: m.id, name: m.name, role: m.role, color: m.color, bio: m.bio, portrait: [...m.name][0],
    perks, perk: perkText(perks), home: m.home, quest: m.quest, cmd: m.cmd,
  };
});

export const CREW: Record<CrewId, CrewDef> = Object.fromEntries([...CORE, ...MATE_DEFS].map((c) => [c.id, c]));
/** The four of chapter 1 first, then shipmates in the order the galaxy reveals them. */
export const CREW_ORDER: CrewId[] = [...CORE, ...MATE_DEFS].map((c) => c.id);
export const CORE_CREW: CrewId[] = CORE.map((c) => c.id);
export const CAPTAIN_NAME = '함장';
