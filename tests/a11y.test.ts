import { describe, it, expect } from 'vitest';
import { contrastRatio, meetsAA, luminance } from '../src/ui/a11y';

describe('a11y contrast', () => {
  it('computes luminance and ratio sanely', () => {
    expect(luminance('#000000')).toBeCloseTo(0, 5);
    expect(luminance('#ffffff')).toBeCloseTo(1, 5);
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 0);
  });

  it('rejects invalid hex', () => {
    expect(() => luminance('red')).toThrow();
  });

  it('meets AA for the app palette', () => {
    const bg = '#0e1420';
    const panel = '#16202f';
    expect(meetsAA('#e8eef7', bg)).toBe(true);
    expect(meetsAA('#e8eef7', panel)).toBe(true);
    expect(meetsAA('#8fa3bd', bg)).toBe(true);
    expect(meetsAA('#ffd27a', bg)).toBe(true);
    expect(meetsAA('#ffd27a', panel)).toBe(true);
  });

  it('zone colors are distinguishable from walls and each other', () => {
    const wall = '#1b2430';
    const zones = ['#3568b0', '#7fc0e8', '#ffd27a', '#ff5e14'];
    for (const z of zones) {
      expect(contrastRatio(z, wall)).toBeGreaterThan(2.5);
    }
    for (let i = 0; i < zones.length; i++) {
      for (let j = i + 1; j < zones.length; j++) {
        expect(contrastRatio(zones[i], zones[j])).toBeGreaterThan(1.3);
      }
    }
  });

  it('player and goal markers contrast with floors', () => {
    expect(contrastRatio('#0b1220', '#3568b0')).toBeGreaterThan(1.5);
    expect(contrastRatio('#0b3d1e', '#7fc0e8')).toBeGreaterThan(1.5);
  });
});
