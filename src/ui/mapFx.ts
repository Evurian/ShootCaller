import type { DecisionRecord, GameState, Skill } from '../engine/types';
import {
  DRAGON_COLORS,
  baronIcon,
  dragonIcon,
  heraldIcon,
  hoodIcon,
  nest,
  nexusIcon,
  towerIcon,
  type ArtKind,
  type DragonElement,
} from './icons';
import {
  ALLY_BASE,
  ALLY_HOOD,
  BARON_POINT,
  DRAGON_POINT,
  ENEMY_BASE,
  ENEMY_HOOD,
  TOWERS_PER_TEAM,
  riftBaseMarkup,
  towerSlots,
  type Team,
} from './riftMap';
import minion from '../assets/generated/minion.svg?raw';
import ward from '../assets/generated/ward.svg?raw';
import swords from '../assets/generated/swords.svg?raw';
import smoke from '../assets/generated/smoke.svg?raw';
import arrow from '../assets/generated/arrow.svg?raw';

export type MapZone = 'top' | 'mid' | 'bot' | 'jungle' | 'dragon' | 'baron';
export type MapEffectKind = 'push' | 'fight' | 'objective' | 'ward' | 'rotate' | 'hold';

export interface MapEffect {
  kind: MapEffectKind;
  zone: MapZone;
  success: boolean;
}

export const EFFECT_DURATION_MS = 1500;

const ZONE_POINT: Record<MapZone, [number, number]> = {
  top: [56, 150],
  mid: [200, 200],
  bot: [250, 344],
  jungle: [200, 290],
  dragon: DRAGON_POINT,
  baron: BARON_POINT,
};

/** Start point and travel vector of a minion wave per zone. */
const PUSH_PATH: Record<MapZone, [number, number, number, number]> = {
  top: [56, 250, 0, -150],
  mid: [140, 260, 110, -110],
  bot: [150, 344, 150, 0],
  jungle: [200, 290, 60, -60],
  dragon: [272, 272, 40, -40],
  baron: [128, 128, 40, 40],
};

const ZONES_BY_KIND: Record<MapEffectKind, MapZone[]> = {
  push: ['top', 'mid', 'bot'],
  fight: ['top', 'mid', 'bot', 'jungle'],
  objective: ['dragon', 'baron'],
  ward: ['jungle', 'dragon', 'baron'],
  rotate: ['top', 'mid', 'bot'],
  hold: ['top', 'mid', 'bot'],
};

/** The chosen option label decides the visual when it is clear; otherwise the skill does. */
const LABEL_RULES: [RegExp, MapEffectKind][] = [
  [/rotat|regroup|group|roam|swap|rotar|reagrup/i, 'rotate'],
  [/ward|vision|sweep|visión|centinela/i, 'ward'],
  [/collapse|fight|engage|ambush|kill|dive|all-in|contest|hunt|gank|skirmish|colaps|pelea|cazar|disput|emboscad/i, 'fight'],
  [/dragon|baron|herald|objective|objetivo|dragón|barón/i, 'objective'],
  [/stay|farm|recall|back|hold|defend|safe|wait|freeze|concede|reset|quedar|volver|esper/i, 'hold'],
  [/push|siege|tower|split|wave|plates|crash|empuj|asedi|torre|oleada|placas/i, 'push'],
];

function kindFromLabel(label: string | undefined): MapEffectKind | undefined {
  if (!label) return undefined;
  return LABEL_RULES.find(([re]) => re.test(label))?.[1];
}

/** Visual category of a decision option (used to pick the card illustration). */
export function kindForOption(label: string, skill: Skill): ArtKind {
  return kindFromLabel(label) ?? KIND_BY_SKILL[skill];
}

/** Objective shown in the upper pit: the Rift Herald early on, Baron Nashor once it spawns. */
export const BARON_SPAWN_MINUTE = 20;

export function pitObjective(minute: number | undefined): 'herald' | 'baron' {
  return minute !== undefined && Number.isFinite(minute) && minute < BARON_SPAWN_MINUTE ? 'herald' : 'baron';
}

const ELEMENTS: DragonElement[] = ['infernal', 'ocean', 'mountain', 'cloud'];

export function dragonElement(minute: number | undefined): DragonElement {
  const m = minute !== undefined && Number.isFinite(minute) ? Math.max(0, Math.floor(minute)) : 0;
  return ELEMENTS[Math.floor(m / 5) % ELEMENTS.length]!;
}

