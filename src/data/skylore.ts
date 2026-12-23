// 별지식: real astronomy, myths and the history of exploring the sky, met along the way (cards in data/skycards).
// Unlike data/lore (fiction), the knowledge here is real. Fiction stays in the tellers' lines and the riddles' framing.

import type { BodyKind, CrewId } from '../types';

export type SkyCat = 'myth' | 'sky' | 'science' | 'voyage';

export const SKY_CATS: Record<SkyCat, { name: string; desc: string; icon: string }> = {
  myth: { name: '별자리와 신화', desc: '옛사람들이 별을 이어 남긴 이야기.', icon: '☾' },
  sky: { name: '천체의 비밀', desc: '별과 행성, 성운과 성단은 어떤 곳인가.', icon: '✶' },
  science: { name: '우주의 과학', desc: '별바다를 움직이는 법칙.', icon: '⚛' },
  voyage: { name: '하늘을 읽은 사람들', desc: '별을 재고, 이름 붙이고, 별로 떠난 사람들.', icon: '⚓' },
};

/** Where a card is met: at a star, once a body (or a body of a kind) is surveyed, or on a quiet night watch during a jump. */
export type SkyOn =
  | { arrive: string }
  | { survey: string }
  | { kind: BodyKind }
  | { watch: true; need?: 'skim' | 'deep' };

export interface SkyQuiz { q: string; a: string; wrong: [string, string]; why: string }

export interface SkyCard {
  id: string;
  cat: SkyCat;
  title: string;
  /** The question that opens it: what a curious captain would ask. */
  ask: string;
  text: string;
  on: SkyOn;
  /** Constellation drawn with the card (IAU abbreviation, data/skychart). */
  con?: string;
  quiz: SkyQuiz;
}

/** Shipmates who like to talk about the sky, what they know about, and how they begin. */
export const TELLERS: { id: CrewId; cats: SkyCat[]; lines: string[] }[] = [
  { id: 'elias', cats: ['myth', 'voyage'], lines: ['"함장님, 이거 아세요?" 엘리아스가 낡은 노트를 넘기며 눈을 빛낸다.', '"옛사람들은 여기서 전혀 다른 걸 봤어요." 엘리아스가 별지도 위에 손가락을 올린다.'] },
  { id: 'noa', cats: ['myth', 'sky'], lines: ['"할머니가 해 준 얘기야. 들어 볼래?" 노아가 무릎을 끌어안는다.', '노아가 관측창에 이마를 붙이고 말한다. "있지, 나 그거 알아."'] },
  { id: 'seoyun', cats: ['voyage', 'sky', 'science'], lines: ['서윤이 조종간에서 손을 떼고 창밖을 본다. "조종학교에서 들은 얘긴데요."', '"길 찾는 사람이라면 알아 둘 만한 얘기예요." 서윤이 드물게 먼저 입을 연다.'] },
  { id: 'miro', cats: ['science'], lines: ['"어려운 얘기 아니야. 엔진이랑 똑같다니까." 미로가 렌치로 벽을 톡톡 두드린다.', '미로가 기름 묻은 손을 닦는다. "그거? 알고 나면 재밌어."'] },
  { id: 'lin', cats: ['sky', 'science'], lines: ['"그 질문을 기다렸어요." 린 웨이가 안경을 고쳐 쓴다.', '린 웨이가 관측 자료를 띄운다. "자료로 보면 이렇게 돼요."'] },
  { id: 'baek', cats: ['voyage', 'myth'], lines: ['"늙은이 옛날얘기 한 토막 듣겠나." 백정수가 찻잔을 내려놓는다.', '백정수가 허허 웃는다. "뱃사람은 별 얘기를 알아야 하는 법이지."'] },
  { id: 'luma', cats: ['myth'], lines: ['루마가 하프 줄을 고른다. "이건 원래 노래로 부르는 이야기예요."'] },
  { id: 'hyeon', cats: ['myth', 'voyage'], lines: ['차현이 유물 붓을 내려놓는다. "하늘에도 유물이 있어요. 이야기라는 유물이요."'] },
  { id: 'zara', cats: ['voyage', 'science'], lines: ['자라가 종이 위의 궤적에서 고개를 든다. "이걸 모르고 별 사이를 다니는 사람이 너무 많아요."'] },
  { id: 'sefa', cats: ['sky'], lines: ['세파가 사진기를 내린다. "찍기 전에 무엇인지부터 알아야죠."'] },
  { id: 'rafael', cats: ['sky'], lines: ['"논문에 쓴 얘긴데, 쉽게 해 볼게요!" 라파엘이 의자를 당겨 앉는다.'] },
  { id: 'quill', cats: ['science'], lines: ['퀼이 회중시계를 닫는다. "우주는 아주 정직한 시계예요. 읽는 법만 알면요."'] },
  { id: 'bolt', cats: ['science', 'sky'], lines: ['"질문을 감지했습니다. 답변이 있습니다." 볼트의 눈에 불이 들어온다.'] },
  { id: 'kasia', cats: ['voyage'], lines: ['카샤가 부츠를 탁자에 올린다. "먼저 간 사람들 얘기를 해 줄게."'] },
];
/** When nobody aboard knows the story: the old notes in the margins of the ship's chart. */
export const CHART_LINE = '별지도의 여백에 누군가 오래전에 적어 둔 글이 있다.';

