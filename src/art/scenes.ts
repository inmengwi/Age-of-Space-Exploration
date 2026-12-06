// Hand-built SVG illustrations for station facilities, station exteriors and planets.
import type { BodyKind, Economy } from '../types';

let seq = 0;
const uid = (p: string) => `${p}${seq++}`;

function rnd(seed: number) {
  return () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
}

function stars(n: number, w: number, h: number, seed: number, maxR = 1.1): string {
  const r = rnd(seed);
  let out = '';
  for (let i = 0; i < n; i++) out += `<circle cx="${(r() * w).toFixed(1)}" cy="${(r() * h).toFixed(1)}" r="${(r() * maxR + 0.2).toFixed(2)}" fill="#fff" opacity="${(0.3 + r() * 0.6).toFixed(2)}"/>`;
  return out;
}

const wrap = (body: string, defs = '') =>
  `<svg viewBox="0 0 400 150" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" role="img"><defs>${defs}</defs>${body}</svg>`;

/** Floor with perspective grid lines, used by interior scenes. */
function floor(id: string, top: number, col: string): string {
  let lines = '';
  for (let i = -6; i <= 6; i++) lines += `<line x1="${200 + i * 26}" y1="${top}" x2="${200 + i * 90}" y2="150" stroke="${col}" stroke-width="0.8" opacity="0.35"/>`;
  for (const y of [top + 8, top + 20, top + 38]) lines += `<line x1="0" y1="${y}" x2="400" y2="${y}" stroke="${col}" stroke-width="0.6" opacity="0.25"/>`;
  return `<rect y="${top}" width="400" height="${150 - top}" fill="url(#${id}-floor)"/>${lines}`;
}
const floorGrad = (id: string, a: string, b: string) => `<linearGradient id="${id}-floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;

function windowStrip(id: string, x: number, y: number, w: number, h: number, seed: number, planet?: string): string {
  return `<clipPath id="${id}-win"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6"/></clipPath>
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="#050914"/>
    <g clip-path="url(#${id}-win)">${stars(40, w, h, seed).replace(/cx="([\d.]+)" cy="([\d.]+)"/g, (_m, cx, cy) => `cx="${(+cx + x).toFixed(1)}" cy="${(+cy + y).toFixed(1)}"`)}
    ${planet ? `<circle cx="${x + w * 0.78}" cy="${y + h + 30}" r="${h * 1.1}" fill="${planet}"/><circle cx="${x + w * 0.78}" cy="${y + h + 30}" r="${h * 1.1}" fill="url(#${id}-shade)"/>` : ''}</g>
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="none" stroke="#4a5b80" stroke-width="3"/>
    ${[1, 2, 3].map((k) => `<line x1="${x + (w / 4) * k}" y1="${y}" x2="${x + (w / 4) * k}" y2="${y + h}" stroke="#4a5b80" stroke-width="2"/>`).join('')}`;
}
const shadeGrad = (id: string) => `<radialGradient id="${id}-shade" cx="30%" cy="30%" r="80%"><stop offset="0" stop-color="#fff" stop-opacity="0.25"/><stop offset="0.6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.6"/></radialGradient>`;

export function supplyScene(): string {
  const id = uid('sup');
  const tank = (x: number, h: number, col: string) => `
    <rect x="${x}" y="${120 - h}" width="34" height="${h}" rx="12" fill="url(#${id}-tank)"/>
    <rect x="${x}" y="${120 - h}" width="34" height="${h}" rx="12" fill="${col}" opacity="0.55"/>
    <rect x="${x + 6}" y="${126 - h}" width="5" height="${h - 14}" rx="2.5" fill="#fff" opacity="0.25"/>
    <rect x="${x + 4}" y="${120 - h * 0.55}" width="26" height="7" fill="#1a2238" opacity="0.6"/>
    <text x="${x + 17}" y="${120 - h * 0.55 + 5.5}" font-size="5" fill="#ffd38a" text-anchor="middle" font-family="sans-serif">H₂</text>`;
  const crate = (x: number, y: number, s: number, c: string) => `<rect x="${x}" y="${y}" width="${s}" height="${s * 0.8}" fill="${c}"/><rect x="${x}" y="${y}" width="${s}" height="${s * 0.8}" fill="none" stroke="#1a1410" stroke-opacity="0.5"/><path d="M${x} ${y} L${x + s} ${y + s * 0.8} M${x + s} ${y} L${x} ${y + s * 0.8}" stroke="#1a1410" stroke-opacity="0.25"/>`;
  return wrap(`
    <rect width="400" height="150" fill="#141b2e"/>
    ${windowStrip(id, 150, 14, 236, 44, 3, '#c08a5a')}
    ${floor(id, 110, '#6f86b8')}
    <path d="M0 20 H140 M0 30 H140" stroke="#2c3858" stroke-width="5"/>
    ${tank(16, 88, '#ff9f43')}${tank(56, 74, '#ff9f43')}${tank(96, 96, '#ff9f43')}
    <path d="M130 70 C160 70 160 120 190 120" stroke="#2a2f3f" stroke-width="6" fill="none"/><path d="M130 70 C160 70 160 120 190 120" stroke="#ffb35c" stroke-width="2" fill="none" stroke-dasharray="4 6"/>
    ${crate(250, 100, 30, '#7a9e5a')}${crate(282, 100, 30, '#7a9e5a')}${crate(266, 76, 30, '#8fb36a')}${crate(330, 104, 26, '#c9a46a')}
    <g transform="translate(205 84)"><rect x="0" y="16" width="30" height="20" rx="3" fill="#ffb35c"/><rect x="4" y="0" width="5" height="18" fill="#3a3f52"/><rect x="4" y="-2" width="24" height="4" fill="#3a3f52"/><circle cx="7" cy="38" r="4" fill="#222"/><circle cx="24" cy="38" r="4" fill="#222"/><rect x="20" y="2" width="12" height="9" fill="#8fb36a"/></g>
    <circle cx="60" cy="10" r="22" fill="#ffd38a" opacity="0.08"/>`,
    `<linearGradient id="${id}-tank" x1="0" x2="1"><stop offset="0" stop-color="#5a6380"/><stop offset="0.5" stop-color="#c7cede"/><stop offset="1" stop-color="#3a4058"/></linearGradient>${floorGrad(id, '#232d48', '#0d1222')}${shadeGrad(id)}`);
}

export function contractsScene(): string {
  const id = uid('con');
  let rows = '';
  for (let i = 0; i < 5; i++) {
    const y = 30 + i * 15;
    rows += `<rect x="128" y="${y}" width="144" height="11" rx="2" fill="#8fe9ff" opacity="${i === 1 ? 0.35 : 0.14}"/><rect x="132" y="${y + 3}" width="${50 + ((i * 37) % 60)}" height="2.5" fill="#cff6ff" opacity="0.8"/><rect x="132" y="${y + 6.5}" width="30" height="2" fill="#cff6ff" opacity="0.45"/><rect x="250" y="${y + 3}" width="18" height="5" rx="1" fill="#ffd38a" opacity="0.8"/>`;
  }
  const person = (x: number, s: number, c: string) => `<g transform="translate(${x} ${150 - 62 * s}) scale(${s})"><circle cx="12" cy="10" r="8" fill="${c}"/><path d="M0 62 C0 30 4 20 12 20 C20 20 24 30 24 62 Z" fill="${c}"/></g>`;
  return wrap(`
    <rect width="400" height="150" fill="#101727"/>
    <rect x="0" y="0" width="400" height="16" fill="#1b2540"/>
    ${floor(id, 118, '#5f78a8')}
    <rect x="110" y="16" width="180" height="96" rx="6" fill="url(#${id}-glow)"/>
    <rect x="120" y="22" width="160" height="84" rx="4" fill="#0b2a3a" stroke="#8fe9ff" stroke-opacity="0.7"/>
    ${rows}
    <text x="200" y="20" font-size="7" fill="#8fe9ff" text-anchor="middle" font-family="sans-serif" letter-spacing="2">CONTRACTS · 의뢰</text>
    <rect x="18" y="30" width="70" height="80" rx="4" fill="#18213a"/><rect x="24" y="36" width="58" height="10" fill="#ffd38a" opacity="0.6"/><rect x="24" y="52" width="58" height="4" fill="#9aa3b5" opacity="0.4"/><rect x="24" y="60" width="44" height="4" fill="#9aa3b5" opacity="0.4"/><rect x="24" y="68" width="50" height="4" fill="#9aa3b5" opacity="0.4"/>
    <rect x="312" y="30" width="70" height="80" rx="4" fill="#18213a"/><circle cx="347" cy="62" r="20" fill="none" stroke="#ff7a5c" stroke-opacity="0.6" stroke-width="2"/><path d="M347 46 L347 62 L358 68" stroke="#ff7a5c" stroke-width="2" fill="none" opacity="0.8"/>
    ${person(150, 1, '#060a14')}${person(196, 1.12, '#070b16')}${person(236, 0.95, '#060a14')}`,
    `<radialGradient id="${id}-glow"><stop offset="0" stop-color="#8fe9ff" stop-opacity="0.25"/><stop offset="1" stop-color="#8fe9ff" stop-opacity="0"/></radialGradient>${floorGrad(id, '#1c2540', '#0a0f1d')}`);
}

export function marketScene(): string {
  const id = uid('mkt');
  const stall = (x: number, c1: string, c2: string, goods: string) => `
    <rect x="${x}" y="70" width="86" height="44" fill="#2a2130"/>
    <path d="M${x - 6} 70 L${x + 92} 70 L${x + 84} 52 L${x + 2} 52 Z" fill="${c1}"/>
    ${[0, 1, 2, 3, 4].map((k) => `<path d="M${x + 2 + k * 16.4} 52 L${x + 10 + k * 16.4} 52 L${x + 8 + k * 19.6} 70 L${x - 6 + k * 19.6} 70 Z" fill="${c2}" opacity="${k % 2 ? 0 : 0.8}"/>`).join('')}
    <rect x="${x}" y="96" width="86" height="18" fill="#3b2d36"/>${goods}`;
  const lamp = (x: number) => `<line x1="${x}" y1="0" x2="${x}" y2="34" stroke="#555"/><circle cx="${x}" cy="38" r="5" fill="#ffd38a"/><circle cx="${x}" cy="38" r="16" fill="#ffd38a" opacity="0.15"/>`;
  return wrap(`
    <rect width="400" height="150" fill="#1a1422"/>
    <rect x="0" y="0" width="400" height="60" fill="url(#${id}-sky)"/>
    ${[20, 60, 330, 368].map((x, i) => `<rect x="${x}" y="${30 + (i % 2) * 8}" width="36" height="${80 - (i % 2) * 8}" fill="${['#6a3d2a', '#2d5a6b', '#5a2d6b', '#6b5a2d'][i]}"/><path d="M${x + 6} ${36 + (i % 2) * 8} v${66 - (i % 2) * 8} M${x + 18} ${36 + (i % 2) * 8} v${66 - (i % 2) * 8} M${x + 30} ${36 + (i % 2) * 8} v${66 - (i % 2) * 8}" stroke="#000" stroke-opacity="0.25"/>`).join('')}
    ${floor(id, 112, '#a87a5a')}
    ${stall(100, '#c4508f', '#ffe0f0', '<circle cx="118" cy="92" r="6" fill="#9be38a"/><circle cx="132" cy="92" r="6" fill="#ffb35c"/><circle cx="146" cy="92" r="6" fill="#9be38a"/><rect x="158" y="84" width="16" height="12" fill="#6fc3ff"/>')}
    ${stall(214, '#2d7a8f', '#cff6ff', '<rect x="222" y="82" width="20" height="14" fill="#c7cede"/><rect x="246" y="78" width="14" height="18" fill="#8a94ad"/><rect x="264" y="84" width="22" height="12" rx="2" fill="#ffd38a"/>')}
    ${lamp(120)}${lamp(200)}${lamp(280)}
    ${[150, 260].map((x) => `<g transform="translate(${x} 96)"><circle cx="8" cy="8" r="7" fill="#05070f"/><path d="M-2 54 C-2 26 2 16 8 16 C14 16 18 26 18 54 Z" fill="#05070f"/></g>`).join('')}`,
    `<linearGradient id="${id}-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a1f3a"/><stop offset="1" stop-color="#1a1422"/></linearGradient>${floorGrad(id, '#2e2232', '#120d18')}`);
}

export function shipyardScene(): string {
  const id = uid('yard');
  return wrap(`
    <rect width="400" height="150" fill="#0a0f1d"/>
    ${stars(70, 400, 150, 21)}
    <circle cx="340" cy="190" r="110" fill="#3a5a8f"/><circle cx="340" cy="190" r="110" fill="url(#${id}-shade)"/>
    <path d="M40 30 H360 M40 120 H360" stroke="#3a4560" stroke-width="6"/>
    ${[60, 120, 180, 240, 300].map((x) => `<path d="M${x} 30 L${x + 30} 120 M${x + 30} 30 L${x} 120" stroke="#2c3550" stroke-width="2"/>`).join('')}
    <g transform="translate(110 56)">
      <path d="M0 22 L40 6 L150 6 C175 6 190 14 196 22 C190 30 175 38 150 38 L40 38 Z" fill="url(#${id}-hull)"/>
      <path d="M40 6 L150 6 L150 14 L40 14 Z" fill="#fff" opacity="0.12"/>
      <rect x="-14" y="12" width="16" height="20" rx="3" fill="#5a6380"/><ellipse cx="-16" cy="22" rx="5" ry="8" fill="#8fe9ff" opacity="0.7"/>
      ${[60, 80, 100, 120].map((x) => `<rect x="${x}" y="18" width="10" height="4" rx="1" fill="#ffd38a" opacity="0.8"/>`).join('')}
      <path d="M70 6 L80 -10 L110 -10 L104 6 Z" fill="#8a94ad"/>
      <text x="130" y="33" font-size="6" fill="#24324f" font-family="sans-serif">여명호</text>
    </g>
    <path d="M300 30 L300 40 L250 70" stroke="#ffb35c" stroke-width="4" fill="none"/><circle cx="250" cy="70" r="3" fill="#fff"/>
    ${[0, 1, 2, 3, 4, 5].map((k) => `<line x1="250" y1="70" x2="${250 + Math.cos(k) * 12}" y2="${70 + Math.sin(k * 1.7) * 12}" stroke="#ffe7a8" stroke-width="1.2"/>`).join('')}
    <circle cx="250" cy="70" r="14" fill="#ffd38a" opacity="0.25"/>`,
    `<linearGradient id="${id}-hull" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d7dce8"/><stop offset="1" stop-color="#6b7590"/></linearGradient>${shadeGrad(id)}`);
}

