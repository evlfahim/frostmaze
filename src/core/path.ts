// Heat-aware pathfinding and level completion checks. Pure, no DOM.
import type { GameState, Grid, Vec2 } from './types';
import { getCell, neighborsOf } from './grid';
import { isWalkable, moveCost } from './rules';

export interface PathResult {
  path: Vec2[];
  cost: number;
  reachable: boolean;
}

/**
 * Dijkstra over walkable cells. Cost of entering a cell = moveCost (heat).
 * Returns the cheapest path from start to goal (inclusive).
 */
export function findPath(grid: Grid, start: Vec2, goal: Vec2): PathResult {
  const startCell = getCell(grid, start.x, start.y);
  const goalCell = getCell(grid, goal.x, goal.y);
  if (!startCell || startCell.wall || !goalCell || goalCell.wall) {
    return { path: [], cost: Infinity, reachable: false };
  }
  const key = (x: number, y: number) => `${x},${y}`;
  const dist = new Map<string, number>();
  const prev = new Map<string, string>();
  const visited = new Set<string>();
  dist.set(key(start.x, start.y), 0);

  while (true) {
    let bestKey: string | null = null;
    let bestDist = Infinity;
    for (const [k, d] of dist) {
      if (visited.has(k)) continue;
      if (d < bestDist) { bestDist = d; bestKey = k; }
    }
    if (bestKey === null) break;
    if (bestKey === key(goal.x, goal.y)) break;
    visited.add(bestKey);
    const [cx, cy] = bestKey.split(',').map(Number);
    for (const n of neighborsOf(grid, cx, cy)) {
      if (!isWalkable(grid, n.x, n.y)) continue;
      const nk = key(n.x, n.y);
      if (visited.has(nk)) continue;
      const nd = bestDist + moveCost(grid, n.x, n.y);
      if (nd < (dist.get(nk) ?? Infinity)) {
        dist.set(nk, nd);
        prev.set(nk, bestKey);
      }
    }
  }

  const gk = key(goal.x, goal.y);
  if (!dist.has(gk)) return { path: [], cost: Infinity, reachable: false };
  const path: Vec2[] = [];
  let cur: string | undefined = gk;
  while (cur) {
    const [x, y] = cur.split(',').map(Number);
    path.unshift({ x, y });
    if (cur === key(start.x, start.y)) break;
    cur = prev.get(cur);
  }
  if (path.length === 0 || path[0].x !== start.x || path[0].y !== start.y) {
    return { path: [], cost: Infinity, reachable: false };
  }
  return { path, cost: dist.get(gk) ?? Infinity, reachable: true };
}

/** Check whether the goal is reachable from the player's current position. */
export function isGoalReachable(state: GameState): boolean {
  return findPath(state.grid, state.player, state.goal).reachable;
}

/** Level completion check: won if player reached goal; lost if heat is gone. */
export function checkCompletion(state: GameState): 'playing' | 'won' | 'lost' {
  if (state.status !== 'playing') return state.status;
  if (state.player.x === state.goal.x && state.player.y === state.goal.y) {
    state.status = 'won';
    return 'won';
  }
  if (state.player.heat <= 0) {
    state.status = 'lost';
    return 'lost';
  }
  return 'playing';
}

/** Heat cost of the cheapest path from start to goal (Infinity if unreachable). */
export function getPathCost(grid: Grid, start: Vec2, goal: Vec2): number {
  return findPath(grid, start, goal).cost;
}
