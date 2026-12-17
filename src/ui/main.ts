import './style.css';
import { TEMPLATES } from '../data/templates';
import { Match, MAX_DECISIONS } from '../engine/engine';
import { seedFromString } from '../engine/rng';
import { DECISION_TIME_MS, RANK_THRESHOLDS, titleIndex, WIN_BONUS } from '../engine/scoring';
import { rankProgress, tallyAt, type BonusKey, type TallyParts } from './tally';
import { detectLang, LANGUAGES, templateText, UI, type Lang, type Ui } from '../i18n';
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
const STAT_KEYS: StatKey[] = ['gold', 'towers', 'objectives', 'vision', 'tempo', 'morale'];

/** `?lang=xx` pins a language (useful for a booth); otherwise the device preference decides. */
function deviceLang(): Lang {
  const forced = new URLSearchParams(window.location.search).get('lang');
  return detectLang(forced ? [forced] : navigator.languages);
}

let lang: Lang = deviceLang();
let t: Ui = UI[lang];

function setLang(next: Lang): void {
  lang = next;
  t = UI[lang];
  document.documentElement.lang = lang;
}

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
  idleTimer = window.setTimeout(() => {
    // The next visitor starts in the device language again.
    setLang(deviceLang());
    showAttract();
  }, IDLE_RESET_MS);
}

function mountScreen(screen: Screen, html: string, onKeydown?: (event: KeyboardEvent) => void): void {
  clearTimers();
  if (screenKeyHandler) document.removeEventListener('keydown', screenKeyHandler);
  app.innerHTML = html;
  screenKeyHandler = onKeydown;
  if (screenKeyHandler) document.addEventListener('keydown', screenKeyHandler);
  app.dataset.screen = screen;
  window.scrollTo(0, 0);
  resetIdleTimer();
}

