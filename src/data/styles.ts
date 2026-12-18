import type { HeroId } from '../types';

// How each protagonist has to play. Every hero's main story waits on more than a place to visit:
// before a step's scene can play, the captain must have lived their own way enough (traded, fought,
// worked the docks, gathered people, sailed far…). The scene simply does not open until then,
// and the goals panel shows how far along the captain is and why the story waits.

/** Running counts kept in GameState.tally. */
export type TallyId = 'profit' | 'haul' | 'contracts' | 'shifts' | 'wins' | 'skim' | 'ly' | 'data';
/** What a step can ask for: a running count or something read straight from the state. */
export type MeterId = TallyId | 'visited' | 'surveys' | 'crew' | 'allies';

export const METERS: Record<MeterId, { label: string; unit: string; how: string }> = {
  profit: { label: '교역 이익', unit: '크레딧', how: '싸게 사서 비싸게 판 차익 (시장)' },
  haul: { label: '운송한 화물', unit: '단위', how: '산 값보다 비싸게 넘긴 화물 (시장)' },
  contracts: { label: '완수한 의뢰', unit: '건', how: '의뢰 게시판의 일을 끝까지 해낸 횟수' },
  shifts: { label: '부두 노동', unit: '교대', how: '정거장 부두에서 일한 교대 횟수' },
  wins: { label: '승리한 전투', unit: '번', how: '백병전·함대전에서 이긴 횟수 (현상금 의뢰, 호송, 사건)' },
  skim: { label: '채집한 연료', unit: '단위', how: '가스 행성·얼음 천체에서 직접 걷어 올린 연료' },
  ly: { label: '항해 거리', unit: '광년', how: '도약으로 건넌 거리의 합' },
  data: { label: '학회에 넘긴 자료', unit: '크레딧어치', how: '탐사 자료를 학회나 중개상에 넘긴 값' },
  visited: { label: '가 본 항성계', unit: '곳', how: '처음 도착한 항성계 수' },
  surveys: { label: '탐사한 천체', unit: '곳', how: '탐사를 마친 천체 수' },
  crew: { label: '모은 동료', unit: '명', how: '배에 타거나 정거장에서 기다리는 동료 수 (선술집에서 만난다)' },
  allies: { label: '우호 세력', unit: '곳', how: '평판 5 이상인 세력 수 (의뢰와 이야기로 오른다)' },
};

export interface StepNeed {
  need: Partial<Record<MeterId, number>>;
  /** Why the story waits, in the story's own words. */
  why: string;
}

export interface HeroStyle {
  /** Name of the way of play, shown on the selection card and the goals panel. */
  name: string;
  /** One line on how this captain plays. */
  desc: string;
  /** The meters this captain lives by (shown in the goals panel). */
  meters: MeterId[];
  /** Per arc step (same index as HeroDef.arc): what the step waits on, and the scene that waits. */
  steps: ({ scene: string } & StepNeed | null)[];
}

const g = (scene: string, need: StepNeed['need'], why: string) => ({ scene, need, why });

