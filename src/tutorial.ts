/**
 * Hands-on tutorial: instead of a page of rules, the ship's guide points at one real button at a time
 * and moves on when the captain actually uses it (fill up at the supply desk, take a contract, open 미션,
 * leave for the chart, pick a star, jump, survey…).
 *
 * It never blocks play: the highlight ring lets taps through, the bubble can skip a step or turn the
 * tutorial off, and doing a later step early counts too. Progress lives in the save's flags:
 * `tut` (running), `tut:<step>` (step done or skipped). The menu can start it again.
 */
import type { GameState } from './types';

/** Things the captain did that a step can wait for. main.ts reports them with `tutorial.did()`. */
export type TutEvent =
  | 'supply' | 'contract' | 'trade' | 'mission' | 'crew' | 'undock'
  | 'system' | 'pick' | 'jump' | 'survey' | 'journal';

export interface TutContext {
  state: () => GameState;
  inGame: () => boolean;
  /** 'station' while the station screen shows, else 'map'. */
  view: () => 'map' | 'station';
  /** The ship sits at a station (the station screen can be opened). */
  docked: () => boolean;
  save: () => void;
}

interface Step {
  id: string;
  title: string;
  /** What the guide says. */
  text: (s: GameState) => string;
  /** Element to point at, or null for a bubble in the middle of the screen. */
  target: (open: (sel: string) => boolean) => string | null;
  /** The screen the step happens on. On the other one the guide first points the way there. */
  on?: 'station' | 'map';
  /** Done by this action. Steps without one wait for the bubble's button. */
  by?: TutEvent;
  /** Worth showing now? When not (already full, no board here…) the step is passed over. */
  useful?: (s: GameState, c: TutContext) => boolean;
  /** Label of the bubble's main button for steps finished by reading. */
  ok?: string;
}

const STEPS: Step[] = [
  {
    id: 'hello', title: '출항 준비',
    text: () => '선장님, 출항 전에 배와 정거장을 같이 한 바퀴 둘러봐요. 제가 빛나는 테두리로 가리키는 곳을 직접 눌러 보면 됩니다. 언제든 이 단계를 넘기거나 튜토리얼을 끌 수 있어요.',
    target: () => null, ok: '시작하기',
  },
  {
    id: 'supply', title: '보급소', on: 'station', by: 'supply',
    text: () => '보급소예요. 도약할 때마다 연료가, 하루가 지날 때마다 식량이 줄어요. 연료나 식량을 한 번 채워 보세요. 보급 한 번에 1시간이 흘러요.',
    target: () => '#st-supply [data-fuel]:not([disabled]), #st-supply [data-food]:not([disabled])',
    useful: () => !!document.querySelector('#st-supply [data-fuel]:not([disabled]), #st-supply [data-food]:not([disabled])'),
  },
  {
    id: 'contract', title: '의뢰 게시판', on: 'station', by: 'contract',
    text: () => '의뢰 게시판이에요. 보수와 기한, 실을 화물 칸을 보고 하나 맡아 보세요. 맡은 의뢰는 위쪽 「미션」에 모이고, 거기서 목적지까지 항로를 잡을 수 있어요.',
    target: () => '#st-contracts .contract',
    useful: (s) => !s.contracts.length && !!document.querySelector('#st-contracts [data-accept]'),
  },
  {
    id: 'trade', title: '교역소', on: 'station', by: 'trade',
    text: () => '교역소예요. 「특산」은 여기서 싸게 나는 물건, 「수요」는 비싸게 사 주는 물건이에요. 한 칸만 사 보세요. 싸게 사서 수요가 있는 정거장에 팔면 차익이 남아요.',
    target: () => '#st-market tbody tr:has([data-buy]:not([disabled]))',
    useful: () => !!document.querySelector('#st-market [data-buy]:not([disabled]), #st-market [data-sell]:not([disabled])'),
  },
  {
    id: 'mission', title: '미션', by: 'mission',
    text: () => '위쪽 「미션」 단추를 눌러 보세요. 주인공의 길, 맡은 의뢰, 항해 목표가 한곳에 모여 있어요. 목표 옆 「항로」를 누르면 그 별까지 길을 잡아 줘요.',
    target: () => '#btn-mission',
  },
  {
    id: 'crew', title: '함대', by: 'crew',
    text: () => '「함대」에서는 함께 탄 동료와 호위함을 봐요. 카드에 「대화」가 뜨면 이야기를 나눠 보세요. 유대가 깊어지면 동료의 능력이 커져요.',
    target: () => '#btn-crew',
  },
  {
    id: 'undock', title: '항성도로', on: 'station', by: 'undock',
    text: () => '정거장 일은 이 정도면 충분해요. 정거장 그림 왼쪽 위 「항성도로」를 눌러 별지도로 나가 볼까요? 정박해 있는 동안은 별지도의 같은 자리에 있는 「정거장으로」 단추로 언제든 돌아올 수 있어요.',
    target: () => '#btn-undock',
  },
  {
    id: 'system', title: '현재 항성계', on: 'map', by: 'system',
    text: () => '별지도예요. 왼쪽 「현재 항성계」를 눌러 보세요. 이 별의 행성과 천체가 나오고, 거기서 천체로 이동하거나 탐사하거나 연료를 채집해요.',
    target: () => '#btn-sys',
  },
  {
    id: 'pick', title: '도약 목적지', on: 'map', by: 'pick',
    text: () => '이번엔 「도약 목적지」를 열고 별 하나를 골라 보세요. 지금 엔진으로 닿는 별이 가까운 순서로 나와요. 별지도에서 별을 바로 눌러도 돼요.',
    target: (open) => (open('#dest') ? '#dest' : '#btn-dest'),
  },
  {
    id: 'jump', title: '도약', on: 'map', by: 'jump',
    text: () => '도약 카드예요. 거리, 걸리는 날, 드는 연료와 식량이 보여요. 「도약 ▶」을 눌러 출발해요! 닿지 않는 별이면 「경유 항로」를 따라가거나 다른 별을 골라요.',
    target: (open) => (open('#jumpbar') ? '#jumpbar' : open('#dest') ? '#dest' : '#btn-dest'),
  },
  {
    id: 'survey', title: '탐사', on: 'map', by: 'survey',
    text: () => '새 별에 도착했어요. 「현재 항성계」를 열고 아직 아무도 기록하지 않은 천체를 「탐사」해 보세요. 모은 자료는 학회가 있는 정거장에 팔 수 있어요.',
    target: (open) => (open('#system') ? '#system [data-survey]' : '#btn-sys'),
    useful: () => !!document.querySelector('#system [data-survey]'),
  },
  {
    id: 'journal', title: '항해일지', by: 'journal',
    text: () => '「항해일지」에는 지나온 일, 동료에게 들은 별 이야기, 세계관 기록, 천체 도감, 동료 명부가 쌓여요. 한번 열어 보세요.',
    target: () => '#btn-journal',
  },
  {
    id: 'bye', title: '좋은 항해 되세요',
    text: () => '마지막으로, 화면 맨 아래 「게임 팁」은 지금 상황에 맞는 요령을 한 줄씩 알려 줘요. 저장·불러오기, 플레이 방법, 이 튜토리얼 다시 하기는 「메뉴」에 있어요. 이제 별들은 선장님 거예요!',
    target: () => '#tips', ok: '튜토리얼 마치기',
  },
];

