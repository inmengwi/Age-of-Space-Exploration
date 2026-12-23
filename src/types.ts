// Core data types. Story and world content live in src/data as plain data,
// so new stars, scenes and events can be added without touching the engine.

/** The four companions of chapter 1 ('seoyun', 'miro', 'elias', 'noa') and the shipmates met across the galaxy (data/mates). */
export type CrewId = string;
/** The six protagonists the player can pick (data/heroes). */
export type HeroId = 'voyager' | 'empire' | 'union' | 'android' | 'nomad' | 'freeport' | 'clan' | 'oracle' | 'exile';
export type FactionId = 'earth' | 'mars' | 'jupiter' | 'pirate' | 'deep' | 'nomad' | 'numa' | 'arsel' | 'silen';
export type ResourceId = 'credits' | 'fuel' | 'food' | 'hull';
export type GoodId =
  | 'water' | 'produce' | 'alloy' | 'medicine' | 'electronics' | 'he3' | 'relic'
  | 'regolith' | 'nitrogen' | 'perchlorate' | 'deuterium' | 'pgm' | 'seeds' | 'tholin' | 'nanodust' | 'proplyd' | 'organics' | 'pulsar' | 'carbon' | 'souvenir'
  | 'gravsteel' | 'tidesilk' | 'choirglass';
export type UpgradeId = 'drive' | 'deep' | 'tank' | 'cargo' | 'sensor' | 'hull' | 'quarters' | 'arms' | 'guns';
/** Breakdowns a voyage leaves on the ship until somebody mends them (data/hazards). */
export type FaultId = 'drive' | 'nav' | 'life' | 'sensor' | 'leak' | 'sick';
/** The catch of a dangerous contract (data/hazards). */
export type TraitId = 'fragile' | 'cold' | 'volatile' | 'sealed' | 'vip' | 'patient' | 'hunted' | 'storm' | 'debris' | 'mines' | 'limping';
/** A unit in tactical battles: the captain or a crew member. */
export type UnitKey = string; // 'captain' or a crew id
export type Economy = 'core' | 'mining' | 'agri' | 'research' | 'frontier';

/** A condition that must hold for a choice, scene or event to be available. */
export interface Cond {
  flag?: string;
  notFlag?: string;
  crew?: CrewId;
  notCrew?: CrewId;
  affinity?: { id: CrewId; min: number };
  min?: Partial<Record<ResourceId, number>>;
  system?: string; // ship is in this star system
  visited?: string; // star system visited at least once
  surveyed?: string; // body surveyed
  done?: string; // scene already played
  fame?: number; // fame at least
  upgrade?: { id: UpgradeId; min: number };
  cargo?: GoodId; // holding at least one
  hold?: number; // units of the captain's own cargo at least
  rep?: { id: FactionId; min?: number; max?: number };
  hired?: CrewId; // aboard or waiting ashore
  notHired?: CrewId;
  region?: string; // ship is in a star system of this region
  deep?: boolean; // travel events: only during (true) or outside (false) a deep-space jump
  hero?: HeroId; // the player is this protagonist
  notHero?: HeroId; // the player is any other protagonist
}

/** State changes applied when a choice is picked or a node is shown. */
export interface Effect {
  res?: Partial<Record<ResourceId, number>>;
  affinity?: Partial<Record<CrewId, number>>;
  rep?: Partial<Record<FactionId, number>>;
  set?: string[];
  unset?: string[];
  recruit?: CrewId;
  leave?: CrewId;
  discover?: string; // story discovery id for the codex
  cargo?: Partial<Record<GoodId, number>>;
  fame?: number;
  upgrade?: Partial<Record<UpgradeId, number>>; // raise level to at least this
  log?: string;
  /** Survey data worth this many credits at an academy. */
  data?: number;
  endChapter?: boolean;
  /** Days lost on the way (food, wages and deadlines run on). */
  days?: number;
  /** Something breaks (or falls ill) until mended. */
  fault?: FaultId;
  /** Units of the captain's own cargo lost, from the biggest pile. */
  spill?: number;
  /** Trust of everyone aboard. */
  morale?: number;
  /** Percent of the pay at stake: of the contract in trouble, else of every cargo contract aboard. */
  contract?: number;
}

/** Something that makes a risky choice likelier: a companion or talent (counted once), or a fitting (per level). */
export interface Help {
  perks?: PerkKind[];
  crew?: CrewId;
  upgrade?: UpgradeId;
  /** Points of percent. */
  add: number;
}

