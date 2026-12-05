import './style.css';
import { generateLevelFor } from './core/levels';
import { createGame, move, step } from './core/rules';
import { findPath } from './core/path';
import { computeScore } from './core/score';
import { saveToStorage, loadFromStorage, replayJson, snapshot } from './core/save';
import type { ReplayAction } from './core/save';
import type { GameState } from './core/types';
import { drawGame } from './ui/renderer';
import { attachInput } from './ui/input';

const SAVE_KEY = 'frostmaze-save';
const LEVEL_KEY = 'frostmaze-level';

function currentLevel(): number {
  const raw = localStorage.getItem(LEVEL_KEY);
  const n = raw ? parseInt(raw, 10) : 1;
  return Number.isFinite(n) && n >= 1 ? n : 1;
}

function newGame(level: number): GameState {
  const { grid, start, goal, def } = generateLevelFor(level);
  return createGame(grid, start, goal, def.heatBudget, def.sources);
}

let level = currentLevel();
let state = loadFromStorage(localStorage, SAVE_KEY) ?? newGame(level);

const app = document.querySelector<HTMLDivElement>('#app')!;
app.innerHTML = `
  <main class="wrap">
    <header>
      <h1>FrostMaze</h1>
      <p class="tagline">Warm tiles open paths. Frost blocks them.</p>
    </header>
    <div class="hud" role="status" aria-live="polite" aria-atomic="true">
      <span id="hud-level"></span>
      <span id="hud-heat"></span>
      <span id="hud-tick"></span>
      <span id="hud-status"></span>
      <span id="hud-score"></span>
    </div>
    <canvas id="board" tabindex="0" role="img" aria-label="FrostMaze board. Use arrow keys or WASD to move."></canvas>
    <div class="controls">
      <button id="btn-restart" type="button">Restart</button>
      <button id="btn-path" type="button">Toggle path</button>
      <button id="btn-wait" type="button">Wait</button>
      <button id="btn-next" type="button">Next level</button>
      <button id="btn-save" type="button">Save</button>
      <button id="btn-load" type="button">Load</button>
      <button id="btn-replay" type="button">Replay</button>
    </div>
    <p class="hint">Arrow keys / WASD to move · swipe on touch · Space to wait</p>
    <p class="sr-only" id="sr-status" aria-live="polite"></p>
  </main>
`;

const canvas = document.querySelector<HTMLCanvasElement>('#board')!;
const hudLevel = document.querySelector<HTMLSpanElement>('#hud-level')!;
const hudHeat = document.querySelector<HTMLSpanElement>('#hud-heat')!;
const hudTick = document.querySelector<HTMLSpanElement>('#hud-tick')!;
const hudStatus = document.querySelector<HTMLSpanElement>('#hud-status')!;
const hudScore = document.querySelector<HTMLSpanElement>('#hud-score')!;
const srStatus = document.querySelector<HTMLParagraphElement>('#sr-status')!;

let showPath = false;
let history: ReplayAction[] = [];
let initialSnapshot: ReturnType<typeof snapshot> | null = null;

function resetHistory(): void {
  history = [];
  initialSnapshot = snapshot(state);
}

function render(): void {
  const path = showPath ? findPath(state.grid, state.player, state.goal).path : undefined;
  drawGame(canvas, state, { showPath, path });
  hudLevel.textContent = `Level ${level}`;
  hudHeat.textContent = `Heat: ${Math.round(state.player.heat)}`;
  hudTick.textContent = `Tick: ${state.tick}`;
  hudStatus.textContent = state.status.toUpperCase();
  hudScore.textContent = `Score: ${computeScore(state).total}`;
  srStatus.textContent = `Level ${level}, heat ${Math.round(state.player.heat)}, tick ${state.tick}, ${state.status}`;
  const replayBtn = document.querySelector<HTMLButtonElement>('#btn-replay')!;
  replayBtn.disabled = history.length === 0;
}

function persist(): void {
  saveToStorage(state, localStorage, SAVE_KEY);
  localStorage.setItem(LEVEL_KEY, String(level));
}

function restart(): void {
  state = newGame(level);
  resetHistory();
  persist();
  render();
}

function nextLevel(): void {
  level += 1;
  state = newGame(level);
  resetHistory();
  persist();
  render();
}

document.querySelector<HTMLButtonElement>('#btn-restart')!.addEventListener('click', restart);
document.querySelector<HTMLButtonElement>('#btn-path')!.addEventListener('click', () => {
  showPath = !showPath;
  render();
});
document.querySelector<HTMLButtonElement>('#btn-wait')!.addEventListener('click', () => {
  history.push({ type: 'wait' });
  step(state);
  persist();
  render();
});
document.querySelector<HTMLButtonElement>('#btn-next')!.addEventListener('click', nextLevel);
document.querySelector<HTMLButtonElement>('#btn-save')!.addEventListener('click', () => {
  persist();
  render();
});
document.querySelector<HTMLButtonElement>('#btn-load')!.addEventListener('click', () => {
  const loaded = loadFromStorage(localStorage, SAVE_KEY);
  if (loaded) { state = loaded; resetHistory(); render(); }
});
document.querySelector<HTMLButtonElement>('#btn-replay')!.addEventListener('click', () => {
  if (!initialSnapshot) return;
  state = replayJson(JSON.stringify(initialSnapshot), history);
  persist();
  render();
});

attachInput(canvas, {
  onMove: (dir) => {
    history.push({ type: 'move', dir });
    move(state, dir);
    if (state.status === 'won') {
      level += 1;
      localStorage.setItem(LEVEL_KEY, String(level));
    }
    persist();
    render();
  },
  onWait: () => {
    history.push({ type: 'wait' });
    step(state);
    persist();
    render();
  },
});

resetHistory();
render();
