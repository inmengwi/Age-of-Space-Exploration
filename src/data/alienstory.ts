import type { Scene } from '../types';

// The three protagonists of other civilizations (data/heroes: clan, oracle, exile):
// their own main stories starting at their home stars, the scenes where they are met
// when someone else is the captain, and news from their home ports for every captain.

const D = (id: string, title: string, at: string, priority: number, rest: Omit<Scene, 'id' | 'title' | 'trigger' | 'at' | 'priority'>): Scene =>
  ({ id, title, trigger: 'dock', at, priority, ...rest });
const A = (id: string, title: string, at: string, priority: number, rest: Omit<Scene, 'id' | 'title' | 'trigger' | 'at' | 'priority'>): Scene =>
  ({ id, title, trigger: 'arrive', at, priority, ...rest });

// ════════════════════════════════════════ 칸다 오르 · 무거운 약속 (누마, 울프 1061)
const CLAN: Scene[] = [
  D('he_clan_1', '프롤로그: 깊은 우물', 'wolf1061_c', 100, {
    cond: { hero: 'clan', notFlag: 'prologue' }, start: 'a',
    nodes: {
      a: { text: '2341년, 인류의 달력으로 도약력 40년. 울프 1061 c.\n뜨겁고 습한 대기 아래 40킬로미터, 누마의 동굴 도시 "깊은 우물". 1.5G의 무게가 모든 것을 아래로 끌어당긴다. 물방울도, 말도, 약속도.', next: 'b' },
      b: { text: '아홉 씨족의 회의 동굴. 가장 아래 자리에 오르 씨족의 깃발이 걸려 있다. 가장 가난한 씨족의 자리다.\n우물 바닥의 지하수 수위계가 올해도 두 칸 내려갔다.', next: 'c' },
      c: {
        speaker: '바르둔 씨족장',
        text: '"오르의 칸다. 네 씨족의 물이 마르는 건 안다. 그러나 인류는 우리를 믿지 않는다. 경계 전쟁 때 우리가 양쪽에 강철을 팔았으니까. 그 짐은 아직 내려놓아지지 않았다."',
        next: 'd',
      },
      d: {
        speaker: 'clan',
        text: '"그러니 제가 지겠습니다. 그 짐까지."\n동굴이 조용해진다. 누마가 "지겠다"고 말하면, 그것은 맹세다.',
        choices: [
          { text: '"오르 씨족이 인류 구역과의 무역로를 연다."', effect: { rep: { numa: 2 } }, next: 'e' },
          { text: '"오르 씨족이 경계 전쟁의 빚부터 갚는다."', effect: { set: ['clan_debt'], fame: 2 }, next: 'e' },
        ],
      },
      e: {
        text: '궤도 승강기 끝의 항구에 씨족의 마지막 강철로 지은 배가 매달려 있다. 우물호. 10년 전 강도현이라는 인류 함장이 연료를 빌리며 남긴 빚 증서와 인류 구역의 항로 기록으로 길을 잡았다. 빚은 끝내 갚아지지 않았다.\n그 함장의 옛 부호가 물병자리 쪽의 신호 "에코"에 섞여 있다는 소식도 우물 바닥까지 들려왔다.',
        next: 'f',
      },
      f: {
        text: '인류 구역으로 가는 길은 로스 154를 거쳐 바너드로 이어진다. 오른쪽 "주인공의 길"에 지금 해야 할 일이 적혀 있다.\n\n항성도에서 별을 누르면 거리와 정보가 보인다. 태양계는 여기서 14광년, 인류의 고향이다.',
        effect: { set: ['prologue', 'h_clan_1', 'lr_numa'], log: '칸다 오르. 오르 씨족의 우물을 살리려 인류 구역과의 무역로를 열겠다고 맹세했다. 우물호를 타고 깊은 우물을 떠난다.' },
      },
    },
  }),
  D('he_clan_2', '강철 버팀목', 'barnard_e', 60, {
    cond: { hero: 'clan', flag: 'h_clan_1' }, start: 'a',
    nodes: {
      a: { text: '바너드 채굴기지의 갱도. 천장을 받치는 버팀목 절반이 검게 빛나는 누마 강철이다. 경계 전쟁 때 오르 씨족이 판 것이다. 지구 편에도, 화성 편에도.', next: 'b' },
      b: { speaker: '오르테가 반장', text: '"누마? 이 갱도 버팀목 판 놈들이 당신들이지. 그 강철 덕에 이 갱도는 안 무너졌어. 근데 그 강철로 만든 포탄이 저 위에서 우리 형제들을 죽였고."', next: 'c' },
      c: {
        speaker: 'clan',
        text: '버팀목 하나에 손을 얹는다. 오르 씨족의 각인이 남아 있다.',
        choices: [
          { text: '낡은 버팀목을 새 강철로 바꿔 주겠다고 약속한다. (800 크레딧)', cond: { min: { credits: 800 } }, lockedHint: '크레딧이 부족하다', effect: { res: { credits: -800 }, fame: 4, rep: { mars: 1, earth: 1 } }, next: 'swap' },
          { text: '갱도 붕괴 사고의 구조를 직접 돕는다.', battle: 'scavengers', next: 'rescue', lose: 'rescue_hard' },
          { text: '"전쟁의 짐은 씨족이 지겠습니다." 벽에 오르 씨족의 이름을 새긴다.', effect: { set: ['clan_wall'] }, next: 'wall' },
        ],
      },
      swap: { speaker: '오르테가 반장', text: '"강철 값을 강철로 갚는다고? …누마식 사과로군. 받겠소."', next: 'end' },
      rescue: { text: '무너진 갱도에서 광부 넷을 끌어낸다. 1.5G에서 자란 팔은 인류 셋의 몫을 든다. 광부들이 처음으로 누마의 어깨를 두드린다.', effect: { fame: 5 }, next: 'end' },
      rescue_hard: { text: '구조는 끝났지만 쉽지 않았다. 그래도 광부들은 누마가 끝까지 남아 있었다는 걸 본다.', effect: { res: { hull: -5 } }, next: 'end' },
      wall: { text: '지구식 이름표와 화성식 장부 번호 사이에, 누마 문자가 하나 새겨진다. 광부들이 말없이 지켜본다.', effect: { fame: 2 }, next: 'end' },
      end: {
        speaker: 'clan',
        text: '"갱도는 됐다. 다음은 강철을 사 줄 사람들. 화성의 일곱 가문이다."',
        effect: { set: ['h_clan_2'], log: '바너드 갱도에서 경계 전쟁 때 판 강철의 빚을 마주했다. 다음은 화성의 일곱 가문.' },
      },
    },
  }),
  D('he_clan_3', '두 장부', 'mars', 60, {
    cond: { hero: 'clan', flag: 'h_clan_2' }, start: 'a',
    nodes: {
      a: { text: '아레스 항 장부원 회의실. 화성 사람들은 0.38G에서 자라 누마보다 머리 둘은 크다. 누마가 의자에 앉자 의자가 삐걱거린다.', next: 'serafin' },
      serafin: {
        speaker: 'empire', cond: { notHero: 'empire' },
        text: '붉은 외투의 젊은 여자가 장부를 넘긴다. "세라핀 바르가스. 바너드 광산이 우리 가문 것이오. 누마 강철 값은 30년째 같은 값이더군. 우리 장부엔 그렇게 적혀 있소."',
        effect: { set: ['met_empire'] }, next: 'b',
      },
      b: {
        speaker: '장부원 대리',
        text: '"누마의 장부는 무게로 적고, 화성의 장부는 숫자로 적지요. 둘을 맞추는 게 문제요. 화성은 고중력 단조강을 원하오. 대신 깊은 우물이 원하는 건?"',
        choices: [
          { text: '"물과 씨앗. 우물이 다시 찰 때까지."', effect: { rep: { mars: 2, numa: 2 }, cargo: { seeds: 4 } }, next: 'water' },
          { text: '"조약 테이블에서 누마 편에 서 주시오."', effect: { set: ['clan_mars_vote'], rep: { mars: 1 } }, next: 'vote' },
          { text: '"화성 상선이 깊은 우물까지 오는 정기 항로."', effect: { set: ['clan_route'], res: { credits: 600 } }, next: 'route' },
        ],
      },
      water: { speaker: '장부원 대리', text: '"물이라. 세 겨울의 화성이 가장 잘 아는 값이오." 장부원이 처음으로 웃는다.', next: 'end' },
      vote: { speaker: '장부원 대리', text: '"표는 비싸오. 하지만 지구를 상대로라면, 화성은 늘 할인해 드리지."', next: 'end' },
      route: { speaker: '장부원 대리', text: '"계약금이오. 장부에 적었소." 화성 사람들에게 이것은 맹세보다 무겁다.', next: 'end' },
      end: {
        speaker: 'clan',
        text: '"화성의 장부는 맞췄다. 남은 건 가장 가벼운 약속을 하는 사람들. 지구연합이다."',
        effect: { set: ['h_clan_3'], log: '화성 일곱 가문과 교역 장부를 맞췄다. 마지막은 루나의 지구연합.' },
      },
    },
  }),
  D('he_clan_4', '가벼운 의자', 'luna', 60, {
    cond: { hero: 'clan', flag: 'h_clan_3' }, start: 'a',
    nodes: {
      a: { text: '루나 정거장 의회 청사. 인류의 의자는 누마에게 너무 높고 너무 가볍다. 칸다 오르는 서서 기다린다. 세 시간째.', next: 'b' },
      b: {
        speaker: '칼 베니크',
        text: '회색 정장의 남자가 먼저 다가온다. "특수 자산 관리국입니다. 누마 씨족이 우물 바닥에서 주운 결정 파편 말입니다. 그걸 넘겨 주시면 조약 의석은 우리가 의회에 말해 두지요."',
        choices: [
          { text: '"우물 바닥의 거울은 씨족의 것이오. 의석은 정면으로 받겠소."', effect: { rep: { earth: -1, numa: 2 }, fame: 3 }, next: 'front' },
          { text: '파편의 기록 사본을 넘긴다. 원본은 지킨다.', effect: { rep: { earth: 3 }, set: ['clan_copy'] }, next: 'copy' },
          { text: '레안 아잔데 특사를 찾아간다.', cond: { notHero: 'union' }, effect: { set: ['met_union'] }, next: 'leon' },
        ],
      },
      front: { text: '의회 청사 문이 열린다. 칸다는 의원들 앞에 서서 오르 씨족의 무게를 하나씩 읊는다. 바너드의 갱도, 화성의 장부. 의원 몇이 고개를 끄덕인다.', next: 'end' },
      copy: { speaker: '칼 베니크', text: '"현명하십니다." 사본을 받아 든 베니크의 눈이 잠시 흔들린다. 누마의 파편과 인류의 파편은 같은 격자였다.', next: 'end' },
      leon: { speaker: 'union', text: '호박색 렌즈의 특사가 손을 내민다. "레안 아잔데입니다. 모두가 함께 건넌다. 우리 구호에 \'모두\'가 누구인지, 내년에 정해야 해요. 누마 의자를 제가 직접 들고 들어가겠습니다."', effect: { rep: { earth: 2 } }, next: 'end' },
      end: {
        speaker: 'clan',
        text: '"짐은 다 모았다. 우물로 돌아간다. 아홉 씨족이 이 짐을 질지, 내려놓을지 정할 차례다."',
        effect: { set: ['h_clan_4'], log: '루나에서 지구연합에 조약 의석을 요구했다. 이제 깊은 우물로 돌아가 아홉 씨족 회의를 연다.' },
      },
    },
  }),
  D('he_clan_5', '아홉 씨족 회의', 'wolf1061_c', 60, {
    cond: { hero: 'clan', flag: 'h_clan_4' }, start: 'a',
    nodes: {
      a: { text: '깊은 우물 회의 동굴. 이번에는 오르 씨족의 깃발이 가장 아래가 아니라 한가운데에 걸려 있다. 바너드의 광부들이 보낸 편지, 화성의 장부, 루나의 소식이 먼저 도착해 있다.', next: 'b' },
      b: {
        speaker: '바르둔 씨족장',
        text: '"오르의 칸다. 네가 진 짐을 보았다. 이제 아홉 씨족이 그 짐을 함께 질지 정하라. 네가 가장 무거운 자다."',
        choices: [
          { text: '인류의 조약에 서명한다. 아홉째 의석.', effect: { set: ['hero_done', 'end_seat'], rep: { numa: 5, earth: 3 }, fame: 20 }, next: 'seat' },
          { text: '조약 대신 누마의 무역 항로를 연다.', effect: { set: ['hero_done', 'end_road'], rep: { numa: 4, mars: 2 }, res: { credits: 1500 }, fame: 15 }, next: 'road' },
          { text: '우물의 문을 닫고 씨족의 힘으로 물길을 판다.', effect: { set: ['hero_done', 'end_well'], rep: { numa: 3 }, fame: 10 }, next: 'well' },
        ],
      },
      seat: { text: '아홉 씨족장이 차례로 일어선다. 누마가 일어선다는 것은, 그 짐을 함께 지겠다는 뜻이다.', next: 'fin' },
      road: { text: '회의 동굴 벽에 새 항로도가 새겨진다. 깊은 우물에서 바너드로, 화성으로, 칼리스토로. 깃발 없는 길.', next: 'fin' },
      well: { text: '오르 씨족의 깃발이 내려지고, 대신 곡괭이 하나가 걸린다. 우물 바닥으로 내려가는 승강기가 다시 움직인다.', next: 'fin' },
      fin: { text: '— 「무거운 약속」 끝 —\n항해는 계속된다. 에코는 아직 물병자리 쪽에서 울리고 있다.', effect: { log: '칸다 오르의 이야기 「무거운 약속」이 끝났다.' } },
    },
  }),
];

