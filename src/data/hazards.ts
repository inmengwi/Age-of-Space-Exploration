// The hardships of the road between the stars (no battles here): hazards that strike during a jump,
// the breakdowns they leave behind, and the troubles that come with well-paid contracts.
// Choices with a `roll` can fail: the crew, the ship's fittings and its condition move the odds (state.odds).
import type { Contract, FaultId, Help, PerkKind, Scene, TraitId, UpgradeId } from '../types';

// ───────────────────────────── breakdowns

export interface FaultDef {
  name: string;
  icon: string;
  /** What it does until mended, as the player reads it. */
  effect: string;
  /** Credits for the repair at a station. */
  price: number;
  /** Heals by itself after this many days. */
  heals?: number;
}

export const FAULTS: Record<FaultId, FaultDef> = {
  drive: { name: '위상 코일 균열', icon: '⚙', effect: '도약 연료 +20%', price: 90 },
  nav: { name: '항법 기준 어긋남', icon: '✧', effect: '도약 기간 +30%', price: 60 },
  life: { name: '산소 재생기 고장', icon: '♒', effect: '식량 소비 +50%', price: 60 },
  sensor: { name: '센서 백내장', icon: '◉', effect: '탐사 자료 가치 -25%, 항로 위험 +8%p', price: 70 },
  leak: { name: '연료관 누출', icon: '⛽', effect: '도약할 때마다 연료 2 더 소모', price: 50 },
  sick: { name: '선내 열병', icon: '✚', effect: '난관 성공 확률 -15%p, 12일 지나면 저절로 낫는다', price: 40, heals: 12 },
};

// ───────────────────────────── who helps with what

const help = (perks: PerkKind[], add: number, crew?: string): Help => ({ perks, crew, add });
const PILOT = help(['range', 'evasion', 'deep'], 25, 'seoyun');
const ENGINEER = help(['mend', 'repair', 'fuel'], 25, 'miro');
const MEDIC = help(['food', 'trust'], 25);
const SCIENCE = help(['survey', 'flare', 'surveyDays'], 25, 'elias');
const TALKER = help(['contract', 'trade', 'broker'], 25);
const fitted = (upgrade: UpgradeId, add: number): Help => ({ upgrade, add });

// ───────────────────────────── hazards of any jump

