import type { Scene } from '../types';

// Crew conversations (선원과 대화) and travel events.

export const TALKS: Scene[] = [
  // ───── 한서윤
  {
    id: 'talk_seoyun_1', title: '별을 읽는 법', trigger: 'crew', crew: 'seoyun',
    start: 'a',
    nodes: {
      a: {
        speaker: 'seoyun',
        text: '야간 당직. 서윤이 관측창 앞에서 별을 손가락으로 잇고 있다.\n"함장은 별자리 볼 줄 알아요? 항법 장비가 다 꺼져도 별은 거짓말을 안 해요. 조종학교에서 제일 먼저 배운 거예요."',
        choices: [
          { text: '"가르쳐 줄래요?"', effect: { affinity: { seoyun: 2 } }, next: 'b' },
          { text: '"장비가 꺼질 일은 없게 할게요."', effect: { affinity: { seoyun: 0 } }, next: 'c' },
          { text: '"조종학교 얘기 더 해 줘요. 군 시절은 어땠어요?"', effect: { affinity: { seoyun: -1 } }, next: 'd' },
        ],
      },
      b: {
        speaker: 'seoyun',
        text: '서윤이 의외라는 듯 웃는다. "저건 \'길잡이 삼형제\'. 어디서 보든 저 셋이 일직선이면 태양 쪽이에요. 길을 잃으면 저것부터 찾아요."\n그날 밤, 둘은 늦게까지 별을 이었다.',
        effect: { log: '서윤에게 별 읽는 법을 배웠다.' },
      },
      c: {
        speaker: 'seoyun',
        text: '"…그러면 좋겠네요." 서윤은 다시 별로 시선을 돌린다.',
      },
      d: {
        speaker: 'seoyun',
        text: '"묻지 않기로 했잖아요." 짧은 침묵. "…좋았어요. 끝나기 전까지는."',
      },
    },
  },
  {
    id: 'talk_seoyun_2', title: '살아 돌아온 사람', trigger: 'crew', crew: 'seoyun',
    cond: { flag: 'seoyun_secret_known' },
    start: 'a',
    nodes: {
      a: {
        speaker: 'seoyun',
        text: '관문을 지난 뒤로 서윤은 말수가 더 줄었다. 오늘은 그녀가 먼저 입을 연다.\n"류 중령 말, 다 사실이에요. 함대가 성운에 들어갔고, 저 혼자 정찰기를 타고 돌아왔어요. 그 뒤로 기억이 군데군데 비어 있어요."',
        choices: [
          { text: '"당신이 도망쳤다고는 생각 안 해요."', effect: { affinity: { seoyun: 2 } }, next: 'b' },
          { text: '"기억나는 것만 말해 줘요. 천천히."', effect: { affinity: { seoyun: 1 } }, next: 'c' },
          { text: '"그럼 정말 도망친 걸 수도 있겠네요."', effect: { affinity: { seoyun: -3 } }, next: 'd' },
        ],
      },
      b: {
        speaker: 'seoyun',
        text: '"…왜요? 저도 확신이 없는데." 그녀가 고개를 숙인다. "그래도 고마워요. 그 말, 3년 만에 처음 들어요."',
        next: 'e',
      },
      c: {
        speaker: 'seoyun',
        text: '"노래요. 성운에 들어가기 직전에 통신기에서 노래 같은 게 들렸어요. 다들 공격 신호라고 했는데… 저는 그게 무섭지 않았어요."',
        next: 'e',
      },
      d: {
        speaker: 'seoyun',
        text: '서윤의 얼굴이 굳는다. "…네. 그럴 수도 있죠." 그녀는 일어나서 나가 버린다.',
      },
      e: {
        text: '서윤이 말한다. "함대의 잔해가 성운 남쪽 어딘가에 있을 거예요. 거기 가면 알 수 있을지도 몰라요."',
        effect: { set: ['seoyun_wants_graveyard'] },
      },
    },
  },

  // ───── 미로 카탄
  {
    id: 'talk_miro_1', title: '엔진실의 꿈', trigger: 'crew', crew: 'miro',
    start: 'a',
    nodes: {
      a: {
        speaker: 'miro',
        text: '엔진실에서 미로가 휘파람을 불며 배관을 두드리고 있다. "들려요? 3번 코일이 반음 낮아요. 여명호는 노래하는 배예요. 강 함장님이 엄청 아끼셨나 봐."\n그가 기름 묻은 수첩을 보여 준다. 배의 설계도가 빼곡하다.',
        choices: [
          { text: '"이거 네가 그린 거야? 대단한데."', effect: { affinity: { miro: 2 } }, next: 'b' },
          { text: '"꿈은 좋지만 빚부터 갚아야지."', effect: { affinity: { miro: -1 } }, next: 'c' },
          { text: '"여명호에서 써먹을 만한 게 있어?"', effect: { affinity: { miro: 1 } }, next: 'd' },
        ],
      },
      b: {
        speaker: 'miro',
        text: '"언젠가 제 배를 띄울 거예요. 이름도 정해 놨어요. \'뒷골목호\'. …웃지 마요! 거기서 시작했으니까요."',
        effect: { log: '미로의 꿈은 자기 손으로 만든 배 "뒷골목호"를 띄우는 것이다.' },
      },
      c: {
        speaker: 'miro',
        text: '"…알아요. 다들 그 말 해요." 미로가 수첩을 덮는다.',
      },
      d: {
        speaker: 'miro',
        text: '"있죠! 연료 분사 순서를 바꾸면 조금 아낄 수 있어요. 해 볼게요." 여명호의 엔진 소리가 한결 부드러워진다.',
        effect: { res: { fuel: 6 }, log: '미로가 엔진을 손봐 연료를 아꼈다.' },
      },
    },
  },
  {
    id: 'talk_miro_2', title: '갚지 못한 것', trigger: 'crew', crew: 'miro',
    cond: { flag: 'crossed_gate' },
    start: 'a',
    nodes: {
      a: {
        speaker: 'miro',
        text: '"함장님, 고리상회 빚이요. 사실 제 빚이 아니에요. 아버지 거예요. 아버지는 자유항에서 제일가는 기관사였는데, 남의 배를 고치다 사고가 나서… 그 배 값을 물어 줘야 했어요."',
        choices: [
          { text: '"이미 갚은 빚이야. 너는 이제 자유야."', cond: { flag: 'miro_debt_paid' }, effect: { affinity: { miro: 2 } }, next: 'b' },
          { text: '"이번 항해가 끝나면 남은 빚은 같이 갚자."', cond: { flag: 'miro_debt_open' }, effect: { affinity: { miro: 3 }, set: ['promise_miro'] }, next: 'c' },
          { text: '"아버지 얘기, 더 듣고 싶어."', effect: { affinity: { miro: 1 } }, next: 'd' },
        ],
      },
      b: {
        speaker: 'miro',
        text: '"자유라…" 미로가 그 말을 몇 번 곱씹는다. "그럼 이제부턴 제가 하고 싶어서 여기 있는 거네요. 나쁘지 않은데요?"',
      },
      c: {
        speaker: 'miro',
        text: '미로가 코를 훌쩍인다. "…기름 때문이에요. 엔진실은 기름 냄새가 심해서요."',
        effect: { log: '항해가 끝나면 미로의 남은 빚을 함께 갚기로 약속했다.' },
      },
      d: {
        speaker: 'miro',
        text: '"아버지는 엔진한테 말을 걸었어요. 저도 그거 배웠죠. 이상하죠? 근데 엔진은 대답해요. 진짜로요."',
      },
    },
  },

  // ───── 엘리아스 벤
  {
    id: 'talk_elias_1', title: '웃음거리의 노트', trigger: 'crew', crew: 'elias',
    start: 'a',
    nodes: {
      a: {
        speaker: 'elias',
        text: '엘리아스가 식당 탁자 위에 노트를 수십 권 펼쳐 놓았다. "에코를 6개월 동안 들었어요. 학회 사람들은 우주 잡음에 의미를 붙이는 건 어린애 장난이래요.\n함장님은 어떻게 생각하세요? 우주에 우리 말고 누가 말을 걸 수 있다고 보세요?"',
        choices: [
          { text: '"말을 걸었으니까 우리가 여기 있는 거겠죠."', effect: { affinity: { elias: 2 } }, next: 'b' },
          { text: '"모르겠어요. 그걸 알아보러 가는 거죠."', effect: { affinity: { elias: 1 } }, next: 'c' },
          { text: '"솔직히 반신반의해요."', effect: { affinity: { elias: 0 } }, next: 'c' },
        ],
      },
      b: {
        speaker: 'elias',
        text: '엘리아스의 눈이 반짝인다. "맞아요! 신호는 대답을 기대할 때만 반복되거든요. 23시간 7분마다. 마치 \'아직 거기 있니?\' 하고 묻는 것처럼요."',
        effect: { log: '엘리아스는 에코가 대답을 기다리는 질문이라고 생각한다.' },
      },
      c: {
        speaker: 'elias',
        text: '"정직하시네요. 학회 사람들보다 훨씬 나아요." 그가 웃는다. "그럼 같이 알아봐요."',
      },
    },
  },
  {
    id: 'talk_elias_2', title: '강 함장의 칩', trigger: 'crew', crew: 'elias',
    cond: { flag: 'kang_chip' },
    start: 'a',
    nodes: {
      a: {
        speaker: 'elias',
        text: '"함장님, 끝등불에서 받은 칩 말이에요. 봉인이 에코 구조로 잠겨 있어요. 강 함장님도 에코를 연구하셨나 봐요. 열어 봐도 될까요?"',
        choices: [
          { text: '"부탁해요."', effect: { affinity: { elias: 1 } }, next: 'b' },
          { text: '"스승의 기록이에요. 같이 열어요."', effect: { affinity: { elias: 2 } }, next: 'b' },
        ],
      },
      b: {
        speaker: '강도현 (기록)',
        text: '칩에서 짧은 메모가 흘러나온다.\n"고래는 노래를 기억하고, 정원은 문법을 기억하고, 등대는 길을 기억한다. 셋을 모두 가진 자만이 에코에 대답할 수 있다."',
        effect: { set: ['kang_hint'], log: '강 함장의 칩: 고래는 노래를, 정원은 문법을, 등대는 길을 기억한다.' },
        next: 'c',
      },
      c: {
        speaker: 'elias',
        text: '"노래, 문법, 길…" 엘리아스가 노트에 크게 적는다. "함장님, 이건 지도예요. 해독을 위한 지도."',
      },
    },
  },

  // ───── 노아
  {
    id: 'talk_noa_1', title: '꿈속의 노래', trigger: 'crew', crew: 'noa',
    start: 'a',
    nodes: {
      a: {
        speaker: 'noa',
        text: '노아가 화물칸 상자 위에 앉아 다리를 흔든다. "할머니가 엄청 화났을 거야. 근데 어쩔 수 없었어. 여명호가 오는 꿈을 3년 동안 꿨거든. 그 배가 엄마한테 데려다줄 거라고."',
        choices: [
          { text: '"어머니를 찾으러 온 거구나."', effect: { affinity: { noa: 2 } }, next: 'b' },
          { text: '"할머니께 연락은 드려야 해."', effect: { affinity: { noa: 1 }, set: ['noa_called_bori'] }, next: 'c' },
          { text: '"꿈은 꿈일 뿐이야."', effect: { affinity: { noa: -2 } }, next: 'd' },
        ],
      },
      b: {
        speaker: 'noa',
        text: '"응. 엄마는 의사였어. 여명호의. 나는 너무 어려서 얼굴도 잘 기억 안 나. 노래만 기억나." 노아가 짧게 흥얼거린다. 묘하게 귀에 익은 선율이다.',
      },
      c: {
        speaker: 'noa',
        text: '"…알았어. 대신 혼나는 건 함장님이 대신 혼나 줘." 통신 너머 보리 할머니의 한숨이 길다. "그 애를 부탁하네."',
        effect: { log: '보리 할머니에게 노아가 여명호에 탔다고 알렸다.' },
      },
      d: {
        speaker: 'noa',
        text: '노아가 입술을 깨문다. "어른들은 다 그렇게 말해." 그녀는 상자 뒤로 숨어 버린다.',
      },
    },
  },
  {
    id: 'talk_noa_2', title: '노래의 주인', trigger: 'crew', crew: 'noa',
    cond: { visited: 'whales' },
    start: 'a',
    nodes: {
      a: {
        speaker: 'noa',
        text: '"함장님. 고래들이 노래할 때, 나 무섭지 않았어. 오히려 집에 온 것 같았어. 이상하지?"',
        choices: [
          { text: '"이상하지 않아. 너는 그 노래의 주인 같았어."', effect: { affinity: { noa: 2 } }, next: 'b' },
          { text: '"네 노래가 우리를 도와줄지도 몰라."', effect: { affinity: { noa: 1 } }, next: 'b' },
        ],
      },
      b: {
        speaker: 'noa',
        text: '"엄마도 그 노래를 알았을까?" 노아가 관측창 밖을 본다. "만나면 물어볼 거야."',
      },
    },
  },
];

