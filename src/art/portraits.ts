// Hand-built SVG portraits. Each face shares one construction (head, ears, eyes,
// brows, nose, mouth, shoulders) and differs in hair, outfit and accessories.

interface Face {
  bg: string; // background colour
  skin: string;
  skinShade: string;
  hair: string;
  hairBack?: string; // path drawn behind the head
  hairFront: string; // path drawn over the forehead
  outfit: string;
  outfitExtra?: string; // svg drawn over the shoulders
  eyes?: 'open' | 'big' | 'closed' | 'narrow';
  brows?: 'flat' | 'soft' | 'stern' | 'raised';
  mouth?: 'neutral' | 'smile' | 'grin' | 'smirk' | 'open';
  head?: { rx: number; ry: number };
  extra?: string; // svg drawn last (glasses, scars, clips)
  holo?: boolean; // recorded message: blue hologram
}

const EYES = {
  open: (c: string) => `<ellipse cx="51" cy="57" rx="2.6" ry="3.2" fill="${c}"/><ellipse cx="69" cy="57" rx="2.6" ry="3.2" fill="${c}"/><circle cx="52" cy="56" r="0.9" fill="#fff"/><circle cx="70" cy="56" r="0.9" fill="#fff"/>`,
  big: (c: string) => `<ellipse cx="51" cy="57" rx="3.2" ry="4.2" fill="${c}"/><ellipse cx="69" cy="57" rx="3.2" ry="4.2" fill="${c}"/><circle cx="52.2" cy="55.6" r="1.3" fill="#fff"/><circle cx="70.2" cy="55.6" r="1.3" fill="#fff"/>`,
  closed: (c: string) => `<path d="M47 57 Q51 60 55 57" stroke="${c}" stroke-width="1.6" fill="none" stroke-linecap="round"/><path d="M65 57 Q69 60 73 57" stroke="${c}" stroke-width="1.6" fill="none" stroke-linecap="round"/>`,
  narrow: (c: string) => `<path d="M47 57 Q51 55 55 57 Q51 58.6 47 57Z" fill="${c}"/><path d="M65 57 Q69 55 73 57 Q69 58.6 65 57Z" fill="${c}"/>`,
};
const BROWS = {
  flat: 'M46 50 L56 50 M64 50 L74 50',
  soft: 'M46 51 Q51 48 56 50 M64 50 Q69 48 74 51',
  stern: 'M46 49 L56 51.5 M64 51.5 L74 49',
  raised: 'M46 49 Q51 45.5 56 48.5 M64 48.5 Q69 45.5 74 49',
};
const MOUTH = {
  neutral: '<path d="M55 71 Q60 72.2 65 71" stroke="#7a3e34" stroke-width="1.6" fill="none" stroke-linecap="round"/>',
  smile: '<path d="M54 70 Q60 75 66 70" stroke="#7a3e34" stroke-width="1.7" fill="none" stroke-linecap="round"/>',
  grin: '<path d="M53 69 Q60 77 67 69 Z" fill="#6b2f2a"/><path d="M54.5 69.6 L65.5 69.6 L64.5 71.2 L55.5 71.2 Z" fill="#fff"/>',
  smirk: '<path d="M54 71 Q61 72 66 68.5" stroke="#7a3e34" stroke-width="1.7" fill="none" stroke-linecap="round"/>',
  open: '<path d="M55 69.5 Q60 75 65 69.5 Z" fill="#6b2f2a"/>',
};

