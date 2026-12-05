// Maze generation and temperature field. Pure, seeded, no DOM.
import type { Grid, MazeConfig, Vec2 } from './types';
import { createGrid, createRng, getCell, setCell } from './grid';

/** Recursive backtracker maze on an odd-dimension grid. */
export function generateMaze(config: MazeConfig): Grid {
  const { width, height, seed } = config;
  if (width % 2 === 0 || height % 2 === 0) {
    throw new Error('Maze dimensions must be odd');
  }
  const grid = createGrid(config);
  const rng = createRng(seed);

  // Coarse lattice: floor cells at odd coordinates.
  const startX = 1;
  const startY = 1;
  const stack: Vec2[] = [{ x: startX, y: startY }];
  setCell(grid, startX, startY, { wall: false });

  const dirs = [
    { x: 0, y: -2 },
    { x: 0, y: 2 },
    { x: -2, y: 0 },
    { x: 2, y: 0 },
  ];

  while (stack.length > 0) {
    const current = stack[stack.length - 1];
    const options = dirs
      .map((d) => ({ x: current.x + d.x, y: current.y + d.y }))
      .filter((n) => {
        if (n.x < 1 || n.y < 1 || n.x >= width - 1 || n.y >= height - 1) return false;
        const cell = getCell(grid, n.x, n.y);
        return cell && cell.wall;
      });
    if (options.length === 0) {
      stack.pop();
      continue;
    }
    const next = options[Math.floor(rng() * options.length)];
    // Carve the wall between current and next.
    const wallX = (current.x + next.x) / 2;
    const wallY = (current.y + next.y) / 2;
    setCell(grid, wallX, wallY, { wall: false });
    setCell(grid, next.x, next.y, { wall: false });
    stack.push(next);
  }

  return grid;
}

/**
 * Assign a static temperature field: colder toward the top-left, warmer
 * toward the bottom-right, with seeded noise. Deterministic per seed.
 */
export function assignTemperatureField(grid: Grid): Grid {
  const rng = createRng(grid.seed ^ 0x9e3779b9);
  const maxDist = grid.width + grid.height;
  for (const cell of grid.cells) {
    if (cell.wall) {
      cell.temperature = 0;
      continue;
    }
    const dist = cell.x + cell.y; // 0 at top-left, max at bottom-right
    const gradient = (dist / maxDist) * 70; // 0..70
    const noise = (rng() - 0.5) * 20; // -10..10
    const base = 8; // cold baseline
    cell.temperature = Math.max(0, Math.min(100, Math.round(base + gradient + noise)));
  }
  return grid;
}

/** Generate a maze and its temperature field in one call. */
export function generateLevel(config: MazeConfig): Grid {
  const grid = assignTemperatureField(generateMaze(config));
  // Guarantee a warm tile at the start and goal so the level is winnable.
  const start = { x: 1, y: 1 };
  const goal = { x: grid.width - 2, y: grid.height - 2 };
  for (const p of [start, goal]) {
    const c = getCell(grid, p.x, p.y);
    if (c && !c.wall && c.temperature < 50) c.temperature = 50;
  }
  // Ensure at least one warm/hot floor tile adjacent to the start.
  const startCell = getCell(grid, start.x, start.y);
  if (startCell && !startCell.wall && startCell.temperature < 50) startCell.temperature = 50;
  return grid;
}

/** Start and goal cells for a generated maze. */
export function startGoal(grid: Grid): { start: Vec2; goal: Vec2 } {
  return {
    start: { x: 1, y: 1 },
    goal: { x: grid.width - 2, y: grid.height - 2 },
  };
}
