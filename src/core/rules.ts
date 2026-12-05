// Player movement, frost blocking, and warm-tile opening rules. Pure, no DOM.
import type { Direction, GameState, Grid, HeatSource, Vec2 } from './types';
import { DIRECTIONS } from './types';
import { getCell, neighborsOf, zoneOf } from './grid';
import { getTemperature, propagateHeat } from './heat';

export const START_HEAT = 100;
export const FROST_THRESHOLD = 20;

export interface MoveResult {
  state: GameState;
  moved: boolean;
  reason: 'ok' | 'blocked-wall' | 'blocked-frost' | 'no-heat' | 'won' | 'lost' | 'already-over';
}

/** Create a fresh game state from a generated grid. */
export function createGame(grid: Grid, start: Vec2, goal: Vec2, heat = START_HEAT, sources: HeatSource[] = []): GameState {
  return {
    grid,
    player: { x: start.x, y: start.y, heat },
    start: { ...start },
    goal: { ...goal },
    tick: 0,
    status: 'playing',
    stats: { frostExposure: 0, moves: 0 },
    sources: sources.map((s) => ({ ...s })),
  };
}

/** Is a floor cell walkable? Frost blocks unless adjacent to a warm/hot tile. */
export function isWalkable(grid: Grid, x: number, y: number): boolean {
  const cell = getCell(grid, x, y);
  if (!cell || cell.wall) return false;
  const zone = zoneOf(cell.temperature);
  if (zone !== 'frost') return true;
  // Warmth melts frost: a frost tile next to a cool/warm/hot floor tile is passable.
  return neighborsOf(grid, x, y).some((n) => {
    const nc = getCell(grid, n.x, n.y);
    if (!nc || nc.wall) return false;
    const nz = zoneOf(nc.temperature);
    return nz === 'cool' || nz === 'warm' || nz === 'hot';
  });
}

/** Heat cost and regen for entering a cell, by zone. */
export function moveCost(grid: Grid, x: number, y: number): number {
  const cell = getCell(grid, x, y);
  if (!cell || cell.wall) return Infinity;
  const zone = zoneOf(cell.temperature);
  if (zone === 'cool') return 2;
  if (zone === 'warm') return 1;
  if (zone === 'hot') return 1;
  return 1; // frost (opened) costs 1
}

export function heatRegen(grid: Grid, x: number, y: number): number {
  const cell = getCell(grid, x, y);
  if (!cell || cell.wall) return 0;
  const zone = zoneOf(cell.temperature);
  if (zone === 'warm') return 2;
  if (zone === 'hot') return 4;
  return 0;
}

/** Attempt to move the player in a direction. Mutates and returns the state. */
export function move(state: GameState, dir: Direction): MoveResult {
  if (state.status !== 'playing') {
    return { state, moved: false, reason: 'already-over' };
  }
  const d = DIRECTIONS[dir];
  const nx = state.player.x + d.x;
  const ny = state.player.y + d.y;
  const cell = getCell(state.grid, nx, ny);
  if (!cell || cell.wall) {
    return { state, moved: false, reason: 'blocked-wall' };
  }
  if (!isWalkable(state.grid, nx, ny)) {
    return { state, moved: false, reason: 'blocked-frost' };
  }
  const cost = moveCost(state.grid, nx, ny);
  if (state.player.heat < cost) {
    state.status = 'lost';
    state.tick += 1;
    propagateHeat(state.grid, state.sources, 1);
    return { state, moved: false, reason: 'no-heat' };
  }
  state.player.heat -= cost;
  state.player.heat = Math.min(START_HEAT, state.player.heat + heatRegen(state.grid, nx, ny));
  state.player.x = nx;
  state.player.y = ny;
  state.tick += 1;
  state.stats.moves += 1;
  propagateHeat(state.grid, state.sources, 1);
  const zone = zoneOf(getTemperature(state.grid, nx, ny));
  if (zone === 'frost') state.stats.frostExposure += 1;

  if (nx === state.goal.x && ny === state.goal.y) {
    state.status = 'won';
    return { state, moved: true, reason: 'won' };
  }
  if (state.player.heat <= 0) {
    state.status = 'lost';
    return { state, moved: true, reason: 'lost' };
  }
  return { state, moved: true, reason: 'ok' };
}

/** Advance one tick without moving (e.g. waiting). Costs heat and time. */
export function step(state: GameState): GameState {
  if (state.status !== 'playing') return state;
  state.tick += 1;
  propagateHeat(state.grid, state.sources, 1);
  // Waiting costs 1 heat (time pressure).
  state.player.heat = Math.max(0, state.player.heat - 1);
  const zone = zoneOf(getTemperature(state.grid, state.player.x, state.player.y));
  if (zone === 'frost') state.stats.frostExposure += 1;
  if (state.player.x === state.goal.x && state.player.y === state.goal.y) {
    state.status = 'won';
    return state;
  }
  if (state.player.heat <= 0) {
    state.status = 'lost';
    return state;
  }
  return state;
}
