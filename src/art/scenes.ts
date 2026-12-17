// Station, facility and planet pictures. Painted on canvas once, then cached as image URLs.
import type { BodyKind, Economy } from '../types';
import { BODY_BY_ID } from '../data/stars';
import { exterior, planetScene } from './paint/exterior';
import { eventScene } from './paint/events';
import { eventLook } from './eventart';
import { AI_SCENES } from './aiart';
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

export const supplyScene = () => img('supply', supply, '보급소');
export const dockScene = () => img('dock', dock, '하역장');
export const contractsScene = () => img('contracts', contracts, '의뢰 게시판');
export const marketScene = () => img('market', market, '교역소');
export const shipyardScene = () => img('shipyard', shipyard, '조선소');
export const academyScene = () => img('academy', academy, '학회 창구');
export const brokerScene = () => img('broker', broker, '자료 중개상');
export const tavernScene = () => img('tavern', tavern, '주점');

export function stationExterior(bodyId: string, economy: Economy, accent: string, seed: number): string {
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
