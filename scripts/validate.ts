// Content checks + a bot that plays the open world many times.
// Run: npm run check
import { CREW, CREW_ORDER } from '../src/data/crew';
import { DISCOVERIES, UPGRADES } from '../src/data/economy';
import { BODY_BY_ID, LOCAL_IDS, STATIONS, SYSTEMS, SYSTEM_BY_ID, SYSTEM_OF, lightYears, regionOf } from '../src/data/stars';
import { REGIONS } from '../src/data/galaxy';
import { MATES } from '../src/data/mates';
import {
  ALL_SCENES, acceptContract, apply, arrivalScenes, berths, buyUpgrade, caps, check, contractBoard, crewTalk, dockAutoScenes, dockNews,
  inRange, isStranded, oddJob, jump, jumpCost, jumpRange, markDone, moveTo, newGame, perk, pickTravelEvent, rescue, sellData, sellPrice,
  skim, survey, surveyScenes, swapCrew, tavernScenes, upgradeBlock, upgradePrice, trade, cargoFree,
} from '../src/state';
import type { Cond, Effect, GameState, Scene, UpgradeId } from '../src/types';
import { CLASSES } from '../src/battle/units';
import { portrait } from '../src/art/portraits';
import { BATTLES } from '../src/data/battles';
import { MAPS } from '../src/battle/maps';
import { autoBattle } from '../src/battle/engine';
import { settleBattle, startBattle } from '../src/battle/outcome';
import { bountyHere, completeBounty, convoyAmbush, convoyLost } from '../src/state';
import { FLEETS } from '../src/data/fleets';
import { GOOD_ORDER, MARKETS } from '../src/data/trade';
import { baseMult, forSale, price } from '../src/state';
import { autoFleet } from '../src/fleet/engine';
import { buyEscort, escortBlock, maxEscorts, repairEscort, sellEscort, settleFleet, startFleet } from '../src/fleet/outcome';
import { ESCORTS, HULLS } from '../src/fleet/ships';
import { FACTION_LORE, GOOD_LORE, LORE, MATE_ORIGIN, STATION_LORE } from '../src/data/lore';
import { loreKnown } from '../src/state';
import { FACTIONS } from '../src/data/economy';
import { HEROES, HERO_ORDER, isHero } from '../src/data/heroes';
import { heroEnding, heroProgress, meter, nextNeeds, jobsLeft, errandOpen, payHeroSteps, hired } from '../src/state';
import { GATED, STYLES, type MeterId } from '../src/data/styles';
import type { GoodId, TraitId } from '../src/types';
import { EVENT_ART_IDS, PLACE_ART_IDS, eventLook, placeLook } from '../src/art/eventart';
import { PLACES, PLACE_BY_ID, PLACE_LEADS } from '../src/data/places';
import { placeEvent, placeStory, placesIn, visitPlace, supplyPrice, repairPrice } from '../src/state';
import { PORT_CIV } from '../src/data/civ';
import { SKY, QUIZ_EVERY, answerQuiz, portQuiz, questLeads, questOffers, questTaken, skyHeard, skyHere, skyNews, skyOfBody, skyOfStar, skyScene, skyWatch, solveQuest, takeQuest } from '../src/almanac';
import { SKY_QUESTS, TELLERS, type SkyCard } from '../src/data/skylore';
import { SKY_FIGURES } from '../src/data/skychart';
import { CON_NAME } from '../src/art/constellation';

import { HAZARDS, PLAIN_MAX, TRAITS, TROUBLES } from '../src/data/hazards';
import { contractTroubles, dangerOf, faultPrice, joltCargo, jumpRisk, mendFault, pickHazard, tryRoll } from '../src/state';

const skyless: string[] = [];
const errors: string[] = [];
const err = (m: string) => errors.push(m);