export const HAZARDS: Scene[] = [
  // ── inside the 41 ly zone
  {
    id: 'hz_dust', title: '성간 먼지 띠', trigger: 'hazard', weight: 3, cond: { deep: false }, start: 'a',
    nodes: {
      a: {
        text: '항로 앞이 뿌옇다. 티끌 하나하나는 연기 입자만 하지만, 이 속도에서는 모두 총알이다. 뱃머리 방호판이 우박 맞는 지붕처럼 울기 시작한다.',
        choices: [
          { text: '먼지가 옅은 틈을 찾아 빠져나간다.', roll: { base: 45, helps: [PILOT, fitted('sensor', 10)] }, next: 'ok', fail: 'bad' },
          { text: '속도를 줄이고 천천히 지난다. (2일)', effect: { days: 2 }, next: 'slow' },
          { text: '연료를 앞으로 뿜어 먼지를 이온화해 밀어낸다. (연료 5)', cond: { min: { fuel: 5 } }, lockedHint: '연료가 부족하다', effect: { res: { fuel: -5 } }, next: 'push' },
        ],
      },
      ok: { text: '먼지 띠에도 물길처럼 옅은 자리가 있다. 여명호가 그 결을 따라 미끄러져 나온다. 방호판에는 별가루 같은 자국만 남았다.', effect: { fame: 1 } },
      bad: { text: '옅은 틈인 줄 알았던 곳이 막다른 골목이었다. 방호판이 뚫리고 센서 덮개가 뿌옇게 갈려 나갔다.', effect: { res: { hull: -12 }, fault: 'sensor' } },
      slow: { text: '이틀 동안 배가 걷는 속도로 기어간다. 승무원들은 창에 붙어 먼지가 별빛에 반짝이는 것을 구경했다.' },
      push: { text: '푸른 불길이 먼지를 밀어내며 길을 연다. 연료계 바늘이 내려가는 것만 빼면 아름다운 광경이다.' },
    },
  },
  {
    id: 'hz_coil', title: '위상 코일 과열', trigger: 'hazard', weight: 3, start: 'a',
    nodes: {
      a: {
        text: '엔진실 온도가 치솟는다. 도약장을 붙드는 위상 코일 하나가 붉게 달아올랐다. 이대로 두면 도약 한가운데서 코일이 갈라진다.',
        choices: [
          { text: '도약을 유지한 채 코일을 갈아 끼운다.', roll: { base: 40, helps: [ENGINEER, fitted('drive', 6)] }, next: 'ok', fail: 'bad' },
          { text: '냉각제 대신 물을 들이붓는다. (물 1칸)', cond: { cargo: 'water' }, lockedHint: '화물칸에 물이 없다', effect: { cargo: { water: -1 } }, next: 'water' },
          { text: '엔진을 끄고 식을 때까지 표류한다. (3일)', effect: { days: 3 }, next: 'drift' },
        ],
      },
      ok: { text: '집게가 새 코일을 물리는 순간 엔진 소리가 한 음 낮아진다. 엔진실에서 환호성이 터진다.' },
      bad: { text: '코일이 손끝에서 갈라졌다. 배는 간신히 도약을 마쳤지만, 엔진이 연료를 물 마시듯 삼키기 시작한다.', effect: { fault: 'drive' } },
      water: { text: '엔진실이 하얀 김으로 가득 찬다. 코일은 멀쩡하다. 승무원들은 뜻밖의 사우나를 즐겼다.' },
      drift: { text: '사흘 동안 배는 별빛만 받으며 떠 있었다. 엔진이 꺼진 배는 놀랄 만큼 조용하다.' },
    },
  },
  {
    id: 'hz_cosmic', title: '고에너지 입자 소나기', trigger: 'hazard', weight: 2, start: 'a',
    nodes: {
      a: {
        text: '눈을 감아도 푸른 섬광이 보인다. 우주선(宇宙線) 입자가 눈 속을 지나가며 남기는 빛이다. 방사선 계기판이 노란색을 넘어 붉은색으로 간다.',
        choices: [
          { text: '화물칸의 물로 방호벽을 쌓고 그 안에 모인다.', cond: { cargo: 'water' }, lockedHint: '화물칸에 물이 없다', next: 'water' },
          { text: '입자 흐름을 읽어 배의 옆구리를 돌린다.', roll: { base: 45, helps: [SCIENCE, fitted('hull', 10)] }, next: 'ok', fail: 'bad' },
          { text: '전자장비를 모두 끄고 버틴다. (1일, 식량 6)', effect: { days: 1, res: { food: -6 } }, next: 'dark' },
        ],
      },
      water: { text: '물은 가장 오래된 방패다. 물통 사이에 둘러앉은 승무원들이 카드놀이를 하는 동안 소나기가 지나갔다.' },
      ok: { text: '배가 천천히 몸을 돌린다. 가장 두꺼운 연료 탱크가 입자를 대신 받아 냈다. 계기판이 다시 초록색으로 돌아온다.', effect: { data: 60 } },
      bad: { text: '계산이 조금 늦었다. 센서 감광판에 하얀 점이 눈보라처럼 박혔다. 며칠째 속이 메스꺼운 사람도 있다.', effect: { fault: 'sensor', res: { hull: -5 } } },
      dark: { text: '불을 끈 배 안에서 손전등 하나를 돌려 가며 옛이야기를 했다. 하루가 지나고 나서야 계기판이 잠잠해졌다.' },
    },
  },
  {
    id: 'hz_air', title: '산소 재생기의 곰팡이', trigger: 'hazard', weight: 2, start: 'a',
    nodes: {
      a: {
        text: '아침부터 모두 하품을 한다. 이산화탄소 수치가 높다. 재생기를 열어 보니 산소를 만드는 조류 수조에 검은 곰팡이가 번져 있다.',
        choices: [
          { text: '곰팡이만 골라 걷어 낸다.', roll: { base: 45, helps: [MEDIC, SCIENCE] }, next: 'ok', fail: 'bad' },
          { text: '신선 작물에서 뜬 조류로 수조를 새로 키운다. (신선 작물 1칸)', cond: { cargo: 'produce' }, lockedHint: '화물칸에 신선 작물이 없다', effect: { cargo: { produce: -1 } }, next: 'grow' },
          { text: '수조를 통째로 비우고 비상 산소를 쓴다. (식량 12)', cond: { min: { food: 12 } }, lockedHint: '식량이 부족하다', effect: { res: { food: -12 } }, next: 'dump' },
        ],
      },
      ok: { text: '밤을 새워 걷어 낸 끝에 수조가 다시 초록빛을 되찾는다. 배 안 공기에서 비 온 뒤 숲 냄새가 난다.' },
      bad: { text: '걷어 낸 자리마다 더 빠르게 번졌다. 재생기는 절반만 돌아가고, 모자란 몫은 식량 창고의 비상 식량으로 메워야 한다.', effect: { fault: 'life' } },
      grow: { text: '새 수조가 하루 만에 초록으로 물든다. 요리사는 상추를 잃었고, 모두는 공기를 얻었다.' },
      dump: { text: '아까운 양분까지 함께 버렸지만 숨은 쉴 수 있다.' },
    },
  },
  {
    id: 'hz_fever', title: '선실의 열병', trigger: 'hazard', weight: 2, cond: { deep: false }, start: 'a',
    nodes: {
      a: {
        text: '당직이 교대 시간에 나오지 않았다. 이마가 불덩이다. 지난 정거장에서 묻어온 변방 열병인 듯하다. 좁은 배에서 병은 공기보다 빨리 퍼진다.',
        choices: [
          { text: '의약품 상자를 연다. (의약품 1칸)', cond: { cargo: 'medicine' }, lockedHint: '화물칸에 의약품이 없다', effect: { cargo: { medicine: -1 } }, next: 'cure' },
          { text: '선실을 나눠 격리하고 돌본다.', roll: { base: 40, helps: [MEDIC, fitted('quarters', 10)] }, next: 'ok', fail: 'bad' },
          { text: '배를 세우고 모두 쉬게 한다. (3일)', effect: { days: 3 }, next: 'rest' },
        ],
      },
      cure: { text: '약은 하루 만에 들었다. 환자는 다음 날 아침 두 사람 몫을 먹었다.' },
      ok: { text: '문 앞에 놓인 죽그릇과 쪽지가 며칠 동안 오갔다. 열은 한 사람에게서 멈췄다.', effect: { fame: 1 } },
      bad: { text: '사흘째에는 절반이 앓아누웠다. 성한 사람도 두 몫의 당직에 지쳐 간다.', effect: { fault: 'sick' } },
      rest: { text: '사흘 동안 아무도 일하지 않았다. 기관실의 먼지까지 쉬는 것 같았다. 열은 내렸고, 모두 조금 머쓱해하며 자리로 돌아갔다.' },
    },
  },
  {
    id: 'hz_nav', title: '어긋난 기준별', trigger: 'hazard', weight: 3, cond: { deep: false }, start: 'a',
    nodes: {
      a: {
        text: '도약에서 나왔는데 하늘이 틀렸다. 있어야 할 자리에 기준별이 없다. 항법 컴퓨터는 세 개의 답을 내놓고, 셋 다 서로 다르다.',
        choices: [
          { text: '별을 직접 겨누어 위치를 다시 잡는다.', roll: { base: 45, helps: [PILOT, SCIENCE] }, next: 'ok', fail: 'bad' },
          { text: '펄서 신호가 모일 때까지 기다린다. (2일)', effect: { days: 2 }, next: 'pulsar' },
          { text: '되짚어 뛰어 알던 자리로 돌아간다. (연료 6)', cond: { min: { fuel: 6 } }, lockedHint: '연료가 부족하다', effect: { res: { fuel: -6 } }, next: 'back' },
        ],
      },
      ok: { text: '육분의를 닮은 낡은 조준기가 컴퓨터 셋을 이겼다. 별 세 개를 잇자 배의 자리가 한 점으로 모인다.', effect: { fame: 1 } },
      bad: { text: '사흘을 엉뚱한 별을 보고 날았다. 간신히 항로를 찾았지만 항법 장치의 기준값은 뒤죽박죽이 됐다.', effect: { days: 2, fault: 'nav' } },
      pulsar: { text: '우주의 등대는 약속을 어기지 않는다. 펄서 네 개의 박자가 맞물리자 답은 하나만 남았다.' },
      back: { text: '왔던 길로 짧게 뛰었다가 다시 뛴다. 두 번째 하늘은 제자리에 있었다.' },
    },
  },
  {
    id: 'hz_leak', title: '새는 연료관', trigger: 'hazard', weight: 2, start: 'a',
    nodes: {
      a: {
        text: '배 뒤로 은빛 꼬리가 길게 이어진다. 아름답지만 저건 연료다. 바깥쪽 배관 어딘가에 금이 갔다.',
        choices: [
          { text: '우주복을 입고 나가 틈을 메운다.', roll: { base: 45, helps: [ENGINEER, fitted('arms', 8)] }, next: 'ok', fail: 'bad' },
          { text: '합금판을 잘라 배관을 통째로 감싼다. (합금 1칸)', cond: { cargo: 'alloy' }, lockedHint: '화물칸에 합금이 없다', effect: { cargo: { alloy: -1 } }, next: 'patch' },
          { text: '그쪽 배관을 잠가 버린다. (연료 7)', effect: { res: { fuel: -7 } }, next: 'shut' },
        ],
      },
      ok: { text: '용접 불꽃이 꺼지자 은빛 꼬리도 끊긴다. 돌아온 작업자의 헬멧에 얼어붙은 연료가 눈꽃처럼 피어 있다.' },
      bad: { text: '메운 자리 옆이 다시 터졌다. 장갑까지 얼어붙어 더는 버틸 수 없었다. 배관은 조금씩 계속 샌다.', effect: { res: { fuel: -4 }, fault: 'leak' } },
      patch: { text: '투박한 합금 붕대가 배관을 감았다. 조선소 사람이 보면 웃겠지만, 새지 않는다.' },
      shut: { text: '배관에 남은 연료는 우주에 줘 버렸다. 은빛 꼬리가 한동안 배를 따라오다 흩어진다.' },
    },
  },
  {
    id: 'hz_fire', title: '화물칸 화재', trigger: 'hazard', weight: 2, start: 'a',
    nodes: {
      a: {
        text: '무중력의 불은 위로 타오르지 않는다. 둥근 불덩이가 화물칸 한가운데 조용히 떠서 상자들 쪽으로 번져 간다.',
        choices: [
          { text: '소화기를 들고 뛰어든다.', roll: { base: 50, helps: [ENGINEER, fitted('arms', 8)] }, next: 'ok', fail: 'bad' },
          { text: '화물칸 문을 열어 공기를 빼 버린다. (화물 3칸을 잃는다)', effect: { spill: 3 }, next: 'vent' },
        ],
      },
      ok: { text: '마지막 불씨가 구슬처럼 떠다니다 꺼졌다. 그을린 얼굴들이 서로를 보고 웃음을 터뜨린다.' },
      bad: { text: '불은 껐지만 벽 안쪽 배선까지 탔다. 맡은 화물 상자에도 그을음이 앉았다.', effect: { res: { hull: -12 }, spill: 1, contract: -15 } },
      vent: { text: '문이 열리자 불은 숨이 끊기듯 사라졌다. 짐 몇 상자도 별들 사이로 천천히 멀어진다.' },
    },
  },
  {
    id: 'hz_dwarf', title: '보이지 않는 별', trigger: 'hazard', weight: 2, cond: { deep: false }, start: 'a',
    nodes: {
      a: {
        text: '빈 우주여야 할 곳에서 배가 옆으로 끌린다. 성도에 없는 갈색 왜성이다. 별이 되지 못한 어두운 덩어리가 여명호를 붙잡고 놓아주지 않는다.',
        choices: [
          { text: '끌리는 힘을 타고 돌아 튕겨 나간다.', roll: { base: 40, helps: [PILOT, fitted('drive', 6)] }, next: 'ok', fail: 'bad' },
          { text: '엔진을 끝까지 올려 뿌리친다. (연료 8)', cond: { min: { fuel: 8 } }, lockedHint: '연료가 부족하다', effect: { res: { fuel: -8 } }, next: 'burn' },
          { text: '넓은 궤도를 그리며 서서히 벗어난다. (3일)', effect: { days: 3 }, next: 'orbit' },
        ],
      },
      ok: { text: '한 바퀴를 돌아 나온 여명호가 새총알처럼 튀어 나간다. 성도의 빈칸에 새 점 하나가 찍혔다.', effect: { data: 120, fame: 2 } },
      bad: { text: '너무 깊이 내려갔다. 선체가 비명을 지르고, 엔진은 한계를 넘겨 타올랐다.', effect: { res: { hull: -14 }, fault: 'drive' } },
      burn: { text: '엔진이 포효하고 붉은 어둠이 뒤로 멀어진다. 연료계만 빼고 모두 안도한다.' },
      orbit: { text: '사흘 동안 창밖에는 자줏빛으로 희미하게 달아오른 구름 띠만 보였다. 관측 기록은 꽤 쌓였다.', effect: { data: 50 } },
    },
  },
  {
    id: 'hz_nerves', title: '날 선 침묵', trigger: 'hazard', weight: 2, cond: { deep: false }, start: 'a',
    nodes: {
      a: {
        text: '식당이 조용하다. 며칠째 같은 얼굴, 같은 벽, 같은 메뉴. 누군가 컵을 세게 내려놓은 뒤로 아무도 말을 하지 않는다. 난파보다 무서운 게 이런 침묵이라고, 늙은 선장들은 말한다.',
        choices: [
          { text: '모두를 불러 앉히고 속을 털어놓게 한다.', roll: { base: 45, helps: [TALKER, MEDIC] }, next: 'ok', fail: 'bad' },
          { text: '창고를 털어 잔치를 연다. (식량 14)', cond: { min: { food: 14 } }, lockedHint: '식량이 부족하다', effect: { res: { food: -14 } }, next: 'feast' },
          { text: '특별 수당을 약속한다. (크레딧 80)', cond: { min: { credits: 80 } }, lockedHint: '크레딧이 부족하다', effect: { res: { credits: -80 } }, next: 'pay' },
        ],
      },
      ok: { text: '첫마디가 어려웠을 뿐이다. 한 시간 뒤에는 서로의 흉내를 내며 웃고 있었다.', effect: { morale: 1 } },
      bad: { text: '말은 칼이 되어 돌아왔다. 문 닫히는 소리가 배 안에 몇 번이고 울린다.', effect: { morale: -1 } },
      feast: { text: '통조림 케이크에 초 대신 납땜 인두를 꽂았다. 노래는 형편없었고, 그래서 다들 웃었다.' },
      pay: { text: '돈이 외로움을 고치지는 못한다. 그래도 다음 정거장에서 뭘 할지 떠들 거리는 생겼다.' },
    },
  },

  // ── deep space
  {
    id: 'hz_capsule', title: '깨어난 동면 캡슐', trigger: 'hazard', weight: 3, cond: { deep: true }, start: 'a',
    nodes: {
      a: {
        text: '동면 구역의 불이 하나씩 꺼진다. 캡슐 냉각기가 고장 났다. 잠든 승무원들의 체온이 제각각 오르고 있다.',
        choices: [
          { text: '한 사람씩 손으로 온도를 맞춘다.', roll: { base: 40, helps: [MEDIC, ENGINEER] }, next: 'ok', fail: 'bad' },
          { text: '의약품으로 버티게 하며 천천히 깨운다. (의약품 1칸)', cond: { cargo: 'medicine' }, lockedHint: '화물칸에 의약품이 없다', effect: { cargo: { medicine: -1 } }, next: 'cure' },
          { text: '모두 깨워 남은 길을 뜬눈으로 간다. (식량 25)', cond: { min: { food: 25 } }, lockedHint: '식량이 부족하다', effect: { res: { food: -25 } }, next: 'awake' },
        ],
      },
      ok: { text: '밤새 캡슐 사이를 뛰어다녔다. 아침이 되자 숨소리들이 다시 하나의 박자로 가라앉는다. 자던 사람들은 아무것도 모른다.', effect: { fame: 2 } },
      bad: { text: '너무 빨리 깨어난 사람들이 떨면서 토한다. 동면병이다. 며칠은 제구실을 못 할 것이다.', effect: { fault: 'sick', res: { food: -8 } } },
      cure: { text: '약 기운이 도는 동안 하나씩 눈을 뜬다. "벌써 도착했어요?" 아직 절반이라는 대답에 모두 도로 눕는다.' },
      awake: { text: '좁은 배에서 몇 주를 함께 깨어 있었다. 식량은 줄었지만, 은하의 팔을 맨눈으로 건넌 사람은 많지 않다.' },
    },
  },
  {
    id: 'hz_shock', title: '초신성의 메아리', trigger: 'hazard', weight: 2, cond: { deep: true }, start: 'a',
    nodes: {
      a: {
        text: '수천 년 전에 죽은 별의 충격파가 아직도 퍼져 나가고 있다. 수백만 도로 달궈진 기체의 벽이 항로를 가로막는다.',
        choices: [
          { text: '충격파의 얇은 곳을 골라 뚫고 지난다.', roll: { base: 40, helps: [PILOT, fitted('hull', 12)] }, next: 'ok', fail: 'bad' },
          { text: '벽을 따라 멀리 돌아간다. (5일)', effect: { days: 5 }, next: 'around' },
          { text: '방어막에 연료를 쏟아붓는다. (연료 9)', cond: { min: { fuel: 9 } }, lockedHint: '연료가 부족하다', effect: { res: { fuel: -9 } }, next: 'shield' },
        ],
      },
      ok: { text: '선체가 종처럼 울리고, 다음 순간 고요하다. 뒤돌아보니 산소의 초록빛과 수소의 붉은빛이 커튼처럼 드리워 있다.', effect: { data: 160, fame: 2 } },
      bad: { text: '벽은 보기보다 두꺼웠다. 바깥 장갑이 물집처럼 부풀고 안테나가 녹아내렸다.', effect: { res: { hull: -20 }, fault: 'sensor' } },
      around: { text: '닷새 동안 빛의 벽을 옆에 두고 날았다. 지금 우리 몸속의 철도 이런 벽을 타고 왔을 것이다.' },
      shield: { text: '방어막이 하얗게 타오르며 버틴다. 연료를 먹고 자란 껍질 속에서 배는 무사하다.' },
    },
  },
  {
    id: 'hz_shear', title: '찢어지는 도약장', trigger: 'hazard', weight: 3, cond: { deep: true }, start: 'a',
    nodes: {
      a: {
        text: '심우주 도약장이 흔들린다. 뱃머리와 고물이 서로 다른 속도로 흐르는 것 같다. 복도 끝이 고무줄처럼 늘어났다 돌아온다.',
        choices: [
          { text: '도약장의 박자를 손으로 맞춘다.', roll: { base: 40, helps: [help(['deep', 'range'], 25, 'elias'), ENGINEER] }, next: 'ok', fail: 'mid' },
          { text: '도약을 끊고 안전한 곳에서 다시 뛴다. (연료 10)', cond: { min: { fuel: 10 } }, lockedHint: '연료가 부족하다', effect: { res: { fuel: -10 } }, next: 'again' },
        ],
      },
      ok: { text: '떨림이 잦아든다. 복도는 다시 복도 길이만 하다. 엔진 기록에는 아무도 본 적 없는 파형이 남았다.', effect: { data: 100 } },
      mid: {
        text: '박자가 어긋났다. 코일 하나가 튀어 나가고, 도약장이 배의 뒤쪽을 잡아당긴다. 지금 결정해야 한다.',
        choices: [
          { text: '뒤쪽 화물칸을 떼어 버린다. (화물 5칸을 잃는다)', effect: { spill: 5, contract: -20 }, next: 'cut' },
          { text: '끝까지 붙든다.', effect: { res: { hull: -15 }, fault: 'drive' }, next: 'hold' },
        ],
      },
      cut: { text: '상자들이 길게 늘어나다가 빛 한 줄기가 되어 사라진다. 배는 가벼워졌고, 살아 있다.' },
      hold: { text: '선체가 버텨 냈다. 그러나 엔진 소리가 예전 같지 않다.' },
      again: { text: '도약장 밖은 이름 없는 어둠이다. 숨을 고르고, 다시 센다. 셋, 둘, 하나.' },
    },
  },
  {
    id: 'hz_lens', title: '휘어진 별빛', trigger: 'hazard', weight: 2, cond: { deep: true }, start: 'a',
    nodes: {
      a: {
        text: '앞쪽 별들이 둥글게 밀려나 고리를 이룬다. 그 한가운데에는 아무것도 없다. 떠돌이 블랙홀이다. 빛조차 돌아 나오는 자리로 항로가 곧장 이어진다.',
        choices: [
          { text: '바깥 궤도를 스쳐 속도를 얻는다.', roll: { base: 35, helps: [PILOT, SCIENCE] }, next: 'ok', fail: 'bad' },
          { text: '항로를 크게 꺾는다. (연료 8)', cond: { min: { fuel: 8 } }, lockedHint: '연료가 부족하다', effect: { res: { fuel: -8 } }, next: 'turn' },
          { text: '아주 멀리 돌아간다. (6일)', effect: { days: 6 }, next: 'far' },
        ],
      },
      ok: { text: '별빛의 고리가 창을 한 바퀴 돌아 뒤로 물러난다. 시계가 정거장보다 몇 분 늦어졌다. 우리는 그만큼 젊어졌다.', effect: { data: 220, fame: 3, res: { fuel: 6 } } },
      bad: { text: '조금 깊었다. 배 안의 하루가 바깥에서는 엿새였다. 항법 시계는 모두 틀렸고, 선체에는 잡아 늘인 자국이 남았다.', effect: { days: 6, res: { hull: -12 }, fault: 'nav' } },
      turn: { text: '엔진이 길게 울고, 별빛의 고리가 천천히 옆으로 비켜난다. 아무도 한동안 말이 없었다.' },
      far: { text: '엿새를 돌아서 간다. 검은 점은 끝까지 보이지 않았다. 그 자리만 별이 없을 뿐이었다.' },
    },
  },
  {
    id: 'hz_glare', title: '은하핵의 눈부심', trigger: 'hazard', weight: 4, cond: { deep: true, region: 'core' }, start: 'a',
    nodes: {
      a: {
        text: '은하 중심에 가까워질수록 밤이 사라진다. 빽빽한 별들과 감마선이 창을 하얗게 태운다. 관측 장비가 하나씩 눈을 감는다.',
        choices: [
          { text: '남은 센서를 묶어 한 눈으로 본다.', roll: { base: 40, helps: [SCIENCE, fitted('sensor', 12)] }, next: 'ok', fail: 'bad' },
          { text: '먼지 구름 그늘로만 골라 간다. (4일)', effect: { days: 4 }, next: 'shade' },
        ],
      },
      ok: { text: '여러 눈을 하나로 모으자 하얀 어둠 속에서 길이 떠오른다. 은하의 심장을 이렇게 또렷이 본 배는 드물다.', effect: { data: 200, fame: 2 } },
      bad: { text: '센서가 타 버렸다. 마지막 구간은 눈을 감은 채 외운 대로 날았다. 선체 곳곳이 긁혔다.', effect: { res: { hull: -14 }, fault: 'sensor' } },
      shade: { text: '먼지의 그늘은 서늘하고 어둡다. 중심의 빛은 가끔 구름 틈으로만 새어 들어온다.' },
    },
  },
];

