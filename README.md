# Shotcaller

> Cloud9 x JetBrains "Sky's The Limit" Hackathon 2026 — **Category 3: Event Mini Game**

**Shotcaller** is a 2–3 minute booth game. You are the shotcaller of a five-player team in one continuous, abstract MOBA match. Every ~2–3 simulated minutes the match pauses and you must make a macro call with **two options**. Each option has real pros and cons, and your calls change the persistent match state (gold, towers, objectives, vision, tempo, morale). After 10 calls the match is won or lost.

Unofficial fan project. Not affiliated with or endorsed by Riot Games or Cloud9. All names, art and presentation are original; the map and objectives are generic.

## Why it is different

- **One match, not a quiz.** Calls carry over: take an objective and the next dilemma is how to convert the lead; lose a fight and it becomes how to survive.
- **Two options, always a trade-off.** The best call depends on the current state (vision, tempo, morale, gold). An automated validator rejects any decision where one option is almost always better.
- **Balanced by simulation.** `npm run sim` plays thousands of matches with fixed, random, cautious, aggressive and expected-value-optimal policies to make sure no single strategy dominates.
- **Booth-ready.** Attract mode with leaderboard, 8-second timer, large touch targets, auto-reset after idle, and a deterministic **daily challenge** seed.

## Languages

Spanish, English, Portuguese and French. The game follows the device language (English if unsupported), has a selector on the start screen, and accepts `?lang=en` to pin one. After 30 s idle it returns to the device language. Texts live in `src/i18n/`; Spanish is read from `src/data/templates.ts`.

## Run it

Requires Node.js 20+.

```bash
npm install
npm run dev        # play at http://localhost:5173
npm test           # engine, scoring, authoring rules and balance tests
npm run sim        # print validation and balance report
npm run build      # production build in dist/
```

## Project layout

| Path | What it does |
|---|---|
| `src/engine/` | Match state, win probability, risk model, scoring, deterministic RNG |
| `src/data/templates.ts` | Decision templates (the content you author) |
| `src/sim/` | Balance simulator and dilemma validator (`npm run sim`) |
| `src/ui/` | Browser UI (attract screen, decisions, outcome, summary, leaderboard) |
| `tests/` | Vitest suites |
| `docs/DESIGN.md` | Full game design |
| `AI_SHOWCASE.md` | How JetBrains tools were used to build this (bonus prize write-up) |

## JetBrains tools

Built with WebStorm / JetBrains AI tools. See [AI_SHOWCASE.md](AI_SHOWCASE.md). The `.idea/` folder is committed on purpose.

## License

[MIT](LICENSE)
