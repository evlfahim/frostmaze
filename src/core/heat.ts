// Heat propagation from sources and drains. Pure, no DOM.
import type { Grid, HeatSource, Vec2 } from './types';
import { getCell } from './grid';

/** Distance in tiles between two points (Euclidean, rounded to nearest tile). */
function dist(a: Vec2, b: Vec2): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/**
 * Apply heat sources/drains for a number of ticks.
 * Each tick, every source adds `rate` (positive = heat, negative = drain)
 * to floor cells within `radius`, with linear falloff (1 at center → 0 at edge).
 * Walls are unaffected. Temperatures are clamped to [0, 100].
 * Returns the same grid (mutated) for convenience.
 */
export function propagateHeat(grid: Grid, sources: HeatSource[], ticks = 1): Grid {
  for (let t = 0; t < ticks; t++) {
    const deltas = new Map<string, number>();
    for (const src of sources) {
      for (const cell of grid.cells) {
        if (cell.wall) continue;
        const d = dist(src, cell);
        if (d > src.radius) continue;
        const falloff = 1 - d / (src.radius + 1);
        const delta = src.rate * falloff;
        const key = `${cell.x},${cell.y}`;
        deltas.set(key, (deltas.get(key) ?? 0) + delta);
      }
    }
    for (const cell of grid.cells) {
      if (cell.wall) continue;
      const d = deltas.get(`${cell.x},${cell.y}`);
      if (d === undefined) continue;
      cell.temperature = Math.max(0, Math.min(100, cell.temperature + d));
    }
  }
  return grid;
}

/** Read the temperature of a cell (0 for out-of-bounds or walls). */
export function getTemperature(grid: Grid, x: number, y: number): number {
  const cell = getCell(grid, x, y);
  if (!cell || cell.wall) return 0;
  return cell.temperature;
}

/** Add a heat source to a list (returns new list). */
export function addSource(sources: HeatSource[], source: HeatSource): HeatSource[] {
  return [...sources, source];
}

/** Remove a heat source by id (returns new list). */
export function removeSource(sources: HeatSource[], id: string): HeatSource[] {
  return sources.filter((s) => s.id !== id);
}

/**
 * Add or update a heat source on a game state (matched by id).
 * Returns the updated state (mutated).
 */
export function setHeatSource(state: import('./types').GameState, source: HeatSource): import('./types').GameState {
  const idx = state.sources.findIndex((s) => s.id === source.id);
  if (idx >= 0) state.sources[idx] = { ...source };
  else state.sources.push({ ...source });
  return state;
}
