import './style.css';
import { TEMPLATES } from '../data/templates';
import { Match, MAX_DECISIONS } from '../engine/engine';
import { seedFromString } from '../engine/rng';
import { DECISION_TIME_MS } from '../engine/scoring';
import { destroyedTowers, kindForOption, mapEffectFor, playMapEffect, renderMap } from './mapFx';
import { cardArt, hoodIcon, minusIcon, plusIcon, statIcon } from './icons';
import { optionIllustration } from './cardIllustrations';
import type { DecisionOption, DecisionRecord, Skill, StatKey } from '../engine/types';
import {
  cleanInitials,
  leaderboardFor,
  localDateKey,
  recordCrowdPick,
  saveEntry,
} from './storage';

const app = document.getElementById('app')!;
const IDLE_RESET_MS = 30000;

const STAT_LABELS: Record<StatKey, string> = {
  gold: 'Oro',
  towers: 'Torres',
  objectives: 'Objetivos',
  vision: 'Visión',
  tempo: 'Ritmo',
  morale: 'Moral',
};

const STAT_HINTS: Record<StatKey, string> = {
  gold: 'Ventaja de oro sobre el rival',
  towers: 'Torres que te quedan frente a las del rival',
  objectives: 'Objetivos del mapa que controlas',
  vision: 'Cuánto ves del mapa enemigo',
  tempo: 'Quién lleva la iniciativa',
  morale: 'Ánimo del equipo',
};

const SKILL_LABELS: Record<Skill, string> = {
  objectives: 'Objetivos',
  waves: 'Oleadas',
  vision: 'Visión',
  fights: 'Peleas',
  tempo: 'Ritmo',
};

const RISK_LABELS = { safe: 'Seguro', even: 'Parejo', risky: 'Arriesgado' } as const;
const IMPACT_LABELS: Record<string, string> = { low: 'bajo', medium: 'medio', high: 'alto' };

let timer: number | undefined;
let idleTimer: number | undefined;
let screenKeyHandler: ((event: KeyboardEvent) => void) | undefined;

type Screen = 'attract' | 'decision' | 'outcome' | 'finale' | 'summary';

function esc(text: string): string {
  return text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

function clearTimers(): void {
  window.clearInterval(timer);
  timer = undefined;
}

function resetIdleTimer(): void {
  window.clearTimeout(idleTimer);
  idleTimer = window.setTimeout(showAttract, IDLE_RESET_MS);
}

function mountScreen(screen: Screen, html: string, onKeydown?: (event: KeyboardEvent) => void): void {
  clearTimers();
  if (screenKeyHandler) document.removeEventListener('keydown', screenKeyHandler);
  app.innerHTML = html;
  screenKeyHandler = onKeydown;
  if (screenKeyHandler) document.addEventListener('keydown', screenKeyHandler);
  app.dataset.screen = screen;
  resetIdleTimer();
}

function pct(value: number): string {
  return `${Math.round(value * 100)}%`;
}

function signed(n: number): string {
  return n > 0 ? `+${n}` : `${n}`;
}

/* ---------- Attract screen ---------- */

function showAttract(): void {
  const rows = (title: string, board: ReturnType<typeof leaderboardFor>) =>
    `<section class="board"><h2>${title}</h2><ol>${
      board.length
        ? board
        .map(
          (e, i) =>
            `<li><span>${i + 1}</span><b>${esc(e.initials)}</b><em>${esc(e.title)}</em><strong>${e.score}</strong></li>`,
        )
        .join('')
        : '<li class="empty">Aún no hay puntuaciones.</li>'
    }</ol></section>`;

  mountScreen('attract', `
    <main class="screen attract">
      <h1>SHOTCALLER</h1>
      <p class="tagline">Dos opciones. Cada decisión tiene un coste. Gana la partida.</p>
      <p class="howto">Tienes 8 segundos por decisión. Toca A o B. Visión es lo que ves del mapa rival; ritmo, quién lleva la iniciativa.</p>
      <div class="actions">
        <button id="play" class="big primary">¡A jugar!</button>
        <button id="daily" class="big">Reto diario</button>
      </div>
      <div class="boards">
        ${rows('Decisiones del reto de hoy', leaderboardFor('daily'))}
        ${rows('Juego libre', leaderboardFor('free'))}
        ${rows('Histórico', leaderboardFor('all-time'))}
      </div>
      <footer>Proyecto de fans no oficial. No está afiliado ni respaldado por Riot Games ni por Cloud9. Creado bajo la política Legal Jibber Jabber de Riot Games. Riot Games no respalda ni patrocina este proyecto.</footer>
    </main>`, (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      startMatch(Math.floor(Math.random() * 2 ** 31), false);
    } else if (event.key.toLowerCase() === 'd') {
      event.preventDefault();
      startMatch(seedFromString(localDateKey()), true);
    }
  });

  document.getElementById('play')!.onclick = () => startMatch(Math.floor(Math.random() * 2 ** 31), false);
  document.getElementById('daily')!.onclick = () => startMatch(seedFromString(localDateKey()), true);
}

