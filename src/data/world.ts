import type { Discovery, FactionId, GoodId, StarSystem } from '../types';

export const FACTIONS: Record<FactionId, { name: string; color: string }> = {
  earth: { name: '지구연합', color: '#6fa8ff' },
  mars: { name: '화성 상업동맹', color: '#ff7a5c' },
  jupiter: { name: '목성권 자유항', color: '#e6c25c' },
};

export const SYSTEMS: StarSystem[] = [
  {
    id: 'luna', name: '루나 정거장', x: 90, y: 300, kind: 'port', faction: 'earth',
    desc: '달 궤도의 오래된 조선소 정거장. 수많은 항해가 여기서 시작됐다.',
    links: ['ares', 'belt'],
  },
  {
    id: 'ares', name: '아레스 항', x: 235, y: 170, kind: 'port', faction: 'mars',
    desc: '붉은 행성의 상업 수도. 화성 성간학회 본부가 있다.',
    links: ['luna', 'callisto', 'belt'],
  },
  {
    id: 'belt', name: '소행성대 표류지대', x: 260, y: 400, kind: 'hazard',
    desc: '부서진 채굴선과 바위가 떠다니는 지대. 가끔 쓸 만한 화물이 걸린다.',
    links: ['luna', 'ares', 'callisto'], danger: 0.2,
  },
  {
    id: 'callisto', name: '칼리스토 자유항', x: 385, y: 285, kind: 'port', faction: 'jupiter',
    desc: '목성의 위성에 매달린 무법의 항구. 돈만 있으면 무엇이든 구할 수 있다.',
    links: ['ares', 'belt', 'gate'],
  },
  {
    id: 'gate', name: '헬리오포즈 관문', x: 500, y: 300, kind: 'anomaly',
    desc: '태양계의 끝. 지구연합 함대가 지키는 성간 항로의 입구.',
    links: ['callisto', 'lastlight', 'crow'],
    enter: { cond: { flag: 'gate_permit' }, hint: '관문을 지나려면 통행 허가가 필요하다.' },
  },
  {
    id: 'lastlight', name: '끝등불 전초기지', x: 610, y: 200, kind: 'port', faction: 'earth', hidden: true,
    desc: '알려진 우주의 마지막 불빛. 개척자와 몽상가들이 모이는 작은 기지.',
    links: ['gate', 'garden', 'whales', 'crow'],
  },
  {
    id: 'crow', name: '까마귀 둥지', x: 615, y: 440, kind: 'hazard', hidden: true,
    desc: '버려진 채굴 기지를 차지한 해적들의 소굴.',
    links: ['gate', 'lastlight', 'graveyard'], danger: 0.25,
  },
  {
    id: 'garden', name: '유리정원', x: 730, y: 110, kind: 'ruin', hidden: true,
    desc: '행성 전체가 투명한 결정으로 뒤덮인 세계. 누군가 지은 흔적이 있다.',
    links: ['lastlight', 'beacon'],
  },
  {
    id: 'whales', name: '고래의 노래 성운', x: 735, y: 320, kind: 'nebula', hidden: true,
    desc: '분홍빛 가스 구름 속에서 거대한 무언가가 천천히 헤엄친다.',
    links: ['lastlight', 'beacon', 'graveyard', 'boundary'], danger: 0.1,
  },
  {
    id: 'beacon', name: '침묵의 등대', x: 840, y: 200, kind: 'ruin', hidden: true,
    desc: '꺼진 채 떠 있는 고대의 탑. 언제부터 여기 있었는지 아무도 모른다.',
    links: ['garden', 'whales', 'boundary'],
  },
  {
    id: 'graveyard', name: '제7함대의 무덤', x: 830, y: 460, kind: 'ruin', hidden: true,
    desc: '3년 전 사라진 지구연합 제7함대의 잔해가 떠도는 곳.',
    links: ['crow', 'whales', 'boundary'], danger: 0.15,
  },
  {
    id: 'boundary', name: '경계성운', x: 905, y: 320, kind: 'nebula', hidden: true,
    desc: '항법 장비를 미치게 만드는 거대한 성운. 이 너머를 본 사람은 없다.',
    links: ['beacon', 'whales', 'graveyard', 'echo'], danger: 0.2,
    enter: { cond: { flag: 'nebula_drive' }, hint: '성운을 견딜 엔진 개조가 없으면 들어갈 수 없다.' },
  },
  {
    id: 'echo', name: '에코 지점', x: 975, y: 300, kind: 'anomaly', hidden: true, storyOnly: true,
    desc: '신호가 시작되는 곳.',
    links: ['boundary'],
    enter: { cond: { flag: 'echo_route' }, hint: '성운 속에서 길을 찾아야 한다.' },
  },
];

export const SYSTEM_BY_ID: Record<string, StarSystem> = Object.fromEntries(SYSTEMS.map((s) => [s.id, s]));

export const GOODS: Record<GoodId, { name: string; desc: string }> = {
  water: { name: '얼음물', desc: '어디서나 필요한 생명의 자원.' },
  alloy: { name: '합금', desc: '정거장 건설과 수리에 쓰인다.' },
  medicine: { name: '의약품', desc: '변방에서는 금보다 귀하다.' },
  relic: { name: '고대 유물', desc: '미지의 문명이 남긴 물건. 수집가들이 탐낸다.' },
};

/** Buy price per port; sell price = 80% of buy. Missing = not traded there. relic is sell-only. */
export const MARKET: Record<string, Partial<Record<GoodId, number>>> = {
  luna: { water: 12, alloy: 30, medicine: 40 },
  ares: { water: 20, alloy: 18, medicine: 55 },
  callisto: { water: 8, alloy: 34, medicine: 70, relic: 260 },
  lastlight: { water: 26, alloy: 48, medicine: 95, relic: 200 },
};

export const PRICES = { fuel: 10, food: 4, repair: 3 };
export const CAPS = { fuel: 60, food: 120, hull: 100, cargo: 20 };

/** Ports where discoveries can be reported to the academy. */
export const ACADEMY_PORTS = ['ares', 'lastlight'];

export const DISCOVERIES: Record<string, Discovery> = {
  belt_wreck: { id: 'belt_wreck', name: '이름 없는 채굴선', desc: '100년 전 실종된 초기 채굴선. 항해일지가 남아 있었다.', value: 80 },
  gate_light: { id: 'gate_light', name: '헬리오포즈의 오로라', desc: '태양풍이 성간 물질과 부딪히는 경계에서 빛나는 띠.', value: 60 },
  star_whale: { id: 'star_whale', name: '성간 고래', desc: '성운 속을 헤엄치며 전파로 노래하는 거대 생명체.', value: 400 },
  glass_archive: { id: 'glass_archive', name: '유리 기록보관소', desc: '빛을 기억하는 결정 구조물. 고대 문명의 도서관일지 모른다.', value: 350 },
  silent_beacon: { id: 'silent_beacon', name: '침묵의 등대', desc: '성운을 가로지르는 항로를 비추던 고대 등대.', value: 300 },
  seventh_fleet: { id: 'seventh_fleet', name: '제7함대의 마지막 기록', desc: '사라진 함대가 마지막으로 본 것.', value: 150 },
  echo_gate: { id: 'echo_gate', name: '항로의 문', desc: '에코 신호의 근원. 별과 별을 잇는 거대한 고리.', value: 1000 },
};