export interface Roll {
  /** Chance in percent before any help. */
  base: number;
  helps: Help[];
}

export interface Choice {
  text: string;
  cond?: Cond;
  lockedHint?: string; // shown greyed out with this hint when cond fails
  effect?: Effect;
  next?: string;
  /** Starts a tactical battle (id in data/battles). Continues at `next` on victory, `lose` on defeat. */
  battle?: string;
  /** Starts a fleet battle (id in data/fleets). Continues at `next` on victory, `lose` on defeat or retreat. */
  fleet?: string;
  lose?: string;
  /** A risky try: continues at `next` on success, `fail` otherwise. The odds are shown on the button. */
  roll?: Roll;
  fail?: string;
}

export interface SceneNode {
  speaker?: CrewId | string;
  cond?: Cond; // if false the node is skipped, play continues at elseNext (or next)
  elseNext?: string;
  text: string;
  effect?: Effect;
  choices?: Choice[];
  next?: string;
}

export interface Scene {
  id: string;
  title: string;
  /**
   * arrive: on arriving in star system `at`
   * dock: at station body `at` (priority >= 50 plays automatically, others are listed as news)
   * survey: when body `at` is surveyed
   * crew: crew conversation  ·  travel: random event during a jump
   * visit: on visiting the special place `at` (data/places): once scenes first, else a repeatable one at random
   * hazard: a hardship of the road during a jump (data/hazards)
   * contract: the trouble of a contract with the catch `at` (data/hazards)
   */
  trigger: 'arrive' | 'dock' | 'survey' | 'crew' | 'travel' | 'visit' | 'hazard' | 'contract';
  at?: string;
  crew?: CrewId;
  cond?: Cond;
  once?: boolean; // default true except travel, hazard and contract
  weight?: number;
  priority?: number;
  start: string;
  nodes: Record<string, SceneNode>;
  /** Meeting a shipmate who can join: listed in the station's tavern instead of the news. */
  recruit?: CrewId;
}

export type BodyKind = 'star' | 'rocky' | 'superearth' | 'gas' | 'ice' | 'dwarf' | 'moon' | 'belt' | 'whitedwarf' | 'browndwarf' | 'candidate'
  | 'giant' | 'nebula' | 'cluster' | 'neutron' | 'blackhole';

export interface Station {
  name: string;
  faction: FactionId;
  economy: Economy;
  services: ('market' | 'shipyard' | 'academy' | 'contracts')[];
  shipyardTier?: number; // highest upgrade level sold
  desc: string;
}

export interface Body {
  id: string;
  name: string;
  kind: BodyKind;
  /** Short, real astronomical facts shown once surveyed. */
  facts: string;
  /** What the crew records on the spot after surveying (flavour, fiction). */
  note: string;
  surveyDays: number;
  value: number; // data value in credits for a first survey
  skim?: 'gas' | 'ice'; // fuel can be harvested here
  station?: Station;
  au?: number; // orbit (or distance from the centre) for the system chart
}

/** A special place on a body that is not a station: ruins, camps, wrecks, hermits… Visiting takes hours and may
 *  play a story scene (someone to meet) or a small event (trigger 'visit' scenes). */
export interface Place {
  id: string;
  body: string;
  name: string;
  /** What kind of place it is, in a word or two (shown as a tag). */
  kind: string;
  icon: string;
  desc: string;
  /** Hours a visit takes (the ship moves to the body first if it is elsewhere). */
  hours: number;
  /** Hidden on the charts until this holds (a rumour, a survey…). */
  cond?: Cond;
  /** Lines shown when nothing happens on a visit. */
  quiet: string[];
  /** A people who have not learned to jump: watched from orbit, not visited (the Barnard treaty forbids landing). */
  observe?: { level: string };
}

export interface StarSystem {
  id: string;
  name: string;
  nameEn: string;
  ra: number; // right ascension, hours
  dec: number; // declination, degrees
  dist: number; // light years from Sol
  spectral: string;
  constellation: string;
  facts: string;
  bodies: Body[];
  flare?: boolean; // active flare star: hull risk on arrival
  region?: string; // RegionId in data/galaxy; the 41 ly zone when missing
  look?: 'star' | 'nebula' | 'cluster' | 'blackhole' | 'remnant'; // how the wide charts draw it
  lum?: number; // luminosity (Sun = 1) for the habitable zone
}

