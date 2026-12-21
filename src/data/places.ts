// Special places away from the stations: mining camps, graves, hermits, wrecks, ruins and a market that moves.
// A visit takes hours. Someone may be waiting there (once scenes, played first, highest priority first),
// or a small event happens (repeatable scenes, drawn at random). Some meetings send the captain to meet
// someone else, at a station (dock scenes) or at another place, and come back.
// All people and places here are original fiction; the bodies they sit on are real (data/stars).
import type { Cond, Place, Scene, SceneNode } from '../types';

export const PLACES: Place[] = [
  {
    id: 'ceres_cave', body: 'ceres', name: '얼음 노래 동굴', kind: '광부 마을', icon: '❄', hours: 5,
    desc: '세레스 북극 크레이터 아래, 얼음을 파 들어간 옛 광부 마을. 얼음 파업 때 광부들이 노래로 버틴 곳이다.',
    quiet: ['굴착기 소리만 얼음 벽을 타고 울린다. 광부들은 교대 중이다.', '동굴 입구에 걸린 낡은 종이 저 혼자 흔들린다. 누군가 얼음 노래 첫 소절을 흥얼거리다 멈춘다.'],
  },
  {
    id: 'titan_lodge', body: 'titan', name: '크라켄 해 호숫가 산장', kind: '은퇴 탐험가', icon: '⛺', hours: 6,
    desc: '타이탄 최대의 메탄 바다 크라켄 해 기슭에 홀로 선 산장. 주황 안개 너머로 메탄 비가 내린다.',
    quiet: ['산장 문에 "낚시 중. 스튜는 데워 먹을 것"이라는 쪽지가 붙어 있다.', '메탄 파도가 느릿느릿 기슭을 핥는다. 지구 바다보다 일곱 배는 느린 파도다.'],
  },
  {
    id: 'proxima_dusk', body: 'proxima_d', name: '황혼띠 묘지', kind: '개척자 묘역', icon: '🕯', hours: 6,
    desc: '낮과 밤의 경계, 늘 해가 지는 좁은 띠에 약속호 사람들이 잠든 묘지가 있다. 무덤마다 빈 잔이 놓여 있다.',
    quiet: ['끝나지 않는 노을 아래 빈 잔들이 붉게 빛난다.', '묘지기의 오두막에 불이 꺼져 있다. 순례길을 돌고 있는 모양이다.'],
  },
  {
    id: 'lalande_hermit', body: 'lalande_c', name: '침묵의 관측 오두막', kind: '은둔자', icon: '🔭', hours: 8,
    desc: '랄랑드 21185 c의 얼음 평원에 박힌 오두막과 낡은 전파 접시. 말하지 않기로 맹세한 정적회 수도자가 하늘을 듣고 있다.',
    quiet: ['성에 낀 창문에 손가락으로 쓴 글씨가 남아 있다. "듣는 중. 대답하지 말 것."', '전파 접시가 천천히 방향을 바꾼다. 오두막 안에서는 아무 소리도 나지 않는다.'],
  },
  {
    id: 'sirius_post', body: 'sirius_b', name: '잿불 감시초소', kind: '연합 초소', icon: '📡', hours: 4,
    desc: '시리우스 B를 도는 지구연합의 외딴 감시초소. 백색왜성의 엑스선을 막느라 창문이 하나도 없다.',
    quiet: ['초소 무전기에서 정해진 시각의 점호 신호만 흘러나온다.', '외벽 계측기가 백색왜성의 빛을 묵묵히 센다.'],
  },
  {
    id: 'ross248_moor', body: 'ross248_belt', name: '느린 매듭 정박지', kind: '방랑 선단', icon: '⚓', hours: 6,
    desc: '방랑 선단 「물결」이 배들을 밧줄로 서로 묶어 쉬어 가는 곳. 마흔 척이 엮인 떠다니는 마을이다.',
    quiet: ['배와 배 사이 밧줄 다리로 아이들이 뛰어다닌다.', '선단은 이번 주 내내 밧줄을 손질하고 있다. 매듭 하나하나에 이름이 있다고 한다.'],
  },
  {
    id: 'cyg_yard', body: '61cyg_belt', name: '쌍성 폐선 묘지', kind: '고철 처리장', icon: '⚙', hours: 8,
    desc: '두 주황 별 사이 먼지대에 수백 척의 폐선이 떠 있다. 느린 배 시대의 예인선부터 전쟁의 잔해까지 모두 이곳으로 흘러왔다.',
    quiet: ['쓸 만한 건 이미 누가 다 뜯어 갔다. 오늘은 빈손이다.', '폐선들 사이로 절단기 불빛이 깜박인다. 다른 고철꾼들이다.'],
  },
  {
    id: 'wolf_buoy', body: 'wolf359_b', name: '경계 전쟁 위령 부표', kind: '전쟁 기념비', icon: '🎗', hours: 4,
    desc: '2318년 울프 359 전투에서 스러진 이들을 기리는 부표. 양쪽 진영의 이름이 함께 새겨져 있고, 맨 아래 줄에는 아르셀 문자도 있다.',
    quiet: ['부표가 정해진 박자로 짧은 신호를 보낸다. 전사자 한 사람마다 한 번씩.', '누군가 부표에 새 꽃 홀로그램을 걸어 두고 갔다.'],
  },
  {
    id: 'lacaille_spire', body: 'lacaille_c', name: '유리 첨탑 발굴지', kind: '여울인 유적', icon: '◆', hours: 8,
    desc: '라카유 9352 c의 바위 평원에 솟은 반투명 첨탑. 화성 성간학회 발굴단이 천막을 치고 여울인의 흔적을 캐고 있다.',
    quiet: ['발굴단은 모래 폭풍을 피해 천막에 들어가 있다. 첨탑만 낮게 웅웅거린다.', '측량용 깃발이 줄지어 꽂혀 있다. 오늘은 새로 나온 것이 없다.'],
  },
  {
    id: 'altair_bazaar', body: 'altair_belt', name: '유령 시장', kind: '암시장', icon: '☾', hours: 6,
    desc: '알타이르 주변을 떠도는 암시장. 화물선 스무 척이 엮여 한 주씩만 열리고, 다음에는 다른 곳에 나타난다.',
    cond: { flag: 'pl_bazaar_rumor' },
    quiet: ['오늘은 장이 서지 않았다. 빈 화물선들만 등불을 끈 채 떠 있다.', '가면을 쓴 문지기가 고개를 젓는다. "다음 주에 오시오. 장소는 다를 거요."'],
  },
  // ── peoples who have not learned to jump: watched from orbit only (Barnard treaty, article 9)
  {
    id: 'gj1061_fire', body: 'gj1061_c', name: '경계띠의 불 피우는 사람들', kind: '석기 문명', icon: '◎', hours: 10,
    desc: '해가 하늘 한자리에 멈춰 있는 행성. 낮과 밤 사이 좁은 띠를 따라 돌도끼와 불을 쓰는 사람들이 산다. 그들에게 해는 결코 지지 않는 신이다.',
    observe: { level: '석기 시대' },
    quiet: ['궤도에서 내려다본 경계띠에 모닥불 수백 개가 점점이 이어져 있다. 오늘은 아무 일도 없다.', '플레어가 지나간 뒤, 사람들이 동굴에서 나와 해를 향해 엎드린다.'],
  },
  {
    id: 'toi700_towers', body: 'toi700_d', name: '하늘 탑의 도시들', kind: '청동기 문명', icon: '◎', hours: 10,
    desc: '한쪽 면만 별을 보는 행성의 노을 띠에 돌로 지은 도시국가 열둘이 있다. 도시마다 하늘을 향해 탑을 쌓는데, 높이를 두고 전쟁을 한다.',
    observe: { level: '청동기 시대' },
    quiet: ['탑 꼭대기에서 불꽃 신호가 오간다. 도시들 사이의 오래된 언어다.', '관측 드론이 시장을 내려다본다. 구리 주화와 소금이 오간다.'],
  },
  {
    id: 'k218_song', body: 'k218_b', name: '깊은 바다의 합창', kind: '도구 이전 지성', icon: '◎', hours: 12,
    desc: '두꺼운 수소 대기 아래 끝없는 바다. 2025년 지구의 망원경이 이 바다에서 생명의 냄새를 맡았다. 실제로 그 아래에는 노래로 생각하는 거대한 무리가 있었다.',
    observe: { level: '도구 이전' },
    quiet: ['수중 청음기에 느린 노래가 잡힌다. 한 소절이 몇 시간씩 이어진다.', '오늘 바다는 조용하다. 무리가 더 깊은 곳으로 내려간 모양이다.'],
  },
  {
    id: 'k186_radio', body: 'kepler186_f', name: '첫 전파의 행성', kind: '산업 문명', icon: '◎', hours: 10,
    desc: '붉은 저녁 같은 한낮의 행성. 증기와 철도의 시대를 지나 막 전파를 발명한 사람들이 산다. 그들의 첫 방송이 이제 막 하늘로 퍼져 나가고 있다.',
    observe: { level: '산업 시대' },
    quiet: ['수신기에 그들의 라디오가 잡힌다. 오늘은 음악 방송이다. 낯설지만 분명히 음악이다.', '궤도 아래 도시의 밤이 지난번보다 밝다. 전깃불이 퍼지고 있다.'],
  },
];