/** Breakdowns a hazard can leave (a ship that already has one meets something else). */
export const HAZARD_FAULTS: Record<string, FaultId[]> = Object.fromEntries(
  HAZARDS.map((sc) => [sc.id, Object.values(sc.nodes).flatMap((n) => [n.effect?.fault, ...(n.choices ?? []).map((c) => c.effect?.fault)]).filter((f): f is FaultId => !!f)]),
);

// ───────────────────────────── contracts with a catch

export interface TraitDef {
  kind: Contract['kind'];
  name: string;
  /** Read on the board before signing. */
  hint: string;
  /** How dangerous a contract with this catch is: 2 or 3. */
  danger: 2 | 3;
  /** What the pay hangs on: shown with a percentage once something goes wrong. */
  gauge: string;
  /** The trouble waits at the destination star instead of anywhere on the way. */
  atGoal?: boolean;
  /** Suffers with the hull: every point lost on a jump costs a percent. */
  jolts?: boolean;
  /** Multiplies the days allowed. */
  haste?: number;
}

export const TRAITS: Record<TraitId, TraitDef> = {
  fragile: { kind: 'cargo', name: '깨지기 쉬운 화물', hint: '도약 중에 선체가 상하면 화물도 상해 보수가 깎인다.', danger: 2, gauge: '화물 상태', jolts: true },
  cold: { kind: 'cargo', name: '저온 화물', hint: '운송 내내 얼려 두어야 한다. 냉동고가 말썽을 부릴 수 있다.', danger: 2, gauge: '화물 상태' },
  volatile: { kind: 'cargo', name: '불안정한 화물', hint: '흔들리면 터질 수 있다. 선체가 상하면 화물도 상한다.', danger: 3, gauge: '화물 상태', jolts: true },
  sealed: { kind: 'cargo', name: '봉인된 화물', hint: '묻지 말라고 한다. 누군가 찾으러 올 것이다.', danger: 3, gauge: '화물 상태' },
  vip: { kind: 'passenger', name: '까다로운 귀빈', hint: '불편하면 보수를 깎는다.', danger: 2, gauge: '승객 만족' },
  patient: { kind: 'passenger', name: '위중한 환자', hint: '기한이 짧다. 가는 길에 고비가 온다.', danger: 2, gauge: '환자 상태', haste: 0.7 },
  hunted: { kind: 'passenger', name: '쫓기는 승객', hint: '추격자가 따라붙는다.', danger: 3, gauge: '승객 상태' },
  storm: { kind: 'survey', name: '방사선대 관측', hint: '목적지에 닿으면 거센 방사선대를 뚫어야 한다.', danger: 2, gauge: '관측 장비', atGoal: true },
  debris: { kind: 'survey', name: '파편 지대 관측', hint: '목적지가 부서진 위성 조각에 싸여 있다. 선체를 크게 다칠 수 있다.', danger: 3, gauge: '관측 장비', atGoal: true },
  mines: { kind: 'bounty', name: '기뢰밭 은신처', hint: '습격하기 전에 은신처를 두른 기뢰밭을 지나야 한다.', danger: 3, gauge: '현상금', atGoal: true },
  limping: { kind: 'escort', name: '고장 난 화물선', hint: '매복에 더해, 낡은 화물선 엔진이 도중에 멈출 수 있다.', danger: 3, gauge: '화물선 상태' },
};

