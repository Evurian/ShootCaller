import { Match } from '../engine/engine';
import type { DecisionTemplate } from '../engine/types';
import { createRng } from '../engine/rng';

export type Policy = 'always-A' | 'always-B' | 'random' | 'oracle' | 'cautious' | 'aggressive';

export const POLICIES: Policy[] = ['always-A', 'always-B', 'random', 'oracle', 'cautious', 'aggressive'];

export interface PolicyReport {
  policy: Policy;
  games: number;
  winRate: number;
  avgScore: number;
  avgDecisions: number;
}

function pick(policy: Policy, match: Match, rng: () => number): 0 | 1 {
  switch (policy) {
    case 'always-A':
      return 0;
    case 'always-B':
      return 1;
    case 'random':
      return rng() < 0.5 ? 0 : 1;
    case 'oracle':
      return match.optionEV(0) >= match.optionEV(1) ? 0 : 1;
    case 'cautious':
      return match.optionFailChance(0) <= match.optionFailChance(1) ? 0 : 1;
    case 'aggressive':
      return match.optionFailChance(0) >= match.optionFailChance(1) ? 0 : 1;
  }
}

export function simulate(
  policy: Policy,
  templates: DecisionTemplate[],
  games = 2000,
  firstSeed = 1,
): PolicyReport {
  let wins = 0;
  let score = 0;
  let decisions = 0;
  const policyRng = createRng(firstSeed * 7919 + 13);
  for (let i = 0; i < games; i++) {
    const match = new Match(firstSeed + i, templates);
    while (!match.finished) match.choose(pick(policy, match, policyRng), 0.6);
    const result = match.result();
    if (result.win) wins++;
    score += result.total;
    decisions += match.history.length;
  }
  return {
    policy,
    games,
    winRate: wins / games,
    avgScore: score / games,
    avgDecisions: decisions / games,
  };
}

export function simulateAll(templates: DecisionTemplate[], games = 2000): PolicyReport[] {
  return POLICIES.map((p) => simulate(p, templates, games));
}
