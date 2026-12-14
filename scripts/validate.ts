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
  skim, survey, surveyScenes, swapCrew, tavernScenes, upgradeBlock, upgradePrice, trade,
} from '../src/state';
import type { Cond, Effect, GameState, Scene, UpgradeId } from '../src/types';
import { CLASSES } from '../src/battle/units';
import { portrait } from '../src/art/portraits';
import { PRICES } from '../src/data/economy';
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
import { heroEnding, heroProgress } from '../src/state';
import { EVENT_ART_IDS, eventLook } from '../src/art/eventart';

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
      if (ch.lose && !sc.nodes[ch.lose]) err(`${where}: lose ${ch.lose} missing`);
      ce(where, ch.effect);
    }
  }
}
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
    apply(s, ch.effect);
    id = ch.battle && !fight(s, ch.battle, rnd) ? ch.lose : ch.fleet && !fleetFight(s, ch.fleet, rnd) ? ch.lose ?? ch.next : ch.next;
  }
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
  while ((s.res.credits < 300 || (saving && s.res.credits < (upgradePrice(s, 'drive') ?? 0) + 400)) && s.day < 5000) oddJob(s);
  for (const g of ['relic', 'he3', 'electronics'] as const) {
    if (s.cargo[g] > 0 && sellPrice(s, body.id, g) !== undefined) trade(s, body.id, g, -s.cargo[g]);
  }
  if (st.services.includes('contracts')) {
    for (const c of contractBoard(s, body.id)) if (s.contracts.length < 3 && c.kind !== 'survey' && rnd() < 0.8) acceptContract(s, body.id, c.id);
  }
  if (st.services.includes('shipyard')) {
    for (const u of UP_ORDER) {
      const p = upgradePrice(s, u);
      if (p !== undefined && !upgradeBlock(s, body.id, u) && s.res.credits - p > 350) buyUpgrade(s, body.id, u);
    }
    for (const e of s.fleet) if (s.res.credits > 600) repairEscort(s, e.id);
    if (s.fleet.length < maxEscorts(s)) {
      const cls = [...ESCORTS].reverse().find((c) => !escortBlock(s, body.id, c) && s.res.credits > HULLS[c].price! + 500);
      if (cls) buyEscort(s, body.id, cls);
    }
  }
  const c = caps(s);
  const f = Math.min(c.fuel - s.res.fuel, Math.floor(s.res.credits / PRICES.fuel)); s.res.fuel += f; s.res.credits -= f * PRICES.fuel;
  const fd = Math.min(c.food - s.res.food, Math.floor(s.res.credits / PRICES.food)); s.res.food += fd; s.res.credits -= fd * PRICES.food;
  const h = Math.min(c.hull - s.res.hull, Math.floor(s.res.credits / PRICES.repair)); s.res.hull += h; s.res.credits -= h * PRICES.repair;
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
function sailGalaxy(s: GameState, rnd: () => number): void {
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
    let goalSys: string | undefined, goalBody: string | undefined;
    if (need) {
      const id: UpgradeId = need === -1 ? 'tank' : 'deep';
      const st = nearestStation(s, (x) => !upgradeBlock(s, x, id));
      if (st) {
        if (s.body === st) {
          // a broke captain leaves most of the crew ashore (no wages) while they work the docks
          const ashore = s.crew.length > 4 && s.res.credits < (upgradePrice(s, id) ?? 0) + 600 ? s.crew.slice(4) : [];
          for (const c of ashore) swapCrew(s, undefined, c);
          // escorts draw wages too: a broke captain sells them first
          if (ashore.length) for (const e of [...s.fleet]) sellEscort(s, e.id);
          while (s.res.credits < (upgradePrice(s, id) ?? 0) + 600 && s.day < 30000) oddJob(s);
          for (const c of ashore) swapCrew(s, c);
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

function travel(s: GameState, hop: string, rnd: () => number): void {
  const deep = jumpCost(s, hop).deep;
  const ev = pickTravelEvent(s, rnd, hop);
  if (deep) deepJumps++;
  if (ev && ev.cond?.deep) deepEvents++;
  jump(s, hop, rnd);
  if (ev) play(s, ev, rnd);
  for (const sc of arrivalScenes(s)) play(s, sc, rnd);
  const st = SYSTEM_BY_ID[s.system].bodies.find((b) => b.station);
  if (st && rnd() < 0.5) { moveTo(s, st.id); atStation(s, rnd); }
}

const RUNS = Number(process.env.RUNS ?? 2000);
const heroRuns: Record<string, [number, number, number, number]> = {}; // runs, arc done, chapter done, NPC protagonists met
const heroEnds: Record<string, number> = {};
/** The protagonist's next story stop as [system, station body or ''] */
function heroStop(s: GameState): [string, string] | undefined {
  const nx = heroProgress(s).next;
  if (!nx || s.hero === 'voyager') return undefined;
  return BODY_BY_ID[nx.where] ? [SYSTEM_OF[nx.where], nx.where] : [nx.where, ''];
}
declare const process: { env: Record<string, string | undefined> };
let finished = 0, opened = 0, totalDays = 0, rescues = 0, maxDays = 0;
const stuckAt: Record<string, number> = {};
for (let run = 0; run < RUNS; run++) {
  const rnd = rng(run * 7 + 3);
  const hero = HERO_ORDER[run % HERO_ORDER.length];
  const s = newGame(hero);
  atStation(s, rnd);
  for (let step = 0; step < 900 && !(s.chapterEnded && heroProgress(s).done); step++) {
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
      if (reachableStop) target = reachableStop;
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
    const ev = pickTravelEvent(s, rnd, hop);
    jump(s, hop, rnd);
    if (ev) play(s, ev, rnd);
    for (const sc of arrivalScenes(s)) play(s, sc, rnd);
    const bounty = bountyHere(s);
    if (bounty && fight(s, 'bounty', rnd)) completeBounty(s, bounty);
    const convoy = convoyAmbush(s, rnd);
    if (convoy) { if (fleetFight(s, 'convoy_ambush', rnd)) convoy.ambushed = true; else convoyLost(s, convoy); }
    if (s.res.hull <= 0) { rescue(s); rescues++; atStation(s, rnd); }
  }
  const hr = (heroRuns[hero] ??= [0, 0, 0, 0]);
  hr[0]++;
  if (heroProgress(s).done) hr[1]++;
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
console.log(`hero endings: ${Object.entries(heroEnds).sort().map(([k, v]) => `${k} ${v}`).join(', ')}`);
for (const [h, [n, a]] of Object.entries(heroRuns)) if (a < n * 0.9) err(`only ${a}/${n} ${h} runs finished their own story`);
console.log(`lore: ${LORE.length} codex entries, avg ${(loreSum / Math.max(1, finished)).toFixed(1)} known at the end of chapter 1 (min ${loreMin}) · quests done by then: ${Object.entries(loreQuest).map(([f, n]) => `${f} ${n}`).join(', ')}`);
console.log(`galaxy: ${galaxyHeart}/${galaxyRuns} runs reached the heart of the galaxy (avg ${Math.round(galaxyDays / Math.max(1, galaxyHeart))} more days), ${deepJumps} deep jumps, ${deepEvents} deep-space events`);
if (Object.keys(galaxyStuck).length) console.log('galaxy unfinished:', galaxyStuck);
if (galaxyHeart < galaxyRuns * 0.9) err(`only ${galaxyHeart}/${galaxyRuns} galaxy runs reached Sagittarius A*`);
// deep-space stations post contracts without errors
{
  const s = newGame();
  s.up.deep = 3;
  for (const st of STATIONS.filter((x) => regionOf(SYSTEM_OF[x]) !== 'local')) contractBoard(s, st);
}
if (finished < RUNS * 0.9) err(`only ${finished}/${RUNS} bot runs finished`);
if (!opened) err('no bot run reached the best ending');

if (errors.length) {
  console.error(errors.join('\n'));
  throw new Error(`${errors.length} validation error(s)`);
}
console.log('OK');
