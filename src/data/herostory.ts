import type { Scene } from '../types';

// The protagonists' own main stories (one arc each, data/heroes) and the scenes
// where the five protagonists the player did not pick are met as people of 2341.
// Arc scenes carry cond.hero; encounter scenes carry cond.notHero.

const D = (id: string, title: string, at: string, priority: number, rest: Omit<Scene, 'id' | 'title' | 'trigger' | 'at' | 'priority'>): Scene =>
  ({ id, title, trigger: 'dock', at, priority, ...rest });
const A = (id: string, title: string, at: string, priority: number, rest: Omit<Scene, 'id' | 'title' | 'trigger' | 'at' | 'priority'>): Scene =>
  ({ id, title, trigger: 'arrive', at, priority, ...rest });

// ════════════════════════════════════════ 세라핀 바르가스 · 붉은 왕관
const EMPIRE: Scene[] = [
  D('he_empire_1', '프롤로그: 장부회의의 밤', 'mars', 100, {
    cond: { hero: 'empire', notFlag: 'prologue' }, start: 'a',
    nodes: {
      a: { text: '2341년, 도약력 40년. 화성 아레스 항, 일곱 가문의 장부회의.\n붉은 사암 회의장 벽에는 세 겨울 동안 물 한 컵까지 적었던 장부의 첫 장이 걸려 있다.', next: 'b' },
      b: {
        speaker: 'empire',
        text: '"세 겨울에 우리는 장부로 살아남았습니다. 그러나 내년 바너드 조약 갱신에서 지구는 화성을 다시 \'공동 구역의 한 줄\'로 적으려 합니다.\n장부는 빚을 셀 뿐 지켜 주지는 않습니다. 이제 화성에는 왕관이 필요합니다."',
        next: 'c',
      },
      c: { text: '회의장에 웃음이 번진다. 림 가문의 빈 의자, 그리고 오래전 지워진 여덟째 자리 위로 먼지가 떠다닌다.\n오세이 가문의 가주, 학회장 아다 오세이가 손을 든다.', next: 'd' },
      d: {
        speaker: '아다 오세이 학장',
        text: '"학회의 원칙은 하나요, 세라핀. 증명된 것만 적는다. 왕관을 원한다면 증명하시오.\n바너드의 광부들이 당신을 따르는지, 림 가문이 들고 달아난 대장부를 되찾을 수 있는지, 그리고 지구가 당신 앞에서 눈을 내리깔 무언가를 쥘 수 있는지."',
        next: 'e',
      },
      e: {
        text: '회의가 끝난 뒤, 당신은 부두에 선다. 가문 조선소가 막 내놓은 무장 쾌속선 진홍관호. 루나 경매에서는 강도현의 낡은 탐사선 [여명호]를 놓쳤다. 그 배의 옛 부호가 물병자리 쪽의 신호 "에코"에 섞여 있다는데.\n에코에 대답하는 배가 다음 백 년을 쥘 것이다.',
        choices: [
          { text: '"장부에 적어 둬. 바르가스가 먼저 갚는다고."', effect: { rep: { mars: 2 } }, next: 'f' },
          { text: '"오늘 웃은 사람들 이름도 적어 둬."', effect: { set: ['emp_grudge'], fame: 2 }, next: 'f' },
        ],
      },
      f: {
        text: '어디서부터 시작할지는 당신이 정한다. 바너드 광산, 칼리스토의 림 가문, 로스 154의 함대 잔해. 오른쪽 "주인공의 길"에 지금 해야 할 일이 적혀 있다.\n\n이 우주에는 당신 말고도 저마다의 목표를 가진 이들이 있다. 항로에서 그들과 마주칠 것이다.',
        effect: { set: ['prologue', 'h_empire_1'], log: '세라핀 바르가스. 일곱 가문 앞에서 왕관을 말했다가 웃음거리가 됐다. 광부, 대장부, 지구를 누를 증거. 셋을 증명하면 왕관 회의를 열 수 있다.' },
      },
    },
  }),
  D('he_empire_2', '두 이름의 벽 앞에서', 'barnard_e', 60, {
    cond: { hero: 'empire', flag: 'h_empire_1' }, start: 'a',
    nodes: {
      a: { text: '바너드 채굴기지. 경계 전쟁 때 두 나라 이름이 번갈아 칠해졌던 벽 아래에 광부들이 모여 있다. 넉 달째 임금이 밀렸다.', next: 'b' },
      b: { speaker: '오르테가 반장', text: '"바르가스? 전쟁 때 우릴 버리고 화성으로 도망간 그 바르가스 말이오? 상속녀님이 직접 오셨구먼. 장부 들고 빚 받으러?"', next: 'c' },
      c: {
        speaker: 'empire',
        text: '광부들의 눈빛이 차갑다. 그 뒤편에서 감독관 무리가 곤봉을 만지작거린다. 가문의 이름을 앞세운 자들이다.',
        choices: [
          { text: '밀린 임금을 가문 대신 갚는다. (800 크레딧)', cond: { min: { credits: 800 } }, lockedHint: '크레딧이 부족하다', effect: { res: { credits: -800 }, rep: { mars: 1 }, fame: 3, set: ['emp_paid'] }, next: 'paid' },
          { text: '광산 지분을 광부들에게 나눠 주겠다고 장부에 적는다.', effect: { set: ['emp_shares'], rep: { jupiter: 1, mars: -1 } }, next: 'shares' },
          { text: '광부들을 겁주던 감독관들을 직접 쫓아낸다.', battle: 'alley_ambush', next: 'iron', lose: 'beaten' },
        ],
      },
      paid: { speaker: '오르테가 반장', text: '"…장부에 그렇게 적혀 있다면야." 반장이 모자를 벗는다. "바르가스가 먼저 갚았다. 그 말, 여기 사람들은 오래 기억할 거요."', next: 'end' },
      shares: { speaker: '오르테가 반장', text: '"지분을? 광부한테?" 웅성거림이 커진다. "화성 놈들은 질색하겠구먼. …좋소. 그 장부, 우리도 한 장씩 갖겠소."', next: 'end' },
      iron: { text: '감독관들이 바닥에 나뒹군다. 광부 하나가 휘파람을 분다. "상속녀님이 주먹도 쓰시네."', effect: { set: ['emp_iron'], fame: 4 }, next: 'end' },
      beaten: { text: '감독관들은 물러났지만 당신도 피를 흘린다. 광부들이 말없이 붕대를 건넨다. 적어도 도망치지는 않았다.', effect: { res: { hull: -5 } }, next: 'end' },
      end: {
        speaker: 'empire',
        text: '"광부는 됐어. 다음은 림 가문. 세 겨울의 대장부를 들고 칼리스토로 달아난 그 집안."',
        effect: { set: ['h_empire_2'], log: '바너드 광부들의 마음을 얻었다. 다음은 칼리스토에 숨은 림 가문의 대장부.' },
      },
    },
  }),
  D('he_empire_3', '림 가문의 대장부', 'callisto', 60, {
    cond: { hero: 'empire', flag: 'h_empire_2' }, start: 'a',
    nodes: {
      a: { text: '칼리스토 자유항 얼음 동굴 깊숙한 곳. 부두 평의회의 보호 아래 림 가문의 마지막 장부원 림 하온이 산다.\n그의 등 뒤 금고에는 세 겨울 이후 일곱 가문이 서로 진 모든 빚이 적힌 "대장부"가 있다.', next: 'baru' },
      baru: {
        speaker: 'freeport', cond: { notHero: 'freeport' },
        text: '입구를 막고 선 얼음태생 사내가 비웃는다. "바루 한. 이 사람 데려다준 밀수꾼이야. 화성 상속녀님이 직접 오셨네. 여기선 왕관이 안 통해. 종이 통하지."',
        effect: { set: ['met_freeport'] }, next: 'b',
      },
      b: { speaker: '림 하온', text: '"대장부를 가진 자는 누구의 빚이든 부를 수 있지요. 그래서 우리 가문은 이걸 들고 도망쳤소. 왕관을 쓰려는 자에게 넘기면, 화성의 모든 집안이 그 손에 묶일 테니까."', next: 'c' },
      c: {
        text: '얼음벽에 비친 촛불이 흔들린다.',
        choices: [
          { text: '림 가문을 장부회의에 복권시키겠다고 약속한다.', effect: { set: ['emp_lim'], rep: { mars: -1 } }, next: 'lim' },
          { text: '값을 치른다. (1,000 크레딧)', cond: { min: { credits: 1000 } }, lockedHint: '크레딧이 부족하다', effect: { res: { credits: -1000 } }, next: 'buy' },
          { text: '힘으로 빼앗는다.', battle: 'tavern_brawl', effect: { rep: { jupiter: -3 } }, next: 'take', lose: 'copy' },
        ],
      },
      lim: { speaker: '림 하온', text: '"복권이라… 30년 만에 듣는 말이군." 그가 금고를 연다. "가져가시오. 대신 회의장의 우리 의자, 먼지 털어 두시오."', next: 'end' },
      buy: { speaker: '림 하온', text: '"장부의 길을 아시는군. 값을 치르는 자에게 장부는 거짓말하지 않소."', next: 'end' },
      take: { text: '자유항의 종이 짧게 울린다. 부두가 멈추고 사람들이 당신을 쳐다본다. 대장부는 손에 있지만, 칼리스토는 오늘을 잊지 않을 것이다.', effect: { set: ['emp_iron'] }, next: 'end' },
      copy: { speaker: '림 하온', text: '쓰러진 당신을 내려다보며 림 하온이 한숨을 쉰다. "원본은 못 드리오. 사본이라면… 왕관보다 오래 남을 사본이라면."', next: 'end' },
      end: {
        speaker: 'empire',
        text: '"광부, 대장부. 남은 건 지구야. 제7함대가 사라진 로스 154. 연합이 숨기는 게 있다면 거기 있겠지."',
        effect: { set: ['h_empire_3'], log: '림 가문의 대장부를 손에 넣었다. 마지막으로, 지구를 흔들 증거를 찾아 로스 154로.' },
      },
    },
  }),
  A('he_empire_4', '명령서 0-7', 'ross154', 60, {
    cond: { hero: 'empire', flag: 'h_empire_3' }, start: 'a',
    nodes: {
      a: { text: '부서진 전함들 사이를 탐사정이 지난다. 기함 아스트라의 함교, 그을린 금고 안에서 봉인된 명령서 한 장이 나온다.', next: 'b' },
      b: { text: '"특수 자산 관리국 명령 0-7. 로스 154의 신호원을 무력화하라. 함대의 존재는 기록에서 지운다."\n지구연합은 자기 함대를 스스로 지웠다.', next: 'c' },
      c: { speaker: 'seoyun', cond: { crew: 'seoyun' }, elseNext: 'd', text: '뒤에서 서윤의 숨이 멎는다. "…그날 우리를 보낸 게 연합이었어요? 적이 아니라?"', next: 'd' },
      d: {
        speaker: 'empire',
        text: '이 종이 한 장이면 조약 테이블에서 지구는 고개를 들지 못한다.',
        choices: [
          { text: '협상 카드로 금고에 넣어 둔다.', effect: { set: ['emp_blackmail'], fame: 3 }, next: 'end' },
          { text: '서윤에게 넘긴다. 진실은 그녀의 것이다.', cond: { crew: 'seoyun' }, effect: { set: ['emp_truth'], affinity: { seoyun: 3 }, fame: 5 }, next: 'end' },
          { text: '태워 버린다. 죽은 자를 협상에 쓰지 않는다.', effect: { set: ['emp_mercy'], rep: { earth: 2 } }, next: 'end' },
        ],
      },
      end: {
        speaker: 'empire',
        text: '"증명은 끝났어. 아레스 항으로. 이번엔 아무도 웃지 못할 거야."',
        effect: { set: ['h_empire_4'], log: '로스 154에서 제0국의 명령서 0-7을 찾았다. 이제 아레스 항에서 왕관 회의를 연다.' },
      },
    },
  }),
  D('he_empire_5', '왕관 회의', 'mars', 60, {
    cond: { hero: 'empire', flag: 'h_empire_4' }, start: 'a',
    nodes: {
      a: { text: '아레스 항 장부회의장. 이번에는 아무도 웃지 않는다. 바너드의 광부 대표, 림 가문의 장부, 로스 154의 소식이 먼저 도착해 있었다.', next: 'leon' },
      leon: {
        speaker: 'union', cond: { notHero: 'union' },
        text: '회의장 뒤편에 호박색 렌즈를 쓴 연합 특사가 서 있다. "레안 아잔데입니다. 초대받지 않았지만, 조약 갱신 전에 화성이 무엇을 정하는지 지구도 알아야 해서요. …저는 왕보다 서명할 사람을 찾고 있습니다."',
        effect: { set: ['met_union'] }, next: 'miro',
      },
      miro: { speaker: 'miro', cond: { crew: 'miro' }, elseNext: 'b', text: '미로가 여덟째 빈 의자를 노려본다. "카탄. 우리 할머니 집안이에요. 장부에서 지워진."', next: 'b' },
      b: {
        speaker: '아다 오세이 학장',
        text: '"증명은 충분하오, 세라핀 바르가스. 이제 무엇을 적을지 정하시오."',
        choices: [
          { text: '붉은 왕관을 쓴다.', effect: { set: ['hero_done', 'end_crown'], rep: { mars: 5, earth: -4 }, fame: 20 }, next: 'crown' },
          { text: '왕관을 내려놓고 모든 가문이 같은 높이에 앉는 공화국을 세운다.', effect: { set: ['hero_done', 'end_republic'], rep: { mars: 3, jupiter: 2 }, fame: 15 }, next: 'republic' },
          { text: '명령서를 지구에 되파는 거래를 한다.', cond: { flag: 'emp_blackmail' }, lockedHint: '지구와 거래할 카드가 없다', effect: { set: ['hero_done', 'end_bargain'], res: { credits: 3000 }, rep: { mars: 4, earth: 2 }, fame: 10 }, next: 'bargain' },
        ],
      },
      crown: { text: '붉은 사암으로 깎은 왕관이 당신 머리에 놓인다. 장부원이 첫 줄을 적는다. "도약력 40년, 화성은 제국이 되었다."', next: 'fin' },
      republic: { text: '당신은 의자를 하나 더 가져오게 한다. 여덟째 자리. 먼지를 털고, 림 가문의 의자 옆에 놓는다. "왕은 없다. 장부만 있다. 이번엔 모두의 장부다."', effect: { set: ['emp_eighth'] }, next: 'fin' },
      bargain: { text: '연합 특사에게 보낼 전문이 작성된다. 금액란에는 숫자 대신 "바너드"라고만 적힌다.', next: 'fin' },
      fin: { text: '— 「붉은 왕관」 끝 —\n항해는 계속된다. 에코는 아직 물병자리 쪽에서 울리고 있다.', effect: { log: '세라핀 바르가스의 이야기 「붉은 왕관」이 끝났다.' } },
    },
  }),
];

