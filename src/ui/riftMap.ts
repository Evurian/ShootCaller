/** Coordinate-based layout of the Summoner's Rift minimap (viewBox 0 0 400 400). Presentation only. */

export type Lane = 'top' | 'mid' | 'bot';
export type Team = 'ally' | 'enemy';
export type Tier = 'outer' | 'inner' | 'inhibitor';

export interface TowerSlot {
  team: Team;
  lane: Lane;
  tier: Tier;
  x: number;
  y: number;
}

export const TOWERS_PER_TEAM = 9;

const LANES: Lane[] = ['top', 'mid', 'bot'];
const TIERS: Tier[] = ['outer', 'inner', 'inhibitor'];

/** Ally (blue) base is bottom-left; the enemy layout is its point reflection with TOP and BOT swapped. */
const ALLY_XY: Record<Lane, Record<Tier, [number, number]>> = {
  top: { outer: [56, 150], inner: [56, 220], inhibitor: [56, 285] },
  mid: { outer: [177, 223], inner: [142, 258], inhibitor: [108, 292] },
  bot: { outer: [250, 344], inner: [180, 344], inhibitor: [115, 344] },
};

const OTHER_LANE: Record<Lane, Lane> = { top: 'bot', mid: 'mid', bot: 'top' };

/** Outer towers fall first, inhibitor towers last. */
export const DESTRUCTION_ORDER: { lane: Lane; tier: Tier }[] = TIERS.flatMap((tier) => LANES.map((lane) => ({ lane, tier })));

export function towerSlots(team: Team): TowerSlot[] {
  return DESTRUCTION_ORDER.map(({ lane, tier }) => {
    if (team === 'ally') {
      const [x, y] = ALLY_XY[lane][tier];
      return { team, lane, tier, x, y };
    }
    const [x, y] = ALLY_XY[OTHER_LANE[lane]][tier];
    return { team, lane, tier, x: 400 - x, y: 400 - y };
  });
}

export const BARON_POINT: [number, number] = [128, 128];
export const DRAGON_POINT: [number, number] = [272, 272];
export const ALLY_BASE: [number, number] = [56, 344];
export const ENEMY_BASE: [number, number] = [344, 56];
export const ALLY_HOOD: [number, number] = [135, 210];
export const ENEMY_HOOD: [number, number] = [265, 190];

const ALLY_CAMPS: [number, number][] = [[92, 226], [120, 186], [92, 266], [174, 308], [214, 280], [134, 308]];
const ENEMY_CAMPS: [number, number][] = ALLY_CAMPS.map(([x, y]) => [400 - x, 400 - y]);

const diamond = (x: number, y: number, r: number, cls: string) =>
  `<path class="${cls}" d="M${x} ${y - r}l${r} ${r}-${r} ${r}-${r}-${r}z"/>`;

const ROCKS: [number, number][] = [
  [150, 90], [95, 140], [75, 205], [160, 160], [190, 120],
  [250, 310], [305, 260], [325, 205], [240, 240], [210, 150],
];

const octagon = (cx: number, cy: number, r: number) => {
  const k = r * 0.41;
  return `M${cx - k} ${cy - r}h${2 * k}l${r - k} ${r - k}v${2 * k}l-${r - k} ${r - k}h-${2 * k}l-${r - k}-${r - k}v-${2 * k}z`;
};

/** Static terrain: jungle, lanes, river, bases, pits and camps. */
export function riftBaseMarkup(): string {
  const rocks = ROCKS.map(([x, y]) => `<path class="rift-rock" d="M${x - 12} ${y}l8-10 14 2 6 10-8 10-14-2z"/>`).join('');
  const camps = [
    ...ALLY_CAMPS.map(([x, y]) => diamond(x, y, 8, 'rift-camp ally')),
    ...ENEMY_CAMPS.map(([x, y]) => diamond(x, y, 8, 'rift-camp enemy')),
  ].join('');
  return (
    '<g class="rift-base">' +
    '<rect class="rift-frame" x="0" y="0" width="400" height="400" rx="26"/>' +
    '<rect class="rift-ground" x="14" y="14" width="372" height="372" rx="40"/>' +
    '<path class="rift-side ally" d="M14 54V386H346z"/><path class="rift-side enemy" d="M386 346V14H54z"/>' +
    rocks +
    '<g class="rift-lanes"><path d="M56 344V56h288"/><path d="M56 344h288V56"/><path d="M56 344L344 56"/></g>' +
    '<g class="rift-lane-core"><path d="M56 344V56h288"/><path d="M56 344h288V56"/><path d="M56 344L344 56"/></g>' +
    '<path class="rift-river" d="M30 30L370 370"/><path class="rift-river-flow" d="M30 30L370 370"/>' +
    '<circle class="rift-zone ally" cx="56" cy="344" r="70"/><circle class="rift-zone enemy" cx="344" cy="56" r="70"/>' +
    `<path class="rift-pit baron" d="${octagon(...BARON_POINT, 32)}"/>` +
    `<path class="rift-pit dragon" d="${octagon(...DRAGON_POINT, 32)}"/>` +
    camps +
    '<g class="rift-labels"><text x="56" y="104">TOP</text><text x="200" y="168" transform="rotate(-45 200 168)">MID</text><text x="300" y="349">BOT</text></g>' +
    '</g>'
  );
}
