// The fleet battle screen: a canvas battlefield with momentum previews, gravity, firing arcs
// and animated exchanges, plus panels for ship status, captain's commands and the log.
import type { GameState } from '../types';
import { shipText } from '../data/ships';
import {
  type FEv, type FleetBattle, type MoveResult, type Ship, H, W, active, activeShips, autoFleet, autoFormation, cmdReady, endPlayerPhase,
  euclid, evadeOf, fire, flagOf, hold, inFormation, jamTargets, lineOfFire, moveOptions, moveShip, objectiveText, shot, speedOf, thrustOf,
  toggleCharge, undoMove, useCommand, wellAt, aiShip,
} from './engine';
import { type FleetOutcome, settleFleet, startFleet } from './outcome';
import { COMMANDS, CREW_CMDS, type CmdId, FORMATIONS, type FormationId, HULLS } from './ships';
import { drawShip, paintField } from './art';
import { buzz, play as sfx, setSfx, sfxOn } from '../sfx';

export function runFleet(S: GameState, id: string): Promise<FleetOutcome> {
  return new Promise((resolve) => {
    new FleetScreen(S, id, resolve);
  });
}

const esc = (t: string) => shipText(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const PAINT_T = 64;

type Mode = 'idle' | 'aim' | 'jam' | 'busy' | 'over';

interface Disp { x: number; y: number; ang: number; alpha: number; hull: number; shield: number; thrust: number }
interface Fx { kind: 'beam' | 'torp' | 'boom' | 'text' | 'flash'; t0: number; dur: number; x: number; y: number; x2?: number; y2?: number; text?: string; color?: string; size?: number }

function formationCards(cur: FormationId, solo: boolean, attr = 'data-form') {
  return `<div class="fl-forms">${(Object.keys(FORMATIONS) as FormationId[]).map((f) => {
    const d = FORMATIONS[f];
    const dots = d.dots.map(([x, y], i) => `<i style="left:${50 + x * 12}%;top:${50 + y * 11}%" class="${i ? '' : 'flag'}"></i>`).join('');
    return `<button ${attr}="${f}" class="fl-form${cur === f ? ' on' : ''}${solo && f !== 'none' ? ' weak' : ''}" title="${esc(d.desc)}">
      <span class="fl-dots">${dots}</span><b>${d.name}</b><small>${d.short}</small></button>`;
  }).join('')}</div>`;
}

class FleetScreen {
  private b: FleetBattle;
  private root: HTMLDivElement;
  private field!: HTMLCanvasElement;
  private cv!: HTMLCanvasElement;
  private ctx!: CanvasRenderingContext2D;
  private T = 40;
  private mode: Mode = 'idle';
  private sel: Ship | null = null;
  private opts: { x: number; y: number; res: MoveResult }[] = [];
  private wi = 0;
  private hover: [number, number] | null = null;
  private pinned: Ship | null = null;
  private disp = new Map<number, Disp>();
  private fx: Fx[] = [];
  private lines: string[] = [];
  private raf = 0;
  private shownTurn = 1;
  private shownSide: 'ally' | 'enemy' = 'ally';
  private banner: { text: string; t0: number; side: string } | null = null;
  private fast = localStorage.getItem('aose-bt-fast') === '1';
  private onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      this.cancel();
    }
  };
  private onResize = () => this.layout();

  constructor(private S: GameState, id: string, private done: (o: FleetOutcome) => void) {
    this.b = startFleet(S, id);
    (window as unknown as { __aoseFleet?: FleetBattle }).__aoseFleet = this.b; // for automated play-testing
    this.root = document.createElement('div');
    this.root.className = 'battle fleet';
    document.body.appendChild(this.root);
    this.root.innerHTML = '<div class="bt-loading">전장 계산 중…</div>';
    requestAnimationFrame(() => setTimeout(() => {
      this.field = paintField(this.b, PAINT_T);
      this.root.style.setProperty('--bt-bg', `url(${this.field.toDataURL('image/jpeg', 0.7)})`);
      for (const s of this.b.ships) this.disp.set(s.uid, { x: s.x, y: s.y, ang: Math.atan2(s.hy, s.hx), alpha: 1, hull: s.hull, shield: s.shield, thrust: 0 });
      this.intro();
    }, 0));
  }

  // ───────────────────────────── intro & result

  private roster(side: 'ally' | 'enemy') {
    return this.b.ships.filter((s) => s.side === side).map((s) => `<li class="${side}${s.npc ? ' npc' : ''}">
      <b>${s.flag ? '♛ ' : ''}${esc(s.name)}</b><small>${esc(HULLS[s.cls].role)} · 선체 ${s.hull}/${s.maxHull}${s.weapons.length ? ` · ${s.weapons.map((w) => w.name).join('·')}` : ''}${s.npc ? ' · 스스로 움직임' : ''}</small></li>`).join('');
  }

  private intro() {
    const b = this.b;
    const solo = b.ships.filter((s) => s.side === 'ally' && !s.npc).length === 1;
    b.formation.ally = autoFormation(b);
    const bodies = b.bodies.length ? b.bodies.map((o) => o.name).join(', ') : '주변에 큰 천체 없음';
    this.root.innerHTML = `<div class="bt-intro"><div class="bt-intro-card fl-intro">
      <p class="kicker">함대전 · ${esc(bodies)}${b.rocks.size ? ' · 소행성' : ''}</p>
      <h2>${esc(b.spec.title)}</h2>
      <p>${esc(b.spec.intro)}</p>
      <p class="bt-obj">${esc(objectiveText(b))}</p>
      <img class="fl-preview" src="${this.field.toDataURL('image/jpeg', 0.8)}" alt="전장">
      <div class="bt-sides"><div><h3>우리 함대</h3><ul class="fl-roster">${this.roster('ally')}</ul></div>
        <div><h3>적 함대 · ${FORMATIONS[b.formation.enemy].name} 대형</h3><ul class="fl-roster">${this.roster('enemy')}</ul></div></div>
      <h3>대형 고르기${solo ? ' <small>(호위함이 없으면 산개만 효과가 있다)</small>' : ''}</h3>
      ${formationCards(b.formation.ally, solo)}
      <p class="hint" id="fl-form-desc">${esc(FORMATIONS[b.formation.ally].desc)}</p>
      <div class="bt-intro-btns">
        <button class="primary" id="bt-go">직접 지휘하기</button>
        <button class="ghost" id="bt-quick">빠른 전투 (자동)</button>
      </div>
      <p class="hint">함선은 관성으로 움직인다. 지난 턴의 속도만큼 그대로 나아가고, 추력만큼만 방향을 틀 수 있다. 행성 근처를 지나면 중력이 항로를 끌어당긴다.</p>
    </div></div>`;
    this.root.querySelectorAll<HTMLButtonElement>('[data-form]').forEach((btn) => (btn.onclick = () => {
      b.formation.ally = btn.dataset.form as FormationId;
      this.root.querySelectorAll('[data-form]').forEach((x) => x.classList.toggle('on', x === btn));
      this.root.querySelector('#fl-form-desc')!.textContent = FORMATIONS[b.formation.ally].desc;
    }));
    this.root.querySelector<HTMLButtonElement>('#bt-go')!.onclick = () => this.start();
    this.root.querySelector<HTMLButtonElement>('#bt-quick')!.onclick = () => {
      autoFleet(this.b);
      this.finish();
    };
  }

  private finish() {
    if (this.mode === 'over') return;
    this.mode = 'over';
    const o = settleFleet(this.S, this.b);
    const r = o.result;
    const title = r === 'win' ? '승리' : r === 'retreat' ? '이탈' : '패배';
    sfx(r === 'lose' ? 'lose' : 'win');
    const line = r === 'win'
      ? (this.b.spec.objective === 'escape' ? '추격을 뿌리쳤다. 도약 항적이 별빛 속으로 흩어진다.' : '마지막 적선의 엔진 불빛이 멀어진다. 함교에 안도의 숨소리가 번진다.')
      : r === 'retreat'
        ? '더 싸우면 함대를 잃는다. 여명호가 남은 함선을 이끌고 전장을 벗어난다.'
        : '여명호가 크게 부서졌다. 비상 전력으로 간신히 버틴다.';
    this.root.querySelector('.bt-intro')?.remove();
    const box = document.createElement('div');
    box.className = `bt-result ${r === 'win' ? 'win' : r === 'retreat' ? 'retreat' : 'lose'}`;
    box.innerHTML = `<div class="bt-result-card">
      <p class="kicker">${esc(this.b.spec.title)} · ${this.b.turn}턴</p>
      <h2>${title}</h2>
      <p>${esc(line)}</p>
      ${o.notes.length ? `<div class="notes">${o.notes.map((n) => `<span>${esc(n)}</span>`).join('')}</div>` : ''}
      <ul class="fl-damage">${o.ships.map((s) => `<li class="${s.fate}"><b>${esc(s.name)}</b>
        <span class="bar hull${s.after / s.max <= 0.3 ? ' low' : ''}"><i style="width:${Math.round((s.after / s.max) * 100)}%"></i></span>
        <small>${s.fate === 'lost' ? '격침 · 잃음' : s.fate === 'towed' ? '격침 · 예인됨 (수리 필요)' : `선체 ${s.before} → ${s.after}`}</small></li>`).join('')}</ul>
      <button class="primary block" id="bt-close">계속</button>
    </div>`;
    this.root.appendChild(box);
    const btn = box.querySelector<HTMLButtonElement>('#bt-close')!;
    btn.focus();
    btn.onclick = () => {
      cancelAnimationFrame(this.raf);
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
          <button class="ghost" id="bt-speed">빠르게</button>
          <button class="ghost" id="bt-sound" title="효과음 켜기/끄기">소리</button>
          <button class="ghost" id="bt-auto" title="남은 함선을 자동으로 움직이고 턴을 마친다">자동 행동</button>
          <button class="primary" id="bt-end">턴 종료</button>
        </div>
      </div>
      <div class="bt-main">
        <div class="bt-stage" id="bt-stage"><canvas class="fl-canvas" id="fl-canvas"></canvas>
          <div class="fl-aim" id="fl-aim" hidden></div></div>
        <aside class="bt-side">
          <div class="bt-card" id="fl-info"></div>
          <div class="bt-card" id="fl-cmd"></div>
          <div class="bt-card bt-log" id="bt-log"></div>
          <p class="bt-help">아군 함선을 누르면 파란 칸(갈 수 있는 곳)이 보인다. 칸 위에 마우스를 올리면 그 항로와 <b>다음 턴 관성</b>(노란 화살표)이 미리 보인다. 이동 뒤 적을 눌러 사격. 오른쪽 클릭·Esc는 취소.</p>
        </aside>
      </div>`;
    this.cv = this.root.querySelector<HTMLCanvasElement>('#fl-canvas')!;
    this.ctx = this.cv.getContext('2d')!;
    const $ = (s: string) => this.root.querySelector<HTMLButtonElement>(s)!;
    $('#bt-end').onclick = () => void this.endTurn();
    $('#bt-auto').onclick = () => void this.autoTurn();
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
    };
    this.cv.addEventListener('mousemove', (e) => this.onMove(e));
    this.cv.addEventListener('mouseleave', () => {
      this.hover = null;
      this.renderSide();
    });
    this.cv.addEventListener('click', (e) => void this.onClick(e));
    this.cv.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      this.cancel();
    });
    window.addEventListener('keydown', this.onKey, true);
    window.addEventListener('resize', this.onResize);
    this.layout();
    this.log(`${this.b.spec.title} 시작 · 대형 ${FORMATIONS[this.b.formation.ally].name}`);
    this.renderAll();
    const loop = () => {
      this.draw();
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
    this.showBanner('1턴 · 우리 차례', 'ally');
  }

  private layout() {
    const stage = this.root.querySelector<HTMLDivElement>('#bt-stage');
    if (!stage || !this.cv) return;
    const Wc = stage.clientWidth - 12, Hc = stage.clientHeight - 12;
    this.T = Math.max(22, Math.floor(Math.min(Wc / (W + 2), Hc / (H + 2), 64)));
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.cv.style.width = `${(W + 2) * this.T}px`;
    this.cv.style.height = `${(H + 2) * this.T}px`;
    this.cv.width = Math.round((W + 2) * this.T * dpr);
    this.cv.height = Math.round((H + 2) * this.T * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // ───────────────────────────── panels

  private renderAll() {
    this.renderTop();
    this.renderSide();
    this.renderCmd();
    this.renderAim();
  }

  private renderTop() {
    const left = activeShips(this.b).filter((s) => this.canAct(s)).length;
    const el = this.root.querySelector('#bt-turn');
    if (el) el.innerHTML = `<b>${this.shownTurn}턴</b> · ${this.shownSide === 'ally' ? `우리 차례 <small>남은 함선 ${left}</small>` : '<span class="foe">적 차례</span>'} · <span class="fl-badge">${FORMATIONS[this.b.formation.ally].name}</span>`;
    const busy = this.mode === 'busy' || this.mode === 'over';
    for (const id of ['#bt-end', '#bt-auto']) {
      const btn = this.root.querySelector<HTMLButtonElement>(id);
      if (btn) btn.disabled = busy;
    }
  }

  private shipCard(s: Ship): string {
    const d = HULLS[s.cls];
    const v = speedOf(s);
    const well = wellAt(this.b, s.x, s.y);
    const tags: string[] = [];
    if (inFormation(this.b, s)) tags.push(`<span class="tag ok">대형 유지 · ${FORMATIONS[this.b.formation[s.side]].short}</span>`);
    if (well) tags.push(`<span class="tag story">${esc(well.name)} 중력 우물</span>`);
    if (s.jam) tags.push('<span class="tag warn">교란당함</span>');
    if (s.flee) tags.push('<span class="tag">도주 중</span>');
    if (s.npc) tags.push('<span class="tag">스스로 움직임</span>');
    if (this.b.rocks.has(`${s.x},${s.y}`)) tags.push('<span class="tag ok">소행성 엄폐</span>');
    return `<div class="bt-info-head ${s.side}"><div><b>${s.flag ? '♛ ' : ''}${esc(s.name)}</b><small>${esc(d.role)}</small></div></div>
      <div class="bt-hpline"><span>선체 ${s.hull}/${s.maxHull}</span><span class="bar hull${s.hull / s.maxHull <= 0.3 ? ' low' : ''}"><i style="width:${(s.hull / s.maxHull) * 100}%"></i></span></div>
      <div class="bt-hpline"><span>보호막 ${s.shield}/${s.maxShield}</span><span class="bar fl-sh"><i style="width:${s.maxShield ? (s.shield / s.maxShield) * 100 : 0}%"></i></span></div>
      <div class="bt-stats">
        <span>속도 <b>${v}</b>/${s.speed}</span><span>추력 <b>${thrustOf(this.b, s)}</b></span><span>회피 <b>${evadeOf(this.b, s)}</b></span>
        <span>요격 <b>${s.pd}</b></span><span>재충전 <b>${s.regen}</b></span><span>속도 회피 <b>-${3 * Math.max(0, v - 1)}</b></span>
      </div>
      ${s.weapons.map((w) => `<p class="bt-skill"><b>${w.name}</b> <small>사거리 ${w.range} · 피해 ${w.dmg} · 명중 ${w.acc}${w.kind === 'torpedo' ? ` · 남은 ${w.ammo} · 앞쪽 60°만 · 보호막 절반 관통` : ''}</small></p>`).join('')}
      ${tags.length ? `<div class="bt-status">${tags.join(' ')}</div>` : ''}`;
  }

  private renderSide() {
    const info = this.root.querySelector<HTMLDivElement>('#fl-info');
    if (!info) return;
    const hs = this.hover ? this.shipAtCell(...this.hover) : undefined;
    const s = hs ?? this.sel ?? this.pinned ?? undefined;
    if (s) info.innerHTML = this.shipCard(s);
    else if (this.hover) {
      const [x, y] = this.hover;
      const body = this.b.bodies.find((o) => Math.max(Math.abs(o.x - x), Math.abs(o.y - y)) <= o.r);
      const well = wellAt(this.b, x, y);
      const out = x < 0 || y < 0 || x >= W || y >= H;
      info.innerHTML = body ? `<h3>${esc(body.name)}</h3><p>들어가면 충돌한다. 사격도 가로막는다.</p>`
        : well ? `<h3>${esc(well.name)}의 중력 우물</h3><p>이 칸을 지나가면 행성 쪽으로 속도가 1 (가스 행성 가장 안쪽은 2) 끌려간다. 잘 쓰면 추력 없이 방향을 틀거나 속도를 얻는다. 도약 충전은 우물 밖에서만 된다.</p>`
          : this.b.rocks.has(`${x},${y}`) ? '<h3>소행성</h3><p>이 칸에 있으면 회피 +10. 사이로 쏘면 명중이 떨어진다. 빠르게(3칸 이상) 지나가면 부딪혀 피해.</p>'
            : out ? '<h3>전장 밖</h3><p>이곳으로 나가면 전투에서 이탈한다. 기함이 나가면 함대 전체가 물러난다.</p>'
              : `<h3>${esc(this.b.spec.title)}</h3><p>${esc(objectiveText(this.b))}</p>`;
    } else info.innerHTML = `<h3>${esc(this.b.spec.title)}</h3><p>${esc(objectiveText(this.b))}</p><p class="hint">함선 위에 마우스를 올리면 상태가, 적 위에 올리면 그 함선의 사거리와 다음 위치가 보인다.</p>`;
    const log = this.root.querySelector<HTMLDivElement>('#bt-log');
    if (log) log.innerHTML = `<h3>전투 기록</h3><ol>${this.lines.slice(-7).map((l) => `<li>${esc(l)}</li>`).join('')}</ol>`;
  }

  private renderCmd() {
    const box = this.root.querySelector<HTMLDivElement>('#fl-cmd');
    if (!box) return;
    const b = this.b;
    const busy = this.mode === 'busy' || this.mode === 'over' || this.shownSide !== 'ally';
    const solo = b.ships.filter((s) => s.side === 'ally' && !s.npc).length === 1;
    const crew = CREW_CMDS.filter((c) => b.crew.includes(c));
    const pips = Array.from({ length: b.chargeNeed }, (_, i) => `<i class="${i < b.charge ? 'on' : ''}"></i>`).join('');
    const flag = flagOf(b, 'ally');
    const stalled = b.charging && flag && wellAt(b, flag.x, flag.y);
    box.innerHTML = `<h3>함장 지휘 <small>${b.cmdUsed ? '(이번 턴 사용함)' : '(턴마다 한 번)'}</small></h3>
      <details class="fl-formbox"${solo ? '' : ' open'}><summary>대형: <b>${FORMATIONS[b.formation.ally].name}</b> <small>${FORMATIONS[b.formation.ally].short}</small></summary>
        ${formationCards(b.formation.ally, solo, 'data-cform')}</details>
      <div class="fl-cmds">${crew.map((c) => {
        const cd = b.cd[c] ?? 0;
        return `<button data-cmd="${c}" ${busy || !cmdReady(b, c) ? 'disabled' : ''} title="${esc(COMMANDS[c].desc)}">${COMMANDS[c].name}<small>${cd ? `${cd}턴 뒤` : this.crewName(c)}</small></button>`;
      }).join('')}</div>
      ${crew.length ? '' : '<p class="hint">동료가 타면 전투 지휘 기술이 생긴다.</p>'}
      <div class="fl-charge${b.charging ? ' on' : ''}"><button id="fl-charge" ${busy ? 'disabled' : ''}>${b.charging ? '도약 충전 취소' : '도약 엔진 충전'}</button>
        <span class="pips">${pips}</span><small>${b.charging ? (stalled ? '중력 우물 안이라 멈춤' : '충전 중 · 기함은 사격 불가') : `우물 밖에서 ${b.chargeNeed}턴이면 이탈`}</small></div>`;
    box.querySelectorAll<HTMLButtonElement>('[data-cform]').forEach((btn) => (btn.onclick = () => {
      if (busy) return;
      const f = btn.dataset.cform as FormationId;
      if (f === b.formation.ally) return;
      if (!cmdReady(b, 'formation')) return this.toast('이번 턴엔 이미 지휘했다');
      void this.play(useCommand(b, 'formation', f));
    }));
    box.querySelectorAll<HTMLButtonElement>('[data-cmd]').forEach((btn) => (btn.onclick = () => {
      const c = btn.dataset.cmd as CmdId;
      if (c === 'jam') {
        this.mode = 'jam';
        this.sel = null;
        this.toast('교란할 적을 고르세요 (기함에서 7칸 안)');
        this.renderAll();
        return;
      }
      void this.play(useCommand(b, c));
    }));
    box.querySelector<HTMLButtonElement>('#fl-charge')!.onclick = () => {
      toggleCharge(b);
      this.log(b.charging ? '도약 엔진 충전 시작' : '도약 충전 취소');
      this.renderAll();
    };
  }

  private crewName(c: CmdId) {
    return this.b.crewBy[c] ?? '';
  }

  /** The firing bar that appears once a ship has moved. */
  private renderAim() {
    const bar = this.root.querySelector<HTMLDivElement>('#fl-aim');
    if (!bar) return;
    const s = this.sel;
    if (this.mode !== 'aim' || !s) {
      bar.hidden = true;
      return;
    }
    bar.hidden = false;
    const weapons = s.weapons.map((w, i) => {
      const any = activeShips(this.b).some((t) => t.side === 'enemy' && shot(this.b, s, w, t).ok);
      return `<button data-w="${i}" class="${i === this.wi ? 'on' : ''}" ${w.kind === 'torpedo' && !w.ammo ? 'disabled' : ''}>${w.name}${w.kind === 'torpedo' ? ` ×${w.ammo}` : ''}<small>${any ? '조준 가능' : '닿는 적 없음'}</small></button>`;
    }).join('');
    const charging = s.flag && this.b.charging;
    bar.innerHTML = `<span class="fl-aim-title">${esc(s.name)} · ${charging ? '도약 충전 중이라 사격 불가' : '사격할 적을 누르세요'}</span>${charging ? '' : weapons}
      <button data-hold="1">사격 안 함</button>${s.from ? '<button data-undo="1" class="ghost">이동 취소</button>' : ''}`;
    bar.querySelectorAll<HTMLButtonElement>('[data-w]').forEach((btn) => (btn.onclick = () => {
      this.wi = Number(btn.dataset.w);
      this.renderAim();
    }));
    bar.querySelector<HTMLButtonElement>('[data-hold]')!.onclick = () => {
      hold(s);
      this.log(`${s.name} 사격 대기`);
      void this.afterAction([]);
    };
    bar.querySelector<HTMLButtonElement>('[data-undo]')?.addEventListener('click', () => this.cancel());
  }

  private toast(t: string) {
    this.log(t);
    this.renderSide();
  }

  private log(line: string) {
    this.lines.push(line);
    if (this.lines.length > 60) this.lines.shift();
  }

  // ───────────────────────────── input

  private cellAt(e: MouseEvent): [number, number] {
    const r = this.cv.getBoundingClientRect();
    return [Math.floor((e.clientX - r.left) / this.T) - 1, Math.floor((e.clientY - r.top) / this.T) - 1];
  }

  private shipAtCell(x: number, y: number) {
    return activeShips(this.b).find((s) => s.x === x && s.y === y);
  }

  private onMove(e: MouseEvent) {
    const c = this.cellAt(e);
    if (this.hover && c[0] === this.hover[0] && c[1] === this.hover[1]) return;
    this.hover = c;
    this.renderSide();
  }

  private canAct(s: Ship) {
    return s.side === 'ally' && !s.npc && active(s) && !s.fired && this.b.phase === 'ally';
  }

  private async onClick(e: MouseEvent) {
    if (this.mode === 'busy' || this.mode === 'over') return;
    const [x, y] = this.cellAt(e);
    const s = this.shipAtCell(x, y);
    if (this.mode === 'jam') {
      if (s && jamTargets(this.b).includes(s)) {
        this.mode = 'idle';
        await this.play(useCommand(this.b, 'jam', s));
      } else {
        this.mode = 'idle';
        this.renderAll();
      }
      return;
    }
    if (this.mode === 'aim' && this.sel) {
      if (s && s.side === 'enemy') {
        const f = shot(this.b, this.sel, this.sel.weapons[this.wi], s);
        if (!f.ok) return this.toast(`${s.name}: ${f.why}`);
        await this.afterAction(fire(this.b, this.sel, this.wi, s));
      }
      return;
    }
    // idle
    if (s && this.canAct(s)) return this.select(s);
    if (this.sel && !this.sel.moved) {
      const o = this.opts.find((q) => q.x === x && q.y === y);
      if (o) return this.move(this.sel, x, y);
    }
    if (s?.side === 'enemy') {
      this.pinned = this.pinned === s ? null : s;
      this.renderSide();
      return;
    }
    this.sel = null;
    this.pinned = null;
    this.renderAll();
  }

  private select(s: Ship) {
    this.sel = s;
    this.pinned = null;
    this.opts = moveOptions(this.b, s);
    this.wi = 0;
    this.mode = s.moved ? 'aim' : 'idle';
    this.renderAll();
  }

  private async move(s: Ship, x: number, y: number) {
    this.mode = 'busy';
    this.renderAll();
    const evs = moveShip(this.b, s, x, y);
    await this.play(evs);
    if (this.b.result) return this.finish();
    if (!active(s)) return this.afterAction([]);
    this.mode = 'aim';
    // default to a weapon that can reach someone
    const idx = s.weapons.findIndex((w) => activeShips(this.b).some((t) => t.side === 'enemy' && shot(this.b, s, w, t).ok));
    this.wi = idx >= 0 ? idx : 0;
    this.renderAll();
  }

  private cancel() {
    if (this.mode === 'busy' || this.mode === 'over') return;
    if (this.mode === 'jam') {
      this.mode = 'idle';
      return this.renderAll();
    }
    if (this.mode === 'aim' && this.sel) {
      const s = this.sel;
      if (undoMove(s)) {
        const d = this.disp.get(s.uid)!;
        d.x = s.x;
        d.y = s.y;
        return this.select(s);
      }
      return;
    }
    this.sel = null;
    this.pinned = null;
    this.renderAll();
  }

  private async afterAction(evs: FEv[]) {
    this.mode = 'busy';
    this.sel = null;
    this.renderAll();
    await this.play(evs);
    if (this.b.result) return this.finish();
    this.mode = 'idle';
    this.renderAll();
    if (!activeShips(this.b).some((s) => this.canAct(s))) {
      await sleep(250);
      await this.endTurn();
    }
  }

  private async endTurn() {
    if (this.mode === 'over' || this.b.result) return;
    if (this.sel && !this.sel.fired) undoMove(this.sel);
    this.mode = 'busy';
    this.sel = null;
    this.renderAll();
    await this.play(endPlayerPhase(this.b));
    if (this.b.result) return this.finish();
    this.mode = 'idle';
    this.renderAll();
  }

  private async autoTurn() {
    if (this.mode === 'busy' || this.mode === 'over') return;
    this.mode = 'busy';
    if (this.sel && !this.sel.fired) undoMove(this.sel);
    this.sel = null;
    this.renderAll();
    for (const s of activeShips(this.b).filter((x) => this.canAct(x))) {
      await this.play(aiShip(this.b, s));
      if (this.b.result) return this.finish();
    }
    await this.endTurn();
  }

  // ───────────────────────────── animation

  private ms(n: number) {
    return sleep(this.fast ? n * 0.5 : n);
  }

  private ship(uid: number) {
    return this.b.ships.find((s) => s.uid === uid)!;
  }

  private addFx(f: Omit<Fx, 't0'>) {
    this.fx.push({ ...f, t0: performance.now(), dur: this.fast ? f.dur * 0.6 : f.dur });
  }

  private float(s: Ship | { x: number; y: number }, text: string, color: string) {
    const d = 'uid' in s ? this.disp.get(s.uid)! : s;
    this.addFx({ kind: 'text', dur: 1300, x: d.x, y: d.y, text, color });
  }

  private showBanner(text: string, side: string) {
    this.banner = { text, t0: performance.now(), side };
  }

  private async play(evs: FEv[]) {
    for (const ev of evs) {
      if (ev.t === 'move') {
        const s = this.ship(ev.uid);
        const d = this.disp.get(s.uid)!;
        d.thrust = 1;
        for (const [x, y] of ev.path.slice(1)) {
          const tx = x, ty = y;
          const fx0 = d.x, fy0 = d.y;
          const ang = Math.atan2(ty - fy0, tx - fx0);
          const steps = 6;
          for (let i = 1; i <= steps; i++) {
            d.x = fx0 + ((tx - fx0) * i) / steps;
            d.y = fy0 + ((ty - fy0) * i) / steps;
            d.ang = lerpAng(d.ang, ang, 0.5);
            await this.ms(12);
          }
        }
        d.thrust = 0;
        if (!ev.left && (s.vx || s.vy)) d.ang = Math.atan2(s.vy, s.vx);
        for (const p of ev.pulls) this.float({ x: d.x, y: d.y - 0.3 }, `${p.body} 중력 ${arrow(p.dx, p.dy)}`, '#c9b6ff');
        if (ev.crash) {
          this.addFx({ kind: 'boom', dur: 700, x: d.x, y: d.y, size: 1.4 });
          sfx('boom', 0.6);
          this.quake(true);
          this.float(s, `충돌! -${ev.crashDmg}`, '#ff8a5a');
          this.log(`${s.name} 행성에 충돌 (-${ev.crashDmg})`);
          d.hull = Math.max(0, d.hull - ev.crashDmg);
        }
        if (ev.rockDmg) {
          sfx('thud', 0.4);
          this.float(s, `소행성 -${ev.rockDmg}`, '#d8b48a');
          d.hull = Math.max(0, d.hull - ev.rockDmg);
        }
        if (ev.left) {
          this.float(s, '전장 이탈', '#7dffb0');
          this.log(`${s.name} 전장 이탈`);
          d.alpha = 0;
        }
        if (s.gone === 'sunk') d.alpha = 0;
        if (ev.pulls.length || ev.crash) await this.ms(250);
        await this.ms(60);
      } else if (ev.t === 'fire') {
        const a = this.ship(ev.a), t = this.ship(ev.d);
        const da = this.disp.get(a.uid)!, dt = this.disp.get(t.uid)!;
        const color = a.side === 'ally' ? (a.npc ? '#9be38a' : '#8fe9ff') : '#ff6a5a';
        if (ev.weapon === 'beam') {
          this.addFx({ kind: 'beam', dur: 380, x: da.x, y: da.y, x2: dt.x + (ev.hit ? 0 : 0.6), y2: dt.y + (ev.hit ? 0 : -0.5), color });
          sfx('beam');
          await this.ms(200);
        } else {
          this.addFx({ kind: 'torp', dur: 520, x: da.x, y: da.y, x2: dt.x + (ev.hit ? 0 : 0.8), y2: dt.y + (ev.hit ? 0 : 0.7), color });
          sfx('torp');
          await this.ms(500);
        }
        const what = ev.weapon === 'beam' ? '포격' : '어뢰';
        if (ev.hit) {
          dt.shield = Math.max(0, dt.shield - ev.shieldDmg);
          dt.hull = Math.max(0, dt.hull - ev.dmg);
          this.addFx({ kind: 'boom', dur: 450, x: dt.x, y: dt.y, size: ev.weapon === 'torpedo' ? 1 : 0.55 });
          sfx(ev.crit ? 'crit' : ev.dmg ? 'hit' : 'zap', ev.weapon === 'torpedo' ? 0.8 : 0.4);
          if (ev.crit || ev.weapon === 'torpedo') this.quake(ev.crit);
          const parts = [ev.dmg ? `-${ev.dmg}` : '', ev.shieldDmg ? `보호막 -${ev.shieldDmg}` : ''].filter(Boolean).join(' ');
          this.float(t, `${ev.crit ? '치명타! ' : ''}${parts || '0'}`, ev.dmg ? (ev.crit ? '#ffd34a' : '#ffffff') : '#8fc8ff');
          this.log(`${a.name} ${what} → ${t.name} ${ev.dmg ? `선체 ${ev.dmg}` : ''}${ev.shieldDmg ? ` 보호막 ${ev.shieldDmg}` : ''}${ev.sunk ? ' · 격침!' : ''}`);
        } else {
          this.float(t, ev.weapon === 'torpedo' ? '요격·빗나감' : '빗나감', '#a6b2d4');
          sfx('miss');
          this.log(`${a.name} ${what} → ${t.name} 빗나감`);
        }
        await this.ms(300);
        if (ev.sunk) {
          this.addFx({ kind: 'boom', dur: 900, x: dt.x, y: dt.y, size: 1.8 });
          sfx('sunk');
          this.quake(true);
          buzz(60);
          await this.ms(200);
          dt.alpha = 0;
          await this.ms(300);
        }
      } else if (ev.t === 'cmd') {
        this.log(ev.text);
        if (ev.uid) {
          const s = this.ship(ev.uid);
          const d = this.disp.get(s.uid)!;
          d.hull = s.hull;
          d.shield = s.shield;
          this.float(s, ev.id === 'jam' ? '교란!' : '수리', ev.id === 'jam' ? '#ffe05a' : '#7dffb0');
          sfx(ev.id === 'jam' ? 'zap' : 'heal');
        } else this.showBanner(ev.text, 'ally');
        this.renderAll();
        await this.ms(500);
      } else if (ev.t === 'phase') {
        this.shownTurn = ev.turn;
        this.shownSide = ev.side;
        for (const s of this.b.ships) {
          const d = this.disp.get(s.uid)!;
          if (s.side === ev.side && active(s)) d.shield = Math.min(s.maxShield, d.shield + s.regen + (this.b.formation[s.side] === 'box' && inFormation(this.b, s) ? 3 : 0));
        }
        this.log(ev.side === 'enemy' ? '── 적 차례' : `── ${ev.turn}턴 · 우리 차례`);
        this.renderTop();
        this.renderCmd();
        sfx(ev.side === 'enemy' ? 'foe' : 'turn');
        this.showBanner(ev.side === 'enemy' ? '적 차례' : `${ev.turn}턴 · 우리 차례`, ev.side);
        await this.ms(800);
      } else if (ev.t === 'charge') {
        const flag = this.b.ships.find((s) => s.side === 'ally' && s.flag)!;
        this.float(flag, ev.stalled ? '중력 우물: 충전 멈춤' : `도약 충전 ${ev.n}/${ev.need}`, ev.stalled ? '#ffb347' : '#8fe9ff');
        await this.ms(400);
      } else if (ev.t === 'flee') {
        this.showBanner('적 함대가 무너졌다! 달아난다', 'ally');
        this.log('적 함대가 무너져 달아난다');
        await this.ms(800);
      } else if (ev.t === 'jump') {
        this.addFx({ kind: 'flash', dur: 900, x: 0, y: 0 });
        sfx('laser');
        for (const s of this.b.ships) if (s.gone === 'jumped') this.disp.get(s.uid)!.alpha = 0;
        this.log('도약! 함대가 전장을 벗어났다');
        await this.ms(900);
      }
    }
    this.sync();
    this.renderAll();
  }

  private quake(big = false) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    this.cv.classList.remove('quake', 'quake-big');
    void this.cv.offsetWidth;
    this.cv.classList.add(big ? 'quake-big' : 'quake');
    setTimeout(() => this.cv.classList.remove('quake', 'quake-big'), 420);
  }

  /** Brings the drawn ships in line with the true state. */
  private sync() {
    for (const s of this.b.ships) {
      const d = this.disp.get(s.uid)!;
      d.x = s.x;
      d.y = s.y;
      d.hull = s.hull;
      d.shield = s.shield;
      d.alpha = active(s) ? 1 : 0;
      if (s.vx || s.vy) d.ang = Math.atan2(s.vy, s.vx);
    }
  }

  // ───────────────────────────── drawing

  private px(gx: number) {
    return (gx + 1.5) * this.T;
  }

  private draw() {
    const x = this.ctx, T = this.T;
    const cw = (W + 2) * T, ch = (H + 2) * T;
    x.clearRect(0, 0, cw, ch);
    x.drawImage(this.field, 0, 0, cw, ch);
    const now = performance.now();
    const b = this.b;
    const P = (g: number) => this.px(g);

    // momentum: where each ship drifts next turn if it doesn't steer
    for (const s of activeShips(b)) {
      if (!s.vx && !s.vy) continue;
      const d = this.disp.get(s.uid)!;
      if (Math.abs(d.x - s.x) > 0.01 || Math.abs(d.y - s.y) > 0.01) continue;
      arrowLine(x, P(s.x), P(s.y), P(s.x + s.vx), P(s.y + s.vy), s.side === 'ally' ? 'rgba(143,233,255,0.28)' : 'rgba(255,110,90,0.28)', 1.5);
    }

    // jam targets
    if (this.mode === 'jam') {
      for (const t of jamTargets(b)) ring(x, P(t.x), P(t.y), T * 0.62, '#ffe05a', 2, now);
    }

    // threat preview of a hovered or pinned enemy
    const hs = this.hover ? this.shipAtCell(...this.hover) : undefined;
    const threat = hs?.side === 'enemy' ? hs : this.pinned;
    if (threat && active(threat) && this.mode !== 'aim') {
      const nx = threat.x + threat.vx, ny = threat.y + threat.vy;
      const r = Math.max(0, ...threat.weapons.map((w) => w.range));
      x.fillStyle = 'rgba(255,80,60,0.08)';
      x.strokeStyle = 'rgba(255,110,90,0.55)';
      x.setLineDash([5, 5]);
      x.beginPath();
      x.arc(P(nx), P(ny), (r + 0.5) * T, 0, Math.PI * 2);
      x.fill();
      x.stroke();
      x.setLineDash([]);
      ringDot(x, P(nx), P(ny), T * 0.22, 'rgba(255,110,90,0.8)');
    }

    // selected ship: reachable cells and the hovered course
    const s = this.sel;
    if (s && this.mode === 'idle' && !s.moved) {
      const px0 = s.x + s.vx, py0 = s.y + s.vy;
      for (const o of this.opts) {
        const col = o.res.crash ? 'rgba(255,90,70,0.22)' : o.res.left ? 'rgba(125,255,176,0.18)' : 'rgba(80,160,255,0.26)';
        x.fillStyle = col;
        x.fillRect((o.x + 1) * T + 2, (o.y + 1) * T + 2, T - 4, T - 4);
      }
      ringDot(x, P(px0), P(py0), T * 0.2, 'rgba(255,255,255,0.75)');
      label(x, '관성', P(px0), P(py0) - T * 0.32, 'rgba(255,255,255,0.75)', T);
      const o = this.hover ? this.opts.find((q) => q.x === this.hover![0] && q.y === this.hover![1]) : undefined;
      if (o) {
        const r = o.res;
        x.strokeStyle = r.crash ? '#ff6a5a' : r.left ? '#7dffb0' : '#ffffff';
        x.lineWidth = 2;
        x.setLineDash([6, 4]);
        x.beginPath();
        x.moveTo(P(s.x), P(s.y));
        for (const [cx, cy] of r.path.slice(1)) x.lineTo(P(cx), P(cy));
        x.stroke();
        x.setLineDash([]);
        if (!r.left && !r.crash) {
          arrowLine(x, P(r.x), P(r.y), P(r.x + r.vx), P(r.y + r.vy), '#ffd34a', 2.5);
          label(x, '다음 턴 관성', P(r.x + r.vx), P(r.y + r.vy) + T * 0.45, '#ffd34a', T);
          // what we could shoot from there
          const reach = Math.max(0, ...s.weapons.map((w) => w.range));
          x.strokeStyle = 'rgba(143,233,255,0.45)';
          x.setLineDash([3, 5]);
          x.beginPath();
          x.arc(P(r.x), P(r.y), (reach + 0.5) * T, 0, Math.PI * 2);
          x.stroke();
          x.setLineDash([]);
          for (const t of activeShips(b).filter((q) => q.side === 'enemy')) {
            if (s.weapons.some((w) => shot(b, s, w, t, r.x, r.y, r.x - s.x, r.y - s.y).ok)) reticle(x, P(t.x), P(t.y), T * 0.5, 'rgba(255,120,100,0.7)');
          }
        }
        const note = r.crash ? '충돌!' : r.left ? '이탈' : r.pulls.length ? r.pulls.map((p) => `${p.body.name} 중력 ${arrow(p.dx, p.dy)}`).join(' · ') : `속도 ${Math.max(Math.abs(r.vx), Math.abs(r.vy))}`;
        label(x, note, P(o.x), P(o.y) - T * 0.55, r.crash ? '#ff8a7a' : '#c9b6ff', T);
      }
    }

    // aiming: valid targets with hit chances, torpedo arc
    if (s && this.mode === 'aim') {
      const w = s.weapons[this.wi];
      if (w) {
        x.strokeStyle = 'rgba(143,233,255,0.5)';
        x.setLineDash([3, 5]);
        x.beginPath();
        x.arc(P(s.x), P(s.y), (w.range + 0.5) * T, 0, Math.PI * 2);
        x.stroke();
        x.setLineDash([]);
        if (w.kind === 'torpedo') {
          const ang = s.vx || s.vy ? Math.atan2(s.vy, s.vx) : Math.atan2(s.hy, s.hx);
          x.fillStyle = 'rgba(255,211,138,0.12)';
          x.beginPath();
          x.moveTo(P(s.x), P(s.y));
          x.arc(P(s.x), P(s.y), (w.range + 0.5) * T, ang - Math.PI / 3, ang + Math.PI / 3);
          x.closePath();
          x.fill();
        }
        for (const t of activeShips(b).filter((q) => q.side === 'enemy')) {
          const f = shot(b, s, w, t);
          if (!f.ok) {
            if (euclid(s.x, s.y, t.x, t.y) <= w.range + 0.5 && f.why) label(x, f.why, P(t.x), P(t.y) - T * 0.6, 'rgba(255,255,255,0.55)', T);
            continue;
          }
          const hot = this.hover && this.hover[0] === t.x && this.hover[1] === t.y;
          reticle(x, P(t.x), P(t.y), T * (hot ? 0.62 : 0.52), hot ? '#ffffff' : '#ff7a6a', now);
          label(x, `${f.hit}% · ${f.dmg}`, P(t.x), P(t.y) - T * 0.68, hot ? '#ffffff' : '#ffb0a0', T, true);
          if (hot) {
            const lof = lineOfFire(b, s.x, s.y, t.x, t.y);
            x.strokeStyle = 'rgba(255,255,255,0.35)';
            x.setLineDash([2, 4]);
            x.beginPath();
            x.moveTo(P(s.x), P(s.y));
            x.lineTo(P(t.x), P(t.y));
            x.stroke();
            x.setLineDash([]);
            if (lof.rocks) label(x, `소행성 ${lof.rocks}개 사이 · 명중 -${Math.min(2, lof.rocks) * 8}`, (P(s.x) + P(t.x)) / 2, (P(s.y) + P(t.y)) / 2, '#d8b48a', T);
          }
        }
      }
    }

    // formation radius around our flagship
    const flag = flagOf(b, 'ally');
    if (flag && b.formation.ally !== 'none' && this.shownSide === 'ally') {
      const d = this.disp.get(flag.uid)!;
      x.strokeStyle = 'rgba(143,233,255,0.18)';
      x.setLineDash([2, 6]);
      x.strokeRect(P(d.x) - 2.5 * T, P(d.y) - 2.5 * T, 5 * T, 5 * T);
      x.setLineDash([]);
    }

    // ships
    for (const sh of b.ships) {
      const d = this.disp.get(sh.uid)!;
      if (d.alpha <= 0) continue;
      const cx = P(d.x), cy = P(d.y);
      const size = T * ({ drone: 0.55, raider: 0.78, corvette: 0.78, cutter: 0.8, freighter: 0.95, gunship: 1, crowship: 1.1, dawn: 0.95 } as Record<string, number>)[sh.cls] || T * 0.88;
      const doneDim = sh.side === 'ally' && !sh.npc && sh.fired && this.shownSide === 'ally' && this.mode !== 'over';
      x.globalAlpha = d.alpha * (doneDim ? 0.55 : 1);
      // side marker
      x.strokeStyle = sh.side === 'ally' ? (sh.npc ? 'rgba(155,227,138,0.7)' : 'rgba(79,208,255,0.75)') : 'rgba(255,90,74,0.75)';
      x.lineWidth = 1.5;
      x.beginPath();
      x.ellipse(cx, cy + T * 0.08, T * 0.44, T * 0.3, 0, 0, Math.PI * 2);
      x.stroke();
      if (this.sel === sh) ring(x, cx, cy, T * 0.55, '#8fe9ff', 2.5, now);
      drawShip(x, sh.cls, cx, cy, d.ang, size, d.thrust > 0);
      if (sh.flag) label(x, '♛', cx + T * 0.36, cy - T * 0.3, sh.side === 'ally' ? '#ffd38a' : '#ff9a7a', T);
      if (sh.jam) label(x, '⚡', cx - T * 0.38, cy - T * 0.3, '#ffe05a', T);
      // bars
      const bw = T * 0.8, bx = cx - bw / 2, by = cy + T * 0.36;
      x.fillStyle = 'rgba(0,0,0,0.7)';
      x.fillRect(bx - 1, by - 1, bw + 2, 8);
      x.fillStyle = '#5ab4ff';
      x.fillRect(bx, by, bw * (sh.maxShield ? d.shield / sh.maxShield : 0), 2.5);
      const hp = d.hull / sh.maxHull;
      x.fillStyle = hp <= 0.3 ? '#ffb347' : sh.side === 'ally' ? '#5ee08a' : '#ff6a5a';
      x.fillRect(bx, by + 3.5, bw * Math.max(0, hp), 3);
      x.globalAlpha = 1;
    }

    // effects
    this.fx = this.fx.filter((f) => now - f.t0 < f.dur);
    for (const f of this.fx) {
      const k = (now - f.t0) / f.dur;
      if (f.kind === 'beam') {
        x.globalAlpha = 1 - k;
        x.strokeStyle = f.color!;
        x.lineWidth = 3;
        x.shadowColor = f.color!;
        x.shadowBlur = 12;
        x.beginPath();
        x.moveTo(P(f.x), P(f.y));
        x.lineTo(P(f.x2!), P(f.y2!));
        x.stroke();
        x.lineWidth = 1;
        x.strokeStyle = '#ffffff';
        x.stroke();
        x.shadowBlur = 0;
        x.globalAlpha = 1;
      } else if (f.kind === 'torp') {
        const tx = f.x + (f.x2! - f.x) * k, ty = f.y + (f.y2! - f.y) * k;
        const bx0 = f.x + (f.x2! - f.x) * Math.max(0, k - 0.25), by0 = f.y + (f.y2! - f.y) * Math.max(0, k - 0.25);
        x.strokeStyle = 'rgba(255,211,138,0.6)';
        x.lineWidth = 2;
        x.beginPath();
        x.moveTo(P(bx0), P(by0));
        x.lineTo(P(tx), P(ty));
        x.stroke();
        x.fillStyle = '#fff3c8';
        x.beginPath();
        x.arc(P(tx), P(ty), 3.5, 0, Math.PI * 2);
        x.fill();
      } else if (f.kind === 'boom') {
        const R = T * (f.size ?? 1) * (0.3 + k * 0.7);
        x.globalAlpha = 1 - k;
        x.fillStyle = radial(x, P(f.x), P(f.y), R, ['#ffffff', '#ffd38a', '#ff6a3a', 'rgba(120,30,10,0)']);
        x.beginPath();
        x.arc(P(f.x), P(f.y), R, 0, Math.PI * 2);
        x.fill();
        x.globalAlpha = 1;
      } else if (f.kind === 'text') {
        x.globalAlpha = Math.min(1, (1 - k) * 2);
        label(x, f.text!, P(f.x), P(f.y) - T * 0.5 - k * T * 0.8, f.color!, T, true);
        x.globalAlpha = 1;
      } else if (f.kind === 'flash') {
        x.fillStyle = `rgba(220,240,255,${(1 - k) * 0.8})`;
        x.fillRect(0, 0, cw, ch);
      }
    }

    // banner
    if (this.banner) {
      const k = (now - this.banner.t0) / (this.fast ? 500 : 900);
      if (k >= 1) this.banner = null;
      else {
        const a = k < 0.15 ? k / 0.15 : k > 0.75 ? (1 - k) / 0.25 : 1;
        x.globalAlpha = a;
        const g = x.createLinearGradient(0, 0, cw, 0);
        const c = this.banner.side === 'enemy' ? '130,26,26' : '20,70,120';
        g.addColorStop(0, `rgba(${c},0)`);
        g.addColorStop(0.25, `rgba(${c},0.88)`);
        g.addColorStop(0.75, `rgba(${c},0.88)`);
        g.addColorStop(1, `rgba(${c},0)`);
        x.fillStyle = g;
        x.fillRect(0, ch / 2 - T * 0.7, cw, T * 1.4);
        x.font = `800 ${Math.round(T * 0.55)}px Pretendard, 'Noto Sans KR', sans-serif`;
        x.textAlign = 'center';
        x.textBaseline = 'middle';
        x.fillStyle = '#ffffff';
        x.fillText(this.banner.text, cw / 2, ch / 2);
        x.textBaseline = 'alphabetic';
        x.globalAlpha = 1;
      }
    }
  }
}

// ───────────────────────────── drawing helpers

function lerpAng(a: number, b: number, t: number) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}

function arrow(dx: number, dy: number) {
  const a = ['→', '↘', '↓', '↙', '←', '↖', '↑', '↗'];
  const i = Math.round(((Math.atan2(dy, dx) + Math.PI * 2) % (Math.PI * 2)) / (Math.PI / 4)) % 8;
  return a[i] + (Math.max(Math.abs(dx), Math.abs(dy)) > 1 ? '×2' : '');
}

function arrowLine(x: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, color: string, w: number) {
  const ang = Math.atan2(y1 - y0, x1 - x0);
  x.strokeStyle = color;
  x.fillStyle = color;
  x.lineWidth = w;
  x.beginPath();
  x.moveTo(x0, y0);
  x.lineTo(x1 - Math.cos(ang) * 6, y1 - Math.sin(ang) * 6);
  x.stroke();
  x.beginPath();
  x.moveTo(x1, y1);
  x.lineTo(x1 - Math.cos(ang - 0.45) * 10, y1 - Math.sin(ang - 0.45) * 10);
  x.lineTo(x1 - Math.cos(ang + 0.45) * 10, y1 - Math.sin(ang + 0.45) * 10);
  x.closePath();
  x.fill();
}

function ring(x: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string, w: number, now: number) {
  x.strokeStyle = color;
  x.lineWidth = w;
  x.globalAlpha = 0.6 + 0.4 * Math.sin(now / 200);
  x.beginPath();
  x.arc(cx, cy, r, 0, Math.PI * 2);
  x.stroke();
  x.globalAlpha = 1;
}

function ringDot(x: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string) {
  x.strokeStyle = color;
  x.lineWidth = 2;
  x.setLineDash([3, 3]);
  x.beginPath();
  x.arc(cx, cy, r, 0, Math.PI * 2);
  x.stroke();
  x.setLineDash([]);
}

function reticle(x: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string, now = 0) {
  x.strokeStyle = color;
  x.lineWidth = 2;
  x.save();
  x.translate(cx, cy);
  x.rotate(now / 1500);
  for (let i = 0; i < 4; i++) {
    x.rotate(Math.PI / 2);
    x.beginPath();
    x.arc(0, 0, r, -0.5, 0.5);
    x.stroke();
  }
  x.restore();
}

function label(x: CanvasRenderingContext2D, text: string, cx: number, cy: number, color: string, T: number, bold = false) {
  x.font = `${bold ? 800 : 600} ${Math.max(11, Math.round(T * (bold ? 0.3 : 0.24)))}px Pretendard, 'Noto Sans KR', sans-serif`;
  x.textAlign = 'center';
  x.lineWidth = 3;
  x.strokeStyle = 'rgba(0,0,0,0.75)';
  x.strokeText(text, cx, cy);
  x.fillStyle = color;
  x.fillText(text, cx, cy);
}

function radial(x: CanvasRenderingContext2D, cx: number, cy: number, r: number, cols: string[]) {
  const g = x.createRadialGradient(cx, cy, 0, cx, cy, Math.max(1, r));
  cols.forEach((c, i) => g.addColorStop(i / (cols.length - 1), c));
  return g;
}
