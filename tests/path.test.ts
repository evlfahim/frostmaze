import { describe, it, expect } from 'vitest';
import { generateLevel, startGoal } from '../src/core/generate';
import { createGame, move } from '../src/core/rules';
import { findPath, isGoalReachable, checkCompletion } from '../src/core/path';

describe('findPath', () => {
  it('finds a reachable path from start to goal', () => {
    const grid = generateLevel({ width: 11, height: 11, seed: 42 });
    const { start, goal } = startGoal(grid);
    const result = findPath(grid, start, goal);
    expect(result.reachable).toBe(true);
    expect(result.path[0]).toEqual(start);
    expect(result.path[result.path.length - 1]).toEqual(goal);
    expect(result.cost).toBeGreaterThan(0);
  });

  it('path is contiguous and walkable', () => {
    const grid = generateLevel({ width: 11, height: 11, seed: 7 });
    const { start, goal } = startGoal(grid);
    const { path } = findPath(grid, start, goal);
    for (let i = 1; i < path.length; i++) {
      const d = Math.abs(path[i].x - path[i - 1].x) + Math.abs(path[i].y - path[i - 1].y);
      expect(d).toBe(1);
    }
  });

  it('is deterministic for the same seed', () => {
    const a = findPath(generateLevel({ width: 11, height: 11, seed: 99 }), { x: 1, y: 1 }, { x: 9, y: 9 });
    const b = findPath(generateLevel({ width: 11, height: 11, seed: 99 }), { x: 1, y: 1 }, { x: 9, y: 9 });
    expect(a.path).toEqual(b.path);
    expect(a.cost).toBe(b.cost);
  });

  it('returns unreachable for wall goal', () => {
    const grid = generateLevel({ width: 7, height: 7, seed: 1 });
    const result = findPath(grid, { x: 1, y: 1 }, { x: 0, y: 0 });
    expect(result.reachable).toBe(false);
  });
});

describe('isGoalReachable', () => {
  it('is true at game start', () => {
    const grid = generateLevel({ width: 11, height: 11, seed: 5 });
    const { start, goal } = startGoal(grid);
    const state = createGame(grid, start, goal);
    expect(isGoalReachable(state)).toBe(true);
  });
});

describe('checkCompletion', () => {
  it('marks won when player is at goal', () => {
    const grid = generateLevel({ width: 7, height: 7, seed: 3 });
    const { start, goal } = startGoal(grid);
    const state = createGame(grid, start, goal);
    state.player.x = goal.x;
    state.player.y = goal.y;
    expect(checkCompletion(state)).toBe('won');
    expect(state.status).toBe('won');
  });

  it('marks lost when heat is zero', () => {
    const grid = generateLevel({ width: 7, height: 7, seed: 3 });
    const { start, goal } = startGoal(grid);
    const state = createGame(grid, start, goal);
    state.player.heat = 0;
    expect(checkCompletion(state)).toBe('lost');
  });

  it('stays playing otherwise', () => {
    const grid = generateLevel({ width: 7, height: 7, seed: 3 });
    const { start, goal } = startGoal(grid);
    const state = createGame(grid, start, goal);
    expect(checkCompletion(state)).toBe('playing');
  });

  it('does not override a finished status', () => {
    const grid = generateLevel({ width: 7, height: 7, seed: 3 });
    const { start, goal } = startGoal(grid);
    const state = createGame(grid, start, goal);
    state.status = 'won';
    expect(checkCompletion(state)).toBe('won');
  });
});
