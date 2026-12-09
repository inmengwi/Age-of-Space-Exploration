import type { Scene, SceneNode } from '../types';

// The world told through play: station news that opens the codex, three quests of the setting
// (메아리호, 제0국, 침묵석), travel events and crew talks. See data/lore for the codex itself.

// ───────────────────────────── 침묵석: three stones, the last one found tells the story
function muteStone(id: string, system: string, flag: string, title: string, scene: string, find: string): Scene {
  const left = '침묵석 조각을 화물칸 차폐함에 넣는다. 에리다니 연구소 사람들이 말한 조용한 별은 울프 359, GJ 1061, 티가든 별. 아직 남은 곳이 있다.';
  const tail: Record<string, SceneNode> = {
    c1: { cond: { notFlag: 'mute_wolf' }, elseNext: 'c2', text: left },
    c2: { cond: { notFlag: 'mute_gj' }, elseNext: 'c3', text: left },
    c3: { cond: { notFlag: 'mute_tee' }, elseNext: 'all', text: left },
    all: {
      text: '세 번째 돌을 차폐함에 넣는 순간, 함 안의 모든 스피커가 꺼진다. 완전한 정적.\n그리고 세 돌이 동시에 빛을 낸다. 유리 기록보관소의 결정처럼, 빛과 소리가 짝지어 흘러나온다.',
      next: 'all2',
    },
    all2: {
      text: '고리를 짓던 이들이 두 무리로 갈라선다. 한 무리는 고리마다 노래를 불어넣는다. 다른 무리는 검은 돌을 들고 그 뒤를 따라가, 은하의 절반에 걸쳐 고리를 하나씩 잠재운다. 싸움은 없다. 서로를 오래 바라보는 장면이 있을 뿐이다.\n마지막 장면에서 돌을 든 무리가 은하 바깥 어둠을 향해 고개를 든다.',
      next: 'all3',
    },
    all3: { speaker: 'elias', cond: { crew: 'elias' }, elseNext: 'all4', text: '엘리아스가 마지막 문장을 받아 적고 한참 말이 없다. "…\'듣는 자가 깨어나지 않도록.\' 이게 끝이에요. 함장님, 우리 트라피스트-1에서 대답했잖아요."', next: 'all4' },
    all4: {
      text: '여울인은 하나가 아니었다. 그리고 그 절반은 무언가를 두려워했다.',
      effect: { set: ['mute_done'], discover: 'mute_stones', fame: 6, log: '침묵석 세 개가 함께 울리며 여울인의 마지막 기록을 보여 주었다. 여울인의 절반은 "듣는 자"를 두려워해 고리를 침묵시켰다.' },
    },
  };
  return {
    id, title, trigger: 'arrive', at: system, priority: 40, cond: { flag: 'heard_mute' },
    start: 'a',
    nodes: {
      a: { text: scene, next: 'b' },
      b: { text: find, effect: { set: [flag, 'mute_any'], fame: 2, res: { credits: 120 } }, next: 'c1' },
      ...tail,
    },
  };
}

