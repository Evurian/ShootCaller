/**
 * Vector icon set (cartoon / angular style). Pure presentation: every function returns an SVG string
 * with its own viewBox so it can be nested anywhere. Original shapes only.
 * Colors come from `currentColor` unless stated otherwise.
 */

const INK = '#070b16';

/** Positions a nested <svg> icon centered on (cx, cy). */
export function nest(raw: string, cx: number, cy: number, size: number, cls = '', style = ''): string {
  const attrs = `${cls ? `class="${cls}" ` : ''}x="${cx - size / 2}" y="${cy - size / 2}" width="${size}" height="${size}"${
    style ? ` style="${style}"` : ''
  }`;
  return raw.trim().replace('<svg ', `<svg ${attrs} `);
}

function svg(body: string, viewBox = '0 0 64 64'): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" overflow="visible">${body}</svg>`;
}

const outline = `stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;

export type TowerTier = 'outer' | 'inner' | 'inhibitor';

/** Angular turret. The inhibitor tier carries an extra crystal so the three tiers read differently. */
export function towerIcon(tier: TowerTier = 'outer'): string {
  const gem = tier === 'inhibitor' ? '<path d="M32 2l5 6-5 6-5-6z" fill="#f0c35c" stroke="#070b16" stroke-width="2"/>' : '';
  const ring = tier === 'inner' ? '<path d="M17 44h30" stroke="#070b16" stroke-width="3" opacity=".6"/>' : '';
  return svg(
    `<path d="M20 60V34l-7-6V14l8 4 4-8 7 5 7-5 4 8 8-4v14l-7 6v26z" fill="currentColor" ${outline}/>` +
      `<path d="M26 60V42l6-5 6 5v18z" fill="${INK}" opacity=".6"/>` +
      `<path d="M32 20l4 6-4 6-4-6z" fill="#fff" opacity=".9"/>${ring}${gem}`,
  );
}

export function nexusIcon(): string {
  return svg(
    `<path d="M32 2l18 22-8 10 8 12-18 16-18-16 8-12-8-10z" fill="currentColor" ${outline}/>` +
      '<path d="M32 14l8 12-8 10-8-10z" fill="#fff" opacity=".55"/>' +
      `<path d="M32 2v60" stroke="${INK}" stroke-width="2" opacity=".3"/>`,
  );
}

/** Baron Nashor: purple horned serpent. */
export function baronIcon(): string {
  return svg(
    `<path d="M32 42C14 46 14 56 32 57s14 5 6 7" fill="none" stroke="${INK}" stroke-width="13" stroke-linecap="round"/>` +
      '<path d="M32 42C14 46 14 56 32 57s14 5 6 7" fill="none" stroke="#9b4dff" stroke-width="7" stroke-linecap="round"/>' +
      `<path d="M21 24L5 7l4 15-6 9 16-4z" fill="#c9a6ff" ${outline}/>` +
      `<path d="M43 24L59 7l-4 15 6 9-16-4z" fill="#c9a6ff" ${outline}/>` +
      `<path d="M20 24l12-12 12 12-3 16H23z" fill="#8a3ff0" ${outline}/>` +
      '<path d="M23 28l8 3-8 3zM41 28l-8 3 8 3z" fill="#ffe14d"/>' +
      '<path d="M26 40l2 7 2-6 2 6 2-6 2 7 2-8z" fill="#fff"/>',
  );
}

/** Rift Herald: compact blue-violet shell with one central eye. */
export function heraldIcon(): string {
  return svg(
    `<path d="M10 28L1 38l11 3zM54 28l9 10-11 3z" fill="#7d8cff" ${outline}/>` +
      `<path d="M32 4l22 11v22L32 60 10 37V15z" fill="#5b6cff" ${outline}/>` +
      '<path d="M32 4v14M10 15l14 8M54 15L40 23" stroke="#070b16" stroke-width="2.5" opacity=".5"/>' +
      `<ellipse cx="32" cy="32" rx="13" ry="9" fill="#fff" ${outline}/>` +
      '<circle cx="32" cy="32" r="6.5" fill="#c04bff"/>' +
      `<rect x="30.5" y="26.5" width="3" height="11" rx="1.5" fill="${INK}"/>`,
  );
}

export type DragonElement = 'infernal' | 'ocean' | 'mountain' | 'cloud';
export const DRAGON_COLORS: Record<DragonElement, string> = {
  infernal: '#ff7a2f',
  ocean: '#2fc4e8',
  mountain: '#c79a5a',
  cloud: '#d7e4f2',
};

/** Winged creature tinted with its elemental color. */
export function dragonIcon(color = DRAGON_COLORS.infernal): string {
  return svg(
    `<path d="M32 30L2 12l7 20-6 16 22-9z" fill="${color}" ${outline}/>` +
      `<path d="M32 30l30-18-7 20 6 16-22-9z" fill="${color}" ${outline}/>` +
      '<path d="M9 32l14-8M55 32L41 24" stroke="#070b16" stroke-width="2" opacity=".45"/>' +
      `<path d="M32 8l9 11-2 19-7 9-7-9-2-19z" fill="${color}" ${outline}/>` +
      '<path d="M32 8l9 11-9 3-9-3z" fill="#fff" opacity=".28"/>' +
      '<path d="M26 22l5 2-5 2zM38 22l-5 2 5 2z" fill="#fff"/>' +
      `<path d="M25 8L21 0l8 5zM39 8l4-8-8 5z" fill="${color}" ${outline}/>`,
  );
}

/** Hooded mascot: the identity emblem. */
export function hoodIcon(): string {
  return svg(
    `<path d="M32 3C17 5 8 20 10 38L3 60l19-8h20l19 8-7-22C56 20 47 5 32 3z" fill="currentColor" ${outline}/>` +
      `<path d="M32 15c-9 2-14 10-13 22l7 7h12l7-7c1-12-4-20-13-22z" fill="${INK}"/>` +
      '<path d="M23 30l9 3-9 2zM41 30l-9 3 9 2z" fill="#fff"/>' +
      '<path d="M22 10l10-4 10 4" fill="none" stroke="#fff" stroke-width="2" opacity=".35"/>',
  );
}

/* ---------- HUD icons ---------- */

export function statIcon(stat: string): string {
  switch (stat) {
    case 'gold':
      return svg(
        '<circle cx="12" cy="12" r="10" fill="#f0c35c" stroke="#7a5410" stroke-width="2"/><path d="M12 5l5 7-5 7-5-7z" fill="#a9740f"/>',
        '0 0 24 24',
      );
    case 'towers':
      return svg('<path d="M5 22V10L2 8V2l4 2 3-3 3 3 3-3 3 3 4-2v6l-3 2v12z" fill="currentColor"/>', '0 0 24 24');
    case 'objectives':
      return svg(
        '<circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="2.5"/><circle cx="12" cy="12" r="3" fill="currentColor"/><path d="M12 0v6M12 18v6M0 12h6M18 12h6" stroke="currentColor" stroke-width="2.5"/>',
        '0 0 24 24',
      );
    case 'vision':
      return svg(
        '<path d="M1 12C5 5 9 4 12 4s7 1 11 8c-4 7-8 8-11 8S5 19 1 12z" fill="currentColor"/><circle cx="12" cy="12" r="4.5" fill="#070b16"/><circle cx="12" cy="12" r="1.8" fill="#fff"/>',
        '0 0 24 24',
      );
    case 'tempo':
      return svg(
        '<path d="M5 2h14v3l-5 7 5 7v3H5v-3l5-7-5-7z" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/><path d="M8 20h8l-4-5z" fill="currentColor"/>',
        '0 0 24 24',
      );
    default:
      return svg(
        '<path d="M12 1l10 4v8c0 5-4 8-10 10C6 21 2 18 2 13V5z" fill="currentColor"/><path d="M6 11l5 2 1-1 1 1 5-2-1 5-5 3-5-3z" fill="#070b16"/>',
        '0 0 24 24',
      );
  }
}

export function plusIcon(): string {
  return svg('<path d="M8 2h4v6h6v4h-6v6H8v-6H2V8h6z" fill="currentColor" transform="translate(1 1) scale(.9)"/>', '0 0 24 24');
}

export function minusIcon(): string {
  return svg('<path d="M3 9h18v6H3z" fill="currentColor"/>', '0 0 24 24');
}

/* ---------- Card illustrations ---------- */

export type ArtKind = 'push' | 'fight' | 'objective' | 'ward' | 'rotate' | 'hold';

function actionGlyph(kind: ArtKind): string {
  switch (kind) {
    case 'push':
      return (
        nest(towerIcon('outer'), 232, 46, 46, '', 'color:#cfd8ee') +
        nest(hoodIcon(), 190, 58, 22, '', 'color:currentColor') +
        '<path d="M168 66h-20M168 58h-14" stroke="currentColor" stroke-width="3" stroke-linecap="round" opacity=".6"/>'
      );
    case 'fight':
      return (
        `<path d="M200 22l34 34-5 5-34-34zM258 22l-34 34 5 5 34-34z" fill="#e9eefb" ${outline}/>` +
        '<path d="M196 58l12-12 6 6-12 12zM262 58l-12-12-6 6 12 12z" fill="#f0c35c"/>'
      );
    case 'objective':
      return nest(dragonIcon(DRAGON_COLORS.infernal), 232, 44, 54) + nest(baronIcon(), 192, 48, 40);
    case 'ward':
      return (
        '<path d="M232 22c14 0 26 14 30 24-4 10-16 22-30 22s-26-12-30-22c4-10 16-24 30-24z" fill="currentColor" stroke="#070b16" stroke-width="3"/>' +
        '<circle cx="232" cy="46" r="11" fill="#070b16"/><circle cx="232" cy="46" r="4" fill="#fff"/>' +
        '<path d="M232 68v14" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>'
      );
    case 'rotate':
      return (
        '<path d="M196 56c0-18 14-30 34-30l-6-8 26 4-8 24-4-8c-14 0-22 8-22 18z" fill="currentColor" stroke="#070b16" stroke-width="3" stroke-linejoin="round"/>' +
        nest(hoodIcon(), 262, 62, 20)
      );
    case 'hold':
      return (
        '<g fill="#f0c35c" stroke="#7a5410" stroke-width="2">' +
        '<ellipse cx="206" cy="66" rx="16" ry="6"/><ellipse cx="206" cy="58" rx="16" ry="6"/><ellipse cx="206" cy="50" rx="16" ry="6"/>' +
        '<ellipse cx="236" cy="68" rx="14" ry="5"/><ellipse cx="236" cy="61" rx="14" ry="5"/></g>' +
        '<path d="M262 24l16 6v14c0 12-8 18-16 22-8-4-16-10-16-22V30z" fill="currentColor" stroke="#070b16" stroke-width="3" stroke-linejoin="round"/>'
      );
  }
}

/** Wide, short vector scene for the top of a decision card. `team` selects the strategy color. */
export function cardArt(kind: ArtKind, team: 'blue' | 'red'): string {
  return (
    `<svg class="art art-${team}" viewBox="0 0 300 90" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">` +
    '<rect width="300" height="90" class="art-sky"/>' +
    '<path d="M0 90V58l30-22 24 18 34-30 36 34 28-20 40 28 32-18 76 32v20z" class="art-hills"/>' +
    '<path d="M0 90V70l40-14 40 14 50-12 60 14 50-10 60 12v16z" class="art-front"/>' +
    nest(hoodIcon(), 84, 50, 70, 'art-hood') +
    actionGlyph(kind) +
    '</svg>'
  );
}
