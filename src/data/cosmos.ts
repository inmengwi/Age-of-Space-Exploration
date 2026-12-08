// Real astronomy for the zoomable chart: the Milky Way's structure, landmarks of the
// solar neighbourhood (galactic coordinates) and orbital distances inside each system.
// Values are published estimates up to 2025 and rounded for display.

/** Sun to Galactic Centre: 8.28 kpc (GRAVITY Collaboration 2021), about 27,000 ly. */
export const SUN_TO_CENTER_LY = 27000;
/** Visible stellar disk radius used for the schematic (the disk is ~100,000 ly across). */
export const DISK_RADIUS_LY = 50000;

/** Spiral arms crossing the Sun–centre line, distance from the centre in ly (schematic). */
export const ARMS: { name: string; at: number }[] = [
  { name: '방패-센타우루스 팔', at: 16000 },
  { name: '궁수-용골 팔', at: 21500 },
  { name: '오리온 팔 (태양이 있는 곳)', at: 27000 },
  { name: '페르세우스 팔', at: 33000 },
  { name: '바깥 팔', at: 43000 },
];

export type LandmarkKind = 'star' | 'nebula' | 'cluster' | 'cloud' | 'darkcloud';

export interface Landmark {
  name: string;
  kind: LandmarkKind;
  l: number; // galactic longitude, degrees
  b: number; // galactic latitude, degrees
  d: number; // distance, light years
  size?: number; // rough radius in ly for clouds and nebulae
  color: string;
  note: string;
}

/** Well-known objects drawn on the wide charts that are not ports of call (those live in data/galaxy). */
export const LANDMARKS: Landmark[] = [
  { name: '히아데스 성단', kind: 'cluster', l: 180.06, b: -22.34, d: 153, size: 20, color: '#ffe2a8', note: '가장 가까운 산개성단.' },
  { name: '카노푸스', kind: 'star', l: 261.21, b: -25.29, d: 310, color: '#fff6dc', note: '밤하늘에서 두 번째로 밝은 별.' },
  { name: '황소자리 분자운', kind: 'darkcloud', l: 172, b: -15, d: 450, size: 70, color: '#3a2a3a', note: '가까운 별 탄생 구름.' },
  { name: '석탄자루 성운', kind: 'darkcloud', l: 301, b: -1, d: 600, size: 60, color: '#2a2230', note: '은하수를 가리는 검은 구름.' },
  { name: '검 성운', kind: 'nebula', l: 258, b: -2, d: 1300, size: 220, color: '#ff6f8f', note: '오래된 초신성의 잔해가 퍼진 거대한 성운.' },
];

/** The Local Bubble: a ~1,000 ly cavity of hot thin gas blown by old supernovae (Zucker et al. 2022). */
export const LOCAL_BUBBLE_LY = 500;
/** The Radcliffe Wave: a ~9,000 ly ribbon of star-forming clouds that oscillates (Konietzka et al. 2024). */
export const RADCLIFFE: [number, number][] = [
  [224, 3300], [212, 1800], [209, 1350], [190, 1150], [160, 950], [130, 1050], [110, 1150], [95, 1900], [85, 2600],
];

/** Equatorial (right ascension in hours, declination in degrees) to galactic longitude / latitude in degrees (J2000). */
export function toGalactic(raH: number, dec: number): [number, number] {
  const rad = Math.PI / 180;
  const aG = 192.85948 * rad, dG = 27.12825 * rad, lNCP = 122.93192;
  const a = raH * 15 * rad, d = dec * rad;
  const sb = Math.sin(dG) * Math.sin(d) + Math.cos(dG) * Math.cos(d) * Math.cos(a - aG);
  const y = Math.cos(d) * Math.sin(a - aG);
  const x = Math.sin(d) * Math.cos(dG) - Math.cos(d) * Math.sin(dG) * Math.cos(a - aG);
  const l = (lNCP - Math.atan2(y, x) / rad + 360) % 360;
  return [l, Math.asin(sb) / rad];
}

export const toXY = (l: number, b: number, d: number): [number, number] => {
  const r = d * Math.cos((b * Math.PI) / 180);
  const a = (l * Math.PI) / 180;
  // l = 0 (towards the centre) is up, l = 90 is to the left, as seen from the north galactic pole.
  return [-r * Math.sin(a), -r * Math.cos(a)];
};

// ───────────────────────────── inside a system

export interface Companion { id: string; name: string; au: number; spectral: string; angle: number }