// ───── static checks
for (const id of EVENT_ART_IDS) if (!ALL_SCENES.some((sc) => sc.id === id)) err(`event art for unknown scene ${id}`);
for (const h of HERO_ORDER) for (let i = 1; i <= 5; i++) if (ALL_SCENES.some((sc) => sc.id === `he_${h}_${i}`) && !eventLook(`he_${h}_${i}`)) err(`hero scene he_${h}_${i} has no event art`);
const ids = new Set<string>();
for (const sc of ALL_SCENES) {
  if (ids.has(sc.id)) err(`duplicate scene id ${sc.id}`);
  ids.add(sc.id);
  if (!sc.nodes[sc.start]) err(`${sc.id}: start node missing`);
  if (sc.trigger === 'arrive' && !SYSTEM_BY_ID[sc.at!]) err(`${sc.id}: unknown system ${sc.at}`);
  if ((sc.trigger === 'dock' || sc.trigger === 'survey') && !BODY_BY_ID[sc.at!]) err(`${sc.id}: unknown body ${sc.at}`);
  if (sc.trigger === 'dock' && !BODY_BY_ID[sc.at!]?.station) err(`${sc.id}: dock scene at body without station`);
  const ce = (where: string, e?: Effect) => {
    if (e?.discover && !DISCOVERIES[e.discover]) err(`${where}: unknown discovery ${e.discover}`);
    for (const c of Object.keys(e?.affinity ?? {})) if (!(c in CREW)) err(`${where}: unknown crew ${c}`);
    if (e?.recruit && !(e.recruit in CREW)) err(`${where}: unknown recruit ${e.recruit}`);
  };
  const cc = (where: string, c?: Cond) => {
    for (const id of [c?.crew, c?.notCrew, c?.hired, c?.notHired, c?.affinity?.id]) if (id && !(id in CREW)) err(`${where}: unknown crew in cond ${id}`);
    if (c?.system && !SYSTEM_BY_ID[c.system]) err(`${where}: unknown system ${c.system}`);
    if (c?.region && !(c.region in REGIONS)) err(`${where}: unknown region ${c.region}`);
    for (const h of [c?.hero, c?.notHero]) if (h && !isHero(h)) err(`${where}: unknown hero ${h}`);
  };
  cc(sc.id, sc.cond);
  if (sc.recruit && !(sc.recruit in CREW)) err(`${sc.id}: unknown recruit ${sc.recruit}`);
  if (sc.trigger === 'crew' && !(sc.crew! in CREW)) err(`${sc.id}: unknown crew ${sc.crew}`);
  for (const [nid, n] of Object.entries(sc.nodes)) {
    const where = `${sc.id}.${nid}`;
    if (n.next && !sc.nodes[n.next]) err(`${where}: next ${n.next} missing`);
    if (n.elseNext && !sc.nodes[n.elseNext]) err(`${where}: elseNext ${n.elseNext} missing`);
    if (n.speaker && /^[a-z]+$/.test(n.speaker) && !(n.speaker in CREW) && !isHero(n.speaker)) err(`${where}: unknown speaker ${n.speaker}`);
    ce(where, n.effect);
    cc(where, n.cond);
    for (const ch of n.choices ?? []) {
      cc(where, ch.cond);
      if (ch.next && !sc.nodes[ch.next]) err(`${where}: choice next ${ch.next} missing`);
      if (ch.battle && !BATTLES[ch.battle]) err(`${where}: unknown battle ${ch.battle}`);
      if (ch.fleet && !FLEETS[ch.fleet]) err(`${where}: unknown fleet battle ${ch.fleet}`);
      if (!ch.roll !== !ch.fail) err(`${where}: a risky choice needs both roll and fail`);
      if (ch.fail && !sc.nodes[ch.fail]) err(`${where}: fail ${ch.fail} missing`);
      if (ch.lose && !sc.nodes[ch.lose]) err(`${where}: lose ${ch.lose} missing`);
      ce(where, ch.effect);
    }
  }
}
// special places: on real bodies away from the stations, each with a painting, someone to meet and small events
for (const p of PLACES) {
  const b = BODY_BY_ID[p.body];
  if (!b) { err(`place ${p.id}: unknown body ${p.body}`); continue; }
  if (b.station) err(`place ${p.id}: on a station body`);
  if (!placeLook(p.id)) err(`place ${p.id}: no painting`);
  if (!p.quiet.length) err(`place ${p.id}: no quiet lines`);
  const here = ALL_SCENES.filter((sc) => sc.trigger === 'visit' && sc.at === p.id);
  if (!here.some((sc) => sc.once !== false && !sc.cond)) err(`place ${p.id}: nobody to meet on the first visit`);
  if (!here.some((sc) => sc.once === false)) err(`place ${p.id}: no small events`);
}
for (const st of STATIONS) if (!PORT_CIV[st]) err(`${st}: no development tier (data/civ)`);
for (const id of Object.keys(PORT_CIV)) if (!BODY_BY_ID[id]?.station) err(`port tier for ${id}: not a station`);
for (const id of PLACE_ART_IDS) if (!PLACE_BY_ID[id]) err(`place art for unknown place ${id}`);
for (const sc of ALL_SCENES) if (sc.trigger === 'visit' && !PLACE_BY_ID[sc.at!]) err(`${sc.id}: unknown place ${sc.at}`);
for (const l of PLACE_LEADS) if (!BODY_BY_ID[l.at] && !SYSTEM_BY_ID[l.at]) err(`place lead "${l.text}": unknown place ${l.at}`);
for (const s of SYSTEMS) if (!s.bodies.length) err(`${s.id}: no bodies`);
// every protagonist: a face, a prologue at their start station, an arc whose places exist, endings set by some scene
for (const id of HERO_ORDER) {
  const h = HEROES[id];
  if (!portrait(id)) err(`hero ${id}: no portrait`);
  if (!BODY_BY_ID[h.startBody]?.station) err(`hero ${id}: start ${h.startBody} is not a station`);
  const pro = ALL_SCENES.find((sc) => sc.trigger === 'dock' && sc.at === h.startBody && sc.cond?.hero === id && (sc.priority ?? 0) >= 100);
  if (!pro) err(`hero ${id}: no prologue at ${h.startBody}`);
  const sets = new Set(ALL_SCENES.flatMap((sc) => Object.values(sc.nodes).flatMap((n) => [...(n.effect?.set ?? []), ...(n.choices ?? []).flatMap((c) => c.effect?.set ?? [])])));
  for (const st of h.arc) {
    if (!BODY_BY_ID[st.where] && !SYSTEM_BY_ID[st.where]) err(`hero ${id}: unknown place ${st.where}`);
    if (regionOf(SYSTEM_BY_ID[st.where] ? st.where : SYSTEM_OF[st.where]) !== 'local') err(`hero ${id}: step outside the zone ${st.where}`);
    for (const c of st.done) if (c.flag && !sets.has(c.flag)) err(`hero ${id}: step flag ${c.flag} never set`);
  }
  for (const e of Object.keys(h.endings)) if (!sets.has(e)) err(`hero ${id}: ending ${e} never set`);
  // the other five can be met
  for (const o of HERO_ORDER) if (o !== id && !ALL_SCENES.some((sc) => sc.cond?.notHero === o && Object.values(sc.nodes).some((n) => n.effect?.set?.includes(`met_${o}`)))) err(`hero ${o}: never met as an NPC`);
// the ways of play: every gated scene is the hero's own arc scene and can be played again later (dock or arrival)
for (const id of HERO_ORDER) {
  const st = STYLES[id];
  if (!st) { err(`hero ${id}: no way of play`); continue; }
  if (st.steps.length !== HEROES[id].arc.length) err(`hero ${id}: ${st.steps.length} style steps for ${HEROES[id].arc.length} arc steps`);
  for (const m of st.meters) if (!st.steps.some((x) => x && m in x.need)) err(`hero ${id}: meter ${m} never asked for`);
}
for (const [sc, [h, i]] of Object.entries(GATED)) {
  const scene = ALL_SCENES.find((x) => x.id === sc);
  if (!scene) { err(`gated scene ${sc} missing`); continue; }
  if (scene.trigger !== 'dock' && scene.trigger !== 'arrive') err(`gated scene ${sc}: a ${scene.trigger} scene can't wait (it would be lost)`);
  const step = HEROES[h].arc[i];
  if (!step.done.some((c) => c.done === sc || (c.flag && Object.values(scene.nodes).some((n) => n.effect?.set?.includes(c.flag!) || n.choices?.some((ch) => ch.effect?.set?.includes(c.flag!))))))
    err(`gated scene ${sc} does not finish step ${i + 1} of ${h}`);
}
}
// every station has a market of its own; every good is made somewhere and wanted somewhere
for (const st of STATIONS) {
  const mk = MARKETS[st];
  if (!mk) { err(`${st}: no market`); continue; }
  if (!Object.keys(mk.exports).length || !Object.keys(mk.imports).length) err(`${st}: market needs exports and imports`);
  for (const [g, v] of Object.entries(mk.exports)) if (v! >= 1) err(`${st}: export ${g} not cheap`);
  for (const [g, v] of Object.entries(mk.imports)) if (v! <= 1) err(`${st}: import ${g} not dear`);
}
for (const k of Object.keys(MARKETS)) if (!BODY_BY_ID[k]?.station) err(`market ${k}: not a station`);
for (const g of GOOD_ORDER) {
  if (g === 'relic') continue;
  if (!STATIONS.some((st) => MARKETS[st]?.exports[g])) err(`${g}: nobody makes it`);
  if (!STATIONS.some((st) => (baseMult(st, g) ?? 0) > 1.15)) err(`${g}: nobody wants it`);
}
// the best trade runs inside the 41 ly zone (credits per unit, per light year)
{
  const local = STATIONS.filter((x) => regionOf(SYSTEM_OF[x]) === 'local');
  const runs: string[] = [];
  for (const a of local) for (const b of local) {
    if (a === b) continue;
    const ly = lightYears(SYSTEM_OF[a], SYSTEM_OF[b]);
    if (ly > 13) continue;
    let best = '', gain = 0;
    for (const g of GOOD_ORDER) {
      const p = price(undefined, a, g, 0, 6), sp = sellPrice(undefined, b, g, 0, 6);
      if (p === undefined || sp === undefined || !forSale(a, g)) continue;
      if (sp - p > gain) { gain = sp - p; best = g; }
    }
    if (gain > 0) runs.push(`${a}→${b} ${best} +${gain}/칸 (${ly.toFixed(1)}ly)`);
  }
  console.log(`trade: ${runs.length} profitable runs in the zone, e.g. ${runs.sort((x, y) => Number(y.split('+')[1].split('/')[0]) - Number(x.split('+')[1].split('/')[0])).slice(0, 5).join(' · ')}`);
}
for (const s of SYSTEMS) if (s.region && !(s.region in REGIONS)) err(`${s.id}: unknown region ${s.region}`);
// the crew: 4 + 36, each with a battle class, a face, a meeting place and a story
if (CREW_ORDER.length !== 40) err(`expected 40 companions, found ${CREW_ORDER.length}`);
if (new Set(CREW_ORDER).size !== CREW_ORDER.length) err('duplicate crew ids');
for (const id of CREW_ORDER) {
  if (!CLASSES[id]) err(`${id}: no battle class`);
  if (!portrait(id)) err(`${id}: no portrait`);
  if (!CREW[id].perks.length) err(`${id}: no perk`);
}
for (const m of MATES) {
  if (!BODY_BY_ID[m.home]?.station) err(`${m.id}: home ${m.home} is not a station`);
  if (!SYSTEM_BY_ID[m.quest]) err(`${m.id}: unknown quest system ${m.quest}`);
  if (!ALL_SCENES.some((sc) => sc.recruit === m.id)) err(`${m.id}: no join scene`);
}
// every star can be reached from the Sun with the best drives (top tank), and the deep-drive ladder works
{
  const s = newGame();
  s.up.drive = 4; s.up.deep = 3; s.up.tank = 3; s.chapterEnded = true;
  const tank = caps(s).fuel;
  const seen = new Set(['sol']);
  const q = ['sol'];
  while (q.length) {
    const cur = q.shift()!;
    for (const n of SYSTEMS) if (!seen.has(n.id) && inRange(s, n.id, cur) && jumpCost(s, n.id, cur).fuel <= tank) { seen.add(n.id); q.push(n.id); }
  }
  for (const n of SYSTEMS) if (!seen.has(n.id)) err(`${n.id}: unreachable even with the best drives`);
  const sellers = (lvl: number) => STATIONS.filter((st) => { const t2 = newGame(); t2.up.deep = lvl - 1; t2.flags.push('galactic_chart'); return !upgradeBlock(t2, st, 'deep'); });
  if (!sellers(1).some((st) => LOCAL_IDS.has(SYSTEM_OF[st]))) err('no shipyard in the 41 ly zone sells the deep drive Mk1');
  if (!sellers(2).length) err('nobody sells deep drive Mk2');
  if (!sellers(3).length) err('nobody sells deep drive Mk3');
}
for (const b of Object.values(BATTLES)) {
  const m = MAPS[b.map];
  if (!m) { err(`${b.id}: unknown map ${b.map}`); continue; }
  if (m.rows.some((r) => r.length !== m.rows[0].length)) err(`${b.map}: ragged rows`);
  const count = (ch: string) => m.rows.join('').split(ch).length - 1;
  const bosses = b.enemies.filter((e) => e === 'boss' || e === 'sentinel').length;
  if (b.enemies.length - Math.min(bosses, count('B')) > count('E')) err(`${b.id}: more enemies than spawns`);
  if (count('P') < 5) err(`${b.map}: fewer than 5 ally spawns`);
  if (b.objective === 'escape' && !count('x')) err(`${b.map}: escape map without exits`);
}
let battles = 0, battleWins = 0;
const perBattle: Record<string, [number, number]> = {};
function fight(s: GameState, id: string, rnd: () => number): boolean {
  const b = startBattle(s, id, rnd);
  autoBattle(b);
  const o = settleBattle(s, b);
  battles++;
  if (o.win) battleWins++;
  const pb = (perBattle[id] ??= [0, 0]);
  pb[0]++;
  if (o.win) pb[1]++;
  return o.win;
}
let fleetBattles = 0, fleetWins = 0, escortsLost = 0;
const perFleet: Record<string, [number, number]> = {};
function fleetFight(s: GameState, id: string, rnd: () => number): boolean {
  const b = startFleet(s, id, rnd);
  autoFleet(b);
  const before = s.fleet.length;
  const o = settleFleet(s, b);
  escortsLost += before - s.fleet.length;
  fleetBattles++;
  if (o.win) fleetWins++;
  const pf = (perFleet[`${id}/${b.ships.filter((x) => x.side === 'ally' && !x.npc).length}`] ??= [0, 0]);
  pf[0]++;
  if (o.win) pf[1]++;
  return o.win;
}
// the world's lore: every codex condition points at something real, every station, companion, good and power has its lore
{
  const setFlags = new Set<string>();
  for (const sc of ALL_SCENES) for (const n of Object.values(sc.nodes)) {
    for (const f of n.effect?.set ?? []) setFlags.add(f);
    for (const ch of n.choices ?? []) for (const f of ch.effect?.set ?? []) setFlags.add(f);
  }
  const lid = new Set<string>();
  for (const e of LORE) {
    if (lid.has(e.id)) err(`lore ${e.id}: duplicate id`);
    lid.add(e.id);
    const conds = [e.when, e.more?.when].flatMap((w) => (w === undefined ? [] : Array.isArray(w) ? w : [w]));
    for (const c of conds) {
      for (const f of [c.flag, c.notFlag]) if (f && !setFlags.has(f)) err(`lore ${e.id}: flag ${f} is never set`);
      if (c.done && !ALL_SCENES.some((sc) => sc.id === c.done)) err(`lore ${e.id}: unknown scene ${c.done}`);
      if (c.visited && !SYSTEM_BY_ID[c.visited]) err(`lore ${e.id}: unknown system ${c.visited}`);
      if (c.hired && !(c.hired in CREW)) err(`lore ${e.id}: unknown crew ${c.hired}`);
    }
    if (e.when !== undefined && !e.hint && e.cat !== 'people') err(`lore ${e.id}: locked entry without a hint`);
  }
  for (const st of STATIONS) if (!STATION_LORE[st]) err(`${st}: no station lore`);
  for (const k of Object.keys(STATION_LORE)) if (!BODY_BY_ID[k]?.station) err(`station lore ${k}: not a station`);
  for (const id of CREW_ORDER) if (!MATE_ORIGIN[id]) err(`${id}: no origin lore`);
  for (const g of GOOD_ORDER) if (!GOOD_LORE[g]) err(`${g}: no trade lore`);
  for (const f of Object.keys(FACTIONS)) if (!FACTION_LORE[f as keyof typeof FACTION_LORE]) err(`${f}: no faction lore`);
}
let loreSum = 0, loreMin = Infinity;
const loreQuest: Record<string, number> = { echo_ship_returned: 0, lr_bureau: 0, mute_done: 0 };
// TRAPPIST-1 must be reachable with the top drive from somewhere
const top = UPGRADES.drive.levels[UPGRADES.drive.levels.length - 1].value;
if (!SYSTEMS.some((s) => s.id !== 'trappist1' && lightYears(s.id, 'trappist1') <= top)) err('TRAPPIST-1 unreachable with top drive');

