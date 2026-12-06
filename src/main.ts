import './style.css';
import type { CrewId, GameState, GoodId, Scene, SceneNode } from './types';
import { CREW, CREW_ORDER, CAPTAIN_NAME } from './data/crew';
import { ACADEMY_PORTS, CAPS, DISCOVERIES, FACTIONS, GOODS, MARKET, PRICES, SYSTEM_BY_ID } from './data/world';
import {
  aboard, addLog, apply, arrivalScenes, arrive, canTravel, cargoFree, cargoUsed, check, clearSave, crewTalk,
  foodPerDay, isStranded, load, ODD_JOB, oddJob, markDone, newGame, objective, pickTravelEvent, portScenes, rescue, save, travelCost,
} from './state';
import { StarMap } from './map';

let S: GameState = newGame();
let view: 'map' | 'port' = 'map';
let busy = false; // a scene or travel is running

const $ = <T extends HTMLElement = HTMLElement>(sel: string) => document.querySelector(sel) as T;
const esc = (t: string) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const paras = (t: string) => t.split('\n').map((l) => `<p>${esc(l) || '&nbsp;'}</p>`).join('');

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
      <div class="port" id="port" hidden></div>
    </section>
    <aside class="side">
      <div class="panel" id="objective"></div>
      <div class="panel" id="here"></div>
      <div class="panel" id="crew"></div>
    </aside>
  </main>
  <div class="toasts" id="toasts"></div>
  <div class="overlay" id="dialogue" hidden></div>
  <div class="overlay" id="modal" hidden></div>
  <div class="overlay title-screen" id="title" hidden></div>
