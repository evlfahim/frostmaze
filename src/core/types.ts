// Core types for FrostMaze. Pure data, no DOM.

export interface Vec2 {
  x: number;
  y: number;
}

export type Direction = 'up' | 'down' | 'left' | 'right';

export const DIRECTIONS: Record<Direction, Vec2> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

/** Temperature zones used for frost/warmth classification. */
export type TemperatureZone = 'frost' | 'cool' | 'warm' | 'hot';

/** A single cell in the maze grid. */
export interface Cell {
  x: number;
  y: number;
  /** true = wall, false = floor */
  wall: boolean;
  /** Temperature in degrees (arbitrary units, e.g. 0 = freezing, 100 = hot). */
  temperature: number;
}

export interface Grid {
  width: number;
  height: number;
  seed: number;
  cells: Cell[];
}

export interface MazeConfig {
  width: number;
  height: number;
  seed: number;
}

export interface HeatSource {
  id: string;
  x: number;
  y: number;
  /** Heat added per tick (positive) or removed (negative). */
  rate: number;
  /** Radius of influence in tiles. */
  radius: number;
}

export interface PlayerState {
  x: number;
  y: number;
  /** Heat budget remaining. */
  heat: number;
}

/** Per-run stats tracked by the core (not part of the grid). */
export interface RunStats {
  /** Number of ticks spent in frost-zone cells. */
  frostExposure: number;
  /** Total moves made. */
  moves: number;
}
export interface GameState {
  grid: Grid;
  player: PlayerState;
  start: Vec2;
  goal: Vec2;
  tick: number;
  status: 'playing' | 'won' | 'lost';
  stats: RunStats;
  /** Active heat sources/drains driving the temperature field. */
  sources: HeatSource[];
}


// Re-export HeatSource for convenience (already exported above).
