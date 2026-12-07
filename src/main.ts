import './style.css';
import type { Body, Contract, CrewId, GameState, GoodId, Scene, SceneNode, UnitKey, UpgradeId } from './types';
import { CREW, CREW_ORDER, CAPTAIN_NAME } from './data/crew';
import { DISCOVERIES, ECON, FACTIONS, GOODS, PRICES, RANKS, UPGRADES } from './data/economy';
import { BODY_BY_ID, KIND_NAME, SYSTEMS, SYSTEM_BY_ID, SYSTEM_OF, lightYears } from './data/stars';
import {
  aboard, acceptContract, apply, arrivalScenes, buyUpgrade, canBuyGood, canJump, caps, cargoFree, cargoUsed, check, clearSave,
  contractBoard, crewTalk, dockAutoScenes, dockNews, foodPerDay, isStranded, jump, jumpCost, jumpRange, leads, load, markDone,
  moveTo, newGame, pickTravelEvent, price, rank, rescue, save, sellData, sellPrice, skim, skimAmount, skimDays, storyBodies,
  survey, surveyDays, surveyScenes, surveyValue, upgradeBlock, upgradePrice, BROKER_RATE, ODD_JOB, oddJob, nextLevel, bountyHere, completeBounty,
  convoyAmbush, convoyLost, SCENE_BY_ID,
} from './state';
import { runFleet } from './fleet/ui';
import { buyEscort, escortBlock, escortRepairCost, maxEscorts, nextEscortFame, repairEscort, sellEscort } from './fleet/outcome';
import { ESCORTS, HULLS } from './fleet/ships';
import { type BattleOpts, runBattle } from './battle/ui';
import { CLASSES, MAX_LEVEL, SKILLS, XP_PER_LEVEL, statsAt } from './battle/units';
import { StarMap } from './map';
import { portrait } from './art/portraits';
import { academyScene, brokerScene, contractsScene, dockScene, marketScene, planetArt, prewarmArt, shipyardScene, stationExterior, supplyScene, tavernScene } from './art/scenes';

let S: GameState = newGame();
let view: 'map' | 'station' = 'map';
let busy = false;

const $ = <T extends HTMLElement = HTMLElement>(sel: string) => document.querySelector(sel) as T;
const esc = (t: string) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const paras = (t: string) => t.split('\n').map((l) => `<p>${esc(l) || '&nbsp;'}</p>`).join('');
const ly1 = (n: number) => n.toFixed(1);
const hash = (t: string) => [...t].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 2147483647, 7) || 1;
/** Face image for a crew id or speaker name; falls back to an initial. */
const face = (who: string, fallback: string, cls = '') => {
  const svg = portrait(who);
  return svg ? `<span class="portrait img ${cls}">${svg}</span>` : `<span class="portrait ${cls}">${esc(fallback)}</span>`;
};
const art = (svg: string, cls = '') => `<div class="card-art ${cls}">${svg}</div>`;

$('#app').innerHTML = `
<div class="shell">
  <header class="topbar">
    <div class="brand">대우주항해시대<span>에코의 항로</span></div>
    <div class="stats" id="stats"></div>
    <div class="top-actions">
      <button class="ghost" id="btn-journal">항해일지</button>
      <button class="ghost" id="btn-menu">메뉴</button>
    </div>
  </header>
  <main class="main">
    <section class="view">
      <div class="map-wrap"><canvas id="map"></canvas></div>
      <div class="map-legend">별의 위치: 실제 적경(방향)과 태양으로부터의 거리 · 점선: 지금 도약할 수 있는 별 · 네모: 정거장</div>
      <div class="port" id="station" hidden></div>
    </section>
    <aside class="side">
      <div class="panel" id="leads"></div>
      <div class="panel" id="system"></div>
      <div class="panel" id="target"></div>
      <div class="panel" id="contracts"></div>
      <div class="panel" id="crew"></div>
    </aside>
  </main>
  <div class="toasts" id="toasts"></div>
  <div class="overlay" id="dialogue" hidden></div>
  <div class="overlay" id="modal" hidden></div>
  <div class="overlay title-screen" id="title" hidden></div>
</div>`;

const map = new StarMap($<HTMLCanvasElement>('#map'), () => S);
map.onSelect = () => renderTarget();
map.onBody = (id) => openBody(id);

// ───────────────────────────── HUD

function bar(v: number, max: number, cls: string) {
  const pct = Math.round((Math.max(0, v) / max) * 100);
  return `<span class="bar ${cls}${pct <= 25 ? ' low' : ''}"><i style="width:${Math.min(100, pct)}%"></i></span>`;
}

function renderStats() {
  const r = S.res;
  const c = caps(S);
  $('#stats').innerHTML = `
    <div class="stat"><label>항해</label><b>${S.day}일째</b></div>
    <div class="stat"><label>크레딧</label><b>${r.credits.toLocaleString()}</b></div>
    <div class="stat"><label>연료</label><b>${r.fuel}<small>/${c.fuel}</small></b>${bar(r.fuel, c.fuel, 'fuel')}</div>
    <div class="stat"><label>식량</label><b>${r.food}<small>/${c.food}</small></b>${bar(r.food, c.food, 'food')}</div>
    <div class="stat"><label>선체</label><b>${r.hull}<small>/${c.hull}</small></b>${bar(r.hull, c.hull, 'hull')}</div>
    <div class="stat"><label>화물</label><b>${cargoUsed(S)}<small>/${c.cargo}</small></b></div>
    <div class="stat"><label>도약</label><b>${jumpRange(S)}<small>광년</small></b></div>
    <div class="stat"><label>${esc(rank(S).name)}</label><b>명성 ${S.fame}</b></div>`;
}

function renderLeads() {
  $('#leads').innerHTML = `<h3>이야기 실마리</h3><ul class="leads">${leads(S).map((l) => `<li class="${l.done === undefined ? '' : l.done ? 'key done' : 'key'}">${l.done === undefined ? '' : l.done ? '✓ ' : '○ '}${esc(l.text)}</li>`).join('')}</ul>`;
}

function bodyBadges(b: Body) {
  const out: string[] = [];
  if (b.station) out.push(`<span class="tag" style="--c:${FACTIONS[b.station.faction].color}">${esc(b.station.name)}</span>`);
  if (S.surveyed.includes(b.id)) out.push('<span class="tag ok">탐사 완료</span>');
  if (b.skim) out.push(`<span class="tag fuel">${b.skim === 'gas' ? '수소 채집' : '얼음 채집'}</span>`);
  if (aboard(S, 'noa') && storyBodies(S).has(b.id)) out.push('<span class="tag story">✦ 노래가 들려</span>');
  return out.join(' ');
}

