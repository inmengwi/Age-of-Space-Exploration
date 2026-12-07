// Scenes that can turn into battles. Each fight is optional or has a peaceful way out,
// and losing never blocks the story: it costs hull, credits or cargo.
import type { Scene } from '../types';

export const FIGHTS: Scene[] = [
  {
    id: 'ev_inspection', title: '연합 검문', trigger: 'travel', weight: 3,
    cond: { cargo: 'relic' },
    start: 'a',
    nodes: {
      a: {
        speaker: '연합 보안대원',
        text: '"지구연합 검문입니다. 미등록 유물 운송 신고가 들어왔습니다. 격납고로 들어오십시오."\n\n여명호가 검문소 격납고로 끌려 들어간다. 화물칸에는 유물이 실려 있다.',
        choices: [
          { text: '협조한다. 유물을 넘긴다.', effect: { cargo: { relic: -99 }, rep: { earth: 1 }, log: '연합 검문에 유물을 압수당했다.' }, next: 'comply' },
          { text: '모른 척 크레딧을 건넨다. (150)', cond: { min: { credits: 150 } }, lockedHint: '크레딧이 부족하다', effect: { res: { credits: -150 }, rep: { earth: -1 } }, next: 'bribe' },
          { text: '격납고를 뚫고 달아난다.', battle: 'inspection', next: 'escaped', lose: 'caught' },
        ],
      },
      comply: { text: '보안대원들이 유물 상자를 들고 나간다. 서류에 "자발적 협조"라는 도장이 찍힌다.' },
      bribe: { speaker: '연합 보안대원', text: '"…서류에 오류가 있었던 것 같군요. 가 보셔도 됩니다."' },
      escaped: { text: '경보가 울리는 격납고를 등지고 여명호가 도약한다. 연합 기록에 여명호의 이름이 붉게 남았을 것이다.' },
      caught: { text: '결국 붙잡혔다. 벌금이 매겨지고 화물이 압수됐다.' },
    },
  },
  {
    id: 'ev_revenge', title: '고리상회의 보복', trigger: 'travel', weight: 3,
    cond: { rep: { id: 'pirate', max: -3 } },
    start: 'a',
    nodes: {
      a: {
        speaker: '해적',
        text: '"우리 장사를 망친 게 너희였지?" 무장선 세 척이 여명호를 둘러싼다. 갈고리가 선체에 박히는 소리가 난다.',
        choices: [
          { text: '맞서 싸운다.', battle: 'pirate_revenge', next: 'won', lose: 'lost' },
          { text: '배상금을 내고 화해한다. (300)', cond: { min: { credits: 300 } }, lockedHint: '크레딧이 부족하다', effect: { res: { credits: -300 }, rep: { pirate: 3 } }, next: 'paid' },
        ],
      },
      won: { text: '두목이 쓰러지자 나머지는 갈고리를 끊고 달아났다. 한동안은 조용할 것이다.' },
      lost: { text: '해적들이 실컷 털어 가고 나서야 갈고리를 풀었다.' },
      paid: { speaker: '해적', text: '"거래는 거래지." 무장선들이 흩어진다.' },
    },
  },
  {
    id: 'ev_pursuit', title: '연합 추격대', trigger: 'travel', weight: 3,
    cond: { rep: { id: 'earth', max: -3 } },
    start: 'a',
    nodes: {
      a: {
        speaker: '연합 보안대원',
        text: '"여명호, 정선하라. 연합 수배 목록에 올라 있다." 고속정이 도킹 해치에 들러붙는다.',
        choices: [
          { text: '보안대를 막아낸다.', battle: 'union_pursuit', next: 'won', lose: 'lost' },
          { text: '항복하고 벌금을 낸다. (250)', cond: { min: { credits: 250 } }, lockedHint: '크레딧이 부족하다', effect: { res: { credits: -250 }, rep: { earth: 3 } }, next: 'paid' },
        ],
      },
      won: { text: '보안대원들을 고속정으로 돌려보냈다. 수배 등급이 한 단계 오를 것이다.' },
      lost: { text: '벌금 고지서와 함께 풀려났다. 기록은 남았다.' },
      paid: { text: '벌금을 내자 수배가 풀렸다. 연합 관리는 여명호의 이름에 줄을 긋는다.' },
    },
  },
  {
    id: 'ev_derelict', title: '떠도는 난파선', trigger: 'travel', weight: 2,
    cond: { fame: 8 },
    start: 'a',
    nodes: {
      a: {
        text: '도약을 마치자 앞에 주인 없는 화물선 한 척이 떠 있다. 선체 등이 규칙적으로 깜빡인다. 경비 시스템이 아직 살아 있다는 뜻이다.',
        choices: [
          { text: '올라가서 쓸 만한 것을 챙긴다.', battle: 'drone_swarm', next: 'won', lose: 'lost' },
          { text: '건드리지 않고 지나간다.', next: 'pass' },
        ],
      },
      won: { text: '마지막 드론이 바닥에 떨어진다. 화물칸에서 부품 상자를 찾았다.' },
      lost: { text: '드론에게 쫓겨 서둘러 빠져나왔다. 여명호에도 탄흔이 남았다.' },
      pass: { text: '깜빡이는 불빛이 멀어진다.' },
    },
  },
  {
    id: 'scav_ross248', title: '먼지대의 도굴꾼', trigger: 'survey', at: 'ross248_belt',
    start: 'a',
    nodes: {
      a: {
        text: '먼지대 한가운데 낡은 수송선 잔해가 있다. 그런데 누군가 먼저 와 있다. 절단기 불꽃이 번쩍인다.',
        choices: [
          { text: '잔해를 차지한다.', battle: 'scavengers', next: 'won', lose: 'lost' },
          { text: '물러난다.', next: 'leave' },
        ],
      },
      won: { text: '도굴꾼들이 달아나며 남긴 상자 안에서 오래된 유물이 나왔다.' },
      lost: { text: '도굴꾼들이 잔해를 통째로 끌고 사라졌다.' },
      leave: { text: '괜한 싸움은 피했다. 불꽃이 먼지 속으로 사라진다.' },
    },
  },
  {
    id: 'sentinel_first', title: '깨어난 파수꾼', trigger: 'survey', at: 'teegarden_b',
    start: 'a',
    nodes: {
      a: {
        speaker: 'noa',
        cond: { crew: 'noa' },
        elseNext: 'b',
        text: '"함장님, 저 아래… 누가 지키고 있어요. 에코랑 같은 냄새가 나요."',
        next: 'b',
      },
      b: {
        text: '표면 탐사 도중 땅이 갈라지며 빛의 고리를 두른 거대한 기계가 일어선다. 그 뒤로 사람이 만든 것이 아닌 문이 보인다.',
        choices: [
          { text: '파수꾼과 싸운다.', battle: 'sentinel', next: 'won', lose: 'lost' },
          { text: '지금은 물러난다.', next: 'later' },
        ],
      },
      won: { text: '파수꾼의 고리가 꺼지자 문이 열린다. 안에는 빛을 머금은 결정 조각들이 있었다.', effect: { set: ['sentinel_down'] } },
      lost: { text: '빛의 고리가 여명호의 착륙선을 밀어냈다. 다시 올 수 있을 것이다.' },
      later: { text: '파수꾼은 쫓아오지 않는다. 문 앞을 지킬 뿐이다.' },
    },
  },
  {
    id: 'sentinel_retry', title: '파수꾼에게 다시', trigger: 'arrive', at: 'teegarden', once: false,
    cond: { done: 'sentinel_first', notFlag: 'sentinel_down' },
    start: 'a',
    nodes: {
      a: {
        text: '티가든 b의 문 앞에서 파수꾼의 고리가 여전히 빛나고 있다.',
        choices: [
          { text: '다시 도전한다.', battle: 'sentinel', next: 'won', lose: 'lost' },
          { text: '아직은 아니다.' },
        ],
      },
      won: { text: '파수꾼이 무릎을 꿇는다. 문 안의 결정 조각들이 여명호를 비춘다.', effect: { set: ['sentinel_down'] } },
      lost: { text: '이번에도 밀려났다.' },
    },
  },
  {
    id: 'wreck_scavengers', title: '함대 무덤의 도굴꾼', trigger: 'arrive', at: 'ross154',
    cond: { done: 'fleet_wreck' },
    start: 'a',
    nodes: {
      a: {
        speaker: 'seoyun',
        cond: { crew: 'seoyun' },
        elseNext: 'b',
        text: '"저것들… 제7함대 잔해를 뜯고 있어요." 서윤의 목소리가 낮게 가라앉는다.',
        next: 'b',
      },
      b: {
        text: '함대 무덤 사이로 도굴꾼들의 작업등이 움직인다.',
        choices: [
          { text: '무덤을 지킨다.', battle: 'scavengers', effect: { affinity: { seoyun: 1 } }, next: 'won', lose: 'lost' },
          { text: '못 본 척한다.', effect: { affinity: { seoyun: -1 } } },
        ],
      },
      won: { speaker: 'seoyun', cond: { crew: 'seoyun' }, elseNext: 'won2', text: '"고마워요, 함장님. 저 사람들은… 편히 쉬어야 하니까요."', next: 'won2' },
      won2: { text: '도굴꾼들이 떨어뜨린 유물을 함대의 이름과 함께 기록해 두었다.' },
      lost: { text: '도굴꾼들은 원하는 것을 챙겨 사라졌다.' },
    },
  },
  {
    id: 'tavern_brawl', title: '주점 난투', trigger: 'dock', at: 'callisto',
    cond: { fame: 3 },
    start: 'a',
    nodes: {
      a: {
        speaker: '술 취한 화물선 선장',
        text: '"너희가 그 잘난 탐사선이냐? 별 구경이나 하는 놈들이 무슨 항해야!" 술잔이 바닥에 부서지고, 주점 안의 모든 눈이 여명호 사람들을 향한다.',
        choices: [
          { text: '"한판 붙자는 거죠?"', battle: 'tavern_brawl', next: 'won', lose: 'lost' },
          { text: '술 한 잔 사고 넘어간다. (30)', cond: { min: { credits: 30 } }, effect: { res: { credits: -30 } }, next: 'calm' },
        ],
      },
      won: { speaker: '술 취한 화물선 선장', text: '"…좋아, 인정하지. 너희 꽤 하는구나." 주점 주인이 박수를 치며 깨진 잔 값을 걷어 간다. 그래도 내기 돈이 더 많다.' },
      lost: { text: '얻어맞고 쫓겨났다. 깨진 잔 값은 여명호 앞으로 달렸다.' },
      calm: { text: '술 한 잔에 분위기가 풀렸다. 선장이 옛날 항로 이야기를 늘어놓는다.' },
    },
  },
  {
    id: 'alley_ambush', title: '뒷골목의 그림자', trigger: 'dock', at: 'uvceti_crow',
    cond: { done: 'crow_den' },
    start: 'a',
    nodes: {
      a: {
        text: '까마귀 둥지의 좁은 골목을 지나는데 앞뒤로 그림자가 막아선다. "여명호 함장이지? 네 목에 값이 붙었더라."',
        choices: [
          { text: '덤벼 보라고 한다.', battle: 'alley_ambush', next: 'won', lose: 'lost' },
        ],
      },
      won: { text: '그림자들이 흩어진다. 누가 값을 붙였는지는 알 수 없었다.' },
      lost: { text: '주머니를 털린 채 정거장 바닥에서 눈을 떴다.' },
    },
  },
];
