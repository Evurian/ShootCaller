import './style.css';
import { TEMPLATES } from '../data/templates';
import { Match, MAX_DECISIONS } from '../engine/engine';
import { seedFromString } from '../engine/rng';
import { DECISION_TIME_MS, titleIndex } from '../engine/scoring';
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

function deltaList(record: DecisionRecord): string {
  const parts = (Object.keys(record.deltas) as StatKey[]).map((k, i) => {
    const d = record.deltas[k]!;
    const text = k === 'gold' ? `${d >= 0 ? '+' : '−'}${(Math.abs(d) / 1000).toFixed(1)}k` : signed(d).replace('-', '−');
    return `<span class="delta ${d >= 0 ? 'up' : 'down'}" style="--i:${i}">${text}<small>${t.stats[k]}</small></span>`;
  });
  return parts.join('');
}

function showOutcome(match: Match, record: DecisionRecord, finished: boolean, daily: boolean): void {
  const change = Math.round((record.winProbAfter - record.winProbBefore) * 100);
  const crowd = recordCrowdPick(record.templateId, record.optionId);
  const chosenShare = crowd.total ? Math.round((crowd[record.optionId] / crowd.total) * 100) : 0;
  const text = templateText(lang, record.templateId);
  const chosen = text[record.optionId];
  const continueMatch = () => (finished ? showFinale(match, daily) : showDecision(match, daily));
  mountScreen('outcome', `
    <main class="screen outcome ${record.success ? 'good' : 'bad'}">
      ${renderMap(match.state, match.state.towers - (record.deltas.towers ?? 0), match.state.objectives - (record.deltas.objectives ?? 0))}
      <h2 class="verdict ${record.timedOut ? 'timeout' : ''}">${record.timedOut ? t.timedOut : record.success ? t.success : t.failure}</h2>
      <p class="story">${esc(record.success ? chosen.success : chosen.failure)}</p>
      <div class="deltas">${deltaList(record)}</div>
      <p class="wp-change">${t.winProbabilityChange} ${pct(record.winProbBefore)} → <b>${pct(record.winProbAfter)}</b> (${signed(change)})</p>
      <p class="other-option">${t.otherOption(record.otherOptionId, pct(record.otherEV))}</p>
      <p class="crowd">${t.crowd(chosenShare, record.optionId)}</p>
      <p class="score">${t.points(record.score)}${record.optimal ? ` · ${t.bestCall}` : ''}</p>
      <p class="lesson">${esc(text.lesson)}</p>
      <button id="next" class="big primary">${finished ? t.toFinalFight : t.nextDecision}</button>
      <p class="keyboard-hint">${t.pressEnter}</p>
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
      <h1>${result.win ? t.victory : t.defeat}</h1>
      <p class="title-rank">${esc(t.titles[titleIndex(result.total)]!)}</p>
      <p class="total">${result.total}<small> pts</small></p>
      <p>${t.callQuality}: <b>${pct(result.callQuality)}</b> ${t.bestCalls} · ${daily ? t.dailyMode : t.freeMode}</p>
      <p class="end-reason">${endReason}</p>
      <ul class="skills">${skills}</ul>
      <section class="initials-picker">
        <h2>${t.yourInitials}</h2>
        <div id="initials-display" class="initials-display">___</div>
        <div class="letter-grid">${keys}<button type="button" class="letter-key delete-key" data-key="Backspace">${t.erase}</button></div>
        <button id="save" class="big primary">${t.saveScore}</button>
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

setLang(lang);
window.addEventListener('pointerdown', resetIdleTimer);
window.addEventListener('keydown', resetIdleTimer);
showAttract();