function renderSystem() {
  const sys = SYSTEM_BY_ID[S.system];
  const rows = sys.bodies.map((b) => {
    const here = S.body === b.id;
    const surveyed = S.surveyed.includes(b.id);
    const btns: string[] = [];
    if (b.station) btns.push(here ? `<button class="primary" data-dock="${b.id}">정거장 열기</button>` : `<button data-move="${b.id}">입항 (1일)</button>`);
    else if (!here) btns.push(`<button data-move="${b.id}">이동 (1일)</button>`);
    if (!surveyed) btns.push(`<button data-survey="${b.id}">탐사 (${surveyDays(S, b)}일 · ${surveyValue(S, b)})</button>`);
    if (b.skim) btns.push(`<button data-skim="${b.id}" ${S.res.fuel >= caps(S).fuel ? 'disabled' : ''}>연료 채집 (${skimDays(b)}일 · +${skimAmount(S, b)})</button>`);
    return `<li class="body${here ? ' here' : ''}">
      <div class="body-head"><button class="link" data-info="${b.id}">${esc(b.name)}</button><small>${KIND_NAME[b.kind]}${here ? ' · 현재 위치' : ''}</small></div>
      <div class="badges">${bodyBadges(b)}</div>
      <div class="btns">${btns.join('')}</div>
    </li>`;
  }).join('');
  $('#system').innerHTML = `<h3>현재 항성계</h3>
    <p class="loc">${esc(sys.name)} <small>${esc(sys.nameEn)} · ${esc(sys.spectral)}</small></p>
    <p class="desc">${esc(sys.facts)}</p>
    <ul class="bodies">${rows}</ul>
    ${isStranded(S) && !busy ? '<p class="warn">연료가 바닥났고 이곳엔 채집할 곳도 없다.</p><button class="danger block" id="btn-rescue">구조 요청</button>' : ''}`;
  const P = $('#system');
  P.querySelectorAll<HTMLButtonElement>('[data-move]').forEach((b) => (b.onclick = () => doMove(b.dataset.move!)));
  P.querySelectorAll<HTMLButtonElement>('[data-dock]').forEach((b) => (b.onclick = () => showStation()));
  P.querySelectorAll<HTMLButtonElement>('[data-survey]').forEach((b) => (b.onclick = () => doSurvey(b.dataset.survey!)));
  P.querySelectorAll<HTMLButtonElement>('[data-skim]').forEach((b) => (b.onclick = () => doSkim(b.dataset.skim!)));
  P.querySelectorAll<HTMLButtonElement>('[data-info]').forEach((b) => (b.onclick = () => openBody(b.dataset.info!)));
  $('#btn-rescue')?.addEventListener('click', () => doRescue());
}

function renderTarget() {
  const id = map.selected;
  if (!id || id === S.system) {
    $('#target').innerHTML = `<h3>항성도</h3><p class="hint">별을 누르면 정보와 도약 비용이 보입니다. 지금 엔진으로는 ${jumpRange(S)}광년까지 한 번에 뛸 수 있습니다.</p>
      <p class="hint">마우스 휠이나 오른쪽 위 단추로 은하 전체까지 멀리 보거나, 별 하나의 항성계까지 가까이 볼 수 있습니다.</p>
      <button class="ghost block" id="btn-peek">지금 있는 항성계 들여다보기</button>`;
    $('#btn-peek').onclick = () => map.focusSystem(S.system);
    return;
  }
  const sys = SYSTEM_BY_ID[id];
  const c = jumpCost(S, id);
  const can = canJump(S, id);
  const stations = sys.bodies.filter((b) => b.station).map((b) => b.station!.name);
  const surveyedN = sys.bodies.filter((b) => S.surveyed.includes(b.id)).length;
  $('#target').innerHTML = `<h3>선택한 별</h3>
    <p class="loc">${esc(sys.name)} <small>${esc(sys.nameEn)}</small>${S.visited.includes(id) ? '' : ' <span class="tag unknown">미방문</span>'}</p>
    <p class="meta">${esc(sys.spectral)} · ${esc(sys.constellation)} · 태양에서 ${sys.dist}광년 · 적위 ${sys.dec > 0 ? '+' : ''}${sys.dec}°</p>
    <p class="desc">${esc(sys.facts)}</p>
    <p class="meta">천체 ${sys.bodies.length}곳 (탐사 ${surveyedN})${stations.length ? ` · 정거장: ${stations.map(esc).join(', ')}` : ' · 정거장 없음'}${sys.flare ? ' · <span class="warn-inline">플레어 별</span>' : ''}</p>
    <p class="cost">여기서 ${ly1(c.ly)}광년 · ${c.days}일 · 연료 ${c.fuel} · 식량 ${c.food}</p>
    ${can.ok ? '<button class="primary block" id="btn-jump">도약</button>' : `<p class="warn">${esc(can.reason ?? '')}</p>`}
    <button class="ghost block" id="btn-peek">항성계 들여다보기</button>`;
  $('#btn-jump')?.addEventListener('click', () => doJump(id));
  $('#btn-peek').onclick = () => map.focusSystem(id);
}

function renderContracts() {
  if (!S.contracts.length) {
    $('#contracts').innerHTML = '<h3>맡은 의뢰</h3><p class="hint">정거장 의뢰 게시판에서 일을 맡을 수 있다.</p>';
    return;
  }
  $('#contracts').innerHTML = `<h3>맡은 의뢰</h3><ul class="contracts">${S.contracts.map((c) => {
    const left = c.deadline - S.day;
    const where = c.kind === 'survey' ? SYSTEM_BY_ID[SYSTEM_OF[c.body!]].name : c.kind === 'bounty' ? SYSTEM_BY_ID[c.system!].name : SYSTEM_BY_ID[SYSTEM_OF[c.to!]].name;
    const warn = c.kind === 'escort' ? (c.ambushed ? ' · 매복 격퇴함' : ' · 도중에 매복 위험') : '';
    const raid = c.kind === 'bounty' && c.system === S.system ? `<button class="danger block" data-raid="${c.id}">은신처 습격</button>` : '';
    return `<li><b>${esc(c.title)}</b><small>${esc(where)} · 보수 ${c.reward} · <span class="${left < 6 ? 'warn-inline' : ''}">${left}일 남음</span>${warn}</small>${raid}</li>`;
  }).join('')}</ul>`;
  $('#contracts').querySelectorAll<HTMLButtonElement>('[data-raid]').forEach((b) => (b.onclick = async () => {
    const c = S.contracts.find((x) => x.id === b.dataset.raid);
    if (!c || busy) return;
    await bountyRaid(c);
    await afterScenes();
  }));
}

function trustPips(v: number) {
  const n = Math.max(0, Math.min(5, Math.round(v / 2)));
  return `<span class="pips">${'<i class="on"></i>'.repeat(n)}${'<i></i>'.repeat(5 - n)}</span>`;
}

const lvBadge = (k: UnitKey) => `<span class="lv-badge" title="전투 레벨">Lv ${S.lv[k].lv}</span>`;