// ════════════════════════════════════════ 이세렌 바하 · 세 해 밖으로 (아르셀, 글리제 667 C)
const ORACLE: Scene[] = [
  D('he_oracle_1', '프롤로그: 세 해가 한 줄로', 'gj667_cc', 100, {
    cond: { hero: 'oracle', notFlag: 'prologue' }, start: 'a',
    nodes: {
      a: { text: '글리제 667 Cc. 오렌지색 해 둘과 붉은 해 하나가 바다 위 하늘에 한 줄로 선다. 1년에 한 번, 세 해의 날.\n궤도 성소의 모든 창이 열리고, 관측사제들이 노래한다. 노래의 선율은 200년 전 지구에서 흘러온 방송 음악을 닮았다.', next: 'b' },
      b: { text: '성소 한가운데 투명한 함 속에 손바닥만 한 결정이 떠 있다. "첫 거울". 600년 전 바다 밑에서 떠올라 아르셀을 하늘로 이끈 신의 선물.\n그런데 지난해부터 인류의 방송이 이상한 낱말을 실어 온다. 여울인. 첫 거울과 똑같은 결정이 인류의 별들에도 있다고.', next: 'c' },
      c: {
        speaker: '대관측사제 오슬라',
        text: '"이세렌 바하. 의회는 둘로 갈라졌다. 거울이 신의 것이라는 자들과, 신은 처음부터 없었다는 자들. 너는 가장 젊고 가장 의심이 많다. 그래서 너를 보낸다.\n경전은 세 해의 바다 밖으로 나가지 말라 한다. 의회는 오늘 그 금기를 한 사람에게만 풀었다."',
        next: 'd',
      },
      d: {
        speaker: 'oracle',
        text: '점무늬가 떨리듯 빛난다. 아가미 틈으로 짠 바람을 깊이 들이마신다.',
        choices: [
          { text: '"증거를 가져오겠습니다. 그것이 무엇이든."', effect: { rep: { arsel: 2 } }, next: 'e' },
          { text: '"신이 계시다면, 바깥에서도 계시겠지요."', effect: { set: ['oracle_faith'], fame: 2 }, next: 'e' },
        ],
      },
      e: {
        text: '성소 부두에 순례선 한 척이 정박해 있다. 거울호. 10년 전 강도현이라는 인류 함장이 세 해의 날에 이곳에 와서 경전을 듣고, 떠나며 성소에 도약 엔진 설계도를 남겼다. "언젠가 누군가 세 해 밖으로 나갈 때 쓰라"는 말과 함께. 그 설계도로 지은 배다.\n그 함장의 부호가 지금 물병자리 쪽 신호 "에코"에 섞여 울린다.',
        next: 'f',
      },
      f: {
        text: '가장 가까운 이웃은 12광년 떨어진 울프 1061의 누마 씨족이다. 그들도 우물 바닥에서 거울을 주웠다고 한다. 오른쪽 "주인공의 길"에 지금 해야 할 일이 적혀 있다.\n\n인류의 고향 태양계는 여기서 23.6광년이다.',
        effect: { set: ['prologue', 'h_oracle_1', 'lr_arsel'], log: '이세렌 바하. 첫 거울이 신의 것인지 확인하라는 명을 받고 600년 만에 세 해의 바다 밖으로 나간다.' },
      },
    },
  }),
  D('he_oracle_2', '우물 바닥의 거울', 'wolf1061_c', 60, {
    cond: { hero: 'oracle', flag: 'h_oracle_1' }, start: 'a',
    nodes: {
      a: { text: '깊은 우물 항. 1.5G가 아르셀의 가는 뼈를 짓누른다. 이세렌은 지팡이에 기대어 걷는다. 누마 짐꾼 하나가 말없이 그의 짐을 들어 준다.', next: 'b' },
      b: {
        speaker: '누마 기록자',
        text: '"우물 바닥의 거울? 2240년에 오르 씨족 갱도에서 나왔소. 우린 그걸 신이라 부르지 않소. 무거운 돌이라 부르지. 그 돌이 하늘로 가는 법을 가르쳐 줬소. 짐을 지는 법은 우리가 알아서 배웠고."',
        next: 'c',
      },
      c: {
        text: '기록 동굴 벽에 누마 거울의 격자 탁본이 새겨져 있다. 첫 거울과 한 줄도 다르지 않다.',
        choices: [
          { text: '탁본을 정성껏 베껴 간다.', effect: { rep: { numa: 2 }, set: ['oracle_rubbing'] }, next: 'd' },
          { text: '누마의 무게 의식에 참여해 짐 하나를 진다.', effect: { rep: { numa: 3 }, res: { hull: -3 }, fame: 2 }, next: 'd' },
        ],
      },
      d: {
        speaker: 'oracle',
        text: '"두 개의 거울. 한 신이 두 번 선물했는지, 같은 여행자가 두 번 떨어뜨렸는지. 인류는 이걸 남긴 자들이 기록을 남긴 별을 안다고 했다. 캅테인 별."',
        effect: { set: ['h_oracle_2', 'lr_numa'], log: '누마의 거울도 첫 거울과 같은 격자였다. 인류가 말한 유리 기록보관소, 캅테인 별로.' },
      },
    },
  }),
  A('he_oracle_3', '거울의 사전', 'kapteyn', 60, {
    cond: { hero: 'oracle', flag: 'h_oracle_2' }, start: 'a',
    nodes: {
      a: { text: '은하보다 오래된 별, 캅테인. 행성 전체가 투명한 결정으로 덮여 빛을 머금었다 풀어놓는다.\n이세렌이 첫 거울의 탁본을 꺼내자, 발밑 결정들이 같은 박자로 깜빡인다.', next: 'b' },
      b: { text: '결정 깊은 곳에 장면이 비친다. 고리를 지나는 수많은 배들. 그중 한 척이 바다 행성 위에 멈추고, 무언가를 물속에 떨어뜨린다. 하늘에 해가 셋이다.', next: 'c' },
      c: {
        speaker: 'oracle',
        text: '"…떨어뜨린 것이었다. 선물이 아니라. 아니면, 떨어뜨리는 것이 그들의 선물하는 방식이었을까."',
        choices: [
          { text: '그 장면을 성소에 그대로 가져간다.', effect: { set: ['oracle_record'], fame: 4 }, next: 'd' },
          { text: '무릎을 꿇고 한참 기도한다. 누구에게인지는 모른 채.', effect: { set: ['oracle_prayer'], fame: 2 }, next: 'd' },
        ],
      },
      d: {
        speaker: 'oracle',
        text: '"인류는 이 노래에 대답하는 신앙을 가졌다고 들었다. 울림회. 그들은 신 없이 무엇을 믿는지 들어 봐야겠다."',
        effect: { set: ['h_oracle_3'], log: '캅테인 별의 결정에서 세 해의 바다 위로 거울을 떨어뜨리는 배를 보았다. 다음은 고래자리 자유항의 울림회.' },
      },
    },
  }),
  D('he_oracle_4', '두 신앙', 'tauceti_disk', 60, {
    cond: { hero: 'oracle', flag: 'h_oracle_3' }, start: 'a',
    nodes: {
      a: { text: '고래자리 자유항 울림회 예배당. 사람들이 눈을 감고 수신기의 잡음을 듣는다. 키 큰 아르셀 사제가 들어서자 모두 눈을 뜬다.', next: 'ara' },
      ara: {
        speaker: 'nomad', cond: { notHero: 'nomad' },
        text: '맨 뒷자리의 젊은 선상인이 손을 흔든다. "와, 진짜 아르셀이다! 아라 메이, 방랑 선단이에요. 우리 할머니들도 노래를 따라 배를 돌린 적이 있어요. 메아리호라고."',
        effect: { set: ['met_nomad'] }, next: 'b',
      },
      b: {
        speaker: '울림회 조율사',
        text: '"우리에겐 신이 없습니다, 사제님. 부르다 만 노래가 있을 뿐이죠. 처음 부른 이들은 떠났고, 우리가 마저 부릅니다. 그 노래가 신이 남긴 것이든 이웃이 남긴 것이든, 부르는 건 우리예요."',
        choices: [
          { text: '아르셀의 세 해 노래를 예배당에서 부른다.', effect: { rep: { arsel: 2 }, fame: 3, set: ['lr_resonance'] }, next: 'sing' },
          { text: '"이웃이 남긴 노래를 왜 마저 부릅니까?"', effect: { set: ['lr_resonance', 'oracle_doubt'] }, next: 'ask' },
        ],
      },
      sing: { text: '아르셀의 노래가 예배당을 채운다. 인류 신자들이 숨을 멈춘다. 그 선율 안에 자기들 할머니의 노래가 들어 있다는 걸 알아챘기 때문이다.', next: 'end' },
      ask: { speaker: '울림회 조율사', text: '"이웃이 남긴 노래니까요. 혼자가 아니라는 증거니까요." 조율사가 웃는다. "신이 없어도 외롭지 않을 수 있어요, 사제님."', next: 'end' },
      end: {
        speaker: 'oracle',
        text: '"증거는 모였다. 세 해의 성소로 돌아간다. 의회 앞에서 경전을 읽을 차례다. 어떤 경전을 읽을지는, 가는 동안 정하겠다."',
        effect: { set: ['h_oracle_4'], log: '울림회 예배당에서 인류의 신앙과 마주했다. 이제 세 해의 성소로 돌아간다.' },
      },
    },
  }),
  D('he_oracle_5', '의회 앞에서', 'gj667_cc', 60, {
    cond: { hero: 'oracle', flag: 'h_oracle_4' }, start: 'a',
    nodes: {
      a: { text: '세 해의 성소. 관측사제 의회 300명이 둥글게 앉아 있다. 가운데 투명한 함 속에서 첫 거울이 조용히 빛난다. 이세렌이 그 앞에 선다.', next: 'b' },
      b: {
        speaker: '대관측사제 오슬라',
        text: '"이세렌 바하. 세 해 밖에서 무엇을 보았는가. 그리고 무엇을 읽겠는가."',
        choices: [
          { text: '경전을 고쳐 읽는다. "앞서 건넌 이웃이 남긴 것."', effect: { set: ['hero_done', 'end_scripture'], rep: { arsel: 4 }, fame: 20 }, next: 'scripture' },
          { text: '경전을 지킨다. "출처가 아니라 걸어온 길이 신앙이다."', effect: { set: ['hero_done', 'end_faith'], rep: { arsel: 6 }, fame: 15 }, next: 'faith' },
          { text: '마지막 금기를 깬다. "세 해의 바다 밖으로 나가라."', effect: { set: ['hero_done', 'end_beyond'], rep: { arsel: 3, earth: 2, numa: 2 }, fame: 20 }, next: 'beyond' },
        ],
      },
      scripture: { text: '의회는 사흘을 침묵했다. 나흘째, 가장 늙은 사제가 일어나 새 첫 줄을 따라 읽었다.', next: 'fin' },
      faith: { text: '이세렌은 캅테인의 기록을 금고에 넣고 열쇠를 바다에 던졌다. 의회가 일어서 세 해의 노래를 부른다.', next: 'fin' },
      beyond: { text: '성소의 바깥 창이 하나씩 열린다. 600년 동안 닫혀 있던 창. 그 너머로 인류의 별들이 보인다.', next: 'fin' },
      fin: { text: '— 「세 해 밖으로」 끝 —\n항해는 계속된다. 에코는 아직 물병자리 쪽에서 울리고 있다.', effect: { log: '이세렌 바하의 이야기 「세 해 밖으로」가 끝났다.' } },
    },
  }),
];