// ───── bot
function rng(seed: number) {
  return () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
}

const mishaps = { jumps: 0, hazards: 0, troubles: 0, tried: 0, won: 0, faults: 0, spoiled: 0, wrecked: 0 };
function play(s: GameState, sc: Scene, rnd: () => number) {
  markDone(s, sc);
  let id: string | undefined = sc.start;
  for (let g = 0; id && g < 60; g++) {
    const n: Scene['nodes'][string] | undefined = sc.nodes[id];
    if (!n) break;
    if (n.cond && !check(s, n.cond)) { id = n.elseNext ?? n.next; continue; }
    apply(s, n.effect);
    const open = (n.choices ?? []).filter((c) => check(s, c.cond));
    if (!open.length) { id = n.next; continue; }
    // mostly take the first open choice (usually the generous one), sometimes random
    const ch = rnd() < 0.6 ? open[0] : open[Math.floor(rnd() * open.length)];
    const won = tryRoll(s, ch, rnd);
    if (ch.roll) { mishaps.tried++; if (won) mishaps.won++; }
    apply(s, ch.effect);
    id = ch.roll && !won ? ch.fail : ch.battle && !fight(s, ch.battle, rnd) ? ch.lose : ch.fleet && !fleetFight(s, ch.fleet, rnd) ? ch.lose ?? ch.next : ch.next;
  }
  payHeroSteps(s);
}

/** Shortest-hop route using jumps the ship can make with a full tank. */
function route(s: GameState, target: string): string | undefined {
  if (target === s.system) return undefined;
  const range = jumpRange(s);
  const tank = caps(s).fuel;
  const prev = new Map<string, string>([[s.system, '']]);
  const q = [s.system];
  while (q.length) {
    const cur = q.shift()!;
    if (cur === target) {
      let hop = cur;
      while (prev.get(hop) !== s.system) hop = prev.get(hop)!;
      return hop;
    }
    for (const n of SYSTEMS) {
      if (prev.has(n.id)) continue;
      const ly = lightYears(cur, n.id);
      if (ly > range || Math.ceil(ly * 1.2) > tank) continue;
      prev.set(n.id, cur);
      q.push(n.id);
    }
  }
  return undefined;
}

const STORY_STOPS: [string, string][] = [
  ['sol', 'mars'], ['sol', 'callisto'], ['alphacen', 'proxima_b'], ['ross154', ''], ['ross128', 'ross128_b'],
  ['luyten', 'luyten_b'], ['yzceti', 'yzceti_b'], ['kapteyn', 'kapteyn_b'], ['epsind', 'epsind_ab'], ['trappist1', ''],
];
const UP_ORDER: UpgradeId[] = ['drive', 'tank', 'cargo', 'sensor', 'arms', 'guns', 'drive', 'tank', 'hull', 'arms', 'guns', 'drive', 'quarters'];
let recruits = 0;
/** Credits the bot is putting by for a deep drive: other fittings and escorts wait. */
let nestEgg = 0;

