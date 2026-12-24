// The battle screen: draws the grid, takes the player's orders and animates what the engine reports.
import type { GameState } from '../types';
import { shipText } from '../data/ships';
import {
  type Battle, type Ev, type Unit, aiAct, alive, attack, autoBattle, canEscape, dist, endAllyPhase, escape, foesInRange, forecast,
  clearShot, dangerTiles, isCover, moveRange, movOf, objectiveText, shoves, skillTargets, specialOf, step, tile, undoMove, unitAt, useSkill, wait,
} from './engine';
import { buzz, play as sfx, setSfx, sfxOn } from '../sfx';
import { type Outcome, settleBattle, startBattle } from './outcome';
import { CLASSES, MACHINES, MAX_LEVEL, SKILLS, SPECIALS, type SkillId, XP_PER_LEVEL } from './units';
import { paintBoard } from './paint';
import { tokenFace } from './icons';

export interface BattleOpts {
  /** Name shown for the boss unit (bounty targets have names). */
  bossName?: string;
  rnd?: () => number;
}

/** Opens the battle screen and resolves once the player closes the result card. */
export function runBattle(S: GameState, id: string, opts: BattleOpts = {}): Promise<Outcome> {
  return new Promise((resolve) => {
    new BattleScreen(S, id, opts, resolve);
  });
}