// ════════════════════════════════════════ 유라 세온 · 물러난 바다 (실렌, 포말하우트)
const EXILE: Scene[] = [
  D('he_exile_1', '프롤로그: 고리 그늘', 'fomalhaut_ring', 100, {
    cond: { hero: 'exile', notFlag: 'prologue' }, start: 'a',
    nodes: {
      a: { text: '포말하우트. 젊고 하얀 별을 거대한 얼음 고리가 눈동자처럼 두르고 있다. 그 고리의 그늘, 별빛이 닿지 않는 자리에 원통 서른여섯 개가 불을 낮게 켜고 떠 있다.\n실렌이 이 은하에 숨은 지 2천 년.', next: 'b' },
      b: { text: '기억자 회의. 머리의 감각 섬유가 하얗게 센 노인들이 둥글게 앉아 웅웅거린다. 가운데에 노래 결정 하나. 귀를 대면 아주 먼 합창이 들린다. 대마젤란운, "물러난 바다"의 마지막 합창. 그 끝은 칼로 자른 듯 끊겨 있다.', next: 'c' },
      c: {
        speaker: '기억자 하엘',
        text: '"우리는 노래를 너무 크게 불렀다. 그래서 고향을 버리고 고리를 건너왔고, 건너온 고리를 우리 손으로 잠재웠다. 2천 년 동안 작게 살았다.\n그런데 이 은하의 젊은 종족이 고리에 대답하려 한다. 에코. 유라 세온, 너는 가장 어린 견습 기억자다. 가서 보고, 돌아와 말하라."',
        next: 'd',
      },
      d: {
        speaker: 'exile',
        text: '감각 섬유가 곤두선다. 원통 밖으로 나가 본 적은 한 번도 없다.',
        choices: [
          { text: '"고향으로 가는 길이 있는지도 찾아볼게요."', effect: { set: ['exile_home'], rep: { silen: 2 } }, next: 'e' },
          { text: '"왜 숨어야 했는지부터 알아야겠어요."', effect: { set: ['exile_why'], fame: 2 }, next: 'e' },
        ],
      },
      e: {
        text: '원통 부두에 작은 배 한 척이 있다. 썰물호. 10년 전 고리 그늘에 불시착한 강도현이라는 인류 함장의 배를 원통 사람들이 몰래 고쳐 보냈고, 그때 배운 인류식 엔진으로 이 배를 지었다. 그는 떠나며 "숨는 일이 지겨워지면 타고 나가라"는 말을 남겼다.\n그의 부호가 지금 물병자리 쪽 신호 "에코"에 섞여 울린다.',
        next: 'f',
      },
      f: {
        text: '2천 년 전 실렌 선단이 이 은하에 처음 닿았을 때 등불을 남긴 별이 있다. 글리제 876, 11광년. 오른쪽 "주인공의 길"에 지금 해야 할 일이 적혀 있다.\n\n인류의 고향 태양계는 여기서 25광년이다.',
        effect: { set: ['prologue', 'h_exile_1', 'lr_silen'], log: '유라 세온. 2천 년 동안 숨어 산 실렌의 첫 바깥 사절이 되었다. 고향 은하로 가는 길, 혹은 숨어야 했던 이유를 찾는다.' },
      },
    },
  }),
  A('he_exile_2', '첫 등불', 'gj876', 60, {
    cond: { hero: 'exile', flag: 'h_exile_1' }, start: 'a',
    nodes: {
      a: { text: '글리제 876. 거대 행성들이 공명하며 도는 붉은 왜성. 궤도 한 귀퉁이에 얼음에 덮인 작은 탑이 떠 있다. 2천 년 전 실렌 선단의 첫 등불이다. 불은 꺼진 지 오래다.', next: 'b' },
      b: {
        text: '탑 안에 기록판이 남아 있다. 선단의 첫 세대가 이 은하의 별을 처음 본 날의 기록.\n"여기에도 노래가 있다. 작다. 작게 불러야 한다. 이곳 사람들이 깨어나면 우리처럼 크게 부를 테니."',
        choices: [
          { text: '등불에 다시 불을 켠다. (연료 5)', cond: { min: { fuel: 8 } }, lockedHint: '연료가 부족하다', effect: { res: { fuel: -5 }, fame: 3, set: ['exile_lamp'] }, next: 'c' },
          { text: '기록판만 조용히 챙긴다.', effect: { set: ['exile_quiet'] }, next: 'c' },
        ],
      },
      c: {
        speaker: 'exile',
        text: '"\'이곳 사람들\'. 인류를 말하는 거야. 2천 년 전에 이미 알았던 거야. 이 은하에도 고리가 있고, 고리 사이의 길을 읽는 탑이 있다고 적혀 있어. 인디언자리, 검은 탑."',
        effect: { set: ['h_exile_2'], log: '글리제 876에서 2천 년 전 실렌 선단의 첫 등불을 찾았다. 다음은 인디언자리 엡실론의 검은 탑.' },
      },
    },
  }),
  A('he_exile_3', '은하 사이의 길', 'epsind', 60, {
    cond: { hero: 'exile', flag: 'h_exile_2' }, start: 'a',
    nodes: {
      a: { text: '인디언자리 엡실론. 차가운 거대 행성 궤도의 검은 탑. 높이 10킬로미터. 유라의 감각 섬유가 탑에 다가갈수록 하얗게 일어선다. 탑이 아주 낮게 웅웅거리고 있다. 실렌의 말투와 같은 박자로.', next: 'b' },
      b: {
        text: '탑 표면에 손을 대자 머릿속에 지도가 펼쳐진다. 우리 은하의 고리들, 그리고 은하 바깥으로 뻗은 가는 선 세 가닥. 남쪽의 작은 구름 둘, 그리고 아주 먼 나선 하나.\n대마젤란운으로 가는 선은 중간에서 검게 끊겨 있다. 실렌이 스스로 끊은 자리다.',
        next: 'c',
      },
      c: {
        speaker: 'exile',
        text: '"안드로메다 쪽 선은 아직 살아 있어. 저기서도 누가 노래하고 있어. 먼빛…"',
        choices: [
          { text: '끊긴 선의 좌표를 기록한다. 언젠가 다시 이을 수 있도록.', effect: { set: ['exile_map'], fame: 4 }, next: 'd' },
          { text: '안드로메다 쪽 노래를 녹음한다.', effect: { set: ['exile_far'], fame: 3 }, next: 'd' },
        ],
      },
      d: {
        speaker: 'exile',
        text: '"이 은하의 학자들은 이 잘린 합창을 들어 본 적이 없겠지. 들려줘야 해. 에리다니 연구소에 탑과 고리를 연구하는 사람들이 있대."',
        effect: { set: ['h_exile_3', 'lr_silen'], log: '검은 탑에서 은하와 은하 사이의 길을 읽었다. 고향으로 가는 선은 끊겨 있고, 안드로메다 쪽 선은 살아 있다.' },
      },
    },
  }),
  D('he_exile_4', '잘린 합창', 'epseri_belt', 60, {
    cond: { hero: 'exile', flag: 'h_exile_3' }, start: 'a',
    nodes: {
      a: { text: '에리다니 연구소 휴게실. 인류 학자들이 처음 보는 실렌 앞에서 말을 잃는다. 유라가 노래 결정을 탁자에 놓는다.', next: 'ium' },
      ium: {
        speaker: 'android', cond: { notHero: 'android' },
        text: '서가 사이에서 정비 안드로이드 하나가 다가온다. "이음입니다. 저도 이 연구소에 질문하러 왔습니다. 그 결정의 소리, 23시간 7분 간격의 신호와 같은 문법입니다. 끝부분만 빼고요."',
        effect: { set: ['met_android'] }, next: 'b',
      },
      b: {
        speaker: '연구원 미나',
        text: '결정에 귀를 댄 연구원이 창백해진다. "이 끝… 갑자기 잘렸는데, 잘린 박자가 우리 휴게실 선반의 검은 돌이 내는 침묵이랑 같아요. 누가 고향의 합창을 침묵석으로 끊은 거예요."',
        choices: [
          { text: '합창을 학회에 기록으로 남긴다.', effect: { rep: { mars: 2, silen: 1 }, fame: 4, set: ['heard_mute'] }, next: 'c' },
          { text: '"이건 실렌의 기억이에요. 들려주기만 할게요."', effect: { rep: { silen: 3 }, set: ['heard_mute'] }, next: 'c' },
        ],
      },
      c: {
        speaker: 'exile',
        text: '"우리를 쫓아온 게 아니었어. 우리가 끊은 거야. 무언가가 따라오지 못하게. 2천 년 동안 그걸 \'노래를 너무 크게 불렀다\'는 한 줄로만 기억했구나."\n이제 원통으로 돌아가 말할 차례다.',
        effect: { set: ['h_exile_4'], log: '에리다니 연구소에서 잘린 합창의 끝이 침묵석의 침묵과 같다는 것을 알았다. 고리 그늘로 돌아가 길을 정한다.' },
      },
    },
  }),
  D('he_exile_5', '서른여섯 원통 앞에서', 'fomalhaut_ring', 60, {
    cond: { hero: 'exile', flag: 'h_exile_4' }, start: 'a',
    nodes: {
      a: { text: '고리 그늘 기억자 회의. 이번에는 원통마다 창을 열고 모두가 듣고 있다. 서른여섯 원통의 수십만 실렌이.', next: 'b' },
      b: {
        speaker: '기억자 하엘',
        text: '"유라 세온. 보고 왔는가. 이제 말하라. 실렌은 무엇을 해야 하는가."',
        choices: [
          { text: '"고향으로 가는 배를 짓자. 이번엔 노래를 작게."', effect: { set: ['hero_done', 'end_return'], rep: { silen: 4 }, fame: 15 }, next: 'ret' },
          { text: '"여기가 고향이에요. 숨지 말아요."', effect: { set: ['hero_done', 'end_stay'], rep: { silen: 5, earth: 2, deep: 2 }, fame: 20 }, next: 'stay' },
          { text: '"이 은하 사람들에게 경고해야 해요."', effect: { set: ['hero_done', 'end_warn'], rep: { silen: 3 }, fame: 20 }, next: 'warn' },
        ],
      },
      ret: { text: '원통 하나가 천천히 고리 그늘 밖으로 나온다. 첫 귀향선의 용골이 될 원통이다.', next: 'fin' },
      stay: { text: '서른여섯 원통이 차례로 불을 켠다. 2천 년 만에 처음으로, 포말하우트 고리 그늘이 환하다.', next: 'fin' },
      warn: { text: '유라가 송신기 앞에 선다. 잘린 합창의 마지막 박자가 41광년 구역의 모든 항구로 퍼져 나간다.', next: 'fin' },
      fin: { text: '— 「물러난 바다」 끝 —\n항해는 계속된다. 에코는 아직 물병자리 쪽에서 울리고 있다.', effect: { log: '유라 세온의 이야기 「물러난 바다」가 끝났다.' } },
    },
  }),
];

