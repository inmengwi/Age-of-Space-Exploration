import type { Discovery, Economy, FactionId, UpgradeId } from '../types';

export const FACTIONS: Record<FactionId, { name: string; color: string }> = {
  earth: { name: '지구연합', color: '#6fa8ff' },
  mars: { name: '화성 상업동맹', color: '#ff7a5c' },
  jupiter: { name: '목성권 자유항', color: '#e6c25c' },
  pirate: { name: '까마귀단', color: '#b48cff' },
  deep: { name: '심우주 개척단', color: '#5fe0c0' },
  nomad: { name: '방랑 선단', color: '#ff9fd0' },
  numa: { name: '누마 씨족 연합', color: '#d9945a' },
  arsel: { name: '아르셀 세 해 성국', color: '#7fe0a0' },
  silen: { name: '실렌 망명 선단', color: '#e6e2ff' },
};

export { GOODS } from './trade';

/** Station economies (prices per good are in data/trade). */
export const ECON: Record<Economy, { name: string }> = {
  core: { name: '중심 세계' },
  mining: { name: '채굴 기지' },
  agri: { name: '농업 개척지' },
  research: { name: '연구 기지' },
  frontier: { name: '변방 기지' },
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
    // berths added to the ship's own (data/ships): a fit starts with 2–4
    name: '선실', unit: '명',
    levels: [
      { label: '기본', value: 0, price: 0 },
      { label: '확장', value: 3, price: 600 },
      { label: '대형', value: 7, price: 1500 },
      { label: '함대급', value: 12, price: 3000 },
      { label: '방주급', value: 18, price: 5000 },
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
  echo_ship: { id: 'echo_ship', name: '메아리호의 항해일지', desc: '2296년 노래를 따라 항로를 바꾼 세 번째 느린 배의 마지막 기록.' },
  bureau_zero: { id: 'bureau_zero', name: '제0국 문서', desc: '세드나 파편과 제7함대에 내려진 명령의 진실.' },
  mute_stones: { id: 'mute_stones', name: '여울인의 마지막 기록', desc: '침묵석 셋이 함께 울리며 보여 준, 갈라선 여울인의 이야기.' },
  heart_gate: { id: 'heart_gate', name: '은하의 심장', desc: '궁수자리 A*를 도는 모든 고리의 처음이자 끝.' },
};
