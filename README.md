# FrostMaze

A browser maze where movement, fog, and scoring are driven by a live temperature field — warm tiles open paths and frost blocks them, so temperature is the mechanic, not decoration.

## Why FrostMaze

| Generic maze | Static grid puzzle | Single-path maze | FrostMaze |
|---|---|---|---|
| Temperature is decoration | No dynamic heat model | No risk/reward around cold zones | Temperature drives movement, fog, and score |
| One path, no heat cost | Fixed layout | Fixed layout | Heat sources/drains change the map over time |
| Decorative cold | — | — | Risk/reward: warm tiles regen heat, frost blocks paths |
| Tangled with rendering | — | — | Pure core (`src/core`), DOM-free, plugin-ready |

## Features

- Seeded, deterministic maze generation (recursive backtracker)
- Temperature grid with frost / cool / warm / hot zones
- Heat sources and drains that change the map every tick
- Heat-aware pathfinding (Dijkstra over heat cost, not steps)
- Goal requires reaching the warm exit while avoiding freeze-out
- Level progression: increasing cold, limited heat budget
- Score from heat efficiency, time, and frost exposure
- Keyboard + touch controls, reduced-motion and high-contrast support
- Local save/restore and seeded replay of runs
- Pure core logic separate from the canvas UI

## Install and run

```bash
npm install
npm run dev      # dev server
npm run build    # type-check + production build (dist/)
npm run preview  # preview the production build
```

## Tests

```bash
npm test         # Vitest suite (tests/)
```

## Controls

- **Arrow keys / WASD** — move
- **Space** — wait one tick (advances time, may increase frost exposure)
- **Touch** — swipe on the canvas
- **Buttons** — Restart, Toggle path, Wait, Save, Load, Replay, Next level

## How it plays

- Zones: **frost** (<20), **cool** (20–44), **warm** (45–69), **hot** (≥70).
- Frost blocks movement unless adjacent to a warm/hot tile (warmth melts it).
- Moving costs heat (cool tiles cost 2, others 1); warm tiles regen +2 heat, hot tiles +4 (capped at the heat budget).
- Reaching the goal wins; running out of heat loses.
- Heat sources/drains propagate every tick, so the map changes over time.
- Score (0–1000): 50% heat efficiency, 30% time, 20% frost-exposure penalty.

## Level format

A level is a `MazeConfig`: `{ width, height, seed }` (odd dimensions). `generateLevel(config)` returns a `Grid` (`{ width, height, seed, cells }`); each `Cell` is `{ x, y, wall, temperature }`. `startGoal(grid)` returns start `(1,1)` and goal `(width-2, height-2)`.

Heat sources/drains are `HeatSource` objects: `{ id, x, y, rate, radius }`. `propagateHeat(grid, sources, ticks)` applies them with linear falloff, clamped to [0, 100].

## Core API (`src/core`, pure, no DOM)

- `generate.ts` — `generateMaze`, `assignTemperatureField`, `generateLevel`, `startGoal`
- `grid.ts` — `createRng`, `createGrid`, `getCell`, `setCell`, `neighborsOf`, `zoneOf`, `inBounds`, `indexOf`
- `heat.ts` — `propagateHeat`, `getTemperature`, `addSource`, `removeSource`, `setHeatSource`
- `levels.ts` — `levelDef`, `generateLevelFor`
- `rules.ts` — `createGame`, `isWalkable`, `moveCost`, `heatRegen`, `move`, `step`, `START_HEAT`, `FROST_THRESHOLD`
- `path.ts` — `findPath`, `isGoalReachable`, `checkCompletion`, `getPathCost`
- `score.ts` — `computeScore`, `score`
- `save.ts` — `snapshot`, `restore`, `serialize`, `deserialize`, `saveToStorage`, `loadFromStorage`, `replay`, `replayJson`

Example:

```ts
import { generateLevel, startGoal } from './src/core/generate';
import { createGame, move } from './src/core/rules';
import { findPath } from './src/core/path';
import { computeScore } from './src/core/score';

const grid = generateLevel({ width: 21, height: 15, seed: 42 });
const { start, goal } = startGoal(grid);
let state = createGame(grid, start, goal);
move(state, 'right');
const route = findPath(state.grid, state.player, state.goal);
const result = computeScore(state);
```

## Plugin wrapping

The core is pure and DOM-free, so it can be embedded as a plugin:

1. Import the core package (or copy `src/core`) into your host app.
2. The host supplies: a canvas/DOM renderer (see `src/ui/renderer.ts`), input handling (see `src/ui/input.ts`), and a storage backend (any `{ getItem, setItem }` object).
3. The host drives the loop: call `move`/`step`, then `findPath`/`computeScore` for UI, and `snapshot`/`restore` for persistence.
4. Keep the core free of DOM imports — all rendering and input live in `src/ui`.

## Project layout

```
src/core/   pure game logic (types, grid, generate, heat, rules, path, score, save)
src/ui/     canvas renderer, input, accessibility helpers
tests/      Vitest suites per module
```
