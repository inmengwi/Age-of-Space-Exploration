// Trade goods and what each station makes and needs.
// Every port's exports and imports follow from what is really known about its world
// (the "why" line is shown in the market). Prices are fiction; the reasons are not.
import type { Economy, GoodId } from '../types';

export interface GoodDef {
  name: string;
  base: number;
  desc: string;
  /** Price multiplier by station economy where the station has no rule of its own. Missing = not traded there. */
  econ: Partial<Record<Economy, number>>;
  /** Spoils a little every day in the hold. */
  perishable?: boolean;
}

export const GOODS: Record<GoodId, GoodDef> = {
  // ── everyday goods: most ports trade them
  water: { name: '얼음물', base: 12, desc: '생명유지와 연료 생산의 기본.', econ: { core: 1.2, mining: 1.6, agri: 0.7, research: 1.3, frontier: 1.7 } },
  produce: { name: '신선 작물', base: 26, desc: '돔 농장에서 갓 거둔 채소와 과일. 날마다 조금씩 상한다.', econ: { core: 1.4, mining: 1.5, agri: 0.6, research: 1.3, frontier: 1.5 }, perishable: true },
  alloy: { name: '합금', base: 30, desc: '정거장 건설과 수리에 쓰인다.', econ: { core: 0.85, mining: 0.6, agri: 1.3, research: 1.4, frontier: 1.5 } },
  medicine: { name: '의약품', base: 55, desc: '변방에서는 금보다 귀하다.', econ: { core: 0.75, mining: 1.4, agri: 1.1, research: 1.0, frontier: 1.8 } },
  electronics: { name: '전자부품', base: 70, desc: '항법 장비와 기지 시스템의 핵심.', econ: { core: 0.7, mining: 1.3, agri: 1.4, research: 0.9, frontier: 1.6 } },
  he3: { name: '헬륨-3', base: 90, desc: '핵융합로 연료. 가스 행성 대기와 달 표토에서 얻는다.', econ: { core: 1.3, mining: 0.7, agri: 1.2, research: 1.1, frontier: 0.8 } },
  relic: { name: '고대 유물', base: 300, desc: '미지의 존재가 남긴 물건. 수집가들이 탐낸다.', econ: { core: 1.1, research: 1.3, frontier: 0.8 } },
  // ── specialties: made in only a few places, wanted by some
  regolith: { name: '레골리스 소결 벽돌', base: 18, desc: '달 표토를 마이크로파로 구워 만든 건축재. 기지를 짓는 데 쓴다.', econ: { frontier: 1.4, mining: 1.2 } },
  nitrogen: { name: '액체 질소', base: 40, desc: '공기와 비료의 재료. 질소가 모자란 세계가 많다.', econ: { agri: 1.5, core: 1.3, frontier: 1.2 } },
  perchlorate: { name: '과염소산염', base: 34, desc: '화성 흙에 섞인 산화제. 산소와 로켓 추진제를 만든다.', econ: { mining: 1.4, frontier: 1.3 } },
  deuterium: { name: '중수소', base: 65, desc: '물에서 걸러 내는 무거운 수소. 핵융합로의 또 다른 연료.', econ: { core: 1.3, frontier: 1.35, research: 1.2 } },
  pgm: { name: '백금족 금속', base: 120, desc: '소행성에서 캐는 백금·이리듐. 촉매와 정밀 기기에 쓴다.', econ: { core: 1.35, research: 1.25 } },
  seeds: { name: '내방사선 종자', base: 85, desc: '플레어와 우주선에 견디도록 길러 낸 씨앗.', econ: { frontier: 1.4, agri: 1.2 } },
  tholin: { name: '톨린 유기물', base: 45, desc: '혜성과 얼음 천체에 쌓인 붉은 유기물. 흙을 만드는 데 쓴다.', econ: { agri: 1.45, research: 1.2 } },
  nanodust: { name: '성간 나노먼지', base: 75, desc: '별빛을 흩는 규산염·탄소 알갱이. 첨단 소재의 원료.', econ: { core: 1.4, research: 1.2 } },
  proplyd: { name: '원시행성 원반 시료', base: 160, desc: '행성이 태어나는 원반에서 떠 온 먼지와 얼음.', econ: { research: 1.45, core: 1.25 } },
  organics: { name: '성간 유기분자', base: 140, desc: '분자 구름에서 거둔 에틸 포메이트와 알코올. 라즈베리 향이 난다.', econ: { core: 1.45, agri: 1.3 } },
  pulsar: { name: '펄서 동기 시계', base: 180, desc: '펄서의 박자에 맞춘 시계. 심우주에서 위치를 잴 수 있다.', econ: { frontier: 1.45, core: 1.2 } },
  carbon: { name: '울프-레이에 탄소 그을음', base: 130, desc: '거대한 별의 항성풍에서 응결한 탄소 먼지. 초경량 섬유가 된다.', econ: { core: 1.4, mining: 1.3 } },
  souvenir: { name: '기념품', base: 30, desc: '순례객과 수집가가 찾는 엽서와 우표, 작은 모형.', econ: { core: 1.4, frontier: 1.2 } },
  // ── the goods of the other civilizations (made only at their home ports)
  gravsteel: { name: '고중력 단조강', base: 115, desc: '누마 씨족이 1.5G 우물 바닥에서 두드려 편 강철. 같은 두께의 인류 합금보다 세 배 질기다.', econ: { core: 1.25, frontier: 1.35, mining: 1.1 } },
  tidesilk: { name: '세 해 조수 비단', base: 95, desc: '세 개의 해가 만드는 조수에 맞춰 자라는 아르셀 바다 섬유. 빛에 따라 색이 셋으로 바뀐다.', econ: { core: 1.35, agri: 1.15, frontier: 1.2 } },
  choirglass: { name: '노래 결정', base: 210, desc: '실렌이 고리의 노래를 담아 기르는 결정. 귀에 대면 아주 먼 합창이 들린다.', econ: { research: 1.45, core: 1.2 } },
};

