import { describe, it, expect } from 'vitest';
import { createGrid, createRng, getCell, zoneOf, neighborsOf, setCell } from '../src/core/grid';

describe('createRng', () => {
  it('is deterministic for the same seed', () => {
    const a = createRng(42);
    const b = createRng(42);
    for (let i = 0; i < 10; i++) expect(a()).toBe(b());
  });
  it('differs across seeds', () => {
    const a = createRng(1);
    const b = createRng(2);
    const seqA = Array.from({ length: 5 }, () => a());
    const seqB = Array.from({ length: 5 }, () => b());
    expect(seqA).not.toEqual(seqB);
  });
});

describe('createGrid', () => {
  it('creates a grid with all walls and correct size', () => {
    const g = createGrid({ width: 5, height: 4, seed: 7 });
    expect(g.cells).toHaveLength(20);
    expect(g.cells.every((c) => c.wall)).toBe(true);
    expect(g.seed).toBe(7);
  });
  it('rejects tiny grids', () => {
    expect(() => createGrid({ width: 1, height: 4, seed: 1 })).toThrow();
  });
});

describe('cell access', () => {
  it('gets and sets cells', () => {
    const g = createGrid({ width: 3, height: 3, seed: 1 });
    expect(getCell(g, 1, 1)?.wall).toBe(true);
    setCell(g, 1, 1, { wall: false, temperature: 55 });
    expect(getCell(g, 1, 1)?.temperature).toBe(55);
    expect(getCell(g, 9, 9)).toBeUndefined();
  });
});

describe('zoneOf', () => {
  it('classifies temperatures', () => {
    expect(zoneOf(0)).toBe('frost');
    expect(zoneOf(19)).toBe('frost');
    expect(zoneOf(20)).toBe('cool');
    expect(zoneOf(44)).toBe('cool');
    expect(zoneOf(45)).toBe('warm');
    expect(zoneOf(69)).toBe('warm');
    expect(zoneOf(70)).toBe('hot');
  });
});

describe('neighborsOf', () => {
  it('returns in-bounds neighbors', () => {
    const g = createGrid({ width: 3, height: 3, seed: 1 });
    expect(neighborsOf(g, 0, 0)).toHaveLength(2);
    expect(neighborsOf(g, 1, 1)).toHaveLength(4);
  });
});
