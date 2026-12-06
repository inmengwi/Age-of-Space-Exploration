// Core data types. Story content lives in src/data and is plain data,
// so new chapters, crew and events can be added without touching the engine.

export type CrewId = 'seoyun' | 'miro' | 'elias' | 'noa';
export type FactionId = 'earth' | 'mars' | 'jupiter';
export type ResourceId = 'credits' | 'fuel' | 'food' | 'hull';
export type GoodId = 'water' | 'alloy' | 'medicine' | 'relic';

/** A condition that must hold for a choice, scene or event to be available. */
export interface Cond {
  flag?: string; // flag must be set
  notFlag?: string; // flag must NOT be set
  crew?: CrewId; // crew member must be aboard
  notCrew?: CrewId; // crew member must NOT be aboard
  affinity?: { id: CrewId; min: number }; // crew affinity at least min
  min?: Partial<Record<ResourceId, number>>; // resource at least
  at?: string; // current location id
  visited?: string; // system id visited at least once
}

/** State changes applied when a choice is picked or a scene/event plays. */
export interface Effect {
  res?: Partial<Record<ResourceId, number>>; // add (negative to spend)
  affinity?: Partial<Record<CrewId, number>>;
  rep?: Partial<Record<FactionId, number>>;
  set?: string[]; // flags to set
  unset?: string[];
  recruit?: CrewId;
  leave?: CrewId;
  reveal?: string[]; // system ids to reveal on the map
  discover?: string; // discovery id for the codex
  cargo?: Partial<Record<GoodId, number>>;
  log?: string; // journal entry
  endChapter?: boolean;
}

export interface Choice {
  text: string;
  cond?: Cond;
  /** Shown greyed out with this hint when cond fails, instead of hidden. */
  lockedHint?: string;
  effect?: Effect;
  next?: string; // next node id in same scene; omitted = scene ends
}

export interface SceneNode {
  speaker?: CrewId | string; // crew id, or a free-form name
  /** If set and false, the node is skipped and play continues at elseNext (or next). */
  cond?: Cond;
  elseNext?: string;
  text: string;
  effect?: Effect; // applied when the node is shown
  choices?: Choice[]; // omitted = single "계속" that ends or goes to `next`
  next?: string;
}

export interface Scene {
  id: string;
  title: string;
  /** Where the scene triggers. 'arrive' = on arriving at system, 'port' = listed in port, 'crew' = crew talk, 'travel' = random during travel. */
  trigger: 'arrive' | 'port' | 'crew' | 'travel';
  at?: string; // system id for arrive/port
  crew?: CrewId; // crew talk owner
  cond?: Cond;
  once?: boolean; // default true for arrive/port/crew, false for travel
  weight?: number; // travel event weight
  priority?: number; // higher plays first
  start: string;
  nodes: Record<string, SceneNode>;
}

export interface StarSystem {
  id: string;
  name: string;
  x: number; // 0..1000
  y: number; // 0..600
  kind: 'port' | 'star' | 'nebula' | 'anomaly' | 'ruin' | 'hazard';
  faction?: FactionId;
  desc: string;
  links: string[];
  hidden?: boolean; // starts unknown until revealed by story or adjacency
  /** Revealed only by story effects, never by adjacency. */
  storyOnly?: boolean;
  /** Required condition to travel into this system. */
  enter?: { cond: Cond; hint: string };
  danger?: number; // 0..1 chance modifier for travel events
}

export interface CrewDef {
  id: CrewId;
  name: string;
  role: string;
  color: string;
  bio: string;
  portrait: string; // emoji-free glyph used in the portrait badge
}

export interface Discovery {
  id: string;
  name: string;
  desc: string;
  value: number; // credits when reported to the academy
}

export interface GameState {
  version: 1;
  day: number;
  location: string;
  lastPort: string; // where a rescue tows the ship
  res: Record<ResourceId, number>;
  cargo: Record<GoodId, number>;
  crew: CrewId[];
  affinity: Record<CrewId, number>;
  rep: Record<FactionId, number>;
  flags: string[];
  revealed: string[];
  visited: string[];
  scenesDone: string[];
  discoveries: string[];
  reported: string[];
  journal: { day: number; text: string }[];
  chapterEnded: boolean;
}
