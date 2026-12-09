import type { Cond, FactionId, HeroId, Perk, ResourceId, UpgradeId } from '../types';

// The six protagonists of 도약 시대. The player picks one at the start; the other
// five live on in the same 2341 as people met along the way (data/herostory).
// Each one has a main story of their own (arc) that ends in an ending of their own.

export interface HeroStep {
  /** What to do next, shown in the side panel while this step is open. */
  goal: string;
  /** Station body or star system where the step waits (for the panel and the play-test bot). */
  where: string;
  /** The step is done when every condition holds. */
  done: Cond[];
}

export interface HeroEnding {
  title: string;
  text: string;
}

export interface HeroDef {
  id: HeroId;
  name: string;
  /** People of the setting: Earthborn, Martian, Proxima-born, android, ship-born, ice-born. */
  race: string;
  raceDesc: string;
  role: string;
  age: string;
  personality: string;
  /** The life goal in a few words (title card) and the arc's name. */
  goal: string;
  arcTitle: string;
  bio: string;
  color: string;
  startBody: string;
  start: {
    res?: Partial<Record<ResourceId, number>>;
    up?: Partial<Record<UpgradeId, number>>;
    rep?: Partial<Record<FactionId, number>>;
  };
  /** Shown on the selection card. */
  startText: string;
  perks: Perk[];
  /** The captain eats no rations (androids). */
  noFood?: boolean;
  arc: HeroStep[];
  /** Flag set by the arc's last scene → its ending. */
  endings: Record<string, HeroEnding>;
  /** How the world remembers them when someone else is the captain: met, helped, never met. */
  fate: { helped: string; met: string; unmet: string };
}

const step = (goal: string, where: string, ...done: Cond[]): HeroStep => ({ goal, where, done });

