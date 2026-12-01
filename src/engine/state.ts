import type { Effects, GameState, StatKey, Condition, DecisionOption } from './types';
import { BALANCE } from './balance';

export const STAT_KEYS: StatKey[] = ['gold', 'towers', 'objectives', 'vision', 'tempo', 'morale'];

/** Value of each stat in a perfectly even match. */
export const NEUTRAL: Record<StatKey, number> = {
  gold: 0,
  towers: 0,
  objectives: 0,
  vision: 50,
  tempo: 0,
  morale: 50,
};

export const BOUNDS: Record<StatKey, [number, number]> = {
  gold: [-8000, 8000],
  towers: [-6, 6],
  objectives: [-4, 4],
  vision: [0, 100],
  tempo: [-50, 50],
  morale: [0, 100],
};

/** Gold the enemy team gains on you between two decisions. Tuned with `npm run sim`. */
export const ENEMY_PRESSURE = BALANCE.enemyPressure;

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function initialState(): GameState {
  return { minute: 2, ...NEUTRAL };
}

export function applyEffects(state: GameState, effects: Effects): GameState {
  const next: GameState = { ...state };
  for (const key of STAT_KEYS) {
    const delta = effects[key];
    if (delta !== undefined) {
      const [lo, hi] = BOUNDS[key];
      next[key] = clamp(next[key] + delta, lo, hi);
    }
  }
  return next;
}

/** Passive change between two decisions: tempo converts into gold, tempo and morale fade. */
export function drift(state: GameState, minutes: number): GameState {
  const next: GameState = { ...state, minute: state.minute + minutes };
  // The enemy is not passive: a constant pressure term keeps a random player slightly below 50%.
  next.gold = clamp(
    next.gold + state.tempo * BALANCE.drift.goldPerTempoPerMinute * minutes - ENEMY_PRESSURE,
    ...BOUNDS.gold,
  );
  next.tempo = Math.round(state.tempo * BALANCE.drift.tempoRetention);
  next.morale = Math.round(
    state.morale + (NEUTRAL.morale - state.morale) * BALANCE.drift.moraleRecovery,
  );
  return next;
}

/** Logistic mapping from the persistent stats to a 0..1 win probability. */
export function winProbability(state: GameState): number {
  const weights = BALANCE.winProbability;
  const z =
    state.gold / weights.goldDivisor +
    state.towers * weights.towerWeight +
    state.objectives * weights.objectiveWeight +
    ((state.vision - NEUTRAL.vision) / 50) * weights.visionWeight +
    (state.tempo / weights.tempoDivisor) * weights.tempoWeight +
    ((state.morale - NEUTRAL.morale) / 50) * weights.moraleWeight;
  return 1 / (1 + Math.exp(-z));
}

export function failChance(state: GameState, option: DecisionOption): number {
  let p = option.failChance;
  for (const factor of option.riskFactors ?? []) {
    p += factor.per * (state[factor.stat] - NEUTRAL[factor.stat]);
  }
  return clamp(p, 0.03, 0.9);
}

/** Expected win probability after choosing this option (before random drift). */
export function expectedWinProb(state: GameState, option: DecisionOption): number {
  const p = failChance(state, option);
  const ok = winProbability(applyEffects(state, option.success));
  const bad = winProbability(applyEffects(state, option.failure));
  return (1 - p) * ok + p * bad;
}

export function matchesCondition(state: GameState, when?: Condition): boolean {
  if (!when) return true;
  for (const key of STAT_KEYS) {
    const range = when[key];
    if (!range) continue;
    if (range.min !== undefined && state[key] < range.min) return false;
    if (range.max !== undefined && state[key] > range.max) return false;
  }
  return true;
}