function atStation(s: GameState, rnd: () => number) {
  const body = BODY_BY_ID[s.body!];
  const st = body.station!;
  for (const sc of dockAutoScenes(s)) play(s, sc, rnd);
  for (const sc of dockNews(s)) if (rnd() < 0.8) play(s, sc, rnd);
  for (const sc of tavernScenes(s)) if (rnd() < 0.5) { const before = s.crew.length + s.reserve.length; play(s, sc, rnd); if (s.crew.length + s.reserve.length > before) recruits++; }
  // a broke captain sells escorts and leaves shipmates ashore (no wages) until money comes back
  if (s.res.credits < 100 && s.chapterEnded) {
    for (const e of [...s.fleet]) sellEscort(s, e.id);
    while (s.crew.length > 4) swapCrew(s, undefined, s.crew[s.crew.length - 1]);
  }
  // bring waiting shipmates aboard when there is room
  while (s.reserve.length && s.crew.length < berths(s) && (s.res.credits > 600 || !s.chapterEnded)) swapCrew(s, s.reserve[0]);
  if (st.services.includes('academy')) sellData(s);
  else if (s.res.credits < 300) sellData(s, true);
  const saving = s.flags.includes('resonance_blueprint') && s.up.drive < 4 && (st.shipyardTier ?? 0) >= 3;
  for (const g of ['relic', 'he3', 'electronics'] as const) {
    if (s.cargo[g] > 0 && sellPrice(s, body.id, g) !== undefined) trade(s, body.id, g, -s.cargo[g]);
  }
  // a broke captain lets the whole hold go, whatever it fetches
  if (s.res.credits < 120) for (const g of GOOD_ORDER) if (s.cargo[g] > 0 && sellPrice(s, body.id, g) !== undefined) trade(s, body.id, g, -s.cargo[g]);
  // dock work while it lasts, errands only when broke
  while ((s.res.credits < 300 || (saving && s.res.credits < (upgradePrice(s, 'drive') ?? 0) + 400)) && (jobsLeft(s, body.id) > 0 || errandOpen(s, body.id))) oddJob(s);
  if (st.services.includes('contracts')) {
    for (const c of contractBoard(s, body.id)) if (s.contracts.length < 3 && c.kind !== 'survey' && rnd() < 0.8) acceptContract(s, body.id, c.id);
  }
  // a trader keeps capital for the hold
  const trader = STYLES[s.hero].meters.some((m) => m === 'profit' || m === 'haul') && !heroProgress(s).done;
  if (st.services.includes('shipyard')) {
    for (const u of UP_ORDER) {
      const p = upgradePrice(s, u);
      if (p !== undefined && !upgradeBlock(s, body.id, u) && s.res.credits - p > Math.max(nestEgg, trader && u !== 'cargo' ? 1500 : 350)) buyUpgrade(s, body.id, u);
    }
    for (const e of s.fleet) if (s.res.credits > 600) repairEscort(s, e.id);
    if (s.fleet.length < maxEscorts(s)) {
      const cls = [...ESCORTS].reverse().find((c) => !escortBlock(s, body.id, c) && s.res.credits > HULLS[c].price! + Math.max(nestEgg, trader ? 1500 : 500));
      if (cls) buyEscort(s, body.id, cls);
    }
  }
  for (const f of [...s.faults]) mendFault(s, f.id, s.res.credits > faultPrice(s, f.id) + 60 ? 'station' : 'field');
  const c = caps(s);
  const skimmer = nextNeeds(s)?.rows.some((r) => r.id === 'skim' && !r.ok) && s.res.fuel >= 14 && SYSTEM_BY_ID[s.system].bodies.some((b) => b.skim);
  const pf = supplyPrice(s.body!, 'fuel'), pd = supplyPrice(s.body!, 'food'), pr = repairPrice(s);
  const f = skimmer ? 0 : Math.min(c.fuel - s.res.fuel, Math.floor(s.res.credits / pf)); s.res.fuel += f; s.res.credits -= f * pf;
  const fd = Math.min(c.food - s.res.food, Math.floor(s.res.credits / pd)); s.res.food += fd; s.res.credits -= fd * pd;
  const h = Math.min(c.hull - s.res.hull, Math.floor(s.res.credits / pr)); s.res.hull += Math.floor(h); s.res.credits -= Math.ceil(h * pr);
}

// ───── the galaxy after chapter 1: deep drives, Tabby's Star, the Crab, Omega Centauri, Sagittarius A*
/** Next hop toward `target` using jumps the ship can make now with a full tank (ordinary and deep). */
function deepRoute(s: GameState, target: string): string | undefined {
  if (target === s.system) return undefined;
  const tank = caps(s).fuel;
  const prev = new Map<string, string>([[s.system, '']]);
  const q = [s.system];
  while (q.length) {
    const cur = q.shift()!;
    if (cur === target) {
      let hop = cur;
      while (prev.get(hop) !== s.system) hop = prev.get(hop)!;
      return hop;
    }
    for (const n of SYSTEMS) {
      if (prev.has(n.id) || !inRange(s, n.id, cur) || jumpCost(s, n.id, cur).fuel > tank) continue;
      prev.set(n.id, cur);
      q.push(n.id);
    }
  }
  return undefined;
}

const nearestStation = (s: GameState, ok: (st: string) => boolean) =>
  STATIONS.filter(ok).filter((st) => SYSTEM_OF[st] === s.system || deepRoute(s, SYSTEM_OF[st])).sort((a, b) => lightYears(s.system, SYSTEM_OF[a]) - lightYears(s.system, SYSTEM_OF[b]))[0];

let galaxyRuns = 0, galaxyHeart = 0, galaxyDays = 0, deepJumps = 0, deepEvents = 0;
const galaxyStuck: Record<string, number> = {};
/** One step of making money: finish a delivery here, survey something new, or sail for the next contract or port. */
function earn(s: GameState, rnd: () => number): void {
  const sys = SYSTEM_BY_ID[s.system];
  const station = sys.bodies.find((b) => b.station);
  const due = s.contracts.find((c) => c.to && SYSTEM_OF[c.to] === s.system && c.to !== s.body);
  if (due) { moveTo(s, due.to!); atStation(s, rnd); return; }
  const fresh = sys.bodies.find((b) => !b.station && !s.surveyed.includes(b.id));
  if (fresh && s.res.food >= 30) { survey(s, fresh.id); for (const sc of surveyScenes(s, fresh.id)) play(s, sc, rnd); return; }
  if (station && s.body !== station.id) { moveTo(s, station.id); atStation(s, rnd); return; }
  const job = s.contracts.map((c) => (c.to ? SYSTEM_OF[c.to] : c.system)).find((x) => x && x !== s.system && deepRoute(s, x));
  const port = nearestStation(s, (x) => SYSTEM_OF[x] !== s.system);
  const hop = deepRoute(s, job ?? (port ? SYSTEM_OF[port] : ''));
  if (hop && s.res.fuel >= jumpCost(s, hop).fuel) { travel(s, hop, rnd); return; }
  const ice = sys.bodies.find((b) => b.skim);
  if (ice && s.res.fuel < caps(s).fuel) { skim(s, ice.id, rnd); return; }
  if (station && (jobsLeft(s, station.id) > 0 || errandOpen(s, station.id))) { oddJob(s, station.id); atStation(s, rnd); return; }
  rescue(s); rescues++; atStation(s, rnd);
}
function sailGalaxy(s: GameState, rnd: () => number): void {
  nestEgg = 0;
  galaxyRuns++;
  const start = s.day;
  for (let step = 0; step < 1500 && !s.flags.includes('galaxy_heart'); step++) {
    const sys = SYSTEM_BY_ID[s.system];
    const stationHere = sys.bodies.find((b) => b.station);
    if (s.res.hull <= 0) { rescue(s); rescues++; atStation(s, rnd); continue; }
    // the goal: a deep-drive level, or a survey, or Sagittarius A*
    const wantDeep = !s.flags.includes('galactic_chart') ? (s.up.deep < 1 ? 1 : 0) : s.up.deep < 3 ? s.up.deep + 1 : 0;
    const wantDeep2 = s.up.deep === 1 && s.flags.includes('galactic_chart') ? 2 : wantDeep;
    const need = wantDeep2 || (s.up.tank < 2 ? -1 : 0);
    nestEgg = 0;
    let goalSys: string | undefined, goalBody: string | undefined;
    if (need) {
      const id: UpgradeId = need === -1 ? 'tank' : 'deep';
      const price = (upgradePrice(s, id) ?? 0) + 600;
      // the docks don't pay for a deep drive: carry contracts and survey new worlds until it is paid for
      nestEgg = price;
      if (s.res.credits < price) { earn(s, rnd); continue; }
      const st = nearestStation(s, (x) => !upgradeBlock(s, x, id));
      if (st) {
        if (s.body === st) {
          buyUpgrade(s, st, id);
          atStation(s, rnd);
          continue;
        }
        goalSys = SYSTEM_OF[st]; goalBody = st;
      }
    }
    if (!goalSys) {
      const surveys: [string, string][] = [['tabby', 'tabby_dust'], ['crab', 'crab_web'], ['omegacen', 'omegacen_core']];
      const next = surveys.find(([, b]) => !s.surveyed.includes(b) && (b === 'tabby_dust' || s.flags.includes('galactic_chart')));
      if (next) [goalSys, goalBody] = next;
      else goalSys = s.system === 'sgra' ? 'sgrb2' : 'sgra'; // a half answer: step away and come back
    }
    if (s.system === goalSys) {
      if (goalBody && BODY_BY_ID[goalBody].station) { moveTo(s, goalBody); atStation(s, rnd); continue; }
      if (goalBody) { survey(s, goalBody); for (const sc of surveyScenes(s, goalBody)) play(s, sc, rnd); continue; }
    }
    // supplies
    const hop = goalSys === s.system ? undefined : deepRoute(s, goalSys!);
    const cost = hop ? jumpCost(s, hop) : undefined;
    const short = cost && (s.res.fuel < cost.fuel || s.res.food < cost.food + 10);
    if (stationHere && (short || s.res.hull < caps(s).hull * 0.5)) { moveTo(s, stationHere.id); atStation(s, rnd); if (s.res.fuel >= (cost?.fuel ?? 0)) continue; }
    if (short) {
      const skimBody = sys.bodies.find((b) => b.skim);
      if (skimBody && s.res.fuel < caps(s).fuel) { skim(s, skimBody.id, rnd); continue; }
      const st = nearestStation(s, () => true);
      const h2 = st && SYSTEM_OF[st] !== s.system ? deepRoute(s, SYSTEM_OF[st]) : undefined;
      if (h2 && s.res.fuel >= jumpCost(s, h2).fuel) { travel(s, h2, rnd); continue; }
      rescue(s); rescues++; atStation(s, rnd); continue;
    }
    if (!hop) {
      const k = `goal ${goalSys} deep${s.up.deep} tank${s.up.tank}`;
      galaxyStuck[k] = (galaxyStuck[k] ?? 0) + 1;
      return;
    }
    travel(s, hop, rnd);
  }
  if (s.flags.includes('galaxy_heart')) { galaxyHeart++; galaxyDays += s.day - start; }
  else { const k = `deep${s.up.deep} chart=${s.flags.includes('galactic_chart')} at ${s.system}`; galaxyStuck[k] = (galaxyStuck[k] ?? 0) + 1; }
}

