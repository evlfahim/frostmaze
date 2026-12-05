// Keyboard and touch input for FrostMaze. DOM only.
import type { Direction } from '../core/types';

export interface InputHandlers {
  onMove: (dir: Direction) => void;
  onWait?: () => void;
}

const KEY_MAP: Record<string, Direction> = {
  ArrowUp: 'up', w: 'up', W: 'up',
  ArrowDown: 'down', s: 'down', S: 'down',
  ArrowLeft: 'left', a: 'left', A: 'left',
  ArrowRight: 'right', d: 'right', D: 'right',
};

export function attachInput(target: HTMLElement, handlers: InputHandlers): () => void {
  const onKey = (e: KeyboardEvent) => {
    const dir = KEY_MAP[e.key];
    if (dir) {
      e.preventDefault();
      handlers.onMove(dir);
      return;
    }
    if ((e.key === ' ' || e.key === 'Enter') && handlers.onWait) {
      e.preventDefault();
      handlers.onWait();
    }
  };
  document.addEventListener('keydown', onKey);

  // Touch swipe on the target element
  let startX = 0, startY = 0;
  const onTouchStart = (e: TouchEvent) => {
    const t = e.changedTouches[0];
    startX = t.clientX; startY = t.clientY;
  };
  const onTouchEnd = (e: TouchEvent) => {
    const t = e.changedTouches[0];
    const dx = t.clientX - startX;
    const dy = t.clientY - startY;
    if (Math.abs(dx) < 24 && Math.abs(dy) < 24) return;
    const dir: Direction = Math.abs(dx) > Math.abs(dy)
      ? (dx > 0 ? 'right' : 'left')
      : (dy > 0 ? 'down' : 'up');
    handlers.onMove(dir);
  };
  target.addEventListener('touchstart', onTouchStart, { passive: true });
  target.addEventListener('touchend', onTouchEnd, { passive: true });

  return () => {
    document.removeEventListener('keydown', onKey);
    target.removeEventListener('touchstart', onTouchStart);
    target.removeEventListener('touchend', onTouchEnd);
  };
}
