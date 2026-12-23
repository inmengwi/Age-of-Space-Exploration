// Station, facility and planet pictures. Painted on canvas once, then cached as image URLs.
import type { BodyKind, Economy } from '../types';
import { BODY_BY_ID } from '../data/stars';
import { exterior, planetScene } from './paint/exterior';
import { eventScene } from './paint/events';
import { eventLook, placeLook } from './eventart';
import { AI_ROOMS, AI_SCENES, AI_STATIONS } from './aiart';
import { academy, broker, contracts, dock, market, shipyard, supply, tavern } from './paint/interiors';

const cache = new Map<string, string>();

function url(key: string, paint: () => HTMLCanvasElement): string {
  let u = cache.get(key);
  if (!u) {
    u = paint().toDataURL('image/jpeg', 0.9);
    cache.set(key, u);
  }
  return u;
}

const img = (key: string, paint: () => HTMLCanvasElement, alt: string) => `<img src="${url(key, paint)}" alt="${alt}" decoding="async">`;
/** A painted (AI) facility picture when there is one, else the canvas painting. A port's development tier
 *  (data/civ) picks its own picture `<key>_t<tier>` when one was painted; those carry class "tiered". */
const room = (key: string, paint: () => HTMLCanvasElement, alt: string, tier?: number, look?: string) =>
  look && AI_ROOMS.has(`${key}_${look}`)
    ? `<img class="tiered" src="./art/r/${key}_${look}.webp" alt="${alt}" decoding="async">`
    : tier && AI_ROOMS.has(`${key}_t${tier}`)
    ? `<img class="tiered" src="./art/r/${key}_t${tier}.webp" alt="${alt}" decoding="async">`
    : AI_ROOMS.has(key) ? `<img src="./art/r/${key}.webp" alt="${alt}" decoding="async">` : img(key, paint, alt);

export const supplyScene = (tier?: number, look?: string) => room('supply', supply, '보급소', tier, look);
export const dockScene = (tier?: number, look?: string) => room('dock', dock, '하역장', tier, look);
export const contractsScene = (tier?: number, look?: string) => room('contracts', contracts, '의뢰 게시판', tier, look);
export const marketScene = (tier?: number, look?: string) => room('market', market, '교역소', tier, look);
export const shipyardScene = (tier?: number, look?: string) => room('shipyard', shipyard, '조선소', tier, look);
export const academyScene = (tier?: number, look?: string) => room('academy', academy, '학회 창구', tier, look);
export const brokerScene = (tier?: number, look?: string) => room('broker', broker, '자료 중개상', tier, look);
export const tavernScene = (tier?: number, look?: string) => room('tavern', tavern, '주점', tier, look);

export function stationExterior(bodyId: string, economy: Economy, accent: string, seed: number): string {
  if (AI_STATIONS.has(bodyId)) return `<img src="./art/x/${bodyId}.webp" alt="정거장 외관" decoding="async">`;
  const kind = BODY_BY_ID[bodyId]?.kind ?? 'rocky';
  return img(`ext:${bodyId}`, () => exterior(bodyId, kind, economy, accent, seed), '정거장 외관');
}

export const planetArt = (kind: BodyKind, seed: number, id = '') => img(`pl:${id}:${kind}:${seed}`, () => planetScene(kind, seed, id), '천체');

/** Illustration for a key story scene, or '' when the scene has none. */
export function eventArt(sceneId: string, alt = ''): string {
  if (AI_SCENES.has(sceneId)) return `<img src="./art/s/${sceneId}.webp" alt="${alt || '이벤트 장면'}" decoding="async">`;
  const look = eventLook(sceneId);
  return look ? img(`ev:${sceneId}`, () => eventScene(look), alt || '이벤트 장면') : '';
}

/** Painting of a special place (data/places), or '' when it has none. */
export function placeArt(placeId: string, alt = ''): string {
  // A primitive-civilisation world (gj1061_fire, toi700_towers, …) may have a painted view `civ_<world>`.
  const ai = `civ_${placeId.split('_')[0]}`;
  if (AI_SCENES.has(ai)) return `<img src="./art/s/${ai}.webp" alt="${alt || '관찰'}" decoding="async">`;
  const look = placeLook(placeId);
  return look ? img(`place:${placeId}`, () => eventScene(look), alt || '명소') : '';
}

/** Paint the facility pictures during idle time so the first dock is instant. */
export function prewarmArt(): void {
  const jobs = [supplyScene, dockScene, contractsScene, marketScene, shipyardScene, academyScene, brokerScene, tavernScene];
  const idle = (fn: () => void) => ('requestIdleCallback' in window ? (window as unknown as { requestIdleCallback: (f: () => void) => void }).requestIdleCallback(fn) : setTimeout(fn, 60));
  const next = () => {
    const job = jobs.shift();
    if (!job) return;
    job();
    idle(next);
  };
  idle(next);
}