/** One jump with everything that can happen on it, in the order the game plays it (main.ts doJump). */
function sail(s: GameState, hop: string, rnd: () => number): Scene | undefined {
  s.care = s.res.hull < caps(s).hull * 0.5;
  const told = pickTravelEvent(s, rnd, hop);
  const ev = (told?.priority ?? 0) > 0 ? told : pickHazard(s, hop, rnd) ?? told;
  jump(s, hop, rnd);
  mishaps.jumps++;
  let hull = s.res.hull;
  const had = s.faults.length;
  const jolt = () => { joltCargo(s, hull - s.res.hull); hull = s.res.hull; };
  if (ev) { play(s, ev, rnd); if (ev.trigger === 'hazard') { mishaps.hazards++; } }
  jolt();
  for (const t of s.res.hull > 0 ? contractTroubles(s, rnd) : []) {
    if (!s.contracts.includes(t.contract) || s.res.hull <= 0) continue;
    t.contract.struck = true;
    s.trouble = t.contract.id;
    play(s, t.scene, rnd);
    delete s.trouble;
    mishaps.troubles++;
    if ((t.contract.intact ?? 100) < 100) mishaps.spoiled++;
    jolt();
  }
  mishaps.faults += Math.max(0, s.faults.length - had);
  if (s.res.hull <= 0) { mishaps.wrecked++; return ev; }
  for (const sc of arrivalScenes(s)) play(s, sc, rnd);
  const bounty = bountyHere(s);
  if (bounty && fight(s, 'bounty', rnd)) completeBounty(s, bounty);
  const convoy = convoyAmbush(s, rnd);
  if (convoy) { if (fleetFight(s, 'convoy_ambush', rnd)) convoy.ambushed = true; else convoyLost(s, convoy); }
  jolt();
  return ev;
}

function travel(s: GameState, hop: string, rnd: () => number): void {
  const deep = jumpCost(s, hop).deep;
  if (deep) deepJumps++;
  const ev = sail(s, hop, rnd);
  if (ev && ev.cond?.deep) deepEvents++;
  const st = SYSTEM_BY_ID[s.system].bodies.find((b) => b.station);
  if (s.res.hull <= 0) { rescue(s); rescues++; atStation(s, rnd); return; }
  if (st && rnd() < 0.5) { moveTo(s, st.id); atStation(s, rnd); }
}

// ───── the protagonist's way of play: what the bot does while the hero's story waits on a meter
const tradeDest = new WeakMap<GameState, string>();
const localStations = STATIONS.filter((x) => regionOf(SYSTEM_OF[x]) === 'local');
/** Sell what pays, then fill the hold with the good that sells best at a station the ship can reach. */
function botTrade(s: GameState, rnd: () => number): void {
  const here = s.body!;
  // at the planned market everything goes, whatever it fetches; elsewhere only what pays
  const arrived = tradeDest.get(s) === here;
  for (const g of GOOD_ORDER) if (s.cargo[g] > 0 && g !== 'relic' && sellPrice(s, here, g) !== undefined && (arrived || (sellPrice(s, here, g) ?? 0) > (s.basis[g] ?? 0))) trade(s, here, g, -s.cargo[g]);
  if (arrived) tradeDest.delete(s);
  if (Object.values(s.cargo).some((n) => n > 0) && tradeDest.has(s)) return;
  let best: { g: GoodId; to: string; m: number } | undefined;
  for (const g of GOOD_ORDER) {
    if (!forSale(here, g) || GOODS_PERISH.has(g)) continue;
    const p = price(s, here, g);
    if (p === undefined) continue;
    for (const to of localStations) {
      if (to === here) continue;
      const sys = SYSTEM_OF[to];
      if (sys !== s.system && !route(s, sys)) continue;
      const sp = sellPrice(s, to, g);
      if (sp === undefined) continue;
      const m = (sp - p) / (1 + lightYears(s.system, sys) / 8);
      if (!best || m > best.m) best = { g, to, m };
    }
  }
  if (!best || best.m <= 2) return;
  const n = Math.min(cargoFree(s) - 2, Math.floor((s.res.credits - 120) / (price(s, here, best.g) ?? 1e9)));
  if (n < 2) return;
  trade(s, here, best.g, n);
  tradeDest.set(s, best.to);
  void rnd;
}
const GOODS_PERISH = new Set<GoodId>(['produce']);

/**
 * When the hero's next step waits on a meter, play the hero's way: true when a step of play happened here,
 * a system id to sail for, or undefined.
 */
function styleWork(s: GameState, rnd: () => number): true | string | undefined {
  const nn = nextNeeds(s);
  const sys = SYSTEM_BY_ID[s.system];
  const stationHere = sys.bodies.find((b) => b.station);
  const want = new Set<MeterId>(nn && !nn.ok ? nn.rows.filter((r) => !r.ok).map((r) => r.id) : []);
  // a trader keeps trading on the way, a hauler keeps hauling
  const td = tradeDest.get(s);
  if (td && SYSTEM_OF[td] === s.system && s.body !== td) { moveTo(s, td); atStation(s, rnd); return true; }
  if (!want.size) return td && rnd() < 0.5 ? SYSTEM_OF[td] : undefined;
  const atSt = stationHere && s.body === stationHere.id;
  const nearestWhere = (ok: (sysId: string) => boolean) =>
    SYSTEMS.filter((x) => x.id !== s.system && regionOf(x.id) === 'local' && x.id !== 'trappist1' && ok(x.id) && route(s, x.id))
      .sort((a, b) => lightYears(s.system, a.id) - lightYears(s.system, b.id))[0]?.id;
  const hasStation = (id: string) => SYSTEM_BY_ID[id].bodies.some((b) => b.station);
  if (want.has('profit') || want.has('haul')) {
    if (stationHere && !atSt && (!td || td === stationHere.id)) { moveTo(s, stationHere.id); atStation(s, rnd); return true; }
    if (atSt) { botTrade(s, rnd); const d = tradeDest.get(s); if (d) return SYSTEM_OF[d]; }
    return td ? SYSTEM_OF[td] : nearestWhere(hasStation);
  }
  if (want.has('shifts')) {
    if (stationHere && jobsLeft(s, stationHere.id) > 0) {
      if (!atSt) moveTo(s, stationHere.id);
      while (jobsLeft(s, stationHere.id) > 0) oddJob(s, stationHere.id);
      atStation(s, rnd);
      return true;
    }
    return nearestWhere((id) => hasStation(id) && jobsLeft(s, SYSTEM_BY_ID[id].bodies.find((b) => b.station)!.id) > 0);
  }
  if (want.has('crew')) {
    if (atSt) for (const sc of tavernScenes(s)) play(s, sc, rnd);
    return nearestWhere((id) => { const st = SYSTEM_BY_ID[id].bodies.find((b) => b.station); return !!st && CREW_ORDER.some((c) => CREW[c].home === st.id && !hired(s, c)); });
  }
  if (want.has('skim')) {
    const sk = sys.bodies.find((b) => b.skim);
    if (sk && s.res.fuel <= caps(s).fuel - 8) { skim(s, sk.id, rnd); return true; }
    if (!sk) return nearestWhere((id) => SYSTEM_BY_ID[id].bodies.some((b) => b.skim));
  }
  if (want.has('surveys') || want.has('data')) {
    const un = sys.bodies.find((b) => !b.station && !s.surveyed.includes(b.id));
    if (un && want.has('surveys')) { survey(s, un.id); for (const sc of surveyScenes(s, un.id)) play(s, sc, rnd); return true; }
    if (want.has('data') && s.dataUnsold > 0 && !want.has('surveys')) return nearestWhere((id) => SYSTEM_BY_ID[id].bodies.some((b) => b.station?.services.includes('academy')));
    return nearestWhere((id) => SYSTEM_BY_ID[id].bodies.some((b) => !b.station && !s.surveyed.includes(b.id)));
  }
  if (want.has('visited')) return nearestWhere((id) => !s.visited.includes(id));
  if (want.has('contracts') || want.has('allies') || want.has('wins')) {
    if (stationHere && !atSt && stationHere.station!.services.includes('contracts') && s.contracts.length < 4) { moveTo(s, stationHere.id); atStation(s, rnd); return true; }
    if (atSt && stationHere!.station!.services.includes('contracts'))
      for (const c of contractBoard(s, stationHere!.id))
        if (s.contracts.length < 5 && (want.has('wins') ? c.kind === 'bounty' || c.kind === 'escort' : c.kind !== 'survey' || want.has('allies'))) acceptContract(s, stationHere!.id, c.id);
    const c = s.contracts[0];
    if (c) return c.to ? SYSTEM_OF[c.to] : c.system ?? (c.body ? SYSTEM_OF[c.body] : undefined);
    return nearestWhere((id) => hasStation(id) && id !== s.system);
  }
  if (want.has('ly')) {
    const far = SYSTEMS.filter((x) => x.id !== s.system && regionOf(x.id) === 'local' && x.id !== 'trappist1' && jumpCost(s, x.id).ly <= jumpRange(s))
      .sort((a, b) => lightYears(s.system, b.id) - lightYears(s.system, a.id));
    return far[Math.floor(rnd() * Math.min(4, far.length))]?.id;
  }
  return undefined;
}