const KIND_BY_SKILL: Record<Skill, MapEffectKind> = {
  waves: 'push',
  fights: 'fight',
  objectives: 'objective',
  vision: 'ward',
  tempo: 'rotate',
};


function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Places a generated icon on the map as a nested <svg> centered on (cx, cy). */
function place(raw: string, cx: number, cy: number, size: number, cls: string, style = ''): string {
  return nest(raw, cx, cy, size, cls, style);
}

export function aliveTowers(towers: number): { ally: number; enemy: number } {
  const lead = Number.isFinite(towers) ? Math.round(towers) : 0;
  return {
    ally: clamp(3 - Math.max(0, -lead), 0, 3),
    enemy: clamp(3 - Math.max(0, lead), 0, 3),
  };
}

function objectiveClass(objectives: number): string {
  return objectives > 0 ? 'owned' : objectives < 0 ? 'lost' : 'neutral';
}

/** Towers destroyed on each side of the 9-tower layout, derived from the tower lead (outer towers fall first). */
export function destroyedTowers(towers: number): { ally: number; enemy: number } {
  const lead = Number.isFinite(towers) ? Math.round(towers) : 0;
  return {
    ally: clamp(Math.max(0, -lead), 0, TOWERS_PER_TEAM),
    enemy: clamp(Math.max(0, lead), 0, TOWERS_PER_TEAM),
  };
}

const TIER_SIZE = { outer: 26, inner: 28, inhibitor: 32 } as const;

function towerMarkup(team: Team, destroyed: number, destroyedBefore: number): string[] {
  return towerSlots(team).flatMap(({ x, y, lane, tier }, i) => {
    const lost = i < destroyed;
    const falling = lost && i >= destroyedBefore;
    const state = !lost ? 'alive' : falling ? 'dying' : 'ruin';
    const icon = place(towerIcon(tier), x, y, TIER_SIZE[tier], `map-tower ${team} ${state} ${lane} ${tier}`);
    // Destroyed towers carry a red cross marker that flickers; it is not itself a tower.
    const mark = lost
      ? `<path class="map-ruin ${falling ? 'new' : ''}" d="M${x - 9} ${y - 9}l18 18m0-18l-18 18"/>`
      : '';
    return [icon, mark];
  });
}

function pulseRing(cx: number, cy: number, r: number, cls: string): string {
  return `<circle class="map-pulse ${cls}" cx="${cx}" cy="${cy}" r="${r}"/>`;
}

function floating(inner: string, delay: number): string {
  return `<g class="map-float" style="animation-delay:${delay}s">${inner}</g>`;
}

/** `previousTowers` lets the result screen show towers that fall during the animation. */
export function renderMap(
  state: Pick<GameState, 'towers' | 'objectives'> & { minute?: number },
  previousTowers?: number,
  previousObjectives?: number,
): string {
  const gone = destroyedTowers(state.towers);
  const before = destroyedTowers(previousTowers ?? state.towers);
  const stateClass = objectiveClass(state.objectives);
  const changed = previousObjectives !== undefined && objectiveClass(previousObjectives) !== stateClass;
  const objClass = changed ? stateClass + ' claim' : stateClass;
  const pit = pitObjective(state.minute);
  const pitIcon = pit === 'herald' ? heraldIcon() : baronIcon();
  const element = dragonElement(state.minute);
  const [bx, by] = BARON_POINT;
  const [dx, dy] = DRAGON_POINT;
  const available = stateClass === 'neutral' ? 'available' : '';
  const parts = [
    riftBaseMarkup(),
    ...towerMarkup('ally', gone.ally, before.ally),
    ...towerMarkup('enemy', gone.enemy, before.enemy),
    pulseRing(bx, by, 30, `${available} ${stateClass} ${pit}`),
    pulseRing(dx, dy, 30, `${available} ${stateClass} dragon`),
    floating(place(pitIcon, bx, by, 48, `map-objective ${pit} ${objClass}`), 0),
    floating(place(dragonIcon(DRAGON_COLORS[element]), dx, dy, 50, `map-objective dragon ${objClass} ${element}`), 0.6),
    place(nexusIcon(), ALLY_BASE[0], ALLY_BASE[1], 44, 'map-nexus ally'),
    place(nexusIcon(), ENEMY_BASE[0], ENEMY_BASE[1], 44, 'map-nexus enemy'),
    floating(place(hoodIcon(), ALLY_HOOD[0], ALLY_HOOD[1], 26, 'map-hood ally'), 0.3),
    floating(place(hoodIcon(), ENEMY_HOOD[0], ENEMY_HOOD[1], 26, 'map-hood enemy'), 0.9),
    '<g class="fx-layer"></g>',
  ];
  return `<figure class="map" aria-hidden="true"><svg class="map-svg" viewBox="0 0 400 400" xmlns="http://www.w3.org/2000/svg">${parts.join('')}</svg></figure>`;
}

