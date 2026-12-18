import type { HeroId } from '../types';

// Every captain sails 여명호, Kang Dohyeon's old survey ship, but each one got it in a different
// state and fitted it out in their own people's way. The fit decides how many berths there are
// at the start (the quarters upgrade adds to them) and gives small bonuses on top of the upgrades.
// Fewer berths at the start keep the early voyage on a few shipmates' stories at a time.

export interface ShipFit {
  /** Name of the fit, shown after the ship's name. */
  name: string;
  desc: string;
  /** Berths for crew at the start (the captain has their own cabin). */
  berths: number;
  /** Bonuses added to the upgraded values: cargo slots, fuel tank, hull points, evasion in fleet battles, gun damage. */
  cargo?: number;
  tank?: number;
  hull?: number;
  evade?: number;
  guns?: number;
}

export const SHIP_FITS: Record<HeroId, ShipFit> = {
  voyager: {
    name: '원형 탐사선', berths: 4,
    desc: '강도현이 몰던 그대로의 모습. 선실 넷, 낡았지만 손댄 곳 없는 균형 잡힌 탐사선.',
  },
  empire: {
    name: '화성식 무장 쾌속선', berths: 3, guns: 2, hull: 10, evade: 3,
    desc: '바르가스 가문 조선소가 선실 하나를 뜯어 포탑과 장갑을 얹었다. 싸움엔 강하지만 태울 사람은 적다.',
  },
  union: {
    name: '연합 외교선', berths: 4, hull: 10,
    desc: '연합 사절단을 태우려 선실을 그대로 살리고 외교 표식과 보강 장갑을 달았다.',
  },
  android: {
    name: '무인 정비 상태', berths: 2, hull: 15,
    desc: '10년 동안 사람 없이 떠 있던 배. 선실 대부분이 정비 부품 창고가 되어 침상은 둘만 남았다.',
  },
  nomad: {
    name: '선단 밧줄선', berths: 3, cargo: 6, tank: 10,
    desc: '방랑 선단식으로 화물 고리와 예비 탱크를 덧댔다. 선실 하나는 짐칸이 되었다.',
  },
  freeport: {
    name: '자유항 밀수선', berths: 3, cargo: 4, evade: 6,
    desc: '바닥 밑 숨은 화물칸과 얼음 위장판. 빠르고 잘 숨지만 선실은 좁다.',
  },
  clan: {
    name: '누마 중력 보강형', berths: 3, hull: 30, cargo: 4, evade: -3,
    desc: '1.5G 우물에서 뜨도록 골조를 두 겹으로 감쌌다. 튼튼하고 무겁다.',
  },
  oracle: {
    name: '성소 순례선', berths: 3, tank: 5, hull: 5,
    desc: '아르셀 성소가 10년 동안 기도실처럼 돌봐 온 배. 선실 하나는 거울을 모신 방이 되었다.',
  },
  exile: {
    name: '실렌 원통 수리형', berths: 3, tank: 10, evade: 4,
    desc: '원통 사람들이 몰래 고친 배. 실렌식 냉각관 덕에 연료를 아끼지만 선실은 좁아졌다.',
  },
};

export const SHIP_NAME = '여명호';