export function academyScene(): string {
  const id = uid('acad');
  let chart = '';
  const r = rnd(5);
  for (let i = 0; i < 26; i++) chart += `<circle cx="${200 + (r() - 0.5) * 120}" cy="${62 + (r() - 0.5) * 70}" r="${r() * 1.6 + 0.6}" fill="#cff6ff"/>`;
  return wrap(`
    <rect width="400" height="150" fill="#1a1020"/>
    <path d="M0 150 L0 70 Q200 -40 400 70 L400 150 Z" fill="#2a1a2a"/>
    <path d="M40 150 L40 80 Q200 -10 360 80 L360 150" fill="none" stroke="#5a3a3a" stroke-width="3"/>
    ${[80, 140, 200, 260, 320].map((x) => `<line x1="${x}" y1="${x === 200 ? 22 : 40 + Math.abs(200 - x) * 0.25}" x2="${x}" y2="150" stroke="#4a2e2e" stroke-width="2"/>`).join('')}
    ${floor(id, 120, '#c08a5a')}
    <circle cx="200" cy="62" r="56" fill="url(#${id}-holo)"/>
    <circle cx="200" cy="62" r="46" fill="none" stroke="#8fe9ff" stroke-opacity="0.5"/><circle cx="200" cy="62" r="26" fill="none" stroke="#8fe9ff" stroke-opacity="0.35" stroke-dasharray="3 4"/>
    ${chart}<circle cx="200" cy="62" r="3" fill="#ffe9a8"/>
    <path d="M200 62 L236 40 L244 76" stroke="#ffd38a" stroke-width="1" fill="none" opacity="0.8"/>
    <rect x="186" y="118" width="28" height="8" rx="2" fill="#5a3a3a"/><path d="M196 118 L200 104 L204 118" fill="#8a94ad"/>
    ${[20, 330].map((x) => `<rect x="${x}" y="70" width="50" height="62" fill="#2a1a1a"/>${[0, 1, 2, 3].map((k) => `<rect x="${x + 3}" y="${74 + k * 15}" width="44" height="2" fill="#4a2e2e"/>${[0, 1, 2, 3, 4, 5, 6].map((b) => `<rect x="${x + 4 + b * 6}" y="${64 + k * 15 + (b % 3)}" width="5" height="${10 - (b % 3)}" fill="${['#a8402c', '#e8c46a', '#3c6f8f', '#7a5aa0'][(b + k) % 4]}"/>`).join('')}`).join('')}`).join('')}`,
    `<radialGradient id="${id}-holo"><stop offset="0" stop-color="#2a6f8f" stop-opacity="0.6"/><stop offset="1" stop-color="#2a6f8f" stop-opacity="0"/></radialGradient>${floorGrad(id, '#3a2420', '#140c10')}`);
}

