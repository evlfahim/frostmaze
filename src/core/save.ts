// Local save/restore and seeded replay. Pure, no DOM (storage injected).
import type { Direction, GameState } from './types';
import { move, step } from './rules';

/** JSON-serializable snapshot of a GameState. */
export type GameSnapshot = GameState;

/** Deep-clone the state into a plain snapshot. */
export function snapshot(state: GameState): GameSnapshot {
  return JSON.parse(JSON.stringify(state)) as GameSnapshot;
}

/** Restore a snapshot into a fresh GameState (validated). */
export function restore(snap: GameSnapshot): GameState {
  if (!snap || typeof snap !== 'object') throw new Error('Invalid snapshot');
  if (!snap.grid || !Array.isArray(snap.grid.cells)) throw new Error('Invalid snapshot: grid');
  if (!snap.player || typeof snap.player.x !== 'number') throw new Error('Invalid snapshot: player');
  if (!snap.start || !snap.goal) throw new Error('Invalid snapshot: start/goal');
  const grid = {
    width: snap.grid.width,
    height: snap.grid.height,
    seed: snap.grid.seed,
    cells: snap.grid.cells.map((c) => ({ x: c.x, y: c.y, wall: !!c.wall, temperature: c.temperature })),
  };
  return {
    grid,
    player: { x: snap.player.x, y: snap.player.y, heat: snap.player.heat },
    start: { x: snap.start.x, y: snap.start.y },
    goal: { x: snap.goal.x, y: snap.goal.y },
    tick: snap.tick ?? 0,
    status: snap.status ?? 'playing',
    stats: { frostExposure: snap.stats?.frostExposure ?? 0, moves: snap.stats?.moves ?? 0 },
    sources: Array.isArray(snap.sources) ? snap.sources.map((s) => ({ id: s.id, x: s.x, y: s.y, rate: s.rate, radius: s.radius })) : [],
  };
}

/** Serialize a snapshot to a JSON string. */
export function serialize(state: GameState): string {
  return JSON.stringify(snapshot(state));
}

/** Parse a JSON string back into a GameState. */
export function deserialize(json: string): GameState {
  return restore(JSON.parse(json) as GameSnapshot);
}

/** Minimal storage interface (satisfied by localStorage). */
export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem?(key: string): void;
}

/** Save a game to storage under a key. */
export function saveToStorage(state: GameState, storage: KeyValueStorage, key: string): void {
  storage.setItem(key, serialize(state));
}

/** Load a game from storage; returns null if absent or invalid. */
export function loadFromStorage(storage: KeyValueStorage, key: string): GameState | null {
  const raw = storage.getItem(key);
  if (!raw) return null;
  try {
    return deserialize(raw);
  } catch {
    return null;
  }
}

export type ReplayAction = { type: 'move'; dir: Direction } | { type: 'wait' };

/** Replay a list of actions from a snapshot, returning the final state. */
export function replay(snap: GameSnapshot, actions: ReplayAction[]): GameState {
  const state = restore(snap);
  for (const a of actions) {
    if (a.type === 'move') move(state, a.dir);
    else step(state);
  }
  return state;
}

/** Convenience: replay from a JSON string. */
export function replayJson(json: string, actions: ReplayAction[]): GameState {
  return replay(JSON.parse(json) as GameSnapshot, actions);
}