export const EVENTS: Scene[] = [
  // ───── 노아 밀항 (끝등불 이후 첫 항해에 반드시 발생)
  {
    id: 'ev_stowaway', title: '화물칸의 밀항자', trigger: 'travel', priority: 10, once: true,
    cond: { visited: 'lastlight', notCrew: 'noa', notFlag: 'noa_refused' },
    start: 'a',
    nodes: {
      a: {
        speaker: 'miro',
        cond: { crew: 'miro' }, elseNext: 'a2',
        text: '"함장님! 화물칸에 쥐가… 아니, 사람이 있어요!"',
        next: 'b',
      },
      a2: {
        text: '화물칸에서 덜컹 소리가 난다. 내려가 보니 식량 상자 사이에 누군가 웅크리고 있다.',
        next: 'b',
      },
      b: {
        speaker: 'noa',
        text: '열다섯 살쯤 된 소녀가 상자 뒤에서 기어 나온다. 손에는 반쯤 먹은 건빵.\n"나는 노아. 끝등불에서 왔어. 돌려보내도 또 탈 거야. 이 배가 엄마한테 간다는 거 알아."',
        next: 'c',
      },
      c: {
        speaker: 'noa',
        text: '"우리 엄마 이름은 하린. 이 배의 의사였어."',
        choices: [
          { text: '"…보리 할머니의 손녀구나. 같이 가자."', effect: { recruit: 'noa', affinity: { noa: 2 }, log: '밀항자 노아를 발견했다. 여명호의 옛 의사 하린의 딸이었다. 함께 가기로 했다.' }, next: 'd' },
          { text: '"위험한 항해야. 대신 내 말은 꼭 들어야 해."', effect: { recruit: 'noa', affinity: { noa: 1 }, log: '밀항자 노아를 승무원으로 받아들였다.' }, next: 'd' },
          { text: '"다음 항구에서 내려 줄게. 여긴 아이가 올 곳이 아니야."', effect: { set: ['noa_refused'], log: '밀항자 노아를 다음 항구에서 끝등불로 돌려보냈다.' }, next: 'e' },
        ],
      },
      d: {
        speaker: 'noa',
        text: '노아의 얼굴이 환해진다. "약속할게! 나 요리도 할 줄 알아. 아, 이 건빵은 미안."',
      },
      e: {
        speaker: 'noa',
        text: '노아가 아무 말 없이 고개를 끄덕인다. 하지만 눈은 관측창 너머 성운 쪽에서 떨어지지 않는다.',
      },
    },
  },

  // ───── 랜덤 항해 사건
  {
    id: 'ev_micrometeor', title: '미세 유성우', trigger: 'travel', weight: 3,
    start: 'a',
    nodes: {
      a: {
        text: '경보가 울린다. 모래알만 한 유성들이 선체를 두드린다.',
        choices: [
          { text: '미로에게 긴급 수리를 맡긴다.', cond: { crew: 'miro' }, effect: { res: { hull: -3 }, affinity: { miro: 1 } }, next: 'fixed' },
          { text: '최대 속도로 빠져나간다.', effect: { res: { hull: -10, fuel: -2 } } },
        ],
      },
      fixed: { speaker: 'miro', text: '"땜질 끝! 흠집 몇 개는 훈장이라고 치죠."' },
    },
  },
  {
    id: 'ev_pod', title: '표류하는 화물 캡슐', trigger: 'travel', weight: 2,
    start: 'a',
    nodes: {
      a: {
        text: '주인 없는 화물 캡슐이 천천히 회전하며 떠다닌다.',
        choices: [
          { text: '건져 올린다.', effect: { res: { food: 12 }, cargo: { water: 2 } }, next: 'b' },
          { text: '함정일 수도 있다. 지나친다.' },
        ],
      },
      b: { text: '보존 식량과 얼음물이 들어 있다. 운이 좋았다.' },
    },
  },
  {
    id: 'ev_distress', title: '구조 요청', trigger: 'travel', weight: 2,
    start: 'a',
    nodes: {
      a: {
        speaker: '광산선 "도토리"',
        text: '"여기는 광산선 도토리호. 생명유지장치가 고장 났다. 식량과 부품을 나눠 줄 수 있나?"',
        choices: [
          { text: '식량을 나눠 준다. (식량 10)', cond: { min: { food: 10 } }, lockedHint: '식량이 부족하다', effect: { res: { food: -10, credits: 40 }, affinity: { elias: 1, noa: 1 }, rep: { jupiter: 1 } }, next: 'b' },
          { text: '"미안하다. 우리도 여유가 없다."', effect: { affinity: { noa: -1 } } },
        ],
      },
      b: { speaker: '광산선 "도토리"', text: '"이 은혜는 잊지 않겠다! 약소하지만 받아 줘." 그들이 크레딧을 송금한다.' },
    },
  },
  {
    id: 'ev_quarrel', title: '식당의 말다툼', trigger: 'travel', weight: 2,
    cond: { crew: 'miro' },
    start: 'a',
    nodes: {
      a: {
        speaker: 'miro',
        cond: { crew: 'elias' }, elseNext: 'solo',
        text: '"엘리아스! 엔진실에 노트 좀 두지 말라고! 냉각수에 젖었잖아!"',
        next: 'b',
      },
      b: {
        speaker: 'elias',
        text: '"거기가 제일 조용하단 말이에요! 그리고 그 노트엔 6개월 치 연구가…"',
        choices: [
          { text: '미로 편을 든다. "엔진실은 미로의 구역이야."', effect: { affinity: { miro: 1, elias: -1 } } },
          { text: '엘리아스 편을 든다. "연구 공간을 따로 만들어 주자."', effect: { affinity: { elias: 1, miro: -1 } } },
          { text: '"둘 다 그만. 미로는 선반을 만들고, 엘리아스는 노트를 옮겨."', effect: { affinity: { miro: 1, elias: 1 } }, next: 'c' },
        ],
      },
      c: { text: '다음 날, 엔진실 구석에 미로가 만든 방수 선반이 생겼다. 엘리아스의 노트가 가지런히 꽂혀 있다.' },
      solo: { speaker: 'miro', text: '미로가 엔진실에서 혼자 투덜거린다. "말동무가 필요해… 엔진 말고."' },
    },
  },
  {
    id: 'ev_stargaze', title: '조용한 밤', trigger: 'travel', weight: 2,
    start: 'a',
    nodes: {
      a: {
        text: '아무 일도 없는 밤. 엔진 소리만 낮게 울린다. 관측창 밖으로 은하수가 강물처럼 흐른다.',
        choices: [
          { text: '서윤과 별을 본다.', cond: { crew: 'seoyun' }, effect: { affinity: { seoyun: 1 } }, next: 'sy' },
          { text: '노아에게 별 이야기를 들려준다.', cond: { crew: 'noa' }, effect: { affinity: { noa: 1 } }, next: 'noa' },
          { text: '항해일지를 쓴다.', effect: { log: '조용한 밤. 미지의 별들 사이에서 이 배는 아주 작다. 그래서 좋다.' } },
        ],
      },
      sy: { speaker: 'seoyun', text: '"저 별엔 아직 이름이 없어요. 함장이 붙여 볼래요?" 서윤이 장난스럽게 묻는다.' },
      noa: { speaker: 'noa', text: '"저 별까지 가려면 몇 년 걸려?" 노아가 하품을 하며 묻다가 잠든다.' },
    },
  },
  {
    id: 'ev_flare', title: '태양 플레어', trigger: 'travel', weight: 2,
    cond: { notFlag: 'crossed_gate' },
    start: 'a',
    nodes: {
      a: {
        text: '태양이 거대한 플레어를 뿜는다. 방사선 경보가 울린다.',
        choices: [
          { text: '방어막에 전력을 돌린다. (연료 4)', effect: { res: { fuel: -4 } } },
          { text: '그대로 버틴다.', effect: { res: { hull: -8 } } },
        ],
      },
    },
  },
  {
    id: 'ev_pirate', title: '해적 정찰선', trigger: 'travel', weight: 2,
    cond: { flag: 'crossed_gate' },
    start: 'a',
    nodes: {
      a: {
        speaker: '해적',
        text: '"거기 탐사선! 화물 좀 나눠 쓰자고!" 작은 무장선 한 척이 따라붙는다.',
        choices: [
          { text: '크레딧을 던져 준다. (100)', cond: { min: { credits: 100 } }, lockedHint: '크레딧이 부족하다', effect: { res: { credits: -100 } } },
          { text: '서윤에게 회피 기동을 맡긴다.', cond: { crew: 'seoyun' }, effect: { res: { fuel: -3 }, affinity: { seoyun: 1 } }, next: 'evade' },
          { text: '정면으로 맞선다.', effect: { res: { hull: -15 } }, next: 'fight' },
        ],
      },
      evade: { speaker: 'seoyun', text: '여명호가 소행성 그림자 사이로 미끄러져 사라진다. "따라올 테면 와 보라지."' },
      fight: { text: '몇 번의 사격 끝에 해적선이 물러난다. 선체에 그을음이 남았다.' },
    },
  },
  {
    id: 'ev_signal', title: '희미한 신호', trigger: 'travel', weight: 2,
    cond: { flag: 'crossed_gate', crew: 'elias' },
    start: 'a',
    nodes: {
      a: {
        speaker: 'elias',
        text: '"함장님, 에코예요! 여기서 더 또렷해요." 엘리아스가 스피커 볼륨을 올린다. 낮고 긴 울림이 함교를 채운다.',
        choices: [
          { text: '함께 듣는다.', effect: { affinity: { elias: 1 } }, next: 'b' },
          { text: '"기록해 두고 쉬어요."', effect: {} },
        ],
      },
      b: { speaker: 'elias', text: '"들려요? 여기, 이 부분이 반복될 때마다 조금씩 바뀌어요. 이건 노래예요. 아니, 질문이에요."' },
    },
  },
];
