import './style.css';
import type { Body, Contract, CrewId, FaultId, GameState, GoodId, Scene, SceneNode, UnitKey, UpgradeId } from './types';
import { CREW, CREW_ORDER, FLAG_PERKS, PERK_TEXT, WHOLE_PERKS } from './data/crew';
import { HEROES, HERO_ORDER, isHero } from './data/heroes';
import { METERS, STYLES, type MeterId } from './data/styles';
import { SHIP_FITS, setShipName, shipText } from './data/ships';
import type { HeroId } from './types';
import { DISCOVERIES, ECON, FACTIONS, GOODS, PRICES, RANKS, UPGRADES } from './data/economy';
import { BODY_BY_ID, KIND_NAME, SYSTEMS, SYSTEM_BY_ID, SYSTEM_OF, lightYears, regionOf } from './data/stars';
import { REGIONS, type RegionId } from './data/galaxy';
import { MATES } from './data/mates';
import { PLACE_BY_ID, PLACES } from './data/places';
import { TIERS, portCiv, tierOf } from './data/civ';
import { FACTION_LORE, GOOD_LORE, LORE, LORE_CATS, MATE_ORIGIN, STATION_LORE, type LoreCat } from './data/lore';
import {
  aboard, acceptContract, apply, arrivalScenes, buyUpgrade, canJump, caps, cargoFree, cargoUsed, check, deleteSlot, freeSlot, latestSlot, listSlots, currentSlot, playTime, useSlot, SLOT_COUNT, type SlotInfo,
  contractBoard, crewTalk, dockAutoScenes, dockNews, foodPerDay, isStranded, jump, jumpCost, jumpRange, leads, load, markDone,
  moveTo, newGame, pickTravelEvent, price, rank, rescue, save as saveState, sellData, sellPrice, skim, skimAmount, skimDays, storyBodies,
  survey, surveyDays, surveyScenes, surveyValue, upgradeBlock, upgradePrice, ODD_JOB, ERRAND, errandOpen, oddJob, heroPay, payHeroSteps, nextLevel, bountyHere, completeBounty,
  CARE, contractTroubles, dangerOf, docked, faultPrice, fieldDays, gaugeOf, intactOf, joltCargo, jumpRisk, mendFault, odds, pickHazard, tryRoll,
  convoyAmbush, convoyLost, SCENE_BY_ID, inRange, berths, bonded, brokerRate, deepRange, hired, lvOf, perk, perkSource, repairPrice, squadOf,
  swapCrew, tavernScenes, trust, shipFit, supplyPrice, jobsMax, placesIn, placeStory, placeEvent, visitPlace,
  loreKnown, loreMore, loreNews, loreOpen,
  heroProgress, heroEnding, hopMap, routeTo, type LeadKind, nextNeeds, stepNeeds, meter, type NeedRow, styleHint, bestTrade,
  HOURS, forSale, clock, calendar, dateLabel, dateStamp, dailyWages, nextPayday, spendHours, trade, jobsLeft, jobPay, installDays, marketNews, marketRumours, newsText, exportsOf, importsOf,
} from './state';
import { COMMON, GOOD_ORDER, MARKETS } from './data/trade';
import { FAULTS, TRAITS } from './data/hazards';
import { gearOf } from './battle/outcome';
import { runFleet } from './fleet/ui';
import { buyEscort, escortBlock, escortRepairCost, maxEscorts, nextEscortFame, repairEscort, sellEscort } from './fleet/outcome';
import { COMMANDS, ESCORTS, HULLS } from './fleet/ships';
const COMMAND_NAME: Record<string, string> = Object.fromEntries(Object.entries(COMMANDS).map(([k, v]) => [k, v.name]));
import { type BattleOpts, runBattle } from './battle/ui';
import { createTutorial } from './tutorial';
import { CLASSES, MAX_LEVEL, SKILLS, XP_PER_LEVEL, statsAt } from './battle/units';
import { StarMap } from './map';
import {
  HINT_PRICE, QUEST_MAX, SKY, SKY_BY_ID, answerQuiz, buyHint, goalMet, portQuiz, questHinted, questOffers, questReady, questSolved, questsOpen, skyHeard, skyHere, skyKnown,
  skyNews, skyOfBody, skyOfStar, skyScene, skyTitle, skyWatch, skyWhere, solveQuest, takeQuest,
} from './almanac';
import { SKY_CATS, SKY_QUESTS, SKY_QUEST_BY_ID, SKY_TITLES, type SkyCard, type SkyCat, type SkyQuest } from './data/skylore';
import { constellationArt } from './art/constellation';
import { initPwa, installOption, onInstallChange, promptInstall } from './pwa';
import { portrait } from './art/portraits';
import { academyScene, brokerScene, contractsScene, dockScene, eventArt, marketScene, placeArt, planetArt, prewarmArt, shipyardScene, stationExterior, supplyScene, tavernScene } from './art/scenes';

let S: GameState = newGame();
/** True once a voyage is running (not on the title screens). */
let inGame = false;
/** Autosave, never while the title screens show a placeholder voyage. */
function save(s: GameState, slot?: number) {
  if (inGame) saveState(s, slot);
}
let view: 'map' | 'station' = 'map';
let busy = false;

const $ = <T extends HTMLElement = HTMLElement>(sel: string) => document.querySelector(sel) as T;
const esc = (t: string) => shipText(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const paras = (t: string) => t.split('\n').map((l) => `<p>${esc(l) || '&nbsp;'}</p>`).join('');
const ly1 = (n: number) => (n >= 100 ? Math.round(n).toLocaleString('ko-KR') : n.toFixed(1));
const regionName = (sys: string) => REGIONS[regionOf(sys) as RegionId]?.name ?? '';
/** Subject particle 이/가 chosen by whether the last Hangul syllable has a final consonant. */
const iga = (w: string) => {
  const c = w.charCodeAt(w.length - 1);
  return c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 !== 0 ? '이' : '가';
};
/** Particle 으로/로 by the last syllable (ㄹ takes 로). */
const ro = (w: string) => {
  const c = w.charCodeAt(w.length - 1);
  const f = c >= 0xac00 && c <= 0xd7a3 ? (c - 0xac00) % 28 : 0;
  return f && f !== 8 ? '으로' : '로';
};
const hash = (t: string) => [...t].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 2147483647, 7) || 1;
/** Face image for a crew id or speaker name; falls back to an initial. */
const face = (who: string, fallback: string, cls = '') => {
  const svg = portrait(who);
  // big (profile) portraits open the whole picture when tapped
  const zoom = cls === 'big' ? ` data-zoom="${esc(who)}" role="button" tabindex="0" title="크게 보기"` : '';
  return svg ? `<span class="portrait img ${svg.startsWith('<img') ? 'ai' : ''} ${cls}"${zoom}>${svg}</span>` : `<span class="portrait ${cls}">${esc(fallback)}</span>`;
};

/** Full-size view of a profile picture, over everything; any tap or Esc closes it. */
function openZoom(who: string) {
  const svg = portrait(who);
  if (!svg) return;
  closeZoom();
  const z = document.createElement('div');
  z.id = 'zoom';
  z.setAttribute('role', 'dialog');
  z.setAttribute('aria-label', '초상화 크게 보기');
  z.innerHTML = `<figure class="zoom-pic ${svg.startsWith('<img') ? 'ai' : ''}">${svg}</figure><p class="zoom-hint">아무 곳이나 누르면 닫힙니다</p>`;
  z.onclick = closeZoom;
  document.body.append(z);
}
const closeZoom = () => document.getElementById('zoom')?.remove();
document.addEventListener('click', (e) => {
  const el = (e.target as HTMLElement).closest<HTMLElement>('[data-zoom]');
  if (el) openZoom(el.dataset.zoom!);
});
window.addEventListener('keydown', (e) => {
  const el = e.target instanceof Element ? e.target.closest<HTMLElement>('[data-zoom]') : null;
  if (el && (e.key === 'Enter' || e.key === ' ')) {
    e.preventDefault();
    openZoom(el.dataset.zoom!);
  } else if (e.key === 'Escape' && document.getElementById('zoom')) {
    // close only the picture, not the profile behind it
    e.stopImmediatePropagation();
    closeZoom();
  }
}, true);
const art = (svg: string, cls = '') => `<div class="card-art ${cls}">${svg}</div>`;

$('#app').innerHTML = `
<div class="shell">
  <header class="topbar">
    <div class="brand"><i class="sigil" aria-hidden="true"></i><div>대우주항해시대<span>에코의 항로</span></div></div>
    <div class="chrono" id="chrono"></div>
    <div class="stats" id="stats"></div>
    <div class="top-actions">
      <button class="ghost mission-btn" id="btn-mission" aria-expanded="false" aria-controls="leads">미션 <b id="mission-n"></b></button>
      <button class="ghost mission-btn" id="btn-crew" aria-expanded="false" aria-controls="crew">함대 <b id="crew-n"></b></button>
      <button class="ghost" id="btn-journal">항해일지</button>
      <button class="ghost" id="btn-menu">메뉴</button>
    </div>
  </header>
  <main class="main">
    <section class="view">
      <div class="map-wrap"><canvas id="map"></canvas></div>
      <div class="map-legend">별의 위치: 실제 방향과 거리 · 점선: 지금 도약할 수 있는 별 · 네모: 정거장 · 멀리 보면 은하 전체, 끌어서 둘러보기</div>
      <div class="map-left">
        <button class="map-btn amber" id="btn-dock-back" hidden><i class="mb-ic">◀</i><span class="mb-l">정거장으로</span><span class="mb-v" id="dock-n"></span></button>
        <button class="map-btn" id="btn-dest" aria-expanded="false" aria-controls="dest"><i class="mb-ic">➤</i><span class="mb-l">도약 목적지</span><span class="mb-v num" id="dest-n"></span></button>
        <button class="map-btn alert steady" id="btn-faults" hidden><i class="mb-ic">⚠</i><span class="mb-l">배 고장</span><span class="mb-v num" id="faults-n"></span></button>
        <button class="map-btn" id="btn-sys" aria-expanded="false" aria-controls="system"><i class="mb-ic">◎</i><span class="mb-l">현재 항성계</span><span class="mb-v" id="sys-n"></span></button>
      </div>
      <div class="dest-list" id="dest" hidden></div>
      <div class="panel sys-pop" id="system" role="dialog" aria-label="현재 항성계" hidden></div>
      <div class="jumpbar" id="jumpbar" hidden></div>
      <div class="port" id="station" hidden></div>
    </section>
    <aside class="side">
      <div class="panel tips" id="tips" aria-live="polite"></div>
    </aside>
  </main>
  <div class="panel mission-pop" id="leads" role="dialog" aria-label="미션" hidden></div>
  <div class="panel mission-pop" id="crew" role="dialog" aria-label="함대" hidden></div>
  <div class="toasts" id="toasts"></div>
  <div class="overlay" id="dialogue" hidden></div>
  <div class="overlay" id="modal" hidden></div>
  <div class="overlay title-screen" id="title" hidden></div>
</div>`;

// keep the pinned top bar's height at hand, so scrolling to the chart lands just below it
new ResizeObserver(([e]) => document.documentElement.style.setProperty('--topbar-h', `${Math.ceil(e.borderBoxSize[0].blockSize)}px`)).observe($('.topbar'));
// and the bottom tips strip's height, so on phones the chart / station fills exactly the screen between the two
new ResizeObserver(([e]) => document.documentElement.style.setProperty('--tips-h', `${Math.ceil(e.borderBoxSize[0].blockSize)}px`)).observe($('.side'));

const map = new StarMap($<HTMLCanvasElement>('#map'), () => S);
/** Hands-on tutorial: points at one real button at a time and moves on when it is used (src/tutorial.ts). */
const tutorial = createTutorial({
  state: () => S,
  inGame: () => inGame,
  view: () => view,
  docked: () => !!S.body && !!BODY_BY_ID[S.body].station,
  save: () => save(S),
});
/** The chart's left-hand pop-ups (jump destinations, current system): one open at a time. */
function setPop(which: 'dest' | 'system' | null) {
  for (const [id, btn] of [['dest', '#btn-dest'], ['system', '#btn-sys']] as const) {
    const open = which === id;
    $(`#${id}`).hidden = !open;
    $(btn).classList.toggle('on', open);
    $(btn).setAttribute('aria-expanded', String(open));
  }
  if (which) {
    // open just below the column of buttons, however many of them show
    const v = $('.view').getBoundingClientRect(), col = $('.map-left').getBoundingClientRect();
    $(`#${which}`).style.top = `${Math.round(col.bottom - v.top + 8)}px`;
  }
  if (which === 'dest') renderDest();
  if (which === 'system') {
    renderSystem();
    tutorial.did('system');
  }
}
$('#map').addEventListener('pointerdown', () => setPop(null));
$('#btn-dock-back').onclick = async () => {
  if (busy) return;
  await pendingDock();
  showStation();
};
$('#btn-faults').onclick = () => { if (!busy) openFaults(); };
$('#btn-dest').onclick = () => setPop($('#dest').hidden ? 'dest' : null);
$('#btn-sys').onclick = () => setPop($('#system').hidden ? 'system' : null);
map.onSelect = () => {
  renderTarget();
  if (map.selected && map.selected !== S.system) tutorial.did('pick');
};

/** Top-bar drop-downs (missions, crew & fleet): they stay out of the way until asked for, one open at a time. */
const TOP_POPS = { leads: '#btn-mission', crew: '#btn-crew' } as const;
type TopPop = keyof typeof TOP_POPS;
function setTopPop(which: TopPop | null) {
  for (const [id, btn] of Object.entries(TOP_POPS) as [TopPop, string][]) {
    const pop = $(`#${id}`), open = which === id;
    if (open) {
      const top = Math.max(8, $('.topbar').getBoundingClientRect().bottom + 6);
      pop.style.top = `${top}px`;
      pop.style.maxHeight = `calc(100dvh - ${top + 12}px)`;
    }
    pop.hidden = !open;
    $(btn).classList.toggle('on', open);
    $(btn).setAttribute('aria-expanded', String(open));
  }
  if (which === 'leads') tutorial.did('mission');
  if (which === 'crew') tutorial.did('crew');
}
const setMissions = (open: boolean) => setTopPop(open ? 'leads' : null);
const openTopPop = () => (Object.keys(TOP_POPS) as TopPop[]).find((id) => !$(`#${id}`).hidden) ?? null;
$('#btn-mission').onclick = () => setTopPop($('#leads').hidden ? 'leads' : null);
$('#btn-crew').onclick = () => setTopPop($('#crew').hidden ? 'crew' : null);
document.addEventListener('pointerdown', (e) => {
  const open = openTopPop();
  if (!open) return;
  const t = e.target as Element;
  // a crew card opens its sheet in a modal: keep the crew list behind it, so closing the sheet comes back here
  if (t.closest?.('#modal, #dialogue')) return;
  if (!$(`#${open}`).contains(t) && !$(TOP_POPS[open]).contains(t)) setTopPop(null);
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && openTopPop() && $('#modal').hidden && $('#dialogue').hidden) setTopPop(null);
  if (e.key === 'Escape') setPop(null);
});
map.onBody = (id) => openBody(id);

// ───────────────────────────── HUD

function bar(v: number, max: number, cls: string) {
  const pct = Math.round((Math.max(0, v) / max) * 100);
  return `<span class="bar ${cls}${pct <= 25 ? ' low' : ''}"><i style="width:${Math.min(100, pct)}%"></i></span>`;
}

function renderStats() {
  const r = S.res;
  const c = caps(S);
  const cal = calendar(S.day);
  const mmdd = (d: { month: number; date: number }) => `${String(d.month).padStart(2, '0')}.${String(d.date).padStart(2, '0')}`;
  const payday = nextPayday(S), owed = Math.round(S.wagesOwed);
  $('#chrono').innerHTML = `
    <div class="chrono-era"><b>${cal.year}</b><small>도약력 ${cal.leap}년</small></div>
    <div class="chrono-date"><b>${mmdd(cal)}<small>${cal.weekday}</small></b><small>항해 ${S.day}일째</small></div>
    <div class="chrono-time"><b>${clock(S)}</b><small>표준시</small></div>
    <div class="chrono-pay"><b><small>급료</small>${dailyWages(S)}<small>/일</small>${owed ? `<small class="owed">쌓임 ${owed}</small>` : ''}</b><small>급료일 ${mmdd(calendar(payday))} · D-${payday - S.day}</small></div>`;
  $('#chrono').title = `${dateLabel(S.day)} (${cal.weekday}) ${clock(S)} · 지구 표준시 · 도약력 ${cal.leap}년\n하루 급료 ${dailyWages(S)} · 다음 급료일 ${dateLabel(payday)}${owed ? ` · 쌓인 급료 ${owed}` : ''}`;
  $('#stats').innerHTML = `
    <div class="stat"><label>크레딧</label><b>${r.credits.toLocaleString()}</b></div>
    <div class="stat"><label>연료</label><b>${r.fuel}<small>/${c.fuel}</small></b>${bar(r.fuel, c.fuel, 'fuel')}</div>
    <div class="stat"><label>식량</label><b>${r.food}<small>/${c.food}</small></b>${bar(r.food, c.food, 'food')}</div>
    <div class="stat"><label>선체</label><b>${r.hull}<small>/${c.hull}</small></b>${bar(r.hull, c.hull, 'hull')}</div>
    <div class="stat"><label>화물</label><b>${cargoUsed(S)}<small>/${c.cargo}</small></b></div>
    <div class="stat"><label>도약</label><b>${jumpRange(S)}<small>광년</small></b>${deepRange(S) ? `<small class="sub">심우주 ${ly1(deepRange(S))}</small>` : ''}</div>
    <div class="stat"><label>승무원</label><b>${S.crew.length}<small>/${berths(S)}</small></b>${S.reserve.length ? `<small class="sub">대기 ${S.reserve.length}</small>` : ''}</div>
    <div class="stat"><label>${esc(rank(S).name)}</label><b>명성 ${S.fame}</b></div>`;
}