export const PLACE_BY_ID: Record<string, Place> = Object.fromEntries(PLACES.map((p) => [p.id, p]));

/** Open errands that places hand out, shown with the voyage goals ('world' leads). */
export const PLACE_LEADS: { cond: Cond; text: string; at: string }[] = [
  { cond: { flag: 'pl_dorka_ask', notFlag: 'pl_dorka_done' }, text: '도르카의 얼음 노래 녹음을 칼리스토 자유항의 종지기 마고에게 전하자.', at: 'callisto' },
  { cond: { flag: 'pl_dorka_done', notFlag: 'pl_dorka_thanked' }, text: '마고의 답장을 세레스 얼음 노래 동굴의 도르카에게 들려주자.', at: 'ceres' },
  { cond: { flag: 'pl_seva_hello', notFlag: 'pl_yuan_met' }, text: '세바 린드의 안부를 프록시마 d 황혼띠 묘지의 묘지기에게 전하자.', at: 'proxima_d' },
  { cond: { flag: 'pl_yuan_ask', notFlag: 'pl_garden' }, text: '내방사선 종자를 구해 프록시마 d 황혼띠 묘지에 심자. (프록시마 개척지에서 싸다)', at: 'proxima_d' },
  { cond: { flag: 'pl_kerik_notes', notFlag: 'pl_kerik_beat' }, text: '케릭의 기록: 바너드 별에서 같은 박자의 신호를 들어 보자.', at: 'barnard' },
  { cond: { flag: 'pl_kerik_beat', notFlag: 'pl_kerik_thanked' }, text: '바너드에서 들은 것을 랄랑드 21185 c의 은둔자 케릭에게 알려 주자.', at: 'lalande_c' },
  { cond: { flag: 'pl_rea_letter', notFlag: 'pl_rea_done' }, text: '초병 레아 문의 편지를 프록시마 개척지의 동생 레오에게 전하자.', at: 'proxima_b' },
  { cond: { flag: 'pl_rea_done', notFlag: 'pl_rea_thanked' }, text: '레오의 답장을 시리우스 B 잿불 감시초소의 레아에게 가져가자.', at: 'sirius_b' },
  { cond: { flag: 'pl_hamura_ask', notFlag: 'pl_deck_tag' }, text: '퇴역 포수 하무라의 옛 전우 데크를 까마귀 둥지에서 찾아보자.', at: 'uvceti_crow' },
  { cond: { flag: 'pl_deck_tag', notFlag: 'pl_hamura_done' }, text: '데크의 인식표를 울프 359 위령 부표의 하무라에게 전하자.', at: 'wolf359_b' },
  { cond: { flag: 'pl_terren_ask', notFlag: 'pl_spire_read' }, text: '라카유 9352 b를 탐사한 뒤 유리 첨탑 발굴지의 테렌 오두를 다시 찾자.', at: 'lacaille_b' },
  { cond: { flag: 'pl_bazaar_rumor', notFlag: 'pl_bazaar_found' }, text: '고철왕 브론이 말한 유령 시장: 이번 주에는 알타이르 주변 공간에 선다.', at: 'altair_belt' },
];

type Nodes = Record<string, SceneNode>;
/** A once scene at a place: someone to meet, an errand, its end. */
const meet = (id: string, at: string, title: string, nodes: Nodes, cond?: Cond, priority = 60): Scene =>
  ({ id, title, trigger: 'visit', at, cond, priority, start: 'a', nodes });
/** A repeatable small event at a place. */
const ev = (id: string, at: string, title: string, nodes: Nodes, weight = 1, cond?: Cond): Scene =>
  ({ id, title, trigger: 'visit', at, cond, once: false, weight, start: 'a', nodes });
/** Someone the errand leads to, waiting at a station (plays on docking). */
const dockMeet = (id: string, at: string, title: string, nodes: Nodes, cond: Cond): Scene =>
  ({ id, title, trigger: 'dock', at, cond, priority: 55, start: 'a', nodes });