</div>`;

const map = new StarMap($<HTMLCanvasElement>('#map'), () => S);
map.onSelect = () => renderHere();

// ───────────────────────────── HUD

function bar(v: number, max: number, cls: string) {
  const pct = Math.round((Math.max(0, v) / max) * 100);
  return `<span class="bar ${cls}${pct <= 25 ? ' low' : ''}"><i style="width:${pct}%"></i></span>`;
}

function renderStats() {
  const r = S.res;
  $('#stats').innerHTML = `
    <div class="stat"><label>항해</label><b>${S.day}일째</b></div>
    <div class="stat"><label>크레딧</label><b>${r.credits.toLocaleString()}</b></div>
    <div class="stat"><label>연료</label><b>${r.fuel}<small>/${CAPS.fuel}</small></b>${bar(r.fuel, CAPS.fuel, 'fuel')}</div>
    <div class="stat"><label>식량</label><b>${r.food}<small>/${CAPS.food}</small></b>${bar(r.food, CAPS.food, 'food')}</div>
    <div class="stat"><label>선체</label><b>${r.hull}<small>%</small></b>${bar(r.hull, CAPS.hull, 'hull')}</div>
    <div class="stat"><label>화물</label><b>${cargoUsed(S)}<small>/${CAPS.cargo}</small></b></div>`;
}

function renderObjective() {
  const o = objective(S);
  $('#objective').innerHTML = `<h3>목표</h3><p class="obj">${esc(o.main)}</p>${o.hints.map((h) => `<p class="hint">${esc(h)}</p>`).join('')}`;
}

function trustPips(v: number) {
  const n = Math.max(0, Math.min(5, Math.round(v / 2)));
  return `<span class="pips">${'<i class="on"></i>'.repeat(n)}${'<i></i>'.repeat(5 - n)}</span>`;
}

function renderCrew() {
  const order = [...CREW_ORDER.filter((id) => aboard(S, id)), ...CREW_ORDER.filter((id) => !aboard(S, id))];
  const cards = order.map((id) => {
    if (!aboard(S, id)) return `<div class="crew-card empty"><span class="portrait">?</span><div><b>빈 자리</b><small>아직 만나지 못한 동료</small></div></div>`;
    const c = CREW[id];
    const talk = crewTalk(S, id);
    return `<button class="crew-card" data-crew="${id}" style="--c:${c.color}">
      <span class="portrait">${c.portrait}</span>
      <div><b>${c.name}</b><small>${c.role}</small>${trustPips(S.affinity[id])}</div>
      ${talk ? '<span class="talk-dot" title="나눌 이야기가 있다">대화</span>' : ''}
    </button>`;
  }).join('');
  $('#crew').innerHTML = `<h3>여명호 승무원</h3>${cards}`;
  $('#crew').querySelectorAll<HTMLButtonElement>('[data-crew]').forEach((b) => (b.onclick = () => openCrew(b.dataset.crew as CrewId)));
}

function renderHere() {
  const here = SYSTEM_BY_ID[S.location];
  const sel = map.selected && map.selected !== S.location ? SYSTEM_BY_ID[map.selected] : null;
  let html = `<h3>현재 위치</h3><p class="loc">${esc(here.name)}${here.faction ? ` <span class="tag" style="--c:${FACTIONS[here.faction].color}">${FACTIONS[here.faction].name}</span>` : ''}</p><p class="desc">${esc(here.desc)}</p>`;
  if (here.kind === 'port' && view === 'map') html += `<button class="primary block" id="btn-port">정거장으로 돌아가기</button>`;
  if (sel) {
    const visited = S.visited.includes(sel.id) || !sel.hidden;
    const can = canTravel(S, sel.id);
    const c = travelCost(S, sel.id);
    const linked = here.links.includes(sel.id);
    html += `<div class="target"><h3>선택한 항로</h3><p class="loc">${esc(sel.name)}${visited ? '' : ' <span class="tag unknown">미지</span>'}</p>
      <p class="desc">${visited ? esc(sel.desc) : '아직 아무도 기록하지 않은 곳. 가 봐야 알 수 있다.'}</p>
      ${linked ? `<p class="cost">${c.days}일 · 연료 ${c.fuel} · 식량 ${c.food}</p>` : ''}
      ${can.ok ? `<button class="primary block" id="btn-go">출항</button>` : `<p class="warn">${esc(can.reason ?? '')}</p>`}</div>`;
  } else {
    html += `<p class="hint">항로도에서 이어진 성계를 눌러 다음 목적지를 고르세요.</p>`;
  }
  if (isStranded(S) && !busy) html += `<p class="warn">연료가 바닥났다. 어디로도 갈 수 없다.</p><button class="danger block" id="btn-rescue">구조 요청</button>`;
  $('#here').innerHTML = html;
  $('#btn-port')?.addEventListener('click', () => showPort());
  $('#btn-go')?.addEventListener('click', () => travelTo(sel!.id));
  $('#btn-rescue')?.addEventListener('click', () => doRescue());
}

function refresh() {
  renderStats();
  renderObjective();
  renderCrew();
  renderHere();
  if (view === 'port') renderPort();
}

// ───────────────────────────── toasts

function toast(items: string[]) {
  const box = $('#toasts');
  for (const t of items) {
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = t;
    box.appendChild(el);
    setTimeout(() => el.classList.add('out'), 2600);
    setTimeout(() => el.remove(), 3200);
  }
}

// ───────────────────────────── dialogue

function speakerHtml(node: SceneNode) {
  if (!node.speaker) return '';
  const c = CREW[node.speaker as CrewId];
  if (c) return `<div class="speaker" style="--c:${c.color}"><span class="portrait">${c.portrait}</span><b>${c.name}</b><small>${c.role}</small></div>`;
  return `<div class="speaker other"><span class="portrait">${esc(node.speaker.slice(0, 1))}</span><b>${esc(node.speaker)}</b></div>`;
}

function playScene(sc: Scene): Promise<void> {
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
        : `<button class="choice cont" data-cont="1">${node.next || node.choices ? '계속' : '닫기'} ▸</button>`;
      box.innerHTML = `<div class="dialogue ${node.speaker ? '' : 'narration'}">
        <div class="scene-title">${sc.trigger === 'travel' ? '항해 중 · ' : ''}${esc(sc.title)}</div>
        ${speakerHtml(node)}
        <div class="text">${paras(node.text)}</div>
        ${notes.length ? `<div class="notes">${notes.map((n) => `<span>${esc(n)}</span>`).join('')}</div>` : ''}
        <div class="choices">${choiceHtml}</div>
      </div>`;
      box.querySelectorAll<HTMLButtonElement>('.choice').forEach((b) => {
        b.onclick = () => {
          if (b.dataset.cont) return show(node.next);
          const ch = visible[Number(b.dataset.i)];
          toast(apply(S, ch.effect));
          show(ch.next);
        };
      });
      (box.querySelector('.choice:not([disabled])') as HTMLButtonElement | null)?.focus();
    };
    show(sc.start);
  });
}

async function playAll(scenes: Scene[]) {
  for (const sc of scenes) {
    // a scene may have become unavailable because of an earlier one
    await playScene(sc);
    if (S.res.hull <= 0) return;
  }
}

async function afterScenes() {
  if (S.res.hull <= 0) {
    await doRescue(true);
    return;
  }
  if (S.chapterEnded && !S.flags.includes('end_shown')) {
    S.flags.push('end_shown');
    save(S);
    openEnding();
  }
}

// ───────────────────────────── travel

async function travelTo(id: string) {
  if (busy || !canTravel(S, id).ok) return;
  busy = true;
  view = 'map';
  $('#port').hidden = true;
  map.selected = null;
  const event = pickTravelEvent(S, id);
  renderHere();
  await new Promise<void>((r) => map.animateTravel(S.location, id, r));
  toast(arrive(S, id));
  busy = false;
  save(S);
  refresh();
  if (event) await playScene(event);
  if (S.res.hull <= 0) return afterScenes();
  await playAll(arrivalScenes(S));
  await afterScenes();
  enterLocation();
}

function enterLocation() {
  if (SYSTEM_BY_ID[S.location].kind === 'port') showPort();
  else showMap();
}

async function doRescue(fromDamage = false) {
  const scene: Scene = {
    id: 'rescue', title: '조난', trigger: 'travel', once: false, start: 'a',
    nodes: {
      a: {
        text: fromDamage
          ? '선체가 버티지 못한다. 경보음 속에서 여명호의 불빛이 하나둘 꺼진다.\n며칠 뒤, 지나가던 화물선이 당신들을 발견한다.'
          : '연료가 바닥난 여명호가 어둠 속을 표류한다. 구조 신호를 보낸 지 엿새째, 화물선 한 척이 응답한다.',
        next: 'b',
      },
      b: { speaker: '화물선 선장', text: `"운이 좋았수다. ${SYSTEM_BY_ID[S.lastPort].name}까지 끌어다 주지. 예인비는 두둑이 받겠지만."` },
    },
  };
  await playScene(scene);
  rescue(S);
  toast(['예인비로 크레딧 30% 손실', '모두의 신뢰 ▼']);
  save(S);
  refresh();
  enterLocation();
}

// ───────────────────────────── port

function showMap() {
  view = 'map';
  $('#port').hidden = true;
  refresh();
}

function showPort() {
  view = 'port';
  $('#port').hidden = false;
  refresh();
}

function renderPort() {
  const sys = SYSTEM_BY_ID[S.location];
  if (sys.kind !== 'port') return;
  const news = portScenes(S).filter((sc) => (sc.priority ?? 0) < 50);
  const market = MARKET[sys.id] ?? {};
  const unreported = S.discoveries.filter((d) => !S.reported.includes(d));
  const fuelNeed = CAPS.fuel - S.res.fuel;
  const foodNeed = CAPS.food - S.res.food;
  const repairNeed = CAPS.hull - S.res.hull;

  const goods = (Object.keys(GOODS) as GoodId[]).filter((g) => market[g] !== undefined || S.cargo[g] > 0);
  const rows = goods.map((g) => {
    const price = market[g];
    const buyable = price !== undefined && g !== 'relic';
    const sell = price !== undefined ? Math.round(price * 0.8) : undefined;
    return `<tr><td>${GOODS[g].name}</td><td>${buyable ? price : '-'}</td><td>${sell ?? '-'}</td><td>${S.cargo[g]}</td>
      <td class="btns">${buyable ? `<button data-buy="${g}" ${S.res.credits < price! || cargoFree(S) < 1 ? 'disabled' : ''}>사기</button>` : ''}
      ${sell !== undefined ? `<button data-sell="${g}" ${S.cargo[g] < 1 ? 'disabled' : ''}>팔기</button>` : ''}</td></tr>`;
  }).join('');

  $('#port').innerHTML = `
    <div class="port-head">
      <div><h2>${esc(sys.name)}</h2>${sys.faction ? `<span class="tag" style="--c:${FACTIONS[sys.faction].color}">${FACTIONS[sys.faction].name}</span>` : ''}
      <p class="desc">${esc(sys.desc)}</p></div>
      <button class="primary" id="btn-depart">항로도 열기 ▸</button>
    </div>
    ${news.length ? `<div class="port-news"><h3>정거장 소식</h3>${news.map((sc) => `<button class="news" data-scene="${sc.id}">${esc(sc.title)}</button>`).join('')}</div>` : ''}
    <div class="port-grid">
      <div class="card">
        <h3>보급소</h3>
        <div class="row"><span>연료 <small>${PRICES.fuel} 크레딧/단위</small></span>
          <span class="btns"><button data-fuel="5" ${fuelNeed < 1 ? 'disabled' : ''}>+5</button><button data-fuel="${fuelNeed}" ${fuelNeed < 1 ? 'disabled' : ''}>가득 (${fuelNeed * PRICES.fuel})</button></span></div>
        <div class="row"><span>식량 <small>${PRICES.food} 크레딧/단위</small></span>
          <span class="btns"><button data-food="10" ${foodNeed < 1 ? 'disabled' : ''}>+10</button><button data-food="${foodNeed}" ${foodNeed < 1 ? 'disabled' : ''}>가득 (${foodNeed * PRICES.food})</button></span></div>
        <div class="row"><span>선체 수리 <small>${PRICES.repair} 크레딧/%</small></span>
          <span class="btns"><button data-repair="1" ${repairNeed < 1 ? 'disabled' : ''}>전부 수리 (${repairNeed * PRICES.repair})</button></span></div>
        <div class="row"><span>부두 일거리 <small>${ODD_JOB.days}일 · 식량 ${ODD_JOB.days * foodPerDay(S)}</small></span>
          <span class="btns"><button data-job="1">짐 나르기 (+${ODD_JOB.pay})</button></span></div>
        <p class="hint">항해 하루마다 연료 2, 식량 ${foodPerDay(S)}이 든다. (식량은 승무원이 늘수록 더 든다)</p>
      </div>
      <div class="card">
        <h3>교역소</h3>
        ${rows ? `<table class="market"><thead><tr><th>품목</th><th>살 때</th><th>팔 때</th><th>보유</th><th></th></tr></thead><tbody>${rows}</tbody></table>` : '<p class="hint">거래할 물건이 없다.</p>'}
      </div>
      ${ACADEMY_PORTS.includes(sys.id) ? `<div class="card">
        <h3>${sys.id === 'ares' ? '화성 성간학회' : '학회 출장소'}</h3>
        ${unreported.length ? `<ul class="disc">${unreported.map((d) => `<li>${esc(DISCOVERIES[d].name)} <small>${DISCOVERIES[d].value}</small></li>`).join('')}</ul>
          <button class="primary" id="btn-report">발견 보고하기 (+${unreported.reduce((a, d) => a + DISCOVERIES[d].value, 0)})</button>` : '<p class="hint">보고할 새 발견이 없다. 미지의 세계로 나가 보자.</p>'}
      </div>` : ''}
    </div>`;

  const P = $('#port');
  P.querySelector<HTMLButtonElement>('#btn-depart')!.onclick = () => showMap();
  P.querySelectorAll<HTMLButtonElement>('[data-scene]').forEach((b) => (b.onclick = async () => {
    const sc = portScenes(S).find((x) => x.id === b.dataset.scene);
    if (sc) {
      await playScene(sc);
      await afterScenes();
    }
  }));
  const buy = (kind: 'fuel' | 'food', n: number) => {
    const price = kind === 'fuel' ? PRICES.fuel : PRICES.food;
    const amount = Math.min(n, Math.floor(S.res.credits / price), CAPS[kind] - S.res[kind]);
    if (amount < 1) return toast(['크레딧이 부족하다']);
    S.res.credits -= amount * price;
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
  P.querySelector<HTMLButtonElement>('[data-job]')?.addEventListener('click', () => {
    oddJob(S);
    toast([`크레딧 +${ODD_JOB.pay}`, `${ODD_JOB.days}일이 지났다`]);
    save(S);
    refresh();
  });
  P.querySelectorAll<HTMLButtonElement>('[data-buy]').forEach((b) => (b.onclick = () => {
    const g = b.dataset.buy as GoodId;
    S.res.credits -= market[g]!;
    S.cargo[g] += 1;
    save(S);
    refresh();
  }));
  P.querySelectorAll<HTMLButtonElement>('[data-sell]').forEach((b) => (b.onclick = () => {
    const g = b.dataset.sell as GoodId;
    S.res.credits += Math.round(market[g]! * 0.8);
    S.cargo[g] -= 1;
    save(S);
    refresh();
  }));
  P.querySelector<HTMLButtonElement>('#btn-report')?.addEventListener('click', () => {
    const total = unreported.reduce((a, d) => a + DISCOVERIES[d].value, 0);
    S.reported.push(...unreported);
    S.res.credits += total;
    S.rep.mars += unreported.length;
    addLog(S, `학회에 발견 ${unreported.length}건을 보고하고 ${total} 크레딧을 받았다.`);
    toast([`크레딧 +${total}`, `화성 상업동맹 평판 +${unreported.length}`]);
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

function openCrew(id: CrewId) {
  const c = CREW[id];
  const talk = crewTalk(S, id);
  openModal(`<div class="crew-detail" style="--c:${c.color}">
    <span class="portrait big">${c.portrait}</span>
    <div><h2>${c.name}</h2><p class="role">${c.role}</p><p>신뢰 ${trustPips(S.affinity[id])}</p></div>
  </div>
  <p class="bio">${esc(c.bio)}</p>
  ${talk ? `<button class="primary" id="btn-talk">이야기 나누기: ${esc(talk.title)}</button>` : '<p class="hint">지금은 특별히 나눌 이야기가 없다. 항해를 계속하다 보면 마음을 열지도 모른다.</p>'}`);
  $('#btn-talk')?.addEventListener('click', async () => {
    $('#modal').hidden = true;
    if (busy) return;
    await playScene(talk!);
    await afterScenes();
  });
}

function openJournal(tab: 'log' | 'codex' | 'rep' = 'log') {
  const tabs = `<div class="tabs"><button data-tab="log" class="${tab === 'log' ? 'on' : ''}">항해일지</button><button data-tab="codex" class="${tab === 'codex' ? 'on' : ''}">발견 도감 (${S.discoveries.length}/${Object.keys(DISCOVERIES).length})</button><button data-tab="rep" class="${tab === 'rep' ? 'on' : ''}">세력</button></div>`;
  let body = '';
  if (tab === 'log') {
    body = S.journal.length ? `<ol class="journal">${[...S.journal].reverse().map((j) => `<li><b>${j.day}일째</b> ${esc(j.text)}</li>`).join('')}</ol>` : '<p class="hint">아직 기록이 없다.</p>';
  } else if (tab === 'codex') {
    body = `<ul class="codex">${Object.values(DISCOVERIES).map((d) => S.discoveries.includes(d.id)
      ? `<li><b>${esc(d.name)}</b>${S.reported.includes(d.id) ? ' <span class="tag">보고 완료</span>' : ''}<p>${esc(d.desc)}</p></li>`
      : `<li class="unknown"><b>???</b><p>아직 발견하지 못했다.</p></li>`).join('')}</ul>`;
  } else {
    body = `<ul class="codex">${(Object.keys(FACTIONS) as (keyof typeof FACTIONS)[]).map((f) => `<li><b style="color:${FACTIONS[f].color}">${FACTIONS[f].name}</b> 평판 ${S.rep[f] > 0 ? '+' : ''}${S.rep[f]}</li>`).join('')}</ul>`;
  }
  openModal(`<h2>${CAPTAIN_NAME}의 기록</h2>${tabs}${body}`);
  $('#modal').querySelectorAll<HTMLButtonElement>('[data-tab]').forEach((b) => (b.onclick = () => openJournal(b.dataset.tab as 'log')));
}

function openMenu() {
  openModal(`<h2>메뉴</h2>
    <p class="hint">진행 상황은 이 브라우저에 자동으로 저장된다.</p>
    <div class="menu-btns">
      <button class="ghost" id="btn-howto">플레이 방법</button>
      <button class="danger" id="btn-new">처음부터 새로 시작</button>
    </div>`);
  $('#btn-howto').onclick = openHowTo;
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
      <li><b>항로도</b>에서 지금 위치와 이어진 성계를 눌러 출항한다. 처음 가는 곳은 <b>?</b>로 표시된다.</li>
      <li>항해에는 날짜, 연료, 식량이 든다. 정거장 <b>보급소</b>에서 채워 두자.</li>
      <li>도착하면 이야기가 펼쳐진다. 선택에 따라 <b>승무원의 신뢰</b>와 앞으로의 길이 달라진다.</li>
      <li>승무원 카드에 <b>대화</b> 표시가 뜨면 눌러서 이야기를 나눌 수 있다.</li>
      <li>발견한 것들은 <b>학회</b>(아레스 항, 끝등불)에 보고해 자금을 마련하자.</li>
      <li>목표는 오른쪽 위에 표시된다. 길이 막히면 목표 아래의 힌트를 보자.</li>
    </ul>`);
}