export function brokerScene(): string {
  const id = uid('brk');
  return wrap(`
    <rect width="400" height="150" fill="#0c0a16"/>
    <rect x="120" y="20" width="160" height="110" fill="#14102a"/>
    <text x="200" y="40" font-size="13" fill="#b48cff" text-anchor="middle" font-family="sans-serif" font-weight="700" filter="url(#${id}-neon)">DATA · 자료</text>
    ${[0, 1, 2, 3].map((r) => [0, 1, 2, 3, 4, 5, 6, 7].map((c) => `<rect x="${138 + c * 16}" y="${52 + r * 10}" width="10" height="5" rx="1" fill="${(r + c) % 3 ? '#3a2a6b' : '#8fe9ff'}" opacity="${(r * c) % 4 ? 0.9 : 0.4}"/>`).join('')).join('')}
    <rect x="110" y="100" width="180" height="12" fill="#2a2240"/>
    <g transform="translate(186 62)"><path d="M14 0 C2 0 -2 12 0 22 L-6 40 L34 40 L28 22 C30 12 26 0 14 0 Z" fill="#05040a"/><circle cx="10" cy="18" r="1.6" fill="#b48cff"/><circle cx="18" cy="18" r="1.6" fill="#b48cff"/></g>
    <rect x="150" y="96" width="14" height="5" rx="1" fill="#8fe9ff"/><rect x="240" y="96" width="14" height="5" rx="1" fill="#ffd38a"/>
    ${floor(id, 112, '#6a4aa8')}
    <circle cx="200" cy="60" r="90" fill="#b48cff" opacity="0.05"/>`,
    `<filter id="${id}-neon"><feGaussianBlur stdDeviation="1.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>${floorGrad(id, '#1a1430', '#08060f')}`);
}

