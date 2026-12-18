import type { HeroId } from '../types';

// Each captain starts on a ship of their own. 윤새벽 and 이음 sail 여명호, Kang Dohyeon's old survey
// ship; the others sail ships their people built or bought (여명호 then sits at Luna, sold at auction).
// The ship decides how many berths there are at the start (the quarters upgrade adds to them) and
// gives small bonuses on top of the upgrades. Fewer berths at the start keep the early voyage on a
// few shipmates' stories at a time.
//
// Story text names the player's ship 여명호; shipText() swaps in the real name. `[여명호]` always means
// Kang's ship and stays as it is, and `⟪A|B⟫` reads A aboard 여명호 and B aboard any other ship.
// Every ship name ends in 호 so the Korean particles after it stay right.

export interface ShipFit {
  /** The ship's own name (ends in 호). */
  ship: string;
  /** Kind of ship, shown after its name. */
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
    ship: '여명호', name: '원형 탐사선', berths: 4,
    desc: '스승 강도현이 몰던 그대로의 낡은 탐사선. 선실 넷, 손댄 곳 없는 균형 잡힌 배.',
  },
  empire: {
    ship: '진홍관호', name: '화성식 무장 쾌속선', berths: 3, guns: 2, hull: 10, evade: 3,
    desc: '바르가스 가문 조선소가 지은 무장 쾌속선. 포탑과 장갑을 얹느라 선실은 셋뿐이다.',
  },
  union: {
    ship: '동행호', name: '연합 외교선', berths: 4, hull: 10,
    desc: '연합 의회가 내준 외교선. 사절단을 태울 선실 넷과 보강 장갑, 중립 표식을 달았다.',
  },
  android: {
    ship: '여명호', name: '무인 정비 상태', berths: 2, hull: 15,
    desc: '강도현의 탐사선. 10년 동안 사람 없이 떠 있느라 선실 대부분이 정비 부품 창고가 되어 침상은 둘만 남았다.',
  },
  nomad: {
    ship: '매듭호', name: '선단 밧줄선', berths: 3, cargo: 6, tank: 10,
    desc: '매듭 회의가 마지막 저축으로 산 중고 화물선. 선단식 화물 고리와 예비 탱크를 덧댔다.',
  },
  freeport: {
    ship: '얼음꽃호', name: '자유항 밀수선', berths: 3, cargo: 4, evade: 6,
    desc: '바루가 몰아 온 밀수선. 바닥 밑 숨은 화물칸과 얼음 위장판. 빠르고 잘 숨지만 선실은 좁다.',
  },
  clan: {
    ship: '우물호', name: '누마 중력선', berths: 3, hull: 30, cargo: 4, evade: -3,
    desc: '오르 씨족이 마지막 강철로 지은 배. 1.5G 우물에서 뜨도록 골조를 두 겹으로 감쌌다. 튼튼하고 무겁다.',
  },
  oracle: {
    ship: '거울호', name: '성소 순례선', berths: 3, tank: 5, hull: 5,
    desc: '아르셀 성소가 600년 만에 띄운 순례선. 선실 하나는 첫 거울의 조각을 모신 방이다.',
  },
  exile: {
    ship: '썰물호', name: '실렌 원통선', berths: 3, tank: 10, evade: 4,
    desc: '10년 전 강도현의 배를 고치며 배운 인류식 엔진으로 원통 사람들이 지은 배. 실렌식 냉각관 덕에 연료를 아끼지만 선실은 좁다.',
  },
};

export const DAWN = '여명호';

let current = DAWN;
/** The ship the story is about right now (set when a voyage starts or loads). */
export const setShipName = (name: string | undefined) => (current = name || DAWN);
export const shipName = () => current;

/** Put the player's ship into story text (see the note at the top). */
export function shipText(t: string, ship = current): string {
  const dawn = ship === DAWN;
  return t
    .replace(/⟪([^|⟫]*)\|([^⟫]*)⟫/g, (_, a: string, b: string) => (dawn ? a : b))
    .replace(/\[여명호\]/g, '\u0000')
    .replace(/여명호/g, ship)
    .replace(/\u0000/g, DAWN);
}