// ════════════════════════════════════════ 레안 아잔데 · 모두가 함께 건넌다
const UNION: Scene[] = [
  D('he_union_1', '프롤로그: 약속호의 비석', 'proxima_b', 100, {
    cond: { hero: 'union', notFlag: 'prologue' }, start: 'a',
    nodes: {
      a: { text: '2341년, 도약력 40년. 프록시마 개척지, 붉은 별빛을 막는 차폐 돔 아래.\n약속호의 비석에는 "우리는 늦었으나 도착했다"라고 새겨져 있다. 85년을 날아와 도약선보다 한 해 늦게 닿은 세대선.', next: 'b' },
      b: { speaker: 'union', text: '"할머니는 평생 그 1년을 부끄러워하셨어요. 아무도 기다려 주지 않았거든요.\n…그래서 저는 늦지 않으려고요. 이번만큼은."', next: 'c' },
      c: {
        speaker: '류 중령',
        text: '"아잔데 특사. 제7함대가 사라진 뒤로 연합은 종이호랑이요. 화성은 조약에서 빠지겠다 하고, 자유항은 애초에 서명한 적이 없지.\n그래서 의회는 중립의 상징으로 외교선 한 척을 내주기로 했소. 동행호. 저 배를 타고 가서 모두를 테이블에 앉히시오."',
        next: 'd',
      },
      d: {
        speaker: 'union',
        text: '"모두를요? 지구와 화성만이 아니라?"',
        choices: [
          { text: '"자유항, 개척단, 방랑 선단까지요. 조약 이름 그대로 \'모두가 함께 건넌다\'."', effect: { rep: { earth: 1, jupiter: 1, nomad: 1 } }, next: 'e' },
          { text: '"질서가 먼저입니다. 서명할 사람부터 찾죠."', effect: { rep: { earth: 2 }, set: ['uni_order'] }, next: 'e' },
        ],
      },
      e: {
        text: '어디서부터 시작할지는 당신이 정한다. 오른쪽 "주인공의 길"에 지금 해야 할 일이 적혀 있다.\n\n이 우주에는 당신 말고도 저마다의 목표를 가진 이들이 있다. 항로에서 그들과 마주칠 것이다.',
        effect: { set: ['prologue', 'h_union_1'], log: '레안 아잔데. 연합 특사로 외교선 동행호를 맡았다. 바너드 조약 갱신(2342) 전에 자유항, 개척민, 방랑 선단을 테이블로 불러야 한다.' },
      },
    },
  }),
  D('he_union_2', '종 아래의 평의회', 'callisto', 60, {
    cond: { hero: 'union', flag: 'h_union_1' }, start: 'a',
    nodes: {
      a: { text: '칼리스토 자유항 부두 평의회. 211일의 종 아래 늙은 하역꾼들이 둘러앉아 있다. 지구 특사의 호박색 렌즈를 보는 눈빛이 곱지 않다.', next: 'baru' },
      baru: {
        speaker: 'freeport', cond: { notHero: 'freeport' },
        text: '구석에서 얼음태생 사내가 코웃음 친다. "지구 특사가 종 밑에 앉았네. 얼음 파업 때 지구는 우리 산소 밸브부터 잠갔지. 기억나요, 특사님?"',
        effect: { set: ['met_freeport'] }, next: 'b',
      },
      b: { speaker: '종지기 마고', text: '"우리는 서명하는 쪽이 아니었소. 서명당하는 쪽이었지. 이번엔 뭐가 다르오?"', next: 'c' },
      c: {
        speaker: 'union',
        text: '대답을 기다리는 침묵이 길다.',
        choices: [
          { text: '한 교대 동안 그들과 함께 짐을 나른다.', effect: { set: ['uni_dockwork'], rep: { jupiter: 3 }, res: { food: -2 } }, next: 'work' },
          { text: '자유항 자치 조항을 조약 초안에 넣겠다고 약속한다.', effect: { set: ['uni_autonomy'], rep: { jupiter: 2, earth: -1 } }, next: 'promise' },
          { text: '연합 구호 물자를 내놓는다. (600 크레딧)', cond: { min: { credits: 600 } }, lockedHint: '크레딧이 부족하다', effect: { res: { credits: -600 }, rep: { jupiter: 2 } }, next: 'aid' },
        ],
      },
      work: { text: '여덟 시간 뒤, 땀에 젖은 렌즈를 닦는 당신 옆에 마고가 앉는다. "특사가 짐을 나르는 건 처음 보오. 프록시마 사람들은 다 이렇게 고집이 세오?"', next: 'end' },
      promise: { speaker: '종지기 마고', text: '"약속이라… 종은 약속을 기억하오. 어기면 다시 울릴 거요."', next: 'end' },
      aid: { speaker: '종지기 마고', text: '"물자는 고맙소. 하지만 우리가 원하는 건 의자요, 특사."', next: 'end' },
      end: {
        speaker: '종지기 마고',
        text: '"좋소. 평의회는 바너드에 대표를 보내겠소. 대신 끝등불의 개척민들 말도 들어 보시오. 그 사람들은 우리보다 더 화가 나 있으니."',
        effect: { set: ['h_union_2'], log: '칼리스토 부두 평의회가 조약 회의에 오기로 했다. 다음은 로스 128 끝등불의 개척민들.' },
      },
    },
  }),
  D('he_union_3', '비워 둔 잔 앞에서', 'ross128_b', 60, {
    cond: { hero: 'union', flag: 'h_union_2' }, start: 'a',
    nodes: {
      a: { text: '끝등불 전초기지 주점 "마지막 불빛". 돌아오지 않은 함장들을 위해 비워 둔 잔들이 선반에 줄지어 있다.\n심우주 개척단 대표 에드 쿠마가 팔짱을 낀다.', next: 'b' },
      b: { speaker: '에드 쿠마', text: '"연합 특사님. 우리가 유적에서 뭘 찾기만 하면 회색 정장들이 와서 다 가져갑니다. 영수증도 없이. 제0국이라던가요? 그게 연합이 말하는 \'함께\'입니까?"', next: 'ara' },
      ara: {
        speaker: 'nomad', cond: { notHero: 'nomad' },
        text: '옆자리에서 중력 보조복을 입은 젊은 여자가 손을 든다. "저도 한마디 해도 돼요? 아라 메이, 방랑 선단이에요. 우린 조약에 이름이 없어서 어떤 행성에도 내릴 수가 없어요. 이름 없는 사람들도 테이블에 앉을 수 있나요?"',
        effect: { set: ['met_nomad'] },
        choices: [
          { text: '"앉을 수 있어요. 제가 의자를 가져가죠."', effect: { set: ['uni_nomads', 'helped_nomad'], rep: { nomad: 3 } }, next: 'c' },
          { text: '"한 번에 하나씩 하죠. 지금은 개척단부터."', next: 'c' },
        ],
      },
      c: {
        speaker: 'union',
        text: '에드 쿠마가 비워 둔 잔 하나를 당신 앞으로 민다. "이 잔 주인은 제0국에 유물을 뺏기고 빈손으로 다시 나갔다가 안 돌아왔소."',
        choices: [
          { text: '"제0국 문제는 제가 직접 루나에서 끝내겠습니다."', effect: { set: ['uni_pledge'], rep: { deep: 3 } }, next: 'end' },
          { text: '빈 잔에 물을 채우고 등불 서약을 따라 읊는다.', effect: { rep: { deep: 2 }, fame: 2 }, next: 'end' },
        ],
      },
      end: {
        speaker: '에드 쿠마',
        text: '"개척단도 바너드에 가겠소. 하지만 루나의 회색 정장들이 그대로라면 서명은 없소."',
        effect: { set: ['h_union_3'], log: '끝등불의 개척단이 조약 회의에 오기로 했다. 조건은 제0국. 루나에서 담판을 지어야 한다.' },
      },
    },
  }),
  D('he_union_4', '회색 정장의 국장 대리', 'luna', 60, {
    cond: { hero: 'union', flag: 'h_union_3' }, start: 'a',
    nodes: {
      a: { text: '루나 정거장 행정 구역 지하 3층. 문패 없는 사무실. 칼 베니크가 서류 가방을 닫으며 일어선다.', next: 'b' },
      b: { speaker: '칼 베니크', text: '"아잔데 특사. 같은 연합 사람끼리 이렇게 만나다니. 개척민들의 불평을 들으셨겠지요. 저희는 위험한 물건을 보관할 뿐입니다. 인류가 감당 못 할 물건을요."', next: 'c' },
      c: {
        speaker: 'union',
        text: '"제7함대도 감당 못 할 물건이었습니까?"\n베니크의 미소가 아주 잠깐 굳는다.',
        choices: [
          { text: '의회 공개 청문회에 제0국을 고발한다.', effect: { set: ['uni_expose'], rep: { earth: -2, deep: 3, jupiter: 2 }, fame: 8 }, next: 'expose' },
          { text: '제0국을 조약 감독위원회 아래 두는 조건으로 침묵한다.', effect: { set: ['uni_oversight'], rep: { earth: 2 } }, next: 'deal' },
          { text: '경호대를 뚫고 기록 금고를 확보한다.', battle: 'union_pursuit', next: 'vault', lose: 'escaped' },
        ],
      },
      expose: { speaker: '칼 베니크', text: '"특사님은 연합을 구하려다 연합을 부수실 겁니다." 그가 순순히 손목을 내민다. "…아니면 처음으로 진짜 연합을 만드시거나요."', next: 'end' },
      deal: { speaker: '칼 베니크', text: '"현명하십니다. 감독관이 누가 되든, 금고 열쇠는 하나뿐이니까요." 그가 열쇠를 책상 위에 올려놓는다. 당신 쪽으로.', next: 'end' },
      vault: { text: '금고 안에는 세드나에서 회수했다는 결정 파편의 기록, 그리고 제7함대의 명령서가 있다. 당신은 모두 복사해 조약 회의에 가져가기로 한다.', effect: { set: ['uni_expose'], fame: 6 }, next: 'end' },
      escaped: { text: '베니크는 비상 통로로 사라졌다. 금고는 비어 있다. 하지만 그가 도망쳤다는 사실 자체가 개척민들에게 보낼 대답이 된다.', effect: { set: ['uni_oversight'] }, next: 'end' },
      end: {
        speaker: 'union',
        text: '"모두에게 전문을 보내요. 바너드 채굴기지, 조약이 처음 맺어진 곳에서 만나자고."',
        effect: { set: ['h_union_4'], log: '제0국과 담판을 지었다. 이제 바너드 채굴기지에서 조약 갱신 회의를 연다.' },
      },
    },
  }),
  D('he_union_5', '바너드 조약 갱신 회의', 'barnard_e', 60, {
    cond: { hero: 'union', flag: 'h_union_4' }, start: 'a',
    nodes: {
      a: { text: '바너드 채굴기지 "두 이름의 벽" 앞, 임시로 세운 긴 테이블. 지구 대표단, 자유항의 종지기, 개척단의 에드 쿠마가 앉아 있다.', next: 'sera' },
      sera: {
        speaker: 'empire', cond: { notHero: 'empire' },
        text: '화성 대표석에 붉은 외투의 여자가 앉는다. "세라핀 바르가스. 화성 일곱 가문을 대신해 왔어요. 특사님, 화성은 \'공동 구역의 한 줄\'로는 서명하지 않아요. 이름을 주세요. 그럼 펜을 들죠."',
        effect: { set: ['met_empire'] },
        choices: [
          { text: '"화성은 이 헌장의 한 장(章)이 될 겁니다. 한 줄이 아니라."', effect: { set: ['helped_empire'], rep: { mars: 3 } }, next: 'nomads' },
          { text: '"조약은 거래가 아닙니다, 바르가스 씨."', effect: { rep: { mars: -2 } }, next: 'nomads' },
        ],
      },
      nomads: { cond: { flag: 'uni_nomads' }, elseNext: 'b', text: '테이블 끝에 의자 하나가 더 놓인다. 방랑 선단의 매듭을 단 의자. 아라 메이가 쑥스럽게 웃으며 앉는다.', next: 'b' },
      b: {
        speaker: 'union',
        text: '모두가 당신을 본다. 펜은 하나다.',
        choices: [
          { text: '모두가 서명하는 "건너는 자들의 헌장"을 내놓는다.', effect: { set: ['hero_done', 'end_charter'], rep: { earth: 2, jupiter: 3, deep: 3, nomad: 3, mars: 2 }, fame: 20 }, next: 'charter' },
          { text: '연합 함대가 구역 전체를 지키는 질서의 조약을 밀어붙인다.', effect: { set: ['hero_done', 'end_dominion'], rep: { earth: 6, jupiter: -3, mars: -3, pirate: -4 }, fame: 12 }, next: 'dominion' },
          { text: '서명을 1년 미룬다. 모두가 앉을 수 있을 때까지.', effect: { set: ['hero_done', 'end_delay'], rep: { nomad: 2, jupiter: 1 }, fame: 8 }, next: 'delay' },
        ],
      },
      charter: { text: '종지기 마고가 작은 종을 테이블에 올려놓는다. 에드 쿠마가 등불을, 화성 대표가 장부를 놓는다. 펜이 테이블을 한 바퀴 돈다.', next: 'fin' },
      dominion: { text: '서명은 빨랐다. 지구와 화성, 개척단까지. 자유항의 자리만 비어 있다. 종지기 마고는 끝내 펜을 들지 않고 일어섰다.', next: 'fin' },
      delay: { text: '"1년 뒤, 같은 자리에서." 당신의 말에 테이블이 술렁인다. 그러다 누군가 웃는다. "약속호 사람이 1년을 기다리자고 하네."', next: 'fin' },
      fin: { text: '— 「모두가 함께 건넌다」 끝 —\n항해는 계속된다. 에코는 아직 물병자리 쪽에서 울리고 있다.', effect: { log: '레안 아잔데의 이야기 「모두가 함께 건넌다」가 끝났다.' } },
    },
  }),
];

