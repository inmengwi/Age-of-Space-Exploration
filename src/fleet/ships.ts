// Ship classes for fleet battles: the player's Dawn, escorts bought at shipyards,
// pirate, Union and drone ships, and NPC ships that sometimes fight alongside.

export type HullId =
  | 'dawn' | 'corvette' | 'frigate' | 'gunship'
  | 'raider' | 'gunboat' | 'crowship' | 'cutter' | 'ufrigate' | 'drone' | 'freighter' | 'patrol';

export type EscortId = 'corvette' | 'frigate' | 'gunship';

export interface Weapon {
  kind: 'beam' | 'torpedo';
  name: string;
  range: number;
  dmg: number;
  acc: number;
  ammo?: number; // torpedoes per battle
}

export interface HullDef {
  name: string;
  role: string;
  hull: number;
  shield: number;
  regen: number; // shield points restored at the start of its side's turn
  thrust: number; // how far it can change course per turn
  speed: number; // top speed in cells per turn
  evade: number;
  pd: number; // point defence against torpedoes
  weapons: Weapon[];
  shape: 'dawn' | 'dart' | 'arrow' | 'brick' | 'claw' | 'blade' | 'wing' | 'orb' | 'box';
  price?: number; // escorts only
  tier?: number; // shipyard tier needed to buy
  desc?: string;
}

const beam = (range: number, dmg: number, acc: number, name = '빔포'): Weapon => ({ kind: 'beam', name, range, dmg, acc });
const torp = (range: number, dmg: number, acc: number, ammo: number): Weapon => ({ kind: 'torpedo', name: '어뢰', range, dmg, acc, ammo });

export const HULLS: Record<HullId, HullDef> = {
  dawn: { name: '여명호', role: '기함 · 개조 탐사선', hull: 100, shield: 15, regen: 3, thrust: 1, speed: 4, evade: 10, pd: 1, weapons: [beam(5, 12, 80, '함포')], shape: 'dawn' },
  corvette: {
    name: '코르벳', role: '호위 · 고속 경함', hull: 40, shield: 10, regen: 2, thrust: 2, speed: 6, evade: 25, pd: 1, weapons: [beam(4, 11, 82)], shape: 'dart',
    price: 650, tier: 1, desc: '빠르고 몸놀림이 가볍다. 중력 우물을 타고 적의 옆구리로 파고들기 좋다.',
  },
  frigate: {
    name: '프리깃', role: '호위 · 다목적', hull: 70, shield: 18, regen: 3, thrust: 1, speed: 4, evade: 12, pd: 1, weapons: [beam(5, 13, 80), torp(5, 24, 72, 2)], shape: 'arrow',
    price: 1400, tier: 2, desc: '빔포와 어뢰를 함께 단 균형 잡힌 호위함. 어뢰는 앞쪽으로만 쏜다.',
  },
  gunship: {
    name: '포함', role: '호위 · 중포격', hull: 110, shield: 26, regen: 4, thrust: 1, speed: 3, evade: 5, pd: 2, weapons: [beam(6, 22, 76, '중빔포')], shape: 'brick',
    price: 2400, tier: 3, desc: '느리지만 단단하고 사거리가 길다. 한번 붙은 관성을 꺾기 어렵다.',
  },
  raider: { name: '해적 쾌속선', role: '기습 · 경함', hull: 26, shield: 6, regen: 1, thrust: 2, speed: 6, evade: 25, pd: 0, weapons: [beam(4, 11, 78)], shape: 'claw' },
  gunboat: { name: '해적 포함', role: '포격 · 어뢰', hull: 52, shield: 14, regen: 2, thrust: 1, speed: 4, evade: 10, pd: 1, weapons: [beam(5, 14, 76), torp(4, 22, 68, 1)], shape: 'blade' },
  crowship: { name: '「검은 날개」', role: '까마귀단 기함', hull: 72, shield: 16, regen: 3, thrust: 1, speed: 4, evade: 8, pd: 2, weapons: [beam(6, 14, 78), torp(5, 26, 70, 1)], shape: 'wing' },
  cutter: { name: '연합 경비정', role: '추격 · 경함', hull: 34, shield: 14, regen: 2, thrust: 2, speed: 5, evade: 18, pd: 1, weapons: [beam(5, 12, 84)], shape: 'dart' },
  ufrigate: { name: '연합 프리깃', role: '연합 정규 전력', hull: 64, shield: 24, regen: 3, thrust: 1, speed: 4, evade: 10, pd: 2, weapons: [beam(6, 14, 82), torp(5, 24, 72, 2)], shape: 'arrow' },
  drone: { name: '무인 요격기', role: '옛 전쟁의 유물', hull: 12, shield: 0, regen: 0, thrust: 3, speed: 7, evade: 30, pd: 0, weapons: [beam(3, 10, 80, '레이저')], shape: 'orb' },
  freighter: { name: '화물선', role: '보호 대상 · 무장 없음', hull: 100, shield: 10, regen: 2, thrust: 1, speed: 3, evade: 0, pd: 0, weapons: [], shape: 'box' },
  patrol: { name: '화성 순찰함', role: '아군 · 화성 상업동맹', hull: 70, shield: 18, regen: 3, thrust: 1, speed: 5, evade: 12, pd: 1, weapons: [beam(5, 13, 80)], shape: 'arrow' },
};

