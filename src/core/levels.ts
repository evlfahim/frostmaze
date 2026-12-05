// Level progression: increasing cold and limited heat budget. Pure, no DOM.
import type { Grid, HeatSource, Vec2 } from './types';
import { generateLevel, startGoal } from './generate';
import { createRng, getCell } from './grid';

export interface LevelDef {
  level: number;
  seed: number;
  width: number;
  height: number;
  /** Temperature subtracted from floor cells (increasing cold). */
  cold: number;
  /** Heat budget for the run. */
  heatBudget: number;
  /** Heat sources/drains driving the temperature field. */
  sources: HeatSource[];
}

/** Deterministic level definition for a 1-based level number. */
export function levelDef(level: number): LevelDef {
  const lvl = Math.max(1, Math.floor(level));
  const seed = 42 + (lvl - 1) * 101;
  const width = 21;
  const height = 15;
  const cold = Math.min(40, (lvl - 1) * 8);
  const heatBudget = Math.max(40, 100 - (lvl - 1) * 10);
  const rng = createRng(seed ^ 0x51ab);
  const sources: HeatSource[] = [];
  const count = 2 + Math.min(2, lvl - 1);
  for (let i = 0; i < count; i++) {
    sources.push({
      id: `src-${i}`,
      x: 2 + Math.floor(rng() * (width - 4)),
      y: 2 + Math.floor(rng() * (height - 4)),
      rate: 5 + Math.floor(rng() * 5),
      radius: 3 + Math.floor(rng() * 2),
    });
  }
  sources.push({
    id: 'drain-0',
    x: 2 + Math.floor(rng() * (width - 4)),
    y: 2 + Math.floor(rng() * (height - 4)),
    rate: -4,
    radius: 3,
  });
  return { level: lvl, seed, width, height, cold, heatBudget, sources };
}

export interface GeneratedLevel {
  grid: Grid;
  start: Vec2;
  goal: Vec2;
  def: LevelDef;
}

/** Generate a level with cold applied and start/goal guaranteed warm. */
export function generateLevelFor(level: number): GeneratedLevel {
  const def = levelDef(level);
  const grid = generateLevel({ width: def.width, height: def.height, seed: def.seed });
  for (const c of grid.cells) {
    if (!c.wall) c.temperature = Math.max(25, c.temperature - def.cold);
  }
  const { start, goal } = startGoal(grid);
  for (const p of [start, goal]) {
    const c = getCell(grid, p.x, p.y);
    if (c && !c.wall && c.temperature < 50) c.temperature = 50;
  }
  return { grid, start, goal, def };
}