/* ---------- Match ---------- */

function startMatch(seed: number, daily: boolean): void {
  const match = new Match(seed, TEMPLATES, { mode: daily ? 'daily' : 'free' });
  showDecision(match, daily);
}

function statChips(match: Match): string {
  const s = match.state;
  const value: Record<StatKey, string> = {
    gold: `${s.gold >= 0 ? '+' : ''}${(s.gold / 1000).toFixed(1)}k`,
    towers: signed(s.towers),
    objectives: signed(s.objectives),
    vision: `${s.vision}`,
    tempo: signed(s.tempo),
    morale: `${s.morale}`,
  };
  const lost = destroyedTowers(s.towers);
  const score = `<i class="tw-score"><em class="ally">${9 - lost.ally}</em><u>vs</u><em class="foe">${9 - lost.enemy}</em></i>`;
  return (Object.keys(STAT_LABELS) as StatKey[])
    .map((k) => {
      const extra = k === 'towers' ? score : '';
      return `<div class="chip" data-stat="${k}" title="${STAT_HINTS[k]}"><i class="chip-icon">${statIcon(k)}</i><span>${STAT_LABELS[k]}</span>${extra}<b>${value[k]}</b></div>`;
    })
    .join('');
}

function optionCard(
  option: Pick<DecisionOption, 'id' | 'label'> & { pros: readonly string[]; cons: readonly string[] },
  risk: number,
  impact: string,
  key: string,
  stats = '',
  skill: Skill = 'objectives',
  templateId = '',
): string {
  const level = risk <= 0.3 ? 'safe' : risk <= 0.5 ? 'even' : 'risky';
  const levelBars = level === 'safe' ? 1 : level === 'even' ? 2 : 3;
  const impactBars = impact === 'low' ? 1 : impact === 'medium' ? 2 : 3;
  const bars = (n: number) => `<i class="bars3">${[1, 2, 3].map((i) => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</i>`;
  const team = key === '0' ? 'blue' : 'red';
  return `
    <button class="card card-${team}" data-index="${key}" data-stats="${stats}">
      <span class="card-art">${optionIllustration(templateId, option.id, team, () => cardArt(kindForOption(option.label, skill), team))}<span class="letter">${option.id}</span></span>
      <span class="card-body">
        <h3>${esc(option.label)}</h3>
        <span class="meta">
          <span class="risk risk-${level}">${RISK_LABELS[level]}${bars(levelBars)}</span>
          <span class="impact impact-${impact}">Impacto ${IMPACT_LABELS[impact] ?? impact}${bars(impactBars)}</span>
        </span>
        <span class="affects">${stats.split(' ').filter((k) => k in STAT_LABELS).map((k) => `<span class="tag">${STAT_LABELS[k as StatKey]}</span>`).join('')}</span>
        <ul class="pros">${option.pros.slice(0, 1).map((p) => `<li><i class="li-icon">${plusIcon()}</i>${esc(p)}</li>`).join('')}</ul>
        <ul class="cons">${option.cons.slice(0, 1).map((c) => `<li><i class="li-icon">${minusIcon()}</i>${esc(c)}</li>`).join('')}</ul>
      </span>
    </button>`;
}