function renderCrew() {
  const order = [...CREW_ORDER.filter((id) => aboard(S, id)), ...CREW_ORDER.filter((id) => !aboard(S, id))];
  const captain = `<button class="crew-card" data-captain="1" style="--c:#ffd38a">${face('hero', '함')}
    <div><b>${CAPTAIN_NAME} <small class="inline">(당신)</small></b><small>${esc(CLASSES.captain.role)} · 기술 ${SKILLS.rally.name}</small></div>${lvBadge('captain')}</button>`;
  $('#crew').innerHTML = `<h3>여명호 승무원</h3>${captain}${order.map((id) => {
    if (!aboard(S, id)) return '<div class="crew-card empty"><span class="portrait">?</span><div><b>빈 자리</b><small>아직 만나지 못한 동료</small></div></div>';
    const c = CREW[id];
    return `<button class="crew-card" data-crew="${id}" style="--c:${c.color}">
      ${face(id, c.portrait)}
      <div><b>${c.name}</b><small>${c.role} · ${esc(c.perk)}</small>${trustPips(S.affinity[id])}</div>
      ${crewTalk(S, id) ? '<span class="talk-dot">대화</span>' : ''}${lvBadge(id)}
    </button>`;
  }).join('')}`;
  $('#crew').querySelectorAll<HTMLButtonElement>('[data-crew]').forEach((b) => (b.onclick = () => openCrew(b.dataset.crew as CrewId)));
  $('#crew').querySelector<HTMLButtonElement>('[data-captain]')!.onclick = openCaptain;
  if (S.fleet.length || maxEscorts(S)) {
    $('#crew').insertAdjacentHTML('beforeend', `<h3 class="sub">호위 함대 <small>${S.fleet.length}/${maxEscorts(S)}척</small></h3>${S.fleet.map((e) => `<div class="escort-row"><b>${esc(e.name)}</b><small>${HULLS[e.cls].name}</small>${bar(e.hull, HULLS[e.cls].hull, 'hull')}</div>`).join('') || '<p class="hint">조선소에서 호위함을 들일 수 있다.</p>'}`);
  }
}

function refresh() {
  map.hint = new Set(aboard(S, 'noa') ? [...storyBodies(S)].map((b) => SYSTEM_OF[b]) : []);
  map.hintBodies = new Set(aboard(S, 'noa') ? [...storyBodies(S)] : []);
  renderStats();
  renderLeads();
  renderSystem();
  renderTarget();
  renderContracts();
  renderCrew();
  if (view === 'station') renderStation();
}

function toast(items: string[]) {
  const box = $('#toasts');
  for (const t of items) {
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = t;
    box.appendChild(el);
    setTimeout(() => el.classList.add('out'), 2800);
    setTimeout(() => el.remove(), 3400);
  }
}

// ───────────────────────────── dialogue

function speakerHtml(node: SceneNode) {
  if (!node.speaker) return '';
  const c = CREW[node.speaker as CrewId];
  if (c) return `<div class="speaker" style="--c:${c.color}">${face(node.speaker, c.portrait, 'talk')}<b>${c.name}</b><small>${c.role}</small></div>`;
  return `<div class="speaker other">${face(node.speaker, node.speaker.slice(0, 1), 'talk')}<b>${esc(node.speaker)}</b></div>`;
}

/** Result of the last battle a scene choice started (bounty raids read it). */
type BattleResult = { id: string; win: boolean };
let lastBattle: BattleResult | null = null;

function playScene(sc: Scene, prefix = '', picture = '', battleOpts: BattleOpts = {}): Promise<void> {
  return new Promise((resolve) => {
    busy = true;
    markDone(S, sc);
    const box = $('#dialogue');
    box.hidden = false;
    const finish = () => {
      box.hidden = true;
      busy = false;
      save(S);
      refresh();
      resolve();
    };
    const show = (id: string | undefined, guard = 0) => {
      const node = id ? sc.nodes[id] : undefined;
      if (!node || guard > 50) return finish();
      if (node.cond && !check(S, node.cond)) return show(node.elseNext ?? node.next, guard + 1);
      const notes = apply(S, node.effect);
      refresh();
      const visible = (node.choices ?? []).filter((ch) => check(S, ch.cond) || ch.lockedHint);
      const open = visible.filter((ch) => check(S, ch.cond));
      const choiceHtml = open.length
        ? visible.map((ch, i) => {
            const ok = check(S, ch.cond);
            return `<button class="choice${ok ? '' : ' locked'}" data-i="${i}" ${ok ? '' : 'disabled'}>${esc(ch.text)}${ok ? '' : `<small>${esc(ch.lockedHint ?? '')}</small>`}</button>`;
          }).join('')
        : `<button class="choice cont" data-cont="1">${node.next ? '계속' : '닫기'} ▸</button>`;
      box.innerHTML = `<div class="dialogue">
        <div class="scene-title">${esc(prefix)}${esc(sc.title)}</div>
        ${picture && id === sc.start ? art(picture, 'wide') : ''}
        ${speakerHtml(node)}
        <div class="text">${paras(node.text)}</div>
        ${notes.length ? `<div class="notes">${notes.map((n) => `<span>${esc(n)}</span>`).join('')}</div>` : ''}
        <div class="choices">${choiceHtml}</div>
      </div>`;
      box.querySelectorAll<HTMLButtonElement>('.choice').forEach((b) => {
        b.onclick = async () => {
          if (b.dataset.cont) return show(node.next);
          const ch = visible[Number(b.dataset.i)];
          toast(apply(S, ch.effect));
          if (ch.battle) {
            box.hidden = true;
            const o = await runBattle(S, ch.battle, battleOpts);
            lastBattle = { id: ch.battle, win: o.win };
            box.hidden = false;
            save(S);
            refresh();
            return show(o.win ? ch.next : (ch.lose ?? ch.next));
          }
          if (ch.fleet) {
            box.hidden = true;
            const o = await runFleet(S, ch.fleet);
            lastBattle = { id: ch.fleet, win: o.win };
            box.hidden = false;
            save(S);
            refresh();
            return show(o.win ? ch.next : (ch.lose ?? ch.next));
          }
          show(ch.next);
        };
      });
      (box.querySelector('.choice:not([disabled])') as HTMLButtonElement | null)?.focus();
    };
    show(sc.start);
  });
}

/** One-node informational popup through the dialogue box. */
function notice(title: string, text: string, notes: string[] = [], picture = ''): Promise<void> {
  return playScene({ id: `_n${Date.now()}`, title, trigger: 'travel', once: false, start: 'a', nodes: { a: { text } } }, '', picture).then(() => toast(notes));
}

async function playAll(scenes: Scene[]) {
  for (const sc of scenes) {
    await playScene(sc);
    if (S.res.hull <= 0) return;
  }
}

async function afterScenes() {
  if (S.res.hull <= 0) return doRescue(true);
  if (S.chapterEnded && !S.flags.includes('end_shown')) {
    S.flags.push('end_shown');
    save(S);
    openEnding();
  }
}