/** Opens a dialog over the current screen, which stays in place but stops reacting. */
function mountPopup(screen: Screen, html: string, onKeydown: (event: KeyboardEvent) => void): HTMLElement {
  clearTimers();
  if (screenKeyHandler) document.removeEventListener('keydown', screenKeyHandler);
  app.querySelector<HTMLElement>('.screen')?.setAttribute('inert', '');
  app.insertAdjacentHTML('beforeend', html);
  screenKeyHandler = onKeydown;
  document.addEventListener('keydown', screenKeyHandler);
  app.dataset.screen = screen;
  resetIdleTimer();
  return app.lastElementChild as HTMLElement;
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
            `<li><span>${i + 1}</span><b>${esc(e.initials)}</b><em>${esc(t.titles[titleIndex(e.score)]!)}</em><strong>${e.score}</strong></li>`,
        )
        .join('')
        : `<li class="empty">${t.noScores}</li>`
    }</ol></section>`;

  mountScreen('attract', `
    <main class="screen attract">
      <nav class="languages" aria-label="${t.language}">
        ${LANGUAGES.map((l) => `<button type="button" lang="${l.id}" data-lang="${l.id}" aria-pressed="${l.id === lang}">${l.name}</button>`).join('')}
      </nav>
      <h1>SHOTCALLER</h1>
      <p class="tagline">${t.tagline}</p>
      <p class="howto">${t.howto}</p>
      <div class="actions">
        <button id="play" class="big primary">${t.play}</button>
        <button id="daily" class="big">${t.daily}</button>
      </div>
      <div class="boards">
        ${rows(t.boardDaily, leaderboardFor('daily'))}
        ${rows(t.boardFree, leaderboardFor('free'))}
        ${rows(t.boardAll, leaderboardFor('all-time'))}
      </div>
      <footer>${t.footer}</footer>
    </main>`, (event) => {
    // A focused button handles Enter itself (language, daily challenge).
    if (event.key === 'Enter' && event.target instanceof HTMLButtonElement) return;
    if (event.key === 'Enter') {
      event.preventDefault();
      startMatch(Math.floor(Math.random() * 2 ** 31), false);
    } else if (event.key.toLowerCase() === 'd') {
      event.preventDefault();
      startMatch(seedFromString(localDateKey()), true);
    }
  });

  app.querySelectorAll<HTMLButtonElement>('.languages button').forEach((button) => {
    button.onclick = () => {
      setLang(button.dataset.lang as Lang);
      showAttract();
      app.querySelector<HTMLButtonElement>(`[data-lang="${lang}"]`)?.focus();
    };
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
  return STAT_KEYS
    .map((k) => {
      const extra = k === 'towers' ? score : '';
      return `<div class="chip" data-stat="${k}" title="${t.statHints[k]}"><i class="chip-icon">${statIcon(k)}</i><span>${t.stats[k]}</span>${extra}<b>${value[k]}</b></div>`;
    })
    .join('');
}

function optionCard(
  option: Pick<DecisionOption, 'id' | 'label'>,
  text: { label: string; pro: string; con: string },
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
        <h3>${esc(text.label)}</h3>
        <span class="meta">
          <span class="risk risk-${level}">${t.risk[level]}${bars(levelBars)}</span>
          <span class="impact impact-${impact}">${t.impactLabel(t.impact[impact as keyof Ui['impact']] ?? impact)}${bars(impactBars)}</span>
        </span>
        <span class="affects">${stats.split(' ').filter((k) => k in t.stats).map((k) => `<span class="tag">${t.stats[k as StatKey]}</span>`).join('')}</span>
        <ul class="pros"><li><i class="li-icon">${plusIcon()}</i>${esc(text.pro)}</li></ul>
        <ul class="cons"><li><i class="li-icon">${minusIcon()}</i>${esc(text.con)}</li></ul>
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
  const text = templateText(lang, template.id);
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
  const dangerLabel = t.danger[danger];

  mountScreen('decision', `
    <main class="screen play">
      <header>
        <div class="clock">${Math.round(match.state.minute)}:00</div>
        <div class="wp" aria-label="${t.winProbability(pct(wp))}"><div class="wp-fill" style="width:${pct(wp)}"></div><span>${t.winChance(pct(wp))}</span></div>
        <div class="count">${t.decisionCount(match.history.length + 1, MAX_DECISIONS)}</div>
      </header>
      <div class="chips">${statChips(match)}</div>
      <div class="play-body">
        <div class="play-map">${renderMap(match.state)}</div>
        <div class="play-decide">
          <section class="situation">
            <i class="situation-hood">${hoodIcon()}</i>
            <div class="badges">
              <span class="badge priority"><i class="dot"></i>${t.priority(t.skills[template.skill])}</span>
              <span class="badge danger danger-${danger}"><i class="dot"></i>${dangerLabel}</span>
            </div>
            <h2>${esc(text.title)}</h2>
            <p>${esc(text.situation)}</p>
          </section>
          <div class="timer-row" id="timer-row">
            <div class="timer" role="progressbar" aria-label="${t.timeLeft}" aria-valuemin="0" aria-valuemax="${Math.round(DECISION_TIME_MS / 1000)}" aria-valuenow="${Math.round(DECISION_TIME_MS / 1000)}"><div id="timer-fill"></div></div>
            <span class="timer-num" id="timer-num" aria-hidden="true">${Math.round(DECISION_TIME_MS / 1000)}</span>
          </div>
          <div class="cards">
            ${optionCard(template.options[0], text.A, match.optionFailChance(0), match.optionImpact(0), '0', touched(template.options[0]), template.skill, template.id)}
            ${optionCard(template.options[1], text.B, match.optionFailChance(1), match.optionImpact(1), '1', touched(template.options[1]), template.skill, template.id)}
          </div>
          <p class="keyboard-hint">${t.keyboardChoose}</p>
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

/** Stat changes as icon + number chips; the stat name stays available to screen readers. */
function deltaList(record: DecisionRecord): string {
  const parts = (Object.keys(record.deltas) as StatKey[]).map((k, i) => {
    const d = record.deltas[k]!;
    const value = k === 'gold' ? `${d >= 0 ? '+' : '−'}${(Math.abs(d) / 1000).toFixed(1)}k` : signed(d).replace('-', '−');
    return `<span class="delta ${d >= 0 ? 'up' : 'down'}" style="--i:${i}" role="img" aria-label="${t.stats[k]} ${value}" title="${t.stats[k]}"><i>${statIcon(k)}</i>${value}</span>`;
  });
  return parts.join('');
}

const VERDICT_MARKS = {
  good: '<path d="M14 34l12 12 24-26"/>',
  bad: '<path d="M18 18l28 28M46 18L18 46"/>',
  late: '<circle cx="32" cy="32" r="22"/><path d="M32 19v14l10 7"/>',
};