/** Second and third stars, placed at their real separations (drawn off-scale on the chart). */
export const COMPANIONS: Record<string, Companion[]> = {
  alphacen: [
    { id: 'acen_b', name: '알파 센타우리 B', au: 23.4, spectral: 'K1V', angle: 200 },
    { id: 'proxima', name: '프록시마', au: 13000, spectral: 'M5.5V', angle: 40 },
  ],
  uvceti: [{ id: 'blceti', name: 'BL 고래', au: 5.5, spectral: 'M6V', angle: 120 }],
  '61cyg': [{ id: '61cyg_b', name: '백조자리 61 B', au: 84, spectral: 'K7V', angle: 300 }],
  groombridge34: [{ id: 'gj15b', name: 'GJ 15 B', au: 147, spectral: 'M3.5V', angle: 60 }],
  epsind: [{ id: 'epsind_b', name: '갈색왜성 쌍 Ba·Bb', au: 1460, spectral: 'T1', angle: 320 }],
  gj667: [
    { id: 'gj667_b', name: '글리제 667 B', au: 12.6, spectral: 'K5V', angle: 150 },
    { id: 'gj667_c', name: '글리제 667 C', au: 230, spectral: 'M1.5V', angle: 30 },
  ],
};

/** Semi-major axis in AU, and the star it circles when it is not the primary. */
export const ORBITS: Record<string, { au: number; host?: string; parent?: string }> = {
  luna: { au: 0.00257, parent: 'earth' },
  mars: { au: 1.524 },
  ceres: { au: 2.77 },
  jupiter: { au: 5.2 },
  callisto: { au: 0.01259, parent: 'jupiter' },
  titan: { au: 0.00817, parent: 'saturn' },
  proxima_b: { au: 0.0485, host: 'proxima' },
  proxima_d: { au: 0.029, host: 'proxima' },
  acen_ab: { au: 2.0 },
  barnard_e: { au: 0.0381 },
  barnard_b: { au: 0.0229 },
  wolf359_b: { au: 1.85 },
  lalande_b: { au: 0.079 },
  lalande_c: { au: 2.94 },
  sirius_b: { au: 19.8 },
  uvceti_crow: { au: 2.2 },
  ross154_wreck: { au: 1.0 },
  ross248_belt: { au: 8 },
  epseri_belt: { au: 3.0 },
  epseri_b: { au: 3.48 },
  lacaille_b: { au: 0.068 },
  lacaille_c: { au: 0.12 },
  ross128_b: { au: 0.0496 },
  procyon_b: { au: 15 },
  '61cyg_belt': { au: 40 },
  gj15ab: { au: 0.072 },
  epsind_ab: { au: 11 },
  epsind_bab: { au: 0.0, host: 'epsind_b' },
  tauceti_disk: { au: 20 },
  tauceti_e: { au: 0.538 },
  gj1061_c: { au: 0.035 },
  gj1061_d: { au: 0.054 },
  yzceti_b: { au: 0.016 },
  yzceti_d: { au: 0.028 },
  luyten_b: { au: 0.091 },
  teegarden_b: { au: 0.0252 },
  teegarden_c: { au: 0.0443 },
  kapteyn_b: { au: 0.168 },
  wolf1061_c: { au: 0.089 },
  gj876_b: { au: 0.208 },
  altair_belt: { au: 3 },
  gj581_c: { au: 0.0729 },
  gj667_cc: { au: 0.125, host: 'gj667_c' },
  vega_disk: { au: 60 },
  fomalhaut_ring: { au: 136 },
  trappist_e: { au: 0.0293 },
  trappist_ring: { au: 0.085 },
};

/** Real planets that are not part of play, drawn faintly for context. */
export const CONTEXT: Record<string, { id: string; name: string; au: number; kind: 'rocky' | 'gas' | 'ice'; host?: string }[]> = {
  sol: [
    { id: 'mercury', name: '수성', au: 0.387, kind: 'rocky' },
    { id: 'venus', name: '금성', au: 0.723, kind: 'rocky' },
    { id: 'earth', name: '지구', au: 1.0, kind: 'rocky' },
    { id: 'saturn', name: '토성', au: 9.58, kind: 'gas' },
    { id: 'uranus', name: '천왕성', au: 19.2, kind: 'ice' },
    { id: 'neptune', name: '해왕성', au: 30.1, kind: 'ice' },
  ],
  barnard: [
    { id: 'barnard_c', name: 'c', au: 0.0274, kind: 'rocky' },
    { id: 'barnard_d', name: 'd', au: 0.0188, kind: 'rocky' },
  ],
  trappist1: [
    { id: 'tr_b', name: 'b', au: 0.0115, kind: 'rocky' },
    { id: 'tr_c', name: 'c', au: 0.0158, kind: 'rocky' },
    { id: 'tr_d', name: 'd', au: 0.0223, kind: 'rocky' },
    { id: 'tr_f', name: 'f', au: 0.0385, kind: 'rocky' },
    { id: 'tr_g', name: 'g', au: 0.0469, kind: 'rocky' },
    { id: 'tr_h', name: 'h', au: 0.0619, kind: 'rocky' },
  ],
  yzceti: [{ id: 'yz_c', name: 'c', au: 0.0216, kind: 'rocky' }],
  gj876: [
    { id: 'gj876_d', name: 'd', au: 0.0208, kind: 'rocky' },
    { id: 'gj876_c', name: 'c', au: 0.13, kind: 'gas' },
    { id: 'gj876_e', name: 'e', au: 0.334, kind: 'gas' },
  ],
  epseri: [{ id: 'epseri_outer', name: '바깥 먼지 고리', au: 64, kind: 'ice' }],
};