// ───────────────────────────── actions

async function doJump(id: string) {
  if (busy || !canJump(S, id).ok) return;
  busy = true;
  view = 'map';
  $('#station').hidden = true;
  const from = S.system;
  const event = pickTravelEvent(S);
  map.selected = null;
  await new Promise<void>((r) => map.animateJump(from, id, r));
  const notes = jump(S, id);
  busy = false;
  save(S);
  refresh();
  toast(notes);
  if (event) await playScene(event, '도약 중 · ');
  if (S.res.hull <= 0) return afterScenes();
  await playAll(arrivalScenes(S));
  const bounty = bountyHere(S);
  if (bounty && S.res.hull > 0) await bountyRaid(bounty);
  const convoy = convoyAmbush(S);
  if (convoy && S.res.hull > 0) {
    lastBattle = null;
    await playScene(SCENE_BY_ID.convoy_ambush, `${convoy.title} · `);
    const fought = lastBattle as BattleResult | null;
    if (fought?.win) convoy.ambushed = true;
    else toast(convoyLost(S, convoy));
    save(S);
    refresh();
  }
  await afterScenes();
}

/** A bounty target hides in this system: raid now or come back later. */
async function bountyRaid(c: Contract) {
  const name = c.title.match(/「(.+?)」/)?.[1] ?? '해적 두목';
  lastBattle = null;
  await playScene({
    id: `_bounty${Date.now()}`, title: `현상범의 은신처 · ${SYSTEM_BY_ID[S.system].name}`, trigger: 'arrive', once: false, start: 'a',
    nodes: {
      a: {
        text: `센서에 희미한 신호가 걸렸다. 현상금이 걸린 해적 두목 「${name}」 일당이 이 항성계의 바위 그늘에 숨어 있다.\n은신처 입구는 하나뿐이다. 지금 들이치면 놓치지 않는다. 대신 녀석들도 목숨을 걸고 싸울 것이다.`,
        choices: [
          { text: '은신처를 습격한다', battle: 'bounty', next: 'win', lose: 'lose' },
          { text: '아직은 때가 아니다 (의뢰 기한 안에 다시 오면 된다)' },
        ],
      },
      win: { text: `「${name}」이(가) 무기를 내려놓았다. 일당을 묶어 화물칸에 가두고 의뢰를 맡긴 정거장에 연락하자, 현상금이 곧바로 송금되었다.` },
      lose: { text: `「${name}」 일당의 반격이 매서웠다. 간신히 여명호로 물러났다. 의뢰 기한이 남아 있다면 숨을 고르고 다시 도전할 수 있다.` },
    },
  }, '', '', { bossName: name });
  const fought = lastBattle as BattleResult | null; // set by the scene's battle choice
  if (fought?.win && S.contracts.includes(c)) {
    toast(completeBounty(S, c));
    save(S);
    refresh();
  }
}

async function doMove(body: string) {
  if (busy) return;
  toast(moveTo(S, body));
  save(S);
  refresh();
  if (BODY_BY_ID[body].station) await enterStation();
}

async function enterStation() {
  await playAll(dockAutoScenes(S));
  await afterScenes();
  if (S.body && BODY_BY_ID[S.body].station) showStation();
}

async function doSurvey(body: string) {
  if (busy) return;
  const b = BODY_BY_ID[body];
  const notes = survey(S, body);
  save(S);
  refresh();
  await notice(`탐사 보고 · ${b.name}`, `${b.facts}\n\n현장 기록: ${b.note}`, notes, planetArt(b.kind, hash(b.id), b.id));
  await playAll(surveyScenes(S, body));
  await afterScenes();
}

async function doSkim(body: string) {
  if (busy) return;
  toast(skim(S, body));
  save(S);
  refresh();
  await afterScenes();
}

async function doRescue(fromDamage = false) {
  await notice('조난', fromDamage
    ? '선체가 버티지 못한다. 경보음 속에서 여명호의 불빛이 하나둘 꺼진다.\n며칠 뒤, 지나가던 화물선이 당신들을 발견한다. 마지막으로 들른 정거장까지 끌고 가 주겠다고 한다. 예인비는 두둑이 받겠지만.'
    : '연료가 바닥난 여명호가 어둠 속을 표류한다. 구조 신호를 보낸 지 여드레째, 화물선 한 척이 응답한다. 예인비는 두둑이 받겠다고 한다.');
  rescue(S);
  toast(['예인비로 크레딧 30% 손실', '모두의 신뢰 ▼']);
  save(S);
  refresh();
  showStation();
}

// ───────────────────────────── station

function showStation() {
  if (!S.body || !BODY_BY_ID[S.body].station) return;
  view = 'station';
  $('#station').hidden = false;
  refresh();
}

function showMap() {
  view = 'map';
  $('#station').hidden = true;
  refresh();
}