export function tavernScene(): string {
  const id = uid('tav');
  return wrap(`
    <rect width="400" height="150" fill="#1c130f"/>
    <circle cx="300" cy="56" r="40" fill="#050914"/>
    <clipPath id="${id}-port"><circle cx="300" cy="56" r="40"/></clipPath>
    <g clip-path="url(#${id}-port)">${stars(30, 400, 150, 9).replace(/cx="([\d.]+)"/g, (_m, x) => `cx="${(+x * 0.2 + 260).toFixed(1)}"`)}<circle cx="320" cy="96" r="38" fill="#c25a3a"/><circle cx="320" cy="96" r="38" fill="url(#${id}-shade)"/></g>
    <circle cx="300" cy="56" r="40" fill="none" stroke="#6b4a2a" stroke-width="6"/>
    ${[0, 1, 2].map((k) => `<rect x="${30 + k * 0}" y="${26 + k * 22}" width="180" height="3" fill="#4a2e1a"/>`).join('')}
    ${[0, 1, 2].map((row) => [0, 1, 2, 3, 4, 5, 6, 7, 8].map((b) => `<rect x="${36 + b * 19}" y="${12 + row * 22 - (b % 3) * 2}" width="8" height="${14 + (b % 3) * 2}" rx="2" fill="${['#9be38a', '#ffb35c', '#6fc3ff', '#f28bd3', '#e8c46a'][(b + row) % 5]}" opacity="0.75"/>`).join('')).join('')}
    <rect x="0" y="96" width="400" height="16" fill="#6b4a2a"/><rect x="0" y="96" width="400" height="3" fill="#a07040"/>
    <rect x="0" y="112" width="400" height="38" fill="#3a2414"/>
    ${[80, 180, 280].map((x) => `<line x1="${x}" y1="0" x2="${x}" y2="20" stroke="#444"/><path d="M${x - 8} 20 L${x + 8} 20 L${x + 5} 28 L${x - 5} 28 Z" fill="#e8c46a"/><circle cx="${x}" cy="34" r="22" fill="#ffd38a" opacity="0.12"/>`).join('')}
    <g transform="translate(120 52)"><circle cx="12" cy="12" r="10" fill="#0a0605"/><path d="M-4 44 C-4 28 2 22 12 22 C22 22 28 28 28 44 Z" fill="#0a0605"/></g>
    <rect x="200" y="88" width="8" height="8" rx="1" fill="#ffd38a" opacity="0.8"/><rect x="230" y="86" width="6" height="10" rx="1" fill="#9be38a" opacity="0.8"/>`,
    shadeGrad(id));
}

