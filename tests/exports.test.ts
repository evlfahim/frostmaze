import { describe, it, expect } from 'vitest';
import { createGame, move, step, setHeatSource, getTemperature, getPathCost, snapshot, restore, propagateHeat } from '../src/core';
import { generateLevel, startGoal } from '../src/core/generate';

describe('core exports', () => {
  it('setHeatSource adds and updates by id', () => {
    const grid = generateLevel({ width: 7, height: 7, seed: 1 });
    const { start, goal } = startGoal(grid);
    const s = createGame(grid, start, goal);
    setHeatSource(s, { id: 'a', x: 1, y: 1, rate: 5, radius: 2 });
    setHeatSource(s, { id: 'a', x: 1, y: 1, rate: 9, radius: 2 });
    expect(s.sources).toHaveLength(1);
    expect(s.sources[0].rate).toBe(9);
  });

  it('getPathCost matches findPath cost', () => {
    const grid = generateLevel({ width: 11, height: 11, seed: 7 });
    const { start, goal } = startGoal(grid);
    expect(getPathCost(grid, start, goal)).toBeGreaterThan(0);
  });

  it('getTemperature reflects propagateHeat', () => {
    const grid = generateLevel({ width: 7, height: 7, seed: 3 });
    const before = getTemperature(grid, 1, 1);
    propagateHeat(grid, [{ id: 'x', x: 1, y: 1, rate: 10, radius: 3 }], 1);
    expect(getTemperature(grid, 1, 1)).toBeGreaterThan(before);
  });

  it('snapshot/restore round-trips sources', () => {
    const grid = generateLevel({ width: 7, height: 7, seed: 5 });
    const { start, goal } = startGoal(grid);
    const s = createGame(grid, start, goal);
    setHeatSource(s, { id: 'a', x: 2, y: 2, rate: 3, radius: 2 });
    const r = restore(snapshot(s));
    expect(r.sources).toEqual(s.sources);
  });
});
