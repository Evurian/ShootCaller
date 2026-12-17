import { createRng, seedFromString, type Rng } from './rng';
import {
  applyEffects,
  drift,
  expectedWinProb,
  failChance,
  initialState,
  matchesCondition,
  STAT_KEYS,
  winProbability,
} from './state';
import { scoreParts, finalResult, type FinalResult } from './scoring';
import type { DecisionOption, DecisionRecord, DecisionTemplate, Effects, GameState, StatKey } from './types';
import { BALANCE } from './balance';

export const MAX_DECISIONS = 10;
export const MAX_MINUTE = 40;
/** A template that appeared in the last N decisions is not offered again. */
const RECENT_WINDOW = 4;

type DeepReadonly<T> = T extends object ? { readonly [Key in keyof T]: DeepReadonly<T[Key]> } : T;

function cloneTemplate(template: DecisionTemplate): DecisionTemplate {
  return {
    ...template,
    when: template.when
      ? Object.fromEntries(
          Object.entries(template.when).map(([key, range]) => [key, range ? { ...range } : range]),
        )
      : undefined,
    options: template.options.map(
      (option): DecisionOption => ({
        ...option,
        pros: [...option.pros],
        cons: [...option.cons],
        riskFactors: option.riskFactors?.map((factor) => ({ ...factor })),
        success: { ...option.success },
        failure: { ...option.failure },
      }),
    ) as [DecisionOption, DecisionOption],
  };
}

/**
 * Pick the next decision: prefer templates whose minute window AND state condition match,
 * then relax the state condition, then relax the repeat rule. Never returns a recent template
 * while any other candidate exists.
 */
export function pickTemplate(
  state: GameState,
  rng: Rng,
  templates: DecisionTemplate[],
  recentIds: string[],
  daily = false,
): DecisionTemplate {
  const inWindow = templates.filter((t) => state.minute >= t.minMinute && state.minute <= t.maxMinute);
  const fresh = (t: DecisionTemplate) => !recentIds.slice(-RECENT_WINDOW).includes(t.id);
  const tiers: DecisionTemplate[][] = [
    inWindow.filter((t) => (daily || matchesCondition(state, t.when)) && fresh(t)),
    inWindow.filter(fresh),
    templates.filter((t) => (daily || matchesCondition(state, t.when)) && fresh(t)),
    templates.filter(fresh),
    templates,
  ];
  const pool = tiers.find((tier) => tier.length > 0) ?? templates;
  return pool[Math.floor(rng() * pool.length)]!;
}

export interface Resolution {
  record: DecisionRecord;
  /** State after the call (before the passive time drift). */
  stateAfterCall: GameState;
  finished: boolean;
}

export interface MatchOptions {
  mode?: 'free' | 'daily';
}

export interface MatchSnapshot {
  state: DeepReadonly<GameState>;
  history: readonly DeepReadonly<DecisionRecord>[];
  current: DeepReadonly<DecisionTemplate> | null;
  finished: boolean;
}

export class Match {
  readonly seed: number;
  private readonly mode: 'free' | 'daily';
  private readonly templateRng: Rng;
  private readonly outcomeRng: Rng;
  private readonly timeRng: Rng;
  private readonly finalFightRng: Rng;
  private readonly templates: DecisionTemplate[];
  private _state: GameState;
  private readonly _history: DecisionRecord[] = [];
  private _current: DecisionTemplate | null;
  private _finished = false;
  private optimalStreak = 0;
  private resultCache: FinalResult | null = null;
  private endReason: FinalResult['endReason'] | null = null;

  constructor(seed: number, templates: DecisionTemplate[], options: MatchOptions = {}) {
    if (templates.length === 0) throw new Error('Match needs at least one decision template');
    this.seed = seed;
    this.mode = options.mode ?? 'free';
    this.templateRng = createRng(seedFromString(`${seed}:templates`));
    this.outcomeRng = createRng(seedFromString(`${seed}:outcomes`));
    this.timeRng = createRng(seedFromString(`${seed}:time`));
    this.finalFightRng = createRng(seedFromString(`${seed}:final-fight`));
    this.templates = templates.map(cloneTemplate);
    this._state = initialState();
    this._current = pickTemplate(this._state, this.templateRng, this.templates, [], this.mode === 'daily');
  }

  get state(): Readonly<GameState> {
    return { ...this._state };
  }

  get history(): readonly DecisionRecord[] {
    return this._history.map((record) => ({ ...record, deltas: { ...record.deltas } }));
  }

  get current(): DeepReadonly<DecisionTemplate> | null {
    return this._current ? cloneTemplate(this._current) : null;
  }