/** Where a story step waits, in words. */
function placeName(where: string) {
  const b = BODY_BY_ID[where];
  if (b) return b.station?.name ?? `${SYSTEM_BY_ID[SYSTEM_OF[where]].name} · ${b.name}`;
  return SYSTEM_BY_ID[where]?.name ?? where;
}

const sysOfPlace = (where: string) => SYSTEM_OF[where] ?? (SYSTEM_BY_ID[where] ? where : null);

/** Brings a star up on the chart (and the chart into view on phones). */
function gotoStar(id: string) {
  if (view === 'station') showMap(); // a route only shows on the chart, so leave the station view first
  if (id === S.system) map.focusSystem(id);
  else map.select(id);
  if (window.matchMedia('(max-width: 860px)').matches) $('.view').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/** Where a goal waits and how far it is: place, then here / one jump / n jumps / needs a better drive. */
function goalPlace(at: string | undefined, hops: Record<string, number>) {
  if (!at) return { sys: null as string | null, html: '', rank: 99 };
  const sys = sysOfPlace(at);
  if (!sys) return { sys: null, html: '', rank: 99 };
  const n = hops[sys];
  const ly = lightYears(S.system, sys);
  const chip = n === 0
    ? '<span class="gchip here">이 항성계</span>'
    : n === 1
      ? `<span class="gchip go">바로 도약 · ${ly1(ly)}광년</span>`
      : n !== undefined
        ? `<span class="gchip hop">도약 ${n}번 · ${ly1(ly)}광년</span>`
        : `<span class="gchip far">엔진 개조 필요 · ${ly1(ly)}광년</span>`;
  return { sys, html: `<span class="gp">${esc(placeName(at))}</span>${chip}`, rank: n ?? 50 };
}

function goalRow(text: string, at: string | undefined, hops: Record<string, number>, done?: boolean, mark = '') {
  const p = goalPlace(at, hops);
  if (done) return `<li class="goal done"><span class="gt">✓ ${esc(text)}</span></li>`;
  const body = `<span class="gt">${mark}${esc(text)}</span>${p.html ? `<span class="gpl">${p.html}</span>` : ''}`;
  return p.sys
    ? `<li class="goal"><button class="goal-hit" data-goto="${p.sys}">${body}<span class="garrow">${p.sys === S.system ? '보기' : '항로'} ›</span></button></li>`
    : `<li class="goal plain">${body}</li>`;
}

const GROUPS: { kind: LeadKind; title: string; fold?: number }[] = [
  { kind: 'main', title: '메인 이야기' },
  { kind: 'crew', title: '동료 이야기', fold: 3 },
  { kind: 'world', title: '세계의 수수께끼' },
  { kind: 'ship', title: '준비할 것' },
];

const num = (n: number) => n.toLocaleString('ko-KR');
/** Progress bars for what a step of the hero's story waits on. */
function needBars(rows: NeedRow[]): string {
  return rows.map((r) => `<div class="need${r.ok ? ' ok' : ''}" title="${esc(METERS[r.id].how)}"><span class="nl">${r.ok ? '✓' : '○'} ${esc(r.label)}</span><span class="nv">${num(Math.min(r.have, r.want))}/${num(r.want)} ${esc(r.unit)}</span><span class="bar"><i style="width:${Math.min(100, Math.round((r.have / r.want) * 100))}%"></i></span></div>`).join('');
}
/** The hero's next step waits on their way of play: the bars and why. */
function needBox(): string {
  const nn = nextNeeds(S);
  if (!nn || nn.ok || heroEnding(S)) return '';
  const hint = styleHint(S);
  const hp = hint?.at ? goalPlace(hint.at, hopMap(S)) : null;
  const hintHtml = hint ? (hp?.sys
    ? `<button class="style-hint goal-hit" data-goto="${hp.sys}"><span class="gt">💡 ${esc(hint.text)}</span><span class="gpl">${hp.html}</span><span class="garrow">${hp.sys === S.system ? '보기' : '항로'} ›</span></button>`
    : `<p class="style-hint">💡 ${esc(hint.text)}</p>`) : '';
  return `<div class="hero-need"><p class="why">${esc(nn.why)}</p>${needBars(nn.rows)}<p class="how">${esc(nn.rows.filter((r) => !r.ok).map((r) => METERS[r.id].how).join(' · '))}</p>${hintHtml}</div>`;
}

/** The voyage goals panel: hero's next step on top, then grouped leads, nearest first, each one tap from the chart. */
function renderLeads() {
  const H = HEROES[S.hero];
  const pr = heroProgress(S);
  const end = heroEnding(S);
  const hops = hopMap(S);
  const nextPlace = pr.next ? goalPlace(pr.next.where, hops) : null;
  const heroBox = `<div class="hero-path" style="--c:${H.color}"><h3>주인공의 길 <small>「${esc(H.arcTitle)}」 ${pr.steps.filter((x) => x.ok).length}/${pr.steps.length}</small></h3>
    <p class="hero-style">플레이 방식 · <b>${esc(STYLES[S.hero].name)}</b></p>
    <p class="hero-goal">${esc(H.goal)}</p>
    ${end ? `<p class="hero-next done">✓ 결말: 「${esc(end.title)}」</p>`
      : pr.next ? (nextPlace?.sys
        ? `<button class="hero-next goal-hit" data-goto="${nextPlace.sys}"><span class="gt">▶ ${esc(pr.next.goal)}</span><span class="gpl">${nextPlace.html}</span><span class="garrow">${nextPlace.sys === S.system ? '보기' : '항로'} ›</span></button>`
        : `<p class="hero-next">▶ ${esc(pr.next.goal)} <small>${esc(placeName(pr.next.where))}</small></p>`)
      : '<p class="hero-next done">✓ 이야기의 끝에 닿았다</p>'}
    ${pr.next && !end ? `<p class="hero-pay">이 단계를 마치면 크레딧 +${heroPay(pr.steps.findIndex((x) => !x.ok)).toLocaleString()}</p>` : ''}
    ${needBox()}
    <div class="hero-steps">${pr.steps.map((st) => `<i class="${st.ok ? 'ok' : st === pr.next ? 'now' : ''}" title="${esc(st.goal)}"></i>`).join('')}</div></div>`;
  const all = leads(S);
  const notes = all.filter((l) => l.kind === 'note').map((l) => `<p class="goal-note">${esc(l.text)}</p>`).join('');
  const groups = GROUPS.map((g) => {
    // the hero's next step already sits on top: don't list the same place twice
    const list = all.filter((l) => l.kind === g.kind && !(pr.next && !l.done && l.at && l.at === pr.next.where))
      .map((l) => ({ l, r: l.done ? 999 : goalPlace(l.at, hops).rank }))
      .sort((a, b) => a.r - b.r);
    if (!list.length) return '';
    const open = list.filter((x) => !x.l.done).length;
    const rows = list.map((x) => goalRow(x.l.text, x.l.at, hops, x.l.done));
    const shown = g.fold && rows.length > g.fold + 1 ? rows.slice(0, g.fold) : rows;
    const rest = rows.slice(shown.length);
    return `<section class="goal-group g-${g.kind}"><h4>${g.title} <b>${open}</b></h4><ul class="goals">${shown.join('')}</ul>
      ${rest.length ? `<details class="goal-more"><summary>${rest.length}개 더 보기</summary><ul class="goals">${rest.join('')}</ul></details>` : ''}</section>`;
  }).join('');
  const nOpen = all.filter((l) => l.kind !== 'note' && !l.done).length + (pr.next && !end ? 1 : 0) + S.contracts.length;
  $('#mission-n').textContent = nOpen ? String(nOpen) : '';
  $('#leads').innerHTML = `<div class="mission-head"><h2>미션</h2><button class="ghost" data-close aria-label="닫기">✕</button></div>${heroBox}<section class="mission-contracts">${contractsBox()}</section><h3>항해 목표</h3>${notes}${groups}`;
  $('#leads').querySelector<HTMLButtonElement>('[data-close]')!.onclick = () => setMissions(false);
  $('#leads').querySelectorAll<HTMLButtonElement>('[data-goto]').forEach((b) => (b.onclick = () => {
    setMissions(false);
    gotoStar(b.dataset.goto!);
  }));
  $('#leads').querySelectorAll<HTMLButtonElement>('[data-raid]').forEach((b) => (b.onclick = async () => {
    const c = S.contracts.find((x) => x.id === b.dataset.raid);
    if (!c || busy) return;
    setMissions(false);
    await bountyRaid(c);
    await afterScenes();
  }));
}

function bodyBadges(b: Body) {
  const out: string[] = [];
  if (b.station) out.push(`<span class="tag" style="--c:${FACTIONS[b.station.faction].color}">${esc(b.station.name)}</span>`);
  if (S.surveyed.includes(b.id)) out.push('<span class="tag ok">탐사 완료</span>');
  if (b.skim) out.push(`<span class="tag fuel">${b.skim === 'gas' ? '수소 채집' : '얼음 채집'}</span>`);
  if (perk(S, 'story') && storyBodies(S).has(b.id)) out.push('<span class="tag story">✦ 노래가 들려</span>');
  return out.join(' ');
}

/** The special places on a body (data/places): what they are, whether someone waits, and a visit button. */
function placeRows(body: string): string {
  const list = placesIn(S, SYSTEM_OF[body]).filter((p) => p.body === body);
  if (!list.length) return '';
  const travel = S.body === body ? '' : '이동 1일 + ';
  return `<ul class="places">${list.map((p) => {
    const waits = !!placeStory(S, p.id);
    const seen = S.flags.includes(`seen:${p.id}`);
    return `<li class="place${waits ? ' waits' : ''}">
      <div class="place-head"><span class="place-icon" aria-hidden="true">${p.icon}</span><b>${esc(p.name)}</b><span class="tag place${p.observe ? ' civ' : ''}">${esc(p.kind)}</span>${waits ? '<span class="tag place-new">누군가 기다린다</span>' : ''}${seen ? '' : '<span class="tag unknown">처음</span>'}</div>
      <p class="place-desc">${esc(p.desc)}</p>
      ${p.observe ? '<p class="place-desc treaty">도약을 모르는 문명이다. 바너드 조약에 따라 궤도에서 지켜보기만 한다.</p>' : ''}
      <button data-visit="${p.id}" ${busy ? 'disabled' : ''}>${p.observe ? '궤도 관찰' : '방문'} (${travel}${p.hours}시간)</button>
    </li>`;
  }).join('')}</ul>`;
}

/** The picture for a story of the sky: its constellation (with the star marked), or the body it is about. */
function skyPicture(c: SkyCard): string {
  const at = 'arrive' in c.on ? c.on.arrive : 'survey' in c.on ? SYSTEM_OF[c.on.survey] : undefined;
  const sys = at ? SYSTEM_BY_ID[at] : undefined;
  if (c.con) return constellationArt(c.con, sys && sys.id !== 'sol' ? { ra: sys.ra, dec: sys.dec, name: sys.name.replace(/ \(.+\)/, '') } : undefined);
  const on = c.on;
  const b = 'survey' in on ? BODY_BY_ID[on.survey] : 'kind' in on ? BODY_BY_ID[S.surveyed.find((x) => BODY_BY_ID[x].kind === on.kind) ?? ''] : sys?.bodies[0];
  return b ? planetArt(b.kind, hash(b.id), b.id) : '';
}

const tellSky = (c: SkyCard, prefix = '') => playScene(skyScene(S, c), prefix, skyPicture(c));

/** Questions this star and its surveyed bodies raise, waiting to be asked. */
function skyRows(): string {
  const list = skyHere(S);
  return list.length ? `<div class="sky-asks"><h3>별 이야기 <small>${list.length}</small></h3>${list.map((c) =>
    `<button class="sky-ask" data-sky="${c.id}" ${busy ? 'disabled' : ''}><i aria-hidden="true">${SKY_CATS[c.cat].icon}</i><span>${esc(c.ask)}</span></button>`).join('')}</div>` : '';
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
      ${placeRows(b.id)}
    </li>`;
  }).join('');
  const stranded = isStranded(S) && !busy;
  $('#sys-n').textContent = stranded ? '구조 요청 !' : sys.name.replace(/ \(.+\)/, '');
  $('#btn-sys').classList.toggle('alert', stranded);
  $('#system').innerHTML = `<div class="mission-head"><h2>현재 항성계</h2><button class="ghost" data-close aria-label="닫기">✕</button></div>
    <p class="loc">${esc(sys.name)} <small>${esc(sys.nameEn)} · ${esc(sys.spectral)}</small></p>
    <p class="meta"><span class="tag" style="--c:${REGIONS[regionOf(sys.id) as RegionId].color}">${esc(regionName(sys.id))}</span> 태양에서 ${ly1(sys.dist)}광년</p>
    <p class="desc">${esc(sys.facts)}</p>
    ${skyRows()}
    <ul class="bodies">${rows}</ul>
    ${isStranded(S) && !busy ? '<p class="warn">연료가 바닥났고 이곳엔 채집할 곳도 없다.</p><button class="danger block" id="btn-rescue">구조 요청</button>' : ''}`;
  const P = $('#system');
  P.querySelector<HTMLButtonElement>('[data-close]')!.onclick = () => setPop(null);
  P.querySelectorAll<HTMLButtonElement>('[data-move]').forEach((b) => (b.onclick = () => doMove(b.dataset.move!)));
  P.querySelectorAll<HTMLButtonElement>('[data-dock]').forEach((b) => (b.onclick = () => showStation()));
  P.querySelectorAll<HTMLButtonElement>('[data-survey]').forEach((b) => (b.onclick = () => doSurvey(b.dataset.survey!)));
  P.querySelectorAll<HTMLButtonElement>('[data-skim]').forEach((b) => (b.onclick = () => doSkim(b.dataset.skim!)));
  P.querySelectorAll<HTMLButtonElement>('[data-sky]').forEach((b) => (b.onclick = () => { if (!busy) tellSky(SKY_BY_ID[b.dataset.sky!]); }));
  P.querySelectorAll<HTMLButtonElement>('[data-visit]').forEach((b) => (b.onclick = () => doVisit(b.dataset.visit!)));
  P.querySelectorAll<HTMLButtonElement>('[data-info]').forEach((b) => (b.onclick = () => openBody(b.dataset.info!)));
  $('#btn-rescue')?.addEventListener('click', () => doRescue());
}

/** Systems worth a jump: the hero's next step, story leads, contract destinations. */
function goalSystems() {
  const next = heroEnding(S) ? null : heroProgress(S).next;
  const goal = next ? sysOfPlace(next.where) : null;
  const story = new Map<string, LeadKind>();
  for (const l of leads(S)) {
    const id = l.at && !l.done ? sysOfPlace(l.at) : null;
    if (id && !story.has(id)) story.set(id, l.kind);
  }
  const contract = new Set<string>();
  for (const c of S.contracts) {
    const id = c.kind === 'survey' ? SYSTEM_OF[c.body!] : c.kind === 'bounty' ? c.system! : SYSTEM_OF[c.to!];
    if (id) contract.add(id);
  }
  return { goal, contract, story };
}
const STORY_TAG: Partial<Record<LeadKind, string>> = { main: '메인', crew: '동료', world: '수수께끼' };

function destTags(id: string, g = goalSystems()) {
  const sys = SYSTEM_BY_ID[id];
  const out: string[] = [];
  if (g.goal === id) out.push('<span class="tag goal">▶ 주인공 목표</span>');
  const k = g.story.get(id);
  if (k && STORY_TAG[k]) out.push(`<span class="tag lead-${k}">${STORY_TAG[k]}</span>`);
  if (g.contract.has(id)) out.push('<span class="tag contract">의뢰</span>');
  if (map.hint.has(id)) out.push('<span class="tag story">✦</span>');
  if (sys.bodies.some((b) => b.station)) out.push('<span class="tag station">정거장</span>');
  const places = placesIn(S, id).filter((p) => !p.observe);
  const civs = placesIn(S, id).filter((p) => p.observe);
  if (civs.length) out.push(`<span class="tag civ">원시 문명</span>`);
  if (places.length) out.push(`<span class="tag place${places.some((p) => placeStory(S, p.id)) ? ' place-new' : ''}">명소 ${places.length}</span>`);
  if (!S.visited.includes(id)) out.push('<span class="tag unknown">미방문</span>');
  return out.join('');
}

/** The floating jump card over the chart: everything needed to jump, one tap away (phones included). */
function renderJumpbar() {
  const el = $('#jumpbar');
  const id = map.selected;
  const show = !!id && id !== S.system && !busy && !map.traveling;
  el.hidden = !show;
  $('.view').classList.toggle('has-jump', show);
  if (!show) return;
  const sys = SYSTEM_BY_ID[id!];
  const c = jumpCost(S, id!);
  const can = canJump(S, id!);
  const risk = jumpRisk(S, id!);
  el.classList.toggle('blocked', !can.ok);
  // out of reach: the first stop of the shortest chain of jumps, or a word on the drive
  let via: { id: string; ly: number; hops: number } | null = null;
  let noRoute = false;
  if (!can.ok && !inRange(S, id!)) {
    const path = routeTo(S, id!);
    if (path && path.length > 1) via = { id: path[0], ly: lightYears(S.system, path[0]), hops: path.length };
    else if (!path) noRoute = true;
  }
  el.innerHTML = `<div class="jb-head"><b>${esc(sys.name.replace(/ \(.+\)/, ''))}</b><span class="jb-tags">${destTags(id!)}</span><button class="jb-x" id="jb-close" title="선택 해제">✕</button></div>
    <p class="jb-meta"><span class="tag" style="--c:${REGIONS[regionOf(id!) as RegionId].color}">${esc(regionName(id!))}</span> ${esc(sys.spectral)} · 천체 ${sys.bodies.length}곳${sys.bodies.some((b) => b.station) ? '' : ' · 정거장 없음'}${sys.flare ? ' · <span class="warn-inline">플레어 별</span>' : ''}</p>
    <div class="jb-cost"><span class="jb-ly">${c.ly.toFixed(2)}<small>광년</small></span>${c.deep ? '<span class="tag deep">심우주</span>' : ''}<span>${c.days}<small>일</small></span><span>연료 ${c.fuel}<small>/${S.res.fuel}</small></span><span>식량 ${c.food}</span></div>
    ${inRange(S, id!) ? `<div class="jb-risk r${risk.level}"><span class="rk"><i aria-hidden="true">${[0, 1, 2, 3].map((n) => `<b class="${n <= risk.level ? 'on' : ''}"></b>`).join('')}</i>항로 위험 <b>${risk.name}</b></span><button class="care${S.care ? ' on' : ''}" id="jb-care" aria-pressed="${S.care}" title="도약 기간 +${Math.round(CARE * 100)}%, 난관을 만날 확률 절반">신중 항해 ${S.care ? '켬' : '끔'}</button>${risk.why.length ? `<small>${risk.why.map(esc).join(' · ')}</small>` : ''}</div>` : ''}
    ${can.ok ? '' : `<p class="jb-warn">${esc(can.reason ?? '')}</p>`}
    ${via ? `<button class="link jb-via" id="jb-via">경유 항로 ▸ 먼저 ${esc(SYSTEM_BY_ID[via.id].name.replace(/ \(.+\)/, ''))} <small>(${ly1(via.ly)}광년 · 모두 도약 ${via.hops}번)</small></button>` : ''}
    ${noRoute ? `<p class="jb-hint">지금 엔진으로는 이어지는 항로가 없다. 조선소에서 도약 엔진을 개조하자.</p>` : ''}
    <div class="jb-btns">${can.ok ? '<button class="primary jb-go" id="jb-go">도약 ▶</button>' : ''}<button class="ghost" id="jb-peek">항성계 보기</button></div>`;
  $('#jb-go')?.addEventListener('click', () => doJump(id!));
  $('#jb-care')?.addEventListener('click', () => {
    S.care = !S.care;
    toast([S.care ? `신중 항해: 도약 기간 +${Math.round(CARE * 100)}%, 난관 확률 절반` : '보통 속도로 항해한다']);
    save(S);
    refresh();
  });
  $('#jb-peek').onclick = () => map.focusSystem(id!);
  if (via) $('#jb-via').onclick = () => map.select(via!.id);
  $('#jb-close').onclick = () => map.select(null);
}

/** Destination list: reachable stars and the ones the story points to, nearest first. */
function renderDest() {
  const g = goalSystems();
  const rows = SYSTEMS.filter((x) => x.id !== S.system)
    .map((x) => {
      const reach = inRange(S, x.id);
      const special = g.goal === x.id ? 0 : g.story.get(x.id) === 'main' ? 1 : g.contract.has(x.id) || g.story.has(x.id) || map.hint.has(x.id) ? 2 : 3;
      return { x, reach, special, c: jumpCost(S, x.id), ok: canJump(S, x.id).ok };
    })
    .filter((r) => r.reach || r.special < 3)
    .sort((a, b) => a.special - b.special || Number(b.reach) - Number(a.reach) || a.c.ly - b.c.ly);
  const n = rows.filter((r) => r.ok).length;
  $('#dest-n').textContent = String(n);
  const list = $('#dest');
  if (list.hidden) return;
  list.innerHTML = `<div class="dest-head"><b>도약 목적지</b><small>엔진 한계 ${jumpRange(S)}광년${deepRange(S) ? ` · 심우주 ${ly1(deepRange(S))}` : ''} · 연료 ${S.res.fuel}</small><button class="jb-x" id="dest-close">✕</button></div>
    <ul>${rows.map((r) => `<li class="${r.ok ? '' : 'off'}${map.selected === r.x.id ? ' on' : ''}"><button data-dest="${r.x.id}">
      <span class="dn">${esc(r.x.name.replace(/ \(.+\)/, ''))}<span class="jb-tags">${destTags(r.x.id, g)}</span></span>
      <span class="dc">${ly1(r.c.ly)}광년 · ${r.c.days}일 · 연료 ${r.c.fuel}${r.reach ? (r.ok ? '' : ' · <em>연료 부족</em>') : ' · <em>범위 밖</em>'}</span>
    </button></li>`).join('') || '<li class="off"><span class="dc">닿을 수 있는 별이 없다. 엔진을 개조하거나 연료를 채우자.</span></li>'}</ul>`;
  list.querySelectorAll<HTMLButtonElement>('[data-dest]').forEach((b) => (b.onclick = () => {
    setPop(null);
    map.select(b.dataset.dest!);
  }));
  $('#dest-close').onclick = () => setPop(null);
}

/** On the chart while docked: a way straight back into the station. */
function renderDockBack() {
  const st = S.body ? BODY_BY_ID[S.body].station : undefined;
  const el = $<HTMLButtonElement>('#btn-dock-back');
  el.hidden = !st || view !== 'map' || busy;
  if (st) $('#dock-n').textContent = st.name;
}

/** The chart's selection changed: refresh the dock button, the jump card and the destination list. */
function renderTarget() {
  renderDockBack();
  renderJumpbar();
  renderDest();
}

/** How dangerous a contract is, and its catch. */
function dangerTags(c: Contract, hint = false): string {
  const d = dangerOf(c);
  const t = c.trait ? TRAITS[c.trait] : undefined;
  if (d === 1 && !t) return '';
  const fight = c.kind === 'escort' || c.kind === 'bounty';
  return `<span class="danger d${d}"><span class="tag dg">${d === 3 ? '매우 위험' : '위험'}</span>${t ? `<span class="tag dg">${esc(t.name)}</span>` : ''}${fight ? '<span class="tag dg">전투</span>' : ''}${intactOf(c) < 100 ? `<span class="tag dg">${esc(gaugeOf(c))} ${intactOf(c)}%</span>` : ''}${hint && t ? `<small>${esc(t.hint)}</small>` : ''}</span>`;
}

/** Contracts taken at station boards: listed inside the missions pop-up, each one tap from the chart. */
function contractsBox() {
  if (!S.contracts.length) return '<h3>맡은 의뢰</h3><p class="meta">맡은 의뢰가 없다. 정거장 의뢰 게시판에서 일을 맡을 수 있다.</p>';
  return `<h3>맡은 의뢰 <small>${S.contracts.length}건</small></h3><ul class="contracts">${S.contracts.map((c) => {
    const left = c.deadline - S.day;
    const where = c.kind === 'survey' ? SYSTEM_BY_ID[SYSTEM_OF[c.body!]].name : c.kind === 'bounty' ? SYSTEM_BY_ID[c.system!].name : SYSTEM_BY_ID[SYSTEM_OF[c.to!]].name;
    const warn = c.kind === 'escort' ? (c.ambushed ? ' · 매복 격퇴함' : ' · 도중에 매복 위험') : '';
    const raid = c.kind === 'bounty' && c.system === S.system ? `<button class="danger block" data-raid="${c.id}">은신처 습격</button>` : '';
    const sys = c.kind === 'survey' ? SYSTEM_OF[c.body!] : c.kind === 'bounty' ? c.system! : SYSTEM_OF[c.to!];
    return `<li><button class="goal-hit contract-hit" data-goto="${sys}"><span class="gt"><b>${esc(c.title)}</b></span><span class="gpl"><small>${esc(where)} · 보수 ${c.reward} · <span class="${left < 6 ? 'warn-inline' : ''}">${left}일 남음</span>${warn}</small>${dangerTags(c) || (intactOf(c) < 100 ? `<small>${esc(gaugeOf(c))} ${intactOf(c)}%</small>` : '')}</span><span class="garrow">${sys === S.system ? '보기' : '항로'} ›</span></button>${raid}</li>`;
  }).join('')}</ul>`;
}

function trustPips(v: number) {
  const n = Math.max(0, Math.min(5, Math.round(v / 2)));
  return `<span class="pips">${'<i class="on"></i>'.repeat(n)}${'<i></i>'.repeat(5 - n)}</span>`;
}

const lvBadge = (k: UnitKey) => `<span class="lv-badge" title="전투 레벨">Lv ${lvOf(S, k).lv}</span>`;

function renderCrew() {
  const aboardIds = CREW_ORDER.filter((id) => aboard(S, id));
  const squad = new Set(squadOf(S));
  const compact = aboardIds.length > 6;
  const H = HEROES[S.hero];
  const captain = `<button class="crew-card" data-captain="1" style="--c:${H.color}">${face(H.id, H.name[0])}
    <div><b>${esc(H.name)} <small class="inline">(당신 · 함장)</small></b><small>${esc(H.race)} · 기술 ${SKILLS.rally.name}</small></div>${lvBadge('captain')}</button>`;
  const talks = aboardIds.filter((id) => crewTalk(S, id)).length;
  $('#crew-n').textContent = talks ? String(talks) : '';
  $('#btn-crew').title = talks ? `대화할 동료 ${talks}명` : '함대 · 승무원';
  $('#crew').innerHTML = `<div class="mission-head"><h2>함대</h2><button class="ghost" data-close aria-label="닫기">✕</button></div><h3>${esc(S.ship)} 승무원 <small class="inline">${esc(shipFit(S).name)}</small> <small>${S.crew.length}/${berths(S)}명${S.reserve.length ? ` · 정거장 대기 ${S.reserve.length}` : ''}</small></h3>${captain}
    <div class="${compact ? 'crew-grid' : ''}">${aboardIds.map((id) => {
      const c = CREW[id];
      return `<button class="crew-card${compact ? ' compact' : ''}" data-crew="${id}" style="--c:${c.color}" title="${esc(`${c.name} · ${c.role} · ${c.perk}`)}">
        ${face(id, c.portrait)}
        <div><b>${c.name}${squad.has(id) ? ' <small class="inline squad-mark">⚔</small>' : ''}</b><small>${c.role}${compact ? '' : ` · ${esc(c.perk)}`}</small>${trustPips(trust(S, id))}</div>
        ${crewTalk(S, id) ? '<span class="talk-dot">대화</span>' : ''}${compact ? '' : lvBadge(id)}
      </button>`;
    }).join('')}</div>
    <button class="ghost block" id="btn-roster">동료 명부 (${CREW_ORDER.filter((id) => hired(S, id)).length}/${CREW_ORDER.length})</button>`;
  $('#crew').querySelectorAll<HTMLButtonElement>('[data-crew]').forEach((b) => (b.onclick = () => openCrew(b.dataset.crew as CrewId)));
  $('#crew').querySelector<HTMLButtonElement>('[data-captain]')!.onclick = openCaptain;
  $('#crew').querySelector<HTMLButtonElement>('[data-close]')!.onclick = () => setTopPop(null);
  $('#btn-roster').onclick = () => openJournal('mates');
  // the fleet always has its own section here, so the pop-up says how to start one
  const nextFame = nextEscortFame(S);
  const fleetNote = !maxEscorts(S) ? `<p class="meta">명성 ${nextFame}부터 조선소에서 호위함을 들일 수 있다.</p>` : !S.fleet.length ? '<p class="meta">호위함이 없다. 조선소에서 들일 수 있다.</p>' : '';
  $('#crew').insertAdjacentHTML('beforeend', `<h3 class="sub">호위 함대 <small>${S.fleet.length}/${maxEscorts(S)}척</small></h3>${S.fleet.map((e) => `<div class="escort-row"><b>${esc(e.name)}</b><small>${HULLS[e.cls].name}</small>${bar(e.hull, HULLS[e.cls].hull, 'hull')}</div>`).join('')}${fleetNote}`);

}

// ───────────────────────────── tips (one strip at the bottom of the screen)

let tipAt = 0;
let tipKey = '';
/** Tips sit folded to one line; tapping the line opens the full tip with prev/next. */
let tipOpen = false;

/** Game tips for the current situation; shown one at a time with prev/next. */
function tipList(): string[] {
  const t: string[] = [];
  t.push(`별을 누르면 정보와 도약 비용이 보인다. 지금 엔진으로는 ${jumpRange(S)}광년까지 한 번에 뛸 수 있다.${deepRange(S) ? ` 심우주 도약 엔진으로는 41광년 바깥으로 ${ly1(deepRange(S))}광년까지 뛸 수 있다.` : ''}`);
  t.push('마우스 휠이나 오른쪽 위 단추로 은하 전체까지 멀리 보거나, 별 하나의 항성계까지 가까이 볼 수 있다.');
  if (!S.contracts.length) t.push('정거장 의뢰 게시판에서 일을 맡을 수 있다. 맡은 의뢰는 위쪽 미션 단추에 모이고, 누르면 그 별까지 항로가 잡힌다.');
  if (S.faults.length) t.unshift(`배에 고장이 있다: ${S.faults.map((f) => `${FAULTS[f.id].name} (${FAULTS[f.id].effect})`).join(', ')}. 정거장 보급소에서 고치거나, 항성도의 「배 고장」 단추에서 며칠 들여 직접 고칠 수 있다.`);
  t.push(`별을 고르면 항로 위험이 보인다. 위험한 의뢰를 맡았거나, 처음 가는 별이거나, 먼 도약일수록 높다. 「신중 항해」를 켜면 기간이 ${Math.round(CARE * 100)}% 늘지만 난관을 만날 확률이 절반이 된다.`);
  const free = berths(S) - S.crew.length;
  t.push(free > 0 ? `빈 선실이 ${free}칸 있다. 정거장 주점에서 새 동료를 만날 수 있다.` : '선실이 꽉 찼다. 새 동료는 정거장에서 대기한다. 조선소에서 선실을 넓힐 수 있다.');
  const here = placesIn(S, S.system);
  t.push(here.length
    ? `이 항성계에는 명소가 ${here.length}곳 있다 (${here.map((p) => p.name).join(', ')}). 「현재 항성계」 단추에서 방문할 수 있다. 사람을 만나거나 작은 사건이 일어난다.`
    : `정거장 말고도 별 곳곳에 명소가 있다 (모두 ${PLACES.length}곳). 도약 목적지의 「명소」 표시를 찾아보자.`);
  const asks = skyHere(S);
  t.push(asks.length
    ? `이곳에 얽힌 별 이야기가 ${asks.length}편 있다. 「현재 항성계」에서 물어보자: ${asks[0].ask}`
    : `새로운 별에 닿거나 천체를 탐사하면 동료들이 별자리와 신화, 과학 이야기를 들려준다. 들은 이야기는 항해일지 「별지식」에 모인다 (${skyKnown(S).length}/${SKY.length}).`);
  if (maxEscorts(S) && !S.fleet.length) t.push('조선소에서 호위함을 들일 수 있다. 호위함은 함대전에서 함께 싸운다.');
  return t;
}

function renderTips() {
  const list = tipList();
  const key = list.join('\n');
  if (key !== tipKey) {
    tipKey = key;
    tipAt = Math.min(tipAt, list.length - 1);
  }
  const n = list.length;
  const tips = $('#tips');
  tips.classList.toggle('open', tipOpen);
  const head = `<button class="tips-head" id="tip-toggle" aria-expanded="${tipOpen}" aria-controls="tip-body">
      <span class="tips-title">게임 팁</span>
      <span class="tips-peek">${tipOpen ? '' : esc(list[tipAt])}</span>
      <small>${tipAt + 1} / ${n}</small><span class="tips-caret" aria-hidden="true">▾</span>
    </button>`;
  tips.innerHTML = tipOpen ? `${head}
    <div id="tip-body">
      <p class="hint tip-text">${esc(list[tipAt])}</p>
      <div class="tips-nav">
        <button class="ghost" id="tip-prev" ${n < 2 ? 'disabled' : ''} aria-label="이전 팁">‹ 이전</button>
        <button class="ghost" id="tip-next" ${n < 2 ? 'disabled' : ''} aria-label="다음 팁">다음 ›</button>
      </div>
    </div>` : head;
  $('#tip-toggle').onclick = () => { tipOpen = !tipOpen; renderTips(); };
  if (!tipOpen) return;
  $('#tip-prev').onclick = () => { tipAt = (tipAt - 1 + n) % n; renderTips(); };
  $('#tip-next').onclick = () => { tipAt = (tipAt + 1) % n; renderTips(); };
}

/** The open step whose way-of-play need was last seen unmet: when it fills, tell the captain the story can go on. */
let waitingStep = -1;
function watchNeeds() {
  const nn = inGame ? nextNeeds(S) : undefined;
  if (nn && !nn.ok) { waitingStep = nn.index; return; }
  if (nn && nn.ok && waitingStep === nn.index) {
    const next = heroProgress(S).next;
    toast([`${STYLES[S.hero].name} 조건 달성!`, ...(next ? [`이제 ${placeName(next.where)}에서 이야기가 이어진다`] : [])]);
  }
  waitingStep = -1;
}

function refresh() {
  watchNeeds();
  const paid = inGame ? payHeroSteps(S) : [];
  if (paid.length) {
    save(S);
    toast(paid);
  }
  map.hint = new Set(perk(S, 'story') ? [...storyBodies(S)].map((b) => SYSTEM_OF[b]) : []);
  map.hintBodies = new Set(perk(S, 'story') ? [...storyBodies(S)] : []);
  map.placeBodies = new Map(placesIn(S, S.system).map((p) => [p.body, !!placeStory(S, p.id)]));
  renderStats();
  renderLeads();
  $('#btn-faults').hidden = !S.faults.length;
  $('#faults-n').textContent = String(S.faults.length);
  renderSystem();
  renderTarget();
  renderCrew();
  renderTips();
  if (view === 'station') renderStation();
  tutorial.sync();
  const onTitle = $('#title').hidden === false;
  const sky = onTitle ? [] : skyNews(S);
  if (sky.length) {
    save(S);
    toast(sky);
  }
  const news = onTitle ? [] : loreNews(S);
  if (news.length) {
    save(S);
    toast(news.length > 3 ? [...news.slice(0, 2), `세계관 기록 ${news.length - 2}건 더 (기록 > 세계관)`] : news);
  }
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
  if (isHero(node.speaker)) {
    const h = HEROES[node.speaker];
    const you = node.speaker === S.hero ? ' · 당신' : '';
    return `<div class="speaker" style="--c:${h.color}">${face(h.id, h.name[0], 'talk')}<b>${esc(h.name)}</b><small>${esc(h.race)} · ${esc(h.role)}${you}</small></div>`;
  }
  const c = CREW[node.speaker as CrewId];
  if (c) return `<div class="speaker" style="--c:${c.color}">${face(node.speaker, c.portrait, 'talk')}<b>${c.name}</b><small>${c.role}</small></div>`;
  return `<div class="speaker other">${face(node.speaker, node.speaker.slice(0, 1), 'talk')}<b>${esc(node.speaker)}</b></div>`;
}

/** Result of the last battle a scene choice started (bounty raids read it). */
type BattleResult = { id: string; win: boolean };
let lastBattle: BattleResult | null = null;
/** Counts scenes, so a jump tells a story of the sky only when nothing else happened. */
let scenesPlayed = 0;

function playScene(sc: Scene, prefix = '', picture = '', battleOpts: BattleOpts = {}): Promise<void> {
  return new Promise((resolve) => {
    busy = true;
    scenesPlayed++;
    markDone(S, sc);
    const pic = picture || eventArt(sc.id, sc.title);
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
            const o = ok && ch.roll ? odds(S, ch.roll) : undefined;
            return `<button class="choice${ok ? '' : ' locked'}" data-i="${i}" ${ok ? '' : 'disabled'}>${esc(ch.text)}${ok ? '' : `<small>${esc(ch.lockedHint ?? '')}</small>`}${o ? `<small class="odds ${o.p >= 65 ? 'good' : o.p >= 45 ? 'even' : 'bad'}"><b>성공 ${o.p}%</b>${o.why.length ? ` · ${o.why.map(esc).join(' · ')}` : ''}</small>` : ''}</button>`;
          }).join('')
        : `<button class="choice cont" data-cont="1">${node.next ? '계속' : '닫기'} ▸</button>`;
      box.innerHTML = `<div class="dialogue">
        <div class="scene-title">${esc(prefix)}${esc(sc.title)}</div>
        ${pic ? `<div class="event-art${id === sc.start ? '' : ' strip'}">${pic}</div>` : ''}
        ${speakerHtml(node)}
        <div class="text">${paras(node.text)}</div>
        ${notes.length ? `<div class="notes">${notes.map((n) => `<span>${esc(n)}</span>`).join('')}</div>` : ''}
        <div class="choices">${choiceHtml}</div>
      </div>`;
      box.querySelectorAll<HTMLButtonElement>('.choice').forEach((b) => {
        b.onclick = async () => {
          if (b.dataset.cont) return show(node.next);
          const ch = visible[Number(b.dataset.i)];
          const won = tryRoll(S, ch);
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
          if (ch.roll) toast([won ? '성공!' : '실패…']);
          show(won ? ch.next : ch.fail);
        };
      });
      (box.querySelector('.choice:not([disabled])') as HTMLButtonElement | null)?.focus({ preventScroll: true });
      // long pages start at the picture, not at the button
      box.scrollTop = 0;
      box.querySelector('.dialogue')!.scrollTop = 0;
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
  } else if (heroEnding(S) && !S.flags.includes('hero_end_shown')) {
    S.flags.push('hero_end_shown');
    save(S);
    openHeroEnding();
  }
}

// ───────────────────────────── actions

async function doJump(id: string) {
  if (busy || !canJump(S, id).ok) return;
  busy = true;
  view = 'map';
  $('#station').hidden = true;
  const from = S.system;
  const deep = jumpCost(S, id).deep;
  const told = pickTravelEvent(S, Math.random, id);
  // story events that must play come first; otherwise a hardship of the road takes the place of the usual small event
  const event = (told?.priority ?? 0) > 0 ? told : pickHazard(S, id) ?? told;
  map.selected = null;
  setPop(null);
  renderJumpbar();
  renderDockBack();
  if (deep) toast(['심우주 도약 · 승무원들이 동면 캡슐에 들어간다']);
  await new Promise<void>((r) => map.animateJump(from, id, r));
  const notes = jump(S, id);
  busy = false;
  save(S);
  refresh();
  tutorial.did('jump');
  toast(notes);
  const before = scenesPlayed;
  let hull = S.res.hull;
  /** Hull lost since the last look shakes the touchy cargo. */
  const jolt = () => {
    toast(joltCargo(S, hull - S.res.hull));
    hull = S.res.hull;
  };
  if (event) await playScene(event, event.trigger === 'hazard' ? '항해 난관 · ' : '도약 중 · ');
  jolt();
  if (S.res.hull <= 0) return afterScenes();
  for (const t of contractTroubles(S)) {
    if (!S.contracts.includes(t.contract)) continue; // lost on the way
    t.contract.struck = true;
    S.trouble = t.contract.id;
    await playScene(t.scene, `${t.contract.title} · `);
    delete S.trouble;
    save(S);
    jolt();
    if (S.res.hull <= 0) return afterScenes();
  }
  await playAll(arrivalScenes(S));
  await storyWaits(S.system);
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
  jolt();
  if (scenesPlayed === before && S.res.hull > 0) {
    const star = skyOfStar(S);
    const watch = star || Math.random() < 0.5 ? undefined : skyWatch(S, deep ? 'deep' : 'jump');
    if (star) await tellSky(star);
    else if (watch) await tellSky(watch, '항해 당직 · ');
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

/** At the place where the hero's next step waits, but the captain has not yet played their way enough: say why,
 *  in person when someone there turns the captain away, and point at one thing to do next. */
async function storyWaits(place: string) {
  const next = heroProgress(S).next;
  const nn = nextNeeds(S);
  if (!next || !nn || nn.ok || next.where !== place) return;
  const bad = nn.rows.filter((r) => !r.ok);
  const left = bad.map((r) => `${r.label} ${num(r.have)}/${num(r.want)}${r.unit}`).join(', ');
  const hint = styleHint(S);
  const info = `${nn.why}\n\n${STYLES[S.hero].name}: ${left}\n${bad.map((r) => METERS[r.id].how).join(' · ')}${hint ? `\n\n💡 ${hint.text}` : ''}\n\n조건을 채운 뒤 이곳에 다시 오면 이야기가 이어진다. (진행 상황은 「미션」의 주인공의 길)`;
  const who = STYLES[S.hero].steps[nn.index]?.who;
  await playScene({
    id: `_wait${Date.now()}`, title: '주인공의 길 · 아직 때가 아니다', trigger: 'travel', once: false, start: who ? 'a' : 'b',
    nodes: { ...(who ? { a: { speaker: who.speaker, text: who.text, next: 'b' } } : {}), b: { text: info } },
  });
}

/** Story scenes now waiting at the station the ship is docked at (a need met since docking, a save loaded there). */
async function pendingDock() {
  // only story that plays once: offers that come back on every docking wait for the next real docking
  const due = S.body && BODY_BY_ID[S.body].station ? dockAutoScenes(S).filter((sc) => sc.once !== false) : [];
  if (!due.length) return false;
  await playAll(due);
  await afterScenes();
  return true;
}

/** Once, after the opening scene: how this captain plays, and what they start with to try it. */
async function styleIntro() {
  if (S.flags.includes('style_intro') || !inGame) return;
  S.flags.push('style_intro');
  const st = STYLES[S.hero];
  const hint = styleHint(S);
  await notice(`플레이 방식 · ${st.name}`,
    `${st.desc}\n\n${st.tips.map((x, i) => `${i + 1}. ${x}`).join('\n')}\n\n시작 지원: ${st.starter}${hint ? `\n\n지금 할 수 있는 일: ${hint.text}` : ''}\n\n진행 상황은 「미션」 패널의 주인공의 길에서 언제든 볼 수 있다.`);
  save(S);
}

/** First landing at a port: how it feels to come in, by how developed it is (data/civ). Once per port. */
async function firstLanding() {
  const id = S.body;
  if (!id || !BODY_BY_ID[id].station || S.flags.includes(`landed:${id}`)) return;
  S.flags.push(`landed:${id}`);
  const civ = portCiv(id);
  const t = TIERS[civ.tier];
  await notice(`첫 입항 · ${BODY_BY_ID[id].station!.name}`, `${t.landing}\n\n${civ.scene}\n\n${t.name} · 인구 ${civ.pop}\n${t.desc}`, [], stationExterior(id, BODY_BY_ID[id].station!.economy, FACTIONS[BODY_BY_ID[id].station!.faction].color, hash(id)));
}

async function enterStation() {
  await firstLanding();
  await playAll(dockAutoScenes(S));
  await styleIntro();
  if (S.body) await storyWaits(S.body);
  await afterScenes();
  if (S.body && BODY_BY_ID[S.body].station) showStation();
}

async function doSurvey(body: string) {
  if (busy) return;
  const b = BODY_BY_ID[body];
  const notes = survey(S, body);
  save(S);
  refresh();
  tutorial.did('survey');
  const report = { title: `탐사 보고 · ${b.name}`, text: `${b.facts}\n\n현장 기록: ${b.note}` };
  const pic = planetArt(b.kind, hash(b.id), b.id);
  const story = skyOfBody(S, body);
  if (story) {
    await playScene(skyScene(S, story, report), '', pic);
    toast(notes);
  } else await notice(report.title, report.text, notes, pic);
  await playAll(surveyScenes(S, body));
  await afterScenes();
  // surveying the station's own world can be what the story was waiting for
  if (await pendingDock()) showStation();
}

async function doSkim(body: string) {
  if (busy) return;
  toast(skim(S, body));
  save(S);
  refresh();
  const story = S.res.hull > 0 ? skyWatch(S, 'skim') : undefined;
  if (story) await tellSky(story);
  await afterScenes();
}

async function doVisit(id: string) {
  if (busy) return;
  const p = PLACE_BY_ID[id];
  const b = BODY_BY_ID[p.body];
  const notes = visitPlace(S, id);
  const sc = placeEvent(S, id);
  save(S);
  refresh();
  const pic = (scId: string) => eventArt(scId, p.name) || placeArt(id, p.name) || planetArt(b.kind, hash(b.id), b.id);
  if (sc) {
    toast(notes);
    await playScene(sc, `${p.icon} ${p.name} · `, pic(sc.id));
  } else {
    const line = p.quiet[Math.floor(Math.random() * p.quiet.length)];
    await notice(`${p.icon} ${p.name}`, `${p.desc}\n\n${line}`, notes, pic(`_place_${id}`));
  }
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

/** A badge on the station services this captain's way of play lives by. */
function styleMark(...ids: MeterId[]): string {
  const st = STYLES[S.hero];
  return ids.some((m) => st.meters.includes(m)) && !heroProgress(S).done ? `<span class="style-mark">★ ${esc(st.name)}</span>` : '';
}
/** For traders: the run that pays best from this market right now. */
function tradeTip(station: string): string {
  if (!STYLES[S.hero].meters.some((m) => m === 'profit' || m === 'haul') || heroProgress(S).done) return '';
  const bt = bestTrade(S, station);
  return bt ? `<p class="style-tip">💡 지금 시세로는 ${esc(GOODS[bt.good].name)}을(를) 사서 ${esc(BODY_BY_ID[bt.to].station!.name)}에 팔면 칸당 약 +${bt.gain}.</p>` : '';
}

/** Riddles of the sky: open ones with their clues, then what the academy still offers. */
function questCard(q: SkyQuest, where: 'academy' | 'journal'): string {
  const ready = questReady(S, q);
  const hinted = questHinted(S, q);
  const goals = q.goals.map((g) => {
    const at = g.visit ? SYSTEM_BY_ID[g.visit].name : BODY_BY_ID[g.survey!].name;
    const met = goalMet(S, g);
    return `<li class="${met ? 'ok' : ''}">${esc(g.clue)}${met || hinted ? ` <b>${esc(at)}</b>` : ''} <small>${g.visit ? '찾아가기' : '탐사하기'}</small></li>`;
  }).join('');
  const btn = where === 'journal' ? '' : ready
    ? `<button class="primary" data-sq="solve" data-id="${q.id}">답 알리기 (+${q.reward})</button>`
    : hinted ? '' : `<button data-sq="hint" data-id="${q.id}" ${S.res.credits < HINT_PRICE ? 'disabled' : ''}>사서에게 별 이름 묻기 (${HINT_PRICE})</button>`;
  return `<div class="riddle${ready ? ' ready' : ''}"><b>${esc(q.title)}</b><p>${esc(q.clue)}</p><ul>${goals}</ul>${btn}</div>`;
}

function questBoard(): string {
  const open = questsOpen(S);
  const offers = questOffers(S);
  const full = open.length >= QUEST_MAX;
  if (!open.length && !offers.length) return '';
  return `<h4 class="riddle-head">별 수수께끼 <small>${SKY_QUESTS.filter((q) => questSolved(S, q)).length}/${SKY_QUESTS.length} 풀이</small></h4>
    <p class="hint">글귀가 가리키는 별을 알아내 찾아갔다가, 어느 학회에든 답을 알리면 된다.</p>
    ${open.map((q) => questCard(q, 'academy')).join('')}
    ${offers.map((q) => `<details class="riddle offer"><summary><b>${esc(q.title)}</b> <small>보수 ${q.reward} · 명성 ${q.fame}</small></summary><p>${esc(q.clue)}</p><button data-sq="take" data-id="${q.id}" ${full ? 'disabled' : ''}>${full ? `한 번에 ${QUEST_MAX}개까지` : '이 수수께끼 맡기'}</button></details>`).join('')}`;
}

/** A question about a story already heard; a wrong answer costs nothing and gets explained. */
async function playQuiz(station: string) {
  const quiz = portQuiz(S, station);
  if (!quiz) return;
  toast(spendHours(S, HOURS.quiz));
  const { card } = quiz;
  S.flags = S.flags.filter((f) => !f.startsWith('_quiz:'));
  const nodes: Record<string, SceneNode> = {
    a: { speaker: quiz.who, text: `${quiz.line}\n${card.quiz.q}`, choices: quiz.options.map((o, i) => ({ text: o, next: `r${i}` })) },
  };
  quiz.options.forEach((o, i) => {
    nodes[`r${i}`] = { text: `${o === card.quiz.a ? '"맞아요! 정말 별을 보고 다니는 사람이네."' : `"아깝네요. 답은 「${card.quiz.a}」."`}\n${card.quiz.why}`, effect: { set: [`_quiz:${i}`] } };
  });
  await playScene({ id: '_quiz', title: '별 문답', trigger: 'travel', once: false, start: 'a', nodes });
  const i = quiz.options.findIndex((_, k) => S.flags.includes(`_quiz:${k}`));
  S.flags = S.flags.filter((f) => !f.startsWith('_quiz:'));
  toast(answerQuiz(S, station, card, quiz.options[i]).notes);
  save(S);
  refresh();
}

function showStation() {
  if (!S.body || !BODY_BY_ID[S.body].station) return;
  view = 'station';
  $('#station').hidden = false;
  setPop(null);
  refresh();
  $('#station').scrollTop = 0;
}

function showMap() {
  view = 'map';
  $('#station').hidden = true;
  refresh();
  if (inGame) tutorial.did('undock');
}

/** ▲/▼ next to a supply price that differs from the standard one. */
const priceMark = (p: number, base: number) => (p > base ? ' <em class="dear">▲비쌈</em>' : p < base ? ' <em class="cheap">▼쌈</em>' : '');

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
  const quiz = portQuiz(S, body.id);
  const tavern = tavernScenes(S);
  const edge = perk(S, 'trade');
  const rp = repairPrice(S);
  // rumours of shipmates not yet met, nearest first
  const here = SYSTEM_OF[body.id];
  const rumours = MATES.filter((m) => !hired(S, m.id) && m.home !== body.id)
    .sort((a, b) => lightYears(here, SYSTEM_OF[a.home]) - lightYears(here, SYSTEM_OF[b.home]))
    .slice(0, Math.min(2, tierOf(body.id).rumours));
  const civ = portCiv(body.id);
  const tier = TIERS[civ.tier];
  const R = { ...tier.rooms, ...civ.rooms };
  const fuelP = supplyPrice(body.id, 'fuel');
  const foodP = supplyPrice(body.id, 'food');
  const exp = new Set(exportsOf(body.id));
  const imp = new Set(importsOf(body.id));
  const newsHere = marketNews(body.id, S.day);
  const goods = GOOD_ORDER.filter((g) => S.cargo[g] > 0 || (price(S, body.id, g) !== undefined && (COMMON.has(g) || exp.has(g) || imp.has(g))))
    .sort((a, b) => Number(exp.has(b)) - Number(exp.has(a)) || Number(imp.has(b)) - Number(imp.has(a)));
  const rows = goods.map((g) => {
    const p = price(S, body.id, g, edge);
    const sp = sellPrice(S, body.id, g, edge);
    const buyable = p !== undefined && forSale(body.id, g);
    const rel = p !== undefined ? p / GOODS[g].base : 1;
    const tag = exp.has(g) ? '<span class="tag mk exp">특산</span>' : imp.has(g) ? '<span class="tag mk imp">수요</span>' : '';
    const hot = newsHere?.good === g ? `<span class="tag mk ${newsHere.kind === 'shortage' ? 'imp' : 'exp'}">${newsHere.kind === 'shortage' ? '품귀' : '과잉'}</span>` : '';
    const room = Math.max(0, Math.min(cargoFree(S), p ? Math.floor(S.res.credits / p) : 0));
    return `<tr title="${esc(GOODS[g].desc)} ${esc(GOOD_LORE[g] ?? '')}"><td>${GOODS[g].name}${GOODS[g].perishable ? ' <small>(상함)</small>' : ''} ${tag}${hot}</td><td class="num ${buyable ? (rel < 0.85 ? 'cheap' : rel > 1.25 ? 'dear' : '') : ''}">${buyable ? p : '-'}</td><td class="num">${sp ?? '-'}</td><td class="num">${S.cargo[g]}</td>
      <td class="btns">${buyable ? `<button data-buy="${g}" data-n="1" ${room < 1 ? 'disabled' : ''}>사기</button><button data-buy="${g}" data-n="5" ${room < 1 ? 'disabled' : ''}>×5</button>` : ''}${sp !== undefined ? `<button data-sell="${g}" data-n="1" ${S.cargo[g] < 1 ? 'disabled' : ''}>팔기</button><button data-sell="${g}" data-n="${S.cargo[g]}" ${S.cargo[g] < 2 ? 'disabled' : ''}>전부</button>` : ''}</td></tr>`;
  }).join('');
  const market = MARKETS[body.id];
  const alsoWanted = GOOD_ORDER.filter((g) => !goods.includes(g) && g !== 'relic' && (sellPrice(S, body.id, g, edge) ?? 0) > GOODS[g].base);
  const rumourNews = marketRumours(S, body.id).slice(0, tier.rumours);

  const board = st.services.includes('contracts') ? contractBoard(S, body.id) : [];
  const ups = st.services.includes('shipyard') ? (Object.keys(UPGRADES) as UpgradeId[]).map((u) => {
    const cur = UPGRADES[u].levels[S.up[u]];
    const next = UPGRADES[u].levels[nextLevel(S, u)];
    const block = upgradeBlock(S, body.id, u);
    const p = upgradePrice(S, u);
    return `<div class="row"><span>${UPGRADES[u].name} <small>${cur.label}${next ? ` → ${next.label} (${(u === 'quarters' ? shipFit(S).berths + next.value : next.value).toLocaleString('ko-KR')}${UPGRADES[u].unit}) · 설치 ${installDays(S, u)}일` : ''}</small></span>
      <span class="btns">${block ? `<small>${block}</small>` : `<button data-up="${u}" ${S.res.credits < p! ? 'disabled' : ''}>${p}</button>`}</span></div>`;
  }).join('') : '';

  $('#station').className = `port tier-${civ.tier}`;
  $('#station').innerHTML = `
    <div class="port-banner">${stationExterior(body.id, st.economy, FACTIONS[st.faction].color, hash(body.id))}</div>
    <div class="map-left port-left"><button class="map-btn" id="btn-undock"><i class="mb-ic">▶</i><span class="mb-l">항성도로</span><span class="mb-v">${esc(SYSTEM_BY_ID[S.system].name)}</span></button></div>
    <div class="port-head">
      <div><h2>${esc(st.name)}</h2> <span class="tag" style="--c:${FACTIONS[st.faction].color}">${FACTIONS[st.faction].name}</span> <span class="tag">${ECON[st.economy].name}</span>
      <div class="civ-line"><span class="civ-tier" title="${esc(tier.desc)}"><span class="civ-pips" aria-hidden="true">${[1, 2, 3, 4, 5].map((n) => `<i class="${n <= civ.tier ? 'on' : ''}"></i>`).join('')}</span><b>${esc(tier.name)}</b></span><span class="civ-pop">인구 ${esc(civ.pop)}</span></div>
      ${civ.scene ? `<p class="civ-scene">${esc(civ.scene)}</p>` : ''}
      <p class="desc">${esc(st.desc)} ${esc(SYSTEM_BY_ID[S.system].name)}, ${esc(body.name)}.</p>
      ${STATION_LORE[body.id] ? `<p class="lore-line">${esc(STATION_LORE[body.id])}</p>` : ''}</div>
    </div>
    <div class="port-news card">${art(tavernScene(civ.tier, civ.look), 'side')}<div><h3>소식 · ${R.tavern}</h3>
      ${news.map((sc) => `<button class="news" data-scene="${sc.id}">${esc(sc.title)} <small>${HOURS.scene}시간</small></button>`).join('')}
      ${tavern.map((sc) => {
        const c = CREW[sc.recruit!];
        return `<button class="mate-meet" data-meet="${sc.id}" style="--c:${c.color}">${face(c.id, c.portrait)}<span><b>${esc(sc.title)}</b><small>${esc(c.role)} ${esc(c.name)} · ${esc(c.perk)} · ${HOURS.scene}시간</small></span></button>`;
      }).join('')}
      ${quiz ? `<button class="sky-ask" id="btn-quiz"><i aria-hidden="true">?</i><span>${esc(quiz.who)}${iga(quiz.who)} 별에 대해 묻는다 <small>${HOURS.quiz * 60}분</small></span></button>` : ''}
      ${rumours.length ? `<p class="hint rumour">${rumours.map((m) => `소문: ${esc(BODY_BY_ID[m.home].station!.name)}(${esc(SYSTEM_BY_ID[SYSTEM_OF[m.home]].name)})에 ${esc(m.role)}${iga(m.role)} 있다던데…`).join('<br>')}</p>` : ''}
      ${rumourNews.length ? `<p class="hint rumour">${rumourNews.map((n) => `시장 소문: ${esc(newsText(n))}`).join('<br>')}</p>` : ''}
      ${!news.length && !quiz && !tavern.length && !rumours.length && !rumourNews.length ? '<p class="hint">주점이 조용하다.</p>' : ''}
    </div></div>
    <div class="port-grid">
      <div class="card" id="st-supply">
        ${art(supplyScene(civ.tier, civ.look))}<h3>${R.supply}</h3>
        <div class="row"><span>연료 <small>${fuelP}/단위${priceMark(fuelP, PRICES.fuel)}</small></span><span class="btns"><button data-fuel="10" ${fuelNeed < 1 ? 'disabled' : ''}>+10</button><button data-fuel="${fuelNeed}" ${fuelNeed < 1 ? 'disabled' : ''}>가득 (${fuelNeed * fuelP})</button></span></div>
        <div class="row"><span>식량 <small>${foodP}/단위${priceMark(foodP, PRICES.food)}</small></span><span class="btns"><button data-food="20" ${foodNeed < 1 ? 'disabled' : ''}>+20</button><button data-food="${foodNeed}" ${foodNeed < 1 ? 'disabled' : ''}>가득 (${foodNeed * foodP})</button></span></div>
        <div class="row"><span>선체 수리 <small>${rp}/포인트</small></span><span class="btns"><button data-repair="1" ${repairNeed < 1 ? 'disabled' : ''}>전부 (${Math.ceil(repairNeed * rp)})</button></span></div>
        ${S.faults.map((f) => `<div class="row fault"><span>${FAULTS[f.id].icon} ${esc(FAULTS[f.id].name)} <small>${esc(FAULTS[f.id].effect)}</small></span><span class="btns"><button data-mend="${f.id}" ${S.res.credits < faultPrice(S, f.id) ? 'disabled' : ''}>${f.id === 'sick' ? '치료' : '수리'} (${faultPrice(S, f.id)}) <small>${HOURS.fault}시간</small></button></span></div>`).join('')}
        <p class="hint">보급 한 번에 ${HOURS.supply}시간, 수리는 1시간에 ${HOURS.repairPer}포인트. 하루에 식량 ${foodPerDay(S)}. 도약 연료는 거리 1광년마다 약 1.2${perk(S, 'fuel') ? ` (${esc(CREW[perkSource(S, 'fuel')!].name)} 덕분에 ${Math.round(perk(S, 'fuel') * 100)}% 절약)` : ''}. 심우주 도약은 거리가 열 배로 늘 때 연료가 9쯤 더 든다.</p>
      </div>
      <div class="card">
        ${art(dockScene(civ.tier, civ.look))}<h3>${R.dock} 일거리 ${styleMark('shifts')}</h3>
        <p>${R.dock}에서 짐을 나르면 품삯을 받는다. 일감이 떨어지면 다른 별에 다녀오는 동안 ${ODD_JOB.regen}일마다 한 교대씩 다시 생긴다. 큰돈은 의뢰와 미션으로 벌자.</p>
        <div class="row"><span>짐 나르기 <small>${HOURS.shift}시간 · 남은 일감 ${jobsLeft(S, body.id)}/${jobsMax(S, body.id)}</small></span><span class="btns">${jobsLeft(S, body.id) ? `<button data-job="1">일하기 (+${jobPay(S, body.id)})</button>` : errandOpen(S, body.id) ? `<button data-job="1">급한 심부름 (하루, +${ERRAND.pay})</button>` : '<button disabled>일감 없음</button>'}</span></div>
        ${!jobsLeft(S, body.id) && errandOpen(S, body.id) ? '<p class="hint">주머니가 빈 함장에게 부두 반장이 심부름을 내준다. 떠날 연료값은 된다.</p>' : ''}
      </div>
      ${st.services.includes('contracts') ? `<div class="card" id="st-contracts">
        ${art(contractsScene(civ.tier, civ.look))}<h3>${R.contracts} ${styleMark('contracts', 'allies', 'wins')}</h3>
        ${board.length ? board.map((k) => `<div class="contract"><div><b>${esc(k.title)}</b><small>보수 ${k.reward} · 기한 ${k.deadline - S.day}일${k.units ? ` · 화물 ${k.units}칸` : ''}</small>${dangerTags(k, true)}</div><button data-accept="${k.id}">맡기 <small>${HOURS.contract}시간</small></button></div>`).join('') : '<p class="hint">지금은 의뢰가 없다. 며칠 뒤 다시 들러 보자.</p>'}
      </div>` : ''}
      <div class="card market-card" id="st-market">
        ${art(marketScene(civ.tier, civ.look))}<h3>${R.market} ${styleMark('profit', 'haul')}</h3>${tradeTip(body.id)}
        ${market ? `<p class="hint why">${esc(market.why)}</p>` : ''}
        ${newsHere ? `<p class="market-news ${newsHere.kind}">소식: ${esc(newsText(newsHere))}</p>` : ''}
        ${rows ? `<table class="market"><thead><tr><th>품목</th><th class="num">살 때</th><th class="num">팔 때</th><th class="num">보유</th><th></th></tr></thead><tbody>${rows}</tbody></table>` : '<p class="hint">거래할 물건이 없다.</p>'}
        ${alsoWanted.length ? `<p class="hint">여기서 사 주는 다른 특산품: ${alsoWanted.map((g) => `${GOODS[g].name} ${sellPrice(S, body.id, g, edge)}`).join(' · ')}</p>` : ''}
        <p class="hint"><b>특산</b>은 여기서 싸게 나는 물건, <b>수요</b>는 여기서 비싸게 사 주는 물건이다. 한 번에 많이 사면 값이 오르고 많이 팔면 떨어지며, 며칠 지나면 돌아온다. 짐 한 칸을 싣고 내리는 데 15분. 시세는 12일마다 바뀐다.</p>
      </div>
      ${st.services.includes('shipyard') ? `<div class="card">${art(shipyardScene(civ.tier, civ.look))}<h3>${R.shipyard}</h3>${ups}${perk(S, 'shipyard') ? `<p class="hint">${esc(CREW[perkSource(S, 'shipyard')!].name)}이(가) 흥정해서 ${Math.round(perk(S, 'shipyard') * 100)}% 할인 중.</p>` : ''}</div>` : ''}
      ${S.reserve.length || S.crew.length > 4 ? `<div class="card"><h3>선실 배정 <small>${S.crew.length}/${berths(S)}명</small></h3>
        <p class="hint">정박 중에는 배에 탈 동료와 정거장에서 기다릴 동료를 바꿀 수 있다. 기다리는 동료는 어느 정거장에서든 다시 태울 수 있다.</p>
        ${S.reserve.length ? `<h4>정거장에서 대기 중</h4>${S.reserve.map((id) => `<div class="row"><span>${face(id, CREW[id].portrait, 'mini')} ${esc(CREW[id].name)} <small>${esc(CREW[id].role)} · ${esc(CREW[id].perk)}</small></span><span class="btns"><button data-board="${id}" ${S.crew.length >= berths(S) ? 'disabled' : ''}>태우기</button></span></div>`).join('')}` : ''}
        <h4>배에 탄 동료</h4>${CREW_ORDER.filter((id) => aboard(S, id)).map((id) => `<div class="row"><span>${face(id, CREW[id].portrait, 'mini')} ${esc(CREW[id].name)} <small>${esc(CREW[id].role)}</small></span><span class="btns">${S.reserve.length && S.crew.length >= berths(S) ? `<select data-swap="${id}"><option value="">맞바꾸기…</option>${S.reserve.map((r) => `<option value="${r}">${esc(CREW[r].name)}</option>`).join('')}</select>` : ''}<button data-ashore="${id}">내리기</button></span></div>`).join('')}
      </div>` : ''}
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
      ${st.services.includes('academy') ? `<div class="card">${art(academyScene(civ.tier, civ.look))}<h3>${R.academy} ${styleMark('data')}</h3>
        ${S.dataUnsold ? `<p>팔지 않은 탐사 자료: <b>${S.dataUnsold}</b> 크레딧어치</p><button class="primary" id="btn-sell-data">자료 넘기기 <small>${HOURS.data}시간</small></button>` : '<p class="hint">넘길 탐사 자료가 없다. 아직 아무도 탐사하지 않은 천체를 찾아가 보자.</p>'}
        ${questBoard()}
      </div>` : S.dataUnsold ? `<div class="card">${art(brokerScene(civ.tier, civ.look))}<h3>${R.broker}</h3><p>학회가 없는 곳이라 제값의 ${Math.round(brokerRate(S) * 100)}%만 쳐 준다.</p><button id="btn-broker">자료 넘기기 (+${Math.round(S.dataUnsold * brokerRate(S))}) <small>${HOURS.data}시간</small></button><p class="hint">학회가 있는 정거장(화성, 에리다니 연구소, 끝등불, 그리고 41광년 바깥의 관측소들)에서는 제값을 받는다.</p></div>` : ''}
    </div>`;

  const P = $('#station');
  P.querySelector<HTMLButtonElement>('#btn-quiz')?.addEventListener('click', () => { if (!busy) playQuiz(body.id); });
  P.querySelectorAll<HTMLButtonElement>('[data-sq]').forEach((b) => (b.onclick = async () => {
    const q = SKY_QUEST_BY_ID[b.dataset.id!];
    if (busy) return;
    if (b.dataset.sq === 'take') toast([takeQuest(S, q) ?? `별 수수께끼 「${q.title}」을(를) 받았다`]);
    if (b.dataset.sq === 'hint') toast([buyHint(S, q) ?? '사서가 별의 이름을 짚어 주었다. 미션에 항로가 잡힌다']);
    if (b.dataset.sq === 'solve') {
      const notes = solveQuest(S, q);
      await notice(`별 수수께끼 · ${q.title}`, `사서가 두꺼운 책을 펼쳐 답을 견주어 보고 고개를 끄덕인다.\n${q.answer}`, notes, academyScene(civ.tier, civ.look));
    }
    save(S);
    refresh();
  }));
  P.querySelector<HTMLButtonElement>('#btn-undock')!.onclick = showMap;
  P.querySelectorAll<HTMLButtonElement>('[data-scene]').forEach((b) => (b.onclick = async () => {
    const sc = dockNews(S).find((x) => x.id === b.dataset.scene);
    if (sc) {
      toast(spendHours(S, HOURS.scene));
      await playScene(sc);
      await afterScenes();
    }
  }));
  P.querySelectorAll<HTMLButtonElement>('[data-meet]').forEach((b) => (b.onclick = async () => {
    const sc = tavernScenes(S).find((x) => x.id === b.dataset.meet);
    if (sc) {
      toast(spendHours(S, HOURS.scene));
      await playScene(sc);
      await afterScenes();
    }
  }));
  const swapped = (err?: string) => {
    if (err) toast([err]);
    save(S);
    refresh();
  };
  P.querySelectorAll<HTMLButtonElement>('[data-board]').forEach((b) => (b.onclick = () => swapped(swapCrew(S, b.dataset.board))));
  P.querySelectorAll<HTMLButtonElement>('[data-ashore]').forEach((b) => (b.onclick = () => swapped(swapCrew(S, undefined, b.dataset.ashore))));
  P.querySelectorAll<HTMLSelectElement>('[data-swap]').forEach((sel) => (sel.onchange = () => sel.value && swapped(swapCrew(S, sel.value, sel.dataset.swap))));
  const buy = (kind: 'fuel' | 'food', n: number) => {
    const p = supplyPrice(S.body!, kind);
    const amount = Math.min(n, Math.floor(S.res.credits / p), caps(S)[kind] - S.res[kind]);
    if (amount < 1) return toast(['크레딧이 부족하다']);
    S.res.credits -= amount * p;
    S.res[kind] += amount;
    toast(spendHours(S, HOURS.supply));
    save(S);
    refresh();
    tutorial.did('supply');
  };
  P.querySelectorAll<HTMLButtonElement>('[data-fuel]').forEach((b) => (b.onclick = () => buy('fuel', Number(b.dataset.fuel))));
  P.querySelectorAll<HTMLButtonElement>('[data-food]').forEach((b) => (b.onclick = () => buy('food', Number(b.dataset.food))));
  P.querySelector<HTMLButtonElement>('[data-repair]')?.addEventListener('click', () => {
    const pts = Math.min(repairNeed, Math.floor(S.res.credits / rp));
    if (pts < 1) return toast(['크레딧이 부족하다']);
    S.res.credits -= Math.ceil(pts * rp);
    S.res.hull += pts;
    toast([`${Math.ceil(pts / HOURS.repairPer)}시간 수리했다`, ...spendHours(S, Math.ceil(pts / HOURS.repairPer))]);
    save(S);
    refresh();
  });
  P.querySelectorAll<HTMLButtonElement>('[data-buy]').forEach((b) => (b.onclick = () => {
    toast(trade(S, body.id, b.dataset.buy as GoodId, Number(b.dataset.n)));
    save(S);
    refresh();
    tutorial.did('trade');
  }));
  P.querySelectorAll<HTMLButtonElement>('[data-sell]').forEach((b) => (b.onclick = () => {
    toast(trade(S, body.id, b.dataset.sell as GoodId, -Number(b.dataset.n)));
    save(S);
    refresh();
    tutorial.did('trade');
  }));
  P.querySelectorAll<HTMLButtonElement>('[data-mend]').forEach((b) => (b.onclick = () => {
    toast(mendFault(S, b.dataset.mend as FaultId, 'station'));
    save(S);
    refresh();
  }));
  P.querySelectorAll<HTMLButtonElement>('[data-accept]').forEach((b) => (b.onclick = () => {
    const err = acceptContract(S, body.id, b.dataset.accept!);
    toast([err ?? '의뢰를 맡았다']);
    save(S);
    refresh();
    if (!err) tutorial.did('contract');
  }));
  P.querySelectorAll<HTMLButtonElement>('[data-up]').forEach((b) => (b.onclick = () => {
    const u = b.dataset.up as UpgradeId;
    const days = installDays(S, u);
    const err = buyUpgrade(S, body.id, u);
    if (!err) toast([`조선소 독에서 ${days}일을 보냈다`]);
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
    toast(oddJob(S, body.id));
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
    ${b.station ? `<p class="meta">${esc(b.station.name)}: ${esc(b.station.desc)}</p>` : ''}
    ${placesIn(S, SYSTEM_OF[id]).filter((p) => p.body === id).map((p) => `<p class="meta">${p.icon} <b>${esc(p.name)}</b> (${esc(p.kind)}): ${esc(p.desc)}</p>`).join('')}`);
}