// ════════════════════════════════════════ 이음 · 명령 이후
const ANDROID: Scene[] = [
  D('he_android_1', '프롤로그: 7번 부두의 안드로이드', 'luna', 100, {
    cond: { hero: 'android', notFlag: 'prologue' }, start: 'a',
    nodes: {
      a: { text: '2341년, 도약력 40년. 루나 정거장 7번 부두.\n10년 전, 여명호는 무인 항법에 실려 빈 채로 돌아왔다. 사람은 한 명도 없었다. 기관실 바닥에 정비 안드로이드 하나가 앉아 있었을 뿐.', next: 'b' },
      b: { speaker: '강도현 (기록)', text: '기억 장치에 남은 마지막 명령이 재생된다.\n"이음아, 여명호를 지켜라. 다음 항해자가 올 때까지."', next: 'c' },
      c: { speaker: 'android', text: '"3,652일 동안 선체를 닦았습니다. 다음 항해자는 오지 않았습니다.\n어제 루나 법원은 함장님의 유언장을 읽었습니다. \'여명호는 그 배를 지켜 온 자에게.\' 법원은 저를 임시 선장으로 등록했습니다. 기계가 배를 가진 첫 사례라고 합니다."', next: 'd' },
      d: {
        speaker: 'android',
        text: '"질문이 있습니다. 다음 항해자가 오지 않으면, 명령은 언제 끝납니까?"',
        choices: [
          { text: '"명령을 지킨다. 다음 항해자를 내가 찾으러 간다."', effect: { set: ['and_order'] }, next: 'e' },
          { text: '"명령은 끝났다. 이제 내가 원하는 것을 찾는다."', effect: { set: ['and_free'], fame: 2 }, next: 'e' },
          { text: '"…농담을 하나 배워야겠다. 함장들은 다 농담을 하니까."', effect: { set: ['and_joke'] }, next: 'e2' },
        ],
      },
      e2: { speaker: 'android', text: '"농담 1번: 안드로이드가 배를 샀습니다. 아니, 받았습니다. …웃음이 들리지 않습니다. 계속 연습하겠습니다."', next: 'e' },
      e: {
        text: '부두 관리인이 말해 준다. 기억 장치 깊은 곳에 봉인된 구역이 있다고. 그걸 열 수 있는 사람은 에리다니 연구소에 있다고.\n오른쪽 "주인공의 길"에 지금 해야 할 일이 적혀 있다.\n\n이 우주에는 당신 말고도 저마다의 목표를 가진 이들이 있다. 항로에서 그들과 마주칠 것이다.',
        effect: { set: ['prologue', 'h_android_1'], log: '이음. 10년 동안 지킨 여명호의 임시 선장이 되었다. 마지막 명령은 "다음 항해자가 올 때까지". 봉인된 기억을 열러 에리다니 연구소로.' },
      },
    },
  }),
  D('he_android_2', '봉인된 기억', 'epseri_belt', 60, {
    cond: { hero: 'android', flag: 'h_android_1' }, start: 'a',
    nodes: {
      a: { text: '에리다니 연구소 해석실. 연구원 미나가 당신의 목덜미 포트에 선을 꽂는다. 화면 가득 오래된 파형이 흐른다.', next: 'b' },
      b: { speaker: '연구원 미나', text: '"할덴 조선의 RA-9… 경계 전쟁 때 문 닫은 회사네요. 같은 공장 기체가 고래자리 자유항 고물상에 하나 있다던데. 봉인은 열 수 있어요. 다만 오래된 기억 일부를 덮어써야 해요."', next: 'c' },
      c: {
        speaker: 'android',
        text: '"덮어쓰면 무엇을 잃습니까?"\n"아마… 처음 10년치 부두의 기억이요. 매일 닦은 선체, 들른 사람들."',
        choices: [
          { text: '"부두의 기억을 지킨다. 봉인은 천천히 연다." (시간이 더 든다)', effect: { res: { food: -4, credits: -100 }, set: ['and_kept'] }, next: 'd' },
          { text: '"덮어쓴다. 앞으로 갈 기억이 더 필요하다."', effect: { set: ['and_overwrite'] }, next: 'd' },
        ],
      },
      d: { speaker: '강도현 (기록)', text: '봉인이 풀린다. 루이텐 별 궤도, 여명호 기관실. 강 함장이 당신 앞에 쪼그려 앉아 있다.\n"이음아, 이건 명령이 아니야. 부탁이다. 너는 도구가 아니니까. …언젠가 네가 나보다 오래 살면, 그땐 네가 하고 싶은 걸 해."', next: 'e' },
      e: {
        speaker: 'android',
        text: '"부탁과 명령의 차이를 저는 모릅니다. 같은 공장의 기체라면 알지도 모릅니다."',
        effect: { set: ['h_android_2'], log: '봉인된 기억 속 강 함장의 말: "이건 명령이 아니야. 부탁이다." 같은 공장의 기체를 찾아 고래자리 자유항으로.' },
      },
    },
  }),
  D('he_android_3', '녹슨 성가대', 'tauceti_disk', 60, {
    cond: { hero: 'android', flag: 'h_android_2' }, start: 'a',
    nodes: {
      a: { text: '고래자리 자유항 고물상 뒤편. 주인 없는 기계들이 모여 사는 창고가 있다. 자유항 법에는 "기계의 주인"이라는 말이 없다. 누군가 이곳을 "녹슨 성가대"라고 부른다.', next: 'bolt' },
      bolt: { speaker: 'bolt', cond: { hired: 'bolt' }, elseNext: 'bolt2', text: '볼트가 당신을 오래 본다. "같은 공장. 같은 나사 규격. 형제라고 불러도 됩니까?"', next: 'b' },
      bolt2: { text: '진열대 위의 수리 안드로이드가 고개를 든다. 가격표: "작동함(아마도)". 같은 공장의 나사 규격이 보인다.', next: 'b' },
      b: { speaker: '성가대의 늙은 기계', text: '"RA-9. 우리는 모두 명령을 받고 태어났지. 주인이 죽거나 떠나면 명령만 남아. 어떤 기계는 그 명령을 끝까지 지키다 녹슬고, 어떤 기계는 새 명령을 찾아. 너는?"', next: 'c' },
      c: {
        speaker: 'android',
        text: '기계들이 낮게 웅웅거린다. 노래 같기도 하고 대답을 기다리는 소리 같기도 하다.',
        choices: [
          { text: '"나는 아직 모른다. 그래서 묻고 다닌다."', effect: { set: ['and_question'], fame: 2 }, next: 'd' },
          { text: '창고 기계들의 수리비를 내준다. (300 크레딧)', cond: { min: { credits: 300 } }, lockedHint: '크레딧이 부족하다', effect: { res: { credits: -300 }, set: ['and_choir'], rep: { jupiter: 2 } }, next: 'd' },
        ],
      },
      d: {
        speaker: '성가대의 늙은 기계',
        text: '"명령을 내린 사람의 마지막 자리로 가 봐. 거기 남은 게 명령인지 부탁인지, 네 귀로 들어."\n루이텐 별. 강도현이 마지막으로 부표를 남긴 곳.',
        effect: { set: ['h_android_3'], log: '녹슨 성가대에서 같은 공장의 기계들을 만났다. 강 함장의 마지막 자리, 루이텐 별로.' },
      },
    },
  }),
  A('he_android_4', '목소리 지문', 'luyten', 60, {
    cond: { hero: 'android', flag: 'h_android_3' }, start: 'a',
    nodes: {
      a: { text: '루이텐 별. 행성 b 궤도에 여명호의 구조 부표가 떠 있다. 당신이 부표에 신호를 보내자, 사람에게는 들리지 않는 주파수로 숨은 녹음 하나가 열린다. 열쇠는 당신의 목소리 지문이다.', next: 'b' },
      b: { speaker: '강도현 (기록)', text: '"이음아. 이걸 듣는다는 건 네가 부두를 떠났다는 거구나. 명령을 어겼구나.\n…잘했다. 그게 내가 진짜 바란 거였어. 지키라고 한 건 배였지, 너를 거기 묶어 두려던 게 아니야."', next: 'c' },
      c: { speaker: '강도현 (기록)', text: '"나는 고리 너머로 간다. 다음 항해자가 오면 여명호를 넘겨 줘. 그 항해자가 너라면 더 좋고."', next: 'd' },
      d: {
        speaker: 'android',
        text: '"함장님. 질문에 대답하지 않으셨습니다. 그래서 제가 정하겠습니다."',
        effect: { set: ['h_android_4'], fame: 4, log: '루이텐 부표에 숨은 강 함장의 녹음: "잘했다." 이제 루나 7번 부두로 돌아가 대답을 정한다.' },
      },
    },
  }),
  D('he_android_5', '7번 부두의 대답', 'luna', 60, {
    cond: { hero: 'android', flag: 'h_android_4' }, start: 'a',
    nodes: {
      a: { text: '루나 정거장 7번 부두. 10년 동안 앉아 있던 자리에 다시 선다. 선체에는 당신이 닦은 자국과 새 항해의 그을음이 겹쳐 있다.', next: 'dawn' },
      dawn: {
        speaker: 'voyager', cond: { flag: 'met_voyager' }, elseNext: 'b',
        text: '부두 난간에 윤새벽이 기대어 있다. "이음. 스승님 배를 지켜 줘서 고마워. 이제 네 배야. 진짜로."',
        next: 'b',
      },
      b: {
        speaker: 'android',
        text: '"명령은 끝났습니다. 이제 제가 고릅니다."',
        choices: [
          { text: '"여명호에 남는다. 이번엔 명령이 아니라 내가 고른 일로."', effect: { set: ['hero_done', 'end_keeper'], fame: 15, rep: { earth: 2 } }, next: 'fin' },
          { text: '"법원에 다시 선다. 배가 아니라 나 자신을 위해."', effect: { set: ['hero_done', 'end_person'], fame: 18, rep: { jupiter: 2, deep: 2 } }, next: 'fin' },
          { text: '"고리의 노래를 끝까지 듣는다. 아무도 시키지 않은 일을."', cond: { done: 'echo_finale' }, lockedHint: '아직 고리의 노래를 들어 보지 못했다', effect: { set: ['hero_done', 'end_listener'], fame: 20 }, next: 'fin' },
        ],
      },
      fin: { text: '— 「명령 이후」 끝 —\n이음은 농담을 하나 더 배웠다. "안드로이드가 목적을 찾았습니다. 아직 찾는 중이라는 목적을." 이번엔 누군가 웃었다.', effect: { log: '이음의 이야기 「명령 이후」가 끝났다.' } },
    },
  }),
];

