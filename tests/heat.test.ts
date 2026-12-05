import { describe, it, expect } from 'vitest';
import { generateLevel } from '../src/core/generate';
import { propagateHeat, getTemperature, addSource, removeSource } from '../src/core/heat';
import type { HeatSource } from '../src/core/types';

describe('heat propagation', () => {
  it('raises temperature near a heat source', () => {
    const grid = generateLevel({ width: 9, height: 9, seed: 1 });
    const src: HeatSource = { id: 's1', x: 1, y: 1, rate: 10, radius: 3 };
    const before = getTemperature(grid, 1, 1);
    propagateHeat(grid, [src], 1);
    expect(getTemperature(grid, 1, 1)).toBeGreaterThan(before);
  });

  it('drains temperature with negative rate', () => {
    const grid = generateLevel({ width: 9, height: 9, seed: 1 });
    const src: HeatSource = { id: 'd1', x: 1, y: 1, rate: -5, radius: 3 };
    const before = getTemperature(grid, 1, 1);
    propagateHeat(grid, [src], 1);
    expect(getTemperature(grid, 1, 1)).toBeLessThan(before);
  });

  it('is deterministic for the same seed and sources', () => {
    const g1 = generateLevel({ width: 9, height: 9, seed: 7 });
    const g2 = generateLevel({ width: 9, height: 9, seed: 7 });
    const src: HeatSource = { id: 's', x: 3, y: 3, rate: 8, radius: 4 };
    propagateHeat(g1, [src], 3);
    propagateHeat(g2, [src], 3);
    for (let i = 0; i < g1.cells.length; i++) {
      expect(g1.cells[i].temperature).toBe(g2.cells[i].temperature);
    }
  });

  it('clamps temperature to [0, 100]', () => {
    const grid = generateLevel({ width: 9, height: 9, seed: 1 });
    const src: HeatSource = { id: 'hot', x: 1, y: 1, rate: 1000, radius: 8 };
    propagateHeat(grid, [src], 5);
    for (const c of grid.cells) {
      expect(c.temperature).toBeGreaterThanOrEqual(0);
      expect(c.temperature).toBeLessThanOrEqual(100);
    }
  });

  it('does not affect walls', () => {
    const grid = generateLevel({ width: 9, height: 9, seed: 1 });
    const src: HeatSource = { id: 's', x: 1, y: 1, rate: 50, radius: 8 };
    propagateHeat(grid, [src], 2);
    for (const c of grid.cells) {
      if (c.wall) expect(c.temperature).toBe(0);
    }
  });

  it('falls off with distance (center hotter than edge)', () => {
    const grid = generateLevel({ width: 11, height: 11, seed: 3 });
    const src: HeatSource = { id: 's', x: 5, y: 5, rate: 20, radius: 4 };
    const beforeCenter = getTemperature(grid, 5, 5);
    const beforeEdge = getTemperature(grid, 9, 5);
    propagateHeat(grid, [src], 1);
    const centerDelta = getTemperature(grid, 5, 5) - beforeCenter;
    const edgeDelta = getTemperature(grid, 9, 5) - beforeEdge;
    expect(centerDelta).toBeGreaterThan(edgeDelta);
  });

  it('getTemperature returns 0 for out-of-bounds', () => {
    const grid = generateLevel({ width: 9, height: 9, seed: 1 });
    expect(getTemperature(grid, -1, 0)).toBe(0);
    expect(getTemperature(grid, 0, 99)).toBe(0);
  });

  it('addSource/removeSource manage the list', () => {
    const s: HeatSource = { id: 'a', x: 1, y: 1, rate: 5, radius: 2 };
    const list = addSource([], s);
    expect(list).toHaveLength(1);
    expect(removeSource(list, 'a')).toHaveLength(0);
  });
});