function renderStation() {
  const body = S.body ? BODY_BY_ID[S.body] : undefined;
  const st = body?.station;
  if (!body || !st) {
    view = 'map';
    $('#station').hidden = true;
    return;
  }
  const c = caps(S);
  const fuelNeed = c.fuel - S.res.fuel;
  const foodNeed = c.food - S.res.food;
  const repairNeed = c.hull - S.res.hull;
  const news = dockNews(S);
  const goods = (Object.keys(GOODS) as GoodId[]).filter((g) => price(body.id, g, S.day) !== undefined || S.cargo[g] > 0);
  const rows = goods.map((g) => {
    const p = price(body.id, g, S.day);
    const sp = sellPrice(body.id, g, S.day);
    const buyable = p !== undefined && canBuyGood(g);
    const rel = p !== undefined ? p / GOODS[g].base : 1;
    return `<tr><td>${GOODS[g].name}</td><td class="num ${rel < 0.85 ? 'cheap' : rel > 1.25 ? 'dear' : ''}">${buyable ? p : '-'}</td><td class="num">${sp ?? '-'}</td><td class="num">${S.cargo[g]}</td>
      <td class="btns">${buyable ? `<button data-buy="${g}" ${S.res.credits < p! || cargoFree(S) < 1 ? 'disabled' : ''}>사기</button>` : ''}${sp !== undefined ? `<button data-sell="${g}" ${S.cargo[g] < 1 ? 'disabled' : ''}>팔기</button>` : ''}</td></tr>`;
  }).join('');

  const board = st.services.includes('contracts') ? contractBoard(S, body.id) : [];
  const ups = st.services.includes('shipyard') ? (Object.keys(UPGRADES) as UpgradeId[]).map((u) => {
    const cur = UPGRADES[u].levels[S.up[u]];
    const next = UPGRADES[u].levels[nextLevel(S, u)];
    const block = upgradeBlock(S, body.id, u);
    const p = upgradePrice(S, u);
    return `<div class="row"><span>${UPGRADES[u].name} <small>${cur.label}${next ? ` → ${next.label} (${next.value}${UPGRADES[u].unit})` : ''}</small></span>
      <span class="btns">${block ? `<small>${block}</small>` : `<button data-up="${u}" ${S.res.credits < p! ? 'disabled' : ''}>${p}</button>`}</span></div>`;
  }).join('') : '';

  $('#station').innerHTML = `
    <div class="port-banner">${stationExterior(body.id, st.economy, FACTIONS[st.faction].color, hash(body.id))}</div>
    <div class="port-head">
      <div><h2>${esc(st.name)}</h2> <span class="tag" style="--c:${FACTIONS[st.faction].color}">${FACTIONS[st.faction].name}</span> <span class="tag">${ECON[st.economy].name}</span>
      <p class="desc">${esc(st.desc)} ${esc(SYSTEM_BY_ID[S.system].name)}, ${esc(body.name)}.</p></div>
      <button class="primary" id="btn-undock">항성도로 ▸</button>
    </div>
    ${news.length ? `<div class="port-news card">${art(tavernScene(), 'side')}<div><h3>정거장 소식 · 주점</h3>${news.map((sc) => `<button class="news" data-scene="${sc.id}">${esc(sc.title)}</button>`).join('')}</div></div>` : ''}
    <div class="port-grid">
      <div class="card">
        ${art(supplyScene())}<h3>보급소</h3>
        <div class="row"><span>연료 <small>${PRICES.fuel}/단위</small></span><span class="btns"><button data-fuel="10" ${fuelNeed < 1 ? 'disabled' : ''}>+10</button><button data-fuel="${fuelNeed}" ${fuelNeed < 1 ? 'disabled' : ''}>가득 (${fuelNeed * PRICES.fuel})</button></span></div>
        <div class="row"><span>식량 <small>${PRICES.food}/단위</small></span><span class="btns"><button data-food="20" ${foodNeed < 1 ? 'disabled' : ''}>+20</button><button data-food="${foodNeed}" ${foodNeed < 1 ? 'disabled' : ''}>가득 (${foodNeed * PRICES.food})</button></span></div>
        <div class="row"><span>선체 수리 <small>${PRICES.repair}/포인트</small></span><span class="btns"><button data-repair="1" ${repairNeed < 1 ? 'disabled' : ''}>전부 (${repairNeed * PRICES.repair})</button></span></div>
        <p class="hint">하루에 식량 ${foodPerDay(S)}. 도약 연료는 거리 1광년마다 약 1.2${aboard(S, 'miro') ? ' (미로 덕분에 20% 절약)' : ''}.</p>
      </div>
      <div class="card">
        ${art(dockScene())}<h3>부두 일거리</h3>
        <p>돈이 떨어졌을 때 하역장에서 짐을 나르면 품삯을 받을 수 있다.</p>
        <div class="row"><span>짐 나르기 <small>${ODD_JOB.days}일</small></span><span class="btns"><button data-job="1">일하기 (+${ODD_JOB.pay})</button></span></div>
      </div>
      ${st.services.includes('contracts') ? `<div class="card">
        ${art(contractsScene())}<h3>의뢰 게시판</h3>
        ${board.length ? board.map((k) => `<div class="contract"><div><b>${esc(k.title)}</b><small>보수 ${k.reward} · 기한 ${k.deadline - S.day}일${k.units ? ` · 화물 ${k.units}칸` : ''}</small></div><button data-accept="${k.id}">맡기</button></div>`).join('') : '<p class="hint">지금은 의뢰가 없다. 며칠 뒤 다시 들러 보자.</p>'}
      </div>` : ''}
      <div class="card">
        ${art(marketScene())}<h3>교역소</h3>
        ${rows ? `<table class="market"><thead><tr><th>품목</th><th class="num">살 때</th><th class="num">팔 때</th><th class="num">보유</th><th></th></tr></thead><tbody>${rows}</tbody></table>` : '<p class="hint">거래할 물건이 없다.</p>'}
        <p class="hint">시세는 정거장 경제와 날짜에 따라 변한다. 초록은 싸고 빨강은 비싸다.</p>
      </div>
      ${st.services.includes('shipyard') ? `<div class="card">${art(shipyardScene())}<h3>조선소</h3>${ups}${aboard(S, 'miro') && S.affinity.miro >= 4 ? '<p class="hint">미로가 흥정해서 20% 할인 중.</p>' : ''}</div>` : ''}
      ${st.services.includes('shipyard') ? `<div class="card"><h3>호위 함대 <small>${S.fleet.length}/${maxEscorts(S)}척${nextEscortFame(S) ? ` · 명성 ${nextEscortFame(S)}에 한 척 더` : ''}</small></h3>
        ${S.fleet.map((e) => {
          const cost = escortRepairCost(S, e.id);
          return `<div class="row"><span>「${esc(e.name)}」 <small>${HULLS[e.cls].name} · 선체 ${e.hull}/${HULLS[e.cls].hull}</small></span><span class="btns">${cost ? `<button data-erepair="${e.id}" ${S.res.credits < 1 ? 'disabled' : ''}>수리 (${cost})</button>` : ''}<button data-esell="${e.id}">매각</button></span></div>`;
        }).join('')}
        ${ESCORTS.map((cls) => {
          const block = escortBlock(S, body.id, cls);
          const h = HULLS[cls];
          return `<div class="row"><span>${h.name} <small>선체 ${h.hull} · 추력 ${h.thrust} · 속도 ${h.speed} · ${h.weapons.map((w) => w.name).join('·')}<br>${esc(h.desc ?? '')}</small></span><span class="btns">${block && block !== '크레딧이 부족하다' ? `<small>${block}</small>` : `<button data-ebuy="${cls}" ${block ? 'disabled' : ''}>${h.price}</button>`}</span></div>`;
        }).join('')}
        <p class="hint">호위함은 함대전에서 함께 싸운다. 승무원이 늘어 하루 식량이 한 척당 1씩 더 든다. 격침되면 잃는다(이긴 전투라면 예인해 온다).</p></div>` : ''}
      ${st.services.includes('academy') ? `<div class="card">${art(academyScene())}<h3>학회 창구</h3>
        ${S.dataUnsold ? `<p>팔지 않은 탐사 자료: <b>${S.dataUnsold}</b> 크레딧어치</p><button class="primary" id="btn-sell-data">자료 넘기기</button>` : '<p class="hint">넘길 탐사 자료가 없다. 아직 아무도 탐사하지 않은 천체를 찾아가 보자.</p>'}
      </div>` : S.dataUnsold ? `<div class="card">${art(brokerScene())}<h3>자료 중개상</h3><p>학회가 없는 곳이라 제값의 ${Math.round(BROKER_RATE * 100)}%만 쳐 준다.</p><button id="btn-broker">자료 넘기기 (+${Math.round(S.dataUnsold * BROKER_RATE)})</button><p class="hint">학회가 있는 곳: 화성, 에리다니 연구소, 끝등불.</p></div>` : ''}
    </div>`;

  const P = $('#station');
  P.querySelector<HTMLButtonElement>('#btn-undock')!.onclick = showMap;
  P.querySelectorAll<HTMLButtonElement>('[data-scene]').forEach((b) => (b.onclick = async () => {
    const sc = dockNews(S).find((x) => x.id === b.dataset.scene);
    if (sc) {
      await playScene(sc);
      await afterScenes();
    }
  }));
  const buy = (kind: 'fuel' | 'food', n: number) => {
    const p = kind === 'fuel' ? PRICES.fuel : PRICES.food;
    const amount = Math.min(n, Math.floor(S.res.credits / p), caps(S)[kind] - S.res[kind]);
    if (amount < 1) return toast(['크레딧이 부족하다']);
    S.res.credits -= amount * p;
    S.res[kind] += amount;
    save(S);
    refresh();
  };
  P.querySelectorAll<HTMLButtonElement>('[data-fuel]').forEach((b) => (b.onclick = () => buy('fuel', Number(b.dataset.fuel))));
  P.querySelectorAll<HTMLButtonElement>('[data-food]').forEach((b) => (b.onclick = () => buy('food', Number(b.dataset.food))));
  P.querySelector<HTMLButtonElement>('[data-repair]')?.addEventListener('click', () => {
    const pts = Math.min(repairNeed, Math.floor(S.res.credits / PRICES.repair));
    if (pts < 1) return toast(['크레딧이 부족하다']);
    S.res.credits -= pts * PRICES.repair;
    S.res.hull += pts;
    save(S);
    refresh();
  });
  P.querySelectorAll<HTMLButtonElement>('[data-buy]').forEach((b) => (b.onclick = () => {
    const g = b.dataset.buy as GoodId;
    S.res.credits -= price(body.id, g, S.day)!;
    S.cargo[g] += 1;
    save(S);
    refresh();
  }));
  P.querySelectorAll<HTMLButtonElement>('[data-sell]').forEach((b) => (b.onclick = () => {
    const g = b.dataset.sell as GoodId;
    S.res.credits += sellPrice(body.id, g, S.day)!;
    S.cargo[g] -= 1;
    save(S);
    refresh();
  }));
  P.querySelectorAll<HTMLButtonElement>('[data-accept]').forEach((b) => (b.onclick = () => {
    const err = acceptContract(S, body.id, b.dataset.accept!);
    toast([err ?? '의뢰를 맡았다']);
    save(S);
    refresh();
  }));
  P.querySelectorAll<HTMLButtonElement>('[data-up]').forEach((b) => (b.onclick = () => {
    const u = b.dataset.up as UpgradeId;
    const err = buyUpgrade(S, body.id, u);
    toast([err ?? `${UPGRADES[u].name} 개조 완료 → ${UPGRADES[u].levels[S.up[u]].label}`]);
    save(S);
    refresh();
  }));
  P.querySelectorAll<HTMLButtonElement>('[data-ebuy]').forEach((b) => (b.onclick = () => {
    const err = buyEscort(S, body.id, b.dataset.ebuy as (typeof ESCORTS)[number]);
    toast([err ?? `${HULLS[b.dataset.ebuy as (typeof ESCORTS)[number]].name}이(가) 함대에 합류했다`]);
    save(S);
    refresh();
  }));
  P.querySelectorAll<HTMLButtonElement>('[data-erepair]').forEach((b) => (b.onclick = () => {
    toast([repairEscort(S, b.dataset.erepair!) ?? '수리 완료']);
    save(S);
    refresh();
  }));
  P.querySelectorAll<HTMLButtonElement>('[data-esell]').forEach((b) => (b.onclick = () => {
    if (!b.dataset.confirm) {
      b.dataset.confirm = '1';
      b.textContent = '정말 팔까요?';
      return;
    }
    toast([`크레딧 +${sellEscort(S, b.dataset.esell!)}`]);
    save(S);
    refresh();
  }));
  P.querySelector<HTMLButtonElement>('[data-job]')?.addEventListener('click', () => {
    toast(oddJob(S));
    save(S);
    refresh();
  });
  P.querySelector<HTMLButtonElement>('#btn-broker')?.addEventListener('click', () => {
    toast([`크레딧 +${sellData(S, true)}`]);
    save(S);
    refresh();
  });
  P.querySelector<HTMLButtonElement>('#btn-sell-data')?.addEventListener('click', () => {
    const v = sellData(S);
    toast([`크레딧 +${v}`]);
    save(S);
    refresh();
  });
}

