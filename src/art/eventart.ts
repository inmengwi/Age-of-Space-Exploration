// Which story scenes get an illustration, and how each one is painted.
// Keys are scene ids (data/story, deepstory, lorestory, herostory, alienstory, fights, talks).
import type { EventLook } from './paint/events';

type L = Omit<EventLook, 'seed'> & { seed?: number };

// palettes
const MARS = '#ff8a4a', GOLD = '#ffc46b', CYAN = '#5ee7ff', ICE = '#8fe8ff', JADE = '#7affd0', VIOLET = '#c8a8ff', RED = '#ff5a5a';

const ART: Record<string, L> = {
  // ── chapter 1 「에코의 항로」
  prologue: { m: 'dock', kind: 'superearth', n: 2 },
  mars_academy: { m: 'hall', a: MARS, b: '#4a241a', holo: 'map', n: 10 },
  fleet_wreck: { m: 'wreck' },
  fleet_salvage_late: { m: 'wreck', seed: 4 },
  wreck_scavengers: { m: 'wreck', lit: true, seed: 9 },
  bori_tavern: { m: 'memorial', v: 'photos' },
  kang_buoy: { m: 'signal', kind: 'moon' },
  star_song: { m: 'signal', v: 'song' },
  star_song_retry: { m: 'signal', v: 'song', seed: 3 },
  glass_archive: { m: 'crystal' },
  glass_archive_retry: { m: 'crystal', seed: 7 },
  silent_beacon: { m: 'tower' },
  silent_beacon_retry: { m: 'tower', seed: 5 },
  crow_den: { m: 'battle', v: 'belt', a: RED, n: 3, kind: 'rocky' },
  crow_blockade: { m: 'battle', v: 'belt', a: RED, n: 5 },
  titan_probe: { m: 'horizon', v: 'lake', a: '#ffb060', b: '#3a2410' },
  sentinel_first: { m: 'ring', kind: 'rocky', a: JADE, lit: true, v: 'disc' },
  sentinel_retry: { m: 'ring', kind: 'rocky', a: JADE, lit: true, v: 'disc', seed: 2 },
  echo_finale: { m: 'echo' },
  convoy_ambush: { m: 'battle', a: RED, n: 4, kind: 'gas' },
  ev_pirate: { m: 'battle', a: '#ff8a5a', n: 2 },
  ev_revenge: { m: 'battle', a: GOLD, n: 3 },
  ev_pursuit: { m: 'battle', a: '#9ab8ff', b: '#5a6478', n: 5 },
  ev_mars_distress: { m: 'battle', a: RED, n: 4, kind: 'rocky', body: 'mars' },
  ev_drones: { m: 'battle', a: '#ffd38a', b: '#3a3a3a', n: 6 },
  ev_derelict: { m: 'wreck', seed: 21 },

  // ── deep space
  gx_tabby: { m: 'deep', kind: 'nebula', seed: 2 },
  gx_crab: { m: 'deep', kind: 'neutron' },
  gx_omega: { m: 'deep', kind: 'cluster' },
  gx_far: { m: 'deep', kind: 'nebula', seed: 5 },
  gx_heart: { m: 'deep', kind: 'blackhole' },
  gx_heart_retry: { m: 'deep', kind: 'blackhole', a: GOLD },

  // ── world lore and its quests
  lq_echo_ship: { m: 'wreck', v: 'cylinder', kind: 'moon' },
  lq_mute_wolf: { m: 'ring', kind: 'rocky', seed: 3 },
  lq_mute_gj1061: { m: 'ring', kind: 'superearth', seed: 6 },
  lq_mute_teegarden: { m: 'ring', kind: 'rocky', v: 'disc', seed: 8 },
  lr_proxima_stone: { m: 'memorial', a: GOLD },
  lr_barnard_wall: { m: 'memorial', v: 'wall', a: '#ff9a6a' },
  lr_ross_cup: { m: 'memorial', v: 'photos', seed: 3 },
  lr_callisto_bell: { m: 'bell' },
  lr_merope_rope: { m: 'hall', v: 'ropes', a: GOLD, b: '#2a2218', holo: 'none' },
  lr_omega_cloister: { m: 'deep', kind: 'cluster', v: 'monks', seed: 4 },
  lr_aldebaran_oath: { m: 'memorial', v: 'wall', a: '#ff7a3a', n: -1 },

  // ── 윤새벽 (voyager) meets
  hero_seoyun: { m: 'dock', kind: 'superearth', n: 2, seed: 2 },

  // ── 세라핀 바르가스 (empire)
  he_empire_1: { m: 'hall', a: MARS, b: '#4a1e14', holo: 'map', n: 16 },
  he_empire_2: { m: 'memorial', v: 'wall', a: '#ff9a6a', seed: 2 },
  he_empire_3: { m: 'hall', v: 'cave', a: ICE, b: '#14303e', holo: 'map', n: 4 },
  he_empire_4: { m: 'wreck', seed: 12 },
  he_empire_5: { m: 'hall', a: GOLD, b: '#4a1e14', holo: 'crown', n: 18 },

  // ── 레안 아잔데 (union)
  he_union_1: { m: 'memorial', a: GOLD, seed: 5 },
  he_union_2: { m: 'bell', seed: 3, n: 12 },
  he_union_3: { m: 'memorial', v: 'photos', seed: 6 },
  he_union_4: { m: 'hall', v: 'windows', a: '#9aa6bc', b: '#1a1e28', holo: 'wave', n: 2 },
  he_union_5: { m: 'hall', v: 'windows', a: CYAN, b: '#1a2232', holo: 'map', n: 12 },

  // ── 이음 (android)
  he_android_1: { m: 'dock', v: 'android', kind: 'superearth', seed: 4 },
  he_android_2: { m: 'hall', v: 'windows', a: CYAN, b: '#12202e', holo: 'wave', n: 2 },
  he_android_3: { m: 'hall', v: 'cave', a: '#ff9a4a', b: '#2a1a12', holo: 'wave', n: 10 },
  he_android_4: { m: 'signal', kind: 'rocky', seed: 6 },
  he_android_5: { m: 'dock', v: 'android', kind: 'superearth', n: 3, seed: 8 },

  // ── 아라 메이 (nomad)
  he_nomad_1: { m: 'hall', v: 'ropes', a: GOLD, b: '#2a2218', holo: 'none' },
  he_nomad_2: { m: 'horizon', v: 'shuttle', a: '#ff6a4a', b: '#1a0612' },
  he_nomad_3: { m: 'horizon', v: 'domes', a: '#ff7a4a', b: '#20080c' },
  he_nomad_4: { m: 'wreck', v: 'cylinder', kind: 'moon', seed: 4 },
  he_nomad_5: { m: 'hall', v: 'ropes', a: '#ffe0a0', b: '#2a2218', holo: 'none', seed: 5 },

  // ── 바루 한 (freeport)
  he_freeport_1: { m: 'bell', seed: 5 },
  he_freeport_2: { m: 'battle', v: 'belt', a: RED, n: 3, seed: 7 },
  he_freeport_3: { m: 'hall', v: 'windows', a: ICE, b: '#14262e', holo: 'wave', n: 14 },
  he_freeport_4: { m: 'hall', a: '#ff8a5a', b: '#24141a', holo: 'wave', n: 6 },
  he_freeport_5: { m: 'bell', seed: 9, n: 28 },

  // ── 칸다 오르 (clan, 누마)
  he_clan_1: { m: 'cavern' },
  he_clan_2: { m: 'cavern', a: '#ffb060', n: 3, seed: 2 },
  he_clan_3: { m: 'hall', a: MARS, b: '#4a241a', holo: 'map', n: 8 },
  he_clan_4: { m: 'hall', v: 'windows', a: '#9aa6bc', b: '#1a1e28', holo: 'none', n: 12 },
  he_clan_5: { m: 'cavern', v: 'banners', n: 7 },
  lr_numa_port: { m: 'cavern', n: 2, seed: 3 },

  // ── 이세렌 바하 (oracle, 아르셀)
  he_oracle_1: { m: 'horizon', v: 'sanctuary', n: 3, a: '#ff9a5a', b: '#0a1a2a' },
  he_oracle_2: { m: 'cavern', a: JADE, n: 3, seed: 6 },
  he_oracle_3: { m: 'crystal', a: JADE, seed: 3 },
  he_oracle_4: { m: 'hall', v: 'windows', a: '#9ab8ff', b: '#1a1a2a', holo: 'wave', n: 14 },
  he_oracle_5: { m: 'hall', a: JADE, b: '#0e2420', holo: 'mirror', n: 20 },
  lr_arsel_port: { m: 'horizon', v: 'sea', n: 3, a: '#ff9a5a', b: '#0a1a2a', seed: 2 },

  // ── 유라 세온 (exile, 실렌)
  he_exile_1: { m: 'ringshadow' },
  he_exile_2: { m: 'tower', v: 'small', kind: 'gas', a: VIOLET, seed: 2 },
  he_exile_3: { m: 'tower', a: VIOLET, lit: true, seed: 3 },
  he_exile_4: { m: 'hall', a: VIOLET, b: '#1a1428', holo: 'crystal', n: 8 },
  he_exile_5: { m: 'ringshadow', lit: true, n: 9, seed: 5 },
  lr_silen_port: { m: 'ringshadow', n: 4, seed: 7 },

  // ── hardships of the road
  hz_dust: { m: 'deep', kind: 'nebula', seed: 31 },
  hz_coil: { m: 'signal', a: '#ff7a3a', seed: 32 },
  hz_cosmic: { m: 'signal', v: 'song', a: '#7ab8ff', seed: 33 },
  hz_air: { m: 'hall', v: 'cave', a: '#7adf8a', b: '#12301c', holo: 'none', n: 3 },
  hz_fever: { m: 'hall', v: 'windows', a: '#ff9a7a', b: '#22161a', holo: 'wave', n: 3 },
  hz_nav: { m: 'hall', v: 'windows', a: CYAN, b: '#12202e', holo: 'map', n: 3 },
  hz_leak: { m: 'signal', kind: 'ice', a: ICE, seed: 37 },
  hz_fire: { m: 'hall', v: 'cave', a: '#ff7a3a', b: '#3a1408', holo: 'none', n: 3 },
  hz_dwarf: { m: 'signal', kind: 'browndwarf', a: '#c86aa8', seed: 39 },
  hz_nerves: { m: 'hall', v: 'windows', a: '#9aa6bc', b: '#1a1e28', holo: 'none', n: 4 },
  hz_capsule: { m: 'hall', v: 'cave', a: ICE, b: '#14303e', holo: 'wave', n: 2 },
  hz_shock: { m: 'deep', kind: 'nebula', seed: 42 },
  hz_shear: { m: 'deep', kind: 'neutron', seed: 43 },
  hz_lens: { m: 'deep', kind: 'blackhole', seed: 44 },
  hz_glare: { m: 'deep', kind: 'cluster', seed: 45 },
  // ── troubles of dangerous contracts
  ct_fragile: { m: 'hall', v: 'cave', a: ICE, b: '#14303e', holo: 'crystal', n: 2 },
  ct_cold: { m: 'hall', v: 'cave', a: '#a8e8ff', b: '#1a3a4e', holo: 'none', n: 2 },
  ct_volatile: { m: 'signal', a: RED, seed: 53 },
  ct_sealed: { m: 'dock', n: 3, seed: 54 },
  ct_vip: { m: 'hall', v: 'windows', a: GOLD, b: '#2a2218', holo: 'none', n: 3 },
  ct_patient: { m: 'hall', v: 'windows', a: JADE, b: '#0e2420', holo: 'wave', n: 3 },
  ct_hunted: { m: 'battle', a: '#7a8aa8', n: 1, seed: 57 },
  ct_storm: { m: 'signal', v: 'song', kind: 'gas', a: VIOLET, seed: 58 },
  ct_debris: { m: 'battle', v: 'belt', n: 0, seed: 59 },
  ct_mines: { m: 'battle', v: 'belt', a: RED, n: 2, seed: 60 },
  ct_limping: { m: 'wreck', lit: true, seed: 61 },
};

