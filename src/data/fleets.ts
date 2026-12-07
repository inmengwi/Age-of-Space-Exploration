// Fleet battles: ship against ship around the real planets of the system where they happen.
// Scenes start them with a choice's `fleet` field; escort contracts start convoy ambushes.
import type { Effect } from '../types';
import type { FormationId, HullId } from '../fleet/ships';

export interface FleetSpec {
  id: string;
  title: string;
  intro: string;
  /** rout: drive off every enemy · flagship: sink their flagship · escape: get the Dawn away · convoy: see the freighter out */
  objective: 'rout' | 'flagship' | 'escape' | 'convoy';
  enemies: HullId[]; // first one is their flagship
  formation: FormationId; // enemy formation
  allies?: HullId[]; // ships that fight on our side under their own command
  lvAdd?: number;
  debris?: boolean; // wreckage scattered over the field
  /** where enemies start: facing us, or closing in from both sides */
  deploy?: 'front' | 'pincer';
  reward: Effect;
  penalty: { creditsPct?: number; cargo?: Effect['cargo']; rep?: Effect['rep'] };
}

export const FLEETS: Record<string, FleetSpec> = {
  pirate_raid: {
    id: 'pirate_raid', title: '해적 선단', objective: 'rout', formation: 'wedge',
    intro: '해적 쾌속선들이 쐐기 대형으로 다가온다. 함대가 크면 뒤에서 포함도 따라붙는다. 승선당하기 전에 포격으로 쫓아내자.',
    enemies: ['raider', 'raider', 'gunboat', 'raider', 'gunboat'],
    reward: { res: { credits: 220 }, fame: 3, rep: { pirate: -1 }, log: '해적 선단을 포격전으로 물리쳤다.' },
    penalty: {},
  },
  union_chase: {
    id: 'union_chase', title: '연합 추격대', objective: 'escape', formation: 'line', deploy: 'pincer',
    intro: '연합 경비정들이 양쪽에서 조여 온다. 싸워 이길 필요는 없다. 중력 우물 밖에서 도약 엔진을 충전하거나, 기함을 전장 가장자리 밖으로 빼내면 성공.',
    enemies: ['ufrigate', 'cutter', 'cutter', 'cutter'],
    reward: { fame: 1, rep: { pirate: 1 }, log: '연합 추격대를 따돌리고 도약했다.' },
    penalty: { creditsPct: 0.1 },
  },
  crow_blockade: {
    id: 'crow_blockade', title: '까마귀단 봉쇄선', objective: 'flagship', formation: 'box',
    intro: '까마귀단 기함 「검은 날개」가 소행성 사이에서 방진을 짰다. 기함만 꺾으면 나머지는 흩어진다.',
    enemies: ['crowship', 'raider', 'gunboat', 'raider', 'raider'],
    reward: { res: { credits: 450 }, fame: 5, rep: { pirate: -2, earth: 1, jupiter: 1 }, log: '까마귀단 봉쇄선을 뚫고 기함 「검은 날개」를 격파했다.' },
    penalty: { creditsPct: 0.2 },
  },
  drone_picket: {
    id: 'drone_picket', title: '무인 요격기 편대', objective: 'rout', formation: 'none', debris: true,
    intro: '오래전 전쟁의 무인 요격기들이 잠에서 깨어났다. 작고 빠르지만 약하다. 관성에 휘둘리지 않게 조심하자.',
    enemies: ['drone', 'drone', 'drone', 'drone', 'drone', 'drone'],
    reward: { cargo: { electronics: 4 }, res: { credits: 120 }, fame: 3, log: '깨어난 무인 요격기 편대를 모두 떨어뜨리고 부품을 건졌다.' },
    penalty: {},
  },
  distress: {
    id: 'distress', title: '구조 신호', objective: 'rout', formation: 'wedge', allies: ['patrol'],
    intro: '화성 순찰함 한 척이 해적들에게 둘러싸였다. 순찰함은 스스로 싸우지만 혼자서는 버티지 못한다.',
    enemies: ['gunboat', 'raider', 'raider', 'raider'],
    reward: { res: { credits: 180 }, fame: 3, rep: { mars: 2, pirate: -1 }, log: '해적에게 포위된 화성 순찰함을 구했다.' },
    penalty: { rep: { mars: -1 } },
  },
  convoy_ambush: {
    id: 'convoy_ambush', title: '호송선 매복', objective: 'convoy', formation: 'wedge', allies: ['freighter'],
    intro: '호위하던 화물선을 해적들이 노린다. 화물선이 오른쪽 가장자리 밖으로 빠져나갈 때까지 지켜 내자.',
    enemies: ['gunboat', 'raider', 'raider', 'raider'],
    reward: { fame: 2, rep: { pirate: -1 }, log: '매복한 해적들로부터 호송선을 지켜 냈다.' },
    penalty: {},
  },
};
