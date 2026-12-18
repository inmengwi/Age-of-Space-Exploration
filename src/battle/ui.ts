// The battle screen: draws the grid, takes the player's orders and animates what the engine reports.
import type { GameState } from '../types';
import { shipText } from '../data/ships';
import {
  type Battle, type Ev, type Unit, aiAct, alive, attack, autoBattle, canEscape, dist, endAllyPhase, escape, foesInRange, forecast,
  isCover, moveRange, moveUnit, objectiveText, skillTargets, tile, undoMove, unitAt, useSkill, wait,
} from './engine';
import { type Outcome, settleBattle, startBattle } from './outcome';
import { CLASSES, MACHINES, MAX_LEVEL, SKILLS, type SkillId, XP_PER_LEVEL } from './units';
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
  c: '엄폐물 · 이 칸에 선 유닛은 회피 +20, 방어 +1',
  h: '위험 지대 · 자기 차례가 시작될 때 4 피해 (비행 유닛은 무시)',
  v: '열린 우주 · 날 수 있는 유닛만 지나간다',
  x: '출구 · 이 칸에서 "탈출"할 수 있다',
  '#': '벽 · 지나갈 수 없다',
};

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

  private roster(side: 'ally' | 'enemy') {
    return this.b.units.filter((u) => u.side === side).map((u) => `<li class="${side}${u.boss ? ' boss' : ''}">
      <span class="bt-mini">${tokenFace(CLASSES[u.cls].face)}</span>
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
    const line = r === 'win'
      ? '여명호 승무원들이 숨을 몰아쉬며 서로를 돌아본다. 모두 살아 있다.'
      : r === 'retreat'
        ? '더 버티면 누군가 죽는다. 함장의 신호에 모두 여명호로 물러난다.'
        : '전열이 무너졌다. 쓰러진 동료들을 끌어안고 간신히 몸을 피한다.';
    const notes = o.notes.filter((n) => !n.includes('레벨'));
    const growth = o.growth.map((g) => {
      const rec = this.S.lv[g.key];
      const pct = rec.lv >= MAX_LEVEL ? 100 : Math.round((rec.xp / XP_PER_LEVEL) * 100);
      return `<li><span class="bt-mini">${tokenFace(CLASSES[g.key].face)}</span>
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
          <p class="bt-help">동료를 눌러 이동할 칸을 고르고, 행동을 정한다. 적을 바로 누르면 알맞은 칸으로 다가가 공격 예측을 보여 준다. 오른쪽 클릭이나 Esc는 되돌리기.</p>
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
      el.innerHTML = `<div class="bt-face">${tokenFace(CLASSES[u.cls].face)}</div><span class="bt-lv"></span><span class="bt-st"></span><div class="bt-hp"><i></i></div>`;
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
            if (!move.has(key(x, y))) hit.add(key(x, y));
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
    if (cover) status.push('<span class="tag ok">엄폐 중</span>');
    if (u.stun) status.push(`<span class="tag warn">감전 ${u.stun}차례</span>`);
    if (u.mark) status.push('<span class="tag story">약점 노출 · 받는 피해 1.5배</span>');
    if (u.guard) status.push(`<span class="tag ok">방벽 · 방어 +${u.guard}</span>`);
    if (tile(this.b, u.x, u.y) === 'h' && !c.flying) status.push('<span class="tag warn">위험 지대</span>');
    if (c.flying) status.push('<span class="tag">비행</span>');
    if (u.side === 'enemy' && c.ai === 'guard' && !u.alerted) status.push('<span class="tag">경계 중 · 가까이 가면 움직인다</span>');
    return `<div class="bt-info-head ${u.side}">
        <span class="bt-mini">${tokenFace(c.face)}</span>
        <div><b>${esc(u.name)}</b><small>Lv ${u.lv} · ${esc(c.role)}</small></div>
      </div>
      <div class="bt-hpline"><span>체력 ${hp}/${u.s.hp}</span><span class="bar hull${hp / u.s.hp <= 0.34 ? ' low' : ''}"><i style="width:${(hp / u.s.hp) * 100}%"></i></span></div>
      <div class="bt-stats">
        <span>공격 <b>${u.s.atk}</b></span><span>방어 <b>${u.s.def}${cover ? '+1' : ''}${u.guard ? `+${u.guard}` : ''}</b></span><span>이동 <b>${u.s.mov}</b></span>
        <span>사거리 <b>${u.s.rmax ? (u.s.rmin === u.s.rmax ? u.s.rmax : `${u.s.rmin}~${u.s.rmax}`) : '-'}</b></span><span>명중 <b>${u.s.acc}</b></span><span>회피 <b>${u.s.eva}${cover ? '+20' : ''}</b></span>
      </div>
      ${sk ? `<p class="bt-skill"><b>${sk.name}</b>${u.cd ? ` <small>(${u.cd}턴 뒤 사용 가능)</small>` : u.side === 'ally' ? ' <small>(사용 가능)</small>' : ''}<br><small>${esc(sk.desc)}</small></p>` : ''}
      ${u.key === 'elias' ? '<p class="bt-skill"><small>분석 사격: 맞힌 적은 약점이 드러나 다음 공격에 1.5배 피해, 명중 +15.</small></p>' : ''}
      ${u.key === 'seoyun' ? '<p class="bt-skill"><small>정밀 조준: 치명타 확률 10%.</small></p>' : ''}
      ${status.length ? `<div class="bt-status">${status.join(' ')}</div>` : ''}`;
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
        <div class="ally"><span class="bt-mini">${tokenFace(CLASSES[a.cls].face)}</span><b>${esc(a.name)}</b>
          <p>피해 <b>${f.atk.dmg}</b></p><p>명중 <b>${f.atk.hit}%</b></p><p>치명 <b>${f.atk.crit}%</b></p>
          <p class="hpc">체력 ${a.hp}${back ? ` → ${Math.max(0, a.hp - back.dmg)}` : ''}</p></div>
        <div class="enemy"><span class="bt-mini">${tokenFace(CLASSES[d.cls].face)}</span><b>${esc(d.name)}</b>
          ${back ? `<p>반격 <b>${back.dmg}</b></p><p>명중 <b>${back.hit}%</b></p><p>치명 <b>${back.crit}%</b></p>` : `<p class="none">${after <= 0 ? '쓰러뜨릴 수 있다' : this.tkind === 'snipe' ? '저격엔 반격 못 함' : this.tkind === 'charge' ? '돌격엔 반격 못 함' : '반격할 수 없는 거리'}</p>`}
          <p class="hpc">체력 ${d.hp} → ${after}</p></div>
      </div>`;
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
      await this.walk(sel, x, y);
      return this.openMenu();
    }
    if (u?.side === 'enemy') {
      const from = this.bestSpot(sel, u);
      if (from) {
        if (from.x !== sel.x || from.y !== sel.y) await this.walk(sel, from.x, from.y);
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
      if (d < u.s.rmin || d > u.s.rmax) continue;
      const f = forecast(this.b, u, foe, m.x, m.y);
      const back = f.counter ? (f.counter.hit / 100) * f.counter.dmg : 0;
      const score = (m.x === u.x && m.y === u.y ? 1.5 : 0) + (isCover(this.b, m.x, m.y) ? 3 : 0) - (tile(this.b, m.x, m.y) === 'h' ? 6 : 0) - back - m.path.length * 0.1;
      if (!best || score > best.score) best = { x: m.x, y: m.y, score };
    }
    return best;
  }

  private select(u: Unit) {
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

  private async walk(u: Unit, x: number, y: number) {
    const ev = moveUnit(this.b, u, x, y);
    if (!ev) return;
    this.mode = 'busy';
    this.renderTop();
    await this.play([ev]);
    this.mode = 'idle';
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

  private fx(u: Unit, text: string, cls: string) {
    const layer = this.board.querySelector('.bt-fx')!;
    const el = document.createElement('div');
    el.className = `bt-pop ${cls}`;
    el.textContent = text;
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
        if (ae) {
          const nx = Math.sign(d.x - a.x), ny = Math.sign(d.y - a.y);
          ae.style.setProperty('--lx', `${nx * this.T * (far ? 0.08 : 0.3)}px`);
          ae.style.setProperty('--ly', `${ny * this.T * (far ? 0.08 : 0.3)}px`);
          ae.classList.add('lunge');
        }
        if (far) this.tracer(a, d, ev.skill === 'snipe' ? 'snipe' : a.side);
        await this.ms(160);
        ae?.classList.remove('lunge');
        const what = ev.skill === 'snipe' ? '저격' : ev.skill === 'charge' ? '돌격' : ev.counter ? '반격' : '공격';
        if (ev.hit) {
          const hp = Math.max(0, (this.shownHp.get(d.uid) ?? d.hp) - ev.dmg);
          this.setHp(d, hp);
          this.fx(d, ev.crit ? `치명타! -${ev.dmg}` : `-${ev.dmg}`, ev.crit ? 'crit' : 'dmg');
          de?.classList.add('hit');
          setTimeout(() => de?.classList.remove('hit'), 320);
          this.log(`${a.name} ${what} → ${d.name} ${ev.dmg} 피해${ev.crit ? ' (치명타)' : ''}${ev.kill ? ' · 쓰러짐' : ''}`);
        } else {
          this.fx(d, '빗나감', 'miss');
          this.log(`${a.name} ${what} → ${d.name} 빗나감`);
        }
        await this.ms(380);
        if (ev.kill && de) {
          de.classList.add('gone');
          await this.ms(250);
        }
      } else if (ev.t === 'skill') {
        const u = this.unit(ev.uid);
        const t = ev.target ? this.unit(ev.target) : u;
        if (ev.skill === 'turret') this.syncUnits();
        if (ev.skill === 'aid') this.setHp(t, t.hp);
        this.fx(t, ev.text, ev.skill === 'aid' ? 'heal' : ev.skill === 'jam' ? 'stun' : 'buff');
        this.log(`${u.name}: ${SKILLS[ev.skill].name}${t !== u ? ` → ${t.name}` : ''} (${ev.text})`);
        this.syncUnits();
        await this.ms(520);
      } else if (ev.t === 'hazard') {
        const u = this.unit(ev.uid);
        this.setHp(u, Math.max(0, (this.shownHp.get(u.uid) ?? u.hp) - ev.dmg));
        this.fx(u, `-${ev.dmg}`, 'burn');
        this.log(`${u.name} 위험 지대에서 ${ev.dmg} 피해${ev.kill ? ' · 쓰러짐' : ''}`);
        await this.ms(380);
      } else if (ev.t === 'escape') {
        const u = this.unit(ev.uid);
        this.fx(u, '탈출!', 'heal');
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
        await this.banner(ev.side === 'enemy' ? '적 차례' : `턴 ${ev.turn} · 아군 차례`, ev.side);
      }
    }
    this.syncUnits();
    this.renderTop();
    this.renderSide();
  }
}