function openCrew(id: CrewId) {
  const c = CREW[id];
  const talk = crewTalk(S, id);
  const bond = bonded(S, id);
  const inSquad = S.squad.includes(id);
  const perks = c.perks.map((p) => {
    const v = bond && !FLAG_PERKS.has(p.kind) ? (WHOLE_PERKS.has(p.kind) ? p.value + Math.ceil(p.value * 0.5) : p.value * 1.5) : p.value;
    const off = p.minTrust !== undefined && trust(S, id) < p.minTrust;
    return `<li class="${off ? 'off' : ''}">${esc(PERK_TEXT[p.kind](Math.round(v * 100) / 100))}${p.minTrust ? ` <small>(신뢰 ${p.minTrust} 이상${off ? ', 아직' : ''})</small>` : ''}${bond && v !== p.value ? ' <small class="ok">유대 강화</small>' : ''}</li>`;
  }).join('');
  const story = c.quest
    ? bond
      ? `<p class="hint ok">${esc(SYSTEM_BY_ID[c.quest].name)}에서 함께한 이야기로 유대가 깊어졌다. 능력이 1.5배가 되었다.</p>`
      : `<p class="hint">${esc(c.name)}의 이야기가 <b>${esc(SYSTEM_BY_ID[c.quest].name)}</b>(${esc(regionName(c.quest))})에서 기다린다. 함께 가서 대화하면 유대가 깊어져 능력이 1.5배가 된다.</p>`
    : `<p class="hint">${bond ? '신뢰가 깊어져 능력이 1.5배가 되었다.' : '신뢰가 6 이상으로 깊어지면 능력이 1.5배가 된다.'}</p>`;
  openModal(`<div class="crew-detail" style="--c:${c.color}">
    ${face(id, c.portrait, 'big')}
    <div><h2>${c.name}</h2><p class="role">${c.role}${c.cmd ? ` · 함대 지휘 「${esc(COMMAND_NAME[c.cmd] ?? c.cmd)}」` : ''}</p><p>신뢰 ${trustPips(trust(S, id))}</p></div>
  </div>
  <p class="bio">${esc(c.bio)}</p>
  ${MATE_ORIGIN[id] ? `<p class="origin"><b>출신과 내력</b> ${esc(MATE_ORIGIN[id])}</p>` : ''}
  <h3>능력</h3><ul class="perks">${perks}</ul>
  ${story}
  ${battleSheet(id)}
  ${aboard(S, id) ? `<button class="ghost" id="btn-squad">${inSquad ? '백병전 출격조에서 빼기' : S.squad.length >= 4 ? '출격조가 가득 찼다 (4명)' : '백병전 출격조에 넣기'}</button>
    <p class="hint">백병전에는 함장과 동료 4명까지 나선다. 출격조를 비워 두면 승무원 명단의 앞쪽 4명이 나선다.</p>` : '<p class="hint">지금은 정거장에서 기다리고 있다. 정박 중에 선실 배정에서 다시 태울 수 있다.</p>'}
  ${talk ? `<button class="primary" id="btn-talk">이야기 나누기: ${esc(talk.title)}</button>` : aboard(S, id) ? '<p class="hint">지금은 특별히 나눌 이야기가 없다. 함께 항해하다 보면 마음을 열지도 모른다.</p>' : ''}`);
  $('#btn-talk')?.addEventListener('click', async () => {
    $('#modal').hidden = true;
    if (busy || !talk) return;
    await playScene(talk);
    await afterScenes();
  });
  $('#btn-squad')?.addEventListener('click', () => {
    if (inSquad) S.squad = S.squad.filter((x) => x !== id);
    else if (S.squad.length < 4) S.squad.push(id);
    else return;
    save(S);
    refresh();
    openCrew(id);
  });
}

