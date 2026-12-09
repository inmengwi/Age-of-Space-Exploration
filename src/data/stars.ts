import type { Body, StarSystem } from '../types';
import { DEEP_SYSTEMS } from './galaxy';

// Real stars within ~41 light years of the Sun. Positions are J2000 right ascension /
// declination and distance; jump distances are computed in 3D from these.
// Planet facts follow published discoveries up to 2025. Stations, colonies and
// everything in `note` are fiction set in 2341.

const b = (id: string, name: string, kind: Body['kind'], facts: string, note: string, value: number, surveyDays = 2, extra: Partial<Body> = {}): Body => ({
  id, name, kind, facts, note, value, surveyDays, ...extra,
});

const LOCAL_SYSTEMS: StarSystem[] = [
  {
    id: 'sol', name: '태양계', nameEn: 'Sol', ra: 0, dec: 0, dist: 0, spectral: 'G2V', constellation: '-',
    facts: '인류의 고향. 태양은 약 46억 년 된 평범한 주계열성이다. 태양풍이 성간 물질과 만나는 헬리오포즈는 약 120 AU 바깥에 있다.',
    bodies: [
      b('luna', '달 · 루나 정거장', 'moon', '지구의 유일한 자연 위성. 지름 3,474km, 지구에서 평균 38만 4천km.', '수많은 항해가 시작된 조선소 정거장. 부두마다 오래된 선박 번호가 새겨져 있다.', 10, 1, {
        station: { name: '루나 정거장', faction: 'earth', economy: 'core', services: ['market', 'shipyard', 'contracts'], shipyardTier: 4, desc: '지구연합의 심장부. 가장 큰 조선소가 있다.' },
      }),
      b('mars', '화성 · 아레스 항', 'rocky', '대기압은 지구의 약 0.6%. 태양계에서 가장 높은 화산 올림푸스 산(약 22km)이 있다.', '붉은 사암으로 지은 학회 본부. 복도마다 미확인 영역의 지도가 걸려 있다.', 10, 1, {
        station: { name: '아레스 항', faction: 'mars', economy: 'core', services: ['market', 'academy', 'contracts'], desc: '화성 상업동맹의 수도. 화성 성간학회 본부가 있다.' },
      }),
      b('ceres', '세레스', 'dwarf', '소행성대 최대 천체(지름 약 940km)로 소행성대 질량의 약 3분의 1. 오카토르 크레이터의 밝은 점은 탄산나트륨 퇴적물이다.', '얼음 채굴 드론들이 하얀 김을 뿜으며 지나간다.', 20, 1, { skim: 'ice' }),
      b('jupiter', '목성', 'gas', '지구 질량의 약 318배. 대적점은 수백 년 넘게 이어진 거대한 폭풍이다.', '수소 대기를 스치며 연료를 채집하는 유조선들이 줄지어 있다.', 20, 1, { skim: 'gas' }),
      b('callisto', '칼리스토 · 자유항', 'moon', '태양계에서 크레이터가 가장 많은 천체 중 하나. 목성 방사선대 바깥에 있어 기지를 짓기에 유리하다.', '얼음 동굴을 파서 만든 무법의 항구. 돈만 있으면 무엇이든 구할 수 있다.', 10, 1, {
        station: { name: '칼리스토 자유항', faction: 'jupiter', economy: 'mining', services: ['market', 'contracts', 'shipyard'], shipyardTier: 2, desc: '목성권 자유항. 뒷골목 정비소가 유명하다.' },
      }),
      b('titan', '타이탄', 'moon', '지구보다 약 1.5배 짙은 질소 대기와 메탄·에탄의 호수와 바다를 가진 토성의 위성.', '주황색 안개 아래로 메탄 비가 내린다. 오래된 탐사선의 잔해가 호숫가에 있다.', 30, 2),
    ],
  },
  {
    id: 'alphacen', name: '알파 센타우리', nameEn: 'Alpha Centauri', ra: 14.66, dec: -60.83, dist: 4.37, spectral: 'G2V + K1V + M5.5V', constellation: '센타우루스자리',
    facts: '태양에서 가장 가까운 항성계. 태양과 닮은 A(G2V)와 B(K1V)가 약 80년 주기로 서로 돌고, 적색왜성 프록시마가 약 1만 3천 AU 바깥에서 둘을 돈다.',
    flare: true,
    bodies: [
      b('proxima_b', '프록시마 b · 첫 개척지', 'rocky', '지구 질량의 약 1.07배 이상, 공전주기 11.2일. 거주가능영역 안에 있지만 프록시마의 강한 플레어에 노출된다.', '거대한 방사선 차폐 돔 아래 밀밭이 펼쳐져 있다. 인류의 첫 외계 개척지.', 40, 1, {
        station: { name: '프록시마 개척지', faction: 'earth', economy: 'agri', services: ['market', 'contracts', 'shipyard'], shipyardTier: 3, desc: '인류 최초의 성간 개척지. 식량이 싸다.' },
      }),
      b('proxima_d', '프록시마 d', 'rocky', '지구 질량의 약 4분의 1, 공전주기 5.1일. 2022년 발견되고 2025년 NIRPS 관측으로 확인되었다.', '별에 너무 가까워 낮쪽 표면이 녹아 있다.', 120, 2),
      b('acen_ab', '알파 센타우리 A b (후보)', 'gas', '2025년 JWST 중적외선 관측에서 포착된 후보 가스 행성. 토성 정도 질량으로 추정되며 A의 거주가능영역을 돈다.', '실제로 있었다. 엷은 고리가 두 개의 태양빛에 반짝인다.', 200, 3, { skim: 'gas' }),
    ],
  },
  {
    id: 'barnard', name: '바너드 별', nameEn: "Barnard's Star", ra: 17.963, dec: 4.69, dist: 5.96, spectral: 'M4V', constellation: '뱀주인자리',
    facts: '하늘에서 가장 빨리 움직이는 별(고유운동 연 10.3초각). 약 100억 년 된 조용한 적색왜성으로, 태양에 가장 가까운 단독성이다.',
    bodies: [
      b('barnard_e', '바너드 e · 채굴기지', 'rocky', '2024~2025년에 확인된 네 행성(b·c·d·e) 중 하나. 모두 지구 질량의 20~30% 정도로 작고, 2~7일 만에 별을 돌아 매우 뜨겁다.', '광석 운반선이 쉴 새 없이 오가는 채굴기지.', 30, 1, {
        station: { name: '바너드 채굴기지', faction: 'mars', economy: 'mining', services: ['market', 'contracts', 'shipyard'], shipyardTier: 2, desc: '화성 상업동맹의 광산. 합금이 싸고 물이 비싸다.' },
      }),
      b('barnard_b', '바너드 b', 'rocky', '2024년 발견. 지구 질량의 약 37%, 공전주기 3.15일.', '용암 바다 위로 금속 구름이 흐른다.', 90, 2),
    ],
  },
  {
    id: 'wolf359', name: '울프 359', nameEn: 'Wolf 359', ra: 10.94, dec: 7.01, dist: 7.86, spectral: 'M6V', constellation: '사자자리', flare: true,
    facts: '가장 어두운 이웃 별 중 하나로 광도가 태양의 0.1%에도 못 미친다. 자주 플레어를 일으킨다. 행성 후보가 보고되었지만 확인되지 않았다.',
    bodies: [
      b('wolf359_b', '울프 359 b (후보)', 'candidate', '2019년 시선속도로 보고된 행성 후보. 별의 활동 신호일 가능성이 있어 확인되지 않았다.', '희미한 붉은 빛 속에 얼어붙은 암석 행성이 있었다.', 160, 2),
    ],
  },
  {
    id: 'lalande', name: '랄랑드 21185', nameEn: 'Lalande 21185', ra: 11.055, dec: 35.97, dist: 8.31, spectral: 'M2V', constellation: '큰곰자리',
    facts: '북쪽 하늘에서 가장 밝은 적색왜성. 공전주기 12.9일의 슈퍼지구 b와 약 8년 주기의 해왕성급 행성 c가 있다.',
    bodies: [
      b('lalande_b', '랄랑드 21185 b', 'superearth', '지구 질량의 약 2.7배, 공전주기 12.9일.', '두꺼운 대기가 별빛을 붉게 물들인다.', 140, 2),
      b('lalande_c', '랄랑드 21185 c', 'ice', '해왕성급 질량의 바깥 행성, 공전주기 약 8년.', '푸른 얼음 거인. 대기 상층에서 수소를 모을 수 있다.', 150, 3, { skim: 'gas' }),
    ],
  },
  {
    id: 'sirius', name: '시리우스', nameEn: 'Sirius', ra: 6.752, dec: -16.72, dist: 8.6, spectral: 'A1V + DA2', constellation: '큰개자리',
    facts: '밤하늘에서 가장 밝은 별. 동반성 시리우스 B는 지구만 한 크기에 태양 질량을 담은 백색왜성이다.',
    bodies: [
      b('sirius_b', '시리우스 B', 'whitedwarf', '지구 크기에 태양 질량의 약 1.02배. 표면 온도 약 25,000K.', '찻숟가락 하나에 몇 톤이 나가는 별. 계기판의 중력 수치가 믿기지 않는다.', 220, 3),
    ],
  },
  {
    id: 'uvceti', name: 'UV 고래 (루이텐 726-8)', nameEn: 'Luyten 726-8', ra: 1.65, dec: -17.95, dist: 8.73, spectral: 'M5.5V + M6V', constellation: '고래자리', flare: true,
    facts: '두 적색왜성의 쌍성. UV 고래자리는 짧은 시간에 밝기가 몇 배로 치솟는 "플레어 별"이라는 분류의 이름이 되었다.',
    bodies: [
      b('uvceti_crow', '소행성 잔해대 · 까마귀 둥지', 'belt', '쌍성 주변에 행성은 알려져 있지 않다.', '버려진 채굴 기지를 차지한 해적들의 소굴. 플레어가 연합 순찰선의 센서를 가려 준다.', 60, 1, {
        skim: 'ice',
        station: { name: '까마귀 둥지', faction: 'pirate', economy: 'frontier', services: ['market', 'contracts', 'shipyard'], shipyardTier: 3, desc: '해적들의 소굴. 무엇이든 팔지만 무엇이든 비싸다.' },
      }),
    ],
  },
  {
    id: 'ross154', name: '로스 154', nameEn: 'Ross 154', ra: 18.83, dec: -23.84, dist: 9.7, spectral: 'M3.5V', constellation: '궁수자리', flare: true,
    facts: '궁수자리 방향의 플레어 적색왜성. 알려진 행성은 없다.',
    bodies: [
      b('ross154_wreck', '제7함대의 무덤', 'belt', '알려진 행성이 없는 별. 주변에는 아무것도 없어야 한다.', '3년 전 사라진 지구연합 제7함대의 잔해가 떠 있다.', 50, 2),
    ],
  },
  {
    id: 'ross248', name: '로스 248', nameEn: 'Ross 248', ra: 23.7, dec: 44.17, dist: 10.3, spectral: 'M6V', constellation: '안드로메다자리',
    facts: '태양 쪽으로 다가오고 있어 약 3만 6천 년 뒤에는 약 3광년까지 접근해 태양에 가장 가까운 별이 된다.',
    bodies: [b('ross248_belt', '바깥 먼지대', 'belt', '알려진 행성은 없다.', '얼음 알갱이 사이에서 혜성의 씨앗들이 천천히 돈다.', 120, 2, { skim: 'ice' })],
  },
  {
    id: 'epseri', name: '에리다누스자리 엡실론', nameEn: 'Epsilon Eridani', ra: 3.548, dec: -9.46, dist: 10.47, spectral: 'K2V', constellation: '에리다누스자리',
    facts: '4억~8억 년 된 젊은 별. 목성급 행성 b(약 7.4년 주기)와 여러 겹의 소행성대·먼지 원반이 있어 젊은 태양계의 모습과 닮았다.',
    bodies: [
      b('epseri_belt', '안쪽 소행성대 · 에리다니 연구소', 'belt', '약 3 AU와 20 AU 부근에 소행성대, 바깥쪽에 먼지 고리가 있다.', '어린 별의 원반을 관측하는 학회 연구소.', 40, 1, {
        skim: 'ice',
        station: { name: '에리다니 연구소', faction: 'mars', economy: 'research', services: ['market', 'academy', 'contracts'], desc: '화성 성간학회의 원정 연구소. 탐사 자료를 산다.' },
      }),
      b('epseri_b', '에리다누스자리 엡실론 b', 'gas', '목성 질량의 약 0.6~0.8배, 공전주기 약 7.4년.', '젊은 가스 행성. 아직 식지 않아 은은하게 빛난다.', 160, 3, { skim: 'gas' }),
    ],
  },
  {
    id: 'lacaille9352', name: '라카유 9352', nameEn: 'Lacaille 9352', ra: 23.1, dec: -35.85, dist: 10.72, spectral: 'M0.5V', constellation: '남쪽물고기자리',
    facts: '고유운동이 매우 큰 적색왜성. 2020년 슈퍼지구 b, c가 보고되었고 c는 거주가능영역 안쪽 가장자리 근처를 돈다.',
    bodies: [
      b('lacaille_b', '라카유 9352 b', 'superearth', '지구 질량의 약 4.2배, 공전주기 3.3일.', '조석 고정된 행성. 낮과 밤의 경계에 좁은 황혼 띠가 있다.', 140, 2),
      b('lacaille_c', '라카유 9352 c', 'superearth', '지구 질량의 약 7.6배, 공전주기 7.6일.', '두꺼운 구름 아래로 바다가 있는지는 아무도 모른다.', 170, 3),
    ],
  },
  {
    id: 'ross128', name: '로스 128', nameEn: 'Ross 128', ra: 11.795, dec: 0.8, dist: 11.0, spectral: 'M4V', constellation: '처녀자리',
    facts: '플레어가 드문 조용한 적색왜성. 지구 질량 약 1.4배의 온화한 행성 b(9.9일 주기)가 있다.',
    bodies: [
      b('ross128_b', '로스 128 b · 끝등불', 'rocky', '지구 질량 약 1.4배 이상, 공전주기 9.9일. 평형온도가 지구와 비슷할 것으로 추정된다.', '알려진 우주의 마지막 불빛. 개척자와 몽상가들이 모이는 전초기지.', 40, 1, {
        station: { name: '끝등불 전초기지', faction: 'earth', economy: 'frontier', services: ['market', 'contracts', 'academy'], desc: '변방의 작은 기지. 주점 "마지막 불빛"이 있다.' },
      }),
    ],
  },
  {
    id: 'procyon', name: '프로키온', nameEn: 'Procyon', ra: 7.655, dec: 5.22, dist: 11.46, spectral: 'F5IV + DQZ', constellation: '작은개자리',
    facts: '밤하늘에서 여덟 번째로 밝은 별. 주계열을 막 벗어나려는 별이고, 동반성 B는 백색왜성이다.',
    bodies: [b('procyon_b', '프로키온 B', 'whitedwarf', '태양 질량의 약 0.6배인 백색왜성. 약 40년 주기로 A를 돈다.', '희미한 탄소 대기의 흔적이 분광기에 잡힌다.', 200, 3)],
  },
  {
    id: '61cyg', name: '백조자리 61', nameEn: '61 Cygni', ra: 21.115, dec: 38.75, dist: 11.4, spectral: 'K5V + K7V', constellation: '백조자리',
    facts: '1838년 베셀이 처음으로 연주시차를 측정해 별까지의 거리를 잰 별. 두 주황색 왜성이 약 680년 주기로 돈다.',
    bodies: [b('61cyg_belt', '쌍성 사이 먼지대', 'belt', '확인된 행성은 없다.', '인류가 처음 거리를 잰 별. 함교에 잠시 숙연한 침묵이 흐른다.', 130, 2, { skim: 'ice' })],
  },
  {
    id: 'groombridge34', name: '그룸브리지 34', nameEn: 'Groombridge 34', ra: 0.305, dec: 44.02, dist: 11.6, spectral: 'M1.5V + M3.5V', constellation: '안드로메다자리',
    facts: '두 적색왜성의 쌍성. A에는 공전주기 11.4일의 슈퍼지구 GJ 15 Ab가 있다.',
    bodies: [b('gj15ab', 'GJ 15 A b', 'superearth', '지구 질량의 약 3배, 공전주기 11.4일.', '두 개의 붉은 해가 뜨는 하늘.', 150, 2)],
  },
  {
    id: 'epsind', name: '인디언자리 엡실론', nameEn: 'Epsilon Indi', ra: 22.055, dec: -56.79, dist: 11.87, spectral: 'K5V + T1 + T6', constellation: '인디언자리',
    facts: '주황색 왜성 A와 갈색왜성 쌍 Ba·Bb로 이루어진 계. 2024년 JWST가 차가운 거대 행성 Ab를 직접 촬영했다.',
    bodies: [
      b('epsind_ab', '인디언자리 엡실론 A b', 'gas', '목성 질량의 약 6배, 온도 약 2°C(275K)의 차가운 거대 행성. 2024년 JWST 중적외선으로 직접 촬영되었다.', '얼음처럼 차가운 거인. 그 궤도 위에 무언가 검은 것이 떠 있다.', 260, 3, { skim: 'gas' }),
      b('epsind_bab', '갈색왜성 Ba·Bb', 'browndwarf', '목성 질량 수십 배의 갈색왜성 두 개가 약 11년 주기로 서로 돈다.', '별이 되지 못한 별들. 적외선으로만 빛난다.', 220, 3),
    ],
  },
  {
    id: 'tauceti', name: '고래자리 타우', nameEn: 'Tau Ceti', ra: 1.734, dec: -15.94, dist: 11.9, spectral: 'G8V', constellation: '고래자리',
    facts: '태양과 비슷하지만 금속 함량이 낮은 별. 태양계보다 약 10배 짙은 먼지 원반이 있고, 행성 후보 e·f·g·h가 보고되었으나 확정되지 않았다.',
    bodies: [
      b('tauceti_disk', '먼지 원반 · 고래자리 자유항', 'belt', '짙은 먼지 원반 때문에 혜성·소행성 충돌이 잦을 것으로 추정된다.', '먼지 원반에 숨은 자유항. 연합 감시가 닿지 않는 곳.', 40, 1, {
        skim: 'ice',
        station: { name: '고래자리 자유항', faction: 'jupiter', economy: 'frontier', services: ['market', 'contracts', 'shipyard'], shipyardTier: 4, desc: '변방의 자유항. 연합에선 팔지 않는 엔진도 판다.' },
      }),
      b('tauceti_e', '고래자리 타우 e (후보)', 'candidate', '거주가능영역 안쪽 가장자리의 후보 행성. 시선속도 신호가 약해 확정되지 않았다.', '있었다. 뜨거운 사막 행성이지만 극지방에 얼음이 있다.', 220, 3),
    ],
  },
  {
    id: 'gj1061', name: 'GJ 1061', nameEn: 'GJ 1061', ra: 3.597, dec: -44.51, dist: 12.0, spectral: 'M5.5V', constellation: '시계자리',
    facts: '2019~2020년 세 행성 b·c·d가 발견되었고, c와 d는 거주가능영역 안에 있다.',
    bodies: [
      b('gj1061_c', 'GJ 1061 c', 'rocky', '지구 질량의 약 1.7배, 공전주기 6.7일. 거주가능영역 안.', '바위 사이로 얕은 물웅덩이가 반짝인다.', 180, 2),
      b('gj1061_d', 'GJ 1061 d', 'rocky', '지구 질량의 약 1.6배, 공전주기 13일. 거주가능영역 바깥쪽.', '얼음으로 덮인 평원. 얼음 밑에 바다가 있을지 모른다.', 180, 2),
    ],
  },
  {
    id: 'yzceti', name: 'YZ 고래', nameEn: 'YZ Ceti', ra: 1.205, dec: -16.99, dist: 12.1, spectral: 'M4.5V', constellation: '고래자리',
    facts: '행성 b·c·d를 거느린 적색왜성. 2023년 별과 행성 b의 자기장 상호작용으로 보이는 반복 전파 신호가 관측되었다.',
    bodies: [
      b('yzceti_b', 'YZ 고래 b', 'rocky', '지구 질량의 약 0.7배, 공전주기 2일. 별의 자기장을 휘저어 오로라와 전파를 만드는 것으로 보인다.', '전파 수신기가 쉬지 않고 울린다. 규칙적인, 너무나 규칙적인 펄스.', 200, 2),
      b('yzceti_d', 'YZ 고래 d', 'rocky', '지구 질량 약 1.1배, 공전주기 4.7일.', '검은 현무암 평원 위로 오로라가 춤춘다.', 150, 2),
    ],
  },
  {
    id: 'luyten', name: '루이텐 별', nameEn: "Luyten's Star", ra: 7.455, dec: 5.23, dist: 12.35, spectral: 'M3.5V', constellation: '작은개자리',
    facts: '프로키온에서 약 1.1광년 떨어진 적색왜성. 거주가능영역의 슈퍼지구 b가 있고, 2017년 인류가 이 행성을 향해 음악 메시지("Sónar Calling GJ 273b")를 보냈다.',
    bodies: [
      b('luyten_b', '루이텐 b (GJ 273 b)', 'superearth', '지구 질량의 약 2.9배, 공전주기 18.6일. 거주가능영역 안.', '2017년의 메시지가 도착한 곳. 궤도에 낯익은 부표가 떠 있다.', 180, 2),
    ],
  },
  {
    id: 'teegarden', name: '티가든 별', nameEn: "Teegarden's Star", ra: 2.887, dec: 16.88, dist: 12.5, spectral: 'M7V', constellation: '양자리',
    facts: '2003년에야 발견된 아주 어두운 별. 지구와 질량이 비슷한 b, c, 그리고 2024년 d가 보고되었다. b는 지구 유사도가 가장 높은 행성 중 하나로 꼽힌다.',
    bodies: [
      b('teegarden_b', '티가든 b', 'rocky', '지구 질량의 약 1.05배, 공전주기 4.9일. 거주가능영역 안.', '바다가 있었다. 해변의 모래가 붉은 별빛에 검붉게 빛난다.', 240, 3),
      b('teegarden_c', '티가든 c', 'rocky', '지구 질량의 약 1.1배, 공전주기 11.4일. 거주가능영역 바깥쪽.', '얼어붙은 쌍둥이. 빙하가 적도까지 내려와 있다.', 160, 2),
    ],
  },
  {
    id: 'kapteyn', name: '캅테인 별', nameEn: "Kapteyn's Star", ra: 5.193, dec: -45.02, dist: 12.83, spectral: 'M1.5VI', constellation: '화가자리',
    facts: '은하 헤일로에서 온 약 110억 년 된 별로, 은하를 거꾸로 도는 궤도를 갖는다. 2014년 보고된 행성 b, c는 이후 별의 활동 신호라는 반론이 나왔다.',
    bodies: [
      b('kapteyn_b', '캅테인 b (논란)', 'candidate', '2014년 보고된 슈퍼지구. 이후 별의 자전 신호일 수 있다는 분석이 나와 존재가 논란 중이다.', '있었다. 그리고 행성 전체가 투명한 결정으로 덮여 있다.', 260, 3),
    ],
  },
  {
    id: 'wolf1061', name: '울프 1061', nameEn: 'Wolf 1061', ra: 16.506, dec: -12.66, dist: 14.0, spectral: 'M3V', constellation: '뱀주인자리',
    facts: '세 행성을 가진 적색왜성. 행성 c는 거주가능영역 안쪽 가장자리를 도는 슈퍼지구다.',
    bodies: [b('wolf1061_c', '울프 1061 c', 'superearth', '지구 질량의 약 3.4배, 공전주기 17.9일.', '뜨겁고 습한 대기. 온실 효과가 폭주하는 중인지도 모른다. 그 아래 깊은 동굴에 누마 씨족의 도시들이 있다.', 180, 2, {
      station: { name: '깊은 우물 항', faction: 'numa', economy: 'mining', services: ['market', 'shipyard', 'contracts'], shipyardTier: 3, desc: '누마 씨족 연합의 수도. 1.5G의 행성 지각 아래 수십 킬로미터를 파 내려간 동굴 도시와 궤도 승강기 끝의 항구.' },
    })],
  },
  {
    id: 'gj876', name: '글리제 876', nameEn: 'Gliese 876', ra: 22.888, dec: -14.26, dist: 15.2, spectral: 'M4V', constellation: '물병자리',
    facts: '네 행성 중 세 개가 1:2:4 라플라스 공명으로 묶여 있다. 적색왜성 주위에서 처음 발견된 행성들 중 하나가 여기 있다.',
    bodies: [
      b('gj876_b', '글리제 876 b', 'gas', '목성 질량의 약 2.3배, 공전주기 61일. 바깥쪽 c와 공명한다.', '세 행성이 정확한 박자로 줄지어 도는 모습이 시계 같다.', 200, 3, { skim: 'gas' }),
    ],
  },
  {
    id: 'altair', name: '알타이르', nameEn: 'Altair', ra: 19.846, dec: 8.87, dist: 16.7, spectral: 'A7V', constellation: '독수리자리',
    facts: '약 9시간 만에 한 바퀴 도는 빠른 자전 때문에 적도가 부풀어 오른 타원형 별. 간섭계로 표면이 촬영되었다. 우리에겐 견우성이다.',
    bodies: [b('altair_belt', '알타이르 주변 공간', 'belt', '알려진 행성은 없다.', '찌그러진 별. 극지방이 적도보다 훨씬 밝게 빛난다.', 200, 2)],
  },
  {
    id: 'gj581', name: '글리제 581', nameEn: 'Gliese 581', ra: 15.326, dec: -7.72, dist: 20.5, spectral: 'M3V', constellation: '천칭자리',
    facts: '행성 b, c, e가 확인되었다. 한때 거주 가능 행성으로 유명했던 d와 g는 별의 활동이 만든 가짜 신호로 밝혀졌다.',
    bodies: [b('gj581_c', '글리제 581 c', 'superearth', '지구 질량의 약 5.5배, 공전주기 12.9일. 거주가능영역보다 안쪽이라 뜨거울 것으로 본다.', '구름 위 온도가 400도를 넘는다.', 220, 2)],
  },
  {
    id: 'gj667', name: '글리제 667', nameEn: 'Gliese 667', ra: 17.31, dec: -34.99, dist: 23.6, spectral: 'K3V + K5V + M1.5V', constellation: '전갈자리',
    facts: '삼중성계. 적색왜성 C 주위에서 거주가능영역의 슈퍼지구 Cc가 발견되었다.',
    bodies: [b('gj667_cc', '글리제 667 Cc', 'superearth', '지구 질량의 약 3.8배, 공전주기 28일. 거주가능영역 안.', '하늘에 해가 셋. 오렌지색 둘과 붉은 하나. 행성을 덮은 바다에서 아르셀인이 태어났다.', 260, 3, {
      station: { name: '세 해의 성소', faction: 'arsel', economy: 'core', services: ['market', 'shipyard', 'academy', 'contracts'], shipyardTier: 3, desc: '아르셀 세 해 성국의 궤도 성소이자 항구. 세 개의 해가 한 줄로 서는 날마다 의회가 열린다. 탐사 자료를 산다.' },
    })],
  },
  {
    id: 'vega', name: '베가', nameEn: 'Vega', ra: 18.615, dec: 38.78, dist: 25.0, spectral: 'A0V', constellation: '거문고자리',
    facts: '별의 밝기를 재는 기준이 되어 온 별이자 직녀성. 매끈하고 넓은 먼지 원반이 있고, 약 1만 2천 년 뒤에는 북극성이 된다.',
    bodies: [b('vega_disk', '베가의 먼지 원반', 'belt', '수백 AU에 걸친 넓고 매끈한 먼지 원반.', '푸르게 타는 별 아래로 먼지의 바다가 끝없이 펼쳐진다.', 280, 3, { skim: 'ice' })],
  },
  {
    id: 'fomalhaut', name: '포말하우트', nameEn: 'Fomalhaut', ra: 22.96, dec: -29.62, dist: 25.1, spectral: 'A3V', constellation: '남쪽물고기자리',
    facts: '거대한 먼지 고리로 유명한 별. 한때 행성으로 여겨진 "포말하우트 b"는 충돌로 생긴 먼지 구름으로 밝혀졌다.',
    bodies: [b('fomalhaut_ring', '포말하우트 고리', 'belt', '약 133~158 AU의 좁고 밝은 먼지·얼음 고리. JWST가 안쪽 고리들도 찾아냈다.', '얼음 고리가 별빛을 받아 거대한 눈동자처럼 빛난다. 그 안쪽 그늘에 실렌의 거주 원통들이 숨어 있다.', 300, 3, {
      skim: 'ice',
      station: { name: '고리 그늘 정거장', faction: 'silen', economy: 'research', services: ['market', 'shipyard', 'academy', 'contracts'], shipyardTier: 3, desc: '대마젤란운에서 건너온 실렌 망명 선단의 정거장. 고리의 얼음 그늘에 숨어 2천 년을 살았다. 탐사 자료를 산다.' },
    })],
  },
  {
    id: 'trappist1', name: '트라피스트-1', nameEn: 'TRAPPIST-1', ra: 23.107, dec: -5.04, dist: 40.7, spectral: 'M8V', constellation: '물병자리',
    facts: '목성보다 조금 큰 초저온 왜성 주위를 지구 크기 행성 일곱 개(b~h)가 돈다. e·f·g는 거주가능영역 안에 있고, 일곱 궤도가 모두 수성 궤도보다 안쪽이다.',
    bodies: [
      b('trappist_e', '트라피스트-1 e', 'rocky', '지구 질량의 약 0.69배, 공전주기 6.1일. 거주가능영역 안.', '하늘 가득 이웃 행성들이 달처럼 떠 있다.', 400, 3),
      b('trappist_ring', '항로의 문', 'belt', '알려진 천체 목록에 없는 구조물.', '별빛을 휘감은 거대한 고리.', 600, 2),
    ],
  },
];

