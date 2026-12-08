// Battle maps, 14×9. Legend:
//   #  wall          .  floor        c  cover (+20 evasion, +1 defence)
//   h  hazard (4 damage at the start of its side's turn)       v  open space (only fliers)
//   x  exit (escape missions)        P  ally start   E  enemy start   B  boss start

export type Theme = 'ship' | 'den' | 'derelict' | 'ruins' | 'alley' | 'hangar' | 'bar';

export interface MapDef {
  name: string;
  theme: Theme;
  rows: string[];
}

export const MAPS: Record<string, MapDef> = {
  ship_hold: {
    name: '여명호 화물칸',
    theme: 'ship',
    rows: [
      '##############',
      '#P...c....c.E#',
      '#P..##..#...E#',
      '#....c..#..c.#',
      '#P.....h.....v',
      '#P.c....#.c..#',
      '#P..##..#...E#',
      '#....c.....cE#',
      '##############',
    ],
  },
  den: {
    name: '소행성 속 해적 아지트',
    theme: 'den',
    rows: [
      '##############',
      '#P..c...##...#',
      '#P.....c..E..#',
      '##..hh.....cB#',
      '#P..hh..c..E.#',
      '#....c....##.#',
      '#P..##..E....#',
      '#P......c..E.#',
      '##############',
    ],
  },
  derelict: {
    name: '버려진 난파선',
    theme: 'derelict',
    rows: [
      '##############',
      '#P..vv....c.E#',
      '#P..vv..#...E#',
      '#Pc.....#..vv#',
      '#P...c..h..vv#',
      '#.......#.cE.#',
      '#P.cvv..#..E.#',
      '#...vv..c...E#',
      '##############',
    ],
  },
  ruins: {
    name: '이름 없는 유적',
    theme: 'ruins',
    rows: [
      '##############',
      '#P..c..##..c.#',
      '#P.....##...E#',
      '#..c..h..h...#',
      '#P...c....B..#',
      '#..c..h..h..E#',
      '#P.....##...E#',
      '#P..c..##..cE#',
      '##############',
    ],
  },
  alley: {
    name: '정거장 뒷골목',
    theme: 'alley',
    rows: [
      '##############',
      '#E..c..##..cE#',
      '#....P.##....#',
      '#.c..P....c..#',
      '##...P..hh..##',
      '#.c..P....c..#',
      '#.....P##....#',
      '#E..c..##..cE#',
      '##############',
    ],
  },
  hangar: {
    name: '검문 격납고',
    theme: 'hangar',
    rows: [
      '##############',
      '#P..c..E...c.x',
      '#P..c.....#..x',
      '#...##..c.#..#',
      '#P.....E.....#',
      '#...##..c.#..#',
      '#P..c.....#..x',
      '#P..c..E...c.x',
      '##############',
    ],
  },
  bar: {
    name: '주점 「마지막 정박」',
    theme: 'bar',
    rows: [
      '##############',
      '#..c..cc..c..#',
      '#P.........E.#',
      '#P..c....c..E#',
      '#P..cc..cc...#',
      '#P..c....c..E#',
      '#P.........E.#',
      '#..c..cc..c..#',
      '##############',
    ],
  },
};