/** Battle level, stats and skill for the crew and captain modals. */
function battleSheet(k: UnitKey) {
  const rec = lvOf(S, k);
  const gear = gearOf(S);
  const st = statsAt(k, rec.lv, gear);
  const cls = CLASSES[k];
  const sk = cls.skill ? SKILLS[cls.skill] : undefined;
  const pct = rec.lv >= MAX_LEVEL ? 100 : Math.round((rec.xp / XP_PER_LEVEL) * 100);
  return `<div class="sheet"><h3>전투 능력 · Lv ${rec.lv}${rec.lv >= MAX_LEVEL ? ' (최고)' : ` · 경험치 ${rec.xp}/${XP_PER_LEVEL}`}</h3>
    <span class="bar xp"><i style="width:${pct}%"></i></span>
    <div class="sheet-stats"><span>체력 <b>${st.hp}</b></span><span>공격 <b>${st.atk}</b></span><span>방어 <b>${st.def}</b></span><span>이동 <b>${st.mov}</b></span>
      <span>사거리 <b>${st.rmin === st.rmax ? st.rmax : `${st.rmin}~${st.rmax}`}</b></span><span>명중 <b>${st.acc}</b></span><span>회피 <b>${st.eva}</b></span></div>
    <p class="hint">${esc(cls.role)}${sk ? ` · 기술 <b>${sk.name}</b>: ${esc(sk.desc)}` : ''}${gear ? ` · 장비 ${gear}단계 적용 중` : ''}</p></div>`;
}

