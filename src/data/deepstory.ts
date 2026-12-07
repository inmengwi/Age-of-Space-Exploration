// The galactic thread after (or alongside) chapter 1: the rings Echo opened lead across
// the Milky Way, from Tabby's Star to the black hole at its heart. Real places and real
// facts; the rings, the songs and every voice are fiction.
import type { Scene } from '../types';

export const DEEP_STORY: Scene[] = [
  {
    id: 'gx_deep_offer', title: '41광년 바깥', trigger: 'dock', at: 'luna',
    cond: { fame: 25 },
    start: 'a',
    nodes: {
      a: {
        speaker: '조선소 감독관',
        text: '조선소 감독관이 여명호 옆에 새 엔진 설계도를 펼친다.\n"심우주 도약 엔진. 동면 캡슐까지 딸려 나오는 물건입니다. 41광년 바깥, 수백 광년을 한 번에 건너죠. 연합 개척단이 이걸로 알데바란에 관문항을 세웠어요."',
        next: 'b',
      },
      b: {
        text: '설계도 귀퉁이에 은하 지도가 인쇄되어 있다. 태양은 그 지도에서 점 하나도 되지 않는다.\n\n(심우주 도약 엔진 Mk1은 Mk3 이상을 다루는 고급 조선소에서 살 수 있다. Mk2부터는 41광년 바깥 조선소에서만 판다.)',
        effect: { log: '심우주 도약 엔진 이야기를 들었다. 고급 조선소에서 살 수 있다.' },
      },
    },
  },
  {
    id: 'gx_tabby', title: '먼지 속의 성도', trigger: 'survey', at: 'tabby_dust', priority: 50,
    start: 'a',
    nodes: {
      a: {
        text: '태비의 별 빛을 불규칙하게 가리는 먼지 구름 안으로 탐사정이 들어간다. 21세기 사람들은 이 별이 외계 구조물에 가려진다고 상상했지만, 빛이 파장마다 다르게 어두워진다는 관측이 나오면서 범인은 먼지로 밝혀졌다.\n먼지는 먼지다. 그런데 이 먼지는 줄을 맞춰 떠 있다.',
        next: 'b',
      },
      b: {
        speaker: 'elias', cond: { crew: 'elias' }, elseNext: 'b2',
        text: '엘리아스가 화면을 확대하다 숨을 멈춘다. "먼지 알갱이 배열이… 에코 문법이에요. 문장이 아니라 좌표. 수백, 수천 개의 좌표예요. 은하 전체에 흩어진 고리들의 위치요."',
        next: 'c',
      },
      b2: { text: '분석기가 먼지 알갱이 배열에서 반복되는 규칙을 찾아낸다. 에코 신호와 같은 박자. 그리고 그 박자가 가리키는 수천 개의 좌표.', next: 'c' },
      c: {
        text: '여명호의 항법 컴퓨터에 새 성도가 그려진다. 은하 중심을 둘러싼 고리들, 게 성운의 펄서 곁에 하나, 오메가 센타우리 한가운데 하나. 그리고 모든 선이 모이는 곳, 궁수자리 A*.\n\n이 성도가 있으면 은하 횡단 엔진(심우주 도약 엔진 Mk3)을 맞출 수 있다.',
        effect: { set: ['galactic_chart'], discover: 'dust_chart', fame: 12, log: '태비의 별 먼지에서 은하 전체의 고리 성도를 얻었다.' },
        next: 'd',
      },
      d: {
        speaker: 'noa', cond: { crew: 'noa' },
        text: '노아가 성도 한가운데를 손가락으로 짚는다. "여기서 노래가 시작돼. 꿈에서 늘 들리던 그 노래. 은하 한가운데서."',
        effect: { affinity: { noa: 1 } },
      },
    },
  },
  {
    id: 'gx_crab', title: '게성운의 시계', trigger: 'survey', at: 'crab_web', priority: 50,
    cond: { flag: 'galactic_chart' },
    start: 'a',
    nodes: {
      a: {
        text: '1054년, 지구의 천문학자들이 낮에도 보이는 "손님별"을 기록했다. 그 별이 터지고 남은 것이 지금 여명호를 감싼 빛의 그물, 게 성운이다. 한가운데에서 중성자별 하나가 1초에 30번씩 돈다.',
        next: 'b',
      },
      b: {
        text: '필라멘트 사이에 고리 하나가 숨어 있다. 고리의 맥동이 펄서의 박자와 정확히 겹친다. 고리는 천 년 가까이 이 시계에 맞춰 노래해 왔다.\n박자를 기록하자 성도의 한 구간이 밝아진다.',
        effect: { set: ['key_pulsar'], discover: 'pulsar_clock', fame: 10, rep: { deep: 1 } },
      },
    },
  },
  {
    id: 'gx_omega', title: '오메가의 은둔자', trigger: 'survey', at: 'omegacen_core', priority: 50,
    cond: { flag: 'galactic_chart' },
    start: 'a',
    nodes: {
      a: {
        text: '천만 개 가까운 별이 촘촘히 모인 오메가 센타우리의 중심. 2024년, 허블 망원경 기록을 20년 넘게 분석한 연구진이 이곳 별들이 너무 빨리 움직인다는 사실에서 태양 질량 8,200배 이상의 중간질량 블랙홀을 찾아냈다.',
        next: 'b',
      },
      b: {
        text: '그 블랙홀 곁에 고리 하나가 홀로 돈다. 다른 고리들과 연결이 끊긴 채, 같은 소절을 몇십억 년째 되풀이하고 있다.\n여명호가 은하 성도의 신호를 보내자, 고리의 노래가 처음으로 다음 소절로 넘어간다.',
        effect: { set: ['key_hermit'], discover: 'hermit_ring', fame: 10, rep: { nomad: 1 } },
      },
    },
  },
  {
    id: 'gx_far', title: '반대편의 부표', trigger: 'survey', at: 'w49a_core', priority: 40,
    start: 'a',
    nodes: {
      a: {
        text: 'W49A. 은하 중심을 지나 3만 6천 광년. 지구에서 보면 짙은 먼지에 가려 가시광선으로는 보이지 않는, 우리 은하에서 가장 격렬한 별 탄생 공장 가운데 하나다.\n여명호가 인류의 부표를 띄운다. 여기까지 온 배는 아직 없었다.',
        effect: { discover: 'far_buoy', fame: 15, rep: { deep: 2 } },
      },
    },
  },
  {
    id: 'gx_heart', title: '은하의 심장', trigger: 'arrive', at: 'sgra', priority: 100,
    cond: { flag: 'galactic_chart' },
    start: 'a',
    nodes: {
      a: {
        text: '2만 7천 광년. 여명호가 은하 중심에 실체화한다. 태양 질량의 약 400만 배, 궁수자리 A*. 2022년 사건지평선망원경이 그 그림자를 처음 찍었고, 별 S2가 16년마다 이 블랙홀을 스치며 아인슈타인의 예측대로 궤도를 비틀었다.\n그 그림자 둘레를, 수천 개의 고리가 별처럼 돌고 있다.',
        effect: { discover: 'heart_gate', fame: 20 },
        next: 'b',
      },
      b: {
        text: '모든 고리가 같은 노래를 부른다. 트라피스트-1에서 들었던 그 노래가 여기서는 합창이다.',
        choices: [
          { text: '펄서의 박자와 은둔자의 소절을 함께 보낸다.', cond: { flag: 'key_pulsar' }, lockedHint: '게성운 펄서의 박자를 얻지 못했다', next: 'full' },
          { text: '성도만 보낸다.', next: 'half' },
        ],
      },
      full: {
        cond: { flag: 'key_hermit' }, elseNext: 'half',
        text: '게성운의 박자 위에, 오메가 센타우리의 끊어졌던 소절이 이어진다. 합창이 잠깐 멈춘다.\n그리고 대답이 온다. 고리들이 하나씩 빛나며 은하 전체에 길을 놓는다. 이제 어느 고리에서든 여명호의 부호가 들린다.',
        effect: { set: ['galaxy_heart'], fame: 30, rep: { deep: 3, nomad: 3 }, res: { fuel: 300, food: 80 }, log: '궁수자리 A*에서 은하의 심장에 대답했다. 은하의 모든 고리가 여명호를 기억한다.' },
        next: 'crew',
      },
      half: {
        text: '고리들이 성도를 받아들이지만, 노래는 아직 대답을 기다리는 듯 되풀이된다. 빠진 소절이 있다. 게성운의 펄서, 오메가 센타우리의 은둔자.\n여명호의 연료 탱크가 가득 찬다. 다시 오라는 듯이.',
        effect: { res: { fuel: 300, food: 40 }, log: '궁수자리 A*에 닿았다. 빠진 소절을 찾아 다시 와야 한다.' },
      },
      crew: { text: '함교에 동료들이 모여 있다. 처음 루나를 떠날 때는 다섯 명이었다.', next: 'end' },
      end: {
        text: '별지도의 빈칸은 이제 은하 바깥까지 이어진다. 안드로메다까지 250만 광년.\n그래서 가슴이 뛴다.\n\n— 「은하의 심장」 끝 —',
      },
    },
  },
  {
    id: 'gx_heart_retry', title: '다시 찾은 심장', trigger: 'arrive', at: 'sgra', once: false,
    cond: { done: 'gx_heart', notFlag: 'galaxy_heart', flag: 'key_pulsar' },
    start: 'a',
    nodes: {
      a: {
        cond: { flag: 'key_hermit' }, elseNext: 'no',
        text: '이번에는 빠진 소절을 모두 가져왔다. 펄서의 박자 위에 은둔자의 소절을 이어 보낸다. 합창이 멈추고, 고리들이 하나씩 빛나며 은하 전체에 길을 놓는다.',
        effect: { set: ['galaxy_heart'], fame: 30, rep: { deep: 3, nomad: 3 }, log: '궁수자리 A*에서 은하의 심장에 대답했다.' },
      },
      no: { text: '고리들의 합창은 여전히 빠진 소절을 기다린다. 오메가 센타우리의 은둔자를 아직 찾지 못했다.' },
    },
  },

  // ───────────────────────────── deep-space travel events (during a deep jump only)
  {
    id: 'dv_hibernate', title: '동면 캡슐의 꿈', trigger: 'travel', weight: 3,
    cond: { deep: true },
    start: 'a',
    nodes: {
      a: {
        text: '심우주 도약은 몇 주씩 걸린다. 승무원 대부분이 동면 캡슐에 들어가고, 함장과 당직 한 명만 깨어 있다.\n창밖에서는 별들이 아주 천천히 자리를 바꾼다.',
        choices: [
          { text: '당직을 서며 은하를 기록한다.', effect: { fame: 1, log: '심우주 당직. 은하수 한가운데를 기록했다.' }, next: 'b' },
          { text: '함장도 캡슐에 들어간다. (식량 절약)', effect: { res: { food: 6 } }, next: 'c' },
        ],
      },
      b: { text: '기록이 끝날 무렵, 태양이 있던 쪽 하늘에서 별 하나를 찾아보려다 그만둔다. 너무 멀다.' },
      c: { text: '캡슐 뚜껑이 닫히기 직전, 누군가 콧노래를 흥얼거린다. 꿈에서 다시 들은 것 같다.' },
    },
  },
  {
    id: 'dv_rogue', title: '떠돌이 행성', trigger: 'travel', weight: 2,
    cond: { deep: true },
    start: 'a',
    nodes: {
      a: {
        text: '항로 바로 옆으로 별에 묶이지 않은 행성 하나가 지나간다. 어두운 얼음 표면, 그 아래에서 방사성 열이 희미하게 새어 나온다. 은하에는 이런 떠돌이 행성이 별만큼, 어쩌면 별보다 많을지 모른다.',
        choices: [
          { text: '속도를 늦추고 관측한다. (연료 4)', cond: { min: { fuel: 4 } }, lockedHint: '연료가 부족하다', effect: { res: { fuel: -4 }, fame: 2, log: '심우주에서 떠돌이 행성을 관측했다.' }, next: 'b' },
          { text: '그대로 지나간다.' },
        ],
      },
      b: { text: '관측 자료가 쌓인다. 학회가 좋아할 자료지만, 무엇보다 이 행성에 처음으로 이름을 붙인 건 여명호다.', effect: { res: { credits: 120 } } },
    },
  },
  {
    id: 'dv_nomads', title: '방랑 선단', trigger: 'travel', weight: 2,
    cond: { deep: true },
    start: 'a',
    nodes: {
      a: {
        speaker: '방랑 선단 「물결」',
        text: '수십 척의 배가 서로 줄로 묶인 채 떠간다. 방랑 선단이다. 정착하지 않고 은하를 떠도는 사람들.\n"여명호, 반가워! 연료 좀 남으면 바꾸자. 우리 쪽엔 식량이 넘쳐."',
        choices: [
          { text: '연료 8을 식량 30과 바꾼다.', cond: { min: { fuel: 8 } }, lockedHint: '연료가 부족하다', effect: { res: { fuel: -8, food: 30 }, rep: { nomad: 1 } }, next: 'b' },
          { text: '노래 한 곡과 항로 정보를 나눈다.', effect: { rep: { nomad: 1 }, fame: 1 }, next: 'c' },
          { text: '그냥 손을 흔든다.' },
        ],
      },
      b: { speaker: '방랑 선단 「물결」', text: '"좋은 거래야! 다음에 정거장에서 보면 한잔 사지."' },
      c: { text: '선단 사람들이 갑판에 모여 손을 흔든다. 그들의 노래 한 소절이 어쩐지 귀에 익다.' },
    },
  },
  {
    id: 'dv_drift', title: '항로 이탈', trigger: 'travel', weight: 2,
    cond: { deep: true },
    start: 'a',
    nodes: {
      a: {
        text: '도약 중간, 경보가 울린다. 거대한 분자 구름의 중력에 항로가 조금씩 휘고 있다. 이대로 가면 몇 광년이나 빗나간다.',
        choices: [
          { text: '엔진을 다시 점화해 바로잡는다. (연료 6)', cond: { min: { fuel: 6 } }, lockedHint: '연료가 부족하다', effect: { res: { fuel: -6 } }, next: 'b' },
          { text: '흐름을 타고 돌아간다. (식량 10)', effect: { res: { food: -10 } }, next: 'c' },
        ],
      },
      b: { text: '엔진이 짧게 포효하고, 항로가 제자리로 돌아온다.' },
      c: { text: '며칠을 더 돌아 흐름을 빠져나온다. 덕분에 분자 구름 안쪽의 갓 태어난 별들을 구경했다.' },
    },
  },
  {
    id: 'dv_ring_song', title: '먼 고리의 노래', trigger: 'travel', weight: 2,
    cond: { deep: true, flag: 'galactic_chart' },
    start: 'a',
    nodes: {
      a: {
        text: '항로 근처의 이름 없는 고리 하나가 여명호의 부호를 알아듣고 짧게 노래한다. 성도의 빈칸 하나가 채워진다.',
        effect: { fame: 2, affinity: { noa: 1, elias: 1 } },
      },
    },
  },
  {
    id: 'dv_raiders', title: '심우주 약탈선', trigger: 'travel', weight: 2,
    cond: { deep: true, fame: 30 },
    start: 'a',
    nodes: {
      a: {
        speaker: '약탈선 「검은 혜성」',
        text: '도약에서 빠져나오자마자 약탈선 세 척이 길을 막는다. 심우주 항로의 길목을 지키며 통행세를 뜯는 무리다.\n"먼 길 왔네? 짐 절반만 내려놓고 가."',
        choices: [
          { text: '통행세를 낸다. (250 크레딧)', cond: { min: { credits: 250 } }, lockedHint: '크레딧이 부족하다', effect: { res: { credits: -250 } }, next: 'paid' },
          { text: '함대전으로 길을 뚫는다.', fleet: 'pirate_raid', next: 'won', lose: 'lost' },
        ],
      },
      paid: { text: '크레딧을 송금하자 약탈선들이 비켜선다. 다음엔 그냥 지나가지 않겠다고 다짐한다.' },
      won: { text: '약탈선들이 불타는 잔해를 남기고 흩어진다. 방랑 선단 사이에 소문이 퍼질 것이다.', effect: { rep: { nomad: 1 }, fame: 2 } },
      lost: { text: '간신히 도약해 빠져나왔다. 화물 일부를 잃었다.' },
    },
  },
];