/** The 41 light-year sailing zone, then the deep sky out to the far side of the galaxy (data/galaxy). */
export const SYSTEMS: StarSystem[] = [...LOCAL_SYSTEMS, ...DEEP_SYSTEMS];
export const LOCAL_IDS = new Set(LOCAL_SYSTEMS.map((s) => s.id));
/** Region of a star system: 'local' inside the 41 ly zone. */
export const regionOf = (id: string) => SYSTEM_BY_ID[id].region ?? 'local';

export const SYSTEM_BY_ID: Record<string, StarSystem> = Object.fromEntries(SYSTEMS.map((s) => [s.id, s]));
export const BODY_BY_ID: Record<string, Body> = {};
export const SYSTEM_OF: Record<string, string> = {};
for (const s of SYSTEMS) for (const body of s.bodies) {
  BODY_BY_ID[body.id] = body;
  SYSTEM_OF[body.id] = s.id;
}
export const STATIONS = Object.values(BODY_BY_ID).filter((x) => x.station).map((x) => x.id);

/** Equatorial Cartesian position in light years. */
export function pos(s: StarSystem): [number, number, number] {
  const a = (s.ra * 15 * Math.PI) / 180;
  const d = (s.dec * Math.PI) / 180;
  return [s.dist * Math.cos(d) * Math.cos(a), s.dist * Math.cos(d) * Math.sin(a), s.dist * Math.sin(d)];
}

const P: Record<string, [number, number, number]> = Object.fromEntries(SYSTEMS.map((s) => [s.id, pos(s)]));
export function lightYears(a: string, b2: string): number {
  const p = P[a];
  const q = P[b2];
  return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
}

export const KIND_NAME: Record<Body['kind'], string> = {
  star: '항성', rocky: '암석 행성', superearth: '슈퍼지구', gas: '가스 행성', ice: '얼음 거인', dwarf: '왜소행성', moon: '위성',
  belt: '소행성대·원반', whitedwarf: '백색왜성', browndwarf: '갈색왜성', candidate: '미확인 후보',
  giant: '거성·초거성', nebula: '성운', cluster: '성단', neutron: '중성자별·펄서', blackhole: '블랙홀',
};
