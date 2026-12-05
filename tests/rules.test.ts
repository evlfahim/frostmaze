import { describe, it, expect } from 'vitest';
import { createGrid } from '../src/core/grid';
import { generateLevel, startGoal } from '../src/core/generate';
import { createGame, move, step, isWalkable, moveCost, heatRegen, START_HEAT } from '../src/core/rules';
import type { Grid } from '../src/core/types';

function flatGrid(w: number, h: number, temp: number): Grid {
  const g = createGrid({ width: w, height: h, seed: 1 });
  for (const c of g.cells) {
    c.wall = false;
    c.temperature = temp;
  }
  // border walls
  for (let x = 0; x < w; x++) { g.cells[x].wall = true; g.cells[(h - 1) * w + x].wall = true; }
  for (let y = 0; y < h; y++) { g.cells[y * w].wall = true; g.cells[y * w + w - 1].wall = true; }
  return g;
}

describe('createGame', () => {
  it('initializes state', () => {
    const g = flatGrid(5, 5, 50);
    const s = createGame(g, { x: 1, y: 1 }, { x: 3, y: 3 });
    expect(s.status).toBe('playing');
    expect(s.player.heat).toBe(START_HEAT);
    expect(s.tick).toBe(0);
  });
});

describe('move', () => {
  it('moves into a warm floor cell and decrements heat', () => {
    const g = flatGrid(5, 5, 30); // cool: cost 2, no regen
    const s = createGame(g, { x: 1, y: 1 }, { x: 3, y: 3 });
    const r = move(s, 'right');
    expect(r.moved).toBe(true);
    expect(s.player.x).toBe(2);
    expect(s.player.heat).toBeLessThan(START_HEAT);
    expect(s.tick).toBe(1);
  });

  it('blocks on walls', () => {
    const g = flatGrid(5, 5, 50);
    const s = createGame(g, { x: 1, y: 1 }, { x: 3, y: 3 });
    const r = move(s, 'up');
    expect(r.moved).toBe(false);
    expect(r.reason).toBe('blocked-wall');
  });

  it('blocks frost cells with no warm neighbor', () => {
    const g = flatGrid(5, 5, 10); // all frost
    const s = createGame(g, { x: 1, y: 1 }, { x: 3, y: 3 });
    const r = move(s, 'right');
    expect(r.moved).toBe(false);
    expect(r.reason).toBe('blocked-frost');
  });

  it('allows frost cells adjacent to warm tiles', () => {
    const g = flatGrid(5, 5, 10);
    g.cells[1 * 5 + 3].temperature = 60; // warm at (3,1)
    const s = createGame(g, { x: 1, y: 1 }, { x: 3, y: 3 });
    // move right twice: (2,1) is frost but adjacent to warm (3,1)? (2,1) neighbors (3,1) warm -> walkable
    const r = move(s, 'right');
    expect(r.moved).toBe(true);
  });

  it('wins when reaching the goal', () => {
    const g = flatGrid(5, 5, 50);
    const s = createGame(g, { x: 1, y: 1 }, { x: 2, y: 1 });
    const r = move(s, 'right');
    expect(r.reason).toBe('won');
    expect(s.status).toBe('won');
  });

  it('loses when heat runs out', () => {
    const g = flatGrid(5, 5, 30); // cool, cost 2
    const s = createGame(g, { x: 1, y: 1 }, { x: 3, y: 3 }, 3);
    move(s, 'right'); // heat 1
    const r = move(s, 'right'); // needs 2, has 1 -> lost
    expect(r.reason).toBe('no-heat');
    expect(s.status).toBe('lost');
  });

  it('does nothing when game is over', () => {
    const g = flatGrid(5, 5, 50);
    const s = createGame(g, { x: 1, y: 1 }, { x: 2, y: 1 });
    move(s, 'right'); // won
    const r = move(s, 'right');
    expect(r.moved).toBe(false);
    expect(r.reason).toBe('already-over');
  });
});

describe('step', () => {
  it('advances tick without moving', () => {
    const g = flatGrid(5, 5, 50);
    const s = createGame(g, { x: 1, y: 1 }, { x: 3, y: 3 });
    step(s);
    expect(s.tick).toBe(1);
    expect(s.player.x).toBe(1);
  });
});

describe('cost/regen helpers', () => {
  it('moveCost and heatRegen by zone', () => {
    const g = flatGrid(5, 5, 50);
    expect(moveCost(g, 1, 1)).toBe(1); // warm
    expect(heatRegen(g, 1, 1)).toBe(2);
    g.cells[1 * 5 + 1].temperature = 80;
    expect(heatRegen(g, 1, 1)).toBe(4);
    g.cells[1 * 5 + 1].temperature = 30;
    expect(moveCost(g, 1, 1)).toBe(2);
    expect(heatRegen(g, 1, 1)).toBe(0);
  });
});

describe('integration with generated level', () => {
  it('start cell is walkable and game starts playing', () => {
    const grid = generateLevel({ width: 11, height: 11, seed: 5 });
    const { start, goal } = startGoal(grid);
    const s = createGame(grid, start, goal);
    expect(s.status).toBe('playing');
    const startCell = grid.cells[start.y * grid.width + start.x];
    expect(startCell.wall).toBe(false);
  });
});

describe('step win/lose/heat', () => {
  it('costs 1 heat and advances tick', () => {
    const g = flatGrid(5, 5, 50);
    const s = createGame(g, { x: 1, y: 1 }, { x: 3, y: 3 });
    const before = s.player.heat;
    step(s);
    expect(s.player.heat).toBe(before - 1);
    expect(s.tick).toBe(1);
  });
  it('wins when player is on goal', () => {
    const g = flatGrid(5, 5, 50);
    const s = createGame(g, { x: 2, y: 2 }, { x: 2, y: 2 });
    step(s);
    expect(s.status).toBe('won');
  });
  it('loses when heat reaches 0', () => {
    const g = flatGrid(5, 5, 50);
    const s = createGame(g, { x: 1, y: 1 }, { x: 3, y: 3 }, 1);
    step(s);
    expect(s.status).toBe('lost');
  });
  it('does nothing when game is over', () => {
    const g = flatGrid(5, 5, 50);
    const s = createGame(g, { x: 1, y: 1 }, { x: 3, y: 3 });
    s.status = 'won';
    const tick = s.tick;
    step(s);
    expect(s.tick).toBe(tick);
  });
});