// ───────────────────────────── modals

function openModal(html: string) {
  const m = $('#modal');
  m.hidden = false;
  m.innerHTML = `<div class="modal">${html}<button class="ghost close" id="modal-close">닫기</button></div>`;
  $('#modal-close').onclick = () => (m.hidden = true);
  m.onclick = (e) => {
    if (e.target === m) m.hidden = true;
  };
}

function openBody(id: string) {
  const b = BODY_BY_ID[id];
  const surveyed = S.surveyed.includes(id);
  openModal(`${art(planetArt(b.kind, hash(b.id), b.id), 'wide')}<h2>${esc(b.name)}</h2><p class="meta">${KIND_NAME[b.kind]} · ${esc(SYSTEM_BY_ID[SYSTEM_OF[id]].name)}</p>
    ${surveyed ? `<p>${esc(b.facts)}</p><p class="note">현장 기록: ${esc(b.note)}</p>` : `<p class="hint">아직 탐사하지 않았다. 탐사하면 이 천체에 대해 알려진 사실과 현장 기록이 남는다. 예상 자료 가치 ${surveyValue(S, b)} 크레딧.</p>`}
    ${b.station ? `<p class="meta">${esc(b.station.name)}: ${esc(b.station.desc)}</p>` : ''}`);
}

function openCrew(id: CrewId) {
  const c = CREW[id];
  const talk = crewTalk(S, id);
  openModal(`<div class="crew-detail" style="--c:${c.color}">
    ${face(id, c.portrait, 'big')}
    <div><h2>${c.name}</h2><p class="role">${c.role} · ${esc(c.perk)}</p><p>신뢰 ${trustPips(S.affinity[id])}</p></div>
  </div>
  <p class="bio">${esc(c.bio)}</p>
  ${battleSheet(id)}
  ${talk ? `<button class="primary" id="btn-talk">이야기 나누기: ${esc(talk.title)}</button>` : '<p class="hint">지금은 특별히 나눌 이야기가 없다. 함께 항해하다 보면 마음을 열지도 모른다.</p>'}`);
  $('#btn-talk')?.addEventListener('click', async () => {
    $('#modal').hidden = true;
    if (busy || !talk) return;
    await playScene(talk);
    await afterScenes();
  });
}

