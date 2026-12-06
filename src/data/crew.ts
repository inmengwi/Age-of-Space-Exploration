import type { CrewDef, CrewId } from '../types';

export const CREW: Record<CrewId, CrewDef> = {
  seoyun: {
    id: 'seoyun', name: '한서윤', role: '항해사', color: '#6fc3ff', portrait: '서',
    perk: '도약 거리 +1 광년',
    bio: '지구연합 제7함대의 전직 조종사. 함대가 로스 154에서 사라졌을 때 유일하게 살아 돌아왔고, "전선 이탈" 혐의로 불명예 제대했다. 말수가 적고 별을 읽는 눈이 정확하다.',
  },
  miro: {
    id: 'miro', name: '미로 카탄', role: '기관사', color: '#ffb35c', portrait: '미',
    perk: '도약 연료 -20%, 연료 채집량 +50%',
    bio: '목성권 칼리스토 자유항 뒷골목에서 자란 정비공. 엔진 소리만 듣고도 고장을 맞힌다. 언젠가 자기 손으로 만든 배를 띄우는 게 꿈이지만, 지금은 고리상회에 진 빚부터 갚아야 한다.',
  },
  elias: {
    id: 'elias', name: '엘리아스 벤', role: '언어학자', color: '#9be38a', portrait: '엘',
    perk: '탐사 자료 가치 +40%',
    bio: '화성 성간학회의 젊은 언어학자. "에코 신호는 잡음이 아니라 언어다"라고 주장했다가 학회의 웃음거리가 됐다. 낡은 노트와 끝없는 질문을 들고 다닌다.',
  },
  noa: {
    id: 'noa', name: '노아', role: '밀항자', color: '#f28bd3', portrait: '노',
    perk: '이야기가 숨은 천체를 알아챈다 (✦ 표시)',
    bio: '로스 128의 끝등불 전초기지에서 할머니와 사는 열다섯 살 소녀. 꿈속에서 들리는 노래를 흥얼거린다. 그 노래가 에코 신호와 같은 선율이라는 걸 아는 사람은 아직 없다.',
  },
};

export const CREW_ORDER: CrewId[] = ['seoyun', 'miro', 'elias', 'noa'];
export const CAPTAIN_NAME = '함장';
