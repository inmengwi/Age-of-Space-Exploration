// How developed each port is. A camp of a few hundred on the frontier should not feel like Luna,
// and a port of a people two thousand years ahead should not feel like either: the station screen,
// its facilities, prices, goods and dock work, and the first landing all follow the port's tier.
// All of it is fiction set on real bodies (data/stars, data/galaxy).

export type Tier = 1 | 2 | 3 | 4 | 5;
export type RoomKey = 'supply' | 'dock' | 'contracts' | 'market' | 'shipyard' | 'academy' | 'broker' | 'tavern';

export interface TierDef {
  name: string;
  /** One line on what a port of this tier is. */
  desc: string;
  /** Price of fuel, food and repairs against the standard price. */
  supply: number;
  /** Dock shifts the port can offer and what they pay against the standard. */
  shifts: number;
  pay: number;
  /** A camp sells only what it makes plus water and food; a capital sells every everyday good. */
  market: 'barter' | 'basic' | 'full';
  /** Market rumours heard in the tavern. */
  rumours: number;
  rooms: Record<RoomKey, string>;
  /** First landing at a port of this tier (once per port). */
  landing: string;
}

export const TIERS: Record<Tier, TierDef> = {
  1: {
    name: '전초 야영지',
    desc: '사람 수십에서 수백. 조립식 돔 몇 채와 맨땅 착륙장이 전부다. 무엇이든 귀하고 비싸지만 일손은 늘 모자란다.',
    supply: 1.6, shifts: 2, pay: 1.3, market: 'barter', rumours: 1,
    rooms: { supply: '연료 드럼 창고', dock: '짐 부리는 터', contracts: '말뚝 게시판', market: '물물교환 좌판', shipyard: '정비 천막', academy: '관측 천막', broker: '떠돌이 자료상', tavern: '모닥불 천막' },
    landing: '관제탑이 없다. 무전으로 부르자 누군가 바깥에 나와 손전등을 흔들어 착륙 자리를 알려 준다. 맨땅에 착륙 다리가 박히고, 먼지가 한참 동안 가라앉지 않는다.',
  },
  2: {
    name: '개척 기지',
    desc: '사람 수천에서 수만. 일하러 온 사람들의 기지라 시설은 투박하고 값은 조금 비싸다.',
    supply: 1.25, shifts: 3, pay: 1.15, market: 'basic', rumours: 2,
    rooms: { supply: '보급 창고', dock: '하역장', contracts: '의뢰 게시판', market: '교역소', shipyard: '수리 독', academy: '학회 분소', broker: '자료 중개상', tavern: '간이 식당' },
    landing: '자동 관제 신호가 짧게 응답한다. 녹슨 도킹 팔이 덜컹거리며 여명호를 붙잡는다. 부두 벽마다 손으로 쓴 안내판이 붙어 있다.',
  },
  3: {
    name: '정착 도시',
    desc: '사람 수만에서 수십만. 아이들이 태어나 자라는 도시다. 웬만한 것은 다 있고 값도 보통이다.',
    supply: 1, shifts: 3, pay: 1, market: 'basic', rumours: 3,
    rooms: { supply: '보급소', dock: '하역장', contracts: '의뢰 게시판', market: '교역소', shipyard: '조선소', academy: '학회 창구', broker: '자료 중개상', tavern: '주점' },
    landing: '관제사가 정박 순서를 불러 준다. 부두에는 화물선 수십 척이 줄지어 있고, 창 너머로 학교 가는 아이들의 셔틀이 지나간다.',
  },
  4: {
    name: '항성 수도',
    desc: '사람 수백만에서 수억. 한 문명의 중심이다. 물건이 넘쳐 값이 싸지만, 일감은 기계가 먼저 가져간다.',
    supply: 0.85, shifts: 4, pay: 0.9, market: 'full', rumours: 4,
    rooms: { supply: '자동 보급 부두', dock: '화물 터미널', contracts: '의뢰 중개소', market: '대거래소', shipyard: '대조선소', academy: '학회 본관', broker: '자료 거래소', tavern: '라운지 거리' },
    landing: '관제 지성이 열두 개 언어로 인사하고, 유도등이 수십 킬로미터에 걸쳐 켜진다. 입항 대기열만 수백 척이다. 여명호는 그 안의 작은 점 하나다.',
  },
  5: {
    name: '초문명',
    desc: '인류보다 수천 년 앞선 문명의 항구. 무엇이 어떻게 돌아가는지 절반도 알 수 없다. 대신 무엇이든 거의 공짜에 가깝다.',
    supply: 0.7, shifts: 2, pay: 0.8, market: 'full', rumours: 4,
    rooms: { supply: '공명 보급원', dock: '중력 승강 부두', contracts: '부름의 벽', market: '조율 시장', shipyard: '살아 있는 조선소', academy: '기억의 회랑', broker: '기억 중개인', tavern: '고요의 정원' },
    landing: '관제 신호 대신 낮은 노래가 들린다. 정거장이 스스로 모양을 바꿔 여명호가 들어갈 자리를 연다. 도킹 팔은 없다. 배가 그냥 멈춰 선다. 승무원 누구도 엔진을 끄지 않았다.',
  },
};