function openCaptain() {
  const H = HEROES[S.hero];
  const pr = heroProgress(S);
  const others = HERO_ORDER.filter((id) => id !== S.hero);
  openModal(`<div class="crew-detail" style="--c:${H.color}">
    ${face(H.id, H.name[0], 'big')}
    <div><h2>${esc(H.name)}</h2><p class="role">${esc(H.race)} · ${esc(H.role)} · ${esc(H.age)}</p></div>
  </div>
  <p class="bio">${esc(H.bio)}</p>
  <p class="hint"><b>${esc(H.race)}</b>: ${esc(H.raceDesc)}</p>
  <p class="hint"><b>성격</b>: ${esc(H.personality)}</p>
  <p class="hint"><b>타고난 재능</b>: ${esc(H.perks.map((p) => PERK_TEXT[p.kind](p.value)).join(', '))}${H.noFood ? ', 식량을 먹지 않는다' : ''}</p>
  <h3>주인공의 길 · 「${esc(H.arcTitle)}」</h3>
  <p class="hint">${esc(H.goal)}</p>
  <p class="hint"><b>플레이 방식 · ${esc(STYLES[S.hero].name)}</b>: ${esc(STYLES[S.hero].desc)}</p>
  <p class="hint">${STYLES[S.hero].meters.map((m) => `${esc(METERS[m].label)} <b>${num(meter(S, m))}</b>${esc(METERS[m].unit)}`).join(' · ')}</p>
  <ol class="hero-arc">${pr.steps.map((st, i) => {
    const nd = stepNeeds(S, i);
    return `<li class="${st.ok ? 'ok' : ''}">${st.ok ? '✓' : '○'} ${esc(st.goal)} <small>${esc(placeName(st.where))}</small>${!st.ok && nd.rows.length ? `<div class="hero-need small">${needBars(nd.rows)}</div>` : ''}</li>`;
  }).join('')}</ol>
  <h3>이 시대의 다른 주인공들</h3>
  <ul class="hero-others">${others.map((id) => {
    const o = HEROES[id];
    const met = S.flags.includes(`met_${id}`);
    return met
      ? `<li style="--c:${o.color}">${face(id, o.name[0])}<div><b>${esc(o.name)}</b> <small class="inline">${esc(o.race)} · ${esc(o.role)}${S.flags.includes(`helped_${id}`) ? ' · <span class="ok">도움을 주었다</span>' : ''}</small><small>${esc(o.goal)}</small></div></li>`
      : `<li class="unknown">${face('', '?')}<div><b>???</b><small>${esc(o.race)} · 아직 만나지 못했다</small></div></li>`;
  }).join('')}</ul>
  ${battleSheet('captain')}
  <p class="hint">전투에서 싸우면 경험치가 쌓여 레벨이 오른다. 조선소의 「승무원 장비」 개조는 모두의 체력, 공격, 방어를 올려 준다.</p>`);
}

