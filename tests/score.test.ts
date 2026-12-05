import { describe, it, expect } from 'vitest';
import { createGame, move, step } from '../src/core/rules';
import { computeScore, score } from '../src/core/score';
import { generateLevel, startGoal } from '../src/core/generate';
import type { Grid } from '../src/core/types';

function flatGrid(w: number, h: number, temp: number): Grid {
  const cells = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const wall = x === 0 || y === 0 || x === w - 1 || y === h - 1;
      cells.push({ x, y, wall, temperature: wall ? 0 : temp });
    }
  }
  return { width: w, height: h, seed: 1, cells };
}

describe('computeScore', () => {
  it('returns full heat efficiency at start', () => {
    const g = flatGrid(3, 3, 80);
    const s = createGame(g, { x: 1, y: 1 }, { x: 1, y: 1 });
    const b = computeScore(s);
    expect(b.heatEfficiency).toBe(1);
    expect(b.timeScore).toBe(1);
    expect(b.frostScore).toBe(1);
    expect(b.total).toBe(1000);
  });

  it('decreases heat efficiency as heat is spent', () => {
    const g = flatGrid(3, 3, 80);
    const s = createGame(g, { x: 1, y: 1 }, { x: 1, y: 1 }, 50);
    const b = computeScore(s);
    expect(b.heatEfficiency).toBeCloseTo(0.5);
  });

  it('decays time score with ticks', () => {
    const g = flatGrid(3, 3, 80);
    const s = createGame(g, { x: 1, y: 1 }, { x: 2, y: 2 });
    for (let i = 0; i < 100; i++) step(s);
    const b = computeScore(s);
    expect(b.timeScore).toBeCloseTo(0.5);
  });

  it('penalizes frost exposure', () => {
    const g = flatGrid(3, 3, 10); // frost
    const s = createGame(g, { x: 1, y: 1 }, { x: 2, y: 2 });
    // frost cells are blocked unless adjacent to warm/hot; force exposure via step
    for (let i = 0; i < 25; i++) step(s);
    const b = computeScore(s);
    expect(b.frostScore).toBeCloseTo(0.5);
  });

  it('score() returns the total', () => {
    const g = flatGrid(3, 3, 80);
    const s = createGame(g, { x: 1, y: 1 }, { x: 1, y: 1 });
    expect(score(s)).toBe(computeScore(s).total);
  });

  it('is deterministic for identical runs', () => {
    const g = generateLevel({ width: 7, height: 7, seed: 42 });
    const { start, goal } = startGoal(g);
    const s1 = createGame(g, start, goal);
    const s2 = createGame(g, start, goal);
    expect(computeScore(s1)).toEqual(computeScore(s2));
  });
});

describe('stats tracking', () => {
  it('counts moves and frost exposure on move', () => {
    const g = flatGrid(4, 4, 10);
    // make a warm neighbor so frost is walkable
    g.cells[1 * 4 + 2].temperature = 80; // (2,1) warm
    const s = createGame(g, { x: 1, y: 1 }, { x: 2, y: 1 });
    move(s, 'right');
    expect(s.stats.moves).toBe(1);
    // (2,1) is warm, not frost
    expect(s.stats.frostExposure).toBe(0);
  });

  it('counts frost exposure when stepping on frost', () => {
    const g = flatGrid(4, 4, 10);
    g.cells[1 * 4 + 2].temperature = 80;
    const s = createGame(g, { x: 1, y: 1 }, { x: 2, y: 1 });
    step(s);
    expect(s.stats.frostExposure).toBe(1);
  });
});