function touched(option: Pick<DecisionOption, 'success' | 'failure'>): string {
  return Object.keys({ ...option.success, ...option.failure }).join(' ');
}

function showDecision(match: Match, daily: boolean): void {
  const template = match.current;
  if (!template) return showFinale(match, daily);

  const wp = match.winProb;
  const started = performance.now();
  let done = false;
  const resolve = (index: 0 | 1 | null) => {
    if (done) return;
    done = true;
    clearTimers();
    const timeLeft = Math.max(0, 1 - (performance.now() - started) / DECISION_TIME_MS);
    const { record, finished } = match.choose(index, timeLeft);
    if (index === null) return showOutcome(match, record, finished, daily);
    // Brief selection animation before moving on; the decision itself is already resolved.
    app.querySelectorAll<HTMLElement>('.card').forEach((card, i) => card.classList.add(i === index ? 'picked' : 'dimmed'));
    window.setTimeout(() => showOutcome(match, record, finished, daily), 320);
  };
  const danger = wp < 0.35 ? 'high' : wp < 0.5 ? 'mid' : 'low';
  const dangerLabel = { high: 'Peligro alto', mid: 'Presión', low: 'Control' }[danger];

  mountScreen('decision', `
    <main class="screen play">
      <header>
        <div class="clock">${Math.round(match.state.minute)}:00</div>
        <div class="wp" aria-label="Probabilidad de victoria ${pct(wp)}"><div class="wp-fill" style="width:${pct(wp)}"></div><span>${pct(wp)} de victoria</span></div>
        <div class="count">Decisión ${match.history.length + 1} de ${MAX_DECISIONS}</div>
      </header>
      <div class="chips">${statChips(match)}</div>
      <div class="play-body">
        <div class="play-map">${renderMap(match.state)}</div>
        <div class="play-decide">
          <section class="situation">
            <i class="situation-hood">${hoodIcon()}</i>
            <div class="badges">
              <span class="badge priority"><i class="dot"></i>Prioridad: ${SKILL_LABELS[template.skill]}</span>
              <span class="badge danger danger-${danger}"><i class="dot"></i>${dangerLabel}</span>
            </div>
            <h2>${esc(template.title)}</h2>
            <p>${esc(template.situation)}</p>
          </section>
          <div class="timer-row" id="timer-row">
            <div class="timer" role="progressbar" aria-label="Tiempo restante" aria-valuemin="0" aria-valuemax="${Math.round(DECISION_TIME_MS / 1000)}" aria-valuenow="${Math.round(DECISION_TIME_MS / 1000)}"><div id="timer-fill"></div></div>
            <span class="timer-num" id="timer-num" aria-hidden="true">${Math.round(DECISION_TIME_MS / 1000)}</span>
          </div>
          <div class="cards">
            ${optionCard(template.options[0], match.optionFailChance(0), match.optionImpact(0), '0', touched(template.options[0]), template.skill, template.id)}
            ${optionCard(template.options[1], match.optionFailChance(1), match.optionImpact(1), '1', touched(template.options[1]), template.skill, template.id)}
          </div>
          <p class="keyboard-hint">Elige con A / B o ← / → · Intro elige A</p>
        </div>
      </div>
    </main>`, (event) => {
    const key = event.key.toLowerCase();
    if (key === 'a' || key === 'arrowleft' || key === 'enter') {
      event.preventDefault();
      resolve(0);
    } else if (key === 'b' || key === 'arrowright') {
      event.preventDefault();
      resolve(1);
    }
  });

  const fill = document.getElementById('timer-fill')!;
  const timerRow = document.getElementById('timer-row')!;
  const timerNum = document.getElementById('timer-num')!;
  const timerBar = timerRow.querySelector<HTMLElement>('.timer')!;

  app.querySelectorAll<HTMLButtonElement>('.card').forEach((card) => {
    card.onclick = () => resolve(card.dataset.index === '0' ? 0 : 1);
    const preview = (on: boolean) => {
      const keys = (card.dataset.stats ?? '').split(' ');
      app.querySelectorAll<HTMLElement>('.chip').forEach((chip) =>
        chip.classList.toggle('hl', on && keys.includes(chip.dataset.stat ?? '')),
      );
    };
    card.onmouseenter = card.onfocus = () => preview(true);
    card.onmouseleave = card.onblur = () => preview(false);
  });

  timer = window.setInterval(() => {
    const left = 1 - (performance.now() - started) / DECISION_TIME_MS;
    fill.style.width = `${Math.max(0, left) * 100}%`;
    const secs = Math.max(0, Math.ceil(left * DECISION_TIME_MS / 1000));
    timerNum.textContent = String(secs);
    timerBar.setAttribute('aria-valuenow', String(secs));
    timerRow.classList.toggle('warn', secs <= 3 && secs > 1);
    timerRow.classList.toggle('urgent', secs <= 1);
    if (left <= 0) resolve(null);
  }, 80);
}