type JTab = 'log' | 'sky' | 'lore' | 'codex' | 'stars' | 'mates' | 'rep';
/** Breakdowns aboard: what they do and how to be rid of them here and now. */
function openFaults() {
  if (!S.faults.length) {
    $('#modal').hidden = true;
    return;
  }
  const here = docked(S);
  openModal(`<h2>배 고장</h2>
    <p class="hint">${here ? '정거장에 맡기면 몇 시간이면 된다. 돈이 아깝다면 직접 고칠 수도 있다.' : '정거장에 들르면 크레딧으로 금방 고친다. 지금 여기서 직접 고치면 돈은 안 들지만 며칠이 걸린다.'}</p>
    ${S.faults.map((f) => { const d = FAULTS[f.id], p = faultPrice(S, f.id); return `<div class="row fault"><span>${d.icon} <b>${esc(d.name)}</b> <small>${esc(d.effect)}</small></span><span class="btns">
      ${here ? `<button data-fix="station" data-id="${f.id}" ${S.res.credits < p ? 'disabled' : ''}>정거장에 맡기기 (${p})</button>` : ''}
      ${f.id === 'sick' && S.cargo.medicine > 0 ? `<button data-fix="medicine" data-id="${f.id}">의약품 1칸 쓰기</button>` : ''}
      <button data-fix="field" data-id="${f.id}">${f.id === 'sick' ? '쉬며 돌보기' : '직접 고치기'} (${fieldDays(S, f.id)}일)</button></span></div>`; }).join('')}`);
  $('#modal').querySelectorAll<HTMLButtonElement>('[data-fix]').forEach((b) => (b.onclick = () => {
    toast(mendFault(S, b.dataset.id as FaultId, b.dataset.fix as 'station' | 'field' | 'medicine'));
    save(S);
    refresh();
    openFaults();
  }));
}

