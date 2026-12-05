// Grid utilities: seeded RNG, cell access, temperature zone classification.
import type { Cell, Grid, MazeConfig, TemperatureZone, Vec2 } from './types';

/** Deterministic RNG (mulberry32). */
export function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function indexOf(grid: Grid, x: number, y: number): number {
  return y * grid.width + x;
}

export function inBounds(grid: Grid, x: number, y: number): boolean {
  return x >= 0 && y >= 0 && x < grid.width && y < grid.height;
}

export function getCell(grid: Grid, x: number, y: number): Cell | undefined {
  if (!inBounds(grid, x, y)) return undefined;
  return grid.cells[indexOf(grid, x, y)];
}

export function setCell(grid: Grid, x: number, y: number, patch: Partial<Cell>): Cell {
  const cell = getCell(grid, x, y);
  if (!cell) throw new Error(`Cell out of bounds: ${x},${y}`);
  Object.assign(cell, patch);
  return cell;
}

/** Classify a temperature value into a zone. */
export function zoneOf(temperature: number): TemperatureZone {
  if (temperature < 20) return 'frost';
  if (temperature < 45) return 'cool';
  if (temperature < 70) return 'warm';
  return 'hot';
}

/** Create an empty grid (all walls) with a seed. */
export function createGrid(config: MazeConfig): Grid {
  const { width, height, seed } = config;
  if (width < 2 || height < 2) throw new Error('Grid must be at least 2x2');
  const cells: Cell[] = [];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      cells.push({ x, y, wall: true, temperature: 0 });
    }
  }
  return { width, height, seed, cells };
}

export function neighborsOf(grid: Grid, x: number, y: number): Vec2[] {
  const out: Vec2[] = [];
  const dirs = [
    { x: 0, y: -1 },
    { x: 0, y: 1 },
    { x: -1, y: 0 },
    { x: 1, y: 0 },
  ];
  for (const d of dirs) {
    const nx = x + d.x;
    const ny = y + d.y;
    if (inBounds(grid, nx, ny)) out.push({ x: nx, y: ny });
  }
  return out;
}