export function dockScene(): string {
  const id = uid('dock');
  return wrap(`
    <rect width="400" height="150" fill="#111829"/>
    ${windowStrip(id, 14, 12, 372, 50, 17)}
    ${floor(id, 104, '#7a8fb8')}
    <path d="M0 104 H400" stroke="#ffd38a" stroke-width="2" stroke-dasharray="14 10"/>
    ${[30, 70, 110].map((x, i) => `<rect x="${x}" y="${70 + i * 4}" width="36" height="${34 - i * 4}" fill="${['#b0573a', '#3a6f8f', '#8f8a3a'][i]}"/>`).join('')}
    <g transform="translate(180 50)"><rect x="0" y="40" width="40" height="14" rx="3" fill="#ffb35c"/><rect x="16" y="0" width="8" height="42" fill="#5a6380"/><path d="M20 4 L70 4 L70 10 L24 10 Z" fill="#5a6380"/><line x1="66" y1="10" x2="66" y2="30" stroke="#222"/><rect x="56" y="30" width="22" height="16" fill="#3a6f8f"/><circle cx="8" cy="56" r="5" fill="#222"/><circle cx="32" cy="56" r="5" fill="#222"/></g>
    <g transform="translate(300 64)"><circle cx="10" cy="8" r="7" fill="#05070f"/><path d="M0 40 C0 22 3 15 10 15 C17 15 20 22 20 40 Z" fill="#05070f"/><rect x="16" y="20" width="18" height="14" fill="#8f8a3a" transform="rotate(-10 16 20)"/></g>`,
    `${floorGrad(id, '#222c46', '#0b101e')}${shadeGrad(id)}`);
}