export const LORE_SCENES: Scene[] = [
  // ───────────────────────────── 태양계
  {
    id: 'lr_luna_treaty', title: '조약 갱신 방송', trigger: 'dock', at: 'luna', priority: 20, cond: { flag: 'prologue' },
    start: 'a',
    nodes: {
      a: {
        text: '부두 천장의 대형 화면에 바너드 조약 서명식 영상이 다시 흐른다. 2322년, 지구연합과 화성 상업동맹의 대표가 악수하고, 목성권 대표가 그 손 위에 종을 하나 올려놓는 장면.\n자막이 지나간다. "조약 갱신까지 1년. 의회, 41광년 경계 확장안 논의 시작."',
        next: 'b',
      },
      b: {
        speaker: '부두 노동자',
        text: '"경계를 넓히면 뭐 해. 넓힌 만큼 연합 순찰함이 늘어나는 거지. 화성은 장부 들고 오고, 목성은 종 들고 오고. 에코 때문에 다들 눈이 벌게졌어."',
        choices: [
          { text: '"에코가 그렇게 큰일인가요?"', next: 'c' },
          { text: '고개를 끄덕이고 지나간다.', effect: { set: ['lr_treaty'] } },
        ],
      },
      c: {
        speaker: '부두 노동자',
        text: '"별 사이에 길을 놓은 누군가가 있다는 거잖아. 그 길의 주인이 누가 되느냐는 거지. 조약 문구 하나로."',
        effect: { set: ['lr_treaty'], log: '바너드 조약 갱신이 1년 남았다. 에코를 두고 세 세력이 조약 문구를 다시 읽고 있다.' },
      },
    },
  },
  {
    id: 'lq_bureau', title: '회색 정장의 남자', trigger: 'dock', at: 'luna', priority: 60, cond: { flag: 'seoyun_proof', notFlag: 'lr_bureau' },
    start: 'a',
    nodes: {
      a: { text: '하역장을 나서는데 회색 정장 차림의 남자가 길을 막는다. 손에는 서류 가방, 얼굴에는 정중한 미소.', next: 'b' },
      b: {
        speaker: '칼 베니크',
        text: '"함장님. 특수 자산 관리국의 칼 베니크입니다. 다들 제0국이라고 부르더군요.\n로스 154에서 회수하신 블랙박스 말입니다. 그건 연합의 자산입니다. 600 크레딧에 돌려받고 싶습니다. 그리고 그 내용은… 잊어 주셨으면 합니다."',
        next: 'c',
      },
      c: { speaker: 'seoyun', cond: { crew: 'seoyun' }, elseNext: 'd', text: '서윤의 목소리가 낮게 떨린다. "제7함대에 그 명령을 내린 게 당신들이었군요."', next: 'd' },
      d: {
        speaker: '칼 베니크',
        text: '"제 전임자의 서명이었습니다. 변명은 하지 않겠습니다. 다만 이유는 아셔야겠지요.\n2288년, 세드나 탐사선이 결정 파편 하나를 주워 왔습니다. 서하경 박사의 방정식은 그 파편의 격자를 옮겨 적은 것입니다. 우리의 도약 엔진은 처음부터 우리 것이 아니었어요.\n그리고 로스 154의 신호는 그 파편과 같은 파형이었습니다. 주인이 돌아온 거라고, 우리는 생각했습니다."',
        effect: { set: ['lr_bureau', 'bureau_files'], discover: 'bureau_zero' },
        next: 'e',
      },
      e: {
        text: '베니크가 서류 가방을 연다. 크레딧 칩이 가지런히 놓여 있다.',
        choices: [
          { text: '블랙박스를 넘긴다. (600 크레딧)', effect: { res: { credits: 600 }, rep: { earth: 3 }, affinity: { seoyun: -3 }, set: ['bureau_sold'], log: '제0국에 제7함대의 블랙박스를 넘겼다. 인류의 도약 엔진이 여울인의 기술이었다는 것을 알게 되었다.' }, next: 'sold' },
          { text: '"거절합니다. 사본은 화성 학회로 보내죠."', effect: { rep: { earth: -2, mars: 2 }, fame: 4, affinity: { seoyun: 2 }, log: '제0국의 제안을 거절하고 블랙박스 사본을 화성 성간학회에 보냈다.' }, next: 'refused' },
          { text: '"자유항 방송에 전부 공개하겠습니다."', effect: { rep: { earth: -3, jupiter: 2 }, fame: 6, affinity: { seoyun: 1 }, log: '제7함대의 진실과 세드나 파편 이야기를 자유항 방송에 공개했다.' }, next: 'public' },
        ],
      },
      sold: { speaker: '칼 베니크', text: '"현명하십니다. 이 세계는 아직 그 진실을 감당할 준비가 안 됐어요." 그가 블랙박스를 가방에 넣는다. 서윤은 끝내 당신을 보지 않는다.' },
      refused: { speaker: '칼 베니크', text: '"…아쉽군요. 그래도 함장님이 무엇을 쥐고 있는지는 아셨으니, 그걸로 됐습니다." 그는 정중하게 고개를 숙이고 인파 속으로 사라진다.\n그날 이후, 연합 검문소의 검사가 조금 길어진다.' },
      public: { text: '사흘 뒤, 칼리스토의 해적 방송이 제7함대의 마지막 교신을 내보낸다. 루나 의회가 발칵 뒤집히고, 화성 장부원은 침묵하고, 목성권 부두마다 종이 울린다.\n조약 갱신 회의가 한 달 미뤄졌다는 소식이 들린다.' },
    },
  },
  {
    id: 'lr_mars_ledger', title: '빚 셈 날', trigger: 'dock', at: 'mars', priority: 20, cond: { done: 'mars_academy' },
    start: 'a',
    nodes: {
      a: { text: '아레스 항 광장에 사람들이 모여 있다. 바닥에 새겨진 세 겨울의 배급 장부 위에서, 사람들이 다 갚은 빚 문서를 한 장씩 불에 던진다. 불꽃이 오를 때마다 박수가 터진다.', next: 'b' },
      b: {
        speaker: '장부원 대리',
        text: '"오늘은 빚 셈 날입니다! 세 겨울에 우리 조상들은 물 한 컵까지 장부에 적었지요. 덕분에 살았습니다. 일곱 가문의 이름으로, 모든 빚은 갚아집니다!"',
        next: 'c',
      },
      c: { speaker: 'miro', cond: { crew: 'miro' }, elseNext: 'd', text: '미로가 불꽃을 보며 중얼거린다. "일곱 가문이래. 원래는 여덟이었어요. 카탄 가문. 장부에서 지워진 집안. …우리 할머니 성이 카탄이었어요."', effect: { affinity: { miro: 1 } }, next: 'd' },
      d: {
        text: '불꽃 하나가 당신 앞에 떨어진다. 누군가 웃으며 빈 종이를 건넨다. "함장님도 태울 빚 하나 적으세요."',
        choices: [
          { text: '스승에게 진 빚을 적어 태운다.', cond: { hero: 'voyager' }, effect: { set: ['lr_houses'], rep: { mars: 1 }, log: '화성의 빚 셈 날에 스승 강도현에게 진 빚을 적어 태웠다. 아직 다 갚지는 못했지만.' } },
          { text: '갚지 못한 빚 하나를 적어 태운다.', cond: { notHero: 'voyager' }, effect: { set: ['lr_houses'], rep: { mars: 1 }, log: '화성의 빚 셈 날에 갚지 못한 빚 하나를 적어 태웠다.' } },
          { text: '종이를 접어 주머니에 넣는다.', effect: { set: ['lr_houses'] } },
        ],
      },
    },
  },
  {
    id: 'lq_mute_report', title: '학장의 부탁', trigger: 'dock', at: 'mars', priority: 30, cond: { flag: 'mute_done', notFlag: 'mute_reported' },
    start: 'a',
    nodes: {
      a: {
        speaker: '아다 오세이 학장',
        text: '"침묵석 세 개가 함께 울렸다고요? 함장, 그 기록은 학회가 300년 동안 찾던 것입니다. 500 크레딧. 그리고 학회 연감에 함장의 이름을 올리지요.\n…다만, 학회 이사회에는 정적회 신자가 둘 있습니다. 이 기록을 묻어 두려 할지도 몰라요."',
        choices: [
          { text: '학회에 기록을 넘긴다.', effect: { res: { credits: 500 }, rep: { mars: 2 }, fame: 3, set: ['mute_reported'], log: '여울인의 마지막 기록을 화성 성간학회에 넘겼다.' }, next: 'b' },
          { text: '"이건 아직 누구에게도 넘기지 않겠습니다."', effect: { set: ['mute_reported'] }, next: 'c' },
        ],
      },
      b: { speaker: '아다 오세이 학장', text: '"증명된 것만 적는다. 학회 표어죠. 오늘 처음으로 그 표어가 자랑스럽네요."' },
      c: { speaker: '아다 오세이 학장', text: '"…그것도 하나의 답이겠지요. 듣는 자가 정말 있다면, 아는 사람은 적을수록 좋을지도 모르니까요."' },
    },
  },
  {
    id: 'lr_callisto_bell', title: '211일의 종', trigger: 'dock', at: 'callisto', priority: 20,
    start: 'a',
    nodes: {
      a: { text: '부두에 매달린 낡은 종이 울린다. 하역 크레인이 일제히 멈추고, 채굴꾼들이 드릴을 내려놓는다. 누군가 박자를 맞춰 발을 구르기 시작한다.', next: 'b' },
      b: {
        speaker: '부두 평의회 종지기',
        text: '"211일째 날이오, 함장. 2187년에 우리 할아버지들이 얼음을 한 덩이도 안 내보낸 날수지. 오늘은 자유항 전체가 쉬오. 노래 한 소절 하고 가시오."',
        choices: [
          { text: '얼음 노래를 따라 부른다.', effect: { set: ['lr_ice'], rep: { jupiter: 1 }, log: '칼리스토 자유항에서 211일의 종이 울렸다. 채굴꾼들과 얼음 노래를 불렀다.' }, next: 'c' },
          { text: '조용히 듣기만 한다.', effect: { set: ['lr_ice'] }, next: 'c' },
        ],
      },
      c: { text: '노래는 가사보다 박자다. 드릴이 얼음을 때리는 박자. 이상하게도 어디선가 들어 본 박자 같다.' },
    },
  },

  // ───────────────────────────── 태양 근방
  {
    id: 'lr_proxima_stone', title: '약속호의 비석', trigger: 'dock', at: 'proxima_b', priority: 20,
    start: 'a',
    nodes: {
      a: { text: '돔 입구 곁에 검은 비석이 서 있다. 이름 수백 개가 새겨져 있고, 맨 위에 한 줄.\n"먼저 떠나 늦게 닿은 이들에게."\n비석 앞에는 밀 이삭이 놓여 있다.', next: 'b' },
      b: {
        speaker: '개척지 노인',
        text: '"약속호. 2222년에 지구를 떠나 85년을 날아온 세대선이지. 2307년에 여기 도착했는데, 한 해 전에 도약선 타고 하루 만에 온 우리가 돔을 다 지어 놓은 뒤였어.\n그 사람들 표정을 잊을 수가 없어. 우리가 마중 나갔는데, 대부분 배에서 내리지 않았지. 그 길로 다시 떠났어. 지금 방랑 선단이 그 사람들이야."',
        effect: { set: ['lr_slow'], log: '프록시마에서 느린 배 약속호의 비석을 보았다. 방랑 선단은 늦게 도착한 세대선 사람들의 후손이다.' },
      },
    },
  },
  {
    id: 'lr_barnard_wall', title: '두 이름의 벽', trigger: 'dock', at: 'barnard_e', priority: 20,
    start: 'a',
    nodes: {
      a: { text: '갱도 입구의 벽에 이름이 빼곡하다. 절반은 연합식 이름표, 절반은 화성식 장부 번호. 경계 전쟁 때 이 갱도는 주인이 네 번 바뀌었다.', next: 'b' },
      b: {
        speaker: '바너드 광부',
        text: '"위에선 지구니 화성이니 싸웠지만, 갱도가 무너지면 누가 어느 편인지 따질 틈이 없어. 그래서 이름도 같이 새겼지.\n전쟁 끝나고 무기 안 내려놓은 놈들은 UV 고래로 갔어. 까마귀단 말이야. 그 두목도 여기서 싸웠지."',
        effect: { set: ['lr_war'], log: '바너드 채굴기지에서 경계 전쟁 이야기를 들었다.' },
      },
    },
  },
  {
    id: 'lr_eri_stone', title: '휴게실의 검은 돌', trigger: 'dock', at: 'epseri_belt', priority: 30,
    start: 'a',
    nodes: {
      a: { text: '연구소 휴게실 선반에 주먹만 한 검은 돌들이 모여 있다. 연구원 하나가 돌 앞에 무전기를 대자, 잡음이 뚝 끊긴다.', next: 'b' },
      b: {
        speaker: '연구원 미나',
        text: '"이 돌, 전파를 먹어요. 소리도요. 처음엔 울프 359 근처에서 주웠어요. 이상한 건, 이 돌이 나오는 곳마다 고리 신호가 끊긴다는 거예요. 학회는 고장 난 고리라고 하는데…\n신호가 뚝 끊기는 별이 세 곳 있어요. 울프 359, GJ 1061, 티가든 별. 누가 직접 가서 큰 돌을 찾아 주면 좋겠는데."',
        effect: { set: ['heard_mute'], log: '에리다니 연구소에서 전파를 삼키는 검은 돌 이야기를 들었다. 고리 신호가 끊기는 별은 울프 359, GJ 1061, 티가든 별.' },
      },
    },
  },
  {
    id: 'lr_tau_chapel', title: '울림회 예배당', trigger: 'dock', at: 'tauceti_disk', priority: 20,
    start: 'a',
    nodes: {
      a: { text: '자유항 구석의 작은 예배당. 제단 대신 커다란 수신기가 놓여 있고, 사람들이 눈을 감고 잡음에 귀를 기울이고 있다.', next: 'b' },
      b: {
        speaker: '울림회 조율사',
        text: '"우주는 누군가 부르다 만 노래입니다. 처음 부른 이들은 떠났지요. 남은 우리가 마저 부르기를 기다리면서.\n2296년, 메아리호가 마지막으로 보낸 전파에 합창이 섞여 있었어요. 그게 우리의 첫 경전입니다."',
        next: 'c',
      },
      c: { speaker: 'noa', cond: { crew: 'noa' }, elseNext: 'd', text: '노아가 수신기 앞에서 멈춘다. 조율사가 노아의 얼굴을 오래 들여다본다. "…청음아로구나. 꿈에서 노래를 듣지?" 노아가 당신 뒤로 숨는다.', next: 'd' },
      d: { text: '예배당을 나서는데 조율사가 등 뒤에서 말한다. "대답하는 법을 찾게 되면, 우리에게도 들려주세요."', effect: { set: ['lr_resonance'], log: '고래자리 자유항에서 울림회의 예배당에 들렀다.' } },
    },
  },
  {
    id: 'lr_tau_elder', title: '빈 밧줄의 원로', trigger: 'dock', at: 'tauceti_disk', priority: 25,
    start: 'a',
    nodes: {
      a: { text: '예배당 옆 술집. 손목에 굵은 밧줄 매듭을 감은 노파가 혼자 잔을 비우고 있다. 방랑 선단의 원로다.', next: 'b' },
      b: {
        speaker: '할라 메이',
        text: '"여명호. 등불 서약을 지키는 배지. 앉아요.\n나는 약속호에서 태어났어. 85년 항해의 마지막 해에 열 살이었지. 프록시마의 돔을 보던 날 어른들이 울던 걸 기억해."',
        next: 'c',
      },
      c: {
        speaker: '할라 메이',
        text: '"느린 배는 셋이었어. 약속, 인내, 그리고 메아리. 메아리호는 이 별, 고래자리 타우로 오고 있었지. 2296년에 마지막 전파를 보냈어. 합창 같은 소리와 한 줄. \'노래하는 별 쪽으로 방향을 튼다.\'\n선단은 지금도 메아리호 몫의 밧줄을 매어 둬. 찾아 주면, 줄을 거둘 수 있겠지."',
        effect: { set: ['lr_nomad', 'heard_echo_ship'], log: '방랑 선단 원로 할라 메이에게 사라진 세대선 메아리호 이야기를 들었다. "노래하는 별 쪽으로 방향을 튼다."' },
        next: 'd',
      },
      d: { speaker: 'elias', cond: { crew: 'elias' }, text: '엘리아스가 속삭인다. "노래하는 별이라면… YZ 고래예요. 여기서 1.6광년."' },
    },
  },
  {
    id: 'lq_echo_ship', title: '메아리호', trigger: 'arrive', at: 'yzceti', priority: 40, cond: { flag: 'heard_echo_ship' },
    start: 'a',
    nodes: {
      a: { text: '수신기가 낡은 구조 부호를 잡는다. 22세기 형식. 신호를 따라가자 행성 그림자 속에 길이 2킬로미터의 원통이 떠 있다. 회전이 멈춘 거주 구역, 얼어붙은 태양 돛.\n선체에 새겨진 이름: 메아리.', next: 'b' },
      b: { text: '배 안은 고요하다. 마지막 세대는 함 중앙의 정원에 잠들어 있다. 얼어붙은 나무들 사이에 작은 비석들. 함교에는 손으로 쓴 항해일지가 펼쳐진 채 남아 있다.', next: 'c' },
      c: {
        speaker: '메아리호 항해일지',
        text: '"2296년. 고래자리 타우로 가는 길에 노래를 들었다. 처음엔 잡음인 줄 알았다. 모두 투표했다. 목적지를 바꾸기로.\n…연료가 모자라 다시는 돌아갈 수 없다. 괜찮다. 우리는 노래하는 별 곁에서 노래를 받아 적는다. 언젠가 누군가 이 기록을 찾을 것이다.\n우리는 늦지 않았다. 처음 들은 사람이 우리다."',
        next: 'd',
      },
      d: { speaker: 'noa', cond: { crew: 'noa' }, elseNext: 'e', text: '노아가 일지에 적힌 악보를 손가락으로 따라간다. "이거… 내가 꿈에서 듣던 거랑 똑같아. 이 사람들, 50년 전에 벌써 들었던 거야."', next: 'e' },
      e: {
        text: '항해일지를 어떻게 할까.',
        choices: [
          { text: '일지를 챙기고, 메아리호 곁에 등불 부표를 남긴다.', effect: { set: ['echo_ship_found'], discover: 'echo_ship', fame: 5, log: 'YZ 고래에서 사라진 세대선 메아리호를 찾았다. 항해일지를 챙기고 등불 부표를 남겼다.' }, next: 'f' },
          { text: '일지와 함께 화물칸의 씨앗 금고도 회수한다.', effect: { set: ['echo_ship_found'], discover: 'echo_ship', fame: 3, cargo: { seeds: 4 }, log: 'YZ 고래에서 메아리호를 찾았다. 항해일지와 씨앗 금고를 회수했다.' }, next: 'f' },
        ],
      },
      f: { text: '여명호가 떠나는 동안, 노래하는 행성의 전파가 메아리호의 빈 선체를 스친다. 50년 동안 그래 왔듯이.\n할라 메이에게 이 일지를 가져가야 한다.' },
    },
  },
  {
    id: 'lq_echo_return', title: '밧줄을 거두는 날', trigger: 'dock', at: 'tauceti_disk', priority: 60, cond: { flag: 'echo_ship_found', notFlag: 'echo_ship_returned' },
    start: 'a',
    nodes: {
      a: { text: '할라 메이가 항해일지를 받아 든다. 마지막 장을 읽는 동안 그녀의 손이 떨린다.', next: 'b' },
      b: {
        speaker: '할라 메이',
        text: '"\'처음 들은 사람이 우리다.\' …그래, 그 사람들은 늦지 않았구나. 우리 중에 처음으로 늦지 않은 배였어."',
        choices: [
          { text: '일지를 선단에 돌려준다.', effect: { set: ['echo_ship_returned'], rep: { nomad: 3 }, fame: 4, log: '메아리호의 항해일지를 방랑 선단에 돌려주었다. 선단은 50년 만에 메아리호 몫의 밧줄을 거둔다.' }, next: 'c' },
          { text: '"학회가 이 일지를 비싸게 살 겁니다." (사본 값 350 크레딧)', effect: { set: ['echo_ship_returned'], rep: { nomad: 1 }, res: { credits: 350 } }, next: 'd' },
        ],
      },
      c: { speaker: '할라 메이', text: '"좀생이 정거장에 가거든 매듭 회의에 이 이야기를 해 줘요. 선단이 여명호의 이름을 노래에 넣을 거예요."' },
      d: { speaker: '할라 메이', text: '"장부의 길을 걷는 함장이로군. 좋아요, 값은 치르지. 원본은 선단이 가져가요."' },
    },
  },
  {
    id: 'lr_ross_cup', title: '비워 둔 잔', trigger: 'dock', at: 'ross128_b', priority: 20, cond: { done: 'bori_tavern' },
    start: 'a',
    nodes: {
      a: { text: '"마지막 불빛"의 벽, 강도현의 사진 아래에 빈 잔이 놓여 있다. 보리 할머니가 행주로 잔을 닦아 다시 놓는다.', next: 'b' },
      b: {
        speaker: '보리 할머니',
        text: '"등불 서약 알지? 처음 닿은 별에 불을 켜 두는 것. 도현이는 가는 데마다 부표를 남겼어. 그래서 이 잔도 늘 비워 두는 거야. 불이 켜져 있는 한, 돌아올 수도 있으니까."',
        effect: { set: ['lr_pioneers'] },
      },
    },
  },
  {
    id: 'lr_crow_code', title: '까마귀의 셈법', trigger: 'dock', at: 'uvceti_crow', priority: 20, cond: { done: 'crow_den' },
    start: 'a',
    nodes: {
      a: { text: '부두 기둥에 손으로 쓴 규칙이 붙어 있다.\n"하나. 값을 치른 자는 건드리지 않는다. 둘. 빼앗을 땐 셋 중 하나만. 셋. 둥지에서 거짓말한 자는 둥지를 떠난다."', next: 'b' },
      b: {
        speaker: '진 카스텔',
        text: '"경계 전쟁 끝나고 연합도 화성도 우리한테 무기를 내려놓으래. 그 무기로 지켜 줬던 사람들한테 빚만 남기고. 그래서 여기 왔지.\n해적도 셈은 해. 셈 안 하는 건 의회 놈들이야."',
        effect: { set: ['lr_crow'], rep: { pirate: 1 } },
      },
    },
  },

  muteStone('lq_mute_wolf', 'wolf359', 'mute_wolf', '울프 359의 침묵',
    '경계 전쟁 때 세 번의 함대전이 벌어진 별. 플레어가 잦은 작은 붉은 별 곁에 전쟁의 잔해가 흩어져 있다. 그 사이로, 고리 하나가 반쯤 부서진 채 떠 있다. 아무 소리도 내지 않는다.',
    '고리 안쪽 면에 검은 돌 하나가 박혀 있다. 집채만 하다. 탐사정이 다가가자 통신이 뚝 끊긴다. 미리 준비한 차폐함으로 돌 조각을 떼어 낸다.'),
  muteStone('lq_mute_gj1061', 'gj1061', 'mute_gj', 'GJ 1061의 침묵',
    '세 행성을 거느린 조용한 붉은 왜성. 행성 사이 라그랑주 점에 고리 하나가 멈춰 있다. 다른 고리들과 같은 모양인데, 빛도 노래도 없다.',
    '고리의 이음매마다 검은 돌이 촘촘히 박혀 있다. 누군가 정성껏, 하나도 빠뜨리지 않고 입을 막았다. 가장 작은 돌 하나를 차폐함에 넣는다.'),
  muteStone('lq_mute_teegarden', 'teegarden', 'mute_tee', '티가든 별의 침묵',
    '지구와 크기가 비슷한 행성을 둘 거느린 어두운 별. 행성 b 궤도 근처에 고리 하나가 있다. 고리 한가운데에 검은 원반이 걸려 있어, 마치 감은 눈 같다.',
    '원반 자체가 하나의 거대한 침묵석이다. 탐사정이 가장자리를 조심스럽게 떼어 내자, 고리가 아주 짧게, 숨을 쉬듯 떨린다. 그리고 다시 조용해진다.'),

  // ───────────────────────────── 41광년 바깥
  {
    id: 'lr_aldebaran_oath', title: '출정식', trigger: 'dock', at: 'aldebaran_b', priority: 20,
    start: 'a',
    nodes: {
      a: { text: '부두에서 원정대 출정식이 열리고 있다. 대원들이 한 줄로 서서 부두 벽에 이름을 적고, 함께 서약을 외운다.', next: 'b' },
      b: {
        speaker: '개척단 원정대장',
        text: '"우리는 어느 깃발도 달지 않는다. 처음 닿은 별에 불을 켜고, 뒤에 오는 이를 위해 길을 남긴다. 돌아오면 이름을 지우고, 돌아오지 못하면 불이 대신 남는다."\n벽에는 지워지지 않은 이름이 훨씬 많다.',
        effect: { set: ['lr_pioneers'], rep: { deep: 1 }, log: '알데바란 관문항에서 심우주 개척단의 등불 서약을 들었다.' },
      },
    },
  },
  {
    id: 'lr_merope_rope', title: '매듭 회의', trigger: 'dock', at: 'merope_port', priority: 20,
    start: 'a',
    nodes: {
      a: { text: '배 수백 척을 잇는 통로의 가장 안쪽, 원로들이 둥글게 앉은 매듭 회의장. 천장에 밧줄 수백 가닥이 드리워져 있다. 한 가닥만 끝이 비어 있다.', next: 'b' },
      b: { cond: { flag: 'echo_ship_returned' }, elseNext: 'c', text: '원로들이 당신을 알아보고 일어선다. 할라 메이의 소식이 먼저 와 있었다. 그들이 빈 밧줄의 끝을 여명호의 휘장에 묶고, 다 함께 노래를 부른다. 후렴에 여명호의 이름이 들어 있다.', effect: { set: ['lr_nomad'], rep: { nomad: 2 }, fame: 3, log: '좀생이 정거장의 매듭 회의가 메아리호의 밧줄을 거두며 여명호의 이름을 노래에 넣었다.' } },
      c: {
        speaker: '매듭 회의 원로',
        text: '"줄을 끊지 않는다. 그게 우리의 유일한 법이오. 저 빈 줄은 메아리호 몫이지. 50년째 끝이 비어 있소. 고래자리 쪽에서 소식을 아는 사람이 있을지도 모르겠군."',
        effect: { set: ['lr_nomad'] },
      },
    },
  },
  {
    id: 'lr_trapezium_school', title: '청음아 학교', trigger: 'dock', at: 'trapezium', priority: 20,
    start: 'a',
    nodes: {
      a: { text: '관측소 한쪽의 작은 교실. 아이들 여남은 명이 저마다 흥얼거리고, 학자들이 그 소리를 악보로 받아 적는다. 서로 다른 별에서 온 아이들인데, 선율이 같다.', next: 'b' },
      b: { speaker: 'noa', cond: { crew: 'noa' }, elseNext: 'c', text: '노아가 교실 문 앞에서 멈춘다. 아이들 하나가 노아를 보고 같은 소절을 이어 부른다. 노아가 웃으며 그다음 소절을 받는다. 학자들이 받아 적던 손을 멈춘다.', effect: { affinity: { noa: 2 } }, next: 'c' },
      c: {
        speaker: '관측소 학자',
        text: '"청음아들이에요. 울림회는 축복이라 하고, 정적회는 경고라 하죠. 우리는 그냥 받아 적어요. 누가 맞는지는 노래가 끝나야 알겠죠."',
        effect: { set: ['lr_listeners'], log: '트라페지움 관측소에서 꿈에서 노래를 듣는 아이들, 청음아를 만났다.' },
      },
    },
  },
  {
    id: 'lr_omega_cloister', title: '정적회 수도원', trigger: 'dock', at: 'omegacen_rim', priority: 20,
    start: 'a',
    nodes: {
      a: { text: '해가 지는 시간. 정거장 안이 갑자기 조용해진다. 회색 옷의 수도사들이 복도에 앉아 창밖의 별 천만 개를 바라본다. 아무도 말하지 않는다.', next: 'b' },
      b: {
        text: '수도사 하나가 당신에게 쪽지를 건넨다.\n"노래하던 이들이 스스로 입을 다물었다면, 거기엔 이유가 있었을 것입니다. 대답하기 전에, 그 이유를 먼저 찾으십시오."',
        effect: { set: ['lr_still'], log: '오메가 센타우리의 정적회 수도원에서 말없는 경고를 받았다.' },
      },
    },
  },

  // ───────────────────────────── 항로의 사건들
  {
    id: 'ev_lr_pilgrims', title: '울림회 순례선', trigger: 'travel', once: true, weight: 1, cond: { notFlag: 'lr_resonance' },
    start: 'a',
    nodes: {
      a: {
        text: '낡은 여객선 한 척이 항로 옆에서 깜빡인다. 선체에 커다란 귀 모양의 문장. 울림회 순례선이다.\n"YZ 고래로 가는 순례자들입니다. 식량이 조금 모자라요. 나눠 주실 수 있을까요?"',
        choices: [
          { text: '식량 10을 나눠 준다.', cond: { min: { food: 15 } }, lockedHint: '식량이 부족하다', effect: { res: { food: -10 }, fame: 1, set: ['lr_resonance'] }, next: 'b' },
          { text: '정중하게 거절한다.', effect: { set: ['lr_resonance'] }, next: 'c' },
        ],
      },
      b: { text: '순례자들이 송신기로 노래 한 소절을 보내온다. "노래가 당신의 항로를 비추기를."' },
      c: { text: '순례선이 천천히 멀어진다. 그들의 송신기에서는 끊임없이 잡음이 흘러나온다. 무언가를 듣고 있는 잡음.' },
    },
  },
  {
    id: 'ev_lr_monks', title: '말없는 배', trigger: 'travel', once: true, weight: 1, cond: { notFlag: 'lr_still' },
    start: 'a',
    nodes: {
      a: {
        text: '무전에 아무 대답도 하지 않는 회색 배가 여명호 곁을 나란히 난다. 잠시 뒤 짧은 문자 하나가 온다.\n"우리는 정적회. 서원 중이라 말하지 못합니다. 노래에 대답하지 마십시오. 그들이 입을 다문 데는 이유가 있습니다."',
        effect: { set: ['lr_still'] },
        next: 'b',
      },
      b: { speaker: 'elias', cond: { crew: 'elias' }, text: '엘리아스가 화면을 노려본다. "대답하지 말라니. 누군가 말을 거는데 못 들은 척하라는 거잖아요."' },
    },
  },
  {
    id: 'ev_lr_courier', title: '가문의 밀사', trigger: 'travel', once: true, weight: 1,
    start: 'a',
    nodes: {
      a: {
        text: '작고 빠른 연락선이 도킹을 요청한다. 화성 림 가문의 문장. 밀사가 봉인된 상자 하나를 내민다.\n"다음 정거장까지만 맡아 주시죠. 내용은 묻지 마시고. 연합 검문에 걸리지만 않으면 됩니다."',
        choices: [
          { text: '맡는다. (150 크레딧)', effect: { res: { credits: 150 }, rep: { mars: 1, earth: -1 }, set: ['lr_houses'] }, next: 'b' },
          { text: '"묻지 말라는 짐은 싣지 않습니다."', effect: { set: ['lr_houses'] }, next: 'c' },
        ],
      },
      b: { text: '상자는 무사히 다음 정거장의 화성 상인에게 넘어갔다. 조약 갱신을 앞두고 일곱 가문의 연락선이 바쁘다.' },
      c: { speaker: '림 가문 밀사', text: '"장부의 길을 아는 분이군요. 기억해 두지요."' },
    },
  },
  {
    id: 'ev_lr_broadcast', title: '해적 방송', trigger: 'travel', once: true, weight: 1, cond: { notFlag: 'lr_treaty' },
    start: 'a',
    nodes: {
      a: {
        speaker: '칼리스토 해적 방송',
        text: '"…자유항의 형제자매 여러분, 조약 갱신까지 1년! 연합은 경계를 넓히자 하고, 화성은 유물 거래 독점권을 원하고, 우리 평의회는 둘 다에게 종을 팔 생각이죠. 오늘의 노래는 얼음 노래 3번…"',
        effect: { set: ['lr_treaty'] },
      },
    },
  },
  {
    id: 'dv_lr_lamp', title: '꺼진 등불', trigger: 'travel', once: true, weight: 1, cond: { deep: true },
    start: 'a',
    nodes: {
      a: {
        text: '심우주 한가운데, 작은 부표 하나가 신호 없이 떠 있다. 개척단의 등불 부표다. 표면에 원정대의 이름과 날짜. 2333년.',
        choices: [
          { text: '부표에 연료를 넣어 다시 불을 켠다. (연료 3)', cond: { min: { fuel: 6 } }, lockedHint: '연료가 부족하다', effect: { res: { fuel: -3 }, fame: 2, rep: { deep: 1 }, set: ['lr_pioneers'], log: '심우주에서 꺼진 등불 부표에 다시 불을 켰다.' }, next: 'b' },
          { text: '이름을 기록해 두고 지나간다.', effect: { set: ['lr_pioneers'] } },
        ],
      },
      b: { text: '부표가 다시 깜빡이기 시작한다. 이 길을 지나는 다음 배는 길을 잃지 않을 것이다.' },
    },
  },
  {
    id: 'dv_lr_listener', title: '캡슐 속의 노래', trigger: 'travel', once: true, weight: 1, cond: { deep: true, notFlag: 'lr_listeners' },
    start: 'a',
    nodes: {
      a: { text: '동면 중인 승무원들의 뇌파 기록이 이상하다. 서로 다른 캡슐에서, 같은 박자의 파동이 함께 오르내린다. 마치 모두 같은 노래를 꿈꾸는 것처럼.', next: 'b' },
      b: { speaker: 'noa', cond: { crew: 'noa' }, elseNext: 'c', text: '깨어난 노아가 눈을 비빈다. "다들 들었구나. 나만 듣는 줄 알았는데. 심우주에선 노래가 더 크게 들려."', effect: { set: ['lr_listeners'] } },
      c: { text: '깨어난 승무원들은 아무것도 기억하지 못한다. 다만 몇몇이 하루 종일 같은 선율을 흥얼거린다.', effect: { set: ['lr_listeners'] } },
    },
  },

  // ───────────────────────────── 동료들과 나누는 세계 이야기
  {
    id: 'talk_lr_seoyun', title: '깃발을 미워하는 법', trigger: 'crew', crew: 'seoyun', cond: { flag: 'fleet_seen' },
    start: 'a',
    nodes: {
      a: {
        speaker: 'seoyun',
        text: '"저는 경계 전쟁 끝나고 태어났어요. 조종학교에선 바너드 조약을 외우게 했죠. 41광년 안은 모두의 바다다. 연합 함대는 그 바다를 지킨다.\n그런데 그 함대가 누구의 명령으로 로스 154에 갔는지, 아직도 모르겠어요."',
        choices: [
          { text: '"알아낼 수 있을 거예요. 같이 찾아봐요."', effect: { affinity: { seoyun: 2 } }, next: 'b' },
          { text: '"깃발보다 사람을 믿어요."', effect: { affinity: { seoyun: 1 } }, next: 'c' },
        ],
      },
      b: { speaker: 'seoyun', text: '"…고마워요. 그런데 함장, 진실을 알게 돼도 그 깃발을 미워할 수 있을지 모르겠어요. 그게 제일 무서워요."' },
      c: { speaker: 'seoyun', text: '"사람이요. 그래요. 아스트라 함장님도 깃발이 아니라 저를 보내셨으니까."' },
    },
  },
  {
    id: 'talk_lr_miro', title: '지워진 가문', trigger: 'crew', crew: 'miro', cond: { flag: 'lr_houses' },
    start: 'a',
    nodes: {
      a: {
        speaker: 'miro',
        text: '"빚 셈 날 얘기 기억나요? 카탄 가문은 경계 전쟁 때 양쪽에 무기를 팔다가 망했대요. 장부에서 이름은 지워졌는데 빚은 안 지워졌어요. 그 빚이 돌고 돌아 고리상회 손에 들어갔고요.\n그러니까 제 빚은 사실 백 년 묵은 빚인 거예요. 웃기죠?"',
        choices: [
          { text: '"그 장부, 언젠가 같이 태우러 가요."', effect: { affinity: { miro: 2 } }, next: 'b' },
          { text: '"빚은 빚이죠. 그래도 당신이 진 건 아니에요."', effect: { affinity: { miro: 1 } }, next: 'c' },
        ],
      },
      b: { speaker: 'miro', text: '미로가 렌치를 빙글 돌린다. "약속한 거예요. 장부의 길에서 제일 큰 죄는 안 갚는 거거든요."' },
      c: { speaker: 'miro', text: '"맞아요. 저는 엔진만 졌어요. 그건 매일 갚고 있고요."' },
    },
  },
  {
    id: 'talk_lr_elias', title: '건너는 이들', trigger: 'crew', crew: 'elias', cond: { flag: 'key_grammar' },
    start: 'a',
    nodes: {
      a: {
        speaker: 'elias',
        text: '"함장님, 캅테인 결정에서 제일 많이 나온 낱말이 뭔지 아세요? 그들이 스스로를 부르던 이름이에요. 뜻은 \'건너는 이들\'.\n얕은 물살을 걸어서 건너는 곳을 우리말로 여울이라고 하잖아요. 그래서 여울인이라고 옮겼어요. 별 사이에 징검돌을 놓고 건너간 사람들."',
        choices: [
          { text: '"좋은 이름이에요. 학회도 받아들일 거예요."', effect: { affinity: { elias: 2 } }, next: 'b' },
          { text: '"그들은 어디로 건너간 걸까요?"', effect: { affinity: { elias: 1 } }, next: 'c' },
        ],
      },
      b: { speaker: 'elias', text: '"학회 표어가 \'증명된 것만 적는다\'예요. 이번엔 증명할 수 있어요." 그가 처음으로 자랑스럽게 웃는다.' },
      c: { speaker: 'elias', text: '"그게 문제예요. 건너간 곳에 대한 낱말은 하나도 없어요. 마치 일부러 지운 것처럼."' },
    },
  },
  {
    id: 'talk_lr_noa', title: '축복과 경고', trigger: 'crew', crew: 'noa', cond: { flag: 'lr_resonance' },
    start: 'a',
    nodes: {
      a: {
        speaker: 'noa',
        text: '"함장, 울림회 사람들은 나 같은 애를 청음아라고 부른대. 축복받은 아이래. 근데 정적회 사람들은 경고라고 한대.\n나는 그냥 꿈에서 노래가 들리는 건데. 그게 축복이야, 경고야?"',
        choices: [
          { text: '"그건 네가 정하는 거야."', effect: { affinity: { noa: 2 } }, next: 'b' },
          { text: '"둘 다 아니야. 그냥 너야."', effect: { affinity: { noa: 1 } }, next: 'c' },
        ],
      },
      b: { speaker: 'noa', text: '노아가 한참 생각한다. "그럼 축복으로 할래. 엄마도 이 노래를 들었으니까."' },
      c: { speaker: 'noa', text: '"그냥 나. 좋다, 그거." 노아가 다시 흥얼거린다.' },
    },
  },
];