function showOutcome(match: Match, record: DecisionRecord, finished: boolean, daily: boolean): void {
  const change = Math.round((record.winProbAfter - record.winProbBefore) * 100);
  recordCrowdPick(record.templateId, record.optionId);
  const text = templateText(lang, record.templateId);
  const chosen = text[record.optionId];
  const mark = record.timedOut ? 'late' : record.success ? 'good' : 'bad';
  const continueMatch = () => (finished ? showFinale(match, daily) : showDecision(match, daily));
  const popup = mountPopup('outcome', `
    <div class="popup-backdrop">
      <div class="popup outcome ${record.success ? 'good' : 'bad'}" role="dialog" aria-modal="true" aria-labelledby="verdict">
      <div class="popup-body">
      <h2 id="verdict" class="verdict ${record.timedOut ? 'timeout' : ''}">${record.timedOut ? t.timedOut : record.success ? t.success : t.failure}</h2>
      <p class="sr-only">${esc(record.success ? chosen.success : chosen.failure)}</p>
      <div class="stage">
        ${renderMap(match.state, match.state.towers - (record.deltas.towers ?? 0), match.state.objectives - (record.deltas.objectives ?? 0))}
        <svg class="stamp ${mark}" viewBox="0 0 64 64" aria-hidden="true">${VERDICT_MARKS[mark]}</svg>
        <p class="score">${t.points(record.score)}${record.optimal ? ` <span role="img" aria-label="${t.bestCall}" title="${t.bestCall}">★</span>` : ''}</p>
        <div class="deltas">${deltaList(record)}</div>
      </div>
      <div class="swing" role="img" aria-label="${t.winProbabilityChange} ${pct(record.winProbAfter)} (${signed(change)})">
        <div class="swing-bar"><div style="--from:${pct(record.winProbBefore)};--to:${pct(record.winProbAfter)}"></div></div>
        <b aria-hidden="true">${pct(record.winProbAfter)}</b>
        <em class="${change >= 0 ? 'up' : 'down'}" aria-hidden="true">${change >= 0 ? '▲' : '▼'} ${Math.abs(change)}</em>
      </div>
      </div>
      <div class="popup-actions">
      <button id="next" class="big primary">${finished ? t.toFinalFight : t.nextDecision}</button>
      <p class="keyboard-hint">${t.pressEnter}</p>
      </div>
      </div>
    </div>`, (event) => {
    if (event.key === 'Enter' && !event.repeat) {
      event.preventDefault();
      continueMatch();
    }
  });
  const next = document.getElementById('next')!;
  next.onclick = continueMatch;
  next.focus({ preventScroll: true });
  const optionLabel = TEMPLATES.find((t) => t.id === record.templateId)?.options.find((o) => o.id === record.optionId)?.label;
  playMapEffect(popup, mapEffectFor({ ...record, optionLabel }));
}

/* ---------- Finale and summary ---------- */