function face(id: string, f: Face): string {
  const head = f.head ?? { rx: 22, ry: 26 };
  const eyeCol = f.holo ? '#dffbff' : '#1b1d2b';
  const holoDefs = f.holo
    ? `<pattern id="${id}-scan" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="2" fill="rgba(160,240,255,0.10)"/></pattern>`
    : '';
  const body = `
    ${f.hairBack ? `<path d="${f.hairBack}" fill="${f.hair}"/>` : ''}
    <path d="M14 122 C18 98 38 89 60 89 C82 89 102 98 106 122 Z" fill="${f.outfit}"/>
    ${f.outfitExtra ?? ''}
    <path d="M51 74 h18 v14 q-9 6 -18 0 Z" fill="${f.skinShade}"/>
    <ellipse cx="${60 - head.rx}" cy="58" rx="3.6" ry="5" fill="${f.skinShade}"/>
    <ellipse cx="${60 + head.rx}" cy="58" rx="3.6" ry="5" fill="${f.skinShade}"/>
    <ellipse cx="60" cy="55" rx="${head.rx}" ry="${head.ry}" fill="${f.skin}"/>
    <ellipse cx="60" cy="${55 + head.ry * 0.55}" rx="${head.rx * 0.8}" ry="${head.ry * 0.35}" fill="${f.skinShade}" opacity="0.35"/>
    ${EYES[f.eyes ?? 'open'](eyeCol)}
    <path d="${BROWS[f.brows ?? 'soft']}" stroke="${f.holo ? '#dffbff' : f.hair}" stroke-width="2.2" stroke-linecap="round" fill="none"/>
    <path d="M60 59 Q58 65 60.5 66" stroke="${f.skinShade}" stroke-width="1.6" fill="none" stroke-linecap="round"/>
    ${MOUTH[f.mouth ?? 'neutral']}
    <path d="${f.hairFront}" fill="${f.hair}"/>
    ${f.extra ?? ''}`;
  return `<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg" role="img">
    <defs>
      <radialGradient id="${id}-bg" cx="50%" cy="35%" r="70%"><stop offset="0" stop-color="${f.bg}"/><stop offset="1" stop-color="#0a0f1d"/></radialGradient>
      <clipPath id="${id}-clip"><circle cx="60" cy="60" r="60"/></clipPath>
      ${holoDefs}
    </defs>
    <g clip-path="url(#${id}-clip)">
      <rect width="120" height="120" fill="url(#${id}-bg)"/>
      <g ${f.holo ? 'opacity="0.85"' : ''}>${body}</g>
      ${f.holo ? `<rect width="120" height="120" fill="url(#${id}-scan)"/>` : ''}
    </g>
  </svg>`;
}

const HOLO = { skin: '#7fd8f0', skinShade: '#4aa9cc', hair: '#3c8fb8', outfit: '#2c6f95', bg: '#1b6d8f', holo: true };