function openJournal(tab: JTab = 'log') {
  const total = Object.keys(BODY_BY_ID).length;
  const nHired = CREW_ORDER.filter((id) => hired(S, id)).length;
  const nLore = loreKnown(S).length;
  const tabs: [JTab, string][] = [['log', '항해일지'], ['sky', `별지식 (${skyKnown(S).length}/${SKY.length})`], ['lore', `세계관 (${nLore}/${LORE.length})`], ['codex', `천체 도감 (${S.surveyed.length}/${total})`], ['stars', `항성 (${S.visited.length}/${SYSTEMS.length})`], ['mates', `동료 명부 (${nHired}/${CREW_ORDER.length})`], ['rep', '기록과 평판']];
  let body = '';
  if (tab === 'log') {
    body = S.journal.length ? `<ol class="journal">${[...S.journal].reverse().map((j) => `<li><b>${dateStamp(j.day)}</b><small class="jday">${j.day}일째</small> ${esc(j.text)}</li>`).join('')}</ol>` : '<p class="hint">아직 기록이 없다.</p>';
  } else if (tab === 'sky') {
    const title = skyTitle(S);
    const next = SKY_TITLES.find((t) => t.n > skyKnown(S).length);
    const open = questsOpen(S);
    body = `<p class="hint">별을 찾아가고, 천체를 탐사하고, 조용한 항해 당직을 서며 들은 이야기들. 여기 적힌 천문학과 신화, 역사는 지어낸 것이 아니라 2025년까지 알려진 실제 지식이다.</p>
      <p class="sky-title">${title ? `칭호 <b>「${esc(title.name)}」</b>` : ''}${next ? ` <small>${next.n}편을 모으면 「${esc(next.name)}」</small>` : ''}</p>
      ${open.length ? `<h3>풀고 있는 별 수수께끼 <small>${open.length}</small></h3>${open.map((q) => questCard(q, 'journal')).join('')}` : ''}
      ${(Object.keys(SKY_CATS) as SkyCat[]).map((cat) => {
        const list = SKY.filter((c) => c.cat === cat);
        const known = list.filter((c) => skyHeard(S, c.id));
        const rest = list.filter((c) => !skyHeard(S, c.id));
        return `<h3>${SKY_CATS[cat].icon} ${esc(SKY_CATS[cat].name)} <small>${known.length}/${list.length}</small></h3><p class="hint">${esc(SKY_CATS[cat].desc)}</p>
          <ul class="codex lore sky">${known.map((c) => `<li><details data-card="${c.id}"><summary><b>${esc(c.title)}</b>${S.flags.includes(`sqz:${c.id}`) ? ' <small class="ok">문답 풀이</small>' : ''}</summary><div class="sky-pic"></div>${paras(c.text)}</details></li>`).join('')}</ul>
          ${rest.length ? `<details class="sky-rest"><summary>아직 듣지 못한 이야기 ${rest.length}편</summary><ul>${rest.map((c) => `<li>${esc(c.ask)} <small>${esc(skyWhere(S, c, { system: (id) => SYSTEM_BY_ID[id].name, kind: (k) => KIND_NAME[k as Body['kind']] }))}</small></li>`).join('')}</ul></details>` : ''}`;
      }).join('')}
      ${SKY_QUESTS.some((q) => questSolved(S, q)) ? `<h3>풀어낸 별 수수께끼</h3><ul class="codex lore sky">${SKY_QUESTS.filter((q) => questSolved(S, q)).map((q) => `<li><details><summary><b>${esc(q.title)}</b></summary><p class="note">${esc(q.clue)}</p>${paras(q.answer)}</details></li>`).join('')}</ul>` : ''}`;
  } else if (tab === 'lore') {
    body = `<p class="hint">2341년, 도약력 40년. 들은 이야기와 찾아낸 것들이 여기 쌓인다. 잠긴 기록에는 어디서 알 수 있을지 적혀 있다.</p>` + (Object.keys(LORE_CATS) as LoreCat[]).map((cat) => {
      const list = LORE.filter((e) => e.cat === cat);
      const open = list.filter((e) => loreOpen(S, e)).length;
      return `<h3>${esc(LORE_CATS[cat].name)} <small>${open}/${list.length}</small></h3><p class="hint">${esc(LORE_CATS[cat].desc)}</p><ul class="codex lore">${list.map((e) => loreOpen(S, e)
        ? `<li><details><summary><b>${esc(e.title)}</b>${loreMore(S, e) ? ' <small class="ok">새 사실</small>' : e.more ? ' <small>더 알아낼 것이 있다</small>' : ''}</summary>${paras(e.text)}${loreMore(S, e) ? `<div class="lore-more">${paras(e.more!.text)}</div>` : ''}</details></li>`
        : `<li class="unknown"><b>???</b>${e.hint ? `<p>${esc(e.hint)}</p>` : ''}</li>`).join('')}</ul>`;
    }).join('');
  } else if (tab === 'codex') {
    body = `<ul class="codex">${SYSTEMS.flatMap((s) => s.bodies.map((b) => S.surveyed.includes(b.id)
      ? `<li><b>${esc(b.name)}</b> <small>${esc(s.name)} · ${KIND_NAME[b.kind]}</small><p>${esc(b.facts)}</p><p class="note">${esc(b.note)}</p></li>`
      : `<li class="unknown"><b>${S.visited.includes(s.id) ? esc(b.name) : '???'}</b> <small>${esc(s.name)}</small><p>아직 탐사하지 않았다.</p></li>`)).join('')}</ul>`;
  } else if (tab === 'stars') {
    body = (Object.keys(REGIONS) as RegionId[]).map((r) => {
      const list = SYSTEMS.filter((s) => regionOf(s.id) === r).sort((a, b) => a.dist - b.dist);
      const seen = list.filter((s) => S.visited.includes(s.id)).length;
      return `<h3 style="color:${REGIONS[r].color}">${esc(REGIONS[r].name)} <small>${seen}/${list.length}</small></h3><p class="hint">${esc(REGIONS[r].desc)}</p><ul class="codex">${list.map((s) => `<li class="${S.visited.includes(s.id) ? '' : 'dim'}"><b>${esc(s.name)}</b> <small>${esc(s.nameEn)} · ${ly1(s.dist)}광년 · ${esc(s.spectral)}</small><p>${esc(s.facts)}</p></li>`).join('')}</ul>`;
    }).join('');
  } else if (tab === 'mates') {
    body = `<p class="hint">함께하는 동료 ${nHired}명. 정거장 주점에서 새 동료를 만나고, 각자의 이야기가 기다리는 별에 함께 가면 유대가 깊어져 능력이 1.5배가 된다.</p><ul class="roster">${CREW_ORDER.map((id) => {
      const c = CREW[id];
      if (!hired(S, id)) {
        const where = c.home ? `${BODY_BY_ID[c.home].station?.name ?? BODY_BY_ID[c.home].name} · ${regionName(SYSTEM_OF[c.home])}` : '이야기 속에서';
        return `<li class="unknown">${face('', '?')}<div><b>???</b><small>${esc(c.role)} · 만날 수 있는 곳: ${esc(where)}</small></div></li>`;
      }
      const state = aboard(S, id) ? '승선' : '정거장 대기';
      return `<li style="--c:${c.color}"><button class="link roster-btn" data-mate="${id}">${face(id, c.portrait)}<div><b>${esc(c.name)}</b> <small class="inline">${esc(c.role)} · ${state}${bonded(S, id) ? ' · <span class="ok">유대</span>' : ''}</small><small>${esc(c.perk)}</small></div></button></li>`;
    }).join('')}</ul>`;
  } else {
    body = `<h3>특별한 기록</h3><ul class="codex">${Object.values(DISCOVERIES).map((d) => S.discoveries.includes(d.id) ? `<li><b>${esc(d.name)}</b><p>${esc(d.desc)}</p></li>` : '<li class="unknown"><b>???</b></li>').join('')}</ul>
      <h3>세력 평판</h3><ul class="codex">${(Object.keys(FACTIONS) as (keyof typeof FACTIONS)[]).map((f) => `<li><b style="color:${FACTIONS[f].color}">${FACTIONS[f].name}</b> ${S.rep[f] > 0 ? '+' : ''}${S.rep[f]} <small>「${esc(FACTION_LORE[f].motto)}」 · ${esc(FACTION_LORE[f].seat)} · ${esc(FACTION_LORE[f].leader)}</small><p>${esc(FACTION_LORE[f].text)}</p></li>`).join('')}</ul>
      <h3>명성</h3><p>${S.fame} · ${esc(rank(S).name)} ${RANKS.filter((r) => r.fame > S.fame)[0] ? `(다음: ${RANKS.filter((r) => r.fame > S.fame)[0].name}, 명성 ${RANKS.filter((r) => r.fame > S.fame)[0].fame})` : ''}</p>`;
  }
  tutorial.did('journal');
  openModal(`<h2>${esc(HEROES[S.hero].name)}의 기록</h2><div class="tabs">${tabs.map(([k, l]) => `<button data-tab="${k}" class="${tab === k ? 'on' : ''}">${l}</button>`).join('')}</div>${body}`);
  $('#modal').querySelectorAll<HTMLButtonElement>('[data-tab]').forEach((b) => (b.onclick = () => openJournal(b.dataset.tab as JTab)));
  // the charts are drawn when an entry is opened
  $('#modal').querySelectorAll<HTMLDetailsElement>('[data-card]').forEach((d) => (d.ontoggle = () => {
    const box = d.querySelector<HTMLElement>('.sky-pic')!;
    const pic = d.open && !box.innerHTML ? skyPicture(SKY_BY_ID[d.dataset.card!]) : '';
    if (pic) box.innerHTML = `<div class="event-art">${pic}</div>`;
  }));
  $('#modal').querySelectorAll<HTMLButtonElement>('[data-mate]').forEach((b) => (b.onclick = () => openCrew(b.dataset.mate!)));
}

function openMenu() {
  openModal(`<h2>메뉴</h2>
    <p class="hint">진행 상황은 이 브라우저의 <b>슬롯 ${currentSlot()}</b>에 자동으로 저장된다. 플레이 시간 ${playLabel(playTime())}.</p>
    <div class="menu-btns"><button class="primary" id="btn-slots">저장 · 불러오기</button><button class="ghost" id="btn-howto">플레이 방법</button><button class="ghost" id="btn-tutorial">튜토리얼 ${S.flags.includes('tut') ? '처음부터 다시' : '다시 하기'} <small>메뉴를 하나씩 직접 눌러 보며 익히기</small></button><button class="ghost" id="btn-science">지도와 과학에 대해</button><button class="ghost" id="btn-lore">세계관 기록</button><button class="ghost" id="btn-title">제목 화면으로 <small>새 항해 시작 · 다른 기록 이어하기</small></button></div>`);
  $('#btn-slots').onclick = () => openSlots('save');
  $('#btn-howto').onclick = openHowTo;
  $('#btn-tutorial').onclick = () => {
    $('#modal').hidden = true;
    tutorial.start();
  };
  $('#btn-science').onclick = openScience;
  $('#btn-lore').onclick = () => openJournal('lore');
  $('#btn-title').onclick = () => {
    save(S);
    $('#modal').hidden = true;
    showTitle();
  };
}

// ───────────────────────────── save slots

type SlotMode = 'save' | 'load' | 'new';

/** Play time as 시간/분. */
function playLabel(ms: number) {
  const m = Math.floor(ms / 60_000);
  return m < 60 ? `${m}분` : `${Math.floor(m / 60)}시간 ${m % 60}분`;
}

