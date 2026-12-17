import { describe, expect, it } from 'vitest';
import { TEMPLATES } from '../src/data/templates';
import { Match } from '../src/engine/engine';
import { RANK_THRESHOLDS, titleIndex } from '../src/engine/scoring';
import { rankProgress, tallyAt, tallyDuration } from '../src/ui/tally';

const parts = { calls: [50, 60, 70], speed: 20, streak: 0, win: 300 };

describe('score count', () => {
  it('starts at zero and ends at the sum of every part', () => {
    expect(tallyAt(parts, 0).total).toBe(0);
    const end = tallyAt(parts, tallyDuration(parts));
    expect(end).toEqual({ lit: 3, shown: ['speed', 'win'], total: 500, done: true });
  });

  it('never goes down', () => {
    let last = 0;
    for (let ms = 0; ms <= tallyDuration(parts); ms += 40) {
      const { total } = tallyAt(parts, ms);
      expect(total).toBeGreaterThanOrEqual(last);
      last = total;
    }
  });

  it('gives each rank an equal share of the bar', () => {
    expect(rankProgress(0, [0, 10, 100])).toBe(0);
    expect(rankProgress(10, [0, 10, 100])).toBe(0.5);
    expect(rankProgress(500, [0, 10, 100])).toBe(1);
  });
});

describe('ranks against real matches', () => {
  it('can be climbed to the top, and the score parts add up', () => {
    const reached = new Set<number>();
    for (let seed = 1; seed <= 400; seed++) {
      const match = new Match(seed, TEMPLATES, { mode: 'free' });
      while (match.current) match.choose(match.optionEV(0) >= match.optionEV(1) ? 0 : 1, 1);
      reached.add(titleIndex(match.result().total));
      for (const r of match.history) expect(r.score - r.speedBonus - r.streakBonus).toBeGreaterThanOrEqual(0);
    }
    expect(reached.has(RANK_THRESHOLDS.length - 1)).toBe(true);
  });
});
