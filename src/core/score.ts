// Scoring for heat efficiency, time, and frost exposure. Pure, no DOM.
import type { GameState } from './types';
import { START_HEAT } from './rules';

export interface ScoreBreakdown {
  /** Heat efficiency: remaining heat as a fraction of the starting budget. */
  heatEfficiency: number;
  /** Time score: 1 at tick 0, decaying with ticks. */
  timeScore: number;
  /** Frost exposure penalty: 1 with no frost exposure, decaying with exposure. */
  frostScore: number;
  /** Weighted total, 0..1000. */
  total: number;
}

/**
 * Compute a score breakdown for a finished (or in-progress) run.
 * - heatEfficiency: player.heat / START_HEAT (0..1)
 * - timeScore: max(0, 1 - tick / 200)
 * - frostScore: max(0, 1 - frostExposure / 50)
 * - total: round(1000 * (0.5*heat + 0.3*time + 0.2*frost))
 */
export function computeScore(state: GameState): ScoreBreakdown {
  const heatEfficiency = Math.max(0, Math.min(1, state.player.heat / START_HEAT));
  const timeScore = Math.max(0, 1 - state.tick / 200);
  const frostScore = Math.max(0, 1 - state.stats.frostExposure / 50);
  const total = Math.round(1000 * (0.5 * heatEfficiency + 0.3 * timeScore + 0.2 * frostScore));
  return { heatEfficiency, timeScore, frostScore, total };
}

/** Convenience: just the total score. */
export function score(state: GameState): number {
  return computeScore(state).total;
}
