import { describe, expect, it } from 'vitest';
import { TEMPLATES } from '../src/data/templates';
import { MAX_DECISIONS, Match } from '../src/engine/engine';
import { createRng, seedFromString } from '../src/engine/rng';
import { applyEffects, initialState, winProbability } from '../src/engine/state';
import { baseScore, scoreParts, speedMultiplier, streakMultiplier, titleFor } from '../src/engine/scoring';

function playAll(seed: number, pick: (m: Match) => 0 | 1 = () => 0): Match {
  const match = new Match(seed, TEMPLATES);
  while (!match.finished) match.choose(pick(match), 0.5);
  return match;
}

describe('rng', () => {
  it('is deterministic for the same seed', () => {
    const a = createRng(42);
    const b = createRng(42);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });

  it('turns a date string into a stable seed', () => {
    expect(seedFromString('2027-01-05')).toBe(seedFromString('2027-01-05'));
    expect(seedFromString('2027-01-05')).not.toBe(seedFromString('2027-01-06'));
  });
});

describe('state', () => {
  it('starts at an even 50% win probability', () => {
    expect(winProbability(initialState())).toBeCloseTo(0.5, 5);
  });

  it('clamps stats to their bounds', () => {
    const s = applyEffects(initialState(), { vision: 500, gold: -99999 });
    expect(s.vision).toBe(100);
    expect(s.gold).toBe(-8000);
  });
});

describe('match', () => {
  it('is fully deterministic for a given seed', () => {
    const a = playAll(7);
    const b = playAll(7);
    expect(a.history.map((h) => h.score)).toEqual(b.history.map((h) => h.score));
    expect(a.result().total).toBe(b.result().total);
  });

  it('ends within the decision limit and produces a result', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const match = playAll(seed);
      expect(match.history.length).toBeLessThanOrEqual(MAX_DECISIONS);
      expect(match.history.length).toBeGreaterThanOrEqual(5);
      expect(match.result().title.length).toBeGreaterThan(0);
    }
  });

  it('never repeats a template back to back', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const ids = playAll(seed).history.map((h) => h.templateId);
      for (let i = 1; i < ids.length; i++) expect(ids[i]).not.toBe(ids[i - 1]);
    }
  });

  it('keeps the daily template sequence stable across different choices', () => {
    const sequence = (seed: number, choice: 0 | 1) => {
      const match = new Match(seed, TEMPLATES, { mode: 'daily' });
      const ids: string[] = [];
      for (let i = 0; i < MAX_DECISIONS && !match.finished; i++) {
        ids.push(match.current!.id);
        match.choose(choice, 0.5);
      }
      return ids;
    };

    for (let seed = 1; seed <= 100; seed++) {
      const alwaysA = sequence(seed, 0);
      const alwaysB = sequence(seed, 1);
      const sharedLength = Math.min(alwaysA.length, alwaysB.length);
      expect(alwaysA.slice(0, sharedLength)).toEqual(alwaysB.slice(0, sharedLength));
    }
  });

  it('keeps match internals safe when a caller edits a snapshot', () => {
    const match = new Match(5, TEMPLATES, { mode: 'daily' });
    const snapshot = match.snapshot();
    const title = match.current!.title;

    Object.assign(snapshot.state, { gold: 9000 });
    Object.assign(snapshot.current!, { title: 'Changed outside the match' });

    expect(match.state.gold).toBe(0);
    expect(match.current!.title).toBe(title);
  });

  it('punishes a timeout with the lower expected-value option', () => {
    const match = new Match(3, TEMPLATES);
    const better = match.optionEV(0) >= match.optionEV(1) ? 'A' : 'B';
    const { record } = match.choose(null);
    expect(record.timedOut).toBe(true);
    expect(record.optionId).not.toBe(better);
    expect(record.optimal).toBe(false);
  });

  it('refuses to resolve after the match has finished', () => {
    const match = playAll(11);
    expect(() => match.choose(0)).toThrow();
  });
});

describe('scoring', () => {
  it('maps a win-probability change to 0..100', () => {
    expect(baseScore(0.5, 0.5)).toBe(50);
    expect(baseScore(0.5, 0.9)).toBe(100);
    expect(baseScore(0.5, 0.1)).toBe(0);
  });

  it('rewards decision quality more than a lucky outcome', () => {
    const goodCallFailed = scoreParts(0.65, 0.35, 0.5, 0.4, 0.5, 0).score;
    const badCallSucceeded = scoreParts(0.35, 0.65, 0.5, 0.6, 0.5, 0).score;

    expect(goodCallFailed).toBeGreaterThan(badCallSucceeded);
  });

  it('rewards fast decisions up to +20%', () => {
    expect(speedMultiplier(1)).toBeCloseTo(1.2);
    expect(speedMultiplier(0.5)).toBe(1);
    expect(speedMultiplier(0)).toBe(1);
  });

  it('caps the streak multiplier at +30%', () => {
    expect(streakMultiplier(2)).toBe(1);
    expect(streakMultiplier(3)).toBeCloseTo(1.1);
    expect(streakMultiplier(30)).toBeCloseTo(1.3);
  });

  it('assigns increasing titles', () => {
    expect(titleFor(0)).toBe('Caller novato');
    expect(titleFor(2000)).toBe('Caller legendario');
  });
});
