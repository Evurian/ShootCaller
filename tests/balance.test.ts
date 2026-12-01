import { describe, expect, it } from 'vitest';
import { TEMPLATES } from '../src/data/templates';
import { simulate } from '../src/sim/simulate';
import { coverage, validateTemplates } from '../src/sim/validate';

describe('template authoring rules', () => {
  const reports = validateTemplates(TEMPLATES);

  it.each(reports.map((r) => [r.id, r] as const))('%s is a real dilemma', (_id, report) => {
    expect(report.issues).toEqual([]);
  });

  it('covers early, mid and late game with enough templates', () => {
    const { phases } = coverage(TEMPLATES);
    expect(phases.early).toBeGreaterThanOrEqual(3);
    expect(phases.mid).toBeGreaterThanOrEqual(4);
    expect(phases.late).toBeGreaterThanOrEqual(4);
  });
});

describe('balance (simulated matches)', () => {
  const GAMES = 1000;

  it('has no fixed strategy that wins most games', () => {
    for (const policy of ['always-A', 'always-B', 'aggressive', 'cautious'] as const) {
      expect(simulate(policy, TEMPLATES, GAMES).winRate).toBeLessThan(0.6);
    }
  });

  it('rewards good decisions: the oracle clearly beats random play', () => {
    const oracle = simulate('oracle', TEMPLATES, GAMES);
    const random = simulate('random', TEMPLATES, GAMES);
    expect(oracle.winRate).toBeGreaterThan(random.winRate + 0.05);
    expect(oracle.avgScore).toBeGreaterThan(random.avgScore);
  });

  it('keeps random play near a fair game', () => {
    const { winRate } = simulate('random', TEMPLATES, GAMES);
    expect(winRate).toBeGreaterThan(0.35);
    expect(winRate).toBeLessThan(0.65);
  });
});