const RUNS = Number(process.env.RUNS ?? 2000);
const heroRuns: Record<string, [number, number, number, number]> = {}; // runs, arc done, chapter done, NPC protagonists met
const heroEnds: Record<string, number> = {};
const heroDays: Record<string, { n: number; days: number; m: Record<string, number> }> = {};
/** The protagonist's next story stop as [system, station body or ''] */
function heroStop(s: GameState): [string, string] | undefined {
  const nx = heroProgress(s).next;
  if (!nx || s.hero === 'voyager') return undefined;
  // the story waits until the captain has played their way enough
  if (nextNeeds(s)?.ok === false) return undefined;
  return BODY_BY_ID[nx.where] ? [SYSTEM_OF[nx.where], nx.where] : [nx.where, ''];
}
declare const process: { env: Record<string, string | undefined> };
let finished = 0, opened = 0, totalDays = 0, rescues = 0, maxDays = 0;
const stuckAt: Record<string, number> = {};
for (let run = 0; run < RUNS; run++) {
  nestEgg = 0;
  const rnd = rng(run * 7 + 3);
  const pool = process.env.HEROES ? HERO_ORDER.filter((h) => process.env.HEROES!.split(',').includes(h)) : HERO_ORDER;
  const hero = pool[run % pool.length];
  const s = newGame(hero);
  let doneDay = 0;
  atStation(s, rnd);
  for (let step = 0; step < 1500 && !(s.chapterEnded && heroProgress(s).done); step++) {
    if (!doneDay && heroProgress(s).done) doneDay = s.day;
    for (const cid of s.crew) { const t = crewTalk(s, cid); if (t && rnd() < 0.5) play(s, t, rnd); }
    const sys = SYSTEM_BY_ID[s.system];
    // story target this system?
    const stop = STORY_STOPS.find(([sy, b]) => sy === s.system && b && !s.scenesDone.some((d) => ALL_SCENES.find((x) => x.id === d)?.at === b) && (BODY_BY_ID[b].station || !s.surveyed.includes(b)));
    if (stop) {
      const b = stop[1];
      if (BODY_BY_ID[b].station) { moveTo(s, b); atStation(s, rnd); }
      else { survey(s, b); for (const sc of surveyScenes(s, b)) play(s, sc, rnd); }
      // mark so the bot doesn't loop on it
      if (!BODY_BY_ID[b].station) continue;
    }
    const hs = heroStop(s);
    if (hs && hs[0] === s.system && hs[1] && s.body !== hs[1]) { moveTo(s, hs[1]); atStation(s, rnd); continue; }
    const aim = styleWork(s, rnd);
    if (aim === true) continue;
    const delivery = s.contracts.find((c) => c.to && SYSTEM_OF[c.to] === s.system);
    if (delivery && s.body !== delivery.to) { moveTo(s, delivery.to!); atStation(s, rnd); continue; }
    const lowFuel = s.res.fuel < 20;
    const lowFood = s.res.food < 30;
    const stationHere = sys.bodies.find((b) => b.station);
    if (stationHere && (lowFood || lowFuel || s.res.hull < caps(s).hull * 0.6 || rnd() < 0.15) && s.body !== stationHere.id) {
      moveTo(s, stationHere.id); atStation(s, rnd); continue;
    }
    if (stationHere && s.body === stationHere.id && (lowFood || lowFuel)) { atStation(s, rnd); }
    const skimBody = sys.bodies.find((b) => b.skim);
    if (lowFuel && skimBody && !stationHere) { skim(s, skimBody.id, rnd); continue; }
    const unsurveyed = sys.bodies.find((b) => !b.station && !s.surveyed.includes(b.id));
    if (unsurveyed && !lowFood && rnd() < 0.7) { survey(s, unsurveyed.id); for (const sc of surveyScenes(s, unsurveyed.id)) play(s, sc, rnd); continue; }
    if (isStranded(s)) { rescue(s); rescues++; atStation(s, rnd); continue; }
    // where next?
    let target: string | undefined;
    if (lowFood || lowFuel) {
      const stations = SYSTEMS.filter((x) => x.bodies.some((b) => b.station)).map((x) => x.id);
      target = stations.map((id) => ({ id, hop: route(s, id), d: lightYears(s.system, id) })).filter((x) => x.hop || x.id === s.system).sort((a, b) => a.d - b.d)[0]?.id;
    }
    if (!target) {
      const pending = STORY_STOPS.filter(([sy, b]) => {
        if (sy === 'trappist1') return s.up.drive >= 4;
        if (sy === 'ross154') return !s.scenesDone.includes('fleet_wreck');
        if (sy === 'epsind' && s.flags.includes('beacon_seen') && !s.flags.includes('key_path')) return true;
        if (sy === 'yzceti' && s.flags.includes('song_heard') && !s.flags.includes('key_song') && s.crew.includes('noa')) return true;
        if (sy === 'kapteyn' && s.flags.includes('archive_seen') && !s.flags.includes('key_grammar') && s.crew.includes('elias')) return true;
        return !s.scenesDone.some((d) => ALL_SCENES.find((x) => x.id === d)?.at === b) && !(b && !BODY_BY_ID[b].station && s.surveyed.includes(b));
      }).map(([sy]) => sy).filter((sy) => sy !== s.system);
      if (s.chapterEnded) pending.length = 0;
      const hsys = hs && hs[0] !== s.system ? hs[0] : undefined;
      if (hsys && rnd() < 0.5) pending.unshift(hsys);
      const reachableStop = rnd() < 0.7 ? pending.find((sy) => route(s, sy)) : undefined;
      const dc = s.contracts.find((c) => c.to || c.system);
      const dest = dc ? (dc.to ? SYSTEM_OF[dc.to] : dc.system!) : undefined;
      if (typeof aim === 'string' && rnd() < 0.6) target = aim;
      else if (reachableStop) target = reachableStop;
      else if (dest && route(s, dest)) target = dest;
      else {
        const opts = SYSTEMS.filter((x) => x.id !== s.system && jumpCost(s, x.id).ly <= jumpRange(s)).map((x) => x.id);
        target = opts[Math.floor(rnd() * opts.length)];
      }
    }
    if (!target || target === s.system) {
      if (stationHere) { moveTo(s, stationHere.id); atStation(s, rnd); }
      continue;
    }
    const hop = route(s, target) ?? target;
    const c = jumpCost(s, hop);
    if (c.ly > jumpRange(s) || s.res.fuel < c.fuel) {
      if (skimBody) { skim(s, skimBody.id, rnd); continue; }
      if (stationHere) { moveTo(s, stationHere.id); atStation(s, rnd); continue; }
      rescue(s); rescues++; atStation(s, rnd); continue;
    }
    sail(s, hop, rnd);
    if (s.res.hull <= 0) { rescue(s); rescues++; atStation(s, rnd); }
  }
  if (heroProgress(s).done) {
    const hd = (heroDays[hero] ??= { n: 0, days: 0, m: {} });
    hd.n++; hd.days += doneDay || s.day;
    for (const m of STYLES[hero].meters) hd.m[m] = (hd.m[m] ?? 0) + meter(s, m);
  }
  const hr = (heroRuns[hero] ??= [0, 0, 0, 0]);
  hr[0]++;
  if (heroProgress(s).done) { hr[1]++; if (new Set(s.heroPaid).size !== heroProgress(s).steps.length || s.heroPaid.length !== heroProgress(s).steps.length) err(`run ${run}: hero steps paid ${s.heroPaid}`); }
  if (s.chapterEnded) hr[2]++;
  hr[3] += HERO_ORDER.filter((o) => s.flags.includes(`met_${o}`)).length;
  const he = heroEnding(s);
  if (he) heroEnds[he.id] = (heroEnds[he.id] ?? 0) + 1;
  if (s.chapterEnded) {
    finished++; totalDays += s.day; maxDays = Math.max(maxDays, s.day);
    if (s.flags.includes('echo_open')) opened++;
    const nl = loreKnown(s).length;
    loreSum += nl; loreMin = Math.min(loreMin, nl);
    for (const f of Object.keys(loreQuest)) if (s.flags.includes(f)) loreQuest[f]++;
    if (run % 10 === 0) sailGalaxy(s, rnd);
    if (s.crew.length > berths(s)) err(`run ${run}: ${s.crew.length} aboard but ${berths(s)} berths`);
    if (perk(s, 'fuel') > 0.45) err(`run ${run}: fuel perk over cap`);
  } else {
    if (process.env.DEBUG) console.log('stuck', hero, run, s.system, s.body, s.day, JSON.stringify(s.res), s.crew.length, JSON.stringify(s.up), JSON.stringify(s.faults), s.contracts.length, nextNeeds(s)?.rows, heroProgress(s).next?.goal);
    const k = `drive${s.up.drive} bp=${s.flags.includes('resonance_blueprint')} cr=${Math.round(s.res.credits / 500) * 500}`;
    stuckAt[k] = (stuckAt[k] ?? 0) + 1;
  }
}

