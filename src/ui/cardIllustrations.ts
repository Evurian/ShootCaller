/**
 * 24 unique card illustrations (one per option of the 12 decisions).
 * Each one is an independent function returning an SVG scene (viewBox 300x90). Presentation only:
 * animations are CSS classes (`an a-*`) triggered on card appear / hover (see style.css).
 */
import { baronIcon, cardArt, dragonIcon, DRAGON_COLORS, hoodIcon, nest, nexusIcon, towerIcon } from './icons';

const BLUE = '#2f8bff';
const RED = '#ff4d5e';
const PURPLE = '#9b4dff';
const GOLD = '#f0c35c';
const INK = '#070b16';
const O = `stroke="${INK}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"`;

type Team = 'blue' | 'red';

/* ---------- Building blocks ---------- */

const hood = (x: number, y: number, size: number, color: string, cls = '') =>
  cls
    ? `<g class="an ${cls}">${nest(hoodIcon(), x, y, size, '', `color:${color}`)}</g>`
    : nest(hoodIcon(), x, y, size, '', `color:${color}`);

const champ = (x: number, y: number, color: string, s = 1, cls = '') =>
  `<g class="an ${cls}"><g transform="translate(${x} ${y}) scale(${s})">` +
  `<circle cx="0" cy="-16" r="6.5" fill="${color}" ${O}/>` +
  `<path d="M-10 8l2-16h16l2 16z" fill="${color}" ${O}/><path d="M-4 -17h8" stroke="#fff" stroke-width="2"/></g></g>`;

const minion = (x: number, y: number, color: string, cls = '') =>
  `<g class="an ${cls}"><g transform="translate(${x} ${y})">` +
  `<path d="M-6 6V-3l6-5 6 5v9z" fill="${color}" ${O}/><circle cx="0" cy="-10" r="4" fill="${color}" ${O}/></g></g>`;

const coin = (x: number, y: number, cls = 'a-coin', r = 5) =>
  `<g class="an ${cls}"><circle cx="${x}" cy="${y}" r="${r}" fill="${GOLD}" stroke="#7a5410" stroke-width="2"/>` +
  `<path d="M${x} ${y - r / 2}l${r / 2} ${r / 2}-${r / 2} ${r / 2}-${r / 2}-${r / 2}z" fill="#a9740f"/></g>`;

const swords = (x: number, y: number, s = 1) =>
  `<g transform="translate(${x} ${y}) scale(${s})">` +
  `<g class="an a-clashL"><path d="M-15 -15l30 30-4 4-30-30z" fill="#e9eefb" ${O}/><path d="M-16 12l8-8 4 4-8 8z" fill="${GOLD}"/></g>` +
  `<g class="an a-clashR"><path d="M15 -15l-30 30 4 4 30-30z" fill="#e9eefb" ${O}/><path d="M16 12l-8-8-4 4 8 8z" fill="${GOLD}"/></g></g>`;

const ring = (x: number, y: number, r: number, color: string) =>
  `<circle class="an a-ring" cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${color}" stroke-width="3"/>`;

const wardEye = (x: number, y: number, s = 1, color = PURPLE) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 12v14" stroke="${color}" stroke-width="4" stroke-linecap="round"/>` +
  `<g class="an a-eye"><path d="M-15 0c5-9 25-9 30 0-5 9-25 9-30 0z" fill="${color}" ${O}/>` +
  `<circle r="5" fill="${INK}"/><circle r="2" fill="#fff"/></g></g>`;

const arrow = (x1: number, y: number, x2: number, color: string, cls = '') =>
  `<g class="${cls ? `an ${cls}` : ''}"><path d="M${x1} ${y}H${x2 - 4}" stroke="${color}" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="7 5"/>` +
  `<path d="M${x2 - 9} ${y - 7}l10 7-10 7z" fill="${color}" ${O}/></g>`;

const bush = (x: number, y: number, s = 1) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-18 10c-6-14 6-22 14-16 4-10 20-8 20 4 8-2 14 6 8 12z" fill="#3b1d6e" ${O}/>` +
  '<path d="M-6 0l4 6M8 -2l3 6" stroke="#6a3db8" stroke-width="2" stroke-linecap="round"/></g>';