const ECON_COL: Record<Economy, [string, string]> = {
  core: ['#3a6fae', '#7fb0e6'],
  mining: ['#8f5a3a', '#d9a06a'],
  agri: ['#4a8f5a', '#9be38a'],
  research: ['#5a3a8f', '#b48cff'],
  frontier: ['#8f3a3a', '#e8a06a'],
};

/** Station exterior with its host world below. */
export function stationExterior(economy: Economy, accent: string, seed: number): string {
  const id = uid('ext');
  const [p1, p2] = ECON_COL[economy];
  return wrap(`
    <rect width="400" height="150" fill="#060a16"/>
    ${stars(90, 400, 150, seed)}
    <circle cx="120" cy="260" r="190" fill="url(#${id}-pl)"/><circle cx="120" cy="260" r="190" fill="url(#${id}-shade)"/>
    <circle cx="120" cy="260" r="194" fill="none" stroke="${p2}" stroke-opacity="0.35" stroke-width="3"/>
    <g transform="translate(270 62)">
      <ellipse cx="0" cy="0" rx="76" ry="20" fill="none" stroke="#8a94ad" stroke-width="6"/>
      <ellipse cx="0" cy="0" rx="76" ry="20" fill="none" stroke="#c7cede" stroke-width="1.5" stroke-dasharray="6 5"/>
      ${[-1, 1].map((s) => `<line x1="${s * 76}" y1="0" x2="${s * 14}" y2="0" stroke="#5a6380" stroke-width="4"/>`).join('')}
      <rect x="-14" y="-34" width="28" height="68" rx="8" fill="url(#${id}-hub)"/>
      ${[-24, -12, 0, 12, 24].map((y) => `<rect x="-9" y="${y - 1}" width="18" height="2.5" rx="1" fill="#ffd38a" opacity="0.85"/>`).join('')}
      <rect x="-3" y="-50" width="6" height="16" fill="#8a94ad"/><circle cx="0" cy="-52" r="3" fill="${accent}"/>
      <rect x="40" y="-46" width="44" height="14" fill="#2a4a7a" stroke="#6fa8ff" stroke-width="0.8"/><rect x="-84" y="-46" width="44" height="14" fill="#2a4a7a" stroke="#6fa8ff" stroke-width="0.8"/>
      ${[0, 1, 2].map((k) => `<circle cx="${-60 + k * 60}" cy="${17 + (k % 2) * 3}" r="2" fill="${accent}"/>`).join('')}
    </g>
    <g transform="translate(150 40) rotate(-12)"><path d="M0 4 L10 0 L28 0 C34 0 36 2 38 4 C36 6 34 8 28 8 L10 8 Z" fill="#c7cede"/><ellipse cx="-2" cy="4" rx="3" ry="2" fill="#8fe9ff"/></g>`,
    `<radialGradient id="${id}-pl" cx="60%" cy="20%" r="80%"><stop offset="0" stop-color="${p2}"/><stop offset="1" stop-color="${p1}"/></radialGradient>
     <linearGradient id="${id}-hub" x1="0" x2="1"><stop offset="0" stop-color="#5a6380"/><stop offset="0.5" stop-color="#d7dce8"/><stop offset="1" stop-color="#3a4058"/></linearGradient>${shadeGrad(id)}`);
}