// ════════════════════════════════════════ 다른 주인공일 때 만나는 세 사람
const ENCOUNTERS: Scene[] = [
  D('npc_clan_1', '무거운 손님', 'barnard_e', 52, {
    cond: { notHero: 'clan', flag: 'prologue' }, start: 'a',
    nodes: {
      a: { text: '바너드 하역장. 인류 광부들이 둘러싼 가운데, 어깨가 넓고 키 작은 누마 하나가 강철 버팀목을 혼자 들어 올리고 있다. 1.5G에서 자란 팔이다.', next: 'b' },
      b: { speaker: 'clan', text: '"칸다 오르. 누마 오르 씨족이오. 인류의 배를 모는 누마는 나뿐이라 다들 구경하는군. 경계 전쟁 때 우리가 판 강철의 빚을 갚으러 왔소."', effect: { set: ['met_clan', 'lr_numa'] }, next: 'c' },
      c: {
        speaker: 'clan',
        text: '"당신 배의 화물칸, 무게가 남는 것 같은데. 우물에 물과 씨앗을 싣고 갈 배가 모자라오."',
        choices: [
          { text: '씨앗과 물을 싸게 넘겨 준다. (크레딧 200)', cond: { min: { credits: 200 } }, lockedHint: '크레딧이 부족하다', effect: { res: { credits: -200 }, set: ['helped_clan'], rep: { numa: 3 } }, next: 'd' },
          { text: '버팀목 드는 일을 함께 거든다.', effect: { set: ['helped_clan'], rep: { numa: 2 }, res: { hull: -2 } }, next: 'd' },
          { text: '"구경만 할게요."', next: 'd2' },
        ],
      },
      d: { speaker: 'clan', text: '칸다가 당신 어깨에 손을 얹는다. 무겁다. "같은 무게. 누마에게 이건 형제라는 뜻이오."' },
      d2: { speaker: 'clan', text: '"구경도 짐이오. 언젠가 지게 될 거요." 칸다가 한 박자 늦게 웃는다.' },
    },
  }),
  D('npc_oracle_1', '물병을 든 사제', 'tauceti_disk', 52, {
    cond: { notHero: 'oracle', flag: 'prologue' }, start: 'a',
    nodes: {
      a: { text: '울림회 예배당 맨 뒷자리. 인류보다 머리 하나 큰 청록색 피부의 존재가 물병을 들고 앉아 있다. 점무늬가 잡음에 맞춰 희미하게 빛난다. 아르셀이다.', next: 'b' },
      b: { speaker: 'oracle', text: '"이세렌 바하, 세 해 성국의 관측사제입니다. 600년 만에 세 해 밖으로 나온 첫 아르셀이지요. 우리의 첫 거울과 같은 결정이 당신들의 별에도 있다고 들었습니다. 신은 몇 번이나 선물을 했을까요?"', effect: { set: ['met_oracle', 'lr_arsel'] }, next: 'c' },
      c: {
        speaker: 'oracle',
        text: '"당신은 고리를 본 적이 있습니까? 본 것을 들려주시겠습니까?"',
        choices: [
          { text: '탐사 기록을 보여 준다.', effect: { set: ['helped_oracle'], rep: { arsel: 3 }, fame: 2 }, next: 'd' },
          { text: '"신이 있든 없든, 노래는 있더군요."', effect: { set: ['helped_oracle'], rep: { arsel: 1 } }, next: 'd' },
          { text: '"잘 모르겠네요."', next: 'd2' },
        ],
      },
      d: { speaker: 'oracle', text: '점무늬가 환하게 빛난다. "감사합니다. 세 해의 성소에 당신 이름을 적겠습니다. 아르셀 문자로는 조금 길어지겠지만."' },
      d2: { speaker: 'oracle', text: '"모른다는 대답이 가장 정직하지요. 우리 경전에는 그 말이 없습니다." 그가 다시 잡음에 귀를 기울인다.' },
    },
  }),
  D('npc_exile_1', '남쪽 하늘의 손님', 'epseri_belt', 52, {
    cond: { notHero: 'exile', flag: 'prologue' }, start: 'a',
    nodes: {
      a: { text: '에리다니 연구소 관측창 앞. 창백한 보랏빛 피부의 가는 존재가 머리의 깃털 같은 섬유를 세운 채 남쪽 하늘을 본다. 연구원들이 멀찍이서 숨죽이고 있다.', next: 'b' },
      b: { speaker: 'exile', text: '"…안녕하세요. 유라 세온이에요. 실렌. 포말하우트 고리 그늘에서 왔어요. 우리는 이 은하 사람이 아니에요. 2천 년 전에 대마젤란운에서 건너왔어요."', effect: { set: ['met_exile', 'lr_silen'] }, next: 'c' },
      c: {
        speaker: 'exile',
        text: '"고향으로 가는 길은 끊겼어요. 우리가 끊었대요. 왜인지는 아무도 말을 안 해 줘요. 혹시… 고리 근처에서 검은 돌 본 적 있어요?"',
        choices: [
          { text: '아는 것을 모두 이야기해 준다.', effect: { set: ['helped_exile', 'heard_mute'], rep: { silen: 3 } }, next: 'd' },
          { text: '노래 결정을 사 준다. (크레딧 250)', cond: { min: { credits: 250 } }, lockedHint: '크레딧이 부족하다', effect: { res: { credits: -250 }, cargo: { choirglass: 1 }, set: ['helped_exile'], rep: { silen: 2 } }, next: 'd' },
          { text: '"미안하지만 몰라요."', next: 'd2' },
        ],
      },
      d: { speaker: 'exile', text: '감각 섬유가 부드럽게 눕는다. 실렌이 안심할 때의 모습이라고 연구원이 속삭인다. "고마워요. 원통 사람들한테 말할게요. 이 은하 사람들, 생각보다 친절하다고."' },
      d2: { speaker: 'exile', text: '"괜찮아요. 아무도 몰라요. 그게 제일 무서운 거지만." 유라가 다시 남쪽 하늘을 본다.' },
    },
  }),
];

