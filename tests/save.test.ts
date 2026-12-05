import { describe, it, expect } from 'vitest';
import { generateLevel, startGoal } from '../src/core/generate';
import { createGame, move, step } from '../src/core/rules';
import {
  snapshot, restore, serialize, deserialize,
  saveToStorage, loadFromStorage, replay,
  type KeyValueStorage,
} from '../src/core/save';

function freshState(seed = 42) {
  const grid = generateLevel({ width: 11, height: 9, seed });
  const { start, goal } = startGoal(grid);
  return createGame(grid, start, goal);
}

describe('snapshot/restore', () => {
  it('round-trips a game state', () => {
    const s = freshState();
    move(s, 'right'); move(s, 'down');
    const r = restore(snapshot(s));
    expect(r).toEqual(s);
  });

  it('snapshot is a deep copy (mutating restore does not affect original)', () => {
    const s = freshState();
    const snap = snapshot(s);
    snap.player.x = 999;
    snap.grid.cells[0].temperature = -1;
    expect(s.player.x).not.toBe(999);
    expect(s.grid.cells[0].temperature).not.toBe(-1);
  });

  it('rejects invalid snapshots', () => {
    expect(() => restore(null as never)).toThrow();
    expect(() => restore({} as never)).toThrow();
  });
});

describe('serialize/deserialize', () => {
  it('round-trips through JSON', () => {
    const s = freshState();
    move(s, 'right');
    const r = deserialize(serialize(s));
    expect(r).toEqual(s);
  });
});

describe('storage', () => {
  function fakeStorage(): KeyValueStorage & { data: Map<string, string> } {
    const data = new Map<string, string>();
    return {
      data,
      getItem: (k) => data.get(k) ?? null,
      setItem: (k, v) => { data.set(k, v); },
      removeItem: (k) => { data.delete(k); },
    };
  }

  it('saves and loads a game', () => {
    const s = freshState();
    move(s, 'right');
    const st = fakeStorage();
    saveToStorage(s, st, 'frostmaze');
    const loaded = loadFromStorage(st, 'frostmaze');
    expect(loaded).not.toBeNull();
    expect(loaded!.player.x).toBe(s.player.x);
    expect(loaded!.tick).toBe(s.tick);
  });

  it('returns null for missing or corrupt data', () => {
    const st = fakeStorage();
    expect(loadFromStorage(st, 'nope')).toBeNull();
    st.setItem('bad', 'not json');
    expect(loadFromStorage(st, 'bad')).toBeNull();
  });
});

describe('replay', () => {
  it('replays a seeded run deterministically', () => {
    const s = freshState(7);
    const snap = snapshot(s);
    const actions = [
      { type: 'move' as const, dir: 'right' as const },
      { type: 'move' as const, dir: 'down' as const },
      { type: 'wait' as const },
      { type: 'move' as const, dir: 'left' as const },
    ];
    const a = replay(snap, actions);
    const b = replay(snap, actions);
    expect(a).toEqual(b);
    const live = freshState(7);
    move(live, 'right'); move(live, 'down'); step(live); move(live, 'left');
    expect(a).toEqual(live);
  });

  it('replay matches live play', () => {
    const s = freshState(11);
    const snap = snapshot(s);
    const actions = [
      { type: 'move' as const, dir: 'right' as const },
      { type: 'move' as const, dir: 'down' as const },
      { type: 'wait' as const },
    ];
    const replayed = replay(snap, actions);
    const live = freshState(11);
    move(live, 'right'); move(live, 'down'); step(live);
    expect(replayed).toEqual(live);
  });
});
