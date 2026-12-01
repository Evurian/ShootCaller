# Shotcaller — Game Design

## 1. Pitch
A 2–3 minute booth game. You shotcall one continuous abstract match. Every 2–3 simulated minutes the game pauses and you pick **A or B** within 8 seconds. Each option has pros and cons, and your calls change a persistent match state that decides the next dilemma and the final result.

## 2. Core loop
1. **Attract** screen: title, top-10 leaderboard, "Call it" and "Daily challenge".
2. **Decision** (x10): situation text, stat chips, win-probability bar, two option cards (pros, cons, risk level), 8 s timer.
3. **Outcome**: what happened, stat deltas, win-probability change, points, one-line lesson.
4. **Summary**: victory/defeat, title, total, call quality, per-skill breakdown, initials, save.
5. Auto-reset to attract after 25 s idle.

## 3. Match state
| Stat | Range | Meaning |
|---|---|---|
| gold | -8000..8000 | Gold difference |
| towers | -6..6 | Tower difference |
| objectives | -4..4 | Objective difference |
| vision | 0..100 | Map vision control |
| tempo | -50..50 | Who is acting first; converts to gold and fades |
| morale | 0..100 | Team confidence; regresses to 50 |

Win probability is a logistic function of all six stats (`winProbability` in `src/engine/state.ts`). The match is won when the final win probability is at least 50%.

Between decisions: tempo converts to gold, tempo and morale fade, and the enemy gains a constant `ENEMY_PRESSURE` of gold so passive play loses.

## 4. Decisions
Every decision template has exactly two options. Each option defines:
- `pros` and `cons` shown to the player (both required)
- `failChance`, plus `riskFactors` that move it with the current vision, tempo, morale or gold
- `success` and `failure` effects on the stats
- outcome texts

Because risk factors depend on state, the best option **changes with the match situation**. Templates have a minute window and an optional `when` condition (e.g. only when ahead by 1,200 gold), so the next dilemma follows from earlier calls.

### Authoring rules (enforced by `npm run validate`)
1. Exactly two options, ids A then B.
2. At least one pro and one con per option.
3. Neither option may be the highest expected-value choice in fewer than 15% of sampled reachable states.
4. The `when` region must be reachable (at least 50 of 600 samples).
5. Unique ids and outcome texts present.
6. Generic names only. No Riot names, logos or art.

## 5. Scoring
- **Base per call:** `50 + clamp(Δ win prob, ±20pts) × 250` → 0..100.
- **Speed:** up to +20% for deciding in the first half of the timer.
- **Streak:** +10% per 3 optimal calls in a row, max +30%. "Optimal" = higher expected win probability.
- **Timeout:** the lower-EV option is applied and the call scores no speed bonus or streak.
- **Win bonus:** +300.
- **Titles:** Rookie, Scrim, Stage, Playoffs, Finals, Legend Caller.

## 6. Modes
| Mode | Status |
|---|---|
| Free play (random seed) | Done |
| Daily challenge (date seed, same dilemmas for everyone) | Done |
| Local leaderboard | Done |
| 1v1 duel (same seed, compare scores) | Planned |
| Quick Calls (single dilemmas, practice) | Planned |
| GRID-powered "vs the coach" evaluation | Stretch |

## 7. Balance targets
Measured with `npm run sim` (2,000 matches per policy):
- Random play: roughly 40–65% wins.
- Always-A, Always-B, aggressive: under 60%.
- Expected-value oracle: clearly above random.

Current numbers are in the README and printed by the CLI.

## 8. Architecture
- `engine/` is pure TypeScript with no DOM, so it is fully unit-tested and also drives the simulator.
- `Match` owns state, RNG, history and the template picker. The UI only calls `choose(index, timeLeft)`.
- All randomness uses a seeded RNG, so a seed reproduces a whole match.
- `sim/` reuses the same engine with scripted policies.

## 9. Content roadmap
Skeleton ships 12 templates. Target is 30–40:
- Needed: more **waves** and **vision** dilemmas (1 each today).
- Each new template must pass `npm run validate` before it is committed.
- Have a LoL player review the lessons for accuracy.

## 10. Booth requirements
Large touch targets, text readable from 2 m, no reliance on colour alone (risk is also a text label), mouse/touch/keyboard, reduced-motion support, 25 s idle reset.

## 11. Legal
Fan project with original names, art and presentation. No Riot art, champion names, logos or UI. Follow the Riot developer policies. All third-party data or assets must carry a licence noted in the README.

## 12. Submission checklist
- [ ] Public repo with MIT licence visible in About
- [ ] `.idea` / `.junie` / `.air` committed
- [ ] Hosted playable build (free until Feb 3, 2027)
- [ ] YouTube video under 3 minutes, no copyrighted music or third-party trademarks
- [ ] English description and methodology write-up
- [ ] `AI_SHOWCASE.md` completed and linked for the bonus prize
- [ ] Submit before January 12, 2027, 11:00 am PT (13:00 in Peru)
