// A constellation as seen from Earth: real star positions and figure lines (data/skychart), drawn as SVG.
import { SKY_FIGURES } from '../data/skychart';

/** Korean names of the constellations drawn. */
export const CON_NAME: Record<string, string> = {
  And: '안드로메다자리', Aql: '독수리자리', Aqr: '물병자리', Ari: '양자리', CMa: '큰개자리', CMi: '작은개자리', Car: '용골자리', Cas: '카시오페이아자리',
  Cen: '센타우루스자리', Cet: '고래자리', Cnc: '게자리', Cyg: '백조자리', Dra: '용자리', Eri: '에리다누스자리', Her: '헤르쿨레스자리', Hor: '시계자리', Ind: '인디언자리',
  Leo: '사자자리', Lib: '천칭자리', Lyr: '거문고자리', Oph: '뱀주인자리', Ori: '오리온자리', Peg: '페가수스자리', Per: '페르세우스자리', Pic: '화가자리', PsA: '남쪽물고기자리',
  Sco: '전갈자리', Ser: '뱀자리', Sgr: '궁수자리', Tau: '황소자리', Tuc: '큰부리새자리', UMa: '큰곰자리', UMi: '작은곰자리', Vir: '처녀자리',
};

const W = 1200, H = 450, RAD = Math.PI / 180;
const f1 = (n: number) => Math.round(n * 10) / 10;
const colour = (bv: number) => (bv < 0 ? '#a9c8ff' : bv < 0.3 ? '#dbe7ff' : bv < 0.8 ? '#fff6e0' : bv < 1.3 ? '#ffd9a0' : '#ffb07a');

/** `mark`: where the ship is now (right ascension in hours, declination in degrees), when it lies in this part of the sky. */
export function constellationArt(con: string, mark?: { ra: number; dec: number; name: string }): string {
  const fig = SKY_FIGURES[con];
  if (!fig) return '';
  const [ra0, dec0] = fig.c;
  // stereographic projection round the figure's centre; east is left, as when looking up from Earth
  const proj = (ra: number, dec: number): [number, number] | null => {
    const da = (ra - ra0) * RAD, d = dec * RAD, d0 = dec0 * RAD;
    const cosc = Math.sin(d0) * Math.sin(d) + Math.cos(d0) * Math.cos(d) * Math.cos(da);
    if (cosc < -0.2) return null;
    const k = 2 / (1 + cosc);
    return [-k * Math.cos(d) * Math.sin(da), -k * (Math.cos(d0) * Math.sin(d) - Math.sin(d0) * Math.cos(d) * Math.cos(da))];
  };
  const lines = fig.l.map((l) => Array.from({ length: l.length / 2 }, (_, i) => proj(l[i * 2], l[i * 2 + 1])).filter((p) => p !== null));
  const pts = lines.flat();
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const scale = Math.min((W - 260) / (x1 - x0 || 0.01), (H - 110) / (y1 - y0 || 0.01), 2600);
  const at = (p: [number, number]): [number, number] => [f1(W / 2 + (p[0] - (x0 + x1) / 2) * scale), f1(H / 2 - 6 + (p[1] - (y0 + y1) / 2) * scale)];
  let stars = '';
  for (let i = 0; i < fig.s.length; i += 4) {
    const p = proj(fig.s[i], fig.s[i + 1]);
    if (!p) continue;
    const [x, y] = at(p);
    if (x < 0 || x > W || y < 0 || y > H) continue;
    const r = f1(Math.max(1.3, 7.2 - fig.s[i + 2] * 1.25));
    const c = colour(fig.s[i + 3]);
    stars += `${r > 4 ? `<circle cx="${x}" cy="${y}" r="${f1(r * 2.6)}" fill="${c}" opacity=".16"/>` : ''}<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
  }
  let here = '';
  const mp = mark && proj(mark.ra * 15, mark.dec);
  if (mark && mp) {
    const [x, y] = at(mp);
    if (x > 20 && x < W - 20 && y > 20 && y < H - 20) {
      const left = x > W * 0.7;
      here = `<circle cx="${x}" cy="${y}" r="15" fill="none" stroke="#ffc46b" stroke-width="2.5"/><path d="M${x} ${y - 24}v9M${x} ${y + 15}v9M${x - 24} ${y}h9M${x + 15} ${y}h9" stroke="#ffc46b" stroke-width="2.5"/>
        <text x="${left ? x - 32 : x + 32}" y="${y + 8}" text-anchor="${left ? 'end' : 'start'}" fill="#ffc46b" font-size="25" stroke="#050b1a" stroke-width="5" paint-order="stroke">${mark.name}</text>`;
    }
  }
  const name = CON_NAME[con] ?? con;
  return `<svg class="con-art" viewBox="0 0 ${W} ${H}" role="img" aria-label="지구에서 본 ${name}" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
    <defs><radialGradient id="con-bg" cx="50%" cy="42%" r="75%"><stop offset="0" stop-color="#14264d"/><stop offset=".6" stop-color="#0a1430"/><stop offset="1" stop-color="#050b1a"/></radialGradient></defs>
    <rect width="${W}" height="${H}" fill="url(#con-bg)"/>
    ${lines.map((l) => `<path d="M${l.map((p) => at(p).join(' ')).join('L')}" fill="none" stroke="#5ee7ff" stroke-opacity=".5" stroke-width="2"/>`).join('')}${stars}${here}
    <text x="34" y="${H - 28}" fill="#9fdcf0" font-size="26" stroke="#050b1a" stroke-width="5" paint-order="stroke">${name}<tspan fill="#7f93b8" font-size="20" dx="12">지구의 밤하늘에서 본 모습</tspan></text></svg>`;
}
