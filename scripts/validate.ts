// Content checks + a bot that plays the chapter many times.
// Run: npm run check
import { CREW } from '../src/data/crew';
import { DISCOVERIES, SYSTEMS, SYSTEM_BY_ID, CAPS, PRICES } from '../src/data/world';
import {
  ALL_SCENES, apply, arrivalScenes, arrive, canTravel, check, crewTalk, isStranded, markDone, newGame,
  oddJob, pickTravelEvent, portScenes, rescue,
} from '../src/state';
import type { Effect, GameState, Scene } from '../src/types';

const errors: string[] = [];
const err = (m: string) => errors.push(m);

// ───── static checks
const ids = new Set<string>();
for (const sc of ALL_SCENES) {
  if (ids.has(sc.id)) err(`duplicate scene id ${sc.id}`);
  ids.add(sc.id);
  if (!sc.nodes[sc.start]) err(`${sc.id}: start node ${sc.start} missing`);
  if (sc.at && !SYSTEM_BY_ID[sc.at]) err(`${sc.id}: unknown system ${sc.at}`);
  const checkEffect = (where: string, e?: Effect) => {
    if (!e) return;
    for (const r of e.reveal ?? []) if (!SYSTEM_BY_ID[r]) err(`${where}: reveal unknown ${r}`);
    if (e.discover && !DISCOVERIES[e.discover]) err(`${where}: unknown discovery ${e.discover}`);
    for (const c of Object.keys(e.affinity ?? {})) if (!(c in CREW)) err(`${where}: unknown crew ${c}`);
  };
  for (const [nid, n] of Object.entries(sc.nodes)) {
    const where = `${sc.id}.${nid}`;
    if (n.next && !sc.nodes[n.next]) err(`${where}: next ${n.next} missing`);
    if (n.elseNext && !sc.nodes[n.elseNext]) err(`${where}: elseNext ${n.elseNext} missing`);
    if (n.speaker && n.speaker.length < 9 && /^[a-z]+$/.test(n.speaker) && !(n.speaker in CREW)) err(`${where}: unknown speaker ${n.speaker}`);
    checkEffect(where, n.effect);
    for (const ch of n.choices ?? []) {
      if (ch.next && !sc.nodes[ch.next]) err(`${where}: choice next ${ch.next} missing`);
      checkEffect(where, ch.effect);
    }
  }
}
for (const s of SYSTEMS) for (const l of s.links) {
  if (!SYSTEM_BY_ID[l]) err(`${s.id}: link to unknown ${l}`);
  else if (!SYSTEM_BY_ID[l].links.includes(s.id)) err(`${s.id} -> ${l} is one-way`);
}

// ───── bot playthroughs
function rng(seed: number) {
  return () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
}

function play(s: GameState, sc: Scene, rnd: () => number) {
  markDone(s, sc);
  let id: string | undefined = sc.start;
  for (let guard = 0; id && guard < 60; guard++) {
    const n: Scene['nodes'][string] | undefined = sc.nodes[id];
    if (!n) break;
    if (n.cond && !check(s, n.cond)) { id = n.elseNext ?? n.next; continue; }
    apply(s, n.effect);
    const open = (n.choices ?? []).filter((c) => check(s, c.cond));
    if (!open.length) { id = n.next; continue; }
    const ch = open[Math.floor(rnd() * open.length)];
    apply(s, ch.effect);
    id = ch.next;
  }
}

function resupply(s: GameState) {
  // sell relics, report discoveries, then buy fuel/food and repair
  const fuel = Math.min(CAPS.fuel - s.res.fuel, Math.floor(s.res.credits / PRICES.fuel));
  s.res.fuel += fuel; s.res.credits -= fuel * PRICES.fuel;
  const food = Math.min(CAPS.food - s.res.food, Math.floor(s.res.credits / PRICES.food));
  s.res.food += food; s.res.credits -= food * PRICES.food;
  const hull = Math.min(CAPS.hull - s.res.hull, Math.floor(s.res.credits / PRICES.repair));
  s.res.hull += hull; s.res.credits -= hull * PRICES.repair;
}