export function mapEffectFor(
  record: Pick<DecisionRecord, 'skill' | 'templateId' | 'success' | 'timedOut'> & { optionLabel?: string },
): MapEffect {
  const kind = kindFromLabel(record.optionLabel) ?? KIND_BY_SKILL[record.skill];
  const zones = ZONES_BY_KIND[kind];
  return {
    kind,
    zone: zones[hash(record.templateId) % zones.length]!,
    success: record.success && !record.timedOut,
  };
}

/** Inner SVG markup for the animated effect layer. */
export function effectMarkup(effect: MapEffect): string {
  const [x, y] = ZONE_POINT[effect.zone];
  const result = effect.success ? 'fx-ok' : 'fx-fail';
  const cls = `fx fx-${effect.kind} ${result}`;
  const g = (name: string, inner: string, style = '') =>
    `<g class="${cls} ${name}"${style ? ` style="${style}"` : ''}>${inner}</g>`;
  switch (effect.kind) {
    case 'push': {
      const [sx, sy, dx, dy] = PUSH_PATH[effect.zone];
      return [0, 1, 2]
        .map((i) =>
          g(
            'fx-minion',
            place(minion, sx + (i - 1) * 8, sy + (i - 1) * 8, 26, ''),
            `--dx:${effect.success ? dx : dx / 3}px;--dy:${effect.success ? dy : dy / 3}px;animation-delay:${i * 120}ms`,
          ),
        )
        .join('');
    }
    case 'fight':
      return [
        g('fx-flash', '<rect x="0" y="0" width="400" height="400" rx="24" />'),
        g('fx-clash-l', place(minion, x - 14, y + 14, 28, ''), '--dx:-60px'),
        g('fx-clash-r', place(minion, x + 14, y - 14, 28, ''), '--dx:60px'),
        g('fx-smoke', place(smoke, x, y, 110, ''), 'animation-delay:450ms'),
        g('fx-x', `<path d="M${x - 28} ${y - 28}L${x + 28} ${y + 28}M${x + 28} ${y - 28}L${x - 28} ${y + 28}" />`, 'animation-delay:450ms'),
        g('fx-swords', place(swords, x, y, 72, ''), 'animation-delay:550ms'),
      ].join('');
    case 'hold':
      return [
        g('fx-hold-ring', `<circle cx="${x}" cy="${y}" r="34" />`),
        ...[-1, 1].map((s) => g('fx-hold-minion', place(minion, x + s * 16, y + 8, 28, ''))),
        ...[0, 1, 2].map((i) =>
          g('fx-coin', `<circle cx="${x - 18 + i * 18}" cy="${y - 24}" r="6" />`, `animation-delay:${i * 180}ms`),
        ),
      ].join('');
    case 'objective': {
      const raw = effect.zone === 'baron' ? baronIcon() : dragonIcon();
      return g('fx-boss', place(raw, x, y, 64, ''));
    }
    case 'ward':
      return [
        g('fx-ring', `<circle cx="${x}" cy="${y}" r="20" />`),
        g('fx-eye', place(ward, x, y, 32, '')),
      ].join('');
    case 'rotate':
      return g('fx-arrow', place(arrow, x, y, 56, ''));
  }
}

/** Plays the effect inside `root`, then clears it. Returns a cancel function. */
export function playMapEffect(root: ParentNode, effect: MapEffect): () => void {
  const layer = root.querySelector('.fx-layer');
  const map = root.querySelector('.map');
  if (!layer || !map) return () => undefined;
  layer.innerHTML = effectMarkup(effect);
  map.classList.remove('fx-playing');
  map.className = map.className.replace(/\bfx-k-\w+/g, '').trim();
  void (map as HTMLElement).offsetWidth;
  map.classList.add('fx-playing', `fx-k-${effect.kind}`, effect.success ? 'fx-ok' : 'fx-fail');
  const stop = () => {
    window.clearTimeout(handle);
    layer.innerHTML = '';
    map.classList.remove('fx-playing', 'fx-ok', 'fx-fail', `fx-k-${effect.kind}`);
  };
  const handle = window.setTimeout(stop, EFFECT_DURATION_MS);
  return stop;
}
