import type { Discovery, Economy, FactionId, GoodId, UpgradeId } from '../types';

export const FACTIONS: Record<FactionId, { name: string; color: string }> = {
  earth: { name: '지구연합', color: '#6fa8ff' },
  mars: { name: '화성 상업동맹', color: '#ff7a5c' },
  jupiter: { name: '목성권 자유항', color: '#e6c25c' },
  pirate: { name: '까마귀단', color: '#b48cff' },
  deep: { name: '심우주 개척단', color: '#5fe0c0' },
  nomad: { name: '방랑 선단', color: '#ff9fd0' },
};

export const GOODS: Record<GoodId, { name: string; base: number; desc: string }> = {
  water: { name: '얼음물', base: 12, desc: '생명유지와 연료 생산의 기본.' },
  alloy: { name: '합금', base: 30, desc: '정거장 건설과 수리에 쓰인다.' },
  medicine: { name: '의약품', base: 55, desc: '변방에서는 금보다 귀하다.' },
  electronics: { name: '전자부품', base: 70, desc: '항법 장비와 기지 시스템의 핵심.' },
  he3: { name: '헬륨-3', base: 90, desc: '핵융합로 연료. 가스 행성에서 채취한다.' },
  relic: { name: '고대 유물', base: 300, desc: '미지의 존재가 남긴 물건. 수집가들이 탐낸다.' },
};

/** Price multipliers by station economy. Missing = not traded there. */
export const ECON: Record<Economy, { name: string; mult: Partial<Record<GoodId, number>> }> = {
  core: { name: '중심 세계', mult: { water: 1.2, alloy: 0.85, medicine: 0.75, electronics: 0.7, he3: 1.3, relic: 1.1 } },
  mining: { name: '채굴 기지', mult: { water: 1.6, alloy: 0.6, medicine: 1.4, electronics: 1.3, he3: 0.7 } },
  agri: { name: '농업 개척지', mult: { water: 0.7, alloy: 1.3, medicine: 1.1, electronics: 1.4, he3: 1.2 } },
  research: { name: '연구 기지', mult: { water: 1.3, alloy: 1.4, medicine: 1.0, electronics: 0.9, he3: 1.1, relic: 1.3 } },
  frontier: { name: '변방 기지', mult: { water: 1.7, alloy: 1.5, medicine: 1.8, electronics: 1.6, he3: 0.8, relic: 0.8 } },
};

export const PRICES = { fuel: 6, food: 2, repair: 3 };

export interface UpgradeLevel { label: string; value: number; price: number }
export const UPGRADES: Record<UpgradeId, { name: string; unit: string; levels: UpgradeLevel[] }> = {
  drive: {
    name: '위상 도약 엔진', unit: '광년',
    levels: [
      { label: 'Mk1', value: 6.5, price: 0 },
      { label: 'Mk2', value: 9, price: 700 },
      { label: 'Mk3', value: 12.5, price: 1600 },
      { label: 'Mk4', value: 16, price: 2800 },
      { label: '공명 드라이브', value: 22, price: 1800 },
    ],
  },
  deep: {
    name: '심우주 도약 엔진', unit: '광년',
    levels: [
      { label: '없음', value: 0, price: 0 },
      { label: '성간 Mk1', value: 1500, price: 2200 },
      { label: '나선팔 Mk2', value: 9000, price: 4500 },
      { label: '은하 횡단 Mk3', value: 32000, price: 8000 },
    ],
  },
  quarters: {
    name: '선실', unit: '명',
    levels: [
      { label: '기본', value: 6, price: 0 },
      { label: '확장', value: 9, price: 600 },
      { label: '대형', value: 13, price: 1500 },
      { label: '함대급', value: 18, price: 3000 },
      { label: '방주급', value: 24, price: 5000 },
    ],
  },
  tank: { name: '연료 탱크', unit: '', levels: [{ label: '기본', value: 30, price: 0 }, { label: '확장', value: 45, price: 450 }, { label: '대형', value: 60, price: 1000 }, { label: '원정용', value: 80, price: 2000 }] },
  cargo: { name: '화물칸', unit: '칸', levels: [{ label: '기본', value: 12, price: 0 }, { label: '확장', value: 24, price: 400 }, { label: '대형', value: 40, price: 1100 }] },
  sensor: { name: '탐사 센서', unit: '', levels: [{ label: '기본', value: 1, price: 0 }, { label: '정밀', value: 1.3, price: 600 }, { label: '심우주', value: 1.7, price: 1500 }] },
  hull: { name: '선체 장갑', unit: '', levels: [{ label: '기본', value: 100, price: 0 }, { label: '강화', value: 140, price: 600 }, { label: '중장갑', value: 180, price: 1400 }] },
  guns: { name: '함포', unit: '', levels: [{ label: '기본 레이저', value: 10, price: 0 }, { label: '강화 빔포 + 어뢰', value: 13, price: 550 }, { label: '중입자포 + 어뢰', value: 17, price: 1300 }] },
  arms: { name: '승무원 장비', unit: '단계', levels: [{ label: '작업복', value: 0, price: 0 }, { label: '보호복', value: 1, price: 450 }, { label: '전투복', value: 2, price: 1100 }, { label: '특수 장비', value: 3, price: 2000 }] },
};

export const RANKS: { fame: number; name: string }[] = [
  { fame: 0, name: '신참 함장' },
  { fame: 15, name: '항로 개척자' },
  { fame: 40, name: '성간 탐험가' },
  { fame: 80, name: '별지도 제작자' },
  { fame: 140, name: '대항해의 전설' },
  { fame: 240, name: '은하의 항해자' },
  { fame: 380, name: '별바다의 전설' },
];

export const DISCOVERIES: Record<string, Discovery> = {
  seventh_fleet: { id: 'seventh_fleet', name: '제7함대의 마지막 기록', desc: '로스 154에서 사라진 함대가 마지막으로 본 것.' },
  kang_buoy: { id: 'kang_buoy', name: '강도현의 부표', desc: '루이텐 b 궤도에 남겨진 스승의 기록.' },
  star_song: { id: 'star_song', name: '별의 노래', desc: 'YZ 고래 b의 전파 펄스 속에 숨은 에코의 선율.' },
  glass_archive: { id: 'glass_archive', name: '유리 기록보관소', desc: '110억 년 된 별 곁, 빛을 기억하는 결정의 행성.' },
  silent_beacon: { id: 'silent_beacon', name: '침묵의 등대', desc: '인디언자리 엡실론 A b 궤도의 고대 탑.' },
  echo_gate: { id: 'echo_gate', name: '항로의 문', desc: '트라피스트-1에 있는 에코 신호의 근원.' },
  dust_chart: { id: 'dust_chart', name: '먼지 속의 성도', desc: '타비의 별을 가리는 먼지에 새겨진, 은하 전체를 잇는 고리들의 지도.' },
  pulsar_clock: { id: 'pulsar_clock', name: '게성운의 시계', desc: '1054년 초신성의 잔해 속 펄서가 세는 박자에 맞춰 놓인 고리.' },
  hermit_ring: { id: 'hermit_ring', name: '오메가의 은둔자', desc: '오메가 센타우리 중심의 블랙홀 곁에서 홀로 노래하는 고리.' },
  far_buoy: { id: 'far_buoy', name: '반대편의 부표', desc: '은하 중심 너머, W49A에 띄운 첫 번째 인류의 부표.' },
  heart_gate: { id: 'heart_gate', name: '은하의 심장', desc: '궁수자리 A*를 도는 모든 고리의 처음이자 끝.' },
};