const PLANET: Record<BodyKind, { a: string; b: string; bands?: boolean; ring?: boolean; glow?: string }> = {
  star: { a: '#fff3c0', b: '#ffb347', glow: '#ffd38a' },
  rocky: { a: '#c9a27a', b: '#6b4a32' },
  superearth: { a: '#7fb0a0', b: '#2d5a5a' },
  gas: { a: '#e8c79a', b: '#9a6a3a', bands: true },
  ice: { a: '#b8e6ff', b: '#3a7aa8', bands: true },
  dwarf: { a: '#b0aaa0', b: '#5a5650' },
  moon: { a: '#c8c8d0', b: '#5a5a66' },
  belt: { a: '#a09080', b: '#504840' },
  whitedwarf: { a: '#ffffff', b: '#a8c8ff', glow: '#cfe0ff' },
  browndwarf: { a: '#a0503a', b: '#3a1a14', bands: true, glow: '#c0503a' },
  candidate: { a: '#8a94ad', b: '#2a3048' },
};

/** A planet (or other body) portrait for survey reports. */
export function planetArt(kind: BodyKind, seed: number): string {
  const id = uid('pl');
  const p = PLANET[kind];
  const r = rnd(seed + 1);
  let detail = '';
  if (p.bands) for (let i = 0; i < 7; i++) detail += `<ellipse cx="200" cy="${42 + i * 11 + r() * 4}" rx="70" ry="${2 + r() * 3}" fill="${i % 2 ? p.b : p.a}" opacity="0.35"/>`;
  else if (kind === 'belt') for (let i = 0; i < 60; i++) { const a = r() * Math.PI * 2; const d = 40 + r() * 70; detail += `<circle cx="${200 + Math.cos(a) * d * 1.6}" cy="${75 + Math.sin(a) * d * 0.35}" r="${r() * 2.4 + 0.6}" fill="${p.a}"/>`; }
  else if (!p.glow) for (let i = 0; i < 9; i++) detail += `<circle cx="${160 + r() * 80}" cy="${40 + r() * 70}" r="${3 + r() * 9}" fill="${p.b}" opacity="0.35"/>`;
  const body = kind === 'belt'
    ? `<circle cx="200" cy="75" r="12" fill="#ffd38a"/><circle cx="200" cy="75" r="30" fill="#ffd38a" opacity="0.15"/>${detail}`
    : `${p.glow ? `<circle cx="200" cy="75" r="80" fill="${p.glow}" opacity="0.18"/>` : ''}
       <clipPath id="${id}-c"><circle cx="200" cy="75" r="56"/></clipPath>
       <circle cx="200" cy="75" r="56" fill="url(#${id}-g)"/><g clip-path="url(#${id}-c)">${detail}</g>
       <circle cx="200" cy="75" r="56" fill="url(#${id}-shade)"/>
       ${kind === 'gas' && seed % 2 ? `<ellipse cx="200" cy="75" rx="96" ry="14" fill="none" stroke="${p.a}" stroke-opacity="0.6" stroke-width="5"/>` : ''}
       ${kind === 'superearth' || (kind === 'rocky' && seed % 3 === 0) ? `<circle cx="200" cy="75" r="59" fill="none" stroke="#8fe9ff" stroke-opacity="0.35" stroke-width="3"/>` : ''}`;
  return wrap(`<rect width="400" height="150" fill="#050914"/>${stars(70, 400, 150, seed + 7)}${body}`,
    `<radialGradient id="${id}-g" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="${p.a}"/><stop offset="1" stop-color="${p.b}"/></radialGradient>${shadeGrad(id)}`);
}
