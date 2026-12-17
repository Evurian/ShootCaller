import type { DecisionRecord, Skill } from './types';
import { clamp } from './state';
import { BALANCE } from './balance';

export const DECISION_TIME_MS = 8000;
export const WIN_BONUS = 300;

/** 0..100 from the realised change in win probability (+-20 points of win probability saturates). */
export function baseScore(winProbBefore: number, winProbAfter: number): number {
  const delta = clamp(winProbAfter - winProbBefore, -0.2, 0.2);
  return Math.round(50 + delta * 250);
}

/** 0..100 from the expected win-probability gain of the selected option over its alternative. */
export function qualityScore(chosenEV: number, otherEV: number): number {
  return baseScore(otherEV, chosenEV);
}

/** Up to +20% for deciding in the first half of the timer. */
export function speedMultiplier(timeLeft: number): number {
  return 1 + 0.2 * clamp((timeLeft - 0.5) / 0.5, 0, 1);
}

/** +10% for every 3 optimal calls in a row, capped at +30%. */
export function streakMultiplier(optimalStreak: number): number {
  return 1 + Math.min(0.3, 0.1 * Math.floor(optimalStreak / 3));
}

export interface ScoreParts {
  /** Final points of the call: base + speedBonus + streakBonus. */
  score: number;
  speedBonus: number;
  streakBonus: number;
}

export function scoreParts(
  chosenEV: number,
  otherEV: number,
  winProbBefore: number,
  winProbAfter: number,
  timeLeft: number,
  optimalStreak: number,
): ScoreParts {
  const quality = qualityScore(chosenEV, otherEV) * BALANCE.scoring.qualityWeight;
  const outcome = baseScore(winProbBefore, winProbAfter) * BALANCE.scoring.outcomeWeight;
  const raw = quality + outcome;
  const fast = raw * speedMultiplier(timeLeft);
  const score = Math.round(fast * streakMultiplier(optimalStreak));
  const base = Math.round(raw);
  const speedBonus = Math.round(fast) - base;
  return { score, speedBonus, streakBonus: score - base - speedBonus };
}

export interface FinalResult {
  win: boolean;
  finalFightChance: number;
  endReason: 'decisive' | 'time-limit' | 'call-limit';
  total: number;
  title: string;
  /** Share of decisions where the player picked the higher expected-value option. */
  callQuality: number;
  bySkill: Partial<Record<Skill, number>>;
}

const TITLES: Array<[number, string]> = [
  [0, 'Caller novato'],
  [550, 'Caller de scrims'],
  [750, 'Caller de escenario'],
  [900, 'Caller de playoffs'],
  [1000, 'Caller de finales'],
  [1080, 'Caller legendario'],
];

/** Minimum score of each rank, lowest first. Calibrated against simulated matches. */
export const RANK_THRESHOLDS: readonly number[] = TITLES.map(([threshold]) => threshold);

/** Position of the rank reached with this score, lowest first. */
export function titleIndex(total: number): number {
  return TITLES.reduce((index, [threshold], i) => (total >= threshold ? i : index), 0);
}

export function titleFor(total: number): string {
  return TITLES[titleIndex(total)]![1];
}

export function finalResult(
  history: readonly DecisionRecord[],
  win: boolean,
  finalFightChance: number,
  endReason: FinalResult['endReason'],
): FinalResult {
  const subtotal = history.reduce((sum, r) => sum + r.score, 0);
  const total = subtotal + (win ? WIN_BONUS : 0);
  const optimal = history.filter((r) => r.optimal).length;
  const bySkill: Partial<Record<Skill, number>> = {};
  const counts: Partial<Record<Skill, number>> = {};
  for (const r of history) {
    bySkill[r.skill] = (bySkill[r.skill] ?? 0) + r.score;
    counts[r.skill] = (counts[r.skill] ?? 0) + 1;
  }
  for (const key of Object.keys(bySkill) as Skill[]) {
    bySkill[key] = Math.round((bySkill[key] ?? 0) / (counts[key] ?? 1));
  }
  return {
    win,
    finalFightChance,
    endReason,
    total,
    title: titleFor(total),
    callQuality: history.length ? optimal / history.length : 0,
    bySkill,
  };
}
