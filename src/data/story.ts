import type { Scene } from '../types';

// Chapter 1 "에코의 항로". Every thread can be found in any order:
// the player decides where to fly; scenes wait at real stars and planets.

export const STORY: Scene[] = [
  // ───────────────────────────── 프롤로그 (루나 정거장)
  {
    id: 'prologue', title: '프롤로그: 여명호', trigger: 'dock', at: 'luna', priority: 100,
    cond: { hero: 'voyager' },
    start: 'a',
    nodes: {
      a: {
        text: '2341년, 도약력 40년. 위상 도약 엔진이 발명된 지 40년, 인류는 가장 가까운 별 몇 곳에 겨우 발을 디뎠다.\n별지도는 아직 대부분 빈칸이고, 처음 그 빈칸을 채운 함장의 이름이 오래 기억되는 시대.',
        next: 'b',
      },
      b: {
        text: '루나 정거장 7번 부두. 낡은 탐사선 여명호가 정박해 있다.\n10년 전 물병자리 방향으로 떠났다가 돌아오지 않은 당신의 스승, 강도현 함장이 남긴 배다. 배는 무인 항법에 실려 빈 채로 돌아왔다.',
        next: 'c',
      },
      c: {
        speaker: '화성 성간학회 서신',
        text: '"함장께. 반년 전부터 물병자리 방향, 약 40광년 거리에서 23시간 7분마다 반복되는 신호가 잡히고 있습니다. 우리는 이것을 에코라 부릅니다.\n신호 안에 여명호의 옛 식별 부호가 섞여 있습니다. 시간이 될 때 아레스 항의 학회로 와 주십시오. 학장 아다 오세이."',
        next: 'd',
      },
      d: {
        text: '40광년. 지금 여명호의 엔진으로는 한 번에 6광년 남짓밖에 뛰지 못한다. 별에서 별로, 연료를 채우며 길을 만들어 가야 한다.\n그때 부두 난간에 기대 있던 여자가 말을 건다.',
        next: 'e',
      },
      e: {
        speaker: 'seoyun',
        text: '"여명호. 강도현 함장의 배죠? 멀리 가는 배를 찾고 있었어요.\n항해사가 필요하지 않나요? 급료는 적게 받을게요. 대신 묻지 않았으면 하는 게 몇 가지 있어요."',
        choices: [
          { text: '"좋아요. 묻지 않겠습니다. 환영해요."', effect: { recruit: 'seoyun', affinity: { seoyun: 2 } }, next: 'f' },
          { text: '"묻지 않을게요. 그래도 이름 정도는 알려 주세요."', effect: { recruit: 'seoyun', affinity: { seoyun: 1 } }, next: 'f2' },
          { text: '"과거를 숨기는 사람을 태울 순 없어요. 왜 멀리 가려는 거죠?"', effect: { recruit: 'seoyun', affinity: { seoyun: -1 } }, next: 'f3' },
        ],
      },
      f: { speaker: 'seoyun', text: '"…고마워요. 한서윤이에요. 별은 제가 읽을게요, 함장."', next: 'g' },
      f2: { speaker: 'seoyun', text: '"한서윤. 그거면 충분하죠?" 그녀가 처음으로 살짝 웃는다.', next: 'g' },
      f3: { speaker: 'seoyun', text: '그녀의 눈빛이 굳는다. "저 바깥에서 잃어버린 게 있어요. 지금은 그것만 말할게요. 한서윤이에요."', next: 'g' },
      g: {
        text: '어디로 갈지는 당신이 정한다. 화성의 학회에 들러도 좋고, 의뢰를 맡아 돈을 벌어도, 곧장 가장 가까운 별 알파 센타우리로 뛰어도 좋다.\n\n항성도에서 별을 누르면 거리와 정보가 보인다. 오른쪽 "이야기 실마리"에는 지금까지 들은 소문이 쌓인다.',
        effect: { set: ['prologue'], log: '스승의 배 여명호를 물려받았다. 물병자리 방향 40광년에서 오는 신호 "에코"에 여명호의 부호가 섞여 있다고 한다. 항해사 한서윤이 합류했다.' },
      },
    },
  },

  // ───────────────────────────── 화성: 학회와 엘리아스
  {
    id: 'mars_academy', title: '화성 성간학회', trigger: 'dock', at: 'mars', priority: 50,
    start: 'a',
    nodes: {
      a: { text: '붉은 사암으로 지은 학회 본부. 복도의 별지도는 태양에서 12광년만 벗어나도 거의 빈칸이다.\n학장 아다 오세이가 당신을 맞는다.', next: 'b' },
      b: {
        speaker: '아다 오세이 학장',
        text: '"에코의 방향은 물병자리, 거리는 약 40광년으로 추정합니다. 그 방향에 일곱 개의 지구형 행성을 거느린 트라피스트-1이 있지요. 우연이라고 보기 어렵습니다.\n문제는 거리예요. 지금 어떤 엔진도 그곳까지 뛰지 못합니다."',
        next: 'c',
      },
      c: {
        speaker: '아다 오세이 학장',
        text: '"학회는 탐사 자료라면 무엇이든 삽니다. 아무도 가 보지 않은 행성을 탐사해 오시면 값을 쳐 드리죠. 그리고… 부탁이 하나 있어요."\n학장이 창가를 가리킨다. 노트 더미에 파묻힌 젊은 남자가 혼잣말을 하고 있다.',
        next: 'd',
      },
      d: {
        speaker: 'elias',
        text: '"에코는 잡음이 아니에요. 문법이 있어요! 반복되는 구조, 강세, 휴지… 누군가 말을 걸고 있다고요.\n함장님, 저를 데려가 주세요. 학회에선 아무도 안 믿어 줘요. 학장님만 빼고요. 학장님은 저를 치우고 싶어 하시죠."',
        choices: [
          { text: '"누군가 말을 건다면, 대답할 사람이 필요하겠네요. 같이 가요."', effect: { recruit: 'elias', affinity: { elias: 2 }, res: { credits: 300 }, rep: { mars: 2 }, log: '학회의 후원금 300 크레딧을 받고 언어학자 엘리아스 벤을 태웠다.' }, next: 'f' },
          { text: '"짐짝이 아니라 학자로 태우겠습니다. 후원금은 그의 연구비로 쓰죠."', effect: { recruit: 'elias', affinity: { elias: 3 }, res: { credits: 150 }, rep: { mars: 1 }, log: '엘리아스 벤이 합류했다. 후원금 절반을 그의 연구비로 돌렸다.' }, next: 'f' },
          { text: '"지금은 사람을 더 태울 여유가 없어요."', effect: { set: ['elias_waiting'] }, next: 'g' },
        ],
      },
      f: {
        speaker: 'elias',
        text: '"기록을 뒤져 보니 강 함장님은 떠나기 전에 로스 128의 끝등불 전초기지에 들렀어요. 거기서부터 따라가 보면 어떨까요?"',
        effect: { set: ['heard_ross128'] },
      },
      g: {
        speaker: 'elias',
        text: '"…마음 바뀌면 부두로 오세요. 저는 어차피 여기서 할 일이 없거든요. 아, 강 함장님은 떠나기 전에 로스 128에 들렀대요!"',
        effect: { set: ['heard_ross128'] },
      },
    },
  },
  {
    id: 'mars_elias_late', title: '부두의 언어학자', trigger: 'dock', at: 'mars', once: false,
    cond: { flag: 'elias_waiting', notCrew: 'elias' },
    start: 'a',
    nodes: {
      a: {
        speaker: 'elias',
        text: '부두 화물 상자 위에 엘리아스가 앉아 있다. "역시 오실 줄 알았어요. 데려가 주실래요?"',
        choices: [
          { text: '"타요. 당신 귀가 필요해요."', effect: { recruit: 'elias', affinity: { elias: 3 }, unset: ['elias_waiting'], log: '엘리아스 벤이 학회를 박차고 나와 합류했다.' } },
          { text: '"아직은 아니에요."' },
        ],
      },
    },
  },

  // ───────────────────────────── 칼리스토: 미로
  {
    id: 'callisto_miro', title: '뒷골목 정비소', trigger: 'dock', at: 'callisto', priority: 50,
    start: 'a',
    nodes: {
      a: { text: '얼음 동굴을 파서 만든 자유항의 뒷골목. 정비소 앞에서 덩치 큰 사내 둘이 젊은 기관사를 벽에 밀어붙이고 있다.', next: 'b' },
      b: { speaker: '고리상회 수금원', text: '"미로 카탄. 이자가 석 달째 밀렸어. 오늘 400 못 내면 네 공구를 전부 가져간다."', next: 'c' },
      c: {
        speaker: 'miro',
        text: '"공구 가져가면 무슨 수로 갚으라는 건데!" 기관사가 여명호의 식별등을 힐끗 본다.\n"…⟪저거 여명호 아냐? 3세대 위상 엔진 달린?|저 배 엔진 소리 좋은데?⟫ 거기 함장님! 기관사 필요하지 않아요? 연료 아끼는 건 제가 최고예요!"',
        choices: [
          { text: '빚을 대신 갚는다. (400 크레딧)', cond: { min: { credits: 400 } }, lockedHint: '크레딧이 부족하다', effect: { res: { credits: -400 }, recruit: 'miro', affinity: { miro: 3 }, rep: { jupiter: 1 }, set: ['miro_debt_paid'], log: '미로 카탄의 빚 400 크레딧을 대신 갚았다. 기관사 미로가 합류했다.' }, next: 'paid' },
          { text: '서윤에게 눈짓한다. "이 사람은 이제 우리 승무원입니다."', cond: { crew: 'seoyun' }, effect: { recruit: 'miro', affinity: { miro: 2, seoyun: 1 }, rep: { jupiter: -2 }, set: ['miro_debt_open'], log: '서윤과 함께 수금원들을 쫓아냈다. 기관사 미로가 합류했지만 빚은 그대로다.' }, next: 'bluff' },
          { text: '"절반은 내가 내죠. 나머지는 일해서 갚게." (200 크레딧)', cond: { min: { credits: 200 } }, lockedHint: '크레딧이 부족하다', effect: { res: { credits: -200 }, recruit: 'miro', affinity: { miro: 1 }, set: ['miro_debt_open'], log: '미로의 빚 절반을 갚아 주고 기관사로 데려왔다.' }, next: 'half' },
          { text: '못 본 척 지나간다.', effect: { set: ['miro_ignored'] }, next: 'ignore' },
        ],
      },
      paid: { speaker: 'miro', text: '"진짜로 낸 거예요? 처음 보는 사람 빚을? …좋아요. 이 빚은 엔진으로 갚을게요."', next: 'end' },
      bluff: { text: '서윤이 한 발 나서자 수금원들의 표정이 변한다. 군인의 눈빛을 알아본 것이다. "고리상회는 잊지 않는다, 카탄."', next: 'end' },
      half: { speaker: 'miro', text: '"절반이라도 어디예요. 엔진 앞에서는 제가 최고거든요."', next: 'end' },
      ignore: { text: '등 뒤에서 공구 떨어지는 소리가 들린다. 당신은 돌아보지 않는다.' },
      end: {
        speaker: 'miro',
        text: '"참, 엔진 개조할 때 저한테 맡기세요. 조선소 놈들 바가지 다 알거든요. 그리고 가스 행성 옆을 지나면 말해요. 수소 퍼 담는 건 제 전문이에요."',
      },
    },
  },
  {
    id: 'callisto_miro_late', title: '다시 찾은 정비소', trigger: 'dock', at: 'callisto', once: false,
    cond: { flag: 'miro_ignored', notCrew: 'miro' },
    start: 'a',
    nodes: {
      a: {
        speaker: 'miro',
        text: '빌린 렌치 하나를 든 미로가 당신을 노려본다. "그때 그냥 지나간 함장님이네. …그래도 기관사 필요하죠? 선불 150."',
        choices: [
          { text: '150 크레딧을 건넨다.', cond: { min: { credits: 150 } }, lockedHint: '크레딧이 부족하다', effect: { res: { credits: -150 }, recruit: 'miro', unset: ['miro_ignored'], set: ['miro_debt_open'], log: '선불 150 크레딧을 주고 기관사 미로를 고용했다.' } },
          { text: '"다음에요."' },
        ],
      },
    },
  },

  // ───────────────────────────── 프록시마: 서윤의 과거
  {
    id: 'proxima_patrol', title: '프록시마 검문소', trigger: 'dock', at: 'proxima_b', priority: 50,
    cond: { crew: 'seoyun' },
    start: 'a',
    nodes: {
      a: { text: '인류 최초의 성간 개척지. 붉은 별빛을 막는 차폐 돔 아래로 밀밭이 펼쳐져 있다.\n입항 검문을 하던 연합 장교가 함교 뒤편의 서윤을 보고 멈춘다.', next: 'b' },
      b: { speaker: '류 중령', text: '"…한서윤 중위? 제7함대의 유일한 생존자가 왜 민간선에 타고 있지?"', next: 'c' },
      c: { speaker: 'seoyun', text: '서윤의 얼굴이 하얗게 질린다. "오랜만입니다, 류 중령님. 이제 중위가 아닙니다."', next: 'd' },
      d: {
        speaker: '류 중령',
        text: '"함대 전체가 로스 154에서 사라졌는데 너만 돌아왔다. 군사재판은 너를 겁쟁이라고 했지. 나는 아직도 그날 무슨 일이 있었는지 모르겠군."',
        choices: [
          { text: '"그녀는 내 항해사입니다. 검문을 계속하시죠."', effect: { affinity: { seoyun: 2 } }, next: 'e' },
          { text: '"무슨 일이 있었는지, 저도 알고 싶군요." (서윤을 바라본다)', effect: { affinity: { seoyun: -1 } }, next: 'e' },
        ],
      },
      e: {
        speaker: '류 중령',
        text: '그가 서류에 도장을 찍는다. "로스 154는 바너드 별에서 5.5광년이다. 다시 가 볼 생각이라면… 이번엔 돌아와라, 한 중위."',
        effect: { set: ['seoyun_secret_known'], log: '프록시마에서 서윤이 제7함대의 유일한 생존자라는 사실을 알게 됐다. 함대는 로스 154에서 사라졌다.' },
      },
    },
  },

  // ───────────────────────────── 로스 154: 제7함대
  {
    id: 'fleet_wreck', title: '제7함대의 무덤', trigger: 'arrive', at: 'ross154', priority: 50,
    start: 'a',
    nodes: {
      a: { text: '알려진 행성 하나 없는 붉은 플레어 별. 그 곁에 부서진 전함들이 조용히 떠 있다. 지구연합의 문장이 그을린 채 남아 있다.', next: 'b' },
      b: {
        speaker: 'seoyun', cond: { crew: 'seoyun' }, elseNext: 'salvage',
        text: '서윤이 조종간을 잡은 손을 떨고 있다. "기함 아스트라예요. 제 함장님이 타고 계셨던 배."',
        choices: [
          { text: '"준비되면 들어가요. 기다릴게요."', effect: { affinity: { seoyun: 2 } }, next: 'd' },
          { text: '"진실을 알아야 해요." 블랙박스를 직접 재생한다.', next: 'd' },
        ],
      },
      d: {
        speaker: '아스트라 함장 (기록)',
        text: '"사령부 명령: 미확인 신호원을 무력화하라. …저건 공격이 아니다. 저건 노래다. 한 중위, 정찰기를 돌려라. 명령이다. 살아서 이걸 전해라."\n그 뒤로는 플레어가 휩쓰는 잡음뿐이다.',
        next: 'e',
      },
      e: {
        speaker: 'seoyun',
        text: '"저는 도망친 게 아니었어요. 함장님이 저를 보내신 거예요. 함대는 신호를 쫓다 플레어 폭풍에 휩쓸렸고요. …3년 동안 아무도 제 말을 안 믿었어요."',
        choices: [
          { text: '"이 기록이면 당신의 이름을 되찾을 수 있어요."', effect: { set: ['seoyun_proof'], affinity: { seoyun: 3 }, discover: 'seventh_fleet', fame: 5, log: '제7함대 기함의 블랙박스를 회수했다. 서윤은 함장의 명령으로 살아 돌아온 것이었다.' }, next: 'salvage' },
          { text: '"이름보다 중요한 건 당신이 살아 있다는 거예요."', effect: { set: ['seoyun_proof'], affinity: { seoyun: 2 }, discover: 'seventh_fleet', fame: 5, log: '제7함대 기함의 블랙박스를 회수했다.' }, next: 'salvage' },
        ],
      },
      salvage: {
        text: '잔해 사이에 멀쩡한 군용 위상 코일이 보인다. 장거리 도약용으로 개조된 물건이다.',
        choices: [
          { text: '미로, 떼어 낼 수 있겠어?', cond: { crew: 'miro' }, lockedHint: '군용 코일을 다룰 기관사가 없다', effect: { upgrade: { drive: 2 }, set: ['coil_taken'], affinity: { miro: 1 }, log: '미로가 제7함대 잔해의 군용 코일로 여명호의 엔진을 Mk3급으로 끌어올렸다.' }, next: 'coil' },
          { text: '그냥 둔다. 이건 그들의 무덤이다.', next: 'end' },
        ],
      },
      coil: { speaker: 'miro', text: '"함대 분들, 잠깐만 빌릴게요. 꼭 멀리까지 데려갈게요." 엔진 소리가 한층 깊어진다.', next: 'end' },
      end: { text: '잔해를 떠나며 서윤이 함교 창에 손을 얹는다. 아무 말 없이, 경례.', effect: { set: ['fleet_seen'] } },
    },
  },
  {
    id: 'fleet_salvage_late', title: '다시 찾은 잔해', trigger: 'arrive', at: 'ross154', once: false,
    cond: { flag: 'fleet_seen', crew: 'miro', notFlag: 'coil_taken' },
    start: 'a',
    nodes: {
      a: {
        text: '군용 위상 코일이 아직 잔해 속에 있다.',
        choices: [
          { text: '미로에게 코일을 맡긴다.', effect: { upgrade: { drive: 2 }, set: ['coil_taken'], log: '미로가 제7함대 잔해의 코일로 엔진을 개조했다.' } },
          { text: '그냥 지나간다.' },
        ],
      },
    },
  },

  // ───────────────────────────── 로스 128: 끝등불
  {
    id: 'bori_tavern', title: '끝등불의 주점', trigger: 'dock', at: 'ross128_b', priority: 50,
    start: 'a',
    nodes: {
      a: { text: '전초기지 유일의 주점 "마지막 불빛". 벽에는 돌아오지 않은 함장들의 사진이 빼곡하다. 그중 하나가 강도현이다.', next: 'b' },
      b: {
        speaker: '보리 할머니',
        text: '⟪바 뒤의 노파가 당신 옷깃의 여명호 휘장을 본다. "…그 배를 몰고 온 사람이 있을 줄 알았지.|바 뒤의 노파가 당신을 오래 본다. "…도현이 항로를 쫓는 사람이 또 왔구먼.⟫ 도현이는 여기서 마지막 보급을 하고 떠났어. 내 딸 하린이도 [여명호]의 의사였고."',
        next: 'c',
      },
      c: {
        speaker: '보리 할머니',
        text: '"떠나기 전날 밤 도현이가 이상한 소리를 했어. 300년 전 지구 사람들이 음악을 실어 보낸 별이 있대. 답장은 오지 않았지만 대신 다른 게 대답했다고. 거기에 부표를 남겨 두겠다더군."',
        effect: { set: ['heard_luyten'], log: '보리 할머니: 강 함장은 "300년 전 지구가 음악을 보낸 별"에 부표를 남겼다고 한다.' },
        choices: [
          { text: '"따님도 함께 떠났군요."', next: 'd' },
          { text: '"고맙습니다. 반드시 무언가를 찾아오겠습니다."', next: 'e' },
        ],
      },
      d: { speaker: '보리 할머니', text: '"손녀 하나 남겨 두고. 그 애가 요즘 자꾸 이상한 노래를 불러. 꿈에서 들었대나."', effect: { set: ['heard_noa'] }, next: 'e' },
      e: { speaker: 'elias', cond: { crew: 'elias' }, text: '엘리아스가 속삭인다. "2017년 \'소나르 콜링\' 메시지예요! 수신 대상은 루이텐 별의 행성 GJ 273 b였어요. 프로키온 바로 옆이에요."' },
    },
  },
  {
    id: 'ev_stowaway', title: '화물칸의 밀항자', trigger: 'travel', priority: 10,
    cond: { done: 'bori_tavern', notCrew: 'noa', notFlag: 'noa_refused' },
    start: 'a',
    nodes: {
      a: { speaker: 'miro', cond: { crew: 'miro' }, elseNext: 'a2', text: '"함장님! 화물칸에 쥐가… 아니, 사람이 있어요!"', next: 'b' },
      a2: { text: '화물칸에서 덜컹 소리가 난다. 식량 상자 사이에 누군가 웅크리고 있다.', next: 'b' },
      b: {
        speaker: 'noa',
        text: '열다섯 살쯤 된 소녀가 기어 나온다. 손에는 반쯤 먹은 건빵.\n"나는 노아. 끝등불에서 왔어. 돌려보내도 또 탈 거야. ⟪이 배가 엄마한테 간다는 거 알아.|이 배가 강도현 함장님 항로를 쫓는다는 거 알아.⟫ 우리 엄마 이름은 하린. [여명호]의 의사였어."',
        choices: [
          { text: '"…보리 할머니의 손녀구나. 같이 가자."', effect: { recruit: 'noa', affinity: { noa: 2 }, log: '밀항자 노아를 발견했다. [여명호]의 옛 의사 하린의 딸이었다.' }, next: 'd' },
          { text: '"위험한 항해야. 대신 내 말은 꼭 들어야 해."', effect: { recruit: 'noa', affinity: { noa: 1 }, log: '밀항자 노아를 승무원으로 받아들였다.' }, next: 'd' },
          { text: '"끝등불로 돌려보낼게. 여긴 아이가 올 곳이 아니야."', effect: { set: ['noa_refused'], log: '밀항자 노아를 끝등불로 돌려보냈다.' }, next: 'e' },
        ],
      },
      d: { speaker: 'noa', text: '"약속할게! 그리고 나, 가끔 별에서 노래가 들려. 그런 데 지나가면 알려 줄게."' },
      e: { speaker: 'noa', text: '노아가 아무 말 없이 고개를 끄덕인다. 하지만 눈은 관측창 너머에서 떨어지지 않는다.' },
    },
  },
  {
    id: 'noa_second_chance', title: '다시 만난 노아', trigger: 'dock', at: 'ross128_b', once: false,
    cond: { flag: 'noa_refused', notCrew: 'noa' },
    start: 'a',
    nodes: {
      a: {
        speaker: 'noa',
        text: '부두 끝에서 노아가 짐 가방을 끌어안고 있다. "할머니가 허락했어. 진짜야. 이번엔 정식으로 태워 줘."',
        choices: [
          { text: '"좋아. 이번엔 정식 승무원이다."', effect: { recruit: 'noa', affinity: { noa: 2 }, unset: ['noa_refused'], log: '보리 할머니의 허락을 받고 노아를 태웠다.' } },
          { text: '"미안하다, 아직은 안 돼."' },
        ],
      },
    },
  },

  // ───────────────────────────── 루이텐 b: 강도현의 부표
  {
    id: 'kang_buoy', title: '2017년의 메시지', trigger: 'survey', at: 'luyten_b', priority: 50,
    start: 'a',
    nodes: {
      a: { text: '궤도에 [여명호]의 구조 신호 부표가 떠 있다. 부표 옆에는 더 오래된 무언가가 함께 돌고 있다. 지구에서 온 전파를 받아 적은 듯한, 손바닥만 한 금속판.', next: 'b' },
      b: {
        speaker: '강도현 (기록)',
        text: '"[여명호]를 타고 온 누군가에게. 2017년 지구가 이 행성에 음악을 보냈다. 답장은 없었다. 대신 그 신호를 엿들은 누군가가, 수백 년 동안 같은 노래를 되돌려 보내고 있었다. 에코는 구조 신호가 아니다. 초대다."',
        next: 'c',
      },
      c: {
        speaker: '강도현 (기록)',
        text: '"초대장을 읽으려면 셋이 필요하다. 고래자리에서 노래를, 가장 늙은 별에서 문법을, 인디언자리에서 등대를. 나는 등대의 불씨를 찾지 못해 다른 길로 간다. …미안하다, 그리고 고맙다."',
        effect: { discover: 'kang_buoy', fame: 6, log: '루이텐 b에서 강 함장의 부표를 찾았다. 에코는 초대장이며, 읽으려면 고래자리의 노래, 가장 늙은 별의 문법, 인디언자리의 등대가 필요하다.' },
        next: 'd',
      },
      d: { speaker: 'elias', cond: { crew: 'elias' }, text: '"고래자리라면 타우나 YZ 고래… 가장 늙은 별은 아마 은하 헤일로에서 온 캅테인 별이에요. 110억 살이거든요. 인디언자리는 엡실론 인디, 작년에 거대 행성이 찍힌 그 별이고요." 그는 이미 노트에 지도를 그리고 있다.' },
    },
  },

  // ───────────────────────────── YZ 고래 b: 별의 노래
  {
    id: 'star_song', title: '별의 노래', trigger: 'survey', at: 'yzceti_b', priority: 50,
    start: 'a',
    nodes: {
      a: {
        text: 'YZ 고래 b가 별의 자기장을 휘저을 때마다 전파 펄스가 터져 나온다. 21세기 천문학자들이 처음 잡았던 바로 그 신호다.\n그런데 펄스 사이사이에 다른 것이 섞여 있다. 선율이다.',
        effect: { discover: 'star_song' },
        next: 'b',
      },
      b: { speaker: 'elias', cond: { crew: 'elias' }, text: '"에코랑 같은 어휘예요! 이 행성이 에코를 반사하고 있어요. 아니, 받아 적고 있는 건지도 몰라요."', next: 'c' },
      c: {
        text: '관측창 앞에서 누군가 노래를 따라 부르는 소리가 들린다.',
        choices: [
          { text: '노래하는 노아에게 간다.', cond: { crew: 'noa' }, next: 'noa' },
          { text: '엘리아스에게 선율을 복원해 달라고 한다.', cond: { crew: 'elias', notCrew: 'noa', affinity: { id: 'elias', min: 4 } }, lockedHint: '엘리아스와의 신뢰가 더 필요하다', next: 'elias' },
          { text: '…착각인가. 녹음만 해 둔다.', cond: { notCrew: 'noa' }, next: 'none' },
        ],
      },
      noa: {
        speaker: 'noa',
        text: '노아가 관측창에 손을 대고 노래하고 있다. 꿈속에서 들었다던 그 선율이다. 그녀의 노래가 송신기에 실려 나가자 펄스의 박자가 바뀐다. 대답하듯이.',
        effect: { set: ['key_song'], affinity: { noa: 2, elias: 1 }, fame: 5, log: '노아의 노래에 YZ 고래 b의 펄스가 대답했다. 고래자리의 노래를 얻었다.' },
      },
      elias: {
        speaker: 'elias',
        text: '엘리아스가 사흘 밤을 새워 펄스 사이의 선율만 골라낸다. "완벽하진 않아요. 하지만 이게 노래예요."',
        effect: { set: ['key_song'], affinity: { elias: 1 }, fame: 4, res: { food: -6 }, log: '엘리아스가 YZ 고래 b의 펄스에서 선율을 복원했다. 고래자리의 노래를 얻었다.' },
      },
      none: {
        text: '녹음은 했지만 무언가 빠져 있다. 이 노래를 아는 사람, 혹은 이 노래를 끝까지 들어 줄 사람이 있다면 좋을 텐데.',
        effect: { set: ['song_heard'] },
      },
    },
  },
  {
    id: 'star_song_retry', title: '다시 듣는 노래', trigger: 'arrive', at: 'yzceti', once: false,
    cond: { flag: 'song_heard', notFlag: 'key_song' },
    start: 'a',
    nodes: {
      a: {
        text: '수신기가 다시 그 펄스를 잡는다.',
        choices: [
          { text: '노아에게 들려준다.', cond: { crew: 'noa' }, lockedHint: '이 노래를 아는 사람이 없다', effect: { set: ['key_song'], affinity: { noa: 2 }, fame: 5, log: '노아가 YZ 고래의 펄스에 노래로 대답했다. 고래자리의 노래를 얻었다.' }, next: 'b' },
          { text: '엘리아스에게 맡긴다.', cond: { crew: 'elias', affinity: { id: 'elias', min: 4 } }, lockedHint: '엘리아스와의 신뢰가 더 필요하다', effect: { set: ['key_song'], fame: 4, log: '엘리아스가 펄스에서 선율을 복원했다.' }, next: 'b' },
          { text: '지금은 지나간다.' },
        ],
      },
      b: { text: '펄스의 박자가 바뀐다. 이번엔 분명히 들었다. 대답이다.' },
    },
  },

  // ───────────────────────────── 캅테인 b: 유리 기록보관소
  {
    id: 'glass_archive', title: '유리 기록보관소', trigger: 'survey', at: 'kapteyn_b', priority: 50,
    start: 'a',
    nodes: {
      a: {
        text: '학계가 "있는지조차 의심스럽다"던 행성은 있었다. 그리고 행성 전체가 투명한 결정으로 덮여 있다.\n은하보다 오래된 별 곁에서, 발밑의 결정들이 빛을 머금었다가 천천히 풀어놓는다. 기억을 재생하듯이.',
        next: 'b',
      },
      b: {
        text: '결정 깊은 곳에 장면이 비친다. 별과 별 사이에 걸린 거대한 고리들. 그 고리를 지나가는 수없이 많은 배들. 누군가 이 우주를 항해했다. 아주 오래전에.',
        effect: { discover: 'glass_archive', fame: 6, cargo: { relic: 1 } },
        next: 'c',
      },
      c: {
        speaker: 'elias', cond: { crew: 'elias' }, elseNext: 'none',
        text: '"여기요!" 엘리아스가 결정 하나의 무늬를 가리킨다. "에코의 반복 구조와 같은 배열이에요. 기호와 소리가 짝지어져 있어요. 이건… 사전이에요!"',
        choices: [
          { text: '"시간은 충분히 줄게요. 해독해 봐요."', effect: { set: ['key_grammar'], affinity: { elias: 2 }, res: { food: -8 }, log: '엘리아스가 캅테인 b의 결정에서 에코의 문법을 찾아냈다. 가장 늙은 별의 문법을 얻었다.' }, next: 'd' },
        ],
      },
      d: { speaker: 'elias', text: '나흘 밤을 새운 끝에 엘리아스가 노트를 덮는다. "첫 문장을 읽었어요. \'길은 열려 있다.\'"' },
      none: { text: '빛의 무늬를 촬영해 두었지만 뜻은 알 수 없다. 이걸 읽을 수 있는 사람이 있다면 좋을 텐데.', effect: { set: ['archive_seen'] } },
    },
  },
  {
    id: 'glass_archive_retry', title: '다시 찾은 유리정원', trigger: 'arrive', at: 'kapteyn', once: false,
    cond: { flag: 'archive_seen', crew: 'elias', notFlag: 'key_grammar' },
    start: 'a',
    nodes: {
      a: {
        speaker: 'elias',
        text: '"함장님, 그 결정 행성이요. 제가 읽어 볼게요."',
        choices: [
          { text: '"부탁해요."', effect: { set: ['key_grammar'], affinity: { elias: 2 }, res: { food: -8 }, fame: 3, log: '엘리아스가 캅테인 b의 결정에서 에코의 문법을 찾아냈다.' }, next: 'b' },
          { text: '"다음에 오죠."' },
        ],
      },
      b: { speaker: 'elias', text: '"\'길은 열려 있다.\' 이게 첫 문장이에요."' },
    },
  },

  // ───────────────────────────── 엡실론 인디: 침묵의 등대
  {
    id: 'silent_beacon', title: '침묵의 등대', trigger: 'survey', at: 'epsind_ab', priority: 50,
    start: 'a',
    nodes: {
      a: {
        text: '영하에 가까운 차가운 거대 행성. 21세기에 JWST가 처음 찍은 그 행성의 궤도 위에 검은 탑이 떠 있다. 높이가 10킬로미터는 된다. 표면에 불 꺼진 창 같은 구멍들이 줄지어 있다.',
        effect: { discover: 'silent_beacon' },
        next: 'b',
      },
      b: { text: '탑 밑동에 전력 접속구가 있다. 고대의 장치지만 원리는 단순해 보인다. 에너지만 흘려 넣으면 된다.\n강 함장이 끝내 찾지 못했다던 "불씨"가 이것이었을까.', next: 'c' },
      c: {
        text: '어떻게 할까?',
        choices: [
          { text: '미로에게 맡긴다.', cond: { crew: 'miro' }, lockedHint: '고대 장치를 다룰 기관사가 없다', next: 'miro' },
          { text: '여명호의 연료를 직접 흘려 넣는다. (연료 15)', cond: { min: { fuel: 15 } }, lockedHint: '연료가 부족하다', effect: { res: { fuel: -15 } }, next: 'lit' },
          { text: '지금은 그냥 떠난다.', effect: { set: ['beacon_seen'] } },
        ],
      },
      miro: { speaker: 'miro', text: '"와… 이거 위상 엔진이랑 원리가 같아요. 누가 만든 건지 몰라도 천재네. 연료 안 쓰고 엔진 공명만으로 켜 볼게요."', effect: { affinity: { miro: 2 } }, next: 'lit' },
      lit: {
        text: '탑의 창들이 아래서부터 하나씩 켜진다. 꼭대기에서 하얀 빛이 물병자리 방향으로 뻗어 나간다.\n동시에 여명호의 엔진이 공명하며 낯선 데이터를 받아들인다. 위상 코일을 이렇게 감으면, 훨씬 멀리 뛸 수 있다는 설계도.',
        effect: { set: ['key_path', 'resonance_blueprint'], fame: 6, log: '인디언자리 엡실론의 고대 등대에 불을 밝혔다. 엔진이 공명 드라이브 설계도를 받아들였다.' },
        next: 'd',
      },
      d: { speaker: 'miro', cond: { crew: 'miro' }, text: '"함장님, 이거 22광년까지 뛸 수 있는 설계예요! 고급 조선소에 가면 달 수 있어요. 돈은 좀 들겠지만요."' },
    },
  },
  {
    id: 'silent_beacon_retry', title: '다시 찾은 등대', trigger: 'arrive', at: 'epsind', once: false,
    cond: { flag: 'beacon_seen', notFlag: 'key_path' },
    start: 'a',
    nodes: {
      a: {
        text: '불 꺼진 등대가 여전히 기다리고 있다.',
        choices: [
          { text: '미로에게 맡긴다.', cond: { crew: 'miro' }, lockedHint: '고대 장치를 다룰 기관사가 없다', next: 'lit' },
          { text: '연료를 흘려 넣는다. (연료 15)', cond: { min: { fuel: 15 } }, lockedHint: '연료가 부족하다', effect: { res: { fuel: -15 } }, next: 'lit' },
          { text: '떠난다.' },
        ],
      },
      lit: { text: '등대에 불이 들어오고, 엔진이 공명 드라이브 설계도를 받아들인다.', effect: { set: ['key_path', 'resonance_blueprint'], fame: 6, log: '침묵의 등대에 불을 밝히고 공명 드라이브 설계도를 얻었다.' } },
    },
  },

  // ───────────────────────────── 까마귀 둥지
  {
    id: 'crow_den', title: '까마귀 둥지', trigger: 'dock', at: 'uvceti_crow', priority: 50,
    start: 'a',
    nodes: {
      a: { text: '플레어가 번쩍일 때마다 녹슨 채굴 기지의 검은 깃발이 드러난다. 무장한 소형선 세 척이 여명호를 둘러싼다.', next: 'b' },
      b: {
        speaker: '진 카스텔',
        text: '화면에 흉터 난 여자가 나타난다. "까마귀 둥지에 온 걸 환영해. 입항료 150. 싫으면 돌아가."',
        choices: [
          { text: '입항료를 낸다. (150 크레딧)', cond: { min: { credits: 150 } }, lockedHint: '크레딧이 부족하다', effect: { res: { credits: -150 }, rep: { pirate: 1 } }, next: 'deal' },
          { text: '"고리상회가 여기랑 거래하나?"', cond: { crew: 'miro' }, lockedHint: '이곳 사정을 아는 사람이 없다', effect: { affinity: { miro: 2 }, rep: { pirate: 2 } }, next: 'miro' },
          { text: '포위를 뚫고 강제로 접현한다.', effect: { res: { hull: -10 }, rep: { pirate: -1 } }, battle: 'crow_assault', next: 'fight', lose: 'fight_lost' },
        ],
      },
      miro: { speaker: '진 카스텔', text: '"꼬마 미로? 고리상회 놈들한테 빚졌다던? 하하, 그 녀석들 내 손님이야. 친구 배는 공짜다."', next: 'deal' },
      fight: { text: '부두를 지키던 해적들이 하나둘 무기를 내려놓는다. 진 카스텔이 박수를 친다. "배짱은 인정하지."', effect: { fame: 2 }, next: 'deal' },
      fight_lost: { text: '해적들에게 둘러싸여 무릎을 꿇었다. 진 카스텔이 웃음을 터뜨린다. "배짱만은 인정하지. 입항료는 받아 둘게."', next: 'deal' },
      deal: {
        speaker: '진 카스텔',
        text: '"우리 쪽 조선소는 연합에서 안 파는 것도 판다. 그리고 공짜로 하나 알려 주지. 인디언자리 쪽, 얼음처럼 차가운 거인 행성 궤도에 검은 탑이 있어. 우리 애들은 무서워서 근처에도 안 가."',
        effect: { set: ['heard_beacon'] },
      },
    },
  },

  // ───────────────────────────── 소문들 (항구 소식)
  {
    id: 'rumor_tauceti', title: '자유항 술집의 소문', trigger: 'dock', at: 'tauceti_disk',
    start: 'a',
    nodes: {
      a: { speaker: '술 취한 화물선 선장', text: '"YZ 고래 알지? 여기서 1.6광년. 거기 지나가면 무전기에서 노래가 나와. 진짜라니까. 행성이 별을 긁는 소리라나 뭐라나."', effect: { set: ['heard_song'] } },
    },
  },
  {
    id: 'rumor_epseri', title: '연구소 휴게실', trigger: 'dock', at: 'epseri_belt',
    start: 'a',
    nodes: {
      a: { speaker: '연구원 미나', text: '"캅테인 별 아세요? 은하 바깥 헤일로에서 온 110억 살짜리 별이요. 거기 행성이 있느냐 없느냐로 300년째 싸우고 있어요. 누가 직접 가서 보면 끝날 텐데."', effect: { set: ['heard_kapteyn'] } },
    },
  },
  {
    id: 'titan_probe', title: '호숫가의 탐사선', trigger: 'survey', at: 'titan',
    start: 'a',
    nodes: {
      a: { text: '메탄 호숫가에 오래된 회전익 탐사선이 쓰러져 있다. 300년 전 인류가 처음 다른 세계의 하늘을 날게 했던 기계. 동체에 희미하게 글자가 남아 있다.\n"처음 본 사람은 우리다."', effect: { fame: 2, log: '타이탄의 메탄 호숫가에서 300년 전 탐사선을 보았다.' } },
    },
  },

  // ───────────────────────────── 트라피스트-1 (1장 결말)
  {
    id: 'echo_finale', title: '에코', trigger: 'arrive', at: 'trappist1', priority: 100,
    start: 'a',
    nodes: {
      a: {
        text: '20광년이 넘는 도약 끝에 여명호가 실체화한다. 목성보다 조금 큰 붉은 별 곁에 일곱 행성이 줄지어 있다. 모두 수성 궤도보다 안쪽, 서로의 하늘에 달처럼 크게 떠 있다.\n그리고 그 사이에 별빛을 휘감은 거대한 고리 하나.',
        effect: { discover: 'echo_gate', fame: 10 },
        next: 'b',
      },
      b: {
        speaker: '강도현 (기록)',
        text: '고리 가장자리에 [여명호]의 탐사정이 붙어 있다. 기록 장치에서 강도현 함장의 목소리가 흘러나온다.\n"이 고리는 문이다. 별과 별을 잇는. 우리는 문을 지나 다음 별로 간다. [여명호]의 부호를 신호에 실어 두마. 언젠가 다음 항해자가 오도록."',
        next: 'c',
      },
      c: {
        text: '고리가 노래한다. 23시간 7분마다 반복되던 그 노래. 이제는 대답을 기다리는 것처럼 들린다.',
        choices: [
          { text: '엘리아스에게 대답을 맡긴다.', cond: { crew: 'elias', flag: 'key_grammar' }, lockedHint: '에코의 문법을 아는 사람이 없다', next: 'answer' },
          { text: '그저 바라본다.', next: 'silent' },
        ],
      },
      answer: {
        speaker: 'elias',
        text: '엘리아스가 떨리는 손으로 송신기를 잡는다. "캅테인의 사전으로 문장을 만들 수는 있어요. 그런데 그 문장을 노래로 불러야 해요."',
        choices: [
          { text: '"노아, 불러 줄래?"', cond: { crew: 'noa', flag: 'key_song' }, lockedHint: '그 노래를 부를 사람이 없다', next: 'noa_sing' },
          { text: '"YZ 고래에서 얻은 선율을 써요."', cond: { flag: 'key_song' }, lockedHint: '노래를 얻지 못했다', next: 'record' },
          { text: '"문장만이라도 보내 봐요."', next: 'partial' },
        ],
      },
      noa_sing: {
        speaker: 'noa',
        text: '노아가 송신기 앞에 선다. 숨을 고르고, 꿈속에서 들었던 노래를 부른다. 엘리아스의 문장이 그 선율 위에 실린다.\n"우리는 여기 있다. 우리도 항해하고 싶다."',
        effect: { affinity: { noa: 2, elias: 1 } },
        next: 'noa_mom',
      },
      noa_mom: {
        speaker: '하린 (기록)',
        text: '고리가 대답한다. 그리고 탐사정에서 또 하나의 녹음이 재생된다. 여자의 목소리.\n"노아. 이걸 듣는다면 너도 그 노래를 기억하는 거구나. 엄마는 문 너머에 있어. 언젠가 너의 배로 오렴."',
        effect: { set: ['noa_mother_msg'] },
        next: 'open',
      },
      record: { text: '엘리아스가 YZ 고래의 선율 위에 문장을 실어 송신한다. 잠시 후, 고리가 천천히 대답한다.', next: 'open' },
      partial: { text: '문장만 실린 신호가 고리로 날아간다. 고리는 잠시 깜빡이더니 짧게 대답한다. 아직 완전히 이해되지 않은 대답이다.', effect: { set: ['echo_partial'] }, next: 'partial_end' },
      open: {
        text: '고리 안쪽의 물결이 잔잔해지고, 함교의 모든 화면에 별지도가 펼쳐진다. 수백 개의 고리, 수천 개의 별. 대부분 아직 아무도 가 보지 못한 곳이다.\n별지도의 빈칸이 한순간에 은하 전체로 넓어진다.',
        effect: { set: ['echo_open', 'galactic_chart'], fame: 15 },
        next: 'epilogue',
      },
      partial_end: { text: '고리는 열리지 않았다. 하지만 대답은 있었다. 누군가 저 너머에서 듣고 있다.\n노래와 문법, 모든 열쇠를 모은 다음 다시 오기로 한다.', next: 'epilogue' },
      silent: { text: '당신은 고리를 오래 바라본다. 대답할 말을 아직 모른다. 하지만 이것이 시작이라는 건 안다.', effect: { set: ['echo_partial'] }, next: 'epilogue' },
      epilogue: { text: '함교에 승무원들이 모여 있다.', next: 'ep_voyager' },
      ep_voyager: { speaker: 'voyager', cond: { hero: 'voyager' }, elseNext: 'ep_empire', text: '"스승님. 다음 항해자, 여기 왔어요." 당신은 탐사정의 녹음기를 가만히 쥔다. 문 너머 어딘가에서 그가 웃고 있을 것 같다.', next: 'ep_seoyun' },
      ep_empire: { speaker: 'empire', cond: { hero: 'empire' }, elseNext: 'ep_union', text: '"에코에 대답한 배." 세라핀이 장부에 한 줄을 적는다. "이 문이 누구 것인지는 아직 적지 않겠어. 하지만 처음 본 건 화성이야."', next: 'ep_seoyun' },
      ep_union: { speaker: 'union', cond: { hero: 'union' }, elseNext: 'ep_android', text: '레안이 렌즈를 벗고 고리를 맨눈으로 본다. "이건 어느 한 나라 것이 될 수 없어요. 조약에 한 줄 더 넣어야겠네요. 문은 모두의 것이다."', next: 'ep_seoyun' },
      ep_android: { speaker: 'android', cond: { hero: 'android' }, elseNext: 'ep_nomad', text: '"함장님의 목소리 지문과 일치합니다." 이음이 탐사정에 손을 얹는다. "다음 항해자가 왔습니다. …저였습니다. 이것도 농담이 됩니까?"', next: 'ep_seoyun' },
      ep_nomad: { speaker: 'nomad', cond: { hero: 'nomad' }, elseNext: 'ep_freeport', text: '아라가 손목의 매듭을 고리 쪽으로 들어 올린다. "메아리호도 이 노래를 따라왔을까요? 그렇다면 문 너머에도 우리 줄이 있겠네요."', next: 'ep_seoyun' },
      ep_freeport: { speaker: 'freeport', cond: { hero: 'freeport' }, elseNext: 'ep_seoyun', text: '바루가 휘파람을 분다. "지구도 화성도 아직 모르는 항로라. 밀수꾼한테 이보다 좋은 소식이 있나. …농담이야. 반쯤은."', next: 'ep_seoyun' },
      ep_seoyun: { speaker: 'seoyun', cond: { crew: 'seoyun' }, text: '"돌아가면 류 중령님께 제7함대 이야기를 할 거예요. 그다음엔… 함장 배에서 계속 별을 읽어도 되죠?"', next: 'ep_miro' },
      ep_miro: { speaker: 'miro', cond: { crew: 'miro' }, text: '미로가 고리를 넋 놓고 본다. "저 문, 엔진으로 치면 엄청난 물건이에요. 다음 항해 전에 여명호 좀 제대로 뜯어고쳐도 돼요?"', next: 'ep_elias' },
      ep_elias: { speaker: 'elias', cond: { crew: 'elias' }, text: '"학회 사람들 얼굴이 벌써 보이네요. 아니, 그보다… 이제 겨우 첫 단어를 읽었을 뿐이에요."', next: 'ep_noa' },
      ep_noa: { speaker: 'noa', cond: { crew: 'noa' }, text: '노아가 관측창에 이마를 댄다. "할머니한테 말해야지. 나 여기까지 왔다고. 다음엔 저 문 너머까지 갈 거라고."', next: 'final' },
      final: {
        text: '고리가 여명호의 연료 탱크를 가득 채워 준다. 돌아갈 길을 내주듯이.\n별지도의 빈칸은 여전히 끝없이 넓다. 그래서 가슴이 뛴다.\n\n— 1장 「에코의 항로」 끝 —',
        effect: { res: { fuel: 200, food: 40 }, endChapter: true, log: '트라피스트-1에서 에코의 근원 "항로의 문"에 도달했다. 1장 끝.' },
      },
    },
  },
];