function deltaList(record: DecisionRecord): string {
  const parts = (Object.keys(record.deltas) as StatKey[]).map((k, i) => {
    const d = record.deltas[k]!;
    const text = k === 'gold' ? `${d >= 0 ? '+' : '−'}${(Math.abs(d) / 1000).toFixed(1)}k` : signed(d).replace('-', '−');
    return `<span class="delta ${d >= 0 ? 'up' : 'down'}" style="--i:${i}">${text}<small>${STAT_LABELS[k]}</small></span>`;
  });
  return parts.join('');
}

function showOutcome(match: Match, record: DecisionRecord, finished: boolean, daily: boolean): void {
  const change = Math.round((record.winProbAfter - record.winProbBefore) * 100);
  const crowd = recordCrowdPick(record.templateId, record.optionId);
  const chosenShare = crowd.total ? Math.round((crowd[record.optionId] / crowd.total) * 100) : 0;
  const continueMatch = () => (finished ? showFinale(match, daily) : showDecision(match, daily));
  mountScreen('outcome', `
    <main class="screen outcome ${record.success ? 'good' : 'bad'}">
      ${renderMap(match.state, match.state.towers - (record.deltas.towers ?? 0), match.state.objectives - (record.deltas.objectives ?? 0))}
      <h2 class="verdict ${record.timedOut ? 'timeout' : ''}">${record.timedOut ? 'Demasiado lento. El equipo dudó.' : record.success ? '¡Decisión acertada!' : 'La decisión falló.'}</h2>
      <p class="story">${esc(record.outcomeText)}</p>
      <div class="deltas">${deltaList(record)}</div>
      <p class="wp-change">Probabilidad de victoria ${pct(record.winProbBefore)} → <b>${pct(record.winProbAfter)}</b> (${signed(change)})</p>
      <p class="other-option">La otra opción (${record.otherOptionId}) daba una probabilidad de victoria esperada del ${pct(record.otherEV)}.</p>
      <p class="crowd">El ${chosenShare}% de los jugadores de aquí eligió ${record.optionId} en esta decisión.</p>
      <p class="score">+${record.score} puntos${record.optimal ? ' · mejor decisión' : ''}</p>
      <p class="lesson">${esc(record.lesson)}</p>
      <button id="next" class="big primary">${finished ? 'Ir a la pelea final' : 'Siguiente decisión'}</button>
      <p class="keyboard-hint">Pulsa Intro para continuar</p>
    </main>`, (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      continueMatch();
    }
  });
  document.getElementById('next')!.onclick = continueMatch;
  const optionLabel = TEMPLATES.find((t) => t.id === record.templateId)?.options.find((o) => o.id === record.optionId)?.label;
  playMapEffect(app, mapEffectFor({ ...record, optionLabel }));
}