  get finished(): boolean {
    return this._finished;
  }

  snapshot(): MatchSnapshot {
    return {
      state: this.state,
      history: this.history,
      current: this.current,
      finished: this.finished,
    };
  }

  get winProb(): number {
    return winProbability(this._state);
  }

  /** Expected win probability for option index 0 (A) or 1 (B) of the current decision. */
  optionEV(index: 0 | 1): number {
    if (!this._current) throw new Error('Match is finished');
    return expectedWinProb(this._state, this._current.options[index]);
  }

  optionFailChance(index: 0 | 1): number {
    if (!this._current) throw new Error('Match is finished');
    return failChance(this._state, this._current.options[index]);
  }

  optionImpact(index: 0 | 1): 'low' | 'medium' | 'high' {
    const impact = Math.abs(this.optionEV(index) - this.winProb);
    return impact < 0.05 ? 'low' : impact < 0.12 ? 'medium' : 'high';
  }

  /**
   * Resolve the current decision. `index` null means the timer ran out: the engine applies the
   * option with the lower expected value, so stalling is never a good strategy.
   * `timeLeft` is the remaining fraction of the decision timer (0..1).
   */
  choose(index: 0 | 1 | null, timeLeft = 0.5): Resolution {
    const template = this._current;
    if (!template || this._finished) throw new Error('Match is finished');

    const evA = this.optionEV(0);
    const evB = this.optionEV(1);
    const timedOut = index === null;
    const chosen: 0 | 1 = index ?? (evA <= evB ? 0 : 1);
    const option = template.options[chosen];
    const optimal = chosen === (evA >= evB ? 0 : 1);

    const before = this._state;
    const winProbBefore = winProbability(before);
    const failed = this.outcomeRng() < failChance(before, option);
    const effects: Effects = failed ? option.failure : option.success;
    const stateAfterCall = applyEffects(before, effects);
    const winProbAfter = winProbability(stateAfterCall);

    this.optimalStreak = optimal && !timedOut ? this.optimalStreak + 1 : 0;
    const effectiveTimeLeft = timedOut ? 0 : timeLeft;
    const { score, speedBonus, streakBonus } = scoreParts(
      chosen === 0 ? evA : evB,
      chosen === 0 ? evB : evA,
      winProbBefore,
      winProbAfter,
      effectiveTimeLeft,
      this.optimalStreak,
    );

    const deltas: Effects = {};
    for (const key of STAT_KEYS as StatKey[]) {
      const diff = stateAfterCall[key] - before[key];
      if (diff !== 0) deltas[key] = diff;
    }

    const record: DecisionRecord = {
      templateId: template.id,
      title: template.title,
      skill: template.skill,
      optionId: option.id,
      timedOut,
      success: !failed,
      optimal,
      chosenEV: chosen === 0 ? evA : evB,
      otherEV: chosen === 0 ? evB : evA,
      otherOptionId: template.options[chosen === 0 ? 1 : 0].id,
      winProbBefore,
      winProbAfter,
      timeLeft: effectiveTimeLeft,
      score,
      speedBonus,
      streakBonus,
      outcomeText: failed ? option.failureText : option.successText,
      lesson: template.lesson,
      deltas,
    };
    this._history.push(record);

    const minutes = 2 + Math.floor(this.timeRng() * 2);
    this._state = drift(stateAfterCall, minutes);

    const decided = this._history.length;
    const wp = winProbability(this._state);
    const decisive = decided >= 6 && (wp < 0.04 || wp > 0.96);
    this.endReason = decisive
      ? 'decisive'
      : decided >= MAX_DECISIONS
        ? 'call-limit'
        : this._state.minute > MAX_MINUTE
          ? 'time-limit'
          : null;
    this._finished = this.endReason !== null;
    this._current = this._finished
      ? null
      : pickTemplate(
          this._state,
          this.templateRng,
          this.templates,
          this._history.map((h) => h.templateId),
          this.mode === 'daily',
        );

    return { record, stateAfterCall, finished: this._finished };
  }

  /** The match is won when the final win probability is at least 50%. */
  result(): FinalResult {
    if (!this._finished || !this.endReason) throw new Error('Match is not finished yet');
    if (this.resultCache) return this.resultCache;
    const finalFightChance =
      1 / (1 + Math.exp(-(this.winProb - 0.5) * BALANCE.finalFightSteepness));
    const win = this.finalFightRng() < finalFightChance;
    this.resultCache = finalResult(this._history, win, finalFightChance, this.endReason);
    return this.resultCache;
  }
}
