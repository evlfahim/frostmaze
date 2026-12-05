# FrostMaze

> A browser maze where movement, fog, and scoring are driven by a live temperature field, so warm tiles and heat sources open paths instead of merely marking walls.

Task: FrostMaze: browser maze where frost blocks paths and warm tiles open them; better than generic mazes by making temperature the mechanic #game #web _(idea from Jarvis)_

## Why it is better than what exists
- generic maze generators that treat temperature as decoration
- static grid puzzles with no dynamic heat model
- single-path mazes with no risk/reward around cold zones
- games that cannot be reused as a plugin because logic is tangled with rendering

## Features
- seeded deterministic maze generation
- temperature grid with frost, cool, warm, and hot tiles
- heat sources and drains that change the map over time
- pathfinding that costs heat and time, not just steps
- goal requires reaching warm exit while avoiding freeze-out
- levels with increasing cold and limited heat budget
- score based on heat efficiency, time, and frost exposure
- keyboard and touch controls with reduced-motion option
- local save and replay of seeded runs
- pure core logic separate from DOM/canvas UI

## Stack
TypeScript + Vite + Vitest, plain web, no paid services; core in src/core, UI in src/ui, tests in tests

## Becoming a plugin
Keep src/core pure (no DOM): export createGame, step, move, setHeatSource, getTemperature, getPathCost, and snapshot/restore. Wrap it as a plugin by importing the core package and injecting a canvas/DOM renderer or host API; the host supplies input and rendering while FrostMaze owns rules and state.

## Steps
- [x] 1. Set up project: npm create vite@latest frostmaze -- --template vanilla-ts && cd frostmaze && npm install && npm install -D vitest && npm test -- --run
- [x] 2. Add src/core/types.ts and src/core/grid.ts with seeded maze and temperature types; run npx vitest run tests/grid.test.ts
- [x] 3. Implement maze generation and temperature field; run npx vitest run tests/generate.test.ts
- [x] 4. Implement heat propagation from sources and drains; run npx vitest run tests/heat.test.ts
- [x] 5. Implement player movement, frost blocking, and warm-tile opening rules; run npx vitest run tests/rules.test.ts
- [x] 6. Implement heat-aware pathfinding and level completion checks; run npx vitest run tests/path.test.ts
- [x] 7. Add scoring for heat efficiency, time, and frost exposure; run npx vitest run tests/score.test.ts
- [x] 8. Build canvas renderer and input handling in src/ui; run npm run build
- [x] 9. Add local save/restore and seeded replay; run npx vitest run tests/save.test.ts
- [x] 10. Add accessibility pass: keyboard controls, reduced motion, contrast checks; run npm run build && npm test -- --run
- [x] 11. Write README with run instructions, controls, level format, core API, and plugin wrapping steps
- [x] 12. Fix the default level/start cell so the start is walkable and the goal is reachable (e.g., guarantee a warm tile near start or widen the warmth-melt rule)
- [x] 13. Add the promised core exports setHeatSource and getPathCost (and wire getTemperature into the loop)
- [x] 14. Wire heat sources/drains into the game loop and UI so the map changes over time, and add level progression with increasing cold/limited heat budget
- [ ] 15. Make step() cost heat/time and check win/lose, and expose replay in the UI