function showFinale(match: Match, daily: boolean): void {
  const result = match.result();
  const continueToSummary = () => showSummary(match, daily);
  mountScreen('finale', `
    <main class="screen finale ${result.win ? 'good' : 'bad'}">
      <p class="eyebrow">${t.finalPush}</p>
      <h1>${result.win ? t.fightWon : t.fightLost}</h1>
      <p>${t.estimatedChance} <b>${pct(result.finalFightChance)}</b>.</p>
      <div class="finale-meter"><div class="finale-fill"></div></div>
      <button id="result" class="big primary">${t.seeResult}</button>
      <p class="keyboard-hint">${t.pressEnter}</p>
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
    .map(([skill, score]) => `<li><span>${esc(t.skills[skill as Skill] ?? skill)}</span><b>${score}</b></li>`)
    .join('');
  const endReason = t.endReason[result.endReason];
  const history = match.history;
  const parts: TallyParts = {
    calls: history.map((r) => r.score - r.speedBonus - r.streakBonus),
    speed: history.reduce((sum, r) => sum + r.speedBonus, 0),
    streak: history.reduce((sum, r) => sum + r.streakBonus, 0),
    win: result.win ? WIN_BONUS : 0,
  };
  const rank = titleIndex(result.total);
  const next = RANK_THRESHOLDS[rank + 1];
  // Read before this match can be saved, so it is compared with earlier players only.
  const best = leaderboardFor(daily ? 'daily' : 'free')[0]?.score;
  const record = best !== undefined && result.total > best;
  const squares = history
    .map((r, i) => `<li class="${r.timedOut ? 'late' : r.optimal ? 'best' : 'other'}"><b>${parts.calls[i]}</b></li>`)
    .join('');
  const bonuses = (['speed', 'streak', 'win'] as const)
    .filter((k) => parts[k] > 0)
    .map((k) => `<li data-bonus="${k}">${t.bonus[k]} <b>+${parts[k]}</b></li>`)
    .join('');
  const ticks = RANK_THRESHOLDS.map((_, i) => `<i style="left:${(i / (RANK_THRESHOLDS.length - 1)) * 100}%"></i>`).join('');

  const lessons = [...new Set(history.map((r) => templateText(lang, r.templateId).lesson))]
    .map((lesson) => `<li>${esc(lesson)}</li>`)
    .join('');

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
  };
  const saveAndExit = () => {
    save();
    showAttract();
  };
  const replay = () => {
    if (initials) save();
    startMatch(daily ? seedFromString(localDateKey()) : Math.floor(Math.random() * 2 ** 31), daily);
  };
  let finishTally = () => {};
  let counting = true;
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  const keys = alphabet
    .map((letter) => `<button type="button" class="letter-key" data-key="${letter}">${letter}</button>`)
    .join('');

  mountScreen('summary', `
    <main class="screen summary ${result.win ? 'good' : 'bad'}">
      <h1>${result.win ? t.victory : t.defeat}</h1>
      <section class="tally">
        <p class="total" aria-label="${result.total} pts"><span id="tally-total" aria-hidden="true">0</span><small> pts</small></p>
        <ol class="tally-calls" aria-hidden="true">${squares}</ol>
        <ul class="tally-bonus">${bonuses}</ul>
        <div class="rank-bar" aria-hidden="true"><div id="rank-fill"></div>${ticks}</div>
        <p class="title-rank" id="rank-title">${esc(t.titles[0])}</p>
        <div class="tally-end">
          ${record ? `<p class="new-record">${t.newRecord}</p>` : ''}
          <p class="next-rank">${next === undefined ? t.topRank : t.nextRank(next - result.total, t.titles[rank + 1]!)}</p>
        </div>
        <p class="keyboard-hint" id="skip-hint">${t.skipHint}</p>
      </section>
      <button id="again" class="big primary">${t.again}</button>
      <p>${t.callQuality}: <b>${pct(result.callQuality)}</b> ${t.bestCalls} · ${daily ? t.dailyMode : t.freeMode}</p>
      <p class="end-reason">${endReason}</p>
      <ul class="skills">${skills}</ul>
      <details class="lessons"><summary>${t.lessons}</summary><ul>${lessons}</ul></details>
      <section class="initials-picker">
        <h2>${t.yourInitials}</h2>
        <div id="initials-display" class="initials-display">___</div>
        <div class="letter-grid">${keys}<button type="button" class="letter-key delete-key" data-key="Backspace">${t.erase}</button></div>
        <button id="save" class="big">${t.saveScore}</button>
      </section>
    </main>`, (event) => {
    const key = event.key.toUpperCase();
    if (event.key === 'Enter' && counting) {
      event.preventDefault();
      finishTally();
    } else if (event.key === 'Enter' && event.target instanceof HTMLButtonElement) {
      return;
    } else if (/^[A-Z]$/.test(key) && initials.length < 3) {
      event.preventDefault();
      initials += key;
      updateInitials();
    } else if (event.key === 'Backspace') {
      event.preventDefault();
      initials = initials.slice(0, -1);
      updateInitials();
    } else if (event.key === 'Enter') {
      event.preventDefault();
      saveAndExit();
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
  document.getElementById('save')!.onclick = saveAndExit;
  document.getElementById('again')!.onclick = replay;

  const screen = app.querySelector<HTMLElement>('.summary')!;
  const totalText = document.getElementById('tally-total')!;
  const fill = document.getElementById('rank-fill')!;
  const rankTitle = document.getElementById('rank-title')!;
  const calls = screen.querySelectorAll<HTMLElement>('.tally-calls li');
  let shownRank = 0;
  const paint = (ms: number) => {
    const frame = tallyAt(parts, ms);
    // The last frame always shows the engine total, whatever rounding happened on the way.
    const total = frame.done ? result.total : frame.total;
    totalText.textContent = String(total);
    calls.forEach((li, i) => li.classList.toggle('on', i < frame.lit));
    screen.querySelectorAll<HTMLElement>('[data-bonus]').forEach((li) =>
      li.classList.toggle('on', frame.shown.includes(li.dataset.bonus as BonusKey)),
    );
    fill.style.width = `${rankProgress(total, RANK_THRESHOLDS) * 100}%`;
    const reached = titleIndex(total);
    if (reached !== shownRank) {
      shownRank = reached;
      rankTitle.textContent = t.titles[reached]!;
      rankTitle.classList.remove('rank-up');
      void rankTitle.offsetWidth;
      rankTitle.classList.add('rank-up');
    }
    if (frame.done) {
      counting = false;
      clearTimers();
      screen.classList.add('counted');
    }
  };
  finishTally = () => paint(Number.POSITIVE_INFINITY);
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    finishTally();
  } else {
    const started = performance.now();
    timer = window.setInterval(() => paint(performance.now() - started), 40);
    screen.querySelector<HTMLElement>('.tally')!.onclick = finishTally;
  }
}

setLang(lang);
window.addEventListener('pointerdown', resetIdleTimer);
window.addEventListener('keydown', resetIdleTimer);
showAttract();