const plates = (x: number, y: number) =>
  `<g class="an a-plate"><rect x="${x - 17}" y="${y}" width="10" height="7" rx="1.5" fill="${GOLD}" ${O}/>` +
  `<rect x="${x - 5}" y="${y - 3}" width="10" height="7" rx="1.5" fill="${GOLD}" ${O}/>` +
  `<rect x="${x + 7}" y="${y}" width="10" height="7" rx="1.5" fill="${GOLD}" ${O}/></g>`;

const pit = (x: number, y: number, w: number) =>
  `<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${w / 3.2}" fill="#05070f" stroke="${INK}" stroke-width="3"/>`;

const shield = (x: number, y: number, s: number, color: string, cls = '') =>
  `<g class="an ${cls}"><g transform="translate(${x} ${y}) scale(${s})"><path d="M0 -20l16 6v12c0 12-7 18-16 22-9-4-16-10-16-22v-12z" fill="${color}" ${O}/>` +
  '<path d="M0 -12v28" stroke="#fff" stroke-width="2" opacity=".5"/></g></g>';

const ground = (y: number, color = '#0b1731') => `<path d="M0 ${y}h300v90H0z" fill="${color}" opacity=".55"/>`;

function scene(team: Team, label: string, body: string): string {
  return (
    `<svg class="art art-${team}" viewBox="0 0 300 90" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${label}">` +
    '<rect width="300" height="90" class="art-sky"/>' +
    '<path d="M0 90V58l30-22 24 18 34-30 36 34 28-20 40 28 32-18 76 32v20z" class="art-hills"/>' +
    '<path d="M0 90V74l40-12 40 12 50-10 60 12 50-8 60 10v12z" class="art-front"/>' +
    body +
    '</svg>'
  );
}

/* ---------- The 24 illustrations ---------- */

type Art = (team: Team) => string;