console.log(`content: ${ALL_SCENES.length} scenes, ${SYSTEMS.length} stars, ${Object.keys(BODY_BY_ID).length} bodies`);
console.log(`battles: ${battles} fought, ${Math.round((battleWins / Math.max(1, battles)) * 100)}% won by the bot's AI · ${Object.entries(perBattle).map(([k, [n, w]]) => `${k} ${Math.round((w / n) * 100)}%/${n}`).join(', ')}`);
console.log(`fleet battles: ${fleetBattles} fought, ${Math.round((fleetWins / Math.max(1, fleetBattles)) * 100)}% won, ${escortsLost} escorts lost · ${Object.entries(perFleet).sort().map(([k, [n, w]]) => `${k} ${Math.round((w / n) * 100)}%/${n}`).join(', ')}`);
console.log(`bot: ${finished}/${RUNS} runs finished chapter 1 (${opened} best ending), avg ${Math.round(totalDays / Math.max(1, finished))} days (max ${maxDays}), ${rescues} rescues`);
if (Object.keys(stuckAt).length) console.log('unfinished:', stuckAt);
console.log(`shipmates: ${recruits} recruited across all runs`);
console.log(`protagonists: ${Object.entries(heroRuns).map(([h, [n, a, c, m]]) => `${h} arc ${a}/${n} chapter ${c}/${n} met ${(m / n).toFixed(1)}`).join(' · ')}`);
console.log(`ways of play (avg at the end): ${Object.entries(heroDays).map(([h, d]) => `${h} day ${Math.round(d.days / d.n)} ${Object.entries(d.m).map(([m, v]) => `${m} ${Math.round(v / d.n)}`).join(' ')}`).join(' · ')}`);
console.log(`hero endings: ${Object.entries(heroEnds).sort().map(([k, v]) => `${k} ${v}`).join(', ')}`);
for (const [h, [n, a]] of Object.entries(heroRuns)) if (a < n * 0.9) err(`only ${a}/${n} ${h} runs finished their own story`);
console.log(`lore: ${LORE.length} codex entries, avg ${(loreSum / Math.max(1, finished)).toFixed(1)} known at the end of chapter 1 (min ${loreMin}) · quests done by then: ${Object.entries(loreQuest).map(([f, n]) => `${f} ${n}`).join(', ')}`);
console.log(`galaxy: ${galaxyHeart}/${galaxyRuns} runs reached the heart of the galaxy (avg ${Math.round(galaxyDays / Math.max(1, galaxyHeart))} more days), ${deepJumps} deep jumps, ${deepEvents} deep-space events`);
if (Object.keys(galaxyStuck).length) console.log('galaxy unfinished:', galaxyStuck);
if (galaxyHeart < galaxyRuns * 0.9) err(`only ${galaxyHeart}/${galaxyRuns} galaxy runs reached Sagittarius A*`);
// dock work never becomes a living: a captain who stays in port runs out of it, and a broke one can still earn the fare out
for (const hero of HERO_ORDER) for (const st of STATIONS) {
  const s = newGame(hero);
  s.system = SYSTEM_OF[st]; s.body = st; s.lastStation = st;
  s.res.credits = 500;
  let earned = 0;
  for (let day = 0; day < 100; day++) {
    const before = s.res.credits;
    if (jobsLeft(s, st) > 0 || errandOpen(s, st)) oddJob(s, st);
    earned += Math.max(0, s.res.credits - before);
    s.day++;
  }
  if (earned > 500) err(`${hero} earns ${earned} by staying at ${st}`);
  s.res.credits = 0; s.dataUnsold = 0;
  for (const g of GOOD_ORDER) s.cargo[g] = 0;
  for (let k = 0; k < 5 && errandOpen(s, st); k++) oddJob(s, st);
  if (s.res.credits < supplyPrice(st, 'fuel') * 10) err(`${hero} is stuck broke at ${st} with ${s.res.credits}`);
}
console.log(`hardships: ${mishaps.hazards} hazards and ${mishaps.troubles} contract troubles on ${mishaps.jumps} jumps, ${Math.round((mishaps.won / Math.max(1, mishaps.tried)) * 100)}% of ${mishaps.tried} risky tries worked, ${mishaps.faults} breakdowns, ${mishaps.spoiled} contracts paid less, ${mishaps.wrecked} wrecks`);
{
  // every hazard can strike somewhere: ordinary jumps, deep jumps, and the jump into the core
  const rnd = rng(77);
  const s = newGame();
  s.up.deep = 3; s.tally.ly = 1;
  const met = new Set<string>();
  for (let i = 0; i < 3000; i++) { const h = pickHazard(s, ['alphacen', 'crab', 'sgrb2'][i % 3], rnd); if (h) met.add(h.id); }
  for (const sc of HAZARDS) if (!met.has(sc.id)) err(`${sc.id}: can never happen`);
}
for (const sc of [...HAZARDS, ...TROUBLES]) {
  if (!eventLook(sc.id)) err(`${sc.id}: no event art`);
  // a captain with an empty hold and purse always has a way on
  for (const [nid, n] of Object.entries(sc.nodes)) if (n.choices && !n.choices.some((c) => !c.cond)) err(`${sc.id}.${nid}: every choice has a condition`);
}
// every catch strikes once at the destination, can cost pay, and leaves the contract settled either way
for (const t of Object.keys(TRAITS) as TraitId[]) {
  const scene = TROUBLES.find((sc) => sc.at === t);
  if (!scene) { err(`catch ${t} has no scene`); continue; }
  let cut = 0;
  for (let i = 0; i < 60; i++) {
    const rnd = rng(i * 31 + 5);
    rnd(); rnd(); // the first numbers of small seeds are alike
    const s = newGame();
    s.system = 'epseri';
    const kind = TRAITS[t].kind;
    s.contracts = [{ id: 'x', kind, title: t, from: 'luna', reward: 1000, deadline: 99, faction: 'earth', danger: TRAITS[t].danger, trait: t, ...(kind === 'bounty' ? { system: 'epseri' } : kind === 'survey' ? { body: SYSTEM_BY_ID.epseri.bodies[0].id } : { to: STATIONS.find((x) => SYSTEM_OF[x] === 'epseri')! }) }];
    const due = contractTroubles(s, rnd);
    if (due.length !== 1 || due[0].scene !== scene) { err(`catch ${t} does not strike at the destination`); break; }
    due[0].contract.struck = true;
    s.trouble = 'x';
    play(s, scene, rnd);
    delete s.trouble;
    if (contractTroubles(s, rnd).length) err(`catch ${t} strikes twice`);
    const left = s.contracts[0]?.intact ?? (s.contracts.length ? 100 : 0);
    if (left < 100) cut++;
  }
  if (!cut) err(`catch ${t} never costs any pay`);
}
// better pay means more trouble: on every board plain work stays cheap, and danger pays more on average
{
  const sum: Record<number, [number, number]> = { 1: [0, 0], 2: [0, 0], 3: [0, 0] };
  for (const st of STATIONS.filter((x) => regionOf(SYSTEM_OF[x]) === 'local')) for (let day = 1; day < 900; day += 30) {
    const s = newGame();
    s.day = day;
    for (const c of contractBoard(s, st)) {
      const d = dangerOf(c);
      sum[d][0]++; sum[d][1] += c.reward;
      if (d === 1 && c.reward > PLAIN_MAX) err(`${c.title}: pays ${c.reward} without any danger`);
      if (d === 3 && !c.trait) err(`${c.title}: dangerous without a catch`);
    }
  }
  const avg = [1, 2, 3].map((d) => Math.round(sum[d][1] / sum[d][0]));
  console.log(`contracts in the zone: plain ${sum[1][0]} (avg ${avg[0]}), risky ${sum[2][0]} (avg ${avg[1]}), dangerous ${sum[3][0]} (avg ${avg[2]})`);
  if (!(avg[0] < avg[1] && avg[1] < avg[2])) err(`pay does not grow with danger: ${avg}`);
  // sailing carefully halves the risk and takes longer
  const s = newGame();
  const p = jumpRisk(s, 'alphacen').p, days = jumpCost(s, 'alphacen').days;
  s.care = true;
  if (jumpRisk(s, 'alphacen').p >= p || jumpCost(s, 'alphacen').days <= days) err('careful sailing changes nothing');
}
// deep-space stations post contracts without errors
{
  const s = newGame();
  s.up.deep = 3;
  for (const st of STATIONS.filter((x) => regionOf(SYSTEM_OF[x]) !== 'local')) contractBoard(s, st);
}
// every errand from the special places can be finished: visit them all, dock where they send us, repeat
{
  const s = newGame();
  const one = () => 0;
  const at = (body: string) => { s.system = SYSTEM_OF[body]; s.body = body; if (!s.visited.includes(s.system)) s.visited.push(s.system); };
  for (let round = 0; round < 6; round++) {
    s.res.food = 80; s.res.credits = 2000; s.cargo.seeds = Math.max(1, s.cargo.seeds);
    if (round === 2) survey(s, 'lacaille_b');
    for (const p of PLACES) {
      if (!placesIn(s, SYSTEM_OF[p.body]).includes(p)) continue;
      at(p.body);
      visitPlace(s, p.id);
      for (let k = 0; k < 4; k++) { const sc = placeStory(s, p.id); if (!sc) break; play(s, sc, one); }
      const e = placeEvent(s, p.id, one);
      if (e) play(s, e, rng(round + 1));
    }
    for (const sc of ALL_SCENES.filter((x) => x.id.startsWith('pl_') && (x.trigger === 'dock' || x.trigger === 'arrive'))) {
      if (sc.trigger === 'dock') { at(sc.at!); for (const d of dockAutoScenes(s)) if (d.id === sc.id) play(s, d, one); }
      else { s.system = sc.at!; for (const d of arrivalScenes(s)) if (d.id === sc.id) play(s, d, one); }
    }
  }
  for (const l of PLACE_LEADS) if (check(s, l.cond)) err(`place errand never finished: ${l.text}`);
  for (const sc of ALL_SCENES.filter((x) => x.id.startsWith('pl_') && x.once !== false)) if (!s.scenesDone.includes(sc.id) && !['pl_proxima_2', 'pl_proxima_hello', 'pl_k186_2'].includes(sc.id)) err(`place scene ${sc.id} never played`);
  console.log(`places: ${PLACES.length} places, ${ALL_SCENES.filter((x) => x.trigger === 'visit').length} visit scenes, all errands finish`);
}
// 별지식: cards point at real places, every card can be heard, every quiz answered and every riddle solved
{
  const seen = new Set<string>();
  for (const c of SKY) {
    if (seen.has(c.id)) err(`sky card ${c.id} twice`);
    seen.add(c.id);
    if ('arrive' in c.on && !SYSTEM_BY_ID[c.on.arrive]) err(`sky card ${c.id}: no star ${c.on.arrive}`);
    if ('survey' in c.on && !BODY_BY_ID[c.on.survey]) err(`sky card ${c.id}: no body ${c.on.survey}`);
    const { on } = c;
    if ('kind' in on && !Object.values(BODY_BY_ID).some((b) => b.kind === on.kind)) err(`sky card ${c.id}: no body of kind ${on.kind}`);
    if (c.con && (!SKY_FIGURES[c.con] || !CON_NAME[c.con])) err(`sky card ${c.id}: no chart for ${c.con}`);
    if (c.con && 'arrive' in c.on && /자리$/.test(SYSTEM_BY_ID[c.on.arrive]?.constellation ?? '') && SYSTEM_BY_ID[c.on.arrive].constellation !== CON_NAME[c.con]) err(`sky card ${c.id}: ${c.con} but the star is in ${SYSTEM_BY_ID[c.on.arrive].constellation}`);
    if (new Set([c.quiz.a, ...c.quiz.wrong]).size !== 3) err(`sky card ${c.id}: quiz options repeat`);
    if (!c.text || !c.ask || !c.quiz.why) err(`sky card ${c.id}: empty text`);
  }
  for (const x of SYSTEMS) if (!SKY.some((c) => 'arrive' in c.on && c.on.arrive === x.id)) skyless.push(x.id);
  for (const t of TELLERS) if (!CREW[t.id]) err(`sky teller ${t.id} unknown`);
  const s = newGame();
  const hear = (c?: SkyCard) => { if (c) play(s, skyScene(s, c), rng(1)); return !!c; };
  const all = [...SKY_QUESTS];
  for (const q of all) for (const g of q.goals) if (g.visit ? !SYSTEM_BY_ID[g.visit] : !BODY_BY_ID[g.survey!]) err(`riddle ${q.id}: unknown goal`);
  s.up.deep = 1;
  let taken = 0;
  while (questOffers(s).length && !takeQuest(s, questOffers(s)[0])) taken++;
  if (taken !== 3) err(`took ${taken} riddles at once`);
  for (const x of SYSTEMS) {
    s.system = x.id;
    if (!s.visited.includes(x.id)) s.visited.push(x.id);
    hear(skyOfStar(s));
    for (const b of x.bodies) { if (!s.surveyed.includes(b.id)) s.surveyed.push(b.id); while (hear(skyOfBody(s, b.id))); }
    if (skyHere(s).length) err(`stories left unheard at ${x.id}`);
  }
  while (hear(skyWatch(s, 'skim')));
  while (hear(skyWatch(s, 'deep')));
  while (hear(skyWatch(s, 'jump')));
  for (const c of SKY) if (!skyHeard(s, c.id)) err(`sky card ${c.id} can never be heard`);
  skyNews(s);
  for (const q of all) {
    if (!questTaken(s, q) && takeQuest(s, q)) err(`riddle ${q.id} cannot be taken`);
    if (!solveQuest(s, q).length || solveQuest(s, q).length) err(`riddle ${q.id} should be solved exactly once`);
  }
  if (questLeads(s).length) err('solved riddles still in the goals');
  for (let i = 0; i < SKY.length * 3 && SKY.some((c) => !s.flags.includes(`sqz:${c.id}`)); i++) {
    s.day += QUIZ_EVERY;
    const q = portQuiz(s, 'mars');
    if (!q || !answerQuiz(s, 'mars', q.card, q.card.quiz.a).ok) err('port quiz cannot be answered');
    if (portQuiz(s, 'mars')) err('port quiz comes back at once');
  }
  if (SKY.some((c) => !s.flags.includes(`sqz:${c.id}`))) err('some quiz is never asked');
  console.log(`별지식: ${SKY.length} stories, ${Object.keys(SKY_FIGURES).length} constellations, ${all.length} riddles, all can be heard and solved${skyless.length ? ` · stars without a story: ${skyless.join(' ')}` : ''}`);
}
if (finished < RUNS * 0.9) err(`only ${finished}/${RUNS} bot runs finished`);
if (!opened) err('no bot run reached the best ending');

if (errors.length) {
  console.error(errors.join('\n'));
  throw new Error(`${errors.length} validation error(s)`);
}
console.log('OK');