// ════════════════════════════════════════ 다른 문명의 항구에서, 누구든
const PORTS: Scene[] = [
  D('lr_numa_port', '짐꾼들의 항구', 'wolf1061_c', 20, {
    start: 'a',
    nodes: {
      a: { text: '궤도 승강기에서 내리자마자 누마 짐꾼 둘이 다가와 말없이 화물을 들어 올린다. 거절할 틈도 없다. 짐을 내려놓은 짐꾼이 당신 어깨를 한 번 두드린다.', next: 'b' },
      b: {
        speaker: '누마 짐꾼',
        text: '"들어 준 만큼 믿는다. 그게 우물의 셈이오. 인류는 짐을 남에게 맡기는 걸 부끄러워한다더군. 누마는 짐을 안 맡기는 걸 부끄러워하오."',
        effect: { set: ['lr_numa', 'lr_contact'], rep: { numa: 1 }, log: '울프 1061의 깊은 우물 항에서 누마 씨족을 만났다. 들어 준 짐만큼 믿는 사람들.' },
      },
    },
  }),
  D('lr_arsel_port', '세 해의 노래', 'gj667_cc', 20, {
    start: 'a',
    nodes: {
      a: { text: '성소 부두. 아르셀 관측사제들이 인류의 배를 보고 노래를 시작한다. 낯선데 귀에 익은 선율. 200년 전 지구의 방송 음악이 세 해 아래에서 바다의 노래가 되었다.', next: 'b' },
      b: {
        speaker: '아르셀 관측사제',
        text: '"우리는 당신들의 노래를 200년 동안 들었습니다. 당신들이 우리 노래를 듣는 건 오늘이 처음이지요. 첫 거울의 이름으로, 환영합니다."',
        effect: { set: ['lr_arsel', 'lr_contact'], rep: { arsel: 1 }, log: '글리제 667 Cc 세 해의 성소에서 아르셀을 만났다. 인류의 옛 방송을 200년 동안 들어 온 사람들.' },
      },
    },
  }),
  D('lr_silen_port', '낮게 켠 불', 'fomalhaut_ring', 20, {
    start: 'a',
    nodes: {
      a: { text: '고리 그늘 정거장. 복도의 불은 발목 높이에만 켜져 있다. 실렌들이 웅웅거리는 소리로 속삭인다. 인류의 목소리가 크게 울리자 모두 움찔한다.', next: 'b' },
      b: {
        speaker: '실렌 기억자',
        text: '"조금만 작게 말해 주세요. 우리는 2천 년 동안 이렇게 살았어요. 당신들의 은하는 시끄럽네요. 우리 고향도 그랬어요. 그래서 고향을 잃었죠."',
        effect: { set: ['lr_silen', 'lr_contact'], rep: { silen: 1 }, log: '포말하우트 고리 그늘에서 실렌을 만났다. 대마젤란운에서 건너온 망명자들.' },
      },
    },
  }),
  {
    id: 'ev_lr_alien_ship', title: '낯선 깃발', trigger: 'travel', once: true, weight: 1, cond: { notFlag: 'lr_contact' },
    start: 'a',
    nodes: {
      a: {
        text: '도약에서 빠져나오자 항로 옆에 이상한 배가 떠 있다. 인류의 화물선보다 짧고 두꺼우며, 선체가 검은 강철판으로 덮여 있다. 누마 씨족의 상선이다.\n무전기에서 낮은 웅웅거림이 들리고, 번역기가 한 박자 늦게 따라온다. "인류의 배. 연료가 남으면 강철과 바꾸겠소."',
        choices: [
          { text: '연료 6을 고중력 단조강 1과 바꾼다.', cond: { min: { fuel: 12 } }, lockedHint: '연료가 부족하다', effect: { res: { fuel: -6 }, cargo: { gravsteel: 1 }, rep: { numa: 1 }, set: ['lr_contact', 'lr_numa'] }, next: 'b' },
          { text: '손을 흔들고 지나간다.', effect: { set: ['lr_contact'] } },
        ],
      },
      b: { text: '누마 선원이 강철판 하나를 혼자 들어 여명호 화물칸에 밀어 넣는다. 인류 선원 셋이 들어야 할 무게다.' },
    },
  },
];

export const ALIEN_SCENES: Scene[] = [...CLAN, ...ORACLE, ...EXILE, ...ENCOUNTERS, ...PORTS];
