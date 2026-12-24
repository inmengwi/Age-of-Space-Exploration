// Unit classes for the tactical battles. Allies are the captain and the crew aboard;
// enemies come from the battle spec. Stats grow with level.

import type { UnitKey } from '../types';
import { type Arch, MATES } from '../data/mates';
export type { UnitKey };
export type EnemyType = 'thug' | 'gunner' | 'boss' | 'drone' | 'mech' | 'soldier' | 'sentinel' | 'scav' | 'brawler';
export type ClassId = UnitKey | EnemyType | 'turret';
export type SkillId = 'rally' | 'snipe' | 'turret' | 'aid' | 'jam' | 'charge' | 'shield';
/** ring/blast/boom/order are announced a turn ahead; watch, ambush and shove are traits. */
export type SpecialId = 'ring' | 'blast' | 'boom' | 'order' | 'watch' | 'ambush' | 'shove';

export interface Stats {
  hp: number;
  atk: number;
  def: number;
  mov: number;
  rmin: number;
  rmax: number;
  acc: number;
  eva: number;
}

export interface ClassDef extends Stats {
  name: string; // shown on the unit card
  role: string;
  face: string; // portrait key (crew id, speaker face, or robot icon)
  skill?: SkillId;
  flying?: boolean; // crosses open space and ignores hazards
  heavy?: boolean; // can't be shoved
  /** Enemy special: a telegraphed move shown a turn ahead (see engine plans), or a passive trait. */
  special?: SpecialId;
  growth: { hp: number; atk: number; def: number }; // per level
  ai?: 'hunt' | 'guard' | 'still';
}

export const CLASSES: Record<ClassId, ClassDef> = {
  captain: { name: '함장', role: '지휘관 · 권총', face: 'hero', hp: 24, atk: 7, def: 3, mov: 4, rmin: 1, rmax: 2, acc: 88, eva: 10, skill: 'rally', growth: { hp: 3, atk: 1, def: 0.5 } },
  seoyun: { name: '한서윤', role: '항해사 · 소총', face: 'seoyun', hp: 20, atk: 8, def: 2, mov: 5, rmin: 2, rmax: 4, acc: 92, eva: 15, skill: 'snipe', growth: { hp: 2, atk: 1.2, def: 0.4 } },
  miro: { name: '미로', role: '기관사 · 아크 공구', face: 'miro', hp: 26, atk: 7, def: 4, mov: 4, rmin: 1, rmax: 1, acc: 85, eva: 5, skill: 'turret', growth: { hp: 3, atk: 1, def: 0.7 }, heavy: true },
  elias: { name: '엘리아스', role: '학자 · 분석 사격', face: 'elias', hp: 17, atk: 5, def: 1, mov: 4, rmin: 1, rmax: 3, acc: 88, eva: 10, skill: 'aid', growth: { hp: 2, atk: 0.8, def: 0.4 } },
  noa: { name: '노아', role: '밀항자 · 전기 충격기', face: 'noa', hp: 16, atk: 5, def: 1, mov: 5, rmin: 1, rmax: 2, acc: 88, eva: 30, skill: 'jam', growth: { hp: 2, atk: 0.8, def: 0.3 } },
  turret: { name: '자동 포탑', role: '미로가 설치한 포탑', face: 'turret', hp: 12, atk: 6, def: 2, mov: 0, rmin: 1, rmax: 3, acc: 85, eva: 0, growth: { hp: 2, atk: 0.8, def: 0.3 }, heavy: true },

  thug: { name: '해적 깡패', role: '근접 · 쇠막대', face: 'thug', hp: 18, atk: 7, def: 2, mov: 4, rmin: 1, rmax: 1, acc: 80, eva: 10, growth: { hp: 2, atk: 0.8, def: 0.4 }, ai: 'hunt', special: 'shove' },
  brawler: { name: '주정뱅이 싸움꾼', role: '근접 · 맨주먹', face: 'captain', hp: 16, atk: 6, def: 1, mov: 4, rmin: 1, rmax: 1, acc: 78, eva: 10, growth: { hp: 2, atk: 0.7, def: 0.3 }, ai: 'hunt', special: 'shove' },
  gunner: { name: '해적 사수', role: '원거리 · 산탄총', face: 'pirate', hp: 14, atk: 7, def: 1, mov: 4, rmin: 2, rmax: 3, acc: 80, eva: 10, growth: { hp: 2, atk: 0.8, def: 0.3 }, ai: 'hunt', special: 'blast' },
  boss: { name: '해적 두목', role: '두목 · 플라스마 커틀러스', face: 'boss', hp: 30, atk: 8, def: 3, mov: 4, rmin: 1, rmax: 2, acc: 85, eva: 10, growth: { hp: 3, atk: 1, def: 0.5 }, ai: 'guard', heavy: true, special: 'order' },
  drone: { name: '경비 드론', role: '비행 · 레이저', face: 'drone', hp: 11, atk: 6, def: 1, mov: 6, rmin: 1, rmax: 2, acc: 85, eva: 25, flying: true, growth: { hp: 1.5, atk: 0.8, def: 0.3 }, ai: 'hunt', special: 'boom' },
  mech: { name: '경비 로봇', role: '중장갑 · 유압 팔', face: 'mech', hp: 30, atk: 8, def: 5, mov: 3, rmin: 1, rmax: 1, acc: 75, eva: 0, growth: { hp: 3, atk: 0.8, def: 0.6 }, ai: 'hunt', heavy: true, special: 'shove' },
  soldier: { name: '연합 보안대원', role: '원거리 · 제압 소총', face: 'soldier', hp: 17, atk: 6, def: 2, mov: 4, rmin: 1, rmax: 3, acc: 85, eva: 10, growth: { hp: 2, atk: 0.8, def: 0.5 }, ai: 'hunt', special: 'watch' },
  sentinel: { name: '고대 파수꾼', role: '수호자 · 빛의 고리', face: 'sentinel', hp: 38, atk: 8, def: 4, mov: 2, rmin: 1, rmax: 3, acc: 80, eva: 0, growth: { hp: 4, atk: 1, def: 0.5 }, ai: 'guard', heavy: true, special: 'ring' },
  scav: { name: '도굴꾼', role: '기습 · 절단기', face: 'scav', hp: 15, atk: 6, def: 2, mov: 5, rmin: 1, rmax: 2, acc: 80, eva: 15, growth: { hp: 2, atk: 0.8, def: 0.4 }, ai: 'hunt', special: 'ambush' },
};