export interface PortCiv {
  tier: Tier;
  /** Population as the player reads it. */
  pop: string;
  /** What you see from the window as you come in: the one thing that makes this port itself. */
  scene: string;
  /** A people of its own (not human): its facility pictures are `<room>_<look>` and its rooms carry own names. */
  look?: 'numa' | 'arsel';
  rooms?: Partial<Record<RoomKey, string>>;
}

export const PORT_CIV: Record<string, PortCiv> = {
  // ── the 41 ly zone
  luna: { tier: 4, pop: '약 1,200만', scene: '달의 낮 쪽을 가로지르는 조선소 독 마흔 곳. 하루 2천 척이 드나들고, 지구가 언제나 같은 자리에 떠 있다.' },
  mars: { tier: 4, pop: '약 3,400만', scene: '붉은 사암 탑 사이로 궤도 승강기 세 줄기가 하늘까지 뻗어 있다. 일곱 가문의 깃발이 승강기마다 다르다.' },
  callisto: { tier: 3, pop: '약 80만', scene: '얼음을 파 들어간 동굴 도시. 부두 평의회의 종소리가 교대 시간마다 터널을 타고 울린다.' },
  proxima_b: { tier: 3, pop: '약 42만', scene: '플레어 차폐 돔 아래 끝없는 밭. 붉은 해 아래서 기른 보랏빛 작물이 바람에 눕는다.' },
  barnard_e: { tier: 2, pop: '약 1만 8천', scene: '달궈진 바위 위 굴착탑들. 광부들은 기숙 모듈에서 교대로 자고, 물은 배급표로 산다.' },
  uvceti_crow: { tier: 2, pop: '약 6천', scene: '부서진 소행성들을 쇠사슬로 묶어 만든 소굴. 불 꺼진 해적선들이 그물처럼 걸려 있다.' },
  epseri_belt: { tier: 2, pop: '약 2,300', scene: '소행성대 한복판의 연구 모듈들. 학자와 광부가 같은 식당에서 같은 통조림을 먹는다.' },
  ross128_b: { tier: 1, pop: '340명', scene: '언덕 위 돔 일곱 채와 주점 "마지막 불빛"의 간판 하나. 그 너머로는 아무도 살지 않는다.' },
  tauceti_disk: { tier: 3, pop: '약 9만', scene: '먼지 원반 안쪽에 떠 있는 회전 고리. 연합에서 금지한 엔진을 파는 가게들이 불을 밝히고 있다.' },
  wolf1061_c: { tier: 4, pop: '약 2억 (누마)', scene: '1.5G의 행성 표면은 텅 비어 있다. 모든 것은 땅 밑 수십 킬로미터, 아홉 씨족의 동굴 도시 「깊은 우물」에 있다. 궤도 승강기 끝의 항구만 하늘에 떠 있다.', look: 'numa',
    rooms: { supply: '무게 창고', dock: '승강기 하역장', contracts: '짐 맡김 터', market: '우물 시장', shipyard: '단조 조선소', academy: '기록 동굴', broker: '탁본 거래소', tavern: '짐 내려놓는 집' } },
  gj667_cc: { tier: 4, pop: '약 9억 (아르셀)', scene: '세 개의 해가 하늘에 떠 있는 바다 행성. 수평선까지 이어진 떠 있는 사원들 위로 거울 탑이 세 해의 빛을 모은다.', look: 'arsel',
    rooms: { supply: '거울빛 보급원', dock: '물길 부두', contracts: '신탁의 연못', market: '조수 시장', shipyard: '조개 조선소', academy: '별 읽는 사원', broker: '메아리 문서고', tavern: '세 해 정원' } },
  fomalhaut_ring: { tier: 5, pop: '약 300만 (실렌)', scene: '고리의 얼음 그늘에 숨은 정거장은 금속이 아니라 빛과 얼음으로 지어졌다. 2천 년 동안 한 번도 멈추지 않고 모양을 바꿔 왔다고 한다.' },
  // ── beyond the zone
  lhs1140_b: { tier: 1, pop: '60명', scene: '얼음 껍질 위에 뜬 물방울 모양 연구 모듈 하나. 그 아래 바다를 듣는 사람들이 산다.' },
  peg51_b: { tier: 2, pop: '약 1,200', scene: '첫 외계 행성의 발견을 기념하는 작은 정거장. 박물관이 정거장의 절반이다.' },
  aldebaran_b: { tier: 2, pop: '약 8천', scene: '주황 거성의 빛 속 관문항. 41광년 바깥으로 나가는 배들이 마지막으로 짐을 꾸리는 곳이다.' },
  merope_port: { tier: 2, pop: '약 4천', scene: '푸른 성운 먼지 속에 방랑 선단들이 배를 엮어 만든 항구. 매주 배치가 바뀐다.' },
  betel_star: { tier: 1, pop: '40명', scene: '죽어 가는 붉은 초거성 곁의 감시소. 대원들은 폭발할 날을 기다리며 교대로 잔다.' },
  trapezium: { tier: 2, pop: '약 900', scene: '갓 태어난 별 네 개가 비추는 관측소. 창밖으로 행성이 되다 만 원반들이 떠다닌다.' },
  kepler16_b: { tier: 2, pop: '약 1만 5천', scene: '해가 둘 지는 가스 행성의 궤도 자유항. 그림자도 늘 둘이다.' },
  kepler452_b: { tier: 2, pop: '약 3만', scene: '지구의 사촌이라 불리는 행성의 첫 정착지. 지구보다 무거운 중력에 사람들이 모두 천천히 걷는다.' },
  pillars: { tier: 1, pop: '120명', scene: '창조의 기둥 그늘의 관측소. 기둥은 이미 무너졌을지도 모르지만, 그 빛은 아직 여기 닿고 있다.' },
  trumpler14: { tier: 2, pop: '약 2,500', scene: '용골자리 성운 속 전초기지. 거대한 별들의 바람에 외벽이 쉬지 않고 깎인다.' },
  crab_pulsar: { tier: 1, pop: '80명', scene: '초당 서른 번 깜박이는 펄서 곁의 등대 관측소. 정거장의 시계는 모두 펄서에 맞춰져 있다.' },
  ngc884: { tier: 2, pop: '약 2만 (선단)', scene: '이중성단 사이를 떠도는 선단 도시. 배 수백 척이 하나의 도시처럼 움직인다.' },
  sgrb2_n: { tier: 2, pop: '약 3,000', scene: '은하 중심 가까운 분자 구름 속 정거장. 구름에서 라즈베리 향이 나는 분자가 검출된다.' },
  omegacen_rim: { tier: 1, pop: '11명', scene: '수백만 별이 모인 성단 가장자리의 은둔자 정거장. 말수가 적은 사람들만 산다.' },
  m13_core: { tier: 1, pop: '7명', scene: '1974년 인류가 보낸 첫 메시지가 향한 성단의 우체국. 아직 답장은 오지 않았다.' },
  wd1_core: { tier: 2, pop: '약 600', scene: '은하에서 가장 무거운 별들의 성단 속 마지막 등불. 여기서 더 가는 배는 없다.' },
};

export const portCiv = (station: string): PortCiv => PORT_CIV[station] ?? { tier: 3, pop: '알 수 없음', scene: '' };
export const tierOf = (station: string): TierDef => TIERS[portCiv(station).tier];