const ART: Record<string, Art> = {
  // 1. Prioridad en la línea inferior
  'early-bot-priority:A': (t) =>
    scene(t, 'Mascota señalando una ruta hacia un monstruo épico con flechas de rotación',
      hood(78, 52, 56, BLUE) +
      '<path d="M104 50C130 30 160 30 190 46" fill="none" stroke="#e9eefb" stroke-width="3" stroke-dasharray="6 6" stroke-linecap="round"/>' +
      `<g class="an a-spin"><g transform="translate(150 50)"><path d="M-16 0a16 16 0 0 1 26-12" fill="none" stroke="${BLUE}" stroke-width="5" stroke-linecap="round"/><path d="M8 -20l8 10-12 3z" fill="${BLUE}" ${O}/><path d="M16 0a16 16 0 0 1-26 12" fill="none" stroke="${BLUE}" stroke-width="5" stroke-linecap="round"/><path d="M-8 20l-8-10 12-3z" fill="${BLUE}" ${O}/></g></g>` +
      `<g class="an a-pulse">${nest(dragonIcon(DRAGON_COLORS.ocean), 238, 46, 44)}</g>`),
  'early-bot-priority:B': (t) =>
    scene(t, 'Mascota recolectando monedas mientras coloca un centinela de visión',
      hood(70, 52, 56, BLUE) + coin(116, 36, 'a-coin') + coin(130, 52, 'a-coin d2') + coin(104, 62, 'a-coin d3', 6) +
      ring(228, 50, 18, PURPLE) + wardEye(228, 42, 1.1)),

  // 2. Mid rival adelantado
  'early-mid-gank:A': (t) =>
    scene(t, 'Dos campeones aliados rodean a un campeón enemigo en una emboscada',
      champ(98, 56, BLUE, 1.3, 'a-ambL') + champ(202, 56, BLUE, 1.3, 'a-ambR') + champ(150, 58, RED, 1.2, 'a-pulse') +
      `<path d="M118 36l12 8M182 36l-12 8" stroke="${GOLD}" stroke-width="3" stroke-linecap="round"/>` + ground(70)),
  'early-mid-gank:B': (t) =>
    scene(t, 'Mascota cobrando súbditos y monedas en su carril',
      hood(60, 52, 54, BLUE) + minion(130, 62, BLUE, 'a-march') + minion(152, 62, BLUE, 'a-march d2') + minion(174, 62, BLUE, 'a-march d3') +
      coin(205, 34, 'a-coin') + coin(226, 48, 'a-coin d2') + coin(190, 50, 'a-coin d3')),

  // 3. Placas o volver a base
  'early-plate-or-reset:A': (t) =>
    scene(t, 'Torre enemiga con placas doradas siendo atacadas',
      nest(towerIcon('outer'), 200, 46, 58, '', 'color:#d9a3ad') + plates(200, 14) + champ(120, 58, BLUE, 1.2, 'a-march') +
      `<g class="an a-flash"><path d="M150 42l16 4-16 4zM150 54l22 2-18 6z" fill="${GOLD}"/></g>` + swords(158, 62, 0.45)),
  'early-plate-or-reset:B': (t) =>
    scene(t, 'Mascota regresando a una base azul con una bolsa de objetos y monedas',
      `<g style="color:${BLUE}">${nest(nexusIcon(), 238, 46, 56, '', `color:${BLUE}`)}</g>` + hood(78, 54, 52, BLUE, 'a-march') +
      `<g class="an a-march d2"><path d="M130 56c-8-10 0-22 12-22s20 12 12 22z" fill="${PURPLE}" ${O}/><path d="M136 36l6-8 6 8" fill="none" stroke="#c9a6ff" stroke-width="3"/></g>` +
      coin(168, 34, 'a-coin') + coin(184, 46, 'a-coin d2')),

  // 4. Objetivo sin visión
  'mid-ward-or-go:A': (t) =>
    scene(t, 'Campeones aliados acercándose al foso de un monstruo épico',
      pit(232, 62, 40) + `<g class="an a-pulse">${nest(dragonIcon(DRAGON_COLORS.infernal), 232, 42, 50)}</g>` +
      champ(86, 58, BLUE, 1.1, 'a-march') + champ(116, 62, BLUE, 1.1, 'a-march d2') + champ(146, 58, BLUE, 1.1, 'a-march d3')),
  'mid-ward-or-go:B': (t) =>
    scene(t, 'Mascota usando un centinela para revelar una zona oscura del mapa',
      '<rect x="150" y="14" width="140" height="66" rx="6" fill="#02040a" opacity=".78"/>' +
      `<circle cx="214" cy="48" r="26" fill="${PURPLE}" opacity=".25"/>` + ring(214, 48, 26, PURPLE) + wardEye(214, 40, 1.2) +
      hood(76, 52, 56, BLUE)),

  // 5. Convertir la ventaja
  'mid-convert-lead:A': (t) =>
    scene(t, 'Varios campeones atacando coordinadamente una torre enemiga',
      nest(towerIcon('inner'), 236, 46, 58, '', 'color:#d9a3ad') +
      champ(110, 58, BLUE, 1.1, 'a-march') + champ(136, 50, BLUE, 1.1, 'a-march d2') + champ(160, 60, BLUE, 1.1, 'a-march d3') + champ(184, 52, BLUE, 1.1, 'a-march d4') +
      `<g class="an a-flash"><path d="M200 40h14M200 50h18" stroke="${GOLD}" stroke-width="3" stroke-linecap="round"/></g>`),
  'mid-convert-lead:B': (t) =>
    scene(t, 'Dos rutas de ataque separadas con campeones empujando diferentes carriles',
      '<path d="M30 28H250" stroke="#e9eefb" stroke-width="3" stroke-dasharray="6 6" opacity=".6"/><path d="M30 68H250" stroke="#e9eefb" stroke-width="3" stroke-dasharray="6 6" opacity=".6"/>' +
      champ(90, 34, BLUE, 0.9, 'a-march') + minion(120, 30, BLUE, 'a-march d2') + arrow(150, 28, 214, BLUE, 'a-march d2') +
      champ(90, 74, BLUE, 0.9, 'a-march d3') + minion(120, 70, BLUE, 'a-march d4') + arrow(150, 68, 214, BLUE, 'a-march d4') +
      nest(towerIcon('outer'), 250, 28, 26, '', 'color:#d9a3ad') + nest(towerIcon('outer'), 250, 68, 26, '', 'color:#d9a3ad')),

  // 6. Por detrás en oro
  'mid-comeback-window:A': (t) =>
    scene(t, 'Campeones aliados iniciando una pelea contra enemigos superiores en número',
      champ(78, 56, BLUE, 1.15, 'a-march') + champ(104, 60, BLUE, 1.15, 'a-march d2') + swords(150, 50, 1) +
      champ(196, 52, RED, 0.95, 'a-ambR') + champ(218, 62, RED, 0.95, 'a-ambR d2') + champ(240, 52, RED, 0.95, 'a-ambR d3') + champ(262, 62, RED, 0.95, 'a-ambR d4')),
  'mid-comeback-window:B': (t) =>
    scene(t, 'Mascota protegiendo una torre aliada con un escudo grande',
      nest(towerIcon('outer'), 210, 46, 58, '', `color:${BLUE}`) + ring(210, 46, 30, PURPLE) +
      hood(96, 52, 54, PURPLE) + shield(148, 50, 1.4, PURPLE, 'a-pulse')),

  // 7. Soporte rival solo
  'mid-hunt-the-support:A': (t) =>
    scene(t, 'Mascota acechando a un campeón enemigo aislado',
      bush(70, 62, 1.2) + hood(100, 50, 50, BLUE, 'a-march') + champ(220, 58, RED, 1.35, 'a-pulse') +
      `<g class="an a-eye"><circle cx="220" cy="22" r="9" fill="none" stroke="${RED}" stroke-width="3"/><path d="M220 8v8M220 28v8M206 22h8M226 22h8" stroke="${RED}" stroke-width="3"/></g>`),
  'mid-hunt-the-support:B': (t) =>
    scene(t, 'Oleada de súbditos avanzando por un carril hacia una torre enemiga',
      '<path d="M20 66H250" stroke="#e9eefb" stroke-width="14" opacity=".12"/>' +
      minion(70, 62, BLUE, 'a-march') + minion(98, 62, BLUE, 'a-march d2') + minion(126, 62, BLUE, 'a-march d3') + minion(154, 62, BLUE, 'a-march d4') +
      nest(towerIcon('outer'), 240, 44, 56, '', 'color:#d9a3ad') + arrow(176, 38, 204, BLUE)),

  // 8. Intercambiar objetivos
  'mid-objective-trade:A': (t) =>
    scene(t, 'Dos equipos enfrentándose en el río alrededor de un objetivo épico',
      `<path d="M0 62C60 40 120 80 180 56S260 40 300 52" fill="none" stroke="${PURPLE}" stroke-width="12" opacity=".35"/>` +
      `<g class="an a-pulse">${nest(dragonIcon(DRAGON_COLORS.mountain), 150, 38, 40)}</g>` +
      champ(84, 58, BLUE, 1.1, 'a-march') + champ(112, 62, BLUE, 1.1, 'a-march d2') + champ(216, 58, RED, 1.1, 'a-ambR') + champ(190, 62, RED, 1.1, 'a-ambR d2') +
      swords(150, 70, 0.5)),
  'mid-objective-trade:B': (t) =>
    scene(t, 'Campeón aliado atacando una torre enemiga mientras el rival está ocupado en otra zona',
      '<path d="M150 8v74" stroke="#e9eefb" stroke-width="2" stroke-dasharray="4 5" opacity=".4"/>' +
      `<g class="an a-pulse">${nest(dragonIcon(DRAGON_COLORS.cloud), 60, 40, 34)}</g>` + champ(98, 60, RED, 0.95, 'a-ambR') + champ(30, 62, RED, 0.9, 'a-ambL') +
      champ(190, 58, BLUE, 1.2, 'a-march') + nest(towerIcon('outer'), 252, 46, 54, '', 'color:#d9a3ad') +
      `<g class="an a-flash"><path d="M214 42h14M214 52h18" stroke="${GOLD}" stroke-width="3" stroke-linecap="round"/></g>`),

  // 9. Objetivo mayor
  'late-major-objective:A': (t) =>
    scene(t, 'Equipo aliado atacando directamente a Barón Nashor',
      pit(228, 66, 46) + `<g class="an a-pulse">${nest(baronIcon(), 228, 40, 62)}</g>` +
      champ(84, 58, BLUE, 1.1, 'a-march') + champ(112, 62, BLUE, 1.1, 'a-march d2') + champ(140, 56, BLUE, 1.1, 'a-march d3') +
      `<g class="an a-flash"><path d="M162 40l14 4-14 4zM162 54l18 2-14 6z" fill="${BLUE}"/></g>` + ring(228, 40, 24, PURPLE)),
  'late-major-objective:B': (t) =>
    scene(t, 'Campeones escondidos detrás de la jungla preparando una emboscada en el foso',
      pit(150, 66, 50) + `<g class="an a-pulse">${nest(baronIcon(), 150, 44, 40)}</g>` +
      bush(60, 60, 1.4) + bush(240, 60, 1.4) +
      `<g class="an a-ambL"><path d="M54 40l12 4-12 3zM70 40l-10 4 10 3z" fill="#fff"/><circle cx="62" cy="42" r="12" fill="${BLUE}" opacity=".5"/></g>` +
      `<g class="an a-ambR"><path d="M234 40l12 4-12 3zM250 40l-10 4 10 3z" fill="#fff"/><circle cx="242" cy="42" r="12" fill="${BLUE}" opacity=".5"/></g>`),

  // 10. Terminar o asegurar
  'late-end-or-secure:A': (t) =>
    scene(t, 'Equipo aliado avanzando hacia el nexo enemigo con flechas de ataque',
      nest(nexusIcon(), 244, 46, 62, '', `color:${RED}`) +
      champ(70, 58, BLUE, 1.05, 'a-march') + champ(98, 50, BLUE, 1.05, 'a-march d2') + champ(126, 60, BLUE, 1.05, 'a-march d3') +
      arrow(150, 34, 206, BLUE, 'a-march d2') + arrow(150, 66, 206, BLUE, 'a-march d3')),
  'late-end-or-secure:B': (t) =>
    scene(t, 'Equipo aliado agrupado alrededor del Barón para asegurar el objetivo',
      `<g class="an a-pulse">${nest(baronIcon(), 150, 44, 52)}</g>` + ring(150, 46, 34, GOLD) +
      champ(88, 58, BLUE, 1.05, 'a-march') + champ(112, 66, BLUE, 1.05, 'a-march d2') + champ(188, 66, BLUE, 1.05, 'a-ambR') + champ(212, 58, BLUE, 1.05, 'a-ambR d2') +
      `<path d="M150 8l3 6 6 1-4 4 1 6-6-3-6 3 1-6-4-4 6-1z" fill="${GOLD}" ${O}/>`),

  // 11. Bajo asedio
  'late-defend-or-counter:A': (t) =>
    scene(t, 'Campeones aliados defendiendo una torre propia con un escudo colectivo',
      nest(towerIcon('inhibitor'), 150, 44, 54, '', `color:${BLUE}`) +
      `<path d="M90 70a60 56 0 0 1 120 0z" fill="${PURPLE}" opacity=".28" stroke="${PURPLE}" stroke-width="3"/>` + ring(150, 50, 40, PURPLE) +
      champ(82, 62, BLUE, 1.05, 'a-pulse') + champ(220, 62, BLUE, 1.05, 'a-pulse') + shield(150, 66, 0.7, PURPLE, 'a-pulse')),
  'late-defend-or-counter:B': (t) =>
    scene(t, 'Campeones aliados avanzando con una oleada de súbditos hacia la base enemiga',
      nest(nexusIcon(), 252, 46, 54, '', `color:${RED}`) +
      champ(70, 56, BLUE, 1.15, 'a-march') + champ(100, 60, BLUE, 1.15, 'a-march d2') +
      minion(130, 64, BLUE, 'a-march d2') + minion(152, 64, BLUE, 'a-march d3') + minion(174, 64, BLUE, 'a-march d4') + arrow(186, 36, 222, BLUE)),

  // 12. Iniciar o esperar
  'late-teamfight-engage:A': (t) =>
    scene(t, 'Dos equipos a punto de enfrentarse con espadas cruzadas',
      champ(70, 58, BLUE, 1.1, 'a-march') + champ(100, 62, BLUE, 1.1, 'a-march d2') + champ(230, 58, RED, 1.1, 'a-ambR') + champ(200, 62, RED, 1.1, 'a-ambR d2') +
      swords(150, 46, 1.4)),
  'late-teamfight-engage:B': (t) =>
    scene(t, 'Mascota escondida detrás de un muro observando a un enemigo que se aproxima',
      hood(76, 46, 54, PURPLE) +
      `<path d="M46 52h72v26H46z" fill="#2a1a52" ${O}/><path d="M46 62h72M70 52v10M94 52v10M58 62v16M82 62v16M106 62v16" stroke="#6a3db8" stroke-width="2"/>` +
      champ(240, 58, RED, 1.25, 'a-march') + `<g class="an a-eye"><path d="M126 38c6-6 18-6 24 0-6 6-18 6-24 0z" fill="#fff" ${O}/><circle cx="138" cy="38" r="3" fill="${INK}"/></g>`),
};

export const ILLUSTRATION_KEYS = Object.keys(ART);

/** Unique illustration for one option; falls back to the generic scene only for unknown templates. */
export function optionIllustration(templateId: string, optionId: string, team: Team, fallback: () => string): string {
  const art = ART[`${templateId}:${optionId}`];
  return art ? art(team) : fallback();
}

export { cardArt };