/** Stable small number from a scene id, so each scene keeps its own picture. */
const hashId = (s: string) => [...s].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7) % 9973;

export function eventLook(sceneId: string): EventLook | null {
  const l = ART[sceneId];
  return l ? { ...l, seed: l.seed ?? hashId(sceneId) } : null;
}

export const EVENT_ART_IDS = Object.keys(ART);

/** One painting per special place (data/places), shown on every visit unless the scene has its own. */
const PLACE_ART: Record<string, L> = {
  ceres_cave: { m: 'cavern', a: ICE, n: 4, seed: 11 },
  titan_lodge: { m: 'horizon', v: 'sea', n: 1, a: '#ffb060', b: '#3a2410', seed: 13 },
  proxima_dusk: { m: 'memorial', a: '#ff7a4a', seed: 14 },
  lalande_hermit: { m: 'signal', kind: 'ice', seed: 15 },
  sirius_post: { m: 'tower', v: 'small', kind: 'whitedwarf', a: CYAN, seed: 16 },
  ross248_moor: { m: 'hall', v: 'ropes', a: GOLD, b: '#2a2218', holo: 'none', seed: 17 },
  cyg_yard: { m: 'wreck', lit: true, seed: 18 },
  wolf_buoy: { m: 'memorial', v: 'wall', a: '#ff9a6a', seed: 19 },
  lacaille_spire: { m: 'crystal', a: JADE, seed: 20 },
  gj1061_fire: { m: 'horizon', v: 'sanctuary', n: 1, a: '#ff7a4a', b: '#200a08', seed: 22 },
  toi700_towers: { m: 'tower', kind: 'rocky', a: GOLD, seed: 23 },
  k218_song: { m: 'signal', v: 'song', kind: 'ice', seed: 24 },
  k186_radio: { m: 'signal', kind: 'rocky', a: '#ff9a5a', seed: 25 },
  altair_bazaar: { m: 'hall', v: 'windows', a: VIOLET, b: '#1a1428', holo: 'none', n: 10, seed: 21 },
};

export function placeLook(placeId: string): EventLook | null {
  const l = PLACE_ART[placeId];
  return l ? { seed: 1, ...l } : null;
}
export const PLACE_ART_IDS = Object.keys(PLACE_ART);