export const GOOD_ORDER = Object.keys(GOODS) as GoodId[];
/** Everyday goods most ports sell. Specialties are sold only where they are made, and bought where they are wanted. */
export const COMMON = new Set<GoodId>(['water', 'produce', 'alloy', 'medicine', 'electronics', 'he3']);

export interface MarketDef {
  /** Made here: cheap. */
  exports: Partial<Record<GoodId, number>>;
  /** Wanted here: dear. */
  imports: Partial<Record<GoodId, number>>;
  /** Why, in one line, from what is really known about this world. */
  why: string;
}

const m = (exports: MarketDef['exports'], imports: MarketDef['imports'], why: string): MarketDef => ({ exports, imports, why });

/** Station body id → its market. */
export const MARKETS: Record<string, MarketDef> = {
  // ── the Sun
  luna: m({ regolith: 0.55, he3: 0.75, electronics: 0.65, medicine: 0.75 }, { water: 1.5, produce: 1.5, nitrogen: 1.6 },
    '달 표토에는 태양풍이 수십억 년 쌓은 헬륨-3이 있고, 표토를 구우면 벽돌이 된다. 물과 질소는 거의 없다. 루나 병원의 제약 공장이 변방 의약품 대부분을 만든다.'),
  mars: m({ perchlorate: 0.55, alloy: 0.8 }, { nitrogen: 1.8, water: 1.35, produce: 1.3 },
    '2008년 피닉스 착륙선이 화성 흙에서 과염소산염을 찾았다. 대기는 옅고 질소는 3%도 안 된다.'),
  callisto: m({ water: 0.5, deuterium: 0.7, he3: 0.65 }, { produce: 1.6, medicine: 1.5, electronics: 1.4 },
    '칼리스토는 무게의 절반쯤이 얼음이고, 바로 옆 목성 대기에서 헬륨-3을 퍼 온다.'),
  // ── the 41 ly zone
  proxima_b: m({ produce: 0.5, seeds: 0.6 }, { electronics: 1.6, alloy: 1.4, medicine: 1.3 },
    '거주가능영역의 밀밭. 프록시마의 잦은 플레어 탓에 종자는 강해졌지만 전자 장비는 자주 탄다.'),
  barnard_e: m({ alloy: 0.55, regolith: 0.8 }, { water: 1.8, produce: 1.6, perchlorate: 1.4 },
    '별에 바짝 붙어 도는 뜨거운 암석 행성. 광석은 넘치지만 물 한 방울 없다.'),
  uvceti_crow: m({ electronics: 0.6, alloy: 0.7 }, { medicine: 1.9, deuterium: 1.5, seeds: 1.4 },
    '격렬한 플레어 쌍성 곁 소행성 잔해대. 출처를 묻지 않는 난파선 부품이 싸게 돈다.'),
  epseri_belt: m({ pgm: 0.55, water: 0.8 }, { produce: 1.5, proplyd: 1.6, nanodust: 1.4 },
    '3 AU와 20 AU 부근의 두 소행성대에서 금속 소행성을 캔다. 연구자들은 어린 원반의 시료를 원한다.'),
  ross128_b: m({ produce: 0.7, tholin: 0.8 }, { medicine: 1.6, electronics: 1.5, pulsar: 1.5 },
    '조용한 늙은 별 곁, 지구와 비슷한 온도의 행성. 바깥 항로로 나가는 배들이 항법 장비를 찾는다.'),
  tauceti_disk: m({ water: 0.5, tholin: 0.55, deuterium: 0.75 }, { alloy: 1.5, electronics: 1.5, medicine: 1.5 },
    '태양계보다 열 배 짙은 먼지 원반에 혜성이 가득하다. 얼음과 붉은 유기물이 흔하다.'),
  // ── the rim
  lhs1140_b: m({ deuterium: 0.5, nitrogen: 0.6 }, { alloy: 1.5, electronics: 1.4, pgm: 1.4 },
    '질량의 상당 부분이 물일 수 있는 바다 행성. 2024년 JWST는 질소가 많은 대기의 실마리를 보았다.'),
  peg51_b: m({ souvenir: 0.5, he3: 0.8 }, { relic: 1.8, organics: 1.5, produce: 1.4 },
    '1995년, 태양 같은 별을 도는 첫 외계행성. 순례객과 수집가가 모이는 곳이다.'),
  aldebaran_b: m({ deuterium: 0.8, seeds: 0.8 }, { produce: 1.6, medicine: 1.6, electronics: 1.5 },
    '65광년 밖 붉은 거성 곁의 관문항. 더 깊이 나가는 개척선이 마지막으로 짐을 싣는다.'),
  // ── Orion arm
  merope_port: m({ nanodust: 0.5 }, { produce: 1.6, medicine: 1.6, alloy: 1.4 },
    '플레이아데스가 지나가는 먼지 구름을 비춰 파랗게 빛나는 반사 성운. 그 먼지를 거둔다.'),
  betel_star: m({ nanodust: 0.65 }, { water: 1.7, produce: 1.7, medicine: 1.5 },
    '베텔게우스는 해마다 막대한 가스를 뿜고, 그 바람 속에서 규산염 먼지가 응결한다.'),
  trapezium: m({ proplyd: 0.55 }, { produce: 1.6, electronics: 1.5, water: 1.4 },
    '1993년 허블이 오리온 대성운에서 행성이 태어나는 원반(프로플리드)을 처음 찍었다.'),
  // ── Cygnus
  kepler16_b: m({ he3: 0.55, deuterium: 0.7 }, { produce: 1.5, seeds: 1.6, medicine: 1.4 },
    '해가 둘 뜨는 토성급 가스 행성. 거주가능영역 바깥이라 춥고, 대기에서 연료를 거둔다.'),
  kepler452_b: m({ produce: 0.45, seeds: 0.55 }, { electronics: 1.6, alloy: 1.5, tholin: 1.5 },
    '"지구의 사촌". 태양 같은 별에서 지구와 비슷한 빛을 받아 작물이 잘 자란다.'),
  // ── Sagittarius arm
  pillars: m({ proplyd: 0.7 }, { produce: 1.8, medicine: 1.6, water: 1.5 },
    '기둥 끝에서 증발하는 기체 덩어리(EGG) 안에서 별과 원반이 태어난다.'),
  trumpler14: m({ nitrogen: 0.5 }, { alloy: 1.5, medicine: 1.6, pulsar: 1.4 },
    '에타 카리나이가 1840년대 대분출로 뿜은 호문쿨루스 성운은 질소가 유난히 많다.'),
  // ── Perseus arm
  crab_pulsar: m({ pulsar: 0.5 }, { produce: 1.7, water: 1.5, medicine: 1.5 },
    '1초에 약 30번 도는 펄서. 그 박자는 원자시계만큼 고르다.'),
  ngc884: m({ alloy: 0.75, electronics: 0.8 }, { nanodust: 1.4, proplyd: 1.4, organics: 1.4 },
    '방랑 선단이 모이는 큰 장터. 먼 데서 온 진귀한 물건을 비싸게 산다.'),
  // ── the other civilizations of the zone
  wolf1061_c: m({ gravsteel: 0.5, alloy: 0.7, pgm: 0.8 }, { produce: 1.7, water: 1.5, tidesilk: 1.5, seeds: 1.5 },
    '울프 1061 c는 지구 질량의 약 3.4배인 초지구다. 무거운 행성일수록 금속이 깊이 가라앉아 있다. 뜨거운 표면 대신 지하에서 살면 물과 작물이 귀하다.'),
  gj667_cc: m({ tidesilk: 0.5, produce: 0.7, water: 0.7 }, { gravsteel: 1.6, electronics: 1.5, choirglass: 1.6 },
    '글리제 667 C는 오렌지색 두 별과 함께 도는 삼중성계의 붉은 왜성이다. Cc는 거주가능영역 안의 초지구라 바다가 있을 수 있다.'),
  fomalhaut_ring: m({ choirglass: 0.5, water: 0.7, nanodust: 0.8 }, { gravsteel: 1.6, produce: 1.6, medicine: 1.5 },
    '포말하우트는 약 4억 4천만 살의 젊은 별이라 토박이 생명은 기대하기 어렵다. 고리의 얼음과 먼지는 거주 원통을 짓고 물을 얻기에 넉넉하다.'),
  // ── the core, the halo and beyond
  sgrb2_n: m({ organics: 0.5 }, { alloy: 1.6, electronics: 1.6, produce: 1.5 },
    '2009년 이 구름에서 에틸 포메이트가 검출되었다. 라즈베리 향을 내는 분자다. 알코올 구름도 있다.'),
  omegacen_rim: m({ water: 0.8 }, { alloy: 1.9, pgm: 1.9, electronics: 1.6 },
    '늙은 구상성단의 별들은 무거운 원소가 적다. 금속은 여기서 가장 귀하다.'),
  m13_core: m({ souvenir: 0.45 }, { alloy: 1.8, pgm: 1.8, produce: 1.6 },
    '1974년 아레시보 메시지가 향한 성단. 금속이 적은 별들 사이에 기념 우체국이 있다.'),
  wd1_core: m({ carbon: 0.5 }, { produce: 1.7, medicine: 1.7, seeds: 1.5 },
    '울프-레이에 별들의 항성풍에서 탄소 먼지가 응결한다. 은하에서 가장 무거운 젊은 성단 가운데 하나.'),
};
