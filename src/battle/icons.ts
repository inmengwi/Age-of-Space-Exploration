// Token pictures for machines in battle, drawn to match the 120×120 face portraits.
import { portrait } from '../art/portraits';

const wrap = (id: string, bg: string, body: string) => `<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg" role="img">
  <defs><radialGradient id="${id}" cx="50%" cy="35%" r="70%"><stop offset="0" stop-color="${bg}"/><stop offset="1" stop-color="#0a0f1d"/></radialGradient></defs>
  <circle cx="60" cy="60" r="60" fill="url(#${id})"/>${body}</svg>`;

const ICONS: Record<string, (id: string) => string> = {
  drone: (id) => wrap(id, '#4a2a3a', `
    <ellipse cx="60" cy="40" rx="40" ry="6" fill="#2a2f3a"/><ellipse cx="60" cy="40" rx="40" ry="6" fill="none" stroke="#8a94ad" stroke-width="1.5" stroke-dasharray="6 4"/>
    <rect x="57" y="40" width="6" height="14" fill="#5a6276"/>
    <circle cx="60" cy="70" r="24" fill="#3a4052"/><circle cx="60" cy="70" r="24" fill="none" stroke="#8a94ad" stroke-width="2"/>
    <circle cx="60" cy="70" r="11" fill="#1a0a10"/><circle cx="60" cy="70" r="7" fill="#ff4a5a"/><circle cx="57" cy="67" r="2.4" fill="#ffd0d4"/>
    <path d="M36 82 L26 96 M84 82 L94 96" stroke="#5a6276" stroke-width="4" stroke-linecap="round"/>`),
  mech: (id) => wrap(id, '#3a3a2a', `
    <rect x="22" y="78" width="76" height="40" rx="8" fill="#4a4e5a"/><rect x="30" y="86" width="60" height="6" fill="#d8a920"/>
    <rect x="34" y="28" width="52" height="46" rx="10" fill="#5a6070"/><rect x="34" y="28" width="52" height="10" rx="5" fill="#7a8292"/>
    <rect x="40" y="46" width="40" height="12" rx="4" fill="#120a06"/><rect x="44" y="49" width="32" height="6" rx="3" fill="#ffb347"/>
    <rect x="56" y="16" width="8" height="14" fill="#4a4e5a"/><circle cx="60" cy="14" r="4" fill="#ff6a5a"/>`),
  sentinel: (id) => wrap(id, '#3a2a5a', `
    <circle cx="60" cy="60" r="40" fill="none" stroke="#c9b6ff" stroke-width="5" opacity="0.85"/>
    <circle cx="60" cy="60" r="48" fill="none" stroke="#8fe9ff" stroke-width="1.5" stroke-dasharray="3 7" opacity="0.8"/>
    <path d="M60 26 L82 60 L60 94 L38 60 Z" fill="#2a2240" stroke="#c9b6ff" stroke-width="2"/>
    <circle cx="60" cy="60" r="12" fill="#ffffff"/><circle cx="60" cy="60" r="20" fill="#c9b6ff" opacity="0.35"/>`),
  turret: (id) => wrap(id, '#2a4a3a', `
    <path d="M40 100 L60 74 L80 100" stroke="#8a94ad" stroke-width="6" fill="none" stroke-linecap="round"/>
    <circle cx="60" cy="66" r="18" fill="#d8a920"/><rect x="58" y="34" width="34" height="12" rx="4" fill="#4a4e5a" transform="rotate(-20 60 60)"/>
    <circle cx="60" cy="66" r="7" fill="#1a1a1a"/><circle cx="60" cy="66" r="3" fill="#7dffb0"/>`),
};

let seq = 0;

export function tokenFace(face: string): string {
  const icon = ICONS[face];
  if (icon) return icon(`ic${face}${seq++}`);
  return portrait(face) ?? wrap(`ic${seq++}`, '#333', '');
}
