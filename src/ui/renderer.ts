// Canvas renderer for FrostMaze. DOM/canvas only, no game logic.
import type { GameState } from '../core/types';
import { zoneOf } from '../core/grid';

export interface RenderOptions {
  cellSize?: number;
  showPath?: boolean;
  path?: { x: number; y: number }[];
}

const ZONE_COLORS: Record<string, string> = {
  frost: '#3568b0',
  cool: '#7fc0e8',
  warm: '#ffd27a',
  hot: '#ff5e14',
};
const WALL_COLOR = '#1b2430';
const PLAYER_COLOR = '#0b1220';
const GOAL_COLOR = '#0b3d1e';

export function drawGame(canvas: HTMLCanvasElement, state: GameState, opts: RenderOptions = {}): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const { grid } = state;
  const cellSize = opts.cellSize ?? Math.floor(Math.min(560 / grid.width, 560 / grid.height));
  const width = grid.width * cellSize;
  const height = grid.height * cellSize;
  canvas.width = width;
  canvas.height = height;
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;

  for (const cell of grid.cells) {
    const px = cell.x * cellSize;
    const py = cell.y * cellSize;
    if (cell.wall) {
      ctx.fillStyle = WALL_COLOR;
      ctx.fillRect(px, py, cellSize, cellSize);
      continue;
    }
    ctx.fillStyle = ZONE_COLORS[zoneOf(cell.temperature)] ?? '#fff';
    ctx.fillRect(px, py, cellSize, cellSize);
  }

  // Path overlay (optional)
  if (opts.showPath && opts.path) {
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    for (const p of opts.path) {
      ctx.beginPath();
      ctx.arc(p.x * cellSize + cellSize / 2, p.y * cellSize + cellSize / 2, cellSize * 0.18, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Goal marker
  ctx.fillStyle = GOAL_COLOR;
  ctx.beginPath();
  ctx.arc(state.goal.x * cellSize + cellSize / 2, state.goal.y * cellSize + cellSize / 2, cellSize * 0.32, 0, Math.PI * 2);
  ctx.fill();

  // Player marker
  ctx.fillStyle = PLAYER_COLOR;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(state.player.x * cellSize + cellSize / 2, state.player.y * cellSize + cellSize / 2, cellSize * 0.34, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}
