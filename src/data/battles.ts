// Battle encounters. Scenes start them with a choice's `battle` field; bounty contracts
// and some travel events use them too. Enemies fill E spawns in order (a boss takes B).
import type { Effect } from '../types';
import type { EnemyType } from '../battle/units';

export interface BattleSpec {
  id: string;
  title: string;
  map: string;
  intro: string;
  objective: 'rout' | 'boss' | 'escape';
  enemies: EnemyType[];
  lvAdd?: number; // added to the fame-based enemy level
  reward: Effect;
  /** Applied on defeat or retreat. creditsPct takes that share of the ship's credits. */
  penalty: { hull?: number; creditsPct?: number; cargo?: Effect['cargo']; rep?: Effect['rep'] };
}

export const BATTLES: Record<string, BattleSpec> = {
  pirate_boarding: {
    id: 'pirate_boarding', title: '해적 승선', map: 'ship_hold', objective: 'rout',
    intro: '해적들이 선체에 구멍을 뚫고 화물칸으로 들어왔다. 모두 몰아내자.',
    enemies: ['thug', 'gunner', 'thug', 'gunner'],
    reward: { res: { credits: 160 }, fame: 2, rep: { pirate: -1 }, log: '여명호에 올라탄 해적들을 몰아냈다.' },
    penalty: { hull: 15, creditsPct: 0.15 },
  },
  pirate_revenge: {
    id: 'pirate_revenge', title: '해적의 보복', map: 'ship_hold', objective: 'boss', lvAdd: 1,
    intro: '고리상회가 보복대를 보냈다. 두목을 쓰러뜨리면 나머지는 도망칠 것이다.',
    enemies: ['boss', 'thug', 'gunner', 'thug'],
    reward: { res: { credits: 300 }, fame: 4, rep: { pirate: -1, earth: 1 }, log: '해적 보복대의 두목을 쓰러뜨렸다.' },
    penalty: { hull: 20, creditsPct: 0.25 },
  },
  union_pursuit: {
    id: 'union_pursuit', title: '연합 추격대', map: 'ship_hold', objective: 'rout',
    intro: '지구연합 보안대가 여명호에 강제로 올라탔다. 체포당할 수는 없다.',
    enemies: ['soldier', 'soldier', 'soldier'],
    reward: { res: { credits: 120 }, fame: 2, rep: { earth: -1, pirate: 1 }, log: '연합 추격대를 따돌렸다.' },
    penalty: { hull: 10, creditsPct: 0.3, rep: { earth: 1 } },
  },
  inspection: {
    id: 'inspection', title: '검문 돌파', map: 'hangar', objective: 'escape',
    intro: '검문소 격납고에 갇혔다. 오른쪽 끝 출구(초록 칸)로 모두 빠져나가면 이긴다.',
    enemies: ['soldier', 'soldier', 'soldier'],
    reward: { rep: { earth: -2, pirate: 1 }, fame: 1, log: '연합 검문소를 뚫고 달아났다.' },
    penalty: { creditsPct: 0.2, cargo: { relic: -99, he3: -99 }, rep: { earth: -1 } },
  },
  drone_swarm: {
    id: 'drone_swarm', title: '떠도는 경비 드론', map: 'derelict', objective: 'rout',
    intro: '난파선의 경비 시스템이 아직 살아 있다. 드론을 모두 떨어뜨리면 부품을 챙길 수 있다.',
    enemies: ['drone', 'drone', 'drone', 'mech', 'drone'],
    reward: { cargo: { electronics: 3, alloy: 3 }, fame: 2, log: '난파선의 경비 드론을 잠재우고 부품을 챙겼다.' },
    penalty: { hull: 12 },
  },
  scavengers: {
    id: 'scavengers', title: '도굴꾼들', map: 'derelict', objective: 'rout',
    intro: '먼저 와 있던 도굴꾼들이 칼을 뽑았다.',
    enemies: ['scav', 'scav', 'scav', 'scav'],
    reward: { res: { credits: 120 }, cargo: { relic: 1 }, fame: 2, log: '도굴꾼들을 쫓아내고 유물을 지켰다.' },
    penalty: { hull: 8, creditsPct: 0.1 },
  },
  sentinel: {
    id: 'sentinel', title: '고대 파수꾼', map: 'ruins', objective: 'boss',
    intro: '유적 한가운데 빛의 고리를 두른 거대한 파수꾼이 깨어났다.',
    enemies: ['sentinel', 'drone', 'mech', 'drone'],
    reward: { res: { credits: 300 }, cargo: { relic: 2 }, fame: 6, log: '유적의 파수꾼을 멈춰 세웠다.' },
    penalty: { hull: 15 },
  },
  alley_ambush: {
    id: 'alley_ambush', title: '뒷골목 매복', map: 'alley', objective: 'rout',
    intro: '골목 네 귀퉁이에서 동시에 그림자가 튀어나왔다.',
    enemies: ['thug', 'scav', 'thug', 'scav'],
    reward: { res: { credits: 140 }, fame: 2, log: '뒷골목 매복을 물리쳤다.' },
    penalty: { creditsPct: 0.2 },
  },
  tavern_brawl: {
    id: 'tavern_brawl', title: '주점 난투', map: 'bar', objective: 'rout', lvAdd: -1,
    intro: '술잔이 날아다닌다. 무기는 쓰지 않는 싸움이다. 다들 일어서지 못할 때까지.',
    enemies: ['brawler', 'brawler', 'brawler', 'brawler'],
    reward: { res: { credits: 80 }, fame: 1, log: '주점 난투에서 마지막까지 서 있었다.' },
    penalty: { creditsPct: 0.05 },
  },
  crow_assault: {
    id: 'crow_assault', title: '까마귀 둥지 접현', map: 'den', objective: 'boss',
    intro: '진 카스텔의 부관이 부두를 지킨다. 부관을 쓰러뜨리면 길이 열린다.',
    enemies: ['boss', 'thug', 'gunner', 'thug'],
    reward: { res: { credits: 150 }, rep: { pirate: 1 }, log: '까마귀 둥지의 부두를 실력으로 열었다.' },
    penalty: { creditsPct: 0.15 },
  },
  bounty: {
    id: 'bounty', title: '현상범 소탕', map: 'den', objective: 'boss',
    intro: '현상금이 걸린 해적 두목의 아지트다. 두목을 쓰러뜨려라.',
    enemies: ['boss', 'thug', 'gunner', 'scav'],
    reward: { fame: 4, rep: { pirate: -1 }, log: '현상범을 붙잡았다.' },
    penalty: { hull: 15, creditsPct: 0.1 },
  },
};
