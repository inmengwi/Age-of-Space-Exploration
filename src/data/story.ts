import type { Scene } from '../types';

// Chapter 1 "에코의 항로": main story scenes (arrivals and port scenes).
// Speaker: crew id, a free-form name, or omitted for narration.

export const STORY: Scene[] = [
  // ───────────────────────────── 프롤로그: 루나 정거장
  {
    id: 'prologue', title: '프롤로그: 여명호', trigger: 'arrive', at: 'luna', priority: 100,
    start: 'a',
    nodes: {
      a: {
        text: '2341년. 인류가 태양계 바깥으로 첫 항로를 연 지 20년.\n별지도의 대부분은 아직 "미확인 영역"이라는 회색으로 칠해져 있고, 처음 그 회색을 걷어낸 함장의 이름이 별에 붙는 시대.',
        next: 'b',
      },
      b: {
        text: '루나 정거장 7번 부두. 낡은 탐사선 한 척이 정박해 있다. 여명호.\n10년 전 관문 너머로 떠났다가 돌아오지 않은 당신의 스승, 강도현 함장이 남긴 배다. 배는 빈 채로 무인 항법에 실려 돌아왔다. 승무원은 한 명도 없이.',
        next: 'c',
      },
      c: {
        speaker: '화성 성간학회 서신',
        text: '"함장께. 6개월 전부터 경계성운 너머에서 반복되는 신호가 잡히고 있습니다. 우리는 이것을 에코라 부릅니다.\n놀랍게도 신호 안에 여명호의 옛 식별 부호가 섞여 있습니다. 아레스 항의 학회 본부로 와 주십시오. 학장 아다 오세이."',
        next: 'd',
      },
      d: {
        text: '스승의 배가 부르는 신호. 당신은 서신을 접어 주머니에 넣는다.\n그때 부두 난간에 기대 있던 여자가 당신의 배를 올려다보며 말을 건다.',
        next: 'e',
      },
      e: {
        speaker: 'seoyun',
        text: '"여명호. 강도현 함장의 배죠? 경계성운까지 갈 배를 찾고 있었어요.\n항해사가 필요하지 않나요? 급료는 적게 받을게요. 대신 묻지 않았으면 하는 게 몇 가지 있어요."',
        choices: [
          {
            text: '"좋아요. 묻지 않겠습니다. 환영해요."',
            effect: { recruit: 'seoyun', affinity: { seoyun: 2 } },
            next: 'f',
          },
          {
            text: '"묻지 않을게요. 그래도 이름 정도는 알려 주세요."',
            effect: { recruit: 'seoyun', affinity: { seoyun: 1 } },
            next: 'f2',
          },
          {
            text: '"과거를 숨기는 사람을 태울 순 없어요. 왜 성운에 가려는 거죠?"',
            effect: { recruit: 'seoyun', affinity: { seoyun: -1 } },
            next: 'f3',
          },
        ],
      },
      f: {
        speaker: 'seoyun',
        text: '"…고마워요. 한서윤이에요. 별은 제가 읽을게요, 함장."',
        next: 'g',
      },
      f2: {
        speaker: 'seoyun',
        text: '"한서윤. 그거면 충분하죠?" 그녀가 처음으로 살짝 웃는다.',
        next: 'g',
      },
      f3: {
        speaker: 'seoyun',
        text: '그녀의 눈빛이 굳는다. "거기서 잃어버린 게 있어요. 지금은 그것만 말할게요.\n한서윤이에요. 마음에 안 들면 다음 항구에서 내려 줘요."',
        next: 'g',
      },
      g: {
        text: '여명호의 엔진이 10년 만에 깨어난다. 당신의 첫 항해가 시작된다.\n\n목표: 아레스 항의 화성 성간학회를 찾아가자.',
        effect: { set: ['prologue', 'main_echo'], log: '스승의 배 여명호를 물려받았다. 경계성운 너머의 신호 "에코"를 쫓아 아레스 항의 학회로 간다. 항해사 한서윤이 합류했다.' },
      },
    },
  },

  // ───────────────────────────── 아레스 항: 학회
  {
    id: 'ares_academy', title: '화성 성간학회', trigger: 'port', at: 'ares', priority: 50,
    cond: { flag: 'main_echo' },
    start: 'a',
    nodes: {
      a: {
        text: '붉은 사암으로 지은 학회 본부. 복도마다 미확인 영역의 지도가 걸려 있다.\n학장 아다 오세이가 당신을 맞는다.',
        next: 'b',
      },
      b: {
        speaker: '아다 오세이 학장',
        text: '"와 주셨군요. 에코는 23시간 7분마다 반복됩니다. 대부분은 우리가 해석할 수 없는 패턴이지만, 그 사이에 여명호의 식별 부호가 또렷하게 들어 있어요.\n학회는 탐사를 후원할 생각입니다. 관문 통행 허가도 써 드릴 수 있고요. 다만 조건이 하나 있습니다."',
        next: 'c',
      },
      c: {
        text: '학장이 창가를 가리킨다. 산더미 같은 노트에 파묻힌 젊은 남자가 혼잣말을 하고 있다.',
        next: 'd',
      },
      d: {
        speaker: '아다 오세이 학장',
        text: '"엘리아스 벤. 에코가 언어라고 주장하는 친구죠. 학회에선… 솔직히 골칫거리예요. 그를 데려가 주시면 후원장과 통행 허가를 드리겠습니다."',
        next: 'e',
      },
      e: {
        speaker: 'elias',
        text: '엘리아스가 고개를 번쩍 든다. "잠깐, 저 지금 짐짝 취급 받는 거죠? 상관없어요! 함장님, 에코는 잡음이 아니에요. 문법이 있어요. 반복되는 구조, 강세, 휴지… 누군가 말을 걸고 있다고요!"',
        choices: [
          {
            text: '"누군가 말을 건다면, 대답할 사람이 필요하겠네요. 같이 가요."',
            effect: { recruit: 'elias', affinity: { elias: 2 }, set: ['gate_permit', 'academy_contract'], res: { credits: 300 }, rep: { mars: 2 }, log: '학회의 후원을 받았다. 언어학자 엘리아스 벤이 합류했고, 관문 통행 허가와 300 크레딧을 받았다.' },
            next: 'f',
          },
          {
            text: '"짐짝이 아니라 학자로 태우겠습니다. 후원금은 그의 연구비로 쓰죠."',
            effect: { recruit: 'elias', affinity: { elias: 3 }, set: ['gate_permit', 'academy_contract'], res: { credits: 150 }, rep: { mars: 1 }, log: '학회의 후원을 받았다. 엘리아스 벤이 합류했다. 후원금 절반을 그의 연구비로 돌렸다.' },
            next: 'f2',
          },
          {
            text: '"조건부 후원은 사양하겠습니다. 길은 제가 찾죠."',
            effect: { set: ['refused_academy'], rep: { mars: -1 }, log: '학회의 조건을 거절했다. 관문 통행 허가는 다른 방법으로 구해야 한다.' },
            next: 'g',
          },
        ],
      },
      f: {
        speaker: 'elias',
        text: '"대답할 사람…! 그 말, 노트에 적어 둘게요." 그는 정말로 적는다.',
        next: 'h',
      },
      f2: {
        speaker: 'elias',
        text: '엘리아스가 잠시 말을 잃는다. "학자로… 네. 실망시키지 않을게요, 함장님."',
        next: 'h',
      },
      g: {
        speaker: '아다 오세이 학장',
        text: '"아쉽군요. 관문은 지구연합 소관이라 허가 없이는 못 지나갑니다. 칼리스토 쪽 사람들은… 다른 방법을 알지도 모르죠."',
        next: 'g2',
      },
      g2: {
        text: '학회를 나서는데 등 뒤에서 엘리아스가 외친다. "함장님! 마음 바뀌면 부두로 찾아오세요. 저는 어차피 여기서 할 일이 없거든요!"',
        effect: { set: ['elias_waiting'] },
      },
      h: {
        text: '학장이 성간 항로도를 건넨다. 태양계 끝, 헬리오포즈 관문까지 가는 길이 표시돼 있다.\n\n목표: 관문을 넘어 경계성운으로 가는 길을 찾자. 칼리스토 자유항에서 실력 좋은 기관사를 구할 수 있다는 소문이 있다.',
        effect: { set: ['heard_miro'] },
      },
    },
  },

  {
    id: 'ares_elias_late', title: '부두의 언어학자', trigger: 'port', at: 'ares', once: false,
    cond: { flag: 'elias_waiting', notCrew: 'elias' },
    start: 'a',
    nodes: {
      a: {
        speaker: 'elias',
        text: '부두 화물 상자 위에 엘리아스가 앉아 있다. "역시 오실 줄 알았어요. 후원장은 없지만, 저는 있어요. 데려가 주실래요?"',
        choices: [
          { text: '"타요. 당신 귀가 필요해요."', effect: { recruit: 'elias', affinity: { elias: 3 }, unset: ['elias_waiting'], log: '엘리아스 벤이 학회를 박차고 나와 합류했다.' } },
          { text: '"아직은 아니에요."' },
        ],
      },
    },
  },

  // ───────────────────────────── 칼리스토: 미로
  {
    id: 'callisto_miro', title: '뒷골목 정비소', trigger: 'port', at: 'callisto', priority: 50,
    start: 'a',
    nodes: {
      a: {
        text: '얼음 동굴을 파서 만든 자유항의 뒷골목. 기름 냄새가 나는 정비소 앞에서 덩치 큰 사내 둘이 누군가를 벽에 밀어붙이고 있다.',
        next: 'b',
      },
      b: {
        speaker: '고리상회 수금원',
        text: '"미로 카탄. 이자가 석 달째 밀렸어. 오늘 400 못 내면 네 공구를 전부 가져간다."',
        next: 'c',
      },
      c: {
        speaker: 'miro',
        text: '"공구 가져가면 무슨 수로 갚으라는 건데!" 벽에 붙은 젊은 기관사가 당신의 배 식별등을 힐끗 본다.\n"…저거 여명호 아냐? 3세대 위상 엔진 달린 그 배? 거기 함장님! 기관사 필요하지 않아요?"',
        choices: [
          {
            text: '빚을 대신 갚는다. (400 크레딧)',
            cond: { min: { credits: 400 } }, lockedHint: '크레딧이 부족하다',
            effect: { res: { credits: -400 }, recruit: 'miro', affinity: { miro: 3 }, rep: { jupiter: 1 }, set: ['miro_debt_paid'], log: '미로 카탄의 빚 400 크레딧을 대신 갚았다. 기관사 미로가 합류했다.' },
            next: 'paid',
          },
          {
            text: '서윤에게 눈짓한다. "이 사람은 이제 우리 승무원입니다."',
            cond: { crew: 'seoyun' }, lockedHint: '함께 나설 사람이 없다',
            effect: { recruit: 'miro', affinity: { miro: 2, seoyun: 1 }, rep: { jupiter: -2 }, set: ['miro_debt_open'], log: '서윤과 함께 고리상회 수금원들을 쫓아냈다. 기관사 미로가 합류했지만 빚은 그대로다.' },
            next: 'bluff',
          },
          {
            text: '"절반은 내가 내죠. 나머지는 이 친구가 일해서 갚을 겁니다." (200 크레딧)',
            cond: { min: { credits: 200 } }, lockedHint: '크레딧이 부족하다',
            effect: { res: { credits: -200 }, recruit: 'miro', affinity: { miro: 1 }, set: ['miro_debt_open'], log: '미로의 빚 절반을 갚아 주고 기관사로 데려왔다.' },
            next: 'half',
          },
          { text: '못 본 척 지나간다.', effect: { set: ['miro_ignored'] }, next: 'ignore' },
        ],
      },
      paid: {
        speaker: 'miro',
        text: '수금원들이 투덜대며 사라진다. 미로가 멍하니 당신을 본다. "진짜로 낸 거예요? 처음 보는 사람 빚을?\n…좋아요. 이 빚은 엔진으로 갚을게요. 여명호를 태양계에서 제일 빠른 배로 만들어 드리죠."',
        next: 'end',
      },
      bluff: {
        text: '서윤이 한 발 나서자 수금원들의 표정이 변한다. 군인의 눈빛을 알아본 것이다. 그들은 침을 뱉고 물러난다.\n"고리상회는 잊지 않는다, 카탄."',
        next: 'bluff2',
      },
      bluff2: {
        speaker: 'miro',
        text: '"하하… 저 사람들 진짜 안 잊어요. 근데 상관없어요. 어차피 여기선 끝났거든요. 잘 부탁해요, 함장님!"',
        next: 'end',
      },
      half: {
        speaker: 'miro',
        text: '"절반이라도 어디예요. 일해서 갚는 거, 자신 있어요. 엔진 앞에서는 제가 최고거든요."',
        next: 'end',
      },
      ignore: {
        text: '등 뒤에서 공구 떨어지는 소리가 들린다. 당신은 돌아보지 않는다.',
        effect: { log: '칼리스토 뒷골목에서 곤경에 처한 기관사를 지나쳤다.' },
      },
      end: {
        speaker: 'miro',
        text: '"아, 그리고요. 관문 넘어가실 거면 성운 얘기도 들었겠네요. 경계성운은 보통 엔진으로는 못 들어가요. 위상 코일이 다 타버리거든요. 방법은… 가면서 찾아보죠."',
        effect: { set: ['know_nebula_drive'] },
      },
    },
  },

  {
    id: 'callisto_miro_late', title: '다시 찾은 정비소', trigger: 'port', at: 'callisto', once: false,
    cond: { flag: 'miro_ignored', notCrew: 'miro' },
    start: 'a',
    nodes: {
      a: {
        speaker: 'miro',
        text: '공구 대신 빌린 렌치 하나를 든 미로가 당신을 노려본다. "그때 그냥 지나간 함장님이네. …그래도 기관사 필요하죠? 급료 두 배. 선불 150."',
        choices: [
          { text: '150 크레딧을 건넨다.', cond: { min: { credits: 150 } }, lockedHint: '크레딧이 부족하다', effect: { res: { credits: -150 }, recruit: 'miro', unset: ['miro_ignored'], set: ['miro_debt_open', 'know_nebula_drive'], log: '선불 150 크레딧을 주고 기관사 미로를 고용했다.' } },
          { text: '"다음에요."' },
        ],
      },
    },
  },

  {
    id: 'callisto_forger', title: '위조 통행증', trigger: 'port', at: 'callisto', once: false,
    cond: { crew: 'miro', notFlag: 'gate_permit' },
    start: 'a',
    nodes: {
      a: {
        speaker: 'miro',
        text: '"통행 허가가 없다고요? 아는 사람이 있어요. 연합 관문 기록에 끼워 넣는 데 150이면 돼요. 걸리면… 음, 안 걸리면 돼요."',
        choices: [
          { text: '150 크레딧을 낸다.', cond: { min: { credits: 150 } }, lockedHint: '크레딧이 부족하다', effect: { res: { credits: -150 }, set: ['gate_permit', 'forged_permit'], log: '칼리스토에서 위조 관문 통행증을 샀다.' } },
          { text: '"조금 더 생각해 볼게요."', effect: {} },
        ],
      },
    },
  },

  // ───────────────────────────── 소행성대
  {
    id: 'belt_wreck', title: '이름 없는 채굴선', trigger: 'arrive', at: 'belt',
    start: 'a',
    nodes: {
      a: {
        text: '바위들 사이에 반쯤 부서진 채굴선이 걸려 있다. 선체에 적힌 등록번호는 100년도 더 된 것이다.',
        choices: [
          { text: '선내를 조사한다.', next: 'b' },
          { text: '위험하다. 그냥 지나간다.' },
        ],
      },
      b: {
        text: '얼어붙은 조종실. 항해일지의 마지막 줄이 화면에 남아 있다.\n"오늘도 별이 보인다. 아무도 우리를 찾지 않겠지만, 이 풍경을 본 건 우리가 처음이다."',
        effect: { discover: 'belt_wreck', cargo: { alloy: 3 }, log: '소행성대에서 100년 전 실종된 채굴선을 발견했다. 쓸 만한 합금 3단위를 건졌다.' },
        next: 'c',
      },
      c: {
        speaker: 'seoyun',
        cond: { crew: 'seoyun' },
        text: '서윤이 오래 화면을 바라본다. "처음 본 사람이라… 그걸로 충분했을까요."',
      },
    },
  },

  // ───────────────────────────── 관문
  {
    id: 'gate_check', title: '헬리오포즈 관문', trigger: 'arrive', at: 'gate', priority: 50,
    start: 'a',
    nodes: {
      a: {
        text: '태양풍이 성간 물질과 부딪히는 경계에서 거대한 오로라가 일렁인다. 그 아래 지구연합의 순찰함이 항로를 막고 있다.',
        effect: { discover: 'gate_light' },
        next: 'b',
      },
      b: {
        speaker: '류 중령',
        text: '"여명호, 정선하라. 통행 허가를 확인한다." 화면 속 장교가 서류를 넘기다가 함교 뒤편의 서윤을 보고 멈춘다.\n"…한서윤 중위? 제7함대의 유일한 생존자가 왜 민간선에 타고 있지?"',
        next: 'c',
      },
      c: {
        speaker: 'seoyun',
        text: '서윤의 얼굴이 하얗게 질린다. "오랜만입니다, 류 중령님. 이제 중위가 아닙니다."',
        next: 'd',
      },
      d: {
        speaker: '류 중령',
        text: '"함대 전체가 경계성운에서 사라졌는데 너만 돌아왔다. 군사재판은 너를 겁쟁이라고 했지. 나는 아직도 그날 무슨 일이 있었는지 모르겠군."',
        choices: [
          {
            text: '"그녀는 내 항해사입니다. 통행 허가를 확인하시죠."',
            effect: { affinity: { seoyun: 2 } },
            next: 'check',
          },
          {
            text: '"무슨 일이 있었는지, 저도 알고 싶군요." (서윤을 바라본다)',
            effect: { affinity: { seoyun: -1 } },
            next: 'check',
          },
        ],
      },
      check: {
        text: '류 중령이 허가 기록을 조회한다.',
        choices: [
          { text: '(학회 후원장을 전송한다)', cond: { flag: 'academy_contract' }, next: 'legit' },
          { text: '(위조 통행증을 전송한다)', cond: { flag: 'forged_permit' }, next: 'forged' },
        ],
      },
      legit: {
        speaker: '류 중령',
        text: '"화성 학회 후원선이군. 통과를 허가한다." 그가 잠시 망설이다 덧붙인다. "한 중위. 성운에 다시 가는 거라면… 이번엔 돌아와라."',
        next: 'end',
      },
      forged: {
        speaker: '류 중령',
        text: '긴 침묵. "이 허가증, 칼리스토 냄새가 나는군." 그가 서윤을 본다. 그리고 한숨을 쉰다.\n"…제7함대에 빚진 게 있어서 이번만 못 본 걸로 하지. 통과해라."',
        effect: { affinity: { seoyun: 1 }, rep: { earth: -1 } },
        next: 'end',
      },
      end: {
        text: '관문이 열린다. 태양계 바깥, 이름 없는 별들이 펼쳐진다.\n항로도의 회색 지대에 끝등불 전초기지와 미확인 신호 하나가 떠오른다.',
        effect: { set: ['seoyun_secret_known', 'crossed_gate'], reveal: ['lastlight', 'crow'], log: '헬리오포즈 관문을 넘었다. 서윤이 제7함대의 유일한 생존자라는 사실을 알게 됐다.' },
      },
    },
  },

  // ───────────────────────────── 끝등불 전초기지
  {
    id: 'lastlight_bori', title: '끝등불의 주점', trigger: 'port', at: 'lastlight', priority: 50,
    start: 'a',
    nodes: {
      a: {
        text: '전초기지 유일의 주점 "마지막 불빛". 벽에는 돌아오지 않은 함장들의 사진이 빼곡하다. 그중 하나가 강도현이다.',
        next: 'b',
      },
      b: {
        speaker: '보리 할머니',
        text: '바 뒤의 노파가 당신 옷깃의 여명호 휘장을 본다. "…그 배를 몰고 온 사람이 있을 줄 알았지. 도현이가 떠나기 전에 이걸 맡겼어. 여명호를 타고 오는 사람에게 주라고."',
        effect: { set: ['kang_chip'], log: '끝등불의 보리 할머니에게서 강도현 함장이 남긴 기록 칩을 받았다.' },
        next: 'c',
      },
      c: {
        text: '봉인된 기록 칩. 표면에 손글씨가 있다. "등대, 고래, 정원. 셋이 같은 노래를 부른다."',
        next: 'd',
      },
      d: {
        speaker: '보리 할머니',
        text: '"이 너머엔 이상한 것들이 있어. 노래하는 고래가 사는 성운, 유리로 된 행성, 꺼진 등대. 도현이는 그걸 다 보고 갔지. 내 딸 하린이도 그 배의 의사였고."\n노파가 낡은 항로도를 펼쳐 세 곳을 짚어 준다.',
        effect: { reveal: ['garden', 'whales', 'beacon'] },
        choices: [
          { text: '"따님도 함께 떠났군요."', next: 'e' },
          { text: '"고맙습니다. 반드시 무언가를 찾아오겠습니다."', next: 'f' },
        ],
      },
      e: {
        speaker: '보리 할머니',
        text: '"손녀 하나 남겨 두고. 그 애가 요즘 자꾸 이상한 노래를 불러. 꿈에서 들었대나." 노파는 먼 곳을 본다.',
        effect: { set: ['heard_noa'] },
        next: 'f',
      },
      f: {
        text: '목표: 강 함장의 칩이 말한 등대, 고래, 정원을 찾아가자. 그리고 경계성운에 들어갈 방법을 찾자.',
        effect: { set: ['main_three'] },
      },
    },
  },

  // ───────────────────────────── 까마귀 둥지
  {
    id: 'crow_toll', title: '까마귀 둥지', trigger: 'arrive', at: 'crow', priority: 50,
    start: 'a',
    nodes: {
      a: {
        text: '녹슨 채굴 기지가 검은 깃발을 달고 있다. 무장한 소형선 세 척이 여명호를 둘러싼다.',
        next: 'b',
      },
      b: {
        speaker: '진 카스텔',
        text: '화면에 흉터 난 여자가 나타난다. "까마귀 둥지에 온 걸 환영해, 여명호. 여기 지나가려면 통행세 200. 싫으면… 장사 얘기라도 할까?"',
        choices: [
          { text: '통행세를 낸다. (200 크레딧)', cond: { min: { credits: 200 } }, lockedHint: '크레딧이 부족하다', effect: { res: { credits: -200 } }, next: 'deal' },
          { text: '"고리상회가 여기랑 거래하나?"', cond: { crew: 'miro' }, lockedHint: '이곳 사정을 아는 사람이 없다', next: 'miro' },
          { text: '포위를 뚫고 기지에 강제 접현한다.', effect: { res: { hull: -25 }, affinity: { elias: -1, noa: -1 } }, next: 'fight' },
        ],
      },
      miro: {
        speaker: 'miro',
        text: '"진 언니! 나야, 칼리스토의 미로." 화면 속 해적의 얼굴이 풀린다.\n"꼬마 미로? 고리상회 놈들한테 빚졌다던? 하하, 그 녀석들 내 손님이야. 좋아, 친구 배는 통행세 없어."',
        effect: { affinity: { miro: 2 } },
        next: 'deal',
      },
      fight: {
        text: '선체가 비명을 지르며 기지에 들이받는다. 해적들이 웃음을 터뜨린다. "배짱은 인정하지. 좋아, 장사나 하자."',
        next: 'deal',
      },
      deal: {
        speaker: '진 카스텔',
        text: '"너희 경계성운 간다며? 소문 빨라. 성운용 위상 코일 하나 있어. 연합 함선에서 뜯어낸 거지. 600이면 달아 주고."',
        choices: [
          { text: '위상 코일을 산다. (600 크레딧)', cond: { min: { credits: 600 }, notFlag: 'nebula_drive' }, lockedHint: '크레딧이 부족하거나 이미 개조했다', effect: { res: { credits: -600 }, set: ['nebula_drive'], log: '까마귀 둥지에서 성운 항해용 위상 코일을 사서 달았다.' }, next: 'bought' },
          { text: '"연합 함선에서 뜯었다고? 어디서?"', next: 'where' },
          { text: '"됐어요."', next: 'leave' },
        ],
      },
      bought: {
        speaker: '진 카스텔',
        text: '"좋은 거래였어. 성운에서 죽지나 마."',
        effect: { reveal: ['graveyard'] },
      },
      where: {
        speaker: '진 카스텔',
        text: '"남쪽에 연합 함대 잔해가 잔뜩 떠 있어. 제7함대라던가. 직접 뜯어 와도 되는데, 기관사가 없으면 고철일 뿐이지."',
        effect: { reveal: ['graveyard'], set: ['heard_graveyard'] },
        next: 'deal2',
      },
      deal2: {
        speaker: 'seoyun', cond: { crew: 'seoyun' }, elseNext: 'deal3',
        text: '제7함대라는 말에 서윤이 주먹을 쥔다. 아무 말도 하지 않는다.',
        next: 'deal3',
      },
      deal3: {
        speaker: '진 카스텔',
        text: '"그래서, 살 거야?"',
        choices: [
          { text: '위상 코일을 산다. (600 크레딧)', cond: { min: { credits: 600 }, notFlag: 'nebula_drive' }, lockedHint: '크레딧이 부족하거나 이미 개조했다', effect: { res: { credits: -600 }, set: ['nebula_drive'], log: '까마귀 둥지에서 성운 항해용 위상 코일을 사서 달았다.' } },
          { text: '"직접 찾아보겠습니다."' },
        ],
      },
      leave: {
        text: '해적선들이 길을 비킨다. 남쪽 항로에 커다란 잔해 신호가 잡힌다.',
        effect: { reveal: ['graveyard'] },
      },
    },
  },

  // ───────────────────────────── 고래의 노래 성운
  {
    id: 'whales_song', title: '고래의 노래', trigger: 'arrive', at: 'whales', priority: 50,
    start: 'a',
    nodes: {
      a: {
        text: '분홍빛 가스 속에서 산맥만 한 그림자가 천천히 몸을 뒤집는다. 하나, 둘, 셋… 성간 고래들이다.\n함교 스피커가 저절로 켜지고, 낮고 긴 울림이 배 전체를 채운다.',
        effect: { discover: 'star_whale', log: '고래의 노래 성운에서 전파로 노래하는 성간 고래 무리를 만났다.' },
        next: 'b',
      },
      b: {
        speaker: 'elias',
        text: '엘리아스가 헤드셋을 움켜쥔다. "이 주파수… 에코랑 같아요! 완전히 같진 않은데, 같은 어휘예요. 고래들이 에코를 알고 있어요!"',
        next: 'c',
      },
      c: {
        text: '그때 화물칸 쪽 통로에서 누군가 노래를 따라 부르는 소리가 들린다.',
        choices: [
          { text: '노래하는 사람에게 간다.', cond: { crew: 'noa' }, next: 'noa' },
          { text: '…착각인가. 노래는 고래의 것이다.', cond: { notCrew: 'noa' }, next: 'nonoa' },
        ],
      },
      noa: {
        speaker: 'noa',
        text: '노아가 관측창에 손을 대고 노래하고 있다. 꿈속에서 들었다던 그 선율이다.\n고래 한 마리가 방향을 틀어 여명호 곁으로 다가온다. 그리고 대답한다.',
        effect: { set: ['whale_song'], affinity: { noa: 2, elias: 1 }, log: '노아의 노래에 성간 고래가 대답했다. 엘리아스는 이것이 에코 해독의 열쇠라고 확신한다.' },
        next: 'noa2',
      },
      noa2: {
        speaker: 'elias',
        text: '"녹음했어요. 전부. 노아, 너… 이 노래 어디서 배웠어?"\n노아가 고개를 젓는다. "그냥 알아. 엄마가 불러 줬던 것 같기도 하고."',
        next: 'choice',
      },
      nonoa: {
        text: '엘리아스가 소리를 녹음하지만 고개를 갸웃한다. "뭔가 빠져 있어요. 고래들은 누군가의 대답을 기다리는 것 같아요."',
        next: 'choice',
      },
      choice: {
        speaker: 'miro', cond: { crew: 'miro' },
        text: '미로가 계기판을 본다. "저 고래들 지나간 자리에 빛나는 분비물이 떠 있어요. 고대 유물만큼 비싸게 팔린대요. 조금만 걷어 갈까요?"',
        choices: [
          { text: '"아니. 오늘은 듣기만 하자."', effect: { affinity: { noa: 1, elias: 1 } } },
          { text: '"조금만 걷어 가자. 항해엔 돈이 든다."', effect: { cargo: { relic: 2 }, affinity: { noa: -2, elias: -1, miro: 1 }, log: '고래의 분비물을 채집했다. 노아가 실망한 얼굴을 했다.' } },
        ],
      },
    },
  },

  // ───────────────────────────── 유리정원
  {
    id: 'garden_archive', title: '유리정원', trigger: 'arrive', at: 'garden', priority: 50,
    start: 'a',
    nodes: {
      a: {
        text: '행성 전체가 투명한 결정으로 덮여 있다. 별빛이 결정 사이를 수천 번 굴절하며 흘러간다.\n착륙하자 발밑의 결정들이 빛을 머금었다가 천천히 풀어놓는다. 마치 기억을 재생하듯이.',
        next: 'b',
      },
      b: {
        text: '결정 깊은 곳에 장면이 비친다. 별과 별 사이에 걸린 거대한 고리들. 그 고리를 지나가는 수없이 많은 배들.\n누군가 이 우주를 항해했다. 아주 오래전에.',
        effect: { discover: 'glass_archive', log: '유리정원에서 고대 문명이 남긴 빛의 기록을 발견했다. 별 사이를 잇는 고리들의 모습이 담겨 있었다.' },
        next: 'c',
      },
      c: {
        speaker: 'elias',
        cond: { crew: 'elias' },
        elseNext: 'e',
        text: '"함장님, 여기요!" 엘리아스가 결정 하나에 새겨진 무늬를 가리킨다. "이건 에코의 반복 구조랑 같은 배열이에요. 기호와 소리가 짝지어져 있어요. 이건… 사전이에요!"',
        choices: [
          { text: '"엘리아스, 시간은 충분히 줄게요. 해독해 봐요."', cond: { crew: 'elias' }, effect: { set: ['echo_grammar'], affinity: { elias: 2 }, res: { food: -6 }, log: '엘리아스가 유리정원의 결정에서 에코의 문법을 찾아냈다.' }, next: 'd' },
        ],
      },
      d: {
        speaker: 'elias',
        text: '사흘 밤을 새운 끝에 엘리아스가 노트를 덮는다. 눈은 충혈됐지만 웃고 있다.\n"에코의 첫 문장을 읽었어요. \'길은 열려 있다.\' 함장님, 이건 구조 신호가 아니에요."',
        next: 'shard',
      },
      e: {
        text: '빛의 무늬를 촬영해 두었지만 무슨 뜻인지는 알 수 없다. 이걸 읽을 수 있는 사람이 있다면 좋을 텐데.',
        next: 'shard',
      },
      shard: {
        text: '떠나기 전, 손바닥만 한 결정 조각이 눈에 띈다. 수집가들에게 팔면 꽤 큰돈이 될 것이다.',
        choices: [
          { text: '결정 조각을 가져간다.', effect: { cargo: { relic: 1 }, affinity: { elias: -1 } } },
          { text: '그대로 둔다. 이건 이곳의 기억이다.', effect: { affinity: { elias: 1, noa: 1 } } },
        ],
      },
    },
  },

  // ───────────────────────────── 침묵의 등대
  {
    id: 'beacon_light', title: '침묵의 등대', trigger: 'arrive', at: 'beacon', priority: 50,
    start: 'a',
    nodes: {
      a: {
        text: '어둠 속에 떠 있는 검은 탑. 높이가 10킬로미터는 된다. 표면에 불 꺼진 창 같은 구멍들이 줄지어 있다.\n탑 아래에 낯익은 물체가 붙어 있다. 여명호의 구조 신호 부표다.',
        effect: { discover: 'silent_beacon' },
        next: 'b',
      },
      b: {
        speaker: '강도현 (기록)',
        text: '부표에서 녹음이 재생된다. 10년 전 스승의 목소리다.\n"여명호를 타고 온 누군가에게. 이 등대는 성운을 건너는 길을 비추던 것이다. 다시 켜면 길이 보인다. 우리는 불씨를 찾지 못해 어둠 속으로 들어간다. …미안하다, 그리고 고맙다."',
        effect: { set: ['kang_beacon_msg'], log: '침묵의 등대에서 강도현 함장의 마지막 녹음을 들었다. 등대를 켜면 성운을 건너는 길이 보인다고 한다.' },
        next: 'c',
      },
      c: {
        text: '등대 밑동에 전력 접속구가 있다. 고대의 장치지만 원리는 단순해 보인다. 에너지만 흘려 넣으면 된다.',
        choices: [
          { text: '미로에게 맡긴다.', cond: { crew: 'miro' }, lockedHint: '고대 장치를 다룰 기관사가 없다', next: 'miro' },
          { text: '여명호의 연료를 직접 흘려 넣는다. (연료 15)', cond: { min: { fuel: 15 } }, lockedHint: '연료가 부족하다', effect: { res: { fuel: -15 } }, next: 'lit' },
          { text: '지금은 그냥 떠난다.', next: 'leave' },
        ],
      },
      miro: {
        speaker: 'miro',
        text: '미로가 우주복 차림으로 접속구에 매달린다. "와… 이거 위상 엔진이랑 원리가 같아요. 누가 만든 건지 몰라도 천재네. 연료 안 쓰고 엔진 공명만으로 켜 볼게요."',
        effect: { affinity: { miro: 2 } },
        next: 'lit',
      },
      lit: {
        text: '탑의 창들이 아래서부터 하나씩 켜진다. 마침내 꼭대기에서 하얀 빛줄기가 뻗어 나가 경계성운을 꿰뚫는다.\n성운 속에 빛으로 그은 길이 보인다.',
        effect: { set: ['beacon_lit'], reveal: ['boundary'], log: '침묵의 등대에 다시 불을 밝혔다. 경계성운을 가로지르는 빛의 항로가 드러났다.' },
      },
      leave: {
        text: '스승의 목소리를 뒤로하고 등대를 떠난다. 언젠가 다시 와야 할 것 같다.',
        effect: { reveal: ['boundary'] },
      },
    },
  },
  {
    id: 'beacon_relight', title: '다시 찾은 등대', trigger: 'arrive', at: 'beacon',
    cond: { notFlag: 'beacon_lit', flag: 'kang_beacon_msg' },
    start: 'c',
    nodes: {
      c: {
        text: '불 꺼진 등대가 여전히 기다리고 있다.',
        choices: [
          { text: '미로에게 맡긴다.', cond: { crew: 'miro' }, lockedHint: '고대 장치를 다룰 기관사가 없다', next: 'lit' },
          { text: '연료를 흘려 넣는다. (연료 15)', cond: { min: { fuel: 15 } }, lockedHint: '연료가 부족하다', effect: { res: { fuel: -15 } }, next: 'lit' },
          { text: '떠난다.' },
        ],
      },
      lit: {
        text: '등대에 불이 들어오고, 빛줄기가 경계성운을 가른다.',
        effect: { set: ['beacon_lit'], log: '침묵의 등대에 불을 밝혔다.' },
      },
    },
  },

  // ───────────────────────────── 제7함대의 무덤
  {
    id: 'graveyard_fleet', title: '제7함대의 무덤', trigger: 'arrive', at: 'graveyard', priority: 50,
    start: 'a',
    nodes: {
      a: {
        text: '부서진 전함들이 별빛 속에 조용히 떠 있다. 지구연합의 문장이 그을린 채 남아 있다.\n아무도 말을 하지 않는다.',
        next: 'b',
      },
      b: {
        speaker: 'seoyun',
        text: '서윤이 조종간을 잡은 손을 떨고 있다. "기함 \'아스트라\'예요. 제 함장님이 타고 계셨던 배."',
        choices: [
          { text: '"같이 들어가 보죠."', cond: { crew: 'seoyun' }, next: 'c' },
        ],
      },
      c: {
        text: '아스트라의 함교. 블랙박스가 아직 살아 있다. 서윤이 재생 버튼 앞에서 망설인다.',
        choices: [
          { text: '"준비되면 눌러요. 기다릴게요."', effect: { affinity: { seoyun: 2 } }, next: 'd' },
          { text: '"진실을 알아야 해요." 대신 버튼을 누른다.', next: 'd' },
        ],
      },
      d: {
        speaker: '아스트라 함장 (기록)',
        text: '"사령부 명령: 경계성운의 미확인 신호원을 무력화하라. …저건 공격이 아니다. 저건 노래다. 한 중위, 정찰기를 돌려라. 명령이다. 살아서 이걸 전해라."\n그 뒤로는 성운의 폭풍 소리뿐이다.',
        next: 'e',
      },
      e: {
        speaker: 'seoyun',
        text: '서윤이 오래도록 말이 없다. "저는 도망친 게 아니었어요. 함장님이 저를 보내신 거예요. 함대는 신호를 공격하려다 성운에 삼켜졌고요.\n…3년 동안 아무도 제 말을 안 믿었어요."',
        choices: [
          { text: '"이 기록이면 당신의 이름을 되찾을 수 있어요. 가져가요."', effect: { set: ['seoyun_proof'], affinity: { seoyun: 3 }, discover: 'seventh_fleet', log: '제7함대 기함의 블랙박스를 회수했다. 서윤은 탈영한 것이 아니라 함장의 명령으로 살아 돌아온 것이었다.' }, next: 'salvage' },
          { text: '"이름보다 중요한 건 당신이 살아 있다는 거예요."', effect: { set: ['seoyun_proof'], affinity: { seoyun: 2 }, discover: 'seventh_fleet', log: '제7함대 기함의 블랙박스를 회수했다.' }, next: 'salvage' },
        ],
      },
      salvage: {
        text: '잔해 사이에 멀쩡한 위상 코일이 보인다. 성운 돌파용으로 개조된 군용품이다.',
        choices: [
          { text: '미로, 떼어 낼 수 있겠어?', cond: { crew: 'miro', notFlag: 'nebula_drive' }, lockedHint: '군용 코일을 다룰 기관사가 없거나 이미 개조했다', effect: { set: ['nebula_drive'], affinity: { miro: 1 }, log: '미로가 제7함대 잔해에서 위상 코일을 떼어 여명호에 달았다. 이제 경계성운에 들어갈 수 있다.' }, next: 'coil' },
          { text: '그냥 둔다. 이건 그들의 무덤이다.', next: 'end' },
        ],
      },
      coil: {
        speaker: 'miro',
        text: '"함대 분들, 잠깐만 빌릴게요. 꼭 성운 너머까지 데려갈게요." 미로가 코일에 대고 중얼거린다.',
        next: 'end',
      },
      end: {
        text: '잔해를 떠나며 서윤이 함교 창에 손을 얹는다. 아무 말 없이, 경례.',
        effect: { reveal: ['boundary'], set: ['graveyard_seen'] },
      },
    },
  },

  {
    id: 'graveyard_salvage', title: '다시 찾은 잔해', trigger: 'arrive', at: 'graveyard', once: false,
    cond: { flag: 'graveyard_seen', notFlag: 'nebula_drive' },
    start: 'a',
    nodes: {
      a: {
        text: '제7함대의 잔해가 조용히 떠 있다. 성운용 위상 코일은 아직 그 자리에 있다.',
        choices: [
          { text: '미로에게 코일을 떼어 달라고 한다.', cond: { crew: 'miro' }, lockedHint: '군용 코일을 다룰 기관사가 없다', effect: { set: ['nebula_drive'], log: '미로가 제7함대 잔해에서 위상 코일을 떼어 여명호에 달았다.' }, next: 'b' },
          { text: '그냥 지나간다.' },
        ],
      },
      b: { speaker: 'miro', text: '"조심히 빌려 갈게요." 미로가 코일을 끌어안고 돌아온다.' },
    },
  },

  // ───────────────────────────── 경계성운
  {
    id: 'boundary_cross', title: '경계성운 돌파', trigger: 'arrive', at: 'boundary', priority: 50,
    start: 'a',
    nodes: {
      a: {
        text: '성운에 들어서자마자 항법 장비가 모두 미쳐 버린다. 별이 보이지 않는다. 위상 코일이 비명을 지르고, 선체 곳곳에서 경보가 울린다.',
        choices: [
          { text: '등대의 빛줄기를 따라간다.', cond: { flag: 'beacon_lit' }, lockedHint: '길을 비춰 줄 빛이 없다', next: 'light' },
          { text: '"서윤, 맡길게요."', cond: { crew: 'seoyun' }, lockedHint: '항해사가 없다', next: 'seoyun' },
          { text: '감으로 뚫고 나간다.', next: 'blind' },
        ],
      },
      light: {
        text: '등대에서 뻗어 온 하얀 빛이 성운의 폭풍을 가르는 길이 된다. 여명호는 그 빛 위를 미끄러지듯 달린다.',
        effect: { res: { hull: -5 } },
        next: 'through',
      },
      seoyun: {
        speaker: 'seoyun',
        text: '서윤이 계기판을 전부 끈다. "장비는 거짓말을 해요. 3년 전에 배운 거예요." 그녀는 성운 가스의 결을 눈으로 읽으며 조종간을 튼다.',
        choices: [
          { text: '"당신을 믿어요."', cond: { affinity: { id: 'seoyun', min: 4 } }, lockedHint: '서윤과의 신뢰가 아직 부족하다', effect: { affinity: { seoyun: 1 } }, next: 'seoyun_ok' },
          { text: '"…천천히 가요."', next: 'seoyun_rough' },
        ],
      },
      seoyun_ok: {
        speaker: 'seoyun',
        text: '"함장이 믿어 주면, 손이 안 떨려요." 여명호가 폭풍 사이를 바늘처럼 꿰뚫는다.',
        effect: { res: { hull: -5 } },
        next: 'through',
      },
      seoyun_rough: {
        text: '서윤이 이를 악물고 버틴다. 몇 번이나 폭풍에 휩쓸릴 뻔했지만 여명호는 앞으로 나아간다.',
        effect: { res: { hull: -15 } },
        next: 'through',
      },
      blind: {
        text: '번개 같은 방전이 선체를 몇 번이나 후려친다. 화물칸에서 물건들이 쏟아진다. 그래도 여명호는 멈추지 않는다.',
        effect: { res: { hull: -30, food: -10 } },
        next: 'through',
      },
      through: {
        text: '갑자기 모든 소음이 멎는다.\n성운의 벽이 커튼처럼 갈라지고, 그 너머에 처음 보는 별들이 쏟아진다. 그리고 그 한가운데, 별빛을 휘감은 거대한 고리 하나.\n에코가 들린다. 이번엔 아주 가까이서.',
        effect: { set: ['echo_route'], reveal: ['echo'], log: '경계성운을 돌파했다. 그 너머에서 에코 신호의 근원, 거대한 고리를 발견했다.' },
      },
    },
  },

  // ───────────────────────────── 에코 지점 (1장 결말)
  {
    id: 'echo_finale', title: '에코', trigger: 'arrive', at: 'echo', priority: 100,
    start: 'a',
    nodes: {
      a: {
        text: '고리의 지름은 행성만 하다. 유리정원의 결정 속에서 본 바로 그 고리다. 고리 안쪽은 물결처럼 일렁이고, 그 너머로 또 다른 별들이 비친다.\n고리 가장자리에 작은 배 한 척의 흔적이 있다. 여명호의 탐사정이다.',
        effect: { discover: 'echo_gate' },
        next: 'b',
      },
      b: {
        speaker: '강도현 (기록)',
        text: '탐사정의 기록 장치에서 스승의 목소리가 흘러나온다.\n"이 고리는 문이다. 에코는 조난 신호가 아니라 초대장이었다. 우리는 문을 지나 다음 별로 간다. 여명호의 부호를 신호에 실어 두마. 언젠가 여명호를 타고 올 다음 항해자를 위해."',
        next: 'c',
      },
      c: {
        text: '고리가 다시 노래한다. 23시간 7분마다 반복되던 그 노래. 이제는 대답을 기다리는 것처럼 들린다.',
        choices: [
          {
            text: '엘리아스에게 대답을 맡긴다.',
            cond: { crew: 'elias', flag: 'echo_grammar' }, lockedHint: '에코의 문법을 아는 사람이 없다',
            next: 'answer',
          },
          { text: '그저 바라본다.', next: 'silent' },
        ],
      },
      answer: {
        speaker: 'elias',
        text: '엘리아스가 떨리는 손으로 송신기를 잡는다. "유리정원의 사전으로 문장을 만들 수는 있어요. 그런데 소리가… 소리가 필요해요. 그 문장을 노래로 불러야 해요."',
        choices: [
          { text: '"노아, 불러 줄래?"', cond: { crew: 'noa', flag: 'whale_song' }, lockedHint: '그 노래를 아는 사람이 없다', next: 'noa_sing' },
          { text: '"고래들의 노래를 녹음해 둔 게 있지?"', cond: { flag: 'whale_song' }, next: 'record' },
          { text: '"문장만이라도 보내 봐요."', next: 'partial' },
        ],
      },
      noa_sing: {
        speaker: 'noa',
        text: '노아가 송신기 앞에 선다. 숨을 고르고, 꿈속에서 들었던 노래를 부른다. 엘리아스가 만든 문장이 그 선율 위에 실린다.\n"우리는 여기 있다. 우리도 항해하고 싶다."',
        effect: { affinity: { noa: 2, elias: 1 } },
        next: 'noa_mom',
      },
      noa_mom: {
        speaker: '하린 (기록)',
        text: '고리가 대답한다. 그리고 탐사정에서 또 하나의 녹음이 재생된다. 여자의 목소리.\n"노아. 이걸 듣는다면 너도 그 노래를 기억하는 거구나. 엄마는 문 너머에 있어. 언젠가 너의 배로 오렴."',
        effect: { set: ['noa_mother_msg'] },
        next: 'open',
      },
      record: {
        text: '엘리아스가 고래들의 노래 위에 문장을 실어 송신한다. 잠시 후, 고리가 천천히 대답한다.',
        next: 'open',
      },
      partial: {
        text: '문장만 실린 신호가 고리로 날아간다. 고리는 잠시 깜빡이더니, 짧게 대답한다. 아직 완전히 이해되지 않은 대답이다.',
        effect: { set: ['echo_partial'] },
        next: 'partial_end',
      },
      open: {
        text: '고리 안쪽의 물결이 잔잔해지고, 함교의 모든 화면에 별지도가 펼쳐진다. 수백 개의 고리, 수천 개의 별. 그 대부분이 아직 아무도 가 보지 못한 곳이다.\n회색으로 칠해진 미확인 영역이 한순간에 은하 전체로 넓어진다.',
        effect: { set: ['echo_open'] },
        next: 'epilogue',
      },
      partial_end: {
        text: '고리는 열리지 않았다. 하지만 대답은 있었다. 누군가 저 너머에서 듣고 있다.\n당신은 기록을 들고 돌아가 다시 오기로 한다. 더 많은 것을 알게 된 다음에.',
        next: 'epilogue',
      },
      silent: {
        text: '당신은 고리를 오래 바라본다. 대답할 말을 아직 모른다. 하지만 이것이 시작이라는 건 안다.\n기록을 남기고, 다음을 기약한다.',
        effect: { set: ['echo_partial'] },
        next: 'epilogue',
      },
      epilogue: {
        text: '함교에 승무원들이 모여 있다.',
        next: 'ep_seoyun',
      },
      ep_seoyun: {
        speaker: 'seoyun', cond: { crew: 'seoyun' },
        text: '서윤이 블랙박스를 꼭 쥐고 있다. "돌아가면 이걸 류 중령님께 드릴 거예요. 제7함대가 겁쟁이가 아니었다는 걸 알려야 하니까. 그다음엔… 함장 배에서 계속 별을 읽어도 되죠?"',
        next: 'ep_miro',
      },
      ep_miro: {
        speaker: 'miro', cond: { crew: 'miro' },
        text: '미로가 고리를 넋 놓고 본다. "저 문, 엔진으로 치면 엄청난 물건이에요. 함장님, 다음 항해 전에 여명호 좀 뜯어고쳐도 돼요? 제대로요."',
        next: 'ep_elias',
      },
      ep_elias: {
        speaker: 'elias', cond: { crew: 'elias' },
        text: '엘리아스가 노트의 마지막 장을 넘긴다. "학회에서 비웃던 사람들 얼굴이 벌써 보이네요. 아니, 그보다… 이제 겨우 첫 단어를 읽었을 뿐이에요."',
        next: 'ep_noa',
      },
      ep_noa: {
        speaker: 'noa', cond: { crew: 'noa' },
        text: '노아가 관측창에 이마를 댄다. "할머니한테 말해야지. 나 여기까지 왔다고. 그리고 다음엔 저 문 너머까지 갈 거라고."',
        next: 'final',
      },
      final: {
        text: '여명호는 고리 앞에서 뱃머리를 돌린다. 지금은 돌아가지만, 곧 다시 올 것이다.\n별지도의 회색은 여전히 끝없이 넓다. 그래서 가슴이 뛴다.\n\n대우주항해시대가 시작된다.\n\n— 1장 「에코의 항로」 끝 —',
        effect: { endChapter: true, log: '에코의 근원 "항로의 문"에 도달했다. 1장 끝.' },
      },
    },
  },
];
