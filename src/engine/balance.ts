export const BALANCE = {
  enemyPressure: 120,
  drift: {
    goldPerTempoPerMinute: 6,
    tempoRetention: 0.7,
    moraleRecovery: 0.2,
  },
  winProbability: {
    goldDivisor: 2500,
    towerWeight: 0.3,
    objectiveWeight: 0.35,
    visionWeight: 0.25,
    tempoDivisor: 30,
    tempoWeight: 0.3,
    moraleWeight: 0.2,
  },
  scoring: {
    qualityWeight: 0.75,
    outcomeWeight: 0.25,
  },
  finalFightSteepness: 5,
} as const;