const FACES: Record<string, Face> = {
  seoyun: {
    bg: '#2f6f9e', skin: '#f1c7a6', skinShade: '#d9a582', hair: '#1d2440',
    hairBack: 'M36 50 C34 27 46 19 60 19 C76 19 88 29 86 52 L88 80 C80 84 74 82 72 76 L48 76 C46 82 40 84 32 80 Z',
    hairFront: 'M37 50 C38 30 52 25 64 27 C76 29 85 38 84 52 C77 42 67 37 57 39 C49 41 42 45 37 50 Z',
    outfit: '#24324f',
    outfitExtra: '<path d="M44 92 L60 108 L76 92" stroke="#3d5278" stroke-width="3" fill="none"/><circle cx="88" cy="104" r="6" fill="#6fc3ff"/><path d="M85 104 l3 -3 l3 3 l-3 3 z" fill="#24324f"/>',
    brows: 'flat', mouth: 'neutral', eyes: 'narrow',
    extra: '<path d="M73 64 l5 2" stroke="#c98f74" stroke-width="1.2" stroke-linecap="round"/>',
  },
  miro: {
    bg: '#9e5a1f', skin: '#e3a77f', skinShade: '#c78860', hair: '#7a3f1a',
    hairFront: 'M36 52 C33 30 46 17 62 19 C79 19 89 32 84 52 L80 41 L76 47 L72 36 L66 45 L60 33 L54 45 L48 35 L44 47 L40 40 Z',
    outfit: '#8a4a1c',
    outfitExtra: '<path d="M30 122 L40 96 L48 96 L44 122 Z M90 122 L80 96 L72 96 L76 122 Z" fill="#5d3214"/><path d="M48 92 Q60 98 72 92 L72 100 Q60 104 48 100 Z" fill="#9aa3b5"/>',
    brows: 'raised', mouth: 'grin', eyes: 'open',
    extra: '<rect x="36" y="36" width="48" height="5" rx="2.5" fill="#3b2a20"/><circle cx="50" cy="38.5" r="6" fill="#2b2b33" stroke="#c9a46a" stroke-width="1.5"/><circle cx="70" cy="38.5" r="6" fill="#2b2b33" stroke="#c9a46a" stroke-width="1.5"/><circle cx="50" cy="38.5" r="3.8" fill="#ffb35c" opacity="0.8"/><circle cx="70" cy="38.5" r="3.8" fill="#ffb35c" opacity="0.8"/><path d="M42 66 q4 -1 6 2" stroke="#5a3a2a" stroke-width="2" opacity="0.5" fill="none" stroke-linecap="round"/>',
  },
  elias: {
    bg: '#3f7e3a', skin: '#f3d2b5', skinShade: '#d8b092', hair: '#b4834f',
    hairBack: 'M38 50 C36 28 50 20 62 21 C78 22 87 34 83 56 L80 64 L40 64 Z',
    hairFront: 'M38 50 C36 30 50 22 62 24 C76 24 86 34 82 52 C80 44 76 38 70 36 C68 42 60 44 54 40 C50 44 44 46 38 50 Z',
    outfit: '#6b4b33',
    outfitExtra: '<path d="M42 90 Q60 100 78 90 L80 98 Q60 108 40 98 Z" fill="#5a9e4b"/><path d="M66 98 L70 120 L60 120 Z" fill="#4c8a3e"/>',
    brows: 'raised', mouth: 'open', eyes: 'open',
    extra: '<circle cx="51" cy="57" r="7" fill="rgba(200,230,255,0.15)" stroke="#3a3a44" stroke-width="1.6"/><circle cx="69" cy="57" r="7" fill="rgba(200,230,255,0.15)" stroke="#3a3a44" stroke-width="1.6"/><path d="M58 57 Q60 55 62 57" stroke="#3a3a44" stroke-width="1.6" fill="none"/>',
  },
  noa: {
    bg: '#9e3f7a', skin: '#f6d0bd', skinShade: '#ddae98', hair: '#4a2a4f', head: { rx: 20, ry: 23 },
    hairBack: 'M35 52 C33 28 46 19 60 19 C76 19 89 30 85 56 L90 104 L72 98 L48 98 L30 104 Z',
    hairFront: 'M39 51 C40 33 52 27 60 27 C70 27 80 33 81 51 C76 45 72 41 66 43 L62 36 L58 43 C50 41 44 45 39 51 Z',
    outfit: '#c4508f',
    outfitExtra: '<path d="M40 96 Q60 84 80 96" stroke="#e07ab2" stroke-width="4" fill="none"/><circle cx="54" cy="104" r="1.6" fill="#ffe0f0"/><circle cx="66" cy="104" r="1.6" fill="#ffe0f0"/>',
    brows: 'soft', mouth: 'smile', eyes: 'big',
    extra: '<path d="M76 34 l2 4.2 4.6 0.6 -3.4 3.2 0.9 4.6 -4.1 -2.3 -4.1 2.3 0.9 -4.6 -3.4 -3.2 4.6 -0.6 Z" fill="#f28bd3" stroke="#fff" stroke-width="0.6"/><ellipse cx="46" cy="65" rx="3.6" ry="2" fill="#f28bb0" opacity="0.45"/><ellipse cx="74" cy="65" rx="3.6" ry="2" fill="#f28bb0" opacity="0.45"/><path d="M80 40 C86 46 88 54 84 62" stroke="#c66fa8" stroke-width="2" fill="none" opacity="0.6"/>',
  },
  bori: {
    bg: '#6b4f8f', skin: '#e9c3a3', skinShade: '#cfa486', hair: '#cfd0d8',
    hairBack: 'M40 44 C40 26 52 20 60 20 C70 20 80 26 80 44 Z',
    hairFront: 'M38 48 C38 30 50 24 60 24 C72 24 82 30 82 48 C76 38 68 34 60 34 C52 34 44 38 38 48 Z',
    outfit: '#5a3f7a',
    outfitExtra: '<path d="M22 122 C30 100 44 94 60 102 C76 94 90 100 98 122 Z" fill="#7a5aa0"/>',
    brows: 'soft', mouth: 'smile', eyes: 'closed',
    extra: '<circle cx="60" cy="18" r="9" fill="#cfd0d8"/><path d="M44 63 q3 2 6 0 M70 63 q3 2 6 0 M52 76 q8 3 16 0" stroke="#b98a6e" stroke-width="1" fill="none"/>',
  },
  osei: {
    bg: '#8f3a2a', skin: '#6b4630', skinShade: '#53341f', hair: '#d9d9d9',
    hairFront: 'M39 46 C40 30 50 26 60 26 C72 26 80 30 81 46 C76 38 68 35 60 35 C52 35 44 38 39 46 Z',
    outfit: '#a8402c',
    outfitExtra: '<path d="M44 90 L60 112 L76 90 L70 89 L60 102 L50 89 Z" fill="#e8c46a"/>',
    brows: 'raised', mouth: 'smile', eyes: 'open',
    extra: '<rect x="44" y="52" width="13" height="9" rx="2" fill="none" stroke="#e8c46a" stroke-width="1.5"/><rect x="63" y="52" width="13" height="9" rx="2" fill="none" stroke="#e8c46a" stroke-width="1.5"/><path d="M57 56 h6" stroke="#e8c46a" stroke-width="1.5"/><path d="M44 58 Q36 80 46 92" stroke="#e8c46a" stroke-width="0.8" fill="none"/>',
  },
  ryu: {
    bg: '#2a3f6b', skin: '#e9bf9b', skinShade: '#cc9e7b', hair: '#1a1a22',
    hairFront: 'M38 52 C37 40 40 36 44 34 L76 34 C80 36 83 40 82 52 C80 46 78 44 76 43 L44 43 C42 44 40 46 38 52 Z',
    outfit: '#1f2c4d',
    outfitExtra: '<rect x="20" y="98" width="20" height="5" rx="2" fill="#d9b44a"/><rect x="80" y="98" width="20" height="5" rx="2" fill="#d9b44a"/><path d="M52 92 L60 100 L68 92" stroke="#d9b44a" stroke-width="2" fill="none"/>',
    brows: 'stern', mouth: 'neutral', eyes: 'narrow',
    extra: '<path d="M34 36 C36 22 48 16 60 16 C72 16 84 22 86 36 Z" fill="#1f2c4d"/><rect x="32" y="33" width="56" height="6" rx="3" fill="#141d36"/><circle cx="60" cy="27" r="4" fill="#d9b44a"/>',
  },
  jin: {
    bg: '#5a3f8f', skin: '#d9a37e', skinShade: '#bd8560', hair: '#e8e8f0',
    hairBack: 'M30 60 C26 26 44 12 60 12 C78 12 96 26 90 60 L96 110 L24 110 Z',
    hairFront: 'M40 50 C42 34 52 30 62 30 C70 30 78 34 80 44 C72 40 64 40 56 44 C50 46 44 48 40 50 Z',
    outfit: '#2e2240',
    brows: 'stern', mouth: 'smirk', eyes: 'narrow',
    extra: '<path d="M30 60 C26 26 44 12 60 12 C78 12 96 26 90 60 C88 40 76 26 60 26 C44 26 32 40 30 60 Z" fill="#3a2a55"/><path d="M64 46 L76 66" stroke="#9c5f4a" stroke-width="1.8" stroke-linecap="round"/><circle cx="69" cy="57" r="3.4" fill="#b48cff"/><circle cx="69" cy="57" r="6" fill="#b48cff" opacity="0.25"/>',
  },
  kang: {
    ...HOLO,
    hairFront: 'M38 50 C38 34 48 28 60 28 C72 28 82 34 82 50 C78 42 70 38 60 38 C50 38 42 42 38 50 Z',
    outfitExtra: '<path d="M46 92 L60 106 L74 92" stroke="#9fe8ff" stroke-width="2" fill="none"/>',
    brows: 'flat', mouth: 'smile', eyes: 'open',
    extra: '<path d="M40 62 C42 80 52 86 60 86 C68 86 78 80 80 62 C76 72 70 76 60 76 C50 76 44 72 40 62 Z" fill="#3c8fb8"/><path d="M34 36 C36 22 48 17 60 17 C72 17 84 22 86 36 Z" fill="#2c6f95"/><rect x="32" y="33" width="56" height="5" rx="2.5" fill="#1f5b7d"/>',
  },
  harin: {
    ...HOLO,
    hairBack: 'M35 52 C33 28 46 19 60 19 C76 19 89 30 85 56 L88 100 L32 100 Z',
    hairFront: 'M38 50 C40 32 52 26 62 26 C74 27 82 36 82 50 C74 40 64 36 54 40 C48 42 42 46 38 50 Z',
    brows: 'soft', mouth: 'smile', eyes: 'open',
  },
  fleet: {
    ...HOLO,
    hairFront: 'M38 52 C37 40 40 36 44 34 L76 34 C80 36 83 40 82 52 C80 46 78 44 76 43 L44 43 C42 44 40 46 38 52 Z',
    brows: 'stern', mouth: 'neutral', eyes: 'narrow',
    extra: '<path d="M34 36 C36 22 48 16 60 16 C72 16 84 22 86 36 Z" fill="#2c6f95"/><rect x="32" y="33" width="56" height="6" rx="3" fill="#1f5b7d"/>',
  },
  mina: {
    bg: '#2f7e8f', skin: '#f0c9a8', skinShade: '#d6a888', hair: '#2a1d18',
    hairBack: 'M38 50 C36 28 50 20 60 20 C74 20 86 28 84 50 L84 70 L36 70 Z',
    hairFront: 'M38 48 C40 32 52 26 62 26 C72 26 82 32 82 46 C76 40 70 38 62 40 L58 34 C52 38 44 42 38 48 Z',
    outfit: '#e8eef5', outfitExtra: '<path d="M54 90 L60 104 L66 90" fill="#3c8f9e"/>',
    brows: 'soft', mouth: 'smile', eyes: 'open',
    extra: '<circle cx="60" cy="18" r="7" fill="#2a1d18"/>',
  },
  thug: {
    bg: '#5a4a3a', skin: '#c79572', skinShade: '#a8775a', hair: '#2a2420', head: { rx: 24, ry: 26 },
    hairFront: 'M37 44 C40 32 50 28 60 28 C70 28 80 32 83 44 C76 38 68 36 60 36 C52 36 44 38 37 44 Z',
    outfit: '#3a3330', brows: 'stern', mouth: 'smirk', eyes: 'narrow',
    extra: '<path d="M42 66 C44 80 52 84 60 84 C68 84 76 80 78 66 C74 74 68 76 60 76 C52 76 46 74 42 66 Z" fill="#2a2420" opacity="0.6"/>',
  },
  captain: {
    bg: '#4a5a6b', skin: '#e0b090', skinShade: '#c49070', hair: '#6b6b70',
    hairFront: 'M38 50 C38 34 48 28 60 28 C72 28 82 34 82 50 C78 42 70 38 60 38 C50 38 42 42 38 50 Z',
    outfit: '#4a4036', brows: 'raised', mouth: 'grin', eyes: 'closed',
    extra: '<path d="M30 40 C34 24 48 18 60 18 C72 18 86 24 90 40 Z" fill="#5a4a36"/><ellipse cx="60" cy="40" rx="34" ry="5" fill="#4a3c2c"/><ellipse cx="47" cy="65" rx="4" ry="2.2" fill="#d97a6a" opacity="0.5"/><ellipse cx="73" cy="65" rx="4" ry="2.2" fill="#d97a6a" opacity="0.5"/>',
  },
  pirate: {
    bg: '#3a2a4f', skin: '#d0a07c', skinShade: '#b0805e', hair: '#1a1420',
    hairFront: 'M36 46 C38 30 50 24 60 24 C72 24 82 30 84 46 Z',
    outfit: '#2a1f35', brows: 'stern', mouth: 'grin', eyes: 'narrow',
    extra: '<path d="M34 44 C38 26 50 20 60 20 C72 20 84 26 86 44 L60 40 Z" fill="#8a2a3a"/><rect x="44" y="52" width="14" height="10" rx="3" fill="#111"/><path d="M38 50 L82 46" stroke="#111" stroke-width="1.5"/>',
  },
  hero: {
    bg: '#2a4a7a', skin: '#e4b896', skinShade: '#c69474', hair: '#2a2430',
    hairFront: 'M37 48 C37 32 48 26 60 26 C73 26 83 32 83 48 C80 40 74 35 66 34 C60 40 48 42 37 48 Z',
    outfit: '#1c2a48', brows: 'flat', mouth: 'neutral', eyes: 'open',
    outfitExtra: '<path d="M44 92 L60 112 L76 92" stroke="#c9a24a" stroke-width="3" fill="none"/><rect x="20" y="100" width="16" height="5" rx="2" fill="#c9a24a"/><rect x="84" y="100" width="16" height="5" rx="2" fill="#c9a24a"/><circle cx="60" cy="106" r="3" fill="#8fe9ff"/>',
  },
  boss: {
    bg: '#5a1f2a', skin: '#b98262', skinShade: '#9a6448', hair: '#d8d0c8', head: { rx: 24, ry: 27 },
    hairBack: 'M34 60 C30 34 44 22 60 22 C76 22 90 34 86 60 C84 46 76 38 60 38 C44 38 36 46 34 60 Z',
    hairFront: 'M36 44 C40 30 50 26 60 26 C70 26 80 30 84 44 C76 36 68 34 60 34 C52 34 44 36 36 44 Z',
    outfit: '#6a1a24', brows: 'stern', mouth: 'smirk', eyes: 'narrow',
    outfitExtra: '<path d="M22 104 C34 96 46 94 60 94 C74 94 86 96 98 104" stroke="#d8b04a" stroke-width="3" fill="none"/>',
    extra: '<path d="M68 44 L76 70" stroke="#7a3a30" stroke-width="2.4" stroke-linecap="round"/><path d="M46 68 C50 74 56 76 60 76 C64 76 70 74 74 68 C70 80 50 80 46 68 Z" fill="#d8d0c8"/><circle cx="83" cy="62" r="3" fill="#d8b04a"/>',
  },
  soldier: {
    bg: '#2a3a4a', skin: '#d8ac8a', skinShade: '#b88c6a', hair: '#1a2230',
    hairFront: 'M36 46 C36 28 48 20 60 20 C72 20 84 28 84 46 L84 50 L36 50 Z',
    outfit: '#3a4a5e', brows: 'flat', mouth: 'neutral', eyes: 'open',
    outfitExtra: '<rect x="30" y="96" width="60" height="26" rx="6" fill="#2a3646"/><rect x="52" y="100" width="16" height="6" rx="2" fill="#6fa8ff"/>',
    extra: '<path d="M34 50 C34 26 48 16 60 16 C72 16 86 26 86 50 Z" fill="#4a5a70"/><rect x="38" y="48" width="44" height="14" rx="6" fill="#8fe9ff" opacity="0.55"/><rect x="38" y="48" width="44" height="4" rx="2" fill="#ffffff" opacity="0.35"/>',
  },
  scav: {
    bg: '#4a3a24', skin: '#c49a74', skinShade: '#a47a56', hair: '#3a2a1a',
    hairFront: 'M36 46 C38 30 50 24 60 24 C72 24 82 30 84 46 Z',
    outfit: '#4a3a2a', brows: 'stern', mouth: 'neutral', eyes: 'narrow',
    extra: '<path d="M30 42 C36 22 50 16 60 16 C72 16 86 22 90 44 L84 50 C80 36 70 32 60 32 C50 32 40 36 36 50 Z" fill="#5a4630"/><rect x="40" y="50" width="40" height="12" rx="6" fill="#1a1a1a"/><circle cx="50" cy="56" r="5" fill="#ffb347" opacity="0.8"/><circle cx="70" cy="56" r="5" fill="#ffb347" opacity="0.8"/><path d="M42 68 Q60 84 78 68 L78 80 Q60 90 42 80 Z" fill="#3a3a3a"/>',
  },
};

/** Which portrait to show for a speaker name used in the story. */
const SPEAKER_FACE: Record<string, string> = {
  '보리 할머니': 'bori', '아다 오세이 학장': 'osei', '화성 성간학회 서신': 'osei', '류 중령': 'ryu', '진 카스텔': 'jin',
  '강도현 (기록)': 'kang', '하린 (기록)': 'harin', '아스트라 함장 (기록)': 'fleet', '연구원 미나': 'mina',
  '고리상회 수금원': 'thug', '술 취한 화물선 선장': 'captain', '광산선 "도토리"': 'captain', '해적': 'pirate', '연합 보안대원': 'soldier', '함장': 'hero',
};

const cache: Record<string, string> = {};
let seq = 0;

/** SVG markup for a crew id or story speaker name, or undefined if none fits. */
export function portrait(who: string): string | undefined {
  const key = FACES[who] ? who : SPEAKER_FACE[who];
  if (!key) return undefined;
  // ids inside one SVG must be unique on the page, so each call gets a fresh prefix
  const svg = (cache[key] ??= face(`__ID__`, FACES[key]));
  return svg.replaceAll('__ID__', `pf${key}${seq++}`);
}
