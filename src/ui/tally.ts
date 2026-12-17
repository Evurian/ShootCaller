/** Timeline of the end-of-match score count. Pure: the UI only paints what `tallyAt` returns. */
export interface TallyParts {
  /** Points of each call before multipliers, in play order. */
  calls: readonly number[];
  speed: number;
  streak: number;
  win: number;
}

export type BonusKey = 'speed' | 'streak' | 'win';

export interface TallyFrame {
  /** How many calls are lit. */
  lit: number;
  shown: BonusKey[];
  total: number;
  done: boolean;
}

export const CALLS_MS = 2400;
export const BONUS_MS = 500;

export function tallyDuration(parts: TallyParts): number {
  return CALLS_MS + BONUS_MS * (['speed', 'streak', 'win'] as const).filter((k) => parts[k] > 0).length;
}

/** State of the count after `ms`. The total rolls up while each step is on screen. */
export function tallyAt(parts: TallyParts, ms: number): TallyFrame {
  const perCall = CALLS_MS / Math.max(1, parts.calls.length);
  let total = 0;
  let lit = 0;
  const shown: BonusKey[] = [];
  let start = 0;
  for (const points of parts.calls) {
    if (ms < start) break;
    total += points * Math.min(1, (ms - start) / perCall);
    lit++;
    start += perCall;
  }
  start = CALLS_MS;
  for (const key of ['speed', 'streak', 'win'] as const) {
    if (parts[key] <= 0) continue;
    if (ms >= start) {
      total += parts[key] * Math.min(1, (ms - start) / BONUS_MS);
      shown.push(key);
    }
    start += BONUS_MS;
  }
  return { lit, shown, total: Math.round(total), done: ms >= tallyDuration(parts) };
}

/**
 * Position (0..1) on a bar where every rank gets a segment of the same width, so each
 * crossing is visible even though the top thresholds are close together.
 */
export function rankProgress(score: number, thresholds: readonly number[]): number {
  const segments = thresholds.length - 1;
  for (let i = 0; i < segments; i++) {
    const from = thresholds[i]!;
    const to = thresholds[i + 1]!;
    if (score < to) return (i + Math.max(0, score - from) / (to - from)) / segments;
  }
  return 1;
}