/** Who might stop the captain at a port with a question about the stars. */
export const QUIZ_ASKERS: { who: string; line: string }[] = [
  { who: '부두의 아이', line: '한 아이가 소매를 잡아당긴다. "함장님이죠? 별을 많이 봤으면 이것도 알아요?"' },
  { who: '학회 견습생', line: '책을 잔뜩 안은 견습생이 멈춰 선다. "마침 잘됐다. 내일이 시험인데 이것 좀 봐 주세요."' },
  { who: '은퇴한 항해사', line: '난간에 기댄 노인이 빙긋 웃는다. "젊은 함장, 술 한 잔 걸고 문제 하나 풀어 보겠나."' },
  { who: '별 내기꾼', line: '주점 구석에서 누군가 손짓한다. "맞히면 내가 사지. 틀려도 손해 볼 건 없고."' },
];

/** Titles for captains who gather stories of the sky. */
export const SKY_TITLES: { n: number; name: string; fame: number }[] = [
  { n: 10, name: '별 헤는 사람', fame: 2 },
  { n: 25, name: '별지기', fame: 4 },
  { n: 45, name: '하늘의 사서', fame: 6 },
  { n: 70, name: '은하의 이야기꾼', fame: 10 },
];

/** Riddles of the sky kept by the academies: read the clue, work out which star it means, go there, come back and report. */
export interface SkyQuest {
  id: string;
  title: string;
  /** The riddle. It never names the stars. */
  clue: string;
  /** Each goal's clue is one step plainer than the riddle; paying the librarian names the star. */
  goals: { visit?: string; survey?: string; clue: string }[];
  /** What the librarian says when the captain comes back with the answer (real knowledge). */
  answer: string;
  reward: number;
  fame: number;
  /** Beyond the 41 ly zone: offered once the ship has a deep drive. */
  deep?: boolean;
}