function openEnding() {
  const open = S.flags.includes('echo_open');
  const names = CREW_ORDER.filter((id) => aboard(S, id)).map((id) => `<li style="--c:${CREW[id].color}"><span class="portrait">${CREW[id].portrait}</span>${CREW[id].name} ${trustPips(S.affinity[id])}</li>`).join('');
  openModal(`<div class="ending">
    <p class="kicker">1장 「에코의 항로」 완료</p>
    <h2>${open ? '문이 열렸다' : '대답은 아직'}</h2>
    <p>${open ? '당신의 대답에 고리가 응답했고, 은하 전체의 항로도가 열렸다. 대우주항해시대의 첫 페이지에 여명호의 이름이 적혔다.' : '고리는 열리지 않았지만, 저 너머에서 누군가 듣고 있다는 것을 알았다. 노래, 문법, 길. 모든 열쇠를 모은다면 다른 결말을 볼 수 있을지도 모른다.'}</p>
    <div class="ending-stats"><div><b>${S.day}</b><small>항해 일수</small></div><div><b>${S.discoveries.length}</b><small>발견</small></div><div><b>${S.crew.length}</b><small>동료</small></div></div>
    <ul class="ending-crew">${names}</ul>
    <p class="hint">2장은 준비 중입니다. 지금은 계속 항해하며 놓친 이야기를 찾아볼 수 있습니다.</p>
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
  playAll(arrivalScenes(S)).then(afterScenes).then(enterLocation);
}

function continueGame(saved: GameState) {
  S = saved;
  $('#title').hidden = true;
  refresh();
  enterLocation();
}

function showTitle() {
  const saved = load();
  const t = $('#title');
  t.hidden = false;
  t.innerHTML = `<div class="title-card">
    <p class="kicker">2341년, 별지도의 대부분은 아직 회색이다</p>
    <h1>대우주항해시대</h1>
    <p class="subtitle">제1장 · 에코의 항로</p>
    <div class="title-btns">
      ${saved ? `<button class="primary" id="btn-continue">이어서 항해하기 <small>${saved.day}일째 · ${SYSTEM_BY_ID[saved.location].name}</small></button>` : ''}
      <button class="${saved ? 'ghost' : 'primary'}" id="btn-start">새 항해 시작</button>
      <button class="ghost" id="btn-how">플레이 방법</button>
    </div>
    <p class="fine">오리지널 프로토타입 · 진행 상황은 브라우저에 자동 저장됩니다</p>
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

refresh();
showTitle();
