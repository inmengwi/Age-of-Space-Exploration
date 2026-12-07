import type { Body, StarSystem } from '../types';

// Beyond the 41 light-year sailing zone: real stars, nebulae, clusters and black holes
// out to the far side of the Milky Way. Positions are J2000 right ascension / declination
// and published distances (rounded). Facts follow results published up to 2025.
// Stations, outposts, ruins and every `note` are fiction set in 2341.

export type RegionId = 'local' | 'rim' | 'orion' | 'cygnus' | 'sagittarius' | 'perseus' | 'core' | 'halo' | 'far';

export const REGIONS: Record<RegionId, { name: string; desc: string; color: string }> = {
  local: { name: '태양 근방 항해 구역', desc: '태양에서 41광년 안. 인류가 오래 다닌 바다.', color: '#8fe9ff' },
  rim: { name: '근방 변경', desc: '41~200광년. 이름난 외계행성들이 모인 첫 번째 바깥 바다.', color: '#9be3c8' },
  orion: { name: '오리온 팔 · 황소와 전갈', desc: '수백~천여 광년. 플레이아데스, 베텔게우스, 오리온 대성운.', color: '#ff9fc0' },
  cygnus: { name: '오리온 팔 · 백조와 거문고', desc: '케플러 우주망원경이 들여다본 하늘과 그 너머의 블랙홀.', color: '#b8c8ff' },
  sagittarius: { name: '궁수-용골 팔', desc: '은하 중심 쪽 안쪽 나선팔. 거대한 별 탄생 성운들.', color: '#ff9a7a' },
  perseus: { name: '페르세우스 팔', desc: '은하 바깥쪽 나선팔. 초신성 잔해와 어린 성단.', color: '#c8a8ff' },
  core: { name: '은하 중심', desc: '약 2만 7천 광년. 초대질량 블랙홀 궁수자리 A*와 그 둘레.', color: '#ffd38a' },
  halo: { name: '헤일로 구상성단', desc: '은하 원반 위아래를 도는 늙은 별 무리.', color: '#e6e0b0' },
  far: { name: '먼 안쪽 팔과 은하 반대편', desc: '방패-센타우루스 팔, 그리고 은하 중심 너머.', color: '#ff7a9a' },
};

type Kind = Body['kind'];
const b = (id: string, name: string, kind: Kind, facts: string, note: string, value: number, au: number, surveyDays = 2, extra: Partial<Body> = {}): Body => ({
  id, name, kind, facts, note, value, surveyDays, au, ...extra,
});

