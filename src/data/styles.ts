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
  /** Someone at the place who says it in person when the captain comes too early. */
  who?: { speaker: string; text: string };
}

export interface HeroStyle {
  /** Name of the way of play, shown on the selection card and the goals panel. */
  name: string;
  /** One line on how this captain plays. */
  desc: string;
  /** The meters this captain lives by (shown in the goals panel). */
  meters: MeterId[];
  /** First-voyage tips: how to play this way, in order. */
  tips: string[];
  /** What the captain starts with to try this way at once (shown in the intro). */
  starter: string;
  /** Per arc step (same index as HeroDef.arc): what the step waits on, and the scene that waits. */
  steps: ({ scene: string } & StepNeed | null)[];
}

const g = (scene: string, need: StepNeed['need'], why: string, who?: StepNeed['who']) => ({ scene, need, why, who });

export const STYLES: Record<HeroId, HeroStyle> = {
  voyager: {
    name: '개척 탐사',
    desc: '별지도의 빈칸을 직접 메워야 스승의 흔적이 보인다. 새 항성계를 찾고 천체를 탐사하는 만큼 이야기가 열린다.',
    meters: ['visited', 'surveys'],
    tips: [
      '항성도에서 아직 가 보지 않은 별(흐린 이름)로 도약하면 「가 본 항성계」가 오른다.',
      '항성계에 도착하면 「현재 항성계」에서 천체를 골라 탐사하자. 정거장이 아닌 천체는 모두 탐사할 수 있다.',
      '탐사 자료는 학회(화성 등)에 넘기면 돈이 된다. 돈으로 엔진을 올리면 더 먼 빈칸에 닿는다.',
    ],
    starter: '루나 정거장에서 서윤이 합류한다. 태양계 안의 천체부터 탐사해 보자.',
    steps: [
      null,
      g('bori_tavern', { visited: 5, surveys: 6 }, '끝등불의 노파는 "빈칸 하나 못 메운 견습생"에게는 강 함장 얘기를 하지 않는다.', {
        speaker: '보리 할머니',
        text: '바 뒤의 노파가 당신 옷깃의 [여명호] 휘장을 힐끗 보고는 잔만 닦는다. "도현이 얘기를 들으러 왔나? 그 사람은 빈칸을 메우러 다니던 사람이야. 별지도에 네 손으로 적은 별이 몇 개나 있나? 더 보고 와. 그럼 그때 한 잔 따라 주지."',
      }),
      null,
      g('echo_finale', { visited: 12, surveys: 16 }, '에코는 지도를 가진 배에만 대답한다. 스승이 그린 만큼은 별지도를 채워야 한다.'),
    ],
  },
  empire: {
    name: '교역 장부',
    desc: '화성은 증명된 장부만 믿는다. 왕관에 이르는 길은 교역으로 쌓은 이익이다. 싸게 사서 비싸게 팔아라.',
    meters: ['profit'],
    tips: [
      '정거장의 「교역소」에서 특산(싸게 나는 물건)을 사서, 그 물건을 「수요」로 사 주는 정거장에 팔면 차익이 장부에 쌓인다.',
      '미션 패널의 「지금 할 수 있는 일」이 지금 시세로 가장 남는 교역길을 알려 준다.',
      '한 번에 너무 많이 사면 값이 오른다. 시세는 12일마다 바뀌고, 술집의 시장 소문에 품귀·과잉 소식이 돈다.',
    ],
    starter: '화물칸에 화성 과염소산염 6칸을 싣고 출발한다. 광산 세계(바너드 등)에 팔면 첫 이익이 장부에 적힌다.',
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
    tips: [
      '정거장의 「의뢰 게시판」에서 화물·승객·호송 의뢰를 맡아 기한 안에 목적지 정거장에 들르면 완수된다.',
      '의뢰를 끝낼 때마다 그 정거장 세력의 평판이 1 오른다. 여러 세력의 의뢰를 고루 맡아야 「우호 세력」이 늘어난다.',
      '특사의 재능으로 의뢰 보수가 15% 더 많다.',
    ],
    starter: '프록시마 개척지에서 루나행 승객 의뢰 하나를 이미 맡고 출발한다.',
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
    tips: [
      '정거장의 「부두 일거리」에서 「일하기」를 누르면 8시간 일하고 품삯을 받는다. 그 교대가 「부두 노동」으로 쌓인다.',
      '한 정거장의 일감은 금방 바닥나고, 다른 별에 다녀오는 동안에만 엿새에 하나씩 다시 생긴다. 여러 정거장을 돌며 일하자.',
      '이음은 지치지 않는다: 정거장마다 일감이 2교대 더 있고 품삯도 20% 더 받는다. 식량도 먹지 않는다.',
    ],
    starter: '루나 7번 부두에는 이음을 위한 일감이 넉넉히 남아 있다. 출발 전에 한 교대 일해 보자.',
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
    tips: [
      '가스 행성(목성형)이나 얼음 천체가 있는 항성계에서 「연료 채집」을 하면 연료를 직접 걷는다. 걷은 양이 「채집한 연료」로 쌓인다.',
      '보급소에서 연료를 사도 되지만, 선단의 길에는 산 연료는 쳐 주지 않는다. 탱크를 비우고 채집하자.',
      '정거장 술집에서 만난 사람을 동료로 들이면 「모은 동료」가 는다. 선실이 차면 정거장에 맡겨 둬도 된다.',
    ],
    starter: '고래자리 타우의 먼지 원반에서 바로 채집할 수 있다. 탱크는 반쯤 빈 채로 출발한다.',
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
    tips: [
      '정거장 「의뢰 게시판」의 현상금 의뢰를 맡고 그 항성계로 도약하면 은신처를 습격할 수 있다. 이기면 「승리한 전투」가 오른다.',
      '호송 의뢰와 항로에서 만나는 습격도 이기면 센다. 바루에게는 현상금 의뢰가 다른 함장보다 자주 붙는다.',
      '전투가 버겁다면 조선소의 「승무원 장비」 개조와 싸움 잘하는 동료(술집)를 먼저 챙기자.',
    ],
    starter: '칼리스토 자유항이 내건 첫 현상금 의뢰 하나를 맡고 출발한다.',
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
    tips: [
      '정거장의 「교역소」에서 물건을 사서, 산 값보다 비싸게 사 주는 정거장에 팔면 그 칸 수만큼 「운송한 화물」이 오른다.',
      '씨족의 배는 화물칸이 크다. 많이 싣고 멀리 나를수록 빨리 찬다. 누마의 고중력 단조강은 인류 세계 어디서나 비싸게 팔린다.',
      '미션 패널의 「지금 할 수 있는 일」이 지금 시세로 가장 남는 운송길을 알려 준다.',
    ],
    starter: '화물칸에 고중력 단조강 8칸을 싣고 출발한다. 인류의 정거장(바너드, 화성 등)에 팔면 첫 운송이 기록된다.',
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
    tips: [
      '항성계의 천체를 탐사하면 「탐사한 천체」가 오른다. 정거장이 아닌 천체는 모두 탐사할 수 있다.',
      '탐사 자료는 학회(제값)나 자료 중개상(일부 값)에 넘기면 「학회에 넘긴 자료」로 쌓인다.',
      '이세렌은 탐사 자료 가치가 20% 높고, 탐사할 때마다 명성이 더 오른다.',
    ],
    starter: '세 해의 성소 주변 천체부터 탐사해 보자. 도약 엔진이 좋아 학회 정거장에도 금방 닿는다.',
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
    tips: [
      '도약으로 건넌 거리가 「항해 거리」로 쌓인다. 짧게 여러 번보다 멀리 한 번이 같은 연료로 더 멀리 간다.',
      '실렌의 배는 도약 거리가 1광년 길고 채집에도 능하다. 연료는 가스 행성·얼음 천체에서 걷자.',
      '도약 목적지 목록에서 먼 별을 고르면 거리가 빨리 찬다.',
    ],
    starter: '포말하우트 고리에서 바로 연료를 채집할 수 있다.',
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