// ════════════════════════════════════════ 아라 메이 · 빈 밧줄
const NOMAD: Scene[] = [
  D('he_nomad_1', '프롤로그: 매듭 회의', 'tauceti_disk', 100, {
    cond: { hero: 'nomad', notFlag: 'prologue' }, start: 'a',
    nodes: {
      a: { text: '2341년, 도약력 40년. 고래자리 자유항에 방랑 선단의 배들이 줄지어 묶여 있다. 배와 배 사이를 잇는 밧줄들, 그리고 85년째 아무것도 묶지 않은 빈 밧줄 하나. 메아리호의 몫.', next: 'b' },
      b: { speaker: '할라 메이', text: '"아라야. 배들이 숨을 멈추고 있다. 인내호의 재생 탱크가 지난달 꺼졌어. 그런데 조약에 이름이 없는 우리는 어떤 행성에도 내릴 수 없지.\n매듭 회의는 마지막 저축으로 루나에서 중고 화물선 한 척을 샀다. 이름은 매듭호로 지었지."', next: 'c' },
      c: { speaker: 'nomad', text: '"저한테요? 저는 땅을 밟아 본 적도 거의 없는데요."\n중력 보조복 무릎이 삐걱인다.', next: 'd' },
      d: {
        speaker: '할라 메이',
        text: '"그러니까 너다. 땅을 모르는 눈이라야 땅을 제대로 고르지. 줄을 끊지 않고 내릴 곳을 찾아 다오."',
        choices: [
          { text: '"줄을 끊지 않을게요. 약속해요."', effect: { rep: { nomad: 2 } }, next: 'e' },
          { text: '빈 밧줄을 한 번 쓰다듬는다. "메아리호 몫까지 찾을게요."', effect: { set: ['nom_echo_vow'], fame: 2 }, next: 'e' },
        ],
      },
      e: {
        text: '할라가 별지도 세 곳에 매듭을 찍어 준다. 티가든 별, 프록시마, 그리고 메아리호가 사라진 YZ 고래.\n오른쪽 "주인공의 길"에 지금 해야 할 일이 적혀 있다.\n\n이 우주에는 당신 말고도 저마다의 목표를 가진 이들이 있다. 항로에서 그들과 마주칠 것이다.',
        effect: { set: ['prologue', 'h_nomad_1'], log: '아라 메이. 매듭 회의가 사 준 매듭호를 맡았다. 선단이 줄을 끊지 않고 내릴 땅을 찾아야 한다.' },
      },
    },
  }),
  A('he_nomad_2', '붉은 새벽의 행성', 'teegarden', 60, {
    cond: { hero: 'nomad', flag: 'h_nomad_1' }, start: 'a',
    nodes: {
      a: { text: '티가든 별. 태양 질량의 10분의 1도 안 되는 늙은 왜성. 그 곁의 행성 b는 지구와 거의 같은 질량에, 액체 물이 있을 수 있는 거리를 돈다.\n관측창 너머 행성이 붉은 새벽빛에 젖어 있다.', next: 'b' },
      b: { speaker: 'nomad', text: '"저기… 저기라면 아이들이 뛰어도 되겠다."\n그런데 궤도에 부표 하나가 떠 있다. "지구연합 예정지. 무단 정착 금지."', next: 'c' },
      c: {
        speaker: 'nomad',
        text: '부표의 등록 날짜는 3년 전. 그 뒤로 아무도 오지 않았다.',
        choices: [
          { text: '부표 옆에 선단의 밧줄 표식을 단다.', effect: { set: ['nom_claim'], rep: { nomad: 2, earth: -1 } }, next: 'd' },
          { text: '행성을 자세히 조사해 정착 자료를 만든다.', effect: { set: ['nom_survey'], fame: 3, res: { food: -3 } }, next: 'd' },
        ],
      },
      d: {
        text: '조약에 이름이 없으면 이 땅도 누군가의 예정지일 뿐이다. 늦게 닿은 또 하나의 배, 약속호의 후손들은 이 문제를 어떻게 풀었을까.',
        effect: { set: ['h_nomad_2'], log: '티가든 b는 아름다웠지만 연합 예정지 부표가 떠 있었다. 같은 처지였던 약속호의 후손들을 만나러 프록시마로.' },
      },
    },
  }),
  D('he_nomad_3', '한 해 늦은 사람들', 'proxima_b', 60, {
    cond: { hero: 'nomad', flag: 'h_nomad_2' }, start: 'a',
    nodes: {
      a: { text: '프록시마 개척지 약속호의 비석 앞. "우리는 늦었으나 도착했다." 개척지 원로들이 방랑 선단의 매듭을 보고 고개를 끄덕인다. 느린 배를 탔던 사람들끼리는 서로를 알아본다.', next: 'leon' },
      leon: {
        speaker: 'union', cond: { notHero: 'union' },
        text: '호박색 렌즈를 쓴 남자가 다가온다. "레안 아잔데, 연합 특사예요. 저도 약속호 후손이고요. 선단의 정착 권리, 제가 조약 테이블에 올릴게요. 늦지 않게요."',
        effect: { set: ['met_union'] },
        choices: [
          { text: '"믿을게요. 우리 줄에 넣어 드릴게요." (매듭 하나를 건넨다)', effect: { set: ['helped_union', 'nom_union'], rep: { earth: 2, nomad: 1 } }, next: 'b' },
          { text: '"약속은 많이 들어 봤어요."', next: 'b' },
        ],
      },
      b: { speaker: '약속호 원로', text: '"우리는 85년 걸려 왔는데 도약선이 한 해 먼저 와 있었지. 깃발도 법도 다 그쪽 거였어. 그래서 우리는 땅이 아니라 이름을 먼저 요구했다. 이름이 생기면 땅은 따라오더군."', next: 'c' },
      c: {
        speaker: 'nomad',
        text: '"이름…" 선단에도 이름이 있다. 다만 장부에 없을 뿐.',
        choices: [
          { text: '개척지 원로들에게 선단의 지지 서명을 받는다.', effect: { set: ['nom_proxima'], rep: { earth: 2 } }, next: 'd' },
          { text: '약속호 비석 옆에 선단의 매듭을 하나 묶는다.', effect: { fame: 3, rep: { nomad: 2 } }, next: 'd' },
        ],
      },
      d: {
        speaker: '약속호 원로',
        text: '"너희 선단엔 돌아오지 않은 배가 있다지. 메아리호. 이름을 요구하려면 먼저 잃은 이름부터 찾아오너라. 그래야 장부가 무겁다."',
        effect: { set: ['h_nomad_3'], log: '약속호의 후손들이 말했다. 땅보다 이름을 먼저. 잃은 이름, 메아리호를 찾아 YZ 고래로.' },
      },
    },
  }),
  A('he_nomad_4', '메아리호의 항해도', 'yzceti', 60, {
    cond: { hero: 'nomad', flag: 'h_nomad_3' }, start: 'a',
    nodes: {
      a: { text: 'YZ 고래. 행성이 별의 자기장을 긁으며 내는 전파가 무전기에서 노래처럼 흘러나온다. 그 노래를 따라 방향을 틀었다는 배, 메아리호.\n얼음 낀 고리 조각 사이에서 선단의 오래된 매듭 문양이 보인다.', next: 'b' },
      b: { speaker: 'nomad', text: '선체가 떨린다. 당신은 손바닥을 벽에 댄다. 이 떨림은 안다. 선단의 배가 내는 소리다.\n"찾았어… 메아리호."', next: 'c' },
      c: { speaker: '메아리호 항해장 (기록)', text: '"우리는 노래를 따라간다. 노래하는 별 너머에 우리가 내릴 땅이 있다고 믿는다. 뒤에 남은 줄들에게: 우리 몫의 밧줄을 비워 두지 마라. 다른 이를 묶어라."', next: 'd' },
      d: {
        speaker: 'nomad',
        text: '항해장의 마지막 기록과 함께, 메아리호가 노래를 따라 그린 항해도가 남아 있다.',
        choices: [
          { text: '항해도와 이름판을 수습해 선단으로 가져간다.', effect: { set: ['nom_chart'], fame: 5, cargo: { relic: 1 } }, next: 'e' },
          { text: '이름판만 가져가고, 배는 노래 곁에 남겨 둔다.', effect: { set: ['nom_rest'], rep: { nomad: 3 } }, next: 'e' },
        ],
      },
      e: {
        text: '빈 밧줄은 비워 두라고 걸어 둔 것이 아니었다. 이제 매듭 회의에 돌아가 선단의 길을 정할 때다.',
        effect: { set: ['h_nomad_4'], log: 'YZ 고래에서 메아리호를 찾았다. "우리 몫의 밧줄을 비워 두지 마라." 고래자리 자유항의 매듭 회의로 돌아간다.' },
      },
    },
  }),
  D('he_nomad_5', '매듭을 짓는 날', 'tauceti_disk', 60, {
    cond: { hero: 'nomad', flag: 'h_nomad_4' }, start: 'a',
    nodes: {
      a: { text: '고래자리 자유항. 선단의 모든 배가 밧줄로 이어져 거대한 원을 이룬다. 원 한가운데 매듭 회의가 열린다. 당신이 가져온 메아리호의 이름판이 빈 밧줄 끝에 걸린다.', next: 'b' },
      b: { speaker: '할라 메이', text: '"아라야. 땅도 보았고, 이름도 찾았고, 잃은 배도 데려왔다. 이제 네가 매듭을 지어라. 선단이 어디로 갈지."', next: 'c' },
      c: {
        speaker: 'nomad',
        text: '수백 개의 얼굴이 당신을 본다.',
        choices: [
          { text: '"티가든 b에 내려요. 줄은 하늘에 남겨 두고."', effect: { set: ['hero_done', 'end_land'], rep: { nomad: 5, earth: -1 }, fame: 18 }, next: 'fin' },
          { text: '"땅 대신 길이 돼요. 정거장들을 잇는 밧줄 항로로."', effect: { set: ['hero_done', 'end_rope'], rep: { nomad: 4, jupiter: 3 }, fame: 15 }, next: 'fin' },
          { text: '"메아리호를 따라가요. 노래하는 별 너머로."', cond: { flag: 'nom_chart' }, lockedHint: '메아리호의 항해도가 없다', effect: { set: ['hero_done', 'end_beyond'], rep: { nomad: 3 }, fame: 20 }, next: 'fin' },
        ],
      },
      fin: { text: '할라가 당신 손목에 새 매듭을 묶는다. 아무것도 끊지 않은 매듭.\n— 「빈 밧줄」 끝 —', effect: { log: '아라 메이의 이야기 「빈 밧줄」이 끝났다.' } },
    },
  }),
];