/** Where the guide points when the step's screen is not the one showing. */
const WAY = {
  station: { sel: '#btn-dock-back', text: '이건 정거장에서 해요. 왼쪽 위 「정거장으로」를 눌러 돌아가요.' },
  map: { sel: '#btn-undock', text: '이건 별지도에서 해요. 왼쪽 위 「항성도로」를 눌러 나가요.' },
};

const visible = (el: Element | null): el is HTMLElement => {
  if (!el) return false;
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0;
};
const isOpen = (sel: string) => visible(document.querySelector(sel));

export function createTutorial(ctx: TutContext) {
  const ring = document.createElement('div');
  ring.className = 'coach-ring';
  ring.hidden = true;
  const bubble = document.createElement('div');
  bubble.className = 'coach';
  bubble.setAttribute('role', 'status');
  bubble.hidden = true;
  document.body.append(ring, bubble);

  let shownKey = '';
  let scrolledFor = '';
  let raf = 0;

  const flags = () => ctx.state().flags;
  const running = () => ctx.inGame() && flags().includes('tut');
  const isDone = (id: string) => flags().includes(`tut:${id}`);
  const mark = (id: string) => {
    if (!isDone(id)) flags().push(`tut:${id}`);
  };

  /** The first step not done yet; steps that make no sense right now are passed over for good. */
  function current(): Step | null {
    const s = ctx.state();
    for (const st of STEPS) {
      if (isDone(st.id)) continue;
      const here = !st.on || st.on === ctx.view();
      // a station step with no station to go back to, or a step with nothing to do: pass it over
      if (st.on === 'station' && !here && !ctx.docked()) { mark(st.id); continue; }
      if (here && st.useful && !st.useful(s, ctx)) { mark(st.id); continue; }
      if (st.id === 'undock' && ctx.view() === 'map') { mark(st.id); continue; }
      return st;
    }
    return null;
  }

  function finish() {
    const f = flags();
    const i = f.indexOf('tut');
    if (i >= 0) f.splice(i, 1);
    ctx.save();
    hide();
  }

  function hide() {
    ring.hidden = true;
    bubble.hidden = true;
    shownKey = '';
    cancelAnimationFrame(raf);
    raf = 0;
  }

  /** Blocked by a story scene, a sheet, a battle or the title screen: step aside until it closes. */
  const covered = () => ['#dialogue', '#modal', '#title'].some((s) => !(document.querySelector(s) as HTMLElement | null)?.hidden) || !!document.querySelector('.battle');

  function place() {
    raf = 0;
    if (!running()) return hide();
    const st = current();
    if (!st) {
      finish();
      return;
    }
    if (covered()) {
      ring.hidden = true;
      bubble.hidden = true;
      raf = requestAnimationFrame(place);
      return;
    }
    const away = st.on && st.on !== ctx.view() ? WAY[st.on] : null;
    const sel = away ? away.sel : st.target(isOpen);
    const el = sel ? document.querySelector(sel) : null;
    const key = `${st.id}|${away ? 'away' : ''}`;
    if (key !== shownKey) {
      shownKey = key;
      const n = STEPS.indexOf(st);
      const last = n === STEPS.length - 1;
      bubble.innerHTML = `<div class="coach-head"><i class="coach-sigil" aria-hidden="true"></i><b>항해 길잡이</b><span>${esc(st.title)} · ${n + 1}/${STEPS.length}</span></div>
        <p>${esc(away ? `${away.text}` : st.text(ctx.state()))}</p>
        <div class="coach-btns">
          ${st.by ? '<button class="ghost" data-coach="skip">이 단계 넘기기</button>' : ''}
          ${!last ? '<button class="ghost" data-coach="off">튜토리얼 끄기</button>' : ''}
          ${st.by ? '' : `<button class="primary" data-coach="ok">${esc(st.ok ?? '다음')}</button>`}
        </div>`;
      bubble.querySelector<HTMLButtonElement>('[data-coach="skip"]')?.addEventListener('click', () => advance(st.id));
      bubble.querySelector<HTMLButtonElement>('[data-coach="ok"]')?.addEventListener('click', () => advance(st.id));
      bubble.querySelector<HTMLButtonElement>('[data-coach="off"]')?.addEventListener('click', finish);
    }
    // a drop-down from the top bar (미션, 함대) is open over the step's target: wait until it closes
    const pop = document.querySelector('.mission-pop:not([hidden])');
    if (pop && el && !pop.contains(el) && !el.closest('.topbar')) {
      ring.hidden = true;
      bubble.hidden = true;
      raf = requestAnimationFrame(place);
      return;
    }
    const target = visible(el) ? el : null;
    if (target && scrolledFor !== key) {
      scrolledFor = key;
      target.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
    ring.hidden = !target;
    bubble.hidden = false;
    const vw = window.innerWidth, vh = window.innerHeight;
    const bw = Math.min(360, vw - 16);
    bubble.style.width = `${bw}px`;
    const bh = bubble.offsetHeight;
    if (!target) {
      bubble.classList.remove('below', 'above');
      bubble.style.left = `${(vw - bw) / 2}px`;
      bubble.style.top = `${Math.max(8, (vh - bh) / 2)}px`;
    } else {
      const r = target.getBoundingClientRect();
      const pad = 4;
      ring.style.left = `${r.left - pad}px`;
      ring.style.top = `${r.top - pad}px`;
      ring.style.width = `${r.width + pad * 2}px`;
      ring.style.height = `${r.height + pad * 2}px`;
      const gap = 12;
      // big targets (a whole station card, the jump card) leave little room: sit over their lower edge then
      let top: number;
      let side: 'below' | 'above' | '';
      let left = Math.min(Math.max(8, r.left + r.width / 2 - bw / 2), vw - bw - 8);
      const besideTop = Math.min(Math.max(8, r.top), vh - bh - 8);
      if (r.bottom + gap + bh <= vh - 8) { top = r.bottom + gap; side = 'below'; }
      else if (r.top - gap - bh >= 8) { top = r.top - gap - bh; side = 'above'; }
      // tall targets (the destination list, a station card on a wide screen): sit beside them
      else if (r.right + gap + bw <= vw - 8) { top = besideTop; left = r.right + gap; side = ''; }
      else if (r.left - gap - bw >= 8) { top = besideTop; left = r.left - gap - bw; side = ''; }
      else { top = Math.max(8, vh - bh - 8); side = ''; }
      bubble.style.left = `${left}px`;
      bubble.style.top = `${top}px`;
      bubble.classList.toggle('below', side === 'below');
      bubble.classList.toggle('above', side === 'above');
    }
    // keep following the target as panels scroll, open and resize
    raf = requestAnimationFrame(place);
  }

  function advance(id: string) {
    mark(id);
    ctx.save();
    sync();
  }

  function sync() {
    if (!running()) return hide();
    if (!raf) raf = requestAnimationFrame(place);
  }

  return {
    /** The captain did something: it finishes the step that asked for it, and counts if done early. */
    did(ev: TutEvent) {
      if (!running()) return;
      const st = STEPS.find((x) => x.by === ev);
      if (!st || isDone(st.id)) return;
      mark(st.id);
      ctx.save();
      sync();
    },
    /** Re-check after the screen changed. */
    sync,
    /** Begin (or begin again) from the first step. */
    start() {
      const s = ctx.state();
      s.flags = s.flags.filter((f) => f !== 'tut' && !f.startsWith('tut:'));
      s.flags.push('tut');
      ctx.save();
      shownKey = '';
      scrolledFor = '';
      sync();
    },
    stop: finish,
    hide,
  };
}

function esc(t: string) {
  return t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
}