/** Battle archetypes of the shipmates (data/mates). */
export const ARCHETYPES: Record<Arch, Stats & { label: string; growth: ClassDef['growth'] }> = {
  rifle: { label: '사수', hp: 19, atk: 8, def: 2, mov: 4, rmin: 2, rmax: 4, acc: 90, eva: 12, growth: { hp: 2, atk: 1.1, def: 0.4 } },
  heavy: { label: '중화기', hp: 26, atk: 9, def: 3, mov: 3, rmin: 1, rmax: 3, acc: 80, eva: 5, growth: { hp: 3, atk: 1, def: 0.6 } },
  blade: { label: '돌격', hp: 22, atk: 9, def: 2, mov: 5, rmin: 1, rmax: 1, acc: 88, eva: 18, growth: { hp: 2.5, atk: 1.1, def: 0.4 } },
  scout: { label: '척후', hp: 16, atk: 6, def: 1, mov: 6, rmin: 1, rmax: 2, acc: 88, eva: 28, growth: { hp: 2, atk: 0.8, def: 0.3 } },
  tech: { label: '기술', hp: 22, atk: 6, def: 3, mov: 4, rmin: 1, rmax: 2, acc: 85, eva: 8, growth: { hp: 2.5, atk: 0.9, def: 0.6 } },
  medic: { label: '의무', hp: 18, atk: 5, def: 2, mov: 4, rmin: 1, rmax: 3, acc: 86, eva: 12, growth: { hp: 2, atk: 0.8, def: 0.4 } },
  guard: { label: '방어', hp: 30, atk: 6, def: 5, mov: 3, rmin: 1, rmax: 1, acc: 82, eva: 0, growth: { hp: 3.5, atk: 0.8, def: 0.8 } },
};
for (const m of MATES) {
  const { label: _label, ...a } = ARCHETYPES[m.arch];
  CLASSES[m.id] = { ...a, name: m.name, role: `${m.role} · ${m.weapon}`, face: m.id, skill: m.skill, heavy: m.arch === 'guard' || m.arch === 'heavy' };
}

export interface SkillDef {
  name: string;
  desc: string;
  cd: number; // turns before it can be used again
  range: [number, number];
  target: 'ally' | 'enemy' | 'empty';
}