function savedAtLabel(t: number) {
  if (!t) return '';
  const d = new Date(t);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}.${p(d.getMonth() + 1)}.${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

function slotCard(n: number, s: SlotInfo | null, mode: SlotMode) {
  const live = inGame && n === currentSlot();
  const btn = (act: string, label: string, cls = 'ghost') => `<button class="${cls}" data-slot="${n}" data-act="${act}">${label}</button>`;
  const acts: string[] = [];
  if (mode === 'save') acts.push(live ? btn('save', '지금 저장', 'primary') : btn('save', s ? '덮어쓰기' : '여기에 저장', s ? 'ghost' : 'primary'));
  if (mode === 'new') acts.push(btn('new', s ? '덮어쓰고 시작' : '여기서 시작', s ? 'ghost' : 'primary'));
  if (s && mode !== 'new' && !live) acts.push(btn('load', '불러오기', mode === 'load' ? 'primary' : 'ghost'));
  if (s && !live) acts.push(btn('del', '삭제', 'danger'));
  if (!s) {
    return `<div class="slot empty"><div class="slot-no">${String(n).padStart(2, '0')}</div><div class="slot-body"><b>빈 슬롯</b><small>저장된 항해가 없다</small></div><div class="slot-acts">${acts.join('')}</div></div>`;
  }
  const H = HEROES[s.hero] ?? HEROES.voyager;
  const where = s.body ? placeName(s.body) : SYSTEM_BY_ID[s.system]?.name ?? s.system;
  return `<div class="slot${live ? ' live' : ''}" style="--c:${H.color}">
    <div class="slot-no">${String(n).padStart(2, '0')}</div>
    ${face(H.id, H.name[0], 'mini')}
    <div class="slot-body">
      <b>${esc(H.name)} <small>${esc(H.race)} · ${esc(H.role)}</small>${live ? ' <em class="slot-tag">진행 중</em>' : ''}</b>
      <span class="slot-meta"><span>${esc(dateLabel(s.day))}</span><span>항해 ${s.day}일째</span><span>${esc(where)}</span></span>
      <small>플레이 ${playLabel(live ? playTime() : s.playMs)} · 명성 ${s.fame} · 저장 ${savedAtLabel(s.savedAt)}</small>
    </div>
    <div class="slot-acts">${acts.join('')}</div>
  </div>`;
}

function slotsHtml(mode: SlotMode) {
  const head =
    mode === 'save'
      ? ['저장 · 불러오기', `지금 항해는 슬롯 ${currentSlot()}에 자동 저장되고 있다. 다른 슬롯에 저장하면 그 슬롯이 이어서 자동 저장된다.`]
      : mode === 'new'
        ? ['새 항해를 저장할 슬롯', '빈 슬롯이 없다. 덮어쓸 슬롯을 고르면 그 기록은 지워진다.']
        : ['항해 기록 불러오기', `슬롯 ${SLOT_COUNT}개 · 원하는 항해를 골라 이어서 하자.`];
  return `<h2>${head[0]}</h2><p class="hint">${head[1]}</p><div class="slots">${listSlots().map((s, i) => slotCard(i + 1, s, mode)).join('')}</div>`;
}

/** Wire the slot buttons inside root; rerender redraws the list after a change. */
function bindSlots(root: HTMLElement, rerender: () => void) {
  root.querySelectorAll<HTMLButtonElement>('[data-act]').forEach((b) => {
    const n = Number(b.dataset.slot);
    const taken = !!listSlots()[n - 1];
    const confirm = (text: string) => {
      if (b.dataset.confirm) return true;
      b.dataset.confirm = '1';
      b.textContent = text;
      return false;
    };
    b.onclick = () => {
      switch (b.dataset.act) {
        case 'save':
          if (taken && n !== currentSlot() && !confirm('정말 덮어쓸까요? 한 번 더')) return;
          save(S, n);
          toast([`슬롯 ${n}에 저장했다`]);
          return rerender();
        case 'load': {
          if (inGame && !confirm('지금 항해는 저장됨 · 불러오기')) return;
          if (inGame) save(S);
          const s = load(n);
          if (!s) return rerender();
          $('#modal').hidden = true;
          continueGame(s);
          toast([`슬롯 ${n}의 항해를 불러왔다`]);
          return;
        }
        case 'del':
          if (!confirm('정말 삭제할까요? 한 번 더')) return;
          deleteSlot(n);
          return rerender();
        case 'new':
          if (taken && !confirm('기록을 지우고 시작? 한 번 더')) return;
          return showHeroSelect('voyager', n);
      }
    };
  });
}

/** In-game save/load window (or load window from the title). */
function openSlots(mode: 'save' | 'load') {
  openModal(slotsHtml(mode));
  $('#modal').querySelector('.modal')!.classList.add('wide');
  bindSlots($('#modal'), () => openSlots(mode));
}

/** Slot lists drawn on the title overlay. */
function showTitleSlots(mode: 'load' | 'new') {
  const t = $('#title');
  t.hidden = false;
  t.innerHTML = `<div class="slot-screen">${slotsHtml(mode)}<div class="title-btns row"><button class="ghost" id="btn-back">돌아가기</button></div></div>`;
  bindSlots(t, () => showTitleSlots(mode));
  $('#btn-back').onclick = showTitle;
}

function openHowTo() {
  openModal(`<h2>플레이 방법</h2>
    <p class="hint">메뉴를 직접 눌러 보며 익히려면 <b>메뉴 &gt; 튜토리얼 다시 하기</b>. 새 항해를 시작하면 항해 길잡이가 처음부터 안내한다.</p>
    <ul class="howto">
      <li>정해진 길은 없다. <b>항성도</b>에서 별을 눌러 도약 거리 안이면 어디든 뛸 수 있다.</li>
      <li>항성계 안에서는 천체로 <b>이동</b>하고, 아무도 기록하지 않은 천체를 <b>탐사</b>해 자료를 모은다. 자료는 학회(화성, 에리다니 연구소, 끝등불)에 판다.</li>
      <li>연료는 정거장에서 사거나 가스 행성·얼음 원반에서 <b>채집</b>한다. 식량은 정거장에서만 살 수 있다.</li>
      <li>정거장의 <b>의뢰 게시판</b>, <b>교역소</b> 시세 차익, 탐사 자료로 돈을 벌어 <b>조선소</b>에서 엔진과 탱크를 개조하면 더 먼 별에 닿는다.</li>
      <li><b>시간은 돈이다.</b> 정거장 안의 일도 시간이 든다: 짐 한 칸 싣기 15분, 보급 1시간, 주점 이야기 2시간, 부두 일 한 교대 8시간, 조선소 개조는 며칠. 하루가 지날 때마다 식량이 줄고 급료가 쌓이며, 7일마다 <b>급료일</b>이 온다(처음 넷은 하루 1, 다른 동료 2, 호위함 4). 의뢰 기한도 흘러간다.</li>
      <li><b>항해의 난관</b>: 도약 중에는 성간 먼지, 코일 과열, 열병, 화재 같은 어려움을 만난다. 어떻게 넘길지 고르자. 성공 확률이 적힌 선택은 실패할 수도 있고, 알맞은 동료와 개조가 확률을 올린다. 물·의약품·합금을 조금 싣고 다니면 요긴하다. 남은 <b>고장</b>은 정거장 보급소에서 고치거나 며칠 들여 직접 고친다.</li>
      <li><b>위험한 의뢰</b>: 보수가 높은 의뢰에는 꼭 까닭이 있다. 깨지기 쉬운 화물, 쫓기는 승객, 기뢰밭 은신처처럼 가는 길에 고비가 한 번 오고, 잘못 넘기면 보수가 깎인다. 맡고 있는 동안에는 다른 난관도 잦아진다.</li>
      <li>행성마다 <b>특산품</b>과 <b>수요품</b>이 다르다. 달은 헬륨-3과 표토 벽돌, 화성은 과염소산염, 에리다니 소행성대는 백금족 금속, 궁수자리 B2는 라즈베리 향 유기분자… 실제로 알려진 그 세계의 성질을 따른다. 한꺼번에 많이 사고팔면 값이 움직이고, 주점에선 이웃 정거장의 <b>품귀·과잉 소문</b>을 들을 수 있다. 신선 작물은 날마다 조금씩 상한다.</li>
      <li><b>세계관</b>: 2341년, 도약 시대. 지구연합·화성 상업동맹·목성권 자유항이 바너드 조약 갱신을 앞두고 다투고, 울림회와 정적회가 고리의 노래를 두고 갈라서며, 사라진 선대 문명 "여울인"의 유적이 별 곳곳에 남아 있다. 정거장 소식과 주점 이야기, 유적을 찾을 때마다 <b>기록 &gt; 세계관</b>이 채워진다.</li>
      <li><b>별지식</b>: 새로운 별에 닿거나 천체를 탐사하면, 또 조용한 항해 당직이면 동료들이 별자리와 신화, 우주의 과학, 하늘을 읽은 사람들의 이야기를 들려준다. 놓친 이야기는 <b>현재 항성계</b>에서 다시 물어볼 수 있고, 들은 것은 <b>항해일지 &gt; 별지식</b>에 모인다. 정거장에서는 별 문답을 걸어 오는 사람이 있고, 학회에서는 글귀만으로 별을 찾아내는 <b>별 수수께끼</b>를 맡을 수 있다.</li>
      <li>이야기는 별과 행성 곳곳에 숨어 있다. "이야기 실마리"에 들은 소문이 쌓이고, 어떤 순서로 찾아도 된다.</li>
      <li>동료마다 능력이 있다. 승무원 카드에 <b>대화</b>가 뜨면 이야기를 나눠 보자. 처음 넷 말고도 은하 곳곳의 정거장 <b>주점</b>에서 동료 36명을 더 만날 수 있다. 각자의 이야기가 기다리는 별에 함께 가면 유대가 깊어져 능력이 1.5배가 된다.</li>
      <li>배의 <b>선실</b>은 처음엔 6명까지다. 조선소에서 넓힐 수 있고(최대 24명), 자리가 없으면 새 동료는 정거장에서 기다린다. 정박 중에는 누가 배에 탈지 바꿀 수 있다. 같은 종류의 능력은 겹치지 않고 가장 좋은 것 하나만 쓰인다.</li>
      <li><b>심우주 도약 엔진</b>을 달면 41광년 바깥으로 나간다. 수백~수만 광년을 한 번에 건너고, 그동안 승무원은 동면해서 식량을 4분의 1만 먹는다. Mk1은 고급 조선소(루나·프록시마·고래자리 타우)에서, Mk2와 Mk3는 바깥의 개척 조선소에서 판다. 은하 중심과 반대편까지 가려면 태비의 별에서 「은하 성도」를 찾아야 한다.</li>
      <li>항로에는 위험이 있다. 해적의 습격, 연합 검문, 난파선의 경비 드론, 유적의 파수꾼, 주점의 시비… 몇몇 선택은 <b>전투</b>로 이어진다. 격자 위에서 동료를 한 명씩 움직이는 턴제 전투이며, 엄폐물 뒤에 서면 멀리서 쏜 공격을 덜 맞고, 벽은 사선을 막는다. 동료와 함께 붙어 치면 협공이 되고, 적이 다음 차례에 칠 칸은 붉게 깜빡인다. 동료마다 고유 기술이 있다. 이기면 동료들의 레벨이 오른다.</li>
      <li><b>함대전</b>: 함선끼리의 전투는 관성으로 움직인다. 지난 턴의 속도대로 나아가고 추력만큼만 방향을 튼다. 행성 근처를 지나면 중력이 항로를 끌어당기니 스윙바이로 방향을 틀거나 속도를 얻을 수 있다. 행성 뒤에 숨으면 사격을 피하고, 소행성 사이에선 잘 맞지 않는다. 조선소에서 호위함을 들이면 대형(종대·횡대·방진·쐐기)을 짜서 싸울 수 있다.</li>
      <li>의뢰 게시판의 <b>현상금</b> 의뢰는 해적 두목이 숨은 항성계로 가서 은신처를 습격하면 끝난다.</li>
    </ul>`);
}

function openScience() {
  openModal(`<h2>지도와 과학에 대해</h2>
    <p>항해 구역(태양에서 41광년)의 별 30곳은 모두 실제 별이다. 위치는 실제 적경(하늘에서의 방향)과 태양으로부터의 거리로 찍었다. 도약 거리는 적위까지 넣은 3차원 실제 거리로 계산하기 때문에, 지도에서 가까워 보여도 실제로는 멀 수 있다. 13광년까지는 실제 비율대로 그렸고, 그 바깥은 화면에 들어오도록 압축했다.</p>
    <p>그 바깥의 45곳도 실제 천체다. 케플러 망원경의 행성들, 플레이아데스, 베텔게우스, 오리온 대성운, 게 성운, 백조자리 X-1 블랙홀, 오메가 센타우리, 은하 중심의 궁수자리 A*, 은하 반대편의 W49A까지. 적경·적위와 발표된 거리를 은하 좌표로 바꿔 은하 원반 위에서 내려다본 지도에 찍었고, 도약 거리도 이 실제 3차원 거리로 계산한다.</p>
    <p>베텔게우스의 동반성 시와르하(2025), 오메가 센타우리의 중간질량 블랙홀(2024), K2-18 b의 대기 논쟁(2023~2025), 게자리 55 e의 대기(2024), HR 8799 행성들의 이산화탄소(2025) 같은 최근 관측도 반영했다.</p>
    <p>행성과 천체의 "알려진 사실"은 2025년까지 발표된 관측 결과를 따른다. 바너드 별의 네 행성(2025년 확인), 인디언자리 엡실론 A b의 JWST 직접 촬영(2024), YZ 고래 b의 반복 전파 신호(2023), 루이텐 별로 보낸 2017년 음악 메시지 같은 것들이다. "미확인 후보"로 표시된 행성은 실제로 존재가 확정되지 않았다.</p>
    <p>항해일지의 <b>별지식</b>과 별 수수께끼, 별 문답의 내용은 실제 천문학과 과학사, 세계 여러 곳에서 전해 온 신화와 옛이야기다. 신화는 전하는 곳마다 이야기가 조금씩 다르고, 과학은 새로운 관측으로 바뀔 수 있다. 별자리 그림은 실제 별의 위치와 밝기로 그렸다(자료: d3-celestial, © 2015 Olaf Frohn, BSD-3-Clause). 이야기를 들려주는 동료들의 말머리만 허구다.</p>
    <p>위상 도약 엔진과 심우주 도약 엔진, 정거장과 개척지, 고대 유적과 고리, 동료들, 그리고 "현장 기록"은 2341년을 무대로 한 허구다.</p>
    <p>세계관(대이주 이후의 역사, 세력, 울림회와 정적회, 여울인과 그 유적)도 이 게임을 위해 새로 지은 허구다. 다만 그 바탕에 깔린 실제 사건, 1974년 아레시보 메시지, 1995년 첫 외계행성 발견, 2017년 루이텐 별로 보낸 음악 메시지, 1054년 초신성 기록 같은 것은 모두 실제 역사다.</p>`);
}

function openEnding() {
  const opened = S.flags.includes('echo_open');
  openModal(`<div class="ending">
    ${art(eventArt('echo_finale', '에코'), 'wide')}
    <p class="kicker">1장 「에코의 항로」 완료</p>
    <h2>${opened ? '문이 열렸다' : '대답은 아직'}</h2>
    <p>${opened ? '당신의 대답에 고리가 응답했고, 은하의 항로도가 열렸다. 대우주항해시대의 첫 페이지에 ' + esc(S.ship) + '의 이름이 적혔다.' : '고리는 열리지 않았지만, 저 너머에서 누군가 듣고 있다는 것을 알았다. 노래와 문법을 모두 갖춘다면 다른 결말을 볼 수 있을지도 모른다.'}</p>
    <div class="ending-stats"><div><b>${S.day}</b><small>항해 일수</small></div><div><b>${S.visited.length}</b><small>방문한 별</small></div><div><b>${S.surveyed.length}</b><small>탐사한 천체</small></div><div><b>${S.fame}</b><small>명성</small></div></div>
    <ul class="ending-crew">${CREW_ORDER.filter((id) => aboard(S, id)).map((id) => `<li style="--c:${CREW[id].color}">${face(id, CREW[id].portrait)}${CREW[id].name} ${trustPips(trust(S, id))}</li>`).join('')}</ul>
    <p class="hint">항해는 계속된다. 고급 조선소에서 심우주 도약 엔진을 달면 41광년 바깥, 은하 전체로 나갈 수 있다. 은하 곳곳에서 새 동료들이 기다린다.</p>
  </div>`);
}

function openHeroEnding() {
  const H = HEROES[S.hero];
  const end = heroEnding(S);
  if (!end) return;
  const others = HERO_ORDER.filter((id) => id !== S.hero);
  openModal(`<div class="ending" style="--c:${H.color}">
    ${art(eventArt(`he_${S.hero}_5`, end.title), 'wide')}
    <p class="kicker">${esc(H.name)}의 이야기 「${esc(H.arcTitle)}」 완결</p>
    ${face(H.id, H.name[0], 'big')}
    <h2>${esc(end.title)}</h2>
    <p>${esc(end.text)}</p>
    <div class="ending-stats"><div><b>${S.day}</b><small>항해 일수</small></div><div><b>${S.visited.length}</b><small>방문한 별</small></div><div><b>${S.fame}</b><small>명성</small></div><div><b>${others.filter((id) => S.flags.includes(`met_${id}`)).length}/${others.length}</b><small>만난 주인공</small></div></div>
    <h3>같은 시대, 다른 주인공들</h3>
    <ul class="hero-fates">${others.map((id) => {
      const o = HEROES[id];
      const line = S.flags.includes(`helped_${id}`) ? o.fate.helped : S.flags.includes(`met_${id}`) ? o.fate.met : o.fate.unmet;
      return `<li style="--c:${o.color}">${face(id, o.name[0])}<div><b>${esc(o.name)}</b><p>${esc(line)}</p></div></li>`;
    }).join('')}</ul>
    <p class="hint">항해는 계속된다. 다른 주인공으로 새로 시작하면, 지금의 당신이 그 이야기 속 인물로 나온다.</p>
  </div>`);
}

// ───────────────────────────── title & boot

function startNew(hero: HeroId, slot: number) {
  S = newGame(hero);
  setShipName(S.ship);
  view = 'map';
  map.selected = null;
  inGame = true;
  useSlot(slot);
  tutorial.start();
  save(S);
  refresh();
  $('#title').hidden = true;
  enterStation();
}

function continueGame(saved: GameState) {
  S = saved;
  setShipName(S.ship);
  view = 'map';
  map.selected = null;
  inGame = true;
  $('#title').hidden = true;
  refresh();
  if (S.body && BODY_BY_ID[S.body].station) {
    showStation();
    void pendingDock().then((played) => played && showStation());
  } else showMap();
}

function showTitle() {
  inGame = false;
  tutorial.hide();
  const slots = listSlots();
  const lastN = latestSlot();
  const last = lastN ? slots[lastN - 1] : null;
  const filled = slots.filter(Boolean).length;
  const t = $('#title');
  t.hidden = false;
  t.innerHTML = `<div class="title-card">
    <p class="kicker">2341년, 별지도의 대부분은 아직 빈칸이다</p>
    <h1>대우주항해시대</h1>
    <p class="subtitle">제1장 · 에코의 항로</p>
    <div class="title-btns">
      ${last ? `<button class="primary" id="btn-continue">이어서 항해하기 <small>슬롯 ${last.slot} · ${esc(HEROES[last.hero]?.name ?? '')} · ${dateLabel(last.day)} · 항해 ${last.day}일째 · ${esc(SYSTEM_BY_ID[last.system]?.name ?? '')}</small></button>` : ''}
      <button class="${last ? 'ghost' : 'primary'}" id="btn-start">새 항해 시작</button>
      ${filled ? `<button class="ghost" id="btn-load">불러오기 <small>저장된 항해 ${filled}/${SLOT_COUNT}</small></button>` : ''}
      <button class="ghost" id="btn-how">플레이 방법</button>
      <span id="install-slot"></span>
    </div>
    <p class="fine">태양 근방부터 은하 중심과 반대편까지 실제 천체 75곳 · 네 문명의 주인공 9명 · 동료 40명 · 오리지널 프로토타입 · 저장 슬롯 ${SLOT_COUNT}개 (브라우저에 자동 저장)</p>
  </div>`;
  $('#btn-start').onclick = () => {
    const free = freeSlot();
    if (free) showHeroSelect('voyager', free);
    else showTitleSlots('new');
  };
  $('#btn-continue')?.addEventListener('click', () => {
    const s = load(lastN!);
    if (s) continueGame(s);
    else showTitle();
  });
  $('#btn-load')?.addEventListener('click', () => showTitleSlots('load'));
  $('#btn-how').onclick = openHowTo;
  renderInstall();
}

/** "앱으로 설치" on the title screen, when the browser allows it or on iOS. */
function renderInstall() {
  const slot = document.querySelector<HTMLElement>('#install-slot');
  if (!slot) return;
  const opt = installOption();
  slot.innerHTML = opt ? `<button class="ghost" id="btn-install">앱으로 설치 <small>홈 화면에서 바로 열고, 오프라인에서도 항해</small></button>` : '';
  slot.querySelector<HTMLButtonElement>('#btn-install')?.addEventListener('click', () => {
    if (opt === 'prompt') void promptInstall();
    else openModal(`<h2>앱으로 설치</h2>
      <ol class="howto">
        <li>Safari 아래(아이패드는 위)의 <b>공유</b> 버튼을 누른다.</li>
        <li><b>홈 화면에 추가</b>를 고른다.</li>
        <li>홈 화면의 <b>대우주항해시대</b> 아이콘으로 열면 전체 화면으로 실행된다.</li>
      </ol>
      <p class="hint">저장 기록은 이 기기의 앱 안에 따로 보관된다. 브라우저에서 하던 항해는 이어지지 않을 수 있다.</p>`);
  });
}
onInstallChange(renderInstall);

/** Start of a new voyage: pick one of the nine protagonists. */
function showHeroSelect(pick: HeroId = 'voyager', slot = freeSlot() ?? 1) {
  const t = $('#title');
  t.hidden = false;
  const H = HEROES[pick];
  t.innerHTML = `<div class="hero-select">
    <p class="kicker">2341년, 도약력 40년 · 누구의 항해를 시작할까 · 슬롯 ${slot}에 저장</p>
    <h2>주인공 선택</h2>
    <div class="hero-grid">${HERO_ORDER.map((id) => {
      const h = HEROES[id];
      return `<button class="hero-card${id === pick ? ' on' : ''}" data-hero="${id}" style="--c:${h.color}">${face(id, h.name[0])}<b>${esc(h.name)}</b><small>${esc(h.race)}${h.alien ? ' · 다른 별 출신' : ''}</small><em>${esc(h.goal.split(':')[0])}</em><i class="style-tag">${esc(STYLES[id].name)}</i></button>`;
    }).join('')}</div>
    <div class="hero-detail" style="--c:${H.color}">
      ${face(H.id, H.name[0], 'big')}
      <div>
        <h3>${esc(H.name)} <small>${esc(H.race)} · ${esc(H.role)} · ${esc(H.age)}</small></h3>
        <p class="hero-goal">${esc(H.goal)}</p>
        <p>${esc(H.bio)}</p>
        <p class="hint"><b>${esc(H.race)}</b>: ${esc(H.raceDesc)}</p>
        <p class="hint"><b>성격</b>: ${esc(H.personality)}</p>
        <p class="hint"><b>시작</b>: ${esc(H.startText)}</p>
        <p class="hint"><b>${SHIP_FITS[H.id].ship} · ${esc(SHIP_FITS[H.id].name)}</b> (선실 ${SHIP_FITS[H.id].berths}): ${esc(SHIP_FITS[H.id].desc)}</p>
        <p class="hint"><b>타고난 재능</b>: ${esc(H.perks.map((p) => PERK_TEXT[p.kind](p.value)).join(', '))}</p>
        <p class="hero-style-pick"><b>플레이 방식 · ${esc(STYLES[H.id].name)}</b> ${esc(STYLES[H.id].desc)} <small>이야기를 열려면: ${esc(STYLES[H.id].meters.map((m) => METERS[m].label).join(', '))}</small></p>
        <p class="hint"><b>메인 이야기</b>: 「${esc(H.arcTitle)}」 · 고르지 않은 ${HERO_ORDER.length - 1}명의 주인공은 항로에서 만나는 인물로 등장한다.</p>
      </div>
    </div>
    <div class="title-btns row"><button class="ghost" id="btn-back">돌아가기</button><button class="primary" id="btn-go">${esc(H.name)}${ro(H.name)} 시작</button></div>
  </div>`;
  t.querySelectorAll<HTMLButtonElement>('[data-hero]').forEach((b) => (b.onclick = () => showHeroSelect(b.dataset.hero as HeroId, slot)));
  $('#btn-back').onclick = showTitle;
  $('#btn-go').onclick = () => startNew(pick, slot);
}

$('#btn-journal').onclick = () => openJournal();
$('#btn-menu').onclick = openMenu;
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    $('#modal').hidden = true;
    setPop(null);
  }
});

// exposed for automated play-testing
(window as unknown as { __aose: unknown }).__aose = { get state() { return S; }, map, lightYears, refresh, runBattle: (id: string) => runBattle(S, id), runFleet: (id: string) => runFleet(S, id), art: { eventArt, supplyScene, dockScene, contractsScene, marketScene, shipyardScene, academyScene, brokerScene, tavernScene, stationExterior, planetArt } };

initPwa();
refresh();
showTitle();
prewarmArt();