const esc = (t: string) => shipText(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const key = (x: number, y: number) => `${x},${y}`;

type Mode = 'idle' | 'menu' | 'target' | 'busy' | 'over';
type TargetKind = 'attack' | SkillId;
interface Target { x: number; y: number; unit?: Unit }

const TILE_INFO: Record<string, string> = {
  c: '엄폐물 · 이 칸에 선 유닛은 멀리서 쏜 공격에 명중 -20, 피해 -25%. 바로 옆에서 치는 공격은 막지 못한다',
  h: '위험 지대 · 자기 차례가 시작될 때 4 피해, 밀려 들어와도 4 피해 (비행 유닛은 무시)',
  v: '열린 우주 · 날 수 있는 유닛만 지나간다. 밀려 떨어지면 그대로 쓰러진다',
  x: '출구 · 이 칸에서 "탈출"할 수 있다',
  '#': '벽 · 지나갈 수 없고, 사선을 막는다. 벽 너머로는 쏠 수 없다',
};

const PLAN_TEXT: Record<string, string> = { ring: '빛의 고리', blast: '산탄 조준', boom: '자폭', order: '돌격 명령' };

class BattleScreen {
  private b: Battle;
  private root: HTMLDivElement;
  private bg = '';
  private T = 56;
  private mode: Mode = 'idle';
  private sel: Unit | null = null;
  private range = new Map<string, { x: number; y: number; path: [number, number][] }>();
  private targets: Target[] = [];
  private tkind: TargetKind = 'attack';
  private focus: Target | null = null;
  private hover: [number, number] | null = null;
  private pinned: number | null = null; // enemy whose threat range stays shown
  private danger = false;
  private fast = localStorage.getItem('aose-bt-fast') === '1';
  private tokens = new Map<number, HTMLDivElement>();
  private shownHp = new Map<number, number>();
  private lines: string[] = [];
  private shown = { turn: 1, side: 'ally' as 'ally' | 'enemy' }; // phase as animated so far
  private board!: HTMLDivElement;
  private onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      this.cancel();
    }
  };
  private onResize = () => this.layout();

  constructor(private S: GameState, id: string, opts: BattleOpts, private done: (o: Outcome) => void) {
    this.b = startBattle(S, id, opts.rnd ?? Math.random);
    if (opts.bossName) {
      const boss = this.b.units.find((u) => u.boss);
      if (boss) boss.name = opts.bossName;
    }
    (window as unknown as { __aoseBattle?: Battle }).__aoseBattle = this.b; // for automated play-testing
    this.root = document.createElement('div');
    this.root.className = 'battle';
    document.body.appendChild(this.root);
    // paint after the overlay is on screen so the click feels immediate
    this.root.innerHTML = '<div class="bt-loading">전투 준비 중…</div>';
    requestAnimationFrame(() => setTimeout(() => {
      this.bg = paintBoard(this.b.map.rows, this.b.map.theme, 96).toDataURL('image/jpeg', 0.88);
      this.root.style.setProperty('--bt-bg', `url(${this.bg})`);
      this.intro();
    }, 0));
  }

  // ───────────────────────────── intro & result

  /** Token picture: the captain wears the face of the protagonist being played. */
  private face(cls: string): string {
    return tokenFace(cls === 'captain' ? this.S.hero : CLASSES[cls as keyof typeof CLASSES].face);
  }

  private roster(side: 'ally' | 'enemy') {
    return this.b.units.filter((u) => u.side === side).map((u) => `<li class="${side}${u.boss ? ' boss' : ''}">
      <span class="bt-mini">${this.face(u.cls)}</span>
      <b>${esc(u.name)}</b><small>Lv ${u.lv} · ${esc(CLASSES[u.cls].role)}</small></li>`).join('');
  }

  private intro() {
    const s = this.b.spec;
    this.root.innerHTML = `<div class="bt-intro"><div class="bt-intro-card">
      <p class="kicker">전투 · ${esc(this.b.map.name)}</p>
      <h2>${esc(s.title)}</h2>
      <p>${esc(s.intro)}</p>
      <p class="bt-obj">${esc(objectiveText(this.b))}</p>
      <div class="bt-sides"><div><h3>${esc('여명호')}</h3><ul class="bt-roster">${this.roster('ally')}</ul></div>
        <div><h3>적</h3><ul class="bt-roster">${this.roster('enemy')}</ul></div></div>
      <div class="bt-intro-btns">
        <button class="primary" id="bt-go">직접 지휘하기</button>
        <button class="ghost" id="bt-quick">빠른 전투 (자동)</button>
      </div>
      <p class="hint">빠른 전투는 결과만 바로 계산한다. 직접 지휘하면 엄폐와 기술을 잘 써서 더 유리하게 싸울 수 있다.</p>
    </div></div>`;
    this.root.querySelector<HTMLButtonElement>('#bt-go')!.onclick = () => this.start();
    this.root.querySelector<HTMLButtonElement>('#bt-quick')!.onclick = () => {
      autoBattle(this.b);
      this.finish();
    };
    this.root.querySelector<HTMLButtonElement>('#bt-go')!.focus();
  }

  private finish() {
    if (this.mode === 'over') return;
    this.mode = 'over';
    const o = settleBattle(this.S, this.b);
    const r = this.b.result;
    const title = r === 'win' ? '승리' : r === 'retreat' ? '후퇴' : '패배';
    sfx(r === 'win' ? 'win' : 'lose');
    const line = r === 'win'
      ? '여명호 승무원들이 숨을 몰아쉬며 서로를 돌아본다. 모두 살아 있다.'
      : r === 'retreat'
        ? '더 버티면 누군가 죽는다. 함장의 신호에 모두 여명호로 물러난다.'
        : '전열이 무너졌다. 쓰러진 동료들을 끌어안고 간신히 몸을 피한다.';
    const notes = o.notes.filter((n) => !n.includes('레벨'));
    const growth = o.growth.map((g) => {
      const rec = this.S.lv[g.key];
      const pct = rec.lv >= MAX_LEVEL ? 100 : Math.round((rec.xp / XP_PER_LEVEL) * 100);
      return `<li><span class="bt-mini">${this.face(g.key)}</span>
        <div><b>${esc(g.name)}</b> <small>Lv ${g.lv} · 경험치 +${g.xp}</small><span class="bar xp"><i style="width:${pct}%"></i></span></div>
        ${g.up ? '<span class="bt-up">레벨 업!</span>' : ''}</li>`;
    }).join('');
    this.root.querySelector('.bt-intro')?.remove();
    const box = document.createElement('div');
    box.className = `bt-result ${r}`;
    box.innerHTML = `<div class="bt-result-card">
      <p class="kicker">${esc(this.b.spec.title)} · ${this.b.turn}턴</p>
      <h2>${title}</h2>
      <p>${esc(line)}</p>
      ${notes.length ? `<div class="notes">${notes.map((n) => `<span>${esc(n)}</span>`).join('')}</div>` : ''}
      <ul class="bt-growth">${growth}</ul>
      <button class="primary block" id="bt-close">계속</button>
    </div>`;
    this.root.appendChild(box);
    const btn = box.querySelector<HTMLButtonElement>('#bt-close')!;
    btn.focus();
    btn.onclick = () => {
      window.removeEventListener('keydown', this.onKey, true);
      window.removeEventListener('resize', this.onResize);
      this.root.remove();
      this.done(o);
    };
  }

  // ───────────────────────────── layout

  private start() {
    this.root.innerHTML = `
      <div class="bt-top">
        <div class="bt-title"><b>${esc(this.b.spec.title)}</b><small>${esc(objectiveText(this.b))}</small></div>
        <div class="bt-turn" id="bt-turn"></div>
        <div class="bt-actions">
          <button class="ghost" id="bt-danger" title="모든 적이 다음 차례에 닿을 수 있는 칸">위험 지역</button>
          <button class="ghost" id="bt-speed">빠르게</button>
          <button class="ghost" id="bt-sound" title="효과음 켜기/끄기">소리</button>
          <button class="ghost" id="bt-auto" title="남은 동료들을 자동으로 움직이고 턴을 마친다">자동 행동</button>
          <button class="primary" id="bt-end">턴 종료</button>
          <button class="danger" id="bt-retreat">후퇴</button>
        </div>
      </div>
      <div class="bt-main">
        <div class="bt-stage" id="bt-stage">
          <div class="bt-board" id="bt-board">
            <img class="bt-bg" src="${this.bg}" alt="" draggable="false">
            <div class="bt-hl"></div>
            <div class="bt-units"></div>
            <div class="bt-fx"></div>
            <div class="bt-menu" hidden></div>
            <div class="bt-banner" hidden></div>
          </div>
        </div>
        <aside class="bt-side">
          <div class="bt-card" id="bt-info"></div>
          <div class="bt-card" id="bt-fore" hidden></div>
          <div class="bt-card bt-log" id="bt-log"></div>
          <p class="bt-help">동료를 눌러 이동할 칸을 고르고, 행동을 정한다. 적을 바로 누르면 알맞은 칸으로 다가가 공격 예측을 보여 준다. 오른쪽 클릭이나 Esc는 되돌리기.<br>붉게 깜빡이는 칸은 적이 다음 차례에 터뜨릴 곳이다. 벽은 사선을 막고, 동료와 함께 붙어 치면 협공이 된다.</p>
        </aside>
      </div>`;
    this.board = this.root.querySelector<HTMLDivElement>('#bt-board')!;
    const $ = (s: string) => this.root.querySelector<HTMLButtonElement>(s)!;
    $('#bt-end').onclick = () => this.endTurn();
    $('#bt-auto').onclick = () => this.autoTurn();
    $('#bt-danger').onclick = () => {
      this.danger = !this.danger;
      $('#bt-danger').classList.toggle('on', this.danger);
      this.renderHl();
    };
    $('#bt-sound').classList.toggle('on', sfxOn());
    $('#bt-sound').onclick = () => {
      setSfx(!sfxOn());
      $('#bt-sound').classList.toggle('on', sfxOn());
    };
    $('#bt-speed').classList.toggle('on', this.fast);
    $('#bt-speed').onclick = () => {
      this.fast = !this.fast;
      localStorage.setItem('aose-bt-fast', this.fast ? '1' : '0');
      $('#bt-speed').classList.toggle('on', this.fast);
      this.board.style.setProperty('--spd', this.fast ? '0.05s' : '0.09s');
    };
    $('#bt-retreat').onclick = () => {
      const btn = $('#bt-retreat');
      if (this.mode === 'busy' || this.mode === 'over') return;
      if (!btn.dataset.confirm) {
        btn.dataset.confirm = '1';
        btn.textContent = '정말 후퇴? (패배로 처리)';
        setTimeout(() => {
          delete btn.dataset.confirm;
          btn.textContent = '후퇴';
        }, 4000);
        return;
      }
      this.b.result = 'retreat';
      this.finish();
    };
    this.board.style.setProperty('--spd', this.fast ? '0.05s' : '0.09s');
    this.board.addEventListener('mousemove', (e) => this.onMove(e));
    this.board.addEventListener('mouseleave', () => {
      this.hover = null;
      this.renderSide();
      this.renderHl();
    });
    this.board.addEventListener('click', (e) => void this.onClick(e));
    this.board.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      this.cancel();
    });
    const menu = this.board.querySelector<HTMLDivElement>('.bt-menu')!;
    menu.addEventListener('click', (e) => e.stopPropagation());
    menu.addEventListener('mousemove', (e) => e.stopPropagation());
    window.addEventListener('keydown', this.onKey, true);
    window.addEventListener('resize', this.onResize);
    this.layout();
    this.log(`${this.b.spec.title} 시작 · ${objectiveText(this.b)}`);
    this.renderAll();
    void this.banner(`턴 1 · 아군 차례`, 'ally');
  }

  private layout() {
    const stage = this.root.querySelector<HTMLDivElement>('#bt-stage');
    if (!stage) return;
    const { w, h } = this.b;
    const W = stage.clientWidth - 16, H = stage.clientHeight - 16;
    this.T = Math.max(28, Math.floor(Math.min(W / w, H / h, 80)));
    this.board.style.setProperty('--T', `${this.T}px`);
    this.board.style.width = `${w * this.T}px`;
    this.board.style.height = `${h * this.T}px`;
  }

  // ───────────────────────────── rendering

  private renderAll() {
    this.syncUnits();
    this.renderHl();
    this.renderSide();
    this.renderTop();
  }

  private renderTop() {
    const left = alive(this.b).filter((u) => this.canAct(u)).length;
    const el = this.root.querySelector('#bt-turn');
    if (el) el.innerHTML = `<b>턴 ${this.shown.turn}</b> · ${this.shown.side === 'ally' ? `아군 차례 <small>행동 남은 동료 ${left}</small>` : '<span class="foe">적 차례</span>'}`;
    const busy = this.mode === 'busy' || this.mode === 'over';
    for (const id of ['#bt-end', '#bt-auto', '#bt-retreat']) {
      const b = this.root.querySelector<HTMLButtonElement>(id);
      if (b) b.disabled = busy;
    }
  }

  private token(u: Unit): HTMLDivElement {
    let el = this.tokens.get(u.uid);
    if (!el) {
      el = document.createElement('div');
      el.className = `bt-unit ${u.side}`;
      el.innerHTML = `<div class="bt-face">${this.face(u.cls)}</div><span class="bt-lv"></span><span class="bt-st"></span><div class="bt-hp"><b></b><i></i></div>`;
      this.board.querySelector('.bt-units')!.appendChild(el);
      this.tokens.set(u.uid, el);
      this.place(el, u.x, u.y);
    }
    return el;
  }

  private place(el: HTMLElement, x: number, y: number) {
    el.style.setProperty('--x', String(x));
    el.style.setProperty('--y', String(y));
  }

  private setHp(u: Unit, hp: number) {
    this.shownHp.set(u.uid, hp);
    const el = this.tokens.get(u.uid);
    if (!el) return;
    const pct = Math.max(0, Math.min(100, (hp / u.s.hp) * 100));
    const bar = el.querySelector<HTMLElement>('.bt-hp i')!;
    bar.style.width = `${pct}%`;
    el.querySelector<HTMLElement>('.bt-hp b')!.style.width = `${pct}%`;
    bar.classList.toggle('low', pct <= 34);
  }

  /** Brings every token in line with the true battle state. */
  private syncUnits() {
    for (const u of this.b.units) {
      const gone = u.hp <= 0 || !!u.escaped;
      const el = this.tokens.get(u.uid);
      if (gone) {
        if (el && !el.classList.contains('gone')) {
          el.classList.add('gone');
          setTimeout(() => el.remove(), 500);
        }
        continue;
      }
      const t = this.token(u);
      this.place(t, u.x, u.y);
      this.setHp(u, u.hp);
      t.querySelector('.bt-lv')!.textContent = String(u.lv);
      t.classList.toggle('boss', !!u.boss);
      t.classList.toggle('done', u.side === 'ally' && this.b.phase === 'ally' && u.acted && u.cls !== 'turret');
      t.classList.toggle('sel', this.sel === u);
      const st: string[] = [];
      if (u.stun) st.push('<i class="stun" title="감전">⚡</i>');
      if (u.mark) st.push('<i class="mark" title="약점 노출">◎</i>');
      if (u.boss) st.push('<i class="crown" title="두목">♛</i>');
      if (u.plan) st.push(`<i class="plan" title="${PLAN_TEXT[u.plan.kind]} 준비 중">!</i>`);
      if (u.watch) st.push('<i class="watch" title="경계 사격 대기">⌖</i>');
      if (u.rage) st.push('<i class="rage" title="돌격 명령 · 공격 +3, 이동 +1">▲</i>');
      t.classList.toggle('planning', !!u.plan);
      t.querySelector('.bt-st')!.innerHTML = st.join('');
    }
  }

  /** Tiles a unit could move to and strike next turn, ignoring whether it already moved. */
  private reach(u: Unit): { move: Set<string>; hit: Set<string> } {
    const saved = [u.moved, u.acted];
    u.moved = false;
    u.acted = false;
    const r = moveRange(this.b, u);
    [u.moved, u.acted] = saved;
    const move = new Set(r.keys());
    const hit = new Set<string>();
    if (u.s.rmax > 0) {
      for (const m of r.values()) {
        for (let dy = -u.s.rmax; dy <= u.s.rmax; dy++) {
          for (let dx = -u.s.rmax; dx <= u.s.rmax; dx++) {
            const d = Math.abs(dx) + Math.abs(dy);
            const x = m.x + dx, y = m.y + dy;
            if (d < u.s.rmin || d > u.s.rmax || tile(this.b, x, y) === '#') continue;
            if (move.has(key(x, y)) || hit.has(key(x, y))) continue;
            if (d === 1 || clearShot(this.b, m.x, m.y, x, y)) hit.add(key(x, y));
          }
        }
      }
    }
    return { move, hit };
  }

  private renderHl() {
    const layer = this.board?.querySelector('.bt-hl');
    if (!layer) return;
    const cls = new Map<string, Set<string>>();
    const add = (k: string, c: string) => (cls.get(k) ?? cls.set(k, new Set()).get(k)!).add(c);
    if (this.danger) {
      for (const e of alive(this.b).filter((u) => u.side === 'enemy')) {
        const r = this.reach(e);
        for (const k of [...r.move, ...r.hit]) add(k, 'danger');
      }
    }
    for (const [k, by] of dangerTiles(this.b)) add(k, `plan plan-${by.plan!.kind}${by.side === 'ally' ? ' plan-own' : ''}`);
    const hu = this.hover ? unitAt(this.b, ...this.hover) : undefined;
    const threat = this.mode !== 'target' && hu?.side === 'enemy' ? hu : this.pinned ? alive(this.b).find((u) => u.uid === this.pinned) : undefined;
    if (threat) {
      const r = this.reach(threat);
      for (const k of r.move) add(k, 'threat-move');
      for (const k of r.hit) add(k, 'threat-hit');
    }
    if (this.sel && this.mode === 'idle') {
      const r = this.reach(this.sel);
      for (const k of r.hit) add(k, 'reach');
      for (const k of this.range.keys()) add(k, 'move');
    }
    if (this.mode === 'target') {
      const c = this.tkind === 'attack' || this.tkind === 'snipe' || this.tkind === 'charge' || this.tkind === 'jam' ? 'tgt-foe' : this.tkind === 'turret' ? 'tgt-tile' : 'tgt-ally';
      for (const t of this.targets) add(key(t.x, t.y), c);
      if (this.focus) add(key(this.focus.x, this.focus.y), 'focus');
    }
    if (this.sel) add(key(this.sel.x, this.sel.y), 'sel');
    if (this.hover && this.mode !== 'busy') add(key(...this.hover), 'cursor');
    layer.innerHTML = [...cls].map(([k, set]) => {
      const [x, y] = k.split(',');
      return `<div class="bt-tile ${[...set].join(' ')}" style="--x:${x};--y:${y}"></div>`;
    }).join('');
  }

  private unitCard(u: Unit): string {
    const c = CLASSES[u.cls];
    const hp = this.shownHp.get(u.uid) ?? u.hp;
    const cover = isCover(this.b, u.x, u.y);
    const sk = c.skill ? SKILLS[c.skill] : undefined;
    const status: string[] = [];
    if (cover) status.push('<span class="tag ok">엄폐 중 · 원거리 명중 -20, 피해 -25%</span>');
    if (u.plan) status.push(`<span class="tag bad">다음 차례 ${PLAN_TEXT[u.plan.kind]} · 붉은 칸</span>`);
    if (u.watch) status.push('<span class="tag warn">경계 사격 · 사거리 안에 들어오면 먼저 쏜다</span>');
    if (u.rage) status.push('<span class="tag warn">돌격 명령 · 공격 +3, 이동 +1</span>');
    if (c.heavy) status.push('<span class="tag">육중함 · 밀리지 않는다</span>');
    if (u.stun) status.push(`<span class="tag warn">감전 ${u.stun}차례</span>`);
    if (u.mark) status.push('<span class="tag story">약점 노출 · 받는 피해 1.5배</span>');
    if (u.guard) status.push(`<span class="tag ok">방벽 · 방어 +${u.guard}</span>`);
    if (tile(this.b, u.x, u.y) === 'h' && !c.flying) status.push('<span class="tag warn">위험 지대</span>');
    if (c.flying) status.push('<span class="tag">비행</span>');
    if (u.side === 'enemy' && c.ai === 'guard' && !u.alerted) status.push('<span class="tag">경계 중 · 가까이 가면 움직인다</span>');
    return `<div class="bt-info-head ${u.side}">
        <span class="bt-mini">${this.face(u.cls)}</span>
        <div><b>${esc(u.name)}</b><small>Lv ${u.lv} · ${esc(c.role)}</small></div>
      </div>
      <div class="bt-hpline"><span>체력 ${hp}/${u.s.hp}</span><span class="bar hull${hp / u.s.hp <= 0.34 ? ' low' : ''}"><i style="width:${(hp / u.s.hp) * 100}%"></i></span></div>
      <div class="bt-stats">
        <span>공격 <b>${u.s.atk}${u.rage ? '+3' : ''}</b></span><span>방어 <b>${u.s.def}${u.guard ? `+${u.guard}` : ''}</b></span><span>이동 <b>${movOf(u)}</b></span>
        <span>사거리 <b>${u.s.rmax ? (u.s.rmin === u.s.rmax ? u.s.rmax : `${u.s.rmin}~${u.s.rmax}`) : '-'}</b></span><span>명중 <b>${u.s.acc}</b></span><span>회피 <b>${u.s.eva}</b></span>
      </div>
      ${sk ? `<p class="bt-skill"><b>${sk.name}</b>${u.cd ? ` <small>(${u.cd}턴 뒤 사용 가능)</small>` : u.side === 'ally' ? ' <small>(사용 가능)</small>' : ''}<br><small>${esc(sk.desc)}</small></p>` : ''}
      ${this.specialLine(u)}
      ${u.key === 'elias' ? '<p class="bt-skill"><small>분석 사격: 맞힌 적은 약점이 드러나 다음 공격에 1.5배 피해, 명중 +15.</small></p>' : ''}
      ${u.key === 'seoyun' ? '<p class="bt-skill"><small>정밀 조준: 치명타 확률 10%.</small></p>' : ''}
      ${status.length ? `<div class="bt-status">${status.join(' ')}</div>` : ''}`;
  }

  private specialLine(u: Unit): string {
    const sp = specialOf(u);
    const lines: string[] = [];
    if (sp && sp !== 'shove') lines.push(`<b>${SPECIALS[sp].name}</b><br><small>${esc(SPECIALS[sp].desc)}</small>`);
    if (shoves(u)) lines.push(`<b>${SPECIALS.shove.name}</b><br><small>${esc(SPECIALS.shove.desc)}</small>`);
    return lines.map((l) => `<p class="bt-skill sp">${l}</p>`).join('');
  }

  /** Why the numbers are what they are: flank, cover, ambush, and where a shove lands. */
  private forecastTags(a: Unit, d: Unit, f: { flank: boolean; cover: boolean; push: boolean; alone: boolean }): string {
    const tags: string[] = [];
    if (f.flank) tags.push('<span class="tag ok">협공 · 명중 +15, 피해 ×1.2</span>');
    if (f.cover) tags.push('<span class="tag warn">엄폐 · 명중 -20, 피해 -25%</span>');
    else if (dist(a, d) === 1 && isCover(this.b, d.x, d.y)) tags.push('<span class="tag ok">바로 옆이라 엄폐 무시</span>');
    if (f.alone) tags.push('<span class="tag ok">기습 · 외톨이에게 피해 ×1.5</span>');
    if (d.mark) tags.push('<span class="tag story">약점 노출 · 피해 ×1.5</span>');
    if (f.push) {
      const nx = d.x + Math.sign(d.x - a.x), ny = d.y + Math.sign(d.y - a.y);
      const t = tile(this.b, nx, ny);
      const fly = CLASSES[d.cls].flying;
      const what = t === '#' || unitAt(this.b, nx, ny) ? '부딪혀 3 피해 더'
        : t === 'v' && !fly ? '열린 우주로 떨어져 쓰러진다'
          : t === 'h' && !fly ? '위험 지대로 밀려 4 피해 더' : '한 칸 밀려나고 반격하지 못한다';
      tags.push(`<span class="tag ${t === 'v' && !fly ? 'story' : 'ok'}">밀치기 · ${what}</span>`);
    } else if (dist(a, d) === 1 && shoves(a) && CLASSES[d.cls].heavy) tags.push('<span class="tag">육중해서 밀리지 않는다</span>');
    if (d.plan) tags.push(`<span class="tag ok">쓰러뜨리면 ${PLAN_TEXT[d.plan.kind]}도 막는다</span>`);
    return tags.length ? `<div class="bt-status">${tags.join(' ')}</div>` : '';
  }

  private renderSide() {
    const info = this.root.querySelector<HTMLDivElement>('#bt-info');
    if (!info) return;
    const hu = this.hover ? unitAt(this.b, ...this.hover) : undefined;
    const u = hu ?? this.sel ?? undefined;
    if (u) info.innerHTML = this.unitCard(u);
    else if (this.hover && TILE_INFO[tile(this.b, ...this.hover)]) info.innerHTML = `<h3>지형</h3><p>${TILE_INFO[tile(this.b, ...this.hover)]}</p>`;
    else info.innerHTML = `<h3>${esc(this.b.map.name)}</h3><p>${esc(objectiveText(this.b))}</p><p class="hint">유닛 위에 마우스를 올리면 능력치가, 적 위에 올리면 그 적이 닿을 수 있는 칸이 보인다.</p>`;
    this.renderForecast();
    const log = this.root.querySelector<HTMLDivElement>('#bt-log');
    if (log) log.innerHTML = `<h3>전투 기록</h3><ol>${this.lines.slice(-7).map((l) => `<li>${esc(l)}</li>`).join('')}</ol>`;
  }

  private renderForecast() {
    const box = this.root.querySelector<HTMLDivElement>('#bt-fore');
    if (!box) return;
    if (this.mode !== 'target' || !this.sel) {
      box.hidden = true;
      return;
    }
    box.hidden = false;
    const a = this.sel;
    const t = this.focus;
    const title = this.tkind === 'attack' ? '공격' : SKILLS[this.tkind].name;
    if (!t) {
      box.innerHTML = `<h3>${title} · 대상 선택</h3><p class="hint">빛나는 칸을 누르세요. 오른쪽 클릭이나 Esc로 돌아갑니다.</p>`;
      return;
    }
    const d = t.unit;
    let body = '';
    if ((this.tkind === 'attack' || this.tkind === 'snipe' || this.tkind === 'charge') && d) {
      const f = forecast(this.b, a, d, a.x, a.y, this.tkind === 'attack' ? undefined : this.tkind);
      const after = Math.max(0, d.hp - f.atk.dmg);
      const back = f.counter && after > 0 ? f.counter : undefined;
      body = `<div class="bt-vs">
        <div class="ally"><span class="bt-mini">${this.face(a.cls)}</span><b>${esc(a.name)}</b>
          <p>피해 <b>${f.atk.dmg}</b></p><p>명중 <b>${f.atk.hit}%</b></p><p>치명 <b>${f.atk.crit}%</b></p>
          <p class="hpc">체력 ${a.hp}${back ? ` → ${Math.max(0, a.hp - back.dmg)}` : ''}</p></div>
        <div class="enemy"><span class="bt-mini">${this.face(d.cls)}</span><b>${esc(d.name)}</b>
          ${back ? `<p>반격 <b>${back.dmg}</b></p><p>명중 <b>${back.hit}%</b></p><p>치명 <b>${back.crit}%</b></p>` : `<p class="none">${after <= 0 ? '쓰러뜨릴 수 있다' : this.tkind === 'snipe' ? '저격엔 반격 못 함' : this.tkind === 'charge' ? '돌격엔 반격 못 함' : '반격할 수 없는 거리'}</p>`}
          <p class="hpc">체력 ${d.hp} → ${after}</p></div>
      </div>${this.forecastTags(a, d, f.atk)}`;
    } else if (this.tkind === 'aid' && d) {
      const heal = Math.min(d.s.hp - d.hp, 10 + a.lv * 2);
      body = `<p>${esc(d.name)}의 체력을 <b>${heal}</b> 회복한다. (${d.hp} → ${d.hp + heal})</p>`;
    } else if (this.tkind === 'jam' && d) {
      body = `<p>${esc(d.name)}을(를) 감전시킨다. ${MACHINES.includes(d.cls) ? '기계라서 <b>두 차례</b>' : '<b>한 차례</b>'} 동안 움직이지도, 반격하지도 못한다.</p>`;
    } else if (this.tkind === 'shield' && d) {
      body = `<p>${esc(d.name)}의 방어가 다음 차례까지 <b>+4</b> 오른다. (${d.s.def} → ${d.s.def + 4})</p>`;
    } else if (this.tkind === 'rally' && d) {
      body = `<p>${esc(d.name)}이(가) 이번 턴에 <b>한 번 더</b> 움직이고 행동한다.</p>`;
    } else if (this.tkind === 'turret') {
      body = '<p>이 칸에 자동 포탑을 세운다. 포탑은 움직이지 못하지만 매 턴 끝에 1~3칸 안의 적을 스스로 쏜다.</p>';
    }
    box.innerHTML = `<h3>${title} 예측</h3>${body}<button class="primary block" id="bt-confirm">${title} 실행</button>`;
    box.querySelector<HTMLButtonElement>('#bt-confirm')!.onclick = () => void this.execute(t);
  }

  private log(line: string) {
    this.lines.push(line);
    if (this.lines.length > 60) this.lines.shift();
  }

  // ───────────────────────────── input

  private tileAt(e: MouseEvent): [number, number] | null {
    const r = this.board.getBoundingClientRect();
    const x = Math.floor((e.clientX - r.left) / this.T);
    const y = Math.floor((e.clientY - r.top) / this.T);
    return x < 0 || y < 0 || x >= this.b.w || y >= this.b.h ? null : [x, y];
  }

  private onMove(e: MouseEvent) {
    const t = this.tileAt(e);
    if (t && this.hover && t[0] === this.hover[0] && t[1] === this.hover[1]) return;
    this.hover = t;
    if (this.mode === 'target' && t) {
      const f = this.targets.find((x) => x.x === t[0] && x.y === t[1]);
      if (f) this.focus = f;
    }
    this.renderSide();
    this.renderHl();
  }

  private canAct(u: Unit) {
    return u.side === 'ally' && u.hp > 0 && !u.escaped && !u.acted && u.cls !== 'turret' && this.b.phase === 'ally';
  }

  private async onClick(e: MouseEvent) {
    const t = this.tileAt(e);
    if (!t || this.mode === 'busy' || this.mode === 'over') return;
    const [x, y] = t;
    const u = unitAt(this.b, x, y);
    if (this.mode === 'target') {
      const f = this.targets.find((q) => q.x === x && q.y === y);
      if (f) return this.execute(f);
      return this.openMenu();
    }
    if (this.mode === 'menu') return;
    if (!this.sel) {
      if (u && this.canAct(u)) return this.select(u);
      if (u?.side === 'enemy') this.pinned = this.pinned === u.uid ? null : u.uid;
      else this.pinned = null;
      this.renderHl();
      return;
    }
    const sel = this.sel;
    if (u === sel) return this.openMenu();
    if (u && this.canAct(u)) return this.select(u);
    const spot = this.range.get(key(x, y));
    if (spot) {
      if (!(await this.walk(sel, x, y))) return;
      return this.openMenu();
    }
    if (u?.side === 'enemy') {
      const from = this.bestSpot(sel, u);
      if (from) {
        if ((from.x !== sel.x || from.y !== sel.y) && !(await this.walk(sel, from.x, from.y))) return;
        return this.enterTarget('attack', u);
      }
      this.pinned = u.uid;
    }
    this.deselect();
  }

  /** Where to stand to hit `foe` this turn: prefer staying put, cover, and a weak counterattack. */
  private bestSpot(u: Unit, foe: Unit) {
    let best: { x: number; y: number; score: number } | null = null;
    for (const m of this.range.values()) {
      const d = dist(m, foe);
      if (d < u.s.rmin || d > u.s.rmax || (d > 1 && !clearShot(this.b, m.x, m.y, foe.x, foe.y))) continue;
      const f = forecast(this.b, u, foe, m.x, m.y);
      const back = f.counter ? (f.counter.hit / 100) * f.counter.dmg : 0;
      const plan = dangerTiles(this.b).get(key(m.x, m.y));
      const score = (m.x === u.x && m.y === u.y ? 1.5 : 0) + (isCover(this.b, m.x, m.y) ? 3 : 0) - (tile(this.b, m.x, m.y) === 'h' ? 6 : 0)
        - (plan && plan.side !== u.side ? 8 : 0) + (f.atk.flank ? 2 : 0) + f.atk.dmg * (f.atk.hit / 100) * 0.3 - back - m.path.length * 0.1;
      if (!best || score > best.score) best = { x: m.x, y: m.y, score };
    }
    return best;
  }

  private select(u: Unit) {
    if (this.sel !== u) sfx('select');
    this.sel = u;
    this.mode = 'idle';
    this.pinned = null;
    this.range = moveRange(this.b, u);
    this.hideMenu();
    this.renderAll();
  }

  private deselect() {
    this.sel = null;
    this.mode = 'idle';
    this.range.clear();
    this.hideMenu();
    this.renderAll();
  }

  private cancel() {
    if (this.mode === 'busy' || this.mode === 'over') return;
    if (this.mode === 'target') return this.openMenu();
    if (this.mode === 'menu' && this.sel) {
      const u = this.sel;
      if (u.from) {
        undoMove(u);
        this.syncUnits();
        return this.select(u);
      }
      return this.deselect();
    }
    if (this.sel) return this.deselect();
    this.pinned = null;
    this.renderHl();
  }

  /** Moves the selected unit; false when watch fire stopped it (or ended the battle). */
  private async walk(u: Unit, x: number, y: number): Promise<boolean> {
    const evs = step(this.b, u, x, y);
    if (!evs.length) return false;
    this.mode = 'busy';
    this.renderTop();
    await this.play(evs);
    this.mode = 'idle';
    if (this.b.result) {
      this.finish();
      return false;
    }
    if (u.hp <= 0) {
      this.deselect();
      if (!alive(this.b).some((o) => this.canAct(o))) await this.endTurn();
      return false;
    }
    if (evs.length > 1) this.range = new Map(); // shot at mid-step: the move can't be taken back
    return true;
  }

  private hideMenu() {
    const m = this.board?.querySelector<HTMLDivElement>('.bt-menu');
    if (m) m.hidden = true;
  }

  private openMenu() {
    const u = this.sel;
    if (!u) return;
    this.mode = 'menu';
    this.targets = [];
    this.focus = null;
    const items: { label: string; sub?: string; on?: () => void; cls?: string }[] = [];
    const foes = foesInRange(this.b, u);
    items.push({ label: '공격', sub: foes.length ? `${foes.length}명` : '닿는 적 없음', on: foes.length ? () => this.enterTarget('attack') : undefined });
    const sk = CLASSES[u.cls].skill;
    if (sk) {
      const ts = skillTargets(this.b, u);
      items.push({ label: SKILLS[sk].name, sub: u.cd ? `${u.cd}턴 뒤` : ts.length ? '기술' : '대상 없음', on: ts.length ? () => this.enterTarget(sk) : undefined, cls: 'skill' });
    }
    if (canEscape(this.b, u)) items.push({ label: '탈출', sub: '출구', on: () => void this.doEscape(), cls: 'go' });
    items.push({ label: '대기', on: () => void this.doWait() });
    items.push({ label: '취소', sub: u.from ? '이동 되돌리기' : '', on: () => this.cancel(), cls: 'back' });
    const m = this.board.querySelector<HTMLDivElement>('.bt-menu')!;
    m.innerHTML = items.map((it, i) => `<button data-i="${i}" class="${it.cls ?? ''}" ${it.on ? '' : 'disabled'}>${it.label}${it.sub ? `<small>${it.sub}</small>` : ''}</button>`).join('');
    m.querySelectorAll<HTMLButtonElement>('button').forEach((b) => (b.onclick = () => items[Number(b.dataset.i)].on?.()));
    const right = (u.x + 1) * this.T + 150 < this.b.w * this.T;
    m.style.left = right ? `${(u.x + 1) * this.T + 6}px` : `${u.x * this.T - 156}px`;
    m.style.top = `${Math.max(0, Math.min(u.y * this.T - 10, this.b.h * this.T - items.length * 38 - 10))}px`;
    m.hidden = false;
    m.querySelector<HTMLButtonElement>('button:not([disabled])')?.focus();
    this.renderAll();
  }

  private enterTarget(kind: TargetKind, pre?: Unit) {
    const u = this.sel;
    if (!u) return;
    this.mode = 'target';
    this.tkind = kind;
    this.targets = kind === 'attack' ? foesInRange(this.b, u).map((t) => ({ x: t.x, y: t.y, unit: t })) : skillTargets(this.b, u);
    this.focus = (pre && this.targets.find((t) => t.unit === pre)) || (this.targets.length === 1 ? this.targets[0] : null);
    this.hideMenu();
    this.renderAll();
  }

  private async execute(t: Target) {
    const u = this.sel;
    if (!u || this.mode !== 'target') return;
    if (this.focus !== t) {
      // first click on a new target shows its forecast; the second one acts
      this.focus = t;
      this.renderSide();
      this.renderHl();
      return;
    }
    let evs: Ev[];
    if (this.tkind === 'attack' && t.unit) evs = attack(this.b, u, t.unit);
    else evs = useSkill(this.b, u, t.x, t.y);
    await this.afterAction(evs);
  }

  private async doWait() {
    if (!this.sel) return;
    wait(this.sel);
    this.log(`${this.sel.name} 대기`);
    await this.afterAction([]);
  }

  private async doEscape() {
    if (!this.sel) return;
    await this.afterAction(escape(this.b, this.sel));
  }

  private async afterAction(evs: Ev[]) {
    this.mode = 'busy';
    this.hideMenu();
    this.sel = null;
    this.range.clear();
    this.targets = [];
    this.focus = null;
    this.renderAll();
    await this.play(evs);
    if (this.b.result) return this.finish();
    this.mode = 'idle';
    this.renderAll();
    if (!alive(this.b).some((x) => this.canAct(x))) {
      await sleep(250);
      await this.endTurn();
    }
  }

  private async endTurn() {
    if (this.mode === 'busy' && this.b.phase !== 'ally') return;
    if (this.mode === 'over' || this.b.result) return;
    if (this.sel?.from && !this.sel.acted) undoMove(this.sel);
    this.mode = 'busy';
    this.sel = null;
    this.range.clear();
    this.hideMenu();
    this.renderAll();
    // turrets fire on their own at the end of the crew's turn
    for (const t of alive(this.b).filter((x) => x.side === 'ally' && x.cls === 'turret' && !x.acted)) {
      await this.play(aiAct(this.b, t));
      if (this.b.result) return this.finish();
    }
    await this.play(endAllyPhase(this.b));
    if (this.b.result) return this.finish();
    if (this.b.turn > 30) {
      this.log('너무 오래 끌었다. 적의 지원군이 오기 전에 물러난다.');
      this.b.result = 'retreat';
      return this.finish();
    }
    this.mode = 'idle';
    this.renderAll();
  }

  private async autoTurn() {
    if (this.mode === 'busy' || this.mode === 'over') return;
    if (this.sel?.from && !this.sel.acted) undoMove(this.sel);
    this.mode = 'busy';
    this.sel = null;
    this.hideMenu();
    this.renderAll();
    for (const u of alive(this.b).filter((x) => this.canAct(x))) {
      await this.play(aiAct(this.b, u));
      if (this.b.result) return this.finish();
    }
    await this.endTurn();
  }

  // ───────────────────────────── animation

  private unit(uid: number) {
    return this.b.units.find((u) => u.uid === uid)!;
  }

  private ms(n: number) {
    return sleep(this.fast ? n * 0.5 : n);
  }

  private fx(u: Unit, text: string, cls: string, scale = 1) {
    const layer = this.board.querySelector('.bt-fx')!;
    const el = document.createElement('div');
    el.className = `bt-pop ${cls}`;
    el.textContent = text;
    el.style.setProperty('--s', String(scale));
    const tok = this.tokens.get(u.uid);
    const x = tok ? Number(tok.style.getPropertyValue('--x')) : u.x;
    const y = tok ? Number(tok.style.getPropertyValue('--y')) : u.y;
    el.style.setProperty('--x', String(x));
    el.style.setProperty('--y', String(y));
    layer.appendChild(el);
    setTimeout(() => el.remove(), 1200);
  }

  private tracer(a: Unit, d: Unit, cls: string) {
    const layer = this.board.querySelector('.bt-fx')!;
    const el = document.createElement('div');
    el.className = `bt-tracer ${cls}`;
    const T = this.T;
    const ax = (a.x + 0.5) * T, ay = (a.y + 0.5) * T, dx = (d.x + 0.5) * T, dy = (d.y + 0.5) * T;
    const len = Math.hypot(dx - ax, dy - ay);
    el.style.left = `${ax}px`;
    el.style.top = `${ay}px`;
    el.style.width = `${len}px`;
    el.style.transform = `rotate(${Math.atan2(dy - ay, dx - ax)}rad)`;
    layer.appendChild(el);
    setTimeout(() => el.remove(), 400);
  }

  private center(uid: number): [number, number] {
    const u = this.unit(uid);
    const tok = this.tokens.get(uid);
    const x = tok ? Number(tok.style.getPropertyValue('--x')) : u.x;
    const y = tok ? Number(tok.style.getPropertyValue('--y')) : u.y;
    return [(x + 0.5) * this.T, (y + 0.5) * this.T];
  }

  private burst(x: number, y: number, cls: string, life = 500) {
    const el = document.createElement('div');
    el.className = `bt-burst ${cls}`;
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    this.board.querySelector('.bt-fx')!.appendChild(el);
    setTimeout(() => el.remove(), life);
  }

  /** Shakes the whole board; stronger for bigger moments. */
  private quake(big = false) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    this.board.classList.remove('quake', 'quake-big');
    void this.board.offsetWidth;
    this.board.classList.add(big ? 'quake-big' : 'quake');
    setTimeout(() => this.board.classList.remove('quake', 'quake-big'), 420);
  }

  private async banner(text: string, side: 'ally' | 'enemy') {
    const el = this.board?.querySelector<HTMLDivElement>('.bt-banner');
    if (!el) return;
    el.className = `bt-banner ${side}`;
    el.textContent = text;
    el.hidden = false;
    await this.ms(850);
    el.hidden = true;
  }

  private async play(evs: Ev[]) {
    for (const ev of evs) {
      if (ev.t === 'move') {
        const u = this.unit(ev.uid);
        const el = this.token(u);
        for (const [x, y] of ev.path.slice(1)) {
          this.place(el, x, y);
          await this.ms(90);
        }
        await this.ms(40);
      } else if (ev.t === 'attack') {
        const a = this.unit(ev.a), d = this.unit(ev.d);
        const ae = this.tokens.get(a.uid), de = this.tokens.get(d.uid);
        const far = dist(a, d) > 1;
        if (ev.watch) {
          this.fx(a, '경계 사격!', 'warnpop');
          sfx('alarm');
          await this.ms(260);
        }
        if (ae) {
          const nx = Math.sign(d.x - a.x), ny = Math.sign(d.y - a.y);
          ae.style.setProperty('--lx', `${nx * this.T * (far ? 0.08 : 0.3)}px`);
          ae.style.setProperty('--ly', `${ny * this.T * (far ? 0.08 : 0.3)}px`);
          ae.classList.add('lunge');
        }
        const [ax, ay] = this.center(a.uid), [dx, dy] = this.center(d.uid);
        if (far) {
          this.tracer(a, d, ev.skill === 'snipe' ? 'snipe' : a.side);
          this.burst(ax + (dx - ax) * (0.4 / dist(a, d)), ay + (dy - ay) * (0.4 / dist(a, d)), `muzzle ${a.side}`, 200);
          sfx(ev.skill === 'snipe' ? 'snipe' : CLASSES[a.cls].flying || MACHINES.includes(a.cls) ? 'laser' : 'shot');
        } else sfx('melee');
        await this.ms(far ? 110 : 140);
        ae?.classList.remove('lunge');
        const what = ev.watch ? '경계 사격' : ev.skill === 'snipe' ? '저격' : ev.skill === 'charge' ? '돌격' : ev.counter ? '반격' : '공격';
        if (ev.hit) {
          const hp = Math.max(0, (this.shownHp.get(d.uid) ?? d.hp) - ev.dmg);
          const share = Math.min(1, ev.dmg / d.s.hp);
          this.setHp(d, hp);
          this.burst(dx, dy, ev.crit ? 'spark crit' : `spark ${a.side}`, 450);
          this.fx(d, ev.crit ? `치명타! -${ev.dmg}` : `-${ev.dmg}`, ev.crit ? 'crit' : 'dmg', 0.9 + share * 0.9);
          if (ev.flank) this.fx(a, '협공', 'buff', 0.8);
          de?.classList.add('hit');
          setTimeout(() => de?.classList.remove('hit'), 320);
          sfx(ev.crit ? 'crit' : 'hit', share * 2);
          if (ev.crit || ev.kill) {
            this.quake(ev.crit && ev.kill);
            buzz(ev.kill ? 40 : 25);
            await this.ms(90); // a beat of hit-stop so the big ones land
          }
          this.log(`${a.name} ${what} → ${d.name} ${ev.dmg} 피해${ev.crit ? ' (치명타)' : ''}${ev.flank ? ' · 협공' : ''}${ev.cover ? ' · 엄폐에 막힘' : ''}${ev.kill ? ' · 쓰러짐' : ''}`);
        } else {
          this.fx(d, ev.cover ? '엄폐에 막힘' : '빗나감', 'miss');
          sfx('miss');
          this.log(`${a.name} ${what} → ${d.name} 빗나감${ev.cover ? ' (엄폐)' : ''}`);
        }
        await this.ms(340);
        if (ev.kill && de) {
          sfx('kill');
          this.burst(dx, dy, 'down', 700);
          de.classList.add('gone');
          await this.ms(280);
        }
      } else if (ev.t === 'push') {
        const u = this.unit(ev.uid);
        const el = this.tokens.get(u.uid);
        if (ev.crash) {
          if (el) {
            const [fx, fy] = ev.from, by = this.unit(ev.by);
            el.style.setProperty('--lx', `${Math.sign(fx - by.x) * this.T * 0.22}px`);
            el.style.setProperty('--ly', `${Math.sign(fy - by.y) * this.T * 0.22}px`);
            el.classList.add('lunge');
            await this.ms(110);
            el.classList.remove('lunge');
          }
          sfx('thud');
          this.quake();
          this.setHp(u, Math.max(0, (this.shownHp.get(u.uid) ?? u.hp) - ev.dmg));
          this.fx(u, `쾅! -${ev.dmg}`, 'dmg');
          this.log(`${u.name} 벽에 부딪혀 ${ev.dmg} 피해${ev.kill ? ' · 쓰러짐' : ''}`);
        } else {
          if (el) this.place(el, ...ev.to);
          sfx('thud', 0.3);
          await this.ms(160);
          if (ev.space) {
            el?.classList.add('fall');
            this.fx(u, '우주로 밀려남', 'crit');
            sfx('kill');
            buzz(40);
            this.log(`${u.name} 열린 우주로 밀려나 쓰러짐`);
          } else if (ev.dmg) {
            this.setHp(u, Math.max(0, (this.shownHp.get(u.uid) ?? u.hp) - ev.dmg));
            this.fx(u, `-${ev.dmg}`, 'burn');
            this.log(`${u.name} 위험 지대로 밀려나 ${ev.dmg} 피해${ev.kill ? ' · 쓰러짐' : ''}`);
          } else {
            this.fx(u, '밀려남', 'miss');
            this.log(`${u.name} 한 칸 밀려남`);
          }
        }
        await this.ms(320);
        if (ev.kill && el) {
          el.classList.add('gone');
          await this.ms(260);
        }
      } else if (ev.t === 'plan') {
        const u = this.unit(ev.uid);
        this.syncUnits();
        this.renderHl();
        this.fx(u, `${PLAN_TEXT[ev.kind]} 준비!`, 'warnpop');
        sfx('alarm');
        this.log(`${u.name}: ${PLAN_TEXT[ev.kind]} 준비 · 다음 차례에 붉은 칸을 친다`);
        await this.ms(520);
      } else if (ev.t === 'cancel') {
        const u = this.unit(ev.uid);
        this.syncUnits();
        this.renderHl();
        this.fx(u, `${PLAN_TEXT[ev.kind]} 끊김`, 'stun');
        this.log(`${u.name}의 ${PLAN_TEXT[ev.kind]}이(가) 끊겼다`);
        await this.ms(380);
      } else if (ev.t === 'watch') {
        const u = this.unit(ev.uid);
        this.syncUnits();
        this.fx(u, '경계 태세', 'warnpop', 0.8);
        this.log(`${u.name} 총을 겨눈 채 기다린다`);
        await this.ms(260);
      } else if (ev.t === 'unleash') {
        const u = this.unit(ev.uid);
        const layer = this.board.querySelector('.bt-fx')!;
        for (const [x, y] of ev.tiles) {
          const el = document.createElement('div');
          el.className = `bt-blast ${ev.kind}`;
          el.style.setProperty('--x', String(x));
          el.style.setProperty('--y', String(y));
          layer.appendChild(el);
          setTimeout(() => el.remove(), 700);
        }
        if (ev.kind === 'order') {
          this.fx(u, '돌격하라!', 'warnpop');
          sfx('foe');
          this.log(`${u.name}: 돌격 명령 · 부하들 공격 +3, 이동 +1`);
        } else {
          sfx('boom', ev.kind === 'boom' ? 1 : 0.6);
          this.quake(true);
          buzz(60);
          this.log(`${u.name}: ${PLAN_TEXT[ev.kind]}${ev.hits.length ? ` · ${ev.hits.map((h) => `${this.unit(h.uid).name} ${h.dmg}`).join(', ')}` : ' · 아무도 맞지 않았다'}`);
        }
        await this.ms(220);
        for (const h of ev.hits) {
          const t = this.unit(h.uid);
          this.setHp(t, Math.max(0, (this.shownHp.get(t.uid) ?? t.hp) - h.dmg));
          if (h.dmg) this.fx(t, `-${h.dmg}`, 'crit', 1 + Math.min(1, h.dmg / t.s.hp) * 0.8);
          this.tokens.get(t.uid)?.classList.add('hit');
        }
        await this.ms(420);
        for (const h of ev.hits) {
          const el = this.tokens.get(h.uid);
          el?.classList.remove('hit');
          if (h.kill) el?.classList.add('gone');
        }
        this.syncUnits();
        this.renderHl();
        await this.ms(200);
      } else if (ev.t === 'skill') {
        const u = this.unit(ev.uid);
        const t = ev.target ? this.unit(ev.target) : u;
        if (ev.skill === 'turret') this.syncUnits();
        if (ev.skill === 'aid') this.setHp(t, t.hp);
        this.fx(t, ev.text, ev.skill === 'aid' ? 'heal' : ev.skill === 'jam' ? 'stun' : 'buff');
        sfx(ev.skill === 'aid' ? 'heal' : ev.skill === 'jam' ? 'zap' : 'buff');
        this.log(`${u.name}: ${SKILLS[ev.skill].name}${t !== u ? ` → ${t.name}` : ''} (${ev.text})`);
        this.syncUnits();
        await this.ms(520);
      } else if (ev.t === 'hazard') {
        const u = this.unit(ev.uid);
        this.setHp(u, Math.max(0, (this.shownHp.get(u.uid) ?? u.hp) - ev.dmg));
        this.fx(u, `-${ev.dmg}`, 'burn');
        sfx('hit', 0.2);
        this.log(`${u.name} 위험 지대에서 ${ev.dmg} 피해${ev.kill ? ' · 쓰러짐' : ''}`);
        await this.ms(380);
      } else if (ev.t === 'escape') {
        const u = this.unit(ev.uid);
        this.fx(u, '탈출!', 'heal');
        sfx('heal');
        this.log(`${u.name} 탈출`);
        await this.ms(300);
        this.syncUnits();
      } else if (ev.t === 'stunned') {
        const u = this.unit(ev.uid);
        this.fx(u, '감전 · 행동 불가', 'stun');
        await this.ms(300);
      } else if (ev.t === 'phase') {
        this.shown = { turn: ev.turn, side: ev.side };
        this.syncUnits();
        this.renderTop();
        if (ev.side === 'enemy') this.log(`── 적 차례`);
        else this.log(`── 턴 ${ev.turn} · 아군 차례`);
        sfx(ev.side === 'enemy' ? 'foe' : 'turn');
        this.renderHl();
        await this.banner(ev.side === 'enemy' ? '적 차례' : `턴 ${ev.turn} · 아군 차례`, ev.side);
      }
    }
    this.syncUnits();
    this.renderTop();
    this.renderSide();
  }
}
