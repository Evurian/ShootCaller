/** Persistent match state. All stats are expressed from the player's team point of view. */
export type StatKey = 'gold' | 'towers' | 'objectives' | 'vision' | 'tempo' | 'morale';

export type Stats = Record<StatKey, number>;

export interface GameState extends Stats {
  /** Simulated match minute. */
  minute: number;
}

/** Additive changes to the persistent stats. */
export type Effects = Partial<Stats>;

/** Skill categories shown in the final breakdown. */
export type Skill = 'objectives' | 'waves' | 'vision' | 'fights' | 'tempo';

export interface Range {
  min?: number;
  max?: number;
}

/** A template is only eligible when every listed stat is inside its range. */
export type Condition = Partial<Record<StatKey, Range>>;

/**
 * Context-dependent risk: failChance += per * (state[stat] - neutral[stat]).
 * Negative `per` means "more of this stat makes failure less likely".
 */
export interface RiskFactor {
  stat: StatKey;
  per: number;
}

export interface DecisionOption {
  id: 'A' | 'B';
  label: string;
  /** Shown to the player. Every option must have at least one pro and one con. */
  pros: string[];
  cons: string[];
  /** Base probability that the call fails, before risk factors. */
  failChance: number;
  riskFactors?: RiskFactor[];
  success: Effects;
  failure: Effects;
  successText: string;
  failureText: string;
}

export interface DecisionTemplate {
  id: string;
  title: string;
  skill: Skill;
  situation: string;
  /** Inclusive minute window in which the template may appear. */
  minMinute: number;
  maxMinute: number;
  /** Extra state conditions for the template to be eligible. */
  when?: Condition;
  /** Exactly two options: every decision is a real trade-off. */
  options: [DecisionOption, DecisionOption];
  /** One sentence explaining the general principle, shown after the call. */
  lesson: string;
}

export interface DecisionRecord {
  templateId: string;
  title: string;
  skill: Skill;
  optionId: 'A' | 'B';
  timedOut: boolean;
  success: boolean;
  /** True when the chosen option had the higher expected win probability. */
  optimal: boolean;
  chosenEV: number;
  otherEV: number;
  otherOptionId: 'A' | 'B';
  winProbBefore: number;
  winProbAfter: number;
  /** Remaining decision time as a fraction of the total (0..1). */
  timeLeft: number;
  score: number;
  /** Part of `score` earned by deciding fast. */
  speedBonus: number;
  /** Part of `score` earned by the optimal-call streak. */
  streakBonus: number;
  outcomeText: string;
  lesson: string;
  deltas: Effects;
}