export const ESCORTS: EscortId[] = ['corvette', 'frigate', 'gunship'];

export const ESCORT_NAMES = ['물총새', '새벽별', '등대지기', '작은곰', '은빛 화살', '바람개비', '수평선', '반딧불', '푸른 돛', '길잡이'];

export type FormationId = 'none' | 'column' | 'line' | 'box' | 'wedge';

export const FORMATIONS: Record<FormationId, { name: string; short: string; desc: string; dots: [number, number][] }> = {
  none: { name: '산개', short: '회피 +10', desc: '대형 없이 흩어진다. 다른 아군과 2칸 넘게 떨어진 함선은 회피 +10. 혼자 싸울 때 유일하게 효과가 있는 대형.', dots: [[0, 0], [2, -2], [3, 1], [1, 3]] },
  column: { name: '종대', short: '추력 +1', desc: '기함 뒤로 길게 늘어선다. 기함 2칸 안의 함선은 추력 +1. 중력 스윙바이와 추격·이탈에 강하다.', dots: [[0, 0], [-1, 0], [-2, 0], [-3, 0]] },
  line: { name: '횡대', short: '빔 명중 +15', desc: '나란히 서서 일제 사격한다. 기함 2칸 안의 함선은 빔 명중 +15.', dots: [[0, 0], [0, -1], [0, 1], [0, 2]] },
  box: { name: '방진', short: '보호막·요격', desc: '서로 감싸며 버틴다. 기함 2칸 안의 함선은 보호막 회복 +3, 그 안에서는 요격(PD)을 나눠 써서 날아오는 어뢰가 잘 빗나간다.', dots: [[0, 0], [1, 1], [1, -1], [2, 0]] },
  wedge: { name: '쐐기', short: '피해 +25%', desc: '기함을 앞세워 돌격한다. 기함 2칸 안의 함선은 주는 피해 +25%, 대신 회피 -10.', dots: [[0, 0], [-1, -1], [-1, 1], [-2, 0]] },
};

export type CmdId = 'formation' | 'course' | 'repair' | 'analysis' | 'jam' | 'volley' | 'evade';
/** Crew commands in the order the command panel shows them. */
export const CREW_CMDS: CmdId[] = ['course', 'repair', 'analysis', 'jam', 'volley', 'evade'];

/** Fleet commands. Crew commands need someone aboard who gives them (CrewDef.cmd). */
export const COMMANDS: Record<CmdId, { name: string; cd: number; desc: string }> = {
  formation: { name: '대형 변경', cd: 0, desc: '함대의 대형을 바꾼다.' },
  course: { name: '항로 계산', cd: 3, desc: '항해 담당이 궤도를 계산한다. 이번 턴 모든 아군 추력 +1.' },
  repair: { name: '긴급 수리', cd: 4, desc: '정비 담당이 가장 많이 다친 아군을 고친다. 선체 +15, 보호막 가득.' },
  analysis: { name: '궤적 분석', cd: 3, desc: '분석 담당이 적의 기동 패턴을 읽는다. 이번 턴 모든 아군 명중 +15.' },
  jam: { name: '전자 교란', cd: 3, desc: '교란 담당이 적 한 척의 사격 관제를 교란한다. 다음 차례에 명중 -30, 어뢰 발사 불가.' },
  volley: { name: '일제 사격', cd: 3, desc: '포술 담당이 사격 박자를 맞춘다. 이번 턴 모든 아군이 주는 피해 +20%.' },
  evade: { name: '회피 기동', cd: 4, desc: '조타 담당이 회피 패턴을 짠다. 다음 아군 차례까지 모든 아군 회피 +15.' },
};
