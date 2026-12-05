# FrostMaze

A browser maze where movement, fog, and scoring are driven by a live temperature field: warm tiles open paths and frost blocks them. Temperature is the mechanic, not decoration.

## Quick start

```bash
npm install
npm run dev      # dev server
npm run build    # type-check + production build (dist/)
npm test         # run the Vitest suite
```

## Controls

- **Arrow keys / WASD** — move (up/down/left/right)
- **Space** — wait one tick (advances time, may increase frost exposure)
- **Touch** — swipe on the canvas
- **Buttons** — Restart, Toggle path (show heat-aware route), Wait, Save, Load
- Reduced-motion and high-contrast preferences are respected via CSS media queries; the canvas is focusable and the HUD is announced via `aria-live`.

## How it plays

- The maze is generated deterministically from a seed (recursive backtracker, odd dimensions).
- A temperature field is assigned per cell: colder toward the top-left, warmer toward the bottom-right, with seeded noise.
- Zones: **frost** (<20), **cool** (20–44), **warm** (45–69), **hot** (≥70).
- **Frost blocks movement** unless the frost tile is adjacent to a warm/hot tile (warmth melts it).
- Moving costs heat (cool tiles cost 2, others 1); warm tiles regen +2 heat, hot tiles +4 (capped at the 100-heat budget).
- Reaching the goal tile wins; running out of heat loses.
- Heat sources/drains (`HeatSource`) are applied every tick via `propagateHeat`, so the map changes over time.
- `step()` (wait) costs 1 heat and advances the temperature field; it can win or lose the game.
- Level progression: `levelDef(level)` / `generateLevelFor(level)` produce increasing cold and a limited heat budget (`heatBudget`), with deterministic sources.
- Score (0–1000): 50% heat efficiency, 30% time, 20% frost-exposure penalty.

## Level format

A level is a `MazeConfig`:

```ts
{ width: number; height: number; seed: number } // odd width/height
```

`generateLevel(config)` returns a `Grid` (`{ width, height, seed, cells }`). Each `Cell` is `{ x, y, wall, temperature }`. `startGoal(grid)` returns the start `(1,1)` and goal `(width-2, height-2)`.

Heat sources/drains are `HeatSource` objects: `{ id, x, y, rate, radius }`. `propagateHeat(grid, sources, ticks)` applies them with linear falloff and clamps temperatures to [0, 100].

## Core API (`src/core`, pure, no DOM)

- `generate.ts` — `generateMaze`, `assignTemperatureField`, `generateLevel`, `startGoal`
- `grid.ts` — `createRng`, `createGrid`, `getCell`, `setCell`, `neighborsOf`, `zoneOf`, `inBounds`, `indexOf`
- `heat.ts` — `propagateHeat`, `getTemperature`, `addSource`, `removeSource`, `setHeatSource`
- `levels.ts` — `levelDef`, `generateLevelFor`
- `rules.ts` — `createGame`, `isWalkable`, `moveCost`, `heatRegen`, `move`, `step`, `START_HEAT`, `FROST_THRESHOLD`
- `path.ts` — `findPath` (Dijkstra over heat cost), `isGoalReachable`, `checkCompletion`, `getPathCost`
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