/** Battle level, stats and skill for the crew and captain modals. */
function battleSheet(k: UnitKey) {
  const rec = S.lv[k];
  const st = statsAt(k, rec.lv, S.up.arms);
  const cls = CLASSES[k];
  const sk = cls.skill ? SKILLS[cls.skill] : undefined;
  const pct = rec.lv >= MAX_LEVEL ? 100 : Math.round((rec.xp / XP_PER_LEVEL) * 100);
  return `<div class="sheet"><h3>전투 능력 · Lv ${rec.lv}${rec.lv >= MAX_LEVEL ? ' (최고)' : ` · 경험치 ${rec.xp}/${XP_PER_LEVEL}`}</h3>
    <span class="bar xp"><i style="width:${pct}%"></i></span>
    <div class="sheet-stats"><span>체력 <b>${st.hp}</b></span><span>공격 <b>${st.atk}</b></span><span>방어 <b>${st.def}</b></span><span>이동 <b>${st.mov}</b></span>
      <span>사거리 <b>${st.rmin === st.rmax ? st.rmax : `${st.rmin}~${st.rmax}`}</b></span><span>명중 <b>${st.acc}</b></span><span>회피 <b>${st.eva}</b></span></div>
    <p class="hint">${esc(cls.role)}${sk ? ` · 기술 <b>${sk.name}</b>: ${esc(sk.desc)}` : ''}${S.up.arms ? ` · 장비 「${UPGRADES.arms.levels[S.up.arms].label}」 적용 중` : ''}</p></div>`;
}

function openCaptain() {
  openModal(`<div class="crew-detail" style="--c:#ffd38a">
    ${face('hero', '함', 'big')}
    <div><h2>${CAPTAIN_NAME}</h2><p class="role">여명호의 주인 · 지휘관</p></div>
  </div>
  <p class="bio">빚을 내어 산 낡은 탐사선 한 척과, 별지도의 빈칸을 채우겠다는 고집. 싸움은 피할 수 있으면 피하지만, 동료가 위험하면 맨 앞에 선다.</p>
  ${battleSheet('captain')}
  <p class="hint">전투에서 싸우면 경험치가 쌓여 레벨이 오른다. 조선소의 「승무원 장비」 개조는 모두의 체력, 공격, 방어를 올려 준다.</p>`);
}

type JTab = 'log' | 'codex' | 'stars' | 'rep';
function openJournal(tab: JTab = 'log') {
  const total = Object.keys(BODY_BY_ID).length;
  const tabs: [JTab, string][] = [['log', '항해일지'], ['codex', `천체 도감 (${S.surveyed.length}/${total})`], ['stars', `항성 (${S.visited.length}/${SYSTEMS.length})`], ['rep', '기록과 평판']];
  let body = '';
  if (tab === 'log') {
    body = S.journal.length ? `<ol class="journal">${[...S.journal].reverse().map((j) => `<li><b>${j.day}일째</b> ${esc(j.text)}</li>`).join('')}</ol>` : '<p class="hint">아직 기록이 없다.</p>';
  } else if (tab === 'codex') {
    body = `<ul class="codex">${SYSTEMS.flatMap((s) => s.bodies.map((b) => S.surveyed.includes(b.id)
      ? `<li><b>${esc(b.name)}</b> <small>${esc(s.name)} · ${KIND_NAME[b.kind]}</small><p>${esc(b.facts)}</p><p class="note">${esc(b.note)}</p></li>`
      : `<li class="unknown"><b>${S.visited.includes(s.id) ? esc(b.name) : '???'}</b> <small>${esc(s.name)}</small><p>아직 탐사하지 않았다.</p></li>`)).join('')}</ul>`;
  } else if (tab === 'stars') {
    body = `<ul class="codex">${[...SYSTEMS].sort((a, b) => a.dist - b.dist).map((s) => `<li class="${S.visited.includes(s.id) ? '' : 'dim'}"><b>${esc(s.name)}</b> <small>${esc(s.nameEn)} · ${s.dist}광년 · ${esc(s.spectral)}</small><p>${esc(s.facts)}</p></li>`).join('')}</ul>`;
  } else {
    body = `<h3>특별한 기록</h3><ul class="codex">${Object.values(DISCOVERIES).map((d) => S.discoveries.includes(d.id) ? `<li><b>${esc(d.name)}</b><p>${esc(d.desc)}</p></li>` : '<li class="unknown"><b>???</b></li>').join('')}</ul>
      <h3>세력 평판</h3><ul class="codex">${(Object.keys(FACTIONS) as (keyof typeof FACTIONS)[]).map((f) => `<li><b style="color:${FACTIONS[f].color}">${FACTIONS[f].name}</b> ${S.rep[f] > 0 ? '+' : ''}${S.rep[f]}</li>`).join('')}</ul>
      <h3>명성</h3><p>${S.fame} · ${esc(rank(S).name)} ${RANKS.filter((r) => r.fame > S.fame)[0] ? `(다음: ${RANKS.filter((r) => r.fame > S.fame)[0].name}, 명성 ${RANKS.filter((r) => r.fame > S.fame)[0].fame})` : ''}</p>`;
  }
  openModal(`<h2>${CAPTAIN_NAME}의 기록</h2><div class="tabs">${tabs.map(([k, l]) => `<button data-tab="${k}" class="${tab === k ? 'on' : ''}">${l}</button>`).join('')}</div>${body}`);
  $('#modal').querySelectorAll<HTMLButtonElement>('[data-tab]').forEach((b) => (b.onclick = () => openJournal(b.dataset.tab as JTab)));
}

function openMenu() {
  openModal(`<h2>메뉴</h2>
    <p class="hint">진행 상황은 이 브라우저에 자동으로 저장된다.</p>
    <div class="menu-btns"><button class="ghost" id="btn-howto">플레이 방법</button><button class="ghost" id="btn-science">지도와 과학에 대해</button><button class="danger" id="btn-new">처음부터 새로 시작</button></div>`);
  $('#btn-howto').onclick = openHowTo;
  $('#btn-science').onclick = openScience;
  $('#btn-new').onclick = () => {
    if ($('#btn-new').dataset.confirm) {
      clearSave();
      $('#modal').hidden = true;
      startNew();
    } else {
      $('#btn-new').dataset.confirm = '1';
      $('#btn-new').textContent = '정말 지울까요? 한 번 더 누르면 새로 시작합니다';
    }
  };
}

