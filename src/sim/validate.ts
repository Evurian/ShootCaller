import { createRng } from '../engine/rng';
import { BOUNDS, clamp, expectedWinProb, initialState, matchesCondition } from '../engine/state';
import type { DecisionTemplate, GameState } from '../engine/types';

export interface TemplateReport {
  id: string;
  samples: number;
  /** Share of sampled states in which option A has the higher expected win probability. */
  shareA: number;
  issues: string[];
}

/** A template is a real dilemma when each option is the best call in at least this share of states. */
export const MIN_BEST_SHARE = 0.15;
const SAMPLES = 600;

function sampleState(rng: () => number, minute: number): GameState {
  const between = (lo: number, hi: number) => lo + rng() * (hi - lo);
  const s = initialState();
  s.minute = minute;
  s.gold = clamp(Math.round(between(-3500, 3500)), ...BOUNDS.gold);
  s.towers = Math.round(between(-3, 3));
  s.objectives = Math.round(between(-2, 2));
  s.vision = Math.round(between(10, 90));
  s.tempo = Math.round(between(-30, 30));
  s.morale = Math.round(between(20, 80));
  return s;
}

export function validateTemplate(template: DecisionTemplate): TemplateReport {
  const issues: string[] = [];
  const { id, options } = template;

  if (options.length !== 2) issues.push('must have exactly two options');
  if (template.minMinute >= template.maxMinute) issues.push('minMinute must be lower than maxMinute');
  if (!template.lesson.trim()) issues.push('missing lesson');

  options.forEach((option, i) => {
    const tag = `option ${option.id}`;
    if (option.id !== (i === 0 ? 'A' : 'B')) issues.push(`${tag}: ids must be A then B`);
    if (option.pros.length === 0) issues.push(`${tag}: needs at least one pro`);
    if (option.cons.length === 0) issues.push(`${tag}: needs at least one con`);
    if (option.failChance < 0 || option.failChance > 1) issues.push(`${tag}: failChance outside 0..1`);
    if (!option.successText.trim() || !option.failureText.trim()) issues.push(`${tag}: missing outcome text`);
  });

  const rng = createRng(0xc0ffee);
  let samples = 0;
  let aBest = 0;
  for (let tries = 0; tries < 30000 && samples < SAMPLES; tries++) {
    const minute = Math.round(template.minMinute + rng() * (template.maxMinute - template.minMinute));
    const state = sampleState(rng, minute);
    if (!matchesCondition(state, template.when)) continue;
    samples++;
    if (expectedWinProb(state, options[0]) >= expectedWinProb(state, options[1])) aBest++;
  }

  if (samples < 50) {
    issues.push(`condition is too narrow: only ${samples} reachable sample states`);
    return { id, samples, shareA: 0.5, issues };
  }

  const shareA = aBest / samples;
  if (shareA < MIN_BEST_SHARE) {
    issues.push(`option B dominates: A is best in only ${(shareA * 100).toFixed(0)}% of states`);
  } else if (1 - shareA < MIN_BEST_SHARE) {
    issues.push(`option A dominates: B is best in only ${((1 - shareA) * 100).toFixed(0)}% of states`);
  }

  return { id, samples, shareA, issues };
}

export function validateTemplates(templates: DecisionTemplate[]): TemplateReport[] {
  const seen = new Set<string>();
  return templates.map((template) => {
    const report = validateTemplate(template);
    if (seen.has(template.id)) report.issues.push('duplicate template id');
    seen.add(template.id);
    return report;
  });
}

/** Skill / phase coverage so the pool does not run dry in one part of the match. */
export function coverage(templates: DecisionTemplate[]) {
  const phases = { early: 0, mid: 0, late: 0 };
  const skills: Record<string, number> = {};
  for (const t of templates) {
    if (t.minMinute < 10) phases.early++;
    if (t.minMinute < 22 && t.maxMinute > 10) phases.mid++;
    if (t.maxMinute > 20) phases.late++;
    skills[t.skill] = (skills[t.skill] ?? 0) + 1;
  }
  return { phases, skills };
}