/** Pay of a dangerous contract against a plain one of the same kind and distance. */
export const DANGER_PAY: Record<1 | 2 | 3, number> = { 1: 1, 2: 1.2, 3: 1.4 };
/** Plain contracts never pay this much: work worth more always comes with a catch. */
export const PLAIN_MAX = 800;

const trouble = (at: TraitId, title: string, nodes: Scene['nodes']): Scene => ({ id: `ct_${at}`, title, trigger: 'contract', at, start: 'a', nodes });

export const TROUBLES: Scene[] = [
  trouble('fragile', '흔들리는 상자', {
    a: {
      text: '화물칸에서 유리 우는 소리가 난다. 고정대 하나가 풀려, 거울 렌즈가 든 상자들이 도약의 떨림에 맞춰 조금씩 미끄러지고 있다.',
      choices: [
        { text: '떨림이 멎는 순간에 맞춰 다시 묶는다.', roll: { base: 45, helps: [ENGINEER, help(['cargo'], 25)] }, next: 'ok', fail: 'bad' },
        { text: '도약을 멈추고 상자를 모두 새로 싼다. (2일)', effect: { days: 2 }, next: 'pack' },
        { text: '운에 맡긴다.', effect: { contract: -30 }, next: 'luck' },
      ],
    },
    ok: { text: '마지막 끈이 조여진다. 상자들이 숨을 멈춘 듯 조용하다.' },
    bad: { text: '손끝에서 상자 하나가 빠져나갔다. 받는 쪽에서 절대 모른 척해 주지 않을 소리가 났다.', effect: { contract: -40 } },
    pack: { text: '담요와 베개까지 동원했다. 이틀 동안 승무원들은 맨바닥에서 잤고, 렌즈는 푹신하게 갔다.' },
    luck: { text: '밤새 유리 우는 소리가 났다. 아침에 열어 보니 금 간 것이 여럿이다.' },
  }),
  trouble('cold', '녹아 가는 냉동고', {
    a: {
      text: '냉동고 온도가 오르고 있다. 안에는 개척지 아이들에게 갈 백신이 들어 있다. 눈금이 한 칸 오를 때마다 약병 수십 개가 물이 된다.',
      choices: [
        { text: '냉동고 압축기를 뜯어 고친다.', roll: { base: 45, helps: [ENGINEER, MEDIC] }, next: 'ok', fail: 'bad' },
        { text: '연료 냉각관을 끌어다 식힌다. (연료 6)', cond: { min: { fuel: 6 } }, lockedHint: '연료가 부족하다', effect: { res: { fuel: -6 } }, next: 'fuel' },
        { text: '화물칸의 얼음물로 감싼다. (물 1칸)', cond: { cargo: 'water' }, lockedHint: '화물칸에 물이 없다', effect: { cargo: { water: -1 }, contract: -10 }, next: 'ice' },
        { text: '상한 것부터 골라 버린다.', effect: { contract: -40 }, next: 'toss' },
      ],
    },
    ok: { text: '압축기가 기침을 하더니 다시 돈다. 성에가 창을 덮는 것을 보고 이렇게 기뻐한 적은 없었다.' },
    bad: { text: '압축기는 끝내 살아나지 않았다. 담요와 드라이아이스로 버텼지만 절반 가까이 녹았다.', effect: { contract: -45 } },
    fuel: { text: '영하 250도의 연료가 냉동고를 감싸고 흐른다. 이보다 비싼 얼음은 없을 것이다.' },
    ice: { text: '얼음이 녹는 속도와 배의 속도가 겨룬다. 대부분은 지켜 냈다.' },
    toss: { text: '아직 차가운 병만 남겼다. 누군가는 맞지 못할 것이다.' },
  }),
  trouble('volatile', '떨리는 격납 용기', {
    a: {
      text: '경보등이 붉게 돈다. 반물질 연료봉을 붙든 자기장이 흔들리고 있다. 한 알이라도 벽에 닿으면 화물칸은 없다.',
      choices: [
        { text: '자기장의 떨림에 맞춰 반대 박자를 넣는다.', roll: { base: 35, helps: [SCIENCE, ENGINEER] }, next: 'ok', fail: 'bad' },
        { text: '배의 전력을 모두 격납 용기로 돌린다. (연료 9)', cond: { min: { fuel: 9 } }, lockedHint: '연료가 부족하다', effect: { res: { fuel: -9 } }, next: 'power' },
        { text: '흔들리는 연료봉을 우주로 쏘아 버린다.', effect: { contract: -50 }, next: 'eject' },
      ],
    },
    ok: { text: '떨림과 떨림이 만나 고요가 된다. 식은땀이 물방울이 되어 떠다닌다.', effect: { fame: 1 } },
    bad: { text: '빛이 먼저 왔다. 용기 하나가 터지며 화물칸 문이 안쪽에서 부풀었다. 남은 것들은 간신히 버티고 있다.', effect: { res: { hull: -22 }, contract: -20 } },
    power: { text: '배 안의 불이 모두 꺼지고 격납 용기만 푸르게 빛난다. 깜깜한 식당에서 저녁을 먹었다.' },
    eject: { text: '멀리서 새 별 하나가 켜졌다가 진다. 보수의 절반짜리 별이다.' },
  }),
  trouble('sealed', '화물을 찾는 배', {
    a: {
      speaker: '검은 제복의 검문관',
      text: '"화물 목록 세 번째 줄, 빈칸이군요." 표식 없는 배가 도약 출구에서 기다리고 있었다. 검문관은 봉인된 상자가 어디 있는지 이미 아는 눈치다.',
      choices: [
        { text: '태연하게 다른 상자로 안내한다.', roll: { base: 35, helps: [TALKER, help(['evasion', 'cargo'], 20)] }, next: 'ok', fail: 'bad' },
        { text: '"빈칸을 채우는 값이 얼마죠?" (크레딧 180)', cond: { min: { credits: 180 } }, lockedHint: '크레딧이 부족하다', effect: { res: { credits: -180 } }, next: 'bribe' },
        { text: '승선 통로를 떼고 싸울 준비를 한다. (백병전)', battle: 'inspection', next: 'fight', lose: 'bad' },
        { text: '봉인을 뜯어 보여 준다.', effect: { contract: -60, rep: { earth: 1 } }, next: 'open' },
      ],
    },
    ok: { text: '검문관은 상추 상자를 세 개나 열어 보고 돌아갔다. 봉인된 상자는 그가 앉았던 의자 밑에 있었다.', effect: { fame: 1 } },
    bad: { text: '봉인된 상자가 끌려 나온다. 절반은 압수됐고, 나머지는 "운 좋은 줄 알라"는 말과 함께 돌아왔다.', effect: { contract: -50, rep: { earth: -1 } } },
    bribe: { speaker: '검은 제복의 검문관', text: '"오타였군요." 검문관이 직접 빈칸에 「농기계 부품」이라고 적어 넣는다.' },
    fight: { text: '표식 없는 배는 표식 없는 채로 물러났다. 상자 안에 무엇이 들었는지는 이제 정말로 알고 싶지 않다.' },
    open: { text: '안에는 낡은 편지 묶음과 이름이 지워진 명단이 있었다. 검문관은 몇 장을 챙겼다. 의뢰인은 기뻐하지 않을 것이다.' },
  }),
  trouble('vip', '귀빈의 불만', {
    a: {
      speaker: '귀빈',
      text: '"엔진 소리가 거슬려서 잠을 못 자겠소. 침대는 딱딱하고, 창은 작고, 어제 그 죽은 대체 무엇이오?" 귀빈은 불만 목록을 두 장째 쓰고 있다.',
      choices: [
        { text: '항해 이야기로 마음을 사로잡는다.', roll: { base: 45, helps: [TALKER, help(['fame', 'story'], 20)] }, next: 'ok', fail: 'bad' },
        { text: '창고를 열어 만찬을 차린다. (식량 15)', cond: { min: { food: 15 } }, lockedHint: '식량이 부족하다', effect: { res: { food: -15 } }, next: 'dinner' },
        { text: '엔진을 줄이고 조용히 간다. (2일)', effect: { days: 2 }, next: 'quiet' },
        { text: '"여긴 여객선이 아닙니다."', effect: { contract: -35 }, next: 'cold' },
      ],
    },
    ok: { speaker: '귀빈', text: '"그래서 그 블랙홀은 어찌 됐소?" 새벽까지 이야기를 듣던 귀빈은 불만 목록을 접어 책갈피로 썼다.' },
    bad: { text: '이야기 도중에 귀빈은 하품을 했고, 목록은 세 장으로 늘었다.', effect: { contract: -35 } },
    dinner: { text: '통조림과 말린 과일로 차린 일곱 접시. 귀빈은 마지막 접시에서 처음으로 웃었다.' },
    quiet: { text: '엔진이 속삭이듯 돈다. 귀빈은 아기처럼 잤고, 기관실은 이틀 동안 까치발로 다녔다.' },
    cold: { speaker: '귀빈', text: '"보수에 대해서는 도착해서 이야기합시다."' },
  }),
  trouble('patient', '고비의 밤', {
    a: {
      text: '환자의 숨이 얕아진다. 병원이 있는 항구까지는 아직 멀다. 보호자가 손을 잡은 채 함장을 올려다본다.',
      choices: [
        { text: '배 안에서 응급 처치를 한다.', roll: { base: 35, helps: [MEDIC, SCIENCE] }, next: 'ok', fail: 'bad' },
        { text: '화물칸의 의약품을 쓴다. (의약품 1칸)', cond: { cargo: 'medicine' }, lockedHint: '화물칸에 의약품이 없다', effect: { cargo: { medicine: -1 } }, next: 'cure' },
        { text: '선실의 중력과 온도를 낮춰 심장의 짐을 덜어 준다. (연료 8)', cond: { min: { fuel: 8 } }, lockedHint: '연료가 부족하다', effect: { res: { fuel: -8 }, contract: -10 }, next: 'float' },
      ],
    },
    ok: { text: '동이 트는 시각은 없지만, 숨이 고르게 돌아온 순간을 모두 아침이라고 불렀다.', effect: { morale: 1, fame: 1 } },
    bad: { text: '고비는 넘겼으나 환자는 깨어나지 못했다. 항구의 의사들이 할 일이 훨씬 많아졌다.', effect: { contract: -45 } },
    cure: { text: '약이 듣는다. 환자는 창밖의 별을 보며 저 중 어느 것이 집이냐고 물었다.' },
    float: { text: '환자의 몸이 침대에서 한 뼘 떠오른다. 심장이 할 일이 줄어들자 숨이 조금 깊어졌다.' },
  }),
  trouble('hunted', '따라붙는 그림자', {
    a: {
      speaker: '승객',
      text: '"저 배예요. 세 번째 정거장부터 계속 보였어요." 승객의 손이 떨린다. 뒤쪽 항적에 불 꺼진 배 하나가 따라온다.',
      choices: [
        { text: '항적을 지우고 혜성 꼬리에 숨는다.', roll: { base: 35, helps: [PILOT, fitted('sensor', 8)] }, next: 'ok', fail: 'found' },
        { text: '연료를 태워 멀리 돌아 따돌린다. (연료 7, 2일)', cond: { min: { fuel: 7 } }, lockedHint: '연료가 부족하다', effect: { res: { fuel: -7 }, days: 2 }, next: 'shake' },
        { text: '뱃머리를 돌려 맞선다. (함대전)', fleet: 'pirate_raid', next: 'won', lose: 'taken' },
      ],
    },
    ok: { text: '꼬리의 얼음 알갱이 속에서 엔진을 끄고 숨을 죽인다. 그림자는 바로 옆을 지나쳐 어둠으로 사라졌다.', effect: { fame: 1 } },
    found: {
      text: '탐조등이 혜성 꼬리를 뚫고 여명호를 비춘다. 들켰다.',
      choices: [
        { text: '승선해 오는 추격자들과 맞선다. (백병전)', battle: 'pirate_boarding', next: 'won', lose: 'taken' },
        { text: '승객이 가진 돈에 보태어 놓아 달라고 한다. (크레딧 200)', cond: { min: { credits: 200 } }, lockedHint: '크레딧이 부족하다', effect: { res: { credits: -200 }, contract: -15 }, next: 'paid' },
        { text: '선체로 밀치고 빠져나간다.', effect: { res: { hull: -18 }, contract: -15 }, next: 'ram' },
      ],
    },
    shake: { text: '사흘 길을 닷새로 늘려 돌았다. 뒤쪽 하늘에는 이제 별만 있다.' },
    won: { speaker: '승객', text: '"왜 쫓기는지 안 물어보시네요." 추격선이 멀어진다. 함장은 어깨만 으쓱했다.' },
    taken: { text: '추격자들은 승객의 가방을 빼앗고, 승객까지 데려가려다 다가오는 순찰 신호에 물러났다. 승객은 살았지만 많은 것을 잃었다.', effect: { contract: -50 } },
    paid: { text: '돈을 세는 동안 탐조등이 꺼졌다. 승객은 도착할 때까지 말이 없었다.' },
    ram: { text: '금속이 비명을 지르고, 두 배가 서로를 긁으며 엇갈린다. 여명호가 먼저 도약했다.' },
  }),
  trouble('storm', '방사선대', {
    a: {
      text: '의뢰받은 천체로 가는 길목에 보이지 않는 폭풍이 돈다. 자기장에 붙잡힌 입자들이 도넛처럼 겹겹이 두르고 있다. 관측 장비는 이런 곳을 견디도록 만들어지지 않았다.',
      choices: [
        { text: '극지방의 좁은 틈으로 파고든다.', roll: { base: 45, helps: [SCIENCE, PILOT] }, next: 'ok', fail: 'bad' },
        { text: '폭풍이 약해지는 때를 기다린다. (3일)', effect: { days: 3 }, next: 'wait' },
        { text: '장비를 꺼 둔 채 그대로 지난다.', effect: { res: { hull: -10 }, contract: -20 }, next: 'through' },
      ],
    },
    ok: { text: '오로라가 양쪽으로 갈라지며 문을 연다. 틈은 배 한 척 너비였고, 관측 기록은 덤이다.', effect: { data: 80 } },
    bad: { text: '틈은 생각보다 빨리 닫혔다. 센서 절반이 하얗게 멀었다.', effect: { contract: -30, fault: 'sensor' } },
    wait: { text: '별이 자전을 마칠 때까지 사흘을 기다렸다. 폭풍은 썰물처럼 물러났다.' },
    through: { text: '선체가 타닥타닥 소리를 내며 입자를 받아 낸다. 다시 켠 장비 몇 개는 깨어나지 않았다.' },
  }),
  trouble('debris', '부서진 위성의 띠', {
    a: {
      text: '목적지 둘레는 부서진 위성의 무덤이다. 산만 한 바위부터 주먹만 한 조각까지, 서로 부딪치며 끝없이 새 조각을 낳는다. 의뢰인이 왜 그 값을 불렀는지 알겠다.',
      choices: [
        { text: '바위의 흐름을 읽으며 뚫고 들어간다.', roll: { base: 35, helps: [PILOT, fitted('sensor', 8), fitted('hull', 8)] }, next: 'ok', fail: 'bad' },
        { text: '큰 바위 뒤에 붙어 함께 흘러 들어간다. (4일)', effect: { days: 4 }, next: 'ride' },
        { text: '멀리서 망원 관측으로 때운다.', effect: { contract: -45 }, next: 'afar' },
      ],
    },
    ok: { text: '조각과 조각 사이의 박자가 보이기 시작한다. 여명호는 춤추듯 띠를 가로질러 고요한 안쪽으로 나왔다.', effect: { fame: 2, data: 100 } },
    bad: { text: '집채만 한 바위는 피했다. 그 뒤에 숨어 있던 작은 것들은 피하지 못했다.', effect: { res: { hull: -24 }, contract: -20, fault: 'leak' } },
    ride: { text: '나흘 동안 바위 하나를 이웃 삼아 지냈다. 승무원들은 그 바위에 이름까지 붙여 주었다.' },
    afar: { text: '흐릿한 사진 몇 장. 의뢰인은 약속한 값을 다 주지 않을 것이다.' },
  }),
  trouble('mines', '은신처의 기뢰밭', {
    a: {
      text: '현상범의 은신처 둘레에 작은 점들이 떠 있다. 하나하나가 엔진 열을 쫓는 기뢰다. 싸움은 문 앞에 닿기도 전에 시작됐다.',
      choices: [
        { text: '엔진을 끄고 관성만으로 사이를 지난다.', roll: { base: 40, helps: [PILOT, SCIENCE] }, next: 'ok', fail: 'bad' },
        { text: '화물 상자에 불을 붙여 미끼로 던진다. (화물 2칸을 잃는다)', cond: { hold: 2 }, lockedHint: '내 화물이 2칸 있어야 한다', effect: { spill: 2 }, next: 'bait' },
        { text: '하나씩 멀리서 쏘아 길을 낸다. (2일)', effect: { days: 2, contract: -15 }, next: 'shoot' },
      ],
    },
    ok: { text: '숨소리까지 줄인 두 시간. 마지막 기뢰가 창 옆을 스쳐 뒤로 물러난다. 놈들은 아직 모른다.', effect: { fame: 1 } },
    bad: { text: '하나가 눈을 떴고, 나머지가 따라 깨어났다. 폭발이 배 옆구리를 잇달아 때린다.', effect: { res: { hull: -22 } } },
    bait: { text: '불붙은 상자를 쫓아 기뢰들이 몰려간다. 뒤쪽에서 꽃다발 같은 폭발이 핀다.' },
    shoot: { text: '이틀 동안 사격 연습을 했다. 그사이 놈들의 부하 몇이 값나가는 것을 챙겨 달아났다. 현상금도 조금 깎일 것이다.' },
  }),
  trouble('limping', '멈춰 선 화물선', {
    a: {
      speaker: '화물선 선장',
      text: '"미안하게 됐소. 또 엔진이 죽었어." 호송하는 화물선이 어둠 속에 멈춰 섰다. 이런 곳에 오래 서 있으면 반갑지 않은 손님이 온다.',
      choices: [
        { text: '건너가서 엔진을 살려 낸다.', roll: { base: 40, helps: [ENGINEER, fitted('drive', 5)] }, next: 'ok', fail: 'bad' },
        { text: '밧줄로 묶어 끌고 간다. (연료 9)', cond: { min: { fuel: 9 } }, lockedHint: '연료가 부족하다', effect: { res: { fuel: -9 } }, next: 'tow' },
        { text: '화물선 사람들이 고칠 때까지 곁을 지킨다. (3일)', effect: { days: 3 }, next: 'guard' },
      ],
    },
    ok: { speaker: '화물선 선장', text: '"20년 만에 이런 소리가 나는군!" 낡은 엔진이 젊은 시절처럼 으르렁거린다.' },
    bad: { text: '엔진은 살아났지만 냉각수가 터져 화물 일부를 적셨다. 선장은 화를 내야 할지 고마워해야 할지 모르는 얼굴이다.', effect: { contract: -30, days: 1 } },
    tow: { text: '두 배가 한 줄로 묶여 도약한다. 여명호의 엔진이 두 척 몫을 울었다.' },
    guard: { text: '사흘 내내 당직을 두 배로 세웠다. 아무도 오지 않았다. 그게 더 무서웠다.' },
  }),
];