export const SKY_QUESTS: SkyQuest[] = [
  {
    id: 'parallax', title: '처음 거리를 잰 별', reward: 380, fame: 3,
    clue: '한쪽 눈을 감고 엄지를 보라. 다시 다른 눈으로 보라. 1838년 어떤 이가 지구의 공전으로 같은 일을 했다. 은하수를 나는 새의 날개 곁, 주황색 쌍둥이. 인류가 처음으로 거리를 안 별은 어디인가.',
    goals: [{ visit: '61cyg', clue: '은하수를 나는 새의 별자리, 번호로 불리는 주황색 쌍성' }],
    answer: '백조자리 61. 1838년 베셀이 잰 거리는 약 10광년으로, 지금 아는 11.4광년과 크게 다르지 않다. 망원경과 끈기만으로 낸 답이다. 그 자는 훗날 히파르코스와 가이아 위성으로 이어져 별 십억 개가 넘는 거리를 재었다.',
  },
  {
    id: 'failed', title: '별이 되지 못한 별', reward: 520, fame: 4,
    clue: '별로 태어나려 했으나 무게가 모자랐다. 불붙지 못한 채 둘이서 서로를 돈다. 남쪽 하늘, 뱃사람이 그린 먼 땅의 사람 곁에서 그 둘을 탐사하고 오라.',
    goals: [{ survey: 'epsind_bab', clue: '먼 땅의 사람을 그린 별자리, 주황색 별에서 멀리 떨어진 어두운 한 쌍' }],
    answer: '인디언자리 엡실론의 Ba와 Bb. 갈색왜성은 1960년대에 이론으로 먼저 예상되었지만 너무 어두워 1995년에야 확실한 것이 처음 발표되었다. 태양 같은 별의 첫 외계행성이 발표된 바로 그해다. 그 뒤로 별과 행성 사이의 빈칸은 빠르게 채워졌다.',
  },
  {
    id: 'spoon', title: '찻숟가락 하나에 몇 톤', reward: 630, fame: 5,
    clue: '밝은 두 개가 하늘을 달린다. 큰 개와 작은 개. 둘 다 곁에 죽은 형제를 숨기고 있다. 행성만 한 몸에 별의 무게를 담은 재. 두 형제의 곁까지 가서 무게를 재어 오라.',
    goals: [{ survey: 'sirius_b', clue: '큰 개의 별 곁에 숨은 죽은 별' }, { survey: 'procyon_b', clue: '작은 개의 별 곁에 숨은 죽은 별' }],
    answer: '시리우스 B와 프로키온 B, 두 백색왜성. 1844년 베셀은 시리우스와 프로키온이 비틀거리며 움직이는 것을 보고 보이지 않는 짝이 있다고 했다. 시리우스의 짝은 1862년 앨번 클라크가 새 망원경을 시험하다 보았고, 프로키온의 짝은 1896년에야 보였다. 태양도 수십억 년 뒤에는 이런 재가 된다.',
  },
  {
    id: 'rhythm', title: '하늘의 박자', reward: 630, fame: 5,
    clue: '하나, 둘, 넷. 하늘에는 이 박자로 춤추는 곳이 있다. 하나는 태양의 가장 큰 행성을 도는 달들, 하나는 물 붓는 소년의 별자리에 숨은 붉은 별의 행성들. 두 무대를 모두 탐사하고 오라.',
    goals: [{ survey: 'jupiter', clue: '태양의 가장 큰 행성' }, { survey: 'gj876_b', clue: '물병을 든 소년의 별자리, 가까운 붉은 별의 거대한 행성' }],
    answer: '목성의 이오, 유로파, 가니메데와 글리제 876의 세 행성. 둘 다 1:2:4의 라플라스 공명이다. 박자가 맞으면 서로 당기는 때가 되풀이되어 힘이 쌓인다. 이오가 태양계에서 화산 활동이 가장 활발한 것도, 유로파가 얼음 밑에 바다를 품은 것으로 보이는 것도 이 박자가 속을 데우는 덕이다.',
  },
  {
    id: 'chilseok', title: '오작교의 길이', reward: 900, fame: 6,
    clue: '소 치는 이와 베 짜는 이가 은하수를 사이에 두고 산다. 한 해에 하룻밤만 만난다는 두 사람. 두 별을 모두 찾아가 그 사이를 재어 오라. 까치는 몇 마리나 있어야 하는가.',
    goals: [{ visit: 'altair', clue: '독수리의 별자리에서 가장 밝은, 소 치는 이의 별' }, { visit: 'vega', clue: '거문고의 별자리에서 가장 밝은, 베 짜는 이의 별' }],
    answer: '알타이르와 베가 사이는 약 15광년이다. 빛의 속도로 달려도 15년이니 하룻밤의 만남은 어림없다. 날개를 편 까치 한 마리의 폭을 50cm로 치면 다리를 놓는 데 약 28경 마리가 필요하다. 그런데도 사람들은 천 년이 훌쩍 넘도록 두 별이 만난다고 믿어 주었다.',
  },
  {
    id: 'runner', title: '제자리에 있지 않은 별들', reward: 900, fame: 6,
    clue: '붙박이별이라 하지만 거짓말이다. 하늘에서 가장 빨리 달아나는 별, 태양에게 다가와 먼 훗날 첫째 이웃이 될 별, 그리고 온 은하를 거꾸로 도는 늙은 별. 달리는 별 셋을 찾아오라.',
    goals: [{ visit: 'barnard', clue: '뱀을 든 의사의 별자리, 하늘에서 가장 빨리 움직이는 별' }, { visit: 'ross248', clue: '묶인 공주의 별자리, 3만 6천 년 뒤 태양의 첫째 이웃이 될 별' }, { visit: 'kapteyn', clue: '화가의 별자리, 은하를 거꾸로 도는 백억 살 넘은 별' }],
    answer: '바너드 별, 로스 248, 캅테인 별. 1718년 핼리는 시리우스와 아르크투루스 같은 별들이 고대 그리스의 기록에 적힌 자리에서 벗어난 것을 알아냈다. 별이 움직인다는 첫 증거였다. 천 몇백 년을 사이에 둔 관측자들이 함께 이룬 발견이다.',
  },
  {
    id: 'sailors', title: '신화에 없는 별자리', reward: 1050, fame: 6,
    clue: '그리스의 시인도 이름 짓지 못한 하늘이 있다. 향료를 실으러 가던 뱃사람과 희망봉의 천문학자가 채운 남쪽 하늘. 먼 땅의 사람, 추가 달린 시계, 그림 그리는 이의 이젤. 세 별자리의 이웃 별을 찾아오라.',
    goals: [{ visit: 'epsind', clue: '먼 땅의 사람을 그린 별자리, 갈색왜성 한 쌍을 거느린 주황색 별' }, { visit: 'gj1061', clue: '시계의 별자리에 있는 어두운 붉은 별' }, { visit: 'kapteyn', clue: '화가의 이젤 별자리에 있는 늙은 별' }],
    answer: '인디언자리, 시계자리, 화가자리. 대항해시대가 바꾼 것은 땅의 지도만이 아니다. 배가 적도를 넘을 때마다 유럽 사람들이 모르던 별이 떠올랐다. 물론 그 하늘 아래 살던 사람들에게는 이미 저마다의 별자리가 있었다. 1922년 국제천문연맹이 여든여덟 별자리를 정하며 이 이름들이 굳어졌다.',
  },
  {
    id: 'ghosts', title: '있다고 믿었던 행성들', reward: 1200, fame: 7,
    clue: '발견되었다가 사라진 세계가 있다. 저울의 별에서는 살 만한 땅을 꿈꾸게 한 행성이, 화가의 별에서는 가장 늙은 행성이, 물고기의 입에서는 사진까지 찍힌 행성이. 세 곳을 탐사해 무엇이 남았는지 보고 오라.',
    goals: [{ survey: 'gj581_c', clue: '저울의 별자리, 행성이 있다 없다 한 붉은 별의 슈퍼지구' }, { survey: 'kapteyn_b', clue: '화가의 별자리, 거꾸로 도는 별의 논란 많은 행성' }, { survey: 'fomalhaut_ring', clue: '물고기의 입이라는 이름을 가진 별의 고리' }],
    answer: '글리제 581의 d와 g, 캅테인 b, 포말하우트 b. 앞의 셋은 별의 활동이 흉내 낸 신호라는 반론을 받았고, 마지막은 충돌로 생긴 먼지 구름이 퍼지며 사라진 것으로 풀이된다. 틀렸다는 것을 밝힌 이들도 똑같이 우주를 한 걸음 더 알게 해 주었다.',
  },
  {
    id: 'triangle', title: '여름밤의 세 꼭짓점', reward: 2250, fame: 8, deep: true,
    clue: '무더운 밤 머리 위에 걸리는 커다란 세모. 두 꼭짓점은 이웃이고 하나는 아득히 멀다. 거문고, 독수리, 그리고 백조의 꼬리. 세 별에 모두 닿아 보면 하늘이 평평하지 않음을 알게 되리라.',
    goals: [{ visit: 'vega', clue: '거문고의 가장 밝은 별' }, { visit: 'altair', clue: '독수리의 가장 밝은 별' }, { visit: 'deneb', clue: '백조의 꼬리' }],
    answer: '베가, 알타이르, 데네브. 베가까지 25광년, 알타이르까지 17광년인데 데네브는 그 수십 배가 넘는 먼 곳에 있다. 별자리는 거리를 잃은 그림이다. 밝아 보이는 것과 정말 밝은 것을 가려내는 일이 천문학의 오랜 숙제였고, 거리를 재는 자가 그 열쇠였다.',
  },
  {
    id: 'brothers', title: '만나지 못하는 형제', reward: 2400, fame: 9, deep: true,
    clue: '하나가 뜨면 하나가 진다. 동쪽에서는 의 상한 형제라 했고, 서쪽에서는 사냥꾼과 그를 쏜 짐승이라 했다. 붉은 어깨와 붉은 심장. 한 하늘에 함께 서지 못하는 두 거인을 모두 만나고 오라.',
    goals: [{ visit: 'betelgeuse', clue: '사냥꾼의 붉은 어깨' }, { visit: 'antares', clue: '전갈의 붉은 심장' }],
    answer: '베텔게우스와 안타레스. 둘 다 태양 자리에 놓으면 화성 궤도까지 삼킬 적색 초거성이다. 그리고 둘 다 머지않아, 별의 시간으로 머지않아 초신성이 된다. 형제는 서로 못 만나지만 우리는 두 별을 다 보았다. 배가 있다는 것은 그런 일이다.',
  },
  {
    id: 'guest', title: '낮에 뜬 손님별', reward: 3000, fame: 10, deep: true,
    clue: '1054년 여름, 황소의 뿔 끝에 손님이 왔다. 대낮에도 스무사흘을 머물렀다. 손님은 떠났으나 자리에는 심장이 남아 1초에 서른 번을 뛴다. 그 심장을 탐사하고 오라.',
    goals: [{ survey: 'crab_pulsar', clue: '황소의 뿔 끝, 폭발의 잔해 한가운데서 뛰는 심장' }],
    answer: '게 성운의 펄서. 도시만 한 중성자별이 1초에 약 30번 돈다. 별이 남긴 심장이다. 이 성운은 메시에가 만든 목록에서 첫 번째, M1이기도 하다. 혜성 사냥꾼이 혜성과 헷갈리지 않으려고 적은 목록이 지금은 하늘에서 가장 아름다운 것들의 안내서가 되었다.',
  },
  {
    id: 'life', title: '별의 일생', reward: 3900, fame: 12, deep: true,
    clue: '태어나고, 부풀고, 무너진다. 사냥꾼의 칼에서 갓난 별들을, 사냥꾼의 어깨에서 늙은 거인을, 백조의 목에서 빛마저 삼키는 무덤을 탐사하라. 한 별의 삶을 세 곳에서 읽어 오라.',
    goals: [{ survey: 'trapezium', clue: '사냥꾼의 칼, 성운을 밝히는 갓난 별 무리' }, { survey: 'betel_star', clue: '사냥꾼의 어깨, 죽음을 앞둔 거인' }, { survey: 'cygx1_bh', clue: '백조의 목, 짝별을 먹는 보이지 않는 무덤' }],
    answer: '트라페지움, 베텔게우스, 백조자리 X-1. 별의 삶은 수백만 년에서 수조 년이라 아무도 한 별의 일생을 지켜볼 수 없다. 천문학자는 숲에 하루 들른 사람과 같다. 새싹과 큰 나무와 쓰러진 통나무를 견주어 나무의 한평생을 알아낸다. 그 하루의 산책을 방금 마친 셈이다.',
  },
];
export const SKY_QUEST_BY_ID: Record<string, SkyQuest> = Object.fromEntries(SKY_QUESTS.map((q) => [q.id, q]));
