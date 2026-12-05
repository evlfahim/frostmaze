import { describe, it, expect } from 'vitest';
import { generateMaze, assignTemperatureField, generateLevel, startGoal } from '../src/core/generate';
import { getCell, zoneOf } from '../src/core/grid';

describe('generateMaze', () => {
  it('produces a fully connected maze (all floor cells reachable)', () => {
    const grid = generateMaze({ width: 11, height: 11, seed: 42 });
    const floors = grid.cells.filter((c) => !c.wall);
    expect(floors.length).toBeGreaterThan(0);
    // BFS from first floor
    const seen = new Set<string>();
    const q = [floors[0]];
    seen.add(`${floors[0].x},${floors[0].y}`);
    while (q.length) {
      const c = q.shift()!;
      for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
        const n = getCell(grid, c.x + dx, c.y + dy);
        if (n && !n.wall && !seen.has(`${n.x},${n.y}`)) {
          seen.add(`${n.x},${n.y}`);
          q.push(n);
        }
      }
    }
    expect(seen.size).toBe(floors.length);
  });

  it('is deterministic for the same seed', () => {
    const a = generateMaze({ width: 9, height: 9, seed: 7 });
    const b = generateMaze({ width: 9, height: 9, seed: 7 });
    expect(a.cells.map((c) => c.wall)).toEqual(b.cells.map((c) => c.wall));
  });

  it('differs across seeds', () => {
    const a = generateMaze({ width: 9, height: 9, seed: 1 });
    const b = generateMaze({ width: 9, height: 9, seed: 2 });
    expect(a.cells.map((c) => c.wall)).not.toEqual(b.cells.map((c) => c.wall));
  });

  it('keeps the border as walls', () => {
    const grid = generateMaze({ width: 9, height: 9, seed: 3 });
    for (let x = 0; x < grid.width; x++) {
      expect(getCell(grid, x, 0)!.wall).toBe(true);
      expect(getCell(grid, x, grid.height - 1)!.wall).toBe(true);
    }
    for (let y = 0; y < grid.height; y++) {
      expect(getCell(grid, 0, y)!.wall).toBe(true);
      expect(getCell(grid, grid.width - 1, y)!.wall).toBe(true);
    }
  });

  it('rejects even dimensions', () => {
    expect(() => generateMaze({ width: 10, height: 9, seed: 1 })).toThrow();
  });
});

describe('assignTemperatureField', () => {
  it('is deterministic and assigns floor cells a temperature', () => {
    const grid = generateMaze({ width: 9, height: 9, seed: 5 });
    assignTemperatureField(grid);
    const temps = grid.cells.filter((c) => !c.wall).map((c) => c.temperature);
    expect(temps.every((t) => t >= 0 && t <= 100)).toBe(true);
    const grid2 = generateMaze({ width: 9, height: 9, seed: 5 });
    assignTemperatureField(grid2);
    expect(grid2.cells.map((c) => c.temperature)).toEqual(grid.cells.map((c) => c.temperature));
  });

  it('is warmer toward the bottom-right on average', () => {
    const grid = generateMaze({ width: 11, height: 11, seed: 11 });
    assignTemperatureField(grid);
    let top = 0, topN = 0, bottom = 0, bottomN = 0;
    for (const c of grid.cells) {
      if (c.wall) continue;
      if (c.y < grid.height / 2) { top += c.temperature; topN++; }
      else { bottom += c.temperature; bottomN++; }
    }
    expect(bottom / bottomN).toBeGreaterThan(top / topN);
  });

  it('classifies into zones', () => {
    const grid = generateMaze({ width: 9, height: 9, seed: 5 });
    assignTemperatureField(grid);
    for (const c of grid.cells) {
      if (!c.wall) expect(['frost', 'cool', 'warm', 'hot']).toContain(zoneOf(c.temperature));
    }
  });
});

describe('generateLevel / startGoal', () => {
  it('start and goal are floor cells', () => {
    const grid = generateLevel({ width: 11, height: 11, seed: 9 });
    const { start, goal } = startGoal(grid);
    expect(getCell(grid, start.x, start.y)!.wall).toBe(false);
    expect(getCell(grid, goal.x, goal.y)!.wall).toBe(false);
  });
});

describe('default level winnability', () => {
  it('start is walkable and goal is reachable (seed 42, 21x15)', async () => {
    const grid = generateLevel({ width: 21, height: 15, seed: 42 });
    const { start, goal } = startGoal(grid);
    const { isWalkable } = await import('../src/core/rules');
    const { findPath } = await import('../src/core/path');
    expect(isWalkable(grid, start.x, start.y)).toBe(true);
    expect(findPath(grid, start, goal).reachable).toBe(true);
  });
});