/* ---------- Finale and summary ---------- */

function showFinale(match: Match, daily: boolean): void {
  const result = match.result();
  const continueToSummary = () => showSummary(match, daily);
  mountScreen('finale', `
    <main class="screen finale ${result.win ? 'good' : 'bad'}">
      <p class="eyebrow">EMPUJE FINAL</p>
      <h1>${result.win ? 'PELEA GANADA' : 'PELEA PERDIDA'}</h1>
      <p>Tu probabilidad estimada era del <b>${pct(result.finalFightChance)}</b>.</p>
      <div class="finale-meter"><div class="finale-fill"></div></div>
      <button id="result" class="big primary">Ver resultado de la partida</button>
      <p class="keyboard-hint">Pulsa Intro para continuar</p>
    </main>`, (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      continueToSummary();
    }
  });
  document.getElementById('result')!.onclick = continueToSummary;
}

function showSummary(match: Match, daily: boolean): void {
  const result = match.result();
  const skills = Object.entries(result.bySkill)
    .map(([skill, score]) => `<li><span>${esc(SKILL_LABELS[skill as Skill] ?? skill)}</span><b>${score}</b></li>`)
    .join('');
  const endReason =
    result.endReason === 'decisive'
      ? 'La partida terminó antes por una ventaja decisiva.'
      : result.endReason === 'time-limit'
        ? 'La partida llegó al límite de tiempo.'
        : 'La partida llegó al límite de decisiones.';
  let initials = '';
  const updateInitials = () => {
    document.getElementById('initials-display')!.textContent = cleanInitials(initials);
  };
  const save = () => {
    saveEntry({
      initials: cleanInitials(initials),
      score: result.total,
      title: result.title,
      win: result.win,
      daily,
      date: localDateKey(),
    });
    showAttract();
  };
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  const keys = alphabet
    .map((letter) => `<button type="button" class="letter-key" data-key="${letter}">${letter}</button>`)
    .join('');

  mountScreen('summary', `
    <main class="screen summary ${result.win ? 'good' : 'bad'}">
      <h1>${result.win ? 'VICTORIA' : 'DERROTA'}</h1>
      <p class="title-rank">${esc(result.title)}</p>
      <p class="total">${result.total}<small> pts</small></p>
      <p>Calidad de decisiones: <b>${pct(result.callQuality)}</b> mejores decisiones · ${daily ? 'Reto diario' : 'Juego libre'}</p>
      <p class="end-reason">${endReason}</p>
      <ul class="skills">${skills}</ul>
      <section class="initials-picker">
        <h2>Tus iniciales</h2>
        <div id="initials-display" class="initials-display">___</div>
        <div class="letter-grid">${keys}<button type="button" class="letter-key delete-key" data-key="Backspace">BORRAR</button></div>
        <button id="save" class="big primary">Guardar puntuación</button>
      </section>
    </main>`, (event) => {
    const key = event.key.toUpperCase();
    if (/^[A-Z]$/.test(key) && initials.length < 3) {
      event.preventDefault();
      initials += key;
      updateInitials();
    } else if (event.key === 'Backspace') {
      event.preventDefault();
      initials = initials.slice(0, -1);
      updateInitials();
    } else if (event.key === 'Enter') {
      event.preventDefault();
      save();
    }
  });

  app.querySelectorAll<HTMLButtonElement>('.letter-key').forEach((button) => {
    button.onclick = () => {
      const key = button.dataset.key!;
      if (key === 'Backspace') initials = initials.slice(0, -1);
      else if (initials.length < 3) initials += key;
      updateInitials();
    };
  });
  document.getElementById('save')!.onclick = save;
}

window.addEventListener('pointerdown', resetIdleTimer);
window.addEventListener('keydown', resetIdleTimer);
showAttract();