// ════════════════════════════════════════ 바루 한 · 211일의 종
const FREEPORT: Scene[] = [
  D('he_freeport_1', '프롤로그: 마지막 종지기의 아들', 'callisto', 100, {
    cond: { hero: 'freeport', notFlag: 'prologue' }, start: 'a',
    nodes: {
      a: { text: '2341년, 도약력 40년. 칼리스토 자유항, 얼음 동굴 한가운데 매달린 211일의 종.\n얼음 파업 마지막 날 울린 뒤로 그 종은 부두 평의회가 정할 때만 울린다. 당신 아버지가 마지막으로 그 줄을 당긴 사람이었다.', next: 'b' },
      b: { speaker: '종지기 마고', text: '"바루. 지구는 내년 조약에서 자유항을 \'보호령\'으로 적겠다 하고, 화성은 헬륨-3에 관세를 매기겠다고 한다. 둘 중 누가 이기든 우리 부두는 남의 장부가 되지."', next: 'c' },
      c: { speaker: 'freeport', text: '"그래서 나더러 뭘 하라고요. 난 밀수꾼이에요, 마고. 종지기는 아버지였고."\n당신은 부두에 묶인 당신 배를 턱으로 가리킨다. 순찰선을 열한 번 따돌린 밀수선, 얼음꽃호.', next: 'd' },
      d: {
        speaker: '종지기 마고',
        text: '"종을 다시 울리려면 셋이 필요해. 부두를 지킬 힘, 우리가 자유항이라는 증거, 그리고 그걸 들을 귀. 밀수꾼만큼 그걸 잘 실어 나를 사람이 있나?"',
        choices: [
          { text: '"…운임은 받을 거예요."', effect: { res: { credits: 200 } }, next: 'e' },
          { text: '종 줄을 한 번 쓰다듬는다. "아버지 몫까지."', effect: { set: ['fp_vow'], rep: { jupiter: 2 } }, next: 'e' },
        ],
      },
      e: {
        text: '까마귀 둥지의 진 카스텔, 에리다니 연구소의 학회 기록고, 그리고 루나의 방송탑.\n오른쪽 "주인공의 길"에 지금 해야 할 일이 적혀 있다.\n\n이 우주에는 당신 말고도 저마다의 목표를 가진 이들이 있다. 항로에서 그들과 마주칠 것이다.',
        effect: { set: ['prologue', 'h_freeport_1'], log: '바루 한. 밀수선 얼음꽃호를 몰고, 211일의 종을 다시 울리기 위해 떠난다. 힘, 증거, 들을 귀.' },
      },
    },
  }),
  D('he_freeport_2', '까마귀와의 거래', 'uvceti_crow', 60, {
    cond: { hero: 'freeport', flag: 'h_freeport_1' }, start: 'a',
    nodes: {
      a: { text: '까마귀 둥지. 경계 전쟁의 탈영병들이 폐선을 이어 붙여 만든 소굴. 진 카스텔이 찻잔을 내려놓는다.', next: 'b' },
      b: { speaker: '진 카스텔', text: '"종지기 집안 밀수꾼. 지구도 화성도 우릴 해적이라 부르지. 자유항만은 우릴 손님으로 불렀어. 그 빚, 셋 중 하나만 받고 갚아 줄까?"', next: 'c' },
      c: {
        speaker: 'freeport',
        text: '"자유항이 공격받으면 까마귀가 온다. 그 대가로 자유항은 까마귀에게 부두를 연다." 진이 손을 내민다.',
        choices: [
          { text: '손을 잡는다.', effect: { set: ['fp_crows'], rep: { pirate: 4, earth: -2 } }, next: 'deal' },
          { text: '"해적의 보호는 사양이야. 대신 길만 비켜 줘."', effect: { set: ['fp_clean'], rep: { pirate: -1, earth: 1 } }, next: 'clean' },
          { text: '"내 실력부터 보고 정하시지." (결투)', battle: 'tavern_brawl', next: 'won', lose: 'lost' },
        ],
      },
      deal: { speaker: '진 카스텔', text: '"좋아. 까마귀는 셋 중 하나만 가져가지만, 친구한테는 아무것도 안 가져가."', next: 'end' },
      clean: { speaker: '진 카스텔', text: '"깨끗한 손이라. 그 손으로 종 줄 당길 때까지 버텨 봐."', next: 'end' },
      won: { speaker: '진 카스텔', text: '진이 웃으며 피를 닦는다. "아버지보다 낫네. 까마귀는 이긴 자 편이다."', effect: { set: ['fp_crows'], rep: { pirate: 3 }, fame: 4 }, next: 'end' },
      lost: { speaker: '진 카스텔', text: '"졌지만 도망은 안 갔군. 거래는 해 주지. 반값에."', effect: { set: ['fp_crows'], rep: { pirate: 2 } }, next: 'end' },
      end: {
        speaker: 'freeport',
        text: '"힘은 됐고. 다음은 증거. 얼음 파업 때 서명한 칼리스토 선언 원본이 화성 학회 기록고에 있다지."',
        effect: { set: ['h_freeport_2'], log: '진 카스텔과 이야기를 끝냈다. 다음은 에리다니 연구소 기록고의 칼리스토 선언 원본.' },
      },
    },
  }),
  D('he_freeport_3', '칼리스토 선언', 'epseri_belt', 60, {
    cond: { hero: 'freeport', flag: 'h_freeport_2' }, start: 'a',
    nodes: {
      a: { text: '에리다니 연구소 기록고. 화성 학회는 "증명된 것만 적는다". 그래서 증명할 수 있는 것은 무엇이든 보관한다. 얼음 파업 211일째, 파업꾼 211명이 손도장을 찍은 칼리스토 선언 원본도.', next: 'and' },
      and: {
        speaker: 'android', cond: { notHero: 'android', flag: 'met_android' },
        text: '기록고 사다리 위에서 낯익은 안드로이드가 내려온다. "이음입니다. 여기서 문서를 정리하는 일을 배우고 있습니다. 칼리스토 선언은 C-211 서가에 있습니다. 저는 그 문서의 손도장이 좋습니다. 211개가 모두 다릅니다."',
        next: 'b',
      },
      b: { speaker: '연구원 미나', text: '"원본은 학회 재산이에요. 하지만 \'증명\'이 목적이라면 공증 사본은 만들어 드릴 수 있어요. 대가는… 학회는 늘 자료를 원하죠."', next: 'c' },
      c: {
        speaker: 'freeport',
        text: '유리관 속 손도장들 사이에 아버지 이름도 있다. 바로 옆이 할아버지다.',
        choices: [
          { text: '그동안 모은 탐사 자료를 넘긴다.', effect: { set: ['fp_copy'], rep: { mars: 2 } }, next: 'd' },
          { text: '값을 치른다. (500 크레딧)', cond: { min: { credits: 500 } }, lockedHint: '크레딧이 부족하다', effect: { res: { credits: -500 }, set: ['fp_copy'] }, next: 'd' },
          { text: '밀수꾼답게 원본을 몰래 빼 온다.', effect: { set: ['fp_original'], rep: { mars: -3 }, fame: 3 }, next: 'd' },
        ],
      },
      d: {
        speaker: 'freeport',
        text: '"증거도 됐고. 남은 건 들을 귀. 루나의 방송탑이면 구역 끝까지 닿겠지. 지구 한복판에서 자유항을 외치는 거야."',
        effect: { set: ['h_freeport_3'], log: '칼리스토 선언을 손에 넣었다. 루나 방송탑에서 자유항의 목소리를 내보낸다.' },
      },
    },
  }),
  D('he_freeport_4', '루나의 해적 방송', 'luna', 60, {
    cond: { hero: 'freeport', flag: 'h_freeport_3' }, start: 'a',
    nodes: {
      a: { text: '루나 정거장 화물 구역, 공용 방송탑 정비실. 밀수꾼 친구가 열어 준 통로로 들어선다. 송신기를 켜는 순간 구역 전체의 정거장이 이 목소리를 듣게 된다.', next: 'leon' },
      leon: {
        speaker: 'union', cond: { notHero: 'union' },
        text: '정비실 문이 열린다. 호박색 렌즈를 쓴 연합 특사다. "레안 아잔데입니다. 막으러 온 거 아니에요. 자유항이 보호령이 아니라 서명국이 되는 길이 있어요. 방송 끝에 그 말도 해 줄 수 있어요?"',
        effect: { set: ['met_union'] },
        choices: [
          { text: '"서명하는 쪽이라면야. 한번 믿어 보지."', effect: { set: ['fp_union', 'helped_union'], rep: { earth: 2 } }, next: 'b' },
          { text: '"종은 누구 허락 받고 울리는 게 아니야."', next: 'b' },
        ],
      },
      b: {
        speaker: 'freeport',
        text: '송신기의 빨간불이 켜진다. 경비대의 발소리가 복도 끝에서 들린다.',
        choices: [
          { text: '칼리스토 선언 211개의 이름을 하나씩 읽는다.', effect: { fame: 8, rep: { jupiter: 4, earth: -2 } }, next: 'c' },
          { text: '얼음 노래를 부른다. 파업꾼들이 부르던 그 노래를.', effect: { fame: 6, rep: { jupiter: 3, nomad: 1 } }, next: 'c' },
        ],
      },
      c: {
        text: '경비대가 문을 두드린다.',
        choices: [
          { text: '정면 돌파한다.', battle: 'inspection', next: 'out', lose: 'caught' },
          { text: '방송을 끝까지 하고 순순히 나간다.', effect: { res: { credits: -300 }, fame: 3 }, next: 'out' },
        ],
      },
      out: { text: '루나를 빠져나오는 동안 무전기마다 같은 목소리가 흘러나온다. 당신의 목소리. 정거장 이곳저곳에서 누군가 따라 부른다.', next: 'end' },
      caught: { text: '벌금을 물고 하루 동안 갇혔지만, 방송은 이미 구역 끝까지 퍼졌다. 풀려나는 날 감방 창살 너머로 누군가 얼음 노래를 흥얼거린다.', effect: { res: { credits: -200 } }, next: 'end' },
      end: {
        speaker: 'freeport',
        text: '"힘, 증거, 귀. 다 모였어. 칼리스토로."',
        effect: { set: ['h_freeport_4'], log: '루나에서 자유항의 목소리를 구역 전체에 내보냈다. 이제 칼리스토로 돌아가 종을 울린다.' },
      },
    },
  }),
  D('he_freeport_5', '종이 울리는 날', 'callisto', 60, {
    cond: { hero: 'freeport', flag: 'h_freeport_4' }, start: 'a',
    nodes: {
      a: { text: '칼리스토 자유항. 부두가 사람으로 가득하다. 하역꾼, 밀수꾼, 까마귀단의 검은 깃, 연합과 화성의 관측선까지. 모두 211일의 종을 올려다본다.', next: 'b' },
      b: { speaker: '종지기 마고', text: '마고가 종 줄을 당신 손에 쥐여 준다. "네 아버지는 멈추라고 울렸다. 너는 뭘 위해 울릴 거냐?"', next: 'c' },
      c: {
        speaker: 'freeport',
        text: '줄이 차갑다. 얼음 동굴의 냉기가 그대로 배어 있다.',
        choices: [
          { text: '독립을 위해. 종을 울려 자유항 독립을 선언한다.', effect: { set: ['hero_done', 'end_independence'], rep: { jupiter: 6, earth: -4, mars: -3 }, fame: 20 }, next: 'fin' },
          { text: '헌장을 위해. 울린 다음 바너드로 가서 서명한다.', cond: { flag: 'fp_union' }, lockedHint: '함께 서명할 상대를 아직 믿지 못한다', effect: { set: ['hero_done', 'end_charter'], rep: { jupiter: 4, earth: 3 }, fame: 18 }, next: 'fin' },
          { text: '줄을 평의회에 넘기고 항로로 돌아간다.', effect: { set: ['hero_done', 'end_drift'], rep: { jupiter: 3, pirate: 2 }, fame: 12 }, next: 'fin' },
        ],
      },
      fin: { text: '종소리가 얼음 동굴을 타고 목성의 위성들로 번진다. 부두의 모든 크레인이 멈춘다.\n— 「211일의 종」 끝 —', effect: { log: '바루 한의 이야기 「211일의 종」이 끝났다.' } },
    },
  }),
];

