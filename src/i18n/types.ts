import type { Skill, StatKey } from '../engine/types';

export type Lang = 'es' | 'en' | 'pt' | 'fr';

export interface OptionText {
  label: string;
  /** Only the first pro and con are shown on the card. */
  pro: string;
  con: string;
  success: string;
  failure: string;
}

export interface TemplateText {
  title: string;
  situation: string;
  lesson: string;
  A: OptionText;
  B: OptionText;
}

export type TemplateTexts = Record<string, TemplateText>;

export interface Ui {
  tagline: string;
  howto: string;
  play: string;
  daily: string;
  language: string;
  boardDaily: string;
  boardFree: string;
  boardAll: string;
  noScores: string;
  footer: string;

  stats: Record<StatKey, string>;
  statHints: Record<StatKey, string>;
  skills: Record<Skill, string>;
  risk: { safe: string; even: string; risky: string };
  impact: { low: string; medium: string; high: string };
  impactLabel: (level: string) => string;
  danger: { high: string; mid: string; low: string };
  winProbability: (value: string) => string;
  winChance: (value: string) => string;
  decisionCount: (n: number, max: number) => string;
  priority: (skill: string) => string;
  timeLeft: string;
  keyboardChoose: string;

  timedOut: string;
  success: string;
  failure: string;
  winProbabilityChange: string;
  otherOption: (id: string, value: string) => string;
  crowd: (share: number, id: string) => string;
  points: (score: number) => string;
  bestCall: string;
  toFinalFight: string;
  nextDecision: string;
  pressEnter: string;

  finalPush: string;
  fightWon: string;
  fightLost: string;
  estimatedChance: string;
  seeResult: string;

  victory: string;
  defeat: string;
  callQuality: string;
  bestCalls: string;
  dailyMode: string;
  freeMode: string;
  endReason: { decisive: string; 'time-limit': string; 'call-limit': string };
  again: string;
  bonus: { speed: string; streak: string; win: string };
  nextRank: (points: number, title: string) => string;
  topRank: string;
  newRecord: string;
  skipHint: string;
  yourInitials: string;
  erase: string;
  saveScore: string;
  /** Rank names, lowest first. Same order as the thresholds in `engine/scoring.ts`. */
  titles: readonly [string, string, string, string, string, string];
}