function openHowTo() {
  openModal(`<h2>플레이 방법</h2>
    <ul class="howto">
      <li>정해진 길은 없다. <b>항성도</b>에서 별을 눌러 도약 거리 안이면 어디든 뛸 수 있다.</li>
      <li>항성계 안에서는 천체로 <b>이동</b>하고, 아무도 기록하지 않은 천체를 <b>탐사</b>해 자료를 모은다. 자료는 학회(화성, 에리다니 연구소, 끝등불)에 판다.</li>
      <li>연료는 정거장에서 사거나 가스 행성·얼음 원반에서 <b>채집</b>한다. 식량은 정거장에서만 살 수 있다.</li>
      <li>정거장의 <b>의뢰 게시판</b>, <b>교역소</b> 시세 차익, 탐사 자료로 돈을 벌어 <b>조선소</b>에서 엔진과 탱크를 개조하면 더 먼 별에 닿는다.</li>
      <li>이야기는 별과 행성 곳곳에 숨어 있다. "이야기 실마리"에 들은 소문이 쌓이고, 어떤 순서로 찾아도 된다.</li>
      <li>동료마다 능력이 있다. 승무원 카드에 <b>대화</b>가 뜨면 이야기를 나눠 보자.</li>
      <li>항로에는 위험이 있다. 해적의 습격, 연합 검문, 난파선의 경비 드론, 유적의 파수꾼, 주점의 시비… 몇몇 선택은 <b>전투</b>로 이어진다. 격자 위에서 동료를 한 명씩 움직이는 턴제 전투이며, 엄폐물 뒤에 서면 덜 맞고 동료마다 고유 기술이 있다. 이기면 동료들의 레벨이 오른다.</li>
      <li><b>함대전</b>: 함선끼리의 전투는 관성으로 움직인다. 지난 턴의 속도대로 나아가고 추력만큼만 방향을 튼다. 행성 근처를 지나면 중력이 항로를 끌어당기니 스윙바이로 방향을 틀거나 속도를 얻을 수 있다. 행성 뒤에 숨으면 사격을 피하고, 소행성 사이에선 잘 맞지 않는다. 조선소에서 호위함을 들이면 대형(종대·횡대·방진·쐐기)을 짜서 싸울 수 있다.</li>
      <li>의뢰 게시판의 <b>현상금</b> 의뢰는 해적 두목이 숨은 항성계로 가서 은신처를 습격하면 끝난다.</li>
    </ul>`);
}

function openScience() {
  openModal(`<h2>지도와 과학에 대해</h2>
    <p>항성도의 별 30곳은 모두 실제 별이다. 위치는 실제 적경(하늘에서의 방향)과 태양으로부터의 거리로 찍었다. 도약 거리는 적위까지 넣은 3차원 실제 거리로 계산하기 때문에, 지도에서 가까워 보여도 실제로는 멀 수 있다.</p>
    <p>13광년까지는 실제 비율대로 그렸고, 그 바깥(알타이르, 베가, 포말하우트, 트라피스트-1 등)은 화면에 들어오도록 압축했다.</p>
    <p>행성과 천체의 "알려진 사실"은 2025년까지 발표된 관측 결과를 따른다. 바너드 별의 네 행성(2025년 확인), 인디언자리 엡실론 A b의 JWST 직접 촬영(2024), YZ 고래 b의 반복 전파 신호(2023), 루이텐 별로 보낸 2017년 음악 메시지 같은 것들이다. "미확인 후보"로 표시된 행성은 실제로 존재가 확정되지 않았다.</p>
    <p>위상 도약 엔진, 정거장과 개척지, 고대 유적, 그리고 "현장 기록"은 2341년을 무대로 한 허구다.</p>`);
}

function openEnding() {
  const opened = S.flags.includes('echo_open');
  openModal(`<div class="ending">
    <p class="kicker">1장 「에코의 항로」 완료</p>
    <h2>${opened ? '문이 열렸다' : '대답은 아직'}</h2>
    <p>${opened ? '당신의 대답에 고리가 응답했고, 은하의 항로도가 열렸다. 대우주항해시대의 첫 페이지에 여명호의 이름이 적혔다.' : '고리는 열리지 않았지만, 저 너머에서 누군가 듣고 있다는 것을 알았다. 노래와 문법을 모두 갖춘다면 다른 결말을 볼 수 있을지도 모른다.'}</p>
    <div class="ending-stats"><div><b>${S.day}</b><small>항해 일수</small></div><div><b>${S.visited.length}</b><small>방문한 별</small></div><div><b>${S.surveyed.length}</b><small>탐사한 천체</small></div><div><b>${S.fame}</b><small>명성</small></div></div>
    <ul class="ending-crew">${CREW_ORDER.filter((id) => aboard(S, id)).map((id) => `<li style="--c:${CREW[id].color}">${face(id, CREW[id].portrait)}${CREW[id].name} ${trustPips(S.affinity[id])}</li>`).join('')}</ul>
    <p class="hint">계속 항해하며 남은 별과 천체를 채워 볼 수 있습니다. 2장은 준비 중입니다.</p>
  </div>`);
}

// ───────────────────────────── title & boot

function startNew() {
  S = newGame();
  view = 'map';
  map.selected = null;
  save(S);
  refresh();
  $('#title').hidden = true;
  enterStation();
}

function continueGame(saved: GameState) {
  S = saved;
  $('#title').hidden = true;
  refresh();
  if (S.body && BODY_BY_ID[S.body].station) showStation();
}

function showTitle() {
  const saved = load();
  const t = $('#title');
  t.hidden = false;
  t.innerHTML = `<div class="title-card">
    <p class="kicker">2341년, 별지도의 대부분은 아직 빈칸이다</p>
    <h1>대우주항해시대</h1>
    <p class="subtitle">제1장 · 에코의 항로</p>
    <div class="title-btns">
      ${saved ? `<button class="primary" id="btn-continue">이어서 항해하기 <small>${saved.day}일째 · ${esc(SYSTEM_BY_ID[saved.system].name)}</small></button>` : ''}
      <button class="${saved ? 'ghost' : 'primary'}" id="btn-start">새 항해 시작</button>
      <button class="ghost" id="btn-how">플레이 방법</button>
    </div>
    <p class="fine">태양에서 41광년 안의 실제 별 30곳 · 오리지널 프로토타입 · 진행 상황은 브라우저에 자동 저장</p>
  </div>`;
  $('#btn-start').onclick = () => {
    if (saved && !$('#btn-start').dataset.confirm) {
      $('#btn-start').dataset.confirm = '1';
      $('#btn-start').textContent = '저장된 항해를 지우고 새로 시작할까요? 한 번 더 누르세요';
      return;
    }
    startNew();
  };
  $('#btn-continue')?.addEventListener('click', () => continueGame(saved!));
  $('#btn-how').onclick = openHowTo;
}

$('#btn-journal').onclick = () => openJournal();
$('#btn-menu').onclick = openMenu;
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') $('#modal').hidden = true;
});

// exposed for automated play-testing
(window as unknown as { __aose: unknown }).__aose = { get state() { return S; }, map, lightYears, refresh, runBattle: (id: string) => runBattle(S, id), runFleet: (id: string) => runFleet(S, id), art: { supplyScene, dockScene, contractsScene, marketScene, shipyardScene, academyScene, brokerScene, tavernScene, stationExterior, planetArt } };

refresh();
showTitle();
prewarmArt();