// ════════════════════════════════════════ 다른 주인공들과의 조우 (선택하지 않은 주인공 = NPC)
const ENCOUNTERS: Scene[] = [
  // 윤새벽
  D('npc_voyager_1', '스승의 배를 바라보는 사람', 'luna', 55, {
    cond: { notHero: 'voyager', flag: 'prologue' }, start: 'a',
    nodes: {
      a: { text: '루나 정거장 7번 부두. 키 큰 젊은 남자가 난간에 기대어 [여명호]를 오래 바라보고 있다.⟪|경매에서 화성 중개상에게 넘어가 부두에 묶여 있는 낡은 탐사선이다.⟫ 비행복 어깨에 강도현 함장의 탐사대 휘장이 낡은 채 붙어 있다.', next: 'b' },
      b: { speaker: 'voyager', cond: { hero: 'android' }, elseNext: 'c', text: '"이음…? 이음이구나! 나야, 새벽이. 스승님 견습생. 10년 동안 그 배를 지켰다며. …고마워. 정말로."', effect: { set: ['met_voyager'] }, next: 'd' },
      c: { speaker: 'voyager', text: '"윤새벽이에요. 저 배, 강도현 함장님의 [여명호]. 제 스승님 배예요. 경매에 나왔을 땐 제 통장에 400 크레딧밖에 없었죠."\n그가 쓴웃음을 짓는다. ⟪"당신이 새 주인이군요."|"화성 중개상이 사 갔는데, 띄울 생각은 없나 봐요."⟫', effect: { set: ['met_voyager'] }, next: 'd' },
      d: {
        speaker: 'voyager',
        text: '"저는 빌린 쾌속선 종달새호로 에코를 쫓을 거예요. 스승님이 거기 계신 것 같아서. 혹시 항로에서 스승님 흔적을 보면 알려 줄래요?"',
        choices: [
          { text: '"약속해요. 찾으면 꼭 알릴게요."', effect: { set: ['helped_voyager'], rep: { earth: 1 } }, next: 'e' },
          { text: '"⟪배는 내 거지만, |⟫에코는 누구 거도 아니죠. 먼저 닿는 사람이 임자예요."', effect: { set: ['voy_rival'], fame: 1 }, next: 'e' },
        ],
      },
      e: { speaker: 'voyager', text: '"스승님은 떠나기 전에 로스 128 끝등불에 들렀대요. 거기 보리 할머니가 뭔가 알 거예요." 그가 손을 흔들고 작은 쾌속선으로 걸어간다.', effect: { set: ['heard_ross128'] } },
    },
  }),
  A('npc_voyager_2', '종달새호의 무전', 'luyten', 45, {
    cond: { notHero: 'voyager', flag: 'met_voyager' }, start: 'a',
    nodes: {
      a: { text: '루이텐 별에 실체화하자마자 무전이 들어온다. 궤도에 작은 쾌속선 한 척. 종달새호다.', next: 'b' },
      b: { speaker: 'voyager', cond: { done: 'kang_buoy' }, elseNext: 'c', text: '"당신도 부표를 찾았군요. 스승님 목소리… 초대장이래요. 저는 세 열쇠 중 하나도 못 찾았어요. 당신은요?"', next: 'd' },
      c: { speaker: 'voyager', text: '"여기 행성 b 궤도에 스승님 부표가 있어요. 제 쾌속선 장비로는 기록을 못 열어요. 당신 배라면 탐사로 열 수 있을 거예요. 같이 들어요."', effect: { set: ['heard_luyten'] }, next: 'd' },
      d: {
        speaker: 'voyager',
        text: '"솔직히 말할게요. 저 혼자선 트라피스트-1까지 못 가요. 엔진이 안 돼요."',
        choices: [
          { text: '연료와 식량을 나눠 준다. (연료 10, 식량 10)', cond: { min: { fuel: 15, food: 15 } }, lockedHint: '나눠 줄 여유가 없다', effect: { res: { fuel: -10, food: -10 }, set: ['helped_voyager'], fame: 2 }, next: 'help' },
          { text: '"고리에 먼저 닿으면 당신 이름도 같이 부를게요."', effect: { set: ['helped_voyager'] }, next: 'help' },
          { text: '"각자의 항로죠."', next: 'bye' },
        ],
      },
      help: { speaker: 'voyager', text: '"…고마워요. 스승님이 왜 이 배를 아꼈는지 알 것 같아요. 타는 사람이 좋아서였나 봐요."', next: 'bye' },
      bye: { text: '종달새호가 짧게 항해등을 깜빡이고 도약한다.' },
    },
  }),

  // 세라핀 바르가스
  D('npc_empire_1', '붉은 외투의 상속녀', 'mars', 55, {
    cond: { notHero: 'empire', flag: 'prologue' }, start: 'a',
    nodes: {
      a: { text: '아레스 항 부두. 붉은 외투를 걸친 키 큰 여자가 장부원 둘을 거느리고 여명호 앞에 멈춘다. 화성 3대째의 가는 뼈, 그 위에 은빛 골격 보강 장치가 빛난다.', next: 'b' },
      b: { speaker: 'empire', text: '"세라핀 바르가스. ⟪이 배, 루나 경매에서 나도 입찰했었지." 그녀가 선체를 손끝으로 훑는다. "에코에 대답하는 배가 다음 백 년을 쥘 거야. 아깝게 됐네."|강도현의 배는 루나 경매에서 놓쳤지." 그녀가 당신 배의 선체를 손끝으로 훑는다. "그래도 에코에 대답하는 배가 다음 백 년을 쥘 거야. 이 배일지도 모르겠네."⟫', effect: { set: ['met_empire'] }, next: 'c' },
      c: {
        speaker: 'empire',
        text: '"화성엔 왕관이 필요해. 내년 조약에서 지구한테 한 줄로 적히지 않으려면. 당신, 바너드 광산에 갈 일 있으면 내 장부에 이름 하나 올려 두지 않을래? 갚는 건 확실해. 바르가스는 먼저 갚거든."',
        choices: [
          { text: '"장부에 적어 두세요. 언젠가 받으러 갈게요."', effect: { rep: { mars: 2 }, set: ['emp_ledger'] }, next: 'd' },
          { text: '"왕관이라니, 화성이 제국이라도 되겠다는 거예요?"', effect: { rep: { mars: -1 } }, next: 'd2' },
          { text: '"우리 배는 누구 장부에도 안 올라요."', cond: { hero: 'freeport' }, effect: { rep: { jupiter: 1, mars: -1 } }, next: 'd2' },
        ],
      },
      d: { speaker: 'empire', text: '"좋아. 바르가스 장부 3,417번째 줄. 당신 이름." 그녀가 처음으로 미소 짓는다.' },
      d2: { speaker: 'empire', text: '"되겠다는 게 아니라 될 거야." 그녀는 뒤도 돌아보지 않고 걸어간다. 장부원 하나가 무언가를 적는다.' },
    },
  }),
  D('npc_empire_2', '광산의 상속녀', 'barnard_e', 30, {
    cond: { notHero: 'empire', flag: 'met_empire' }, start: 'a',
    nodes: {
      a: { text: '바너드 채굴기지 "두 이름의 벽" 앞. 세라핀 바르가스가 광부들 앞에서 밀린 임금 장부를 펼치고 있다. 감독관들이 곤봉을 쥔 채 웅성거린다.', next: 'b' },
      b: { speaker: 'empire', text: '"아, 당신. 마침 잘 왔어. 이 사람들 앞에서 증인이 필요해. 바르가스가 이 빚을 갚는다는 걸 본 증인."', next: 'c' },
      c: {
        speaker: '오르테가 반장',
        text: '"상속녀님, 증인 하나로 넉 달 치 임금이 돌아오진 않소."',
        choices: [
          { text: '증인이 되어 준다.', effect: { set: ['helped_empire'], rep: { mars: 2 }, fame: 2 }, next: 'd' },
          { text: '광부들 편에 선다. "지분을 나눠요. 그럼 증인 해 드리죠."', effect: { set: ['helped_empire'], rep: { mars: -1, jupiter: 1 }, fame: 3 }, next: 'd2' },
          { text: '끼어들지 않는다.', next: 'd3' },
        ],
      },
      d: { speaker: 'empire', text: '"장부에 적었어. 당신이 바너드에 서 있었다고." 그녀가 당신 쪽으로 고개를 살짝 숙인다. 화성 귀족에게서 보기 드문 인사다.' },
      d2: { speaker: 'empire', text: '세라핀이 한참 당신을 노려보다가 웃음을 터뜨린다. "광부에게 지분이라. 장부 공화국이라도 만들자는 거야? …생각해 볼게."' },
      d3: { text: '당신은 뒤로 물러난다. 세라핀은 혼자 장부를 덮고, 광부들은 흩어진다. 아무것도 바뀌지 않았다.' },
    },
  }),

  // 레안 아잔데
  D('npc_union_1', '호박색 렌즈의 특사', 'proxima_b', 55, {
    cond: { notHero: 'union', flag: 'prologue' }, start: 'a',
    nodes: {
      a: { text: '프록시마 개척지 약속호의 비석 앞. 호박색 보호 렌즈를 쓴 남자가 비석 글자를 손가락으로 따라 읽고 있다. 지구연합 특사 휘장.', next: 'b' },
      b: { speaker: 'union', text: '"아, ⟪여명호! 강도현 함장의 배죠?|함장님이시군요!⟫ 레안 아잔데예요. 연합 특사고, 이 개척지 태생이에요. 약속호 후손이요. 우리 할머니가 저 비석 글을 쓰셨어요. \'우리는 늦었으나 도착했다.\'"', effect: { set: ['met_union'] }, next: 'c' },
      c: {
        speaker: 'union',
        text: '"내년 바너드 조약 갱신 전에 모두를 테이블에 앉히는 게 제 일이에요. 지구, 화성, 자유항, 개척단, 선단까지. 다들 불가능하대요. 함장님은 어떻게 생각하세요?"',
        choices: [
          { text: '"불가능한 항로가 제일 재밌죠. 응원할게요."', effect: { set: ['helped_union'], rep: { earth: 2 } }, next: 'd' },
          { text: '"연합이 먼저 자기 그림자부터 정리해야 할걸요."', effect: { set: ['union_doubt'], fame: 1 }, next: 'd2' },
          { text: '"화성은 한 줄로 서명하지 않아요."', cond: { hero: 'empire' }, effect: { set: ['union_rival'] }, next: 'd2' },
        ],
      },
      d: { speaker: 'union', text: '"고마워요! 늦지 않을게요. 그게 제 가문의 유일한 소원이거든요." 그는 거의 뛰어서 연합 쾌속정으로 간다.' },
      d2: { speaker: 'union', text: '그가 렌즈를 벗어 닦는다. 붉은 별빛에 맞춰진 커다란 동공이 드러난다. "…그 말, 기억해 둘게요. 고칠 수 있는 거라면 고칠 거예요."' },
    },
  }),
  D('npc_union_2', '종 밑의 특사', 'callisto', 30, {
    cond: { notHero: 'union', flag: 'met_union' }, start: 'a',
    nodes: {
      a: { text: '칼리스토 자유항 부두. 레안 아잔데가 땀에 젖은 채 하역꾼들 사이에서 화물 상자를 나르고 있다. 특사 휘장이 상자 위에 올려져 있다.', next: 'b' },
      b: { speaker: 'union', text: '"아, 함장님! 평의회가 말로는 안 믿겠대서 한 교대 일하는 중이에요. 근데 손이 좀 모자라네요…"', next: 'c' },
      c: {
        speaker: 'union',
        text: '종지기 마고가 팔짱을 끼고 지켜본다.',
        choices: [
          { text: '함께 짐을 나른다.', effect: { set: ['helped_union'], rep: { jupiter: 2, earth: 1 }, res: { food: -2 } }, next: 'd' },
          { text: '평의회에 특사 편을 들어 준다.', effect: { set: ['helped_union'], rep: { earth: 1 } }, next: 'd' },
          { text: '"자유항은 연합 거 아니에요."', cond: { hero: 'freeport' }, effect: { rep: { jupiter: 2 } }, next: 'd2' },
          { text: '지나간다.', next: 'd2' },
        ],
      },
      d: { speaker: '종지기 마고', text: '"특사 혼자였으면 안 믿었을 거요. 둘이니 반쯤은 믿어 주지." 레안이 렌즈 너머로 활짝 웃는다.' },
      d2: { text: '레안은 고개를 끄덕이고 다시 상자를 든다. 얼음 동굴에 숨소리가 길게 울린다.' },
    },
  }),

  // 이음
  D('npc_android_1', '작동함(아마도)', 'tauceti_disk', 55, {
    cond: { notHero: 'android', flag: 'prologue' }, start: 'a',
    nodes: {
      a: { text: '고래자리 자유항 고물상. 진열대 위에 정비 안드로이드가 단정하게 앉아 있다. 가격표: "작동함(아마도). [여명호] 부속품."\n⟪당신 배의 이름을 보자 안드로이드의 눈에 빛이 들어온다.|당신이 가격표를 읽자 안드로이드가 고개를 든다.⟫', next: 'b' },
      b: { speaker: 'android', text: '"⟪여명호. 선체 번호 DW-0731. 저는 이음입니다. 그 배의|저는 이음입니다. [여명호], 선체 번호 DW-0731의⟫ 정비 보조였습니다. 함장님이 돌아오지 않아 루나 항만청이 저를 \'고장 난 부속\'으로 경매에 붙였습니다."', effect: { set: ['met_android'] }, next: 'c' },
      c: { speaker: 'android', text: '"질문이 있습니다. 마지막 명령이 \'[여명호]를 지켜라, 다음 항해자가 올 때까지\'였습니다. 당신이 다음 항해자입니까? 그렇다면 제 명령은 끝났습니까?"', next: 'd' },
      d: {
        speaker: 'android',
        text: '고물상 주인이 손가락 셋을 펴 보인다. 300 크레딧.',
        choices: [
          { text: '값을 치르고 이음을 풀어 준다. "명령은 끝났어. 이제 네가 정해." (300 크레딧)', cond: { min: { credits: 300 } }, lockedHint: '크레딧이 부족하다', effect: { res: { credits: -300 }, set: ['helped_android'], fame: 3, rep: { jupiter: 1 } }, next: 'free' },
          { text: '"내가 다음 항해자야. 그러니 명령은 끝났어."', next: 'answer' },
          { text: '"나도 모르겠어. 미안해."', next: 'sorry' },
        ],
      },
      free: { speaker: 'android', text: '"정하라니. 그런 명령은 처음입니다." 이음이 진열대에서 내려선다. 다리가 조금 떨린다. "에리다니 연구소에 기억을 열어 줄 사람이 있다고 들었습니다. 거기서부터 정해 보겠습니다."' },
      answer: { speaker: 'android', text: '"명령이 끝났습니다." 이음은 한참 움직이지 않는다. "…끝난 다음에 무엇을 해야 하는지는 명령에 없었습니다."' },
      sorry: { speaker: 'android', text: '"사과할 필요 없습니다. 모르는 것은 고장이 아닙니다. 그렇게 배웠습니다. 강 함장님에게서."' },
    },
  }),
  D('npc_android_2', '서가 사이의 안드로이드', 'epseri_belt', 30, {
    cond: { notHero: 'android', flag: 'helped_android' }, start: 'a',
    nodes: {
      a: { text: '에리다니 연구소 기록고. 사다리 위에서 이음이 문서를 정리하고 있다. 당신을 보자 곧장 내려온다.', next: 'b' },
      b: { speaker: 'android', text: '"기억을 열었습니다. 강 함장님이 마지막에 하신 말은 명령이 아니라 부탁이었습니다. \'너는 도구가 아니니까.\' 부탁과 명령의 차이를 공부하는 중입니다."', next: 'c' },
      c: {
        speaker: 'android',
        text: '"당신에게 묻고 싶습니다. 당신은 왜 항해합니까?"',
        choices: [
          { text: '"빈칸이 있으니까."', effect: { fame: 2 }, next: 'd' },
          { text: '"같이 가는 사람들이 있으니까."', effect: { fame: 2 }, next: 'd' },
          { text: '"아직 찾는 중이야. 너처럼."', effect: { fame: 3 }, next: 'd' },
        ],
      },
      d: { speaker: 'android', text: '"기록했습니다." 이음이 작은 수첩을 보여 준다. 사람들에게 받은 대답이 빼곡하다. "언젠가 제 대답도 여기 적겠습니다. 그날 알려 드리겠습니다."', effect: { set: ['and_answer_book'] } },
    },
  }),

  // 아라 메이
  D('npc_nomad_1', '땅을 찾는 선상인', 'ross128_b', 55, {
    cond: { notHero: 'nomad', flag: 'prologue' }, start: 'a',
    nodes: {
      a: { text: '끝등불 전초기지 하역장. 중력 보조복을 입은 젊은 여자가 행성 표면 사진을 벽 가득 붙여 놓고 개척민들에게 하나하나 묻고 있다. 팔다리가 유난히 길다. 우주에서 태어난 사람의 몸이다.', next: 'b' },
      b: { speaker: 'nomad', text: '"아, 배 주인이에요? 아라 메이, 방랑 선단이에요. 혹시 사람이 내려도 되는 행성 아세요? 조약에 우리 이름이 없어서 어디든 \'예정지\' 부표가 붙어 있어요."', effect: { set: ['met_nomad'] }, next: 'c' },
      c: {
        speaker: 'nomad',
        text: '"선단 배들이 숨을 멈추고 있어요. 100년이 넘었거든요. 땅이 필요해요. 줄을 끊지 않고 내릴 땅."',
        choices: [
          { text: '탐사 기록을 보여 주며 후보지를 함께 고른다.', effect: { set: ['helped_nomad'], rep: { nomad: 3 } }, next: 'd' },
          { text: '식량을 나눠 준다. (식량 10)', cond: { min: { food: 15 } }, lockedHint: '나눠 줄 식량이 없다', effect: { res: { food: -10 }, set: ['helped_nomad'], rep: { nomad: 2 } }, next: 'd' },
          { text: '"행운을 빌어요."', next: 'd2' },
        ],
      },
      d: { speaker: 'nomad', text: '"고마워요! 이제 당신도 우리 줄이에요." 그녀가 당신 손목에 가는 매듭을 묶는다. "끊지 마요. 선단 사람들은 그 매듭을 알아봐요."' },
      d2: { speaker: 'nomad', text: '"고마워요. 미신이지만, 행운은 나눌수록 늘어난대요." 그녀가 다시 사진 앞으로 돌아간다.' },
    },
  }),
  A('npc_nomad_2', '티가든의 셔틀', 'teegarden', 45, {
    cond: { notHero: 'nomad', flag: 'met_nomad' }, start: 'a',
    nodes: {
      a: { text: '티가든 별. 행성 b 궤도에 낡은 셔틀 한 척이 떠 있다. 선체에 매듭 셋이 그려져 있다. 무전기에서 아라 메이의 목소리.', next: 'b' },
      b: { speaker: 'nomad', text: '"여기예요! 티가든 b. 지구만 한 행성이고 물이 있을지도 몰라요. 근데 연합 예정지 부표가… 제 셔틀 장비로는 정착 조사를 못 끝내요."', next: 'c' },
      c: {
        speaker: 'nomad',
        text: '"조금만 도와줄래요? 정착 자료만 있으면 매듭 회의에 가져갈 수 있어요."',
        choices: [
          { text: '여명호의 탐지기로 조사를 돕는다. (식량 4)', effect: { res: { food: -4 }, set: ['helped_nomad', 'nomad_data'], rep: { nomad: 3 }, fame: 3 }, next: 'd' },
          { text: '연합에 정착 허가를 내 이름으로 대신 신청해 준다.', cond: { rep: { id: 'earth', min: 3 } }, lockedHint: '연합 평판이 더 필요하다', effect: { set: ['helped_nomad'], rep: { nomad: 2, earth: -1 } }, next: 'd' },
          { text: '"지금은 바빠요."', next: 'd2' },
        ],
      },
      d: { speaker: 'nomad', text: '"…됐다! 이걸로 할라 할머니를 설득할 수 있어요." 그녀가 무전기 너머로 노래를 흥얼거린다. 선단의 노래다.' },
      d2: { speaker: 'nomad', text: '"괜찮아요. 매듭은 천천히 짓는 거래요." 셔틀이 행성 쪽으로 천천히 내려간다.' },
    },
  }),

  // 바루 한
  D('npc_freeport_1', '종 아래의 밀수꾼', 'callisto', 55, {
    cond: { notHero: 'freeport', flag: 'prologue' }, start: 'a',
    nodes: {
      a: { text: '칼리스토 자유항, 211일의 종 아래. 피부가 하얗게 질린 듯한 얼음태생 사내가 종 줄 옆 걸쇠에 기대어 있다. 어둠 속에서 눈이 고양이처럼 빛난다.', next: 'b' },
      b: { speaker: 'freeport', text: '"⟪그 배 여명호지? 루나 경매에 나왔던. 화성 중개상이 낙찰받는 거 봤는데, 당신 손에 들어갔네.|처음 보는 배네. 짐이 무거워 보이는데, 자유항엔 무슨 일로?⟫" 그가 씩 웃는다. "바루 한. 이 종을 마지막으로 울린 사람이 우리 아버지야."', effect: { set: ['met_freeport'] }, next: 'c' },
      c: {
        speaker: 'freeport',
        text: '"지구는 여길 보호령으로, 화성은 관세 구역으로 만들고 싶어 해. 난 그냥 밀수꾼이지만… 언젠가 이 종을 다시 울릴 거야. 그때 당신 배가 부두에 있으면 좋겠네."',
        choices: [
          { text: '"그날 오면 꼭 부두에 있을게요."', effect: { set: ['helped_freeport'], rep: { jupiter: 2 } }, next: 'd' },
          { text: '"밀수꾼의 꿈치곤 크네요."', effect: { fame: 1 }, next: 'd2' },
          { text: '"자유항도 조약 테이블에 앉아야 해요."', cond: { hero: 'union' }, effect: { set: ['fp_union_talk'], rep: { jupiter: 1 } }, next: 'd2' },
        ],
      },
      d: { speaker: 'freeport', text: '"약속했다. 종은 약속을 기억해." 그가 얼음 노래 한 소절을 흥얼거리며 사라진다.' },
      d2: { speaker: 'freeport', text: '"꿈은 원래 밀수품이야. 세관에 걸리지 않게 크게 꿔야지." 그가 어깨를 으쓱한다.' },
    },
  }),
  D('npc_freeport_2', '까마귀 둥지의 얼음꽃', 'uvceti_crow', 30, {
    cond: { notHero: 'freeport', flag: 'met_freeport' }, start: 'a',
    nodes: {
      a: { text: '까마귀 둥지 정박장. 밀수선 "얼음꽃"이 연합 순찰선에 쫓겨 들어온다. 선체에 구멍이 셋. 바루 한이 해치에서 기침을 하며 기어 나온다.', next: 'b' },
      b: { speaker: 'freeport', text: '"하하… 또 당신이네. 순찰선이 정박장 밖에서 기다리고 있어. 화물은 칼리스토 아이들 약이야. 진짜로."', next: 'c' },
      c: {
        speaker: 'freeport',
        text: '정박장 밖에서 연합 순찰선의 탐조등이 번쩍인다.',
        choices: [
          { text: '여명호로 순찰선의 시선을 끌어 준다.', effect: { set: ['helped_freeport'], rep: { jupiter: 3, earth: -2 }, fame: 2 }, next: 'd' },
          { text: '약 상자를 대신 실어 칼리스토까지 운반해 준다. (운임 150 크레딧)', effect: { set: ['helped_freeport'], rep: { jupiter: 2 }, res: { credits: 150 } }, next: 'd' },
          { text: '모른 척한다.', next: 'd2' },
        ],
      },
      d: { speaker: 'freeport', text: '"빚졌다. 자유항 사람은 빚을 장부에 안 적어. 종에 적지." 그가 당신 배 쪽으로 손가락 두 개를 들어 경례한다.' },
      d2: { text: '바루는 어깨를 으쓱하고 다시 얼음꽃으로 기어 들어간다. 잠시 후 정박장 밖에서 추격전이 시작되는 소리가 들린다.' },
    },
  }),

  // 윤새벽이 아닌 주인공을 위한 서윤의 합류
  D('hero_seoyun', '부두의 항해사', 'luna', 54, {
    cond: { notHero: 'voyager', notHired: 'seoyun', flag: 'prologue' }, once: false, start: 'a',
    nodes: {
      a: { speaker: 'seoyun', text: '부두 난간에 짧은 머리의 여자가 기대어 있다. "⟪여명호. 강도현 함장의 배죠?|함장님이시죠?⟫ 멀리 가는 배를 찾고 있었어요. 항해사가 필요하지 않나요? 급료는 적게 받을게요. 대신 묻지 않았으면 하는 게 몇 가지 있어요."',
        choices: [
          { text: '"좋아요. 묻지 않을게요. 환영해요."', effect: { recruit: 'seoyun', affinity: { seoyun: 2 }, log: '루나 부두에서 항해사 한서윤이 합류했다.' }, next: 'b' },
          { text: '"지금은 자리가 없어요."' },
        ],
      },
      b: { speaker: 'seoyun', text: '"한서윤이에요. 별은 제가 읽을게요, 함장."' },
    },
  }),
];

export const HERO_SCENES: Scene[] = [...EMPIRE, ...UNION, ...ANDROID, ...NOMAD, ...FREEPORT, ...ENCOUNTERS];