export const SKILLS: Record<SkillId, SkillDef> = {
  rally: { name: '지휘', desc: '3칸 안의 동료 하나가 이번 턴에 한 번 더 움직이고 행동한다.', cd: 4, range: [1, 3], target: 'ally' },
  snipe: { name: '저격', desc: '2~6칸 거리의 적을 공격력 +6, 명중 +10으로 쏜다. 반격을 받지 않는다.', cd: 3, range: [2, 6], target: 'enemy' },
  turret: { name: '포탑 설치', desc: '바로 옆 빈칸에 자동 포탑을 세운다. 포탑은 움직이지 못하지만 1~3칸을 쏜다.', cd: 4, range: [1, 1], target: 'empty' },
  aid: { name: '응급 처치', desc: '바로 옆 동료의 체력을 10 + 레벨×2 회복한다.', cd: 2, range: [1, 1], target: 'ally' },
  jam: { name: '교란', desc: '3칸 안의 적 하나를 감전시켜 다음 차례를 쉬게 한다. 기계에게는 두 차례.', cd: 3, range: [1, 3], target: 'enemy' },
  charge: { name: '돌격', desc: '바로 옆의 적을 공격력 +5, 명중 +5로 벤다. 반격을 받지 않는다.', cd: 3, range: [1, 1], target: 'enemy' },
  shield: { name: '방벽', desc: '2칸 안의 동료 하나에게 다음 차례까지 방어 +4를 준다.', cd: 3, range: [1, 2], target: 'ally' },
};
/** Skills that are attacks: no counter, with a bonus. */
export const STRIKE_SKILLS: Partial<Record<SkillId, { atk: number; acc: number }>> = { snipe: { atk: 6, acc: 10 }, charge: { atk: 5, acc: 5 } };

export interface SpecialDef { name: string; desc: string; cd: number }
/** Enemy specials, shown on the unit card. cd counts enemy phases between uses. */
export const SPECIALS: Record<SpecialId, SpecialDef> = {
  ring: { name: '빛의 고리', desc: '한 차례 동안 빛을 모은 뒤, 다음 차례에 2칸 안의 모두를 태운다. 표시된 칸에서 벗어나거나 교란으로 끊어라.', cd: 3 },
  blast: { name: '산탄 조준', desc: '한 사람을 겨누고 다음 차례에 그 둘레 다섯 칸을 쓸어 버린다. 그 안의 적·아군을 가리지 않는다.', cd: 3 },
  boom: { name: '자폭', desc: '체력이 절반 아래로 떨어지면 과열되어, 다음 차례에 둘레 3×3 칸을 터뜨린다. 그 전에 떨어뜨리거나 교란하라.', cd: 0 },
  order: { name: '돌격 명령', desc: '다음 차례에 부하들이 공격 +3, 이동 +1로 달려든다. 두목을 교란하면 명령이 끊긴다.', cd: 3 },
  watch: { name: '경계 사격', desc: '공격하지 못한 차례에는 총을 겨눈 채 기다린다. 사거리 안으로 걸어 들어온 첫 번째 대상을 먼저 쏜다.', cd: 0 },
  ambush: { name: '기습', desc: '곁에 동료가 없는 외톨이를 노리면 피해 1.5배.', cd: 0 },
  shove: { name: '밀치기', desc: '근접 공격이 맞으면 대상을 한 칸 밀어낸다. 벽에 부딪히면 추가 피해, 열린 우주로 밀리면 그대로 쓰러진다.', cd: 0 },
};

export const MACHINES: ClassId[] = ['drone', 'mech', 'sentinel', 'turret'];

/** Stats at a level (1-based). */
export function statsAt(cls: ClassId, lv: number, gear = 0): Stats {
  const c = CLASSES[cls];
  const n = Math.max(0, lv - 1);
  return {
    hp: Math.round(c.hp + c.growth.hp * n + gear * 2),
    atk: Math.round(c.atk + c.growth.atk * n + gear),
    def: Math.round(c.def + c.growth.def * n + gear * 0.5),
    mov: c.mov,
    rmin: c.rmin,
    rmax: c.rmax,
    acc: c.acc + Math.min(10, n),
    eva: c.eva + Math.min(8, Math.floor(n / 2) * 2),
  };
}

export const XP_PER_LEVEL = 100;
export const MAX_LEVEL = 12;