export const STYLES: Record<HeroId, HeroStyle> = {
  voyager: {
    name: '개척 탐사',
    desc: '별지도의 빈칸을 직접 메워야 스승의 흔적이 보인다. 새 항성계를 찾고 천체를 탐사하는 만큼 이야기가 열린다.',
    meters: ['visited', 'surveys'],
    steps: [
      null,
      g('bori_tavern', { visited: 5, surveys: 6 }, '끝등불의 노파는 "빈칸 하나 못 메운 견습생"에게는 강 함장 얘기를 하지 않는다.'),
      null,
      g('echo_finale', { visited: 12, surveys: 16 }, '에코는 지도를 가진 배에만 대답한다. 스승이 그린 만큼은 별지도를 채워야 한다.'),
    ],
  },
  empire: {
    name: '교역 장부',
    desc: '화성은 증명된 장부만 믿는다. 왕관에 이르는 길은 교역으로 쌓은 이익이다. 싸게 사서 비싸게 팔아라.',
    meters: ['profit'],
    steps: [
      g('he_empire_2', { profit: 400 }, '밀린 임금을 갚을 장부가 없는 상속녀를 광부들은 믿지 않는다. 교역으로 먼저 이익을 남겨라.'),
      g('he_empire_3', { profit: 1100 }, '림 가문 망명자는 "장부 한 권 값어치의 이익"을 보여 줘야 대장부를 내놓겠다고 한다.'),
      g('he_empire_4', { profit: 2000 }, '제7함대의 잔해를 뒤질 인양선과 입막음 값. 장부가 더 두꺼워야 한다.'),
      g('he_empire_5', { profit: 3000 }, '일곱 가문은 왕관 회의에 앞서 바르가스의 장부를 펼쳐 보자고 한다.'),
    ],
  },
  union: {
    name: '조약 외교',
    desc: '약속을 지키는 특사만이 조약을 묶는다. 의뢰를 완수해 신뢰를 쌓고, 여러 세력과 두루 친해져야 회의가 열린다.',
    meters: ['contracts', 'allies'],
    steps: [
      g('he_union_2', { contracts: 2 }, '부두 평의회는 "말 많은 특사"를 믿지 않는다. 의뢰를 끝까지 해내 약속을 지키는 사람임을 보여라.'),
      g('he_union_3', { contracts: 5 }, '끝등불 개척민들은 연합이 약속을 몇 번 지켰는지부터 센다.'),
      g('he_union_4', { contracts: 8, allies: 2 }, '제0국과 담판하려면 연합 밖에도 편이 있어야 한다. 두 세력 이상과 우호를 쌓아라.'),
      g('he_union_5', { contracts: 11, allies: 3 }, '갱신 회의에는 세 세력 이상이 특사를 믿고 앉아야 한다.'),
    ],
  },
  android: {
    name: '부두의 손',
    desc: '명령 없이 사는 법은 일하며 배운다. 정거장 부두에서 사람들 곁에서 일한 만큼 봉인된 기억이 풀린다.',
    meters: ['shifts'],
    steps: [
      g('he_android_2', { shifts: 3 }, '연구소의 봉인은 "명령 없이 일한 기록"으로만 풀린다. 부두에서 스스로 일해 기록을 쌓아라.'),
      g('he_android_3', { shifts: 7 }, '녹슨 성가대는 사람 곁에서 일해 본 기계의 목소리만 알아듣는다.'),
      g('he_android_4', { shifts: 11 }, '목소리 지문을 맞추려면 더 많은 사람의 목소리를 곁에서 들어야 한다.'),
      g('he_android_5', { shifts: 15 }, '7번 부두의 동료들은 당신이 "일꾼"이 아니라 "동료"가 되었는지 본다.'),
    ],
  },
  nomad: {
    name: '선단의 매듭',
    desc: '선상인은 우주에서 직접 연료를 걷고, 만나는 사람을 "우리 줄"에 묶는다. 동료를 모으고 연료를 채집해야 선단이 움직인다.',
    meters: ['crew', 'skim'],
    steps: [
      g('he_nomad_2', { skim: 30 }, '매듭호의 연료는 선단이 사서 대 주지 않는다. 가스 행성과 얼음 천체에서 직접 걷어 와라.'),
      g('he_nomad_3', { crew: 2, skim: 60 }, '약속호의 후손들은 빈 배로 온 손님을 맞지 않는다. 함께 줄을 잡을 동료를 데려가라.'),
      g('he_nomad_4', { crew: 3, skim: 100 }, '메아리호의 길은 연료 보급이 없는 바다다. 스스로 채집하는 법을 몸에 익혀라.'),
      g('he_nomad_5', { crew: 4, skim: 140 }, '매듭 회의에는 새 줄에 묶인 사람들이 함께 서야 한다.'),
    ],
  },
  freeport: {
    name: '자유항의 칼',
    desc: '자유항은 지킬 힘이 있어야 자유롭다. 현상금 사냥, 호송, 습격을 이겨 낸 만큼 동맹이 모인다.',
    meters: ['wins'],
    steps: [
      g('he_freeport_2', { wins: 1 }, '진 카스텔은 싸워 본 적 없는 밀수꾼과는 거래하지 않는다. 현상금 의뢰나 습격에서 한 번은 이겨라.'),
      g('he_freeport_3', { wins: 3 }, '학회 기록고를 지키는 경비를 뚫으려면 싸움에 익숙한 대원들이 필요하다.'),
      g('he_freeport_4', { wins: 5 }, '루나에서 해적 방송을 하려면 연합 순찰을 버텨 낸 이름이 있어야 한다.'),
      g('he_freeport_5', { wins: 7 }, '211일의 종은 자유항을 지켜 낸 사람만이 울릴 수 있다.'),
    ],
  },
  clan: {
    name: '무거운 짐',
    desc: '누마의 약속은 짐으로 갚는다. 화물을 사서 필요한 곳까지 실어 날라 이익을 남긴 만큼 씨족의 빚이 줄어든다.',
    meters: ['haul'],
    steps: [
      g('he_clan_2', { haul: 12 }, '강철의 빚은 말로 갚지 못한다. 화물을 실어 날라 바너드에 갚을 몫을 마련해라.'),
      g('he_clan_3', { haul: 30 }, '일곱 가문의 교역 장부는 실제로 오간 화물만 적는다.'),
      g('he_clan_4', { haul: 55 }, '지구연합은 "실어 나른 무게"로 씨족의 의석을 잰다.'),
      g('he_clan_5', { haul: 80 }, '아홉 씨족 회의에 올려놓을 짐이 충분해야 한다.'),
    ],
  },
  oracle: {
    name: '하늘의 경전',
    desc: '경전은 관측으로 쓴다. 천체를 탐사해 자료를 학회에 넘긴 만큼 세 해 밖의 진실에 다가간다.',
    meters: ['surveys', 'data'],
    steps: [
      g('he_oracle_2', { surveys: 4 }, '우물 바닥 거울의 기록은 "하늘을 직접 잰 자"에게만 보여 준다.'),
      g('he_oracle_3', { surveys: 9, data: 800 }, '유리 결정의 문법을 읽으려면 인류 학회와 자료를 주고받아 신뢰를 얻어야 한다.'),
      g('he_oracle_4', { surveys: 14, data: 1800 }, '울림회 예배당은 관측 기록을 경전처럼 존중한다. 더 많은 하늘을 잰 뒤에 오라.'),
      g('he_oracle_5', { surveys: 20, data: 3000 }, '의회 앞에서 읽을 경전은 당신이 잰 하늘로 쓰인다.'),
    ],
  },
  exile: {
    name: '먼 바다',
    desc: '실렌은 멀리 가야 길이 보인다. 긴 도약으로 먼 바다를 건넌 거리만큼 잘린 합창이 이어진다.',
    meters: ['ly'],
    steps: [
      g('he_exile_2', { ly: 30 }, '첫 등불은 바다를 충분히 건넌 배에만 빛을 보낸다.'),
      g('he_exile_3', { ly: 90 }, '은하와 은하 사이의 길은 먼 바다를 건너 본 눈으로만 읽힌다.'),
      g('he_exile_4', { ly: 150 }, '잘린 합창을 들려주려면 그 노래가 지나온 거리만큼 직접 건너 봐야 한다.'),
      g('he_exile_5', { ly: 210 }, '서른여섯 원통 앞에 서려면 선단이 물러난 바다를 끝까지 건너 봐야 한다.'),
    ],
  },
};

/** Arc scenes held back until their step's need is met: scene id → [hero, step index]. */
export const GATED: Record<string, [HeroId, number]> = Object.fromEntries(
  (Object.entries(STYLES) as [HeroId, HeroStyle][]).flatMap(([h, st]) => st.steps.flatMap((x, i) => (x ? [[x.scene, [h, i]]] : []))),
);