export const DEEP_SYSTEMS: StarSystem[] = [
  // ───────────────────────────── 근방 변경 (41–200 ly)
  {
    id: 'cnc55', region: 'rim', name: '게자리 55 (코페르니쿠스)', nameEn: '55 Cancri', ra: 8.888, dec: 28.33, dist: 41.0, spectral: 'G8V + M4.5V', constellation: '게자리', lum: 0.58,
    facts: '행성 다섯 개가 확인된 쌍성계. 국제천문연맹이 별에 코페르니쿠스, 행성들에 갈릴레이·브라헤·리페르스헤이·얀선·해리엇이라는 이름을 붙였다.',
    bodies: [
      b('cnc55_e', '얀선 (게자리 55 e)', 'superearth', '지구 질량의 약 8배, 공전주기 17.7시간. 낮쪽은 마그마 바다로 추정되며, 2024년 JWST가 이산화탄소·일산화탄소로 된 대기의 증거를 찾았다.', '용암 바다 위로 대기 한 겹이 떠다닌다. 밤쪽 가장자리에서 붉은 빛이 새어 나온다.', 160, 0.0154),
      b('cnc55_d', '리페르스헤이 (게자리 55 d)', 'gas', '목성 질량의 약 3.1배, 약 5.5 AU에서 14년마다 한 바퀴. 태양계의 목성과 비슷한 자리에 있다.', '구름 띠가 느리게 흐른다. 연료를 퍼 올리기에 딱 좋은 고요한 거인.', 90, 5.5, 2, { skim: 'gas' }),
    ],
  },
  {
    id: 'lhs1140', region: 'rim', name: 'LHS 1140', nameEn: 'LHS 1140', ra: 0.751, dec: -15.27, dist: 48.8, spectral: 'M4.5V', constellation: '고래자리', lum: 0.0044,
    facts: '작고 조용한 적색왜성. 플레어가 적어 생명이 살 만한 행성을 찾는 사람들이 가장 먼저 꼽는 별 가운데 하나다.',
    bodies: [
      b('lhs1140_b', 'LHS 1140 b · 물방울 기지', 'superearth', '지구 반지름의 약 1.7배, 질량 약 5.6배, 공전주기 24.7일로 거주가능영역 안. 밀도가 낮아 질량의 상당 부분이 물일 수 있고, 2024년 JWST 관측은 질소가 많은 대기의 가능성을 보였다(확정 아님).', '두꺼운 얼음 아래로 시추공이 내려간다. 얼음 밑에 바다가 있는지는 아직 아무도 확신하지 못한다.', 40, 0.0946, 1, {
        station: { name: '물방울 기지', faction: 'deep', economy: 'research', services: ['market', 'academy', 'contracts'], desc: '심우주 개척단의 해양 연구 기지. 얼음 밑 바다를 찾고 있다. 탐사 자료를 산다.' },
      }),
      b('lhs1140_c', 'LHS 1140 c', 'rocky', '지구 질량의 약 1.9배, 공전주기 3.8일. 별에 바짝 붙어 돈다.', '바위투성이 낮쪽이 하얗게 달궈져 있다.', 80, 0.027),
    ],
  },
  {
    id: 'peg51', region: 'rim', name: '페가수스자리 51 (헬베티오스)', nameEn: '51 Pegasi', ra: 22.958, dec: 20.77, dist: 50.6, spectral: 'G2IV', constellation: '페가수스자리', lum: 1.36,
    facts: '1995년 미셸 마요르와 디디에 쿠엘로가 태양 같은 별을 도는 첫 외계행성을 찾아낸 별. 이 발견으로 두 사람은 2019년 노벨 물리학상을 받았다.',
    bodies: [
      b('peg51_b', '디미디움 (페가수스자리 51 b) · 기념 정거장', 'gas', '목성 질량의 약 절반, 공전주기 4.23일. 별에 바짝 붙은 "뜨거운 목성"이라는 새로운 종류의 행성이었다.', '궤도에 작은 기념 정거장이 떠 있다. 관람객보다 고장 난 안내 로봇이 더 많다.', 30, 0.052, 1, {
        skim: 'gas',
        station: { name: '디미디움 기념 정거장', faction: 'earth', economy: 'core', services: ['market', 'contracts'], desc: '첫 외계행성 발견을 기념해 세운 정거장. 순례객과 수집가가 들른다.' },
      }),
    ],
  },
  {
    id: 'betapic', region: 'rim', name: '화가자리 베타', nameEn: 'Beta Pictoris', ra: 5.788, dec: -51.07, dist: 63.4, spectral: 'A6V', constellation: '화가자리', lum: 8.7,
    facts: '약 2천만 년밖에 안 된 어린 별. 1984년 별 주위의 먼지 원반이 처음으로 사진에 찍힌 별이다.',
    bodies: [
      b('betapic_c', '화가자리 베타 c', 'gas', '목성 질량의 약 8배, 약 2.7 AU. 2020년 GRAVITY 간섭계로 직접 빛이 확인되었다.', '갓 태어난 거인이 아직 뜨겁게 빛난다.', 120, 2.7, 2, { skim: 'gas' }),
      b('betapic_b', '화가자리 베타 b', 'gas', '목성 질량의 약 9~12배, 약 10 AU. 2008년 직접 촬영된 어린 거대 행성.', '원반의 먼지 사이로 거대한 그림자가 지나간다.', 110, 10),
      b('betapic_disk', '먼지 원반', 'belt', '혜성들이 별로 떨어지며 증발하는 흔적이 관측되었고, 2024년 JWST는 원반에서 뻗은 "고양이 꼬리" 모양의 먼지 줄기를 찍었다.', '먼지 사이에서 얼음 혜성 수천 개가 반짝인다. 원반은 아직 행성을 만드는 중이다.', 90, 100, 2, { skim: 'ice' }),
    ],
  },
  {
    id: 'hd189733', region: 'rim', name: 'HD 189733', nameEn: 'HD 189733', ra: 20.011, dec: 22.71, dist: 64.5, spectral: 'K2V + M4V', constellation: '여우자리', lum: 0.33,
    facts: '아령 성운 근처 하늘에 보이는 주황색 왜성. 가장 많이 연구된 "뜨거운 목성"의 어미별이다.',
    bodies: [
      b('hd189733_b', 'HD 189733 b', 'gas', '목성 크기, 공전주기 2.2일. 허블이 찍은 진한 파란색 행성으로, 규산염 유리 알갱이가 거센 바람에 실려 옆으로 날린다고 추정된다. 2024년 JWST가 썩은 달걀 냄새의 황화수소를 찾아냈다.', '창밖이 코발트색으로 빛난다. 선체에 유리 모래가 긁히는 소리가 난다.', 140, 0.031, 2),
    ],
  },
  {
    id: 'aldebaran', region: 'rim', name: '알데바란', nameEn: 'Aldebaran', ra: 4.599, dec: 16.51, dist: 65, spectral: 'K5III', constellation: '황소자리', lum: 440,
    facts: '황소의 붉은 눈. 태양 반지름의 약 44배로 부푼 주황색 거성이다. 하늘에서는 히아데스 성단에 겹쳐 보이지만 실제로는 그 절반 거리에 있다. 1972년 발사된 파이오니어 10호가 약 200만 년 뒤 이 방향을 지나간다.',
    bodies: [
      b('aldebaran_b', '알데바란 b (후보) · 관문항', 'gas', '2015년 시선속도로 제안된 목성 질량 약 6배의 후보 행성. 별 자체의 진동일 수 있다는 반론이 있어 확정되지 않았다.', '있었다. 거대한 붉은 해 아래 가스 행성 궤도에 관문항이 떠 있다.', 60, 1.46, 1, {
        skim: 'gas',
        station: { name: '알데바란 관문항', faction: 'deep', economy: 'frontier', services: ['market', 'shipyard', 'contracts'], shipyardTier: 2, desc: '태양 근방 밖으로 나가는 원정대가 마지막으로 들르는 항구. 심우주 도약 엔진 2식을 판다.' },
      }),
    ],
  },
  {
    id: 'toi700', region: 'rim', name: 'TOI-700', nameEn: 'TOI-700', ra: 6.471, dec: -65.58, dist: 101.4, spectral: 'M2V', constellation: '황새치자리', lum: 0.023,
    facts: 'TESS 우주망원경이 행성 네 개를 찾은 조용한 적색왜성.',
    bodies: [
      b('toi700_d', 'TOI-700 d', 'rocky', '지구 반지름의 약 1.07배, 공전주기 37.4일. 2020년 TESS가 찾은 첫 지구 크기 거주가능영역 행성.', '한쪽 면만 별을 보는 행성. 낮과 밤의 경계에 엷은 구름 띠가 둘러 있다.', 150, 0.163),
      b('toi700_e', 'TOI-700 e', 'rocky', '지구 반지름의 약 95%, 공전주기 27.8일. 2023년 발견, 낙관적 거주가능영역 안.', '바위 사막에 서리가 내렸다가 사라진다.', 140, 0.134),
    ],
  },
  {
    id: 'kepler444', region: 'rim', name: '케플러-444', nameEn: 'Kepler-444', ra: 19.317, dec: 41.63, dist: 119, spectral: 'K0V + M 쌍성', constellation: '거문고자리', lum: 0.4,
    facts: '나이 약 112억 년. 우주 나이의 80%를 산 별로, 지구보다 작은 행성 다섯 개가 10일 안쪽에서 돈다(2015년 발표).',
    bodies: [
      b('kepler444_f', '케플러-444 f', 'rocky', '화성과 금성 사이 크기, 공전주기 9.7일. 은하가 젊었을 때 이미 암석 행성이 만들어졌다는 증거.', '바위가 너무 오래되어 모서리마저 닳았다. 이곳에 누가 있었다면 우리보다 70억 년 먼저였을 것이다.', 170, 0.0811),
    ],
  },
  {
    id: 'k218', region: 'rim', name: 'K2-18', nameEn: 'K2-18', ra: 11.504, dec: 7.59, dist: 124, spectral: 'M2.5V', constellation: '사자자리', lum: 0.023,
    facts: '거주가능영역을 도는 "준해왕성"으로 유명해진 적색왜성.',
    bodies: [
      b('k218_b', 'K2-18 b', 'ice', '지구 질량의 약 8.6배, 반지름 2.6배. 2023년 JWST가 메탄과 이산화탄소를 찾았고, 2025년 디메틸 설파이드(지구에서는 주로 바다 미생물이 내는 기체) 신호가 보고되었지만 많은 연구자가 근거가 약하다고 반박했다.', '대기 시료 병마다 다른 학회의 이름표가 붙어 있다. 아무도 결론을 양보하지 않는다.', 220, 0.1429, 3),
    ],
  },
  {
    id: 'hr8799', region: 'rim', name: 'HR 8799', nameEn: 'HR 8799', ra: 23.121, dec: 21.13, dist: 133, spectral: 'A5V', constellation: '페가수스자리', lum: 4.9,
    facts: '거대 행성 네 개가 직접 사진에 찍힌 첫 항성계(2008·2010). 약 3천만~4천만 년 된 어린 별이다.',
    bodies: [
      b('hr8799_e', 'HR 8799 e', 'gas', '목성 질량의 약 7배, 약 16 AU. 2025년 JWST가 이 행성들의 대기에서 이산화탄소를 직접 찍어 냈다.', '어린 거인이 스스로의 열로 붉게 빛난다.', 130, 16, 2, { skim: 'gas' }),
      b('hr8799_b', 'HR 8799 b', 'gas', '약 68 AU에서 약 460년에 한 바퀴. 넷 중 가장 바깥.', '별빛이 희미할 만큼 멀다. 얼음 위성 몇 개가 거인을 따라 돈다.', 100, 68),
    ],
  },
  {
    id: 'epstau', region: 'rim', name: '황소자리 엡실론 (아인)', nameEn: 'Epsilon Tauri', ra: 4.477, dec: 19.18, dist: 147, spectral: 'G9.5III', constellation: '황소자리', lum: 97,
    facts: '히아데스 성단의 주황색 거성. 2007년, 산개성단의 별에서 처음으로 외계행성이 발견되었다.',
    bodies: [
      b('epstau_b', '황소자리 엡실론 b', 'gas', '목성 질량의 약 7.6배, 공전주기 약 595일.', '성단 형제별들이 밤하늘을 빼곡히 채운다.', 110, 1.93, 2, { skim: 'gas' }),
    ],
  },
  {
    id: 'k2136', region: 'rim', name: 'K2-136', nameEn: 'K2-136', ra: 4.488, dec: 22.87, dist: 192, spectral: 'K5.5V', constellation: '황소자리', lum: 0.13,
    facts: '히아데스 성단(나이 약 6억~7억 년)의 주황색 왜성. 나이를 아는 곳의 행성은 행성이 시간에 따라 어떻게 변하는지 알려 준다.',
    bodies: [
      b('k2136_c', 'K2-136 c', 'ice', '해왕성보다 조금 작은 행성, 공전주기 17.3일.', '푸른 대기가 별바람에 조금씩 깎여 나가 꼬리를 남긴다.', 120, 0.12),
    ],
  },

  // ───────────────────────────── 오리온 팔 · 황소와 전갈
  {
    id: 'pleiades', region: 'orion', look: 'cluster', name: '플레이아데스 성단', nameEn: 'Pleiades', ra: 3.791, dec: 24.11, dist: 444, spectral: 'B7III (알키오네)', constellation: '황소자리', lum: 2000,
    facts: '좀생이별. 약 1억 년 된 별 천여 개의 산개성단이다. 별을 감싼 푸른 빛은 성단이 우연히 지나가는 먼지 구름이 별빛을 비추는 반사 성운이다.',
    bodies: [
      b('alcyone', '알키오네', 'giant', '성단에서 가장 밝은 별. 태양 광도의 약 2천 배로 빠르게 자전하는 B형 거성이다.', '하늘이 온통 푸르다. 형제별 여섯이 낮에도 보인다.', 140, 30),
      b('merope_port', '메로페 성운 · 좀생이 정거장', 'nebula', '메로페 별 곁의 반사 성운. 별 가까이를 스치는 먼지가 별빛을 흩어 파랗게 보인다.', '방랑 선단이 성단 한가운데 붙들어 맨 거대한 함대 정거장. 일곱 자매 별빛 아래 장이 선다.', 50, 3000, 1, {
        station: { name: '좀생이 정거장', faction: 'nomad', economy: 'frontier', services: ['market', 'shipyard', 'contracts'], shipyardTier: 2, desc: '배 수백 척을 이어 붙인 방랑 선단의 수도. 심우주 도약 엔진 2식을 판다.' },
      }),
    ],
  },
  {
    id: 'polaris', region: 'orion', name: '북극성', nameEn: 'Polaris', ra: 2.530, dec: 89.26, dist: 433, spectral: 'F7Ib + F6V', constellation: '작은곰자리', lum: 1260,
    facts: '지구 자전축이 가리키는 별. 밝기가 주기적으로 변하는 세페이드 변광성이며, 2024년 CHARA 간섭계로 표면의 점무늬가 찍혔다.',
    bodies: [
      b('polaris_a', '북극성 Aa', 'giant', '태양 질량의 약 5배, 반지름 약 46배. 약 4일 주기로 맥동한다.', '별이 숨 쉬듯 부풀었다 줄어든다. 수천 년 동안 지구의 길잡이였던 별.', 160, 0.1),
      b('polaris_b', '북극성 B', 'star', '약 2,400 AU 떨어진 F형 주계열 동반성.', '조용한 노란 별. 큰 별의 맥동을 멀리서 지켜본다.', 90, 2400),
    ],
  },
  {
    id: 'rhooph', region: 'orion', look: 'nebula', name: '뱀주인자리 로 구름', nameEn: 'Rho Ophiuchi cloud', ra: 16.43, dec: -23.45, dist: 390, spectral: 'B2IV (ρ Oph)', constellation: '뱀주인자리', lum: 5000,
    facts: '가장 가까운 별 탄생 구름 가운데 하나. 2023년 JWST 1주년 기념 사진에 담긴 구역에는 태양 질량 안팎의 어린 별 약 50개가 있다.',
    bodies: [
      b('rhooph_core', '로 구름 핵', 'nebula', '빽빽한 가스 속에서 원시별의 제트가 구름을 뚫고 나온다.', '센서가 온통 따뜻한 먼지로 덮인다. 태어나는 별들의 숨소리 같다.', 180, 20000),
      b('rhooph_star', '뱀주인자리 로', 'star', '구름 북쪽 끝의 푸른 다중성. 근처 먼지를 비춰 파란 반사 성운을 만든다.', '푸른 별빛이 먼지를 물들인다.', 90, 1),
    ],
  },
  {
    id: 'betelgeuse', region: 'orion', name: '베텔게우스', nameEn: 'Betelgeuse', ra: 5.919, dec: 7.41, dist: 548, spectral: 'M1-2Ia-Iab', constellation: '오리온자리', lum: 100000,
    facts: '오리온의 어깨. 태양 반지름의 700배 넘게 부푼 적색 초거성으로 언젠가 초신성으로 폭발한다. 2019~2020년 "대감광" 때 크게 어두워졌는데, 별이 뿜은 먼지 때문이었다.',
    bodies: [
      b('betel_star', '베텔게우스 표면 · 초신성 감시소', 'giant', '표면에서 거대한 대류 세포 몇 개가 끓는다. 질량은 태양의 약 15~20배.', '창을 가득 채운 붉은 벽. 감시소 사람들은 매일 아침 이 별이 오늘 터지지 않기를 확인한다.', 60, 30, 1, {
        station: { name: '초신성 감시소', faction: 'deep', economy: 'research', services: ['market', 'academy', 'contracts'], desc: '베텔게우스의 폭발을 가장 먼저 보려는 학자들의 감시소. 대피 연습만 일주일에 세 번이다.' },
      }),
      b('siwarha', '시와르하 (동반성)', 'star', '2025년 제미니 북 망원경이 찾아낸, 오래 예측되던 작은 동반성. 약 6년 주기로 베텔게우스를 돌며 별의 먼지와 밝기 변화에 흔적을 남긴다. 이름은 아랍어로 "그녀의 팔찌".', '거인의 대기 바로 위를 스치는 작은 별. 지나간 자리에 가스가 물결친다.', 220, 9),
    ],
  },
  {
    id: 'antares', region: 'orion', name: '안타레스', nameEn: 'Antares', ra: 16.490, dec: -26.43, dist: 550, spectral: 'M1.5Iab + B2.5V', constellation: '전갈자리', lum: 75000,
    facts: '전갈의 심장. 태양 반지름 약 680배의 적색 초거성이다. 이름은 "화성의 경쟁자"라는 뜻이다.',
    bodies: [
      b('antares_star', '안타레스 A', 'giant', '질량은 태양의 약 12~15배. 2017년 VLT 간섭계가 표면 위 대기의 움직임을 처음으로 지도처럼 그려 냈다.', '붉은 바다 같은 표면이 천천히 끓는다.', 160, 1),
      b('antares_b', '안타레스 B', 'star', '약 550 AU 떨어진 푸른 동반성. 붉은 별의 바람을 비춰 작은 성운을 만든다.', '푸른 별이 붉은 바람 속에 등불처럼 떠 있다.', 120, 550),
    ],
  },
  {
    id: 'rigel', region: 'orion', name: '리겔', nameEn: 'Rigel', ra: 5.242, dec: -8.20, dist: 860, spectral: 'B8Ia', constellation: '오리온자리', lum: 120000,
    facts: '오리온의 발. 태양 광도의 약 12만 배인 청색 초거성이다.',
    bodies: [
      b('rigel_star', '리겔 A', 'giant', '반지름은 태양의 약 79배, 질량은 약 21배.', '눈을 뜨고 볼 수 없을 만큼 희고 푸르다. 선체 온도가 금세 오른다.', 150, 1),
      b('rigel_bc', '리겔 BC', 'star', '리겔 A에서 약 2,200 AU 떨어진 동반성 무리. 그 자체가 쌍성이다.', '작은 별 둘이 서로를 끌어안고 돈다.', 100, 2200),
    ],
  },
  {
    id: 'orionneb', region: 'orion', look: 'nebula', name: '오리온 대성운', nameEn: 'Orion Nebula', ra: 5.588, dec: -5.39, dist: 1344, spectral: 'O7V (θ¹ 오리온 C)', constellation: '오리온자리', lum: 200000,
    facts: '맨눈으로 보이는 가장 가까운 대형 별 탄생 구역. 한가운데 트라페지움의 무거운 별들이 성운 전체를 밝힌다.',
    bodies: [
      b('trapezium', '트라페지움 · 관측소', 'cluster', '오리온 대성운 한가운데 사다리꼴로 모인 어린 별 넷. 가장 무거운 θ¹ 오리온 C는 태양의 약 33배 질량이다.', '별이 태어나는 구름 속의 관측소. 성운 가스 덕분에 하늘이 늘 분홍빛이다.', 60, 100, 1, {
        station: { name: '트라페지움 관측소', faction: 'deep', economy: 'research', services: ['market', 'academy', 'contracts', 'shipyard'], shipyardTier: 2, desc: '오리온 대성운 한가운데의 관측소 겸 조선소. 탐사 자료를 사고, 심우주 도약 엔진 2식을 단다.' },
      }),
      b('proplyds', '원시행성 원반들', 'nebula', '트라페지움 별빛에 깎여 나가는 원시행성 원반 수백 개. 허블이 1990년대에 처음 찍었다.', '눈물방울 모양 구름마다 태어나는 행성계가 하나씩 들어 있다.', 200, 400),
      b('jumbos', '떠도는 목성 쌍 (후보)', 'candidate', '2023년 JWST가 보고한, 별 없이 짝지어 떠도는 목성 질량 천체 수십 쌍. 이후 상당수가 배경 은하일 수 있다는 반론이 나왔다.', '있었다. 별 없는 하늘을 둘이서만 떠돈다.', 260, 8000, 3),
    ],
  },
  {
    id: 'horsehead', region: 'orion', look: 'nebula', name: '말머리 성운 (알니타크)', nameEn: 'Horsehead Nebula', ra: 5.68, dec: -2.46, dist: 1375, spectral: 'O9.5Iab (알니타크)', constellation: '오리온자리', lum: 250000,
    facts: '붉은 발광 성운 IC 434 앞에 말머리 모양으로 솟은 차가운 먼지 구름. 2024년 JWST가 말머리 윗부분의 가장자리를 자세히 찍었다.',
    bodies: [
      b('horsehead_cloud', '말머리 (바너드 33)', 'nebula', '빛을 가리는 먼지와 분자 가스. 가장자리가 자외선에 깎이며 약 500만 년 안에 흩어질 것으로 본다.', '검은 갈기가 붉은 빛 앞에 서 있다. 가까이 가면 그저 짙은 안개다.', 200, 30000),
      b('alnitak', '알니타크', 'giant', '오리온 허리띠 동쪽 별. 태양 질량 약 33배의 O형 초거성으로 근처 성운을 밝힌다.', '허리띠의 단추 하나가 이렇게 크다.', 140, 1),
    ],
  },

  // ───────────────────────────── 오리온 팔 · 백조와 거문고
  {
    id: 'kepler16', region: 'cygnus', name: '케플러-16', nameEn: 'Kepler-16', ra: 19.274, dec: 51.76, dist: 245, spectral: 'K + M 쌍성', constellation: '백조자리', lum: 0.15,
    facts: '두 별이 41일마다 서로를 도는 쌍성.',
    bodies: [
      b('kepler16_b', '케플러-16 b · 쌍둥이 해 자유항', 'gas', '토성 질량 정도의 행성이 두 해를 함께 229일마다 돈다. 2011년 확인된 첫 주쌍성 행성으로, 하늘에 해가 둘 뜬다.', '해가 둘 지는 저녁, 자유항의 불이 켜진다.', 60, 0.70, 1, {
        skim: 'gas',
        station: { name: '쌍둥이 해 자유항', faction: 'nomad', economy: 'frontier', services: ['market', 'shipyard', 'contracts'], shipyardTier: 2, desc: '방랑 선단 사람들이 세운 자유항. 법은 느슨하고 시장은 붐빈다.' },
      }),
    ],
  },
  {
    id: 'kepler186', region: 'cygnus', name: '케플러-186', nameEn: 'Kepler-186', ra: 19.910, dec: 43.95, dist: 579, spectral: 'M1V', constellation: '백조자리', lum: 0.055,
    facts: '행성 다섯 개를 가진 적색왜성.',
    bodies: [
      b('kepler186_f', '케플러-186 f', 'rocky', '지구 반지름의 약 1.17배, 공전주기 130일. 2014년 발표된 첫 지구 크기 거주가능영역 행성. 별빛이 약해 한낮도 지구의 해질녘처럼 어둑하다.', '붉은 저녁 같은 한낮. 바위틈에 검은 이끼 같은 것이 번져 있다.', 200, 0.432),
    ],
  },
  {
    id: 'kepler22', region: 'cygnus', name: '케플러-22', nameEn: 'Kepler-22', ra: 19.281, dec: 47.88, dist: 640, spectral: 'G5V', constellation: '백조자리', lum: 0.79,
    facts: '태양보다 조금 작고 차가운 노란 별.',
    bodies: [
      b('kepler22_b', '케플러-22 b', 'superearth', '지구 반지름의 약 2.4배, 공전주기 290일. 2011년 케플러가 확인한 첫 거주가능영역 행성. 바다 행성인지 작은 해왕성인지는 아직 모른다.', '구름 아래로 끝없는 바다. 수평선 어디에도 육지가 없다.', 180, 0.85),
    ],
  },
  {
    id: 'kepler62', region: 'cygnus', name: '케플러-62', nameEn: 'Kepler-62', ra: 18.881, dec: 45.35, dist: 990, spectral: 'K2V', constellation: '거문고자리', lum: 0.21,
    facts: '거주가능영역에 슈퍼지구 둘을 가진 주황색 왜성(2013년 발표).',
    bodies: [
      b('kepler62_e', '케플러-62 e', 'superearth', '지구 반지름의 약 1.6배, 공전주기 122일. 거주가능영역 안쪽.', '두꺼운 구름이 쉬지 않고 비를 뿌린다.', 160, 0.427),
      b('kepler62_f', '케플러-62 f', 'superearth', '지구 반지름의 약 1.4배, 공전주기 267일. 거주가능영역 바깥쪽.', '극지방의 하얀 얼음이 적도까지 내려와 있다.', 160, 0.718),
    ],
  },
  {
    id: 'tabby', region: 'cygnus', name: '태비의 별 (KIC 8462852)', nameEn: "Tabby's Star", ra: 20.104, dec: 44.46, dist: 1470, spectral: 'F3V', constellation: '백조자리', lum: 4.7,
    facts: '2015년 시민 과학자들이 찾아낸 이상한 별. 밝기가 불규칙하게 최대 22%까지 떨어져 "외계 거대구조물" 소문까지 돌았지만, 관측 결과 먼지 때문인 것으로 보인다.',
    bodies: [
      b('tabby_dust', '불규칙한 먼지 구름', 'belt', '빛의 파장에 따라 어두워지는 정도가 달라, 큰 구조물이 아니라 미세한 먼지가 별빛을 가린다고 판단되었다(2018).', '먼지 사이로 각진 그림자가 스친 것 같다. 기록 장치에는 아무것도 남지 않았다.', 260, 1.5, 3),
    ],
  },
  {
    id: 'kepler452', region: 'cygnus', name: '케플러-452', nameEn: 'Kepler-452', ra: 19.734, dec: 44.28, dist: 1800, spectral: 'G2V', constellation: '백조자리', lum: 1.2,
    facts: '태양과 같은 G2형 별이지만 나이는 약 60억 년이다.',
    bodies: [
      b('kepler452_b', '케플러-452 b · 사촌 정착지', 'superearth', '지구 반지름의 약 1.6배, 공전주기 385일. "지구의 사촌"이라 불렸지만(2015), 이후 자료 재분석으로 행성인지에 대한 논란이 남아 있다.', '있었다. 지구보다 조금 무거운 하늘 아래 밀밭이 흔들린다. 심우주 개척단의 첫 농업 정착지.', 40, 1.05, 1, {
        station: { name: '사촌 정착지', faction: 'deep', economy: 'agri', services: ['market', 'contracts', 'shipyard'], shipyardTier: 2, desc: '은하의 가장 먼 밀밭. 식량이 싸고 사람들이 느긋하다.' },
      }),
    ],
  },
  {
    id: 'deneb', region: 'cygnus', name: '데네브', nameEn: 'Deneb', ra: 20.690, dec: 45.28, dist: 2600, spectral: 'A2Ia', constellation: '백조자리', lum: 200000,
    facts: '백조의 꼬리이자 여름철 대삼각형의 꼭짓점. 태양 광도의 약 20만 배인 청백색 초거성으로, 거리 추정은 아직 불확실하다.',
    bodies: [
      b('deneb_star', '데네브', 'giant', '반지름은 태양의 약 200배. 표면에서 강한 항성풍이 불어 나간다.', '은하수 한복판에 박힌 흰 등불. 사방이 별 구름이다.', 170, 1),
    ],
  },
  {
    id: 'kepler90', region: 'cygnus', name: '케플러-90', nameEn: 'Kepler-90', ra: 18.962, dec: 49.31, dist: 2840, spectral: 'G0V', constellation: '용자리', lum: 1.6,
    facts: '행성 8개가 확인되어 태양계와 함께 행성 수가 가장 많은 항성계다. 여덟 번째 행성은 2017년 구글의 기계학습으로 찾았다.',
    bodies: [
      b('kepler90_h', '케플러-90 h', 'gas', '목성 크기, 공전주기 332일. 가장 바깥 행성.', '태양계를 거꾸로 접어 놓은 것 같다. 안쪽엔 작은 바위들, 바깥엔 거인들.', 120, 1.01, 2, { skim: 'gas' }),
      b('kepler90_i', '케플러-90 i', 'rocky', '지구 반지름의 약 1.3배, 공전주기 14.4일. 신경망이 찾아낸 행성.', '뜨거운 바위. 처음 찾아낸 건 사람이 아니라 기계였다.', 140, 0.107),
    ],
  },
  {
    id: 'cygx1', region: 'cygnus', look: 'blackhole', name: '백조자리 X-1', nameEn: 'Cygnus X-1', ra: 19.972, dec: 35.20, dist: 7200, spectral: 'O9.7Iab + 블랙홀', constellation: '백조자리', lum: 300000,
    facts: '1970년대 초 널리 인정된 첫 블랙홀. 2021년 측정으로 블랙홀 질량은 태양의 약 21배다. 1974년 스티븐 호킹은 이것이 블랙홀이 아니라는 쪽에 내기를 걸었다(그리고 졌다).',
    bodies: [
      b('cygx1_bh', '백조자리 X-1 블랙홀', 'blackhole', '짝별의 가스를 빨아들이며 X선을 낸다. 둘은 5.6일마다 서로를 돈다.', '빛의 고리 한가운데 아무것도 없다. 시계가 조금씩 느려진다.', 400, 0.2, 3),
      b('cygx1_star', 'HDE 226868', 'giant', '태양 질량 약 40배의 청색 초거성. 블랙홀에 가스를 빼앗기고 있다.', '푸른 거인이 보이지 않는 손에 천천히 끌려간다.', 160, 0.001),
    ],
  },

  // ───────────────────────────── 궁수-용골 팔
  {
    id: 'lagoon', region: 'sagittarius', look: 'nebula', name: '석호 성운 (M8)', nameEn: 'Lagoon Nebula', ra: 18.060, dec: -24.38, dist: 4100, spectral: 'O (허셜 36)', constellation: '궁수자리', lum: 200000,
    facts: '맨눈으로도 희미하게 보이는 거대한 발광 성운. 가운데 "모래시계" 구역은 어린 별 허셜 36이 밝힌다.',
    bodies: [
      b('hourglass', '모래시계', 'nebula', '허셜 36의 빛과 바람이 깎아 낸 밝은 가스 구역.', '분홍 안개 사이로 뒤틀린 회오리가 보인다.', 220, 20000),
      b('herschel36', '허셜 36', 'star', '태양 질량 약 32배의 젊은 다중성.', '어린 별이 주변 구름을 날려 버리는 중이다.', 160, 1),
    ],
  },
  {
    id: 'eagle', region: 'sagittarius', look: 'nebula', name: '독수리 성운 (M16)', nameEn: 'Eagle Nebula', ra: 18.313, dec: -13.82, dist: 5700, spectral: 'O (NGC 6611)', constellation: '뱀자리', lum: 300000,
    facts: '1995년 허블 사진 「창조의 기둥」으로 유명해졌고, 2022년 JWST가 다시 찍었다.',
    bodies: [
      b('pillars', '창조의 기둥 · 기둥 관측소', 'nebula', '높이 약 4~5광년의 차가운 가스 기둥. 기둥 끝마다 별이 태어난다.', '기둥 그늘에 작은 관측소가 매달려 있다. 사진가와 시인이 반반이다.', 60, 30000, 1, {
        station: { name: '기둥 관측소', faction: 'deep', economy: 'research', services: ['market', 'academy'], desc: '창조의 기둥을 바라보는 작은 관측소. 탐사 자료를 산다.' },
      }),
      b('ngc6611', 'NGC 6611 성단', 'cluster', '기둥을 깎아 내는 뜨겁고 어린 별들의 성단(약 100만~200만 년).', '기둥 너머로 푸른 별 무리가 눈부시다.', 180, 40000),
    ],
  },
  {
    id: 'carina', region: 'sagittarius', look: 'nebula', name: '용골 성운 (에타 카리나이)', nameEn: 'Carina Nebula', ra: 10.751, dec: -59.68, dist: 7500, spectral: 'LBV + O', constellation: '용골자리', lum: 5000000,
    facts: '남반구 하늘의 거대한 성운. 한가운데의 에타 카리나이는 1840년대 "대분출" 때 한동안 시리우스 다음으로 밝아졌다.',
    bodies: [
      b('etacar', '에타 카리나이', 'giant', '태양 질량 100배가 넘는 별을 포함한 쌍성. 대분출 때 뿜은 물질이 「호문쿨루스」라는 아령 모양 성운이 되었다.', '두 개의 연기 풍선 사이에 별이 숨어 있다. 언제 터질지 아무도 모른다.', 320, 15),
      b('trumpler14', '트럼플러 14 · 용골 전초기지', 'cluster', '용골 성운 안의 아주 젊은 거대 성단(약 50만 년).', '은하 중심으로 가는 길목의 마지막 큰 기지. 창밖은 별 무리와 성운뿐이다.', 60, 50000, 1, {
        station: { name: '용골 전초기지', faction: 'deep', economy: 'frontier', services: ['market', 'shipyard', 'contracts', 'academy'], shipyardTier: 3, desc: '은하 중심으로 가는 길목의 큰 기지. 항로도만 있다면 은하 횡단 엔진(3식)을 달아 준다.' },
      }),
      b('mystic', '신비의 산', 'nebula', '허블이 찍은 약 3광년 높이의 가스 기둥. 꼭대기에서 어린 별의 제트가 뿜어진다.', '기둥 꼭대기에서 두 줄기 빛이 반대 방향으로 쏘아진다.', 240, 60000),
    ],
  },

  // ───────────────────────────── 페르세우스 팔
  {
    id: 'crab', region: 'perseus', look: 'remnant', name: '게 성운 (M1)', nameEn: 'Crab Nebula', ra: 5.576, dec: 22.01, dist: 6500, spectral: '펄서 PSR B0531+21', constellation: '황소자리', lum: 75000,
    facts: '1054년 중국 천문학자들이 기록한 초신성의 잔해. 그 초신성은 낮에도 23일 동안 보였다.',
    bodies: [
      b('crab_pulsar', '게 펄서 · 등대 관측소', 'neutron', '1초에 약 30번 도는 중성자별. 등대처럼 전파와 빛을 뿜는다.', '30분의 1초마다 섬광이 함교를 훑는다. 관측소 사람들은 이 리듬에 맞춰 잠든다.', 60, 0.01, 1, {
        station: { name: '펄서 등대 관측소', faction: 'deep', economy: 'research', services: ['market', 'academy', 'contracts'], desc: '펄서의 박자로 시계를 맞추는 관측소. 탐사 자료를 산다.' },
      }),
      b('crab_web', '필라멘트 그물', 'nebula', '초속 1,500km로 퍼지는 가스 그물. 2023년 JWST가 적외선으로 다시 찍었다.', '천 년 전 폭발의 파편이 아직 날아가는 중이다.', 220, 50000),
    ],
  },
  {
    id: 'doublecl', region: 'perseus', look: 'cluster', name: '페르세우스 이중성단', nameEn: 'Double Cluster', ra: 2.333, dec: 57.13, dist: 7500, spectral: 'B형 거성들', constellation: '페르세우스자리', lum: 100000,
    facts: '맨눈으로도 보이는 두 산개성단 h와 χ. 약 1,300만~1,400만 년 된 어린 별들이다.',
    bodies: [
      b('ngc869', 'h 페르세우스 (NGC 869)', 'cluster', '푸른 거성과 붉은 초거성이 섞인 어린 성단.', '별 무리 둘이 나란히 떠 있다. 쌍둥이처럼 닮았지만 조금씩 다르다.', 180, 30000),
      b('ngc884', 'χ 페르세우스 (NGC 884) · 이중성단 선단', 'cluster', 'h 페르세우스와 거의 같은 나이와 거리의 쌍둥이 성단.', '방랑 선단의 두 번째 함대가 닻을 내린 곳. 조선공들의 망치 소리가 끊이지 않는다.', 60, 60000, 1, {
        station: { name: '이중성단 선단', faction: 'nomad', economy: 'frontier', services: ['market', 'shipyard', 'contracts'], shipyardTier: 3, desc: '페르세우스 팔의 방랑 선단 조선소. 항로도만 있다면 은하 횡단 엔진(3식)을 단다.' },
      }),
    ],
  },
  {
    id: 'casa', region: 'perseus', look: 'remnant', name: '카시오페이아 A', nameEn: 'Cassiopeia A', ra: 23.389, dec: 58.81, dist: 11000, spectral: '초신성 잔해', constellation: '카시오페이아자리', lum: 1,
    facts: '우리 은하에서 가장 젊은 초신성 잔해. 폭발의 빛은 1680년 무렵 지구에 닿았을 것으로 보이지만 뚜렷한 기록은 남지 않았다.',
    bodies: [
      b('casa_shell', '잔해 껍질', 'nebula', '2023년 JWST 사진에서 「초록 괴물」이라 불린 구조가 드러났다.', '초록빛 거품이 사방으로 부풀어 있다.', 260, 30000),
      b('casa_ns', '중심 중성자별', 'neutron', '1999년 찬드라 X선 망원경의 첫 사진에서 찾아낸 점 같은 X선 천체.', '도시 하나 크기의 별. 숟가락 하나만큼 떠도 산만큼 무겁다.', 300, 0.01, 3),
    ],
  },

  // ───────────────────────────── 은하 중심
  {
    id: 'sgra', region: 'core', look: 'blackhole', name: '궁수자리 A*', nameEn: 'Sagittarius A*', ra: 17.761, dec: -29.008, dist: 27000, spectral: '초대질량 블랙홀', constellation: '궁수자리', lum: 1,
    facts: '우리 은하 중심의 블랙홀. 질량은 태양의 약 430만 배. 2022년 사건의 지평선 망원경이 그 그림자를 찍었다.',
    bodies: [
      b('s2', 'S2 별', 'star', '16년마다 블랙홀을 도는 별. 2018년 가장 가까이(약 120 AU) 지날 때 광속의 2.5%를 넘었고, 일반상대성이론이 예측한 중력 적색이동이 확인되었다.', '별 하나가 보이지 않는 무언가를 향해 곤두박질친다.', 400, 1000, 3),
      b('sgra_shadow', '사건의 지평선 그림자', 'blackhole', '빛이 빠져나오지 못하는 경계의 그림자. 지름은 수성 궤도보다 작다.', '빛의 고리. 그 안은 우주에서 가장 깊은 어둠이다.', 500, 0.3, 4),
    ],
  },
  {
    id: 'arches', region: 'core', look: 'cluster', name: '아치스 성단', nameEn: 'Arches Cluster', ra: 17.764, dec: -28.82, dist: 26900, spectral: '초밀집 젊은 성단', constellation: '궁수자리', lum: 10000000,
    facts: '알려진 가장 빽빽한 젊은 성단 가운데 하나. 은하 중심에서 약 100광년 떨어진 곳에 태양 질량 수십 배의 별 수백 개가 모여 있다.',
    bodies: [
      b('arches_core', '성단 핵', 'cluster', '별 사이 간격이 태양 근처의 수백 분의 일. 성단은 약 250만 년밖에 안 되었다.', '하늘에 빈틈이 없다. 낮과 밤의 구분도 없다.', 300, 30000),
    ],
  },
  {
    id: 'quintuplet', region: 'core', look: 'cluster', name: '퀸터플렛 성단 (권총별)', nameEn: 'Quintuplet Cluster', ra: 17.771, dec: -28.83, dist: 27000, spectral: 'LBV (권총별)', constellation: '궁수자리', lum: 1600000,
    facts: '은하 중심 근처의 젊은 성단. 그 안의 「권총별」은 한때 우리 은하에서 가장 밝은 별 후보였다.',
    bodies: [
      b('pistol', '권총별', 'giant', '태양 광도의 약 160만 배로 추정되는 청색 극대거성. 수천 년 전의 거대한 분출로 권총 모양 성운을 만들었다.', '방아쇠를 당긴 채 멈춘 별. 다음 분출이 언제일지 모른다.', 320, 1),
    ],
  },
  {
    id: 'sgrb2', region: 'core', look: 'nebula', name: '궁수자리 B2', nameEn: 'Sagittarius B2', ra: 17.789, dec: -28.38, dist: 27000, spectral: '거대 분자 구름', constellation: '궁수자리', lum: 1000000,
    facts: '은하 중심 근처의 거대한 분자 구름. 2009년 이곳에서 산딸기 향을 내는 분자 개미산 에틸이 검출되었고, 에탄올도 엄청나게 많다.',
    bodies: [
      b('sgrb2_n', '궁수자리 B2(N) · 라즈베리 정거장', 'nebula', '복잡한 유기 분자의 보고. 생명 재료가 되는 분자들도 여기서 찾았다.', '방랑 선단이 구름에서 유기물을 걸러 파는 정거장. 정거장 이름은 구름 냄새에서 따왔다고 한다.', 60, 40000, 1, {
        station: { name: '라즈베리 정거장', faction: 'nomad', economy: 'frontier', services: ['market', 'shipyard', 'contracts'], shipyardTier: 3, desc: '은하 중심 바로 곁의 방랑 선단 정거장. 항로도만 있다면 은하 횡단 엔진(3식)을 단다.' },
      }),
    ],
  },

  // ───────────────────────────── 헤일로 구상성단
  {
    id: 'm4', region: 'halo', look: 'cluster', name: 'M4 구상성단', nameEn: 'Messier 4', ra: 16.393, dec: -26.53, dist: 7200, spectral: '구상성단', constellation: '전갈자리', lum: 65000,
    facts: '가장 가까운 구상성단 가운데 하나. 하늘에서는 안타레스 바로 옆에 보인다.',
    bodies: [
      b('m4_pulsar', 'PSR B1620-26 · 므두셀라', 'neutron', '펄서와 백색왜성 쌍을 도는 목성 질량 약 2.5배의 행성 「므두셀라」가 있다. 약 127억 년 된, 알려진 가장 늙은 행성 가운데 하나.', '태양이 태어나기 80억 년 전부터 이 행성은 여기 있었다.', 320, 23, 3),
    ],
  },
  {
    id: 'tuc47', region: 'halo', look: 'cluster', name: '큰부리새자리 47', nameEn: '47 Tucanae', ra: 0.401, dec: -72.08, dist: 14700, spectral: '구상성단', constellation: '큰부리새자리', lum: 500000,
    facts: '오메가 센타우리 다음으로 밝은 구상성단. 1초에 수백 번 도는 밀리초 펄서가 수십 개 있다.',
    bodies: [
      b('tuc47_pulsars', '밀리초 펄서 무리', 'neutron', '짝별에게서 물질을 받아 엄청나게 빨리 돌게 된 펄서들.', '수십 개의 째깍거림이 서로 다른 박자로 겹친다.', 300, 0.1, 3),
    ],
  },
  {
    id: 'omegacen', region: 'halo', look: 'cluster', name: '오메가 센타우리', nameEn: 'Omega Centauri', ra: 13.446, dec: -47.48, dist: 17700, spectral: '구상성단', constellation: '센타우루스자리', lum: 1000000,
    facts: '우리 은하에서 가장 큰 구상성단으로 별이 약 천만 개다. 은하에 잡아먹힌 왜소은하의 핵이었을 수 있다.',
    bodies: [
      b('omegacen_core', '성단 중심', 'blackhole', '2024년 허블 20년치 자료에서 너무 빨리 움직이는 별 7개를 찾아, 태양 질량 8,200배 이상의 중간 질량 블랙홀이 있다는 강력한 증거를 얻었다.', '별들이 보이지 않는 중심을 미친 듯이 돈다.', 380, 0.5, 3),
      b('omegacen_rim', '성단 가장자리 · 은둔자의 정거장', 'cluster', '성단 바깥쪽에도 별이 빽빽해 밤하늘이 별로 가득 찬다.', '수도원처럼 조용한 정거장. 아무도 서두르지 않는다.', 60, 80000, 1, {
        station: { name: '은둔자의 정거장', faction: 'nomad', economy: 'frontier', services: ['market', 'contracts'], desc: '세상을 등진 사람들이 모여 사는 정거장. 은하에서 가장 별이 많은 하늘을 가졌다.' },
      }),
    ],
  },
  {
    id: 'm13', region: 'halo', look: 'cluster', name: 'M13 헤르쿨레스 대성단', nameEn: 'Messier 13', ra: 16.695, dec: 36.46, dist: 22200, spectral: '구상성단', constellation: '헤르쿨레스자리', lum: 300000,
    facts: '별 수십만 개의 구상성단. 1974년 아레시보 전파망원경이 인류의 메시지를 이곳으로 보냈다. 메시지는 약 2만 5천 년 뒤 도착한다.',
    bodies: [
      b('m13_core', '성단 핵 · 1974 우체국', 'cluster', '나이 약 115억 년의 늙은 별들이 빽빽하다.', '아레시보 메시지가 도착하기 2만 년도 더 전에 먼저 와 버린 사람들의 정거장. 우편함엔 늘 아무것도 없다.', 60, 50000, 1, {
        station: { name: '1974 우체국', faction: 'earth', economy: 'frontier', services: ['market', 'contracts'], desc: '인류의 첫 성간 편지를 기다리는 정거장. 답장도 받아 준다.' },
      }),
    ],
  },

  // ───────────────────────────── 먼 안쪽 팔과 은하 반대편
  {
    id: 'westerlund1', region: 'far', look: 'cluster', name: '웨스터룬드 1', nameEn: 'Westerlund 1', ra: 16.785, dec: -45.85, dist: 12000, spectral: '초대질량 젊은 성단', constellation: '제단자리', lum: 5000000,
    facts: '우리 은하에서 가장 무거운 젊은 성단(태양 질량 수만 배 이상). 2024년 JWST가 EWOCS 관측으로 자세히 찍었다.',
    bodies: [
      b('wd1_magnetar', '마그네타 CXOU J164710', 'neutron', '성단 안의 마그네타(자기장이 극단적으로 센 중성자별). 태양 질량 40배가 넘는 별이 블랙홀이 아닌 중성자별로 남을 수 있다는 수수께끼를 남겼다.', '계기판 바늘이 모두 한쪽으로 쏠린다.', 320, 0.01, 3),
      b('wd1_core', '성단 핵 · 마지막 등불', 'cluster', '붉은 초거성, 황색 극대거성, 울프-레이에 별이 한데 모인 성단 중심.', '방패-센타우루스 팔 쪽 최전방 기지. 이 너머로는 아무도 등불을 켜지 않았다.', 60, 40000, 1, {
        station: { name: '마지막 등불', faction: 'deep', economy: 'frontier', services: ['market', 'contracts', 'shipyard'], shipyardTier: 3, desc: '심우주 개척단의 최전방 기지. 항로도만 있다면 은하 횡단 엔진(3식)을 단다.' },
      }),
    ],
  },
  {
    id: 'w49a', region: 'far', look: 'nebula', name: 'W49A', nameEn: 'W49A', ra: 19.168, dec: 9.10, dist: 36000, spectral: '거대 HII 영역', constellation: '독수리자리', lum: 10000000,
    facts: '은하 중심 너머 반대편, 약 3만 6천 광년 거리의 거대한 별 탄생 구역. 우리 은하에서 가장 밝은 별 탄생 영역 가운데 하나다.',
    bodies: [
      b('w49a_core', 'W49A 중심', 'nebula', '짙은 먼지 속에서 무거운 별 수십 개가 한꺼번에 태어나는 중이다.', '은하 반대편. 고향 쪽 하늘을 보면 은하 중심의 빛이 태양을 가린다.', 500, 30000, 4),
    ],
  },
];