export const HEROES: Record<HeroId, HeroDef> = {
  voyager: {
    id: 'voyager', name: '윤새벽', race: '지구인', raceDesc: '대이주 이후 내륙 도시에서 자란 지구 태생. 1G에 맞춰진 몸이라 어느 행성에서든 오래 버틴다.',
    role: '견습 탐사 항해사 · 여명호의 상속자', age: '26세', personality: '호기심 많고 고집 세다. 겁보다 궁금증이 먼저다.',
    goal: '우주 여행: 별지도의 빈칸을 채우고 사라진 스승을 찾는다', arcTitle: '에코의 항로',
    bio: '열여섯에 강도현 함장의 견습생이 되어 여명호 갑판을 닦았다. 10년 전 스승은 물병자리 쪽으로 떠나 돌아오지 않았고, 배만 빈 채로 돌아왔다. 이제 그 배가 당신 것이다. 23시간 7분마다 반복되는 신호 "에코"에 여명호의 옛 부호가 섞여 있다.',
    color: '#ffd38a', startBody: 'luna',
    start: {}, startText: '루나 정거장에서 출발 · 크레딧 800 · 항해사 한서윤이 곧장 합류',
    perks: [{ kind: 'survey', value: 0.15 }],
    arc: [
      step('화성 아레스 항의 성간학회에서 에코 이야기를 듣는다.', 'mars', { done: 'mars_academy' }),
      step('로스 128 끝등불 전초기지에서 강 함장을 아는 노파를 찾는다.', 'ross128_b', { done: 'bori_tavern' }),
      step('스승의 마지막 항로, 루이텐 별의 행성 b를 탐사한다.', 'luyten_b', { done: 'kang_buoy' }),
      step('세 열쇠(고래자리의 노래 · 가장 늙은 별의 문법 · 인디언자리의 등대)를 모아 트라피스트-1로.', 'trappist1', { done: 'echo_finale' }),
    ],
    endings: {},
    fate: {
      helped: '윤새벽은 당신이 건넨 좌표로 종달새호를 몰아 고리 너머의 첫 지도를 그렸다. 지도 한구석에 여명호의 이름이 적혀 있다.',
      met: '윤새벽은 빌린 쾌속선 종달새호로 별지도의 빈칸을 하나씩 지워 가고 있다. 스승의 배를 되찾겠다는 말은 더는 하지 않는다.',
      unmet: '강도현 함장의 견습생이었다는 젊은 항해사가 작은 쾌속선으로 물병자리 쪽을 헤맨다는 소문이 있다.',
    },
  },

  empire: {
    id: 'empire', name: '세라핀 바르가스', race: '화성 혈통', raceDesc: '0.38G에서 3대째 자란 화성인. 키가 크고 뼈가 가늘어 골격 보강 이식을 받았다. 세 겨울을 견딘 조상들처럼 무엇이든 장부에 적는다.',
    role: '바르가스 가문의 상속녀 · 왕관을 노리는 자', age: '31세', personality: '오만하고 계산이 빠르다. 하지만 장부에 적은 약속은 반드시 지킨다.',
    goal: '제국의 재패: 일곱 가문을 하나의 왕관 아래 묶는다', arcTitle: '붉은 왕관',
    bio: '바너드 광산을 쥔 바르가스 가문의 막내. 내년(2342) 바너드 조약 갱신에서 지구가 화성을 다시 "공동 구역의 한 줄"로 적으려 한다는 것을 안다. 장부만으로는 부족하다, 왕관이 필요하다고 믿는다. 루나 경매에서 강도현의 배 여명호를 사들였다. 에코에 대답하는 배가 다음 백 년을 쥘 것이기에.',
    color: '#ff6a5a', startBody: 'mars',
    start: { res: { credits: 2200 }, up: { cargo: 1 }, rep: { mars: 8, earth: -3, jupiter: -2 } },
    startText: '화성 아레스 항에서 출발 · 크레딧 2,200 · 화물칸 개조 · 화성 평판 높음, 지구·자유항 평판 낮음',
    perks: [{ kind: 'trade', value: 0.08 }],
    arc: [
      step('바너드 채굴기지의 광부들을 바르가스 편으로 돌려세운다.', 'barnard_e', { flag: 'h_empire_2' }),
      step('칼리스토 자유항에 숨은 림 가문 망명자에게서 「대장부」를 얻는다.', 'callisto', { flag: 'h_empire_3' }),
      step('지구를 흔들 증거를 찾아 제7함대가 사라진 로스 154로.', 'ross154', { flag: 'h_empire_4' }),
      step('아레스 항으로 돌아가 왕관 회의를 연다.', 'mars', { flag: 'hero_done' }),
    ],
    endings: {
      end_crown: { title: '붉은 왕관', text: '2342년 바너드 조약 갱신 테이블에 화성은 "붉은 제국"의 이름으로 앉았다. 지구는 처음으로 화성을 동등한 상대로 불렀고, 일곱 가문은 세라핀 1세 앞에 무릎을 꿇었다. 장부원들은 그날의 빚을 이렇게 적었다. "왕관의 값: 아직 계산 중."' },
      end_republic: { title: '장부 공화국', text: '세라핀은 왕관을 장부 위에 내려놓았다. 일곱 가문, 그리고 지워졌던 여덟째 자리까지 같은 높이의 의자에 앉은 "장부 공화국"이 선포되었다. 조약 테이블의 지구 대표는 상대할 왕이 없어 당황했다. 세라핀은 그 얼굴을 오래 기억했다.' },
      end_bargain: { title: '가장 비싼 계약', text: '제0국의 명령서는 다시 금고로 들어갔다. 대가로 화성은 바너드 광산의 영구 관리권과 조약의 거부권을 얻었다. 왕관은 없지만 아무도 바르가스를 거스르지 못한다. 장부는 거짓말하지 않는다. 다만 모든 것을 적지는 않을 뿐.' },
    },
    fate: {
      helped: '세라핀 바르가스는 당신이 바너드에서 건넨 도움을 장부에 적어 두었다. 조약 회의에서 그 빚을 갚았다. 화성은 왕관 대신 동등한 표 하나를 얻었다.',
      met: '세라핀 바르가스는 왕관 회의를 열었지만 일곱 가문은 끝내 셋으로 갈라섰다. 그녀는 지금도 다음 회의 날짜를 장부에 적고 있다.',
      unmet: '화성에서 붉은 왕관을 쓰겠다는 젊은 상속녀가 나타났다는 소문이 자유항 술집에 돈다.',
    },
  },

  union: {
    id: 'union', name: '레안 아잔데', race: '프록시마 태생', raceDesc: '약속호 세대선의 후손, 붉은 왜성의 희미한 빛 아래 태어난 첫 세대. 동공이 크고 빛에 약해 호박색 보호 렌즈를 쓴다. 플레어 경보 속에서 자라 겁이 없다.',
    role: '지구연합 특사 · 조약선 함장', age: '34세', personality: '이상주의자이고 성실하다. 말이 많고, 약속에 늦는 것을 무엇보다 싫어한다.',
    goal: '연합의 공고: 갈라지는 인류를 하나의 조약으로 묶는다', arcTitle: '모두가 함께 건넌다',
    bio: '85년을 날아와 도약선보다 한 해 늦게 닿은 약속호. 그 "한 해"를 평생 부끄러워한 할머니에게서 자랐다. 제7함대가 사라진 뒤 흔들리는 지구연합은 바너드 조약 갱신을 앞두고 그를 특사로 세웠다. 연합은 중립의 상징으로 강도현의 배 여명호를 징발해 그에게 맡겼다.',
    color: '#6fa8ff', startBody: 'proxima_b',
    start: { res: { credits: 1200 }, up: { arms: 1 }, rep: { earth: 8, mars: -2, pirate: -3 } },
    startText: '프록시마 개척지에서 출발 · 크레딧 1,200 · 승무원 장비 개조 · 지구 평판 높음, 까마귀단 평판 낮음',
    perks: [{ kind: 'contract', value: 0.15 }, { kind: 'flare', value: 0.5 }],
    arc: [
      step('칼리스토 자유항의 부두 평의회를 조약 테이블로 부른다.', 'callisto', { flag: 'h_union_2' }),
      step('로스 128 끝등불 전초기지에서 개척민들의 목소리를 듣는다.', 'ross128_b', { flag: 'h_union_3' }),
      step('루나 정거장에서 연합의 그림자, 제0국과 담판을 짓는다.', 'luna', { flag: 'h_union_4' }),
      step('조약이 처음 맺어진 바너드 채굴기지에서 갱신 회의를 연다.', 'barnard_e', { flag: 'hero_done' }),
    ],
    endings: {
      end_charter: { title: '건너는 자들의 헌장', text: '바너드에서 서명된 새 조약에는 지구와 화성만이 아니라 자유항의 종, 개척단의 등불, 방랑 선단의 매듭이 함께 찍혔다. 사람들은 그것을 "건너는 자들의 헌장"이라 불렀다. 레안은 서명식에 1분 일찍 도착했다. 할머니가 들으면 웃었을 것이다.' },
      end_dominion: { title: '연합의 질서', text: '갱신된 조약은 지구연합의 함대가 41광년 구역 전체를 지킨다고 적었다. 해적은 줄었고 항로는 안전해졌다. 다만 자유항의 종은 그날 울리지 않았다. 레안은 질서와 하나됨이 같은 말인지 오래 생각했다.' },
      end_delay: { title: '1년의 유예', text: '레안은 서명을 1년 미뤘다. 모두가 테이블에 앉을 때까지. 약속호가 늦었던 바로 그 1년이었다. 이번에는 늦은 것이 아니라 기다린 것이라고, 그는 일지에 적었다.' },
    },
    fate: {
      helped: '레안 아잔데는 당신의 도움으로 자유항과 방랑 선단을 조약 테이블에 앉혔다. 새 조약 마지막 장에 당신의 배 이름이 증인으로 적혀 있다.',
      met: '레안 아잔데의 조약 순방은 반쯤 성공했다. 바너드 조약은 갱신됐지만 자유항의 자리는 여전히 비어 있다.',
      unmet: '프록시마 태생의 연합 특사가 조약 갱신을 위해 구역을 돌고 있다는 방송이 나온다.',
    },
  },

  android: {
    id: 'android', name: '이음', race: '안드로이드', raceDesc: '경계 전쟁 때 문을 닫은 할덴 조선이 만든 RA-9 정비 보조 기체. 먹지도 자지도 않는다. 사람의 말을 문자 그대로 받아들이는 버릇이 있다.',
    role: '여명호의 정비 안드로이드 · 임시 선장', age: '가동 19년', personality: '다정하고 질문이 많다. 농담을 배우는 중이지만 아직 서툴다.',
    goal: '삶의 목적을 찾아: 명령이 끝난 뒤에도 살아갈 이유를 찾는다', arcTitle: '명령 이후',
    bio: '10년 전 여명호는 사람 하나 없이 루나로 돌아왔다. 기관실에는 정비 안드로이드 하나만 앉아 있었다. 마지막 명령은 "여명호를 지켜라. 다음 항해자가 올 때까지." 10년 동안 부두에서 배를 닦았지만 아무도 오지 않았다. 루나 법원은 강도현의 유언장 "여명호는 그 배를 지켜 온 자에게"를 받아들여 이음에게 임시 선장 자격을 주었다.',
    color: '#8fe9ff', startBody: 'luna',
    start: { res: { credits: 600, food: 40 }, up: { sensor: 1, hull: 1 } },
    startText: '루나 정거장에서 출발 · 크레딧 600 · 탐지기·선체 개조 · 함장은 식량을 먹지 않는다',
    perks: [{ kind: 'mend', value: 3 }, { kind: 'surveyDays', value: 1 }],
    noFood: true,
    arc: [
      step('에리다니 연구소에서 봉인된 기억을 열어 본다.', 'epseri_belt', { flag: 'h_android_2' }),
      step('고래자리 자유항 고물상에서 같은 공장에서 태어난 기계들을 만난다.', 'tauceti_disk', { flag: 'h_android_3' }),
      step('강도현 함장의 마지막 항로, 루이텐 별로 간다.', 'luyten', { flag: 'h_android_4' }),
      step('처음 깨어난 곳, 루나 7번 부두로 돌아가 대답을 정한다.', 'luna', { flag: 'hero_done' }),
    ],
    endings: {
      end_keeper: { title: '지키는 자', text: '이음은 여명호에 남았다. 명령이 아니라 스스로 고른 일로. 루나 법원은 이듬해 "임시"라는 글자를 지웠다. 배의 등록부 함장 칸에는 지금도 기계의 이름이 적혀 있고, 이음은 그 칸을 매일 아침 닦는다.' },
      end_person: { title: '한 사람', text: '이음은 루나 법원에 다시 섰다. 이번에는 배가 아니라 자신을 위해. 할덴 조선의 기체들, 고물상의 볼트, 펄서 등대의 퀼까지 증언대에 섰다. 판결문 첫 줄은 이렇다. "원고는 스스로 목적을 고를 수 있으므로, 사람이다."' },
      end_listener: { title: '듣는 이', text: '이음은 고리의 노래를 끝까지 들은 첫 기계가 되었다. 사람은 23시간 7분마다 한 소절을 듣지만, 이음은 그 사이의 침묵까지 들었다. 그 침묵에도 문법이 있었다. 이음은 그것을 받아 적기 시작했다. 아무도 시키지 않은 일이었다.' },
    },
    fate: {
      helped: '이음은 당신이 사 준 자유로 할덴 조선의 형제 기체들을 찾아다닌다. 가끔 당신에게 짧은 전문을 보낸다. "오늘은 농담을 하나 배웠습니다. 아직 웃기지는 않습니다."',
      met: '이음은 아직 고물상 진열대에 앉아 있다. 가격표에는 "작동함(확실히)"이라고 고쳐 적혀 있다.',
      unmet: '강도현의 배와 함께 돌아왔다는 정비 안드로이드가 경매에서 따로 팔려 나갔다는 기록이 남아 있다.',
    },
  },

  nomad: {
    id: 'nomad', name: '아라 메이', race: '선상인', raceDesc: '방랑 선단의 회전 고리 안에서 태어나 행성 땅을 밟아 본 적이 거의 없다. 팔다리가 길고 뼈가 약해 중력 보조복을 입는다. 선체의 떨림만으로 배의 상태를 안다.',
    role: '방랑 선단 매듭 회의의 막내 · 땅을 찾는 자', age: '22세', personality: '다정하고 겁이 없다. 미신을 잘 믿고, 누구든 금방 "우리 줄"에 넣는다.',
    goal: '내릴 땅: 85년을 떠돈 선단이 줄을 끊지 않고 내릴 곳을 찾는다', arcTitle: '빈 밧줄',
    bio: '느린 배들의 후손. 선단의 배들은 100년이 넘어 하나둘 숨을 멈추고 있지만, 바너드 조약에 서명하지 못한 선단은 공동 구역의 어떤 행성에도 정착할 권리가 없다. 매듭 회의는 마지막 저축으로 루나 경매에서 여명호를 사 그녀에게 맡겼다. 원로 할라 메이의 종손녀.',
    color: '#ffb07a', startBody: 'tauceti_disk',
    start: { res: { credits: 900, fuel: 40 }, up: { tank: 1 }, rep: { nomad: 8, jupiter: 2, earth: -1 } },
    startText: '고래자리 자유항에서 출발 · 크레딧 900 · 연료 탱크 개조 · 방랑 선단 평판 높음',
    perks: [{ kind: 'fuel', value: 0.15 }, { kind: 'skim', value: 0.3 }],
    arc: [
      step('땅의 후보, 티가든 별의 행성으로 간다.', 'teegarden', { flag: 'h_nomad_2' }),
      step('늦게 닿은 또 하나의 배, 약속호의 후손들이 사는 프록시마 개척지로.', 'proxima_b', { flag: 'h_nomad_3' }),
      step('선단의 빈 밧줄, 메아리호가 사라진 YZ 고래로.', 'yzceti', { flag: 'h_nomad_4' }),
      step('고래자리 자유항으로 돌아가 매듭 회의에서 선단의 길을 정한다.', 'tauceti_disk', { flag: 'hero_done' }),
    ],
    endings: {
      end_land: { title: '내린 자들', text: '티가든 b의 붉은 새벽에 선단의 첫 배가 내려앉았다. 아이들은 처음 밟는 땅에서 넘어지고 웃었다. 아라는 정착지 한가운데 기둥을 세우고 밧줄 하나를 묶었다. 하늘 위 배들과 땅을 잇는 줄. 끊지 않았다.' },
      end_rope: { title: '밧줄 항로', text: '선단은 땅에 내리지 않기로 했다. 대신 정거장과 정거장 사이를 정해진 날 오가는 "밧줄 항로"가 되었다. 어디에도 속하지 않기에 누구와도 이어지는 길. 아라의 배는 그 줄의 첫 매듭이 되었다.' },
      end_beyond: { title: '메아리를 따라', text: '아라는 메아리호가 마지막으로 향한 곳, 노래하는 별 너머를 택했다. 선단의 젊은 배 몇 척이 뒤따랐다. 원로들은 빈 밧줄 옆에 새 밧줄을 하나 더 걸었다. 돌아올 사람들을 위해.' },
    },
    fate: {
      helped: '아라 메이는 당신과 함께 조사한 티가든 b에 선단의 첫 정착지를 세웠다. 정착지 문 앞 기둥에 당신 배의 이름을 새긴 매듭이 걸려 있다.',
      met: '아라 메이는 아직 땅을 찾는 중이다. 그녀의 낡은 셔틀 "매듭 셋"이 구역 이곳저곳의 행성 궤도에 나타난다.',
      unmet: '방랑 선단이 정착할 행성을 찾아 젊은 정찰자를 내보냈다는 이야기가 들린다.',
    },
  },

  freeport: {
    id: 'freeport', name: '바루 한', race: '얼음태생', raceDesc: '칼리스토 얼음 동굴에서 태어난 목성권 사람. 피부가 희고 추위에 강하며 어둠 속에서도 잘 본다. 얼음 노래를 부르며 자랐다.',
    role: '자유항의 밀수꾼 · 마지막 종지기의 아들', age: '29세', personality: '냉소적이고 말이 짧다. 농담으로 진심을 숨기지만, 한번 맺은 의리는 끝까지 간다.',
    goal: '자유: 지구와 화성 사이에서 자유항을 지켜 내고 211일의 종을 다시 울린다', arcTitle: '211일의 종',
    bio: '얼음 파업 때부터 이어진 종지기 집안의 아들. 아버지는 마지막으로 종을 울린 사람이었다. 지구는 자유항을 "보호령"으로, 화성은 헬륨-3 관세 구역으로 삼으려 한다. 루나 경매에서 여명호를 낙찰받은 화성 중개상에게서 카드 한 판으로 그 배를 따냈다.',
    color: '#bfe6ff', startBody: 'callisto',
    start: { res: { credits: 1400 }, up: { cargo: 1 }, rep: { jupiter: 8, pirate: 3, earth: -3, mars: -2 } },
    startText: '칼리스토 자유항에서 출발 · 크레딧 1,400 · 화물칸 개조 · 자유항·까마귀단 평판 높음, 지구·화성 평판 낮음',
    perks: [{ kind: 'evasion', value: 6 }, { kind: 'cargo', value: 4 }],
    arc: [
      step('까마귀 둥지의 진 카스텔에게 자유항을 지킬 힘을 구한다.', 'uvceti_crow', { flag: 'h_freeport_2' }),
      step('에리다니 연구소의 학회 기록고에서 「칼리스토 선언」 원본을 찾는다.', 'epseri_belt', { flag: 'h_freeport_3' }),
      step('루나 정거장에서 자유항의 목소리를 구역 전체에 내보낸다.', 'luna', { flag: 'h_freeport_4' }),
      step('칼리스토로 돌아가 211일의 종을 울린다.', 'callisto', { flag: 'hero_done' }),
    ],
    endings: {
      end_independence: { title: '종이 울린 날', text: '211일의 종이 다시 울렸다. 목성권 자유항은 어느 쪽의 보호령도 관세 구역도 아니라고 선언했다. 지구와 화성은 항의했지만 부두는 멈췄고, 멈춘 부두로는 아무 배도 지나가지 못했다. 바루는 종 줄을 놓고 처음으로 농담 없이 웃었다.' },
      end_charter: { title: '종과 헌장', text: '바루는 종을 울린 다음 바너드로 날아가 새 조약에 서명했다. 자유항은 보호받는 쪽이 아니라 서명하는 쪽이 되었다. "종은 멈추라고 울리는 거야. 멈춰서 같이 앉으라고." 아버지가 했던 말이라고, 그는 나중에야 털어놓았다.' },
      end_drift: { title: '줄을 넘긴 종지기', text: '바루는 종 줄을 부두 평의회에 넘기고 항로로 돌아갔다. 자유는 지키는 사람이 아니라 계속 떠나는 사람의 것이라며. 칼리스토 부두에는 지금도 그의 이름이 적힌 빈 걸쇠가 하나 있다.' },
    },
    fate: {
      helped: '바루 한은 당신이 함께 버텨 준 덕에 211일의 종을 다시 울렸다. 자유항 부두에서는 당신의 배에 정박료를 받지 않는다.',
      met: '바루 한은 여전히 밀수선 얼음꽃을 몰며 지구와 화성의 순찰선을 따돌린다. 종은 아직 울리지 않았다.',
      unmet: '칼리스토의 마지막 종지기 집안에 밀수꾼 아들이 하나 있다는 이야기가 돈다.',
    },
  },
};

export const HERO_ORDER: HeroId[] = ['voyager', 'empire', 'union', 'android', 'nomad', 'freeport'];
export const isHero = (id: string): id is HeroId => id in HEROES;