export type PerkKind =
  | 'range' | 'fuel' | 'skim' | 'survey' | 'story' | 'trade' | 'repair' | 'food' | 'surveyDays' | 'contract' | 'deep'
  | 'flare' | 'fame' | 'broker' | 'shipyard' | 'gear' | 'xp' | 'mend' | 'tank' | 'cargo' | 'gunnery' | 'evasion' | 'trust' | 'labor';

export interface Perk {
  kind: PerkKind;
  value: number;
  /** Only works once the companion trusts the captain this much. */
  minTrust?: number;
}

export interface CrewDef {
  id: CrewId;
  name: string;
  role: string;
  color: string;
  bio: string;
  portrait: string; // initial shown when no face is drawn
  perk: string; // the perks as the player reads them
  perks: Perk[];
  home?: string; // station body where they can be met (shipmates)
  quest?: string; // star system where their own story waits
  cmd?: string; // fleet battle command they give (fleet/ships CmdId)
  core?: boolean; // one of the four of chapter 1
}

export interface Discovery {
  id: string;
  name: string;
  desc: string;
}

export interface Contract {
  id: string;
  kind: 'cargo' | 'passenger' | 'survey' | 'bounty' | 'escort';
  title: string;
  from: string; // station body id
  to?: string; // destination station body id (cargo/passenger)
  body?: string; // body to survey
  system?: string; // bounty: star system of the hideout
  ambushed?: boolean; // escort: the convoy has already been attacked once
  units?: number;
  reward: number;
  deadline: number; // day
  faction: FactionId;
  /** 1 plain, 2 risky, 3 dangerous. Better pay always means more trouble. Missing on old saves (state.dangerOf). */
  danger?: 1 | 2 | 3;
  /** The catch of a dangerous contract. */
  trait?: TraitId;
  /** The catch has already struck (once per contract). */
  struck?: boolean;
  /** Percent of the pay still due after mishaps (100 when missing). */
  intact?: number;
}

export interface GameState {
  version: 2;
  /** The protagonist the player picked at the start. */
  hero: HeroId;
  /** The ship's name (data/ships). Saves from before own ships sail 여명호. */
  ship: string;
  day: number;
  system: string;
  body: string | null; // null = at the edge of the system
  lastStation: string; // station body id where a rescue tows the ship
  res: Record<ResourceId, number>;
  cargo: Record<GoodId, number>;
  up: Record<UpgradeId, number>;
  crew: CrewId[];
  affinity: Record<CrewId, number>;
  rep: Record<FactionId, number>;
  fame: number;
  flags: string[];
  visited: string[];
  surveyed: string[];
  scenesDone: string[];
  discoveries: string[];
  dataUnsold: number; // survey data value not yet sold to an academy
  contracts: Contract[];
  board: Record<string, { day: number; list: Contract[] }>;
  journal: { day: number; text: string }[];
  chapterEnded: boolean;
  seq: number;
  /** Battle levels and experience of the captain and crew. */
  lv: Record<UnitKey, { lv: number; xp: number }>;
  /** Shipmates who joined but wait ashore (the quarters are full). Any station can swap them in. */
  reserve: CrewId[];
  /** Up to four crew picked to fight beside the captain in boarding battles. Empty = automatic. */
  squad: CrewId[];
  /** Escort ships that sail with the Dawn. */
  fleet: { id: string; cls: 'corvette' | 'frigate' | 'gunship'; name: string; hull: number }[];
  /** Hour of the day (0–24, quarter hours). Station work is counted in hours; a full day passes at 24. */
  hour: number;
  /** Wages earned by the crew since the last payday (paid every 7 days). */
  wagesOwed: number;
  /** Market pressure `${station}:${good}`: units the captain bought (+) or sold (−) lately. Fades day by day. */
  market: Record<string, number>;
  /** Steps of the protagonist's story already paid for (indexes). */
  heroPaid: number[];
  /** Dock work left at each station and the day it was counted (while the ship was last there). */
  jobs: Record<string, { left: number; day: number }>;
  /** Running counts of how the captain has played (data/styles TallyId): trade profit, shifts worked, battles won… */
  tally: Partial<Record<string, number>>;
  /** Average price paid per unit of each good in the hold (for trade profit). */
  basis: Partial<Record<GoodId, number>>;
  /** Breakdowns not mended yet. */
  faults: { id: FaultId; day: number }[];
  /** Sailing carefully: jumps take longer but hazards are rarer. */
  care: boolean;
  /** The last few hazards met, so the same one doesn't come twice in a row. */
  hazardsMet: string[];
  /** The contract whose trouble is playing right now. */
  trouble?: string;
}
