# AI-Powered Workflow Story

> Bonus prize write-up: how JetBrains tools were used to build Shotcaller.
> **Status: template. Fill in with real screenshots, prompts and results as you build.**

## Tools used

| Tool | Used for | Evidence |
|---|---|---|
| WebStorm | TypeScript development, refactoring, test runner, debugger | `.idea/` folder, screenshots |
| Junie | Organizing the repository history into separate conventional commits, publishing to GitHub, and aligning the docs with the hackathon rules | `.junie/` folder, commit history below |
| JetBrains Air | _e.g. running parallel tasks on the simulator and UI_ | screenshots |

## Timeline

Reconstructed from the Junie session history of this project.

| Date | Session | What happened |
|---|---|---|
| Nov 19 | Architecture review | Junie analyzed the project structure and proposed improvements to the idea and the architecture; the improvements were then implemented. |
| Nov 19 | Multi-model workflow | Explored splitting work across models (complex design on a stronger model, routine tasks on cheaper ones) and compared the models available in the IDE. |
| Nov 20 | Visuals and animated map | Researched Riot's policy for simple silhouettes, added generated drawings to the cards, and built a map where each decision animates its effect (push a wave, fight, hold the line). Several correction rounds fixed objective positions, towers disappearing and identical animations for different decisions. |
| Nov 30 | Impeccable design skill | Configured the Impeccable skill and ran its commands (init, document, doctor, animate, polish, critique, layout, distill, adapt, bolder, clarify) on the map and main game screen. |
| Nov 30 | MOBA redesign | Redesigned the interface in a MOBA style with a Summoner's Rift-like minimap, and listed what changes on the map for each decision. |
| Nov 30 | Decision card art | Requested 24 unique illustrations, one per option of the 12 decisions. |
| Nov 30 | Repository history | Split the work into 8 conventional commits and published them to GitHub. |

## Repository history built with Junie

Junie split the project into small, reviewable commits using the `type(MOD-09): description` convention (English, one concern per commit) and pushed them to `https://github.com/Evurian/ShootCaller.git` (`master`):

| # | Commit | Scope |
|---|---|---|
| 1 | `chore(MOD-09): add project config and gitignore` | package, tsconfig, Vite config, LICENSE |
| 2 | `docs(MOD-09): add product, design and project documentation` | README, PRODUCT, DESIGN, AI_SHOWCASE, `docs/` |
| 3 | `feat(MOD-09): add game data definitions` | `src/data` |
| 4 | `feat(MOD-09): add game engine` | `src/engine` |
| 5 | `feat(MOD-09): add simulation logic` | `src/sim` |
| 6 | `feat(MOD-09): add visual assets and asset generator script` | `src/assets`, `tools/gen_assets.py` |
| 7 | `feat(MOD-09): add UI and app entry point` | `src/ui`, `index.html` |
| 8 | `test(MOD-09): add engine, balance and map tests` | `tests/` |

The prompt asked for separate commits instead of one big commit, in English, with a conventional type prefix (`feat`, `fix`, `chore`, `docs`, `test`, `style`, ...). Ticket codes (ILA-xxxx) were dropped on request, so only the type and the `MOD-09` scope remain.

**What still needs to be done by hand:** the hackathon rules (section 6) encourage committing the `.idea`, `.junie` or `.air` folders as evidence of JetBrains tool usage. They are currently untracked locally and must be added before submission. The repository also needs an open source licence visible in the GitHub About section.

## Prompts that worked (and ones that did not)

1. _Prompt:_ "Analyze the structure of the project and comment upgrades that you found for the idea and architecture."
   _Result:_ A review of the idea and architecture, followed by an implementation of the agreed improvements.
   _What I changed by hand:_ Asked to delegate routine tasks to a cheaper model and to review them when finished.

2. _Prompt:_ "I need to review the interface... I want to add drawings generated with Python based on LoL elements, check Riot's policy if we only use simple silhouettes. Implement a map that shows how the decision changes the map state, e.g. a short push animation, or an X with a simple fight effect."
   _Result:_ Generated assets and an animated map. The first version had wrong objective positions, towers that vanished during animations, and near-identical animations for different decisions.
   _What I changed by hand:_ Gave specific correction prompts (diagonal line perpendicular to the central lane for objectives, clearly different animation per decision) and shared a reference map screenshot with "adapt the elements, do not copy it".

3. _Prompt:_ "Run init / document / doctor / animate / polish / critique / layout / distill / adapt / bolder / clarify" (Impeccable skill commands).
   _Result:_ A design context, documentation and iterative polish of the map and main game screen.
   _What I changed by hand:_ Fixed the skill location and the script path error before the commands would run.

4. _Prompt:_ "Act as a UI/UX designer specialized in MOBA games and a frontend developer. Redesign the current interface of the strategic decision simulator inspired by League of Legends, keeping the existing functionality, data and logic."
   _Result:_ MOBA-style interface redesign.
   _What I changed by hand:_ Asked for a list of map changes per choice to verify the behavior.

5. _Prompt:_ "Redesign the A and B cards of the 12 decisions so each option has its own illustration. Do not reuse the same illustration for different options."
   _Result:_ A spec for 24 distinct illustrations, one per option.
   _What I changed by hand:_ _fill in after reviewing the final art._

## What the AI got wrong

- _Example: invented balance numbers that the simulator then rejected._

## Before / after

Screenshots of the validator catching a dominated option and the fix.

## Lessons

- ...