export const PLACE_SCENES: Scene[] = [
  // ───── 얼음 노래 동굴 (Ceres) → 칼리스토의 종지기 마고 → 다시 세레스
  meet('pl_ceres_1', 'ceres_cave', '얼음 노래 동굴', {
    a: { text: '얼음 굴 속은 생각보다 따뜻했다. 녹슨 굴착기들 사이로 낮은 노랫소리가 흘러나온다. 한 소절이 끝나면 다른 목소리가 받고, 그 목소리가 끝나면 또 다른 목소리가 받는다.', next: 'b' },
    b: { speaker: '얼음꾼 도르카', text: '손님이 다 오네. 앉아요, 앉아. 2187년, 우리가 211일 동안 얼음을 캐지 않았을 때 이 노래로 버텼지. 하루에 한 소절씩 새로 지어 불렀어. 211절.', next: 'c' },
    c: { speaker: '얼음꾼 도르카', text: '이제 그걸 끝까지 아는 사람은 나 하나야. 그런데 2절만은 기억이 안 나. 2절을 지은 사람은 칼리스토로 갔거든. 그 집 딸이 지금 부두 평의회 종을 친다지.\n\n부탁 좀 하자. 내 녹음을 그 애한테 전해 줘요. 2절을 기억하면 불러서 보내 달라고.', choices: [
      { text: '녹음 칩을 받는다', effect: { set: ['pl_dorka_ask'], log: '세레스의 얼음꾼 도르카에게서 얼음 노래 녹음을 맡았다.' } },
    ] },
  }),
  dockMeet('pl_dorka_callisto', 'callisto', '얼음 노래의 2절', {
    a: { text: '부두 평의회 종탑. 녹음 칩을 건네자 종지기가 말없이 재생 단추를 누른다. 도르카의 갈라진 목소리가 종탑 안에 퍼진다.', next: 'b' },
    b: { speaker: '종지기 마고', text: '…어머니가 부엌에서 늘 부르던 노래예요. 가사가 있는 줄도 몰랐어요. 2절은, 네, 알아요. "얼음은 기다린다, 우리도 기다린다."', next: 'c' },
    c: { speaker: '종지기 마고', text: '오늘 저녁 종을 칠 때 2절을 함께 녹음할게요. 도르카 할머니한테 꼭 들려주세요. 칼리스토는 빚을 잊지 않아요.', effect: { set: ['pl_dorka_done'], res: { credits: 150 }, rep: { jupiter: 3 }, log: '마고가 얼음 노래 2절을 녹음해 주었다.' } },
  }, { flag: 'pl_dorka_ask' }),
  meet('pl_ceres_2', 'ceres_cave', '211절의 노래', {
    a: { text: '마고의 녹음을 틀자 동굴이 조용해졌다. 종소리 사이로 젊은 목소리가 2절을 부른다. 도르카가 눈을 감고 입술을 달싹인다.', next: 'b' },
    b: { speaker: '얼음꾼 도르카', text: '그래, 그거야. "우리도 기다린다." 그걸 잊고 있었네. 이제 노래가 다 모였어.\n\n받아요. 옛날 우리 굴착선에 달던 얼음 흡입구야. 연료를 퍼 담을 때 쓸모가 있을 거야. 그리고 언제든 와요. 여기선 당신 자리가 있어.', effect: { set: ['pl_dorka_thanked'], res: { fuel: 40 }, fame: 3, rep: { jupiter: 1 }, log: '도르카의 얼음 노래 211절이 다시 모였다.' } },
  }, { flag: 'pl_dorka_done' }),
  ev('pl_ceres_ev_feast', 'ceres_cave', '얼음 맥주 잔치', {
    a: { text: '교대가 끝난 광부들이 얼음 맥주 통을 열었다. 손님에게 빈손으로 보내는 법은 없다며 동결 건조 식량 꾸러미를 안겨 준다.', effect: { res: { food: 6 } } },
  }),
  ev('pl_ceres_ev_collapse', 'ceres_cave', '무너진 갱도', {
    a: { text: '경보가 울린다. 바깥 갱도 하나가 무너져 광부 셋이 갇혔다. 굴착기가 모자란다.', choices: [
      { text: '함께 얼음을 파낸다', next: 'b' },
      { text: '방해가 되지 않게 물러난다' },
    ] },
    b: { text: '여섯 시간 만에 마지막 광부가 기어 나왔다. 얼음투성이가 된 승무원들에게 광부들이 하나씩 어깨를 두드린다.', effect: { fame: 1, rep: { jupiter: 1 } } },
  }, 0.7),

  // ───── 크라켄 해 호숫가 산장 (Titan) → 황혼띠 묘지에 안부
  meet('pl_titan_1', 'titan_lodge', '호숫가의 노탐사가', {
    a: { text: '산장 굴뚝에서 김이 오른다. 문을 열고 나온 사람은 백발의 노인이었다. 손에는 메탄 바다에서 건진 무언가가 든 그물이 들려 있다.', next: 'b' },
    b: { speaker: '노탐사가 세바 린드', text: '손님이라니, 몇 해 만이람. 나는 세바. 도약 엔진이 나오기 전에 느린 배로 태양계 바깥을 재러 다녔지. 이 호수 바닥 지도도 내가 그렸고.', next: 'c' },
    c: { speaker: '노탐사가 세바 린드', text: '요즘 사람들은 별을 지도로만 보더군. 직접 가서 보지 않으면 아무것도 모르는 건데. 그러니 젊은 함장, 이것만 부탁하지.\n\n프록시마 d에 가면 황혼띠 묘지에 들러 줘요. 약속호 묘지기 유안에게, 세바가 아직 살아 있다고. 약속한 차는 언젠가 마시러 간다고.', choices: [
      { text: '안부를 전하겠다고 약속한다', effect: { set: ['pl_seva_hello'], fame: 1, log: '타이탄의 노탐사가 세바 린드에게서 안부 심부름을 맡았다.' } },
    ] },
  }),
  ev('pl_titan_ev_stew', 'titan_lodge', '산장의 스튜', {
    a: { speaker: '노탐사가 세바 린드', text: '마침 잘 왔어요. 스튜를 너무 많이 끓였거든. 남은 건 싸 가요. 배에서 먹는 통조림보다야 낫겠지.', effect: { res: { food: 5 } } },
  }, 1, { done: 'pl_titan_1' }),
  ev('pl_titan_ev_probe', 'titan_lodge', '안개 속의 그물', {
    a: { text: '세바의 그물을 함께 걷어 올렸다. 메탄 바다 밑에 가라앉아 있던 주황빛 유기물 덩어리가 걸려 나온다. 학자들이 톨린이라 부르는 것이다.', effect: { cargo: { tholin: 2 } } },
  }, 0.6, { done: 'pl_titan_1' }),

  // ───── 황혼띠 묘지 (Proxima d)
  meet('pl_proxima_1', 'proxima_dusk', '빈 잔의 묘지', {
    a: { text: '낮 쪽에서 녹은 바위가 식어 굳은 좁은 띠. 해는 지평선에 걸린 채 결코 지지 않는다. 그 붉은 빛 아래 무덤마다 빈 잔이 하나씩 놓여 있다.', next: 'b' },
    b: { speaker: '묘지기 유안', text: '약속호는 2307년에 왔소. 약속보다 한 해 늦게. 오는 길에 백열두 명이 잠들었지. 빈 잔은 그 사람들 몫이오. 언젠가 함께 마시자는 뜻이지.', next: 'c' },
    c: { cond: { flag: 'pl_seva_hello' }, elseNext: 'd', speaker: '묘지기 유안', text: '…세바가? 그 고집쟁이가 아직 살아 있다고? 허, 차 약속을 기억하고 있었군. 오십 년 묵은 약속이오. 고맙소, 함장.', effect: { set: ['pl_yuan_met'], fame: 2, rep: { earth: 1 } }, next: 'd' },
    d: { speaker: '묘지기 유안', text: '부탁이 하나 있소. 묘지 가장자리에 정원을 만들고 싶은데, 이 별 빛에서는 보통 씨앗이 다 타 버려. 내방사선 종자가 있다면 한 꾸러미만 나눠 주시오.', choices: [
      { text: '내방사선 종자 1단위를 건넨다', cond: { cargo: 'seeds' }, lockedHint: '내방사선 종자가 화물칸에 있어야 한다', effect: { cargo: { seeds: -1 } }, next: 'e' },
      { text: '다음에 구해 오겠다', effect: { set: ['pl_yuan_ask'] } },
    ] },
    e: { speaker: '묘지기 유안', text: '이거면 됐소. 노을 아래 첫 꽃이 피면 약속호 사람들도 좋아할 거요. 당신 이름도 정원 비석에 새겨 두지.', effect: { set: ['pl_garden'], fame: 3, rep: { earth: 2 }, log: '프록시마 d 황혼띠 묘지에 정원을 심었다.' } },
  }),
  meet('pl_proxima_2', 'proxima_dusk', '노을 정원', {
    a: { speaker: '묘지기 유안', text: '정말 구해 왔구려. 자, 같이 심읍시다. 빈 잔 옆에 한 줄씩.', next: 'b' },
    b: { text: '바위 틈에 씨앗을 한 알씩 묻었다. 유안이 무덤마다 놓인 빈 잔에 물을 조금씩 따른다. 처음으로 잔이 비어 있지 않다.', effect: { cargo: { seeds: -1 }, set: ['pl_garden'], fame: 3, rep: { earth: 2 }, log: '프록시마 d 황혼띠 묘지에 정원을 심었다.' } },
  }, { flag: 'pl_yuan_ask', notFlag: 'pl_garden', cargo: 'seeds' }),
  meet('pl_proxima_hello', 'proxima_dusk', '오십 년 묵은 약속', {
    a: { speaker: '묘지기 유안', text: '…세바가? 그 고집쟁이가 아직 살아 있다고? 허, 차 약속을 기억하고 있었군. 오십 년 묵은 약속이오. 고맙소, 함장.', effect: { set: ['pl_yuan_met'], fame: 2, rep: { earth: 1 } } },
  }, { flag: 'pl_seva_hello', notFlag: 'pl_yuan_met', done: 'pl_proxima_1' }),
  ev('pl_proxima_ev_cup', 'proxima_dusk', '빈 잔 하나', {
    a: { text: '유안이 빈 잔 하나를 내민다. 이곳에 들른 사람은 잔 하나를 무덤에 놓고 간다고 한다. 승무원들이 돌아가며 이름 모를 무덤 앞에 잔을 내려놓았다.', effect: { log: '황혼띠 묘지에 빈 잔을 놓고 왔다.' } },
  }),
  ev('pl_proxima_ev_flare', 'proxima_dusk', '프록시마의 플레어', {
    a: { text: '프록시마가 갑자기 밝아졌다. 플레어다. 묘지의 대피호로 뛰어들었지만 함선은 바깥에 세워 둔 채였다.', effect: { res: { hull: -3 } } },
  }, 0.5),

  // ───── 침묵의 관측 오두막 (Lalande 21185 c) → 바너드의 박자 → 다시 오두막
  meet('pl_lalande_1', 'lalande_hermit', '말하지 않는 사람', {
    a: { text: '오두막 문은 열려 있었다. 안에는 회색 옷의 남자가 헤드폰을 쓰고 앉아 있다. 그는 고개를 끄덕여 인사하고는 성에 낀 창문에 손가락으로 글씨를 쓴다.', next: 'b' },
    b: { speaker: '은둔자 케릭', text: '(창문의 글씨) 정적회. 말하지 않는다. 대답하지 않는다. 다만 듣는다.\n\n(새 글씨) 30년 들었다. 대부분은 별의 숨소리. 그런데 하나가 박자가 맞지 않는다.', next: 'c' },
    c: { speaker: '은둔자 케릭', text: '(그가 낡은 기록지를 내민다) 바너드 별 쪽. 네 박자 쉬고 두 박자. 별은 그렇게 숨 쉬지 않는다.\n\n(마지막 글씨) 가서 들어라. 대답은 하지 말고.', choices: [
      { text: '기록지를 받아 든다', effect: { set: ['pl_kerik_notes'], log: '랄랑드의 은둔자 케릭에게서 바너드 쪽 신호 기록을 받았다.' } },
    ] },
  }),
  {
    id: 'pl_kerik_barnard', title: '네 박자 쉬고 두 박자', trigger: 'arrive', at: 'barnard', cond: { flag: 'pl_kerik_notes' }, priority: 40, start: 'a',
    nodes: {
      a: { text: '케릭의 기록지대로 수신기를 맞췄다. 잡음 속에서 박자가 들린다. 네 박자 쉬고, 두 박자. 다시 네 박자 쉬고, 두 박자.\n\n신호를 따라가 보니 바너드 b의 그림자에 손바닥만 한 구조 부표가 떠 있다. 경계 전쟁 때의 화성 함대 표식이다. 배터리가 거의 다 닳아 있다.', choices: [
        { text: '부표를 건져 화성 쪽에 알린다', effect: { set: ['pl_kerik_beat'], rep: { mars: 2 }, fame: 2, log: '바너드에서 경계 전쟁 때의 구조 부표를 찾았다.' }, next: 'b' },
        { text: '그대로 두고 기록만 남긴다', effect: { set: ['pl_kerik_beat'], fame: 1 }, next: 'c' },
      ] },
      b: { text: '아레스 항에서 답신이 왔다. 2319년에 실종된 구조정의 부표라고 한다. 유족에게 마지막 위치를 알릴 수 있게 되었다며 고맙다는 말이 붙어 있다.' },
      c: { text: '부표는 계속 박자를 센다. 누군가 언젠가 대답할 때까지.' },
    },
  },
  meet('pl_lalande_2', 'lalande_hermit', '대답', {
    a: { text: '바너드에서 들은 것을 케릭에게 이야기했다. 그는 오래 창밖을 보다가, 처음으로 입을 열었다. 목소리가 갈라져 있다.', next: 'b' },
    b: { speaker: '은둔자 케릭', text: '…그렇군. 노래가 아니라, 사람이었군.\n\n30년 동안 대답하지 않는 법만 익혔소. 그런데 사람이 부를 때는 대답해야 하는 거였소. 고맙소, 함장. 이건 내 들은 것 전부요.', effect: { set: ['pl_kerik_thanked'], fame: 3, res: { credits: 180 }, log: '케릭이 30년 만에 입을 열었다.' } },
  }, { flag: 'pl_kerik_beat' }),
  ev('pl_lalande_ev_listen', 'lalande_hermit', '함께 듣기', {
    a: { text: '케릭이 헤드폰 하나를 내민다. 한 시간 동안 함께 말없이 별의 숨소리를 들었다. 오랜 항해에 지친 마음이 조금 가라앉는다.' },
  }, 1, { done: 'pl_lalande_1' }),

  // ───── 잿불 감시초소 (Sirius B) → 프록시마의 동생 레오 → 다시 초소
  meet('pl_sirius_1', 'sirius_post', '이백 일째의 초병', {
    a: { text: '도킹하자마자 해치가 열리고 앳된 초병이 튀어나왔다. 경례를 하다 말고 웃음을 터뜨린다.', next: 'b' },
    b: { speaker: '초병 레아 문', text: '죄송해요! 사람 얼굴을 본 게 이백 일 만이라서요. 교대선이 석 달째 안 와요. 본부는 "곧"이라고만 하고. 보급도 아껴 먹는 중이에요.', choices: [
      { text: '식량 20을 나눠 준다', cond: { min: { food: 25 } }, lockedHint: '식량이 25 이상 있어야 한다', effect: { res: { food: -20 }, rep: { earth: 3 }, fame: 1 }, next: 'c' },
      { text: '나눌 만큼 여유가 없다', next: 'c' },
    ] },
    c: { speaker: '초병 레아 문', text: '저, 하나만 부탁해도 될까요? 프록시마 개척지 정비창에 동생 레오가 있어요. 여기선 개인 통신이 막혀서요. 이 편지 좀… 누나는 잘 있다고요.', choices: [
      { text: '편지를 맡는다', effect: { set: ['pl_rea_letter'], log: '시리우스의 초병 레아 문에게서 편지를 맡았다.' } },
    ] },
  }),
  dockMeet('pl_rea_proxima', 'proxima_b', '누나의 편지', {
    a: { text: '정비창 구석에서 기름투성이 청년이 편지를 받아 들었다. 첫 줄을 읽자마자 주저앉는다.', next: 'b' },
    b: { speaker: '개척지 정비공 레오', text: '누나가 시리우스에? 석 달 동안 연락이 없어서 저는… 감사합니다, 정말로. 답장을 써 드릴게요. 그리고 이건 제 월급이에요. 거절하지 마세요.\n\n아, 그리고 교대선 얘기는 개척지 의원님께 직접 따지러 갈 거예요.', effect: { set: ['pl_rea_done'], res: { credits: 120 }, rep: { earth: 1 }, log: '레오에게 누나의 편지를 전했다.' } },
  }, { flag: 'pl_rea_letter' }),
  meet('pl_sirius_2', 'sirius_post', '교대선', {
    a: { text: '초소 옆에 새 교대선이 붙어 있다. 레아가 짐 가방을 메고 해치 앞에 서 있다가 손을 흔든다.', next: 'b' },
    b: { speaker: '초병 레아 문', text: '레오가 개척지 의회를 한바탕 뒤집어 놨대요! 덕분에 교대선이 바로 왔어요. 이제 집에 가요.\n\n이거 받으세요. 초소 순찰표 사본이에요. 어느 항로가 언제 조용한지 다 적혀 있어요. 원래는 기밀인데… 못 본 걸로 해 주세요.', effect: { set: ['pl_rea_thanked'], fame: 2, rep: { earth: 2 }, res: { credits: 100 }, log: '레아 문이 집으로 돌아갔다.' } },
  }, { flag: 'pl_rea_done' }),
  ev('pl_sirius_ev_xray', 'sirius_post', '엑스선 경보', {
    a: { text: '백색왜성 쪽에서 엑스선이 치솟았다. 초소 차폐막 뒤로 함선을 붙였지만 바깥 장갑이 조금 그을렸다.', effect: { res: { hull: -2 } } },
  }, 0.6),

  // ───── 느린 매듭 정박지 (Ross 248)
  meet('pl_ross248_1', 'ross248_moor', '밧줄 마을의 식탁', {
    a: { text: '마흔 척의 배가 밧줄로 엮여 하나의 마을이 되어 있다. 밧줄 다리를 건너자 커다란 냄비가 끓는 갑판이 나온다.', next: 'b' },
    b: { speaker: '선단 요리사 토마', text: '어서 와요, 묶인 배 손님! 「물결」에선 처음 온 사람에게 밥부터 먹여요. 밧줄의 서약이 그래요. 묶인 동안은 한 식구.\n\n배부르게 먹고, 남은 건 싸 가요. 길은 멀잖아요.', effect: { res: { food: 10 }, rep: { nomad: 2 }, log: '방랑 선단 「물결」의 정박지에서 한 끼를 얻어먹었다.' } },
  }),
  ev('pl_ross248_ev_barter', 'ross248_moor', '물물교환 갑판', {
    a: { text: '선단 사람들이 갑판에 좌판을 펼쳤다. 직접 기른 버섯과 말린 조류 덩어리가 산처럼 쌓여 있다.', choices: [
      { text: '60 크레딧으로 식량 25를 산다', cond: { min: { credits: 60 } }, lockedHint: '60 크레딧이 필요하다', effect: { res: { credits: -60, food: 25 } } },
      { text: '구경만 한다' },
    ] },
  }, 1, { done: 'pl_ross248_1' }),
  ev('pl_ross248_ev_knot', 'ross248_moor', '매듭 시합', {
    a: { text: '밧줄 매듭 시합이 열렸다. 선단 아이에게 졌지만 구경꾼들은 낯선 함장의 매듭이 제법이라며 박수를 쳤다.', effect: { fame: 1, rep: { nomad: 1 } } },
  }, 0.8, { done: 'pl_ross248_1' }),

  // ───── 쌍성 폐선 묘지 (61 Cygni) → 유령 시장 소문
  meet('pl_61cyg_1', 'cyg_yard', '고철왕', {
    a: { text: '폐선 하나를 통째로 개조한 작업장. 용접 불꽃 사이에서 한쪽 팔이 기계인 거구가 고개를 든다.', next: 'b' },
    b: { speaker: '고철왕 브론', text: '구경 왔나, 주우러 왔나? 어느 쪽이든 좋아. 여긴 아무 배나 묶을 수 있고, 아무 고철이나 뜯을 수 있어. 대신 덫에 걸려도 내 탓은 아니야.', next: 'c' },
    c: { speaker: '고철왕 브론', text: '좋은 물건을 원하면 유령 시장에 가 봐. 한 주씩만 서고 매번 자리를 옮기는 장이야. 이번엔 알타이르 근처라더군. 내 이름을 대면 문은 열어 줄 거야.', effect: { set: ['pl_bazaar_rumor'], log: '고철왕 브론에게서 유령 시장 이야기를 들었다.' } },
  }),
  ev('pl_61cyg_ev_salvage', 'cyg_yard', '쓸 만한 고철', {
    a: { text: '느린 배 시대 예인선의 기관실에서 아직 쓸 만한 초전도 코일을 뜯어냈다. 브론이 값을 쳐 준다.', effect: { res: { credits: 90 } } },
  }, 1.2),
  ev('pl_61cyg_ev_trap', 'cyg_yard', '폐선 속의 매복', {
    a: { text: '화물칸 문을 여는 순간 조명이 켜졌다. 먼저 와 있던 고철 약탈단이다. "우리 구역이야. 가진 거 다 내놔."', choices: [
      { text: '맞서 싸운다', battle: 'scavengers', next: 'win', lose: 'lose' },
      { text: '50 크레딧을 던져 주고 물러난다', cond: { min: { credits: 50 } }, lockedHint: '50 크레딧이 필요하다', effect: { res: { credits: -50 } } },
    ] },
    win: { text: '약탈단이 달아나며 그동안 모은 고철을 버리고 갔다.', effect: { res: { credits: 140 } } },
    lose: { text: '간신히 빠져나왔다. 함선에 긁힌 자국이 남았다.', effect: { res: { hull: -5 } } },
  }, 0.6),
  ev('pl_61cyg_ev_relic', 'cyg_yard', '이상한 유리 조각', {
    a: { text: '이름 없는 폐선의 금고 안에 손바닥만 한 유리 조각이 있다. 빛에 비추면 안쪽에서 무늬가 천천히 흐른다. 고대 유물이다.', effect: { cargo: { relic: 1 } } },
  }, 0.25),

  // ───── 경계 전쟁 위령 부표 (Wolf 359) → 까마귀 둥지의 데크 → 다시 부표
  meet('pl_wolf_1', 'wolf_buoy', '부표 곁의 노병', {
    a: { text: '부표 옆에 낡은 개인선 한 척이 묶여 있다. 선실에서 나온 노인이 부표에 새겨진 이름 하나를 장갑 낀 손으로 닦는다.', next: 'b' },
    b: { speaker: '퇴역 포수 하무라', text: '2318년, 여기서 싸웠소. 지구 쪽 포수였지. 아르셀 배들이 나타났을 때 다들 세상이 끝나는 줄 알았소. 그날 내 옆 포좌에 데크라는 녀석이 있었는데.', next: 'c' },
    c: { speaker: '퇴역 포수 하무라', text: '녀석은 전투가 끝나고 탈영했소. 까마귀단이 됐다는 소문을 들었지. 나는 녀석을 탓하지 않소. 그날은 다들 미쳐 있었으니까.\n\n까마귀 둥지에 간다면 데크를 찾아봐 주시오. 하무라가 아직 기다린다고만 전해 주면 되오.', choices: [
      { text: '찾아보겠다고 한다', effect: { set: ['pl_hamura_ask'], log: '울프 359의 노병 하무라에게서 옛 전우 데크를 찾아 달라는 부탁을 받았다.' } },
    ] },
  }),
  dockMeet('pl_deck_crow', 'uvceti_crow', '까마귀단의 늙은 포수', {
    a: { text: '까마귀 둥지 뒷골목, 포탑 정비소. 하무라라는 이름을 꺼내자 정비공들 사이에서 한 노인이 렌치를 내려놓는다.', next: 'b' },
    b: { speaker: '까마귀단 포수 데크', text: '하무라가… 아직 살아 있다고? 그 바보가 아직도 부표에 간다고?\n\n나는 못 가오. 탈영병이 위령 부표 앞에 설 수는 없지. 대신 이걸 가져가시오. 그날 떨어뜨린 내 인식표요. 하무라가 갖고 있는 게 맞겠지.', effect: { set: ['pl_deck_tag'], rep: { pirate: 1 }, log: '까마귀 둥지에서 데크의 인식표를 받았다.' } },
  }, { flag: 'pl_hamura_ask' }),
  meet('pl_wolf_2', 'wolf_buoy', '두 개의 이름', {
    a: { text: '인식표를 받은 하무라는 한참 말이 없었다. 그러다 부표 아래쪽 빈자리에 인식표를 묶는다. 전사자 명단이 아닌, 살아남은 사람의 자리다.', next: 'b' },
    b: { speaker: '퇴역 포수 하무라', text: '녀석도 그날 죽은 거나 마찬가지였소. 이제야 돌아왔군.\n\n고맙소, 함장. 이 부표에 당신 배 이름도 남겨 두지. 전쟁을 끝낸 사람들 줄에.', effect: { set: ['pl_hamura_done'], fame: 3, rep: { earth: 1, pirate: 1 }, log: '하무라와 데크의 이름이 위령 부표에 함께 남았다.' } },
  }, { flag: 'pl_deck_tag' }),
  ev('pl_wolf_ev_rite', 'wolf_buoy', '위령 신호', {
    a: { text: '부표가 정해진 시각이 되자 짧은 신호를 하나씩 보내기 시작한다. 승무원들이 모두 함교에 나와 신호가 끝날 때까지 말없이 서 있었다.', effect: { log: '울프 359 위령 부표에서 묵념했다.' } },
  }),

  // ───── 유리 첨탑 발굴지 (Lacaille 9352 c)
  meet('pl_lacaille_1', 'lacaille_spire', '첨탑의 발굴단장', {
    a: { text: '천막 사이로 반투명한 첨탑이 솟아 있다. 가까이 가자 발밑에서 낮은 웅웅거림이 올라온다. 먼지투성이 작업복의 학자가 손을 흔든다.', next: 'b' },
    b: { speaker: '발굴단장 테렌 오두', text: '화성 성간학회 발굴단의 테렌 오두입니다. 이 첨탑은 여울인이 세운 겁니다. 안쪽 유리에 글자가 있는데, 특정 각도에서만 보여요.', next: 'c' },
    c: { speaker: '발굴단장 테렌 오두', text: '그 각도가 이웃 행성 라카유 9352 b의 위치와 관계가 있는 것 같습니다. 그 행성의 정밀 탐사 자료가 있으면 정렬을 맞출 수 있을 텐데, 저희 배로는 못 가요. 함장님이 탐사해 와 주실 수 있을까요?', choices: [
      { text: '탐사해 오겠다고 한다', effect: { set: ['pl_terren_ask'], log: '라카유 유리 첨탑 발굴단장 테렌 오두가 이웃 행성 탐사 자료를 부탁했다.' } },
    ] },
  }),
  meet('pl_lacaille_2', 'lacaille_spire', '건너는 자의 글', {
    a: { text: '라카유 9352 b의 탐사 자료를 넣자 첨탑 안쪽 유리에 빛의 선이 떠올랐다. 테렌이 숨을 멈추고 화면을 읽어 내려간다.', next: 'b' },
    b: { speaker: '발굴단장 테렌 오두', text: '"건너는 자는 돌아보지 않는다. 다만 다음 사람을 위해 돌을 놓는다."\n\n…이건 이정표예요. 여울인은 건너간 자리마다 다음 사람을 위한 표시를 남긴 겁니다. 학회에 보고하면 큰일이 날 거예요. 공동 발견자로 함장님 이름을 올리겠습니다.', effect: { set: ['pl_spire_read'], fame: 4, res: { credits: 200 }, rep: { mars: 2 }, log: '라카유 유리 첨탑의 글을 읽었다: "건너는 자는 돌아보지 않는다."' } },
  }, { flag: 'pl_terren_ask', surveyed: 'lacaille_b' }),
  ev('pl_lacaille_ev_dig', 'lacaille_spire', '발굴 일손', {
    a: { text: '발굴단 일손을 하루 거들었다. 체에 걸린 유리 조각 하나를 테렌이 "이건 학회에 등록할 정도는 아니니 가져가세요"라며 건넨다.', effect: { cargo: { relic: 1 } } },
  }, 0.4, { done: 'pl_lacaille_1' }),
  ev('pl_lacaille_ev_storm', 'lacaille_spire', '모래 폭풍', {
    a: { text: '갑자기 모래 폭풍이 몰아쳤다. 천막 안에서 발굴단과 함께 밤을 새우며 여울인 이야기를 나눴다.', effect: { fame: 1 } },
  }, 0.8),

  // ───── 유령 시장 (Altair) · 고철왕 브론의 소문으로 찾는다
  meet('pl_altair_1', 'altair_bazaar', '가면 쓴 시장지기', {
    a: { text: '등불을 끈 화물선들 사이로 좁은 통로가 열린다. 가면을 쓴 문지기가 막아선다. 브론의 이름을 대자 문지기가 옆으로 비켜선다.', next: 'b' },
    b: { speaker: '시장지기', text: '브론이 보냈다면 믿을 만하겠지. 여기선 이름도 출신도 묻지 않소. 값만 맞으면 무엇이든 사고판다. 연합 세관도, 화성 장부원도 이 장의 다음 자리는 모르지.\n\n언제든 오시오. 다만 장이 서는 날에만.', effect: { set: ['pl_bazaar_found'], rep: { pirate: 1 }, log: '알타이르의 유령 시장을 찾았다.' } },
  }),
  ev('pl_altair_ev_fuel', 'altair_bazaar', '출처 모를 연료', {
    a: { speaker: '시장지기', text: '연료 탱크째 넘기는 물건이 있소. 어디서 났는지는 묻지 마시오.', choices: [
      { text: '90 크레딧에 연료 35를 산다', cond: { min: { credits: 90 } }, lockedHint: '90 크레딧이 필요하다', effect: { res: { credits: -90, fuel: 35 } } },
      { text: '사지 않는다' },
    ] },
  }, 1, { done: 'pl_altair_1' }),
  ev('pl_altair_ev_relic', 'altair_bazaar', '유물 상인', {
    a: { speaker: '시장지기', text: '오늘은 진짜가 하나 들어왔소. 여울인 유리 조각. 정거장 수집가들이면 이 값의 두 배는 낼 거요.', choices: [
      { text: '220 크레딧에 고대 유물을 산다', cond: { min: { credits: 220 } }, lockedHint: '220 크레딧이 필요하다', effect: { res: { credits: -220 }, cargo: { relic: 1 } } },
      { text: '팔 물건만 보여 주고 지나간다' },
    ] },
  }, 0.8, { done: 'pl_altair_1' }),
  ev('pl_altair_ev_rumor', 'altair_bazaar', '장터의 소문', {
    a: { text: '장터 구석 찻집에서 화물선 선원들의 이야기를 엿들었다. 어느 정거장 값이 오르고 어느 항로에 해적이 붙었는지. 귀한 이야기다.', effect: { fame: 1 } },
  }, 0.8, { done: 'pl_altair_1' }),
  // ───── 원시 문명: 궤도에서 관찰만 (바너드 조약 제9조: 도약을 모르는 문명에는 내려가지 않는다)
  meet('pl_gj1061_1', 'gj1061_fire', '멈춘 해 아래의 사람들', {
    a: { text: '궤도에서 망원경을 내린다. 경계띠의 바위 그늘에 가죽을 두른 사람들이 모여 있다. 한 사람이 부싯돌을 쳐 불을 붙이자 아이들이 환호한다.\n\n바너드 조약 제9조. 도약을 모르는 문명에는 내려가지 않는다. 보이지 않는 곳에서, 들리지 않게.', next: 'b' },
    b: { text: '그들은 해를 향해 돌을 쌓아 제단을 만들었다. 제단 위에 그려진 무늬는 해와, 해 곁을 지나는 작은 별 하나다. 이 항성계의 다른 행성이다. 그들은 하늘을 보고 있다.', choices: [
      { text: '조약대로 궤도에서 기록만 남긴다', effect: { data: 250, fame: 2, set: ['obs_gj1061'], log: 'GJ 1061 c의 석기 문명을 궤도에서 관찰했다.' } },
      { text: '밤 쪽으로 몰래 내려가 가까이서 본다', effect: { data: 400, fame: 1, rep: { earth: -2 }, set: ['obs_gj1061', 'landed_gj1061'] }, next: 'c' },
    ] },
    c: { text: '밤 쪽 얼음 능선에 착륙해 열화상 망원경으로 마을을 지켜봤다. 그런데 한 아이가 능선 쪽을 오래 바라보다가 어른을 불러왔다. 서둘러 떠났지만, 다음 날 그 능선 위에 작은 돌탑이 하나 서 있었다.\n\n연합 감시망에 착륙 기록이 남았다.', effect: { log: 'GJ 1061 c에 몰래 내려갔다가 원주민의 눈에 띌 뻔했다.' } },
  }),
  ev('pl_gj1061_ev_hunt', 'gj1061_fire', '경계띠의 사냥', {
    a: { text: '무리가 밤 쪽 얼음 들판으로 사냥을 나간다. 횃불이 길게 줄을 지어 어둠 속으로 들어간다. 관측 기록이 쌓인다.', effect: { data: 60 } },
  }, 1, { done: 'pl_gj1061_1' }),
  ev('pl_gj1061_ev_cairn', 'gj1061_fire', '능선의 돌탑', {
    a: { text: '그때 그 능선의 돌탑이 이제 셋이 되었다. 사람들이 하늘을 보며 무언가를 기다리는 것 같다. 승무원 몇이 말없이 고개를 돌린다.' },
  }, 1, { flag: 'landed_gj1061' }),

  meet('pl_toi700_1', 'toi700_towers', '탑을 쌓는 도시들', {
    a: { text: '노을 띠를 따라 돌로 지은 도시 열둘이 보인다. 도시마다 한가운데에 하늘로 솟은 탑이 있다. 가장 높은 탑은 이백 미터가 넘는다. 청동 도구와 노예의 손으로 쌓은 것이다.', next: 'b' },
    b: { text: '번역 장치가 그들의 말을 조금씩 읽어 낸다. "하늘 끝에 닿는 도시가 별들의 말을 듣는다." 도시들은 탑의 높이를 두고 오백 년째 전쟁 중이다.\n\n가장 높은 탑 꼭대기에서 한 노인이 별을 관측하고 있다. 그는 우리 배의 엔진 불빛을 새 별로 기록하고 있었다.', choices: [
      { text: '엔진을 끄고 조용히 관측을 이어 간다', effect: { data: 300, fame: 2, set: ['obs_toi700'], log: 'TOI-700 d의 청동기 도시들을 관측했다.' } },
      { text: '그 노인의 별표를 일부러 맞춰 주듯 한 번 더 빛을 낸다', effect: { data: 300, fame: 3, rep: { deep: -2 }, set: ['obs_toi700', 'toi700_star'] }, next: 'c' },
    ] },
    c: { text: '노인이 벌떡 일어나 무언가를 외쳤다. 다음 날부터 그 도시는 전쟁을 멈추고 탑 꼭대기에 새 관측대를 짓기 시작했다. 개척단 감시관에게서 경고 통신이 왔다. "당신은 방금 한 문명의 역사를 바꿨소."' },
  }),
  ev('pl_toi700_ev_war', 'toi700_towers', '탑 전쟁', {
    a: { text: '두 도시 사이 평원에서 청동 창을 든 군대가 맞붙었다. 궤도에서는 아무것도 할 수 없다. 기록만 남는다.', effect: { data: 80 } },
  }, 1, { done: 'pl_toi700_1' }),
  ev('pl_toi700_ev_watcher', 'toi700_towers', '별을 기다리는 탑', {
    a: { text: '그 탑의 관측대가 완성되었다. 밤마다 수십 명이 하늘을 올려다본다. 그들이 무엇을 기다리는지 우리는 안다.', effect: { data: 50 } },
  }, 1, { flag: 'toi700_star' }),

  meet('pl_k218_1', 'k218_song', '바다 아래의 노래', {
    a: { text: '수중 청음기를 대기 아래 바다로 내렸다. 처음엔 파도 소리뿐이었다. 그러다 아주 낮은 소리가 들렸다. 한 음이 몇 분씩 이어지고, 다른 목소리가 그 위에 겹친다.', next: 'b' },
    b: { text: '분석 결과가 나왔다. 몸길이 수백 미터의 생물 무리가 노래로 서로의 기억을 주고받는다. 손도 도구도 없다. 하지만 그 노래의 문법은 어떤 인류 언어보다 복잡하다.\n\n그리고 노래의 한 대목이, 여울인의 신호와 박자가 같다.', choices: [
      { text: '노래를 기록해 학회에 보낸다', effect: { data: 450, fame: 3, set: ['obs_k218'], log: 'K2-18 b의 바다에서 노래하는 지성을 찾았다.' } },
    ] },
  }),
  ev('pl_k218_ev_chorus', 'k218_song', '무리의 합창', {
    a: { text: '오늘은 무리 전체가 한목소리로 노래한다. 바다 전체가 울리는 것 같다. 승무원들이 청음기 앞을 떠나지 못한다.', effect: { data: 80 } },
  }, 1, { done: 'pl_k218_1' }),

  meet('pl_k186_1', 'k186_radio', '그들의 첫 방송', {
    a: { text: '수신기에 잡음이 아닌 무언가가 들어온다. 사람 목소리다. 그들의 말로 날씨를 알리고, 음악을 틀고, 광고를 한다. 이 행성의 첫 라디오 방송국이 문을 연 지 이 년이 되었다.', next: 'b' },
    b: { text: '오늘 밤 방송은 특별하다. 그들의 천문대가 하늘을 향해 커다란 안테나를 세우고, 처음으로 우주를 향해 인사를 보낸다. "누구든 듣고 있다면, 대답해 주십시오."\n\n승무원 모두가 함교에 모였다. 대답할 수 있다. 우리 송신기면 충분하다.', choices: [
      { text: '대답하지 않는다 (조약을 지킨다)', effect: { data: 350, fame: 2, set: ['obs_k186', 'k186_silent'], log: '케플러-186 f의 첫 우주 인사에 대답하지 않았다.' }, next: 'c' },
      { text: '짧게 대답한다: "들었다"', effect: { data: 350, fame: 5, rep: { earth: -3, deep: -3 }, set: ['obs_k186', 'k186_answered'], log: '케플러-186 f의 첫 우주 인사에 대답했다.' }, next: 'd' },
    ] },
    c: { text: '송신기 스위치에서 손을 뗐다. 그들의 방송은 한 시간 동안 대답을 기다리다가, 조용히 음악으로 돌아갔다. 정적회라면 옳다고 했을 것이다. 그래도 함교에는 한참 아무도 말하지 않았다.' },
    d: { text: '여덟 글자. 그들의 말로. 이 분 뒤, 그들의 방송이 끊겼다. 그리고 다시 이어졌을 때, 아나운서의 목소리가 떨리고 있었다.\n\n울림회라면 마땅히 대답해야 한다고 했을 것이다. 연합과 개척단에서는 곧 조사관이 올 것이다.' },
  }),
  meet('pl_k186_2', 'k186_radio', '대답 이후', {
    a: { text: '이 행성의 방송이 모두 같은 이야기를 한다. "하늘이 대답했다." 거리마다 사람들이 안테나를 세우고, 사원에서는 새 경전이 쓰이고, 의회에서는 우주 함대를 만들자는 법안이 통과되었다.\n\n그들은 이제 도약을 찾기 시작할 것이다. 여울인의 조각이 이 항성계 어딘가에 있다면, 그들은 언젠가 그것을 찾아낼 것이다.', effect: { data: 200, set: ['k186_after'] } },
  }, { flag: 'k186_answered' }),
  meet('pl_k186_2b', 'k186_radio', '대답 없는 하늘', {
    a: { text: '그들의 천문대는 여전히 한 달에 한 번 하늘을 향해 인사를 보낸다. 대답은 오지 않는다. 그래도 그들은 멈추지 않는다. 오늘 방송에서 한 아이가 말했다. "아무도 없으면, 우리가 먼저 가면 되지요."', effect: { data: 150, fame: 1, set: ['k186_after'] } },
  }, { flag: 'k186_silent' }),
  ev('pl_k186_ev_radio', 'k186_radio', '그들의 라디오', {
    a: { text: '오늘은 연속극이다. 번역기로 들어 보니 두 도시 사이 사랑 이야기다. 승무원 몇이 다음 회를 궁금해한다.', effect: { data: 40 } },
  }, 1, { done: 'pl_k186_1' }),
];
