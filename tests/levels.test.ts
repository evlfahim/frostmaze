import { describe, it, expect } from 'vitest';
import { levelDef, generateLevelFor } from '../src/core/levels';
import { createGame, move, step, isWalkable } from '../src/core/rules';
import { findPath } from '../src/core/path';

describe('levelDef', () => {
  it('increases cold and decreases heat budget with level', () => {
    const l1 = levelDef(1);
    const l3 = levelDef(3);
    expect(l3.cold).toBeGreaterThan(l1.cold);
    expect(l3.heatBudget).toBeLessThan(l1.heatBudget);
  });

  it('is deterministic', () => {
    expect(levelDef(2)).toEqual(levelDef(2));
  });
});

describe('generateLevelFor', () => {
  it('produces a winnable level with sources', () => {
    for (const lvl of [1, 2, 3]) {
      const { grid, start, goal, def } = generateLevelFor(lvl);
      expect(isWalkable(grid, start.x, start.y)).toBe(true);
      expect(findPath(grid, start, goal).reachable).toBe(true);
      expect(def.sources.length).toBeGreaterThan(0);
    }
  });
});

describe('step cost and heat propagation', () => {
  it('step reduces heat and propagates heat', () => {
    const { grid, start, goal, def } = generateLevelFor(1);
    const s = createGame(grid, start, goal, def.heatBudget, def.sources);
    const before = s.player.heat;
    const tempsBefore = grid.cells.map((c) => c.temperature);
    step(s);
    expect(s.player.heat).toBeLessThan(before);
    expect(s.tick).toBe(1);
    const tempsAfter = grid.cells.map((c) => c.temperature);
    expect(tempsAfter.some((t, i) => t !== tempsBefore[i])).toBe(true);
  });

  it('move propagates heat', () => {
    const { grid, start, goal, def } = generateLevelFor(1);
    const s = createGame(grid, start, goal, def.heatBudget, def.sources);
    const tempsBefore = grid.cells.map((c) => c.temperature);
    move(s, 'right');
    const tempsAfter = grid.cells.map((c) => c.temperature);
    expect(tempsAfter.some((t, i) => t !== tempsBefore[i])).toBe(true);
  });

  it('step can lose the game when heat runs out', () => {
    const { grid, start, goal, def } = generateLevelFor(1);
    const s = createGame(grid, start, goal, 1, def.sources);
    step(s);
    expect(s.status).toBe('lost');
  });
});