const RUNS = 3000;
let finished = 0, open = 0, totalDays = 0, rescues = 0;
for (let run = 0; run < RUNS; run++) {
  const rnd = rng(run + 1);
  const s = newGame();
  for (const sc of arrivalScenes(s)) play(s, sc, rnd);
  for (let step = 0; step < 400 && !s.chapterEnded; step++) {
    const here = SYSTEM_BY_ID[s.location];
    if (here.kind === 'port') {
      if (['ares', 'lastlight'].includes(here.id)) {
        for (const d of s.discoveries) if (!s.reported.includes(d)) { s.reported.push(d); s.res.credits += DISCOVERIES[d].value; }
      }
      for (const sc of portScenes(s)) if (rnd() < 0.7) play(s, sc, rnd);
      while (s.res.credits < 400 && s.day < 3000) oddJob(s);
      resupply(s);
    }
    for (const c of s.crew) { const t = crewTalk(s, c); if (t && rnd() < 0.6) play(s, t, rnd); }
    if (isStranded(s)) { rescue(s); rescues++; continue; }
    const options = here.links.filter((l) => canTravel(s, l).ok);
    if (!options.length) { rescue(s); rescues++; continue; }
    // head for the nearest unvisited system most of the time, otherwise wander
    const firstHop = (): string | undefined => {
      const prev = new Map<string, string>([[s.location, '']]);
      const q = [s.location];
      while (q.length) {
        const cur = q.shift()!;
        if (!s.visited.includes(cur)) {
          let hop = cur;
          while (prev.get(hop) !== s.location) hop = prev.get(hop)!;
          return hop;
        }
        for (const n of SYSTEM_BY_ID[cur].links) {
          const sys = SYSTEM_BY_ID[n];
          if (prev.has(n) || !s.revealed.includes(n) || (sys.enter && !check(s, sys.enter.cond))) continue;
          prev.set(n, cur);
          q.push(n);
        }
      }
      return undefined;
    };
    // low on supplies: go back to the nearest port like a careful captain would
    const low = s.res.fuel < 16 || s.res.food < 20;
    const portHop = (): string | undefined => {
      const prev = new Map<string, string>([[s.location, '']]);
      const q = [s.location];
      while (q.length) {
        const cur = q.shift()!;
        if (cur !== s.location && SYSTEM_BY_ID[cur].kind === 'port') {
          let hop = cur;
          while (prev.get(hop) !== s.location) hop = prev.get(hop)!;
          return hop;
        }
        for (const n of SYSTEM_BY_ID[cur].links) {
          const sys = SYSTEM_BY_ID[n];
          if (prev.has(n) || !s.revealed.includes(n) || (sys.enter && !check(s, sys.enter.cond))) continue;
          prev.set(n, cur);
          q.push(n);
        }
      }
      return undefined;
    };
    const hop = low && here.kind !== 'port' ? portHop() : firstHop();
    const to = hop && options.includes(hop) && rnd() < 0.75 ? hop : options[Math.floor(rnd() * options.length)];
    const ev = pickTravelEvent(s, to, rnd);
    arrive(s, to);
    if (ev) play(s, ev, rnd);
    if (s.res.hull <= 0) { rescue(s); rescues++; continue; }
    for (const sc of arrivalScenes(s)) play(s, sc, rnd);
    if (s.res.hull <= 0) { rescue(s); rescues++; }
  }
  if (s.chapterEnded) { finished++; totalDays += s.day; if (s.flags.includes('echo_open')) open++; }
}

console.log(`content: ${ALL_SCENES.length} scenes, ${SYSTEMS.length} systems`);
console.log(`bot: ${finished}/${RUNS} random runs reached the ending (${open} opened the gate), avg ${Math.round(totalDays / Math.max(1, finished))} days, ${rescues} rescues`);
if (finished < RUNS * 0.9) err(`only ${finished}/${RUNS} bot runs finished the chapter`);
if (open === 0) err('no bot run reached the best ending');

if (errors.length) {
  console.error(errors.join('\n'));
  throw new Error(`${errors.length} validation error(s)`);
}
console.log('OK');
