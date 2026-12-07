// Content checks + a bot that plays the open world many times.
// Run: npm run check
import { CREW } from '../src/data/crew';
import { DISCOVERIES, UPGRADES } from '../src/data/economy';
import { BODY_BY_ID, SYSTEMS, SYSTEM_BY_ID, SYSTEM_OF, lightYears } from '../src/data/stars';
import {
  ALL_SCENES, acceptContract, apply, arrivalScenes, buyUpgrade, caps, check, contractBoard, crewTalk, dockAutoScenes, dockNews,
  isStranded, oddJob, jump, jumpCost, jumpRange, markDone, moveTo, newGame, pickTravelEvent, rescue, sellData, sellPrice, skim, survey, surveyScenes, upgradeBlock, upgradePrice,
} from '../src/state';
import type { Effect, GameState, Scene, UpgradeId } from '../src/types';
import { PRICES } from '../src/data/economy';
import { BATTLES } from '../src/data/battles';
import { MAPS } from '../src/battle/maps';
import { autoBattle } from '../src/battle/engine';
import { settleBattle, startBattle } from '../src/battle/outcome';
import { bountyHere, completeBounty, convoyAmbush, convoyLost } from '../src/state';
import { FLEETS } from '../src/data/fleets';
import { autoFleet } from '../src/fleet/engine';
import { buyEscort, escortBlock, maxEscorts, repairEscort, settleFleet, startFleet } from '../src/fleet/outcome';
import { ESCORTS, HULLS } from '../src/fleet/ships';

const errors: string[] = [];
const err = (m: string) => errors.push(m);

// ───── static checks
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
  };
  for (const [nid, n] of Object.entries(sc.nodes)) {
    const where = `${sc.id}.${nid}`;
    if (n.next && !sc.nodes[n.next]) err(`${where}: next ${n.next} missing`);
    if (n.elseNext && !sc.nodes[n.elseNext]) err(`${where}: elseNext ${n.elseNext} missing`);
    if (n.speaker && /^[a-z]+$/.test(n.speaker) && !(n.speaker in CREW)) err(`${where}: unknown speaker ${n.speaker}`);
    ce(where, n.effect);
    for (const ch of n.choices ?? []) {
      if (ch.next && !sc.nodes[ch.next]) err(`${where}: choice next ${ch.next} missing`);
      if (ch.battle && !BATTLES[ch.battle]) err(`${where}: unknown battle ${ch.battle}`);
      if (ch.fleet && !FLEETS[ch.fleet]) err(`${where}: unknown fleet battle ${ch.fleet}`);
      if (ch.lose && !sc.nodes[ch.lose]) err(`${where}: lose ${ch.lose} missing`);
      ce(where, ch.effect);
    }
  }
}
for (const s of SYSTEMS) if (!s.bodies.length) err(`${s.id}: no bodies`);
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
const UP_ORDER: UpgradeId[] = ['drive', 'tank', 'cargo', 'sensor', 'arms', 'guns', 'drive', 'tank', 'hull', 'arms', 'guns', 'drive'];

function atStation(s: GameState, rnd: () => number) {
  const body = BODY_BY_ID[s.body!];
  const st = body.station!;
  for (const sc of dockAutoScenes(s)) play(s, sc, rnd);
  for (const sc of dockNews(s)) if (rnd() < 0.8) play(s, sc, rnd);
  if (st.services.includes('academy')) sellData(s);
  else if (s.res.credits < 300) sellData(s, true);
  const saving = s.flags.includes('resonance_blueprint') && s.up.drive < 4 && (st.shipyardTier ?? 0) >= 3;
  while ((s.res.credits < 300 || (saving && s.res.credits < (upgradePrice(s, 'drive') ?? 0) + 400)) && s.day < 5000) oddJob(s);
  for (const g of ['relic', 'he3', 'electronics'] as const) {
    const p = sellPrice(body.id, g, s.day);
    while (p && s.cargo[g] > 0) { s.res.credits += p; s.cargo[g]--; }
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

const RUNS = Number(process.env.RUNS ?? 2000);
declare const process: { env: Record<string, string | undefined> };
let finished = 0, opened = 0, totalDays = 0, rescues = 0, maxDays = 0;
const stuckAt: Record<string, number> = {};
for (let run = 0; run < RUNS; run++) {
  const rnd = rng(run * 7 + 3);
  const s = newGame();
  atStation(s, rnd);
  for (let step = 0; step < 900 && !s.chapterEnded; step++) {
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
    const ev = pickTravelEvent(s, rnd);
    jump(s, hop, rnd);
    if (ev) play(s, ev, rnd);
    for (const sc of arrivalScenes(s)) play(s, sc, rnd);
    const bounty = bountyHere(s);
    if (bounty && fight(s, 'bounty', rnd)) completeBounty(s, bounty);
    const convoy = convoyAmbush(s, rnd);
    if (convoy) { if (fleetFight(s, 'convoy_ambush', rnd)) convoy.ambushed = true; else convoyLost(s, convoy); }
    if (s.res.hull <= 0) { rescue(s); rescues++; atStation(s, rnd); }
  }
  if (s.chapterEnded) {
    finished++; totalDays += s.day; maxDays = Math.max(maxDays, s.day);
    if (s.flags.includes('echo_open')) opened++;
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
if (finished < RUNS * 0.9) err(`only ${finished}/${RUNS} bot runs finished`);
if (!opened) err('no bot run reached the best ending');

if (errors.length) {
  console.error(errors.join('\n'));
  throw new Error(`${errors.length} validation error(s)`);
}
console.log('OK');
